import { D, K, bx, cy, bl, to, ex, pf, arc, at, mir, PI, TAU } from './proc-core.js';
const R = K.red, W = K.white, AS = 0x4a4d57, BK = K.black, rc = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];
// Kachel 8x8: Gras-Grundplatte, Asphalt-Polygone A (Oberkante .1), Randsteine C=[[poly,idx]] (Oberkante .14), Extras X
const tile = (A, C, X) => { bx(8, .06, 8, 0, 0, 0, K.grass, { v: .15 }); A.forEach(p => ex(p, .1, 0, 0, 0, AS, { v: .2 })); C.forEach(([p, i]) => ex(p, .14, 0, 0, 0, i % 2 ? W : R, { v: .05 })); X && X(); };
const T = (id, n, t, A, C, X) => D(id, n, 'strasse', 'strecke rennstrecke kachel ' + t, () => tile(A, C, X), { fx: 1, g: 0 });
const side = (x0, x1) => { const C = []; for (let j = 0; j < 8; j++) C.push([rc(x0, j - 4, x1, j - 3), j]); return C; };
const str = () => [...side(-3.5, -3), ...side(3, 3.5)];
const ds = () => { for (let j = 0; j < 4; j++) bx(.2, .005, 1, 0, .1, 2 * j - 3, W); };
const cr = (T3) => { const C = []; for (const sx of [-1, 1]) for (const sz of [-1, 1]) if (!T3 || sx > 0) C.push([rc(3 * sx, 3 * sz, 3.5 * sx, 4 * sz), 0], [rc(3.5 * sx, 3 * sz, 4 * sx, 3.5 * sz), 1]); return C; };
const ST = [[-3, -4], [3, -4], [3, -3], [4, -3], [4, 3], [3, 3], [3, 4], [-3, 4]];
T('strecke-gerade', 'Rennstrecke Gerade', 'gerade', [rc(-3, -4, 3, 4)], str(), ds);
T('strecke-start', 'Rennstrecke Start/Ziel', 'start ziel ziellinie', [rc(-3, -4, 3, 4)], str(), () => { for (let r = 0; r < 2; r++) for (let i = 0; i < 12; i++) bx(.5, .005, .5, -2.75 + i * .5, .1, r * .5 - .25, (i + r) % 2 ? W : BK, { v: .03 }); });
{ const C = [], a = i => PI / 2 + PI / 2 * i / 8; for (let i = 0; i < 8; i++) C.push([arc(4, -4, 7, 7.5, a(i), a(i + 1), 2), i]); for (let i = 0; i < 4; i++) C.push([arc(4, -4, .5, 1, PI / 2 + PI / 8 * i, PI / 2 + PI / 8 * (i + 1), 1), i]);
  T('strecke-kurve', 'Rennstrecke Kurve', 'kurve', [arc(4, -4, 1, 7, PI / 2, PI, 12)], C, () => { for (let i = 0; i < 4; i++) ex(arc(4, -4, 3.9, 4.1, PI / 2 + PI / 8 * i + .05, PI / 2 + PI / 8 * i + PI / 16, 1), .005, 0, .1, 0, W); }); }
T('strecke-kreuzung', 'Rennstrecke Kreuzung', 'kreuzung', [[[-3, -4], [3, -4], [3, -3], [4, -3], [4, 3], [3, 3], [3, 4], [-3, 4], [-3, 3], [-4, 3], [-4, -3], [-3, -3]]], cr());
T('strecke-t', 'Rennstrecke T-Stück', 't einmuendung', [ST], [...side(-3.5, -3), ...cr(1)], ds);
// Rampen: f(z) = Oberflächenhöhe, n Abschnitte, massiv; Randsteine folgen der Schräge
const RY = { r: [0, -PI / 2, 0] }, slope = (f, n, warn) => {
  for (let i = 0; i < n; i++) {
    const z0 = -4 + 8 * i / n, z1 = z0 + 8 / n, a = f(z0), b = f(z1);
    pf([[z0, 0], [z1, 0], [z1, b - .04], [z0, a - .04]], 6, 0, 0, 0, 0x9d9a94, RY);
    pf([[z0, a - .04], [z1, b - .04], [z1, b], [z0, a]], 6, 0, 0, 0, AS, { ...RY, v: .2 });
    for (const sx of [-3.25, 3.25]) pf([[z0, 0], [z1, 0], [z1, b + .04], [z0, a + .04]], .5, sx, 0, 0, i % 2 ? W : R, { ...RY, v: .05 });
    if (warn && i == n - 1) for (let k = 0; k < 6; k++) pf([[z0, a], [z1, b], [z1, b + .02], [z0, a + .02]], 1, k - 2.5, 0, 0, k % 2 ? BK : K.yellow, { ...RY, v: .03 });
  }
};
const rp = (id, n, t, f, k, w) => T(id, n, t, [], [], () => { bx(8, .06, 8, 0, 0, 0, K.grass, { v: .15 }); slope(f, k, w); });
rp('strecke-rampe', 'Rennstrecke Rampe', 'rampe absprung', z => .1 + (z + 4) / 8, 8);
rp('strecke-schanze', 'Rennstrecke Sprungschanze', 'schanze kicker sprung', z => { const t = (z + 4) / 8; return .1 + 2.1 * (.75 * t * t + .25 * t); }, 6, 1);
rp('strecke-steigung', 'Rennstrecke Steigung', 'steigung berg hoch', z => .1 + (z + 4) / 4, 8);
// Weitere Modelle
const M = (id, n, t, fn, f) => D(id, n, 'strasse', t, fn, f);
M('tempo-pfeil', 'Tempo-Pfeil', 'boost beschleuniger speed pad', () => {
  bx(3, .06, 4, 0, 0, 0, K.navy); [K.yellow, K.gold, K.orange].forEach((c, i) => ex([[-1.2, -.9], [0, -.3], [1.2, -.9], [1.2, -.5], [0, .1], [-1.2, -.5]], .02, 0, .06, i * 1.2 - .9, c, { v: .04 }));
}, { emissive: true });
M('oel-fleck', 'Ölfleck', 'oel fleck rutschig oil', () => {
  const P = Array.from({ length: 14 }, (_, i) => { const a = TAU * i / 14, r = 1.5 * (1 + .18 * Math.sin(3 * a + 1) + .1 * Math.cos(5 * a)); return [r * Math.cos(a), r * Math.sin(a) * .85]; });
  ex(P, .05, 0, 0, 0, 0x16151c, { v: .05 }); ex(P.map(p => [p[0] * .35 - .4, p[1] * .3 + .3]), .006, 0, .05, 0, 0x6a45a0, { v: .1 }); });
