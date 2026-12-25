/* Weltformat, Baufläche und Admin-Begrenzung */
import { altWege } from './wege.js';
import { MUSIK_NAMEN } from './musik.js';
export const HARD_MAX = 600;           // größte Kantenlänge in Metern (Leistung)
export const STEP = 10;                // Erweitern in 10-Meter-Schritten
export const START = 40;
/* Welten auf diesem Gerät (für Auswahllisten): [{ id, name }] */
export const REG = { worlds: [] };
export const uid = (p = '') => p + Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 7);
export const clone = o => typeof structuredClone === 'function' ? structuredClone(o) : JSON.parse(JSON.stringify(o));

export const GENRES = {
  leer: { n: 'Leere Welt', d: 'Alles selbst bauen und programmieren', ic: 'globe' },
  jump: { n: 'Jump’n’Run', d: 'Laufen, springen, Münzen sammeln', ic: 'jump' },
  shooter: { n: 'Ego-Shooter', d: 'Aus den Augen der Figur, Gegner treffen', ic: 'target' },
  race: { n: 'Rennspiel', d: 'Runden fahren gegen andere Autos', ic: 'flag' },
  strat: { n: 'Strategiespiel', d: 'Türme bauen, Einheiten befehlen, Burg schützen', ic: 'tower' },
  abenteuer: { n: 'Abenteuer', d: 'Rätsel lösen, Hebel, Zahlenschloss, Schatz finden', ic: 'puzzle' },
  parcours: { n: 'Parcours', d: 'Gegen die Uhr, mit Schanze, Wind und Seilrutsche', ic: 'stopwatch' },
  td: { n: 'Tower Defense', d: 'Türme bauen und verbessern, Wellen aufhalten', ic: 'tower' },
  flug: { n: 'Flug-Parcours', d: 'Durch Ringe fliegen, Leute retten, landen', ic: 'heli' }
};
export const SKIES = {
  tag: { n: 'Tag', top: '#4FA8E8', bot: '#DDF1FB', sun: '#FFF3D6', si: 2.6, hi: 1.5, fog: '#CFE8F5' },
  abend: { n: 'Abend', top: '#4B4A8F', bot: '#FFB56B', sun: '#FFB27A', si: 2.3, hi: 1.1, fog: '#F0B58E' },
  nacht: { n: 'Nacht', top: '#0B1030', bot: '#2B3A6B', sun: '#A9BCFF', si: 1.1, hi: .75, fog: '#1D2750', stars: 1 },
  weltraum: { n: 'Weltraum', top: '#05040F', bot: '#1B1440', sun: '#E6E4FF', si: 2.2, hi: .8, fog: '#120D2C', stars: 1 },
  grusel: { n: 'Grusel', top: '#1A2420', bot: '#5C6B4C', sun: '#C9D69A', si: 1.1, hi: .8, fog: '#55634A' },
  schnee: { n: 'Winter', top: '#9FBFDC', bot: '#F4F8FB', sun: '#FFFFFF', si: 2.2, hi: 1.7, fog: '#E6EFF5' },
  bonbon: { n: 'Bonbon', top: '#F08BB5', bot: '#FFF0C9', sun: '#FFF3DC', si: 2.4, hi: 1.6, fog: '#FBD3DA' }
};
/* Böden: [Name, mittlere Farbe, Themenwelten (Schlüssel wie THEMEN in models.js, leer = Grundfarbe), Muster in boden-muster.js].
   Die Nummer steht in jeder gespeicherten Welt: nur hinten anhängen, nie umsortieren. 5 und 6 sind im Rennen Straße, 7 ist Lava, 20 abgekühlte Lava. */
