/* Grafiklast: 300×300-m-Welt mit Hügeln, Zeit je Bild (gezeichnet und zurückgelesen). Aufruf: node tests/bild-tempo.mjs [Ordner der App] */
import { serve, launch, page, sleep, open, helpOff } from './lib.mjs'; import path from 'node:path';
const s = await serve(process.argv[2] ? path.resolve(process.argv[2]) : undefined), b = await launch();
for (const [size, q] of [['pc', 3], ['pc', 0], ['handyh', 2], ['handyh', 0]]) {
  const p = await page(b, size, s.url); await open(p, 'leer'); await helpOff(p);
  const r = await p.evaluate(async (q, LAVA) => {
    const E = WB.S.ed, W = E.W, n = 300, N = (n + 1) * (n + 1), h = new Float32Array(N), c = new Uint8Array(N), out = {};
    for (let z = 0; z <= n; z++) for (let x = 0; x <= n; x++) { const i = z * (n + 1) + x; h[i] = Math.sin(x / 13) * 2 + Math.cos(z / 17) * 2.5; c[i] = [0, 1, 2, 3, 0, 5, 6, 0, 8][(Math.floor(x / 9) + Math.floor(z / 11) * 2) % 9]; }
    W.terrain = { w: n, d: n, h, c }; W.area = { x0: -150, z0: -150, w: n, d: n }; const v = E.view; v.auto = false; v.q = q; v.applyQ(); let t = performance.now(); v.ground(W); v.env(W); E.drawGrid(); v.render(); const gl = v.r.getContext(), px = new Uint8Array(4), fin = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); fin(); out.erstesBild = Math.round(performance.now() - t); E.paused = true;
    const mess = () => { const L = []; for (let i = 0; i < 70; i++) { const a = performance.now(); v.sky.position.x += 0; v.render(); fin(); L.push(performance.now() - a); } L.sort((a, b) => a - b); return +L[35].toFixed(2); };
    for (const [k, d, pi] of [['spiel', 12, .35], ['nah', 5, .9], ['oben', 160, .8]]) { E.c.d = d; E.c.pitch = pi; E.cam(); out[k] = mess(); }
    if (LAVA) { c.fill(7); v.ground(W); E.c.d = 12; E.c.pitch = .35; E.cam(); out.lava = mess(); }
    out.gpu = (() => { const e = gl.getExtension('WEBGL_debug_renderer_info'); return e && gl.getParameter(e.UNMASKED_RENDERER_WEBGL); })(); return out; }, q, !!process.env.LAVA);
  console.log(size, 'q' + q, JSON.stringify(r)); await p.close();
}
process.exit(0);
