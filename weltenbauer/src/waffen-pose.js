/* Halten: setzt den gehaltenen Gegenstand nach dem Animieren an die Hand und bewegt die Arme beim Zuschlagen, Zielen, Werfen und Tragen.
   Der Knoten des Gegenstands bleibt in der Szene; seine Lage kommt jedes Bild aus dem Handknochen. */
import * as THREE from 'three';
import { basis } from './waffen-griff.js';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), G = Math.PI / 180, mix = (a, b, k) => a + (b - a) * k, weich = (u, a, b) => { u = clamp((u - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
/* Richtung im Raum der Figur: x links, y oben, z vorne; gier (Grad, plus = links), nick (Grad, plus = hoch) */
const dir = (o, gier, nick) => o.set(Math.sin(gier * G) * Math.cos(nick * G), Math.sin(nick * G), Math.cos(gier * G) * Math.cos(nick * G));
const norm = n => n.toLowerCase().replace(/[^a-z0-9]/g, ''), HAND_R = /(right|rechte?)hand$|handr(ight)?$|rhand$|(right|rechts?)wrist$|wristr$/, HAND_L = /(left|linke?)hand$|handl(eft)?$|lhand$|(left|links?)wrist$|wristl$/;
const X = new V3(), Y = new V3(), Z = new V3(), M = new THREE.Matrix4(), qp = new Q4(), qw = new Q4(), qt = new Q4(), qr = new Q4(), qh = new Q4(), HOCH = new V3(0, 1, 0), VORN = new V3(0, 0, 1);
export function makePose(R, schau) {
  const alt = [], P = { d: new V3(), d2: new V3(), F: new V3(), T: new V3() }, L = { d: new V3(), d2: new V3() }, U = new V3(), V = new V3(), gp = new V3(), rF = new V3(), rT = new V3(), sk = new V3(), t1 = new V3(), t2 = new V3(), cp = new V3();
  const merk = b => { if (b.userData.wq0) return; b.userData.wq0 = b.quaternion.clone(); alt.push(b); };
  /* Knochen der Figur finden; kk = Skelett der KayKit-Figuren mit Griffpunkt an der Hand */
  function rig(h) {
    if (h.hr) return h.hr; const r = { r: null, l: null, ruhe: {}, drin: { r: [], l: [] } }, B = {}; h.node.traverse(o => { if (o === h.node) return; const n = norm(o.name || ''); if (o.isBone) B[n] ??= o; if (o.isBone && !r.r && HAND_R.test(n)) r.r = o; if (o.isBone && !r.l && HAND_L.test(n)) r.l = o; });
    if (B.handslotr && B.upperarmr) { r.kk = B; r.r = B.handslotr; r.l = B.handslotl; h.tpl.root.traverse(o => { if (o.isBone) r.ruhe[norm(o.name)] = o.quaternion; }); for (const s of ['r', 'l']) for (const c of B['handslot' + s].children) if (!c.isBone) r.drin[s].push(c); r.neu = null; h.node.traverse(o => { if (o.isSkinnedMesh && o.name === 'Fig_Neu') r.neu = o; }); }
    return h.hr = r;
  }
  /* Schon angezogene Gegenstände (Schwert des Ritters, Sachen eigener Figuren) verstecken, solange etwas anderes in der Hand ist */
  const ohneC = new Map(); function ohne(g, sk, welche) { const ids = welche.map(s => sk.bones.findIndex(b => norm(b.name) === 'handslot' + s)), key = g.uuid + ids.join(); if (ohneC.has(key)) return ohneC.get(key); const si = g.attributes.skinIndex, sw = g.attributes.skinWeight, ix = g.index, n = ix ? ix.count : si.count, o = []; for (let i = 0; i < n; i += 3) { const a = ix ? ix.getX(i) : i, weg = ids.includes(si.getX(a)) && sw.getX(a) > .9; if (!weg) for (let k = 0; k < 3; k++) o.push(ix ? ix.getX(i + k) : i + k); } let r = g; if (o.length < n) { r = new THREE.BufferGeometry(); for (const k in g.attributes) r.setAttribute(k, g.attributes[k]); r.setIndex(o); r.boundingSphere = g.boundingSphere; } ohneC.set(key, r); return r; }
  function leer(h) { const r = rig(h); if (!r.kk) return; const zu = { r: !!h.halt && (h.halt.hand !== 'l' || h.halt.gr.form === 'bogen'), l: !!h.schild || !!(h.halt && h.halt.hand !== 'r') }; for (const s of ['r', 'l']) for (const m of r.drin[s]) m.visible = !zu[s]; if (r.neu) { r.neuG ??= r.neu.geometry; const w = ['r', 'l'].filter(s => zu[s]); r.neu.geometry = w.length ? ohne(r.neuG, r.neu.skeleton, w) : r.neuG; } }
  /* Oberarm und Unterarm in feste Richtungen drehen (Welt), k = Anteil gegenüber der laufenden Bewegung */
  function arm(r, s, d, d2, n, k) { const B = r.kk; knochen(B['upperarm' + s], s, d, n, k); knochen(B['lowerarm' + s], s, d2, n, k); for (const b of ['wrist', 'hand']) { const o = B[b + s]; if (o) { merk(o); o.quaternion.slerp(r.ruhe[b + s], k); } } }
  function knochen(b, s, d, n, k) { merk(b); b.parent.getWorldQuaternion(qp); Y.copy(d).normalize(); X.copy(n).addScaledVector(Y, -n.dot(Y)); if (X.lengthSq() < .01) X.copy(HOCH).addScaledVector(Y, -Y.y); X.normalize(); if (s === 'r') X.negate(); Z.crossVectors(X, Y); qw.setFromRotationMatrix(M.makeBasis(X, Y, Z)); b.quaternion.slerp(qp.invert().multiply(qw), k); }
  /* Bild der Bewegung zum Zeitpunkt u (0…1) */
  const BILD = {
    schwung(u, t) { const g = (u < .2 ? mix(-55, -105, u / .2) : mix(-105, 82, weich(u, .2, .66))) * t.seite, n = mix(20, -8, weich(u, .15, .6)); dir(P.d, g * .85, n - 12); dir(P.d2, g, n - 6); dir(P.F, g * 1.12, n); P.T.set(Math.cos(g * G) * t.seite, 0, -Math.sin(g * G) * t.seite); return mix(-22, 26, weich(u, .2, .66)) * t.seite; },
    hieb(u) { const n = u < .38 ? mix(50, 128, weich(u, 0, .38)) : mix(128, -32, Math.pow(clamp((u - .38) / .2, 0, 1), 1.6)); dir(P.d, -4, Math.min(n, 105) * .95 - 6); dir(P.d2, 2, n - 4); dir(P.F, 2, u < .4 ? n + 22 : n + 4); P.T.set(0, -Math.cos(n * G), Math.sin(n * G)); return mix(-6, 6, weich(u, .38, .6)); },
    stich(u) { const k = weich(u, .22, .45) * (1 - .35 * weich(u, .6, 1)); dir(P.d, mix(-28, 6, k), mix(-82, -10, k)); dir(P.d2, mix(-6, 4, k), mix(12, -3, k)); dir(P.F, mix(-3, 3, k), mix(4, -2, k)); P.T.set(0, -1, 0); return mix(-26, 20, k); },
    wurf(u) { const n = u < .3 ? mix(40, 125, weich(u, 0, .3)) : mix(125, -20, weich(u, .3, .62)); dir(P.d, -8, Math.min(n, 100)); dir(P.d2, -2, n + (u < .3 ? 10 : 0)); dir(P.F, 0, mix(14, -6, u)); P.T.set(0, 1, 0); return mix(-22, 18, weich(u, .3, .6)); }
  };
  const alsWelt = (v, q) => v.applyQuaternion(q);
  return {
    rig, leer, merk,
    /* vor dem Animieren: Knochen zurückgeben, sonst bleiben Arme stehen (der Mischer schreibt unveränderte Werte nicht neu) */
    vor() { for (const b of alt) { b.quaternion.copy(b.userData.wq0); b.userData.wq0 = null; } alt.length = 0; },
    /* Größe in der Hand: große Waffen schrumpfen, Kisten behalten bis zum 1,5-fachen der Figur ihre echte Größe */
    mass(h, x, sicht) { const g = x.gr, H = h.half.y * 2 * h.size, m = g.max * Math.max(x.bs.x, x.bs.y, x.bs.z) * x.size; if (sicht) return Math.min(1, (x.hand === 'b' ? .72 : g.form === 'gewehr' ? .44 : g.form === 'ding' || g.form === 'haengt' ? .26 : g.form === 'schild' ? .5 : .78) / m); return Math.min(1, (x.hand === 'b' ? 1.45 : g.kappe) * H / m); },
    figur(h, dt) {
      const x = h.halt, s = h.schild, r = rig(h), t = h.tat, H = h.half.y * 2 * h.size, sicht = R.hidden === h && h === R.player; h.node.updateWorldMatrix(true, false); if (sicht) { qh.copy(R.cam.quaternion).multiply(qt.setFromAxisAngle(HOCH, Math.PI)); } else qh.setFromAxisAngle(HOCH, h.yaw);
      h.kick = Math.max(0, (h.kick || 0) - dt * 6); h.zielT = Math.max(0, (h.zielT || 0) - dt); const g = x && x.gr, zieh = h.zug > 0, an = t || h.zielT > 0 || zieh, tempo = t ? 26 : 16; h.pw = clamp((h.pw || 0) + (an ? 1 : -.45) * tempo * dt, 0, 1); let dreh = 0, frei = h.pw;
      /* gewünschte Haltung im Raum der Figur */
      if (t) { dreh = BILD[t.kn](Math.min(1, t.u), t); if (t.u > .78) frei *= 1 - weich(t.u, .78, 1); } else if (h.aim) { t1.copy(h.aim).applyQuaternion(qp.copy(qh).invert()); if (sicht) t1.set(0, 0, 1); t1.y += h.kick * .3; t1.normalize(); P.F.copy(t1); P.T.set(0, 1, 0); P.d.copy(t1); P.d.y -= .22; P.d2.copy(t1); P.d2.y -= .02; }
      else { dir(P.F, 0, 0); P.T.set(0, 1, 0); dir(P.d, 0, -10); dir(P.d2, 0, -5); }
      if (sicht) { if (x) this.sicht(h, x, frei, dt, t); if (s) this.setz(h, s, cp.set(.42, -.42, .7).applyQuaternion(qh).add(R.cam.position), basis(qw, t1.copy(VORN).applyQuaternion(qh), t2.copy(HOCH).applyQuaternion(qh)), true); return; }
      if (r.kk) this.arme(h, r, x, s, t, frei, dreh, zieh, H);
      if (x && x.hand === 'b') { this.last(h, x, H, frei, t); if (s) this.anHand(h, s, r, 'l', 0, H, null); return; }
      if (x) this.anHand(h, x, r, x.hand, frei, H, t); if (s) this.anHand(h, s, r, 'l', h.schildT > R.time ? 1 : 0, H, null);
    },
    arme(h, r, x, s, t, k, dreh, zieh, H) {
      const B = r.kk; if (k > .01 && dreh && B.chest) { merk(B.chest); B.chest.parent.getWorldQuaternion(qp); qw.setFromAxisAngle(HOCH, dreh * G * k); qt.copy(qp).invert().multiply(qw).multiply(qp); B.chest.quaternion.premultiply(qt); }
      if (x && x.hand === 'b') { const M2 = x.gr, m = this.mass(h, x) * x.size, w = M2.s.x * x.bs.x * m / 2, hg = M2.s.y * x.bs.y * m, oben = this.kopf(h, x, H), wf = t && t.kn === 'wurf' ? k : 0; for (const q of ['r', 'l']) { const sg = q === 'r' ? -1 : 1; if ((h.schw || h.npcS) && h.lage > .3) t1.set(sg * clamp(w / H, .1, .5) * .6, .1, 1); else if (oben) t1.set(sg * mix(.35, clamp(w / H, .1, .5), .6), 1, .12); else { const b = clamp(w, .08 * H, .42 * H); t1.set(sg * (b - .09 * H), -.13 * H, .36 * H); } if (wf) t1.lerp(t2.set(sg * .1, .2, 1), wf * weich(t.u, .3, .62)); t1.normalize(); t2.set(-sg * .15, .35, 1).normalize(); void hg; arm(r, q, alsWelt(t1, qh), t1, alsWelt(t2, qh), 1); } return; }
      if (k > .01) { const li = x && x.hand === 'l' || !x; if (x && x.gr.form === 'bogen') { alsWelt(P.F, qh); alsWelt(P.T, qh); L.d.copy(P.F); L.d2.copy(P.F); L.d.y -= .1; arm(r, 'l', L.d, L.d2, P.T, k); if (zieh || h.kick > .4) { const z = clamp(h.zug || 0, 0, 1); dir(t1, mix(20, -72, z), mix(-5, 6, z)); dir(t2, mix(18, 48, z), 4); arm(r, 'r', alsWelt(t1, qh), alsWelt(t2, qh), HOCH, k); } }
        else { alsWelt(P.F, qh); alsWelt(P.T, qh); if (li) { P.d.x *= -1; P.d2.x *= -1; } arm(r, li ? 'l' : 'r', alsWelt(P.d, qh), alsWelt(P.d2, qh), P.F, k); if (t && t.kn === 'hieb' && x && x.gr.max * x.size > .8 && !s) { P.d.addScaledVector(t1.set(-1, 0, 0).applyQuaternion(qh), .35); arm(r, 'l', P.d, P.d2.addScaledVector(t1, .3), P.F, k); } } }
    },
    kopf: (h, x, H) => { const g = x.gr, m = x.size * Math.min(1, 1.45 * H / (g.max * Math.max(x.bs.x, x.bs.y, x.bs.z) * x.size)); return g.art === 'wurf' && (g.s.y * x.bs.y * m > .62 * H || Math.max(g.s.x * x.bs.x, g.s.z * x.bs.z) * m > .85 * H); },
    /* mit beiden Händen vor dem Bauch oder über dem Kopf */
    last(h, x, H, k, t) {
      const g = x.gr, m = this.mass(h, x) * x.size, dz = g.s.z * x.bs.z * m, hg = g.s.y * x.bs.y * m, rad = Math.min(h.half.z, h.half.x) * h.size; const nass = h.schw || h.npcS ? h.lage || 0 : 0; if (nass) /* beim Schwimmen schiebt man es vor sich her */ t1.set(0, mix(Math.max(.4 * H, hg / 2 + .1 * H), .3 * H, nass), mix(rad * .75, H * .72, nass) + dz / 2); else if (this.kopf(h, x, H)) t1.set(0, H * .97 + hg / 2, 0); else t1.set(0, Math.max(.4 * H, hg / 2 + .1 * H), rad * .75 + dz / 2 + .02); if (t && t.kn === 'wurf') { const v = weich(t.u, 0, .3) - 2.2 * weich(t.u, .3, .5); t1.z -= v * .12 * H; t1.y += Math.max(0, v) * .1 * H; } t1.z -= (h.kick || 0) * .08 * H;
      /* wippt mit der Brust mit */ const B = h.hr.kk; if (B && B.chest) { B.chest.getWorldPosition(t2); h.brust0 ??= .62 * H; t1.y += clamp((t2.y - h.node.position.y) - h.brust0, -.12 * H, .12 * H); }
      qr.setFromAxisAngle(HOCH, h.yaw); basis(qw, rF.set(0, 0, 1).applyQuaternion(qr), HOCH); alsWelt(t1, qr).add(h.node.position); const c = cp.copy(g.c).multiply(x.bs).multiplyScalar(m); qt.copy(qw).multiply(g.q); x.node.quaternion.copy(qt); x.node.scale.copy(x.bs).multiplyScalar(m); x.node.position.copy(t1).sub(c.applyQuaternion(qt)); this.fertig(h, x);
    },
    anHand(h, x, r, s, k, H, t) {
      const g = x.gr, b = r[s], lk = s === 'l'; if (b) { b.updateWorldMatrix(true, false); gp.setFromMatrixPosition(b.matrixWorld); } else { gp.set((lk ? 1 : -1) * Math.min(h.half.x * h.size, .34 * H) * .98, .42 * H, Math.min(h.half.z * h.size, .3 * H) * .75); if (k > 0) gp.addScaledVector(P.d, .2 * H * k); alsWelt(gp, qh).add(h.node.position); }
      if (r.kk) { b.matrixWorld.extractBasis(U, V, Z); U.normalize(); V.normalize(); Z.normalize(); if (!lk) U.negate(); } else { U.set(0, 1, 0); V.set(0, 0, 1).applyQuaternion(qh); Z.set(1, 0, 0).applyQuaternion(qh); }
      /* Ruhehaltung: Klingen nach vorn oben, Läufe nach vorn, Schilde nach außen */
      if (g.form === 'schild') { rF.copy(Z).multiplyScalar(.75).addScaledVector(V, .66); rT.copy(U); if (k > 0) { rF.lerp(t1.set(0, 0, 1).applyQuaternion(qh), k).normalize(); } } else if (g.form === 'gewehr' || g.form === 'bogen') { const w = (g.form === 'bogen' ? 4 : 14) * G; rF.copy(V).multiplyScalar(Math.cos(w)).addScaledVector(U, -Math.sin(w)); rT.copy(U).multiplyScalar(Math.cos(w)).addScaledVector(V, Math.sin(w)); }
      else { const w = (g.form === 'haengt' ? 0 : g.form === 'ding' ? 14 : g.art === 'wurf' ? 46 : g.art === 'zauber' || /^speer/.test(g.art) ? 40 : 68) * G; rF.copy(U).multiplyScalar(Math.cos(w)).addScaledVector(V, Math.sin(w)); rT.copy(V).multiplyScalar(Math.cos(w)).addScaledVector(U, -Math.sin(w)); if (g.form === 'haengt') { rF.set(0, 1, 0); rT.copy(V); } }
      basis(qw, rF, rT); if (k > 0 && g.form !== 'schild') { basis(qt, P.F, P.T); /* hängt schon in Weltrichtung, wenn arme() lief */ if (!r.kk) qt.premultiply(qh); qw.slerp(qt, k); } this.setz(h, x, gp, qw); if (t) this.spur(h, x, t);
    },
    /* Ich-Ansicht: im Bild unten rechts */
    sicht(h, x, k, dt, t) {
      const g = x.gr, e = R.player, mv = Math.hypot(e.wvx || 0, e.wvz || 0) > .5 && e.ground; h.wipp = (h.wipp || 0) + dt * (mv ? 10 : 2); const bx = Math.cos(h.wipp / 2) * .008, by = Math.abs(Math.sin(h.wipp / 2)) * .012, breit = Math.min(1, R.view.cam.aspect / 1.2);
      if (x.hand === 'b') gp.set(bx, -.74 + by - (t ? weich(t.u, 0, .3) * -.12 : 0), 1.05 + (t ? weich(t.u, .3, .6) * .5 : 0) - h.kick * .08), basis(qw, VORN, HOCH); else if (g.form === 'gewehr' || g.form === 'bogen') { gp.set((g.form === 'bogen' ? -.34 : -.24) * breit + bx, -.23 + by, (g.form === 'bogen' ? .95 : .52) - h.kick * .08 - (h.zug || 0) * .06); basis(qw, dir(rF, 0, h.kick * 9), HOCH); if (g.form === 'bogen') qw.multiply(qt.setFromAxisAngle(VORN, -.22)); }
      else { gp.set(-.3 * breit + bx, -.36 + by, .62); dir(rF, 14, g.form === 'klinge' ? 58 : 84); dir(rT, 14, g.form === 'klinge' ? -32 : -6); basis(qw, rF, rT); if (h.kick > 0) gp.z += h.kick * .1; }
      if (k > 0 && t && x.hand !== 'b') { t1.set(-.2 * breit, -.22, .16).addScaledVector(P.d, .3).addScaledVector(P.d2, .28); gp.lerp(t1, k); basis(qt, P.F, P.T); qw.slerp(qt, k); }
      alsWelt(gp, qh).add(R.cam.position); qw.premultiply(qh); if (x.hand === 'b') { const m = this.mass(h, x, true) * x.size; qt.copy(qw).multiply(g.q); x.node.quaternion.copy(qt); x.node.scale.copy(x.bs).multiplyScalar(m); x.node.position.copy(gp).sub(cp.copy(g.c).multiply(x.bs).multiplyScalar(m).applyQuaternion(qt)); this.fertig(h, x, true); } else { this.setz(h, x, gp, qw, true); if (t) this.spur(h, x, t); }
    },
    /* Griffpunkt des Modells auf Punkt p legen, q = Richtung von Spitze und Oberseite */
    setz(h, x, p, q, sicht) { const g = x.gr, m = this.mass(h, x, sicht) * x.size; qr.copy(q).multiply(g.q); if (!x.fern) { x.node.quaternion.copy(qr); x.node.scale.copy(x.bs).multiplyScalar(m); x.node.position.copy(p).sub(sk.copy(g.p).multiply(x.bs).multiplyScalar(m).applyQuaternion(qr)); } this.fertig(h, x, sicht); (x.griffW ??= new V3()).copy(p); },
    fertig(h, x, sicht) { if (x.fern) return; x.pos.copy(x.node.position); x.prev.copy(x.pos); x.yaw = h.yaw; x.node.visible = x.vis && !(x.leerT > R.time) && (sicht || h.node.visible); },
    spitze: (x, o) => o.copy(x.gr.mu).applyMatrix4(x.node.matrixWorld),
    spur(h, x, t) { if (t.kn === 'wurf' || t.kn === 'stich' && x.gr.form !== 'klinge') return; if (t.u > .16 && t.u < .8) { x.node.updateMatrixWorld(); this.spitze(x, t1); t2.lerpVectors(x.griffW || x.node.position, t1, .45); (t.band ??= schau.schweif(t.farbe || '#FFFFFF')).punkt(t1, t2); } else if (t.band) t.band.ende(); }
  };
}
