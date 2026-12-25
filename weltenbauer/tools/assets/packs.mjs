// Konfiguration der Modellpakete (Quellen, Maßstab, Ursprungsregeln).
// Quellordner: Umgebungsvariable QUELLEN (Ordner mit den geklonten Repos).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NEU } from './packs-neu.mjs';

export const QUELLEN = process.env.QUELLEN || 'quellen';
export const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const ASSETS = path.join(APP, 'assets');
export const WORK = path.join(APP, 'tools', 'assets', '_work');
export const PAKETE = process.env.PAKETE || path.join(APP, 'C00 3D GameAssets');

const KK = 'Kay Lousberg';
const KENNEY = 'Kenney';
const KKURL = 'https://github.com/KayKit-Game-Assets/';
const KEURL = 'https://github.com/KenneyNL/';

// Maßstab der KayKit-Packs mit "Spielfiguren-Größe": ein gemeinsamer Faktor,
// damit Möbel, Wände und Figuren zueinander passen (Figur ~1,8 m, Wand 3 m, Raster 1,5/3 m).
const KS = 0.75;

// Teile, die beweglich bleiben (eigene benannte Knoten, Drehpunkt bleibt erhalten)
const BEWEGLICH = /(wheel|door(?!way)|_lid$|_fan(_|$)|_saw(_|$)|spikes$|gate_(left|right)|catapult_arm|catapult_turret|_top(_|$)|_skull$|_lantern$|drill_module)/i;
// Teile, die immer zu festen Kacheln gehören -> Y-Ursprung wie im Original (Boden bei y=0 bündig)
const KACHEL = /(^|_)(floor|terrain|path|road|track|tile|hex|rug|pavement|grass|base|landingpad|decoration)(_|$)/i;

