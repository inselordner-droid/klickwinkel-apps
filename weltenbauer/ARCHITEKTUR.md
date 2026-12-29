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
| `src/boden-muster.js` | Muster aller Böden per Code (256 × 256, nahtlos, bei Bedarf); `ART` = Kachelgröße in m und Malfunktion, `bodenBlatt()` = Bilder für die Auswahl |
| `src/boden.js` | Material des Geländes: Bodennummern als Textur (vier Ecken je Feld in einem Punkt), weiche Übergänge, `LAVA_GLSL` für Boden und Wasserfläche; `BODEN_Q` 0 = schwache Geräte. Eckpunktfarben im Gelände braucht nur noch AR |
| `src/boden-ui.js` | Bodenauswahl, Lava-Knopf und Füllen im Fenster „Gelände“ |
| `src/lava.js` | Block `l_lava` (Ausbreiten) und Hitze (`env.lavaHeiss` 1 oder 0; fehlt = nur heiß, wenn ein Objekt den Block mit Lava hat). Ändert nur eine Kopie von `terrain.c`, nie die gebaute Welt |
| `src/boden-verhalten.js` | fertige Verhalten zu Lava und Böden, hängt an `BEH` |
| `src/leben.js` | Rauch, Feuer, Drehteile, Räder, Boote für Editor und Spiel; Schalter in `W.env.leben` (fehlt = an, 0 = aus), je Objekt `o.still = 1`; Tabellen für Schornsteine und Drehteile je Modell |
| `src/unterwasser.js` | Kamera unter der Wasserfläche (nicht Lava): blauer Nebel, Himmel, Licht, Schleier, Fläche von unten, Lichtstrahlen, Luftblasen; je `View` als `view.uw` (`env()` nach `View.env`, `frame(cam)` vor jedem Bild, auch in `vr.js`) |
| `src/natur-anim.js` | Wind und Fahnen im Shader; `NATUR.wind/flag/wave` = 0 schaltet ohne Neuübersetzen aus |
| `src/editor.js`, `src/ui.js` | Bauen |
| `src/aufgaben.js` | nur Daten: Aufgabenkarten mit Zähler `f(W)`, Texte der Einführung und Lob. Wer einen Text ändert, braucht eine neue Aufnahme (`tools/stimme.mjs`), sonst liest das Gerät vor |
| `src/tour.js` | Klickis Hinweisblase und das Leuchten am Ziel; Ablauf (`fuehrung`, `aufgPruefen`) in `main.js` |
| `src/vorlesen.js` | Aufnahme, sonst lokale Gerätestimme; Vorlese-Modus fängt Tipps ab |
| `src/ideen.js` | Muster aus Name und Kategorie → passende Verhalten |
| `src/schutz.js` | was mit „ohne Waffen“ und „ohne Ego-Shooter“ verschwindet; neue Waffen-Blöcke und -Verhalten hier prüfen |
| `src/blocks.js` | Block-Programmierung (Blockly, Zelos-Optik) |
| `src/interp.js` | führt Block-JSON direkt aus (Generatoren, kein eval) |
| `src/runtime.js` | Spielen: Physik (Rapier), Steuerung, HUD |
| `src/pruef.js` | sucht typische Fehler in einer Welt (Hinweise) |
| `src/musik.js` | alle Musikstücke als Noten, Klangfarben, Spieler (`spieler(ac, kürzel, ziel)`); ohne Browser-Zugriffe beim Laden. `sound.js` entscheidet, was läuft. Neue Stücke nur anhängen |
| `src/musik-ui.js` | Musik wählen und vorhören im Welt-Fenster |
| `src/credits.js`, `credits.css`, `credits-spiel.js` | Credits in der App und (nur benutzte Modelle, `WELT_KATALOG.credits`) im weitergegebenen Spiel |
| `src/live.js` | Blöcke beim Spielen, laufender Block leuchtet |
| `src/waffen.js`, `src/waffen-griff.js`, `-pose`, `-schau`, `-bruch` | Halten und Waffen: Ablauf, Waffenarten und Griffpunkte, Arme und Ich-Ansicht, Effekte und Klänge, Trümmer. Der Gegenstand bleibt in der Szene, seine Lage folgt jedes Bild der Hand |
| `src/themen-verhalten.js` | fertige Verhalten je Themenwelt (nur Daten, Feld `th`), hängt an `BEH` in `behaviors.js` |
| `src/krake.js` | Krakenarme: Takt und Ziel je Arm (`e.arme`), Schlag-Ablauf für `b_jagd` „bleibe hier und schlage zu“, Schwimmtakt `schub`; gebogen werden die Arme im Shader `krake` in `tier-anim.js` |
| `src/proc-meer.js` | Modelle: Kraken, Haie, Delfin, Wal, Rochen, Qualle, Fischschwärme, Vögel, Vogelschwärme; Zusatzwerte `aT`/`aU` je Ecke für den Shader |
| `src/tier-anim.js` | `TIER`-Tabelle, `tierVon(id)` (Tabelle oder `tier` im Katalog), Bewegung im Shader oder über Clips, immer passend zum wirklichen Tempo von `e.pos`; Klasse `Bahn` (Kreise um einen Platz), Klasse `Tiere` (hängt in `leben.js`, Schalter `tiere`) |
| `src/raeder.js` | Speichen und Profil für glatte Räder, abgetrennte Räder für Modelle aus einem Guss (läuft beim Laden); gedreht wird in `leben.js` |
| `src/tier-ki.js` | `R.tki`: Tiere ohne Programm ziehen wirklich umher, weichen aus, fliehen, landen. Jede neue Lage wird vor dem Einnehmen mit dem ganzen Körper geprüft; nur ausdrücklich „durch“ darf durch Festes. `b_tier` und `b_jagd` benutzen dieselbe Bewegung (`agent`, `hin`, `zieh`, `denke`). Prüfen: `node tests/tierki.mjs`, Laufbilder: `node tests/tiere-lauf.mjs` |
| `src/proc-tiere2.js` | weitere selbst gebaute Tiere; neue Modelle immer hier hinten anhängen (Bildnummer = Reihenfolge) |
| `src/tiere-bloecke.js`, `src/tiere-verhalten.js` | Blöcke `b_tier` und `b_jagd`; fertige Verhalten für Tiere (`z_…`) |
| `src/gruppe.js` | Gruppen: `m = 'grp/<id>'`, Teile in `o.teile` (relativ zur Mitte unten, dürfen selbst Gruppen sein). Neuer Inhalt = neue id, darum merkt sich `models.js` das zusammengesetzte Modell. Alle Listen benutzter Modelle laufen über `modelle()` in `world.js` |
| `src/fahren.js` | `R.fz`: Einsteigen und Aussteigen (`b_ein` → `e.steig`), Schiff und Raumschiff samt Kamera, Sitzplatz, Fallschirm. Während der Fahrt ist `R.player` das Fahrzeug, die Figur hat `h.passagier` |
| `src/schwimmen.js` | `R.schw`: Schwimmen der Spielfigur (`schritt`, Zustand `e.schw`, `e.lage` 0 aufrecht … 1 flach), andere Figuren im Tiefen (`andere`, `e.npcS`), Tiere als Spielfigur (Modus `tier`: `e.tierArt` `schwimm` oder `flug`; Landtiere laufen im Modus `jump` mit `e.tierL`) |
| `src/schwimm-clips.js` | berechnet beim Laden die Bewegungen `swim`, `dive` und `tread` für das Skelett `held` |
| `src/wege.js` | Namen, Farben, Nummern der Wege; im Objekt steht nur der Schlüssel `A`, `B` … |
| `src/figur.js`, `src/figur-ui.js` | eigene Figuren: Teile mischen und färben, Fenster dazu |
| `src/figur-teile.js`, `src/figur-themen.js` | selbst gebaute Hüte, Kleider, Gegenstände; Rollen und Zufall je Themenwelt. Zusatzteile von KayKit stecken in `assets/figuren2/teile.glb` (`tools/assets/figuren2.mjs`). Gespeicherte Werte nie umbenennen, sonst sehen alte Figuren anders aus. |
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
- Kategorien `k`: figuren tiere natur gebaeude bauteile burg stadt strasse fahrzeuge weltraum moebel essen gegenstaende waffen plattformen grusel formen effekte. Symbol je Kategorie: `KAT_IC` in `src/models.js`.
- Themenwelt `th` (zweiter Filter in der Bibliothek, `THEMEN` in `src/models.js`): steht beim Paket (`packs[].th`), ältere Pakete bekommen sie über `ALT_TH`. Die Bilder der Welten (`assets/themen/<th>.webp`) erzeugt `node tools/assets/themen.mjs [th …]` aus kleinen Szenen mit den Modellen der App.
- Stapel `g` (Varianten auf einer Kachel): `tools/assets/gruppen.mjs`, Titel und Titelbild stehen im Katalog unter `groups`.
- `mitte(base)` in `packs-neu.mjs`: Originalpunkt, der zum Ursprung wird, für Baukästen neben dem Nullpunkt (Weltall, Rennbahn).
- Kürzel (`id`) gespeicherter Welten bleiben für immer gültig: `tests/katalog-ids.txt` listet die alten, `node tests/katalog.mjs` prüft das samt Dateien, Vorschaubildern und doppelten Namen.

