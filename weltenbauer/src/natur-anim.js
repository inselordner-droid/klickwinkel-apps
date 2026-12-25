/* Natürliche Bewegung im Vertex-Shader: Pflanzen wiegen sich im Wind, Fahnen und Banner wehen; Wasser siehe view.js.
   Gesteuert von leben.js: wind, flag, wave = 0 schaltet aus, ohne dass Materialien neu übersetzt werden. */
import * as THREE from 'three';
export const NATUR = { time: { value: 0 }, wave: { value: 1 }, wind: { value: 1 }, flag: { value: 1 }, lava: { value: 0 } }; /* lava = eigene Uhr der Lava, steht mit dem Schalter „Lava fließt“ still */

/* Welche Natur-Objekte sich bewegen und wie stark: amp = Auslenkung an der Spitze (Anteil der Höhe), fl = Flattern der Blätter/Spitzen */
const PROF = {
  baum: { amp: .022, fl: .0035, sp: 3.1 },
  tot: { amp: .005, fl: .0008, sp: 2.4 },
  busch: { amp: .04, fl: .007, sp: 3.6 },
  gras: { amp: .085, fl: .016, sp: 4.2 }
};
const YES = /baum|tree|tanne|palme|birke|eiche|busch|bush|gras|grass|blume|flower|farn|fern|schilf|reed|hecke|hedge|waterplant|wasserpflanze|pflanze|plant|blatt|leaf/;
const NO = /trunk|stamm|stumpf|stump|_cut|pilz|mushroom|kakt|cact|stein|rock|fels|hex_|mountain|hill|huegel|kachel|decoration|cloud|wolke|seerose|waterlily|holz|\blog\b|zaun|fence|sprite|platform_|ground_|insel|cliff|klippe|river|fluss|water|wasserfall|terrain|tile|corner|ecke|kachel/;
/** Name der Wind-Stärke für einen Katalog-Eintrag oder null (Steine, Stämme, Pilze, Kakteen … bewegen sich nicht) */
export function windProfile(it) {
  const s = ((it.id || '') + ' ' + (it.n || '')).toLowerCase();
  if (NO.test(s) || !YES.test(s)) return null;
  const g = it.s; if (g && Math.min(g[0], g[2]) > 2.4 && g[1] < .35 * Math.max(g[0], g[2])) return null; // flache Bodenkacheln mit Gras wackeln nicht
  if (/dead|baum-tot|toter/.test(s)) return 'tot';
  if (/gras|grass|blume|flower|farn|fern|schilf|reed|waterplant|wasserpflanze/.test(s)) return 'gras';
  if (/busch|bush|hecke|hedge|pflanze|plant|blatt|leaf|setzling|baum-jung/.test(s)) return 'busch';
  return 'baum';
}

