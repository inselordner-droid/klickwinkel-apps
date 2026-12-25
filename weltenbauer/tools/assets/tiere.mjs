/* Animierte Tiere: Zwischen-GLBs aus tiere-blender.py nach assets/<paket>/. Aufruf: node tools/assets/tiere.mjs <rohordner> <paket> [name,...]
   Rechnet Maßstab, Drehung (+Z vorne) und Ursprung in einen Hüllknoten ein, legt das erste Bild von idle/walk/swim/fly als Ruhelage ab,
   nimmt Vorwärtsbewegung aus den Schleifen und verkleinert die Clips. Größen kommen aus den Gelenken (Skinning), nicht aus den Knoten. */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { NodeIO, Logger } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, quantize, resample } from '@gltf-transform/functions';
import sharp from 'sharp';
import { ASSETS, WORK } from './packs.mjs';

const M = JSON.parse(fs.readFileSync(new URL('./tiere.json', import.meta.url)));
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const [rawDir, packId, onlyArg] = process.argv.slice(2);
const only = onlyArg ? onlyArg.split(',') : null;
const SCHLEIFE = ['idle', 'walk', 'run', 'swim', 'fly', 'eat'];

const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
function sample(sampler, path2, t) {
  const inp = sampler.getInput().getArray(), out = sampler.getOutput(), n = inp.length, size = out.getElementSize();
  let i = 0; while (i < n - 1 && inp[i + 1] <= t) i++;
  const j = Math.min(i + 1, n - 1), f = j === i || sampler.getInterpolation() === 'STEP' ? 0 : Math.max(0, Math.min(1, (t - inp[i]) / (inp[j] - inp[i])));
  const a = out.getElement(i, new Array(size)), b = out.getElement(j, new Array(size));
  if (path2 === 'rotation' && a.reduce((s, v, k) => s + v * b[k], 0) < 0) for (let k = 0; k < size; k++) b[k] = -b[k];
  const v = a.map((x, k) => x + (b[k] - x) * f);
  if (path2 === 'rotation') { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }
  return v;
}
const SET = { translation: 'setTranslation', rotation: 'setRotation', scale: 'setScale' };
const GET = { translation: 'getTranslation', rotation: 'getRotation', scale: 'getScale' };
function pose(anim, t) { for (const ch of anim.listChannels()) { const p = ch.getTargetPath(); if (SET[p]) ch.getTargetNode()[SET[p]](sample(ch.getSampler(), p, t)); } }
const dauer = (a) => Math.max(...a.listSamplers().map((s) => { const x = s.getInput().getArray(); return x[x.length - 1]; }));
function merken(root) { const m = root.listNodes().map((n) => [n, n.getTranslation(), n.getRotation(), n.getScale()]); return () => { for (const [n, t, r, s] of m) n.setTranslation(t).setRotation(r).setScale(s); }; }
/* Ecken nach Skinning: Kasten und Schwerpunkt */
function ecken(root) {
  const min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9], sum = [0, 0, 0]; let cnt = 0;
  for (const node of root.listNodes()) {
    const mesh = node.getMesh(); if (!mesh) continue;
    const skin = node.getSkin();
    let jm = null;
    if (skin) { const ibm = skin.getInverseBindMatrices(); jm = skin.listJoints().map((j, i) => mul(j.getWorldMatrix(), ibm.getElement(i, new Array(16)))); }
    const W = skin ? null : node.getWorldMatrix();
    for (const pr of mesh.listPrimitives()) {
      const P = pr.getAttribute('POSITION'), J = pr.getAttribute('JOINTS_0'), Wt = pr.getAttribute('WEIGHTS_0');
      const v = [0, 0, 0], j = [0, 0, 0, 0], w = [0, 0, 0, 0];
      for (let i = 0; i < P.getCount(); i++) {
        P.getElement(i, v); const o = [0, 0, 0];
        const add = (m, g) => { for (let k = 0; k < 3; k++) o[k] += g * (m[k] * v[0] + m[4 + k] * v[1] + m[8 + k] * v[2] + m[12 + k]); };
        if (skin) { J.getElement(i, j); Wt.getElement(i, w); const s = w[0] + w[1] + w[2] + w[3] || 1; for (let q = 0; q < 4; q++) if (w[q]) add(jm[j[q]], w[q] / s); } else add(W, 1);
        for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], o[k]); max[k] = Math.max(max[k], o[k]); sum[k] += o[k]; }
        cnt++;
      }
    }
  }
  return { min, max, size: max.map((v, i) => v - min[i]), mid: sum.map((v) => v / cnt) };
}

