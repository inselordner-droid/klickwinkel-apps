# Klickwinkel · 3D WELTENBAUER

3D-Spiele bauen, programmieren, spielen und weitergeben. Läuft im Browser auf PC, Tablet und Handy, ohne Konto und nach dem ersten Laden ohne Internet.

## Starten

Die App braucht keinen Server mit Programm dahinter, nur eine Webadresse (Doppelklick auf `index.html` reicht nicht). Zum Ausprobieren auf diesem Rechner:

```bash
npm start
```

## Gemeinsam bauen

Ein Gerät öffnet seine Welt und tippt auf **Gemeinsam** (Personen-Symbol) → **Gerät einladen**. Das andere Gerät tippt auf der Startseite auf **Mitbauen** und scannt den QR-Code. Es zeigt dann selbst einen Code, den das Gastgeber-Gerät mit seiner Kamera liest. Danach sehen alle jede Änderung sofort. Die Geräte verbinden sich direkt im selben WLAN (WebRTC), ohne Server und ohne Internet. Manche Schul- und Gäste-WLANs sperren Verbindungen zwischen Geräten; dann hilft ein eigener Hotspot. Gespielt wird auf jedem Gerät für sich; beim gemeinsamen Bauen ist Rückgängig aus.

## Weiterentwickeln

```bash
npm install
```

```bash
npm run build
```

Quelltext liegt in `src/`, die fertige App in `app/` und `sw.js` (beides baut `npm run build`). Aufbau, Dateiformat und Regeln: `ARCHITEKTUR.md`. Herkunft aller Modelle und Klänge: `LIZENZEN.md`.

## Prüfen

Braucht Google Chrome.

| Befehl | Prüft | Dauer |
|---|---|---|
| `npm test` | Bedienung, Admin-Grenze, Blöcke, Import, Speichern, Weitergabe, Touch, Laufen und Wände, Offline | 45 s |
| `node tests/spiel.mjs` | spielt alle vier Vorlagen bis zum Ende | 2 min |
| `node tests/import/run.mjs` | 52 Importfälle | 10 s |
| `node tests/bilder.mjs` | Bilder aller Ansichten in fünf Größen nach `tests/out/` | 1 min |
| `node tests/tempo.mjs` | Leistung mit gebremster CPU | 40 s |

## Modelle importieren

Direkt: GLB, GLTF, VRM, USDZ/USD, FBX, DAE, OBJ (mit MTL), STL, PLY, 3MF, AMF, 3DS, WRL, VOX, MD2, KMZ, LWO, OFF und ZIP.

Nicht im Browser lesbar: .blend, .max, .ma/.mb, .c4d, .skp, .step. Diese Dateien im Ursprungsprogramm öffnen und als GLB exportieren (CAD: STL oder OBJ).
