#!/usr/bin/env node
// Prüft alle Proc-Modelle (bbox vs. s, Dreiecke, NaN, Normalen, Windung) und rendert Vorschaubilder.
//   node tools/proc/thumbs.mjs                      alles: schreibt src/proc-sizes.js, assets/proc/thumbs.webp + Kontaktbögen
//   node tools/proc/thumbs.mjs --only=tiere/,k=fahrzeuge,proc/hund  nur passende (id enthält Text / k=Kategorie), schreibt NICHTS ins Projekt
//   --file=proc-tiere   lädt nur diese Quelldatei (unabhängig von kaputten anderen Dateien), implizit wie --only (schreibt nichts ins Projekt)
//   Optionen: --out=<Ordner für Kontaktbögen> --cell=256 --cols=6 --per=24 --nosheet --nocheck
import { build } from 'esbuild';
import puppeteer from 'puppeteer-core';
import * as THREE from 'three';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const arg = Object.fromEntries(process.argv.slice(2).map(a => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const OUT = arg.out || 'proc-out';
fs.mkdirSync(OUT, { recursive: true });
const t0 = Date.now();
const files = arg.file ? String(arg.file).split(',').map(f => path.join(ROOT, 'src', f.replace(/\.js$/, '') + '.js')) : [];   // --file=proc-tiere: nur diese Datei laden (ohne proc.js)
const imp = f => import(pathToFileURL(f).href);
let PROC, PROC_PACK;
if (files.length) { ({ L: PROC } = await imp(path.join(ROOT, 'src/proc-core.js'))); for (const f of files) await imp(f); PROC_PACK = { cell: 96, cols: 16 }; }
else ({ PROC, PROC_PACK } = await imp(path.join(ROOT, 'src/proc.js')));
const only = arg.only ? String(arg.only).split(',') : (files.length ? [''] : null);
const failed = new Set();
const sel = PROC.filter(m => !only || only.some(o => o.startsWith('k=') ? m.k === o.slice(2) : m.id.includes(o)));

// ---- Prüfung ----
const sizes = {}, warns = [], r2 = v => Math.round(v * 100) / 100, ids = new Set(), TRI = [];
let tris = 0;
for (const m of PROC) {
  if (ids.has(m.id)) warns.push(`${m.id}: doppelte id`); ids.add(m.id);
  if (!/^proc\/[a-z0-9]+(-[a-z0-9]+)*$/.test(m.id)) warns.push(`${m.id}: id nicht kebab/ascii`);
  if (only && !sel.includes(m)) continue;
  let g; try { g = m.build(THREE); } catch (e) { failed.add(m); warns.push(`${m.id}: build wirft ${e.stack.split('\n').slice(0, 3).join(' | ')}`); continue; }
  const p = g.attributes.position.array, c = g.attributes.color?.array, n = g.attributes.normal?.array, N = p.length / 3, tri = N / 3;
  if (!c) warns.push(`${m.id}: keine Farben`); if (g.attributes.uv) warns.push(`${m.id}: hat uv`);
  if (![...p, ...(c || []), ...(n || [])].every(Number.isFinite)) warns.push(`${m.id}: NaN/Infinity`);
  let bad = 0, vol = 0; for (let i = 0; i < N; i++) if (Math.abs(Math.hypot(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]) - 1) > .01) bad++;
  for (let i = 0; i < N; i += 3) { const a = i * 3; vol += p[a] * (p[a + 4] * p[a + 8] - p[a + 5] * p[a + 7]) - p[a + 1] * (p[a + 3] * p[a + 8] - p[a + 5] * p[a + 6]) + p[a + 2] * (p[a + 3] * p[a + 7] - p[a + 4] * p[a + 6]); }
  if (bad) warns.push(`${m.id}: ${bad} Normalen ohne Länge 1`);
  if (vol < 0) warns.push(`${m.id}: Gesamtvolumen negativ (Windung innen?)`);
  g.computeBoundingBox(); const b = g.boundingBox, s = [r2(b.max.x - b.min.x), r2(b.max.y - b.min.y), r2(b.max.z - b.min.z)];
  sizes[m.id] = s; tris += tri; TRI.push([m.id, tri]);
  if (tri < 8 || tri > 1200) warns.push(`${m.id}: ${tri} Dreiecke`);
  if (Math.abs(b.min.y) > .02) warns.push(`${m.id}: Unterkante y=${r2(b.min.y)}`);
  if (!only && s.some((v, i) => Math.abs(v - (m.s[i] || 0)) > .015)) m._fix = 1;
}
console.log(`${sel.length}/${PROC.length} Modelle, ${tris} Dreiecke, Quellgröße ${fs.readdirSync(path.join(ROOT, 'src')).filter(f => /^proc/.test(f) && f !== 'proc-sizes.js').reduce((a, f) => a + fs.statSync(path.join(ROOT, 'src', f)).size, 0)} B`);
if (!only) {
  const txt = `// AUTOMATISCH von tools/proc/thumbs.mjs geschrieben (Bounding-Box-Größen). Nicht von Hand ändern.\nexport const SZ = {\n${Object.entries(sizes).map(([k, v]) => `  '${k}': [${v}],`).join('\n')}\n};\n`;
  const f = path.join(ROOT, 'src/proc-sizes.js'); if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== txt) { fs.writeFileSync(f, txt); console.log('proc-sizes.js aktualisiert (erneut starten, damit s übernommen ist)'); }
}
console.log(warns.length ? 'WARNUNGEN:\n' + warns.join('\n') : 'keine Warnungen');
if (arg.nosheet) process.exit(0);

