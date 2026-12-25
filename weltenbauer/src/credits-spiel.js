/* Knopf „Credits“ im Startbild eines weitergegebenen Spiels */
import { spielHTML } from './credits.js';
import { ic } from './icons.js';
export function creditsKnopf(host) {
  const c = globalThis.WELT_KATALOG && globalThis.WELT_KATALOG.credits, pm = host.querySelector('.pm'); if (!c || !pm) return;
  const b = document.createElement('button'); b.className = 'btn sm cr-b'; b.innerHTML = `${ic('heart')}<span>Credits</span>`; pm.append(b);
  b.onclick = () => {
    const o = document.createElement('div'); o.className = 'cr-ov'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.innerHTML = `<div><button class="ib cr-x" aria-label="Schließen">${ic('x')}</button>${spielHTML(c)}</div>`; host.append(o);
    const zu = () => { o.remove(); removeEventListener('keydown', taste); b.focus({ preventScroll: true }); }, taste = e => { if (e.key === 'Escape') zu(); }; addEventListener('keydown', taste); const x = o.querySelector('.cr-x'); x.onclick = zu; x.focus({ preventScroll: true });
  };
}
