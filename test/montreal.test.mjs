// Montréal's stands, suites, tents, bridges and trees were placed from the satellite picture, so make sure nothing stands on the road or inside anything else, that no two stands look alike, and that the water stays off the land.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadPit, loadTrack } from '../scripts/load-track.mjs';
import { CANADA, CANALS, CASINO, DOME, FAR_WATER, HOUSES, IN_THE_WAY, PLOTS, SCREENS, SHOAL, STANDS, WATER, bushes, corners, lawnWidth } from '../src/world/montreal.js';
import look from '../src/world/look/montreal.js';
import { COASTERS, PYLON, RIDES, ride } from '../src/world/montreal-skyline.js';
import { outsideLane } from '../src/sim/pit.js';
import { inside } from '../src/world/stands.js';
import { seatLine } from '../src/world/seating.js';

const read = (f) => fs.readFileSync(new URL(`../public/tracks/montreal/${f}`, import.meta.url)), T = loadTrack('montreal'), L = loadPit('montreal', T), scenery = JSON.parse(read('scenery.json')), bin = read('woods.bin'), woods = new Int16Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length));
const trees = []; for (let k = 0; k < woods.length; k += 3) trees.push([woods[k], woods[k + 1]]);
const plans = scenery.stands.map((st, k) => { const Q = seatLine(st.front, st.depth), end = Q[Q.length - 1].s - (STANDS[k].short || 0), P = Q.filter((p) => p.s <= end); return [...P.map((p) => [p.x, p.y]), ...P.map((p) => [p.x + p.nx * st.depth, p.y + p.ny * st.depth]).reverse()]; });
const houses = scenery.buildings.map((b) => { const P = []; for (let i = 0; i < b.p.length; i += 2) P.push([b.p[i], b.p[i + 1]]); return { name: b.name || 'a building', P }; }).filter(({ P }) => Math.abs(P[0][0]) < 500 && Math.abs(P[0][1]) < 1300);
const plots = [...Object.entries(PLOTS).map(([name, p]) => ({ name, P: corners(p) })), ...HOUSES.map((h, k) => ({ name: `team house ${k + 1}`, P: corners(h) }))];
/** Points along the edge of an outline, about every two metres. */
const edge = (P) => P.flatMap(([a, b], k) => { const [c, d] = P[(k + 1) % P.length], n = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) / 2)); return Array.from({ length: n }, (_, i) => [a + ((c - a) * i) / n, b + ((d - b) * i) / n]); });
const wallGap = (x, y) => { const o = {}; T.wall(x, y, o); return -o.d; }, laneGap = (x, y) => { let d = 1e9; for (let i = 0; i < L.n; i += 2) d = Math.min(d, Math.hypot(L.x[i] - x, L.y[i] - y)); return d; };

