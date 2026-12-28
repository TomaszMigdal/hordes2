# Hordes and Honor – game server (Bywa Studios)

One small server does two jobs:
- **Online duels and friend invites**: helps two phones find each other (PeerJS signalling at `/peerjs`).
- **Find a match**: pairs players near the same hero level (`/mm`).

It costs nothing to run while you're small (Render's free plan), or from $7/month for a server that never sleeps.

## Put it online (Render.com, no coding)
1. Make a free account at render.com and a free GitHub account if you don't have one.
2. Create a new GitHub repository and upload everything in this folder (not `node_modules`).
3. In Render: **New → Web Service → connect your repository**.
   - Runtime: **Node** · Build command: `npm install` · Start command: `npm start`
   - Plan: **Free** to start (it sleeps after 15 minutes without players, so the first match of the day can take about a minute to connect). Pick **Starter** later so it's always awake.
4. When it's live, Render gives you an address like `https://hordes-and-honor.onrender.com`. Open it in a browser: you should see `"ok":true`.
5. Send that address to Claude, or put it in the Android project's `www/game-config.js`:
   `window.HH_SERVER = 'https://hordes-and-honor.onrender.com';`
   The **Find a match** button appears in the game as soon as this is set.

## Relay (TURN) for tricky networks
Most phones connect directly. Some school, work or mobile networks block that, and a **TURN relay** fixes it.
Free and paid TURN services include Metered (metered.ca) and Cloudflare Calls; each gives you a list of "ICE servers".
Paste them in `www/game-config.js`:
```js
window.HH_ICE = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'turn:YOUR-TURN-HOST:443?transport=tcp', username: 'USER', credential: 'PASSWORD' }
];
```

## Try it on a computer
`npm install` then `npm start` → server on http://localhost:9000
