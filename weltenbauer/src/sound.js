/* Klänge: kurze Aufnahmen, sonst selbst erzeugt; Musik kommt aus einem kleinen Tonfolgen-Spieler */
import { BASE, embedded } from './models.js';
import { Settings, Store } from './store.js';
import { LIEDER, spieler } from './musik.js';
const FILES = { coin: 'coin', jump: 'jump', break: 'break', shoot: 'blaster', hit: 'enemy_hurt', boom: 'boom', cheer: 'cheer', door: 'door', power: 'power', splash: 'splash', warp: 'warp', boost: 'boost', abzeichen: 'abzeichen', plopp: 'plopp' };
let ac = null, out, mus, buf = {}, song = null, timer = 0, eng = null; export const Snd = { on: Settings.get('ton', true), musOn: Settings.get('musik', true) };
export function wake() { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.gain.value = .8; const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination); mus = ac.createGain(); mus.gain.value = .5; mus.connect(out); for (const k in FILES) { const p = 'assets/klang/' + FILES[k] + '.mp3'; if (embedded && !embedded[p]) continue; fetch(embedded && embedded[p] || BASE + p).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new Promise((y, n) => ac.decodeAudioData(b, y, n))).then(b => { buf[k] = b; }).catch(() => { }); } } if (ac.state === 'suspended') ac.resume(); }
const tone = (f, t, d, v = .2, type = 'triangle', to = null, dest = out) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(dest); o.start(t); o.stop(t + d + .02); };
let noiseB; const noise = (t, d, v = .2, f = 1200, dest = out) => { if (!noiseB) { noiseB = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = noiseB.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(), g = ac.createGain(), q = ac.createBiquadFilter(); s.buffer = noiseB; q.type = 'lowpass'; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(q); q.connect(g); g.connect(dest); s.start(t); s.stop(t + d); };
/* Eigene Aufnahmen: liegen als WAV nur auf diesem Gerät */
export const ctx = () => { wake(); return ac; };
export async function loadOwn(id, force) { if (buf[id] && !force) return true; const m = await Store.getModel(id).catch(() => null); if (!m || !m.wav || !ctx()) { if (force) delete buf[id]; return false; } try { buf[id] = await new Promise((y, n) => ac.decodeAudioData(m.wav.slice(0), y, n)); return true; } catch (e) { return false; } }
export const dropOwnSound = id => { delete buf[id]; };
const last = {};
export function play(k, vol = 1) {
  if (!ac || !Snd.on) return; const t = ac.currentTime; if (last[k] && t - last[k] < .05) return; last[k] = t;
  if (buf[k]) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[k]; g.gain.value = (k.startsWith('snd/') ? 1 : .55) * vol; s.connect(g); g.connect(out); s.start(); return; }
  if (k.startsWith('snd/')) return;   /* Aufnahme liegt nicht auf diesem Gerät: still bleiben */
  const S = { coin: () => { tone(988, t, .08); tone(1319, t + .08, .3); }, jump: () => tone(280, t, .2, .2, 'square', 620), hit: () => { tone(220, t, .18, .25, 'sawtooth', 70); noise(t, .12); }, boom: () => { noise(t, .6, .5, 500); tone(110, t, .5, .4, 'sine', 35); }, power: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * .07, .2)), cheer: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * .11, .4)), door: () => { noise(t, .3, .3, 400); tone(160, t, .3, .2, 'sine', 90); }, shoot: () => { tone(760, t, .13, .18, 'square', 150); noise(t, .06, .2, 3000); }, break: () => noise(t, .3, .4, 2600), splash: () => noise(t, .5, .3, 900), warp: () => tone(200, t, .6, .2, 'sine', 1500), click: () => tone(700, t, .05, .15, 'square'), lose: () => [392, 330, 262].forEach((f, i) => tone(f, t + i * .18, .35)), gong: () => { tone(196, t, 1.6, .3, 'sine'); tone(392, t, 1.1, .12, 'sine'); }, step: () => noise(t, .05, .07, 700), boost: () => { noise(t, .5, .25, 1800); tone(180, t, .5, .2, 'sawtooth', 600); } }; (S[k] || S.click)();
}
/* Musik: die Stücke und ihr Spieler stehen in musik.js. Hier nur: welches läuft, Takt-Uhr, Vorhören beim Bauen */
let lied = null, vor = null;
const tick = () => { if (lied && ac.state === 'running') lied.bis(ac.currentTime + (document.hidden ? 1.6 : .3)); };
document.addEventListener('visibilitychange', tick);
const aus = () => { clearInterval(timer); if (lied) lied.aus(); lied = null; };
const an = k => { if (lied && lied.k === k) return; aus(); if (!ac || !LIEDER[k]) return; lied = spieler(ac, k, mus); lied.ab(ac.currentTime + .08); timer = setInterval(tick, 90); tick(); };
export function music(k) { song = k || null; vor = null; if (Snd.musOn && LIEDER[k]) an(k); else aus(); }
export const stopMusic = () => music(null);
/* Schiff: Wasser rauscht am Rumpf; Raumschiff: Düse. Rauschen statt Motorbrummen */
let rau = null;
function rausch(E, v, t, kind) {
  if (!E.n) { if (!rau) { rau = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = rau.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) d[i] = (l = l * .6 + (Math.random() * 2 - 1) * .4) * 1.6; } E.n = ac.createBufferSource(); E.n.buffer = rau; E.n.loop = true; E.n.connect(E.q); E.n.start(); E.os.push(E.n); for (const o of [E.o, E.o2]) o.disconnect(); if (kind === 'jet') { const g = ac.createGain(); g.gain.value = .3; E.o.connect(g); g.connect(E.q); } }
  if (kind === 'schiff') { E.q.frequency.setTargetAtTime(240 + v * 900 + Math.sin(t * 1.3) * 90, t, .25); E.lfo.frequency.setTargetAtTime(.5, t, .2); E.g.gain.setTargetAtTime(.03 + v * .1, t, .25); }
  else { E.o.frequency.setTargetAtTime(38 + v * 34, t, .12); E.q.frequency.setTargetAtTime(300 + v * 1300, t, .12); E.lfo.frequency.setTargetAtTime(9, t, .2); E.g.gain.setTargetAtTime(.04 + v * .07, t, .1); } }