test('every mapped stand at Montréal has a design of its own', () => {
  assert.equal(STANDS.length, scenery.stands.length); assert.equal(new Set(STANDS.map(({ name, ...s }) => JSON.stringify(s))).size, STANDS.length, 'two stands share a look'); assert.equal(new Set(STANDS.map((s) => s.name)).size, STANDS.length);
  STANDS.forEach((s, k) => { const deep = (scenery.stands[k].depth - 1.8) / s.rows; assert.ok(deep > 0.68 && deep < 1.05, `${s.name}: rows ${deep.toFixed(2)} m deep`); });
});
test('stands, suites and tents keep clear of the road, the barriers and the pit lane', () => {
  for (const { name, P } of [...plans.map((P, k) => ({ name: STANDS[k].name, P })), ...plots]) for (const [x, y] of edge(P)) { assert.ok(wallGap(x, y) > (STANDS.some((s) => s.name === name) ? 0.3 : 0.6), /* the mapped stands really stand right against the wall */ `${name} is ${wallGap(x, y).toFixed(1)} m behind the barrier at ${x.toFixed(0)}, ${y.toFixed(0)}`); assert.ok(laneGap(x, y) > 4.5, `${name} reaches the pit lane at ${x.toFixed(0)}, ${y.toFixed(0)}`); }
  for (const { a, b } of SCREENS) for (const [x, y] of [a, b]) assert.ok(wallGap(x, y) > 1, `a screen stands ${wallGap(x, y).toFixed(1)} m behind the barrier at ${x}, ${y}`);
});
test('no mapped building that is drawn stands on the track side of a barrier', () => {
  scenery.buildings.forEach((b, k) => { if (k === 2 || IN_THE_WAY.has(k) || Math.abs(b.p[0]) > 450 || Math.abs(b.p[1]) > 1100) return; const P = []; for (let i = 0; i < b.p.length; i += 2) P.push([b.p[i], b.p[i + 1]]); for (const [x, y] of edge(P)) assert.ok(wallGap(x, y) > 0, `${b.name || `building ${k}`} reaches the road at ${x.toFixed(0)}, ${y.toFixed(0)}`); });
});
test('the Canada pavilion as drawn keeps behind the barrier', () => {
  for (const [[x, y], [u, v], deep] of CANADA) { const l = Math.hypot(u - x, v - y), n = [(v - y) / l, (x - u) / l]; for (const [a, b] of edge([[x, y], [u, v], [u + n[0] * deep, v + n[1] * deep], [x + n[0] * deep, y + n[1] * deep]])) assert.ok(wallGap(a, b) > 0.6, `${wallGap(a, b).toFixed(1)} m behind the barrier at ${a.toFixed(0)}, ${b.toFixed(0)}`); }
});
test('nothing stands inside anything else', () => {
  const all = [...plans.map((P, k) => ({ name: STANDS[k].name, P })), ...plots]; all.forEach((a, i) => all.forEach((b, j) => { if (i === j) return; for (const [x, y] of edge(a.P)) { const c = [0, 1].map((q) => a.P.reduce((m, p) => m + p[q], 0) / a.P.length), p = [x + (c[0] - x) * 0.12, y + (c[1] - y) * 0.12]; assert.ok(!inside(b.P, ...p), `${a.name} stands in ${b.name} at ${x.toFixed(0)}, ${y.toFixed(0)}`); } }));
  const pit = houses.find((h) => h.name === 'Paddocks'); for (const { name, P } of plots) for (const p of edge(P)) assert.ok(!inside(pit.P, ...p), `${name} stands in the pit building`);
});
test('no tree grows through a building, a stand or a tent, on the road, in the pit lane or in the water', () => {
  for (const [x, y] of trees) { const near = Math.abs(x) < 500 && Math.abs(y) < 1150; if (near) { for (const { name, P } of [...houses, ...plots]) assert.ok(!inside(P, x, y), `a tree at ${x}, ${y} stands in ${name}`); plans.forEach((P, k) => assert.ok(!inside(P, x, y), `a tree at ${x}, ${y} stands in ${STANDS[k].name}`)); assert.ok(laneGap(x, y) > 5, `a tree at ${x}, ${y} stands in the pit lane`); }
    for (const P of [...CANALS, ...FAR_WATER, ...SHOAL]) assert.ok(!inside(P, x, y), `a tree at ${x}, ${y} stands in the water`); }
});
test('the island lies between its waters and the road stays dry', () => {
  for (let i = 0; i < T.n; i += 3) for (const P of [...WATER, ...CANALS, ...FAR_WATER, ...SHOAL]) assert.ok(!inside(P, T.x[i], T.y[i]), `water on the road at ${T.x[i].toFixed(0)}, ${T.y[i].toFixed(0)}`);
  const wet = (x, y) => WATER.some((P) => inside(P, x, y)); for (const [name, x, y] of [['river', -330, -600], ['channel', -250, 700], ['basin', 330, -500], ['lake', 80, -350]]) assert.ok(wet(x, y), `the ${name} is water`); assert.ok(!wet(DOME.x + 60, DOME.y) || DOME.x < -416);
  assert.ok(Math.hypot(CASINO.x - T.x[Math.round(3700 / T.step)], CASINO.y - T.y[Math.round(3700 / T.step)]) < 200, 'the casino stands close to the back straight');
});
test('woods line a good part of the lap', () => {
  let beside = 0, n = 0; for (let i = 0; i < T.n; i += 50, n++) if (trees.some(([x, y]) => Math.hypot(x - T.x[i], y - T.y[i]) < 45)) beside++; assert.ok(beside / n > 0.5, `trees within 45 m along ${((100 * beside) / n).toFixed(0)} % of the lap`);
});
test('La Ronde and the Champlain Bridge stand where the map puts them, at their published heights', () => {
  const far = (x, y) => Math.min(...Array.from({ length: Math.floor(T.n / 20) }, (_, i) => Math.hypot(T.x[i * 20] - x, T.y[i * 20] - y)));
  for (const [name, { line, hills }] of Object.entries(COASTERS)) { const P = ride(line, hills); assert.ok(P.every((p) => p.h >= 1.5 && p.h <= 53.5 && far(p.x, p.y) > 900), `${name} is outside the park or too high`); const [a, b] = [line[0], line[line.length - 1]]; assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 6, `${name} does not come back to its start`); assert.ok(P.slice(1).every((p, i) => Math.abs(p.h - P[i].h) < 14), `${name} has a step in its track`); }
  assert.ok(Math.abs(Math.max(...ride(COASTERS.goliath.line, COASTERS.goliath.hills, 2).map((p) => p.h)) - 53) < 1, 'Goliath is 53 m high'); for (const [name, [x, y]] of Object.entries(RIDES)) assert.ok(x > -1010 && x < -440 && y > 1740 && y < 2420, `${name} stands outside La Ronde`);
  assert.ok(PYLON.top >= 168 && PYLON.top <= 170); const back = Math.round(3500 / T.step), ahead = Math.atan2(T.y[back + 5] - T.y[back], T.x[back + 5] - T.x[back]), to = Math.atan2(PYLON.y - T.y[back], PYLON.x - T.x[back]); assert.ok(Math.abs(to - ahead) < 0.2, 'the pylon stands almost straight ahead on the back straight');
});
test('grass runs from the white line to the wall along most of the lap, and stops before the barrier and the pit lane', () => {
  let green = 0; for (const side of [1, -1]) for (let i = 0; i < T.n; i++) { const wide = lawnWidth(T, L, i, side); if (!wide) continue; green++; const p = T.posAt(i * T.step, side * ((side > 0 ? T.wl : T.wr)[i] + wide)); assert.ok(wallGap(p.x, p.y) < 0.4, `grass reaches ${wallGap(p.x, p.y).toFixed(1)} m behind the barrier at ${(i * T.step).toFixed(0)} m`); assert.ok(outsideLane(L, p.x, p.y) > -0.2, `grass grows in the pit lane at ${(i * T.step).toFixed(0)} m`); }
  assert.ok(green / (2 * T.n) > 0.8, `grass along ${((50 * green) / T.n).toFixed(0)} % of both edges`);
});
test('bushes stand behind the fence, off the pit lane, the stands, the buildings and the water', () => {
  const B = bushes({ track: T, lane: L, scenery }); assert.ok(B.length > 500, `${B.length} bushes`); for (const { x, y } of B) { assert.ok(wallGap(x, y) > 3, `a bush ${wallGap(x, y).toFixed(1)} m behind the barrier at ${x.toFixed(0)}, ${y.toFixed(0)}`); for (const { name, P } of [...houses, ...plots]) assert.ok(!inside(P, x, y), `a bush stands in ${name}`); plans.forEach((P, k) => assert.ok(!inside(P, x, y), `a bush stands in ${STANDS[k].name}`)); for (const P of [...WATER, ...CANALS]) assert.ok(!inside(P, x, y), 'a bush stands in the water'); }
});
test('one sponsor after another covers the walls round the whole lap', () => {
  for (const side of [1, -1]) for (let s = 0; s < T.length; s += 10) assert.ok(look.walls.some(([from, to, q]) => (!q || q === side) && (((s - from) % T.length) + T.length) % T.length <= (((to - from) % T.length) + T.length) % T.length), `the wall at ${s} m on side ${side} has no print of its own`); for (const w of look.walls) assert.ok(w[3] < look.boards.length);
});