### Neue Modellpakete einbauen (`tools/assets/`)
1. Paket in `packs-neu.mjs` eintragen (Ordner unter „C00 3D GameAssets“, neues Kürzel, Themenwelt, Maßstab: Figur 1,8 m, Tür ca. 2,2 m). Nur Pakete mit klarer freier Lizenz (CC0) – in `LIZENZEN.md` eintragen.
2. `node convert.mjs <paket>` → GLB in `assets/<paket>/`, Bericht mit Maßen in `_work/<paket>.json`.
3. `node thumbs.mjs <paket>` → Vorschaubilder.
4. Deutsche Namen in `namen/<paket>.json`: `{ "datei": ["Name", "kategorie", "suchwörter"] }` (Namen pro Paket eindeutig; englische Wörter aus dem Dateinamen ergänzt `katalog.mjs` selbst).
5. `node katalog.mjs`, dann `npm run build` und `node tests/katalog.mjs`.

Pakete von Quaternius aus „3d ergänzung“ (Zips in gleichnamige Ordner entpackt):
- Tiere und andere Figuren mit Skelett (`zoo`, `dinos`, `drache`, `astro`): Liste, Größen, Clips und Feld `tier` stehen in `tiere.json` (erzeugt von `tiere-gen.py`). `blender -b -P tiere-blender.py -- tiere.json <quellen> <roh>`, dann `node tiere.mjs <roh> <paket>`, `node thumbs.mjs <paket>`, `node katalog.mjs`. Clipnamen: idle walk run jump eat attack hit die swim fly (je Tier nur die vorhandenen). Die Ruhelage ist das erste Bild von idle, swim oder fly.
- `tier: { reich: 'land'|'wasser'|'luft', v, run (m/s), r (Umkreis m), scheu }` steht im Katalogeintrag.
- Statische (`autos2`, `schiffe2`, `haeuser2`, `natur3`, `megawald`, `megadorf`, `weltraum2`): `statisch.json`, `blender -b -P statisch-blender.py -- statisch.json <quellen> <roh> <pakete>`, dann `ROH=<roh> node convert.mjs <paket>` und wie oben. Räder heißen `wheel-N` und liegen auf ihrer Achse.

