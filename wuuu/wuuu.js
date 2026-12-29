/* =====================================================================
   WUUUU! – Sprich, und die Bruecke steigt
   Grafik: "Platformer Graphics (Deluxe)" von Kenney Vleugels
   (www.kenney.nl), Lizenz CC0 – siehe assets/KENNEY-LIZENZ.txt
   ===================================================================== */
'use strict';

/* ------------------------------ 1. CONFIG --------------------------- */
const CONFIG = {
  voice: {
    sensitivity: 1.0, noiseGate: 0.035,
    smoothingAttack: 0.42, smoothingRelease: 0.18,
    responseCurve: 0.85, maxClamp: 1.0, fftSize: 1024
  },
  bridge: { gain: 5, maxSpeed: 260, maxAccel: 700, wobble: 1.4 },
  physics: {
    gravity: 780, runSpeed: 62, jumpForce: 240, terminalVy: 430,
    stepUp: 8, gapJumpMax: 40, dropMax: 80,
    stumbleBack: 16, stumbleTime: 0.42
  },
  game: {
    W: 480, H: 270,          // Spielkoordinaten (unveraendert)
    scale: 3,                // intern 1440x810 fuer die gezeichneten Grafiken
    tile: 12,                // Kachelgroesse in Spieleinheiten
    fixedStep: 1 / 120, deathY: 300
  },
  art: { playerH: 17 }       // sichtbare Figurenhoehe (Kollisionsbox ist 15)
};

/* Sichtbarer Ausschnitt in Spieleinheiten. Die Bühne (480x270) liegt immer
   ganz darin; ist der Bildschirm breiter oder höher, wird mehr Welt gezeigt.
   l/r/t/b: Rand für Anzeigen und Knöpfe, frei von Kamera-Aussparungen. */
const VIEW = { x: 0, y: 0, w: 480, h: 270, l: 8, r: 472, t: 8, b: 262 };

/* Farben und Schrift wie im Startbildschirm (index.html, #splash) */
const UI = {
  ink: '#2B2659', cream: '#FFFBF2', yellow: '#ffd447', amber: '#F7B23B',
  mint: '#2DB49B', mintDark: '#1c7f6d', coral: '#EE6A4C',
  keys: typeof matchMedia !== 'undefined' && matchMedia('(hover: hover) and (pointer: fine)').matches,
  font: (px) => '800 ' + px + 'px Gabarito, "Trebuchet MS", sans-serif',
  // GRÜNI -> Grüni, SUPER SCHWER -> Super schwer
  nice: (s) => s.charAt(0) + s.slice(1).toLowerCase()
};

/* ------------------------------ 2. UTILS ---------------------------- */
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rectsOverlap = (a, b) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------ 3. FIGUREN --------------------------- */
const CHARS = [
  { key: 'p1', name: 'GRÜNI', blurb: 'Der Schnellste', color: '#8bc34a', flag: 'flagGreen' },
  { key: 'p2', name: 'BLAUKOPF', blurb: 'Immer gelassen', color: '#4aa8d8', flag: 'flagBlue' },
  { key: 'p3', name: 'ROSI', blurb: 'Springt am höchsten', color: '#e8628b', flag: 'flagRed' }
];

/* ------------------------------ 4. UMGEBUNGEN ------------------------ */
const THEME_DEFS = {
  wald: {
    name: 'Grüne Hügel',
    sky: ['#7ec8f2', '#cdeefb'], haze: '#dff1f7', band: '#6fbb3a', night: 0,
    set: 'grass', liquid: 'water',
    hills: ['hill_large', 'hill_small'], hillTint: null,
    props: [['bush', 1.0], ['plant', 0.8], ['mushroomRed', 0.7], ['rock', 0.8], ['fence', 0.9]]
  },
  wueste: {
    name: 'Sandwüste',
    sky: ['#61bced', '#ffd9a0'], haze: '#ffd9a0', band: '#e0b060', night: 0,
    set: 'sand', liquid: 'water',
    hills: ['hill_largeAlt', 'hill_smallAlt'], hillTint: null,
    props: [['cactus', 1.1], ['rock', 0.9], ['plant', 0.7]]
  },
  hoehle: {
    name: 'Lavagrotte',
    sky: ['#2a1a3a', '#5a3150'], haze: '#6a3a4a', band: '#3a2a44', night: 0.45,
    set: 'stone', liquid: 'lava',
    hills: ['hill_large', 'hill_small'], hillTint: 'rgba(40,20,50,0.75)',
    props: [['rock', 1.0], ['torch', 1.0], ['mushroomBrown', 0.8]]
  },
  schnee: {
    name: 'Schneeland',
    sky: ['#9ed3ef', '#f2fbff'], haze: '#f2fbff', band: '#cfe8f5', night: 0,
    set: 'snow', liquid: 'water',
    hills: ['hill_large', 'hill_small'], hillTint: 'rgba(230,245,255,0.72)',
    props: [['snowhill', 1.1], ['rock', 0.9], ['plant', 0.7]]
  },
  burg: {
    name: 'Burgmauern',
    sky: ['#4a5a8c', '#c9a0c0'], haze: '#d8b8cf', band: '#6a6072', night: 0.18,
    set: 'castle', liquid: 'lava',
    hills: ['hill_large', 'hill_small'], hillTint: 'rgba(70,60,95,0.6)',
    props: [['torch', 1.0], ['rock', 0.9], ['fence', 0.9]]
  },
  sumpf: {
    name: 'Nachtsumpf',
    sky: ['#1d2a52', '#4a5a86'], haze: '#5a6a96', band: '#2e4034', night: 0.4,
    set: 'dirt', liquid: 'water',
    hills: ['hill_large', 'hill_small'], hillTint: 'rgba(30,45,60,0.7)',
    props: [['bush', 1.0], ['mushroomBrown', 0.8], ['plantPurple', 0.8], ['rock', 0.9]]
  }
};

/* ------------------------------ 5. BILDLADER -------------------------
   Alle Grafiken liegen als PNG im Ordner assets/ und sind dadurch
   einzeln austauschbar.
   -------------------------------------------------------------------- */
const IMG = {};
const MANIFEST = (function () {
  const list = [
    'liquidWater', 'liquidWaterTop_mid', 'liquidLava', 'liquidLavaTop_mid',
    'door_closedTop', 'door_closedMid', 'door_openTop', 'door_openMid',
    'sign', 'signRight', 'tochLit', 'tochLit2',
    'hill_large', 'hill_small', 'hill_largeAlt', 'hill_smallAlt', 'fence',
    'bush', 'cactus', 'plant', 'plantPurple', 'mushroomRed', 'mushroomBrown', 'rock',
    'snowhill', 'spikes', 'star', 'cloud1', 'cloud2', 'cloud3',
    'flagGreen', 'flagGreen2', 'flagBlue', 'flagBlue2', 'flagRed', 'flagRed2'
  ];
  ['grass', 'sand', 'snow', 'stone', 'dirt', 'castle'].forEach((t) => {
    ['Mid', 'Center', 'Left', 'Right', 'CliffLeft', 'CliffRight', 'Half', 'HalfLeft', 'HalfRight', 'HalfMid']
      .forEach((suf) => list.push(t + suf));
  });
  ['p1', 'p2', 'p3'].forEach((p) => {
    ['stand', 'jump', 'hurt', 'duck', 'front'].forEach((n) => list.push(p + '_' + n));
    for (let i = 1; i <= 11; i++) list.push(p + '_walk' + (i < 10 ? '0' + i : i));
  });
  return list;
})();

function loadImages(onProgress, onDone) {
  if (typeof Image === 'undefined') { onDone(); return; }   // Kopfloser Test
  let done = 0;
  MANIFEST.forEach((name) => {
    const im = new Image();
    const src = 'assets/' + name + '.png';
    const ready = () => { done++; onProgress(done, MANIFEST.length); if (done === MANIFEST.length) onDone(); };
    // Wackelige Verbindung: bis zu dreimal neu versuchen
    let tries = 0;
    im.onload = ready;
    im.onerror = () => { if (++tries > 3) ready(); else setTimeout(() => { im.src = src + '?' + tries; }, 300 * tries); };
    im.src = src;
    IMG[name] = im;
  });
}

/* Animationssaetze der Figuren aus den geladenen Bildern */
function charFrames(key) {
  const walk = [];
  for (let i = 1; i <= 11; i++) walk.push(IMG[key + '_walk' + (i < 10 ? '0' + i : i)]);
  return {
    idle: [IMG[key + '_stand']],
    run: walk,
    jump: [IMG[key + '_jump']],
    fall: [IMG[key + '_jump']],
    land: [IMG[key + '_duck']],
    stumble: [IMG[key + '_hurt']],
    hurt: [IMG[key + '_hurt']],
    celebrate: [IMG[key + '_front'], IMG[key + '_jump']]
  };
}
const ASSETS = {
  chars: {},
  frames(key) {
    if (!this.chars[key]) this.chars[key] = charFrames(key);
    return this.chars[key];
  },
  liquid(kind) {
    return kind === 'lava'
      ? { top: IMG.liquidLavaTop_mid, body: IMG.liquidLava }
      : { top: IMG.liquidWaterTop_mid, body: IMG.liquidWater };
  },
  prop(name, t) {
    if (name === 'torch') return ((t * 6) | 0) % 2 ? IMG.tochLit2 : IMG.tochLit;
    return IMG[name];
  },
  flag(charKey, t) {
    const c = CHARS.find((x) => x.key === charKey) || CHARS[0];
    return ((t * 4) | 0) % 2 ? IMG[c.flag + '2'] : IMG[c.flag];
  }
};
/* ------------------- 4. VOICE CONTROLLER ----------------------------
   Kapselt alles Mikrofonwissen. Der Rest des Spiels sieht nur
   getNormalizedVolume() / isSpeaking().
   -------------------------------------------------------------------- */
class VoiceController {
  constructor() {
    this.ctx = null; this.analyser = null; this.stream = null; this.src = null;
    this.buf = null;
    this.raw = 0; this.smoothed = 0; this.normalized = 0;
    this.noiseFloor = 0.012; this.maximumReference = 0.22;
    this.active = false; this.error = null;
    this.peak = 0;
  }
  get supported() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && (window.AudioContext || window.webkitAudioContext));
  }
  // Mehrere Aufrufe kurz nacheinander teilen sich eine Anfrage
  start() {
    if (this.active) return Promise.resolve(true);
    if (!this.pending) {
      this.pending = this.open().catch((e) => { this.error = (e && e.name) || 'error'; this.stop(); return false; })
        .then((ok) => { this.pending = null; return ok; });
    }
    return this.pending;
  }
  async open() {
    if (!this.supported) { this.error = 'unsupported'; return false; }
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
      });
    } catch (e) { this.error = e && e.name ? e.name : 'denied'; return false; }
    if (document.hidden) { this.stop(); this.error = 'hidden'; return false; }
    // Nimmt das System das Mikrofon weg, gilt es als aus und wird beim nächsten Start neu geholt
    const mine = this.stream;
    mine.getTracks().forEach((k) => { k.onended = () => { if (this.stream === mine) this.stop(); }; });
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = Snd.ctx || new AC();
    Snd.attach(this.ctx);
    if (this.ctx.state === 'suspended') { try { await this.ctx.resume(); } catch (e) { /* ignore */ } }
    this.src = this.ctx.createMediaStreamSource(this.stream);
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = CONFIG.voice.fftSize;
    this.analyser.smoothingTimeConstant = 0.1;
    this.src.connect(this.analyser);
    this.buf = new Uint8Array(this.analyser.fftSize);
    this.active = true; this.error = null;
    return true;
  }
  stop() {
    if (this.stream) this.stream.getTracks().forEach((t) => t.stop());
    if (this.src) this.src.disconnect();
    this.stream = null; this.src = null; this.active = false;
    this.raw = 0; this.smoothed = 0; this.normalized = 0;
  }
  getRawVolume() { return this.raw; }
  getNormalizedVolume() { return this.normalized; }
  isSpeaking() { return this.normalized > 0.08; }
  setSensitivity(v) { CONFIG.voice.sensitivity = clamp(v, 0.3, 3); }
  setNoiseGate(v) { CONFIG.voice.noiseGate = clamp(v, 0, 0.3); }

  update(dt) {
    if (!this.active || !this.analyser) { this.raw = 0; this.smoothed = 0; this.normalized = 0; return; }
    this.analyser.getByteTimeDomainData(this.buf);
    let sum = 0;
    for (let i = 0; i < this.buf.length; i++) {
      const v = (this.buf[i] - 128) / 128;
      sum += v * v;
    }
    const rms = Math.sqrt(sum / this.buf.length);
    this.raw = rms;
    this.peak = Math.max(this.peak * 0.995, rms);
    // Attack/Release-Glättung, framerate-unabhängig
    const rising = rms > this.smoothed;
    const base = rising ? CONFIG.voice.smoothingAttack : CONFIG.voice.smoothingRelease;
    const k = 1 - Math.pow(1 - base, clamp(dt * 60, 0, 4));
    this.smoothed = this.smoothed + (rms - this.smoothed) * k;
    // Noise Gate
    const gated = this.smoothed < this.noiseFloor + CONFIG.voice.noiseGate * 0.5 ? 0 : this.smoothed;
    // Normalisierung auf Kalibrierbereich
    const span = Math.max(0.02, this.maximumReference - this.noiseFloor);
    let n = clamp((gated - this.noiseFloor) / span, 0, 1);
    n = Math.pow(n, CONFIG.voice.responseCurve) * CONFIG.voice.sensitivity;
    this.normalized = clamp(n, 0, CONFIG.voice.maxClamp); // Clamp: Schreien bringt nichts
  }
  band() {
    const n = this.normalized;
    if (n < 0.10) return 0; if (n < 0.30) return 1; if (n < 0.65) return 2; return 3;
  }
}

/* ------------------- 5. INPUT MANAGER -------------------------------
   Mikro + Touch + Tastatur laufen parallel; der stärkste Wert gewinnt.
   -------------------------------------------------------------------- */
class InputManager {
  constructor(canvas) {
    this.keys = {};
    this.touchHeld = false;
    this.keyLevel = 0.55;      // Stärke der Ersatzsteuerung
    this.pointer = { x: 0, y: 0, down: false, clicked: false, downFrame: false, upFrame: false };
    this.canvas = canvas;
    this.typed = [];
    addEventListener('keydown', (e) => {
      if (e.key && e.key.length === 1) this.typed.push(e.key);
      if (e.key === 'Backspace') this.typed.push('\b');
      if (e.key === 'Enter') this.typed.push('\n');
      if (['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','F1','F2'].includes(e.code)) e.preventDefault();
      if (!this.keys[e.code]) this.keys[e.code + '_pressed'] = true;
      this.keys[e.code] = true;
    });
    addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    const pos = (ev) => {
      const r = canvas.getBoundingClientRect();
      const t = ev.touches && ev.touches[0] ? ev.touches[0] : ev;
      this.pointer.x = VIEW.x + ((t.clientX - r.left) / r.width) * VIEW.w;
      this.pointer.y = VIEW.y + ((t.clientY - r.top) / r.height) * VIEW.h;
    };
    const down = (ev) => { pos(ev); this.pointer.down = true; this.pointer.downFrame = true; this.touchHeld = true; ev.preventDefault(); };
    const up = (ev) => { this.pointer.down = false; this.pointer.upFrame = true; this.pointer.clicked = true; this.touchHeld = false; if (ev.cancelable) ev.preventDefault(); };
    canvas.addEventListener('mousedown', down);
    canvas.addEventListener('mousemove', pos);
    addEventListener('mouseup', up);
    canvas.addEventListener('touchstart', down, { passive: false });
    canvas.addEventListener('touchmove', (e) => { pos(e); e.preventDefault(); }, { passive: false });
    addEventListener('touchend', up, { passive: false });
    addEventListener('touchcancel', up, { passive: false });
  }
  pressed(code) { const v = !!this.keys[code + '_pressed']; return v; }
  endFrame() {
    for (const k in this.keys) if (k.endsWith('_pressed')) this.keys[k] = false;
    this.pointer.clicked = false; this.pointer.downFrame = false; this.pointer.upFrame = false;
    this.typed.length = 0;
  }
  fallbackLevel() {
    let v = 0;
    if (this.keys['Space']) v = this.keyLevel;
    if (this.keys['ArrowUp']) v = 1;
    if (this.keys['ArrowDown']) v = 0.18;
    if (this.touchHeld) v = Math.max(v, this.keyLevel);
    return v;
  }
}

/* ------------------- 6. AUDIO MANAGER -------------------------------
   Chiptune-Effekte und Musik werden synthetisiert (keine Fremddateien).
   Jede Stimme ist einzeln austauschbar: Snd.sfx.<name>()
   -------------------------------------------------------------------- */
