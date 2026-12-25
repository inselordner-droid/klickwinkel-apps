/* Eigene Figuren: Teile der KayKit-Helden (alle haben dasselbe Skelett) mischen, umfärben und mit selbst gebauten Frisuren ergänzen.
   o.fig = { b Kleidung, l Hose, h Frisur, m Kopfbedeckung, c Umhang 0/1, g Brille 0/1, r rechte Hand, s linke Hand, dazu wenn belegt k Kopfform, x Gesicht, bt Bart, o Ohren, n Hals, u Rücken, col { haut, haar, top, deko, hose, schuh, cape, hut } } */
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HAAR, HUT, BRILLE, GES, BART, OHR, KOPF, KLEID, BEIN, HALS, RUECK, HAND } from './figur-teile.js';

export const FIG = 'fig/held', FIG_IDS = ['figuren/knight', 'figuren/barbarian', 'figuren/mage', 'figuren/rogue', 'figuren/rogue_hooded'];
/* Zusatzteile (KayKit, CC0), gebaut von tools/assets/figuren2.mjs; Eintrag wie im Katalog, damit export.js sie ins fertige Spiel packt */
export const FIG_TEILE = { id: 'fig/teile', n: 'Teile für eigene Figuren', k: 'system', f: 'assets/figuren2/teile.glb' };
const L = T => Object.entries(T).map(([k, v]) => [k, v.n]);
/* Auswahl je Feld. Neu dazu: k Kopfform, x Gesicht, bt Bart, o Ohren, n Hals, u Rücken; g kennt neben 0/1 auch Namen aus BRILLE */
export const OPTS = {
  b: [['rogue', 'Abenteurer'], ['mage', 'Zauberer'], ['barbarian', 'Fell und Leder'], ['knight', 'Rüstung'], ...L(KLEID)],
  l: [['rogue', 'Abenteurer'], ['mage', 'Zauberer'], ['barbarian', 'Fell und Leder'], ['knight', 'Rüstung'], ...L(BEIN)],
  h: [['kurz', 'Kurz'], ['wild', 'Wild'], ['lang', 'Lang'], ['zopf', 'Pferdeschwanz'], ['zoepfe', 'Zwei Zöpfe'], ['dutt', 'Dutt'], ['locken', 'Locken'], ['iro', 'Irokese'], ['bart', 'Mit Bart'], ['glatze', 'Glatze'], ['kapuze', 'Kapuze'], ...L(HAAR)],
  m: [['', 'Nichts'], ['kappe', 'Kappe'], ['krone', 'Krone'], ['Mage_Hat', 'Zauberhut'], ['Knight_Helmet', 'Helm'], ['Barbarian_Hat', 'Fellmütze'], ...L(HUT)],
  r: [['', 'Nichts'], ['1H_Sword', 'Schwert'], ['1H_Axe', 'Axt'], ['2H_Staff', 'Zauberstab'], ['1H_Crossbow', 'Armbrust'], ...L(HAND)],
  s: [['', 'Nichts'], ['Round_Shield', 'Schild'], ...L(HAND)],
  k: [['', 'Mensch'], ...L(KOPF)], g: [[0, 'Keine'], [1, 'Brille'], ...L(BRILLE)], x: [['', 'Nichts'], ...L(GES)], bt: [['', 'Kein Bart'], ...L(BART)], o: [['', 'Nichts'], ...L(OHR)], n: [['', 'Nichts'], ...L(HALS)], u: [['', 'Nichts'], ...L(RUECK)], c: [[0, 'Ohne'], [1, 'Umhang']]
};
const NEU = ['k', 'x', 'bt', 'o', 'n', 'u'];
/* 12 natürliche Hauttöne, danach Fantasiefarben (nur für Alien, Zombie und Co. gewürfelt) */
export const NATUR = ['#FBD9C0', '#F7C3A0', '#EDB48C', '#E3A67C', '#D3966A', '#C68A5E', '#B0774D', '#9A6440', '#825236', '#6B432C', '#563524', '#43291D'], FANTASIE = ['#8FCB6B', '#A9C08A', '#7FB7E6', '#B79AE0', '#C9CDD6', '#A9B4C4'];
export const PAL = {
  haut: [...NATUR, ...FANTASIE],
  haar: ['#2B211E', '#5A3825', '#8E5A33', '#C98A3E', '#F0CF7A', '#B8402A', '#B9B4B8', '#F1EEE8', '#F08BB5', '#4C8FE0', '#2DB49B', '#9B7FCB'],
  stoff: ['#E2654F', '#F08A3C', '#F7C948', '#5FB14B', '#2DB49B', '#4C8FE0', '#9B7FCB', '#F08BB5', '#8A6246', '#FFFFFF', '#9AA0AC', '#3B3650']
};
export const COLS = [['haut', 'Haut', 'haut'], ['haar', 'Haare', 'haar'], ['top', 'Oberteil', 'stoff'], ['deko', 'Verzierung', 'stoff'], ['hose', 'Hose', 'stoff'], ['schuh', 'Schuhe', 'stoff'], ['cape', 'Umhang und Extras', 'stoff'], ['hut', 'Kopfbedeckung', 'stoff']];
export const START_FIG = { b: 'rogue', l: 'rogue', h: 'kurz', m: '', c: 0, g: 0, r: '', s: '', col: { haut: '#F7C3A0', haar: '#8E5A33', top: '#2DB49B', deko: '#F7C948', hose: '#4C8FE0', schuh: '#8A6246', cape: '#E2654F', hut: '#E2654F' } };
/* Vorhandene Helden als Ausgangspunkt fürs Umgestalten (leere Farbe = Originalfarbe) */
export const FROM = { knight: { b: 'knight', l: 'knight', h: 'kurz', m: 'Knight_Helmet', c: 1, r: '1H_Sword', s: 'Round_Shield' }, barbarian: { b: 'barbarian', l: 'barbarian', h: 'bart', m: 'Barbarian_Hat', c: 1, r: '1H_Axe' }, mage: { b: 'mage', l: 'mage', h: 'lang', m: 'Mage_Hat', c: 1, r: '2H_Staff' }, rogue: { b: 'rogue', l: 'rogue', h: 'wild', c: 1, r: '1H_Crossbow' }, rogue_hooded: { b: 'rogue', l: 'rogue', h: 'kapuze', c: 1, r: '1H_Crossbow' } };
/* Eingaben aus Dateien prüfen: nur bekannte Werte durchlassen */
export function cleanFig(f) {
  const o = {}, F = f && typeof f === 'object' ? f : {}; for (const k of ['b', 'l', 'h', 'm', 'r', 's']) o[k] = OPTS[k].some(x => x[0] === F[k]) ? F[k] : START_FIG[k]; o.c = F.c ? 1 : 0; o.g = typeof F.g === 'string' && Object.hasOwn(BRILLE, F.g) ? F.g : F.g ? 1 : 0; o.col = {};
  /* neue Felder nur, wenn belegt: alte Figuren bleiben beim Speichern unverändert */ for (const k of NEU) if (F[k] && OPTS[k].some(x => x[0] === F[k])) o[k] = F[k];
  for (const [k] of COLS) { const v = F.col ? F.col[k] : START_FIG.col[k]; o.col[k] = /^#[0-9a-f]{6}$/i.test(v || '') ? v : ''; } return o;
}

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
  await ladeTeile(root, urlOf); return root;
}
const bald = new WeakMap();
/* Kopf ohne Haare: Dreiecke im Haar-Feld der Textur weglassen; top = nur oben, wo sonst Haare durch den Hut stechen */
function noHair(g, top) { const key = top ? 'top' : 'all', C = bald.get(g) || bald.set(g, {}).get(g); if (!C[key]) { g.computeBoundingBox(); const y0 = g.boundingBox.min.y, lim = top ? y0 + (g.boundingBox.max.y - y0) * .74 : -1e9, n = g.clone(), u = g.attributes.uv, P = g.attributes.position, ix = g.index, o = []; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2); if (!(Math.floor(u.getX(a) * 8) === 1 && Math.floor(u.getY(a) * 4) === 0 && Math.max(P.getY(a), P.getY(b), P.getY(c)) > lim)) o.push(a, b, c); } n.setIndex(o); C[key] = n; } return C[key]; }
/* Überflüssige Teile entfernen, Farben setzen, Frisur an den Kopfknochen hängen */
function kleide(root, f, N = { kopf: true }) {
  const C = f.col, HM = { kurz: 'Knight_Head', wild: 'Rogue_Head', lang: 'Mage_Head', kapuze: 'Rogue_Head_Hooded' }, own = !HM[f.h] || (f.m && f.h === 'kurz'), hd = own ? (f.h === 'bart' ? 'Barbarian_Head' : 'Knight_Head') : HM[f.h], hood = f.h === 'kapuze', eng = !f.eng && f.m && !HATS[f.m] /* Helm und Mützen sitzen eng: darunter das eigene Haar des Kopfes statt einer Frisur */, kahl = f.h === 'glatze' || f.h === 'iro', out = []; let head = null;
  const cap = f => ({ rogue: 'Rogue', mage: 'Mage', barbarian: 'Barbarian', knight: 'Knight' })[f], B = cap(f.b), L = cap(f.l);
  root.traverse(o => { if (o.isBone && o.name === 'head') head = o; if (!o.isMesh) return; const n = o.name, mod = MODEL[n.split('_')[0]]; let r = null;
    if (n === hd) r = !N.kopf ? null : hood ? HOOD : HEAD; else if (n === B + '_Body' || n === B + '_ArmLeft' || n === B + '_ArmRight') r = BODY[f.b]; else if (n === L + '_LegLeft' || n === L + '_LegRight') r = LEGS[f.l]; else if (n === (B || 'Knight') + '_Cape' && f.c) r = CAPE; else if (n === f.m && !hood) r = HAT[n]; else if (n && (n === f.r || n === f.s)) r = {};
    if (!r) { out.push(o); return; } if (n === hd && own && f.h !== 'bart') o.geometry = noHair(o.geometry, eng && !kahl); if (n === hd && N.k && !hood) o.geometry = angelegt(o.geometry, N.k);
    const src = mod || { '1H_Sword': 'knight', Round_Shield: 'knight', '1H_Axe': 'barbarian', '2H_Staff': 'mage', '1H_Crossbow': 'rogue' }[n]; o.material = paint(src, r, C); });
  for (const o of out) o.removeFromParent();
  const add = (k, fn, c) => { for (const g of geos(k, fn)) { const m = new THREE.Mesh(g, plain(c)); m.castShadow = true; head.add(m); } };
  if (head && N.kopf) { /* unter jeder eigenen Frisur eine Kopfhaut: ohne Haar-Dreiecke ist der Kopf oben offen */ if (own && f.h !== 'bart' && (!eng || kahl)) { if (!eng) add('haut', SKIN, C.haut || '#F7C3A0'); add('braue', BROW, C.haar || '#5A3825'); } if (own) { const k = !f.m ? f.h : f.h === 'iro' ? 'glatze' : f.h === 'dutt' || f.h === 'locken' ? 'kurz' : f.h; add('h' + k + (eng ? '-' : '') + (N.k || ''), () => (N.k ? L => L.filter((g, i) => !i || unterKante(g, N.k)).map(g => druecke(g, N.k, 0, N.k[2])) : L => L)(eng ? HAIR[k](R).filter(g => { g.computeBoundingBox(); return g.boundingBox.max.y < .75; }) : HAIR[k](R * 1.09)), C.haar || (f.h === 'bart' ? '#9B948C' : '#8E5A33')); } }
  if (head && f.g) add('brille', glasses, '#2B2659');
  if (head && HATS[f.m] && !hood) add('m' + f.m, HATS[f.m], C.hut || (f.m === 'krone' ? '#F7C948' : '#E2654F'));
  return root;
}
/* ---- Zusatzteile: alles Neue einer Figur wird zu EINEM Mesh mit Eckpunktfarben am selben Skelett zusammengefügt ---- */
const KK = {}, HK = 1.24 /* Höhe des Kopfknochens im Gerüst */, matNeu = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: .03 });
let GER = null, TPL = {}, warte = null;
async function ladeTeile(root, urlOf) {
  root.traverse(o => { if (o.isSkinnedMesh) { TPL[o.name] = o; GER ??= { name: o.skeleton.bones.map(b => b.name), inv: o.skeleton.boneInverses }; } });
  /* Hände ohne Ärmel und ein kahler Kopf (Haarflächen angelegt, hautfarben) aus den KayKit-Figuren */
  const zelle = (g, i) => Math.floor(g.attributes.uv.getX(i) * 8) + ',' + Math.floor(g.attributes.uv.getY(i) * 4);
  for (const [n, s] of [['Mage_ArmLeft', 'handl'], ['Mage_ArmRight', 'handr']]) { const g = TPL[n].geometry; KK[s] = { g: ausschnitt(g, a => zelle(g, a) === '7,2'), bones: null }; }
  { const g = TPL.Knight_Head.geometry, P = g.attributes.position, braue = i => P.getY(i) > 1.66 && P.getY(i) < 1.8 && P.getZ(i) > .25 && Math.abs(P.getX(i)) < .36, art = (a, b, c) => { const z = zelle(g, a); return z === '2,0' ? 2 : z === '1,0' && braue(a) && braue(b) && braue(c) ? 1 : 0; }; ['haut', 'haar', '#26222E'].forEach((c, k) => { let t = ausschnitt(g, (...v) => art(...v) === k); if (!k) t = druecke(druecke(t, [.6, .48], HK, .468), [.6, .48], HK, .482, 2); KK['kahl' + k] = { g: t, bones: null, c }; }); }
  await (warte ??= fetch(urlOf(FIG_TEILE.f)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(d => new GLTFLoader().parseAsync(d, '')).then(G => { G.scene.updateMatrixWorld(true); G.scene.traverse(o => { if (!o.isMesh) return; const q = o.geometry, A = q.attributes, g = new THREE.BufferGeometry(), fl = (a, n) => { const d = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) for (let j = 0; j < n; j++) d[i * n + j] = a.getComponent(i, j); return new THREE.BufferAttribute(d, n); };
    g.setAttribute('position', fl(A.position, 3)); g.setAttribute('normal', fl(A.normal, 3)); g.setAttribute('farbe', fl(A.color, 3)); if (A._joints) { g.setAttribute('skinIndex', fl(A._joints, 4)); g.setAttribute('skinWeight', fl(A._weights, 4)); } g.setIndex(q.index); const n = g.attributes.normal.clone(); g.applyMatrix4(o.matrixWorld); g.setAttribute('normal', n); KK[o.name] = { g, bones: o.userData.joints || (o.parent && o.parent.userData.joints) || null }; }); }).catch(e => { warte = null; console.warn('Zusatzteile fehlen', e.message); }));
}
/* Teil einer Form: nur Dreiecke, für die wahl(a, b, c) stimmt, ohne unbenutzte Punkte */
function ausschnitt(g, wahl) { const a = g.index.array, m = new Map(), ix = [], o = new THREE.BufferGeometry(); for (let i = 0; i < a.length; i += 3) if (wahl(a[i], a[i + 1], a[i + 2])) for (let j = 0; j < 3; j++) { const v = a[i + j]; if (!m.has(v)) m.set(v, m.size); ix.push(m.get(v)); } for (const k of ['position', 'normal', 'skinIndex', 'skinWeight']) { const A = g.attributes[k], n = A.itemSize, d = new Float32Array(m.size * n); for (const [v, w] of m) for (let j = 0; j < n; j++) d[w * n + j] = A.getComponent(v, j); o.setAttribute(k, new THREE.BufferAttribute(d, n)); } o.setIndex(ix); return o; }
/* Normalen neu rechnen, dabei glatte Übergänge über Texturnähte hinweg behalten */
function neuNormal(n, g) { const P = g.attributes.position, N = g.attributes.normal, Q = n.attributes.position, a = n.index.array, key = Array.from({ length: P.count }, (_, i) => [P.getX(i), P.getY(i), P.getZ(i), N.getX(i) * .1, N.getY(i) * .1, N.getZ(i) * .1].map(v => Math.round(v * 100)).join()), S = {}, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(); for (let i = 0; i < a.length; i += 3) { A.fromBufferAttribute(Q, a[i]); B.fromBufferAttribute(Q, a[i + 1]).sub(A); C.fromBufferAttribute(Q, a[i + 2]).sub(A); B.cross(C); for (let j = 0; j < 3; j++) (S[key[a[i + j]]] ??= new THREE.Vector3()).add(B); } const d = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const v = S[key[i]] ? A.copy(S[key[i]]).normalize() : A.fromBufferAttribute(N, i); d.set([v.x, v.y, v.z], i * 3); } n.setAttribute('normal', new THREE.BufferAttribute(d, 3)); }
/* Vorderste/hinterste Stelle einer Form an der Stelle x, y (Strahl entlang z) */
function strahl(G, x, y, s) { let b = null; for (const g of G) { const P = g.attributes.position, a = g.index.array; for (let i = 0; i < a.length; i += 3) { const [p, q, r] = [a[i], a[i + 1], a[i + 2]], x1 = P.getX(p), y1 = P.getY(p), x2 = P.getX(q), y2 = P.getY(q), x3 = P.getX(r), y3 = P.getY(r), d = (y2 - y3) * (x1 - x3) + (x3 - x2) * (y1 - y3); if (Math.abs(d) < 1e-9) continue; const u = ((y2 - y3) * (x - x3) + (x3 - x2) * (y - y3)) / d, v = ((y3 - y1) * (x - x3) + (x1 - x3) * (y - y3)) / d; if (u < -1e-3 || v < -1e-3 || u + v > 1.001) continue; const z = u * P.getZ(p) + v * P.getZ(q) + (1 - u - v) * P.getZ(r); if (b == null || z * s > b * s) b = z; } } return b ?? s * .33; }
const teilC = new Map(), teil = (k, fn) => { if (!teilC.has(k)) teilC.set(k, fn()); return teilC.get(k); };
const sm = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
/* Knochengewichte: Rumpf nach Höhe (wie bei den KayKit-Körpern), Arme nach x, Beine nach y */
const rumpfW = y => { const c = .63 * sm((y - .62) / .52), h = .62 * (1 - sm((y - .42) / .5)); return [['chest', c], ['hips', h], ['spine', 1 - c - h]]; };
const armW = (x, s) => { const q = s > 0 ? 'l' : 'r', e = sm((x - .38) / .15), w = sm((x - .68) / .07), h = sm((x - .75) / .05); return [['upperarm' + q, 1 - e], ['lowerarm' + q, e * (1 - w)], ['wrist' + q, w * (1 - h)], ['hand' + q, w * h]]; };
const beinW = (y, z, s) => { const q = s > 0 ? 'l' : 'r', k = 1 - sm((y - .24) / .11), f = 1 - sm((y - .1) / .09), t = f * sm((z - .07) / .07); return [['upperleg' + q, 1 - k], ['lowerleg' + q, k * (1 - f)], ['foot' + q, k * f - t > 0 ? k * f - t : 0], ['toes' + q, t]]; };
const STD = { haut: '#F7C3A0', haar: '#8E5A33', top: '#2DB49B', deko: '#F7C948', hose: '#4F5F92', schuh: '#8A6246', cape: '#E2654F', hut: '#E2654F' };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), lin = v => { v = Math.max(0, Math.min(255, v)) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
function ton(t, C) { const m = /^(#[0-9a-f]{6}|[a-z]+)([-+]*)$/i.exec(t), c = rgb(m[1][0] === '#' ? m[1] : C[m[1]] || STD[m[1]]), n = m[2].length, dunkel = c[0] + c[1] + c[2] < 230; return !n ? c : m[2][0] === '-' && !dunkel ? c.map(v => v * (n > 1 ? .58 : .78)) : c.map(v => v + (255 - v) * (m[2][0] === '-' ? .1 : m[1] === 'haar' ? .1 : .24) * n); }
/* Haare und Kopf über der Hutkante an den Kopf drücken; k = Kante [vorn, hinten], y0 = Höhe des Kopfknochens in der Form */
function druecke(g, k, y0 = 0, r = .5, e = 3) { const n = g.clone(), P = n.attributes.position; let hit = 0; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i) - y0, z = P.getZ(i), t = sm((y - (k[1] + (k[0] - k[1]) * Math.max(0, Math.min(1, z + .5))) + .03) / .08); if (!t) continue; const q = (Math.abs(x) ** e + Math.abs((y - H[1]) / 1.03) ** e + Math.abs(z) ** e) ** (1 / e); if (q <= r) continue; const f = 1 + (r / q - 1) * t; P.setXYZ(i, x * f, (y - H[1]) * f + H[1] + y0, z * f); hit = 1; } if (hit && n.index) neuNormal(n, g); return n; }
/* Liegt die Mitte einer Locke unter der Hutkante? Alles darüber (Locken, Knoten, Stacheln) verschwindet unter dem Hut */
function unterKante(g, k) { g.computeBoundingBox(); const m = g.boundingBox.getCenter(new THREE.Vector3()); return m.y < k[1] + (k[0] - k[1]) * Math.max(0, Math.min(1, m.z + .5)); }
const angC = new WeakMap(), angelegt = (g, k) => { const C = angC.get(g) || angC.set(g, {}).get(g); return C[k] ??= druecke(g, k, HK, k[2]); };
const meshC = new Map();
/* Teile-Liste → Geometrie. Eintrag { g, c Farbe, w Gewichte (Punkt → [[Knochen, Anteil]…]) oder kk Knochennamen, y0 Versatz } */
function fuege(T, C) {
  let n = 0, m = 0; for (const t of T) { n += t.g.attributes.position.count; m += t.g.index ? t.g.index.count : t.g.attributes.position.count; }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), F = new Float32Array(n * 3), J = new Uint8Array(n * 4), W = new Float32Array(n * 4), I = new (n > 65535 ? Uint32Array : Uint16Array)(m), nr = Object.fromEntries(GER.name.map((b, i) => [b, i])); let o = 0, q = 0;
  for (const t of T) { const A = t.g.attributes, p = A.position, nn = A.normal, fa = A.farbe, k = p.count, c = t.c ? ton(t.c, C) : null; let y0 = 1e9, y1 = -1e9; for (let i = 0; i < k; i++) { const y = p.getY(i); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const hh = y1 - y0, st = Math.min(1, hh / .25) * .07, map = t.kk && t.kk.map(b => nr[b]);
    for (let i = 0; i < k; i++) { const j = o + i, x = p.getX(i), y = p.getY(i) + (t.y0 || 0), z = p.getZ(i); P.set([x, y, z], j * 3); N.set([nn.getX(i), nn.getY(i), nn.getZ(i)], j * 3);
      let f; if (fa) { f = [fa.getX(i) * 255, fa.getY(i) * 255, fa.getZ(i) * 255]; if (t.um) f = t.um(f, C); } else { const s = 1 + st * (2 * (p.getY(i) - y0) / (hh || 1) - 1.15); f = c.map(v => v * s); } F.set(f.map(lin), j * 3);
      if (A.skinIndex && !t.w) for (let a = 0; a < 4; a++) { const v = A.skinIndex.getComponent(i, a); J[j * 4 + a] = map ? map[v] : v; W[j * 4 + a] = A.skinWeight.getComponent(i, a); } else t.w(x, y, z).forEach(([b, w], a) => { J[j * 4 + a] = nr[b]; W[j * 4 + a] = w; }); }
    if (t.g.index) { const a = t.g.index.array; for (let i = 0; i < t.g.index.count; i++) I[q++] = a[i] + o; } else for (let i = 0; i < k; i++) I[q++] = o + i; o += k; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(F, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}
/* Rote Stoffflächen des KayKit-Hexenhuts nehmen die Hutfarbe an */
const hexe = ([r, g, b], C) => r > g * 1.75 && b > g * 1.02 ? ton('hut', C).map(v => Math.min(255, v * (r * .3 + g * .59 + b * .11) / 62)) : [r, g, b];
const kopfW = () => [['head', 1]], HAT_K = { Mage_Hat: [.6, .46], Barbarian_Hat: [.6, .3], kappe: [.64, .5], krone: [.9, .88] };
/* Alle neuen Teile einer Figur sammeln. haare: Frisur aus HAAR oder ''; frei: Kopf ist ein Mensch mit sichtbarem Gesicht */
function sammle(f, haare, frei, kahl, kopfK) {
  const T = [], hut = HUT[f.m], kl = KLEID[f.b], add = (L, w, y0 = 0) => { for (const [g, c, wo] of L) T.push({ g, c, y0, w: typeof wo === 'number' ? Math.abs(wo) === 2 ? (x, y, z) => beinW(y, z, wo) : x => armW(Math.abs(x), wo) : w }); }, kk = (n, o = {}) => { const t = KK[n]; if (t) T.push({ g: t.g, kk: t.bones, ...o }); };
  const kopf = L => add(L, kopfW, HK), auf = (L, wo) => teil(wo, () => L.f().map(([g, c, s]) => { if (s !== 'gesicht') return [g, c]; const P = g.attributes.position, h = TPL.Knight_Head.geometry; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i); P.setZ(i, P.getZ(i) + (Math.abs(x) < .06 && y > .2 && y < .5 ? .47 : strahl([h], x, y + HK, 1))); } g.computeVertexNormals(); return [g, c]; }));
  if (f.k && !(hut && hut.z === 'kopf')) { const k = KOPF[f.k]; if (k.kk) for (const n of k.kk) kk(n, { g: KK[n] && teil('gr' + n, () => { const g = KK[n].g.clone(); g.translate(0, -HK, 0); g.scale(1.14, 1.14, 1.1); g.translate(0, HK, 0); return g; }) }); else kopf(teil('k' + f.k, k.f)); }
  if (kahl) for (const i of [0, 1, 2]) kk('kahl' + i, { c: KK['kahl' + i].c });
  if (haare) kopf(teil('h' + haare + (kopfK || ''), () => HAAR[haare].f().filter(([g], i) => { return !kopfK || !i || unterKante(g, kopfK); }).map(([g, c]) => [kopfK ? druecke(g, kopfK, 0, kopfK[2]) : g, c])));
  if (hut) { if (hut.kk) kk(hut.kk, { w: kopfW, y0: HK, um: hut.kk === 'hexenhut' ? hexe : null, g: KK[hut.kk] && teil('gh' + hut.kk, () => { const g = KK[hut.kk].g.clone(); if (hut.kk === 'hexenhut') { g.scale(1.08, 1.0, 1.08); g.translate(0, .1, 0); } else { g.scale(1.12, 1.08, 1.12); } return g; }) }); else { const gr = hut.z === 'offen' ? { afro: 1.24, locken2: 1.12, locken: 1.16, stachel: 1.08, tolle: 1.05 }[f.h] || 1 : 1, rund = hut.k && hut.k[2] && ['glatze', 'iro', 'kranz'].includes(f.h) /* Stirnband ohne Haare darunter: enger und rund wie der kahle Kopf */; kopf(teil('m' + f.m + gr + !!rund, () => rund ? hut.f().map(([g, c]) => { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i) - H[1], z = P.getZ(i), k = .925 * (Math.abs(x) ** 3 + Math.abs(y) ** 3 + Math.abs(z) ** 3) ** (1 / 3) / (Math.hypot(x, y, z) || 1); P.setXYZ(i, x * k, y * k + H[1], z * k); } g.computeVertexNormals(); return [g, c]; }) : gr === 1 ? hut.f() : hut.f().map(([g, c]) => { g.translate(0, -H[1], 0); g.scale(gr, gr, gr); g.translate(0, H[1], 0); return [g, c]; }))); } }
  if (frei) { if (BRILLE[f.g]) kopf(auf(BRILLE[f.g], 'g' + f.g)); if (f.x) kopf(auf(GES[f.x], 'x' + f.x)); if (f.bt) kopf(teil('t' + f.bt, BART[f.bt].f)); if (f.o && !(hut && hut.z === 'zu')) kopf(teil('o' + f.o, OHR[f.o].f)); }
  const rw = (x, y) => rumpfW(y), saum = (x, y) => { /* langer Saum schwingt mit den Beinen mit, damit kein Schuh durchsticht */ const t = (f.b === 'kleid' ? .62 : .45) * (1 - sm((y - .1) / .42)); if (!t) return rumpfW(y); const l = sm(x / .5 + .5); return [...rumpfW(y).filter(e => e[1] > 0).map(([b, w]) => [b, w * (1 - t)]), ['upperlegl', t * l], ['upperlegr', t * (1 - l)]]; };
  if (kl) { if (kl.kk) for (const n of kl.kk) kk(n); else add(teil('b' + f.b, kl.f), ['kleid', 'mantel', 'kittel'].includes(f.b) ? saum : rw); if (!kl.ohneHand) for (const n of ['handl', 'handr']) kk(n, { c: kl.hand || 'haut' }); }
  if (BEIN[f.l]) { const b = BEIN[f.l]; if (b.kk) for (const n of b.kk) kk(n); else add(teil('l' + f.l, b.f), rw); }
  const koerper = () => teil('G' + f.b, () => kl ? kl.kk ? kl.kk.slice(0, 1).map(n => KK[n] && KK[n].g).filter(Boolean) : teil('b' + f.b, kl.f).filter(t => typeof t[2] !== 'number').map(t => t[0]) : [TPL[{ rogue: 'Rogue', mage: 'Mage', barbarian: 'Barbarian', knight: 'Knight' }[f.b] + '_Body'].geometry]), v = (x, y) => strahl(koerper(), x, y, 1), h = (x, y) => strahl(koerper(), x, y, -1);
  if (f.n) add(teil('n' + f.n + f.b, () => HALS[f.n].f(v, h)), rw);
  if (f.u) { const R = RUECK[f.u], fest = () => rumpfW(.9); add(teil('u' + f.u + f.b, () => R.f(v, h)), fest); if (R.kk) kk(R.kk, { w: fest, g: KK[R.kk] && teil('gu' + f.u + f.b, () => { const g = KK[R.kk].g.clone(); g.scale(1.25, 1.25, 1.25); g.rotateY(Math.PI); g.rotateZ(-.45); g.translate(-.17, .5, h(0, .85) - .11); return g; }) }); }
  for (const [n, q, s] of [[f.r, 'r', -1], [f.s, 'l', 1]]) { const I = HAND[n]; if (!I) continue; const sl = 'handslot' + q, M = teil('S' + q + n, () => { const b = GER.inv[GER.name.indexOf(sl)].clone().invert(), a = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, s), new THREE.Vector3(s, 0, 0), new THREE.Vector3(0, 1, 0)); return b.multiply(a).multiply(new THREE.Matrix4().makeRotationX((I.w || 0) * Math.PI / 180)); }), w = () => [[sl, 1]];
    if (I.kk) { const [nm, ma, vs = [0, 0, 0], dr = [0, 0, 0]] = I.kk; kk(nm, { w, g: KK[nm] && teil('i' + q + n, () => { const g = KK[nm].g.clone(); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...vs), new THREE.Quaternion().setFromEuler(new THREE.Euler(...dr)), new THREE.Vector3(ma, ma, ma))); g.applyMatrix4(M); return g; }) }); }
    if (I.f) add(teil('j' + q + n, () => I.f().map(([g, c]) => [g.clone().applyMatrix4(M), c])), w); }
  return T.filter(t => t.g);
}
const istNeu = f => HAAR[f.h] || HUT[f.m] || BRILLE[f.g] || KLEID[f.b] || BEIN[f.l] || HAND[f.r] || HAND[f.s] || NEU.some(k => f[k]);
/* Geklonte Vorlage nach f anziehen. Figuren nur aus alten Teilen laufen unverändert durch kleide(); Neues kommt als ein Mesh „Fig_Neu“ dazu */
export function dress(root, fig) {
  const f = cleanFig(fig); if (!istNeu(f)) return kleide(root, f);
  const hut = HUT[f.m], ganz = f.k || (hut && hut.z === 'kopf'), zu = hut && hut.z === 'zu', kap = f.h === 'kapuze', alt = { ...f, g: BRILLE[f.g] || ganz ? 0 : f.g };
  if (hut || ganz) alt.m = hut || !HATS[f.m] && !HAT[f.m] ? '' : f.m; if (kap && (hut || ganz)) { alt.h = ganz || !hut ? 'glatze' : 'kurz'; }
  let haare = '', k = hut && hut.k && hut.z === 'kappe' ? hut.k : null;
  if (HAAR[f.h]) { if (alt.m === 'Knight_Helmet') alt.h = 'kurz'; else { haare = f.h; alt.h = 'glatze'; if (alt.m) k = HAT_K[alt.m]; if (alt.m && !HATS[alt.m]) alt.eng = 1; } }
  if (zu || ganz) { haare = ''; alt.h = 'glatze'; } if (zu && f.h === 'bart') alt.h = 'bart';
  if (k && hut && alt.h === 'iro') alt.h = 'glatze'; /* Irokese passt nicht unter den Hut */
  const kahl = !ganz && alt.h === 'glatze'; let sk = null; root.traverse(o => { if (o.isSkinnedMesh && !sk) sk = o; }); const eltern = sk.parent, skel = sk.skeleton;
  kleide(root, alt, { kopf: !ganz && !kahl, k: k && (hut || haare) ? k : null });
  const key = JSON.stringify([f, haare, kahl, k, !!KK.sk_head]); if (!meshC.has(key)) { const T = sammle(f, haare, !ganz, kahl, k); if (meshC.size > 90) meshC.delete(meshC.keys().next().value); meshC.set(key, fuege(T, { ...STD, ...(hut && hut.c ? { hut: hut.c } : null), ...(KLEID[f.b] && KLEID[f.b].c), ...Object.fromEntries(Object.entries(f.col).filter(e => e[1])) })); }
  const m = new THREE.SkinnedMesh(meshC.get(key), matNeu); m.name = 'Fig_Neu'; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; eltern.add(m); m.bind(skel, sk.bindMatrix); return root;
}
/* Ein Gegenstand allein und aufrecht, für die Kachelbilder im Fenster „Eigene Figur“ */
export function gegenstand(vorlage, id) {
  const I = HAND[id]; if (!I) { const o = vorlage.getObjectByName(id); if (!o) return null; const n = o.clone(false); n.position.set(0, 0, 0); n.quaternion.identity(); return n; }
  const T = [], w = () => [['hips', 1]]; if (I.kk && KK[I.kk[0]]) { const [nm, ma, vs = [0, 0, 0], dr = [0, 0, 0]] = I.kk, g = KK[nm].g.clone(); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...vs), new THREE.Quaternion().setFromEuler(new THREE.Euler(...dr)), new THREE.Vector3(ma, ma, ma))); T.push({ g, w }); } if (I.f) for (const [g, c] of I.f()) T.push({ g, c, w });
  return T.length ? new THREE.Mesh(fuege(T, STD), matNeu) : null;
}
/* Speicher einer nicht mehr gezeigten Figur freigeben; ganz = auch die zusammengefügte Form vergessen (Kachelbilder) */
export function freigeben(root, ganz) { root.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); if (ganz && o.isMesh && o.material === matNeu) { for (const [k, g] of meshC) if (g === o.geometry) meshC.delete(k); o.geometry.dispose(); } }); }
