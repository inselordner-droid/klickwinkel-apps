/* Waffen & Tragen: Gegenstände in die Hand nehmen, benutzen, werfen und kaputt machen.
   makeWaffen(R) hängt sich als R.wf an die Laufzeit; WX sind die Block-Befehle (this = Interp), valW die Werte-Blöcke.
   Felder: Träger h.halt (rechte Hand oder beide), h.schild (linke Hand); Gegenstand x.halter, x.hand 'r'|'l'|'b', x.tragbar, x.waffe { a Art, d Schaden }, x.brk { a Art, r Radius }. */
import * as THREE from 'three';
import { load } from './models.js';
import { clone } from './world.js';
import { ARTEN, griff, basis } from './waffen-griff.js';
import { makeBruch } from './waffen-bruch.js';
import { makeSchau, ton } from './waffen-schau.js';
import { makePose } from './waffen-pose.js';
const V3 = THREE.Vector3, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), HOCH = new V3(0, 1, 0);
const fld = (b, n, d = '') => b.fields && b.fields[n] != null ? b.fields[n] : d, fn = (b, n, d = 0) => { const v = +fld(b, n, d); return Number.isFinite(v) ? v : d; };
const IC = { tuer: '<path d="M13 3H5v18h8M10 12h11M17 8l4 4-4 4"/>', nimm: '<path d="M7 11V6.500a1.500 1.500 0 0 1 3 0V11M10 10.500V5a1.500 1.500 0 0 1 3 0v5.500M13 10.500V6a1.500 1.500 0 0 1 3 0v6M16 9.500a1.500 1.500 0 0 1 3 0V14c0 4-2.500 6.500-6 6.500S7.500 19 6 16l-2-3.500c-.8-1.500 1-2.700 2.200-1.400L7 12"/>', weg: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', nutz: '<path d="m5 19 3-3M6 13l5 5M9 15 20 4"/>' }, svg = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg>`;

export function makeWaffen(R) {
  const schau = makeSchau(R), bruch = makeBruch(R), pose = makePose(R, schau), G = R.g, a = new V3(), b = new V3(), c = new V3(), d0 = new V3(), n0 = new V3(), q = new THREE.Quaternion(), eu = new THREE.Euler();
  const S = { shots: [], fest: [], wuerfe: [], brand: new Map(), eis: [], weich: [], ruettel: [], verfall: new Set(), tragbar: new Set(), waffen: new Set(), traeger: new Set() };
  const hoehe = h => h.half.y * 2 * h.size, rad = h => h.rad || Math.min(h.half.x, h.half.z) * h.size, lebt = e => e && !e.dead && !e.dying, art = x => x.waffe && x.waffe.a !== 'auto' && ARTEN[x.waffe.a] ? x.waffe.a : (x.gr ||= griff(x.tpl, x.o.name)).art, figur = e => e.walker || e.ctl || e.foe || e.unit || e.racer;
  /* wen darf eine Seite verletzen? Eigene Einheiten und Türme nie. */
  const ziel = (seite, x) => !x.dead && !x.dying && !x.world && !x.o.tpl && !x.halter && !x.flug && (x === R.player ? seite === 'foe' : seite === 'foe' ? x.unit || (x.hp > 0 && !x.foe) : (x.foe || x.hp > 0) && !x.unit && !x.twr);
  /* nächster Punkt auf dem gedrehten Kasten eines Objekts */
  const nah = (x, p, o) => { const z = x.size, cs = Math.cos(x.yaw), sn = Math.sin(x.yaw), dx = p.x - x.pos.x, dz = p.z - x.pos.z, wk = x.walker || x.ctl, mx = wk ? 0 : x.mid.x * z, mz = wk ? 0 : x.mid.z * z, my = x.mid.y * z, lx = clamp(dx * cs - dz * sn, mx - x.half.x * z, mx + x.half.x * z), lz = clamp(dx * sn + dz * cs, mz - x.half.z * z, mz + x.half.z * z), y = clamp(p.y, x.pos.y + my - x.half.y * z, x.pos.y + my + x.half.y * z); return o.set(x.pos.x + lx * cs + lz * sn, y, x.pos.z - lx * sn + lz * cs); };
  const brust = h => a.set(h.pos.x, h.pos.y + hoehe(h) * .5, h.pos.z);
  /* freie Sicht von p zu Objekt x? */
  const offen = (p, x, h) => { nah(x, p, c); d0.copy(c).sub(p); const l = d0.length(); if (l < .3) return true; d0.divideScalar(l); const t = R.ray(p.x, p.y, p.z, d0.x, d0.y, d0.z, l - .1, h, o => o !== x && !(o && (o.walker || o.kind === 'dyn'))); return !t; };
  const vorn = h => { if (R.hidden === h) return R.cam.getWorldDirection(n0).clone(); return new V3(Math.sin(h.yaw), 0, Math.cos(h.yaw)); };

  const W = {
    S, bruch, schau, pose, art, ARTEN,
    /* Modelle der Einzelteile mitladen (tpl.teile) */
    async lade() { const h = R.opt.carry && R.opt.carry.hand, ids = new Set(h ? [h.m] : []); for (const t of Object.values(R.tpls)) if (t && t.teile && !bruch.ganz(t.root, t)) for (const x of t.teile) ids.add(x.m); await Promise.all([...ids].filter(m => !R.tpls[m]).map(async m => { try { R.tpls[m] = await load(m); } catch { /* fehlt hier: dann eben ohne */ } })); },
    /* ---- in die Hand nehmen ---- */
    kann: h => lebt(h) && !h.o.tpl && !h.world && !h.halter && !(h === R.player && R.mode !== 'jump' && R.mode !== 'fps'),
    frei: x => x && !x.dead && !x.dying && !x.halter && !x.flug && !x.world && !x.o.tpl && x.vis && x !== R.player && !figur(x) && !x.jt && !x.steig && !x.o.m.startsWith('sys/'),
    nimm(h, x) {
      if (!h || !x || h === x || !W.kann(h) || !W.frei(x)) return false; W.loesen(h); W.loesen(x); W.steckLos(x); const g = x.gr ||= griff(x.tpl, x.o.name); const sch = g.form === 'schild' && !(x.waffe && !/^(auto|schild)$/.test(x.waffe.a)); let hand = g.form === 'schild' ? (sch ? 'l' : 'r') : g.form === 'last' ? 'b' : g.form === 'bogen' ? 'l' : 'r';
      if (h.halt && (!sch || h.halt.hand !== 'r')) W.leg(h, h.halt); if (h.schild && hand !== 'r') W.leg(h, h.schild); x.hand = hand; if (sch) h.schild = x; else h.halt = x;
      x.halter = h; x.wurf = null; x.spin = 0; x.bob = 0; x.vy = null; x.cruise = 0; x.tilt = null; x.solid0 ??= x.solid; R.collide(x); x.kind = 'hand'; x.squash = 0; h.zug = 0; h.tat = null; h.wcd = R.time + .15; S.traeger.add(h); S.verfall.delete(x); S.wuerfe = S.wuerfe.filter(w => w.x !== x); pose.leer(h); if (h === R.player) { ton('nehmen'); S.zeig = true; } W.nah = null; R.interp.fire(x, 'e_hand', null, { other: h }); return true;
    },
    /* alle Verbindungen lösen, ohne den Gegenstand hinzustellen */
    trenn(h, x) { if (h.halt === x) h.halt = null; if (h.schild === x) h.schild = null; x.halter = null; x.fern = null; x.leerT = 0; h.zug = 0; if (!h.halt && !h.schild) { S.traeger.delete(h); h.pw = 0; h.tat && h.tat.band && h.tat.band.ende(); h.tat = null; } if (!h.dead) pose.leer(h); S.zeig = true; },
    /* vor den Füßen ablegen; der Gegenstand fällt und kann umkippen */
    leg(h, x = h.halt || h.schild) { if (!x) return false; const v = vorn(h); v.y = 0; v.normalize(); W.trenn(h, x); W.hin(h, x, v, .5); W.koerper(x, a.copy(v).multiplyScalar(.6)); if (h === R.player) ton('legen'); return true; },
    /* freien Platz in Richtung v suchen und x dort hinstellen */
    hin(h, x, v, hoch) { const z = x.size, tief = Math.max(x.half.x, x.half.z) * z, klinge = x.gr && (x.gr.form === 'klinge' || x.gr.form === 'gewehr'), breit = klinge ? .25 : tief, ab = rad(h) + breit + .18; brust(h); const t = R.ray(a.x, a.y, a.z, v.x, 0, v.z, ab + breit, h, o => o !== x); const l = t ? Math.max(0, t.t - breit - .04) : ab; x.yaw = h.yaw; x.rx = 0; x.rz = 0; let y = h.pos.y + (klinge ? hoehe(h) * hoch : .12); if (l < ab - .3 && !klinge) y = h.pos.y + hoehe(h) + .1; x.pos.set(h.pos.x + v.x * l, y, h.pos.z + v.z * l); if (klinge && x.gr.form === 'klinge') { x.rz = 1.35; x.pos.y += .1; } },
    /* x wird ein umwerfbarer Körper mit Tempo v */
    koerper(x, v, dreh) { x.solid = null; R.setSolid(x, 'dyn'); if (!x.body) return; x.body.enableCcd(true); R.sync(x, true); x.node.visible = x.vis; x.body.setLinvel({ x: v.x, y: v.y, z: v.z }, true); if (dreh) x.body.setAngvel(dreh, true); x.prev.copy(x.pos); x.delta.set(0, 0, 0); if (x.tragbar) S.tragbar.add(x); },
    /* zusammengefasste Bilder (InstancedMesh) wieder einzeln machen */
    loesen(x) { if (!x.inst) return; x.inst = false; const z = new THREE.Matrix4().makeScale(0, 0, 0); for (const im of x.ims || []) { im.setMatrixAt(x.imi, z); im.instanceMatrix.needsUpdate = true; } R.scene.add(x.node); x.node.visible = x.vis; R.sync(x, true); },
    /* Objekt nach Namen suchen und nehmen. Hat es schon jemand oder ist es eine Vorlage, gibt es eine Kopie. */
    nimmName(h, ref, me) {
      if (!W.kann(h)) return; if (ref === '@me') return void W.nimm(h, me); const hat = [h.halt, h.schild].find(x => x && (x.name === ref || x.src && x.src.name === ref)); if (hat) return; let best = null, bd = 1e9; for (const x of R.find(ref, me)) if (W.frei(x)) { const e = x.pos.distanceToSquared(h.pos); if (e < bd) { bd = e; best = x; } }
      if (!best) { const src = R.one(ref, me, true); if (!src || src === R.player || src.walker || src.world || src === h) return; best = R.spawn(src, h.pos, h.yaw); if (!best) return; best.kopie = true; best.tragbar = true; best.vis = true; } W.nimm(h, best);
    },
    /* nächste freie Waffe: mit Waffen-Block oder aus der Bibliothek „Waffen“ */
    naechste(h, r) { let best = null, bd = r; for (const x of R.ents) if (W.frei(x) && (x.waffe || (x.tpl.it && x.tpl.it.k === 'waffen' && griff(x.tpl, x.o.name).form !== 'last'))) { const e = Math.hypot(x.pos.x - h.pos.x, x.pos.z - h.pos.z); if (e < bd) { bd = e; best = x; } } return best; },
    /* ---- benutzen ---- */
    armiert: h => !!(h && (h.halt || h.schild)),
    reich(h) { const x = h.halt || h.schild; if (!x) return 1.5; const A = ARTEN[art(x)]; return A.t === 'n' ? (A.welle ? 2.6 : A.w * .85) + rad(h) : Math.min(art(x) === 'wurf' ? 7 : 14, A.w * .8); },
    /* o: t Ziel, dmgP Schaden an der Spielfigur, q Spannung des Bogens */
    benutze(h, o = {}) {
      const x = h.halt || h.schild; if (!x || !lebt(h) || h.frost > R.time || h.wcd > R.time || x.fern || R.state !== 'play') return false; const k = art(x), A = ARTEN[k], ich = h === R.player, seite = h.foe ? 'foe' : 'player', schuss = { h, x, k, A, seite, ich, d: x.waffe && x.waffe.d > 0 ? x.waffe.d : A.d, dp: Math.max(1, o.dmgP || 1), q: o.q ?? .75, t: o.t || null };
      h.wcd = R.time + (ich ? 1 / A.r : A.auto ? 1 / A.r : Math.max(.9, 1.5 / A.r)); R.interp.fire(x, 'e_use', null, { other: h }); if (!ich && A.zieh && !o.jetzt) { h.zug = .01; h.zugKI = .55; h.zugS = schuss; return true; }
      W.dreh(h, schuss); if (A.t === 's') W.schuss(schuss); else { h.tat = { kn: A.kn, u: 0, dur: (A.dur || .42) * (ich ? 1 : 1.55), hit: A.hit || .46, s: schuss, seite: h.seite = -(h.seite || -1), farbe: k === 'hammer' ? '#FFE27A' : '#FFFFFF' }; h.pw = Math.max(h.pw || 0, .4); if (!pose.rig(h).kk && h.mix) { R.anim(h, 'attack', true); h.atkT = .4; } ton(k); } if (!ich && A.auto && !o.salve) { h.salve = { n: Math.round(A.r * .7), o: { ...o, salve: 1 } }; } return true;
    },
    /* Ziel suchen und die Figur hindrehen. Ergebnis: s.p Zielpunkt, h.aim Richtung */
    dreh(h, s) {
      const { A, ich } = s, sicht = R.hidden === h, o = brust(h).clone(); let t = s.t; if (sicht) o.copy(R.cam.position); const f = vorn(h);
      if (!t && ich || !t && !h.foe) { const mx = A.t === 'n' ? A.w + 1.2 : Math.min(sicht ? 60 : 22, A.w * 1.1); let bs = 1e9; for (const x of R.ents) { if (x === h || !ziel(s.seite, x)) continue; const m = R.center(x), l = b.copy(m).sub(o).length(); if (l > mx + 2) continue; const w = b.dot(f) / (l || 1); if (sicht ? w < (R.input.touch || R.vr ? .985 : .997) : w < (A.t === 'n' ? .1 : .62)) continue; const sc = l * (1.7 - w) + (x.foe ? 0 : 5); if (sc < bs) { bs = sc; t = x; } } }
      if (!t && h.foe && !s.t) t = R.player; s.t = t; if (t) s.p = R.center(t); else if (sicht) { const r = R.ray(o.x, o.y, o.z, f.x, f.y, f.z, A.w, h); s.p = o.clone().addScaledVector(f, r ? r.t : A.w); } else s.p = o.clone().addScaledVector(f, Math.min(A.w, 14)); (h.aim ??= new V3()).copy(s.p).sub(o).normalize(); if (!sicht && t) { h.yaw = Math.atan2(h.aim.x, h.aim.z); h.moved = true; }
    },
    /* Ort, an dem ein Schuss beginnt; nie hinter einer Wand */
    muendung(h, s, o) { if (R.hidden === h) { if (s.x.gr.form === 'gewehr' || s.x.gr.form === 'klinge') { s.x.node.updateMatrixWorld(); pose.spitze(s.x, o); } else o.copy(R.cam.position).addScaledVector(h.aim, .7); a.copy(R.cam.position); } else { o.copy(brust(h)).addScaledVector(h.aim, rad(h) + .4); o.x -= Math.cos(h.yaw) * .16; o.z += Math.sin(h.yaw) * .16; o.y += hoehe(h) * .06; } b.copy(o).sub(a); const l = b.length(); b.divideScalar(l || 1); const t = R.ray(a.x, a.y, a.z, b.x, b.y, b.z, l, h, x => x !== s.x); if (t) o.copy(a).addScaledVector(b, Math.max(0, t.t - .08)); return o; },
    schuss(s) {
      const { h, A, k, x } = s; if (!lebt(h) || h.halt !== x && h.schild !== x) return; h.zielT = .55; h.pw = 1; h.kick = A.auto ? .35 : 1; if (h === R.player) R.kick = Math.max(R.kick || 0, .4); ton(k); if (!pose.rig(h).kk && h.mix) { R.anim(h, 'shoot', true); h.atkT = .35; }
      const p = W.muendung(h, s, new V3()); if (k !== 'wasser' && k !== 'bogen' && k !== 'feuer') schau.blitz(p, A.c, k === 'schrot' || k === 'rakete' ? .34 : .2); if (A.strahl) return W.strahl(s, p); for (let i = 0; i < (A.n0 || 1); i++) W.los(s, p);
    },
    /* Richtung zum Ziel; mit Schwerkraft als flacher Bogen */
    wurfbahn(p, z, v, g, o) { o.copy(z).sub(p); const x = Math.hypot(o.x, o.z), y = o.y; if (!g || x < .5) return o.normalize().multiplyScalar(v); const w = v * v, k = w * w - g * (g * x * x + 2 * y * w), t = k > 0 ? Math.atan2(w - Math.sqrt(k), g * x) : Math.PI / 4; const c0 = Math.cos(t) * v / x; return o.set(o.x * c0, Math.sin(t) * v, o.z * c0); },
    los(s, p, m0) {
      const { h, A, k } = s, g = (A.g || 0) * G * .55, qv = k === 'bogen' ? .45 + .55 * s.q : 1, v = W.wurfbahn(p, s.p, A.v * qv, g, new V3()); if (!s.t && A.t === 'w' && R.hidden !== h) { v.y = Math.max(v.y, A.v * (A.echt ? .1 : .3)); } else if (!s.t && R.hidden === h && A.t === 'w') v.y += A.v * .16; if (A.streu) { const l = v.length(); v.x += (Math.random() - .5) * 2 * A.streu * l; v.y += (Math.random() - .5) * A.streu * l; v.z += (Math.random() - .5) * 2 * A.streu * l; v.setLength(l); }
      const m = m0 || schau.hol(A.f, A.c); if (!m0) m.scale.setScalar(A.s || 1); m.position.copy(p); W.richte(m, v, m0 && s.x.gr); S.shots.push({ m, v, g, s, A, k, t: A.w / A.v * 1.25 + (A.g ? 1.2 : 0), d: s.d * (k === 'bogen' ? .35 + .65 * s.q : 1), such: A.such && s.t, alt: 0, sc: A.s || 1, hits: null, dreh: 0 }); return m;
    },
    richte(m, v, g) { if (g) { b.copy(v).normalize(); m.quaternion.copy(basis(q, b, HOCH)).multiply(g.q); } else m.lookAt(c.copy(m.position).add(v)); },
    strahl(s, p) { const d = c.copy(s.p).sub(p).normalize().clone(), hit = new Set(); let l = s.A.w; const wand = R.ray(p.x, p.y, p.z, d.x, d.y, d.z, l, s.h, o => !o || (!ziel(s.seite, o) && !o.walker && o.kind !== 'dyn' && o !== R.player)); if (wand) { l = wand.t; if (wand.ent) R.interp.fire(wand.ent, 'e_hit'); } for (const x of R.ents) if (x !== s.h && (ziel(s.seite, x) || x.kind === 'dyn' && !x.halter)) { const m = R.center(x), t = clamp(b.copy(m).sub(p).dot(d), 0, l); b.copy(p).addScaledVector(d, t); if (nah(x, b, a).distanceTo(b) < .3) hit.add(x); } const e = p.clone().addScaledVector(d, l); schau.strahl(p, e, s.A.c); R.burst(e, [s.A.c, '#FFFFFF'], 8, 3); for (const x of hit) W.treffer(x, s.d, s, d); },
    /* ---- Treffer ---- */
    treffer(x, d, s, v) {
      const A = s.A; if (x === R.player && s.seite === 'foe') { if (d > 0 || s.k !== 'wasser') { if (A.slow || A.frost) x.slow = R.time + 1.6; if (d > 0) R.hurt(x, s.dp, s.h); } if (s.k === 'wasser') x.vel.addScaledVector(v, A.st * .5); return; }
      if (A.nass && S.brand.has(x)) { S.brand.delete(x); R.burst(R.center(x), '#FFFFFF', 8, 2, { g: -2, s: .2 }); } if (ziel(s.seite, x)) { if (A.slow) x.slow = R.time + A.slow; if (A.frost && figur(x)) W.frier(x, A.frost); if (A.brand) W.brenne(x, A.brand, s); if (d > 0) R.hurt(x, d, s.h); } else if (x !== s.h && !(s.seite === 'foe' && x.foe)) R.interp.fire(x, 'e_hit'); W.stoss(x, v, A.st);
    },
    stoss(x, v, st) { if (!st || x.dead) return; if (x.kind === 'dyn' && x.body && !x.ball) { const m = x.body.mass() * st * .55; x.body.applyImpulse({ x: v.x * m, y: Math.max(.12, v.y) * m, z: v.z * m }, true); x.body.applyTorqueImpulse({ x: v.z * m * .1, y: 0, z: -v.x * m * .1 }, true); } else if (x.walker && !x.racer && x !== R.player) { x.vel.x += v.x * st; x.vel.z += v.z * st; } },
    knall(p, s) { schau.knall(p, s.A.splash); R.sound('boom'); for (const x of [...R.ents]) { if (x.dead || x.world || x.o.tpl || x.halter || x === s.h && s.seite === 'foe') continue; const e = nah(x, p, c).distanceTo(p); if (e > s.A.splash) continue; const k = 1 - e / s.A.splash * .5, v = R.center(x).sub(p); v.y = Math.abs(v.y) + .4; v.normalize(); if (x === R.player) { if (s.seite === 'foe' && e < s.A.splash * .7) R.hurt(x, s.dp, s.h); else x.vel.addScaledVector(v, 5 * k); continue; } if (ziel(s.seite, x)) R.hurt(x, s.d * k, s.h); if (!x.dead) W.stoss(x, v, s.A.st * k); } },
    frier(x, sek) { if (x.frost > R.time) { x.frost = R.time + sek; return; } x.frost = R.time + sek; x.mx = x.mz = 0; if (x.mix) x.mix.timeScale = 0; S.eis.push({ x, m: schau.eis(x) }); ton('klirr'); },
    brenne(x, sek, s) { const f = S.brand.get(x); if (f) { f.t = Math.max(f.t, sek); return; } S.brand.set(x, { t: sek, n: .5, d: Math.max(.5, s.d * 2), s }); },
    /* Schlag: alles im Bogen vor der Figur */
    schlag(s) {
      const { h, A, x } = s; if (!lebt(h)) return; const gr = clamp(hoehe(h) / 1.8, .6, 2.2), f = vorn(h); if (R.hidden !== h) f.y = 0; const o = brust(h).clone(); let hit = false; const cb = Math.cos(A.b * Math.PI / 180), w = A.w * gr;
      if (A.welle) { const p = o.clone().addScaledVector(f, 1.1 * gr); p.y = R.floor(p.x, o.y, p.z, h); schau.welle(p, w * 1.05, '#FFE27A'); R.burst(p, ['#D8D3CC', '#FFFFFF', '#B9A98C'], 26, 5, { flat: 1, s: .2, t: .6, r: .4 }); ton('wumm'); R.shake = Math.max(R.shake, .22); for (const t of [...R.ents]) if (t !== h && t !== x && !t.world && !t.halter && !t.dead && !t.o.tpl) { const e = nah(t, p, c).distanceTo(p); if (e > w || (!ziel(s.seite, t) && t.kind !== 'dyn' && t !== R.player)) continue; const v = R.center(t).sub(p); v.y = 0; v.normalize(); v.y = .5; if (t === R.player && s.seite !== 'foe') continue; W.treffer(t, e < w * .55 ? s.d : s.d * .5, s, v); hit = true; } return; }
      for (const t of [...R.ents]) { if (t === h || t === x || t.world || t.dead || t.dying || t.halter || t.o.tpl || t === R.player && s.seite !== 'foe') continue; const zi = ziel(s.seite, t); if (!zi && !(t.hats && t.hats.some(e => e.type === 'e_hit')) && t.kind !== 'dyn') continue; nah(t, o, c); b.copy(c).sub(o); if (Math.abs(b.y) > 1.6 * gr) continue; const l = Math.hypot(b.x, b.z); if (l > w + rad(h) * .5) continue; if (l > .45) { const cs = (b.x * f.x + b.z * f.z) / l / (Math.hypot(f.x, f.z) || 1); if (A.breit) { const m = R.center(t).sub(o), cr = Math.abs(m.x * f.z - m.z * f.x) / (Math.hypot(f.x, f.z) || 1); if (cs < 0 || cr > A.breit + rad(t)) continue; } else if (cs < cb) continue; } if (!offen(o, t, h)) continue;
        const v = R.center(t).sub(h.pos); v.y = 0; v.normalize(); v.y = .15; R.burst(nah(t, o, c), ['#FFFFFF', '#FFE27A'], 7, 3.5, { s: .1 }); W.treffer(t, s.d, s, v); hit = true; } if (hit && s.ich) R.shake = Math.max(R.shake, .12);
    },
    /* ---- werfen ---- */
    wirf(h, s) {
      const { x, A, k } = s; if (!lebt(h) || h.halt !== x && h.schild !== x) return; if (k === 'wurf' || s.frei) return W.schleuder(h, x, s.kraft || A.v, s); const p = brust(h).clone(); p.y += hoehe(h) * .38; p.addScaledVector(h.aim, rad(h) + .1); if (R.hidden === h) p.copy(R.cam.position).addScaledVector(h.aim, .5);
      if (A.zurueck) { x.fern = 1; const v = W.wurfbahn(p, s.p, A.v, 0, new V3()); x.node.position.copy(p); x.node.scale.copy(x.bs).multiplyScalar(pose.mass(h, x) * x.size); x.node.visible = true; S.shots.push({ m: x.node, v, g: 0, s, A, k, t: 6, d: s.d, alt: 0, sc: 1, hits: new Set(), stern: true, dreh: 0 }); return; }
      if (A.echt && s.ich) { W.trenn(h, x); x.flug = true; x.tragbar = true; S.tragbar.add(x); R.sync(x, true); x.node.visible = true; const m = x.node; W.los(s, p, m); S.shots[S.shots.length - 1].echt = x; return; }
      /* Granaten und Speere der Gegner: ein Doppel fliegt, das Original bleibt */
      const eigen = A.echt || x.gr.form === 'ding' || x.gr.art === 'granate'; let m = null; if (eigen) { m = x.node.clone(true); m.visible = true; m.scale.copy(x.bs).multiplyScalar(pose.mass(h, x) * x.size); R.scene.add(m); x.leerT = R.time + .8 / A.r; } W.los(s, p, m); if (m) S.shots[S.shots.length - 1].klon = true;
    },
    /* beliebiges Objekt werfen: echter Körper, schadet beim Aufprall */
    schleuder(h, x, kraft, s) {
      const f = h.aim && s && s.t ? h.aim.clone() : vorn(h), g = x.gr; W.trenn(h, x); const v = new V3(f.x, 0, f.z).normalize(); W.hin(h, x, v, .75); if (g.form !== 'klinge' && g.form !== 'gewehr' && x.pos.y < h.pos.y + hoehe(h)) x.pos.y = h.pos.y + hoehe(h) * .35; x.rz = 0; const w = s && s.t ? W.wurfbahn(x.pos, s.p, kraft, G, new V3()) : v.multiplyScalar(kraft).setY(kraft * .38 + (R.hidden === h ? f.y * kraft : 0)); if (h.wvx != null) { w.x += h.wvx * .5; w.z += h.wvz * .5; } W.koerper(x, w, { x: f.z * 5, y: 0, z: -f.x * 5 }); const m = g.max * Math.max(x.bs.x, x.bs.y, x.bs.z) * x.size;
      S.wuerfe.push({ x, h, t: 3, v: w.clone(), hits: new Set(), s: s || { h, x, k: 'wurf', A: ARTEN.wurf, seite: h.foe ? 'foe' : 'player', dp: 1 }, d: x.waffe && x.waffe.d > 0 ? x.waffe.d : m > 1 ? 3 : m > .45 ? 2 : 1 }); ton('wurf');
    },
    /* Taste „Werfen“: egal, was in der Hand ist */
    werfen(h, kraft = 11) { const x = h.halt || h.schild; if (!x || x.fern) return false; const s = { h, x, k: 'wurf', A: ARTEN.wurf, seite: h.foe ? 'foe' : 'player', ich: h === R.player, dp: 1, frei: true, kraft, t: null }; W.dreh(h, s); if (s.t && kraft < 9 && b.copy(s.p).sub(h.pos).length() > kraft) s.t = null; h.tat = { kn: 'wurf', u: 0, dur: .36, hit: .46, s, seite: 1 }; h.wcd = R.time + .5; return true; },
    aufprall(w) { const x = w.x; if (!x.brk || !(x.hp > 0) || x.dying) return; R.hurt(x, x.brk.a === 'nur' || x.brk.a === 'brenn' ? 1 : x.brk.a === 'ex' ? x.hp : Math.max(1, w.v.length() / 5), w.h); },
    wurfStep(dt) { for (const w of S.wuerfe) { const x = w.x; w.t -= dt; if (w.t <= 0 || x.dead || x.dying || x.halter || !x.body) { w.tot = true; continue; } const v = x.body.linvel(), sp = Math.hypot(v.x, v.y, v.z), vor = w.v.length(), ruck = Math.hypot(v.x - w.v.x, v.y - (w.v.y - G * dt), v.z - w.v.z); const m = x.mid.clone().multiplyScalar(x.size).applyQuaternion(x.body.rotation()).add(x.body.translation()); if (vor > 2.5) for (const t of R.ents) { if (t === x || t === w.h || w.hits.has(t) || !ziel(w.s.seite, t) && t !== R.player) continue; if (t === R.player && w.s.seite !== 'foe') continue; if (nah(t, m, c).distanceTo(m) > Math.max(.22, (x.half.x + x.half.y + x.half.z) / 3 * x.size) + .25) continue; w.hits.add(t); const r = w.v.clone().normalize(); W.treffer(t, w.d, w.s, r); if (r.lengthSq()) { R.burst(m, ['#FFFFFF', '#FFE27A'], 10, 4); } w.prall = true; } if (ruck > 3.2 && vor > 3 || w.prall) { w.tot = true; if (sp > .1 || w.prall) W.aufprall(w); } w.v.set(v.x, v.y, v.z); } if (S.wuerfe.some(w => w.tot)) S.wuerfe = S.wuerfe.filter(w => !w.tot); },
    /* ---- Geschosse ---- */
    treff(p, d, L, seite, h) { let r = R.ray(p.x, p.y, p.z, d.x, d.y, d.z, L, h, o => !o || !(seite === 'foe' && o.foe) && !(seite === 'player' && o.unit)); for (const x of S.weich) if (x !== h && ziel(seite, x)) { const m = R.center(x), t = clamp(b.copy(m).sub(p).dot(d), 0, L); b.copy(p).addScaledVector(d, t); if (nah(x, b, c).distanceTo(b) < .12 && (!r || t < r.t)) r = { t, ent: x, n: { x: -d.x, y: -d.y, z: -d.z } }; } return r; },
    schuesse(dt) {
      const L = S.shots; if (!L.length) return; for (const s of L) {
        s.alt += dt; s.t -= dt; const p = s.m.position, x = s.stern && s.s.x; if (s.stern && (!lebt(s.s.h) || s.s.h.halt !== x && s.s.h.schild !== x)) { s.tot = true; x.fern = null; continue; }
        if (s.stern) { const zur = s.zur || (s.zur = s.alt > s.A.w / s.A.v); if (zur) { brust(s.s.h); b.copy(a).sub(p); const l = b.length(); if (l < s.A.v * dt + .5) { s.tot = true; x.fern = null; ton('nehmen', .5); continue; } s.v.copy(b).multiplyScalar(s.A.v / l); } s.dreh += dt * 26; s.m.quaternion.copy(basis(q, c.set(Math.sin(s.dreh), 0, Math.cos(s.dreh)), HOCH)).multiply(x.gr.q); }
        if (s.such) { if (!lebt(s.such)) s.such = null; else { b.copy(R.center(s.such)).sub(p).normalize(); const sp = s.v.length(); s.v.lerp(b.multiplyScalar(sp), Math.min(1, dt * 7)).setLength(sp); } }
        s.v.y -= s.g * dt; const l = s.v.length(), L1 = l * dt, d = d0.copy(s.v).divideScalar(l || 1).clone(); let h = W.treff(p, d, L1 + .06, s.s.seite, s.s.h);
        if (s.s.seite === 'foe' && lebt(R.player) && !(s.hits && s.hits.has(R.player))) { const m = R.center(R.player); if (m.distanceTo(p) < .62 * Math.max(.6, R.player.half.y)) h = { t: 0, ent: R.player, n: HOCH }; }
        if (h && s.hits && h.ent && s.hits.has(h.ent)) h = null; if (h) { if (h.ent === x && x) h = null; } if (h && W.trifft(s, h, p, d)) continue;
        p.addScaledVector(s.v, dt); if (s.echt) s.echt.pos.copy(p); if (!s.stern) { if (s.k === 'granate') { s.m.rotation.x += dt * 9; s.m.rotation.z += dt * 4; } else W.richte(s.m, s.v, s.echt || s.klon ? s.s.x.gr : null); }
        if (s.k === 'flamme' || s.k === 'feuer') s.m.scale.setScalar(.5 + s.alt * 3.2); s.puff = (s.puff || 0) + dt; if (s.puff > .045) { s.puff = 0; if (s.k === 'rakete') R.burst(p, ['#FFFFFF', '#FFC53D', '#B9B4C4'], 2, .8, { g: -1, t: .5, s: .2 }); else if (s.k === 'zauber') R.burst(p, ['#D9C2FF', '#FFFFFF'], 1, .7, { g: 0, t: .4, s: .1 }); else if (s.k === 'eis') R.burst(p, '#DFF6FF', 1, .5, { g: 1, t: .35, s: .08 }); }
        if (s.t <= 0) { if (s.A.splash) W.knall(p, s.s); if (s.echt) { if (lebt(s.s.h) && !R.ray(p.x, p.y + .5, p.z, 0, -1, 0, 60, null)) { /* über den Rand geflogen: liegt wieder beim Werfer */ s.echt.flug = null; s.tot = true; W.hin(s.s.h, s.echt, new V3(Math.sin(s.s.h.yaw), 0, Math.cos(s.s.h.yaw)), .4); W.koerper(s.echt, HOCH); continue; } W.steck(s, null, p); } s.tot = true; }
      }
      for (let i = L.length - 1; i >= 0; i--) if (L[i].tot) { const s = L[i]; if (!s.stern && !s.echt && !s.bleibt) schau.gib(s.m); L.splice(i, 1); }
    },
    /* true = Geschoss ist fertig oder umgelenkt */
    trifft(s, h, p, d) {
      const x = h.ent, A = s.A; if (s.stern) { if (!x || !(ziel(s.s.seite, x) || x === R.player || x.kind === 'dyn' || x.hats)) { s.zur = true; ton('klong', .5); return true; } s.hits.add(x); W.treffer(x, s.d, s.s, d); R.burst(p, ['#FFFFFF', '#FFE27A'], 6, 3); return true; }
      if (s.k === 'granate' && !(x && (ziel(s.s.seite, x) || x === R.player))) { const n = b.set(h.n.x, h.n.y, h.n.z), vn = s.v.dot(n); s.v.addScaledVector(n, -1.5 * vn).multiplyScalar(.55); s.t = Math.min(s.t, s.prall ? s.t : .9); s.prall = 1; p.addScaledVector(n, .05); if (s.v.length() < .6) s.v.multiplyScalar(.2); return true; }
      s.tot = true; p.addScaledVector(d, h.t); if (A.splash) { W.knall(p.clone(), s.s); return true; } const kr = d.clone(); if (x) W.treffer(x, s.d, s.s, kr); if (s.k === 'wasser') R.burst(p, ['#BFE6FF', '#4FB4F5'], 2, 2, { t: .3, s: .1 }); else if (s.k === 'feuer') { if (Math.random() < .3) R.burst(p, ['#FF9A3D', '#FFD36B'], 1, 1.5, { g: -3 }); } else if (s.k === 'eis') { R.burst(p, ['#DFF6FF', '#9FE6FF'], 9, 3.5, { s: .1 }); ton('klirr', .7); } else if (!s.echt) R.burst(p, [A.c, '#FFFFFF'], s.k === 'zauber' ? 12 : 5, 3);
      if (A.steckt) W.steck(s, x, p, d); return true;
    },
    /* Pfeile und Speere bleiben stecken und gehen mit */
    steck(s, x, p, d) {
      ton('steck'); if (d) p.addScaledVector(d, s.echt ? .12 : .1); const e = s.echt; if (e) { e.flug = null; if (!d) { W.zuEuler(e, s.m); W.koerper(e, HOCH); return; } /* Speer: Spitze steckt */ s.m.updateMatrixWorld(); const mu = pose.spitze(e, new V3()); s.m.position.add(b.copy(p).sub(mu)); W.zuEuler(e, s.m); e.solid = 'durch'; e.kind = 'durch'; e.moved = true; e.prev.copy(e.pos); }
      else if (!d) return; else s.bleibt = true; const f = { m: s.m, x: null, e, t: e ? 1e9 : 9, rel: null }; if (x && lebt(x) && x.node && !x.inst) { x.node.updateWorldMatrix(true, false); s.m.updateMatrixWorld(true); f.x = x; f.rel = new THREE.Matrix4().copy(x.node.matrixWorld).invert().multiply(s.m.matrixWorld); } S.fest.push(f); if (e) e.steckt = f; let n = 0; for (const g of S.fest) if (!g.e) n++; if (n > 36) { const g = S.fest.find(g => !g.e); g.t = 0; }
    },
    steckLos(x) { const f = x.steckt; if (!f) return; x.steckt = null; S.fest = S.fest.filter(g => g !== f); },
    zuEuler(e, m) { e.pos.copy(m.position); eu.setFromQuaternion(m.quaternion, 'YXZ'); e.rx = eu.x; e.yaw = eu.y; e.rz = eu.z; },
    festStep(dt) { if (!S.fest.length) return; let tot = false; for (const f of S.fest) { f.t -= dt; if (f.x) { if (!lebt(f.x) || f.x.halter) { if (f.e) { f.tot = true; f.e.steckt = null; W.zuEuler(f.e, f.m); W.koerper(f.e, HOCH); } else f.t = 0; } else { f.x.node.updateWorldMatrix(true, false); f.m.matrix.multiplyMatrices(f.x.node.matrixWorld, f.rel).decompose(f.m.position, f.m.quaternion, f.m.scale); f.m.visible = f.x.node.visible; if (f.e) W.zuEuler(f.e, f.m); } } if (f.t <= 0) { f.tot = true; schau.gib(f.m); } tot ||= f.tot; } if (tot) S.fest = S.fest.filter(f => !f.tot); },
    /* ---- Schaden ansehen und kaputtgehen ---- */
    getroffen(e, src) { if (!e.brk || figur(e)) return; const k = clamp(e.hp / e.maxHp, 0, 1); W.dunkel(e.node, k > .67 ? 1 : k > .34 ? 2 : 3); if (!S.ruettel.some(r => r.e === e)) S.ruettel.push({ e, t: .3 }); R.burst(R.center(e), ['#B9A98C', '#8A6246', '#FFFFFF'], 5, 2.6, { r: rad(e) * .6, s: .09 }); if (e.brk.a === 'brenn' && !S.brand.has(e)) S.brand.set(e, { t: 1e9, n: .5, d: Math.max(.5, e.maxHp / 7), s: { h: src && src.pos ? src : R.player || e, seite: src && src.foe ? 'foe' : 'player' } }); },
    dunkelC: new Map(),
    dunkel(node, st) { const f = m => { const k = m.uuid + st; let n = W.dunkelC.get(k); if (!n) { n = m.clone(); n.onBeforeCompile = m.onBeforeCompile; n.customProgramCacheKey = m.customProgramCacheKey; const z = [1, .8, .6, .42, .22][st]; if (n.color) n.color.multiplyScalar(z); W.dunkelC.set(k, n); } return n; }; node.traverse(o => { if (!o.isMesh) return; const g = o.userData.heil ??= o.material; o.material = Array.isArray(g) ? g.map(f) : f(g); }); },
    /* aus kill(): eigene Art kaputtzugehen. true = erledigt */
    kaputt(e) {
      const k = e.brk; if (!k) return false; const f = figur(e); if (k.a === 'nur' && f) return false; W.loesen(e); S.brand.delete(e); if (k.a === 'nur') { e.dying = false; e.lastWords = false; e.hp = 0; e.brk = null; W.dunkel(e.node, 3); const v = R.player && e !== R.player ? R.center(e).sub(R.player.pos).setY(0).normalize() : new V3(0, 0, 1); if (e.kind !== 'dyn') { W.koerper(e, v.multiplyScalar(1.6).setY(1.5), { x: v.z * 1.6, y: 0, z: -v.x * 1.6 }); } else W.stoss(e, v, 8); R.sound('break'); R.fx('smoke', e); return true; }
      if (e.halter) W.trenn(e.halter, e); const p = R.center(e); if (k.a === 'ex') { schau.knall(p, k.r); bruch.truemmer(e, { kraft: 8, dunkel: n => W.dunkel(n, 3) }); R.sp.blast(e, 14, k.r); } else if (k.a === 'weg') { R.fx('smoke', e); R.burst(p, ['#FFFFFF', '#E5D9C2', '#B9A98C', '#8D88A8'], 26, 6, { r: rad(e) * .8, s: .14, t: .8 }); ton('klirr'); R.sound('break'); } else if (k.a === 'brenn') { R.burst(p, ['#3B3650', '#5B5670', '#FF9A3D'], 24, 3, { r: rad(e), s: .24, g: -2, t: 1 }); bruch.truemmer(e, { kraft: 1.4, dunkel: n => W.dunkel(n, 4) }); R.sound('break'); } else { bruch.truemmer(e, { kraft: 3.6 }); R.burst(p, ['#D8D3CC', '#FFFFFF'], 12, 3, { r: rad(e) * .6, s: .16, g: 2 }); R.sound('break'); }
      R.show(e, false); e.gone = 1.4; e.shrink = false; if (e.mix) e.mix.stopAllAction(); W.weg(e); return true;
    },
    jetzt(e, a) { if (e.dying || e.dead) return; if (e === R.player) { R.fx('smoke', e); return; } e.brk = { a, r: (e.brk && e.brk.r) || 4 }; e.hp = 0; e.maxHp ||= 1; R.kill(e); },
    /* Träger besiegt oder entfernt: fallen lassen. Gegenstand entfernt: Hand leeren. */
    weg(e) { if (e.halt) W.verlier(e, e.halt); if (e.schild) W.verlier(e, e.schild); if (e.frost) { e.frost = 0; if (e.mix) e.mix.timeScale = 1; } },
    verlier(h, x) { if (R.gone) return; const fern = x.fern; W.trenn(h, x); if (x.dead) return; if (fern) x.flug = null; W.hin(h, x, new V3(Math.sin(h.yaw), 0, Math.cos(h.yaw)), .45); W.koerper(x, a.set((Math.random() - .5) * 2, 2.5, (Math.random() - .5) * 2)); x.tragbar = true; S.tragbar.add(x); if (x.kopie) { x.weg = R.time + 14; S.verfall.add(x); } },
    entf(e) { W.weg(e); if (e.halter) W.trenn(e.halter, e); W.loesen(e); if (e.steckt) W.steckLos(e); S.tragbar.delete(e); S.waffen.delete(e); S.brand.delete(e); for (const s of S.shots) if (s.echt === e) s.tot = true; },
    /* Schild hält Treffer von vorn ab, danach kurze Pause */
    blockt(e, src) { if (!e.schild || !src || !src.pos || (e.schildP || 0) > R.time) return false; const dx = src.pos.x - e.pos.x, dz = src.pos.z - e.pos.z, l = Math.hypot(dx, dz) || 1; if ((dx * Math.sin(e.yaw) + dz * Math.cos(e.yaw)) / l < .25) return false; e.schildP = R.time + (e === R.player ? 1.6 : 2.6); e.schildT = R.time + .35; if (e === R.player) R.inv = Math.max(R.inv, .5); ton('klong'); R.burst(R.center(e).add(b.set(dx / l * .6, .1, dz / l * .6)), ['#FFE27A', '#FFFFFF'], 10, 4); return true; },
    /* ---- Gegner ---- */
    modus(e, m) { const A = ARTEN[art(e.halt || e.schild)]; if (m === 's' && A.t === 'n') return 'j'; if (m === 'j' && A.t !== 'n') return 's'; return m; },
    ki(e, p, dmg) { if (e.wcd > R.time || (e.kiT || 0) > R.time || !lebt(p) || R.inv > 0) return; const l = Math.hypot(p.pos.x - e.pos.x, p.pos.z - e.pos.z), A = ARTEN[art(e.halt || e.schild)]; if (Math.abs(p.pos.y - e.pos.y) > (A.t === 'n' ? 2 : 9) || l > W.reich(e) + rad(p)) return; e.kiT = R.time + .25; if (!offen(brust(e).clone(), p, e)) return; e.kiT = R.time + (A.t === 'n' ? .9 : 1.5) + Math.random() * .6; W.benutze(e, { t: p, dmgP: dmg }); },
    /* ---- jedes Bild / jeder Schritt ---- */
    vor() { pose.vor(); }, nach(dt) { for (const h of S.traeger) if (!h.dead) { pose.figur(h, dt); if (h.passagier && !h.node.visible) for (const x of [h.halt, h.schild]) if (x && x.node) x.node.visible = false; } if (R.gun) R.gun.visible = R.mode === 'fps' && !(R.player && R.player.halt); schau.step(dt); W.hud(dt); },
    step(dt) {
      const play = R.state === 'play'; bruch.step(dt); S.weich.length = 0; if (S.shots.length) for (const x of R.ents) if (x.hp > 0 && !x.col && !x.halter && !x.dead) S.weich.push(x);
      for (const h of S.traeger) { const t = h.tat; if (t && !(h.frost > R.time)) { t.u += dt / t.dur; if (!t.ok && t.u >= t.hit) { t.ok = true; if (t.s.A.t === 'n' && !t.s.frei) W.schlag(t.s); else W.wirf(h, t.s); } if (t.u >= 1) { if (t.band) t.band.ende(); if (h.tat === t) h.tat = null; } } if (h.zugKI > 0) { h.zug = Math.min(1, h.zug + dt / .5); if ((h.zugKI -= dt) <= 0) { h.zug = 0; const s = h.zugS; if (lebt(h) && h.halt === s.x) { s.q = .6; W.dreh(h, s); W.schuss(s); } } } if (h.salve && !(h.wcd > R.time)) { const v = h.salve; if (v.n-- <= 0 || !lebt(h) || !h.halt || v.o.t && !lebt(v.o.t)) h.salve = null; else W.benutze(h, v.o); } }
      W.schuesse(dt); W.festStep(dt); if (S.wuerfe.length) W.wurfStep(dt);
      if (S.eis.length) { for (const f of S.eis) { const x = f.x; if (x.dead || x.dying || !(x.frost > R.time)) { f.tot = true; x.frost = 0; if (x.mix) x.mix.timeScale = 1; R.scene.remove(f.m); R.burst(R.center(x), ['#DFF6FF', '#9FE6FF'], 10, 3, { r: .4, s: .12 }); } else { f.m.position.copy(x.node.position); f.m.position.y += x.half.y * x.size; } } S.eis = S.eis.filter(f => !f.tot); }
      if (S.brand.size && play) for (const [x, f] of S.brand) { f.t -= dt; f.n -= dt; if (x.dead || x.dying || f.t <= 0) { S.brand.delete(x); continue; } if (Math.random() < dt * 16) R.burst(R.center(x), ['#FF9A3D', '#FFD36B', '#FFF1B0', '#5B5670'], 1, 1.4, { r: rad(x) * .8, g: -5, s: .24, t: .6 }); if (f.n <= 0) { f.n = .5; if (ziel(f.s.seite, x)) R.hurt(x, f.d / 2, f.s.h); } }
      if (S.ruettel.length) { for (const r of S.ruettel) { r.t -= dt; const e = r.e; if (!e.dead && e.kind !== 'dyn' && !e.halter) { R.sync(e, true); if (r.t > 0) { e.node.position.x += Math.sin(r.t * 90) * .05 * r.t / .3; e.node.rotation.z += Math.sin(r.t * 70) * .05 * r.t / .3; } } } S.ruettel = S.ruettel.filter(r => r.t > 0); }
      if (S.verfall.size) for (const x of S.verfall) if (x.dead || x.halter) S.verfall.delete(x); else if (R.time > x.weg) { S.verfall.delete(x); R.fx('puff', x); R.remove(x); }
      const p = R.player; if (play && p && (S.tragbar.size || p.halt || p.schild)) W.spielerNah(p, dt);
    },
    /* ---- Spielfigur ---- */
    spielerNah(p, dt) {
      if ((S.nt = (S.nt || 0) - dt) <= 0) { S.nt = .1; let best = null, bd = 1.25; if (W.kann(p)) { brust(p); const o = a.clone(), f = vorn(p); for (const x of S.tragbar) { if (!W.frei(x)) continue; nah(x, o, c); const l = Math.hypot(c.x - o.x, c.z - o.z), y = Math.abs(c.y - o.y); if (l > 1.25 + rad(p) || y > 1.7) continue; const s = l - .25 * (l > .01 ? ((c.x - o.x) * f.x + (c.z - o.z) * f.z) / l : 0); if (s < bd) { bd = s; best = x; } /* eigener Speer: einfach drüberlaufen */ if (x.steckt && x.meins === p && !p.halt && l < .75) { W.nimm(p, x); return; } } } if (W.nah !== best) { W.nah = best; S.zeig = true; } }
      if (R.vr && R.mode === 'jump' && (p.halt || W.nah)) { const I = R.input; if (I.tap.has('jump')) { I.tap.delete('jump'); I.btn.jump = false; if (!p.halt && W.nah) W.nimm(p, W.nah); else I.tap.add('fire'); } }
      if (S.q0 && performance.now() - S.q0 > 900) W.qLos();
    },
    /* Angriffstaste; ersetzt attack()/fireGun(), solange etwas in der Hand ist */
    feuer(h, live, dt) {
      const I = R.input, x = h.halt || h.schild, k = art(x), A = ARTEN[k]; let maus = false; if (!I.touch && R.mode === 'jump') for (const p of I.ptr.values()) { if (p.b === 0 && !p.drag && performance.now() - p.t > 180) p.feuer = true; if (p.feuer) maus = true; } const halt = I.held('fire') || maus; if (!live) { h.zug = 0; return; }
      if (A.zieh) { if (halt && !(h.wcd > R.time)) { if (!h.zug) { ton('spann'); h.zug = .02; } h.zug = Math.min(1, h.zug + dt / A.zieh); I.take('fire'); const s = { h, x, k, A, seite: 'player', ich: true }; if ((h.zugZ = (h.zugZ || 0) - dt) <= 0) { h.zugZ = .1; W.dreh(h, s); } h.pw = Math.max(h.pw || 0, .5); } else if (h.zug > 0) { const z = h.zug; h.zug = 0; I.take('fire'); W.benutze(h, { q: Math.max(.2, z) }); } else if (!(h.wcd > R.time) && I.take('fire')) W.benutze(h, { q: .35 }); return; }
      if (h.wcd > R.time) return; const tap = I.take('fire'); if (tap || halt && k !== 'wurf' && k !== 'speerwurf') { W.benutze(h); if (k === 'speerwurf') x.meins = h; }
    },
    /* Tasten: E nimmt nur, wenn etwas Tragbares nah ist; Q nur, wenn etwas in der Hand ist. true = verbraucht */
    taste(k) { const p = R.player; if (!p) return false; if (k === 'e' && W.nah && W.frei(W.nah)) { W.nimm(p, W.nah); return true; } if (k === 'q' && (p.halt || p.schild)) { S.q0 = performance.now(); return true; } return false; },
    tasteHoch(k) { if (k === 'q' && S.q0) W.qLos(); },
    /* kurz im Stehen = ablegen, beim Laufen oder lang gedrückt = werfen */
    qLos() { const p = R.player, l = performance.now() - S.q0; S.q0 = 0; if (!p || R.state !== 'play') return; if (l > 260 || Math.hypot(p.wvx || 0, p.wvz || 0) > 2) W.werfen(p, clamp(8 + l / 130, 8, 15)); else W.leg(p); },
    /* ---- Anzeige ---- */
    hud(dt) {
      const p = R.player; if (!W.el || !W.el.isConnected) { if (!S.zeig || !R.menu || !R.menu.isConnected) return; const e = W.el = document.createElement('div'); e.className = 'rt-hand'; e.innerHTML = `<button class="hb" data-h="nimm" hidden>${svg('nimm')}<kbd>E</kbd><span></span></button><button class="hb" data-h="nutz" hidden aria-label="Benutzen">${svg('nutz')}</button><button class="hb" data-h="weg" hidden>${svg('weg')}<kbd>Q</kbd><span></span></button><button class="hb" data-h="fz" hidden>${svg('tuer')}<kbd>X</kbd><span></span></button>`; R.ui.insertBefore(e, R.menu); const s = { signal: R.input.ab.signal }, I = R.input;
        for (const b of e.children) { const k = b.dataset.h; b.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); if (R.state !== 'play') return; try { b.setPointerCapture(ev.pointerId); } catch { /* Taste losgelassen */ } b.classList.add('dn'); if (k === 'fz') R.fz.knopf(); else if (k === 'nimm') { if (W.nah && W.frei(W.nah)) W.nimm(R.player, W.nah); } else if (k === 'weg') S.q0 = performance.now(); else { I.btn.fire = true; I.tap.add('fire'); } }, s); for (const u of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(u, () => { b.classList.remove('dn'); if (k === 'weg') { if (S.q0) W.qLos(); } else if (k === 'nutz') I.btn.fire = false; }, s); } }
      if (S.zeig) { S.zeig = false; const [n, u, w, z] = W.el.children, x = p && (p.halt || p.schild), fern = R.mode !== 'jump' && R.mode !== 'fps'; n.hidden = !W.nah || fern; if (W.nah) { const t = W.nah.name + ' nehmen'; n.lastChild.textContent = t; n.setAttribute('aria-label', t); } { const im = R.fz.im, na = R.fz.nah, tier = R.mode === 'jump' && im || na && na.steig.m === 'jump', t = im ? (tier ? 'Absteigen' : 'Aussteigen') : tier ? 'Aufsteigen' : 'Einsteigen'; z.hidden = !im && !na; z.classList.toggle('ein', !im); z.lastChild.textContent = t; z.setAttribute('aria-label', im ? t : t + ': ' + (na ? na.name : '')); } w.hidden = !x || fern; if (x) { w.lastChild.textContent = 'Weglegen'; w.setAttribute('aria-label', x.name + ' weglegen, lang drücken: werfen'); } u.hidden = !x || fern || !R.input.touch || !!R.pad.querySelector('[data-b=fire]'); W.el.classList.toggle('tt', R.input.touch); S.lt = 0; }
      if ((S.lt = (S.lt || 0) - dt) <= 0) { S.lt = .5; if (R.input.touch !== W.el.classList.contains('tt')) S.zeig = true; const r = R.pad.querySelector('.pr'), u = R.ui.getBoundingClientRect(), q = R.input.touch && r ? r.getBoundingClientRect() : null, j = u.width < 480 && R.pad.querySelector('.joy'), v = q && q.height ? Math.round(u.bottom - Math.min(q.top, j ? j.getBoundingClientRect().top : 1e9) + 12) + 'px' : ''; if (W.el.style.bottom !== v) W.el.style.bottom = v; }
    },
    /* ins nächste Level mitnehmen */
    packe() { const h = R.fz.h || R.player, x = h && h.halt; return x && !x.fern ? { ...clone({ ...x.o, bl: null }), bl: x.o.bl ? clone(x.o.bl) : null, tpl: false } : null; },
    auspacken(o) { const p = R.player; if (!o || !p || p.halt || !R.tpls[o.m]) return; const x = R.spawn({ o, name: o.name }, p.pos, p.yaw); if (x) { x.tragbar = true; S.tragbar.add(x); W.nimm(p, x); } },
    dispose() { schau.dispose(); bruch.dispose(); for (const m of W.dunkelC.values()) m.dispose(); }
  };
  return W;
}

