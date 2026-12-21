/* Natürliche Bewegung beim Spielen: Pflanzen wiegen sich im Wind (Vertex-Shader), Wasser hat Wellen (siehe view.js).
   Nur im Spiel aktiv – im Editor bleiben alle Materialien unverändert. */
import * as THREE from 'three';
export const NATUR = { time: { value: 0 } };
/** Jedes Bild beim Spielen: Zeit in Sekunden */
export function natureTick(t) { NATUR.time.value = t; }

/* Welche Natur-Objekte sich bewegen und wie stark: amp = Auslenkung an der Spitze (Anteil der Höhe), fl = Flattern der Blätter/Spitzen */
const PROF = {
  baum: { amp: .022, fl: .0035, sp: 3.1 },
  tot: { amp: .005, fl: .0008, sp: 2.4 },
  busch: { amp: .04, fl: .007, sp: 3.6 },
  gras: { amp: .085, fl: .016, sp: 4.2 }
};
const YES = /baum|tree|tanne|palme|birke|eiche|busch|bush|gras|grass|blume|flower|farn|fern|schilf|reed|hecke|hedge|waterplant|wasserpflanze|pflanze|plant|blatt|leaf/;
const NO = /trunk|stamm|stumpf|stump|_cut|pilz|mushroom|kakt|cact|stein|rock|fels|hex_|mountain|hill|huegel|kachel|decoration|cloud|wolke|seerose|waterlily|holz|\blog\b|zaun|fence|sprite/;
/** Name der Wind-Stärke für einen Katalog-Eintrag oder null (Steine, Stämme, Pilze, Kakteen … bewegen sich nicht) */
export function windProfile(it) {
  const s = ((it.id || '') + ' ' + (it.n || '')).toLowerCase();
  if (NO.test(s) || !YES.test(s)) return null;
  if (/dead|baum-tot|toter/.test(s)) return 'tot';
  if (/gras|grass|blume|flower|farn|fern|schilf|reed|waterplant|wasserpflanze/.test(s)) return 'gras';
  if (/busch|bush|hecke|hedge|pflanze|plant|blatt|leaf|setzling|baum-jung/.test(s)) return 'busch';
  return 'baum';
}

const VERT_DECL = `
uniform float uTime; uniform mat4 uRel; uniform mat3 uRelI; uniform float uH, uY0, uAmp, uFl, uSp;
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
  transformed += uRelI * d;
}
`;
const cache = new Map();
function windMat(src, mesh, rel, rinv3, H, Y0, p, prof) {
  const k = src.uuid + '|' + mesh.geometry.uuid + '|' + prof;
  let m = cache.get(k); if (m) return m;
  m = src.clone(); m.userData = { ...m.userData, wind: prof };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uTime: NATUR.time, uRel: { value: rel }, uRelI: { value: rinv3 }, uH: { value: H }, uY0: { value: Y0 }, uAmp: { value: p.amp }, uFl: { value: p.fl }, uSp: { value: p.sp } });
    sh.vertexShader = VERT_DECL + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERT_MAIN);
  };
  m.customProgramCacheKey = () => 'natur-wind-1';
  cache.set(k, m); return m;
}
/** Gibt Pflanzen (Bäume, Büsche, Gras, Blumen …) Wind-Materialien. root: Objekt-Knoten, it: Katalog-Eintrag */
export function windify(root, it) {
  const prof = windProfile(it); if (!prof) return; const p = PROF[prof];
  root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), meshes = [], box = new THREE.Box3(), b = new THREE.Box3();
  root.traverse(x => { if (!x.isMesh || x.isSkinnedMesh || x.isInstancedMesh || !x.geometry) return; if (!x.geometry.boundingBox) x.geometry.computeBoundingBox(); const rel = new THREE.Matrix4().multiplyMatrices(inv, x.matrixWorld); b.copy(x.geometry.boundingBox).applyMatrix4(rel); box.union(b); meshes.push([x, rel]); });
  if (!meshes.length || box.isEmpty()) return; const H = Math.max(.05, box.max.y - box.min.y), Y0 = box.min.y;
  for (const [x, rel] of meshes) {
    const rinv3 = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().copy(rel).invert());
    const one = m => m.isShaderMaterial || m.isRawShaderMaterial || m.isPointsMaterial || m.isLineBasicMaterial ? m : windMat(m, x, rel, rinv3, H, Y0, p, prof + '|' + H.toFixed(2));
    x.material = Array.isArray(x.material) ? x.material.map(one) : one(x.material);
  }
}
