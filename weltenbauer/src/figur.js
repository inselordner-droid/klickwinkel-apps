/* Eigene Figuren: Teile der KayKit-Helden (alle haben dasselbe Skelett) mischen, umfärben und mit selbst gebauten Frisuren ergänzen.
   o.fig = { b Kleidung, l Hose, h Frisur, m Kopfbedeckung, c Umhang 0/1, g Brille 0/1, r rechte Hand, s linke Hand, col { haut, haar, top, deko, hose, schuh, cape, hut } } */
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

export const FIG = 'fig/held', FIG_IDS = ['figuren/knight', 'figuren/barbarian', 'figuren/mage', 'figuren/rogue', 'figuren/rogue_hooded'];
export const OPTS = {
  b: [['rogue', 'Abenteurer'], ['mage', 'Zauberer'], ['barbarian', 'Fell und Leder'], ['knight', 'Rüstung']],
  l: [['rogue', 'Abenteurer'], ['mage', 'Zauberer'], ['barbarian', 'Fell und Leder'], ['knight', 'Rüstung']],
  h: [['kurz', 'Kurz'], ['wild', 'Wild'], ['lang', 'Lang'], ['zopf', 'Pferdeschwanz'], ['zoepfe', 'Zwei Zöpfe'], ['dutt', 'Dutt'], ['locken', 'Locken'], ['iro', 'Irokese'], ['bart', 'Mit Bart'], ['glatze', 'Glatze'], ['kapuze', 'Kapuze']],
  m: [['', 'Nichts'], ['kappe', 'Kappe'], ['krone', 'Krone'], ['Mage_Hat', 'Zauberhut'], ['Knight_Helmet', 'Helm'], ['Barbarian_Hat', 'Fellmütze']],
  r: [['', 'Nichts'], ['1H_Sword', 'Schwert'], ['1H_Axe', 'Axt'], ['2H_Staff', 'Zauberstab'], ['1H_Crossbow', 'Armbrust']],
  s: [['', 'Nichts'], ['Round_Shield', 'Schild']]
};
export const PAL = {
  haut: ['#FBD9C0', '#F7C3A0', '#E3A67C', '#C68A5E', '#9A6440', '#6B432C', '#8FCB6B', '#7FB7E6'],
  haar: ['#2B211E', '#5A3825', '#8E5A33', '#C98A3E', '#F0CF7A', '#B8402A', '#B9B4B8', '#F08BB5', '#4C8FE0', '#2DB49B', '#9B7FCB'],
  stoff: ['#E2654F', '#F08A3C', '#F7C948', '#5FB14B', '#2DB49B', '#4C8FE0', '#9B7FCB', '#F08BB5', '#8A6246', '#FFFFFF', '#9AA0AC', '#3B3650']
};
export const COLS = [['haut', 'Haut', 'haut'], ['haar', 'Haare', 'haar'], ['top', 'Oberteil', 'stoff'], ['deko', 'Verzierung', 'stoff'], ['hose', 'Hose', 'stoff'], ['schuh', 'Schuhe', 'stoff'], ['cape', 'Umhang', 'stoff'], ['hut', 'Kopfbedeckung', 'stoff']];
export const START_FIG = { b: 'rogue', l: 'rogue', h: 'kurz', m: '', c: 0, g: 0, r: '', s: '', col: { haut: '#F7C3A0', haar: '#8E5A33', top: '#2DB49B', deko: '#F7C948', hose: '#4C8FE0', schuh: '#8A6246', cape: '#E2654F', hut: '#E2654F' } };
/* Vorhandene Helden als Ausgangspunkt fürs Umgestalten (leere Farbe = Originalfarbe) */
export const FROM = { knight: { b: 'knight', l: 'knight', h: 'kurz', m: 'Knight_Helmet', c: 1, r: '1H_Sword', s: 'Round_Shield' }, barbarian: { b: 'barbarian', l: 'barbarian', h: 'bart', m: 'Barbarian_Hat', c: 1, r: '1H_Axe' }, mage: { b: 'mage', l: 'mage', h: 'lang', m: 'Mage_Hat', c: 1, r: '2H_Staff' }, rogue: { b: 'rogue', l: 'rogue', h: 'wild', c: 1, r: '1H_Crossbow' }, rogue_hooded: { b: 'rogue', l: 'rogue', h: 'kapuze', c: 1, r: '1H_Crossbow' } };
/* Eingaben aus Dateien prüfen: nur bekannte Werte durchlassen */
export function cleanFig(f) {
  const o = {}, F = f && typeof f === 'object' ? f : {}; for (const k in OPTS) o[k] = OPTS[k].some(x => x[0] === F[k]) ? F[k] : START_FIG[k]; o.c = F.c ? 1 : 0; o.g = F.g ? 1 : 0; o.col = {};
  for (const [k] of COLS) { const v = F.col ? F.col[k] : START_FIG.col[k]; o.col[k] = /^#[0-9a-f]{6}$/i.test(v || '') ? v : ''; } return o;
}
export function randomFig() { const p = a => a[Math.floor(Math.random() * a.length)], f = { c: +(Math.random() < .35), g: +(Math.random() < .25), col: {} }; for (const k in OPTS) f[k] = p(OPTS[k])[0]; if (Math.random() < .5) f.m = ''; f.l = Math.random() < .6 ? f.b : f.l; if (Math.random() < .6) f.r = f.s = ''; for (const [k, , q] of COLS) f.col[k] = p(k === 'haut' ? PAL.haut.slice(0, 6) : PAL[q]); return f; }

/* Farbfelder der Texturen (8 Spalten × 4 Zeilen) und ihre Rolle */
const MODEL = { Knight: 'knight', Barbarian: 'barbarian', Mage: 'mage', Rogue: 'rogue' };
const BODY = { knight: { top: ['0,1', '1,1'], deko: ['3,0', '7,0', '2,1', '7,1', '4,0'] }, barbarian: { top: ['0,1', '1,1'], deko: ['7,0', '7,1', '7,2'] }, mage: { top: ['0,1', '1,1', '7,1'], deko: ['5,0', '2,2'], haut: ['7,2'] }, rogue: { top: ['0,1'], deko: ['1,1'] } };
const LEGS = { knight: { hose: ['3,0', '7,0', '7,1'], schuh: ['6,0'] }, barbarian: { hose: ['3,2'], schuh: ['2,1', '7,1', '6,0'] }, mage: { hose: ['3,2'], schuh: ['7,1'] }, rogue: { hose: ['3,2'], schuh: ['7,1'], haut: ['0,0'] } };
const HEAD = { haut: ['0,0'], haar: ['1,0'] }, HOOD = { haut: ['0,0'], cape: ['1,1', '0,1'] };
const CAPE = { cape: ['0,1', '7,0', '2,1', '1,1'] }, HAT = { Knight_Helmet: { hut: ['3,0', '7,0'] }, Barbarian_Hat: { hut: ['7,0'] }, Mage_Hat: { hut: ['1,1'] } };
const imgs = {}, matC = new Map();
function paint(model, roles, col) {
  const use = Object.entries(roles).filter(([r]) => col[r]), key = model + JSON.stringify(use.map(([r, c]) => [c, col[r]])); if (matC.has(key)) return matC.get(key);
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(imgs[model], 0, 0, S, S);
  for (const [r, cells] of use) { const T = [1, 3, 5].map(i => parseInt(col[r].slice(i, i + 2), 16)); for (const k of cells) { const [cx, cy] = k.split(',').map(Number), X = cx * S / 8, Y = cy * S / 4, d = x.getImageData(X, Y, S / 8, S / 4), a = d.data; let m = 0; for (let i = 0; i < a.length; i += 4) m += a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11; m = m / (a.length / 4) || 1;
    for (let i = 0; i < a.length; i += 4) { const l = (a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11) / m, q = Math.max(.62, Math.min(1.25, .4 + .6 * l)); for (let j = 0; j < 3; j++) a[i + j] = q <= 1 ? T[j] * q : T[j] + (255 - T[j]) * (q - 1); } x.putImageData(d, X, Y); } }
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const mat = new THREE.MeshStandardMaterial({ map: t, roughness: .75, metalness: .05 }); matC.set(key, mat); return mat;
}
const flat = new Map(), plain = c => { if (!flat.has(c)) flat.set(c, new THREE.MeshStandardMaterial({ color: c, roughness: .8 })); return flat.get(c); };

/* ---- selbst gebaute Frisuren und Hüte, Maße am Kopfknochen (Kopfmitte H, Radius R) ---- */
const H = [0, .43, 0], R = .5, ball = (r, x, y, z, sx = 1, sy = 1, sz = 1) => { const g = new THREE.IcosahedronGeometry(r, 2); g.scale(sx, sy, sz); g.translate(x, y, z); return g; };
const cap = (r, th = Math.PI * .5, tilt = -.35) => { const g = new THREE.SphereGeometry(r, 20, 10, 0, Math.PI * 2, 0, th); g.rotateX(tilt); { const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i) / r, y = a.getY(i) / r, z = a.getZ(i) / r, k = r / (Math.abs(x) ** 3 + Math.abs(y) ** 3 + Math.abs(z) ** 3) ** (1 / 3); a.setXYZ(i, x * k, y * k * 1.03, z * k); } g.computeVertexNormals(); } /* Kopf ist eher ein runder Würfel */ g.translate(...H); return g; };
const HAIR = {
  zopf: r => [cap(r), ball(.13, 0, .72, -.5), ball(.17, 0, .5, -.66, .8, 1.5, .8), ball(.11, 0, .22, -.68, .8, 1.5, .8)],
  zoepfe: r => [cap(r), ...[-1, 1].flatMap(s => [ball(.15, s * .55, .5, -.14), ball(.13, s * .64, .27, -.12, .9, 1.4, .9), ball(.09, s * .66, .05, -.1, .9, 1.4, .9)])],
  dutt: r => [cap(r), ball(.22, 0, 1.06, -.2)],
  locken: () => { const o = [cap(R * 1.05)]; for (let i = 0; i < 34; i++) { const a = i * 2.4, y = 1 - i / 34 * 1.05, r = Math.sqrt(Math.max(0, 1 - y * y)), p = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r).applyAxisAngle(new THREE.Vector3(1, 0, 0), -.45).multiplyScalar(R * 1.1); o.push(ball(.15, p.x, p.y + H[1], p.z)); } return o; },
  iro: () => Array.from({ length: 8 }, (_, i) => { const a = -1.0 + i * .37, g = new THREE.ConeGeometry(.12, .36, 6); g.scale(.6, 1, 1.2); g.translate(0, R + .12, 0); g.rotateX(-a - .1); g.translate(...H); return g; }),
  glatze: () => [], kurz: r => [cap(r)], bart: r => [cap(r)]
};
/* Kopfhaut und Augenbrauen: beides steckt sonst im Haar-Teil des Kopfes */
const SKIN = () => { const g = cap(R * .985, Math.PI * .63, -.84), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i); if (y < .42) { const k = Math.max(.6, 1 - (.42 - y) * .75); a.setX(i, a.getX(i) * k); a.setZ(i, a.getZ(i) * k); } } g.computeVertexNormals(); return [g]; }, BROW = () => [-1, 1].map(s => { const b = new THREE.BoxGeometry(.15, .035, .05); b.rotateZ(s * -.12); b.translate(s * .17, .56, .475); return b; });
const HATS = {
  krone: () => { const o = [new THREE.CylinderGeometry(.36, .34, .16, 18, 1, true)]; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, g = new THREE.ConeGeometry(.09, .2, 4); g.translate(Math.sin(a) * .35, .17, Math.cos(a) * .35); o.push(g); } o.forEach(g => g.translate(0, .95, 0)); return o; },
  kappe: () => { const v = new THREE.CylinderGeometry(.34, .34, .05, 20, 1, false, -Math.PI / 2, Math.PI); v.scale(1, 1, 1.05); v.rotateX(.12); v.translate(0, .6, .42); return [cap(R * 1.16, Math.PI * .44, -.12), v, ball(.05, 0, 1.04, -.05)]; }
};
const glasses = () => [-1, 1].flatMap(s => { const t = new THREE.TorusGeometry(.13, .025, 8, 20); t.translate(s * .17, .38, .53); const b = new THREE.BoxGeometry(.02, .025, .42); b.translate(s * .43, .4, .33); return [t, b]; }).concat((() => { const b = new THREE.BoxGeometry(.1, .025, .025); b.translate(0, .4, .54); return b; })());
const geoC = new Map(), geos = (k, f) => { if (!geoC.has(k)) geoC.set(k, f()); return geoC.get(k); };

