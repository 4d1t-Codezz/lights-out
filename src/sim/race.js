// A session with several cars: grid, start lights, AI drivers, contact, slipstream, pit stops and the order. No graphics.
import { CAR as P, COMPOUNDS } from './params.js';
import { Car } from './car.js';
import { Driver } from './driver.js';
import { speedProfile } from './profile.js';
import { PitVisit, fitTyres } from './pit.js';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const seeded = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

export const LATE = 150; // s

// A racing driver: follows the line, pulls out to pass, leaves room alongside and follows when there is no way by.
const YIELD = 1, AHEAD = 200; // m: how far behind a car gives way in a run of left-right corners, and how far ahead it looks for one
export class Racer extends Driver {
  constructor(T, prof, skill, rnd) { super(T, prof); this.kl = prof.kl; this.twist = prof.twist; this.hold_ = 0; this.dT = null; this.skill = skill; this.rnd = rnd; this.want = 0; this.side = 0; this.sideT = 0; this.think = rnd() * 0.05; this.mood = 0; this.moodT = 0; this.react = 0.17 + rnd() * 0.16; }
  plan(me, cars, dt) {
    const T = this.T, car = me.car, L = car.loc, v = car.speed; this.think -= dt; this.sideT -= dt; this.moodT -= dt; if (this.moodT < 0) { this.moodT = 4 + this.rnd() * 8; this.mood = (this.rnd() - 0.5) * 0.014; }
    if (this.think <= 0) {
      this.think = 0.05; const i = L.i, line = T.line[i], room = [Math.min(line, -L.wr + 1.15), Math.max(line, L.wl - 1.15)], d = L.d; let lo = room[0], hi = room[1], want = line, cap = 999; const k = Math.abs(T.rl.k[i]); let near = null, ng = 1e9;
      for (const o of cars) {
        if (o === me || o.out || o.car.inPit) continue; const g = o.prog - me.prog - (Math.round((o.prog - me.prog) / T.length) * T.length); if (g < -9 || g > 200) continue; const od = o.car.loc.d;
        if (Math.abs(g) < 7.5 + clamp((g > 0 ? 1 : -1) * (v - o.car.speed) * 0.35, 0, 4)) { const gap = 2.8 + Math.min(0.7, Math.abs(o.car.r) * v * 0.02); if (d > od) lo = Math.max(lo, od + gap); else hi = Math.min(hi, od - gap); if (g > YIELD && this.twist[i]) cap = Math.min(cap, Math.max(12, o.car.speed - 2.5)); } // side by side: leave room, and through a run of left-right corners the car that is behind backs out
        else if (g > 0 && g < ng && g < 14 + v * 0.45 + Math.max(0, v - o.car.speed) * 2.2) { ng = g; near = o; }
      }
      if (near) {
        const ov = near.car.speed, od = near.car.loc.d, closing = v - ov, overlap = Math.abs(d - od) < 2.25 || (!this.side && Math.abs(line - od) < 2);
        if (this.sideT <= 0 || this.target !== near) { // pick a side: the inside of the next corner if there is room
          let bend = 0; for (let q = 10; q < 130 && !bend; q += 5) { const c = T.rl.k[(i + q) % T.n]; if (Math.abs(c) > 0.006) bend = Math.sign(c); }
          const L_ = room[1] - od, R_ = od - room[0], fits = (s) => (s > 0 ? L_ : R_) > 2.5; let s = bend && fits(bend) ? bend : fits(1) && (!fits(-1) || L_ > R_) ? 1 : fits(-1) ? -1 : 0; const faster = closing > 0.4 || near.car.damage > 0.2 || near.slow; const blocked = ov < v * 0.6; this.side = blocked ? s || (L_ > R_ ? 1 : -1) : faster && k < 0.012 && s ? s : 0; this.sideT = blocked ? 2.5 : 1.4; this.target = near;
        }
        if (this.side) want = od + this.side * 2.75;
        if (overlap) { const gap = Math.max(0, ng - 6.6 - v * 0.05), ahead = near.car.brk > 0.3 ? 3 : 0; cap = Math.max(ov < 3 && ng > 7.5 ? 5 : 0, Math.min(Math.sqrt(Math.max(0, ov - ahead) ** 2 + 2 * 14 * gap), ov + Math.max(gap, ng - 6.6) * 0.9)); }
      } else this.target = null;
      if (lo > hi) lo = hi = (lo + hi) / 2; this.want = clamp(clamp(want, room[0], room[1]), lo, hi); this.cap = cap; this.wantLine = line;
    }
    const x = L.i + L.f, line = this.at(T.line, x), free = !this.target && Math.abs(this.want - this.wantLine) < 0.05, was = this.off, rate = clamp(0.8 + v * 0.06, 0.5, 4.2) * dt; // hold a lane when there is company, drift back to the line when there isn't
    if (this.dT == null) this.dT = L.d; const d0 = this.dT, e0 = -L.wr + 1.2, e1 = L.wl - 1.2; if (free) { const r2 = Math.min(rate, 2.6 * dt); this.dT = clamp(line + was + clamp(-was, -r2, r2), Math.min(e0, line), Math.max(e1, line)); this.off = this.dT - line; } else { this.dT += clamp(this.want - this.dT, -rate, rate); this.off = this.dT - line; }
    this.hold_ += clamp((free ? 0 : 1) - this.hold_, -2.5 * dt, 2.5 * dt); const ov = dt > 0 ? (this.off - was) / dt : 0; if (dt > 0) this.dV = (this.dV || 0) + (clamp((this.dT - d0) / dt, -12, 12) - (this.dV || 0)) * Math.min(1, dt * 20); this.offV += (clamp(ov, -12, 12) - this.offV) * Math.min(1, dt * 20);
    const W = car.w, worn = Math.max(W[0].wear, W[1].wear, W[2].wear, W[3].wear); this.pace = this.skill * (1 + this.mood) * (me.pace ?? 1) * (1 - 0.34 * car.damage - 0.055 * car.tow - 0.07 * worn - 0.5 * (1 - COMPOUNDS[car.compound].grip)); // less grip: damage, dirty air, old or harder tyres
  }
}

