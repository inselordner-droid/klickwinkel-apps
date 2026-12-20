/* Spielbare Vorlagen. Alles besteht aus normalen Objekten und Blöcken und lässt sich danach frei ändern.
   Jede Vorlage passt sich an die Admin-Grenze an; Zierde fällt weg, wenn zu wenige Objekte erlaubt sind. */
import { newWorld, newTerrain, newObj, heightAt, limits, uid } from './world.js';
import { J, stack, ws } from './blockdefs.js';
import { BEHX } from './behaviors.js';
const WANT = { leer: [40, 40], jump: [40, 110], shooter: [50, 50], race: [100, 80], strat: [50, 50] };
export const TMIN = { leer: [10, 10], jump: [20, 50], shooter: [40, 40], race: [60, 50], strat: [40, 40] };
const st = (...l) => stack(J('e_start'), ...l), P = '@player';
/* Blöcke eines fertigen Verhaltens, so beschriftet, dass die Schnell-Einstellungen sie wiedererkennen */
const beh = (id, stacks) => { const l = stacks || BEHX[id].mk(); l.forEach(s => { s.data = 'beh:' + id; }); return l; };
let seed = 7; const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };

function start(genre, name, limit, ground) {
  seed = 7; const W = newWorld(name, genre, limit), L = limits(W), w = Math.floor(Math.min(WANT[genre][0], L.maxW) / 10) * 10, d = Math.floor(Math.min(WANT[genre][1], L.maxD) / 10) * 10, [mw, md] = TMIN[genre];
  if (w < mw || d < md) throw new Error(`Diese Vorlage braucht mindestens ${mw} × ${md} Meter. Setze die Grenze höher oder nimm die leere Welt.`);
  W.area = { x0: -w / 2, z0: -d / 2, w, d }; W.terrain = newTerrain(w, d, ground || 0);
  const deco = new Set(), B = { W, w, d,
    put(m, n, x, y, z, e = {}) { const { b, c, ...r } = e, o = newObj(m, n, +x.toFixed(2), +y.toFixed(2), +z.toFixed(2), r); if (typeof o.r === 'number') o.r = [0, o.r, 0]; if (typeof o.s === 'number') o.s = [o.s, o.s, o.s]; if (b) o.bl = ws(...b); W.objs.push(o); if (c) deco.add(o.id); return o; },
    deko(m, x, z, e = {}) { return B.put(m, 'Deko', x, heightAt(W, x, z) - .03, z, { r: rnd(360), ...e, c: 1 }); },
    text(t, x, y, z, e) { return B.put('sys/text', 'Schild', x, y, z, { text: t, r: 180, ...e }); },
    weg(l, w = 'A') { l.forEach((p, i) => B.put('sys/weg', 'Weg ' + w + ' ' + (i + 1), p[0], heightAt(W, p[0], p[1]) + .05, p[1], { weg: w, nr: i + 1 })); },
    ter(f) { const t = W.terrain; for (let z = 0; z <= d; z++) for (let x = 0; x <= w; x++) { const i = z * (w + 1) + x, r = f(x - w / 2, z - d / 2, t.h[i], t.c[i]); if (r) { t.h[i] = r[0]; t.c[i] = r[1]; } } },
    done() { const m = L.maxObj; if (W.objs.length > m) W.objs = W.objs.filter((o, i) => !deco.has(o.id)); if (W.objs.length > m) throw new Error(`Diese Vorlage braucht mindestens ${W.objs.length} Objekte. Setze die Grenze höher oder nimm die leere Welt.`); return W; } };
  return B;
}