M('reifenstapel', 'Reifenstapel', 'reifen stapel barriere tire', () => [R, W, R].forEach((c, i) => to(.42, .18, 0, .18 + i * .36, 0, c, { m: 6, sg: 10 })));
M('pylone', 'Pylone', 'leitkegel kegel cone', () => {
  const r = y => .28 - .2464 * y / .74; bx(.7, .06, .7, 0, 0, 0, 0x2c2d33); cy(.28, .74, 0, .06, 0, K.orange, { t: .12 }); cy(r(.3) * 1.04, .16, 0, .36, 0, W, { t: r(.46) / r(.3), sg: 8 }); });
M('leitplanke', 'Leitplanke', 'leitplanke planke barriere guardrail', () => {
  for (const x of [-1.7, 0, 1.7]) bx(.12, .75, .12, x, 0, -.02, K.metal2);
  for (let i = 0; i < 8; i++) bx(.5, .3, .05, -1.75 + i * .5, .45, .07, i % 2 ? W : R); bx(4, .05, .08, 0, .72, .07, K.metal); });
M('tribuene', 'Tribüne', 'tribuene zuschauer publikum stadion', () => {
  const C = [R, K.yellow, K.blue, K.green, K.pink, K.orange];
  for (let i = 0; i < 5; i++) { const h = .7 * (i + 1), z = 2 - i; bx(8, h, 1, 0, 0, z, i % 2 ? K.stone : K.stone2); for (let j = 0; j < 7; j++) if ((i * 3 + j) % 7 != 5) bl(.3, .36, .3, j - 3, h + .3, z, C[(i * 3 + j * 5) % 6], { sg: 5, rg: 3 }); }
  for (const x of [-3.9, 3.9]) { bx(.2, 4.8, .2, x, 0, -2.4, K.metal2); bx(.2, 4.8, .2, x, 0, 2.4, K.metal2); }
  bx(8.4, .2, 5.4, 0, 4.8, 0, R, { t: [1, .9] }); });
M('start-ampel', 'Start-Ampel', 'ampel start portal lichter', () => {
  for (const x of [-3.25, 3.25]) bx(.5, 4.9, .6, x, 0, 0, K.dark); bx(7, .9, .8, 0, 4.1, 0, K.black);
  for (const x of [-1.5, 0, 1.5]) { bl(.4, .4, .1, x, 4.55, .4, K.dark); bl(.3, .3, .12, x, 4.55, .44, 0xff2a2a); } });
M('zielbogen', 'Zielbogen', 'ziel bogen portal ziellinie finish', () => {
  for (const x of [-3.6, 3.6]) for (let i = 0; i < 6; i++) bx(.8, .8, 1, x, i * .8, 0, i % 2 ? W : R);
  bx(8, 1.2, 1, 0, 4.8, 0, W); bx(8, .2, 1.04, 0, 4.8, 0, R); bx(8, .2, 1.04, 0, 5.8, 0, R); bx(6.4, .8, .04, 0, 5, .5, BK);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 16; i++) if ((i + r) % 2) bx(.4, .4, .02, -3 + i * .4, 5 + r * .4, .52, W, { v: .03 }); });
