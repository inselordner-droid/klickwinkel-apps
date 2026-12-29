/* Eigene Blender-Modelle in den Katalog eintragen. Vorher: klickwinkel-blender.py (schreibt GLBs und Bilder).
   Aufruf: node tools/assets/klickwinkel.mjs <bilderordner> */
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const ROOT = path.join(import.meta.dirname, '../..'), D = 'assets/klickwinkel/', pics = process.argv[2];
const L = [['klicki', 'Klicki', 'figuren', 'klicki helfer maskottchen klickwinkel freund wuerfel winken'], ['pokal_gold', 'Goldpokal', 'gegenstaende', 'pokal gold gewinner sieger preis cup trophaee'], ['pokal_silber', 'Silberpokal', 'gegenstaende', 'pokal silber zweiter preis cup trophaee'], ['pokal_bronze', 'Bronzepokal', 'gegenstaende', 'pokal bronze dritter preis cup trophaee'], ['medaille', 'Medaille', 'gegenstaende', 'medaille orden gewinner sieger preis stern'], ['siegertreppchen', 'Siegertreppchen', 'gegenstaende', 'siegertreppchen podest podium gewinner sport'], ['klickwinkel_kiste', 'Bunte Schatztruhe', 'gegenstaende', 'schatztruhe truhe kiste schatz piraten']];
const f = path.join(ROOT, 'assets/katalog.json'), K = JSON.parse(fs.readFileSync(f, 'utf8')), C = 96;
K.packs = K.packs.filter(p => p.id !== 'klickwinkel'); K.items = K.items.filter(i => i.p !== 'klickwinkel');
K.packs.push({ id: 'klickwinkel', name: 'Klicki und Pokale', autor: 'Klickwinkel', lizenz: 'eigene Modelle', thumbs: D + 'thumbs.webp', cols: 16, cell: C, th: 'spiel' });
L.forEach(([b, n, k, t], i) => { const u = fs.readFileSync(path.join(ROOT, D, b + '.glb')), g = JSON.parse(u.subarray(20, 20 + u.readUInt32LE(12)).toString()); const P = g.meshes.flatMap(m => m.primitives), A = P.map(p => g.accessors[p.attributes.POSITION]), s = [0, 1, 2].map(c => +(Math.max(...A.map(a => a.max[c])) - Math.min(...A.map(a => a.min[c]))).toFixed(2)); K.items.push({ id: 'klickwinkel/' + b, n, k, t, p: 'klickwinkel', f: D + b + '.glb', s, tri: P.reduce((q, p) => q + g.accessors[p.indices].count / 3, 0), i, th: 'spiel' }); });
execFileSync('python3', ['-c', `import sys
from PIL import Image
p,o,*n=sys.argv[1:]; C=96; B=Image.new('RGBA',(16*C,C))
for i,b in enumerate(n): B.paste(Image.open(p+'/'+b+'.png').convert('RGBA').resize((C-6,C-6),Image.LANCZOS),(i*C+3,3))
B.save(o+'thumbs.webp',quality=88); Image.open(p+'/klicki-gross.png').convert('RGBA').resize((288,288),Image.LANCZOS).save(o+'klicki.webp',quality=88)`, pics, path.join(ROOT, D), ...L.map(x => x[0])]);
fs.writeFileSync(f, JSON.stringify(K)); console.log(K.items.filter(i => i.p === 'klickwinkel').map(i => i.id + ' ' + i.s + ' ' + i.tri).join('\n'));
