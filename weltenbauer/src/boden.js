/* Darstellung des Bodens: Muster je Bodenart (boden-muster.js) als Textur-Stapel, weiche unregelmäßige Übergänge, fließende Lava.
   Das Gelände (terrain.js) hält je View ein Boden-Objekt: Nummern der vier Ecken eines 1-m-Feldes stehen gepackt in einem Bildpunkt von uBid,
   der Shader holt sie ungemischt (texelFetch) und mischt erst die fertigen Farben. Beim Ausbreiten im Spiel (lava.js) kommt uBmix dazu: je Eckpunkt Ziel und Fortschritt.
   Eckpunktfarben bleiben im Gelände erhalten, die braucht nur noch die AR-Datei. */
import * as THREE from 'three';
import { GROUNDS, LAVA, KALT } from './world.js';
import { NATUR } from './natur-anim.js';
import { S, ebene, artVon, lavaDaten } from './boden-muster.js';

export const GLUT = new Set([LAVA, KALT]);
const N = GROUNDS.length, stapel = new Uint8Array(N * S * S * 4), da = new Set();
const lege = i => { if (!da.has(i)) { da.add(i); stapel.set(ebene(i), i * S * S * 4); } };
const nr = i => i < N ? i : 0; /* Welt aus einer neueren Fassung: unbekannter Boden wird Wiese */
const wert = i => new THREE.Vector2(1 / artVon(i).m, i === LAVA ? 0 : 1);
export function lavaTextur() { const t = new THREE.DataTexture(lavaDaten(), S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }

/* Lavabild in Weltmetern: dunkle zähe Schollen, dazwischen fließende Adern. rgb = Farbe, a = Leuchten. fl = Gefälle (Lava fließt bergab). */
export const LAVA_GLSL = `uniform sampler2D uLav; uniform float uLavaT;
vec4 lavaBild(vec2 p, vec2 dx, vec2 dy, vec2 fl) {
  float t = uLavaT, k = .1; vec2 n = textureGrad(uLav, p * .028 + t * vec2(.0022, -.0016), dx * .028, dy * .028).ga - .5;
  vec2 q = p + n * 1.5 + t * vec2(.06, .04), v = fl * 5.; float a = fract(t * .11), b = fract(t * .11 + .5);
  vec4 s = mix(textureGrad(uLav, (q - v * (a - .5)) * k, dx * k, dy * k), textureGrad(uLav, (q - v * (b - .5)) * k, dx * k, dy * k), abs(a * 2. - 1.));
  float fein = textureGrad(uLav, p * .16 - t * vec2(.018, .026) + n * .25, dx * .16, dy * .16).g, puls = .5 + .5 * sin(t * 1.1 + n.x * 8. + p.x * .3);
  float d = s.r + (fein - .5) * .42 - (n.y + .02) * .5 - puls * .06, ader = 1. - smoothstep(.07, .27, d), kern = 1. - smoothstep(-.30, .06, d + (.5 - fein) * .35);
  vec3 kruste = mix(vec3(.050, .015, .013), vec3(.15, .032, .017), fein * .7 + s.b * .35) * (.75 + .6 * smoothstep(.45, .95, s.r));
  vec3 heiss = mix(vec3(.80, .075, .008), vec3(1., .235, .015), smoothstep(.35, 1., ader)); heiss = mix(heiss, vec3(1., .66, .10), kern * (.55 + .4 * puls));
  float rand = (1. - smoothstep(.22, .50, d)) * .42; vec3 c = mix(kruste + vec3(.5, .05, .005) * rand, heiss, ader); return vec4(c, clamp(ader + rand * .8 + .12, 0., 1.)); }
`;
const KOPF = `uniform highp sampler2D uBid; uniform highp sampler2D uBmix; uniform highp sampler2DArray uBtex; uniform vec4 uBfeld; uniform vec2 uBi[${N}]; uniform float uMisch;
varying vec3 vBw; varying vec3 vBn; vec3 bGlut; vec2 bX, bY, bFl, bS, bSx, bSy; float bSteil;
${LAVA_GLSL}
vec4 bHol(int i) {
  if (i == ${LAVA}) return lavaBild(vBw.xz, bX, bY, bFl);
  vec2 e = uBi[i]; float l = float(i); vec4 c = textureGrad(uBtex, vec3(vBw.xz * e.x, l), bX * e.x, bY * e.x);
  #if BODEN_Q > 0
    if (bSteil > .01) c = mix(c, textureGrad(uBtex, vec3(bS * e.x, l), bSx * e.x, bSy * e.x), bSteil);
  #endif
  if (i == ${KALT}) c.a *= .8 + .2 * sin(uLavaT * .9 + vBw.x * .6 + vBw.z * .45);
  return c; }
vec3 bodenFarbe() {
  vec2 p = vBw.xz; bX = dFdx(p); bY = dFdy(p); vec3 n = normalize(vBn); bFl = n.xz * 1.6; float gross = .5; vec2 pw = p;
  #if BODEN_Q > 0
    bSteil = 1. - smoothstep(.52, .70, n.y); { vec2 a = vec2(vBw.z, -vBw.y), b = vec2(vBw.x, -vBw.y); vec2 ax = dFdx(a), ay = dFdy(a), bx = dFdx(b), by = dFdy(b); bool sx = abs(n.x) > abs(n.z); bS = sx ? a : b; bSx = sx ? ax : bx; bSy = sx ? ay : by; }
    gross = texture2D(uLav, p * .017).g; pw += (texture2D(uLav, p * .19).ga - .5) * .62;
  #endif
  vec2 q = clamp(pw - uBfeld.xy, vec2(0.), uBfeld.zw - .002); ivec2 z = ivec2(q); vec2 f = q - vec2(z); vec4 r = texelFetch(uBid, z, 0) * 255. + .5; ivec4 id = ivec4(r);
  vec4 c; bGlut = vec3(0.); vec4 m = vec4(0.); ivec4 zi = id;
  if (uMisch > .5) { vec4 a = texelFetch(uBmix, z, 0), b = texelFetch(uBmix, z + ivec2(1, 0), 0), d = texelFetch(uBmix, z + ivec2(0, 1), 0), e = texelFetch(uBmix, z + ivec2(1, 1), 0); m = vec4(a.g, b.g, d.g, e.g); zi = ivec4(vec4(a.r, b.r, d.r, e.r) * 255. + .5); }
  bool misch = m.x + m.y + m.z + m.w > .001;
  if (!misch && id.x == id.y && id.x == id.z && id.x == id.w) c = bHol(id.x);
  else {
    vec4 w = vec4((1. - f.x) * (1. - f.y), f.x * (1. - f.y), (1. - f.x) * f.y, f.x * f.y); int ids[8]; float ws[8]; int k = misch ? 8 : 4;
    ids[0] = id.x; ids[1] = id.y; ids[2] = id.z; ids[3] = id.w; ids[4] = zi.x; ids[5] = zi.y; ids[6] = zi.z; ids[7] = zi.w; vec4 u = w * (1. - m), v = w * m; ws[0] = u.x; ws[1] = u.y; ws[2] = u.z; ws[3] = u.w; ws[4] = v.x; ws[5] = v.y; ws[6] = v.z; ws[7] = v.w;
    float sum = 0., lw = 0., la = 0.; c = vec4(0.);
    for (int i = 0; i < k; i++) { float s = ws[i]; if (s < .0005) continue; int g = ids[i]; for (int j = i + 1; j < k; j++) if (ids[j] == g) { s += ws[j]; ws[j] = 0.; }
      vec4 a = bHol(g); float b = s * (.55 + sqrt(dot(a.rgb, vec3(.3, .5, .2)))); b *= b; b *= b; b *= b; if (g == ${LAVA}) { lw = s; la = b; } else a.a *= uBi[g].y; c += a * b; sum += b; }
    c /= sum;
    /* Rand der Lava: der Nachbarboden ist angekohlt und wird von der Glut angestrahlt */
    if (lw > 0.) { float aussen = 1. - la / sum, nah = smoothstep(.02, .5, lw) * aussen; c.rgb = mix(c.rgb, c.rgb * vec3(.34, .22, .2), nah * .85); bGlut = vec3(1., .2, .02) * (nah * nah * .75 + smoothstep(0., .35, lw) * aussen * .1) * (.85 + .15 * sin(uLavaT * 1.3 + p.x * .4)); }
  }
  float hang = .985 - (1. - n.y) * .3, l = mix(hang * (.94 + .12 * gross), 1., c.a); bGlut += c.rgb * c.a; return c.rgb * l * (1. - c.a * .85); }
`;
export class Boden {
  constructor() {
    this.tex = new THREE.DataArrayTexture(stapel, S, S, N); Object.assign(this.tex, { colorSpace: THREE.SRGBColorSpace, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 4 }); this.drin = new Set();
    this.lav = lavaTextur(); this.leer = new THREE.DataTexture(new Uint8Array(4), 1, 1); this.leer.needsUpdate = true; this.q = 1;
    this.U = { uBid: { value: null }, uBmix: { value: this.leer }, uMisch: { value: 0 }, uBtex: { value: this.tex }, uLav: { value: this.lav }, uLavaT: NATUR.lava, uBfeld: { value: new THREE.Vector4() }, uBi: { value: GROUNDS.map((_, i) => wert(i)) } };
    const m = this.mat = new THREE.MeshLambertMaterial(); m.defines = { BODEN_Q: 1 };
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, this.U); sh.vertexShader = 'varying vec3 vBw; varying vec3 vBn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBw = (modelMatrix * vec4(position, 1.)).xyz; vBn = normal;');
      sh.fragmentShader = KOPF + sh.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb = bodenFarbe();').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += bGlut;');
    };
    m.customProgramCacheKey = () => 'boden-1';
  }
  setQ(q) { const n = q > 0 ? 1 : 0; if (n === this.q) return; this.q = n; this.mat.defines.BODEN_Q = n; this.mat.needsUpdate = true; }
  /* Muster dieser Böden bereitstellen (nur, was noch fehlt) */
  brauche(ids) { for (const i of ids) if (i < N && !this.drin.has(i)) { this.drin.add(i); if (i === LAVA) continue; lege(i); this.tex.addLayerUpdate(i); this.tex.needsUpdate = true; } }
  /* neue Größe */
  feld(w, d, x0, z0) { if (this.id) this.id.dispose(); this.w = w; this.d = d; this.id = new THREE.DataTexture(new Uint8Array(w * d * 4), w, d); this.U.uBid.value = this.id; this.U.uBfeld.value.set(x0, z0, w, d); this.mischAus(); }
  /* Eckpunkte x1…x2, z1…z2 haben sich geändert */
  nummern(c, x1, z1, x2, z2) {
    const { w, d } = this, s = w + 1, D = this.id.image.data, neu = new Set(), a = Math.max(0, x1 - 1), b = Math.min(w - 1, x2), e = Math.max(0, z1 - 1), f = Math.min(d - 1, z2); let alt = -1; if (a > b || e > f) return;
    for (let z = e; z <= f; z++) for (let x = a, i = z * s + a, j = (z * w + a) * 4; x <= b; x++, i++, j += 4) { const v = nr(c[i]); D[j] = v; D[j + 1] = nr(c[i + 1]); D[j + 2] = nr(c[i + s]); D[j + 3] = nr(c[i + s + 1]); if (v !== alt) neu.add(alt = v); if (x === b || z === f) { neu.add(c[i + 1]); neu.add(c[i + s]); neu.add(c[i + s + 1]); } }
    zeilen(this.id, w, a, e, b, f, d); this.brauche(neu);
  }
  /* zweite Lage zum weichen Ausbreiten: je Eckpunkt Ziel und Fortschritt */
  mischAn() { if (!this.mix) { this.mix = new THREE.DataTexture(new Uint8Array((this.w + 1) * (this.d + 1) * 4), this.w + 1, this.d + 1); this.mix.needsUpdate = true; this.U.uBmix.value = this.mix; } this.U.uMisch.value = 1; return this.mix.image.data; }
  mischNeu(x1, z1, x2, z2) { zeilen(this.mix, this.w + 1, x1, z1, x2, z2, this.d + 1); }
  mischPause() { this.U.uMisch.value = 0; }
  mischAus() { if (this.mix) this.mix.dispose(); this.mix = null; this.U.uBmix.value = this.leer; this.U.uMisch.value = 0; }
  dispose() { this.mischAus(); for (const t of [this.id, this.tex, this.lav, this.leer]) t && t.dispose(); this.mat.dispose(); }
}
/* nur die geänderten Zeilen hochladen; bei großen Flächen (oder vor dem ersten Mal) alles. „oft“ zählt, was noch wartet. */
function zeilen(t, w, x1, z1, x2, z2, h) { const n = z2 - z1 + 1; if (!t.version || t.ganz || n > 160 || t.updateRanges.length + n > 400) { t.clearUpdateRanges(); t.ganz = true; t.onUpdate = () => { t.ganz = false; }; } else for (let z = z1; z <= z2; z++) t.addUpdateRange((z * w + x1) * 4, (x2 - x1 + 1) * 4); t.needsUpdate = true; void h; }

/* Wasserfläche als Lava (view.js waveMat): dasselbe Bild wie der Lavaboden */
export function lavaWasser(sh, tex) { Object.assign(sh.uniforms, { uLav: { value: tex }, uLavaT: NATUR.lava }); sh.fragmentShader = LAVA_GLSL + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nvec4 lb = lavaBild(vWp, dFdx(vWp), dFdy(vWp), vec2(0.)); diffuseColor.rgb = lb.rgb * (1. - lb.a * .85);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance = lb.rgb * lb.a;'); }
