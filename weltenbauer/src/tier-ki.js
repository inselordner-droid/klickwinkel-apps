/* Tier-KI: Tiere ohne Programm ziehen beim Spielen von selbst umher, und zwar wirklich (e.pos). Bild, Schatten, Körper und Berührung stimmen darum überein.
   makeTierKI(R) hängt als R.tki an der Laufzeit; step(dt) läuft einmal je Physik-Schritt. Die Blöcke b_tier und b_jagd benutzen dieselbe Bewegung (agent, hin, zieh).
   Grundsatz: Eine neue Lage wird erst geprüft und nur dann eingenommen, wenn der ganze Körper dort frei ist. So geht kein Tier durch feste Dinge, egal wie es selbst eingestellt ist.
   Ausnahme: „durch“ ist beim Tier ausdrücklich gewählt. Beine, Flossen und Flügel bewegt tier-anim.js passend zum Tempo. */
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { heightAt } from './world.js';
import { TIER, tierVon, Bahn } from './tier-anim.js';
import { schub } from './krake.js';
import { OHNE_TRUEMMER } from './waffen-bruch.js';
const V3 = THREE.Vector3, PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), dreh = (a, b) => { let d = (b - a) % (PI * 2); if (d > PI) d -= PI * 2; if (d < -PI) d += PI * 2; return d; };
const WINKEL = [.35, -.35, .7, -.7, 1.1, -1.1, 1.6, -1.6, 2.3, -2.3, PI], STEIL = Math.tan(42 * PI / 180), RAUB = /wolf|trex|raptor|shark|dragon/, LUFT = .04;
const FLAG = RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, tq = new THREE.Quaternion(), te = new THREE.Euler(), tv = new V3();
/* wie weit reichen die Flügel im Flug? (nur Tiere mit Flügeln als Teil 4, siehe tier-anim.js) */
const SPANNE = {};
const spanne = (id, tpl) => SPANNE[id] ??= (() => { let x = 0, o = 0, u = 1e9; tpl.root.traverse(m => { const T = m.isMesh && m.geometry.attributes.aT, U = m.isMesh && m.geometry.attributes.aU, P = m.isMesh && m.geometry.attributes.position; if (!T || !U) return; for (let i = 0; i < T.count; i++) if (T.getX(i) === 4) { const r = Math.hypot(P.getX(i) - T.getY(i), P.getY(i) - T.getZ(i)) * (1 + U.getW(i)), a = U.getY(i), g = U.getZ(i); x = Math.max(x, Math.abs(T.getY(i)) + r); o = Math.max(o, T.getZ(i) + r * Math.sin(Math.min(1.57, a + g))); u = Math.min(u, T.getZ(i) - r * Math.sin(Math.max(0, a - g))); } }); return { x, o, u }; })();
export const scheuVon = d => d.scheu === true ? 2 : +d.scheu || 0;

