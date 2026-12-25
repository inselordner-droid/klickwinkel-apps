/* Alle Blöcke an einer Stelle: daraus entstehen Blockly-Blöcke, Werkzeugkasten und die Schnell-Einstellungen im Bau-Modus.
   s: hat = Kopfblock, st = Befehl, end = letzter Befehl, c = Klammer, num/bool/txt = Wert */
import { MUSIK_NAMEN } from './musik.js';
const N = (n, v, l) => ({ k: 'num', n, v, l }), T = (n, v, l) => ({ k: 'txt', n, v, l }), B = n => ({ k: 'bool', n }), S = n => ({ k: 'st', n });
const F = (n, v, min, max, l, p = 0) => ({ k: 'fnum', n, v, min, max, l, p }), D = (n, o, l) => ({ k: 'dd', n, o, l }), O = (n, v, l, w = '') => ({ k: 'obj', n, v, l, w }), V = (n, l) => ({ k: 'var', n, l }), X = (n, v, l) => ({ k: 'ftxt', n, v, l }), C = n => ({ k: 'col', n, l: 'Farbe' }), W = n => ({ k: 'weg', n, l: 'Weg' });
/* Musikstücke: dieselbe Liste wie unter „Welt“ (musik.js) */
const MUSIKWAHL = [['aus', ''], ...Object.entries(MUSIK_NAMEN).map(([k, n]) => [n, k])];
export const CATS = [
  ['ev', 'Ereignisse', '#E9A62C'], ['sp', 'Spielart', '#E2654F'], ['mo', 'Bewegung', '#4C8FE0'], ['ph', 'Physik', '#3F6FD1'], ['lo', 'Aussehen', '#9B6FD0'], ['so', 'Klang', '#CF63CF'],
  ['co', 'Steuerung', '#E98A2C'], ['ga', 'Spiel', '#2DA68D'], ['se', 'Fühlen', '#3FA9C9'], ['op', 'Rechnen', '#5FB14B'], ['va', 'Variablen', '#E5762E'],
  ['wa', 'Waffen & Tragen', '#8A6A4F']];
