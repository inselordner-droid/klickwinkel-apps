/* Sucht typische Fehler in einer Welt und erklärt sie in einem Satz. Rein statisch, läuft beim Bauen.
   pruef(W, Welten, vorhandene Aufnahmen) → [{ id: Objekt-ID | '@welt' | null, b: Block-ID, t: Text }] */
import { DEF, heads, walk } from './blockdefs.js';
import { wegName } from './wege.js';
const name = b => { const d = DEF[b.type]; return d ? d.m[0].replace(/%\d/g, '…').replace(/%%/g, '%') : 'Block'; };
const AUTO = /^(gelandet|eingestiegen|ausgestiegen|alle .*)$/i;
export function pruef(W, worlds = [], have = null) {
  const out = [], all = [], names = new Set(), weg = {}; let foes = false, figs = [], schiff = null; const ein = new Set(); const sent = new Set();
  for (const o of W.objs) if (o.m === 'sys/weg') weg[o.weg || 'A'] = (weg[o.weg || 'A'] || 0) + 1; else names.add(o.name);
  for (const o of [W, ...W.objs]) for (const h of heads(o.bl)) { all.push([o, h]); for (const b of walk(h)) { if (b.type === 'b_enemy' || b.type === 'b_jagd' || b.type === 'b_wave') foes = true; if (b.type === 'co_msg') sent.add(String(b.fields && b.fields.M)); if (b.type === 'b_ein' && h.type === 'e_start') ein.add(o); if (b.type === 'p_ship') schiff = [o, b]; if (/^p_/.test(b.type) && h.type === 'e_start' && !figs.includes(o)) figs.push(o); } }
  const add = (o, b, t) => { const id = o === W ? '@welt' : o ? o.id : null; if (!out.some(x => x.id === id && x.t === t)) out.push({ id, b: b && b.id, t }); };
  const known = new Set(worlds.map(w => w.id)), snds = new Set((W.sounds || []).map(s => s.id).filter(i => !have || have.has(i)));
  if (W.objs.length && !figs.length) add(null, null, 'Es gibt noch keine Spielfigur. Gib einem Objekt ein fertiges Verhalten aus „Spielfigur“.');
  for (const o of ein) if (!figs.includes(o)) add(o, null, `„${o.name}“: Zum Einsteigen fehlt noch ein Block aus „Spielart“ wie „Ich bin das Schiff“.`);
  if (schiff && W.env.water == null) add(schiff[0], schiff[1], `„${schiff[0].name}“ ist ein Schiff, aber es gibt kein Wasser. Schalte es unter „Welt“ ein.`);
  if (figs.length && figs.every(o => ein.has(o))) add(null, null, 'Es gibt nur Fahrzeuge zum Einsteigen, aber keine Figur, die hinläuft. Gib einer Figur das Verhalten „Jump’n’Run-Figur“.');
  figs = figs.filter(o => !ein.has(o));
  if (figs.length > 1) add(figs[1], null, `Es gibt ${figs.length} Spielfiguren (${figs.slice(0, 3).map(o => '„' + o.name + '“').join(', ')}). Nur die erste lässt sich steuern.`);
  for (const [o, h] of all) {
    const who = o === W ? 'Die Welt' : `„${o.name}“`;
    if (h.type[0] !== 'e') { add(o, h, `${who}: Der Block „${name(h)}“ hängt lose herum. Er läuft erst, wenn er unter einem Start-Block wie „Wenn das Spiel startet“ hängt.`); continue; }
    if (!h.next) { add(o, h, `${who}: Unter „${name(h)}“ hängt noch kein Block. So passiert nichts.`); continue; }
    if (h.type === 'e_msg') { const m = String(h.fields.M); if (!sent.has(m) && !AUTO.test(m)) add(o, h, `${who} wartet auf die Nachricht „${m}“, aber niemand sendet sie.`); }
    for (const b of walk(h)) {
      const d = DEF[b.type]; if (!d) continue; const f = b.fields || {};
      for (const a of d.a || []) {
        const v = f[a.n];
        if (a.k === 'obj') {
          if (!v) { if (b.type === 'b_site' && (a.n !== 'O1' || f.O2 || f.O3)) continue; add(o, b, `${who} hat kein Ziel: Wähle im Block „${name(b)}“ ein Objekt aus.`); }
          else if (v[0] !== '@') { if (!names.has(v)) add(o, b, `${who} sucht „${v}“, aber so ein Objekt gibt es nicht. Wähle im Block „${name(b)}“ ein anderes.`); }
          else if (v === '@me' && a.n === 'W' && b.type === 'w_nimm' && /^p_/.test((walk(h).next().value.next || { block: { type: '' } }).block.type) && f.O === '@player') add(o, b, `${who} kann sich nicht selbst in die Hand nehmen. Wähle im Block „${name(b)}“ einen Gegenstand.`);
          else if (v === '@foe' && !foes && b.type !== 'f_count') add(o, b, `${who} sucht einen Gegner, aber in dieser Welt gibt es keinen.`);
        } else if (a.k === 'weg') { const n = weg[v] || 0; if (n < (b.type === 'b_path' ? 1 : 2)) add(o, b, n ? `${who}: „${wegName(W, v)}“ hat erst einen Wegpunkt. Setze mindestens zwei.` : `${who} braucht „${wegName(W, v)}“, aber es gibt noch keine Wegpunkte dafür. Du findest sie unter „Objekte“ bei „Spezial“.`); }
        else if (a.k === 'var') { if (!v || !W.vars.includes(v)) add(o, b, `${who}: Im Block „${name(b)}“ fehlt die Variable.`); }
        else if (a.k === 'snd') { if (!v || !snds.has(v)) add(o, b, `${who}: Im Block „${name(b)}“ fehlt die Aufnahme. Nimm sie auf diesem Gerät neu auf: unter „Welt“ bei „Eigene Klänge“.`); }
        else if (a.k === 'welt') { if (!v && !W.game.next) add(o, b, `${who} führt noch in kein Level. Wähle eins im Block „${name(b)}“.`); else if (v && !known.has(v)) add(o, b, `${who} führt in ein Level, das es auf diesem Gerät nicht gibt.`); }
        else if (a.k === 'bool' && /^(c_if|c_else|c_until|c_waitu)$/.test(b.type)) { const i = b.inputs && b.inputs[a.n]; if (!i || !(i.block || i.shadow)) add(o, b, `${who}: Im Block „${name(b)}“ fehlt die Bedingung. Zieh einen Block aus „Fühlen“ oder „Rechnen“ hinein.`); }
      }
    }
  }
  return out;
}
