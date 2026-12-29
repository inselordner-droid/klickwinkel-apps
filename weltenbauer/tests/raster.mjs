/* Einrasten für Bauteile. Aufruf: node tests/raster.mjs [rechnen] – „rechnen“ prüft nur Tabelle und Rechnung ohne Browser */
import fs from 'node:fs'; import path from 'node:path';
import { PAKETE, teil, raste, drehe, doppelt, daneben } from '../src/raster.js';
let bad = 0; const ok = (n, v) => { const g = v === true; if (!g) bad++; console.log(g ? 'ok    ' : 'FEHLER', n, g ? '' : '→ ' + JSON.stringify(v)); };
const ROOT = path.join(import.meta.dirname, '..'), kat = JSON.parse(fs.readFileSync(ROOT + '/assets/katalog.json')), W = {};
const box = id => { const [p, b] = id.split('/'); W[p] ??= p === 'klickwinkel' ? {} /* eigene Modelle aus Blender, kein Bausatz */ : Object.fromEntries(JSON.parse(fs.readFileSync(`${ROOT}/tools/assets/_work/${p}.json`)).items.map(i => [i.base, i])); const x = W[p][b]; return x && [x.min, x.min.map((v, i) => v + x.s[i])]; };
const info = id => { const b = box(id); return b && teil(id, ...b); };
const nah = (a, b) => Math.abs(a - b) < .02, an = (q, x, y, z, r) => !!q && nah(q.x, x) && nah(q.y, y) && nah(q.z, z) && (r == null || nah(q.r, r)) || q;

