# ♟ Royal Chess — Multiplayer

A real-time 2-player chess game with WebSockets. No database needed.

---

## Files

```
chess/
  server.js     ← Node.js WebSocket + HTTP server
  index.html    ← Full game client (served by server.js)
  package.json  ← Dependencies: ws, uuid
```

---

## Run Locally

```bash
cd chess
npm install
npm start
# Open http://localhost:3000
```

---

## Deploy (Free Options)

### Option A — Railway (easiest, free tier)
1. Push the `chess/` folder to a GitHub repo
2. Go to https://railway.app → New Project → Deploy from GitHub
3. Railway auto-detects Node.js and runs `npm start`
4. Get your public URL (e.g. `https://royal-chess.up.railway.app`)

### Option B — Render (free tier)
1. Push to GitHub
2. Go to https://render.com → New → Web Service
3. Build command: `npm install`
4. Start command: `node server.js`
5. Done — free HTTPS + WSS included

### Option C — Fly.io
```bash
npm install -g flyctl
fly launch
fly deploy
```

### Option D — VPS (DigitalOcean / Linode)
```bash
# On your server:
git clone <your-repo>
cd chess && npm install
# Use PM2 to keep it running:
npm install -g pm2
pm2 start server.js --name chess
pm2 save
# Set up Nginx reverse proxy for HTTPS
```

---

## How to Play

1. Player 1 opens the URL → clicks **Create Room** → shares the 6-letter code
2. Player 2 opens the URL → types the code → clicks **Join**
3. White moves first — board auto-flips for Black
4. **Share** button copies a direct join link

---

## Features

- Real-time moves via WebSocket
- Full chess rules: castling, en passant, pawn promotion, check/checkmate/stalemate
- 10-minute timer per player
- Board flips for Black player
- Spectator mode (3rd+ connections)
- Undo, Resign, Rematch
- Auto-reconnect on disconnect
- Mobile optimized (no zoom, touch friendly)
- Art Deco gold aesthetic

---

## Environment Variable

| Variable | Default | Description        |
|----------|---------|--------------------|
| PORT     | 3000    | HTTP/WS listen port|
