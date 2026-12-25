/* Kaputtgehen: Trümmer aus den echten Teilen einer Gruppe (tpl.teile) oder aus zerschnittener Form. Trümmer sind keine Objekte der Welt, nur Körper, die wieder verschwinden. */
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { instance, load } from './models.js';
const V3 = THREE.Vector3, RAD = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const MAX_TRUEMMER = 64;
/* eigene Gruppe: stößt an Boden und Objekte, aber nicht aneinander; Strahlen und Figuren fragen mit OHNE_TRUEMMER und bemerken sie nicht */
const G_TRUEMMER = (0x0002 << 16) | 0xfffd; export const OHNE_TRUEMMER = ((0xffff << 16) | 0xfffd) >>> 0;
const W = 11; /* Zahlen je Ecke: Ort 3, Normale 3, uv 2, Farbe 3 */
const m0 = new THREE.Matrix4(), m1 = new THREE.Matrix4(), n3 = new THREE.Matrix3(), v = new V3(), e0 = new THREE.Euler(), s0 = new V3();

/* alle Dreiecke eines Knotens in seinem eigenen, schon vergrößerten Raum */
function dreiecke(node, rigid) {
  const D = [], mat = [], M = []; node.updateWorldMatrix(true, true); m0.copy(rigid).invert(); node.traverse(x => {
    if (!x.isMesh || !x.visible || x.isInstancedMesh || !x.geometry.attributes.position) return; const g = x.geometry, A = g.attributes, ix = g.index, n = ix ? ix.count : A.position.count, L = Array.isArray(x.material) ? x.material : [x.material], base = M.length; M.push(...L); m1.multiplyMatrices(m0, x.matrixWorld); n3.getNormalMatrix(m1);
    const grp = L.length > 1 && g.groups.length ? g.groups : [{ start: 0, count: n, materialIndex: 0 }];
    for (const G of grp) for (let i = G.start; i + 2 < Math.min(n, G.start + G.count); i += 3) { for (let k = 0; k < 3; k++) { const j = ix ? ix.getX(i + k) : i + k; if (x.isSkinnedMesh) x.getVertexPosition(j, v); else v.fromBufferAttribute(A.position, j); v.applyMatrix4(m1); D.push(v.x, v.y, v.z); if (A.normal) { v.fromBufferAttribute(A.normal, j).applyMatrix3(n3).normalize(); D.push(v.x, v.y, v.z); } else D.push(0, 1, 0); if (A.uv) D.push(A.uv.getX(j), A.uv.getY(j)); else D.push(0, 0); if (A.color) D.push(A.color.getX(j), A.color.getY(j), A.color.getZ(j)); else D.push(1, 1, 1); } mat.push(base + (G.materialIndex || 0)); }
  }); return { D, mat, M };
}
/* große Dreiecke halbieren, damit die Schnittkanten zackig statt riesig werden */
function feiner(D, mat, lim) {
  const O = [], om = []; const st = []; for (let t = 0; t < mat.length; t++) { st.push([D.slice(t * 3 * W, (t + 1) * 3 * W), 0]); while (st.length) { const [T, d] = st.pop(); let b = 0, bl = 0; for (let k = 0; k < 3; k++) { const a = k * W, c = (k + 1) % 3 * W, l = (T[a] - T[c]) ** 2 + (T[a + 1] - T[c + 1]) ** 2 + (T[a + 2] - T[c + 2]) ** 2; if (l > bl) { bl = l; b = k; } } if (bl <= lim * lim || d > 5 || om.length > 6000) { for (const x of T) O.push(x); om.push(mat[t]); continue; }
    const a = b * W, c = (b + 1) % 3 * W, e = (b + 2) % 3 * W, A = T.slice(a, a + W), C = T.slice(c, c + W), E = T.slice(e, e + W), N = A.map((x, i) => (x + C[i]) / 2); st.push([[...A, ...N, ...E], d + 1], [[...N, ...C, ...E], d + 1]); } } return { D: O, mat: om };
}
function zusammenhang(D, n, eps) {
  const id = new Map(), P = []; const f = x => { while (P[x] !== x) x = P[x] = P[P[x]]; return x; }, V = new Int32Array(n * 3);
  for (let i = 0; i < n * 3; i++) { const a = i * W, k = Math.round(D[a] / eps) + ',' + Math.round(D[a + 1] / eps) + ',' + Math.round(D[a + 2] / eps); let j = id.get(k); if (j == null) { j = P.length; P.push(j); id.set(k, j); } V[i] = j; }
  for (let t = 0; t < n; t++) { const a = f(V[t * 3]), b = f(V[t * 3 + 1]), c = f(V[t * 3 + 2]); P[b] = a; P[f(c)] = a; } const C = new Map(); for (let t = 0; t < n; t++) { const r = f(V[t * 3]); (C.get(r) || C.set(r, []).get(r)).push(t); } return [...C.values()];
}
const mitte = (D, t, o) => { const a = t * 3 * W; return o.set((D[a] + D[a + W] + D[a + 2 * W]) / 3, (D[a + 1] + D[a + W + 1] + D[a + 2 * W + 1]) / 3, (D[a + 2] + D[a + W + 2] + D[a + 2 * W + 2]) / 3); };
const kasten = (D, L) => { const b = new THREE.Box3(); for (const t of L) for (let k = 0; k < 3; k++) { const a = (t * 3 + k) * W; b.expandByPoint(v.set(D[a], D[a + 1], D[a + 2])); } return b; };
/* n Teile durch nächste Saatpunkte (wie Kopfsteinpflaster) */
function schneide(D, L, n) { const b = kasten(D, L), s = b.getSize(new V3()), S = []; const k = Math.cbrt(n / Math.max(1e-6, s.x * s.y * s.z || 1e-6)), nx = clamp(Math.round(s.x * k), 1, n), ny = clamp(Math.round(s.y * k), 1, n), nz = clamp(Math.round(s.z * k), 1, n); for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) for (let z = 0; z < nz; z++) S.push(new V3(b.min.x + s.x * (x + .5 + (Math.random() - .5) * .5) / nx, b.min.y + s.y * (y + .5 + (Math.random() - .5) * .5) / ny, b.min.z + s.z * (z + .5 + (Math.random() - .5) * .5) / nz)); if (S.length < 2) for (let i = 0; i < n; i++) S.push(new V3(b.min.x + Math.random() * s.x, b.min.y + Math.random() * s.y, b.min.z + Math.random() * s.z)); while (S.length > 14) S.splice(Math.random() * S.length | 0, 1);
  const O = S.map(() => []), c = new V3(); for (const t of L) { mitte(D, t, c); let bi = 0, bd = 1e9; for (let i = 0; i < S.length; i++) { const d = S[i].distanceToSquared(c); if (d < bd) { bd = d; bi = i; } } O[bi].push(t); } return O.filter(o => o.length); }
