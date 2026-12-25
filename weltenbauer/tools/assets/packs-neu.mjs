// Weitere Modellpakete aus dem Ordner „C00 3D GameAssets“ (alle CC0 1.0, Lizenzdatei im jeweiligen Paket).
// Quelle: Umgebungsvariable PAKETE (Standard: ../../C00 3D GameAssets). Maßstab: Figur 1,8 m, Tür ca. 2,2 m.
// Kürzel sind neu, damit gespeicherte Welten ihre alten Modelle behalten.
const KE = 'Kenney', KK = 'Kay Lousberg', KEURL = 'https://kenney.nl/assets/', KKURL = 'https://kaylousberg.itch.io/';
const R = { wheel: /(^|[-_])wheel/i };
/* th = Themenwelt für den Filter in der Bibliothek */
const k = (id, dir, name, url, th, o = {}) => ({ id, ordner: dir, name, autor: KE, lizenz: 'CC0 1.0', quelle: KEURL + url, th, scale: 1, dirs: ['Models/GLB format'], ext: /\.glb$/i, keepY: /./, boden: true, movable: /^$/, ...o });
const kk = (id, dir, name, url, th, o = {}) => ({ id, ordner: dir, name, autor: KK, lizenz: 'CC0 1.0', quelle: KKURL + url, th, scale: 1, dirs: ['Assets/gltf'], ext: /\.(glb|gltf)$/i, keepY: /./, boden: true, movable: /^$/, ...o });
/* Animierte Tiere (tiere.json + tiere-blender.py + tiere.mjs, nicht convert.mjs). Quelle: „3d ergänzung“ */
const q = (id, name, th, o = {}) => ({ id, ordner: '3d ergänzung', name, autor: 'Quaternius', lizenz: 'CC0 1.0', quelle: 'https://quaternius.com', th, kind: 'tier', ...o });
export const TIERPAKETE = [
  q('zoo', 'Tiere (animiert)', 'natur'),
  q('dinos', 'Dinosaurier', 'abenteuer'),
  q('drache', 'Großer Drache', 'mittelalter', { autor: 'na3ee1', lizenz: 'CC BY 3.0', lizenzKurz: 'CC BY 3.0', quelle: 'https://poly.pizza/m/WIOTISRjeX', hinweis: '„Dragon Rigged“ von na3ee1, Lizenz: creativecommons.org/licenses/by/3.0/ – in GLB umgewandelt, verkleinert und mit eigenen Bewegungen versehen.' }),
];
TIERPAKETE.push(q('astro', 'Weltraum-Figuren (animiert)', 'weltraum'));
/* Statische Pakete von Quaternius: Zwischen-GLBs aus statisch-blender.py, dann convert.mjs (Ordner: ROH, sonst _work/roh) */
const st = (id, name, th, o = {}) => ({ id, ordner: id, roh: true, sauber: true, texMax: 512, maxTri: 8000, name, autor: 'Quaternius', lizenz: 'CC0 1.0', quelle: 'https://quaternius.com', th, scale: 1, dirs: ['.'], ext: /\.glb$/i, keepY: false, centerXZ: /./, movable: /^$/, ...o });
const AUTO = { pickup: .82, pickup_armored: .8, police: 1.13, sports: .76, sports_armored: .76, truck: .9, truck_armored: .9 };
export const STATISCH = [
  st('autos2', 'Autos und Trucks', 'stadt', { scaleFor: b => AUTO[b], movable: R.wheel, movableTop: true, maxTri: 9000 }),
  st('schiffe2', 'Segelschiffe', 'piraten', { scaleFor: b => (b === 'ship' ? 1 : 1.2), maxTri: 12000 }),
  st('haeuser2', 'Schiffshäuser', 'piraten', { scale: 1.25 }),
  st('natur3', 'Große Natur', 'natur', { scaleFor: b => (/^(birch|common|pine|willow)/.test(b) ? 2 : /^(palm|rock)/.test(b) ? 1.5 : /^grass/.test(b) ? .55 : /^(flowers|plant)/.test(b) ? .75 : 1) }),
  st('megawald', 'Zauberwald', 'natur', { ohneFarbe: true, scaleFor: b => (/^grass/.test(b) ? .6 : /^(flower|clover|petal|plant)/.test(b) ? .55 : 1) }),
  /* Baukasten im 2-m-Raster: Wände, Böden, Dächer behalten ihren Ursprung, damit sie aneinander passen; nur freie Teile werden mittig auf den Boden gestellt */
  st('megadorf', 'Mittelalterdorf-Baukasten', 'mittelalter', { boden: true, centerXZ: /^(door_|prop_|window)/, keepY: /^(wall|corner|floor|roof(?!_log|_wooden_2x1_middle)|overhang|stair|holecover|balcony|doorframe)/ }),
  st('weltraum2', 'Planeten und Mondbasis', 'weltraum', { scaleFor: b => (/^pickup/.test(b) ? .7 : /rover/.test(b) ? .8 : 1), movable: R.wheel, movableTop: true }),
];
export const NEU = [
  ...TIERPAKETE,
  ...STATISCH,
  k('natur2', 'kenney_nature-kit', 'Naturpaket', 'nature-kit', 'natur', { scale: 3, dirs: ['Models/GLTF format'], ext: /\.(glb|gltf)$/i }),
  k('dorf', 'kenney_fantasy-town-kit_2.0', 'Fantasy-Dorf', 'fantasy-town-kit', 'mittelalter', { scale: 3 }),
  k('boote', 'kenney_watercraft-pack', 'Boote und Schiffe', 'watercraft-pack', 'wasser', { scale: 1.6 }),
  k('piraten', 'kenney_pirate-kit', 'Piraten', 'pirate-kit', 'piraten'),
  k('essen2', 'kenney_food-kit', 'Essen und Trinken', 'food-kit', 'essen', { scale: 2 }),
  k('friedhof', 'kenney_graveyard-kit_5.0', 'Friedhof', 'graveyard-kit', 'grusel', { scale: 2.2 }),
  k('laden', 'kenney_city-kit-commercial_2.1', 'Stadt: Läden und Hochhäuser', 'city-kit-commercial', 'stadt', { scale: 8 }),
  k('industrie', 'kenney_city-kit-industrial_2.0', 'Stadt: Industrie', 'city-kit-industrial', 'fabrik', { scale: 8 }),
  k('vorstadt', 'kenney_city-kit-suburban_20', 'Stadt: Wohnhäuser', 'city-kit-suburban', 'stadt', { scale: 6 }),
  k('fabrik', 'kenney_factory-kit_3.0', 'Fabrik', 'factory-kit', 'fabrik', { scale: 1.4 }),
  k('minikerker', 'kenney_mini-dungeon', 'Mini-Kerker', 'mini-dungeon', 'abenteuer', { scale: 2.4 }),
  k('miniwald', 'kenney_mini-forest_1.0', 'Mini-Wald', 'mini-forest', 'natur', { scale: 2.2 }),
  k('bauhaus', 'kenney_modular-buildings', 'Häuser zum Zusammenbauen', 'modular-buildings', 'stadt', { scale: 5 }),
  k('hoehle', 'kenney_modular-cave-kit_1.0', 'Höhle', 'modular-cave-kit', 'abenteuer', { scale: 0.7 }),
  k('verlies', 'kenney_modular-dungeon-kit_1.0', 'Verlies', 'modular-dungeon-kit', 'abenteuer', { scale: 0.7 }),
  k('raumschiff', 'kenney_modular-space-kit_1.0', 'Raumschiff innen', 'modular-space-kit', 'weltraum', { scale: 0.7 }),
  k('strassenbau', 'kenney_road-block-kit_2.0', 'Straßen und Baustelle', 'road-block-kit', 'fabrik', { scale: 6, movable: R.wheel, movableTop: true }),
  k('weltall', 'kenney_space-kit', 'Weltall', 'space-kit', 'weltraum', { scale: 2.3, mitte: () => [4.6, 3.45], movable: R.wheel, movableTop: true, dirs: ['Models/GLTF format'], ext: /\.(glb|gltf)$/i }),
  k('station', 'kenney_space-station-kit', 'Raumstation', 'space-station-kit', 'weltraum', { scale: 1.7 }),
  k('wildnis', 'kenney_survival-kit', 'Wildnis und Zeltlager', 'survival-kit', 'natur', { scale: 3 }),
  k('turmabwehr', 'kenney_tower-defense-kit', 'Turmverteidigung', 'tower-defense-kit', 'spiel', { scale: 4 }),
  k('eisenbahn', 'kenney_train-kit', 'Eisenbahn', 'train-kit', 'eisenbahn', { scale: 2.5, movable: R.wheel, movableTop: true }),
  k('rennbahn', 'kenney_racing-kit', 'Rennbahn', 'racing-kit', 'spiel', { scale: 6, mitte: () => [.9, -6.9], centerXZ: /^(banner|barrier(red|white)|billboard|camera|flag|light|pylon|racecar|radar|tree|overhead|ramp|grandstand.*round)/i, scaleFor: b => (/^racecar/.test(b) ? 3.6 : 6), movable: R.wheel, movableTop: true, dirs: ['Models/GLTF format'], ext: /\.(glb|gltf)$/i }),
  k('blaster2', 'kenney_blaster-kit_2.1', 'Blaster und Zubehör', 'blaster-kit', 'spiel'),
  kk('wald', 'KayKit_Forest_Nature_Pack_1.0_FREE', 'Wald', 'forest-nature-pack', 'natur'),
  kk('huepfen', 'KayKit_Platformer_Pack_1.0_FREE', 'Hüpf-Parcours', 'platformer-pack', 'spiel', { scale: 2, dirs: ['Assets/gltf/neutral', 'Assets/gltf/blue'] }),
  kk('werkstatt', 'KayKit_RPGToolsBits_1.0_FREE', 'Werkzeug', 'rpg-tools-bits', 'abenteuer', { scale: 0.6 }),
  kk('rohstoffe', 'KayKit_ResourceBits_1.0_FREE', 'Rohstoffe', 'resource-bits', 'abenteuer'),
];
