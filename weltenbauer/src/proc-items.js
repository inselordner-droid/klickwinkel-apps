// Gegenstände: Sammelobjekte, Kisten, Schilder, Effekte (kompakt, prozedural)
import { D, K, bx, cy, bl, hs, to, rb, lt, pf, arc, star, heart, at, mir, rad, sh, PI } from './proc-core.js';
const G = 'gegenstaende', E = 'effekte', Y = { c: 1, r: [PI / 2, 0, 0] }, W = 0xffffff, GD = K.gold;
const gem = c => lt([[0, 0], [.35, .4], [.36, .5], [.2, .72], [0, .72]], 8, 0, 0, 0, c, { v: .25, c2: sh(c, 1.5) });
const sc = (P, f, cy0) => P.map(p => [p[0] * f, cy0 + (p[1] - cy0) * f]);
const key = c => () => {
  to(.22, .07, 0, 1.0, 0, c, { r: [PI / 2, 0, 0], sg: 10 }); bx(.14, .8, .14, 0, .25, 0, c); bx(.3, .12, .14, .17, .25, 0, c); bx(.22, .12, .14, .13, .45, 0, c);
};
D('muenze', 'Münze', G, 'muenze geld gold coin sammeln', () => {
  cy(.4, .18, 0, .5, 0, GD, { sg: 14, ...Y }); to(.38, .07, 0, .5, 0, sh(GD, .85), { r: [PI / 2, 0, 0], sg: 14 });
  pf(star(.26, .12, 5), .22, 0, .5, 0, 0xffe680);
});
for (const [id, n, c] of [['rot', 'Rot', 0xe8283c], ['blau', 'Blau', 0x2f7bff], ['gruen', 'Grün', 0x2fd06a]])
  D('edelstein-' + id, 'Edelstein ' + n, G, 'edelstein juwel diamant gem ' + n.toLowerCase(), () => gem(c));