## Eigene Modelle (proc.js)
`export const PROC = [{ id:"proc/baum-rund", n:"Runder Baum", k:"natur", t:"…", i:0, s:[..], build(THREE) → BufferGeometry }]` – EINE zusammengefasste Geometrie mit Attributen position, normal, color (linear), ohne uv, ohne index-Zwang.
Optional `emissive:true`, `opacity:0.6`, `double:true`.

## Importer (importer.js)
`export async function importModel(files: File[], {onProgress}) → { glb:Uint8Array, name, size:[w,h,d], tri, warn:string[], format }` – wirft `Error` mit verständlicher deutscher Meldung.

## Einrasten der Bauteile

`src/raster.js` kennt je Paket Kachelgröße `T` und Stockwerkshöhe `H` (Meter) und rechnet ohne Browser. Das Gitter gibt immer das nächste Nachbarteil desselben Pakets vor, auch wenn es gedreht ist. Der Editor ruft es in `spot()` auf (Setzen, Geist, Linie malen), beim Verschieben eines einzelnen Teils und beim Kopieren. Test: `node tests/raster.mjs`.

## Böden

`GROUNDS` in `src/world.js`: `[Name, Farbe, [Themenwelten], Muster]`. Neue Böden nur hinten anhängen, die Nummer steht in jeder gespeicherten Welt. Die Farbe muss der mittleren Farbe des Musters entsprechen (AR, Straßen). Muster kommt als neuer Eintrag in `ART` (`boden-muster.js`) dazu, mehr ist nicht nötig. Nummer 7 ist Lava, 20 abgekühlte Lava, 5 und 6 sind Straße im Rennen. Die Lava hat eine eigene Uhr `NATUR.lava`, der Schalter `env.leben.lava` hält sie an. Test: `node tests/boden.mjs`, Bildzeit: `node tests/bild-tempo.mjs [Ordner]`.
