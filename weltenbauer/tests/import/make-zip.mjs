// Baut files/haus_obj.zip aus den OBJ-Dateien: Unterordner, Groß/Kleinschreibung weicht ab, __MACOSX-Müll dabei.
import { zipSync } from 'fflate';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = path.dirname(fileURLToPath(import.meta.url));
const f = (p) => new Uint8Array(fs.readFileSync(path.join(dir, 'files', p)));
const mtl = fs.readFileSync(path.join(dir, 'files/obj/Haus Modell.mtl'), 'utf8').replace('map_Kd haus_tex.png', 'map_Kd ../Texturen/haus_tex.png');
const zip = zipSync({
  'Mein Haus/Modell/Haus Modell.obj': f('obj/Haus Modell.obj'),
  'Mein Haus/Modell/Haus Modell.mtl': new TextEncoder().encode(mtl),
  'Mein Haus/Texturen/HAUS_TEX.PNG': f('obj/haus_tex.png'),   // Großschreibung weicht ab
  '__MACOSX/Mein Haus/Modell/._Haus Modell.obj': new Uint8Array([0, 5, 22, 7]),
  'Mein Haus/.DS_Store': new Uint8Array([0, 0, 0, 1]),
});
fs.writeFileSync(path.join(dir, 'files/haus_obj.zip'), zip);
console.log('haus_obj.zip', zip.length, 'Bytes');
