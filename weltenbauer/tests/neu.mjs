/* Prüft die Vorlagen Abenteuer, Parcours, Tower Defense und Flug-Parcours samt Physik.
   Die Figur wird dabei von Station zu Station gesetzt; geprüft wird, ob jede Station richtig reagiert und das Spiel gewonnen wird.
   Aufruf: node tests/neu.mjs [abenteuer,parcours,td,flug] */
import { serve, launch, page, shot, sleep, open } from './lib.mjs';
const G = (process.argv[2] || 'abenteuer,parcours,td,flug').split(','), srv = await serve(), br = await launch(); let bad = 0;
const play = async p => { await p.evaluate(() => document.querySelectorAll('.dlg .close').forEach(d => d.click())); await p.evaluate(() => [...document.querySelectorAll('button')].find(b => (b.innerText.trim() === 'Spielen' || b.classList.contains('playb')) && b.offsetParent).click()); await p.waitForFunction(() => WB.S.rt && WB.S.rt.state === 'play', { timeout: 30000 }); await sleep(600); };
/* Hilfen in der Seite */
const H = () => { window.R = () => WB.S.rt; window.E = n => R().ents.find(e => e.name === n && !e.dead && !e.o.tpl); window.Es = n => R().ents.filter(e => e.name.startsWith(n) && !e.o.tpl);
  window.go = (e, dx = 0, dz = 0, dy = 0) => { const P = R().player; R().place(P, e.pos.x + dx, e.pos.y + dy + .05, e.pos.z + dz); P.vel.set(0, 0, 0); };
  window.wait = (f, ms = 6000) => new Promise((ok, no) => { const t0 = performance.now(), k = () => { let v; try { v = f(); } catch (x) { v = false; } if (v) ok(v); else if (performance.now() - t0 > ms) ok(false); else setTimeout(k, 50); }; k(); }); };
