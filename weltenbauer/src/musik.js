/* Spielmusik: alles selbst komponiert (Klickwinkel). Nur Noten im Code, gespielt mit Web Audio – keine Dateien, keine Dienste.
   Diese Datei braucht nichts vom Browser, solange niemand spielt (die Blockliste und die Prüfung lesen sie mit).
   Notenschrift: ein Takt zwischen zwei „|“, ein Zeichen-Wort je Schritt: c4, f#5, bb3 = neuer Ton, - = halten, . = Pause.
   Akkorde (ch): einer je Takt. Muster je Schritt: Bass 1 3 5 8 = Grundton, Terz, Quinte, Oktave · Begleitung x = ganzer Akkord, 1–4 = einzelner Akkordton
   Schlagzeug x = Schlag, o = leise: k Basstrommel, s Snare, h Becken, t Tamburin/Rassel, w Holzblock, c Klatschen, m Tom, z Dampf */

/* Klangfarben: w Obertöne, a Anschlag, d Abklingen, s Haltepegel, r Ausklang, lp Filter, vib Vibrato in Cent, teil Glockenton, echo */
const saw = n => Array.from({ length: n }, (_, i) => 1 / (i + 1));
export const KLANG = {
  weich: { w: [1, 0, .11, 0, .04], a: .012, d: .28, s: .2, r: .07 },
  floete: { w: [1, .18, .07, .02], a: .045, d: .3, s: .75, r: .07, vib: 9 },
  zupfe: { w: [1, .55, .4, .25, .15, .1], a: .004, d: .16, s: 0, r: .06, lp: 2600 },
  glocke: { w: [1], teil: 2.76, a: .003, d: .5, s: 0, r: .22, echo: 1 },
  marimba: { w: [1, 0, 0, .28], a: .003, d: .14, s: 0, r: .05 },
  flaeche: { w: saw(8), a: .3, d: .8, s: .8, r: .18, lp: 1000 },
  blech: { w: [1, .7, .55, .4, .25, .15, .1], a: .035, d: .2, s: .65, r: .07, lp: 2300 },
  orgel: { w: [1, .6, .3, .45, 0, .15, 0, .1], a: .03, d: .15, s: .85, r: .08, lp: 2000 },
  zunge: { w: [1, .35, .6, .2, .3, .1, .15], a: .025, d: .15, s: .8, r: .06, lp: 2600, vib: 7 },
  puls: { puls: .25, a: .004, d: .1, s: .55, r: .025, lp: 4200 },
  klavier: { w: [1, .45, .22, .1, .06], a: .006, d: .55, s: .08, r: .12, lp: 2400 },
  saege: { w: saw(10), a: .012, d: .2, s: .65, r: .05, lp: 2800, vib: 8 },
  bass: { w: [1, .45, .2, .08], a: .01, d: .22, s: .6, r: .05, lp: 700 },
  brumm: { w: [1, 0, .33, 0, .2, 0, .1], a: .006, d: .12, s: .35, r: .04, lp: 900 },
  rund: { w: [1, 0, .11, 0, .04], a: .008, d: .2, s: .7, r: .04 }
};

