// The Red Bull Ring's stands, landmarks and woods were placed from the satellite picture, so make sure nothing stands on the road or inside anything else and that no two stands look alike.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadPit, loadTrack } from '../scripts/load-track.mjs';
import { BANKS, BULL, OPEN, PONDS, STANDS, TENTS, HALLS, denser, outlines, placed, sawTeeth } from '../src/world/red-bull-ring.js';
import { inside } from '../src/world/stands.js';
import { polyline, seatLine } from '../src/world/seating.js';

const read = (f) => fs.readFileSync(new URL(`../public/tracks/red-bull-ring/${f}`, import.meta.url)), T = loadTrack('red-bull-ring'), L = loadPit('red-bull-ring', T), scenery = JSON.parse(read('scenery.json')), bin = read('woods.bin'), woods = new Int16Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length));
const trees = []; for (let k = 0; k < woods.length; k += 3) trees.push([woods[k], woods[k + 1]]);
/** Where a stand meets the ground: its front row, and the same line again as deep as it goes. */
const foot = ({ k, front, depth }) => { const n = front.length, P = STANDS[k]?.curved ? seatLine(front, depth) : polyline([front[0], front[1], front[n - 2], front[n - 1]]); return [...P.map((p) => [p.x, p.y]), ...[...P].reverse().map((p) => [p.x + p.nx * depth, p.y + p.ny * depth])]; };
const dense = (R) => R.flatMap(([x, y], i) => { const [u, v] = R[(i + 1) % R.length], n = Math.max(1, Math.ceil(Math.hypot(u - x, v - y) / 2)); return Array.from({ length: n }, (_, k) => [x + ((u - x) * k) / n, y + ((v - y) * k) / n]); });
const box = ([x, y, l, w, deg]) => { const [a, b] = placed(x, y, l, w, deg), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return [a, b, [b[0] + u[1] * w, b[1] - u[0] * w], [a[0] + u[1] * w, a[1] - u[0] * w]]; };
const stands = outlines(scenery).map((o) => ({ name: o.name, ring: foot(o) })), things = [...HALLS.map((q, k) => ({ name: `hall ${k}`, ring: box(q) })), ...TENTS.map((q, k) => ({ name: `tent ${k}`, ring: box(q) })), { name: 'the bull', ring: [[-8, -8], [8, -8], [8, 8], [-8, 8]].map(([a, b]) => [BULL.x + a, BULL.y + b]) }];
const wallGap = (x, y) => { const o = {}; T.wall(x, y, o); return -o.d; }; // metres outside the barriers, negative on the track's side

