// Wandelt alle Modelle eines Pakets nach assets/<pack>/<name>.glb.
// Aufruf: node tools/assets/convert.mjs <packId> [--only=a,b]
import fs from 'node:fs';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, dedup, prune, quantize, resample, getBounds, simplify } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import { Logger } from '@gltf-transform/core';
import { PACKS, findSources, ASSETS, WORK } from './packs.mjs';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const QUIET = new Logger(Logger.Verbosity.WARN);
io.setLogger(QUIET);

// ---------- kleine Matrixhilfen (spaltenweise 4x4, wie glTF) ----------
const ident = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function mul(a, b) {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    let s = 0;
    for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
    o[c * 4 + r] = s;
  }
  return o;
}
const trans = (x, y, z) => { const m = ident(); m[12] = x; m[13] = y; m[14] = z; return m; };
const scal = (s) => { const m = ident(); m[0] = m[5] = m[10] = s; return m; };
function det3(m) {
  return m[0] * (m[5] * m[10] - m[9] * m[6]) - m[4] * (m[1] * m[10] - m[9] * m[2]) + m[8] * (m[1] * m[6] - m[5] * m[2]);
}
function normalMat(m) { // Inverse-Transponierte der oberen 3x3
  const a = m[0], b = m[1], c = m[2], d = m[4], e = m[5], f = m[6], g = m[8], h = m[9], i = m[10];
  const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g;
  const D = -(b * i - c * h), E = a * i - c * g, F = -(a * h - b * g);
  const G = b * f - c * e, H = -(a * f - c * d), I = a * e - b * d;
  const det = a * A + b * B + c * C || 1;
  return [A / det, B / det, C / det, D / det, E / det, F / det, G / det, H / det, I / det];
}
function decompose(m) {
  const sx = Math.hypot(m[0], m[1], m[2]), sy = Math.hypot(m[4], m[5], m[6]), sz = Math.hypot(m[8], m[9], m[10]);
  const r = [m[0] / sx, m[1] / sx, m[2] / sx, m[4] / sy, m[5] / sy, m[6] / sy, m[8] / sz, m[9] / sz, m[10] / sz];
  const tr = r[0] + r[4] + r[8];
  let q;
  if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; q = [(r[5] - r[7]) / s, (r[6] - r[2]) / s, (r[1] - r[3]) / s, s / 4]; }
  else if (r[0] > r[4] && r[0] > r[8]) { const s = Math.sqrt(1 + r[0] - r[4] - r[8]) * 2; q = [s / 4, (r[3] + r[1]) / s, (r[6] + r[2]) / s, (r[5] - r[7]) / s]; }
  else if (r[4] > r[8]) { const s = Math.sqrt(1 + r[4] - r[0] - r[8]) * 2; q = [(r[3] + r[1]) / s, s / 4, (r[7] + r[5]) / s, (r[6] - r[2]) / s]; }
  else { const s = Math.sqrt(1 + r[8] - r[0] - r[4]) * 2; q = [(r[6] + r[2]) / s, (r[7] + r[5]) / s, s / 4, (r[1] - r[3]) / s]; }
  return { t: [m[12], m[13], m[14]], q, s: [sx, sy, sz] };
}

