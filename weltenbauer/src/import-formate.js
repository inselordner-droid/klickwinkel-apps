// Formatlisten und deutsche Hinweise für den Importer (keine schweren Abhängigkeiten).

/** Unterstützte Modellformate. `ext` mit Punkt, `prio` = Reihenfolge bei der Wahl der Hauptdatei. */
export const FORMATE = [
  { ext: '.glb',  name: 'glTF binär',          prio: 1,  hinweis: 'Empfohlen: alles in einer Datei' },
  { ext: '.gltf', name: 'glTF',                prio: 2,  hinweis: 'zusammen mit .bin und Bildern (oder als Zip)' },
  { ext: '.vrm',  name: 'VRM (glTF-Figur)',    prio: 3,  hinweis: '' },
  { ext: '.usdz', name: 'USDZ (Apple)',        prio: 4,  hinweis: '' },
  { ext: '.usdc', name: 'USD binär',           prio: 5,  hinweis: '' },
  { ext: '.usda', name: 'USD Text',            prio: 6,  hinweis: '' },
  { ext: '.usd',  name: 'USD',                 prio: 7,  hinweis: '' },
  { ext: '.fbx',  name: 'FBX',                 prio: 8,  hinweis: 'mit Animationen' },
  { ext: '.dae',  name: 'Collada',             prio: 9,  hinweis: 'mit Bildern daneben' },
  { ext: '.obj',  name: 'OBJ (+ .mtl)',        prio: 10, hinweis: 'zusammen mit .mtl und Bildern (oder als Zip)' },
  { ext: '.3mf',  name: '3MF (3D-Druck)',      prio: 11, hinweis: '' },
  { ext: '.3ds',  name: '3D Studio',           prio: 12, hinweis: '' },
  { ext: '.amf',  name: 'AMF (3D-Druck)',      prio: 13, hinweis: '' },
  { ext: '.wrl',  name: 'VRML',                prio: 14, hinweis: '' },
  { ext: '.lwo',  name: 'LightWave',           prio: 15, hinweis: '' },
  { ext: '.vox',  name: 'MagicaVoxel',         prio: 16, hinweis: '' },
  { ext: '.stl',  name: 'STL (3D-Druck)',      prio: 17, hinweis: 'ohne Farben' },
  { ext: '.ply',  name: 'PLY',                 prio: 18, hinweis: 'Flächenmodelle, keine Punktwolken' },
  { ext: '.off',  name: 'OFF',                 prio: 19, hinweis: '' },
  { ext: '.md2',  name: 'Quake MD2',           prio: 20, hinweis: 'nur die erste Pose' },
  { ext: '.kmz',  name: 'Google Earth KMZ',    prio: 21, hinweis: '' },
];

/** Dateien, die nur Beiwerk sind (Material, Bilder, Daten) – für <input accept>. */
export const BEIWERK = ['.zip', '.mtl', '.bin', '.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp', '.tga'];

/** Wert für <input type="file" accept="…"> */
export const FORMATE_ACCEPT = FORMATE.map((f) => f.ext).concat(BEIWERK).join(',');

/** Fertiger Hilfetext, z. B. "GLB, GLTF, …". */
export const FORMATE_TEXT = FORMATE.map((f) => f.ext.slice(1).toUpperCase()).join(', ');

/** Bekannte Formate, die ich nicht direkt lesen kann – mit freundlicher Anleitung zum Umwandeln. */
export const NICHT_DIREKT = [
  { familie: 'Blender', exts: ['.blend', '.blend1'],
    text: 'Blender-Dateien kann ich nicht direkt lesen. Öffne sie in Blender und wähle: Datei → Exportieren → glTF 2.0 (.glb). Lade dann die .glb-Datei hier.' },
  { familie: '3ds Max', exts: ['.max'],
    text: '3ds-Max-Dateien kann ich nicht direkt lesen. Exportiere sie in 3ds Max als FBX (Datei → Exportieren) oder als glTF (.glb) und lade das hier.' },
  { familie: 'Cinema 4D', exts: ['.c4d'],
    text: 'Cinema-4D-Dateien kann ich nicht direkt lesen. Wähle in Cinema 4D: Datei → Exportieren → glTF (.glb) oder FBX.' },
  { familie: 'Maya', exts: ['.ma', '.mb'],
    text: 'Maya-Dateien kann ich nicht direkt lesen. Exportiere sie in Maya als FBX (Datei → Export aller / Auswahl exportieren) oder als glTF.' },
  { familie: 'SketchUp', exts: ['.skp'],
    text: 'SketchUp-Dateien kann ich nicht direkt lesen. Wähle in SketchUp: Datei → Exportieren → 3D-Modell → COLLADA (.dae) oder FBX.' },
  { familie: 'CAD', exts: ['.step', '.stp', '.iges', '.igs', '.sldprt', '.sldasm', '.f3d', '.fcstd', '.ipt', '.iam', '.prt', '.catpart', '.x_t', '.x_b', '.dwg', '.dxf', '.ifc'],
    text: 'CAD-Dateien kann ich nicht direkt lesen. Öffne sie in FreeCAD, Onshape oder Fusion und exportiere sie als STL, OBJ oder 3MF. Lade dann diese Datei hier.' },
  { familie: 'Rhino', exts: ['.3dm'],
    text: 'Rhino-Dateien (.3dm) kann ich nicht direkt lesen. Wähle in Rhino: Datei → Speichern unter … und dann OBJ, STL oder FBX.' },
  { familie: 'ZBrush', exts: ['.ztl', '.zpr'],
    text: 'ZBrush-Dateien kann ich nicht direkt lesen. Exportiere das Modell in ZBrush (Tool → Export) als OBJ. Tipp: vorher mit Decimation Master verkleinern.' },
  { familie: 'Unity', exts: ['.unitypackage', '.prefab', '.unity'],
    text: 'Unity-Pakete kann ich nicht direkt lesen. Suche im Paket die Modelldatei (meist .fbx) oder exportiere das Modell aus Unity als FBX und lade diese Datei.' },
  { familie: 'Unreal', exts: ['.uasset', '.umap'],
    text: 'Unreal-Dateien kann ich nicht direkt lesen. Rechtsklick auf das Asset im Content Browser → Asset-Aktionen → Exportieren … als FBX.' },
  { familie: 'Alembic', exts: ['.abc'],
    text: 'Alembic-Dateien kann ich nicht direkt lesen. Exportiere das Modell als FBX oder glTF (.glb).' },
  { familie: 'Substance / Materialien', exts: ['.sbsar', '.sbs', '.spp'],
    text: 'Substance-Dateien sind Materialien, keine Modelle. Lade das 3D-Modell selbst (z. B. .glb oder .fbx).' },
];

export function endung(name) {
  const m = /\.([a-z0-9_]+)$/i.exec(String(name || ''));
  return m ? '.' + m[1].toLowerCase() : '';
}

/** Findet den Eintrag in NICHT_DIREKT zu einer Endung (oder null). */
export function nichtDirekt(ext) {
  return NICHT_DIREKT.find((n) => n.exts.includes(ext)) || null;
}

export function unbekanntText(ext) {
  return `Dieses Dateiformat${ext ? ' (' + ext + ')' : ''} kenne ich nicht. Das kann ich lesen: ${FORMATE_TEXT}. Am besten funktioniert .glb.`;
}
