// The pit lane: a second road beside (and under) the track, the automatic driver that takes a car through it,
// and the stop itself. Like track.js this has no graphics in it.
import { Track } from './track.js';
import { SURFACE, COMPOUNDS, CAR as P } from './params.js';
import { Driver } from './driver.js';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export class PitLane extends Track {
  constructor(j, main) {
    const z = new Array(j.n).fill(0); super({ ...j, id: 'pit', name: 'Pit lane', length: j.n * j.step, kerbL: z, kerbR: z, line: z, modes: [], walls: [], wing: j.wing || [1, 1] });
    this.isPit = true; this.main = main; this.ms = Float64Array.from(j.ms); Object.assign(this, { enter: j.enter, leave: j.leave, cover: j.cover, dig: j.dig, limit: j.limit, vmax: j.speed / 3.6, boxes: j.boxes, teams: j.teams, boxD: j.boxD, garages: j.garages, fastLane: j.fastLane, right: j.garages > j.fastLane ? -1 : 1, onRight: j.fastLane < 0 }); // right: 1 when the garages are on the right of the lane. onRight: the lane is on the right of the track. At Monaco the garages stand between the two.
    for (const k of ['tx', 'ty', 'hd', 'slope', 'kz', 'k']) for (const [a, b] of [[0, 2], [1, 2], [this.n - 1, this.n - 3], [this.n - 2, this.n - 3]]) this[k][a] = this[k][b]; // the lane has two ends, not a loop
    this.buildLine(); for (const k of ['hd', 'k']) for (const [a, b] of [[0, 2], [1, 2], [this.n - 1, this.n - 3], [this.n - 2, this.n - 3]]) this.rl[k][a] = this.rl[k][b]; this.hint = 0; this.tmp = {};
  }
  surfaceAt() { return SURFACE.asphalt; }
  wall(x, y, out) { // the pit wall on one side, garages or barriers on the other
    return this.between(this.locate(x, y, this.hint, this.tmp), 0, out);
  }
  lapS(L) { const i = Math.min(this.n - 2, L.i), s = this.ms[i] + (this.ms[i + 1] - this.ms[i]) * L.f, T = this.main.length; return ((s % T) + T) % T; }
}

