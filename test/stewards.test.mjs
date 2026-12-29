// Penalties: running wide, cutting a corner and driving into someone.
import test from 'node:test'; import assert from 'node:assert/strict'; import { loadTrack, loadPit } from '../scripts/load-track.mjs'; import { Race } from '../src/sim/race.js'; import { WARNINGS } from '../src/sim/stewards.js';
const T = loadTrack('monza'), lane = loadPit('monza', T), field = [{ name: 'Me', team: 'ferrari', human: true }, { name: 'Rival', team: 'mclaren', human: true }];
const race = (o = {}) => { const R = new Race(T, lane, field, { laps: 5, ...o }); R.state = 'race'; R.t = 60; return R; };
// one trip over the white line: at speed (a share of the circuit's own), covering `along` metres of lap in `driven` metres
function wide(R, { share = 1, secs = 1, along = 60, driven = 60 } = {}) { const c = R.cars[0], car = c.car, i = Math.round(2000 / T.step); car.reset(2000, 0, T.speed[i] * share); car.odo = 0; car.onTrack = false; for (let t = 0; t < secs; t += 0.05) R.stewards.watch(c, 0.05); const v = car.u; car.reset(2000 + along, 0, v); car.odo = driven; car.onTrack = true; R.t += secs; R.stewards.watch(c, 0.05); return c; }

test('running wide at speed is warned three times, then costs 5 seconds each time', () => {
  const R = race(); let c; for (let k = 1; k <= WARNINGS; k++) { c = wide(R); assert.equal(c.penalty, 0); assert.equal(R.events.at(-1).type, 'limits'); assert.equal(R.events.at(-1).n, k); }
  c = wide(R); assert.equal(c.penalty, 5); assert.equal(R.events.at(-1).type, 'penalty'); wide(R); assert.equal(c.penalty, 10);
});
test('a slow trip through the grass, a moment over the line, or being pushed off is forgiven', () => {
  const R = race(); assert.ok(!wide(R, { share: 0.4 }).warned); assert.ok(!wide(R, { secs: 0.15 }).warned); R.stewards.contact(R.cars[0], R.cars[1], 2); assert.ok(!wide(R).warned);
});
test('cutting a corner costs 5 seconds at once', () => { const R = race(), c = wide(R, { along: 90, driven: 50 }); assert.equal(c.penalty, 5); assert.match(R.events.at(-1).why, /corner/); });
test('whoever drives into the back of another car is to blame, and side by side nobody is', () => {
  const place = (R, back, d) => { R.cars[0].car.reset(2000, 0, 50); R.cars[1].car.reset(2000 + back, d, 45); };
  const R = race(); place(R, 5, 0); R.stewards.contact(R.cars[0], R.cars[1], 6); assert.deepEqual(R.cars.map((c) => c.penalty), [5, 0]); R.t += 10; R.stewards.contact(R.cars[1], R.cars[0], 12); assert.deepEqual(R.cars.map((c) => c.penalty), [15, 0]);
  const Q = race(); place(Q, 0.5, 2); Q.stewards.contact(Q.cars[0], Q.cars[1], 8); place(Q, 5, 0); Q.stewards.contact(Q.cars[0], Q.cars[1], 2); assert.deepEqual(Q.cars.map((c) => c.penalty), [0, 0]);
});
test('the stewards stay out of practice and Fun Mode', () => { assert.equal(race({ open: true }).stewards, null); assert.equal(race({ power: true }).stewards, null); });
test('a car off the road stands on the ground, not at the height of the road', () => {
  const X = loadTrack('spa'); X.ground = (x, y) => X.z[400] - 3 + 0.01 * (x - X.x[400]); X.verge = 1; const p = X.posAt(400 * X.step, -X.wr[400] - 6), L = X.locate(p.x, p.y, 400, {}); assert.ok(Math.abs(L.z - X.ground(p.x, p.y)) < 1e-6); X.ground = () => X.z[400] - 11; assert.ok(Math.abs(X.locate(p.x, p.y, 400, {}).z - X.z[400]) < 2, 'a wall holds the road up: no falling to the road below'); const on = X.locate(X.x[400], X.y[400], 400, {}); assert.ok(Math.abs(on.z - X.z[400]) < 0.05);
});