/* ---- Jump'n'Run: Inselweg über dem Wasser ---- */
function jump(name, limit) {
  const B = start('jump', name, limit, 2), { W, w, d } = B, z0 = -d / 2, z1 = d / 2;
  Object.assign(W.env, { sky: 'tag', water: -1, waterKill: 'w', music: 'heiter', fog: .6 }); W.game.goal = 'Erreiche das Zieltor und sammle Münzen!';
  B.ter((x, z) => [-4 + Math.sin(x * .3) * .4 + Math.cos(z * .23) * .5, 2]);
  const tile = (art, g, x, top, z, e) => B.put(`proc/kachel-${art}-${g}`, 'Plattform', x, top - 1, z, e), coin = (x, y, z) => B.put('proc/muenze', 'Münze', x, y + .5, z, { b: beh('coin') });
  const tree = (m, x, y, z, s = 1) => B.put(m, 'Deko', x, y, z, { r: rnd(360), s, c: 1 }); let z = z0 + 1, top = 0;
  /* Start */
  tile('gras', 8, 0, 0, z + 4); tree('proc/baum-rund', -2.9, 0, z + 1.6, .8); tree('proc/busch-blumen', 3, 0, z + 2, .7); tree('proc/blume-rot', 3, 0, z + 5.5); tree('proc/blume-gelb', -3.2, 0, z + 5);
  B.put('figuren/knight', 'Held', 0, 0, z + 2.5, { b: beh('held') });
  B.put('proc/wegweiser', 'Wegweiser', -2.2, 0, z + 6.4, { r: 180, b: beh('talk', [stack(J('e_near', { O: P, D: 3 }), J('l_say', { T: 'Leertaste = springen. In der Luft geht es noch einmal!', S: 4 }))]) }); z += 8;
  const parts = [
    [13.5, () => { [[0, .4], [1.2, 1], [-1, 1.6]].forEach(([x, h], i) => { const q = z + 2.5 + i * 4.3; tile('gras', 2, x, h, q); coin(x, h, q); }); top = 1.6; }],
    [10, () => { tile('gras', 8, 0, 1.2, z + 5.5); B.put('proc/schleim-gruen', 'Schleim', 0, 1.2, z + 6, { r: 90, b: beh('patrol') }); coin(-2.5, 1.2, z + 4); coin(2.5, 1.2, z + 4); coin(0, 1.2, z + 8.5); tree('proc/pilz-gross', -3, 1.2, z + 8); tree('proc/busch-rund', 3, 1.2, z + 8.4, .7); top = 1.2; }],
    [10.5, () => { B.put('proc/plattform-beweglich', 'Fähre', 0, .8, z + 2.2, { b: beh('move', [st(J('c_ever', { DO: [J('m_move', { M: 6, D: 'f', S: 2.6 }), J('c_wait', { S: .8 }), J('m_move', { M: 6, D: 'b', S: 2.6 }), J('c_wait', { S: .8 })] }))]) }); coin(0, 2.2, z + 5.2); }],
    [9.5, () => { tile('stein', 8, 0, 1.2, z + 4.5); B.put('proc/checkpoint-fahne', 'Speicherpunkt', 0, 1.2, z + 2.2, { b: beh('check') }); B.put('proc/trampolin', 'Trampolin', 0, 1.2, z + 6.4, { b: beh('tramp') }); B.put('proc/pfeil-schild', 'Pfeil', 2, 1.2, z + 6.6, { c: 1 }); tree('proc/kristall-blau', 3, 1.2, z + 3, .7); }],
    [8.5, () => { tile('stein', 8, 0, 4.4, z + 4.6); coin(0, 4.4, z + 2.4); B.put('proc/stachelfalle', 'Stacheln', -1, 4.4, z + 5, { b: beh('spikes') }); B.put('proc/stachelfalle', 'Stacheln', 1, 4.4, z + 5, { b: beh('spikes') }); coin(-3, 4.4, z + 5); coin(3, 4.4, z + 5); B.put('proc/herz-rot', 'Herz', 0, 4.9, z + 7.4, { b: beh('heart') }); }],
    [11.5, () => { [0, 1.6, 0].forEach((x, i) => { tile('zucker', 2, x, 4 - i * .6, z + 2.6 + i * 3.5, { name: 'Bröckel-Plattform', b: beh('fall') }); coin(x, 4 - i * .6, z + 2.6 + i * 3.5); }); }],
    [9.5, () => { tile('schnee', 8, 0, 2.2, z + 4.6); B.put('proc/saege', 'Säge', 2.5, 2.2, z + 4.6, { s: .7, b: beh('spikes', [st(J('c_ever', { DO: [J('m_move', { M: 5, D: 'r', S: 1.6 }), J('m_move', { M: 5, D: 'l', S: 1.6 })] })), stack(J('e_touch', { O: P }), J('g_hurt', { O: P, N: 1 }))]) }); tree('proc/tanne-schnee', -3, 2.2, z + 7.4, .7); coin(0, 2.2, z + 7); coin(-1.5, 2.2, z + 7); coin(1.5, 2.2, z + 7); }],
    [9.5, () => { tile('sand', 8, 0, 2.2, z + 5); B.put('proc/schleim-rot', 'Roter Schleim', 0, 2.2, z + 6.5, { r: 180, b: beh('chase', [st(J('b_enemy', { A: 'j', V: 2.5, S: 7 })), stack(J('e_dead'), J('g_score', { N: 10 }))]) }); tree('proc/palme', -3, 2.2, z + 7.6, .8); tree('proc/kaktus', 3, 2.2, z + 3, .8); coin(2.6, 2.2, z + 6.4); }]];
  for (const [len, f] of parts) { if (z + len + 10 > z1) break; f(); z += len; }
  /* Ziel */
  const g = Math.min(z + 5.6, z1 - 4); const before = B.W.objs.filter(o => o.name.includes('lattform')).at(-1), h = before ? Math.min(2.2, before.p[1] + 1) : 0; tile('gras', 8, 0, h, g);
  B.put('proc/ziel-tor', 'Zieltor', 0, h, g + 1.5, { b: beh('goal') }); tree('proc/baum-kirsche', -3, h, g + 2.6, .7); tree('proc/baum-kirsche', 3, h, g + 2.6, .7); tree('proc/blume-rosa', 2.6, h, g - 1.5); tree('proc/blume-blau', -2.6, h, g - 1.5);
  /* Zierde im Meer */
  for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, x = s * rnd(9, w / 2 - 3), q = z0 + 6 + (d - 12) * i / 11, m = ['proc/insel', 'proc/fels-gross', 'proc/insel', 'proc/wolke'][i % 4]; if (w >= 30) B.put(m, 'Deko', x, m.endsWith('insel') ? rnd(-3, 1) : m.endsWith('wolke') ? rnd(7, 11) : -3, q, { r: rnd(360), c: 1 }); }
  return B.done();
}

