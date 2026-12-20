/* Block-Editor: Blockly im Zelos-Look (wie Scratch), Blöcke kommen aus blockdefs.js */
import * as Blockly from 'blockly/core';
import * as De from 'blockly/msg/de';
import { DEFS, CATS, J, catColor } from './blockdefs.js';
import { BEH, GROUPS } from './behaviors.js';
Blockly.setLocale(De);
export const COLORS = [['Rot', '#E2654F'], ['Orange', '#F08A3C'], ['Gelb', '#F7C948'], ['Grün', '#5FB14B'], ['Mint', '#2DB49B'], ['Blau', '#4C8FE0'], ['Lila', '#9B7FCB'], ['Rosa', '#F08BB5'], ['Braun', '#8A6246'], ['Weiß', '#FFFFFF'], ['Grau', '#9AA0AC'], ['Schwarz', '#3B3650']];
/* Blockly 13 unterscheidet in der Schublade nicht mehr zwischen Blättern und Herausziehen: Wischen mit dem Finger längs der Schublade blättert. */
const G = Blockly.Gesture.prototype, drag0 = G.updateIsDragging; G.updateIsDragging = function (e) { const f = this.flyout, d = this.currentDragDeltaXY; if (f && e.pointerType !== 'mouse' && f.isScrollable() && (f.horizontalLayout ? Math.abs(d.x) > Math.abs(d.y) : Math.abs(d.y) > 1.4 * Math.abs(d.x))) { this.calledUpdateIsDragging = true; this.updateIsDraggingWorkspace(); } else drag0.call(this, e); };
let getW = () => null;
const names = () => { const W = getW(); return W ? [...new Set(W.objs.filter(o => o.m !== 'sys/weg').map(o => o.name))].sort((a, b) => a.localeCompare(b, 'de')) : []; };
const OPT = { obj: w => [...(w === 'none' ? [['– wählen –', '']] : w === 'foes' ? [['Gegnern', '@foe']] : [['Spielfigur', '@player'], ['mich', '@me'], ['Gegner', '@foe']]), ...(w === 'any' ? [['irgendetwas', '@any']] : []), ...names().map(n => [n, n])], var: () => { const W = getW(), v = W ? W.vars : []; return v.length ? v.map(x => [x, x]) : [['– neu anlegen –', '']]; }, weg: () => ['A', 'B', 'C', 'D', 'E', 'F'].map(x => [x, x]) };
/* Auswahlfeld, dessen Einträge sich mit der Welt ändern und das unbekannte Werte behält */
class LiveField extends Blockly.FieldDropdown {
  constructor(kind, w, v) { super(function () { const o = OPT[kind](w), c = this && this.value_; if (c && !o.some(x => x[1] === c)) o.push([c, c]); return o.length ? o : [['–', '']]; }); if (v != null && v !== '') this.setValue(v); }
  getOptions() { return super.getOptions(false); } doClassValidation_(v) { return v == null ? null : String(v); }
}
const esc = s => s; void esc;
for (const [t, f, out, col] of [['math_number', { type: 'field_number', name: 'NUM', value: 0 }, 'Number', '#5FB14B'], ['text', { type: 'field_input', name: 'TEXT', text: '' }, 'String', '#5FB14B']]) Blockly.Blocks[t] = { init() { this.jsonInit({ message0: '%1', args0: [f], output: out, colour: col }); } };
for (const d of DEFS) Blockly.Blocks[d.t] = { init() {
  const j = { colour: catColor(d.c), tooltip: d.tip || '', inputsInline: true }, live = []; d.m.forEach((m, i) => { const a = []; j['message' + i] = m.replace(/%(\d)/g, (_, n) => { a.push(d.a[n - 1]); return '%' + a.length; }); j['args' + i] = a.map(x => x.k === 'num' ? { type: 'input_value', name: x.n, check: ['Number', 'String'] } : x.k === 'txt' ? { type: 'input_value', name: x.n, check: ['String', 'Number'] } : x.k === 'bool' ? { type: 'input_value', name: x.n, check: 'Boolean' } : x.k === 'st' ? { type: 'input_statement', name: x.n } : x.k === 'fnum' ? { type: 'field_number', name: x.n, value: x.v, min: x.min, max: x.max, precision: x.p || 0 } : x.k === 'dd' ? { type: 'field_dropdown', name: x.n, options: x.o } : x.k === 'col' ? { type: 'field_dropdown', name: x.n, options: COLORS } : x.k === 'ftxt' ? { type: 'field_input', name: x.n, text: x.v } : (live.push(x), { type: 'wb_' + x.k, name: x.n, w: x.w, v: x.v })); });
  if (d.s === 'hat') { j.nextStatement = null; } else if (d.s === 'st' || d.s === 'c') { j.previousStatement = null; j.nextStatement = null; } else if (d.s === 'end' || d.s === 'cend') j.previousStatement = null; else j.output = d.s === 'bool' ? 'Boolean' : d.s === 'txt' ? 'String' : 'Number';
  this.jsonInit(j); if (d.s === 'hat') this.hat = 'cap'; } };
