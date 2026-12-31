// A rival that comes to grief in the pit lane must not stay there: it would never finish, never retire, and hold up everybody behind it.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { loadTrack, loadPit } from '../scripts/load-track.mjs'; import { Race } from '../src/sim/race.js';
const DT = 1 / 60, T = loadTrack('monza'), lane = loadPit('monza', T);
// one car on its own is sent to the pits at the end of its first lap; harm(car) is done to it on the way to its box
function visit(power, harm) {
  const R = new Race(T, lane, [{ name: 'a', team: lane.teams[0], skill: 0.95 }], { laps: 3, seed: 4, power }), c = R.cars[0]; if (power) R.power.boxes = []; R.startLights(0.5); let hurt = 0, away = 0;
  for (let t = 0; t < 420 && c.finish == null && !c.out; t += DT) { if (!hurt) c.stopLap = c.lap; R.update(DT, null); R.events.length = 0; if (!hurt && c.car.inPit && c.visit.phase === 'in') { hurt = t; harm?.(c.car); } if (hurt && !away && !c.car.inPit) away = t - hurt; }
  assert.ok(hurt, 'it came to the pits'); return { c, away };
}
const wreck = (car) => { car.damage = 1.2; car.wrecked = true; }, turn = (car) => { car.hd += Math.PI; car.u = 0; };
test('a car wrecked in the pit lane is out of the race', () => { const { c } = visit(undefined, wreck); assert.ok(c.out && c.finish == null); });
test('in Fun Mode it comes back mended and finishes', () => { const { c, away } = visit(2, wreck); assert.ok(!c.out && c.finish > 0); assert.ok(away < 10, `${away.toFixed(1)} s in the lane`); assert.ok(!c.car.wrecked && c.car.damage <= 0.3); assert.equal(c.lap, 3, 'and has driven every lap'); });
test('a car facing the wrong way in the lane finds its way out', () => { const { c, away } = visit(undefined, turn); assert.ok(!c.out && c.finish > 0); assert.ok(away < 60, `${away.toFixed(1)} s in the lane`); });
test('a normal stop is left alone', () => { const { c, away } = visit(undefined); assert.equal(c.stops, 1); assert.ok(away > 15, `${away.toFixed(1)} s in the lane`); });
