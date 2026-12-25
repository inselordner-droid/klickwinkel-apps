/* Layout-Prüfung: alle Ansichten auf allen Bildschirmgrößen – nichts darf abgeschnitten, verdeckt oder unerreichbar sein.
   Aufruf: node tests/layout.mjs [größe,größe,…]   (Standard: alle aus SIZES; WB_SHOT=ordner speichert Bildschirmfotos aller Ansichten) */
import { serve, launch, page, sleep, open, helpOff, SIZES } from './lib.mjs'; import path from 'node:path'; import fs from 'node:fs';
const sizes = (process.argv[2] ? process.argv[2].split(',') : Object.keys(SIZES)), SHOT = process.env.WB_SHOT; if (SHOT) fs.mkdirSync(SHOT, { recursive: true });
const srv = await serve(), br = await launch(), fails = [];

/* Läuft in der Seite: liefert Liste der Fehler der aktuellen Ansicht. scope = CSS-Selektor des obersten Bereichs (oder null = ganze Seite) */
function inPage(scope) {
  const vw = innerWidth, vh = innerHeight, out = [], T = 2;
  const SKIP = '.blocklySvg *, .blocklyWidgetDiv *, .blocklyDropDownDiv *, .blocklyToolbox *, .blocklyToolboxDiv *, .blocklyFlyout *, .blocklyTooltipDiv *, canvas';
  if (document.documentElement.scrollWidth > vw + 1) out.push({ was: 'Seite hat waagerechte Scroll-Leiste', rect: `scrollWidth ${document.documentElement.scrollWidth} > ${vw}` });
  const root = scope ? [...document.querySelectorAll(scope)].pop() : document; if (!root) return [{ was: 'Bereich fehlt: ' + scope }];
  const name = e => (e.dataset.a ? 'data-a=' + e.dataset.a : e.dataset.d ? 'data-d=' + e.dataset.d : e.dataset.r ? 'data-r=' + e.dataset.r : e.dataset.b ? 'data-b=' + e.dataset.b : e.dataset.p ? 'data-p=' + e.dataset.p : e.getAttribute('aria-label') ? 'aria-label=' + e.getAttribute('aria-label') : e.name ? 'name=' + e.name : '') + ' "' + (e.innerText || e.value || '').trim().replace(/\s+/g, ' ').slice(0, 30) + '" <' + e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : '') + '>';
  const hidden = e => { for (let x = e; x && x !== document.documentElement; x = x.parentElement) { const s = getComputedStyle(x); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0 || x.getAttribute('aria-hidden') === 'true' || x.hidden) return true; } return false; };
  const sc = (s, ax) => /(auto|scroll)/.test(ax === 'x' ? s.overflowX : s.overflowY);
  const els = [...root.querySelectorAll('button,input,select,textarea,a.btn,summary')].filter(e => !e.matches(SKIP) && !hidden(e) && !(e.closest('details:not([open])') && e.tagName !== 'SUMMARY'));
  for (const e of els) {
    if (e.type === 'hidden') continue; const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
    const tag = { was: '', el: name(e), rect: [r.left, r.top, r.right, r.bottom].map(Math.round).join(',') + ' (Fenster ' + vw + '×' + vh + ')' };
    /* zugeklappte details: Inhalt zählt nicht (display bleibt, aber Höhe 0) */
    let clippedByScroller = false, cut = null, fixedAnc = false, L = r.left, Tp = r.top, R = r.right, B = r.bottom;
    for (let a = e.parentElement; a && a !== document.documentElement; a = a.parentElement) {
      const s = getComputedStyle(a); if (s.position === 'fixed') fixedAnc = true;
      const clipX = s.overflowX !== 'visible', clipY = s.overflowY !== 'visible'; if (!clipX && !clipY) continue; const q = a.getBoundingClientRect();
      const outX = L < q.left - T || R > q.right + T, outY = Tp < q.top - T || B > q.bottom + T;
      if (clipX && outX) { if (sc(s, 'x') && a.scrollWidth > a.clientWidth) clippedByScroller = true; else cut = cut || 'abgeschnitten von ' + (a.className || a.tagName) + ' (waagerecht)'; }
      if (clipY && outY) { if (sc(s, 'y') && a.scrollHeight > a.clientHeight) clippedByScroller = true; else cut = cut || 'abgeschnitten von ' + (a.className || a.tagName) + ' (senkrecht)'; }
      if (clipX) { L = Math.max(L, q.left); R = Math.min(R, q.right); } if (clipY) { Tp = Math.max(Tp, q.top); B = Math.min(B, q.bottom); }
    }
    if (cut) { out.push({ ...tag, was: cut }); continue; }
    const outVp = r.left < -T || r.top < -T || r.right > vw + T || r.bottom > vh + T;
    if (outVp && !clippedByScroller) {
      /* Seite selbst darf senkrecht scrollen (Startseite), solange das Element nicht in etwas Festem steckt */
      const docScroll = document.documentElement.scrollHeight > document.documentElement.clientHeight + 1 && getComputedStyle(document.body).overflowY !== 'hidden' && !fixedAnc && r.left >= -T && r.right <= vw + T;
      if (!docScroll) { out.push({ ...tag, was: 'liegt außerhalb des Bildschirms' }); continue; }
    }
    if (outVp || clippedByScroller) { /* nur erreichbar durch Scrollen: die Verdeckungsprüfung gilt dort nicht */ if (!clippedByScroller || outVp) continue; if (!(L <= R - 2 && Tp <= B - 2)) continue; }
    /* Verdeckung: Mitte des sichtbaren Teils */
    const cx = (L + R) / 2, cy = (Tp + B) / 2; if (cx < 0 || cy < 0 || cx > vw || cy > vh) continue; const t = document.elementFromPoint(cx, cy);
    if (t && !(t === e || e.contains(t) || t.contains(e) || (e.labels && [...e.labels].some(l => l.contains(t))) || e.closest('label')?.contains(t))) out.push({ ...tag, was: 'verdeckt von ' + name(t) });
  }
  return out;
}
const report = (size, ansicht, errs) => { for (const f of errs) { fails.push({ size, ansicht, ...f }); } };
const SC = { dlg: '.dlg', play: '#play' };
async function check(p, size, ansicht, scope) {
  await sleep(250); const errs = await p.evaluate(inPage, scope);
  report(size, ansicht, errs); if (SHOT) await p.screenshot({ path: path.join(SHOT, `layout-${size}-${ansicht.replace(/[^\wäöüß-]+/gi, '_')}.png`) });
}
/* oberster Dialog: markieren, damit der Selektor eindeutig ist */
const topDlg = p => p.evaluate(() => { document.querySelectorAll('[data-top]').forEach(e => e.removeAttribute('data-top')); const d = [...document.querySelectorAll('.dlg')].pop(); if (d) d.setAttribute('data-top', '1'); return !!d; });
async function chk(p, size, ansicht, scope) { if (scope === undefined) scope = (await topDlg(p)) ? '.dlg[data-top]' : null; await check(p, size, ansicht, scope);
  /* Fenster müssen ganz im echten Bildschirm liegen (innerWidth wächst mit, wenn etwas zu breit ist) */
  if (scope && scope.startsWith('.dlg')) { const b = await p.evaluate(() => { const r = document.querySelector('.dlg[data-top] .dbox').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }), [W, H] = SIZES[size]; if (b[0] < 0 || b[1] < 0 || b[2] > W || b[3] > H) fails.push({ size, ansicht, was: 'Fenster ragt aus dem Bildschirm', rect: b.join(',') + ' (' + W + '×' + H + ')' }); } }