/* ---- ohne Browser ---- */
const zahl = {}; for (const it of kat.items) if (info(it.id)) zahl[it.p] = (zahl[it.p] || 0) + 1;
ok('Jedes Paket der Tabelle hat Teile, die mitmachen', Object.keys(PAKETE).every(p => zahl[p] > 0) || Object.keys(PAKETE).filter(p => !zahl[p]));
ok('Bäume, Kisten, Fahrzeuge, Möbel machen nicht mit', ['dorf/tree', 'dorf/rock-large', 'dorf/lantern', 'strassenbau/tree-pine', 'strassenbau/grass', 'natur2/tree_oak', 'kerker/banner_red', 'kerker/barrel_large', 'weltall/craft_racer', 'station/container', 'rennbahn/barrierred', 'turmabwehr/detail-tree', 'stadt/car_taxi', 'huepfen/coin_blue'].filter(i => box(i)).filter(i => info(i)).length === 0 || 'rastet ein');
const nb = (id, p, yaw = 0, n = 'a') => ({ id: n, m: id, info: info(id), p, yaw });
const R = (id, x, y, z, N, more = {}) => raste({ neu: info(id), x, y, z, nachbarn: N, ...more });
ok('Zwei Wände: Ursprung auf dem Gitter', an(R('dorf/wall', .4, 0, 3.3, [nb('dorf/wall', [0, 0, 0])]), 0, 0, 3, 0));
{ const w = nb('dorf/wall', [2.2, 0, -1.7], 30), [dx, dz] = drehe(0, 3, 30); ok('Gedrehter Nachbar (30°): Gitter und Drehung folgen ihm', an(R('dorf/wall', 2.2 + dx + .3, 0, -1.7 + dz - .2, [w]), 2.2 + dx, 0, -1.7 + dz, 30)); ok('  eigene Drehung bleibt, auf das Gitter gerundet (100 → 120)', an(R('dorf/wall', 2.3, 0, -1.6, [w], { dreh: 100 }), 2.2, 0, -1.7, 120)); }
ok('Dach auf Wand: Ursprung + H', an(R('dorf/roof', 1.3, 3, .2, [nb('dorf/wall', [0, 0, 0])], { oben: true, hit: 'a' }), 0, 3, 0));
ok('Breites Stück (2×2) liegt halb versetzt', an(R('strassenbau/pavement-road-corner-large', 8, 0, 4, [nb('strassenbau/pavement-road', [0, 0, 0])]), 9, 0, 3));
ok('  und daneben wieder ganze Kachel', an(R('strassenbau/pavement-road', 15, 0, 1, [nb('strassenbau/pavement-road-corner-large', [9, 0, 3])]), 12, 0, 0));
ok('Kerker: Wand auf dem Rand des Bodens', an(R('kerker/wall', .2, 0, 1.2, [nb('kerker/floor_tile_large', [0, 0, 0])]), 0, 0, 1.5, 0));
ok('Kerker: Boden neben der Wand', an(R('kerker/floor_tile_large', .2, 0, .3, [nb('kerker/wall', [0, 0, 1.5])]), 0, 0, 0));
ok('Gleis: Anschluss am Ende, nicht ineinander', an(R('eisenbahn/railroad-straight', .3, 0, 12, [nb('eisenbahn/railroad-straight', [0, 0, 0])]), 0, 0, 10, 0));
ok('Sechseckfelder', an(R('mittelalter/hex_grass', 2.3, 0, 3.2, [nb('mittelalter/hex_grass', [0, 0, 0])]), 2, 0, 2 * Math.sqrt(3), 0));
{ const b = nb('megadorf/floor_wooddark', [0, 0, 0]); ok('Fachwerkdorf: Wand auf dem Rand des Bodens', an(R('megadorf/wall_plaster_straight', .1, 0, 1.2, [b]), 0, 0, 1, 0)); ok('  Seitenwand gedreht', an(R('megadorf/wall_plaster_straight', 1.2, 0, .1, [b], { dreh: 90 }), 1, 0, 0, 90)); ok('  Eckbalken an der Ecke', an(R('megadorf/corner_exterior_wood', 1.1, 0, 1.1, [b]), 1, 0, 1)); ok('  Boden daneben', an(R('megadorf/floor_brick', 2.2, 0, .3, [b]), 2, 0, 0)); ok('  obere Wand auf der unteren', an(R('megadorf/wall_plaster_straight', 0, 3.1, 1, [nb('megadorf/wall_plaster_straight', [0, 0, 1])], { oben: true, hit: 'a' }), 0, 3, 1)); const d = R('megadorf/roof_roundtiles_4x4', 1.1, 3.1, 1.1, [nb('megadorf/wall_plaster_straight', [0, 0, -1])], { oben: true, hit: 'a' }); ok('  Dach 4×4 liegt mittig über vier Kacheln', an(d, 1, 3, 1)); }
ok('Zu weit weg: kein Einrasten', R('dorf/wall', 20, 0, 0, [nb('dorf/wall', [0, 0, 0])]) === null);
ok('Anderes Paket: kein Einrasten', R('verlies/template-wall', 1, 0, 1, [nb('dorf/wall', [0, 0, 0])]) === null);
ok('Doppelt erkannt', doppelt([{ m: 'dorf/wall', p: [0, 0, 3], r: [0, 0, 0] }], 'dorf/wall', 0, 0, 3, 360) && !doppelt([{ m: 'dorf/wall', p: [0, 0, 3], r: [0, 90, 0] }], 'dorf/wall', 0, 0, 3, 0));
ok('Kopie: eine Kachel entlang der Wand, auch gedreht', daneben([{ info: info('dorf/wall'), p: [0, 0, 0], yaw: 90 }]).every((v, i) => nah(v, [3, 0][i])) || daneben([{ info: info('dorf/wall'), p: [0, 0, 0], yaw: 90 }]));

/* Stücke, deren Ursprung nicht in der Kachelmitte liegt: offene Enden treffen genau den Kachelrand */
/* Ursprung = Kachelmitte + R(yaw)·o: offene Seiten reichen bis zum Kachelrand (±3), die geraden Stücke laufen entlang x */
{ const gerade = nb('strassenbau/empty-road', [0, 0, 0]), kante = (id, x, dreh) => { const q = R(id, x, 0, .2, [gerade], { dreh }), i = info(id); if (!q) return 'nix'; const E = [[i.min[0], i.min[2]], [i.max[0], i.max[2]]].map(c => q.x + drehe(c[0], c[1], q.r)[0]); return x < 0 ? Math.max(...E) : Math.min(...E); };
  for (const [id, x, dreh] of [['empty-road-corner', -6, 180], ['empty-road-corner', 6, 0], ['empty-road-end', -6, 180], ['empty-road-junction', 6, 0], ['empty-road-small-split', 6, 0], ['empty-road-corner-large-open', 9, 0]]) { const k = kante('strassenbau/' + id, x, dreh); ok(`Straße: ${id} (${dreh}°) schließt ohne Lücke an die Gerade an`, Math.abs(k - (x < 0 ? -3 : 3)) < .03 || k); } }
