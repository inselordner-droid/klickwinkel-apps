/* Unterwasser: liegt die Kamera unter der Wasserfläche (Bauen, Spielen, Pappbrille), wird die Ansicht blaugrün:
   kurzer blauer Nebel, getönter Himmel und Licht, Wasserfläche von unten, Lichtstrahlen und Luftblasen.
   Je View eine Instanz (view.uw). env() läuft am Ende von View.env (dort sind alle trockenen Werte frisch gesetzt),
   frame() vor jedem Bild. Alles hängt nur von Tiefe, Himmel und NATUR.time ab (steht die Zeit, stehen die Blasen). Lava bleibt, wie sie ist. */
import * as THREE from 'three';
import { NATUR } from './natur-anim.js';

const C = x => new THREE.Color(x), FLACH = C('#35AEC6'), TIEF = C('#135A8E'), HELL = C('#A8F2FF'), SONNE = C('#66CCFF'), HIMMEL = C('#A8EAFF'), BODEN = C('#2C86A8');
const BLASEN = 70, SPIELER = 8, STRAHLEN = 14;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mod = (v, m) => ((v % m) + m) % m, weich = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const m4 = new THREE.Matrix4(), dir = new THREE.Vector3(), col = new THREE.Color(), hell = new THREE.Color();
const nix = () => { };
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/* dieselben drei Wellen wie im Shader von view.js (Lava kommt hier nicht vor) */
const welle = (dx, dz, k, a, o, x, z, t) => { const l = Math.hypot(dx, dz); return a * Math.sin((dx * x + dz * z) / l * k - Math.sqrt(9.8 * k) * .6 * t + o); };
export const wellenHoehe = (x, z) => { const t = NATUR.time.value; return (welle(1, .3, .7, .045, 0, x, z, t) + welle(-.4, 1, 1.14, .03, 1.7, x, z, t) + welle(.7, .7, 2.4, .017, 4.1, x, z, t)) * NATUR.wave.value; };

