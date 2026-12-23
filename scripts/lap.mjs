// Drives laps headless with the real game physics.
import { Car } from '../src/sim/car.js'; import { Driver } from '../src/sim/driver.js';
// The quickest place to put a car down between two stations: the highest speed that the next 160 m never drop below.
export function quickSpot(T, v, from, to) { let best = 0, at = from; for (let s = from; s < to; s += 20) { let low = 1e9; for (let q = 0; q < 160; q += 10) low = Math.min(low, v[Math.round((s + q) / T.step) % T.n]); if (low > best) { best = low; at = s; } } return { s: at, v: best }; }
export function runLap(T, prof, plan, opt = {}) {
  const r = drive(T, prof, plan, opt); if (r.ok || r.on) return r; // it is put on the track 2300 m before the line at 216 km/h: where that is a slow corner, somewhere quick instead
  const { s, v } = quickSpot(T, prof.v, T.length - 3400, T.length - 1400); return drive(T, prof, plan, { ...opt, from: [s, v * 0.9] });
}
function drive(T, prof, plan, { assists = {}, trace = true, warm = true, max = 200, from = null, quali = false } = {}) {
  const car = new Car(T, { deployMap: plan, quali, assists: { tc: 1, abs: 1, autoGears: true, steer: 0, autoAero: true, ...assists } }), [s0, v0] = from || [T.length - 2300, 60]; car.reset(s0, 0, v0); const i0 = car.loc.i; const p = T.posAt(s0, T.line[i0]); car.x = p.x; car.y = p.y; for (const w of car.w) { w.temp = 95; w.core = 92; }
  const d = new Driver(T, prof), tr = { s: [], t: [], v: [], thr: [], brk: [], gear: [], soc: [], ay: [], ax: [], e: [], d: [], steer: [], rpm: [], ers: [], slipF: [], slipR: [], aero: [] }; let on = false, rec = true, t0 = 0, last = car.loc.s, sec = [], out = 0, off = 0, es = 0;
  const DT = 1 / 200; for (let k = 0; k < max * 200; k++) {
    const dep = car.deployed, har = car.harvested; /* the car zeroes these as it crosses the line */ car.update(DT, d.drive(car)); const s = car.loc.s;
    if (last > T.length * 0.9 && s < T.length * 0.1) { const f = (T.length - last) / (T.length - last + s), tc = car.t - DT * (1 - f); if (on) return { ok: true, t: tc - t0, sec: [sec[0] - t0, sec[1] - sec[0], tc - sec[1]], tr, off, es, car, out, energy: { deployed: Math.max(dep, car.deployed), harvested: Math.max(har, car.harvested) } }; on = true; t0 = tc; off = 0; es = 0; /* only the timed lap counts */ for (const a in tr) tr[a].length = 0; car.soc = 4; car.harvested = car.deployed = 0; }
    if (rec) { for (const q of [0, 1]) if (last < T.sectors[q] && s >= T.sectors[q]) sec[q] = car.t; if (!car.onTrack) off += DT; es = Math.max(es, Math.abs(d.out.e)); if (trace && k % 4 === 0) { const w = car.w; for (const [a, v] of Object.entries({ s, t: car.t - t0, v: car.kmh, thr: car.thr, brk: car.brk, gear: car.gear, soc: car.soc, ay: car.ayS, ax: car.axS, e: d.out.e, d: car.loc.d, steer: car.steer, rpm: car.rpm, ers: car.ersKw, slipF: Math.max(w[0].slip, w[1].slip), slipR: Math.max(w[2].slip, w[3].slip), aero: car.aero })) tr[a].push(v); } }
    last = s; if (car.speed < 2 && k > 400 || Math.abs(d.out.e) > 25) return { ok: false, on, s, t: car.t - t0, tr, car, off, es };
  } return { ok: false, tr, car };
}
