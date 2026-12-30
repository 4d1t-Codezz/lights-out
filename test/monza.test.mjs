// Monza's stands, trees and old oval were placed from the satellite picture, so make sure nothing stands inside anything else and that no two stands look alike.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadPit, loadTrack } from '../scripts/load-track.mjs';
import { COVERED, HUMPS, MAPPED, OVAL, grown } from '../src/world/monza.js';
import { inside } from '../src/world/stands.js';

const read = (f) => fs.readFileSync(new URL(`../public/tracks/monza/${f}`, import.meta.url)), T = loadTrack('monza'), L = loadPit('monza', T), scenery = JSON.parse(read('scenery.json')), bin = read('woods.bin'), woods = new Int16Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length));
const trees = []; for (let k = 0; k < woods.length; k += 3) trees.push([woods[k], woods[k + 1]]);

test('every mapped stand at Monza has one design, and no two temporary ones are alike', () => {
  scenery.stands.forEach((_, k) => assert.ok(!!COVERED[k] !== !!MAPPED[k], `stand ${k}`));
  const all = Object.values(MAPPED), look = all.map(({ name, ...s }) => JSON.stringify(s)); assert.equal(new Set(look).size, all.length, 'two stands share a look');
  for (const s of all) assert.ok(Math.abs(s.blocks.reduce((a, b) => a + b[0], 0) - 1) < 1e-9, `${s.name}: its blocks fill its whole length`);
});
test('no tree grows through a building, in the pit lane, or on the old oval', () => {
  const near = scenery.buildings.map((b) => { const P = []; for (let i = 0; i < b.p.length; i += 2) P.push([b.p[i], b.p[i + 1]]); return { name: b.name, P }; }).filter(({ P }) => Math.abs(P[0][0] + 420) < 250 && P[0][1] > -450 && P[0][1] < 150);
  for (const [x, y] of trees) {
    for (const b of near) assert.ok(!inside(b.P, x, y), `a tree at ${x}, ${y} stands in ${b.name || 'a building'}`);
    const d = Math.hypot(x - OVAL.x, y - OVAL.y) - OVAL.r; assert.ok(Math.abs(d) > OVAL.wide / 2, `a tree at ${x}, ${y} stands on the oval`);
  }
  for (let i = 0; i < L.n; i += 4) for (const [x, y] of trees) assert.ok(Math.hypot(x - L.x[i], y - L.y[i]) > 5, `a tree at ${x}, ${y} stands in the pit lane`);
});
test('the forest is thick beside the track', () => {
  let beside = 0; for (let i = 0; i < T.n; i += 50) if (trees.some(([x, y]) => Math.hypot(x - T.x[i], y - T.y[i]) < 45)) beside++;
  assert.ok(beside / Math.ceil(T.n / 50) > 0.6, `trees within 45 m along ${((100 * beside) / Math.ceil(T.n / 50)).toFixed(0)} % of the lap`);
});
test('the trees that monza.js plants itself keep clear of the road, the pit lane, the stands and the old oval', () => {
  const o = {}, list = grown(T, L, scenery); assert.ok(list.length > 300 && list.some((q) => q[4] === 'rust') && list.some((q) => q[4] === 'bare'));
  for (const [x, y] of list) {
    T.wall(x, y, o); assert.ok(o.d < -3, `a tree at ${x}, ${y} stands inside the barriers`); assert.ok(Math.abs(Math.hypot(x - OVAL.x, y - OVAL.y) - OVAL.r) > OVAL.wide / 2, `a tree at ${x}, ${y} stands on the oval`);
    for (let i = 0; i < L.n; i += 4) assert.ok(Math.hypot(x - L.x[i], y - L.y[i]) > 5, `a tree at ${x}, ${y} stands in the pit lane`);
    for (const st of scenery.stands) for (let i = 0; i < st.front.length; i += 2) assert.ok(Math.hypot(x - st.front[i], y - st.front[i + 1]) > 8, `a tree at ${x}, ${y} stands in front of ${st.name}`);
  }
});
test('the orange humps stand behind the kerb on the inside of the chicanes', () => {
  for (const [from, to, side] of HUMPS) { let k = 0; for (let i = Math.round(from / T.step); i <= Math.round(to / T.step); i++) k += T.rl.k[i]; assert.equal(Math.sign(k), side, `hump at ${from} m`); }
});