/* Waffenarten: Schlüssel wie in waffen-griff.js (ARTEN) */
const WART = [['automatisch (passt zum Modell)', 'auto'], ['Pistole / Blaster', 'pistole'], ['Schnellfeuer', 'schnell'], ['Schrot (viele Kugeln)', 'schrot'], ['Laser (geht durch alles)', 'laser'], ['Rakete', 'rakete'], ['Granate', 'granate'], ['Zauber (findet sein Ziel)', 'zauber'], ['Feuer (brennt weiter)', 'feuer'], ['Eis (friert ein)', 'eis'], ['Wasser (schiebt weg)', 'wasser'], ['Bogen (halten = stärker)', 'bogen'], ['Armbrust', 'armbrust'], ['Schwert (Schwung)', 'schwert'], ['Dolch (schnell)', 'dolch'], ['Axt (langsam, stark)', 'axt'], ['Hammer (Druckwelle)', 'hammer'], ['Speer stechen', 'speer'], ['Speer werfen', 'speerwurf'], ['Wurfstern (kommt zurück)', 'stern'], ['einfach werfen', 'wurf']];
const BRUCH = [['falle ich auseinander', 'teile'], ['explodiere ich', 'ex'], ['zersplittere ich', 'weg'], ['verbrenne ich', 'brenn'], ['falle ich nur um', 'nur']];
const AXIS = [['nach vorne', 'f'], ['nach hinten', 'b'], ['nach links', 'l'], ['nach rechts', 'r'], ['nach oben', 'u'], ['nach unten', 'd']];
export const KEYS = [['Leertaste', ' '], ['Pfeil hoch', 'ArrowUp'], ['Pfeil runter', 'ArrowDown'], ['Pfeil links', 'ArrowLeft'], ['Pfeil rechts', 'ArrowRight'], ['Aktion (E)', 'e'], ['F', 'f'], ['Q', 'q'], ['R', 'r'], ['1', '1'], ['2', '2'], ['3', '3']];
export const SOUNDS = [['Münze', 'coin'], ['Sprung', 'jump'], ['Treffer', 'hit'], ['Explosion', 'boom'], ['Kraft', 'power'], ['Jubel', 'cheer'], ['Tür', 'door'], ['Schuss', 'shoot'], ['Zerbrechen', 'break'], ['Platsch', 'splash'], ['Teleport', 'warp'], ['Klick', 'click'], ['Fehler', 'lose'], ['Gong', 'gong']];
const ANIM = [['stehen', 'idle'], ['gehen', 'walk'], ['rennen', 'run'], ['springen', 'jump'], ['angreifen', 'attack'], ['schießen', 'shoot'], ['getroffen', 'hit'], ['umfallen', 'die'], ['schwimmen', 'swim'], ['tauchen', 'dive'], ['fliegen', 'fly'], ['fressen', 'eat'], ['jubeln', 'cheer'], ['sitzen', 'sit'], ['benutzen', 'interact']];
export const DEFS = [
  /* Ereignisse */
  { t: 'e_start', c: 'ev', s: 'hat', m: ['▶ Wenn das Spiel startet'] },
  { t: 'e_touch', c: 'ev', s: 'hat', m: ['Wenn %1 mich berührt'], a: [O('O', '@player', 'Wer', 'any')] },
  { t: 'e_click', c: 'ev', s: 'hat', m: ['Wenn ich angetippt werde'] },
  { t: 'e_key', c: 'ev', s: 'hat', m: ['Wenn Taste %1 gedrückt wird'], a: [D('K', KEYS, 'Taste')] },
  { t: 'e_near', c: 'ev', s: 'hat', m: ['Wenn %1 näher als %2 m kommt'], a: [O('O', '@player', 'Wer'), F('D', 4, .5, 100, 'Abstand', .5)] },
  { t: 'e_hit', c: 'ev', s: 'hat', m: ['Wenn ich getroffen werde'] },
  { t: 'e_dead', c: 'ev', s: 'hat', m: ['Wenn ich besiegt werde'] },
  { t: 'e_every', c: 'ev', s: 'hat', m: ['Alle %1 Sekunden'], a: [F('S', 3, .1, 600, 'Sekunden', .1)] },
  { t: 'e_msg', c: 'ev', s: 'hat', m: ['Wenn ich Nachricht %1 höre'], a: [X('M', 'los', 'Nachricht')] },
  { t: 'e_clone', c: 'ev', s: 'hat', m: ['Wenn ich als Kopie entstehe'] },
  { t: 'co_msg', c: 'ev', s: 'st', m: ['sende Nachricht %1 an alle'], a: [X('M', 'los', 'Nachricht')] },
  /* Spielart: fertige Steuerungen */
  { t: 'p_jump', c: 'sp', s: 'st', m: ['🏃 Ich bin die Jump’n’Run-Figur', 'Tempo %1 Sprungkraft %2', 'Sprünge %3 Angriff %4'], a: [F('V', 6, 1, 30, 'Tempo', .5), F('J', 9, 1, 40, 'Sprungkraft', .5), F('N', 2, 1, 5, 'Sprünge in der Luft', 1), D('A', [['keiner', '0'], ['Nahkampf', 'm'], ['Schuss', 's']], 'Angriff')], tip: 'Kamera von hinten, Laufen und Springen. Auf Gegner springen besiegt sie.' },
  { t: 'p_fps', c: 'sp', s: 'st', m: ['🎯 Ich-Ansicht wie im Ego-Shooter', 'Tempo %1 Sprungkraft %2', 'Schaden %3 Schüsse pro Sekunde %4', 'Magazin %5 Waffe %6'], a: [F('V', 6, 1, 30, 'Tempo', .5), F('J', 7, 0, 40, 'Sprungkraft', .5), F('D', 1, 0, 100, 'Schaden', 1), F('R', 4, .5, 20, 'Schüsse pro Sekunde', .5), F('M', 12, 0, 999, 'Magazin (0 = endlos)', 1), D('W', [['Blaster', 'blaster'], ['Schnellfeuer', 'repeater'], ['keine', '']], 'Waffe')] },
  { t: 'p_car', c: 'sp', s: 'st', m: ['🏎 Ich bin das Rennauto', 'Höchsttempo %1 Beschleunigung %2', 'Lenkung %3 Gas %4'], a: [F('V', 24, 2, 80, 'Höchsttempo', 1), F('A', 14, 1, 60, 'Beschleunigung', 1), F('L', 2.4, .5, 6, 'Lenkung', .1), D('G', [['selbst geben', 'm'], ['automatisch', 'a']], 'Gas')] },
  { t: 'p_plane', c: 'sp', s: 'st', m: ['✈️ Ich bin das Flugzeug', 'Tempo %1 Wendigkeit %2', 'Waffe %3 Schaden %4', 'Hoch/runter %5'], a: [F('V', 20, 4, 80, 'Tempo', 1), F('L', 1.6, .3, 5, 'Wendigkeit', .1), D('S', [['keine', '0'], ['Kanone', 'k'], ['Raketen', 'r']], 'Waffe'), F('D', 1, 0, 100, 'Schaden', 1), D('I', [['wie beim Laufen', 'n'], ['wie ein Pilot (umgekehrt)', 'i']], 'Steuerung')], tip: 'Fliegt immer vorwärts. Links/rechts lenkt in die Kurve, hoch/runter steigt und sinkt. Auf dem Boden rollt es an und hebt ab.' },
  { t: 'p_heli', c: 'sp', s: 'st', m: ['🚁 Ich bin der Hubschrauber', 'Tempo %1 Steigen %2', 'Waffe %3 Schaden %4'], a: [F('V', 10, 1, 50, 'Tempo', .5), F('U', 6, 1, 30, 'Steigen', .5), D('S', [['keine', '0'], ['Kanone', 'k'], ['Raketen', 'r']], 'Waffe'), F('D', 1, 0, 100, 'Schaden', 1)], tip: 'Schwebt auf der Stelle. Steuerkreuz fliegt, Leertaste steigt, Umschalt oder C sinkt.' },
  { t: 'p_strat', c: 'sp', s: 'st', m: ['🏰 Strategie-Ansicht von oben', 'Höhe %1 Startgold %2'], a: [F('H', 24, 8, 80, 'Kamerahöhe', 1), F('G', 100, 0, 99999, 'Startgold', 10)], tip: 'Kamera verschieben und zoomen, Bauplätze antippen, Einheiten auswählen und losschicken.' },
  { t: 'b_enemy', c: 'sp', s: 'end', m: ['👾 Ich bin ein Gegner: %1', 'Tempo %2 sieht %3 m weit', 'Leben %4 Schaden %5'], a: [D('A', [['läuft hin und her', 'p'], ['jagt den Spieler', 'j'], ['schießt auf den Spieler', 's'], ['fliegt und schießt', 'f']], 'Verhalten'), F('V', 2.5, 0, 30, 'Tempo', .5), F('S', 12, 1, 100, 'Sichtweite', 1), F('H', 1, 1, 9999, 'Leben', 1), F('D', 1, 0, 99, 'Schaden', 1)] },
  { t: 'b_tier', c: 'sp', s: 'end', m: ['🐾 Ich bewege mich frei: %1', 'Umkreis %2 Tempo %3', 'Höhe oder Tiefe %4'], a: [D('A', [['wie es zu mir passt', 'a'], ['laufe', 'l'], ['schwimme', 's'], ['fliege', 'f'], ['renne weg vor der Spielfigur', 'x'], ['folge der Spielfigur', 'g'], ['bleibe ruhig stehen', 'b'], ['sitze und fliege weg, wenn jemand kommt', 'w']], 'Bewegung'), F('R', 0, 0, 60, 'Umkreis in m (0 = passend)', 1), F('V', 0, 0, 30, 'Tempo (0 = passend)', .5), F('H', 0, 0, 60, 'Höhe über dem Boden oder Tiefe unter Wasser (0 = passend)', .5)], tip: 'Für alle Tiere. Sie weichen Hindernissen aus: Landtiere bleiben am Boden, Fische unter Wasser, Vögel in der Luft. Bei 0 sucht das Tier selbst aus.' },
  { t: 'b_jagd', c: 'sp', s: 'end', m: ['🦈 Ich jage %1: %2', 'Tempo %3 sehe %4 m weit', 'Leben %5 Schaden %6'], a: [O('O', '@player', 'Wen'), D('A', [['schwimme oder fliege hinterher', 'j'], ['bleibe hier und schlage zu', 's']], 'Jagd'), F('V', 5, 0, 30, 'Tempo', .5), F('S', 18, 1, 100, 'Sichtweite', 1), F('H', 3, 1, 9999, 'Leben', 1), F('D', 1, 0, 99, 'Schaden', 1)], tip: 'Haie jagen nur, wer im Wasser oder im Boot ist. Am Strand bist du sicher. „Schlage zu“ passt zur Riesenkrake: Sie schlägt mit einzelnen Armen.' },
  { t: 'b_racer', c: 'sp', s: 'end', m: ['🏁 Ich fahre selbst auf Weg %1', 'Tempo %2'], a: [W('W'), F('V', 17, 1, 80, 'Tempo', .5)] },
  { t: 'b_tower', c: 'sp', s: 'end', m: ['🗼 Ich bin ein Turm', 'Reichweite %1 Schaden %2', 'Schüsse pro Sekunde %3 Art %4', 'Ziel %5'], a: [F('R', 10, 1, 60, 'Reichweite', 1), F('D', 1, 0, 999, 'Schaden', 1), F('T', 1, .1, 20, 'Schüsse pro Sekunde', .1), D('A', [['Pfeil', 'p'], ['Kanonenkugel', 'k'], ['Zauber (bremst)', 'z']], 'Art'), D('Z', [['vorderster', 'f'], ['stärkster', 's'], ['nächster', 'n']], 'Ziel')], tip: 'Kanonenkugeln treffen keine fliegenden Gegner. Gebaute Türme antippen: verbessern, Ziel wählen, verkaufen.' },
  { t: 'b_unit', c: 'sp', s: 'end', m: ['🛡 Ich bin eine Einheit zum Befehlen', 'Tempo %1 Schaden %2 Leben %3'], a: [F('V', 4, .5, 20, 'Tempo', .5), F('D', 1, 0, 99, 'Schaden', 1), F('H', 5, 1, 999, 'Leben', 1)] },
  { t: 'b_site', c: 'sp', s: 'st', m: ['🔨 Bauplatz: %1 für %2 Gold', 'oder %3 für %4 Gold', 'oder %5 für %6 Gold'], a: [O('O1', '', 'Bauwerk 1', 'none'), F('G1', 50, 0, 99999, 'Preis 1', 5), O('O2', '', 'Bauwerk 2', 'none'), F('G2', 80, 0, 99999, 'Preis 2', 5), O('O3', '', 'Bauwerk 3', 'none'), F('G3', 120, 0, 99999, 'Preis 3', 5)], tip: 'Die Bauwerke sind Vorlagen-Objekte irgendwo in der Welt. Am besten dort „als Vorlage verstecken“.' },
  { t: 'b_wave', c: 'sp', s: 'st', m: ['🌊 Welle: %1 × %2 auf Weg %3', 'alle %4 Sekunden, Tempo %5', 'Flughöhe %6'], a: [F('N', 5, 1, 200, 'Anzahl', 1), O('O', '', 'Gegner', 'none'), W('W'), F('T', 1.5, .1, 60, 'Abstand in Sekunden', .1), F('V', 2, .2, 30, 'Tempo', .1), F('H', 0, 0, 40, 'Flughöhe (0 = läuft)', .5)] },
  { t: 'b_next', c: 'sp', s: 'st', m: ['⏭ warte auf die nächste Welle', 'höchstens %1 Sekunden'], a: [F('S', 15, 1, 600, 'Wartezeit', 1)], tip: 'Zeigt den Knopf „Nächste Welle“ mit Countdown und zählt die Wellen. Wer früher startet, bekommt die übrige Zeit als Gold.' },
  { t: 'p_ship', c: 'sp', s: 'st', m: ['⛵ Ich bin das Schiff', 'Tempo %1 Lenkung %2', 'Kanonen %3 Schaden %4'], a: [F('V', 9, 1, 40, 'Tempo', .5), F('L', .8, .1, 4, 'Lenkung', .1), D('S', [['keine', '0'], ['ja', 'k']], 'Kanonen'), F('D', 2, 0, 100, 'Schaden', 1)], tip: 'Fährt auf dem Wasser, schaukelt und legt sich in die Kurve. An Land und an Felsen bleibt es hängen. Schalte unter „Welt“ das Wasser ein.' },
  { t: 'p_space', c: 'sp', s: 'st', m: ['🚀 Ich bin das Raumschiff', 'Tempo %1 Wendigkeit %2', 'Waffe %3 Schaden %4'], a: [F('V', 18, 2, 80, 'Tempo', 1), F('L', 1.7, .3, 5, 'Wendigkeit', .1), D('S', [['keine', '0'], ['Laser', 'k'], ['Raketen', 'r']], 'Waffe'), F('D', 1, 0, 100, 'Schaden', 1)], tip: 'Schwebt, wenn du loslässt. Vor und zurück gibt Schub, Leertaste steigt, C sinkt, Umschalt ist der Turbo.' },
  { t: 'p_tier', c: 'sp', s: 'st', m: ['🐾 Ich bin das Tier: %1', 'Tempo %2', 'Angriff %3 Schaden %4'], a: [D('A', [['wie es zu mir passt', 'a'], ['laufe', 'l'], ['schwimme und tauche', 's'], ['fliege', 'f']], 'Bewegung'), F('V', 7, 1, 40, 'Tempo', .5), D('S', [['keiner', '0'], ['zubeißen', 'm'], ['Feuer spucken', 's']], 'Angriff'), F('D', 1, 0, 100, 'Schaden', 1)], tip: 'Du steuerst das Tier. Leertaste: springen, auftauchen oder steigen. C: abtauchen oder landen. Umschalt: schnell.' },
  { t: 'b_ein', c: 'sp', s: 'st', m: ['🚪 Man kann in mich einsteigen', '%1 Die Figur %2'], a: [D('A', [['beim Berühren', 'b'], ['mit Taste X', 'x']], 'Einsteigen'), D('F', [['automatisch', 'a'], ['steht drauf', 'o'], ['sitzt drauf', 's'], ['ist nicht zu sehen', 'u']], 'Die Figur')], tip: 'Kommt zu einem Spielfigur-Block wie „Ich bin das Schiff“. Erst wenn deine Figur einsteigt, steuerst du dieses Objekt. Mit X oder dem Knopf steigst du wieder aus.' },
  { t: 'b_weg', c: 'mo', s: 'st', m: ['🛤 bewege mich auf %1', '%2 Tempo %3'], a: [W('W'), D('L', [['im Kreis', 'r'], ['hin und zurück', 'h'], ['einmal', 'o']], 'Ablauf'), F('V', 3, .1, 60, 'Tempo', .5)], tip: 'Die Höhe geht von allein: Schiffe bleiben auf dem Wasser, Flieger in der Luft, alles andere am Boden. Den Weg zeichnest du mit „Auf einem Weg bewegen“ in der Auswahl.' },
  { t: 'b_path', c: 'sp', s: 'st', m: ['gehe den Weg %1 entlang, Tempo %2', '%3 Höhe %4 Kurven %5'], a: [W('W'), F('V', 3, .1, 60, 'Tempo', .5), D('L', [['einmal', 'o'], ['im Kreis', 'r'], ['hin und zurück', 'h']], 'Ablauf'), D('H', [['am Boden', 'b'], ['wie die Wegpunkte', 'h']], 'Höhe'), D('R', [['eckig', 'e'], ['weich', 'w']], 'Kurven')], tip: 'Wegpunkte setzt du mit dem Objekt „Wegpunkt“ (System). Mit „Anheben“ bekommt ein Wegpunkt Höhe.' },
  /* Bewegung */
  { t: 'm_move', c: 'mo', s: 'st', m: ['bewege mich %1 m %2 in %3 s'], a: [N('M', 2, 'Meter'), D('D', AXIS, 'Richtung'), N('S', 1, 'Sekunden')] },
  { t: 'm_turn', c: 'mo', s: 'st', m: ['drehe mich um %1 ° nach %2 in %3 s'], a: [N('G', 90, 'Grad'), D('D', [['links', 'l'], ['rechts', 'r']], 'Richtung'), N('S', .5, 'Sekunden')] },
  { t: 'm_chase', c: 'mo', s: 'st', m: ['laufe einen Schritt zu %1 Tempo %2'], a: [O('O', '@player', 'Ziel'), N('V', 3, 'Tempo')], tip: 'In „wiederhole für immer“ stecken.' },
  { t: 'm_face', c: 'mo', s: 'st', m: ['schaue zu %1'], a: [O('O', '@player', 'Ziel')] },
  { t: 'm_goto', c: 'mo', s: 'st', m: ['springe zu %1'], a: [O('O', '@player', 'Ziel')] },
  { t: 'm_send', c: 'mo', s: 'st', m: ['setze %1 zu %2'], a: [O('A', '@player', 'Wer'), O('O', '@me', 'Ziel')] },
  { t: 'm_pos', c: 'mo', s: 'st', m: ['gleite in %1 s zu x %2 Höhe %3 z %4'], a: [N('S', 1, 'Sekunden'), N('X', 0, 'x'), N('Y', 0, 'Höhe'), N('Z', 0, 'z')] },
  { t: 'm_jump', c: 'mo', s: 'st', m: ['springe mit Kraft %1'], a: [N('J', 7, 'Kraft')] },
  { t: 'm_boost', c: 'mo', s: 'st', m: ['schleudere %1 %2 mit Kraft %3'], a: [O('O', '@player', 'Wen'), D('D', [['nach oben', 'u'], ['in meine Richtung', 'f'], ['in Fahrtrichtung', 'v'], ['von mir weg', 'a']], 'Richtung'), N('J', 14, 'Kraft')] },
  { t: 'm_spin', c: 'mo', s: 'st', m: ['drehe mich dauernd mit %1 ° pro Sekunde'], a: [N('G', 90, 'Grad pro Sekunde')] },
  { t: 'm_bob', c: 'mo', s: 'st', m: ['schwebe dauernd %1 m auf und ab'], a: [N('M', .25, 'Meter')] },
  { t: 'm_fly', c: 'mo', s: 'st', m: ['fliege dauernd vorwärts mit Tempo %1'], a: [N('V', 8, 'Tempo')], tip: 'Fliegt in die Richtung, in die meine Nase zeigt, auch schräg nach oben oder unten. Tempo 0 hält an.' },
  { t: 'm_tilt', c: 'mo', s: 'st', m: ['neige mich %1 um %2 ° in %3 s'], a: [D('D', [['Nase hoch', 'u'], ['Nase runter', 'd'], ['nach links', 'l'], ['nach rechts', 'r'], ['wieder gerade', '0']], 'Richtung'), N('G', 20, 'Grad'), N('S', .5, 'Sekunden')] },
  { t: 'm_solid', c: 'mo', s: 'st', m: ['mache mich %1'], a: [D('A', [['fest', 'fest'], ['durchlässig', 'durch'], ['umwerfbar', 'dyn']], 'Art')] },
  { t: 'm_phys', c: 'ph', s: 'st', m: ['Physik: %1 aus %2'], a: [D('A', [['rolle wie ein Ball', 'ball'], ['kippe und rutsche', 'box']], 'Form'), D('M', [['Holz', 'holz'], ['Gummi (springt)', 'gummi'], ['Eis (rutscht)', 'eis'], ['Stein (schwer)', 'stein'], ['Metall (sehr schwer)', 'metall'], ['Ballon (steigt)', 'ballon']], 'Material')], tip: 'Macht das Objekt umwerfbar. Holz und Gummi schwimmen im Wasser, Stein und Metall gehen unter.' },
  { t: 'm_joint', c: 'ph', s: 'st', m: ['Gelenk: %1 Schwung %2'], a: [D('A', [['Wippe', 'w'], ['Pendel (hängt oben)', 'p'], ['Drehkreuz mit Motor', 'r']], 'Gelenk'), F('S', 60, -720, 720, 'Schwung', 5)] },
  { t: 'm_zone', c: 'ph', s: 'st', m: ['Zone: %1 Stärke %2'], a: [D('A', [['Förderband', 'b'], ['Wind nach oben', 'u'], ['Wind nach vorne', 'f'], ['Mond-Schwerkraft', 'm'], ['schwerelos', 'z']], 'Zone'), F('S', 4, 0, 40, 'Stärke', .5)], tip: 'Förderband und Wind schieben in meine Richtung. Die Zone ist so groß wie ich.' },
  { t: 'm_zip', c: 'ph', s: 'st', m: ['Seilrutsche %1', 'Weg %2 Tempo %3'], a: [O('O', '@player', 'Wer'), W('W'), F('V', 10, 1, 60, 'Tempo', .5)], tip: 'Das Seil hängt an den Wegpunkten. Mit Springen kann man früher loslassen.' },
  /* Aussehen */
  { t: 'l_say', c: 'lo', s: 'st', m: ['sage %1 für %2 s'], a: [T('T', 'Hallo!', 'Text'), N('S', 2, 'Sekunden')] },
  { t: 'l_ask', c: 'lo', s: 'st', m: ['frage %1', '1: %2', '2: %3', '3: %4'], a: [T('T', 'Alles klar?', 'Frage'), T('A', 'ja', 'Antwort 1'), T('B', 'nein', 'Antwort 2'), T('C', '', 'Antwort 3')], tip: 'Das Spiel wartet, bis eine Antwort angetippt ist. Die Nummer steht dann in „Antwort“ (Fühlen).' },
  { t: 'l_code', c: 'lo', s: 'c', m: ['🔢 Zahlenschloss: Code %1', 'wenn richtig %2'], a: [X('C', '1234', 'Code'), S('DO')] },
  { t: 'l_title', c: 'lo', s: 'st', m: ['zeige groß %1 für %2 s'], a: [T('T', 'Los geht’s!', 'Text'), N('S', 2, 'Sekunden')] },
  { t: 'l_show', c: 'lo', s: 'st', m: ['%1'], a: [D('A', [['verstecke mich', '0'], ['zeige mich', '1']], 'Sichtbar')] },
  { t: 'l_col', c: 'lo', s: 'st', m: ['färbe mich %1'], a: [C('C')] },
  { t: 'l_size', c: 'lo', s: 'st', m: ['setze meine Größe auf %1 %% in %2 s'], a: [N('P', 150, 'Prozent'), N('S', .3, 'Sekunden')] },
  { t: 'l_anim', c: 'lo', s: 'st', m: ['spiele Bewegung %1'], a: [D('A', ANIM, 'Bewegung')] },
  { t: 'l_rotor', c: 'lo', s: 'st', m: ['drehe Propeller und Rotoren mit %1 Umdrehungen pro Sekunde'], a: [N('U', 6, 'Umdrehungen pro Sekunde')], tip: 'Für Flugzeug, Hubschrauber und Modelle mit Teilen namens „rotor“ oder „prop“.' },
  { t: 'l_fx', c: 'lo', s: 'st', m: ['Effekt %1'], a: [D('A', [['Funkeln', 'spark'], ['Explosion', 'boom'], ['Rauch', 'smoke'], ['Konfetti', 'konfetti']], 'Effekt')] },
  { t: 'l_lava', c: 'lo', s: 'st', m: ['🌋 %1 breitet sich hier aus', 'Umkreis %2 m in %3 s'], a: [D('A', [['Lava', '7'], ['Eis', '11'], ['Schnee', '4'], ['Wiese', '0'], ['Blumenwiese', '12'], ['Sumpf', '36'], ['verfluchter Boden', '37'], ['Abkühlen: Lava wird Stein', 'kalt'], ['alter Boden kommt zurück', 'alt']], 'Boden'), F('R', 8, 1, 60, 'Umkreis', 1), F('S', 10, 0, 600, 'Sekunden', 1)], tip: 'Fließt von mir aus los, bergab schneller als bergauf. Nur im Spiel, deine gebaute Welt bleibt, wie sie ist. Ob Lava ein Herz kostet, stellst du unter „Gelände“ ein.' },
  /* Klang */
  { t: 's_play', c: 'so', s: 'st', m: ['spiele Klang %1'], a: [D('A', SOUNDS, 'Klang')] },
  { t: 's_own', c: 'so', s: 'st', m: ['🎤 spiele meine Aufnahme %1'], a: [{ k: 'snd', n: 'A', v: '', l: 'Aufnahme' }], tip: 'Aufnehmen kannst du unter „Welt“ bei „Eigene Klänge“.' },
  { t: 's_music', c: 'so', s: 'st', m: ['Musik %1'], a: [D('A', MUSIKWAHL, 'Musik')] },
  /* Steuerung */
  { t: 'c_wait', c: 'co', s: 'st', m: ['warte %1 Sekunden'], a: [N('S', 1, 'Sekunden')] },
  { t: 'c_rep', c: 'co', s: 'c', m: ['wiederhole %1 mal', '%2'], a: [N('N', 10, 'Anzahl'), S('DO')] },
  { t: 'c_ever', c: 'co', s: 'cend', m: ['wiederhole für immer', '%1'], a: [S('DO')] },
  { t: 'c_if', c: 'co', s: 'c', m: ['falls %1 dann', '%2'], a: [B('C'), S('DO')] },
  { t: 'c_else', c: 'co', s: 'c', m: ['falls %1 dann', '%2', 'sonst', '%3'], a: [B('C'), S('DO'), S('EL')] },
  { t: 'c_until', c: 'co', s: 'c', m: ['wiederhole bis %1', '%2'], a: [B('C'), S('DO')] },
  { t: 'c_waitu', c: 'co', s: 'st', m: ['warte bis %1'], a: [B('C')] },
  { t: 'c_stop', c: 'co', s: 'end', m: ['stoppe %1'], a: [D('A', [['dieses Skript', 'me'], ['alle meine Skripte', 'all']], 'Was')] },
  { t: 'c_halt', c: 'co', s: 'end', m: ['fertig – nicht noch einmal starten'] },
  { t: 'c_clone', c: 'co', s: 'st', m: ['erzeuge Kopie von %1 bei mir'], a: [O('O', '@me', 'Objekt')] },
  { t: 'c_del', c: 'co', s: 'end', m: ['lösche mich'] },
  { t: 'c_delo', c: 'co', s: 'st', m: ['lösche %1'], a: [O('O', '', 'Objekt', 'none')] },
  /* Spiel */
  { t: 'g_score', c: 'ga', s: 'st', m: ['gib %1 Punkte'], a: [N('N', 1, 'Punkte')] },
  { t: 'g_gold', c: 'ga', s: 'st', m: ['gib %1 Gold'], a: [N('N', 10, 'Gold')] },
  { t: 'g_live', c: 'ga', s: 'st', m: ['ändere Herzen um %1'], a: [N('N', 1, 'Herzen')] },
  { t: 'g_hurt', c: 'ga', s: 'st', m: ['füge %1 Schaden zu: %2'], a: [O('O', '@player', 'Wem'), N('N', 1, 'Schaden')] },
  { t: 'g_hp', c: 'ga', s: 'st', m: ['ich habe %1 Leben'], a: [N('N', 3, 'Leben')] },
  { t: 'g_check', c: 'ga', s: 'st', m: ['merke diesen Ort als Startpunkt'] },
  { t: 'g_take', c: 'ga', s: 'st', m: ['nimm %1 ins Gepäck'], a: [T('T', 'Apfel', 'Gegenstand')] },
  { t: 'g_give', c: 'ga', s: 'st', m: ['gib %1 aus dem Gepäck ab, Anzahl %2'], a: [T('T', 'Apfel', 'Gegenstand'), F('N', 1, 0, 99, 'Anzahl (0 = alle)', 1)] },
  { t: 'g_quest', c: 'ga', s: 'st', m: ['📜 neue Aufgabe: %1'], a: [T('T', 'Finde den Schatz', 'Aufgabe')] },
  { t: 'g_qdone', c: 'ga', s: 'st', m: ['Aufgabe erledigt'] },
  { t: 'g_watch', c: 'ga', s: 'st', m: ['⏱ Stoppuhr %1'], a: [D('A', [['starten', 's'], ['anhalten, Bestzeit merken', 'z']], 'Stoppuhr')] },
  { t: 'g_part', c: 'ga', s: 'st', m: ['ich zähle zum Sammelziel %1'], a: [V('V', 'Variable')], tip: 'Zeigt oben „gesammelt / alle“. Sind alle gesammelt, kommt die Nachricht „alle …“.' },
  { t: 'g_ring', c: 'ga', s: 'st', m: ['⭕ ich bin Ring Nummer %1'], a: [F('N', 0, 0, 999, 'Nummer (0 = wie gebaut)', 1)], tip: 'Ringe müssen der Reihe nach durchflogen werden. Danach kommt die Nachricht „alle Ringe“.' },
  { t: 'g_land', c: 'ga', s: 'st', m: ['🛬 Landeplatz: %1'], a: [D('A', [['landen = gewonnen', 'w'], ['erst alle Ringe, dann gewonnen', 'r'], ['erst alle Ringe und alle Personen gerettet', 'a'], ['nur Nachricht „gelandet“', 'm']], 'Landen')] },
  { t: 'm_blast', c: 'ph', s: 'st', m: ['💥 Explosion: Kraft %1 Radius %2'], a: [F('F', 14, 0, 80, 'Kraft', 1), F('R', 5, .5, 30, 'Radius', .5)] },
  { t: 'g_shoot', c: 'ga', s: 'st', m: ['schieße auf %1 Schaden %2'], a: [O('O', '@player', 'Ziel'), N('D', 1, 'Schaden')] },
  { t: 'g_lap', c: 'ga', s: 'st', m: ['Start und Ziel: %1 Runden'], a: [F('N', 3, 1, 99, 'Runden', 1)], tip: 'Unter „Wenn das Spiel startet“ an das Zieltor hängen. Es zählt nur, wenn alle Kontrollpunkte durchfahren wurden.' },
  { t: 'g_cp', c: 'ga', s: 'st', m: ['ich bin ein Runden-Kontrollpunkt'] },
  { t: 'g_ammo', c: 'ga', s: 'st', m: ['gib %1 Schuss Munition'], a: [N('N', 12, 'Munition')] },
  { t: 'g_level', c: 'ga', s: 'end', m: ['🚪 gehe ins Level %1'], a: [{ k: 'welt', n: 'W', v: '', l: 'Level' }], tip: 'Gepäck, Punkte und Gold kommen mit.' },
  { t: 'g_win', c: 'ga', s: 'end', m: ['🏆 gewonnen!'] },
  { t: 'g_lose', c: 'ga', s: 'end', m: ['💔 verloren'] },
  /* Fühlen */
  { t: 'f_touch', c: 'se', s: 'bool', m: ['berühre ich %1?'], a: [O('O', '@player', 'Wen')] },
  { t: 'f_key', c: 'se', s: 'bool', m: ['Taste %1 gedrückt?'], a: [D('K', KEYS, 'Taste')] },
  { t: 'f_dist', c: 'se', s: 'num', m: ['Abstand zu %1'], a: [O('O', '@player', 'Wem')] },
  { t: 'f_pos', c: 'se', s: 'num', m: ['%1 von %2'], a: [D('A', [['x', 'x'], ['Höhe', 'y'], ['z', 'z'], ['Drehung', 'r'], ['Leben', 'hp']], 'Was'), O('O', '@me', 'Wem')] },
  { t: 'f_game', c: 'se', s: 'num', m: ['%1'], a: [D('A', [['Punkte', 'score'], ['Gold', 'gold'], ['Herzen', 'lives'], ['Spielzeit', 'time'], ['Runde', 'lap']], 'Was')] },
  { t: 'f_count', c: 'se', s: 'num', m: ['Anzahl von %1'], a: [O('O', '', 'Objekt', 'foes')] },
  { t: 'f_speed', c: 'se', s: 'num', m: ['Tempo von %1'], a: [O('O', '@me', 'Wessen')] },
  { t: 'f_answer', c: 'se', s: 'num', m: ['Antwort'] },
  { t: 'f_has', c: 'se', s: 'bool', m: ['habe %1 im Gepäck'], a: [T('T', 'Apfel', 'Gegenstand')] },
  { t: 'f_bag', c: 'se', s: 'num', m: ['Anzahl %1 im Gepäck'], a: [T('T', 'Apfel', 'Gegenstand')] },
  /* Rechnen */
  { t: 'o_calc', c: 'op', s: 'num', m: ['%1 %2 %3'], a: [N('A', 1), D('O', [['+', '+'], ['−', '-'], ['×', '*'], ['÷', '/']]), N('B', 1)] },
  { t: 'o_rand', c: 'op', s: 'num', m: ['Zufallszahl von %1 bis %2'], a: [N('A', 1), N('B', 10)] },
  { t: 'o_cmp', c: 'op', s: 'bool', m: ['%1 %2 %3'], a: [N('A', 1), D('O', [['=', '='], ['>', '>'], ['<', '<']]), N('B', 10)] },
  { t: 'o_and', c: 'op', s: 'bool', m: ['%1 %2 %3'], a: [B('A'), D('O', [['und', '&'], ['oder', '|']]), B('B')] },
  { t: 'o_not', c: 'op', s: 'bool', m: ['nicht %1'], a: [B('A')] },
  { t: 'o_round', c: 'op', s: 'num', m: ['runde %1'], a: [N('A', 1.5)] },
  { t: 'o_join', c: 'op', s: 'txt', m: ['verbinde %1 %2'], a: [T('A', 'Punkte: '), T('B', '0')] },
  /* Variablen */
  { t: 'v_set', c: 'va', s: 'st', m: ['setze %1 auf %2'], a: [V('V', 'Variable'), N('N', 0, 'Wert')] },
  { t: 'v_add', c: 'va', s: 'st', m: ['ändere %1 um %2'], a: [V('V', 'Variable'), N('N', 1, 'Wert')] },
  { t: 'v_get', c: 'va', s: 'num', m: ['%1'], a: [V('V', 'Variable')] },
  { t: 'v_show', c: 'va', s: 'st', m: ['%2 %1 auf dem Bildschirm'], a: [V('V', 'Variable'), D('A', [['zeige', '1'], ['verstecke', '0']], 'Anzeige')] },
  /* Waffen & Tragen */
  { t: 'e_hand', c: 'wa', s: 'hat', m: ['Wenn ich in die Hand genommen werde'] },
  { t: 'e_use', c: 'wa', s: 'hat', m: ['Wenn ich benutzt werde'] },
  { t: 'w_trag', c: 'wa', s: 'st', m: ['✋ man kann mich in die Hand nehmen'], tip: 'Taste E oder der Knopf „nehmen“. Mit Q weglegen, beim Laufen werfen.' },
  { t: 'w_waffe', c: 'wa', s: 'st', m: ['⚔️ Ich bin eine Waffe: %1', 'Schaden %2'], a: [D('A', WART, 'Waffenart'), F('D', 0, 0, 100, 'Schaden (0 = passend zur Art)', .5)], tip: 'Aufheben mit E, benutzen mit der Angriffstaste. Schaden 0 nimmt den üblichen Wert der Waffenart.' },
  { t: 'w_nimm', c: 'wa', s: 'st', m: ['%1 nimmt %2 in die Hand'], a: [O('O', '@player', 'Wer'), O('W', '@me', 'Was')], tip: 'Hat schon jemand anderes den Gegenstand, gibt es eine Kopie.' },
  { t: 'w_hol', c: 'wa', s: 'st', m: ['hole mir die nächste Waffe, höchstens %1 m weit'], a: [F('R', 15, 1, 200, 'Wie weit suchen', 1)] },
  { t: 'w_los', c: 'wa', s: 'st', m: ['%1 lässt los'], a: [O('O', '@player', 'Wer')] },
  { t: 'w_wurf', c: 'wa', s: 'st', m: ['%1 wirft, was in der Hand ist, Kraft %2'], a: [O('O', '@me', 'Wer'), F('K', 11, 1, 40, 'Wurfkraft', 1)] },
  { t: 'w_nutz', c: 'wa', s: 'st', m: ['%1 benutzt die Waffe'], a: [O('O', '@me', 'Wer')] },
  { t: 'w_leben', c: 'wa', s: 'st', m: ['🧱 Ich halte %1 Treffer aus, dann %2', 'Umkreis der Explosion %3 m'], a: [F('N', 3, 1, 999, 'Leben', 1), D('A', BRUCH, 'Wenn ich kaputtgehe'), F('R', 4, 1, 20, 'Umkreis der Explosion', .5)] },
  { t: 'w_kaputt', c: 'wa', s: 'end', m: ['jetzt %1'], a: [D('A', BRUCH, 'Was passiert')] },
  { t: 'f_haelt', c: 'wa', s: 'bool', m: ['hält %1 gerade %2?'], a: [O('O', '@player', 'Wer'), O('W', '@me', 'Was', 'any')] },
  { t: 'f_inhand', c: 'wa', s: 'bool', m: ['bin ich in der Hand?'] }
];
/* Drei Stufen: „basic“ (wenige Blöcke zum Anfangen), „einfach“ (alle Bausteine wie in Scratch, ohne fertige Verhalten und Spezialblöcke), „profi“ (alles) */
export const BASIC = new Set(['e_start', 'e_touch', 'e_click', 'e_key', 'm_move', 'm_turn', 'm_jump', 'b_weg', 'l_say', 'l_show', 'l_col', 's_play', 's_own', 'c_wait', 'c_rep', 'c_ever', 'g_score', 'g_win']);
const SCRATCH = new Set(['ev', 'mo', 'lo', 'so', 'co', 'se', 'op', 'va']), EXTRA = new Set(['l_code', 'l_rotor', 'm_fly', 'm_tilt', 'm_solid', 'f_has', 'f_bag']), SPIEL = new Set(['g_score', 'g_live', 'g_hurt', 'g_hp', 'g_win', 'g_lose']);
export const inStufe = (d, stufe) => stufe === 'profi' || (stufe === 'basic' ? BASIC.has(d.t) : SCRATCH.has(d.c) ? !EXTRA.has(d.t) : SPIEL.has(d.t));
export const DEF = Object.fromEntries(DEFS.map(d => [d.t, d]));
export const catColor = c => CATS.find(x => x[0] === c)[2];

