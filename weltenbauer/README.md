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

## Einstieg, Aufgaben, Ideen

- **Zeig mir, wie es geht**: Klicki führt durch die erste Welt (Baum, Figur, Spielen). Startet beim ersten Öffnen von selbst.
- **Aufgaben** (Pokal): 17 Karten in drei Stufen mit Tipp und Abzeichen. Die App merkt selbst, wann eine Aufgabe geschafft ist.
- **Ideen**: drei Vorschläge, was das gewählte Objekt können könnte.
- **Vorlesen** (Lautsprecher): Danach liest jeder Tipp vor, auch auf Blöcke. Einführung und Aufgaben haben eine aufgenommene Stimme, alles andere spricht die deutsche Stimme des Geräts. Stimmen aus dem Internet werden nicht benutzt.
- **Einstellungen**: Linkshänder, starker Kontrast, Gamepad-Belegung.

## Für Erwachsene und Lehrkräfte

Startseite → Einstellungen → **Für Erwachsene** (mit PIN): „Ohne Ego-Shooter“, „Ohne Waffen“, Größe neuer Welten, Abzeichen zurücksetzen. Die PIN schützt vor versehentlichem Umstellen, sie ist kein Schutz gegen Profis: Wer die Browserdaten löscht, löscht auch PIN und Welten.

## Sichern und Papierkorb

**Alle Welten sichern** legt alle Welten mit eigenen Modellen und Aufnahmen in eine Datei. Zurück kommen sie über **Welt öffnen**; dabei wird nie eine vorhandene Welt überschrieben. Gelöschte Welten liegen 30 Tage im **Papierkorb**. Nach zwei Wochen ohne Sicherung erinnert die Startseite daran.

## Bauteile einrasten

Wände, Dächer, Straßen, Gleise und Kacheln aus demselben Paket passen wie Bausteine aneinander: Ein neues Teil rastet am nächsten Nachbarn ein und dreht sich passend. Der Knopf mit den Ziegeln unten schaltet das aus und an; am PC setzt die Umschalt- oder Alt-Taste kurz frei.

## Objekte finden

Über 4.300 Modelle. In „Objekte“ helfen drei Wege, schnell das Richtige zu finden:

- **Kategorien** mit Symbol und Namen (Natur, Bauteile, Fahrzeuge, Essen …). Wischen zeigt weitere.
- **Themenwelten** als Bilder: Tippe auf das Bild neben der Suche und wähle eine Welt (Mittelalter, Piraten, Eisenbahn, Weltraum, Grusel …). Dann siehst du nur Modelle dieser Welt.
- **Lieblinge:** Objekt wählen und unten auf das Herz tippen. **Zuletzt** zeigt, was du gerade benutzt hast. Beides steht ganz oben und wird auf dem Gerät gemerkt.
- **Stapel:** Eine Kachel mit Zahl enthält mehrere Varianten (Farben, Größen, Formen). Tippe darauf, um sie zu sehen.
- **Suche** nach deutschen oder englischen Wörtern, Umlaute egal („bäume“ = „baeume“, auch „tree“).

## Auswählen, gruppieren, Wege

- **Mehrere Objekte:** Lasso antippen und die Objekte umkreisen (am PC auch Umschalt + Ziehen oder `L`), oder Mehrfachauswahl einschalten und nacheinander antippen. „Aufheben“, ein Tipp auf den Boden oder `Esc` leert die Auswahl.
- **Gruppieren:** Aus mehreren Teilen wird ein neues Objekt mit eigenem Namen und eigenem Verhalten, zum Beispiel ein Rennfahrzeug. Der grüne Pfeil zeigt, wo vorne ist („Vorne ändern“ dreht weiter). Hatte genau ein Teil ein Verhalten, gilt es für die ganze Gruppe. „Auflösen“ stellt alle Teile zurück. Gruppen stehen auch unter „Objekte“ → „Eigene“.
- **Wege:** Unter „Welt“ stehen alle Wege; antippen springt hin. Ohne eigenen Namen heißen sie „Weg 1“, „Weg 2“ … Punkte zählen sich selbst neu, wenn einer gelöscht wird.

**Ganz einfach auf einem Weg bewegen:** Objekt antippen, unter „Auswahl“ auf „Auf einem Weg bewegen“ gehen, „Neuen Weg zeichnen“ wählen und die Punkte in die Welt tippen. Die Höhe stellt sich selbst ein: Schiffe bleiben auf dem Wasser, Flieger in der Luft, alles andere am Boden. Dasselbe gibt es als Verhalten in der Gruppe „Wege“ und als Block „bewege mich auf Weg“ unter „Bewegung“.