// The mapped lane can begin or end beside the road; there it is narrowed, so that its outer edge grows out of the road's own edge.
const GROW = 0.1; // m of lane per m along it
function taper(T, lane) {
  const q = {}; for (const [end, dir] of [[0, 1], [lane.n - 1, -1]]) for (const [w, side] of [['wl', 1], ['wr', -1]]) for (let k = 0; k < 40; k++) {
    const i = end + dir * k, d = side * lane[w][i], x = lane.x[i] - lane.ty[i] * d, y = lane.y[i] + lane.tx[i] * d; T.locate(x, y, T.nearest(x, y), q); const over = Math.max(q.d - q.wl, -q.d - q.wr) - k * GROW; if (over <= 0) break; lane[w][i] = Math.max(0.2, lane[w][i] - over);
  }
}
// How far (x, y) is outside the pit lane's edges, less than 0 on the lane. Only the stretches level with the road count, not a tunnel. near: the lane's points to look at, as [first, last].
export function outsideLane(lane, x, y, [a, b] = [0, lane.n - 1]) {
  let best = 1e9, k = -1; for (let i = a; i <= b; i++) { if (lane.dig[i] > 0.02) continue; const r = (x - lane.x[i]) ** 2 + (y - lane.y[i]) ** 2; if (r < best) { best = r; k = i; } } if (k < 0) return 99;
  const dx = x - lane.x[k], dy = y - lane.y[k], al = dx * lane.tx[k] + dy * lane.ty[k], d = -dx * lane.ty[k] + dy * lane.tx[k]; return Math.max(d - lane.wl[k], -d - lane.wr[k], k === 0 ? -al : -1e9, k === lane.n - 1 ? al : -1e9);
}
// Opens the barriers where the pit lane leaves and rejoins the track. Call once per loaded circuit.
export function openPitLane(T, lane, ground) {
  taper(T, lane);
  const g = T.g, N = lane.n, sdf = T.sdf, surf = T.surf, dist = ground?.dist, near = new Float32Array(g.w * g.h).fill(99), st = new Int16Array(g.w * g.h);
  for (let i = 0; i < N; i++) { const R = 14, a0 = Math.floor((lane.x[i] - R - g.x0) / g.g), a1 = Math.ceil((lane.x[i] + R - g.x0) / g.g), b0 = Math.floor((lane.y[i] - R - g.y0) / g.g), b1 = Math.ceil((lane.y[i] + R - g.y0) / g.g);
    for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) { const k = b * g.w + a, dx = g.x0 + (a + 0.5) * g.g - lane.x[i], dy = g.y0 + (b + 0.5) * g.g - lane.y[i], al = dx * lane.tx[i] + dy * lane.ty[i]; if (Math.abs(al) > 0.75) continue; const d = -dx * lane.ty[i] + dy * lane.tx[i], out = d > 0 ? d - lane.wl[i] : -d - lane.wr[i]; if (out < near[k]) { near[k] = out; st[k] = i; } } }
  for (let k = 0; k < near.length; k++) { const o = near[k], i = st[k]; if (o > 2) continue; const shared = i < lane.enter + 16 || i > lane.leave - 16, deep = lane.dig[i];
    if (shared) { if (o < 1) sdf[k] = Math.max(sdf[k], clamp(128 - o * 8, 0, 255)); if (o < 0.2 && surf[k] > 1) surf[k] = 0; }
    if (dist && !(i > lane.cover[0] && i < lane.cover[1])) dist[k] = Math.min(dist[k], clamp(128 + (o - 0.1 + (ground.verge ?? 0.5)) * 16, 0, 255)); /* metres outside the lane, so that the ground ends in a clean line beside it */ if (dist && deep > 0.02 && o < 0.6 && !(i > lane.cover[0] && i < lane.cover[1])) dist[k] = 60; }
}

export { COMPOUNDS };
export function fitTyres(car, c) { car.compound = c; for (const w of car.w) Object.assign(w, { temp: 82, core: 78, wear: 0 }); }

// Stop timeline in seconds, shared by the game logic and the mechanics' movements.
export const STOP = { up: 0.28, gunOff: 0.62, off: 1.05, on: 1.6, gunOn: 2.02, down: 2.3 };

