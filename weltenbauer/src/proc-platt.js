import { D, K, bx, cy, bl, hs, to, lt, pf, ex, at, mir, rad, PI, TAU, ngon } from './proc-core.js';
const P = 'plattformen', Q = n => ((n * 7919 + 13) % 97) / 97;
const ch = (w, h, d, s, x, y, z, c, o) => { const e = 1 - 2 * s / Math.min(w, d), R = .70711; lt([[0, 0], [R * e, 0], [R, s], [R, h - s], [R * e, h], [0, h]], 4, x, y, z, c, { ...o, a: PI / 4, s: [w, 1, d] }); };
// ---- Kacheln: [Körper, Haube, Tropfkante] ----
const MT = { gras: [0x8b5a34, K.grass, K.grass2, 'Gras'], stein: [K.stone2, 0x969ba5, 0, 'Stein'], schnee: [K.ice, K.snow, K.snow, 'Schnee'], sand: [K.sand2, K.sand, 0, 'Sand'], zucker: [0xfff0c8, K.candy, K.white, 'Zucker'], lava: [0x2a1c25, 0x4a3640, 0, 'Lava'] };
const tile = (m, W) => {
  const [bd, cp, dr] = MT[m], h = W / 2;
  ch(W - .06, .7, W - .06, .04, 0, 0, 0, bd); ch(W, .3, W, .05, 0, .6, 0, cp);
  const k = dr ? Math.max(2, W > 4 ? 5 : W * .75 | 0) : 0, hw = h - .07, sg = 2 * hw / (k || 1);
  for (let s = 0; k && s < 4; s++) at([0, 0, 0], [0, s * PI / 2, 0], 1, () => {
    const A = [[hw, .7], [hw, .6]]; for (let i = k - 1; i >= 0; i--) A.push([-hw + i * sg + sg / 2, .5 - .14 * Q(i * 3 + s * 5 + W)], [-hw + i * sg, .6]);
    A.push([-hw, .7]); pf(A, .07, 0, 0, h - .035, dr);
  });
  const c = f => { for (let i = 0; i < W; i++) for (let j = 0; j < W; j++) f(-h + i + .5, -h + j + .5, i, j, Q(i * 11 + j * 7 + W)); };
  if (m == 'gras') c((x, z, i, j, q) => (W < 3 || (i + j) % 2 == 0) && cy(.2, .1, x + (q - .5) * .4, .9, z + (q * 7 % 1 - .5) * .4, i % 2 ? K.leafL : K.leaf, { t: 0, sg: 4 }));
  if (m == 'stein') { const u = W < 3 ? 1 : 2; for (let i = 0; i < W / u; i++) for (let j = 0; j < W / u; j++) bx(u - .14, .1, u - .14, -h + (i + .5) * u, .9, -h + (j + .5) * u, K.stone, { t: .94 }); }
  if (m == 'schnee') c((x, z, i, j) => (W < 3 || (i + 2 * j) % 3 == 0) && hs(.6, .1, .5, x, .9, z, K.white, { sg: 6, rg: 1 }));
  if (m == 'sand') for (let r = 0; r < W; r++) for (const s of [-1, 1]) bx(W * .45 - .15, .1, .18, s * W * .23, .9, -h + .5 + r + s * .14 * (r % 2 ? 1 : -1), K.sand2, { t: [1, .5] });
  if (m == 'zucker') c((x, z, i, j, q) => (W < 3 || (i + (W > 4 ? 2 : 1) * j) % (W > 4 ? 3 : 2) == 0) && bx(.24, .1, .08, x + (q - .5) * .5, .9, z + (q * 5 % 1 - .5) * .5, [K.blue, K.yellow, K.green, K.white, K.purple][(i * 3 + j) % 5], { r: [0, q * 6, 0] }));
  if (m == 'lava') for (let i = 0, n = W * 2; i < n; i++) bx(.6 + Q(i) * .8, .1, .13, (Q(i * 3 + 1 + W) - .5) * (W - 1.4), .9, (Q(i * 7 + 4 + W) - .5) * (W - 1.4), K.lavaG, { r: [0, Q(i * 5 + W) * PI, 0], c2: K.yellow });
};
for (const m in MT) for (const W of [2, 4, 8]) D(`kachel-${m}-${W}`, `Kachel ${MT[m][3]} ${W}×${W}`, P, `kachel platte boden ${m} ${MT[m][3].toLowerCase()} tile block ${W}`, () => tile(m, W), { fx: 1 });
// ---- Sonstige ----
D('plattform-beweglich', 'Bewegliche Plattform', P, 'plattform beweglich lift warnung moving platform', () => {
  ch(2.96, .38, 2.96, .04, 0, 0, 0, K.yellow);
  for (let s = 0; s < 4; s++) at([0, 0, 0], [0, s * PI / 2, 0], 1, () => {
    for (let i = 0; i < 6; i += 2) bx(.3, .26, .04, -1.25 + i * .5, .06, 1.48, K.black);
    ex([[-.8, -.15], [.1, -.15], [.1, -.4], [.8, 0], [.1, .4], [.1, .15], [-.8, .15]], .02, 0, .38, 1.05, K.black, { s: [.7, 1, .7] });
  });
});
D('trampolin', 'Trampolin', P, 'trampolin sprung federn trampoline bounce', () => {
  to(1, .1, 0, .6, 0, K.blue, { sg: 14 }); cy(.97, .05, 0, .56, 0, K.red, { sg: 14, c2: K.orange }); cy(.5, .07, 0, .56, 0, K.blue, { sg: 14, t: .9 });
  rad(12, () => cy(.03, .2, 1, .45, 0, K.metal, { sg: 5 }));
  for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; cy(.08, .52, .72 * Math.cos(a), 0, .72 * Math.sin(a), K.metal2); bx(.3, .06, .3, .72 * Math.cos(a), 0, .72 * Math.sin(a), K.dark); }
});
D('stachelfalle', 'Stachelfalle', P, 'stachel falle spikes trap spitzen hindernis', () => {
  ch(2, .15, 2, .03, 0, 0, 0, K.dark);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) cy(.12, .32, -.75 + i * .5, .15, -.75 + j * .5, K.red, { t: 0, sg: 5, c2: K.metal });
});
D('saege', 'Kreissäge', P, 'säge kreissäge sägeblatt saw blade hindernis', () => {
  const n = 18, A = []; for (let i = 0; i < n; i++) { const a = i * TAU / n, b = a + TAU / n * .85; A.push([Math.cos(a), Math.sin(a)], [.82 * Math.cos(b), .82 * Math.sin(b)]); }
  pf(A, .1, 0, 1.15, 0, K.metal, { c2: 0xdfe5ec }, [ngon(.5, 10)]);
  cy(.42, .12, 0, 1.15, -.06, K.metal2, { r: [PI / 2, 0, 0], sg: 10 }); cy(.26, .22, 0, 1.15, -.06, K.red, { r: [PI / 2, 0, 0], sg: 10 }); cy(.12, .3, 0, 1.15, .1, K.red, { r: [PI / 2, 0, 0], sg: 6 });
  bx(.3, 1.1, .2, 0, .12, -.17, K.dark); bx(2.5, .12, .8, 0, 0, -.1, K.dark);
  for (const x of [-1.1, -.85, .85, 1.1]) pf([[-.12, 0], [.12, 0], [0, .35]], .6, x, .12, -.1, K.grey);
});
const fahne = (cols, rows, f, c1) => {
  cy(.35, .12, 0, 0, 0, K.stone2, { sg: 8 }); cy(.05, 3, 0, .1, 0, K.metal); bl(.1, .1, .1, 0, 3.15, 0, K.gold);
  const w = 1.5 / cols, hh = .9 / rows; for (let i = 0; i < cols; i++) for (let r = 0; r < rows; r++) bx(w + .01, hh, .04, .1 + (i + .5) * w, 2.95 - (r + 1) * hh + .04 * Math.sin(i * 1.2), .09 * Math.sin(i * 1.3), f(i, r) ? c1[0] : c1[1]);
};
D('checkpoint-fahne', 'Checkpoint-Fahne', P, 'checkpoint fahne flagge speicherpunkt flag', () => fahne(6, 2, (i, r) => (i + r) % 2, [K.yellow, K.orange]));
D('ziel-fahne', 'Zielfahne', P, 'ziel fahne flagge schachbrett ziel finish flag', () => fahne(6, 4, (i, r) => (i + r) % 2, [K.black, K.white]));
D('ziel-tor', 'Zieltor', P, 'ziel tor bogen schachbrett finish gate', () => {
  mir(() => { for (let i = 0; i < 4; i++) bx(.4, .85, .4, 1.8, i * .85, 0, i % 2 ? K.white : K.red); });
  bx(4, .6, .4, 0, 3.4, 0, K.white);
  for (let i = 0; i < 10; i++) for (let r = 0; r < 2; r++) if ((i + r) % 2) for (const z of [.2, -.2]) bx(.4, .3, .04, -1.8 + i * .4, 3.4 + r * .3, z, K.black);
});
D('schalter', 'Schalter', P, 'schalter knopf button druckplatte switch', () => {
  ch(1, .1, 1, .03, 0, 0, 0, K.metal2); cy(.4, .08, 0, .1, 0, K.dark, { sg: 10 }); hs(.32, .2, .32, 0, .18, 0, K.red, { sg: 10, rg: 2 });
});
D('teleporter-portal', 'Teleporter-Portal', P, 'teleporter portal tor magie warp', () => {
  cy(1.3, .22, 0, 0, 0, K.dark, { sg: 12, t: .92 }); to(1.08, .07, 0, .22, 0, K.cyan, { sg: 14 });
  to(1.25, .13, 0, 1.6, 0, K.purple, { r: [PI / 2, 0, 0], sg: 14, m: 5 }); to(1, .09, 0, 1.6, .12, K.cyan, { r: [PI / 2, 0, 0], sg: 14, m: 5 });
  cy(1, .05, 0, 1.6, -.03, K.cyan, { r: [PI / 2, 0, 0], sg: 14, c2: K.purple });
}, { emissive: true });
D('leiter', 'Leiter', P, 'leiter holzleiter sprossen klettern ladder', () => {
  mir(() => bx(.1, 3, .1, .32, 0, 0, K.wood2));
  for (let i = 0; i < 8; i++) bx(.54, .07, .08, 0, .25 + i * .36, 0, K.wood);
});
D('kanone', 'Kanone', P, 'kanone cannon geschütz piraten', () => {
  cy(.27, 1.7, 0, .75, -.5, K.black, { t: .78, sg: 10, r: [PI / 2 - .15, 0, 0] }); bl(.3, .3, .3, 0, .68, -.55, K.black, { sg: 8 });
  mir(() => { bx(.14, .5, 1.3, .38, .3, 0, K.wood2); cy(.4, .12, .54, .4, .05, K.brown, { sg: 10, r: [0, 0, PI / 2] }); cy(.12, .16, .56, .4, .05, K.metal, { sg: 6, r: [0, 0, PI / 2] }); });
  bx(.8, .12, .12, 0, .25, 0, K.red);
});
