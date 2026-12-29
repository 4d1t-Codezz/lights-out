// Much of Madrid is placed by hand from a satellite picture older than the race, so make sure nothing stands on the road, in the pit lane or inside something else.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadPit, loadTrack } from '../scripts/load-track.mjs';
import { CRANES, FLAG, HALLS, LOT, OUTDOORS, PIT_FLOORS, PIT_PARTS, PIT_TOP, SHELLS, SITE, SOUTH, STANDS, TENTS, YARD, corners, extraTrees, pairs, sortTrees, standAt } from '../src/world/madrid.js';
import { frame } from '../src/world/build.js';
import { inside } from '../src/world/stands.js';
import { pitBuilding } from '../src/world/util.js';

const T = loadTrack('madrid'), L = loadPit('madrid', T), scenery = JSON.parse(fs.readFileSync(new URL('../public/tracks/madrid/scenery.json', import.meta.url))), B = scenery.buildings;
const F = frame(SOUTH.a, SOUTH.b, 0), south = [[0, 0], [F.l, 0], [F.l, SOUTH.deep], [0, SOUTH.deep]].map((q) => F.ground(...q)), P = frame(LOT.a, LOT.b, 0), lot = [[0, LOT.from], [P.l, LOT.from], [P.l, LOT.to], [0, LOT.to]].map((q) => P.ground(...q));
const added = [{ name: 'south centre', P: south }, { name: 'car park', P: lot }, ...TENTS.map((t, k) => ({ name: `tent ${k}`, P: corners(t) })), ...SITE.map(([x, y, w, d], k) => ({ name: `building site ${k}`, P: [[x, y], [x + w, y], [x + w, y + d], [x, y + d]] })), ...CRANES.map(([x, y], k) => ({ name: `crane ${k}`, P: corners([x, y, 6, 6, 0]) })), { name: 'flag', P: corners([...FLAG, 1, 1, 0]) }, { name: 'yard', P: [[YARD.x, YARD.y - 7], [YARD.x + YARD.rows * 9, YARD.y - 7], [YARD.x + YARD.rows * 9, YARD.y + YARD.n * 14.5], [YARD.x, YARD.y + YARD.n * 14.5]] }];
/** Points along the edges of an outline and across its inside. */
const points = (R) => { const out = []; R.forEach(([x, y], i) => { const [u, v] = R[(i + 1) % R.length], n = Math.ceil(Math.hypot(u - x, v - y) / 3); for (let k = 0; k < n; k++) out.push([x + ((u - x) * k) / n, y + ((v - y) * k) / n]); }); const xs = R.map((p) => p[0]), ys = R.map((p) => p[1]); for (let x = Math.min(...xs); x < Math.max(...xs); x += 5) for (let y = Math.min(...ys); y < Math.max(...ys); y += 5) if (inside(R, x, y)) out.push([x, y]); return out; };
/** The ground each mapped stand covers, piece by piece. */
const stands = scenery.stands.map(standAt).map((st, k) => { const f = pairs(st.front), out = []; for (let i = 0; i + 1 < f.length; i++) { const l = Math.hypot(f[i + 1][0] - f[i][0], f[i + 1][1] - f[i][1]); if (l < 0.3) continue; const G = frame(f[i], f[i + 1], 0); for (const s of [0, l / 2, l]) for (const o of [0, 0.33, 0.66, 1]) out.push(G.ground(s, o * st.depth)); } return { name: STANDS[k].name, out }; });
/** Outside the barriers, and off the pit lane by at least `lane` metres from its middle (it is 5.4 m wide). */
const clear = (name, pts, lane = 5) => { const o = {}; for (const [x, y] of pts) { T.wall(x, y, o); assert.ok(o.d < 0, `${name}: ${o.d.toFixed(1)} m on the track side at ${x.toFixed(0)}, ${y.toFixed(0)}`); for (let i = 0; i < L.n; i += 3) assert.ok(Math.hypot(L.x[i] - x, L.y[i] - y) > lane, `${name} stands in the pit lane at ${x.toFixed(0)}, ${y.toFixed(0)}`); } };

