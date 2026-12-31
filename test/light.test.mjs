import test from 'node:test'; import assert from 'node:assert/strict';
import { TIMES, WET_TIMES } from '../src/world/sky.js'; import { lamp, shine } from '../src/world/lamps.js';

// On pictures from real cars hardly anything is pure black: the camera opens up the shade, and light bounces off road and walls.
test('at every hour, dry and wet, the camera opens up the shade and nothing is pure black', () => {
  for (const [kind, all] of [['dry', TIMES], ['wet', WET_TIMES]]) for (const [k, t] of Object.entries(all)) { assert.ok(t.grade?.open >= 0.3 && t.grade.open <= 0.7, `${kind} ${k}: open ${t.grade?.open}`); assert.ok(t.grade.black > 0.01 && t.grade.black < 0.05, `${kind} ${k}: black ${t.grade.black}`); }
});
test('lamps never fog the whole picture', () => { for (const all of [TIMES, WET_TIMES]) for (const [k, t] of Object.entries(all)) assert.ok(t.bloom <= 0.06, `${k}: bloom ${t.bloom}`); });
test('a floodlight spills a little of its light outside the beam', () => {
  const l = lamp({ x: 0, y: 0, z: 12, aim: [0, 1, -1], wide: 0.6, reach: 80, power: 1 }), beam = shine(l, 0, 12, 0), beside = shine(l, 0, -12, 0); // as far away on either side
  assert.ok(beside > 0.03 * beam && beside < 0.15 * beam, `outside the beam ${beside}, in it ${beam}`);
});
