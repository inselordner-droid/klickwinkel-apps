// Importer: beliebige 3D-Dateien (auch Zip) → ein sauberes GLB für die Spielwelt.
// Vertrag (ARCHITEKTUR.md): importModel(files, {onProgress}) → { glb, name, size:[w,h,d], tri, warn[], format }
// Wirft Error mit verständlicher deutscher Meldung. Fragt nie das Netz an.
//
// Zusätzliche Felder im Ergebnis: tex (Anzahl Texturen), anim (Anzahl Animationen), teile (Anzahl Meshes), bytes.
//
// Achsen: three.js/glTF = Y oben, +Z vorne, 1 Einheit = 1 m.
//  - STL, PLY, 3MF, AMF, VOX, 3DS, MD2 kommen meist aus Z-oben-Programmen → um −90° um X gedreht (Z → Y).
//  - OBJ, FBX, DAE, GLB, USD, WRL, LWO, OFF liefern die Loader bereits Y-oben (FBX/DAE/USD rechnen selbst um).
import * as THREE from 'three';
import { FORMATE, FORMATE_ACCEPT, FORMATE_TEXT, NICHT_DIREKT, endung, nichtDirekt, unbekanntText } from './import-formate.js';
import { sammleDateien, baueAufloeser, BILD_ENDUNGEN } from './import-files.js';
import { zaehleDreiecke, teileVon, fuegeNachMaterialZusammen, vereinfacheTeil } from './import-geo.js';
import { baueMaterialien } from './import-mat.js';

export { FORMATE, FORMATE_ACCEPT, FORMATE_TEXT, NICHT_DIREKT };

/** Einstellungen: Pfad der Draco-Decoder-Dateien (draco_wasm_wrapper.js, draco_decoder.wasm, draco_decoder.js). */
export const einstellungen = { dracoPfad: 'app/draco/' };

const GRENZE_RIESIG = 2_000_000;
const GRENZE_WARN = 50_000;
const GRENZE_STARK = 200_000;
const GRENZE_VEREINFACHEN = 100_000;
const MERGE_AB_MESHES = 20;
const ZEITLIMIT_MS = 150_000;

const Z_OBEN = new Set(['.stl', '.ply', '.3mf', '.amf', '.vox', '.3ds', '.md2']);

const de = (n, d = 2) => n.toLocaleString('de-DE', { maximumFractionDigits: d });

function fehler(text, technisch) {
  const e = new Error(text);
  e.__de = true; // Text ist schon deutsch und kindgerecht
  if (technisch) e.technisch = String((technisch && technisch.message) || technisch);
  return e;
}

// ---------------------------------------------------------------- Lader-Hilfen

/** LoadingManager, der auch bei Fehlern nicht hängt: zählt offene Dinge selbst. */
function baueManager(aufloeser) {
  const m = new THREE.LoadingManager();
  m.setURLModifier(aufloeser.modifier);
  let offen = 0;
  let wartende = [];
  const pruefe = () => { if (offen <= 0) { const w = wartende; wartende = []; w.forEach((f) => f()); } };
  const s = m.itemStart.bind(m), e = m.itemEnd.bind(m), er = m.itemError.bind(m);
  m.itemStart = (u) => { offen++; s(u); };
  m.itemEnd = (u) => { offen--; e(u); pruefe(); };
  m.itemError = (u) => { offen--; er(u); pruefe(); };
  m.fertig = () => new Promise((res) => { if (offen <= 0) res(); else wartende.push(res); });
  return m;
}

async function ladeMitTimeout(promise, ms, text) {
  let t;
  const limit = new Promise((_, rej) => { t = setTimeout(() => rej(fehler(text)), ms); });
  try { return await Promise.race([promise, limit]); } finally { clearTimeout(t); }
}

function ersteDatei(eintraege, ext) {
  const liste = eintraege.filter((e) => endung(e.name) === ext);
  liste.sort((a, b) => b.groesse - a.groesse);
  return liste[0] || null;
}

const dekodiere = (buf) => new TextDecoder('utf-8').decode(buf);

