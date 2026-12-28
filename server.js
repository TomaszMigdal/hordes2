/* Hordes and Honor game server – Bywa Studios
   1) PeerJS signalling at /peerjs  (phones use it to find each other for online duels and friend invites)
   2) Matchmaking at /mm            ("Find a match": pairs players of similar hero level)
   Run:  npm start     (PORT env var sets the port, default 9000) */
const http = require('http');
const express = require('express');
const { ExpressPeerServer } = require('peer');

const app = express();
app.use(express.json({ limit: '4kb' }));
app.use((req, res, next) => {            // the game runs from a file / app, so allow cross-origin calls
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});
app.get('/', (req, res) => res.json({ name: 'Hordes and Honor server', by: 'Bywa Studios', ok: true, waiting: queue.size }));

/* ---------- matchmaking ---------- */
const queue = new Map();      // id -> {id, lv, name, since, seen, state:'wait'|'host'|'join', code, partner}
const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const now = () => Date.now();
const clean = s => String(s || '').slice(0, 16).replace(/[<>]/g, '');

function tryPair() {
  const waiting = [...queue.values()].filter(p => p.state === 'wait').sort((a, b) => a.since - b.since);
  for (const p of waiting) {
    if (p.state !== 'wait') continue;
    const waitedS = (now() - p.since) / 1000;
    const window = 3 + Math.floor(waitedS / 5);                 // ±3 hero levels, widening by 1 every 5 s
    let best = null, bestD = 1e9;
    for (const q of waiting) {
      if (q === p || q.state !== 'wait') continue;
      const d = Math.abs(q.lv - p.lv);
      const qWindow = 3 + Math.floor((now() - q.since) / 5000);
      if ((d <= window && d <= qWindow) || waitedS > 30) { if (d < bestD) { best = q; bestD = d } }
    }
    if (best) { p.state = 'host'; p.partner = best.id; best.state = 'join'; best.partner = p.id; }
  }
}
setInterval(() => {               // forget players who stopped polling
  for (const [id, p] of queue) if (now() - p.seen > 15000) queue.delete(id);
  tryPair();
}, 1000);

app.post('/mm/find', (req, res) => {
  const lv = Math.max(1, Math.min(99, +req.body.lv || 1));
  let id = ''; for (let i = 0; i < 12; i++) id += A[Math.random() * A.length | 0];
  queue.set(id, { id, lv, name: clean(req.body.name) || 'Player', since: now(), seen: now(), state: 'wait' });
  tryPair();
  res.json({ id });
});
app.get('/mm/poll', (req, res) => {
  const p = queue.get(String(req.query.id || ''));
  if (!p) return res.json({ t: 'gone' });
  p.seen = now();
  const q = p.partner && queue.get(p.partner);
  if (p.state === 'wait') return res.json({ t: 'wait', waiting: [...queue.values()].filter(x => x.state === 'wait').length });
  if (!q) { p.state = 'wait'; p.partner = null; return res.json({ t: 'wait' }) }   // partner vanished: back in the queue
  if (p.state === 'host') return res.json({ t: 'host', foe: q.name, foeLv: q.lv });
  if (p.state === 'join') return res.json(q.code ? { t: 'join', code: q.code, foe: q.name, foeLv: q.lv } : { t: 'paired', foe: q.name });
  res.json({ t: 'wait' });
});
app.post('/mm/code', (req, res) => {              // the host tells us its 4-letter match code
  const p = queue.get(String(req.body.id || ''));
  const code = String(req.body.code || '').toUpperCase();
  if (p && p.state === 'host' && /^[A-Z0-9]{4}$/.test(code)) { p.code = code; p.seen = now(); setTimeout(() => queue.delete(p.id), 20000) }
  res.json({ ok: !!p });
});
app.post('/mm/leave', (req, res) => { queue.delete(String(req.body.id || '')); res.json({ ok: true }) });

/* ---------- PeerJS signalling ---------- */
const server = http.createServer(app);
app.use('/peerjs', ExpressPeerServer(server, { path: '/', allow_discovery: false, alive_timeout: 60000 }));

const PORT = +process.env.PORT || 9000;
server.listen(PORT, () => console.log('Hordes and Honor server on port ' + PORT));
