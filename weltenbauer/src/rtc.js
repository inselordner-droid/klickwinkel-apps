/* 3D WELTENBAUER · Direkte Verbindung zwischen Geräten im selben WLAN (WebRTC, ohne Server).
   Die Verbindungsdaten (SDP) werden auf das Nötigste gekürzt, damit sie in einen QR-Code passen:
   ufrag ~ pwd ~ Fingerabdruck ~ Kandidaten. Kein STUN/TURN: Es geht nur im selben Netz. */

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const toB64 = u => { let s = ''; for (let i = 0; i < u.length; i += 3) { const n = (u[i] << 16) | ((u[i + 1] || 0) << 8) | (u[i + 2] || 0); s += B64[n >> 18 & 63] + B64[n >> 12 & 63] + (i + 1 < u.length ? B64[n >> 6 & 63] : '') + (i + 2 < u.length ? B64[n & 63] : ''); } return s; };
const fromB64 = s => { const o = []; for (let i = 0; i < s.length; i += 4) { const n = [0, 1, 2, 3].map(k => i + k < s.length ? B64.indexOf(s[i + k]) : 0); if (n.some(x => x < 0)) throw new Error('code'); const v = n[0] << 18 | n[1] << 12 | n[2] << 6 | n[3]; o.push(v >> 16 & 255); if (i + 2 < s.length) o.push(v >> 8 & 255); if (i + 3 < s.length) o.push(v & 255); } return new Uint8Array(o); };

/* SDP → kurzer Code. Kandidaten: m<uuid> für mDNS-Namen (….local), sonst die Adresse; dahinter .Port (36er-System) */
export function shrink(sdp, kind) {
  const g = k => { const m = sdp.match(new RegExp('a=' + k + ':(.+)')); return m ? m[1].trim() : ''; };
  const fp = g('fingerprint').split(' ')[1] || ''; const fpb = new Uint8Array(fp.split(':').map(h => parseInt(h, 16)));
  const C = []; for (const l of sdp.split(/\r?\n/)) { const m = l.match(/^a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/i); if (!m) continue; let a = m[1]; if (/\.local$/i.test(a)) { const h = a.replace(/\.local$/i, '').replace(/-/g, ''); a = /^[0-9a-f]{32}$/i.test(h) ? 'm' + toB64(new Uint8Array(h.match(/../g).map(x => parseInt(x, 16)))) : 'n' + a; } else if (a.includes(':')) a = 'v' + a.replace(/:/g, '!'); const c = a + '.' + (+m[2]).toString(36); if (!C.includes(c)) C.push(c); }
  C.sort((x, y) => (x[0] === 'm' ? 0 : /^\d/.test(x) ? 1 : 2) - (y[0] === 'm' ? 0 : /^\d/.test(y) ? 1 : 2));
  return [kind, g('ice-ufrag'), g('ice-pwd'), toB64(fpb), ...C.slice(0, 4)].join('~');
}
/* kurzer Code → vollständiges SDP */
export function grow(code) {
  const [kind, uf, pw, fp, ...C] = String(code).trim().split('~'); if (!/^[oa]$/.test(kind) || !uf || !pw || !fp) throw new Error('Das ist kein Weltenbauer-Code.');
  const hex = [...fromB64(fp)].map(b => b.toString(16).padStart(2, '0').toUpperCase()).join(':');
  const cand = C.map((c, i) => { const k = c.lastIndexOf('.'), port = parseInt(c.slice(k + 1), 36); let a = c.slice(0, k); if (a[0] === 'm') { const h = [...fromB64(a.slice(1))].map(b => b.toString(16).padStart(2, '0')).join(''); a = `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}.local`; } else if (a[0] === 'n') a = a.slice(1); else if (a[0] === 'v') a = a.slice(1).replace(/!/g, ':'); return `a=candidate:${i + 1} 1 udp ${2113937151 - i} ${a} ${port} typ host generation 0`; });
  const sdp = ['v=0', 'o=- ' + (Date.now() % 1e9) + ' 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'a=msid-semantic: WMS', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0', ...cand, 'a=end-of-candidates', 'a=ice-ufrag:' + uf, 'a=ice-pwd:' + pw, 'a=fingerprint:sha-256 ' + hex, 'a=setup:' + (kind === 'o' ? 'actpass' : 'active'), 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144', ''].join('\r\n');
  return { type: kind === 'o' ? 'offer' : 'answer', sdp };
}
const gathered = pc => new Promise(res => { if (pc.iceGatheringState === 'complete') return res(); const t = setTimeout(res, 3000); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); } }); });

