// Playing on a PC screen: keyboard, mouse and game controller, the outside camera, the aiming dot, wide screens and automatic detail.
import * as THREE from 'three'; import { V3, U, clamp, lerp, damp, smooth, wrapPi } from './shared.js'; import { groundH } from './ground.js';
export const isPC = !/Quest|OculusBrowser|Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);

// action: keys, controller button (standard layout), what to call each in messages
const BIND = {
  leap: [['Space'], 0, 'Space', 'A'], skim: [['KeyS', 'ArrowDown'], 1, 'S', 'B'], surge: [['KeyW', 'ArrowUp', 'ShiftLeft', 'ShiftRight'], 4, 'W', 'LB'], spit: [['KeyE'], 2, 'E', 'X'], roar: [['KeyR'], 3, 'R', 'Y'], hook: [['KeyG'], 5, 'G', 'RB'],
  fire: [[], 7, 'Click', 'RT'], guard: [[], 6, 'Right-click', 'LT'], lance: [['KeyF'], 11, 'F', 'R3'], duck: [['KeyC'], 10, 'C', 'L3'], blade: [['KeyQ'], 13, 'Q', 'D-pad down'], wrist: [['Tab'], 12, 'Tab', 'D-pad up'],
  map: [['KeyM'], 14, 'M', 'D-pad left'], act: [['KeyT', 'KeyJ'], 15, 'T', 'D-pad right'], view: [['KeyV'], 8, 'V', 'View'], pause: [['Escape'], 9, 'Esc', 'Menu'], steer: [[], -1, 'A and D', 'the left stick'], look: [[], -1, 'Mouse', 'Right stick'],
};
const NAMES = Object.keys(BIND), FOV = [62, 70, 78, 88], LOOK = [.45, .7, 1, 1.45, 2], WIDEST = Math.tan(Math.PI / 3), T0 = Math.tan(39 * Math.PI / 180);
// [particles, distant detail, sharpness], best first. Auto starts at the second and follows the frame rate down and back up.
const TIERS = [[1.3, 1.9, 1.25], [1, 1, 1], [.8, .85, .8], [.6, .65, .64], [.45, .5, .5]];
const E = new THREE.Euler(), M = new THREE.Matrix4(), O = [0, 0, 0, 0, 0];