/* ---- Ego-Shooter: Ruine bei Nacht ---- */
function shooter(name, limit) {
  const B = start('shooter', name, limit, 8), { W, w, d } = B, X = w / 2, Z = d / 2;
  Object.assign(W.env, { sky: 'abend', music: 'geheim', fog: 1 }); W.game.lives = 8; W.game.goal = 'Besiege alle Gegner in der Ruine!';
  B.ter((x, z) => { const e = Math.max(Math.abs(x) - (X - 5), Math.abs(z) - (Z - 5)); return [e > 0 ? Math.min(4, e * 1.3) : 0, e > 0 ? 8 : (Math.abs(x) < 3.5 || Math.abs(z) < 3.5) ? 5 : (Math.hypot(x, z) < 9 ? 3 : 0)]; });
  const wall = (x, z, r = 0, m = 'proc/wand') => B.put(m, 'Mauer', x, 0, z, { r }), box = (x, z, y = 0) => B.put('proc/kiste', 'Kiste', x, y, z, { r: rnd(-8, 8), s: 1.25 });
  B.put('figuren/rogue', 'Du', 0, 0, -Z + 7, { b: beh('fps') });
  B.put('sys/zone', 'Spielregel', -X + 2, 0, -Z + 2, { b: [st(J('l_title', { T: 'Besiege alle Gegner!', S: 2.5 }), J('c_wait', { S: 1 }), J('c_waitu', { C: J('o_cmp', { A: J('f_count', { O: '@foe' }), O: '=', B: 0 }) }), J('g_win'))] });
  /* Ruine in der Mitte mit vier Eingängen */
  for (const s of [-1, 1]) { wall(-6, s * 8); wall(6, s * 8); wall(-2.6 * 0 + s * 8, -6, 90); wall(s * 8, 6, 90, 'proc/wand-fenster'); for (const t of [-1, 1]) { B.put('proc/saeule', 'Säule', s * 8, 0, t * 8, { s: 1.15 }); B.put('proc/saeule', 'Säule', s * 3.4, 0, t * 3.4); } }
  B.put('proc/lagerfeuer', 'Feuer', 0, 0, 0, { c: 1 });
  /* Deckung */
  [[-5, -14], [5.4, -13], [-13, -4], [13.4, 3.6], [4.8, 13.6], [-11.6, 11]].forEach(([x, z], i) => { if (Math.abs(x) < X - 6 && Math.abs(z) < Z - 5) { box(x, z); box(x + 1.4, z + .1); if (i % 2) box(x + .6, z, 1.3); } });
  B.put('proc/fass', 'Fass', -2.6, 0, -12, { b: beh('break') }); B.put('proc/fass', 'Fass', 2.8, 0, -11, { b: beh('break') });
  B.put('proc/munition-kiste', 'Munition', 0, 0, 5, { b: beh('ammo') }); B.put('proc/munition-kiste', 'Munition', -12, 0, 8, { b: beh('ammo') }); B.put('proc/erste-hilfe', 'Erste Hilfe', 12, 0, -6, { b: beh('heart') }); B.put('proc/erste-hilfe', 'Erste Hilfe', 0, 0, 12, { b: beh('heart') });
  const foe = (m, n, x, z, id, f) => B.put(m, n, x, 0, z, { r: 180, b: beh(id, [st(J('b_enemy', f)), stack(J('e_dead'), J('g_score', { N: 10 }))]) });
  const jag = { A: 'j', V: 3, S: 11, H: 2 }, sch = { A: 's', V: 2, S: 16, H: 3 };
  foe('skelette/skeleton_minion', 'Skelett', -5, -3, 'chase', jag); foe('skelette/skeleton_minion', 'Skelett', 5, -3, 'chase', jag); foe('skelette/skeleton_minion', 'Skelett', 0, 3, 'chase', jag);
  foe('skelette/skeleton_mage', 'Skelett-Magier', -12, 5, 'shooter', sch); foe('skelette/skeleton_mage', 'Skelett-Magier', 12, 9, 'shooter', sch); foe('proc/auge-monster', 'Flugauge', 0, 10, 'flyer', { A: 'f', V: 3, S: 14, H: 2 });
  foe('skelette/skeleton_warrior', 'Skelett-Krieger', 0, 15 < Z - 5 ? 14.5 : 12, 'chase', { A: 'j', V: 2.5, S: 12, H: 8, D: 2 });
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, x = Math.cos(a) * (X - 2.5) * 1.05, z = Math.sin(a) * (Z - 2.5) * 1.05; B.deko(['proc/baum-tot', 'proc/tanne-gross', 'proc/tanne-klein', 'proc/fels-gross'][i % 4], Math.max(-X + 1.5, Math.min(X - 1.5, x)), Math.max(-Z + 1.5, Math.min(Z - 1.5, z))); }
  for (let i = 0; i < 14; i++) { const x = rnd(-X + 7, X - 7), z = rnd(-Z + 7, Z - 7); if (Math.abs(x) > 5 && Math.hypot(x, z) > 12) B.deko(['proc/gras-hoch', 'proc/fels-klein', 'proc/pilz-gruppe'][i % 3], x, z); }
  for (const [x, z] of [[-4, -8.9], [4, -8.9], [-4, 8.9], [4, 8.9]]) B.put('proc/fackel', 'Fackel', x, 0, z, { c: 1 });
  return B.done();
}

