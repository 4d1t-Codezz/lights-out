// Two wheels on the grass, which lies right behind the white line of many circuits. Braking hard there: only the side on asphalt bites, which yanks the car round. With ABS the brakes on that side ease off, as in real cars; without it the driver has to do that.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { loadTrack } from '../scripts/load-track.mjs'; import { Car } from '../src/sim/car.js'; import { SURFACE } from '../src/sim/params.js';
const T = loadTrack('monza'), DT = 1 / 120, AT = 2360, i = Math.round(AT / T.step); // the straight before Lesmo, grass right behind the white line on both sides
// full brakes from 200 km/h, hands still. side: 1 left wheels on the grass, -1 right, 0 all four on the road
function brake(side, abs) {
  const car = new Car(T, { assists: { tc: 0, steer: 0, abs } }), wide = side > 0 ? T.wl[i] : T.wr[i]; car.reset(AT, side * (wide - 0.25), 55); let yaw = 0, on = 0; const from = car.odo, hd = car.hd;
  for (let t = 0; t < 1.1; t += DT) { car.update(DT, { steer: 0, throttle: 0, brake: 1 }); yaw = Math.max(yaw, Math.abs(car.hd - hd)); if (t < 0.1) on = car.w.filter((w) => w.surf === SURFACE.grass).length; }
  return { yaw, on, speed: car.speed, far: car.odo - from };
}
for (const [name, side] of [['left', 1], ['right', -1]]) test(`with ABS the car stays straight, ${name} wheels on the grass`, () => {
  const abs = brake(side, 1), none = brake(side, 0); console.log(name, abs, none); assert.equal(abs.on, 2, 'two wheels on the grass'); assert.ok(abs.yaw < 0.09, `turned ${abs.yaw.toFixed(3)} rad`); assert.ok(abs.speed < 47, 'and it still slows down');
});
test('on the road ABS brakes as hard as ever', () => { const r = brake(0, 1); assert.equal(r.on, 0); console.log('road', r); assert.ok(r.speed < 27 && r.yaw < 0.02); });
// a gentle right-hander at 200 km/h, taken with the outer wheels (or all four) on the grass: how hard the car can turn
function turn(steer, out) {
  const car = new Car(T, { assists: { tc: 1, abs: 1, steer } }); car.reset(AT, T.wl[i] + out, 55); car.senseWheels(); let hard = 0; const grass = car.w.filter((w) => w.surf === SURFACE.grass).length;
  for (let t = 0; t < 0.35; t += DT) { car.update(DT, { steer: 1, throttle: 0.2, brake: 0 }); hard = Math.max(hard, Math.abs(car.ay)); } return { hard, grass };
}
test('slide control forgives two wheels on the grass, but not all four', () => {
  const two = turn(1, -0.25), bare = turn(0, -0.25), four = turn(1, 1.6); console.log(two, bare, four); assert.deepEqual([two.grass, bare.grass, four.grass], [2, 2, 4]);
  assert.ok(two.hard > bare.hard * 1.15, `${two.hard.toFixed(1)} with help, ${bare.hard.toFixed(1)} without`); assert.ok(four.hard < two.hard * 0.6, `${four.hard.toFixed(1)} with all four on the grass`);
});