const Snd = {
  ctx: null, master: null, musicGain: null, sfxGain: null,
  settings: { music: true, sfx: true, speech: true, volume: 0.8 },
  musicTimer: 0, musicStep: 0, musicOn: false, quiet: false, talkT: -1e9,
  attach(ctx) {
    if (this.ctx) return;
    this.ctx = ctx;
    this.master = ctx.createGain(); this.master.gain.value = this.settings.volume;
    this.master.connect(ctx.destination);
    this.musicGain = ctx.createGain(); this.musicGain.gain.value = 0.16; this.musicGain.connect(this.master);
    this.sfxGain = ctx.createGain(); this.sfxGain.gain.value = 0.5; this.sfxGain.connect(this.master);
  },
  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.attach(new AC());
  },
  tone(freq, dur, type, gain, dest, slideTo) {
    if (!this.ctx) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type || 'square';
    const t = this.ctx.currentTime;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain || 0.3, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || this.sfxGain);
    o.start(t); o.stop(t + dur + 0.02);
  },
  play(name) {
    if (!this.settings.sfx || !this.ctx) return;
    switch (name) {
      case 'ui_click': this.tone(680, 0.07, 'square', 0.24); break;
      case 'voice_start': this.tone(220, 0.18, 'triangle', 0.16, null, 520); break;
      case 'bridge_rise': this.tone(170, 0.24, 'sawtooth', 0.08, null, 320); break;
      case 'jump': this.tone(430, 0.15, 'square', 0.22, null, 790); break;
      case 'land': this.tone(180, 0.09, 'triangle', 0.2, null, 110); break;
      case 'stumble': this.tone(240, 0.14, 'square', 0.16, null, 150); break;
      case 'collect': this.tone(880, 0.09, 'square', 0.2); setTimeout(() => this.tone(1320, 0.12, 'square', 0.18), 70); break;
      case 'splash': this.tone(420, 0.22, 'sine', 0.18, null, 110); break;
      case 'hit': this.tone(240, 0.26, 'sawtooth', 0.2, null, 80); break;
      case 'goal': [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.18, 'square', 0.22), i * 90)); break;
      case 'level_complete': [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => this.tone(f, 0.22, 'triangle', 0.26), i * 110)); break;
      default: break;
    }
  },
  // sanfte Chiptune-Schleife, bewusst unaufdringlich
  MELODY: [0, 4, 7, 12, 7, 4, 9, 7, 5, 9, 12, 9, 7, 4, 2, 0],
  BASS: [0, 0, 5, 5, 7, 7, 5, 5],
  // quiet: keine Musik während des Einmessens. Bei offenem Mikrofon spielt sie
  // halb so laut, damit sie die Brücke nicht über die Lautsprecher bewegt.
  updateMusic(dt, micOn) {
    if (!this.ctx || !this.settings.music || this.quiet) return;
    this.musicGain.gain.value = micOn ? 0.08 : 0.16;
    this.musicTimer -= dt;
    if (this.musicTimer > 0) return;
    this.musicTimer = 0.33;
    const root = 261.63;
    const n = this.MELODY[this.musicStep % this.MELODY.length];
    if (this.musicStep % 2 === 0 || Math.random() > 0.4) {
      this.tone(root * Math.pow(2, n / 12), 0.28, 'square', 0.12, this.musicGain);
    }
    const b = this.BASS[(this.musicStep >> 1) % this.BASS.length];
    if (this.musicStep % 2 === 0) this.tone(root / 2 * Math.pow(2, b / 12), 0.3, 'triangle', 0.16, this.musicGain);
    this.musicStep++;
  },
  // Sprachfeedback: Web Speech API als Prototyp, Dateien austauschbar
  voiceFiles: {},
  // Läuft gerade eine Ansage? Zeitlich begrenzt, falls der Browser das Ende nicht meldet
  talking(maxMs) {
    return performance.now() - this.talkT < maxMs && 'speechSynthesis' in window
      && (speechSynthesis.speaking || speechSynthesis.pending);
  },
  speak(key, text) {
    if (!this.settings.speech) return;
    this.talkT = performance.now();
    const file = this.voiceFiles[key];
    if (file) { try { const a = new window.Audio(file); a.volume = this.settings.volume; a.play(); return; } catch (e) { /* fallthrough */ } }
    if (!('speechSynthesis' in window)) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'de-DE'; u.rate = 0.95; u.pitch = 1.3; u.volume = this.settings.volume;
      speechSynthesis.speak(u);
    } catch (e) { /* ignore */ }
  }
};

/* ------------------- 7. SAVE MANAGER -------------------------------- */
const Save = {
  KEY: 'wuuu_kenney_v1',
  data: { unlocked: 1, stars: {}, bestTime: {}, settings: null, calib: null, mode: 'A', seen: false, char: 'p1', ranking: [] },
  load() {
    try {
      const raw = localStorage.getItem(this.KEY);
      if (raw) this.data = Object.assign(this.data, JSON.parse(raw));
    } catch (e) { /* localStorage kann blockiert sein */ }
    return this.data;
  },
  save() {
    try { localStorage.setItem(this.KEY, JSON.stringify(this.data)); } catch (e) { /* ignore */ }
  },
  setStars(level, stars) {
    const cur = this.data.stars[level] || 0;
    if (stars > cur) this.data.stars[level] = stars;
    if (level + 1 > this.data.unlocked) this.data.unlocked = level + 1;
    this.save();
  },
  setTime(level, t) {
    const cur = this.data.bestTime[level];
    if (!cur || t < cur) this.data.bestTime[level] = t;
    this.save();
  },
  totalStars() {
    return Object.values(this.data.stars).reduce((a, b) => a + b, 0);
  }
};
const LEVELS = [
  {"id": 1, "name": "Mach dein Wuuu", "theme": "wald", "width": 672, "spawn": {"x": 26, "y": 180}, "goal": {"x": 602, "y": 170}, "ground": [{"x": 0, "y": 210, "w": 176, "h": 90}, {"x": 342, "y": 210, "w": 330, "h": 90}], "bridges": [{"x": 194, "w": 130, "crossY": 210, "n": 0.214, "low": 254, "high": 48}], "water": [{"x": 176, "y": 254, "w": 166, "h": 46}], "spikes": [], "stars": [{"x": 253, "y": 168}], "checkpoints": [130]},
  {"id": 2, "name": "Sterne im Wind", "theme": "wald", "width": 704, "spawn": {"x": 26, "y": 180}, "goal": {"x": 634, "y": 170}, "ground": [{"x": 0, "y": 210, "w": 168, "h": 90}, {"x": 344, "y": 210, "w": 360, "h": 90}], "bridges": [{"x": 186, "w": 140, "crossY": 210, "n": 0.214, "low": 254, "high": 48}], "water": [{"x": 168, "y": 254, "w": 176, "h": 46}], "spikes": [], "stars": [{"x": 250, "y": 168}, {"x": 230, "y": 170}, {"x": 300, "y": 176}], "checkpoints": [122]},
  {"id": 3, "name": "Höhere Kante", "theme": "wald", "width": 924, "spawn": {"x": 26, "y": 180}, "goal": {"x": 854, "y": 150}, "ground": [{"x": 0, "y": 210, "w": 160, "h": 90}, {"x": 328, "y": 190, "w": 150, "h": 110}, {"x": 624, "y": 190, "w": 300, "h": 110}], "bridges": [{"x": 178, "w": 132, "crossY": 210, "n": 0.214, "low": 254, "high": 48}, {"x": 496, "w": 110, "crossY": 190, "n": 0.311, "low": 254, "high": 48}], "water": [{"x": 160, "y": 254, "w": 168, "h": 46}, {"x": 478, "y": 254, "w": 146, "h": 46}], "spikes": [], "stars": [{"x": 238, "y": 168}, {"x": 545, "y": 148}], "checkpoints": [114, 432]},
  {"id": 4, "name": "Waldpfad", "theme": "wald", "width": 1156, "spawn": {"x": 26, "y": 180}, "goal": {"x": 1086, "y": 150}, "ground": [{"x": 0, "y": 210, "w": 150, "h": 90}, {"x": 314, "y": 210, "w": 140, "h": 90}, {"x": 610, "y": 190, "w": 140, "h": 110}, {"x": 896, "y": 190, "w": 260, "h": 110}], "bridges": [{"x": 168, "w": 128, "crossY": 210, "n": 0.214, "low": 254, "high": 48}, {"x": 472, "w": 120, "crossY": 210, "n": 0.214, "low": 254, "high": 48}, {"x": 768, "w": 110, "crossY": 190, "n": 0.311, "low": 254, "high": 48}], "water": [{"x": 150, "y": 254, "w": 164, "h": 46}, {"x": 454, "y": 254, "w": 156, "h": 46}, {"x": 750, "y": 254, "w": 146, "h": 46}], "spikes": [{"x": 454, "y": 0, "w": 156, "h": 44}], "stars": [{"x": 226, "y": 168}, {"x": 526, "y": 168}, {"x": 817, "y": 148}], "checkpoints": [104, 408, 704]},
  {"id": 5, "name": "Heißer Sand", "theme": "wueste", "width": 948, "spawn": {"x": 26, "y": 180}, "goal": {"x": 878, "y": 170}, "ground": [{"x": 0, "y": 210, "w": 160, "h": 90}, {"x": 336, "y": 210, "w": 150, "h": 90}, {"x": 648, "y": 210, "w": 300, "h": 90}], "bridges": [{"x": 178, "w": 140, "crossY": 210, "n": 0.214, "low": 254, "high": 48}, {"x": 504, "w": 126, "crossY": 210, "n": 0.214, "low": 254, "high": 48}], "water": [{"x": 160, "y": 254, "w": 176, "h": 46}, {"x": 486, "y": 254, "w": 162, "h": 46}], "spikes": [{"x": 486, "y": 0, "w": 162, "h": 44}], "stars": [{"x": 242, "y": 168}, {"x": 561, "y": 168}], "checkpoints": [114, 440]},
  {"id": 6, "name": "Schluchtsprung", "theme": "wueste", "width": 1120, "spawn": {"x": 26, "y": 180}, "goal": {"x": 1050, "y": 130}, "ground": [{"x": 0, "y": 210, "w": 150, "h": 90}, {"x": 312, "y": 190, "w": 130, "h": 110}, {"x": 590, "y": 190, "w": 130, "h": 110}, {"x": 860, "y": 170, "w": 260, "h": 130}], "bridges": [{"x": 168, "w": 126, "crossY": 210, "n": 0.214, "low": 254, "high": 48}, {"x": 460, "w": 112, "crossY": 190, "n": 0.311, "low": 254, "high": 48}, {"x": 738, "w": 104, "crossY": 190, "n": 0.311, "low": 254, "high": 48}], "water": [{"x": 150, "y": 254, "w": 162, "h": 46}, {"x": 442, "y": 254, "w": 148, "h": 46}, {"x": 720, "y": 254, "w": 140, "h": 46}], "spikes": [{"x": 150, "y": 0, "w": 162, "h": 44}, {"x": 720, "y": 0, "w": 140, "h": 44}], "stars": [{"x": 225, "y": 168}, {"x": 510, "y": 148}, {"x": 784, "y": 148}], "checkpoints": [104, 396, 674]},
  {"id": 7, "name": "Trockenes Bett", "theme": "wueste", "width": 1226, "spawn": {"x": 26, "y": 180}, "goal": {"x": 1156, "y": 150}, "ground": [{"x": 0, "y": 210, "w": 150, "h": 90}, {"x": 416, "y": 210, "w": 140, "h": 90}, {"x": 702, "y": 190, "w": 130, "h": 110}, {"x": 976, "y": 190, "w": 250, "h": 110}], "bridges": [{"x": 168, "w": 230, "crossY": 210, "n": 0.214, "low": 254, "high": 48}, {"x": 574, "w": 110, "crossY": 210, "n": 0.214, "low": 254, "high": 48}, {"x": 850, "w": 108, "crossY": 190, "n": 0.311, "low": 254, "high": 48}], "water": [{"x": 150, "y": 254, "w": 266, "h": 46}, {"x": 556, "y": 254, "w": 146, "h": 46}, {"x": 832, "y": 254, "w": 144, "h": 46}], "spikes": [{"x": 150, "y": 0, "w": 266, "h": 44}], "stars": [{"x": 277, "y": 168}, {"x": 623, "y": 168}, {"x": 898, "y": 148}, {"x": 300, "y": 150}], "checkpoints": [104, 510, 786]},
  {"id": 8, "name": "Sonnenterrasse", "theme": "wueste", "width": 1292, "spawn": {"x": 26, "y": 180}, "goal": {"x": 1222, "y": 110}, "ground": [{"x": 0, "y": 210, "w": 150, "h": 90}, {"x": 306, "y": 190, "w": 120, "h": 110}, {"x": 562, "y": 170, "w": 120, "h": 130}, {"x": 814, "y": 170, "w": 120, "h": 130}, {"x": 1062, "y": 150, "w": 230, "h": 150}], "bridges": [{"x": 168, "w": 120, "crossY": 210, "n": 0.214, "low": 254, "high": 48}, {"x": 444, "w": 100, "crossY": 190, "n": 0.311, "low": 254, "high": 48}, {"x": 700, "w": 96, "crossY": 170, "n": 0.408, "low": 254, "high": 48}, {"x": 952, "w": 92, "crossY": 170, "n": 0.408, "low": 254, "high": 48}], "water": [{"x": 150, "y": 254, "w": 156, "h": 46}, {"x": 426, "y": 254, "w": 136, "h": 46}, {"x": 682, "y": 254, "w": 132, "h": 46}, {"x": 934, "y": 254, "w": 128, "h": 46}], "spikes": [{"x": 426, "y": 0, "w": 136, "h": 44}, {"x": 934, "y": 0, "w": 128, "h": 44}], "stars": [{"x": 222, "y": 168}, {"x": 488, "y": 148}, {"x": 742, "y": 128}, {"x": 992, "y": 128}], "checkpoints": [104, 380, 636, 888]},
  {"id": 9, "name": "Ins Dunkle", "theme": "hoehle", "width": 934, "spawn": {"x": 26, "y": 180}, "goal": {"x": 864, "y": 150}, "ground": [{"x": 0, "y": 210, "w": 160, "h": 90}, {"x": 330, "y": 210, "w": 150, "h": 90}, {"x": 634, "y": 190, "w": 300, "h": 110}], "bridges": [{"x": 178, "w": 134, "crossY": 210, "n": 0.214, "low": 254, "high": 48}, {"x": 498, "w": 118, "crossY": 210, "n": 0.214, "low": 254, "high": 48}], "water": [{"x": 160, "y": 254, "w": 170, "h": 46}, {"x": 480, "y": 254, "w": 154, "h": 46}], "spikes": [{"x": 160, "y": 0, "w": 170, "h": 44}], "stars": [{"x": 239, "y": 168}, {"x": 551, "y": 168}], "checkpoints": [114, 434]},
  {"id": 10, "name": "Lavagraben", "theme": "hoehle", "width": 1120, "spawn": {"x": 26, "y": 180}, "goal": {"x": 1050, "y": 150}, "ground": [{"x": 0, "y": 210, "w": 150, "h": 90}, {"x": 314, "y": 190, "w": 130, "h": 110}, {"x": 588, "y": 210, "w": 130, "h": 90}, {"x": 870, "y": 190, "w": 250, "h": 110}], "bridges": [{"x": 168, "w": 128, "crossY": 210, "n": 0.214, "low": 254, "high": 48}, {"x": 462, "w": 108, "crossY": 190, "n": 0.311, "low": 254, "high": 48}, {"x": 736, "w": 116, "crossY": 210, "n": 0.214, "low": 254, "high": 48}], "water": [{"x": 150, "y": 254, "w": 164, "h": 46}, {"x": 444, "y": 254, "w": 144, "h": 46}, {"x": 718, "y": 254, "w": 152, "h": 46}], "spikes": [{"x": 150, "y": 0, "w": 164, "h": 44}, {"x": 444, "y": 0, "w": 144, "h": 44}], "stars": [{"x": 226, "y": 168}, {"x": 510, "y": 148}, {"x": 788, "y": 168}], "checkpoints": [104, 398, 672]},
  {"id": 11, "name": "Kristallsprung", "theme": "hoehle", "width": 1056, "spawn": {"x": 26, "y": 180}, "goal": {"x": 986, "y": 130}, "ground": [{"x": 0, "y": 210, "w": 150, "h": 90}, {"x": 304, "y": 190, "w": 120, "h": 110}, {"x": 562, "y": 170, "w": 120, "h": 130}, {"x": 816, "y": 170, "w": 240, "h": 130}], "bridges": [{"x": 168, "w": 118, "crossY": 210, "n": 0.214, "low": 254, "high": 48}, {"x": 442, "w": 102, "crossY": 190, "n": 0.311, "low": 254, "high": 48}, {"x": 700, "w": 98, "crossY": 170, "n": 0.408, "low": 254, "high": 48}], "water": [{"x": 150, "y": 254, "w": 154, "h": 46}, {"x": 424, "y": 254, "w": 138, "h": 46}, {"x": 682, "y": 254, "w": 134, "h": 46}], "spikes": [{"x": 424, "y": 0, "w": 138, "h": 44}, {"x": 682, "y": 0, "w": 134, "h": 44}], "stars": [{"x": 221, "y": 168}, {"x": 487, "y": 148}, {"x": 743, "y": 128}], "checkpoints": [104, 378, 636]},
  {"id": 12, "name": "Tiefe Halle", "theme": "hoehle", "width": 1390, "spawn": {"x": 26, "y": 180}, "goal": {"x": 1320, "y": 130}, "ground": [{"x": 0, "y": 210, "w": 150, "h": 90}, {"x": 326, "y": 190, "w": 130, "h": 110}, {"x": 602, "y": 170, "w": 130, "h": 130}, {"x": 880, "y": 190, "w": 130, "h": 110}, {"x": 1150, "y": 170, "w": 240, "h": 130}], "bridges": [{"x": 168, "w": 140, "crossY": 210, "n": 0.214, "low": 254, "high": 48}, {"x": 474, "w": 110, "crossY": 190, "n": 0.311, "low": 254, "high": 48}, {"x": 750, "w": 112, "crossY": 170, "n": 0.408, "low": 254, "high": 48}, {"x": 1028, "w": 104, "crossY": 190, "n": 0.311, "low": 254, "high": 48}], "water": [{"x": 150, "y": 254, "w": 176, "h": 46}, {"x": 456, "y": 254, "w": 146, "h": 46}, {"x": 732, "y": 254, "w": 148, "h": 46}, {"x": 1010, "y": 254, "w": 140, "h": 46}], "spikes": [{"x": 150, "y": 0, "w": 176, "h": 44}, {"x": 732, "y": 0, "w": 148, "h": 44}], "stars": [{"x": 232, "y": 168}, {"x": 523, "y": 148}, {"x": 800, "y": 128}, {"x": 1074, "y": 148}], "checkpoints": [104, 410, 686, 964]},
  {"id": 13, "name": "Erster Schnee", "theme": "schnee", "width": 930, "spawn": {"x": 26, "y": 180}, "goal": {"x": 860, "y": 150}, "ground": [{"x": 0, "y": 210, "w": 160, "h": 90}, {"x": 328, "y": 190, "w": 150, "h": 110}, {"x": 630, "y": 190, "w": 300, "h": 110}], "bridges": [{"x": 178, "w": 132, "crossY": 210, "n": 0.214, "low": 254, "high": 48}, {"x": 496, "w": 116, "crossY": 190, "n": 0.311, "low": 254, "high": 48}], "water": [{"x": 160, "y": 254, "w": 168, "h": 46}, {"x": 478, "y": 254, "w": 152, "h": 46}], "spikes": [], "stars": [{"x": 238, "y": 168}, {"x": 548, "y": 148}], "checkpoints": [114, 432]},
  {"id": 14, "name": "Eisspalte", "theme": "schnee", "width": 1124, "spawn": {"x": 26, "y": 180}, "goal": {"x": 1054, "y": 150}, "ground": [{"x": 0, "y": 210, "w": 150, "h": 90}, {"x": 312, "y": 210, "w": 130, "h": 90}, {"x": 598, "y": 190, "w": 130, "h": 110}, {"x": 874, "y": 190, "w": 250, "h": 110}], "bridges": [{"x": 168, "w": 126, "crossY": 210, "n": 0.214, "low": 254, "high": 48}, {"x": 460, "w": 120, "crossY": 210, "n": 0.214, "low": 254, "high": 48}, {"x": 746, "w": 110, "crossY": 190, "n": 0.311, "low": 254, "high": 48}], "water": [{"x": 150, "y": 254, "w": 162, "h": 46}, {"x": 442, "y": 254, "w": 156, "h": 46}, {"x": 728, "y": 254, "w": 146, "h": 46}], "spikes": [{"x": 442, "y": 0, "w": 156, "h": 44}], "stars": [{"x": 225, "y": 168}, {"x": 514, "y": 168}, {"x": 795, "y": 148}], "checkpoints": [104, 396, 682]},
  {"id": 15, "name": "Glatte Kante", "theme": "schnee", "width": 1290, "spawn": {"x": 26, "y": 180}, "goal": {"x": 1220, "y": 110}, "ground": [{"x": 0, "y": 210, "w": 150, "h": 90}, {"x": 302, "y": 190, "w": 120, "h": 110}, {"x": 560, "y": 170, "w": 120, "h": 130}, {"x": 812, "y": 150, "w": 120, "h": 150}, {"x": 1060, "y": 150, "w": 230, "h": 150}], "bridges": [{"x": 168, "w": 116, "crossY": 210, "n": 0.214, "low": 254, "high": 48}, {"x": 440, "w": 102, "crossY": 190, "n": 0.311, "low": 254, "high": 48}, {"x": 698, "w": 96, "crossY": 170, "n": 0.408, "low": 254, "high": 48}, {"x": 950, "w": 92, "crossY": 150, "n": 0.505, "low": 254, "high": 48}], "water": [{"x": 150, "y": 254, "w": 152, "h": 46}, {"x": 422, "y": 254, "w": 138, "h": 46}, {"x": 680, "y": 254, "w": 132, "h": 46}, {"x": 932, "y": 254, "w": 128, "h": 46}], "spikes": [{"x": 680, "y": 0, "w": 132, "h": 44}, {"x": 932, "y": 0, "w": 128, "h": 44}], "stars": [{"x": 220, "y": 168}, {"x": 485, "y": 148}, {"x": 740, "y": 128}, {"x": 990, "y": 108}], "checkpoints": [104, 376, 634, 886]},
  {"id": 16, "name": "Gipfelsturm", "theme": "schnee", "width": 1376, "spawn": {"x": 26, "y": 180}, "goal": {"x": 1306, "y": 90}, "ground": [{"x": 0, "y": 210, "w": 150, "h": 90}, {"x": 320, "y": 190, "w": 130, "h": 110}, {"x": 598, "y": 170, "w": 130, "h": 130}, {"x": 870, "y": 150, "w": 130, "h": 150}, {"x": 1136, "y": 130, "w": 240, "h": 170}], "bridges": [{"x": 168, "w": 134, "crossY": 210, "n": 0.214, "low": 254, "high": 48}, {"x": 468, "w": 112, "crossY": 190, "n": 0.311, "low": 254, "high": 48}, {"x": 746, "w": 106, "crossY": 170, "n": 0.408, "low": 254, "high": 48}, {"x": 1018, "w": 100, "crossY": 150, "n": 0.505, "low": 254, "high": 48}], "water": [{"x": 150, "y": 254, "w": 170, "h": 46}, {"x": 450, "y": 254, "w": 148, "h": 46}, {"x": 728, "y": 254, "w": 142, "h": 46}, {"x": 1000, "y": 254, "w": 136, "h": 46}], "spikes": [{"x": 450, "y": 0, "w": 148, "h": 44}, {"x": 1000, "y": 0, "w": 136, "h": 44}], "stars": [{"x": 229, "y": 168}, {"x": 518, "y": 148}, {"x": 793, "y": 128}, {"x": 1062, "y": 108}], "checkpoints": [104, 404, 682, 954]},
  {"id": 17, "name": "Irrlichter", "theme": "sumpf", "width": 938, "spawn": {"x": 26, "y": 180}, "goal": {"x": 868, "y": 150}, "ground": [{"x": 0, "y": 210, "w": 160, "h": 90}, {"x": 332, "y": 210, "w": 150, "h": 90}, {"x": 638, "y": 190, "w": 300, "h": 110}], "bridges": [{"x": 178, "w": 136, "crossY": 210, "n": 0.214, "low": 254, "high": 48}, {"x": 500, "w": 120, "crossY": 210, "n": 0.214, "low": 254, "high": 48}], "water": [{"x": 160, "y": 254, "w": 172, "h": 46}, {"x": 482, "y": 254, "w": 156, "h": 46}], "spikes": [{"x": 482, "y": 0, "w": 156, "h": 44}], "stars": [{"x": 240, "y": 168}, {"x": 554, "y": 168}], "checkpoints": [114, 436]},
  {"id": 18, "name": "Schilfgraben", "theme": "sumpf", "width": 1380, "spawn": {"x": 26, "y": 180}, "goal": {"x": 1310, "y": 130}, "ground": [{"x": 0, "y": 210, "w": 150, "h": 90}, {"x": 314, "y": 190, "w": 130, "h": 110}, {"x": 588, "y": 210, "w": 130, "h": 90}, {"x": 872, "y": 190, "w": 130, "h": 110}, {"x": 1140, "y": 170, "w": 240, "h": 130}], "bridges": [{"x": 168, "w": 128, "crossY": 210, "n": 0.214, "low": 254, "high": 48}, {"x": 462, "w": 108, "crossY": 190, "n": 0.311, "low": 254, "high": 48}, {"x": 736, "w": 118, "crossY": 210, "n": 0.214, "low": 254, "high": 48}, {"x": 1020, "w": 102, "crossY": 190, "n": 0.311, "low": 254, "high": 48}], "water": [{"x": 150, "y": 254, "w": 164, "h": 46}, {"x": 444, "y": 254, "w": 144, "h": 46}, {"x": 718, "y": 254, "w": 154, "h": 46}, {"x": 1002, "y": 254, "w": 138, "h": 46}], "spikes": [{"x": 444, "y": 0, "w": 144, "h": 44}, {"x": 1002, "y": 0, "w": 138, "h": 44}], "stars": [{"x": 226, "y": 168}, {"x": 510, "y": 148}, {"x": 789, "y": 168}, {"x": 1065, "y": 148}], "checkpoints": [104, 398, 672, 956]},
  {"id": 19, "name": "Lange Fahrt", "theme": "sumpf", "width": 1132, "spawn": {"x": 26, "y": 180}, "goal": {"x": 1062, "y": 150}, "ground": [{"x": 0, "y": 210, "w": 150, "h": 90}, {"x": 426, "y": 190, "w": 140, "h": 110}, {"x": 832, "y": 190, "w": 300, "h": 110}], "bridges": [{"x": 168, "w": 240, "crossY": 210, "n": 0.214, "low": 254, "high": 48}, {"x": 584, "w": 230, "crossY": 190, "n": 0.311, "low": 254, "high": 48}], "water": [{"x": 150, "y": 254, "w": 276, "h": 46}, {"x": 566, "y": 254, "w": 266, "h": 46}], "spikes": [{"x": 150, "y": 0, "w": 276, "h": 44}, {"x": 566, "y": 0, "w": 266, "h": 44}], "stars": [{"x": 282, "y": 168}, {"x": 693, "y": 148}, {"x": 320, "y": 150}, {"x": 700, "y": 148}], "checkpoints": [104, 520]},
  {"id": 20, "name": "Großes Finale", "theme": "sumpf", "width": 1696, "spawn": {"x": 26, "y": 180}, "goal": {"x": 1626, "y": 110}, "ground": [{"x": 0, "y": 210, "w": 150, "h": 90}, {"x": 336, "y": 190, "w": 130, "h": 110}, {"x": 622, "y": 170, "w": 130, "h": 130}, {"x": 904, "y": 190, "w": 130, "h": 110}, {"x": 1182, "y": 170, "w": 130, "h": 130}, {"x": 1456, "y": 150, "w": 240, "h": 150}], "bridges": [{"x": 168, "w": 150, "crossY": 210, "n": 0.214, "low": 254, "high": 48}, {"x": 484, "w": 120, "crossY": 190, "n": 0.311, "low": 254, "high": 48}, {"x": 770, "w": 116, "crossY": 170, "n": 0.408, "low": 254, "high": 48}, {"x": 1052, "w": 112, "crossY": 190, "n": 0.311, "low": 254, "high": 48}, {"x": 1330, "w": 108, "crossY": 170, "n": 0.408, "low": 254, "high": 48}], "water": [{"x": 150, "y": 254, "w": 186, "h": 46}, {"x": 466, "y": 254, "w": 156, "h": 46}, {"x": 752, "y": 254, "w": 152, "h": 46}, {"x": 1034, "y": 254, "w": 148, "h": 46}, {"x": 1312, "y": 254, "w": 144, "h": 46}], "spikes": [{"x": 466, "y": 0, "w": 156, "h": 44}, {"x": 1312, "y": 0, "w": 144, "h": 44}], "stars": [{"x": 237, "y": 168}, {"x": 538, "y": 148}, {"x": 822, "y": 128}, {"x": 1102, "y": 148}, {"x": 1378, "y": 128}], "checkpoints": [104, 420, 706, 988, 1266]}
];
/* ------------------- 10. BRUECKENWESEN -------------------------------- */
class Bridge {
  constructor(d) {
    Object.assign(this, d);
    this.y = d.low; this.prevY = d.low; this.vel = 0;
    this.blink = 2 + Math.random() * 4; this.blinking = 0; this.wob = 0;
  }
  get dy() { return this.y - this.prevY; }
  rect() { return { x: this.x, y: this.y, w: this.w, h: Math.max(4, 320 - this.y) }; }
  get vy() { return this.dy / Math.max(1e-4, this.lastDt || CONFIG.game.fixedStep); }
  update(dt, n) {
    const vBefore = this.vy;
    this.prevY = this.y; this.lastDt = dt;
    const B = CONFIG.bridge;
    const target = lerp(this.low, this.high, clamp(n, 0, 1));
    // Geschwindigkeit und Beschleunigung sind begrenzt: das Wesen ist schwer
    const desired = clamp((target - this.y) * B.gain, -B.maxSpeed, B.maxSpeed);
    this.vel = (this.vel || 0) + clamp(desired - (this.vel || 0), -B.maxAccel * dt, B.maxAccel * dt);
    this.y += this.vel * dt;
    if (this.y < this.high) { this.y = this.high; this.vel = 0; }
    if (this.y > this.low) { this.y = this.low; this.vel = 0; }
    this.accel = (this.vy - vBefore) / dt;
    this.wob += dt * (2 + Math.abs(this.dy) * 0.5);
    this.blink -= dt;
    if (this.blink <= 0) { this.blinking = 0.12; this.blink = 2.5 + Math.random() * 4; }
    this.blinking -= dt;
  }
  faceState(n) {
    if (this.y < 72) return 3;
    if (n < 0.10) return 0;
    if (n < 0.45) return 1;
    return 2;
  }
}

