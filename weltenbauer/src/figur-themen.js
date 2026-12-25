/* Rollen und Zufall für „Eigene Figur“ je Themenwelt (Schlüssel wie THEMEN in models.js).
   Eine Rolle legt nur Kleidung, Hut, Gegenstände und Farben fest. Hautfarbe, Haare, Bart, Brille, Kopftuch und Hörgerät werden immer
   unabhängig davon und gleichmäßig gewürfelt: Kein Beruf hängt an Geschlecht oder Hautfarbe. Felder dürfen Listen sein (eins wird gewürfelt).
   wesen: eigene Hautfarben (Fantasie) und keine Menschen-Merkmale; fest: Hut gehört fest dazu (kein Kopftuch) */
import { OPTS, PAL, NATUR, FANTASIE, COLS, cleanFig } from './figur.js';
import { HUT } from './figur-teile.js';
const R = '#E2654F', O = '#F08A3C', G = '#F7C948', GR = '#5FB14B', T = '#2DB49B', B = '#4C8FE0', L = '#9B7FCB', P = '#F08BB5', BR = '#8A6246', W = '#FFFFFF', A = '#9AA0AC', D = '#3B3650', DB = '#2F4A86', DG = '#4F7A46', BEI = '#D8C08C', DR = '#A83A3A';
const BUNT = [R, O, G, GR, T, B, L, P], HOSE = [D, DB, BR, '#4F5F92', A];
export const ROLLEN = {
  natur: [
    { t: 'Försterin', m: 'foerster', b: 'mantel', l: 'gummi', r: ['fernrohr', 'laterne'], c0: { top: DG, deko: G, hose: BR, schuh: BR, hut: DG } },
    { t: 'Gärtner', m: 'strohhut', b: 'latz', l: 'gummi', r: ['giess', 'schaufel'], s: ['', 'blume'], c0: { top: BUNT, hose: DG, schuh: [GR, R], hut: '#EBC976', cape: BUNT } },
    { t: 'Camperin', m: ['bommel', 'stirnlampe', 'schirmkappe'], b: ['karo', 'pulli'], l: ['lang', 'stiefel'], u: 'rucksack', r: ['laterne', 'karte', 'krug'], c0: { top: BUNT, hose: HOSE, cape: BUNT, hut: BUNT } },
    { t: 'Imker', m: ['strohhut', 'safari'], b: 'kittel', l: 'gummi', r: 'eimer', s: ['', 'blume'], c0: { top: '#F6E7B4', deko: G, hose: W, schuh: W, hut: '#EBC976', cape: O } },
    { t: 'Holzfällerin', m: ['bommel', 'schirmkappe'], b: 'karo', l: 'stiefel', r: ['1H_Axe', 'saege'], c0: { top: [R, GR, B], hose: DB, schuh: BR, hut: BUNT, cape: W } },
    { t: 'Tierfreund', b: ['shirt', 'pulli'], l: ['kurz', 'lang'], m: ['', 'schirmkappe', 'katze', 'hase'], x: ['', 'schnurrhaare'], r: ['teddy', 'lupe', 'netz'], c0: { top: BUNT, hose: HOSE, hut: BUNT } },
    { t: 'Waldfee', m: 'blumenkranz', b: 'kleid', l: 'strumpf', u: 'fee', o: 'spitz', r: ['stern', 'blume'], fest: 1, c0: { top: [GR, P, L, T], deko: W, hose: W, schuh: GR, hut: [P, L, W] } }
  ],
  mittelalter: [
    { t: 'Ritterin', m: ['Knight_Helmet', 'hornhelm'], b: 'knight', l: 'knight', c: [0, 1], r: ['1H_Sword', 'dolch'], s: 'Round_Shield', fest: 1, c0: { cape: BUNT, deko: BUNT } },
    { t: 'König', m: 'krone2', b: 'mantel', l: 'stiefel', c: 1, n: ['medaille', ''], r: ['2H_Staff', 'pokal'], fest: 1, c0: { top: [DR, L, DB], deko: G, hose: W, schuh: BR, cape: [R, L], hut: G } },
    { t: 'Königin', m: ['diadem', 'krone2'], b: 'kleid', l: 'strumpf', c: [0, 1], r: ['blume', 'buch', 'stern'], fest: 1, c0: { top: [L, B, R, T], deko: G, hose: W, schuh: G, cape: [L, DR], hut: G } },
    { t: 'Hofnarr', m: 'narr', b: 'schlaf', l: 'pantoffel', n: 'krause', x: ['rouge', ''], r: ['ball', 'gitarre'], fest: 1, c0: { top: [GR, L, B], deko: G, hose: [R, L], schuh: G, cape: L, hut: R } },
    { t: 'Bauer', m: ['strohhut', 'schiebermuetze', 'bandana'], b: 'barbarian', l: 'gummi', r: ['schaufel', 'eimer', 'brot'], c0: { top: [W, BR, GR], deko: BR, hose: BR, schuh: BR, hut: '#EBC976', cape: R } },
    { t: 'Schmiedin', m: ['', 'stirnband'], b: 'schuerze', l: 'stiefel', r: 'hammer', c0: { top: [W, A, R], deko: BR, hose: D, schuh: BR, hut: R } },
    { t: 'Musikant', m: ['foerster', 'kappe'], b: 'rogue', l: 'rogue', r: 'gitarre', c0: { top: BUNT, deko: G, hose: BUNT, hut: BUNT } }
  ],
  abenteuer: [
    { t: 'Zauberin', m: 'Mage_Hat', b: 'mage', l: 'mage', c: [0, 1], r: ['2H_Staff', 'stern'], s: ['', 'zauberbuch'], bt: ['', '', 'lang'], fest: 1, c0: { top: [L, B, T, DB], deko: G, hut: [L, B, DB], cape: [L, B] } },
    { t: 'Waldläufer', h: ['kapuze', 'wild', 'zopf2'], b: 'rogue', l: 'rogue', u: 'koecher', r: '1H_Crossbow', c0: { top: [DG, BR, T], deko: GR, cape: DG } },
    { t: 'Forscherin', m: 'safari', b: 'karo', l: ['kurz', 'stiefel'], u: 'rucksack', n: ['', 'halstuch'], r: ['lupe', 'karte', 'fackel'], c0: { top: BEI, hose: BR, schuh: BR, cape: [R, DG], hut: BEI } },
    { t: 'Elf', m: ['diadem', 'blumenkranz', ''], b: ['mage', 'rogue'], l: 'mage', o: 'spitz', c: [0, 1], r: ['zauberbuch', 'dolch', 'blume'], fest: 1, c0: { top: [T, GR, B], deko: G, hose: W, cape: [T, GR], hut: G } },
    { t: 'Wikingerin', m: ['hornhelm', 'Barbarian_Hat'], b: 'barbarian', l: 'barbarian', c: [0, 1], r: ['1H_Axe', 'krug'], s: ['Round_Shield', ''], fest: 1, c0: { cape: [R, BR] } },
    { t: 'Höhlenforscher', m: ['stirnlampe', 'schutzhelm'], b: 'latz', l: 'gummi', u: 'rucksack', r: ['hacke', 'laterne'], c0: { top: [O, R, G], hose: [BR, D], schuh: D, cape: BUNT, hut: [O, G, R] } }
  ],
  wasser: [
    { t: 'Taucherin', g: 'taucher', b: 'neopren', l: 'flossen', u: 'flaschen', r: ['laterne', 'fisch', ''], c0: { top: [D, DB], deko: [G, O, T, P], hose: D, schuh: [G, O, T], cape: [G, O] } },
    { t: 'Kapitän', m: 'kapitaen', b: 'uniform', l: 'lang', r: ['fernrohr', 'lenkrad', 'karte'], c0: { top: [DB, W], deko: G, hose: [W, DB], schuh: D, hut: W } },
    { t: 'Rettungsschwimmerin', m: ['schirmkappe', ''], b: ['shirt', 'trikot'], l: 'kurz', g: ['sonne', 0], r: 'rettung', c0: { top: R, deko: W, hose: R, schuh: W, hut: R } },
    { t: 'Fischer', m: ['schiebermuetze', 'bommel', 'strohhut'], b: 'latz', l: 'gummi', r: 'angel', s: ['fisch', 'eimer'], c0: { top: [W, B, R], hose: [G, DG, DB], schuh: [G, DG], hut: [DB, G], cape: W } },
    { t: 'Matrosin', m: 'matrose', b: 'streifen', l: ['lang', 'kurz'], n: ['halstuch', ''], r: ['besen', 'paddel', 'fernrohr'], c0: { top: [B, DB, R], hose: [W, DB], schuh: BR, cape: [R, DB], hut: W } },
    { t: 'Surfer', b: 'neopren', l: 'barfuss', g: [0, 'sonne'], n: ['blumen', ''], r: 'paddel', c0: { top: [B, T, D], deko: BUNT, hose: [B, T, D] } }
  ],
  piraten: [
    { t: 'Kapitänin', m: 'dreispitz', b: 'mantel', l: 'stiefel', r: 'saebel', s: ['', 'fernrohr'], g: [0, 'klappe'], fest: 1, c0: { top: [DR, DB, D], deko: G, hose: W, schuh: BR, hut: ['#4A3A34', DR, D] } },
    { t: 'Matrose', m: 'bandana', b: 'streifen', l: 'barfuss', r: ['besen', 'eimer'], c0: { top: [R, DB, D], hose: [BR, D, W], hut: [R, B, D] } },
    { t: 'Pirat mit Augenklappe', m: ['bandana', 'dreispitz'], g: 'klappe', b: ['streifen', 'barbarian', 'mantel'], l: 'stiefel', o: ['ring', ''], r: ['saebel', 'krug'], c0: { top: [R, D, DG], hose: [D, BR], schuh: BR, hut: [R, D] } },
    { t: 'Schiffskind', m: ['matrose', 'bandana', ''], b: ['streifen', 'latz'], l: 'barfuss', r: ['fernrohr', 'netz', 'ball'], c0: { top: [B, R], hose: [BR, B], hut: [W, R] } },
    { t: 'Schatzsucherin', m: ['bandana', 'cowboy'], b: 'rogue', l: 'stiefel', u: ['rucksack', ''], r: ['karte', 'schaufel'], s: ['', 'laterne'], c0: { top: [W, T, DR], deko: G, hose: BR, schuh: BR, cape: BR, hut: [R, BR] } },
    { t: 'Schiffskoch', m: ['bandana', 'kochmuetze'], b: 'schuerze', l: 'barfuss', r: ['loeffel', 'fisch', 'pfanne'], bt: ['', 'zwirbel'], c0: { top: W, deko: [A, B], hose: [D, BR], hut: W } }
  ],
  stadt: [
    { t: 'Polizistin', m: 'polizei', b: 'uniform', l: 'lang', r: ['laterne', 'schild', ''], c0: { top: DB, deko: W, hose: DB, schuh: D, hut: DB } },
    { t: 'Feuerwehrfrau', m: 'feuerwehr', b: 'weste', l: 'gummi', u: ['flaschen', ''], r: ['schlauch', '1H_Axe'], c0: { top: [D, DR], deko: [D, R], hose: D, schuh: D, cape: G, hut: [R, G] } },
    { t: 'Arzt', b: 'kittel', l: 'lang', n: 'stetho', x: ['', '', 'mund'], r: ['arzt', 'schild'], c0: { top: W, deko: [T, B, GR, P], hose: [W, T, B], schuh: W } },
    { t: 'Postbotin', m: 'schirmkappe', b: ['pulli', 'uniform'], l: ['lang', 'kurz'], u: 'rucksack', r: 'brief', c0: { top: [G, B], deko: W, hose: [D, DB], hut: [G, B], cape: [G, BR] } },
    { t: 'Büromensch', m: ['', '', 'zylinder'], b: 'anzug', l: 'lang', n: ['krawatte', 'fliege', ''], r: 'koffer', c0: { top: [D, DB, A, L], deko: W, hose: [D, DB, A], schuh: [D, BR], cape: BUNT, hut: D } },
    { t: 'Lehrerin', b: ['karo', 'pulli', 'kleid'], l: ['lang', 'strumpf'], g: [1, 'rund', 0], r: ['buch', 'schild'], c0: { top: BUNT, deko: W, hose: HOSE, cape: BUNT } },
    { t: 'Stadtkind', m: 'schirmkappe', b: 'trikot', l: 'kurz', r: ['eis', 'ballon', 'ball'], c0: { top: BUNT, deko: W, hose: HOSE, schuh: BUNT, hut: BUNT } }
  ],
  fabrik: [
    { t: 'Bauarbeiterin', m: 'schutzhelm', b: 'weste', l: 'stiefel', r: ['hammer', 'schaufel'], c0: { top: [O, G], deko: [B, A, DG], hose: HOSE, schuh: BR, hut: [G, O, W] } },
    { t: 'Mechaniker', m: ['schirmkappe', 'bandana', ''], b: 'latz', l: 'stiefel', r: 'schrauben', s: ['', 'eimer'], c0: { top: [R, W, G, B], hose: [DB, D, R], schuh: D, hut: BUNT } },
    { t: 'Schweißerin', m: ['stirnband', 'schutzhelm'], g: 'schutz', b: 'schuerze', l: 'stiefel', r: 'zange', c0: { top: [A, B], deko: BR, hose: D, schuh: D, hut: [O, D] } },
    { t: 'Ingenieur', m: 'schutzhelm', b: ['anzug', 'karo'], l: 'lang', r: ['schild', 'karte'], c0: { top: [B, DB, T], deko: W, hose: HOSE, hut: W, cape: R } },
    { t: 'Straßenbauerin', m: ['schutzhelm', 'kopfhoerer'], b: 'weste', l: 'gummi', r: ['hacke', 'kelle'], c0: { top: [G, O, GR], deko: [D, DB], hose: O, schuh: D, hut: [O, W] } },
    { t: 'Malermeister', m: ['schirmkappe', 'schiebermuetze'], b: 'latz', l: 'lang', r: 'pinsel', s: 'eimer', c0: { top: W, hose: W, schuh: W, hut: [W, B, R] } }
  ],
  eisenbahn: [
    { t: 'Schaffnerin', m: 'schaffner', b: 'uniform', l: 'lang', r: 'kelle', c0: { top: [DB, DR], deko: G, hose: [DB, D], schuh: D, hut: [R, DB] } },
    { t: 'Lokführer', m: ['schiebermuetze', 'schaffner'], b: 'latz', l: 'stiefel', n: ['halstuch', ''], r: ['laterne', 'schrauben'], c0: { top: [W, B, R], hose: [DB, D], schuh: D, cape: R, hut: [DB, D] } },
    { t: 'Heizerin', m: ['schiebermuetze', 'bandana'], b: ['karo', 'latz'], l: 'stiefel', x: '', r: 'schaufel', c0: { top: [A, R, BR], hose: D, schuh: D, hut: [D, BR] } },
    { t: 'Bahnhofschef', m: 'schaffner', b: 'mantel', l: 'lang', bt: ['', 'zwirbel'], r: ['fahne', 'kelle'], c0: { top: [DB, DR], deko: G, hose: D, schuh: D, hut: R } },
    { t: 'Reisende', m: ['', 'cowboy', 'strohhut', 'foerster'], b: ['mantel', 'kleid', 'pulli'], l: ['lang', 'strumpf'], n: ['schal', ''], r: 'koffer', c0: { top: BUNT, deko: W, hose: HOSE, cape: BUNT, hut: [BR, G] } },
    { t: 'Gleisbauer', m: 'schutzhelm', b: 'weste', l: 'stiefel', r: ['hacke', 'hammer'], c0: { top: O, deko: [O, DB], hose: [O, DB], schuh: BR, hut: [W, G] } }
  ],
  weltraum: [
    { t: 'Astronautin', m: 'astronaut', b: 'raum', l: 'raum', u: ['flaschen', 'jetpack'], r: ['fahne', '', 'lupe'], fest: 1, c0: { top: W, deko: [O, B, R, T], hose: W, schuh: A, cape: [W, R, B], hut: W } },
    { t: 'Alien', wesen: ['#8FCB6B', '#7FB7E6', '#B79AE0', '#F2A25C'], k: 'alien', b: ['raum', 'held', 'robo'], l: ['raum', 'robo'], r: ['laser', '', 'blume'], c0: { top: [L, B, D, P], deko: BUNT, hose: [L, D], schuh: D, cape: BUNT } },
    { t: 'Roboter', wesen: ['#A9B4C4', '#C9CDD6', '#F2C75C', '#86C5C0', '#E58E7B'], k: 'roboter', b: 'robo', l: 'robo', r: ['schrauben', '', 'lupe'], u: ['', 'jetpack'], c0: { top: [A, W, T, B], deko: BUNT, hose: A, schuh: [D, O], cape: BUNT } },
    { t: 'Raumpilotin', m: ['rennhelm', 'kopfhoerer'], b: 'raum', l: 'raum', u: 'jetpack', r: 'laser', fest: 1, c0: { top: [O, B, R], deko: W, hose: [O, B, R], schuh: D, cape: [R, G], hut: [O, B, W] } },
    { t: 'Weltraum-Forscher', b: 'kittel', l: 'raum', g: ['schutz', 1], r: ['lupe', 'schild'], c0: { top: W, deko: [L, B, T], hose: [L, B], schuh: A } },
    { t: 'Sternenkind', m: ['antennen', 'kopfhoerer'], b: 'schlaf', l: 'raum', r: ['stern', 'teddy'], c0: { top: [DB, L], deko: G, hose: [DB, L], schuh: G, hut: [T, G, P] } }
  ],
  grusel: [
    { t: 'Skelett', wesen: ['#F0E0C0'], k: 'skelett', b: 'skelett', l: 'skelett', m: ['', '', 'zylinder', 'hornhelm', 'bandana'], n: ['', 'schal', 'fliege'], r: ['', 'laterne', 'dolch'], c0: { hut: [D, L, R], cape: BUNT } },
    { t: 'Vampir', b: 'anzug', l: 'lang', n: 'kragen', c: 1, x: 'zaehne', r: ['', 'krug', 'laterne'], c0: { top: D, deko: W, hose: D, schuh: D, cape: [D, DR, L] } },
    { t: 'Hexe', m: 'hexenhut', b: ['kleid', 'mage'], l: 'strumpf', r: ['besen', 'zauberbuch'], fest: 1, c0: { top: [L, D, DG], deko: [O, GR], hose: [O, GR, L], schuh: D, hut: [L, D, DG] } },
    { t: 'Zombie', wesen: ['#8FCB6B', '#A9C08A', '#9DB8A0', '#B8C4A0'], mensch: 1, x: 'narbe', b: ['karo', 'anzug', 'shirt'], l: ['barfuss', 'kurz'], r: '', c0: { top: [BR, A, DB, L], deko: BEI, hose: [BR, D], schuh: BR } },
    { t: 'Kürbiskopf', m: 'kuerbis', b: ['mantel', 'karo'], l: 'stiefel', c: [0, 1], n: ['', 'schal'], r: ['laterne', 'schaufel'], fest: 1, c0: { top: [D, BR, DG], deko: O, hose: D, schuh: BR, cape: [D, L], hut: O } },
    { t: 'Fledermaus-Kind', m: 'katze', u: 'fleder', b: 'pulli', l: 'lang', x: ['zaehne', 'schnurrhaare'], r: ['', 'eimer'], c0: { top: [D, L], deko: G, hose: [D, L], schuh: D, hut: D } },
    { t: 'Geisterjägerin', m: ['stirnlampe', ''], g: ['schutz', 0], b: 'weste', l: 'stiefel', u: 'flaschen', r: ['laser', 'laterne', 'netz'], c0: { top: [BEI, A], deko: BEI, hose: BEI, schuh: D, cape: A, hut: D } }
  ],
  zuhause: [
    { t: 'Oma', haar: ['#B9B4B8', '#F1EEE8'], b: ['kleid', 'pulli', 'karo'], l: ['strumpf', 'pantoffel'], g: ['rund', 1, 0], n: ['', 'schal'], r: ['krug', 'buch', 'blume'], c0: { top: [L, P, T, B], deko: W, hose: [W, A, L], schuh: BR, cape: BUNT } },
    { t: 'Opa', haar: ['#B9B4B8', '#F1EEE8'], m: ['schiebermuetze', '', ''], b: ['karo', 'pulli'], l: ['pantoffel', 'lang'], g: ['rund', 'eckig', 0], r: ['buch', 'krug', 'giess'], c0: { top: [BR, DG, R, B], deko: G, hose: [BR, A, D], schuh: BR, cape: BR, hut: [BR, A] } },
    { t: 'Schlafanzug-Kind', m: ['schlafmuetze', ''], b: 'schlaf', l: 'pantoffel', r: ['teddy', 'laterne', 'buch'], c0: { top: [B, P, L, T, G], deko: [G, W], hose: [B, P, L, T], schuh: BUNT, hut: BUNT, cape: BUNT } },
    { t: 'Musikerin', m: ['', 'kopfhoerer', 'zylinder'], b: ['shirt', 'anzug'], l: 'lang', r: ['gitarre', 'mikro'], g: ['sonne', 0, 0], c0: { top: BUNT, deko: W, hose: [D, DB], schuh: BUNT, hut: [D, R], cape: R } },
    { t: 'Malerin', m: ['schiebermuetze', 'bandana', ''], b: 'schuerze', l: 'lang', r: 'pinsel', s: 'palette', c0: { top: BUNT, deko: W, hose: HOSE, hut: BUNT } },
    { t: 'Putzteufel', m: ['bandana', 'kopfhoerer'], b: ['schuerze', 'latz'], l: ['pantoffel', 'lang'], r: ['wischer', 'besen'], s: ['', 'eimer'], c0: { top: BUNT, deko: BUNT, hose: HOSE, schuh: BUNT, hut: BUNT } }
  ],
  essen: [
    { t: 'Köchin', m: 'kochmuetze', b: 'schuerze', l: 'lang', n: ['halstuch', ''], r: ['loeffel', 'pfanne'], c0: { top: W, deko: [W, R, T], hose: [D, A], schuh: W, cape: [R, B, G], hut: W } },
    { t: 'Bäcker', m: ['kochmuetze', 'matrose'], b: 'schuerze', l: 'lang', r: ['brot', 'schneebesen'], c0: { top: [W, BEI], deko: [BR, W], hose: [W, BR], schuh: BR, hut: W } },
    { t: 'Kellnerin', b: 'anzug', l: 'lang', n: ['fliege', 'krawatte'], r: 'tablett', c0: { top: [D, DR, DG], deko: W, hose: D, schuh: D, cape: [R, D, G] } },
    { t: 'Eisverkäufer', m: ['matrose', 'schirmkappe', 'strohhut'], b: ['streifen', 'schuerze'], l: ['kurz', 'lang'], n: ['', 'fliege'], r: 'eis', c0: { top: [P, T, B], deko: [P, T, W], hose: [W, B], schuh: W, hut: [W, P], cape: [R, P] } },
    { t: 'Burger-Profi', m: 'schirmkappe', b: ['shirt', 'schuerze'], l: 'lang', r: 'burger', s: ['', 'krug'], c0: { top: [R, G], deko: [G, W], hose: D, hut: [R, G] } },
    { t: 'Marktfrau', m: ['bandana', 'strohhut'], b: ['schuerze', 'kleid'], l: ['strumpf', 'gummi'], r: ['fisch', 'brot', 'eimer'], c0: { top: BUNT, deko: [GR, W, B], hose: HOSE, schuh: BR, hut: [R, GR, B], cape: R } }
  ],
  spiel: [
    { t: 'Superheldin', b: 'held', l: 'stiefel', g: 'held', c: 1, r: '', c0: { top: BUNT, deko: G, hose: BUNT, schuh: [R, L, G, T], cape: [R, L, T, O] } },
    { t: 'Rennfahrer', m: ['rennhelm', 'schirmkappe'], b: ['neopren', 'trikot'], l: 'stiefel', r: ['lenkrad', 'pokal'], fest: 1, c0: { top: [R, B, W, GR], deko: [W, G], hose: [R, B, W], schuh: D, hut: [R, B, GR] } },
    { t: 'Ninja', m: 'stirnband', x: 'ninja', b: 'ninja', l: 'lang', u: ['', 'koecher'], r: ['dolch', 'saebel'], fest: 1, c0: { top: [D, DB, DR], deko: [R, B, G], hose: [D, DB, DR], schuh: D, hut: [R, B, D] } },
    { t: 'Sportlerin', m: ['stirnband', '', 'schirmkappe'], b: 'trikot', l: 'kurz', n: ['', 'medaille'], r: ['ball', 'pokal'], c0: { top: BUNT, deko: [W, G], hose: BUNT, schuh: BUNT, hut: BUNT } },
    { t: 'Clown', m: ['partyhut', 'zylinder'], h: ['afro', 'locken', 'locken2'], haar: [R, O, GR, B, P], x: 'clown', b: ['latz', 'schlaf'], l: 'pantoffel', n: ['krause', 'fliege'], r: ['ballon', 'ball'], fest: 1, c0: { top: BUNT, deko: BUNT, hose: BUNT, schuh: [R, G], hut: BUNT, cape: BUNT } },
    { t: 'Partygast', m: ['partyhut', 'hase', 'antennen'], g: ['herz', 'sonne', 0], b: ['kleid', 'shirt', 'pulli'], l: ['lang', 'strumpf'], n: ['blumen', '', 'fliege'], r: ['ballon', 'mikro'], c0: { top: BUNT, deko: BUNT, hose: BUNT, schuh: BUNT, hut: BUNT, cape: BUNT } },
    { t: 'Gamer', m: 'kopfhoerer', b: 'pulli', l: 'lang', g: [0, 'eckig', 'sonne'], r: ['pokal', 'laser'], c0: { top: BUNT, deko: BUNT, hose: HOSE, schuh: BUNT, hut: BUNT } }
  ]
};
const WESENHAUT = new Set([...FANTASIE, ...Object.values(ROLLEN).flat().flatMap(r => r.wesen || [])]);
const FELDER = ['b', 'l', 'm', 'r', 's', 'k', 'g', 'x', 'n', 'u', 'o', 'c'], leer = v => v === '' || v === 0 || v == null, liste = v => Array.isArray(v) ? v : [v];
/* Welche Teile zu einem Thema passen: alles, was in seinen Rollen vorkommt (für die Reihenfolge der Kacheln) */
const passC = {};
export function passend(th, feld) { const C = passC[th] ??= {}; if (!C[feld]) { C[feld] = new Set(); const q = feld === 'r' || feld === 's' ? ['r', 's'] : [feld]; for (const r of ROLLEN[th] || []) for (const f of q) for (const v of liste(r[f])) if (!leer(v)) C[feld].add(v); } return C[feld]; }
/* Kleiner Zufallsgeber mit Startzahl: Rollenbilder sehen bei jedem Öffnen gleich aus */
export function wuerfel(n) { let a = n * 2654435761 >>> 0 || 7; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const FRISUR = OPTS.h.map(x => x[0]).filter(h => h !== 'bart' && h !== 'kapuze'), BAERTE = OPTS.bt.map(x => x[0]).filter(Boolean), HAARF = PAL.haar.slice(0, 8);
/* Merkmale eines Menschen, unabhängig von der Rolle */
export function mensch(z = Math.random) { const p = a => a[Math.floor(z() * a.length)], w = z(); return { haut: p(NATUR), haar: z() < .92 ? p(HAARF) : p(PAL.haar.slice(8)), h: p(FRISUR), bt: z() < .26 ? p(BAERTE) : '', g: z() < .24 ? p([1, 'rund', 'eckig']) : 0, tuch: z() < .09, o: w < .08 ? 'hoer' : w < .2 ? 'ring' : '', x: z() < .1 ? p(['sprossen', 'rouge']) : '' }; }
/* Aus einer Rolle eine Figur machen */
export function ausRolle(r, z = Math.random) {
  const p = a => { a = liste(a); return a[Math.floor(z() * a.length)]; }, M = mensch(z), f = { col: {} }; for (const k of FELDER) if (r[k] != null) f[k] = p(r[k]);
  const c = r.c0 || {}, ist = !r.wesen || r.mensch; for (const [k, , q] of COLS) f.col[k] = c[k] ? p(c[k]) : q === 'stoff' ? (f.b === 'knight' || f.b === 'barbarian' || f.l === 'knight' || f.l === 'barbarian' ? '' : p(PAL.stoff)) : ''; f.col.haut = r.wesen ? p(r.wesen) : M.haut; f.col.haar = r.haar ? p(r.haar) : M.haar;
  f.h = r.h ? p(r.h) : M.h; if (ist) { const zu = HUT[f.m] && HUT[f.m].z !== 'kappe' && HUT[f.m].z !== 'offen'; f.bt = r.bt && z() < .5 ? p(r.bt) : M.bt; if (leer(f.g)) f.g = f.x === 'ninja' ? 0 : M.g; if (leer(f.o)) f.o = M.o; if (leer(f.x)) f.x = M.x; if (M.tuch && !r.wesen && !r.fest && !r.h) f.m = 'hidschab'; if (f.m === 'hidschab' || f.x === 'mund' || f.x === 'ninja' || (HUT[f.m] && HUT[f.m].z === 'kopf')) f.bt = ''; if (zu || f.m === 'hidschab') f.o = ''; }
  if (f.u) f.c = 0; return cleanFig(f);
}
/* Zufallsfigur eines Themas; ohne Thema: irgendeins */
export function randomFig(th, z = Math.random) { const T = ROLLEN[th] || Object.values(ROLLEN)[Math.floor(z() * Object.keys(ROLLEN).length)]; return ausRolle(T[Math.floor(z() * T.length)], z); }
/* Feste Beispielfigur einer Rolle für das Kachelbild; der typische Hut bleibt sichtbar */
export function beispiel(th, i) { const r = ROLLEN[th][i], z = wuerfel(Object.keys(ROLLEN).indexOf(th) * 31 + i * 7 + 5), f = ausRolle(r, z); if (f.m === 'hidschab' && r.m) f.m = liste(r.m).find(Boolean) || ''; return f; }
/* Rolle anziehen: Haut, Haare und Gesicht der bisherigen Figur bleiben, außer die Rolle ist ein Wesen oder bringt selbst etwas mit */
export function anziehen(th, i, alt) {
  const r = ROLLEN[th][i], f = beispiel(th, i); if (r.wesen || alt.k || WESENHAUT.has(alt.col.haut)) return f;
  f.col.haut = alt.col.haut || f.col.haut; if (!r.haar) f.col.haar = alt.col.haar || f.col.haar; if (!r.h) f.h = alt.h === 'kapuze' ? 'kurz' : alt.h; if (!r.bt) f.bt = alt.bt || ''; if (!r.o) f.o = alt.o || '';
  if (!r.g) f.g = [1, 'rund', 'eckig'].includes(alt.g) ? alt.g : 0; if (!r.x) f.x = ['sprossen', 'rouge'].includes(alt.x) ? alt.x : ''; if (alt.m === 'hidschab' && !r.fest) f.m = 'hidschab'; return cleanFig(f);
}