// ---- Rendern ----
const entry = `import * as THREE from 'three'; ${files.length ? files.map(f => `import ${JSON.stringify(f)};`).join('') + `import { L as PROC } from ${JSON.stringify(path.join(ROOT, 'src/proc-core.js'))};` : `import { PROC } from ${JSON.stringify(path.join(ROOT, 'src/proc.js'))};`}
const D = new THREE.Vector3(.62, .6, 1).normalize();
window.R = (idx, cell, cols, label, ss) => {
  const rows = Math.ceil(idx.length / cols), sheet = document.createElement('canvas'); sheet.width = cell * cols; sheet.height = cell * rows + 0; const ctx = sheet.getContext('2d');
  const rd = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); rd.setPixelRatio(1); rd.setSize(cell * ss, cell * ss, false); rd.setClearColor(0, 0);
  const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x8a93a8, 1.6)); const dl = new THREE.DirectionalLight(0xfff4e0, 2.4); dl.position.set(-3, 7, 5); sc.add(dl);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 1000);
  idx.forEach((pi, n) => {
    const m = PROC[pi], g = m.build(THREE); g.computeBoundingBox(); const bb = g.boundingBox, ctr = bb.getCenter(new THREE.Vector3());
    const mat = m.emissive ? new THREE.MeshBasicMaterial({ vertexColors: true }) : new THREE.MeshLambertMaterial({ vertexColors: true });
    if (m.opacity) { mat.transparent = true; mat.opacity = m.opacity; } if (m.double) mat.side = THREE.DoubleSide;
    const mesh = new THREE.Mesh(g, mat); sc.add(mesh);
    cam.position.copy(ctr).addScaledVector(D, 100); cam.lookAt(ctr); cam.updateMatrixWorld(); const inv = cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < 8; i++) { const v = new THREE.Vector3(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).applyMatrix4(inv); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
    const h = Math.max(x1 - x0, y1 - y0) / 2 * 1.1 + .01, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; cam.left = cx - h; cam.right = cx + h; cam.top = cy + h; cam.bottom = cy - h; cam.updateProjectionMatrix();
    rd.render(sc, cam); const X = (n % cols) * cell, Y = Math.floor(n / cols) * cell; ctx.drawImage(rd.domElement, X, Y, cell, cell);
    if (label) { ctx.font = 'bold ' + Math.round(cell / 19) + 'px sans-serif'; ctx.fillStyle = '#123'; ctx.fillText(pi + ' ' + m.id.slice(5), X + 4, Y + cell - 5); }
    sc.remove(mesh); g.dispose(); mat.dispose();
  });
  return sheet.toDataURL(label ? 'image/png' : 'image/webp', .92);
};`;
const bundle = await build({ stdin: { contents: entry, resolveDir: ROOT, loader: 'js' }, bundle: true, write: false, format: 'iife', platform: 'browser', logLevel: 'error', nodePaths: [path.join(ROOT, 'node_modules')] });
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage(); page.on('pageerror', e => console.log('PAGEERR', e.message)); page.on('console', m => m.type() === 'error' && console.log('CONSOLE', m.text()));
  await page.setContent('<html><body></body></html>'); await page.addScriptTag({ content: bundle.outputFiles[0].text });
  const save = (url, f) => fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64'));
  const all = sel.filter(m => !failed.has(m)).map(m => PROC.indexOf(m));
  if (!only) { // Vorschaubild für die App
    const url = await page.evaluate((a, c, k) => window.R(a, c, k, false, 2), all, PROC_PACK.cell, PROC_PACK.cols);
    const f = path.join(ROOT, 'assets/proc/thumbs.webp'); fs.mkdirSync(path.dirname(f), { recursive: true }); save(url, f); console.log('thumbs.webp', fs.statSync(f).size, 'B');
  }
  const cell = +arg.cell || 256, cols = +arg.cols || 6, per = +arg.per || 24, pre = only ? 'sheet-sel' : 'sheet';
  for (let i = 0, n = 1; i < all.length; i += per, n++) { const f = path.join(OUT, `${pre}-${n}.png`); save(await page.evaluate((a, c, k) => window.R(a, c, k, true, 1), all.slice(i, i + per), cell, cols), f); console.log(f, `(${all.slice(i, i + per).map(j => j).join(',') .slice(0, 40)}…)`); }
} finally { await browser.close(); }
console.log(`fertig in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
