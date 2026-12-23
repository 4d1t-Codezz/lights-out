// Power-ups, as an option for races. Boxes hang over the road; driving through one gives you something to use when you like.
// The rule for the plain ones: steering, brakes and tyre grip always stay yours. What slows a car only takes engine power and adds drag, and it fades in and out.
// Fun Mode adds the wild ones, which keep no such rule: they swap cars, break them and take grip away.
// Every computer runs this for the cars it drives itself and tells the others through tell(). No graphics here.
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const ITEMS = {
  boost: { name: 'Boost', secs: 4, color: '#35c8ff', tip: 'Extra push for 4 seconds' },
  grip: { name: 'Super grip', secs: 8, color: '#45e08a', tip: 'More grip in the corners for 8 seconds' },
  shield: { name: 'Shield', secs: 12, color: '#ffd23e', tip: 'Blocks the next attack, and no damage' },
  repair: { name: 'Quick repair', secs: 1, color: '#f4f5f7', tip: 'Fixes damage, freshens tyres, fills the battery' },
  foam: { name: 'Foam', secs: 1.8, color: '#ff8fd0', tip: 'Dropped behind you. Slows whoever drives through it' },
  cut: { name: 'Power cut', secs: 3, color: '#ff8a1f', tip: 'Slows the car ahead for 3 seconds' },
  field: { name: 'Safety car', secs: 3, color: '#ff4b3e', tip: 'Slows everyone ahead of you' },
  rocket: { name: 'Rocket', secs: 3.5, color: '#ff5a1f', tip: 'A huge push. Mind the next corner', wild: true },
  ram: { name: 'Wrecking ball', secs: 8, color: '#ff2f55', tip: 'Cars you hit go flying, and you take no damage', wild: true },
  wreck: { name: 'Wing breaker', secs: 12, color: '#ffb020', tip: 'Knocks the front wing off the car ahead', wild: true },
  oil: { name: 'Oil slick', secs: 1.3, color: '#b48cff', tip: 'Dropped behind you. No grip for whoever hits it', wild: true },
  swap: { name: 'Swap', secs: 1, color: '#3df0d0', tip: 'Trade places with the leader', wild: true },
  flip: { name: 'Upside down', secs: 1, color: '#ff6df2', tip: 'First becomes last, last becomes first', wild: true },
};
export const WARN = 1.4; // s between using an attack and it landing, so a shield can still go up
const BACK = 6, SAFE = 5, CALM = 14, REACH = 1.75, FOAM_R = 2.5, FOAM_LIFE = 45, PUSH = 6.5, GRIP = 1.16, FIRST = 4; // s, s, s, m, m, s, m/s2, -, s
const ROCKET = 13, ROCKET_TOP = 122, HEFT = 4, OILED = 0.5, FUN_CALM = 7; // m/s2, m/s, times its weight, grip, s
const LASTING = ['boost', 'grip', 'shield', 'hold', 'rocket', 'ram'], TIMED = [...LASTING, 'slip', 'broken', 'safe'];
// what others should see on this car, as one number: bit 1 boost, 2 grip, 4 shield, 8 slowed, 16 wrecking ball, 32 rocket
export const glow = (fx) => (fx ? [fx.boost, fx.grip, fx.shield, fx.hold, fx.ram, fx.rocket].reduce((sum, t, k) => sum | (t > 0 ? 1 << k : 0), 0) : 0);
export const heftOf = (bits) => (bits & 16 ? HEFT : 1);

