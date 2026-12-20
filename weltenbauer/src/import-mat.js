// Materialien und Texturen so umbauen, dass der GLTFExporter sie sauber schreibt.
import * as THREE from 'three';

export const MAX_TEX = 1024;
const SLOTS_SRGB = ['map', 'emissiveMap'];
const SLOTS_LINEAR = ['normalMap', 'aoMap', 'roughnessMap', 'metalnessMap'];
const SLOTS_WEG = ['bumpMap', 'displacementMap', 'lightMap', 'envMap', 'specularMap', 'gradientMap', 'alphaMap', 'matcap'];

function naechstePotenz(n) {
  const p = 2 ** Math.round(Math.log2(Math.max(1, n)));
  return Math.min(MAX_TEX, Math.max(1, p));
}

/** Liefert { canvas, alpha } für ein geladenes Bild, oder null wenn unbrauchbar. */
function zuCanvas(tex) {
  const img = tex.image;
  if (!img) return null;
  let w, h;
  let quelle = img;
  if (img.data && img.width && img.height) { // DataTexture (z. B. TGA)
    w = img.width; h = img.height;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    const d = img.data;
    const ch = d.length / (w * h);
    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++) {
      if (ch >= 3) { rgba[i * 4] = d[i * ch]; rgba[i * 4 + 1] = d[i * ch + 1]; rgba[i * 4 + 2] = d[i * ch + 2]; rgba[i * 4 + 3] = ch === 4 ? d[i * ch + 3] : 255; }
      else { rgba[i * 4] = rgba[i * 4 + 1] = rgba[i * 4 + 2] = d[i * ch]; rgba[i * 4 + 3] = ch === 2 ? d[i * ch + 1] : 255; }
    }
    ctx.putImageData(new ImageData(rgba, w, h), 0, 0);
    quelle = c;
    // TGA/DataTexture liegen "richtig herum"; als Canvas-Textur gilt flipY, also umdrehen
    tex.__tgaFlip = true;
  } else {
    w = img.naturalWidth || img.videoWidth || img.width;
    h = img.naturalHeight || img.videoHeight || img.height;
    if (img.complete === false) return null;
    if (img.tagName === 'IMG' && !img.naturalWidth) return null; // Bild konnte nicht geladen werden
  }
  if (!w || !h) return null;
  let nw = w, nh = h;
  if (Math.max(w, h) > MAX_TEX) {
    const s = MAX_TEX / Math.max(w, h);
    nw = Math.max(1, naechstePotenz(w * s)); nh = Math.max(1, naechstePotenz(h * s));
  }
  const canvas = document.createElement('canvas');
  canvas.width = nw; canvas.height = nh;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  try {
    if (tex.__tgaFlip) { ctx.translate(0, nh); ctx.scale(1, -1); }
    ctx.drawImage(quelle, 0, 0, nw, nh);
  } catch (e) {
    return null;
  }
  let alpha = false;
  try {
    const d = ctx.getImageData(0, 0, nw, nh).data;
    for (let i = 3; i < d.length; i += 4) if (d[i] < 250) { alpha = true; break; }
  } catch (e) { /* ignorieren */ }
  return { canvas, alpha, w, h, nw, nh };
}

/**
 * Bereitet alle Materialien vor. `ctx.warn(text)` meldet Probleme. Gibt Statistik zurück.
 */