async function eins(it) {
  const doc = await io.read(path.join(rawDir, packId, it.base + '.glb')); doc.setLogger(new Logger(Logger.Verbosity.WARN));
  const root = doc.getRoot(), scene = root.getDefaultScene() || root.listScenes()[0];
  const log = [];
  // Eigene Farben (Pakete ohne Materialfarben), sRGB → linear
  const lin = (h, i) => { const c = parseInt(h.slice(1 + i * 2, 3 + i * 2), 16) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; };
  for (const mat of root.listMaterials()) { const h = it.farben?.[mat.getName()]; if (h) mat.setBaseColorFactor([lin(h, 0), lin(h, 1), lin(h, 2), 1]); }
  // Texturen lösen (nur Farbtextur)
  const tex = {};
  for (const mat of root.listMaterials()) {
    const t = mat.getBaseColorTexture();
    if (t && t.getImage()) {
      const name = it.base + '_' + mat.getName().replace(/[^A-Za-z0-9]+/g, ''); mat.setName(name);
      const file = `assets/${packId}/atlas-${createHash('sha1').update(t.getImage()).digest('hex').slice(0, 8)}.webp`;
      fs.writeFileSync(path.join(ASSETS, '..', file), await sharp(Buffer.from(t.getImage())).resize(512, 512, { fit: 'inside', kernel: 'nearest' }).webp({ lossless: true }).toBuffer());
      tex[name] = { file };
    }
    mat.setBaseColorTexture(null).setNormalTexture(null).setEmissiveTexture(null).setOcclusionTexture(null).setMetallicRoughnessTexture(null).setEmissiveFactor([0, 0, 0]).setMetallicFactor(0).setRoughnessFactor(.8).setAlphaMode('OPAQUE').setDoubleSided(mat.getDoubleSided());
  }
  for (const t of root.listTextures()) t.dispose();
  for (const m of root.listMeshes()) for (const p of m.listPrimitives()) for (const s of p.listSemantics()) if (/^TEXCOORD/.test(s) && !(s === 'TEXCOORD_0' && tex[p.getMaterial()?.getName()])) p.setAttribute(s, null);
  // Zeiten bei 0 beginnen lassen
  const anims = root.listAnimations();
  for (const a of anims) {
    const t0 = Math.min(...a.listSamplers().map((s) => s.getInput().getArray()[0]));
    const done = new Map();
    for (const s of a.listSamplers()) {
      const inp = s.getInput();
      if (!done.has(inp)) done.set(inp, doc.createAccessor().setType('SCALAR').setArray(Float32Array.from(inp.getArray(), (x) => Math.max(0, x - t0))).setBuffer(root.listBuffers()[0]));
      s.setInput(done.get(inp));
    }
  }
  const names = anims.map((a) => a.getName());
  for (const k of Object.keys(it.clips)) if (!names.includes(k)) throw new Error('Clip fehlt ' + k);
  const erst = anims.find((a) => a.getName() === ['idle', 'swim', 'fly', 'walk'].find((n) => names.includes(n)));
  // Hüllknoten
  const huelle = doc.createNode(it.base);
  for (const n of scene.listChildren()) { scene.removeChild(n); huelle.addChild(n); }
  scene.addChild(huelle);
  const ry = (it.rotY || 0) * Math.PI / 180;
  huelle.setRotation([0, Math.sin(ry / 2), 0, Math.cos(ry / 2)]);
  pose(erst, it.t0 || 0);
  let b = ecken(root);
  const S = it.h ? it.h / b.size[1] : it.len ? it.len / b.size[2] : it.w / b.size[0];
  huelle.setScale([S, S, S]);
  b = ecken(root);
  huelle.setTranslation([-(b.min[0] + b.max[0]) / 2, -b.min[1], -(b.min[2] + b.max[2]) / 2]);
  b = ecken(root);
  // Vorwärtsbewegung aus Schleifen herausrechnen
  const zurueck = merken(root);
  const joints = new Set(root.listSkins().flatMap((s) => s.listJoints()));
  const groesse = Math.max(...b.size);
  for (const a of anims) {
    zurueck();
    const d = dauer(a), pts = [];
    for (let i = 0; i <= 8; i++) { pose(a, d * i / 8); pts.push(ecken(root).mid); }
    const drift = [pts[8][0] - pts[0][0], pts[8][2] - pts[0][2]];
    const weit = Math.max(...pts.map((p) => Math.hypot(p[0] - pts[0][0], p[2] - pts[0][2])));
    zurueck(); pose(a, 0); const b0 = ecken(root);
    const off = Math.hypot(b0.mid[0] - b.mid[0], b0.mid[2] - b.mid[2]);
    if (weit > .15 * groesse || off > .15 * groesse) log.push(`${a.getName()}: weit ${(weit / groesse).toFixed(2)} drift ${(Math.hypot(...drift) / groesse).toFixed(2)} versatz ${(off / groesse).toFixed(2)}`);
    if (SCHLEIFE.includes(a.getName()) && Math.hypot(...drift) > .03 * groesse) log.push(`${a.getName()}: Drift in Schleife ${(Math.hypot(...drift) / groesse).toFixed(2)}`);
  }
  zurueck();
  // Ruhelage = erstes Bild
  pose(erst, it.t0 || 0);
  await doc.transform(resample({ tolerance: 0.0025 }));
  // Gelenke ohne Einfluss (Enden, leere Knochen) brauchen keine Kanäle
  const benutzt = new Set();
  for (const n of root.listNodes()) {
    const sk = n.getSkin(); if (!n.getMesh()) continue;
    if (!sk) { for (let p = n; p; p = p.getParentNode()) benutzt.add(p); continue; }
    const sj = sk.listJoints();
    for (const pr of n.getMesh().listPrimitives()) { const J = pr.getAttribute('JOINTS_0'), W = pr.getAttribute('WEIGHTS_0'), j = [0, 0, 0, 0], w = [0, 0, 0, 0]; for (let i = 0; i < J.getCount(); i++) { J.getElement(i, j); W.getElement(i, w); for (let k = 0; k < 4; k++) if (w[k] > 0) for (let p = sj[j[k]]; p; p = p.getParentNode()) benutzt.add(p); } }
  }
  for (const a of anims) for (const ch of a.listChannels()) if (!benutzt.has(ch.getTargetNode())) { const sm = ch.getSampler(); ch.dispose(); sm.dispose(); }
  // Kanäle, die nur die Ruhelage wiederholen, weg
  for (const a of anims) for (const ch of a.listChannels()) {
    const p = ch.getTargetPath(), node = ch.getTargetNode(); if (!GET[p]) continue;
    const rest = node[GET[p]](), out = ch.getSampler().getOutput(), el = new Array(out.getElementSize());
    let gleich = true;
    const eps = p === 'rotation' ? 4e-4 : p === 'scale' ? 1e-3 : 1e-3 * Math.max(...rest.map(Math.abs), 1e-3);
    for (let i = 0; i < out.getCount() && gleich; i++) { out.getElement(i, el); const s = p === 'rotation' && el.reduce((q, v, k) => q + v * rest[k], 0) < 0 ? -1 : 1; if (el.some((v, k) => Math.abs(v * s - rest[k]) > eps)) gleich = false; }
    if (gleich) { const sm = ch.getSampler(); ch.dispose(); sm.dispose(); }
  }
  for (const a of anims) for (const ch of a.listChannels()) {
    if (ch.getTargetPath() !== 'rotation') continue;
    const acc = ch.getSampler().getOutput(); if (acc.getComponentType() === 5122) continue;
    const f = acc.getArray(), q = new Int16Array(f.length);
    for (let i = 0; i < f.length; i += 4) { const l = Math.hypot(f[i], f[i + 1], f[i + 2], f[i + 3]) || 1; for (let k = 0; k < 4; k++) q[i + k] = Math.round(f[i + k] / l * 32767); }
    acc.setNormalized(true).setArray(q);
  }
  await doc.transform(dedup(), prune({ keepLeaves: true, keepAttributes: true }), quantize({ pattern: /^(NORMAL|TEXCOORD_\d+|COLOR_\d+|WEIGHTS_\d+)$/, quantizeTexcoord: 16, quantizeNormal: 8, quantizeWeight: 8 }));
  const glb = await io.writeBinary(doc);
  fs.writeFileSync(path.join(ASSETS, packId, it.base + '.glb'), glb);
  b = ecken(root);
  let tri = 0; for (const m of root.listMeshes()) for (const p of m.listPrimitives()) tri += (p.getIndices() || p.getAttribute('POSITION')).getCount() / 3;
  if (log.length) console.log(it.base, log.join(' | '));
  return { item: { base: it.base, kind: 'tier', tri: Math.round(tri), s: b.size.map((v) => +v.toFixed(2)), min: b.min.map((v) => +v.toFixed(3)), bytes: glb.length, texNames: Object.keys(tex), anim: Object.keys(it.clips), scale: +S.toFixed(4) }, tex };
}

