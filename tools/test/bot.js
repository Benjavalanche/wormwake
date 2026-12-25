// Autopilot for soak tests: plays a mode through the same keys a desktop player has. Load on /?test, then await bot('fields', 400).
window.bot = (mode, secs = 400, o = {}) => {
  const K = G.rider.keys, wrap = a => ((a + Math.PI) % 6.28318 + 6.28318) % 6.28318 - Math.PI, log = [], out = { mode, maxTris: 0, maxCalls: 0, maxVy: 0, hits: 0, hooks: 0, spits: 0, zones: {} };
  if (o.fresh !== false) { G.toHub(); G.fading = null; G.save.opt.call = 1; G.step(.2); G.choose(mode); G.step(1.5); }
  let t = 0, st = -9, hp = 100, y = 0, vy = 0, lastHook = 0, stuck = 0, lp = G.mount.p.clone(); const hurt = G.hurt; G.hurt = (n, w) => { out.hits++; out.why = out.why || {}; out.why[w || 'orb'] = (out.why[w || 'orb'] || 0) + 1; if (o.god) { G.st.hp = 100; } hurt(n, w); if (o.god) G.st.hp = 100; };
  const dt = 1 / 60; G.noRender = true;
  while (t < secs && G.state === 'ride') {
    if (G.stage !== st) { st = G.stage; log.push([+t.toFixed(0), G.stg && G.stg() ? G.stg().n : mode, Math.round(G.st.hp)]); }
    const m = G.mount, q = G.nav(); let d = 0, D = 999; if (q) { d = wrap(Math.atan2(-(q.x - m.p.x), -(q.z - m.p.z)) - m.yaw); D = Math.hypot(q.x - m.p.x, q.z - m.p.z); if (D < 110 && Math.abs(d) > 1.0 && q.n !== 'Gate') d = 0; if (G.city.on && G.city.lensOn && G.city.L.near && D < 130) d = 0; }
    K.KeyA = d > .06; K.KeyD = d < -.06; K.ShiftLeft = Math.abs(d) < .3 && D > 90 && m.boost > .3; K.KeyE = G.gut > 0 && Math.abs(d) < .15 && D < 160 && Math.random() < .3; if (K.KeyE) out.spits++;
    K.KeyR = !K.KeyR && G.st.roar >= 100 && (D < 90 || (G.combat.boss && G.combat.boss.st === 'rear')); K.Space = q && q.n === 'Raider' ? false : Math.random() < .004;
    const s = G.combat.skiffs[0], B = G.combat.boss; let a = null; if (B) { const n = B.nodes.find(n => n.hp > 0); a = n && n.p; } else if (s) a = { x: s.x, y: s.y + 1, z: s.z }; else if (G.combat.orbs[0]) a = G.combat.orbs[0]; else if (q) a = { x: q.x, y: G.groundH(q.x, q.z) + 24, z: q.z };
    if (a) { const h = G.headW, R = G.rider; R.mouse.rx = Math.atan2(-(a.x - h.x), -(a.z - h.z)) - R.rig.rotation.y; R.mouse.ry = Math.atan2(a.y - h.y, Math.hypot(a.x - h.x, a.z - h.z)); }
    const F = G.crew.S.filter(q => q.st !== 'jump' && q.st !== 'die').sort((x, y) => x.d - y.d)[0]; if (F) { if (G.crew.knife < 0) G.crew.draw(1); const R = G.rider, hd = R.cam.position; R.mouse.rx = Math.atan2(-(F.lx - hd.x), -(F.lz - hd.z)); R.mouse.ry = -.2; out.fights = (out.fights || 0) + 1; } else if (G.crew.knife >= 0) G.crew.sheathe(); out.allies = Math.max(out.allies || 0, G.crew.B.length);
    G.rider.mouse.down = F ? F.d < 2 && Math.random() < .10 : !!(s || B || G.combat.orbs[0] || (q && D < 160)); K.KeyG = false; if (o.hooks !== false && t - lastHook > 5 && D < 170 && q && /Dredger|tower/.test(q.n)) { K.KeyG = true; lastHook = t; out.hooks++; }
    const y0 = G.rider.rig.position.y; G.step(dt * 3 - .001, dt); t += dt * 4; const v = (G.rider.rig.position.y - y0) / (dt * 4); if (!G.zipping && !G.fading) { out.maxVy = Math.max(out.maxVy, Math.abs(v)); out.vyn = (out.vyn || 0) + 1; out.vys = (out.vys || 0) + Math.abs(v); }
    if (o.tris && (out.f = (out.f || 0) + 1) % 90 === 0) { G.noRender = false; G.step(.001); G.noRender = true; const I = G.r.info.render; if (I.triangles > out.maxTris) { out.maxTris = I.triangles; out.at = G.stg && G.stg() ? G.stg().n : ''; } out.maxCalls = Math.max(out.maxCalls, I.calls); } if (G.err) { out.err = G.err; break; } if (!isFinite(m.p.x + m.p.y + m.p.z)) { out.err = 'NaN'; break; } if (window.__stop) break;
  }
  Object.keys(K).forEach(k => K[k] = false); G.rider.mouse.down = false; G.hurt = hurt; G.noRender = false; G.step(.02);
  const top = G.combat.kills; return JSON.stringify({ ...out, meanVy: +(out.vys / out.vyn).toFixed(2), maxVy: +out.maxVy.toFixed(1), t: Math.round(t), state: G.state, hp: Math.round(G.st.hp), score: G.st.score, shards: G.st.shards, kills: top, tris: G.r.info.render.triangles, calls: G.r.info.render.calls, log });
};
