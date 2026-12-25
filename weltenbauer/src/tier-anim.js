/* Lebendige Tiere: Bewegung am Modell (Shader) und Ziehen durch die Welt.
   Körperwelle für Haie und Fische, einzeln schlängelnde Krakenarme, Flügelschlag mit Gleitphasen, Schwärme als EIN Netz.
   Jedes Tier hat ein eigenes Material (gleiches Programm) mit eigener Zeit uP: so kann es schneller schlagen, ohne zu springen.
   Zusatzwerte je Ecke (aT, aU) machen proc-meer.js und proc-tiere.js. Ruhelage = Geometrie, uP = 0.
   Diese Datei zeigt nur, wie sich ein Tier bewegt (immer passend zum wirklichen Tempo von e.pos). WOHIN es geht, entscheidet tier-ki.js. */
import * as THREE from 'three';
import { heightAt } from './world.js';
import { Cat, load } from './models.js';
const V3 = THREE.Vector3, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), weich = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, dreh = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

/* art: Shader; reich: wasser | luft | '' (bleibt am Platz); r Umkreis und v Tempo beim Ziehen; h: Flughöhe über Grund bzw. t: wie tief die Unterkante unter der Wasserfläche liegt;
   f: Takt; u: Werte für den Shader.
   Landtiere (reich land): v Schritt, run Rennen, b Höhe der Hüfte in m (daraus folgt der Takt der Beine), hop Sprungweite in m statt Schritten, nass: so tief liegt es im Wasser (fehlt = geht nicht hinein), frisst: 1.
   scheu: 0 zahm, 1 vorsichtig, 2 scheu; raub: andere Tiere fliehen davor; sitzt: landet und ruht am Boden; dreh: Winkel zwischen Laufrichtung und Vorderseite (Krabbe läuft seitwärts) */