export class Unterwasser {
  constructor(view, WAVES, FEIN) {
    this.view = view; this.WAVES = WAVES; this.FEIN = FEIN; this.an = false; this.lava = false; this.seite = 0; this.wunsch = 0; /* Wunsch der Spielkamera: -1 unter, 1 über Wasser */ this.taucher = null; this.unten = null;
    this.u = { uT: NATUR.time, uLevel: { value: 0 }, uCol: { value: new THREE.Color() }, uHell: { value: new THREE.Color() }, uK: { value: 1 } };
    this.ruhig = still();
    this.dry = { fog: C(0), a: C(0), b: C(0), sun: C(0), hemi: C(0), ground: C(0), near: 0, far: 0, s: 0, si: 0, hi: 0 };
    this.seed = Float32Array.from({ length: BLASEN * 4 }, (_, i) => { const v = Math.sin((i + 1) * 12.9898) * 43758.5453; return v - Math.floor(v); });
    this.gruppe = new THREE.Group(); this.gruppe.name = 'unterwasser'; this.gruppe.visible = false; view.scene.add(this.gruppe);
    this.blasen = this.macheBlasen(); this.strahlen = this.macheStrahlen(); this.schleier = this.macheSchleier(); this.gruppe.add(this.strahlen, this.schleier, this.blasen);
  }
  macheBlasen() {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u,
      vertexShader: 'varying vec2 vU; varying float vA; void main(){ float s = instanceMatrix[0][0]; vec4 mv = viewMatrix * vec4(instanceMatrix[3].xyz, 1.); vU = position.xy * 2.; vA = smoothstep(.6, 1.8, -mv.z); mv.xy += position.xy * s; gl_Position = projectionMatrix * mv; }',
      fragmentShader: `uniform float uK; varying vec2 vU; varying float vA; void main(){ float d = length(vU); if (d > 1.) discard;
        float rand = smoothstep(.55, .86, d) * (1. - smoothstep(.9, 1., d)), glanz = 1. - smoothstep(.1, .3, length(vU - vec2(-.34, .36))), unten = smoothstep(.2, .55, -vU.y) * (1. - smoothstep(.62, .75, d)) * smoothstep(.45, .62, d);
        float a = (.12 + rand * .7 + glanz * .9 + unten * .35) * vA; vec3 c = mix(vec3(.62, .92, 1.), vec3(1.), max(glanz, unten)) * (.55 + .45 * uK); gl_FragColor = vec4(c, min(a, .95)); }` });
    const x = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), m, BLASEN + SPIELER); x.frustumCulled = false; x.raycast = nix; x.renderOrder = 3; x.name = 'blasen'; return x;
  }
  macheStrahlen() {
    const P = [], S = [], I = []; for (let i = 0; i < STRAHLEN; i++) { const s = [mod(i * .618034, 1), mod(i * .754877 + .13, 1), mod(i * .569840 + .4, 1)]; for (const [x, y] of [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]]) { P.push(x, y, 0); S.push(...s); } const b = i * 4; I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('seed', new THREE.Float32BufferAttribute(S, 3)); g.setIndex(I);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: this.u,
      vertexShader: `attribute vec3 seed; uniform float uT, uLevel, uK; varying vec2 vU; varying float vA;
        void main(){ vec2 b = mod(seed.xy * 30. - cameraPosition.xz, 30.) - 15. + cameraPosition.xz; vec2 to = b - cameraPosition.xz; float r = length(to); vec2 q = r > .001 ? vec2(-to.y, to.x) / r : vec2(1., 0.);
          float y = position.y, len = 10., down = (1. - y) * len, w = (.5 + seed.z * 1.3) * (1. + (1. - y) * .9); vec3 p = vec3(b.x, uLevel - down - .05, b.y);
          p.xz += q * position.x * w + vec2(.28, .14) * down + vec2(sin(uT * .45 + seed.z * 9.), cos(uT * .36 + seed.x * 7.)) * down * .045;
          vU = vec2(position.x * 2., y); vA = smoothstep(2., 5., r) * (1. - smoothstep(10., 15., r)) * (.55 + .45 * sin(uT * (.5 + seed.y * .5) + seed.x * 30.)) * uK;
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: 'varying vec2 vU; varying float vA; void main(){ float x = 1. - vU.x * vU.x; float a = x * x * smoothstep(0., .75, vU.y) * vA * .34; gl_FragColor = vec4(.55, .92, 1., a); }' });
    const x = new THREE.Mesh(g, m); x.frustumCulled = false; x.raycast = nix; x.renderOrder = 2; x.name = 'strahlen'; return x;
  }
  /* blauer Schleier über dem ganzen Bild (multipliziert, Kontraste bleiben): Sand und Holz wirken erst so wie unter Wasser; die Ränder etwas dunkler */
  macheSchleier() {
    const m = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uTon: { value: new THREE.Vector3(1, 1, 1) } }, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
      vertexShader: 'varying vec2 vU; void main(){ vU = position.xy * 2.; gl_Position = vec4(vU, 0., 1.); }',
      fragmentShader: 'uniform vec3 uTon; varying vec2 vU; void main(){ float r = smoothstep(.55, 1.9, dot(vU, vU)); gl_FragColor = vec4(uTon * mix(vec3(1.), vec3(.66, .8, .9), r), 1.); }' });
    const x = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); x.frustumCulled = false; x.raycast = nix; x.renderOrder = 2.5; x.name = 'schleier'; return x;
  }
  /* die Wasserfläche von unten: dasselbe Netz wie oben, nur die Rückseite (von oben ändert sich nichts) */
  macheUnten(water) {
    const U = THREE.UniformsUtils.clone(THREE.UniformsLib.fog); Object.assign(U, this.u, this.view.waterU, { uTime: NATUR.time, uWave: NATUR.wave, uSp: { value: 1 }, uAmp: { value: 1 } });
    const F = this.FEIN, m = new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, fog: true, uniforms: U,
      vertexShader: this.WAVES + `uniform vec2 uC; uniform vec4 uArea; varying vec3 vW; varying float vNah;
        #include <fog_pars_vertex>
        void main(){ vec2 w = clamp(uC + position.xz, uArea.xy, uArea.zw); vNah = 1. - smoothstep(${(F * .6).toFixed(1)}, ${(F - 2).toFixed(1)}, length(w - uC));
          vec4 wp = modelMatrix * vec4(w.x, waves(w).x * vNah, w.y, 1.); vW = wp.xyz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: this.WAVES + `uniform vec3 uCol, uHell; uniform float uK; varying vec3 vW; varying float vNah;
        #include <fog_pars_fragment>
        float netz(vec2 p, float t){ p += vec2(sin(p.y * .83 + t * .7), sin(p.x * .71 - t * .6)) * .9; float a = sin(p.x * 1.9 + t * .9) + sin(dot(p, vec2(-.8, 1.55)) - t * .7) + sin(dot(p, vec2(.95, 1.4)) + t * .5); return pow(1. - min(1., abs(a) * .72), 3.); }
        void main(){ vec3 v = normalize(vW - cameraPosition), wv = waves(vW.xz); float up = clamp(v.y, 0., 1.), auge = clamp(up + (wv.y * v.x + wv.z * v.z) * 1.6 + wv.x * 2., 0., 1.), t = uTime;
          float fern = 1. - smoothstep(8., 38., length(vW - cameraPosition)), n = (netz(vW.xz * 1.15, t) + .6 * netz(vW.zx * 2.1 + 3.7, t * 1.3)) * fern;
          vec3 c = mix(uCol * 1.15, uHell, smoothstep(.12, .95, auge)); c += uHell * n * (.28 + .5 * auge);
          gl_FragColor = vec4(c, clamp(mix(.86, .5, smoothstep(.45, .95, auge)) + n * .25, 0., 1.));
          #include <colorspace_fragment>
          #include <fog_fragment>
        }` });
    const x = new THREE.Mesh(water.geometry, m); x.frustumCulled = false; x.raycast = nix; x.renderOrder = 1; x.name = 'wasser-unten'; water.add(x); return x;
  }
  /* Himmel, Licht, Nebel und Wasser sind gerade frisch (trocken) gesetzt: das nächste Bild entscheidet neu */
  env(W) {
    this.an = false; this.gruppe.visible = false; this.lava = W.env.waterKill === true;
    if (this.unten) { this.unten.removeFromParent(); this.unten.material.dispose(); this.unten = null; }
  }
  drin(p) {
    const w = this.view.water; if (!w || this.lava) return false; const a = w.userData.area; /* wer am Weltrand taucht, hat die Kamera schon außerhalb: auch dort ist dann Wasser */ if (this.wunsch >= 0 && (p.x < a.x0 || p.x > a.x0 + a.w || p.z < a.z0 || p.z > a.z0 + a.d)) return false;
    const d = w.position.y - p.y; if (d < -.2) return false; return d + wellenHoehe(p.x, p.z) > 0;
  }
  /* Genau in der Wasserfläche schneidet die vordere Bildebene das Wasser an: dann wäre nur ein Teil des Bildes blau.
     Darum steht die Kamera beim Zeichnen immer ganz darüber oder ganz darunter. Ergebnis: so weit muss sie dafür nach oben oder unten.
     Gewechselt wird erst, wenn sie den Streifen verlassen hat, sonst würde es an der Fläche flackern. */
  linie(cam) {
    const w = this.view.water, p = cam.position, a = w && w.userData.area; if (!w || this.lava || !this.wunsch && (p.x < a.x0 || p.x > a.x0 + a.w || p.z < a.z0 || p.z > a.z0 + a.d)) { this.seite = 0; return 0; }
    const d = p.y - w.position.y - wellenHoehe(p.x, p.z), t = Math.tan(cam.fov * Math.PI / 360), m = cam.near * Math.sqrt(1 + t * t * (1 + cam.aspect * cam.aspect)) * 1.1 + .015;
    if (Math.abs(d) >= m) { this.seite = Math.sign(d); return 0; } const s = this.wunsch || this.seite || (d < 0 ? -1 : 1); this.seite = s; return s * m - d;
  }
  merke() { const v = this.view, d = this.dry, f = v.scene.fog, u = v.sky.material.uniforms; d.fog.copy(f.color); d.near = f.near; d.far = f.far; d.a.copy(u.a.value); d.b.copy(u.b.value); d.s = u.s.value; d.sun.copy(v.sun.color); d.si = v.sun.intensity; d.hemi.copy(v.hemi.color); d.ground.copy(v.hemi.groundColor); d.hi = v.hemi.intensity; }
  zurueck() { const v = this.view, d = this.dry, f = v.scene.fog, u = v.sky.material.uniforms; f.color.copy(d.fog); f.near = d.near; f.far = d.far; u.a.value.copy(d.a); u.b.value.copy(d.b); u.s.value = d.s; v.sun.color.copy(d.sun); v.sun.intensity = d.si; v.hemi.color.copy(d.hemi); v.hemi.groundColor.copy(d.ground); v.hemi.intensity = d.hi; }
  /* vor jedem Bild; cam = die Kamera, aus deren Sicht gezeichnet wird */
  frame(cam) {
    const v = this.view, rein = this.drin(cam.position);
    if (rein !== this.an) {
      this.an = rein; this.gruppe.visible = rein;
      if (rein) { this.merke(); if (!this.unten) this.unten = this.macheUnten(v.water); this.unten.visible = true; } else { this.zurueck(); if (this.unten) this.unten.visible = false; }
      const a = v.water && v.water.userData.area, x = rein ? 80 : 0; if (a) v.waterU.uArea.value.set(a.x0 - x, a.z0 - x, a.x0 + a.w + x, a.z0 + a.d + x); /* von unten gesehen reicht die Wasserfläche über den Rand hinaus */
    }
    if (!rein) return;
    const d = this.dry, p = cam.position, level = v.water.position.y, tiefe = weich((level - p.y) / 7), f = v.scene.fog, u = v.sky.material.uniforms;
    /* wie hell ist der Himmel: Tag 1, Abend etwas dunkler, Nacht und Weltraum dunkel, aber noch gut zu sehen */
    const k = clamp(.27 + .9 * (d.b.r * .21 + d.b.g * .72 + d.b.b * .07), .3, 1);
    col.copy(FLACH).lerp(TIEF, tiefe).lerp(d.b, .1).multiplyScalar(k); hell.copy(HELL).lerp(d.b, .14).multiplyScalar(k * (1 - .25 * tiefe));
    let near = 4.5, far = 56 - 8 * tiefe; if (!v.play) { const l = v.look ? p.distanceTo(v.look) : 20; near = Math.max(near, l * .5); far = Math.max(far, l * 2.4); }
    if (d.far < far) far = Math.max(d.far, 30);
    f.color.copy(col); f.near = Math.min(near, far * .45); f.far = far;
    u.b.value.copy(col); u.a.value.copy(col).lerp(hell, .6); u.s.value = 0;
    v.sun.color.copy(d.sun).lerp(SONNE, .74); v.sun.intensity = d.si * (.95 - .2 * tiefe);
    v.hemi.color.copy(d.hemi).lerp(HIMMEL, .8); v.hemi.groundColor.copy(d.ground).lerp(BODEN, .75); v.hemi.intensity = d.hi * (1.08 - .12 * tiefe);
    this.u.uCol.value.copy(col); this.u.uHell.value.copy(hell); this.u.uK.value = k; this.u.uLevel.value = level;
    if (!v.play) v.waterU.uC.value.set(Math.round((v.look || p).x), Math.round((v.look || p).z));
    this.schleier.material.uniforms.uTon.value.set(1 - (.22 + .12 * tiefe) * (.45 + .55 * k), 1 - (.05 + .08 * tiefe) * (.45 + .55 * k), 1); this.strahlen.visible = v.q > 0;
    this.bewege(cam, level);
  }
  /* Luftblasen: Lage rein aus Nummer und Zeit, in einem Kasten rund um das Blickfeld */
  bewege(cam, level) {
    const x = this.blasen, p = cam.position, few = this.view.play && this.ruhig, t = NATUR.time.value * (few ? .4 : 1), s = this.seed;
    const n = few ? 12 : this.view.q === 0 ? 30 : BLASEN; cam.getWorldDirection(dir); const l = Math.hypot(dir.x, dir.z) || 1, R = 13, H = 7;
    const cx = p.x + dir.x / l * 4.5, cz = p.z + dir.z / l * 4.5, lo = p.y + dir.y * 4 - H / 2;
    let i = 0; for (; i < n; i++) {
      const a = s[i * 4], b = s[i * 4 + 1], c = s[i * 4 + 2], e = s[i * 4 + 3], v = .35 + .55 * c;
      const bx = cx + mod(a * R - cx, R) - R / 2 + Math.sin(t * (1.3 + e) + e * 40) * .13, bz = cz + mod(b * R - cz, R) - R / 2 + Math.cos(t * (1.1 + a) + c * 40) * .13;
      const by = lo + mod(e * H + t * v - lo, H);
      /* am Rand des Kastens weich aus- und einblenden, sonst ploppen sie beim Umbrechen */
      const rand = clamp(Math.min(by - lo, lo + H - by) * .8, 0, 1) * clamp((R / 2 - Math.abs(bx - cx)) / 1.5, 0, 1) * clamp((R / 2 - Math.abs(bz - cz)) / 1.5, 0, 1);
      const g = (.045 + .17 * e * e * e + .03 * c) * clamp((level - .08 - by) / .5, 0, 1) * rand * clamp((Math.hypot(bx - p.x, by - p.y, bz - p.z) - .7) / .8, 0, 1);
      x.setMatrixAt(i, m4.makeScale(g, g, g).setPosition(bx, by, bz));
    }
    /* ein paar kommen aus der Spielfigur */
    const h = this.taucher; if (h && !h.dead && h.pos) { const oben = h.pos.y + h.half.y * 1.8 * h.size, weg = level - oben; if (weg > .15 && Math.hypot(h.pos.x - p.x, oben - p.y, h.pos.z - p.z) > 1.6) { const span = Math.min(weg, 2.6); for (let j = 0; j < (few ? 3 : SPIELER); j++) { const y = mod(t * .8 + j * span / SPIELER * (1 + .12 * (j % 3)), span), g = (.06 + .025 * (j % 3)) * Math.min(1, y * 4) * clamp((span - y) / .4, 0, 1); x.setMatrixAt(i++, m4.makeScale(g, g, g).setPosition(h.pos.x + Math.sin(t * 2.4 + j * 2) * (.07 + y * .06), oben + y, h.pos.z + Math.cos(t * 2 + j * 3) * (.07 + y * .06))); } } }
    x.count = i; x.instanceMatrix.needsUpdate = true;
  }
  dispose() { this.view.scene.remove(this.gruppe); for (const m of [this.blasen, this.strahlen, this.schleier]) { m.geometry.dispose(); m.material.dispose(); } this.blasen.dispose(); if (this.unten) { this.unten.material.dispose(); this.unten = null; } this.an = false; }
}
