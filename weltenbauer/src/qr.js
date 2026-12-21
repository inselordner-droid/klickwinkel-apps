/* 3D WELTENBAUER · QR-Codes zeigen und mit der Kamera lesen.
   Erzeugen: qrcode-generator (MIT, Kazuhiko Arase). Lesen: jsQR (Apache-2.0, Cosmo Wolfe), nur bei Bedarf geladen. */
import qrcode from 'qrcode-generator';

/* QR-Code als SVG (schwarz auf weiß, mit Rand) */
export function qrSvg(text) {
  const q = qrcode(0, 'L'); q.addData(text, 'Byte'); q.make(); const n = q.getModuleCount(), m = 4; let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + m} ${y + m}h1v1h-1z`;
  return `<svg class="qr" viewBox="0 0 ${n + m * 2} ${n + m * 2}" shape-rendering="crispEdges" role="img" aria-label="QR-Code"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}

/* Kamera öffnen. Gibt { video, stop } zurück oder wirft einen Fehler mit deutscher Meldung. */
export async function camera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Dieser Browser kann die Kamera hier nicht benutzen.');
  let s; try { s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }); } catch (e) { throw new Error(e && e.name === 'NotAllowedError' ? 'Die Kamera ist nicht erlaubt. Erlaube sie in den Einstellungen oder füge den Code als Text ein.' : 'Keine Kamera gefunden. Füge den Code als Text ein.'); }
  const v = document.createElement('video'); v.playsInline = true; v.muted = true; v.setAttribute('playsinline', ''); v.srcObject = s; await v.play().catch(() => { });
  return { video: v, stream: s, stop() { s.getTracks().forEach(t => t.stop()); v.srcObject = null; } };
}

/* QR-Codes im Kamerabild suchen, bis found(text) true zurückgibt oder stop() gerufen wird */
export function scan(video, found) {
  let on = true, jsQR = null, det = null; const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
  try { if ('BarcodeDetector' in globalThis) det = new globalThis.BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { det = null; }
  const tick = async () => {
    if (!on) return; try {
      if (video.readyState >= 2 && video.videoWidth) {
        let t = null; if (det) { try { const r = await det.detect(video); if (r.length) t = r[0].rawValue; } catch (e) { det = null; } }
        if (!det && t == null) { if (!jsQR) jsQR = (await import('jsqr')).default; const k = Math.min(1, 800 / Math.max(video.videoWidth, video.videoHeight)); c.width = Math.round(video.videoWidth * k); c.height = Math.round(video.videoHeight * k); x.drawImage(video, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height), r = jsQR(d.data, c.width, c.height, { inversionAttempts: 'attemptBoth' }); if (r) t = r.data; }
        if (t && on && found(t)) { on = false; return; }
      }
    } catch (e) { /* weiter versuchen */ }
    if (on) setTimeout(tick, 160);
  };
  tick(); return () => { on = false; };
}

/* Aus gescanntem Text den Code holen: ganze Adresse mit #mit=… oder nur der Code */
export function codeOf(t) { t = String(t || '').trim(); const m = t.match(/[#&]mit=([^&\s]+)/); return m ? decodeURIComponent(m[1]) : t; }
