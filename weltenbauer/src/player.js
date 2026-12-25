/* Eigenständiger Spieler für exportierte Spiele */
import { unpack, GENRES, clone } from './world.js';
import { loadCatalog, addOwn } from './models.js';
import { Runtime } from './runtime.js';
import { LOGO } from './icons.js';
import { noZoom } from './nozoom.js';
import { creditsKnopf } from './credits-spiel.js';
noZoom();
(async () => {
  const W = unpack(globalThis.WELT_DATA), LV = new Map([W, ...(globalThis.WELT_LEVEL || []).map(unpack)].map(X => [X.id, X])), host = document.getElementById('play'), esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]); await loadCatalog(); for (const X of LV.values()) addOwn(X.own); let rt = null;
  const menu = () => { if (rt) { rt.dispose(); rt = null; } host.innerHTML = `<div class="pm"><div class="lg">${LOGO}</div><small>klickwinkel apps</small><h1>${esc(W.name)}</h1><p>${W.genre === 'leer' ? '' : GENRES[W.genre].n}</p><button class="btn pri big">Start</button></div>`; host.querySelector('button').onclick = run; creditsKnopf(host); };
  const go = async (X, carry) => { if (rt) rt.dispose(); const N = LV.get(X.game.next); rt = globalThis.RT = new Runtime(host, { ...clone({ ...X, terrain: null }), terrain: X.terrain }, { exitText: 'Zum Start', carry, hasNext: !!N, onNext: c => go(N, c), onLevel: async (id, c) => { const Y = LV.get(id); if (!Y) return false; await go(Y, c); }, onAgain: () => go(X, carry), onExit: menu }); await rt.start(); }, run = () => go(W); menu();
})();