/* ------------------- 11. SPIELFIGUR (laeuft ohne Halt) ---------------- */
class Player {
  constructor(charKey) { this.charKey = charKey; this.w = 10; this.h = 15; this.reset(0, 0); }
  reset(x, y) {
    this.x = x; this.y = y; this.vx = 0; this.vy = 0;
    this.grounded = false; this.support = null; this.onBridge = false;
    this.state = 'run'; this.anim = 0; this.dead = false; this.deadTimer = 0;
    this.celebrate = false; this.landTimer = 0; this.stumbleT = 0;
    this.tilt = 0; this.squash = 1;
  }
  get rect() { return { x: this.x, y: this.y, w: this.w, h: this.h }; }
  supportAt(px, feet, solids) {
    for (const s of solids) {
      if (px < s.x || px > s.x + s.w) continue;
      if (feet >= s.y - 3 && feet <= s.y + 6) return s;
    }
    return null;
  }
  topAt(px, minY, maxY, solids) {
    let best = null;
    for (const s of solids) {
      if (px < s.x - 1 || px > s.x + s.w + 1) continue;
      if (s.y >= minY && s.y <= maxY && (!best || s.y < best.y)) best = s;
    }
    return best;
  }
  update(dt, level, game) {
    const ph = CONFIG.physics;
    const solids = level.solids();
    if (this.dead) {
      this.vy += ph.gravity * dt * 0.5; this.y += this.vy * dt;
      this.deadTimer -= dt; this.anim += dt;
      if (this.deadTimer <= 0) game.respawn();
      return;
    }
    if (this.celebrate) { this.anim += dt; return; }
    // Mitfahren: Position uebernehmen, Schwung merken
    this.carryVy = 0;
    if (this.grounded && this.support && this.support.ref) {
      const b = this.support.ref;
      this.y += b.dy;
      this.carryVy = b.vy;
      if (b.accel > ph.gravity) {       // Bruecke bremst staerker als die Schwerkraft
        this.vy = b.vy;                 // -> die Figur loest sich und fliegt mit ihrem Schwung weiter
        this.grounded = false; this.support = null;
      } else this.vy = 0;
    }

    const feet = this.y + this.h;
    if (this.grounded && this.stumbleT <= 0 && !this.supportAt(this.x + this.w + 2, feet, solids)) {
      let landing = null, ldx = 0;
      for (let dx = 5; dx <= ph.gapJumpMax; dx += 3) {
        const s = this.topAt(this.x + this.w + dx, feet - 34, feet + ph.dropMax, solids);
        if (s) { landing = s; ldx = dx; break; }
      }
      if (landing && (feet - landing.y > 2 || ldx > 8)) {
        this.vy = -ph.jumpForce; this.grounded = false; this.support = null; this.onBridge = false;
        Snd.play('jump');
        level.burst(this.x + 5, feet, 5, '#fff3d6', 8, 26);
      }
    }
    if (this.stumbleT > 0) { this.stumbleT -= dt; this.vx = -ph.runSpeed * 0.5; }
    else this.vx = ph.runSpeed;
    this.x += this.vx * dt;
    for (const s of solids) {
      if (!rectsOverlap(this.rect, s)) continue;
      if ((this.y + this.h) - s.y <= ph.stepUp && this.vy >= 0) { this.y = s.y - this.h; this.vy = 0; }
      else if (this.vx > 0) {
        this.x = s.x - this.w - 0.01;
        if (this.stumbleT <= 0) {
          this.stumbleT = ph.stumbleTime; Snd.play('stumble');
          level.burst(this.x + 5, this.y + 12, 4, '#d9c9a8', 6, 20);
        }
      }
    }
    this.vy = clamp(this.vy + ph.gravity * dt, -ph.jumpForce * 1.6, ph.terminalVy);
    const prevBottom = this.y + this.h;
    this.y += this.vy * dt;
    const wasGrounded = this.grounded;
    const prevSupport = this.support;
    this.grounded = false; this.support = null;
    for (const s of solids) {
      if (!rectsOverlap(this.rect, s)) continue;
      if (this.vy >= 0 && prevBottom <= s.y + 9) { this.y = s.y - this.h; this.vy = 0; this.grounded = true; this.support = s; }
      else if (this.vy < 0 && this.y > s.y) { this.y = s.y + s.h; this.vy = 0; }
    }
    // kurzer Nachgreifbereich, damit die Figur bei ruckartiger Fahrt nicht durchrutscht
    if (!this.grounded && prevSupport && prevSupport.isBridge && this.vy >= 0) {
      const cx = this.x + this.w / 2, gap = prevSupport.y - (this.y + this.h);
      if (cx >= prevSupport.x && cx <= prevSupport.x + prevSupport.w && gap >= -2 && gap < 8) {
        this.y = prevSupport.y - this.h; this.vy = prevSupport.ref ? prevSupport.ref.vy : 0;
        this.grounded = true; this.support = prevSupport;
      }
    }
    if (!this.grounded && wasGrounded && prevSupport && prevSupport.isBridge && this.carryVy < 0 && this.vy > this.carryVy) {
      this.vy = this.carryVy;            // von der steigenden Bruecke abspringen
    }
    this.onBridge = !!(this.support && this.support.isBridge);
    if (this.grounded && !wasGrounded) {
      Snd.play('land'); this.landTimer = 0.16;
      level.burst(this.x + 5, this.y + this.h, 5, '#d9c9a8', 8, 22);
    }
    this.landTimer -= dt;
    if (!this.grounded) this.state = this.vy < 0 ? 'jump' : 'fall';
    else if (this.stumbleT > 0) this.state = 'stumble';
    else if (this.landTimer > 0) this.state = 'land';
    else this.state = 'run';

    // Neigung: in der Luft nach der Flugbahn, auf der Brücke nach der Trägheit
    let want;
    if (this.dead) want = 0.9;
    else if (!this.grounded) want = clamp(this.vy / 620, -0.30, 0.34);
    else if (this.support && this.support.ref) want = clamp(this.support.ref.vel / 620, -0.20, 0.20);
    else want = Math.sin(this.anim * 14) * 0.02;
    this.tilt += (want - this.tilt) * (1 - Math.pow(0.001, dt));
    // Stauchen beim Landen, Strecken im Steigflug
    const wantSq = this.landTimer > 0 ? 0.88 : (!this.grounded && this.vy < -60) ? 1.06 : 1;
    this.squash += (wantSq - this.squash) * (1 - Math.pow(0.004, dt));
    this.anim += dt;
  }
  frame() {
    const F = ASSETS.frames(this.charKey);
    const key = this.dead ? 'hurt' : this.celebrate ? 'celebrate' : this.state;
    const set = F[key] || F.idle;
    const speed = key === 'run' ? 16 : 6;
    return set[((this.anim * speed) | 0) % set.length];
  }
}

