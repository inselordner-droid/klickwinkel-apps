/* Eigenständiger Spieler für exportierte Spiele */
import { unpack, GENRES, clone } from './world.js';
import { loadCatalog, addOwn } from './models.js';
import { Runtime } from './runtime.js';
import { LOGO } from './icons.js';
import { noZoom } from './nozoom.js';
noZoom();
(async () => {
  const W = unpack(globalThis.WELT_DATA), host = document.getElementById('play'), esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]); await loadCatalog(); addOwn(W.own); let rt = null;
  const menu = () => { if (rt) { rt.dispose(); rt = null; } host.innerHTML = `<div class="pm"><div class="lg">${LOGO}</div><small>klickwinkel apps</small><h1>${esc(W.name)}</h1><p>${W.genre === 'leer' ? '' : GENRES[W.genre].n}</p><button class="btn pri big">Start</button></div>`; host.querySelector('button').onclick = run; };
  const run = async () => { if (rt) rt.dispose(); rt = globalThis.RT = new Runtime(host, { ...clone({ ...W, terrain: null }), terrain: W.terrain }, { exitText: 'Zum Start', onAgain: run, onExit: menu }); await rt.start(); }; menu();
})();
