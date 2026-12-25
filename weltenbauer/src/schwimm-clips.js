/* Schwimmzüge für das Skelett der Figuren (KayKit, „held“): kraulen (swim), Brustzug unter Wasser (dive), Wasser treten (tread).
   Alles wird aus der Ruhelage berechnet: Arme und Beine zeigen in eine Richtung im Raum des aufrechten Körpers (x links, y zum Kopf, z zum Bauch), danach legt sich die Hüfte flach. */
import * as THREE from 'three';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, TAU = Math.PI * 2, UM_X = new V3(1, 0, 0), UM_Y = new V3(0, 1, 0);
const norm = n => (n || '').toLowerCase().replace(/[^a-z0-9]/g, ''), weich = u => u * u * (3 - 2 * u);
const kreis = (s, w, seit) => new V3(s * seit, Math.cos(w), Math.sin(w));
/* Brustzug: gleiten, Arme zur Seite ziehen, an die Brust holen, wieder vor. u 0…1 → [Oberarm, Unterarm] */
const zug = (s, u) => {
  const P = [[0, [.28, 1, .1], [.02, 1, .05]], [.22, [.35, 1, .1], [.12, 1, .08]], [.48, [1, .12, .15], [.85, .1, .55]], [.66, [.75, -.35, .55], [-.45, .55, .75]], [.84, [.3, .8, .4], [-.05, 1, .15]], [1, [.28, 1, .1], [.02, 1, .05]]]; let i = 0; while (i < P.length - 2 && u > P[i + 1][0]) i++;
  const k = weich((u - P[i][0]) / (P[i + 1][0] - P[i][0])), f = j => new V3(...P[i][j]).lerp(new V3(...P[i + 1][j]), k); const a = f(1), b = f(2); a.x *= s; b.x *= s; return [a, b];
};
const ART = {
  /* Dauer, Bilder, Lage der Hüfte (Grad nach vorn), Haltung zum Zeitpunkt t (0…1) */
  swim: [1.15, 24, 80, t => { const w = t * TAU, o = {}; for (const [k, s] of [['l', 1], ['r', -1]]) { const a = w + (s > 0 ? 0 : Math.PI), hoch = Math.max(0, -Math.sin(a)); o['upperarm' + k] = kreis(s, a, .35 + hoch * .35); o['lowerarm' + k] = kreis(s, a - hoch * .9, .12 + hoch * .1); const b = Math.sin(w * 3 + (s > 0 ? 0 : Math.PI)); o['upperleg' + k] = new V3(s * .1, -1, b * .3); o['lowerleg' + k] = new V3(s * .06, -1, b * .3 - .16 - .14 * Math.cos(w * 3 + (s > 0 ? 0 : Math.PI))); } o.roll = Math.sin(w) * .3; o.kopf = -.95; o.heb = Math.sin(w * 2) * .015; return o; }],
  dive: [1.5, 24, 84, t => { const o = {}, zieht = Math.exp(-((t - .84) ** 2) / .008), an = Math.exp(-((t - .66) ** 2) / .012); for (const [k, s] of [['l', 1], ['r', -1]]) { [o['upperarm' + k], o['lowerarm' + k]] = zug(s, t); const b = Math.sin(t * TAU * 2 + (s > 0 ? 0 : Math.PI)) * .16; o['upperleg' + k] = new V3(s * (.1 + zieht * .5 + an * .35), -1 + an * .35, an * .75 + b); o['lowerleg' + k] = new V3(s * (.06 + zieht * .55), -1, b - an * 1.1 - .08); } o.kopf = -.75; o.heb = -Math.sin(t * TAU) * .02; return o; }],
  tread: [1.6, 24, 6, t => { const w = t * TAU, o = {}; for (const [k, s] of [['l', 1], ['r', -1]]) { const a = Math.sin(w * 2); o['upperarm' + k] = new V3(s * 1, -.35, .35 + a * .3); o['lowerarm' + k] = new V3(s * (.75 - a * .45), -.12, .75); const p = w + (s > 0 ? 0 : Math.PI); o['upperleg' + k] = new V3(s * .22, -1, .55 + Math.sin(p) * .4); o['lowerleg' + k] = new V3(s * .1, -1, -.25 + Math.cos(p) * .4); } o.kopf = -.05; o.heb = Math.sin(w * 2) * .025; return o; }]
};
export function schwimmClips(szene, clips) {
  const B = {}, alle = []; szene.updateMatrixWorld(true); szene.traverse(o => { const n = norm(o.name); if (n && !B[n]) B[n] = o; alle.push(o); }); if (!B.hips || !B.upperarml || !B.lowerlegr || !B.chest) return [];
  const idle = clips.find(c => c.name === 'idle'); if (!idle) return []; const mi = new THREE.AnimationMixer(szene), ruheQ = new Map(alle.map(o => [o, [o.quaternion.clone(), o.position.clone()]])); mi.clipAction(idle).play(); mi.update(0); const stand = new Map(alle.map(o => [o, [o.quaternion.clone(), o.position.clone()]])); mi.stopAllAction(); mi.uncacheRoot(szene); for (const [o, [q, p]] of ruheQ) { o.quaternion.copy(q); o.position.copy(p); }
  const KN = ['hips', 'spine', 'chest', 'head', ...['l', 'r'].flatMap(s => ['upperarm', 'lowerarm', 'wrist', 'hand', 'upperleg', 'lowerleg', 'foot', 'toes'].map(k => k + s))].filter(k => B[k]), fest = new Set(KN.map(k => B[k])), kind = { upperarm: 'lowerarm', lowerarm: 'wrist', upperleg: 'lowerleg', lowerleg: 'foot' };
  const a = new V3(), b = new V3(), q = new Q4(), qp = new Q4(), R = [];
  /* Knochen so drehen, dass er zum nächsten Gelenk in Richtung d zeigt */
  const ziel = (n, d) => { const s = n.slice(-1), k = n.slice(0, -1), o = B[n], c = B[kind[k] + s]; if (!o || !c) return; o.updateWorldMatrix(true, true); o.getWorldPosition(a); c.getWorldPosition(b).sub(a).normalize(); q.setFromUnitVectors(b, d.normalize()); o.getWorldQuaternion(qp); const w = q.multiply(qp); o.parent.getWorldQuaternion(qp).invert(); o.quaternion.copy(qp.multiply(w)); o.updateMatrixWorld(true); };
  const dreh = (o, achse, w) => { o.parent.getWorldQuaternion(qp); const wq = o.getWorldQuaternion(new Q4()); wq.premultiply(q.setFromAxisAngle(achse, w)); o.quaternion.copy(qp.invert().multiply(wq)); o.updateMatrixWorld(true); };
  for (const art in ART) {
    const [dauer, n, lage, f] = ART[art], zeit = [], Q = KN.map(() => []), P = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, h = f(i === n ? 0 : t); zeit.push(t * dauer); for (const o of fest) { const [r, p] = (/^(hips|spine|chest|head)$/.test(norm(o.name)) ? stand : ruheQ).get(o); o.quaternion.copy(r); o.position.copy(p); } szene.updateMatrixWorld(true);
      for (const k in h) if (h[k].isVector3 && /^upper/.test(k)) ziel(k, h[k]); for (const k in h) if (h[k].isVector3 && /^lower/.test(k)) ziel(k, h[k]);
      /* Füße strecken */ if (art !== 'tread') for (const s of ['l', 'r']) if (B['foot' + s]) dreh(B['foot' + s], UM_X, .9);
      if (h.kopf) dreh(B.head, UM_X, h.kopf); if (h.roll) { dreh(B.chest, UM_Y, h.roll); dreh(B.head, UM_Y, -h.roll * .8); } dreh(B.hips, UM_X, lage * Math.PI / 180);
      KN.forEach((k, j) => { const x = B[k].quaternion, L = Q[j], v = L.length; if (v && L[v - 4] * x.x + L[v - 3] * x.y + L[v - 2] * x.z + L[v - 1] * x.w < 0) L.push(-x.x, -x.y, -x.z, -x.w); else L.push(x.x, x.y, x.z, x.w); }); const p = stand.get(B.hips)[1]; P.push(p.x, p.y + (h.heb || 0), p.z);
    }
    R.push(new THREE.AnimationClip(art, dauer, [...KN.map((k, j) => new THREE.QuaternionKeyframeTrack(B[k].name + '.quaternion', zeit, Q[j])), new THREE.VectorKeyframeTrack(B.hips.name + '.position', zeit, P)]));
  }
  for (const [o, [r, p]] of ruheQ) { o.quaternion.copy(r); o.position.copy(p); } return R;
}
