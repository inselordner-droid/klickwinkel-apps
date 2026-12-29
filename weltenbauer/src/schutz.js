/* Schalter für Erwachsene (hinter der Admin-PIN): „Ohne Waffen“ und „Ohne Ego-Shooter“. Gilt für das ganze Gerät. */
import { Settings } from './store.js';
export const schutz = () => { const A = Settings.get('admin', null) || {}; return { w: !!A.oW, e: !!A.oE || !!A.oW }; };
/* Verhalten, die auch ohne Waffen bleiben: tragen, zerbrechen */
const HARMLOS = new Set(['wtrag', 'wteile', 'whart']);
const KAMPF = /^(shooter|tower|base|unit|strat|site|waves|wavesn|einkanone|planeg|helig|shipg|spaceg|tierb|tierd|ammo|t_ufo|t_saebelpirat|t_zielwand|balloon)$/;
const EGO = /"p_fps"/, WAFFE = /"(w_waffe|w_hol|g_shoot|b_tower|b_site|b_wave)"/;
export function behErlaubt(b) { const s = schutz(); if (s.e && b.id === 'fps') return false; return !(s.w && (b.g === 'waffen' && !HARMLOS.has(b.id) || KAMPF.test(b.id))); }
export const itErlaubt = i => !schutz().w || i.k !== 'waffen' && !/^(blaster2?)\//.test(i.id || '') && !/kanone|geschütz|doppelrohr|munition|patrone|granate|raketenwerfer/i.test(i.n || '');
export const genErlaubt = g => { const s = schutz(); return !(s.e && g === 'shooter' || s.w && (g === 'strat' || g === 'td')); };
export const blockErlaubt = d => { const s = schutz(); return !(s.e && d.t === 'p_fps' || s.w && /^(w_waffe|w_hol|w_nutz|g_shoot|b_tower|b_site|b_wave)$/.test(d.t)); };
/* Warum darf diese Welt nicht auf? '' = sie darf */
export function gesperrt(W) {
  const s = schutz(); if (!s.w && !s.e) return ''; const t = JSON.stringify([W.bl || '', ...W.objs.map(alle)]);
  if (s.e && EGO.test(t)) return 'einen Ego-Shooter'; if (s.w && (WAFFE.test(t) || !genErlaubt(W.genre))) return 'Waffen'; return '';
}
const alle = o => [o.bl || '', ...(o.teile || []).map(alle)];