const click = (p, s) => p.evaluate(s => { const b = [...document.querySelectorAll(s)].find(e => e.offsetParent !== null || getComputedStyle(e).position === 'fixed'); if (!b) throw new Error('fehlt: ' + s); b.click(); }, s);

async function runSize(size) {
  const err = [], safe = async (n, f) => { try { await f(); } catch (e) { fails.push({ size, ansicht: n, was: 'Test abgebrochen: ' + String(e.message || e).slice(0, 160) }); } };
  let p = await page(br, size, srv.url); await p.evaluate(() => localStorage.setItem('wb-help', '1'));
  await safe('Startseite', async () => { await p.reload({ waitUntil: 'load' }); await p.waitForSelector('#home .gc', { timeout: 15000 }); await p.waitForFunction(() => { const s = document.querySelector('#splash'); return !s || getComputedStyle(s).display === 'none' || s.classList.contains('out') && getComputedStyle(s).opacity === '0'; }, { timeout: 15000 }); await sleep(500); await chk(p, size, 'Startseite', null); });
  await safe('Neue Welt', async () => { await click(p, '[data-a=new]'); await p.waitForSelector('.dlg .btn.pri'); await sleep(300); await chk(p, size, 'Dialog Neue Welt'); await p.evaluate(() => document.querySelector('.dlg details') && (document.querySelector('.dlg details').open = true)); await chk(p, size, 'Dialog Neue Welt (Admin offen)'); await helpOff(p); await sleep(200); });
  await safe('Mitbauen', async () => { await click(p, '[data-a=join]'); await p.waitForSelector('.dlg'); await sleep(500); await chk(p, size, 'Dialog Mitbauen (Startseite)'); await helpOff(p); await sleep(200); });
  await safe('Credits', async () => { await click(p, 'footer [data-a=lic]'); await p.waitForSelector('.dlg .cr'); await sleep(600); await chk(p, size, 'Dialog Credits'); await helpOff(p); await sleep(200); });
  /* Editor */
  await safe('Editor', async () => {
    await open(p, 'jump'); await helpOff(p); await sleep(300);
    const pane = async k => { if (k === 'obj') { await p.evaluate(() => { WB.S.ed.select([WB.S.W.objs.find(o => !o.m.startsWith('sys/')).id]); WB.S.ed.ev.sel(); }); await sleep(200); } await p.evaluate(k => document.querySelector(`.rail [data-p=${k}]`).click(), k); await sleep(k === 'prog' ? 1600 : 500); };
    await chk(p, size, 'Editor Grundansicht', null);
    for (const k of ['lib', 'terr', 'welt', 'obj', 'prog']) await safe('Bereich ' + k, async () => { await pane(k); await chk(p, size, 'Editor Bereich ' + k, null); });
    await safe('Bereich lib', async () => { await pane('lib'); });
    for (const [a, n] of [['more', 'Dialog Mehr'], ['share', 'Dialog Weitergeben'], ['mit', 'Dialog Gemeinsam bauen'], ['help', 'Dialog Hilfe']]) await safe(n, async () => {
      const vis = await p.evaluate(a => { const b = document.querySelector(`.bar [data-a=${a}]`); return !!b && b.offsetParent !== null; }, a); if (!vis) { if (a === 'help' || a === 'share') { await click(p, '[data-a=more]'); await p.waitForSelector('.dlg'); await sleep(250); await p.evaluate(a => document.querySelector(`.dlg [data-d=${a === 'help' ? 'help' : 'share'}]`).click(), a); await sleep(500); } else return; } else { await click(p, `.bar [data-a=${a}]`); await sleep(500); }
      await p.waitForSelector('.dlg', { timeout: 5000 }); await chk(p, size, n);
      if (a === 'mit') { await p.evaluate(() => document.querySelector('.dlg [data-d=inv]').click()); await sleep(1500); await p.waitForSelector('.dlg'); await chk(p, size, 'Dialog Einladung (QR und Kamera)'); }
      if (a === 'more') { await p.evaluate(() => document.querySelector('.dlg [data-d=share]').click()); await sleep(500); await chk(p, size, 'Dialog Weitergeben (über Mehr)'); }
      await helpOff(p); await sleep(250);
    });
    await safe('Musik', async () => { await pane('welt'); await click(p, '#pane [data-a=musik]'); await p.waitForSelector('.dlg .mus-l'); await sleep(400); await chk(p, size, 'Dialog Musik'); await helpOff(p); await sleep(200); await pane('lib'); });
    await safe('Figur', async () => { await p.evaluate(() => { const o = WB.S.ed.add({ id: 'fig/held', n: 'Eigene Figur' }, 2, 0, 2); WB.S.ed.select([o.id]); }); await sleep(600); await pane('lib'); await p.evaluate(() => WB.S.ed.select([WB.S.W.objs.at(-1).id])); await p.evaluate(() => document.querySelector('.rail [data-p=obj]').click()); await sleep(400); await chk(p, size, 'Auswahl Eigene Figur', null); await click(p, '[data-a=figur]'); await p.waitForSelector('.figv canvas'); await sleep(600); await chk(p, size, 'Dialog Figur Kopf'); for (const t of ['kopf', 'klei', 'hand']) { await click(p, `[data-d=ft][data-k=${t}]`); await chk(p, size, 'Dialog Figur ' + t); } await helpOff(p); await sleep(200); });
    await safe('Klang und Level', async () => { await p.evaluate(() => { WB.S.W.sounds.push({ id: 'snd/x1', n: 'Mein allerlängster Jubelschrei', d: 3.4 }); }); await pane('welt'); await p.evaluate(() => document.querySelector('[data-a=rec]').scrollIntoView({ block: 'center' })); await chk(p, size, 'Welt mit Aufnahme', null); await click(p, '[data-a=rec]'); await p.waitForSelector('.rcr'); await chk(p, size, 'Dialog Klang aufnehmen'); await helpOff(p); await sleep(200); await click(p, '[data-a=newlev]'); await sleep(300); await chk(p, size, 'Dialog Neues Level'); await click(p, '.dlg [data-d=ok]'); await sleep(900); await p.evaluate(() => document.querySelector('[data-a=newlev]') && document.querySelector('[data-a=newlev]').scrollIntoView({ block: 'center' })); await chk(p, size, 'Welt mit Level', null); });
    await safe('Hinweise', async () => { await p.evaluate(() => { const o = WB.S.W.objs.at(-1); o.bl = { blocks: { languageVersion: 0, blocks: [{ type: 'e_start', id: 'a', next: { block: { type: 's_own', id: 'b', fields: { A: 'snd/x1' } } } }, { type: 'm_jump', id: 'c', x: 200, y: 200 }] } }; WB.S.ed.commit(); WB.S.ed.select([o.id]); }); await pane('prog'); await chk(p, size, 'Blöcke mit Hinweisen', null); await click(p, '[data-a=stufe][data-k=profi]'); await chk(p, size, 'Blöcke Profi', null); await click(p, '[data-a=check]'); await sleep(300); await chk(p, size, 'Dialog Hinweise'); await helpOff(p); await sleep(200);
      await p.evaluate(() => document.querySelector('[data-a=test]').click()); await p.waitForFunction(() => WB.S.rt && WB.S.rt.state === 'play', { timeout: 25000 }); await sleep(600); await click(p, '.rt-lvb'); await p.waitForSelector('.rt-live .blocklySvg'); await sleep(500); await chk(p, size, 'Spiel mit Blöcken', '#play .rt-ui'); await click(p, '.lvw'); await chk(p, size, 'Spiel mit Hinweisen', '#play .rt-ui'); await p.evaluate(() => WB.S.rt.opt.onExit()); await sleep(400); });
    await safe('Platzieren', async () => { await pane('lib'); });
  });
  await p.browserContext().close();
  /* Spielansicht je Vorlage (frische Seite) */
  for (const g of ['jump', 'shooter', 'race', 'strat', 'abenteuer', 'parcours', 'td', 'flug']) await safe('Spiel ' + g, async () => {
    const q = await page(br, size, srv.url); try { await open(q, g); await helpOff(q); await sleep(300);
      await q.evaluate(() => document.querySelector('[data-a=test]').click()); await q.waitForFunction(() => WB.S.rt && WB.S.rt.state === 'play', { timeout: 25000 }); await sleep(1200);
      await chk(q, size, `Spiel ${g} HUD`, '#play .rt-ui');
      if (g === 'abenteuer') { await q.evaluate(() => WB.S.rt.sp.ask('Wie viele Beine hat eine Spinne?', ['sechs Beine', 'acht Beine', 'zehn Beine'])); await sleep(400); await chk(q, size, 'Spiel Frage mit Antworten', '#play .rt-menu.on'); await q.evaluate(() => WB.S.rt.sp.close(0)); await q.evaluate(() => WB.S.rt.sp.code('731')); await sleep(400); await chk(q, size, 'Spiel Zahlenschloss', '#play .rt-menu.on'); await q.evaluate(() => WB.S.rt.sp.close(0)); await sleep(200); }
      if (g === 'td') { await q.evaluate(() => { const r = WB.S.rt, s = r.ents.find(e => e.site); r.gold = 999; r.site0 = s; r.buildAt(0); }); await sleep(600); await q.evaluate(() => WB.S.rt.sp.towerMenu(WB.S.rt.ents.find(e => e.twr))); await sleep(400); await chk(q, size, 'Spiel Turm-Menü', '#play .rt-menu.on'); await q.evaluate(() => WB.S.rt.closeMenu()); await sleep(200); }
      await q.evaluate(() => document.querySelector('.rt-ui [data-r=pause]').click()); await sleep(500); await chk(q, size, `Spiel ${g} Pause`, '#play .rt-card.on');
    } finally { await q.browserContext().close(); }
  });
}
/* höchstens 3 Größen gleichzeitig */
const queue = [...sizes]; await Promise.all([0, 1, 2].map(async () => { while (queue.length) { const s = queue.shift(); try { await runSize(s); } catch (e) { fails.push({ size: s, ansicht: '-', was: 'Abbruch: ' + e.message }); } console.log('fertig:', s); } }));
await br.close(); srv.close();
fails.sort((a, b) => sizes.indexOf(a.size) - sizes.indexOf(b.size));
for (const f of fails) console.log(`FEHLER [${f.size}] ${f.ansicht}: ${f.was}${f.el ? ' – ' + f.el : ''}${f.rect ? ' @ ' + f.rect : ''}`);
console.log(fails.length ? `\n${fails.length} Fehler` : '\nAlle Ansichten in allen Größen ohne Befund.'); process.exit(fails.length ? 1 : 0);
