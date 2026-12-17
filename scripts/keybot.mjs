// A bot that can only press keys fully on or off, 12 decisions a second. Checks the car is driveable on a keyboard.
import { loadTrack } from './load-track.mjs'; import { speedProfile } from '../src/sim/profile.js'; import { Car } from '../src/sim/car.js'; import { Driver } from '../src/sim/driver.js'; import { KeyPedals } from '../src/sim/keys.js';
export function keyLap(T, { scale = 0.85, assists = {}, seconds = 130, hz = 12, log = null, hit = null } = {}) {
  const prof = speedProfile(T, { plan: T.plan, scale, brakeScale: 0.85 }), car = new Car(T, { deployMap: T.plan, assists: { tc: 1, abs: 1, steer: 1, ...assists } }), d = new Driver(T, prof), K = new KeyPedals(), k = {}; car.reset(T.slot.s, T.slot.side * 0, 0); d.keys = true;
  let t0 = null, lap = null, spin = 0, off = 0, hits = 0, worst = 0, last = car.loc.s; const DT = 1 / 120;
  for (let i = 0; i < seconds * 120; i++) {
    const o = d.drive(car); if (i % Math.round(120 / hz) === 0) { const lock = car.steerLimit() / 0.33, w = o.steer / lock; k.left = w > K.steer + 0.12 || w > 0.9; k.right = w < K.steer - 0.12 || w < -0.9; k.hold = Math.abs(w - K.steer) <= 0.12; const rel = k.hold && Math.abs(w) > 0.15; if (rel) { w > 0 ? (k.left = i % 20 < 10) : (k.right = i % 20 < 10); } k.gas = o.throttle > 0.5; k.brake = o.brake > 0.18; }
    hit?.(car, car.t); K.update(DT, k, car.kmh); car.update(DT, K); const s = car.loc.s; if (last > T.length * 0.9 && s < T.length * 0.1) { if (t0 != null && lap == null) lap = car.t - t0; t0 = car.t; } last = s;
    if (Math.abs(car.v) > 0.45 * Math.max(8, Math.abs(car.u))) spin++; if (!car.onTrack) off += DT; if (car.hit > 2) hits++; worst = Math.max(worst, Math.abs(o.e)); if (log && i % 12 === 0) log(car, o, K, k); if (car.t > 8 && car.speed < 2) break;
  } return { lap, spin: spin * DT, off, hits, worst, s: car.loc.s, t: car.t, damage: car.damage };
}
if (process.argv[1]?.endsWith('keybot.mjs')) { const T = loadTrack('yas-marina'); for (const scale of [0.7, 0.8, 0.9, 0.95]) for (const tc of [1, 0]) console.log(scale, 'tc', tc, JSON.stringify(keyLap(T, { scale, seconds: 230, assists: { tc } }))); }