// ---------- Geometrie einsammeln ----------
function readPrim(prim) {
  const pos = prim.getAttribute('POSITION');
  if (!pos || prim.getMode() !== 4) return null;
  const n = pos.getCount();
  const P = new Float32Array(n * 3), N = prim.getAttribute('NORMAL') ? new Float32Array(n * 3) : null;
  const UV = prim.getAttribute('TEXCOORD_0') ? new Float32Array(n * 2) : null;
  const C = prim.getAttribute('COLOR_0') ? new Float32Array(n * 4).fill(1) : null;
  const t3 = [0, 0, 0], t2 = [0, 0], t4 = [1, 1, 1, 1];
  for (let i = 0; i < n; i++) {
    pos.getElement(i, t3); P.set(t3, i * 3);
    if (N) { prim.getAttribute('NORMAL').getElement(i, t3); N.set(t3, i * 3); }
    if (UV) { prim.getAttribute('TEXCOORD_0').getElement(i, t2); UV.set(t2, i * 2); }
    if (C) { const a = prim.getAttribute('COLOR_0'); const el = a.getElement(i, a.getElementSize() === 4 ? t4 : t3); C.set(a.getElementSize() === 4 ? t4 : [t3[0], t3[1], t3[2], 1], i * 4); }
  }
  const ind = prim.getIndices();
  let I;
  if (ind) { I = new Uint32Array(ind.getCount()); for (let i = 0; i < I.length; i++) I[i] = ind.getScalar(i); }
  else { I = new Uint32Array(n); for (let i = 0; i < n; i++) I[i] = i; }
  return { P, N, UV, C, I, mat: prim.getMaterial() };
}
function xformPrim(g, m) {
  const P = new Float32Array(g.P.length);
  for (let i = 0; i < g.P.length; i += 3) {
    const x = g.P[i], y = g.P[i + 1], z = g.P[i + 2];
    P[i] = m[0] * x + m[4] * y + m[8] * z + m[12];
    P[i + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
    P[i + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
  }
  let N = null;
  if (g.N) {
    N = new Float32Array(g.N.length);
    const nm = normalMat(m);
    for (let i = 0; i < g.N.length; i += 3) {
      const x = g.N[i], y = g.N[i + 1], z = g.N[i + 2];
      let a = nm[0] * x + nm[3] * y + nm[6] * z, b = nm[1] * x + nm[4] * y + nm[7] * z, c = nm[2] * x + nm[5] * y + nm[8] * z;
      const l = Math.hypot(a, b, c) || 1; N[i] = a / l; N[i + 1] = b / l; N[i + 2] = c / l;
    }
  }
  let I = g.I;
  if (det3(m) < 0) { I = new Uint32Array(g.I); for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } }
  return { ...g, P, N, I };
}
function bboxOf(list, b) {
  for (const g of list) for (let i = 0; i < g.P.length; i += 3) for (let k = 0; k < 3; k++) {
    const v = g.P[i + k]; if (v < b.min[k]) b.min[k] = v; if (v > b.max[k]) b.max[k] = v;
  }
}
function buildMesh(doc, buffer, name, groups) {
  // groups: [{P,N,UV,C,I,mat}] -> je Material (und Attributsatz) eine Primitive
  const byKey = new Map();
  for (const g of groups) {
    const key = (g.mat ? g.mat.getName() + '#' + doc.getRoot().listMaterials().indexOf(g.mat) : '') + `|${!!g.N}${!!g.UV}${!!g.C}`;
    if (!byKey.has(key)) byKey.set(key, []);
    byKey.get(key).push(g);
  }
  const mesh = doc.createMesh(name);
  for (const list of byKey.values()) {
    const first = list[0];
    let nv = 0, ni = 0;
    for (const g of list) { nv += g.P.length / 3; ni += g.I.length; }
    const P = new Float32Array(nv * 3), N = first.N ? new Float32Array(nv * 3) : null, UV = first.UV ? new Float32Array(nv * 2) : null, C = first.C ? new Float32Array(nv * 4) : null;
    const I = new Uint32Array(ni);
    let vo = 0, io2 = 0;
    for (const g of list) {
      P.set(g.P, vo * 3); if (N) N.set(g.N || new Float32Array(g.P.length), vo * 3); if (UV) UV.set(g.UV || new Float32Array(g.P.length / 3 * 2), vo * 2);
      if (C) C.set(g.C || new Float32Array(g.P.length / 3 * 4).fill(1), vo * 4);
      for (let i = 0; i < g.I.length; i++) I[io2 + i] = g.I[i] + vo;
      vo += g.P.length / 3; io2 += g.I.length;
    }
    const prim = doc.createPrimitive().setMode(4);
    const acc = (arr, type) => doc.createAccessor().setType(type).setArray(arr).setBuffer(buffer);
    prim.setAttribute('POSITION', acc(P, 'VEC3'));
    if (N) prim.setAttribute('NORMAL', acc(N, 'VEC3'));
    if (UV) prim.setAttribute('TEXCOORD_0', acc(UV, 'VEC2'));
    if (C) prim.setAttribute('COLOR_0', acc(C, 'VEC4'));
    prim.setIndices(acc(I, 'SCALAR'));
    if (first.mat) prim.setMaterial(first.mat);
    mesh.addPrimitive(prim);
  }
  return mesh;
}

// ---------- Texturen ----------
function collectTextures(doc, texRec, pack) {
  // Material-Name -> Bildbytes; Texturen aus den Materialien lösen
  const map = {};
  for (const mat of doc.getRoot().listMaterials()) {
    const t = mat.getBaseColorTexture();
    if (pack.sauber) {
      if (mat.getEmissiveTexture()) mat.setEmissiveFactor([0, 0, 0]);
      mat.setMetallicFactor(0).setRoughnessFactor(Math.max(.6, mat.getRoughnessFactor()));
      /* Blätter und Gräser: Alphatest, beidseitig. FBX-Farbflächen sind immer deckend; Glas ohne Bild bleibt durchsichtig. */
      if (t && mat.getAlphaMode() !== 'OPAQUE') mat.setAlphaMode('MASK').setAlphaCutoff(.5).setDoubleSided(true);
      else if (!t && mat.getAlphaMode() === 'MASK') mat.setAlphaMode('OPAQUE');
    }
    if (t && t.getImage()) {
      /* gleicher Materialname mit anderem Bild bekommt einen eigenen Namen */
      let nm = mat.getName();
      if (pack.sauber) { for (let n = 2; texRec.has(nm) && !texRec.get(nm).equals(Buffer.from(t.getImage())); n++) nm = mat.getName() + '_' + n; mat.setName(nm); }
      map[nm] = true;
      if (!texRec.has(nm)) texRec.set(nm, Buffer.from(t.getImage()));
    }
    mat.setBaseColorTexture(null).setNormalTexture(null).setEmissiveTexture(null).setOcclusionTexture(null).setMetallicRoughnessTexture(null);
  }
  for (const t of doc.getRoot().listTextures()) t.dispose();
  return map;
}
const texFileName = (nm) => nm.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.webp';

async function writeTextures(pack, texRec, report) {
  for (const [nm, buf] of texRec) {
    const meta = await sharp(buf).metadata();
    const max = pack.texMax || 1024, size = Math.min(max, Math.max(meta.width, meta.height));
    let img = sharp(buf).ensureAlpha();
    if (meta.width > max || meta.height > max) img = img.resize(max, max, { fit: 'inside' });
    const lossless = await img.clone().webp({ lossless: true, effort: 6 }).toBuffer();
    const lossy = await img.clone().webp({ quality: 90, effort: 6 }).toBuffer();
    // Paletten-Atlanten: verlustfrei, wenn nicht viel größer (sonst scharfe Farbkanten verwaschen)
    const pick = lossless.length <= Math.max(lossy.length * 3, 60000) ? lossless : lossy;
    fs.writeFileSync(path.join(ASSETS, pack.id, texFileName(nm)), pick);
    report.textures[nm] = { file: `assets/${pack.id}/${texFileName(nm)}`, bytes: pick.length, lossless: pick === lossless, px: size };
  }
}

// ---------- Konvertierung statischer Modelle ----------
function prepareDoc(doc) {
  const root = doc.getRoot();
  const buffer = root.listBuffers()[0] || doc.createBuffer();
  const scene = root.getDefaultScene() || root.listScenes()[0];
  return { root, buffer, scene };
}
function walk(node, f, depth = 0, parent = null) { f(node, depth, parent); for (const c of node.listChildren()) walk(c, f, depth + 1, node); }

function convertStatic(doc, pack, base) {
  const { root, buffer, scene } = prepareDoc(doc);
  const old = [];
  const statics = [], movTops = [];
  const isMov = (n) => pack.movable && pack.movable.test(n.getName()) && (n.getParentNode() || pack.movableTop);
  const visit = (n, inMov) => {
    old.push(n);
    const mov = inMov || isMov(n);
    if (mov && !inMov) movTops.push(n);
    if (!mov && n.getMesh()) {
      const W = n.getWorldMatrix();
      for (const pr of n.getMesh().listPrimitives()) { const g = readPrim(pr); if (g) statics.push(xformPrim(g, W)); }
    }
    for (const c of n.listChildren()) visit(c, mov);
  };
  for (const n of scene.listChildren()) visit(n, false);

  const bb = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  bboxOf(statics, bb);
  // bewegliche Teile: Struktur als Daten sichern
  const snap = (n, top) => {
    const W = n.getWorldMatrix();
    const gs = n.getMesh() ? n.getMesh().listPrimitives().map(readPrim).filter(Boolean) : [];
    if (gs.length) bboxOf(gs.map((g) => xformPrim(g, W)), bb);
    return { name: n.getName(), W, t: n.getTranslation(), q: n.getRotation(), s: n.getScale(), gs, kids: n.listChildren().map((c) => snap(c, false)), top };
  };
  const movSnap = movTops.map((n) => snap(n, true));
  if (!isFinite(bb.min[0])) throw new Error('keine Geometrie');

  const w = bb.max[0] - bb.min[0];
  let S = pack.scaleFor ? pack.scaleFor(base) : pack.scale;
  if (pack.fit && pack.fit[base]) S = pack.fit[base] / w;
  const cx = (bb.min[0] + bb.max[0]) / 2, cz = (bb.min[2] + bb.max[2]) / 2;
  /* boden: Teile, die mehr als 30 cm unter dem Boden lägen, werden auf den Boden gestellt (sonst wären sie im Editor unsichtbar) */
  const keepY = (pack.keepY === true || (pack.keepY instanceof RegExp && pack.keepY.test(base))) && !(pack.boden && bb.min[1] * S < -.3);
  const center = pack.centerXZ && pack.centerXZ.test(base);
  /* mitte(base) → [x, z] in Metern: Punkt des Originals, der zum Ursprung wird (Baukästen, deren Kacheln neben dem Nullpunkt liegen) */
  const mi = pack.mitte && pack.mitte(base);
  const ox = center ? -cx : mi ? -mi[0] / S : 0, oz = center ? -cz : mi ? -mi[1] / S : 0, oy = keepY ? 0 : -bb.min[1];
  const M = mul(scal(S), trans(ox, oy, oz));

  for (const n of old) n.dispose();
  if (statics.length) {
    const mesh = buildMesh(doc, buffer, base, statics.map((g) => xformPrim(g, M)));
    scene.addChild(doc.createNode(base).setMesh(mesh));
  }
  const emit = (d, parent) => {
    const out = doc.createNode(d.name);
    if (d.top) { const dc = decompose(mul(M, d.W)); out.setTranslation(dc.t).setRotation(dc.q); }
    else out.setTranslation([d.t[0] * S, d.t[1] * S, d.t[2] * S]).setRotation(d.q);
    if (d.gs.length) {
      const m = mul(scal(S), [d.s[0], 0, 0, 0, 0, d.s[1], 0, 0, 0, 0, d.s[2], 0, 0, 0, 0, 1]);
      const mesh = buildMesh(doc, buffer, d.name, d.gs.map((g) => xformPrim(g, m)));
      out.addChild(doc.createNode(d.name + '_m').setMesh(mesh));
    }
    parent.addChild(out);
    d.kids.forEach((k) => emit(k, out));
  };
  movSnap.forEach((d) => emit(d, scene));
  return { S, ox, oy, oz, movable: movSnap.length };
}

// ---------- Figuren mit Skelett ----------
const KEEP_ATTACH = {
  knight: ['Knight_Helmet', 'Knight_Cape', '1H_Sword', 'Round_Shield'],
  barbarian: ['Barbarian_Hat', 'Barbarian_Cape', '1H_Axe'],
  mage: ['Mage_Hat', 'Mage_Cape', '2H_Staff'],
  rogue: ['Rogue_Cape', '1H_Crossbow'],
  rogue_hooded: ['Rogue_Cape', '1H_Crossbow'],
};
function convertRig(doc, pack, base, log) {
  const { root, scene } = prepareDoc(doc);
  const removed = [], kept = [];
  const list = KEEP_ATTACH[base];
  for (const n of root.listNodes()) {
    if (n.getMesh() && !n.getSkin()) {
      if (list && !list.includes(n.getName())) { removed.push(n.getName()); n.dispose(); } else kept.push(n.getName());
    }
  }
  for (const a of root.listAnimations()) { for (const c of a.listChannels()) c.dispose(); for (const s of a.listSamplers()) s.dispose(); a.dispose(); }
  const rig = scene.listChildren().find((n) => n.getName() === 'Rig') || scene.listChildren()[0];
  rig.setScale([pack.scale, pack.scale, pack.scale]);
  log.push(`${base}: behalten ${kept.join(',')} | entfernt ${removed.length}`);
  return { S: pack.scale };
}

async function buildAnimFile(pack, srcFile, outFile) {
  const doc = await io.read(srcFile); doc.setLogger(QUIET);
  const root = doc.getRoot();
  const MAP = {
    idle: 'Idle', walk: 'Walking_A', run: 'Running_A', jump: 'Jump_Start', fall: 'Jump_Idle', land: 'Jump_Land',
    attack: '1H_Melee_Attack_Chop', shoot: '1H_Ranged_Shoot', hit: 'Hit_A', die: 'Death_A', cheer: 'Cheer',
    sit: 'Sit_Chair_Idle', interact: 'Interact',
  };
  // Gelenke, die Gewichte haben (plus Vorfahren und Waffen-/Hut-Anker): nur deren Kanäle werden gebraucht
  const used = new Set();
  const sk = root.listSkins()[0];
  const sj = sk.listJoints();
  for (const n of root.listNodes()) {
    if (!n.getSkin() || !n.getMesh()) continue;
    for (const pr of n.getMesh().listPrimitives()) {
      const J = pr.getAttribute('JOINTS_0'), W = pr.getAttribute('WEIGHTS_0');
      const tj = [0, 0, 0, 0], tw = [0, 0, 0, 0];
      for (let i = 0; i < J.getCount(); i++) { J.getElement(i, tj); W.getElement(i, tw); for (let k = 0; k < 4; k++) if (tw[k] > 0) used.add(sj[tj[k]]); }
    }
  }
  for (const j of [...used]) { let p = j; while (p) { used.add(p); p = p.getParentNode(); } }
  for (const j of sj) if (/handslot|^head$/.test(j.getName())) { let p = j; while (p) { used.add(p); p = p.getParentNode(); } }
  for (const n of root.listNodes()) { if (n.getMesh() || n.getSkin()) { n.setMesh(null).setSkin(null); } }
  // leere Mesh-Knoten (Körperteile) entfernen: Knoten ohne Kinder, die kein Gelenk sind
  const joints = new Set(root.listSkins().flatMap((s) => s.listJoints()));
  for (const s of root.listSkins()) s.dispose();
  const byName = new Map(root.listAnimations().map((a) => [a.getName(), a]));
  const wanted = new Set(Object.values(MAP));
  for (const [nm, a] of byName) if (!wanted.has(nm)) { for (const c of a.listChannels()) c.dispose(); for (const s of a.listSamplers()) s.dispose(); a.dispose(); }
  for (const [newName, src] of Object.entries(MAP)) {
    const a = byName.get(src);
    if (!a) throw new Error('Clip fehlt: ' + src);
    a.setName(newName);
    for (const ch of a.listChannels()) {
      const node = ch.getTargetNode(), path2 = ch.getTargetPath(), out = ch.getSampler().getOutput();
      let drop = path2 === 'scale';
      if (path2 === 'translation' && node.getName() !== 'root' && node.getName() !== 'hips' && used.has(node)) {
        const rest = node.getTranslation(), arr = out.getArray();
        drop = true;
        for (let i = 0; i < arr.length; i += 3) if (Math.abs(arr[i] - rest[0]) > 1e-4 || Math.abs(arr[i + 1] - rest[1]) > 1e-4 || Math.abs(arr[i + 2] - rest[2]) > 1e-4) { drop = false; break; }
      }
      if (!used.has(node) && node.getName() !== 'root') drop = true;
      if (drop) { const sm = ch.getSampler(); ch.dispose(); sm.dispose(); }
    }
  }
  // Mesh-Knoten ohne Gelenk und ohne Kinder entsorgen
  for (const n of root.listNodes()) if (!joints.has(n) && n.listChildren().length === 0 && !n.listParents().some((p) => p.propertyType === 'Node' && joints.has(p))) n.dispose();
  await doc.transform(resample({ tolerance: 0.0003 }));
  // Rotationen als normalisierte int16
  for (const a of root.listAnimations()) {
    for (const ch of a.listChannels()) {
      if (ch.getTargetPath() !== 'rotation') continue;
      const acc = ch.getSampler().getOutput();
      if (acc.getComponentType() === 5122) continue;
      const f = acc.getArray(), q = new Int16Array(f.length);
      for (let i = 0; i < f.length; i += 4) {
        const l = Math.hypot(f[i], f[i + 1], f[i + 2], f[i + 3]) || 1;
        for (let k = 0; k < 4; k++) q[i + k] = Math.round((f[i + k] / l) * 32767);
      }
      acc.setNormalized(true).setArray(q);
    }
  }
  await doc.transform(prune({ keepLeaves: true }), dedup());
  const glb = await io.writeBinary(doc);
  fs.writeFileSync(outFile, glb);
  return { bytes: glb.length, clips: Object.keys(MAP) };
}

// ---------- animierte Knoten-Modelle (Kenney-Figur) ----------
function convertAnimated(doc, pack, base) {
  const { root, scene } = prepareDoc(doc);
  const S = pack.scaleFor ? pack.scaleFor(base) : pack.scale;
  for (const n of root.listNodes()) { const t = n.getTranslation(); n.setTranslation([t[0] * S, t[1] * S, t[2] * S]); }
  const done = new Set();
  for (const m of root.listMeshes()) for (const p of m.listPrimitives()) {
    const a = p.getAttribute('POSITION');
    if (done.has(a)) continue; done.add(a);
    const arr = a.getArray(); const out = new Float32Array(arr.length);
    for (let i = 0; i < arr.length; i++) out[i] = arr[i] * S;
    a.setArray(out);
  }
  for (const an of root.listAnimations()) for (const ch of an.listChannels()) {
    if (ch.getTargetPath() !== 'translation') continue;
    const o = ch.getSampler().getOutput(); const arr = o.getArray(); const out = new Float32Array(arr.length);
    for (let i = 0; i < arr.length; i++) out[i] = arr[i] * S;
    o.setArray(out);
  }
  return { S, anim: root.listAnimations().map((a) => a.getName()) };
}

// ---------- Hauptablauf ----------
async function main() {
  const packId = process.argv[2];
  const pack = PACKS.find((p) => p.id === packId);
  if (!pack) throw new Error('unbekanntes Paket ' + packId);
  if (pack.kind === 'tier') throw new Error(packId + ': Tiere laufen über tiere-blender.py und tiere.mjs');
  const only = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
  const outDir = path.join(ASSETS, pack.id);
  fs.mkdirSync(outDir, { recursive: true }); fs.mkdirSync(WORK, { recursive: true });
  const srcs = findSources(pack).filter((s) => !only.length || only.includes(s.base));
  const texRec = new Map();
  const report = { pack: pack.id, items: [], textures: {}, log: [], errors: [] };
  for (const s of srcs) {
    try {
      const doc = await io.read(s.file); doc.setLogger(QUIET);
      const texMap = collectTextures(doc, texRec, pack);
      if (pack.ohneFarbe) for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) for (const a of p.listSemantics()) if (/^COLOR/.test(a)) p.setAttribute(a, null);
      /* zweite UV-Lage braucht die App nicht */
      if (pack.sauber) for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) for (const a of p.listSemantics()) if (/^TEXCOORD_[1-9]/.test(a) || (a === 'TEXCOORD_0' && p.getMaterial() && !texMap[p.getMaterial().getName()])) p.setAttribute(a, null);
      let info, kind = 'static';
      if (pack.rigChars && pack.rigChars.test(s.base)) { kind = 'rig'; info = convertRig(doc, pack, s.base, report.log); }
      else if (pack.animated && pack.animated.test(s.base)) { kind = 'animated'; info = convertAnimated(doc, pack, s.base); }
      else info = convertStatic(doc, pack, s.base);
      const steps = [];
      if (kind === 'static') steps.push(weld({ tolerance: 0.00001, toleranceNormal: 0.05 }));
      steps.push(dedup({ keepUniqueNames: !!pack.sauber }), prune({ keepAttributes: true, keepLeaves: kind !== 'static' }));
      if (kind === 'static') steps.push(quantize({ quantizeTexcoord: 16, quantizePosition: 14, quantizeNormal: 8 }));
      else steps.push(quantize({ pattern: /^(NORMAL|TEXCOORD_\d+|COLOR_\d+|WEIGHTS_\d+)$/, quantizeTexcoord: 16, quantizeNormal: 8, quantizeWeight: 8 }));
      await doc.transform(...steps);
      if (pack.maxTri) {
        const zahl = () => doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).reduce((a, p) => a + (p.getIndices() || p.getAttribute('POSITION')).getCount() / 3, 0), n = zahl();
        if (n > pack.maxTri) { await MeshoptSimplifier.ready; await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: pack.maxTri / n, error: .004 }), prune({ keepAttributes: true }), quantize({ quantizeTexcoord: 16, quantizePosition: 14, quantizeNormal: 8 })); report.log.push(`${s.base}: ${Math.round(n)} → ${Math.round(zahl())} Dreiecke`); }
      }
      const root = doc.getRoot();
      if (root.listTextures().length) throw new Error('Textur übrig');
      const scene = root.getDefaultScene() || root.listScenes()[0];
      let tri = 0;
      for (const m of root.listMeshes()) for (const p of m.listPrimitives()) tri += p.getIndices() ? p.getIndices().getCount() / 3 : p.getAttribute('POSITION').getCount() / 3;
      const b = getBounds(scene);
      const sz = b.max.map((v, i) => +(v - b.min[i]).toFixed(3));
      const usedMats = new Set(root.listMaterials().map((m) => m.getName()));
      const tex = {};
      for (const nm of Object.keys(texMap)) if (usedMats.has(nm)) tex[nm] = true;
      const outFile = path.join(outDir, s.base + '.glb');
      const glb = await io.writeBinary(doc);
      fs.writeFileSync(outFile, glb);
      report.items.push({ base: s.base, kind, tri: Math.round(tri), s: sz.map((v) => +v.toFixed(2)), min: b.min.map((v) => +v.toFixed(3)), bytes: glb.length, texNames: Object.keys(tex), anim: info.anim, scale: +info.S.toFixed(4), dir: s.dir, parts: (info.movable || 0) });
    } catch (e) {
      report.errors.push(s.base + ': ' + e.message);
      console.error(pack.id, s.base, e.stack);
    }
  }
  await writeTextures(pack, texRec, report);
  if (pack.id === 'figuren' && !only.length) {
    const src = srcs.find((s) => s.base === 'knight');
    report.anim = await buildAnimFile(pack, src.file, path.join(outDir, 'anim-held.glb'));
  }
  fs.writeFileSync(path.join(WORK, pack.id + '.json'), JSON.stringify(report, null, 1));
  fs.writeFileSync(path.join(WORK, 'order-' + pack.id + '.json'), JSON.stringify(report.items.map((i) => i.base)));
  const total = report.items.reduce((a, i) => a + i.bytes, 0);
  console.log(`${pack.id}: ${report.items.length} Modelle, ${(total / 1024).toFixed(0)} KB, Fehler ${report.errors.length}`);
}
main().catch((e) => { console.error(e); process.exit(1); });