export function makeTierKI(R) {
  const W = R.W, A = W.area, wy = () => W.env.water, map = new Map(); let nr = 0, erst = true, gefahr = [], figuren = [];
  const lebt = e => e && !e.dead && !e.dying;
  const mussWarten = e => e.halter || e.flug || e.passagier || e.dying || e.dead || e.onPath || e.unit || e === R.player || (R.fz.im && R.fz.im === e) || e.solid === 'dyn' || e.kind === 'dyn';
  /* ---- Körper ---- */
  const masse = (a, flug) => {
    const e = a.e, b = e.tpl.box, s = e.size, d = a.d, k = [e.bs.x * s, e.bs.y * s, e.bs.z * s], m = { x: (b.max.x - b.min.x) / 2, y0: b.min.y, y1: b.max.y, z: (b.max.z - b.min.z) / 2, mx: (b.max.x + b.min.x) / 2, mz: (b.max.z + b.min.z) / 2, rund: false };
    if (/schwarm/.test(d.art || '')) { const w = (d.u && d.u.uWeg) || 0; if (w) { m.x += 3 * w; m.z += 3.6 * w; m.y0 -= 2.1 * w; m.y1 += 2.1 * w; } else { m.rund = true; m.x = m.z = Math.max(m.x, m.z) * 1.28; m.mx = m.mz = 0; m.y0 -= .32; m.y1 += .32; } }
    else if (d.reich === 'luft') { if (d.art === 'vogel') { if (flug) { m.y0 = Math.min(m.y0, .0) - m.x * .3; m.y1 += m.x * .3; } else m.x = Math.min(m.x, m.z * .55); } else if (d.art === 'lauf' && flug) { const f = spanne(e.o.m, e.tpl); m.x = Math.max(m.x, f.x); m.y0 = Math.min(m.y0, f.u); m.y1 = Math.max(m.y1, f.o); } }
    /* Kraken schwimmen liegend und mit biegsamen Armen: niedriger und schmaler als in Ruhe; im Flachen schaut der Rücken heraus */
    if (d.art === 'krake') { m.x *= .6; m.z *= .6; const w = wy(), t = w == null ? 1e9 : (w - heightAt(W, e.pos.x, e.pos.z)) / k[1] - .3; m.y1 = Math.min(m.y1 * .55, Math.max(m.y1 * .3, t)); }
    m.x *= k[0]; m.mx *= k[0]; m.y0 *= k[1]; m.y1 *= k[1]; m.z *= k[2]; m.mz *= k[2]; if (a.land) { a.stufe = Math.min(.35, .28 * m.y1); m.y0 += a.stufe; } else if (!flug && d.reich === 'luft') m.y0 += Math.min(.14, m.y1 * .3);
    if (m.y1 - m.y0 < .06) m.y1 = m.y0 + .06; m.hy = (m.y1 - m.y0) / 2; m.my = (m.y1 + m.y0) / 2; m.S = m.rund ? new RAPIER.Cylinder(m.hy + LUFT, m.x + LUFT) : new RAPIER.Cuboid(Math.max(.02, m.x) + LUFT, m.hy + LUFT, Math.max(.02, m.z) + LUFT); m.r = m.rund ? m.x : Math.max(m.x, m.z); return m;
  };
  const koerper = (a, flug) => { const e = a.e, k = e.size; if (a.gr !== k) { a.gr = k; a.weit = null; a.K = [masse(a, false), masse(a, true)]; const m = a.K[1]; a.len = m.r; a.hoch = a.K[0].y1; a.wend = clamp(3 / Math.max(.6, m.r), .9, 3.4); } return a.K[flug ? 1 : 0]; };
  const treffer = (a, plan) => c => { const o = R.cols.get(c.handle); if (c.handle === R.terrCol.handle) return false; if (!o) return true; return !(o === a.e || o.kind === 'durch' || o.walker || o === R.player && !o.faehrt || map.has(o) || plan && o === a.beute || a.ohne && a.ohne.has(o) || o.o.m === 'sys/zone'); };
  const mitte = (m, x, y, z, yaw, rx, rz) => { tq.setFromEuler(te.set(rx, yaw, rz, 'YXZ')); tv.set(m.mx, m.my, m.mz).applyQuaternion(tq); tv.x += x; tv.y += y; tv.z += z; return tv; };
  const stoesst = (a, m, x, y, z, yaw, rx, rz) => !a.durch && !a.leer && R.world.intersectionWithShape(mitte(m, x, y, z, yaw, rx, rz), tq, m.S, FLAG, OHNE_TRUEMMER, undefined, undefined, a.pr);
  /* andere Tiere und Figuren: Grundflächen gegeneinander (sie bewegen sich im selben Schritt, darum mit der wirklichen Lage) */
  const flaeche = (m, x, z, yaw, o) => { const s = Math.sin(yaw), c = Math.cos(yaw); o.x = x + m.mx * c + m.mz * s; o.z = z - m.mx * s + m.mz * c; o.s = s; o.c = c; o.hx = m.x; o.hz = m.z; return o; }, F1 = {}, F2 = {}, FM = { mx: 0, mz: 0, x: .3, z: .3 };
  const tief2 = (p, q) => { /* > 0: so tief stecken sie ineinander */ const dx = q.x - p.x, dz = q.z - p.z; let t = 1e9; for (const [ax, az] of [[p.c, -p.s], [p.s, p.c], [q.c, -q.s], [q.s, q.c]]) { const r = p.hx * Math.abs(p.c * ax - p.s * az) + p.hz * Math.abs(p.s * ax + p.c * az) + q.hx * Math.abs(q.c * ax - q.s * az) + q.hz * Math.abs(q.s * ax + q.c * az), l = r - Math.abs(dx * ax + dz * az); if (l <= 0) return 0; if (l < t) t = l; } return t; };
  const lebend = (a, m, x, y, z, yaw) => {
    let t = 0; if (a.durch) return 0; flaeche(m, x, z, yaw, F1);
    for (const b of a.nah) { if (b.durch || !lebt(b.e) || a.ohne && a.ohne.has(b.e)) continue; const n = koerper(b, b.fliegt), p = b.e.pos; if (Math.abs(p.x - x) > m.r + n.r + .3 || y + m.y1 < p.y + n.y0 || y + m.y0 > p.y + n.y1) continue; t = Math.max(t, tief2(F1, flaeche(n, p.x, p.z, b.e.yaw, F2))); }
    if (a.e.kind === 'fest' && !a.frech || a.e.o.solid === 'fest') for (const f of a.figur) { if (!lebt(f) || a.ohne && a.ohne.has(f)) continue; const p = f.pos, r = (f.rad || Math.min(f.half.x, f.half.z) * f.size) + .05; if (Math.abs(p.x - x) > m.r + r || y + m.y1 < p.y + .05 || y + m.y0 > p.y + f.half.y * 2 * f.size) continue; FM.x = FM.z = r; t = Math.max(t, tief2(F1, flaeche(FM, p.x, p.z, 0, F2))); }
    return t;
  };
  /* ---- Gelände ---- */
  const amBoden = o => !!o && !o.walker && o !== R.player && !map.has(o) && o.kind !== 'durch' && o.kind !== 'dyn';
  let bEnt = null; /* worauf steht der letzte Punkt von boden()? */
  const boden = (a, x, y, z) => { const g = heightAt(W, x, z), h = a.stufe + .06, r = a.durch || a.leer ? null : R.ray(x, y + h, z, 0, -1, 0, h + a.fall, a.e, amBoden); bEnt = null; if (r && y + h - r.t > g - .02) { bEnt = r.ent; return y + h - r.t; } return g; };
  /* 0 = gut, sonst wie schlimm: Weltrand, zu tief, zu steil, heiße Lava */
  const rand = (a, x, z, r) => Math.max(0, A.x0 + r - x, x - A.x0 - A.w + r, A.z0 + r - z, z - A.z0 - A.d + r) * 4;
  const schlimm = (a, x, z, y, r = a.eng) => {
    let s = rand(a, x, z, r); const s0 = s, w = wy(), g = heightAt(W, x, z);
    if (a.d.reich === 'luft') return s; if (a.wasser) { if (w != null) s += Math.max(0, g + a.K[1].y1 - a.K[1].y0 + .1 - w) * 2; return s; }
    if (w != null && a.nass == null) s += Math.max(0, w - g - a.wat) * 2; if (R.lava && R.lava.heiss && !(w != null && g < w)) { const l = R.lava.anteil(x, z); if (l > .12) s += 1 + l * 3; }
    const k = .35, gx = heightAt(W, x + k, z) - heightAt(W, x - k, z), gz = heightAt(W, x, z + k) - heightAt(W, x, z - k), h = Math.hypot(gx, gz) / (2 * k); if (h > STEIL && !(a.nass != null && w != null && g < w - a.nass)) s += h - STEIL; if (g < y - a.fall && !(a.nass != null && w != null && g < w)) s += y - a.fall - g + .5;
    /* Brücke, Steg, Dach: nur nachsehen, wenn das Gelände selbst nicht taugt */ if (s > s0 && !a.durch) { boden(a, x, y, z); if (bEnt) return s0; } return s;
  };
  /* Wasser: tiefster und höchster Platz für den Nullpunkt; Luft: Mindesthöhe */
  const grenzen = (a, x, z, m, yaw = a.e.yaw) => { const s = Math.sin(yaw), c = Math.cos(yaw); let g = heightAt(W, x, z); for (const [u, v] of [[0, m.z], [0, -m.z], [m.x, 0], [-m.x, 0]]) g = Math.max(g, heightAt(W, x + u * c + v * s, z - u * s + v * c)); return g; };
  /* ---- eine Lage prüfen und einnehmen ---- */
  const versuch = (a, dt, dx, dy, dz, dk) => {
    const e = a.e, p = e.pos, m = koerper(a, a.fliegt), yaw = e.yaw + dk, x = p.x + dx, z = p.z + dz; let y = p.y + dy, rx = a.rx1, rz = a.rz1;
    if (dx || dz) { const l = Math.hypot(dx, dz), f = Math.min(m.r, a.land ? 1.6 : 3), ux = dx / l * f, uz = dz / l * f, s1 = schlimm(a, x + ux, z + uz, p.y); if (s1 > 0 && s1 >= schlimm(a, p.x + ux, p.z + uz, p.y) - 1e-6) return false; const s2 = schlimm(a, x, z, p.y); if (s2 > 0 && s2 >= schlimm(a, p.x, p.z, p.y) - 1e-6) return false; }
    if (a.land) {
      const w = wy(), l = m.z * .55, s = Math.sin(yaw) * l, c = Math.cos(yaw) * l, f0 = boden(a, x, p.y, z); a.on = bEnt; const fv = a.on ? boden(a, x + s, p.y, z + c) : heightAt(W, x + s, z + c), fh = a.on ? boden(a, x - s, p.y, z - c) : heightAt(W, x - s, z - c); let f = f0; if (f > p.y + a.stufe + .02 && (dx || dz) && a.on) return false; if (a.lang) f = Math.max(f, Math.min((fv + fh) / 2, f + .4));
      const schw = a.nass != null && w != null && f < w - a.nass * a.e.size * a.e.bs.y; if (schw) f = w - a.nass * a.e.size * a.e.bs.y; e.tierArt = schw ? 'schwimm' : undefined;
      if (f < p.y - .5 && f < p.y - a.fall * .5) { a.vy = (a.vy || 0) - R.g * dt; y = Math.max(f, p.y + a.vy * dt); } else { a.vy = 0; y = p.y + (f - p.y) * Math.min(1, dt * 16); if (Math.abs(f - y) < .002) y = f; }
      const nk = schw ? 0 : clamp(-Math.atan2(clamp(fv - fh, -l * 2, l * 2), l * 2) * a.neig, -.6, .6); rx = e.rx + (nk - e.rx) * Math.min(1, dt * 8);
    } else if (a.wasser) { const w = wy(), g = grenzen(a, x, z, m, yaw); /* zu flach für den ganzen Körper, auch Flossen und Schwanz: nicht hinein und nicht hineindrehen */ if (w != null && g - m.y0 + .05 > w - m.y1 && g > grenzen(a, p.x, p.z, m) + 1e-6) return false; if (w != null) y = Math.min(y, Math.max(p.y > w - m.y1 ? p.y - dt : -1e9, w - m.y1 - .02)); const u = g - m.y0 + .05; if (y < u) y = Math.min(u, Math.max(y, p.y + 2.5 * dt)); }
    else if (a.fliegt) { const w = wy(), g = Math.max(grenzen(a, x, z, m), w ?? -1e9), u = g - m.y0 + (a.nieder ? .02 : .5); if (y < u) y = Math.min(u, Math.max(y, p.y + (p.y < g ? 9 : 3) * dt)); }
    if (stoesst(a, m, x, y, z, yaw, rx, rz)) { if (rx === e.rx && rz === e.rz) return false; rx = e.rx; rz = e.rz; if (stoesst(a, m, x, y, z, yaw, rx, rz)) return false; }
    const t = lebend(a, m, x, y, z, yaw); if (t > 0 && t > lebend(a, m, p.x, p.y, p.z, e.yaw) - 1e-4) return false;
    if (x !== p.x || y !== p.y || z !== p.z || yaw !== e.yaw || rx !== e.rx || rz !== e.rz) { p.set(x, y, z); e.yaw = yaw; e.rx = rx; e.rz = rz; e.moved = true; if (e.walker && e.body) e.body.setNextKinematicTranslation({ x, y: y + (e.h2 || 0), z }); } return true;
  };
  /* etwas hat sich ins Tier geschoben (Auto, Aufzug): zum nächsten freien Platz */
  const raus = (a, weit = 2) => { const e = a.e, p = e.pos, m = koerper(a, a.fliegt); for (const l of [.06, .15, .3, .6, 1, 1.5, 2.2, 3]) { if (l > weit) break; for (let i = 0; i < 9; i++) { const w = a.kurs + PI + i * .7854, hoch = i === 8; if (hoch && a.land) continue; const x = hoch ? p.x : p.x + Math.sin(w) * l, z = hoch ? p.z : p.z + Math.cos(w) * l, y = hoch ? p.y + l : p.y; if (schlimm(a, x, z, p.y) > 0 || stoesst(a, m, x, y, z, e.yaw, e.rx, e.rz) || lebend(a, m, x, y, z, e.yaw) > 0) continue; p.set(x, y, z); e.moved = true; a.plan = 0; return true; } } return false; };
  /* ---- Fühler: wie weit ist es in diese Richtung frei? ---- */
  const frei = (a, kurs, D, auf = 0) => {
    const e = a.e, p = e.pos, m = koerper(a, a.fliegt), s = Math.sin(kurs), c = Math.cos(kurs); let t = D;
    for (let l = Math.min(.5, D), y = p.y, s0 = schlimm(a, p.x, p.z, y); ; l += Math.max(.6, D / 7)) { const L = Math.min(l, D) + (a.land ? Math.min(m.z, 1.6) : m.r), q = schlimm(a, p.x + s * L, p.z + c * L, y); if (q > 0 && q >= s0 - .02) { t = Math.max(0, Math.min(l, D) - .5); break; } if (a.land) y = heightAt(W, p.x + s * L, p.z + c * L) > y - a.fall && !a.on ? heightAt(W, p.x + s * L, p.z + c * L) : y; if (l >= D) break; }
    if (t > .05 && !a.durch) { const k = auf ? Math.SQRT1_2 : 1, h = R.world.castShape(mitte(m, p.x, p.y, p.z, kurs - a.quer, a.land ? e.rx : 0, 0), tq, { x: s * k, y: auf * k, z: c * k }, m.S, 0, t, true, FLAG, OHNE_TRUEMMER, undefined, undefined, a.pf); if (h) t = Math.min(t, h.time_of_impact ?? h.toi); }
    if (!a.durch) { const pruef = (o, r, hoch) => { const dx = o.pos.x - p.x, dz = o.pos.z - p.z, l = dx * s + dz * c; if (l < 0 || l > t + r + m.r || o.pos.y > p.y + m.y1 || o.pos.y + hoch < p.y) return; if (Math.abs(dx * c - dz * s) < r + Math.min(m.x, m.z) + .15) t = Math.min(t, Math.max(0, l - r - m.r)); }; for (const b of a.nah) if (!b.durch && lebt(b.e) && !(a.ohne && a.ohne.has(b.e))) pruef(b.e, Math.min(b.len, 1.2), b.hoch); if (!a.frech) for (const f of a.figur) if (lebt(f) && !(a.ohne && a.ohne.has(f))) pruef(f, f.rad || .4, f.half.y * 2 * f.size); }
    return t;
  };
  /* Richtung wählen: gewünschter Kurs, wenn dort Platz ist, sonst der beste daneben. vor: Gefahr, von der es weg soll */
  const plane = (a, kurs, v, weg, vor) => {
    const e = a.e, D = Math.min(clamp(v * 1.5 + .8, 1.2, 9), Math.max(.8, weg)); a.steig = 0;
    const gewinn = (k, t) => { const x = e.pos.x + Math.sin(k) * t, z = e.pos.z + Math.cos(k) * t; return (Math.hypot(x - vor.pos.x, z - vor.pos.z) - Math.hypot(e.pos.x - vor.pos.x, e.pos.z - vor.pos.z)) / D; };
    const t0 = frei(a, kurs, D); if (t0 >= D * .97) { a.soll = kurs; a.platz = t0; return true; }
    if (a.d.reich === 'luft' && a.fliegt && t0 < D) { const u = frei(a, kurs, Math.min(D, 6), 1); if (u > Math.min(D, 6) * .9) { a.steig = 1; a.soll = kurs; a.platz = Math.max(t0, .9); return true; } }
    let best = -1e9, bk = kurs, bt = t0; const wert = (k, t) => { let s = 1.5 * t / D - Math.abs(dreh(kurs, k)) * .34 - Math.abs(dreh(a.kurs, k)) * .14; if (vor) s += 1.1 * gewinn(k, t); if (t < .25) s -= 1.5; if (s > best) { best = s; bk = k; bt = t; } }; wert(kurs, t0);
    for (let i = 0; i < WINKEL.length; i++) { const k = kurs + WINKEL[i]; wert(k, frei(a, k, D)); if (!vor && i % 2 && bt >= D * .95) break; /* rechts und links gleich weit geschaut, eins davon ist frei */ } a.soll = bk; a.platz = bt; return bt > .3;
  };
  /* ---- Bewegen: weich drehen, bremsen, prüfen; geht es nicht, Ersatzbewegungen ---- */
  const bewege = (a, dt, v, dy) => {
    const e = a.e, d = a.d; /* Kraken schwimmen mit Rückstoß: Schub, Gleiten, Schub */ if (d.art === 'krake') { const f = clamp(v / Math.max(.1, a.gang), 0, 2); e.puls = (e.puls ?? a.s * 6.28) + dt * d.f * (f > .05 ? 2.6 + 1.7 * f : 0); if (v > .05) v *= schub(e.puls); } let dk = dreh(a.kurs, a.soll); const mx = a.wend * (a.eilt ? 1.7 : 1) * dt, ab = Math.abs(dk); dk = clamp(dk, -mx, mx); if (e.slow > R.time) v *= .45;
    if (ab > .9) v *= a.land ? .3 : .55; v = Math.min(v, Math.max(0, (a.platz ?? 9) - .12) * 2.2 + (a.land ? 0 : .15)); a.v += clamp(v - a.v, -dt * Math.max(6, a.v * 5), dt * (a.eilt ? 14 : 3 + a.run * .6)); if (a.v < .01) a.v = 0; let s = a.v; if (a.rueck > 0) { a.rueck -= dt; s = -Math.min(.8, (d.v || 1) * .7); }
    /* Neigung: Nase folgt der Steigung, in Kurven legt es sich hinein */
    const ganz = /schwarm|qualle/.test(d.art || ''), f = Math.min(1, dt * 3.5); a.rx1 = a.land ? e.rx : e.rx + ((ganz || !a.fliegt && d.reich === 'luft' ? 0 : clamp(-Math.atan2(dy, Math.max(.6, Math.abs(s))) * .8, -.6, .6)) - e.rx) * f; a.rz1 = e.rz + ((ganz || a.land || a.quer ? 0 : clamp(-dk / Math.max(dt, 1e-4) * (a.wasser ? .16 : .3), -.6, .6)) - e.rz) * f;
    const l = Math.abs(s) * dt, m = koerper(a, a.fliegt), n = Math.min(6, Math.ceil(l / Math.max(.06, Math.min(m.x, m.z) * .9)) || 1), vorher = [e.pos.x, e.pos.z]; let ok = false;
    for (let i = 0; i < n; i++) {
      const w = dk / n, k = a.kurs + w, x = Math.sin(k) * s * dt / n, z = Math.cos(k) * s * dt / n, y = dy * dt / n, h = dt / n;
      if (versuch(a, h, x, y, z, w)) { a.kurs = k; ok = true; } else if (y && versuch(a, h, x, 0, z, w)) { a.kurs = k; ok = true; } else if (w && versuch(a, h, 0, 0, 0, w)) { a.kurs = k; a.v *= .8; } else if (versuch(a, h, Math.sin(a.kurs) * s * h, 0, Math.cos(a.kurs) * s * h, 0)) ok = true;
      else { a.v *= .5; a.plan = Math.min(a.plan, .07); if (w && versuch(a, h, -Math.sin(a.kurs) * .5 * h, 0, -Math.cos(a.kurs) * .5 * h, w)) a.kurs = k; else if (y && versuch(a, h, 0, y, 0, 0)) ok = true; else if (stoesst(a, m, e.pos.x, e.pos.y, e.pos.z, e.yaw, e.rx, e.rz)) raus(a); else if (a.land) versuch(a, h, 0, 0, 0, 0); break; }
    }
    a.last.copy(e.pos); const weg = Math.hypot(e.pos.x - vorher[0], e.pos.z - vorher[1]);
    if (v > .1 || a.platz < .3) { if (weg < Math.max(.12, v * .15) * dt) a.steckt += dt; else a.steckt = Math.max(0, a.steckt - dt * 2); } return ok;
  };
  const suche = a => { a.sucht = R.time; /* wer ist in der Nähe? */ const p = a.e.pos; a.nah.length = 0; for (const b of map.values()) if (b !== a && !b.durch && Math.abs(b.e.pos.x - p.x) < 12 + b.len + a.len && Math.abs(b.e.pos.z - p.z) < 12 + b.len + a.len) a.nah.push(b); a.figur = figuren.filter(f => f !== a.e && Math.abs(f.pos.x - p.x) < 12 && Math.abs(f.pos.z - p.z) < 12);
    /* steht weit und breit nichts, entfallen bis zum nächsten Blick alle Strahlen und Körperfragen */
    a.leer = false; if (!erst && !a.durch && !gefahr.some(g => g.schnell && g.e.pos.distanceTo(p) < 14 + a.len)) { const m = a.K[1], w = a.weit ??= new RAPIER.Cuboid(a.len + .8 + a.run * .32, m.hy + 1.2 + (a.land ? .8 : a.run * .3), a.len + .8 + a.run * .32); tq.identity(); a.leer = !R.world.intersectionWithShape({ x: p.x, y: p.y + m.my, z: p.z }, tq, w, FLAG, OHNE_TRUEMMER, undefined, undefined, a.pr); } };
  const K = {
    map, zeit: 0, get da() { return !erst; }, /* erst nach dem ersten Physik-Schritt sind Böden und Wände zu spüren */
    /* neues Tier anmelden. g: { r Umkreis, v Tempo, h Höhe oder Tiefe, durch, ohne: Set } */
    agent(e, d = tierVon(e.o.m), g = {}) {
      const p = e.pos, s = Math.abs(Math.sin(p.x * 12.9898 + p.z * 78.233 + nr * 3.7) * 43758.5453) % 1, land = d.reich === 'land', k = e.size * Math.max(e.bs.x, e.bs.z), a = { e, d, nr: nr++, s, land, wasser: d.reich === 'wasser', g, nah: [], figur: [], ohne: g.ohne || null, quer: d.dreh || 0, home: p.clone(), last: p.clone(), v: 0, plan: s * .12, platz: 9, rueck: 0, steckt: 0, rx1: e.rx, rz1: e.rz, steig: 0, t: 0, ruh: 0, scheu: g.scheu ?? scheuVon(d), raub: !!d.raub || !TIER[e.o.m] && RAUB.test(e.o.m), fliegt: !land, stufe: 0, fall: .3, eng: .3 };
      let z = s * 2147483647 | 0; a.rnd = () => { z = z + 0x6D2B79F5 | 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
      a.durch = g.durch ?? (e.o.solid === 'durch' || e.scripted && e.solid === 'durch'); a.gang = (g.v || d.v || 1.4) * (g.v ? 1 : clamp(Math.sqrt(k), .6, 2.2)); a.run = Math.max(a.gang, g.v || (d.run || a.gang * 3) * clamp(Math.sqrt(k), .6, 2.2)); a.r = g.r || (d.r || 7); a.pr = treffer(a); a.pf = treffer(a, true); a.kurs = a.soll = e.yaw + a.quer; koerper(a, false); a.fall = land ? Math.min(.6, .7 * a.hoch) : .3; a.wat = Math.min(.45, .3 * a.hoch); a.nass = land && d.nass && !W.env.waterKill ? d.nass : null; a.lang = a.K[0].z * 2 > a.hoch * .9; a.neig = a.lang ? .9 : .3; a.eng = Math.min(a.len + .2, Math.min(A.w, A.d) * .3);
      if (!land) { a.kannSitzen = d.reich === 'luft' && (d.sitzt || d.art === 'vogel' || !TIER[e.o.m] && e.tpl.clips.some(c => c.name === 'idle')); a.B = new Bahn(W, d.h || !d.reich || a.wasser ? d : { ...d, h: 3 + a.hoch }, p, { hoch: a.hoch, r: a.r, v: a.gang, h: g.h, z: e.bs.y * e.size, suche: true }); if (!a.wasser) { const r = Math.min(a.B.R, Math.max(1, A.w / 2 - a.eng), Math.max(1, A.d / 2 - a.eng)); a.B.R = r; } }
      /* worauf sitzt oder steht es? Wer in der Luft schwebt, hat dort seinen Platz */
      if (!a.wasser) { const st = a.stufe || .3; a.stufe = Math.max(st, .3); a.fall = Math.max(a.fall, .3); const f = boden(a, p.x, p.y, p.z); a.stufe = land ? st : .3; a.boden = p.y - f < .5; a.fliegt = !land && !a.boden; if (land && !a.boden && !(a.nass != null && p.y < (wy() ?? -1e9) + 1)) a.starr = true; if (!a.boden && !land) { const g0 = heightAt(W, p.x, p.z); a.home.y = g0; if (g0 < (wy() ?? -1e9)) a.kannSitzen = false; } }
      if (land && wy() != null && a.nass == null && p.y < wy() && wy() - heightAt(W, p.x, p.z) > a.hoch) { if (e.scripted && !W.env.waterKill) { a.starr = false; a.nass = clamp(wy() - p.y, .05, a.hoch * .55) / (e.size * e.bs.y); } /* soll sich bewegen, steht aber im tiefen Wasser: schwimmt an der Oberfläche */ else a.starr = true; /* steht schon tief im Wasser: Absicht */ }
      map.set(e, a); return a;
    },
    vergiss(e) { map.delete(e); },
    /* vor der ersten Bewegung: steckt es schon in etwas? Herausschieben, sonst dieses Ding übergehen */
    bereit(a) { if (a.ok || erst) return !!a.ok; a.ok = true; const e = a.e, m = koerper(a, a.fliegt); suche(a); if (a.durch) return true; if (stoesst(a, m, e.pos.x, e.pos.y, e.pos.z, e.yaw, e.rx, e.rz) && !raus(a, 1.5)) { const o = a.ohne = a.ohne || new Set(); for (let i = 0; i < 12; i++) { const c = R.world.intersectionWithShape(mitte(m, e.pos.x, e.pos.y, e.pos.z, e.yaw, e.rx, e.rz), tq, m.S, FLAG, OHNE_TRUEMMER, undefined, undefined, a.pr), x = c && R.cols.get(c.handle); if (!x) break; o.add(x); (a.alt ??= new Set()).add(x); } } a.last.copy(e.pos); return true; },
    /* zwei Tiere ineinander (so hingestellt oder hineingeschoben): sanft auseinander, eins links, eins rechts */
    trenne(a, dt) { const e = a.e, p = e.pos, m = koerper(a, a.fliegt), t = a.durch ? 0 : lebend(a, m, p.x, p.y, p.z, e.yaw); if (t <= 0) return a.klemmt = false; let x = 0, z = 0; for (const b of a.nah) { const dx = p.x - b.e.pos.x, dz = p.z - b.e.pos.z, l = Math.hypot(dx, dz); if (l < a.len + b.len + .3) { x += l > .05 ? dx / l : Math.sin(a.nr * 2.4); z += l > .05 ? dz / l : Math.cos(a.nr * 2.4); } } for (const f of a.figur) { const dx = p.x - f.pos.x, dz = p.z - f.pos.z, l = Math.hypot(dx, dz) || 1; if (l < a.len + 1) { x += dx / l; z += dz / l; } } const w0 = Math.atan2(x, z), v = Math.min(1.2, .5 + t) * dt; for (const w of [0, .8, -.8, 1.6, -1.6, 2.4, -2.4, PI]) { const u = p.x + Math.sin(w0 + w) * v, q = p.z + Math.cos(w0 + w) * v; if (schlimm(a, u, q, p.y) > 0 || stoesst(a, m, u, p.y, q, e.yaw, e.rx, e.rz)) continue; if (lebend(a, m, u, p.y, q, e.yaw) > t + .003) continue; p.x = u; p.z = q; if (a.land && !a.on) p.y = Math.max(p.y, heightAt(W, u, q)); e.moved = true; a.last.copy(p); break; } return a.klemmt = true; },
    /* zu einem Punkt gehen, schwimmen oder fliegen; vor: Gefahr */
    hin(a, dt, x, y, z, v, vor) {
      if (!this.bereit(a)) return; const e = a.e, dx = x - e.pos.x, dz = z - e.pos.z, l = Math.hypot(dx, dz); a.plan -= dt;
      if (a.plan <= 0) { a.plan = .1 + a.s * .06; suche(a); plane(a, l > .05 ? Math.atan2(dx, dz) : a.kurs, v, vor ? 9 : l + a.len * .3, vor); if (a.alt && !a.durch) { const m = koerper(a, a.fliegt), alt = a.alt; for (const o of alt) { a.ohne.delete(o); if (stoesst(a, m, e.pos.x, e.pos.y, e.pos.z, e.yaw, e.rx, e.rz)) a.ohne.add(o); else alt.delete(o); } } }
      if (l < .2 && !vor) v = Math.min(v, l * 2); let dy = 0; if (!a.land) { const vm = Math.max(1, v * .7) * (a.eilt ? 1.3 : 1); dy = a.steig ? Math.max(.9, v * .75) : clamp((y - e.pos.y) * 1.8, -vm, vm); if (a.wasser && !a.eilt) dy = clamp(dy, -v * .6 - .15, v * .6 + .15); }
      bewege(a, dt, v, dy);
    },
    /* auf der eigenen Runde ziehen (Wasser und Luft): der Zielpunkt läuft vor dem Tier her */
    zieh(a, dt, v = a.gang) {
      const B = a.B, e = a.e; B.t += dt; if (B.R < .4 || !(v > 0)) { if (!this.bereit(a)) return; a.soll = a.kurs; a.platz = 0; const w = B.R < .05 && a.wasser && heightAt(W, e.pos.x, e.pos.z) + a.hoch > (wy() ?? 1e9) ? 0 : clamp(B.hoehe(e.pos.x, e.pos.z) - e.pos.y, -.6, .6); a.soll = a.kurs + Math.sin(B.t * .4) * .01; a.platz = 9; a.v = 0; bewege(a, dt, 0, w); return; }
      const vor = Math.min(B.R * .8, Math.max(.8, v * 1.1, a.len * .8)); let [x, z] = B.ort(B.phi, B.R); if (!a.auf) { a.auf = true; let b = 1e9, bp = B.phi; for (let i = 0; i < 16; i++) { const f = i / 16 * 6.2832, [u, w] = B.ort(f + B.sinn * .6, B.R), q = Math.abs(dreh(a.kurs, Math.atan2(u - e.pos.x, w - e.pos.z))); if (q < b) { b = q; bp = f + B.sinn * .6; } } B.phi = bp; [x, z] = B.ort(bp, B.R); }
      for (let i = 0; i < 10 && Math.hypot(x - e.pos.x, z - e.pos.z) < vor; i++) { B.phi += B.sinn * Math.min(.25, .25 * vor / B.R); [x, z] = B.ort(B.phi, B.R); }
      if (a.steckt > 1.1) { a.steckt = 0; a.rueck = a.wasser ? .5 : .3; if (a.rnd() < .5) B.sinn = -B.sinn; B.phi += B.sinn * 1.1; [x, z] = B.ort(B.phi, B.R); a.plan = 0; } else if (a.platz < .8 && a.rnd() < dt * .8) B.phi += B.sinn * .5;
      this.hin(a, dt, x, B.hoehe(e.pos.x + Math.sin(a.kurs), e.pos.z + Math.cos(a.kurs)), z, v);
    },
    /* Fliehen: weg von der Gefahr, dorthin, wo Platz ist */
    flieh(a, dt, vor, v = a.run) { const e = a.e, k = Math.atan2(e.pos.x - vor.pos.x, e.pos.z - vor.pos.z), y = a.land ? 0 : a.wasser ? a.B.hoehe(e.pos.x, e.pos.z) - .3 : Math.max(a.B.y, e.pos.y + 1.5); a.eilt = true; if (a.steckt > .5) { a.steckt = 0; a.rueck = .25; a.plan = 0; } this.hin(a, dt, e.pos.x + Math.sin(k) * 9, Math.min(y, a.wasser ? 1e9 : a.B ? a.B.y + 5 : 1e9), e.pos.z + Math.cos(k) * 9, v, vor); a.eilt = false; },
    /* wer macht diesem Tier gerade Angst? */
    angst(a) { const e = a.e, S = a.scheu, p0 = a.len * .6; let b = null, bd = 1e9; for (const g of gefahr) { if (g.e === e || !lebt(g.e) || g.a && (g.a.e.o.m === e.o.m || g.a.len < a.len * .8 || !S)) continue; const d = g.e.pos.distanceTo(e.pos) - (g.r || 0), w = (g.schnell ? 4 + p0 : S === 2 ? 5 + p0 : S === 1 ? 2.6 + p0 : 1 + p0) * (g.e === R.player ? a.g.angst || 1 : 1); if (d < w && d < bd) { bd = d; b = g; } } return b; },
    /* ---- die eigenen Zustände der Tiere ohne Programm ---- */
    neuesZiel(a) { let x = a.home.x, z = a.home.z, n = 0; const h = tv.set(0, 0, 0); for (const b of a.nah) if (b.e.o.m === a.e.o.m && b.land) { h.add(b.e.pos); n++; } if (n) { x = x * .6 + h.x / n * .4; z = z * .6 + h.z / n * .4; } for (let i = 0; i < 16; i++) { const w = a.rnd() * 6.2832, r = a.r * (.25 + .75 * a.rnd()) * (i < 8 ? 1 : .5), u = x + Math.sin(w) * r, v = z + Math.cos(w) * r; if (schlimm(a, u, v, a.on ? a.e.pos.y : heightAt(W, u, v)) <= 0 && Math.hypot(u - a.e.pos.x, v - a.e.pos.z) > 1 + a.len * .5) { a.ziel = [u, v]; return; } } a.ziel = null; a.ruh = 1; },
    ruhe(a, s) { a.ruh = s; a.ziel = null; a.e.frisst = false; a.isst = !!(a.d.frisst || a.d.reich === 'land' && !TIER[a.e.o.m] && a.e.tpl.clips.some(c => c.name === 'eat')) && a.rnd() < .65 ? a.rnd() * .8 : 9; },
    denke(a, dt) {
      const e = a.e, d = a.d; if (e.holt > R.time) return; if (!this.bereit(a)) return; a.t += dt; const b = (a.guck = (a.guck || a.s * .2) - dt) <= 0 ? (a.guck = .2, a.furcht = this.angst(a)) : a.furcht && lebt(a.furcht.e) ? a.furcht : null; if (a.guck > .19 && a.sucht !== R.time) suche(a);
      if (b) { a.nahT = .1; if (a.scheu || b.schnell) { if (!(a.flucht > 0)) { a.plan = 0; a.steckt = 0; } a.flucht = 2.5; a.vor = b.e; } } else if (a.flucht > 0) { a.flucht -= dt; if (a.flucht <= 0) { a.vor = null; if (a.land) this.ruhe(a, 1.5 + a.rnd() * 2); a.isst = 9; const q = gefahr[0]; if (a.land && q && q.e.pos.distanceTo(a.home) < a.r) a.home.lerp(e.pos, .5); } }
      if ((a.guck > .19 || a.klemmt) && !a.starr && this.trenne(a, dt)) return;
      a.nahT = (a.nahT || 0) - dt; e.blick = b && a.land ? clamp(dreh(e.yaw, Math.atan2(b.e.pos.x - e.pos.x, b.e.pos.z - e.pos.z)), -.8, .8) * (a.flucht > 0 && a.scheu ? 0 : 1) : 0;
      if (a.starr) { if (a.land) { if ((a.ruh -= dt) < 0) this.ruhe(a, 3 + a.rnd() * 5); e.frisst = a.ruh > 1 && a.isst < 1; } return; }
      const F = a.flucht > 0 && a.vor;
      if (a.land) {
        if (F) { e.frisst = false; a.ruh = 0; a.ziel = null; const l = Math.hypot(a.vor.pos.x - e.pos.x, a.vor.pos.z - e.pos.z); if (a.scheu || l < a.len + 3) return this.flieh(a, dt, a.vor, l > (a.scheu === 2 ? 11 : 7) + a.len ? 0 : a.run); }
        if (b && !a.scheu && !F) { /* zahm: schaut hin und geht zur Seite, wenn man ihm zu nahe tritt */ e.frisst = false; const l = Math.hypot(b.e.pos.x - e.pos.x, b.e.pos.z - e.pos.z); if (l < a.len + .75) return this.flieh(a, dt, b.e, a.gang); return this.steh(a, dt); }
        if (a.ruh > 0) { a.ruh -= dt; e.frisst = a.ruh > .8 && a.isst < 1 && e.tierArt !== 'schwimm'; if (a.ruh <= 0) e.frisst = false; return this.steh(a, dt); }
        if (a.bleibt) return this.ruhe(a, 3 + a.rnd() * 6); if (!a.ziel) { this.neuesZiel(a); a.zt = 0; if (!a.ziel) return this.steh(a, dt); }
        a.zt += dt; const l = Math.hypot(a.ziel[0] - e.pos.x, a.ziel[1] - e.pos.z); if (l < .35 + a.len * .35 || a.zt > a.r * 3 / a.gang + 6) return this.ruhe(a, 1.5 + a.rnd() * 5); if (a.steckt > .7) { a.steckt = 0; a.rueck = .5; a.plan = 0; this.neuesZiel(a); a.zt = 0; if (!a.ziel) return this.steh(a, dt); }
        return this.hin(a, dt, a.ziel[0], 0, a.ziel[1], a.gang);
      }
      if (a.wasser) { if (F && d.art === 'krake' && !(a.tinte > R.time)) { /* erschreckt: Tintenwolke */ a.tinte = R.time + 9; R.burst(tv.copy(e.pos).setY(e.pos.y + a.hoch * .4).clone(), ['#2B2659', '#3B3570', '#1D1A40'], 26, 1.1 + a.len * .3, { g: -.25, t: 2.2, s: .16 + a.len * .12, r: a.len * .4 }); a.rast = 6; } if (F) return this.flieh(a, dt, a.vor, e.pos.distanceTo(a.vor.pos) > 12 + a.len ? a.gang : a.run); /* Kraken: mal schwimmen, mal mit offenen Armen im Wasser stehen */ if (d.art === 'krake') { a.rast = (a.rast ?? 6 + a.rnd() * 8) - dt; if (a.rast < -(2.5 + a.s * 3)) a.rast = 9 + a.rnd() * 12; if (a.rast < 0) return this.zieh(a, dt, 0); } return this.zieh(a, dt, a.bleibt ? 0 : a.gang); }
      /* Luft: sitzen, fliegen, landen */
      if (!a.zu) { a.zu = a.boden && a.kannSitzen ? 'sitzt' : 'fliegt'; a.zuT = a.zu === 'sitzt' ? 1 + a.rnd() * 5 : 14 + a.rnd() * 24; }
      a.zuT -= dt; if (F && a.zu !== 'fliegt') { a.zu = 'fliegt'; a.zuT = a.warten ? 7 : 12 + a.rnd() * 8; a.nieder = .8; if (a.warten) R.sound('jump'); if (e.sitzt) R.burst(tv.copy(e.pos).setY(e.pos.y + .3).clone(), '#FFFFFF', 4, 1.6, { g: 1 }); }
      if (a.zu === 'sitzt') { a.fliegt = false; e.sitzt = true; e.hebt = false; a.v = 0; if (a.zuT <= 0 && !a.bleibt && !a.warten) { a.zu = 'fliegt'; a.zuT = a.g.flug || 28 + a.rnd() * 30; a.nieder = .8; } e.frisst = !!d.frisst && a.zuT > 2; a.rx1 = e.rx * (1 - Math.min(1, dt * 6)); a.rz1 = e.rz * (1 - Math.min(1, dt * 6)); if (e.rx || e.rz) versuch(a, dt, 0, 0, 0, 0); else this.steh(a, dt); a.last.copy(e.pos); return; }
      if (!a.fliegt) { /* abheben erst, wenn die Flügel Platz haben; sonst nach oben schieben */ a.fliegt = true; const m = koerper(a, true); a.nieder = 1; if (stoesst(a, m, e.pos.x, e.pos.y + .1, e.pos.z, e.yaw, 0, 0)) { a.fliegt = false; const ok = !stoesst(a, koerper(a, false), e.pos.x, e.pos.y + 1.2 * dt, e.pos.z, e.yaw, e.rx, e.rz); if (ok) { e.pos.y += 1.2 * dt; e.moved = true; a.last.copy(e.pos); } else { a.zu = 'sitzt'; a.zuT = 4; } e.sitzt = false; e.hebt = true; return; } a.auf = false; }
      e.sitzt = false; e.hebt = true; e.frisst = false; if (a.nieder > 0 && a.zu === 'fliegt') a.nieder -= dt; else if (a.zu === 'fliegt') a.nieder = 0;
      if (F) return this.flieh(a, dt, a.vor, e.pos.distanceTo(a.vor.pos) > 14 ? a.gang : a.run);
      if (a.zu === 'landet') { const l = Math.hypot(a.home.x - e.pos.x, a.home.z - e.pos.z), hy = a.home.y; a.nieder = l < 1.6 ? 1 : 0; if (l < .35 && e.pos.y - hy < .5 + a.K[1].r * .4) { /* aufsetzen: Flügel anlegen und das letzte Stück sinken */ const y = Math.max(hy, e.pos.y - 1.5 * dt), k = 1 - Math.min(1, dt * 8), rx = Math.abs(e.rx * k) < .01 ? 0 : e.rx * k, rz = Math.abs(e.rz * k) < .01 ? 0 : e.rz * k; a.leer = false; if (!stoesst(a, koerper(a, false), e.pos.x, y, e.pos.z, e.yaw, rx, rz) && !lebend(a, koerper(a, false), e.pos.x, y, e.pos.z, e.yaw)) { e.pos.y = y; e.rx = rx; e.rz = rz; e.moved = true; a.v = 0; a.last.copy(e.pos); if (y <= hy + .001) { a.fliegt = false; a.zu = 'sitzt'; a.zuT = a.g.sitz || 5 + a.rnd() * 6; } return; } } if (a.zuT <= 0) { a.zu = 'fliegt'; a.zuT = 20; } return this.hin(a, dt, a.home.x, hy + (l < .35 ? 0 : Math.min(.45 + a.K[1].r * .38 + l * .7, Math.max(.6, a.B.y - hy))), a.home.z, clamp(l * 1.1, .5, a.gang)); }
      if (a.zuT <= 0 && a.kannSitzen) { /* der Landeplatz kann inzwischen weg sein */ a.leer = false; const h = a.home; h.y = Math.max(heightAt(W, h.x, h.z), boden(a, h.x, h.y, h.z)); if (!bEnt && wy() != null && h.y < wy()) { a.zuT = 20; return; } a.zu = 'landet'; a.zuT = 14; } this.zieh(a, dt, a.bleibt ? 0 : a.gang);
    },
    /* stehen: nur dem Boden folgen und mit Plattformen mitfahren */
    steh(a, dt) { const e = a.e; a.v = Math.max(0, a.v - dt * 5); if (a.on && a.on.delta && a.on.delta.lengthSq() > 1e-9) { e.pos.add(a.on.delta); e.moved = true; } if (a.v > .02) { a.soll = a.kurs; a.platz = 9; return bewege(a, dt, 0, 0); } a.takt = (a.takt || a.nr % 6) + 1; if (a.takt % 6 === 0 || a.vy) { if (a.land) { a.rx1 = e.rx; a.rz1 = e.rz; if (!versuch(a, a.vy ? dt : dt * 6, 0, 0, 0, 0)) raus(a); } else if (stoesst(a, koerper(a, a.fliegt), e.pos.x, e.pos.y, e.pos.z, e.yaw, e.rx, e.rz)) raus(a); } a.last.copy(e.pos); },
    step(dt) {
      if (dt <= 0) return; const t0 = performance.now(), an = !(W.env.leben && W.env.leben.tiere === 0);
      for (const [e] of map) if (e.dead || e.dying) map.delete(e);
      if (an && !erst) for (const [e, q] of R.leb.tiere.map) if (q.e === e && e.kiTier && !q.teil && !map.has(e) && !e.world && e.half && !mussWarten(e)) { const a = this.agent(e, q.d); a.selbst = true; }
      gefahr.length = 0; figuren.length = 0; const P = R.player; if (P && lebt(P) && (!P.halter || P.passagier)) gefahr.push({ e: P, r: Math.max(P.half.x, P.half.z) * P.size * .7 });
      for (const e of R.ents) { if (e.dead || e.dying || e.world || e.o.tpl) continue; if (e.walker || e === P && !e.faehrt) figuren.push(e); if (e === P) continue; if (e.foe && !map.has(e)) gefahr.push({ e, r: e.rad || .4 }); else if (!map.has(e) && !e.walker && e.delta && e.half.x * e.size > .5 && e.delta.lengthSq() > (3 * dt) ** 2) gefahr.push({ e, r: Math.max(e.half.x, e.half.z) * e.size, schnell: true }); }
      for (const a of map.values()) if (a.raub && lebt(a.e)) gefahr.push({ e: a.e, a, r: a.len * .5 });
      if (an) for (const a of map.values()) { if (!a.selbst) continue; const e = a.e; if (mussWarten(e)) { a.last.copy(e.pos); a.versetzt = 1; continue; } if (!e.vis) continue;
        /* von einem Programm versetzt: dort ist jetzt sein Platz */
        if (a.versetzt || e.pos.distanceToSquared(a.last) > 1e-4) { const g = a.g; map.delete(e); const n = this.agent(e, a.d, g); n.selbst = true; n.ok = false; n.ruh = .6; continue; }
        this.denke(a, dt); }
      erst = false; this.zeit = performance.now() - t0;
    }
  };
  return K;
}
