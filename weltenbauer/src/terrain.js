/* Formbares Gelände: ein Höhenraster mit 1-m-Feldern, Farbe je Eckpunkt, Seitenwände wie bei einem Schaukasten */
import * as THREE from 'three';
import { GROUNDS } from './world.js';
const COL = GROUNDS.map(g => new THREE.Color(g[1])), SIDE = new THREE.Color('#8A6246'), SIDE2 = new THREE.Color('#5F4334');
const noise = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
export class Terrain {
  constructor(W) { this.mat = new THREE.MeshLambertMaterial({ vertexColors: true }); this.group = new THREE.Group(); this.group.name = 'terrain'; this.rebuild(W); }
  rebuild(W) {
    this.W = W; const { w, d } = W.terrain, { x0, z0 } = W.area, n = (w + 1) * (d + 1);
    if (this.mesh) { this.mesh.geometry.dispose(); this.skirt.geometry.dispose(); this.group.clear(); }
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), idx = new (n > 65535 ? Uint32Array : Uint16Array)(w * d * 6); let k = 0;
    for (let z = 0; z <= d; z++) for (let x = 0; x <= w; x++) { const i = (z * (w + 1) + x) * 3; pos[i] = x0 + x; pos[i + 2] = z0 + z; }
    for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) { const a = z * (w + 1) + x, b = a + 1, c = a + w + 1, e = c + 1; idx[k++] = a; idx[k++] = c; idx[k++] = b; idx[k++] = b; idx[k++] = c; idx[k++] = e; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.receiveShadow = true; this.mesh.name = 'ground'; this.skirt = new THREE.Mesh(new THREE.BufferGeometry(), this.mat); this.group.add(this.mesh, this.skirt); this.update();
  }
  /* nach Änderungen an h/c */
  update(x1 = 0, z1 = 0, x2 = 1e9, z2 = 1e9) {
    const t = this.W.terrain, s = t.w + 1, g = this.mesh.geometry, P = g.attributes.position.array, C = g.attributes.color.array, N = g.attributes.normal.array, H = t.h, c = new THREE.Color();
    x1 = Math.max(0, x1 - 1); z1 = Math.max(0, z1 - 1); x2 = Math.min(t.w, x2 + 1); z2 = Math.min(t.d, z2 + 1);
    for (let z = z1; z <= z2; z++) for (let x = x1; x <= x2; x++) {
      const i = z * s + x, j = i * 3; P[j + 1] = H[i];
      const l = H[x ? i - 1 : i], r = H[x < t.w ? i + 1 : i], u = H[z ? i - s : i], d = H[z < t.d ? i + s : i]; let nx = l - r, nz = u - d, ny = 2; const L = Math.hypot(nx, ny, nz); N[j] = nx / L; N[j + 1] = ny / L; N[j + 2] = nz / L;
      c.copy(COL[t.c[i]]); const f = .93 + noise(x + this.W.area.x0, z + this.W.area.z0) * .12 - (1 - ny / L) * .25 + (((x + z) & 1) ? .015 : 0); C[j] = c.r * f; C[j + 1] = c.g * f; C[j + 2] = c.b * f;
    }
    for (const k of ['position', 'color', 'normal']) g.attributes[k].needsUpdate = true; g.computeBoundingSphere(); g.computeBoundingBox(); this.buildSkirt();
  }
  buildSkirt() {
    const t = this.W.terrain, a = this.W.area, s = t.w + 1; let lo = 0; for (const h of t.h) if (h < lo) lo = h; lo -= 3;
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
  dispose() { this.mesh.geometry.dispose(); this.skirt.geometry.dispose(); this.mat.dispose(); }
}