/* Die vier ersten Stücke: Teil A ist Ton für Ton die bisherige Schleife (alt: 1), neu sind nur Fläche und Teil B */
const HUT = { h: '.x.x.x.x', s: '....x...' };
export const LIEDER = {
  heiter: { n: 'Heiter', sym: '☀️', bpm: 132, takt: 4, schritte: 8, alt: 1, lv: 0.352, mel: 'weich', comp: ['flaeche', 'x-------', 'zupfe', '..x...x.'], bass: ['rund', '1--.1--.', 48], drum: HUT,
    A: { ch: 'C5 C5 C5 C5 F5 F5 G5 G5', m: 'c4 e4 g4 e4 a4 g4 e4 d4|c4 e4 g4 c5 b4 g4 e4 .|c4 e4 g4 e4 a4 g4 e4 d4|c4 e4 g4 c5 b4 g4 e4 .|c4 e4 g4 e4 a4 g4 e4 d4|c4 e4 g4 c5 b4 g4 e4 .|d4 f#4 a4 f#4 b4 a4 f#4 e4|d4 f#4 a4 d5 c#5 a4 f#4 .' },
    B: { ch: 'C F G C Am F G G', m: 'e5 - g5 - e5 d5 c5 -|f5 - a5 - c5 - a4 -|g4 - b4 - d5 - b4 -|c5 e5 g5 e5 c5 - . .|a4 - c5 - e5 - c5 -|f5 - e5 d5 c5 - a4 -|b4 - d5 - g5 - f5 -|d5 - b4 - g4 - . .' } },
  abenteuer: { n: 'Abenteuer', sym: '🧭', bpm: 108, takt: 4, schritte: 8, alt: 1, lv: 0.376, mel: 'weich', comp: ['flaeche', 'x-------', 'zupfe', '..x...x.'], bass: ['rund', '1--.1--.', 45], drum: HUT,
    A: { ch: 'A5 A5 F5 F5 C5 C5 G5 G5', m: 'a3 . c4 d4 e4 . d4 c4|a3 . c4 e4 g4 e4 d4 c4|c4 . d#4 f4 g4 . f4 d#4|c4 . d#4 g4 a#4 g4 f4 d#4|a3 . c4 d4 e4 . d4 c4|a3 . c4 e4 g4 e4 d4 c4|a3 . c4 d4 e4 . d4 c4|a3 . c4 e4 g4 e4 d4 c4' },
    B: { ch: 'C G Am Em F C G E', m: 'e4 - g4 - c5 - b4 a4|b4 - - - d4 - g4 -|c5 - a4 - e4 - a4 b4|g4 - - - e4 - . .|a4 - c5 - f5 - e5 d5|e5 - - - c5 - g4 -|d5 - c5 b4 g4 - b4 -|g#4 - b4 - e4 - . .' } },
  tempo: { n: 'Tempo', sym: '⚡', bpm: 152, takt: 4, schritte: 8, alt: 1, lv: 0.368, mel: 'weich', comp: ['flaeche', 'x-------', 'zupfe', '..x...x.'], bass: ['bass', '1--.1--.', 40], drum: { ...HUT, k: 'x...x...' },
    A: { ch: 'E5 E5 E5 E5 G5 G5 A5 A5', m: 'e3 e4 e3 d4 e3 b3 d4 e4|e3 e4 e3 d4 g4 e4 d4 b3|e3 e4 e3 d4 e3 b3 d4 e4|e3 e4 e3 d4 g4 e4 d4 b3|e3 e4 e3 d4 e3 b3 d4 e4|e3 e4 e3 d4 g4 e4 d4 b3|e3 e4 e3 d4 e3 b3 d4 e4|e3 e4 e3 d4 g4 e4 d4 b3' },
    B: { ch: 'Em C D Em Em C D B', m: 'b4 - e5 - g4 b4 e5 -|c5 - e5 - g4 c5 e5 -|d5 - f#5 - a4 d5 f#5 -|g5 f#5 e5 - b4 - . .|e5 e5 - g5 - e5 b4 -|c5 c5 - e5 - c5 g4 -|d5 - a4 - f#4 - a4 d5|d#5 - b4 - f#4 - b4 -' } },
  geheim: { n: 'Geheimnis', sym: '🔍', bpm: 84, takt: 4, schritte: 8, alt: 1, lv: 0.442, mel: 'weich', comp: ['flaeche', 'x-------'], bass: ['rund', '1--.1--.', 43], drum: HUT,
    A: { ch: 'G5 G5 G#5 G#5 G5 G5 C#5 C#5', m: 'g3 . g#3 . d4 . c#4 .|g3 . a#3 . g#3 . . .|g#3 . a3 . d#4 . d4 .|g#3 . b3 . a3 . . .|g3 . g#3 . d4 . c#4 .|g3 . a#3 . g#3 . . .|g#3 . a3 . d#4 . d4 .|g#3 . b3 . a3 . . .' },
    B: { ch: 'Gm Eb Cm D Gm Eb Cm D', k: 'glocke', m: 'g4 - - - d5 - - -|bb4 - - - g4 - . .|c5 - - - eb5 - d5 -|a4 - - - f#4 - . .|bb4 - d5 - g5 - - -|eb5 - - - bb4 - . .|g4 - c5 - eb5 - - -|d5 - - - . . . .' } },

  /* ---- Themenwelten ---- */
  wald: { n: 'Waldlied', sym: '🌳', bpm: 96, takt: 4, schritte: 8, lv: 0.379, mel: 'floete', comp: ['zupfe', '12341234'], bass: ['bass', '1---5---', 40], drum: { t: '..o...o.', w: '......o.' },
    A: { ch: 'G C G D Em C D G', m: 'd5 - b4 - g4 - a4 b4|c5 - - - e5 - d5 c5|b4 - d5 - g5 - - -|f#5 - e5 - d5 - . .|e5 - g5 - b4 - - -|c5 - e5 - g5 - e5 -|a4 - d5 - f#5 - e5 c#5|d5 - b4 - g4 - . .' },
    B: { ch: 'C D Bm Em C D G G', m: 'g5 - - e5 - - c5 -|a5 - - f#5 - - d5 -|f#5 - d5 - b4 - d5 f#5|g5 - - - e5 - . .|e5 - c5 - g4 - c5 e5|f#5 - d5 - a4 - d5 f#5|g5 - - - d5 - b4 -|g4 - - - . . . .' } },
  burg: { form: ['A', 'A', 'B', 'B'], n: 'Burgfest', sym: '🏰', bpm: 116, takt: 3, schritte: 6, lv: 0.327, mel: 'floete', comp: ['zupfe', '..x.x.'], bass: ['rund', '1-----', 38], drum: { m: 'x.....', t: '..x.x.' },
    A: { ch: 'Dm Dm C Dm F C Dm Dm', m: 'd5 - e5 - f5 -|a5 - g5 f5 e5 -|e5 - g5 - e5 c5|d5 - - - a4 -|f5 - a5 - g5 f5|e5 - c5 - g4 -|a4 - b4 c5 d5 e5|d5 - - - . .' },
    B: { ch: 'F C G Dm F C Am Dm', m: 'a5 - - - f5 -|g5 - - - e5 -|d5 - g5 - b4 -|a4 - - - d5 e5|f5 - c5 - a4 -|g4 - c5 - e5 -|e5 - d5 - c5 b4|d5 - - - - -' } },
  seemann: { form: ['A', 'A', 'B', 'B'], n: 'Seemannslied', sym: '🏴‍☠️', bpm: 104, takt: 2, schritte: 6, lv: 0.391, mel: 'zunge', comp: ['zupfe', '.xx.xx'], bass: ['bass', '1--5--', 38], drum: { k: 'x.....', m: '...x..', t: 'o.oo.o' },
    A: { ch: 'Dm Dm C C Dm Bb A Dm', m: 'a4 - a4 d5 - e5|f5 - e5 d5 - a4|c5 - c5 e5 - g5|e5 - d5 c5 - -|d5 - e5 f5 - a5|bb5 - a5 f5 - d5|e5 - c#5 a4 - c#5|d5 - - - . .' },
    B: { ch: 'F C Dm Am Bb F A Dm', m: 'c5 f5 - a5 - f5|g5 - e5 c5 - -|d5 f5 - a5 - f5|e5 - c5 a4 - -|d5 - f5 bb5 - f5|a5 - f5 c5 - f5|e5 - c#5 e5 - a5|d5 - - d4 - -' } },
  hafen: { n: 'Hafenruhe', sym: '⚓', bpm: 74, takt: 4, schritte: 8, lv: 0.333, mel: 'floete', comp: ['flaeche', 'x-------', 'klavier', '1.2.3.2.'], bass: ['rund', '1-----5-', 41], drum: { t: '..o...o.' },
    A: { ch: 'F Dm Bb C F Am Bb F', m: 'a4 - - - c5 - - -|d5 - - c5 a4 - - -|bb4 - - - d5 - f5 -|e5 - - - g4 - . .|c5 - - - f5 - - -|e5 - - d5 c5 - - -|d5 - - - f5 - d5 -|c5 - - - - - . .' },
    B: { ch: 'Dm Bb F C Dm Bb Gm C', m: 'f5 - - - a5 - - -|f5 - - - d5 - - -|c5 - f5 - a5 - g5 -|g5 - - - e5 - . .|a5 - - - f5 - - -|d5 - - - bb4 - - -|bb4 - d5 - g5 - - -|e5 - - - c5 - . .' } },
  tiefsee: { n: 'Unterwasser', sym: '🐠', bpm: 66, takt: 4, schritte: 8, lv: 0.42, mel: 'glocke', comp: ['flaeche', 'x-------', 'weich', '..1..2.3'], bass: ['rund', '1-------', 40], drum: {},
    A: { ch: 'Am Fmaj7 Am Fmaj7 Dm Am Bb Esus4', m: 'e5 - - - - - c5 -|e5 - - - a4 - - -|e5 - - - a5 - - -|f5 - - - c5 - - -|f5 - - - d5 - a5 -|c5 - - - e5 - - -|d5 - - - f5 - bb5 -|a5 - - - e5 - - -' },
    B: { ch: 'Cmaj7 G Am Em Fmaj7 G Am Am', m: 'g5 - - - b4 - - -|d5 - - - b4 - - -|c5 - e5 - a5 - - -|g5 - - - e5 - - -|a5 - - - e5 - - -|d5 - g5 - b5 - - -|a5 - - - e5 - - -|a4 - - - . . . .' } },
  stadt: { n: 'Stadtgroove', sym: '🏙️', bpm: 102, takt: 4, schritte: 16, lv: 0.485, mel: 'blech', comp: ['klavier', '...x..x....x..x.'], bass: ['brumm', '1..1..8.1.5...3.', 40], drum: { k: 'x.....x.x.x.....', s: '....x.......x...', h: 'x.xox.xox.xox.xo' },
    A: { ch: 'Em7 A7 Em7 A7 Cmaj7 Bm7 Am7 B7', m: 'e5 . . g5 . . a5 . b5 . . . g5 . e5 .|c#5 . . e5 . . f#5 . e5 . . . . . . .|e5 . . g5 . . a5 . b5 . . d6 . b5 . .|a5 . g5 . e5 . . . c#5 - - - . . . .|g5 - - - e5 . g5 . b5 - - - . . . .|f#5 - - - d5 . f#5 . a5 - - - . . . .|e5 - - - c5 . e5 . g5 - - - . . a5 .|f#5 - - - d#5 - - - b4 - - - . . . .' },
    B: { ch: 'Am7 Am7 Em7 Em7 Am7 Am7 B7 B7', m: 'a4 . c5 . e5 . . g5 - . e5 . . . . .|. . . . . . . . e5 . d5 . c5 . a4 .|b4 . d5 . e5 . . g5 - . e5 . . . . .|. . . . . . . . g5 . e5 . d5 . b4 .|c5 . e5 . g5 . . a5 - . g5 . . . . .|a5 . . . g5 . e5 . c5 - - - . . . .|b4 . d#5 . f#5 . . a5 - . f#5 . . . . .|b5 - - - a5 - - - f#5 - - - . . . .' } },
  fabrik: { n: 'Zahnräder', sym: '⚙️', bpm: 112, takt: 4, schritte: 8, lv: 0.556, mel: 'marimba', comp: ['puls', '1.3.2.3.'], bass: ['brumm', '1.1.5.1.', 36], drum: { k: 'x...x...', w: '..x...xx', h: 'oxoxoxox', s: '......o.' },
    A: { ch: 'Cm Cm Ab G Cm Cm Fm G', m: 'c5 . c5 eb5 g5 . eb5 .|c5 . c5 eb5 g5 f5 eb5 d5|c5 . c5 eb5 ab5 . eb5 .|b4 . d5 . g5 . d5 .|g5 . g5 eb5 c5 . g4 .|eb5 . eb5 g5 c6 . g5 .|ab5 . f5 . c5 . f5 .|d5 . b4 . g4 . . .' },
    B: { ch: 'Eb Bb Cm G Eb Bb Ab G', m: 'eb5 - g5 - bb5 - g5 -|d5 - f5 - bb5 - f5 -|c5 - eb5 - g5 - eb5 -|d5 . g5 . b4 . d5 .|bb5 g5 eb5 g5 bb5 . g5 .|bb5 f5 d5 f5 bb5 . f5 .|ab5 eb5 c5 eb5 ab5 . eb5 .|g5 . d5 . b4 . . .' } },
  dampflok: { n: 'Dampflok', sym: '🚂', bpm: 118, takt: 4, schritte: 8, lv: 0.394, mel: 'zunge', comp: ['zupfe', '.x.x.x.x'], bass: ['bass', '1-5-1-5-', 40], drum: { z: 'xoooxooo', k: 'x...x...' },
    A: { ch: 'A A D A A A E A', m: 'e5 - a5 - a5 e5 c#5 -|e5 - c#5 - a4 - c#5 e5|f#5 - a5 - a5 f#5 d5 -|e5 - - - c#5 - . .|a5 - e5 - c#5 - e5 a5|c#6 - a5 - e5 - c#5 -|b4 - e5 - g#5 - f#5 d5|a5 - - - e5 - . .' },
    B: { ch: 'D A E A D A E E7', m: 'd5 f#5 a5 - f#5 - d5 -|c#5 e5 a5 - e5 - c#5 -|b4 e5 g#5 - e5 - b4 -|a4 c#5 e5 - a5 - - -|f#5 - f#5 e5 d5 - a5 -|e5 - e5 d5 c#5 - a5 -|g#5 - b5 - g#5 - e5 -|d5 - b4 - e4 - . .' } },
  sterne: { n: 'Sternenflug', sym: '🚀', bpm: 88, takt: 4, schritte: 8, lv: 0.34, mel: 'floete', comp: ['flaeche', 'x-------', 'glocke', '1.3.4.3.'], bass: ['rund', '1-------', 37], drum: {},
    A: { ch: 'C#m A E B C#m A F#m G#sus4', m: 'g#5 - - - - - e5 -|e5 - - - - - c#5 -|b5 - - - g#5 - - -|f#5 - - - - - . .|c#5 - e5 - g#5 - - -|a5 - - - e5 - - -|f#5 - a5 - c#6 - - -|d#5 - - - c#5 - - -' },
    B: { ch: 'A B C#m C#m A B E E', m: 'e5 - a5 - c#6 - b5 a5|f#5 - - - d#5 - - -|e5 - g#5 - c#6 - - -|g#5 - - - . . . .|a5 - - - c#5 - e5 -|b5 - - - f#5 - - -|g#5 - - e5 b4 - - -|e5 - - - - - . .' } },
  spuk: { n: 'Spukschloss', sym: '👻', bpm: 92, takt: 3, schritte: 6, lv: 0.368, mel: 'glocke', comp: ['orgel', 'x-----'], bass: ['rund', '1---5-', 36], drum: { w: '....o.' },
    A: { ch: 'Cm Cm Fm Cm Ab G Cm G', m: 'g5 - eb5 - c5 -|g5 - ab5 - g5 -|f5 - ab5 - c6 -|g5 - - - - -|ab5 - eb5 - c5 -|b4 - d5 - f5 -|eb5 - d5 - c5 -|b4 - - - . .' },
    B: { ch: 'Fm Cm Db G Fm Cm G Cm', m: 'c5 - f5 - ab5 -|eb5 - g5 - c6 -|db6 - - - ab5 -|g5 - - - . .|ab5 g5 f5 - c5 -|g5 f5 eb5 - c5 -|d5 - g5 - b4 -|c5 - - - - -' } },
  zuhause: { n: 'Gemütlich', sym: '🏠', bpm: 84, takt: 4, schritte: 8, lv: 0.394, mel: 'floete', comp: ['klavier', 'x--.x-x.'], bass: ['bass', '1--.5--.', 39], drum: { t: '..o...o.', w: '....o...' },
    A: { ch: 'Bbmaj7 Gm7 Cm7 F7 Bbmaj7 Ebmaj7 Cm7 F7', m: 'd5 - - f5 - - a5 -|g5 - - f5 d5 - - -|eb5 - - g5 - - bb5 -|a5 - - - c5 - . .|f5 - d5 - f5 - a5 -|g5 - - - bb4 - - -|c5 - eb5 - g5 - eb5 -|f5 - - - . . . .' },
    B: { ch: 'Ebmaj7 Dm7 Cm7 Bbmaj7 Ebmaj7 Dm7 Cm7 F7', m: 'bb5 - - g5 - - eb5 -|a5 - - f5 - - d5 -|g5 - - eb5 - - c5 -|d5 - - - f5 - - -|d5 - eb5 - g5 - bb5 -|c6 - a5 - f5 - - -|bb5 - g5 - eb5 - c5 -|a4 - - - c5 - . .' } },
  zucker: { n: 'Zuckerwatte', sym: '🍭', bpm: 122, takt: 4, schritte: 8, lv: 0.435, mel: 'marimba', comp: ['weich', '.x.x.x.x'], bass: ['rund', '1.8.5.8.', 40], drum: { k: 'x...x...', c: '..x...x.', t: '.o.o.o.o' },
    A: { ch: 'C G Am F C G F G', m: 'e5 g5 e5 g5 c6 - g5 -|d5 g5 d5 g5 b5 - g5 -|c5 e5 c5 e5 a5 - e5 -|f5 a5 c6 a5 f5 - . .|g5 g5 . e5 c5 c5 . e5|d5 d5 . b4 g4 g4 . b4|a4 c5 f5 a5 c6 - a5 -|g5 . b5 . d6 - . .' },
    B: { ch: 'F C Dm G F C G C', k: 'glocke', m: 'a5 - c6 a5 f5 - a5 -|g5 - c6 g5 e5 - g5 -|f5 - a5 f5 d5 - f5 -|g5 f5 d5 b4 g4 - . .|c6 . a5 . f5 . a5 .|g5 . e5 . c5 . e5 .|d5 g5 b5 g5 d6 - b5 -|c6 - g5 - c5 - . .' } },
  halle: { n: 'Spielhalle', sym: '👾', bpm: 140, takt: 4, schritte: 8, lv: 0.331, mel: 'puls', comp: ['puls', '.3.2.3.2'], bass: ['rund', '18181818', 36], drum: { k: 'x...x...', s: '..x...x.', h: 'oooooooo' },
    A: { ch: 'Am F C G Am F G E', m: 'a4 c5 e5 a5 e5 c5 a4 .|f4 a4 c5 f5 c5 a4 f4 .|c5 e5 g5 c6 g5 e5 c5 .|g4 b4 d5 g5 d5 - b4 -|e5 . e5 . a5 g5 e5 -|f5 . f5 . a5 g5 f5 -|g5 . g5 . b5 a5 g5 -|g#5 - b5 - e5 - . .' },
    B: { ch: 'C G Am Em F C Dm E', m: 'e5 - - g5 - - c6 -|d5 - - g5 - - b5 -|c5 - - e5 - - a5 -|b4 - - e5 - - g5 -|a5 g5 f5 a5 c6 - a5 -|g5 f5 e5 g5 c6 - g5 -|f5 e5 d5 f5 a5 - f5 -|e5 g#5 b5 g#5 e5 - . .' } },

  /* ---- Stimmungen ---- */
  boss: { form: ['A', 'A', 'B', 'B'], n: 'Bosskampf', sym: '🐉', bpm: 148, takt: 4, schritte: 8, lv: 0.397, mel: 'blech', comp: ['saege', '1.1.3.1.'], bass: ['bass', '11.111.8', 36], drum: { k: 'x..xx...', s: '..x...x.', m: '.....x.x', h: 'o.o.o.o.' },
    A: { ch: 'Dm Dm Bb A Dm Dm Gm A', m: 'd5 - - a4 d5 - f5 -|f5 - e5 - d5 - - -|d5 - - bb4 d5 - f5 -|e5 - - - c#5 - a4 -|a5 - - f5 a5 - d6 -|d6 - c6 - a5 - - -|bb5 - - g5 d5 - g5 -|a5 - g5 f5 e5 - c#5 -' },
    B: { ch: 'F C Gm Dm Bb C A A', m: 'c6 - - - a5 - f5 -|g5 - - - e5 - c5 -|d5 - g5 - bb5 - - -|a5 - - - d5 - - -|f5 - - d5 f5 - bb5 -|g5 - - e5 g5 - c6 -|c#6 - - - a5 - - -|e5 e5 . e5 a4 - . .' } },
  rennfahrt: { form: ['A', 'A', 'B', 'B'], n: 'Rennfahrt', sym: '🏁', bpm: 166, takt: 4, schritte: 8, lv: 0.331, mel: 'saege', comp: ['zupfe', '.x.x.x.x'], bass: ['brumm', '11811181', 40], drum: { k: 'x.x.x.x.', s: '..x...x.', h: '.x.x.x.x' },
    A: { ch: 'Em Em C D Em Em C B', m: 'e5 e5 g5 - b5 - g5 -|g5 f#5 e5 - b4 - . .|e5 e5 g5 - c6 - g5 -|f#5 - a5 - d6 - a5 -|b5 - - g5 e5 - g5 -|b5 a5 g5 f#5 e5 - - -|g5 - e5 - c5 - e5 g5|f#5 - d#5 - b4 - . .' },
    B: { ch: 'G D Am Em G D C B', m: 'd6 - b5 - g5 - b5 d6|a5 - - - f#5 - d5 -|c6 - a5 - e5 - a5 c6|b5 - - - g5 - - -|g5 b5 d6 - b5 - g5 -|f#5 a5 d6 - a5 - f#5 -|e5 g5 c6 - g5 - e5 -|d#5 f#5 b5 - f#5 - . .' } },
  schlaf: { n: 'Schlaflied', sym: '🌙', bpm: 66, takt: 3, schritte: 6, lv: 0.41, mel: 'glocke', comp: ['flaeche', 'x-----', 'weich', '..2.3.'], bass: ['rund', '1-----', 41], drum: {},
    A: { ch: 'F C7 F F Bb F C7 F', m: 'a4 - - - c5 -|bb4 - - - g4 -|a4 - c5 - f5 -|c5 - - - - -|d5 - - - f5 -|c5 - - - a4 -|g4 - bb4 - e5 -|f5 - - - - -' },
    B: { ch: 'Dm Am Bb F Gm F C7 F', m: 'f5 - e5 - d5 -|e5 - - - c5 -|d5 - c5 - bb4 -|c5 - - - - -|bb4 - d5 - g5 -|f5 - c5 - a4 -|bb4 - - - g4 -|f4 - - - . .' } },
  sieg: { n: 'Siegesfest', sym: '🏆', bpm: 120, takt: 4, schritte: 8, lv: 0.397, mel: 'blech', comp: ['orgel', 'x-.x-x-.'], bass: ['bass', '1-5-1-5-', 38], drum: { k: 'x...x...', s: '..x...xx', c: '....x...', t: '.x.x.x.x' },
    A: { ch: 'D D G D Bm G A D', m: 'd5 d5 . d5 f#5 - a5 -|d6 - - - a5 - . .|b5 - g5 - d5 - g5 b5|a5 - - - f#5 - . .|b4 d5 f#5 - b5 - f#5 -|g5 - b5 - d6 - b5 -|c#6 - a5 - e5 - a5 c#6|d6 - - - d5 . d5 .' },
    B: { ch: 'G A F#m Bm G A D D', m: 'b5 - - a5 g5 - d5 -|a5 - - g5 e5 - c#5 -|a5 - - f#5 c#5 - f#5 -|d5 - - - f#5 - b5 -|d6 - b5 - g5 - b5 -|e5 - a5 - c#6 - e6 -|d6 - a5 - f#5 - a5 -|d6 - - - . . . .' } }
};
/* Namen für Auswahlliste und Block (gespeicherte Kürzel: nur anhängen, nie umbenennen) */
export const MUSIK_NAMEN = Object.fromEntries(Object.entries(LIEDER).map(([k, s]) => [k, s.n]));

