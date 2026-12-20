/* Baut assets/katalog.json aus den Umwandlungs-Berichten (_work/<paket>.json) und den deutschen Namen. Aufruf: node tools/assets/katalog.mjs */
import fs from 'node:fs'; import { PACKS } from './packs.mjs'; import { eintrag } from './namen.mjs';
const W = new URL('./_work/', import.meta.url), lies = f => JSON.parse(fs.readFileSync(new URL(f, W))), items = [], packs = []; let uw = 0;
for (const p of PACKS) { const r = lies(p.id + '.json'), order = lies(`order-${p.id}.json`);
  packs.push({ id: p.id, name: p.name, autor: p.autor, lizenz: 'CC0 1.0', quelle: p.quelle, thumbs: `assets/${p.id}/thumbs.webp`, cols: 16, cell: 96 });
  for (const it of r.items) { const e = eintrag(p.id, it.base); if (e.unknown) uw++; const tex = Object.fromEntries(it.texNames.map(n => [n, r.textures[n].file]));
    items.push({ id: p.id + '/' + it.base, n: e.n, k: e.k, t: e.t, p: p.id, f: `assets/${p.id}/${it.base}.glb`, ...(it.texNames.length ? { tex } : {}), s: it.kind === 'rig' ? [.9, 1.8, .8] : it.s, tri: it.tri, i: order.indexOf(it.base), ...(it.kind === 'rig' ? { rig: 'held' } : {}) }); } }
const fehlt = items.filter(i => !fs.existsSync(new URL('../../' + i.f, import.meta.url)) || i.i < 0); if (fehlt.length) throw new Error('Datei fehlt: ' + fehlt.map(i => i.id));
fs.writeFileSync(new URL('../../assets/katalog.json', import.meta.url), JSON.stringify({ packs, items })); const k = {}; items.forEach(i => { k[i.k] = (k[i.k] || 0) + 1; }); console.log(items.length, 'Modelle', k, 'Wörter offen:', uw);
