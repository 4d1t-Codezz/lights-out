// The garages can stand on either side of the pit lane. At Monaco they are between it and the track, so the lane being on the right doesn't put them on the right.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { loadTrack } from '../scripts/load-track.mjs'; import { PitLane } from '../src/sim/pit.js'; import { Car } from '../src/sim/car.js';
const T = loadTrack('interlagos'), T2 = loadTrack('barcelona');
const read = (id) => JSON.parse(readFileSync(new URL(`../public/tracks/${id}/pit.json`, import.meta.url)));
const inside = (j) => ({ ...j, garages: 2 * j.fastLane - j.garages, boxD: -j.boxD, wl: j.wr, wr: j.wl }); // the same lane with its garages moved to the track side

for (const [name, main, id] of [['left', T, 'interlagos'], ['right', T2, 'barcelona']]) test(`garages between the track and a lane on the ${name}`, () => {
  const j = read(id), usual = new PitLane(j, main), moved = new PitLane(inside(j), main);
  assert.equal(usual.onRight, j.fastLane < 0); assert.equal(moved.onRight, usual.onRight, 'the lane has not moved'); assert.equal(moved.right, -usual.right, 'the garages have');
  assert.ok(Math.sign(moved.boxD) === -moved.right, 'the cars stop on the side the garages are');
});
