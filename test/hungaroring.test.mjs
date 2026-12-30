// The Hungaroring's buildings and stands were placed from the satellite picture, and some were added that no map shows, so make sure nothing stands on the road, in the pit lane or inside anything else.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadPit, loadTrack } from '../scripts/load-track.mjs';
import { EXTRA, HOARDINGS, MASTS, OPEN, RAMPS, STEEL, footprints, hoardingLine } from '../src/world/hungaroring.js';
import { inside } from '../src/world/stands.js';

const read = (f) => fs.readFileSync(new URL(`../public/tracks/hungaroring/${f}`, import.meta.url)), T = loadTrack('hungaroring'), L = loadPit('hungaroring', T), scenery = JSON.parse(read('scenery.json')), bin = read('woods.bin'), woods = new Int16Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length));
const REPLACED = new Set([0, 11, 47]); // the old pit building, and outlines the map has where the office stands today
const built = footprints(scenery), ring = (b) => { const P = []; for (let i = 0; i < b.p.length; i += 2) P.push([b.p[i], b.p[i + 1]]); return P; }, houses = scenery.buildings.map((b, k) => ({ k, kind: b.k, P: ring(b) })).filter(({ k, P }) => !REPLACED.has(k) && Math.abs(P[0][0]) < 700 && Math.abs(P[0][1]) < 950);
const cover = (P, step = 2) => { const [a, b, , d] = P, out = [], u = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step), v = Math.ceil(Math.hypot(d[0] - a[0], d[1] - a[1]) / step); for (let i = 0; i <= u; i++) for (let j = 0; j <= v; j++) out.push([a[0] + ((b[0] - a[0]) * i) / u + ((d[0] - a[0]) * j) / v, a[1] + ((b[1] - a[1]) * i) / u + ((d[1] - a[1]) * j) / v]); return out; }; // points all over a rectangle
const trees = []; for (let k = 0; k < woods.length; k += 3) trees.push([woods[k], woods[k + 1]]);

test('every mapped stand has one design, and no two stands are alike', () => {
  scenery.stands.forEach((_, k) => assert.equal((k === 0) + !!OPEN[k] + !!STEEL[k], 1, `stand ${k}`));
  const all = [...Object.values(OPEN), ...Object.values(STEEL), ...EXTRA.map((e) => e.style)]; assert.equal(new Set(all.map(({ name, ...s }) => JSON.stringify(s))).size, all.length); assert.equal(new Set(all.map((s) => s.name)).size, all.length);
});
test('everything stands behind the barriers and clear of the pit lane', () => {
  const o = {}; for (const { name, P } of built) for (const [x, y] of cover(P, 3)) { T.wall(x, y, o); /* the garages stand inside the pit lane's own walls, so the pits are measured from the road below */ if (name !== 'Pits') assert.ok(o.d < -0.3, `${name} at ${x.toFixed(0)}, ${y.toFixed(0)} is ${o.d.toFixed(1)} m inside the barrier`); for (let i = 0; i < L.n; i += 2) assert.ok(Math.hypot(x - L.x[i], y - L.y[i]) > 5, `${name} stands in the pit lane at ${x.toFixed(0)}, ${y.toFixed(0)}`); }
  for (const [x, y] of cover(built.find((b) => b.name === 'Pits').P, 3)) { const l = T.locate(x, y, T.nearest(x, y)); assert.ok(Math.abs(l.d) > 20, `the pits are ${l.d.toFixed(1)} m from the road at ${x.toFixed(0)}, ${y.toFixed(0)}`); }
  for (const [x, y] of MASTS) { T.wall(x, y, o); assert.ok(o.d < -5); }
});
test('nothing stands inside anything else', () => {
  const shrunk = (P) => { const c = [0, 1].map((k) => (P[0][k] + P[2][k]) / 2); return P.map((p) => p.map((v, k) => c[k] + (v - c[k]) * 0.97)); };
  for (const [i, { name, P }] of built.entries()) for (const [x, y] of cover(shrunk(P))) {
    for (const q of built.slice(i + 1)) if (q.name !== name) assert.ok(!inside(q.P, x, y), `${name} and ${q.name} meet at ${x.toFixed(0)}, ${y.toFixed(0)}`);
    for (const h of houses) assert.ok(!inside(h.P, x, y), `${name} stands in building ${h.k} at ${x.toFixed(0)}, ${y.toFixed(0)}`);
  }
});
test('no tree grows through a stand or a building, and none in the pit lane', () => {
  for (const [x, y] of trees) {
    if (Math.abs(x) > 700 || Math.abs(y) > 950) continue; for (const b of built) assert.ok(!inside(b.P, x, y), `a tree at ${x}, ${y} stands in ${b.name}`); for (const b of houses) assert.ok(!inside(b.P, x, y), `a tree at ${x}, ${y} stands in building ${b.k}`);
    for (let i = 0; i < L.n; i += 4) assert.ok(Math.hypot(x - L.x[i], y - L.y[i]) > 5, `a tree at ${x}, ${y} stands in the pit lane`);
  }
});
test('the wood in the middle of the bowl is there', () => assert.ok(trees.filter(([x, y]) => x > 0 && x < 380 && y > -200 && y < 230).length > 500));
test('the large boards stand behind the barriers, and the orange ramps lie behind the kerbs', () => {
  const o = {}; for (const H of HOARDINGS) for (const [x, y] of hoardingLine(T, H)) { T.wall(x, y, o); assert.ok(o.d < -1, `${H[7]} at ${x.toFixed(0)}, ${y.toFixed(0)} is ${o.d.toFixed(1)} m inside the barrier`); }
  for (const [from, to, side, near] of RAMPS) for (let s = from; s <= to; s++) { const kerb = (side > 0 ? T.kerbL : T.kerbR)[Math.round(s / T.step)]; assert.ok(kerb > 0.5 && near > kerb, `the ramp at ${s} m starts ${near} m from the line, the kerb there is ${kerb.toFixed(1)} m wide`); }
});
