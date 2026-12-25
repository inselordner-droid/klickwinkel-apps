/* Unterwasser-Ansicht. Aufruf: node tests/unterwasser.mjs [bauen] [spielen] – ohne Angabe beides */
import fs from 'node:fs';
import { serve, launch, page, sleep, shot, open, helpOff } from './lib.mjs';
const srv = await serve(), br = await launch(); let bad = 0; const ok = (n, v) => { const g = v === true; if (!g) bad++; console.log(g ? 'ok    ' : 'FEHLER', n, g ? '' : '→ ' + JSON.stringify(v)); };
const p = await page(br, 'pc', srv.url); await open(p, 'leer'); await helpOff(p); const ev = (f, ...a) => p.evaluate(f, ...a), NUR = process.argv.slice(2).flatMap(a => a.split(',')).filter(Boolean), teil = t => !NUR.length || NUR.includes(t);
{ const T = ['bauen', 'spielen'], x = NUR.filter(n => !T.includes(n)); if (x.length) { console.log('FEHLER unbekannter Testteil: ' + x + ' (möglich: ' + T + ')'); process.exit(2); } }
/* eine kleine Meereswelt: hinten fällt der Boden ab */
await ev(async () => {
  const E = WB.S.ed, W = E.W, t = W.terrain;
  for (let z = 0; z <= t.d; z++) for (let x = 0; x <= t.w; x++) { const i = z * (t.w + 1) + x, f = z / t.d; t.h[i] = f < .45 ? -3 * Math.min(1, (.45 - f) * 5) + Math.sin(x * .5) * .2 : 0; t.c[i] = 2; }
  const baum = WB.Cat.items.find(i => i.k === 'natur' && /palme|baum|tree/i.test(i.id + i.n)).id;
  const O = [['boot', 'proc/boot', -5, 0, 2], ['haus', 'proc/haus', 7, 0, -1], ['baum', baum, -8, 0, 4], ['b2', baum, 4, 0, 7], ['fass', 'proc/fass', 2, 0, 1], ['f2', 'proc/fass', -1.5, 0, 3], ['fahne', 'proc/ziel-fahne', -2, 0, -4], ['feuer', 'proc/lagerfeuer', 9, 0, 6]];
  W.objs = [{ id: 'held', m: 'fig/held', name: 'Held', p: [0, 0, 6], r: [0, 180, 0], s: [1, 1, 1], bl: WB.addStacks(null, WB.BEHX.jump.mk()) }, ...O.map(([id, m, x, y, z]) => ({ id, m, name: id, p: [x, y, z], r: [0, 0, 0], s: [1, 1, 1] }))];
  W.env.water = 4; W.env.waterKill = false; E.view.ground(W); E.env(); await E.syncAll();
  /* Werte, die die Unterwasser-Ansicht anfasst */
  globalThis.werte = v => { const u = v.sky.material.uniforms, f = v.scene.fog; return JSON.stringify([f.color.toArray(), f.near, f.far, u.a.value.toArray(), u.b.value.toArray(), u.s.value, v.sun.color.toArray(), v.sun.intensity, v.hemi.color.toArray(), v.hemi.groundColor.toArray(), v.hemi.intensity, v.cam.far]); };
  globalThis.bild = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  /* Baukamera: Höhe y über dem Ziel durch Neigung und Abstand */
  globalThis.kam = async (ty, pitch, d, yaw = 0, z = 0) => { const E = WB.S.ed; E.c.free = true; E.c.t.set(0, ty, z); E.c.pitch = pitch; E.c.d = d; E.c.yaw = yaw; E.cam(); await bild(); return E.view.uw.an; };
});
await sleep(1200);
const K = (...a) => ev(a => kam(...a), a);
if (teil('bauen')) {
  let r = await ev(async () => { const E = WB.S.ed, V = E.view; const oben = await kam(1, .9, 30), trocken = werte(V); const unten = await kam(1, .12, 12), nass = werte(V), teile = V.scene.getObjectByName('wasser-unten')?.visible && V.scene.getObjectByName('unterwasser').visible; const wieder = await kam(1, .9, 30); return { oben, unten, wieder, nass: nass !== trocken, teile, gleich: werte(V) === trocken, weg: !V.scene.getObjectByName('unterwasser').visible && !V.scene.getObjectByName('wasser-unten').visible }; });
  ok('über Wasser normal, darunter Unterwasser-Ansicht', !r.oben && r.unten && !r.wieder && r.nass && r.teile && r.weg || r);
  ok('beim Auftauchen exakt die alten Werte', r.gleich);
  await K(1, .12, 14); await sleep(300); await shot(p, 'uw-bauen-tag');
  r = await ev(async () => { const E = WB.S.ed, V = E.view; await kam(1, .12, 12); E.W.env.water = 6; E.env(); E.W.env.sky = 'nacht'; E.env(); await bild(); const an = V.uw.an, sterne = V.sky.material.uniforms.s.value; await kam(1, 1.1, 40); const nach = werte(V); E.env(); const frisch = werte(V); return { an, sterne, oben: !V.uw.an, gleich: nach === frisch || [nach, frisch] }; });
  ok('Wasserhöhe und Himmel ändern, während man unten ist', r.an && r.sterne === 0 && r.oben && r.gleich === true || r);
  await K(1, .12, 14); await sleep(300); await shot(p, 'uw-bauen-nacht');
  r = await ev(async () => { const E = WB.S.ed, V = E.view; E.W.env.sky = 'abend'; E.W.env.water = 2.2; E.env(); const an = await kam(0, .16, 12); return { an }; }); await sleep(400); await shot(p, 'uw-bauen-abend-flach'); ok('flaches Wasser', r.an || r);
  r = await ev(async () => { const E = WB.S.ed, V = E.view; E.W.env.water = 7; E.W.env.sky = 'tag'; E.env(); await kam(2, .1, 9, 0, -8); V.cam.lookAt(1, 9, -12); V.uw.frame(V.cam); V.r.render(V.scene, V.cam); return V.uw.an; }); await shot(p, 'uw-bauen-nach-oben'); ok('tief: nach oben zur Wasserfläche schauen', r || r);
  r = await ev(async () => { const E = WB.S.ed, V = E.view; E.W.env.water = 4; E.env(); await kam(1, .12, 12); E.W.env.water = -.5; E.env(); await bild(); const a = V.uw.an; E.W.env.water = 4; E.env(); await bild(); const b = V.uw.an; E.W.env.waterKill = true; E.env(); await bild(); const lava = V.uw.an, l = werte(V); E.env(); const gl = l === werte(V); E.W.env.waterKill = 'w'; E.env(); await bild(); const w = V.uw.an; E.W.env.waterKill = false; E.env(); await bild(); const aussen = await kam(1, .1, 60); return { a, b, lava, gl, w, aussen }; });
  ok('Schieber unter die Kamera: trocken · Lava bleibt unverändert · außerhalb der Baufläche trocken', !r.a && r.b && !r.lava && r.gl && r.w && !r.aussen || r);
  /* Blasen: steigen, auch wenn sonst nichts lebt; danach wird nicht mehr gezeichnet */
  r = await ev(async () => {
    const E = WB.S.ed, V = E.view; E.W.env.leben = Object.fromEntries(['wind', 'fahnen', 'wasser', 'boote', 'rauch', 'feuer', 'drehen', 'raeder'].map(k => [k, 0])); E.env(); E.setRegung(true); await kam(1, .12, 12); await new Promise(f => setTimeout(f, 2500));
    const warte = ms => new Promise(f => setTimeout(f, ms)), lage = () => Array.from(V.uw.blasen.instanceMatrix.array), zaehl = () => V.r.info.render.frame;
    const a = lage(), f0 = zaehl(); await warte(200); const b = lage(); await warte(800); const bilder = zaehl() - f0; let hoch = 0, runter = 0, sichtbar = 0;
    for (let i = 0; i < V.uw.blasen.count; i++) { if (!a[i * 16] || !b[i * 16]) continue; sichtbar++; const d = b[i * 16 + 13] - a[i * 16 + 13]; if (Math.abs(d) > 3) continue; if (d > .02) hoch++; else if (d < -.02) runter++; }
    E.setRegung(false); await bild(); await warte(150); const c = lage(), g0 = zaehl(); await warte(500); const steht = lage().every((v, i) => v === c[i]) && zaehl() - g0 <= 1;
    E.setRegung(true); await kam(1, 1, 30); await warte(300); const h0 = zaehl(); await warte(700); const oben = zaehl() - h0;
    return { bilder, hoch, runter, sichtbar, steht, oben };
  });
  ok('Luftblasen steigen (nur hoch)', r.sichtbar > 15 && r.hoch > 12 && r.runter === 0 || r);
  ok('unter Wasser rund 30 Bilder pro Sekunde, oben keine', r.bilder > 15 && r.bilder < 45 && r.oben === 0 || r);
  ok('„Bewegung beim Bauen“ aus: Blasen stehen', r.steht || r);
  r = await ev(async () => { const E = WB.S.ed, V = E.view; E.W.env.water = 8; E.env(); E.setRegung(true); await kam(2, .1, 9); const lage = () => Array.from(V.uw.blasen.instanceMatrix.array); let spruenge = 0, sichtbar = 0; let a = lage(); for (let n = 0; n < 60; n++) { await new Promise(f => setTimeout(f, 50)); const b = lage(); for (let i = 0; i < 70; i++) if (Math.abs(b[i * 16 + 13] - a[i * 16 + 13]) > 3) { spruenge++; sichtbar = Math.max(sichtbar, a[i * 16], b[i * 16]); } a = b; } E.W.env.water = 4; E.env(); return { spruenge, sichtbar }; });
  ok('beim Umbrechen am Kastenrand sind die Blasen (fast) unsichtbar', r.spruenge > 0 && r.sichtbar < .03 || r);
  r = await ev(async () => { const E = WB.S.ed, V = E.view; await kam(1, 1, 30); const zeit = () => { const t = performance.now(); for (let i = 0; i < 500; i++) V.uw.frame(V.cam); return (performance.now() - t) / 500; }; const trocken = zeit(); await kam(1, .12, 12); const nass = zeit(); const a = V.r.info.render.calls; V.uw.gruppe.visible = false; V.r.render(V.scene, V.cam); const b = V.r.info.render.calls; V.uw.gruppe.visible = true; V.r.render(V.scene, V.cam); return { trocken, nass, mehr: V.r.info.render.calls - b, bild: E.thumb().length > 2000 }; });
  ok('Kosten: ' + r.trocken?.toFixed(4) + ' ms trocken, ' + r.nass?.toFixed(3) + ' ms unten, ' + r.mehr + ' Zeichenaufrufe mehr; Vorschaubild geht', r.trocken < .02 && r.nass < 1 && r.mehr <= 3 && r.bild || r);
  /* alle Himmel, Nebel 0…3, alle Qualitätsstufen */
  r = await ev(async () => { const E = WB.S.ed, V = E.view, q0 = V.q, fehl = []; for (const sky of ['tag', 'abend', 'nacht', 'weltraum', 'grusel', 'schnee', 'bonbon']) for (const fog of [0, 1, 2, 3]) { E.W.env.sky = sky; E.W.env.fog = fog; E.env(); const an = await kam(1, .12, 12); const f = V.scene.fog; if (!an || !(f.far >= 30 && f.near < f.far)) fehl.push([sky, fog, an]); await kam(1, 1, 30); const t = werte(V); E.env(); if (t !== werte(V)) fehl.push([sky, fog, 'Werte']); } for (let q = 0; q < 4; q++) { V.q = q; V.applyQ(); if (!await kam(1, .12, 12)) fehl.push(q); } V.q = q0; V.applyQ(); E.W.env.sky = 'tag'; E.W.env.fog = 0; E.env(); return fehl.length ? fehl : true; });
  ok('alle Himmel, Nebel 0–3, alle Stufen', r);
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 }); await sleep(500); await kam2(); await sleep(400); await shot(p, 'uw-bauen-handy'); await p.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 }); await sleep(300);
}
async function kam2() { await ev(async () => { WB.S.ed.setRegung(true); await kam(1, .12, 12); }); }
if (teil('spielen')) {
  await ev(async () => { const E = WB.S.ed; E.W.env.water = 5; E.W.env.waterKill = false; E.W.env.sky = 'tag'; delete E.W.env.leben; E.env(); document.querySelector('[data-a=test]').click(); });
  await p.waitForFunction(() => WB.S.rt && WB.S.rt.state === 'play', { timeout: 40000 }); await sleep(2500);
  await ev(() => { WB.S.rt.camPitch = .08; WB.S.rt.camDist = 7; }); await sleep(1500);
  let r = await ev(() => { const R = WB.S.rt, U = R.view.uw, a = U.blasen.instanceMatrix.array; let fig = 0; for (let i = 70; i < U.blasen.count; i++) if (a[i * 16] > 0) fig++; return { an: U.an, unten: R.cam.position.y < 5, fig }; });
  ok('Spielen: unter Wasser, Blasen auch aus der Figur', r.an && r.unten && r.fig > 2 || r);
  await shot(p, 'uw-spiel-tag');
  await ev(() => { const R = WB.S.rt; R.W.env.sky = 'abend'; R.view.env(R.W, true); }); await sleep(900); await shot(p, 'uw-spiel-abend');
  await ev(() => { const R = WB.S.rt; R.W.env.sky = 'nacht'; R.view.env(R.W, true); }); await sleep(900); await shot(p, 'uw-spiel-nacht');
  r = await ev(async () => { const R = WB.S.rt, V = R.view; R.W.env.sky = 'tag'; R.W.env.water = -1; V.env(R.W, true); await new Promise(f => setTimeout(f, 400)); const an = V.uw.an, jetzt = JSON.stringify([V.scene.fog.near, V.scene.fog.far, V.sun.intensity, V.hemi.intensity, V.scene.fog.color.getHexString()]); V.env(R.W, true); const frisch = JSON.stringify([V.scene.fog.near, V.scene.fog.far, V.sun.intensity, V.hemi.intensity, V.scene.fog.color.getHexString()]); R.W.env.water = 5; V.env(R.W, true); await new Promise(f => setTimeout(f, 400)); return { an, gleich: jetzt === frisch, wieder: V.uw.an }; });
  ok('Spielen: Wasser weg = normal, wieder da = unter Wasser', !r.an && r.gleich && r.wieder || r);
  /* Schwimmen an der Fläche und knapp darunter: das Bild ist nie halb blau. Die Kamera steht immer klar über oder klar unter Wasser, auch am Weltrand */
  r = await ev(async () => {
    const R = WB.S.rt, P = R.player, A = R.W.area, V = R.view, U = V.uw, t = R.W.terrain, alt = [...t.h], lage = P.pos.clone(), ren = V.r.render, f = []; let n = 0, soll = 0; for (let i = 0; i < t.h.length; i++) t.h[i] = -4; V.ground(R.W); const dist = R.camDist;
    V.r.render = function (s, c) { if (soll && c === R.cam) { n++; const d = c.position.y - R.W.env.water; if (soll < 0 !== U.an || soll < 0 && d > -.12 || soll > 0 && (d < .12 || c.position.x > A.x0 + A.w + .8 || c.position.z > A.z0 + A.d + .8)) f.push([soll, U.an, +d.toFixed(2), c.position.toArray().map(v => +v.toFixed(1))]); } return ren.apply(this, arguments); };
    for (const [x, z] of [[0, 0], [0, A.z0 + A.d - 1.2], [A.x0 + A.w - 1.2, 0]]) for (const y of [-2.6, -1.55, -1.3]) for (const pi of [-.1, .05, .3]) { soll = 0; R.camSnap = true; R.camDist = 7; for (let i = 0; i < 14; i++) { P.pos.set(x, R.W.env.water + y, z); P.vel.set(0, 0, 0); P.tauch = y < -1.5; P.schwV = 0; P.moved = true; R.camPitch = pi; R.camYaw = x ? Math.PI / 2 : 0; /* dazwischen schaut der Kopf noch heraus: dann entscheidet die Figur */ if (i === 6) soll = y < -2 ? -1 : y > -1.4 ? 1 : P.tauchS ? -1 : 1; await bild(); } }
    soll = 0; V.r.render = ren; t.h.splice ? t.h.splice(0, alt.length, ...alt) : t.h.set(alt); V.ground(R.W); P.pos.copy(lage); P.tauch = true; P.moved = true; R.camSnap = true; R.camPitch = .08; R.camDist = dist; await bild(); return { n, falsch: f.length, f: f.slice(0, 4) };
  });
  ok('Schwimmen an der Wasserfläche: nie halb blau', r.n > 150 && r.falsch === 0 || r);
  /* dasselbe in Bewegung, ohne Kamerasprung: abtauchen und auftauchen, mitten im See, am Rand und mit den Augen der Figur. Genaues Maß: in keinem Bild schneidet die vordere Bildebene die Wasserfläche */
  r = await ev(async () => {
    const R = WB.S.rt, P = R.player, A = R.W.area, V = R.view, U = V.uw, t = R.W.terrain, alt = [...t.h], lage = P.pos.clone(), ren = V.r.render, aus = [], dist = R.camDist, mode = R.mode; for (let i = 0; i < t.h.length; i++) t.h[i] = -4; V.ground(R.W); let n = 0, schnitt = 0, wechsel = 0, an = U.an;
    V.r.render = function (s, c) { if (c === R.cam) { n++; const y = U.seite; if (Math.abs(U.linie(c)) > 1e-3) schnitt++; U.seite = y; if (U.an !== an) { an = U.an; wechsel++; } } return ren.apply(this, arguments); };
    for (const [name, z, m] of [['See', 0, mode], ['Rand', A.z0 + A.d - 1.2, mode], ['Augen', 0, 'fps']]) { R.mode = m; R.camDist = 7; R.camYaw = 0; R.camPitch = .1; n = schnitt = wechsel = 0; R.camSnap = true; for (let i = 0; i < 110; i++) { const y = -1.3 - 1.8 * Math.sin(Math.PI * Math.max(0, Math.min(1, (i - 15) / 80))); P.pos.set(0, R.W.env.water + y, z); P.vel.set(0, 0, 0); P.tauch = y < -1.5; P.schwV = 0; P.moved = true; if (i === 12) wechsel = 0; await new Promise(r => requestAnimationFrame(r)); } aus.push({ name, n, schnitt, wechsel }); }
    V.r.render = ren; R.mode = mode; t.h.splice ? t.h.splice(0, alt.length, ...alt) : t.h.set(alt); V.ground(R.W); P.pos.copy(lage); P.tauch = true; P.moved = true; R.camSnap = true; R.camPitch = .08; R.camDist = dist; await bild(); return aus;
  });
  ok('Ab- und Auftauchen: kein Bild halb blau, kein Flackern', r.every(x => x.n > 80 && x.schnitt === 0 && x.wechsel === 2) || r);
  /* als HTML-Datei weitergegeben */
  const html = await ev(async () => { const b = await WB.test.exportHTML(WB.S.rt.W); return typeof b === 'string' ? b : await b.text(); }); fs.mkdirSync('tests/out', { recursive: true }); fs.writeFileSync('tests/out/uw-export.html', html);
  const q = await page(br, 'pc', srv.url + 'tests/out/uw-export.html', false, () => globalThis.RT || document.querySelector('button')); await sleep(800); await q.evaluate(() => { const b = [...document.querySelectorAll('button')].find(b => /spiel|start|los/i.test(b.innerText)); b && !(globalThis.RT && RT.state === 'play') && b.click(); }); await q.waitForFunction(() => globalThis.RT && RT.state === 'play', { timeout: 20000 }); await sleep(1500);
  r = await q.evaluate(() => ({ an: RT.view.uw.an, y: RT.cam.position.y })); ok('Exportiertes Spiel: auch unter Wasser', r.an && !q.errs.filter(e => !/404|favicon/.test(e)).length || { r, e: q.errs.slice(0, 3) }); await shot(q, 'uw-export'); await q.close(); await p.bringToFront();
  /* Pappbrille */
  await p.$eval('[data-r=vr]', b => b.click()); await p.waitForSelector('.rt-card.on [data-r=vrgo]'); await p.$eval('[data-r=vrgo]', b => b.click()); await sleep(4200);
  r = await ev(() => ({ vr: !!WB.S.rt.vr, an: WB.S.rt.view.uw.an })); ok('Pappbrille unter Wasser', r.vr && r.an || r); await shot(p, 'uw-vr');
}
ok('keine Fehler in der Konsole', !p.errs.length || p.errs.slice(0, 5));
await br.close(); srv.close(); console.log(bad ? bad + ' Fehler' : 'alles ok'); process.exit(bad ? 1 : 0);
