/* Waffenarten und Griffe: welche Art eine Waffe hat, wo man ein Modell anfasst und wohin es zeigt. Nur Tabellen und Rechnen, kein Spielzustand. */
import * as THREE from 'three';
const V3 = THREE.Vector3;
/* t: s = schießt, n = Nahkampf, w = wirft · d Schaden · r Angriffe pro Sekunde · w Reichweite (m) · v Tempo · g Schwerkraft des Geschosses
   auto = feuert, solange man drückt · f Form des Geschosses · c Farbe · b Bogen des Schlags in Grad · st Stoß · kn = Bild der Bewegung */
export const ARTEN = {
  pistole: { n: 'Pistole / Blaster', t: 's', d: 1, r: 3, w: 40, v: 34, f: 'bolzen', c: '#FFD24A', st: 2 },
  schnell: { n: 'Schnellfeuer', t: 's', d: .5, r: 9, w: 34, v: 38, f: 'bolzen', c: '#FF9F4A', auto: 1, streu: .05, s: .7, st: 1 },
  schrot: { n: 'Schrot (viele Kugeln)', t: 's', d: .75, r: 1.1, w: 11, v: 30, f: 'kugel', c: '#FFB13D', s: .45, n0: 7, streu: .13, st: 3 },
  laser: { n: 'Laser (geht durch alles)', t: 's', d: 2, r: 1.3, w: 45, strahl: 1, c: '#5BF0FF', st: 1 },
  rakete: { n: 'Rakete', t: 's', d: 4, r: .7, w: 45, v: 17, f: 'rakete', c: '#F0F2F6', splash: 3, st: 6 },
  granate: { n: 'Granate (Bogen, explodiert)', t: 'w', d: 4, r: .8, w: 18, v: 13, g: 1, f: 'granate', c: '#3E5A3A', splash: 3.2, kn: 'wurf', st: 6 },
  zauber: { n: 'Zauber (findet sein Ziel)', t: 's', d: 1, r: 1.6, w: 28, v: 12, f: 'zauber', c: '#B58CFF', such: 1, slow: 2, st: 1 },
  feuer: { n: 'Feuer (brennt weiter)', t: 's', d: .25, r: 10, w: 5, v: 9, f: 'flamme', c: '#FF8A2B', auto: 1, streu: .2, brand: 3, st: 0 },
  eis: { n: 'Eis (friert ein)', t: 's', d: 1, r: 1.6, w: 26, v: 22, f: 'eis', c: '#9FE6FF', frost: 2.5, st: 0 },
  wasser: { n: 'Wasser (schiebt weg)', t: 's', d: 0, r: 14, w: 13, v: 17, g: .45, f: 'tropfen', c: '#4FB4F5', auto: 1, streu: .05, st: 2.6, nass: 1 },
  bogen: { n: 'Bogen (halten = stärker)', t: 's', d: 3, r: 1.6, w: 45, v: 34, g: .55, f: 'pfeil', c: '#B9804A', zieh: .9, steckt: 1, st: 3 },
  armbrust: { n: 'Armbrust', t: 's', d: 3, r: .9, w: 45, v: 42, g: .25, f: 'pfeil', c: '#6E4630', steckt: 1, st: 4 },
  schwert: { n: 'Schwert (Schwung)', t: 'n', d: 2, r: 2, w: 2.3, b: 78, dur: .34, hit: .45, kn: 'schwung', st: 6 },
  dolch: { n: 'Dolch (schnell)', t: 'n', d: 1, r: 4, w: 1.7, b: 38, dur: .2, hit: .4, kn: 'stich', st: 2 },
  axt: { n: 'Axt (langsam, stark)', t: 'n', d: 4, r: 1, w: 2.2, b: 42, dur: .55, hit: .58, kn: 'hieb', st: 7 },
  hammer: { n: 'Hammer (Druckwelle)', t: 'n', d: 3, r: .8, w: 3.4, b: 180, dur: .65, hit: .6, kn: 'hieb', st: 11, welle: 1 },
  speer: { n: 'Speer (stechen)', t: 'n', d: 2, r: 1.5, w: 3.6, b: 0, breit: .55, dur: .36, hit: .45, kn: 'stich', st: 4 },
  speerwurf: { n: 'Speer (werfen)', t: 'w', d: 3, r: 1.1, w: 26, v: 21, g: .5, kn: 'wurf', steckt: 1, st: 5, echt: 1 },
  stern: { n: 'Wurfstern (kommt zurück)', t: 'w', d: 2, r: 1.6, w: 11, v: 17, kn: 'wurf', zurueck: 1, st: 3 },
  schild: { n: 'Schild (stoßen)', t: 'n', d: 1, r: 1.4, w: 1.7, b: 50, dur: .3, hit: .4, kn: 'stich', st: 10, still: 1 },
  wurf: { n: 'einfach werfen', t: 'w', d: 1, r: 1.5, w: 13, v: 11, kn: 'wurf', still: 1 }
};
export const ARTWAHL = [['automatisch (passt zum Modell)', 'auto'], ...Object.entries(ARTEN).filter(a => a[0] !== 'schild').map(([k, a]) => [a.n, k])];
/* Name des Modells → Art. Reihenfolge zählt. */
const NAMEN = [
  [/crossbow|armbrust|ballist/, 'armbrust'], [/shield|schild\b/, 'schild'], [/weapon-bow|(^|[-_ ])bow([-_ ]|$)|\bbogen\b/, 'bogen'], [/repeater|schnellfeuer|minigun/, 'schnell'], [/grenade|granate|bomb/, 'granate'], [/catapult|katapult/, 'granate'],
  [/flamethrow|flammenwerf/, 'feuer'], [/extinguish|feuerl.scher|wasserpistole|gartenschlauch|water-?gun/, 'wasser'], [/shuriken|wurfstern|bumerang|boomerang/, 'stern'], [/cannon|kanone|turret|raketenwerf|bazooka|geschütz/, 'rakete'],
  [/laser|langer blaster/, 'laser'], [/blaster.*(groß|block|breit)|shotgun|schrot/, 'schrot'], [/blaster.*(schulter|kolben)|rifle|gewehr/, 'schnell'], [/blaster|pistol|gun\b|revolver/, 'pistole'], [/staff|\bwand\b|zauberstab/, 'zauber'],
  [/arrow|\bpfeil$|spear|speer|trident|dreizack|harpun|lanze|javelin/, 'speerwurf'], [/pickaxe|spitzhacke|\baxe|[-_]axe|\baxt|axt\b|beil|shovel|schaufel/, 'axt'], [/hammer|\bmace|keule|\bclub\b|anvil/, 'hammer'], [/dagger|dolch|knife|messer(?!block)|screwdriver|schraubenzieher/, 'dolch'], [/sword|schwert|blade|klinge|s.bel|sabre|katana/, 'schwert']];
