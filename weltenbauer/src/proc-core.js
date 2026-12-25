// Gemeinsame Bausteine für die selbstgebauten Modelle (low-poly, flach schattiert, deterministisch).
import { SZ } from './proc-sizes.js';
export const L = [];            // Registry aller Modelle
let T, M, cc = {};              // THREE, aktuelle Geometrie {p:[],c:[]}, Farb-Cache
const PI = Math.PI, TAU = PI * 2;
export { PI, TAU };

// ---- Palette (sRGB-Hex) ----
export const K = {
  grass: 0x6cc24a, grass2: 0x4fa83d, leaf: 0x3fa346, leaf2: 0x2e8b3c, leafL: 0x8ad24f, bark: 0x8b5a34, bark2: 0x6b4226, wood: 0xc98f4e, wood2: 0xa8703a,
  stone: 0xa7acb5, stone2: 0x7f8590, snow: 0xf4f9ff, ice: 0xb6e6f7, sand: 0xf0d58a, sand2: 0xdcb866, candy: 0xff8fc6, candy2: 0xffffff, lava: 0x3b2a33, lavaG: 0xff6a1f,
  red: 0xe8453c, orange: 0xff9a2e, yellow: 0xffd23f, green: 0x4cc35a, blue: 0x3d8bf2, navy: 0x2b4a9c, purple: 0x9b5de5, pink: 0xff7eb6, cyan: 0x3fd0e0, white: 0xf7f5ef, light: 0xe9e9ee, grey: 0x9aa0a8, dark: 0x3a3d48, black: 0x23252e,
  skin: 0xffcfa0, brown: 0x9b6b43, cream: 0xfff0c8, gold: 0xffc928, metal: 0xb9c3cf, metal2: 0x7d8896, glass: 0x8fd8ff, asphalt: 0x4a4d57, rubber: 0x2c2d33,
};

