/* Räder, denen man das Rollen ansieht: Speichen und Profil für glatte Räder, eigene Räder für Modelle aus einem Guss.
   Läuft einmal beim Laden eines Modells. Gedreht werden die Teile „wheel…“ in leben.js. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const istRad = n => /wheel|^rad/i.test(n) && !/_m(_\d+)?$/.test(n); /* „…_m“ ist nur die Hülle im selben Drehpunkt */
/* nur das oberste Teil eines Rades, sonst dreht sich die Felge doppelt */
export function radTeile(node) { const L = [], geh = x => { for (const c of x.children) if (istRad(c.name)) L.push(c); else geh(c); }; geh(node); return L; }
/* Modelle, bei denen die Räder mit dem Körper verschmolzen sind */
const GUSS = /^(weltall\/rover|dorf\/cart(-high)?)$/, OHNE = /^dorf\//;

const kasten = o => { const b = new THREE.Box3(), c = new THREE.Box3(), I = new THREE.Matrix4(), m = new THREE.Matrix4(); o.updateWorldMatrix(true, true); I.copy(o.matrixWorld).invert(); o.traverse(y => { if (y.isMesh) { y.geometry.computeBoundingBox(); b.union(c.copy(y.geometry.boundingBox).applyMatrix4(m.multiplyMatrices(I, y.matrixWorld))); } }); return b; };

/* zusammenhängende Teile eines Netzes: Liste von { tris, box }, Kasten in Koordinaten des Modells */
function stuecke(g, M) {
  const P = g.attributes.position, I = g.index, N = I ? I.count : P.count, ix = i => I ? I.getX(i) : i, erst = new Map(), par = new Int32Array(P.count), v = new THREE.Vector3(), f = a => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; };
  for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(q => q.toFixed(4)).join(); if (!erst.has(k)) erst.set(k, i); par[i] = erst.get(k); }
  for (let i = 0; i < N; i += 3) { const a = f(ix(i)); par[f(ix(i + 1))] = a; par[f(ix(i + 2))] = f(a); }
  const T = new Map(); for (let i = 0; i < N; i += 3) { const k = f(ix(i)); if (!T.has(k)) T.set(k, { tris: [], box: new THREE.Box3() }); const t = T.get(k); for (let j = 0; j < 3; j++) { t.tris.push(ix(i + j)); t.box.expandByPoint(v.fromBufferAttribute(P, ix(i + j)).applyMatrix4(M)); } } return [...T.values()];
}
function trenne(root) {
  root.updateMatrixWorld(true); const ganz = kasten(root), gr = ganz.getSize(new THREE.Vector3()), s = new THREE.Vector3(), c = new THREE.Vector3(), L = [];
  root.traverse(m => { if (m.isMesh) L.push({ m, t: stuecke(m.geometry, m.matrixWorld) }); }); const R = [];
  /* Reifen: steht auf dem Boden, von der Seite rund, sitzt außen */
  for (const { t } of L) for (const q of t) { q.box.getSize(s); q.box.getCenter(c); if (q.box.min.y - ganz.min.y < gr.y * .04 && Math.abs(s.y - s.z) < Math.max(s.y, s.z) * .2 && s.y < gr.y * .95 && s.z < gr.z * .5 && Math.abs(c.x) > gr.x * .28) { const da = R.find(r => r.c.distanceTo(c) < s.y * .5); if (da) da.b.union(q.box); else R.push({ c: c.clone(), b: q.box.clone(), g: [] }); } }
  if (!R.length) return; for (const r of R) { r.b.getCenter(r.c); r.w = r.b.clone().expandByVector(r.b.getSize(s).multiply(c.set(.35, .02, .02))); r.w.expandByScalar(gr.x * .002); }
  for (const { m, t } of L) {
    const rest = [], je = R.map(() => []); for (const q of t) { const i = R.findIndex(r => r.w.containsBox(q.box)); (i < 0 ? rest : je[i]).push(...q.tris); }
    if (!je.some(l => l.length)) continue; const voll = m.geometry;
    je.forEach((l, i) => { if (l.length) { const g = voll.clone(); g.setIndex(l); const o = new THREE.Mesh(g.toNonIndexed(), m.material); o.matrixAutoUpdate = true; o.applyMatrix4(m.matrixWorld); o.position.sub(R[i].c); R[i].g.push(o); } });
    const g = voll.clone(); g.setIndex(rest); m.geometry = g.toNonIndexed(); if (!rest.length) m.visible = false;
  }
  R.forEach((r, i) => { const n = new THREE.Group(); n.name = 'wheel-' + (i + 1); n.position.copy(r.c); r.g.forEach((o, j) => { o.name = 'reifen' + i + j; n.add(o); }); root.add(n); });
}

const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, metalness: .05 }), F = {};
const farbig = (g, col) => { const c = F[col] ??= new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
function schmuck(b, id) {
  const s = b.getSize(new THREE.Vector3()), m = b.getCenter(new THREE.Vector3()), r = Math.max(s.y, s.z) / 2, G = [], hell = /^(rennbahn|weltall)\//.test(id), sp = hell ? '#30333B' : '#E9EDF2', pr = hell ? '#1F2126' : '#5D636E', paar = s.x > r * 2.6, dreh = (g, a) => g.applyMatrix4(new THREE.Matrix4().makeRotationX(a)).translate(m.x, m.y, m.z);
  /* Speichen auf beiden Seiten, fünf Stück: so sieht man jede Drehung */
  for (const x of [b.min.x, b.max.x]) { const X = x - m.x; for (let i = 0; i < 5; i++) G.push(farbig(dreh(new THREE.BoxGeometry(r * .07, r * .48, r * .13).translate(X, r * .3, 0), i * Math.PI * .4), sp)); G.push(farbig(dreh(new THREE.CylinderGeometry(r * .15, r * .15, r * .11, 8).rotateZ(Math.PI / 2).translate(X, 0, 0), 0), sp)); }
  /* Profil auf der Lauffläche: von hinten sichtbar */
  if (!/^eisenbahn/.test(id)) { const br = paar ? s.y * .42 : s.x * .84, wo = paar ? [b.min.x + br * .6 - m.x, b.max.x - br * .6 - m.x] : [0]; for (const x of wo) for (let i = 0; i < 9; i++) G.push(farbig(dreh(new THREE.BoxGeometry(br, r * .07, r * .15).translate(x, r * .982, 0), i * Math.PI * 2 / 9), pr)); }
  const o = new THREE.Mesh(mergeGeometries(G), mat); o.name = 'profil'; o.receiveShadow = true; return o;
}
export function raeder(root, it) {
  if (!it || it.k !== 'fahrzeuge' || /^(proc|own|grp)\//.test(it.id)) return; if (GUSS.test(it.id)) { trenne(root); root.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); }
  if (!OHNE.test(it.id)) for (const w of radTeile(root)) { const b = kasten(w); if (!b.isEmpty()) w.add(schmuck(b, it.id)); }
}
