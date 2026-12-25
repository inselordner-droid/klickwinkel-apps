/* Zusatzteile für „Eigene Figur“: sammelt KayKit-Teile (CC0), die schon in assets/ liegen, in EINER kleinen Datei assets/figuren2/teile.glb.
   Die Texturfarbe wird je Eckpunkt fest eingerechnet (COLOR_0, Werte in sRGB – figur.js rechnet beim Laden um). So braucht es keine Texturen
   und alle Zusatzteile einer Figur passen in ein einziges Mesh. Aufruf: node tools/assets/figuren2.mjs */
import path from 'node:path'; import fs from 'node:fs'; import sharp from 'sharp';
import { NodeIO, Document } from '@gltf-transform/core'; import { ALL_EXTENSIONS, KHRMeshQuantization } from '@gltf-transform/extensions'; import { weld, prune, dedup, getBounds } from '@gltf-transform/functions';
const ROOT = path.join(import.meta.dirname, '../..'), A = p => path.join(ROOT, 'assets', p), io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const W = 'werkstatt/tools.webp', S = 'skelette/skeleton.webp';
/* [Quelle, Textur, [Mesh in der Quelle → Name hier]] ; ohne Liste: alles als ein Teil unter dem Dateinamen */
const L = [
  ...['hammer', 'wrench_a', 'shovel', 'pickaxe', 'lantern', 'magnifying_glass', 'torch', 'saw', 'bucket_metal'].map(n => ['werkstatt/' + n, W]),
  ['figuren/mug_full', 'figuren/barbarian-texture.webp'], ['figuren/spellbook_open', 'figuren/mage-texture.webp'], ['figuren/dagger', 'figuren/rogue-texture.webp'], ['figuren/quiver', 'figuren/rogue-texture.webp'], ['restaurant/pan_a', 'restaurant/restaurant.webp'], ['restaurant/food_burger', 'restaurant/restaurant.webp'],
  ['skelette/skeleton_minion', S, { Skeleton_Minion_ArmLeft: 'sk_arml', Skeleton_Minion_ArmRight: 'sk_armr', Skeleton_Minion_Body: 'sk_body', Skeleton_Minion_Eyes: 'sk_eyes', Skeleton_Minion_Head: 'sk_head', Skeleton_Minion_Jaw: 'sk_jaw', Skeleton_Minion_LegLeft: 'sk_legl', Skeleton_Minion_LegRight: 'sk_legr' }],
  ['skelette/skeleton_mage', S, { Skeleton_Mage_Hat: 'hexenhut' }], ['skelette/skeleton_warrior', S, { Skeleton_Warrior_Helmet: 'hornhelm' }]
];
const px = {}; const bild = async p => px[p] ??= await sharp(A(p)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const out = new Document(); out.createExtension(KHRMeshQuantization).setRequired(true); const buf = out.createBuffer(), sc = out.createScene(), bones = {};
for (const [src, tex, map] of L) {
  const d = await io.read(A(src + '.glb')), T = await bild(tex), parts = {};
  for (const n of d.getRoot().listNodes()) { const m = n.getMesh(); if (!m) continue; const nm = map ? map[n.getName().replace(/\.\d+$/, '')] || map[m.getName().replace(/\.\d+$/, '')] : src.split('/')[1]; if (!nm) continue; const skin = n.getSkin(), M = n.getWorldMatrix(), P = parts[nm] ??= { p: [], n: [], c: [], j: [], w: [], i: [], skin: skin && skin.listJoints().map(j => j.getName().replace(/\./g, '')) };
    /* Hüte hängen am Kopfknochen: nur die Lage zum Knochen zählt */ const L0 = map && !skin ? n.getMatrix() : M;
    for (const pr of m.listPrimitives()) { const g = k => pr.getAttribute(k), p = g('POSITION'), N = g('NORMAL'), U = g('TEXCOORD_0'), J = g('JOINTS_0'), w = g('WEIGHTS_0'), base = P.p.length / 3, e = [], glow = pr.getMaterial() && /glow/i.test(pr.getMaterial().getName());
      for (let i = 0; i < p.getCount(); i++) { p.getElement(i, e); const [x, y, z] = e, m4 = skin ? [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] : L0; P.p.push(m4[0] * x + m4[4] * y + m4[8] * z + m4[12], m4[1] * x + m4[5] * y + m4[9] * z + m4[13], m4[2] * x + m4[6] * y + m4[10] * z + m4[14]);
        N.getElement(i, e); const v = [0, 1, 2].map(r => m4[r] * e[0] + m4[4 + r] * e[1] + m4[8 + r] * e[2]), l = Math.hypot(...v) || 1; P.n.push(...v.map(q => Math.round(q / l * 127)));
        if (glow || !U) P.c.push(255, 246, 178); else { U.getElement(i, e); const X = Math.min(T.info.width - 1, Math.max(0, Math.floor(e[0] * T.info.width))), Y = Math.min(T.info.height - 1, Math.max(0, Math.floor(e[1] * T.info.height))), o = (Y * T.info.width + X) * 3; P.c.push(T.data[o], T.data[o + 1], T.data[o + 2]); }
        if (skin) { J.getElement(i, e); P.j.push(...e); w.getElement(i, e); P.w.push(...e.map(q => Math.round(q * 255))); } }
      const ix = pr.getIndices().getArray(); for (const i of ix) P.i.push(base + i); } }
  for (const [nm, P] of Object.entries(parts)) { const acc = (t, a) => out.createAccessor().setBuffer(buf).setType(t).setArray(a), pad = (a, C) => { const o = new C(a.length / 3 * 4); for (let i = 0; i < a.length / 3; i++) for (let j = 0; j < 3; j++) o[i * 4 + j] = a[i * 3 + j]; return o; }; void pad;
    /* Lage als 16-Bit-Zahlen: Maßstab und Mitte stehen am Knoten */ let mn = [9, 9, 9], mx = [-9, -9, -9]; P.p.forEach((v, i) => { mn[i % 3] = Math.min(mn[i % 3], v); mx[i % 3] = Math.max(mx[i % 3], v); }); const c = mn.map((v, i) => (v + mx[i]) / 2), s = Math.max(...mn.map((v, i) => mx[i] - v)) / 2;
    const pr = out.createPrimitive().setAttribute('POSITION', acc('VEC3', Int16Array.from(P.p, (v, i) => Math.round((v - c[i % 3]) / s * 32767))).setNormalized(true)).setAttribute('NORMAL', acc('VEC3', Int8Array.from(P.n)).setNormalized(true)).setAttribute('COLOR_0', acc('VEC3', Uint8Array.from(P.c)).setNormalized(true)).setIndices(acc('SCALAR', Uint16Array.from(P.i)));
    if (P.skin) { /* Knochen als Zahl; die Namen stehen in extras des Knotens */ pr.setAttribute('_JOINTS', acc('VEC4', Uint8Array.from(P.j))).setAttribute('_WEIGHTS', acc('VEC4', Uint8Array.from(P.w)).setNormalized(true)); }
    const nd = out.createNode(nm).setMesh(out.createMesh(nm).addPrimitive(pr)).setTranslation(c).setScale([s, s, s]); if (P.skin) nd.setExtras({ joints: P.skin }); sc.addChild(nd); console.log(nm, P.p.length / 3, 'Punkte', mn.map(x => x.toFixed(2)).join(), mx.map(x => x.toFixed(2)).join()); }
}
await out.transform(weld(), dedup(), prune({ keepExtras: true, keepAttributes: true })); await io.write(A('figuren2/teile.glb'), out); console.log(Math.round(fs.statSync(A('figuren2/teile.glb')).size / 1024), 'KB');