function standardMaterial(farbe = 0xb8b8b8) {
  return new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.8, metalness: 0, side: THREE.DoubleSide });
}

function geometrieZuGruppe(geo, material) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(geo, material));
  return g;
}

// ---------------------------------------------------------------- die Loader je Format
// Jeder gibt { objekt, animationen } zurück. k = Kontext.

async function ladeGltf(k) {
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const loader = new GLTFLoader(k.manager);
  const { MeshoptDecoder } = await import('three/addons/libs/meshopt_decoder.module.js');
  loader.setMeshoptDecoder(MeshoptDecoder);
  let draco = null;
  const roh = k.ext === '.gltf' ? dekodiere(k.buf) : null;
  const kopf = roh || dekodiere(k.buf.slice(0, Math.min(k.buf.byteLength, 1 << 20)));
  if (/KHR_texture_basisu/.test(kopf)) {
    throw fehler('Dieses Modell benutzt KTX2-Texturen (Basis Universal). Die kann ich noch nicht lesen. Exportiere es noch einmal mit normalen PNG- oder JPEG-Bildern (in Blender ist das die Voreinstellung).');
  }
  if (/KHR_draco_mesh_compression/.test(kopf)) {
    const { DRACOLoader } = await import('three/addons/loaders/DRACOLoader.js');
    draco = new DRACOLoader();
    let pfad = einstellungen.dracoPfad;
    try { pfad = new URL(pfad, (typeof document !== 'undefined' && document.baseURI) || self.location.href).href; } catch (e) { /* so lassen */ }
    draco.setDecoderPath(pfad);
    draco.setDecoderConfig({ type: 'wasm' });
    loader.setDRACOLoader(draco);
  }
  try {
    const gltf = await loader.parseAsync(roh !== null ? roh : k.buf, '');
    return { objekt: gltf.scene, animationen: gltf.animations || [] };
  } catch (e) {
    if (draco && /draco|decoder|fetch|failed|load/i.test(String(e && e.message))) {
      throw fehler('Dieses Modell ist mit Draco komprimiert und der Draco-Decoder wurde nicht gefunden. Exportiere es ohne „Komprimierung" (in Blender: glTF-Export → Komprimierung aus).', e);
    }
    throw e;
  } finally {
    if (draco) draco.dispose();
  }
}

async function ladeObj(k) {
  const { OBJLoader } = await import('three/addons/loaders/OBJLoader.js');
  const text = dekodiere(k.buf);
  const loader = new OBJLoader(k.manager);
  let mtlGefunden = false;
  const m = /^\s*mtllib\s+(.+?)\s*$/m.exec(text);
  let mtlEintrag = m ? k.aufloeser.finde(m[1]) : null;
  if (!mtlEintrag) mtlEintrag = ersteDatei(k.eintraege, '.mtl');
  if (mtlEintrag) {
    const { MTLLoader } = await import('three/addons/loaders/MTLLoader.js');
    const ml = new MTLLoader(k.manager);
    const mats = ml.parse(dekodiere(await mtlEintrag.holeBuffer()), '');
    mats.preload();
    loader.setMaterials(mats);
    mtlGefunden = true;
  } else if (m) {
    k.warn(`Die Material-Datei ${m[1]} fehlt – das Modell bekommt eine graue Farbe. Lade die .mtl-Datei mit hoch (oder alles als Zip).`);
  }
  const obj = loader.parse(text);
  if (!mtlGefunden) {
    obj.traverse((o) => { if (o.isMesh) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach((mm) => { if (mm && !mm.map && mm.color && mm.color.getHex() === 0xffffff) mm.color.setHex(0xbfbfbf); }); } });
  }
  return { objekt: obj, animationen: [] };
}

async function ladeFbx(k) {
  const { FBXLoader } = await import('three/addons/loaders/FBXLoader.js');
  const loader = new FBXLoader(k.manager);
  const obj = loader.parse(k.buf, '');
  return { objekt: obj, animationen: obj.animations || [] };
}

