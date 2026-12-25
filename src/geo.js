// Small procedural modelling kit.
import * as THREE from 'three';
export class Geo {
  constructor() { this.p = []; this.i = []; this.a = {}; }
  attr(n, size) { return this.a[n] || (this.a[n] = { size, d: [] }); }
  // fn(u,v) -> [x,y,z]; at(u,v) -> {name:[values]}
  grid(nu, nv, fn, at, flip) { const b = this.p.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv; this.p.push(...fn(u, v)); const o = at(u, v); for (const k in o) this.attr(k, o[k].length).d.push(...o[k]); } const w = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b + j * w + i, c = a + 1, d = a + w, e = d + 1; flip ? this.i.push(a, c, d, c, e, d) : this.i.push(a, d, c, c, d, e); } return this; }
  // tapered tube through control points
  tube(pts, rad, nu, nv, at, sq = 1) { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), f = c.computeFrenetFrames(nv, false), P = new THREE.Vector3(); return this.grid(nu, nv, (u, v) => { const j = Math.round(v * nv), a = u * Math.PI * 2, r = typeof rad === 'function' ? rad(v) : rad; c.getPointAt(Math.min(1, v), P); const n = f.normals[j], b = f.binormals[j], x = Math.cos(a) * r, y = Math.sin(a) * r * sq; return [P.x + n.x * x + b.x * y, P.y + n.y * x + b.y * y, P.z + n.z * x + b.z * y]; }, at, true); }
  ball(x, y, z, r, nu, nv, at, sy = 1) { return this.grid(nu, nv, (u, v) => { const a = u * Math.PI * 2, b = v * Math.PI; return [x + Math.sin(b) * Math.cos(a) * r, y + Math.cos(b) * r * sy, z + Math.sin(b) * Math.sin(a) * r]; }, at, true); }
  add(g, at, m) { g = g.clone(); if (m) g.applyMatrix4(m); const b = this.p.length / 3, P = g.attributes.position; for (let i = 0; i < P.count; i++) { this.p.push(P.getX(i), P.getY(i), P.getZ(i)); const o = typeof at === 'function' ? at(P.getX(i), P.getY(i), P.getZ(i)) : at; for (const k in o) this.attr(k, o[k].length).d.push(...o[k]); } if (g.index) for (const q of g.index.array) this.i.push(b + q); else for (let i = 0; i < P.count; i++) this.i.push(b + i); return this; }
  build(flat) { let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); for (const k in this.a) g.setAttribute(k, new THREE.Float32BufferAttribute(this.a[k].d, this.a[k].size)); g.setIndex(this.i); if (flat) g = g.toNonIndexed(); g.computeVertexNormals(); return g; }
}
export const mx = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
export const col = (r, g, b, e = 0) => ({ color: [r, g, b], aEm: [e] });
