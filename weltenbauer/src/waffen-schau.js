/* Aussehen und Klang der Waffen: Geschosse, Schweif, Druckwelle, Strahl, Eis. Alles aus Code, damit exportierte Spiele keine Zusatzdateien brauchen. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as snd from './sound.js';
const V3 = THREE.Vector3, C = new THREE.Color();
const teil = (g, c) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); C.set(c); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) C.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const zyl = (r0, r1, l, z, n = 7) => new THREE.CylinderGeometry(r1, r0, l, n).rotateX(Math.PI / 2).translate(0, 0, z), box = (x, y, z, px, py, pz) => new THREE.BoxGeometry(x, y, z).translate(px, py, pz);
/* Formen zeigen nach +z, Ursprung = Spitze bei Pfeilen, sonst Mitte */
const FORM = {
  bolzen: () => teil(new THREE.BoxGeometry(.1, .1, .6), '#fff'), kugel: () => teil(new THREE.IcosahedronGeometry(.17, 1), '#fff'), flamme: () => teil(new THREE.IcosahedronGeometry(.2, 1), '#fff'), tropfen: () => teil(new THREE.IcosahedronGeometry(.11, 1).scale(.8, .8, 1.6), '#fff'),
  eis: () => mergeGeometries([teil(new THREE.OctahedronGeometry(.17).scale(.6, .6, 1.9), '#fff'), teil(new THREE.OctahedronGeometry(.1).scale(.7, .7, 1.6).translate(.12, .02, -.12), '#dff6ff')]),
  zauber: () => mergeGeometries([teil(new THREE.IcosahedronGeometry(.15, 1), '#fff'), ...[0, 1, 2].map(i => teil(new THREE.TorusGeometry(.25, .022, 5, 18).rotateX(i * 1.05).rotateY(i * .8), '#e9dcff'))]),
  pfeil: () => mergeGeometries([teil(zyl(.02, .02, .78, -.45, 6), '#B9804A'), teil(zyl(.055, .002, .16, -.06, 4), '#C9CFDA'), ...[0, 1, 2].map(i => teil(box(.012, .11, .2, 0, .055, -.76).rotateZ(i * 2.094), i ? '#F6F1E6' : '#E2654F'))]),
  rakete: () => mergeGeometries([teil(zyl(.11, .11, .5, 0, 10), '#F0F2F6'), teil(zyl(.11, .01, .22, .36, 10), '#E2654F'), ...[0, 1, 2, 3].map(i => teil(box(.02, .16, .18, 0, .15, -.18).rotateZ(i * Math.PI / 2), '#4C8FE0')), teil(zyl(.02, .09, .2, -.34, 8), '#FFC53D')]),
  granate: () => mergeGeometries([teil(new THREE.IcosahedronGeometry(.17, 2), '#3E5A3A'), teil(new THREE.CylinderGeometry(.06, .06, .1, 8).translate(0, .19, 0), '#C9CFDA'), teil(box(.04, .16, .03, .09, .16, 0), '#C9CFDA')])
};
const geos = {}, geo = f => geos[f] ??= FORM[f](), mats = {}, matF = c => mats[c] ??= new THREE.MeshBasicMaterial({ color: c, vertexColors: true });
const glas = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide });

