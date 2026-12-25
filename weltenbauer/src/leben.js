/* Lebendige Welt: Rauch, Feuer, Wind, Fahnen, Mühlräder, Autoreifen, schaukelnde Boote. Gleich beim Bauen und beim Spielen.
   Je Welt schaltbar über W.env.leben (fehlt oder 1 = an, 0 = aus), je Objekt über o.still = 1. */
import { radTeile } from './raeder.js';
import * as THREE from 'three';
import { Cat } from './models.js';
import { tierVon, Tiere } from './tier-anim.js';
import { NATUR, windify, flagify, windProfile, flagKind } from './natur-anim.js';

export const LEBEN = [
  ['tiere', 'Tiere laufen, schwimmen und fliegen'],
  ['wind', 'Bäume und Pflanzen wiegen sich im Wind'], ['fahnen', 'Fahnen und Banner wehen'], ['wasser', 'Wasser macht Wellen, Brunnen sprudeln'], ['lava', 'Lava fließt und glüht'], ['boote', 'Boote schaukeln auf dem Wasser'],
  ['rauch', 'Schornsteine rauchen'], ['feuer', 'Feuer und Fackeln flackern'], ['drehen', 'Windräder und Mühlen drehen sich'], ['raeder', 'Räder drehen sich beim Fahren']];
const SATZ = { wind: 'wiegt sich im Wind', fahnen: 'weht im Wind', wasser: 'sprudelt', boote: 'schaukelt auf dem Wasser', rauch: 'raucht', feuer: 'flackert', drehen: 'dreht sich', raeder: 'dreht beim Fahren die Räder' };
SATZ.tiere = 'bewegt sich wie ein echtes Tier';
/* Boote und Schiffe, die auf dem Wasser schaukeln */
export const schwimmt = id => /^proc\/(boot|segelboot)$|^boote\/(boat|ship)-|^piraten\/(boat|ship)-|^schiffe2\//.test(id || '') && !/wreck/.test(id);
export const lebt = (W, k) => !(W.env.leben && W.env.leben[k] === 0);

/* Austrittspunkte am Modell: [x, y, z, Größe] in Modell-Metern */
const OHNE = id => id.replace(/_(blue|green|red|yellow)$/, '');
const RAUCH = { 'mittelalter/building_home_a': [0, 1.86, -.74, .3], 'mittelalter/building_home_b': [.24, 2.56, -.88, .3], 'mittelalter/building_blacksmith': [.47, 1.98, -.28, .42], 'stadt2/building-small-d': [1.55, 8, -1.2, .9], 'proc/haus': [1.2, 4.15, -.8, .55], 'proc/lok': [0, 3.2, 1.75, .6], 'proc/traktor': [.25, 2.68, 1.2, .24], 'proc/vulkan': [0, 2.8, 0, 1.1] };
const FEUER = { 'proc/lagerfeuer': [0, .75, 0, .5], 'proc/fackel': [0, 1.5, 0, .24], 'proc/feuer': [0, 1, 0, .6], 'kerker/torch_lit': [0, .74, 0, .2], 'kerker/candle_lit': [0, .74, 0, .06], 'kerker/candle_thin_lit': [0, .74, 0, .05], 'proc/vulkan': [0, 2.8, 0, .6] };
const NASS = { 'stadt2/pavement-fountain': [0, 4.1, 0, 1], 'proc/wasserfall': [0, .5, .2, .8] };
/* Teile, die sich von selbst drehen: Name des Teils, Umdrehungen pro Sekunde, Achse (eigene Modelle bringen ihre Achse mit) */
const DREH = [[/^proc\/windmuehle/, /^fluegel/, .12], [/building_windmill/, /top_fan/, .14, 'z'], [/windturbine/, /_fan/, .2, 'z'], [/building_watermill/, /_wheel/, .09, 'z'], [/building_lumbermill/, /_saw/, 1.1, 'x'], [/^proc\/ventilator/, /^rotor/, 1.6]];
const hier = (name, re) => re.test(name) && !/_m(_\d+)?$/.test(name); /* „…_m“ ist nur die Hülle im selben Drehpunkt */
/* Welche Bewegungen kann dieses Modell? */
export function arten(it, root, teile) {
  const s = new Set(); if (teile) { teile.forEach((t, i) => { for (const a of arten(Cat.by[t.m], root && root.children[i], t.teile)) if (a !== 'boote') s.add(a); }); return s; } if (!it) return s; const id = OHNE(it.id); if (it.k === 'natur' && windProfile(it)) s.add('wind'); if (flagKind(it)) s.add('fahnen'); if (RAUCH[id]) s.add('rauch'); if (FEUER[id]) s.add('feuer'); if (NASS[id]) s.add('wasser');
  if (tierVon(it.id)) s.add('tiere');
  if (DREH.some(d => d[0].test(it.id))) s.add('drehen'); if (schwimmt(it.id)) s.add('boote'); if (it.k === 'fahrzeuge' && !/flugzeug|hubschr/.test(it.id) && root && radTeile(root).length) s.add('raeder'); return s;
}
export const satz = s => [...s].map(k => SATZ[k]).join(', ');

