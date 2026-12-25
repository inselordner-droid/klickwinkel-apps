/* Einrasten für Bauteile (Baukasten-Raster). Reine Rechnung, ohne Browser und ohne three.
   Grundlage: Pos = G + R(yaw)·o. G liegt auf dem Gitter, das ein Nachbarteil vorgibt; o ist der Versatz des Teils zur Kachelmitte.
   T = Kachel, H = Stockwerk, flach = bis zu dieser Höhe Bodenstück, platte = Dicke der Bodenkachel, kante = dünne mittige Teile stehen auf dem Kachelrand */
const P = (T, H, flach, rein, x = {}) => ({ T, H, flach, rein, ...x });
export const PAKETE = {
  dorf: P(3, 3, .9, /^(wall|balcony|fence|hedge|pillar|poles|planks|roof|stairs|road|fountain|overhang|chimney)/),
  natur2: P(3, 3, .35, /^(cliff_|ground_|bridge_|fence_)/),
  bauhaus: P(5, 3.125, .6, /^(building-(?!sample)|roof-|door-)/, { fein: /^door-/ }), /* Fenster bleiben frei: sie brauchen Brüstungshöhe */
  verlies: P(2.8, 3.15, .4, /^(corridor|room|gate|stairs|template-(?!detail$))/, { kante: true, linie: /^template-wall(?!-corner)/, ecke: /^template-wall-corner/ }),
  hoehle: P(2.8, 3.15, .4, /^(corridor|room|gate|stairs|template-(?!detail$))/, { kante: true, linie: /^template-wall(?!-corner)/, ecke: /^template-wall-corner/ }),
  raumschiff: P(2.8, 3.15, .4, /^(corridor|room|gate|stairs|template-(?!detail$))/, { kante: true, linie: /^template-wall(?!-corner)/, ecke: /^template-wall-corner/ }),
  minikerker: P(2.4, 2.4, .2, /^(wall|floor|column|gate|stairs|wood-|dirt$)/),
  station: P(1.7, 1.7, .6, /^(floor|wall(?!-switch|-detail)|balcony|stairs|structure|rail|door)/, { kante: true, ecke: /^wall-corner/ }),
  weltall: P(2.3, 2.3, .3, /^(corridor|platform|structure|rail|terrain|stairs|monorail)/),
  kerker: P(3, 3, .6, /^(wall|floor|stairs|pillar|column|barrier)/, { kante: true, linie: /^wall/, ecke: /^wall_(corner|crossing)/, mauer: true }),
  prototyp: P(3, 3, .8, /^(primitive_(?!cone|cylinder|sphere|torus|pyramid|capsule)|wall|floor|door_|pillar_|cube_prototype)/, { kante: true }),
  restaurant: P(3, 3, .45, /^(wall|floor|door_|pillar_)/, { kante: true }),
  grusel: P(3, 3, .45, /^(floor|fence|arch|post(_|$)|pillar)/, { kante: true }),
  friedhof: P(2.2, 1.6, .2, /^(fence|iron-fence(?!-bar)|stone-wall|brick-wall|column|border-pillar)/, { kante: true }),
  wildnis: P(1.5, 1.5, .2, /^(floor|fence|structure|metal-panel)/, { kante: true }),
  piraten: P(2.5, 2.2, .25, /^(structure|platform|castle-)/),
  miniwald: P(2.2, 2.2, .2, /^(building-|platform|fence|ladder)/, { kante: true }),
  strassenbau: P(6, 2.2, 1.5, /^(empty-|grass-|pavement-|dirt-|rail-|tunnel(?!-assembled)|bridge|pillar|corners|water|terrain|road)/, { platte: 1.1, nicht: /assembled/, versatz: [ /* Stücke, die nach ihrer Box statt nach der Kachel mittig sind (offene Seiten reichen bis zum Kachelrand) */
    [/^(empty-road-(low-|open-|wall-)?corner(-round)?|bridge-(high|low)-corner)$/, [-.375, .375]], [/^empty-road-(end(-round)?|junction|open-side)$/, [-.375, 0]], [/^empty-road-junction-small$/, [0, -.375]], [/^empty-road-parking-junction$/, [0, .375]],
    [/^empty-road-wall-(side|transition)$/, [0, -.375]], [/^empty-road-small-corner$/, [-.5625, .5625]], [/^empty-road-small-(end(-round)?|split)$/, [-.5625, 0]], [/^empty-road-small-junction$/, [0, -.5625]], [/^empty-road-corner-large$/, [2.625, -2.625]], [/^empty-road-corner-large-open$/, [3, 3]]] }),
  rennbahn: P(6, 3, .3, /^(road|rail|fence|barrierwall|overhead|grass$)/),
  turmabwehr: P(4, .8, 1.25, /^(tile|snow-tile|tower-|wood-structure|snow-wood)/, { platte: .8 }),
  eisenbahn: P(5, 2.5, .5, /^(railroad-|track|spline-track)/, { platte: .25 }),
  fabrik: P(1.4, 4.2, .6, /^(structure|top|catwalk|conveyor|floor|door)/),
  huepfen: P(2, 2, 1.05, /^(platform|barrier|floor_wood|structure_|railing|pillar)/, { versatz: [[/^railing_/, [1, 1]]] }),
  plattform: P(1.5, 1.5, .1, /^(brick|block|platform|cloud)/),
  stadt: P(8, 4, .5, /^(road|base|building_[a-h]$)/),
  stadt2: P(8, 4, .5, /^(road|pavement|grass|building-)/),
  rennen: P(10, 2, .8, /^(track|decoration)/),
  weltraum: P(8, 4, .8, /^(terrain|tunnel|basemodule|roofmodule|structure)/),
  megadorf: P(2, 3, .3, /^(wall_(?!bottomcover)|corner_ext|floor_(?!.*overhang)|stairs_exterior_(?!single)|balcony_.*straight|overhang_plaster_(long|short)|overhang_unevenbrick_(long|short)|roof_(roundtiles_|front_brick\d$))/, { linie: /^(wall_|overhang_)/, ecke: /^corner_/, versatz: [ /* Dächer: gerade Kachelzahl = Mitte auf der Kachelgrenze */
    [/^roof_roundtiles_[48]x(4|8|12)$/, [1, 1]], [/^roof_roundtiles_[48]x(6|10|14)$/, [1, 0]], [/^roof_roundtiles_6x(4|8|12)$/, [0, 1]], [/^roof_roundtiles_6x(6|10|14)$/, [0, 0]], [/^roof_front_brick[48]$/, [1, 1]], [/^roof_front_brick\d$/, [0, 1]], [/^balcony_/, [0, 0]]] }),
  mittelalter: P(4, 1, .5, /^(hex_|wall_|fence_)/, { sechs: true }),
};
const RAD = Math.PI / 180, mod = (a, n) => ((a % n) + n) % n, wickel = d => Math.round(mod(d, 360) * 1000) / 1000 % 360;
export const drehe = (x, z, deg) => { const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD); return [x * c + z * s, -x * s + z * c]; };