/* ---- Noten lesen ---- */
const PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
export const midi = s => { const m = /^([a-g])(#|b)?(\d)$/.exec(s); if (!m) throw new Error('Ton: ' + s); return PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12; };
const ART = { '': [0, 4, 7], m: [0, 3, 7], 5: [0, 7, 12], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], sus4: [0, 5, 7] };
export function akkord(s) { const m = /^([A-G])(#|b)?(.*)$/.exec(s); if (!m || !ART[m[3]]) throw new Error('Akkord: ' + s); return { g: (PC[m[1].toLowerCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? 11 : 0)) % 12, t: ART[m[3]] }; }
/* gemeinsame Lautstärke aller Stücke: so laut wie die bisherige Musik, damit alte Welten gleich klingen */
const LAUT = .65;
const DRUM_P = { k: .34, s: .12, h: .05, t: .06, w: .09, c: .12, m: .2, z: .07 };
/* Ein Stück in Schritte zerlegen: ev[schritt] = [[Spur, Ton oder Schlagart, Länge in Schritten, Lautstärke], …] */
const FERTIG = {};
export function noten(k) {
  if (FERTIG[k]) return FERTIG[k]; const L = LIEDER[k], n = L.schritte, ev = [], mel = [], teile = [];
  const sd = 60 / L.bpm * L.takt / n; let i0 = 0;
  for (const name of L.form || 'AB') { const P = L[name], ch = P.ch.split(' '), bars = P.m.split('|').map(b => b.trim().split(/\s+/)); if (bars.length !== ch.length) throw new Error(`${k} ${name}: ${bars.length} Takte, ${ch.length} Akkorde`);
    bars.forEach((b, t) => {
      if (b.length !== n) throw new Error(`${k} ${name} Takt ${t + 1}: ${b.length} statt ${n} Schritte`); const A = akkord(ch[t]), at = s => (ev[i0 + s] ||= []), lauf = (pat, f) => { if (!pat) return; if (pat.length !== n) throw new Error(`${k}: Muster ${pat}`); for (let s = 0; s < n; s++) { const c = pat[s]; if (c === '.' || c === '-') continue; let len = 1; while (s + len < n && pat[s + len] === '-') len++; f(c, s, len); } };
      b.forEach((w, s) => { if (w === '.' || w === '-') return; let len = 1; while (s + len < n && b[s + len] === '-') len++; const m = midi(w); at(s).push([P.k || L.mel, m, len, P.k === 'glocke' && L.mel !== 'glocke' ? .13 : .17]); mel.push({ teil: name, takt: t, s, m, len, akkord: ch[t] }); });
      /* Akkordtöne in der Mittellage (g3 bis f#4) */
      const g = 55 + (A.g - 55 % 12 + 12) % 12, toene = [...A.t.map(x => g + x), g + 12];
      for (let j = 0; j < L.comp.length; j += 2) { const kl = L.comp[j]; lauf(L.comp[j + 1], (c, s, len) => { if (c === 'x') for (const m of (A.t.length > 3 ? [toene[0], toene[1], toene[3]] : toene.slice(0, 3))) at(s).push([kl, m, len, kl === 'flaeche' ? .028 : .045]); else at(s).push([kl, toene[+c - 1] + (kl === 'glocke' ? 12 : 0), len, kl === 'glocke' ? .045 : .07]); }); }
      const [bk, bp, lo] = L.bass, root = lo + (A.g - lo % 12 + 12) % 12;
      lauf(bp, (c, s, len) => at(s).push([bk, root + ({ 1: 0, 3: A.t[1], 5: A.t.length > 2 && A.t[2] <= 7 ? A.t[2] : 7, 8: 12 })[c], len, .2]));
      for (const d in L.drum) lauf(L.drum[d], (c, s) => at(s).push(['drum', d, 1, DRUM_P[d] * (c === 'o' ? .5 : 1)]));
      i0 += n;
    });
    teile.push({ name, takte: bars.length });
  }
  return (FERTIG[k] = { sd, n, schritte: i0, dauer: i0 * sd, ev, mel, teile, takte: i0 / n });
}

/* ---- Spieler: eigene Lautstärke je Stück, gefilterte Spuren, ein Oszillator je Ton ---- */
const WELLEN = new WeakMap();
function welle(ac, name) {
  let M = WELLEN.get(ac); if (!M) WELLEN.set(ac, M = {}); if (M[name]) return M[name]; const K = KLANG[name];
  if (K.puls) { const re = new Float32Array(24), im = new Float32Array(24); for (let i = 1; i < 24; i++) { re[i] = Math.sin(2 * Math.PI * i * K.puls) / i; im[i] = (1 - Math.cos(2 * Math.PI * i * K.puls)) / i; } return (M[name] = ac.createPeriodicWave(re, im)); }
  return (M[name] = ac.createPeriodicWave(new Float32Array(K.w.length + 1), Float32Array.from([0, ...K.w])));
}
const RAUSCH = new WeakMap();
const rauschen = ac => { let b = RAUSCH.get(ac); if (!b) { b = ac.createBuffer(1, Math.ceil(ac.sampleRate * .5), ac.sampleRate); const a = b.getChannelData(0); let x = 1; for (let i = 0; i < a.length; i++) { x = (x * 16807) % 2147483647; a[i] = x / 1073741824 - 1; } RAUSCH.set(ac, b); } return b; };
/* Schlagzeug: Filterart, Frequenz, Dauer (k und m sind gleitende Töne) */
const DRUM = { s: ['bandpass', 1800, .13], h: ['highpass', 7000, .04], t: ['highpass', 5000, .08], c: ['bandpass', 1300, .1], z: ['bandpass', 900, .09] };
const TON = { k: [140, 45, .16], m: [190, 95, .2], w: [880, 760, .06] };

/* dest: Ziel im Audiokontext. bis(t) legt alle Töne an, die vor t beginnen; aus(sek) blendet aus und räumt auf */
export function spieler(ac, k, dest) {
  const L = LIEDER[k], N = noten(k), aktiv = new Set(), spuren = {}, fest = [];
  const out = ac.createGain(); out.gain.value = L.lv * LAUT; out.connect(dest); fest.push(out);
  const node = (x, ziel) => { x.connect(ziel); fest.push(x); return x; };
  function spur(name) {
    if (spuren[name]) return spuren[name]; const K = KLANG[name]; let in_ = node(ac.createGain(), out);
    if (K.lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = K.lp; node(f, in_); in_ = f; }
    const S = { in: in_, vib: null };
    if (K.vib) { const o = ac.createOscillator(), d = ac.createGain(); o.frequency.value = 5.2; d.gain.value = K.vib; o.connect(d); o.start(); fest.push(o, d); S.vib = d; S.lfo = o; }
    if (K.echo) { const dl = ac.createDelay(1), fb = ac.createGain(), nass = ac.createGain(); dl.delayTime.value = Math.min(.9, N.sd * (N.n > 6 ? 3 : 2)); fb.gain.value = .28; nass.gain.value = .35; in_.connect(dl); dl.connect(fb); fb.connect(dl); node(dl, nass); node(nass, out); fest.push(fb); }
    return (spuren[name] = S);
  }
  const drumSpur = d => { let S = spuren['d' + d]; if (S) return S; const f = ac.createBiquadFilter(); f.type = DRUM[d][0]; f.frequency.value = DRUM[d][1]; node(f, out); return (spuren['d' + d] = f); };
  const los = (src, teile, t, ende) => { const e = { src, t, ende }; aktiv.add(e); src.onended = () => { aktiv.delete(e); for (const x of [src, ...teile]) x.disconnect(); }; src.start(t); src.stop(ende); };
  function ton(name, m, t, dauer, v) {
    const K = KLANG[name], S = spur(name), f = 440 * 2 ** ((m - 69) / 12), stimmen = K.teil ? [[1, 1], [K.teil, .22]] : [[1, 1]];
    for (const [mal, lv] of stimmen) {
      const o = ac.createOscillator(), g = ac.createGain(), p = v * lv, a = Math.min(K.a, dauer * .5), hart = K.s === 0, ab = hart ? Math.max(dauer, K.d) : dauer;
      o.setPeriodicWave(welle(ac, name)); o.frequency.value = f * mal; if (S.vib) S.vib.connect(o.detune);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(p, t + a); g.gain.setTargetAtTime(p * K.s, t + a, K.d * (mal > 1 ? .4 : 1) / (hart ? 1.6 : 1)); g.gain.setTargetAtTime(0, t + Math.max(a, ab), K.r / 2.5);
      o.connect(g); g.connect(S.in); los(o, [g], t, t + Math.max(a, ab) + K.r * 1.6);
    }
  }
  function schlag(d, t, v) {
    const g = ac.createGain();
    if (TON[d]) { const [a, b, len] = TON[d], o = ac.createOscillator(); o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g); g.connect(out); los(o, [g], t, t + len + .01); return; }
    const len = DRUM[d][2], s = ac.createBufferSource(); s.buffer = rauschen(ac); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * (d === 's' || d === 'c' || d === 'z' ? 2 : 1), t + (d === 't' || d === 'z' ? .015 : .002)); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(g); g.connect(drumSpur(d)); los(s, [g], t, t + len + .01);
  }
  let t0 = null, i = 0, tot = false;
  const P = {
    k, aktiv, knoten: () => fest.length + aktiv.size * 2,
    ab(t, blende = .25) { t0 = t; i = 0; if (blende) { out.gain.setValueAtTime(0, ac.currentTime); out.gain.linearRampToValueAtTime(L.lv * LAUT, t + blende); } },
    bis(t) {
      if (tot || t0 == null) return; const jetzt = ac.currentTime;
      if (t0 + i * N.sd < jetzt - .08) i = Math.ceil((jetzt - t0) / N.sd);   /* zu spät dran (Tab im Hintergrund): auslassen statt nachholen */
      for (; t0 + i * N.sd < t; i++) { const wann = t0 + i * N.sd; for (const [s, m, len, v] of N.ev[i % N.schritte] || []) s === 'drum' ? schlag(m, wann, v) : ton(s, m, wann, len * N.sd * .96, v); }
    },
    aus(sek = .35) {
      if (tot) return; tot = true; const t = ac.currentTime; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(0, t + sek);
      for (const e of aktiv) try { e.src.stop(Math.max(t, Math.min(e.ende, t + sek + .02))); } catch (x) { }
      for (const S of Object.values(spuren)) if (S.lfo) S.lfo.stop(t + sek + .05);
      setTimeout(() => { for (const x of fest) x.disconnect(); }, (sek + .3) * 1000);
    }
  };
  return P;
}
