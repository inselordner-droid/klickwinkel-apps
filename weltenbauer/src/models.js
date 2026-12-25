/* Katalog und Modelle: laden, zwischenspeichern, vervielfältigen */
import { raeder } from './raeder.js';
import { schwimmClips } from './schwimm-clips.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { PROC, PROC_PACK } from './proc.js';
import { Store } from './store.js';
import { FIG, buildFigur, dress } from './figur.js';

export const KATS = { alle: 'Alle', figuren: 'Figuren', tiere: 'Tiere', natur: 'Natur', plattformen: 'Plattformen', gebaeude: 'Gebäude', bauteile: 'Bauteile', burg: 'Burg', stadt: 'Stadt', strasse: 'Straße', fahrzeuge: 'Fahrzeuge', gegenstaende: 'Sachen', moebel: 'Möbel', essen: 'Essen', waffen: 'Waffen', weltraum: 'Weltraum', grusel: 'Grusel', formen: 'Formen', effekte: 'Effekte', system: 'Spezial', eigene: 'Eigene' };
export const SYS = [
  { id: 'sys/weg', n: 'Wegpunkt', k: 'system', t: 'weg pfad route punkt path strecke', s: [1, 1.2, 1] },
  { id: 'sys/zone', n: 'Unsichtbare Zone', k: 'system', t: 'zone bereich auslöser trigger unsichtbar', s: [2, 2, 2] },
  { id: 'sys/wand', n: 'Unsichtbare Wand', k: 'system', t: 'wand unsichtbar grenze wall', s: [4, 3, .4] },
  { id: 'sys/text', n: 'Textschild', k: 'system', t: 'text schrift schild wort label', s: [3, 1.5, .1] },
  { id: 'sys/licht', n: 'Lampe', k: 'system', t: 'licht lampe leuchte light', s: [.6, .6, .6] },
  { id: FIG, n: 'Eigene Figur', k: 'figuren', t: 'eigene figur mensch kind held selbst gestalten kleidung haare avatar charakter person', s: [.9, 1.8, .8], rig: 'held' }];