test('every mapped stand has one design, filled from end to end, and no two are alike', () => {
  assert.equal(Object.keys(STANDS).length, scenery.stands.length); const look = Object.values(STANDS).map(({ name, ...s }) => JSON.stringify(s)); assert.equal(new Set(look).size, look.length);
  for (const s of Object.values(STANDS)) assert.ok(Math.abs(s.blocks.reduce((a, b) => a + b[0], 0) - 1) < 1e-9, s.name);
});
test('stands, halls and everything added are clear of the road, the barriers and the pit lane', () => {
  for (const s of stands) clear(s.name, s.out); for (const a of added) clear(a.name, points(a.P)); for (const k of [...Object.keys(HALLS), ...Object.keys(SHELLS)]) clear(B[k].name || `building ${k}`, points(pairs(B[k].p)), 3.2); // the real corner of hall 12 is this close to the pit entry
  for (const [k, s] of Object.entries(SHELLS)) clear(`roof of ${k}`, points(s.roof));
});
test('nothing added stands in a mapped building, in a stand, or in something else that was added', () => {
  const rings = B.filter((b, k) => b.k !== 'roof' && b.k !== 'carport' && k !== OUTDOORS).map((b, k) => ({ name: b.name || `building ${k}`, P: pairs(b.p) })).filter(({ P: [[x, y]] }) => Math.hypot(x, y) < 1500);
  added.forEach((a, i) => { const pts = points(a.P); for (const b of rings) assert.ok(!pts.some((p) => inside(b.P, ...p)), `${a.name} stands in ${b.name}`); for (const s of stands) assert.ok(!s.out.some((p) => inside(a.P, ...p)), `${a.name} stands in ${s.name}`); added.forEach((b, j) => { if (i !== j && !a.name.startsWith('crane') && !b.name.startsWith('crane')) assert.ok(!pts.some((p) => inside(b.P, ...p)), `${a.name} stands in ${b.name}`); }); });
  for (const s of stands) for (const b of rings) assert.ok(!s.out.some((p) => inside(b.P, ...p)), `${s.name} stands in ${b.name}`);
});
test('no tree grows in a hall, a stand, a tent or the car park, and none is lost elsewhere', () => {
  const { broad, pines } = sortTrees([...scenery.trees, ...extraTrees()], scenery), all = pairs([...broad, ...pines]), halls = [...Object.keys(HALLS), ...Object.keys(SHELLS)].map((k) => ({ name: B[k].name, P: pairs(B[k].p) }));
  for (const t of all) for (const a of [...added, ...halls]) if (a.name !== 'yard' && !a.name.startsWith('crane') && a.name !== 'flag') assert.ok(!inside(a.P, ...t), `a tree at ${t} stands in ${a.name}`);
  const o = {}, roads = pairs(extraTrees()); for (const [x, y] of roads) { T.wall(x, y, o); assert.ok(o.d < -3, `a street tree at ${x.toFixed(0)}, ${y.toFixed(0)} stands on the track`); }
  for (const s of stands) for (const p of s.out) assert.ok(!all.some(([x, y]) => Math.hypot(x - p[0], y - p[1]) < 1.5), `a tree stands in ${s.name}`); assert.ok(all.length > 0.93 * (scenery.trees.length / 2), `${all.length} of ${scenery.trees.length / 2} trees left`); assert.ok(pines.length > 200);
});
test('the pit building keeps to what is published: three floors, at most 18.5 m, two halves with the entrance between them', () => {
  const b = pitBuilding({ track: T, lane: L, scenery }), [east, west] = [PIT_PARTS.slice(0, 3), PIT_PARTS.slice(3)]; assert.equal(1 + PIT_FLOORS.length, 3); assert.ok(PIT_TOP <= 18.5); assert.ok(PIT_FLOORS[1] < PIT_TOP - 3);
  for (const half of [east, west]) { half.slice(1).forEach((p, i) => assert.equal(p[1], half[i][2], 'no hole between two parts')); assert.deepEqual(half.map((p) => p[0]).sort(), ['frame', 'light', 'stairs']); }
  const G = frame(b.a, b.b, 0), gates = L.boxes.map((s) => { const p = L.posAt(s, L.garages - L.fastLane); return (p.x - b.a[0]) * G.ux + (p.y - b.a[1]) * G.uy; }); assert.ok(Math.min(...gates) - b.gap / 2 >= -0.5 && Math.max(...gates) + b.gap / 2 <= east[2][2] + 0.5, 'every team garage lies under the east half'); assert.ok(west[2][2] <= b.l + 0.01);
  const door = [SOUTH.a, SOUTH.b].map(([x, y]) => (x - b.a[0]) * G.ux + (y - b.a[1]) * G.uy); assert.ok(east[2][2] < Math.min(...door) && west[0][1] > Math.max(...door), 'the entrance stays free');
});
