// Importer-Test: bündelt den Importer, startet einen lokalen Server und headless Chrome,
// importiert alle Testdateien, prüft die Ergebnisse und schreibt einen Kontaktbogen (PNG).
// Aufruf: node tests/import/run.mjs [--nur teil-der-id] [--breite 4]
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import puppeteer from 'puppeteer-core';
import { zipSync } from 'fflate';
import { FAELLE } from './faelle.mjs';

const hier = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(hier, '../..');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const argv = process.argv.slice(2);
const nur = argv.includes('--nur') ? argv[argv.indexOf('--nur') + 1] : null;
const arbeiter = argv.includes('--breite') ? Number(argv[argv.indexOf('--breite') + 1]) : 4;
const t0 = Date.now();

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'weltenbauer-import-'));
fs.mkdirSync(path.join(tmp, 'gen'));
fs.mkdirSync(path.join(hier, 'out'), { recursive: true });

// ---------------------------------------------------------------- Bündeln
await build({
  entryPoints: [path.join(hier, 'harness.js')],
  outdir: path.join(tmp, 'app'),
  bundle: true, splitting: true, format: 'esm', platform: 'browser', target: 'es2022',
  logLevel: 'error', nodePaths: [path.join(app, 'node_modules')],
});
const dracoQuelle = path.join(app, 'node_modules/three/examples/jsm/libs/draco');
fs.mkdirSync(path.join(tmp, 'app/draco'), { recursive: true });
for (const f of ['draco_wasm_wrapper.js', 'draco_decoder.wasm', 'draco_decoder.js']) fs.copyFileSync(path.join(dracoQuelle, f), path.join(tmp, 'app/draco', f));
fs.writeFileSync(path.join(tmp, 'index.html'), '<!doctype html><meta charset="utf-8"><title>test</title><script type="module" src="/app/harness.js"></script>');
const chunkGroessen = fs.readdirSync(path.join(tmp, 'app')).filter((f) => f.endsWith('.js')).map((f) => [f, fs.statSync(path.join(tmp, 'app', f)).size]);

// ---------------------------------------------------------------- erzeugte Testdateien
function stlLesen(p) {
  const b = fs.readFileSync(p);
  return { kopf: b.subarray(0, 80), n: b.readUInt32LE(80), b };
}
function stlSkaliert(quelle, faktor, ziel) {
  const { b, n } = stlLesen(quelle);
  const o = Buffer.from(b);
  for (let i = 0; i < n; i++) {
    const off = 84 + i * 50;
    for (let k = 0; k < 9; k++) o.writeFloatLE(o.readFloatLE(off + 12 + k * 4) * faktor, off + 12 + k * 4);
  }
  fs.writeFileSync(ziel, o);
}
stlSkaliert(path.join(hier, 'files/haus.stl'), 1000, path.join(tmp, 'gen/haus_mm.stl'));
stlSkaliert(path.join(hier, 'files/haus.stl'), 0.001, path.join(tmp, 'gen/haus_winzig.stl'));

function kugelStl(ziel, ringe, seg) { // Kugel mit ringe*seg*2 Dreiecken, Radius 1 m
  const v = (r, s) => {
    const th = (r / ringe) * Math.PI, ph = (s / seg) * 2 * Math.PI;
    return [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)];
  };
  const tris = [];
  for (let r = 0; r < ringe; r++) for (let s = 0; s < seg; s++) {
    const a = v(r, s), b = v(r + 1, s), c = v(r + 1, s + 1), d = v(r, s + 1);
    if (r > 0) tris.push([a, b, d]);
    if (r < ringe - 1) tris.push([d, b, c]);
  }
  const buf = Buffer.alloc(84 + tris.length * 50);
  buf.writeUInt32LE(tris.length, 80);
  tris.forEach((t, i) => {
    const off = 84 + i * 50;
    const u = t[1].map((x, k) => x - t[0][k]), w = t[2].map((x, k) => x - t[0][k]);
    let nrm = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const l = Math.hypot(...nrm) || 1; nrm = nrm.map((x) => x / l);
    [...nrm, ...t[0], ...t[1], ...t[2]].forEach((x, k) => buf.writeFloatLE(x, off + k * 4));
  });
  fs.writeFileSync(ziel, buf);
  return tris.length;
}
const nGross = kugelStl(path.join(tmp, 'gen/gross.stl'), 250, 300);

