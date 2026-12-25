/* Pappbrille (Cardboard): Bild für zwei Augen, Umsehen durch Kopfdrehen, Steuerung mit der einen Taste der Brille.
   Taste halten = vorwärts laufen (Auto: Gas), kurz tippen = springen / schießen / anklicken, wohin man schaut.
   Ohne Taste: nach unten schauen schaltet Laufen an oder aus, nach oben schauen springt.
   Die Rechnung für die Lage des Handys stammt aus three.js r133 DeviceOrientationControls (MIT). */
import * as THREE from 'three';
import { Settings } from './store.js';
import { heightAt } from './world.js';

const V3 = THREE.Vector3, Z = new V3(0, 0, 1), q1 = new THREE.Quaternion(-Math.sqrt(.5), 0, 0, Math.sqrt(.5)), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), eu = new THREE.Euler(), tv = new V3();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), R2 = Math.PI / 180, PX_MM = 6.2;
const angle = () => ((screen.orientation && screen.orientation.angle) ?? window.orientation ?? 0) * R2;
const portrait = () => innerHeight > innerWidth * 1.05;

/** Muss direkt im Tipp-Ereignis aufgerufen werden (iOS fragt sonst nicht nach). */
export function askSensor() { const D = window.DeviceOrientationEvent; if (D && typeof D.requestPermission === 'function') return D.requestPermission().catch(() => 'denied'); return Promise.resolve('granted'); }
export const vrOpts = () => ({ taste: Settings.get('vrTaste', true), ipd: Settings.get('vrIpd', 64) });
export function vrCard(R, msg = '') {
  const o = vrOpts(); R.state = 'pause'; R.input.release();
  R.card(`<h2>Pappbrille</h2>${msg ? `<p class="bad">${msg}</p>` : ''}<p>Halte das Handy quer und stecke es nach dem Countdown in die Brille.</p>
  <div class="two"><button class="btn${o.taste ? ' pri' : ''}" data-r="vrt" data-v="1">Mit Taste</button><button class="btn${o.taste ? '' : ' pri'}" data-r="vrt" data-v="0">Ohne Taste</button></div>
  <p class="vrh">${o.taste ? 'Taste halten: laufen · kurz drücken: springen oder schießen' : 'Nach unten schauen: laufen an/aus · nach oben schauen: springen'}</p>
  <div class="two"><button class="btn" data-r="vri" data-v="-2" aria-label="Augen näher">−</button><span class="vri">Augenabstand ${o.ipd} mm</span><button class="btn" data-r="vri" data-v="2" aria-label="Augen weiter">+</button></div>
  <button class="btn pri" data-r="vrgo">Brille starten</button><button class="btn" data-r="go">Ohne Brille weiter</button>`);
}

