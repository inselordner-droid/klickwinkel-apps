/* Berechnet die eigenen Geräusche (keine fremden Aufnahmen) → assets/klang/*.mp3. Aufruf: node tools/klaenge.mjs (braucht ffmpeg) */
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const R = 22050, OUT = path.join(import.meta.dirname, '../assets/klang'); let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x3fffffff) - 1, { sin, exp, PI, min, max, abs, pow, tanh } = Math, T = 2 * PI;
const buf = (d, f) => { const a = new Float32Array(R * d | 0); for (let i = 0; i < a.length; i++) a[i] = f(i / R, i); return a; };
/* Rauschen durch ein bewegliches Filter: c(t) Mittenfrequenz, q Güte, Ausgang tief/band/hoch */
const noise = (d, c, q, kind, env) => { let lo = 0, ba = 0; return buf(d, t => { const f = 2 * sin(PI * min(c(t), R / 6.5) / R), hi = rnd() - lo - ba / q; ba += f * hi; lo += f * ba; return { tief: lo, band: ba, hoch: hi }[kind] * env(t); }); };
const tone = (d, fr, env, h = [1]) => { let p = 0; return buf(d, t => { p += fr(t) / R; return h.reduce((s, a, k) => s + a * sin(T * p * (k + 1)), 0) * env(t); }); };
const mix = (...l) => { const a = new Float32Array(max(...l.map(x => x.length))); for (const x of l) for (let i = 0; i < x.length; i++) a[i] += x[i]; return a; }, gain = (a, g) => a.map(v => v * g), at = (a, t) => { const o = new Float32Array(a.length + (t * R | 0)); o.set(a, t * R | 0); return o; };
const hit = (a, k) => t => min(1, t / a) * exp(-t * k), bell = (d, p = 1) => t => pow(max(0, sin(PI * min(1, t / d))), p);
const S = {
  boom: () => mix(noise(1.1, t => 1800 * exp(-t * 5) + 90, .9, 'tief', hit(.004, 4)), gain(tone(1.1, t => 42 + 90 * exp(-t * 14), hit(.005, 4.5)), .9)).map(v => tanh(v * 2.2)),
  boost: () => mix(noise(.9, t => 300 + 2600 * t / .9, 2.2, 'band', bell(.9, .7)), gain(tone(.9, t => 130 + 520 * pow(t / .9, 1.5), bell(.9), [1, .5, .3, .2]), .22)),
  break: () => mix(noise(.8, () => 2600, 1.2, 'band', hit(.002, 16)), ...[0, .05, .09, .16, .22, .31].map((s, i) => at(gain(mix(noise(.2, () => 900 + 420 * i, 5, 'band', hit(.001, 30)), gain(tone(.2, () => 260 + 130 * ((i * 3) % 5), hit(.001, 34), [1, .4, .5]), .5)), 1 - i * .12), s))),
  /* Jubel: aufsteigende Fanfare mit Glitzern statt Stimmen */
  cheer: () => mix(...[523.25, 659.25, 783.99, 1046.5].map((f, i) => at(gain(tone(i === 3 ? 1.5 : .5, t => f * (1 + .003 * sin(T * 6 * t)), hit(.008, i === 3 ? 2.2 : 6), [1, .55, .4, .2, .1]), .5), i * .13)), ...[523.25, 659.25, 783.99].map(f => at(gain(tone(1.5, () => f, hit(.01, 2.4), [1, .4, .2]), .28), .39)), ...Array.from({ length: 12 }, (_, i) => at(gain(tone(.3, () => [2093, 2637, 3136, 3951][(i * 7) % 4], hit(.002, 14)), .13), .45 + i * .075))),
  door: () => mix(gain(noise(.8, t => 420 + 160 * sin(t * 21), 9, 'band', bell(.8, .6)), .7), gain(tone(.75, t => 95 + 60 * t + 14 * sin(T * 17 * t), t => bell(.75)(t) * (.6 + .4 * sin(T * 23 * t)), [1, .7, .5, .4, .3]), .22), at(mix(noise(.3, () => 500, 1, 'tief', hit(.002, 22)), tone(.3, t => 70 + 70 * exp(-t * 30), hit(.002, 18))), .76)),
  /* Schleife: nur ganze Perioden in 0,7 s */
  engine: () => buf(.7, t => { const f = 60 / .7; let s = 0; for (let k = 1; k < 9; k++) s += sin(T * f * k * t + k * k) / k; return tanh(s * 1.3) * (.8 + .2 * sin(T * f / 2 * t)); }),
  power: () => mix(...[523, 659, 784, 1047, 1319].map((f, i) => at(gain(tone(.2, () => f, hit(.004, 15), [1, .25, .3]), .7), i * .065))),
  skid: () => mix(gain(noise(.8, t => 1250 - 250 * t + 60 * sin(t * 60), 9, 'band', bell(.8, .5)), 1), gain(tone(.8, t => 930 - 170 * t + 28 * sin(T * 31 * t), bell(.8, .5), [1, .5, .3]), .16)),
  splash: () => mix(noise(.9, t => 3200 * exp(-t * 3.4) + 350, .9, 'band', hit(.012, 5.5)), ...[.12, .22, .3, .42, .5].map((s, i) => at(gain(tone(.12, t => 420 + 90 * i + 2600 * t, hit(.004, 26)), .25), s))),
  warp: () => mix(gain(tone(1.1, t => 220 * pow(6, t / 1.1) * (1 + .04 * sin(T * 11 * t)), bell(1.1, .7), [1, .3, .2]), .6), gain(tone(1.1, t => 221.5 * pow(6, t / 1.1) * 1.5, bell(1.1), [1]), .3), gain(noise(1.1, t => 500 + 3000 * t, 6, 'band', bell(1.1)), .35)) };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'klang-')); for (const [n, f] of Object.entries(S)) { const a = f(); let m = 0, q = 0; for (const v of a) { m = max(m, abs(v)); q += v * v; } const g = min(.85 / m, .14 / Math.sqrt(q / a.length)), b = Buffer.alloc(a.length * 2), L = a.length; for (let i = 0; i < L; i++) b.writeInt16LE(a[i] * g * (n === 'engine' ? 1 : min(1, (L - i) / 400)) * 32767 | 0, i * 2); fs.writeFileSync(tmp + '/a.raw', b); execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 's16le', '-ar', R, '-ac', 1, '-i', tmp + '/a.raw', '-b:a', '48k', path.join(OUT, n + '.mp3')]); }
fs.rmSync(tmp, { recursive: true });