export function makeSchau(R) {
  const pool = {}, frei = [], fx = [], tv = new V3(), alles = new Set(), N = 14;
  const kugel = new THREE.IcosahedronGeometry(1, 2), stab = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true).rotateX(Math.PI / 2), ring = new THREE.RingGeometry(.72, 1, 40).rotateX(-Math.PI / 2), eisG = new THREE.IcosahedronGeometry(1, 0), eisM = new THREE.MeshLambertMaterial({ color: '#BFEFFF', transparent: true, opacity: .5, depthWrite: false, emissive: '#5FC3EA', emissiveIntensity: .35 });
  const kurz = (g, c, o, dauer, f) => { const i = frei.findIndex(x => x.geometry === g), m = i >= 0 ? frei.splice(i, 1)[0] : new THREE.Mesh(g, glas('#fff', 1)); alles.add(m); m.material.color.set(c); m.material.opacity = o; m.quaternion.identity(); R.scene.add(m); fx.push({ m, t: 0, T: dauer, o, f }); return m; };
  const S = {
    /* Geschoss aus dem Vorrat holen und zurückgeben */
    hol(form, farbe) { const P = pool[form] ??= [], m = P.pop() || new THREE.Mesh(geo(form)); m.material = matF(/^(pfeil|rakete|granate)$/.test(form) ? '#ffffff' : farbe); m.userData.form = form; m.scale.setScalar(1); m.visible = true; R.scene.add(m); return m; },
    gib(m) { if (m.parent) m.parent.remove(m); if (m.userData.form) { const P = pool[m.userData.form]; if (P.length < 60) P.push(m); } },
    blitz(p, c, s = .22) { kurz(kugel, c, .95, .07, (m, k) => m.scale.setScalar(s * (.6 + k))).position.copy(p); },
    knall(p, r) { kurz(kugel, '#FFE9B0', .85, .28, (m, k) => m.scale.setScalar(r * (.25 + .75 * Math.sqrt(k)))).position.copy(p); kurz(kugel, '#FF9A3D', .5, .4, (m, k) => m.scale.setScalar(r * (.15 + .7 * Math.sqrt(k)))).position.copy(p); R.burst(p, ['#FF9A3D', '#FFD36B', '#E2543A', '#5B5670'], 34, 4 + r * 1.6, { r: r * .2, s: .26, t: .8 }); R.burst(p, ['#FFFFFF', '#CFC8D8', '#8D88A8'], 12, 3, { r: r * .3, s: .4, t: 1.1, g: -2 }); S.welle(p, r * 1.15, '#FFE9B0'); R.shake = Math.max(R.shake, .3); },
    welle(p, r, c = '#FFFFFF') { const m = kurz(ring, c, .75, .38, (m, k) => m.scale.setScalar(r * (.12 + .88 * Math.sqrt(k)))); m.position.set(p.x, p.y + .08, p.z); },
    strahl(a, b, c) { for (const [r, f, o] of [[.075, c, .55], [.028, '#FFFFFF', 1]]) { const m = kurz(stab, f, o, .2, (m, k) => { m.scale.x = m.scale.y = r * (1 - k * .8); }); m.position.lerpVectors(a, b, .5); m.lookAt(b); m.scale.set(r, r, a.distanceTo(b)); } S.blitz(a, c, .2); S.blitz(b, c, .26); },
    /* Eisblock um eine Figur */
    eis(e) { const m = new THREE.Mesh(eisG, eisM); m.scale.set(Math.max(.4, e.half.x * e.size * 1.35), e.half.y * e.size * 1.25, Math.max(.4, e.half.z * e.size * 1.35)); m.rotation.y = e.yaw; R.scene.add(m); return m; },
    /* Schweif hinter einer Klinge: ein Band aus den letzten Orten von Spitze und Mitte */
    schweif(c) { const g = new THREE.BufferGeometry(), P = new Float32Array(N * 6), I = []; for (let i = 0; i < N - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(I); const m = new THREE.Mesh(g, glas(c, .5)); m.frustumCulled = false; R.scene.add(m); alles.add(m); let n = 0, zu = 0; const b = { m, tot: false,
      punkt(a, z) { if (!n) for (let i = 0; i < N; i++) { a.toArray(P, i * 6); z.toArray(P, i * 6 + 3); } else { P.copyWithin(6, 0, (N - 1) * 6); a.toArray(P, 0); z.toArray(P, 3); } n++; g.attributes.position.needsUpdate = true; }, ende() { zu ||= 1e-6; }, step(dt) { if (!zu) return; zu += dt; m.material.opacity = Math.max(0, .5 * (1 - zu / .16)); if (zu > .16) { b.tot = true; R.scene.remove(m); g.dispose(); m.material.dispose(); alles.delete(m); } } }; S.baender.push(b); return b; },
    baender: [],
    step(dt) { if (fx.length) { for (const f of fx) { f.t += dt; const k = Math.min(1, f.t / f.T); f.f(f.m, k); f.m.material.opacity = f.o * (1 - k * k); if (k >= 1) { f.tot = true; R.scene.remove(f.m); frei.push(f.m); } } for (let i = fx.length - 1; i >= 0; i--) if (fx[i].tot) fx.splice(i, 1); } if (S.baender.length) { for (const b of S.baender) b.step(dt); if (S.baender.some(b => b.tot)) S.baender = S.baender.filter(b => !b.tot); } },
    dispose() { for (const g of [kugel, stab, ring, eisG]) g.dispose(); eisM.dispose(); for (const m of alles) m.material.dispose(); void tv; },
    ton
  };
  return S;
}
/* Klänge: [Wellenform, von Hz, bis Hz, Dauer, Lautstärke] und Rauschen [Filter Hz, Dauer, Lautstärke, bis Hz] */
const TON = {
  pistole: [['square', 720, 160, .12, .14], [3200, .06, .16]], schnell: [['square', 980, 300, .06, .09], [4200, .04, .1]], schrot: [['sawtooth', 190, 50, .2, .22], [1700, .22, .4]], laser: [['sawtooth', 1900, 260, .26, .1], ['sine', 2500, 500, .22, .1]], rakete: [['sawtooth', 120, 60, .5, .12], [900, .55, .35, 300]], granate: [['sine', 320, 180, .12, .16], [900, .1, .12]],
  zauber: [['sine', 520, 1250, .26, .14], ['triangle', 780, 1870, .3, .07]], feuer: [[700, .16, .16, 1300]], eis: [['sine', 1700, 2500, .16, .1], ['triangle', 2600, 1500, .22, .06]], wasser: [[1900, .1, .1, 900]], bogen: [['triangle', 300, 130, .16, .24], [2600, .1, .1]], armbrust: [['square', 170, 80, .1, .16], [2200, .08, .22]],
  schwert: [[2600, .17, .2, 900]], dolch: [[4200, .09, .15, 2000]], axt: [[1100, .28, .26, 350]], hammer: [[700, .34, .26, 200]], speer: [[3300, .13, .18, 1400]], speerwurf: [[1800, .24, .2, 700]], stern: [['triangle', 900, 1300, .22, .08], [2600, .2, .1]], schild: [['triangle', 240, 150, .16, .2]], wurf: [[1100, .18, .16, 500]],
  wumm: [['sine', 95, 32, .4, .5], [420, .32, .4, 120]], klong: [['triangle', 640, 590, .3, .2], ['sine', 1500, 1420, .22, .08]], klirr: [['triangle', 2300, 1700, .16, .08], [5200, .25, .2]], steck: [['triangle', 190, 90, .09, .3], [1400, .05, .2]], nehmen: [['sine', 420, 640, .12, .14]], legen: [['sine', 420, 260, .12, .12]], spann: [['triangle', 130, 210, .3, .05]]
};
let rausch = null; const zuletzt = {};
export function ton(k, laut = 1) {
  if (!snd.Snd.on || !TON[k]) return; const a = snd.ctx(); if (!a || a.state !== 'running') return; const t = a.currentTime; if (zuletzt[k] && t - zuletzt[k] < .045) return; zuletzt[k] = t;
  for (const x of TON[k]) { const g = a.createGain(); if (typeof x[0] === 'string') { const [w, f0, f1, d, v] = x, o = a.createOscillator(); o.type = w; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(v * laut, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + .02); }
    else { const [f0, d, v, f1 = f0] = x; if (!rausch || rausch.sampleRate !== a.sampleRate) { rausch = a.createBuffer(1, a.sampleRate, a.sampleRate); const r = rausch.getChannelData(0); for (let i = 0; i < r.length; i++) r[i] = Math.random() * 2 - 1; } const s = a.createBufferSource(), q = a.createBiquadFilter(); s.buffer = rausch; q.type = 'bandpass'; q.Q.value = .7; q.frequency.setValueAtTime(f0, t); q.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(v * laut, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(q); q.connect(g); g.connect(a.destination); s.start(t, Math.random() * .4); s.stop(t + d + .02); } }
}