/* ------------------- 12. DEKORATION ----------------------------------- */
function buildDecor(seed, groundList, width, themeKey, blocked) {
  const rnd = mulberry32(seed);
  const T = THEME_DEFS[themeKey] || THEME_DEFS.wald;
  const bag = T.props;
  const plane = [];
  groundList.forEach((g) => {
    let x = g.x + 6;
    while (x < g.x + g.w - 16) {
      const pick = bag[(rnd() * bag.length) | 0];
      if (!(blocked || []).some((bx) => Math.abs(bx - x) < 26))
        plane.push({ t: pick[0], s: pick[1], x: x, gy: g.y, sway: pick[0] === 'rock' ? 0 : 0.8 });
      x += 22 + ((rnd() * 40) | 0);
    }
  });
  const front = [];
  groundList.forEach((g) => {
    let x = g.x + 18;
    while (x < g.x + g.w - 22) {
      const pick = bag[(rnd() * bag.length) | 0];
      if (!(blocked || []).some((bx) => Math.abs(bx - x) < 30) && rnd() > 0.45)
        front.push({ t: pick[0], s: pick[1] * 1.35, x: x, gy: g.y + 3, sway: 0.9 });
      x += 60 + ((rnd() * 90) | 0);
    }
  });
  const clouds = [];
  for (let i = 0; i < 9; i++) clouds.push({ i: 1 + ((rnd() * 3) | 0), x: rnd() * (width + 300), y: 8 + rnd() * 54, s: 0.10 + rnd() * 0.12 });
  const motes = [];
  for (let i = 0; i < 22; i++) motes.push({ x: rnd() * width, y: rnd() * 240, r: 0.4 + rnd() * 1.2, p: rnd() * 6.28 });
  return { plane: plane, front: front, fore: [], clouds: clouds, motes: motes };
}

class Particle {
  constructor(x, y, vx, vy, life, col, size) {
    this.x = x; this.y = y; this.vx = vx; this.vy = vy;
    this.life = life; this.max = life; this.col = col; this.size = size || 1;
  }
}

/* ------------------- 13. LEVEL ----------------------------------------- */
class Level {
  constructor(data) {
    this.data = data;
    this.bridges = data.bridges.map((b) => new Bridge(b));
    // Boden und Flüssigkeit reichen bis deutlich unter den Bildrand,
    // damit bei tiefem Kamerastand unten kein Himmel durchscheint
    const FLOOR = 720;
    this.ground = data.ground.map((g) => Object.assign({}, g, { h: Math.max(g.h, FLOOR - g.y) }));
    // nur gezeichnet: Anfang und Ende laufen weiter, falls der Bildschirm breiter ist als das Level
    this.land = this.ground.map((g) => {
      const l = g.x <= 0 ? 240 : 0, e = g.x + g.w >= data.width ? 240 : 0;
      return Object.assign({}, g, { x: g.x - l, w: g.w + l + e });
    });
    this.water = (data.water || []).map((w) => Object.assign({}, w, { h: Math.max(w.h, FLOOR - w.y) }));
    this.spikes = (data.spikes || []).map((s) => Object.assign({}, s));
    this.decor = buildDecor(data.id * 7717 + 3, data.ground, data.width, data.theme,
      [data.goal.x + 14, data.goal.x + 34].concat(data.checkpoints || []));
    this.signs = (data.checkpoints || []).map((cx) => {
      const g = data.ground.find((gg) => cx >= gg.x - 4 && cx <= gg.x + gg.w + 4) || data.ground[0];
      return { x: cx, gy: g.y };
    });
    this.reset();
  }
  reset() {
    this.stars = (this.data.stars || []).map((s) => ({ x: s.x, y: s.y, taken: false, t: Math.random() * 6 }));
    this.particles = []; this.time = 0; this.deaths = 0; this.finished = false; this.checkpoint = 0;
    this.bridges.forEach((b) => { b.y = b.low; b.prevY = b.low; b.vel = 0; });
  }
  solids() {
    const list = [];
    this.ground.forEach((g) => list.push(g));
    this.bridges.forEach((b) => { const r = b.rect(); r.isBridge = true; r.ref = b; list.push(r); });
    return list;
  }
  burst(x, y, n, col, spread, up) {
    for (let i = 0; i < n; i++) {
      this.particles.push(new Particle(
        x + (Math.random() - 0.5) * (spread || 8), y + (Math.random() - 0.5) * 4,
        (Math.random() - 0.5) * 50, -Math.random() * (up || 40),
        0.35 + Math.random() * 0.5, col, Math.random() > 0.6 ? 2 : 1));
    }
  }
  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      p.vy += 140 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    }
  }
}

class Camera {
  constructor() { this.x = 0; this.y = 0; }
  target(p, level) {
    return {
      x: VIEW.w >= level.data.width ? (level.data.width - CONFIG.game.W) / 2
        : clamp(p.x - CONFIG.game.W * 0.34, -VIEW.x, level.data.width - VIEW.w - VIEW.x),
      y: clamp(p.y - CONFIG.game.H * 0.56, -50, 60)
    };
  }
  follow(p, level, dt) {
    const t = this.target(p, level);
    const k = 1 - Math.pow(0.0018, dt);
    this.x = lerp(this.x, t.x, k); this.y = lerp(this.y, t.y, k);
  }
  snap(p, level) { const t = this.target(p, level); this.x = t.x; this.y = t.y; }
}

/* ------------------- 14. ENDLOS-MODUS ----------------------------------
   Vier Etagen, links und rechts je ein Häuschen pro Farbe. Jede Figur
   startet in ihrem Häuschen und will zum gleichfarbigen Häuschen auf der
   anderen Seite. Läuft sie in ein falsches Haus, kostet das ein Leben.
   -------------------------------------------------------------------- */
const SHAFT = { x: 200, w: 80 };
const FLOORS = [190, 145, 100, 58];
const END_WATER = 240;
const END_SPIKE = 28;
const END_DEF = {
  slabs: [
    { x: 16, y: 190, w: 184, h: 60 }, { x: 280, y: 190, w: 184, h: 60 },
    { x: 46, y: 145, w: 154, h: 22 }, { x: 280, y: 145, w: 154, h: 22 },
    { x: 76, y: 100, w: 124, h: 22 }, { x: 280, y: 100, w: 124, h: 22 },
    { x: 106, y: 58, w: 94, h: 22 }, { x: 280, y: 58, w: 94, h: 22 }
  ],
  // jede Farbe hat links und rechts ein Haus, aber auf verschiedenen Etagen
  houses: [
    { key: 'p1', side: -1, x: 20, slabY: 190 }, { key: 'p1', side: 1, x: 396, slabY: 100 },
    { key: 'p2', side: -1, x: 50, slabY: 145 }, { key: 'p2', side: 1, x: 418, slabY: 190 },
    { key: 'p3', side: -1, x: 110, slabY: 58 }, { key: 'p3', side: 1, x: 390, slabY: 145 }
  ]
};
const doorX = (h) => h.x + 14;

/* Schwierigkeitsgrade: Anzahl gleichzeitig sichtbarer Figuren und ob sie
   zum Schacht zurücklaufen, wenn sie auf der falschen Etage stehen. */
const DIFFS = [
  { key: 'leicht', name: 'LEICHT', max: 3, interval: 3.2, retry: true, speed: 0 },
  { key: 'mittel', name: 'MITTEL', max: 4, interval: 2.4, retry: false, speed: 2 },
  { key: 'schwer', name: 'SCHWER', max: 10, interval: 1.1, retry: false, speed: 5 },
  { key: 'extrem', name: 'SUPER SCHWER', max: 25, interval: 0.45, retry: false, speed: 9 }
];

class Runner {
  constructor(key, home, target, speed, scene) {
    this.key = key; this.speed = speed;
    this.home = home; this.house = target;
    this.x = doorX(home) - 5; this.y = home.slabY - 15;
    this.vy = 0; this.state = 'walk'; this.dir = home.side < 0 ? 1 : -1;
    this.anim = 0; this.timer = 0; this.onBridge = false; this.support = null;
    this.paceT = 0; this.paceDir = 1; this.tilt = 0; this.fx = 0; this.grace = 0.8;
  }
  get w() { return 10; }
  get h() { return 15; }
  get rect() { return { x: this.x, y: this.y, w: 10, h: 15 }; }
  supportUnder(px, feet, supports) {
    let best = null;
    for (const s of supports) {
      if (px < s.x || px > s.x + s.w) continue;
      if (feet >= s.y - 4 && feet <= s.y + 6 && (!best || s.y < best.y)) best = s;
    }
    return best;
  }
  // naechste Kante in Laufrichtung, die erreichbar waere
  reachable(px, feet, supports) {
    let best = null;
    for (const s of supports) {
      if (px < s.x - 2 || px > s.x + s.w + 2) continue;
      if (s.y >= feet - 30 && s.y <= feet + 55 && (!best || Math.abs(s.y - feet) < Math.abs(best.y - feet))) best = s;
    }
    return best;
  }
  desiredDir(scene) {
    const side = this.house.side;
    if (this.onBridge) return side;
    const mySide = this.x + 5 < SHAFT.x ? -1 : 1;
    if (mySide === side) {
      if (Math.abs((this.y + this.h) - this.house.slabY) < 8) return doorX(this.house) > this.x + 5 ? 1 : -1;
      // Leicht: noch mal zurück zum Schacht. Ab Mittel: sie läuft weiter – und damit ins falsche Haus.
      return scene.diff.retry ? (side < 0 ? 1 : -1) : (side < 0 ? -1 : 1);
    }
    return mySide < 0 ? 1 : -1;
  }
  update(dt, scene) {
    if (this.state === 'home') { this.anim += dt; this.timer -= dt; if (this.timer <= 0) this.state = 'gone'; return; }
    if (this.state === 'dead') { this.timer -= dt; this.anim += dt; if (this.timer <= 0) this.state = 'gone'; return; }
    if (this.state === 'gone') return;
    this.grace -= dt;

    const bridge = scene.bridge.rect();
    bridge.isBridge = true;
    const supports = scene.slabs.concat([bridge]);
    const feet = this.y + this.h;
    const cx = this.x + 5;
    const prevOn = this.onBridge;
    this.support = this.supportUnder(cx, feet, supports);
    if (!this.support && prevOn && cx >= bridge.x && cx <= bridge.x + bridge.w &&
        bridge.y < END_WATER - 2 && Math.abs(bridge.y - feet) < 10) this.support = bridge;
    this.onBridge = this.support === bridge;

    if (!this.support) {
      this.state = this.vy < 0 ? 'jump' : 'fall';
      this.vy = clamp(this.vy + CONFIG.physics.gravity * 0.85 * dt, -400, CONFIG.physics.terminalVy);
      this.y += this.vy * dt;
      this.x += this.speed * this.dir * dt * 0.9;          // Schwung im Sprung
      if (this.y + this.h >= END_WATER) { scene.kill(this, 'water'); return; }
    } else {
      if (this.onBridge) this.y = this.support.y - this.h;
      else this.y = this.support.y - this.h;
      this.vy = 0;
      this.paceT -= dt;
      const want = this.desiredDir(scene);
      const wx = want > 0 ? this.x + this.w + 1 : this.x - 1;
      const flat = this.supportUnder(wx, feet, supports);
      const step = this.reachable(want > 0 ? this.x + this.w + 10 : this.x - 10, feet, supports);
      if (flat || step) this.paceT = 0;                    // Weg frei: sofort hin
      this.dir = this.paceT > 0 ? this.paceDir : want;

      // Haus betreten?
      if (this.grace <= 0) {
        for (const h of scene.houses) {
          if (h === this.home) continue;
          if (Math.abs(feet - h.slabY) < 8 && Math.abs(cx - doorX(h)) < 9) { scene.deliver(this, h); return; }
        }
      }
      const aheadX = this.dir > 0 ? this.x + this.w + 1 : this.x - 1;
      const ahead = this.supportUnder(aheadX, feet, supports);
      if (ahead) {
        this.state = 'walk';
        this.x += this.speed * this.dir * dt;
      } else {
        const tgt = this.reachable(this.dir > 0 ? this.x + this.w + 10 : this.x - 10, feet, supports);
        if (tgt && feet - tgt.y > 3) {                     // hoehere Kante: hinaufspringen
          this.vy = -215; this.state = 'jump'; this.support = null; this.onBridge = false;
          this.y -= 6;                                     // sofort abheben, sonst klebt sie fest
          this.x += this.speed * this.dir * dt;
        } else if (tgt) {                                   // tiefere Kante: hinunterlaufen
          this.state = 'walk'; this.x += this.speed * this.dir * dt;
        } else {                                            // nichts da: umdrehen, nie stehenbleiben
          if (this.paceT <= 0) { this.paceDir = -this.dir; this.paceT = 0.55; }
          this.dir = this.paceDir; this.state = 'walk';
          this.x += this.speed * this.dir * dt * 0.85;
        }
      }
    }
    if (this.y < END_SPIKE) { scene.kill(this, 'spikes'); return; }
    const w = (this.state === 'fall' || this.state === 'jump') ? clamp(this.vy / 620, -0.3, 0.34)
            : (this.onBridge ? clamp(scene.bridge.vel / 620, -0.2, 0.2) : 0);
    this.tilt += (w - this.tilt) * (1 - Math.pow(0.001, dt));
    this.anim += dt;
  }
  frame() {
    const F = ASSETS.frames(this.key);
    if (this.state === 'home') return F.celebrate[((this.anim * 6) | 0) % 2];
    if (this.state === 'dead') return F.hurt[0];
    if (this.state === 'fall' || this.state === 'jump') return F.jump[0];
    if (this.state === 'walk') return F.run[((this.anim * 13) | 0) % F.run.length];
    return F.idle[0];
  }
}

class EndlessScene {
  constructor(themeKey, diffKey) {
    this.diff = DIFFS.find((d) => d.key === diffKey) || DIFFS[0];
    this.data = { theme: themeKey || 'wald', width: 480, id: 99 };
    this.slabs = END_DEF.slabs.map((s) => Object.assign({}, s));
    this.houses = END_DEF.houses.map((h) => Object.assign({}, h));
    this.bridge = new Bridge({ x: SHAFT.x, w: SHAFT.w, low: END_WATER - 6, high: 24, crossY: 190, n: 0.21 });
    this.decor = buildDecor(4242, this.slabs, 480, this.data.theme, this.houses.map(doorX));
    this.reset();
  }
  reset() {
    this.runners = []; this.particles = [];
    this.rescued = {}; CHARS.forEach((c) => { this.rescued[c.key] = 0; });
    this.lives = 10; this.score = 0; this.wrong = 0; this.time = 0; this.spawnT = 0.6; this.over = false;
    this.flash = null; this.flashT = 0;
    this.bridge.y = this.bridge.low; this.bridge.prevY = this.bridge.low; this.bridge.vel = 0;
  }
  spawn() {
    const c = CHARS[(Math.random() * CHARS.length) | 0];
    const pair = this.houses.filter((h) => h.key === c.key);
    const i = (Math.random() * 2) | 0;
    const home = pair[i], target = pair[1 - i];
    this.runners.push(new Runner(c.key, home, target,
      22 + this.diff.speed + Math.random() * 8 + Math.min(10, this.time * 0.05), this));
  }
  deliver(r, house) {
    const right = house.key === r.key;
    r.state = 'home'; r.timer = 0.9;
    const col = (CHARS.find((c) => c.key === r.key) || CHARS[0]).color;
    if (right) {
      this.score++; this.rescued[r.key]++;
      Snd.play('collect');
      this.burst(doorX(house), house.slabY - 16, 12, col, 12, 60);
      this.flash = { x: doorX(house), y: house.slabY - 52, text: '+1', col: '#ffd447' }; this.flashT = 1.1;
    } else {
      this.lives--; this.wrong++;
      Snd.play('hit');
      this.burst(doorX(house), house.slabY - 16, 12, '#ff6a4c', 12, 50);
      this.flash = { x: doorX(house), y: house.slabY - 52, text: 'FALSCH', col: '#ff8a6a' }; this.flashT = 1.3;
      if (this.lives <= 0) this.over = true;
    }
  }
  kill(r, why) {
    if (r.state === 'dead') return;
    r.state = 'dead'; r.timer = 0.9; r.fx = why === 'water' ? 2 : 1;
    this.lives--;
    Snd.play(why === 'water' ? 'splash' : 'hit');
    this.burst(r.x + 5, r.y + 6, 10, why === 'water' ? '#bfe8fb' : '#fff3d6', 10, 50);
    if (this.lives <= 0) this.over = true;
  }
  active() { return this.runners.filter((r) => ['home', 'dead', 'gone'].indexOf(r.state) < 0).length; }
  burst(x, y, n, col, spread, up) { Level.prototype.burst.call(this, x, y, n, col, spread, up); }
  updateParticles(dt) { Level.prototype.updateParticles.call(this, dt); }
  update(dt, n) {
    if (this.over) return;
    this.time += dt;
    if (this.flashT > 0) this.flashT -= dt;
    this.bridge.update(dt, n);
    this.runners.forEach((r) => r.update(dt, this));
    this.updateParticles(dt);
    // erledigte Figuren aufräumen
    for (let i = this.runners.length - 1; i >= 0; i--) if (this.runners[i].state === 'gone') this.runners.splice(i, 1);
    // nachrücken, sobald wieder Platz ist
    this.spawnT -= dt;
    if (this.active() < this.diff.max && this.spawnT <= 0) {
      this.spawn();
      this.spawnT = this.diff.interval;
    }
  }
}
/* ------------------- 15. RENDERER ------------------------------------
   Gezeichnet wird in Spielkoordinaten (480x270); das Canvas laeuft
   intern mit dreifacher Aufloesung, damit die Grafiken scharf bleiben.
   HINTERGRUND (Parallax) | SPIELEBENE | VORDERGRUND
   -------------------------------------------------------------------- */