const VERT_DECL = `
uniform float uTime; uniform mat4 uRel; uniform mat3 uRelI; uniform float uH, uY0, uAmp, uFl, uSp, uOn; uniform vec3 uSp2;
`;
const VERT_MAIN = `
{
  vec4 rp = uRel * vec4(position, 1.0);
  float hn = clamp((rp.y - uY0) / uH, 0.0, 1.0);
  float w = hn * hn;
  #ifdef USE_INSTANCING
    vec3 org = (modelMatrix * instanceMatrix)[3].xyz;
  #else
    vec3 org = modelMatrix[3].xyz;
  #endif
  vec2 wd = vec2(0.8, 0.6);
  float ph = dot(org.xz, wd) * 0.32 - uTime * 0.85;
  float gust = 0.62 + 0.38 * sin(uTime * 0.31 + ph * 0.45);
  float sw = 0.55 * sin(uTime * 1.5 + ph) + 0.22 * sin(uTime * 2.35 + ph * 1.4 + 1.7) + 0.40;
  float cr = 0.3 * sin(uTime * 1.9 + ph * 0.8 + org.x * 0.5);
  vec2 lean = (wd * sw * gust + vec2(-wd.y, wd.x) * cr) * uAmp * uH * w;
  float fp = dot(rp.xyz, vec3(7.1, 5.3, 6.2));
  vec3 fl = vec3(sin(uTime * uSp + fp), 0.35 * sin(uTime * uSp * 1.3 + fp * 1.7), cos(uTime * uSp * 0.9 + fp * 1.3)) * uFl * uH * hn * (0.45 + 0.55 * gust);
  vec3 d = vec3(lean.x, -0.5 * dot(lean, lean) / max(uH * max(hn, 0.25), 0.01), lean.y) + fl;
  transformed += uRelI * d * uOn;
}
`;
/* Fahne an der Stange: je weiter weg von der Stange, desto stärker, quer zum Tuch. Banner: hängt oben fest, schwingt unten. */
const VERT_FLAG = `
{
  vec4 rp = uRel * vec4(position, 1.0);
  #ifdef USE_INSTANCING
    vec3 org = (modelMatrix * instanceMatrix)[3].xyz;
  #else
    vec3 org = modelMatrix[3].xyz;
  #endif
  float o = org.x * 0.7 + org.z * 0.9; vec3 d;
  if (uFl > 0.5) { float w = clamp((uY0 + uH - rp.y) / uH, 0.0, 1.0); d = vec3(0.0, 0.0, (0.6 * sin(uTime * 1.7 + o + rp.y / uH * 2.5) + 0.4 * sin(uTime * 2.9 + o + rp.x * 5.0)) * uAmp * uH * w * w); }
  else { vec2 q = rp.xz - uSp2.xy; float r = length(q), k = smoothstep(0.12, 1.0, r / uSp2.z) * step(uY0 + uH * 0.35, rp.y); vec2 n = r > 0.001 ? vec2(-q.y, q.x) / r : vec2(0.0); float s = (sin(uTime * 5.2 - r / uSp2.z * 5.0 + o) + 0.35 * sin(uTime * 8.3 - r / uSp2.z * 8.0 + rp.y * 3.0)) * uAmp * uSp2.z * k; d = vec3(n.x * s, abs(s) * -0.18, n.y * s); }
  transformed += uRelI * d * uOn;
}
`;
export function flagKind(it) { const s = it.id; return /\/banner[_-]/.test(s) ? 'banner' : /mittelalter\/flag_|plattform\/flag$|proc\/(checkpoint|ziel)-fahne/.test(s) ? 'fahne' : null; }
const cache = new Map();
function shaderMat(src, mesh, rel, rinv3, key, U, on, main, art) {
  const k = src.uuid + '|' + mesh.geometry.uuid + '|' + key;
  let m = cache.get(k); if (m) return m;
  m = src.clone(); m.userData = { ...m.userData, wind: key };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uTime: NATUR.time, uOn: on, uRel: { value: rel }, uRelI: { value: rinv3 } }, U);
    sh.vertexShader = VERT_DECL + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + main);
  };
  m.customProgramCacheKey = () => 'natur-' + art + '-2';
  cache.set(k, m); return m;
}
const val = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }]));
/* Alle Netze eines Objekts mit ihrer Lage im Objekt und der gemeinsamen Box */
function parts(root) {
  root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), meshes = [], box = new THREE.Box3(), b = new THREE.Box3();
  root.traverse(x => { if (!x.isMesh || x.isSkinnedMesh || x.isInstancedMesh || !x.geometry) return; if (!x.geometry.boundingBox) x.geometry.computeBoundingBox(); const rel = new THREE.Matrix4().multiplyMatrices(inv, x.matrixWorld); b.copy(x.geometry.boundingBox).applyMatrix4(rel); box.union(b); meshes.push([x, rel]); });
  return !meshes.length || box.isEmpty() ? null : { meshes, box, H: Math.max(.05, box.max.y - box.min.y) };
}
function each(P, f) { for (const [x, rel] of P.meshes) { const r3 = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().copy(rel).invert()), one = m => m.isShaderMaterial || m.isRawShaderMaterial || m.isPointsMaterial || m.isLineBasicMaterial ? m : f(m, x, rel, r3); x.material = Array.isArray(x.material) ? x.material.map(one) : one(x.material); } }
/** Lässt Fahnen und Banner wehen */
export function flagify(root, it) {
  const kind = flagKind(it), P = kind && parts(root); if (!P) return; const Y0 = P.box.min.y, H = P.H, v = new THREE.Vector3(); let px = 0, pz = 0, n = 0, R = .1;
  /* Stange = dort, wo das Modell am höchsten ist */
  if (kind === 'fahne') for (const go of [0, 1]) { for (const [x, rel] of P.meshes) { const a = x.geometry.attributes.position; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(rel); if (!go) { if (v.y > Y0 + H * .985) { px += v.x; pz += v.z; n++; } } else if (v.y > Y0 + H * .4) R = Math.max(R, Math.hypot(v.x - px, v.z - pz)); } } if (!go && n) { px /= n; pz /= n; } }
  each(P, (m, x, rel, r3) => shaderMat(m, x, rel, r3, kind, val({ uH: H, uY0: Y0, uAmp: kind === 'banner' ? .05 : .13, uFl: kind === 'banner' ? 1 : 0, uSp: 1, uSp2: new THREE.Vector3(px, pz, R) }), NATUR.flag, VERT_FLAG, 'fahne'));
}
/** Gibt Pflanzen (Bäume, Büsche, Gras, Blumen …) Wind-Materialien. root: Objekt-Knoten, it: Katalog-Eintrag */
export function windify(root, it) {
  const prof = windProfile(it), P = prof && parts(root); if (!P) return; const p = PROF[prof];
  each(P, (m, x, rel, r3) => shaderMat(m, x, rel, r3, prof + '|' + P.H.toFixed(2), val({ uH: P.H, uY0: P.box.min.y, uAmp: p.amp, uFl: p.fl, uSp: p.sp, uSp2: new THREE.Vector3() }), NATUR.wind, VERT_MAIN, 'wind'));
}
