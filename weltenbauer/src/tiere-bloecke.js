/* Blöcke für lebendige Tiere (this = Interp, wie WX in waffen.js):
   b_tier „Ich bewege mich frei“ – läuft, schwimmt oder fliegt umher, folgt oder rennt weg, b_jagd „Ich jage“ – läuft, schwimmt oder fliegt hinterher und beißt, oder bleibt am Platz und schlägt zu. 
   Den Weg um Hindernisse herum sucht tier-ki.js. */
import * as THREE from 'three';
import { heightAt } from './world.js';
import { tierVon } from './tier-anim.js';
const V3 = THREE.Vector3, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), fld = (b, n, d = '') => b.fields && b.fields[n] != null ? b.fields[n] : d, fn = (b, n, d = 0) => { const v = +fld(b, n, d); return Number.isFinite(v) ? v : d; };
const dreh = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const lebt = e => e && !e.dead && !e.dying, flach = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), GISCHT = ['#FFFFFF', '#CDEBFA', '#8FD0F0'];
/* Eintrag aus TIER oder Katalog, für andere Modelle passend zur gewählten Art (s schwimmt, f fliegt, l läuft, a von selbst) */
const artVon = (e, a, R) => { const d = tierVon(e.o.m), w = R.W.env.water, reich = a === 'l' ? 'land' : a === 's' ? 'wasser' : a === 'f' || a === 'w' ? 'luft' : d && d.reich || (w != null && e.pos.y < w ? 'wasser' : /^[bxg]$/.test(a) ? 'land' : 'luft'); return { art: '', r: 7, v: reich === 'land' ? 1.4 : 3, run: reich === 'land' ? 4 : 5, h: 5, ...d, reich, t: d && d.t != null ? d.t : e.half.y * 2 + .3 }; };
/* flacher Abstand von q bis zum Rand von p (gedrehter Kasten): lange Schiffe werden so auch am Bug erwischt */
const rand = (p, q) => { const dx = q.x - p.pos.x, dz = q.z - p.pos.z, s = Math.sin(p.yaw), c = Math.cos(p.yaw), h = p.half; return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - h.x * p.size), Math.max(0, Math.abs(dx * s + dz * c) - h.z * p.size)); };
const gross = e => Math.max(e.half.x, e.half.z) * e.size;
/* ist das Ziel im (oder auf dem) Wasser? Boote zählen mit, wer am Strand steht nicht */
const imNass = (R, p) => { const w = R.W.env.water; return w == null || (p.pos.y < w + .9 && heightAt(R.W, p.pos.x, p.pos.z) < w - .25); };
export const TX = {
  *b_tier(b, e) {
    const R = this.rt, a = fld(b, 'A', 'a'), d = artVon(e, a, R), land = d.reich === 'land', durch = e.o.solid === 'durch' || e.solid === 'durch' && !e.tierD; e.tierD = true;
    if (!land && (e.o.solid || 'auto') === 'auto' && e.solid !== 'durch') R.setSolid(e, 'durch'); e.moved = true;
    const K = R.tki; while (!K.da) yield; const x = K.agent(e, d, { r: fn(b, 'R', 0), v: fn(b, 'V', 0), h: fn(b, 'H', 0), durch, scheu: a === 'x' || a === 'w' ? 2 : a === 'g' || !land ? 0 : undefined, angst: a === 'x' ? 1.4 : 1 }), n = new V3(); x.frech = e.o.solid !== 'fest'; let r0 = 0;
    if (a === 'w') { x.warten = true; x.kannSitzen = x.boden = true; x.fliegt = false; x.home.copy(e.pos); x.zu = 'sitzt'; x.zuT = 9; } if (a === 'b') { x.starr = true; if (x.boden && d.reich === 'luft') e.sitzt = true; }
    while (lebt(e)) {
      if (e.halter || e.flug || e.kind === 'dyn' || e === R.player || e.passagier) { x.last.copy(e.pos); yield; continue; }
      if (e.pos.distanceToSquared(x.last) > .04) { n.copy(e.pos).sub(x.last); x.home.add(n); if (x.B) { x.B.p.add(n); x.B.y += n.y; } x.ziel = null; } x.last.copy(e.pos); /* anderer Block hat es versetzt: dort weiterziehen */
      const dt = R.dt, p = R.player;
      if (a === 'g') { if (e.holt > R.time || !lebt(p)) { yield; continue; } const l = flach(p.pos, e.pos), nah = x.len + 1.6; if (d.reich === 'luft') { x.fliegt = e.hebt = true; e.sitzt = false; } r0 = l > nah + (r0 ? 0 : 1) ? 1 : 0; if (r0) { x.eilt = l > nah + 3; if (x.steckt > .8) { x.steckt = 0; x.rueck = .5; } K.hin(x, dt, p.pos.x, land ? 0 : d.reich === 'luft' ? p.pos.y + 1.5 : p.pos.y, p.pos.z, x.eilt ? x.run : x.gang); x.eilt = false; } else if (land) { if (K.bereit(x)) K.steh(x, dt); } else if (K.bereit(x)) { x.B.p.copy(e.pos); x.B.R = 0; x.B.y = d.reich === 'luft' ? p.pos.y + 1.5 : Math.min(p.pos.y, x.B.unter); K.zieh(x, dt, 0); } }
      else if (land || a === 'w' || a === 'x' || a === 'b') K.denke(x, dt); else if (!(e.holt > R.time)) { e.hebt = d.reich === 'luft'; e.sitzt = false; if (e.hebt && !x.fliegt) x.fliegt = true; K.zieh(x, dt); }
      yield;
    }
  },
  *b_jagd(b, e) {
    const R = this.rt, a = fld(b, 'A', 'j'), ref = String(fld(b, 'O', '@player')), V = fn(b, 'V', 5), S = fn(b, 'S', 18), D = fn(b, 'D', 1), tier = tierVon(e.o.m); e.foe = true; e.hp = e.maxHp = fn(b, 'H', 3); e.sinkt = !!tier && (tier.reich === 'wasser' || /vogel/.test(tier.art || ''));
    if (a === 's') return yield* schlaegt(R, e, ref, S, D);
    const d = artVon(e, tier ? 'a' : R.W.env.water != null && e.pos.y < R.W.env.water ? 's' : 'f', R), nass = d.reich === 'wasser' && R.W.env.water != null, land = d.reich === 'land', K = R.tki; while (!K.da) yield; const x = K.agent(e, d, { durch: e.o.solid === 'durch' }), B = x.B, wy = nass ? R.W.env.water : 1e9, wu = new V3(); let ab = 0, ruf = 0;
    e.flyer = true; x.frech = true; x.wend = Math.max(x.wend, 2.6); if (!land) { x.fliegt = true; e.hebt = d.reich === 'luft'; }
    while (lebt(e)) {
      if (e.holt > R.time || R.count > 0) { yield; continue; } const dt = R.dt, p = R.one(ref, e), dist = p ? flach(p.pos, e.pos) : 1e9, sieht = R.state === 'play' && lebt(p) && !(p === R.player && R.inv > 1) && dist < S && (!nass || imNass(R, p)) && Math.abs(p.pos.y - e.pos.y) < (nass ? 6 : 16); ab -= dt; ruf -= dt;
      const jagt = sieht && ab <= 0; x.beute = jagt ? p : null; x.eilt = jagt;
      if (jagt) { wu.set(p.pos.x, nass ? Math.min(p.pos.y - .2, B.unter + .12) : p.pos.y + .3, p.pos.z); if (ruf <= 0) { ruf = 8; R.sound(nass ? 'splash' : 'enemy_hurt'); } K.hin(x, dt, wu.x, wu.y, wu.z, V); }
      /* nach dem Biss dreht es erst einmal ab; ohne Beute zieht es seine Runde */
      else if (ab > 0) K.hin(x, dt, e.pos.x + Math.sin(x.kurs + .5) * 6, nass ? B.unter - .5 : e.pos.y + 2, e.pos.z + Math.cos(x.kurs + .5) * 6, V * .7); else if (land) K.denke(x, dt); else K.zieh(x, dt);
      if (x.steckt > 1.2) { x.steckt = 0; x.rueck = .5; x.plan = 0; }
      const nase = e.half.z * e.size;
      if (jagt && rand(p, e.pos) < nase + .7 && Math.abs(dreh(x.kurs, Math.atan2(p.pos.x - e.pos.x, p.pos.z - e.pos.z))) < 1.1 && Math.abs(p.pos.y - e.pos.y) < 2.5 + p.half.y * p.size) { R.anim(e, 'attack', true); R.burst(new V3(p.pos.x, nass ? wy + .1 : p.pos.y + .8, p.pos.z), nass ? GISCHT : '#FFFFFF', 16, 5, { s: .18 }); R.sound(land ? 'enemy_hurt' : 'splash'); R.hurt(p, D, e); ab = 2.6; x.v = V; }
      yield;
    }
  }
};
/* Riesenkrake: dreht sich zum Ziel, hebt die Arme (Warnung!), schlägt aufs Wasser */
function* schlaegt(R, e, ref, S, D) {
  const reich = () => Math.min(S, gross(e) * 1.12 + 1), wy = R.W.env.water; let cool = 1.2; const warte = function* (s, f) { let t = 0; while (t < s && lebt(e)) { t += R.dt; f && f(t); yield; } };
  const ziel = () => { const p = R.one(ref, e); return R.state === 'play' && !(R.count > 0) && lebt(p) && flach(p.pos, e.pos) < S && p.pos.y < e.pos.y + e.half.y * 2.6 * e.size && p.pos.y > e.pos.y - 4 ? p : null; }, schau = (p, v) => { const g = dreh(e.yaw, Math.atan2(p.pos.x - e.pos.x, p.pos.z - e.pos.z)); if (Math.abs(g) > .02) { e.yaw += clamp(g, -v * R.dt, v * R.dt); e.moved = true; } };
  while (lebt(e)) {
    if (e.holt > R.time) { yield; continue; } const p = ziel(); cool -= R.dt; if (!p) { e.wut = 0; yield; continue; } schau(p, 1.1); e.wut = .25;
    if (cool <= 0 && rand(p, e.pos) < reich()) {
      e.wut = 1; R.sound('enemy_hurt'); yield* warte(.95, () => schau(p, .8)); if (!lebt(e)) return; e.wut = -1; yield* warte(.16);
      const r = gross(e) * .62, o = new V3(e.pos.x + Math.sin(e.yaw) * r, wy != null ? Math.max(wy, e.pos.y) + .1 : e.pos.y + .4, e.pos.z + Math.cos(e.yaw) * r); R.burst(o, wy != null ? GISCHT : ['#D8D3CC', '#FFFFFF'], 40, 9, { s: .32, t: .9, r: 2 }); R.sound('splash'); R.sound('boom'); R.shake = Math.max(R.shake, .28);
      /* wer noch vor ihr in Reichweite ist, wird getroffen; hinter ihr ist man sicher */
      if (lebt(p) && rand(p, e.pos) < reich() && Math.abs(dreh(e.yaw, Math.atan2(p.pos.x - e.pos.x, p.pos.z - e.pos.z))) < 1.15) R.hurt(p, D, e); yield* warte(.35); e.wut = 0; cool = 2.4;
    } yield;
  }
}