const T = {
  async abenteuer(p, ok) {
    ok('Aufgabe gestellt', await p.evaluate(() => wait(() => R().sp.quest === 'Finde den Schatz', 4000)));
    ok('Apfel ins Gepäck', await p.evaluate(async () => { go(E('Apfel')); return wait(() => R().sp.has('Apfel') === 1); }));
    ok('Bauer öffnet Tor 1', await p.evaluate(async () => { go(E('Bauer'), 0, -2); return wait(() => Es('Tor 1').every(e => e.pos.y > 2.5) && !R().sp.has('Apfel')); }));
    ok('Rätsel fragt', await p.evaluate(async () => { go(E('Rätselwächter'), 0, -2); return wait(() => R().ask && document.querySelectorAll('.rt-menu [data-r=xans]').length === 3); }));
    await p.click('.rt-menu [data-r=xans][data-i="2"]');
    ok('richtige Antwort öffnet Tor 2', await p.evaluate(() => wait(() => R().state === 'play' && Es('Tor 2').every(e => e.pos.y > 2.5))));
    ok('drei Hebel öffnen Tor 3', await p.evaluate(async () => { for (const h of Es('Hebel')) { go(h, h.pos.x < 0 ? 1 : -1); await new Promise(r => setTimeout(r, 400)); go(E('Held') || R().player, 0, 0, 0); } return wait(() => R().vars.Hebel === 3 && Es('Tor 3').every(e => e.pos.y > 2.5)); }));
    ok('Zahlenschloss zeigt Tastenfeld', await p.evaluate(async () => { go(E('Zahlenschloss'), 1.2); return wait(() => document.querySelectorAll('.rt-menu [data-r=xkey]').length === 12); }));
    for (const k of ['1', 'OK']) await p.click(`.rt-menu [data-k="${k}"]`); ok('falscher Code bleibt zu', await p.evaluate(() => !!R().ask));
    for (const k of ['7', '3', '1']) await p.keyboard.press(k); await p.keyboard.press('Enter');
    ok('richtiger Code öffnet Tor 4', await p.evaluate(() => wait(() => !R().ask && Es('Tor 4').every(e => e.pos.y > 2.5))));
    ok('Schatz gefunden', await p.evaluate(async () => { go(E('Schatz')); return wait(() => R().sp.has('Schatz') === 1); }));
    await shot(p, 'neu-abenteuer-schatz');
    ok('Zauberin: gewonnen', await p.evaluate(async () => { go(E('Zauberin'), 0, -2); return wait(() => R().state === 'end' && R().won && R().sp.quest === '', 9000); }));
  },
  async parcours(p, ok) {
    ok('Stoppuhr läuft', await p.evaluate(async () => { go(E('Starttor')); return wait(() => R().sp.watch && R().sp.watch.run); }));
    /* echte Läufe mit Pfeiltaste: Anlauf, Sprung, Landung auf der nächsten Plattform ohne Herz zu verlieren */
    const run = async (name, place, until, land) => { await p.evaluate(place); await sleep(400); const l0 = await p.evaluate(() => R().lives); await p.keyboard.down('ArrowUp'); const t0 = Date.now(); while (Date.now() - t0 < 5000 && !(await p.evaluate(until))) await sleep(60); await p.keyboard.up('ArrowUp'); await sleep(1500);
      const r = await p.evaluate(land); ok(name, r.ok && r.lives === l0 ? true : JSON.stringify({ ...r, l0 })); };
    const at = js => '(() => { const P = R().player; ' + js + ' })()';
    await run('Trampolin mit Anlauf', () => { const t = E('Trampolin'); go(t, 0, -3); }, () => R().player.pos.z > E('Trampolin').pos.z + 3.2, at("const t = E('Trampolin'); return { ok: P.ground && P.pos.y > 3.5 && P.pos.z > t.pos.z + 3, y: P.pos.y, z: P.pos.z - t.pos.z, lives: R().lives };"));
    await run('Gebläse, dann vorwärts', async () => { const v = E('Gebläse'); go(v, 0, 0, .6); await wait(() => R().player.pos.y > v.pos.y + 6.5, 5000); }, () => R().player.pos.z > E('Gebläse').pos.z + 3.6, at("const v = E('Gebläse'); return { ok: P.ground && P.pos.y > v.pos.y + 4.5, y: P.pos.y - v.pos.y, lives: R().lives };"));
    await run('Schanze mit Anlauf', () => { const s = E('Schanze'); go(s, 0, -3.5, 0); }, () => R().player.pos.z > E('Schanze').pos.z + 8.5, at("const s = E('Schanze'); return { ok: P.ground && Math.abs(P.pos.y - (s.pos.y - 3)) < .3, y: P.pos.y - s.pos.y, z: P.pos.z - s.pos.z, lives: R().lives };"));
    ok('Förderband trägt', await p.evaluate(async () => { const b = E('Förderband'); go(b, 0, -2.5, .62); const z = R().player.pos.z; await new Promise(r => setTimeout(r, 1200)); return R().player.pos.z - z > 1.5; }));
    ok('Kristall-Zähler', await p.evaluate(async () => { const k = Es('Kristall'), n = R().sp.goals.Kristalle; go(k[0]); await wait(() => R().vars.Kristalle >= 1); await new Promise(q => setTimeout(q, 300)); const t = document.querySelector('.rt-l').innerText.replace(/\s+/g, ' '); return t.includes(R().vars.Kristalle + '/' + n) || t + ' n=' + n; }));
    ok('Gebläse hebt hoch', await p.evaluate(async () => { const v = E('Gebläse'), y0 = v.pos.y; go(v, 0, 0, .6); return wait(() => R().player.pos.y > y0 + 4, 4000); }));
    ok('Schanze schleudert', await p.evaluate(async () => { const s = E('Schanze'); go(s, 0, -1.2, .3); return wait(() => R().player.vel.y > 5 || R().player.pos.y > s.pos.y + 3, 3000); }));
    ok('Seilrutsche fährt', await p.evaluate(async () => { const s = E('Seilrutsche'); go(s, 0, -.2); const on = await wait(() => R().player.zip, 3000); if (!on) return false; const l0 = R().lives, off = await wait(() => !R().player.zip && R().player.pos.z > s.pos.z + 14, 6000); await new Promise(q => setTimeout(q, 1200)); const P = R().player; return off && P.ground && Math.abs(P.pos.y) < .3 && R().lives === l0 ? true : JSON.stringify({ y: P.pos.y, g: P.ground, l: R().lives, l0 }); }));
    ok('Dominos fallen', await p.evaluate(async () => { const d = Es('Dominostein'); d[0].body.applyImpulse({ x: 0, y: 0, z: d[0].body.mass() * 2.5 }, true); await new Promise(r => setTimeout(r, 3500)); return d.filter(e => { const q = e.body.rotation(); return Math.abs(q.x) > .3 || Math.abs(q.z) > .3; }).length >= 5; }));
    ok('Wippe hat Gelenk', await p.evaluate(() => !!E('Wippe').jt));
    ok('Holz schwimmt, Stein sinkt', await p.evaluate(async () => { const r = R(), w = r.W.env.water, b = E('Ball'); r.place(b, 6, w + 3, b.pos.z); b.body.setTranslation({ x: 6, y: w + 3, z: b.pos.z }, true); b.body.setLinvel({ x: 0, y: 0, z: 0 }, true); r.sp.phys(b, 'ball', 'gummi'); const s = E('Dominostein'); r.sp.phys(s, 'box', 'stein'); s.body.setTranslation({ x: -6, y: w + 2, z: s.pos.z }, true); await new Promise(q => setTimeout(q, 4000)); const by = b.body.translation().y, sy = s.body.translation().y; return by > w - .9 && by < w + .5 && sy < w - 1.2 ? true : JSON.stringify({ by, sy, w }); }));
    ok('Ziel: Bestzeit gemerkt, gewonnen', await p.evaluate(async () => { go(E('Ziel')); return wait(() => R().state === 'end' && R().won && +localStorage.getItem('wb-best-' + R().W.id) > 0, 5000); }));
  },
  async td(p, ok) {
    ok('Knopf „Nächste Welle“', await p.evaluate(async () => !!(await wait(() => document.querySelector('.rt-next')))));
    await p.evaluate(() => { R().gold = 2000; R().speed = 3; for (const s of R().ents.filter(e => e.site && !e.built)) { R().site0 = s; R().buildAt(s.name.endsWith('3') || s.name.endsWith('7') ? 1 : 0); } });
    ok('Türme gebaut', await p.evaluate(() => wait(() => R().ents.filter(e => e.twr && !e.dead).length >= 10)));
    ok('Turm verbessern, Ziel, verkaufen', await p.evaluate(async () => { const r = R(), t = r.ents.find(e => e.twr && !e.dead), g = r.gold; r.sp.towerMenu(t); document.querySelector('[data-r=xup]').click(); const up = t.lv === 1 && r.gold < g; document.querySelector('[data-r=xaim]').click(); const aim = t.aim === 's'; const u = r.ents.filter(e => e.twr && !e.dead && e !== t)[0], g2 = r.gold; r.sp.towerMenu(u); document.querySelector('[data-r=xsell]').click(); const sold = u.dead && r.gold > g2 && !u.twr.site.built; r.site0 = u.twr.site; r.buildAt(0); return up && aim && sold; }));
    await p.click('.rt-next'); ok('Welle 1 gestartet, Zähler oben', await p.evaluate(async () => (await wait(() => document.querySelector('.rt-l').innerText.replace(/\s+/g, ' ').includes('Welle 1/4'))) || document.querySelector('.rt-l').innerText.replace(/\s+/g, ' ') + ' ' + R().sp.wave + '/' + R().sp.waves));
    let fly = false; const t0 = Date.now(); let st;
    while (Date.now() - t0 < 120000) { st = await p.evaluate(() => { const r = R(), b = document.querySelector('.rt-next'); if (b) b.click(); const f = r.ents.find(e => e.flyH > 0 && !e.dead); return { s: r.state, won: r.won, f: f ? f.pos.y - r.floor(f.pos.x, f.pos.y + 1, f.pos.z, f) : 0, w: r.sp.wave, l: r.lives }; }); if (st.f > 2) fly = true; if (st.s === 'end') break; await sleep(400); }
    ok('fliegende Gegner', fly); ok('alle Wellen gewonnen', st.s === 'end' && st.won ? true : JSON.stringify(st));
  },
  async flug(p, ok) {
    ok('Ringe nummeriert', await p.evaluate(() => R().sp.rings.length === 8));
    ok('Ringe der Reihe nach', await p.evaluate(async () => { const r = R(), P = r.player; for (const q of r.sp.rings) { const e = q.e, d = r.dirVec(e, 'f'), c = r.center(e); for (const k of [-3, -1, 1, 3]) { r.place(P, c.x + d.x * k, c.y - P.half.y * P.size + d.y * k, c.z + d.z * k); await new Promise(x => setTimeout(x, 90)); } } return wait(() => r.sp.ringI === 8, 2000); }));
    ok('Landen ohne alle Geretteten gewinnt nicht', await p.evaluate(async () => { const r = R(), L = E('Landeplatz'); go(L, 0, 0, .5); await new Promise(q => setTimeout(q, 1500)); const ok = r.state === 'play'; go(L, 15, 0, 6); await new Promise(q => setTimeout(q, 300)); return ok; }));
    ok('drei Personen steigen ein', await p.evaluate(async () => { for (const p0 of Es('Person')) { go(p0, 2.5, 0, 0); await wait(() => p0.dead || p0.dying, 3000); go(p0, 2.5, 0, 12); await new Promise(q => setTimeout(q, 200)); } return wait(() => R().sp.has('Person') === 3); }));
    ok('Landen am Landeplatz, gerettet, gewonnen', await p.evaluate(async () => { const r = R(), L = E('Landeplatz'); go(L, 0, 0, .5); return (await wait(() => r.vars.Gerettet === 3 && r.state === 'end' && r.won, 6000)) || JSON.stringify({ g: r.vars.Gerettet, s: r.state, sp: r.player.sp, gr: r.player.ground }); }));
  }
};
await Promise.all(G.map(async g => { const p = await page(br, 'pc', srv.url), res = []; const ok = (n, v) => { res.push([n, v === true]); if (v !== true) console.log('  ✗', g, n, v === false ? '' : v); };
  try { await open(p, g); await play(p); await p.evaluate(H); await T[g](p, ok); } catch (x) { ok('Ablauf', String(x).slice(0, 200)); }
  if (p.errs.length) ok('keine Fehler', p.errs.slice(0, 3).join(' | ')); await shot(p, 'neu-' + g + '-ende'); const n = res.filter(r => r[1]).length; if (n < res.length) bad++; console.log((n === res.length ? 'OK    ' : 'FEHLER') + ' ' + g + ' ' + n + '/' + res.length); await p.close(); }));
await br.close(); srv.close(); process.exit(bad ? 1 : 0);
