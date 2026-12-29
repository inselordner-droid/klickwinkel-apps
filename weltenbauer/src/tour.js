/* Klicki führt: Hinweisblase für den geführten Einstieg und für die laufende Aufgabe */
import { ic } from './icons.js';
import { lies, still } from './vorlesen.js';
let el = null, puls = null, wach = 0;
export function zeige(wo) { clearInterval(wach); if (puls) puls.classList.remove('puls'); puls = null; if (!wo) return; const f = () => { const e = wo(); if (e === puls) return; if (puls) puls.classList.remove('puls'); puls = e; if (e) { e.classList.add('puls'); const g = e.closest('.grid'); if (g) g.scrollTop = Math.max(0, e.offsetTop - g.offsetTop - Math.max(4, Math.min(60, (g.clientHeight - e.offsetHeight) / 2))); } }; f(); wach = setInterval(f, 350); }
/* knoepfe: [[Schlüssel, Text, Icon, Hauptknopf]] */
export function blase(text, { knoepfe = [], stand = '', titel = '', wo, on, sprich = false, klein = false } = {}) {
  if (!el || !el.isConnected) { el = document.createElement('aside'); document.body.append(el); el.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; if (b.dataset.t === 'vor') { lies(el._v, b); return; } el._on && el._on(b.dataset.t); }); }
  el._on = on; el._v = text; el.className = 'tour' + (klein ? ' klein' : ''); el.setAttribute('aria-live', 'polite'); el.setAttribute('aria-label', 'Klicki hilft');
  el.innerHTML = `<img src="assets/klickwinkel/klicki.webp" alt="" width="288" height="288"><div class="tt">${titel ? `<b>${titel}</b>` : ''}<p>${text}</p>${stand}</div><div class="tk1"><button class="ib sm" data-t="vor" aria-label="Vorlesen">${ic('laut')}</button>${knoepfe.map(([k, t, i, p]) => `<button class="btn sm${p ? ' pri' : ''}" data-t="${k}">${i ? ic(i) : ''}<span>${t}</span></button>`).join('')}</div>`;
  zeige(wo); if (sprich) lies(text, el.querySelector('[data-t=vor]')); return el;
}
export function weg() { zeige(null); if (el) { el.remove(); el = null; still(); } }
export const offen = () => !!(el && el.isConnected);
