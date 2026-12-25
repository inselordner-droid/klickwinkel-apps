/* Spiel-Bausteine für Physik, Abenteuer, Parcours, Tower Defense und Flug-Parcours.
   makeSpiel(R) hängt sich an die Laufzeit R; XS sind die zusätzlichen Block-Befehle für interp.js (this = Interp). */
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { heads, walk } from './blockdefs.js';
import { heightAt } from './world.js';
const V3 = THREE.Vector3, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), tq = new THREE.Quaternion(), te = new THREE.Euler(), tv = new V3(), tw = new V3();
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fld = (b, n, d = '') => b.fields && b.fields[n] != null ? b.fields[n] : d, fn = (b, n, d = 0) => { const v = +fld(b, n, d); return Number.isFinite(v) ? v : d; };
/* Material: Reibung f, Sprung r, Dichte d (Wasser = 1, darunter schwimmt es), gs = Schwerkraft-Faktor */
export const MATS = { holz: { f: .6, r: .2, d: .6 }, gummi: { f: .9, r: .85, d: .45 }, eis: { f: .01, r: .05, d: .9 }, stein: { f: .85, r: .05, d: 2.6 }, metall: { f: .4, r: .1, d: 7 }, ballon: { f: .4, r: .5, d: .1, gs: -.18 } };
const fmt = t => { const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1).replace('.', ','); };
const BAG = '<svg viewBox="0 0 24 24"><path fill="#C98A4B" d="M5 8h14l-1.2 12.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2" fill="none" stroke="#8A5A2B" stroke-width="2"/></svg>';

