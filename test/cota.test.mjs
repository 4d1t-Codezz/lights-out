import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { frame } from '../src/world/build.js'; import { STANDS } from '../src/world/cota.js'; import { inside } from '../src/world/stands.js'; import { TIMES, WET_TIMES } from '../src/world/sky.js';
import { loadPit, loadTrack } from '../scripts/load-track.mjs'; import { outsideLane } from '../src/sim/pit.js'; import look from '../src/world/look/cota.js';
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
/** The five-pointed shapes among the painted fields: middle, metres to the tips, outline, place in the list. */
const starsOf = (fields) => fields.flatMap(({ p, c }, k) => { if (!p) return []; const P = Array.from({ length: p.length / 2 }, (_, i) => [p[2 * i], p[2 * i + 1]]), x = P.reduce((s, q) => s + q[0], 0) / P.length, y = P.reduce((s, q) => s + q[1], 0) / P.length, d = P.map((q) => Math.hypot(q[0] - x, q[1] - y)), n = d.length, tips = d.filter((v, i) => v > d[(i + 1) % n] && v > d[(i + n - 1) % n]), r = Math.max(...d); return tips.length === 5 && Math.min(...tips) > 0.85 * r && Math.min(...d) < 0.5 * r ? [{ x, y, r, d, c, k }] : []; });
test('stars are painted on the run-off, over the stripes, and no two are the same', () => {
  const T = loadTrack('cota'), lane = loadPit('cota', T), stars = starsOf(look.fields), shapes = new Set(stars.map(({ d, r }) => d.map((v) => (v / r).toFixed(3)).join())), o = {};
  for (const [where, x, y, far, few] of [['turn 2', -120, -245, 110, 12], ['turns 3 and 4', 145, -50, 45, 10], ['turn 12', -111, 299, 10, 1], ['turn 16', -80, -20, 75, 12], ['turn 18', -385, -20, 75, 12]]) assert.ok(stars.filter((s) => Math.hypot(s.x - x, s.y - y) < far).length >= few, `too few stars at ${where}`);
  assert.equal(shapes.size, stars.length); assert.ok(new Set(stars.map((s) => s.c)).size >= 3); assert.ok(stars[0].k > look.fields.findLastIndex((f) => Array.isArray(f)), 'a stripe would cover them');
  for (const { x, y } of stars) { const near = T.nearest(x, y), at = `the star at ${x.toFixed(0)}, ${y.toFixed(0)}`; T.wall(x, y, o); assert.ok(Math.hypot(T.x[near] - x, T.y[near] - y) > Math.max(T.wl[near], T.wr[near]), `${at} lies on the road`); assert.ok(o.d > 0, `${at} lies behind the barrier`); assert.ok(outsideLane(lane, x, y) > 0, `${at} lies in the pit lane`); }
});
