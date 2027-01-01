// A session with several cars: grid, start lights, AI drivers, contact, slipstream, pit stops and the order. No graphics.
import { Stewards } from './stewards.js';
import { CAR as P, COMPOUNDS } from './params.js';
import { Car } from './car.js';
import { Driver } from './driver.js';
import { speedProfile } from './profile.js';
import { PitVisit, fitTyres } from './pit.js';
import { PowerUps } from './powerups.js';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const seeded = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

export const LATE = 150; // s

// How good the AI is. skill is how much of the car's cornering grip a driver uses (0.6 to 1); aggression (0 to 1) is how hard they attack, defend and
// squeeze; mistakes (0 to 1) is how often they get one wrong. The lap time that goes with each skill is in public/tracks/<id>/ai.json.
const LEVELS = [0.6, 0.7, 0.8, 0.9, 0.97, 1.0], BRAKE = (s) => s - 0.04, LANE = 2.7;
const lapAt = (table, s) => { let k = 0; while (k < table.length - 2 && table[k + 1][0] < s) k++; const [a, b] = [table[k], table[k + 1]]; return a[1] + ((s - a[0]) / (b[0] - a[0])) * (b[1] - a[1]); };
export const skillAt = (table, time) => { let k = 0; while (k < table.length - 2 && table[k + 1][1] > time) k++; const [a, b] = [table[k], table[k + 1]]; return clamp(a[0] + ((time - a[1]) / (b[1] - a[1])) * (b[0] - a[0]), table[0][0], table.at(-1)[0]); };
export const SLOWEST = 0.2; // level 0 laps this much slower than level 100, and every step in between is the same amount of time
export const levelTime = (table, level) => table.at(-1)[1] * (1 + SLOWEST * (1 - level / 100));
export const levelOf = (table, time) => clamp(Math.round(100 * (1 - (time / table.at(-1)[1] - 1) / SLOWEST)), 0, 100);
// the skill of the i-th best driver in a field led by this level. spread: lap time lost per place
export const fieldSkill = (table, level, i, spread = 0.0011) => skillAt(table, levelTime(table, level) * (1 + spread * i));
export { lapAt };