export const TIER = {
  'proc/riesenkrake': { art: 'krake', reich: 'wasser', r: 10, v: 1.5, run: 3, t: 1.7, f: 1, raub: 1, dreh: Math.PI, welle: .8, u: { uAmp: 1 } }, 'proc/krake': { art: 'krake', reich: 'wasser', r: 4, v: .8, run: 3, scheu: 2, t: 1.2, f: 1.5, dreh: Math.PI, welle: .35, u: { uAmp: 1, uL: .12 } },
  'proc/hai': { art: 'koerper', reich: 'wasser', r: 9, v: 2.6, run: 5.5, raub: 1, t: 1.18, f: 4.2, u: { uL: 4.6, uAmp: .1, uK: 4.2 } }, 'proc/hammerhai': { art: 'koerper', reich: 'wasser', r: 8, v: 2.3, run: 5, raub: 1, t: 1.18, f: 3.8, u: { uL: 4.3, uAmp: .1, uK: 4.2 } },
  'proc/delfin': { art: 'koerper', reich: 'wasser', r: 8, v: 3.6, run: 7, scheu: 0, t: .85, f: 5, welle: .5, u: { uL: 2.3, uAmp: .12, uK: 3.4, uHoch: 1 } }, 'proc/wal': { art: 'koerper', reich: 'wasser', r: 16, v: 2, run: 3.2, scheu: 0, t: 2.9, f: 1.5, u: { uL: 8.9, uAmp: .07, uK: 3, uHoch: 1 } },
  'proc/rochen': { art: 'rochen', reich: 'wasser', r: 7, v: 1.7, run: 4, scheu: 2, t: 1.4, f: 2.6, u: { uL: 1.22, uAmp: .3 } }, 'proc/qualle': { art: 'qualle', reich: 'wasser', r: 1.5, v: .25, run: .5, scheu: 0, t: 1.7, f: 2.2, welle: .35, u: { uL: 1.07, uAmp: .13 } },
  'proc/schwarm-sardinen': { art: 'schwarm', reich: 'wasser', r: 5, v: .7, run: 3, scheu: 2, t: 2.4, f: 1, u: {} }, 'proc/schwarm-riff': { art: 'schwarm', reich: 'wasser', r: 3, v: .4, run: 2.6, scheu: 2, t: 2.2, f: 1, u: {} }, 'proc/schwarm-clown': { art: 'schwarm', reich: 'wasser', r: 2, v: .3, run: 2.4, scheu: 2, t: 1.7, f: 1, u: {} },
  'proc/schwarm-thunfisch': { art: 'schwarm', reich: 'wasser', r: 11, v: 3, run: 6, scheu: 1, t: 2.4, f: 1.1, u: { uWeg: .3 } }, 'proc/schwarm-bunt': { art: 'schwarm', reich: 'wasser', r: 5, v: 1.1, run: 3, scheu: 2, t: 1.7, f: 1.3, u: { uWeg: .16 } },
  'proc/moewe': { art: 'vogel', reich: 'luft', r: 10, v: 5.5, run: 8, scheu: 2, h: 6.5, f: 7, u: { uAmp: .62, uGl: .85 } }, 'proc/adler': { art: 'vogel', reich: 'luft', r: 16, v: 6.5, run: 9, scheu: 1, raub: 1, h: 13, f: 4.6, u: { uAmp: .5, uGl: .97 } }, 'proc/papagei': { art: 'vogel', reich: 'luft', r: 7, v: 4.6, run: 7, scheu: 2, h: 4.5, f: 11, u: { uAmp: .75, uGl: .4 } },
  'proc/rabe': { art: 'vogel', reich: 'luft', r: 9, v: 5, run: 7.5, scheu: 2, h: 7, f: 7.5, u: { uAmp: .62, uGl: .7 } }, 'proc/eule': { art: 'vogel', reich: 'luft', r: 8, v: 3.8, run: 6, scheu: 1, h: 5, f: 5.6, u: { uAmp: .58, uGl: .8 } }, 'proc/flamingo': { art: 'vogel', reich: 'luft', r: 13, v: 5.8, run: 8, scheu: 2, h: 8, f: 6.4, u: { uAmp: .55, uGl: .35 } }, 'proc/storch': { art: 'vogel', reich: 'luft', r: 14, v: 5.4, run: 8, scheu: 2, h: 10, f: 4.8, u: { uAmp: .52, uGl: .92 } },
  'proc/schwarm-zugvoegel': { art: 'vogelschwarm', reich: 'luft', r: 24, v: 6.5, run: 9, scheu: 1, h: 15, f: 1, u: { uWeg: .22, uF: 5.4 } }, 'proc/schwarm-spatzen': { art: 'vogelschwarm', reich: 'luft', r: 9, v: 3, run: 6, scheu: 2, h: 6, f: 1, u: { uF: 15 } },
  /* selbst gebaute Land-, Luft- und Wassertiere aus proc-tiere.js und proc-tiere2.js */
  'proc/huhn': { art: 'lauf', reich: 'land', r: 5, v: .8, run: 3.4, b: .17, scheu: 2, frisst: 1, f: 5, u: { uAmp: .62, uBob: .012, uNick: .09 } }, 'proc/pinguin': { art: 'lauf', reich: 'land', r: 5, v: .6, run: 1.9, b: .16, nass: .55, f: 4, u: { uAmp: .5, uWat: .13 } },
  'proc/hase': { art: 'lauf', reich: 'land', r: 7, v: 1.5, run: 6.4, b: .15, hop: .62, scheu: 2, frisst: 1, f: 6, u: { uAmp: .75, uHop: .13, uNick: .16 } }, 'proc/fuchs': { art: 'lauf', reich: 'land', r: 9, v: 1.4, run: 6, b: .22, scheu: 1, raub: 1, frisst: 1, f: 3.4, u: { uAmp: .55, uBob: .02 } },
  'proc/katze': { art: 'lauf', reich: 'land', r: 7, v: 1.1, run: 5.5, b: .19, scheu: 1, frisst: 1, f: 2.4, u: { uAmp: .52, uBob: .014 } }, 'proc/hund': { art: 'lauf', reich: 'land', r: 8, v: 1.4, run: 6, b: .25, frisst: 1, f: 9, u: { uAmp: .55, uBob: .022 } },
  'proc/kuh': { art: 'lauf', reich: 'land', r: 8, v: .85, run: 4, b: .5, frisst: 1, f: 1.8, u: { uAmp: .42, uBob: .02 } }, 'proc/schaf': { art: 'lauf', reich: 'land', r: 7, v: .9, run: 4.4, b: .3, scheu: 1, frisst: 1, f: 2.4, u: { uAmp: .5, uBob: .02 } },
  'proc/schwein': { art: 'lauf', reich: 'land', r: 6, v: .85, run: 4, b: .26, frisst: 1, f: 4, u: { uAmp: .5, uBob: .016 } }, 'proc/pferd': { art: 'lauf', reich: 'land', r: 11, v: 1.6, run: 7.6, b: .86, scheu: 0, frisst: 1, f: 1.8, u: { uAmp: .46, uBob: .035 } },
  'proc/esel': { art: 'lauf', reich: 'land', r: 7, v: 1.1, run: 5, b: .56, frisst: 1, f: 2, u: { uAmp: .46, uBob: .022 } }, 'proc/zebra': { art: 'lauf', reich: 'land', r: 11, v: 1.5, run: 7.6, b: .76, scheu: 2, frisst: 1, f: 2, u: { uAmp: .46, uBob: .03 } },
  'proc/frosch': { art: 'lauf', reich: 'land', r: 4, v: .8, run: 3.2, b: .14, hop: .6, nass: .2, scheu: 2, f: 3, u: { uAmp: 1.05, uHop: .2, uNick: .2 } }, 'proc/schildkroete': { art: 'lauf', reich: 'land', r: 4, v: .22, run: .5, b: .16, nass: .2, frisst: 1, f: 1.6, u: { uAmp: .85, uWat: .03 } },
  'proc/dinosaurier': { art: 'lauf', reich: 'land', r: 12, v: 1.7, run: 5.6, b: .75, raub: 1, frisst: 1, f: 1.6, u: { uAmp: .5, uBob: .05, uWat: .035 } },
  'proc/vogel': { art: 'lauf', reich: 'luft', r: 6, v: 3.4, run: 6, h: 3.6, scheu: 2, sitzt: 1, b: .11, f: 15, welle: .4, u: { uAmp: .5, uNick: .1 } }, 'proc/schmetterling': { art: 'lauf', reich: 'luft', r: 3.5, v: 1.1, run: 2.8, h: 1.3, scheu: 1, sitzt: 1, b: .1, f: 16, welle: .45, u: { uFlatt: .05 } },
  'proc/drache-klein': { art: 'lauf', reich: 'luft', r: 8, v: 2.8, run: 5.5, h: 3.4, sitzt: 1, b: .3, f: 8, welle: .5, raub: 1, u: { uAmp: .5, uFlatt: .1 } }, 'proc/fisch': { art: 'koerper', reich: 'wasser', r: 4, v: 1, run: 3.4, scheu: 2, t: .85, f: 6.5, u: { uL: .85, uAmp: .16, uK: 3.4 } },
  'wildnis/fish': { art: 'koerper', reich: 'wasser', r: 4, v: 1, run: 3.2, scheu: 2, t: .6, f: 7, dreh: -Math.PI / 2, u: { uL: .61, uAmp: .14, uK: 3.6, uQuer: -1 } }, 'wildnis/fish-large': { art: 'koerper', reich: 'wasser', r: 5, v: 1.1, run: 3.6, scheu: 2, t: .75, f: 6, dreh: -Math.PI / 2, u: { uL: .92, uAmp: .14, uK: 3.6, uQuer: -1 } },
  'proc/baer': { art: 'lauf', reich: 'land', r: 10, v: 1.1, run: 5.6, b: .5, raub: 1, frisst: 1, f: 1.6, u: { uAmp: .46, uBob: .025, uWat: .03 } }, 'proc/wildschwein': { art: 'lauf', reich: 'land', r: 9, v: 1.1, run: 5.6, b: .34, scheu: 1, frisst: 1, f: 4, u: { uAmp: .52, uBob: .02 } },
  'proc/eichhoernchen': { art: 'lauf', reich: 'land', r: 7, v: 1.5, run: 5.2, b: .1, hop: .42, scheu: 2, frisst: 1, f: 5, u: { uAmp: .8, uHop: .07, uNick: .2 } }, 'proc/igel': { art: 'lauf', reich: 'land', r: 4, v: .4, run: 1.1, b: .08, scheu: 1, frisst: 1, f: 3, u: { uAmp: .6, uWat: .05 } },
  'proc/ente': { art: 'lauf', reich: 'land', r: 6, v: .7, run: 2.6, b: .13, nass: .14, scheu: 1, frisst: 1, f: 4, u: { uAmp: .55, uWat: .12 } }, 'proc/krabbe': { art: 'lauf', reich: 'land', r: 4, v: .7, run: 2.4, b: .14, nass: .25, scheu: 1, dreh: Math.PI / 2, f: 3, u: { uAmp: .5, uSeit: 1, uBob: .01 } },
  'proc/schlange': { art: 'schlange', reich: 'land', r: 5, v: .7, run: 2.2, b: .1, scheu: 1, f: 2, u: { uL: 1.6, uAmp: .1, uK: 9 } }, 'proc/biene': { art: 'lauf', reich: 'luft', r: 3, v: 1.6, run: 3.4, h: 1.4, sitzt: 1, b: .08, f: 34, welle: .3, u: { uFlatt: .02 } }
};
/* Bewegungsart eines Modells: aus der Tabelle, sonst aus dem Katalog (Tiere mit Skelett: { reich, v, run, r, scheu }), sonst null */
export const tierVon = id => TIER[id] || (Cat.by[id] && Cat.by[id].tier) || null;
const VORGABE = { uL: 1, uAmp: 1, uK: 4, uHoch: 0, uGl: 0, uWeg: 0, uF: 8, uWut: 0, uFalt: 0, uP0: 0, uS: 0, uGang: 0, uGal: 0, uFress: 0, uBlick: 0, uFlug: 0, uBob: 0, uNick: 0, uWat: 0, uHop: 0, uSeit: 0, uFlatt: 0, uQuer: 0 };

