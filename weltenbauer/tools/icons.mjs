/* Zeichnet das App-Symbol (Würfel mit Klickwinkel-Gesicht auf einer Insel) in allen Größen. Aufruf: node tools/icons.mjs */
import puppeteer from 'puppeteer-core'; import { LOGO } from '../src/icons.js';
const inner = LOGO.replace(/^<svg[^>]*>|<\/svg>$/g, ''), CH = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="h" x2="0" y2="1"><stop stop-color="#5FB4F0"/><stop offset="1" stop-color="#D8F0FB"/></linearGradient></defs><rect width="512" height="512" fill="url(#h)"/>
<path d="M256 300 478 388 256 486 34 388Z" fill="#7FC862"/><path d="M34 388v26L256 512V486Z" fill="#A8784F"/><path d="M478 388v26L256 512V486Z" fill="#8A5F3C"/>
<path d="M120 382 262 446 420 372 300 330Z" fill="#5FA548"/>
<path d="M256 52 424 128 256 204 88 128Z" fill="#FFFFFF"/><path d="M256 204 424 128V318L256 400Z" fill="#E6D9C2"/><path d="M88 128 256 204V400L88 318Z" fill="#FFF8EC"/>
<g transform="matrix(.168 .076 0 .193 88 128) translate(120 100) scale(3.85 4.3)">${inner}</g>
<path d="M340 190v150" stroke="#2DB49B" stroke-width="0"/><g transform="matrix(.168 -.0765 0 .193 256 204)"><rect x="230" y="260" width="540" height="480" rx="110" fill="none" stroke="#9B7FE0" stroke-width="90"/></g>
<g transform="matrix(1 .452 -1 .452 256 60)"><rect x="55" y="48" width="58" height="58" rx="14" fill="#F7B23B"/></g></svg>`;
const b = await puppeteer.launch({ executablePath: CH }); const p = await b.newPage();
for (const s of [32, 152, 167, 180, 192, 512, 1024]) { await p.setViewport({ width: s, height: s }); await p.setContent(`<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>${svg}`); await p.screenshot({ path: `icons/icon-${s}.png` }); }
await b.close();