const DOWNFORCE = 0.004; // 1/m: the bend the wings alone hold at any speed (est, on the careful side). The Red Bull Ring's way in starts in its fast last corner
// Takes one car through the lane. `auto` drives it; without it the player drives and only the stop is timed.
export class PitVisit {
  constructor(lane, car, box, next = 'M', rnd = Math.random) { Object.assign(this, { lane, car, box, next, t: 0, phase: 'in', service: 0, extra: 0 }); this.s = lane.boxes[box]; this.lag = [0, 1, 2, 3].map(() => rnd() * 0.25); this.stuck = rnd() < 0.08 ? { k: Math.min(3, Math.floor(rnd() * 4)), t: 0.8 + 3.4 * rnd() ** 2 } : null; this.ends = STOP.gunOn + Math.max(...this.lag.map((l, k) => l + (this.stuck?.k === k ? this.stuck.t : 0))); this.total = this.ends + STOP.down - STOP.gunOn + rnd() * 0.12; /* four crews, each a little quicker or slower; now and then a wheel nut jams */ this.drv = new Driver(lane, null); this.want = { steer: 0, throttle: 0, brake: 0, up: false, down: false, aero: false, overtake: false }; }
  // sideways target and speed for a position in the lane
  path(s) { const b = this.s, L = this.lane, out = this.phase === 'in' || this.phase === 'stop'; return L.boxD * (out ? smooth(b - 17, b - 4, s) : 1 - smooth(b + 2, b + 15, s)); }
  auto(dt, hold = false) {
    const car = this.car, L = this.lane, o = this.want, u = Math.max(0, car.u); this.q = L.locate(car.x, car.y, this.q ? this.q.i : L.nearest(car.x, car.y), this.q || {}); const s = car.inPit || this.q.i < L.enter + 30 || this.q.i > L.leave - 60 ? this.q.s : car.loc.s; const ahead = 4.5 + u * 0.35, d1 = this.phase === 'out' && s > this.s + 15 ? 0 : this.path(s + ahead), p = L.posAt(Math.min(L.length - 3, s + ahead), d1), dx = p.x - car.x, dy = p.y - car.y, a = Math.atan2(dy, dx) - car.hd, al = Math.atan2(Math.sin(a), Math.cos(a)), most = 16 / Math.max(u * u, 60), bend = L.k[Math.min(L.n - 3, Math.max(0, Math.round(s)))], k = clamp((2 * Math.sin(al)) / Math.hypot(dx, dy), Math.min(0, bend) - most, Math.max(0, bend) + most); // never much more than the lane's own bend: a stop can start well off the line at full speed
    const lock = car.assists.steer ? car.steerLimit() : P.steerMax; o.steer = clamp((P.wheelbase * k * (1 + u * u * 0.0004) * 1.04) / lock, -1, 1); let v = s < L.limit[0] || s > L.limit[1] ? (s > L.limit[1] ? 99 : Math.sqrt(L.vmax ** 2 + 2 * 22 * Math.max(0, L.limit[0] - 4 - s))) : L.vmax - 0.4;
    for (let q = 2; q < 90; q += 4) { const i = Math.min(L.n - 3, Math.round(s + q)), c = Math.abs(L.k[i]); v = Math.min(v, Math.sqrt(12 / Math.max(c - DOWNFORCE, 1e-4) + 2 * 17 * q)); } // corners, including the tight one in the tunnel
    if (this.phase === 'in' || this.phase === 'stop') v = Math.min(v, Math.sqrt(2 * 9 * Math.max(0, this.s - s)) * (this.s - s < 3 ? 0.9 : 1)); if (hold) v = 0;
    const e = v - u; o.throttle = e > 0 ? clamp(0.12 + e * 0.35, 0, u < 8 && this.phase === 'out' ? 0.75 : 1) : 0; o.brake = e < -0.25 ? clamp(-e * 0.16 + (u < 12 ? 0.05 : 0), 0, 1) : 0; if (v < 0.4) { o.throttle = 0; o.brake = 0.5; } return o;
  }
  update(dt) { // returns 'fitted' on the frame the new tyres go on, 'go' on release
    const car = this.car, s = car.inPit ? car.loc.s : -99; this.t += dt;
    if (this.phase === 'in' && Math.abs(s - this.s) < 2.2 && car.speed < 0.6 && Math.abs(car.loc.d - this.lane.boxD) < 1.6) { this.phase = 'stop'; this.service = 0; if (car.damage > 0.08) this.extra = 3 + 4 * car.damage; }
    if (this.phase === 'stop') { const b = this.service, end = this.total + this.extra, mid = this.extra + STOP.on + Math.min(...this.lag); this.service += dt; if (b < mid && this.service >= mid) { fitTyres(car, this.next); this.done = true; } if (this.service >= end) { if (this.extra) car.repair(); this.phase = 'out'; return 'go'; } if (b < mid && this.service >= mid) return 'fitted'; }
    return null;
  }
  get stationary() { return this.phase === 'stop'; }
  get clock() { return Math.max(0, this.service - this.extra); } // wing changes come first
  get progress() { const t = this.clock, g = STOP.gunOn - 0.01; return this.phase === 'stop' ? (t < g ? t : t < this.ends ? g : STOP.gunOn + t - this.ends) : this.phase === 'out' ? 99 : -1; } // the clock the mechanics follow: the car stays up until the last corner is done
  corner(k) { if (this.phase !== 'stop') return this.progress; const t = Math.max(0, this.clock - this.lag[k]), h = STOP.gunOn - 0.06, b = this.stuck?.k === k ? this.stuck.t : 0; return t < h ? t : t < h + b ? h : t - b; }
  held(k) { return this.phase === 'stop' && this.stuck?.k === k && this.corner(k) === STOP.gunOn - 0.06; }
}
