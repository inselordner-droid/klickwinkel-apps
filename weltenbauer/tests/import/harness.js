// Läuft im Browser (headless Chrome). Wird von run.mjs mit esbuild gebündelt.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { importModel } from '../../src/importer.js';

const TILE = 256;
let renderer = null;

function renderer3() {
  if (!renderer) {
    const canvas = document.createElement('canvas');
    canvas.width = TILE; canvas.height = TILE;
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(TILE, TILE, false);
    renderer.setClearColor(0xdfe6ee);
  }
  return renderer;
}

window.__webgl2 = () => {
  const c = document.createElement('canvas');
  const gl = c.getContext('webgl2');
  return !!gl && renderer3().capabilities.isWebGL2;
};

// ---- Generatoren für Eingaben, die im Browser einfacher zu bauen sind
async function pngBlob(w, h, zeichne) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'); zeichne(ctx, w, h);
  return await new Promise((res) => c.toBlob(res, 'image/png'));
}

const WUERFEL_OBJ = (mtl) => `${mtl ? 'mtllib ' + mtl + '\n' : ''}o Wuerfel
v -1 0 -1\nv 1 0 -1\nv 1 2 -1\nv -1 2 -1\nv -1 0 1\nv 1 0 1\nv 1 2 1\nv -1 2 1
vt 0 0\nvt 1 0\nvt 1 1\nvt 0 1
usemtl M
f 1/1 2/2 3/3 4/4
f 6/1 5/2 8/3 7/4
f 5/1 1/2 4/3 8/4
f 2/1 6/2 7/3 3/4
f 4/1 3/2 7/3 8/4
f 5/1 6/2 2/3 1/4
`;