const KOPF = 'uniform float uP, uP0, uL, uAmp, uK, uHoch, uGl, uWeg, uF, uWut, uFalt, uS, uGang, uGal, uFress, uBlick, uFlug, uBob, uNick, uWat, uHop, uSeit, uFlatt, uQuer; attribute vec4 aT, aU;\nvec2 tdreh(vec2 v, float w) { float c = cos(w), s = sin(w); return vec2(v.x * c + v.y * s, v.y * c - v.x * s); }\nvec3 tier(vec3 p) {\n';
const SCHWARM = `
  vec3 c = aT.xyz, l = p - c; float ph = aT.w, om = aU.z, t = uP + uP0;
  /* Zug: jeder treibt auf eigener Bahn ein wenig umher; Wirbel: jeder zieht seinen Kreis (Blick folgt von selbst) */
  if (om == 0.) { vec3 w = vec3(sin(t * .9 + ph) - sin(uP0 * .9 + ph), .7 * (sin(t * .7 + ph * 1.7) - sin(uP0 * .7 + ph * 1.7)), 1.2 * (sin(t * .5 + ph * 2.3) - sin(uP0 * .5 + ph * 2.3))) * uWeg * 1.5; float g = .22 * (cos(t * .9 + ph) - cos(uP0 * .9 + ph)); l.xz = tdreh(l.xz, g); c += w; }
  else { float w = om * uP; vec2 r0 = normalize(c.xz); float k = 1. + .14 * (sin(uP * .5 + ph) - sin(ph)); c.y += .16 * (sin(uP * .8 + ph) - sin(ph)); c.xz = tdreh(c.xz * k, w); l.xz = tdreh(l.xz, w); }
`;
const FORM = {
  /* Tiere mit Beinen. aT = (Teil, Phase, Drehpunkt y, z), aU = (Gewicht 0…1, …). Teil 1 Bein: aU = (0 Hüfte … 1 Fuß, Beinlänge, Phase im Galopp, Drehpunkt x); 2 Schwanz: aU.y = Ausschlag in m, aU.z Phase;
     3 Kopf: aU.y = Winkel beim Fressen; 4 Flügel: aT = (4, Drehpunkt x mit Vorzeichen, y, z), aU = (Abstand, Ausschlag, Grundwinkel im Flug, Streckung). uS = Phase der Beine (aus dem Weg), uP = Zeit */
  lauf: `float t = uP + uP0, typ = aT.x, g = uGang, wb = uBob * (1. - cos(2. * uS)) * g * (1. + uGal);
    if (typ > .5 && typ < 1.5) { float w = aU.x, a = uS + mix(aT.y, aU.z, uGal), s = g * uAmp * (1. + .25 * uGal) * sin(a), kn = -g * .95 * max(0., cos(a)) * smoothstep(.42, .62, w) * uAmp * 1.5; vec2 q = vec2(p.y - aT.z, uSeit > .5 ? (p.x - aU.w) : p.z - aT.w), k = vec2(-.5 * aU.y, 0.);
      if (uSeit > .5) kn *= .35; q = tdreh(q - k, kn) + k; q = tdreh(q, s * smoothstep(-.1, .3, w)); if (uSeit > .5) { p.y = aT.z + q.x; p.x = aU.w + q.y; } else { p.y = aT.z + q.x; p.z = aT.w + q.y; } p.y += wb * (1. - smoothstep(0., .6, w)); }
    else { p.y += wb;
      if (typ > 1.5 && typ < 2.5) { float w = aU.x; p.x += w * w * aU.y * sin(t - w * 1.8 + aU.z) * (1. + .5 * g); p.y += w * aU.y * .3 * sin(uS * 2. - w) * g; }
      else if (typ > 2.5 && typ < 3.5) { float w = aU.x, a = w * (uFress * (aU.y + .07 * sin(t * 2.2)) + g * (.05 + uNick) * sin(uS * 2. - .6) + .035 * sin(t * .37) * (1. - g)), b = w * (uBlick + .16 * sin(t * .23) * smoothstep(.2, .9, sin(t * .11 + uP0)) * (1. - g)); vec2 q = tdreh(vec2(p.y - aT.z, p.z - aT.w), -a); float x = p.x; p.y = aT.z + q.x; p.x = x * cos(b) + q.y * sin(b); p.z = aT.w + q.y * cos(b) - x * sin(b); }
      else if (typ > 4.5) { /* Falter: Flügel klappen um die Hochachse, in Ruhe langsam auf und zu */ float sd = sign(aT.y), a = uFlug * (aU.z + aU.y * sin(t)) + (1. - uFlug) * .35 * (.5 - .5 * cos(t * .12)), x = p.x - aT.y; p.x = aT.y + x * cos(a); p.z -= abs(x) * sin(a); }
      else if (typ > 3.5) { float sd = sign(aT.y), fl = sin(t), a = uFlug * (aU.z + aU.y * fl) + g * (1. - uFlug) * .16 * abs(sin(uS)); vec2 q = vec2((p.x - aT.y) * sd, p.y - aT.z) * (1. + uFlug * aU.w); q = vec2(q.x * cos(a) - q.y * sin(a), q.y * cos(a) + q.x * sin(a)); p.x = aT.y + q.x * sd; p.y = aT.z + q.y; }
      if (uGal > 0. || uHop > 0.) { float a = g * (uHop > 0. ? .16 : .07 * uGal) * cos(uS); p.y -= p.z * a; } }
    if (uWat > 0.) { float a = g * uWat * sin(uS), c = cos(a), s = sin(a); if (typ < .5 || typ > 1.5) p.xy = vec2(p.x * c - p.y * s, p.y * c + p.x * s); }
    p.y += g * uHop * (1. + uGal) * max(0., sin(uS)) - uFlug * uFlatt * sin(t); return p;`,
  /* Schlange: die Welle läuft so schnell nach hinten, wie das Tier vorwärtskommt */
  schlange: `float u = clamp(.5 - p.z / uL, 0., 1.), A = uL * uAmp * smoothstep(0., .25, u) * (1. - .3 * u); p.x += A * (sin(uS - u * uK) - sin(-u * uK)); if (u < .22) { float k = 1. - u / .22; p.x += .02 * k * sin((uP + uP0) * .5); } return p;`,
  koerper: `float u = clamp(.5 - (uQuer != 0. ? p.x * uQuer : p.z) / uL, 0., 1.), w = uL * uAmp * (.12 + .9 * u * u) * sin(uP + uP0 - u * uK) - uL * uAmp * .1 * sin(uP + uP0); if (uHoch > .5) p.y += w; else if (uQuer != 0.) p.z += w; else p.x += w; return p;`,
  rochen: `float r = abs(p.x) / uL, a = uP + uP0 - r * 1.9 + p.z * .7; p.y += uL * uAmp * pow(r, 1.6) * sin(a) - uL * uAmp * .16 * sin(uP + uP0); p.x *= 1. - .07 * r * (.5 + .5 * sin(a)); if (p.z < -.6) p.x += (p.z + .6) * .22 * sin(uP * .7 + p.z * 2.); return p;`,
  qualle: `float t = uP + uP0; if (aT.x > .5) { float w = aU.x; p.x += w * w * .1 * sin(t * .8 + aT.y - w * 3.) * 1.4; p.z += w * w * .12 * cos(t * .7 + aT.y * 2. - w * 3.); p.y += .07 * sin(t); return p; }
    float h = clamp((p.y / uL - .55) / .45, 0., 1.), q = 1. + uAmp * sin(t - 1. + h * 1.6) * (1. - h * .7); p.xz *= q; p.y += .07 * sin(t) - (q - 1.) * .3 * h; return p;`,
  /* Krake: jeder Arm folgt einer Mittellinie (aV, Richtung aW). Vier Haltungen werden gemischt: Ruhe (schlängelt), Schwimmen (Arme strömen hinterher, Rückstoß im Takt uS), Ausholen und Schlag (uArm, uZiel je Arm).
     Zuletzt kippt das ganze Tier mit dem Mantel voran in die Schwimmrichtung uRicht. */
  krake: `float s = aT.x, t = uP + uP0, atem = sin(t * .8), g = uGang, zu = kzug(uS);
    if (s > 0.) { float L = aU.x, w = s * (.25 + .75 * s), v = (1. + .6 * uWut * uWut) * (1. - .55 * g); vec3 d = vec3(aT.z, 0., aT.w), q = vec3(-aT.w, 0., aT.z), B = vec3(aU.z, aW.w, aU.w), c = aV.xyz, T = normalize(aW.xyz), o = p - c, n = c, N = T, sq = q;
      n += q * sin(t * 1.1 + aT.y - s * 5.) * .15 * v * w * L * uAmp + d * cos(t * .7 + aT.y * 1.3 - s * 2.5) * .07 * w * L * uAmp; n.y += sin(t * .85 + aT.y * 1.7 - s * 4.) * .09 * w * L * uAmp;
      /* Schwimmen: die Welle läuft vom Ansatz zur Spitze */
      if (g > .001) { float k = kzug(uS - s * 1.3), a = mix(.78, .12, k), wl = sin(t * 1.6 + aT.y - s * 5.) * .06 * w * L; vec3 C = B + d * L * (sin(a) * s + .16 * s * (1. - s)) - vec3(0., 1., 0.) * L * cos(a) * s * .94 + q * wl, M = d * (sin(a) + .16 * (1. - 2. * s)) - vec3(0., 1., 0.) * cos(a); float m = g * smoothstep(0., .12, s); n = mix(n, C, m); N = normalize(mix(N, M, m) + 1e-4); }
      /* Schlag: hebt sich, biegt sich zurück und peitscht nach vorn; die Spitze kommt immer etwas später */
      int nr = int(aV.w + .5); float A = nr < 8 ? uArm[nr] : 0.;
      if (A > 0.) { vec3 Z = uZiel[nr], h = vec3(Z.x - B.x, 0., Z.z - B.z); float D = length(h); h = D > .01 ? h / D : d; vec3 Y = vec3(0., 1., 0.), S = vec3(-h.z, 0., h.x); float ein = smoothstep(0., .8, A - .2 * s), hau = smoothstep(1., 1.72, A - .28 * s), aus = smoothstep(2.4, 3.2, A - .2 * s);
        vec3 P1 = B + h * L * .16 + Y * L * .5, P2 = B - h * L * .3 + Y * L * .86, R = kbez(B, P1, P2, s) + S * sin(t * 5. - s * 6. + aT.y) * .035 * L * s, RT = kbet(B, P1, P2, s); /* Spitze rollt sich beim Ausholen ein */ float r = max(0., s - .72) / .28; R += (-h * .1 - Y * .16) * L * r * r; RT -= Y * r * L * .8;
        vec3 Q1 = B + h * D * .55 + Y * (L * .3 + max(0., Z.y - B.y)), H = kbez(B, Q1, Z, s), HT = kbet(B, Q1, Z, s);
        vec3 E = mix(R, H, hau), ET = normalize(mix(normalize(RT), normalize(HT), hau) + 1e-4); float m = ein * (1. - aus) * smoothstep(0., .1, s); n = mix(n, E, m); N = normalize(mix(N, ET, m) + 1e-4); sq = mix(q, S, m); }
      p = n + kdreh(o, T, q, N, sq); }
    else { float h = p.y / (6.7 * uL); p.xz *= 1. + .02 * atem * h - g * h * .15 * zu; p.y *= 1. + g * .1 * zu; p.x += .05 * h * h * sin(t * .5) * uL; p.y += .04 * atem * h * uL; p.z += h * h * uWut * -.35 * uL; }
    /* treiben: leicht auf und ab und hin und her */
    p.y += (.5 + .5 * sin(t * .6)) * .16 * uL; { float a = .035 * sin(t * .45); p.xy = tdreh(p.xy, a); }
    if (uKipp > .001) { float h0 = 2.4 * uL, c = cos(uKipp), n = sin(uKipp), y = p.y - h0, l = dot(p.xz, uRicht); p.xz += uRicht * (l * c + y * n - l); p.y = h0 + y * c - l * n; }
    return p;`,
  vogel: `float t = uP + uP0, gl = uGl * smoothstep(.05, .5, sin(uP * uK * .02 + uP0 * 1.7)), A = uAmp * (1. - gl) * (1. - uFalt), wo = sin(t);
    if (aT.x > 2.5) { /* Beine: im Flug nach hinten angelegt */ vec2 b = vec2(p.y - aT.w, p.z - aU.y); float w = 1.25 * (1. - uFalt), c = cos(w), s = sin(w); p.y = aT.w + b.x * c - b.y * s * .3; p.z = aU.y + b.x * s + b.y * c; }
    else if (aT.x != 0.) { float r = aT.y, m = aU.x, hh = p.y - aT.w, a1 = wo * A + .1 * gl + .06, a2 = a1 + sin(t - 1.15) * A * .85 - .1 * gl, r1 = min(r, m), r2 = r - r1, ein = min(abs(p.x) - aT.z, 0.);
      vec2 q = vec2(aT.z + ein, aT.w) + r1 * vec2(cos(a1), sin(a1)) + r2 * vec2(cos(a2), sin(a2)); float an = r > m ? a2 : a1; q += hh * vec2(-sin(an), cos(an));
      vec3 f = vec3(aT.x * q.x, q.y, p.z - r2 * .25 * max(0., -wo) * A);
      /* angelegt: Flügel liegt an der Seite, Spitze zeigt zum Schwanz */
      vec3 z = vec3(aT.x * (aT.z * 1.42 + ein + hh * .8 - r * .1), aT.w + (p.z - aU.y) * .62 - r * .12, aU.y + (p.z - aU.y) * .25 - min(r, m * 1.5) * .62 - max(0., r - m * 1.5) * .12); p = mix(f, z, uFalt); }
    p.y -= wo * A * uL * .1; return p;`,
  schwarm: SCHWARM + `float s = aU.x, z = aU.w * (.1 + s * s) * sin(uP * 9. + ph * 3. - s * 3.4) - aU.w * .1 * sin(ph * 3. - s * 3.4) * 0.; vec2 q = om == 0. ? vec2(1., 0.) : normalize(c.xz + vec2(1e-4, 0.)); l.xz += q * z; return c + l;`,
  vogelschwarm: SCHWARM + `float r = aU.x, gl = smoothstep(.35, .8, sin(uP * .45 + ph * .8)), A = aU.w * (1. - gl * .85), a = sin(uP * uF + ph * 1.9) * A + .12 * gl; l.y += r * sin(a) * step(.03, r) - .05 * sin(uP * uF + ph * 1.9) * A * step(r, .03); return c + l;`
};
const ZUSATZ = { krake: `attribute vec4 aV, aW; uniform float uArm[8], uKipp; uniform vec3 uZiel[8]; uniform vec2 uRicht;
float kzug(float f) { float k = fract(f / 6.2831853); return smoothstep(0., .2, k) * (1. - smoothstep(.4, 1., k)); }
/* Querschnitt o von Richtung a (Seite q) nach Richtung b (Seite r) mitnehmen, ohne Verdrehen */
vec3 kdreh(vec3 o, vec3 a, vec3 q, vec3 b, vec3 r) { q = normalize(q - a * dot(a, q)); r = normalize(r - b * dot(b, r) + 1e-4); return b * dot(o, a) + r * dot(o, q) + cross(b, r) * dot(o, cross(a, q)); }
vec3 kbez(vec3 a, vec3 b, vec3 c, float s) { return mix(mix(a, b, s), mix(b, c, s), s); }
vec3 kbet(vec3 a, vec3 b, vec3 c, float s) { return mix(b - a, c - b, s) + 1e-4; }
` };
const verdrahte = (m, art, U) => {
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = (ZUSATZ[art] || '') + KOPF + FORM[art] + '\n}\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = tier(position);'); };
  m.customProgramCacheKey = () => 'tier-' + art + '-3'; return m;
};
/* Kopien (Färben, Treffer) behalten die Bewegung und die Zeit: clone() verdrahtet neu */
function lebend(src, art, U) { const roh = src, m = verdrahte(roh.clone(), art, U); m.flatShading = true; m.userData = { ...roh.userData, tier: art }; m.clone = () => { const n = lebend(roh, art, U); n.color.copy(m.color); n.transparent = m.transparent; n.opacity = m.opacity; return n; }; return m; }
let tiefe = null; const schatten = (art, U) => verdrahte((tiefe ??= new THREE.MeshDepthMaterial()).clone(), art, U);
/** Gibt einem Tier-Knoten bewegte Materialien. Liefert die Regler { uP, uWut, uFalt, … } */
export function tierify(node, id, saat = 0) {
  const d = TIER[id], U = {}; for (const k in VORGABE) U[k] = { value: (d.u[k] ?? VORGABE[k]) }; if (d.art === 'krake') Object.assign(U, { uArm: { value: new Float32Array(8) }, uZiel: { value: Array.from({ length: 8 }, () => new V3()) }, uRicht: { value: new THREE.Vector2(0, 1) }, uKipp: { value: 0 } }); U.uP = { value: 0 }; U.uP0.value = saat * 6.2832; const z = schatten(d.art, U);
  node.traverse(x => { if (!x.isMesh || x.isSkinnedMesh) return; const wie = x.userData.m0; x.material = lebend(x.material, d.art, U); if (wie) { x.userData.m0 = lebend(wie, d.art, U); } x.customDepthMaterial = z; const g = x.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); if (!g.userData.weit) { g.userData.weit = 1; g.boundingSphere.radius *= 1.3; }
    /* Schwarm antippen: der ganze Kasten zählt, denn die Fische schwimmen woanders als in der Ruhelage. Senkrecht nach unten (Boden suchen) zählt er nicht. */
    if (/schwarm/.test(d.art)) x.raycast = kasten; });
  return U;
}
const I4 = new THREE.Matrix4(), RY = new THREE.Ray(), PT = new V3(), MI = new V3();
function kasten(rc, L) { if (rc.ray.direction.y < -.999) return; const g = this.geometry; if (!g.boundingBox) g.computeBoundingBox(); RY.copy(rc.ray).applyMatrix4(I4.copy(this.matrixWorld).invert()); if (!RY.intersectBox(g.boundingBox, PT)) return; const n = PT.clone().sub(g.boundingBox.getCenter(MI)).divide(g.boundingBox.getSize(MI)), a = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)], i = a.indexOf(Math.max(...a)), no = new V3().setComponent(i, Math.sign(n.getComponent(i))), p = PT.clone().applyMatrix4(this.matrixWorld), dist = rc.ray.origin.distanceTo(p); if (dist < rc.near || dist > rc.far) return; L.push({ distance: dist, point: p, object: this, face: { a: 0, b: 0, c: 0, normal: no, materialIndex: 0 }, faceIndex: 0 }); }