const cache = new Map();
/* Form in 6 bis 14 Stücke zerlegen: erst lose Einzelteile, große davon weiter zerschneiden */
export function stuecke(e, rigid) {
  const key = e.tpl.skinned || e.textMesh ? null : [e.o.m, e.bs.x * e.size, e.bs.y * e.size, e.bs.z * e.size].map(x => x.toFixed ? x.toFixed(3) : x).join(); const R = dreiecke(e.node, rigid); if (key && cache.has(key)) return { S: cache.get(key), M: R.M }; if (!R.mat.length) return { S: [], M: R.M };
  let { D, mat } = R; const alle = kasten(D, mat.map((_, i) => i)), gr = alle.getSize(new V3()), max = Math.max(gr.x, gr.y, gr.z); let teile = zusammenhang(D, mat.length, Math.max(1e-4, max * 2e-3)); const vol = b => { const s = b.getSize(s0); return Math.max(s.x, max * .03) * Math.max(s.y, max * .03) * Math.max(s.z, max * .03); };
  if (teile.length < 6 || teile.some(L => vol(kasten(D, L)) > vol(alle) * .4)) { if (mat.length < 5000) { const f = feiner(D, mat, max / 4.5); D = f.D; mat = f.mat; teile = zusammenhang(D, mat.length, Math.max(1e-4, max * 2e-3)); } const va = vol(alle), out = []; teile.sort((a, b) => vol(kasten(D, b)) - vol(kasten(D, a))); let frei = 13; for (const L of teile) { const n = Math.min(frei, Math.round(8 * vol(kasten(D, L)) / va)); if (n >= 2 && L.length > 3) { const c = schneide(D, L, Math.max(3, n)); out.push(...c); frei -= c.length; } else out.push(L); } teile = out; }
  if (teile.length > 14) { /* kleine Stücke zum nächsten großen schlagen */ const K = teile.map(L => [L, kasten(D, L)]).map(([L, b]) => ({ L: [...L], c: b.getCenter(new V3()), v: vol(b) })).sort((a, b) => b.v - a.v), S = K.slice(0, 12); for (const k of K.slice(12)) { let b = S[0], bd = 1e9; for (const s of S) { const d = s.c.distanceToSquared(k.c); if (d < bd) { bd = d; b = s; } } for (const t of k.L) b.L.push(t); } teile = S.map(s => s.L); }
  const S = teile.map(L => { const b = kasten(D, L), c = b.getCenter(new V3()), h = b.getSize(new V3()).multiplyScalar(.5); L.sort((x, y) => mat[x] - mat[y]); const g = new THREE.BufferGeometry(), n = L.length * 3, P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 3); let i = 0; const ms = []; for (const t of L) { if (ms[ms.length - 1] !== mat[t]) { ms.push(mat[t]); g.addGroup(i, 0, ms.length - 1); } g.groups[g.groups.length - 1].count += 3; for (let k = 0; k < 3; k++, i++) { const a = (t * 3 + k) * W; P[i * 3] = D[a] - c.x; P[i * 3 + 1] = D[a + 1] - c.y; P[i * 3 + 2] = D[a + 2] - c.z; for (let j = 0; j < 3; j++) { N[i * 3 + j] = D[a + 3 + j]; C[i * 3 + j] = D[a + 8 + j]; } U[i * 2] = D[a + 6]; U[i * 2 + 1] = D[a + 7]; } }
    for (const [nm, a, z] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(nm, new THREE.BufferAttribute(a, z)); g.computeBoundingSphere(); return { g, c, h, ms }; });
  if (key) { if (cache.size > 60) { const k = cache.keys().next().value; for (const s of cache.get(k)) s.g.dispose(); cache.delete(k); } cache.set(key, S); } return { S, M: R.M };
}
const zwei = new WeakMap(), beid = m => { if (!zwei.has(m)) { const n = m.clone(); n.onBeforeCompile = m.onBeforeCompile; n.customProgramCacheKey = m.customProgramCacheKey; n.side = THREE.DoubleSide; zwei.set(m, n); } return zwei.get(m); };

