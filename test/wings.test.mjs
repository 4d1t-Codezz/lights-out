// Straight Mode for someone on the keyboard: nudging the car back to the racing line must not shut the wings, but braking, lifting and a real bend must.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { loadTrack } from '../scripts/load-track.mjs'; import { Car } from '../src/sim/car.js'; import { KeyPedals } from '../src/sim/keys.js'; import { CAR } from '../src/sim/params.js';
const T = loadTrack('shanghai'), DT = 1 / 120, zone = T.modes.reduce((a, b) => (((b[1] - b[0] + T.length) % T.length) > ((a[1] - a[0] + T.length) % T.length) ? b : a));
const start = () => { const car = new Car(T, { deployMap: new Float32Array(T.n).fill(1) }), s = zone[0] + 150; car.reset(s, T.line[Math.round(s / T.step) % T.n], 75); return car; };
const drive = (car, seconds, keys, seen = () => {}) => { const K = car.keys || (car.keys = new KeyPedals()); for (let t = 0; t < seconds; t += DT) { K.update(DT, { gas: true, ...keys(t) }, car.kmh); K.keys = true; car.update(DT, K); seen(car, t); } };
const settled = () => { const car = start(); drive(car, 1, () => ({})); assert.ok(car.aeroOpen, 'open on the straight'); return car; };

test('short taps left and right on a straight leave the wings open', () => {
  const car = settled(); let shut = 0, side = 0; drive(car, 2.4, (t) => { const k = Math.floor(t / 0.3) % 4, on = t % 0.3 < 0.16; return { left: on && (k === 0 || k === 3), right: on && (k === 1 || k === 2) }; }, (c) => { if (!c.aeroOpen) shut++; side = Math.max(side, Math.abs(c.ay)); });
  assert.ok(side > CAR.aero.shutAt, `the taps are hard enough to matter: ${side.toFixed(0)} m/s2`); assert.equal(shut, 0, 'frames with the wings shut');
});
test('the brakes shut the wings at once', () => { const car = settled(); drive(car, 0.15, () => ({ gas: false, brake: true })); assert.equal(car.aeroOpen, false); });
test('lifting off shuts the wings', () => { const car = settled(); drive(car, 0.3, () => ({ gas: false })); assert.equal(car.aeroOpen, false); });
test('a long hard turn shuts the wings, even where the road is straight', () => { const car = settled(); let shut = false; drive(car, 0.9, () => ({ left: true }), (c) => { if (!c.aeroOpen) shut = true; }); assert.ok(shut); });
test('the wings are shut in a real bend inside a zone', () => {
  const M = loadTrack('melbourne'); let at = -1, most = 0; for (const [a, b] of M.modes) for (let s = a; s <= (b < a ? b + M.length : b); s += M.step) { const i = Math.round(s / M.step) % M.n, g = Math.abs(M.rl.k[i]) * M.speed[i] ** 2; if (g > most) { most = g; at = i; } }
  assert.ok(most > CAR.aero.shutAt); const car = new Car(M, {}); car.reset(at * M.step, M.line[at], M.speed[at]); const K = { steer: 0, throttle: 1, brake: 0 }; for (let k = 0; k < 6; k++) car.update(DT, K); assert.equal(car.aeroOpen, false);
});
