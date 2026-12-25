/* 3D WELTENBAUER · Gemeinsam bauen. Ein Gerät ist Gastgeber (hat die Welt), die anderen verbinden sich direkt mit ihm.
   Änderungen gehen als kleine Unterschiede (Objekte, Einstellungen, Gelände) hin und her. Der Gastgeber prüft Grenzen
   und verteilt alles weiter. Eigene Modelle werden einmal mitgeschickt. */
import { Peer, b64, unb64 } from './rtc.js';
import { pack, unpack, limits, uid, modelle, zahl } from './world.js';
import { Store } from './store.js';

const SKIP = new Set(['id', 'name', 'thumb', 'limit', 'objs', 'terrain']);

/* Unterschied zwischen zwei Editor-Ständen (snap) */
export function diff(a, b, terr, W) {
  const d = {}; if (a.o !== b.o) { const A = new Map(JSON.parse(a.o).map(o => [o.id, JSON.stringify(o)])), B = JSON.parse(b.o), set = [], del = []; const ids = new Set(); for (const o of B) { ids.add(o.id); const s = JSON.stringify(o); if (A.get(o.id) !== s) set.push(o); } for (const id of A.keys()) if (!ids.has(id)) del.push(id); if (set.length) d.set = set; if (del.length) d.del = del; }
  if (a.r !== b.r) { const A = JSON.parse(a.r), B = JSON.parse(b.r), r = {}; let n = 0; for (const k in B) if (!SKIP.has(k) && JSON.stringify(A[k]) !== JSON.stringify(B[k])) { r[k] = B[k]; n++; } if (n) d.r = r; }
  if (terr) Object.assign(d, terr);
  return Object.keys(d).length ? d : null;
}
/* Unterschied auf eine Welt anwenden. Gibt zurück, was sich geändert hat. */
export function apply(W, d, t0) {
  const info = { objs: false, env: false, ground: false, ids: new Set() };
  if (d.r) for (const k in d.r) { if (SKIP.has(k)) continue; W[k] = d.r[k]; if (k === 'env') info.env = true; if (k === 'area') info.ground = true; }
  if (d.terr) { const P = pack(W); P.terrain = d.terr; try { W.terrain = unpack(P).terrain; info.ground = true; } catch (e) { /* kaputtes Gelände: übergehen */ } }
  if (d.tc) { const t = W.terrain; if (t.w === d.tc.w && t.d === d.tc.d) { for (const T of [t].concat(t0 && t0.w === t.w && t0.d === t.d ? [t0] : [])) { const h = d.tc.h, c = d.tc.c; for (let i = 0; i < h.length; i += 2) if (h[i] >= 0 && h[i] < T.h.length) T.h[h[i]] = h[i + 1] / 100; for (let i = 0; i < c.length; i += 2) if (c[i] >= 0 && c[i] < T.c.length) T.c[c[i]] = c[i + 1]; } info.ground = true; } }
  if (d.del && d.del.length) { const x = new Set(d.del); W.objs = W.objs.filter(o => !x.has(o.id)); info.objs = true; d.del.forEach(i => info.ids.add(i)); }
  if (d.set) for (const o of d.set) { if (!o || typeof o.id !== 'string' || typeof o.m !== 'string') continue; const i = W.objs.findIndex(q => q.id === o.id); if (i >= 0) W.objs[i] = o; else W.objs.push(o); info.objs = true; info.ids.add(o.id); }
  return info;
}

const copyT = t => ({ w: t.w, d: t.d, h: t.h.slice(), c: t.c.slice() });
/* Gelände: nur die geänderten Punkte gegenüber dem letzten abgeglichenen Stand (t0) */
export function terrDiff(W, t0) {
  const t = W.terrain; if (!t0 || t0.w !== t.w || t0.d !== t.d) return { terr: pack(W).terrain };
  const h = [], c = []; for (let i = 0; i < t.h.length; i++) { const v = Math.round(t.h[i] * 100); if (v !== Math.round(t0.h[i] * 100)) h.push(i, v); if (t.c[i] !== t0.c[i]) c.push(i, t.c[i]); }
  if (h.length > t.h.length) return { terr: pack(W).terrain }; return h.length || c.length ? { tc: { w: t.w, d: t.d, h, c } } : null;
}

