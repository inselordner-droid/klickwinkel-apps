/* Schwimmen und Tauchen der Spielfigur, und Tiere als Spielfigur (laufen, schwimmen, tauchen, fliegen).
   makeSchwimmen(R) hängt sich als R.schw an die Laufzeit. Schwimmen geht überall, wo das Wasser nicht tödlich ist und bis zur Brust reicht:
   an der Oberfläche schwimmen, C oder „Tauchen“ geht nach unten, Leertaste nach oben oder mit Schwung an Land. */
import * as THREE from 'three';
import { heightAt } from './world.js';
import { tierVon } from './tier-anim.js';
import * as snd from './sound.js';
const V3 = THREE.Vector3, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), diff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const GISCHT = ['#FFFFFF', '#CDEBFA', '#8FD0F0'], UM_X = new V3(1, 0, 0);
export function makeSchwimmen(R) {
  const p0 = new V3(), q0 = new THREE.Quaternion(), wasser = () => R.W.env.water, hoch = e => e.half.y * 2 * e.size;
  let huefte = null, alt = null;
  const S = {
    /* gibt es hier Wasser zum Schwimmen? */
    geht: () => wasser() != null && !R.W.env.waterKill,
    hoch: () => R.input.btn.jump || R.input.btn.up || R.input.k.has(' '), runter: () => !!(R.input.btn.down || R.input.k.has('c')),
    blubb(e, n, y) { const f = R.dirVec(e, 'f'); p0.copy(e.pos).addScaledVector(f, hoch(e) * .4); p0.y = y; R.burst(p0, GISCHT, n, 1, { flat: 1, g: 0, t: .9, s: .16, r: .3 }); },
    /* ein Schritt; true = schwimmt gerade (dann entfallen Laufen, Springen, Schwerkraft) */
    schritt(e, dt, live, wx, wz) {
      const W = wasser(), H = hoch(e); if (S.pause > 0) S.pause -= dt; if (!S.geht() || e.zip) { S.aus(e); return false; }
      const boden = R.floor(e.pos.x, e.pos.y + .4, e.pos.z, e), tief = W - Math.max(boden, heightAt(R.W, e.pos.x, e.pos.z) - .01), voll = W - e.pos.y;
      if (!e.schw) { if (!(voll > H * .6 && tief > H * .72) || S.pause > 0) return false; e.schw = 1; e.schwV = clamp(e.vel.y, -7, 3) * .6; e.lage = 0; e.neigT = 0; if (e.vel.y < -4) { R.sound('splash'); S.blubb(e, 14, W + .05); } e.vel.set(0, 0, 0); }
      /* flach genug zum Stehen: wieder laufen */
      if (tief < H * .6 && e.pos.y < boden + .25 || voll < H * .2) { S.aus(e); return false; }
      const mv = Math.hypot(wx, wz), kn = live ? (S.hoch() ? 1 : 0) - (S.runter() ? 1 : 0) : 0, v = e.c.V * .62 * (R.input.k.has('Shift') ? 1.35 : 1) * (e.slow > R.time ? .5 : 1), k = Math.min(1, dt * 3.2);
      e.wvx += (wx * v - e.wvx) * k; e.wvz += (wz * v - e.wvz) * k; const oben = W - H * (e.tierL ? .68 : .74 - .24 * e.lage), nahe = e.pos.y > oben - H * .3;
      if (nahe && kn > 0 && live && R.input.take('jump')) { /* mit Schwung heraus */ S.aus(e); S.pause = .45; e.vel.y = Math.max(5.5, e.c.J * .72); e.ground = false; e.coy = 0; R.sound('splash'); S.blubb(e, 10, W + .05); return false; }
      let zv = kn * Math.max(2.4, v * .8); if (!kn) zv = nahe ? clamp((oben + Math.sin(R.time * 2) * .04 - e.pos.y) * 4, -1.5, 1.5) : Math.sin(R.time * 1.6) * .12; if (kn > 0) zv = Math.min(zv, (oben - e.pos.y) * 5); e.schwV += (zv - e.schwV) * Math.min(1, dt * 4.5);
      const y0 = e.pos.y, A = R.W.area, nx = e.pos.x + e.wvx * dt, nz = e.pos.z + e.wvz * dt; /* am Rand der Welt ist Schluss */ if (nx < A.x0 + .4 && e.wvx < 0 || nx > A.x0 + A.w - .4 && e.wvx > 0) e.wvx = 0; if (nz < A.z0 + .4 && e.wvz < 0 || nz > A.z0 + A.d - .4 && e.wvz > 0) e.wvz = 0; R.walk(e, e.wvx * dt, e.schwV * dt, e.wvz * dt, R.fly); e.ground = false; e.vel.set(0, 0, 0); if (e.pos.y > oben + .02 && y0 <= oben + .3 && kn <= 0) e.pos.y += (oben - e.pos.y) * Math.min(1, dt * 6);
      /* an einer niedrigen Kante: hinaufklettern */
      if (e.hitX && mv > .3 && nahe && live) { const l = mv || 1, x = e.pos.x + wx / l * ((e.rad || .3) + .45), z = e.pos.z + wz / l * ((e.rad || .3) + .45), g = R.floor(x, W + 1.5, z, e); if (g > W - H * .6 && g < W + 1.1) { S.aus(e); S.pause = .5; e.vel.y = Math.sqrt(2 * R.g * Math.max(.5, g - e.pos.y + .55)); e.ground = false; return false; } }
      const zieht = Math.min(1, mv + (nahe && kn >= 0 ? 0 : Math.abs(kn))); e.lage += (zieht - e.lage) * Math.min(1, dt * 4); const unter = !nahe || kn < 0; e.tauch = unter; const h = Math.hypot(e.wvx, e.wvz); e.neigT += ((unter ? clamp(Math.atan2(-e.schwV, Math.max(h, .8)), -1.1, 1.1) : 0) - e.neigT) * Math.min(1, dt * 4);
      e.schwName = e.lage > .35 ? unter ? 'dive' : 'swim' : 'tread'; const a = e.acts && e.acts[e.schwName]; if (a) a.timeScale = e.schwName === 'tread' ? 1 : clamp(.55 + Math.hypot(h, e.schwV) / 4.5, .6, 1.7);
      if ((e.blas = (e.blas || 0) + dt * (unter ? 2.2 : mv > .2 ? 6 : .8)) > 1) { e.blas = 0; if (unter) { p0.copy(e.pos); p0.y += H * .8; R.burst(p0, '#E8F8FF', 1, .4, { g: -2.2, t: 1.1, s: .1, r: .15 }); } else S.blubb(e, 1, W + .04); }
      if (!unter && mv > .3 && (e.platsch = (e.platsch || 0) + dt) > .62) { e.platsch = 0; snd.play('step'); } return true;
    },
    /* Gegner und andere Figuren mit Schwimmzügen: im Tiefen an der Oberfläche, statt über den Grund zu laufen */
    andere(e, mx, mz, dt) {
      if (e === R.player || !S.geht() || !e.mix || !(e.kannS ??= e.tpl.clips.some(c => c.name === 'swim'))) return false; const W = wasser(), H = hoch(e), voll = W - e.pos.y, tief = W - heightAt(R.W, e.pos.x, e.pos.z);
      if (!(voll > H * (e.npcS ? .25 : .6) && tief > H * (e.npcS ? .6 : .72))) { e.npcS = false; return false; }
      e.npcS = true; const mv = Math.hypot(mx, mz) > .2; e.lage = (e.lage || 0) + ((mv ? 1 : 0) - (e.lage || 0)) * Math.min(1, dt * 4); e.vel.y = 0; const k = Math.exp(-3 * dt); e.vel.x *= k; e.vel.z *= k; R.walk(e, (mx * .65 + e.vel.x) * dt, clamp((W - H * (.74 - .24 * e.lage) - e.pos.y) * 4, -2, 2.5) * dt, (mz * .65 + e.vel.z) * dt, R.fly); e.ground = true; return true;
    },
    aus(e) { if (!e.schw) return; e.schw = 0; e.tauch = false; e.lage = 0; e.neigT = 0; e.hop = 0; e.schwName = null; if (!e.mix || !e.tpl.clips.some(c => c.name === 'swim')) { e.rx = 0; e.moved = true; } },
    /* Neigung beim Auf- und Abtauchen kommt nach dem Animieren an die Hüfte */
    vor() { if (huefte) { huefte.quaternion.copy(alt); huefte = null; } },
    nach() {
      const e = R.player; if (R.pad) R.pad.classList.toggle('schwimmt', !!(e && e.schw)); if (!e || !e.schw) return; if (!e.mix || !e.tpl.clips.some(c => c.name === 'swim')) { e.rx = e.tierL ? e.neigT * .6 : e.lage * 1.15 + e.neigT * .5; e.moved = true; return; }
      if (Math.abs(e.neigT) < .01) return; const b = e.huefte ??= (() => { let r = null; e.node.traverse(o => { if (!r && /^hips$/i.test(o.name)) r = o; }); return r || 0; })(); if (!b) return; alt = (alt || new THREE.Quaternion()).copy(b.quaternion); huefte = b; b.quaternion.premultiply(q0.setFromAxisAngle(UM_X, e.neigT));
    },

    /* ---- Tiere als Spielfigur ---- */
    /* Block „Ich bin das Tier“: was kann es? Landtiere laufen und springen wie eine Figur */
    art(e, b) { const a = b.fields && b.fields.A || 'a', d = tierVon(e.o.m); e.dr = (d || {}).dreh || 0; /* Modelle, deren Vorderseite nicht nach +z zeigt */ if (a !== 'a') return { l: 'land', s: 'wasser', f: 'luft' }[a]; return d && d.reich ? d.reich : wasser() != null && e.pos.y < wasser() - .3 ? 'wasser' : 'land'; },
    start(e, b) {
      e.tierArt = S.art(e, b) === 'wasser' ? 'schwimm' : 'flug'; e.flyer = true; e.sp = 0; e.wvx = e.wvz = e.fvy = 0; e.lehn = 0; e.hebt = e.tierArt === 'flug' && e.pos.y > R.floor(e.pos.x, e.pos.y + .5, e.pos.z, e) + .3; const g = Math.max(e.half.x, e.half.z, e.half.y) * e.size; R.camDist = clamp(g * 3.2 + 1.5, 4, 40); R.camPitch = .3; S.weit = [g * 1.4 + 1.5, g * 7 + 12];
      if (e.tierArt === 'schwimm') { const W = wasser(); if (W == null || heightAt(R.W, e.pos.x, e.pos.z) > W - .1) { /* auf dem Trockenen: schwebt schwimmend durch die Luft, bis es Wasser findet */ e.tierArt = 'flug'; e.luftfisch = e.hebt = true; e.pos.y += Math.max(.8, hoch(e) * .5); if (W == null) R.title('Kein Wasser da: Dein Tier schwimmt durch die Luft.', 3.5); } else e.pos.y = Math.min(e.pos.y, Math.max(heightAt(R.W, e.pos.x, e.pos.z) + .05, W - hoch(e))); }
    },
    /* Fühler von der Mitte zur Nase und zu den Seiten: lange Tiere stecken so nicht mit dem Kopf in der Wand */
    nase(e, dx, dz) { const l = Math.hypot(dx, dz), L = Math.max(e.half.x, e.half.z) * e.size; if (l < 1e-5 || L < (e.rad || 0) + .1) return 1; dx /= l; dz /= l; const y = e.pos.y + e.half.y * e.size, h = R.ray(e.pos.x, y, e.pos.z, dx, 0, dz, L + l, e, o => !o || !o.passagier && !o.walker && o.kind !== 'dyn' && !o.zone); return h ? clamp((h.t - L) / l, -.6, 1) : 1; },
    vorn(e, dt) { const f = R.dirVec(e, 'f'), v = Math.hypot(e.wvx, e.wvz); if (v < .05) return; const n = S.nase(e, f.x * v * dt, f.z * v * dt); if (n < 1) { const t = e.wvx * f.x + e.wvz * f.z; if (t > 0) { e.wvx += f.x * t * (n - 1); e.wvz += f.z * t * (n - 1); } } },
    tier(e, m, dt) {
      if (e.luftfisch && wasser() != null && e.pos.y < wasser() + 2.5 && heightAt(R.W, e.pos.x, e.pos.z) < wasser() - hoch(e)) { e.luftfisch = false; e.tierArt = 'schwimm'; }
      const c = e.c, dr = e.dr || 0, I = R.input, live = R.state === 'play' && !(R.count > 0), W = wasser(), nass = e.tierArt === 'schwimm', V = R.vr && R.vrAim, H = hoch(e), z = e.size, A = R.W.area, s = Math.sin(R.camYaw), co = Math.cos(R.camYaw); let wx = live ? -s * m.y + co * m.x : 0, wz = live ? -co * m.y - s * m.x : 0, up = live ? (S.hoch() ? 1 : 0) - (S.runter() ? 1 : 0) : 0; if (V && live && V.go) up = clamp(V.pitch * 2.2, -1, 1);
      I.take('jump'); const mv = Math.min(1, Math.hypot(wx, wz)), tu = I.btn.turbo || I.k.has('Shift') ? 1.6 : 1, v = c.V * tu * (e.slow > R.time ? .5 : 1), land = heightAt(R.W, e.pos.x, e.pos.z), gnd = Math.max(R.floor(e.pos.x, e.pos.y + .5, e.pos.z, e), nass || W == null ? -1e9 : W), amBoden = !nass && e.pos.y < gnd + .08;
      const ober = nass && W != null ? W - H * .82 : 1e9, raus = nass && W != null && e.pos.y > ober + .05;
      if (mv > .08) { const d = diff(e.yaw - dr, Math.atan2(wx, wz)), w = clamp(d, -c.L * dt, c.L * dt); e.yaw += w; e.lehn += (clamp(-w / Math.max(dt, 1e-3) * .22, -.6, .6) - e.lehn) * Math.min(1, dt * 5); } else e.lehn *= Math.exp(-5 * dt);
      /* schwimmt und fliegt dorthin, wohin es schaut */
      const soll = nass && W == null ? 0 : mv * v * (amBoden ? .35 : 1); if (!raus) e.sp += (soll - e.sp) * Math.min(1, dt * (soll > e.sp ? 2.2 : nass ? 1.6 : 1.8)); e.wvx = Math.sin(e.yaw - dr) * e.sp; e.wvz = Math.cos(e.yaw - dr) * e.sp;
      if (raus) e.fvy -= R.g * .7 * dt; else if (nass) { const sprung = up > 0 && e.sp > c.V * .75 && e.pos.y > ober - .5; if (sprung) { e.fvy = 5 + e.sp * .45; e.pos.y = ober + .06; R.sound('splash'); S.blubb(e, 16, W + .05); } else { let y = up * v * .6; if (up > 0) y = Math.min(y, (ober - e.pos.y) * 4); else if (!up) y = Math.sin(R.time * 1.4 + e.t) * .08; e.fvy += (y - e.fvy) * Math.min(1, dt * 3.5); } }
      else { const luft = e.pos.y - land; if (luft > 60 && up > 0) up = 0; if (up > 0 && amBoden) { e.hebt = true; e.fvy = 3; R.sound('jump'); } if (amBoden && up <= 0) { e.hebt = false; e.fvy = -.5; } else { e.hebt = true; e.fvy += (up * Math.max(3, c.V * .55) + (up || amBoden ? 0 : Math.sin(R.time * 2 + e.t) * .15) - e.fvy) * Math.min(1, dt * 4); } }
      const cx = A.x0 + A.w / 2, cz = A.z0 + A.d / 2, rx = A.w / 2 + (nass ? -.5 : 12), rz = A.d / 2 + (nass ? -.5 : 12); let dx = e.wvx * dt, dz = e.wvz * dt; if (Math.abs(e.pos.x + dx - cx) > rx && dx * (e.pos.x - cx) > 0) dx = 0; if (Math.abs(e.pos.z + dz - cz) > rz && dz * (e.pos.z - cz) > 0) dz = 0;
      const n = S.nase(e, dx, dz); dx *= n; dz *= n; if (n < .3) e.sp *= Math.exp(-6 * dt); const y0 = e.pos.y;
      /* Ufer: Schwimmtiere bleiben im Tiefen */
      if (nass && W != null) { const L = Math.max(e.half.x, e.half.z) * z, l = Math.hypot(dx, dz) || 1, flach = (x, y) => heightAt(R.W, x, y) > W - H * .55; if (flach(e.pos.x + dx + dx / l * L, e.pos.z + dz + dz / l * L) && !flach(e.pos.x, e.pos.z)) { const fx = flach(e.pos.x + dx + Math.sign(dx) * L, e.pos.z), fz = flach(e.pos.x, e.pos.z + dz + Math.sign(dz) * L); if (fx || !fz) dx = 0; if (fz || !fx) dz = 0; } }
      R.walk(e, dx, e.fvy * dt, dz, R.fly); if (nass && W != null) { if (raus && e.pos.y <= ober) { e.fvy = -2.5; R.sound('splash'); S.blubb(e, 18, W + .05); } else if (!raus && e.pos.y > ober && e.fvy < 3) e.pos.y = Math.max(ober, y0 - dt * 2); } else if (!nass && W != null && e.pos.y < W) { e.pos.y = W; if (e.fvy < 0) e.fvy = 0; }
      const g2 = Math.max(R.floor(e.pos.x, e.pos.y + .5, e.pos.z, e), nass || W == null ? -1e9 : W); e.ground = !nass && e.pos.y < g2 + .1; if (e.ground && e.fvy <= 0) { e.hebt = false; } e.sitzt = e.ground && !e.hebt; if (e.hitY && e.fvy > 0) e.fvy = 0;
      const pit = e.ground ? 0 : clamp(Math.atan2(-e.fvy, Math.max(e.sp, 2)), -.9, .9) * .85, kk = Math.min(1, dt * 5); const lw = e.ground ? 0 : e.lehn; e.rx += ((dr ? lw : pit) - e.rx) * kk; e.rz += ((dr ? pit * Math.sign(dr) : lw) - e.rz) * kk; e.moved = true;
      e.atk = (e.atk || 0) - dt; if (e.atkT > 0) e.atkT -= dt; if (live && c.A !== '0' && (I.take('fire') || I.held('fire')) && e.atk <= 0) S.biss(e); if (live && e.pos.y < R.lo) R.fellOut(e);
    },
    /* Biss, Schnabelhieb oder Feuer: trifft, was vor der Schnauze ist */
    biss(e) {
      const c = e.c, f = R.dirVec(e, 'f'); e.atk = .6; e.atkT = .4; R.anim(e, 'attack', true); if (c.A === 's') { let t = null, b = 24; for (const x of R.ents) if ((x.foe || x.hp > 0) && !x.dead && !x.dying && x !== e && x !== R.fz.h) { p0.copy(x.pos).sub(e.pos); const l = p0.length(); if (l < b && p0.normalize().dot(f) > .5) { b = l; t = x; } } const d = t ? R.center(t).sub(R.center(e)).normalize() : f.clone().setY(-Math.sin(e.rx)); R.sound('shoot'); R.bolt(e, d, c.D, 'player', { ball: 1, col: '#FF8A2B', s: 1.5, splash: 1.5, v: 24 }); return; }
      snd.play('step'); const L = Math.max(e.half.x, e.half.z) * e.size; let hit = false; for (const x of R.ents) if ((x.foe || x.hp) && !x.dead && !x.dying && x !== e && x !== R.fz.h) { const vx = x.pos.x - e.pos.x, vz = x.pos.z - e.pos.z, l = Math.hypot(vx, vz); if (Math.abs(R.center(x).y - R.center(e).y) < hoch(e) * .5 + x.half.y * x.size + .8 && l < L + 1.3 + (x.rad || Math.max(x.half.x, x.half.z) * x.size) && (vx * f.x + vz * f.z) > l * .3) { R.hurt(x, c.D, e); hit = true; } } if (hit) R.shake = .12;
    }
  };
  return S;
}
