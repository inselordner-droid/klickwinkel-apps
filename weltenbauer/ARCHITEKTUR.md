# 3D WELTENBAUER – Architektur (v1)

Statische PWA ohne Server. Quelltext in `src/` (ES-Module), `npm run build` bündelt mit esbuild nach `app/` (mit Code-Splitting). Ausgeliefert werden `index.html`, `app/`, `assets/`, `icons/`, `sw.js`, `manifest.webmanifest`.

| Datei | Aufgabe |
|---|---|
| `src/main.js` | Start, Startbildschirm, Wechsel zwischen den Bereichen |
| `src/store.js` | Speichern (IndexedDB), Weitergabe als `.welt`-Datei (Zip) |
| `src/world.js` | Weltformat, Baufläche, Admin-Begrenzung |
| `src/models.js` | Katalog laden, Modelle laden und vervielfältigen |
| `src/proc.js` | selbst gebaute Modelle (reiner Code) |
| `src/importer.js` | eigene 3D-Modelle einlesen, alles wird zu GLB |
| `src/terrain.js` | formbares Gelände in Kacheln zu 40 m; Treffer und Physik rechnen direkt mit dem Höhenfeld |
| `src/leben.js` | Rauch, Feuer, Drehteile, Räder, Boote für Editor und Spiel; Schalter in `W.env.leben` (fehlt = an, 0 = aus), je Objekt `o.still = 1`; Tabellen für Schornsteine und Drehteile je Modell |
| `src/natur-anim.js` | Wind und Fahnen im Shader; `NATUR.wind/flag/wave` = 0 schaltet ohne Neuübersetzen aus |
| `src/editor.js`, `src/ui.js` | Bauen |
| `src/blocks.js` | Block-Programmierung (Blockly, Zelos-Optik) |
| `src/interp.js` | führt Block-JSON direkt aus (Generatoren, kein eval) |
| `src/runtime.js` | Spielen: Physik (Rapier), Steuerung, HUD |
| `src/pruef.js` | sucht typische Fehler in einer Welt (Hinweise) |
| `src/live.js` | Blöcke beim Spielen, laufender Block leuchtet |
| `src/figur.js`, `src/figur-ui.js` | eigene Figuren: Teile mischen und färben, Fenster dazu |
| `src/klang.js` | eigene Klänge aufnehmen |
| `src/behaviors.js` | fertige Verhalten = fertige Blockstapel |
| `src/templates.js` | Vorlagen der Spielarten |

## Maße
1 Einheit = 1 Meter, Y zeigt nach oben, Figuren sind etwa 1,8 m groß, Ursprung eines Modells = Mitte der Standfläche (x/z-Mitte, y = 0 unten). Vorne = +Z.

## Katalog `assets/katalog.json`
```json
{ "packs": [{ "id":"burg", "name":"…", "autor":"Kay Lousberg", "lizenz":"CC0 1.0", "quelle":"https://…", "thumbs":"assets/burg/thumbs.webp", "cols":16, "cell":96 }],
  "items": [{ "id":"burg/wall", "n":"Mauer", "k":"gebaeude", "t":"mauer wand burg stein", "p":"burg",
              "f":"assets/burg/wall.glb", "tex":{"MaterialName":"assets/burg/atlas.webp"},
              "s":[4,4,1], "tri":120, "i":0, "rig":"held" }] }
```
- GLB-Dateien enthalten KEINE Bilder; `tex` ordnet dem Materialnamen die geteilte Textur zu (sonst läge sie hundertfach im Speicher).
- `s` = Größe in Metern nach Skalierung (die Skalierung ist in die GLB eingerechnet), `i` = Nummer im Vorschaubild.
- `rig` nur bei Figuren: Animationen liegen geteilt in `assets/figuren/anim-<rig>.glb`, Clipnamen: idle walk run jump fall land attack shoot hit die cheer sit interact.
- Kategorien `k`: figuren tiere natur gebaeude burg stadt strasse fahrzeuge weltraum moebel essen gegenstaende waffen plattformen grusel formen effekte

## Eigene Modelle (proc.js)
`export const PROC = [{ id:"proc/baum-rund", n:"Runder Baum", k:"natur", t:"…", i:0, s:[..], build(THREE) → BufferGeometry }]` – EINE zusammengefasste Geometrie mit Attributen position, normal, color (linear), ohne uv, ohne index-Zwang.
Optional `emissive:true`, `opacity:0.6`, `double:true`.

## Importer (importer.js)
`export async function importModel(files: File[], {onProgress}) → { glb:Uint8Array, name, size:[w,h,d], tri, warn:string[], format }` – wirft `Error` mit verständlicher deutscher Meldung.
