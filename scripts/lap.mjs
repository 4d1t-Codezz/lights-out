// Drives laps headless with the real game physics.
import { Car } from '../src/sim/car.js'; import { Driver } from '../src/sim/driver.js';
export function runLap(T, prof, plan, { assists = {}, trace = true, warm = true, max = 200 } = {}) {
  const car = new Car(T, { deployMap: plan, assists: { tc: 1, abs: 1, autoGears: true, steer: 0, autoAero: true, ...assists } }), s0 = T.length - 2300; car.reset(s0, 0, 60); const i0 = car.loc.i; const p = T.posAt(s0, T.line[i0]); car.x = p.x; car.y = p.y; for (const w of car.w) { w.temp = 95; w.core = 92; }
  const d = new Driver(T, prof), tr = { s: [], t: [], v: [], thr: [], brk: [], gear: [], soc: [], ay: [], ax: [], e: [], d: [], steer: [], rpm: [], ers: [], slipF: [], slipR: [], aero: [] }; let on = false, rec = true, t0 = 0, last = car.loc.s, sec = [], out = 0, off = 0, es = 0;
  const DT = 1 / 200; for (let k = 0; k < max * 200; k++) {
    const dep = car.deployed, har = car.harvested; /* the car zeroes these as it crosses the line */ car.update(DT, d.drive(car)); const s = car.loc.s;
    if (last > T.length * 0.9 && s < T.length * 0.1) { const f = (T.length - last) / (T.length - last + s), tc = car.t - DT * (1 - f); if (on) return { ok: true, t: tc - t0, sec: [sec[0] - t0, sec[1] - sec[0], tc - sec[1]], tr, off, es, car, out, energy: { deployed: Math.max(dep, car.deployed), harvested: Math.max(har, car.harvested) } }; on = true; t0 = tc; for (const a in tr) tr[a].length = 0; car.soc = 4; car.harvested = car.deployed = 0; }
    if (rec) { for (const q of [0, 1]) if (last < T.sectors[q] && s >= T.sectors[q]) sec[q] = car.t; if (!car.onTrack) off += DT; es = Math.max(es, Math.abs(d.out.e)); if (trace && k % 4 === 0) { const w = car.w; for (const [a, v] of Object.entries({ s, t: car.t - t0, v: car.kmh, thr: car.thr, brk: car.brk, gear: car.gear, soc: car.soc, ay: car.ayS, ax: car.axS, e: d.out.e, d: car.loc.d, steer: car.steer, rpm: car.rpm, ers: car.ersKw, slipF: Math.max(w[0].slip, w[1].slip), slipR: Math.max(w[2].slip, w[3].slip), aero: car.aero })) tr[a].push(v); } }
    last = s; if (car.speed < 2 && k > 400 || Math.abs(d.out.e) > 25) return { ok: false, s, t: car.t - t0, tr, car, off, es };
  } return { ok: false, tr, car };
}
