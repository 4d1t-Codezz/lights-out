// Ghost laps: the player's best lap (kept between sessions) and the real pole lap from OpenF1 timing. Also the live time difference.
const DT = 0.05;
export class Ghost {
  constructor(T, pole) { this.T = T; this.rec = null; this.kind = 'best'; this.pole = pole; this.load(); }
  get key() { return `lights-out-ghost-${this.T.id}${this.T.wet ? '-wet' : ''}`; } // a lap in the rain is a record of its own
  load() { this.best = null; try { this.best = JSON.parse(localStorage.getItem(this.key)); } catch { /* none yet */ } }
  forget() { this.best = null; try { localStorage.removeItem(this.key); } catch { /* private mode */ } }
  get ref() { return this.kind === 'pole' ? this.pole : this.kind === 'best' ? this.best : null; }
  get refTime() { return this.ref?.lap ?? null; }
  begin() { this.rec = { p: [], at: [], lap: null }; }
  sample(car, t) { const R = this.rec; if (!R || t == null) return; while (R.p.length / 5 * DT <= t) R.p.push(+car.x.toFixed(2), +car.y.toFixed(2), +car.hd.toFixed(3), +car.steer.toFixed(3), +car.aero.toFixed(1)); const k = Math.floor(car.lapS / 10); if (R.at[k] == null) { for (let q = R.at.length; q < k; q++) R.at[q] = t; R.at[k] = +t.toFixed(3); } }
  finish(time, valid) { const R = this.rec; this.begin(); if (!R || !valid || R.p.length < 400 || (this.best && this.best.lap <= time)) return false; R.lap = time; this.best = R; try { localStorage.setItem(this.key, JSON.stringify(R)); } catch { /* storage full or private */ } return true; }
  timeAt(G, s) { const u = s / 10, i = Math.floor(u), a = G.at[i], b = G.at[i + 1] ?? G.lap; return a == null ? null : a + (b - a) * (u - i); }
  delta(car, t) { const G = this.ref; if (!G || t == null) return null; const r = this.timeAt(G, car.lapS); return r == null || t < 0.3 ? null : t - r; }
  pose(car, t, dt) { // moves the ghost car to where it was t seconds into the lap; false when there is nothing to show
    const G = this.ref; if (!G || t == null || t > G.lap) return false; let x, y, hd, st = 0, ae = 0, f = t / DT, i = Math.floor(f); f -= i;
    if (G.p) { const P = G.p, a = i * 5, b = Math.min(P.length - 5, a + 5); if (a >= P.length) return false; x = P[a] + (P[b] - P[a]) * f; y = P[a + 1] + (P[b + 1] - P[a + 1]) * f; const d = Math.atan2(Math.sin(P[b + 2] - P[a + 2]), Math.cos(P[b + 2] - P[a + 2])); hd = P[a + 2] + d * f; st = P[a + 3]; ae = P[a + 4]; }
    else { let k = 0; while (k < G.at.length - 2 && G.at[k + 1] <= t) k++; const s = (k + (t - G.at[k]) / Math.max(1e-3, G.at[k + 1] - G.at[k])) * 10, T = this.T, u = (s / T.step) % T.n, q = Math.floor(u), L = T.rl, j = (q + 1) % T.n, w = u - q; x = L.x[q] * (1 - w) + L.x[j] * w; y = L.y[q] * (1 - w) + L.y[j] * w; hd = L.hd[q] + Math.atan2(Math.sin(L.hd[j] - L.hd[q]), Math.cos(L.hd[j] - L.hd[q])) * w; st = 3.4 * L.k[q]; }
    place(car, x, y, hd, dt); car.steer = st; car.aero = ae; return true;
  }
}
// Moves a car that isn't being simulated here (ghosts and other players).
export function place(car, x, y, hd, dt, u = null) {
  const dx = x - car.x, dy = y - car.y, jump = Math.hypot(dx, dy) > 15, v = u ?? (jump || !dt ? car.u : Math.hypot(dx, dy) / dt); car.u += ((jump ? v : v) - car.u) * Math.min(1, dt * 12 + (u != null ? 1 : 0)); car.v = 0; car.r = 0; car.acc = 0; car.x = x; car.y = y; car.hd = hd; car.track.locate(x, y, jump || car.loc.i == null || (car.track.decks.length && Math.abs(car.loc.d) > 30) /* followed the wrong road from a crossing */ ? -1 : car.loc.i, car.loc); car.z = car.loc.z;
  for (const w of car.w) { w.rot += (car.u / 0.355) * dt; w.steer = w.front ? car.steer : 0; w.slip = 0; w.bump = 0; }
}
// the real lap, sampled every 10 m from { s, t } telemetry
export function poleLap(j, length) { const at = []; let k = 0; for (let s = 0; s <= length; s += 10) { while (k < j.s.length - 2 && j.s[k + 1] < s) k++; const f = (s - j.s[k]) / (j.s[k + 1] - j.s[k]); at.push(Math.max(0, j.t[k] + (j.t[k + 1] - j.t[k]) * f)); } at[0] = 0; return { at, lap: j.lap, driver: j.driver }; }