/* Symbol je Kategorie, Themenwelten für den zweiten Filter (Kürzel = th des Pakets) */
export const KAT_IC = { alle: 'all', fav: 'heart', neu: 'stopwatch', figuren: 'users', tiere: 'paw', natur: 'tree', plattformen: 'lift', gebaeude: 'home', bauteile: 'brick', burg: 'tower', stadt: 'lamp', strasse: 'road', fahrzeuge: 'car', gegenstaende: 'box', moebel: 'chair', essen: 'apple', waffen: 'sword', weltraum: 'rocket', grusel: 'ghost', formen: 'cube', effekte: 'boom', system: 'set', eigene: 'up' };
export const THEMEN = { natur: 'Natur', mittelalter: 'Mittelalter', abenteuer: 'Abenteuer', wasser: 'Hafen', piraten: 'Piraten', stadt: 'Stadt', fabrik: 'Fabrik', eisenbahn: 'Eisenbahn', weltraum: 'Weltraum', grusel: 'Grusel', zuhause: 'Zuhause', essen: 'Essen', spiel: 'Spiele' };
/* weitere Suchwörter je Themenwelt */
const TH_WORT = { natur: 'wald', mittelalter: 'burg', abenteuer: 'fantasy', wasser: 'meer', fabrik: 'baustelle', grusel: 'friedhof', zuhause: 'küche', spiel: 'spielwelt' };
const ALT_TH = { figuren: 'abenteuer', skelette: 'abenteuer', stadt: 'stadt', kerker: 'mittelalter', moebel: 'zuhause', grusel: 'grusel', mittelalter: 'mittelalter', prototyp: 'spiel', restaurant: 'zuhause', weltraum: 'weltraum', plattform: 'spiel', stadt2: 'stadt', blaster: 'spiel', rennen: 'spiel' };
export const Cat = { items: [], packs: {}, by: {}, groups: {} };
const norm = s => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
export const BASE = globalThis.WELT_BASE || '';
export const embedded = globalThis.WELT_FILES || null;          // in exportierten Spielen: Pfad → data:-URL
const url = p => embedded && embedded[p] ? embedded[p] : BASE + p;
export async function loadCatalog() {
  let k = { packs: [], items: [] }; if (globalThis.WELT_KATALOG) k = globalThis.WELT_KATALOG; else try { k = await (await fetch(url('assets/katalog.json'))).json(); } catch (e) { console.warn('Katalog fehlt', e); }
  Cat.packs = Object.fromEntries([PROC_PACK, ...k.packs].map(p => [p.id, p])); Cat.items = []; Cat.groups = k.groups || {};
  const add = it => { if (Cat.by[it.id]) return; const P = Cat.packs[it.p]; it.th ??= P && (P.th || ALT_TH[P.id]); it.q = norm(it.n + ' ' + (it.t || '') + ' ' + (KATS[it.k] || '') + ' ' + (THEMEN[it.th] || '') + ' ' + (TH_WORT[it.th] || '')); Cat.by[it.id] = it; Cat.items.push(it); };
  SYS.forEach(add); PROC.forEach(p => { p.p = 'proc'; add(p); }); k.items.forEach(add);
}
export function addOwn(list) { for (const o of list) { if (!Cat.by[o.id]) { const it = { ...o, k: 'eigene', t: 'eigenes modell import', q: norm(o.n + ' eigenes modell import') }; Cat.by[o.id] = it; Cat.items.push(it); } } }
/* Gruppen dieser Welt stehen unter „Eigene“, damit man sie noch einmal aufstellen kann */
export function zeigeGruppen(objs) { Cat.items = Cat.items.filter(i => { if (!i.vor) return true; delete Cat.by[i.id]; return false; }); for (const o of objs) if (Array.isArray(o.teile) && !Cat.by[o.m]) { const it = { id: o.m, n: o.name, k: 'eigene', t: 'gruppe', vor: o, q: norm(o.name + ' gruppe eigenes') }; Cat.by[o.m] = it; Cat.items.push(it); } }
export function dropOwn() { Cat.items = Cat.items.filter(i => { if (i.k !== 'eigene') return true; delete Cat.by[i.id]; return false; }); }
export function search(q, kat, th) {
  const w = norm(q || '').split(/\s+/).filter(Boolean), out = []; for (const it of Cat.items) { if (kat && kat !== 'alle' && it.k !== kat) continue; if (th && it.th !== th) continue; if (!w.every(x => it.q.includes(x))) continue; const n = norm(it.n); out.push([w.length ? (n === w[0] ? 0 : n.startsWith(w[0]) ? 1 : n.includes(w[0]) ? 2 : 3) : 0, it]); }
  return out.sort((a, b) => a[0] - b[0]).map(x => x[1]);
}
export function thumbStyle(it) { const p = Cat.packs[it.p]; if (!p || it.i == null) return ''; const c = p.cols || 16, x = it.i % c, y = Math.floor(it.i / c); return `background-image:url("${url(p.thumbs)}");background-size:${c * 100}% auto;background-position:${c > 1 ? x / (c - 1) * 100 : 0}% calc(var(--th) * -${y})`; }

