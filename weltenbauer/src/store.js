/* Speichern auf dem Gerät (IndexedDB) und Weitergabe als .welt-Datei (Zip mit world.json + eigene Modelle) */
import { zipSync, unzipSync, strToU8, strFromU8 } from 'fflate';
import { pack, unpack, uid } from './world.js';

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
  async all() { const a = db ? await tx('worlds', 'readonly', s => s.getAll()) : [...mem.worlds.values()]; return a.map(({ id, name, genre, updated, thumb, objs, limit, area, own }) => ({ id, name, genre, updated, thumb, count: objs.length, limit, area, own: own || [] })).sort((a, b) => b.updated - a.updated); },
  async del(id) { if (db) await tx('worlds', 'readwrite', s => s.delete(id)); else mem.worlds.delete(id);
    const used = new Set((await this.all()).flatMap(w => w.own.map(o => o.id))); for (const m of await this.models()) if (!used.has(m.id)) await this.delModel(m.id); },
  async putModel(m) { if (db) await tx('models', 'readwrite', s => s.put(m)); else mem.models.set(m.id, m); },
  async getModel(id) { return db ? tx('models', 'readonly', s => s.get(id)) : mem.models.get(id); },
  async models() { return db ? tx('models', 'readonly', s => s.getAll()) : [...mem.models.values()]; },
  async delModel(id) { if (db) await tx('models', 'readwrite', s => s.delete(id)); else mem.models.delete(id); }
};
export const Settings = { get(k, f) { try { const v = JSON.parse(localStorage.getItem('wb-' + k)); return v ?? f; } catch (e) { return f; } }, set(k, v) { try { localStorage.setItem('wb-' + k, JSON.stringify(v)); } catch (e) { } } };

export async function exportWelt(W) {
  const used = new Set(W.objs.map(o => o.m)), files = {}, P = pack({ ...W, own: W.own.filter(o => used.has(o.id)) });
  for (const o of P.own) { const m = await Store.getModel(o.id); if (!m) throw new Error('Das eigene Modell „' + o.n + '“ fehlt auf diesem Gerät.'); files['modelle/' + o.id.replace('own/', '') + '.glb'] = [new Uint8Array(m.glb), { level: 6 }]; }
  files['welt.json'] = [strToU8(JSON.stringify(P)), { level: 6 }]; return zipSync(files);
}
export async function importWelt(u8) {
  let total = 0, n = 0, z; try { z = unzipSync(u8, { filter: f => { total += f.originalSize; if (++n > 600 || total > 400e6) throw new Error('zu groß'); return f.name === 'welt.json' || /^modelle\/[a-z0-9]+\.glb$/i.test(f.name); } }); } catch (e) { throw new Error('Die Datei lässt sich nicht öffnen. Ist es wirklich eine .welt-Datei?'); }
  if (!z['welt.json']) throw new Error('In der Datei fehlt die Welt.');
  const W = unpack(JSON.parse(strFromU8(z['welt.json']))); W.id = uid('w');
  const map = {}; for (const o of W.own) { const g = z['modelle/' + String(o.id).replace('own/', '') + '.glb']; if (!g) continue; const id = 'own/' + uid('m'); map[o.id] = id; await Store.putModel({ id, n: o.n, s: o.s, tri: o.tri, glb: g.slice().buffer }); o.id = id; }
  W.own = W.own.filter(o => Object.values(map).includes(o.id)); for (const o of W.objs) if (map[o.m]) o.m = map[o.m];
  await Store.put(W); return W;
}
export const fileName = (n, ext) => (n.replace(/[^\wäöüÄÖÜß -]+/g, '').trim() || 'Welt') + ext;
export function download(data, name, type) { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([data], { type })); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000); }
