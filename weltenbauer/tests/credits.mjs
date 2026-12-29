/* Credits: Fenster in der App, Hinweis beim Objekt und „Credits“ im weitergegebenen Spiel. Aufruf: node tests/credits.mjs */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { serve, launch, page, sleep, open, helpOff, shot } from './lib.mjs';
const srv = await serve(), br = await launch(), res = [], ok = (n, v, i = '') => { res.push(!!v); console.log((v ? 'OK   ' : 'FEHLER ') + n + (v ? '' : '  → ' + JSON.stringify(i))); };
const kat = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../assets/katalog.json'), 'utf8'));
const quer = p => p.evaluate(() => { const d = document.querySelector('.cr-ov') || document.querySelector('.dlg .dbox'); return [document.documentElement.scrollWidth <= innerWidth, d.scrollWidth <= d.clientWidth + 1]; });
for (const size of ['pc', 'handyh', 'klein']) {
  const p = await page(br, size, srv.url);
  ok(size + ': Fußzeile nennt die Credits', await p.evaluate(() => /Credits: 3D-Modelle und Ersteller/.test(document.querySelector('#home footer').innerText)));
  await p.evaluate(() => document.querySelector('footer').scrollIntoView()); await shot(p, `credits-fuss-${size}`);
  await p.evaluate(() => document.querySelector('footer [data-a=lic]').click()); await sleep(900); await shot(p, `credits-${size}`);
  const t = await p.evaluate(() => ({ text: document.querySelector('.dlg .dbox').innerText, links: [...document.querySelectorAll('.dlg .cr a')].map(a => [a.href, a.target, a.rel]), bogen: new Set([...document.querySelectorAll('.dlg .cr-th i')].map(i => i.style.backgroundImage)).size, th: document.querySelector('.dlg .cr-th i').getBoundingClientRect().width }));
  ok(size + ': alle Pakete aus dem Katalog mit Namen', kat.packs.every(x => t.text.includes(x.name)), kat.packs.filter(x => !t.text.includes(x.name)).map(x => x.name));
  ok(size + ': Ersteller, Musik, Schriften, Technik', ['Kay Lousberg', 'Kenney', 'Klickwinkel', 'selbst komponiert', 'Atkinson', 'three.js', 'Danke'].every(w => t.text.includes(w)));
  ok(size + ': Quellen als sichere Links', t.links.length === kat.packs.filter(p => p.quelle).length && kat.packs.every(p => p.quelle || p.autor === 'Klickwinkel') && t.links.every(l => l[0].startsWith('https://') && l[1] === '_blank' && l[2].includes('noopener')), t.links.length);
  ok(size + ': Vorschaubilder aus wenigen Bildbögen', t.bogen >= 3 && t.bogen <= 6 && t.th > 20, [t.bogen, t.th]);
  ok(size + ': nichts ragt seitlich heraus', (await quer(p)).every(Boolean), await quer(p));
  await p.evaluate(() => { const d = document.querySelector('.dlg .dbox'); d.scrollTop = 500; }); await sleep(300); await shot(p, `credits-mitte-${size}`);
  ok(size + ': Schließen bleibt erreichbar', await p.evaluate(() => { const b = document.querySelector('.dlg .close'), r = b.getBoundingClientRect(); return b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }));
  await p.evaluate(() => document.querySelector('.dlg .close').click());
  await open(p, 'leer'); await helpOff(p); await p.evaluate(() => WB.test && WB.S.ed.add(WB.Cat.by['figuren/knight'], 0, 0, 0)); await sleep(600); await p.evaluate(() => { const E = WB.S.ed; E.select([WB.S.W.objs[0].id]); if (WB.S.pane !== 'obj') document.querySelector('.rail [data-p=obj]').click(); }); await sleep(400);
  await p.evaluate(() => document.querySelector('.cr-v')?.scrollIntoView({ block: 'center' })); await shot(p, `credits-objekt-${size}`);
  ok(size + ': „Auswahl“ sagt, wer das Modell gemacht hat', await p.evaluate(() => /Kay Lousberg · Paket „Abenteurer“/.test(document.querySelector('#pane .cr-v')?.innerText || '')));
  ok(size + ': keine Fehler', !p.errs.length, p.errs); await p.close();
}
/* Hilfe im Bauen führt zu den Credits */
{ const p = await page(br, 'pc', srv.url); await open(p, 'leer'); await helpOff(p); await p.evaluate(() => [...document.querySelectorAll('[data-a=help]')].find(b => b.offsetParent).click()); await sleep(400); await p.evaluate(() => document.querySelector('.dlg [data-d=lic]').click()); await sleep(500); ok('Hilfe → Credits', await p.evaluate(() => !!document.querySelector('.dlg .cr'))); await p.close(); }
/* Weitergegebenes Spiel: nur die Ersteller der benutzten Modelle */
for (const [name, objs, soll, nicht] of [['nur-kenney', ['piraten/'], ['Kenney', 'Piraten'], ['Kay Lousberg', 'eigene Modelle', 'Eigene Figur', 'Naturpaket']], ['gemischt', ['piraten/', 'figuren/knight', 'proc/huhn'], ['Kenney', 'Kay Lousberg', 'Abenteurer', 'Weltenbauer-Modelle'], ['Naturpaket', 'Kerker und Burg']]]) {
  const p = await page(br, 'pc', srv.url), html = await p.evaluate(async objs => { const { makeTemplate } = await import('/src/templates.js'), W = makeTemplate('leer', 'Probe', null); W.objs = objs.map((m, i) => ({ id: 'o' + i, m: m.endsWith('/') ? WB.Cat.items.find(x => x.id.startsWith(m)).id : m, name: 'Ding' + i, p: [i * 3, 0, 0], r: [0, 0, 0], s: [1, 1, 1] })); return WB.test.exportHTML(W); }, objs); await p.close();
  const f = path.join(os.tmpdir(), `credits-${name}.html`); fs.writeFileSync(f, html);
  for (const size of name === 'gemischt' ? ['klein', 'handyh', 'pc'] : ['handyh']) {
    const q = await page(br, size, 'file://' + f, 0, () => document.querySelector('.pm button')); ok(`${name} ${size}: Start ist der erste Knopf`, await q.evaluate(() => document.querySelector('.pm button').innerText.includes('Start') && !!document.querySelector('.pm .cr-b'))); await shot(q, `credits-spiel-start-${size}`);
    await q.click('.pm .cr-b'); await sleep(300); await shot(q, `credits-spiel-${name}-${size}`); const t = await q.evaluate(() => document.querySelector('.cr-ov').innerText);
    ok(`${name} ${size}: nennt die benutzten Ersteller`, soll.every(w => t.includes(w)), t.slice(0, 600)); ok(`${name} ${size}: nennt keine unbenutzten`, nicht.every(w => !t.includes(w)), nicht.filter(w => t.includes(w)));
    ok(`${name} ${size}: passt ins Fenster`, (await quer(q)).every(Boolean), await quer(q)); await q.click('.cr-x'); ok(`${name} ${size}: Schließen`, await q.evaluate(() => !document.querySelector('.cr-ov')));
    await q.click('.pm .btn.pri'); await q.waitForFunction(() => RT && RT.state === 'play', { timeout: 30000 }); ok(`${name} ${size}: Spiel startet`, true); ok(`${name} ${size}: keine Fehler`, !q.errs.length, q.errs); await q.close();
  }
}
await br.close(); srv.close(); console.log(`${res.filter(Boolean).length} von ${res.length} Prüfungen bestanden`); process.exit(res.every(Boolean) ? 0 : 1);