export function makeSpiel(R) {
  const S = {
    bag: new Map(), answer: 0, quest: '', watch: null, goals: {}, goalDone: new Set(), zones: [], rings: [], ringI: 0, pads: [], wave: 0, waves: 0, next: null, ropes: [], fxT: 0,
    /* einmal nach dem Aufbau: Seile für Seilrutschen zeichnen, Wellen zählen */
    init() {
      const seen = new Set(); for (const o of R.W.objs) for (const h of heads(o.bl)) for (const b of walk(h)) { if (b.type === 'm_zip') seen.add(String(fld(b, 'W', 'B'))); if (b.type === 'b_next') S.waves++; }
      for (const w of seen) { const P = R.paths[w]; if (!P || P.length < 2) continue; const C = new THREE.CurvePath(); for (let i = 0; i < P.length - 1; i++) C.add(new THREE.LineCurve3(P[i].clone().add(new V3(0, .2, 0)), P[i + 1].clone().add(new V3(0, .2, 0)))); const m = new THREE.Mesh(new THREE.TubeGeometry(C, P.length * 12, .045, 5), new THREE.MeshLambertMaterial({ color: '#3B3650' })); R.scene.add(m); S.ropes.push(m); }
    },
    /* ---- Physik ---- */
    /* fester Körper mit Material (aus collide() aufgerufen, wenn e.phys gesetzt ist) */
    body(e) {
      const P = R.world, z = e.size, ph = e.phys, M = MATS[ph.m] || MATS.holz; let d;
      if (ph.s === 'ball') d = RAPIER.ColliderDesc.ball(Math.max(.05, Math.max(e.half.x, e.half.y, e.half.z) * z)).setTranslation(e.mid.x * z, e.mid.y * z, e.mid.z * z);
      else { const pts = R.geo(e).v; d = pts.length > 11 ? RAPIER.ColliderDesc.convexHull(pts) || null : null; if (!d) d = RAPIER.ColliderDesc.cuboid(Math.max(.02, e.half.x * z), Math.max(.02, e.half.y * z), Math.max(.02, e.half.z * z)).setTranslation(e.mid.x * z, e.mid.y * z, e.mid.z * z); }
      tq.setFromEuler(te.set(e.rx, e.yaw, e.rz, 'YXZ')); const vol = e.half.x * e.half.y * e.half.z * 8 * z * z * z + .01;
      const B = RAPIER.RigidBodyDesc.dynamic().setLinearDamping(ph.s === 'ball' ? .08 : .15).setAngularDamping(ph.s === 'ball' ? .12 : .4).setCcdEnabled(true).setGravityScale(M.gs ?? 1).setTranslation(e.pos.x, e.pos.y, e.pos.z).setRotation(tq);
      e.body = P.createRigidBody(B); d.setDensity(clamp(40 * M.d / vol, .02, 400)).setFriction(M.f).setRestitution(M.r);
      if (M.r > .5) d.setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Max); if (M.f < .1) d.setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min);
      e.col = P.createCollider(d, e.body); e.kind = 'dyn'; e.dens = M.d; return true;
    },
    phys(e, s, m) { e.phys = { s, m }; e.solid = null; R.setSolid(e, 'dyn'); },
    /* Gelenk: w = Wippe (Mitte, kippt quer), p = Pendel (hängt oben), r = Drehkreuz mit Motor */
    joint(e, k, sw) {
      if (e.jt) return; if (!e.phys) e.phys = { s: 'box', m: k === 'p' ? 'metall' : 'holz' }; e.solid = null; R.setSolid(e, 'dyn'); const b = e.body; if (!b) return; const z = e.size;
      const loc = new V3(e.mid.x * z, k === 'p' ? (e.mid.y + e.half.y) * z : e.mid.y * z, e.mid.z * z), q = b.rotation(), Q = new THREE.Quaternion(q.x, q.y, q.z, q.w), at = loc.clone().applyQuaternion(Q).add(e.pos);
      const fix = R.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(at.x, at.y, at.z).setRotation(q)); const ax = k === 'w' ? { x: 0, y: 0, z: 1 } : k === 'p' ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 };
      if (e.half.z > e.half.x && k === 'w') ax.x = 1, ax.z = 0;
      const j = e.jt = R.world.createImpulseJoint(RAPIER.JointData.revolute({ x: 0, y: 0, z: 0 }, { x: loc.x, y: loc.y, z: loc.z }, ax), fix, b, true);
      try { if (k === 'w') { j.setLimits(-.42, .42); } if (k === 'r') j.configureMotorVelocity(sw * Math.PI / 180, 40); } catch { /* ältere Rapier-Version */ }
      if (k === 'p' && sw) { const f = tv.set(0, 0, 1).applyQuaternion(Q); b.setLinvel({ x: f.x * sw, y: 0, z: f.z * sw }, true); }
      if (k === 'r') { b.setAdditionalMass(b.mass() * 4, true); e.motor = sw * Math.PI / 180; }
    },
    zone(e, k, s) { S.zones = S.zones.filter(z => z.e !== e); S.zones.push({ e, k, s }); e.zone = { k, s }; if (k !== 'b') R.setSolid(e, 'durch'); },
    /* steht p in der Zone z? (lokale Box, bei Wind nach oben verlängert) */
    inZone(z, p) {
      const e = z.e, c = Math.cos(-e.yaw), s = Math.sin(-e.yaw), dx = p.x - e.pos.x, dz = p.z - e.pos.z, lx = dx * c + dz * s - e.mid.x * e.size, lz = -dx * s + dz * c - e.mid.z * e.size, hx = e.half.x * e.size + .15, hz = e.half.z * e.size + .15;
      if (Math.abs(lx) > hx || Math.abs(lz) > hz) return -1; const y0 = e.pos.y + (e.mid.y - e.half.y) * e.size, y1 = y0 + e.half.y * 2 * e.size, top = z.k === 'u' ? y1 + 4 + z.s * .6 : z.k === 'b' ? y1 + .8 : y1; if (p.y < y0 - .3 || p.y > top) return -1; return z.k === 'u' ? clamp((p.y - y1) / (top - y1), 0, 1) : 0;
    },
    movers() { const l = []; for (const x of R.ents) if (!x.dead && !x.o.tpl && ((x.kind === 'dyn' && x.body && !x.ball) || x === R.player)) l.push(x); return l; },
    step(dt) {
      const play = R.state === 'play'; S.fxT += dt; const puff = S.fxT > .12; if (puff) S.fxT = 0; const W = R.W.env.water, L = S.zones.length || W != null ? S.movers() : [];
      for (const z of S.zones) { if (z.e.dead) continue; const f = R.dirVec(z.e, 'f');
        if (puff && z.k !== 'b') { const e = z.e, hx = e.half.x * e.size, hz = e.half.z * e.size, p = new V3((Math.random() - .5) * 2 * hx, 0, (Math.random() - .5) * 2 * hz).applyAxisAngle(new V3(0, 1, 0), e.yaw).add(e.pos); p.y = e.pos.y + (e.mid.y + e.half.y) * e.size; R.burst(p, z.k === 'm' || z.k === 'z' ? '#B9A8FF' : '#FFFFFF', 1, z.k === 'u' ? 6 : 2, { g: z.k === 'u' ? -9 : 0, t: .7, s: .09 }); }
        for (const t of L) { const p = t === R.player ? R.center(t) : t.pos; const h = S.inZone(z, t === R.player ? t.pos : p); if (h < 0) continue; const dyn = t.kind === 'dyn' && t.body, m = dyn ? t.body.mass() : 0, fly = t.flyer;
          if (z.k === 'b') { if (dyn) { const v = t.body.linvel(), k = Math.min(1, dt * 6); t.body.setLinvel({ x: v.x + (f.x * z.s - v.x) * k, y: v.y, z: v.z + (f.z * z.s - v.z) * k }, true); } }
          else if (z.k === 'u') { const a = z.s * 4 * (1 - h * .55); if (dyn) t.body.applyImpulse({ x: 0, y: m * a * dt, z: 0 }, true); else if (fly) t.fvy = (t.fvy || 0) + a * dt * .4; else { t.vel.y = Math.min(t.vel.y + a * dt, 9); t.boostT = .15; t.ground = false; } }
          else if (z.k === 'f') { if (dyn) t.body.applyImpulse({ x: f.x * m * z.s * dt * 2, y: 0, z: f.z * m * z.s * dt * 2 }, true); else if (!fly) t.vel.addScaledVector(f, z.s * dt * 6); }
          else { const g = R.g * (1 - (z.k === 'm' ? .3 : .04)); if (dyn) t.body.applyImpulse({ x: 0, y: m * g * dt, z: 0 }, true); else if (!fly) { t.vel.y += g * dt; t.boostT = .15; } } } }
      /* Auftrieb im Wasser: leichter als Wasser schwimmt, schwerer sinkt langsam */
      if (W != null) for (const t of L) { if (t === R.player || !(t.kind === 'dyn' && t.body)) continue; const hy = t.half.y * t.size, c = t.body.translation(), lo = c.y + (t.mid.y - t.half.y) * t.size, fr = clamp((W - lo) / (hy * 2 || 1), 0, 1);
        if (fr > 0 && !t.wet && t.body.linvel().y < -3) { R.burst(new V3(c.x, W, c.z), ['#BFE6FF', '#FFFFFF'], 10, 4, { t: .6 }); R.sound('splash'); } t.wet = fr > 0; if (!fr) continue; const m = t.body.mass(), up = R.g * fr / Math.max(.05, t.dens ?? .6), v = t.body.linvel(), k = Math.max(0, 1 - fr * 2.2 * dt), w = t.body.angvel();
        t.body.setLinvel({ x: v.x * k, y: (v.y + up * dt) * k, z: v.z * k }, true); t.body.setAngvel({ x: w.x * k, y: w.y * k, z: w.z * k }, true); }
      for (const e of R.ents) if (e.motor && e.jt && e.body) e.body.wakeUp();
      if (!play) return; S.ringStep(); S.padStep(); if (S.next) { S.next.t -= dt; if (S.next.t <= 0) S.nextGo(false); else S.nextBtn(); }
    },
    /* Explosion: schubst alles weg, verletzt in der Nähe, zündet andere Fässer */
    blast(e, F, r) {
      const c = R.center(e); R.fx('boom', e); for (const t of [...R.ents]) { if (t === e || t.dead || t.o.tpl || t.world) continue; const p = R.center(t), d = p.distanceTo(c); if (d > r) continue; const k = 1 - d / r, dir = p.clone().sub(c); dir.y = Math.max(dir.y, 0) + d * .35; dir.normalize();
        if (t.kind === 'dyn' && t.body && !t.ball) { const m = t.body.mass(); t.body.applyImpulse({ x: dir.x * m * F * k, y: dir.y * m * F * k, z: dir.z * m * F * k }, true); t.body.applyTorqueImpulse({ x: (Math.random() - .5) * m * 2, y: 0, z: (Math.random() - .5) * m * 2 }, true); }
        else if (t === R.player) { if (!t.flyer && !t.ball) { t.vel.addScaledVector(dir, F * k * .7); t.ground = false; t.boostT = .3; } if (k > .45) R.hurt(t, 1, e); }
        else if (t.hp > 0 && !t.dying) R.queueT(.12 + d * .03, () => R.hurt(t, t.foe ? 3 : 1, e)); }
    },
    speed(t) { if (!t) return 0; if (t.kind === 'dyn' && t.body) { const v = t.body.linvel(); return Math.hypot(v.x, v.y, v.z); } if (t === R.player) { if (R.mode === 'car' || t.flyer) return Math.abs(t.sp || 0); return Math.hypot(t.wvx || 0, t.vel.y, t.wvz || 0); } return t.delta.length() / Math.max(1e-3, R.dt); },
    /* ---- Abenteuer ---- */
    take(n, k = 1) { n = String(n).trim() || 'Ding'; S.bag.set(n, (S.bag.get(n) || 0) + k); R.hud(); },
    give(n, k) { n = String(n).trim(); const h = S.bag.get(n) || 0, g = k > 0 ? Math.min(h, k) : h; if (h - g > 0) S.bag.set(n, h - g); else S.bag.delete(n); R.hud(); return g; },
    packBag() { return { bag: [...S.bag], score: R.score, gold: R.gold, hand: R.wf.packe() }; },
    unpackBag(c) { S.bag = new Map(c.bag); R.score = c.score || 0; R.gold = c.gold || 0; R.hud(); if (c.hand) R.queueT(.15, () => R.wf.auspacken(c.hand)); },
    has(n) { return S.bag.get(String(n).trim()) || 0; },
    /* Frage mit Antworten oder Tastenfeld: hält das Spiel an, bis geantwortet ist */
    open(html, keys) { if (R.vr) R.vr.close(); /* Pappbrille aus, sonst sieht man die Frage nicht */ const s = { done: false, v: 0 }; S.box = s; R.input.release(); R.state = 'pause'; R.ask = s; if (R.tt) R.tt.classList.remove('on'); const m = R.menu; m.innerHTML = html; m.classList.add('on', 'ask'); const b = m.querySelector('button'); b && b.focus({ preventScroll: true });
      s.key = ev => { if (keys) keys(ev); }; addEventListener('keydown', s.key, true); return s; },
    close(v) { const s = S.box; if (!s) return; s.v = v; s.done = true; removeEventListener('keydown', s.key, true); S.box = null; R.ask = null; R.menu.classList.remove('on', 'ask'); R.menu.innerHTML = ''; if (R.state === 'pause') { R.state = 'play'; R.last = performance.now(); } },
    ask(q, A) { const l = A.map((a, i) => [a, i + 1]).filter(a => a[0].trim()); return S.open(`<p class="q">${esc(q)}</p>${l.map(([a, i]) => `<button class="btn" data-r="xans" data-i="${i}"><b>${i}</b><span>${esc(a)}</span></button>`).join('')}`, ev => { const n = +ev.key; if (l.some(a => a[1] === n)) { ev.preventDefault(); ev.stopPropagation(); S.close(n); } }); },
    code(want) { let cur = ''; const pad = () => { const d = R.menu.querySelector('.code'); if (d) d.textContent = cur.padEnd(Math.max(4, String(want).length), '·'); }; const s = S.open(`<p class="q">Zahlenschloss</p><div class="code"></div><div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, 'OK'].map(k => `<button class="btn" data-r="xkey" data-k="${k}">${k}</button>`).join('')}</div><button class="btn" data-r="xans" data-i="0">Abbrechen</button>`, ev => { if (/^[0-9]$/.test(ev.key)) S.key(ev.key); else if (ev.key === 'Backspace') S.key('⌫'); else if (ev.key === 'Enter') S.key('OK'); else if (ev.key === 'Escape') S.close(0); else return; ev.preventDefault(); ev.stopPropagation(); });
      S.key = k => { if (k === '⌫') cur = cur.slice(0, -1); else if (k === 'OK') { if (cur === String(want)) { R.sound('power'); S.close(1); return; } R.sound('lose'); const d = R.menu.querySelector('.code'); if (d) { d.classList.remove('bad'); void d.offsetWidth; d.classList.add('bad'); } cur = ''; } else if (cur.length < 8) { cur += k; R.sound('click'); } pad(); }; pad(); return s; },
    /* ---- Parcours ---- */
    timer(a) { const k = 'wb-best-' + R.W.id; if (a === 's') { S.watch = { t0: R.time, run: true }; R.hud(); return; } if (!S.watch || !S.watch.run) return; const t = R.time - S.watch.t0; S.watch = { t, run: false }; let best = +localStorage.getItem(k) || 0;
      if (!best || t < best) { try { localStorage.setItem(k, String(t)); } catch { /* privat */ } R.title((best ? 'Neue Bestzeit! ' : 'Zeit: ') + fmt(t), 3); best = t; } else R.title('Zeit ' + fmt(t) + ' · Bestzeit ' + fmt(best), 3); S.best = best; R.hud(); },
    goal(v) { S.goals[v] = (S.goals[v] || 0) + 1; R.hud(); },
    zip(t, w, v) { const P = R.paths[w]; if (!t || t !== R.player || t.zip || R.fz.im || t.flyer || t.ball || !P || P.length < 2) return; const C = new THREE.CurvePath(); for (let i = 0; i < P.length - 1; i++) C.add(new THREE.LineCurve3(P[i], P[i + 1])); t.zip = { C, len: C.getLength(), u: 0, v }; R.sound('warp'); },
    zipStep(e, dt) { const z = e.zip, I = R.input; z.u += z.v * dt / Math.max(.1, z.len); const end = z.u >= 1 || (R.state === 'play' && I.take('jump') && z.u > .05), p = z.C.getPointAt(Math.min(1, z.u)), d = z.C.getTangentAt(Math.min(1, z.u));
      R.place(e, p.x, p.y - e.half.y * 2 * e.size - .15, p.z); e.yaw = Math.atan2(d.x, d.z); e.ground = false; if (e.mix) R.anim(e, 'jump');
      if (end) { e.zip = null; e.vel.set(d.x * z.v * .5, 2, d.z * z.v * .5); e.boostT = .2; } },
    /* ---- Tower Defense ---- */
    towerMenu(e) { const t = e.twr, up = Math.round(t.cost * .8 * (t.lv + 1)), sell = Math.floor(t.paid * .6), A = { f: 'vorderster', s: 'stärkster', n: 'nächster' }; R.site0 = null; S.tw = e;
      R.menu.innerHTML = `<p class="q">${esc(e.name)} · Stufe ${t.lv + 1}</p>${t.lv < 3 ? `<button class="btn" data-r="xup" ${R.gold < up ? 'disabled' : ''}><b>Verbessern</b><span>${up} Gold</span></button>` : '<button class="btn" disabled><b>Höchste Stufe</b></button>'}<button class="btn" data-r="xaim"><b>Ziel</b><span>${A[e.aim || 'f']}</span></button>${t.site ? `<button class="btn" data-r="xsell"><b>Verkaufen</b><span>+${sell} Gold</span></button>` : ''}<button class="btn" data-r="close">Schließen</button>`; R.menu.classList.add('on'); R.sound('click'); },
    nextGo(skip) { const n = S.next; if (!n) return; S.next = null; const b = R.ui.querySelector('.rt-next'); if (b) b.remove(); if (skip && n.t > 1) { const g = Math.round(n.t); R.gold += g; R.title('Früher gestartet: +' + g + ' Gold', 1.6); R.sound('power'); } S.wave++; R.title('Welle ' + S.wave + (S.waves ? ' von ' + S.waves : ''), 1.6); n.done = true; R.hud(); },
    nextBtn() { let b = R.ui.querySelector('.rt-next'); if (!b) { b = document.createElement('button'); b.className = 'btn pri rt-next'; b.dataset.r = 'xnext'; R.ui.append(b); } const s = Math.ceil(S.next.t), h = `Nächste Welle <b>${s}</b>`; if (b.innerHTML !== h) b.innerHTML = h; },
    /* ---- Flug-Parcours ---- */
    ring(e, n) { S.rings.push({ e, n: n || 1e3 + S.rings.length }); S.rings.sort((a, b) => a.n - b.n); S.paint(); },
    paint() { S.rings.forEach((r, i) => { if (!r.e.dead) R.color(r.e, i < S.ringI ? '#5FB14B' : i === S.ringI ? '#FFC53D' : '#A7B4C8'); }); },
    ringStep() { const r = S.rings[S.ringI], p = R.player; if (!r || !p || r.e.dead) return; const e = r.e, z = e.size, c = new V3(e.mid.x * z, e.mid.y * z, e.mid.z * z); tq.setFromEuler(te.set(e.rx, e.yaw, e.rz, 'YXZ')); c.applyQuaternion(tq).add(e.pos);
      const l = R.center(p).sub(c).applyQuaternion(tq.invert()), side = Math.sign(l.z) || 1, rad = Math.min(e.half.x, e.half.y) * z * .92;
      if (r.side && side !== r.side && Math.hypot(l.x, l.y) < rad && Math.abs(l.z) < 6) { S.ringI++; R.sound('coin'); R.burst(c, ['#FFE27A', '#5FB14B', '#FFFFFF'], 26, 5, { r: rad * .6, g: 1 }); R.score += 1; S.paint(); R.hud(); if (S.ringI >= S.rings.length) { R.title('Alle Ringe geschafft!', 2.5); R.message('alle Ringe'); } }
      r.side = Math.hypot(l.x, l.y) < rad * 2.5 ? side : 0; },
    pad(e, a) { S.pads.push({ e, a }); },
    padStep() { const p = R.player; if (!p || !S.pads.length) return; for (const q of S.pads) { const e = q.e; if (q.done || e.dead) continue; const z = e.size, top = e.pos.y + (e.mid.y + e.half.y) * z, c = Math.cos(-e.yaw), s = Math.sin(-e.yaw), dx = p.pos.x - e.pos.x, dz = p.pos.z - e.pos.z;
      if (Math.abs(dx * c + dz * s) > e.half.x * z + .3 || Math.abs(-dx * s + dz * c) > e.half.z * z + .3 || Math.abs(p.pos.y - top) > .7) { q.t = 0; q.left = true; continue; } if (!q.left) continue; const slow = p.flyer ? (R.mode === 'heli' ? Math.abs(p.sp || 0) < 3.5 && (p.ground || p.pos.y - top < .6) : p.ground) : p.ground; if (!slow) { q.t = 0; continue; } q.t = (q.t || 0) + R.dt; if (q.t < .4) continue;
      const left = q.a === 'a' ? R.ents.filter(e => e.name === 'Person' && !e.dead && !e.dying && !e.o.tpl).length + S.has('Person') : 0, todo = (q.a === 'r' || q.a === 'a') && S.ringI < S.rings.length ? 'Erst alle Ringe durchfliegen!' : left ? 'Erst alle Leute retten! Noch ' + left + '.' : '';
      if (todo) { if (q.warn !== todo) { R.title(todo, 2.2); q.warn = todo; } continue; } q.done = true; R.sound('cheer'); R.message('gelandet'); if (q.a !== 'm') R.end(true, 'Sicher gelandet!'); } },
    /* ---- Anzeige ---- */
    hudL() { let a = ''; for (const [n, k] of S.bag) a += `<span class="chip">${BAG}${esc(n)}${k > 1 ? ' <b>×' + k + '</b>' : ''}</span>`; for (const v in S.goals) { const h = R.vars[v] || 0; a += `<span class="chip">${esc(v)} <b>${Math.min(h, S.goals[v])}/${S.goals[v]}</b></span>`; if (h >= S.goals[v] && !S.goalDone.has(v)) { S.goalDone.add(v); R.queueT(0, () => { R.title('Alle ' + v + ' gesammelt!', 2); R.message('alle ' + v); }); } }
      if (S.rings.length) a += `<span class="chip">Ring <b>${Math.min(S.ringI + 1, S.rings.length)}/${S.rings.length}</b></span>`; if (S.wave) a += `<span class="chip">Welle <b>${S.wave}${S.waves ? '/' + S.waves : ''}</b></span>`; if (S.quest) a += `<span class="chip quest">${esc(S.quest)}</span>`; return a; },
    hudM() { const w = S.watch; if (!w) return ''; const t = w.run ? R.time - w.t0 : w.t; return fmt(t) + (S.best ? `<i>Bestzeit ${fmt(S.best)}</i>` : ''); },
    act(k, d) { if (k === 'xans') S.close(+d.i); else if (k === 'xkey') S.key && S.key(d.k); else if (k === 'xnext') S.nextGo(true);
      else if (k === 'xup' || k === 'xaim' || k === 'xsell') { const e = S.tw; if (!e || e.dead) return R.closeMenu(); const t = e.twr;
        if (k === 'xup') { const c = Math.round(t.cost * .8 * (t.lv + 1)); if (R.gold < c || t.lv >= 3) return; R.gold -= c; t.paid += c; t.lv++; e.lv = t.lv; R.setSize(e, e.size * 1.08); R.fx('spark', e); R.sound('power'); }
        else if (k === 'xaim') { e.aim = { f: 's', s: 'n', n: 'f' }[e.aim || 'f']; R.sound('click'); }
        else { R.gold += Math.floor(t.paid * .6); R.fx('smoke', e); R.sound('break'); const s = t.site; R.remove(e); if (s) { s.built = false; R.show(s, true); } R.closeMenu(); R.hud(); return; }
        R.hud(); S.towerMenu(e); } },
    dispose() { if (S.box) S.close(0); for (const m of S.ropes) { m.geometry.dispose(); m.material.dispose(); } }
  };
  return S;
}