/* geschlossene Kurve durch Punkte (Catmull-Rom) */
function loop(p, n) { const o = [], N = p.length; for (let i = 0; i < N; i++) for (let k = 0; k < n; k++) { const t = k / n, a = p[(i + N - 1) % N], b = p[i], c = p[(i + 1) % N], e = p[(i + 2) % N], f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * t * t * t); o.push([f(0), f(1)]); } return o; }
const toLine = (l, x, z, zu) => { let b = 1e9, at = 0; const N = l.length; for (let i = 0; i < (zu ? N : N - 1); i++) { const p = l[i], q = l[(i + 1) % N], dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1))), k = Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t); if (k < b) { b = k; at = i; } } return [b, at]; };

/* ---- Rennspiel: Rundkurs durch grüne Hügel ---- */
function race(name, limit) {
  const B = start('race', name, limit, 0), { W, w, d } = B, a = w / 100, b = d / 80, BR = 5.2;
  Object.assign(W.env, { sky: 'tag', music: 'tempo', fog: .5 }); W.game.goal = 'Fahre 3 Runden und werde Erster!';
  const L = loop([[-40, -4], [-38, 22], [-22, 32], [-8, 20], [8, 12], [22, 26], [37, 24], [41, 4], [30, -8], [34, -24], [18, -32], [-4, -26], [-24, -32], [-39, -24]].map(p => [p[0] * a, p[1] * b]), 10);
  B.ter((x, z) => { const [k] = toLine(L, x, z, true), edge = Math.max(Math.abs(x) - (w / 2 - 4), Math.abs(z) - (d / 2 - 4)); if (k < BR) return [0, 6]; if (k < BR + 1) return [0, 2]; const r = Math.min(1, (k - BR - 1) / 6); return [Math.max(0, r * (1.6 + Math.sin(x * .17) * 1.5 + Math.cos(z * .21) * 1.3)) + (edge > 0 && k > 7 ? edge * .5 : 0), 0]; });
  B.weg(L.filter((_, i) => i % 4 === 0)); const dir = i => { const p = L[(i + L.length - 1) % L.length], q = L[(i + 1) % L.length]; return Math.atan2(q[0] - p[0], q[1] - p[1]) * 180 / Math.PI; };
  const at = (i, s, v = 0) => { const p = L[i % L.length], r = dir(i) * Math.PI / 180; return [p[0] - Math.cos(r) * s + Math.sin(r) * v, p[1] + Math.sin(r) * s + Math.cos(r) * v, dir(i)]; };
  /* Aufstellung hinter der Startlinie */
  const S = 3, gate = at(S, 0); B.put('proc/zielbogen', 'Start und Ziel', gate[0], 0, gate[1], { r: gate[2], s: [1.35, 1, 1], b: beh('lap') });
  const car = (m, n, s, v, bl) => { const p = at(S, s, v); return B.put(m, n, p[0], 0, p[1], { r: p[2], s: .8, b: bl }); };
  const sm = Math.min(a, b) < .85; car('proc/rennauto-rot', 'Dein Auto', -1.9, -5, beh('car', [st(J('p_car', sm ? { V: 18, A: 12 } : {}))]));
  [['blau', 1.9, -5, 14], ['gelb', -1.9, -11, 13], ['gruen', 1.9, -11, 15]].forEach(([c, s, v, t]) => car('proc/rennauto-' + c, 'Gegner ' + c[0].toUpperCase() + c.slice(1), s, v, beh('racer', [st(J('b_racer', { W: 'A', V: sm ? t * .75 : t }))])));
  /* Kontrollpunkte (unsichtbar), Turbo, Deko */
  [.26, .5, .76].forEach((f, n) => { const p = at(Math.round(L.length * f), 0); B.put('sys/zone', 'Kontrollpunkt ' + (n + 1), p[0], 0, p[1], { r: p[2], s: [6, 2, 1], b: beh('cp') }); });
  [.17, .62, .88].forEach(f => { const p = at(Math.round(L.length * f), 0); B.put('proc/tempo-pfeil', 'Turbo', p[0], .02, p[1], { r: p[2], b: beh('turbo') }); });
  for (let i = 0; i < L.length; i += 7) { const s = i % 2 ? 1 : -1, p = at(i, s * (BR + 1.2)); if (toLine(L, p[0], p[1], true)[0] > BR + .6) B.put(i % 3 ? 'proc/reifenstapel' : 'proc/pylone', 'Streckenrand', p[0], 0, p[1], { r: p[2], c: 1 }); }
  const t1 = at(8, -(BR + 6.5)); if (toLine(L, t1[0], t1[1], true)[0] > BR + 3 && Math.abs(t1[0]) < w / 2 - 3) B.put('proc/tribuene', 'Tribüne', t1[0], 0, t1[1], { r: t1[2] + 90, s: .9, c: 1 });
  let n = 0; for (let i = 0; i < 400 && n < 46; i++) { const x = rnd(-w / 2 + 2, w / 2 - 2), z = rnd(-d / 2 + 2, d / 2 - 2); if (toLine(L, x, z, true)[0] < BR + 3.5) continue; n++; B.deko(['proc/baum-rund', 'proc/tanne-gross', 'proc/baum-eiche', 'proc/busch-rund', 'proc/fels-mittel', 'proc/baum-hoch'][n % 6], x, z, { s: rnd(.8, 1.2) }); }
  const f = [[0, 2]].find(([x, z]) => toLine(L, x, z, true)[0] > 9); if (f) B.deko('proc/windmuehle', f[0], f[1], { r: 20 });
  return B.done();
}

