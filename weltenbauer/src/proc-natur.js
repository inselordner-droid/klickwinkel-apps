import {D, K, bx, cy, bl, hs, lt, ex, at, rad, sh, rb, to, PI, TAU} from './proc-core.js';
const Q = {sg: 5, rg: 2}, G = (id, n, t, f, o) => D(id, n, 'natur', t, f, o), S = Math.sin, Co = Math.cos;
const C = (a, b, d, x, y, z, c, c2, k = 1, o = {}) => bl(a, b, d, x, y, z, c, {j: Math.min(a, b, d) * .15, k, c2, ...o});
const TR = (h, r, c = K.bark, o = {}) => cy(r, h, 0, 0, 0, c, {t: .65, sg: 6, ...o});
const R = (a, b, d, x, y, z, k = 1, c = K.stone) => bl(a, b, d, x, y, z, c, {j: Math.min(a, b, d) * .2, k, sg: 7, rg: 3,c2:sh(c, 1.25)});
const round = (L = K.leaf, U = K.leafL) => {TR(1.8, .3); C(1.4, 1.2, 1.4, 0, 2.7, 0, L, U); C(.9, .8, .9, .8, 3.5, .2, L, U, 2); C(.8, .7, .8, -.7, 3.3, -.3, L, U, 3); };
// ---- Bäume ----
G('baum-rund', 'Runder Baum', 'baum laubbaum rund tree', () => round());
G('baum-hoch', 'Hoher Baum', 'baum hoch gross tall tree', () => {TR(3.4, .3); C(1.2, 1.9, 1.2, 0, 5.1, 0, K.leaf2, K.leaf); C(.85, 1, .85, .3, 6.5, .1, K.leaf2, K.leafL, 2); });
G('baum-herbst', 'Herbstbaum', 'baum herbst orange rot gelb autumn', () => {TR(1.8, .3); C(1.4, 1.2, 1.4, 0, 2.7, 0, 0xf08a24, 0xf6b83a); C(.9, .8, .9, .8, 3.5, .2, 0xd8452f, 0xf08a24, 2); C(.8, .7, .8, -.7, 3.3, -.3, 0xf2c230, 0xf8dd6a, 3); });
G('baum-kirsche', 'Kirschbaum', 'baum kirsche kirschblüte rosa cherry blossom', () => {TR(1.6, .26, K.bark2); C(1.5, 1.1, 1.5, 0, 2.6, 0, 0xff9cc3, 0xffd0e2); C(.9, .75, .9, .9, 3.3, .2, 0xffb0cf, 0xffe0ec, 2); C(.8, .7, .8, -.8, 3.2, -.3, 0xff8fbb, 0xffc4da, 3); bl(1.5, .04, 1.5, 0, .03, .1, 0xffc2d8, {j: .15, k: 4, sg: 7, rg: 2}); });
const fir = (n, r, h, c = K.leaf2, c2 = 0x58b060) => {TR(.6, .22, K.bark2); for (let i = 0; i < n; i++) cy(r * (1 - i * .72 / n), h * 1.5, 0, .4 + i * h * .8, 0, c, {t: 0, sg: 7, c2, j: .04, k: i}); };
G('tanne-klein', 'Kleine Tanne', 'tanne nadelbaum fichte klein fir', () => fir(3, 1, 1.0, 0x2f7d4f));
G('tanne-gross', 'Große Tanne', 'tanne nadelbaum fichte gross fir', () => fir(5, 1.7, 1.35, 0x2f7d4f));
G('tanne-schnee', 'Schneetanne', 'tanne schnee winter nadelbaum snow fir', () => {fir(4, 1.3, 1.1, 0x2f7d4f, K.snow); bl(.9, .12, .9, 0, .05, 0, K.snow, {j: .05, sg: 7, rg: 2}); });
G('palme', 'Palme', 'palme strand tropisch palm', () => {
  let x = 0, y = 0, a = .1; for (let i = 0; i < 5; i++) {cy(.22 - .02 * i, 1, x, y, 0, i % 2 ? K.bark2 : K.bark, {t: .88, sg: 6, r: [0, 0, -a]}); x += S(a); y += Co(a); a += .07; }
  at([x, y, 0], 0, 1, () => {rad(3, () => bl(.15, .15, .15, .25, -.15, 0, 0x6b4226, {sg: 5, rg: 3})); rad(7, i => {bl(.7, .07, .25, .65, .15, 0, K.leaf, {r: [0, 0, .35],c2:K.leafL}); bl(.7, .06, .2, 1.45, .05, 0, K.leaf2, {r: [0, 0, -.5]}); }); });
});
G('birke', 'Birke', 'birke baum weiss birch tree', () => {
  TR(3.4, .2, 0xf0ede4, {t: .75}); for (let i = 0; i < 10; i++) at([0, 0, 0], [0, i * 2.4, 0], 1, () => bx(.15, .1, .06, 0, .5 + i * .3, .19 - .05 * (.5 + i * .3) / 3.4, 0x2b2b2b));
  C(.9, 1.2, .9, 0, 4.3, 0, 0x9bd45a, 0xc4ea7a); C(.65, .9, .65, .4, 5.3, .2, 0xa8dc62, 0xd0f08a, 2); C(.6, .8, .6, -.4, 3.6, .3, 0x8ecb52, 0xb6e272, 3);
});
G('baum-tot', 'Toter Baum', 'baum tot kahl dead tree', () => {
  TR(3.6, .3, 0x6b5a4a, {t: .5}); [[.8, 2.4, 0, -.9, 1.5], [-.8, 2.9, 0, .8, 1.3], [.3, 3.3, .6, -.4, 1.1], [0, 1.6, -.6, .7, 1]].forEach(([x, y, z, a, h], i) => cy(.1, h, x * .3, y, z * .3, 0x6b5a4a, {t: .3, sg: 5, r: [i == 3 ? .6 : 0, 0, a]}));
  cy(.06, .9, .2, 3.3, 0, 0x6b5a4a, {t: 0, sg: 4, r: [0, 0, -.5]});
});
G('baumstumpf', 'Baumstumpf', 'baumstumpf stumpf holz stump', () => {cy(.55, .6, 0, 0, 0, K.bark, {t: .9, sg: 8}); cy(.5, .04, 0, .6, 0, K.wood, {sg: 8,c2:0xe3b172}); cy(.3, .02, 0, .63, 0, K.wood2, {sg: 8}); rad(3, i => bl(.15, .12, .35, .5, .1, 0, K.bark2, {sg: 5, rg: 2, k: i})); });
G('baumstamm', 'Baumstamm', 'baumstamm liegend stamm holz log', () => {cy(.4, 2.4, -1.2, .4, 0, K.bark, {r: [0, 0, -PI / 2], t: .92, sg: 8}); cy(.37, .06, 1.19, .4, 0, K.wood, {r: [0, 0, -PI / 2], sg: 8}); cy(.2, .03, 1.24, .4, 0, K.wood2, {r: [0, 0, -PI / 2], sg: 8}); cy(.37, .06, -1.19, .4, 0, K.wood, {r: [0, 0, PI / 2], sg: 8}); cy(.07, .5, .2, .7, .2, K.bark2, {t: .5, sg: 5, r: [.4, 0, -.9]}); });
G('baum-eiche', 'Eiche', 'eiche baum dick breit oak tree', () => {TR(2.2, .55, K.bark2); rad(4, i => bl(.2, .2, .45, .55, .15, 0, K.bark2, Q), .4); C(2, 1.3, 2, 0, 3.6, 0, K.leaf2, K.leaf); C(1.4, 1, 1.4, 1.3, 4.5, .4, K.leaf2, K.leafL, 2); C(1.3, 1, 1.3, -1.2, 4.3, -.4, K.leaf2, K.leafL, 3); });
G('baum-jung', 'Setzling', 'baum jung setzling sapling', () => {TR(1, .06, K.bark, {t: .6, sg: 5}); C(.45, .4, .45, 0, 1.2, 0, K.leafL, 0xb0e868); C(.3, .26, .3, .25, 1.55, .1, K.leafL, 0xb0e868, 2); bl(.4, .05, .4, 0, .02, 0, K.bark2, {sg: 6, rg: 2}); });
// ---- Pflanzen ----
const surf = (n, rx, ry, cx, cy0, cz, f) => {for (let i = 0; i < n; i++) {const a = i * 2.4, e = .1 + (i % 4) * .28; f(cx + Co(a) * rx * Co(e) * 1.02, cy0 + ry * S(e), cz + S(a) * rx * Co(e) * 1.02, i); } };
const bush = (c = K.leaf, c2 = K.leafL) => {C(.85, .65, .85, 0, .6, 0, c, c2); C(.5, .45, .5, .6, .4, .35, c, c2, 2); C(.45, .4, .45, -.55, .38, .3, c, c2, 3); };
G('busch-rund', 'Busch', 'busch strauch gruen bush', () => bush());
G('busch-blumen', 'Blütenbusch', 'busch blumen blüten flowers bush', () => {bush(); surf(9, .85, .65, 0, .6, 0, (x, y, z, i) => bl(.1, .1, .1, x, y, z, [0xff7eb6, K.yellow, 0xffffff][i % 3], Q)); });
G('busch-beeren', 'Beerenbusch', 'busch beeren beere berry bush', () => {bush(K.leaf2, K.leaf); surf(9, .85, .65, 0, .6, 0, (x, y, z, i) => bl(.09, .09, .09, x, y, z, i % 4 ? 0xd9304a : 0x7a3ac8, Q)); });
const blades = (n, h, w, s) => {for (let r = 0; r < 2; r++) rad(n, i => cy(w, (h + (i % 3) * h * .25) * (r ? .65 : 1), .1 + .08 * r, 0, 0, i % 2 ? K.grass : K.grass2, {t: 0, sg: 3, r: [0, 0, -(.2 + .1 * (i % 3) + r * .15)],c2:K.leafL}), r * .4); };
G('gras-buschel', 'Grasbüschel', 'gras büschel wiese grass tuft', () => blades(7, .5, .07));
G('gras-hoch', 'Hohes Gras', 'gras hoch wiese tall grass', () => blades(8, 1.2, .08));
G('schilf', 'Schilf', 'schilf rohrkolben see reed cattail', () => rad(5, i => {const h = 1.5 + (i % 3) * .2; at([.08, 0, 0], [0, 0, -.06 - (i % 2) * .08], 1, () => {cy(.03, h, 0, 0, 0, 0x9cb85a, {sg: 4, t: .7}); cy(.07, .32, 0, h - .1, 0, 0x7a4a2a, {sg: 5, t: .9}); }); cy(.05, 1, .1, 0, .05, K.leaf, {t: 0, sg: 3, r: [0, 0, -.35]}); }));
const fl = (col, mid = K.yellow) => {hs(.5, .14, .5, 0, 0, 0, K.grass2, {sg: 7, rg: 2}); [[0, 0, .6], [.25, .15, .42], [-.2, .2, .48]].forEach(([x, z, h]) => {cy(.03, h, x, .08, z, K.leaf2, {sg: 4}); at([x, .08 + h, z], 0, 1, () => {rad(5, () => bl(.1, .04, .1, .1, 0, 0, col, Q)); bl(.06, .05, .06, 0, .02, 0, mid, Q); }); }); };
[['rot', 0xe8453c], ['gelb', 0xffd23f, K.orange], ['blau', 0x3d8bf2], ['rosa', 0xff8fc6], ['weiss', 0xffffff], ['lila', 0x9b5de5]].forEach(([n, c, m]) => G('blume-' + n, 'Blume ' + n, 'blume blumen beet flower ' + n, () => fl(c, m)));
const mush = (x, z, s, cap, dots) => at([x, 0, z], 0, s, () => {cy(.14, .5, 0, 0, 0, K.cream, {t: .8, sg: 6}); hs(.5, .35, .5, 0, .45, 0, cap, {sg: 8,c2:sh(cap, 1.15)}); if (dots) [[0, 0], [1.3, .7], [2.5, .55], [3.8, .8], [5, .6]].forEach(([a, t]) => bl(.09, .06, .09, .5 * S(t) * Co(a), .45 + .35 * Co(t) + .01, .5 * S(t) * S(a), 0xffffff, Q)); });
G('pilz-klein', 'Kleiner Pilz', 'pilz klein champignon mushroom', () => mush(0, 0, .75, 0xb5733c));
G('pilz-gross', 'Fliegenpilz', 'pilz fliegenpilz rot weisse punkte toadstool', () => mush(0, 0, 1.4, 0xe8301f, 1));
G('pilz-gruppe', 'Pilzgruppe', 'pilz gruppe pilze mushrooms group', () => {mush(0, 0, 1, 0xe8301f, 1); mush(.7, .3, .6, 0xb5733c); mush(-.5, .5, .5, 0xe8883a); mush(.3, -.5, .45, 0xb5733c); });
const cact = 0x4fa05a, arm = (s, y, h, q) => {cy(.17, q + .5, .3 * q * s, y, 0, cact, {r: [0, 0, -s * PI / 2], sg: 6}); cy(.17, h, (q + .5) * s, y - .17, 0, cact, {sg: 6, t: .95}); hs(.17, .17, .17, (q + .5) * s, y - .17 + h, 0, cact, {sg: 6, rg: 2}); };
const cactus = (H, arms) => {lt([[0, 0], [.33 * H / 1.4, 0], [.38 * H / 1.4, .2], [.38 * H / 1.4, H - .3], [.3 * H / 1.4, H], [0, H + .05]], 8, 0, 0, 0, cact, {c2: 0x6fc070}); arms.forEach(a => arm(...a, .38 * H / 1.4)); };
G('kaktus', 'Kaktus', 'kaktus wüste desert cactus', () => {cactus(1.4, [[1, .6, .5]]); bl(.1, .1, .1, 0, 1.5, .1, 0xff7eb6, Q); });
G('kaktus-gross', 'Großer Kaktus', 'kaktus gross saguaro desert cactus', () => {cactus(3, [[1, 1.2, .9], [-1, 1.9, 1]]); rad(5, () => bl(.14, .06, .14, .15, 3.1, 0, 0xff7eb6, Q)); });
G('seerose', 'Seerose', 'seerose teich wasser lily pad', () => {
  const P = [[0, 0]]; for (let i = 0; i <= 11; i++) P.push([.9 * Co(.35 + i * (TAU - .7) / 11), .9 * S(.35 + i * (TAU - .7) / 11)]);
  ex(P, .06, 0, 0, 0, K.leaf2, {c2: K.leaf}); at([1.2, 0, .8], [0, 1, 0], .45, () => ex(P, .06, 0, 0, 0, K.leaf));
  rad(6, () => bl(.1, .2, .05, .16, .2, 0, 0xff8fc6, {r: [0, 0, -.6], sg: 5, rg: 2})); rad(5, () => bl(.07, .15, .04, .07, .22, 0, 0xffc8e0, {r: [0, 0, -.25], sg: 5, rg: 2}), .6); bl(.07, .07, .07, 0, .2, 0, K.yellow, Q);
});
// ---- Gestein / Eis / Kristall ----
G('fels-klein', 'Kleiner Fels', 'fels stein felsen klein rock', () => {R(.45, .35, .5, 0, .3, 0); R(.25, .2, .25, .5, .15, .2, 2); });
G('fels-mittel', 'Fels', 'fels stein felsen mittel rock boulder', () => {R(.8, .6, .85, 0, .55, 0); R(.5, .4, .5, .8, .3, .3, 2, K.stone2); R(.4, .3, .4, -.6, .25, .6, 3); });
G('fels-gross', 'Großer Fels', 'fels stein felsen gross rock big boulder', () => {R(1.6, 1.3, 1.6, 0, 1.2, 0); R(1, 1.1, 1, .9, 2, -.2, 2, K.stone2); R(.9, .7, .9, -1.4, .6, .8, 3); R(.7, .5, .7, 1.3, .45, 1.1, 4); });
G('fels-moosig', 'Moosfels', 'fels moos moosig stein mossy rock', () => {R(.9, .65, .9, 0, .6, 0); R(.5, .4, .5, .8, .3, .4, 2, K.stone2); hs(.8, .3, .8, 0, .9, 0, K.leaf2, {sg: 8, j: .06, k: 3,c2:K.leafL}); hs(.35, .15, .35, .8, .6, .4, K.leaf2, {sg: 6, j: .04}); });
const crys = (c, c2) => () => {hs(.7, .2, .7, 0, 0, 0, K.stone2, {j: .05, sg: 7}); [[0, 0, 1.7, .26, 0, 0], [.4, .15, 1.1, .2, .25, -.3], [-.35, .2, 1.3, .2, -.15, .3], [.15, -.4, 1, .17, -.35, -.1], [-.2, .5, .8, .15, .3, .1]].forEach(([x, z, h, r, a, b], i) => lt([[0, 0], [r, 0], [r * .9, h * .65], [0, h]], 6, x, .1, z, i % 2 ? c2 : c, {r: [a, 0, b],c2:0xf0fbff, v: .2})); };
G('kristall-blau', 'Blauer Kristall', 'kristall blau eis crystal blue', crys(0x6ec6ff, 0x8ad4ff)); G('kristall-rosa', 'Rosa Kristall', 'kristall rosa pink crystal', crys(0xff8ad8, 0xffa8e4)); G('kristall-gruen', 'Grüner Kristall', 'kristall gruen smaragd crystal green', crys(0x5ee59a, 0x7af0b0));
G('eisberg', 'Eisberg', 'eisberg eis kalt iceberg', () => {cy(2.1, 1.2, 0, 0, 0, 0x9fd8ee, {t: .75, sg: 7, j: .1,c2:0xcfeefa}); cy(1.4, 2.8, 0, 1, 0, 0xd9f2fc, {t: 0, sg: 5, j: .12,c2:K.white}); cy(1, 2.3, 1.1, .9, .3, 0xc4ebf8, {t: 0, sg: 5, j: .1, k: 2,c2:K.white}); cy(.9, 1.9, -1.1, .8, .4, 0xd0eef9, {t: 0, sg: 5, j: .1, k: 3,c2:K.white}); });
// ---- Landschaft ----
G('wolke', 'Wolke', 'wolke himmel weiss cloud', () => [[-1.3, .5, .65, .5], [-.5, .85, .9, .7], [.6, .95, .85, .65], [1.4, .55, .62, .5], [0, .5, .8, .5]].forEach(([x, y, r, h], i) => bl(r, h, r * .9, x, y, (i % 2) * .15, 0xffffff, {sg: 7, rg: 3, j: .06, k: i,c2:0xffffff, v: .05})), {g: .12});
G('huegel', 'Hügel', 'huegel hügel wiese gras hill', () => {hs(3, 1.6, 3, 0, 0, 0, K.grass, {sg: 12, rg: 4, j: .1, k: 1,c2:K.leafL}); [[-1, .9], [1.2, 1.5], [.2, -.4]].forEach(([x, z], i) => bl(.1, .1, .1, x, 1.6 * Math.sqrt(1 - (x * x + z * z) / 9) + .03, z, [K.yellow, 0xffffff, 0xff7eb6][i], Q));  });
G('vulkan', 'Vulkan', 'vulkan lava berg feuer volcano', () => {
  lt([[0, 0], [3, 0], [1.15, 2.8], [.8, 2.65], [0, 2.65]], 10, 0, 0, 0, 0x5a4a52, {j: .06, k: 1,c2:0x7a6670}); to(.98, .2, 0, 2.7, 0, 0x4a3a42, {sg: 10}); cy(.85, .06, 0, 2.66, 0, K.lavaG, {sg: 10,c2:K.yellow});
  bx(.32, .1, 2.5, 0, 1.55, 1.95, K.lavaG, {r: [.6, 0, 0],c2:K.yellow}); bl(.3, .2, .3, .2, 2.8, .1, K.orange, {sg: 6, rg: 3}); bl(.18, .14, .18, -.3, 2.85, -.2, K.yellow, Q); R(.5, .4, .5, 2.5, .3, 1, 2, 0x5a4a52);
});
G('wasserfall', 'Wasserfall', 'wasserfall wasser fels waterfall', () => {
  rb(4, 4, 1.4, .3, 0, 0, -1.2, K.stone, {j: .07, k: 1,c2:0xc3c7ce}); R(.8, .7, .9, -1.9, .5, -.4); R(.7, .9, .7, 1.9, .6, -.3, 2);
  bx(1.3, 3.7, .25, 0, .2, -.45, 0xe6f6ff, {c2: 0x4db3f0}); bx(1.3, .2, .9, 0, 3.85, -.75, 0x4db3f0); cy(1.9, .25, 0, 0, .6, 0x4db3f0, {t: .98, sg: 12}); to(1.9, .22, 0, .2, .6, K.stone2, {sg: 12}); bl(.8, .25, .5, 0, .3, -.1, 0xffffff, {sg: 6, rg: 2}); bl(.4, .15, .3, .6, .3, .5, 0xe6f6ff, {sg: 6, rg: 2});
});
const tree = () => at([.6, 2.85, -.3], 0, .55, round);
G('insel', 'Schwebeinsel', 'insel schwebend himmel floating island', () => {
  lt([[0, 0], [.4, 0], [1.3, 1.4], [2.7, 2.4], [3, 2.7], [0, 2.7]], 10, 0, 0, 0, 0x8a6a4c, {j: .12, k: 2,c2:0xa07a50}); cy(3.05, .35, 0, 2.55, 0, K.grass, {t: .97, sg: 10, j: .05,c2:K.leafL}); R(.4, .7, .4, .2, .3, .2, 3, 0x7a6a5a); tree(); R(.35, .3, .35, -1.4, 3.05, .9, 2); bl(.1, .1, .1, -.8, 2.95, 1.4, K.yellow, Q); bl(.1, .1, .1, 1.4, 2.95, 1.1, 0xff7eb6, Q);
});
G('lagerfeuer', 'Lagerfeuer', 'lagerfeuer feuer holz campfire', () => {
  rad(8, i => bl(.2, .15, .2, .8, .13, 0, i % 2 ? K.stone : K.stone2, {j: .03, k: i, sg: 6, rg: 3})); rad(4, () => cy(.1, 1.1, .5, .1, 0, K.bark2, {r: [0, 0, .7], sg: 5}), .4);
  cy(.35, 1.1, 0, .1, 0, 0xe8452f, {t: 0, sg: 6,c2:K.orange}); cy(.22, .75, .08, .15, .05, K.yellow, {t: 0, sg: 5,c2:0xfff1a0}); rad(3, () => cy(.15, .5, .25, .1, 0, K.orange, {t: 0, sg: 4}), .5);
});
const fs = (w = 2) => {for (let x = 0; x <= w + .01; x += w) bx(.16, 1.1, .16, x, 0, 0, K.wood2, {t: .8}); [.3, .7].forEach(y => bx(w, .12, .07, w / 2, y, -.05, K.wood)); for (let x = .35; x < w; x += .3) bx(.18, .95, .05, x, 0, .03, K.wood, {t: .5}); };
G('zaun', 'Zaun', 'zaun holzzaun gatter fence', () => fs());
G('zaun-ecke', 'Zaunecke', 'zaun ecke holzzaun fence corner', () => {fs(); at([0, 0, 0], [0, -PI / 2, 0], 1, fs); });
G('zaun-tor', 'Zauntor', 'zaun tor gatter gate', () => {[0, 2].forEach(x => {bx(.2, 1.4, .2, x, 0, 0, K.wood2, {t: .8}); bl(.13, .1, .13, x, 1.45, 0, K.wood, Q); }); [.3, .8].forEach(y => bx(1.7, .12, .07, 1, y, .05, K.wood)); [.4, .75, 1.25, 1.6].forEach(x => bx(.14, .95, .05, x, 0, .1, K.wood, {t: .6})); bx(1.75, .1, .06, 1, .55, .13, K.wood2, {r: [0, 0, .29]}); });
G('holzsteg', 'Holzsteg', 'holzsteg steg bretter anleger wooden walkway pier', () => {
  for (let i = 0; i < 10; i++) bx(.36, .1, 1.6, -1.8 + i * .4, .5, 0, i % 2 ? K.wood : K.wood2, {v: .18}); [-.6, .6].forEach(z => bx(4, .18, .16, 0, .32, z, K.bark2));
  [-1.8, 0, 1.8].forEach(x => [-.72, .72].forEach(z => bx(.16, 1.2, .16, x, 0, z, K.bark2, {t: .8})));
});
G('bruecke', 'Holzbrücke', 'bruecke brücke holz bridge', () => {
  const y = x => .05 + .8 * (1 - (x / 4) ** 2), sl = x => Math.atan(-.2 * x / 4 * .8 * 1);
  for (let i = 0; i < 14; i++) {const x = -3.7 + i * .57; bx(.54, .14, 3, x, y(x), 0, i % 2 ? K.wood : K.wood2, {r: [0, 0, sl(x)], v: .18}); }
  [-1.1, 1.1].forEach(z => {for (let i = 0; i < 6; i++) {const x = -3.33 + i * 1.33; bx(1.4, .22, .2, x, y(x) - .2, z, K.bark2, {r: [0, 0, sl(x)]}); } });
  [-1.45, 1.45].forEach(z => {for (let i = 0; i < 5; i++) {const x = -3.6 + i * 1.8; bx(.16, 1, .16, x, y(x), z, K.bark2, {t: .8}); } for (let i = 0; i < 4; i++) {const x = -2.7 + i * 1.8; bx(1.85, .12, .1, x, y(x) + .85, z, K.wood, {r: [0, 0, sl(x)]}); } });
});