async function ladeDae(k) {
  const { ColladaLoader } = await import('three/addons/loaders/ColladaLoader.js');
  const r = new ColladaLoader(k.manager).parse(dekodiere(k.buf), '');
  if (!r || !r.scene) throw fehler('Die Collada-Datei enthält kein Modell.');
  return { objekt: r.scene, animationen: r.animations || [] };
}

async function ladeStl(k) {
  const { STLLoader } = await import('three/addons/loaders/STLLoader.js');
  const geo = new STLLoader().parse(k.buf);
  const mat = standardMaterial();
  if (geo.hasColors) { mat.vertexColors = true; mat.color.setHex(0xffffff); }
  return { objekt: geometrieZuGruppe(geo, mat), animationen: [] };
}

async function ladePly(k) {
  const { PLYLoader } = await import('three/addons/loaders/PLYLoader.js');
  const geo = new PLYLoader().parse(k.buf);
  // PLYLoader gibt für Dateien ohne Flächen keinen Index zurück → Punktwolke
  if (!geo.index) throw fehler('Diese PLY-Datei ist eine Punktwolke ohne Flächen (nur einzelne Punkte). Daraus kann ich kein Modell bauen. Wandle sie in einem Programm wie MeshLab oder Blender in ein Flächenmodell um.');
  const mat = standardMaterial();
  if (geo.attributes.color) { mat.vertexColors = true; mat.color.setHex(0xffffff); }
  return { objekt: geometrieZuGruppe(geo, mat), animationen: [] };
}