## Einsteigen und Fahren

Unter „Fertiges Verhalten“ → „Einsteigen & Fahren“ wird ein Objekt zum Fahrzeug: Auto, Schiff, Kanonenschiff, Raumschiff, Flugzeug, Hubschrauber oder Reittier. Die Spielfigur läuft hin, steigt bei Berührung ein und steuert ab dann das Fahrzeug. Mit dem Knopf „Aussteigen“ oder Taste X geht es zu Fuß weiter, in der Luft mit Fallschirm. Im Meer sucht das Spiel trockenes Land in der Nähe, sonst bleibt man an Bord.

Mit Blöcken: „Man kann in mich einsteigen“ zusammen mit einem Block aus „Spielart“, zum Beispiel „Ich bin das Schiff“. Dort lässt sich wählen, ob man beim Berühren oder erst mit Taste X einsteigt und ob die Figur steht, sitzt oder nicht zu sehen ist. Beim Ein- und Aussteigen gehen die Nachrichten „eingestiegen“ und „ausgestiegen“ an alle Objekte.

Schiff und Raumschiff gibt es auch direkt als Spielfigur. Das Schiff braucht Wasser (unter „Welt“).

**Schwimmen und Tauchen:** Ist unter „Welt“ das Wasser eingeschaltet und nicht tödlich, schwimmt deine Figur von selbst, sobald es tief genug ist. C oder der grüne Knopf ▼ taucht ab, Leertaste taucht auf und springt an Land. Im Flachen läuft sie wieder. Gegner und andere Figuren schwimmen auch.

**Tiere steuern:** Einem Tier das fertige Verhalten „Tier steuern“ (oder „Wildes Tier steuern“, „Drache steuern“) geben. Es läuft, schwimmt und taucht oder fliegt, je nach Tier. Leertaste: springen, auftauchen oder steigen. C: abtauchen oder landen. Umschalt: schnell. Mit „Auf dem Tier reiten“ steigt deine Figur auf. In den Blöcken heißt das „Ich bin das Tier“.

## Lebendige Tiere

Unter „Objekte“ → „Tiere“ gibt es über 80 animierte Tiere: Haustiere, Waldtiere, Vögel, Fische, Haie, Wale, Kraken, Schwärme, Dinos und Drachen. Im Spiel leben sie von selbst: Sie laufen, schwimmen, tauchen oder fliegen umher, fressen und ruhen sich aus. Sie gehen Hindernissen aus dem Weg, und scheue Tiere fliehen, wenn deine Figur oder ein Raubtier kommt. Unter „Welt“ lässt sich das abschalten. Durch feste Objekte kommen sie nie hindurch, nur wenn du bei ihnen „durchlässig“ einstellst.

Unter „Fertiges Verhalten“ gibt es dazu „Läuft umher“, „Bleibt stehen“, „Rennt weg“, „Folgt mir“, den jagenden Hai, die Riesenkrake, die mit einzelnen Armen ausholt und nach dir schlägt (ohne dieses Verhalten schwimmt sie friedlich durchs Meer), und den Adler, der angreift.

## Böden und Lava

Unter „Gelände“ → „Bemalen“ stehen 47 Böden mit eigenen Mustern, geordnet nach Themenwelten. „Ganzen Boden füllen“ färbt alles auf einmal um (rückgängig möglich). „Lava malen“ macht fließende, glühende Lava. Der Haken „Lava ist heiß“ bestimmt, ob sie ein Herz kostet. Damit sich Lava im Spiel ausbreitet, gibt es das Verhalten „Lavaquelle“ und den Block „Lava breitet sich hier aus“ unter „Aussehen“; die gebaute Welt bleibt dabei unverändert.

## Tragen, Waffen, Kaputtgehen