for (const k of ['obj', 'var', 'weg']) Blockly.fieldRegistry.register('wb_' + k, class extends LiveField { static fromJson(o) { return new LiveField(k, o.w, o.v); } });
const strip = b => { const c = JSON.parse(JSON.stringify(b)), f = x => { if (!x) return; delete x.id; for (const k in x.inputs || {}) { f(x.inputs[k].block); f(x.inputs[k].shadow); } if (x.next) f(x.next.block); }; f(c); return { kind: 'block', ...c }; };
const toolbox = () => ({ kind: 'categoryToolbox', contents: [{ kind: 'category', name: '★ Fertige', colour: '#2B2659', contents: Object.keys(GROUPS).flatMap(g => [{ kind: 'label', text: GROUPS[g] }, ...BEH.filter(b => b.g === g).flatMap(b => [{ kind: 'label', text: '· ' + b.n }, ...b.mk().map(strip)])]) },
  ...CATS.map(([id, n, c]) => id === 'va' ? { kind: 'category', name: n, colour: c, custom: 'WBVARS' } : { kind: 'category', name: n, colour: c, contents: DEFS.filter(d => d.c === id).map(d => strip(J(d.t))) })] });
const theme = Blockly.Theme.defineTheme('weltenbauer', { base: Blockly.Themes.Zelos, name: 'weltenbauer', fontStyle: { family: '"Atkinson Hyperlegible",system-ui,sans-serif', weight: '700', size: 12 }, componentStyles: { workspaceBackgroundColour: '#F6F1E6', toolboxBackgroundColour: '#FFFDF7', flyoutBackgroundColour: '#EFE8D8', flyoutOpacity: 1, scrollbarColour: '#B9B1C6' } });
export function openBlocks(host, { world, bl, onChange, askVar, small, tall }) {
  getW = () => world; const w = Blockly.inject(host, { toolbox: toolbox(), renderer: 'zelos', theme, media: 'app/media/', trashcan: true, sounds: false, horizontalLayout: !!tall, toolboxPosition: tall ? 'end' : 'start', move: { scrollbars: true, drag: true, wheel: true }, zoom: { controls: !small, wheel: false, pinch: true, startScale: small ? .72 : .85, maxScale: 1.8, minScale: .35, scaleSpeed: 1.15 }, grid: { spacing: 28, length: 2, colour: '#DDD4C2', snap: false } });
  w.registerToolboxCategoryCallback('WBVARS', () => [{ kind: 'button', text: 'Neue Variable', callbackkey: 'WBNEW' }, ...(world.vars.length ? DEFS.filter(d => d.c === 'va').map(d => strip(J(d.t, { V: world.vars[world.vars.length - 1] }))) : [{ kind: 'label', text: 'Lege zuerst eine Variable an.' }])]);
  w.registerButtonCallback('WBNEW', async () => { const n = await askVar(); if (n && !world.vars.includes(n)) { world.vars.push(n); onChange(null, true); w.refreshToolboxSelection(); } });
  let quiet = true; const load = b => { quiet = true; Blockly.Events.disable(); try { w.clear(); if (b) Blockly.serialization.workspaces.load(b, w); } catch (e) { console.warn('Blöcke nicht lesbar', e); } finally { Blockly.Events.enable(); } w.clearUndo(); setTimeout(() => { quiet = false; if (w.getTopBlocks(false).length) w.scrollCenter && top(); }, 30); };
  const top = () => { const m = w.getMetrics(); if (m) w.scroll(-m.contentLeft + 40, -m.contentTop + 34); };
  let tm = 0; const save = () => { clearTimeout(tm); tm = 0; const s = Blockly.serialization.workspaces.save(w); onChange(s.blocks && s.blocks.blocks.length ? { blocks: s.blocks } : null); };
  w.addChangeListener(e => { if (quiet || e.isUiEvent || w.isDragging()) return; clearTimeout(tm); tm = setTimeout(save, 250); }); load(bl); const ro = new ResizeObserver(() => Blockly.svgResize(w)); ro.observe(host);
  return { w, load, save, flush() { if (tm) save(); }, undo: r => w.undo(r), dispose() { if (tm) save(); ro.disconnect(); w.dispose(); } };
}
export { Blockly };
