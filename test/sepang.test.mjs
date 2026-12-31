// Sepang's stands, palms, canopies and flags were placed from the satellite picture, so make sure nothing stands on the road or inside anything else, and that no two stands look alike.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadPit, loadTrack } from '../scripts/load-track.mjs';
import { CANOPIES, FAN, FLAG, PARK, PLANTED, POLES, POND, SOLAR, STANDS, TOWER, YARD, ZIGZAG, palmSpots, parkPlaces } from '../src/world/sepang.js';
import { seatLine } from '../src/world/seating.js';
import { inside } from '../src/world/stands.js';
import { pruned } from '../src/world/pruned.js';
import LOOK from '../src/world/look/sepang.js';

const read = (f) => fs.readFileSync(new URL(`../public/tracks/sepang/${f}`, import.meta.url)), T = loadTrack('sepang'), L = loadPit('sepang', T), scenery = JSON.parse(read('scenery.json')), bin = read('woods.bin'), woods = new Int16Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length));
const trees = []; for (let k = 0; k < woods.length; k += 3) trees.push([woods[k], woods[k + 1]]);
const rings = scenery.buildings.map((b) => { const P = []; for (let i = 0; i < b.p.length; i += 2) P.push([b.p[i], b.p[i + 1]]); return P; }), near = rings.map((P, k) => ({ P, k })).filter(({ P }) => Math.abs(P[0][0]) < 800 && Math.abs(P[0][1]) < 700);
const depth = (o) => (o.kind === 'round' ? 0.6 : o.kind === 'hill' ? 0.8 : 1) + o.rows * o.deep + (o.kind === 'round' ? 0 : 2.8);
/** Points all over a stand: along its line, from the front wall to the back of its last row. */
const spots = (k) => { const o = STANDS[k], P = seatLine(scenery.stands[k].front, depth(o) + 2), out = []; for (let i = 0; i < P.length; i += 2) for (let q = 0; q <= depth(o); q += 2) out.push([P[i].x + P[i].nx * q, P[i].y + P[i].ny * q]); return out; };
const toRoad = (x, y) => { let d = 1e9; for (let i = 0; i < T.n; i++) d = Math.min(d, Math.hypot(T.x[i] - x, T.y[i] - y) - Math.max(T.wl[i], T.wr[i])); return d; }, toLane = (x, y) => { let d = 1e9; for (let i = 0; i < L.n; i++) d = Math.min(d, Math.hypot(L.x[i] - x, L.y[i] - y)); return d; };