/* Eine Verbindung mit Datenkanal. Nachrichten sind Objekte; lange werden in Teile zerlegt (Safari: höchstens 16 KB pro Teil). */
const PART = 15000;
export class Peer {
  constructor() { this.pc = new RTCPeerConnection({ iceServers: [] }); this.q = Promise.resolve(); this.parts = new Map(); this.onmsg = null; this.onclose = null; this.closed = false; this.n = 0;
    this.pc.addEventListener('connectionstatechange', () => { if (['failed', 'closed'].includes(this.pc.connectionState)) this.end(); });
    this.opened = new Promise(r => { this._open = r; }); }
  bind(dc) { this.dc = dc; dc.bufferedAmountLowThreshold = 256e3; dc.onopen = () => this._open(true); dc.onclose = () => this.end(); dc.onmessage = e => this.recv(e.data); if (dc.readyState === 'open') this._open(true); }
  /* Gastgeber: Einladung erzeugen */
  async offer() { this.bind(this.pc.createDataChannel('welt', { ordered: true })); await this.pc.setLocalDescription(await this.pc.createOffer()); await gathered(this.pc); return shrink(this.pc.localDescription.sdp, 'o'); }
  /* Gast: Einladung annehmen, Antwort-Code zurückgeben */
  async answer(code) { const d = grow(code); if (d.type !== 'offer') throw new Error('Das ist eine Antwort, keine Einladung.'); this.pc.ondatachannel = e => this.bind(e.channel); await this.pc.setRemoteDescription(d); await this.pc.setLocalDescription(await this.pc.createAnswer()); await gathered(this.pc); return shrink(this.pc.localDescription.sdp, 'a'); }
  /* Gastgeber: Antwort des Gastes einsetzen */
  async accept(code) { const d = grow(code); if (d.type !== 'answer') throw new Error('Das ist eine Einladung. Scanne den Code, den das andere Gerät zeigt.'); await this.pc.setRemoteDescription(d); }
  wait(ms) { return Promise.race([this.opened, new Promise(r => setTimeout(() => r(false), ms))]); }
  /* Senden in fester Reihenfolge, mit Rücksicht auf den Puffer */
  send(m) { const s = JSON.stringify(m); this.q = this.q.then(async () => { if (this.closed || !this.dc || this.dc.readyState !== 'open') return; if (s.length <= PART) return this.raw(s); const id = ++this.n, n = Math.ceil(s.length / PART); for (let i = 0; i < n; i++) await this.raw(JSON.stringify({ t: '~', id, i, n, s: s.slice(i * PART, (i + 1) * PART) })); }).catch(() => { }); return this.q; }
  async raw(s) { const dc = this.dc; if (dc.bufferedAmount > 1e6) await new Promise(r => { const f = () => { dc.removeEventListener('bufferedamountlow', f); r(); }; dc.addEventListener('bufferedamountlow', f); setTimeout(f, 4000); }); if (dc.readyState === 'open') dc.send(s); }
  recv(data) { let m; try { m = JSON.parse(data); } catch (e) { return; } if (m.t === '~') { let p = this.parts.get(m.id); if (!p) { p = []; this.parts.set(m.id, p); } p[m.i] = m.s; if (p.filter(x => x != null).length < m.n) return; this.parts.delete(m.id); try { m = JSON.parse(p.join('')); } catch (e) { return; } } if (this.onmsg) this.onmsg(m); }
  end() { if (this.closed) return; this.closed = true; try { this.dc && this.dc.close(); } catch (e) { } try { this.pc.close(); } catch (e) { } this._open(false); if (this.onclose) this.onclose(); }
}
export const b64 = toB64, unb64 = fromB64;