export const GROUNDS = [
  ['Wiese', '#79BE5B', [], 'wiese'], ['Erde', '#A8784F', [], 'erde'], ['Sand', '#EAD08F', [], 'sand'], ['Stein', '#9AA0AC', [], 'fels'], ['Schnee', '#F3F7FB', [], 'schnee'], ['Kiesweg', '#CDB893', [], 'kies'],
  ['Asphalt', '#565A68', [], 'asphalt'], ['Lava', '#F0592B', ['abenteuer', 'natur'], 'lava'], ['Dunkelwald', '#3F7F4C', [], 'dunkelwald'], ['Rosa', '#F2A3C0', [], 'rosa'], ['Lila', '#8E7CC8', [], 'lila'], ['Eis', '#A9DDF0', [], 'eis'],
  /* ab hier Böden der Themenwelten */
  ['Blumenwiese', '#84BE64', ['natur'], 'blumen'], ['Waldboden', '#896C3E', ['natur'], 'laub'], ['Moos', '#659548', ['natur'], 'moos'], ['Acker', '#7B5E39', ['natur', 'mittelalter'], 'acker'],
  ['Kopfsteinpflaster', '#8C8A8D', ['mittelalter', 'stadt'], 'kopf'], ['Burgplatten', '#979189', ['mittelalter', 'grusel'], 'burg'],
  ['Dschungel', '#3B713E', ['abenteuer', 'natur'], 'dschungel'], ['Tempelsteine', '#B9A571', ['abenteuer'], 'tempel'], ['Abgekühlte Lava', '#604D4D', ['abenteuer', 'natur'], 'basalt'],
  ['Meeresgrund', '#CFC495', ['wasser', 'piraten'], 'meer'], ['Korallensand', '#F1D4BE', ['wasser'], 'korallen'], ['Schiffsplanken', '#9B6B3D', ['piraten', 'wasser'], 'planken'], ['Muschelstrand', '#ECD59F', ['piraten', 'wasser'], 'strand'],
  ['Gehwegplatten', '#B6B6B7', ['stadt'], 'gehweg'], ['Fischgrätpflaster', '#BC775D', ['stadt', 'mittelalter'], 'graet'],
  ['Riffelblech', '#96A0AD', ['fabrik', 'weltraum'], 'riffel'], ['Warnstreifen', '#927936', ['fabrik', 'eisenbahn'], 'warn'], ['Beton', '#B3B3B0', ['fabrik', 'stadt'], 'beton'],
  ['Gleisschotter', '#777372', ['eisenbahn'], 'schotter'], ['Bahnsteig', '#AEADAE', ['eisenbahn'], 'bahnsteig'],
  ['Mondstaub', '#B2B1BB', ['weltraum'], 'mond'], ['Marsboden', '#C86B46', ['weltraum'], 'mars'], ['Leuchtplatten', '#556982', ['weltraum', 'fabrik'], 'leucht'],
  ['Friedhofserde', '#5A5249', ['grusel'], 'friedhof'], ['Sumpf', '#576941', ['grusel', 'natur'], 'sumpf'], ['Verfluchter Boden', '#5E566F', ['grusel'], 'fluch'],
  ['Holzparkett', '#C49157', ['zuhause'], 'parkett'], ['Fliesen', '#D4E4E9', ['zuhause'], 'fliesen'], ['Teppich', '#AF5350', ['zuhause', 'mittelalter'], 'teppich'],
  ['Schokolade', '#794A30', ['essen'], 'schoko'], ['Zuckerguss', '#F1B3C8', ['essen'], 'guss'], ['Keks', '#CD9959', ['essen'], 'keks'],
  ['Schachbrett', '#979698', ['spiel'], 'schach'], ['Bausteinplatte', '#999671', ['spiel'], 'bausteine'], ['Spielrasen', '#65AE51', ['spiel'], 'rasen']];
export const LAVA = 7, KALT = 20;
export const MUSIC = { '': 'Keine', ...MUSIK_NAMEN };

