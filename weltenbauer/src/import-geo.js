// Geometrie-Werkzeuge: Teile herauslösen, nach Material zusammenführen, vereinfachen (meshoptimizer).
import * as THREE from 'three';

export function dreieckeVon(geo) {
  if (!geo || !geo.attributes.position) return 0;
  const n = geo.index ? geo.index.count : geo.attributes.position.count;
  return Math.floor(n / 3);
}

export function zaehleDreiecke(root) {
  let t = 0;
  root.traverse((o) => {
    if (o.isMesh && o.geometry) {
      let n = dreieckeVon(o.geometry);
      if (o.isInstancedMesh) n *= o.count;
      t += n;
    }
  });
  return t;
}

function alsFloat(attr, n) {
  if (!attr) return null;
  const c = attr.count;
  const out = new Float32Array(c * n);
  if (!attr.isInterleavedBufferAttribute && attr.array instanceof Float32Array && attr.itemSize === n && !attr.normalized) {
    out.set(attr.array.subarray(0, c * n));
    return out;
  }
  const get = ['getX', 'getY', 'getZ', 'getW'];
  for (let i = 0; i < c; i++) {
    for (let k = 0; k < n; k++) out[i * n + k] = k < attr.itemSize ? attr[get[k]](i) : (k === 3 ? 1 : 0);
  }
  return out;
}

/** Zerlegt eine Geometrie in Teile je Materialgruppe – kompakt, Weltmatrix eingerechnet. */
export function teileVon(mesh, matrix) {
  const geo = mesh.geometry;
  const pos = geo.attributes.position;
  if (!pos || !pos.count) return [];
  const posAll = alsFloat(pos, 3);
  const norAll = geo.attributes.normal ? alsFloat(geo.attributes.normal, 3) : null;
  const uvAll = geo.attributes.uv ? alsFloat(geo.attributes.uv, 2) : null;
  const colAll = geo.attributes.color ? alsFloat(geo.attributes.color, 3) : null;
  const idxAll = geo.index ? geo.index.array : null;
  const gesamt = idxAll ? idxAll.length : pos.count;
  const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  let gruppen = geo.groups && geo.groups.length && Array.isArray(mesh.material)
    ? geo.groups.map((g) => ({ start: g.start, count: Math.min(g.count, gesamt - g.start), mi: g.materialIndex || 0 }))
    : [{ start: 0, count: gesamt, mi: 0 }];
  const flip = matrix.determinant() < 0;
  const nm = new THREE.Matrix3().getNormalMatrix(matrix);
  const teile = [];
  for (const g of gruppen) {
    const count = g.count - (g.count % 3);
    if (count <= 0) continue;
    const map = new Map();
    const alt = [];
    const idx = new Uint32Array(count);
    for (let i = 0; i < count; i++) {
      const v = idxAll ? idxAll[g.start + i] : g.start + i;
      let n = map.get(v);
      if (n === undefined) { n = alt.length; alt.push(v); map.set(v, n); }
      idx[i] = n;
    }
    if (flip) for (let i = 0; i < count; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
    const nv = alt.length;
    const p = new Float32Array(nv * 3);
    const nor = norAll ? new Float32Array(nv * 3) : null;
    const uv = uvAll ? new Float32Array(nv * 2) : null;
    const col = colAll ? new Float32Array(nv * 3) : null;
    const v3 = new THREE.Vector3();
    for (let i = 0; i < nv; i++) {
      const s = alt[i];
      v3.set(posAll[s * 3], posAll[s * 3 + 1], posAll[s * 3 + 2]).applyMatrix4(matrix);
      p[i * 3] = v3.x; p[i * 3 + 1] = v3.y; p[i * 3 + 2] = v3.z;
      if (nor) {
        v3.set(norAll[s * 3], norAll[s * 3 + 1], norAll[s * 3 + 2]).applyMatrix3(nm).normalize();
        nor[i * 3] = v3.x; nor[i * 3 + 1] = v3.y; nor[i * 3 + 2] = v3.z;
      }
      if (uv) { uv[i * 2] = uvAll[s * 2]; uv[i * 2 + 1] = uvAll[s * 2 + 1]; }
      if (col) { col[i * 3] = colAll[s * 3]; col[i * 3 + 1] = colAll[s * 3 + 1]; col[i * 3 + 2] = colAll[s * 3 + 2]; }
    }
    teile.push({ material: mats[Math.min(g.mi, mats.length - 1)], pos: p, nor, uv, col, idx, nonIndexed: !idxAll });
  }
  return teile;
}

function geometrieAusTeil(t, mitNormalen = true) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(t.pos, 3));
  if (t.nor) g.setAttribute('normal', new THREE.BufferAttribute(t.nor, 3));
  if (t.uv) g.setAttribute('uv', new THREE.BufferAttribute(t.uv, 2));
  if (t.col) g.setAttribute('color', new THREE.BufferAttribute(t.col, 3));
  g.setIndex(new THREE.BufferAttribute(t.idx, 1));
  if (mitNormalen && !t.nor) g.computeVertexNormals();
  return g;
}