test('every mapped stand has a design of its own', () => {
  assert.equal(Object.keys(STANDS).length, scenery.stands.length); const look = Object.values(STANDS).map((o) => JSON.stringify([o.rows, o.base, o.seats, o.stripe, o.full])); assert.equal(new Set(look).size, look.length, 'two stands share a look');
});
test('stands are clear of the road, the barriers, the pit lane, the buildings and each other', () => {
  const o = {}, all = Object.keys(STANDS).map((k) => [k, spots(k)]);
  for (const [k, pts] of all) for (const [x, y] of pts) {
    const name = STANDS[k].name; assert.ok(toRoad(x, y) > 3, `${name} stands on the road at ${x}, ${y}`); assert.ok(toLane(x, y) > 6, `${name} stands in the pit lane at ${x}, ${y}`); T.wall(x, y, o); assert.ok(o.d < -0.3, `${name} stands in the barriers at ${x}, ${y}`);
    for (const { P, k: b } of near) if (!CANOPIES.includes(b)) assert.ok(!inside(P, x, y), `${name} stands in building ${b}`);
  }
  for (const [a, A] of all) for (const [b, B] of all) if (a < b) for (const [x, y] of A) for (const [u, v] of B) if (Math.hypot(x - u, y - v) < 1) assert.fail(`${STANDS[a].name} stands in ${STANDS[b].name} at ${x}, ${y}`);
});
test('the round roof ends above the kerbs, and its core and the fan stand between the two straights', () => {
  assert.ok(toRoad(TOWER.x, TOWER.y) > TOWER.r - 2.5, `${toRoad(TOWER.x, TOWER.y)}`); for (const [x, y, q] of [[TOWER.x, TOWER.y, TOWER.drum], [FAN.x, FAN.y, 1]]) assert.ok(toRoad(x, y) > q + 8);
});
test('canopies, poles, containers and the flag on the bank stand on free ground', () => {
  const stands = Object.keys(STANDS).flatMap(spots), row = YARD.flatMap(([x, y, n]) => Array.from({ length: n }, (_, k) => [x + k * 12.8, y])), all = [...ZIGZAG.flat(), ...POLES, ...row, ...FLAG.upper, ...FLAG.lower];
  for (const [x, y] of all) { assert.ok(toRoad(x, y) > 6, `on the road: ${x}, ${y}`); for (const { P, k } of near) assert.ok(!inside(P, x, y), `${x}, ${y} in building ${k}`); for (const [u, v] of stands) assert.ok(Math.hypot(x - u, y - v) > 1.2, `${x}, ${y} in a stand`); }
  assert.ok([...SOLAR, ...CANOPIES].every((k) => scenery.buildings[k]));
});
const park = []; for (let k = 0; k < PARK.length; k += 2) park.push([PARK[k], PARK[k + 1]]);
test('trees near the road stand clear of the barriers, the palms and the far trees', () => {
  const o = {}, palms = palmSpots({ track: T, scenery, lane: L }); assert.ok(park.length > 200, `${park.length} trees`);
  for (const [x, y] of park) { T.wall(x, y, o); assert.ok(o.d < -5, `a tree at the barrier at ${x}, ${y}`); for (const [list, gap] of [[palms, 5], [trees, 3]]) for (const [a, b] of list) assert.ok(Math.hypot(a - x, b - y) > gap, `two trees in one place at ${x}, ${y}`); }
});
test('no tree or palm grows on the road, in the pit lane, in a building, a stand or the pond', () => {
  const palms = palmSpots({ track: T, scenery, lane: L }), stands = Object.keys(STANDS).flatMap(spots); assert.ok(palms.length > 500, `${palms.length} palms`);
  const close = [...trees.map((t) => [...t, 'tree']), ...palms.map(([x, y]) => [x, y, 'palm']), ...park.map(([x, y]) => [x, y, 'park tree'])].filter(([x, y]) => Math.abs(x) < 800 && Math.abs(y) < 700);
  for (const [x, y, what] of close) { assert.ok(toRoad(x, y) > 4, `a ${what} on the road at ${x}, ${y}`); assert.ok(toLane(x, y) > 5, `a ${what} in the pit lane at ${x}, ${y}`); assert.ok(!inside(POND, x, y), `a ${what} in the pond at ${x}, ${y}`); for (const { P, k } of near) assert.ok(!inside(P, x, y), `a ${what} in building ${k} at ${x}, ${y}`); }
  for (const [x, y, what] of close) for (const [u, v] of stands) if (Math.abs(x - u) < 1 && Math.abs(y - v) < 1) assert.fail(`a ${what} in a stand at ${x}, ${y}`);
  for (const [x, y] of trees) for (const P of PLANTED) assert.ok(!inside(P, x, y), `a forest tree among the palms at ${x}, ${y}`);
});
test('the traps are gravel to the car as well as to the eye', () => {
  const g = T.g, at = (x, y) => T.surf[Math.floor((y - g.y0) / g.g) * g.w + Math.floor((x - g.x0) / g.g)];
  for (const [x, y] of [[-420, 380], [360, 260], [450, -10], [590, -110], [180, -410], [-400, -365]]) assert.equal(at(x, y), 3, `${x}, ${y}`);
});
test('no broad tree hides the palms outside Turns 3 and 4, neither from the map nor one planted near the road', () => {
  const near = ([x, y]) => { const P = T.locate(x, y, T.nearest(x, y)); return P.s > 800 && P.s < 1790 && Math.abs(P.d) < 110; }, broad = (list) => list.filter((q) => near(q) && ![5, 6].includes(q[3])).length, asTrees = (flat) => { const out = []; for (let k = 0; k < flat.length; k += 2) out.push([flat[k], flat[k + 1], 1, 0]); return out; };
  const all = trees.map(([x, y]) => [x, y, 16, 1]), now = pruned(T, all, LOOK.pruned), before = parkPlaces(T), after = parkPlaces(T, LOOK.pruned);
  assert.ok(broad(all) > 100 && broad(asTrees(before.broad)) > 20, 'the map and the list have them'); assert.equal(broad(now), 0); assert.equal(broad(asTrees(after.broad)), 0); assert.ok(after.palms.length > before.palms.length, 'some of the places have a palm instead');
  const left = now.filter(near); assert.ok(left.length > 60, 'the crest is bare'); assert.ok(left.every((q) => q[2] < 12), 'a palm taller than those on the pictures');
});