export function newTerrain(w, d, ground = 0) { const n = (w + 1) * (d + 1); return { w, d, h: new Float32Array(n), c: new Uint8Array(n).fill(ground) }; }
export function newWorld(name, genre = 'leer', limit = null) {
  const s = limit ? Math.min(START, limit.maxW, limit.maxD) : START;
  return { v: 1, id: uid('w'), name, genre, created: Date.now(), updated: Date.now(), thumb: '',
    area: { x0: -s / 2, z0: -s / 2, w: s, d: s }, terrain: newTerrain(s, s), limit: limit ? { ...limit } : null,
    wege: {}, env: { sky: 'tag', fog: 1, water: null, waterKill: false, gravity: 1, music: '' },
    game: { lives: 3, time: 0, goal: '', next: '' }, vars: [], objs: [], bl: null, own: [], sounds: [] };
}
/* ---- Baufläche ---- */
export function limits(W) { const l = W.limit; return { maxW: Math.min(HARD_MAX, l ? l.maxW : HARD_MAX), maxD: Math.min(HARD_MAX, l ? l.maxD : HARD_MAX), maxObj: l && l.maxObj ? l.maxObj : 3000 }; }
/* side: 'x-','x+','z-','z+'; delta in Metern (negativ = verkleinern). Gibt false zurück, wenn die Grenze erreicht ist. */
export function resize(W, side, delta) {
  const a = W.area, t = W.terrain, L = limits(W), ax = side[0] === 'x';
  const now = ax ? a.w : a.d, up = delta > 0; /* große Schritte an der Grenze kürzen */ if (delta > 0) delta = Math.min(delta, (ax ? L.maxW : L.maxD) - now); else delta = Math.max(delta, STEP - now);
  const want = now + delta; if (up ? delta <= 0 : delta >= 0) return false;
  const neg = side[1] === '-', nw = ax ? want : a.w, nd = ax ? a.d : want, ox = ax && neg ? delta : 0, oz = !ax && neg ? delta : 0;
  const n = newTerrain(nw, nd);
  for (let z = 0; z <= nd; z++) for (let x = 0; x <= nw; x++) {
    const sx = Math.max(0, Math.min(t.w, x - ox)), sz = Math.max(0, Math.min(t.d, z - oz)), o = sz * (t.w + 1) + sx, i = z * (nw + 1) + x;
    n.h[i] = t.h[o]; n.c[i] = t.c[o];
  }
  W.terrain = n; W.area = { x0: a.x0 - ox, z0: a.z0 - oz, w: nw, d: nd }; return true;
}
export const inArea = (W, x, z, m = 0) => x >= W.area.x0 - m && z >= W.area.z0 - m && x <= W.area.x0 + W.area.w + m && z <= W.area.z0 + W.area.d + m;
export function heightAt(W, x, z) {
  const a = W.area, t = W.terrain, fx = Math.max(0, Math.min(a.w - 1e-4, x - a.x0)), fz = Math.max(0, Math.min(a.d - 1e-4, z - a.z0));
  const ix = Math.floor(fx), iz = Math.floor(fz), u = fx - ix, v = fz - iz, s = t.w + 1, i = iz * s + ix;
  const A = t.h[i], B = t.h[i + 1], C = t.h[i + s], D = t.h[i + s + 1];
  return u + v <= 1 ? A + (B - A) * u + (C - A) * v : D + (C - D) * (1 - u) + (B - D) * (1 - v);
}
/* ---- Admin-PIN: weiche Sperre, kein echter Schutz vor Profis ---- */
export async function pinHash(pin, salt) {
  const s = 'weltenbauer:' + salt + ':' + pin;
  if (globalThis.crypto && crypto.subtle) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return 'a' + [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 40); }
  let h = 5381; for (let r = 0; r < 500; r++) for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i) ^ r) >>> 0; return 'b' + h.toString(16);
}
/* ---- Umwandeln zum Speichern ---- */
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); };
const unb = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export function pack(W) { const t = W.terrain, q = new Int16Array(t.h.length); for (let i = 0; i < q.length; i++) q[i] = Math.round(t.h[i] * 100); return { ...W, terrain: { w: t.w, d: t.d, h: b64(new Uint8Array(q.buffer)), c: b64(t.c) } }; }
export function unpack(P) {
  if (!P || P.v !== 1 || !P.area || !P.terrain || !Array.isArray(P.objs)) throw new Error('Das ist keine Weltenbauer-Datei.');
  const w = P.terrain.w | 0, d = P.terrain.d | 0, n = (w + 1) * (d + 1); if (w < 1 || d < 1 || w > HARD_MAX || d > HARD_MAX || P.area.w !== w || P.area.d !== d) throw new Error('Die Baufläche in der Datei ist beschädigt.');
  const bytes = unb(P.terrain.h), c = unb(P.terrain.c); if (bytes.length !== n * 2 || c.length !== n) throw new Error('Das Gelände in der Datei ist beschädigt.');
  const q = new Int16Array(bytes.buffer), h = new Float32Array(n); for (let i = 0; i < n; i++) { h[i] = q[i] / 100; if (c[i] >= GROUNDS.length) c[i] = 0; }
  const num = (v, f) => Number.isFinite(+v) ? +v : f, v3 = (a, f) => [0, 1, 2].map(i => num(a && a[i], f));
  const rein = (L, tief) => L.filter(o => o && typeof o.m === 'string' && (!o.m.startsWith('grp/') || Array.isArray(o.teile) && o.teile.length && tief < 6)).map(o => { const q = { ...o, id: String(o.id || uid('o')), name: String(o.name || 'Objekt').slice(0, 40), p: v3(o.p, 0), r: v3(o.r, 0), s: v3(o.s, 1).map(x => Math.max(.02, Math.min(100, Math.abs(x)))) }; if (o.m.startsWith('grp/')) q.teile = rein(o.teile, tief + 1); else delete q.teile; return q; });
  const base = newWorld(String(P.name || 'Welt').slice(0, 60), GENRES[P.genre] ? P.genre : 'leer');
  const W = { ...base, ...P, name: base.name, genre: base.genre, env: { ...base.env, ...P.env }, game: { ...base.game, ...P.game }, wege: Object.fromEntries(Object.entries(P.wege && typeof P.wege === 'object' ? P.wege : {}).filter(([k, n]) => /^([A-Z]|W\d+)$/.test(k) && typeof n === 'string' && n.trim()).map(([k, n]) => [k, n.slice(0, 30)])), vars: Array.isArray(P.vars) ? P.vars.map(String) : [], own: Array.isArray(P.own) ? P.own : [], sounds: (Array.isArray(P.sounds) ? P.sounds : []).filter(s => s && /^snd\/[a-z0-9]+$/i.test(s.id)).map(s => ({ id: s.id, n: String(s.n || 'Klang').slice(0, 30), d: +s.d || 0 })),
    terrain: { w, d, h, c }, objs: rein(P.objs, 0) }; altWege(W); return W;
}
/* Alle Objekte samt den Teilen in Gruppen; alle benutzten Modelle (ohne die Gruppen selbst) */
export function* alleTeile(objs) { for (const o of objs) { yield o; if (Array.isArray(o.teile)) yield* alleTeile(o.teile); } }
export const modelle = objs => { const s = new Set(); for (const o of alleTeile(objs)) if (!o.m.startsWith('grp/')) s.add(o.m); return s; };
export const zahl = objs => { let n = 0; for (const o of alleTeile(objs)) if (!Array.isArray(o.teile)) n++; return n; };
export const newObj = (m, name, x, y, z, extra) => ({ id: uid('o'), m, name, p: [x, y, z], r: [0, 0, 0], s: [1, 1, 1], ...extra });

