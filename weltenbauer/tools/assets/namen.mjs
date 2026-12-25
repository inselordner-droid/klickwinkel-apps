// Deutsche Namen, Suchwörter und Kategorien für alle Modelle.
// Aufbau: Wörterbuch (Token -> Wortart) + Phrasen + Einzelkorrekturen je Paket.
//   N = Nomen (Artikelgeschlecht m/f/n/p), P = Vorsilbe (verschmilzt mit dem Nomen: Holz+Tisch),
//   A = Adjektiv (vorangestellt, wird gebeugt: Blaue Burg), Q = Zusatz nach dem Nomen (Fass groß),
//   W = "mit ..."-Zusatz, X = Wort ignorieren.
const DSL = `
# ---- Nomen ----
N arrow Pfeil m | pfeil bogen munition
N arrows Pfeile p | pfeil bogen munition
N axe Axt f | axt beil waffe
N badge Wappen n | wappen emblem
N banner Banner n | fahne flagge stoff
N barrel Fass n | fass tonne holzfass
N barrier Absperrung f | barriere sperre geländer
N base Grundplatte f | platte boden sockel
N basemodule Basismodul n | station raumstation wohnmodul
N bed Bett n | schlafen schlafzimmer
N bench Bank f | sitzbank sitzen park
N blade Klinge f | messer schwert
N block Block m | klotz würfel
N bone Knochen m | skelett gebeine
N book Buch n | lesen bibliothek
N bottle Flasche f | trank getränk glas
N bowl Schüssel f | schale teller geschirr
N box Kiste f | karton schachtel
N brick Ziegelstein m | stein mauerstein
N bridge Brücke f | übergang fluss
N bucket Eimer m | kübel
N building Gebäude n | haus bauen
N bun Brötchen n | semmel brot burgerbrötchen
N burger Burger m | hamburger essen fastfood
N bush Busch m | strauch pflanze
N cabinet Schrank m | kommode möbel
N cactus Kaktus m | wüste pflanze
N candle Kerze f | licht wachs
N candles Kerzen p | licht wachs
N car Auto n | wagen pkw fahrzeug
N cargo Fracht f | kiste ladung
N cargodepot Frachtlager n | lager depot
N carrot Karotte f | möhre gemüse
N carrots Karotten p | möhre gemüse
N castle Burg f | schloss festung
N catapult Katapult n | schleuder belagerung
N chair Stuhl m | sitzen sitzmöbel
N cheese Käse m | essen
N chest Truhe f | schatz kiste schatztruhe
N church Kirche f | kapelle
N cloud Wolke f | himmel wetter
N coast Küste f | strand ufer meer
N coffin Sarg m | tod friedhof
N coin Münze f | geld gold taler sammeln
N coins Münzen p | geld gold taler
N column Säule f | pfeiler
N containers Behälter m | kisten lager
N couch Sofa n | couch sitzen wohnzimmer
N crate Kiste f | holzkiste box lager
N crates Kisten p | holzkiste box lager
N crossbow Armbrust f | waffe schießen
N crypt Gruft f | grab friedhof
N cube Würfel m | block quader
N cuttingboard Schneidebrett n | küche
N dagger Dolch m | messer waffe
N door Tür f | eingang
N doorway Durchgang m | tür eingang
N drill Bohranlage f | bohrer bergbau
N dumpster Müllcontainer m | müll abfall
N enemy Gegner m | monster feind
N extractorhood Dunstabzugshaube f | küche
N fence Zaun m | gatter absperrung
N firehydrant Hydrant m | feuerwehr wasser
N flag Flagge f | fahne ziel
N floor Boden m | fußboden
N food Essen n | mahlzeit gericht
N foundation Fundament n | sockel unterbau
N fountain Springbrunnen m | brunnen wasser
N frame Rahmen m | bilderrahmen
N fridge Kühlschrank m | küche kühlen
N garage Garage f | werkstatt
N gate Tor n | eingang
N grain Getreidefeld n | weizen acker bauernhof
N grass Gras n | wiese rasen
N grate Gitter n | rost
N grates Gitter p | rost
N grave Grab n | friedhof tod
N gravemarker Grabmarkierung f | grab friedhof
N gravestone Grabstein m | friedhof tod
N ham Schinken m | fleisch essen
N hex Sechseckfeld n | kachel kachelfeld hexagon
N hill Hügel m | berg
N hills Hügel p | berg
N home Wohnhaus n | haus
N jackolantern Kürbislaterne f | kürbis halloween
N jar Glas n | vorrat einmachglas
N junction Kreuzung f | straße abzweigung
N keg Fässchen n | fass bier
N ketchup Ketchup m | soße tomate
N key Schlüssel m | schloss
N keyring Schlüsselbund m | schlüssel
N knife Messer n | küche schneiden
N ladder Leiter f | klettern
N lamp Lampe f | licht leuchte
N lander Landefähre f | raumschiff rakete
N landingpad Landeplatz m | start raumschiff
N lantern Laterne f | licht lampe
N lettuce Salat m | gemüse essen
N lid Deckel m | topf
N lights Lampen p | licht leuchten
N lumber Holzstapel m | baumstämme holz rohstoff
N lumbermill Sägewerk n | holz säge
N market Markt m | marktstand verkauf
N menu Speisekarte f | restaurant
N mine Bergwerk n | mine stollen
N motorcycle Motorrad n | bike zweirad fahrzeug
N mountain Berg m | gebirge fels
N mug Krug m | becher trinken
N mustard Senf m | soße
N onion Zwiebel f | gemüse
N oven Backofen m | ofen küche
N pallet Palette f | holz lager
N pan Pfanne f | küche braten
N papertowel Küchenrolle f | papier küche
N path Weg m | pfad gehweg
N pavement Gehweg m | bürgersteig pflaster
N pictureframe Bilderrahmen m | bild gemälde wand
N pillar Pfeiler m | säule stütze
N pillow Kissen n | sofa bett
N pine Kiefer f | tanne nadelbaum
N plaque Gedenktafel f | tafel schild
N plate Teller m | geschirr essen
N platform Plattform f | hüpfen springen
N police Polizei f | polizist
N post Pfosten m | pfahl
N pot Topf m | kochen küche
N potato Kartoffel f | gemüse
N potatoes Kartoffeln p | gemüse
N projectile Geschoss n | kugel schießen
N pumpkin Kürbis m | halloween herbst
N quiver Köcher m | pfeile bogen
N rock Stein m | fels
N rocks Steine p | felsen
N resource Rohstoff m | material
N ribcage Brustkorb m | skelett rippen knochen
N river Fluss m | wasser bach
N road Straße f | weg
N roofmodule Dachmodul n | dach station
N rubble Schutthaufen m | trümmer ruine
N rug Teppich m | boden wohnzimmer
N sack Sack m | beutel
N scaffolding Baugerüst n | gerüst bauen
N sedan Limousine f | auto wagen
N shelf Regal n | bücherregal ablage
N shelves Regale p | bücherregal ablage
N shield Schild m | verteidigung ritter
N shrine Schrein m | altar
N sink Spüle f | waschbecken küche
N skull Totenkopf m | schädel knochen
N slope Rampe f | schräge hang
N smokebomb Rauchbombe f | nebel wurfgegenstand
N solarpanel Solarpanel n | sonnenenergie strom
N spacetruck Weltraum-Laster m | lastwagen fahrzeug
N spellbook Zauberbuch n | magie buch
N staff Stab m | zauberstab magie
N stairs Treppe f | stufen
N stew Eintopf m | suppe essen
N stool Hocker m | sitzen
N stove Herd m | kochen küche
N streetlight Straßenlaterne f | licht lampe
N structure Bauwerk n | gebäude station
N sword Schwert n | waffe ritter
N table Tisch m | möbel
N tablecloth Tischdecke f | stoff
N target Zielscheibe f | schießen training
N tavern Taverne f | wirtshaus gasthaus
N taxi Taxi n | auto gelb
N tent Zelt n | camping lager
N tents Zelte p | camping lager
N terrain Gelände n | boden planet
N tile Platte f | fliese kachel
N tomato Tomate f | gemüse
N tomatoes Tomaten p | gemüse
N torch Fackel f | feuer licht
N towelrail Handtuchhalter m | küche
N tower Turm m | wachturm
N trafficlight Ampel f | verkehr straße
N trailer Anhänger m | fahrzeug
N trash Müll m | abfall
N tree Baum m | pflanze wald
N trees Bäume p | wald pflanze
N truck Lastwagen m | laster lkw fahrzeug
N trunk Baumstamm m | holz
N tunnel Tunnel m | röhre
N wall Mauer f | wand
N wand Zauberstab m | magie stab
N watermill Wassermühle f | mühle fluss
N watertower Wasserturm m | wasser
N waterlily Seerose f | teich pflanze
N waterplant Wasserpflanze f | teich
N weaponrack Waffenständer m | waffen
N weeds Unkraut n | pflanze
N well Brunnen m | wasser
N wheelbarrow Schubkarre f | garten
N windmill Windmühle f | mühle
N window Fenster n | glas
N windturbine Windrad n | strom energie
N character Spielfigur f | roboter held
N dummy Übungspuppe f | training
N knight Ritter m | held figur kämpfer
N barbarian Barbar m | held figur kämpfer
N mage Magier m | zauberer held figur
N rogue Schurke m | dieb held figur
N minion Diener m | handlanger skelett
N warrior Krieger m | kämpfer
N skeleton Skelett n | knochen gruselig
N spikes Stacheln p | spitzen
N beam Balken m | latte
N can Dose f | konserve
N pieces Stücke p | trümmer
N sloped Rampe f | schräge
N sides Seitenwände p | wand
N kitchencounter Küchentheke f | küche arbeitsplatte theke
N kitchencabinet Küchenschrank m | küche schrank
N kitchentable Küchentisch m | küche arbeitstisch
N trashcan Mülleimer m | müll
N arch Torbogen m | bogen eingang
N sloped_n Rampe f | schräge
N frame_n Rahmen m | rahmen
N stage Baustelle f | bauen
N water Wasser n | see meer
N bridge_n Brücke f | fluss
N archeryrange Schießstand m | bogenschießen übung
N barracks Kaserne f | soldaten militär
N blacksmith Schmiede f | schmied amboss
N armchair Sessel m | sitzen sofa
N blaster Blaster m | waffe laserpistole pistole
N dishrack Abtropfgestell n | geschirr küche
N vegetableburger Gemüseburger m | burger essen vegetarisch
N steak Steak n | fleisch essen
N stand Ständer m | gestell
N bundle Bündel n | bund
N set Set n | satz
# ---- Vorsilben (verschmelzen mit dem Nomen) ----
P wood Holz | holz
P stone Stein | stein
P gold Gold | gold
P double Doppel | doppelt
P single Einzel | einzeln
P kitchen Küchen | küche
P space Weltraum | weltall
P crystal Kristall | kristall
# ---- Adjektive (vorangestellt) ----
A blue blau | blau farbe
A brown braun | braun farbe
A green grün | grün farbe
A red rot | rot farbe
A yellow gelb | gelb farbe
A white weiß | weiß farbe
A black schwarz | schwarz farbe
A purple lila | lila violett farbe
A orange orange | orange farbe
A gray grau | grau farbe
A pink rosa | rosa farbe
A golden golden | gold
A dark dunkel | dunkel
# ---- Zusätze nach dem Nomen ----
Q large groß | groß riesig
Q big groß | groß
Q small klein | klein winzig
Q medium mittel | mittelgroß
Q extralarge riesig | groß
Q tall hoch | hoch
Q low niedrig | flach
Q short kurz | kurz
Q long lang | lang
Q thin schmal | schmal
Q narrow schmal | schmal
Q wide breit | breit
Q half halb | halb
Q broken kaputt | kaputt defekt
Q cracked rissig | kaputt
Q destroyed zerstört | kaputt ruine
Q melted geschmolzen | runtergebrannt
Q open offen | offen auf
Q closed geschlossen | zu
Q decorated verziert | geschmückt dekoriert
Q dirty schmutzig | dreckig
Q empty leer | leer
Q full voll | voll gefüllt
Q lit brennend | an leuchtet
Q hanging hängend | hängen aufhängen
Q standing stehend | stehen
Q curved gebogen | kurve rund
Q straight gerade | geradeaus
Q cut gefällt | abgesägt baumstumpf
Q diagonal schräg | diagonal
Q inner innen | innen
Q outer außen | außen
Q inside innen | innen
Q outside außen | außen
Q top oben | oben
Q bottom unten | unten
Q front vorne | vorne
Q back hinten | hinten
Q left links | links
Q right rechts | rechts
Q stacked gestapelt | stapel
Q packed verpackt | verpackt
Q cooked gebraten | gar warm
Q uncooked roh | roh
Q chopped geschnitten | klein geschnitten
Q sliced in Scheiben | scheiben
Q labeled mit Etikett | etikett
Q color bunt | farbig
Q round rund | rund
Q square eckig | viereckig quadrat
Q rocky felsig | fels
Q gated vergittert | gitter
Q multi mehrfach | mehrere
Q triple dreifach | drei
Q 1handed einhändig | einhändig
Q 2handed zweihändig | zweihändig
Q seperate einzeln | einzeln
Q walled mit Mauern | mauern
Q hooded mit Kapuze | kapuze
Q flying fliegend | fliegen
Q falling fallend | fallen
Q mining Abbau | bergbau
Q mashed püriert | brei
Q dirt Erde | erde
Q finish Ziel | ziel
Q bump Bodenwelle | hügel
Q tsplit T-Stück | t abzweigung
Q endcap Abschluss | ende
Q sloped schräg | schräge
Q doorway_q mit Durchgang | tür
Q stack Stapel | haufen
Q corner Ecke | winkel
Q mounted an der Wand | wand
Q high hoch | hoch
Q curvy kurvig | kurve
X and
X vehicle
Q withoutbase ohne Sockel | sockel
Q oval oval | oval
Q rectangle rechteckig | rechteck
Q primitive einfach | grau grundform
Q prototype Raster | raster
Q slice Scheibe | scheibe
Q slices Scheiben | scheiben
Q hole mit Loch | loch
Q innercorner Innenecke | ecke
Q outercorner Außenecke | ecke
Q opencorner offene Ecke | ecke
Q inner_corner Innenecke | ecke
Q outer_corner Außenecke | ecke
# ---- "mit ..." ----
W arrows_w Pfeilen | pfeile
W water_w Wasser | wasser
W arched Bogen | bogen
W archedwindow Bogenfenster | fenster bogen
W tablecloth_w Tischdecke | tischdecke
W lightposts_w Laternen | laterne
W trees_w Bäumen | baum wald
W grass_w Gras | gras
W candles_w Kerzen | kerzen
W rocks_w Felsen | felsen
W weeds_w Unkraut | unkraut
W pillows Kissen | kissen
W lightposts Straßenlaternen | laternen
W lantern_w Laterne | laterne
W skull_w Totenkopf | totenkopf
W spikes_w Stacheln | stacheln
W scaffold Gerüst | gerüst
W backsplash Fliesenspiegel | fliesen
W countertop_w Arbeitsplatte | arbeitsplatte
W stripes Streifen | streifen
W plates Tellern | teller geschirr
W patterna Muster A | muster
W patternb Muster B | muster
W patternc Muster C | muster
W grate_w Gitter | gitter
W gate_w Tor | tor
W badge_w Wappen | wappen
W buns Brötchen | brötchen
W cheese_w Käse | käse
W ham_w Schinken | schinken
W lettuce_w Salat | salat
W onions Zwiebeln | zwiebeln
W steak_w Steak | fleisch steak
W potatoes_w Kartoffeln | kartoffeln
W tomatoes_w Tomaten | tomaten
W carrots_w Karotten | karotten
W pieces_w Stücken | stücke
W slices_w Scheiben | scheiben
W rings Ringen | ringe
W crossing Übergang | kreuzung überweg
W tracks Gleisen | schienen
W sides_w Seitenwänden | wand
W allsides Seitenwänden | wand
W frontsides Seitenwänden | wand
# ---- ignorierte Wörter ----
X bits
X prototype
`;