/* Fester Kern statt aller Arme: gegen die Kraken-Arme stößt man nicht (sie bewegen sich ja), nur gegen Leib und Armansatz */
export function kernGeo(e, C) {
  if ((tierVon(e.o.m) || {}).art !== 'krake') return null; const z = e.size, k = 'kern|' + [e.o.m, e.bs.x * z, e.bs.y * z, e.bs.z * z].join(); if (C.has(k)) return C.get(k); const v = [], i = [];
  e.tpl.root.traverse(m => { if (!m.isMesh) return; const p = m.geometry.attributes.position, t = m.geometry.attributes.aT; for (let a = 0; a < p.count; a += 3) { if (t && Math.max(t.getX(a), t.getX(a + 1), t.getX(a + 2)) > .3) continue; for (let b = a; b < a + 3; b++) { i.push(v.length / 3); v.push(p.getX(b) * e.bs.x * z, p.getY(b) * e.bs.y * z, p.getZ(b) * e.bs.z * z); } } });
  const r = { v: new Float32Array(v), i: new Uint32Array(i) }; C.set(k, r); return r;
}

/* ---- Bahn: sanfte Kreise um einen Platz ---- */
const zufall = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233 + 1.7) * 43758.5453; return v - Math.floor(v); };
export class Bahn {
  /* d: Eintrag aus TIER (oder { reich }), p: Platz, g: { hoch: Höhe des Tiers, r, v, h } */
  constructor(W, d, p, g = {}) {
    this.W = W; this.d = d; this.p = p.clone(); this.hoch = g.hoch || 1; this.v = g.v || d.v || 2; this.wasser = d.reich === 'wasser'; const s = this.s = zufall(p.x, p.z); this.sinn = s < .5 ? 1 : -1; this.phi = s * 6.28; this.k = 0; this.yaw = null; this.rx = this.rz = 0; this.t = s * 9; this.pos = p.clone(); this.zu = true; this.tauch = g.h || 0;
    const wy = W.env.water, bg = heightAt(W, p.x, p.z), a = W.area; this.wy = wy == null ? 1e9 : wy; let R = g.r || d.r || 6;
    if (this.wasser) { this.unter = wy == null ? 1e9 : wy - (d.t ?? this.hoch + .3) * (g.z || 1) - this.tauch; const frei = r => { if (wy == null) return true; for (let i = 0; i < 20; i++) { const [x, z] = this.ort(i / 20 * 6.2832, r); if (x < a.x0 || z < a.z0 || x > a.x0 + a.w || z > a.z0 + a.d || heightAt(W, x, z) > this.unter - .1) return false; } return true; };
      const platz = () => { let f = 1; for (; f > .1 && !frei(R * f); f -= .15); return f > .1 ? f : 0; }; let f = platz();
      if (g.suche && f < .8 && wy != null) { /* nah am Ufer oder Weltrand: die Runde ins freie Wasser verschieben */ const P0 = this.p, best = { f, p: P0 }; for (const w of [.35, .7, 1, 1.4]) { for (let i = 0; i < 12; i++) { const k = i / 12 * 6.2832; this.p = P0.clone(); this.p.x += Math.cos(k) * R * w; this.p.z += Math.sin(k) * R * w; if (this.p.x < a.x0 || this.p.z < a.z0 || this.p.x > a.x0 + a.w || this.p.z > a.z0 + a.d) continue; let weg = true; for (let j = 1; j < 8 && weg; j++) weg = heightAt(W, P0.x + (this.p.x - P0.x) * j / 8, P0.z + (this.p.z - P0.z) * j / 8) < wy - this.hoch * .8; if (!weg) continue; const n = platz(); if (n > best.f + .1) { best.f = n; best.p = this.p; } } if (best.f > .7) break; } this.p = best.p; f = best.f; }
      R = f > .1 ? R * f : 0; /* zu flach: bleibt am Platz */
      /* auf den Grund gesetzt: ins freie Wasser heben; sonst die gewählte Tiefe behalten */
      const auf = p.y < bg + .5; this.y = wy == null ? p.y : bg > this.unter ? Math.min(p.y, Math.max(this.unter, bg)) : d.art === 'koerper' && auf || this.tauch ? this.unter : auf ? bg + Math.max(.3, (this.unter - bg) * .55) : clamp(p.y, bg + .2, this.unter); if (bg > this.wy) { R = 0; this.y = p.y; } }
    else { const niedrig = p.y < bg + 2; this.y = g.h ? bg + g.h : niedrig ? Math.max(bg, wy ?? -1e9) + (d.h || 6) * (.85 + .3 * s) : p.y; }
    this.R = R;
  }
  ort(phi, R) { const r = R * (1 + .2 * Math.sin(phi * 2 + this.s * 6) + .07 * Math.sin(phi * 3 + this.s * 17)); return [this.p.x + Math.cos(phi) * r, this.p.z + Math.sin(phi) * r]; }
  hoehe(x, z) { const g = heightAt(this.W, x, z), w = Math.sin(this.t * .55) * (this.d.welle ?? (this.wasser ? .12 : .5)); return this.wasser ? (this.unter < g ? this.y + w * .3 : clamp(this.y + w, g + .15, Math.max(g + .15, this.d.welle ? this.unter + .15 : this.unter + .02))) : Math.max(this.y + w, g + 1.5, this.wy > 1e8 ? -1e9 : this.wy + 1.5); }
  /* ein Schritt; an: soll es ziehen (sonst zurück an den Platz). Ergebnis in pos, yaw, rx, rz, k (0 = am Platz) */
  step(dt, yaw0, an = true, vf = 1) {
    this.t += dt; const an1 = an ? 1 : 0; this.yaw ??= yaw0; const zeit = this.wasser ? 1.8 : 3.2; this.k = clamp(this.k + (an1 ? dt : -dt) / zeit, 0, 1); const q = weich(this.k), x0 = this.pos.x, y0 = this.pos.y, z0 = this.pos.z;
    if (this.R > .05) this.phi += this.sinn * this.v * vf * dt / this.R; const [x, z] = this.R > .05 ? this.ort(this.phi, this.R) : [this.p.x, this.p.z], y = this.hoehe(x, z), P = this.p;
    this.pos.set(P.x + (x - P.x) * q, P.y + (y - P.y) * (this.wasser ? q : weich(this.k * 1.25)), P.z + (z - P.z) * q); if (dt <= 0) return this; const dx = this.pos.x - x0, dz = this.pos.z - z0, dy = this.pos.y - y0, h = Math.hypot(dx, dz); let rate = 0, pit = 0;
    if (h > dt * .06) { const a = dreh(this.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 5); this.yaw += a; rate = a / dt; pit = clamp(Math.atan2(dy, h), -.6, .6); } else if (this.R <= .05 && this.k > .5) this.yaw = yaw0 + Math.sin(this.t * .4) * .35;
    const f = Math.min(1, dt * 3), art = this.d.art, ganz = /schwarm|qualle/.test(art); this.rx += ((ganz ? 0 : -pit * .8) - this.rx) * f; this.rz += ((ganz ? 0 : clamp(-rate * (this.wasser ? .3 : .75), -.65, .65)) - this.rz) * f; return this;
  }
}

