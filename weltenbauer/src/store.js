/* Speichern auf dem Gerät (IndexedDB) und Weitergabe als .welt-Datei (Zip mit world.json + eigene Modelle) */
import { zipSync, unzipSync, strToU8, strFromU8 } from 'fflate';
import { pack, unpack, uid, chainOf, relink, modelle, alleTeile } from './world.js';

let db = null; const mem = { worlds: new Map(), models: new Map() };
const tx = (st, mode, f) => new Promise((ok, no) => { const t = db.transaction(st, mode), r = f(t.objectStore(st)); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); t.onabort = () => no(t.error || new Error('Speicher voll')); });
export const Store = {
  persistent: true,
  open() { return new Promise(res => { try { const r = indexedDB.open('weltenbauer', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('worlds', { keyPath: 'id' }); r.result.createObjectStore('models', { keyPath: 'id' }); };
    r.onsuccess = () => { db = r.result; db.onversionchange = () => db.close(); try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { } res(); };
    r.onerror = r.onblocked = () => { this.persistent = false; res(); }; } catch (e) { this.persistent = false; res(); } }); },
  async put(W, touch = true) { if (touch) W.updated = Date.now(); const P = pack(W); if (db) await tx('worlds', 'readwrite', s => s.put(P)); else mem.worlds.set(P.id, P); },
  async get(id) { const P = db ? await tx('worlds', 'readonly', s => s.get(id)) : mem.worlds.get(id); return P ? unpack(P) : null; },
  async all() { const a = db ? await tx('worlds', 'readonly', s => s.getAll()) : [...mem.worlds.values()]; return a.map(({ id, name, genre, updated, thumb, objs, limit, area, own, sounds }) => ({ id, name, genre, updated, thumb, count: objs.length, limit, area, own: own || [], sounds: sounds || [] })).sort((a, b) => b.updated - a.updated); },
  async del(id) { if (db) await tx('worlds', 'readwrite', s => s.delete(id)); else mem.worlds.delete(id);
    const used = new Set((await this.all()).flatMap(w => [...w.own, ...w.sounds].map(o => o.id))); for (const m of await this.models()) if (!used.has(m.id)) await this.delModel(m.id); },
  async putModel(m) { if (db) await tx('models', 'readwrite', s => s.put(m)); else mem.models.set(m.id, m); },
  async getModel(id) { return db ? tx('models', 'readonly', s => s.get(id)) : mem.models.get(id); },
  async models() { return db ? tx('models', 'readonly', s => s.getAll()) : [...mem.models.values()]; },
  async sndKeys() { const k = db ? await tx('models', 'readonly', s => s.getAllKeys()) : [...mem.models.keys()]; return new Set(k.filter(x => x.startsWith('snd/'))); },
  async delModel(id) { if (db) await tx('models', 'readwrite', s => s.delete(id)); else mem.models.delete(id); }
};
export const Settings = { get(k, f) { try { const v = JSON.parse(localStorage.getItem('wb-' + k)); return v ?? f; } catch (e) { return f; } }, set(k, v) { try { localStorage.setItem('wb-' + k, JSON.stringify(v)); } catch (e) { } } };

/* Verknüpfte Level reisen mit (level/1.json …). Eigene Aufnahmen bleiben auf dem Gerät: Nur ihr Name steht in der Datei. */
export async function exportWelt(W) {
  const files = {}, L = await chainOf(W, id => Store.get(id));
  for (const [i, X] of L.entries()) {
    const used = modelle(X.objs), P = pack({ ...X, own: X.own.filter(o => used.has(o.id)) });
    for (const o of P.own) { const k = 'modelle/' + o.id.replace('own/', '') + '.glb'; if (files[k]) continue; const m = await Store.getModel(o.id); if (!m) throw new Error('Das eigene Modell „' + o.n + '“ fehlt auf diesem Gerät.'); files[k] = [new Uint8Array(m.glb), { level: 6 }]; }
    files[i ? 'level/' + i + '.json' : 'welt.json'] = [strToU8(JSON.stringify(P)), { level: 6 }];
  } return zipSync(files);
}
export async function importWelt(u8) {
  let total = 0, n = 0, z; try { z = unzipSync(u8, { filter: f => { total += f.originalSize; if (++n > 600 || total > 400e6) throw new Error('zu groß'); return f.name === 'welt.json' || /^level\/\d{1,2}\.json$/.test(f.name) || /^modelle\/[a-z0-9]+\.glb$/i.test(f.name); } }); } catch (e) { throw new Error('Die Datei lässt sich nicht öffnen. Ist es wirklich eine .welt-Datei?'); }
  if (!z['welt.json']) throw new Error('In der Datei fehlt die Welt.');
  const L = ['welt.json', ...Object.keys(z).filter(k => k.startsWith('level/')).sort((a, b) => parseInt(a.slice(6)) - parseInt(b.slice(6)))].map(k => unpack(JSON.parse(strFromU8(z[k])))), ids = {}, map = {}; for (const W of L) { const id = uid('w'); ids[W.id] = id; W.id = id; }
  for (const W of L) {
    for (const o of W.own) { const g = z['modelle/' + String(o.id).replace('own/', '') + '.glb']; if (!g) continue; if (!map[o.id]) { const id = 'own/' + uid('m'); map[o.id] = id; await Store.putModel({ id, n: o.n, s: o.s, tri: o.tri, glb: g.slice().buffer }); } o.id = map[o.id]; }
    W.own = W.own.filter(o => Object.values(map).includes(o.id)); for (const o of alleTeile(W.objs)) if (map[o.m]) o.m = map[o.m]; relink(W, ids);
  }
  for (const W of L.slice().reverse()) await Store.put(W); L[0].levels = L.length; return L[0];
}
export const fileName = (n, ext) => (n.replace(/[^\wäöüÄÖÜß -]+/g, '').trim() || 'Welt') + ext;
export function download(data, name, type) { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([data], { type })); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000); }