test('every mapped stand is built, and no two stands share a look', () => {
  assert.equal(Object.keys(STANDS).length + Object.keys(OPEN).length + 1, 12);
  const look = [...Object.values(STANDS).map(({ name, front, of, print, flags, ...s }) => JSON.stringify(s)), ...Object.values(OPEN).map(({ style: { name, skirt, flags, ...s } }) => JSON.stringify(s))]; assert.equal(new Set(look).size, look.length);
  for (const { style } of Object.values(OPEN)) assert.ok(Math.abs(style.blocks.reduce((a, b) => a + b[0], 0) - 1) < 1e-9, `${style.name}: its blocks fill its whole length`);
});
test('stands, halls, tents and the bull keep clear of the road, the barriers and the pit lane', () => {
  for (const { name, ring } of [...stands, ...things]) for (const [x, y] of dense(ring)) {
    assert.ok(wallGap(x, y) > 1, `${name} at ${x.toFixed(0)}, ${y.toFixed(0)} is ${wallGap(x, y).toFixed(1)} m outside the barrier`);
    for (let i = 0; i < L.n; i += 4) assert.ok(Math.hypot(x - L.x[i], y - L.y[i]) > 8, `${name} reaches the pit lane`);
  }
});
test('nothing stands inside anything else', () => {
  const all = [...stands, ...things, ...scenery.buildings.filter((b) => Math.hypot(b.p[0], b.p[1]) < 900).map((b, k) => { const ring = []; for (let i = 0; i < b.p.length; i += 2) ring.push([b.p[i], b.p[i + 1]]); return { name: b.name || `building ${k}`, ring, map: true }; })];
  all.forEach((a, i) => all.forEach((b, j) => { if (i === j || (a.map && b.map)) return; for (const [x, y] of dense(a.ring)) { const c = [a.ring.reduce((s, p) => s + p[0], 0) / a.ring.length, a.ring.reduce((s, p) => s + p[1], 0) / a.ring.length], l = Math.hypot(c[0] - x, c[1] - y) || 1; assert.ok(!inside(b.ring, x + ((c[0] - x) / l) * 0.8, y + ((c[1] - y) / l) * 0.8), `${a.name} stands in ${b.name} at ${x.toFixed(0)}, ${y.toFixed(0)}`); } }));
});
test('people on the grass sit behind the barriers and not in a stand', () => {
  for (const P of BANKS) for (const [x, y] of dense(P)) { assert.ok(wallGap(x, y) > 2, `a bank at ${x.toFixed(0)}, ${y.toFixed(0)} reaches the track`); for (const s of stands) assert.ok(!inside(s.ring, x, y), `a bank lies under ${s.name}`); }
});
test('no tree grows through a stand or a building, in the pit lane, or in a pond', () => {
  const solid = [...stands, ...things, ...PONDS.map((ring) => ({ name: 'a pond', ring }))];
  for (const [x, y] of trees) { if (Math.abs(x) > 760 || Math.abs(y) > 540) continue; for (const s of solid) assert.ok(!inside(s.ring, x, y), `a tree at ${x}, ${y} stands in ${s.name}`); for (let i = 0; i < L.n; i += 4) assert.ok(Math.hypot(x - L.x[i], y - L.y[i]) > 5, `a tree at ${x}, ${y} stands in the pit lane`); }
});
test('the spruce woods are there', () => { let near = 0; for (const [x, y] of trees) if (Math.hypot(x, y) < 800) near++; assert.ok(near > 3500, `${near} trees round the circuit`); });
test('the saw teeth lie behind the kerbs of Turns 6 and 8, never on the road, a kerb or in the pit lane', () => {
  const teeth = sawTeeth(T), q = {}; assert.ok(teeth.length > 100, `${teeth.length} teeth`);
  for (const { side, P } of teeth) for (const [s, d] of P) {
    const { x, y } = T.posAt(s, side * d); T.locate(x, y, T.nearest(x, y), q); const kerb = (side > 0 ? T.kerbL : T.kerbR)[q.i], out = side * q.d - (side > 0 ? q.wl : q.wr) - kerb;
    assert.ok(out > 0.05 && out < 2, `a tooth at ${s.toFixed(0)} m reaches ${out.toFixed(2)} m past the kerb`); assert.ok(wallGap(x, y) < -1, `a tooth at ${s.toFixed(0)} m is under the barrier`);
    for (let i = 0; i < L.n; i += 4) assert.ok(Math.hypot(x - L.x[i], y - L.y[i]) > 8, `a tooth at ${s.toFixed(0)} m reaches the pit lane`);
  }
});
test('the trees added on the slopes stay away from the circuit, its buildings and ponds, and within what a fanless Mac can draw', () => {
  const more = denser(T, woods), solid = [...stands, ...things, ...PONDS.map((ring) => ({ name: 'a pond', ring }))]; assert.ok(more.length / 3 > 5000 && (more.length / 3) * 2 < 60000, `${more.length / 3} more trees`);
  for (let k = 0; k < more.length; k += 3) { const [x, y, v] = [more[k], more[k + 1], more[k + 2]], kind = Math.floor(v / 1000); assert.ok(kind >= 1 && kind <= 8 && v % 1000 > 0, `a tree of kind ${kind}, ${v % 1000} tenths of a metre high`); for (let i = 0; i < T.n; i += 4) assert.ok(Math.hypot(x - T.x[i], y - T.y[i]) > 90, `a tree at ${x}, ${y} stands by the track`); for (const s of solid) assert.ok(!inside(s.ring, x, y), `a tree at ${x}, ${y} stands in ${s.name}`); }
});
