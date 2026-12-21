/* Blöcke beim Spielen zeigen: Der Block, der gerade läuft, leuchtet. Dazu die Fehlerhinweise der Welt. */
import { viewBlocks } from './blocks.js';
import { heads } from './blockdefs.js';
import { ic } from './icons.js';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export function openLive(rt, { hints = [], id = null, onClose } = {}) {
  const W = rt.W, box = document.createElement('div'); box.className = 'rt-live';
  const O = W.objs.filter(o => heads(o.bl).length), tot = {}, c = {}; for (const o of O) tot[o.name] = (tot[o.name] || 0) + 1;
  const L = [...(heads(W.bl).length ? [['@welt', 'Ganze Welt', W.bl]] : []), ...O.map(o => { c[o.name] = (c[o.name] || 0) + 1; return [o.id, o.name + (tot[o.name] > 1 ? ' ' + c[o.name] : ''), o.bl]; }).sort((a, b) => a[1].localeCompare(b[1], 'de', { numeric: true }))];
  box.innerHTML = `<div class="lvh"><select class="inp" aria-label="Blöcke von">${L.map(l => `<option value="${esc(l[0])}">${esc(l[1])}</option>`).join('') || '<option>Keine Blöcke</option>'}</select>${hints.length ? `<button class="ib lvw" aria-label="${hints.length} Hinweise" aria-expanded="false">${ic('warn')}<b>${hints.length}</b></button>` : ''}<button class="ib lvx" aria-label="Blöcke schließen">${ic('x')}</button></div>${hints.length ? `<div class="lvt">${hints.map((h, i) => `<button data-i="${i}">${ic('warn')}<span>${esc(h.t)}</span></button>`).join('')}</div>` : ''}<div class="lvb"></div>`;
  rt.ui.append(box); rt.ui.classList.add('live'); for (const k of ['pointerdown', 'touchstart', 'wheel', 'keydown']) box.addEventListener(k, e => e.stopPropagation(), { passive: true });
  const sel = box.querySelector('select'), find = i => L.find(l => l[0] === i), first = find(id) || find(rt.player && rt.player.o.id) || L[0]; let cur = first, hit = new Map();
  if (first) sel.value = first[0]; const v = viewBlocks(box.querySelector('.lvb'), { world: W, bl: first && first[2] });
  const mine = e => cur && (e.world ? cur[0] === '@welt' : e.o.id === cur[0] || (e.isClone && e.o.bl === cur[2]));
  rt.interp.trace = (b, e) => { if (mine(e)) hit.set(b.id, performance.now()); };
  const tick = () => { if (rt.gone || !box.isConnected) return close(); const now = performance.now(), ids = new Set(); if (rt.state === 'play') { for (const t of rt.interp.threads) if (!t.done && t.cur && mine(t.ent)) ids.add(t.cur); } for (const [k, t] of hit) if (now - t < 380) ids.add(k); else hit.delete(k); v.glow(ids); };
  const tm = setInterval(tick, 80); let done = false;
  const go = i => { const l = find(i); if (!l) return; cur = l; sel.value = i; hit.clear(); v.load(l[2]); };
  sel.addEventListener('change', () => { go(sel.value); sel.blur(); });
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('lvx')) { close(); onClose && onClose(); } else if (b.classList.contains('lvw')) { b.setAttribute('aria-expanded', box.classList.toggle('hin')); } else if (b.dataset.i) { const h = hints[+b.dataset.i]; box.classList.remove('hin'); if (h.id) { go(h.id); if (h.b) setTimeout(() => v.mark(h.b), 60); } } });
  function close() { if (done) return; done = true; clearInterval(tm); rt.interp.trace = null; v.dispose(); box.remove(); rt.ui && rt.ui.classList.remove('live'); }
  return { close, get id() { return cur && cur[0]; }, box, v };
}