const OHNE = /^(figuren|tiere|gebaeude|bauteile|burg|stadt|strasse|natur|plattformen|fahrzeuge|formen|effekte|system)$/;
const KEINE = /quiver|köcher|bündel|bundle|bullet|clip|scope|silencer|smoke$|target|messerblock|knife-block|broken|fork|signage|sign\b/;
/* von Hand: [Spitze, Oben/Schneide, Anteil des Griffs an der Länge] – Achsen x y z, klein = Plus, groß = Minus */
const HAND = [[/^figuren\/arrow$|skeleton_arrow$/, 'Y', 'x', .45], [/^weltall\/weapon_|^blaster2\/blaster/, 'Z', 'y', .27], [/^essen2\/(cooking-knife|utensil)/, 'X', 'z', .22], [/miniwald\/weapon-bow/, 'z', 'y', .55], [/miniwald\/weapon-arrow|turmabwehr\/weapon-ammo-arrow/, 'z', 'y', .4], [/^figuren\/sword_1|skeleton_blade|minikerker\/weapon-sword/, 'y', 'X', .16], [/^figuren\/sword_2/, 'y', 'X', .16], [/^figuren\/dagger|knife$/, 'y', 'X', .2], [/staff$/, 'y', 'X', .42], [/weapon-spear/, 'y', 'X', .4], [/^figuren\/axe_|skeleton_axe|tool-|werkstatt\/(axe|hammer|pickaxe)/, 'y', 'X', .24]];
const AX = { x: [1, 0, 0], X: [-1, 0, 0], y: [0, 1, 0], Y: [0, -1, 0], z: [0, 0, 1], Z: [0, 0, -1] }, ax = k => new V3(...AX[k]);
const KISTE = /crate|kiste|barrel|fass\b|tonne|chest|truhe|box|karton|paket|geschenk/;
const HAENGT = /lantern|laterne|bucket|eimer|koffer|suitcase|\bbag\b|tasche|korb|basket|kettle|kessel/;
/* Längster Wert, den die Waffe in der Hand haben darf, als Anteil der Figurenhöhe */
const KAPPE = { dolch: .36, pistole: .36, schnell: .52, schrot: .46, laser: .55, rakete: .75, granate: .22, armbrust: .55, bogen: .62, zauber: .82, schwert: .76, axt: .62, hammer: .6, speer: .95, speerwurf: .95, stern: .3, schild: .46, feuer: .5, wasser: .45, eis: .5 };

