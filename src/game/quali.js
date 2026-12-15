// Knockout qualifying: 22 cars, six out in Q1, six more in Q2, the last ten fight for pole. Rivals' times come from how fast
// the AI really laps this track at each skill level (ai.json, made offline by scripts/track/11_ai.mjs). No graphics.
export const KEEP = [16, 10, 0], RUNS = 2, SPREAD = 0.0011; // SPREAD: how much slower each driver is than the one ahead, about what the real field showed
const at = (table, s) => { let k = 0; while (k < table.length - 2 && table[k + 1][0] < s) k++; const [a, b] = [table[k], table[k + 1]]; return a[1] + ((s - a[0]) / (b[0] - a[0])) * (b[1] - a[1]); };
const byTime = (a, b) => (a.time ?? 1e9) - (b.time ?? 1e9) || a.i - b.i;

export class Qualifying {
  constructor(drivers, me, { skill, table, rnd = Math.random }) { // drivers: strongest first; me: the driver the player replaced
    this.rnd = rnd; this.base = at(table, skill) * 0.991; this.seg = -1; this.out = []; // a qualifying lap is pushed harder than a race lap
    this.cars = drivers.map((d, i) => ({ ...d, i, me: d === me, time: null, runs: [] })); this.me = this.cars.find((c) => c.me); this.next();
  }
  get name() { return `Q${this.seg + 1}`; }
  get cut() { return KEEP[this.seg]; }
  get done() { return this.seg === 2 && this.closed; }
  get through() { return this.cars.includes(this.me); }
  next() { // the next part starts with nobody on the board, on a track with a little more rubber down
    this.seg++; this.t = 0; this.used = 0; this.closed = false; const grip = 1 - 0.0025 * this.seg;
    for (const c of this.cars) { c.time = null; c.runs = c.me ? [] : [0, 1].map((k) => ({ t: 60 + k * 85 + this.rnd() * 55, time: this.base * grip * (1 + SPREAD * c.i + 0.0045 * (this.rnd() + this.rnd() + this.rnd()) / 3 - k * 0.0012) })); }
  }
  post(c, time) { if (c.time == null || time < c.time) c.time = time; this.cars.sort(byTime); }
  update(dt) { this.t += dt; const news = []; for (const c of [...this.cars]) while (c.runs.length && c.runs[0].t <= this.t) { const r = c.runs.shift(), best = this.cars[0].time; this.post(c, r.time); if (best == null || r.time < best) news.push(c); } return news; } // who just went fastest
  lap(time, valid) { this.used++; if (valid) this.post(this.me, time); return this.used >= RUNS; } // true when the player has no laps left
  place(c = this.me) { return this.cars.indexOf(c) + 1; }
  close() { if (this.closed) return; this.update(1e6); this.closed = true; this.board = [...this.cars, ...this.out]; if (this.cut) this.out = [...this.cars.splice(this.cut), ...this.out]; } // drops the slowest
  finish() { this.close(); while (this.seg < 2) { this.next(); this.close(); } return [...this.cars, ...this.out]; } // the grid; anything the player didn't drive is run without them
}