/* hängen die Teile einer Gruppe einzeln und vollzählig am Knoten? */
const ganz = (node, tpl) => !!(node && tpl.teile && tpl.teile.length && node.children.length >= tpl.teile.length);

export function makeBruch(R) {
  const L = [], rig = new THREE.Matrix4(), a = new V3(), qa = new THREE.Quaternion(), sa = new V3(1, 1, 1), z = new V3();
  const weg = t => { t.tot = true; R.scene.remove(t.node); if (t.eigen) t.node.geometry.dispose(); if (t.body && !R.gone) R.world.removeRigidBody(t.body); t.body = null; };
  /* ein Körper; h = halbe Kanten, off = Kastenmitte im Knoten */
  function neu(node, pos, quat, h, off, von, kraft, dauer) {
    while (L.length >= MAX_TRUEMMER) weg(L.shift()); node.position.copy(pos); node.quaternion.copy(quat); R.scene.add(node); const vl = a.copy(pos).sub(von); vl.y = Math.abs(vl.y) * .6 + .35; vl.normalize().multiplyScalar(kraft * (.6 + Math.random() * .7)); vl.y += kraft * .45;
    const b = R.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(pos.x, pos.y, pos.z).setRotation(quat).setLinvel(vl.x, vl.y, vl.z).setAngvel({ x: (Math.random() - .5) * 9, y: (Math.random() - .5) * 9, z: (Math.random() - .5) * 9 }).setLinearDamping(.2).setAngularDamping(.6)), k = .88;
    R.world.createCollider(RAPIER.ColliderDesc.cuboid(Math.max(.025, h.x * k), Math.max(.025, h.y * k), Math.max(.025, h.z * k)).setTranslation(off.x, off.y, off.z).setDensity(clamp(4 / (h.x * h.y * h.z * 8 + .01), .1, 60)).setFriction(.7).setRestitution(.25).setCollisionGroups(G_TRUEMMER >>> 0), b);
    const t = { node, body: b, t: dauer * (.8 + Math.random() * .4), s: node.scale.clone() }; L.push(t); return t;
  }
  return {
    liste: L,
    /* lädt die Modelle der Einzelteile vor, damit beim Zerbrechen nichts wartet */
    vor(tpl) { if (ganz(tpl.root, tpl)) return; for (const t of tpl.teile || []) if (!R.tpls[t.m]) load(t.m).then(x => { R.tpls[t.m] ??= x; }).catch(() => { }); },
    ganz,
    /* e fällt auseinander; kraft = Schwung, von = Mitte des Stoßes, dunkel = verbrannt */
    truemmer(e, { kraft = 3.2, von = null, dunkel = null } = {}) {
      const n = e.node; if (!n) return 0; n.updateWorldMatrix(true, false); a.setFromMatrixPosition(n.matrixWorld); qa.setFromRotationMatrix(m1.extractRotation(n.matrixWorld)); rig.compose(a, qa, sa); const c = von ? von.clone() : R.center(e); c.y -= e.half.y * e.size * .4; let k = 0;
      /* Gruppe: ihre echten Teile hängen als Kinder am Knoten, je Teil eins. Sie werden selbst zu Trümmern. */
      if (ganz(n, e.tpl)) { const L0 = n.children.slice(0, Math.min(e.tpl.teile.length, 40)); const P = new V3(), Q = new THREE.Quaternion(), H = new V3(), O = new V3(), B = new THREE.Box3(); n.updateWorldMatrix(true, true); for (const [i, nd] of L0.entries()) { nd.matrixWorld.decompose(P, Q, v); const s = v.clone(); nd.removeFromParent(); nd.position.set(0, 0, 0); nd.quaternion.identity(); nd.scale.copy(s); nd.updateMatrixWorld(true); B.setFromObject(nd); if (B.isEmpty()) continue; B.getSize(H).multiplyScalar(.5); B.getCenter(O); if (dunkel) dunkel(nd); neu(nd, P, Q, H, O, c, kraft, 9).teil = e.tpl.teile[i].m; k++; } return k; }
      const T = (e.tpl.teile || []).filter(t => R.tpls[t.m]); if (T.length) { const S = new THREE.Matrix4().makeScale(e.bs.x * e.size, e.bs.y * e.size, e.bs.z * e.size), P = new V3(), Q = new THREE.Quaternion(), Z = new V3(), M = new THREE.Matrix4(), O = new V3(), H = new V3();
        for (const t of T.slice(0, 32)) { const tp = R.tpls[t.m], r = t.r || [0, 0, 0], s = t.s || [1, 1, 1]; M.compose(P.set(...(t.p || [0, 0, 0])), Q.setFromEuler(e0.set(r[0] * RAD, r[1] * RAD, r[2] * RAD, 'YXZ')), Z.set(...s)); M.premultiply(S).premultiply(rig).decompose(P, Q, Z); const nd = instance(tp, t.col || e.o.col, t.fig); nd.scale.copy(Z); if (dunkel) dunkel(nd); tp.box.getSize(H).multiply(Z).multiplyScalar(.5); tp.box.getCenter(O).multiply(Z); const x = neu(nd, P, Q, H, O, c, kraft, 9); x.teil = t.m; k++; } return k; }
      const { S, M } = stuecke(e, rig); for (const s of S) { const ms = s.ms.map(i => beid(M[i])), nd = new THREE.Mesh(s.g, ms); nd.castShadow = true; nd.receiveShadow = true; if (dunkel) dunkel(nd); neu(nd, v.copy(s.c).applyMatrix4(rig).clone(), qa.clone(), s.h, z.set(0, 0, 0), c, kraft, 6).eigen = !!(e.tpl.skinned || e.textMesh); k++; } return k;
    },
    step(dt) { if (!L.length) return; let tot = false; for (const t of L) { t.t -= dt; const p = t.body.translation(), q = t.body.rotation(); t.node.position.set(p.x, p.y, p.z); t.node.quaternion.set(q.x, q.y, q.z, q.w); if (t.t < .8) t.node.scale.copy(t.s).multiplyScalar(Math.max(.001, t.t / .8)); if (t.t <= 0 || p.y < R.lo - 5) { weg(t); tot = true; } } if (tot) for (let i = L.length - 1; i >= 0; i--) if (L[i].tot) L.splice(i, 1); },
    dispose() { for (const t of L) { t.body = null; if (t.eigen) t.node.geometry.dispose(); } L.length = 0; }
  };
}

