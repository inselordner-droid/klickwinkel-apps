// Spiel-Bausteine: Flugring, Landeplatz, Förderband, Wippe, Abrissbirne, Druckplatte, Gebläse, Ballon u. a. (vorne = +Z, Boden y=0)
import { D, K, put, bx, cy, bl, hs, to, ex, pf, star, at, rad, part, ngon, PI, TAU } from './proc-core.js';
const Q = PI / 2, G = 'gegenstaende', P = 'plattformen';
// Stange von p nach q
const rod = (p, q, r, c, sg = 6) => { const a = q[0] - p[0], b = q[1] - p[1], d = q[2] - p[2], l = Math.hypot(a, b, d); cy(r, l, ...p, c, { sg, r: [Math.acos(b / l), Math.atan2(a, d), 0] }); };

// 1 Flugring: Ringebene X/Y, Durchflug entlang Z, schwebt
D('flugring', 'Flugring', G, 'ring flug durchfliegen parcours reifen tor flugzeug hindernis ziel rennen', () => {
  const R = 2.325, r = .175;
  to(R, r, 0, 0, 0, K.yellow, { sg: 20, m: 6, r: [Q, 0, 0], v: .06 });
  for (let i = 0; i < 20; i += 2) { const a = TAU * (i + .5) / 20; bx(.44, .48, .44, R * Math.cos(a), R * Math.sin(a), 0, K.orange, { c: 1, r: [0, 0, a], v: .06 }); }
  for (let i = 0; i < 4; i++) { const a = i * Q; bx(.5, .12, .5, (R + .01) * Math.cos(a), (R + .01) * Math.sin(a), 0, K.white, { c: 1, r: [0, 0, a - Q] }); }
});

// 2 Landeplatz
D('landeplatz', 'Landeplatz', P, 'landeplatz landeplattform hubschrauber helikopter heli h landen ziel runde plattform', () => {
  cy(3, .25, 0, 0, 0, K.dark, { sg: 24 });
  cy(2.85, .02, 0, .25, 0, K.yellow, { sg: 24 });
  cy(2.65, .03, 0, .25, 0, K.grey, { sg: 24 });
  bx(.4, .03, 2.2, -.7, .28, 0, K.white); bx(.4, .03, 2.2, .7, .28, 0, K.white); bx(1.1, .03, .4, 0, .28, 0, K.white);
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + PI / 8; cy(.1, .12, 2.78 * Math.cos(a), .25, 2.78 * Math.sin(a), i % 2 ? K.red : K.orange, { sg: 6 }); }
});

// 3 Förderband (läuft entlang Z, Pfeile nach +Z)
D('foerderband', 'Förderband', P, 'förderband band transport fließband laufband conveyor rollen schieben', () => {
  bx(1.5, .52, 3.9, 0, 0, 0, K.dark);
  bx(1.3, .08, 3.9, 0, .52, 0, K.grey);
  for (const s of [-1, 1]) {
    bx(.14, .58, 4, s * .78, 0, 0, K.metal2);
    for (let z = -1.5; z <= 1.51; z += .5) cy(.14, .06, s * .85, .32, z, K.metal, { sg: 8, r: [0, 0, s * -Q], c: 1 });
  }
  for (const s of [-1, 1]) cy(.3, 1.5, 0, .3, s * 1.8, K.metal, { sg: 10, r: [0, 0, Q], c: 1, c2: K.metal2 });
  for (const z of [-1.2, 0, 1.2]) ex([[-.16, -.45], [.16, -.45], [.16, .05], [.4, .05], [0, .55], [-.4, .05], [-.16, .05]], .02, 0, .6, z, K.yellow);
});

// 4 Wippe (Brett, Drehpunkt = Mitte), lang entlang X, Griffe als Grifflöcher
D('wippe', 'Wippe (Brett)', P, 'wippe schaukel brett kippen balance wippbrett seesaw drehpunkt', () => {
  const S = [[-2.5, -.45], [-2.35, -.55], [2.35, -.55], [2.5, -.45], [2.5, .45], [2.35, .55], [-2.35, .55], [-2.5, .45]];
  const hole = x => [[x - .28, -.12], [x + .28, -.12], [x + .28, .12], [x - .28, .12]];
  ex(S, .25, 0, 0, 0, K.wood, { v: .1 }, [hole(-1.95), hole(1.95)]);
  for (const s of [-1, 1]) { bx(.12, .26, 1.1, s * 2.3, 0, 0, K.red); bx(.5, .02, .2, s * 1.2, .25, 0, K.wood2); }
  bx(4.2, .02, .1, 0, .25, 0, K.wood2);
});