const TILE = CONFIG.game.tile;

class Renderer {
  constructor(ctx) { this.x = ctx; this.t = 0; this.setCut({ x: 0, y: 0 }); }
  // sichtbarer Teil der Welt bei dieser Kamera
  setCut(cam) { this.cut = { x0: cam.x + VIEW.x, x1: cam.x + VIEW.x + VIEW.w, y0: cam.y + VIEW.y, y1: cam.y + VIEW.y + VIEW.h }; }

  /* --- Grundlagen ---------------------------------------------------- */
  img(im, x, y, w, h) {
    if (!im || !im.width) return;
    this.x.drawImage(im, x, y, w, h);
  }
  // Bild als Kachel zeichnen, Rest sauber abschneiden
  tile(im, x, y, w, h) {
    if (!im || !im.width) return;
    const sw = im.width * (w / TILE), sh = im.height * (h / TILE);
    // 0.4 Einheiten Überstand, sonst blitzen bei der Skalierung Fugen durch
    this.x.drawImage(im, 0, 0, Math.max(1, sw), Math.max(1, sh), x, y, w + 0.4, h + 0.4);
  }
  // Figur mit Neigung und Stauchung auf der Grundlinie
  actor(im, cx, baseY, height, tilt, squash) {
    if (!im || !im.width) return;
    const c = this.x;
    const h = height * (squash || 1), w = im.width / im.height * height / (squash || 1);
    if (!tilt) { c.drawImage(im, cx - w / 2, baseY - h, w, h); return; }
    c.save();
    c.translate(cx, baseY);
    c.rotate(tilt);
    c.drawImage(im, -w / 2, -h, w, h);
    c.restore();
  }
  // Bild mit fester Hoehe, Breite proportional, auf einer Grundlinie
  stand(im, cx, baseY, height, flipY) {
    if (!im || !im.width) return;
    const w = im.width / im.height * height;
    if (flipY) {
      this.x.save(); this.x.translate(cx - w / 2, baseY); this.x.scale(1, -1);
      this.x.drawImage(im, 0, 0, w, height); this.x.restore();
    } else this.x.drawImage(im, cx - w / 2, baseY - height, w, height);
  }
  // Schrift und Farben wie im Startbildschirm (siehe UI)
  text(s, x, y, size, col, align, plain) {
    const c = this.x;
    c.font = UI.font(size || 10);
    c.textAlign = align || 'left'; c.textBaseline = 'top';
    if (!plain) {
      c.lineWidth = Math.max(1.8, size * (size > 30 ? 0.11 : 0.18)); c.lineJoin = 'round';
      c.strokeStyle = UI.ink; c.strokeText(s, x, y);
    }
    c.fillStyle = col || '#ffffff'; c.fillText(s, x, y);
  }
  roundRect(x, y, w, h, r) {
    const c = this.x;
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  // helle Karte mit weichem Schatten nach unten
  panel(x, y, w, h, light) {
    const c = this.x, r = Math.min(12, h * 0.32);
    this.card = [x, y, w, h];
    this.roundRect(x, y + 3, w, h, r); c.fillStyle = 'rgba(29,95,122,0.30)'; c.fill();
    this.roundRect(x, y, w, h, r); c.fillStyle = UI.cream; c.fill();
    if (light) { c.lineWidth = 2.6; c.strokeStyle = UI.mint; c.stroke(); }
  }
  plate(x, y, w, h, a) {
    this.roundRect(x, y, w, h, Math.min(h / 2, 10));
    this.x.fillStyle = 'rgba(255,251,242,' + (a === undefined ? 0.92 : a) + ')';
    this.x.fill();
  }

  /* --- Ebene 1: Himmel, Wolken, Huegel -------------------------------- */
  background(themeKey, cam) {
    const c = this.x, X = VIEW.x, W = VIEW.w, B = VIEW.y + VIEW.h;
    const T = THEME_DEFS[themeKey] || THEME_DEFS.wald;
    const g = c.createLinearGradient(0, VIEW.y, 0, B);
    g.addColorStop(0, T.sky[0]); g.addColorStop(0.72, T.sky[1]); g.addColorStop(1, T.haze);
    c.fillStyle = g; c.fillRect(X, VIEW.y, W, VIEW.h);
    // Jede Ebene steht auf ihrem eigenen Farbband, das bis unter den Bildrand
    // reicht - so kann keine Silhouette in der Luft haengen.
    const row = (name, span, baseY, hgt, par, alpha, bandCol) => {
      const base = baseY - cam.y * par;
      const im = IMG[name];
      if (im && im.width) {
        const w = im.width / im.height * hgt;
        c.globalAlpha = alpha;
        let x = X + ((-cam.x * par - X) % span + span) % span - span;
        while (x < X + W + span) { this.img(im, x, base - hgt + 1, w, hgt); x += span; }
        c.globalAlpha = 1;
      }
      c.fillStyle = bandCol;
      c.fillRect(X, base, W, Math.max(0, B - base));
    };
    row(T.hills[0], 96, 204, 58, 0.12, 0.6, T.haze);
    row(T.hills[1], 74, 214, 38, 0.22, 0.85, T.band);
    if (T.hillTint) {
      // läuft oben weich aus, damit im Himmel keine Kante steht
      const tint = c.createLinearGradient(0, 96, 0, 170);
      tint.addColorStop(0, T.hillTint.replace(/[\d.]+\)$/, '0)')); tint.addColorStop(1, T.hillTint);
      c.fillStyle = tint; c.fillRect(X, 96, W, 122);
    }
  }
  clouds(level, cam) {
    const c = this.x;
    level.decor.clouds.forEach((cl) => {
      const im = IMG['cloud' + cl.i];
      if (!im || !im.width) return;
      const span = level.data.width + 340;
      let x = cl.x - cam.x * cl.s + Math.sin(this.t * 0.1 + cl.x) * 3;
      x = ((x % span) + span) % span - 130 + VIEW.x;
      c.globalAlpha = 0.85;
      this.img(im, x, cl.y + VIEW.y * 0.7 - cam.y * 0.08, im.width * 0.28, im.height * 0.28);
      c.globalAlpha = 1;
    });
  }

  /* --- Ebene 2: Spielebene -------------------------------------------- */
  ground(T, g) {
    const set = T.set;
    const cols = Math.max(1, Math.ceil(g.w / TILE));
    const colW = (i) => Math.min(TILE, g.x + g.w - (g.x + i * TILE));
    // Dünne, schwebende Plattform: einreihige Halbkacheln
    if (g.h <= 26) {
      for (let i = 0; i < cols; i++) {
        const x = g.x + i * TILE;
        const im = IMG[set + (cols === 1 ? 'Half' : i === 0 ? 'HalfLeft' : i === cols - 1 ? 'HalfRight' : 'HalfMid')];
        this.tile(im, x, g.y, colW(i), TILE);
      }
      return;
    }
    const rows = Math.max(1, Math.ceil(g.h / TILE));
    const cut = this.cut, bottom = cut.y1;
    for (let i = 0; i < cols; i++) {
      const x = g.x + i * TILE, w = colW(i);
      if (x + TILE < cut.x0 || x > cut.x1) continue;
      // Oberkante: einzige Reihe mit Randkacheln
      this.tile(IMG[set + (i === 0 ? 'Left' : i === cols - 1 ? 'Right' : 'Mid')], x, g.y, w, TILE);
      // darunter nur deckende Füllung, sonst sieht man hindurch
      for (let ry = 1; ry < rows; ry++) {
        const y = g.y + ry * TILE, h = Math.min(TILE, g.y + g.h - y);
        if (h <= 0 || y > bottom) break;
        this.tile(IMG[set + 'Center'], x, y, w, h);
      }
    }
    // Felswand als Auflage auf der deckenden Füllung, nur die erste Reihe darunter
    if (rows > 1 && cols > 1) {
      const h = Math.min(TILE, g.h - TILE);
      this.tile(IMG[set + 'CliffLeft'], g.x, g.y + TILE, colW(0), h);
      this.tile(IMG[set + 'CliffRight'], g.x + (cols - 1) * TILE, g.y + TILE, colW(cols - 1), h);
    }
  }
  liquid(T, w) {
    const c = this.x;
    const L = ASSETS.liquid(T.liquid);
    const lava = T.liquid === 'lava';
    const col = lava ? '#e46816' : '#96e3ec';
    const bob = Math.sin(this.t * 2) * 0.5;
    c.fillStyle = col;
    c.fillRect(w.x, w.y + TILE * 0.62, w.w, Math.max(0, w.h - TILE * 0.62));
    // langsame Stroemung zur Seite; Lava zaeher als Wasser
    const flow = (this.t * (lava ? 2.2 : 5.0)) % TILE;
    c.save();
    c.beginPath(); c.rect(w.x, w.y - 3, w.w, w.h + 3); c.clip();
    for (let x = w.x - TILE + flow; x < w.x + w.w + TILE; x += TILE) {
      if (x + TILE < this.cut.x0 || x > this.cut.x1) continue;
      this.img(L.top, x, w.y + bob, TILE + 0.4, TILE + 0.4);
      for (let y = w.y + TILE; y < Math.min(w.y + w.h, this.cut.y1); y += TILE) this.img(L.body, x, y, TILE + 0.4, TILE + 0.4);
    }
    c.restore();
  }
  spikes(T, s) {
    const c = this.x;
    const barH = Math.min(16, s.h * 0.34);
    const spH = s.h - barH;
    for (let x = s.x; x < s.x + s.w; x += TILE) {
      const w = Math.min(TILE, s.x + s.w - x);
      if (x + TILE < this.cut.x0 || x > this.cut.x1) continue;
      for (let y = s.y - TILE; s.y <= 4 && y + TILE > this.cut.y0; y -= TILE) this.tile(IMG[(T && T.set ? T.set : 'stone') + 'Center'], x, y, w, TILE);
      for (let y = s.y; y < s.y + barH; y += TILE) {
        this.tile(IMG[(T && T.set ? T.set : 'stone') + 'Center'], x, y, w, Math.min(TILE, s.y + barH - y));
      }
      const im = IMG.spikes;
      if (im && im.width) {
        c.save(); c.translate(x, s.y + s.h); c.scale(1, -1);
        c.drawImage(im, 0, 0, im.width * (w / TILE), im.height, 0, 0, w + 0.4, spH);
        c.restore();
      }
    }
  }
  star(cx, cy, R, on) {
    const c = this.x;
    c.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? R * 0.5 : R;
      c.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q);
    }
    c.closePath(); c.lineJoin = 'round';
    if (on) { c.lineWidth = R * 0.36; c.strokeStyle = UI.ink; c.stroke(); }
    c.fillStyle = on ? UI.yellow : 'rgba(43,38,89,0.20)'; c.fill();
  }
  // Das Brückenwesen ist das klickwinkel-Gesicht: heller Körper, Mint-Rahmen,
  // Amber-Ecke. Oben bleibt es flach, denn dort laufen die Figuren.
  bridge(b, n) {
    const c = this.x, k = Math.min(1.35, b.w / 80), end = Math.max(320, this.cut.y1) + 20;
    c.save();
    c.beginPath(); c.rect(b.x - 2, 28, b.w + 4, 720 - 28); c.clip();
    c.translate(b.x + Math.sin(b.wob) * CONFIG.bridge.wobble * 0.5, b.y);
    this.roundRect(0, 0, b.w, end - b.y, 7); c.fillStyle = UI.cream; c.fill();
    // Rahmen: links bis ins Wasser, rechts offen wie im Logo
    const i = 6 * k, r = 9 * k, tabY = 44 * k;
    c.beginPath(); c.moveTo(i, end); c.lineTo(i, i + r); c.arcTo(i, i, i + r, i, r);
    c.lineTo(b.w - i - r, i); c.arcTo(b.w - i, i, b.w - i, i + r, r); c.lineTo(b.w - i, tabY - 11 * k);
    c.lineWidth = 6 * k; c.lineCap = 'round'; c.strokeStyle = UI.mint; c.stroke();
    c.save(); c.translate(b.w - 11 * k, tabY); c.rotate(-0.209);
    this.roundRect(-8 * k, -7 * k, 16 * k, 14 * k, 3 * k); c.fillStyle = UI.amber; c.fill();
    c.restore();
    // Gesicht nah an der Oberkante, damit es früh aus dem Wasser schaut
    c.translate(b.w / 2, 0); c.scale(k, k);
    const oval = (x, y, rx, ry, col) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 6.3); c.fillStyle = col; c.fill(); };
    const lid = b.blinking > 0 ? 0.15 : 1;
    oval(-12, 17, 2.7, 2.7 * lid, UI.ink); oval(12, 17, 2.7, 2.7 * lid, UI.ink);
    oval(-18, 23, 2.3, 2.3, UI.amber); oval(18, 23, 2.3, 2.3, UI.amber);
    if (n < 0.08) {
      c.beginPath(); c.arc(0, 19, 5, 0.5, 2.64); c.lineWidth = 2; c.strokeStyle = UI.ink; c.stroke();
    } else {
      const o = clamp(n, 0, 1), rx = 3 + 2 * o, ry = 2.2 + 4.6 * o;
      oval(0, 23 + ry * 0.35, rx, ry, UI.ink);
      oval(0, 23 + ry * 0.95, rx * 0.62, ry * 0.3, UI.coral);
    }
    c.restore();
    // Zielmarken
    c.fillStyle = 'rgba(255,212,71,0.75)';
    c.fillRect(b.x - 4, b.crossY - 1, 4, 2); c.fillRect(b.x + b.w, b.crossY - 1, 4, 2);
  }
  props(list, cam) {
    list.forEach((d) => {
      if (d.x - cam.x < VIEW.x - 90 || d.x - cam.x > VIEW.x + VIEW.w + 90) return;
      const im = ASSETS.prop(d.t, this.t);
      if (!im || !im.width) return;
      const h = TILE * d.s;
      const sway = Math.sin(this.t * 1.4 + d.x * 0.07) * d.sway;
      this.stand(im, d.x + sway, d.gy + 1, h);
    });
  }
  goal(level, charKey) {
    const g = level.data.goal;
    const gy = g.y + 40;                       // Bodenhoehe am Ziel
    this.stand(IMG.door_closedMid, g.x + 14, gy, TILE * 1.4);
    this.stand(IMG.door_closedTop, g.x + 14, gy - TILE * 1.4, TILE * 1.4);
    this.stand(ASSETS.flag(charKey, this.t), g.x + 34, gy, TILE * 2.6);
  }
  character(frames, key, x, baseY, extra) {
    const F = frames;
    const im = F;
    this.stand(im, x, baseY, CONFIG.art.playerH * (extra || 1));
  }
  plane(level, cam, player, n, dt) {
    const c = this.x, T = THEME_DEFS[level.data.theme] || THEME_DEFS.wald;
    c.save(); c.translate(-cam.x, -cam.y);
    this.setCut(cam);
    level.bridges.forEach((b) => this.bridge(b, n));
    level.water.forEach((w) => this.liquid(T, w));
    level.land.forEach((g) => this.ground(T, g));
    this.props(level.decor.plane, cam);
    level.spikes.forEach((s) => this.spikes(T, s));
    level.stars.forEach((s) => {
      if (s.taken) return;
      s.t += dt;
      this.star(s.x + 6, s.y + 6 + Math.sin(s.t * 3) * 2, 6.6, true);
    });
    (level.signs || []).forEach((sg) => this.stand(IMG.sign, sg.x + 8, sg.gy + 1, TILE * 1.2));
    this.goal(level, player.charKey);
    this.actor(player.frame(), player.x + player.w / 2, player.y + player.h + 1, CONFIG.art.playerH, player.tilt, player.squash);
    level.particles.forEach((p) => {
      c.globalAlpha = clamp(p.life / p.max, 0, 1);
      c.fillStyle = p.col; c.fillRect(p.x, p.y, p.size, p.size);
    });
    c.globalAlpha = 1;
    this.props(level.decor.front || [], cam);      // steht vor der Figur
    c.restore();
  }

  /* --- Ebene 3: Vordergrund ------------------------------------------- */
  foreground(level, cam) {
    const c = this.x, T = THEME_DEFS[level.data.theme] || THEME_DEFS.wald;
    level.decor.motes.forEach((m) => {
      const px = m.x - cam.x * 1.15, py = m.y - cam.y * 0.4 + Math.sin(this.t * 1.6 + m.p) * 6;
      if (px < VIEW.x - 10 || px > VIEW.x + VIEW.w + 10) return;
      c.globalAlpha = 0.25 + 0.4 * (0.5 + 0.5 * Math.sin(this.t * 3 + m.p));
      c.fillStyle = T.night ? '#bdf5d0' : '#ffffff';
      c.fillRect(px, py, m.r > 1 ? 1.6 : 1, m.r > 1 ? 1.6 : 1);
      c.globalAlpha = 1;
    });
    if (T.night) { c.fillStyle = 'rgba(18,16,48,' + T.night + ')'; c.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h); }
  }
  world(level, cam, player, n, dt) {
    this.t += dt;
    this.background(level.data.theme, cam);
    this.clouds(level, cam);
    this.plane(level, cam, player, n, dt);
    this.foreground(level, cam);
  }

  /* --- Endlos-Bildschirm ---------------------------------------------- */
  endless(scene, n, dt) {
    this.t += dt;
    const c = this.x, cam = { x: 0, y: 0 };
    const T = THEME_DEFS[scene.data.theme] || THEME_DEFS.wald;
    this.setCut(cam);
    this.background(scene.data.theme, cam);
    this.clouds(scene, cam);
    this.bridge(scene.bridge, n);
    scene.slabs.forEach((s) => this.ground(T, s));
    this.props(scene.decor.plane, cam);
    scene.houses.forEach((h) => {
      const gy = h.slabY, x = doorX(h);
      this.stand(IMG.door_closedMid, x, gy, TILE * 1.4);
      this.stand(IMG.door_closedTop, x, gy - TILE * 1.4, TILE * 1.4);
      this.stand(ASSETS.flag(h.key, this.t), x + 20, gy, TILE * 2.2);
      const col = (CHARS.find((ch) => ch.key === h.key) || CHARS[0]).color;
      c.globalAlpha = 0.9;
      this.roundRect(x - 9, gy - 44, 18, 9, 3); c.fillStyle = col; c.fill();
      c.globalAlpha = 1;
    });
    scene.runners.forEach((r) => {
      if (r.state === 'gone') return;
      if (r.state === 'dead' || r.state === 'home') c.globalAlpha = clamp(r.timer + 0.2, 0, 1);
      const bob = r.state === 'home' ? Math.sin(r.anim * 8) * 2 : 0;
      this.actor(r.frame(), r.x + 5, r.y + r.h + 1 - bob, CONFIG.art.playerH, r.tilt, 1);
      c.globalAlpha = 1;
    });
    scene.particles.forEach((p) => {
      c.globalAlpha = clamp(p.life / p.max, 0, 1);
      c.fillStyle = p.col; c.fillRect(p.x, p.y, p.size, p.size);
    });
    c.globalAlpha = 1;
    this.props(scene.decor.front || [], cam);
    const xl = Math.floor(VIEW.x / TILE) * TILE;
    this.liquid(T, { x: xl, y: END_WATER, w: VIEW.w + 2 * TILE, h: VIEW.y + VIEW.h - END_WATER });
    this.spikes(T, { x: xl, y: 0, w: VIEW.w + 2 * TILE, h: 28 });
    if (scene.flashT > 0 && scene.flash) {
      c.globalAlpha = clamp(scene.flashT, 0, 1);
      this.text(scene.flash.text, scene.flash.x, scene.flash.y - (1.2 - scene.flashT) * 10, 13, scene.flash.col, 'center');
      c.globalAlpha = 1;
    }
    this.foreground(scene, cam);
  }
  // dunkle Schrift ohne Kontur, für helle Karten; schrumpft auf maxW
  ink(s, x, y, size, align, maxW, col) {
    const c = this.x; let z = size;
    c.font = UI.font(z);
    if (maxW) { const w = c.measureText(s).width; if (w > maxW) z = size * maxW / w; }
    this.text(s, x, y + (size - z) / 2, z, col || UI.ink, align, true);
  }
  title(s, x, y, size) { this.text(s, x, y, size, UI.yellow, 'center'); }
  dim(a) { this.x.fillStyle = 'rgba(43,38,89,' + a + ')'; this.x.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h); }
  // klickwinkel-Gesicht als Brückenwesen; open 0..1 öffnet den Mund
  mark(cx, top, size, open) {
    const c = this.x, k = size / 524;
    c.save(); c.translate(cx - size / 2, top); c.scale(k, k);
    this.roundRect(0, 16, 524, 524, 112); c.fillStyle = 'rgba(29,95,122,0.28)'; c.fill();
    this.roundRect(0, 0, 524, 524, 112); c.fillStyle = UI.cream; c.fill();
    c.translate(262, 262); c.scale(2.02, 2.02); c.translate(-101, -95);
    c.lineCap = 'round'; c.lineWidth = 27; c.strokeStyle = UI.mint;
    c.stroke(new Path2D('M182 108V46a32 32 0 0 0-32-32H46a32 32 0 0 0-32 32v94a32 32 0 0 0 32 32h62'));
    const dot = (x, y, r, col) => { c.beginPath(); c.arc(x, y, r, 0, 6.3); c.fillStyle = col; c.fill(); };
    dot(70, 70, 10.5, UI.ink); dot(129, 67, 10.5, UI.ink); dot(53, 95, 8.5, UI.amber); dot(148, 89, 8.5, UI.amber);
    if (open < 0.08) {
      c.lineWidth = 7.5; c.strokeStyle = UI.ink; c.stroke(new Path2D('M87 97q14 13 29-1'));
    } else {
      c.save(); c.translate(101, 107); c.scale(0.6 + 0.4 * open, 0.35 + 0.65 * open);
      c.beginPath(); c.ellipse(0, 0, 18, 23, 0, 0, 6.3); c.fillStyle = UI.ink; c.fill();
      c.fillStyle = UI.coral; c.fill(new Path2D('M-14 12q14-13 28 0a18 23 0 0 1-28 0z'));
      c.restore();
    }
    c.translate(162, 149); c.rotate(-0.209); this.roundRect(-32, -28, 64, 55, 12); c.fillStyle = UI.amber; c.fill();
    c.restore();
  }
  // Dieselbe Szene wie im Startbildschirm (Maße dort in vh/vw, hier aus VIEW)
  scene(n, withMark) {
    const c = this.x, V = VIEW, t = V.h * 0.11, m = Math.min(V.h * 0.38, V.w * 0.44);
    const bottom = V.y + V.h, land = bottom - 2 * t, mid = V.x + V.w / 2, gap = m * 0.56;
    const g = c.createLinearGradient(0, V.y, 0, bottom);
    g.addColorStop(0, '#7ec8f2'); g.addColorStop(0.78, '#cdeefb');
    c.fillStyle = g; c.fillRect(V.x, V.y, V.w, V.h);
    const cl = (im, x, y) => { if (im && im.width) this.img(im, x + Math.sin(this.t * 0.25 + y) * 5, y, im.width / im.height * V.h * 0.11, V.h * 0.11); };
    cl(IMG.cloud1, V.x + V.w * 0.07, V.y + V.h * 0.14); cl(IMG.cloud2, V.x + V.w * 0.80, V.y + V.h * 0.24);
    const sea = bottom - t * 1.25, flow = (this.t * 5) % t;
    c.fillStyle = '#96e3ec'; c.fillRect(mid - gap - 2, sea + t * 0.62, gap * 2 + 4, bottom - sea);
    c.save(); c.beginPath(); c.rect(mid - gap - 2, sea - 4, gap * 2 + 4, t * 3); c.clip();
    for (let x = mid - gap - t + flow - 2; x < mid + gap + t; x += t) this.img(IMG.liquidWaterTop_mid, x, sea + Math.sin(this.t * 2), t + 0.4, t + 0.4);
    c.restore();
    if (withMark) this.mark(mid, land + t * 0.35 - n * t * 1.15, t * 2.1, n);
    for (let i = 0; mid - gap - i * t > V.x; i++) {
      const xl = mid - gap - (i + 1) * t, xr = mid + gap + i * t;
      [xl, xr].forEach((x) => { this.img(IMG.grassMid, x, land, t + 0.4, t + 0.4); this.img(IMG.grassCenter, x, land + t, t + 0.4, t + 0.4); });
    }
    return { t: t, land: land, mid: mid, figL: mid - gap - m * 0.2 - t * 0.7, figR: mid + gap + m * 0.2 + t * 0.7 };
  }
}
/* ------------------- 16. SPIEL ----------------------------------------- */
const STATE = {
  MENU: 'MENU', CHAR_SELECT: 'CHAR_SELECT', MIC_SETUP: 'MIC_SETUP',
  LEVEL_SELECT: 'LEVEL_SELECT', READY: 'READY', PLAYING: 'PLAYING',
  PAUSED: 'PAUSED', DEAD: 'DEAD', SUCCESS: 'SUCCESS', GAME_COMPLETE: 'GAME_COMPLETE',
  SETTINGS: 'SETTINGS', ENDLESS: 'ENDLESS', ENDLESS_OVER: 'ENDLESS_OVER',
  NAME: 'NAME', RANKING: 'RANKING', ENDLESS_SETUP: 'ENDLESS_SETUP', ENDLESS_PAUSED: 'ENDLESS_PAUSED', CREDITS: 'CREDITS'
};
const WORLDS = [
  { key: 'wald', from: 0 }, { key: 'wueste', from: 4 }, { key: 'hoehle', from: 8 },
  { key: 'schnee', from: 12 }, { key: 'sumpf', from: 16 }
];

