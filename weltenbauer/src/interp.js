/* Führt das Block-JSON direkt aus. Jeder Kopfblock bekommt einen eigenen Faden (Generator), der einmal pro Bild weiterläuft.
   Kein eval: geteilte Dateien können nur tun, was die Blöcke erlauben. */
import { heads } from './blockdefs.js';
import { XS, valS } from './spiel.js';
import { WX, valW } from './waffen.js';
import { TX } from './tiere-bloecke.js';
import { LX } from './lava.js';
const inp = (b, n) => { const i = b.inputs && b.inputs[n]; return i && (i.block || i.shadow) || null; };
const fld = (b, n, d = '') => b.fields && b.fields[n] != null ? b.fields[n] : d;
const toNum = v => { const n = typeof v === 'number' ? v : parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : 0; };
export const fnum = (b, n, d = 0) => { const v = fld(b, n, d); return Number.isFinite(+v) ? +v : d; };
export class Interp {
  constructor(rt) { this.rt = rt; this.threads = []; }
  /* alle Skripte eines Objekts anmelden */
  attach(ent, bl) { ent.hats = heads(bl).filter(b => b.type[0] === 'e').map(b => ({ b, type: b.type, t: 0, on: false })); }
  fire(ent, type, test, ctx) { if (!ent.hats) return 0; let n = 0; for (const h of ent.hats) if (h.type === type && (!test || test(h.b, h))) { this.start(ent, h, ctx); n++; } return n; }
  start(ent, h, ctx = {}) { if (h.th && !h.th.done) { if (h.type !== 'e_key' && h.type !== 'e_click' && h.type !== 'e_hit' && h.type !== 'e_use') return; h.th.done = true; } const th = { ent, done: false, wait: 0, ctx }; th.g = this.seq(h.b.next && h.b.next.block, ent, th); h.th = th; this.threads.push(th); }
  stopEnt(ent) { for (const t of this.threads) if (t.ent === ent) t.done = true; }
  step(dt) {
    const L = this.threads; for (let i = 0; i < L.length; i++) { const t = L[i]; if (t.done || (t.ent.frost > this.rt.time && !t.ent.lastWords)) continue; if (t.wait > 0) { t.wait -= dt; if (t.wait > 0) continue; } try { const r = t.g.next(); if (r.done) t.done = true; else if (typeof r.value === 'number') t.wait = r.value; } catch (e) { t.done = true; console.warn('Skript angehalten', e); } }
    if (L.length) this.threads = L.filter(t => !t.done);
  }
  *seq(b, ent, th) { for (; b; b = b.next && b.next.block) { const f = X[b.type]; if (f) { th.cur = b.id; if (this.trace) this.trace(b, ent); const r = yield* f.call(this, b, ent, th); if (r === 'stop') return 'stop'; } if (ent.dead && !ent.lastWords) return 'stop'; } }
  num(b, n, ent) { const x = inp(b, n); return x ? toNum(this.val(x, ent)) : 0; }
  txt(b, n, ent) { const x = inp(b, n); if (!x) return ''; const v = this.val(x, ent); return typeof v === 'number' ? String(Math.round(v * 100) / 100).replace('.', ',') : String(v); }
  bool(b, n, ent) { const x = inp(b, n); return x ? !!this.val(x, ent) : false; }
  val(b, ent) {
    const R = this.rt; switch (b.type) {
      case 'math_number': return toNum(fld(b, 'NUM', 0)); case 'text': return String(fld(b, 'TEXT'));
      case 'o_calc': { const a = this.num(b, 'A', ent), c = this.num(b, 'B', ent), o = fld(b, 'O'); return o === '+' ? a + c : o === '-' ? a - c : o === '*' ? a * c : c ? a / c : 0; }
      case 'o_rand': { let a = this.num(b, 'A', ent), c = this.num(b, 'B', ent); if (a > c) [a, c] = [c, a]; return Number.isInteger(a) && Number.isInteger(c) ? a + Math.floor(Math.random() * (c - a + 1)) : a + Math.random() * (c - a); }
      case 'o_cmp': { const x = inp(b, 'A'), y = inp(b, 'B'), a = x ? this.val(x, ent) : 0, c = y ? this.val(y, ent) : 0, o = fld(b, 'O'); if (o === '=') return typeof a === 'string' || typeof c === 'string' ? String(a).toLowerCase() === String(c).toLowerCase() : Math.abs(a - c) < 1e-6; return o === '>' ? toNum(a) > toNum(c) : toNum(a) < toNum(c); }
      case 'o_and': return fld(b, 'O') === '|' ? this.bool(b, 'A', ent) || this.bool(b, 'B', ent) : this.bool(b, 'A', ent) && this.bool(b, 'B', ent);
      case 'o_not': return !this.bool(b, 'A', ent); case 'o_round': return Math.round(this.num(b, 'A', ent)); case 'o_join': return this.txt(b, 'A', ent) + this.txt(b, 'B', ent);
      case 'f_touch': return R.touching(ent, fld(b, 'O')); case 'f_key': return R.key(fld(b, 'K')); case 'f_dist': return R.dist(ent, fld(b, 'O'));
      case 'f_pos': { const e = R.one(fld(b, 'O'), ent); if (!e) return 0; const a = fld(b, 'A'); return a === 'r' ? ((e.yaw * 180 / Math.PI) % 360 + 360) % 360 : a === 'hp' ? (e === R.player ? R.lives : e.hp || 0) : e.pos[a]; }
      case 'f_game': return R[fld(b, 'A')] || 0; case 'f_count': return R.find(fld(b, 'O'), ent).length; case 'v_get': return R.vars[fld(b, 'V')] ?? 0;
    } return valS(this, b, ent) ?? valW(this, b, ent) ?? 0;
  }
}