// nur mit --gross: 1,49 Mio. Dreiecke (muss vereinfacht werden) und 2,24 Mio. (muss abgelehnt werden)
const gross = argv.includes('--gross');
if (gross) {
  const q = fs.readFileSync(path.join(tmp, 'gen/gross.stl'));
  const n = q.readUInt32LE(80);
  for (const [name, kopien] of [['mio15.stl', 10], ['mio22.stl', 15]]) {
    const kopf = Buffer.alloc(84); kopf.writeUInt32LE(n * kopien, 80);
    fs.writeFileSync(path.join(tmp, 'gen', name), Buffer.concat([kopf, ...Array(kopien).fill(q.subarray(84))]));
  }
}

// Zip-Wächter: 310 MB Nullen (entpackt) bzw. 2001 Einträge
fs.writeFileSync(path.join(tmp, 'gen/bombe.zip'), zipSync({ 'riesig.bin': new Uint8Array(310 * 1024 * 1024) }, { level: 1 }));
const viele = {};
for (let i = 0; i < 2001; i++) viele[`d/${i}.txt`] = new Uint8Array([65]);
fs.writeFileSync(path.join(tmp, 'gen/viele.zip'), zipSync(viele, { level: 0 }));

// minimales LightWave-Objekt (LWO2): ein Quadrat aus zwei Dreiecken mit roter Oberfläche
function lwo() {
  const be32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; };
  const be16 = (n) => { const b = Buffer.alloc(2); b.writeUInt16BE(n); return b; };
  const bf = (n) => { const b = Buffer.alloc(4); b.writeFloatBE(n); return b; };
  const chunk = (id, data) => Buffer.concat([Buffer.from(id), be32(data.length), data, data.length % 2 ? Buffer.alloc(1) : Buffer.alloc(0)]);
  const str = (s) => { const b = Buffer.from(s + '\0'); return b.length % 2 ? Buffer.concat([b, Buffer.alloc(1)]) : b; };
  const vx = (i) => be16(i); // VX für Indizes < 0xFF00
  const pts = Buffer.concat([[-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1], [0, 1.5, 0]].map((p) => Buffer.concat(p.map(bf))));
  const pols = Buffer.concat([Buffer.from('FACE'), ...[[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4], [3, 2, 1, 0]].map((f) => Buffer.concat([be16(f.length), ...f.map(vx)]))]);
  const ptag = Buffer.concat([Buffer.from('SURF'), ...[0, 1, 2, 3, 4].map((i) => Buffer.concat([vx(i), be16(0)]))]);
  const surf = Buffer.concat([str('Rot'), str(''),
    chunk('COLR', Buffer.concat([bf(0.9), bf(0.1), bf(0.1), be16(0)])),
    chunk('DIFF', Buffer.concat([bf(1), be16(0)]))]);
  const body = Buffer.concat([Buffer.from('LWO2'), chunk('TAGS', str('Rot')), chunk('LAYR', Buffer.concat([be16(0), be16(0), bf(0), bf(0), bf(0), str('Ebene')])),
    chunk('PNTS', pts), chunk('POLS', pols), chunk('PTAG', ptag), chunk('SURF', surf)]);
  return Buffer.concat([Buffer.from('FORM'), be32(body.length), body]);
}
fs.writeFileSync(path.join(tmp, 'gen/dreieck.lwo'), lwo());

// Meshopt-GLB (falls optional hinterlegt)
const meshoptDatei = path.join(hier, 'files/haus_meshopt.glb');

