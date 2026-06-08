const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { WebSocketServer } = require('ws');
const { v4: uuidv4 } = require('uuid');

const PORT = process.env.PORT || 3000;

// Get the server's local IP address
function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

// ─── HTTP server: serve index.html ──────────────────────────────────────────
const httpServer = http.createServer((req, res) => {
  const filePath = path.join(__dirname, 'index.html');
  fs.readFile(filePath, (err, data) => {
    if (err) { res.writeHead(404); res.end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(data);
  });
});

// ─── Game rooms ──────────────────────────────────────────────────────────────
// rooms[roomId] = { white: ws, black: ws, spectators: [], state: GameState }
const rooms = {};

function createRoom(roomId) {
  rooms[roomId] = { white: null, black: null, spectators: [], state: null };
  return rooms[roomId];
}

function broadcast(room, msg) {
  const data = JSON.stringify(msg);
  [room.white, room.black, ...room.spectators].forEach(ws => {
    if (ws && ws.readyState === 1) ws.send(data);
  });
}

function send(ws, msg) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(msg));
}

function roomInfo(room) {
  return {
    hasWhite: !!room.white,
    hasBlack: !!room.black,
    spectators: room.spectators.length,
  };
}

// ─── WebSocket server ────────────────────────────────────────────────────────
const wss = new WebSocketServer({ server: httpServer });

wss.on('connection', (ws) => {
  ws.roomId = null;
  ws.color = null;

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }

    switch (msg.type) {

      case 'create': {
        const roomId = uuidv4().slice(0, 6).toUpperCase();
        const room = createRoom(roomId);
        room.white = ws;
        ws.roomId = roomId;
        ws.color = 'w';
        send(ws, { type: 'joined', roomId, color: 'w', serverIP: getLocalIP(), ...roomInfo(room) });
        break;
      }

      case 'join': {
        const roomId = (msg.roomId || '').toUpperCase().trim();
        let room = rooms[roomId];
        if (!room) { send(ws, { type: 'error', msg: 'Room not found.' }); return; }

        if (!room.white) {
          room.white = ws; ws.color = 'w';
        } else if (!room.black) {
          room.black = ws; ws.color = 'b';
        } else {
          room.spectators.push(ws); ws.color = 'spectator';
        }
        ws.roomId = roomId;
        send(ws, { type: 'joined', roomId, color: ws.color, serverIP: getLocalIP(), ...roomInfo(room) });
        broadcast(room, { type: 'roomUpdate', ...roomInfo(room) });

        // if both players present, send start
        if (room.white && room.black) {
          broadcast(room, { type: 'start', state: room.state });
        }
        break;
      }

      case 'move': {
        const room = rooms[ws.roomId];
        if (!room) return;
        // only the player whose turn it is may send moves
        // (trust client turn logic; server relays)
        room.state = msg.state; // save latest state for late joiners
        broadcast(room, { type: 'move', move: msg.move, state: msg.state });
        break;
      }

      case 'resign': {
        const room = rooms[ws.roomId];
        if (!room) return;
        broadcast(room, { type: 'resign', color: ws.color });
        break;
      }

      case 'rematch': {
        const room = rooms[ws.roomId];
        if (!room) return;
        if (!room._rematch) room._rematch = new Set();
        room._rematch.add(ws.color);
        broadcast(room, { type: 'rematchVote', color: ws.color });
        if (room._rematch.has('w') && room._rematch.has('b')) {
          room._rematch = null;
          room.state = null;
          broadcast(room, { type: 'start', state: null });
        }
        break;
      }
    }
  });

  ws.on('close', () => {
    const room = rooms[ws.roomId];
    if (!room) return;
    if (room.white === ws) room.white = null;
    else if (room.black === ws) room.black = null;
    else room.spectators = room.spectators.filter(s => s !== ws);
    broadcast(room, { type: 'roomUpdate', ...roomInfo(room), disconnected: ws.color });
  });
});

const serverIP = getLocalIP();
httpServer.listen(PORT, () => {
  console.log(`♟  Royal Chess running on:`);
  console.log(`   Local: http://localhost:${PORT}`);
  console.log(`   Network: http://${serverIP}:${PORT}`);
});
