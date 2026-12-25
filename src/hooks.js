// Throwing hooks. Swing and let go: the barb bites the worm's back, a machine's plating or a tower, then you pull the line.
import * as THREE from 'three'; import { solid, clamp, lerp, V3 } from './shared.js'; import { groundH } from './ground.js'; import { Geo, mx, col } from './geo.js'; import { inst, setI, segI, tintI, done } from './world.js'; import { glowMat } from './foes.js';
export function hookGeo() { // brass shank, three curved glass barbs; points along -z
  const g = new Geo(), br = col(.46, .31, .15), gl = col(.11, .22, .19, .14), lea = col(.17, .085, .050); g.add(new THREE.CylinderGeometry(.013, .017, .30, 8).rotateX(Math.PI / 2), br, mx(0, 0, 0)); g.add(new THREE.CylinderGeometry(.020, .020, .13, 8).rotateX(Math.PI / 2), lea, mx(0, 0, .07)); g.add(new THREE.TorusGeometry(.026, .007, 6, 12), br, mx(0, 0, .17, 0, Math.PI / 2));
  for (let i = 0; i < 3; i++) { const a = i * 2.094, c = Math.cos(a), s = Math.sin(a), p = (r, z) => [c * r, s * r, z]; g.tube([p(.010, -.13), p(.050, -.21), p(.098, -.18), p(.112, -.09)], v => .014 * (1 - v * .85), 6, 9, (u, v) => v < .3 ? br : gl); } g.add(new THREE.OctahedronGeometry(1, 0), gl, mx(0, 0, -.19, 0, 0, 0, .018, .018, .05)); return g.build();
}
export const strutGeo = (n = 6) => new THREE.CylinderGeometry(1, 1, 1, n, 1).rotateX(Math.PI / 2).translate(0, 0, -.5);
export class Hooks {
  constructor(scene, G) {
    this.G = G; this.s = [null, null]; this.m = inst(scene, hookGeo(), solid({ inst: true, side: THREE.DoubleSide, wear: 9 }), 4); this.m.renderOrder = 2; const rg = new Geo(); rg.add(strutGeo(5), (x, y, z) => col(.25, .160, .095)); this.rope = inst(scene, rg.build(), solid({ inst: true }), 48); this.rope.renderOrder = 2;
    const s = new THREE.SphereGeometry(1, 12, 8); this.gm = inst(scene, s, glowMat(), 6, true); this.gm.renderOrder = 27;
  }
  clear() { this.s = [null, null]; for (const h of this.G.rider.hands) if (h.hooked) { h.busy = false; h.hooked = false; } done(this.m, 0); done(this.rope, 0); done(this.gm, 0); }
  point(t) { const b = this.G.mount.b; if (t.obj) return t.obj.p.clone(); if (t.side) { const F = b.frame(t.s); return F.p.addScaledVector(F.r, t.side * F.h * 1.05).addScaledVector(V3(0, 1, 0), F.h * .30); } return b.top(t.s, 0, .15); }
  // What would a throw from o along d catch?
  pick(o, d, call) {
    const G = this.G, b = G.mount.b; let best = null, bs = 1e9; const test = (t, cone, near, far, w = 1) => { const p = this.point(t), v = p.clone().sub(o), L = v.length(); if (L < near || L > far) return; const a = Math.acos(clamp(v.dot(d) / L, -1, 1)); if (a > cone) return; const c = a * w + L * .0006; if (c < bs) { bs = c; best = t; t.p = p; } };
    if (call) { for (let s = 8; s < 226; s += 6) { const F = b.frame(s), side = Math.sign((o.x - F.p.x) * F.r.x + (o.z - F.p.z) * F.r.z) || 1, p = F.p.y + F.h * .3; if (p > groundH(F.p.x, F.p.z) + 1) test({ s, side }, .60, 3, 130); } return best; }
    for (const h of [...G.dredge.hookable(), ...G.city.hookable()]) test({ obj: h }, .34, 8, 190, .8); for (let s = -7; s < 226; s += 7) if (s < 0 || s > 36) if (Math.abs(s - G.seatS) > 13) test({ s }, .55, 9, 230); return best;
  }
  launch(i, o, dir, sp) { const G = this.G, h = G.rider.hands[i], call = G.state === 'call', t = this.pick(o, dir, call), inv = G.rider.rig.matrixWorld.clone().invert(); G.audio.play('whoosh', { vol: .7, rate: 1.3 }); this.s[i] = { st: 'fly', t, k: 0, T: t ? o.distanceTo(t.p) / 78 + .12 : 1, from: o.clone().applyMatrix4(inv), p: o.clone(), v: dir.clone().multiplyScalar(clamp(sp, 26, 70)), g: null, age: 0 }; h.busy = h.hooked = true; }
  update(dt, live) {
    const G = this.G, R = G.rider, call = G.state === 'call'; let n = 0, r = 0, gn = 0; const glow = (p, s, c, a) => { if (gn < 6) { setI(this.gm, gn, p.x, p.y, p.z, 0, 0, 0, s); tintI(this.gm, gn++, c[0], c[1], c[2], a); } };
    for (const h of R.hands) {
      const i = h.i; let q = this.s[i]; const { o, d } = R.aim(i), hand = h.p.clone().applyMatrix4(R.rig.matrixWorld), gaze = V3(0, 0, -1).applyQuaternion(R.cam.quaternion).transformDirection(R.rig.matrixWorld);
      if (!live) { if (q) { this.s[i] = null; h.busy = h.hooked = false; } continue; }
      if (!q && !R.desktop && h.squeeze && !h.was.squeeze && !h.rein && !h.busy && (call ? G.call.canHook : h.low && !h.over)) { q = this.s[i] = { st: 'held' }; h.busy = h.hooked = true; R.buzz(i, .7, 60); G.audio.play('draw', { vol: .5, rate: .8 }); }
      if (!q) { if (h.hooked) { h.hooked = false; if (!h.squeeze) h.busy = false; else h.hooked = true; } continue; }
      if (q.st === 'held') {
        setI(this.m, n++, o.x, o.y, o.z, Math.asin(clamp(d.y, -1, 1)), Math.atan2(-d.x, -d.z), G.time * 2, 1); const t = this.pick(o, gaze, call); if (t) glow(t.p, .8 + .25 * Math.sin(G.time * 9), [.2, 1.7, 1.6], .8);
        if (h.trig && !h.was.trig) this.launch(i, o, d, 60); else if (!h.squeeze) { const sp = h.vel.length(); if (sp > .7) this.launch(i, o, h.vel.clone().transformDirection(R.rig.matrixWorld).addScaledVector(gaze, .7).normalize(), sp * 20); else { this.s[i] = null; } }
        continue;
      }
      q.age += dt;
      if (q.st === 'fly') { if (q.t) { q.k += dt / q.T; const A = q.from.clone().applyMatrix4(R.rig.matrixWorld), B = this.point(q.t), D = A.distanceTo(B), was = q.p.clone(); q.p = A.lerp(B, clamp(q.k)); q.p.y += Math.sin(Math.PI * clamp(q.k)) * Math.min(12, D * .10); q.d = q.p.clone().sub(was).normalize(); if (q.k >= 1) { q.st = 'set'; q.age = 0; G.audio.play('hit', { vol: .8, rate: .6 }); G.audio.play('crunch', { p: B, vol: .5, rate: 1.7 }); R.buzz(i, 1, 100); G.ps.burst(B, 8, 9, [.8, 1.5, 1.2], { size: .3, life: .5 }); G.onHook && G.onHook(q.t); } } else { q.v.y -= 16 * dt; q.p.addScaledVector(q.v, dt).addScaledVector(G.combat.rv, dt); q.d = q.v.clone().normalize(); if (q.age > 1.1) { this.s[i] = null; if (!h.squeeze) h.busy = false; continue; } } }
      else { // line is set: grip and pull, or squeeze the trigger
        if (q.t.obj && q.t.obj.gone()) { this.s[i] = null; continue; } q.p = this.point(q.t); const far = hand.distanceTo(q.p); if (far > 240 || q.age > 11) { this.s[i] = null; continue; }
        if (q.st === 'set') { if (h.squeeze && (!h.was.squeeze || !q.g)) q.g = h.p.clone(); const to = q.p.clone().applyMatrix4(R.rig.matrixWorld.clone().invert()).sub(h.p).normalize(); const pull = q.g && h.squeeze ? -h.p.clone().sub(q.g).dot(to) : 0; h.charge.value = Math.max(h.charge.value, .5); if (pull > .15 || (h.trig && !h.was.trig) || (R.desktop && q.age > .28)) { q.st = 'pull'; q.age = 0; R.buzz(i, 1, 160); if (q.t.obj) { q.t.obj.rip(hand); q.st = 'done'; } else if (q.t.side) { G.call.attach(q.t); q.st = 'tow'; } else G.zip(q.t.s); } glow(q.p, .7, [.2, 1.7, 1.6], .9); }
        else if (q.st === 'done' || (q.st === 'pull' && !G.zipping) || (q.st === 'tow' && G.state !== 'call')) { this.s[i] = null; continue; } if (q.st === 'tow') q.age = 0;
      }
      const dd = q.d || V3(0, 0, -1), sag = q.st === 'fly' ? .9 : q.st === 'set' ? 1.6 : .12, N = 12; setI(this.m, n++, q.p.x, q.p.y, q.p.z, Math.asin(clamp(dd.y, -1, 1)), Math.atan2(-dd.x, -dd.z), 0, q.t && q.t.obj ? 4 : 2.4);
      let a = hand; const L = hand.distanceTo(q.p); for (let k = 1; k <= N; k++) { const t = k / N, b = hand.clone().lerp(q.p, t); b.y -= sag * 4 * t * (1 - t) * Math.min(1, L / 30); if (r < 48) segI(this.rope, r++, a, b, .011 + L * .00035 * t); a = b; }
    }
    done(this.m, n); done(this.rope, r); done(this.gm, gn);
  }
}