/* Eigenschaften eines Modells aus seiner Box (min/max relativ zum Ursprung); null = macht nicht mit */
export function teil(id, min, max) {
  const i = id.indexOf('/'), pak = id.slice(0, i), name = id.slice(i + 1), K = PAKETE[pak]; if (!K || !K.rein.test(name) || (K.nicht && K.nicht.test(name))) return null;
  let T = K.T, fam = pak, frei = false; if (pak === 'eisenbahn') { if (name.startsWith('railroad-')) frei = true; else { T = 2.5; fam = 'eisenbahn/gleis'; } }
  if (pak === 'piraten' && name.startsWith('castle-')) { T = 2; fam = 'piraten/burg'; } /* Burgmauern sind 2 m breit */
  const g = [max[0] - min[0], max[2] - min[2]], m = [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2], duenn = g.map(v => v < .4 * T), o = [0, 0], st = [T, T];
  for (const a of [0, 1]) {
    if (frei || K.sechs) continue; const s = g[a], c = m[a], mittig = Math.abs(c) < .1 * T, n = Math.round(s / T);
    if (n >= 1 && Math.abs(s - n * T) <= .12 * T) { let k = mod(Math.round(mod(T / 2 - min[a * 2], T) / (T / 4)), 4); if (k === 3) k = -1; o[a] = k * T / 4; } /* gerade Breite: Ursprung auf der Kachelgrenze */
    else if (K.kante && duenn[a] && mittig) { if (duenn[1 - a]) st[a] = T / 2; else o[a] = T / 2; }                          /* Wand auf dem Rand, Säule auch auf der Ecke */
    else if (Math.abs(s - T / 2) <= .05 * T && Math.abs(c) < .05 * T && (max[1] <= K.flach || Math.abs(g[1 - a] - T / 2) <= .1 * T)) { o[a] = T / 4; st[a] = T / 2; }          /* halbe Kachel */
  }
  if (K.linie && K.linie.test(name)) { o[1] = T / 2; st[1] = T; }                  /* Mauerstücke: der Ursprung liegt auf der Mauerlinie */
  if (K.ecke && K.ecke.test(name)) { o[0] = o[1] = T / 2; st[0] = st[1] = T; }
  /* Kerker-Eckstücke belegen nur eine halbe Mauerlänge: gerade Mauern dürfen darum auch um eine halbe Kachel versetzt stehen */
  const mauer = !!K.mauer && (K.linie.test(name) || K.ecke.test(name)); if (mauer && !K.ecke.test(name)) st[0] = T / 2;
  const v = K.versatz && K.versatz.find(q => q[0].test(name)); if (v) [o[0], o[1]] = v[1];
  if (K.fein && K.fein.test(name)) { st[0] = T / 4; o[1] = T / 2; } /* Türen sitzen auf der Fassade */
  const gross = g[0] > 1.2 * T || g[1] > 1.2 * T, gleis = frei || fam === 'eisenbahn/gleis';
  return { id, pak, fam, T, H: K.H, flachBis: K.flach, platte: K.platte || 0, sechs: !!K.sechs, o, st, g, min: [min[0], min[1], min[2]], max: [max[0], max[1], max[2]], oben: max[1], flach: max[1] <= K.flach, gross, gleis, mauer, gerade: frei && /straight/.test(name) && !/skew|bend/.test(name), mp: gross || frei || g.every(s => s > .6 * T && Math.abs(s - Math.round(s / T) * T) <= .12 * T) ? m : [0, 0] };
}
export const voll = i => i.st[0] >= i.T && i.st[1] >= i.T;
const anker = (info, p, yaw) => { const [x, z] = drehe(info.o[0], info.o[1], yaw); return [p[0] - x, p[2] - z]; };