// Contact between cars: two boxes the size of the bodywork, with narrower noses. Pushes them apart along the shallowest way out, bounces a little and scrapes.
const FRONT = 2.75, BACK = -2.45, HW = 0.95, NOSE = 0.3, REST = 0.12, MU = 0.35, SLOP = 0.02;
const SHAPE = [[FRONT, HW - NOSE], [FRONT - 0.5, HW], [BACK + 0.15, HW], [BACK, HW - 0.15], [BACK, 0.15 - HW], [BACK + 0.15, -HW], [FRONT - 0.5, -HW], [FRONT, NOSE - HW]], PA = SHAPE.map(() => [0, 0]), PB = SHAPE.map(() => [0, 0]), N_ = SHAPE.length;
const outline = (c, o) => { const cs = Math.cos(c.hd), sn = Math.sin(c.hd); for (let i = 0; i < N_; i++) { const [x, y] = SHAPE[i]; o[i][0] = c.x + cs * x - sn * y; o[i][1] = c.y + sn * x + cs * y; } };
// deepest push needed along the outward normals of P's edges; null when a gap exists
function axis(P_, Q, best) {
  for (let i = 0; i < N_; i++) { const a = P_[i], b = P_[(i + 1) % N_], ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey), nx = ey / l, ny = -ex / l; let d = Infinity, k = 0; for (let q = 0; q < N_; q++) { const v = (Q[q][0] - a[0]) * nx + (Q[q][1] - a[1]) * ny; if (v < d) { d = v; k = q; } } if (d >= 0) return null; if (d > best.d) { best.d = d; best.nx = nx; best.ny = ny; best.q = k; best.Q = Q; best.P = P_; } } return best;
}
const inside = (x, y, P_) => { for (let i = 0; i < N_; i++) { const a = P_[i], b = P_[(i + 1) % N_]; if ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) < 0) return false; } return true; };
// both: move and push both cars; otherwise only a, because b is driven on another computer. soft: less spin and damage. Returns the closing speed of a new hit.
export function touch(a, b, both = true, soft = false) {
  if (Math.abs(a.z - b.z) > 2) return 0; const dx = b.x - a.x, dy = b.y - a.y; if (dx * dx + dy * dy > 34) return 0;
  outline(a, PA); outline(b, PB); const best = { d: -Infinity }; if (!axis(PA, PB, best)) return 0; if (!axis(PB, PA, best)) return 0;
  let nx = best.nx, ny = best.ny; if (best.P === PB) { nx = -nx; ny = -ny; } const pen = -best.d; // n points from a to b
  let px = 0, py = 0, m = 0; for (const [q, Q] of [[PA, PB], [PB, PA]]) for (const c of q) if (inside(c[0], c[1], Q)) { px += c[0]; py += c[1]; m++; } if (m) { px /= m; py /= m; } else { px = best.Q[best.q][0]; py = best.Q[best.q][1]; }
  const ca = Math.cos(a.hd), sa = Math.sin(a.hd), cb = Math.cos(b.hd), sb = Math.sin(b.hd), fix = Math.max(0, pen - SLOP) * (both ? 0.5 : 0.35), lim = both ? 0.12 : 0.05, mv = Math.min(fix, lim); a.x -= nx * mv; a.y -= ny * mv; if (both) { b.x += nx * mv; b.y += ny * mv; }
  const V = (c, cs, sn, rx, ry) => [c.u * cs - c.v * sn - c.r * ry, c.u * sn + c.v * cs + c.r * rx], rax = px - a.x, ray = py - a.y, rbx = px - b.x, rby = py - b.y, [avx, avy] = V(a, ca, sa, rax, ray), [bvx, bvy] = V(b, cb, sb, rbx, rby), rvx = bvx - avx, rvy = bvy - avy; let vn = rvx * nx + rvy * ny; if (vn >= 0) return 0; if (!both) vn = Math.max(vn, -12);
  const I = P.yawInertia * (soft ? 4 : 1.5), im = 1 / a.mass + 1 / b.mass, ra = rax * ny - ray * nx, rb = rbx * ny - rby * nx, j = (-(1 + REST) * vn) / (im + (ra * ra + rb * rb) / I), tx = -ny, ty = nx, vt = rvx * tx + rvy * ty, ta = rax * ty - ray * tx, tb = rbx * ty - rby * tx, jt = clamp(-vt / (im + (ta * ta + tb * tb) / I), -MU * j, MU * j), ix = j * nx + jt * tx, iy = j * ny + jt * ty, hard = Math.max(0, -vn - 2.5) * (soft ? 0.004 : 0.014);
  const push = (c, cs, sn, s, rx, ry) => { c.u += (s * (ix * cs + iy * sn)) / c.mass; c.v += (s * (-ix * sn + iy * cs)) / c.mass; c.r += (s * (rx * iy - ry * ix)) / I; c.damage = Math.min(0.95, c.damage + hard); c.hit = Math.max(c.hit, -vn * 0.7); };
  push(a, ca, sa, -1, rax, ray); if (both) push(b, cb, sb, 1, rbx, rby); return -vn;
}