// Gleichwertige Schreibweisen: Basisname-Token -> Wörterbuchschlüssel
const ALIAS = {
  tablecloth: null, // entscheidet sich nach Kontext (Nomen oder "mit")
  candles: null,
};

// ---------- Einlesen ----------
const D = {}; // token -> {t, de, g, tags}
for (const line of DSL.split('\n')) {
  const l = line.trim();
  if (!l || l.startsWith('#')) continue;
  const [lhs, tagStr = ''] = l.split('|').map((x) => x.trim());
  const parts = lhs.split(/\s+/);
  const t = parts[0], key = parts[1];
  if (t === 'X') { D[key] = { t: 'X' }; continue; }
  const tags = tagStr.split(/\s+/).filter(Boolean);
  if (t === 'N') D[key] = { t, de: parts.slice(2, -1).join(' '), g: parts[parts.length - 1], tags };
  else D[key] = { t, de: parts.slice(2).join(' '), tags };
}
// Zusatzschlüssel (Doppelbelegungen): "x_w" / "x_q" / "x_p" werden bei Bedarf gewählt
const alt = (tok, suffix) => D[tok + '_' + suffix];

// ---------- Beugung ----------
const IRREG = { orange: ['oranger', 'orange', 'oranges', 'orange'], lila: ['lila', 'lila', 'lila', 'lila'], rosa: ['rosa', 'rosa', 'rosa', 'rosa'] };
function beuge(adj, g) {
  if (IRREG[adj]) return IRREG[adj][{ m: 0, f: 1, n: 2, p: 3 }[g]];
  let st = adj;
  if (/el$/.test(st)) st = st.slice(0, -2) + 'l';
  if (/en$/.test(st) && st !== 'golden') st = st;
  const end = { m: 'er', f: 'e', n: 'es', p: 'e' }[g];
  return st + end;
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------- Phrasen (mehrere Tokens -> ein Begriff) ----------
const PH = {
  'floor tile': ['N', 'Bodenplatte', 'f', 'boden fliese platte'],
  'floor dirt': ['N', 'Erdboden', 'm', 'erde boden'],
  'floor wood': ['N', 'Holzboden', 'm', 'parkett holz boden'],
  'floor kitchen': ['N', 'Küchenboden', 'm', 'fliesen küche boden'],
  'floor foundation': ['N', 'Fundament', 'n', 'sockel unterbau boden'],
  'wall corner': ['N', 'Mauerecke', 'f', 'mauer ecke'],
  'wall endcap': ['N', 'Mauerende', 'n', 'mauer ende'],
  'wall pillar': ['N', 'Mauer mit Pfeiler', 'f', 'mauer pfeiler'],
  'wall tsplit': ['N', 'Mauer-T-Stück', 'n', 'mauer abzweigung t kreuzung'],
  'wall crossing': ['N', 'Mauerkreuzung', 'f', 'mauer kreuzung'],
  'wall doorway': ['N', 'Mauer mit Tür', 'f', 'mauer tür eingang durchgang'],
  'wall window': ['N', 'Mauer mit Fenster', 'f', 'mauer fenster'],
  'wall target': ['N', 'Zielwand', 'f', 'wand zielscheibe'],
  'wall shelves': ['N', 'Mauer mit Regalen', 'f', 'mauer regal'],
  'wall sloped': ['N', 'Mauer schräg', 'f', 'mauer rampe'],
  'barrier column': ['N', 'Absperrung mit Säule', 'f', 'barriere säule'],
  'barrier colum': ['N', 'Absperrung mit Säule', 'f', 'barriere säule'],
  'barrier corner': ['N', 'Absperrungsecke', 'f', 'barriere ecke'],
  'road corner': ['N', 'Straßenkurve', 'f', 'straße kurve ecke'],
  'road tsplit': ['N', 'Straßenabzweigung', 'f', 'straße t kreuzung'],
  'road junction': ['N', 'Straßenkreuzung', 'f', 'straße kreuzung'],
  'road straight': ['N', 'Straße gerade', 'f', 'straße geradeaus'],
  'road split': ['N', 'Straßenabzweigung', 'f', 'straße t kreuzung'],
  'road intersection': ['N', 'Straßenkreuzung', 'f', 'straße kreuzung vier wege'],
  'track straight': ['N', 'Rennstrecke gerade', 'f', 'strecke gerade piste rennbahn'],
  'track corner': ['N', 'Rennstrecke Kurve', 'f', 'strecke kurve piste rennbahn'],
  'track finish': ['N', 'Zielgerade mit Tor', 'f', 'ziel start strecke rennbahn'],
  'track bump': ['N', 'Rennstrecke Bodenwelle', 'f', 'strecke sprungschanze hügel'],
  'track tents': ['N', 'Rennstrecken-Kachel mit Zelten', 'f', 'strecke zelte camping'],
  'decoration empty': ['N', 'Rasenkachel', 'f', 'wiese gras kachel'],
  'decoration forest': ['N', 'Waldkachel', 'f', 'wald bäume kachel'],
  'decoration tents': ['N', 'Zeltplatz-Kachel', 'f', 'zelte camping kachel'],
  'stairs wood': ['N', 'Holztreppe', 'f', 'treppe holz'],
  'stairs wall': ['N', 'Treppe mit Mauer', 'f', 'treppe mauer'],
  'trunk large': ['N', 'Reisetruhe groß', 'f', 'truhe kiste koffer holz'],
  'trunk medium': ['N', 'Reisetruhe mittel', 'f', 'truhe kiste koffer holz'],
  'trunk small': ['N', 'Reisetruhe klein', 'f', 'truhe kiste koffer holz'],
  'tree single': ['N', 'Einzelbaum', 'm', 'baum'],
  'tree dead': ['N', 'Toter Baum', 'm', 'baum kahl gruselig'],
  'tree pine': ['N', 'Kiefer', 'f', 'baum nadelbaum tanne'],
  'pumpkin jackolantern': ['N', 'Kürbislaterne', 'f', 'kürbis halloween gruselig'],
  'trafficlight a': ['N', 'Ampel einfach', 'f', 'ampel verkehr'],
  'trafficlight b': ['N', 'Ampel hoch', 'f', 'ampel verkehr'],
  'trafficlight c': ['N', 'Ampel mit Ausleger', 'f', 'ampel verkehr'],
  'trash a': ['N', 'Müllhaufen groß', 'm', 'müll abfall'],
  'trash b': ['N', 'Müllhaufen klein', 'm', 'müll abfall'],
  'food ingredient': ['X'],
  'kitchen counter': ['N', 'Küchentheke', 'f', 'küche theke arbeitsplatte'],
  'shelf papertowel': ['N', 'Regal mit Küchenrolle', 'n', 'regal küche'],
  'extra large': ['Q', 'riesig'],
  'building tower': ['N', 'Turm', 'm', 'burg wachturm'],
  'house small': ['N', 'Haus klein', 'n', 'haus'],
  'sword shield': ['N', 'Schwert und Schild', 'n', 'wanddeko waffen'],
  'shield large': ['N', 'Schild groß', 'm', 'schild'],
  'shield small': ['N', 'Schild klein', 'm', 'schild'],
  'enemy flying': ['N', 'Fliegender Roboter', 'm', 'gegner roboter drohne feind monster'],
  'building garage': ['N', 'Garage', 'f', 'werkstatt'],
  'pavement fountain': ['N', 'Platz mit Springbrunnen', 'm', 'brunnen wasser stadt'],
  'road straight lightposts': ['N', 'Straße mit Laternen', 'f', 'straße laterne'],
  'platform grass large round': ['N', 'Runde Wiesenplattform', 'f', 'plattform hüpfen gras rund'],
  'block coin': ['N', 'Münzblock', 'm', 'fragezeichenblock hüpfen mario'],
  'wall high': ['N', 'Hohe Mauer', 'f', 'wand mauer'],
  'wall low': ['N', 'Niedrige Mauer', 'f', 'wand mauer'],
  'platform large grass': ['N', 'Große Wiesenplattform', 'f', 'plattform gras'],
  'blaster repeater': ['N', 'Schnellfeuer-Blaster', 'm', 'waffe pistole laserpistole'],
  'dummy base': ['N', 'Übungspuppe', 'f', 'training puppe'],
  'grass small': ['N', 'Gras klein', 'n', 'gras'],
  'crate lid': ['N', 'Kistendeckel', 'm', 'kiste deckel'],
  'hex river': ['N', 'Flusskachel', 'f', 'sechseck kachel fluss wasser'],
  'hex road': ['N', 'Straßenkachel', 'f', 'sechseck kachel straße weg'],
  'hex coast': ['N', 'Küstenkachel', 'f', 'sechseck kachel küste strand meer'],
  'hex grass': ['N', 'Wiesenkachel', 'f', 'sechseck kachel gras wiese'],
  'hex water': ['N', 'Wasserkachel', 'f', 'sechseck kachel wasser meer see'],
  'tower base': ['N', 'Turmsockel', 'm', 'turm unterbau'],
  'tower catapult': ['N', 'Katapultturm', 'm', 'turm katapult verteidigung'],
  'projectile catapult': ['N', 'Katapult-Geschoss', 'n', 'kugel stein schießen'],
  'resource lumber': ['N', 'Holzstapel', 'm', 'rohstoff baumstämme holz'],
  'resource stone': ['N', 'Steinstapel', 'm', 'rohstoff steine'],
  'coin stack': ['N', 'Münzstapel', 'm', 'geld gold schatz'],
  'plate stack': ['N', 'Tellerstapel', 'm', 'teller geschirr'],
  'building stage': ['N', 'Baustelle', 'f', 'bauen haus'],
  'building dirt': ['N', 'Bauplatz', 'm', 'erde acker grundstück'],
  'stove single countertop': ['N', 'Kochfeld einfach', 'n', 'herd kochen küche'],
  'stove multi countertop': ['N', 'Kochfeld mehrfach', 'n', 'herd kochen küche'],
  'lantern hanging': ['N', 'Laterne hängend', 'f', 'laterne licht'],
};

// ---------- Einzelkorrekturen je Paket: Basisname -> {n, t, k, ...} ----------
export const OVERRIDES = {
  figuren: {
    knight: { n: 'Ritter', t: 'held spielfigur kämpfer schwert schild helm' },
    barbarian: { n: 'Barbar', t: 'held spielfigur kämpfer axt wikinger' },
    mage: { n: 'Magier', t: 'held spielfigur zauberer hexe hut stab' },
    rogue: { n: 'Schurke', t: 'held spielfigur dieb räuber armbrust' },
    rogue_hooded: { n: 'Schurke mit Kapuze', t: 'held spielfigur dieb räuber kapuze armbrust' },
    shield_round_barbarian: { n: 'Schild rund Barbar', t: 'barbar wikinger verteidigung' },
    shield_badge_color: { n: 'Schild mit Wappen bunt' },
    shield_round_color: { n: 'Schild rund bunt' },
    shield_spikes_color: { n: 'Schild mit Stacheln bunt' },
    shield_square_color: { n: 'Schild eckig bunt' },
    sword_2handed_color: { n: 'Schwert zweihändig golden', t: 'gold' },
    arrow_bundle: { n: 'Pfeilbündel', t: 'pfeile bogen munition' },
    mug_empty: { n: 'Krug leer' }, mug_full: { n: 'Krug voll', t: 'bier getränk' },
    staff: { n: 'Zauberstab lang', t: 'stab magie magier' },
    wand: { n: 'Zauberstab kurz', t: 'stab magie magier' },
  },
  skelette: {
    skeleton_mage: { n: 'Skelett-Magier', t: 'gegner monster zauberer skelett' },
    skeleton_minion: { n: 'Skelett-Diener', t: 'gegner monster handlanger skelett' },
    skeleton_rogue: { n: 'Skelett-Schurke', t: 'gegner monster dieb skelett' },
    skeleton_warrior: { n: 'Skelett-Krieger', t: 'gegner monster kämpfer skelett' },
    skeleton_arrow: { n: 'Skelett-Pfeil' },
    skeleton_arrow_broken: { n: 'Skelett-Pfeil kaputt' },
    skeleton_arrow_broken_half: { n: 'Skelett-Pfeil kaputt halb' },
    skeleton_arrow_half: { n: 'Skelett-Pfeil halb' },
    skeleton_axe: { n: 'Skelett-Axt', t: 'beil waffe' },
    skeleton_blade: { n: 'Skelett-Klinge', t: 'schwert messer waffe' },
    skeleton_crossbow: { n: 'Skelett-Armbrust', t: 'waffe' },
    skeleton_quiver: { n: 'Skelett-Köcher', t: 'pfeile' },
    skeleton_shield_large_a: { n: 'Skelett-Schild groß A' }, skeleton_shield_large_b: { n: 'Skelett-Schild groß B' },
    skeleton_shield_small_a: { n: 'Skelett-Schild klein A' }, skeleton_shield_small_b: { n: 'Skelett-Schild klein B' },
    skeleton_staff: { n: 'Skelett-Zauberstab', t: 'magie stab' },
  },
  plattform: {
    character: { n: 'Hüpf-Roboter', t: 'spielfigur held roboter spieler platformer figur' },
    coin: { n: 'Goldmünze', t: 'geld sammeln punkte' },
    flag: { n: 'Zielflagge', t: 'ziel ende fahne checkpoint' },
    brick: { n: 'Ziegelblock', t: 'stein würfel' },
    cloud: { n: 'Wolkenblock', t: 'himmel würfel weiß' },
    grass: { n: 'Grasbüschel groß', t: 'gras pflanze' },
    'grass-small': { n: 'Grasbüschel klein', t: 'gras pflanze' },
    platform: { n: 'Plattform klein', t: 'hüpfen springen boden' },
    'platform-medium': { n: 'Plattform mittel', t: 'hüpfen springen boden' },
    'platform-large': { n: 'Plattform groß', t: 'hüpfen springen boden' },
    'platform-falling': { n: 'Plattform fallend', t: 'einstürzen herunterfallen wackeln' },
  },
  blaster: {
    blaster: { n: 'Blaster', t: 'waffe laserpistole pistole schießen' },
    'blaster-repeater': { n: 'Schnellfeuer-Blaster', t: 'waffe laserpistole schießen doppelt' },
    platform: { n: 'Plattform eckig', t: 'boden hüpfen arena' },
    'platform-large-grass': { n: 'Wiesenplattform groß', t: 'boden hüpfen arena gras' },
    'wall-high': { n: 'Mauer hoch', t: 'wand deckung arena' },
    'wall-low': { n: 'Mauer niedrig', t: 'wand deckung arena' },
  },
  rennen: {
    'vehicle-motorcycle': { n: 'Motorrad', t: 'fahrzeug rennen grün' },
    'vehicle-truck-green': { n: 'Pick-up grün', t: 'fahrzeug rennwagen auto laster' },
    'vehicle-truck-purple': { n: 'Geländewagen lila', t: 'fahrzeug rennwagen auto jeep' },
    'vehicle-truck-red': { n: 'Pick-up rot', t: 'fahrzeug rennwagen auto laster' },
    'vehicle-truck-yellow': { n: 'Geländewagen gelb', t: 'fahrzeug rennwagen auto jeep' },
  },
  stadt: {
    base: { n: 'Grundplatte Stadt', t: 'boden platte kachel grau' },
    box_a: { n: 'Karton groß', t: 'kiste paket' }, box_b: { n: 'Karton klein', t: 'kiste paket' },
    bench: { n: 'Parkbank', t: 'sitzen bank straße' },
    bush: { n: 'Pflanze im Topf', t: 'busch topf pflanze' },
    car_hatchback: { n: 'Kleinwagen rot', t: 'auto fahrzeug schrägheck' },
    car_police: { n: 'Polizeiauto', t: 'auto fahrzeug polizei' },
    car_sedan: { n: 'Limousine blau', t: 'auto fahrzeug' },
    car_stationwagon: { n: 'Kombi grün', t: 'auto fahrzeug familienauto' },
    car_taxi: { n: 'Taxi gelb', t: 'auto fahrzeug' },
    road_corner_curved: { n: 'Straßenkurve rund', t: 'straße kurve ecke' },
    road_straight_crossing: { n: 'Straße mit Zebrastreifen', t: 'straße fußgängerüberweg' },
    road_tsplit: { n: 'Straßenabzweigung T', t: 'straße kreuzung t' },
    streetlight: { n: 'Straßenlaterne', t: 'licht lampe' },
    trafficlight_a: { n: 'Ampel einfach' }, trafficlight_b: { n: 'Ampel hoch' }, trafficlight_c: { n: 'Ampel mit Ausleger' },
    watertower: { n: 'Wasserturm' },
    trash_a: { n: 'Mülltonne' }, trash_b: { n: 'Müllsack' },
    dumpster: { n: 'Müllcontainer grün' },
  },
  stadt2: {
    'building-small-a': { n: 'Kleines Haus A', t: 'gebäude laden geschäft' },
    'building-small-b': { n: 'Kleines Haus B', t: 'gebäude wohnhaus' },
    'building-small-c': { n: 'Kleines Haus C', t: 'gebäude wohnhaus hochhaus' },
    'building-small-d': { n: 'Kleines Haus D', t: 'gebäude haus' },
    'building-garage': { n: 'Garage', t: 'werkstatt auto' },
    grass: { n: 'Wiesenkachel', t: 'rasen gras boden' },
    'grass-trees': { n: 'Wiesenkachel mit Bäumen', t: 'park wald' },
    'grass-trees-tall': { n: 'Wiesenkachel mit hohen Bäumen', t: 'park wald' },
    pavement: { n: 'Gehwegkachel', t: 'platz boden grau' },
    'pavement-fountain': { n: 'Platz mit Springbrunnen', t: 'brunnen wasser' },
    'road-corner': { n: 'Straßenkurve', t: 'straße ecke' },
    'road-intersection': { n: 'Straßenkreuzung', t: 'straße kreuzung vier' },
    'road-split': { n: 'Straßenabzweigung', t: 'straße t kreuzung' },
    'road-straight': { n: 'Straße gerade', t: 'straße geradeaus' },
    'road-straight-lightposts': { n: 'Straße mit Laternen', t: 'straße licht lampe' },
  },
};

// ---------- Hilfen ----------
const SKIP_TOK = new Set(['gltf', 'glb']);
function tokens(base) {
  return base.replace(/\.(gltf|glb)/g, '').split(/[_\-]+/).filter(Boolean);
}
function isVariant(t) { return /^[a-z]$/.test(t) || /^\d{1,3}$/.test(t); }

// Wörterbuch-Zugriff mit Rollenwahl
function lookup(tok, role) {
  if (role === 'W') return D[tok + '_w'] || (D[tok] && D[tok].t === 'W' ? D[tok] : null);
  return D[tok];
}

export function benenne(packId, base, packTags = '') {
  const ov = (OVERRIDES[packId] || {})[base] || (OVERRIDES[packId + '*'] || {})[base];
  const toks = tokens(base);
  const tags = new Set();
  const eng = toks.filter((t) => !isVariant(t) && !/^\d/.test(t));
  const result = { n: null, g: 'n', cat: null };
  const stored = { head: null, pre: [], adj: [], post: [], withs: [], letters: [] };
  let i = 0;
  const add = (s) => (s || []).forEach((x) => tags.add(x));
  while (i < toks.length) {
    // längste Phrase zuerst
    let used = 0;
    for (let n = Math.min(4, toks.length - i); n >= 2; n--) {
      const key = toks.slice(i, i + n).join(' ');
      if (PH[key]) {
        const p = PH[key];
        if (p[0] === 'X') { used = n; break; }
        if (p[0] === 'N') { if (!stored.head) { stored.head = { de: p[1], g: p[2] }; add(p[3].split(' ')); } else stored.withs.push(p[1]); }
        else if (p[0] === 'Q') stored.post.push(p[1]);
        used = n; break;
      }
    }
    if (used) { i += used; continue; }
    const t = toks[i];
    i++;
    if (isVariant(t)) { stored.letters.push(t.toUpperCase()); continue; }
    const e = D[t];
    if (!e) { stored.unknown = (stored.unknown || []).concat(t); continue; }
    add(e.tags);
    switch (e.t) {
      case 'N':
        if (!stored.head) stored.head = { de: e.de, g: e.g, weak: t === 'building' || t === 'structure' };
        else if (stored.head.weak) stored.head = { de: e.de, g: e.g };
        else stored.withs.push(D[t + '_w'] ? D[t + '_w'].de : e.de);
        break;
      case 'P': stored.pre.push(e.de); break;
      case 'A': stored.adj.push(e.de); break;
      case 'Q': stored.post.push(e.de); break;
      case 'W': stored.withs.push(e.de); break;
      default: break;
    }
  }
  if (!stored.head) {
    // kein Nomen gefunden: Vorsilbe/Q als Kopf nutzen
    if (stored.pre.length) { stored.head = { de: stored.pre.pop().replace(/-$/, ''), g: 'n' }; }
    else if (stored.post.length) { stored.head = { de: stored.post.shift(), g: 'n' }; }
    else stored.head = { de: toks.join(' '), g: 'n' };
  }
  let head = stored.head.de;
  if (stored.pre.length) {
    const pf = stored.pre.join('');
    head = pf.endsWith('-') ? pf + head : pf + head.charAt(0).toLowerCase() + head.slice(1);
    if (!pf.endsWith('-')) head = cap(head);
  }
  const adj = stored.adj.map((a) => beuge(a, stored.head.g));
  let name = (adj.length ? adj.map((a, k) => (k === 0 ? cap(a) : a)).join(' ') + ' ' + head.charAt(0).toLowerCase() + head.slice(1) : head);
  if (adj.length) name = cap(adj[0]) + (adj.length > 1 ? ' ' + adj.slice(1).join(' ') : '') + ' ' + head;
  if (stored.post.length) name += ' ' + stored.post.join(' ');
  if (stored.withs.length) {
    const w = stored.withs;
    name += ' mit ' + (w.length === 1 ? w[0] : w.slice(0, -1).join(', ') + ' und ' + w[w.length - 1]);
  }
  if (stored.letters.length) name += ' ' + stored.letters.join('');
  // Suchwörter
  eng.forEach((t) => tags.add(t.replace(/\d+handed/, 'handed')));
  name.toLowerCase().replace(/[^a-zäöüß0-9 ]/g, ' ').split(/\s+/).filter((x) => x.length > 2).forEach((x) => tags.add(x));
  packTags.split(/\s+/).filter(Boolean).forEach((x) => tags.add(x));
  let n = name;
  const out = { n, t: tags, unknown: stored.unknown };
  if (ov) {
    if (ov.n) out.n = ov.n;
    if (ov.t) ov.t.split(/\s+/).forEach((x) => tags.add(x));
    if (ov.k) out.k = ov.k;
  }
  return out;
}

// ---------- weitere Einzelkorrekturen ----------
const sprich = (obj) => obj;
OVERRIDES.restaurant = sprich({
  food_burger: { n: 'Burger auf Teller', t: 'essen mahlzeit hamburger' },
  food_dinner: { n: 'Abendessen auf Teller', t: 'essen mahlzeit braten' },
  food_stew: { n: 'Eintopf auf Teller', t: 'essen suppe' },
  food_vegetableburger: { n: 'Gemüseburger auf Teller', t: 'essen vegetarisch' },
  food_ingredient_bun: { n: 'Brötchen', t: 'brot zutat' },
  food_ingredient_bun_bottom: { n: 'Brötchen unten', t: 'brot zutat burger' },
  food_ingredient_bun_top: { n: 'Brötchen oben', t: 'brot zutat burger' },
  food_ingredient_burger_cooked: { n: 'Burgerfleisch gebraten', t: 'zutat patty hackfleisch' },
  food_ingredient_burger_trash: { n: 'Burgerfleisch verbrannt', t: 'zutat patty angebrannt müll' },
  food_ingredient_burger_uncooked: { n: 'Burgerfleisch roh', t: 'zutat patty hackfleisch' },
  food_ingredient_carrot: { n: 'Karotte', t: 'möhre gemüse zutat' },
  food_ingredient_carrot_chopped: { n: 'Karotte geschnitten', t: 'möhre gemüse zutat' },
  food_ingredient_carrot_pieces: { n: 'Karottenstücke', t: 'möhre gemüse zutat' },
  food_ingredient_cheese: { n: 'Käse', t: 'zutat milch' },
  food_ingredient_cheese_chopped: { n: 'Käse geschnitten', t: 'zutat milch' },
  food_ingredient_cheese_slice: { n: 'Käsescheibe', t: 'zutat milch' },
  food_ingredient_ham: { n: 'Schinken', t: 'fleisch zutat' },
  food_ingredient_ham_cooked: { n: 'Schinken gebraten', t: 'fleisch zutat' },
  food_ingredient_ham_trash: { n: 'Schinken verbrannt', t: 'fleisch zutat angebrannt' },
  food_ingredient_lettuce: { n: 'Salatkopf', t: 'gemüse zutat grün' },
  food_ingredient_lettuce_chopped: { n: 'Salat geschnitten', t: 'gemüse zutat grün' },
  food_ingredient_lettuce_slice: { n: 'Salatblatt', t: 'gemüse zutat grün' },
  food_ingredient_onion: { n: 'Zwiebel', t: 'gemüse zutat' },
  food_ingredient_onion_chopped: { n: 'Zwiebel geschnitten', t: 'gemüse zutat' },
  food_ingredient_onion_rings: { n: 'Zwiebelringe', t: 'gemüse zutat' },
  food_ingredient_potato: { n: 'Kartoffel', t: 'gemüse zutat' },
  food_ingredient_potato_chopped: { n: 'Kartoffel geschnitten', t: 'gemüse zutat pommes' },
  food_ingredient_potato_mashed: { n: 'Kartoffelbrei', t: 'püree zutat' },
  food_ingredient_steak: { n: 'Steak', t: 'fleisch zutat' },
  food_ingredient_steak_pieces: { n: 'Steakstücke', t: 'fleisch zutat würfel' },
  food_ingredient_tomato: { n: 'Tomate', t: 'gemüse zutat rot' },
  food_ingredient_tomato_slice: { n: 'Tomatenscheibe', t: 'gemüse zutat rot' },
  food_ingredient_tomato_slices: { n: 'Tomatenscheiben', t: 'gemüse zutat rot' },
  food_ingredient_vegetableburger_cooked: { n: 'Gemüsebratling gebraten', t: 'vegetarisch zutat patty' },
  food_ingredient_vegetableburger_uncooked: { n: 'Gemüsebratling roh', t: 'vegetarisch zutat patty' },
  chair_stool: { n: 'Hocker rund', t: 'sitzen' },
  pan_006: { n: 'Pfanne C' },
  stew_bowl: { n: 'Eintopf in Schüssel', t: 'suppe essen' },
  stew_pot: { n: 'Eintopf im Topf', t: 'suppe essen' },
  pot_a_stew: { n: 'Topf A mit Eintopf' }, pot_b_stew: { n: 'Topf B mit Eintopf' },
  kitchencounter_sink_backsplash: { n: 'Küchentheke mit Spüle und Fliesenspiegel' },
  kitchencounter_innercorner_backsplash: { n: 'Küchentheke Innenecke mit Fliesenspiegel' },
  kitchencounter_outercorner_backsplash: { n: 'Küchentheke Außenecke mit Fliesenspiegel' },
  kitchencabinet: { n: 'Hängeschrank', t: 'küchenschrank oben wand' },
  kitchencabinet_corner: { n: 'Hängeschrank Ecke', t: 'küchenschrank oben wand' },
  kitchencabinet_corner_half: { n: 'Hängeschrank Ecke halb', t: 'küchenschrank oben wand' },
  kitchencabinet_half: { n: 'Hängeschrank halb', t: 'küchenschrank oben wand' },
  wall_orderwindow: { n: 'Wand mit Bestellfenster', t: 'ausgabe theke tresen' },
  wall_orderwindow_decorated: { n: 'Wand mit Bestellfenster verziert', t: 'ausgabe theke tresen' },
  menu: { n: 'Speisekarte', t: 'aufsteller' },
  towelrail: { n: 'Handtuchhalter', t: 'küche tuch' },
  crate_lid: { n: 'Kistendeckel' },
  shelf_papertowel_decorated: { n: 'Regal mit Küchenrolle verziert' },
});
OVERRIDES.kerker = sprich({
  barrel_small_stack: { n: 'Fässer-Stapel', t: 'fass mehrere' },
  bed_floor: { n: 'Bett flach', t: 'matratze schlafen boden' },
  bed_frame: { n: 'Bettgestell', t: 'schlafen' },
  bed_decorated: { n: 'Bett verziert', t: 'schlafen' },
  candle_triple: { n: 'Dreifach-Kerze', t: 'kerzen licht' },
  candle_thin_lit: { n: 'Kerze schmal brennend' },
  coin_stack_large: { n: 'Münzstapel groß' }, coin_stack_medium: { n: 'Münzstapel mittel' }, coin_stack_small: { n: 'Münzstapel klein' },
  chest_gold: { n: 'Goldtruhe', t: 'schatz truhe gold reich' },
  chest: { n: 'Holztruhe', t: 'schatz truhe kiste' },
  floor_tile_small_weeds_a: { n: 'Bodenplatte klein mit Unkraut A' },
  floor_tile_small_weeds_b: { n: 'Bodenplatte klein mit Unkraut B' },
  floor_foundation_allsides: { n: 'Fundament mit Wänden rundum' },
  floor_foundation_corner: { n: 'Fundament Ecke' },
  floor_foundation_diagonal_corner: { n: 'Fundament Ecke schräg' },
  floor_foundation_front: { n: 'Fundament mit Wand vorne' },
  floor_foundation_front_and_back: { n: 'Fundament mit Wand vorne und hinten' },
  floor_foundation_front_and_sides: { n: 'Fundament mit Wand vorne und seitlich' },
  plate_food_a: { n: 'Teller mit Braten', t: 'essen fleisch' }, plate_food_b: { n: 'Teller mit Beilage', t: 'essen' },
  plate_stack: { n: 'Tellerstapel' },
  keyring: { n: 'Schlüsselbund' }, keyring_hanging: { n: 'Schlüsselbund hängend' },
  key: { n: 'Schlüssel' },
  shelves: { n: 'Regalwand', t: 'regale bücherregal' },
  sword_shield: { n: 'Schwert und Schild', t: 'wanddeko waffen' },
  torch_mounted: { n: 'Fackel an der Wand', t: 'wandfackel licht' },
  rubble_half: { n: 'Schutthaufen halb', t: 'trümmer' },
  banner_shield_blue: { n: 'Blaues Wappenbanner' }, banner_shield_brown: { n: 'Braunes Wappenbanner' }, banner_shield_green: { n: 'Grünes Wappenbanner' },
  banner_shield_red: { n: 'Rotes Wappenbanner' }, banner_shield_white: { n: 'Weißes Wappenbanner' }, banner_shield_yellow: { n: 'Gelbes Wappenbanner' },
  wall_doorway: { n: 'Mauer mit Türöffnung' },
  wall_doorway_scaffold: { n: 'Mauer mit Türöffnung und Gerüst' },
  wall_doorway_sides: { n: 'Türöffnung mit Seitenwänden' },
  wall_doorway_tsplit: { n: 'Mauer-T-Stück mit Türöffnung' },
  wall_archedwindow_gated_scaffold: { n: 'Mauer mit Gitterfenster und Gerüst' },
  wall_archedwindow_gated: { n: 'Mauer mit Gitterfenster' },
  wall_archedwindow_open: { n: 'Mauer mit Bogenfenster offen' },
  wall_window_closed: { n: 'Mauer mit Fensterladen' },
  wall_window_closed_scaffold: { n: 'Mauer mit Fensterladen und Gerüst' },
  wall_window_open: { n: 'Mauer mit Fenster' },
  wall_window_open_scaffold: { n: 'Mauer mit Fenster und Gerüst' },
  wall_arched: { n: 'Mauer mit Bogen' },
  stairs: { n: 'Steintreppe' }, stairs_narrow: { n: 'Steintreppe schmal' }, stairs_wide: { n: 'Steintreppe breit' },
  stairs_wall_left: { n: 'Steintreppe mit Mauer links' }, stairs_wall_right: { n: 'Steintreppe mit Mauer rechts' }, stairs_walled: { n: 'Steintreppe mit Mauern' },
  floor_tile_small_corner: { n: 'Bodenplatte klein Ecke' },
  floor_tile_big_grate_open: { n: 'Bodenplatte groß mit offenem Gitter' }, floor_tile_grate_open: { n: 'Bodenplatte mit offenem Gitter' },
  floor_tile_extralarge_grates_open: { n: 'Bodenplatte riesig mit offenen Gittern' },
  floor_tile_extralarge_grates: { n: 'Bodenplatte riesig mit Gittern' },
  floor_tile_big_spikes: { n: 'Stachelfalle groß', t: 'falle stacheln spikes gefahr' },
  trunk_large_a: { n: 'Reisetruhe groß A' },
});
OVERRIDES.moebel = sprich({
  armchair: { n: 'Sessel', t: 'sitzen sofa' }, armchair_pillows: { n: 'Sessel mit Kissen', t: 'sitzen sofa' },
  book_set: { n: 'Bücher-Set', t: 'bücherstapel buch lesen' }, book_single: { n: 'Buch', t: 'lesen' },
  chair_stool: { n: 'Hocker', t: 'sitzen' }, chair_stool_wood: { n: 'Holzhocker', t: 'sitzen' },
  chair_a: { n: 'Polsterstuhl A' }, chair_b: { n: 'Polsterstuhl B' }, chair_c: { n: 'Küchenstuhl' },
  chair_a_wood: { n: 'Holzstuhl A' }, chair_b_wood: { n: 'Holzstuhl B' },
  lamp_table: { n: 'Tischlampe', t: 'licht leuchte' }, lamp_standing: { n: 'Stehlampe', t: 'licht leuchte' },
  rug_oval_a: { n: 'Teppich oval A' }, rug_oval_b: { n: 'Teppich oval B' },
  rug_rectangle_a: { n: 'Teppich rechteckig A' }, rug_rectangle_b: { n: 'Teppich rechteckig B' },
  rug_rectangle_stripes_a: { n: 'Teppich gestreift A' }, rug_rectangle_stripes_b: { n: 'Teppich gestreift B' },
  shelf_a_big: { n: 'Wandregal groß' }, shelf_a_small: { n: 'Wandregal klein' },
  shelf_b_large: { n: 'Regal groß' }, shelf_b_small: { n: 'Regal klein' },
  shelf_b_large_decorated: { n: 'Regal groß verziert' }, shelf_b_small_decorated: { n: 'Regal klein verziert' },
  pictureframe_standing_a: { n: 'Bilderrahmen zum Aufstellen A' }, pictureframe_standing_b: { n: 'Bilderrahmen zum Aufstellen B' },
  cactus_medium_a: { n: 'Kaktus mittel A' },
});
OVERRIDES.prototyp = sprich({
  floor: { n: 'Boden grau', t: 'platte' }, floor_dirt: { n: 'Erdboden', t: 'platte braun' }, floor_prototype: { n: 'Boden mit Raster', t: 'platte testmuster' },
  primitive_floor: { n: 'Bodenplatte einfach' }, primitive_floor_hole: { n: 'Bodenplatte mit Loch' },
  primitive_beam: { n: 'Balken einfach' }, primitive_cube: { n: 'Würfel einfach groß' }, primitive_cube_small: { n: 'Würfel einfach klein' },
  primitive_doorway: { n: 'Wand mit Türöffnung einfach' }, primitive_pillar: { n: 'Pfeiler einfach' },
  primitive_slope: { n: 'Rampe einfach' }, primitive_slope_half: { n: 'Rampe einfach halb' },
  primitive_slope_half_innercorner: { n: 'Rampe halb Innenecke' }, primitive_slope_half_outercorner: { n: 'Rampe halb Außenecke' },
  primitive_slope_innercorner: { n: 'Rampe Innenecke' }, primitive_slope_outercorner: { n: 'Rampe Außenecke' },
  primitive_stairs: { n: 'Treppe einfach' }, primitive_stairs_half: { n: 'Treppe einfach halb' },
  primitive_wall: { n: 'Wand einfach' }, primitive_wall_half: { n: 'Wand einfach halb' }, primitive_wall_short: { n: 'Wand einfach niedrig' },
  primitive_wall_opencorner: { n: 'Wand einfach mit offener Ecke' }, primitive_wall_slope: { n: 'Wand einfach schräg' }, primitive_window: { n: 'Wand mit Fenster einfach' },
  cube_prototype_large_a: { n: 'Rasterwürfel groß A' }, cube_prototype_large_b: { n: 'Rasterwürfel groß B' }, cube_prototype_small: { n: 'Rasterwürfel klein' },
  wall: { n: 'Wand mit Steinen' }, wall_half: { n: 'Wand mit Steinen halb' }, wall_decorated: { n: 'Wand mit Steinen verziert' },
  wall_window_closed: { n: 'Wand mit Fenster geschlossen' }, wall_window_open: { n: 'Wand mit Fenster offen' },
  wall_doorway: { n: 'Wand mit Türöffnung' },
  target_stand_a: { n: 'Zielscheibe auf Ständer A' }, target_stand_b: { n: 'Zielscheibe auf Ständer B' }, target_stand_a_decorated: { n: 'Zielscheibe auf Ständer verziert' },
  target_wall_large_a: { n: 'Zielwand groß A' }, target_wall_large_b: { n: 'Zielwand groß B' }, target_wall_small: { n: 'Zielwand klein' },
  target_pieces_a: { n: 'Zielscheiben-Teil A' }, target_pieces_b: { n: 'Zielscheiben-Teil B' }, target_pieces_c: { n: 'Zielscheiben-Teil C' },
  target_pieces_d: { n: 'Zielscheiben-Teil D' }, target_pieces_e: { n: 'Zielscheiben-Teil E' }, target_pieces_f: { n: 'Zielscheiben-Teil F' },
  dummy_base: { n: 'Übungspuppe', t: 'training puppe gegner' },
  coin_a: { n: 'Münze A' }, coin_b: { n: 'Münze B' }, coin_c: { n: 'Münze C' },
});
OVERRIDES.weltraum = sprich({
  drill_structure: { n: 'Bohranlage', t: 'bergbau mine' },
  lander_base: { n: 'Landefähre Startplatte' }, roofmodule_base: { n: 'Dachmodul leer' },
  roofmodule_solarpanels: { n: 'Dachmodul mit Solarpanels' },
  terrain_slope: { n: 'Gelände Rampe' }, terrain_slope_inner_corner: { n: 'Gelände Rampe Innenecke' }, terrain_slope_outer_corner: { n: 'Gelände Rampe Außenecke' },
  terrain_mining: { n: 'Gelände mit Abbaugrube', t: 'bergbau mine' },
  spacetruck_trailer: { n: 'Weltraum-Anhänger', t: 'laster fahrzeug' },
  lights: { n: 'Landelichter', t: 'lampen licht' },
  containers_a: { n: 'Behälter A' }, cargo_a: { n: 'Fracht-Kiste rot A' }, cargo_b: { n: 'Fracht-Kiste grau B' },
  cargo_a_packed: { n: 'Fracht-Kiste rot A verpackt' }, cargo_a_stacked: { n: 'Fracht-Kisten rot A gestapelt' },
  cargo_b_packed: { n: 'Fracht-Kiste grau B verpackt' }, cargo_b_stacked: { n: 'Fracht-Kisten grau B gestapelt' },
  rock_a: { n: 'Mondstein A' }, rock_b: { n: 'Mondstein B' }, rocks_a: { n: 'Mondsteine A' }, rocks_b: { n: 'Mondsteine B' },
  structure_low: { n: 'Basisbau niedrig' }, structure_tall: { n: 'Basisbau hoch' },
});
OVERRIDES.mittelalter = sprich({
  hex_grass_sloped_high: { n: 'Wiesenkachel Rampe hoch' }, hex_grass_sloped_low: { n: 'Wiesenkachel Rampe niedrig' },
  hex_road_a_sloped_high: { n: 'Straßenkachel A Rampe hoch' }, hex_road_a_sloped_low: { n: 'Straßenkachel A Rampe niedrig' },
  hex_grass_bottom: { n: 'Wiesenkachel flach', t: 'unterseite grundstück' },
  hex_river_a_curvy: { n: 'Flusskachel A kurvig' },
  building_destroyed: { n: 'Ruine', t: 'zerstört haus kaputt' },
  building_bridge_a: { n: 'Brücke A' }, building_bridge_b: { n: 'Brücke B' },
  building_tower_a_blue: { n: 'Blauer Wachturm' }, building_tower_a_green: { n: 'Grüner Wachturm' }, building_tower_a_red: { n: 'Roter Wachturm' }, building_tower_a_yellow: { n: 'Gelber Wachturm' },
  building_tower_b_blue: { n: 'Blauer Turm mit Plattform' }, building_tower_b_green: { n: 'Grüner Turm mit Plattform' }, building_tower_b_red: { n: 'Roter Turm mit Plattform' }, building_tower_b_yellow: { n: 'Gelber Turm mit Plattform' },
  building_home_a_blue: { n: 'Blaues Häuschen' }, building_home_a_green: { n: 'Grünes Häuschen' }, building_home_a_red: { n: 'Rotes Häuschen' }, building_home_a_yellow: { n: 'Gelbes Häuschen' },
  building_home_b_blue: { n: 'Blaues Haus' }, building_home_b_green: { n: 'Grünes Haus' }, building_home_b_red: { n: 'Rotes Haus' }, building_home_b_yellow: { n: 'Gelbes Haus' },
  wall_corner_a_gate: { n: 'Mauerecke mit Tor groß' },
  wall_corner_a_inside: { n: 'Mauerecke groß innen' }, wall_corner_a_outside: { n: 'Mauerecke groß außen' },
  wall_corner_b_inside: { n: 'Mauerecke klein innen' }, wall_corner_b_outside: { n: 'Mauerecke klein außen' },
  crate_a_big: { n: 'Kiste A groß' }, crate_a_small: { n: 'Kiste A klein' }, crate_b_big: { n: 'Kiste B groß' }, crate_b_small: { n: 'Kiste B klein' },
  crate_open: { n: 'Kiste offen mit Inhalt' }, crate_long_empty: { n: 'Lange Kiste leer' },
  crate_long_a: { n: 'Lange Kiste A' }, crate_long_b: { n: 'Lange Kiste B' }, crate_long_c: { n: 'Lange Kiste C' },
  bucket_arrows: { n: 'Eimer mit Pfeilen', t: 'pfeile bogen' }, bucket_water: { n: 'Eimer mit Wasser' },
  cloud_big: { n: 'Wolke groß' }, cloud_small: { n: 'Wolke klein' },
  tree_single_a: { n: 'Nadelbaum' }, tree_single_b: { n: 'Laubbaum', t: 'baum' },
  tree_single_a_cut: { n: 'Baumstumpf Nadelbaum' }, tree_single_b_cut: { n: 'Baumstumpf Laubbaum' },
  trees_a_cut: { n: 'Baumstümpfe A', t: 'gefällt' }, trees_b_cut: { n: 'Baumstümpfe B', t: 'gefällt' },
  trees_a_large: { n: 'Wald A groß', t: 'bäume' }, trees_a_medium: { n: 'Wald A mittel', t: 'bäume' }, trees_a_small: { n: 'Wald A klein', t: 'bäume' },
  trees_b_large: { n: 'Wald B groß', t: 'bäume' }, trees_b_medium: { n: 'Wald B mittel', t: 'bäume' }, trees_b_small: { n: 'Wald B klein', t: 'bäume' },
  projectile_catapult: { n: 'Katapult-Geschoss' },
  rock_single_a: { n: 'Felsen A klein' }, rock_single_b: { n: 'Felsen B klein' }, rock_single_c: { n: 'Felsen C klein' }, rock_single_d: { n: 'Felsen D klein' }, rock_single_e: { n: 'Felsen E klein' },
  hill_single_a: { n: 'Einzelhügel A' },
  resource_stone: { n: 'Steinstapel' }, resource_lumber: { n: 'Holzstapel' },
  pallet: { n: 'Holzpalette' }, sack: { n: 'Mehlsack', t: 'beutel' },
  fence_stone_straight: { n: 'Steinzaun' }, fence_wood_straight: { n: 'Holzzaun' },
  fence_stone_straight_gate: { n: 'Steinzaun mit Tor' }, fence_wood_straight_gate: { n: 'Holzzaun mit Tor' },
  wall_straight: { n: 'Stadtmauer gerade' }, wall_straight_gate: { n: 'Stadtmauer mit Tor' },
  building_stage_a: { n: 'Baustelle A' }, building_scaffolding: { n: 'Baugerüst' },
  mountain_a_grass_trees: { n: 'Berg A mit Gras und Bäumen' }, mountain_b_grass_trees: { n: 'Berg B mit Gras und Bäumen' }, mountain_c_grass_trees: { n: 'Berg C mit Gras und Bäumen' },
});
OVERRIDES.grusel = sprich({
  fence_pillar_broken: { n: 'Zaunpfeiler kaputt' }, fence_pillar: { n: 'Zaunpfeiler' },
  fence_seperate: { n: 'Zaunstück einzeln' }, fence_seperate_broken: { n: 'Zaunstück einzeln kaputt' },
  pumpkin_orange: { n: 'Kürbis orange' }, pumpkin_orange_small: { n: 'Kürbis orange klein' }, pumpkin_orange_jackolantern: { n: 'Kürbislaterne orange', t: 'halloween gesicht' },
  pumpkin_yellow: { n: 'Kürbis gelb' }, pumpkin_yellow_small: { n: 'Kürbis gelb klein' }, pumpkin_yellow_jackolantern: { n: 'Kürbislaterne gelb', t: 'halloween gesicht' },
  tree_pine_orange_large: { n: 'Herbst-Kiefer orange groß' }, tree_pine_orange_medium: { n: 'Herbst-Kiefer orange mittel' }, tree_pine_orange_small: { n: 'Herbst-Kiefer orange klein' },
  tree_pine_yellow_large: { n: 'Herbst-Kiefer gelb groß' }, tree_pine_yellow_medium: { n: 'Herbst-Kiefer gelb mittel' }, tree_pine_yellow_small: { n: 'Herbst-Kiefer gelb klein' },
  tree_dead_large: { n: 'Toter Baum groß' }, tree_dead_large_decorated: { n: 'Toter Baum groß mit Dekoration' },
  grave_a_destroyed: { n: 'Grab A zerstört' }, gravemarker_a: { n: 'Grabkreuz A' }, gravemarker_b: { n: 'Grabkreuz B' },
  floor_dirt_grave: { n: 'Erdboden mit Grab' }, arch_gate: { n: 'Torbogen mit Gittertor' },
  lantern_hanging: { n: 'Laterne hängend' }, lantern_standing: { n: 'Laterne stehend' },
  post_lantern: { n: 'Pfosten mit Laterne' }, post_skull: { n: 'Pfosten mit Totenkopf' },
  candle_triple: { n: 'Dreifach-Kerze' }, skull_candle: { n: 'Totenkopf mit Kerze' },
});
OVERRIDES.stadt = Object.assign(OVERRIDES.stadt, {
  building_a: { n: 'Stadthaus A', t: 'haus gebäude niedrig' }, building_b: { n: 'Stadthaus B', t: 'haus gebäude niedrig' },
  building_c: { n: 'Hochhaus A', t: 'haus gebäude hoch' }, building_d: { n: 'Hochhaus B', t: 'haus gebäude hoch' },
  building_e: { n: 'Stadthaus C', t: 'haus gebäude mittel' }, building_f: { n: 'Stadthaus D', t: 'haus gebäude mittel' },
  building_g: { n: 'Hochhaus C', t: 'haus gebäude hoch' }, building_h: { n: 'Hochhaus D', t: 'haus gebäude hoch' },
  building_a_withoutbase: { n: 'Stadthaus A ohne Sockel' }, building_b_withoutbase: { n: 'Stadthaus B ohne Sockel' },
  building_c_withoutbase: { n: 'Hochhaus A ohne Sockel' }, building_d_withoutbase: { n: 'Hochhaus B ohne Sockel' },
  building_e_withoutbase: { n: 'Stadthaus C ohne Sockel' }, building_f_withoutbase: { n: 'Stadthaus D ohne Sockel' },
  building_g_withoutbase: { n: 'Hochhaus C ohne Sockel' }, building_h_withoutbase: { n: 'Hochhaus D ohne Sockel' },
  road_corner: { n: 'Straßenkurve eckig', t: 'straße ecke kurve' },
  road_junction: { n: 'Straßenkreuzung', t: 'straße kreuzung vier' },
});
OVERRIDES.rennen['track-tents'] = { n: 'Zeltlager-Kachel B', t: 'zelte camping' };
OVERRIDES.rennen['decoration-tents'] = { n: 'Zeltlager-Kachel A', t: 'zelte camping' };
OVERRIDES.blaster.blaster = { n: 'Blaster', t: 'waffe laserpistole pistole schießen' };

export const PACK_TAGS = {
  figuren: 'figur held abenteurer rpg fantasy mittelalter kämpfer',
  skelette: 'skelett gruselig gegner monster untot fantasy',
  stadt: 'stadt city straße häuser modern',
  kerker: 'kerker verlies dungeon burg mittelalter fantasy',
  moebel: 'möbel wohnung haus zimmer einrichtung',
  grusel: 'grusel halloween friedhof gespenst unheimlich',
  mittelalter: 'mittelalter sechseck hex karte strategie dorf',
  prototyp: 'baukasten prototyp testwelt klötze grau',
  restaurant: 'restaurant küche kochen essen gaststätte',
  weltraum: 'weltraum raumstation mond mars sciencefiction',
  plattform: 'hüpfen jump-and-run plattformer spiel',
  stadt2: 'stadt spielzeug straße häuser',
  blaster: 'blaster shooter arena schießen',
  rennen: 'rennen rennstrecke auto fahren racing',
};

// ---------- Kategorien ----------
const R = (re, k) => [re, k];
const KAT = {
  figuren: [R(/^(knight|barbarian|mage|rogue)/, 'figuren'), R(/^(mug|spellbook)/, 'gegenstaende'), R(/./, 'waffen')],
  skelette: [R(/^skeleton_(mage|minion|rogue|warrior)$/, 'figuren'), R(/./, 'waffen')],
  stadt: [R(/^car_/, 'fahrzeuge'), R(/^(road_|base$)/, 'strasse'), R(/^(building_|watertower)/, 'gebaeude'), R(/^bush/, 'natur'), R(/./, 'stadt')],
  kerker: [R(/^(sword_shield)/, 'waffen'), R(/^(table|chair|stool|bed)/, 'moebel'), R(/^(plate_food)/, 'essen'), R(/^trunk/, 'gegenstaende'),
    R(/^(banner|wall|floor|pillar|column|barrier|stairs|rubble)/, 'burg'), R(/./, 'gegenstaende')],
  moebel: [R(/^cactus/, 'natur'), R(/^(book|pictureframe)/, 'gegenstaende'), R(/./, 'moebel')],
  grusel: [R(/^tree/, 'natur'), R(/./, 'grusel')],
  mittelalter: [R(/^hex_/, 'natur'), R(/^(building_(castle|tower)|wall_|fence_)/, 'burg'), R(/^(building_|tent)/, 'gebaeude'),
    R(/^(tree|trees|hill|hills|mountain|rock|waterlily|waterplant|cloud)/, 'natur'), R(/./, 'gegenstaende')],
  prototyp: [R(/^(primitive_|cube_)/, 'formen'), R(/^(wall|door|floor|pillar)/, 'gebaeude'), R(/^table/, 'moebel'), R(/./, 'gegenstaende')],
  restaurant: [R(/^(food_|stew_|ketchup|mustard|crate_(buns|carrots|cheese|ham|lettuce|onions|potatoes|steak|tomatoes))/, 'essen'),
    R(/^(wall|door|floor|pillar)/, 'gebaeude'), R(/^(kitchen|fridge|oven|stove|table|chair|extractor|shelf|dishrack|towelrail|papertowel)/, 'moebel'), R(/./, 'gegenstaende')],
  weltraum: [R(/^spacetruck/, 'fahrzeuge'), R(/^rock/, 'natur'), R(/./, 'weltraum')],
  plattform: [R(/^character/, 'figuren'), R(/^grass/, 'natur'), R(/./, 'plattformen')],
  stadt2: [R(/^grass/, 'natur'), R(/^building/, 'gebaeude'), R(/^pavement-fountain/, 'stadt'), R(/./, 'strasse')],
  blaster: [R(/^blaster/, 'waffen'), R(/^enemy/, 'figuren'), R(/./, 'plattformen')],
  rennen: [R(/^track/, 'strasse'), R(/^decoration/, 'natur'), R(/^vehicle/, 'fahrzeuge'), R(/./, 'natur')],
};
export function kategorie(packId, base) {
  for (const [re, k] of KAT[packId]) if (re.test(base)) return k;
  return 'gegenstaende';
}
const FOLD = (s) => s.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');

// Hauptfunktion für den Katalog
export function eintrag(packId, base) {
  const r = benenne(packId, base, PACK_TAGS[packId] || '');
  let n = r.n;
  if (packId === 'restaurant' || packId === 'prototyp') n = n.replace(/Mauer/g, 'Wand');
  const tags = new Set();
  for (const t of r.t) { tags.add(t.toLowerCase()); tags.add(FOLD(t.toLowerCase())); }
  tags.add(FOLD(n.toLowerCase()));
  const farben = [];
  return { n, t: [...tags].filter(Boolean).join(' '), k: r.k || kategorie(packId, base), unknown: r.unknown };
}