class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = true;
    this.r = new Renderer(this.ctx);
    this.input = new InputManager(canvas);
    this.voice = new VoiceController();
    this.cam = new Camera();
    Save.load();
    this.charKey = Save.data.char || 'fuchs';
    this.player = new Player(this.charKey);
    this.level = null; this.levelIndex = 0; this.scene = null;
    this.state = STATE.MENU;
    this.acc = 0; this.last = performance.now();
    this.debug = false; this.fps = 60; this.menuT = 0;
    this.msg = ''; this.msgTimer = 0; this.readyT = 0; this.calib = null;
    this.nameBuf = ''; this.worldT = 0; this.diffKey = Save.data.diff || 'leicht';
    if (Save.data.settings) Snd.settings = Object.assign(Snd.settings, Save.data.settings);
    if (Save.data.calib) { this.voice.noiseFloor = Save.data.calib.n; this.voice.maximumReference = Save.data.calib.m; }
    if (Save.data.sensitivity) CONFIG.voice.sensitivity = Save.data.sensitivity;
  }
  voiceLevel() {
    const mic = this.voice.active && !Snd.talking(1500) ? this.voice.getNormalizedVolume() : 0;
    return Math.max(mic, this.input.fallbackLevel());
  }
  // Schon eingemessen: Mikrofon beim Spielstart wieder einschalten
  ensureMic() {
    if (!Save.data.calib || this.voice.active) return;
    this.voice.start().then((ok) => {
      if (!ok) { this.msg = 'Mikrofon ist aus – Finger halten geht auch'; this.msgTimer = 4; }
    });
  }
  // App im Hintergrund: Mikrofon aus und Spiel anhalten, danach wieder an
  onVisibility() {
    if (document.hidden) {
      this.micWasOn = this.voice.active;
      this.voice.stop();
      if ('speechSynthesis' in window) speechSynthesis.cancel();
      if (this.state === STATE.PLAYING) this.state = STATE.PAUSED;
      if (this.state === STATE.ENDLESS) this.state = STATE.ENDLESS_PAUSED;
    } else if (this.micWasOn) {
      this.micWasOn = false;
      if (this.state === STATE.MIC_SETUP && this.calib.step < 3) this.beginCalibration(this.calib.next);
      else this.voice.start();
    }
  }
  say(t) { this.msg = t; this.msgTimer = 2.2; Snd.speak(t, t); }

  startLevel(i) {
    this.levelIndex = i;
    this.level = new Level(LEVELS[i]);
    this.player = new Player(this.charKey);
    this.player.reset(LEVELS[i].spawn.x, LEVELS[i].spawn.y);
    this.cam.snap(this.player, this.level);
    this.state = STATE.READY; this.readyT = 1.2;
    Snd.ensure(); this.ensureMic();
  }
  startEndless(diffKey) {
    if (diffKey) { this.diffKey = diffKey; Save.data.diff = diffKey; Save.save(); }
    if (!this.diffKey) this.diffKey = Save.data.diff || 'leicht';
    const themes = Object.keys(THEME_DEFS);
    const i = ((Save.data.endlessTheme || 0) + 1) % themes.length;
    Save.data.endlessTheme = i; Save.save();
    this.scene = new EndlessScene(themes[i], this.diffKey);
    this.worldT = 2.6;
    this.state = STATE.ENDLESS;
    Snd.ensure(); this.ensureMic();
  }
  respawn() {
    const cp = this.level.checkpoint, deaths = this.level.deaths, time = this.level.time;
    const taken = this.level.stars.map((s) => s.taken);
    this.level.reset();
    this.level.deaths = deaths; this.level.time = time; this.level.checkpoint = cp;
    this.level.stars.forEach((s, i) => { s.taken = taken[i]; });
    this.player.reset(cp || this.level.data.spawn.x, cp ? 180 : this.level.data.spawn.y);
    this.cam.snap(this.player, this.level);
    this.state = STATE.PLAYING;
  }
  kill(reason) {
    if (this.player.dead) return;
    this.player.dead = true; this.player.deadTimer = 0.85; this.player.vy = -110;
    this.level.deaths++; this.state = STATE.DEAD;
    Snd.play(reason === 'water' ? 'splash' : 'hit');
    this.level.burst(this.player.x + 5, this.player.y + 8, 10, reason === 'water' ? '#bfe8fb' : '#fff3d6', 10, 55);
    this.say('Noch mal!');
  }
  finish() {
    if (this.level.finished) return;
    this.level.finished = true; this.player.celebrate = true;
    Snd.play('level_complete'); this.say('Geschafft!');
    const total = this.level.stars.length, got = this.level.stars.filter((s) => s.taken).length;
    let stars = 1;
    if (total === 0) stars = this.level.deaths === 0 ? 3 : 2;
    else { if (got >= total) stars = 2; if (got >= total && this.level.deaths === 0) stars = 3; }
    Save.setStars(this.levelIndex + 1, stars);
    Save.setTime(this.levelIndex + 1, Math.round(this.level.time * 10) / 10);
    this.completeData = { stars: stars, got: got, total: total, time: this.level.time, deaths: this.level.deaths };
    setTimeout(() => {
      this.state = this.levelIndex + 1 >= LEVELS.length ? STATE.GAME_COMPLETE : STATE.SUCCESS;
    }, 1100);
  }

  loop(now) {
    let dt = (now - this.last) / 1000; this.last = now;
    if (dt > 0.25) dt = 0.25;
    this.fps = lerp(this.fps, 1 / Math.max(dt, 0.0001), 0.1);
    this.voice.update(dt); Snd.updateMusic(dt, this.voice.active);
    if (this.msgTimer > 0) this.msgTimer -= dt;
    if (this.input.pressed('F1')) this.debug = !this.debug;
    if (this.state === STATE.PLAYING || this.state === STATE.DEAD) {
      this.acc += dt;
      let guard = 0;
      while (this.acc >= CONFIG.game.fixedStep && guard++ < 8) { this.step(CONFIG.game.fixedStep); this.acc -= CONFIG.game.fixedStep; }
    } else if (this.state === STATE.ENDLESS) {
      this.acc += dt;
      let guard = 0;
      while (this.acc >= CONFIG.game.fixedStep && guard++ < 8) {
        this.scene.update(CONFIG.game.fixedStep, this.voiceLevel());
        this.acc -= CONFIG.game.fixedStep;
      }
      if (this.scene.over) {
        if (this.scene.score > (Save.data.endlessBest || 0)) { Save.data.endlessBest = this.scene.score; Save.save(); }
        this.nameBuf = Save.data.lastTeam || '';
        this.state = STATE.NAME;
      }
    } else {
      this.acc = 0;
      if (this.level) this.level.bridges.forEach((b) => b.update(dt, this.state === STATE.READY ? this.voiceLevel() : 0));
    }
    this.draw(dt);
    this.input.endFrame();
    requestAnimationFrame((t) => this.loop(t));
  }
  step(dt) {
    const lv = this.level, p = this.player, n = this.voiceLevel();
    lv.time += dt;
    lv.bridges.forEach((b) => b.update(dt, n));
    lv.updateParticles(dt);
    p.update(dt, lv, this);
    this.cam.follow(p, lv, dt);
    if (p.dead || p.celebrate) return;
    (lv.data.checkpoints || []).forEach((cx) => { if (p.x > cx && lv.checkpoint < cx) lv.checkpoint = cx; });
    lv.stars.forEach((s) => {
      if (s.taken) return;
      if (rectsOverlap(p.rect, { x: s.x, y: s.y, w: 12, h: 12 })) {
        s.taken = true; Snd.play('collect');
        lv.burst(s.x + 6, s.y + 6, 9, '#ffd447', 9, 55);
      }
    });
    for (const w of lv.water) if (rectsOverlap(p.rect, w)) { this.kill('water'); return; }
    for (const s of lv.spikes) if (rectsOverlap(p.rect, s)) { this.kill('spikes'); return; }
    if (p.y > CONFIG.game.deathY) { this.kill('fall'); return; }
    const g = lv.data.goal;
    if (rectsOverlap(p.rect, { x: g.x + 10, y: g.y + 12, w: 18, h: 28 })) { Snd.play('goal'); this.finish(); }
  }

  draw(dt) {
    const c = this.ctx;
    const S = CONFIG.game.scale;
    c.setTransform(S, 0, 0, S, -VIEW.x * S, -VIEW.y * S);
    c.imageSmoothingEnabled = true;
    this.r.card = null;
    switch (this.state) {
      case STATE.MENU: this.drawMenu(dt); break;
      case STATE.CHAR_SELECT: this.drawCharSelect(dt); break;
      case STATE.MIC_SETUP: this.drawMicSetup(dt); break;
      case STATE.LEVEL_SELECT: this.drawLevelSelect(dt); break;
      case STATE.READY: this.drawGame(dt); this.drawReady(dt); break;
      case STATE.PLAYING: case STATE.DEAD: this.drawGame(dt); break;
      case STATE.PAUSED: this.drawGame(dt); this.drawPause(); break;
      case STATE.SUCCESS: case STATE.GAME_COMPLETE: this.drawGame(dt); this.drawSuccess(); break;
      case STATE.SETTINGS: this.drawSettings(dt); break;
      case STATE.ENDLESS: this.drawEndless(dt); break;
      case STATE.ENDLESS_PAUSED: this.drawEndless(0); this.drawEndlessPause(); break;
      case STATE.ENDLESS_OVER: this.drawEndless(dt); this.drawEndlessOver(); break;
      case STATE.NAME: this.menuT += dt; this.drawName(dt); break;
      case STATE.RANKING: this.drawRanking(dt); break;
      case STATE.ENDLESS_SETUP: this.drawEndlessSetup(dt); break;
      case STATE.CREDITS: this.drawCredits(dt); break;
      default: break;
    }
    if (this.debug) this.drawDebug();
  }
  // kind: 'go' = Hauptknopf (Amber), 'on' = gewählt (Mint), sonst hell; sub = kleine zweite Zeile
  button(x, y, w, h, label, size, kind, sub) {
    const p = this.input.pointer, c = this.ctx, r = this.r;
    const hover = p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h;
    const press = hover && p.down ? 1.6 : 0, rad = Math.min(11, h * 0.36);
    // auf einer hellen Karte braucht der helle Knopf einen eigenen Ton
    const k = r.card, soft = k && x >= k[0] && y >= k[1] && x + w <= k[0] + k[2] && y + h <= k[1] + k[3];
    const main = kind === 'go' ? UI.amber : kind === 'on' ? UI.mint : soft ? '#F0E6D2' : UI.cream;
    const edge = kind === 'go' ? '#c9831c' : kind === 'on' ? '#1c7f6d' : '#c9bfae';
    r.roundRect(x, y + 2.6, w, h, rad); c.fillStyle = edge; c.fill();
    r.roundRect(x, y + press, w, h, rad); c.fillStyle = main; c.fill();
    if (hover) { c.fillStyle = 'rgba(255,255,255,0.28)'; c.fill(); }
    let z = size || 12;
    c.font = UI.font(z);
    const tw = c.measureText(label).width;
    if (tw > w - 10) { z *= (w - 10) / tw; c.font = UI.font(z); }
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = UI.ink;
    c.fillText(label, x + w / 2, y + press + h / 2 + (sub ? -z * 0.36 : z * 0.05));
    if (sub) { c.font = UI.font(9); c.fillText(sub, x + w / 2, y + press + h / 2 + z * 0.62); }
    if (hover && p.clicked) { Snd.play('ui_click'); return true; }
    return false;
  }
  voiceBar(x, y, w) {
    const n = this.voiceLevel(), c = this.ctx;
    this.r.plate(x, y, w + 60, 22);
    this.r.roundRect(x + 7, y + 6, w, 10, 5); c.fillStyle = 'rgba(43,38,89,0.16)'; c.fill();
    const fw = Math.max(0, w * clamp(n, 0, 1));
    if (fw > 2) {
      this.r.roundRect(x + 7, y + 6, fw, 10, Math.min(5, fw / 2));
      c.fillStyle = n < 0.45 ? UI.mint : n < 0.78 ? UI.amber : UI.coral; c.fill();
    }
    this.r.ink(['Still', 'Leise', 'Wuuu', 'Laut!'][n < 0.1 ? 0 : n < 0.3 ? 1 : n < 0.65 ? 2 : 3], x + w + 13, y + 6, 11, 'left', 42);
  }
  starRow(x, y, got, total, scale) {
    const s = 11 * (scale || 1);
    for (let i = 0; i < total; i++) this.r.star(x + i * (s + 3) + s / 2, y + s * 0.54, s * 0.56, i < got);
  }
  drawGame(dt) {
    const lv = this.level, n = this.voiceLevel(), V = VIEW;
    this.r.world(lv, this.cam, this.player, n, dt);
    this.voiceBar(V.l, V.t, 86);
    const k = lv.stars.length;
    if (k) {
      this.r.plate(V.r - k * 14 - 10, V.t, k * 14 + 10, 22);
      this.starRow(V.r - k * 14 - 4, V.t + 5, lv.stars.filter((s) => s.taken).length, k, 1);
    }
    this.r.text(lv.data.name, 240, V.t + 4, 13, '#ffffff', 'center');
    if (this.button(V.r - 32, V.t + 28, 32, 26, 'II', 13)) this.state = STATE.PAUSED;
    if (this.input.pressed('Escape') && this.state === STATE.PLAYING) this.state = STATE.PAUSED;
    if (this.input.pressed('KeyR') && this.state === STATE.PLAYING) this.respawn();
    if (this.msgTimer > 0) {
      this.ctx.globalAlpha = clamp(this.msgTimer, 0, 1);
      this.r.title(this.msg, 240, 60, 18);
      this.ctx.globalAlpha = 1;
    }
  }
  drawReady(dt) {
    this.readyT -= dt;
    this.r.title('WUUUU!', 240, 84, 38);
    this.r.plate(140, 128, 200, 24);
    this.r.ink('Sprich: Die Brücke steigt', 240, 134, 13, 'center');
    if (this.readyT <= 0 || this.input.pointer.clicked) { this.state = STATE.PLAYING; this.level.time = 0; }
  }
  drawPause() {
    const b = this.pauseCard('Levelauswahl');
    if (b === 1) this.state = STATE.PLAYING;
    if (b === 2) this.startLevel(this.levelIndex);
    if (b === 3) this.state = STATE.LEVEL_SELECT;
  }
  drawSuccess() {
    const d = this.completeData || { stars: 1, got: 0, total: 0, time: 0, deaths: 0 };
    const all = this.state === STATE.GAME_COMPLETE;
    this.r.dim(0.4);
    this.r.panel(110, 34, 260, 200);
    this.r.title(all ? 'Alle Level geschafft!' : 'Geschafft!', 240, 46, all ? 22 : 28);
    this.starRow(240 - 47, 80, d.stars, 3, 2.6);
    this.r.ink('Sterne ' + d.got + '/' + d.total + '  ·  Stürze ' + d.deaths + '  ·  ' + d.time.toFixed(1).replace('.', ',') + ' s', 240, 120, 12, 'center', 240);
    if (!all && this.button(135, 142, 210, 36, 'Nächstes Level', 17, 'go')) this.startLevel(Math.min(this.levelIndex + 1, LEVELS.length - 1));
    if (this.button(135, 188, 100, 30, 'Nochmal', 13)) this.startLevel(this.levelIndex);
    if (this.button(245, 188, 100, 30, 'Karte', 13)) this.state = STATE.LEVEL_SELECT;
  }

  /* --- Endlos ---------------------------------------------------------- */
  drawEndless(dt) {
    const n = this.voiceLevel(), V = VIEW;
    this.r.endless(this.scene, n, dt);
    this.voiceBar(V.l, V.t, clamp(44 - V.l, 36, 86));   // verdeckt das Farbschild oben links nicht
    this.r.plate(170, V.t, 140, 22);
    this.r.ink(this.scene.score + (this.scene.score === 1 ? ' Punkt' : ' Punkte') + '  ·  ' + UI.nice(this.scene.diff.name), 240, V.t + 5, 12, 'center', 130);
    // Leben als Reihe
    this.r.plate(V.r - 126, V.t, 126, 22);
    for (let i = 0; i < 10; i++) {
      const on = i < this.scene.lives;
      this.r.roundRect(V.r - 120 + i * 11.6, V.t + 6.5, 9, 9, 3);
      this.ctx.fillStyle = on ? UI.coral : 'rgba(43,38,89,0.16)';
      this.ctx.fill();
    }
    if (this.worldT > 0) {
      this.worldT -= dt;
      this.ctx.globalAlpha = clamp(this.worldT, 0, 1);
      const nm = (THEME_DEFS[this.scene.data.theme] || THEME_DEFS.wald).name;
      this.r.panel(110, 98, 260, 58);
      this.r.title(nm, 240, 107, 22);
      this.r.ink('Bringe jede Figur zur gleichen Farbe', 240, 135, 12, 'center', 240);
      this.ctx.globalAlpha = 1;
    }
    if (this.state === STATE.ENDLESS
      && (this.button(V.r - 32, V.t + 28, 32, 26, 'II', 13) || this.input.pressed('Escape'))) this.state = STATE.ENDLESS_PAUSED;
  }
  drawEndlessPause() {
    const b = this.pauseCard('Menü');
    if (b === 1) this.state = STATE.ENDLESS;
    if (b === 2) this.startEndless();
    if (b === 3) this.state = STATE.MENU;
  }
  drawEndlessOver() {
    this.r.dim(0.4);
    this.r.panel(130, 50, 220, 164);
    this.r.title('Runde vorbei', 240, 62, 24);
    this.r.ink('Punkte: ' + this.scene.score, 240, 96, 15, 'center');
    this.r.ink('Bestwert: ' + (Save.data.endlessBest || 0), 240, 114, 12, 'center');
    if (this.button(155, 134, 170, 32, 'Nochmal', 15, 'go')) this.state = STATE.ENDLESS_SETUP;
    if (this.button(155, 174, 170, 30, 'Menü', 13)) this.state = STATE.MENU;
  }
  saveScore() {
    const name = (this.nameBuf || 'TEAM').trim().slice(0, 12) || 'TEAM';
    Save.data.lastTeam = name;
    const list = Save.data.ranking || [];
    list.push({ name: name, score: this.scene.score, diff: this.scene.diff.name, world: (THEME_DEFS[this.scene.data.theme] || THEME_DEFS.wald).name });
    list.sort((a, b) => b.score - a.score);
    Save.data.ranking = list.slice(0, 10);
    Save.save();
    this.state = STATE.RANKING;
  }
  drawName(dt) {
    this.r.scene(0, false); this.r.t += dt;
    this.r.title('Runde vorbei', 240, 4, 22);
    this.r.ink('Punkte: ' + this.scene.score + '  ·  Falsch zugeordnet: ' + this.scene.wrong, 240, 32, 12, 'center');
    // Eingabefeld
    this.r.ink('Wie heißt euer Team?', 176, 55, 14, 'right');
    this.r.panel(186, 48, 200, 28, true);
    const caret = ((this.menuT * 2) | 0) % 2 ? '_' : ' ';
    this.r.ink((this.nameBuf || '') + caret, 286, 54, 17, 'center', 184);
    // Tastatur
    this.input.typed.forEach((ch) => {
      if (ch === '\b') this.nameBuf = this.nameBuf.slice(0, -1);
      else if (ch === '\n') { if (this.nameBuf.trim()) this.saveScore(); }
      else if (/[A-Za-z0-9 \-]/.test(ch) && this.nameBuf.length < 12) this.nameBuf += ch.toUpperCase();
    });
    const rows = ['ABCDEFGHIJ', 'KLMNOPQRST', 'UVWXYZ0123', '456789 -'];
    rows.forEach((row, ri) => {
      for (let i = 0; i < row.length; i++) {
        const x = 42 + i * 40, y = 86 + ri * 33;
        if (this.button(x, y, 36, 28, row[i] === ' ' ? '␣' : row[i], 15) && this.nameBuf.length < 12) this.nameBuf += row[i];
      }
    });
    if (this.button(42, 224, 120, 32, 'Löschen', 14)) this.nameBuf = this.nameBuf.slice(0, -1);
    if (this.button(298, 224, 140, 32, 'Fertig', 16, 'go') && this.nameBuf.trim()) this.saveScore();
  }
  drawEndlessSetup(dt) {
    this.menuBackdrop(dt);
    this.r.title('Endlos – wie schwer?', 240, 6, 24);
    const info = [
      ['Höchstens 3 Figuren. Wer die Etage', 'verfehlt, läuft zum Schacht zurück.'],
      ['Höchstens 4 Figuren. Wer die Etage', 'verfehlt, läuft ins falsche Haus.'],
      ['Bis zu 10 Figuren gleichzeitig.', 'Falsche Etage heißt falsches Haus.'],
      ['Bis zu 25 Figuren gleichzeitig.', 'Falsche Etage heißt falsches Haus.']
    ];
    DIFFS.forEach((d, i) => {
      const y = 42 + i * 44, sel = (this.diffKey || Save.data.diff || 'leicht') === d.key;
      this.r.panel(50, y, 380, 37, sel);
      if (this.button(56, y + 4, 140, 27, UI.nice(d.name), 14, sel ? 'on' : '')) { this.diffKey = d.key; Save.data.diff = d.key; Save.save(); }
      this.r.ink(info[i][0], 208, y + 6, 11, 'left', 214);
      this.r.ink(info[i][1], 208, y + 20, 11, 'left', 214);
    });
    if (this.button(165, 224, 150, 34, 'Los geht’s', 17, 'go')) {
      if (!Save.data.calib) this.beginCalibration(STATE.ENDLESS); else this.startEndless(this.diffKey || 'leicht');
    }
    this.backButton('Menü', STATE.MENU);
  }
  drawCredits(dt) {
    this.menuBackdrop(dt);
    this.r.title('Credits', 240, 6, 24);
    this.r.panel(60, 40, 360, 186);
    const L = [
      ['Grafik', 14, UI.mintDark],
      ['Platformer Graphics (Deluxe)', 13],
      ['von Kenney Vleugels – kenney.nl', 13],
      ['Lizenz: CC0, frei nutzbar, auch kommerziell', 11],
      ['Musik und Geräusche', 14, UI.mintDark],
      ['als Chiptune im Spiel erzeugt', 12],
      ['Sprachansagen', 14, UI.mintDark],
      ['Sprachausgabe des Browsers', 12],
      ['Schrift', 14, UI.mintDark],
      ['Gabarito, SIL Open Font License', 12]
    ];
    let y = 48;
    L.forEach((l) => { if (l[2] && y > 48) y += 3; this.r.ink(l[0], 240, y, l[1], 'center', 340, l[2]); y += l[1] + 3.6; });
    this.backButton('Menü', STATE.MENU);
  }
  drawRanking(dt) {
    this.menuBackdrop(dt);
    this.r.title('Rangliste Endlos', 240, 6, 24);
    const list = Save.data.ranking || [];
    if (!list.length) {
      this.r.panel(100, 96, 280, 44);
      this.r.ink('Noch keine Einträge – spiel eine Runde!', 240, 111, 14, 'center', 260);
    }
    list.slice(0, 8).forEach((e, i) => {
      const y = 38 + i * 24;
      this.r.plate(70, y, 340, 21);
      this.r.ink(String(i + 1) + '.', 82, y + 4, 13, 'left', 0, UI.mintDark);
      this.r.ink(e.name, 106, y + 4, 13, 'left', 120);
      this.r.ink(UI.nice(e.diff || '') + (e.world ? ' · ' + e.world : ''), 234, y + 5, 11, 'left', 130);
      this.r.ink(String(e.score), 398, y + 3, 14, 'right');
    });
    this.backButton('Menü', STATE.MENU);
    if (this.button(VIEW.r - 100, VIEW.b - 30, 100, 28, 'Spielen', 14, 'go')) this.state = STATE.ENDLESS_SETUP;
  }

  /* --- Menues ----------------------------------------------------------- */
  menuBackdrop(dt, withMark) {
    this.menuT += dt; this.r.t += dt;
    const k = 1 - Math.pow(0.002, dt);
    this.markN = lerp(this.markN || 0, this.voiceLevel(), k);
    return this.r.scene(this.markN, withMark);
  }
  drawMenu(dt) {
    const s = this.menuBackdrop(dt, true), V = VIEW;
    // Schriftzug an derselben Stelle wie im Startbildschirm
    const kS = V.h * 0.034, tS = Math.min(V.h * 0.17, V.w * 0.19), top = Math.max(V.y + V.h * 0.07, V.t);
    const bob = Math.sin(this.menuT * 2) * 1.5;
    this.r.ink('klickwinkel apps', 240, top, kS, 'center');
    this.r.title('WUUUU!', 240, top + kS * 1.3 + bob, tS);
    const low = top + kS * 1.3 + tS;
    const y = low + 8 + Math.max(0, (s.land - low - 134) / 2);
    this.r.ink('Sprich: Die Brücke steigt. Schweig: Sie fällt.', 240, y, 12, 'center');
    const f = ASSETS.frames(this.charKey).run;
    const other = CHARS[(CHARS.findIndex((c) => c.key === this.charKey) + 2) % CHARS.length].key;
    this.r.stand(f[((this.menuT * 14) | 0) % f.length], Math.min(s.figL, 74), s.land + 1, s.t * 1.35);
    this.r.stand(ASSETS.frames(other).idle[0], Math.max(s.figR, 406), s.land + 1, s.t * 1.35);
    if (this.button(98, y + 18, 138, 40, 'Abenteuer', 18, 'go', Save.totalStars() + ' von ' + LEVELS.length * 3 + ' Sternen')) {
      if (!Save.data.char) this.state = STATE.CHAR_SELECT;
      else if (!Save.data.calib) this.beginCalibration();
      else this.state = STATE.LEVEL_SELECT;
    }
    if (this.button(244, y + 18, 138, 40, 'Endlos', 18, 'go', 'Bestwert ' + (Save.data.endlessBest || 0))) this.state = STATE.ENDLESS_SETUP;
    if (this.button(98, y + 66, 90, 27, 'Figur', 13)) this.state = STATE.CHAR_SELECT;
    if (this.button(195, y + 66, 90, 27, 'Rangliste', 13)) this.state = STATE.RANKING;
    if (this.button(292, y + 66, 90, 27, 'Einstellungen', 13)) this.state = STATE.SETTINGS;
    if (this.button(V.r - 104, V.b - 26, 104, 24, 'Grafik: kenney.nl', 11)) this.state = STATE.CREDITS;
    this.voiceBar(V.l, V.b - 24, 70);
  }
  drawCharSelect(dt) {
    this.menuBackdrop(dt);
    this.r.title('Wer soll laufen?', 240, 6, 24);
    CHARS.forEach((c, i) => {
      const x = 65 + i * 120, y = 42, w = 110, h = 162;
      const p = this.input.pointer;
      const hover = p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h;
      const sel = this.charKey === c.key;
      this.r.panel(x, y, w, h, sel);
      const set = (hover || sel) ? ASSETS.frames(c.key).run : ASSETS.frames(c.key).idle;
      const img = set[((this.menuT * (hover || sel ? 14 : 4)) | 0) % set.length];
      this.r.stand(img, x + w / 2, y + 74 + Math.sin(this.menuT * 3 + i) * 2, 60);
      this.r.ink(UI.nice(c.name), x + w / 2, y + 84, 18, 'center');
      this.r.ink(c.blurb, x + w / 2, y + 106, 11, 'center', w - 12);
      this.r.roundRect(x + w / 2 - 24, y + 128, 48, 8, 4); this.ctx.fillStyle = c.color; this.ctx.fill();
      this.r.ink('Eigene Tür', x + w / 2, y + 141, 11, 'center');
      if (hover && p.clicked) {
        Snd.play('ui_click'); this.charKey = c.key; this.player = new Player(c.key);
        Save.data.char = c.key; Save.save();
      }
    });
    if (this.button(165, 222, 150, 34, 'Weiter', 17, 'go')) {
      if (!Save.data.calib) this.beginCalibration(); else this.state = STATE.LEVEL_SELECT;
    }
    this.backButton('Menü', STATE.MENU);
  }
  // next: wohin es nach dem Einmessen geht (Levelauswahl, Endlosrunde, Einstellungen)
  beginCalibration(next) {
    this.state = STATE.MIC_SETUP;
    const cal = this.calib = { step: 0, timer: 0, hold: 0, samples: [], failed: false, next: next || STATE.LEVEL_SELECT };
    Snd.ensure(); Snd.quiet = true;
    this.voice.start().then((ok) => {
      if (this.calib !== cal || this.state !== STATE.MIC_SETUP) return;
      if (!ok) cal.failed = true;
      else { cal.step = 1; cal.timer = 2.2; cal.hold = 0.5; this.say('Sei kurz ganz still.'); }
    });
  }
  leaveCalibration() {
    Snd.quiet = false;
    if (this.calib.next === STATE.ENDLESS) this.startEndless(this.diffKey);
    else this.state = this.calib.next;
  }
  drawMicSetup(dt) {
    this.menuBackdrop(dt);
    const cal = this.calib;
    this.r.panel(70, 34, 340, 196);
    this.r.title('Mikrofon einstellen', 240, 45, 22);
    if (cal.failed) {
      this.r.ink('Ich kann dein Mikrofon nicht hören.', 240, 84, 15, 'center', 320);
      if (this.button(90, 112, 145, 36, 'Mikro erlauben', 15, 'go')) this.beginCalibration(cal.next);
      if (this.button(245, 112, 145, 36, 'Ohne Mikro spielen', 14)) this.leaveCalibration();
      this.r.ink('Ersatz: Finger halten oder Leertaste', 240, 166, 12, 'center', 320);
      return;
    }
    this.r.mark(240, 158, 46, this.voiceLevel());
    if (cal.step === 1 || cal.step === 2) {
      // Erst messen, wenn die Ansage vorbei ist, sonst hört das Mikrofon sie mit
      if (cal.hold > 0 || Snd.talking(3500)) cal.hold -= dt; else cal.timer -= dt;
      if (cal.timer < 1.6) cal.samples.push(this.voice.raw);
      this.r.ink(cal.step === 1 ? 'Sei kurz ganz still …' : 'Jetzt dein lautestes WUUUU!', 240, 88, 17, 'center', 320);
      const p = clamp(1 - cal.timer / 2.2, 0, 1);
      this.r.roundRect(120, 122, 240, 14, 7); this.ctx.fillStyle = 'rgba(43,38,89,0.16)'; this.ctx.fill();
      if (p > 0.03) { this.r.roundRect(120, 122, 240 * p, 14, Math.min(7, 120 * p)); this.ctx.fillStyle = UI.mint; this.ctx.fill(); }
      if (cal.timer <= 0) {
        const arr = cal.samples.slice().sort((a, b) => a - b);
        const val = arr.length ? arr[Math.floor(arr.length * (cal.step === 1 ? 0.8 : 0.75))] : 0;
        if (cal.step === 1) {
          this.voice.noiseFloor = clamp(val + 0.006, 0.006, 0.12);
          cal.step = 2; cal.timer = 2.2; cal.hold = 0.5; cal.samples = [];
          this.say('Jetzt mach dein lautestes Wuuu!');
        } else {
          this.voice.maximumReference = Math.max(this.voice.noiseFloor + 0.04, val * 0.85);
          Save.data.calib = { n: this.voice.noiseFloor, m: this.voice.maximumReference };
          Save.save(); cal.step = 3; Snd.quiet = false;
        }
      }
    } else if (cal.step === 3) {
      this.r.ink('Fertig! ' + ['Still', 'Leises Wuuu', 'Wuuu', 'Lautes Wuuu!'][this.voice.band()], 240, 82, 18, 'center');
      if (this.button(155, 110, 170, 36, cal.next === STATE.SETTINGS ? 'Fertig' : 'Los geht’s', 17, 'go')) this.leaveCalibration();
    } else {
      this.r.ink('Mikrofon wird gestartet …', 240, 86, 15, 'center');
      if (this.button(155, 112, 170, 34, 'Überspringen', 14)) this.leaveCalibration();
    }
  }
  drawLevelSelect(dt) {
    this.menuBackdrop(dt);
    this.r.title('Abenteuer', 240, 4, 19);
    WORLDS.forEach((wld, wi) => {
      const y = 28 + wi * 41;
      const T = THEME_DEFS[wld.key];
      this.r.panel(20, y, 118, 34);
      this.r.roundRect(27, y + 8, 7, 18, 3.5); this.ctx.fillStyle = T.band; this.ctx.fill();
      this.r.ink(T.name, 41, y + 10, 14, 'left', 92);
      for (let k = 0; k < 4; k++) {
        const i = wld.from + k, x = 146 + k * 79;
        const unlocked = i < Save.data.unlocked;
        const stars = Save.data.stars[i + 1] || 0;
        const p = this.input.pointer;
        const hover = unlocked && p.x >= x && p.x <= x + 73 && p.y >= y && p.y <= y + 34;
        this.ctx.globalAlpha = unlocked ? 1 : 0.6;
        this.r.panel(x, y, 73, 34, hover);
        this.r.ink(unlocked ? LEVELS[i].name : 'Noch zu', x + 36.5, y + 4, 10, 'center', 66);
        this.r.ink(String(i + 1), x + 8, y + 16, 15, 'left', 0, UI.mintDark);
        this.ctx.globalAlpha = 1;
        if (unlocked) this.starRow(x + 28, y + 18, stars, 3, 1);
        if (hover && p.clicked) { Snd.play('ui_click'); this.startLevel(i); }
      }
    });
    this.backButton('Menü', STATE.MENU);
    if (this.button(VIEW.r - 76, VIEW.b - 26, 76, 24, 'Endlos', 13)) this.state = STATE.ENDLESS_SETUP;
  }
  drawSettings(dt) {
    this.menuBackdrop(dt);
    this.r.title('Einstellungen', 240, 6, 24);
    this.r.panel(20, 40, 440, 180);
    const S = Snd.settings;
    const step = (y, label, value, change) => {
      this.r.ink(label, 34, y + 7, 13, 'left', 92);
      if (this.button(130, y, 28, 26, '–', 16)) change(-1);
      this.r.ink(value, 183, y + 7, 13, 'center', 46);
      if (this.button(208, y, 28, 26, '+', 16)) change(1);
    };
    const toggle = (y, label, key) => {
      this.r.ink(label, 262, y + 7, 13, 'left', 110);
      if (this.button(382, y, 64, 26, S[key] ? 'An' : 'Aus', 13, S[key] ? 'on' : '')) S[key] = !S[key];
    };
    step(52, 'Empfindlich', String(Math.round(CONFIG.voice.sensitivity * 64)), (d) => this.voice.setSensitivity(CONFIG.voice.sensitivity + d * 0.1));
    step(88, 'Lautstärke', Math.round(S.volume * 100) + '%', (d) => { S.volume = clamp(S.volume + d * 0.1, 0, 1); if (Snd.master) Snd.master.gain.value = S.volume; });
    const ci = CHARS.findIndex((c) => c.key === this.charKey);
    step(124, 'Figur', UI.nice(CHARS[ci].name), (d) => { this.charKey = CHARS[(ci + CHARS.length + d) % CHARS.length].key; this.player = new Player(this.charKey); Save.data.char = this.charKey; Save.save(); });
    toggle(52, 'Musik', 'music'); toggle(88, 'Geräusche', 'sfx'); toggle(124, 'Sprachansagen', 'speech');
    this.ctx.fillStyle = 'rgba(43,38,89,0.12)'; this.ctx.fillRect(34, 162, 412, 1.4);
    this.r.ink('Mikrofon', 34, 182, 13, 'left');
    this.voiceBar(100, 177, 80);
    if (this.button(256, 175, 92, 28, 'Neu messen', 13)) this.beginCalibration(STATE.SETTINGS);
    if (this.button(354, 175, 92, 28, this.voice.active ? 'Mikro läuft' : 'Mikro an', 13, this.voice.active ? 'on' : '')) { Snd.ensure(); this.voice.start(); }
    if (this.button(VIEW.r - 76, VIEW.b - 30, 76, 28, 'Credits', 13)) this.state = STATE.CREDITS;
    this.backButton('Zurück', STATE.MENU);
    // jede Änderung sofort sichern, egal wie man die Seite verlässt
    if (this.input.pointer.clicked) {
      Save.data.settings = Snd.settings; Save.data.sensitivity = CONFIG.voice.sensitivity; Save.save();
    }
    if (UI.keys) this.r.text('Leertaste = Stimme  ·  R = Neustart  ·  Esc = Pause', 240, 240, 11, '#ffffff', 'center');
  }
  drawDebug() {
    const c = this.ctx;
    c.fillStyle = 'rgba(0,0,0,0.65)'; c.fillRect(0, 0, 158, 112);
    const L = ['FPS ' + this.fps.toFixed(0), 'rawVolume ' + this.voice.raw.toFixed(4),
      'noiseFloor ' + this.voice.noiseFloor.toFixed(4), 'maxRef ' + this.voice.maximumReference.toFixed(4),
      'normalized ' + this.voice.normalized.toFixed(3), 'sens ' + Math.round(CONFIG.voice.sensitivity * 64),
      'player ' + (this.player.x | 0) + ',' + (this.player.y | 0), 'state ' + this.state];
    if (this.level && this.level.bridges[0]) L.push('bridge1 y' + this.level.bridges[0].y.toFixed(0) + ' ziel' + this.level.bridges[0].crossY);
    L.forEach((s, i) => this.r.text(s, 4, 3 + i * 11, 8, '#9fff9f', 'left', false));
    if (this.button(4, 114, 30, 16, '-s', 9)) this.voice.setSensitivity(CONFIG.voice.sensitivity - 0.1);
    if (this.button(38, 114, 30, 16, '+s', 9)) this.voice.setSensitivity(CONFIG.voice.sensitivity + 0.1);
  }
  // gemeinsames Pausenfenster; liefert 0 = nichts, 1..3 = Knopf
  pauseCard(third) {
    this.r.dim(0.45);
    this.r.panel(135, 44, 210, 180);
    this.r.title('Pause', 240, 56, 26);
    if (this.button(155, 94, 170, 34, 'Weiter', 16, 'go')) return 1;
    if (this.button(155, 136, 170, 32, 'Neu starten', 14)) return 2;
    if (this.button(155, 176, 170, 32, third, 14)) return 3;
    return this.input.pressed('Escape') ? 1 : 0;
  }
  backButton(label, state) {
    if (this.button(VIEW.l, VIEW.b - 30, 76, 28, label, 13)) { this.state = state; return true; }
    return false;
  }
}