const V = () => new THREE.Vector3(), t1 = V(), t2 = V(), t3 = V(), M4 = new THREE.Matrix4(), C = new THREE.Color(), Z0 = new THREE.Matrix4().makeScale(0, 0, 0), NOQ = new THREE.Quaternion();
const N = 340, WEIT = 150;
export class Leben {
  static NATUR = NATUR;
  constructor(view, W, play) {
    this.view = view; this.W = W; this.play = play; this.time = 0; this.items = new Map(); this.kinder = new Map(); this.mat = new Map(); this.near = []; this.pick = 0; this.P = []; this.n = 0;
    this.tiere = new Tiere(this);
    const g = new THREE.IcosahedronGeometry(1, 1), mk = m => { const x = new THREE.InstancedMesh(g, m, N); x.frustumCulled = false; x.count = 0; x.raycast = () => { }; x.name = 'leben'; view.scene.add(x); return x; };
    this.rauch = mk(new THREE.MeshLambertMaterial({ emissive: '#8f8b98', emissiveIntensity: .55, transparent: true, opacity: .82 })); this.glut = mk(new THREE.MeshBasicMaterial({ transparent: true, opacity: .92 }));
    for (const m of [this.rauch, this.glut]) m.setColorAt(0, C.set('#fff')); this.set();
  }
  set() { NATUR.wind.value = lebt(this.W, 'wind') ? 1 : 0; NATUR.flag.value = lebt(this.W, 'fahnen') ? 1 : 0; NATUR.wave.value = lebt(this.W, 'wasser') ? 1 : 0; this.near = []; this.pick = 0; }
  /* o: Objekt aus der Welt, ent: Spielfigur-Daten beim Spielen (sonst null). Gibt true zurück, wenn der Knoten einzeln bleiben muss (nicht zusammenfassen). */
  add(key, node, it, o, ent) {
    if (Array.isArray(o.teile)) { if (o.still) return false; let own = false; const K = []; node.children.forEach((n, i) => { const t = o.teile[i]; if (!t) return; const k = { teil: t }; K.push(k); if (this.add(k, n, Cat.by[t.m], t, ent)) own = true; const q = this.items.get(k); if (q) q.boot = false; }); this.kinder.set(key, K); return own; }
    if (!it || o.still) return false; const A = arten(it, node); if (!A.size) return false; if (A.has('wind')) { windify(node, it); this.mat.set(key, 'wind'); } if (A.has('fahnen')) { flagify(node, it); this.mat.set(key, 'fahnen'); }
    if (A.has('tiere')) { this.tiere.add(key, node, it, o, ent); return true; }
    const id = OHNE(it.id), q = { node, o, ent, em: [], spin: [], rad: [], boot: A.has('boote'), last: null };
    if (A.has('rauch')) q.em.push({ k: 'rauch', p: RAUCH[id], t: Math.random() }); if (A.has('feuer')) q.em.push({ k: 'feuer', p: FEUER[id], t: 0 }); if (A.has('wasser')) q.em.push({ k: 'wasser', p: NASS[id], t: 0, fall: id === 'proc/wasserfall' });
    if (A.has('drehen')) { const [, re, v, ax] = DREH.find(d => d[0].test(it.id)); node.traverse(x => { if (x !== node && hier(x.name, re)) q.spin.push({ x, ax: x.userData.axis || ax || 'y', v: v * Math.PI * 2 }); }); for (const s of q.spin) s.x.rotation[s.ax] += o.p[0] * .7 + o.p[2] * 1.3; /* gleiche Mühlen nicht im Gleichtakt */ }
    if (A.has('raeder')) { const bahn = /^eisenbahn|^proc\/(lok|wagen)/.test(id); for (const x of radTeile(node)) { const r = radius(x), l = Math.abs(x.position.x) > r * .5 && x.position.z > r && !bahn && !x.rotation.y && !x.rotation.z; if (l) x.rotation.order = 'YXZ'; q.rad.push({ x, r, l }); } }
    if (!q.em.length && !q.spin.length && !q.rad.length && !q.boot) return false; this.items.set(key, q); this.pick = 0; return q.spin.length > 0 || q.boot;
  }
  drop(key) { this.tiere.drop(key); const K = this.kinder.get(key); if (K) { this.kinder.delete(key); K.forEach(k => this.drop(k)); } this.mat.delete(key); if (this.items.delete(key)) this.pick = 0; }
  /* sichtbare Lava: Fläche statt Wasser oder gemalter Boden */
  get lavaDa() { const v = this.view; return !!(v.water && v.uw.lava || v.terrain && v.terrain.glutImBild(v.cam)); }
  /* bewegt sich gerade irgendetwas von selbst? (Beim Bauen wird sonst nicht ständig neu gezeichnet) */
  get wach() { if (this.tiere.size && lebt(this.W, 'tiere')) return true; if (this.lavaDa && lebt(this.W, 'lava')) return true; if (this.view.water && !this.view.uw.lava && lebt(this.W, 'wasser')) return true; if (this.n) return true; const w = lebt(this.W, 'wind'), f = lebt(this.W, 'fahnen'); if (w || f) for (const k of this.mat.values()) if (k === 'wind' ? w : f) return true; for (const q of this.items.values()) { if (q.spin.length && lebt(this.W, 'drehen')) return true; for (const e of q.em) if (lebt(this.W, e.k)) return true; } return false; }
  tick(dt) {
    dt = Math.min(dt, .1); this.time += dt; NATUR.time.value = this.play ? this.time : NATUR.time.value + dt; const W = this.W, T = this.time, on = {}; for (const [k] of LEBEN) on[k] = lebt(W, k); NATUR.wind.value = +on.wind; NATUR.flag.value = +on.fahnen; NATUR.wave.value = +on.wasser; if (on.lava) NATUR.lava.value += dt; const eye = this.view.look || this.view.cam.position, wy = W.env.water;
    this.tiere.tick(dt, on.tiere);
    for (const [key, q] of this.items) {
      const e = q.ent, o = key.o || q.o; if (e && e.dead) continue; if (q.spin.length) { /* ein Block „drehe Propeller“ bestimmt das Tempo; Teile namens „rotor“ dreht dann runtime.spinParts */ const block = e && e.rotorV != null; if (block || on.drehen) for (const s of q.spin) if (!block) s.x.rotation[s.ax] += s.v * dt; else if (!/rotor|prop|heck|blade/i.test(s.x.name)) s.x.rotation[s.ax] += e.rotorV * Math.PI * 2 * dt; }
      if (q.rad.length && e) { const p = e.pos; if (q.last && on.raeder) { const dx = p.x - q.last[0], dz = p.z - q.last[1], d = dx * Math.sin(e.yaw) + dz * Math.cos(e.yaw); if (Math.abs(d) > 1e-4 && Math.abs(d) < 6) for (const r of q.rad) r.x.rotation.x += d / (r.r * q.node.scale.y || 1); if (e.steer != null) for (const r of q.rad) if (r.l) r.x.rotation.y = e.steer * .42; /* Vorderräder lenken mit */ } (q.last ??= [0, 0])[0] = p.x; q.last[1] = p.z; }
      if (q.boot && wy != null && !(e && e.faehrt)) { const y = e ? e.pos.y : o.p[1], h = o.p[0] * .6 + o.p[2] * .4, los = on.boote && Math.abs(y - wy) < 1.4 && !(e && e.kind === 'dyn'); if (los || q.schwankt) { const n = q.node; q.schwankt = los; const k = los ? 1 : 0; n.position.y = y + Math.sin(T * 1.1 + h) * .07 * k; if (e) { n.rotation.x = e.rx + Math.sin(T * .9 + h) * .03 * k; n.rotation.z = e.rz + Math.sin(T * 1.25 + h * 2) * .045 * k; } else { const D = Math.PI / 180; n.rotation.x = o.r[0] * D + Math.sin(T * .9 + h) * .03 * k; n.rotation.z = o.r[2] * D + Math.sin(T * 1.25 + h * 2) * .045 * k; } } }
    }
    /* nur die nächsten Austrittspunkte rauchen lassen; zweimal pro Sekunde neu aussuchen */
    if ((this.pick -= dt) <= 0) { this.pick = .5; const L = []; for (const q of this.items.values()) if (q.em.length && !(q.ent && (q.ent.dead || !q.node.visible && !q.ent.inst))) { q.d = t1.setFromMatrixPosition(q.node.matrixWorld).distanceTo(eye); if (q.d < WEIT + (this.play ? 0 : 150)) L.push(q); } L.sort((a, b) => a.d - b.d); this.near = L.slice(0, this.view.q === 0 ? 14 : 36); }
    for (const q of this.near) for (const e of q.em) {
      if (!on[e.k] || q.ent && (q.ent.dead || q.ent.vis === false)) continue; e.t += dt * (e.k === 'rauch' ? 1.7 : e.k === 'feuer' ? 8 : 26); if (e.t > 3) e.t = 1; while (e.t >= 1) { e.t--; this.neu(q, e); }
    }
    const G = { rauch: 0, glut: 0 }; let w = 0;
    for (let i = 0; i < this.n; i++) { const p = this.P[i]; p.a += dt; if (p.a >= p.T) continue; this.P[i] = this.P[w]; this.P[w++] = p; const u = p.a / p.T, m = p.k === 'rauch' ? 'rauch' : 'glut';
      if (p.k === 'rauch') { p.v.y *= Math.exp(-.25 * dt); p.v.x += .3 * dt; p.v.z += .22 * dt; } else if (p.k === 'wasser') p.v.y -= 9 * dt; p.p.addScaledVector(p.v, dt); const s = p.s * (p.k === 'rauch' ? (.45 + u * 1.15) * Math.min(1, u * 8, (1 - u) * 2.6) : p.k === 'feuer' ? 1 - u : Math.min(1, (1 - u) * 3)), j = G[m]++; M4.compose(p.p, NOQ, t1.setScalar(Math.max(.0001, s))); this[m].setMatrixAt(j, M4);
      this[m].setColorAt(j, p.k === 'rauch' ? C.copy(p.c) : p.k === 'feuer' ? C.setHSL(.13 - u * .11, 1, .62 - u * .1) : C.set(p.c)); }
    this.n = w; for (const m of ['rauch', 'glut']) { const x = this[m]; if (x.count || G[m]) { x.count = G[m]; x.instanceMatrix.needsUpdate = true; x.instanceColor.needsUpdate = true; } }
  }
  neu(q, e) {
    if (this.n >= (this.view.q === 0 ? 140 : N)) return; const [x, y, z, s] = e.p, R = Math.random; t1.set(x, y, z).applyMatrix4(q.node.matrixWorld); const k = s * t2.setFromMatrixScale(q.node.matrixWorld).x, p = this.P[this.n] ??= { p: V(), v: V(), c: null }; this.n++; p.k = e.k; p.a = 0; p.p.copy(t1);
    if (e.k === 'rauch') { p.s = k * (.55 + R() * .35); p.T = 2.6 + R() * 1.6; p.v.set((R() - .5) * .25, .55 + k * .9 + R() * .25, (R() - .5) * .25); p.c = new THREE.Color().setScalar(.62 + R() * .3); }
    else if (e.k === 'feuer') { p.p.x += (R() - .5) * k * .7; p.p.z += (R() - .5) * k * .7; p.s = k * (.16 + R() * .22); p.T = .35 + R() * .5; p.v.set((R() - .5) * k * .8, k * (1.6 + R() * 1.6), (R() - .5) * k * .8); p.c = '#fff'; }
    else { const a = R() * 6.283, r = (e.fall ? .5 : 1) * (.7 + R()) * k; p.s = k * (.05 + R() * .07); p.T = e.fall ? .5 : .85 + R() * .2; p.v.set(Math.cos(a) * r, e.fall ? 1.6 + R() : 1.5 + R() * 1.2, Math.sin(a) * r); if (e.fall) { p.p.x += (R() - .5) * k; } p.c = R() < .5 ? '#EAF7FF' : '#A9DCF7'; }
  }
  halt() { this.n = 0; this.rauch.count = this.glut.count = 0; this.view.dirty = true; }
  dispose() { this.items.clear(); for (const m of [this.rauch, this.glut]) { this.view.scene.remove(m); m.geometry.dispose(); m.material.dispose(); m.dispose(); } }
}
/* Halbmesser eines Rades = halbe Höhe am unverdrehten Modell */
const boxOf = x => { const b = new THREE.Box3(), c = new THREE.Box3(), I = new THREE.Matrix4().copy(x.matrixWorld).invert(), m = new THREE.Matrix4(); x.updateWorldMatrix(true, true); I.copy(x.matrixWorld).invert(); x.traverse(y => { if (y.isMesh) { if (!y.geometry.boundingBox) y.geometry.computeBoundingBox(); b.union(c.copy(y.geometry.boundingBox).applyMatrix4(m.multiplyMatrices(I, y.matrixWorld))); } }); return b.getSize(t3); };
function radius(x) { const s = boxOf(x); return Math.max(.05, Math.max(s.y, s.z) / 2) * (x.scale.y || 1); }