// 5 Wippen-Bock
D('bock', 'Wippen-Bock', P, 'bock ständer wippe drehpunkt dreieck stütze fulcrum', () => {
  pf([[-.6, 0], [.6, 0], [0, .9]], .9, 0, 0, 0, K.metal2, { r: [0, 0, 0] }, [[[-.3, .12], [.3, .12], [0, .6]]]);
  bx(1.2, .06, 1, 0, 0, 0, K.dark);
  cy(.1, 1.1, 0, .86, 0, K.red, { sg: 8, r: [Q, 0, 0], c: 1 });
  for (const s of [-1, 1]) bx(.3, .05, 1.1, s * .5, 0, 0, K.dark, { t: .95 });
});

// 6 Abrissbirne (oberster Punkt = Drehpunkt)
D('abrissbirne', 'Abrissbirne', G, 'abrissbirne pendel kugel kette schwingen abriss wrecking ball hindernis', () => {
  bx(.34, .1, .34, 0, -.1, 0, K.dark); to(.1, .035, 0, -.22, 0, K.metal, { sg: 8, m: 4, r: [Q, 0, 0] });
  for (let i = 0; i < 16; i++) to(.1, .03, 0, -.34 - i * .22, 0, K.metal2, { sg: 6, m: 4, r: [Q, i % 2 ? Q : 0, 0] });
  cy(.14, .3, 0, -4.05, 0, K.metal2, { sg: 8 });
  bl(.7, .7, .7, 0, -4.7, 0, 0x4a505b, { sg: 14, rg: 8, c2: 0x8a919c, v: .08 });
  to(.11, .035, 0, -4.0, 0, K.metal, { sg: 8, m: 4, r: [Q, 0, 0] });
});

// 7 Explosives Fass
D('fass-explosiv', 'Explosives Fass', G, 'fass explosiv tnt sprengstoff tonne gefahr explodieren warnung barrel', () => {
  cy(.45, 1.1, 0, 0, 0, K.red, { sg: 12, v: .08 });
  for (const y of [.1, .98]) to(.455, .035, 0, y, 0, K.dark, { sg: 12, m: 4 });
  cy(.4, .04, 0, 1.1, 0, K.dark, { sg: 12 });
  cy(.1, .06, .2, 1.14, .1, K.metal, { sg: 6 });
  pf([[-.24, -.18], [.24, -.18], [0, .24]], .03, 0, .6, .42, K.yellow);
  pf([[-.14, -.1], [.14, -.1], [0, .15]], .035, 0, .6, .42, K.black);
  bx(.04, .1, .04, 0, .58, .44, K.yellow); bx(.04, .03, .04, 0, .5, .44, K.yellow);
});

// 8 Druckplatte
D('druckplatte', 'Druckplatte', P, 'druckplatte schalter knopf taste trittplatte auslöser pressure plate', () => {
  bx(1.4, .04, 1.4, 0, 0, 0, K.dark);
  ex([[-.7, -.7], [.7, -.7], [.7, .7], [-.7, .7]], .15, 0, 0, 0, K.metal2, {}, [[[-.55, -.55], [.55, -.55], [.55, .55], [-.55, .55]]]);
  bx(1.08, .1, 1.08, 0, .04, 0, K.red, { c2: K.orange, t: .96 });
  ex(star(.38, .17, 5), .02, 0, .14, 0, K.yellow);
  for (const x of [-1, 1]) for (const z of [-1, 1]) cy(.06, .03, x * .62, .15, z * .62, K.metal, { sg: 6 });
});