D('stern-gold', 'Goldener Stern', G, 'stern gold star sammeln', () => { pf(star(.5, .23, 5), .2, 0, .5, 0, GD); pf(star(.38, .18, 5), .3, 0, .5, 0, 0xffe680); });
D('herz-rot', 'Herz', G, 'herz leben heart', () => { pf(heart(.9), .22, 0, 0, 0, 0xe8283c); pf(heart(.62), .3, 0, .13, 0, 0xff5470); bl(.07, .07, .05, -.2, .68, .15, W); });
D('schluessel', 'Schlüssel', G, 'schluessel gold key', key(GD));
D('schluessel-silber', 'Silberschlüssel', G, 'schluessel silber key', key(0xcfd8e3));
D('schatztruhe', 'Schatztruhe', G, 'schatztruhe truhe schatz chest', () => {
  rb(1.2, .6, .8, .04, 0, 0, 0, K.wood2); cy(.4, 1.2, 0, .58, 0, K.wood, { sg: 10, c: 1, r: [0, 0, PI / 2], s: [.65, 1, 1] });
  mir(() => { bx(.14, .62, .84, .45, 0, 0, K.metal2); cy(.41, .14, .45, .58, 0, K.metal2, { sg: 10, c: 1, r: [0, 0, PI / 2], s: [.65, 1, 1] }); });
  bx(.24, .24, .08, 0, .4, .4, GD); bx(.07, .1, .02, 0, .45, .45, K.black);
});
D('trank', 'Zaubertrank', G, 'trank flasche potion zauber', () => {
  bl(.42, .42, .42, 0, .42, 0, 0xa44be8, { sg: 10, rg: 5, c2: 0xd88bff }); to(.42, .035, 0, .45, 0, K.glass, { sg: 10 });
  cy(.16, .35, 0, .8, 0, K.glass, { t: .9 }); cy(.2, .1, 0, 1.12, 0, K.glass); cy(.13, .18, 0, 1.2, 0, K.bark, { t: 1.2 }); bl(.07, .1, .04, -.2, .6, .34, W);
});
D('bombe', 'Bombe', G, 'bombe bomb boom', () => {
  bl(.5, .5, .5, 0, .5, 0, 0x2b2d36, { sg: 10, rg: 6 }); cy(.15, .14, 0, .95, 0, K.metal2); cy(.03, .3, .06, 1.05, 0, K.bark, { r: [0, 0, -.5] });
  bl(.1, .1, .1, .2, 1.38, 0, K.yellow); rad(5, () => cy(.05, .2, .1, 0, 0, K.orange, { t: 0, sg: 4, r: [0, 0, -1.3] }));
  at([.2, 1.38, 0], 0, 1, () => rad(4, i => cy(.04, .2, .05, 0, 0, K.orange, { t: 0, sg: 4, r: [0, 0, -1.2] }))); bl(.12, .12, .08, -.2, .72, .38, 0x8a8e9c);
});
D('geschenk', 'Geschenk', G, 'geschenk paket schleife gift', () => {
  rb(.9, .75, .9, .03, 0, 0, 0, K.red); rb(1, .2, 1, .03, 0, .75, 0, 0xc4283a); bx(.18, .76, .94, 0, 0, 0, GD); bx(.94, .76, .18, 0, 0, 0, GD, { }); bx(.18, .2, 1.04, 0, .75, 0, GD);
  mir(() => bl(.22, .12, .1, .2, 1.05, 0, GD, { r: [0, 0, .5] })); bl(.1, .1, .1, 0, 1, 0, GD);
});
D('pfeil-schild', 'Pfeilschild', G, 'schild pfeil verkehrsschild arrow sign', () => {
  cy(.06, 1.4, 0, 0, 0, K.metal); rb(1, 1, .1, .05, 0, 1.0, -.02, W, { c: 0, r: [0, 0, 0] }); rb(.86, .86, .12, .04, 0, 1.07, 0, K.blue);
  pf([[0, .5], [.3, .12], [.12, .12], [.12, -.32], [-.12, -.32], [-.12, .12], [-.3, .12]], .06, 0, 1.5, .07, W);
});
D('wegweiser', 'Wegweiser', G, 'wegweiser schild richtung signpost', () => {
  bx(.2, 2, .2, 0, 0, 0, K.bark); bx(.3, .1, .3, 0, 2, 0, K.bark, { t: .6 });
  pf([[-.7, -.17], [.55, -.17], [.85, 0], [.55, .17], [-.7, .17]], .08, .1, 1.65, .14, K.wood);
  pf([[.7, -.17], [-.55, -.17], [-.85, 0], [-.55, .17], [.7, .17]], .08, -.1, 1.25, -.14, K.wood2);
});
D('fackel', 'Fackel', G, 'fackel feuer torch', () => {
  cy(.07, 1, 0, 0, 0, K.bark, { t: 1.2 }); cy(.15, .2, 0, .9, 0, K.dark, { t: 1.4 });
  bl(.2, .3, .2, 0, 1.3, 0, K.orange, { sg: 6 }); cy(.18, .55, 0, 1.15, 0, K.orange, { t: 0, sg: 6 }); cy(.1, .5, 0, 1.15, 0, K.yellow, { t: 0, sg: 5 });
});
D('laterne', 'Laterne', G, 'laterne lampe laterne lantern', () => {
  cy(.07, 1.9, -.5, 0, 0, K.dark); cy(.12, .1, -.5, 0, 0, K.dark, { t: 2 }); bx(.5, .08, .08, -.25, 1.85, 0, K.dark);
  bx(.36, .08, .36, 0, 1.0, 0, K.dark); bx(.3, .5, .3, 0, 1.08, 0, 0xffd878, { t: .96, c2: 0xfff0b0, v: .05 }); mir(() => bx(.05, .5, .05, .17, 1.08, 0, K.dark));
  cy(.3, .2, 0, 1.58, 0, K.dark, { t: .2, sg: 4, a: PI / 4 });
});
D('ballon', 'Ballon', G, 'ballon luftballon party balloon', () => {
  bl(.8, .85, .8, 0, 1.4, 0, K.red, { sg: 12, rg: 6, c2: 0xff7a68 }); cy(.12, .15, 0, .5, 0, 0xc4283a, { t: 2 }); cy(.015, .5, 0, 0, 0, W, { sg: 4 }); bl(.14, .22, .08, -.3, 1.8, .6, W, { v: 0 });
});
D('kiste', 'Holzkiste', G, 'kiste holzkiste box crate', () => {
  bx(1, 1, 1, 0, 0, 0, K.wood); mir(() => bx(.14, 1.04, 1.04, .43, 0, 0, K.wood2)); bx(1.04, .14, 1.04, 0, .43, 0, K.wood2); bx(1.04, .14, 1.04, 0, 0, 0, K.wood2);
  bx(1.1, .12, .04, 0, .5, .5, K.wood2, { c: 1, r: [0, 0, .75] }); bx(1.1, .12, .04, 0, .5, .5, K.wood2, { c: 1, r: [0, 0, -.75] });
});
D('fass', 'Fass', G, 'fass holzfass tonne barrel', () => {
  lt([[0, 0], [.4, 0], [.47, .25], [.5, .5], [.47, .75], [.4, 1], [0, 1]], 10, 0, 0, 0, K.wood);
  for (const [y, r] of [[.12, .45], [.5, .52], [.86, .45]]) to(r, .04, 0, y, 0, K.metal2, { sg: 10, m: 4 });
});
D('munition-kiste', 'Munitionskiste', G, 'munition kiste munitionskiste ammo', () => {
  rb(1.1, .6, .6, .04, 0, 0, 0, 0x6b7a3a); rb(1.14, .12, .64, .03, 0, .38, 0, 0x55622e);
  mir(() => bx(.12, .64, .64, .3, 0, 0, 0xc9b27a)); mir(() => bx(.05, .12, .06, .15, .6, 0, K.metal2)); bx(.35, .05, .06, 0, .7, 0, K.metal2);
  pf(star(.1, .045, 5), .02, 0, .3, .31, K.yellow);
});
D('erste-hilfe', 'Erste-Hilfe-Kasten', G, 'erste hilfe kasten medizin first aid', () => {
  rb(1, .72, .4, .05, 0, 0, 0, 0xf6f6f2); mir(() => bx(.05, .12, .06, .12, .72, 0, K.grey)); bx(.3, .05, .06, 0, .82, 0, K.grey);
  bx(.5, .16, .03, 0, .36, .2, 0xe8283c, { c: 1 }); bx(.16, .5, .03, 0, .36, .2, 0xe8283c, { c: 1 });
});
D('blitz', 'Blitz', G, 'blitz energie strom bolt power', () => {
  pf([[.2, 1.4], [-.4, .5], [-.05, .5], [-.25, 0], [.45, .8], [.1, .8], [.5, 1.4]], .25, 0, 0, 0, 0xffe02a);
}, { emissive: true, g: .1 });
D('magnet', 'Magnet', G, 'magnet hufeisen magnet', () => {
  pf(arc(0, 0, .25, .58, 0, PI, 10), .26, 0, .7, 0, K.red); mir(() => { bx(.33, .5, .26, .415, .22, 0, K.red); bx(.33, .24, .26, .415, 0, 0, W); });
});
D('schild', 'Wappenschild', G, 'schild wappen shield', () => {
  const P = [[-.55, 1.2], [.55, 1.2], [.55, .6], [.4, .3], [0, 0], [-.4, .3], [-.55, .6]];
  pf(P, .22, 0, 0, 0, GD); pf(sc(P, .78, .65), .3, 0, 0, 0, 0x2f5fd8); pf(star(.22, .1, 5), .34, 0, .68, 0, GD);
});
D('krone', 'Krone', G, 'krone koenig gold crown', () => {
  lt([[.42, 0], [.52, 0], [.52, .38], [.42, .38]], 12, 0, 0, 0, GD);
  rad(6, i => { cy(.14, .4, 0, .38, .47, GD, { t: .05, sg: 4 }); bl(.08, .08, .08, 0, .84, .47, i % 2 ? 0x2f7bff : 0xe8283c); });
  rad(3, i => bl(.07, .07, .05, 0, .2, .52, i % 2 ? 0xe8283c : 0x2f7bff), PI / 6);
});
D('feuer', 'Feuer', E, 'feuer flamme fire flame', () => {
  rad(6, i => cy(.2, 1 + .3 * (i % 3) / 2, 0, 0, .28, i % 2 ? K.orange : 0xff6a1f, { t: 0, sg: 5, r: [.28, 0, 0] }), .3);
  cy(.3, 1.5, 0, 0, 0, K.orange, { t: 0, sg: 6 }); cy(.18, 1.1, 0, 0, 0, K.yellow, { t: 0, sg: 5 });
}, { emissive: true, g: 0 });
D('rauchwolke', 'Rauchwolke', E, 'rauch wolke qualm smoke', () => {
  for (const [x, y, z, r] of [[0, .5, 0, .55], [.5, .45, .1, .4], [-.45, .4, -.1, .38], [.1, .95, 0, .4]]) bl(r, r * .85, r, x, y, z, 0x9aa0a8, { sg: 8, rg: 4, j: .06, k: x * 9 + 3, c2: 0xc6cad1 });
}, { opacity: .85, g: .15 });
D('explosion', 'Explosion', E, 'explosion boom knall bang', () => {
  bl(.75, .75, .75, 0, 1.6, 0, 0xfff2b0, { sg: 8 });
  for (const [e, o] of [[0, 0], [.85, .4], [-.85, .4], [.3, .2]]) rad(8, i => { const ee = e + (i % 2) * .3; cy(.26, 1.2, 0, 1.6 + Math.sin(ee) * .5, Math.cos(ee) * .5, i % 2 ? K.orange : 0xffcf30, { t: 0, sg: 5, r: [PI / 2 - ee, 0, 0] }); }, o);
}, { emissive: true, g: 0 });
D('zielscheibe', 'Zielscheibe', G, 'zielscheibe ziel target schiessen', () => {
  [[.8, K.red], [.62, W], [.44, K.red], [.26, W], [.1, K.red]].forEach(([r, c], i) => cy(r, .12, 0, 1.05, i * .02, c, { sg: 14, c: 1, r: [PI / 2, 0, 0] }));
  mir(() => bx(.1, 1.25, .1, .38, 0, -.3, K.wood2, { r: [-.3, 0, 0] })); bx(.14, .3, .14, 0, 0, -.05, K.wood2);
});
D('muenze-stapel', 'Münzstapel', G, 'muenzen stapel geld gold coins stack', () => {
  for (let i = 0; i < 5; i++) { cy(.4, .12, (i % 2 - .5) * .06, i * .12, (i % 3 - 1) * .05, i % 2 ? GD : 0xf5b81c, { sg: 14, c2: 0xffe680, r: [0, i, 0] }); }
});
