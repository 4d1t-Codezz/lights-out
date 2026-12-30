import test from 'node:test';
import assert from 'node:assert/strict';
import { banner } from '../src/world/stands.js';

test('a banner shows whole names, whatever its length', () => {
  for (const length of [3, 5, 8.4, 11, 13, 22]) for (let go = 0; go < 20; go++) for (const flip of [false, true]) {
    const cloths = { p: [], u: [], c: [], i: [] }; banner(cloths, (x, y, z) => ({ x, y, z }), 0, length, 0, 1, 0, flip);
    const across = cloths.u.filter((_, k) => k % 2 === 0), from = Math.min(...across), to = Math.max(...across);
    assert.ok(to > from && Number.isInteger(from * 2) && Number.isInteger(to * 2), `${length} m: ${from} to ${to}`); // the sheet holds the name twice, once in each half
  }
});
