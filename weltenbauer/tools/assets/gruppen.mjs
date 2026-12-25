/* Fasst ähnliche Modelle zu einer Bibliotheks-Kachel zusammen („Tanne · 24“). Gruppen gibt es nur innerhalb eines Pakets und einer Kategorie.
   gruppen.json: je Paket eine Liste [kurzname, Titel, Muster auf den Dateinamen, Titelbild (Dateiname, wahlweise)]; die erste passende Regel gewinnt, alles Übrige bleibt einzeln.
   Pakete ohne Eintrag (neu dazugekommen) werden automatisch nach dem Wortstamm gruppiert. Prüfen: node gruppen.mjs --pruefen */
import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
const HAND = JSON.parse(fs.readFileSync(new URL('./gruppen.json', import.meta.url)));
export const MIN = 3, MAX = 45;
const BEIWERK = new Set('red blue green yellow white black brown grey gray purple orange dark large small big medium tall short wide narrow long high low corner curve curved end half round square straight open closed decorated inner outer left right top bottom'.split(' '));
const base = id => id.slice(id.indexOf('/') + 1), stamm = b => b.toLowerCase().split(/[_\-]+/).filter(w => w.length > 1 && !/^[\dx]+$/.test(w) && !BEIWERK.has(w)).join('-');
const wahl = (l, cover) => l.find(i => base(i.id) === cover) || [...l].sort((a, b) => a.n.length - b.n.length || a.tri - b.tri)[0];
function auto(liste) { const m = new Map(), out = [], titel = new Set();
  for (const it of liste) { const s = stamm(base(it.id)); if (!s) continue; const k = it.k + ' ' + s; if (!m.has(k)) m.set(k, { s, l: [] }); m.get(k).l.push(it); }
  for (const { s, l } of m.values()) { if (l.length < MIN || l.length > MAX) continue; const worte = l.map(i => i.n.split(' ')); let z = 0; while (worte.every(w => w[z] && w[z] === worte[0][z])) z++;
    const n = worte[0].slice(0, z).join(' '); if (!n || n.length > 22 || titel.has(n)) continue; titel.add(n); out.push({ slug: s + (out.some(g => g.slug === s) ? '-' + l[0].k : ''), n, l }); }
  return out; }
/** Ergebnis: Map id → Gruppenschlüssel; .titel: Map Schlüssel → { n, i }; .fehler: Regeln, die nichts oder zu Verschiedenes treffen. */
export function gruppen(items) {
  const res = new Map(), titel = new Map(), fehler = [], pakete = new Map();
  for (const it of items) { if (!pakete.has(it.p)) pakete.set(it.p, []); pakete.get(it.p).push(it); }
  const neu = (p, slug, n, l, cover) => { const key = p + '/' + slug; if (titel.has(key)) fehler.push('Schlüssel doppelt: ' + key); if (cover && !l.some(i => base(i.id) === cover)) fehler.push(`Titelbild ${cover} gehört nicht zu ${key}`); titel.set(key, { n, i: wahl(l, cover).id }); for (const i of l) res.set(i.id, key); };
  for (const [p, liste] of pakete) {
    if (!HAND[p]) { for (const g of auto(liste)) neu(p, g.slug, g.n, g.l); continue; }
    const frei = new Set(liste);
    for (const [slug, n, muster, cover] of HAND[p]) { const re = new RegExp(muster), l = [...frei].filter(i => re.test(base(i.id)));
      if (!l.length) { fehler.push(`Regel trifft nichts: ${p}/${slug}`); continue; } if (new Set(l.map(i => i.k)).size > 1) fehler.push(`Mehrere Kategorien: ${p}/${slug} (${[...new Set(l.map(i => i.k))]})`);
      for (const i of l) frei.delete(i); neu(p, slug, n, l, cover); }
  }
  res.titel = titel; res.fehler = fehler; return res;
}
export function pruefe(items) {
  const g = gruppen(items), fehler = [...g.fehler], M = new Map(), namen = new Set();
  for (const it of items) { const k = g.get(it.id); if (!k) continue; if (!M.has(k)) M.set(k, []); M.get(k).push(it); }
  for (const [key, t] of g.titel) { const l = M.get(key) || [], p = key.split('/')[0];
    if (l.length < MIN || l.length > MAX) fehler.push(`${key}: ${l.length} Teile`);
    if (t.n.length > 22) fehler.push(`${key}: Titel zu lang (${t.n})`);
    if (namen.has(p + '|' + t.n.toLowerCase())) fehler.push(`Titel doppelt in ${p}: ${t.n}`); namen.add(p + '|' + t.n.toLowerCase());
    if (!l.some(i => i.id === t.i)) fehler.push(`${key}: Titelbild gehört nicht zur Gruppe`); }
  const kacheln = {}; for (const it of items) { const z = kacheln[it.k] ||= { vorher: 0, nachher: 0 }; z.vorher++; if (!g.has(it.id)) z.nachher++; }
  for (const l of M.values()) kacheln[l[0].k].nachher++;
  return { fehler, kacheln, gruppen: g, mitglieder: M };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { items } = JSON.parse(fs.readFileSync(new URL('../../assets/katalog.json', import.meta.url))), r = pruefe(items);
  if (process.argv.includes('--liste')) for (const [k, l] of r.mitglieder) console.log(`${k} „${r.gruppen.titel.get(k).n}“ ${l.length}: ${l.map(i => base(i.id)).join(' ')}`);
  if (process.argv.includes('--pruefen')) { const s = Object.values(r.kacheln).reduce((a, z) => [a[0] + z.vorher, a[1] + z.nachher], [0, 0]); console.table({ ...r.kacheln, GESAMT: { vorher: s[0], nachher: s[1] } }); console.log(r.mitglieder.size, 'Gruppen'); console.log(r.fehler.length ? r.fehler.join('\n') : 'alles in Ordnung'); process.exitCode = r.fehler.length ? 1 : 0; }
}
