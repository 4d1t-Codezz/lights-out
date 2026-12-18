// Offline speed profile round the racing line (forward/backward pass) and the hybrid deployment plan.
import { CAR as P, ersCap } from './params.js';
import { ICE_KW } from './car.js';
const G = 9.81, TY = P.tyre;
const inMode = (T, i) => { const s = i * T.step; for (const [a, b] of T.modes) if (a <= b ? s >= a && s <= b : s >= a || s <= b) return true; return false; };
let wing = [1, 1], grip = 1; // [downforce, drag] of this circuit's wings, and how much grip its surface gives, set on entry below
export function aeroAt(v, open) { const A = open ? P.aero.straight : P.aero.corner, q = 0.5 * P.aero.rho * v * v; return { down: q * A.cla * wing[0], drag: q * A.cda * wing[1], fs: open ? P.aero.frontShareStraight : P.aero.frontShare }; }
// best sideways acceleration at speed v: whichever axle gives up first
export function latLimit(v, kz, m, scale = 1) {
  const { down, fs } = aeroAt(v, false), wt = m * Math.max(1.5, G + kz * v * v), f = wt * P.frontWeight + down * fs, r = wt * (1 - P.frontWeight) + down * (1 - fs), mu = (N) => grip * TY.mu * (1 - TY.loadSens * (N / 2 / TY.refLoad - 1) * 1.15);
  return scale * 0.975 * Math.min((mu(f) * f) / (m * P.frontWeight), (mu(r) * TY.rearGrip * r) / (m * (1 - P.frontWeight)));
}
const power = (v, plan) => { const kmh = v * 3.6; let best = 0; for (let g = 1; g <= 8; g++) { const rpm = kmh * P.rpmPerKmh[g]; if (rpm < P.ice.limit && rpm > 3000) best = Math.max(best, ICE_KW(rpm)); } return Math.max(0, best + (plan > 0 ? plan * ersCap(kmh, false) : plan * P.ers.power)) * 1000 * P.driveline; };
export function speedProfile(T, { plan = null, scale = 1, brakeScale = 1, fuel = P.fuel, corner = null } = {}) { wing = T.wing || [1, 1]; grip = T.grip || 1;
  const n = T.n, R = T.rl, m = P.mass + fuel, v = new Float64Array(n), lim = new Float64Array(n); const sc = (i) => scale * (corner ? corner[i] : 1);
  for (let i = 0; i < n; i++) { const k = Math.abs(R.k[i]); let hi = 105, lo = 5; if (k * hi * hi > latLimit(hi, R.kz[i], m, sc(i))) { for (let q = 0; q < 22; q++) { const c = (hi + lo) / 2; k * c * c > latLimit(c, R.kz[i], m, sc(i)) ? (hi = c) : (lo = c); } } v[i] = lim[i] = hi; }
  const spare = (i, w) => { const L = latLimit(w, R.kz[i], m, sc(i)), u = Math.min(1, (Math.abs(R.k[i]) * w * w) / L); return Math.sqrt(Math.max(0, 1 - u * u)); };
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) { const a = (i + n - 1) % n, w = v[a], o = inMode(T, a), A = aeroAt(w, o), rear = (m * G * (1 - P.frontWeight) + A.down * (1 - A.fs)) * 1.12; const F = Math.min(power(w, plan ? plan[a] : 1) / Math.max(w, 8), grip * TY.muLong * TY.rearGrip * rear * 0.95 * spare(a, w)), acc = (F - A.drag - TY.rolling * (m * G + A.down)) / m - G * R.slope[a]; v[i] = Math.min(v[i], lim[i], Math.sqrt(Math.max(25, w * w + 2 * acc * R.ds[a]))); }
  for (let pass = 0; pass < 2; pass++) for (let i = n - 1; i >= 0; i--) { const b = (i + 1) % n, w = v[b], A = aeroAt(w, false), dec = brakeScale * 0.93 * sc(i) * spare(i, w) * grip * TY.muLong * (G + A.down / m) * 0.96 + A.drag / m + G * R.slope[i]; v[i] = Math.min(v[i], Math.sqrt(w * w + 2 * dec * R.ds[i])); }
  // what a driver aims for: in corners the plan, on the straights only the point where braking has to start, so a tow or more power is never thrown away
  const aim = lim.slice(); for (let pass = 0; pass < 2; pass++) for (let i = n - 1; i >= 0; i--) { const b = (i + 1) % n, w = aim[b], A = aeroAt(w, false), dec = brakeScale * 0.93 * sc(i) * spare(i, w) * grip * TY.muLong * (G + A.down / m) * 0.96 + A.drag / m + G * R.slope[i]; aim[i] = Math.min(aim[i], Math.sqrt(w * w + 2 * dec * R.ds[i])); }
  for (let i = 0; i < n; i++) { const u = (Math.abs(R.k[i]) * v[i] * v[i]) / latLimit(v[i], R.kz[i], m, sc(i)), f = Math.min(1, Math.max(0, (u - 0.3) / 0.25)); aim[i] += (v[i] - aim[i]) * f; }
  let t = 0; for (let i = 0; i < n; i++) t += (2 * R.ds[i]) / (v[i] + v[(i + 1) % n]); return { v, lim, aim, t };
}
// energy used and recovered over the lap for a plan, MJ
export function energy(T, prof, plan, capped = false) { wing = T.wing || [1, 1]; grip = T.grip || 1;
  const n = T.n, R = T.rl, v = prof.v, m = P.mass + P.fuel; let used = 0, won = 0, soc = P.ers.store, low = soc;
  for (let i = 0; i < n; i++) { const u0 = used, w0 = won, b = (i + 1) % n, dt = (2 * R.ds[i]) / (v[i] + v[b]), a = (v[b] * v[b] - v[i] * v[i]) / (2 * R.ds[i]), A = aeroAt(v[i], inMode(T, i)); const F = m * (a + G * R.slope[i]) + A.drag + TY.rolling * (m * G + A.down);
    if (F < 0) won += (Math.min(350, (-F * (1 - P.brake.bias) * v[i] * 0.95) / 1000) * dt) / 1000; else { const full = F * v[i] > 0.9 * power(v[i], plan[i]); if (full) { if (plan[i] > 0) used += (plan[i] * ersCap(v[i] * 3.6) * dt) / 1000; else won += (-plan[i] * 350 * dt) / 1000; } else { const spare = power(v[i], 0) / P.driveline / 1000 - (F * v[i]) / P.driveline / 1000; if (spare > 0) won += (Math.min(spare, P.ers.partLoad) * 0.95 * dt) / 1000; else used += (-spare * dt) / 1000; } }
    soc += won - w0 - (used - u0); if (capped && soc > P.ers.store) { won -= soc - P.ers.store; soc = P.ers.store; } low = Math.min(low, soc); }
  return { used, won, low, end: soc };
}
// where to spend and where to recover: repeatedly take the change that buys the most lap time per joule
export function planDeployment(T, { recharge = 8.5, block = 24, log = null, drawdown = 0, from = null, hold = [] } = {}) {
  const n = T.n, plan = new Float32Array(n), nb = Math.ceil(n / block), lev = new Array(nb).fill(0), set = (b, l) => { for (let i = b * block; i < Math.min(n, (b + 1) * block); i++) plan[i] = l; }; const STEPS = [-0.5, -0.25, 0, 0.5, 1];
  for (let b = 0; b < nb; b++) { lev[b] = from ? STEPS.indexOf(STEPS.reduce((a, l) => (Math.abs(l - from[b * block]) < Math.abs(a - from[b * block]) ? l : a))) : 2; set(b, STEPS[lev[b]]); } const cap = drawdown > 0; let cur = speedProfile(T, { plan }), E = energy(T, cur, plan, cap);
  const trial = (b, l) => { set(b, STEPS[l]); const p = speedProfile(T, { plan }), e = energy(T, p, plan, cap); set(b, STEPS[lev[b]]); return { p, e, dt: p.t - cur.t, net: e.used - e.won - (E.used - E.won) }; };
  const coast = from ? speedProfile(T, { plan: new Float32Array(n) }) : cur; // judged without the battery: a car that is charging loses speed on a straight, yet could still deploy there
  const full = Array.from({ length: nb }, (_, b) => { let c = 0; for (let i = b * block; i < Math.min(n, (b + 1) * block); i++) if (coast.v[(i + 1) % n] > coast.v[i] + 0.002 && coast.v[i] < coast.lim[i] - 0.5) c++; return c > block * 0.4; });
  for (const [a, z, l] of hold) for (let b = Math.ceil(a / T.step / block); b * block * T.step < z; b++) { lev[b] = STEPS.indexOf(l); set(b, l); full[b] = false; } if (hold.length) { cur = speedProfile(T, { plan }); E = energy(T, cur, plan, cap); } // stretches where the real cars' speeds show what they do
  for (let it = 0; it < 1200; it++) {
    const room = E.won + drawdown - E.used, ups = [], downs = [];
    for (let b = 0; b < nb; b++) { if (!full[b]) continue; if (lev[b] < 4) { const r = trial(b, lev[b] + 1); if (r.net > 0.004 && (!drawdown || r.e.low > 0.6)) ups.push({ b, r, rate: -r.dt / r.net }); } if (lev[b] > 0 && E.won < recharge) { const r = trial(b, lev[b] - 1); if (r.net < -0.004) downs.push({ b, r, rate: r.dt / -r.net }); } }
    ups.sort((a, b) => b.rate - a.rate); downs.sort((a, b) => a.rate - b.rate); const u = ups[0], d = downs[0]; let mv = null, dir = 0;
    if (u && room > u.r.net) { mv = u; dir = 1; } else if (u && d && u.b !== d.b && d.rate < u.rate * 0.92) { mv = d; dir = -1; } else break;
    lev[mv.b] += dir; set(mv.b, STEPS[lev[mv.b]]); cur = speedProfile(T, { plan }); E = energy(T, cur, plan, cap);
  }
  if (log) log(`${drawdown ? 'qualifying' : 'race'} deployment plan: lap ${cur.t.toFixed(2)} s, spends ${E.used.toFixed(2)} MJ, recovers ${E.won.toFixed(2)} MJ, lowest ${E.low.toFixed(2)}, ends ${E.end.toFixed(2)}`); return { plan, prof: cur, E };
}