/* ---- Laden ---- */
const gl = new GLTFLoader(), tl = new THREE.TextureLoader(), texC = new Map(), tplC = new Map(), animC = new Map();
const tex = p => { if (!texC.has(p)) { const t = tl.load(url(p), () => Assets.onTexture()); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; texC.set(p, t); } return texC.get(p); };
export const Assets = { onTexture() { } };
export const matProc = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: 0 });
const matC = new Map();
function procMat(it) { const k = [it.emissive, it.opacity, it.double].join(); if (k === ',,') return matProc; if (!matC.has(k)) { const m = it.emissive ? new THREE.MeshBasicMaterial({ vertexColors: true }) : matProc.clone(); if (it.opacity) { m.transparent = true; m.opacity = it.opacity; m.depthWrite = it.opacity > .7; } if (it.double) m.side = THREE.DoubleSide; matC.set(k, m); } return matC.get(k); }
/* Drehbare Teile (Propeller, Rotor) als eigene Kinder am Drehpunkt; Name = Teilname, userData.axis = Drehachse */
function splitParts(root, g, mat) {
  const P = g.userData.parts, keep = [], A = g.attributes, pick = (ranges, off) => { const out = new THREE.BufferGeometry(); for (const k of ['position', 'color', 'normal']) { const a = A[k], d = []; for (const [x, y] of ranges) for (let i = x; i < y; i++) for (let c = 0; c < 3; c++) d.push(a.array[i * 3 + c] - (k === 'position' && off ? off[c] : 0)); out.setAttribute(k, new THREE.Float32BufferAttribute(d, 3)); } return out; };
  let c = 0; for (const q of [...P].sort((u, v) => u.a - v.a)) { if (q.a > c) keep.push([c, q.a]); c = q.b; } if (c < A.position.count) keep.push([c, A.position.count]);
  root.add(new THREE.Mesh(pick(keep), mat)); for (const q of P) { const m = new THREE.Mesh(pick([[q.a, q.b]], q.pivot), mat); m.name = q.name; m.position.set(...q.pivot); m.userData.axis = q.axis; root.add(m); }
}
const box = r => { r.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(r); return b; };
/* Gruppen: Inhalt je id. Vor dem Laden anmelden, denn das Modell steckt im Objekt selbst. */
const GRP = new Map();
export function merkeGruppen(objs) { for (const o of objs) if (Array.isArray(o.teile)) { GRP.set(o.m, o.teile); merkeGruppen(o.teile); } }
/* Zusammengesetztes Modell: jedes Teil ist ein Kind von root, in derselben Reihenfolge wie teile */
async function buildGruppe(id) {
  const teile = GRP.get(id); if (!teile) throw new Error('Gruppe ohne Teile ' + id); const root = new THREE.Group(), T = await Promise.all(teile.map(t => load(t.m))); let haut = false;
  teile.forEach((o, i) => { const t = T[i], n = o.m === 'sys/text' ? new THREE.Group() : instance(t, o.col, o.fig); if (o.m === 'sys/text') n.add(textPlane(o.text, o.col || '#2B2659')); if (t.skinned || t.haut) haut = true; const c = t.clips.find(c => /idle/i.test(c.name)); if (c) { const m = new THREE.AnimationMixer(n); m.clipAction(c).play(); m.update(.3); }
    n.rotation.order = 'YXZ'; n.position.set(...o.p); n.rotation.set(...o.r.map(v => v * Math.PI / 180)); n.scale.set(...o.s); n.userData = {}; /* Merkposten fürs Färben vertragen kein Kopieren */ n.traverse(x => { delete x.userData.m0; delete x.userData.mm; }); root.add(n); });
  const b = box(root), size = b.getSize(new THREE.Vector3()); return { id, root, clips: [], skinned: false, haut, box: b, size, teile, it: { id, n: 'Gruppe', k: 'gruppe' } };
}
async function build(id) {
  if (id.startsWith('grp/')) return buildGruppe(id);
  const it = Cat.by[id], root = new THREE.Group(); let clips = [], skinned = false;
  if (id.startsWith('sys/')) sysModel(id, root);
  else if (id === FIG) { root.add(await buildFigur(load, url)); clips = await rigClips('held'); skinned = true; }
  else if (id.startsWith('proc/')) { if (!it) throw new Error('Unbekanntes Modell ' + id); const g = it.build(THREE); if (!g.attributes.normal) g.computeVertexNormals(); if (g.userData.parts) splitParts(root, g, procMat(it)); else root.add(new THREE.Mesh(g, procMat(it))); }
  else {
    let data; if (id.startsWith('own/')) { const m = embedded && embedded[id] ? { glb: await (await fetch(embedded[id])).arrayBuffer() } : await Store.getModel(id); if (!m) throw new Error('Eigenes Modell fehlt'); data = m.glb; }
    else { if (!it) throw new Error('Unbekanntes Modell ' + id); const r = await fetch(url(it.f)); if (!r.ok) throw new Error('Modell nicht gefunden: ' + it.f); data = await r.arrayBuffer(); }
    const g = await gl.parseAsync(data instanceof ArrayBuffer ? data : data.buffer, ''); root.add(g.scene); clips = g.animations || []; if (it && it.sc) g.scene.scale.multiplyScalar(it.sc);
    if (it && it.rig) clips = await rigClips(it.rig);
    g.scene.traverse(o => { if (!o.isMesh) return; if (o.isSkinnedMesh) { skinned = true; o.frustumCulled = false; } const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) { const t = it && it.tex && it.tex[m.name]; if (t && !m.map) { m.map = tex(t); m.needsUpdate = true; } if (m.isMeshStandardMaterial && !id.startsWith('own/')) { m.metalness = Math.min(m.metalness, .25); m.roughness = Math.max(m.roughness, .6); } } });
  }
  root.traverse(o => { if (o.isMesh) { o.castShadow = !(o.material.transparent); o.receiveShadow = true; } });
  const b = box(root), size = b.getSize(new THREE.Vector3()), tpl = { id, root, clips, skinned, box: b, size, it }; if (it && it.rig && it.s) size.set(...it.s); raeder(root, it); return tpl;
}
async function rigClips(rig) { if (!animC.has(rig)) animC.set(rig, fetch(url('assets/figuren/anim-' + rig + '.glb')).then(r => r.arrayBuffer()).then(d => gl.parseAsync(d, '')).then(g => rig === 'held' ? [...g.animations, ...schwimmClips(g.scene, g.animations)] : g.animations).catch(e => { console.warn('Bewegungen', e.message); return []; })); return animC.get(rig); }
export function load(id) { if (!tplC.has(id)) tplC.set(id, build(id).catch(e => { console.warn(id, e.message); tplC.delete(id); const r = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), new THREE.MeshStandardMaterial({ color: '#E2654F', wireframe: true })); r.add(m); return { id, root: r, clips: [], box: box(r), size: new THREE.Vector3(1, 1, 1), missing: true, it: Cat.by[id] }; })); return tplC.get(id); }
export const forget = id => tplC.delete(id);
export function instance(tpl, col, fig) { const r = tpl.skinned || tpl.haut ? cloneSkinned(tpl.root) : tpl.root.clone(true); if (tpl.id === FIG) dress(r, fig); if (col) tint(r, col); return r; }
const tintC = new Map();
export function tintMat(m, col) { const k = m.uuid + col; if (!tintC.has(k)) { const n = m.clone(); n.color = m.color.clone().multiply(new THREE.Color(col)); tintC.set(k, n); } return tintC.get(k); }
export function tint(root, col) { root.traverse(o => { if (o.isMesh) { o.userData.m0 ??= o.material; const f = m => col ? tintMat(m, col) : m; o.material = Array.isArray(o.userData.m0) ? o.userData.m0.map(f) : f(o.userData.m0); } }); }