// ---------------------------------------------------------------- Server
const angefragt = []; // alle Pfade, die der Browser vom Server geholt hat
const erlaubtePrefixe = ['/app/', '/files/', '/gen/'];
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.wasm': 'application/wasm' };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  angefragt.push(u);
  let datei = null;
  if (u === '/') datei = path.join(tmp, 'index.html');
  else if (u.startsWith('/app/')) datei = path.join(tmp, u);
  else if (u.startsWith('/files/')) datei = path.join(hier, 'files', u.slice(7));
  else if (u.startsWith('/gen/')) datei = path.join(tmp, u);
  if (!datei || !fs.existsSync(datei) || !fs.statSync(datei).isFile()) { res.statusCode = 404; return res.end('nicht da'); }
  res.setHeader('Content-Type', MIME[path.extname(datei)] || 'application/octet-stream');
  fs.createReadStream(datei).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const ursprung = `http://127.0.0.1:${port}`;

// ---------------------------------------------------------------- Browser
const browser = await puppeteer.launch({
  executablePath: CHROME, headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--no-first-run', '--disable-dev-shm-usage'],
});
const seitenProbleme = [];
const fremdeAnfragen = [];
async function neueSeite() {
  const page = await browser.newPage();
  page.on('pageerror', (e) => seitenProbleme.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') seitenProbleme.push('console.error: ' + m.text().slice(0, 300)); });
  page.on('request', (r) => {
    const u = r.url();
    if (/^(data|blob):/.test(u)) return;
    if (!u.startsWith(ursprung + '/')) fremdeAnfragen.push(u);
  });
  await page.evaluateOnNewDocument(() => {
    window.addEventListener('unhandledrejection', (e) => { (window.__unhandled = window.__unhandled || []).push(String(e.reason && e.reason.message || e.reason)); });
  });
  await page.goto(ursprung + '/', { waitUntil: 'load' });
  await page.waitForFunction('typeof window.__fall === "function"', { timeout: 20000 });
  return page;
}

let ergebnisse = [];
const fehlschlaege = [];
const extra = gross ? [
  { id: 'stl 1,5 Mio Dreiecke', files: ['../gen/mio15.stl'], tri: [50000, 125000], warn: /vereinfacht/ },
  { id: 'FEHLER stl 2,2 Mio', files: ['../gen/mio22.stl'], error: /2 Millionen/ },
] : [];
let faelle = [...FAELLE, ...extra].filter((f) => !nur || f.id.includes(nur));
faelle = faelle.filter((f) => !(f.optional && f.files && !f.files.some((p) => p.startsWith('..') ? fs.existsSync(path.join(tmp, p.slice(3))) : fs.existsSync(path.join(hier, 'files', p)))));
const queue = faelle.slice();

const seite0 = await neueSeite();
const webgl2 = await seite0.evaluate('window.__webgl2()');
if (!webgl2) { console.error('WebGL2 steht nicht zur Verfügung – Abbruch.'); await browser.close(); server.close(); process.exit(2); }

async function arbeite(page) {
  while (queue.length) {
    const f = queue.shift();
    let r;
    try {
      r = await Promise.race([
        page.evaluate((spec) => window.__fall(spec), f),
        new Promise((_, rej) => setTimeout(() => rej(new Error('HÄNGT: keine Antwort nach 90 s')), 90000)),
      ]);
    } catch (e) { r = { id: f.id, ok: false, fehler: String(e.message), haengt: true }; }
    r.spec = f;
    const un = await page.evaluate('window.__unhandled || []');
    if (un.length) { r.unhandled = un; await page.evaluate('window.__unhandled = []'); }
    ergebnisse.push(r);
  }
}
const seiten = [seite0];
for (let i = 1; i < Math.min(arbeiter, faelle.length); i++) seiten.push(await neueSeite());
await Promise.all(seiten.map(arbeite));

// ---------------------------------------------------------------- Prüfen
const reihenfolge = new Map([...FAELLE, ...extra].map((f, i) => [f.id, i]));
ergebnisse.sort((a, b) => reihenfolge.get(a.id) - reihenfolge.get(b.id));
const zeilen = [];
for (const r of ergebnisse) {
  const s = r.spec;
  const probleme = [];
  if (r.haengt) probleme.push(r.fehler);
  if (r.unhandled) probleme.push('unhandled rejection: ' + r.unhandled.join('; '));
  if (s.error) {
    if (r.ok) probleme.push('hätte scheitern müssen');
    else {
      if (!s.error.test(r.fehler)) probleme.push(`Meldung passt nicht: „${r.fehler}"`);
      if (!r.deutsch) probleme.push('Meldung nicht als deutsch markiert');
      if (/THREE|undefined|\[object|TypeError|ReferenceError/.test(r.fehler)) probleme.push('technischer Text in der Meldung');
    }
  } else if (!r.ok) {
    probleme.push(`Fehler: ${r.fehler}${r.technisch ? ' [' + r.technisch + ']' : ''}${r.stack ? ' @ ' + r.stack : ''}`);
  } else {
    const maxSeite = Math.max(...r.size);
    if (!(r.tri > 0)) probleme.push('keine Dreiecke');
    if (!(maxSeite > 0.05 - 1e-6 && maxSeite <= 20.0001)) probleme.push(`Größe unplausibel: ${r.size}`);
    if (Math.abs(r.box.min[1]) > 0.011) probleme.push(`Unterkante nicht bei 0: ${r.box.min[1]}`);
    const mx = (r.box.min[0] + r.box.max[0]) / 2, mz = (r.box.min[2] + r.box.max[2]) / 2;
    if (Math.abs(mx) > 0.02 * maxSeite + 0.011 || Math.abs(mz) > 0.02 * maxSeite + 0.011) probleme.push(`nicht mittig: x ${mx} z ${mz}`);
    if (r.typ[2] !== 'glTF') probleme.push('kein GLB-Header');
    if (r.fortschrittEnde !== 1) probleme.push('Fortschritt endet nicht bei 1');
    if (!r.info.nor) probleme.push('Normalen fehlen');
    if (s.tex !== undefined && r.info.tex < s.tex) probleme.push(`Textur fehlt (${r.info.tex} < ${s.tex})`);
    if (s.tex === 0 && s.warn === undefined && r.info.tex > 0 && !s.draco) { /* ok: mehr ist erlaubt */ }
    if (s.texMax && r.info.maxTex > s.texMax) probleme.push(`Textur zu groß: ${r.info.maxTex}`);
    if (s.texMax && r.info.maxTex === 0) probleme.push('Textur fehlt');
    if (s.anim && r.anim < s.anim) probleme.push(`Animation fehlt (${r.anim})`);
    if (s.skinned && !r.info.skinned) probleme.push('Skelett fehlt');
    if (s.farbe && !r.info.farbe) probleme.push('Vertexfarben fehlen');
    if (s.tri && (r.tri < s.tri[0] || r.tri > s.tri[1])) probleme.push(`Dreiecke ${r.tri} außerhalb ${s.tri}`);
    if (s.teileMax && r.info.meshes > s.teileMax) probleme.push(`zu viele Meshes: ${r.info.meshes}`);
    if (s.groesse && Math.abs(maxSeite - s.groesse) > 0.02) probleme.push(`Größe ${maxSeite} ≠ ${s.groesse}`);
    if (s.warn && !r.warn.some((w) => s.warn.test(w))) probleme.push(`erwartete Warnung fehlt (${s.warn}); vorhanden: ${JSON.stringify(r.warn)}`);
    if (r.zeit > 30000) probleme.push(`zu langsam: ${r.zeit} ms`);
  }
  const status = probleme.length ? 'FEHLER' : 'ok';
  if (probleme.length) fehlschlaege.push({ id: r.id, probleme });
  zeilen.push({ id: r.id, status, r, probleme });
}

// Netz / Anfragen
const gebraucht = new Set(['/']);
for (const a of angefragt) {
  if (a === '/' || a === '/favicon.ico') continue;
  if (!erlaubtePrefixe.some((p) => a.startsWith(p))) fehlschlaege.push({ id: 'NETZ', probleme: [`unerwartete Anfrage an den Server: ${a}`] });
  // Anfragen unter /files, die nicht zu einem Testfall gehören (z. B. verirrte relative Pfade)
  if (a.startsWith('/files/') || a.startsWith('/gen/')) {
    const rel = a.replace(/^\/(files|gen)\//, '');
    const bekannt = FAELLE.some((f) => (f.files || []).some((p) => path.posix.normalize(p) === rel)) ||
      ['gltf/haus.gltf', 'gltf/haus.bin', 'gltf/tex/haus_tex.png', 'haus.glb', 'haus_obj.zip', 'bombe.zip', 'viele.zip', 'gross.stl', 'haus_mm.stl', 'haus_winzig.stl', 'dreieck.lwo', 'mio15.stl', 'mio22.stl'].includes(rel);
    if (!bekannt) fehlschlaege.push({ id: 'NETZ', probleme: [`Importer hat selbst etwas geholt: ${a}`] });
  }
}
for (const u of fremdeAnfragen) fehlschlaege.push({ id: 'NETZ', probleme: [`Anfrage an fremden Host: ${u}`] });
for (const p of seitenProbleme) {
  if (/Failed to load resource.*404/.test(p)) continue; // erwartete 404 (z. B. favicon)
  if (/Importer|fehlt|Draco|THREE\.|GLTFLoader|Fehler/.test(p)) continue; // Loader-Meldungen sind kein Problem
  fehlschlaege.push({ id: 'SEITE', probleme: [p] });
}

// ---------------------------------------------------------------- Ausgabe
const pad = (s, n) => String(s).padEnd(n).slice(0, n);
console.log('\nFall'.padEnd(28) + 'Ergebnis'.padEnd(9) + 'ms'.padEnd(7) + 'Tri'.padEnd(8) + 'Größe (m)'.padEnd(20) + 'Tex Anim Warn');
for (const z of zeilen) {
  const r = z.r;
  if (z.r.ok) console.log(pad(z.id, 27) + ' ' + pad(z.status, 8) + pad(r.zeit, 7) + pad(Math.round(r.tri), 8) + pad(r.size.join('×'), 20) + `${r.info.tex}   ${r.anim}    ${r.warn.length}`);
  else console.log(pad(z.id, 27) + ' ' + pad(z.status, 8) + pad(r.zeit, 7) + '→ ' + (r.fehler || '').slice(0, 110));
  for (const p of z.probleme) console.log('     ✗ ' + p);
}

// Kontaktbogen
const kacheln = ergebnisse.filter((r) => r.kachel).map((r) => r.kachel);
if (kacheln.length) {
  const bogen = await seite0.evaluate(async (urls) => {
    const cols = 6, w = 256, h = 290;
    const c = document.createElement('canvas'); c.width = cols * w; c.height = Math.ceil(urls.length / cols) * h;
    const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    await Promise.all(urls.map((u, i) => new Promise((res) => { const im = new Image(); im.onload = () => { ctx.drawImage(im, (i % cols) * w, Math.floor(i / cols) * h); res(); }; im.src = u; })));
    ctx.strokeStyle = '#999';
    urls.forEach((_, i) => ctx.strokeRect((i % cols) * w, Math.floor(i / cols) * h, w, h));
    return c.toDataURL('image/png');
  }, kacheln);
  fs.writeFileSync(path.join(hier, 'out/kontaktbogen.png'), Buffer.from(bogen.split(',')[1], 'base64'));
  console.log(`\nKontaktbogen: tests/import/out/kontaktbogen.png (${kacheln.length} Kacheln)`);
}
fs.writeFileSync(path.join(hier, 'out/ergebnisse.json'), JSON.stringify(zeilen.map((z) => ({ ...z.r, kachel: undefined, spec: undefined, status: z.status, probleme: z.probleme })), null, 1));

console.log(`\nBundle: ${chunkGroessen.map(([f, s]) => `${f} ${(s / 1024).toFixed(0)} kB`).join(', ')}`);
console.log(`Dauer: ${((Date.now() - t0) / 1000).toFixed(1)} s, ${ergebnisse.length} Fälle, ${nGross} Dreiecke im Großtest`);
await browser.close();
server.closeAllConnections?.(); server.close();
fs.rmSync(tmp, { recursive: true, force: true });
if (fehlschlaege.length) {
  console.log(`\n${fehlschlaege.length} PROBLEM(E):`);
  for (const f of fehlschlaege) console.log(' - ' + f.id + ': ' + f.probleme.join(' | '));
  process.exit(1);
}
console.log('\nAlle Prüfungen bestanden.');
process.exit(0);
