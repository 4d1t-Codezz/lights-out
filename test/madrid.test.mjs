// Much of Madrid is placed by hand from a satellite picture older than the race, so make sure nothing stands on the road, in the pit lane or inside something else.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { loadPit, loadTrack } from '../scripts/load-track.mjs';
import { CRANES, FLAG, HALLS, LOT, OUTDOORS, OVER, PIT_FLOORS, PIT_PARTS, PIT_TOP, SHELLS, SITE, SOUTH, STANDS, TALL, TENTS, YARD, corners, extraTrees, pairs, projectors, sortTrees, standAt, tunnelLamps } from '../src/world/madrid.js';
import { lampCells, rows, shine, takes } from '../src/world/lamps.js';
import LOOK from '../src/world/look/madrid.js';
import { pieces } from '../src/world/paint.js';
import { frame } from '../src/world/build.js';
import { inside } from '../src/world/stands.js';
import { pitBuilding } from '../src/world/util.js';
import { LANES, lanes, surface, survey, traffic } from '../src/world/madrid-motorway.js';
import { nearLand } from '../src/world/land.js';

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
test('the motorway clears the race track, climbs gently, and nobody on it stands in a tree, a building or another car', () => {
  const read = (f) => { const b = fs.readFileSync(new URL(`../public/tracks/madrid/${f}`, import.meta.url)), q = b[0] === 0x1f && b[1] === 0x8b ? zlib.gunzipSync(b) : b; return new Int16Array(q.buffer.slice(q.byteOffset, q.byteOffset + q.byteLength)); };
  const json = JSON.parse(fs.readFileSync(new URL('../public/tracks/madrid/track.json', import.meta.url))), groundZ = nearLand(json, read('terrain.bin'), null), S = survey(T, groundZ), o = {}; let over = 0;
  for (const row of surface(S, groundZ)) for (const [x, y, z, ground] of row) { assert.ok(z > ground - 0.01); T.wall(x, y, o); if (o.d < -1.2 || z - ground < 0.05) continue; const q = T.locate(x, y, T.nearest(x, y), {}); over++; assert.ok(T.inTunnel(q.s), `the lifted road lies over the open track at ${x.toFixed(0)}, ${y.toFixed(0)}`); assert.ok(z - T.z[q.i] > 6.55, 'the road is above the roof of the tunnel'); } assert.ok(over > 40);
  const all = lanes(S), { broad, pines } = sortTrees([...scenery.trees, ...extraTrees()], scenery), trees = pairs([...broad, ...pines]).filter(([x, y]) => Math.abs(y) < 600), rings = B.map((b) => pairs(b.p)).filter(([[x, y]]) => Math.hypot(x, y) < 1500); assert.equal(all.length, 2 * LANES.length);
  all.forEach((lane, k) => { lane.P.forEach(([x, y, z], i) => { if (i) assert.ok(Math.abs(z - lane.P[i - 1][2]) / 4 < 0.075, `too steep at ${x.toFixed(0)}`); assert.ok(!trees.some(([u, v]) => Math.hypot(u - x, v - y) < 2.5), `a tree on the motorway at ${x.toFixed(0)}, ${y.toFixed(0)}`); if (i % 3 === 0) assert.ok(!rings.some((R) => inside(R, x, y)), `a building on the motorway at ${x.toFixed(0)}, ${y.toFixed(0)}`); });
    const cars = traffic(lane, 300 + k), end = (lane.P.length - 1) * 4; assert.ok(cars.length > 12); cars.forEach((c, i) => assert.ok((cars[i + 1]?.s ?? end + cars[0].s) - c.s >= 26)); });
});
test('both tunnels are lit from the right wall: projectors all the way through, out of reach of the cars, pointing across the road', () => {
  const list = projectors(T), o = {}; for (const [from, to] of T.tunnels) { const S = list.map((l) => l.s).filter((s) => s > from && s < to); assert.ok(S[0] - from < 3 && to - S.at(-1) < 4, 'light from end to end'); S.slice(1).forEach((s, k) => assert.ok(s - S[k] < 3, `a dark gap at ${s.toFixed(0)}`)); }
  for (const l of list) { const p = T.posAt(l.s), left = [-Math.sin(p.hd), Math.cos(p.hd)], d = (l.x - p.x) * left[0] + (l.y - p.y) * left[1]; T.wall(l.x, l.y, o); assert.ok(d < 0, `the projector at ${l.s.toFixed(0)} hangs on the left`); assert.ok(o.d < 0.7 && l.z - p.z > 4, `the projector at ${l.s.toFixed(0)} hangs over the road`); assert.ok(l.aim[0] * left[0] + l.aim[1] * left[1] > 0.5 && l.aim[2] < 0, `the projector at ${l.s.toFixed(0)} points away from the road`); }
});
test('after dark the road in both tunnels is lit nearly as brightly as outside, where it is lit at 1', () => {
  const list = tunnelLamps(T), c = lampCells(list, (x, y) => T.heightAt(T.nearest(x, y), 0), () => true), night = (s, d) => { // as the shader sums it: the four lamps of the cell. Those that burn by day as well are left out: after dark they give a fifth of their light
    const p = T.posAt(s, d), k = Math.floor((p.y - c.y0) / 8) * c.w + Math.floor((p.x - c.x0) / 8); let sum = 0; for (let q = 0; q < 4; q++) { const l = list[c.at[k * 4 + q]]; if (l && !l.always) sum += (shine(l, p.x, p.y, p.z) * (l.z - p.z)) / Math.hypot(l.x - p.x, l.y - p.y, l.z - p.z); } return sum * c.gain[k]; };
  for (const [from, to] of T.tunnels) for (const d of [-4, 0, 4]) { const E = []; for (let s = from + 4; s < to - 4; s += 2) E.push(night(s, d)); E.sort((a, b) => a - b); assert.ok(E[E.length >> 1] > 0.6, `tunnel at ${from}, ${d} m from the middle: ${E[E.length >> 1].toFixed(2)}`); assert.ok(E[0] > 0.2, `a dark spot ${d} m from the middle of the tunnel at ${from}: ${E[0].toFixed(2)}`); assert.ok(E.at(-1) < 2.5, `a glaring spot: ${E.at(-1).toFixed(2)}`); }
});
test('driving through, the light on the road never jumps: no edge where one set of lamps hands over to the next', () => {
  const small = tunnelLamps(T), list = [...small, ...rows(small, T)], onRoad = (c, s, d) => { // as the shader sums it: up to eight lamps of the cell
    const p = T.posAt(s, d), k = Math.floor((p.y - c.y0) / 8) * c.w + Math.floor((p.x - c.x0) / 8); let sum = 0; for (let q = 0; q < 8; q++) { const l = list[q < 4 ? c.at[k * 4 + q] : c.more[k * 4 + q - 4]]; if (l) sum += shine(l, p.x, p.y, p.z) * takes(l, (l.z - p.z) / Math.hypot(l.x - p.x, l.y - p.y, l.z - p.z)); } return sum * c.gain[k]; };
  for (const night of [false, true]) { const c = lampCells(list, () => 0, () => true, night); for (const [from, to] of T.tunnels) for (const d of [-4, 0, 4]) { let was = null; for (let s = from + 2; s < to - 2; s += 0.1) { const e = onRoad(c, s, d); if (night) assert.ok(e > 0.05, `dark at ${s.toFixed(1)}`); if (was != null) assert.ok(Math.abs(e - was) < 0.05 * was, `${night ? 'night' : 'day'}: from ${was.toFixed(2)} to ${e.toFixed(2)} within 10 cm at ${s.toFixed(1)}, ${d} m from the middle`); was = e; } } }
});
test('the lamps for the dark hang where a projector or an amber lamp is seen, and stay off by day', () => {
  const list = tunnelLamps(T), hung = projectors(T), o = {}; for (const l of list) { T.wall(l.x, l.y, o); const p = T.posAt(T.locate(l.x, l.y, T.nearest(l.x, l.y)).s); assert.ok(hung.some((h) => Math.hypot(h.x - l.x, h.y - l.y) < 0.5) || (o.d < 0.7 && Math.abs(l.z - p.z - 4.3) < 0.2), `nothing hangs at ${l.x.toFixed(0)}, ${l.y.toFixed(0)}`); }
  assert.equal(list.filter((l) => l.always).length, Math.ceil(hung.length / 2)); assert.ok(list.some((l) => !l.always));
});
test('every footbridge and every sheet on the fence carries one of the sponsors of the walls', () => {
  const names = new Set(LOOK.boards.map((b) => b[2])); assert.deepEqual(Object.keys(OVER).map(Number).sort((a, b) => a - b), scenery.bridges.map((b) => b.s).sort((a, b) => a - b)); for (const n of [...Object.values(OVER), ...TALL.map((t) => t[3])]) assert.ok(names.has(n), n);
});
test('the paved verges never lie under a painted field, where the two would flicker', () => {
  const all = pieces(T, LOOK.fields), paved = all.filter((q) => q.c === LOOK.fields[0][5]), paint = all.filter((q) => q.c !== LOOK.fields[0][5]), mid = ({ P: Q }) => [0, 1].map((k) => Q.reduce((s, p) => s + p[k], 0) / Q.length); assert.ok(paved.length && paint.length);
  for (const a of paved) for (const b of paint) assert.ok(!inside(b.P, ...mid(a)) && !inside(a.P, ...mid(b)) && !a.P.some((p) => inside(b.P, ...p)) && !b.P.some((p) => inside(a.P, ...p)), `paving under paint near ${mid(a).map(Math.round)}`);
});
