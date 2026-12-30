// Zandvoort's stands, pit building, tents and dunes were placed from the map and the satellite picture, so make sure they stand clear of the road, the pit lane and each other.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadPit, loadTrack } from '../scripts/load-track.mjs';
import { ARCHES, COAST, PIT, PONDS, SCREENS, STANDS, TENTS, VANS, archFeet, banks, dune, wildness } from '../src/world/zandvoort.js';
import { inside } from '../src/world/stands.js';

const read = (f) => fs.readFileSync(new URL(`../public/tracks/zandvoort/${f}`, import.meta.url)), T = loadTrack('zandvoort'), L = loadPit('zandvoort', T), scenery = JSON.parse(read('scenery.json')), bin = read('woods.bin'), woods = new Int16Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length));
const outline = (front, depth) => { const n = front.length, dx = front[n - 2] - front[0], dy = front[n - 1] - front[1], l = Math.hypot(dx, dy), P = []; for (let i = 0; i < n; i += 2) P.push([front[i], front[i + 1]]); return [...P, ...P.slice().reverse().map(([x, y]) => [x + (dy / l) * depth, y - (dx / l) * depth])]; };
const pairs = (b) => { const P = []; for (let i = 0; i < b.p.length; i += 2) P.push([b.p[i], b.p[i + 1]]); return P; }, fill = (P) => { const out = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; for (let k = 0; k < 8; k++) out.push([p[0] + ((q[0] - p[0]) * k) / 8, p[1] + ((q[1] - p[1]) * k) / 8]); }); return out; };
const box = (x, y, l, w, deg) => { const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + (c * i * l) / 2 - (s * j * w) / 2, y + (s * i * l) / 2 + (c * j * w) / 2]); };
// the pit building's own measurements start where util.js pitBuilding() puts its first corner: on the line of the garages, at the southern end of the footprint
const A = [-323.545, 90.168], U = [0.38129, 0.92446], pit = Object.entries(PIT).map(([name, [s0, s1, o0, o1]]) => ({ name: `pit ${name}`, P: [[s0, o0], [s1, o0], [s1, o1], [s0, o1]].map(([s, o]) => [A[0] + U[0] * s + U[1] * o, A[1] + U[1] * s - U[0] * o]) }));
const stands = scenery.stands.map((s, k) => ({ name: STANDS[k].name, P: outline(s.front, s.depth) })), tents = TENTS.map((t, k) => ({ name: `tent ${k}`, P: box(...t) })), vans = Array.from({ length: VANS.length / 5 }, (_, k) => ({ name: `caravan ${k}`, P: box(...VANS.slice(k * 5, k * 5 + 5)) }));

