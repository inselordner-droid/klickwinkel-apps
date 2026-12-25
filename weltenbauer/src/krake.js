/* Krakenarme: jeder Arm für sich. Die Laufzeit führt Buch (e.arme: Takt und Ziel je Arm), der Shader in tier-anim.js biegt den Arm danach.
   Takt A eines Arms: 0 ruht … 1 ausgeholt (Warnung, ab hier steht das Ziel fest) … 2 trifft auf … 2.4 liegt … 3.4 wieder in Ruhe.
   Der Schwimmtakt (e.puls) kommt aus tier-ki.js: Rückstoß wie bei echten Kraken, kurz zusammenziehen, lang gleiten. */
import * as THREE from 'three';
import { heightAt } from './world.js';
const V3 = THREE.Vector3, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), weich = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, dreh = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
/* wie weit sind die Arme zusammengezogen (0 offen … 1 zu)? dieselbe Kurve steht im Shader */
export const zug = p => { const k = ((p / TAU) % 1 + 1) % 1; return weich(0, .2, k) * (1 - weich(.4, 1, k)); };
/* Tempo über einen Schwimmtakt, im Mittel etwa 1: Schub beim Zusammenziehen, dann Ausgleiten */
export const schub = p => { const k = ((p / TAU) % 1 + 1) % 1; return .42 + 1.75 * weich(.02, .2, k) * (1 - weich(.28, .95, k)); };
/* Arme eines Modells: Ansatz und Länge in Modellmaßen, aus den Zusatzwerten der Ecken */
const INFO = new WeakMap();
export function armeVon(tpl) {
  if (INFO.has(tpl)) return INFO.get(tpl); const L = []; tpl.root.traverse(m => { const g = m.isMesh && m.geometry.attributes; if (!g || !g.aV) return; const { aT, aU, aV, aW } = g; for (let i = 0; i < aT.count; i++) if (aT.getX(i) > 0) { const n = Math.round(aV.getW(i)); L[n] ??= { x: aU.getZ(i), y: aW.getW(i), z: aU.getW(i), dx: aT.getZ(i), dz: aT.getW(i), L: aU.getX(i) }; } }); const r = L.length ? L : null; INFO.set(tpl, r); return r;
}
/* Riesenkrake: einzelne Arme holen aus, zielen und schlagen zu; die anderen schlängeln weiter. Andere Modelle nicken zum Schlag nach vorn. */
export function* schlaegt(R, e, ref, S, D, H) {
  const { lebt, rand, gross, flach, GISCHT } = H, I = armeVon(e.tpl), wy = R.W.env.water, z = e.size, k = [e.bs.x * z, e.bs.y * z, e.bs.z * z], hy = e.half.y * 2 * z, breit = Math.max(.7, gross(e) * .17), t0 = [e.rx, e.rz];
  const A = e.arme = (I || [{ x: 0, y: e.half.y, z: 0, dx: 0, dz: 1, L: Math.max(e.half.x, e.half.z) * 2.2 + 1 }]).map(i => ({ i, A: 0, ziel: new V3(), alt: -9, an: 0 })); let cool = 1.2, letzter = null, hieb = 0, nick = 0;
  /* Ansatz des Arms in der Welt */
  const fuss = (a, o) => { const s = Math.sin(e.yaw), c = Math.cos(e.yaw), x = a.i.x * k[0], q = a.i.z * k[2]; return o.set(e.pos.x + x * c + q * s, e.pos.y + a.i.y * k[1], e.pos.z - x * s + q * c); }, lang = a => a.i.L * Math.max(k[0], k[2]);
  const ziel = () => { const p = R.one(ref, e); return R.state === 'play' && !(R.count > 0) && lebt(p) && flach(p.pos, e.pos) < S && p.pos.y < e.pos.y + hy * 1.3 && p.pos.y + p.half.y * 2 * p.size > e.pos.y - 4 * Math.max(1, z) ? p : null; };
  const schau = (p, v) => { const g = dreh(e.yaw, Math.atan2(p.pos.x - e.pos.x, p.pos.z - e.pos.z)); if (Math.abs(g) > .04) { e.yaw += clamp(g, -v * R.dt, v * R.dt); e.moved = true; } };
  const b = new V3(), q = new V3(), v = new V3(), nahe = p => rand(p, e.pos) < Math.min(S, gross(e) * 1.12 + 1);
  /* wohin der Arm schlägt: auf das Ziel, höchstens so weit, wie er reicht */
  const aim = (a, p) => { fuss(a, b); const h = p.half.y * p.size; /* von großen Zielen (Schiffen) den nächsten Punkt */ const s = Math.sin(p.yaw), c = Math.cos(p.yaw), dx = b.x - p.pos.x, dz = b.z - p.pos.z, lx = clamp(dx * c - dz * s, -p.half.x * p.size * .8, p.half.x * p.size * .8), lz = clamp(dx * s + dz * c, -p.half.z * p.size * .8, p.half.z * p.size * .8); q.set(p.pos.x + lx * c + lz * s, p.pos.y + h * .9, p.pos.z - lx * s + lz * c).sub(b); const l = q.length(), m = lang(a) * .96; if (l > m) q.multiplyScalar(m / l); q.add(b); q.y = Math.max(q.y, heightAt(R.W, q.x, q.z) + .15); return q; };
  const waehle = p => { let best = null, w = -1e9; for (const a of A) { if (a.A > 0) continue; fuss(a, b); const g = Math.abs(dreh(Math.atan2(b.x - e.pos.x, b.z - e.pos.z), Math.atan2(p.pos.x - b.x, p.pos.z - b.z))); if (I && g > 1.75) continue; const s = Math.min(3, (R.time - a.alt) * .5) - g * 1.1 + Math.random() * .9 - (a === letzter ? 2 : 0); if (s > w) { w = s; best = a; } } return best; };
  const trifft = (a, p) => { fuss(a, b); v.copy(a.ziel).sub(b); const l2 = v.x * v.x + v.z * v.z || 1; let ok = false; for (let i = 3; i <= 10 && !ok; i++) { q.copy(b).addScaledVector(v, i / 10); const y = a.ziel.y + (b.y - a.ziel.y) * (1 - i / 10); ok = rand(p, q) < breit && y > p.pos.y - breit - .3 && y < p.pos.y + p.half.y * 2 * p.size + breit + .3; } return ok && l2 > .01; };
  const auf = (a, p) => {
    const Z = a.ziel, nassZ = wy != null && heightAt(R.W, Z.x, Z.z) < wy, oben = !nassZ || Z.y > wy - 1.4; if (oben) { v.set(Z.x, nassZ ? wy + .1 : Z.y, Z.z); R.burst(v, nassZ ? GISCHT : ['#D8D3CC', '#FFFFFF'], 26, 7, { s: .26, t: .8, r: breit * .9 }); } else R.burst(v.copy(Z), '#DDF6FF', 18, 2.4, { g: -2, t: 1, s: .15, r: breit });
    R.sound('splash'); if (R.player && flach(R.player.pos, e.pos) < 25) { R.sound('boom'); R.shake = Math.max(R.shake, .16); } hieb = .3; if (p && lebt(p) && trifft(a, p)) R.hurt(p, D, e);
  };
  try {
    while (lebt(e)) {
      const dt = R.dt; if (e.holt > R.time) { yield; continue; } const p = ziel(), nah = p && nahe(p); cool -= dt; hieb -= dt; if (p) schau(p, 1.1);
      const holt = A.filter(a => a.A > 0 && a.A < 1).length, wild = e.hp <= e.maxHp * .4 ? .65 : 1; /* fast besiegt: schlägt schneller */
      if (nah && cool <= 0 && holt < 2) { const a = waehle(p); if (a) { a.A = 1e-3; a.v = 1 / (.8 + Math.random() * .3); a.an = 0; a.alt = R.time; letzter = a; a.ziel.copy(aim(a, p)); if (!holt) R.sound('enemy_hurt'); /* manchmal gleich zwei Arme hintereinander */ cool = (Math.random() < .3 ? .4 : 1.3 + Math.random()) * wild; } }
      for (const a of A) if (a.A > 0) {
        const vor = a.A; a.A += dt * (vor < 1 ? a.v : vor < 2 ? 1 / .24 : vor < 2.4 ? 1 : 1.25);
        if (vor < 1) { if (p) a.ziel.lerp(aim(a, p), 1 - Math.exp(-dt * 9)); } else if (vor < 2 && a.A >= 2) auf(a, p); if (a.A >= 3.4) a.A = 0;
      }
      e.wut = hieb > 0 ? -1 : holt ? 1 : p ? .25 : 0;
      if (!I) { nick += ((hieb > 0 ? .5 : holt ? -.35 : 0) - nick) * Math.min(1, dt * (hieb > 0 ? 18 : 5)); if (Math.abs(nick) > .002 || e.rx !== t0[0]) { e.rx = t0[0] + (Math.abs(nick) > .002 ? nick : 0); e.moved = true; } }
      yield;
    }
  } finally { for (const a of A) a.A = 0; e.wut = 0; }
}
