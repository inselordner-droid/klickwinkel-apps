/* Einsteigen, Aussteigen, Schiff und Raumschiff.
   makeFahren(R) hängt sich als R.fz an die Laufzeit. Ein Objekt mit „man kann in mich einsteigen“ hat e.steig = { b Spielfigur-Block, m Steuerung, f Haltung, w wie einsteigen };
   der Spielfigur-Block wirkt dort erst beim Einsteigen. F.im = Fahrzeug, F.h = die Figur darin (h.passagier = Fahrzeug). R.player ist währenddessen das Fahrzeug. */
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { heightAt } from './world.js';
import * as snd from './sound.js';
const V3 = THREE.Vector3, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), diff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const fld = (b, n, d = '') => b.fields && b.fields[n] != null ? b.fields[n] : d;
/* Steuerungen, bei denen die Spielfigur eine laufende Kapsel ist */
export const LAEUFT = new Set(['jump', 'fps', 'plane', 'heli', 'space', 'tier']), FERN = new Set(['ship', 'space', 'tier']);
const FLUG = new Set(['plane', 'heli', 'space']);
const TIPP = { ship: 'W und S fahren, A und D lenken', space: 'W Schub, A und D lenken, Leertaste hoch, C runter, Umschalt Turbo', car: 'W Gas, S bremsen, A und D lenken', plane: 'Pfeile lenken, am Boden S bremst', heli: 'W A S D fliegen, Leertaste hoch, C runter', tier: 'W A S D bewegen, Leertaste hoch, C runter' };