// rows of boxes: on stretches where cars are already accelerating in a straight line, well before the next braking point and at least `gap` metres apart
export function boxSpots(T, gap = 400) {
  const n = T.n, rows = [], out = [], at = (a, i) => a[((i % n) + n) % n], span = Math.round(60 / T.step), room = Math.round(130 / T.step); let last = -1e9;
  for (let i = 0; i < n; i++) {
    const s = i * T.step; if (s - last < gap || (rows.length && T.length - s + rows[0] < gap)) continue; let ok = T.speed[i] > 40; for (let q = -span; q <= span && ok; q += 3) if (Math.abs(at(T.rl.k, i + q)) > 0.0042) ok = false; for (let q = 0; q <= room && ok; q += 3) if (at(T.speed, i + q) < T.speed[i] - 1.5) ok = false; if (!ok) continue; last = s; rows.push(s);
    const lo = -T.wr[i] + 1.5, hi = T.wl[i] - 1.5, m = clamp(Math.floor((hi - lo) / 3) + 1, 2, 4); for (let k = 0; k < m; k++) out.push({ s, d: lo + ((hi - lo) * k) / (m - 1), row: rows.length - 1 });
  } return out;
}
export class PowerUps {
  constructor(R, { items = true, catchUp = false } = {}) {
    this.R = R; this.items = !!items; this.fun = items === 2; this.catchUp = catchUp; this.boxes = items ? boxSpots(R.T, this.fun ? 220 : 400).map((b) => ({ ...b, gone: 0 })) : []; this.foam = []; this.due = []; this.n = 0; this.tell = null;
    for (const c of R.cars) { c.fx = { ...Object.fromEntries(TIMED.map((k) => [k, 0])), floor: 0, catch: 0 }; c.item = null; c.itemT = 0; c.hurt = -99; c.was = c.car.lapS; }
  }
  // what a box gives: help for those behind, defence for those in front, and repairs when there is something to repair
  draw(c) {
    const R = this.R, run = R.order.filter((o) => !o.out), p = run.length > 1 ? run.indexOf(c) / (run.length - 1) : 0.5, worn = Math.max(...c.car.w.map((w) => w.wear)), w = { boost: 2.4 + 1.2 * p, grip: 1.8, shield: 2.2 - p, repair: clamp(c.car.damage * 8 + worn * 2, 0, 4), foam: run.length > 1 ? 2.6 * (1 - p) + 0.2 : 0, cut: p > 0 ? 1 + 1.2 * p : 0, field: p > 0.4 && run.length > 2 ? 1.1 * p : 0 };
    if (this.fun) { for (const k in w) w[k] *= 0.45; Object.assign(w, { rocket: 0.3 + 1.7 * p, ram: 1.3, wreck: p > 0 ? 1.3 : 0, oil: run.length > 1 ? 1.6 * (1 - p) + 0.3 : 0, swap: p >= 0.5 ? 1.5 * p : 0, flip: p > 0.6 && run.length > 3 ? 0.4 : 0 }); }
    let sum = 0; for (const k in w) sum += w[k]; let r = R.rnd() * sum; for (const k in w) if ((r -= w[k]) <= 0) return k; return 'boost';
  }
  // the nearest running car ahead, or behind for the leader
  rival(c) { const run = this.R.order.filter((o) => !o.out && o.finish == null), k = run.indexOf(c); return run[k - 1] || run[k + 1] || null; }
  // the first car that can still be swapped with, and for turning the order round: the pairs that trade places
  racing(o) { return !o.out && o.finish == null && !o.car.inPit && !o.inLane && !o.visit; }
  leader(c) { const o = this.R.order.find((q) => this.racing(q)); return this.R.flag || o === c ? null : o || null; }
  pairs() { const run = this.R.order.filter((o) => this.racing(o)); return this.R.flag ? [] : run.slice(0, run.length >> 1).map((o, k) => [o, run[run.length - 1 - k]]); }
  targets(c, item) { if (item === 'swap') { const o = this.leader(c); return o ? [o] : []; } if (item === 'cut' || item === 'wreck') { const o = this.rival(c); return o ? [o] : []; } const ahead = this.R.order.filter((o) => o.pos < c.pos && !o.out && o.finish == null); return ahead.length ? ahead : this.targets(c, 'cut'); }
  ready(c) { return !!c.item && this.R.state === 'race' && !c.out && c.finish == null && !c.car.inPit; }
  use(c) { // returns what was used
    if (!this.ready(c)) return null; const fx = c.fx, car = c.car, pairs = c.item === 'flip' ? this.pairs() : null, it = (c.item === 'swap' && !this.leader(c)) || (pairs && !pairs.length) ? 'boost' : c.item, I = ITEMS[it]; c.item = null; let to = null; // nobody to swap with: a push instead
    if (LASTING.includes(it)) fx[it] = I.secs; else if (it === 'repair') { car.repair(); car.soc = 4; for (const w of car.w) { w.wear *= 0.35; w.temp = clamp(w.temp, 85, 105); } }
    else if (it === 'foam' || it === 'oil') { const f = { kind: it, id: `${c.i}.${++this.n}`, by: c.i, s: car.loc.s, d: clamp(car.loc.d, 1.6 - car.loc.wr, car.loc.wl - 1.6), t: 0 }; this.foam.push(f); this.tell?.({ k: 'foam', c: c.i, f: [f.id, Math.round(f.s * 10) / 10, Math.round(f.d * 10) / 10, it] }); this.R.emit('used', { c, item: it }); return it; }
    else if (pairs) { to = pairs.flat(); for (const [o, p] of pairs) this.aim(o, it, p); this.tell?.({ k: 'flip', c: c.i, to: pairs.map(([o, p]) => [o.i, p.i]) }); this.R.emit('used', { c, item: it, to }); return it; }
    else { to = this.targets(c, it); for (const o of to) this.aim(o, it, c); }
    this.tell?.({ k: 'use', c: c.i, it, to: to?.map((o) => o.i) }); this.R.emit('used', { c, item: it, to }); return it;
  }
  aim(o, item, by) { if (!o.remote) { this.due.push({ t: WARN, o, item, by }); this.R.emit('warn', { c: o, item, by }); } }
  land(o, item, by) { // an attack arrives at a car driven here
    const fx = o.fx; if (o.out || o.finish != null || o.car.inPit || fx.safe > 0) return; const block = fx.shield > 0, trade = item === 'swap' || item === 'flip'; if (trade && !(by && this.racing(by) && this.racing(o))) return; if (block) fx.shield = 0; else if (trade) { this.trade(o, by); o.hurt = this.R.t; return; } else if (item === 'oil') { fx.slip = ITEMS.oil.secs; o.hurt = this.R.t; }
    else if (item === 'wreck') { fx.wing = o.car.parts.front; o.car.parts.front = 1; fx.broken = ITEMS.wreck.secs; o.hurt = this.R.t; } else { fx.hold = ITEMS[item].secs; fx.floor = item === 'field' ? 58 : item === 'foam' ? 38 : 46; fx.boost = 0; o.hurt = this.R.t; } fx.safe = SAFE + (block ? 0 : fx.hold);
    this.R.emit(block ? 'blocked' : 'struck', { c: o, item, by }); this.tell?.({ k: 'land', c: o.i, it: item, by: by?.i ?? -1, x: block ? 1 : 0 });
  }
  // Two cars change places on the road and in the race. The computer that drives o does it, and tells the one that drives `by` where o was.
  trade(o, by) {
    const at = (c) => [c.prog, c.car.loc.d, c.car.u], there = at(by), here = at(o); this.R.moveTo(o, ...there); if (by.remote) this.tell?.({ k: 'trade', c: o.i, to: by.i, at: here.map((v) => Math.round(v * 100) / 100) }); else this.R.moveTo(by, ...here); this.R.emit('traded', { c: o, by });
  }
  got(d) { // news from another computer
    const R = this.R, c = R.cars[d.c]; if (!c) return; if (d.k === 'box') { const b = this.boxes[d.b]; if (b) { b.gone = BACK; b.took = c; } }
    else if (d.k === 'use') { const to = d.to?.map((i) => R.cars[i]).filter(Boolean); R.emit('used', { c, item: d.it, to }); if (to) for (const o of to || []) this.aim(o, d.it, c); }
    else if (d.k === 'flip') { const pairs = d.to.map((p) => p.map((i) => R.cars[i])); R.emit('used', { c, item: 'flip', to: pairs.flat() }); for (const [o, p] of pairs) this.aim(o, 'flip', p); }
    else if (d.k === 'trade') { const by = R.cars[d.to]; if (!by.remote && this.racing(by)) R.moveTo(by, ...d.at); R.emit('traded', { c, by }); }
    else if (d.k === 'foam') { const kind = d.f[3] || 'foam'; this.foam.push({ kind, id: d.f[0], by: c.i, s: d.f[1], d: d.f[2], t: 0 }); R.emit('used', { c, item: kind }); } else if (d.k === 'wipe') this.foam = this.foam.filter((f) => f.id !== d.f); else if (d.k === 'land') R.emit(d.x ? 'blocked' : 'struck', { c, item: d.it, by: R.cars[d.by] });
  }
  passed(a, b, s) { const N = this.R.T.length; let m = b - a; if (m < -N / 2) m += N; let q = s - a; if (q < -N / 2) q += N; else if (q > N / 2) q -= N; return m > 0 && m < 60 && q > 0 && q <= m; } // did a car that went from a to b cross s
  step(dt) {
    const R = this.R, T = R.T, go = R.state === 'race' || R.state === 'done', lead = R.order[0]; if (!go) return;
    for (const b of this.boxes) if (b.gone > 0) b.gone -= dt; for (const f of this.foam) f.t += dt; if (this.foam.some((f) => f.t > FOAM_LIFE)) this.foam = this.foam.filter((f) => f.t <= FOAM_LIFE);
    for (const d of this.due) if ((d.t -= dt) <= 0) this.land(d.o, d.item, d.by); this.due = this.due.filter((d) => d.t > 0);
    for (const c of R.cars) {
      if (c.remote) continue; const car = c.car, fx = c.fx, s = car.lapS, was = c.was, d = car.loc.d; c.was = s; const broken = fx.broken > 0; for (const k of TIMED) if (fx[k] > 0) fx[k] = Math.max(0, fx[k] - dt); if (broken && !fx.broken && car.parts.front === 1) car.parts.front = Math.min(0.9, fx.wing); /* a new wing, unless the pits or a repair were quicker */ const run = !c.out && c.finish == null && !car.inPit;
      if (run && this.items && R.t > FIRST) {
        if (!c.item) for (let i = 0; i < this.boxes.length; i++) { const b = this.boxes[i]; if (b.gone > 0 || Math.abs(d - b.d) > REACH || !this.passed(was, s, b.s)) continue; b.gone = BACK; b.took = c; c.item = this.draw(c); c.itemT = 1.2 + R.rnd() * 3.5; this.tell?.({ k: 'box', c: c.i, b: i }); R.emit('got', { c, item: c.item }); break; }
        for (const f of this.foam) if ((f.by !== c.i || f.t > 6) && Math.abs(d - f.d) < FOAM_R && this.passed(was, s, f.s)) { f.t = 1e9; this.tell?.({ k: 'wipe', c: c.i, f: f.id }); this.land(c, f.kind, R.cars[f.by]); }
        if (c.ai && c.item) this.think(c, dt);
      }
      // what the car feels. The push only works on the throttle and not while cornering hard; a held-back car keeps its brakes and grip
      const behind = this.catchUp && c.human && lead !== c && run ? clamp((c.gap - 1.5) / 8, 0, 1) : 0; fx.catch = behind; car.push = run ? Math.max(fx.rocket > 0 ? ROCKET : fx.boost > 0 ? PUSH : 0, behind * 2.6) : 0; car.pushTop = fx.rocket > 0 ? ROCKET_TOP : 100; car.heft = run ? heftOf(glow(fx)) : 1; car.hold = run && fx.hold > 0 ? 1 : 0; car.holdTo = fx.floor; car.gripScale = !run ? 1 : fx.slip > 0 ? OILED : fx.grip > 0 ? GRIP : 1; car.armor = fx.shield > 0 || fx.ram > 0; if (c.ai) c.pace = c.finish != null ? c.pace : fx.grip > 0 ? 1.05 : 1;
    }
  }
  think(c, dt) { // an AI driver decides when. They leave a person they have just hit alone for a while
    c.itemT -= dt; if (c.itemT > 0) return; const R = this.R, P = c.ai.prof, i = c.car.loc.i, bend = P.corner[i], it = c.item, late = -c.itemT, o = this.rival(c), gap = (a, b) => (a.prog - b.prog) / Math.max(20, b.car.speed), next = R.order[c.pos]; let go = false;
    if (it === 'boost' || it === 'rocket') go = bend > 260 && c.car.speed > 25; else if (it === 'grip') go = bend < 120; else if (it === 'shield') go = this.due.some((d) => d.o === c) || late > 12; else if (it === 'repair') go = c.car.damage > 0.08 || late > 15; else if (it === 'foam' || it === 'oil') go = (next && !next.out && gap(c, next) < 1.4) || late > 14; else if (it === 'ram') go = (!!o && Math.abs(gap(o, c)) < 1.2 && this.kind(o)) || late > 12; else if (it === 'flip') go = late > 5 && this.pairs().every(([q]) => this.kind(q)); else if (it === 'cut' || it === 'wreck') go = !!o && o.pos < c.pos && gap(o, c) < 3 && this.kind(o); else go = this.targets(c, it).every((q) => this.kind(q));
    if (go) this.use(c);
  }
  kind(o) { return !(o.human || (o.owner && !o.bot)) || this.R.t - o.hurt > (this.fun ? FUN_CALM : CALM); }
}