/* ------------------- 17. SELBSTTEST ------------------------------------- */
function runSelfTest(game) {
  const res = [];
  const ok = (n, c) => { res.push((c ? 'OK   ' : 'FEHLT') + ' \u00b7 ' + n); return c; };
  ok('Canvas + Kontext', !!game.ctx);
  const missing = MANIFEST.filter((k) => !IMG[k] || !IMG[k].width);
  ok('Alle ' + MANIFEST.length + ' Grafiken geladen' + (missing.length ? ' (fehlt: ' + missing.slice(0, 4).join(', ') + ')' : ''), missing.length === 0);
  ok('Drei Figuren mit Laufzyklus', CHARS.every((c) => ASSETS.frames(c.key).run.length === 11));
  ok('Sechs Umgebungen', Object.keys(THEME_DEFS).length === 6);
  ok('Level geladen', LEVELS.length >= 20);
  let valid = true, themes = {};
  LEVELS.forEach((l) => {
    if (!l.spawn || !l.goal || !l.ground.length || !l.bridges.length) valid = false;
    if (!THEME_DEFS[l.theme]) valid = false;
    themes[l.theme] = true;
    l.bridges.forEach((b) => {
      if (b.n < 0.15 || b.n > 0.9 || b.high < 30) valid = false;
      const gin = l.ground.find((g) => Math.abs(g.x + g.w - (b.x - 18)) < 1);
      if (!gin || gin.y !== b.crossY) valid = false;
    });
  });
  ok('Levelstruktur gültig', valid);
  ok('Fünf Umgebungen im Abenteuer, sechste im Endlosmodus', Object.keys(themes).length === 5);
  ok('Endlos-Modus aufgebaut', (function () {
    const s = new EndlessScene('wald');
    return s.slabs.length === 8 && s.houses.length === CHARS.length * 2 && !!s.bridge;
  })());
  ok('VoiceController-API', ['start', 'stop', 'getRawVolume', 'getNormalizedVolume', 'isSpeaking', 'setSensitivity', 'setNoiseGate'].every((m) => typeof game.voice[m] === 'function'));
  ok('Mikrofon verfügbar', game.voice.supported);
  ok('Ersatzsteuerung (Touch/Leertaste)', typeof game.input.fallbackLevel === 'function');
  ok('Speichern möglich', (function () { try { localStorage.setItem('t', '1'); localStorage.removeItem('t'); return true; } catch (e) { return false; } })());
  console.log('%cWUUUU! Selbsttest', 'font-weight:bold');
  res.forEach((r) => console.log(r));
  return res;
}

