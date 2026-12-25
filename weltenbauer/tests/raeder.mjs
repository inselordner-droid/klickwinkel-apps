/* Alle Fahrzeuge als „Rennauto“: fahren vorwärts, Räder rollen passend zum Weg und haben sichtbare Speichen */
import { serve, launch, page, open, helpOff } from './lib.mjs';
const srv = await serve(), br = await launch(), p = await page(br, 'pc', srv.url); await open(p, 'leer'); await helpOff(p); let fehler = 0; const ok = (n, v) => { if (v !== true) fehler++; console.log((v === true ? 'OK     ' : 'FEHLER ') + n, v === true ? '' : JSON.stringify(v)); };
const r = await p.evaluate(async () => {
  const sl = ms => new Promise(r => setTimeout(r, ms)), W = WB.S.W, aus = [];
  for (const { id: m } of WB.Cat.items.filter(i => i.k === 'fahrzeuge')) {
    W.objs.length = 0; W.objs.push({ id: 'a', name: 'a', m, p: [0, 0, -15], r: [0, 0, 0], s: [1, 1, 1], bl: WB.addStacks(null, WB.BEHX.car.mk()) }); document.querySelector('[data-a=test]').click(); for (let i = 0; i < 400 && !(WB.S.rt && WB.S.rt.state === 'play'); i++) await sl(8); await sl(30);
    const R = WB.S.rt, e = R.player; R.input.joy.y = 1; for (let i = 0; i < 40; i++) { R.substep(1 / 60); R.leb.tick(1 / 60); } const z = e.pos.z, q = [...R.leb.items.values()].find(q => q.rad.length), w = q ? q.rad.map(r => r.x.rotation.x) : []; for (let i = 0; i < 40; i++) { R.substep(1 / 60); R.leb.tick(1 / 60); }
    const d = e.pos.z - z; aus.push({ m, d, rad: q ? q.rad.map((r, i) => (r.x.rotation.x - w[i]) * r.r / d) : [], schmuck: q ? q.rad.every(r => !!r.x.getObjectByName('profil') || /^(proc|dorf)\//.test(m)) : null }); await R.opt.onExit();
  } return aus;
});
ok(r.length + ' Fahrzeuge fahren vorwärts', r.every(x => x.d > 4) || r.filter(x => !(x.d > 4)));
const mit = r.filter(x => x.rad.length); ok(mit.length + ' davon mit Rädern, sie rollen passend zum Weg', mit.every(x => x.rad.every(v => Math.abs(v - 1) < .08)) || mit.filter(x => !x.rad.every(v => Math.abs(v - 1) < .08)));
ok('Räder haben Speichen und Profil', mit.every(x => x.schmuck) || mit.filter(x => !x.schmuck).map(x => x.m));
for (const [m, n] of [['weltall/rover', 4], ['dorf/cart', 2], ['dorf/cart-high', 2], ['stadt/car_hatchback', 4], ['stadt/car_sedan', 4], ['stadt/car_stationwagon', 4], ['stadt/car_taxi', 4], ['rennen/vehicle-truck-purple', 4], ['rennen/vehicle-motorcycle', 2], ['rennbahn/racecarred', 4]]) { const x = r.find(x => x.m === m); ok(m + ' hat ' + n + ' rollende Räder', x && x.rad.length === n || (x || m)); }
ok('keine Fehler in der Konsole', !p.errs.length || p.errs.slice(0, 5)); console.log(fehler ? fehler + ' Fehler' : 'Alles in Ordnung'); await br.close(); srv.close(); process.exit(fehler ? 1 : 0);
