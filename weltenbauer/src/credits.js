/* Credits: wem die 3D-Modelle, Klänge, Schriften und Bibliotheken zu verdanken sind.
   Zahlen kommen aus dem Katalog, alle anderen Angaben aus LIZENZEN.md. Läuft in der App und im weitergegebenen Spiel. */
import { Cat, thumbStyle } from './models.js';
import { ic } from './icons.js';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const CREDITS_KNOPF = 'Credits: 3D-Modelle und Ersteller';
const wer = p => p.id === 'proc' ? 'Klickwinkel' : p.autor;
const DANK = {
  'Kay Lousberg': 'Von Kay stammen viele Figuren, Häuser, Wälder und Burgen (KayKit). Vielen Dank, dass alle sie frei benutzen dürfen!',
  Kenney: 'Kenney hat unzählige Bausteine gebaut: von der Piratenbucht bis zum Weltall. Danke für dieses riesige Geschenk!',
  Klickwinkel: 'Eigens für diese App programmiert.',
  Quaternius: 'Von Quaternius stammen viele Tiere, die laufen, schwimmen und fliegen können. Danke, dass alle sie frei benutzen dürfen!',
  na3ee1: 'Der große Drache kommt von na3ee1. Vielen Dank!'
};
/* Beispielbilder: aus wenigen Bildbögen, damit auf Tablets nicht alle geladen werden */
const BSP = { Quaternius: ['zoo/horse', 'zoo/fox', 'zoo/cow', 'zoo/shark', 'zoo/dragon', 'zoo/fish3'], 'Kay Lousberg': ['figuren/knight', 'figuren/barbarian', 'figuren/mage', 'wald/tree_1_a_color1', 'wald/tree_2_a_color1', 'wald/rock_1_a_color1'], Kenney: ['piraten/ship-pirate-large', 'piraten/chest', 'piraten/cannon', 'natur2/tree_default', 'natur2/mushroom_red', 'natur2/canoe'], Klickwinkel: ['proc/baum-rund', 'proc/palme', 'proc/huhn', 'proc/vulkan', 'proc/blume-rot', 'proc/kristall-blau'] };
const link = p => p.quelle ? `<a href="${esc(p.quelle)}" target="_blank" rel="noopener">${esc(p.name)}</a>` : `<b>${esc(p.name)}</b>`;
const zahl = n => n === 1 ? '1 Modell' : n + ' Modelle';
/* Gruppen je Ersteller: [{ autor, n, packs: [{ …, n }] }], die größten zuerst, Eigenes am Ende */
export function ersteller(packs) {
  const G = new Map(); for (const p of packs) { if (!p.n) continue; const a = wer(p); G.has(a) || G.set(a, { autor: a, n: 0, packs: [] }); const g = G.get(a); g.n += p.n; g.packs.push(p); }
  return [...G.values()].sort((a, b) => (a.autor === 'Klickwinkel') - (b.autor === 'Klickwinkel') || b.n - a.n);
}
function bilder(g) {
  if (g.n < 3) return ''; /* ein Modell allein: kein eigener Bildbogen */
  let L = (BSP[g.autor] || []).map(i => Cat.by[i]).filter(i => i && i.i != null); if (!L.length) L = Cat.items.filter(i => i.p === g.packs[0].id && i.i != null).slice(0, 6);
  return L.length ? `<div class="cr-th" aria-hidden="true">${L.map(i => `<i style="${esc(thumbStyle(i))}"></i>`).join('')}</div>` : '';
}
const teil = (g, mitBild) => `<section class="cr-a"><h3>${esc(g.autor)}${g.autor === 'Klickwinkel' ? ' <small>eigene Modelle</small>' : ''}</h3><p class="cr-s">${zahl(g.n)} · ${g.packs.length === 1 ? '1 Paket' : g.packs.length + ' Pakete'}</p>${DANK[g.autor] ? `<p>${DANK[g.autor]}</p>` : ''}${mitBild ? bilder(g) : ''}<ul>${g.packs.map(p => `<li>${link(p)}<small>${zahl(p.n)}${p.lizenz ? ' · ' + esc(p.lizenz) : ' · eigene'}</small>${p.hinweis ? `<small>${esc(p.hinweis)}</small>` : ''}</li>`).join('')}</ul></section>`;
const TECHNIK = [['three.js (samt Lade-Modulen)', 'MIT'], ['Draco-Entpacker', 'Apache 2.0'], ['Blockly', 'Apache 2.0'], ['Rapier', 'Apache 2.0'], ['fflate', 'MIT'], ['jsQR', 'Apache 2.0'], ['qrcode-generator', 'MIT']];
const liste = L => `<ul>${L.map(([n, l]) => `<li><b>${n}</b><small>${l}</small></li>`).join('')}</ul>`;