/* Abstand eines Punktes zum Grundriss (samt eigener Kachel) eines Nachbarn */
function abstand(nb, x, z) {
  const i = nb.info, [u, v] = drehe(x - nb.p[0], z - nb.p[2], -nb.yaw), h = i.T / 2, q = [u, v]; let d = 0;
  for (const a of [0, 1]) { const lo = Math.min(i.min[a * 2], -i.o[a] - h), hi = Math.max(i.max[a * 2], -i.o[a] + h), e = q[a] < lo ? lo - q[a] : q[a] > hi ? q[a] - hi : 0; d += e * e; }
  return Math.sqrt(d);
}
/* Grundriss in der Welt als achsparalleles Rechteck */
function rechteck(i, x, z, yaw) { const E = [[i.min[0], i.min[2]], [i.max[0], i.min[2]], [i.min[0], i.max[2]], [i.max[0], i.max[2]]].map(c => drehe(c[0], c[1], yaw)), X = E.map(c => c[0]), Z = E.map(c => c[1]); return [x + Math.min(...X), z + Math.min(...Z), x + Math.max(...X), z + Math.max(...Z)]; }
const ueber = (a, b, t) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > t && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > t;

/* Wichtigster Nachbar: das Teil unter dem Zeiger, sonst das nächste mit ganzem Raster, sonst irgendeines im Umkreis */
export function waehle(neu, x, y, z, nachbarn, hit) {
  let best = null, s = 1e9;
  for (const nb of nachbarn) {
    if (nb.info.fam !== neu.fam) continue; const d = abstand(nb, x, z); if (d > 1.1 * neu.T) continue;
    const w = (hit != null && nb.id === hit ? -1000 : 0) + (voll(nb.info) ? 0 : 100) + d + Math.abs(y - nb.p[1]) * .2 + Math.hypot(x - nb.p[0], z - nb.p[2]) * .01; if (w < s) { s = w; best = nb; }
  }
  return best;
}

/* neu = teil() des zu setzenden Teils, x/y/z = Zeigerpunkt, oben = Zeiger liegt auf einer Oberseite, hit = id des Teils unter dem Zeiger,
   nachbarn = [{ id, m, info, p:[x,y,z], yaw }], dreh = gewünschte Drehung (null: wie der Nachbar). Ergebnis { x, y, z, r } oder null */
