// The stands, benches, pines and railway of Barcelona were placed from the satellite picture, so make sure nothing stands on the road, in the pit lane or inside anything else, and that no two stands look alike.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadPit, loadTrack } from '../scripts/load-track.mjs';
import { MAIN, PINES, RAILWAY, SCOREBOARD, TEMPORARY, TERRACES, VIP, footprints } from '../src/world/barcelona.js';
import { inside } from '../src/world/stands.js';

const read = (f) => fs.readFileSync(new URL(`../public/tracks/barcelona/${f}`, import.meta.url)), T = loadTrack('barcelona'), L = loadPit('barcelona', T), scenery = JSON.parse(read('scenery.json')), bin = read('woods.bin'), woods = new Int16Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length));
const built = footprints(scenery), ring = (b) => { const P = []; for (let i = 0; i < b.p.length; i += 2) P.push([b.p[i], b.p[i + 1]]); return P; }, houses = scenery.buildings.map((b, k) => ({ k, kind: b.k, P: ring(b) })).filter(({ P }) => Math.abs(P[0][0]) < 750 && Math.abs(P[0][1]) < 850);
const cover = (P, step = 2) => { const [a, b, , d] = P, out = [], u = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step), v = Math.ceil(Math.hypot(d[0] - a[0], d[1] - a[1]) / step); for (let i = 0; i <= u; i++) for (let j = 0; j <= v; j++) out.push([a[0] + ((b[0] - a[0]) * i) / u + ((d[0] - a[0]) * j) / v, a[1] + ((b[1] - a[1]) * i) / u + ((d[1] - a[1]) * j) / v]); return out; }; // points all over a rectangle
const trees = [], pines = []; for (let k = 0; k < woods.length; k += 3) trees.push([woods[k], woods[k + 1]]); for (let k = 0; k < PINES.length; k += 2) pines.push([PINES[k], PINES[k + 1]]);

test('every mapped stand has one design, and no two are alike', () => {
  scenery.stands.forEach((_, k) => assert.equal([MAIN, TERRACES, TEMPORARY, VIP].filter((q) => q[k]).length, 1, `stand ${k}`));
  const look = [...Object.values(TERRACES), ...Object.values(TEMPORARY)].map(({ name, ...s }) => JSON.stringify(s, (_, v) => (typeof v === 'function' ? [0, 1, 2, 3].map((q) => v(q, q >> 1)) : v))); assert.equal(new Set(look).size, look.length, 'two stands share a look');
});
test('stands are clear of the road, the barriers and the pit lane', () => {
  const o = {}; for (const { name, P } of built) for (const [x, y] of cover(P)) { T.wall(x, y, o); assert.ok(o.d < -1, `${name} at ${x.toFixed(0)}, ${y.toFixed(0)} is ${o.d.toFixed(1)} m inside the barrier`); for (let i = 0; i < L.n; i += 2) assert.ok(Math.hypot(x - L.x[i], y - L.y[i]) > 5, `${name} stands in the pit lane at ${x.toFixed(0)}, ${y.toFixed(0)}`); }
});
test('nothing stands inside anything else', () => {
  for (const [i, { name, P }] of built.entries()) { const c = [0, 1].map((k) => (P[0][k] + P[2][k]) / 2); for (const [x, y] of cover(P.map((p) => p.map((v, k) => c[k] + (v - c[k]) * 0.96)))) {
    for (const q of built.slice(i + 1)) if (q.name !== name) assert.ok(!inside(q.P, x, y), `${name} and ${q.name} meet at ${x.toFixed(0)}, ${y.toFixed(0)}`); for (const h of houses) assert.ok(!inside(h.P, x, y), `${name} stands in building ${h.k} at ${x.toFixed(0)}, ${y.toFixed(0)}`); } }
});
test('no tree grows through a stand, a building, the pit lane or the railway', () => {
  const o = {}, near = (a, b, x, y) => { const l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, f = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / l)); return Math.hypot(x - a[0] - (b[0] - a[0]) * f, y - a[1] - (b[1] - a[1]) * f); };
  for (const [kind, list, gap] of [['tree', trees, 0], ['pine', pines, -4]]) for (const [x, y] of list) {
    if (Math.abs(x) > 750 || Math.abs(y) > 850) continue; for (const b of [...built, ...houses]) assert.ok(!inside(b.P, x, y), `a ${kind} at ${x}, ${y} stands in ${b.name || 'building ' + b.k}`); if (gap) { T.wall(x, y, o); assert.ok(o.d < gap, `a ${kind} at ${x}, ${y} stands at the barrier`); }
    for (let i = 0; i < L.n; i += 4) assert.ok(Math.hypot(x - L.x[i], y - L.y[i]) > 5, `a ${kind} at ${x}, ${y} stands in the pit lane`); for (let k = 1; k < RAILWAY.length; k++) assert.ok(near(RAILWAY[k - 1], RAILWAY[k], x, y) > 5.5, `a ${kind} at ${x}, ${y} stands on the railway`); }
});
test('the railway passes no building and no stand', () => {
  for (let k = 1; k < RAILWAY.length; k++) { const [a, b] = [RAILWAY[k - 1], RAILWAY[k]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])); for (let q = 0; q <= n; q++) { const x = a[0] + ((b[0] - a[0]) * q) / n, y = a[1] + ((b[1] - a[1]) * q) / n; for (const h of [...built, ...houses]) for (const [u, v] of [[0, 0], [4, -2], [-4, 2]]) assert.ok(!inside(h.P, x + u, y + v), `${h.name || 'building ' + h.k} on the railway at ${x.toFixed(0)}, ${y.toFixed(0)}`); } }
});
test('the scoreboard stands behind the barrier at the pit exit, clear of the lane, the buildings and the trees', () => {
  const o = {}, [x, y] = SCOREBOARD; T.wall(x, y, o); assert.ok(o.d < -4, 'at the barrier'); for (let i = 0; i < L.n; i++) assert.ok(Math.hypot(x - L.x[i], y - L.y[i]) > 8, 'in the pit lane');
  for (const b of [...built, ...houses]) for (const [u, v] of [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]]) assert.ok(!inside(b.P, x + u, y + v), `in ${b.name || 'building ' + b.k}`); for (const [a, b] of [...trees, ...pines]) assert.ok(Math.hypot(a - x, b - y) > 5, `a tree at ${a}, ${b}`);
});
test('no leafy tree stands inside a pine', () => {
  const cells = new Map(); for (const [x, y] of trees) { const k = `${Math.floor(x / 10)},${Math.floor(y / 10)}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push([x, y]); }
  for (const [x, y] of pines) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [a, b] of cells.get(`${Math.floor(x / 10) + i},${Math.floor(y / 10) + j}`) || []) assert.ok(Math.hypot(a - x, b - y) > 3, `a tree at ${a}, ${b} in the pine at ${x}, ${y}`);
});
