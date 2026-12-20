/* iPad/iPhone: Safari zoomt trotz touch-action, wenn zwei Finger gleichzeitig tippen (Laufen + Springen),
   bei Doppeltipp auf freie Fläche oder beim Antippen kleiner Eingabefelder. Hier wird das verhindert,
   und falls doch gezoomt wurde, wird sofort auf normale Größe zurückgestellt. */
export function noZoom(play = () => true) {
  const vv = window.visualViewport, zoomed = () => vv && vv.scale > 1.02, A = { passive: false };
  /* Herauszoomen nie blockieren, sonst kommt man nicht mehr zurück */
  const stop = e => { if (!zoomed() && play() && e.cancelable) e.preventDefault(); };
  for (const t of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(t, stop, A);
  document.addEventListener('touchmove', e => { if (e.touches.length > 1 || (e.scale && e.scale !== 1)) stop(e); }, A);
  let last = 0; document.addEventListener('touchend', e => { const t = e.target, now = e.timeStamp; if (now - last < 360 && !(t.closest && t.closest('input,textarea,select,[contenteditable],button,a,label,summary,[role=button],[tabindex]'))) stop(e); last = now; }, A);
  const reset = () => { const m = document.querySelector('meta[name=viewport]'); if (!m || m.dataset.r) return; const c = m.content; m.dataset.r = 1; m.content = c + ',maximum-scale=1,minimum-scale=1'; setTimeout(() => { m.content = c; delete m.dataset.r; }, 400); };
  if (vv) { const chk = () => { if (zoomed() && play()) reset(); }; vv.addEventListener('resize', chk); vv.addEventListener('scroll', chk); }
}
