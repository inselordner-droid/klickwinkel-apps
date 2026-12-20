# Importer-Tests

`node tests/import/run.mjs` (ca. 10 s, braucht Google Chrome und `npm install`):
bündelt `src/importer.js` mit esbuild in ein Temp-Verzeichnis, startet einen lokalen Server und headless Chrome
(`--use-angle=swiftshader`, prüft WebGL2), importiert jede Datei, prüft das Ergebnis mit einem *zweiten, unabhängigen*
GLTFLoader (Dreiecke > 0, Größe, Unterkante y=0, x/z mittig, Texturen/Animation/Vertexfarben, Warnungen,
deutsche Fehlermeldungen, **keine Anfrage an fremde Hosts oder an nicht erwartete Pfade**, keine unhandled rejections)
und schreibt `tests/import/out/kontaktbogen.png` (jedes Ergebnis gerendert, mit Beschriftung; Orientierung:
blaue Achse = +Z = vorne; die rote Nase des Test-Hauses muss nach vorne zeigen).
Optionen: `--nur <Teil der Fall-ID>`, `--breite <Seiten parallel>`.

Die Fälle stehen in `faelle.mjs`; Eingaben, die im Browser einfacher zu erzeugen sind (große/kaputte Texturen, kaputte
Dateien …), erzeugt `harness.js` (`GEN`). Große/Wächter-Dateien (150k-Dreiecke-Kugel, Zip-Bombe 310 MB, Zip mit
2001 Einträgen, mm-/Mikrometer-STL, LWO) erzeugt `run.mjs` bei jedem Lauf im Temp-Verzeichnis.

## Herkunft der Testdateien (`files/`, zusammen ca. 1,4 MB)

Selbst erzeugt mit Blender 5.2 im Hintergrund (`blender/make.py`:
`/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P tests/import/blender/make.py -- <ausgabe>`):
Test-Haus (Würfel mit 128×128-Schachbrettextur, rote Kegelnase nach vorne, blaue Kugel oben, dazu Kamera + Licht, die der
Importer entfernen muss):
`haus.glb`, `haus_draco.glb`, `gltf/haus.gltf + haus.bin + tex/haus_tex.png`, `obj/Haus Modell.obj + .mtl + haus_tex.png`,
`haus.fbx` (Textur eingebettet), `fbx_ext/haus_ext.fbx + .fbm/haus_tex.png`, `haus.stl`, `haus_farben.ply` (Vertexfarben),
`haus.usdz`, `haus.usdc`, `haus.usda`; `saeule_anim.glb` / `saeule_anim.fbx` (Säule mit 2 Knochen, Biege-Animation),
`viele_teile.glb` (30 Würfel), `wuerfel.blend` (für die Ablehnung).
Blender 5.2 hat keinen Collada- und keinen X3D-Export mehr → `.dae` und `.wrl` kommen aus dem three.js-Repo.

- `haus_meshopt.glb`: aus `haus.glb` mit `@gltf-transform/cli` (`gltf-transform meshopt haus.glb haus_meshopt.glb`).
- `haus_obj.zip`: aus den OBJ-Dateien mit `make-zip.mjs` (Unterordner, Textur `HAUS_TEX.PNG` in anderer Groß-/Kleinschreibung
  und über `../Texturen/…` verwiesen, `__MACOSX`- und `.DS_Store`-Müll dabei).
- Aus dem three.js-Repo, Tag **r187**, `examples/models/…` (MIT-Lizenz des Repos; die Modelle sind dort als Beispiele beigelegt),
  geholt von `https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/models/<pfad>`:
  | Datei | Pfad im Repo |
  |---|---|
  | `teapot.vox` | `vox/teapot.vox` |
  | `facecolors.3mf`, `pyramid.3mf`, `vertexcolors.3mf`, `cube_gears.3mf` | `3mf/…` |
  | `rook.amf` | `amf/rook.amf` |
  | `portalgun.3ds`, `textures/color.jpg`, `textures/normal.jpg` | `3ds/portalgun/…` |
  | `crystal.wrl` | `vrml/crystal.wrl` |
  | `weapon.md2` | `md2/ogro/weapon.md2` |
  | `skin_and_morph.dae` | `collada/skin_and_morph.dae` |
  | `box.kmz` | `kmz/Box.kmz` |
- Nicht im r187-Repo vorhanden: LWO-, OFF-, usda-Beispiele → LWO (minimales LWO2) und OFF werden von `run.mjs`/`harness.js` selbst erzeugt.

Draco: `haus_draco.glb` braucht im Test `app/draco/` (kopiert `run.mjs` aus `node_modules/three/examples/jsm/libs/draco`).