/* ---- Levels: wohin führen Tore und „nach dem Gewinnen weiter mit“? ---- */
const blk = function* (x) { for (; x && typeof x === 'object'; x = x.next && x.next.block) { yield x; for (const k in x.inputs || {}) yield* blk(x.inputs[k].block); } };
function* gates(W) { for (const o of [W, ...W.objs]) for (const h of o.bl && o.bl.blocks && Array.isArray(o.bl.blocks.blocks) ? o.bl.blocks.blocks : []) for (const b of blk(h)) if (b.type === 'g_level' && b.fields) yield b; }
export const linksOf = W => [...new Set([W.game.next, ...[...gates(W)].map(b => b.fields.W)].filter(Boolean))];
export function relink(W, map) { if (W.game.next) W.game.next = map[W.game.next] || ''; for (const b of gates(W)) if (b.fields.W) b.fields.W = map[b.fields.W] || ''; }
/* W und alle Welten, die man von dort erreicht (höchstens 20); get(id) liefert eine Welt oder null */
export async function chainOf(W, get) { const L = [W], seen = new Set([W.id]); for (let i = 0; i < L.length && L.length < 20; i++) for (const id of linksOf(L[i])) if (!seen.has(id) && L.length < 20) { seen.add(id); const X = await get(id); if (X) L.push(X); } return L; }