export function baueMaterialien(root, ctx) {
  const matCache = new Map();
  const texCache = new Map();
  const stat = { texturen: 0, verkleinert: 0 };
  let verworfenFehlend = 0;

  function textur(tex, srgb) {
    if (!tex) return null;
    const key = tex;
    if (texCache.has(key)) {
      const t = texCache.get(key);
      if (t && t.__srgb === srgb) return t;
      if (t === null) return null;
    }
    if (tex.isCompressedTexture || tex.isVideoTexture || tex.isCubeTexture) { texCache.set(key, null); return null; }
    const info = zuCanvas(tex);
    if (!info) { texCache.set(key, null); verworfenFehlend++; return null; }
    // 1x1 nach fehlender Datei = Platzhalter
    if (info.w === 1 && info.h === 1 && ctx.aufloeser && ctx.aufloeser.anzahlFehlend() > 0) { texCache.set(key, null); return null; }
    const t = new THREE.CanvasTexture(info.canvas);
    t.flipY = tex.__tgaFlip ? true : tex.flipY;
    t.wrapS = tex.wrapS; t.wrapT = tex.wrapT;
    t.offset.copy(tex.offset); t.repeat.copy(tex.repeat); t.rotation = tex.rotation; t.center.copy(tex.center);
    t.channel = tex.channel || 0;
    t.name = tex.name || '';
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.userData.mimeType = (!info.alpha && Math.max(info.nw, info.nh) >= 256) ? 'image/jpeg' : 'image/png';
    t.__srgb = srgb;
    t.__alpha = info.alpha;
    if (info.nw !== info.w || info.nh !== info.h) stat.verkleinert++;
    stat.texturen++;
    texCache.set(key, t);
    return t;
  }

  function bearbeite(m) {
    if (matCache.has(m)) return matCache.get(m);
    let neu;
    if (m.isMeshStandardMaterial) {
      neu = m;
    } else if (m.isMeshBasicMaterial) {
      neu = m;
    } else {
      neu = new THREE.MeshStandardMaterial();
      neu.name = m.name || '';
      if (m.color) neu.color.copy(m.color);
      if (m.emissive) { neu.emissive.copy(m.emissive); neu.emissiveIntensity = m.emissiveIntensity ?? 1; }
      neu.metalness = 0;
      neu.roughness = m.isMeshPhongMaterial ? Math.min(1, Math.max(0.25, Math.sqrt(2 / ((m.shininess ?? 30) + 2)))) : 0.85;
      if (m.isMeshPhongMaterial && m.specular && m.specular.r > 0.8 && m.shininess > 80) neu.roughness = 0.35;
      for (const s of [...SLOTS_SRGB, ...SLOTS_LINEAR]) if (m[s]) neu[s] = m[s];
      if (m.normalScale) neu.normalScale.copy(m.normalScale);
      if (m.aoMapIntensity !== undefined) neu.aoMapIntensity = m.aoMapIntensity;
      neu.flatShading = !!m.flatShading;
    }
    neu.transparent = m.transparent;
    neu.opacity = m.opacity;
    neu.alphaTest = m.alphaTest || 0;
    neu.side = neu === m ? m.side : THREE.DoubleSide; // alte Formate drehen Flächen oft falsch herum
    neu.vertexColors = m.vertexColors;
    neu.name = m.name || neu.name || '';
    if (neu !== m) neu.userData = { ...(m.userData || {}) };
    // Texturen aufbereiten (verkleinern, in Canvas wandeln)
    for (const s of SLOTS_SRGB) if (neu[s]) neu[s] = textur(neu[s], true);
    for (const s of SLOTS_LINEAR) if (neu[s]) neu[s] = textur(neu[s], false);
    if (neu.isMeshStandardMaterial) {
      for (const s of SLOTS_WEG) if (neu[s]) neu[s] = null;
    }
    // Transparent, obwohl komplett deckend? Dann abschalten (spart Sortierfehler).
    if (neu.transparent && neu.opacity >= 0.999 && !(neu.map && neu.map.__alpha)) neu.transparent = false;
    if (neu.alphaTest > 0 && !(neu.map && neu.map.__alpha)) neu.alphaTest = 0;
    if (neu.map && neu.map.__alpha && !neu.alphaTest) neu.transparent = true;
    neu.needsUpdate = true;
    matCache.set(m, neu);
    return neu;
  }

  root.traverse((o) => {
    if (!o.isMesh) return;
    if (Array.isArray(o.material)) o.material = o.material.map((mm) => bearbeite(mm || new THREE.MeshStandardMaterial({ color: 0xcccccc })));
    else o.material = bearbeite(o.material || new THREE.MeshStandardMaterial({ color: 0xcccccc }));
    // vertexColors nur, wenn die Geometrie sie wirklich hat
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const hatFarbe = !!(o.geometry && o.geometry.attributes.color);
    for (const mm of mats) {
      if (mm.vertexColors && !hatFarbe) mm.vertexColors = false;
    }
  });
  if (verworfenFehlend > 0) ctx.warn(`${verworfenFehlend} Bild${verworfenFehlend > 1 ? 'er konnten' : ' konnte'} nicht gelesen werden und fehlen im Modell.`);
  return stat;
}
