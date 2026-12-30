// Silverstone's stands, Wing and hotel were placed from the map and the satellite picture, so make sure they stand clear of the road, the pit lane and each other, and that no two stands look alike.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadPit, loadTrack } from '../scripts/load-track.mjs';
import { BLADES, PEAKS, PROW, SCREENS, STANDS, TEETH, TENTS, TRACED, moved, sawteeth } from '../src/world/silverstone.js';
import look from '../src/world/look/silverstone.js';
import { inside } from '../src/world/stands.js';

const read = (f) => fs.readFileSync(new URL(`../public/tracks/silverstone/${f}`, import.meta.url)), T = loadTrack('silverstone'), L = loadPit('silverstone', T), scenery = JSON.parse(read('scenery.json')), bin = read('woods.bin'), woods = new Int16Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length));
const outline = (front, depth) => { const n = front.length, dx = front[n - 2] - front[0], dy = front[n - 1] - front[1], l = Math.hypot(dx, dy), P = []; for (let i = 0; i < n; i += 2) P.push([front[i], front[i + 1]]); return [...P, ...P.slice().reverse().map(([x, y]) => [x + (dy / l) * depth, y - (dx / l) * depth])]; }; // on the map a front is walked with the track on the left
const stands = [...scenery.stands.map((s, k) => ({ name: STANDS[k].name, P: outline(moved(s.front, STANDS[k].shift), s.depth) })), ...TRACED.map((s) => ({ name: s.style.name, P: outline(s.front, s.depth) }))];
const pairs = (b) => { const P = []; for (let i = 0; i < b.p.length; i += 2) P.push([b.p[i], b.p[i + 1]]); return P; }, fill = (P) => { const out = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; for (let k = 0; k < 8; k++) out.push([p[0] + ((q[0] - p[0]) * k) / 8, p[1] + ((q[1] - p[1]) * k) / 8]); }); return out; };
const tents = TENTS.map(([x, y, l, w, deg]) => { const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + (c * i * l) / 2 - (s * j * w) / 2, y + (s * i * l) / 2 + (c * j * w) / 2]); });

test('every mapped stand at Silverstone has a design of its own', () => {
  scenery.stands.forEach((_, k) => assert.ok(STANDS[k], `stand ${k}`)); const all = [...Object.values(STANDS), ...TRACED.map((t) => t.style)], look = all.map(({ name, ...s }) => JSON.stringify(s)); assert.equal(new Set(look).size, all.length, 'two stands share a look');
});
test('the stands and tents are outside the barriers and clear of the pit lane', () => {
  const o = {}; for (const { name, P } of [...stands, ...tents.map((P, k) => ({ name: `tent ${k}`, P }))]) for (const [x, y] of fill(P)) {
    T.wall(x, y, o); assert.ok(o.d < -0.8, `${name} at ${x.toFixed(0)}, ${y.toFixed(0)} is ${o.d.toFixed(1)} m from the barrier's outside`);
    for (let i = L.enter; i < L.leave; i += 2) assert.ok(Math.hypot(x - L.x[i], y - L.y[i]) > 5, `${name} stands in the pit lane`); }
});
test('the big screens stand outside the barriers', () => { const o = {}; for (const [x, y, tx, ty] of SCREENS) { const l = Math.hypot(tx - x, ty - y); for (const k of [-6, 0, 6]) { T.wall(x - (k * (ty - y)) / l, y + (k * (tx - x)) / l, o); assert.ok(o.d < -1, `screen at ${x}, ${y}: ${o.d}`); } } });
test('nothing stands inside anything else', () => {
  const big = [23, 24, 11, 12, 206, 41, 33, 51].map((k) => ({ name: scenery.buildings[k].name || `building ${k}`, P: pairs(scenery.buildings[k]) })), all = [...stands, ...tents.map((P, k) => ({ name: `tent ${k}`, P })), ...big];
  for (const a of all) for (const b of all) if (a !== b) for (const [x, y] of fill(a.P)) assert.ok(!inside(b.P, x, y), `${a.name} reaches into ${b.name} at ${x.toFixed(0)}, ${y.toFixed(0)}`);
});
test('the prow of the Wing leaves the road into the pits free, and its blades are at most 30 m high', () => {
  const at = ([s, o]) => [-577.28 + 0.5764 * s + 0.8171 * o, -598.06 + 0.8171 * s - 0.5764 * o]; for (const [x, y] of fill(PROW.map(at))) for (let i = L.enter; i < L.leave; i++) assert.ok(Math.hypot(x - L.x[i], y - L.y[i]) > 4.4, `the prow is in the pit entry at ${x.toFixed(1)}, ${y.toFixed(1)}`);
  const lane = L.z[Math.round(L.boxes[0])], top = Math.max(...[...L.boxes].map((s) => L.z[Math.round(s)])); assert.ok(top + BLADES[1][2] - lane <= 31.5); BLADES.forEach((b, k) => { assert.ok(b[2] > b[3]); if (k) assert.equal(b[0], BLADES[k - 1][1]); });
});
test('no tree grows through a stand or a building', () => {
  const solid = [...stands.map((s) => s.P), ...scenery.buildings.filter((b) => b.name !== 'Aston Martin Formula One Team' && Math.hypot(b.p[0], b.p[1]) < 1200).map(pairs)]; for (let k = 0; k < woods.length; k += 3) if (Math.abs(woods[k]) < 1000 && Math.abs(woods[k + 1]) < 1200) for (const P of solid) if (inside(P, woods[k], woods[k + 1])) assert.fail(`a tree at ${woods[k]}, ${woods[k + 1]}`);
});
test('white teeth stand behind the white blocks of the kerb on the start straight, off the road and in front of the wall', () => {
  const b = look.paint.block, Q = sawteeth(T, b), o = {}, [[from, to]] = TEETH; assert.ok(Q.length > 30, `${Q.length} teeth`);
  for (const P of Q) for (const [s, u] of P) {
    assert.ok(s >= from - 0.01 || s <= to + 0.01, `a tooth at ${s.toFixed(1)} m is not on the start straight`); assert.ok((s / b) % 2 > 0.999 || (s / b) % 2 < 0.001, `the tooth at ${s.toFixed(1)} m stands behind a dark block`);
    const i = Math.round(s / T.step) % T.n, p = T.posAt(s, T.wl[i] + u); assert.ok(u > T.kerbL[i], 'behind the kerb'); T.wall(p.x, p.y, o); assert.ok(o.d > 0.3, `the tooth at ${s.toFixed(1)} m runs into the wall`);
  }
});
test('the tents with blue peaks stand outside the barriers and in no stand', () => {
  const o = {}, { from, to, n, r } = PEAKS; for (let k = 0; k < n; k++) { const x = from[0] + ((to[0] - from[0]) * k) / (n - 1), y = from[1] + ((to[1] - from[1]) * k) / (n - 1); T.wall(x, y, o); assert.ok(o.d < -r, `peak ${k}`); for (const { name, P } of stands) for (let q = 0; q < 8; q++) assert.ok(!inside(P, x + r * Math.cos(q * 0.785), y + r * Math.sin(q * 0.785)), `peak ${k} in ${name}`); }
});
test('every painted wall names a board that exists, and the walls of the start straight are one colour on both sides', () => {
  for (const [, , , k] of look.walls) assert.ok(k === -1 || look.boards[k], `board ${k}`); assert.ok(look.boards.length <= 10); const [from, to, side, k] = look.walls[0]; assert.ok(from > T.length - 200 && to > 200 && side === 0); assert.equal(look.boards[k][2], 'QATAR AIRWAYS');
});
