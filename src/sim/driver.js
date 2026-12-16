// A path-following driver. Used to check lap times against real telemetry, and later as the base for the AI.
import { CAR as P } from './params.js';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export class Driver {
  constructor(track, prof) { this.T = track; this.prof = prof; this.out = { steer: 0, throttle: 0, brake: 0, up: false, down: false, aero: true, overtake: false }; this.i = -1; this.off = 0; this.offV = 0; this.pace = 1; this.cap = 999; }
  lineNear(x, y) { const R = this.T.rl, n = this.T.n; if (this.i < 0) this.i = this.T.nearest(x, y); let b = this.i, bd = Infinity; for (let q = -6; q <= 8; q++) { const i = (this.i + q + n) % n, d = (x - R.x[i]) ** 2 + (y - R.y[i]) ** 2; if (d < bd) { bd = d; b = i; } } return (this.i = b); }
  at(a, u) { const n = this.T.n, f = ((u % n) + n) % n, i = Math.floor(f), j = (i + 1) % n; return a[i] * (1 - f + i) + a[j] * (f - i); }
  // planned speed here: the racing line's, or slower the further off it the car has to run, and while the line swings across the lane it holds
  speedAt(f, d, off) { const v = this.at(this.prof.aim, f), L = this.prof.lanes; if (!L) return v; const w = clamp((Math.abs(off) - 0.4 + Math.max(0, Math.abs(this.offV) - 1) ) / 1.8, 0, 1); if (!w) return v; const q = clamp(d / 3.5, -1, 1), a = this.at(L[1].aim, f), b = this.at(q > 0 ? L[2].aim : L[0].aim, f), wideK = Math.abs(d) > 3.5 ? this.at(this.kl, f) : 0, o = (a + (b - a) * Math.abs(q)) * (wideK ? Math.sqrt(clamp((1 - wideK * d) / Math.max(0.2, 1 - wideK * 3.5 * q), 0.25, 1.15)) : 1); return v + (Math.min(v, o) - v) * w; }
  drive(car) {
    const T = this.T, R = T.rl, n = T.n, h = T.step, u = Math.max(car.u, 3), i = this.lineNear(car.x, car.y), o = this.out; const along = (car.x - R.x[i]) * Math.cos(R.hd[i]) + (car.y - R.y[i]) * Math.sin(R.hd[i]), f = i + along / h;
    const off = this.off; let e = -(car.x - R.x[i]) * Math.sin(R.hd[i]) + (car.y - R.y[i]) * Math.cos(R.hd[i]) - off; const course = car.hd + Math.atan2(car.v, u), pre = u * 0.07; // where the car is actually going
    let he = wrapA(course - R.hd[i] - R.k[i] * along - Math.atan(this.offV / u)); const k0 = this.at(R.k, f + pre / h), lane = this.hold_ || 0, kl = this.kl ? this.at(this.kl, f + pre / h) : 0, k = (k0 / Math.max(0.3, 1 - k0 * off)) * (1 - lane) + (kl / Math.max(0.3, 1 - kl * car.loc.d)) * lane, tl = clamp(0.55 * u, 8, 26); if (lane && this.dT != null) { const L = car.loc, hc = wrapA(course - T.hd[L.i] - T.k[L.i] * L.f * h - Math.atan((this.dV || 0) / u)); he += (hc - he) * lane; e += (L.d - this.dT - e) * lane; } let want = k - (2 * he) / tl - (1.6 * e) / (tl * tl); const cap = 1.25 * Math.max(0.004, this.prof.k2 || 0) + 34 / (u * u) + 0.02 * (u < 15); want = clamp(want, -cap, cap);
    const fs = Math.max(car.w[0].slip, car.w[1].slip), dt = Math.min(0.02, car.t - (this.t ?? car.t)); this.t = car.t; // learn how much the car is pushing wide and hold that much extra lock
    const miss = P.wheelbase * (want - car.r / u); if (u < 8) this.hold = 0; else if (fs < 0.95 || miss * Math.sign(want) < 0) this.hold = clamp((this.hold || 0) + miss * dt * 5, -0.09, 0.09);
    const st = P.wheelbase * want + (want * u * u * 0.02) / 32 + 0.35 * miss + (this.hold || 0); o.steer = clamp(st / P.steerMax, -1, 1);
    const wide = Math.abs(k0) > 0.004 ? clamp(-e * Math.sign(k0) - 0.7, 0, 4) : 0; // metres pushed past the outside of the line: lift until the front bites again
    const V = (a) => Math.min(this.cap, this.pace * (1 - 0.06 * wide) * this.speedAt(a, car.loc.d, off)), v0 = V(f), v1 = V(f + (u * 0.12) / h), err = v1 - car.speed, dec = (v0 * v0 - V(f + 4 / h) ** 2) / 8; // slowing the plan asks for
    if ((dec > 8.5 && err < 2) || err < -1.2) { const need = Math.max(0, dec - 4) * car.mass - err * (err > 0 ? 4000 : 5200); o.throttle = 0; o.brake = clamp(need / P.brake.maxForce, 0, 1); }
    else { o.brake = 0; o.throttle = clamp(0.5 + err * 0.55 + Math.max(0, -dec) * 0.1, 0, 1); }
    const rear = Math.max(car.w[2].slip, car.w[3].slip), front = Math.max(car.w[0].slip, car.w[1].slip); const askew = Math.abs(Math.atan2(car.v, Math.max(2, Math.abs(u)))), turned = car.speed > 2 && car.u < 0; if (this.hold_ != null && u <= 15 && (askew > 0.08 || Math.abs(car.steer) > 0.06 || turned)) o.throttle = turned ? 0 : Math.min(o.throttle, 0.45) * clamp(1.6 - rear * 0.5 - askew * 1.5, 0.12, 1); /* slow and not straight: feed the power in, or the car just spins again */ if (u > 15) { if (rear > 0.95) o.throttle *= clamp(1 - (rear - 0.95) * 1.6, 0, 1); if (front > 1.15) { o.throttle *= clamp(1 - (front - 1.15) * 1.5, 0.1, 1); o.brake *= clamp(1 - (front - 1.15) * 0.6, 0.4, 1); } }
    o.e = e; return o;
  }
}
