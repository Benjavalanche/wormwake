// Flying wreckage: masonry, copper plate, broken legs. Glowing chunks can be swallowed by the worm and spat back.
import * as THREE from 'three'; import { solid, rand, clamp, V3, rng } from './shared.js'; import { groundH } from './ground.js'; import { Geo, mx, col } from './geo.js'; import { inst, setI, tintI, done } from './world.js';
function chunkGeo() {
  const g = new Geo(), r = rng(31), w = col(1, 1, 1); g.add(new THREE.BoxGeometry(1.5, 1, 1.15, 2, 1, 2), w); g.add(new THREE.BoxGeometry(.8, .7, .8), w, mx(.5, .45, -.2, .5, .3, .2));
  for (let i = 0; i < g.p.length; i += 3) { const k = Math.sin(g.p[i] * 9.1 + g.p[i + 1] * 5.3 + g.p[i + 2] * 7.7); g.p[i] += k * .13; g.p[i + 1] += Math.cos(k * 5) * .11; g.p[i + 2] -= k * .10; } void r; return g.build(true);
}
export class Debris {
  constructor(scene, G) { this.G = G; this.cap = 170; this.m = inst(scene, chunkGeo(), solid({ inst: true, hue: true, wear: .8 }), this.cap, true); this.m.renderOrder = 3; this.L = []; }
  clear() { this.L = []; done(this.m, 0); }
  add(x, y, z, vx, vy, vz, s, c, heat = 0, o = {}) { if (this.L.length >= this.cap) this.L.shift(); const d = { x, y, z, vx, vy, vz, s, c, heat, rx: rand(6), ry: rand(6), wx: rand(-4, 4), wy: rand(-4, 4), life: o.life || rand(7, 11), sx: rand(.7, 1.3), eat: !!o.eat, rest: false, t: 0 }; this.L.push(d); return d; }
  blast(p, n, sp, s, c, heat = 0, o = {}) { n = Math.ceil(n * (.5 + .5 * this.G.ps.scale)); for (let i = 0; i < n; i++) { const a = rand(6.283), q = rand(.25, 1), r = (o.r || 3) * Math.sqrt(Math.random()); this.add(p.x + Math.cos(a) * r, p.y + rand(-.5, .5) * (o.h || 4), p.z + Math.sin(a) * r, Math.cos(a) * sp * q + (o.vx || 0), sp * rand(.25, 1) * (o.up ?? 1), Math.sin(a) * sp * q + (o.vz || 0), s * rand(.45, 1.25), c, heat * rand(.4, 1), { eat: i < (o.eat || 0) }); } }
  update(dt) {
    const G = this.G, m = G.mount, fx = -Math.sin(m.yaw), fz = -Math.cos(m.yaw), hx = m.p.x + fx * 20, hy = m.p.y, hz = m.p.z + fz * 20; let n = 0;
    this.L = this.L.filter(d => {
      d.t += dt; d.life -= dt; if (d.life <= 0) return false; d.heat = Math.max(d.eat ? .8 : 0, d.heat - dt * .16);
      if (!d.rest) { d.vy -= 20 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.rx += d.wx * dt; d.ry += d.wy * dt; const g = groundH(d.x, d.z) + d.s * .25; if (d.y < g) { d.y = g; if (d.vy < -9 && d.s > 1.4) G.ps.plume(d.x, g, d.z, 3, d.s, 6, d.s * 1.1, 1.5); d.vy *= -.28; d.vx *= .55; d.vz *= .55; d.wx *= .5; d.wy *= .5; if (Math.abs(d.vy) < 1.6) d.rest = true; } if (d.heat > .5 && Math.random() < dt * 9) G.ps.emit(d.x, d.y, d.z, d.vx * .2, 2, d.vz * .2, { size: d.s * .5, life: .7, grav: -2, drag: 1, add: 1, r: 1.8, g: .6, b: .15 }); }
      if (d.eat && (G.state === 'ride' || G.state === 'fly') && d.t > .5) { const L = Math.hypot(d.x - hx, d.y - hy, d.z - hz); if (L < 48) m.bite = Math.max(m.bite || 0, .35); if (L < 15) { G.gulp(d); return false; } }
      const k = clamp(d.life * 1.2); setI(this.m, n, d.x, d.y - (1 - k) * d.s, d.z, d.rx, d.ry, 0, d.s * d.sx * k, d.s * k, d.s * k); tintI(this.m, n++, d.c[0], d.c[1], d.c[2], d.heat); return true; });
    done(this.m, n);
  }
}
