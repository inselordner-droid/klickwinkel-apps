/* Gruppen: mehrere Objekte werden zu einem. Das neue Objekt hat m = 'grp/<id>' und trägt seine Teile in o.teile
   (Ort und Drehung relativ zur Mitte unten). Gruppen dürfen Gruppen enthalten. Neuer Inhalt bekommt immer eine neue id,
   darum darf das zusammengesetzte Modell unter seiner id gemerkt werden. */
import { uid, newObj, clone } from './world.js';
const RAD = Math.PI / 180, r3 = v => Math.round(v * 1000) / 1000 || 0;
export const istGruppe = o => !!(o && typeof o.m === 'string' && o.m.startsWith('grp/') && Array.isArray(o.teile));
export const geht = o => !/^sys\/(weg|zone|wand|licht)$/.test(o.m);
const dreh = (x, z, deg) => { const a = deg * RAD, c = Math.cos(a), s = Math.sin(a); return [x * c + z * s, z * c - x * s]; };
const grad = v => r3(((v + 180) % 360 + 360) % 360 - 180);
/* box: gemeinsamer Rahmen in der Welt { x0,x1,y0,z0,z1 }; yaw: wohin vorne zeigt */
export function gruppiere(L, box, yaw, name) {
  const p = [r3((box.x0 + box.x1) / 2), r3(box.y0), r3((box.z0 + box.z1) / 2)], g = newObj('grp/' + uid('g'), name, ...p); g.r[1] = grad(yaw);
  g.teile = L.map(o => { const t = clone(o), [x, z] = dreh(o.p[0] - p[0], o.p[2] - p[2], -yaw); t.p = [r3(x), r3(o.p[1] - p[1]), r3(z)]; t.r = [o.r[0], grad(o.r[1] - yaw), o.r[2]]; delete t.tpl; return t; });
  return g;
}
/* Teile wieder an ihren Platz in der Welt stellen (Drehreihenfolge YXZ). Gekippte und verzerrte Gruppen: so genau wie möglich. */
export function loese(g, THREE) {
  const G = new THREE.Matrix4().compose(new THREE.Vector3(...g.p), new THREE.Quaternion().setFromEuler(new THREE.Euler(g.r[0] * RAD, g.r[1] * RAD, g.r[2] * RAD, 'YXZ')), new THREE.Vector3(...g.s)), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), M = new THREE.Matrix4(), e = new THREE.Euler();
  return g.teile.map(t => { const o = clone(t); o.id = uid('o'); M.compose(p.set(...t.p), q.setFromEuler(e.set(t.r[0] * RAD, t.r[1] * RAD, t.r[2] * RAD, 'YXZ')), s.set(...t.s)).premultiply(G).decompose(p, q, s); e.setFromQuaternion(q, 'YXZ'); o.p = p.toArray().map(r3); o.r = [e.x, e.y, e.z].map(v => grad(v / RAD)); o.s = s.toArray().map(v => r3(Math.max(.02, Math.abs(v)))); if (g.col && !o.col && o.m !== 'fig/held') o.col = g.col; return o; });
}
/* „Vorne“ um 90° weiterdrehen, ohne dass sich in der Welt etwas bewegt */
export function vorne(g, deg = 90) { g.teile = g.teile.map(t => { const o = clone(t), [x, z] = dreh(t.p[0], t.p[2], -deg); o.p = [r3(x), t.p[1], r3(z)]; o.r = [t.r[0], grad(t.r[1] - deg), t.r[2]]; return o; }); g.r[1] = grad(g.r[1] + deg); if (Math.abs(deg % 180) === 90) g.s = [g.s[2], g.s[1], g.s[0]]; g.m = 'grp/' + uid('g'); }