test('every mapped stand at Zandvoort has a design of its own', () => {
  scenery.stands.forEach((_, k) => assert.ok(STANDS[k], `stand ${k}`)); assert.equal(new Set(STANDS.map(({ name, ...s }) => JSON.stringify(s))).size, scenery.stands.length, 'two stands share a look');
});
test('stands, tents, caravans and the pit building are outside the barriers and clear of the pit lane', () => {
  const o = {}; for (const { name, P } of [...stands, ...tents, ...vans, ...pit]) for (const [x, y] of fill(P)) {
    T.wall(x, y, o); assert.ok(o.d < -0.8, `${name} at ${x.toFixed(0)}, ${y.toFixed(0)} is ${o.d.toFixed(1)} m from the barrier's outside`);
    for (let i = L.enter; i < L.leave; i += 2) assert.ok(Math.hypot(x - L.x[i], y - L.y[i]) > 5, `${name} stands in the pit lane`); }
});
test('the big screens stand outside the barriers', () => { const o = {}; for (const [x, y, tx, ty] of SCREENS) { const l = Math.hypot(tx - x, ty - y); for (const k of [-6, 0, 6]) { T.wall(x - (k * (ty - y)) / l, y + (k * (tx - x)) / l, o); assert.ok(o.d < -1, `screen at ${x}, ${y}: ${o.d}`); } } });
test('nothing stands inside anything else', () => {
  const all = [...stands, ...tents, ...pit.filter((p) => p.name !== 'pit terrace'), ...[124, 127, 130, 230, 231].map((k) => ({ name: `building ${k}`, P: pairs(scenery.buildings[k]) }))]; for (const a of all) for (const b of all) if (a !== b) for (const [x, y] of fill(a.P)) { const [cx, cy] = a.P.reduce(([p, q], [u, v]) => [p + u / a.P.length, q + v / a.P.length], [0, 0]); /* a hair's breadth in, so that shared walls don't count */ assert.ok(!inside(b.P, x + (cx - x) * 0.02, y + (cy - y) * 0.02), `${a.name} reaches into ${b.name} at ${x.toFixed(0)}, ${y.toFixed(0)}`); }
});
test('no dune rises on the road, the pit lane, a pond, or under a stand or a building of the circuit', () => {
  for (let i = 0; i < T.n; i += 3) for (const d of [-T.wr[i], 0, T.wl[i]]) assert.equal(wildness(T, T.x[i] - T.ty[i] * d, T.y[i] + T.tx[i] * d), 0); for (let i = L.enter; i < L.leave; i += 4) assert.equal(wildness(T, L.x[i], L.y[i]), 0);
  for (const { name, P } of [...stands, ...pit, ...tents]) for (const [x, y] of fill(P)) assert.ok(wildness(T, x, y) < 0.12, `${name} is buried at ${x.toFixed(0)}, ${y.toFixed(0)}: ${wildness(T, x, y).toFixed(2)}`); for (const P of PONDS) for (const [x, y] of fill(P)) assert.ok(wildness(T, x, y) < 0.02, `a dune in the pond at ${x}, ${y}`);
  for (let x = -600; x < 600; x += 13) for (let y = -500; y < 500; y += 13) { const h = dune(x, y); assert.ok(h > 0 && h < 8.5, `dune of ${h} m`); }
});
test('no tree stands in the sea, a stand or a building', () => {
  const water = [...COAST, [-12000, -11000], [-12000, 11200]], solid = [...stands.map((s) => s.P), ...scenery.buildings.filter((b) => Math.hypot(b.p[0], b.p[1]) < 1200).map(pairs)]; for (let k = 0; k < woods.length; k += 3) { assert.ok(!inside(water, woods[k], woods[k + 1]), `a tree in the sea at ${woods[k]}, ${woods[k + 1]}`); if (Math.hypot(woods[k], woods[k + 1]) < 1200) for (const P of solid) if (inside(P, woods[k], woods[k + 1])) assert.fail(`a tree in a building at ${woods[k]}, ${woods[k + 1]}`); }
});
test('the banks people stand on and the feet of the arches are outside the barriers and clear of the pit lane', () => {
  const o = {}, bank = banks(T, []); for (let i = 0; i < T.n; i += 2) for (const d of [-T.wr[i], 0, T.wl[i]]) { const x = T.x[i] - T.ty[i] * d, y = T.y[i] + T.tx[i] * d; T.wall(x, y, o); assert.equal(bank(x, y, -o.d), 0, `a bank on the road at ${i * T.step}`); }
  for (const [s] of ARCHES) for (const [x, y] of archFeet(T, s)) { T.wall(x, y, o); assert.ok(o.d < 0.2, `an arch at ${s} stands ${o.d.toFixed(2)} m inside the barriers`); let r = 1e9, k = 0; for (let i = 0; i < L.n; i++) { const d = Math.hypot(x - L.x[i], y - L.y[i]); if (d < r) { r = d; k = i; } } assert.ok(r > L.wl[k], `the arch at ${s} stands ${(L.wl[k] - r).toFixed(2)} m inside the pit lane`); }
});
