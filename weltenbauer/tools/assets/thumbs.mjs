// Vorschaubilder: eine Sprite-Sheet-Datei je Paket (assets/<pack>/thumbs.webp)
// Aufruf: node tools/assets/thumbs.mjs [packId ...] [--view=iso|top|front] [--out=pfad.png]
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';
import { PACKS, ASSETS, WORK, APP } from './packs.mjs';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json' };

function serve() {
  return new Promise((res) => {
    const srv = http.createServer((req, rsp) => {
      const u = decodeURIComponent(req.url.split('?')[0]);
      const f = path.join(APP, u === '/' ? 'tools/assets/thumbs.html' : u);
      if (!f.startsWith(APP) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { rsp.writeHead(404); rsp.end(); return; }
      rsp.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(rsp);
    }).listen(0, '127.0.0.1', () => res({ srv, port: srv.address().port }));
  });
}

export function itemList(packId) {
  const rep = JSON.parse(fs.readFileSync(path.join(WORK, packId + '.json'), 'utf8'));
  const names = JSON.parse(fs.readFileSync(path.join(WORK, 'order-' + packId + '.json'), 'utf8')); // Reihenfolge i
  const byBase = new Map(rep.items.map((i) => [i.base, i]));
  return names.map((b) => {
    const it = byBase.get(b);
    const tex = {};
    for (const n of it.texNames) tex[n] = '/' + rep.textures[n].file;
    return { id: packId + '/' + b, base: b, url: `/assets/${packId}/${b}.glb`, tex, rig: it.kind === 'rig', clip: it.kind === 'animated' ? 'idle' : it.kind === 'tier' ? it.anim[0] : undefined, kind: it.kind };
  });
}

async function main() {
  const args = process.argv.slice(2);
  const view = (args.find((a) => a.startsWith('--view=')) || '--view=iso').slice(7);
  const outArg = (args.find((a) => a.startsWith('--out=')) || '').slice(6);
  const cellArg = +((args.find((a) => a.startsWith('--cell=')) || '--cell=96').slice(7));
  const only = (args.find((a) => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
  let ids = args.filter((a) => !a.startsWith('--'));
  if (!ids.length) ids = PACKS.map((p) => p.id);
  const { srv, port } = await serve();
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=metal', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--hide-scrollbars'] });
  try {
    for (const id of ids) {
      if (!fs.existsSync(path.join(WORK, 'order-' + id + '.json'))) { console.log('keine Reihenfolge für', id); continue; }
      let items = itemList(id);
      if (only.length) items = items.filter((i) => only.includes(i.base));
      const page = await browser.newPage();
      page.on('pageerror', (e) => console.error('PAGEERR', e.message));
      page.on('console', (m) => { if (m.type() === 'error') console.error('CONSOLE', m.text()); });
      await page.goto(`http://127.0.0.1:${port}/`);
      await page.waitForFunction('window.ready === true', { timeout: 20000 });
      const animUrl = items.some((i) => i.rig) ? '/assets/figuren/anim-held.glb' : null;
      const t0 = Date.now();
      const r = await page.evaluate((items, opts) => window.renderSheet(items, opts), items, { cell: cellArg, cols: cellArg > 96 ? 6 : 16, ss: cellArg > 96 ? 1 : 2, view, animUrl });
      const png = Buffer.from(r.png.split(',')[1], 'base64');
      const outFile = outArg || path.join(ASSETS, id, 'thumbs.webp');
      if (outFile.endsWith('.png')) fs.writeFileSync(outFile, png);
      else fs.writeFileSync(outFile, await sharp(png).webp({ quality: 88, alphaQuality: 100, effort: 5 }).toBuffer());
      if (!outArg) fs.writeFileSync(path.join(WORK, 'bounds-' + id + '.json'), JSON.stringify(r.info));
      const errs = r.info.filter((x) => x.error);
      console.log(`${id}: ${items.length} Bilder in ${((Date.now() - t0) / 1000).toFixed(1)} s, ${errs.length} Fehler`, errs.slice(0, 3));
      await page.close();
    }
  } finally { await browser.close(); srv.close(); }
}
if (process.argv[1] && process.argv[1].endsWith('thumbs.mjs')) main().catch((e) => { console.error(e); process.exit(1); });
