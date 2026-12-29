// After dark the light has to come from the lamps: pools on the road, dark fields behind the stands.
import test from 'node:test';
import assert from 'node:assert/strict';
import { floodField } from '../src/world/util.js';

const n = 200, side = 1000, track = { n: 101, step: 6, x: Array.from({ length: 101 }, (_, i) => 200 + i * 6), y: Array(101).fill(-500) }, pole = { x: 500, z: 515, yaw: Math.PI }; // a straight along z = 500, one lamp beside it that points at it
const at = (field, x, z) => field[Math.floor((z / side) * n) * n + Math.floor((x / side) * n)];
test('the road is brightest where a lamp points and dimmer away from it, but never dark', () => {
  const f = floodField(track, [pole], [0, 0, side], n); assert.ok(at(f, 500, 503) > at(f, 650, 503) * 1.2); assert.ok(at(f, 650, 503) > 0.6);
});
test('light dies away beyond the stands', () => {
  const f = floodField(track, [pole], [0, 0, side], n); assert.ok(at(f, 650, 560) < at(f, 650, 503)); assert.ok(at(f, 650, 560) > 0.2, 'stands stay lit'); assert.equal(at(f, 500, 800), 0);
});
test('a circuit without lamps on the map is lit evenly', () => { const f = floodField(track, [], [0, 0, side], n); assert.ok(Math.abs(at(f, 400, 503) - at(f, 650, 503)) < 0.02); assert.ok(at(f, 400, 503) > 0.95); });
