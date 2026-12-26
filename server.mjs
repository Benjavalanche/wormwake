// Tiny static server. HTTPS (needed by the headset for VR) on 8443, plain HTTP for this PC on 8080.
// With --pc it serves this PC only, opens the game in its own window, and stops when that window closes.
import http from 'node:http'; import https from 'node:https'; import fs from 'node:fs'; import path from 'node:path';
import os from 'node:os'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url'; import { spawn } from 'node:child_process';
const root = path.dirname(fileURLToPath(import.meta.url));
const allowed = ['index.html', 'assets', 'dist'];           // nothing else is ever served
const pc = process.argv.includes('--pc'), dev = process.argv.includes('--dev'); if (dev) allowed.push('node_modules', 'tools');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.bin': 'application/octet-stream', '.webmanifest': 'application/manifest+json' };
const cache = new Map(); let open = 0, bye = 0;
function handler(req, res) {
  let p; try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  if (pc && p === '/alive') { // the open game window holds this line; when it goes quiet, the game was closed
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' }); res.write(':\n\n'); open++; clearTimeout(bye); req.on('close', () => { if (--open < 1) bye = setTimeout(() => process.exit(0), 4000); }); return; }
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
// Edge or Chrome as a plain window without tabs; any other default browser gets an ordinary tab.
function show() {
  const url = `http://localhost:${HTTP}/?app`, P = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles, process.env.LOCALAPPDATA].filter(Boolean), exe = ['Google\\Chrome\\Application\\chrome.exe', 'Microsoft\\Edge\\Application\\msedge.exe'].flatMap(x => P.map(d => path.join(d, x))).find(f => fs.existsSync(f));
  const [c, a] = exe ? [exe, [`--app=${url}`]] : process.platform === 'win32' ? ['explorer.exe', [url]] : [process.platform === 'darwin' ? 'open' : 'xdg-open', [url]]; spawn(c, a, { detached: true, stdio: 'ignore' }).on('error', () => console.log(`Open this in your browser: ${url}`)).unref();
}
const mine = () => fetch(`http://localhost:${HTTP}/`).then(r => r.text()).then(t => t.includes('<title>Wormwake</title>')).catch(() => false);
http.createServer(handler).on('error', async e => { if (pc && e.code === 'EADDRINUSE' && await mine()) { show(); setTimeout(() => process.exit(0), 1500); } else { busy(HTTP)(e); if (pc) process.exitCode = 1; } }).listen(HTTP, '127.0.0.1', () => { if (!pc) return console.log(`On this PC:       http://localhost:${HTTP}`); console.log('Wormwake is open in its own window. This one closes by itself when you quit.\n\nNothing appeared? Open http://localhost:' + HTTP + ' in Chrome or Edge.'); show(); });
const key = path.join(root, 'cert', 'key.pem'), crt = path.join(root, 'cert', 'cert.pem');
if (!dev && !pc && fs.existsSync(key)) https.createServer({ key: fs.readFileSync(key), cert: fs.readFileSync(crt) }, handler).on('error', busy(HTTPS)).listen(HTTPS, '0.0.0.0', () => {
  const nets = Object.entries(os.networkInterfaces()).flatMap(([n, a]) => a.filter(i => i.family === 'IPv4' && !i.internal).map(i => [n, i.address]));
  const lan = nets.filter(([n, a]) => /^(192\.168|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a) && !/nord|tailscale|vEthernet|vpn|wsl/i.test(n));
  console.log('\nOn the Quest browser type:'); for (const [, a] of (lan.length ? lan : nets)) console.log(`   https://${a}:${HTTPS}`);
  console.log('\nThe first visit shows a privacy warning because this PC made its own certificate.\nChoose Advanced, then Proceed. Keep this window open while you play.');
});
