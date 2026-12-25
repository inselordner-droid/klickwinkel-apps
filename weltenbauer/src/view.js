/* Gemeinsame 3D-Bühne für Bauen und Spielen: Himmel, Licht, Gelände, Wasser, Qualitätsstufen */
import * as THREE from 'three';
import { SKIES } from './world.js';
import { Terrain } from './terrain.js';
import { Settings } from './store.js';
import { NATUR } from './natur-anim.js';
import { lavaWasser, lavaTextur } from './boden.js';
import { Unterwasser } from './unterwasser.js';
/* Wasser: rund um den Betrachter liegt ein feines Netz mit echten Wellen, weiter weg bleibt die Fläche glatt und nur das Licht spielt
   (Normalen je Bildpunkt aus denselben drei Sinuswellen, in Welt-Koordinaten und daher nahtlos). So bleibt es bei jeder Weltgröße gleich schnell.
   NATUR.wave = 0 schaltet die Wellen aus, ohne neu zu übersetzen. Lava ist langsamer und glüht. */
const FEIN = 56;
function waterGeo() { const L = [-2000]; for (let i = -FEIN; i <= FEIN; i++) L.push(i); L.push(2000); const n = L.length, p = new Float32Array(n * n * 3), ix = []; let k = 0; for (const z of L) for (const x of L) { p[k] = x; p[k + 2] = z; k += 3; } for (let z = 0; z < n - 1; z++) for (let x = 0; x < n - 1; x++) { const a = z * n + x; ix.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * n * 3).fill(1).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(ix); return g; }
const WAVES = `uniform float uTime, uSp, uAmp, uWave;
vec3 wave(vec2 d, float k, float a, float o, vec2 p) { float ph = dot(d, p) * k - sqrt(9.8 * k) * .6 * uSp * uTime + o; return vec3(a * sin(ph), d * (a * k * cos(ph))); }
vec3 waves(vec2 p) { return (wave(normalize(vec2(1., .3)), .70, .045, 0., p) + wave(normalize(vec2(-.4, 1.)), 1.14, .03, 1.7, p) + wave(normalize(vec2(.7, .7)), 2.4, .017, 4.1, p)) * uAmp * uWave; }
`;
function waveMat(m, lava, U) {
  if (lava) { const t = lavaTextur(); m.userData.lav = t; m.addEventListener('dispose', () => t.dispose()); }
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, { uTime: lava ? NATUR.lava : NATUR.time, uWave: lava ? { value: 1 } : NATUR.wave, uSp: { value: lava ? .35 : 1 }, uAmp: { value: lava ? .6 : 1 }, uLava: { value: lava ? 1 : 0 } });
    sh.vertexShader = WAVES + 'uniform vec2 uC; uniform vec4 uArea; varying vec2 vWp;\n' + sh.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position; vWp = clamp(uC + position.xz, uArea.xy, uArea.zw); transformed.xz = vWp; transformed.y = waves(vWp).x * (1. - smoothstep(${(FEIN * .6).toFixed(1)}, ${(FEIN - 2).toFixed(1)}, length(vWp - uC)));`);
    sh.fragmentShader = WAVES + 'uniform float uLava; varying vec2 vWp; vec3 wv; float wNah;\n' + sh.fragmentShader.replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
wv = waves(vWp); wNah = 1. - smoothstep(60., 260., vViewPosition.z); normal = normalize((viewMatrix * vec4(-wv.y * wNah, 1., -wv.z * wNah, 0.)).xyz);`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance *= 1. + uLava * uWave * (.3 * sin(uTime * 1.3) + .12 * sin(uTime * 2.9 + 1.) + .1 * sin(uTime * .7 + wv.x * 20.));
diffuseColor.rgb *= 1. + wv.x * (1. + 2.2 * wNah);`);
    if (lava) lavaWasser(sh, m.userData.lav);
  };
  m.customProgramCacheKey = () => lava ? 'natur-lava-3' : 'natur-wasser-2';
}
export class View {
  constructor(host) {
    this.host = host; const r = this.r = new THREE.WebGLRenderer({ antialias: (devicePixelRatio || 1) < 2, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.shadowMap.type = THREE.PCFShadowMap; r.domElement.className = 'cv'; host.prepend(r.domElement);
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(55, 1, .1, 900);
    this.sun = new THREE.DirectionalLight('#fff', 2); this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .04; this.hemi = new THREE.HemisphereLight('#fff', '#8a7a6a', 1); this.scene.add(this.sun, this.sun.target, this.hemi);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(700, 24, 14), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, s: { value: 0 } },
      vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 a,b;uniform float s;varying vec3 v;float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
        void main(){float t=smoothstep(-.08,.55,v.y);vec3 c=mix(b,a,t);if(s>.5){vec3 g=floor(normalize(v)*90.);float k=step(.9965,h(g));vec3 f=fract(normalize(v)*90.)-.5;c+=k*smoothstep(.45,.0,length(f))*smoothstep(-.05,.2,v.y);}gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        }` })); this.sky.frustumCulled = false; this.sky.renderOrder = -10; this.scene.add(this.sky);
    this.terrain = null; this.water = null; this.level = Settings.get('quali', 'auto'); this.auto = this.level === 'auto'; this.q = this.level === 'niedrig' ? 0 : this.level === 'hoch' ? 3 : (matchMedia('(pointer:coarse)').matches ? 2 : 3); this.applyQ(); this.ft = []; this.off = false;
    this.uw = new Unterwasser(this, WAVES, FEIN);
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(host); this.resize();
  }
  applyQ() { if (this.terrain) this.terrain.setQ(this.q); const q = this.q, pr = Math.min(devicePixelRatio || 1, [.75, 1, 1.5, 2][q]); this.r.setPixelRatio(pr); const sh = q >= 2; if (this.r.shadowMap.enabled !== sh) { this.r.shadowMap.enabled = sh; this.sun.castShadow = sh; this.scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); } this.sun.castShadow = sh; const s = q >= 3 ? 2048 : 1024; if (this.sun.shadow.mapSize.x !== s) { this.sun.shadow.mapSize.set(s, s); if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; } } this.resize(); }
  /* schwache Geräte: automatisch eine Stufe herunter, wenn es dauerhaft ruckelt */
  tune(dt) { if (!this.auto || this.q === 0 || dt > .25) return; this.ft.push(dt); if (this.ft.length < 90) return; const a = this.ft.slice().sort((x, y) => x - y)[60]; this.ft = []; if (a > 1 / 34) { this.q--; this.applyQ(); } }
  resize() { const w = Math.max(1, this.host.clientWidth), h = Math.max(1, this.host.clientHeight); if (!w || !h) return; this.w = w; this.h = h; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.dirty = true; }
  env(W, play) {
    const e = W.env, s = SKIES[e.sky] || SKIES.tag, u = this.sky.material.uniforms; u.a.value.set(s.top); u.b.value.set(s.bot); u.s.value = s.stars ? 1 : 0;
    this.sun.color.set(s.sun); this.sun.intensity = s.si; this.hemi.color.set(s.bot).lerp(new THREE.Color('#fff'), .5); this.hemi.groundColor.set(s.stars ? '#3a3a55' : '#9b8a78'); this.hemi.intensity = s.hi;
    const big = Math.max(W.area.w, W.area.d), far = e.fog ? (play ? 130 / e.fog : Math.max(420, big * 3.2)) : 3000; this.cam.far = play ? (e.fog ? Math.min(900, Math.max(180, far * 1.3)) : 900) : Math.max(900, big * 3.2); this.cam.updateProjectionMatrix(); this.play = !!play; this.scene.fog = new THREE.Fog(s.fog, far * .35, far); this.dirty = true;
    if (this.water) { this.scene.remove(this.water); this.water.geometry.dispose(); this.water.material.dispose(); this.water = null; }
    if (e.water != null) { const a = W.area, lava = e.waterKill === true; const mat = new THREE.MeshStandardMaterial({ color: lava ? '#F0592B' : '#3FA9E0', emissive: lava ? '#C23A10' : '#000', transparent: true, opacity: lava ? .95 : .68, roughness: .25, depthWrite: false }); this.waterU = { uC: { value: new THREE.Vector2() }, uArea: { value: new THREE.Vector4(a.x0, a.z0, a.x0 + a.w, a.z0 + a.d) } }; waveMat(mat, lava, this.waterU); this.water = new THREE.Mesh(waterGeo(), mat); this.water.frustumCulled = false; this.water.raycast = () => { }; this.water.position.y = e.water; this.water.userData.area = a; this.water.name = 'water'; this.scene.add(this.water); }
    this.uw.env(W);
  }
  ground(W) { if (!this.terrain) { this.terrain = new Terrain(W); this.scene.add(this.terrain.group); } else this.terrain.rebuild(W); this.terrain.setQ(this.q); this.dirty = true; }
  sunAt(p, r = 30) { const s = this.sun, c = s.shadow.camera; s.target.position.copy(p); s.position.set(p.x + 26, p.y + 48, p.z + 20); if (c.right !== r) { c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.near = 1; c.far = 140; c.updateProjectionMatrix(); } }
  render() { const wl = this.uw.linie(this.cam); this.cam.position.y += wl; this.sky.position.copy(this.cam.position); this.sky.scale.setScalar(Math.min(1, this.cam.far / 800)); if (this.water) { const p = this.look || this.cam.position; this.waterU.uC.value.set(Math.round(p.x), Math.round(p.z)); } this.uw.frame(this.cam); this.r.render(this.scene, this.cam); this.cam.position.y -= wl; this.dirty = false; }
  shot(w = 480, h = 320) { this.render(); const c = document.createElement('canvas'); c.width = w; c.height = h; const s = this.r.domElement, k = Math.max(w / s.width, h / s.height); c.getContext('2d').drawImage(s, (w - s.width * k) / 2, (h - s.height * k) / 2, s.width * k, s.height * k); return c.toDataURL('image/jpeg', .72); }
  dispose() { this.ro.disconnect(); this.uw.dispose(); this.terrain && this.terrain.dispose(); this.sky.geometry.dispose(); this.sky.material.dispose(); this.r.dispose(); this.r.forceContextLoss(); this.r.domElement.remove(); this.off = true; }
}
