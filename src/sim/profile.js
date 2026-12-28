// Offline speed profile round the racing line (forward/backward pass) and the hybrid deployment plan.
import { CAR as P, ersMost, fading, lapRecharge } from './params.js';
import { ICE_KW } from './car.js'; import { LINE_REACH } from './track.js';
const G = 9.81, TY = P.tyre;
export const inMode = (T, i) => { const s = i * T.step; for (const [a, b] of T.modes) if (a <= b ? s >= a && s <= b : s >= a || s <= b) return true; return false; };
let wing = [1, 1], grip = 1, most = () => 350; // [downforce, drag] of this circuit's wings, how much grip its surface gives, and most(i, kmh) the electric power its rules allow, set on entry below
const enter = (T, quali) => { wing = T.wing || [1, 1]; grip = T.hold; most = (i, kmh) => ersMost(T, i * T.step, kmh, { quali }); };
export function aeroAt(v, open) { const A = open ? P.aero.straight : P.aero.corner, q = 0.5 * P.aero.rho * v * v; return { down: q * A.cla * wing[0], drag: q * A.cda * wing[1], fs: open ? P.aero.frontShareStraight : P.aero.frontShare }; }
// best sideways acceleration at speed v: whichever axle gives up first. bank: how steeply the road leans into the bend (negative: away from it), k: how tight the bend is
export function latLimit(v, kz, m, scale = 1, bank = 0, k = 0) {
  const { down, fs } = aeroAt(v, false), tilt = Math.atan(bank), wt = m * Math.max(1.5, G * Math.cos(tilt) + kz * v * v + k * v * v * Math.sin(tilt)), f = wt * P.frontWeight + down * fs, r = wt * (1 - P.frontWeight) + down * (1 - fs), mu = (N) => grip * TY.mu * (1 - TY.loadSens * (N / 2 / TY.refLoad - 1) * 1.15);
  return G * bank + (scale * 0.975 / Math.cos(tilt)) * Math.min((mu(f) * f) / (m * P.frontWeight), (mu(r) * TY.rearGrip * r) / (m * (1 - P.frontWeight)));
}
// engine and battery together at station i, W. plan: the share of the electric power allowed there, or below 0 the share of full charging
export const power = (v, plan, i) => { const kmh = v * 3.6; let best = 0; for (let g = 1; g <= 8; g++) { const rpm = kmh * P.rpmPerKmh[g]; if (rpm < P.ice.limit && rpm > 3000) best = Math.max(best, ICE_KW(rpm)); } return Math.max(0, best + (plan > 0 ? plan * most(i, kmh) : plan * P.ers.power)) * 1000 * P.driveline; };
// The rules of one lap, station by station: limit(i) the fastest the bend at i can be taken, gain(a, w) the speed at the station after a when it is passed at w flat out, shed(i, w) the fastest speed at i from which the car still slows to w by the next one.
function rules(T, { plan = null, scale = 1, brakeScale = 1, fuel = P.fuel, corner = null, quali = false } = {}) { enter(T, quali);
  const n = T.n, R = T.rl, m = P.mass + fuel, sc = (i) => scale * (corner ? corner[i] : 1), modes = Uint8Array.from({ length: n }, (_, i) => inMode(T, i));
  const lean = (i) => -R.bank[i] * Math.sign(R.k[i]), lat = (i, w) => latLimit(w, R.kz[i], m, sc(i), lean(i), Math.abs(R.k[i])), share = (i, w) => Math.abs(Math.abs(R.k[i]) * w * w - G * lean(i)) / (lat(i, w) - G * lean(i)); // share: how much of the tyres' sideways grip the bend takes
  const spare = (i, w) => { const u = Math.min(1, share(i, w)); return Math.sqrt(Math.max(0, 1 - u * u)); };
  const limit = (i) => { const k = Math.abs(R.k[i]); let hi = 105, lo = 5; if (k * hi * hi > lat(i, hi)) { for (let q = 0; q < 22; q++) { const c = (hi + lo) / 2; k * c * c > lat(i, c) ? (hi = c) : (lo = c); } } return hi; };
  const gain = (a, w) => { const A = aeroAt(w, modes[a] && Math.abs(R.k[a]) * w * w < P.aero.shutAt), rear = (m * G * (1 - P.frontWeight) + A.down * (1 - A.fs)) * 1.12, F = Math.min(power(w, plan ? plan[a] : 1, a) / Math.max(w, 8), grip * TY.muLong * TY.rearGrip * rear * 0.95 * spare(a, w)), acc = (F - A.drag - TY.rolling * (m * G + A.down)) / m - G * R.slope[a]; return Math.sqrt(Math.max(25, w * w + 2 * acc * R.ds[a])); };
  const shed = (i, w) => { const A = aeroAt(w, false), dec = brakeScale * 0.93 * sc(i) * spare(i, w) * grip * TY.muLong * (G + A.down / m) * 0.96 + A.drag / m + G * R.slope[i]; return Math.sqrt(w * w + 2 * dec * R.ds[i]); };
  return { share, limit, gain, shed };
}
// opt.lim: the corner limits of an earlier profile that differed only in its plan; opt.brief: speeds and lap time only
export function speedProfile(T, opt = {}) {
  const n = T.n, R = T.rl, { share, limit, gain, shed } = rules(T, opt), lim = opt.lim || Float64Array.from({ length: n }, (_, i) => limit(i)), v = lim.slice();
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) { const a = (i + n - 1) % n; v[i] = Math.min(v[i], gain(a, v[a])); }
  for (let pass = 0; pass < 2; pass++) for (let i = n - 1; i >= 0; i--) v[i] = Math.min(v[i], shed(i, v[(i + 1) % n]));
  let t = 0; for (let i = 0; i < n; i++) t += (2 * R.ds[i]) / (v[i] + v[(i + 1) % n]); if (opt.brief) return { v, lim, t };
  // what a driver aims for: in corners the plan, on the straights only the point where braking has to start, so a tow or more power is never thrown away
  const aim = lim.slice(); for (let pass = 0; pass < 2; pass++) for (let i = n - 1; i >= 0; i--) aim[i] = Math.min(aim[i], shed(i, aim[(i + 1) % n]));
  for (let i = 0; i < n; i++) { const u = share(i, v[i]), f = Math.min(1, Math.max(0, (u - 0.3) / 0.25)); aim[i] += (v[i] - aim[i]) * f; }
  return { v, lim, aim, t };
}
// The lap time of speedProfile, kept up to date while the line is changed a little at a time. change(from, count) after T.line changed at those stations, undo() after it was set back: only the stretch that differs is worked out again.
export function liveLap(T, opt = {}) {
  const n = T.n, R = T.rl, { limit, gain, shed } = rules(T, opt), at = (q) => ((q % n) + n) % n, NEAR = 1e-10, lim = Float64Array.from({ length: n }, (_, i) => limit(i)), up = lim.slice(); // up: speeds before braking is allowed for
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) up[i] = Math.min(up[i], gain(at(i - 1), up[at(i - 1)])); const v = up.slice(); for (let pass = 0; pass < 2; pass++) for (let i = n - 1; i >= 0; i--) v[i] = Math.min(v[i], shed(i, v[at(i + 1)]));
  const took = (i) => (2 * R.ds[i]) / (v[i] + v[at(i + 1)]), part = Float64Array.from({ length: n }, (_, i) => took(i)), sum = () => { let t = 0; for (let i = 0; i < n; i++) t += part[i]; return t; }; let log = [], last = null; const put = (a, i, x) => { log.push([a, i, a[i]]); a[i] = x; };
  return {
    t: sum(),
    change(from, count) {
      log = []; last = { from, count, t: this.t }; T.buildLine(from, count); const a = from - LINE_REACH, b = from + count + LINE_REACH; for (let q = a; q < b; q++) put(lim, at(q), limit(at(q)));
      let hi = b; for (let q = a; q < a + n; q++) { const i = at(q), x = Math.min(lim[i], gain(at(q - 1), up[at(q - 1)])); if (q > b && Math.abs(x - up[i]) < NEAR) break; put(up, i, x); hi = q; }
      let lo = a; for (let q = hi; q > hi - n; q--) { const i = at(q), x = Math.min(up[i], shed(i, v[at(q + 1)])); if (q < a - 1 && Math.abs(x - v[i]) < NEAR) break; put(v, i, x); lo = q; }
      for (let q = lo - 1; q <= Math.min(hi, lo + n - 2); q++) put(part, at(q), took(at(q))); return (this.t = sum());
    },
    undo() { for (let k = log.length - 1; k >= 0; k--) log[k][0][log[k][1]] = log[k][2]; log = []; T.buildLine(last.from, last.count); this.t = last.t; },
  };
}
// energy used and recovered over the lap for a plan, MJ
export function energy(T, prof, plan, capped = false, quali = false) { enter(T, quali); const allowance = lapRecharge(T, { quali });
  const n = T.n, R = T.rl, v = prof.v, m = P.mass + P.fuel; let used = 0, won = 0, soc = P.ers.store, low = soc, lowAt = 0;
  for (let i = 0; i < n; i++) { const u0 = used, w0 = won, b = (i + 1) % n, dt = (2 * R.ds[i]) / (v[i] + v[b]), a = (v[b] * v[b] - v[i] * v[i]) / (2 * R.ds[i]), A = aeroAt(v[i], inMode(T, i) && Math.abs(R.k[i]) * v[i] * v[i] < P.aero.shutAt); const F = m * (a + G * R.slope[i]) + A.drag + TY.rolling * (m * G + A.down);
    if (F < 0) won += (Math.min(350, (-F * (1 - P.brake.bias) * v[i] * 0.95) / 1000) * dt) / 1000; else { const full = F * v[i] > 0.9 * power(v[i], plan[i], i); if (full) { if (plan[i] > 0) used += (plan[i] * most(i, v[i] * 3.6) * dt) / 1000; else won += (-plan[i] * 350 * dt) / 1000; } else { const spare = power(v[i], 0, i) / P.driveline / 1000 - (F * v[i]) / P.driveline / 1000; if (spare > 0) won += (Math.min(spare, P.ers.partLoad) * 0.95 * dt) / 1000; else used += (-spare * dt) / 1000; } }
    won = Math.min(won, allowance); /* the lap's allowance is used up */ soc += won - w0 - (used - u0); if (capped && soc > P.ers.store) { won -= soc - P.ers.store; soc = P.ers.store; } if (soc < low) { low = soc; lowAt = i; } }
  return { used, won, low, lowAt, end: soc };
}
// The stretches driven flat out: { from: first station, count }. Where the rules let the power come back, a new one starts.
// A qualifying lap has to begin with a full battery. Where the rules let the power come back near the line it does so on the line, and before it ("ends") the power is used only as far as it may be dropped at once.
function flatOut(T, coast, gain, again, quali) {
  const n = T.n, flat = Uint8Array.from({ length: n }, (_, i) => coast.v[(i + 1) % n] > gain(i, coast.v[i]) - 0.01), out = [], start = flat.indexOf(0); let run = null;
  for (let q = 1; q <= n; q++) { const i = (start + q) % n; if (!flat[i]) continue; if (run && q - run.last < 7) run.last = q; else out.push((run = { first: q, last: q })); }
  const atLine = ([, b]) => quali && (b > T.length - 250 || b < 100), reset = again.some(atLine), cuts = [...again.filter((z) => !atLine(z)).map((z) => Math.ceil(z[0] / T.step)), ...(reset ? [n] : [])].map((i) => i - start).map((q) => (q + n) % n).sort((a, b) => a - b), line = reset ? n - start : -1;
  return out.flatMap(({ first, last }) => { const at = [first, ...cuts.filter((q) => q > first + 10 && q < last - 10), last + 1]; return at.slice(1).map((z, k) => ({ from: (start + at[k]) % n, count: z - at[k], most: z - at[k], ends: z === line })); }).filter((r) => r.count > 15);
}
// Where to spend and where to recover. On every stretch driven flat out the driver has all the electric power up to some point, then it fades as fast as the rules let it, and near the end the motor may charge the battery instead.
// Those points and how hard to charge are moved a step at a time, always the step that buys the most lap time per joule. drawdown: MJ the battery may lose over the lap. until: km/h from which the power is eased off, as the real cars do near their top speed, where it buys the least. corner: share of the limit used at each station, for corners the real drivers hold back in, so that no power is spent on arriving there faster.
const CHARGE = [-0.35, -0.7, -1], LEFT = 0.15; // MJ always left in a qualifying lap, for the driver who is a little off the plan
export function planDeployment(T, { log = null, drawdown = 0, quali = false, until = Infinity, corner = null } = {}) {
  const n = T.n, recharge = lapRecharge(T, { quali }), rule = fading(T, quali), none = new Float32Array(n), coast = speedProfile(T, { plan: none, quali, corner }), runs = flatOut(T, coast, rules(T, { plan: none, quali, corner }).gain, rule.again, quali), capped = drawdown > 0;
  const lay = (plan, r, v) => { // the share of the allowed power along one stretch
    let free = false, top = 0, t = 0, full = true;
    for (let k = 0; k < r.count; k++) { const i = (r.from + k) % n, kmh = v[i] * 3.6, cap = most(i, kmh); if (full && k < r.cut && kmh < until) { plan[i] = 1; continue; }
      if (full) { full = false; top = cap; free = rule.free(i * T.step, kmh); } const kw = top - 150 - rule.rate * Math.max(0, t - 1); if (kw < 100) free = true; plan[i] = !free ? Math.min(1, kw / Math.max(cap, 1)) : k >= r.count - r.tail ? CHARGE[r.charge] : 0; t += T.rl.ds[i] / v[i]; }
  };
  // Elsewhere a qualifying lap starts with what the run up to the line has left in the battery: what is spent on the stretch across the line is paid for twice, on the way in and at the end of the lap.
  const over = quali && runs.find((r) => r.from > n / 2 && r.from + r.count > n), before = (plan, v) => { let e = 0; if (over) for (let i = over.from; i < n; i++) if (plan[i] > 0) e += (plan[i] * most(i, v[i] * 3.6) * T.rl.ds[i]) / v[i] / 1000; return e; };
  const judge = (plan) => { const p = speedProfile(T, { plan, quali, lim: coast.lim, brief: true }), e = energy(T, p, plan, capped, quali); return { plan, p, e, net: e.used - e.won + before(plan, p.v) }; }, whole = (v) => { const plan = new Float32Array(n); for (const r of runs) lay(plan, r, v); return judge(plan); };
  for (const r of runs) {
    if (r.ends) { r.most = 0; while (r.most < r.count && rule.free(((r.from + r.most) % n) * T.step, coast.v[(r.from + r.most) % n] * 3.6)) r.most++; }
    Object.assign(r, { cut: 0, tail: 0, charge: 1 }); } let now = whole(coast.v); now = whole(now.p.v);
  // A step changes the speeds, and with them where the power has to fade, so a lap can come out slower than the step promised: the best plan seen is kept, and the search stops when it no longer gets better.
  const cost = (x) => x.p.t + 10 * Math.max(0, x.net - drawdown) + (capped ? 10 * Math.max(0, LEFT - x.e.low) : 0), keep = () => ({ now, cost: cost(now), sets: runs.map(({ cut, tail, charge }) => ({ cut, tail, charge })) }); let best = keep();
  const back = () => { now = best.now; runs.forEach((r, i) => Object.assign(r, best.sets[i])); };
  for (const block of [48, 24, 8]) { for (let it = 0, idle = 0; it < 300 && idle < 20; it++) {
    idle++; if (cost(now) < best.cost - 1e-3) { best = keep(); idle = 0; } const room = drawdown - now.net; let up = null, down = null, early = null; const cheap = [];
    const attempt = (r, change) => { const was = { cut: r.cut, tail: r.tail, charge: r.charge }, plan = now.plan.slice(); Object.assign(r, change); r.cut = Math.max(0, Math.min(r.most, r.cut)); r.tail = Math.max(0, Math.min(r.count, r.tail)); const set = { cut: r.cut, tail: r.tail, charge: r.charge }; lay(plan, r, now.p.v); Object.assign(r, was);
      const x = judge(plan), dt = x.p.t - now.p.t, dE = x.net - now.net, step = { r, set, dE, rate: -dt / dE };
      if (dt < -1e-4) { if (dE < 0.002) step.rate = 1e6 * -dt; /* time for nothing: with a full battery, what the brakes recover is lost */ if (!capped || x.e.low > LEFT) { if (!up || step.rate > up.rate) up = step; } else if (!early || step.rate > early.rate) early = { ...step, lowAt: x.e.lowAt }; /* worth it, but the battery would run out on the way */ } else if (dE < -0.002) { cheap.push(step); if (!down || step.rate < down.rate) down = step; } };
    for (const r of runs) {
      if (r.cut < r.most) for (const k of [1, 3, 8]) attempt(r, { cut: r.cut + k * block }); if (r.cut > 0) { for (const k of [1, 3]) attempt(r, { cut: r.cut - k * block }); attempt(r, { cut: 0 }); }
      if (r.tail > 0) { attempt(r, { tail: r.tail - block }); if (r.charge > 0) attempt(r, { charge: r.charge - 1 }); if (r.charge < 2) attempt(r, { charge: r.charge + 1 }); } if (now.e.won < recharge) for (const k of [1, 3, 6]) attempt(r, { tail: r.tail + k * block });
    }
    // Where the battery would run out before the end of the lap, room is made by spending less or charging more somewhere before that point: both changes together, if they make the lap faster.
    let pair = null; if (early && (!up || early.rate > up.rate)) for (const d of cheap.filter((d) => d.r !== early.r && d.r.from < early.lowAt && d.rate < early.rate * 0.92).sort((a, b) => a.rate - b.rate).slice(0, 6)) {
      const plan = now.plan.slice(); for (const { r, set } of [d, early]) lay(plan, { ...r, ...set }, now.p.v); const x = judge(plan);
      if (x.e.low > LEFT && x.net < Math.max(drawdown, now.net) && x.p.t < (pair ? pair.t : now.p.t - 1e-3)) pair = { t: x.p.t, steps: [d, early] };
    }
    if (pair) { for (const { r, set } of pair.steps) Object.assign(r, set); now = whole(now.p.v); continue; }
    const step = up && room > up.dE ? up : down && (room < 0 || (up && up.r !== down.r && down.rate < up.rate * 0.92)) ? down : null; if (!step) break;
    Object.assign(step.r, step.set); now = whole(now.p.v);
  } if (cost(now) < best.cost) best = keep(); back(); }
  now.p = speedProfile(T, { plan: now.plan, quali, corner }); if (log) log(`${quali ? 'qualifying' : 'race'} deployment plan: lap ${now.p.t.toFixed(2)} s, spends ${now.e.used.toFixed(2)} MJ, recovers ${now.e.won.toFixed(2)} MJ, lowest ${now.e.low.toFixed(2)}, ends ${now.e.end.toFixed(2)}`); return { plan: now.plan, prof: now.p, E: now.e, runs };
}
// How much longer a lap takes on this circuit in the rain than in the dry.
export function wetPace(T) { const was = T.wet, t = [true, false].map((wet) => { T.wet = wet; return speedProfile(T, { plan: T.planQ, corner: T.corner || null, quali: true, brief: true }).t; }); T.wet = was; return t[0] / t[1]; }