// speed plan for one driver: between the two nearest prepared ones
function ownPlan(bank, skill) {
  let k = 0; while (k < LEVELS.length - 2 && LEVELS[k + 1] < skill) k++; const A = bank[k], B = bank[k + 1], f = clamp((skill - LEVELS[k]) / (LEVELS[k + 1] - LEVELS[k]), 0, 1), mix = (a, b) => a.map((v, i) => v + (b[i] - v) * f);
  return { ...B, v: mix(A.v, B.v), aim: mix(A.aim, B.aim), lanes: A.lanes.map((l, i) => ({ aim: mix(l.aim, B.lanes[i].aim) })) };
}
// A racing driver: follows the line, attacks and defends, leaves room alongside, and tucks in behind when there is no way by.
export class Racer extends Driver {
  constructor(T, bank, skill, rnd, { aggression = 0.5, mistakes = 0.3 } = {}) {
    const prof = ownPlan(bank, skill); super(T, prof); this.kl = prof.kl; this.twist = prof.twist; this.hold_ = 0; this.dT = null; this.skill = skill; this.rnd = rnd; this.agg = clamp(0.25 + 0.75 * aggression + (rnd() - 0.5) * 0.25, 0, 1); this.err = mistakes;
    this.want = 0; this.side = 0; this.sideT = 0; this.think = rnd() * 0.05; this.mood = 0; this.moodT = 0; this.slip = 0; this.slipT = 0; this.stuck = 0; this.cover = 0; this.coverT = 0; this.boost = false; this.react = 0.16 + rnd() * 0.12 + (1 - skill) * 0.5;
  }
  // fastest safe speed behind a car: enough room to stop as hard as it can
  follow(gap, ov, early, v) { const B = (0.74 + 0.1 * this.agg) * (15 + 0.0045 * (ov * ov + Math.max(v, ov) ** 2) / 2), tau = 0.13 + (1 - this.agg) * 0.07 + early * 0.09 + clamp((v - ov) / 65, 0, 0.16), g = gap - 5.9 - (1 - this.agg) * 0.8; if (g <= 0) return Math.max(0, ov - 1.5 + g * 2); return Math.min(Math.sqrt(B * B * tau * tau + ov * ov + 2 * B * g) - B * tau, ov + 2 + g * 1.4); }
  plan(me, cars, dt) {
    const T = this.T, car = me.car, L = car.loc, v = car.speed, N = T.length; this.think -= dt; this.sideT -= dt; this.coverT -= dt; this.moodT -= dt; this.slipT -= dt;
    if (this.moodT < 0) { this.moodT = 4 + this.rnd() * 8; this.mood = (this.rnd() - 0.6) * 0.012; }
    if (this.think <= 0) {
      this.think = 0.05; const i = L.i, line = T.line[i], kb = this.kl[i], kf = this.kl[(i + 4) % T.n], tight = Math.abs(kf) > Math.abs(kb) ? kf : kb, inner = Math.max(0, 1 / Math.max(1e-4, Math.abs(tight)) - 11.5), room = [Math.min(line, Math.max(-L.wr + 1.15, tight < 0 ? -inner : -99)), Math.max(line, Math.min(L.wl - 1.15, tight > 0 ? inner : 99))], /* no lane tighter than the car can turn */ d = L.d, early = clamp(1 - me.prog / 1400, 0, 1), P_ = this.prof, corner = P_.corner[i], dir = P_.bend[i]; const heldBy = []; let lo = room[0], hi = room[1], want = line, cap = 999, near = null, ng = 1e9, beside = false, chase = null, cg = 1e9;
      const others = []; for (const o of cars) { if (o === me || o.out || o.car.inPit || o.ghosted > 0) continue; const x = o.prog - me.prog; let g = x - Math.round(x / N) * N; if (g < -40 || g > 200) continue; const od = o.car.loc.d; if (Math.abs(g) < 45) { const w = d - od; g = Math.sign(g || 1) * Math.sqrt(Math.max(0, (o.car.x - car.x) ** 2 + (o.car.y - car.y) ** 2 - w * w)); } /* close by, the real distance: the inside of a bend is a shorter way round */ others.push([o, g, od, o.car.speed]); }
      for (const [o, g, od, ov] of others) {
        // Reserve the lane until the rear axle clears. A nose catching a much
        // slower car still has to brake until there is real lateral clearance.
        const reach = 8.4 + clamp((g > 0 ? 1 : -1) * (v - ov) * 0.55, 0, 9);
        if (Math.abs(g) < reach && Math.abs(d - od) > 1.35) { // side by side: leave the other car its piece of road
          beside = true; const gap = LANE + 0.25 * early + 0.18 + Math.min(0.8, Math.abs(o.car.r) * v * 0.025) - 0.25 * this.agg; if (d > od) lo = Math.max(lo, od + gap); else hi = Math.min(hi, od - gap);
          if (g > 4 && Math.abs(d - od) < 2.45) cap = Math.min(cap, this.follow(g, ov, early, v));
          // Stay parallel instead of both trying to reach the apex.
          want = this.beside ? this.want : d;
          // Two cars don't stay level through a corner: the one outside gives way unless it is ahead, the one inside only when it is clearly behind. Dropping in quickly costs both of them least.
          const outside = dir && Math.sign(d - od) !== dir;
          if (g > (outside ? -0.7 : this.twist[i] ? 1.4 : 3.4) && corner < 42)
            cap = Math.min(cap, Math.max(10, ov - 3));
        } else if (g > 0) {
          if (g < ng && g < 16 + v * 0.5 + Math.max(0, v - ov) * 2.2) { ng = g; near = o; } const parallel = (this.side && o === this.target) || (this.beside && g < 10);
          const there = parallel ? d - od : T.line[o.car.loc.i] + clamp(d - line, -3, 3) - od; /* am I heading for the piece of road it is on? */ if (Math.abs(d - od) < 2.35 || (Math.abs(there) < 2.4 && g < 20 + 0.62 * v)) heldBy.push([o, Math.max(ov < 3 && g > 7.5 ? 5 : 0, this.follow(g, ov, early, v))]);
        } else if (-g < cg) { cg = -g; chase = o; }
      }
      const free = (x, gMax) => x > room[0] - 0.1 && x < room[1] + 0.1 && !others.some(([o, g, od]) => o !== near && g > -9 - Math.max(0, o.car.speed - v) && g < gMax && Math.abs(od - x) < 2.65);
      // A run on a straight: with room to pull out there is no need to keep the distance that following would, so it can use the whole slipstream
      const train = near && others.some(([o, g]) => o !== near && g > ng + 4 && g < ng + 10 + 0.2 * v), run = near && !beside && (!train || this.stuck > 4) && P_.zone[i] && corner > 90 && early < 0.5 && ng > 8 + Math.max(0, v - near.car.speed) * 0.6 && (free(near.car.loc.d + LANE + 0.1, ng + 9) || free(near.car.loc.d - LANE - 0.1, ng + 9)); for (const [o, c] of heldBy) if (!(run && o === near)) cap = Math.min(cap, c);
      if (near && !beside) {
        const ov = near.car.speed, od = near.car.loc.d, closing = v - ov, held = run || this.cap < this.at(P_.v, i + 8) * 0.985; this.stuck = clamp(this.stuck + (held && ng < 12 + v * 0.4 ? 0.05 : -0.08), 0, 12); const blocked = ov < v * 0.6 || near.lost || near.car.damage > 0.25;
        const keen = closing > 0.95 - this.agg * 0.7 || this.stuck > (train ? 5 : 2.1) - 1.6 * this.agg, space = P_.zone[i] && (corner > (this.twist[i] ? 90 : 60) || (!this.twist[i] && corner > 30 && ng < 12)), reach = 8.5 + Math.max(0, closing) * (1 + 0.5 * this.agg) + 2.5 * this.agg + (corner < 200 ? (0.09 + 0.06 * this.agg) * v : 0); /* stay in the tow until it is time to pull out: when the run is about to end in its gearbox, or to be on the inside before braking */
        const committed = this.side && this.target === near && this.sideT > 0 && ng < 32 && free(od + this.side * (LANE + 0.1), ng + 9);
        if (committed || blocked || ((keen || (corner < 200 && !train)) && space && ng < reach)) {
          if (!this.side || this.sideT <= 0 || this.target !== near) { const a = od + LANE + 0.1, b = od - LANE - 0.1, fa = free(a, ng + 11), fb = free(b, ng + 11), here = d > od ? 1 : -1; this.side = dir > 0 && fa ? 1 : dir < 0 && fb ? -1 : fa && fb ? here : fa ? 1 : fb ? -1 : 0; this.sideT = blocked ? 2.5 : 2.1; }
        } else this.side = 0;
        this.target = near; if (this.side) want = od + this.side * (LANE + 0.1);
      } else { this.target = null; this.side = 0; this.stuck = Math.max(0, this.stuck - 0.1); }
      // cover the inside once when somebody lines up a move, but never move across a car that is already there
      if (chase && !beside && !this.side && cg > 7.5 && cg < 9 + v * 0.15 && chase.car.speed > v + 1 && P_.zone[i] && corner > 60 && corner < 260 && early < 0.1) { if (this.coverT <= 0) { this.coverT = 9; this.cover = this.rnd() < this.agg * 0.75 ? dir : 0; } } else if (corner < 50 || !chase || cg > 30) this.cover = 0;
      if (this.cover && !near && !beside) want = clamp(line + this.cover * 2.2, room[0] + 0.6, room[1] - 0.6);
      const straight = corner > 60 && P_.lim[i] > v + 6; this.boost = straight && car.soc > 0.6 && ((this.side !== 0 && ng < 30) || (near && ng < v * 0.45 && car.soc > 1.3 && P_.zone[i]) || (chase && cg < v * 0.35 && chase.car.speed > v - 1 && car.soc > 1.6));
      // now and then somebody brakes too late or gets a corner wrong, more often with a car on their tail
      if (this.err > 0 && this.slipT < -6 && corner < 130 && corner > 90 && v > 45) { this.slipT = 0; const press = chase && cg < 20 ? 1.7 : 1; if (this.rnd() < this.err * 0.045 * press * (1 + 4 * (1 - this.skill)) && !beside && cap > v + 4) { this.slipT = 3.2; this.slip = 0.03 + this.rnd() * 0.05; } }
      if (lo > hi) lo = hi = clamp((lo + hi) / 2, room[0], room[1]); this.want = clamp(clamp(want, room[0], room[1]), lo, hi); this.cap = cap; this.wantLine = line; this.beside = beside;
    }
    const x = L.i + L.f, line = this.at(T.line, x), free = !this.side && !this.cover && !this.beside && Math.abs(this.want - this.wantLine) < 0.05, was = this.off, rate = clamp(0.8 + v * 0.06, 0.5, 4.2) * dt; // hold a lane when there is company, drift back to the line when there isn't
    if (this.dT == null) this.dT = L.d; const d0 = this.dT, e0 = -L.wr + 1.2, e1 = L.wl - 1.2; if (free) { const r2 = Math.min(rate, 2.6 * dt), swing = line + was - d0, come = swing * was > 0 ? swing * clamp((Math.abs(was) - 0.3) / 2.5, 0, 1) : 0, w2 = was - clamp(come, -Math.abs(was), Math.abs(was)); /* well off the line and the line is sweeping this way: hold the lane and let it arrive */ this.dT = clamp(line + w2 + clamp(-w2, -r2, r2), Math.min(e0, line), Math.max(e1, line)); this.off = this.dT - line; } else { this.dT += clamp(this.want - this.dT, -rate, rate); this.off = this.dT - line; }
    this.hold_ += clamp((free && Math.abs(this.off) < 1.6 ? 0 : 1) - this.hold_, -2.5 * dt, 2.5 * dt); const ov = dt > 0 ? (this.off - was) / dt : 0; if (dt > 0) this.dV = (this.dV || 0) + (clamp((this.dT - d0) / dt, -12, 12) - (this.dV || 0)) * Math.min(1, dt * 20); this.offV += (clamp(ov, -12, 12) - this.offV) * Math.min(1, dt * 20);
    const W = car.w, worn = Math.max(W[0].wear, W[1].wear, W[2].wear, W[3].wear), wrong = this.slipT > 0 ? (this.slipT > 1.7 ? this.slip : -0.05) : 0; // too fast in, then slow out
    this.pace = (1 + this.mood + wrong) * (me.pace ?? 1) * (this.beside && this.twist[L.i] ? 0.985 : 1) * (1 - 0.02 * clamp(1 - me.prog / 700, 0, 1)) * (1 - 0.34 * car.damage - 0.025 * car.tow * Math.min(1, v / 55) - 0.07 * worn - 0.5 * (1 - COMPOUNDS[car.compound].grip)); // less grip: damage, dirty air, old or harder tyres
  }
  drive(car) { const o = super.drive(car); o.overtake = this.boost && o.throttle > 0.95; return o; }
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
  const I = P.yawInertia * (soft ? 4 : 1.5), ma = a.mass * (a.heft || 1), mb = b.mass * (b.heft || 1), /* a wrecking ball weighs more */ im = 1 / ma + 1 / mb, ra = rax * ny - ray * nx, rb = rbx * ny - rby * nx, j = (-(1 + REST) * vn) / (im + (ra * ra + rb * rb) / I), tx = -ny, ty = nx, vt = rvx * tx + rvy * ty, ta = rax * ty - ray * tx, tb = rbx * ty - rby * tx, jt = clamp(-vt / (im + (ta * ta + tb * tb) / I), -MU * j, MU * j), ix = j * nx + jt * tx, iy = j * ny + jt * ty, hard = Math.max(0, -vn - 2.5) * (soft ? 0.004 : 0.014);
  const push = (c, m, cs, sn, s, rx, ry) => { c.u += (s * (ix * cs + iy * sn)) / m; c.v += (s * (-ix * sn + iy * cs)) / m; c.r += (s * (rx * iy - ry * ix)) / I; c.impact(rx * cs + ry * sn, ry * cs - rx * sn, Math.min(0.95 - c.damage, hard * 2)); c.hit = Math.max(c.hit, -vn * 0.7); };
  push(a, ma, ca, sa, -1, rax, ray); if (both) push(b, mb, cb, sb, 1, rbx, rby); return -vn;
}