async function ladeOff(k) {
  const zeilen = dekodiere(k.buf).split(/\r?\n/).map((z) => z.replace(/#.*/, '').trim()).filter(Boolean);
  if (!zeilen.length || !/^C?OFF/i.test(zeilen[0])) throw fehler('Das ist keine gültige OFF-Datei.');
  let i = 0;
  let kopf = zeilen[i].replace(/^C?N?OFF/i, '').trim();
  const mitFarbe = /^C/i.test(zeilen[0]);
  if (!kopf) { i++; kopf = zeilen[i]; }
  const [nv, nf] = kopf.split(/\s+/).map(Number);
  if (!(nv > 0) || !(nf >= 0)) throw fehler('Die OFF-Datei ist beschädigt (Anzahl der Punkte/Flächen unlesbar).');
  i++;
  const pos = new Float32Array(nv * 3);
  const col = mitFarbe ? new Float32Array(nv * 3) : null;
  for (let v = 0; v < nv; v++, i++) {
    const t = (zeilen[i] || '').split(/\s+/).map(Number);
    if (t.length < 3 || t.slice(0, 3).some(Number.isNaN)) throw fehler('Die OFF-Datei ist beschädigt (Punkt unlesbar).');
    pos[v * 3] = t[0]; pos[v * 3 + 1] = t[1]; pos[v * 3 + 2] = t[2];
    if (col && t.length >= 6) { col[v * 3] = t[3] / 255; col[v * 3 + 1] = t[4] / 255; col[v * 3 + 2] = t[5] / 255; }
  }
  const idx = [];
  for (let f = 0; f < nf; f++, i++) {
    const t = (zeilen[i] || '').split(/\s+/).map(Number);
    const n = t[0];
    if (!(n >= 3) || t.length < n + 1) continue;
    for (let q = 1; q < n - 1; q++) idx.push(t[1], t[1 + q], t[2 + q]);
  }
  if (idx.some((x) => !(x >= 0 && x < nv))) throw fehler('Die OFF-Datei ist beschädigt (Fläche verweist auf einen fehlenden Punkt).');
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (col) geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(idx);
  const mat = standardMaterial();
  if (col) { mat.vertexColors = true; mat.color.setHex(0xffffff); }
  return { objekt: geometrieZuGruppe(geo, mat), animationen: [] };
}

async function ladeVox(k) {
  const { VOXLoader } = await import('three/addons/loaders/VOXLoader.js');
  const r = new VOXLoader().parse(k.buf);
  const obj = r.scene || new THREE.Group();
  return { objekt: obj, animationen: [] };
}

async function ladeMd2(k) {
  const { MD2Loader } = await import('three/addons/loaders/MD2Loader.js');
  const geo = new MD2Loader().parse(k.buf);
  geo.morphAttributes = {};
  const mat = standardMaterial(0xb8b8b8);
  // Hautbild (Endung egal) mit gleichem Namen daneben?
  return { objekt: geometrieZuGruppe(geo, mat), animationen: [] };
}

async function lade3ds(k) {
  const { TDSLoader } = await import('three/addons/loaders/TDSLoader.js');
  return { objekt: new TDSLoader(k.manager).parse(k.buf, ''), animationen: [] };
}

async function ladeAmf(k) {
  const { AMFLoader } = await import('three/addons/loaders/AMFLoader.js');
  return { objekt: new AMFLoader(k.manager).parse(k.buf), animationen: [] };
}

async function lade3mf(k) {
  const { ThreeMFLoader } = await import('three/addons/loaders/3MFLoader.js');
  return { objekt: new ThreeMFLoader(k.manager).parse(k.buf), animationen: [] };
}

async function ladeWrl(k) {
  const { VRMLLoader } = await import('three/addons/loaders/VRMLLoader.js');
  return { objekt: new VRMLLoader(k.manager).parse(dekodiere(k.buf), ''), animationen: [] };
}

async function ladeLwo(k) {
  const { LWOLoader } = await import('three/addons/loaders/LWOLoader.js');
  const r = new LWOLoader(k.manager).parse(k.buf, '', k.name);
  const g = new THREE.Group();
  (r.meshes || []).forEach((m) => g.add(m));
  return { objekt: g, animationen: [] };
}

// three 0.187 liest „inline" gespeicherte Double-Vektoren (Vec2d/3d/4d, z. B. xformOp:translate aus Blender)
// im binären USD (usdc/usdz) falsch (gibt die rohe Zahl statt [x,y,z]). Hier wird das einmalig repariert.
async function repariereUsdc() {
  const { USDCParser } = await import('three/addons/loaders/usd/USDCParser.js');
  const P = USDCParser.prototype;
  if (P.__kwFix || typeof P._readInlinedValue !== 'function') return;
  const orig = P._readInlinedValue;
  const N = { 19: 2, 23: 3, 27: 4 }; // TypeEnum.Vec2d / Vec3d / Vec4d
  P._readInlinedValue = function (valueRep) {
    const n = N[valueRep.typeEnum];
    if (!n) return orig.call(this, valueRep);
    const view = this._conversionView;
    view.setUint32(0, valueRep.getInlinedValue(), true);
    return Array.from({ length: n }, (_, i) => view.getInt8(i));
  };
  P.__kwFix = true;
}

async function ladeUsd(k) {
  await repariereUsdc();
  const { USDLoader } = await import('three/addons/loaders/USDLoader.js');
  const l = new USDLoader(k.manager);
  const obj = l.parse(k.buf, '');
  return { objekt: obj, animationen: obj.animations || [] };
}

async function ladeKmz(k) {
  const { KMZLoader } = await import('three/addons/loaders/KMZLoader.js');
  const r = new KMZLoader(k.manager).parse(k.buf);
  return { objekt: r.scene, animationen: [] };
}

const LADER = {
  '.glb': ladeGltf, '.gltf': ladeGltf, '.vrm': ladeGltf,
  '.obj': ladeObj, '.fbx': ladeFbx, '.dae': ladeDae, '.stl': ladeStl, '.ply': ladePly, '.off': ladeOff,
  '.vox': ladeVox, '.md2': ladeMd2, '.3ds': lade3ds, '.amf': ladeAmf, '.3mf': lade3mf, '.wrl': ladeWrl,
  '.lwo': ladeLwo, '.usdz': ladeUsd, '.usdc': ladeUsd, '.usda': ladeUsd, '.usd': ladeUsd, '.kmz': ladeKmz,
};

const FORMAT_NAME = (ext) => (ext === '.vrm' ? 'glb' : ext.slice(1));

// ---------------------------------------------------------------- Aufräumen

function raeumeAuf(root) {
  const weg = [];
  root.traverse((o) => {
    if (o === root) return;
    if (o.renderOrder === -Infinity) weg.push(o); // VRML-Hintergrundkugel
    else if (o.isLight || o.isCamera || o.isLine || o.isPoints || o.isSprite || o.isLineSegments) weg.push(o);
    else if (o.isMesh && (!o.geometry || !o.geometry.attributes.position || o.geometry.attributes.position.count === 0)) weg.push(o);
    else if (o.visible === false && !o.isBone) weg.push(o);
  });
  weg.forEach((o) => o.parent && o.parent.remove(o));
  // InstancedMesh → einzelne Meshes
  const inst = [];
  root.traverse((o) => { if (o.isInstancedMesh) inst.push(o); });
  for (const im of inst) {
    if (im.count > 5000) throw fehler(`Das Modell besteht aus sehr vielen Kopien (${im.count}) – das ist zu viel.`);
    const grp = new THREE.Group();
    grp.name = im.name; grp.matrix.copy(im.matrix); grp.matrix.decompose(grp.position, grp.quaternion, grp.scale);
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < im.count; i++) {
      im.getMatrixAt(i, m4);
      const me = new THREE.Mesh(im.geometry, im.material);
      m4.decompose(me.position, me.quaternion, me.scale);
      grp.add(me);
    }
    im.parent.add(grp); im.parent.remove(im);
  }
}

function pruefeAttribute(root, warn) {
  let nan = false;
  root.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry;
    // nur bekannte Attribute behalten
    const ok = new Set(['position', 'normal', 'tangent', 'uv', 'uv1', 'color', 'skinIndex', 'skinWeight']);
    for (const n of Object.keys(g.attributes)) if (!ok.has(n)) g.deleteAttribute(n);
    if (!g.attributes.normal) g.computeVertexNormals();
    const a = g.attributes.position;
    if (a && !a.isInterleavedBufferAttribute && a.array) {
      const arr = a.array;
      for (let i = 0; i < arr.length; i += Math.max(1, Math.floor(arr.length / 3000))) if (!Number.isFinite(arr[i])) { nan = true; break; }
    }
  });
  return !nan;
}

