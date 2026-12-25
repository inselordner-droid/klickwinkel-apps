// Meerestiere, Fischschwärme und Vögel, die sich bewegen (Bewegung im Shader: tier-anim.js). Vorne = +Z, Maße in cm.
// Je Ecke zwei Zusatzwerte aT und aU (je 4 Zahlen, alles 0 = bewegt sich nicht mit); ihre Bedeutung steht je Tierart unten und in tier-anim.js.
import { D, L, vn, put, lt, cy, ex, at, mir, PI, TAU } from './proc-core.js';
import { tb, eb, kl, kp, cn, ey, sf } from './proc-tiere.js';
const W = 0xffffff, B = 0x23242c, O = 0xff9a2e, H = PI / 2, F = [H, 0, 0];
let TG = [];
/* merkt sich für alle Ecken aus fn() die Werte v(x, y, z) → [8 Zahlen]; x, y, z in cm wie im Bauplan. m(x, y, z) rechnet einen Punkt in fertige Meter um */
const tag = (v, fn, arm) => { const a = vn(); fn(); TG.push([a, vn(), v, arm]); };
function TI(id, n, t, th, fn, f = {}) {
  D(id, n, 'tiere', t, () => { at([0, 0, 0], 0, .01, () => { TG = []; kl(1e-3, 1e-3, 1e-3, 0, 0, 0, W, 0, 4, 2); fn(); }); }, f);
  const e = L.at(-1), bau = e.build; e.th = th;
  e.build = T => {
    const g = bau(T), p = g.attributes.position, N = p.count; if (!TG.length) return g; const S = f.fx ? [0, 0, 0] : null, tag = TG;
    /* Verschiebung beim Zentrieren: die erste Ecke lag (fast) im Nullpunkt */
    const d = S || [p.getX(0), p.getY(0), p.getZ(0)], m = (x, y, z) => [x * .01 + d[0], y * .01 + d[1], z * .01 + d[2]], aT = new Float32Array(N * 4), aU = new Float32Array(N * 4), arm = tag.some(t => t[3]), aV = arm && new Float32Array(N * 4), aW = arm && new Float32Array(N * 4);
    for (const [a, b, v] of tag) for (let i = a; i < b && i < N; i++) { const r = v((p.getX(i) - d[0]) * 100, (p.getY(i) - d[1]) * 100, (p.getZ(i) - d[2]) * 100, m); aT.set(r.slice(0, 4), i * 4); aU.set(r.slice(4, 8), i * 4); if (r.length > 8) { aV.set(r.slice(8, 12), i * 4); aW.set(r.slice(12, 16), i * 4); } }
    g.setAttribute('aT', new T.BufferAttribute(aT, 4)); g.setAttribute('aU', new T.BufferAttribute(aU, 4)); if (arm) { g.setAttribute('aV', new T.BufferAttribute(aV, 4)); g.setAttribute('aW', new T.BufferAttribute(aW, 4)); } return g;
  };
}
/* weiche Kurve durch Punkte [a, b, …], n Schritte je Abschnitt */
const kurve = (P, n) => { const R = []; for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < n; k++) { const t = k / n, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; R.push(b.map((_, j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); } R.push(P.at(-1)); return R; };
/* flache Flosse: Umriss [[x, z], …], beidseitig gespiegelt; r = Neigung */
const fl = (P, h, x, y, z, c, r) => mir(() => ex(P, h, x, y, z, c, { r }));
/* böse Augenbraue */
const br = (x, y, z, a, b, w, c, s = 1) => mir(() => kl(9 * s, 3.2 * s, 6 * s, x, y, z, c, [b, a, w], 6, 3));

/* ---- Kraken: aT = (Stelle am Arm 0…1, Phase, Richtung x, Richtung z), aU = (Armlänge in m, Gewicht beim Schlagen, Ansatz x und z), aV = (Mittellinie x, y, z, Nummer des Arms), aW = (Richtung der Mittellinie, Ansatz y) ---- */
function krake(c, c2, hell, arme, kopf, fein = 3) {
  kopf();
  arme.forEach(([a, P, r0, ph, wucht], nr) => {
    const dx = Math.cos(a), dz = Math.sin(a), K = kurve(P, fein), n = K.length - 1, len = K.reduce((s, q, i) => i ? s + Math.hypot(q[0] - K[i - 1][0], q[1] - K[i - 1][1]) : 0, 0);
    const Q = K.map(([R, y, q], i) => { const t = i / n; return [dx * R - dz * q, y, dz * R + dx * q, r0 * (1 - t) ** .75 + r0 * .1]; });
    /* zu welchem Ring des Schlauchs gehört die Ecke? Abstand = Ringradius und in der Ringebene (auch in der eingerollten Spitze eindeutig) */
    const T = Q.map((_, i) => { const A = Q[Math.max(0, i - 1)], C = Q[Math.min(n, i + 1)], t = [0, 1, 2].map(k => C[k] - A[k]), l = Math.hypot(...t) || 1; return t.map(v => v / l); });
    const wo = (x, y, z) => { let b = 0, bd = 1e9; for (let i = 0; i <= n; i++) { const [a, c, e, r] = Q[i], u = x - a, v = y - c, w = z - e, d = Math.abs(Math.hypot(u, v, w) - r) + Math.abs(u * T[i][0] + v * T[i][1] + w * T[i][2]); if (d < bd) { bd = d; b = i / n; } } return b; };
    const werte = (s, m) => { const i = Math.round(s * n), c = m(...Q[i].slice(0, 3)), b = m(...Q[0].slice(0, 3)); return [Math.max(.002, s), ph, dx, dz, len * .01, wucht, b[0], b[2], ...c, nr, ...T[i], b[1]]; };
    tag((x, y, z, m) => werte(wo(x, y, z), m), () => tb(Q, (z, y, x, i) => (i + nr) % 5 === 2 ? c2 : c, 7), true); {
      /* Saugnäpfe auf der Innenseite, zwei Reihen */
      for (let i = 2; i < n - 1; i++) { const A = K[i - 1], C = K[i + 1], tx = C[0] - A[0], ty = C[1] - A[1], l = Math.hypot(tx, ty) || 1; let nx = -ty / l, ny = tx / l; const r = Q[i][3], w = Math.atan2(nx, ny), s = i % 2 ? 1 : -1;
        const R = K[i][0] + nx * r * .8, y = K[i][1] + ny * r * .8, q = K[i][2] + s * r * .4; tag((x, y, z, m) => werte(i / n, m), () => lt([[r * .42, 0], [r * .32, r * .34], [0, r * .34], [0, 0]].slice(0, 3), 5, dx * R - dz * q, y, dz * R + dx * q, hell, { r: [0, -a, -w], v: .05 }), true); }
    }
  });
}
const RK = 0xd9483b, RK2 = 0xb8323a, RH = 0xffd9b8;
/* Armform: [Abstand, Höhe, seitlich]; h = Höhe des Bogens, w = Weite, e = Einrollen an der Spitze */
const arm = (w, h, q, e = 1) => [[95, 175, 0], [215, 95, q * .1], [w * .72, 105 + h * .12, q * .35], [w * .95, 90 + h * .5, q * .7], [w, 90 + h * .82, q], [w - 45 * e, 95 + h, q * 1.1], [w - 105 * e, 88 + h * .93, q], [w - 112 * e, 90 + h * .8, q * .9], [w - 78 * e, 92 + h * .78, q * .85]];
TI('riesenkrake', 'Riesenkrake', 'krake kraken oktopus octopus tintenfisch monster piraten meer wasser seeungeheuer', 'piraten', () => krake(RK, RK2, RH, [
  [H - .42, arm(520, 215, -60), 46, 0, 1], [H + .42, arm(560, 330, 50), 46, 1.9, 1], [H - 1.12, arm(600, 420, 60), 48, 3.4, .8], [H + 1.12, arm(590, 250, -70), 48, 5.1, .8],
  [-.3, arm(560, 520, -50), 46, 2.6, .45], [PI + .3, arm(570, 460, 60), 46, .8, .45], [-1.15, arm(520, 600, 40), 44, 4.2, .25], [PI + 1.15, arm(540, 540, -40), 44, 5.9, .25]], () => {
  /* Leib und Kopf */
  eb(150, 95, 145, 175, 0, (z, y) => y < -.35 ? 0xe9785f : RK, 0, 12, 6);
  tb([[0, 190, 0, 118], [0, 270, 6, 132], [0, 360, -4, 158], [0, 460, -26, 172], [0, 560, -58, 150], [0, 635, -92, 98], [0, 672, -116, 36]], (z, y, x, i) => (Math.sin(y * .05 + x * .03) * Math.sin(x * .045 + z * .03) > .55 && z < 60) ? RK2 : RK, 12);
  /* Flecken auf der Stirn, Augenwülste, Gesicht */
  [[-52, 520, 78, 20], [30, 560, 58, 26], [84, 505, 70, 15], [-15, 610, 8, 17]].forEach(([x, y, z, r]) => kl(r, r * .9, r * .55, x, y, z, 0xf0745a, [-.45, x * .006, 0], 7, 3));
  kp(58, 54, 40, 82, 338, 118, RK2, [0, .45, 0], 10, 5); ey(84, 340, 146, 47, .42);
  mir(() => kl(62, 17, 30, 80, 392, 146, RK2, [.25, .42, .4], 8, 4));
  /* Schnabelmaul mit Zähnen */
  kl(62, 34, 26, 0, 246, 134, 0x5a1424, [.1, 0, 0], 10, 5); kl(40, 15, 16, 0, 230, 147, 0xff8f8a, [.1, 0, 0], 8, 3);
  mir(() => [[14, 272], [40, 264]].forEach(([x, y]) => cn(9, 24, x, y, 154 - x * .22, W, [PI, 0, 0], 4))); mir(() => cn(8, 18, 28, 218, 148, W, 0, 4));
  mir(() => tb([[118, 205, 58, 14], [140, 215, 40, 20], [150, 232, 10, 12]], RK2, 6));
}), { g: .2 });
TI('krake', 'Kleine Krake', 'krake oktopus octopus tintenfisch meer wasser tentakel', 'wasser', () => krake(0x9b6be0, 0x7a4bc4, 0xffd0ec, [...Array(8)].map((_, i) => { const a = H + .39 + i * TAU / 8, w = 50 + (i * 37 % 13); return [a, [[12, 22, 0], [26, 10, 0], [w * .8, 7, 4], [w, 12 + (i % 3) * 4, 8], [w - 3, 22 + (i % 3) * 5, 10], [w - 11, 22 + (i % 3) * 5, 9]], 8.5, i * 2.4, .6]; }), () => {
  eb(22, 16, 21, 26, 0, 0x9b6be0, 0, 9, 5); tb([[0, 28, 0, 19], [0, 44, -1, 25], [0, 62, -5, 25], [0, 76, -10, 15], [0, 81, -12, 4]], 0x9b6be0, 9);
  [[-9, 68, 13, 4], [7, 73, 9, 5], [13, 63, 14, 3]].forEach(([x, y, z, r]) => kl(r, r, r * .6, x, y, z, 0xc6a2f7, [-.5, 0, 0], 6, 3)); ey(10.5, 47, 21.5, 7.5, .3); tb([[-7, 35, 21, 1], [0, 32.5, 23, 1.2], [7, 35, 21, 1]], 0x4a2880, 4); kp(4, 2.6, 2, 16, 39, 18, 0xff9fd0);
}, 2));

/* ---- Haie, Delfin, Wal: Körperwelle nur aus der Lage der Ecke, keine Zusatzwerte ---- */
const kiemen = (x, y, z, h, c) => mir(() => [0, 1, 2].forEach(i => kl(2, h - i * 2, 2.4, x - i * .4, y, z - i * 9, c, [.25, 0, 0], 4, 3)));
function hai(c, bauch, d, hammer) {
  const Q = [[0, 66, hammer ? 186 : 222, hammer ? 20 : 8], [0, 66, hammer ? 172 : 196, hammer ? 32 : 30], [0, 68, 150, 47], [0, 72, 90, 60], [0, 74, 25, 62], [0, 73, -45, 50], [0, 72, -110, 31], [0, 74, -165, 15], [0, 76, -192, 9]];
  tb(Q, (z, y) => y < 58 + Math.max(0, -z) * .1 ? bauch : c, 10, 0, 0, [.82, 1, 1]);
  sf([[18, 0], [-34, 62], [-52, 66], [-46, 40], [-56, 0]], 9, 128, 40, d); sf([[8, 0], [-14, 22], [-24, 22], [-24, 0]], 6, 100, -112, d);
  sf([[14, -4], [-28, 62], [-62, 96], [-56, 58], [-30, 2], [-44, -28], [-62, -54], [-34, -42], [-6, -12]], 9, 77, -186, d);
  fl([[0, 20], [62, -26], [78, -52], [52, -46], [0, -30]], 7, 36, 44, 62, d, [0, 0, -.42]); fl([[0, 10], [24, -12], [28, -26], [0, -14]], 5, 20, 46, -92, d, [0, 0, -.5]);
  kiemen(47, 78, hammer ? 96 : 92, 17, 0x33475a);
}
TI('hai', 'Hai', 'hai weißer hai shark fisch raubfisch piraten meer wasser gefahr', 'piraten', () => {
  const c = 0x5b86a8, d = 0x456d8e; hai(c, 0xf2f6f8, d);
  /* offenes Maul mit zwei Zahnreihen */
  kl(29, 15, 34, 0, 43, 158, 0x7d1f33, [.12, 0, 0], 10, 4); kl(25, 8, 28, 0, 32, 156, 0xf2f6f8, [.16, 0, 0], 10, 4); kl(16, 5, 20, 0, 40, 166, 0xff8a94, [.12, 0, 0], 7, 3);
  mir(() => [[6, 190], [16, 183], [24, 170], [27, 156]].forEach(([x, z]) => { cn(4.4, 11, x, 53, z, W, [PI, 0, 0], 4); cn(3.8, 9, x * .9, 37, z - 3, W, 0, 4); }));
  ey(33, 84, 160, 10.5, 1.05); br(33, 96, 160, 1, .1, -.45, d, 1.5); kp(2.4, 1.8, 3, 9, 77, 213, 0x33475a);
});
TI('hammerhai', 'Hammerhai', 'hammerhai hai hammerhead shark raubfisch piraten meer wasser gefahr', 'piraten', () => {
  const c = 0x7c8f86, d = 0x61746c; hai(c, 0xf5f1e4, d, 1);
  /* der Hammer: breiter Querbalken, Augen ganz außen */
  tb([[-92, 68, 180, 6], [-88, 68, 183, 17], [-56, 67, 196, 19], [0, 66, 206, 21], [56, 67, 196, 19], [88, 68, 183, 17], [92, 68, 180, 6]], (z, y) => y < 60 ? 0xf5f1e4 : c, 8, 0, 0, [1, .82, 1]);
  ey(97, 70, 184, 11, 1.25); br(95, 80, 186, 1.2, 0, -.35, d, 1.4); mir(() => kl(3, 2.4, 3, 40, 70, 217, 0x3a4640));
  kl(23, 11, 25, 0, 40, 160, 0x7d1f33, [.12, 0, 0], 9, 4); kl(20, 6, 21, 0, 31, 158, 0xf5f1e4, [.16, 0, 0], 9, 4); mir(() => [[5, 183], [14, 177], [20, 164]].forEach(([x, z]) => { cn(3.8, 9, x, 47, z, W, [PI, 0, 0], 4); cn(3.2, 7, x * .9, 35, z - 3, W, 0, 4); }));
});
TI('delfin', 'Delfin', 'delfin dolphin tümmler meer wasser freund', 'wasser', () => {
  const c = 0x4f9fd8, d = 0x3b83bb, l = 0xeaf5fb; tb([[0, 42, 112, 6], [0, 43, 92, 9], [0, 46, 84, 19], [0, 50, 62, 26], [0, 50, 20, 32], [0, 49, -25, 27], [0, 49, -65, 16], [0, 51, -98, 7]], (z, y) => y < 40 ? l : c, 9, 0, 0, [.88, 1, 1]);
  sf([[14, 0], [-14, 32], [-26, 34], [-20, 0]], 6, 78, 2, d); fl([[0, 9], [30, -14], [38, -32], [22, -24], [0, -14]], 5, 19, 32, 40, d, [0, 0, -.5]); fl([[0, 12], [30, -12], [40, -30], [18, -20], [0, -12]], 6, 0, 49, -100, d, [0, 0, 0]);
  ey(21, 56, 70, 5.6, 1); tb([[-15, 40, 78, 1], [-7, 38.5, 100, 1], [0, 38, 113, 1], [7, 38.5, 100, 1], [15, 40, 78, 1]], 0x2c5f8c, 4); kp(4.5, 3, 5, 19, 45, 76, 0xffb3c4);
});
TI('wal', 'Blauwal', 'wal blauwal whale riese meer wasser', 'wasser', () => {
  const c = 0x3f6fb5, d = 0x315a98, l = 0xdfeaf5; tb([[0, 150, 440, 40], [0, 155, 415, 98], [0, 165, 340, 140], [0, 170, 220, 158], [0, 170, 80, 160], [0, 170, -80, 128], [0, 178, -230, 74], [0, 190, -340, 34], [0, 196, -390, 18]], (z, y, x) => y < 135 + Math.max(0, -z) * .12 ? (Math.abs(x) % 44 < 15 && z > 40 ? 0xb8cfe6 : l) : c, 14);
  tb([[-134, 140, 330, 4], [-118, 132, 390, 5], [-70, 128, 436, 5], [0, 126, 452, 5], [70, 128, 436, 5], [118, 132, 390, 5], [134, 140, 330, 4]], 0x274878, 4);
  fl([[0, 40], [120, -40], [150, -100], [90, -80], [0, -40]], 18, 118, 80, 200, d, [0, 0, -.45]); fl([[0, 40], [110, -20], [160, -90], [80, -62], [0, -40]], 16, 0, 188, -400, d, [0, 0, .08]); sf([[20, 0], [-20, 34], [-36, 34], [-40, 0]], 14, 262, -210, d);
  ey(134, 176, 330, 15, 1.2); kl(16, 7, 22, 0, 322, 250, d);
});
/* Rochen: Flügelschlag aus |x|; Qualle: Glocke pumpt, Fäden wehen (aT.x = 1 für Fäden) */
TI('rochen', 'Rochen', 'rochen manta ray meer wasser', 'wasser', () => {
  const c = 0x4a5f9e, d = 0x3b4d86; eb(34, 13, 66, 20, 0, (z, y) => y < -.2 ? W : c, 1, 10, 7);
  mir(() => { const P = [[[16, 50], [52, 28], [52, -34], [14, -52]], [[52, 28], [86, 2], [86, -30], [52, -34]], [[86, 2], [122, -34], [118, -42], [86, -30]]]; P.forEach((p, i) => { ex(p, 7 - i * 1.6, 0, 18, 0, i > 1 ? d : c, { t: 1 }); ex(p, 2, 0, 16.4, 0, W); }); });
  [[20, 14, -8, 5], [34, 4, 10, 4], [42, -14, -10, 5], [60, -8, 2, 3.5]].forEach(([x, z, , r]) => kp(r, 1.6, r, x, 25 - x * .02, z, 0x8fa8e6, 0, 6, 2)); fl([[0, 8], [6, 12], [10, 26], [4, 24], [-2, 6]], 5, 14, 17, 56, d, [0, 0, 0]);
  tb([[0, 20, -60, 4], [0, 21, -95, 2.5], [0, 24, -130, 1.5], [0, 26, -160, 0]], d, 4); ey(23, 28, 46, 5.4, .8);
});
TI('qualle', 'Qualle', 'qualle medusa jellyfish meer wasser glibber', 'wasser', () => {
  const c = 0xff9fd6, d = 0xe873bd; tb([[0, 62, 0, 30], [0, 60, 0, 40], [0, 74, 0, 39], [0, 92, 0, 29], [0, 104, 0, 14], [0, 107, 0, 3]], (z, y, x, i) => i < 1 ? 0xffd3ee : i === 1 ? d : c, 12);
  [...Array(6)].forEach((_, i) => { const a = i * TAU / 6; kl(5, 4, 5, Math.cos(a) * 26, 90, Math.sin(a) * 26, 0xffc8ea, 0, 6, 3); });
  tag((x, y) => [1, Math.atan2(x, y), 0, 0, Math.max(0, (62 - y) / 60), 0, 0, 0], () => { [...Array(9)].forEach((_, i) => { const a = i * TAU / 9, r = i % 3 ? 27 : 10, w = i % 3 ? 1.6 : 4.5; tb([0, 1, 2, 3, 4].map(k => [Math.cos(a) * r + Math.sin(k * 1.8 + i) * 4, 64 - k * (i % 3 ? 14 : 11), Math.sin(a) * r + Math.cos(k * 1.8 + i) * 4, w * (1 - k * .18)]), i % 3 ? d : 0xffd3ee, 4); }); }); ey(11, 78, 36, 6, .28); tb([[-5, 70, 38, .9], [0, 68, 39, 1], [5, 70, 38, .9]], 0x9c3a7c, 4);
}, { opacity: .92 });

/* ---- Schwärme: aT = (Mitte des Tiers x, y, z in m, Phase), aU = (0 Nase … 1 Schwanz oder Abstand der Flügelecke vom Leib in m, 0, Umlauf je Zeiteinheit (0 = Zug nach vorn), Ausschlag in m) ---- */
let zuf = 1; const R = () => { zuf = zuf * 16807 % 2147483647; return zuf / 2147483647; };
/* kleiner Fisch um den Nullpunkt: l Länge, h Höhe, w Breite, o = { c Rücken, b Bauch, s(i) Farbe je Ring, f Flosse } */
function mini(l, h, w, o) {
  const f = o.f ?? o.c; tb([[0, 0, .5, 0], [0, .04, .3, .72], [0, 0, .02, 1], [0, 0, -.24, .6], [0, 0, -.38, .22]], (z, y, x, i) => (o.s && o.s(i)) ?? (y > (o.g ?? 0) ? o.c : o.b), o.k || 4, 0, 0, [w / 2, h / 2, l]);
  const fin = (P, c) => put([...P.map(([z, y]) => [0, y * h, z * l]), [w * .13, P.reduce((a, q) => a + q[1], 0) / P.length * h, P.reduce((a, q) => a + q[0], 0) / P.length * l], [-w * .13, P.reduce((a, q) => a + q[1], 0) / P.length * h, P.reduce((a, q) => a + q[0], 0) / P.length * l]], P.flatMap((_, i) => { const n = P.length, k = (i + 1) % n; return [[i, k, n], [k, i, n + 1]]; }), 0, 0, 0, c);
  fin([[-.3, 0], [-.56, .55], [-.46, 0], [-.56, -.5]], f); fin([[.12, .42], [-.12, .78], [-.2, .3]], f); if (o.gross) { fin([[.05, -.4], [-.1, -.75], [-.16, -.3]], f); }
  mir(() => kl(w * .07, h * .1, l * .035, w * .3, h * .1, l * .33, B, 0, 4, 2));
}
function setze(l, x, y, z, yaw, om, amp, bau) { tag((X, Y, Z, m) => { const s = .5 - ((X - x) * Math.sin(yaw) + (Z - z) * Math.cos(yaw)) / l; return [...m(x, y, z), x * .37 + y * .61 + z * .23, Math.max(0, Math.min(1.1, s)), 0, om, amp * l * .01]; }, () => at([x, y, z], [0, yaw, 0], 1, bau)); }
/* Wirbel: n Fische auf Kreisen in mehreren Lagen, dicht aber nicht ineinander; v = Tempo in cm je Zeiteinheit */
function wirbel(n, [r0, r1], hoch, l, v, bau, gegen = 0) {
  for (let i = 0; i < n; i++) { const t = (i + .5) / n, y = hoch * (.06 + .88 * ((i * .618) % 1)), bauch = Math.sqrt(1 - ((y / hoch - .5) * 1.7) ** 2), rr = (r0 + (r1 - r0) * Math.sqrt(R())) * (.45 + .55 * bauch), a = i * TAU * .7549 + t, x = Math.cos(a) * rr, z = Math.sin(a) * rr, s = R() < gegen ? -1 : 1, om = s * v / rr; setze(l, x, y + l * .4, z, Math.atan2(z * s, -x * s), om, .13, () => bau(i)); }
}
TI('schwarm-sardinen', 'Sardinenschwarm', 'schwarm fischschwarm sardinen silber fische hering meer wasser', 'wasser', () => { zuf = 7; wirbel(56, [50, 135], 170, 52, 95, i => mini(52, 17, 11, { c: i % 4 ? 0x5f8fb8 : 0x4d7ba6, b: 0xf3f8fc, f: 0xa9bfd0 })); }, { g: .06 });
TI('schwarm-riff', 'Bunte Riff-Fische', 'schwarm fischschwarm korallenfische tropisch bunt fische riff meer wasser', 'wasser', () => { zuf = 21; const A = [[0xffd23f, 0xffe98a, 0x2f6fe0], [0x2f8cf0, 0x6fb8ff, 0xffd23f], [0xff5f8f, 0xffa3bd, 0xffffff], [0x35c88a, 0x9df0c8, 0xff9a2e], [0x9b5de5, 0xd0a8ff, 0xffd23f]];
  wirbel(24, [45, 125], 150, 48, 62, i => { const [c, b, s] = A[i % 5]; mini(48, i % 5 === 1 ? 25 : 34, 13, { c, b, f: s, s: k => k === 2 && i % 5 !== 1 ? s : null, gross: 1 }); }, .35); }, { g: .06 });
TI('schwarm-clown', 'Clownfisch-Schwarm', 'schwarm fischschwarm clownfische anemonenfisch orange fische riff meer wasser', 'wasser', () => { zuf = 5; wirbel(14, [40, 95], 110, 42, 48, () => { tb([[0, 0, 20, 0], [0, 1, 15, 6.5], [0, 1, 9, 10], [0, 1, 6, 10.6], [0, 0, 0, 10.8], [0, 0, -4, 9.6], [0, 0, -10, 6], [0, 0, -15, 3]], (z, y, x, i) => i === 3 || i === 5 ? W : i === 7 ? B : 0xff7a1f, 6, 0, 0, [.55, 1, 1]); sf([[2, 0], [-10, 9], [-14, 8], [-9, 0], [-14, -8], [-10, -9]], 2, 0, -14, 0xff7a1f); sf([[8, 0], [0, 7], [-9, 5], [-9, -1]], 2, 9, 0, 0xff7a1f); mir(() => { kl(.8, 2.6, 2.6, 4.6, 3, 13, W, 0, 5, 2); kl(.8, 1.6, 1.6, 5.2, 3, 13.4, B, 0, 4, 2); }); }, .3); }, { g: .06 });
/* Zug: alle schauen nach vorn */
const zug = (P, l, amp, bau) => P.forEach(([x, y, z], i) => setze(l, x, y, z, 0, 0, amp, () => bau(i)));
TI('schwarm-thunfisch', 'Thunfisch-Schwarm', 'schwarm fischschwarm thunfische tuna große fische meer wasser', 'wasser', () => zug([[0, 105, 190], [-80, 80, 105], [85, 130, 95], [10, 50, 45], [-140, 130, 5], [135, 65, -15], [-50, 155, -35], [60, 105, -95], [-90, 50, -120], [-5, 125, -185]], 135, .1, i => { mini(135, 40, 30, { c: i % 3 ? 0x2f5590 : 0x274a80, b: 0xe6eef5, f: 0xffd23f, k: 6, gross: 1 }); mir(() => put([[12, -4, 28], [34, -10, 4], [12, -5, 10], [14, -8, 16]], [[0, 1, 2], [0, 3, 1], [1, 3, 2], [0, 2, 3]], 0, 0, 0, 0x274a80)); }), { g: .06 });
TI('schwarm-bunt', 'Gemischter Fischschwarm', 'schwarm fischschwarm gemischt bunt kleine fische meer see teich wasser', 'wasser', () => { zuf = 11; const P = [...Array(15)].map((_, i) => [Math.sin(i * 2.4) * (26 + i * 4), 20 + (i * 47 % 85), 95 - i * 13]), A = [[0xff7a3c, 0xffd9a0], [0x3fc6d8, 0xd6fbff], [0xffd23f, 0xfff3b8], [0x6a7ee8, 0xd8e0ff]]; zug(P, 38, .14, i => { const [c, b] = A[i % 4]; mini(40 + i % 3 * 8, i % 4 === 2 ? 27 : 18, 12, { c, b, f: c, gross: i % 2 }); }); }, { g: .06 });

/* ---- Vögel: aT = (Seite ±1 Flügel | 3 Beine, Abstand von der Schulter in m, Schulter x, Schulter y | Hüfte y), aU = (Ellbogen in m, Schulter z | Hüfte z) ---- */
/* o: r Leib [breit, hoch, lang], y Höhe des Leibs, k Kopf [Radius, y, z], w Flügel [Ellbogen, Länge, Tiefe innen, Tiefe außen], Farben c Leib, b Bauch, f Schwungfedern, d Deckfedern, e Flügelspitze, kc Kopf, s Schnabel, ko/sc = Kopf und Schnabel selbst bauen */
function vogel(o) {
  const [bx, by, bz] = o.r, Y = o.y, [kr, ky, kz] = o.k, [el, ln, t1, t2] = o.w, sx = bx * .6, sy = Y + by * .45, sz = bz * .22, bein = o.bein ?? 10, hz = -bz * .1, kc = o.kc ?? o.c;
  eb(bx, by, bz, Y, 0, o.mal || ((z, y) => y < -.15 ? o.b : o.c), 1, 9, 7);
  if (o.hals) tb(o.hals, kc, 6); (o.ko || (() => eb(kr, kr * .95, kr, ky, kz, (z, y) => o.kb != null && y < -.1 && z > -.3 ? o.kb : kc, 0, 9, 5)))();
  /* Schwanz: Fächer */
  const sl = o.schwanz ?? bz * .9; [-1, 0, 1].forEach(i => ex([[-bx * .22, 0], [bx * .22, 0], [bx * .3, -sl], [0, -sl * 1.1], [-bx * .3, -sl]], 2.4 + (i ? 0 : .8), i * bx * .16, Y + by * .12 - (i ? .6 : 0), -bz * .8, o.sf ?? o.f, { r: [-.1, i * .3, 0] }));
  tag((x, y, z, m) => { const q = m(sx, sy, sz); return [Math.sign(x) || 1, Math.max(0, (Math.abs(x) - sx) * .01), q[0], q[1], el * .01, q[2], 0, 0]; }, () => mir(() => {
    const X = sx, v = 2.6; /* Schwungfedern unten, Deckfedern oben */
    ex([[-sx * .5, t1 * .4], [el, t1 * .46], [el, -t1 * .62], [el * .5, -t1 * .56], [-sx * .5, -t1 * .5]], v, X, sy - 1.4, sz, o.f);
    const n = o.finger || 4, Z = []; for (let i = 0; i <= n; i++) { const t = i / n, x = el + (ln - el) * (1 - t * .92), z = -t2 * (.5 + .45 * t); Z.push([x, z - t2 * .16]); if (i < n) Z.push([x - (ln - el) * .16, z + t2 * .1]); }
    ex([[el, t1 * .46], [el + (ln - el) * .45, t1 * .36], [ln * .97, -t2 * .34], ...Z, [el, -t1 * .62]], v, X, sy - 1.4, sz, o.e ?? o.f);
    ex([[-sx * .5, t1 * .5], [el, t1 * .52], [el, -t1 * .12], [-sx * .5, -t1 * .1]], v + 2.4, X, sy - 1.2, sz, o.d ?? o.c); ex([[el, t1 * .52], [el + (ln - el) * .42, t1 * .41], [el + (ln - el) * .66, t1 * .06], [el + (ln - el) * .3, -t1 * .05], [el, -t1 * .12]], v + 2, X, sy - 1.2, sz, o.d ?? o.c);
    if (o.band) ex([[0, -t1 * .1], [el, -t1 * .12], [el, -t1 * .3], [0, -t1 * .28]], v + 1.4, X, sy - 1.2, sz, o.band);
  }));
  tag((x, y, z, m) => { const q = m(0, Y - by * .6, hz); return [3, 0, 0, q[1], 0, q[2], 0, 0]; }, () => mir(() => { const l = Y - by * .6, fx = bx * .4; tb([[fx, 1, hz + 1, bein * .13], [fx, l * .5, hz - (o.knie || 0), bein * .12], [fx, l + 3, hz, bein * .22]], o.fc ?? O, 4); [-.45, 0, .45].forEach(a => cn(bein * .17, bein * .75, fx, 1.6, hz, o.fc ?? O, [H, a, 0], 4)); }));
  (o.sc || (() => cn(kr * .32, kr * (o.sl || 1), 0, ky - kr * .1, kz + kr * .8, o.s ?? O, F, 6)))(); if (o.auge !== 0) ey(kr * .62, ky + kr * .2, kz + kr * .66, kr * (o.auge || .33), .62);
}
/* Hakenschnabel */
const haken = (y, z, r, l, c, c2) => { tb([[0, y, z, r], [0, y + r * .1, z + l * .5, r * .85], [0, y - r * .5, z + l * .9, r * .5], [0, y - r * 1.5, z + l, 0]], c, 6); if (c2 != null) kl(r * .62, r * .5, l * .42, 0, y - r * .85, z + l * .3, c2); };
TI('moewe', 'Möwe', 'möwe moewe seagull vogel fliegen meer hafen piraten strand', 'piraten', () => vogel({ r: [15, 14, 27], y: 30, k: [11.5, 44, 25], w: [38, 92, 26, 17], c: W, b: W, f: 0xe3e9ee, d: 0x9fb1c0, e: 0x3a4250, s: 0xffb52e, sl: 1.35, schwanz: 20, sf: W, finger: 3, bein: 12 }));
TI('adler', 'Adler', 'adler weißkopfseeadler eagle greifvogel vogel fliegen berge natur', 'natur', () => vogel({ r: [22, 21, 38], y: 46, k: [16, 68, 36], w: [66, 158, 50, 34], c: 0x6b4226, b: 0x5a3620, f: 0x4a2c1a, d: 0x8a5a34, e: 0x3a2214, kc: W, schwanz: 40, sf: W, finger: 5, bein: 20, fc: 0xffc22e, auge: .29,
  hals: [[0, 52, 24, 17], [0, 62, 31, 16]], sc: () => { haken(66, 50, 6.5, 15, 0xffc22e); mir(() => kl(7.5, 2.6, 5.5, 9.5, 77, 48, 0xe4e4e4, [.2, .5, -.4], 6, 3)); } }));
TI('papagei', 'Papagei', 'papagei ara parrot bunt vogel fliegen dschungel piraten', 'piraten', () => vogel({ r: [14, 15, 23], y: 30, k: [14, 50, 17], w: [32, 76, 27, 20], c: 0xe8352f, b: 0xe8352f, f: 0x2f6fe0, d: 0xe8352f, band: 0xffd23f, e: 0x2456b8, schwanz: 46, sf: 0x2f6fe0, finger: 4, bein: 11, fc: 0x5a5560, auge: .34,
  hals: [[0, 34, 9, 12], [0, 44, 14, 12]], sc: () => { haken(49, 28, 6, 13, 0xfff0d0, B); kp(4.5, 6, 5, 8.6, 48, 25, W, [0, .5, 0], 6, 3); [-1, 0, 1].forEach(i => cn(3, 11, i * 3, 61, 10, i ? 0xffd23f : 0xe8352f, [-.9, i * .4, 0], 4)); } }));
TI('rabe', 'Rabe', 'rabe krähe raven crow schwarz vogel fliegen hexe friedhof', 'natur', () => vogel({ r: [15, 15, 28], y: 31, k: [12.5, 49, 25], w: [40, 94, 32, 24], c: 0x343a52, b: 0x2a2f45, f: 0x23273a, d: 0x414967, e: 0x1c2030, schwanz: 28, finger: 5, bein: 13, fc: 0x4c4a58, hals: [[0, 36, 16, 13], [0, 44, 22, 11]], sc: () => tb([[0, 48, 33, 5], [0, 48.5, 41, 4.4], [0, 46, 50, 2.6], [0, 43.5, 55, 0]], 0x55576a, 6), auge: .36 }));
TI('eule', 'Eule', 'eule uhu kauz owl nacht vogel fliegen wald', 'natur', () => vogel({ r: [20, 21, 25], y: 36, k: [20, 62, 10], w: [44, 98, 38, 30], c: 0xa87244, b: 0xf3dcb4, f: 0x7d5230, d: 0xb98050, band: 0xe6c08a, e: 0x6a4527, schwanz: 22, finger: 4, bein: 15, auge: 0,
  ko: () => { eb(21, 18, 18, 62, 9, 0xa87244, 0, 10, 6); mir(() => { kl(11.5, 11.5, 5, 8.8, 63, 22, 0xf7e6c6, [0, .3, 0], 10, 4); cn(5.5, 15, 13, 73, 9, 0x7d5230, [0, 0, -.35], 4); }); }, sc: () => { mir(() => at([9.2, 64, 26.5], [H, .3, 0], 7.6, () => { const q = { v: 0 }; cy(1, .28, 0, 0, 0, 0xffb52e, { sg: 9, ...q }); cy(.62, .36, 0, 0, 0, 0x15161c, { sg: 8, ...q }); cy(.2, .44, .22, 0, -.28, W, { sg: 5, ...q }); })); cn(4, 10, 0, 60, 27, O, [2.3, 0, 0], 4); } }));
TI('flamingo', 'Flamingo', 'flamingo rosa vogel see wasser zoo fliegen', 'natur', () => vogel({ r: [17, 17, 29], y: 96, k: [10, 168, 34], w: [44, 104, 32, 22], c: 0xff8fb4, b: 0xffa8c4, f: 0xff6f9c, d: 0xffa0be, e: 0x3a3040, schwanz: 14, finger: 4, bein: 20, knie: 3, fc: 0xff7a9c, auge: .36,
  hals: [[0, 100, 20, 9], [0, 112, 34, 7], [0, 128, 38, 6], [0, 144, 30, 5.5], [0, 158, 25, 5.5], [0, 167, 29, 6]], sc: () => { tb([[0, 167, 41, 5], [0, 164, 50, 4.6], [0, 157, 55, 3.6]], 0xffe2d2, 6); tb([[0, 157, 55, 3.7], [0, 150, 56, 0]], B, 6); } }));
TI('storch', 'Storch', 'storch stork vogel wiese nest fliegen', 'natur', () => vogel({ r: [18, 18, 32], y: 88, k: [11, 134, 38], w: [50, 122, 38, 27], c: W, b: W, f: 0x2c2f3b, d: W, e: 0x2c2f3b, schwanz: 18, sf: W, finger: 5, bein: 20, knie: 3, fc: 0xf0452e, auge: .34,
  hals: [[0, 94, 22, 12], [0, 108, 34, 8.5], [0, 122, 36, 7.5], [0, 132, 37, 8]], sc: () => tb([[0, 132, 46, 4.4], [0, 130, 62, 3], [0, 127, 82, 0]], 0xf0452e, 6) }));

/* Vogelschwärme: aU.x = Abstand der Flügelecke vom Leib */
function vmini(l, sp, o) {
  tb([[0, 0, .5, 0], [0, .1, .34, .16], [0, 0, 0, .2], [0, 0, -.3, .1], [0, 0, -.5, .02]], (z, y, x, i) => i < 2 && o.k != null ? o.k : y < 0 ? o.b : o.c, 4, 0, 0, [l, l * .9, l]); if (o.s) cn(l * .05, l * .16, 0, l * .05, l * .44, o.s, F, 4);
  if (o.lang) tb([[0, .03, .42, .055], [0, .09, .74, .05], [0, .09, .84, .075], [0, .07, .96, .0]], (z, y, x, i) => i > 2 ? O : o.h ?? o.c, 4, 0, 0, [l, l, l]);
  mir(() => { const P = [[.08, .2], [.5, .24], [1, -.08], [.52, -.2], [.08, -.2]].map(([x, z]) => [x * sp, z * l * 1.1]), n = P.length; ex(P.slice(1, 4), l * .035, 0, 0, 0, o.e ?? o.c); ex([P[0], P[1], P[3], P[4]], l * .045, 0, 0, 0, o.c); void n; });
}
const setzeV = (l, x, y, z, yaw, om, amp, ph, bau) => tag((X, Y, Z, m) => [...m(x, y, z), ph, Math.abs((X - x) * Math.cos(yaw) - (Z - z) * Math.sin(yaw)) * .01, 1, om, amp], () => at([x, y, z], [0, yaw, 0], 1, bau));
TI('schwarm-zugvoegel', 'Zugvögel', 'schwarm vogelschwarm zugvögel gänse wildgänse kraniche v-form fliegen himmel', 'natur', () => { for (let i = 0; i < 11; i++) { const k = (i + 1) >> 1, s = i % 2 ? 1 : -1; setzeV(105, s * k * 118, 40 + k * 9 + (i * 31 % 14), -k * 112 + 280, 0, 0, .62, k * .7 + (s > 0 ? 0 : .5), () => vmini(105, 98, { c: 0x8a7a6a, b: 0xd8cbb8, e: 0x4c4440, h: 0x3a3a44, k: 0x8a7a6a, lang: 1 })); } }, { g: .06 });
TI('schwarm-spatzen', 'Spatzenschwarm', 'schwarm vogelschwarm spatzen sperlinge stare kleine vögel fliegen himmel', 'natur', () => { zuf = 3; for (let i = 0; i < 26; i++) { const y = 30 + 200 * ((i * .618) % 1), rr = 70 + 125 * Math.sqrt(R()), a = i * TAU * .7549, x = Math.cos(a) * rr, z = Math.sin(a) * rr; setzeV(42, x, y, z, Math.atan2(z, -x), 210 / rr, .9, i * 2.1, () => vmini(42, 34, { c: i % 3 ? 0x9a6a42 : 0x7d5433, b: 0xf0dcc0, e: 0x6a4527, k: 0x8a4a2a, s: 0xffb52e })); } }, { g: .06 });
