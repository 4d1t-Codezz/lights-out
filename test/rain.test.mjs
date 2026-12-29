// Rain has to be driven differently, by everybody: less grip, other tyres, longer braking.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { loadTrack, loadPit } from '../scripts/load-track.mjs'; import { Race, fieldSkill } from '../src/sim/race.js'; import { Car } from '../src/sim/car.js'; import { tyresFor } from '../src/sim/params.js';
const table = JSON.parse(readFileSync(new URL('../public/tracks/cota/ai.json', import.meta.url))).laps;
const track = (wet) => Object.assign(loadTrack('cota'), { wet });
const lap = (wet) => { const T = track(wet), R = new Race(T, loadPit('cota', T), [{ name: 'A', team: 'McLaren', skill: fieldSkill(table, 88, 0), aggression: 0.5, mistakes: 0 }], { laps: 6, seed: 1, wear: 0.3 }), c = R.cars[0]; R.startLights(); let off = 0; while (c.times.length < 2 && R.t < 300) { R.update(1 / 60, null); R.events.length = 0; if (!c.car.onTrack) off++; } return { time: c.times[1], off, tyre: c.car.compound, damage: c.car.damage }; };

test('the AI laps a wet COTA 7 to 16 % slower, on intermediates and without leaving the road', () => {
  const dry = lap(false), wet = lap(true), more = wet.time / dry.time - 1;
  assert.ok(more > 0.07 && more < 0.16, `${(more * 100).toFixed(1)} % slower: ${dry.time?.toFixed(1)} s, ${wet.time?.toFixed(1)} s`);
  assert.equal(wet.tyre, 'I'); assert.notEqual(dry.tyre, 'I'); assert.ok(wet.off < 30, `${wet.off} frames off the road`); assert.equal(wet.damage, 0);
});
test('a stop from 300 km/h takes clearly longer in the rain', () => {
  const stop = (wet) => { const T = track(wet), car = new Car(T, {}); Object.assign(car.assists, { abs: 1 }); car.reset(3000, 0, 83); const from = car.odo; for (let k = 0; k < 8000 && car.speed > 25; k++) { car.update(1 / 1000, { steer: 0, throttle: 0, brake: 1 }); } return car.odo - from; };
  const a = stop(false), b = stop(true); assert.ok(b > a * 1.12, `${a.toFixed(0)} m dry, ${b.toFixed(0)} m wet`);
});
test('rain tyres are offered in the rain only', () => { assert.deepEqual(tyresFor(true), ['I']); assert.deepEqual(tyresFor(false), ['S', 'M', 'H']); });

test('the wet road mirrors what is near and big enough to see, not the far end of the circuit', async () => {
  const { unmirrored } = await import('../src/world/wet.js'), { Vector3, Matrix4 } = await import('three'), thing = (x, r, visible = true) => ({ o: { visible, matrixWorld: new Matrix4() }, at: new Vector3(x, 0, 0), r, x: 0, z: 0 }), eye = new Vector3();
  const near = thing(40, 8), tiny = thing(100, 0.3), far = thing(400, 20), huge = thing(400, 300), hidden = thing(900, 5, false), moved = thing(900, 5); moved.o.matrixWorld.setPosition(20, 0, 0);
  assert.deepEqual(unmirrored([near, tiny, far, huge, hidden, moved], eye), [tiny.o, far.o]); // hidden ones stay out of the list, or they would be shown again afterwards
});