/* ------------------- 18. BOOT -------------------------------------------- */
(function boot() {
  const canvas = document.getElementById('game');
  const S = CONFIG.game.scale;
  const ctx = canvas.getContext('2d');

  function resize() {
    const W = CONFIG.game.W, H = CONFIG.game.H, box = canvas.parentElement.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const k = Math.min(box.width / W, box.height / H);      // Bühne passt immer ganz hinein
    VIEW.w = box.width / k; VIEW.h = box.height / k;
    VIEW.x = (W - VIEW.w) / 2; VIEW.y = (H - VIEW.h) / 2;
    const cs = getComputedStyle(document.getElementById('safe'));
    const pad = (side) => Math.max(8, 4 + (parseFloat(cs['padding' + side]) || 0) / k);
    VIEW.l = VIEW.x + pad('Left'); VIEW.r = VIEW.x + VIEW.w - pad('Right');
    VIEW.t = VIEW.y + pad('Top'); VIEW.b = VIEW.y + VIEW.h - pad('Bottom');
    const cw = Math.round(VIEW.w * S), ch = Math.round(VIEW.h * S);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    ctx.imageSmoothingEnabled = true;
    if (ctx.imageSmoothingQuality) ctx.imageSmoothingQuality = 'high';
    const rot = document.getElementById('rotate');
    if (rot) rot.style.display = (box.height > box.width * 1.25) ? 'flex' : 'none';
    // Größe geändert heißt Bild gelöscht: gleich neu zeichnen, damit nichts blitzt
    if (window.WUUU) {
      const g = window.WUUU.game;
      if (g.level) g.cam.snap(g.player, g.level);
      g.draw(0);
    }
  }
  addEventListener('resize', resize);
  addEventListener('orientationchange', () => setTimeout(resize, 200));
  resize();

  // Den Ladebalken zeigt der Startbildschirm; hier nur Bilder und Schrift abwarten
  const font = document.fonts ? Promise.race([document.fonts.load('800 20px Gabarito'), new Promise((ok) => setTimeout(ok, 3000))]).catch(() => { }) : Promise.resolve();
  loadImages(() => { }, () => font.then(() => {
    const game = new Game(canvas);
    document.addEventListener('visibilitychange', () => game.onVisibility());
    window.WUUU = { game: game, CONFIG: CONFIG, LEVELS: LEVELS, IMG: IMG, CHARS: CHARS, THEMES: THEME_DEFS, selfTest: () => runSelfTest(game) };
    const unlock = () => Snd.ensure();
    addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
    runSelfTest(game);
    requestAnimationFrame((t) => { game.last = t; game.loop(t); });
  }));
})();
