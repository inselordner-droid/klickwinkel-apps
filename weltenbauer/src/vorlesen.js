/* Vorlesen: feste Texte mit aufgenommener Stimme, alles andere mit der Stimme des Geräts.
   Es werden nur Stimmen benutzt, die auf dem Gerät liegen: Kein Text wird zum Vorlesen ins Internet geschickt. */
import { AUFGABEN, TOUR, LOB } from './aufgaben.js';
const ohneBild = t => t.replace(/[\p{Extended_Pictographic}\u25a0-\u27bf\ufe0f]/gu, ' ');
const url = p => new URL(p, document.baseURI).href, glatt = t => String(t || '').replace(/\s+/g, ' ').trim();
const AUF = new Map([...Object.entries(TOUR).map(([k, t]) => [t, 'tour-' + k]), ...LOB.map((t, i) => [t, 'lob-' + i]), ...AUFGABEN.flatMap(a => [[a.n + '. ' + a.d, a.id], ['Tipp: ' + a.tipp, a.id + '-t']])]);
let ton = null, nr = 0;
const stimmen = () => new Promise(r => { const s = globalThis.speechSynthesis; if (!s) return r([]); const L = s.getVoices(); if (L.length) return r(L); let f = 0; const fin = () => { if (!f++) r(s.getVoices()); }; s.addEventListener('voiceschanged', fin, { once: true }); setTimeout(fin, 700); });
export async function stimme() { const L = (await stimmen()).filter(v => /^de/i.test(v.lang) && v.localService !== false); return L.find(v => /premium|enhanced|erweitert/i.test(v.name)) || L.find(v => /anna|petra|helena/i.test(v.name)) || L[0] || null; }
export function still() { nr++; if (ton) { ton.pause(); ton = null; } try { globalThis.speechSynthesis && speechSynthesis.cancel(); } catch (e) { } document.querySelectorAll('.spricht').forEach(e => e.classList.remove('spricht')); }
/* Liest vor und meldet, ob es ging. el bekommt solange die Klasse „spricht“. */
export async function lies(texte, el) {
  still(); const ich = nr, L = (Array.isArray(texte) ? texte : [texte]).map(glatt).filter(Boolean); if (!L.length) return true; if (el) el.classList.add('spricht'); let ok = true;
  for (const t of L) { if (ich !== nr) return true; const f = AUF.get(t); if (f && await spiel(f, ich)) continue; if (ich !== nr) return true; ok = await sag(t, ich) && ok; }
  if (el && ich === nr) el.classList.remove('spricht'); return ok;
}
const spiel = (f, ich) => new Promise(r => { const a = ton = new Audio(url('assets/stimme/' + f + '.mp3')); a.onended = () => r(true); a.onerror = () => r(false); a.onpause = () => { if (ich !== nr) r(true); }; const p = a.play(); if (p) p.catch(() => r(ich !== nr)); });
async function sag(t, ich) {
  const v = await stimme(); if (ich !== nr) return true; if (!v) return false;
  /* lange Texte in Sätze teilen: manche Geräte brechen sonst nach 15 Sekunden ab */
  for (const s of ohneBild(t).match(/[^.!?]+[.!?]*\s*/g) || [t]) { if (ich !== nr) return true; await new Promise(r => { const u = new SpeechSynthesisUtterance(s.replace(/[„“’]/g, m => m === '’' ? "'" : '')); u.voice = v; u.lang = v.lang; u.rate = .92; let z = setTimeout(r, 1500 + s.length * 160); u.onend = u.onerror = () => { clearTimeout(z); r(); }; speechSynthesis.speak(u); }); } return true;
}
/* ---- Zeigen und Hören: solange an, wird alles Angetippte vorgelesen statt ausgelöst ---- */
let ab = null; export const hoertZu = () => !!ab;
const ZIEL = '.blocklyDraggable,.blocklyToolboxCategoryContainer,.blocklyToolboxCategory,button,label,summary,select,textarea,input,h1,h2,h3,h4,p,li,.chip,.tn,td,th';
export function textVon(e, block) {
  const b = e.closest('.blocklyDraggable'); if (b) return block && block(b) || glatt(b.textContent);
  const z = e.closest(ZIEL); if (!z) return ''; if (z.matches('input,textarea')) return glatt(z.getAttribute('aria-label') || z.placeholder || (z.closest('label') || z).textContent) + (z.type !== 'password' && z.value && !/checkbox|radio/.test(z.type) ? ': ' + z.value : ''); if (z.matches('select')) return glatt(((z.closest('label') || {}).firstElementChild || {}).textContent) + ': ' + glatt((z.selectedOptions[0] || {}).textContent);
  if (z.matches('label') && z.querySelector('select')) return textVon(z.querySelector('select'));
  const T = [...z.querySelectorAll('b,small,span')].filter(x => !x.querySelector('b,small,span') && x.offsetParent !== null).map(x => glatt(x.textContent)).filter(Boolean); const s = z.matches('button') && T.length > 1 ? T.join('. ') : glatt(z.innerText || z.textContent); return /[a-zäöü0-9]/i.test(s) ? s : glatt(z.getAttribute('aria-label') || z.title || s);
}
export function zuhoeren(an, { block, ende, geht } = {}) {
  if (ab) { ab.abort(); ab = null; still(); document.body.classList.remove('hoert'); document.querySelector('.hoerb')?.remove(); } if (!an) { ende && ende(); return; }
  ab = new AbortController(); const o = { capture: true, signal: ab.signal }; document.body.classList.add('hoert'); const bar = document.createElement('div'); bar.className = 'hoerb'; bar.setAttribute('role', 'status'); bar.innerHTML = '<span>Tippe etwas an. Ich lese es dir vor.</span><button class="btn pri sm" type="button">Fertig</button>'; document.body.append(bar);
  const frei = e => bar.contains(e.target); let sx = 0, sy = 0; const stop = e => { if (!frei(e)) e.stopImmediatePropagation(); };
  bar.lastChild.addEventListener('click', () => zuhoeren(false, { ende }));
  for (const t of ['pointermove', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'dblclick', 'contextmenu', 'change', 'input']) window.addEventListener(t, stop, o);
  window.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; stop(e); }, o); window.addEventListener('click', e => { if (!frei(e)) { stop(e); e.preventDefault(); } }, o);
  window.addEventListener('keydown', e => { if (e.key === 'Escape') { stop(e); zuhoeren(false, { ende }); } else if ((e.key === 'Enter' || e.key === ' ') && !frei(e)) { stop(e); e.preventDefault(); sage(e.target); } }, o);
  window.addEventListener('pointerup', e => { if (frei(e)) return; stop(e); if (Math.hypot(e.clientX - sx, e.clientY - sy) < 12) sage(e.target); }, o);
  const sage = async e => { const t = textVon(e, block); if (!t) return; if (!await lies(t, e.closest(ZIEL)) && geht) geht(); };
}