// ---- Hilfen ----
export const H = (x, y, z) => { let h = Math.imul(Math.round(x * 1e3) | 0, 73856093) ^ Math.imul(Math.round(y * 1e3) | 0, 19349663) ^ Math.imul(Math.round(z * 1e3) | 0, 83492791); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export const rgb = c => typeof c == 'number' ? (cc[c] || (cc[c] = new T.Color(c).toArray())) : c;   // linear
export const mixC = (a, b, t) => { a = rgb(a); b = rgb(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
export const sh = (c, f) => { c = rgb(c); return [c[0] * f, c[1] * f, c[2] * f]; };   // Helligkeit

// ---- Kern: Dreiecke in M schreiben ----
// V: Punkte [x,y,z] lokal, F: Index-Dreiecke. o: {s:[sx,sy,sz], r:[rx,ry,rz] (erst X, dann Z, dann Y), j:Jitter, k:Seed, c:1 (y zentrieren), c2:Farbe oben, v:Farbvariation, open:1}
export function put(V, F, x, y, z, c, o = {}) {
  let y0 = 1e9, y1 = -1e9; for (const v of V) { if (v[1] < y0) y0 = v[1]; if (v[1] > y1) y1 = v[1]; }
  const shf = o.c ? -(y0 + y1) / 2 : 0, j = o.j, s = o.s, r = o.r, sd = (o.k || 0) * 13.7, ca = rgb(c), cb = o.c2 != null ? rgb(o.c2) : ca, vr = o.v == null ? .12 : o.v;
  const W = V.map(v => {
    let [a, b, d] = v; const t = y1 > y0 ? (b - y0) / (y1 - y0) : 0;
    if (j) { const a0 = a + sd, b0 = b, d0 = d; a += (H(a0, b0, d0) - .5) * 2 * j; b += (H(b0, d0 + 3, a0) - .5) * 2 * j; d += (H(d0, a0, b0 + 5) - .5) * 2 * j; }
    b += shf;
    if (s) { a *= s[0]; b *= s[1]; d *= s[2]; }
    if (r) {
      let q, [rx, ry, rz] = r;
      if (rx) { q = b * Math.cos(rx) - d * Math.sin(rx); d = b * Math.sin(rx) + d * Math.cos(rx); b = q; }
      if (rz) { q = a * Math.cos(rz) - b * Math.sin(rz); b = a * Math.sin(rz) + b * Math.cos(rz); a = q; }
      if (ry) { q = a * Math.cos(ry) + d * Math.sin(ry); d = -a * Math.sin(ry) + d * Math.cos(ry); a = q; }
    }
    return [a + x, b + y, d + z, t];
  });
  let vol = 0;
  if (!o.open) for (const [i, k, l] of F) { const A = W[i], B = W[k], C = W[l]; vol += A[0] * (B[1] * C[2] - B[2] * C[1]) - A[1] * (B[0] * C[2] - B[2] * C[0]) + A[2] * (B[0] * C[1] - B[1] * C[0]); }
  for (let [i, k, l] of F) {
    if (vol < 0) [k, l] = [l, k];
    const A = W[i], B = W[k], C = W[l];
    const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], wx = C[0] - A[0], wy = C[1] - A[1], wz = C[2] - A[2];
    if (Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) < 1e-9) continue;
    const f = 1 + (H((A[0] + B[0] + C[0]) * 3, (A[1] + B[1] + C[1]) * 3, (A[2] + B[2] + C[2]) * 3) - .5) * vr;
    for (const P of [A, B, C]) { M.p.push(P[0], P[1], P[2]); M.c.push((ca[0] + (cb[0] - ca[0]) * P[3]) * f, (ca[1] + (cb[1] - ca[1]) * P[3]) * f, (ca[2] + (cb[2] - ca[2]) * P[3]) * f); }
  }
}

// Drehkörper: pr = geschlossenes Profil [[r,y,qz?],…] (r=0 liegt auf der Achse), sg Segmente. o.n = Superellipse-Exponent (2 = rund, 4+ = eckig rund), o.a = Startwinkel
export function lt(pr, sg, x, y, z, c, o = {}) {
  const n = o.n || 2, a0 = o.a || 0, V = [], F = [], m = pr.length;
  for (const [r, yy, q = 1] of pr) for (let k = 0; k < sg; k++) {
    const a = a0 + TAU * k / sg, cs = Math.cos(a), sn = Math.sin(a);
    V.push(n == 2 ? [r * cs, yy, r * q * sn] : [r * Math.sign(cs) * Math.abs(cs) ** (2 / n), yy, r * q * Math.sign(sn) * Math.abs(sn) ** (2 / n)]);
  }
  for (let i = 0; i < m; i++) { const i2 = (i + 1) % m; for (let k = 0; k < sg; k++) { const k2 = (k + 1) % sg, a = i * sg + k, b = i * sg + k2, cc = i2 * sg + k2, d = i2 * sg + k; F.push([a, b, cc], [a, cc, d]); } }
  put(V, F, x, y, z, c, o);
}
// Quader (Boden-Mitte als Anker; o.c=1: Mitte). o.t = Oberseite skaliert (Zahl oder [x,z]), 0 = Spitze, [1,0] = Dachfirst entlang X
export function bx(w, h, d, x, y, z, c, o = {}) {
  let [tw, td] = o.t == null ? [1, 1] : Array.isArray(o.t) ? o.t : [o.t, o.t]; const R = .70711;
  lt([[0, 0], [R, 0], [R * tw, h, tw ? td / tw : 1], [0, h]], 4, x, y, z, c, { ...o, a: PI / 4, s: [w, 1, d] });
}
// Zylinder/Kegel: o.t = Radius oben relativ (0 = Kegel), o.sg Segmente (8)
export function cy(r, h, x, y, z, c, o = {}) { const t = o.t == null ? 1 : o.t; lt([[0, 0], [r, 0], [r * t, h], [0, h]], o.sg || 8, x, y, z, c, o); }
// Ellipsoid (Mitte als Anker). o.sg Segmente, o.rg Ringe
export function bl(rx, ry, rz, x, y, z, c, o = {}) {
  const rg = o.rg || 4, pr = []; for (let i = 0; i <= rg; i++) { const t = PI * i / rg; pr.push([Math.sin(t), -Math.cos(t)]); }
  lt(pr, o.sg || 8, x, y, z, c, { ...o, s: [rx, ry, rz] });
}
// Halbkugel (flacher Boden y=0)
export function hs(rx, ry, rz, x, y, z, c, o = {}) {
  const rg = o.rg || 3, pr = [[0, 0]]; for (let i = 0; i <= rg; i++) { const t = PI / 2 * i / rg; pr.push([Math.cos(t), Math.sin(t)]); }
  lt(pr, o.sg || 8, x, y, z, c, { ...o, s: [rx, ry, rz] });
}
// Torus um die Y-Achse (Mitte als Anker), R Hauptradius, r Röhrenradius
export function to(R, r, x, y, z, c, o = {}) {
  const pr = []; for (let i = 0; i < (o.m || 6); i++) { const t = TAU * i / (o.m || 6); pr.push([R + r * Math.cos(t), r * Math.sin(t)]); }
  lt(pr, o.sg || 12, x, y, z, c, o);
}
// Abgerundeter Quader (Fase s), Boden-Anker
export function rb(w, h, d, s, x, y, z, c, o = {}) {
  const R = .5, e = 1 - 2 * s / Math.min(w, d); lt([[0, 0], [R * e, 0], [R, s], [R, h - s], [R * e, h], [0, h]], 16, x, y, z, c, { ...o, n: o.n || 5, a: 0, s: [w, 1, d] });
}
// Prisma aus Polygon: P=[[x,z],…] in der XZ-Ebene, Höhe h nach oben (Anker y=Boden). holes: weitere Konturen
export function ex(P, h, x, y, z, c, o = {}, holes = []) { prs(P, holes, 0, h, (u, v, w) => [u, w, v], x, y, z, c, o); }
// Profil in der XY-Ebene, Tiefe d entlang Z (zentriert)
export function pf(P, d, x, y, z, c, o = {}, holes = []) { prs(P, holes, -d / 2, d / 2, (u, v, w) => [u, v, w], x, y, z, c, o); }
function prs(P, holes, w0, w1, map, x, y, z, c, o) {
  const area = Q => { let a = 0; for (let i = 0; i < Q.length; i++) { const p = Q[i], q = Q[(i + 1) % Q.length]; a += p[0] * q[1] - q[0] * p[1]; } return a; };
  if (area(P) < 0) P = [...P].reverse(); holes = holes.map(h => area(h) > 0 ? [...h].reverse() : h);
  const all = [P, ...holes], pts = [].concat(...all), V = [], F = [], n = pts.length;
  const fc = T.ShapeUtils.triangulateShape(P.map(p => new T.Vector2(p[0], p[1])), holes.map(h => h.map(p => new T.Vector2(p[0], p[1]))));
  for (const p of pts) V.push(map(p[0], p[1], w0)); for (const p of pts) V.push(map(p[0], p[1], w1));
  for (const [a, b, d] of fc) { const A = pts[a], B = pts[b], C = pts[d], sg = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) > 0; const t = sg ? [a, b, d] : [a, d, b]; F.push([t[0] + n, t[1] + n, t[2] + n], [t[0], t[2], t[1]]); }
  let o0 = 0; for (const Q of all) { for (let i = 0; i < Q.length; i++) { const a = o0 + i, b = o0 + (i + 1) % Q.length; F.push([a, b, b + n], [a, b + n, a + n]); } o0 += Q.length; }
  put(V, F, x, y, z, c, o);
}
// Punkte eines Kreisbogens/Ringsektors als Polygon in (x,z): Mitte (cx,cz), Radien r0..r1, Winkel a0..a1 (x=cos, z=sin)
export function arc(cx, cz, r0, r1, a0, a1, n = 8) {
  const P = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; P.push([cx + r1 * Math.cos(a), cz + r1 * Math.sin(a)]); }
  for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; P.push([cx + r0 * Math.cos(a), cz + r0 * Math.sin(a)]); } return P;
}
// n-Eck / Stern / Herz als Polygon-Punkte
export const ngon = (r, n, a0 = 0) => Array.from({ length: n }, (_, i) => [r * Math.cos(a0 + TAU * i / n), r * Math.sin(a0 + TAU * i / n)]);
export const star = (R, r, n = 5, a0 = PI / 2) => Array.from({ length: n * 2 }, (_, i) => { const q = i % 2 ? r : R, a = a0 + PI * i / n; return [q * Math.cos(a), q * Math.sin(a)]; });
export const heart = (s = 1, n = 28) => { const P = Array.from({ length: n }, (_, i) => { const t = TAU * i / n; return [16 * Math.sin(t) ** 3, 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)]; }), m = Math.min(...P.map(p => p[1])); return P.map(p => [p[0] * s / 32, (p[1] - m) * s / 32]); };

