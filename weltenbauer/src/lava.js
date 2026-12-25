/* Lava im Spiel: Böden breiten sich aus (Block l_lava) und heiße Lava tut weh (W.env.lavaHeiss: 0 = harmlos, 1 = kostet ein Herz, fehlt = siehe lavaHeiss() unten).
   Die Laufzeit teilt sich das Gelände mit dem Editor: vor der ersten Änderung bekommt sie eine eigene Kopie der Bodenarten, die gebaute Welt bleibt also, wie sie ist.
   makeLava(R) hängt sich an die Laufzeit R; LX ist der Block-Befehl für interp.js (this = Interp). */
import { heightAt, LAVA, KALT, GROUNDS } from './world.js';
const zufall = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
/* weiches Rauschen 0…1 auf dem 1-m-Raster: gibt dem Rand Zungen und Buchten */
const weich = (x, z, g) => { x /= g; z /= g; const a = Math.floor(x), b = Math.floor(z), u = x - a, v = z - b, U = u * u * (3 - 2 * u), V = v * v * (3 - 2 * v), p = zufall(a, b), q = zufall(a + 1, b), r = zufall(a, b + 1), s = zufall(a + 1, b + 1); return p + (q - p) * U + (r + (s - r) * U - p - (q - p) * U) * V; };