- **In die Hand nehmen:** Objekt auswählen → „Fertiges Verhalten“ → „Waffen & Tragen“ → „Zum Tragen“. Im Spiel mit `E` nehmen, mit `Q` weglegen, beim Laufen oder lange gedrückt werfen. Auf dem Handy gibt es Knöpfe dafür.
- **Waffenarten:** „Waffe zum Aufheben“ erkennt am Modell, was passt: Pistole, Schrot, Laser, Rakete, Zauber, Feuer, Eis, Bogen, Armbrust, Schwert, Dolch, Axt, Hammer, Speer, Wurfstern, Schild … Im Block „Ich bin eine Waffe“ lässt sich die Art ändern. Den Bogen spannt man durch Halten.
- **Kaputtgehen:** auseinanderfallen, explodieren, zersplittern, verbrennen oder nur Schaden zeigen. Gruppen zerfallen in ihre echten Teile.
- **Verhalten je Themenwelt:** „Fertiges Verhalten“ zeigt unter „Passend“ 6 bis 7 Ideen für die gewählte Themenwelt.

## Basic, Einfach, Profi und Hilfe bei Fehlern

- **Drei Stufen:** „Basic“ zeigt 17 Blöcke zum Anfangen, „Einfach“ alle Bausteine wie in Scratch, „Profi“ dazu fertige Verhalten, Spielart-, Physik- und Spezialblöcke. Schon gebaute Blöcke bleiben in jeder Stufe erhalten.
- **Prüfen:** sucht typische Fehler (kein Ziel gewählt, Name gibt es nicht, loser Block, fehlende Bedingung, Nachricht ohne Absender …) und springt zur Stelle.
- **Blöcke beim Spielen:** Das Puzzle-Symbol oben rechts zeigt die Blöcke einer Figur, der laufende Block leuchtet. Nur beim Testen, nicht im weitergegebenen Spiel.

## Mehrere Level, eigene Figuren, eigene Klänge

- **Level:** „Welt“ → „Neues Level anlegen“ erzeugt eine neue Welt mit derselben Spielfigur und auf Wunsch ein Tor dorthin. Gepäck, Punkte und Gold kommen mit; Herzen und Variablen beginnen neu. Verbundene Level sind beim Weitergeben dabei. Kehrt man in ein Level zurück, beginnt es von vorn.
- **Eigene Figur:** in „Objekte“ → „Eigene Figur“. Unter „Ideen“ wählst du eine Themenwelt und eine von 83 Rollen (Imkerin, Astronautin, Pirat, Roboter …). „Zufall“ würfelt eine Figur, die zur Welt passt. Kopf, Kleider und Gegenstände lassen sich danach frei mischen. Vorhandene Helden lassen sich unter „Auswahl“ umgestalten.
- **Eigene Klänge:** „Welt“ → „Klang aufnehmen“, dann Block „spiele meine Aufnahme“. Aufnahmen bleiben auf dem Gerät: Sie werden weder verschickt noch in Dateien gepackt, auch nicht beim gemeinsamen Bauen. Nur ihr Name steht in der Bau-Datei. Das Mikrofon braucht eine https-Adresse oder localhost.

## Musik

Unter „Welt“ → „Musik“ stehen 21 selbst komponierte Stücke: die vier bisherigen und je eines für Wald, Burg, Piraten, Hafen, Unterwasser, Stadt, Fabrik, Eisenbahn, Weltraum, Grusel, Zuhause, Zuckerwelt und Spielhalle, dazu Bosskampf, Rennen, Schlaflied und Siegesfest. Mit ▶ hörst du sie schon beim Bauen. Der Block „Musik“ wechselt das Stück im Spiel.

## Credits

Danke! Ohne diese Menschen gäbe es die Spielwelten nicht:

