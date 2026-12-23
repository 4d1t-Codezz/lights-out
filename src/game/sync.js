// Keeping cars in step between computers. Every player simulates their own car (the host also the AI cars) and sends how it is moving;
// everyone else works out where it must be by now. No network and no graphics here, so test/sync.test.mjs can check it under lag.
const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const DEAD = 0.35, STALE = 0.7, SNAP = 9, EASE = 0.14; // s: trust the last motion this long, then follow the road; no contact after STALE. m: jump if further out than SNAP. s: how quickly corrections blend in

// updates a second: smooth with few players, and never more than the service lets a room send
export const rateFor = (players) => clamp(Math.floor(80 / Math.max(1, players)), 10, 20);

export function pack(c, i) {
  const a = c.car; return [i, r2(a.x), r2(a.y), r3(a.hd), r2(a.u), r2(a.v), r3(a.r), r2(clamp(a.axS, -60, 25)), r3(a.steer), r2(a.thr), r2(a.brk), a.gear, Math.round(a.rpm), r2(c.prog), c.lap, c.best ? r3(c.best) : 0, c.finish ? r3(c.finish) : 0,
    (a.aeroOpen ? 1 : 0) | (c.out ? 2 : 0) | (a.inPit ? 4 : 0) | (a.in?.overtake ? 8 : 0) | (c.ghosted > 0 || c.visit?.stationary ? 16 : 0), a.compound, r2(a.damage), c.visit ? r2(c.visit.progress) : -2, c.laps || 0, c.stops || 0, c.fx ? (c.fx.boost > 0 ? 1 : 0) | (c.fx.grip > 0 ? 2 : 0) | (c.fx.shield > 0 ? 4 : 0) | (c.fx.hold > 0 ? 8 : 0) : 0, ...[a.parts.front, a.parts.rear, a.parts.left, a.parts.right].map(r2)];
}
// takes in one car's update. Returns true if the car just finished
export function unpack(c, q, t) {
  if (c.net && t <= c.net.t) return false; const [, x, y, hd, u, v, r, ax, steer, thr, brk, gear, rpm, prog, lap, best, fin, fl, comp, dmg, pit, laps, stops, fx = 0, front = 0, rear = 0, left = 0, right = 0] = q, car = c.car;
  c.net = { t, x, y, hd, u, v, r, ax, pit, prog, fresh: true }; Object.assign(car, { wantSteer: steer, thr, brk, gear, rpm, compound: comp, damage: dmg, parts: { front, rear, left, right } }); c.lap = lap; c.best = best || null; c.aeroWant = !!(fl & 1); c.out = !!c.dropped || !!(fl & 2); /* the car's own computer decides, so a mark made while this one briefly drove it clears again */ c.inLane = !!(fl & 4); c.boosting = !!(fl & 8); c.off = !!(fl & 16); c.penalty = 0; c.stops = stops; c.show = fx;
  if (fin && c.finish == null) { c.finish = fin; c.laps = laps; return true; } return false;
}
// where a car is age seconds after its last update: same steering and the same pull or braking
export function ahead(n, age, o = {}) {
  const t = Math.min(age, DEAD), k = 4, h = t / k; let { x, y, hd, u } = n; for (let i = 0; i < k; i++) { const a = hd + n.r * h * 0.5; u = Math.max(0, u + n.ax * h * (n.u > 0 ? 1 : 0)); x += (Math.cos(a) * u - Math.sin(a) * n.v) * h; y += (Math.sin(a) * u + Math.cos(a) * n.v) * h; hd += n.r * h; } o.x = x; o.y = y; o.hd = hd; o.u = u; return o;
}
const P = {}, W = {}, L = {};
function guess(n, now, road, inLane, o) { // best guess of the car at this moment
  const age = clamp(now - n.t, 0, 4), level = road.decks.length > 0; ahead(n, age, o); o.i = level ? road.posAt(n.prog + n.u * Math.min(age, DEAD)).i : -1; /* where the circuit crosses itself the place alone does not say which road it is on, but how far round the lap it is does */ if (age <= DEAD) return age;
  road.locate(o.x, o.y, o.i, L); const late = age - DEAD, s = L.s + o.u * late * Math.max(0.4, 1 - late * 0.15), q = inLane ? null : road.posAt(s, clamp(L.d, 1 - L.wr, L.wl - 1)); if (q) { o.x = q.x; o.y = q.y; o.hd = q.hd; if (level) o.i = q.i; } return age; // nothing heard for a while: keep to the road
}
export function follow(c, now, dt, main, pit) { // moves another player's car; call every frame
  const n = c.net; if (!n) return; const car = c.car, road = c.inLane ? pit : main, age = guess(n, now, road, c.inLane, P);
  if (n.fresh) { n.fresh = false; let jump = !c.from; if (!jump) { guess(c.from, now, road, c.inLane, W); c.ex += W.x - P.x; c.ey += W.y - P.y; c.eh = wrap(c.eh + W.hd - P.hd); jump = Math.hypot(c.ex, c.ey) > SNAP; } if (jump) c.ex = c.ey = c.eh = 0; c.from = n; } // the new guess takes over from the old one smoothly
  const f = Math.exp(-dt / EASE); c.ex *= f; c.ey *= f; c.eh *= f; const same = car.track === road && car.loc.i != null && Math.hypot(P.x + c.ex - car.x, P.y + c.ey - car.y) < 12; car.track = road;
  Object.assign(car, { x: P.x + c.ex, y: P.y + c.ey, hd: P.hd + c.eh, u: P.u, v: n.v, r: n.r, acc: 0 }); road.locate(car.x, car.y, same ? car.loc.i : P.i, car.loc); car.z = car.loc.z; const k = 1 - Math.exp(-dt * 12); car.steer += ((car.wantSteer || 0) - car.steer) * k; car.aero += ((c.aeroWant ? 1 : 0) - car.aero) * Math.min(1, dt * 5);
  for (const w of car.w) { w.rot += (car.u / 0.355) * dt; w.steer = w.front ? car.steer : 0; w.slip = 0; w.bump = 0; } c.ghosted = age > STALE || c.off ? 0.2 : 0; c.prog = n.prog + n.u * Math.min(age, 4); c.progress = n.pit; c.lag = age; if (age > STALE) c.show = 0;
}

// The host's clock, from timed pings. The quickest reply of the last few is the most exact; after the first few the clock is only nudged, so cars never jump.
export class Clock {
  constructor() { this.offset = 0; this.got = []; this.want = 0; this.set = false; }
  reset() { this.got = []; this.set = false; }
  get rtt() { return this.got.length ? Math.min(...this.got.map((g) => g.rtt)) : null; }
  reply(sent, host, here) { const rtt = here - sent; this.got.push({ rtt, off: host + rtt / 2 - here }); if (this.got.length > 12) this.got.shift(); const b = [...this.got].sort((a, c) => a.rtt - c.rtt).slice(0, 3); this.want = b.reduce((s, g) => s + g.off, 0) / b.length; if (!this.set || this.got.length < 4 || Math.abs(this.want - this.offset) > 0.25) { this.offset = this.want; this.set = true; } }
  step(dt) { this.offset += clamp(this.want - this.offset, -0.02 * dt, 0.02 * dt); }
}