export const PACKS = [
  {
    id: 'figuren', repo: 'KayKit-Character-Pack-Adventures-1.0', name: 'Abenteurer', autor: KK,
    lizenz: 'CC0 1.0', quelle: KKURL + 'KayKit-Character-Pack-Adventures-1.0',
    scale: KS, dirs: ['Characters/gltf', 'Assets/gltf'], ext: /\.(glb|gltf)$/i, centerXZ: /./, keepY: false,
    rigChars: /^(knight|barbarian|mage|rogue|rogue_hooded)$/,
  },
  {
    id: 'skelette', repo: 'KayKit-Character-Pack-Skeletons-1.0', name: 'Skelette', autor: KK,
    lizenz: 'CC0 1.0', quelle: KKURL + 'KayKit-Character-Pack-Skeletons-1.0',
    scale: KS, dirs: ['Characters/gltf', 'Assets/gltf'], ext: /\.(glb|gltf)$/i, centerXZ: /./, keepY: false,
    rigChars: /^skeleton_(mage|minion|rogue|warrior)$/,
  },
  {
    id: 'stadt', repo: 'KayKit-City-Builder-Bits-1.0', name: 'Kleine Stadt', autor: KK,
    lizenz: 'CC0 1.0', quelle: KKURL + 'KayKit-City-Builder-Bits-1.0',
    scale: 4, dirs: ['Assets/gltf'], ext: /\.(glb|gltf)$/i, keepY: KACHEL, movable: BEWEGLICH,
    scaleNote: 'Straßenkachel 8 m, Autos ca. 3,8 m lang',
  },
  {
    id: 'kerker', repo: 'KayKit-Dungeon-Remastered-1.0', name: 'Kerker und Burg', autor: KK,
    lizenz: 'CC0 1.0', quelle: KKURL + 'KayKit-Dungeon-Remastered-1.0',
    scale: KS, dirs: ['Assets/gltf'], ext: /\.(glb|gltf)$/i, keepY: KACHEL, movable: BEWEGLICH,
  },
  {
    id: 'moebel', repo: 'KayKit-Furniture-Bits-1.0', name: 'Möbel', autor: KK,
    lizenz: 'CC0 1.0', quelle: KKURL + 'KayKit-Furniture-Bits-1.0',
    scale: KS, dirs: ['Assets/gltf'], ext: /\.(glb|gltf)$/i, keepY: KACHEL, movable: BEWEGLICH,
  },
  {
    id: 'grusel', repo: 'KayKit-Halloween-Bits-1.0', name: 'Gruselnacht', autor: KK,
    lizenz: 'CC0 1.0', quelle: KKURL + 'KayKit-Halloween-Bits-1.0',
    scale: KS, dirs: ['Assets/gltf'], ext: /\.(glb|gltf)$/i, keepY: KACHEL, movable: BEWEGLICH,
  },
  {
    id: 'mittelalter', repo: 'KayKit-Medieval-Hexagon-Pack-1.0', name: 'Mittelalter-Sechsecke', autor: KK,
    lizenz: 'CC0 1.0', quelle: KKURL + 'KayKit-Medieval-Hexagon-Pack-1.0',
    scale: 2, dirs: ['Assets/gltf'], recursive: true, skipDir: /waterless/, ext: /\.(glb|gltf)$/i,
    keepY: /./, // alles ist auf die Kachel-Oberkante (y=0) gebaut
    movable: BEWEGLICH,
  },
  {
    id: 'prototyp', repo: 'KayKit-Prototype-Bits-1.0', name: 'Bauklötze und Testwelt', autor: KK,
    lizenz: 'CC0 1.0', quelle: KKURL + 'KayKit-Prototype-Bits-1.0',
    scale: KS, dirs: ['Assets/gltf'], ext: /\.(glb|gltf)$/i, keepY: KACHEL, movable: BEWEGLICH,
  },
  {
    id: 'restaurant', repo: 'KayKit-Restaurant-Bits-1.0', name: 'Restaurant und Küche', autor: KK,
    lizenz: 'CC0 1.0', quelle: KKURL + 'KayKit-Restaurant-Bits-1.0',
    scale: KS, dirs: ['Assets/gltf'], ext: /\.(glb|gltf)$/i, keepY: KACHEL, movable: BEWEGLICH,
  },
  {
    id: 'weltraum', repo: 'KayKit-Space-Base-Bits-1.0', name: 'Weltraumbasis', autor: KK,
    lizenz: 'CC0 1.0', quelle: KKURL + 'KayKit-Space-Base-Bits-1.0',
    scale: 4, dirs: ['Assets/gltf'], ext: /\.(glb|gltf)$/i, keepY: KACHEL, movable: BEWEGLICH,
  },
  {
    id: 'plattform', repo: 'Starter-Kit-3D-Platformer', name: 'Hüpfwelt', autor: KENNEY,
    lizenz: 'CC0 1.0 (Modelle), Projektcode MIT', quelle: KEURL + 'Starter-Kit-3D-Platformer',
    scale: 1.5, dirs: ['models'], ext: /\.glb$/i, keepY: /./, skip: /^(brick-particle|dust)$/, movable: /^$/,
    animated: /^character$/,
  },
  {
    id: 'stadt2', repo: 'Starter-Kit-City-Builder', name: 'Spielzeugstadt', autor: KENNEY,
    lizenz: 'CC0 1.0 (Modelle), Projektcode MIT', quelle: KEURL + 'Starter-Kit-City-Builder',
    scale: 8, dirs: ['models'], ext: /\.glb$/i, keepY: /./, movable: /^$/,
  },
  {
    id: 'blaster', repo: 'Starter-Kit-FPS', name: 'Blaster-Arena', autor: KENNEY,
    lizenz: 'CC0 1.0 (Modelle), Projektcode MIT', quelle: KEURL + 'Starter-Kit-FPS',
    scale: 2, scaleFor: (b) => (/^blaster/.test(b) ? 0.4 : /^enemy/.test(b) ? 1.6 : 2),
    fit: { platform: 4, 'platform-large-grass': 10 }, // Zielbreite in m (exakte Kachelmaße)
    dirs: ['models'], ext: /\.glb$/i, keepY: /./, skip: /^(cloud|grass|grass-small)$/, movable: /^$/,
    centerXZ: /^blaster/,
  },
  {
    id: 'rennen', repo: 'Starter-Kit-Racing', name: 'Rennstrecke', autor: KENNEY,
    lizenz: 'CC0 1.0 (Modelle), Projektcode MIT', quelle: KEURL + 'Starter-Kit-Racing',
    scale: 1, dirs: ['models'], ext: /\.glb$/i, keepY: /./, movable: /wheel/i, movableTop: true,
  },
  ...NEU,
];

export function findSources(p) {
  const root = p.roh ? path.join(process.env.ROH || path.join(WORK, 'roh'), p.ordner) : p.ordner ? path.join(PAKETE, p.ordner) : path.join(QUELLEN, p.repo);
  const out = [];
  const addonDir = fs.existsSync(path.join(root, 'addons'))
    ? path.join(root, 'addons', fs.readdirSync(path.join(root, 'addons')).find((d) => d.startsWith('kaykit')))
    : root;
  const walk = (dir, rel) => {
    if (!fs.existsSync(dir)) return;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (p.recursive && !(p.skipDir && p.skipDir.test(e.name))) walk(full, rel + '/' + e.name);
      } else if (p.ext.test(e.name)) {
        const base = e.name.replace(/\.(gltf|glb)/gi, '').toLowerCase();
        out.push({ file: full, base, dir: rel });
      }
    }
  };
  for (const d of p.dirs) walk(path.join(addonDir, d), d);
  // Duplikate (gleiche Basis in mehreren Ordnern) -> erster Treffer
  const seen = new Map();
  for (const s of out) if (!seen.has(s.base)) seen.set(s.base, s);
  let list = [...seen.values()].filter((s) => !(p.skip && p.skip.test(s.base)));
  list.sort((a, b) => (a.base < b.base ? -1 : 1));
  return list;
}
