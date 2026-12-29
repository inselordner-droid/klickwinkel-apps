/* Aufgenommene Stimme für die festen Texte (Einstieg, Aufgabenkarten).
   node tools/stimme.mjs texte            → Textblöcke für ElevenLabs (Zeilen mit Pausen dazwischen)
   node tools/stimme.mjs schneiden DIR    → DIR/1.mp3 … an den Pausen trennen → assets/stimme/*.mp3 (braucht ffmpeg) */
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync, spawnSync } from 'node:child_process';
const ROOT = path.join(import.meta.dirname, '..'), src = fs.readFileSync(path.join(ROOT, 'src/aufgaben.js'), 'utf8').replace(/^import .*$/gm, '').replace(/^export /gm, '');
const { AUFGABEN, TOUR, LOB } = new Function('Cat', 'heads', 'BEHX', 'heightAt', 'FIG', src + ';return { AUFGABEN, TOUR, LOB };')({}, 0, {}, 0, '');
export const ZEILEN = [...Object.entries(TOUR).map(([k, t]) => ['tour-' + k, t]), ...LOB.map((t, i) => ['lob-' + i, t]), ...AUFGABEN.flatMap(a => [[a.id, a.n + '. ' + a.d], [a.id + '-t', 'Tipp: ' + a.tipp]])];
const N = 9, BLOCK = []; for (let i = 0; i < ZEILEN.length; i += N) BLOCK.push(ZEILEN.slice(i, i + N));
const [, , was, dir] = process.argv;
if (was === 'texte') { BLOCK.forEach((b, i) => console.log(`## ${i + 1}\n` + b.map(z => z[1]).join(' <break time="2.5s" /> ') + '\n')); console.log('Zeichen', ZEILEN.reduce((s, z) => s + z[1].length, 0), 'Zeilen', ZEILEN.length); }
if (was === 'schneiden') {
  const out = path.join(ROOT, 'assets/stimme'); fs.mkdirSync(out, { recursive: true }); let ok = 0;
  BLOCK.forEach((b, i) => { const f = path.join(dir, i + 1 + '.mp3'); if (!fs.existsSync(f)) { console.log('fehlt', f); return; } const log = spawnSync('ffmpeg', ['-i', f, '-af', 'silencedetect=noise=-42dB:d=1.7', '-f', 'null', '-'], { encoding: 'utf8' }).stderr, a = [...log.matchAll(/silence_start: ([\d.]+)/g)].map(m => +m[1]), e = [...log.matchAll(/silence_end: ([\d.]+)/g)].map(m => +m[1]);
    const teile = []; let s = 0; a.forEach((x, k) => { if (x - s > .3) teile.push([s, x]); s = e[k] ?? 1e9; }); const dur = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' }); if (dur - s > .3) teile.push([s, dur]);
    if (teile.length !== b.length) { console.log(`Block ${i + 1}: ${teile.length} Teile statt ${b.length}`, teile.map(t => t.map(x => x.toFixed(1)).join('-')).join(' ')); return; }
    teile.forEach(([x, y], k) => { execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(Math.max(0, x - .05)), '-to', String(y + .15), '-i', f, '-af', 'loudnorm=I=-18:TP=-2,afade=t=in:d=0.02', '-ac', '1', '-ar', '24000', '-b:a', '40k', path.join(out, b[k][0] + '.mp3')]); ok++; console.log(b[k][0], (y - x).toFixed(1) + 's', (b[k][1].length / (y - x)).toFixed(0) + ' Z/s'); }); });
  console.log(ok, 'von', ZEILEN.length);
}