/** Fasst Teile mit gleichem Material zu je einer Geometrie zusammen. Gibt [{material, geometry}] zurück. */
export function fuegeNachMaterialZusammen(teile) {
  const eimer = new Map();
  for (const t of teile) {
    if (!eimer.has(t.material)) eimer.set(t.material, []);
    eimer.get(t.material).push(t);
  }
  const ergebnis = [];
  for (const [material, liste] of eimer) {
    let nv = 0, ni = 0, uvAn = false, colAn = false;
    for (const t of liste) { nv += t.pos.length / 3; ni += t.idx.length; uvAn = uvAn || !!t.uv; colAn = colAn || !!t.col; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3);
    const uv = uvAn ? new Float32Array(nv * 2) : null;
    const col = colAn ? new Float32Array(nv * 3).fill(1) : null;
    const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let vo = 0, io = 0;
    for (const t of liste) {
      const n = t.pos.length / 3;
      let nor1 = t.nor;
      if (!nor1) { const g = geometrieAusTeil(t); nor1 = g.attributes.normal.array; g.dispose(); }
      pos.set(t.pos, vo * 3); nor.set(nor1, vo * 3);
      if (uv && t.uv) uv.set(t.uv, vo * 2);
      if (col && t.col) col.set(t.col, vo * 3);
      for (let i = 0; i < t.idx.length; i++) idx[io + i] = t.idx[i] + vo;
      vo += n; io += t.idx.length;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    if (uv) g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    ergebnis.push({ material, geometry: g });
  }
  return ergebnis;
}

/** Verschweißt gleiche Eckpunkte (alle Attribute exakt gleich). */
function verschweisse(t) {
  const nv = t.pos.length / 3;
  const map = new Map();
  const neu = new Uint32Array(nv);
  const behalte = [];
  const q = (x) => Math.round(x * 1e5);
  for (let i = 0; i < nv; i++) {
    let k = q(t.pos[i * 3]) + ',' + q(t.pos[i * 3 + 1]) + ',' + q(t.pos[i * 3 + 2]);
    if (t.nor) k += '|' + q(t.nor[i * 3]) + ',' + q(t.nor[i * 3 + 1]) + ',' + q(t.nor[i * 3 + 2]);
    if (t.uv) k += '|' + q(t.uv[i * 2]) + ',' + q(t.uv[i * 2 + 1]);
    if (t.col) k += '|' + q(t.col[i * 3]) + ',' + q(t.col[i * 3 + 1]) + ',' + q(t.col[i * 3 + 2]);
    let n = map.get(k);
    if (n === undefined) { n = behalte.length; behalte.push(i); map.set(k, n); }
    neu[i] = n;
  }
  const idx = new Uint32Array(t.idx.length);
  for (let i = 0; i < idx.length; i++) idx[i] = neu[t.idx[i]];
  return behaltenAuswahl(t, behalte, idx);
}

function behaltenAuswahl(t, behalte, idx) {
  const n = behalte.length;
  const pos = new Float32Array(n * 3);
  const nor = t.nor ? new Float32Array(n * 3) : null;
  const uv = t.uv ? new Float32Array(n * 2) : null;
  const col = t.col ? new Float32Array(n * 3) : null;
  for (let i = 0; i < n; i++) {
    const s = behalte[i];
    pos[i * 3] = t.pos[s * 3]; pos[i * 3 + 1] = t.pos[s * 3 + 1]; pos[i * 3 + 2] = t.pos[s * 3 + 2];
    if (nor) { nor[i * 3] = t.nor[s * 3]; nor[i * 3 + 1] = t.nor[s * 3 + 1]; nor[i * 3 + 2] = t.nor[s * 3 + 2]; }
    if (uv) { uv[i * 2] = t.uv[s * 2]; uv[i * 2 + 1] = t.uv[s * 2 + 1]; }
    if (col) { col[i * 3] = t.col[s * 3]; col[i * 3 + 1] = t.col[s * 3 + 1]; col[i * 3 + 2] = t.col[s * 3 + 2]; }
  }
  return { ...t, pos, nor, uv, col, idx };
}

function entferneUnbenutzte(t) {
  const nv = t.pos.length / 3;
  const neu = new Int32Array(nv).fill(-1);
  const behalte = [];
  const idx = new Uint32Array(t.idx.length);
  for (let i = 0; i < idx.length; i++) {
    const v = t.idx[i];
    if (neu[v] < 0) { neu[v] = behalte.length; behalte.push(v); }
    idx[i] = neu[v];
  }
  return behaltenAuswahl(t, behalte, idx);
}

let _simp = null;
async function simplifier() {
  if (!_simp) {
    const m = await import('three/addons/libs/meshopt_simplifier.module.js');
    _simp = m.MeshoptSimplifier;
    await _simp.ready;
  }
  return _simp;
}

/**
 * Verringert die Dreiecke eines Teils auf etwa `ziel`. Gibt das neue Teil zurück (oder das alte, wenn es nicht klappt).
 */
export async function vereinfacheTeil(teil, ziel) {
  const tri = teil.idx.length / 3;
  if (ziel >= tri) return teil;
  let S;
  try { S = await simplifier(); } catch (e) { return teil; }
  if (!S || !S.supported) return teil;
  const hatAttr = !!(teil.uv || teil.col);
  let t;
  let idx;
  if (hatAttr) {
    t = verschweisse(teil);
    idx = t.idx;
  } else {
    // nur Positionen: gleiche Positionen zusammenlegen, Normalen danach neu berechnen
    const remap = S.generatePositionRemap(teil.pos, 3);
    idx = new Uint32Array(teil.idx.length);
    for (let i = 0; i < idx.length; i++) idx[i] = remap[teil.idx[i]];
    t = entferneUnbenutzte({ ...teil, nor: null, idx }); // ohne Leichen: sonst reduziert meshopt kaum
    idx = t.idx;
  }
  const zielIdx = Math.max(3, Math.floor(ziel) * 3);
  let ergebnis;
  try {
    ergebnis = S.simplify(idx, t.pos, 3, zielIdx, 0.08, hatAttr ? ['LockBorder'] : []);
  } catch (e) { return teil; }
  let neu = entferneUnbenutzte({ ...t, idx: new Uint32Array(ergebnis[0]) });
  if (!hatAttr) {
    const g = geometrieAusTeil({ ...neu, nor: null }, false);
    const { toCreasedNormals } = await import('three/addons/utils/BufferGeometryUtils.js');
    const gn = toCreasedNormals(g, THREE.MathUtils.degToRad(40));
    const nv = gn.attributes.position.count;
    const idx2 = new Uint32Array(nv);
    for (let i = 0; i < nv; i++) idx2[i] = i;
    neu = { ...neu, pos: gn.attributes.position.array, nor: gn.attributes.normal.array, idx: idx2 };
    g.dispose(); gn.dispose();
  }
  return neu;
}