ok('Verlies: alle Vorlagen-Mauern auf derselben Linie', ['template-wall', 'template-wall-top', 'template-wall-stairs', 'template-wall-detail-a'].every(n => nah(info('verlies/' + n).o[1], 1.4) && nah(info('raumschiff/' + n).o[1], 1.4)));
ok('Station: Eckstück sitzt auf der Ecke', an(R('station/wall-corner', -.8, 0, -.8, [nb('station/floor', [0, 0, 0])]), -.85, 0, -.85));
ok('Station: Wand beim Antippen des Bodens auf gleicher Höhe', an(R('station/wall', 0, .51, -.8, [nb('station/floor', [0, 0, 0])], { oben: true, hit: 'a' }), 0, 0, -.85));
ok('Burgmauern (Piraten) bündig', an(R('piraten/castle-wall', 2.2, 0, .1, [nb('piraten/castle-wall', [0, 0, 0])]), 2, 0, 0, 0));
ok('Kerker: Mauer neben Eckstück ohne Überschneidung', an(R('kerker/wall', 1.6, 0, 1.5, [nb('kerker/floor_tile_large', [3, 0, 0], 0, 'f'), nb('kerker/wall_corner', [-1.5, 0, 1.5])]), 1.5, 0, 1.5, 0));
ok('Gleis schief angetippt: bleibt in der Spur', [2, 7, 9, 11, 13, 14].every(z => { const q = R('eisenbahn/railroad-straight', 2.8, 0, z, [nb('eisenbahn/railroad-straight', [0, 0, 0])]); return q && nah(q.x, 0); }));
ok('Gleis-Kopie 10 m weiter', (([x, z]) => nah(x, 0) && nah(z, 10))(daneben([{ info: info('eisenbahn/railroad-straight'), p: [0, 0, 0], yaw: 0 }])));