/* ---- Strategie: Türme bauen und den Kristall schützen ---- */
function strat(name, limit) {
  const B = start('strat', name, limit, 0), { W, w, d } = B, a = (w - 6) / 44, b = (d - 6) / 44;
  Object.assign(W.env, { sky: 'tag', music: 'abenteuer', fog: .3 }); W.game.lives = 10; W.game.goal = 'Baue Türme und schütze den Kristall!';
  const pts = [[-21, -14], [-8, -14], [-2, -10], [-3, -2], [-12, 1], [-15, 8], [-9, 14], [2, 13], [8, 6], [10, -2], [17, -3], [18, 6], [17, 14]].map(p => [p[0] * a, p[1] * b]);
  B.ter((x, z) => { const [k] = toLine(pts, x, z), e = Math.max(Math.abs(x) - (w / 2 - 3), Math.abs(z) - (d / 2 - 3)), hill = Math.max(0, k - 6) * .16 * (1 + Math.sin(x * .5) * Math.cos(z * .4)); return [k < 1.7 ? 0 : Math.max(0, e) * .7 * (k > 3 ? 1 : 0) + hill, k < 1.6 ? 5 : k > 9 ? 8 : 0]; });
  B.weg(pts); const E = pts.at(-1);
  B.put('sys/zone', 'Spielleitung', 2 * a, 0, 3 * b, { b: [...beh('strat', [st(J('p_strat', { H: 26, G: 150 }))]), ...beh('waves', [st(
    J('c_wait', { S: 8 }), J('l_title', { T: 'Welle 1', S: 1.5 }), J('b_wave', { N: 6, O: 'Vorlage Schleim', W: 'A', T: 1.6, V: 2 }), J('c_wait', { S: 10 }),
    J('l_title', { T: 'Welle 2', S: 1.5 }), J('b_wave', { N: 8, O: 'Vorlage Skelett', W: 'A', T: 1.4, V: 2.2 }), J('c_wait', { S: 12 }),
    J('l_title', { T: 'Welle 3', S: 1.5 }), J('b_wave', { N: 14, O: 'Vorlage Schleim', W: 'A', T: .8, V: 2.6 }), J('b_wave', { N: 6, O: 'Vorlage Skelett', W: 'A', T: 1.2, V: 2.2 }), J('c_wait', { S: 10 }),
    J('l_title', { T: 'Der Boss kommt!', S: 2 }), J('b_wave', { N: 1, O: 'Vorlage Boss', W: 'A', T: 1, V: 1.4 }), J('c_waitu', { C: J('o_cmp', { A: J('f_count', { O: '@foe' }), O: '=', B: 0 }) }), J('g_win'))])] });
  /* Vorlagen: stehen am Rand bereit und werden im Spiel kopiert */
  const tpl = (m, n, i, bl, s = 1) => B.put(m, n, -w / 2 + 3 + i * 3.6, 0, d / 2 - 2.5, { tpl: true, s, b: bl }), foe = (H, g, D = 1) => [st(J('b_enemy', { A: 'p', H, D })), stack(J('e_dead'), J('g_gold', { N: g }), J('g_score', { N: g }))];
  tpl('proc/turm-pfeil', 'Pfeilturm', 1, beh('tower', [st(J('b_tower', { R: 9, D: 1, T: 1.6, A: 'p' }))]), .75); tpl('proc/turm-kanone', 'Kanonenturm', 2, beh('tower', [st(J('b_tower', { R: 8, D: 3, T: .6, A: 'k' }))]), .75); tpl('proc/turm-zauber', 'Zauberturm', 3, beh('tower', [st(J('b_tower', { R: 10, D: 1, T: 1, A: 'z' }))]), .75);
  tpl('proc/schleim-lila', 'Vorlage Schleim', 4, foe(3, 8)); tpl('skelette/skeleton_minion', 'Vorlage Skelett', 5, foe(6, 12)); tpl('proc/boss-monster', 'Vorlage Boss', 6, foe(60, 100), .8);
  /* Bauplätze neben dem Weg */
  const site = { O1: 'Pfeilturm', G1: 50, O2: 'Kanonenturm', G2: 90, O3: 'Zauberturm', G3: 70 };
  [[-13, -10.4], [-6, -17.4], [1.8, -9], [-7, -4], [-11, 5], [-12.5, 17], [-3.5, 9.6], [5.4, 14.5], [4.4, 3], [13, 1.4], [13.6, -7]].forEach(([x, z], i) => { const X = x * a, Z = z * b; let [k, at] = toLine(pts, X, Z), px = X, pz = Z; if (k < 2.9) { const p = pts[at], q = pts[at + 1] || p, l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l, nz = (q[0] - p[0]) / l, s = (X - p[0]) * nx + (Z - p[1]) * nz >= 0 ? 1 : -1; px += nx * s * (2.9 - k); pz += nz * s * (2.9 - k); } B.put('proc/platte-rund', 'Bauplatz ' + (i + 1), px, heightAt(W, px, pz) - .05, pz, { s: [.62, .5, .62], col: '#E8C27A', b: beh('site', [st(J('b_site', site))]) }); });
  B.put('proc/basis-kristall', 'Kristall', E[0], 0, E[1], { b: beh('base') });
  B.put('proc/goldmine', 'Goldmine', 4 * a, heightAt(W, 4 * a, -15 * b), -15 * b, { s: .7, r: 180, b: beh('mine') });
  [['figuren/knight', 'Ritter', 13.5, 11], ['figuren/barbarian', 'Barbarin', 14, 13.5], ['figuren/mage', 'Magierin', 13.5, 16]].forEach(([m, n, x, z], i) => B.put(m, n, x * a, heightAt(W, x * a, z * b), z * b, { r: -90, b: beh('unit', [st(J('b_unit', { V: 4.5, D: [2, 3, 1][i], H: 12 }))]) }));
  let n = 0; const sites = W.objs.filter(o => o.name.startsWith('Bauplatz')); for (let i = 0; i < 300 && n < 38; i++) { const x = rnd(-w / 2 + 1.5, w / 2 - 1.5), z = rnd(-d / 2 + 1.5, d / 2 - 5); if (toLine(pts, x, z)[0] < 4.6 || sites.some(o => Math.hypot(o.p[0] - x, o.p[2] - z) < 3.4) || Math.hypot(x - 4 * a, z + 15 * b) < 5.5) continue; n++; B.deko(['proc/tanne-klein', 'proc/baum-rund', 'proc/fels-mittel', 'proc/tanne-gross', 'proc/busch-beeren', 'proc/pilz-gruppe'][n % 6], x, z, { s: rnd(.7, 1) }); }
  return B.done();
}

export function makeTemplate(genre, name, limit) {
  const W = { jump, shooter, race, strat }[genre]?.(name, limit) || newWorld(name, 'leer', limit); W.id = uid('w');
  for (const o of W.objs) if (o.bl) for (const b of o.bl.blocks.blocks) for (const f of vars(b)) if (!W.vars.includes(f)) W.vars.push(f);
  return W;
}
function vars(b) { const s = JSON.stringify(b), o = []; for (const m of s.matchAll(/"type":"v_[a-z]+"[^}]*?"fields":\{"V":"([^"]+)"/g)) o.push(m[1]); return o; }