const GEN = {
  // 3000x1500-Textur: muss auf <=1024 verkleinert werden
  async grosseTextur() {
    const bild = await pngBlob(3000, 1500, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#f33'); g.addColorStop(1, '#33f');
      c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '300px sans-serif'; c.fillText('GROSS', 200, 800);
    });
    return [
      new File([WUERFEL_OBJ('m.mtl')], 'wuerfel.obj'),
      new File(['newmtl M\nKd 1 1 1\nmap_Kd riesig.png\n'], 'm.mtl'),
      new File([bild], 'riesig.png'),
    ];
  },
  // OBJ verlangt eine Textur, die nicht mitgeliefert wird
  async fehlendeTextur() {
    return [
      new File([WUERFEL_OBJ('m.mtl')], 'wuerfel.obj'),
      new File(['newmtl M\nKd 0.2 0.8 0.3\nmap_Kd fehlt.png\n'], 'm.mtl'),
    ];
  },
  // OBJ ohne mtl-Datei
  async fehlendeMtl() {
    return [new File([WUERFEL_OBJ('weg.mtl')], 'wuerfel.obj')];
  },
  // Textur ist kaputt (kein Bild) -> darf nicht hängen
  async kaputteTextur() {
    return [
      new File([WUERFEL_OBJ('m.mtl')], 'wuerfel.obj'),
      new File(['newmtl M\nKd 1 1 1\nmap_Kd kaputt.png\n'], 'm.mtl'),
      new File([new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8])], 'kaputt.png'),
    ];
  },
  // TGA-Textur (unkomprimiert, 24 Bit, 32x32 mit rotem Eck unten links)
  async tgaTextur() {
    const w = 32, h = 32;
    const d = new Uint8Array(18 + w * h * 3);
    d[2] = 2; d[12] = w; d[14] = h; d[16] = 24; d[17] = 0; // Ursprung unten links
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const o = 18 + (y * w + x) * 3; // BGR, Zeile 0 = unten
      const rot = x < 8 && y < 8;
      d[o] = rot ? 0 : 200; d[o + 1] = rot ? 0 : 160; d[o + 2] = rot ? 255 : 60;
    }
    return [
      new File([WUERFEL_OBJ('m.mtl')], 'wuerfel.obj'),
      new File(['newmtl M\nKd 1 1 1\nmap_Kd C:\\Bilder\\Wand.TGA\n'], 'm.mtl'),
      new File([d], 'wand.tga'),
    ];
  },
  // Textur-Name mit %20 im gltf
  async gltfProzent() {
    const [gltf, bin, png] = await Promise.all(['gltf/haus.gltf', 'gltf/haus.bin', 'gltf/tex/haus_tex.png'].map(async (p) => (await fetch('/files/' + p)).blob()));
    const text = (await gltf.text()).replace('tex/haus_tex.png', 'tex/Mein%20Bild.PNG');
    return [new File([text], 'haus.gltf'), new File([bin], 'haus.bin'), new File([png], 'mein bild.png')];
  },
  // glTF verlangt KTX2
  async ktx2() {
    const g = await (await fetch('/files/gltf/haus.gltf')).text();
    const j = JSON.parse(g); j.extensionsRequired = ['KHR_texture_basisu']; j.extensionsUsed = ['KHR_texture_basisu'];
    return [new File([JSON.stringify(j)], 'ktx.gltf')];
  },
  // glTF ohne .bin
  async gltfOhneBin() {
    const g = await (await fetch('/files/gltf/haus.gltf')).blob();
    return [new File([g], 'haus.gltf')];
  },
  async leereDatei() { return [new File([], 'leer.glb')]; },
  async unbekannt() { return [new File(['hallo'], 'modell.xyz')]; },
  async nurBild() { return [new File([await pngBlob(4, 4, (c) => { c.fillRect(0, 0, 4, 4); })], 'bild.png')]; },
  async kaputtesGlb() {
    const b = await (await fetch('/files/haus.glb')).arrayBuffer();
    return [new File([b.slice(0, Math.floor(b.byteLength / 2))], 'halb.glb')];
  },
  async mullFbx() { return [new File([new Uint8Array(2000).map((_, i) => (i * 37) & 255)], 'muell.fbx')]; },
  async kaputtesZip() {
    const b = await (await fetch('/files/haus_obj.zip')).arrayBuffer();
    return [new File([b.slice(0, Math.floor(b.byteLength / 2))], 'kaputt.zip')];
  },
  async zipBombe() { return [new File([await (await fetch('/gen/bombe.zip')).blob()], 'bombe.zip')]; },
  async zipVieleDateien() { return [new File([await (await fetch('/gen/viele.zip')).blob()], 'viele.zip')]; },
  async grossStl() { return [new File([await (await fetch('/gen/gross.stl')).blob()], 'kugel_gross.stl')]; },
  async plyPunkte() {
    return [new File([`ply\nformat ascii 1.0\nelement vertex 3\nproperty float x\nproperty float y\nproperty float z\nend_header\n0 0 0\n1 0 0\n0 1 0\n`], 'punkte.ply')];
  },
  async offDatei() {
    return [new File(['OFF\n5 5 0\n-1 0 -1\n1 0 -1\n1 0 1\n-1 0 1\n0 1.5 0\n3 0 1 4\n3 1 2 4\n3 2 3 4\n3 3 0 4\n4 3 2 1 0\n'], 'pyramide.off')];
  },
  async nurLinien() {
    return [new File(['v 0 0 0\nv 1 0 0\nv 1 1 0\nl 1 2 3\n'], 'linien.obj')];
  },
  async nurMaterial() { return [new File(['newmtl A\nKd 1 0 0\n'], 'a.mtl')]; },
};

async function dateienFuer(spec) {
  if (spec.gen) return await GEN[spec.gen]();
  return await Promise.all(spec.files.map(async (p) => {
    const r = await fetch('/files/' + p);
    if (!r.ok) throw new Error('Testdatei fehlt: ' + p);
    return new File([await r.blob()], p.split('/').pop());
  }));
}

