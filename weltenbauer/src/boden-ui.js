/* Fenster „Gelände“: Bodenauswahl mit echten Bildern, nach Themenwelten sortiert, dazu Lava-Knopf und „Ganzen Boden füllen“.
   Nur HTML als Text; geklickt wird über data-a in main.js (bth, gr, lavap, bfill) und data-c="lheiss". */
import { GROUNDS, LAVA } from './world.js';
import { lavaHeiss, lavaBlock } from './lava.js';
import { THEMEN } from './models.js';
import { bodenBlatt, SPALTEN } from './boden-muster.js';
let welt = '', da = 0;
const bild = i => `<i class="bo" style="background-position:${(i % SPALTEN) / (SPALTEN - 1) * 100}% ${(i / SPALTEN | 0) / (Math.ceil(GROUNDS.length / SPALTEN) - 1) * 100}%"></i>`;
/* alle Muster sind ein einziges Bild als CSS-Variable; vor dem ersten Bemalen steckt nur die Lava darin, das geht schneller */
const bereit = voll => { const n = voll ? 2 : 1; if (da >= n) return; da = n; const r = document.documentElement.style; r.setProperty('--boden', `url(${bodenBlatt(voll ? null : LAVA)})`); r.setProperty('--bodeng', `${SPALTEN * 100}% ${Math.ceil(GROUNDS.length / SPALTEN) * 100}%`); };
/* weiche Trennstellen, damit lange Namen auf schmalen Kacheln sauber umbrechen */
const trenn = n => n.replace(/(?<=\p{L}{3})(wiese|boden|wald|stein|pflaster|platten?|grund|sand|planken|strand|streifen|schotter|steig|staub|erde|parkett|guss|brett|rasen|blech)(?=\p{L}*)/gu, '\u00AD$1');
const nur = f => GROUNDS.map((g, i) => i).filter(f);
export const bodenWelt = k => { if (k != null) welt = k; return welt; };
/* eigene Zeile, nur beim Bemalen: Lava und Füllen */
export function bodenKnoepfe(b, W) {
  const mal = b.mode === 'farbe'; if (!mal) return ''; bereit(true); const an = b.ground === LAVA, hat = an || W.terrain.c.includes(LAVA) || lavaBlock(W);
  return `<div class="bkn zwei"><button data-a="lavap" class="${an ? 'on' : ''}" aria-pressed="${an}">${bild(LAVA)}<b>Lava malen</b></button><button data-a="bfill">${bild(b.ground)}<b>Ganzen Boden füllen</b></button></div>${hat ? `<label class="chk lhs"><input type="checkbox" data-c="lheiss" ${lavaHeiss(W) ? 'checked' : ''}><span>Lava ist heiß (kostet ein Herz)</span></label>` : ''}`;
}
export function bodenAuswahl(b, esc) {
  bereit(true); const kachel = i => `<button data-a="gr" data-i="${i}" class="${b.ground === i ? 'on' : ''}" aria-pressed="${b.ground === i}">${bild(i)}<span>${esc(trenn(GROUNDS[i][0]))}</span></button>`, reihe = (n, L) => (n ? `<h4>${n}</h4>` : '') + L.map(kachel).join(''), K = Object.keys(THEMEN).filter(t => GROUNDS.some(g => g[2].includes(t)));
  const L = welt === '' ? reihe('Grundfarben', nur(i => !GROUNDS[i][2].length)) + K.map(t => { const q = nur(i => GROUNDS[i][2][0] === t); return q.length ? reihe(THEMEN[t], q) : ''; }).join('') : reihe('', nur(i => welt === '-' ? !GROUNDS[i][2].length : GROUNDS[i][2].includes(welt)));
  const knopf = (k, n, x) => `<button data-a="bth" data-k="${k}" aria-pressed="${welt === k}" class="${welt === k ? 'on' : ''}">${x}<span>${n}</span></button>`;
  return `<div class="bws" role="group" aria-label="Themenwelt">${knopf('', 'Alle', '<i style="background-image:url(assets/themen/alle.webp)"></i>')}${knopf('-', 'Farben', bild(0))}${K.map(t => knopf(t, THEMEN[t], `<i style="background-image:url(assets/themen/${t}.webp)"></i>`)).join('')}</div><div class="grounds">${L}</div>`;
}
