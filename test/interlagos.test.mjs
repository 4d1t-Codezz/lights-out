// The stands, tents and houses of Interlagos were placed from the satellite picture, and some stands no map shows were added, so make sure nothing stands on the road, in the pit lane or inside anything else.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadPit, loadTrack } from '../scripts/load-track.mjs';
import { ADDED, COVERED, LAKE, MASTS, TERRACES, TURN3, WALL, footprints } from '../src/world/interlagos.js';
import { inside } from '../src/world/stands.js';

const read = (f) => fs.readFileSync(new URL(`../public/tracks/interlagos/${f}`, import.meta.url)), T = loadTrack('interlagos'), L = loadPit('interlagos', T), scenery = JSON.parse(read('scenery.json')), bin = read('woods.bin'), woods = new Int16Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length));
const built = footprints(T, scenery), ring = (b) => { const P = []; for (let i = 0; i < b.p.length; i += 2) P.push([b.p[i], b.p[i + 1]]); return P; }, houses = scenery.buildings.map((b, k) => ({ k, kind: b.k, P: ring(b) })).filter(({ P }) => Math.abs(P[0][0]) < 460 && Math.abs(P[0][1]) < 640);
const cover = (P, step = 2) => { const [a, b, , d] = P, out = [], u = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step), v = Math.ceil(Math.hypot(d[0] - a[0], d[1] - a[1]) / step); for (let i = 0; i <= u; i++) for (let j = 0; j <= v; j++) out.push([a[0] + ((b[0] - a[0]) * i) / u + ((d[0] - a[0]) * j) / v, a[1] + ((b[1] - a[1]) * i) / u + ((d[1] - a[1]) * j) / v]); return out; }; // points all over a rectangle
const trees = []; for (let k = 0; k < woods.length; k += 3) trees.push([woods[k], woods[k + 1]]);

test('every mapped stand at Interlagos has one design, and no two stands are alike', () => {
  scenery.stands.forEach((_, k) => assert.equal([COVERED, TERRACES, TURN3].filter((q) => q[k]).length, 1, `stand ${k}`));
  const all = [...Object.values(COVERED), ...Object.values(TERRACES), ...Object.values(TURN3), ...ADDED.map((s) => s.style)], look = all.map(({ name, ...s }) => JSON.stringify(s)); assert.equal(new Set(look).size, all.length); assert.equal(new Set(all.map((s) => s.name)).size, all.length);
  for (const s of [...Object.values(TURN3), ...ADDED.map((a) => a.style)]) assert.ok(Math.abs(s.blocks.reduce((a, b) => a + b[0], 0) - 1) < 1e-9, `${s.name}: its blocks fill its whole length`);
});
test('stands and tents stand behind the barriers and clear of the pit lane', () => {
  const o = {}; for (const { name, P } of built) for (const [x, y] of cover(P, 3)) { T.wall(x, y, o); assert.ok(o.d < -0.3, `${name} at ${x.toFixed(0)}, ${y.toFixed(0)} is ${o.d.toFixed(1)} m inside the barrier`); for (let i = 0; i < L.n; i += 2) assert.ok(Math.hypot(x - L.x[i], y - L.y[i]) > 5, `${name} stands in the pit lane at ${x.toFixed(0)}, ${y.toFixed(0)}`); }
  for (const [x, y] of [...MASTS, ...LAKE, ...WALL.flat()]) { T.wall(x, y, o); assert.ok(o.d < -1, `${x}, ${y} is ${o.d.toFixed(1)}`); }
});
test('nothing stands inside anything else', () => {
  const shrunk = (P) => { const c = [0, 1].map((k) => (P[0][k] + P[2][k]) / 2); return P.map((p) => p.map((v, k) => c[k] + (v - c[k]) * 0.97)); };
  for (const [i, { name, P }] of built.entries()) for (const [x, y] of cover(shrunk(P))) {
    for (const q of built.slice(i + 1)) if (q.name !== name) assert.ok(!inside(q.P, x, y), `${name} and ${q.name} meet at ${x.toFixed(0)}, ${y.toFixed(0)}`);
    for (const h of houses) if (h.kind !== 'roof' && !(name === 'Hospitality' && h.k === 2)) assert.ok(!inside(h.P, x, y), `${name} stands in building ${h.k} at ${x.toFixed(0)}, ${y.toFixed(0)}`);
    assert.ok(!inside(LAKE, x, y), `${name} stands in the lake`);
  }
});
test('no tree grows through a stand, a building or the lake, and none in the pit lane', () => {
  for (const [x, y] of trees) {
    if (Math.abs(x) > 460 || Math.abs(y) > 640) continue; for (const b of built) assert.ok(!inside(b.P, x, y), `a tree at ${x}, ${y} stands in ${b.name}`); for (const b of houses) assert.ok(!inside(b.P, x, y), `a tree at ${x}, ${y} stands in building ${b.k}`);
    assert.ok(!inside(LAKE, x, y), `a tree at ${x}, ${y} stands in the lake`); for (let i = 0; i < L.n; i += 4) assert.ok(Math.hypot(x - L.x[i], y - L.y[i]) > 5, `a tree at ${x}, ${y} stands in the pit lane`);
  }
});
test('the woods of the infield are there', () => assert.ok(trees.filter(([x, y]) => x > 60 && x < 260 && y > -350 && y < 250).length > 500));
test('the stand outside turn 1 runs on until the end of the infield wall hides it, as from the cars', () => {
  const D = built.filter((b) => b.name.startsWith('Setor D')), car = [-187, -498.5], wallEnd = [-108, -544], bearing = (p) => (Math.atan2(p[1] - car[1], p[0] - car[0]) * 180) / Math.PI, far = D.at(-1).P[1]; // the car of picture 07, and the end of that wall on the satellite picture
  assert.ok(Math.abs(bearing(far) - bearing(wallEnd)) < 2.5, `it ends at ${far.map(Math.round)}`); assert.ok(Math.hypot(far[0] - car[0], far[1] - car[1]) > 140);
  for (let k = 1; k < D.length; k++) assert.ok(Math.hypot(D[k].P[0][0] - D[k - 1].P[1][0], D[k].P[0][1] - D[k - 1].P[1][1]) < 1, 'there is a hole in it');
});