/* Baut ein Objekt mit dem Block Lava auf? Dann ist sie auch ohne gemalte Lava heiß, solange niemand etwas anderes einstellt. */
export const lavaBlock = W => W.objs.some(o => { if (!o.bl) return false; const s = JSON.stringify(o.bl); return s.includes('l_lava') && /"l_lava"[^{}]*"fields":\{[^{}]*"A":"7"/.test(s.replace(/\\/g, '')); });
export const lavaHeiss = W => !!(W.env.lavaHeiss ?? lavaBlock(W));

export function makeLava(R) {
  const S = {
    heiss: lavaHeiss(R.W), alt: null, laeuft: new Set(), takt: 0, hopT: 0,
    /* eigene Bodenarten für dieses Spiel */
    eigen() { if (!S.alt) { const t = R.W.terrain; S.alt = t.c; R.W.terrain = { ...t, c: t.c.slice() }; } return R.W.terrain; },
    /* Wann kommt die Front an welchem Eckpunkt an? Kürzeste Wege vom Mittelpunkt aus: bergab schnell, bergauf zäh. Gibt [Eckpunkt, Zeit 0…1] sortiert zurück. */
    plan(x, z, r) {
      const t = R.W.terrain, a = R.W.area, s = t.w + 1, cx = x - a.x0, cz = z - a.z0, X = Math.round(cx), Z = Math.round(cz), L = Math.ceil(r) + 1, n = 2 * L + 1, D = new Float64Array(n * n).fill(1e9), H = [], out = [];
      const drin = (i, j) => { const u = X + i, v = Z + j; if (u < 0 || v < 0 || u > t.w || v > t.d) return false; const d = Math.hypot(u - cx, v - cz); return d <= r * (.74 + .34 * weich(u, v, Math.max(2.5, r * .3))) || d < .8; };
      const rein = (k, w) => { let i = H.length; H.push([k, w]); while (i) { const p = i - 1 >> 1; if (H[p][1] <= w) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } }, raus = () => { const o = H[0], e = H.pop(); if (H.length) { H[0] = e; let i = 0; for (; ;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][1] < H[c][1]) c++; if (H[c][1] >= H[i][1]) break; [H[c], H[i]] = [H[i], H[c]]; i = c; } } return o; };
      const st = L * n + L; if (!drin(0, 0)) return out; D[st] = 0; rein(st, 0);
      while (H.length) { const [k, w] = raus(); if (w > D[k]) continue; const i = k % n - L, j = (k / n | 0) - L, q = (Z + j) * s + X + i; out.push([q, w]);
        for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { if (!u && !v) continue; const e = i + u, f = j + v; if (Math.abs(e) > L || Math.abs(f) > L || !drin(e, f)) continue; const p = (Z + f) * s + X + e, dh = t.h[p] - t.h[q], c = w + Math.hypot(u, v) * (.55 + .9 * weich(X + e, Z + f, 2.2)) * (dh > 0 ? 1 + 4 * dh : 1 / (1 - 1.6 * dh)), m = (f + L) * n + e + L; if (c < D[m]) { D[m] = c; rein(m, c); } } }
      const max = out.length ? out[out.length - 1][1] || 1 : 1; for (const o of out) o[1] /= max; return out;
    },
    /* der Block: läuft sec Sekunden. ziel = Bodennummer; 'kalt' verwandelt nur Lava, 'alt' stellt den gebauten Boden wieder her */
    *breite(e, ziel, r, sec) {
      const t = S.eigen(), T = R.view.terrain, B = T.boden, s = t.w + 1, kalt = ziel === 'kalt', zur = ziel === 'alt', P = S.plan(e.pos.x, e.pos.z, r), fade = Math.min(.9, Math.max(.05, sec * .2)), lauf = Math.max(0, sec - fade), me = { t: R.time, x: e.pos.x, z: e.pos.z, r }, g = kalt || zur ? 0 : Math.max(0, Math.min(GROUNDS.length - 1, ziel | 0));
      if (!P.length) return; if (kalt || zur) for (const o of S.laeuft) if (o.lava && Math.hypot(o.x - me.x, o.z - me.z) < r) o.stopp = true; me.lava = !kalt && !zur && g === LAVA; S.laeuft.add(me); B.brauche([kalt ? KALT : g]);
      /* aufräumen; auch wenn der Block mitten im Einblenden abgebrochen wurde (Figur weg, Spiel angehalten) */
      me.ende = () => { if (!S.laeuft.delete(me)) return; if (ab < P.length && B.mix) { D = B.mix.image.data; for (const o of P) if (o[2] && !o[3]) D[o[0] * 4] = D[o[0] * 4 + 1] = 0; B.mischNeu(0, 0, t.w, t.d); } if (!S.laeuft.size) B.mischPause(); };
      const nach = i => kalt ? (t.c[i] === LAVA ? KALT : -1) : zur ? S.alt[i] : g; let D = B.mischAn(), ab = 0, zeit = 0, an = 0, letzt = -1;
      try {
        while (ab < P.length) {
          zeit += R.dt; an += R.dt; me.t = R.time; const ende = zeit >= sec || me.stopp; if (!ende && an < .04) { yield; continue; } an = 0; let x1 = 1e9, z1 = 1e9, x2 = -1, z2 = -1, fest = false; D = B.mischAn();
          for (let k = ab; k < P.length; k++) {
            const [i, w, los] = P[k]; if (w * lauf > zeit && !(ende && !me.stopp)) { if (me.stopp) { ab = P.length; } break; } if (P[k][3]) { if (k === ab) ab++; continue; }
            if (!los) { const z = nach(i); if (z < 0 || z === t.c[i]) { P[k][3] = true; if (k === ab) ab++; continue; } P[k][2] = z + 1; }
            const z = P[k][2] - 1, j = i * 4, u = i % s, v = i / s | 0, f = ende ? 1 : Math.min(1, (zeit - w * lauf) / fade); if (f >= 1) { t.c[i] = z; D[j] = D[j + 1] = 0; P[k][3] = true; fest = true; if (k === ab) ab++; } else { D[j] = z; D[j + 1] = Math.max(1, f * 255); }
            if (u < x1) x1 = u; if (u > x2) x2 = u; if (v < z1) z1 = v; if (v > z2) z2 = v;
          }
          if (x2 >= 0) { B.mischNeu(x1, z1, x2, z2); if (fest) T.farbe(x1, z1, x2, z2); if (me.lava && zeit - letzt > .25) { letzt = zeit; S.funken(P, zeit / Math.max(.1, lauf)); } }
          if (ab < P.length) yield;
        }
      } finally { me.ende(); }
    },
    /* kleine Glutfunken an der Front */
    funken(P, w) { if (w > 1) return; const a = R.W.area, s = R.W.terrain.w + 1; let k = 0; while (k < P.length && P[k][1] < w) k += 1 + (P.length >> 6); k = Math.min(P.length - 1, Math.max(0, k - (Math.random() * P.length * .06 | 0))); const i = P[k][0], q = R.player ? R.player.pos.clone() : null; if (!q) return; q.set(a.x0 + i % s, R.W.terrain.h[i] + .15, a.z0 + (i / s | 0)); R.burst(q, ['#FFB02E', '#FF6A1F', '#FFE27A'], 3, 2.6, { s: .1, g: 5, t: .7 }); },
    /* Wie viel Lava liegt an diesem Punkt? 0…1, wie im Bild gemischt */
    anteil(x, z) { const t = R.W.terrain, a = R.W.area, X = x - a.x0, Z = z - a.z0; if (X < 0 || Z < 0 || X >= t.w || Z >= t.d) return 0; const i = X | 0, j = Z | 0, u = X - i, v = Z - j, k = j * (t.w + 1) + i, L = q => t.c[q] === LAVA ? 1 : 0; return (L(k) * (1 - u) + L(k + 1) * u) * (1 - v) + (L(k + t.w + 1) * (1 - u) + L(k + t.w + 2) * u) * v; },
    /* steht e wirklich auf dem Lavaboden (nicht in der Luft, nicht auf einem Objekt)? */
    steht(e) { const p = e.pos; if (!e.ground || S.anteil(p.x, p.z) < .55 || p.y - heightAt(R.W, p.x, p.z) > .45) return false; const h = R.ray(p.x, p.y + .5, p.z, 0, -1, 0, 1.2, e); return !!h && !h.ent; },
    hopse(e) { const v = Math.sqrt(2 * R.g * 1.1); if (e.body && e.body.isDynamic()) { const l = e.body.linvel(); e.body.setLinvel({ x: l.x, y: Math.min(v, 6), z: l.z }, true); } else e.vel.y = v; e.ground = false; R.burst(e.pos, ['#FF6A1F', '#FFB02E', '#5B5670'], 9, 3.4, { s: .13, t: .6 }); },
    step(dt) {
      for (const o of S.laeuft) if (R.time - o.t > .5) o.ende(); if (!S.heiss) return; const e = R.player; S.hopT -= dt;
      if (e && !e.dead && !e.dying && !e.flyer && !e.halter && S.hopT <= 0 && e.vel.y <= .5 && S.steht(e)) { S.hopT = .3; if (!(R.inv > 0)) R.hurt(e, 1); if (R.state === 'play') S.hopse(e); }
      /* Gegner und Einheiten: jede Sekunde ein Treffer; wer schon beim Start auf Lava steht, ist dort zu Hause */
      if ((S.takt -= dt) > 0) return; S.takt = .25; for (const x of R.ents) { if (x === e || !x.walker || x.dead || x.dying || x.flyer || !(x.foe || x.unit) || !x.hp) continue; x.hitzefest ??= S.anteil(x.start.x, x.start.z) > .4 && !S.alt; if (x.hitzefest || (x.lavaT || 0) > R.time || !S.steht(x)) continue; x.lavaT = R.time + 1; R.hurt(x, 1); R.burst(x.pos, ['#FF6A1F', '#FFB02E'], 6, 2.6, { s: .12, t: .5 }); }
    }
  };
  return S;
}
/* Ziele des Blocks: [Anzeige, Wert]; Zahlen sind Nummern in GROUNDS */
const fnum = (b, n, d) => { const v = +(b.fields && b.fields[n] != null ? b.fields[n] : d); return Number.isFinite(v) ? v : d; };
export const LX = { *l_lava(b, e) { const a = String(b.fields && b.fields.A || LAVA); yield* this.rt.lava.breite(e, a === 'kalt' || a === 'alt' ? a : +a, Math.max(1, Math.min(60, fnum(b, 'R', 8))), Math.max(0, fnum(b, 'S', 10))); } };
