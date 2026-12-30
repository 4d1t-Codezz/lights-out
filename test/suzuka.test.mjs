// Suzuka's stands, wheel, tents and trees were placed from the satellite picture, so make sure nothing stands on the road or inside anything else and that no two stands look alike.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadPit, loadTrack } from '../scripts/load-track.mjs';
import { BANKS, CHERRIES, LAKE, LEAFLESS, MAIN, TENTS, WHEEL, crossover } from '../src/world/suzuka.js';
import { inside } from '../src/world/stands.js';
import { seatLine } from '../src/world/seating.js';

const read = (f) => fs.readFileSync(new URL(`../public/tracks/suzuka/${f}`, import.meta.url)), T = loadTrack('suzuka'), L = loadPit('suzuka', T), scenery = JSON.parse(read('scenery.json')), bin = read('woods.bin'), woods = new Int16Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length));
const trees = []; for (let k = 0; k < woods.length; k += 3) trees.push([woods[k], woods[k + 1]]);
const plan = (st) => { const P = seatLine(st.front, st.depth + 6); return [...P.map((p) => [p.x, p.y]), ...P.map((p) => [p.x + p.nx * st.depth, p.y + p.ny * st.depth]).reverse()]; }, plans = scenery.stands.map(plan);
const houses = scenery.buildings.map((b) => { const P = []; for (let i = 0; i < b.p.length; i += 2) P.push([b.p[i], b.p[i + 1]]); return { name: b.name || 'a building', P }; }).filter(({ P }) => Math.abs(P[0][0]) < 1200 && Math.abs(P[0][1]) < 900);
const corners = ([x, y, l, w, deg]) => { const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].map(([p, q]) => [x + (p * l * c - q * w * s) / 2, y + (p * l * s + q * w * c) / 2]); };

test('every mapped stand at Suzuka has one design, and no two are alike', () => {
  scenery.stands.forEach((_, k) => assert.ok(!!BANKS[k] !== !!MAIN[k], `stand ${k}`));
  const all = Object.values(BANKS), look = all.map(({ name, ...s }) => JSON.stringify(s)); assert.equal(new Set(look).size, all.length, 'two stands share a look'); assert.equal(new Set(all.map((s) => s.name)).size, all.length);
  for (const s of all) assert.ok(Math.abs(s.blocks.reduce((a, b) => a + b[0], 0) - 1) < 1e-9, `${s.name}: its blocks fill its whole length`);
});
test('the stands keep clear of the road, the barriers, the pit lane and each other', () => {
  const o = {}; plans.forEach((P, k) => { for (const [x, y] of P) { T.wall(x, y, o); assert.ok(o.d < -2, `stand ${k} reaches the barrier at ${x.toFixed(0)}, ${y.toFixed(0)}`); for (let i = 0; i < L.n; i += 5) assert.ok(Math.hypot(L.x[i] - x, L.y[i] - y) > 6, `stand ${k} reaches the pit lane`); }
    plans.forEach((Q, j) => { if (j === k) return; const c = [0, 1].map((a) => P.reduce((m, p) => m + p[a], 0) / P.length); assert.ok(!inside(Q, ...c), `stand ${k} stands in stand ${j}`); }); });
});
test('the wheel and the tents stand on free ground', () => {
  const o = {}, spots = [...TENTS.flatMap((t) => corners(t).map((p) => ['a tent', ...p]))]; for (const u of [-10.5, 0, 10.5]) for (const d of [-8.5, 0, 8.5]) spots.push(['the wheel', WHEEL.x + WHEEL.ux * u + WHEEL.uy * d, WHEEL.y + WHEEL.uy * u - WHEEL.ux * d]);
  for (const [what, x, y] of spots) { T.wall(x, y, o); assert.ok(o.d < -4, `${what} at ${x.toFixed(0)}, ${y.toFixed(0)} is too near the track`); plans.forEach((P, k) => assert.ok(!inside(P, x, y), `${what} at ${x.toFixed(0)}, ${y.toFixed(0)} stands in stand ${k}`)); for (const h of houses) assert.ok(!inside(h.P, x, y), `${what} at ${x.toFixed(0)}, ${y.toFixed(0)} stands in ${h.name}`); }
  assert.ok(WHEEL.hub - WHEEL.r > 2.6, 'the lowest cabin clears the ground');
});
test('no tree grows through a building or a stand, or in the pit lane', () => {
  for (const [x, y] of trees) { if (Math.abs(x) > 1200 || Math.abs(y) > 800) continue; for (const h of houses) assert.ok(!inside(h.P, x, y), `a tree at ${x}, ${y} stands in ${h.name}`); plans.forEach((P, k) => assert.ok(!inside(P, x, y), `a tree at ${x}, ${y} stands in stand ${k}`)); for (let i = 0; i < L.n; i += 4) assert.ok(Math.hypot(x - L.x[i], y - L.y[i]) > 5, `a tree at ${x}, ${y} stands in the pit lane`); }
});
test('woods line a good part of the lap', () => {
  let beside = 0, n = 0; for (let i = 0; i < T.n; i += 50, n++) if (trees.some(([x, y]) => Math.hypot(x - T.x[i], y - T.y[i]) < 70)) beside++; assert.ok(beside / n > 0.5, `trees within 70 m along ${((100 * beside) / n).toFixed(0)} % of the lap`);
});

test('the lake by Spoon is water: no road and no tree in it', () => {
  for (const [x, y] of trees) assert.ok(!inside(LAKE, x, y), `a tree at ${x}, ${y} stands in the lake`);
  for (let i = 0; i < T.n; i += 4) assert.ok(!inside(LAKE, T.x[i], T.y[i]), `the road runs through the lake at ${T.x[i]}, ${T.y[i]}`);
});
test('every board on the bridge shows one whole word: none starts or ends in the middle of the lettering', () => {
  const VERTICES = 36, WORD = 0.5, cloths = { p: [], u: [], c: [], i: [] }; // of one board: 4 rows of 9; the sheet of prints has every word twice side by side
  crossover({ track: T, json: JSON.parse(read('track.json')), groundZ: () => 0 }, { cloths }); assert.equal(cloths.u.length, 6 * VERTICES * 2);
  for (let b = 0; b < cloths.u.length; b += VERTICES * 2) { const us = cloths.u.slice(b, b + VERTICES * 2).filter((_, k) => k % 2 === 0), a = Math.min(...us), e = Math.max(...us); assert.ok(e - a >= WORD, 'narrower than the word'); const middle = (((a + e) / 2) % WORD + WORD) % WORD; assert.ok(Math.abs(middle - WORD / 2) < 0.01, `board ${b / VERTICES / 2}: the word is ${((middle - WORD / 2) * 16).toFixed(1)} m off its middle`); }
});
test('the cherry trees and the leafless trees stand behind the barrier, and in no stand, building or lake', () => {
  const o = {}, spring = [...CHERRIES, ...LEAFLESS]; for (let k = 0; k < spring.length; k += 2) { const [x, y] = [spring[k], spring[k + 1]]; T.wall(x, y, o); assert.ok(o.d < -4, `a tree at ${x}, ${y} is too near the track`); for (const P of [...plans, ...houses.map((h) => h.P), LAKE]) assert.ok(!inside(P, x, y), `a tree at ${x}, ${y} stands in something`); }
});
