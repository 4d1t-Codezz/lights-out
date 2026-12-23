// A short race with a tyre change on every circuit: every car has to find its way into the pits, stop, and come out again.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readdirSync } from 'node:fs'; import { loadTrack, loadPit } from '../scripts/load-track.mjs'; import { Race } from '../src/sim/race.js';
const root = new URL('../public/tracks/', import.meta.url), DT = 1 / 120, CARS = 4;
for (const id of readdirSync(root).filter((d) => existsSync(new URL(`${d}/pit.json`, root)))) test(`every car makes its pit stop at ${id}`, () => {
  const track = loadTrack(id), lane = loadPit(id, track), race = new Race(track, lane, Array.from({ length: CARS }, (_, i) => ({ name: 'D' + i, team: lane.teams[i], skill: 0.95 * (1 - 0.0016 * i) })), { laps: 3, seed: 3 }), stopped = new Set(); race.startLights(1); for (const c of race.cars) c.stopLap = 1;
  for (let t = 0; t < 600 && race.cars.some((c) => c.finish == null && !c.out); t += DT) { race.update(DT, null); for (const c of race.cars) if (c.visit?.done) stopped.add(c.i); }
  assert.equal(stopped.size, CARS, `${stopped.size} of ${CARS} cars stopped`); assert.equal(race.cars.filter((c) => c.finish != null).length, CARS, 'cars that finished');
});