const cache = new Map();
/* { art: autom. Waffenart, form: klinge|gewehr|bogen|schild|ding|haengt|last, F Spitze, T Oben, p Griffpunkt, len Länge, max größte Kante, mu Mündung } in Modell-Metern */
export function griff(tpl, name = '') {
  if (cache.has(tpl)) return cache.get(tpl); const it = tpl.it || {}, id = tpl.id || '', b = tpl.box, s = b.getSize(new V3()), q = (/^(grp|own)\//.test(id) ? name : (id.split('/')[1] || id) + ' ' + (it.n || '')).toLowerCase(), max = Math.max(s.x, s.y, s.z), c = b.getCenter(new V3());
  let art = 'wurf'; if (it.k === 'waffen' || !OHNE.test(it.k || '')) { if (!KEINE.test(q)) for (const [re, a] of NAMEN) if (re.test(q)) { art = a; break; } } if (art === 'wurf' && it.k === 'waffen' && !KEINE.test(q)) art = s.z > s.y ? 'pistole' : 'schwert';
  const H = HAND.find(h => h[0].test(id)), lang = [s.x, s.y, s.z].sort((x, y) => y - x), dick = lang[1] > .42 && lang[2] > .3; let form, F, T, g = .22;
  const rohr = /^(pistole|schnell|schrot|laser|rakete|armbrust|feuer|wasser)$/.test(art);
  if (art === 'schild') form = 'schild'; else if (art === 'bogen') form = 'bogen'; else if (rohr) form = max > 1.45 && lang[1] > .9 ? 'last' : 'gewehr'; else if (/^(schwert|dolch|axt|hammer|zauber|speerwurf|speer)$/.test(art)) form = !H && lang[0] < lang[1] * 1.15 ? 'last' : 'klinge'; else if (HAENGT.test(q) && max < 1.1) form = 'haengt'; else if (max > .3 && KISTE.test(q) || max > .42 && lang[2] > .24 && lang[0] < lang[2] * 2.5 || max > .62 && dick || lang[1] > .62 || max > 1.7) form = 'last'; else form = lang[0] > lang[1] * 1.7 ? 'klinge' : 'ding';
  if (H) { F = ax(H[1]); T = ax(H[2]); g = H[3]; } else if (form === 'gewehr' || form === 'bogen' || form === 'schild' || form === 'last') { F = ax('z'); T = ax('y'); g = form === 'gewehr' ? .28 : .5; }
  else if (form === 'klinge') { const a = s.y === max ? 'y' : s.x === max ? 'x' : 'z'; F = ax(a); T = a === 'y' ? (s.x >= s.z ? ax('X') : ax('z')) : ax('y'); if (a !== 'y' && kopfVorne(tpl, a) < 0) F.negate(); g = art === 'wurf' ? .2 : .22; } else { F = ax('y'); T = ax('z'); g = form === 'haengt' ? .96 : .3; }
  /* Griffpunkt: Mitte, entlang F verschoben */
  const len = Math.abs(F.dot(s)), p = c.clone().addScaledVector(F, (g - .5) * len); if (form === 'klinge') stiel(tpl, F, p, c, len); if (form === 'gewehr') { const h = griffZ(tpl, b, F); if (h != null && !H) p.addScaledVector(F, h - p.dot(F)); p.y = b.min.y + s.y * (H ? .3 : .34); } if (form === 'schild') p.copy(c).addScaledVector(F, -len * .5 - .02);
  const mu = c.clone().addScaledVector(F, len * .5); if (form === 'gewehr') mu.y = b.min.y + s.y * .68;
  const r = { art, form, F, T, p, len, max, mu, s, c, kappe: KAPPE[art] || (form === 'klinge' ? .7 : .34) }; r.q = basis(new THREE.Quaternion(), F, T).invert(); cache.set(tpl, r); return r;
}
/* zeigt das dickere Ende (Kopf) nach Plus oder Minus? */
function kopfVorne(tpl, a) { let hi = 0, lo = 0; const b = tpl.box, m = (b.max[a] + b.min[a]) / 2, d = b.max[a] - b.min[a], o = a === 'x' ? 'z' : 'x', v = new V3(); tpl.root.updateMatrixWorld(true); tpl.root.traverse(x => { if (!x.isMesh) return; const P = x.geometry.attributes.position; for (let i = 0; i < P.count; i += 1 + (P.count >> 11)) { v.fromBufferAttribute(P, i).applyMatrix4(x.matrixWorld); const w = Math.max(Math.abs(v[o] - (b.max[o] + b.min[o]) / 2), Math.abs(v.y - (b.max.y + b.min.y) / 2)); if (v[a] > m + d * .2) hi = Math.max(hi, w); else if (v[a] < m - d * .2) lo = Math.max(lo, w); } }); return hi >= lo ? 1 : -1; }
/* Stiel: seitlich auf die Mitte des unteren Endes rücken, denn eine einseitige Schneide verschiebt die Kastenmitte */
function stiel(tpl, F, p, c, len) { const v = new V3(), sum = new V3(), lo = c.dot(F) - len / 2, hi = Math.max(lo + len * .1, p.dot(F) + len * .06); let n = 0; tpl.root.updateMatrixWorld(true); tpl.root.traverse(x => { if (!x.isMesh) return; const P = x.geometry.attributes.position; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(x.matrixWorld); if (v.dot(F) <= hi) { sum.add(v); n++; } } }); if (!n) return; sum.divideScalar(n); p.copy(sum.addScaledVector(F, p.dot(F) - sum.dot(F))); }
/* Griff eines Blasters: das tiefste Stück in der hinteren Hälfte */
function griffZ(tpl, b, F) { const v = new V3(), hy = b.min.y + (b.max.y - b.min.y) * .3, mz = (b.max.z + b.min.z) / 2; let sum = 0, n = 0; tpl.root.updateMatrixWorld(true); tpl.root.traverse(x => { if (!x.isMesh) return; const P = x.geometry.attributes.position; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(x.matrixWorld); if (v.y < hy && (v.z - mz) * F.z < 0) { sum += v.z; n++; } } }); return n ? sum / n * F.z : null; }
const bx = new V3(), by = new V3(), bz = new V3(), bm = new THREE.Matrix4();
/* Drehung, bei der z auf F und y möglichst auf T zeigt */
export function basis(q, F, T) { bz.copy(F).normalize(); bx.crossVectors(T, bz); if (bx.lengthSq() < 1e-6) { bx.set(1, 0, 0).cross(bz); if (bx.lengthSq() < 1e-6) bx.set(0, 0, 1); } bx.normalize(); by.crossVectors(bz, bx); return q.setFromRotationMatrix(bm.makeBasis(bx, by, bz)); }