/* ---- Spezial-Objekte ---- */
const ghost = (c, o = .28) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false });
function sysModel(id, root) {
  const add = (g, m, y = 0) => { const o = new THREE.Mesh(g.translate(0, y, 0), m); root.add(o); return o; };
  if (id === 'sys/weg') { add(new THREE.CylinderGeometry(.5, .5, .08, 20), new THREE.MeshBasicMaterial({ color: '#F7B23B' }), .04); add(new THREE.ConeGeometry(.28, .7, 12).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#2DB49B' }), .8); }
  if (id === 'sys/zone') { add(new THREE.BoxGeometry(2, 2, 2), ghost('#9B7FCB'), 1); root.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2, 2, 2).translate(0, 1, 0)), new THREE.LineBasicMaterial({ color: '#7B5FBB' }))); }
  if (id === 'sys/wand') { add(new THREE.BoxGeometry(4, 3, .4), ghost('#5E9ED6'), 1.5); root.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(4, 3, .4).translate(0, 1.5, 0)), new THREE.LineBasicMaterial({ color: '#3C7DB6' }))); }
  if (id === 'sys/licht') add(new THREE.SphereGeometry(.3, 14, 10), new THREE.MeshBasicMaterial({ color: '#FFE9A8' }), .3);
  if (id === 'sys/text') add(new THREE.BoxGeometry(3, 1.5, .1), ghost('#FFF8EC', .01), .75);
}
export function textPlane(text, col = '#2B2659') {
  const c = document.createElement('canvas'), x = c.getContext('2d'), lines = String(text || 'Text').slice(0, 120).split('\n').slice(0, 4), F = 64; x.font = `800 ${F}px "Figtree",system-ui,sans-serif`; const w = Math.min(1024, Math.max(...lines.map(l => x.measureText(l).width)) + 60); c.width = w; c.height = lines.length * F * 1.2 + 44;
  x.fillStyle = '#FFF8EC'; x.beginPath(); x.roundRect(4, 4, c.width - 8, c.height - 8, 28); x.fill(); x.lineWidth = 8; x.strokeStyle = col; x.stroke(); x.fillStyle = col; x.font = `800 ${F}px "Figtree",system-ui,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; lines.forEach((l, i) => x.fillText(l, w / 2, 22 + F * .62 + i * F * 1.2, w - 40));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const h = lines.length * .6 + .3, W = h * c.width / c.height, m = new THREE.Mesh(new THREE.PlaneGeometry(W, h).translate(0, h / 2, 0), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, alphaTest: .3 })); m.name = 'text'; return m;
}
export function disposeText(m) { m.material.map.dispose(); m.material.dispose(); m.geometry.dispose(); }
