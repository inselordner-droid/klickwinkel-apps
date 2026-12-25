// AR-Ansicht: Die Welt wird als USDZ-Datei gebaut. iPad und iPhone öffnen sie mit Apples eigener AR-Ansicht (AR Quick Look).
// Apple zeigt keine Vertex-Farben an, sobald ein Material gebunden ist. Darum wird jede bunt bemalte Form nach Farben
// aufgeteilt; jede Farbe bekommt ein eigenes Material. Helfer (Zonen, Wände, Wege, Lichter) und Baupläne fehlen in AR.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const Q = 24, C = new THREE.Color(), stdC = new Map(), tintC = new Map(), splitC = new Map(), rangeC = new Map(), flipC = new Map();

export const canQuickLook = () => { const a = document.createElement('a'); return !!(a.relList && a.relList.supports && a.relList.supports('ar')); };

/* Jedes Material in ein MeshStandardMaterial ohne Vertex-Farben umwandeln. Unbeleuchtete Materialien leuchten selbst. */
function std(m) {
  let s = stdC.get(m.uuid); if (s) return s;
  if (m.isMeshStandardMaterial) s = m.clone();
  else {
    s = new THREE.MeshStandardMaterial({ color: m.color ? m.color.clone() : 0xffffff, map: m.map || null, roughness: .85, metalness: 0 });
    if (m.isMeshBasicMaterial) { s.emissive.copy(s.color); s.emissiveMap = m.map || null; }
  }
  Object.assign(s, { vertexColors: false, side: THREE.FrontSide, transparent: m.transparent, opacity: m.opacity, alphaTest: m.alphaTest || 0 });
  stdC.set(m.uuid, s); return s;
}
function tinted(m, key, c) { const k = m.uuid + key; let t = tintC.get(k); if (!t) { t = m.clone(); t.color = m.color.clone().multiply(c); if (m.emissive && m.emissive.getHex()) t.emissive = m.emissive.clone().multiply(c); tintC.set(k, t); } return t; }

/* Dreiecke einer Geometrie als neue Geometrie herausziehen (nicht indiziert). */
function pick(g, tris) {
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) {
    const a = g.attributes[name]; if (!a) continue; const s = a.itemSize, d = new Float32Array(tris.length * 3 * s); let k = 0;
    for (const t of tris) for (let v = t * 3; v < t * 3 + 3; v++) for (let c = 0; c < s; c++) d[k++] = a.array[v * s + c];
    out.setAttribute(name, new THREE.BufferAttribute(d, s));
  }
  if (!out.attributes.normal) out.computeVertexNormals();
  return out;
}
const flat = g => g.index ? g.toNonIndexed() : g;

/* Teile ohne Textur (bild) brauchen keine Bildkoordinaten; gleiche Ecken nur einmal speichern (die Datei wird sonst mehrfach so groß) */
const knapp = (g, bild) => { if (!bild) g.deleteAttribute('uv'); return mergeVertices(g, 1e-4); };
/* Bunte Geometrie nach Farbe der Dreiecke aufteilen: [{ g, key, c }] */
function split(geo, bild) {
  const id = geo.uuid + (bild ? 'b' : ''); let r = splitC.get(id); if (r) return r;
  const g = flat(geo), col = g.attributes.color, n = g.attributes.position.count / 3, groups = new Map();
  for (let t = 0; t < n; t++) {
    let a = 0, b = 0, c = 0; for (let v = t * 3; v < t * 3 + 3; v++) { a += col.getX(v); b += col.getY(v); c += col.getZ(v); }
    C.setRGB(a / 3, b / 3, c / 3); const s = { r: 0, g: 0, b: 0 }; C.getRGB(s, THREE.SRGBColorSpace);
    const key = [s.r, s.g, s.b].map(x => Math.round(Math.min(1, Math.max(0, x)) * Q)).join(',');
    (groups.get(key) || groups.set(key, []).get(key)).push(t);
  }
  r = [...groups].map(([key, tris]) => { const [x, y, z] = key.split(',').map(v => v / Q); return { g: knapp(pick(g, tris), bild), key, c: new THREE.Color().setRGB(x, y, z, THREE.SRGBColorSpace) }; });
  splitC.set(id, r); return r;
}
/* Teilstück einer Geometrie mit mehreren Materialien */
function range(geo, gr, i) {
  const k = geo.uuid + ':' + i; let r = rangeC.get(k); if (r) return r; const g = flat(geo), tris = [];
  for (let t = Math.floor(gr.start / 3); t < Math.floor((gr.start + gr.count) / 3) && t * 3 < g.attributes.position.count; t++) tris.push(t);
  r = pick(g, tris); if (g.attributes.color) { const c = g.attributes.color, s = c.itemSize, d = new Float32Array(tris.length * 9); let q = 0; for (const t of tris) for (let v = t * 3; v < t * 3 + 3; v++) { d[q++] = c.getX(v); d[q++] = c.getY(v); d[q++] = c.getZ(v); } r.setAttribute('color', new THREE.BufferAttribute(d, 3)); void s; }
  rangeC.set(k, r); return r;
}
/* Rückseite für doppelseitige Flächen (USDZ kennt nur Vorderseiten) */
function flip(g) {
  let r = flipC.get(g.uuid); if (r) return r; r = flat(g).clone();
  for (const name of ['position', 'normal', 'uv', 'color']) { const a = r.attributes[name]; if (!a) continue; const s = a.itemSize, d = a.array; for (let v = 0; v < a.count; v += 3) for (let c = 0; c < s; c++) { const t = d[(v + 1) * s + c]; d[(v + 1) * s + c] = d[(v + 2) * s + c]; d[(v + 2) * s + c] = t; } }
  const nr = r.attributes.normal; if (nr) for (let i = 0; i < nr.array.length; i++) nr.array[i] = -nr.array[i];
  flipC.set(g.uuid, r); return r;
}
/* Figuren in ihrer aktuellen Haltung festhalten statt in T-Pose */
function bake(m) {
  const g = m.geometry.clone(), p = g.attributes.position, v = new THREE.Vector3(), d = new Float32Array(p.count * 3);
  if (m.skeleton) m.skeleton.update();
  for (let i = 0; i < p.count; i++) { m.getVertexPosition(i, v); d[i * 3] = v.x; d[i * 3 + 1] = v.y; d[i * 3 + 2] = v.z; }
  g.setAttribute('position', new THREE.BufferAttribute(d, 3)); for (const k of ['skinIndex', 'skinWeight']) g.deleteAttribute(k); g.morphAttributes = {}; g.computeVertexNormals(); return g;
}