function istStatisch(root, animationen) {
  if (animationen.length) return false;
  let statisch = true;
  root.traverse((o) => {
    if (o.isSkinnedMesh || o.isBone) statisch = false;
    if (o.isMesh && o.geometry && o.geometry.morphAttributes && Object.keys(o.geometry.morphAttributes).length) statisch = false;
  });
  return statisch;
}

function box(root) {
  const b = new THREE.Box3().setFromObject(root, true);
  return b;
}

// ---------------------------------------------------------------- Haupt-Funktion

/**
 * @param {File[]|FileList} files  Modelldatei(en) mit Beiwerk oder ein Zip
 * @param {{onProgress?:(p:number, text:string)=>void}} [opt]
 */
export async function importModel(files, { onProgress } = {}) {
  const warnListe = [];
  const warn = (t) => { if (!warnListe.includes(t)) warnListe.push(t); };
  const fortschritt = (p, t) => { try { if (onProgress) onProgress(p, t); } catch (e) { /* egal */ } };
  let aufloeser = null;
  try {
    const erg = await ladeMitTimeout(machImport(files, warn, fortschritt, (a) => { aufloeser = a; }), ZEITLIMIT_MS,
      'Das Einlesen dauert zu lange. Das Modell ist vermutlich zu groß oder kaputt.');
    erg.warn = warnListe;
    return erg;
  } catch (e) {
    throw alsDeutsch(e);
  } finally {
    if (aufloeser) aufloeser.widerrufe();
  }
}

