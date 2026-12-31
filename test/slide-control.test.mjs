// Braking into a fast left-hander steps the rear out. With slide control the car must come back whatever a hurried driver does: hold a little lock into the corner, let go of the wheel, or steer against the slide too.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { loadTrack } from '../scripts/load-track.mjs'; import { Car } from '../src/sim/car.js';
const T = loadTrack('cota'), DT = 1 / 120, ROUND = 0.5; // ROUND: a slide of nearly thirty degrees, from which the car goes round
// the start is what a key-only driver got into at the COTA esses: 200 km/h, turning, and the rear moving out at `out` m/s. Gives the largest angle of the slide
function slide(steer, hands, throttle, out) {
  const car = new Car(T, { assists: { tc: 1, abs: 1, steer } }); car.reset(1342, 0.5, 56); car.v = -out; car.r = 1.08; let most = 0;
  for (let t = 0; t < 1.2; t += DT) { car.update(DT, { steer: hands, throttle, brake: 0 }); most = Math.max(most, Math.abs(Math.atan2(car.v, car.u))); } return most;
}
const HANDS = { 'still turning in a little': [0.3, 0], 'and on the throttle': [0.3, 0.6], 'hands off the wheel': [0, 0], 'steering against it': [-0.5, 0] };
for (const [help, name] of [[1, 'Low'], [2, 'High']]) test(`slide control on ${name} catches the rear at 200 km/h`, () => {
  for (const [what, [hands, throttle]] of Object.entries(HANDS)) for (const out of [6, 8, 10, 12]) { const most = slide(help, hands, throttle, out); assert.ok(most < ROUND, `${what}, ${out} m/s: ${most.toFixed(2)} rad`); }
});
test('without it, letting go of the wheel sends the car round', () => assert.ok(slide(0, 0, 0, 10) > ROUND));