const pack = M[packId];
fs.mkdirSync(path.join(ASSETS, packId), { recursive: true }); fs.mkdirSync(WORK, { recursive: true });
const repFile = path.join(WORK, packId + '.json');
const alt = only && fs.existsSync(repFile) ? JSON.parse(fs.readFileSync(repFile)) : { pack: packId, items: [], textures: {}, log: [], errors: [] };
for (const it of pack) {
  if (only && !only.includes(it.base)) continue;
  const r = await eins(it);
  alt.items = alt.items.filter((x) => x.base !== it.base).concat(r.item); Object.assign(alt.textures, r.tex);
  console.log(it.base.padEnd(16), r.item.s.join(' x '), (r.item.bytes / 1024 | 0) + ' KB', r.item.tri, 'tri');
}
const order = pack.map((i) => i.base);
alt.items.sort((a, b) => order.indexOf(a.base) - order.indexOf(b.base));
fs.writeFileSync(repFile, JSON.stringify(alt, null, 1));
fs.writeFileSync(path.join(WORK, 'order-' + packId + '.json'), JSON.stringify(alt.items.map((i) => i.base)));
console.log(packId, alt.items.length, 'Tiere', (alt.items.reduce((a, i) => a + i.bytes, 0) / 1e6).toFixed(2), 'MB');
