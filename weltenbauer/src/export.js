/* Fertiges Spiel als eine einzige HTML-Datei: Spieler-Programm + Welt + nur die benutzten Modelle */
import { pack } from './world.js';
import { Cat } from './models.js';
import { Store } from './store.js';
const b64 = async blob => new Promise((y, n) => { const r = new FileReader(); r.onload = () => y(r.result); r.onerror = n; r.readAsDataURL(blob); });
const safe = s => s.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
export async function exportHTML(W) {
  const ids = [...new Set(W.objs.map(o => o.m))], items = ids.map(i => Cat.by[i]).filter(i => i && i.f); if (JSON.stringify(W.objs).includes('"p_fps"')) for (const k of ['blaster', 'repeater']) { const g = Cat.items.find(i => i.k === 'waffen' && i.id.endsWith(k)); if (g && !items.includes(g)) items.push(g); }
  const files = new Set(); for (const i of items) { files.add(i.f); for (const t of Object.values(i.tex || {})) files.add(t); if (i.rig) files.add('assets/figuren/anim-' + i.rig + '.glb'); } for (const s of ['coin', 'jump', 'break', 'blaster', 'enemy_hurt', 'boom', 'cheer', 'door', 'power', 'splash', 'warp', 'boost']) files.add('assets/klang/' + s + '.mp3');
  const F = {}; await Promise.all([...files].map(async f => { const r = await fetch(f); if (!r.ok) { if (f.endsWith('.mp3')) return; throw new Error('Datei fehlt: ' + f); } F[f] = await b64(await r.blob()); })); for (const i of ids.filter(i => i.startsWith('own/'))) { const m = await Store.getModel(i); if (!m) throw new Error('Ein eigenes Modell fehlt.'); F[i] = await b64(new Blob([m.glb])); }
  const [js, css] = await Promise.all(['app/player.js', 'app/player.css'].map(async f => { const r = await fetch(f); if (!r.ok) throw new Error('Spieler-Programm fehlt'); return r.text(); })); const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const P = pack({ ...W, cam: undefined, limit: null }), k = { packs: [], items: items.map(({ q, ...i }) => i) }; void ids;
  return `<!DOCTYPE html><!-- Gebaut mit Klickwinkel 3D WELTENBAUER. Enthält three.js (MIT, three.js authors) und Rapier (Apache 2.0, Dimforge); Modelle von Kay Lousberg und Kenney (CC0); Schriften unter SIL OFL 1.1. --><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${esc(W.name)} · 3D WELTENBAUER</title><style>${css}</style></head><body data-scr="play"><div id="play"></div><script>globalThis.WELT_KATALOG=${safe(JSON.stringify(k))};globalThis.WELT_FILES=${safe(JSON.stringify(F))};globalThis.WELT_DATA=${safe(JSON.stringify(P))};</script><script>${safe(js)}</script></body></html>`;
}