/* Sitzung. role: 'host' | 'guest'. H: { W() aktuelle Welt, applied(d) nach fremder Änderung, joined(W) Gast hat Welt, lost(), who(names), toast(t), model(it) } */
export class Collab {
  /* eigene Änderung aus dem Editor: Unterschied bilden und verschicken */
  edit(a, b, terrDirty, W) { let tr = null; if (terrDirty) { tr = terrDiff(W, this.t0); this.t0 = copyT(W.terrain); } const d = diff(a, b, tr, W); if (d) this.local(d); return d; }
  /* fremde Änderung übernehmen */
  take(W, d) { const info = apply(W, d, this.t0); if (d.terr || !this.t0) this.t0 = copyT(W.terrain); return info; }
  constructor(role, H, name) { this.role = role; this.H = H; this.name = name || (role === 'host' ? 'Gastgeber' : 'Gast'); this.peers = new Map(); this.sent = new Set(); this.chain = Promise.resolve(); this.open = true; }
  get names() { return [this.role === 'host' ? this.name : this.hostName || 'Gastgeber', ...[...this.peers.values()].map(p => p.name).filter(Boolean)]; }
  /* ---- Gastgeber ---- */
  async invite() { const p = new Peer(), code = await p.offer(); return { peer: p, code }; }
  async connect(p, answer, ms = 15000) {
    await p.accept(answer); if (!await p.wait(ms)) { p.end(); return false; }
    const info = { name: '' }; this.peers.set(p, info); p.onmsg = m => this.queue(() => this.fromGuest(p, info, m)); p.onclose = () => { if (!this.peers.has(p)) return; this.peers.delete(p); if (this.open) { this.H.toast((info.name || 'Ein Gerät') + ' ist nicht mehr verbunden.'); this.who(); } };
    const W = this.H.W(), used = modelle(W.objs); if (!this.t0) this.t0 = copyT(W.terrain); for (const it of W.own || []) if (used.has(it.id)) await this.model(it, [p]);
    p.send({ t: 'welt', W: pack(W), host: this.name }); return true;
  }
  async fromGuest(p, info, m) {
    if (m.t === 'hi') { info.name = String(m.name || 'Gast').slice(0, 24); this.H.toast(info.name + ' baut jetzt mit.'); this.who(); return; }
    if (m.t === 'model') { await this.store(m); this.sent.add(m.it.id); for (const q of this.peers.keys()) if (q !== p) q.send(m); return; }
    if (m.t !== 'd' || !m.d) return; const d = m.d, W = this.H.W(); if (d.r) delete d.r.limit;
    /* Grenze für die Anzahl der Objekte */
    if (d.set) { const have = new Set(W.objs.map(o => o.id)), gone = new Set(d.del || []), max = limits(W).maxObj; let n = zahl(W.objs.filter(o => !gone.has(o.id))); const keep = [], no = []; for (const o of d.set) { const k = Array.isArray(o.teile) ? zahl([o]) : 1; if (have.has(o.id)) keep.push(o); else if (n + k <= max) { keep.push(o); n += k; } else no.push(o.id); } d.set = keep; if (no.length) p.send({ t: 'd', d: { del: no }, why: 'Mehr Objekte sind in dieser Welt nicht erlaubt.' }); }
    this.H.applied(d, info.name); for (const q of this.peers.keys()) q.send({ t: 'd', d });   /* auch zurück an den Absender: so landen alle in derselben Reihenfolge */
  }
  who() { const n = this.names; for (const p of this.peers.keys()) p.send({ t: 'who', n }); this.H.who(n); }
  /* ---- Gast ---- */
  async join(code) { const p = new Peer(); this.host = p; const answer = await p.answer(code); return answer; }
  async start(ms = 180000) {
    const p = this.host; if (!await p.wait(ms)) { p.end(); return false; }
    p.onmsg = m => this.queue(() => this.fromHost(m)); p.onclose = () => { if (this.open) { this.open = false; this.H.lost(); } };
    p.send({ t: 'hi', name: this.name }); return true;
  }
  async fromHost(m) {
    if (m.t === 'model') { await this.store(m); this.sent.add(m.it.id); return; }
    if (m.t === 'welt') { const W = unpack(m.W); this.t0 = copyT(W.terrain); W.id = uid('w'); W.name = (W.name + ' (gemeinsam)').slice(0, 40); this.hostName = m.host; await this.H.joined(W); return; }
    if (m.t === 'who') { this.H.who(m.n); return; }
    if (m.t === 'd' && m.d) { this.H.applied(m.d, ''); if (m.why) this.H.toast(m.why); }
  }
  /* ---- beide ---- */
  queue(f) { this.chain = this.chain.then(f).catch(e => console.error(e)); return this.chain; }
  async store(m) { const it = m.it; if (!it || !/^own\/[a-z0-9]+$/i.test(it.id)) return; await Store.putModel({ id: it.id, n: it.n, s: it.s, tri: it.tri, glb: unb64(m.glb).buffer }); this.H.model(it); }
  async model(it, to) { const m = await Store.getModel(it.id); if (!m) return; const msg = { t: 'model', it: { id: it.id, n: it.n, s: it.s, tri: it.tri }, glb: b64(new Uint8Array(m.glb)) }; for (const p of to) p.send(msg); }
  /* eigene Änderung verteilen */
  local(d) {
    if (!this.open) return; const to = this.role === 'host' ? [...this.peers.keys()] : this.host ? [this.host] : []; if (!to.length) return;
    this.queue(async () => { if (d.r && d.r.own) for (const it of d.r.own) if (!this.sent.has(it.id)) { this.sent.add(it.id); await this.model(it, to); } for (const p of to) p.send({ t: 'd', d }); });
  }
  close() { this.open = false; for (const p of this.peers.keys()) p.end(); this.peers.clear(); if (this.host) this.host.end(); }
}
