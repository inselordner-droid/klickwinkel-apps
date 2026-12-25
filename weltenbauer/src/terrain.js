/* Formbares Gelände: ein Höhenraster mit 1-m-Feldern, Farbe je Eckpunkt, Seitenwände wie bei einem Schaukasten */
import * as THREE from 'three';
import { GROUNDS } from './world.js';
import { Boden, GLUT } from './boden.js';
const COL = GROUNDS.map(g => new THREE.Color(g[1])), SIDE = new THREE.Color('#8A6246'), SIDE2 = new THREE.Color('#5F4334');
const noise = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const CH = 40; /* Kachelgröße beim Zeichnen: was nicht im Bild ist, wird übersprungen */
export class Terrain {
  constructor(W) { this.boden = new Boden(); this.mat = this.boden.mat; this.rand = new THREE.MeshLambertMaterial({ vertexColors: true }); /* Seitenwände und AR-Datei: nur Eckpunktfarben */ this.group = new THREE.Group(); this.group.name = 'terrain'; this.parts = []; this.rebuild(W); }
  rebuild(W) {
    this.W = W; const { w, d } = W.terrain, { x0, z0 } = W.area, n = (w + 1) * (d + 1), s = w + 1;
    this.free(); this.group.clear(); this.parts = []; this.boden.feld(w, d, x0, z0);
    const pos = new Float32Array(n * 3), attr = a => new THREE.BufferAttribute(a, 3); for (let z = 0; z <= d; z++) for (let x = 0; x <= w; x++) { const i = (z * s + x) * 3; pos[i] = x0 + x; pos[i + 2] = z0 + z; }
    this.at = { position: attr(pos), color: attr(new Float32Array(n * 3)), normal: attr(new Float32Array(n * 3)) };
    /* mesh steht für das ganze Gelände (Treffer mit dem Zeigestrahl), gezeichnet werden die Kacheln; alle teilen sich dieselben Punkte */
    const geo = () => { const g = new THREE.BufferGeometry(); for (const k in this.at) g.setAttribute(k, this.at[k]); return g; };
    const mg = geo(); mg.setIndex([]); this.mesh = new THREE.Mesh(mg, this.mat); this.mesh.name = 'ground'; this.mesh.frustumCulled = false; this.mesh.raycast = (rc, hits) => this.hit(rc, hits); this.group.add(this.mesh);
    for (let cz = 0; cz < d; cz += CH) for (let cx = 0; cx < w; cx += CH) {
      const x2 = Math.min(w, cx + CH), z2 = Math.min(d, cz + CH), idx = new (n > 65535 ? Uint32Array : Uint16Array)((x2 - cx) * (z2 - cz) * 6); let k = 0;
      for (let z = cz; z < z2; z++) for (let x = cx; x < x2; x++) { const a = z * s + x, b = a + 1, c = a + s; idx[k++] = a; idx[k++] = c; idx[k++] = b; idx[k++] = b; idx[k++] = c; idx[k++] = c + 1; }
      const g = geo(); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.boundingSphere = new THREE.Sphere(); g.boundingBox = new THREE.Box3(); const m = new THREE.Mesh(g, this.mat); m.name = 'boden'; m.receiveShadow = true; m.raycast = () => { }; this.group.add(m); this.parts.push({ g, x1: cx, z1: cz, x2, z2 });
    }
    this.skirt = new THREE.Mesh(new THREE.BufferGeometry(), this.rand); this.group.add(this.skirt); this.lo = null; this.update();
  }
  free() { if (this.mesh) for (const m of this.group.children) m.geometry.dispose(); }
  /* Strahl gegen das Höhenraster: nur die Felder prüfen, über die er läuft */
  hit(rc, hits) {
    const o = rc.ray.origin, r = rc.ray.direction, t = this.W.terrain, a = this.W.area, s = t.w + 1, X = a.x0, Z = a.z0; let t0 = rc.near, t1 = Math.min(rc.far, 1e5);
    for (const [p, q, lo, hi] of [[o.x, r.x, X, X + t.w], [o.y, r.y, this.min - .01, this.max + .01], [o.z, r.z, Z, Z + t.d]]) { if (Math.abs(q) < 1e-9) { if (p < lo || p > hi) return; continue; } const A = (lo - p) / q, B = (hi - p) / q; t0 = Math.max(t0, Math.min(A, B)); t1 = Math.min(t1, Math.max(A, B)); } if (t0 > t1) return;
    let x = Math.max(0, Math.min(t.w - 1, Math.floor(o.x + r.x * t0 - X))), z = Math.max(0, Math.min(t.d - 1, Math.floor(o.z + r.z * t0 - Z))); const sx = r.x > 0 ? 1 : -1, sz = r.z > 0 ? 1 : -1, dx = Math.abs(1 / r.x), dz = Math.abs(1 / r.z);
    let nx = r.x ? (X + x + (sx > 0 ? 1 : 0) - o.x) / r.x : Infinity, nz = r.z ? (Z + z + (sz > 0 ? 1 : 0) - o.z) / r.z : Infinity; const V = [0, 1, 2, 3].map(() => new THREE.Vector3()), p = new THREE.Vector3();
    for (let n = 0; n < t.w + t.d + 4; n++) {
      const i = z * s + x; V[0].set(X + x, t.h[i], Z + z); V[1].set(X + x + 1, t.h[i + 1], Z + z); V[2].set(X + x, t.h[i + s], Z + z + 1); V[3].set(X + x + 1, t.h[i + s + 1], Z + z + 1); let best = null;
      for (const [A, B, C, ia, ib, ic] of [[V[0], V[2], V[1], i, i + s, i + 1], [V[1], V[2], V[3], i + 1, i + s, i + s + 1]]) if (rc.ray.intersectTriangle(A, B, C, true, p)) { const q = p.distanceTo(o); if (q >= rc.near && q <= rc.far && (!best || q < best.distance)) best = { distance: q, point: p.clone(), object: this.mesh, face: new THREE.Triangle(A, B, C).getNormal(new THREE.Vector3()), abc: [ia, ib, ic] }; }
      if (best) { best.face = { a: best.abc[0], b: best.abc[1], c: best.abc[2], normal: best.face, materialIndex: 0 }; hits.push(best); return; }
      if (Math.min(nx, nz) > t1) return; if (nx < nz) { x += sx; nx += dx; if (x < 0 || x >= t.w) return; } else { z += sz; nz += dz; if (z < 0 || z >= t.d) return; }
    }
  }
  /* nach Änderungen an h/c */
  update(x1 = 0, z1 = 0, x2 = 1e9, z2 = 1e9) {
    const t = this.W.terrain, s = t.w + 1, P = this.at.position.array, C = this.at.color.array, N = this.at.normal.array, H = t.h, c = new THREE.Color();
    x1 = Math.max(0, x1 - 1); z1 = Math.max(0, z1 - 1); x2 = Math.min(t.w, x2 + 1); z2 = Math.min(t.d, z2 + 1);
    for (let z = z1; z <= z2; z++) for (let x = x1; x <= x2; x++) {
      const i = z * s + x, j = i * 3; P[j + 1] = H[i];
      const l = H[x ? i - 1 : i], r = H[x < t.w ? i + 1 : i], u = H[z ? i - s : i], d = H[z < t.d ? i + s : i]; let nx = l - r, nz = u - d, ny = 2; const L = Math.hypot(nx, ny, nz); N[j] = nx / L; N[j + 1] = ny / L; N[j + 2] = nz / L;
      c.copy(COL[t.c[i]] || COL[0]); const f = .93 + noise(x + this.W.area.x0, z + this.W.area.z0) * .12 - (1 - ny / L) * .25 + (((x + z) & 1) ? .015 : 0); C[j] = c.r * f; C[j + 1] = c.g * f; C[j + 2] = c.b * f;
    }
    const all = x1 === 0 && z1 === 0 && x2 === t.w && z2 === t.d; for (const k in this.at) { const a = this.at[k]; if (!all) a.addUpdateRange(z1 * s * 3, (z2 - z1 + 1) * s * 3); a.needsUpdate = true; }
    for (const q of this.parts) { if (q.x1 > x2 || q.x2 < x1 || q.z1 > z2 || q.z2 < z1) continue; let lo = 1e9, hi = -1e9; for (let z = q.z1; z <= q.z2; z++) for (let i = z * s + q.x1, e = z * s + q.x2; i <= e; i++) { const h = H[i]; if (h < lo) lo = h; if (h > hi) hi = h; } q.lo = lo; q.hi = hi; const a = this.W.area; q.g.boundingBox.min.set(a.x0 + q.x1, lo, a.z0 + q.z1); q.g.boundingBox.max.set(a.x0 + q.x2, hi, a.z0 + q.z2); q.g.boundingBox.getBoundingSphere(q.g.boundingSphere); }
    this.farbe(x1, z1, x2, z2);
    this.min = 1e9; this.max = -1e9; for (const q of this.parts) { this.min = Math.min(this.min, q.lo); this.max = Math.max(this.max, q.hi); }
    const b = this.mesh.geometry; b.boundingBox = new THREE.Box3(new THREE.Vector3(this.W.area.x0, this.min, this.W.area.z0), new THREE.Vector3(this.W.area.x0 + t.w, this.max, this.W.area.z0 + t.d)); b.boundingSphere = b.boundingBox.getBoundingSphere(new THREE.Sphere());
    const lo = Math.min(0, this.min) - 3; if (lo !== this.lo || x1 === 0 || z1 === 0 || x2 === t.w || z2 === t.d) { this.lo = lo; this.buildSkirt(lo); }
  }
  /* nur die Bodenarten neu (Eckpunkte x1…x2, z1…z2), Höhen bleiben; q.glut = Kachel mit Lava, dort muss weitergezeichnet werden */
  farbe(x1, z1, x2, z2) {
    const t = this.W.terrain, s = t.w + 1, C = t.c; this.boden.nummern(C, x1, z1, x2, z2);
    for (const q of this.parts) { if (q.x1 > x2 || q.x2 < x1 || q.z1 > z2 || q.z2 < z1) continue; q.glut = false; for (let z = q.z1; z <= q.z2 && !q.glut; z++) for (let i = z * s + q.x1, e = z * s + q.x2; i <= e; i++) if (GLUT.has(C[i])) { q.glut = true; break; } }
  }
  /* ist gerade Lava im Bild? */
  glutImBild(cam) { let f = null; for (const q of this.parts) if (q.glut) { f ??= new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); if (f.intersectsBox(q.g.boundingBox)) return true; } return false; }
  setQ(q) { this.boden.setQ(q); }
  /* ein einziges Netz für die AR-Datei; sehr große Welten gröber */
  solid() {
    const t = this.W.terrain, s = t.w + 1, st = Math.max(1, Math.ceil(Math.max(t.w, t.d) / 200)), xs = [], zs = []; for (let x = 0; x < t.w; x += st) xs.push(x); xs.push(t.w); for (let z = 0; z < t.d; z += st) zs.push(z); zs.push(t.d);
    const g = new THREE.BufferGeometry(); for (const k in this.at) { const A = this.at[k].array, o = new Float32Array(xs.length * zs.length * 3); let n = 0; for (const z of zs) for (const x of xs) { const j = (z * s + x) * 3; o[n++] = A[j]; o[n++] = A[j + 1]; o[n++] = A[j + 2]; } g.setAttribute(k, new THREE.BufferAttribute(o, 3)); }
    const ix = [], W = xs.length; for (let z = 0; z < zs.length - 1; z++) for (let x = 0; x < W - 1; x++) { const a = z * W + x; ix.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); } g.setIndex(ix); const G = new THREE.Group(), m = new THREE.Mesh(g, this.rand); m.name = 'ground'; G.add(m, new THREE.Mesh(this.skirt.geometry, this.rand)); return G;
  }
  buildSkirt(lo) {
    const t = this.W.terrain, a = this.W.area, s = t.w + 1;
    const ring = []; for (let x = 0; x < t.w; x++) ring.push([x, 0]); for (let z = 0; z < t.d; z++) ring.push([t.w, z]); for (let x = t.w; x > 0; x--) ring.push([x, t.d]); for (let z = t.d; z > 0; z--) ring.push([0, z]);
    const p = [], c = [], m = [], mk = 1; for (let i = 0; i < ring.length; i++) { const A = ring[i], B = ring[(i + 1) % ring.length], ha = t.h[A[1] * s + A[0]], hb = t.h[B[1] * s + B[0]], nx = A[1] === B[1] ? 0 : A[0] ? 1 : -1, nz = A[0] === B[0] ? 0 : A[1] ? 1 : -1;
      const q = [[A, ha], [B, hb], [B, hb - mk], [A, ha - mk], [A, ha - mk], [B, hb - mk], [B, lo], [A, lo]]; for (let o = 0; o < 8; o += 4) for (const j of [0, 1, 2, 0, 2, 3]) { const [V, y] = q[o + j]; p.push(a.x0 + V[0], Math.max(y, lo), a.z0 + V[1]); const k = o ? SIDE2 : SIDE; c.push(k.r, k.g, k.b); m.push(nx, 0, nz); } }
    const g = this.skirt.geometry; for (const [k, v] of [['position', p], ['color', c], ['normal', m]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3)); g.computeBoundingSphere();
  }
  /* Pinsel: mode 'auf' | 'ab' | 'glatt' | 'eben' | 'farbe' */
  brush(mode, wx, wz, r, amount, ground, flatH) {
    const t = this.W.terrain, a = this.W.area, s = t.w + 1, cx = wx - a.x0, cz = wz - a.z0, x1 = Math.max(0, Math.ceil(cx - r)), x2 = Math.min(t.w, Math.floor(cx + r)), z1 = Math.max(0, Math.ceil(cz - r)), z2 = Math.min(t.d, Math.floor(cz + r)); if (x1 > x2 || z1 > z2) return;
    const src = mode === 'glatt' ? t.h.slice() : null;
    for (let z = z1; z <= z2; z++) for (let x = x1; x <= x2; x++) { const q = Math.hypot(x - cx, z - cz) / r; if (q > 1) continue; const i = z * s + x, f = (1 - q * q) ** 2 * amount;
      if (mode === 'farbe') t.c[i] = ground; else if (mode === 'auf') t.h[i] = Math.min(40, t.h[i] + f); else if (mode === 'ab') t.h[i] = Math.max(-20, t.h[i] - f); else if (mode === 'eben') t.h[i] += (flatH - t.h[i]) * Math.min(1, (1 - q * q) * amount * 2.2);
      else { let m = 0, k = 0; for (let b = -1; b <= 1; b++) for (let e = -1; e <= 1; e++) { const X = x + e, Z = z + b; if (X < 0 || Z < 0 || X > t.w || Z > t.d) continue; m += src[Z * s + X]; k++; } t.h[i] += (m / k - t.h[i]) * Math.min(1, f * 1.5); } }
    this.update(x1, z1, x2, z2);
  }
  dispose() { this.free(); this.boden.dispose(); this.rand.dispose(); }
}
