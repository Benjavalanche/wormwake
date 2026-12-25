// Tiny static server. HTTPS (needed by the headset for VR) on 8443, plain HTTP for this PC on 8080.
import http from 'node:http'; import https from 'node:https'; import fs from 'node:fs'; import path from 'node:path';
import os from 'node:os'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url));
const allowed = ['index.html', 'assets', 'dist'];           // nothing else is ever served
const dev = process.argv.includes('--dev'); if (dev) allowed.push('node_modules', 'tools');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.bin': 'application/octet-stream', '.webmanifest': 'application/manifest+json' };
const cache = new Map();
function handler(req, res) {
  let p; try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  if (p === '/') p = '/index.html';
  const file = path.normalize(path.join(root, p)), rel = path.relative(root, file).split(path.sep);
  if (rel[0] === '..' || path.isAbsolute(rel.join('/')) || !allowed.includes(rel[0])) { res.writeHead(404).end('Not found'); return; }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404).end('Not found'); return; }
    const tag = `"${st.size}-${st.mtimeMs}"`;
    const head = { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache', ETag: tag };
    if (req.headers['if-none-match'] === tag) { res.writeHead(304, head).end(); return; }
    const send = b => { res.writeHead(200, { ...head, 'Content-Encoding': 'gzip', 'Content-Length': b.length }); res.end(b); };
    const hit = cache.get(file); if (hit && hit.tag === tag) return send(hit.b);
    fs.readFile(file, (e, d) => { if (e) { res.writeHead(500).end(); return; } zlib.gzip(d, { level: 6 }, (_, b) => { cache.set(file, { tag, b }); send(b); }); });
  });
}
const HTTP = +(process.env.PORT || 8080), HTTPS = 8443;
const busy = port => e => console.log(e.code === 'EADDRINUSE' ? `Port ${port} is already in use. Is Wormwake already running in another window?` : e.message);
http.createServer(handler).on('error', busy(HTTP)).listen(HTTP, '127.0.0.1', () => console.log(`On this PC:       http://localhost:${HTTP}`));
const key = path.join(root, 'cert', 'key.pem'), crt = path.join(root, 'cert', 'cert.pem');
if (!dev && fs.existsSync(key)) https.createServer({ key: fs.readFileSync(key), cert: fs.readFileSync(crt) }, handler).on('error', busy(HTTPS)).listen(HTTPS, '0.0.0.0', () => {
  const nets = Object.entries(os.networkInterfaces()).flatMap(([n, a]) => a.filter(i => i.family === 'IPv4' && !i.internal).map(i => [n, i.address]));
  const lan = nets.filter(([n, a]) => /^(192\.168|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a) && !/nord|tailscale|vEthernet|vpn|wsl/i.test(n));
  console.log('\nOn the Quest browser type:'); for (const [, a] of (lan.length ? lan : nets)) console.log(`   https://${a}:${HTTPS}`);
  console.log('\nThe first visit shows a privacy warning because this PC made its own certificate.\nChoose Advanced, then Proceed. Keep this window open while you play.');
});
