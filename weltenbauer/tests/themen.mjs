/* Verhalten der Themenwelten: jedes wird im echten Spiel ausgelöst und auf das Versprochene geprüft.
   Teile: „statisch“ (ohne Browser), ein Thema (natur, mittelalter, …) oder „dialog“.
   Aufruf: node tests/themen.mjs [teil,teil …] </dev/null   (vorher npm run build; höchstens 4 Läufe gleichzeitig) */
import { serve, launch, page, shot, sleep, open, helpOff } from './lib.mjs';
import { TH_BEH } from '../src/themen-verhalten.js';
import { TIER_BEH } from '../src/tiere-verhalten.js';
import { BEH, BEHX, GROUPS } from '../src/behaviors.js';
import { DEF } from '../src/blockdefs.js';
import { pruef } from '../src/pruef.js';
import fs from 'node:fs';

/* je Verhalten: Modell, Höhe über dem Boden, Partner [Verhalten, x, y, z] */
const M = {
  t_apfel: ['proc/apfel', 3], t_hase: ['proc/hase'], t_blume: ['proc/blume-rot'], t_freund: ['proc/schmetterling', .8], t_beeren: ['proc/busch-beeren'], t_frosch: ['proc/frosch'],
  t_winde: ['fabrik/cog-a', 0, [['t_burgtor', 0, 0, 10]]], t_burgtor: ['mittelalter/fence_stone_straight_gate', 0, [['t_winde', 8, 0, 0]]], t_siegel: ['proc/krone', .3], t_ritter: ['figuren/knight', 0, [['t_siegel', 8, .3, 8]]], t_katapult: ['proc/platte'], t_brunnen: ['mittelalter/building_well_blue'], t_schwert: ['minikerker/weapon-sword'],
  t_karte: ['werkstatt/blueprint', .3], t_grab: ['minikerker/chest', 0, [['t_karte', 8, .3, 8]]], t_fels: ['proc/fels-mittel'], t_rast: ['proc/lagerfeuer'], t_haendler: ['figuren/rogue'], t_goetze: ['proc/krone', .3, [['t_steine', 0, 5, 7]]], t_steine: ['proc/fels-klein', 5, [['t_goetze', 9, 0, 0]]],
  t_boot: ['proc/boot'], t_fisch: ['proc/fisch', .4], t_boje: ['boote/buoy'], t_leucht: ['proc/saeule'], t_angel: ['proc/holzsteg'], t_fracht: ['proc/kiste', 0, [['t_kapitaen', 8, 0, 0]]], t_kapitaen: ['proc/arbeiter', 0, [['t_fracht', 8, 0, 0]]],
  t_pschluessel: ['proc/schluessel', .4], t_truhe: ['piraten/chest', 0, [['t_pschluessel', 8, .4, 8]]], t_saebelpirat: ['figuren/barbarian', 0, [['waffe', 3, .2, 0, 'minikerker/weapon-sword']]], t_kanone: ['piraten/cannon', 0, [['t_kugel', 0, .8, 1.5], ['wziel', 0, 0, 15.5, 'proc/kiste']]], t_kugel: ['piraten/cannon-ball', .8, [['t_kanone', 6, 0, 0]]], t_papagei: ['proc/vogel', 1], t_flagge: ['piraten/flag-pirate'],
  t_ampel: ['stadt/trafficlight_a'], t_auto: ['proc/sportwagen', 0, [['t_ampel', 8, 0, 0]]], t_bus: ['proc/feuerwehr'], t_polizei: ['stadt/car_police'], t_paket: ['proc/geschenk', 0, [['t_empfang', 8, 0, 0]]], t_empfang: ['proc/haus', 0, [['t_paket', 8, 0, 0]]], t_eiswagen: ['proc/wagen'],
  t_band: ['proc/foerderband', 0, [['t_notaus', 7, 0, 0]]], t_notaus: ['proc/schalter', 0, [['t_band', 9, 0, 0]]], t_presse: ['proc/wuerfel'], t_kran: ['proc/kachel-stein-2'], t_roboter: ['proc/roboter'], t_zahnrad: ['fabrik/cog-a', 0, [['t_maschine', 8, 0, 0]]], t_maschine: ['weltall/machine_generator', 0, [['t_zahnrad', 8, 0, 0]]],
  t_zug: ['proc/lok'], t_schranke: ['proc/leitplanke'], t_ansage: ['proc/wegweiser'], t_karte_zug: ['proc/pfeil-schild', .3], t_schaffner: ['proc/arbeiter', 0, [['t_karte_zug', 8, .3, 8]]], t_signal: ['stadt/trafficlight_b', 0, [['t_gueterzug', 8, 0, 0]]], t_gueterzug: ['eisenbahn/train-diesel-a', 0, [['t_signal', 8, 0, 0]]],
  t_rakete: ['proc/rakete'], t_ufo: ['proc/ufo', 2.5], t_beam: ['proc/ring'], t_meteor: ['weltall/meteor'], t_luft: ['proc/saeule', 0, [['t_flasche', 8, .4, 8]]], t_flasche: ['proc/trank', .4, [['t_luft', 8, 0, 0]]], t_satellit: ['weltall/satellitedish'],
  t_geist: ['proc/geist', .3], t_knarrtuer: ['proc/wand-tuer'], t_kuerbis: ['grusel/pumpkin_orange_jackolantern'], t_fledermaus: ['proc/vogel', .4], t_sarg: ['grusel/coffin'], t_bonbon: ['grusel/gravestone'],
  t_lampe: ['moebel/lamp_standing'], t_radio: ['proc/wuerfel-rund'], t_schublade: ['moebel/cabinet_small'], t_spielzeug: ['proc/ball', 0, [['t_kiste', 8, 0, 0]]], t_kiste: ['proc/kiste', 0, [['t_spielzeug', 8, 0, 0]]], t_wecker: ['proc/stern'], t_klingel: ['restaurant/door_a'],
  t_gericht: ['essen2/burger', 0, [['t_gast', 8, 0, 0]]], t_gast: ['figuren/mage', 0, [['t_gericht', 8, 0, 0]]], t_kuchen: ['essen2/cake'], t_topf: ['essen2/pot-stew'], t_herd: ['restaurant/stove_single'], t_obst: ['essen2/apple', .1], t_torte: ['essen2/cake-birthday'],
  t_startampel: ['proc/start-ampel'], t_punktetor: ['proc/torbogen', 0, [['ball', 0, .1, 6, 'proc/ball']]], t_zielwand: ['prototyp/target_stand_a'], t_wuerfel: ['proc/wuerfel'], t_kobold: ['proc/schleim-gruen'], t_farbfeld: ['proc/kachel-stein-2', 0, [['t_farbfeld', 6, 0, 0]]], t_runde: ['proc/saeule']
};