export class VR {
  constructor(R) {
    this.R = R; const o = vrOpts(); this.taste = o.taste; this.ipd = o.ipd; this.q = new THREE.Quaternion(); this.sensor = false; this.man = { y: 0, p: 0 }; this.off = 0; this.base = R.camYaw || 0; this.walk = false; this.hold = 0; this.after = 0; this.down = null; this.lookT = 0; this.upT = 0; this.vpos = null;
    this.eyes = [new THREE.PerspectiveCamera(), new THREE.PerspectiveCamera()]; const v = R.view; this.fov0 = R.cam.fov; this.shadow0 = v.r.shadowMap.autoUpdate; v.r.shadowMap.autoUpdate = false;
    this.ab = new AbortController(); const s = { signal: this.ab.signal };
    addEventListener('deviceorientation', e => { if (e.alpha == null && e.beta == null) return; this.sensor = true; eu.set((e.beta || 0) * R2, (e.alpha || 0) * R2, -(e.gamma || 0) * R2, 'YXZ'); this.q.setFromEuler(eu).multiply(q1).multiply(qa.setFromAxisAngle(Z, -angle())); }, s);
    addEventListener('resize', () => this.orient(), s); if (screen.orientation) screen.orientation.addEventListener('change', () => this.orient(), s);
    /* eigene Fläche über allem: fängt die Taste der Brille */
    const ov = this.ov = document.createElement('div'); ov.className = 'rt-vr'; ov.innerHTML = '<button class="rt-vrx" data-r="vrx">Brille aus</button><div class="rt-vrc"></div>'; R.ui.insertBefore(ov, R.cardEl); this.cd = ov.querySelector('.rt-vrc');
    ov.addEventListener('pointerdown', e => { if (e.target.closest('[data-r]') || R.state !== 'play') return; e.preventDefault(); this.down = { t: performance.now(), x: e.clientX, y: e.clientY, m: e.pointerType === 'mouse', drag: false }; try { ov.setPointerCapture(e.pointerId); } catch (x) { } }, s);
    ov.addEventListener('pointermove', e => { const d = this.down; if (!d || !d.m || this.sensor) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (Math.hypot(dx, dy) > 3) d.drag = true; this.man.y -= dx * .005; this.man.p = clamp(this.man.p - dy * .005, -1.4, 1.4); d.x = e.clientX; d.y = e.clientY; }, s);
    const up = () => { const d = this.down; this.down = null; if (!d) return; if (!d.drag && performance.now() - d.t < 250) this.action(); else this.after = .35; };
    ov.addEventListener('pointerup', up, s); ov.addEventListener('pointercancel', up, s);
    /* Bildschirm wach halten */
    try { navigator.wakeLock && navigator.wakeLock.request('screen').then(l => { this.lock = l; }).catch(() => { }); } catch (e) { }
    document.body.classList.add('vr-on'); R.ui.classList.add('vr');
    if (R.player && R.mode !== 'car') { this.hid0 = R.hidden; R.hidden = R.player; if (R.player.node) R.player.node.visible = false; }
    this.hudInit(); this.size(); this.countdown();
  }
  get on() { return !this.gone; }
  /* ---- Ausrichtung ---- */
  head() { if (this.sensor) return qb.copy(this.q); return qb.setFromEuler(eu.set(this.man.p, this.man.y, 0, 'YXZ')); }
  recenter() { eu.setFromQuaternion(this.head(), 'YXZ'); this.off = -eu.y; const R = this.R; this.base = R.mode === 'car' ? 0 : R.camYaw; }
  countdown() {
    const R = this.R; if (portrait()) return this.orient(); R.state = 'pause'; this.wait = true; let n = 3; const tick = () => { if (this.gone) return; if (n > 0) { this.cd.innerHTML = `<b>${n}</b><span>Handy jetzt in die Brille stecken</span>`; this.cd.classList.add('on'); n--; this.cdT = setTimeout(tick, 1000); } else { this.cd.classList.remove('on'); this.wait = false; this.recenter(); R.state = 'play'; R.last = performance.now(); if (matchMedia('(pointer:coarse)').matches) setTimeout(() => { if (!this.sensor && !this.gone) { this.note = 'Kein Bewegungssensor gefunden'; this.hk = ''; } }, 1500); } };
    clearTimeout(this.cdT); tick();
  }
  orient() { if (this.gone) return; this.size(); const R = this.R; if (portrait()) { clearTimeout(this.cdT); this.wait = false; this.cd.classList.remove('on'); if (R.state === 'play' || R.state === 'pause') { R.state = 'play'; R.pause(); } } }
  resumed() { if (!this.gone) this.countdown(); }
  /* ---- Taste ---- */
  action() {
    const R = this.R, I = R.input, c = R.view.r.domElement.getBoundingClientRect(), hit = R.tap(c.width / 2, c.height / 2);
    if (hit && hit.hats && hit.hats.some(h => h.type === 'e_click')) return;
    if (R.mode === 'fps' || R.mode === 'plane' || R.mode === 'heli' || R.mode === 'ship' || R.mode === 'space') this.press('fire', .12); else if (R.mode === 'jump') this.press('jump', .25); else if (R.mode === 'tier') this.press('fire', .12); else if (R.mode === 'car') this.press('jump', .5);
    void I;
  }
  press(b, t) { const I = this.R.input; I.tap.add(b); I.btn[b] = true; clearTimeout(this['t' + b]); this['t' + b] = setTimeout(() => { I.btn[b] = false; }, t * 1000); }
  /* ---- je Bild: Kopf, Laufen, Kamera ---- */
  camera(dt) {
    const R = this.R, I = R.input, c = R.cam, e = R.player, h = qa.setFromAxisAngle(tv.set(0, 1, 0), this.off).multiply(this.head());
    eu.setFromQuaternion(h, 'YXZ'); const rel = eu.y, pitch = eu.x;
    /* Laufen */
    if (this.taste) { if (this.down && !this.down.drag && performance.now() - this.down.t > 250) this.hold = 1; else if (!this.down) this.hold = 0; this.after = Math.max(0, this.after - dt); }
    else if (R.state === 'play' && !this.wait) { if (pitch < -.6) { if ((this.lookT += dt) > .8 && !this.lookLock) { this.walk = !this.walk; this.lookLock = true; R.sound && R.sound('click'); } } else { this.lookT = 0; if (pitch > -.4) this.lookLock = false; } if (pitch > .45) { if ((this.upT += dt) > .25 && !this.upLock) { this.upLock = true; this.action(); } } else { this.upT = 0; if (pitch < .3) this.upLock = false; } }
    const go = R.state === 'play' && (this.taste ? (this.hold || this.after > 0) : this.walk); I.joy.y = go ? 1 : 0; I.joy.x = 0; R.vrAim = { rel, pitch, go };
    if ((R.mode === 'plane' || R.mode === 'space' || R.mode === 'ship') && e) { c.quaternion.setFromAxisAngle(tv.set(0, 1, 0), e.yaw + Math.PI).multiply(h); c.position.set(e.pos.x, e.pos.y + Math.min(e.half.y * 2 * e.size * .95, R.mode === 'ship' ? 4 : 1e9), e.pos.z); eu.setFromQuaternion(c.quaternion, 'YXZ'); R.camYaw = eu.y; }
    else if (R.mode === 'car' && e) { I.joy.x = go ? -clamp(rel / .55, -1, 1) : 0; c.quaternion.setFromAxisAngle(tv.set(0, 1, 0), e.yaw + Math.PI).multiply(h); c.position.set(e.pos.x, e.pos.y + e.half.y * 2 * e.size + .35, e.pos.z); eu.setFromQuaternion(c.quaternion, 'YXZ'); R.camYaw = eu.y; }
    else {
      c.quaternion.setFromAxisAngle(tv.set(0, 1, 0), this.base).multiply(h); eu.setFromQuaternion(c.quaternion, 'YXZ'); R.camYaw = eu.y; R.camPitch = eu.x;
      if (e && R.mode !== 'strat' && R.mode !== 'none') { const eh = e.half.y * 2 * e.size * (R.mode === 'heli' ? 1 : .9); c.position.set(e.pos.x, e.pos.y + eh, e.pos.z); }
      else { /* Besucher in Welten ohne Spielfigur */ const a = R.W.area; if (!this.vpos) { const L = R.look || new V3(a.x0 + a.w / 2, 0, a.z0 + a.d / 2); this.vpos = new V3(L.x, 0, L.z); } if (go) { this.vpos.x -= Math.sin(R.camYaw) * 4 * dt; this.vpos.z -= Math.cos(R.camYaw) * 4 * dt; } this.vpos.x = clamp(this.vpos.x, a.x0, a.x0 + a.w); this.vpos.z = clamp(this.vpos.z, a.z0, a.z0 + a.d); I.joy.y = 0; c.position.set(this.vpos.x, heightAt(R.W, this.vpos.x, this.vpos.z) + 1.6, this.vpos.z); }
    }
    if (e && R.hidden === e && e.node) e.node.visible = false; R.view.sunAt(c.position, 32);
    if (R.state === 'end' && !this.endT) this.endT = setTimeout(() => this.close(), 3500);
  }
  /* ---- Bild für zwei Augen ---- */
  size() { const v = this.R.view, el = v.r.domElement, w = el.clientWidth, h = el.clientHeight, touch = matchMedia('(pointer:coarse)').matches, d = touch ? Math.min(w / 2, this.ipd * PX_MM) : w / 2; this.vp = { w, h, d, vw: Math.min(d, w - d) }; }
  render() {
    const R = this.R, v = R.view, r = v.r, c = R.cam; if (this.R.state !== 'play' || this.wait) this.camera(0);
    const { w, h, d, vw } = this.vp; if (!w) return this.size(); c.fov = 80; c.aspect = vw / h; c.updateProjectionMatrix(); const wl = v.uw.linie(c); c.position.y += wl; c.updateMatrixWorld(true); v.sky.position.copy(c.position); if (v.water) v.waterU.uC.value.set(Math.round(c.position.x), Math.round(c.position.z)); v.uw.frame(c); this.hudDraw();
    r.shadowMap.needsUpdate = true; r.setScissorTest(true); r.setScissor(0, 0, w, h); r.setViewport(0, 0, w, h); r.setClearColor(0x000000, 1); r.clear();
    for (let i = 0; i < 2; i++) { const E = this.eyes[i], cx = w / 2 + (i ? d / 2 : -d / 2); E.copy(c, false); E.matrixWorld.copy(c.matrixWorld); E.matrixWorld.multiply(new THREE.Matrix4().makeTranslation((i ? 1 : -1) * .032, 0, 0)); E.matrixWorldInverse.copy(E.matrixWorld).invert(); E.matrixAutoUpdate = false; E.matrixWorldAutoUpdate = false; E.projectionMatrix.copy(c.projectionMatrix); E.projectionMatrixInverse.copy(c.projectionMatrixInverse); r.setViewport(cx - vw / 2, 0, vw, h); r.setScissor(cx - vw / 2, 0, vw, h); r.render(v.scene, E); r.shadowMap.needsUpdate = false; }
    r.setScissorTest(false); r.setViewport(0, 0, w, h); v.dirty = false; c.position.y -= wl; this.frames = (this.frames || 0) + 1;
  }
  /* ---- Anzeige im Bild (für beide Augen) ---- */
  hudInit() { const cv = this.hc = document.createElement('canvas'); cv.width = 640; cv.height = 480; this.ht = new THREE.CanvasTexture(cv); this.ht.colorSpace = THREE.SRGBColorSpace; const m = this.hm = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), new THREE.MeshBasicMaterial({ map: this.ht, transparent: true, depthTest: false, depthWrite: false, fog: false })); m.position.set(0, 0, -1.5); m.renderOrder = 999; m.frustumCulled = false; this.R.cam.add(m); if (!this.R.cam.parent) this.R.view.scene.add(this.R.cam); this.hk = ''; }
  hudDraw() {
    const R = this.R, txt = el => { if (!el) return ''; const t = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const v = w.currentNode.nodeValue.trim(); if (v) t.push(v); } return t.join('  '); }, card = R.cardEl && R.cardEl.classList.contains('on') ? txt(R.cardEl.querySelector('h2')) : '', title = R.tt && R.tt.classList.contains('on') ? txt(R.tt) : '', says = txt(R.sayBox), info = [txt(R.hl), txt(R.hm)].filter(Boolean).join('   ');
    const msg = card || title || says || this.note || '', walk = !this.taste && this.walk, k = [msg, info, walk, this.wait].join('|'); if (k === this.hk) return; this.hk = k;
    const x = this.hc.getContext('2d'), W = 640, H = 480; x.clearRect(0, 0, W, H); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    const line = (t, y, s) => { x.font = `800 ${s}px Gabarito,system-ui,sans-serif`; x.lineWidth = s / 4; x.strokeStyle = 'rgba(43,38,89,.9)'; x.strokeText(t, W / 2, y, W - 40); x.fillStyle = '#fff'; x.fillText(t, W / 2, y, W - 40); };
    x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 4; x.beginPath(); x.arc(W / 2, H / 2, 9, 0, 7); x.stroke(); x.strokeStyle = 'rgba(43,38,89,.6)'; x.lineWidth = 2; x.beginPath(); x.arc(W / 2, H / 2, 12, 0, 7); x.stroke();
    if (msg) line(msg.slice(0, 40), H * .3, 38); if (info) line(info.slice(0, 44), H * .8, 34); if (walk) line('Laufen', H * .64, 30);
    this.ht.needsUpdate = true;
  }
  close() {
    if (this.gone) return; this.gone = true; const R = this.R, v = R.view; clearTimeout(this.cdT); clearTimeout(this.endT); this.ab.abort(); this.ov.remove(); if (this.lock) this.lock.release().catch(() => { });
    R.cam.remove(this.hm); this.hm.geometry.dispose(); this.hm.material.dispose(); this.ht.dispose(); v.r.shadowMap.autoUpdate = this.shadow0; v.r.setScissorTest(false);
    R.cam.fov = this.fov0; R.cam.aspect = v.r.domElement.clientWidth / Math.max(1, v.r.domElement.clientHeight); R.cam.updateProjectionMatrix();
    if (this.hid0 !== undefined || R.hidden === R.player) { R.hidden = this.hid0 ?? null; if (R.player && R.player.node && R.player.vis && R.hidden !== R.player) R.player.node.visible = true; }
    R.input.joy.y = R.input.joy.x = 0; document.body.classList.remove('vr-on'); R.ui.classList.remove('vr'); R.vr = null; R.camSnap = true; if (R.mode === 'jump') R.camYaw = (R.player ? R.player.yaw : 0) + Math.PI;
    if (this.wait && R.state === 'pause') { R.state = 'play'; R.last = performance.now(); }
  }
}