// 9 Gebläse: Propeller als part('rotor','y') dreht sich im Spiel, bläst nach oben
D('ventilator', 'Gebläse', P, 'gebläse ventilator propeller luft wind aufwind lüfter fan blasen schweben', () => {
  const sq = w => [[-w, -w], [w, -w], [w, w], [-w, w]];
  ex(sq(1), .5, 0, 0, 0, K.blue, { v: .08 }, [ngon(.86, 20).reverse()]);
  cy(.88, .05, 0, 0, 0, K.dark, { sg: 20 });
  to(.86, .035, 0, .5, 0, K.metal, { sg: 20, m: 4 });
  for (let k = -3; k <= 3; k++) { const z = k * .25, h = Math.sqrt(.86 * .86 - z * z); bx(2 * h, .035, .05, 0, .46, z, K.metal2); bx(.05, .035, 2 * h, z, .465, 0, K.metal2); }
  for (const s of [-1, 1]) for (const t of [-1, 1]) ex([[-.14, -.1], [.14, -.1], [0, .22]], .02, s * .82, .5, t * .82, K.yellow, { s: [1, 1, 1] });
  part('rotor', 'y', () => {
    rad(3, i => bx(.72, .03, .26, .45, .2, 0, K.white, { r: [0, 0, .0], v: .05, t: [1, .8] }), 0);
    cy(.14, .16, 0, .17, 0, K.red, { sg: 8, t: .8 });
  }, [0, .25, 0]);
  cy(.04, .22, 0, .05, 0, K.metal2, { sg: 6 });
});

// 11 Dominostein
D('domino', 'Dominostein', 'formen', 'domino stein umfallen kette dominokette spielstein würfel punkte', () => {
  bx(.5, 1, .12, 0, 0, 0, K.white, { v: .04 });
  rad(2, () => {
    bx(.4, .025, .012, 0, .49, .06, K.black, { v: 0 });
    for (const [x, y] of [[-.12, .88], [.12, .88], [0, .75], [-.12, .62], [.12, .62], [-.12, .36], [.12, .14]]) cy(.055, .012, x, y, .06, K.black, { sg: 8, r: [Q, 0, 0], c: 1, v: 0 });
  });
});

// 12 Wasserball: 6 farbige Spalten à 3 Segmente (18 Segmente)
D('ball', 'Wasserball', G, 'ball wasserball strandball kugel rollen bunt spielball hüpfen', () => {
  const cols = [K.red, K.yellow, K.blue, K.white, K.green, K.orange], N = 6, SG = 3, RG = 8, r = .5;
  for (let g = 0; g < N; g++) {
    const V = [[0, 0, 0]], F = [], idx = (j, k) => 1 + j * (SG + 1) + k;
    for (let j = 0; j <= RG; j++) for (let k = 0; k <= SG; k++) { const ph = PI * j / RG, th = TAU * (g * SG + k) / (N * SG); V.push([r * Math.sin(ph) * Math.cos(th), -r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th)]); }
    const tri = []; for (let j = 0; j < RG; j++) for (let k = 0; k < SG; k++) { const a = idx(j, k), b = idx(j, k + 1), c = idx(j + 1, k + 1), d = idx(j + 1, k); tri.push([a, b, c], [a, c, d]); }
    for (let j = 0; j < RG; j++) { tri.push([0, idx(j, 0), idx(j + 1, 0)], [0, idx(j + 1, SG), idx(j, SG)]); }
    for (let k = 0; k < SG; k++) { tri.push([0, idx(0, k + 1), idx(0, k)], [0, idx(RG, k), idx(RG, k + 1)]); }
    const cx = V.reduce((s, v) => [s[0] + v[0] / V.length, s[1] + v[1] / V.length, s[2] + v[2] / V.length], [0, 0, 0]);
    for (const t of tri) { const [A, B, C] = t.map(i => V[i]); const n = [(B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]), (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])]; const m = [(A[0] + B[0] + C[0]) / 3 - cx[0], (A[1] + B[1] + C[1]) / 3 - cx[1], (A[2] + B[2] + C[2]) / 3 - cx[2]]; if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) [t[1], t[2]] = [t[2], t[1]]; }
    put(V, tri, 0, 0, 0, cols[g], { v: .03 });
  }
  cy(.08, .03, 0, .49, 0, K.white, { sg: 8 }); cy(.08, .03, 0, -.49, 0, K.white, { sg: 8, r: [PI, 0, 0] });
});