/* Fenster in der App: alle Pakete */
export function creditsHTML() {
  const G = ersteller(Object.values(Cat.packs).map(p => ({ ...p, n: Cat.items.filter(i => i.p === p.id).length })));
  return `<h2>${ic('heart')} Credits</h2><p class="cr-d">Danke an alle, deren Arbeit in dieser App steckt. Ohne euch gäbe es diese Spielwelten nicht!</p><div class="cr">${G.map(g => teil(g, true)).join('')}
  <section class="cr-a"><h3>Eigene Figur</h3><p>Die Zusatzteile stammen aus den KayKit-Paketen (Kay Lousberg, CC0 1.0). Die übrigen Hüte, Kleider und Gegenstände sind für diese App selbst gebaut.</p></section>
  <section class="cr-a"><h3>Musik und Klänge</h3>${liste([['Musik', 'selbst komponiert, Klickwinkel'], ['Münze, Sprung, Blaster, Treffer', 'Kenney, Starter-Kits, CC0 1.0'], ['Vorlesestimme, Abzeichen-Klang, Plopp', 'mit ElevenLabs erzeugt, Stimme „Carlotta“'], ['Alle anderen Klänge', 'eigens für diese App berechnet, Klickwinkel']])}</section>
  <section class="cr-a"><h3>Schriften</h3>${liste([['Gabarito', 'SIL Open Font License 1.1'], ['Atkinson Hyperlegible', 'SIL Open Font License 1.1']])}</section>
  <section class="cr-a"><h3>Technik</h3>${liste(TECHNIK)}</section></div>
  <p class="hint">CC0 heißt: frei nutzbar, auch ohne Namensnennung. Wir nennen die Ersteller trotzdem, aus Dank. Bei CC BY (beim großen Drachen) muss der Ersteller genannt werden. Die Modelle wurden für die App verkleinert, einheitlich skaliert und deutsch benannt. Alle Einzelheiten: LIZENZEN.md im Projekt.</p>`;
}

/* „Wer hat das gemacht?“ zu einem Modell aus dem Katalog; leer, wenn es dazu nichts zu sagen gibt */
export function vonWem(it) {
  if (!it) return ''; if (it.id === 'fig/held') return 'Kay Lousberg (KayKit) und Klickwinkel';
  const p = Cat.packs[it.p]; return p ? wer(p) : '';
}
export const werHat = o => { const it = Cat.by[o.m], a = vonWem(it); return a ? `<p class="hint cr-v">3D-Modell von ${esc(a)}${it.p && Cat.packs[it.p] && it.p !== 'proc' ? ' · Paket „' + esc(Cat.packs[it.p].name) + '“' : ''}</p>` : ''; };

/* Für die Weitergabe: nur, was in DIESEM Spiel steckt (wird in die HTML-Datei geschrieben) */
export function creditsSpiel(ids) {
  const n = {}; let figur = false, eigene = 0;
  for (const i of new Set(ids)) { if (i.startsWith('own/')) { eigene++; continue; } if (i === 'fig/held' || i === 'fig/teile') { figur = true; continue; } const it = Cat.by[i]; if (it && it.p && Cat.packs[it.p]) n[it.p] = (n[it.p] || 0) + 1; }
  return { packs: Object.entries(n).map(([id, k]) => { const { name, autor, lizenz, quelle, hinweis } = Cat.packs[id]; return { id, name, autor, lizenz, quelle, hinweis, n: k }; }), figur, eigene };
}
export function spielHTML(c) {
  const G = ersteller(c.packs);
  return `<h2>${ic('heart')} Credits</h2><p class="cr-d">Danke an alle, deren Arbeit in diesem Spiel steckt!</p><div class="cr">${G.map(g => teil(g, false)).join('')}${c.figur ? '<section class="cr-a"><h3>Eigene Figur</h3><p>Teile von Kay Lousberg (KayKit, CC0 1.0) und selbst gebaute Teile (Klickwinkel).</p></section>' : ''}${c.eigene ? `<section class="cr-a"><h3>Eigene Modelle</h3><p>${zahl(c.eigene)} hat der Erbauer dieses Spiels selbst geladen.</p></section>` : ''}
  <section class="cr-a"><h3>Gebaut mit</h3>${liste([['3D WELTENBAUER', 'Klickwinkel'], ['Musik', 'selbst komponiert, Klickwinkel'], ['Münze, Sprung, Blaster, Treffer', 'Kenney, CC0 1.0'], ['Alle anderen Klänge', 'Klickwinkel'], ['Gabarito, Atkinson Hyperlegible', 'SIL Open Font License 1.1'], ['three.js', 'MIT'], ['Rapier', 'Apache 2.0'], ['fflate', 'MIT']])}</section></div>`;
}
