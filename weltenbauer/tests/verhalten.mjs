/* Jedes fertige Verhalten mit sehr verschiedenen Objekten: wirkt es überall gleich?
   node tests/verhalten.mjs [Teil/Teile, z. B. 1/5] [verhalten,…] [modell,…]   – ohne Angaben alles nacheinander */
import { serve, launch, page, open, helpOff } from './lib.mjs';
const [teil = '1/1', nurB = '', nurM = ''] = process.argv.slice(2), [k, n] = teil.split('/').map(Number);
const M = nurM ? nurM.split(',') : ['fig/held', 'figuren/knight', 'zoo/cow', 'proc/huhn', 'proc/hai', 'proc/adler', 'stadt/car_taxi', 'proc/rennauto-rot', 'boote/boat-speed-a', 'boote/ship-ocean-liner', 'proc/flugzeug', 'proc/hubschrauber', 'eisenbahn/train-diesel-a', 'weltall/rover', 'megawald/commontree_1', 'proc/haus', 'proc/schatztruhe', 'proc/muenze', 'proc/apfel', 'figuren/sword_1handed', 'kerker/chair', 'dorf/road', 'proc/kugel', 'proc/ufo', 'grp', 'sys/text'];
const srv = await serve(), br = await launch(), p = await page(br, 'pc', srv.url); await open(p, 'leer'); await helpOff(p); p.setDefaultTimeout(0);
const WBSOLO = await p.evaluate(() => Object.keys(WB.BEHX).filter(b => WB.BEHX[b].solo));
const B = (await p.evaluate(() => Object.keys(WB.BEHX))).filter((b, i) => nurB === 'solo' ? WBSOLO.includes(b) : nurB ? nurB.split(',').includes(b) : i % n === k - 1);
const da = await p.evaluate(M => M.map(m => m === 'grp' || m.startsWith('sys/') || m.startsWith('fig/') || WB.Cat.by[m] ? m : '?' + m), M); if (da.some(m => m[0] === '?')) console.log('unbekannt', da.filter(m => m[0] === '?'));
const lauf = (b, m) => p.evaluate(async (b, m, land) => {
  const sl = ms => new Promise(r => setTimeout(r, ms)), W = WB.S.W, X = WB.BEHX[b], O = (id, m, q, bl) => ({ id, name: id, m, p: q, r: [0, 0, 0], s: [1, 1, 1], bl });
  if (m.startsWith('fig/') || m.startsWith('sys/') || m === 'grp'); else if (!WB.Cat.by[m]) return null;
  const nass = land === '1' ? true : land === '0' ? false : /^boote|\/hai/.test(m) || /schiff|kanone|hai|krake|schwimm/i.test(b) || b.startsWith('ship'), t = W.terrain; W.env.water = nass ? -.4 : null; t.h.fill(nass ? -9 : 0); for (const v of X.v || []) if (!W.vars.includes(v)) W.vars.push(v);
  const o = O('x', m, [0, nass ? -.6 : 0, 0], WB.addStacks(null, X.mk())); if (m === 'grp') Object.assign(o, { m: 'grp/g1', teile: [O('a', 'proc/kiste', [0, 0, 0]), O('c', 'proc/kiste', [0, 1, 0])] }); if (m === 'sys/text') o.text = 'Hallo';
  W.objs.length = 0; W.objs.push(o); if (!X.solo) W.objs.push(O('held', 'fig/held', [0, nass ? -.5 : 0, 26], WB.addStacks(null, WB.BEHX.jump.mk())));
  for (let i = 1; i < 5; i++) W.objs.push(Object.assign(O('w' + i, 'sys/weg', [[3, 9, 9, 3][i - 1], 0, [3, 3, 9, 9][i - 1]]), { weg: i > 9 ? '1' : 'A', nr: i }));
  const cw = console.warn; const err = [], ce = console.error; console.warn = (...a) => { const s = a.map(x => x && x.stack || x).join(' '); if (/angehalten/.test(s)) err.push(s.replace(/https?:[^ )]*\//g, '').slice(0, 500)); }; console.error = (...a) => { err.push(a.join(' ').slice(0, 160)); }; const S = {};
  try {
    document.querySelector('[data-a=test]').click(); for (let i = 0; i < 400 && !(WB.S.rt && WB.S.rt.state === 'play'); i++) await sl(8); const R = WB.S.rt, e = R.ents.find(e => e.id === 'x'); if (!e) return { S: { fehlt: 1 }, err };
    const ton = new Set(), q0 = R.sound; R.sound = function (...a) { ton.add(a[0]); return q0.apply(this, a); }; const texte = new Set(), tt = R.toast; if (tt) R.toast = function (...a) { texte.add(String(a[0])); return tt.apply(this, a); };
    const los = z => { for (let i = 0; i < z; i++) { R.substep(1 / 60); if (e.says || R.says.length) S.spricht = 1; if (!Number.isFinite(e.pos.x + e.pos.y + e.pos.z)) { S.NaN = 1; break; } } }, P = R.player, weg = a => Math.hypot(e.pos.x - a.x, e.pos.y - a.y, e.pos.z - a.z), wo = () => e.kind === 'dyn' && e.body ? new e.pos.constructor().copy(e.body.translation()) : e.pos.clone();
    if (X.solo) { S.spieler = P === e || R.mode === 'strat' ? 1 : 0; S.modus = R.mode; const a = e.pos.clone(), y = e.yaw; R.input.joy.y = 1; R.input.btn.gas = 1; los(100); const h = Math.hypot(e.pos.x - a.x, e.pos.z - a.z); S.faehrt = h > 2 ? 1 : 0; S.vor = h > .5 && Math.abs(Math.atan2(Math.sin(Math.atan2(e.pos.x - a.x, e.pos.z - a.z) - y + (e.dr || 0)), Math.cos(Math.atan2(e.pos.x - a.x, e.pos.z - a.z) - y + (e.dr || 0)))) < .6 ? 1 : 0; R.input.joy.y = 0; R.input.btn.gas = 0; }
    else {
      const a = wo(), y = e.yaw, rx = e.rx, rz = e.rz; let mw = 0, md = 0; for (let i = 0; i < 13; i++) { los(10); mw = Math.max(mw, wo().distanceTo(a)); md = Math.max(md, Math.abs(e.yaw - y) + Math.abs(e.rx - rx) + Math.abs(e.rz - rz)); } S.bewegt = mw > .35 ? 1 : 0; S.dreht = md > .15 ? 1 : 0; S.modus = R.mode;
      const z = () => ({ p: R.score, g: R.gold, l: R.lives, st: R.state, v: JSON.stringify(R.vars), h: e.hp, tot: !!e.dead, vis: e.vis, y: e.pos.y, mode: R.mode, inv: JSON.stringify([...(R.inventory || R.items || [])].length) }), z0 = z(), H = R.player; if (H) {
        /* Held von allen Seiten heran, auch von oben */
        for (const [dx, dz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { if (e.dead || R.state !== 'play' || R.player !== H) break; const d = (dx ? e.half.x : e.half.z) * e.size + (H.rad || .4) + 1.2; R.place(H, e.pos.x + dx * d, Math.max(e.pos.y, nass ? -.9 : 0) + .05, e.pos.z + dz * d); H.vel.set(0, 0, 0); R.camYaw = Math.atan2(dx, dz); R.camPitch = .3; R.input.joy.y = 1; los(28); R.input.joy.y = 0; R.input.press ? 0 : 0; los(12); }
        for (const f of ['e_hit', 'e_click']) if (!e.dead && R.state === 'play') { R.interp.fire(e, f); los(20); }
      } if (X.fz) { S.steigtEin = R.player === e || R.fz.im === e ? 1 : 0; if (S.steigtEin) { const a = R.player.pos.clone(); R.input.joy.y = 1; R.input.btn.gas = 1; los(100); S.faehrt = R.player.pos.distanceTo(a) > 2 ? 1 : 0; R.input.joy.y = 0; R.input.btn.gas = 0; } } const z1 = z(); for (const f in z0) if (z0[f] !== z1[f] && f !== 'y') S['Δ' + f] = 1;
    }
    S.ton = ton.size ? 1 : 0; S.text = texte.size ? 1 : 0; await R.opt.onExit(); return { S, err };
  } catch (x) { err.push('ABBRUCH ' + x.message + ' ' + String(x.stack).split('\n')[1]); try { await WB.S.rt.opt.onExit(); } catch { } return { S, err }; } finally { console.error = ce; console.warn = cw; }
}, b, m, process.env.NASS || '');
let schlecht = 0; const t0 = Date.now();
for (const b of B) {
  const E = []; for (const m of M) { const r = await lauf(b, m).catch(x => ({ S: {}, err: ['ABSTURZ ' + x.message.slice(0, 90)] })); if (r) E.push([m, r]); }
  const alle = new Set(E.flatMap(([, r]) => Object.keys(r.S))), Z = []; for (const s of alle) { const W = {}; for (const [m, r] of E) (W[r.S[s] ?? 0] ??= []).push(m); const L = Object.entries(W).sort((a, b) => b[1].length - a[1].length); if (L.length > 1) Z.push(s + ': meist ' + L[0][0] + ', anders ' + L.slice(1).map(l => l[0] + '=' + l[1].join(' ')).join(' | ')); }
  for (const [m, r] of E) if (r.err.length) Z.push('FEHLER ' + m + ': ' + r.err[0]); const meist = [...alle].map(s => { const c = {}; for (const [, r] of E) c[r.S[s] ?? 0] = (c[r.S[s] ?? 0] || 0) + 1; return [s, Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]]; }).filter(([, v]) => v !== '0' || nurB === 'solo').map(([s, v]) => v === '1' ? s : s + '=' + v).join(' '); console.log((Z.length ? '~ ' : 'OK ') + b + ' [' + meist + ']' + (Z.length ? '\n     ' + Z.join('\n     ') : '')); /* auch wenn sich bei allen Objekten gleich wenig tut: Steuerungen müssen fahren, Fahrzeuge einsteigen lassen */ const X = await p.evaluate(b => ({ solo: WB.BEHX[b].solo && b !== 'strat', fz: WB.BEHX[b].fz && b !== 'einst' }), b), still = X.solo || X.fz ? E.filter(([, r]) => !r.S.faehrt).map(([m]) => m) : []; if (still.length) console.log('     FEHLER bewegt sich nicht: ' + still.join(' ')); if (still.length || Z.some(z => /FEHLER|NaN|fehlt|spieler|vor:/.test(z))) schlecht++;
}
console.log(`${B.length} Verhalten × ${M.length} Objekte, ${Math.round((Date.now() - t0) / 1000)} s, ${schlecht} auffällig`, p.errs.slice(0, 5)); await br.close(); srv.close(); process.exit(schlecht ? 1 : 0);
