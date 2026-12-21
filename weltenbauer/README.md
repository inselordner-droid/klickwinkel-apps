# Klickwinkel · 3D WELTENBAUER

3D-Spiele bauen, programmieren, spielen und weitergeben. Läuft im Browser auf PC, Tablet und Handy, ohne Konto und nach dem ersten Laden ohne Internet.

## Starten

Die App braucht keinen Server mit Programm dahinter, nur eine Webadresse (Doppelklick auf `index.html` reicht nicht). Zum Ausprobieren auf diesem Rechner:

```bash
npm start
```

## Vorlagen

Jump’n’Run, Ego-Shooter, Rennspiel, Strategiespiel und neu:

- **Abenteuer:** Gepäck (aufheben, abgeben), Figuren mit Fragen und Antworten, Zahlenschloss, Hebel, die zusammen ein Tor öffnen, Aufgaben mit Belohnung.
- **Parcours:** Stoppuhr mit Bestzeit, Sammelstücke mit Zähler, Förderband, Gebläse, Sprungschanze, Seilrutsche.
- **Tower Defense:** Türme verbessern und verkaufen, Ziel wählen (vorderster, stärkster, nächster), Knopf „Nächste Welle“ mit Countdown, Wellen-Zähler, fliegende Gegner.
- **Flug-Parcours:** Ringe der Reihe nach, Landeplatz, Leute retten.

Physik (Fertiges Verhalten „Physik“ und eigene Block-Kategorie „Physik“): Bälle und Kisten aus Holz, Gummi, Eis, Stein, Metall oder Ballon, Wippe, Pendel (Abrissbirne), Drehkreuz mit Motor, Dominosteine, Förderband, Wind, Mond-Schwerkraft, Auftrieb im Wasser, explosive Fässer, Druckplatten.

Lebendige Welt (Bereich „Welt“): Bäume und Pflanzen im Wind, wehende Fahnen, Wellen und Brunnen, schaukelnde Boote, rauchende Schornsteine, flackerndes Feuer, drehende Mühlen und Windräder, rollende Autoreifen. Jede Bewegung hat einen eigenen Schalter je Welt; ein einzelnes Objekt lässt sich unter „Auswahl“ anhalten. „Bewegung auch beim Bauen zeigen“ gilt nur für das eigene Gerät.

Die Baufläche wächst bis 600 × 600 m.

## Einfach, Profi und Hilfe bei Fehlern

- **Einfach/Profi:** Bei den Blöcken sind am Anfang nur 21 wichtige zu sehen. „Profi“ zeigt alle. Schon gebaute Blöcke bleiben in beiden Ansichten erhalten.
- **Prüfen:** sucht typische Fehler (kein Ziel gewählt, Name gibt es nicht, loser Block, fehlende Bedingung, Nachricht ohne Absender …) und springt zur Stelle.
- **Blöcke beim Spielen:** Das Puzzle-Symbol oben rechts zeigt die Blöcke einer Figur, der laufende Block leuchtet. Nur beim Testen, nicht im weitergegebenen Spiel.

## Mehrere Level, eigene Figuren, eigene Klänge

- **Level:** „Welt“ → „Neues Level anlegen“ erzeugt eine neue Welt mit derselben Spielfigur und auf Wunsch ein Tor dorthin. Gepäck, Punkte und Gold kommen mit; Herzen und Variablen beginnen neu. Verbundene Level sind beim Weitergeben dabei. Kehrt man in ein Level zurück, beginnt es von vorn.
- **Eigene Figur:** in „Objekte“ → „Eigene Figur“. Vorhandene Helden lassen sich unter „Auswahl“ umgestalten.
- **Eigene Klänge:** „Welt“ → „Klang aufnehmen“, dann Block „spiele meine Aufnahme“. Aufnahmen bleiben auf dem Gerät: Sie werden weder verschickt noch in Dateien gepackt, auch nicht beim gemeinsamen Bauen. Nur ihr Name steht in der Bau-Datei. Das Mikrofon braucht eine https-Adresse oder localhost.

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
| `node tests/neu.mjs` | Abenteuer, Parcours, Tower Defense, Flug-Parcours und Physik Station für Station | 1 min |
| `node tests/werkzeug.mjs` | Einfach/Profi, Hinweise, leuchtende Blöcke, Levelwechsel, eigene Figuren und Klänge | 1 min |
| `node tests/gross.mjs` | größte Baufläche (600 × 600 m): wachsen, malen, speichern, spielen | 30 s |
| `node tests/leben.mjs` | Bewegungen und ihre Schalter; Teile `bauen`, `spielen`, `export` einzeln startbar | 1,5 min |
| `node tests/layout.mjs` | alle Ansichten in allen Größen: nichts abgeschnitten oder verdeckt | 2 min |
| `node tests/import/run.mjs` | 52 Importfälle | 10 s |
| `node tests/bilder.mjs` | Bilder aller Ansichten in fünf Größen nach `tests/out/` | 1 min |
| `node tests/tempo.mjs` | Leistung mit gebremster CPU, alle acht Vorlagen (Auswahl: `node tests/tempo.mjs td,flug`) | 80 s |

## Modelle importieren

Direkt: GLB, GLTF, VRM, USDZ/USD, FBX, DAE, OBJ (mit MTL), STL, PLY, 3MF, AMF, 3DS, WRL, VOX, MD2, KMZ, LWO, OFF und ZIP.

Nicht im Browser lesbar: .blend, .max, .ma/.mb, .c4d, .skp, .step. Diese Dateien im Ursprungsprogramm öffnen und als GLB exportieren (CAD: STL oder OBJ).
