/* Musik: jedes Stück wird berechnet und gemessen, die Noten werden geprüft, Wechsel/Vorhören im echten Browser.
   Aufruf: node tests/musik.mjs [noten|klang|bedienung]   Es hört dabei niemand zu: geprüft werden Pegel, Lücken, Harmonie und Aufräumen. */
import { serve, launch, page, sleep, open, helpOff, shot } from './lib.mjs';
import { LIEDER, noten, akkord, MUSIK_NAMEN } from '../src/musik.js';
const only = process.argv[2], res = [], ok = (n, v, i = '') => { res.push(!!v); console.log((v ? 'OK   ' : 'FEHLER ') + n + (v ? '' : '  → ' + JSON.stringify(i))); };
if (!only || only === 'noten') {
  ok('Die vier alten Kürzel stehen vorn', Object.keys(LIEDER).slice(0, 4).join() === 'heiter,abenteuer,tempo,geheim');
  ok(`${Object.keys(LIEDER).length} Stücke, verschiedene Namen`, Object.keys(LIEDER).length >= 18 && new Set(Object.values(MUSIK_NAMEN)).size === Object.keys(LIEDER).length);
  const bad = []; let toene = 0;
  for (const [k, L] of Object.entries(LIEDER)) { try { const N = noten(k); if (N.takte < 16) bad.push(k + ': nur ' + N.takte + ' Takte');
      const betont = L.schritte === 6 ? (L.takt === 2 ? [0, 3] : [0]) : [0, L.schritte / 2];
      for (const e of N.mel) { if (!betont.includes(e.s) || (L.alt && e.teil === 'A') /* bisherige Schleife bleibt Ton für Ton */) continue; toene++; const A = akkord(e.akkord); if (!A.t.some(x => (A.g + x) % 12 === e.m % 12)) bad.push(`${k} ${e.teil} Takt ${e.takt + 1}: passt nicht zu ${e.akkord}`); } } catch (e) { bad.push(e.message); } }
  ok(`Takte vollständig, ${toene} betonte Melodietöne passen zum Akkord`, !bad.length, bad);
}
if (!only || only === 'klang' || only === 'bedienung') {
  const srv = await serve(), br = await launch();
  if (!only || only === 'klang') {
    const p = await page(br, 'pc', srv.url);
    console.log('Stück        Länge   RMS    Spitze  am Ausgang  Naht/Takt  Lücke  Knoten');
    const R = [];
    for (const k of Object.keys(LIEDER)) R.push(await p.evaluate(async k => {
      const M = await import('/src/musik.js'), N = M.noten(k), SR = 24000, len = N.dauer * 2 + .5;
      const render = async kette => { const ac = new OfflineAudioContext(1, Math.ceil(len * SR), SR); let ziel = ac.destination; if (kette) { const o = ac.createGain(), c = ac.createDynamicsCompressor(), m = ac.createGain(); o.gain.value = .8; m.gain.value = .5; m.connect(o); o.connect(c); c.connect(ac.destination); ziel = m; } const S = M.spieler(ac, k, ziel); S.ab(0, 0); S.bis(N.dauer * 2); return { d: (await ac.startRendering()).getChannelData(0), S }; };
      const { d } = await render(false), aus = (await render(true)).d;
      const rms = (a, von, bis) => { let s = 0; const i0 = von * SR | 0, i1 = Math.min(a.length, bis * SR | 0); for (let i = i0; i < i1; i++) s += a[i] * a[i]; return Math.sqrt(s / (i1 - i0)); }, peak = a => a.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
      let luecke = 0, lauf = 0; for (let t = 0; t < N.dauer * 2 - .1; t += .1) { lauf = rms(d, t, t + .1) < .0026 ? lauf + .1 : 0; luecke = Math.max(luecke, lauf); }
      /* Schleifennaht: kleinster Pegel um die Naht gegen den kleinsten an gewöhnlichen Taktstrichen */
      const takt = N.sd * N.n, tief = t => Math.min(...[-.1, 0, .1].map(x => rms(d, t + x, t + x + .1))), striche = []; for (let i = 1; i < N.takte; i++) striche.push(tief(i * takt)); striche.sort((a, b) => a - b);
      /* gleichzeitige Knoten: wie im Spiel Stück für Stück anlegen und die lebenden Töne zählen */
      const E = []; { const ac = new OfflineAudioContext(1, 128, SR), alt = [ac.createOscillator, ac.createBufferSource]; for (const [n, f] of [['createOscillator', alt[0]], ['createBufferSource', alt[1]]]) ac[n] = () => { const x = f.call(ac), a = x.start.bind(x), b = x.stop.bind(x); let von; x.start = t => { von = t; a(t); }; x.stop = t => { E.push([von, t]); b(t); }; return x; }; const S = M.spieler(ac, k, ac.destination); S.ab(0, 0); S.bis(N.dauer * 2); var fest = S.knoten() - S.aktiv.size * 2; }
      let max = 0; for (let t = 0; t < N.dauer * 2; t += .05) { let n = 0; for (const [a, b] of E) if (a < t + .3 && b > t) n++; max = Math.max(max, n); }
      /* Endet die zweite Runde sauber, bleibt nach dem letzten Ton nichts hängen */
      return { k, dauer: N.dauer, rms: rms(d, 0, N.dauer * 2), peak: peak(d), aus: rms(aus, 0, N.dauer * 2), ausP: peak(aus), naht: tief(N.dauer), strich: striche[0], luecke, knoten: fest + max * 2, ende: rms(d, N.dauer * 2 + .4, len) };
    }, k));
    for (const r of R) console.log(r.k.padEnd(12), r.dauer.toFixed(1).padStart(5), r.rms.toFixed(3).padStart(7), r.peak.toFixed(2).padStart(6), r.aus.toFixed(3).padStart(9), (r.naht.toFixed(3) + '/' + r.strich.toFixed(3)).padStart(12), r.luecke.toFixed(1).padStart(6), String(r.knoten).padStart(6));
    const med = R.map(r => r.rms).sort((a, b) => a - b)[R.length >> 1];
    ok(`Lautstärke einheitlich (Mitte ${med.toFixed(3)}, ±2,5 dB)`, R.every(r => Math.abs(20 * Math.log10(r.rms / med)) <= 2.5), R.filter(r => Math.abs(20 * Math.log10(r.rms / med)) > 2.5).map(r => [r.k, +(20 * Math.log10(r.rms / med)).toFixed(1)]));
    ok('Kein Übersteuern (Spitze unter 0,4)', R.every(r => r.peak < .4 && r.ausP < .4), R.filter(r => r.peak >= .4).map(r => [r.k, r.peak]));
    ok('Keine Stille über 1,5 s', R.every(r => r.luecke <= 1.5), R.filter(r => r.luecke > 1.5).map(r => [r.k, r.luecke]));
    ok('Schleifennaht nicht leiser als andere Taktstriche', R.every(r => r.naht >= Math.min(r.strich * .7, r.rms * .3) - .001), R.filter(r => r.naht < Math.min(r.strich * .7, r.rms * .3) - .001).map(r => r.k));
    ok('Nach dem letzten Ton Ruhe', R.every(r => r.ende < .01), R.filter(r => r.ende >= .01).map(r => [r.k, r.ende]));
    ok('Höchstens 44 Knoten gleichzeitig', R.every(r => r.knoten <= 44), R.filter(r => r.knoten > 44).map(r => [r.k, r.knoten]));
    ok('Keine Fehler', !p.errs.length, p.errs); await p.close();
  }
  if (!only || only === 'bedienung') {
    for (const size of ['pc', 'handyh', 'klein']) {
      const p = await page(br, size, srv.url);
      /* mitzählen, wie viele Tonquellen gerade laufen */
      await p.evaluate(() => { globalThis.Q = { n: 0, start: 0 }; for (const n of ['createOscillator', 'createBufferSource']) { const f = BaseAudioContext.prototype[n]; BaseAudioContext.prototype[n] = function () { const x = f.call(this), a = x.start.bind(x); x.start = t => { Q.n++; Q.start++; x.addEventListener('ended', () => Q.n--); a(t); }; return x; }; } });
      await open(p, 'leer'); await helpOff(p); const click = s => p.evaluate(s => { const e = document.querySelector(s); e.scrollIntoView({ block: 'center' }); e.click(); }, s), Qn = () => p.evaluate(() => ({ ...Q }));
      await p.evaluate(() => { if (WB.S.pane !== 'welt') document.querySelector('.rail [data-p=welt]').click(); }); await sleep(300);
      const scroll = () => p.evaluate(() => document.querySelector('#pane .pb0').scrollTop);
      await p.evaluate(() => document.querySelector('#pane [data-a=musik]').scrollIntoView({ block: 'center' })); const y0 = await scroll(); await shot(p, `musik-feld-${size}`);
      await p.evaluate(() => document.querySelector('#pane [data-a=musik]').click()); await sleep(350); await shot(p, `musik-liste-${size}`);
      ok(size + ': Liste zeigt alle Stücke', await p.evaluate(n => document.querySelectorAll('.dlg .mus-n').length === n, Object.keys(LIEDER).length + 1));
      for (const k of ['seemann', 'boss', 'halle']) { await click(`.dlg .mus-h[data-mus=${k}]`); await sleep(120); }
      await sleep(1200); const a = await Qn(); ok(size + ': Vorhören spielt nur ein Stück', a.start > 5 && a.n < 30 && await p.evaluate(() => document.querySelectorAll('.mus-h.on').length === 1), a); await shot(p, `musik-hoeren-${size}`);
      await click('.dlg .mus-h[data-mus=halle]'); await sleep(900); const b = await Qn(); ok(size + ': ■ hält an, keine hängenden Töne', b.n === 0, b);
      await click('.dlg .mus-h[data-mus=sterne]'); await sleep(500); await click('.dlg .close'); await sleep(900); const c = await Qn(); ok(size + ': Schließen stoppt', c.n === 0, c);
      await click('#pane [data-a=musik]'); await sleep(300); await click('.dlg [data-d="w:seemann"]'); await sleep(300); ok(size + ': Auswahl gespeichert', await p.evaluate(() => WB.S.W.env.music === 'seemann' && /Seemannslied/.test(document.querySelector('#pane .mus-wahl').innerText))); ok(size + ': Seitenmenü springt nicht', Math.abs(await scroll() - y0) < 3, [y0, await scroll()]);
      await click('#pane .mus-h'); await sleep(900); const d = await Qn(); ok(size + ': ▶ im Welt-Fenster', d.n > 0, d);
      await p.evaluate(() => document.querySelector('.rail [data-p=terr]').click()); await sleep(1000); const e = await Qn(); ok(size + ': Bereichswechsel stoppt', e.n === 0, e);
      await p.evaluate(() => document.querySelector('[data-a=test]').click()); await p.waitForFunction(() => WB.S.rt && WB.S.rt.state === 'play', { timeout: 20000 }); await sleep(2500); const f = await Qn(); ok(size + ': Im Spiel läuft die gewählte Musik', f.start > e.start && f.n > 0, f);
      const g0 = await Qn(); await p.evaluate(() => { for (let i = 0; i < 20; i++) WB.S.rt.music('seemann'); }); await sleep(100); const g1 = await Qn(); ok(size + ': „Musik“-Block in einer Schleife startet nicht neu', g1.n < g0.n + 14, [g0, g1]);
      await p.evaluate(() => { for (const k of ['boss', 'heiter', 'sieg', 'wald', 'zucker']) WB.S.rt.music(k); }); await sleep(1500); const h = await Qn(); ok(size + ': Schnelles Wechseln stapelt nichts', h.n > 0 && h.n < 30, h);
      await p.evaluate(() => WB.S.rt.opt.onExit()); await sleep(1200); const i = await Qn(); ok(size + ': Zurück zum Bauen: Ruhe', i.n === 0, i);
      ok(size + ': Block „Musik“ kennt alle Stücke', await p.evaluate(async n => (await import('/src/blockdefs.js')).DEF.s_music.a[0].o.length === n, Object.keys(LIEDER).length + 1));
      ok(size + ': keine Fehler', !p.errs.length, p.errs); await p.close();
    }
  }
  await br.close(); srv.close();
}
console.log(`${res.filter(Boolean).length} von ${res.length} Prüfungen bestanden`); process.exit(res.every(Boolean) ? 0 : 1);
