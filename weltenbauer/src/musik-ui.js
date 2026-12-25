/* Musik auswählen und vorhören (Welt-Fenster). ▶/■ spielt ein Stück schon beim Bauen;
   es stoppt von selbst, sobald der Knopf nicht mehr zu sehen ist (Fenster zu, anderer Bereich, Spielen, Übersicht). */
import { LIEDER } from './musik.js';
import { vorhoeren, hoert } from './sound.js';
import { ic } from './icons.js';
const GRUPPEN = [['Klassiker', ['heiter', 'abenteuer', 'tempo', 'geheim']], ['Themenwelten', ['wald', 'burg', 'seemann', 'hafen', 'tiefsee', 'stadt', 'fabrik', 'dampflok', 'sterne', 'spuk', 'zuhause', 'zucker', 'halle']], ['Stimmungen', ['boss', 'rennfahrt', 'schlaf', 'sieg']]];
const eintrag = k => LIEDER[k] || { n: 'Keine', sym: '🔇' };
let uhr = 0;
const knopf = k => { const an = !!k && hoert() === k; return `<button class="ib mus-h${an ? ' on' : ''}" data-mus="${k}" aria-pressed="${an}" ${k ? '' : 'disabled'} aria-label="${eintrag(k).n} ${an ? 'anhalten' : 'anhören'}">${ic(an ? 'stop' : 'play')}</button>`; };
function zeigen() { for (const b of document.querySelectorAll('.mus-h')) { const k = b.dataset.mus, an = !!k && hoert() === k; if (b.classList.contains('on') === an) continue; const n = document.createElement('template'); n.innerHTML = knopf(k); b.replaceWith(n.content); } }
function umschalten(k) {
  vorhoeren(hoert() === k ? null : k); zeigen(); clearInterval(uhr);
  if (hoert()) uhr = setInterval(() => { if (![...document.querySelectorAll('.mus-h.on')].some(b => b.getClientRects().length)) vorhoeren(null); if (!hoert()) { clearInterval(uhr); zeigen(); } }, 250);
}
/* Knopf im Welt-Fenster (im Auswahlfenster läuft der Klick über onAct) */
document.addEventListener('click', e => { const b = e.target.closest('.mus-h'); if (b && b.closest('#pane')) {   /* im Fenster ist der Knopf hier schon ersetzt */ const k = b.dataset.mus; umschalten(k); const n = document.querySelector(`#pane .mus-h[data-mus="${k}"]`); n && n.focus({ preventScroll: true }); } });

export const musikFeld = k => `<div class="fld"><span>Musik</span><div class="musz"><button class="btn mus-wahl" data-a="musik" aria-label="Musik wählen, jetzt: ${eintrag(k).n}"><i>${eintrag(k).sym}</i><b>${eintrag(k).n}</b>${ic('down')}</button>${knopf(LIEDER[k] ? k : '')}</div></div>`;

/* Fenster mit allen Stücken. Liefert das gewählte Kürzel ('' = keine Musik) oder null */
export async function musikDlg(dlg, jetzt) {
  const zeile = k => `<div class="mus-z"><button class="mus-n${k === (jetzt || '') ? ' on' : ''}" data-d="w:${k}" aria-pressed="${k === (jetzt || '')}"><i>${eintrag(k).sym}</i><b>${eintrag(k).n}</b></button>${k ? knopf(k) : ''}</div>`;
  const da = new Set(GRUPPEN.flatMap(g => g[1])), mehr = Object.keys(LIEDER).filter(k => !da.has(k)), G = mehr.length ? [...GRUPPEN, ['Neu', mehr]] : GRUPPEN;
  const p = dlg(`<h2>🎵 Musik</h2><p class="hint">Tippe auf ▶ zum Anhören und auf den Namen zum Auswählen.</p><div class="mus-l">${zeile('')}</div>${G.map(([n, L]) => `<h3>${n}</h3><div class="mus-l">${L.filter(k => LIEDER[k]).map(zeile).join('')}</div>`).join('')}<p class="hint">Alle Stücke sind selbst komponiert (Klickwinkel).</p>`, { wide: true, onAct: async a => { if (a.startsWith('w:')) return { k: a.slice(2) }; } });
  const w = [...document.querySelectorAll('.dlg')].pop();
  w.addEventListener('click', e => { const b = e.target.closest('.mus-h'); if (b) { const k = b.dataset.mus; umschalten(k); w.querySelector(`.mus-h[data-mus="${k}"]`).focus({ preventScroll: true }); } });
  const on = w.querySelector('.mus-n.on'); if (on) { on.scrollIntoView({ block: 'nearest' }); on.focus({ preventScroll: true }); }
  try { const r = await p; return r ? r.k : null; } finally { vorhoeren(null); clearInterval(uhr); zeigen(); }
}