export function raste({ neu, x, y, z, oben = false, hit = null, nachbarn, dreh = null, area = null }) {
  const nb = waehle(neu, x, y, z, nachbarn, hit); if (!nb) return null;
  const T = neu.T, H = neu.H, W = neu.sechs ? 60 : 90, want = dreh ?? nb.yaw, n = Math.round((mod(want - nb.yaw + 180, 360) - 180) / W), yaw = wickel(nb.yaw + n * W);
  /* Höhe */
  let Y; const u = hit != null && nachbarn.find(q => q.id === hit && q.info.fam === neu.fam);
  if (u && oben) {
    const h = u.info.oben;
    if (h < .3 * H + .02 || (neu.flach && u.info.flach)) Y = u.p[1];
    else if (neu.flach && neu.platte) Y = u.p[1] + Math.round((y - u.p[1] - neu.platte) / H) * H;
    else Y = u.p[1] + (Math.abs(h - H) < .15 * H ? H : h);
  } else if (u) Y = u.p[1] + Math.floor((y - u.p[1] + .05) / H) * H; else Y = nb.p[1] + Math.round((y - nb.p[1]) / H) * H;
  /* Gitterpunkt: der dem Zeiger am nächsten ist */
  const G = anker(nb.info, nb.p, nb.yaw), [ox, oz] = drehe(neu.o[0], neu.o[1], yaw), [mx, mz] = drehe(neu.mp[0], neu.mp[1], yaw), [qx, qz] = drehe(x - G[0] - ox - mx, z - G[1] - oz - mz, -nb.yaw), L = [];
  if (neu.sechs) { const h = T * Math.sqrt(3) / 2, k0 = Math.round(qz / h); for (let k = k0 - 2; k <= k0 + 2; k++) { const i0 = Math.round((qx - k * T / 2) / T); for (let i = i0 - 2; i <= i0 + 2; i++) L.push([i * T + k * T / 2, k * h]); } }
  else { const [sx, sz] = n % 2 ? [neu.st[1], neu.st[0]] : neu.st, i0 = Math.round(qx / sx), k0 = Math.round(qz / sz); for (let i = i0 - 3; i <= i0 + 3; i++) for (let k = k0 - 3; k <= k0 + 3; k++) L.push([i * sx, k * sz]); }
  if (neu.gerade && nb.info.gerade && !(n % 2) && Math.abs(qx) < .6 * T) for (let k = L.length - 1; k >= 0; k--) if (Math.abs(L[k][0]) > .01) L.splice(k, 1); /* nahe am Gleis: in der Spur bleiben, nicht daneben */
  L.sort((a, b) => Math.hypot(a[0] - qx, a[1] - qz) - Math.hypot(b[0] - qx, b[1] - qz));
  const pos = l => { const [a, b] = drehe(l[0], l[1], nb.yaw); return [G[0] + a + ox, G[1] + b + oz]; };
  const drin = p => !area || (p[0] + mx >= area.x0 - .01 && p[0] + mx <= area.x0 + area.w + .01 && p[1] + mz >= area.z0 - .01 && p[1] + mz <= area.z0 + area.d + .01);
  /* große Stücke und Gleise nicht in ein anderes Bodenstück schieben */
  let belegt = null;
  if (neu.gross || neu.gleis || neu.mauer) {
    const nah = nachbarn.filter(q => q.info.fam === neu.fam && Math.abs(q.p[1] - Y) < .5 * H && (neu.mauer ? q.info.mauer : neu.gleis ? q.info.gerade || !neu.gerade : Math.min(...q.info.g) > .6 * T)).map(q => ({ q, r: rechteck(q.info, q.p[0], q.p[2], q.yaw) }));
    belegt = p => { const r = rechteck(neu, p[0], p[1], yaw); return nah.some(({ q, r: s }) => !(q.m === neu.id && Math.hypot(q.p[0] - p[0], q.p[2] - p[1]) < .05) && ueber(r, s, (neu.gleis || neu.mauer ? .5 : .2 * T))); };
  }
  let p = null; for (const l of L) { const c = pos(l); if (!drin(c)) continue; if (belegt && (!neu.gleis || neu.gerade) && belegt(c)) continue; p = c; break; }
  if (!p) p = pos(L[0]);
  return { x: p[0], y: Y, z: p[1], r: yaw };
}

/* Steht schon dasselbe Modell gleich gedreht an dieser Stelle? */
export const doppelt = (objs, m, x, y, z, r, ausser) => objs.some(o => o.m === m && o !== ausser && Math.abs(o.p[0] - x) < .05 && Math.abs(o.p[1] - y) < .05 && Math.abs(o.p[2] - z) < .05 && Math.abs(mod(o.r[1] - r + 180, 360) - 180) < 1);
/* Verschiebung für die Kopie: eine Stücklänge entlang der langen Seite; bei mehreren Teilen um die ganze Gruppe */
export function daneben(liste) {
  const [a] = liste, i = a.info, T = i.T, achse = (i.g[0] < .4 * T || i.gerade) && i.g[1] > i.g[0] ? 1 : 0; let len;
  if (liste.length === 1) len = Math.max(1, Math.round(i.g[achse] / T)) * T;
  else { const v = liste.map(q => drehe(q.p[0] - a.p[0], q.p[2] - a.p[2], -a.yaw)[achse]); len = (Math.round((Math.max(...v) - Math.min(...v)) / T) + Math.max(1, Math.round(i.g[achse] / T))) * T; }
  if (i.sechs) len = liste.length === 1 ? T : Math.ceil(len / T) * T;
  return drehe(achse ? 0 : len, achse ? len : 0, a.yaw);
}