- **Kay Lousberg** (KayKit): Figuren, Städte, Burgen, Wälder und mehr, CC0 1.0. [KayKit auf GitHub](https://github.com/KayKit-Game-Assets), Pakete auch auf [itch.io](https://kaylousberg.itch.io/forest-nature-pack).
- **Kenney**: Piraten, Natur, Weltall, Eisenbahn und vieles mehr, CC0 1.0. [kenney.nl](https://kenney.nl/assets/pirate-kit)
- **Klickwinkel**: die eigenen Modelle und die Musik.

Alle Pakete mit Lizenz und Quelle: in der App unten auf der Startseite („Credits: 3D-Modelle und Ersteller“) und in [LIZENZEN.md](LIZENZEN.md). Ein weitergegebenes Spiel hat auf dem Startbild den Knopf „Credits“ mit den Erstellern der darin benutzten Modelle.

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
| `node tests/werkzeug.mjs` | Blockstufen, Hinweise, leuchtende Blöcke, Levelwechsel, eigene Figuren und Klänge | 1 min |
| `node tests/gross.mjs` | größte Baufläche (600 × 600 m): wachsen, malen, speichern, spielen | 30 s |
| `node tests/leben.mjs` | Bewegungen und ihre Schalter; Teile `bauen`, `spielen`, `export` einzeln startbar | 1,5 min |
| `node tests/musik.mjs` | Musik: Noten, berechneter Klang jedes Stücks, Wechsel und Vorhören (`noten`, `klang`, `bedienung`) | 2 min |
| `node tests/credits.mjs` | Credits in der App und im weitergegebenen Spiel | 1 min |
| `node tests/hilfe.mjs` | Einstieg, Erwachsenen-Bereich, Sicherung, Vorlesen, Aufgaben, Ideen, Bedienhilfen, Gamepad (Teile einzeln: `tour,schutz,sichern,vorlesen,aufgaben,ideen,bedienung,pad`) | 2 min |
| `node tests/layout.mjs` | alle Ansichten in allen Größen: nichts abgeschnitten oder verdeckt | 2 min |
| `node tests/import/run.mjs` | 52 Importfälle | 10 s |
| `node tests/bilder.mjs` | Bilder aller Ansichten in fünf Größen nach `tests/out/` | 1 min |
| `node tests/auswahl.mjs` | Menüs bleiben stehen, Wege, Lasso, Abwahl, Blockstufen, Gruppen (Teile einzeln: `menue,wege,lasso,stufen,gruppe,bruch,weiter`) | 90 s |
| `node tests/waffen.mjs` | Tragen, Werfen, Waffenarten, Kaputtgehen, Gegner mit Waffe, Knöpfe auf dem Handy, Export (Teile einzeln: `tragen,schuss,nah,wurf,kaputt,gegner,figuren,touch,bloecke,tempo,export`) | 2 min |
| `node tests/fahren.mjs` | Einsteigen, Aussteigen, Schiff, Raumschiff, Fallschirm, Knöpfe am Handy, einfacher Weg (Teile einzeln: `ein,schiff,raum,luft,regeln,touch,weg,bauen,export`) | 1 min |
| `node tests/tierki.mjs` | Tiere ziehen umher, gehen nie durch Festes, fliehen, bleiben in ihrem Reich (Teile einzeln: `alle wand zaun flucht reich voegel programm bloecke tempo`) | 2 min |
| `node tests/raeder.mjs` | Jedes Fahrzeug fährt als „Rennauto“ vorwärts, die Räder rollen passend und sichtbar | 1 min |
| `node tests/verhalten.mjs 1/5` | Alle fertigen Verhalten mit 26 sehr verschiedenen Objekten (Teile `1/5` … `5/5`, oder `1/1 solo` mit `NASS=0` und `NASS=1`) | je 2 min |
| `node tests/tiere.mjs` | Krake, Haie, Schwärme, Vögel (Teile einzeln: `statisch,verhalten,bauen,gruppe,spielen,export,tempo`) | 2 min |
| `node tests/kopie.mjs` | Kopieren und Einfügen in den Blöcken: nur Code, nie das Objekt | 40 s |
| `node tests/schwimmen.mjs` | Schwimmen, Tauchen, Tiere steuern und reiten mit echten Tasten (Teile einzeln: `figur,andere,tod,land,tier,flug,reiten,alle,touch,bild`) | 1 min |
| `node tests/boden.mjs` | Böden, Lava, Ausbreiten, Hitze, Export | 1 min |
| `node tests/themen.mjs` | die 89 Verhalten der Themenwelten im echten Spiel (einzeln: `piraten,stadt`) | 4 min |
| `node tests/unterwasser.mjs` | Ansicht unter Wasser (`bauen`, `spielen`) | 1 min |
| `node tests/tempo.mjs` | Leistung mit gebremster CPU, alle acht Vorlagen (Auswahl: `node tests/tempo.mjs td,flug`) | 80 s |

## Modelle importieren

Direkt: GLB, GLTF, VRM, USDZ/USD, FBX, DAE, OBJ (mit MTL), STL, PLY, 3MF, AMF, 3DS, WRL, VOX, MD2, KMZ, LWO, OFF und ZIP.

Nicht im Browser lesbar: .blend, .max, .ma/.mb, .c4d, .skp, .step. Diese Dateien im Ursprungsprogramm öffnen und als GLB exportieren (CAD: STL oder OBJ).