// speed plans for the racing line and for running in the left, middle and right of the road
export function racePlan(T, opt) {
  const prof = speedProfile(T, opt), n = T.n, kl = (prof.kl = new Float64Array(n)); for (let i = 0; i < n; i++) { let a = 0, w = 0; for (let q = -6; q <= 6; q++) { const c = 7 - Math.abs(q); a += c * T.k[(i + q + n) % n]; w += c; } kl[i] = a / w; }
  const reach = Math.round(AHEAD / T.step); prof.twist = new Uint8Array(n); for (let i = 0; i < n; i++) { let l = 0, r = 0; for (let q = 0; q < reach; q++) { const k = T.rl.k[(i + q) % n]; if (k > 0.0035) l = 1; else if (k < -0.0035) r = 1; } prof.twist[i] = l & r; }
  prof.lanes = [-3.5, 0, 3.5].map((d) => { const L = Object.create(T); L.rl = null; L.line = new Float64Array(n).fill(d); L.buildLine(); return speedProfile(L, { ...opt, corner: null, scale: opt.scale * 0.95 }); }); return prof;
}
const plans = new Map();
const planFor = (T, fuel) => { const key = T.id + Math.round(fuel / 4); if (!plans.has(key)) plans.set(key, racePlan(T, { plan: T.plan, scale: 0.97, brakeScale: 0.93, corner: T.corner || null, fuel })); return plans.get(key); };
export const GRID_GAP = 8;
export class Race {
  // entries: [{ name, team, human?, remote?, skill? }] in grid order
  constructor(T, lane, entries, { laps = 5, seed = 1, wear = 1, strategy = true, open = false, fuel = null, start = null } = {}) { // open: no lights and no finish, for practice and hot laps
    this.T = T; this.lane = lane; this.laps = open ? Infinity : laps; this.open = open; this.fuel0 = fuel ?? Math.min(100, 4 + laps * 1.6); this.rnd = seeded(seed * 7919 + 13); this.t = 0; this.state = 'grid'; this.lights = 0; this.lightT = 0; this.hold = 0.6 + this.rnd() * 2.2; this.events = []; this.seed = seed;
    const prof = (this.prof = entries.some((e) => !e.remote) ? planFor(T, this.fuel0) : null), boxOf = (team) => Math.max(0, lane.teams.indexOf(team));
    this.cars = entries.map((e, k) => {
      const car = new Car(T, { deployMap: T.plan }); car.lane = lane; car.fuel = this.fuel0; car.wearScale = wear; const s = T.slot.s - GRID_GAP * k; if (start && e.human) car.reset(start.s, start.d, start.v); else car.reset(s, T.slot.side * (k % 2 ? -1 : 1) * 3.3, 0); car.fuel = this.fuel0; fitTyres(car, e.tyre ? e.tyre : e.human ? 'S' : this.rnd() < 0.5 ? 'S' : 'M');
      const c = { ...e, i: k, car, prog: car.loc.s > T.length / 2 ? car.loc.s - T.length : car.loc.s, last: car.lapS, lap: 0, best: null, lapStart: 0, times: [], pos: k + 1, box: boxOf(e.team), stops: 0, penalty: 0, finish: null, out: false, gap: 0 };
      if (!e.human && !e.remote) { Object.assign(car.assists, { tc: 1, abs: 1, autoGears: true, autoAero: true, steer: 3 }); c.ai = new Racer(T, prof, e.skill ?? 0.96, this.rnd); const b = c.ai; b.off = car.loc.d - T.line[car.loc.i]; b.want = car.loc.d; if (strategy && laps >= 4) c.stopLap = Math.max(1, Math.min(laps - 2, Math.round(laps * (0.35 + this.rnd() * 0.3)))); }
      return c;
    });
    this.me = this.cars.find((c) => c.human) || null; this.order = [...this.cars]; if (open) this.state = 'race';
  }
  startLights(hold) { if (this.state === 'grid') { this.state = 'lights'; this.lightT = 0; if (hold) this.hold = hold; } }
  // the AI drives a human's car: the cool-down lap after the flag, and test runs
  takeWheel(c, skill = 0.9) { const b = (c.pilot = new Racer(this.T, this.prof, skill, this.rnd)); b.off = c.car.loc.d - this.T.line[c.car.loc.i]; b.want = c.car.loc.d; b.react = 0; }
  // back to the racing line at walking pace, for a human who is stuck
  recover(c) { const car = c.car, s = car.lapS, v = car.wrecked || car.speed < 15 || car.inPit ? 0 : 15, keep = [car.t, car.soc, car.damage], i = Math.round(s / this.T.step) % this.T.n, W = car.w.map((w) => [w.temp, w.core, w.wear]); car.reset(s, this.T.line[i], v); [car.t, car.soc] = keep; car.damage = this.open ? 0 : Math.min(0.6, keep[2]); car.w.forEach((w, k) => { [w.temp, w.core, w.wear] = W[k]; }); car.pitted = false; c.visit = null; c.ghosted = 2; if (c.pilot) { c.pilot.i = -1; c.pilot.dT = null; c.pilot.off = 0; } }
  emit(type, o = {}) { this.events.push({ type, ...o }); }
  // control: what the human is doing. Returns nothing; read .events afterwards.
  // Steps of at most 1/120 s, so cars never pass into each other at speed and the result hardly depends on the frame rate.
  update(dt, control) { const n = Math.max(1, Math.ceil(dt * 120 - 0.01)); for (let k = 0; k < n; k++) this.tick(dt / n, control); this.score(dt); }
  tick(dt, control) {
    const T = this.T, go = this.state === 'race' || this.state === 'done';
    if (this.state === 'lights') { this.lightT += dt; const n = Math.min(5, Math.floor(this.lightT)); if (n !== this.lights) { this.lights = n; this.emit('light', { n }); } if (this.lightT > 5 + this.hold) { this.lights = 0; this.state = 'race'; this.t = 0; this.emit('go'); for (const c of this.cars) c.lapStart = 0; } }
    if (go) this.t += dt; const me = this.me; // once the winner is home the others have LATE seconds to finish
    if (this.flag && me && !this.open && me.finish == null && !me.out && (this.late = (this.late || 0) + dt) > LATE) { me.out = true; this.state = 'done'; this.emit('late', { c: me }); }
    const idle = { steer: 0, throttle: 0, brake: 1, up: false, down: false, aero: false, overtake: false };
    for (const c of this.cars) {
      const car = c.car; if (c.remote) continue; let ctl = idle;
      if (c.human && c.out) ctl = idle; else if (c.human) { if (c.visit && (c.auto || c.pilot)) ctl = c.visit.auto(dt, this.unsafe(c)); else if (c.pilot && go) { c.pilot.plan(c, this.cars, dt); ctl = c.pilot.drive(car); } else ctl = control; if (!go && this.state !== 'lights') ctl = idle; c.ghosted = Math.max(0, (c.ghosted || 0) - dt); }
      else if (go && !c.out) { if (c.visit) ctl = c.visit.auto(dt, this.unsafe(c)); else { c.ai.plan(c, this.cars, dt); ctl = this.t < c.ai.react ? idle : c.ai.drive(car); this.rescue(c, dt); if (c.finish != null) c.pace = 0.8; } }
      this.slipstream(c); car.limiter = c.visit && car.inPit && car.loc.s > this.lane.limit[0] && car.loc.s < this.lane.limit[1] ? this.lane.vmax : false; car.update(dt, ctl);
      if (this.state === 'lights' && c.human && !c.jumped && Math.abs(car.loc.s - c.last) > 0.25) { c.jumped = true; c.penalty += 5; this.emit('jump', { c }); }
      if (go) this.pits(c, dt);
    }
    for (let i = 0; i < this.cars.length; i++) for (let j = i + 1; j < this.cars.length; j++) { const a = this.cars[i], b = this.cars[j]; if (a.out || b.out || a.ghosted > 0 || b.ghosted > 0 || this.noContact || a.car.inPit !== b.car.inPit || a.visit?.stationary || b.visit?.stationary) continue; let v = 0; if (a.remote && b.remote) continue; if (a.remote) v = touch(b.car, a.car, false); else if (b.remote) v = touch(a.car, b.car, false); else { const ai = !a.human && !b.human; if (ai && (a.lost || b.lost)) continue; v = touch(a.car, b.car, true, ai); } if (v > 1) this.hitBetween(a, b, v); }
  }
  hitBetween(a, b, v) { const k = a.i * 64 + b.i, was = (this.hits ||= new Map()).get(k); if (was && this.t - was.t < 0.5 && v < was.v * 1.5) return; this.hits.set(k, { t: this.t, v }); this.emit('contact', { a, b, v }); } // one bang per bump, not one per step
  slipstream(c) { // the hole in the air behind another car
    let t = 0; if (!c.car.inPit && c.car.speed > 30) for (const o of this.cars) { if (o === c || o.out || o.car.inPit) continue; const dx = o.car.x - c.car.x, dy = o.car.y - c.car.y; if (dx * dx + dy * dy > 4900) continue; const h = c.car.hd, f = dx * Math.cos(h) + dy * Math.sin(h), s = Math.abs(-dx * Math.sin(h) + dy * Math.cos(h)); if (f > 4 && f < 70) t = Math.max(t, (1 - f / 70) * clamp(1.5 - s / 1.8, 0, 1)); }
    c.car.tow += (Math.min(1, t * 1.3) - c.car.tow) * 0.1; c.behind = t > 0.2;
  }
  unsafe(c) { if (c.visit.phase !== 'out' && !c.visit.stationary) { // queue behind a car in the lane
      for (const o of this.cars) if (o !== c && o.car.inPit && !o.out) { const g = o.car.loc.s - c.car.loc.s; if (g > 0 && g < 7.5 + c.car.speed * 0.3 && Math.abs(o.car.loc.d - c.car.loc.d) < 2) return true; } return false; }
    return this.cars.some((o) => o !== c && o.car.inPit && !o.out && o.car.loc.s < c.car.loc.s && o.car.loc.s > c.car.loc.s - 22 && Math.abs(o.car.loc.d) < 2 && Math.abs(c.car.loc.d) > 2.4 && o.car.speed > 8); }
  pits(c, dt) {
    const car = c.car, lane = this.lane, s = car.lapS;
    if (c.human && c.auto && c.wantPit && !c.visit && s > lane.ms[0] - 4 && s < lane.ms[lane.enter] - 40 && !car.wrecked) { c.visit = new PitVisit(lane, car, c.box, c.nextTyre || 'M', this.rnd); c.wantPit = false; this.emit('pitin', { c }); }
    if (c.ai && !c.visit && c.finish == null && (c.stopLap === c.lap || car.damage > 0.35) && s > lane.ms[0] - 4 && s < lane.ms[lane.enter] - 30 && c.lap < this.laps) { c.visit = new PitVisit(lane, car, c.box, car.compound === 'S' ? 'M' : this.rnd() < 0.5 ? 'S' : 'H', this.rnd); c.stopLap = -1; }
    if (!c.visit && car.inPit) { c.visit = new PitVisit(lane, car, c.box, c.nextTyre || 'M', this.rnd); this.emit('pitin', { c }); } if (!c.visit) return;
    const e = c.visit.update(dt); if (c.human && !c.auto && car.inPit && c.visit.phase !== 'stop') { const z = car.loc.s > lane.limit[0] + 3 && car.loc.s < lane.limit[1]; if (z && car.speed > lane.vmax + 1.5 && !c.visit.fined) { c.visit.fined = true; c.penalty += 5; this.emit('speeding', { c }); } }
    if (e === 'go') { c.stops++; this.emit('pitgo', { c, time: c.visit.service }); } else if (e) this.emit('fitted', { c });
    if (!car.inPit && car.pitted && c.visit.t > 4 && s > lane.ms[lane.leave] - lane.main.length - 5 && s < 2000) { car.pitted = false; c.visit = null; this.emit('pitout', { c }); const b = c.ai || c.pilot; if (b) { b.dT = null; b.off = car.loc.d - this.T.line[car.loc.i]; b.want = car.loc.d; b.i = -1; } }
    else if (!car.inPit && !car.pitted && c.visit.t > 12) c.visit = null; // missed the entry
  }
  rescue(c, dt) { // an AI car that is stuck or facing the wrong way is put back on the track
    const car = c.car, along = Math.cos(car.hd) * car.loc.tx + Math.sin(car.hd) * car.loc.ty; c.stuck = car.speed < 4 && this.t > 5 ? (c.stuck || 0) + dt : along < 0 ? (c.stuck || 0) + dt : 0; c.lost = this.t > 4 && (along < 0.6 || car.speed < 7); /* spun or stopped: other AI cars are waved past */ c.ghosted = Math.max(0, (c.ghosted || 0) - dt); if (c.stuck < 3.5 && !car.wrecked) return;
    if (car.wrecked) { c.out = true; this.emit('retired', { c }); return; } const s = car.loc.s, dmg = car.damage, keep = car.w.map((w) => w.wear), soc = car.soc, t = car.t; car.reset(s, this.T.line[car.loc.i], 18); car.damage = dmg; car.soc = soc; car.t = t; car.w.forEach((w, k) => { w.wear = keep[k]; w.temp = 85; }); c.stuck = 0; c.ghosted = 2.5; c.ai.i = -1; c.ai.off = 0; c.ai.dT = null; }
  score() {
    const T = this.T, N = T.length, race = this.state === 'race' || this.state === 'done';
    for (const c of this.cars) {
      if (c.remote) continue; const s = c.car.lapS; let ds = s - c.last; c.last = s; if (ds < -N / 2) ds += N; else if (ds > N / 2) ds -= N; c.prog += ds; if (!race || c.out) continue;
      const lap = Math.floor(c.prog / N); if (lap > c.lap) { c.lap = lap; const late = c.car.speed > 5 ? (c.prog - lap * N) / c.car.speed : 0, at = this.t - late, lt = at - c.lapStart; c.times.push(lt); c.lapStart = at; if (c.best == null || lt < c.best) c.best = lt; this.emit('lap', { c, time: lt });
        if (c.finish == null && (lap >= this.laps || this.flag)) { c.finish = at + c.penalty; c.laps = lap; if (!this.flag) { this.flag = true; this.emit('flag', { c }); } this.emit('finish', { c }); if (c === this.me) { this.state = 'done'; this.takeWheel(c); } if (c.pilot) c.pilot.skill = 0.85; } }
    }
    const key = (c) => (c.finish != null ? 1e9 + c.laps * 1e6 - c.finish : c.out ? -1e9 + c.prog : c.prog); this.order.sort((a, b) => key(b) - key(a)); this.order.forEach((c, i) => { c.pos = i + 1; });
    const lead = this.order[0]; for (const c of this.order) c.gap = c === lead ? 0 : c.finish != null && lead.finish != null ? c.finish - lead.finish : (lead.prog - c.prog) / Math.max(25, c.car.speed * 0.6 + 26);
  }
}
