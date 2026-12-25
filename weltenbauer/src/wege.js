/* Wege (Pfade): Schlüssel im Objekt sind A, B, C … Z, W27 …; gezeigt wird ein eigener Name (W.wege) oder „Weg 1“, „Weg 2“ … */
const zahl = k => /^[A-Z]$/.test(k) ? k.charCodeAt(0) - 64 : +(/^W(\d+)$/.exec(k) || [0, 0])[1];
const FARBEN = ['#E2654F', '#4C8FE0', '#2DB49B', '#F7B23B', '#9B7FCB', '#5FB14B', '#F08BB5', '#8A6246'];
export const wegName = (W, k) => { k = String(k || 'A'); return W && W.wege && W.wege[k] || 'Weg ' + (zahl(k) || k); };
export const wegFarbe = k => FARBEN[((zahl(String(k || 'A')) || 1) - 1) % FARBEN.length];
/* Wegpunkte eines Weges in Reihenfolge */
export const punkte = (W, k) => W.objs.filter(o => o.m === 'sys/weg' && (o.weg || 'A') === k).sort((a, b) => (a.nr || 0) - (b.nr || 0));
export const wege = W => [...new Set(W.objs.filter(o => o.m === 'sys/weg').map(o => o.weg || 'A'))].sort((a, b) => zahl(a) - zahl(b) || (a < b ? -1 : 1));
export const neuerWeg = W => { const da = new Set(wege(W)); for (let i = 1; ; i++) { const k = i <= 26 ? String.fromCharCode(64 + i) : 'W' + i; if (!da.has(k)) return k; } };
/* Auswahl für Listen: alle vorhandenen Wege und ein neuer */
export const wegWahl = W => { const n = neuerWeg(W); return [...wege(W).map(k => [k, wegName(W, k)]), [n, wegName(W, n) + ' (neu)']]; };
export const punktName = (W, o) => wegName(W, o.weg) + ' · ' + o.nr;
/* Punkte lückenlos neu zählen */
export function zaehle(W, k) { punkte(W, k).forEach((o, i) => { o.nr = i + 1; o.name = punktName(W, o).slice(0, 40); }); }

/* früher hießen Punkte „Weg A 1“: umbenennen, außer ein Block sucht genau diesen Namen */
export function altWege(W) { const alt = W.objs.filter(o => o.m === 'sys/weg' && /^Weg ([A-Z]|W\d+) \d+$/.test(o.name)); if (!alt.length) return; const bl = JSON.stringify(W.objs.map(o => o.bl || 0)); for (const o of alt) if (!bl.includes(JSON.stringify(o.name))) o.name = punktName(W, o).slice(0, 40); }