export class PC {
  constructor(G, canvas, test) {
    this.G = G; this.cv = canvas; this.test = test; this.o = { steer: 0, pitch: 0 }; for (const n of NAMES) this.o[n] = false; this.hit = {}; this.block = {}; this.now = {}; this.was = {}; this.pad = null; this.usePad = false; this.navs = false; this.fail = 0; this.k = 0; this.zoom = 1; this.lift = 0; this.D = 27; this.tier = 1; this.fk = 1; this.guardT = 0; this.swat = 0; this.quiet = 0; this.acc = this.n = this.good = 0; this.wait = 20;
    const c = this.c2 = new THREE.PerspectiveCamera(78, 1, .05, 16000); G.scene.add(c); this.eye = G.cam; this.p = V3(); this.f = V3(0, 0, -1);
    const d = this.dot = document.createElement('div'); d.style.cssText = 'position:fixed;left:50%;top:50%;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;pointer-events:none;display:none;background:radial-gradient(circle,#fff1dc 0 2px,#1a0f06aa 3px,transparent 4px);border:2px solid transparent;transition:border-color .12s,transform .12s'; document.body.append(d);
    const live = () => G.flat && !test && G.rider.desktop, K = () => G.rider.keys, m = () => G.rider.mouse;
    addEventListener('keydown', e => { this.usePad = false; if (!e.repeat) this.hit[e.code] = true; if (!e.repeat && e.altKey && e.code === 'Enter') this.full(); });
    addEventListener('mousemove', e => { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 2) { this.navs = false; this.usePad = false; canvas.style.cursor = ''; } });
    addEventListener('contextmenu', e => { if (G.flat) e.preventDefault(); });
    addEventListener('wheel', e => { this.zoom = clamp(this.zoom * (e.deltaY > 0 ? 1.12 : .89), .55, 2.2); }, { passive: true });
    addEventListener('mouseup', e => { if (e.button === 2) m().right = false; if (e.button === 1) K().KeyG = false; });
    canvas.addEventListener('mousedown', e => {
      this.usePad = this.navs = false; if (!document.pointerLockElement) { m().x = e.clientX / innerWidth * 2 - 1; m().y = 1 - e.clientY / innerHeight * 2; }
      if (G.panel.view) { if (e.button === 0) G.mclick = true; return; }
      if (G.flat && !test && !document.pointerLockElement) { this.lock(); if (!m().drag) return; } // the first click only takes the mouse
      this.hit['m' + e.button] = true; if (e.button === 0) { G.mclick = true; m().down = true; } else if (e.button === 2) m().right = true; else if (e.button === 1) { K().KeyG = true; e.preventDefault(); }
    });
    document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) { this.fail = 0; m().drag = false; } else if (live() && !G.panel.view && !this.usePad) { this.stop = true; this.quiet = G.time + .4; } });
    addEventListener('blur', () => { m().right = false; if (live() && !G.panel.view) this.stop = true; });
    addEventListener('gamepaddisconnected', () => { if (live() && this.usePad && !G.panel.view) this.stop = true; });
    addEventListener('resize', () => { if (!G.r.xr.isPresenting) this.fit(); });
  }
  key(n) { return BIND[n][this.usePad ? 3 : 2]; }
  labels(n) { return [BIND[n][2], BIND[n][3]]; }

  // ---- Input ----
  readPad() {
    let P = null; try { for (const g of navigator.getGamepads()) if (g && g.connected && g.buttons.length >= 12 && (g.mapping === 'standard' || !P)) { P = g; if (g.mapping === 'standard') break; } } catch { /* blocked by the browser */ }
    this.pad = P; if (!P) return null; const dz = v => Math.abs(v || 0) < .16 ? 0 : (v - Math.sign(v) * .16) / .84, a = P.axes, q = { b: P.buttons.map(b => b.pressed || b.value > .35), lx: dz(a[0]), ly: dz(a[1]), rx: dz(a[2]), ry: dz(a[3]) };
    if (q.b.some(Boolean) || Math.abs(q.lx) + Math.abs(q.ly) + Math.abs(q.rx) + Math.abs(q.ry) > .3) { this.usePad = true; this.cv.style.cursor = 'none'; } return q;
  }
  poll(dt) {
    const G = this.G, R = G.rider, K = { ...R.keys }, o = this.o, m = R.mouse, P = this.readPad(), b = i => !!(P && P.b[i]), key = (...c) => c.some(q => K[q]), menu = !!G.panel?.view || (!G.flat && !this.test), opt = G.save.opt, fly = G.state === 'fly';
    const H = this.hit; this.hit = {}; for (const c in H) K[c] = true; // a tap shorter than one frame still counts
    const raw = {}; for (const n of NAMES) raw[n] = BIND[n][0].some(c => K[c]) || b(BIND[n][1]); raw.fire ||= !!(m.down || H.m0); raw.guard ||= !!(m.right || H.m2); const down = P ? P.ly : 0; if (!fly && G.state !== 'call' && down > .7) raw.skim = true;
    for (const n of NAMES) { if (menu) { this.block[n] = raw[n]; o[n] = false; } else if (this.block[n]) { if (!raw[n]) this.block[n] = false; o[n] = false; } else o[n] = raw[n]; } // whatever closed the menu must be let go before it counts
    o.steer = menu ? 0 : clamp((key('KeyD', 'ArrowRight') ? 1 : 0) - (key('KeyA', 'ArrowLeft') ? 1 : 0) + (P ? P.lx : 0), -1, 1); o.pitch = menu ? 0 : clamp((key('KeyS', 'ArrowDown') ? 1 : 0) - (key('KeyW', 'ArrowUp') ? 1 : 0) + down, -1, 1); o.fold = o.duck || (!menu && b(1));
    if (P && !menu) { const s = LOOK[opt.look] * dt, z = v => Math.sign(v) * Math.abs(v) ** 1.7; m.rx -= z(P.rx) * 3.0 * s; m.ry = clamp(m.ry - z(P.ry) * 2.1 * s * (opt.flip ? -1 : 1), -1.3, 1.3); }
    this.was = this.now; this.now = { ok: b(0) || key('Enter', 'NumpadEnter', 'Space'), esc: b(1) || key('Escape') || (b(9) && G.state === 'pause'), x: (key('ArrowRight') || b(15) ? 1 : 0) - (key('ArrowLeft') || b(14) ? 1 : 0) || (P && Math.abs(P.lx) > .5 ? Math.sign(P.lx) : 0), y: (key('ArrowDown') || b(13) ? 1 : 0) - (key('ArrowUp') || b(12) ? 1 : 0) || (P && Math.abs(P.ly) > .5 ? Math.sign(P.ly) : 0), pa: b(0) || b(7) };
    if (!menu && this.now.pa && !this.was.pa) G.mclick = true; if (o.view && !this.vh && G.state !== 'call') { opt.view = 1 - opt.view; G.audio.play('ui', { vol: .4, rate: 1.5 }); G.saveNow(); } this.vh = o.view;
    if (!this.test && G.state === 'hub') m.ry = G.flat ? damp(m.ry, -.42, 4, dt) : .10; // the title looks out over the dunes, then down to the table
    this.guardT = Math.max(0, this.guardT - dt); this.swat = Math.max(0, this.swat - dt); if (o.guard && !this.gh) { this.guardT = .45; this.swat = .38; G.audio.play('whoosh', { vol: .45, rate: 1.9 }); } this.gh = o.guard;
    if (this.stop && !menu && ['ride', 'fly', 'call'].includes(G.state) && !G.fading) { this.stop = false; G.pause(); } if (menu) this.stop = false; if (this.again > 0 && (this.again -= dt) <= 0) this.lock();
    return o;
  }
  // Arrows, D-pad or stick move the highlight; Enter or A presses it; Esc or B goes back. True while the mouse should keep out of it.
  menu(dt) {
    const G = this.G, P = G.panel, n = this.now, w = this.was; if (!G.flat && !this.test) { if (this.pad && n.ok && !w.ok) G.start?.(); return true; } if (this.view0 !== P.view) { this.view0 = P.view; if (this.usePad) this.navs = true; if (this.navs && P.hot < 0) P.step(0, 0); }
    const moved = n.x !== w.x || n.y !== w.y; if (n.x || n.y) { this.rep = moved ? .38 : (this.rep || 0) - dt; if (moved || this.rep <= 0) { if (!moved) this.rep = .13; this.navs = true; P.step(n.x, n.x ? 0 : n.y); } }
    if (n.ok && !w.ok) { const lit = P.hot >= 0; if (!lit) { this.navs = true; P.step(0, 0); } if (lit || G.state === 'pause') P.press(); } else if (n.esc && !w.esc && G.time > this.quiet && G.time > (G.pausedAt || 0) + .05) { const b = P.btn.find(q => q.b.t.startsWith('‹')); if (b) b.b.go(); else if (G.state === 'pause') G.resume(); } return this.navs;
  }
  lock() { const m = this.G.rider.mouse; if (!this.G.rider.desktop || this.test || !this.G.flat || document.pointerLockElement || this.G.panel.view) return; const no = () => { if (++this.fail > 8) m.drag = true; else this.again = .3; }; try { const p = this.cv.requestPointerLock(); p?.catch?.(no); } catch { no(); } } // browsers refuse for a second after Esc, so ask again
  full(on = !document.fullscreenElement) { try { if (!on) document.exitFullscreen?.()?.catch?.(() => {}); else document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.then?.(() => navigator.keyboard?.lock?.(['Escape'])?.catch?.(() => {}), () => {}); } catch { /* not allowed here */ } }
  rumble(i, s, ms) { const a = this.pad?.vibrationActuator, t = performance.now(); if (!a || !this.usePad || (t < (this.rt || 0) && s <= this.rs)) return; this.rt = t + Math.max(50, ms * .8); this.rs = s; try { a.playEffect('dual-rumble', { duration: Math.max(30, ms), strongMagnitude: clamp(s * (i ? .5 : .85)), weakMagnitude: clamp(s * (i ? .8 : .45)) })?.catch?.(() => {}); } catch { /* no motors */ } }

  // ---- Cameras ----
  fit() { // very wide screens keep a natural view: the sides stop at 120 degrees
    const G = this.G, a = innerWidth / innerHeight, v = Math.min(FOV[G.save.opt.fov] * Math.PI / 360, Math.atan(WIDEST / a)); this.tv = Math.tan(v); this.fk = this.tv / T0; for (const c of [G.cam, this.c2]) { c.fov = v * 360 / Math.PI; c.aspect = a; c.updateProjectionMatrix(); } G.r.setSize(innerWidth, innerHeight); this.setTier(this.tier);
  }
  // From outside, the rider looks at whatever the outside camera is pointing at.
  converge(c) { if (!(this.k > 0) || !this.P) return; const l = this.P.clone().applyMatrix4(M.copy(this.G.rider.rig.matrixWorld).invert()).sub(c.position), e = smooth(0, 1, this.k), m = this.G.rider.mouse; c.rotation.set(lerp(m.ry, Math.atan2(l.y, Math.hypot(l.x, l.z)), e), m.rx + wrapPi(Math.atan2(-l.x, -l.z) - m.rx) * e, 0, 'YXZ'); }
  target(from, dir) { // what lies under the dot: an enemy, the worm itself, or the sand
    const G = this.G, t = G.combat.pick(from, dir, .05, 420), b = G.mount.b, q = V3(); if (t) return G.combat.pos(t).clone(); let best = 420; if (b.on && !G.mount.cave) for (let s = 0; s < 270; s += 7) { b.pos(s, O); q.set(O[0], O[1], O[2]).sub(from); const a = q.dot(dir); if (a > 8 && a < best && Math.sqrt(Math.max(0, q.lengthSq() - a * a)) < 8) best = a - 6; }
    for (let a = 20; a < best; a += 10) { q.copy(from).addScaledVector(dir, a); if (q.y < groundH(q.x, q.z)) { best = a; break; } } return from.clone().addScaledVector(dir, best);
  }
  view(dt) {
    const G = this.G, R = G.rider, S = G.state, C = this.c2, head = G.cam, play = S === 'ride' || S === 'fly' || S === 'vault' || S === 'end', hold = S === 'pause' && G.prev !== 'call';
    if (R.desktop && S === 'vault' && G.vault) { const v = G.vault, t = v.look || v.end(1), dx = t.x - R.rig.position.x, dz = t.z - R.rig.position.z; if (dx * dx + dz * dz > 30) R.mouse.rx += wrapPi(Math.atan2(-dx, -dz) - R.rig.rotation.y - R.mouse.rx) * (1 - Math.exp(-dt * 4)); } // a jump turns you toward where you are going
    if (!R.desktop || !(play || hold)) this.k = 0; else if (play) { const fight = G.crew.knife >= 0 || G.crew.S.some(q => q.st !== 'die'), want = G.save.opt.view && !fight && !G.mount.cave; this.k = clamp(this.k + (want ? dt / 1.1 : -dt / .4)); }
    const e = smooth(0, 1, this.k), out = e > 0; R.outside(e > .12);
    if (out) {
      const fly = G.on === 'ray', rw = R.rig.rotation.y, yaw = (this.yw = this.out ? this.yw + wrapPi(rw - this.yw) * (1 - Math.exp(-dt * (fly ? 4 : 2.4))) : rw) + R.mouse.rx, pit = R.mouse.ry, B = R.rig.position, H = G.headW, c = Math.cos(pit); if (!this.out) { this.fy = B.y; this.lift = 0; this.D = fly ? 19 : 27; } this.D = damp(this.D, fly ? 19 : S === 'vault' ? 24 : 27, 2.2, dt); this.fy = Math.abs(B.y - this.fy) > 40 ? B.y : damp(this.fy, B.y, 7, dt);
      const D = this.D * this.zoom, h = lerp(3.2, 6.2, clamp((this.D - 19) / 8)), x = B.x + Math.sin(yaw) * c * D, z = B.z + Math.cos(yaw) * c * D, y = this.fy + h * Math.min(1.3, this.zoom) - Math.sin(pit) * D; let need = groundH(x, z) + 4 - y;
      if (G.mount.b.on) for (let s = 0; s < 200; s += 9) { G.mount.b.pos(s, O); const d = Math.hypot(O[0] - x, O[2] - z); if (d < 15) need = Math.max(need, O[1] + 13.5 * Math.sqrt(1 - (d / 15) ** 2) - y); const t = ((O[0] - x) * (H.x - x) + (O[2] - z) * (H.z - z)) / (D * D * c * c + 1); if (t > .1 && t < .8 && Math.hypot(x + (H.x - x) * t - O[0], z + (H.z - z) * t - O[2]) < 8) need = Math.max(need, Math.min(16, (O[1] + 11 - H.y * t) / (1 - t) - y)); } need = Math.max(0, need); // never inside the worm, and never with its neck between you and the rider this.lift = damp(this.lift, need, need > this.lift ? 9 : 2, dt);
      C.position.set(x, Math.max(y + this.lift, groundH(x, z) + 1.5), z).lerp(G.headW, 1 - e); C.quaternion.setFromEuler(E.set(pit - Math.atan2(this.lift, D) * .6, yaw, 0, 'YXZ')); C.updateMatrixWorld(); if (play) this.P = this.target(C.position, V3(0, 0, -1).applyQuaternion(C.quaternion));
    } else this.P = null; this.out = out;
    const cam = out ? C : head; if (cam !== this.eye) { this.eye = cam; cam.add(R.shell); if (!out) G.wrist.arm(R.hands[R.wristHand].m, R.wristHand ? 1 : -1); }
    if (out) { if (G.wrist.m.parent !== C) C.add(G.wrist.m); const s = R.wristHand ? 1 : -1, r = R.wristBig ? 0 : R.raise || 0; G.wrist.m.quaternion.identity(); G.wrist.m.position.set(s * .20, -.10 - (1 - r) * .2, -.262 / this.fk); G.wrist.m.visible = r > .02; } else G.wrist.m.visible = true;
    cam.updateWorldMatrix(true, false); this.p.setFromMatrixPosition(cam.matrixWorld); this.f.set(0, 0, -1).transformDirection(cam.matrixWorld); return cam;
  }
  // The pause page: held up on the forearm, or straight in front of the outside camera.
  mount(panel) { if (this.eye !== this.c2) return; this.c2.add(panel.m); panel.m.quaternion.identity(); panel.m.position.set(0, 0, -.166 / this.tv); }
  aimDot() {
    const G = this.G, s = this.dot.style, S = G.state, on = G.rider.desktop && (G.flat || this.test) && !G.panel.view && G.save.opt.dot && G.crew.knife < 0 && !G.fading && (S === 'ride' || S === 'fly' || (S === 'call' && G.call.ph !== 'strike' && G.call.ph !== 'hang')); s.display = on ? 'block' : 'none'; if (!on || (this.dn = (this.dn || 0) + 1) % 5) return;
    const { o, d } = G.rider.aim(1), t = S === 'call' ? G.call.canHook && G.hooks.pick(o, d, true) : G.combat.pick(o, d, .19, 340); s.borderColor = t ? '#98dccb' : 'transparent'; s.transform = t ? 'none' : 'scale(.6)';
  }

  // ---- Detail ----
  setTier(n) { this.tier = clamp(n, 0, 4); const G = this.G, [p, l, s] = TIERS[this.tier], big = innerWidth * innerHeight, dpr = Math.min(devicePixelRatio, 2); G.ps.scale = p; G.lod = l; G.worms.lod = 72 * l; const cap = this.tier && !G.save.opt.detail ? Math.sqrt(Math.min(1, 5.2e6 / (big * dpr * dpr))) : 1; this.ratio = Math.min(dpr * s * cap, Math.max(1, Math.sqrt(1.5e7 / big))); }
  detail() { this.setTier([1, 3, 2, 1, 0][this.G.save.opt.detail]); this.acc = this.n = this.good = 0; this.wait = 20; }
  before() { const r = this.G.r; if (this.G.rider.desktop && !this.test && this.ratio && Math.abs(r.getPixelRatio() - this.ratio) > .004) r.setPixelRatio(this.ratio); } // resizing clears the picture, so only ever just before drawing
  tune(raw) {
    const G = this.G; if (this.test || !G.flat || G.save.opt.detail || raw > .12 || document.hidden || G.panel.view) return; this.acc += raw; if (++this.n < 75) return; const ms = this.acc / this.n * 1000; this.acc = this.n = 0; G.fps = 1000 / ms;
    if (ms > 19.6 && this.tier < 4) { if (this.up && G.time - this.up < 20) this.wait = Math.min(300, this.wait * 2); this.setTier(this.tier + 1); this.good = 0; this.next = G.time + this.wait; } else if (ms < 17.6 && this.tier > 1) { if (++this.good > 6 && G.time > (this.next || 0)) { this.setTier(this.tier - 1); this.good = 0; this.up = G.time; } } else this.good = 0;
  }
  // The first few rides explain the keys.
  coach(t) { const G = this.G; if (!G.rider.desktop || G.save.opt.seen > 2 || this.told === G.mode || t < 2.5 || G.state !== 'ride') return; this.told = G.mode; G.save.opt.seen++; G.saveNow(); G.toast('STEER WITH ' + this.key('steer').toUpperCase(), `${this.key('surge')} surges, ${this.key('leap')} leaps, ${this.key('view')} changes the view`, 7); }
}
// Lines for the How to ride pages: [what, action names or text], fighting page second.
export const PCHELP = pc => { const k = (...n) => { const [a, b] = [0, 1].map(i => n.map(q => BIND[q] ? pc.labels(q)[i] : q).join(' ')); return pc.pad ? a + '   /   ' + b : a; }, t = (a, b) => pc.pad ? a + '   /   ' + b : a; return [
  [['Steer', t('A, D', 'Left stick')], ['Look around', k('look')], ['Leap', k('leap')], ['Surge', t('W or Shift', 'LB')], ['Skim low (hold)', k('skim')], ['Breach', t('Hold S until it coils, then Space', 'Hold B, then A')], ['See it from outside', k('view')], ['Throw a hook where you look', t('G or middle click', 'RB')], ['Read your wrist, change its page', t('Tab, M', 'D-pad up, left')], ['Radio, jump to and from the Skyray', k('act')], ['Pause', k('pause')]],
  [['Fire the caster', k('fire')], ['Throw a lance', k('lance')], ['Spit swallowed wreckage', k('spit')], ['Roar when charged', k('roar')], ['Draw or sheathe the blade', k('blade')], ['Slash, block a cut', t('Click, right-click', 'RT, LT')], ['Swat back a glowing orb', k('guard')], ['Duck', k('duck')], ['Fly: bank, climb, dive', t('A D, S, W', 'Left stick')], ['Fly: beat, fold, drop fire', t('Space, C, E', 'A, B, X')]]]; };