// Gruppen: Teile, die in fn() erzeugt werden, nachträglich skalieren/drehen/verschieben
export function at(p, r, s, fn) {
  const a = M.p.length; fn(); const S = typeof s == 'number' ? [s, s, s] : s || [1, 1, 1];
  for (let i = a; i < M.p.length; i += 3) {
    let X = M.p[i] * S[0], Y = M.p[i + 1] * S[1], Z = M.p[i + 2] * S[2], q;
    if (r) { const [rx, ry, rz] = r;
      if (rx) { q = Y * Math.cos(rx) - Z * Math.sin(rx); Z = Y * Math.sin(rx) + Z * Math.cos(rx); Y = q; }
      if (rz) { q = X * Math.cos(rz) - Y * Math.sin(rz); Y = X * Math.sin(rz) + Y * Math.cos(rz); X = q; }
      if (ry) { q = X * Math.cos(ry) + Z * Math.sin(ry); Z = -X * Math.sin(ry) + Z * Math.cos(ry); X = q; } }
    M.p[i] = X + p[0]; M.p[i + 1] = Y + p[1]; M.p[i + 2] = Z + p[2];
  }
}
// Spiegelt alles, was fn() erzeugt, an der YZ-Ebene (x → -x) und fügt die Kopie hinzu
export function mir(fn) {
  const a = M.p.length, np = (M.parts || []).length; fn(); const b = M.p.length;
  for (let i = a; i < b; i += 9) for (const k of [0, 6, 3]) { M.p.push(-M.p[i + k], M.p[i + k + 1], M.p[i + k + 2]); M.c.push(M.c[i + k], M.c[i + k + 1], M.c[i + k + 2]); }
  for (const q of (M.parts || []).slice(np)) M.parts.push({ ...q, a: q.a + (b - a) / 3, b: q.b + (b - a) / 3, pivot: q.pivot && [-q.pivot[0], q.pivot[1], q.pivot[2]] }); /* drehbare Teile mitspiegeln */
}
// n Kopien um die Y-Achse: fn(i) baut Teil i, jede Kopie wird um 2π·i/n gedreht
export function rad(n, fn, a0 = 0) { for (let i = 0; i < n; i++) at([0, 0, 0], [0, a0 + TAU * i / n, 0], 1, () => fn(i)); }