// 13 Seilbahn-Gondel
D('gondel', 'Seilbahn-Gondel', 'fahrzeuge', 'gondel seilbahn kabine bergbahn lift seil hängen plattform', () => {
  bx(2.4, .2, 2.4, 0, 0, 0, K.metal2); bx(2.2, .06, 2.2, 0, .2, 0, K.wood, { v: .06 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) bx(.14, 1.95, .14, x * 1.13, .2, z * 1.13, K.yellow);
  for (const s of [-1, 1]) {
    for (const y of [.55, .95]) { bx(2.4, .07, .07, 0, y, s * 1.13, K.white); bx(.07, .07, 2.4, s * 1.13, y, 0, K.white); }
    for (const c of [-.6, 0, .6]) { bx(.05, .4, .05, c, .55, s * 1.13, K.white); if (s < 0 || c) bx(.05, .4, .05, s * 1.13, .55, c, K.white); }
  }
  bx(2.8, .3, 2.8, 0, 2.15, 0, K.red, { t: .4 }); bx(2.5, .1, 2.5, 0, 2.1, 0, K.dark);
  cy(.07, .8, 0, 2.5, 0, K.metal2, { sg: 6 }); to(.22, .05, 0, 3.4, 0, K.metal, { sg: 10, m: 4, r: [Q, 0, 0] }); bx(.4, .06, .14, 0, 3.15, 0, K.metal2);
});

// 14 Sprungschanze: Anfahrt in +Z, höchster Punkt am Ende
D('schanze', 'Sprungschanze', P, 'schanze sprungschanze rampe sprung kicker jump ramp auto stunt fahrzeug', () => {
  const Pf = []; for (let i = 0; i <= 10; i++) { const t = i / 10; Pf.push([-1.5 + 3 * t, 1.2 * t * t]); } Pf.push([1.5, 0]);
  const R = { r: [0, -Q, 0] };
  pf(Pf, 1.76, 0, 0, 0, K.grey, { ...R, c2: K.metal });
  for (const s of [-1, 1]) pf(Pf, .12, s * .94, 0, 0, K.yellow, R);
  for (let i = 3; i <= 9; i += 2) { const t = i / 10, y = 1.2 * t * t + .005, sl = Math.atan(2.4 * t / 3); bx(1.6, .02, .22, 0, y, -1.5 + 3 * t, K.red, { r: [-sl, 0, 0], c: 1 }); }
});

// 15 Zahlenschloss
D('zahlenschloss', 'Zahlenschloss', G, 'zahlenschloss code tastenfeld schloss pin zahlen passwort tür öffnen rätsel keypad', () => {
  cy(.3, .06, 0, 0, 0, K.dark, { sg: 10 }); cy(.09, .8, 0, .05, 0, K.metal2, { sg: 8 });
  bx(.62, .55, .22, 0, .75, 0, K.navy, { v: .05 }); bx(.52, .06, .02, 0, 1.17, .115, K.green);
  const cl = [K.white, K.white, K.white, K.white, K.white, K.white, K.white, K.white, K.white, K.red, K.light, K.green];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) bx(.13, .08, .04, (i - 1) * .18, .79 + (3 - j) * .088 - .03, .13, cl[j * 3 + i], { v: .03 });
});

// 16 Hebel
D('hebel', 'Hebel', G, 'hebel schalter lever ziehen mechanismus tür öffnen', () => {
  bx(.8, .25, .6, 0, 0, 0, K.dark, { t: .85 }); bx(.5, .06, .4, 0, .25, 0, K.metal2, { t: .9 });
  cy(.1, .3, 0, .3, 0, K.metal, { sg: 8, r: [Q, 0, 0], c: 1 });
  const e = a => [.62 * Math.sin(a), .3 + .62 * Math.cos(a), 0], e1 = a => [.4 * Math.sin(a), .3 + .4 * Math.cos(a), 0];
  rod([0, .3, 0], e(.4), .045, K.metal);
  rod(e1(.4), e(.4), .075, K.red, 8);
  bl(.1, .1, .1, ...(a => [.66 * Math.sin(a), .3 + .66 * Math.cos(a), 0])(.4), K.red, { sg: 8, rg: 5, c2: K.red });
  for (const s of [-1, 1]) bx(.04, .04, .04, s * .3, .31, .21, K.yellow);
});

// 17 Apfel
D('apfel', 'Apfel', 'essen', 'apfel obst frucht rot essen früchte gesund', () => {
  bl(.32, .29, .32, 0, .29, 0, K.red, { sg: 12, rg: 6, c2: 0xff6a4a, v: .06 });
  cy(.03, .16, 0, .5, 0, K.bark2, { sg: 5, r: [0, 0, .2] });
  ex([[0, 0], [.12, .06], [.2, 0], [.12, -.06]], .02, .1, .62, 0, K.green, { r: [0, 0, 0] });
});