/* ---------- ohne Browser: Blöcke, Felder, Werte, Texte ---------- */
function statisch() {
  const bad = [], ok = (c, t) => { if (!c) bad.push(t); }, icons = fs.readFileSync(new URL('../src/icons.js', import.meta.url), 'utf8'), themen = fs.readFileSync(new URL('../src/models.js', import.meta.url), 'utf8').match(/export const THEMEN = \{([^}]*)\}/)[1].match(/\w+(?=:)/g);
  ok(new Set(BEH.map(b => b.id)).size === BEH.length, 'doppelte Ids');
  for (const t of themen) { const n = TH_BEH.filter(b => b.th.includes(t)).length; ok(n >= 5 && n <= 7, `${t}: ${n} Einträge`); }
  const block = (b, who) => {
    const d = DEF[b.type]; if (b.type === 'math_number' || b.type === 'text') return; if (!d) return void bad.push(who + ': Block ' + b.type);
    const args = Object.fromEntries((d.a || []).map(a => [a.n, a]));
    for (const [k, v] of Object.entries(b.fields || {})) { const a = args[k]; if (!a) { bad.push(`${who}: ${b.type}.${k} gibt es nicht`); continue; }
      if (a.k === 'dd') ok(a.o.some(o => o[1] === v), `${who}: ${b.type}.${k} = ${v}`); if (a.k === 'fnum') ok(typeof v === 'number' && v >= a.min && v <= a.max, `${who}: ${b.type}.${k} = ${v}`); if (a.k === 'obj') ok(['@me', '@player', '@any'].includes(v), `${who}: ${b.type} sucht ${v}`); if (a.k === 'col') ok(/^#[0-9a-f]{6}$/i.test(v), who + ': Farbe ' + v); }
    for (const [k, i] of Object.entries(b.inputs || {})) { const a = args[k]; ok(a && ['num', 'txt', 'bool', 'st'].includes(a.k), `${who}: ${b.type} Eingang ${k}`); if (i.shadow && a && a.k === 'num') ok(Number.isFinite(+i.shadow.fields.NUM), `${who}: ${b.type}.${k} keine Zahl`); if (i.block) block(i.block, who); }
    for (const a of d.a || []) if (a.k === 'bool') ok(b.inputs && b.inputs[a.n], `${who}: ${b.type} ohne Bedingung`);
    if (b.next) { ok(d.s !== 'end' && d.s !== 'cend', `${who}: Block hinter ${b.type}`); block(b.next.block, who); }
  };
  for (const b of TH_BEH) {
    ok(/^t_\w+$/.test(b.id), b.id + ': Id'); ok(BEHX[b.id] === b, b.id + ': fehlt in BEHX'); ok(b.n.length <= 26, `${b.id}: Name ${b.n.length}`); ok(b.d.length <= 55, `${b.id}: Text ${b.d.length}`); ok(GROUPS[b.g], b.id + ': Gruppe'); ok(b.th.every(t => themen.includes(t)), b.id + ': th');
    ok(new RegExp('(^|[\\s,{])' + b.ic + ': .<', 'm').test(icons), `${b.id}: Icon ${b.ic}`); ok(M[b.id], b.id + ': kein Test-Modell');
    const L = b.mk(); ok(!/Weg [AB]\b/.test(JSON.stringify([b.n, b.d, L])), b.id + ': Weg A/B'); for (const h of L) { ok(DEF[h.type].s === 'hat' && h.next, b.id + ': Stapel ohne Kopf oder leer'); block(h, b.id); }
    for (const v of JSON.stringify(L).matchAll(/"V":"([^"]+)"/g)) ok((b.v || []).includes(v[1]), `${b.id}: Variable ${v[1]} fehlt in v`);
  }
  console.log((bad.length ? 'FEHLER' : 'OK    ') + ' statisch ' + TH_BEH.length + ' Verhalten', bad.join(' | ')); return bad.length;
}

/* ---------- in der Seite: Hilfen und Prüfungen ---------- */
const H = () => {
  window.R = () => WB.S.rt; window.E = n => R().ents.find(e => e.name === n && !e.dead && !e.o.tpl); window.P = () => R().player;
  window.go = (e, dx = 0, dz = 0, dy = 0) => { R().place(P(), e.pos.x + dx, e.pos.y + dy + .05, e.pos.z + dz); P().vel.set(0, 0, 0); };
  window.weg = () => { R().place(P(), -15, .1, -15); P().vel.set(0, 0, 0); };
  window.sl = ms => new Promise(r => setTimeout(r, ms));
  window.wait = async (f, ms = 7000) => { const t0 = performance.now(); for (; ;) { let v; try { v = f(); } catch { v = false; } if (v) return v; if (performance.now() - t0 > ms) return false; await sl(30); } };
  window.hook = () => { const r = R(), L = window.L = { snd: [], fx: [], title: [], say: [], mus: [] }; for (const [k, n] of [['sound', 'snd'], ['fx', 'fx'], ['title', 'title'], ['music', 'mus']]) { const f = r[k].bind(r); r[k] = (...a) => { L[n].push(a[0]); return f(...a); }; } const s = r.say.bind(r); r.say = (e, t, d) => { L.say.push(t); return s(e, t, d); }; };
  window.said = t => L.say.some(x => x.includes(t)); window.titled = t => L.title.some(x => x.includes(t));
  window.bag = n => R().sp.has(n);
  window.colOf = e => { let c; e.node.traverse(o => { if (!c && o.isMesh) c = (Array.isArray(o.material) ? o.material[0] : o.material).color.getHexString(); }); return c; };
  /* echtes Antippen: Spielfigur seitlich davor, dann auf das Objekt klicken */
  window.tap = async (e, keep) => { if (!keep) { go(e, 2.8, -4); P().pos.y = .1; R().place(P(), P().pos.x, .1, P().pos.z); R().camSnap = true; await sl(350); }
    const b = R().view.r.domElement.getBoundingClientRect(), hy = e.half.y * e.size; for (const k of [1, .5, 1.5, .2]) { const v = R().center(e); v.y = e.pos.y + e.mid.y * e.size + (k - 1) * hy; v.project(R().cam); const x = b.left + (v.x + 1) / 2 * b.width, y = b.top + (1 - v.y) / 2 * b.height; const t = R().tap.bind(R()); let got; R().tap = (a, c) => (got = t(a, c)); await nodeTap(x, y); await sl(120); delete R().tap; if (got === e) return true; } return false; };
  /* etwas in die Hand nehmen (Taste E) und zum Ziel tragen */
  window.hole = async e => { go(e, 0, -1); P().yaw = 0; await sl(400); await nodeKey('e'); return wait(() => P().halt === e || P().schild === e, 3000); };
  window.answer = async n => { if (!await wait(() => R().ask)) return 'keine Frage'; await nodeKey(String(n)); return wait(() => !R().ask); };
};

/* jede Prüfung: true oder ein Text, was fehlt. S(x) = benanntes Zwischenergebnis */
const T = {
  t_apfel: async (a, chk) => { await sl(600); chk('hängt erst', a.pos.y > 2.7); go(a, 0, -3.5, -3); chk('fällt', await wait(() => a.pos.y < .9)); const l = R().lives; go(a); chk('Herz', await wait(() => R().lives === l + 1 && a.dead)); },
  t_hase: async (h, chk) => { const p0 = h.pos.clone(); await sl(600); chk('sitzt still', h.pos.distanceTo(p0) < .1); go(h, 0, -2.5); chk('hoppelt weg', await wait(() => h.pos.z - p0.z > 1.5)); const s = R().score; go(h); chk('fangen gibt 5', await wait(() => R().score === s + 5 && said('Erwischt'), 3000)); },
  t_blume: async (b, chk) => { chk('klein am Anfang', await wait(() => Math.abs(b.size - .4) < .05)); go(b, 0, -2.5); chk('geht auf', await wait(() => b.size > 1.3 && L.fx.includes('spark'))); weg(); chk('schließt', await wait(() => b.size < .5)); },
  t_freund: async (f, chk) => { const p0 = f.pos.clone(); await sl(500); chk('wartet', f.pos.distanceTo(p0) < .1); go(f); await sl(600); go(f, 0, 9); chk('flattert nach', await wait(() => Math.hypot(f.pos.x - P().pos.x, f.pos.z - P().pos.z) < 2.5)); },
  t_beeren: async (b, chk) => { chk('noch leer', bag('Beere') === 0); go(b); chk('Beere', await wait(() => bag('Beere') === 1 && b.size < .7)); weg(); chk('wächst nach', await wait(() => b.size > .995, 9000)); await sl(300); go(b); chk('wieder pflücken', await wait(() => bag('Beere') === 2)); },
  t_frosch: async (f, chk) => { const p0 = f.pos.clone(); chk('springt', await wait(() => f.pos.y > .3)); chk('hüpft weiter', await wait(() => f.pos.distanceTo(p0) > .8) && await wait(() => Math.abs(f.yaw) > 1)); go(f, 0, -1.5); chk('quakt', await wait(() => said('Quaaak'))); },
  t_winde: async (w, chk) => { const t = E('t_burgtor'); await sl(500); chk('Tor zu', t.pos.y < .1); const y = w.yaw; go(w); chk('Winde dreht', await wait(() => Math.abs(w.yaw - y) > 3)); chk('Tor auf', await wait(() => t.pos.y > 3.5)); },
  t_burgtor: async (t, chk) => { await sl(800); chk('bleibt zu', t.pos.y < .1); go(E('t_winde')); chk('hebt sich', await wait(() => t.pos.y > 3.8)); chk('fällt wieder zu', await wait(() => t.pos.y < .2 && titled('schließt'), 9000)); },
  t_siegel: async (s, chk) => { chk('leer', !bag('Siegel')); go(s); chk('im Gepäck', await wait(() => bag('Siegel') === 1 && s.dead)); },
  t_ritter: async (k, chk) => { const p0 = k.pos.clone(); go(k, 0, -.6); chk('stößt zurück', await wait(() => said('Halt!') && Math.hypot(P().pos.x - p0.x, P().pos.z - p0.z) > 1.5) && k.pos.distanceTo(p0) < .2); weg(); await sl(900); go(E('t_siegel')); await wait(() => bag('Siegel')); go(k, 0, -.6); chk('lässt durch', await wait(() => said('Tritt ein') && k.pos.distanceTo(p0) > 2.2)); },
  t_katapult: async (k, chk) => { go(k); chk('Warnung', await wait(() => titled('Festhalten'))); chk('fliegt', await wait(() => P().pos.y > 3 && P().pos.z > 2)); chk('weit', await wait(() => P().pos.z > 6)); },
  t_brunnen: async (b, chk) => { const l = R().lives; go(b, 0, -2.2); chk('Herz gewünscht', await answer(2) === true && await wait(() => R().lives === l + 1 && said('erfüllt'))); weg(); await sl(6000); const s = R().score; go(b, 0, -2.2); chk('Punkte gewünscht', await answer(3) === true && await wait(() => R().score === s + 20)); },
  t_schwert: async (s, chk) => { await sl(400); chk('noch kein König', !titled('König')); chk('nehmen mit E', await hole(s)); chk('König', await wait(() => titled('König') && L.fx.includes('konfetti'))); },
  t_karte: async (k, chk) => { go(k); chk('Karte + Aufgabe', await wait(() => bag('Karte') === 1 && R().sp.quest.includes('Schatz') && k.dead)); },
  t_grab: async (g, chk) => { await sl(400); chk('vergraben', !g.vis); go(g, 0, -1.8); await sl(700); chk('ohne Karte nichts', !g.vis && R().gold === 0); weg(); await sl(300); go(E('t_karte')); await wait(() => bag('Karte')); go(g, 0, -1.8); chk('Schatz taucht auf', await wait(() => g.vis && R().gold === 100 && !bag('Karte') && !R().sp.quest)); },
  t_fels: async (f, chk) => { await sl(600); chk('liegt', Math.abs(f.pos.z) < .1); const l = R().lives; go(f, 0, 6); chk('rollt los', await wait(() => titled('Felsen') && f.pos.z > 3)); chk('kostet Herz', await wait(() => R().lives < l)); weg(); chk('rollt zurück', await wait(() => f.pos.z > 8) && await wait(() => f.pos.z < .3, 9000)); },
  t_rast: async (f, chk) => { const l = R().lives; go(f, 0, -2.2); chk('Herz', await wait(() => R().lives === l + 1 && said('Ausgeruht'))); chk('Startpunkt', !!R().cp && R().cp.p.distanceTo(f.pos) < 1); },
  t_haendler: async (h, chk) => { go(h, 0, -2.5); chk('ohne Gold', await wait(() => said('10 Gold wieder'))); weg(); await sl(1700); R().gold = 30; go(h, 0, -2.5); chk('kauft Seil', await answer(2) === true && await wait(() => bag('Seil') === 1 && R().gold === 20)); weg(); await sl(1200); const l = R().lives; go(h, 0, -2.5); chk('kauft Trank', await answer(1) === true && await wait(() => R().lives === l + 1 && R().gold === 10)); },
  t_goetze: async (g, chk) => { const s = E('t_steine'); await sl(500); chk('Steine hängen', s.pos.y > 4.8); const p = R().score; chk('nehmen', await hole(g)); chk('Höhle wackelt', await wait(() => titled('wackelt') && R().score === p + 25)); chk('Steine fallen', await wait(() => s.pos.y < 1)); },
  t_steine: async (s, chk) => { await sl(900); chk('hängen', s.pos.y > 4.8); R().message('beben'); chk('fallen', await wait(() => s.pos.y < 1 && L.fx.includes('smoke'))); },
  t_boot: async (b, chk) => { await sl(500); chk('liegt', Math.abs(b.pos.z) < .1); go(b, 0, -.3, b.half.y * 2); chk('Leinen los', await wait(() => said('Leinen los'))); chk('fährt raus, mit dir', await wait(() => b.pos.z > 9.5 && P().pos.z > 6)); chk('kommt zurück', await wait(() => b.pos.z < .5, 9000)); },
  t_fisch: async (f, chk) => { chk('springt', await wait(() => f.pos.y > 1.3 && L.snd.includes('splash'))); chk('taucht ab', await wait(() => f.pos.y < .5)); const s = R().score; go(f); chk('fangen gibt 3', await wait(() => R().score === s + 3)); },
  t_boje: async (b, chk) => { chk('schaukelt', await wait(() => b.rz < -.2) && await wait(() => b.rz > .2)); chk('still vorher', !L.snd.includes('gong')); go(b); chk('läutet', await wait(() => L.snd.includes('gong') && said('Dong'))); },
  t_leucht: async (e, chk) => { const a = await wait(() => colOf(e)), g = await wait(() => colOf(e) !== a && colOf(e)); chk('blinkt', !!g && !!await wait(() => colOf(e) !== g)); go(e, 0, -4); chk('merkt Ort', await wait(() => titled('Leuchtturm') && R().cp)); },
  t_angel: async (a, chk) => { const rnd = Math.random; Math.random = () => 0; go(a); chk('angelt', await wait(() => said('angle'))); chk('Schuh', await wait(() => said('Schuh')) && !bag('Fisch')); Math.random = rnd; weg(); await sl(3000); Math.random = () => .9; go(a); chk('Fisch', await wait(() => bag('Fisch') === 1 && R().score === 2)); Math.random = rnd; },
  t_fracht: async (k, chk) => { chk('nehmen', await hole(k)); go(E('t_kapitaen'), 0, -2.3); chk('abgeliefert', await wait(() => !P().halt && R().gold === 20)); },
  t_kapitaen: async (k, chk) => { go(k, 0, -2.3); chk('bittet', await wait(() => said('Frachtkiste')) && R().gold === 0); weg(); await sl(1800); chk('nehmen', await hole(E('t_fracht'))); go(k, 0, -2.3); chk('Lohn', await wait(() => said('danke') && R().gold === 20 && R().score === 10 && !P().halt)); },
  t_pschluessel: async (s, chk) => { go(s); chk('im Gepäck', await wait(() => bag('Truhenschlüssel') === 1 && s.dead)); },
  t_truhe: async (t, chk) => { go(t, 0, -2.2); chk('verschlossen', await wait(() => said('Verschlossen')) && R().gold === 0); weg(); await sl(1800); go(E('t_pschluessel')); await wait(() => bag('Truhenschlüssel')); go(t, 0, -2.2); chk('Goldregen', await wait(() => R().gold === 100 && !bag('Truhenschlüssel') && L.fx.includes('konfetti'), 9000)); },
  t_saebelpirat: async (p, chk) => { chk('holt Säbel', await wait(() => p.halt, 9000)); chk('noch kein Schlüssel', !bag('Truhenschlüssel')); R().hurt(p, 9, P()); chk('Schlüssel erbeutet', await wait(() => bag('Truhenschlüssel') === 1 && R().score === 10 && titled('erbeutet'))); },
  t_kanone: async (k, chk) => { const b = E('t_kugel'), z = E('wziel'); await sl(500); chk('Kugel wartet unsichtbar', !b.vis && !!z); chk('antippen', await tap(k)); chk('Schuss', await wait(() => L.snd.includes('boom') && b.vis)); chk('Kugel fliegt', await wait(() => b.pos.z > 9)); chk('kracht ins Ziel', await wait(() => z.dead || z.dying) && await wait(() => R().score === 5)); chk('Kugel zurück', await wait(() => !b.vis && b.pos.z < 2)); },
  t_kugel: async (b, chk) => { await sl(500); chk('unsichtbar', !b.vis); R().message('kanone'); chk('fliegt und kracht', await wait(() => b.vis && b.pos.z > 8) && await wait(() => L.fx.includes('boom') && !b.vis)); },
  t_papagei: async (v, chk) => { await sl(400); chk('erst still', !said('Krah')); go(v, 0, -3); chk('hüpft', await wait(() => v.pos.y > 1.2)); chk('zwei Tipps', await wait(() => said('Schlüssel') && said('Gold'))); },
  t_flagge: async (f, chk) => { const s = R().score; go(f); chk('gehisst', await wait(() => f.pos.y > 2.9)); chk('Insel gehört dir', await wait(() => titled('Insel') && R().score === s + 20 && R().cp)); },
  t_ampel: async (a, chk) => { chk('rot', await wait(() => R().vars.Ampel === 0)); const c = colOf(a); chk('grün', await wait(() => R().vars.Ampel === 1 && colOf(a) !== c)); chk('wieder rot', await wait(() => R().vars.Ampel === 0 && colOf(a) === c)); },
  t_auto: async (a, chk) => { chk('wartet bei Rot', await wait(() => Math.abs(a.pos.z - 5) < .1) && R().vars.Ampel === 0); await sl(300); chk('steht', Math.abs(a.pos.z - 5) < .1); chk('fährt bei Grün', await wait(() => a.pos.z > 8 && R().vars.Ampel === 1)); },
  t_bus: async (b, chk) => { go(b, 0, 0, b.half.y * 2); chk('ruft', await wait(() => document.querySelector('.say')?.textContent.includes('einsteigen'))); chk('fährt, mit dir', await wait(() => b.pos.z > 8.5 && P().pos.z > 5, 9000)); chk('Endstation und zurück', await wait(() => said('Endstation')) && await wait(() => b.pos.z < .5, 9000)); },
  t_polizei: async (c, chk) => { const p0 = c.pos.clone(); await sl(500); chk('parkt', c.pos.distanceTo(p0) < .1); go(c, 0, 7); chk('Halt', await wait(() => titled('Polizei'))); chk('saust nach', await wait(() => c.pos.z > 2)); chk('Knöllchen', await wait(() => said('Knöllchen'))); },
  t_paket: async (k, chk) => { chk('nehmen', await hole(k)); go(E('t_empfang'), 0, -2.6); chk('abgeliefert', await wait(() => !P().halt && R().gold === 15)); },
  t_empfang: async (h, chk) => { go(h, 0, -2.8); chk('wartet', await wait(() => said('Paket')) && R().gold === 0); weg(); await sl(1800); chk('nehmen', await hole(E('t_paket'))); go(h, 0, -2.8); chk('Trinkgeld', await wait(() => titled('zugestellt') && R().gold === 15 && R().score === 10)); },
  t_eiswagen: async (e, chk) => { chk('klingelt', await wait(() => L.snd.includes('gong') && said('Eis!'))); const l = R().lives; go(e, 0, -2.5); chk('Herz', await wait(() => R().lives === l + 1 && said('Lecker'))); },
  t_band: async (b, chk) => { const n = E('t_notaus'); chk('läuft', await wait(() => b.zone && b.zone.s === 3)); go(b, 0, -1.5, b.half.y * 2); let z = P().pos.z; chk('trägt dich', await wait(() => P().pos.z > z + 1)); weg(); chk('Not-Aus antippen', await tap(n)); chk('steht', await wait(() => b.zone.s === 0)); go(b, 0, -1.5, b.half.y * 2); await sl(600); z = P().pos.z; await sl(700); chk('trägt nicht', Math.abs(P().pos.z - z) < .3); chk('wieder an', await tap(n) && await wait(() => b.zone.s === 3)); },
  t_notaus: async (n, chk) => { await sl(400); const g = colOf(n); chk('antippen', await tap(n)); chk('rot, Band aus', await wait(() => colOf(n) !== g && R().vars.Band === 0 && E('t_band').zone.s === 0)); chk('wieder an', await tap(n) && await wait(() => colOf(n) === g && E('t_band').zone.s === 3)); },
  t_presse: async (e, chk) => { chk('hebt sich', await wait(() => e.pos.y > 2.3)); chk('kracht runter', await wait(() => e.pos.y < .2 && L.snd.includes('boom'))); await wait(() => e.pos.y > 2.3); const l = R().lives; go(e, 0, 0, -e.pos.y); chk('trifft dich', await wait(() => R().lives < l)); },
  t_kran: async (k, chk) => { const y = k.yaw; go(k, 0, 0, k.half.y * 2); chk('hebt dich', await wait(() => k.pos.y > 3.9 && P().pos.y > 4.5)); chk('schwenkt', await wait(() => Math.abs(k.yaw - y) > 1.4)); chk('setzt ab', await wait(() => k.pos.y < .2, 9000)); },
  t_roboter: async (r, chk) => { const p0 = r.pos.clone(); chk('läuft Runde', await wait(() => r.pos.distanceTo(p0) > 1.5) && await wait(() => Math.abs(r.yaw) > 1.4)); go(r, 0, -1.8); chk('piept', await wait(() => said('Piep'))); await sl(300); const q = r.pos.clone(); await sl(500); chk('bleibt stehen', r.pos.distanceTo(q) < .1); },
  t_zahnrad: async (z, chk) => { chk('nehmen', await hole(z)); go(E('t_maschine'), 0, -2.5); chk('eingebaut', await wait(() => !P().halt && R().score === 20)); },
  t_maschine: async (m, chk) => { await sl(300); const grau = colOf(m); go(m, 0, -2.8); chk('es fehlt', await wait(() => said('Zahnrad')) && R().score === 0); weg(); await sl(1800); chk('nehmen', await hole(E('t_zahnrad'))); go(m, 0, -2.8); chk('läuft', await wait(() => titled('Maschine läuft') && R().score === 20 && colOf(m) !== grau)); const n = L.fx.filter(x => x === 'smoke').length; chk('rattert', await wait(() => m.size > 1.04) && await wait(() => L.fx.filter(x => x === 'smoke').length > n + 2)); },
  t_zug: async (z, chk) => { go(z, 0, 0, z.half.y * 2); chk('Ansage', await wait(() => document.querySelector('.say')?.textContent.includes('einsteigen') && z.pos.z < .1) && await wait(() => L.snd.includes('gong'))); chk('fährt, mit dir', await wait(() => z.pos.z > 11.5 && P().pos.z > 8, 9000)); chk('hält und zurück', await wait(() => said('Endstation')) && await wait(() => z.pos.z < .5, 9000)); },
  t_schranke: async (s, chk) => { await sl(400); chk('zu', Math.abs(s.rz) < .05); go(s, 0, -3); chk('geht auf', await wait(() => Math.abs(s.rz) > 1.3 && titled('Schranke'))); await sl(800); chk('bleibt offen', Math.abs(s.rz) > 1.3); weg(); chk('senkt sich', await wait(() => Math.abs(s.rz) < .05)); },
  t_ansage: async (a, chk) => { await sl(400); chk('erst still', !L.title.length); go(a, 0, -3); chk('Gong und Titel', await wait(() => titled('Gleis 1') && L.snd.includes('gong'))); chk('Durchsage', await wait(() => said('fährt gleich') && said('zurücktreten'), 9000)); },
  t_karte_zug: async (k, chk) => { go(k); chk('im Gepäck', await wait(() => bag('Fahrkarte') === 1 && k.dead)); },
  t_schaffner: async (s, chk) => { go(s, 0, -2.3); chk('will Karte', await wait(() => said('Fahrkarte, bitte')) && R().score === 0); weg(); await sl(1800); go(E('t_karte_zug')); await wait(() => bag('Fahrkarte')); go(s, 0, -2.3); chk('gute Fahrt', await wait(() => said('Gute Fahrt') && R().score === 15 && !bag('Fahrkarte'))); },
  t_signal: async (s, chk) => { const z = E('t_gueterzug'); await sl(500); const rot = colOf(s); chk('antippen', await tap(s)); chk('grün', await wait(() => R().vars.Signal === 1 && colOf(s) !== rot)); chk('Zug fährt', await wait(() => z.pos.z > 8)); chk('wieder rot', await tap(s) && await wait(() => R().vars.Signal === 0 && colOf(s) === rot)); },
  t_gueterzug: async (z, chk) => { await sl(1200); chk('wartet', Math.abs(z.pos.z) < .1); chk('Signal antippen', await tap(E('t_signal'))); chk('fährt', await wait(() => z.pos.z > 9.5)); },
  t_rakete: async (r, chk) => { await sl(500); chk('steht', r.pos.y < .1); chk('antippen', await tap(r)); chk('Countdown', await wait(() => titled('3') && titled('1'))); chk('startet', await wait(() => r.pos.y > 22, 9000) && L.snd.includes('boom')); chk('landet', await wait(() => r.pos.y < .2, 9000)); },
  t_ufo: async (u, chk) => { const l = R().lives; go(u, 0, -7, -2.5); chk('Laser trifft', await wait(() => R().lives < l && L.snd.includes('shoot'), 9000)); weg(); R().hurt(u, 1, P()); R().hurt(u, 1, P()); chk('hält 2 aus', !u.dying && !u.dead); R().hurt(u, 1, P()); chk('abgeschossen', await wait(() => R().score === 20)); },
  t_beam: async (b, chk) => { go(b); chk('beamt hoch', await wait(() => titled('Beam') && P().pos.y > 3)); },
  t_meteor: async (m, chk) => { chk('erscheint hoch oben', await wait(() => m.vis && m.pos.y > 10)); chk('schlägt ein', await wait(() => m.pos.y < .5 && L.fx.includes('boom'))); chk('weg', await wait(() => !m.vis)); const l = R().lives; go(m, .8, 0); chk('trifft dich', await wait(() => R().lives < l, 9000)); },
  t_luft: async (a, chk) => { chk('Anzeige', await wait(() => document.querySelector('.rt-l').innerText.includes('Luft'))); const v = R().vars.Luft; chk('wird weniger', await wait(() => R().vars.Luft <= v - 2)); const w = R().vars.Luft; go(E('t_flasche')); chk('Flasche +20', await wait(() => R().vars.Luft >= w + 18)); const l = R().lives; R().vars.Luft = 1; chk('leer kostet Herz', await wait(() => R().lives === l - 1 && titled('Keine Luft') && R().vars.Luft >= 8)); },
  t_flasche: async (f, chk) => { await wait(() => R().vars.Luft > 0); const v = R().vars.Luft; go(f); chk('+20', await wait(() => R().vars.Luft >= v + 17 && f.dead)); },
  t_satellit: async (s, chk) => { await sl(400); for (let i = 1; i <= 2; i++) chk('antippen ' + i, await tap(s, i > 1) && await wait(() => R().vars.Schrauben === i)); await sl(300); chk('noch kaputt', R().score === 0); chk('antippen 3', await tap(s, 1)); chk('funkt', await wait(() => R().score === 30 && titled('funkt') && s.spin > 0)); },
  t_geist: async (g, chk) => { chk('erst weg', !g.vis); chk('taucht auf', await wait(() => g.vis && said('Huuu'))); chk('verschwindet', await wait(() => !g.vis)); chk('kommt wieder', await wait(() => g.vis)); },
  t_knarrtuer: async (d, chk) => { await sl(400); chk('zu', Math.abs(d.yaw) < .05); go(d, 0, -3); chk('knarrt auf', await wait(() => d.yaw > 1.6 && said('Knaaarz') && L.snd.includes('door'))); await sl(500); chk('bleibt offen', d.yaw > 1.6); weg(); chk('fällt zu', await wait(() => Math.abs(d.yaw) < .05 && L.snd.includes('boom'))); },
  t_kuerbis: async (k, chk) => { await sl(400); chk('ruhig', k.size === 1 && k.pos.y < .1); go(k, 0, -2.5); chk('Buh', await wait(() => k.pos.y > .5 && k.size > 1.5) && await wait(() => titled('BUH'))); chk('wieder normal', await wait(() => k.size < 1.02 && k.pos.y < .1)); },
  t_fledermaus: async (f, chk) => { const p0 = f.pos.clone(); chk('kreist', await wait(() => f.pos.distanceTo(p0) > 2) && await wait(() => f.pos.distanceTo(p0) < 1, 9000)); const l = R().lives; go(f); const q = P().pos.clone(); chk('schubst', await wait(() => titled('Flatter') && Math.hypot(P().pos.x - q.x, P().pos.z - q.z) > 1) && R().lives === l); },
  t_sarg: async (s, chk) => { await sl(400); chk('ruhig', s.rz === 0); go(s, 0, -2.5); chk('wackelt', await wait(() => Math.abs(s.rz) > .08)); chk('Katze + Bonbon', await wait(() => said('Miau') && bag('Bonbon') === 1)); },
  t_bonbon: async (b, chk) => { go(b, 0, -2.2); chk('Süßes', await answer(1) === true && await wait(() => bag('Bonbon') === 1 && R().score === 5)); weg(); await sl(6000); go(b, 0, -2.2); chk('Saures: Streich', await answer(2) === true && await wait(() => titled('Reingelegt') && P().pos.y > 1.5) && bag('Bonbon') === 1); },
  t_lampe: async (l, chk) => { await sl(400); const aus = colOf(l); chk('antippen', await tap(l)); chk('an', await wait(() => colOf(l) !== aus)); await sl(300); chk('bleibt an', colOf(l) !== aus); chk('wieder aus', await tap(l) && await wait(() => colOf(l) === aus)); },
  t_radio: async (r, chk) => { await sl(400); chk('still', !L.mus.length); chk('antippen', await tap(r)); chk('Musik an', await wait(() => L.mus.at(-1) === 'heiter' && r.size > 1.05)); chk('aus', await tap(r) && await wait(() => L.mus.at(-1) === '')); },
  t_schublade: async (s, chk) => { await sl(500); chk('zu', Math.abs(s.pos.z) < .05); chk('antippen', await tap(s)); chk('auf, Münze', await wait(() => s.pos.z > .55 && R().gold === 5 && said('Münze'))); chk('wieder zu', await wait(() => s.pos.z < .05)); await tap(s); await sl(900); chk('nur einmal', R().gold === 5 && s.pos.z < .05); },
  t_spielzeug: async (s, chk) => { chk('nehmen', await hole(s)); go(E('t_kiste'), 0, -2.3); chk('aufgeräumt', await wait(() => !P().halt && R().score === 10)); },
  t_kiste: async (k, chk) => { go(k, 0, -2.3); chk('bittet', await wait(() => said('Spielzeug')) && R().score === 0); weg(); await sl(1800); chk('nehmen', await hole(E('t_spielzeug'))); go(k, 0, -2.3); chk('10 Punkte', await wait(() => titled('aufgeräumt') && R().score === 10 && !P().halt)); },
  t_wecker: async (w, chk) => { await sl(600); chk('erst still', !L.snd.includes('gong')); chk('klingelt', await wait(() => L.snd.includes('gong') && Math.abs(w.rz) > .1, 9000)); chk('antippen', await tap(w)); chk('Guten Morgen', await wait(() => said('Morgen'))); await sl(1200); const n = L.snd.filter(x => x === 'gong').length; await sl(1500); chk('bleibt still', L.snd.filter(x => x === 'gong').length === n); },
  t_klingel: async (d, chk) => { await sl(400); chk('antippen', await tap(d)); chk('ding dong', await wait(() => L.snd.includes('gong') && said('Wer ist da'))); chk('geht auf', await wait(() => d.yaw > 1.6)); chk('wieder zu', await wait(() => Math.abs(d.yaw) < .05, 9000)); chk('noch einmal', await tap(d) && await wait(() => d.yaw > 1.6)); },
  t_gericht: async (g, chk) => { chk('nehmen', await hole(g)); go(E('t_gast'), 0, -2.3); chk('serviert', await wait(() => !P().halt && R().gold > 5)); },
  t_gast: async (g, chk) => { chk('Geduld sinkt', await wait(() => R().vars.Geduld <= 18 && document.querySelector('.rt-l').innerText.includes('Geduld'))); go(g, 0, -2.3); chk('hat Hunger', await wait(() => said('Hunger')) && R().gold === 0); weg(); await sl(1800); chk('nehmen', await hole(E('t_gericht'))); const v = R().vars.Geduld; go(g, 0, -2.3); chk('Gold je Geduld', await wait(() => said('lecker') && R().gold >= 5 + v - 2 && R().gold <= 5 + v)); },
  t_kuchen: async (k, chk) => { const l = R().lives; go(k); chk('1. Bissen', await wait(() => R().lives === l + 1 && k.size < .6)); await sl(900); chk('nur einer', R().lives === l + 1 && !k.dead); weg(); await sl(900); go(k); chk('2. Bissen', await wait(() => R().lives === l + 2 && k.dead)); },
  t_topf: async (t, chk) => { chk('dampft', await wait(() => L.fx.includes('smoke') && t.size > 1.04)); go(t, 0, -2.4); chk('blubbert', await wait(() => said('Blubb'))); const l = R().lives; go(t); chk('heiß', await wait(() => R().lives === l - 1 && said('Autsch'))); },
  t_herd: async (h, chk) => { await sl(400); const c = colOf(h); chk('kalt', !bag('Burger')); chk('antippen', await tap(h)); chk('brutzelt', await wait(() => said('Brutzel') && colOf(h) !== c)); chk('Burger', await wait(() => bag('Burger') === 1 && titled('fertig') && colOf(h) === c, 9000)); chk('noch einer', await tap(h) && await wait(() => bag('Burger') === 2, 9000)); },
  t_obst: async (o, chk) => { chk('hüpft', await wait(() => o.pos.y > .8)); chk('landet', await wait(() => o.pos.y < .2)); const s = R().score; go(o); chk('gefangen', await wait(() => R().score === s + 5 && o.dead)); },
  t_torte: async (t, chk) => { chk('nehmen', await hole(t)); chk('Schlacht', await wait(() => titled('Tortenschlacht'))); await sl(700); const s = R().score; R().wf.benutze(P()); chk('Platsch', await wait(() => L.snd.includes('splash') && L.fx.includes('konfetti') && R().score === s + 1)); chk('geworfen', await wait(() => !P().halt)); },
  t_startampel: async (a, chk) => { await sl(400); chk('keine Uhr', !R().sp.watch); go(a); chk('3 2 1', await wait(() => titled('3') && titled('2') && titled('1'))); chk('LOS + Uhr', await wait(() => titled('LOS') && R().sp.watch && R().sp.watch.run)); },
  t_punktetor: async (t, chk) => { await sl(800); go(t); await sl(700); chk('Figur zählt nicht', R().score === 0); weg(); const b = E('ball'); b.body.setTranslation({ x: t.pos.x, y: .6, z: t.pos.z + 3 }, true); b.body.setLinvel({ x: 0, y: 0, z: -7 }, true); chk('Tor', await wait(() => R().score >= 1 && titled('TOOOR') && L.fx.includes('konfetti'))); },
  t_zielwand: async (z, chk) => { chk('wandert', await wait(() => z.pos.x < -2) && await wait(() => z.pos.x > -.5, 9000)); const s = R().score; R().hurt(z, 1, P()); chk('10 Punkte', await wait(() => R().score === s + 10)); R().hurt(z, 1, P()); chk('bleibt stehen', await wait(() => R().score === s + 20 && !z.dead && !z.dying)); },
  t_wuerfel: async (w, chk) => { await sl(400); let hoch = 0; const uhr = setInterval(() => { hoch = Math.max(hoch, w.pos.y); }, 20); chk('antippen', await tap(w)); chk('Zahl', await wait(() => R().vars.Wurf >= 1 && R().vars.Wurf <= 6 && titled('Du würfelst eine ' + R().vars.Wurf))); clearInterval(uhr); chk('hüpft', hoch > .5); },
  t_kobold: async (k, chk) => { chk('versteckt', !k.vis); await wait(() => k.vis); go(k, 2.8, -4); R().camSnap = true; await wait(() => !k.vis); await wait(() => k.vis, 9000); chk('antippen', await tap(k, 1)); chk('Punkt und weg', await wait(() => R().score === 1 && !k.vis)); },
  t_farbfeld: async (f, chk) => { const [a, b] = R().ents.filter(e => e.name === 't_farbfeld'); await sl(400); const c = colOf(a); go(a, 0, 0, a.half.y * 2); chk('1 grün', await wait(() => colOf(a) !== c && R().vars.Felder === 1) && colOf(b) === c); await sl(400); chk('Zähler', document.querySelector('.rt-l').innerText.replace(/\s+/g, ' ').includes('1/2')); chk('noch kein Jubel', !L.fx.includes('konfetti')); go(b, 0, 0, b.half.y * 2); chk('alle', await wait(() => R().vars.Felder === 2 && titled('Alle Felder') && L.fx.includes('konfetti'))); },
  t_runde: async (r, chk) => { chk('Zeit läuft', await wait(() => R().vars.Zeit <= 28 && document.querySelector('.rt-l').innerText.includes('Zeit'))); R().score = 7; R().vars.Zeit = 2; chk('Ende', await wait(() => titled('Zeit um! Punkte: 7'), 9000)); chk('gewonnen', await wait(() => R().state === 'end' && R().won)); }
};

/* ---------- Welt je Thema ---------- */
const baue = (p, list) => p.evaluate(async list => {
  const S = WB.S, W = S.W; W.objs.length = 0; const setze = async (m, name, x, y, z, beh) => { const it = WB.Cat.by[m]; if (!it) throw new Error('Modell fehlt: ' + m); const o = S.ed.add(it, x, y, z, 0); o.name = name; S.ed.select([o.id]); WB.test.giveBeh(beh); return o; };
  await setze('figuren/knight', 'Held', -15, 0, -15, 'jump'); for (const [m, name, x, y, z] of list) await setze(m, name, x, y, z, name); S.ed.select([]); return JSON.parse(JSON.stringify({ ...W, terrain: null, thumb: '' }));
}, list);
const spiele = async p => { await p.evaluate(() => [...document.querySelectorAll('button')].find(b => b.classList.contains('playb') && b.offsetParent).click()); await p.waitForFunction(() => WB.S.rt && WB.S.rt.state === 'play', { timeout: 30000 }); await p.evaluate(() => { hook(); R().speed = 2; R().lives = R().maxLives = 20; R().hud(); }); };
const zurueck = async p => { await p.evaluate(async () => { await WB.S.rt.opt.onExit(); }); await p.waitForFunction(() => WB.S.scr === 'edit' && !WB.S.rt); };

async function thema(br, url, th) {
  const p = await page(br, 'pc', url), L = TH_BEH.filter(b => b.th.includes(th)), res = [], fail = [];
  const ok = (n, v) => { res.push(v === true); if (v !== true) fail.push(n + (typeof v === 'string' ? ': ' + v : '')); };
  try {
    await p.exposeFunction('nodeTap', (x, y) => p.mouse.click(x, y)); await p.exposeFunction('nodeKey', async k => { await p.keyboard.down(k); await sleep(90); await p.keyboard.up(k); });
    await open(p, 'leer'); await helpOff(p); await sleep(300); await p.evaluate(H);
    /* 1. alle zusammen: passende Fehlerhinweise, Konsole */
    const slot = i => [-12 + (i % 3) * 12, -6 + Math.floor(i / 3) * 10], alle = L.map((b, i) => [M[b.id][0], b.id, slot(i)[0], M[b.id][1] || 0, slot(i)[1]]);
    for (const b of L) for (const [id, , y, , m] of M[b.id][2] || []) if (!alle.some(a => a[1] === id)) alle.push([m || M[id][0], id, 17, y, -16 + alle.length % 5 * 7]);
    const W = await baue(p, alle), hin = pruef(W, [], new Set()); ok('pruef', hin.length === 0 || JSON.stringify(hin.map(h => h.t)));
    await spiele(p); await sleep(2500); await shot(p, 'themen-' + th); ok('alle zusammen laufen', await p.evaluate(() => R().state !== 'pause' || !!R().ask)); await zurueck(p);
    /* 2. einzeln */
    for (const b of L) {
      try {
        const [m, y = 0, partner = []] = M[b.id], list = [[m, b.id, 0, y, 0], ...partner.map(([id, x, py, z, pm]) => [pm || M[id][0], id, x, py, z])];
        await baue(p, list); await spiele(p);
        const r = await Promise.race([p.evaluate(async (src, id) => { const bad = []; const chk = (n, v) => { if (!v) bad.push(n); }; try { await (0, eval)('(' + src + ')')(E(id), chk); } catch (e) { bad.push(String(e && e.message || e)); } return bad; }, T[b.id].toString(), b.id), sleep(60000).then(() => ['Zeit abgelaufen'])]);
        ok(b.id, r.length === 0 || r.join(', ')); if (r.length) await shot(p, 'themen-fehler-' + b.id); await zurueck(p);
      } catch (e) { ok(b.id, String(e.message || e).slice(0, 200)); await p.evaluate(async () => { if (WB.S.rt) await WB.S.rt.opt.onExit(); }); }
    }
  } catch (e) { ok('Ablauf', String(e.message || e).slice(0, 300)); }
  if (p.errs.length) ok('Konsole', [...new Set(p.errs)].slice(0, 4).join(' | '));
  console.log((fail.length ? 'FEHLER' : 'OK    ') + ' ' + th + ' ' + res.filter(Boolean).length + '/' + res.length, fail.join('\n   ')); await p.close(); return fail.length;
}

/* ---------- Dialog „Fertiges Verhalten“ ---------- */
/* allgemeine Verhalten, die am Ende von „Passend“ stehen dürfen (Feld pt) */
const WEITER = new Set(['ship', 'shipg', 'space', 'spaceg', 'einauto', 'einschiff', 'einkanone', 'einraum', 'einreit', 'tier', 'tierb', 'tierd', 'eintier']);
async function dialog(br, url) {
  const fail = [], themen = [...new Set(TH_BEH.flatMap(b => b.th))];
  for (const size of ['klein', 'handyh', 'pc']) {
    const p = await page(br, size, url);
    try {
      await open(p, 'leer'); await helpOff(p); await sleep(300);
      for (const th of themen) {
        /* Thema kommt vom ausgewählten Objekt */
        const want = await p.evaluate(th => Object.values(WB.BEHX).filter(b => b.th && b.th.includes(th)).map(b => b.id), th); /* auch Verhalten aus anderen Dateien, z. B. boden-verhalten.js */
        const r = await p.evaluate(async th => { const S = WB.S; S.W.objs.length = 0; const it = WB.Cat.items.find(i => i.th === th && i.p !== 'proc'); const o = S.ed.add(it, 0, 0, 0, 0); S.ed.select([o.id]); const sl = ms => new Promise(r => setTimeout(r, ms)); await sl(150);
          let k = [...document.querySelectorAll('[data-a=beh]')].find(b => b.offsetParent); if (!k) { const t = [...document.querySelectorAll('[data-a=sett], [data-a=tab][data-k=obj], [data-a=pane][data-k=obj]')].find(b => b.offsetParent); if (t) t.click(); await sl(300); k = [...document.querySelectorAll('[data-a=beh]')].find(b => b.offsetParent) || document.querySelector('[data-a=beh]'); }
          if (!k) return { fehlt: 'Knopf' }; k.click(); await sl(450); const d = [...document.querySelectorAll('.dlg')].at(-1); const tab = d.querySelector('[role=tab][aria-selected=true]'), karten = [...d.querySelectorAll('.behs button')];
          const eng = []; for (const c of karten) for (const x of [c, c.querySelector('b'), c.querySelector('small')]) if (x.scrollWidth > x.clientWidth + 1 && x.clientWidth || x.scrollHeight > x.clientHeight + 1 && x.clientHeight) eng.push(c.dataset.d + ' ' + x.tagName); const box = d.querySelector('.behs').getBoundingClientRect(); for (const c of karten) { const r = c.getBoundingClientRect(); if (r.left < box.left - 1 || r.right > box.right + 1 || r.right > innerWidth + 1) eng.push(c.dataset.d + ' ragt heraus'); }
          return { tab: tab && tab.dataset.k, ids: karten.map(c => c.dataset.d), eng }; }, th);
        if (r.fehlt || r.tab !== 'th' || JSON.stringify(r.ids.filter(i => !WEITER.has(i))) !== JSON.stringify(want) || r.ids.slice(0, want.length).some(i => WEITER.has(i)) || r.eng.length) fail.push(`${size} ${th}: ${JSON.stringify(r)}`);
        await shot(p, `themen-dialog-${size}-${th}`); await p.evaluate(() => document.querySelectorAll('.dlg .close, .dlg [data-d=x]').forEach(x => x.click())); await sleep(300);
      }
    } catch (e) { fail.push(size + ' ' + String(e.message || e).slice(0, 300)); }
    if (p.errs.length) fail.push(size + ' Konsole ' + [...new Set(p.errs)].slice(0, 4).join(' | ')); await p.close();
  }
  console.log((fail.length ? 'FEHLER' : 'OK    ') + ' dialog', fail.join('\n   ')); return fail.length;
}

const teile = (process.argv[2] ? process.argv.slice(2).join(',').split(',') : ['statisch', 'natur', 'mittelalter', 'abenteuer', 'wasser', 'piraten', 'stadt', 'fabrik', 'eisenbahn', 'weltraum', 'grusel', 'zuhause', 'essen', 'spiel', 'dialog']);
for (const t of teile) if (!['natur', 'mittelalter', 'abenteuer', 'wasser', 'piraten', 'stadt', 'fabrik', 'eisenbahn', 'weltraum', 'grusel', 'zuhause', 'essen', 'spiel', 'statisch', 'dialog'].includes(t)) { console.error('Unbekannter Teil: ' + t); process.exit(1); }
let bad = 0; if (teile.includes('statisch')) bad += statisch();
const rest = teile.filter(t => t !== 'statisch');
if (rest.length) { const srv = await serve(), br = await launch(); for (const t of rest) bad += await (t === 'dialog' ? dialog(br, srv.url) : thema(br, srv.url, t)) ? 1 : 0; await br.close(); srv.close(); }
process.exit(bad ? 1 : 0);