/* ---- im Browser ---- */
if (process.argv[2] !== 'rechnen') {
  const { serve, launch, page, sleep, shot, open, helpOff } = await import('./lib.mjs'); const BILD = process.env.BILD;
  const srv = await serve(), br = await launch(), p = await page(br, 'pc', srv.url), ev = (f, ...a) => p.evaluate(f, ...a); await open(p, 'leer'); await helpOff(p); await ev(() => { WB.S.ed.setRegung(false); });
  const bild = async n => { if (BILD) { await ev(() => { WB.S.ed.setItem(null); WB.S.ed.select([]); }); await sleep(500); await p.screenshot({ path: path.join(BILD, n + '.png') }); } };
  /* Welt leeren und Grundstücke hinstellen; Kamera schräg von oben */
  const welt = (objs, t = [0, 0, 0], d = 22, yaw = .6, pitch = 1) => ev(async (objs, t, d, yaw, pitch) => { const E = WB.S.ed; await E.setItem(null); E.placeRot = undefined; E.sel.clear(); E.W.objs = objs.map(([m, p, r], i) => ({ id: 'n' + i, m, name: m, p, r: [0, r || 0, 0], s: [1, 1, 1] })); await E.syncAll(); E.c.t.set(...t); E.c.free = true; Object.assign(E.c, { d, yaw, pitch }); E.cam(); E.view.cam.updateMatrixWorld(true); E.commit(); }, objs, t, d, yaw, pitch);
  const at = (x, y, z) => ev((x, y, z) => { const E = WB.S.ed, c = E.view.r.domElement.getBoundingClientRect(), v = E.c.t.clone().set(x, y, z).project(E.view.cam); return [c.left + (v.x + 1) / 2 * c.width, c.top + (1 - v.y) / 2 * c.height]; }, x, y, z);
  const nimm = id => ev(async id => { const E = WB.S.ed; await E.setItem(WB.Cat.by[id]); }, id);
  const stand = () => ev(async () => { const E = WB.S.ed; await E.syncAll(); return E.W.objs.map(o => { const n = E.nodes.get(o.id), b = n.tpl.box.clone().applyMatrix4(n.node.matrixWorld); return { m: o.m, p: o.p, r: o.r[1], min: b.min.toArray(), max: b.max.toArray() }; }); });
  /* mit der Maus setzen; liefert das neue Objekt und die Lage des Geists */
  const setze = async (id, ziel) => { await nimm(id); const n = (await stand()).length, s = await at(...ziel); await p.mouse.move(...s); await sleep(60); const g = await ev(() => { const G = WB.S.ed.ghost; return G.visible && { p: G.position.toArray(), r: G.rotation.y * 180 / Math.PI }; }); await p.mouse.down(); await p.mouse.up(); await sleep(80); const L = await stand(); return { neu: L.length > n ? L[L.length - 1] : null, g, L }; };
  const lage = (q, x, y, z, r = 0) => { const o = q.neu; if (!o) return { nix: q.g }; const gleich = q.g && q.g.p.every((v, i) => nah(v, o.p[i])) && nah((q.g.r - o.r + 720 + 180) % 360, 180); return nah(o.p[0], x) && nah(o.p[1], y) && nah(o.p[2], z) && nah(o.r, r) && gleich || { p: o.p, r: o.r, geist: q.g }; };
  /* Überlappung je Achse; 0 = berühren sich, negativ = Lücke */
  const ue = (a, b) => [0, 1, 2].map(i => +(Math.min(a.max[i], b.max[i]) - Math.max(a.min[i], b.min[i])).toFixed(2));

  await welt([['dorf/wall', [0, 0, 0]]]); let q = await setze('dorf/wall', [.5, 0, 3.4]); ok('Zwei Dorf-Wände nebeneinander (Geist = gesetzt)', lage(q, 0, 0, 3)); ok('  ohne Lücke und Überlappung', q.neu && nah(ue(q.L[0], q.neu)[2], 0) && nah(ue(q.L[0], q.neu)[0], .3) || q.L);
  const n0 = q.L.length; q = await setze('dorf/wall', [-.2, 0, 3.2]); ok('  dieselbe Stelle nicht doppelt', !q.neu && q.L.length === n0 || q.L.length);
  await ev(() => WB.S.ed.setItem(WB.Cat.by['dorf/wall'])); await ev(() => WB.S.ed.turn(-45)); q = await setze('dorf/wall', [-.2, 0, -.2]); ok('Wandecke: einmal drehen = 90°', lage(q, 0, 0, 0, 270) === true || lage(q, 0, 0, 0, 90)); { const u = q.neu && ue(q.L[0], q.neu); ok('  Ecke schließt (nur die 0,3×0,3-Ecke gemeinsam)', u && nah(u[0], .3) && nah(u[2], .3) || u); }
  await ev(() => { WB.S.ed.placeRot = undefined; }); q = await setze('dorf/roof', [1.35, 3, .4]); ok('Dach auf Wand: Ursprung = Wand + 3 m', lage(q, 0, 3, 0)); ok('  liegt auf (keine Lücke)', q.neu && q.neu.min[1] <= 3.01 && q.neu.min[1] > 2.8 || q.neu);
  q = await setze('dorf/roof', [.2, 0, 6.2]); ok('Dach vom Boden aus daneben: Ebene des Nachbarn', q.neu && [0, 3].includes(q.neu.p[1]) && nah(q.neu.p[2], 6) || q.neu);
  await welt([['dorf/wall', [0, 0, 0]], ['dorf/wall', [0, 0, 3]], ['dorf/wall', [0, 0, 0], 90], ['dorf/wall-door', [0, 0, 0], 180], ['dorf/wall-window-shutters', [0, 0, 3], 180], ['dorf/wall', [0, 0, 3], 270]], [0, 1, 1.5], 16, .9, .75);
  await setze('dorf/roof-gable', [1.35, 3, .2]); await setze('dorf/roof-gable', [1.35, 3, 3.2]); await bild('dorf-haus');

  await welt([['strassenbau/pavement-road', [0, 0, 0]]], [3, 0, 0], 34); q = await setze('strassenbau/pavement-road', [6.9, 0, 1.3]); ok('Zwei Straßenkacheln', lage(q, 6, 0, 0)); ok('  bündig', q.neu && nah(ue(q.L[0], q.neu)[0], 0) || q.L);
  q = await setze('strassenbau/pavement-road', [6.5, 1.26, .5]); ok('  Antippen derselben Kachel stapelt nicht', !q.neu || q.neu);
  q = await setze('strassenbau/pavement-road-corner-large', [14, 0, 3]); ok('  große Kurve schließt an', q.neu && nah(ue(q.L[1], q.neu)[0], 0) || q.neu); await bild('strasse');

  await welt([['eisenbahn/railroad-straight', [0, 0, -10]]], [0, 0, 0], 32); q = await setze('eisenbahn/railroad-straight', [.4, 0, 3]); ok('Zwei Gleise', lage(q, 0, 0, 0)); ok('  Stoß an Stoß', q.neu && nah(ue(q.L[0], q.neu)[2], 0) || q.L);
  await setze('eisenbahn/railroad-corner-small', [-1, 0, 12]); await bild('gleise');

  await welt([['verlies/template-wall', [0, 0, 0]]], [0, 0, 0], 16); q = await setze('verlies/template-wall', [2.6, 0, .3]); ok('Zwei Verlies-Wände', lage(q, 2.8, 0, 0)); ok('  bündig', q.neu && nah(ue(q.L[0], q.neu)[0], 0) || q.L);
  await welt([['verlies/corridor', [0, 0, 0]]], [2, 0, 2], 26); await setze('verlies/corridor', [2.8, 0, .2]); q = await setze('verlies/corridor-corner', [5.6, 0, .2]); ok('Verlies-Gang: dritte Kachel', lage(q, 5.6, 0, 0)); await setze('verlies/room-small', [2.8, 0, 6]); await bild('verlies');

  await welt([['bauhaus/building-door', [0, 0, 0]]], [2, 3, 0], 30, .6, .7); q = await setze('bauhaus/building-window', [.3, 3.13, .2]); ok('Bauhaus: Stockwerk obendrauf', lage(q, 0, 3.125, 0)); ok('  ohne Spalt', q.neu && Math.abs(ue(q.L[0], q.neu)[1]) < .02 || q.L);
  q = await setze('bauhaus/building-block', [5.6, 0, .3]); ok('Bauhaus: Block daneben', lage(q, 5, 0, 0)); await setze('bauhaus/roof-gable', [.3, 6.26, .2]); await setze('bauhaus/roof-flat-center', [5, 3.13, 0]); await bild('bauhaus');

  await welt([['kerker/floor_tile_large', [0, 0, 0]]], [1, 0, 1], 16); await setze('kerker/wall', [.2, 0, 1.3]); await setze('kerker/floor_tile_large', [3.2, 0, .2]); await setze('kerker/wall', [3.2, 0, 1.3]); await ev(() => { const E = WB.S.ed; E.placeRot = 90; E.c.pitch = 1.5; E.cam(); E.view.cam.updateMatrixWorld(true); }); q = await setze('kerker/wall', [-1.3, 0, .1]); ok('Kerker: Wand auf der Seitenkante', q.neu && nah(q.neu.p[0], -1.5) && nah(q.neu.p[2], 0) || q.neu); await bild('kerker');
  await welt([['mittelalter/hex_grass', [0, 0, 0]]], [2, 0, 2], 22); q = await setze('mittelalter/hex_grass', [4.3, 0, .2]); ok('Sechseckfeld daneben', lage(q, 4, 0, 0)); await setze('mittelalter/hex_grass', [2.1, 0, 3.4]); await setze('mittelalter/hex_water', [-2, 0, 3.4]); await bild('sechseck');

  /* freies Setzen, Bäume, Schalter, Alt/Umschalt */
  await welt([['dorf/wall', [0, 0, 0]]], [6, 0, 3], 30); q = await setze('dorf/wall', [13.2, 0, 8.3]); ok('Ohne Nachbar wie bisher (Nutzerraster 1 m)', lage(q, 13, 0, 8));
  q = await setze('dorf/tree', [2.2, 0, 3.2]); ok('Bäume rasten nicht ein', lage(q, 2, 0, 3));
  await ev(() => { WB.S.ed.rast = false; }); q = await setze('dorf/wall', [1.2, 0, 4.2]); ok('Schalter aus: nur Nutzerraster', lage(q, 1, 0, 4)); await ev(() => { WB.S.ed.rast = true; });
  for (const t of ['Shift', 'Alt']) { await welt([['dorf/wall', [0, 0, 0]]], [0, 0, 3], 26); await nimm('dorf/wall'); const s = await at(-2.1, 0, 4.2); await p.mouse.move(...s); const g = () => ev(() => WB.S.ed.ghost.position.toArray()); const a = await g(); await p.keyboard.down(t); await sleep(50); const b = await g(); await p.mouse.down(); await p.mouse.up(); await p.keyboard.up(t); await sleep(80); const L = await stand(), o = L[L.length - 1]; ok(t + ' gedrückt: frei setzen, Geist zieht mit', nah(a[0], -3) && nah(a[2], 3) && nah(b[0], -2) && nah(b[2], 4) && nah(o.p[0], -2) && nah(o.p[2], 4) || { a, b, p: o.p }); }

  /* Linie malen: schnell gezogen, keine Lücke, nichts doppelt, kein Hochklettern */
  await welt([['dorf/wall', [0, 0, -9]]], [0, 0, 0], 30, 0, 1.25); await nimm('dorf/wall'); { const a = await at(.2, 0, -6), b = await at(.2, 0, 9); if (process.env.ZEIG) console.log(a, b); await p.mouse.move(...a); await p.mouse.down(); await p.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); await p.mouse.move(...b); await p.mouse.up(); await sleep(150); const L = await stand(), z = L.map(o => o.p[2]).sort((a, b) => a - b); ok('Linie malen: lückenlose Wandreihe', JSON.stringify(z) === JSON.stringify([-9, -6, -3, 0, 3, 6, 9]) && L.every(o => nah(o.p[0], 0) && nah(o.p[1], 0)) || L.map(o => o.p)); await ev(() => WB.S.ed.undo()); ok('  ein Rückgängig nimmt die Linie weg', (await stand()).length === 1); }

  /* Verschieben eines Teils */
  const zieh = async (i, ziel, griff) => { await ev(i => { const E = WB.S.ed; E.setItem(null); E.drag = 'move'; E.select([E.W.objs[i].id]); }, i); const a = await at(...griff), b = await at(...ziel); await p.mouse.move(...a); await p.mouse.down(); for (let k = 1; k <= 8; k++) await p.mouse.move(a[0] + (b[0] - a[0]) * k / 8, a[1] + (b[1] - a[1]) * k / 8); await p.mouse.up(); await sleep(120); return (await stand())[i]; };
  await welt([['dorf/wall', [0, 0, 0]], ['dorf/wall', [9, 0, 7]]], [4, 0, 3], 28); let o = await zieh(1, [1.6, 0, 3.4], [10.35, 1.5, 7]); ok('Verschieben rastet ein', nah(o.p[0], 0) && nah(o.p[1], 0) && nah(o.p[2], 3) || o.p);
  o = await zieh(1, [12, 0, 8], [1.35, 1.5, 3]); ok('  weit weg wieder frei (Nutzerraster)', Number.isInteger(o.p[0]) && Number.isInteger(o.p[2]) && o.p[0] > 6 || o.p);
  await welt([['dorf/wall', [0, 0, 0]], ['dorf/roof', [9, 0, 6]]], [4, 1, 2], 28, .6, 1.1); o = await zieh(1, [1.35, 3, .1], [9, 1.2, 6]); ok('Dach auf die Wand ziehen', nah(o.p[0], 0) && nah(o.p[1], 3) && nah(o.p[2], 0) || o.p);

  await welt([['dorf/wall', [0, 0, 0]], ['dorf/wall', [0, 0, 3]]], [1, 0, 2], 24); o = await zieh(1, [.2, 0, -.2], [1.35, 1.5, 3]); ok('Auf ein gleiches Teil ziehen: verschwindet nicht darin', !(nah(o.p[0], 0) && nah(o.p[2], 0) && nah(o.p[1], 0)) || o.p);
  await welt([['dorf/tree', [0, 0, -9]]], [0, 0, 0], 30, 0, 1.25); await nimm('proc/kiste'); { const a = await at(0, 0, -5), b = await at(0, 0, 8); await p.mouse.move(...a); await p.mouse.down(); for (let k = 1; k <= 10; k++) await p.mouse.move(a[0], a[1] + (b[1] - a[1]) * k / 10); await p.mouse.up(); await sleep(150); const n = (await stand()).length; ok('Linie malen mit anderen Sachen: mehr als ein Stück', n > 4 || n); }

  /* Bodenkacheln bleiben über dem Boden: setzen, frei verschieben, „Auf den Boden“ */
  for (const [id, h] of [['mittelalter/hex_river_A', .45], ['rennbahn/roadstraight', .04]]) { const name = await ev(id => Object.keys(WB.Cat.by).find(k => k.toLowerCase() === id.toLowerCase()), id); await welt([], [4, 0, 3], 28); q = await setze(name, [0, 0, 0]); const y0 = q.neu && q.neu.p[1]; o = await zieh(0, [7, h, 5], [q.neu.p[0], h, q.neu.p[2]]); const y1 = o.p[1], weg = Math.hypot(o.p[0] - q.neu.p[0], o.p[2] - q.neu.p[2]) > 2; const y2 = await ev(() => { const E = WB.S.ed; E.select([E.W.objs[0].id]); E.W.objs[0].p[1] = 3; E.toFloor(); return E.W.objs[0].p[1]; }); ok(`Bodenkachel ${id} bleibt ${h} m über dem Boden`, weg && nah(y0, h) && nah(y1, h) && nah(y2, h) || { y0, y1, y2, weg }); }

  /* Duplizieren, gedrehter Nachbar */
  await welt([['dorf/wall', [0, 0, 0]]]); await ev(() => { const E = WB.S.ed; E.select(['n0']); E.dup(); E.dup(); }); let L = await stand(); ok('Duplizieren: je eine Kachel weiter entlang der Wand', L.length === 3 && L.every((o, i) => nah(o.p[0], 0) && nah(o.p[2], i * 3)) || L.map(o => o.p));
  await welt([['dorf/wall', [0, 0, 0], 30]]); q = await setze('dorf/wall', [1.6, 0, 2.7]); ok('Neben 30° gedrehter Wand', lage(q, 1.5, 0, 2.598, 30));

  /* Tempo mit 3000 Objekten desselben Pakets */
  /* ohne Objekte in der Szene: gemessen wird nur, was das Einrasten zusätzlich kostet (Nachbarsuche und Rechnung) */
  const t = await ev(async () => { const E = WB.S.ed, { raste } = await import('./src/raster.js'); await E.setItem(null); E.W.objs = Array.from({ length: 3000 }, (_, i) => ({ id: 'z' + i, m: 'dorf/wall', name: 'w', p: [(i % 60) * 3 - 90, 0, (i / 60 | 0) * 3 - 75], r: [0, 0, 0], s: [1, 1, 1] })); await E.setItem(WB.Cat.by['dorf/wall']); const i = E.teile.get('dorf/wall'); let n = 0; const t0 = performance.now(); for (let k = 0; k < 200; k++) { const x = k % 40, z = k % 30, N = E.nachbarn(i, x, z); n = N.length; raste({ neu: i, x, y: 0, z, nachbarn: N }); } const ms = (performance.now() - t0) / 200; E.W.objs = []; await E.setItem(null); return { ms, n }; });
  ok(`Tempo: ${t.ms.toFixed(2)} ms je Zeigerbewegung bei 3000 Teilen desselben Pakets (${t.n} im Umkreis)`, t.ms < 3 || t);
  ok('keine Fehlermeldungen', p.errs.length ? p.errs : true); await br.close(); srv.close();
}
console.log(bad ? bad + ' Fehler' : 'alles in Ordnung'); process.exit(bad ? 1 : 0);
