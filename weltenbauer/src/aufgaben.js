/* Aufgabenkarten: Ziel, Tipp und Prüfung. `n` zählt in der Welt, was schon da ist; fertig ist eine Karte, wenn seit dem Start `z` dazugekommen sind.
   abs: der Zustand der Welt zählt, nicht der Zuwachs. spiel: wird erst beim Spielen geprüft. lernt: für Unterricht und Eltern. */
import { Cat } from './models.js';
import { heads } from './blockdefs.js';
import { BEHX } from './behaviors.js';
import { heightAt } from './world.js';
import { FIG } from './figur.js';

const it = o => Cat.by[o.m] || {}, zahl = (W, f) => W.objs.filter(f).length, wort = (o, r) => r.test(((it(o).n || '') + ' ' + o.name).toLowerCase());
const beh = o => heads(o.bl).map(h => h.data && BEHX[h.data.slice(4)]).filter(Boolean), hat = (W, f) => zahl(W, o => beh(o).some(f)), text = o => JSON.stringify(o.bl || '');
const istSpieler = o => /"p_(jump|fps|car|plane|heli|ship|space|tier)"/.test(text(o));
const berg = W => { let m = 0; for (const h of W.terrain.h) if (h > m) m = h; return Math.floor(m); };

export const AUFGABEN = [
  { id: 'wald', st: 1, ic: 'tree', n: 'Pflanze einen Wald', d: 'Stelle fünf Bäume in deine Welt.', tipp: 'Tippe bei „Objekte“ auf „Natur“. Suche dir einen Baum aus und tippe fünfmal in die Welt.', lernt: 'Aussuchen und platzieren', z: 5, f: W => zahl(W, o => wort(o, /baum|tanne|palme|kiefer|birke|eiche|fichte/) && !wort(o, /stumpf|stamm|pilz/)) },
  { id: 'dorf', st: 1, ic: 'home', n: 'Baue ein kleines Dorf', d: 'Stelle drei Häuser auf.', tipp: 'Häuser findest du bei „Objekte“ unter „Gebäude“. Mit „Drehen“ schauen die Türen zueinander.', lernt: 'Räumlich ordnen', z: 3, f: W => zahl(W, o => it(o).k === 'gebaeude') },
  { id: 'zoo', st: 1, ic: 'paw', n: 'Eröffne einen Zoo', d: 'Hole vier verschiedene Tiere in deine Welt.', tipp: 'Tippe bei „Objekte“ auf „Tiere“. Beim Spielen laufen die Tiere von selbst los.', lernt: 'Unterscheiden und sortieren', z: 4, f: W => new Set(W.objs.filter(o => it(o).k === 'tiere').map(o => o.m)).size },
  { id: 'farbe', st: 1, ic: 'paint', n: 'Mach es bunt', d: 'Gib drei Objekten eine neue Farbe.', tipp: 'Tippe ein Objekt an. Unter „Auswahl“ findest du die Farben.', lernt: 'Eigenschaften ändern', z: 3, f: W => zahl(W, o => o.col) },
  { id: 'berg', st: 1, ic: 'hill', n: 'Forme einen Berg', d: 'Hebe den Boden hoch, bis ein Berg entsteht.', tipp: 'Öffne „Gelände“, wähle „Anheben“ und fahre mehrmals über dieselbe Stelle.', lernt: 'Höhen und Formen', z: 3, f: berg },
  { id: 'figur', st: 1, ic: 'shirt', n: 'Gestalte deine Figur', d: 'Baue eine eigene Figur und stelle sie in die Welt.', tipp: 'Tippe bei „Objekte“ unter „Figuren“ auf „Eigene Figur“. Dort wählst du Haare, Kleidung und Farben.', lernt: 'Kreativ gestalten', z: 1, f: W => zahl(W, o => o.m === FIG) },
  { id: 'bruecke', st: 2, ic: 'boat', n: 'Baue eine Brücke', d: 'Lass Wasser in deine Welt und baue eine Brücke darüber.', tipp: 'Wasser schaltest du unter „Welt“ ein. Suche dann bei „Objekte“ nach „Brücke“ und stelle zwei Teile hintereinander.', lernt: 'Planen in Schritten', z: 2, abs: 1, f: W => W.env.water == null ? 0 : zahl(W, o => wort(o, /brück|bruck|steg/) || (['bauteile', 'plattformen'].includes(it(o).k) && o.p[1] > Math.max(W.env.water, heightAt(W, o.p[0], o.p[2])) + .4)) },
  { id: 'muenzen', st: 2, ic: 'coin', n: 'Verstecke einen Schatz', d: 'Verteile fünf Münzen zum Einsammeln.', tipp: 'Suche bei „Objekte“ nach „Münze“. Münzen lassen sich im Spiel sofort einsammeln.', lernt: 'Spielziele erfinden', z: 5, f: W => hat(W, b => b.id === 'coin' || b.id === 'gem') },
  { id: 'nacht', st: 2, ic: 'star', n: 'Mach es Nacht', d: 'Ändere den Himmel und stelle drei Lampen auf.', tipp: 'Den Himmel findest du unter „Welt“. Suche bei „Objekte“ nach „Laterne“ oder „Lampe“.', lernt: 'Stimmung gestalten', z: 3, f: W => /nacht|abend|grusel|weltraum|all/.test(W.env.sky) ? zahl(W, o => wort(o, /latern|lampe|leucht|fackel|kerze|licht/)) : 0, abs: 1 },
  { id: 'schild', st: 2, ic: 'talk', n: 'Schreibe ein Schild', d: 'Stelle ein Schild auf und schreibe etwas darauf.', tipp: 'Suche bei „Objekte“ nach „Textschild“. Den Text änderst du unter „Auswahl“.', lernt: 'Schreiben mit Sinn', z: 1, f: W => zahl(W, o => o.m === 'sys/text' && (o.text || '').trim() && o.text !== 'Mein Text') },
  { id: 'gruppe', st: 2, ic: 'puzzle', n: 'Erfinde ein Fahrzeug', d: 'Setze Teile zusammen und mache daraus eine Gruppe.', tipp: 'Kreise deine Teile mit dem Lasso ein. Tippe dann auf „Gruppieren“.', lernt: 'Aus Teilen ein Ganzes', z: 1, f: W => zahl(W, o => Array.isArray(o.teile)) },
  { id: 'weg', st: 2, ic: 'route', n: 'Schick etwas auf die Reise', d: 'Lass ein Objekt auf einem Weg fahren, laufen oder fliegen.', tipp: 'Tippe ein Objekt an und wähle „Auf einem Weg bewegen“. Tippe dann die Punkte in die Welt.', lernt: 'Reihenfolgen verstehen', z: 1, f: W => hat(W, b => b.g === 'wege') },
  { id: 'spieler', st: 2, ic: 'jump', n: 'Lauf durch deine Welt', d: 'Wähle eine Spielfigur und probiere sie aus.', tipp: 'Tippe eine Figur an, dann auf „Ideen“ und „Jump’n’Run-Figur“. Drücke danach auf „Spielen“.', lernt: 'Ausprobieren', z: 1, abs: 1, spiel: 1, f: W => zahl(W, istSpieler) },
  { id: 'aufzug', st: 3, ic: 'lift', n: 'Baue einen Aufzug', d: 'Lass eine Plattform hoch und runter fahren.', tipp: 'Stelle eine Plattform auf, tippe auf „Fertiges Verhalten“ und suche unter „Bewegliche Teile“ den „Aufzug“.', lernt: 'Technik verstehen', z: 1, f: W => hat(W, b => b.id === 'lift') },
  { id: 'raetsel', st: 3, ic: 'door', n: 'Erfinde ein Rätsel', d: 'Baue eine Tür, die nur mit Schlüssel, Schalter oder Zahlenschloss aufgeht.', tipp: 'Gib einer Tür das Verhalten „Tür mit Schlüssel“ und verstecke einen Schlüssel.', lernt: 'Ursache und Wirkung', z: 1, f: W => hat(W, b => ['door', 'gate', 'lockdoor', 'leverdoor', 't_burgtor'].includes(b.id)) },
  { id: 'block', st: 3, ic: 'code', n: 'Programmiere selbst', d: 'Baue mit Blöcken ein eigenes kleines Programm.', tipp: 'Tippe ein Objekt an und öffne „Blöcke“. Nimm „Wenn das Spiel startet“ und hänge einen zweiten Block darunter.', lernt: 'Erstes Programmieren', z: 1, f: W => zahl(W, o => heads(o.bl).some(h => !h.data && h.next)) },
  { id: 'spiel', st: 3, ic: 'trophy', n: 'Mach ein ganzes Spiel', d: 'Dein Spiel braucht eine Spielfigur, fünf Münzen und ein Ziel. Dann gewinne es!', tipp: 'Suche nach „Zieltor“. Es bringt das Verhalten schon mit. Spiele, bis du gewonnen hast.', lernt: 'Alles verbinden', z: 1, abs: 1, spiel: 2, f: W => zahl(W, istSpieler) && hat(W, b => b.id === 'coin' || b.id === 'gem') >= 5 && hat(W, b => /goal/.test(b.id)) ? 1 : 0 }
];
export const AUFGABE = Object.fromEntries(AUFGABEN.map(a => [a.id, a]));
export const STUFE_N = { 1: 'Zum Anfangen', 2: 'Für Geübte', 3: 'Für Profis' };
/* Wie weit ist die Aufgabe? n0 = Stand beim Start */
export function stand(a, W, n0 = 0) { let n = 0; try { n = a.f(W); } catch (e) { console.warn('Aufgabe', a.id, e); } return Math.max(0, Math.min(a.z, a.abs ? n : n - n0)); }

/* Geführter Einstieg: Texte (auch für die aufgenommene Stimme) */
export const TOUR = {
  baum: 'Hallo, ich bin Klicki! Wir bauen zusammen. Tippe zuerst den Baum an.',
  setz: 'Super! Tippe jetzt in die Welt. Dort steht dann dein Baum.',
  figur: 'Ein schöner Baum! Jetzt brauchst du eine Figur. Tippe sie an.',
  setzf: 'Tippe auf die Wiese. Da soll deine Figur stehen.',
  spiel: 'Fertig zum Ausprobieren! Drücke oben auf Spielen.',
  fertig: 'Toll gemacht! Du kannst jetzt frei bauen oder dir eine Aufgabe aussuchen.'
};
export const LOB = ['Geschafft! Du hast ein neues Abzeichen.', 'Super gemacht! Das Abzeichen gehört dir.', 'Klasse! Aufgabe gelöst.'];
