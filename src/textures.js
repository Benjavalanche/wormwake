// All surface textures are computed at start-up, so there are no image downloads.
import * as THREE from 'three'; import { U, rng } from './shared.js';
function lattice(n, seed) { const r = rng(seed), a = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = r(); return (x, y) => { let xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); xi = ((xi % n) + n) % n; yi = ((yi % n) + n) % n; const x1 = (xi + 1) % n, y1 = (yi + 1) % n; const p = a[yi * n + xi], q = a[yi * n + x1], s = a[y1 * n + xi], t = a[y1 * n + x1]; return p + (q - p) * fx + (s - p + (p - q - s + t) * fx) * fy; }; }
function fbm(base, oct, seed) { const L = []; for (let o = 0; o < oct; o++) L.push(lattice(base << o, seed + o * 17)); return (u, v) => { let s = 0, a = .5, t = 0; for (let o = 0; o < oct; o++) { const f = base << o; s += a * L[o](u * f, v * f); t += a; a *= .5; } return s / t; }; }
function tex(data, n, aniso = 4) { const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t; }
const B = v => Math.max(0, Math.min(255, v * 255));
export function makeTextures() {
  const n = 256;
  { const a = fbm(4, 6, 1), b = fbm(6, 5, 90), c = fbm(3, 5, 200), w = rng(7), d = new Uint8Array(n * n * 4);
    for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i += 4) { const u = x / n, v = y / n; d[i] = B((a(u, v) - .5) * 1.7 + .5); d[i + 1] = B((b(u, v) - .5) * 1.7 + .5); d[i + 2] = B(1 - Math.abs(c(u, v) * 2 - 1) * 2.2); d[i + 3] = B(w()); }
    U.uNoise.value = tex(d, n); }
  { const m = 512, r = rng(61), w = new Float32Array(m * m), H = new Float32Array(m * m), T = new Float32Array(m * m), d = new Uint8Array(m * m * 4), at = (x, y) => ((y + m) % m) * m + (x + m) % m; for (let i = 0; i < w.length; i++) w[i] = r();       // loose sand: grains, coarser grit, and a few dark mineral specks
    for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const q = (w[at(x, y)] * 2 + w[at(x + 1, y)] + w[at(x, y + 1)] + w[at(x - 1, y)] + w[at(x, y - 1)]) / 6; H[y * m + x] = q; T[y * m + x] = .5 + (q - .5) * 1.5; }
    for (let k = 0; k < 1700; k++) { const cx = r() * m | 0, cy = r() * m | 0, R = 1.1 + r() ** 4 * 2.6, tone = r() < .42 ? -.42 : .30 * r(); for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const e = 1 - (i * i + j * j) / (R * R); if (e <= 0) continue; const q = at(cx + i, cy + j); H[q] = Math.max(H[q], .52 + Math.sqrt(e) * R * .12); T[q] = .5 + tone + (T[q] - .5) * .3; } }
    for (let y = 0, i = 0; y < m; y++) for (let x = 0; x < m; x++, i += 4) { d[i] = B((H[at(x + 1, y)] - H[at(x - 1, y)]) * .8 + .5); d[i + 1] = B((H[at(x, y + 1)] - H[at(x, y - 1)]) * .8 + .5); d[i + 2] = B(T[y * m + x]); d[i + 3] = B(w[y * m + x]); }
    U.uGrain.value = tex(d, m, 8); }
  { const wa = fbm(3, 4, 33), am = fbm(4, 3, 55), H = new Float32Array(n * n), d = new Uint8Array(n * n * 4);        // wind ripples
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n; let t = (11 * u + (wa(u, v) - .5) * 3.4) % 1; if (t < 0) t += 1; const p = t < .68 ? t / .68 : (1 - t) / .32; H[y * n + x] = p * p * (3 - 2 * p) * (.45 + .8 * am(u, v)); }
    for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i += 4) { const g = (X, Y) => H[((Y + n) % n) * n + (X + n) % n]; d[i] = B((g(x + 1, y) - g(x - 1, y)) * 1.6 + .5); d[i + 1] = B((g(x, y + 1) - g(x, y - 1)) * 1.6 + .5); d[i + 2] = B(g(x, y)); d[i + 3] = 255; }
    U.uRipple.value = tex(d, n, 8); }
  { const m = 14, r = rng(12), P = []; for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) P.push([(i + (j & 1) * .5 + (r() - .5) * .42), (j + (r() - .5) * .42), r()]);     // hide scales
    const H = new Float32Array(n * n), id = new Float32Array(n * n), d = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * m, v = y / n * m, ci = Math.floor(u), cj = Math.floor(v); let f1 = 9, f2 = 9, q = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const a = ((ci + i) % m + m) % m, b = ((cj + j) % m + m) % m, c = P[b * m + a]; const dx = c[0] - a + ci + i - u, dy = (c[1] - b + cj + j - v) * .8, e = Math.hypot(dx, dy); if (e < f1) { f2 = f1; f1 = e; q = c[2]; } else if (e < f2) f2 = e; } const k = Math.min(1, (f2 - f1) * 2.6); H[y * n + x] = k * (1.15 - f1 * .5); id[y * n + x] = q; }
    for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i += 4) { const g = (X, Y) => H[((Y + n) % n) * n + (X + n) % n]; d[i] = B((g(x + 1, y) - g(x - 1, y)) * .9 + .5); d[i + 1] = B((g(x, y + 1) - g(x, y - 1)) * .9 + .5); d[i + 2] = B(H[y * n + x]); d[i + 3] = B(id[y * n + x]); }
    U.uScale.value = tex(d, n, 8); }
  const p = 128, f = fbm(3, 5, 404), g = fbm(4, 5, 808), d = new Uint8Array(p * p * 4);                          // dust puff
  for (let y = 0, i = 0; y < p; y++) for (let x = 0; x < p; x++, i += 4) { const X = x / p * 2 - 1, Y = y / p * 2 - 1, r = Math.hypot(X, Y), q = Math.max(0, 1 - r); const e = f(x / p, y / p), h = g(x / p, y / p); d[i] = B(Math.min(1, q * 2.4) * Math.max(0, Math.min(1, (e + q * .9 - .55) * 2.1))); d[i + 1] = B(.35 + h * .9); d[i + 2] = B(Math.pow(q, 2.2)); d[i + 3] = 255; }
  const t = tex(d, p, 1); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return { puff: t };
}