/* besiegt: kippt um und versinkt (Aufruf aus runtime.js, unabhängig vom Schalter) */
export const versinke = (e, dt) => { e.pos.y -= dt * e.half.y * e.size * .75; e.rz += dt * ((tierVon(e.o.m) || {}).art === 'krake' ? .12 : 1.3); e.moved = true; };

/* ---- Verwaltung für leben.js: Takt, Flügel, Beine und Clips folgen dem Weg, den e.pos wirklich zurücklegt ---- */
const nah = (e, W) => e.pos.y - heightAt(W, e.pos.x, e.pos.z) < .5;
/* Bewegt ein Programm sein Objekt? Punkte, Texte oder Töne halten eine Krake nicht vom Schwimmen ab, ein Weg oder Angriff schon */
const bewegtSich = bl => /"type":"(b_|p_|m_(?!solid|boost|send|bob))/.test(JSON.stringify(bl || {}));
export class Tiere {
  constructor(leb) { this.leb = leb; this.map = new Map(); }
  get size() { return this.map.size; }
  add(key, node, it, o, ent) {
    const d = tierVon(it.id), s = zufall(o.p[0] + 3, o.p[2] - 5), clip = !TIER[it.id], U = clip ? null : tierify(node, it.id, s), q = { node, o, e: ent, d, U, s, last: null, ruhe: 0, v: 0, teil: !!key.teil, clip }; this.map.set(key, q);
    /* beim Bauen (und in Gruppen) atmet ein Tier mit Skelett am Platz */
    if (clip && (!ent || key.teil)) load(it.id).then(t => { const c = this.map.get(key) === q && (t.clips.find(c => c.name === 'idle') || t.clips.find(c => /idle/i.test(c.name))); if (c) { q.mix = new THREE.AnimationMixer(node); q.mix.clipAction(c).play(); q.mix.update(s * 2); } });
    if (ent && !key.teil) { if (clip) ent.klip = true; else if (d.art === 'lauf' || d.art === 'schlange') ent.beine = true;
      ent.kiTier = !!d.reich && (!ent.scripted || d.art === 'krake' && !bewegtSich(o.bl)) && !o.tpl; /* wer von selbst umherzieht, bekommt einen beweglichen Körper; Schwimmer und Flieger sind ohne Einstellung keine Wand */
      if (ent.solid === 'auto' && (/schwarm|qualle/.test(d.art) || (/wasser|luft/.test(d.reich) && d.art !== 'krake' && !ent.scripted))) { ent.solid = 'durch'; ent.tierD = true; /* nur für andere durchlässig; selbst weicht es weiter aus */ } }
  }
  drop(key) { const q = this.map.get(key); if (!q) return; this.map.delete(key); if (q.mix) q.mix.stopAllAction(); q.node.traverse(x => { if (x.isMesh && x.customDepthMaterial) { x.customDepthMaterial.dispose(); for (const m of [].concat(x.material)) m.dispose(); } }); }
  von(e) { return this.map.get(e); }
  tick(dt, an) {
    /* die Warnung vor dem Schlag ist immer zu sehen, auch wenn der Schalter aus ist */
    for (const { e, U } of this.map.values()) if (e && U) U.uWut.value += ((e.wut || 0) - U.uWut.value) * Math.min(1, dt * (e.wut < 0 ? 16 : 5));
    for (const { e, U, node } of this.map.values()) if (e && U && U.uArm && (e.arme || U.uArm.value.an)) { const F = U.uArm.value; F.an = false; if (e.arme && !e.dead) { node.updateMatrixWorld(); I4.copy(node.matrixWorld).invert(); e.arme.forEach((a, i) => { if (i > 7) return; F[i] = e.dying ? 0 : a.A; if (F[i] > 0) { F.an = true; U.uZiel.value[i].copy(a.ziel).applyMatrix4(I4); } }); } else F.fill(0); }
    const W = this.leb.W, R = this.R; let weg = dt; if (R) { weg = R.time - (this.zeit ?? R.time - dt); this.zeit = R.time; } /* im schnellen Vorlauf vergeht mehr Spielzeit als dt */
    for (const q of this.map.values()) {
      const e = q.e, U = q.U, d = q.d; if (e && e.dead) continue; let v = 0, dy = 0;
      if (e) { const l = q.last ??= e.pos.clone(), h = Math.hypot(e.pos.x - l.x, e.pos.z - l.z); dy = e.pos.y - l.y; q.weg = h; if (weg > 1e-5) { v = Math.min(30, h / weg); const f = Math.min(1, weg * 9); q.v += (v - q.v) * f; q.vy = (q.vy || 0) + (dy / weg - (q.vy || 0)) * f; } if (h > 5) q.weg = 0; l.copy(e.pos); q.ruhe = q.v > .15 || Math.abs(q.vy || 0) > .3 ? 0 : q.ruhe + dt; }
      if (!an) { if (q.clip && e && !q.teil && !e.dying) this.clip(q, e, q.v, W); continue; }
      if (q.clip) { if (q.mix) q.mix.update(dt); else if (e && !e.dying) this.clip(q, e, q.v, W); continue; }
      let tempo = 1, falt = 0; const lauf = d.art === 'lauf' || d.art === 'schlange', G = e ? e.size * e.bs.y : 1;
      if (e && e.dying) tempo = .3;
      else if (e && !q.teil && !lauf) {
        /* Vögel legen am Boden die Flügel an, Fische schlagen schneller, wenn sie schneller sind */
        if (d.art === 'vogel') { falt = e.sitzt || (!e.hebt && q.ruhe > .4 && nah(e, W)) ? 1 : 0; tempo = (q.vy || 0) > .8 ? 1.35 : 1; } else if (d.art === 'krake') tempo = 1 + Math.abs(e.wut || 0) * .8 + Math.min(1, q.v * .5); else if (/schwarm|qualle/.test(d.art)) tempo = clamp(.8 + q.v / (d.v || 1) * .25, .8, 1.9); else tempo = clamp(.55 + q.v / (d.v || 2) * .5, .55, 2.2);
      }
      if (lauf) this.beine(q, e, d, dt, G, W);
      if (d.art === 'krake') this.krake(q, e, d, dt);
      U.uFalt.value += (falt - U.uFalt.value) * Math.min(1, dt * 7); if (Math.abs(falt - U.uFalt.value) < .002) U.uFalt.value = falt; U.uP.value += dt * d.f * tempo;
    }
  }
  /* Krake: schwimmt sie, kippt der Mantel in die Richtung, in die sie sich wirklich bewegt, und die Arme strömen hinterher */
  krake(q, e, d, dt) {
    const U = q.U, frei = e && !e.dying && !q.teil && !(e.arme && e.arme.some(a => a.A > 0)), l = q.lage ??= q.node.position.clone(), n = q.node.position, dx = n.x - l.x, dz = n.z - l.z, h = Math.hypot(dx, dz), G = e ? e.size * Math.max(e.bs.x, e.bs.z) : 1; l.copy(n); if (h > 5) return;
    /* über die Schübe hinweg gemittelt, sonst richtet sie sich in jeder Gleitphase auf */
    const f = Math.min(1, dt * 1.6); q.sm = (q.sm || 0) + ((frei ? q.v : 0) - (q.sm || 0)) * f; q.vs = (q.vs || 0) + ((q.vy || 0) - (q.vs || 0)) * f; const gang = clamp(q.sm / (d.v * Math.sqrt(G) * .55) - .25, 0, 1);
    U.uGang.value += (gang - U.uGang.value) * Math.min(1, dt * 3); if (gang === 0 && U.uGang.value < .002) U.uGang.value = 0; const steil = clamp(q.vs / Math.max(.3, q.sm), 0, 1); U.uKipp.value = U.uGang.value * (1.2 - .6 * steil);
    if (h > 1e-4) { const y = q.node.rotation.y, s = Math.sin(y), c = Math.cos(y), x = (dx * c - dz * s) / h, z = (dx * s + dz * c) / h, r = U.uRicht.value, k = U.uGang.value < .05 ? 1 : Math.min(1, dt * 4); r.x += (x - r.x) * k; r.y += (z - r.y) * k; const m = Math.hypot(r.x, r.y); if (m > .05) r.multiplyScalar(1 / m); else r.set(x, z); }
    if (e && e.puls != null) U.uS.value = e.puls; else U.uS.value += dt * (1.5 + 3.5 * clamp(q.v / (d.run || 3), 0, 1)) * U.uGang.value * d.f;
  }
  /* Beine: die Phase wächst mit dem zurückgelegten Weg, darum rutschen die Füße nicht */
  beine(q, e, d, dt, G, W) {
    const U = q.U, v = q.v / G, k = Math.min(1, dt * 8), zu = (u, z, f = k) => { u.value += (z - u.value) * f; if (Math.abs(z - u.value) < .003) u.value = z; }; let flug = 0;
    if (d.reich === 'luft') flug = e && !q.teil ? (e.sitzt || (!e.hebt && e.tierArt !== 'flug' && nah(e, W)) ? 0 : 1) : q.teil ? 0 : q.o.p[1] - heightAt(W, q.o.p[0], q.o.p[2]) > .5 ? 1 : 0; else if (e && e.tierArt === 'flug') flug = 1;
    const los = e && !e.dying && !q.teil && !flug && v > .05, gang = los ? clamp(.42 + .58 * v / (d.v || 1), 0, 1) : 0, run = d.run || (d.v || 1) * 3; zu(U.uFlug, flug, Math.min(1, dt * 10)); zu(U.uGang, gang); zu(U.uGal, los ? weich((v - d.v * 1.35) / Math.max(.2, run * .8 - d.v * 1.35)) : 0);
    zu(U.uFress, e && e.frisst ? 1 : 0, Math.min(1, dt * 2.6)); zu(U.uBlick, clamp(e && e.blick || 0, -.9, .9), Math.min(1, dt * 4));
    if (los && q.weg) { const a = Math.max(.3, U.uGang.value) * d.u.uAmp * (1 + .25 * U.uGal.value), L = d.art === 'schlange' ? d.u.uL * 6.2832 / d.u.uK : d.hop ? d.hop * (1 + 1.6 * U.uGal.value) : 4 * d.b * Math.sin(Math.min(1.4, a)) * (1 + .5 * U.uGal.value); U.uS.value += q.weg / G / Math.max(.03, L) * 6.2832; }
    else if (!gang && U.uGang.value < .003 && U.uS.value) U.uS.value = d.art === 'schlange' ? U.uS.value : 0;
  }
  /* Tiere mit Skelett: Clip nach dem Tempo, Abspielgeschwindigkeit passend zum Weg */
  clip(q, e, v, W) {
    const R = this.R; if (!R || !e.mix || e.atkT > 0) return; const d = q.d, G = e.size * e.bs.y, dv = d.v || 1.4, run = d.run || dv * 3, w = W.env.water, u = v / G; let n, ts = 1;
    const nass = e.tierArt === 'schwimm' || d.reich === 'wasser' || (!e.tierArt && w != null && d.reich === 'land' && e.pos.y + e.half.y * .6 < w), flug = e.tierArt === 'flug' || (d.reich === 'luft' && !e.sitzt && (e.hebt || !nah(e, W)));
    if (e.tierL && !e.ground && !e.schw && e.vel.y > -4) n = 'jump'; else if (nass) { n = 'swim'; ts = clamp(.5 + u / dv * .5, .5, 2.2); } else if (flug) { n = 'fly'; ts = (q.vy || 0) > .6 ? 1.35 : clamp(.75 + u / dv * .25, .75, 1.5); } else if (u < .07) n = e.frisst ? 'eat' : 'idle';
    else if (q.renn ? u > (dv * .7 + run * .3) : u > (dv + run) / 2) { n = 'run'; ts = clamp(u / run, .45, 1.8); } else { n = 'walk'; ts = clamp(u / dv, .35, 2.4); } q.renn = n === 'run';
    /* ohne eigenen Laufclip (Küken): trippelt mit kleinen Hüpfern und Wackeln, der Takt folgt dem Weg */
    q.geht ??= e.tpl.clips.some(c => /walk|run/.test(c.name)); if (d.reich === 'land' && !q.geht && !nass) { if (u > .07) { const h = e.half.y * 2 * e.size; q.tripp = (q.tripp || 0) + (q.weg || 0) / h * 7; e.node.position.y = e.pos.y + Math.abs(Math.sin(q.tripp)) * h * .09; e.node.rotation.z = e.rz + Math.sin(q.tripp) * .1; } else if (q.tripp) { q.tripp = 0; R.sync(e, true); } }
    let a = R.anim(e, n, false, true); if (!a && !(e.lock > R.time)) { a = R.anim(e, n === 'eat' ? 'idle' : u < .07 && !flug ? 'idle' : 'walk', false, true); } if (a) a.timeScale += (ts - a.timeScale) * .2;
  }
}