/* ---- Blockstapel als JSON bauen (für Verhalten und Vorlagen) ----  J('m_move', {M:2, D:'f', S:1}, DO:[…]) */
let seq = 0; const bid = () => 'b' + (++seq).toString(36) + Math.random().toString(36).slice(2, 8);
const isBlock = v => v && typeof v === 'object' && v.type;
export function J(t, v = {}) {
  const d = DEF[t]; if (!d) throw new Error('Block ' + t); const b = { type: t, id: bid() };
  for (const a of d.a || []) { const x = v[a.n];
    if (a.k === 'num') (b.inputs ??= {})[a.n] = { shadow: { type: 'math_number', id: bid(), fields: { NUM: isBlock(x) ? a.v : x ?? a.v } }, ...(isBlock(x) ? { block: x } : {}) };
    else if (a.k === 'txt') (b.inputs ??= {})[a.n] = { shadow: { type: 'text', id: bid(), fields: { TEXT: isBlock(x) ? a.v : String(x ?? a.v) } }, ...(isBlock(x) ? { block: x } : {}) };
    else if (a.k === 'bool') { if (x) (b.inputs ??= {})[a.n] = { block: x }; }
    else if (a.k === 'st') { if (x) (b.inputs ??= {})[a.n] = { block: chain(x) }; }
    else (b.fields ??= {})[a.n] = x ?? (a.k === 'dd' ? a.o[0][1] : a.k === 'col' ? '#E2654F' : a.k === 'weg' ? 'A' : a.v ?? ''); }
  return b;
}
export function chain(list) { for (let i = 0; i < list.length - 1; i++) list[i].next = { block: list[i + 1] }; return list[0]; }
export const stack = (...l) => chain(l);
export function ws(...stacks) { let y = 20; const blocks = stacks.map(s => { const b = { ...s, x: 24, y }; y += 60 + height(s); return b; }); return { blocks: { languageVersion: 0, blocks } }; }
export function height(b) { let h = 0; for (let x = b; x; x = x.next && x.next.block) { h += 56 * (DEF[x.type] ? DEF[x.type].m.filter(m => m !== '%1' && m !== '%2' && m !== '%3').length : 1); for (const k in x.inputs || {}) if (/^(DO|EL)$/.test(k) && x.inputs[k].block) h += height(x.inputs[k].block) + 20; } return h; }
export function addStacks(bl, stacks) { const o = bl && bl.blocks ? JSON.parse(JSON.stringify(bl)) : { blocks: { languageVersion: 0, blocks: [] } }; let y = 20; for (const b of o.blocks.blocks) y = Math.max(y, (b.y || 0) + height(b) + 50); for (const s of stacks) { const b = JSON.parse(JSON.stringify(s)); fresh(b); b.x = 24; b.y = y; y += height(b) + 50; o.blocks.blocks.push(b); } return o; }
function fresh(b) { if (!b) return; b.id = bid(); for (const k in b.inputs || {}) { fresh(b.inputs[k].block); fresh(b.inputs[k].shadow); } if (b.next) fresh(b.next.block); }
export const heads = bl => bl && bl.blocks && Array.isArray(bl.blocks.blocks) ? bl.blocks.blocks : [];
export function* walk(b) { for (let x = b; x; x = x.next && x.next.block) { yield x; for (const k in x.inputs || {}) { const i = x.inputs[k]; if (i.block) yield* walk(i.block); } } }
/* einstellbare Werte eines Stapels für das schnelle Ändern ohne Block-Editor */
export function params(stackHead) { const out = []; for (const b of walk(stackHead)) { const d = DEF[b.type]; if (!d) continue; for (const a of d.a || []) { if (!a.l) continue;
  if (a.k === 'num' || a.k === 'txt') { const i = b.inputs && b.inputs[a.n]; if (!i || i.block || !i.shadow) continue; const f = a.k === 'num' ? 'NUM' : 'TEXT'; out.push({ b, a, get: () => i.shadow.fields[f], set: v => { i.shadow.fields[f] = v; } }); }
  else if (['fnum', 'dd', 'ftxt', 'obj', 'var', 'weg', 'col', 'snd', 'welt'].includes(a.k)) out.push({ b, a, get: () => (b.fields || {})[a.n], set: v => { (b.fields ??= {})[a.n] = v; } }); } } return out; }