function alsDeutsch(e) {
  if (e && e.__de) return e;
  const msg = String((e && e.message) || e || '');
  let text = 'Diese Datei konnte nicht gelesen werden. Sie ist vermutlich beschädigt oder kein gültiges 3D-Modell. Versuche, sie noch einmal zu exportieren (am besten als .glb).';
  if (/FBX version not supported|Cannot find the version number/i.test(msg)) text = 'Diese FBX-Datei hat ein altes oder unbekanntes Format. Speichere sie in Blender neu als FBX oder besser als .glb.';
  else if (/KTX2/i.test(msg)) text = 'Dieses Modell benutzt KTX2-Texturen. Die kann ich noch nicht lesen. Exportiere es mit PNG- oder JPEG-Bildern.';
  else if (/out of memory|Array buffer allocation failed|Invalid string length/i.test(msg)) text = 'Dafür reicht der Speicher nicht. Das Modell ist zu groß – nimm ein einfacheres Modell.';
  const n = fehler(text, msg);
  n.cause = e;
  return n;
}

async function machImport(dateien, warn, fortschritt, setzeAufloeser) {
  fortschritt(0.02, 'Dateien lesen …');
  const eintraege = await sammleDateien(dateien);
  if (!eintraege.length) throw fehler('Es wurde keine Datei ausgewählt.');

  // Hauptdatei wählen
  const kandidaten = eintraege.filter((e) => LADER[endung(e.name)]);
  if (!kandidaten.length) {
    const exts = [...new Set(eintraege.map((e) => endung(e.name)))];
    for (const x of exts) { const n = nichtDirekt(x); if (n) throw fehler(n.text); }
    const modellartig = exts.filter((x) => x && !BILD_ENDUNGEN.includes(x) && !['.mtl', '.bin', '.txt', '.zip'].includes(x));
    if (modellartig.length) throw fehler(unbekanntText(modellartig[0]));
    throw fehler(`In den Dateien habe ich kein 3D-Modell gefunden. Das kann ich lesen: ${FORMATE_TEXT}.`);
  }
  const prio = (e) => FORMATE.find((f) => f.ext === endung(e.name))?.prio ?? 99;
  kandidaten.sort((a, b) => prio(a) - prio(b) || b.groesse - a.groesse);
  const haupt = kandidaten[0];
  const ext = endung(haupt.name);
  const name = haupt.name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim() || 'Modell';
  const format = FORMAT_NAME(ext);
  if (kandidaten.length > 1 && prio(kandidaten[1]) === prio(haupt)) warn(`Es waren mehrere ${ext}-Dateien dabei – ich habe ${haupt.name} genommen.`);
  if (ext === '.md2') warn('MD2-Modelle haben ihre Haut als .pcx-Bild – die kann ich nicht lesen, das Modell ist darum einfarbig.');

  fortschritt(0.08, `${haupt.name} lesen …`);
  const aufloeser = baueAufloeser(eintraege, warn);
  setzeAufloeser(aufloeser);
  const manager = baueManager(aufloeser);
  let buf;
  try { buf = await haupt.holeBuffer(); } catch (e) { throw fehler('Die Datei konnte nicht gelesen werden.', e); }
  if (!buf.byteLength) throw fehler('Die Datei ist leer.');

  if (eintraege.some((e) => endung(e.name) === '.tga')) {
    const { TGALoader } = await import('three/addons/loaders/TGALoader.js');
    manager.addHandler(/\.tga$/i, new TGALoader(manager));
  }
  const k = { buf, ext, name, manager, aufloeser, eintraege, warn };
  let geladen;
  try {
    geladen = await LADER[ext](k);
    await manager.fertig();
  } catch (e) {
    throw alsDeutsch(e);
  }
  const root = geladen.objekt;
  let animationen = (geladen.animationen || []).filter((c) => c && c.tracks && c.tracks.length);
  if (!root) throw fehler('Die Datei enthält kein Modell.');

  fortschritt(0.3, 'Modell prüfen …');
  root.updateMatrixWorld(true);
  raeumeAuf(root);
  const triVorher = zaehleDreiecke(root);
  if (triVorher === 0) {
    throw fehler('In dieser Datei sind keine Flächen (Dreiecke) – vielleicht nur Linien, Punkte oder Kameras. Daraus kann ich kein Modell bauen.');
  }
  if (triVorher > GRENZE_RIESIG) {
    throw fehler(`Dieses Modell hat ${de(triVorher, 0)} Dreiecke – das ist viel zu viel (erlaubt sind höchstens 2 Millionen). Verkleinere es zuerst, z. B. in Blender mit dem „Decimate"-Modifikator.`);
  }
  if (!pruefeAttribute(root, warn)) throw fehler('Die Datei ist beschädigt: Die Punkte des Modells enthalten ungültige Zahlen.');

  // Materialien & Texturen
  fortschritt(0.4, 'Farben und Bilder vorbereiten …');
  const mstat = baueMaterialien(root, { warn, aufloeser });
  if (mstat.verkleinert) warn(`${mstat.verkleinert} große Bild${mstat.verkleinert > 1 ? 'er wurden' : ' wurde'} auf höchstens 1024 Pixel verkleinert.`);

  // Achsen & Position: wrapper trägt Drehung, Verschiebung, Skalierung
  const wrapper = new THREE.Group();
  wrapper.add(root);
  if (Z_OBEN.has(ext)) root.rotation.x = -Math.PI / 2;
  if (ext === '.md2') root.scale.setScalar(0.0254); // Quake-Einheiten sind Zoll
  wrapper.updateMatrixWorld(true);
  let b = box(wrapper);
  if (b.isEmpty() || ![b.min.x, b.max.x, b.min.y, b.max.y, b.min.z, b.max.z].every(Number.isFinite)) {
    throw fehler('Das Modell hat keine sichtbare Form (Größe null oder ungültig).');
  }
  const groesse0 = b.getSize(new THREE.Vector3());
  const maxSeite = Math.max(groesse0.x, groesse0.y, groesse0.z);
  if (!(maxSeite > 0)) throw fehler('Das Modell hat keine sichtbare Form (Größe null).');
  let s = 1;
  if (ext === '.fbx' && maxSeite > 20 && maxSeite <= 2000) {
    s = 0.01; // FBX ist meist in Zentimetern gebaut → echte Größe in Metern behalten
    warn('FBX-Dateien sind meist in Zentimetern gebaut – ich habe sie in Meter umgerechnet.');
  } else if (maxSeite > 20 || maxSeite < 0.05) {
    s = 2 / maxSeite;
    const mm = (ext === '.3mf' || ext === '.amf' || ext === '.stl') ? ' (vermutlich in Millimetern gebaut)' : '';
    warn(maxSeite > 20
      ? `Das Modell war riesig (${de(maxSeite)} m lang${mm}) und wurde auf 2 m verkleinert.`
      : `Das Modell war winzig (${de(maxSeite, 4)} m lang${mm}) und wurde auf 2 m vergrößert.`);
  }
  wrapper.scale.setScalar(s);
  wrapper.updateMatrixWorld(true);
  b = box(wrapper);
  const mitte = b.getCenter(new THREE.Vector3());
  wrapper.position.set(-mitte.x, -b.min.y, -mitte.z);
  wrapper.updateMatrixWorld(true);

  // Statische Modelle: zusammenführen / vereinfachen
  const statisch = istStatisch(root, animationen);
  let meshAnzahl = 0;
  root.traverse((o) => { if (o.isMesh) meshAnzahl++; });
  let tri = zaehleDreiecke(root);
  let szene = new THREE.Group();
  szene.name = name;
  const brauchtFlach = statisch && (meshAnzahl > MERGE_AB_MESHES || tri > GRENZE_VEREINFACHEN);
  if (brauchtFlach) {
    fortschritt(0.55, tri > GRENZE_VEREINFACHEN ? 'Modell vereinfachen …' : 'Teile zusammenfassen …');
    let teile = [];
    root.traverse((o) => { if (o.isMesh) teile.push(...teileVon(o, o.matrixWorld)); });
    if (tri > GRENZE_VEREINFACHEN) {
      const faktor = GRENZE_VEREINFACHEN / tri;
      const neu = [];
      for (const t of teile) {
        const n = t.idx.length / 3;
        neu.push(n > 300 ? await vereinfacheTeil(t, Math.max(100, n * faktor)) : t);
      }
      teile = neu;
    }
    const nachher = teile.reduce((a, t) => a + t.idx.length / 3, 0);
    if (tri > GRENZE_VEREINFACHEN && nachher < tri) {
      warn(`Das Modell hatte ${de(tri, 0)} Dreiecke und wurde automatisch auf etwa ${de(nachher, 0)} vereinfacht. Dabei können kleine Details verloren gehen.`);
    }
    for (const { material, geometry } of fuegeNachMaterialZusammen(teile)) {
      const m = new THREE.Mesh(geometry, material);
      m.name = material.name || 'Teil';
      szene.add(m);
    }
    if (meshAnzahl > MERGE_AB_MESHES) warn(`Das Modell bestand aus ${meshAnzahl} Einzelteilen – ich habe sie nach Material zusammengefasst, damit es auf schwachen Geräten flüssig läuft.`);
    tri = zaehleDreiecke(szene);
  } else {
    szene.add(wrapper);
    if (!statisch && tri > GRENZE_VEREINFACHEN) warn('Das Modell hat Animationen oder ein Skelett – es kann nicht automatisch vereinfacht werden.');
  }
  if (tri > GRENZE_STARK) warn(`Achtung: Das Modell hat sehr viele Dreiecke (${de(tri, 0)}). Auf Tablets und Handys wird es wahrscheinlich ruckeln – nimm lieber ein einfacheres.`);
  else if (tri > GRENZE_WARN) warn(`Das Modell hat ${de(tri, 0)} Dreiecke. Auf schwachen Geräten kann es ruckeln, wenn du es oft benutzt.`);
  if (Z_OBEN.has(ext) && ext !== '.md2') warn(`${ext.slice(1).toUpperCase()}-Dateien haben „oben" meist in Z-Richtung – ich habe das Modell aufgerichtet. Falls es falsch herum steht, drehe es im Editor.`);

  // Exportieren
  fortschritt(0.7, 'Spielformat erzeugen …');
  const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
  let glb;
  try {
    const scene = new THREE.Scene();
    scene.add(szene);
    const out = await new GLTFExporter().parseAsync(scene, { binary: true, animations: animationen, onlyVisible: false, trs: true, includeCustomExtensions: false });
    glb = new Uint8Array(out);
  } catch (e) {
    throw fehler('Das Modell konnte nicht in das Spielformat umgewandelt werden.', e);
  }

  // Gegenprobe: GLB wieder einlesen
  fortschritt(0.88, 'Gegenprobe …');
  let pruef;
  try {
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    const kopie = glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength);
    const gl = await new GLTFLoader().parseAsync(kopie, '');
    pruef = gl;
  } catch (e) {
    throw fehler('Die Gegenprobe ist fehlgeschlagen: Das umgewandelte Modell lässt sich nicht wieder öffnen.', e);
  }
  const bb = box(pruef.scene);
  const gr = bb.getSize(new THREE.Vector3());
  const triEnde = zaehleDreiecke(pruef.scene);
  let texturen = 0;
  const gesehen = new Set();
  pruef.scene.traverse((o) => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { for (const key of ['map', 'normalMap', 'emissiveMap', 'aoMap', 'roughnessMap', 'metalnessMap']) if (m[key] && !gesehen.has(m[key].uuid)) { gesehen.add(m[key].uuid); texturen++; } }); });
  let meshEnde = 0;
  pruef.scene.traverse((o) => { if (o.isMesh) meshEnde++; });
  if (!triEnde || !Number.isFinite(gr.x + gr.y + gr.z)) throw fehler('Die Gegenprobe ist fehlgeschlagen: Das umgewandelte Modell ist leer.');

  // Aufräumen
  szene.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
  fortschritt(1, 'Fertig');
  return {
    glb,
    name,
    size: [gr.x, gr.y, gr.z],
    tri: triEnde,
    warn: [],
    format,
    tex: texturen,
    anim: pruef.animations.length,
    teile: meshEnde,
    bytes: glb.byteLength,
  };
}