function addMesh(out, m) {
  const geo = m.isSkinnedMesh ? bake(m) : m.geometry, mats = Array.isArray(m.material) ? m.material : [m.material];
  const parts = Array.isArray(m.material) && geo.groups.length ? geo.groups.map((gr, i) => [range(geo, gr, i), mats[gr.materialIndex ?? 0]]) : [[geo, mats[0]]];
  for (const [g, mat] of parts) {
    if (!mat || mat.visible === false || (mat.transparent && mat.opacity < .08) || !g.attributes.position) continue;
    const base = std(mat), list = mat.vertexColors && g.attributes.color ? split(g, !!base.map).map(s => [s.g, tinted(base, s.key, s.c)]) : [[g, base]];
    for (const [gg, mm] of list) for (const f of mat.side === THREE.DoubleSide ? [gg, flip(gg)] : [gg]) {
      const x = new THREE.Mesh(f, mm); x.matrixAutoUpdate = false; x.matrix.copy(m.matrixWorld); x.name = (m.name || 'Teil').slice(0, 30); out.add(x);
    }
  }
}
const shown = (m, top) => { for (let o = m; o; o = o.parent) { if (!o.visible) return false; if (o === top) return true; } return true; };

/** Baut die USDZ-Datei. real: 1 m in der Welt = 1 m im Raum, sonst Tischmodell (größte Seite 70 cm). */
export async function worldUSDZ(ed, { real = false, size = .7 } = {}) {
  const { USDZExporter } = await import('three/addons/exporters/USDZExporter.js');
  const root = new THREE.Group(), inner = new THREE.Group(); root.name = 'Welt'; root.add(inner);
  const take = top => { if (!top) return; top.updateMatrixWorld(true); top.traverse(m => { if (m.isMesh && shown(m, top)) addMesh(inner, m); }); };
  take(ed.view.terrain && ed.view.terrain.solid()); { const w = ed.view.water; if (w) { const a = w.userData.area, m = new THREE.Mesh(new THREE.PlaneGeometry(a.w, a.d).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: w.material.color, emissive: w.material.emissive, transparent: true, opacity: w.material.opacity, roughness: .25 })); m.position.set(a.x0 + a.w / 2, w.position.y, a.z0 + a.d / 2); take(m); } }
  for (const n of ed.nodes.values()) { const o = n.o; if (!n.node || n.dead || o.tpl || (/^sys\//.test(o.m) && o.m !== 'sys/text')) continue; take(n.node); }
  if (!inner.children.length) throw new Error('Die Welt ist noch leer.');
  inner.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(inner), sz = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
  const s = real ? 1 : size / Math.max(sz.x, sz.z, .01); inner.scale.setScalar(s); inner.position.set(-c.x * s, -b.min.y * s, -c.z * s); inner.updateMatrix(); root.updateMatrixWorld(true);
  const data = await new USDZExporter().parseAsync(root, { quickLookCompatible: true, maxTextureSize: 1024 });
  for (const M of [tintC, stdC, splitC, rangeC, flipC]) M.clear();
  return { data, meshes: inner.children.length, size: [sz.x * s, sz.y * s, sz.z * s] };
}