function sehe(root) {
  const info = { meshes: 0, tri: 0, tex: 0, maxTex: 0, farbe: false, skinned: false, morph: false, uv: false, nor: true };
  root.traverse((o) => {
    if (!o.isMesh) return;
    info.meshes++;
    const g = o.geometry;
    info.tri += (g.index ? g.index.count : g.attributes.position.count) / 3;
    if (g.attributes.color) info.farbe = true;
    if (g.attributes.uv) info.uv = true;
    if (!g.attributes.normal) info.nor = false;
    if (o.isSkinnedMesh) info.skinned = true;
    if (g.morphAttributes && g.morphAttributes.position) info.morph = true;
    for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
      for (const k of ['map', 'normalMap', 'emissiveMap', 'aoMap', 'roughnessMap', 'metalnessMap']) {
        if (m[k]) { info.tex++; const im = m[k].image; if (im) info.maxTex = Math.max(info.maxTex, im.width || 0, im.height || 0); }
      }
    }
  });
  return info;
}

function kachel(root, anim, titel, zeilen) {
  const r = renderer3();
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(3, 6, 4); scene.add(sun);
  const gitter = new THREE.GridHelper(4, 8, 0x667788, 0xb0bac4); scene.add(gitter);
  scene.add(new THREE.AxesHelper(0.8)); // rot = +X, grün = +Y, blau = +Z (vorne)
  scene.add(root);
  if (anim && anim.length) {
    const mixer = new THREE.AnimationMixer(root);
    const clip = anim[0];
    mixer.clipAction(clip).play();
    mixer.setTime(clip.duration * 0.5);
  }
  root.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(root, true);
  const s = b.getSize(new THREE.Vector3());
  const d = Math.max(s.x, s.y, s.z, 0.01);
  const cam = new THREE.PerspectiveCamera(35, 1, 0.01, 100);
  const mitte = b.getCenter(new THREE.Vector3());
  cam.position.copy(mitte).add(new THREE.Vector3(1.2, 0.9, 1.6).multiplyScalar(d * 1.9));
  cam.lookAt(mitte);
  r.render(scene, cam);
  const c = document.createElement('canvas'); c.width = TILE; c.height = TILE + 34;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(r.domElement, 0, 34);
  ctx.fillStyle = '#000'; ctx.font = 'bold 12px sans-serif'; ctx.fillText(titel, 4, 13);
  ctx.font = '10px sans-serif'; ctx.fillStyle = '#333'; ctx.fillText(zeilen, 4, 28);
  return c.toDataURL('image/png');
}

function zahl(x) { return Math.round(x * 100) / 100; }

window.__fall = async (spec) => {
  const t0 = performance.now();
  const aus = { id: spec.id, ok: false };
  try {
    const dateien = await dateienFuer(spec);
    let fortschritt = 0;
    const res = await importModel(dateien, { onProgress: (p) => { fortschritt = p; } });
    aus.zeit = Math.round(performance.now() - t0);
    aus.fortschrittEnde = fortschritt;
    aus.ok = true;
    aus.format = res.format; aus.name = res.name; aus.warn = res.warn;
    aus.size = res.size.map(zahl); aus.tri = res.tri; aus.bytes = res.bytes;
    aus.typ = [res.glb instanceof Uint8Array, res.glb.byteLength > 20, String.fromCharCode(...res.glb.slice(0, 4))];
    // unabhängige Kontrolle mit eigenem Parser
    const gltf = await new GLTFLoader().parseAsync(res.glb.buffer.slice(res.glb.byteOffset, res.glb.byteOffset + res.glb.byteLength), '');
    gltf.scene.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(gltf.scene, true);
    aus.box = { min: [b.min.x, b.min.y, b.min.z].map(zahl), max: [b.max.x, b.max.y, b.max.z].map(zahl) };
    aus.info = sehe(gltf.scene);
    aus.anim = gltf.animations.length;
    aus.animSek = gltf.animations[0] ? zahl(gltf.animations[0].duration) : 0;
    aus.kachel = kachel(gltf.scene, gltf.animations,
      `${spec.id}`, `${res.format} · ${Math.round(res.tri)} Dreiecke · ${aus.size.join('×')} m · Tex ${aus.info.tex} · Anim ${aus.anim}`);
  } catch (e) {
    aus.zeit = Math.round(performance.now() - t0);
    aus.fehler = String(e && e.message || e);
    aus.technisch = e && e.technisch;
    aus.stack = e && e.cause && String(e.cause.stack || '').split('\n').slice(0, 6).join(' | ');
    aus.deutsch = !!(e && e.__de);
  }
  return aus;
};