/* Vorhören geht auch, wenn die Musik im Spiel ausgeschaltet ist: es wurde ja ausdrücklich angetippt */
export function vorhoeren(k) { if (k) { wake(); an(k); vor = lied ? k : null; } else if (vor) { vor = null; aus(); } }
export const hoert = () => vor;
/* Motorklang, live berechnet. kind: 'car' Auto, 'prop' Propeller (brummt), 'rotor' Hubschrauber (knattert) */
export function engine(v, kind = 'car') { if (!ac || !Snd.on) v = null; if (eng && (v == null || eng.kind !== kind)) { try { eng.g.gain.setTargetAtTime(0, ac.currentTime, .05); for (const o of eng.os) o.stop(ac.currentTime + .3); } catch (e) { } eng = null; } if (v == null) return;
  if (!eng) { const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), q = ac.createBiquadFilter(), am = ac.createGain(), os = [o, o2]; o.type = 'sawtooth'; o2.type = 'square'; q.type = 'lowpass'; q.frequency.value = 500; g.gain.value = 0; o.connect(q); o2.connect(q); q.connect(am); am.connect(g); g.connect(out); let lfo = null, dep = null;
    if (kind !== 'car') { lfo = ac.createOscillator(); dep = ac.createGain(); lfo.type = kind === 'rotor' ? 'triangle' : 'sine'; dep.gain.value = kind === 'rotor' ? .85 : .25; am.gain.value = kind === 'rotor' ? .55 : .8; lfo.connect(dep); dep.connect(am.gain); lfo.start(); os.push(lfo); }
    o.start(); o2.start(); eng = { o, o2, g, q, lfo, os, kind }; }
  const t = ac.currentTime, E = eng; if (kind === 'schiff' || kind === 'jet') { rausch(E, v, t, kind); return; }
  if (kind === 'rotor') { E.o.frequency.setTargetAtTime(52 + v * 22, t, .1); E.o2.frequency.setTargetAtTime(26 + v * 11, t, .1); E.q.frequency.setTargetAtTime(260 + v * 380, t, .1); E.lfo.frequency.setTargetAtTime(6 + v * 7, t, .2); E.g.gain.setTargetAtTime(.06 + v * .05, t, .1); }
  else if (kind === 'prop') { E.o.frequency.setTargetAtTime(70 + v * 120, t, .08); E.o2.frequency.setTargetAtTime(141 + v * 242, t, .08); E.q.frequency.setTargetAtTime(500 + v * 1300, t, .1); E.lfo.frequency.setTargetAtTime(18 + v * 30, t, .1); E.g.gain.setTargetAtTime(.04 + v * .04, t, .1); }
  else { E.o.frequency.setTargetAtTime(45 + v * 110, t, .06); E.o2.frequency.setTargetAtTime(23 + v * 55, t, .06); E.q.frequency.setTargetAtTime(300 + v * 900, t, .1); E.g.gain.setTargetAtTime(.05 + v * .05, t, .1); } }
export function setSound(on, musOn) { Snd.on = on; Snd.musOn = musOn; Settings.set('ton', on); Settings.set('musik', musOn); if (!on) engine(null); music(song); }
export function quiet() { aus(); song = null; vor = null; engine(null); }