export function makeFahren(R) {
  const a = new V3(), q = new THREE.Quaternion(), eu = new THREE.Euler();
  const F = {
    im: null, h: null, nah: null, liste: [], sitz: null, manual: 0,
    /* aus make(): e.ctl steht schon fest */
    pruef(e, top, dauerhaft) {
      const ein = top && top.find(b => b.type === 'b_ein'); if (!ein || !e.ctl || e.ctl.type === 'p_strat') return;
      e.steig = { b: e.ctl, m: e.ctl.type.slice(2), f: fld(ein, 'F', 'a'), w: fld(ein, 'A', 'b') }; e.ctl = null; e.walker = dauerhaft; F.liste.push(e);
    },
    /* Gibt es keine Figur zum Laufen, fährt man gleich mit dem ersten Fahrzeug los */
    erstes() { const e = F.liste.find(e => !e.o.tpl && !e.dead); if (!e) return null; e.ctl = e.steig.b; e.walker = e.walker || LAEUFT.has(e.steig.m); e.steig = null; F.liste = F.liste.filter(x => x !== e); if (e.walker) R.collide(e); return e; },
    /* waagerechter Abstand der Figur zum Rumpf; 1e9, wenn die Höhe nicht passt */
    abst(h, e) { const z = e.size, c = Math.cos(e.yaw), s = Math.sin(e.yaw), dx = h.pos.x - e.pos.x, dz = h.pos.z - e.pos.z, x = Math.abs(dx * c - dz * s - e.mid.x * z) - e.half.x * z, y = Math.abs(dx * s + dz * c - e.mid.z * z) - e.half.z * z, u = e.pos.y + (e.mid.y - e.half.y) * z, o = e.pos.y + (e.mid.y + e.half.y) * z; if (h.pos.y > o + .5 || h.pos.y + h.half.y * 2 * h.size < u - .6) return 1e9; return Math.max(0, Math.hypot(Math.max(0, x), Math.max(0, y)) - (h.rad || .3)); },
    auto: e => e.steig.m === 'ship' ? 1.2 : .35, reich: e => e.steig.m === 'ship' ? 3.5 : 1.6,
    kann: () => !!(R.player && !F.im && !R.player.dead && !R.player.zip && (R.mode === 'jump' || R.mode === 'fps') && R.state === 'play'),
    /* ---- Platz der Figur: höchste freie Fläche entlang der Mitte (Deck, Sattel, Sitz) ---- */
    platz(e, h, f) {
      const z = e.size, H = h.half.y * 2 * h.size, rc = new THREE.Raycaster(), hy = e.half.y * 2 * z, oben = e.pos.y + (e.mid.y + e.half.y) * z, W = R.W.env.water, unten = e.steig.m === 'ship' && W != null ? W + .15 - e.pos.y : hy * .12; let best = null;
      e.node.updateWorldMatrix(true, true); e.node.updateMatrixWorld(true);
      /* sieht die Kamera von hinten die Figur hier, oder steht sie hinter einem Segel? */
      const vr = new THREE.Raycaster(), verdeckt = (x, y, l) => [.55, .9].some(k => { vr.set(new V3(x, y + H * k, l).applyAxisAngle(UP, e.yaw).add(e.pos), new V3(0, .37, -.93).applyAxisAngle(UP, e.yaw)); return vr.intersectObject(e.node, true).length > 0; });
      for (const t of f === 's' ? [0, -.12, .12, -.25] : [-.45, -.3, -.6, -.75, -.86, -.15, 0, .2, .35]) for (const t2 of [0, .3, -.3]) {
        const lx = (e.mid.x + e.half.x * t2) * z, lz = (e.mid.z + e.half.z * t) * z; a.set(lx, 0, lz).applyAxisAngle(UP, e.yaw).add(e.pos); a.y = oben + 1; rc.set(a, RUNTER);
        let frei = 1e9; for (const x of rc.intersectObject(e.node, true)) { if (!x.object.isMesh || !x.face) continue; const y = x.point.y - e.pos.y, n = x.face.normal.clone().transformDirection(x.object.matrixWorld).y; if (n > .6 && y >= unten && frei - y > H * .95) { const w = f === 's' ? y / hy + Math.abs(t) + Math.abs(t2) * .5 : -Math.min(y / hy, .5) + (y / hy > .55 ? 2 : 0) + Math.abs(t + .4) * .35 + Math.abs(t2) * .2 + (frei < 1e8 ? .1 : 0) + (f === 'o' && verdeckt(lx, y, lz) ? .6 : 0); if (!best || w < best.w) best = { w, p: new V3(lx, y, lz) }; } if (n > .2 || n < -.2) frei = y; }
      }
      const p = best ? best.p : new V3(e.mid.x * z, (e.mid.y + e.half.y * .2) * z, e.mid.z * z); if (f === 's') p.y -= H * .24; return p;
    },
    /* Abstand, in dem ein Strahl das Modell des Fahrzeugs trifft */
    strahl(e, o, d) { const h = new THREE.Raycaster(o, d).intersectObject(e.node, true); return h.length ? h[0].distance : 1e9; },
    /* ---- Einsteigen ---- */
    ein(e) {
      const h = R.player; if (!F.kann() || !e || !e.steig || e.dead || e.dying || e === h) return false; const m = e.steig.m, S = e.steig; let f = S.f; if (f === 'a') f = m === 'ship' ? 'o' : m === 'jump' || m === 'tier' ? 's' : 'u';
      F.haltung = f; F.sitz = f === 'u' ? new V3(e.mid.x * e.size, Math.max(.1, e.mid.y * e.size - h.half.y * h.size * .5), e.mid.z * e.size) : F.platz(e, h, f); F.alt = { mode: R.mode, d: R.camDist, p: R.camPitch };
      F.im = e; F.h = h; h.passagier = e; e.landet = false; h.mx = h.mz = 0; h.wvx = h.wvz = 0; h.vel.set(0, 0, 0); h.hop = 0; h.squash = 0; h.zug = 0; h.tat = null; h.push = null; F.schirm(false); if (h.col) h.col.setEnabled(false); if (R.wf.nah) { R.wf.nah = null; }
      if (R.mode === 'fps') { R.hidden = null; if (R.gun) R.gun.visible = false; R.cam.near = .1; R.cam.updateProjectionMatrix(); R.rel = 0; } e.walker0 = e.walker; e.rot0 = [e.rx, e.rz]; if (LAEUFT.has(m)) { e.walker = true; e.rx = e.rz = 0; R.collide(e); }
      R.inv = 0; R.control(e, m, S.b); F.sicht(); if (h.node) h.node.visible = h.vis && f !== 'u'; F.folge(); R.sound('door'); R.message('eingestiegen'); R.wf.S.zeig = true;
      if (!R.input.touch && !R.vr && !(F.gesagt ??= new Set()).has(m)) { F.gesagt.add(m); R.title((TIPP[m] ? TIPP[m] + ' · ' : '') + (m === 'jump' || m === 'tier' ? 'X absteigen' : 'X aussteigen'), 4); } return true;
    },
    /* Pappbrille: die eigene Figur bleibt unsichtbar, auch nach dem Wechsel */
    sicht() { const v = R.vr; if (!v) return; if (R.hidden && R.hidden.node && R.hidden !== R.player) R.hidden.node.visible = R.hidden.vis; v.hid0 = R.mode === 'fps' ? R.player : null; R.hidden = R.mode === 'car' ? null : R.player; if (R.hidden && R.hidden.node) R.hidden.node.visible = false; v.recenter(); },
    folge() { const e = F.im, h = F.h; if (!e || !h) return; if (e.tilt) q.setFromEuler(eu.set(e.rx, e.yaw, e.rz, 'YXZ')).premultiply(e.tilt); else q.setFromEuler(eu.set(e.rx, e.yaw, e.rz, 'YXZ')); h.pos.copy(F.sitz).applyQuaternion(q).add(e.pos); h.prev.copy(h.pos); h.delta.set(0, 0, 0); h.yaw = e.yaw; h.rx = e.rx; h.rz = e.rz; h.ground = true; if (h.node && F.haltung !== 'u') { h.node.visible = h.vis && e.node.visible; R.sync(h, true); h.node.quaternion.copy(q); if (h.mix && !(h.atkT > 0)) R.anim(h, F.haltung === 's' ? 'sit' : 'idle'); } },
    /* ---- Aussteigen: freier, trockener Platz neben dem Fahrzeug ---- */
    such(e, h) {
      const z = e.size, W = R.W.env.water, tot = R.W.env.waterKill, A = R.W.area, H = h.half.y * 2 * h.size, ship = R.mode === 'ship', hoch = ship ? 5 : 2.5, r = h.rad || .3, h2 = h.h2 || H / 2, X = RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, hx = e.half.x * z, hz = e.half.z * z; let nass = null;
      for (const weit of ship ? [.4, 1.2, 2.2, 3.5, 5, 7] : [.35, 1, 1.8, 3]) for (const g of [90, -90, 60, -60, 120, -120, 35, -35, 145, -145, 180, 0]) {
        const w = g * Math.PI / 180, s = Math.sin(w), c = Math.cos(w), rand = Math.min(Math.abs(s) > .01 ? hx / Math.abs(s) : 1e9, Math.abs(c) > .01 ? hz / Math.abs(c) : 1e9), d = rand + r + weit; a.set(e.mid.x * z + s * d, 0, e.mid.z * z + c * d).applyAxisAngle(UP, e.yaw).add(e.pos); const x = a.x, y0 = e.pos.y + hoch, zz = a.z;
        if (x < A.x0 + .3 || zz < A.z0 + .3 || x > A.x0 + A.w - .3 || zz > A.z0 + A.d - .3) continue; const t = R.ray(x, y0, zz, 0, -1, 0, hoch + 6, e, o => o !== h); if (!t || t.n.y < .6 || t.ent && (t.ent.walker || t.ent.kind === 'dyn')) continue; const y = y0 - t.t; if (Math.abs(y - e.pos.y) > (ship ? 4.8 : 3)) continue;
        if (R.world.intersectionWithShape({ x, y: y + h2 + .08, z: zz }, { x: 0, y: 0, z: 0, w: 1 }, new RAPIER.Capsule(Math.max(.02, h2 - r), r), X, undefined, undefined, undefined, c => c !== h.col && c !== e.col)) continue;
        /* keine Wand zwischen Fahrzeug und Platz */
        const l = Math.hypot(x - e.pos.x, zz - e.pos.z) || 1; if (R.ray(e.pos.x, Math.max(e.pos.y, y) + .9, e.pos.z, (x - e.pos.x) / l, 0, (zz - e.pos.z) / l, l, e, o => o && o !== h && !o.walker && o.kind !== 'dyn')) continue;
        if (R.lava.heiss && R.lava.anteil(x, zz) > .2) continue; if (W != null && y < W - .1) { if (!tot && y > W - H * .9) nass ??= new V3(x, y + .03, zz); continue; } return new V3(x, y + .03, zz);
      } return nass;
    },
    aus() {
      const e = F.im, h = F.h; if (!e || R.state !== 'play') return false; const gnd = R.floor(e.pos.x, e.pos.y + .5, e.pos.z, e), luft = FLUG.has(R.mode) && e.pos.y > gnd + 2.2, W = R.W.env.water; let p;
      if (luft) { if (W != null && R.W.env.waterKill && gnd < W) { F.nein('Unter dir ist Wasser. Fliege erst über Land.'); return false; } a.set(e.half.x * e.size + 1, 0, 0).applyAxisAngle(UP, e.yaw); p = e.pos.clone().add(a); if (R.world.intersectionWithShape({ x: p.x, y: p.y + (h.h2 || 1), z: p.z }, { x: 0, y: 0, z: 0, w: 1 }, new RAPIER.Capsule(.4, h.rad || .3), undefined, undefined, undefined, undefined, c => c !== h.col && c !== e.col)) p.copy(e.pos).setY(e.pos.y + e.half.y * 2 * e.size + .3); }
      else { p = F.such(e, h); if (!p) { F.nein(R.mode === 'ship' ? 'Hier ist kein Platz zum Aussteigen. Fahre näher ans Ufer.' : 'Hier ist kein Platz zum Aussteigen.'); return false; } }
      F.los(p, luft); if (luft) { F.schirm(true); if (e.steig.m === 'plane') F.heim(e, true); else e.landet = true; } R.sound('door'); R.message('ausgestiegen'); R.title('', .01); return true;
    },
    nein(t) { R.title(t, 2.5); R.sound('click'); },
    /* Steuerung zurück an die Figur. p = Ort der Figur */
    los(p, luft) {
      const e = F.im, h = F.h, A = F.alt; F.im = F.h = null; h.passagier = null; R.ty = null; R.cd = null;
      if (!e.dead) { if (e.tilt) { eu.setFromQuaternion(q.setFromEuler(eu.set(e.rx, e.yaw, e.rz, 'YXZ')).premultiply(e.tilt), 'YXZ'); e.rx = eu.x; e.yaw = eu.y; e.rz = eu.z; e.tilt = null; } else if (FLUG.has(R.mode) && !luft) [e.rx, e.rz] = e.rot0; e.ball = false; e.flyer = false; e.faehrt = false; e.walker = e.walker0; e.sp = 0; e.vel.set(0, 0, 0); e.wvx = e.wvz = e.fvy = 0; R.collide(e); e.prev.copy(e.pos); e.delta.set(0, 0, 0); e.moved = true; e.zu = true; if (e.node) e.node.visible = e.vis; }
      F.flamme(e, 0); snd.engine(null); h.rx = h.o.r[0] * Math.PI / 180; h.rz = h.o.r[2] * Math.PI / 180; h.yaw = e.yaw; if (h.col) h.col.setEnabled(h.vis); h.lock = 0; h.cur === 'sit' && R.anim(h, 'idle'); R.place(h, p.x, p.y, p.z); h.ground = false; h.vel.set(0, 0, 0);
      R.player = h; R.mode = A.mode; R.camDist = A.d; R.camPitch = A.p; R.camYaw = F.blick(h, e.yaw + Math.PI, A.d); R.camSnap = true; R.cam.fov = 55; if (A.mode === 'fps') { R.hidden = h; h.node.visible = false; R.cam.near = .05; if (R.gun) R.gun.visible = true; } else { R.hidden = null; h.node.visible = h.vis; } R.cam.updateProjectionMatrix(); F.sicht(); R.sync(h, true); R.input.release(); R.input.setMode(A.mode); R.wf.S.zeig = true; R.hud();
    },
    /* freie Blickrichtung für die Kamera nach dem Aussteigen, damit sie nicht im Schiffsrumpf steckt */
    blick(h, y0, d) { const p = Math.max(.15, R.camPitch), c = Math.cos(p), o = h.pos.y + h.half.y * 2 * h.size; let best = y0, bd = 0; for (const g of [0, 40, -40, 80, -80, 120, -120, 180]) { const w = y0 + g * Math.PI / 180, t = R.ray(h.pos.x, o, h.pos.z, Math.sin(w) * c, Math.sin(p), Math.cos(w) * c, d + .5, h, x => !x || !x.walker), l = t ? t.t : d + .5; if (l > bd + .4) { bd = l; best = w; } } return best; },
    /* Fahrzeug an seinen Startplatz zurück */
    heim(e, puff) { if (e.dead) return; if (puff) R.fx('smoke', e); e.landet = false; e.rx = e.o.r[0] * Math.PI / 180; e.rz = e.o.r[2] * Math.PI / 180; e.yaw = e.startYaw; e.rotorV = 0; R.place(e, e.start.x, e.start.y, e.start.z); if (e.body) { R.collide(e); } if (puff) R.fx('smoke', e); },
    /* Leben verloren: Figur und Fahrzeug trennen, bevor die Figur neu startet */
    verloren() { const e = F.im, h = F.h; if (!e) return; F.los(h.start, false); F.heim(e); },
    /* ---- Fallschirm ---- */
    schirm(an) { if (!an) { if (F.dach) { R.scene.remove(F.dach); F.dach.traverse(x => { if (x.isMesh) { x.geometry.dispose(); x.material.dispose(); } }); F.dach = null; } return; }
      F.dachT = 0; const g = F.dach = new THREE.Group(), m = c => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide, flatShading: true }); for (let i = 0; i < 8; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(1.7, 2, 4, i * Math.PI / 4, Math.PI / 4, 0, 1.15), m(i % 2 ? '#FFFDF7' : '#E2654F')); s.castShadow = true; g.add(s); const w = (i + .5) * Math.PI / 4, l = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 2.35, 3), m('#6B6480')); a.set(-Math.cos(w) * 1.5, .7, Math.sin(w) * 1.5); l.position.copy(a).multiplyScalar(.5).add(new V3(0, -.45, 0)); l.quaternion.setFromUnitVectors(UP, new V3(a.x, a.y + .9, a.z).normalize()); g.add(l); } R.scene.add(g); },
    /* ---- jeder Schritt, nachdem sich alle Objekte bewegt haben ---- */
    step(dt) {
      if (F.im && (F.im.dead || F.im.dying || F.h.dead)) { if (F.h.dead) { F.im = F.h = null; } else F.los(F.im.pos.clone().setY(F.im.pos.y + .2)); }
      if (F.im) F.folge(); else F.nachbar();
      if (F.dach) { const h = R.player, w = R.W.env.water; F.dachT += dt; if (!h || h.ground && F.dachT > .35 || h.passagier || w != null && h.pos.y < w || h.zip) { if (h) R.fx('puff', h); F.schirm(false); } else { h.vel.y = Math.max(h.vel.y, -3); F.dach.position.set(h.pos.x, h.pos.y + h.half.y * 2 * h.size + .75, h.pos.z); F.dach.rotation.z = Math.sin(R.time * 1.7) * .08; } }
      for (const e of F.liste) if (e !== F.im && !e.dead) { if (e.rotorV && e.zu != null) { e.rotorV *= Math.exp(-.9 * dt); if (e.rotorV < .05) e.rotorV = 0; } if (e.landet) { const y = R.floor(e.pos.x, e.pos.y + .5, e.pos.z, e), k = Math.min(1, dt * 3); e.rx -= e.rx * k; e.rz -= e.rz * k; e.pos.y = Math.max(y, e.pos.y - 5 * dt); if (e.pos.y <= y + .001) e.landet = false; e.moved = true; } }
    },
    nachbar() {
      const vor = F.nah; F.nah = null; if (F.liste.length && F.kann()) { const h = R.player; let bd = 1e9; for (const e of F.liste) { if (e.dead || e.dying || e.o.tpl || !e.vis || e.halter || e.flug || e.landet) continue; const d = F.abst(h, e), au = F.auto(e); if (e.zu == null) e.zu = d < au + .3; if (e.zu && d > au + .9) e.zu = false; if (d < au && !e.zu && e.steig.w === 'b') { F.ein(e); return; } if (d < F.reich(e) && d < bd) { bd = d; F.nah = e; } } if (F.liste.some(e => e.dead)) F.liste = F.liste.filter(e => !e.dead); } if (vor !== F.nah) R.wf.S.zeig = true;
    },
    taste(k) { if (k !== 'x') return false; if (F.im) F.aus(); else if (F.nah) F.ein(F.nah); return true; },
    knopf() { if (R.state !== 'play') return; if (F.im) F.aus(); else if (F.nah) F.ein(F.nah); },
    /* ---- Schiff ---- */
    start(e, m) {
      e.faehrt = true; e.sp = 0; e.ruder = 0; e.neig = 0; F.manual = 0; const g = Math.max(e.half.x, e.half.z) * e.size; F.weit = [g * 1.3 + 3, g * 5 + 12]; R.camDist = clamp(g * 2.6 + 2, 7, 60); R.camPitch = m === 'ship' ? .38 : .28;
      if (m === 'space') { e.flyer = true; e.wvx = e.wvz = e.fvy = 0; e.pitch = 0; e.bank = 0; }
      else { const W = R.W.env.water, t = W != null ? W - e.start.y : 0; e.tief = t > .05 && t < e.half.y * 1.2 * e.size ? t : Math.min(.35, e.half.y * .5 * e.size); e.land = W == null || heightAt(R.W, e.start.x, e.start.z) > W - .05; e.fvy = 0; if (W == null) R.title('Kein Wasser da: Dein Schiff gleitet über Land.', 3.5); }
    },
    /* wie tief steckt der Rumpf an dieser Stelle in Land oder Hindernissen? 0 = frei */
    eng(e, x, z, yaw) {
      const W = R.W.env.water, A = R.W.area, k = e.size, hx = e.half.x * k * .8, hz = e.half.z * k * .94, c = Math.cos(yaw), s = Math.sin(yaw), mx = e.mid.x * k, mz = e.mid.z * k, X = x + mx * c + mz * s, Z = z - mx * s + mz * c, y = W + .2; let n = 0;
      for (const [px, pz] of [[0, 1], [0, -1], [.75, .7], [-.75, .7], [.75, -.7], [-.75, -.7], [1, 0], [-1, 0]]) { const lx = px * hx, lz = pz * hz, dx = lx * c + lz * s, dz = -lx * s + lz * c, wx = X + dx, wz = Z + dz; n += Math.max(0, A.x0 - 12 - wx, wx - A.x0 - A.w - 12, A.z0 - 12 - wz, wz - A.z0 - A.d - 12);
        if (wx > A.x0 && wz > A.z0 && wx < A.x0 + A.w && wz < A.z0 + A.d) n += Math.max(0, heightAt(R.W, wx, wz) - (W - Math.min(.35, e.tief))); const l = Math.hypot(dx, dz); if (l > .05) { const t = R.ray(X, y, Z, dx / l, 0, dz / l, l, e, o => o && !o.walker && !o.passagier && o.kind !== 'dyn' && !o.zone); if (t) n += l - t.t; } }
      return n;
    },
    schiff(e, m, dt) {
      const c = e.c, I = R.input, live = R.state === 'play' && !(R.count > 0), W = R.W.env.water, V = R.vr && R.vrAim, T = R.time; let gas = live ? m.y : 0, st = live ? m.x : 0; if (V) st = V.go && live ? -clamp(V.rel / .55, -1, 1) : 0; if (e.land && W != null && heightAt(R.W, e.pos.x, e.pos.z) < W - e.tief - .1 && e.pos.y < W + .3) e.land = false; const land = e.land; /* steht auf dem Trockenen: gleitet, bis es Wasser findet */
      const ziel = gas > 0 ? gas * c.V : gas * c.V * .4; e.sp += (ziel - e.sp) * Math.min(1, dt * (Math.abs(ziel) > Math.abs(e.sp) ? .7 : gas * e.sp < 0 ? 1 : .45)); e.ruder += (st - e.ruder) * Math.min(1, dt * 2.5); const v = clamp(Math.abs(e.sp) / c.V, 0, 1);
      const dy = -e.ruder * c.L * (.25 + .75 * Math.min(1, v * 2)) * dt * (e.sp < -.3 ? -1 : 1), y1 = e.yaw + dy, x1 = e.pos.x + Math.sin(y1) * e.sp * dt, z1 = e.pos.z + Math.cos(y1) * e.sp * dt;
      if (land) { e.yaw = y1; const f = R.dirVec(e, 'f'); e.fvy = e.ground ? -1 : Math.max(-30, e.fvy - R.g * dt); const x0 = e.pos.x, z0 = e.pos.z; R.walk(e, f.x * e.sp * dt, e.fvy * dt, f.z * e.sp * dt); const n = R.floor(e.pos.x, e.pos.y + .5, e.pos.z, e); e.ground = e.pos.y < n + .12; if (Math.abs(e.sp) > 2 && Math.hypot(e.pos.x - x0, e.pos.z - z0) < Math.abs(e.sp) * dt * .2) e.sp *= -.12; if (v > .1 && Math.random() < dt * 14 * v) R.burst(a.set(e.pos.x - f.x * e.half.z * e.size * .9, e.pos.y + .15, e.pos.z - f.z * e.half.z * e.size * .9), '#C9C2A6', 1, .9, { t: .6, s: .2, r: e.half.x * e.size * .5 }); if (live && e.pos.y < R.lo) R.fellOut(e); }
      else if (W != null && (Math.abs(e.sp) > .02 || Math.abs(dy) > 1e-5)) { const n1 = F.eng(e, x1, z1, y1); let ok = n1 <= 0; if (!ok) { const n0 = F.eng(e, e.pos.x, e.pos.z, e.yaw); ok = n1 < n0 - 1e-6; if (!ok) { /* nur drehen oder nur fahren? */ const nd = F.eng(e, e.pos.x, e.pos.z, y1); if (nd <= 0 || nd < n0) e.yaw = y1; const x2 = e.pos.x + Math.sin(e.yaw) * e.sp * dt, z2 = e.pos.z + Math.cos(e.yaw) * e.sp * dt; if (e.yaw !== y1 && F.eng(e, x2, z2, e.yaw) <= 0) { e.pos.x = x2; e.pos.z = z2; } else { if (Math.abs(e.sp) > 2.5) { R.shake = Math.max(R.shake, .25); R.sound('hit'); R.burst(a.set(e.pos.x + Math.sin(e.yaw) * e.half.z * e.size * Math.sign(e.sp), W + .2, e.pos.z + Math.cos(e.yaw) * e.half.z * e.size * Math.sign(e.sp)), ['#FFFFFF', '#BFE6FF'], 14, 4, { t: .6 }); } e.sp *= -.12; } } } if (ok) { e.yaw = y1; e.pos.x = x1; e.pos.z = z1; } }
      if (W != null && !land) e.pos.y += (W - e.tief + Math.sin(T * 1.1) * .06 - e.pos.y) * Math.min(1, dt * 3); const k = Math.min(1, dt * 2.5), kl = clamp(4 / (e.half.z * e.size + 1), .35, 1);
      e.rz += ((e.ruder * v * .16 + Math.sin(T * 1.25) * .035) * kl - e.rz) * k; e.rx += ((-v * .07 * Math.sign(e.sp || 1) + Math.sin(T * .9) * .025) * kl - e.rx) * k;
      /* Bugwelle und Kielwasser */
      if (W != null && !land && v > .08 && (e.gischt = (e.gischt || 0) + dt * (4 + v * 26)) > 1) { e.gischt %= 1; const f = R.dirVec(e, 'f'), s = Math.random() < .5 ? 1 : -1, hz = e.half.z * e.size, hx = e.half.x * e.size, vorn = Math.random() < .45; a.copy(e.pos).addScaledVector(f, (vorn ? hz * .8 : -hz * .95) * Math.sign(e.sp)); a.x += f.z * s * hx * (vorn ? .45 : Math.random() * .7); a.z -= f.x * s * hx * (vorn ? .45 : Math.random() * .7); a.y = W + .06; R.burst(a, ['#FFFFFF', '#DFF3FF', '#BFE6FF'], vorn ? 2 : 1, vorn ? 1 + v * 2.2 : .5, { flat: vorn ? 0 : 1, g: vorn ? 7 : 0, t: vorn ? .6 : 1.3, s: vorn ? .14 : .24 }); }
      e.moved = true; snd.engine(R.state === 'play' ? v : null, 'schiff'); e.atk = (e.atk || 0) - dt;
      if (live && c.S !== '0' && (I.held('fire') || I.take('fire')) && e.atk <= 0) F.breitseite(e);
    },
    /* Kanonen: aufs nächste Ziel, sonst zu beiden Seiten */
    breitseite(e) {
      const c = e.c, W = R.W.env.water ?? e.pos.y, o = R.center(e), z = e.size, tief = W + Math.min(1.1, e.half.y * z * .6) - o.y; let t = null, b = 45; for (const x of R.ents) if ((x.foe || x.hp > 0) && !x.dead && !x.dying && x !== e && x !== F.h && !x.unit && !x.twr && !x.halter && !x.o.tpl) { const l = x.pos.distanceTo(e.pos) + (x.foe ? 0 : 12); if (l < b) { b = l; t = x; } }
      e.atk = .9; R.sound('boom'); R.shake = Math.max(R.shake, .1); const L = []; if (t) { const d = R.center(t).sub(a.copy(o).setY(o.y + tief)); L.push(d.normalize()); } else { const r = R.dirVec(e, 'r'); L.push(r, r.clone().negate()); }
      for (const d of L) for (const s of t ? [0] : [-.35, 0, .35]) { const f = R.dirVec(e, 'f'); R.bolt(e, d, c.D, 'player', { v: 30, ball: 1, splash: 2.4, s: 1.6, col: '#3B3650', y: tief, r: e.half.x * z, vor: s * e.half.z * z }); a.copy(o).addScaledVector(d, e.half.x * z + .3).addScaledVector(f, s * e.half.z * z); a.y = o.y + tief; R.burst(a, ['#FFFFFF', '#CFC8D8', '#FFD36B'], 6, 2, { s: .22, g: -1, t: .6 }); }
    },
    /* ---- Raumschiff: schwebt, wenn man loslässt ---- */
    raum(e, m, dt) {
      const c = e.c, I = R.input, live = R.state === 'play' && !(R.count > 0), V = R.vr && R.vrAim, A = R.W.area, gnd = R.floor(e.pos.x, e.pos.y + .5, e.pos.z, e), top = Math.max(gnd, heightAt(R.W, e.pos.x, e.pos.z)) + 90;
      let gas = live ? m.y : 0, st = live ? m.x : 0, up = live ? (I.btn.up || I.k.has(' ') ? 1 : 0) - (I.btn.down || I.k.has('c') ? 1 : 0) : 0, tu = live && !!(I.btn.turbo || I.k.has('Shift')); if (V) { st = live && V.go ? -clamp(V.rel / .5, -1, 1) : 0; gas = live && V.go ? 1 : 0; up = live && V.go ? clamp(V.pitch * 2.2, -1, 1) : 0; }
      const cx = A.x0 + A.w / 2, cz = A.z0 + A.d / 2; if (Math.abs(e.pos.x - cx) > A.w / 2 + 20 || Math.abs(e.pos.z - cz) > A.d / 2 + 20) { st = -clamp(diff(e.yaw, Math.atan2(cx - e.pos.x, cz - e.pos.z)) * 1.5, -1, 1); gas = Math.max(gas, .5); }
      const ziel = tu ? c.V * 1.8 : gas > 0 ? gas * c.V : gas * c.V * .4; e.sp += (ziel - e.sp) * Math.min(1, dt * (Math.abs(ziel) > Math.abs(e.sp) ? 1.5 : 1)); if (e.pos.y > top && up > 0) up = 0; const luft = e.pos.y > gnd + .12; e.fvy += (up * c.V * .5 + (luft && Math.abs(e.sp) < 2 && !up ? Math.sin(R.time * 1.6) * .18 : 0) - e.fvy) * Math.min(1, dt * 3.5);
      e.ruder += (st - e.ruder) * Math.min(1, dt * 5); e.yaw -= e.ruder * c.L * dt; const vx = Math.sin(e.yaw) * e.sp, vz = Math.cos(e.yaw) * e.sp; /* leichtes Gleiten in Kurven */ e.wvx += (vx - e.wvx) * Math.min(1, dt * 4); e.wvz += (vz - e.wvz) * Math.min(1, dt * 4);
      R.walk(e, e.wvx * dt, e.fvy * dt, e.wvz * dt, R.fly); const n = R.floor(e.pos.x, e.pos.y + .5, e.pos.z, e); e.ground = e.pos.y < n + .1; if (e.ground && e.fvy < 0) e.fvy = 0; if (e.hitX && Math.abs(e.sp) > c.V * .4 && live) { e.sp *= -.2; e.wvx *= -.2; e.wvz *= -.2; R.shake = .3; R.sound('hit'); }
      const v = clamp(Math.abs(e.sp) / c.V, 0, 1.8), k = Math.min(1, dt * 4); e.rz += (e.ruder * (e.ground ? .05 : .28 + .3 * Math.min(1, v)) - e.rz) * k; e.rx += ((e.ground ? 0 : -clamp(e.fvy / (Math.abs(e.sp) + c.V * .5), -.8, .8) * .6 + (gas > 0 && v < .6 ? -.05 : 0)) - e.rx) * k;
      e.schub = (e.schub || 0) + ((tu ? 1.7 : Math.max(.18, gas) + Math.max(0, up) * .25) - (e.schub || 0)) * Math.min(1, dt * 6); F.flamme(e, R.state === 'play' ? e.schub : 0); if (!e.ground && e.pos.y < n + 3 && Math.random() < dt * 14) R.burst(a.set(e.pos.x, n + .1, e.pos.z), '#E5E0EA', 1, 3, { flat: 1, g: 0, t: .5, s: .18, r: e.half.x * e.size * .5 });
      snd.engine(R.state === 'play' ? clamp(e.schub, 0, 1.8) : null, 'jet'); R.flugFeuer(e, live, dt, false); if (live && e.pos.y < R.lo) R.fellOut(e); e.moved = true;
    },
    /* Triebwerksfeuer: zwei leuchtende Kegel am Heck */
    flamme(e, s) {
      if (!(s > 0)) { if (F.fl) { R.scene.remove(F.fl); F.fl.children.forEach(x => { x.geometry.dispose(); x.material.dispose(); }); F.fl = null; } return; } const z = e.size;
      if (!F.fl) { const g = F.fl = new THREE.Group(), r = clamp(Math.min(e.half.x * .16, e.half.y * .3) * z, .06, 1.2), geo = (r, l) => new THREE.ConeGeometry(r, l, 10, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -l / 2), mat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide }); for (const x of [-1, 1]) for (const [k, l, c, o] of [[1, 4.5, '#2F8CFF', .6], [.55, 3, '#DDF7FF', .95]]) { const m = new THREE.Mesh(geo(r * k, r * l), mat(c, o)); m.position.set((e.mid.x + x * e.half.x * .22) * z, (e.mid.y - e.half.y * .1) * z, (e.mid.z - e.half.z * .86) * z); g.add(m); } R.scene.add(g); }
      F.fl.position.copy(e.pos); F.fl.quaternion.setFromEuler(eu.set(e.rx, e.yaw, e.rz, 'YXZ')); const l = s * (.8 + Math.random() * .35); for (const m of F.fl.children) m.scale.set(.75 + s * .25, .75 + s * .25, l); F.fl.visible = e.vis && R.hidden !== e;
    },
    /* Kamera für beide: folgt dem Heck, frei drehbar */
    camera(dt, l) {
      const e = R.player, c = R.cam, z = e.size, g = Math.max(e.half.x, e.half.z) * z, sp = Math.abs(e.sp || 0); if (Math.abs(l.x) + Math.abs(l.y) > .5) F.manual = 2.2; F.manual -= dt; R.camYaw -= l.x * .005; R.camPitch = clamp(R.camPitch + l.y * .004, -.2, 1.3); R.camDist = clamp(R.camDist * l.zoom, ...(R.mode === 'tier' ? R.schw.weit : F.weit)); const hinten = e.yaw - (e.dr || 0) + Math.PI; if (R.camSnap) R.camYaw = hinten; else if (F.manual <= 0 && sp > .4) R.camYaw += diff(R.camYaw, hinten) * Math.min(1, dt * (R.mode === 'space' ? 2.6 : 1.4));
      const ty = e.pos.y + Math.min(e.half.y * z, g) * (R.mode === 'ship' ? .8 : 1.1); R.ty = R.camSnap || R.ty == null ? ty : R.ty + (ty - R.ty) * Math.min(1, dt * 9); const wp = R.mode === 'tier' ? R.wasserBlick(e, R.ty, R.camDist, R.camPitch, dt) : R.camPitch, cp = Math.cos(wp), dx = Math.sin(R.camYaw) * cp, dy = Math.sin(wp), dz = Math.cos(R.camYaw) * cp; let D = R.camDist * (R.mode === 'tier' ? R.wN : 1); const h = R.ray(e.pos.x, R.ty, e.pos.z, dx, dy, dz, D, e, o => !o || !o.walker && !o.passagier && o.kind !== 'dyn'); if (h) D = Math.max(g * .9, h.t - .3); R.cd = R.camSnap || R.cd == null || D < R.cd ? D : R.cd + (D - R.cd) * Math.min(1, dt * 3);
      c.position.set(e.pos.x + dx * R.cd, R.ty + dy * R.cd, e.pos.z + dz * R.cd); c.position.y = Math.max(c.position.y, heightAt(R.W, c.position.x, c.position.z) + .6, R.mode === 'ship' && R.W.env.water != null ? R.W.env.water + .8 : -1e9); c.lookAt(e.pos.x, R.ty + g * .12, e.pos.z);
      const fov = 55 + (R.mode === 'space' ? clamp((sp / (e.c.V || 1) - .8) * 16, 0, 16) : 0); if (Math.abs(c.fov - fov) > .1) { c.fov += (fov - c.fov) * Math.min(1, dt * 4); c.updateProjectionMatrix(); }
    }
  };
  return F;
}
const UP = new V3(0, 1, 0), RUNTER = new V3(0, -1, 0);
