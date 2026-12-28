import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { frame } from '../src/world/build.js'; import { STANDS } from '../src/world/cota.js'; import { inside } from '../src/world/stands.js'; import { TIMES, WET_TIMES } from '../src/world/sky.js';
const scenery = JSON.parse(fs.readFileSync(new URL('../public/tracks/cota/scenery.json', import.meta.url)));

test('every mapped stand at COTA has its own design, and no two are alike', () => {
  assert.equal(STANDS.length, scenery.stands.length); const own = STANDS.slice(1); // the first is the permanent main grandstand
  const look = own.map((s) => JSON.stringify([s.seat, s.tint, s.roof, s.front, s.blocks])); assert.equal(new Set(look).size, own.length); assert.equal(new Set(own.map((s) => s.name)).size, own.length);
  for (const s of own) assert.ok(Math.abs(s.blocks.reduce((a, b) => a + b[0], 0) - 1) < 1e-9, `${s.name}: its blocks fill its whole length`);
});
test('a building frame measures along, outward to the right, and up', () => {
  const F = frame([10, 20], [10, 50], 3), p = F.at(5, 2, 4); assert.equal(F.l, 30); // walking north, right is east
  assert.deepEqual([p.x, p.y, -p.z].map((v) => +v.toFixed(9)), [12, 7, 25]); assert.deepEqual(F.ground(5, 2), [12, 25]);
});
test('a point is told apart from outside a footprint', () => { const L = [[0, 0], [10, 0], [10, 4], [4, 4], [4, 10], [0, 10]]; assert.ok(inside(L, 2, 8)); assert.ok(!inside(L, 8, 8)); });
test('it can rain at every time of day, never brighter than in the dry', () => {
  assert.deepEqual(Object.keys(WET_TIMES), Object.keys(TIMES)); for (const k in TIMES) { assert.ok(WET_TIMES[k].sun <= TIMES[k].sun, k); assert.ok(WET_TIMES[k].haze > TIMES[k].haze, k); }
});
test('every picture the new scenery needs is in the game', () => {
  for (const f of ['limestone', 'plaster', 'ribbed', 'shingle', 'people']) for (const e of ['', '_n']) assert.ok(fs.existsSync(new URL(`../public/tex/${f}${e}.webp`, import.meta.url)), f + e); for (const f of ['trees.webp', 'spray.webp', 'sky_rain.jpg', 'sky_rain.bin']) assert.ok(fs.existsSync(new URL(`../public/tex/${f}`, import.meta.url)), f);
});