/* Vorlage mit allen Teilen an einem Skelett; load kommt aus models.js */
export async function buildFigur(load, urlOf) {
  const T = await Promise.all(FIG_IDS.map(load)), root = cloneSkinned(T[0].root), bones = {}, gone = [];
  await Promise.all(T.slice(0, 4).map(async t => { const m = t.id.split('/')[1]; if (imgs[m]) return; const i = new Image(); i.src = urlOf(Object.values(t.it.tex)[0]); await i.decode(); imgs[m] = i; }));
  root.traverse(o => { if (o.isBone) bones[o.name] = o; if (o.isMesh) o.name = o.name.replace(/\.\d+$/, ''); });
  for (const t of T.slice(1)) { const r = cloneSkinned(t.root); r.updateMatrixWorld(true); r.traverse(o => { if (o.isMesh) gone.push([o, t]); }); }
  const have = new Set(); root.traverse(o => { if (o.isMesh) have.add(o.name); }); let host = null; root.traverse(o => { if (o.isSkinnedMesh) host ??= o.parent; });
  for (const [o] of gone) { if (have.has(o.name)) continue; have.add(o.name); if (o.isSkinnedMesh) { const s = new THREE.Skeleton(o.skeleton.bones.map(b => bones[b.name]), o.skeleton.boneInverses.map(m => m.clone())); host.add(o); o.bind(s, o.bindMatrix); } else bones[o.parent.name].add(o); }
  return root;
}
const bald = new WeakMap();
/* Kopf ohne Haare: Dreiecke im Haar-Feld der Textur weglassen; top = nur oben, wo sonst Haare durch den Hut stechen */
function noHair(g, top) { const key = top ? 'top' : 'all', C = bald.get(g) || bald.set(g, {}).get(g); if (!C[key]) { g.computeBoundingBox(); const y0 = g.boundingBox.min.y, lim = top ? y0 + (g.boundingBox.max.y - y0) * .74 : -1e9, n = g.clone(), u = g.attributes.uv, P = g.attributes.position, ix = g.index, o = []; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2); if (!(Math.floor(u.getX(a) * 8) === 1 && Math.floor(u.getY(a) * 4) === 0 && Math.max(P.getY(a), P.getY(b), P.getY(c)) > lim)) o.push(a, b, c); } n.setIndex(o); C[key] = n; } return C[key]; }
/* Geklonte Vorlage nach f anziehen: überflüssige Teile entfernen, Farben setzen, Frisur an den Kopfknochen hängen */
export function dress(root, fig) {
  const f = cleanFig(fig), C = f.col, HM = { kurz: 'Knight_Head', wild: 'Rogue_Head', lang: 'Mage_Head', kapuze: 'Rogue_Head_Hooded' }, own = !HM[f.h] || (f.m && f.h === 'kurz'), hd = own ? (f.h === 'bart' ? 'Barbarian_Head' : 'Knight_Head') : HM[f.h], hood = f.h === 'kapuze', eng = f.m && !HATS[f.m] /* Helm und Mützen sitzen eng: darunter das eigene Haar des Kopfes statt einer Frisur */, kahl = f.h === 'glatze' || f.h === 'iro', out = []; let head = null;
  const cap = f => ({ rogue: 'Rogue', mage: 'Mage', barbarian: 'Barbarian', knight: 'Knight' })[f], B = cap(f.b), L = cap(f.l);
  root.traverse(o => { if (o.isBone && o.name === 'head') head = o; if (!o.isMesh) return; const n = o.name, mod = MODEL[n.split('_')[0]]; let r = null;
    if (n === hd) r = hood ? HOOD : HEAD; else if (n === B + '_Body' || n === B + '_ArmLeft' || n === B + '_ArmRight') r = BODY[f.b]; else if (n === L + '_LegLeft' || n === L + '_LegRight') r = LEGS[f.l]; else if (n === B + '_Cape' && f.c) r = CAPE; else if (n === f.m && !hood) r = HAT[n]; else if (n && (n === f.r || n === f.s)) r = {};
    if (!r) { out.push(o); return; } if (n === hd && own && f.h !== 'bart') o.geometry = noHair(o.geometry, eng && !kahl);
    const src = mod || { '1H_Sword': 'knight', Round_Shield: 'knight', '1H_Axe': 'barbarian', '2H_Staff': 'mage', '1H_Crossbow': 'rogue' }[n]; o.material = paint(src, r, C); });
  for (const o of out) o.removeFromParent();
  const add = (k, fn, c) => { for (const g of geos(k, fn)) { const m = new THREE.Mesh(g, plain(c)); m.castShadow = true; head.add(m); } };
  if (head) { /* unter jeder eigenen Frisur eine Kopfhaut: ohne Haar-Dreiecke ist der Kopf oben offen */ if (own && f.h !== 'bart' && (!eng || kahl)) { if (!eng) add('haut', SKIN, C.haut || '#F7C3A0'); add('braue', BROW, C.haar || '#5A3825'); } if (own) { const k = !f.m ? f.h : f.h === 'iro' ? 'glatze' : f.h === 'dutt' || f.h === 'locken' ? 'kurz' : f.h; add('h' + k + (eng ? '-' : ''), () => eng ? HAIR[k](R).filter(g => { g.computeBoundingBox(); return g.boundingBox.max.y < .75; }) : HAIR[k](R * 1.09), C.haar || (f.h === 'bart' ? '#9B948C' : '#8E5A33')); } if (HATS[f.m] && !hood) add('m' + f.m, HATS[f.m], C.hut || (f.m === 'krone' ? '#F7C948' : '#E2654F')); if (f.g) add('brille', glasses, '#2B2659'); }
  return root;
}