/* zusätzliche Block-Befehle (this = Interp) */
export const XS = {
  *m_phys(b, e) { this.rt.sp.phys(e, fld(b, 'A', 'box'), fld(b, 'M', 'holz')); },
  *m_joint(b, e) { this.rt.sp.joint(e, fld(b, 'A', 'w'), fn(b, 'S', 60)); },
  *m_zone(b, e) { this.rt.sp.zone(e, fld(b, 'A', 'b'), fn(b, 'S', 4)); },
  *m_blast(b, e) { this.rt.sp.blast(e, fn(b, 'F', 14), Math.max(.5, fn(b, 'R', 5))); },
  *m_zip(b, e) { for (const t of this.rt.find(fld(b, 'O', '@player'), e)) this.rt.sp.zip(t, String(fld(b, 'W', 'B')), Math.max(1, fn(b, 'V', 10))); },
  *g_take(b, e) { this.rt.sp.take(this.txt(b, 'T', e), 1); },
  *g_give(b, e) { this.rt.sp.give(this.txt(b, 'T', e), Math.round(fn(b, 'N', 1))); },
  *l_ask(b, e) { const s = this.rt.sp.ask(this.txt(b, 'T', e), ['A', 'B', 'C'].map(k => this.txt(b, k, e))); while (!s.done) yield; this.rt.sp.answer = s.v; },
  *l_code(b, e, th) { const s = this.rt.sp.code(String(fld(b, 'C', '1234')).trim()); while (!s.done) yield; this.rt.sp.answer = s.v; if (s.v === 1) return yield* this.seq(b.inputs && b.inputs.DO && b.inputs.DO.block, e, th); },
  *g_quest(b, e) { const R = this.rt, t = this.txt(b, 'T', e); R.sp.quest = t; if (t) { R.title('Neue Aufgabe: ' + t, 2.5); R.sound('gong'); } R.hud(); },
  *g_qdone() { const R = this.rt; if (R.sp.quest) { R.title('Aufgabe erledigt!', 2.2); R.sound('cheer'); } R.sp.quest = ''; R.hud(); },
  *g_watch(b) { this.rt.sp.timer(fld(b, 'A', 's')); },
  *g_part(b) { this.rt.sp.goal(String(fld(b, 'V', 'Kristalle'))); },
  *g_ring(b, e) { this.rt.sp.ring(e, Math.round(fn(b, 'N', 0))); },
  *g_land(b, e) { this.rt.sp.pad(e, fld(b, 'A', 'w')); },
  *b_next(b, e) { const R = this.rt, n = { t: Math.max(1, fn(b, 'S', 15)), done: false }; R.sp.next = n; while (!n.done) yield; },
  *c_halt() { for (; ;) yield 1e9; }
};
/* zusätzliche Werte-Blöcke */
export function valS(I, b, ent) { const R = I.rt; switch (b.type) {
  case 'f_speed': return R.sp.speed(R.one(fld(b, 'O', '@me'), ent));
  case 'f_answer': return R.sp.answer;
  case 'f_bag': return R.sp.has(I.txt(b, 'T', ent));
  case 'f_has': return R.sp.has(I.txt(b, 'T', ent)) > 0;
} return undefined; }
void heightAt; void tw;