/* ---- Blöcke ---- */
export const WX = {
  *w_trag(b, e) { e.tragbar = true; this.rt.wf.S.tragbar.add(e); },
  *w_waffe(b, e) { e.waffe = { a: fld(b, 'A', 'auto'), d: fn(b, 'D', 0) }; e.tragbar = true; const S = this.rt.wf.S; S.tragbar.add(e); S.waffen.add(e); },
  *w_nimm(b, e) { const W = this.rt.wf; for (const h of this.rt.find(fld(b, 'O', '@player'), e)) W.nimmName(h, fld(b, 'W', '@me'), e); },
  *w_los(b, e) { const W = this.rt.wf; for (const h of this.rt.find(fld(b, 'O', '@player'), e)) if (h.halt || h.schild) W.leg(h); },
  *w_wurf(b, e) { const W = this.rt.wf; for (const h of this.rt.find(fld(b, 'O', '@me'), e)) W.werfen(h, Math.max(1, fn(b, 'K', 11))); },
  *w_nutz(b, e) { const R = this.rt; for (const h of R.find(fld(b, 'O', '@me'), e)) R.wf.benutze(h); },
  *w_hol(b, e) {
    const R = this.rt, W = R.wf, r = Math.max(1, fn(b, 'R', 15)); yield .05; if (e.halt || e.world) return; if (e === R.player) { const x = W.naechste(e, r); if (x) W.nimm(e, x); else R.title('Keine Waffe in der Nähe', 2); return; }
    for (let t = 0; t < 15 && !e.halt && !e.dying; t += R.dt) { const x = W.naechste(e, r); if (!x) return; if (Math.hypot(x.pos.x - e.pos.x, x.pos.z - e.pos.z) < 1.1 + (e.rad || .4)) { W.nimm(e, x); return; } e.holt = R.time + .1; R.stepTo(e, x.pos, 3.5); yield; }
  },
  *w_leben(b, e) { const a = fld(b, 'A', 'teile'); e.hp = e.maxHp = Math.max(1, fn(b, 'N', 3)); e.brk = { a, r: Math.max(1, fn(b, 'R', 4)) }; if (e.tpl.teile) this.rt.wf.bruch.vor(e.tpl); },
  *w_kaputt(b, e) { this.rt.wf.jetzt(e, fld(b, 'A', 'teile')); return 'stop'; }
};
export function valW(I, b, e) { const R = I.rt; switch (b.type) {
  case 'f_haelt': { const w = fld(b, 'W', '@me'); return R.find(fld(b, 'O', '@player'), e).some(h => [h.halt, h.schild].some(x => x && (w === '@me' ? x === e : w === '@any' || x.name === w))); }
  case 'f_inhand': return !!e.halter;
} return undefined; }

