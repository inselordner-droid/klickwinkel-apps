# Quellen und Lizenzen

## 3D-Modelle

| Paket in der App | Modelle | Von | Lizenz | Quelle |
|---|---|---|---|---|
| Abenteurer | 32 | Kay Lousberg | CC0 1.0 | https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0 |
| Skelette | 17 | Kay Lousberg | CC0 1.0 | https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Skeletons-1.0 |
| Kleine Stadt | 41 | Kay Lousberg | CC0 1.0 | https://github.com/KayKit-Game-Assets/KayKit-City-Builder-Bits-1.0 |
| Kerker und Burg | 203 | Kay Lousberg | CC0 1.0 | https://github.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0 |
| Möbel | 53 | Kay Lousberg | CC0 1.0 | https://github.com/KayKit-Game-Assets/KayKit-Furniture-Bits-1.0 |
| Gruselnacht | 63 | Kay Lousberg | CC0 1.0 | https://github.com/KayKit-Game-Assets/KayKit-Halloween-Bits-1.0 |
| Mittelalter-Sechsecke | 201 | Kay Lousberg | CC0 1.0 | https://github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0 |
| Bauklötze und Testwelt | 72 | Kay Lousberg | CC0 1.0 | https://github.com/KayKit-Game-Assets/KayKit-Prototype-Bits-1.0 |
| Restaurant und Küche | 144 | Kay Lousberg | CC0 1.0 | https://github.com/KayKit-Game-Assets/KayKit-Restaurant-Bits-1.0 |
| Weltraumbasis | 57 | Kay Lousberg | CC0 1.0 | https://github.com/KayKit-Game-Assets/KayKit-Space-Base-Bits-1.0 |
| Hüpfwelt | 13 | Kenney | CC0 1.0 | https://github.com/KenneyNL/Starter-Kit-3D-Platformer |
| Spielzeugstadt | 15 | Kenney | CC0 1.0 | https://github.com/KenneyNL/Starter-Kit-City-Builder |
| Blaster-Arena | 7 | Kenney | CC0 1.0 | https://github.com/KenneyNL/Starter-Kit-FPS |
| Rennstrecke | 13 | Kenney | CC0 1.0 | https://github.com/KenneyNL/Starter-Kit-Racing |
| Klickwinkel-Modelle (`proc/…`) | 205 | eigens für diese App programmiert (`src/proc-*.js`) | eigene | – |

CC0 heißt: frei nutzbar, auch in eigenen Spielen, ohne Namensnennung. Die Modelle wurden für die App verkleinert, einheitlich skaliert und deutsch benannt.

## Klänge

| Dateien in `assets/klang/` | Herkunft |
|---|---|
| coin, jump, blaster, enemy_hurt | Kenney, Starter-Kits (Quellen wie oben), CC0 1.0 |
| boom, boost, break, cheer, door, engine, power, skid, splash, warp | eigens für diese App berechnet (`tools/klaenge.mjs`), keine fremden Aufnahmen |

Musik wird im Browser berechnet, dafür gibt es keine Dateien.

## Schriften

Gabarito und Atkinson Hyperlegible, SIL Open Font License 1.1.

## Programmbibliotheken

| Bibliothek | Version | Lizenz |
|---|---|---|
| three.js (samt Lade-Modulen) | 0.187.0 | MIT |
| Draco-Entpacker (bei three.js dabei) | – | Apache 2.0 |
| Blockly | 13.5.1 | Apache 2.0 |
| Rapier (`rapier3d-compat`) | 0.21.0 | Apache 2.0 |
| fflate | 0.8.4 | MIT |
| jsQR (QR-Codes lesen, gemeinsames Bauen) | 1.4.0 | Apache 2.0 |
| qrcode-generator (QR-Codes zeigen) | 2.0.4 | MIT |

Die Lizenztexte liegen in `lizenzen/`.

## Testdateien

Die Dateien in `tests/import/files/` dienen nur der Prüfung und gehören nicht zur App. Herkunft und Lizenz jeder Datei stehen in `tests/import/README.md`.