// speed plans for the racing line and for running in the left, middle and right of the road
export function racePlan(T, opt) {
  const prof = speedProfile(T, opt), n = T.n, kl = (prof.kl = new Float64Array(n)); for (let i = 0; i < n; i++) { let a = 0, w = 0; for (let q = -6; q <= 6; q++) { const c = 7 - Math.abs(q); a += c * T.k[(i + q + n) % n]; w += c; } kl[i] = a / w; }
  prof.corner = new Float32Array(n); prof.bend = new Int8Array(n); /* metres to the next corner, and which way it goes */ { let dist = 999, way = 0; for (let i = 2 * n - 1; i >= 0; i--) { const k = T.rl.k[i % n]; if (Math.abs(k) > 0.0055) { dist = 0; way = Math.sign(k); } else dist += T.step; prof.corner[i % n] = dist; prof.bend[i % n] = way; } }
  // slow: the lowest speed in the next 130 m. zone: a pass can work here, because the next corner needs hard braking or is still far away. In quick corners anything off the line is far too slow
  prof.slow = new Float32Array(n); prof.zone = new Uint8Array(n); { const m = Math.round(130 / T.step); for (let i = 0; i < n; i++) { let v = 999; for (let q = 0; q <= m; q++) v = Math.min(v, prof.v[(i + q) % n]); prof.slow[i] = v; }
    for (let i = 0; i < n; i++) { const d = prof.corner[i], c = (i + Math.round(d / T.step)) % n; let top = 0; for (let q = 0; q * T.step <= d; q++) top = Math.max(top, prof.v[(i + q) % n]); prof.zone[i] = d > 450 || prof.slow[c] < 0.7 * top ? 1 : 0; } }
  const reach = Math.round(200 / T.step); prof.twist = new Uint8Array(n); for (let i = 0; i < n; i++) { let l = 0, r = 0; for (let q = 0; q < reach; q++) { const k = T.rl.k[(i + q) % n]; if (k > 0.0035) l = 1; else if (k < -0.0035) r = 1; } prof.twist[i] = l & r; }
  prof.lanes = [-3.5, 0, 3.5].map((d) => { const L = Object.create(T); L.rl = null; L.line = new Float64Array(n).fill(d); L.buildLine(); return speedProfile(L, { ...opt, corner: null, scale: opt.scale * 0.985 }); }); return prof;
}
const plans = new Map(); // one speed plan per skill level, worked out when somebody of that skill first drives
const planFor = (T, fuel, flying, k) => { const key = `${T.id} ${Math.round(fuel / 4)} ${k} ${flying} ${T.wet}`; if (!plans.has(key)) plans.set(key, racePlan(T, { plan: flying ? T.planQ : T.plan, quali: flying, scale: LEVELS[k], brakeScale: BRAKE(LEVELS[k]), corner: T.corner || null, fuel })); return plans.get(key); };
const bankFor = (T, fuel, flying) => new Proxy([], { get: (_, k) => planFor(T, fuel, flying, +k) });
export const GRID_GAP = 8, FRONT_TYRE = P.wheelbase * (1 - P.frontWeight) + P.wheelRadius; // m from the car's middle to the front edge of its front tyres
// Where a car stands for the k-th grid place: its front tyres just behind the line of its box, the nose out over it
export const gridSpot = (T, k) => ({ s: T.slot.s - GRID_GAP * k - FRONT_TYRE - 0.05, d: T.slot.side * (k % 2 ? -1 : 1) * 3.3 });
const AIDS = { tc: 1, abs: 1, autoGears: true, autoAero: true, steer: 3 }; // the AI's hands and feet
export class Race {
  // entries: [{ name, team, human?, remote?, skill? }] in grid order
  constructor(T, lane, entries, { laps = 5, seed = 1, wear = 1, strategy = true, open = false, fuel = null, start = null, power = false, catchUp = false, flying = false } = {}) { // flying: one fast lap at a time, on qualifying's electric rules; open: no lights and no finish, for practice and hot laps
    this.T = T; this.lane = lane; this.laps = open ? Infinity : laps; this.open = open; this.fuel0 = fuel ?? Math.min(100, 4 + laps * 1.6); this.rnd = seeded(seed * 7919 + 13); this.t = 0; this.state = 'grid'; this.lights = 0; this.lightT = 0; this.hold = 0.6 + this.rnd() * 2.2; this.events = []; this.seed = seed;
    const bank = (this.bank = bankFor(T, this.fuel0, flying)), boxOf = (team) => Math.max(0, lane.teams.indexOf(team));
    this.cars = entries.map((e, k) => {
      const car = new Car(T, { deployMap: flying ? T.planQ : T.plan, quali: flying }); car.lane = lane; car.fuel = this.fuel0; car.easy = power === 2 && !!e.human; car.wearScale = wear; const spot = gridSpot(T, k); if (start && e.human) car.reset(start.s, start.d, start.v); else car.reset(spot.s, spot.d, 0); car.fuel = this.fuel0; const dry = e.tyre || (e.human || this.rnd() < 0.5 ? 'S' : 'M'); fitTyres(car, T.wet ? 'I' : dry);
      const c = { ...e, i: k, car, prog: car.loc.s > T.length / 2 ? car.loc.s - T.length : car.loc.s, last: car.lapS, lap: 0, best: null, lapStart: 0, times: [], pos: k + 1, box: boxOf(e.team), stops: 0, penalty: 0, finish: null, out: false, gap: 0 };
      if (!e.human && !e.remote) { Object.assign(car.assists, AIDS); c.ai = new Racer(T, bank, e.skill ?? 0.96, this.rnd, e); const b = c.ai; b.off = car.loc.d - T.line[car.loc.i]; b.want = car.loc.d; if (strategy && laps >= 4 && !T.wet /* one set of intermediates lasts */) c.stopLap = Math.max(1, Math.min(laps - 2, Math.round(laps * (0.35 + this.rnd() * 0.3)))); }
      return c;
    });
    this.me = this.cars.find((c) => c.human) || null; this.order = [...this.cars]; if (open) this.state = 'race'; this.power = power || catchUp ? new PowerUps(this, { items: power, catchUp: !!catchUp }) : null; this.stewards = open || power ? null : new Stewards(this);
  }
  startLights(hold) { if (this.state === 'grid') { this.state = 'lights'; this.lightT = 0; if (hold) this.hold = hold; } }
  // the AI drives a human's car: the cool-down lap after the flag, and test runs
  takeWheel(c, skill = 0.85) { const b = (c.pilot = new Racer(this.T, this.bank, skill, this.rnd, { mistakes: 0 })); Object.assign(c.car.assists, AIDS); b.off = c.car.loc.d - this.T.line[c.car.loc.i]; b.want = c.car.loc.d; b.react = 0; }
  // an AI car whose computer left the room is driven here from now on
  adopt(c) { const car = c.car, L = car.loc, keep = [car.damage, car.compound, car.parts]; c.remote = false; car.reset(L.s, clamp(L.d, 1.2 - L.wr, L.wl - 1.2), car.u); [car.damage, car.compound, car.parts] = keep; car.lane = this.lane; Object.assign(car.assists, AIDS); c.last = car.lapS; c.net = null; c.visit = null; c.ghosted = 1; c.ai = new Racer(this.T, this.bank, c.skill ?? 0.9, this.rnd, c); c.ai.off = car.loc.d - this.T.line[car.loc.i]; c.ai.want = car.loc.d; c.ai.react = 0;
    /* its last known speed may be far too quick for where it was guessed to be (a braking zone): start no faster than it could still slow for every corner ahead */
    const ai = c.ai, aim = ai.prof.aim, n = this.T.n, h = this.T.step, i = ai.lineNear(car.x, car.y, car.loc.i); let v = car.u; for (let k = 0; k * h < 400; k++) v = Math.min(v, Math.sqrt(aim[(i + k) % n] ** 2 + 2 * 20 * k * h)); if (v < car.u) car.u = v; }
  hand(c) { Object.assign(c, { remote: true, ai: null, visit: null, net: null, from: null }); } // and goes back when that computer turns out to be there after all
  // back to the racing line at walking pace, for a human who is stuck
  recover(c) { const car = c.car, s = car.lapS, v = car.wrecked || car.speed < 15 || car.inPit ? 0 : 15, keep = [car.t, car.soc, car.damage, car.parts], i = Math.round(s / this.T.step) % this.T.n, W = car.w.map((w) => [w.temp, w.core, w.wear]); car.reset(s, this.T.line[i], v); [car.t, car.soc] = keep; const mended = this.open || car.easy; if (!mended) car.parts = keep[3]; car.damage = mended ? 0 : Math.min(0.6, keep[2]); car.w.forEach((w, k) => { [w.temp, w.core, w.wear] = W[k]; }); car.pitted = false; c.visit = null; c.ghosted = 2; if (c.pilot) { c.pilot.i = -1; c.pilot.dT = null; c.pilot.off = 0; } }
  // puts a car somewhere else in the race, as it is: `prog` metres into the race, d metres off the middle, at speed v. The lap it is on mixes two cars' driving, so it can be nobody's best
  moveTo(c, prog, d, v) {
    const car = c.car, T = this.T, N = T.length, s = ((prog % N) + N) % N, keep = Object.fromEntries(['t', 'soc', 'damage', 'parts', 'harvested', 'deployed', 'wrecked'].map((k) => [k, car[k]])), W = car.w.map((w) => [w.temp, w.core, w.wear]);
    car.reset(s, d, v); Object.assign(car, keep); car.w.forEach((w, k) => { [w.temp, w.core, w.wear] = W[k]; }); car.pitted = false; Object.assign(c, { prog, last: s, lap: Math.max(0, Math.floor(prog / N)), seen: prog, close: false, visit: null, ghosted: 2, mixed: true }); car.overtakeOn = false; if (c.fx) c.was = s;
    if (c.stopLap > 0) c.stopLap = Math.max(c.stopLap, c.lap); const b = c.ai || c.pilot; if (b) { b.i = -1; b.dT = null; b.off = car.loc.d - T.line[car.loc.i]; b.want = car.loc.d; }
  }
  emit(type, o = {}) { this.events.push({ type, ...o }); }
  // control: what the human is doing. Returns nothing; read .events afterwards.
  // Steps of at most 1/120 s, so cars never pass into each other at speed and the result hardly depends on the frame rate.
  update(dt, control) { const n = Math.max(1, Math.ceil(dt * 120 - 0.01)); for (let k = 0; k < n; k++) this.tick(dt / n, control); this.score(dt); this.power?.step(dt); }
  tick(dt, control) {
    const T = this.T, go = this.state === 'race' || this.state === 'done';
    if (this.state === 'lights') { this.lightT += dt; const n = Math.min(5, Math.floor(this.lightT)); if (n !== this.lights) { this.lights = n; this.emit('light', { n }); } if (this.lightT > 5 + this.hold) { const over = this.lightT - 5 - this.hold; this.lights = 0; this.state = 'race'; this.t = over > 0.2 ? over : 0; /* joined the start late */ this.emit('go'); for (const c of this.cars) c.lapStart = 0; } }
    if (go) this.t += dt; const me = this.me; // once the winner is home the others have LATE seconds to finish
    if (this.flag && me && !this.open && me.finish == null && !me.out && (this.late = (this.late || 0) + dt) > LATE) { me.out = true; this.state = 'done'; this.emit('late', { c: me }); }
    // Plan against the same positions before advancing any of the cars.
    if (go) for (const c of this.cars) {
      if (!c.remote && !c.out && !c.visit) (c.pilot || c.ai)?.plan(c, this.cars, dt);
    }
    const idle = { steer: 0, throttle: 0, brake: 1, up: false, down: false, aero: false, overtake: false };
    for (const c of this.cars) {
      const car = c.car; if (c.remote) continue; let ctl = idle;
      if (c.human && c.out) ctl = idle; else if (c.human) { if (c.visit && (c.auto || c.pilot)) ctl = c.visit.auto(dt, this.unsafe(c)); else if (c.pilot && go) { ctl = c.pilot.drive(car); } else ctl = control; if (!go && this.state !== 'lights') ctl = idle; c.ghosted = Math.max(0, (c.ghosted || 0) - dt); }
      else if (go && !c.out) { if (c.visit) { const queue = this.unsafe(c); ctl = c.visit.auto(dt, queue); this.rescue(c, dt, queue || c.visit.stationary); } else { ctl = this.t < c.ai.react ? idle : c.ai.drive(car); this.rescue(c, dt); if (c.finish != null) c.pace = 0.8; } }
      this.slipstream(c, dt); car.limiter = c.visit && car.inPit && car.loc.s > this.lane.limit[0] && car.loc.s < this.lane.limit[1] ? this.lane.vmax : false; car.update(dt, ctl);
      if (this.state === 'lights' && c.human && !c.jumped && Math.abs(car.loc.s - c.last) > 0.25) { c.jumped = true; c.penalty += 5; this.emit('jump', { c }); }
      if (go) this.pits(c, dt); if (go) this.stewards?.watch(c, dt);
    }
    for (let i = 0; i < this.cars.length; i++) for (let j = i + 1; j < this.cars.length; j++) { const a = this.cars[i], b = this.cars[j]; if (a.out || b.out || a.ghosted > 0 || b.ghosted > 0 || this.noContact || a.car.inPit !== b.car.inPit || a.visit?.stationary || b.visit?.stationary) continue; let v = 0; if (a.remote && b.remote) continue; if (a.remote || b.remote) v = a.remote ? touch(b.car, a.car, false) : touch(a.car, b.car, false); else { const ai = !a.human && !b.human; if (ai && (a.lost || b.lost)) continue; v = touch(a.car, b.car, true, ai); } if (v > 1) this.hitBetween(a, b, v); }
  }
  hitBetween(a, b, v) { const k = a.i * 64 + b.i, was = (this.hits ||= new Map()).get(k); if (was && this.t - was.t < 0.5 && v < was.v * 1.5) return; this.hits.set(k, { t: this.t, v }); this.emit('contact', { a, b, v }); this.stewards?.contact(a, b, v); } // one bang per bump, not one per step
  slipstream(c, dt) { // the hole in the air behind another car
    let t = 0; const N = this.T.length, other = (o) => { const x = o.prog - c.prog; return Math.abs(x - Math.round(x / N) * N) > 100; }; /* on the other road of a crossing */ if (!c.car.inPit && c.car.speed > 30) for (const o of this.cars) { if (o === c || o.out || o.car.inPit || (this.T.decks.length && other(o))) continue; const dx = o.car.x - c.car.x, dy = o.car.y - c.car.y; if (dx * dx + dy * dy > 4900) continue; const h = c.car.hd, f = dx * Math.cos(h) + dy * Math.sin(h), s = Math.abs(-dx * Math.sin(h) + dy * Math.cos(h)); if (f > 4 && f < 70) t = Math.max(t, (1 - f / 70) * clamp(1.5 - s / 1.8, 0, 1)); }
    c.car.tow += (Math.min(1, t * 1.3) - c.car.tow) * Math.min(1, dt * 12); c.behind = t > 0.2;
  }
  unsafe(c) { if (c.visit.phase !== 'out' && !c.visit.stationary) { // queue behind a car in the lane
      for (const o of this.cars) if (o !== c && o.car.inPit && !o.out) { const g = o.car.loc.s - c.car.loc.s; if (g > 0 && g < 7.5 + c.car.speed * 0.3 && Math.abs(o.car.loc.d - c.car.loc.d) < 2) return true; } return false; }
    return this.cars.some((o) => o !== c && o.car.inPit && !o.out && o.car.loc.s < c.car.loc.s && o.car.loc.s > c.car.loc.s - 22 && Math.abs(o.car.loc.d) < 2 && Math.abs(c.car.loc.d) > 2.4 && o.car.speed > 8); }
  pits(c, dt) {
    const car = c.car, lane = this.lane, s = car.lapS;
    if (c.human && c.auto && c.wantPit && !c.visit && s > lane.ms[0] - 4 && s < lane.ms[lane.enter] - 40 && !car.wrecked) { c.visit = new PitVisit(lane, car, c.box, c.nextTyre || 'M', this.rnd); c.wantPit = false; this.emit('pitin', { c }); }
    if (c.ai && !c.visit && c.finish == null && (c.stopLap === c.lap || car.damage > 0.35) && s > lane.ms[0] - 4 && s < lane.ms[lane.enter] - 30 && c.lap < this.laps) { c.visit = new PitVisit(lane, car, c.box, this.T.wet ? 'I' : car.compound === 'S' ? 'M' : this.rnd() < 0.5 ? 'S' : 'H', this.rnd); c.stopLap = -1; }
    if (!c.visit && car.inPit) { c.visit = new PitVisit(lane, car, c.box, c.nextTyre || 'M', this.rnd); this.emit('pitin', { c }); } if (!c.visit) return;
    const e = c.visit.update(dt); if (c.human && !c.auto && car.inPit && c.visit.phase !== 'stop') { const z = car.loc.s > lane.limit[0] + 3 && car.loc.s < lane.limit[1]; if (z && car.speed > lane.vmax + 1.5 && !c.visit.fined) { c.visit.fined = true; c.penalty += 5; this.emit('speeding', { c }); } }
    if (e === 'go') { c.stops++; this.emit('pitgo', { c, time: c.visit.service }); } else if (e) this.emit('fitted', { c });
    if (!car.inPit && car.pitted && c.visit.t > 4 && s > lane.ms[lane.leave] - lane.main.length - 5 && s < 2000) { car.pitted = false; c.visit = null; this.emit('pitout', { c }); const b = c.ai || c.pilot; if (b) { b.dT = null; b.off = car.loc.d - this.T.line[car.loc.i]; b.want = car.loc.d; b.i = -1; } }
    else if (!car.inPit && !car.pitted && c.visit.t > 12) c.visit = null; // missed the entry
  }
  rescue(c, dt, waiting = false) { // an AI car that is stuck or facing the wrong way is put back on the track, also from the pit lane. waiting: it stands at its box or in a queue, as it should
    const car = c.car, along = Math.cos(car.hd) * car.loc.tx + Math.sin(car.hd) * car.loc.ty; c.stuck = !waiting && ((car.speed < 4 && this.t > 5) || along < 0) ? (c.stuck || 0) + dt : 0; c.lost = !waiting && this.t > 4 && (along < 0.6 || car.speed < 7); /* spun or stopped: other AI cars are waved past */ c.ghosted = Math.max(0, (c.ghosted || 0) - dt); if (c.stuck < 3.5 && !car.wrecked) return;
    const fun = this.power?.fun; if (car.wrecked && !fun) { c.out = true; this.emit('retired', { c }); return; } const s = car.lapS, dmg = fun ? Math.min(0.3, car.damage) : car.damage, parts = car.wrecked ? { front: 0, rear: 0, left: 0, right: 0 } : car.parts, /* nobody is knocked out of a Fun Mode race: a wreck comes back mended */ keep = car.w.map((w) => w.wear), soc = car.soc, t = car.t; car.reset(s, this.T.line[Math.round(s / this.T.step) % this.T.n], 18); car.pitted = false; c.visit = null; car.damage = dmg; car.parts = parts; car.soc = soc; car.t = t; car.w.forEach((w, k) => { w.wear = keep[k]; w.temp = 85; }); c.stuck = 0; c.ghosted = 2.5; c.ai.i = -1; c.ai.off = 0; c.ai.dT = null; }
  // Overtake Mode (FIA B7.2): whoever passes the detection line within a second of the car in front of them has it from the activation line until they are back there a lap later. From the second lap on.
  overtaking() {
    const O = this.T.ers?.overtake, N = this.T.length, on = O && !this.open && this.order[0].lap >= 1; if (!O || this.open) return;
    for (const c of this.order) { const was = c.seen ?? c.prog; c.seen = c.prog; if (c.out || c.car.inPit || c.prog - was > N / 2) continue; const passed = (m) => Math.floor((c.prog - m) / N) > Math.floor((was - m) / N);
      if (passed(O[0])) { c.close = on && this.t - (this.detected ?? -9) <= 1; this.detected = this.t; } if (passed(O[1])) { c.car.overtakeOn = !!c.close; c.close = false; } }
  }
  score() {
    const T = this.T, N = T.length, race = this.state === 'race' || this.state === 'done';
    for (const c of this.cars) {
      if (c.remote) continue; const s = c.car.lapS; let ds = s - c.last; c.last = s; if (ds < -N / 2) ds += N; else if (ds > N / 2) ds -= N; c.prog += ds; if (!race || c.out) continue;
      const lap = Math.floor(c.prog / N); if (lap > c.lap) { c.lap = lap; const late = c.car.speed > 5 ? (c.prog - lap * N) / c.car.speed : 0, at = this.t - late, lt = at - c.lapStart; c.times.push(lt); c.lapStart = at; if (!c.mixed && (c.best == null || lt < c.best)) c.best = lt; c.mixed = false; this.emit('lap', { c, time: lt });
        if (c.finish == null && (lap >= this.laps || this.flag)) { c.finish = at + c.penalty; c.laps = lap; if (!this.flag) { this.flag = true; this.emit('flag', { c }); } this.emit('finish', { c }); if (c === this.me) { this.state = 'done'; this.takeWheel(c); } } }
    }
    this.overtaking(); const key = (c) => (c.finish != null ? 1e9 + c.laps * 1e6 - c.finish : c.out ? -1e9 + c.prog : c.prog); this.order.sort((a, b) => key(b) - key(a)); this.order.forEach((c, i) => { c.pos = i + 1; });
    const lead = this.order[0]; for (const c of this.order) c.gap = c === lead ? 0 : c.finish != null && lead.finish != null ? c.finish - lead.finish : (lead.prog - c.prog) / Math.max(25, c.car.speed * 0.6 + 26);
  }
}