// Drehbares Teil (Propeller, Rotor): alles aus fn() wird ein eigenes Teil, das sich beim Spielen um axis ('x'|'y'|'z') dreht.
// pivot: Drehpunkt; ohne Angabe die Mitte der Teil-Box.
export function part(name, axis, fn, pivot) { const a = M.p.length; fn(); (M.parts ??= []).push({ name, axis, a: a / 3, b: M.p.length / 3, pivot }); }

// Zahl der bisher erzeugten Ecken (zum Merken von Bereichen, siehe proc-meer.js)
export const vn = () => M.p.length / 3;

// Modell registrieren. f: {fx:1 (nicht neu zentrieren), g: Verlauf (0.28), emissive, opacity, double}
export function D(id, n, k, t, fn, f = {}) {
  L.push({ id: 'proc/' + id, n, k, t, i: L.length, s: SZ['proc/' + id] || [1, 1, 1], ...(f.emissive ? { emissive: true } : {}), ...(f.opacity ? { opacity: f.opacity } : {}), ...(f.double ? { double: true } : {}),
    build(THREE) {
      T = THREE; cc = {}; M = { p: [], c: [] }; fn();
      const p = M.p, col = M.c, N = p.length / 3; let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
      for (let i = 0; i < N; i++) for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], p[i * 3 + a]); mx[a] = Math.max(mx[a], p[i * 3 + a]); }
      const dx = f.fx ? 0 : -(mn[0] + mx[0]) / 2, dy = f.fx ? 0 : -mn[1], dz = f.fx ? 0 : -(mn[2] + mx[2]) / 2, g = f.g == null ? .28 : f.g, hh = mx[1] - mn[1] || 1;
      for (let i = 0; i < N; i++) { p[i * 3] += dx; p[i * 3 + 1] += dy; p[i * 3 + 2] += dz; const t = (p[i * 3 + 1] - (mn[1] + dy)) / hh, q = 1 - g * (1 - t) ** 1.3; col[i * 3] *= q; col[i * 3 + 1] *= q; col[i * 3 + 2] *= q; }
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(p, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); geo.computeVertexNormals(); geo.userData.d = [dx, dy, dz]; /* Verschiebung beim Zentrieren */
      if (M.parts) geo.userData.parts = M.parts.map(q => { let pv = q.pivot ? [q.pivot[0] + dx, q.pivot[1] + dy, q.pivot[2] + dz] : null; if (!pv) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = q.a; i < q.b; i++) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[i * 3 + k]); hi[k] = Math.max(hi[k], p[i * 3 + k]); } pv = lo.map((v, k) => (v + hi[k]) / 2); } return { ...q, pivot: pv }; });
      return geo;
    } });
}