const tween = function* (R, sec, f) { if (sec <= 0) { f(1, 1); return; } let t = 0, l = 0; while (t < sec) { yield; t = Math.min(sec, t + R.dt); const k = t / sec; f(k, k - l); l = k; } };
/* Befehle */
const X = {
  *c_wait(b, e) { yield Math.max(0.001, this.num(b, 'S', e)); },
  *c_rep(b, e, th) { const n = Math.min(1e6, Math.round(this.num(b, 'N', e))); for (let i = 0; i < n; i++) { if ((yield* this.seq(inp(b, 'DO'), e, th)) === 'stop') return 'stop'; yield; } },
  *c_ever(b, e, th) { for (; ;) { if ((yield* this.seq(inp(b, 'DO'), e, th)) === 'stop') return 'stop'; yield; } },
  *c_if(b, e, th) { if (this.bool(b, 'C', e)) return yield* this.seq(inp(b, 'DO'), e, th); },
  *c_else(b, e, th) { return yield* this.seq(inp(b, this.bool(b, 'C', e) ? 'DO' : 'EL'), e, th); },
  *c_until(b, e, th) { while (!this.bool(b, 'C', e)) { if ((yield* this.seq(inp(b, 'DO'), e, th)) === 'stop') return 'stop'; yield; } },
  *c_waitu(b, e) { while (!this.bool(b, 'C', e)) yield; },
  *c_stop(b, e, th) { if (fld(b, 'A') === 'all') this.stopEnt(e); return 'stop'; },
  *c_clone(b, e) { const s = this.rt.one(fld(b, 'O'), e, true); if (s) this.rt.spawn(s, e.pos, e.yaw); },
  *c_del(b, e) { this.rt.remove(e); return 'stop'; },
  *c_delo(b, e) { for (const x of this.rt.find(fld(b, 'O'), e)) this.rt.remove(x); },
  *co_msg(b, e) { this.rt.message(String(fld(b, 'M'))); },
  *m_move(b, e) { const R = this.rt, m = this.num(b, 'M', e), v = R.dirVec(e, fld(b, 'D')); yield* tween(R, this.num(b, 'S', e), (k, d) => R.shift(e, v.x * m * d, v.y * m * d, v.z * m * d)); },
  *m_turn(b, e) { const g = this.num(b, 'G', e) * Math.PI / 180 * (fld(b, 'D') === 'l' ? 1 : -1); yield* tween(this.rt, this.num(b, 'S', e), (k, d) => { e.yaw += g * d; e.moved = true; }); },
  *m_chase(b, e) { const t = this.rt.one(fld(b, 'O'), e); if (t) this.rt.stepTo(e, t.pos, this.num(b, 'V', e)); },
  *m_face(b, e) { const t = this.rt.one(fld(b, 'O'), e); if (t) { e.yaw = Math.atan2(t.pos.x - e.pos.x, t.pos.z - e.pos.z); e.moved = true; } },
  *m_goto(b, e) { const t = this.rt.one(fld(b, 'O'), e); if (t) this.rt.place(e, t.pos.x, t.pos.y, t.pos.z); },
  *m_send(b, e) { const a = this.rt.one(fld(b, 'A'), e), t = this.rt.one(fld(b, 'O'), e); if (a && t) this.rt.place(a, t.pos.x, t.pos.y + .1, t.pos.z); },
  *m_pos(b, e) { const R = this.rt, p = e.pos.clone(), x = this.num(b, 'X', e), y = this.num(b, 'Y', e), z = this.num(b, 'Z', e); yield* tween(R, this.num(b, 'S', e), k => R.place(e, p.x + (x - p.x) * k, p.y + (y - p.y) * k, p.z + (z - p.z) * k, true)); },
  *m_jump(b, e) { this.rt.jump(e, this.num(b, 'J', e)); },
  *m_boost(b, e) { for (const t of this.rt.find(fld(b, 'O'), e)) this.rt.boost(t, e, fld(b, 'D'), this.num(b, 'J', e)); },
  *m_fly(b, e) { e.cruise = this.num(b, 'V', e); if (!e.cruise) e.cruise = 0; }, *m_tilt(b, e) { const k = fld(b, 'D'), g = this.num(b, 'G', e) * Math.PI / 180, rx0 = e.rx, rz0 = e.rz, rx1 = k === 'u' ? rx0 - g : k === 'd' ? rx0 + g : k === '0' ? 0 : rx0, rz1 = k === 'l' ? rz0 - g : k === 'r' ? rz0 + g : k === '0' ? 0 : rz0; yield* tween(this.rt, this.num(b, 'S', e), k2 => { e.rx = rx0 + (rx1 - rx0) * k2; e.rz = rz0 + (rz1 - rz0) * k2; e.moved = true; }); }, *l_rotor(b, e) { e.rotorV = this.num(b, 'U', e); },
  *m_spin(b, e) { e.spin = this.num(b, 'G', e) * Math.PI / 180; }, *m_bob(b, e) { e.bob = this.num(b, 'M', e); },
  *m_solid(b, e) { this.rt.setSolid(e, fld(b, 'A')); },
  *l_say(b, e) { const s = Math.max(.1, this.num(b, 'S', e)); this.rt.say(e, this.txt(b, 'T', e), s); yield s; },
  *l_title(b, e) { const s = Math.max(.1, this.num(b, 'S', e)); this.rt.title(this.txt(b, 'T', e), s); yield s; },
  *l_show(b, e) { this.rt.show(e, fld(b, 'A') === '1'); }, *l_col(b, e) { this.rt.color(e, fld(b, 'C')); },
  *l_size(b, e) { const a = e.size, z = Math.max(.02, Math.min(50, this.num(b, 'P', e) / 100)); yield* tween(this.rt, this.num(b, 'S', e), k => this.rt.setSize(e, a + (z - a) * k)); },
  *l_anim(b, e) { this.rt.anim(e, fld(b, 'A'), true); }, *l_fx(b, e) { this.rt.fx(fld(b, 'A'), e); },
  *s_play(b) { this.rt.sound(fld(b, 'A')); }, *s_own(b) { const k = fld(b, 'A'); if (k) this.rt.sound(k); }, *g_level(b) { this.rt.goLevel(fld(b, 'W')); return 'stop'; },
  *s_music(b) { this.rt.music(fld(b, 'A')); },
  *g_score(b, e) { this.rt.score += this.num(b, 'N', e); this.rt.hud(); }, *g_gold(b, e) { this.rt.gold += this.num(b, 'N', e); this.rt.hud(); },
  *g_live(b, e) { this.rt.addLives(this.num(b, 'N', e)); }, *g_hurt(b, e) { for (const t of this.rt.find(fld(b, 'O'), e)) this.rt.hurt(t, this.num(b, 'N', e), e); },
  *g_hp(b, e) { e.hp = e.maxHp = Math.max(1, this.num(b, 'N', e)); }, *g_check(b, e) { this.rt.checkpoint(e); },
  *g_shoot(b, e) { const t = this.rt.one(fld(b, 'O'), e); if (t) this.rt.shoot(e, t, this.num(b, 'D', e)); },
  *g_lap(b, e) { this.rt.setLaps(e, fnum(b, 'N', 3)); }, *g_cp(b, e) { this.rt.addCp(e); }, *g_ammo(b, e) { this.rt.addAmmo(this.num(b, 'N', e)); },
  *g_win() { this.rt.end(true); return 'stop'; }, *g_lose() { this.rt.end(false); return 'stop'; },
  *v_set(b, e) { const x = inp(b, 'N'); this.rt.vars[fld(b, 'V')] = x ? this.val(x, e) : 0; this.rt.hud(); }, *v_add(b, e) { const k = fld(b, 'V'); this.rt.vars[k] = toNum(this.rt.vars[k] ?? 0) + this.num(b, 'N', e); this.rt.hud(); },
  *v_show(b) { const k = fld(b, 'V'); if (fld(b, 'A') === '0') this.rt.shown.delete(k); else this.rt.shown.add(k); this.rt.hud(); },
  *p_jump(b, e) { this.rt.control(e, 'jump', b); }, *p_fps(b, e) { this.rt.control(e, 'fps', b); }, *p_car(b, e) { this.rt.control(e, 'car', b); }, *p_plane(b, e) { this.rt.control(e, 'plane', b); }, *p_heli(b, e) { this.rt.control(e, 'heli', b); }, *p_tier(b, e) { this.rt.control(e, 'tier', b); }, *p_ship(b, e) { this.rt.control(e, 'ship', b); }, *p_space(b, e) { this.rt.control(e, 'space', b); }, *b_ein() { }, *b_weg(b, e) { yield* this.rt.ai.weg(e, String(fld(b, 'W', 'A')), fnum(b, 'V', 3), fld(b, 'L', 'r')); }, *p_strat(b, e) { this.rt.control(e, 'strat', b); },
  *b_enemy(b, e) { yield* this.rt.ai.enemy(e, b); }, *b_racer(b, e) { yield* this.rt.ai.racer(e, b); }, *b_tower(b, e) { yield* this.rt.ai.tower(e, b); }, *b_unit(b, e) { yield* this.rt.ai.unit(e, b); },
  *b_site(b, e) { this.rt.site(e, b); }, *b_wave(b, e) { yield* this.rt.ai.wave(e, b); }, *b_path(b, e) { const L = fld(b, 'L', 'o'), H = fld(b, 'H', 'b'), R = fld(b, 'R', 'e'); if (L === 'o' && H === 'b' && R === 'e') yield* this.rt.ai.path(e, String(fld(b, 'W', 'A')), fnum(b, 'V', 3)); else yield* this.rt.ai.follow(e, String(fld(b, 'W', 'A')), fnum(b, 'V', 3), L, H, R); }
};
Object.assign(X, XS, WX);
Object.assign(X, TX);
Object.assign(X, LX);

