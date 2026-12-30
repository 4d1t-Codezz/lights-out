// The harbour, the masts and the depth of the stands at Yas Marina were read off the satellite picture, so make sure nothing stands on the road, in a building, or inside anything else.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadPit, loadTrack } from '../scripts/load-track.mjs';
import { along } from '../src/world/build.js';
import { balance } from '../src/world/lamps.js';
import { seatLine } from '../src/world/seating.js';
import { inside } from '../src/world/stands.js';
import { BASIN, DISHES, DRY, FINGERS, HALLS, STAIRS, STALLS, STANDS, TOWER, TREES, VILLAS, berths, parked, raceLights, reach } from '../src/world/yas-marina.js';

const T = loadTrack('yas-marina'), L = loadPit('yas-marina', T), scenery = JSON.parse(fs.readFileSync(new URL('../public/tracks/yas-marina/scenery.json', import.meta.url)));
const ring = (b) => { const P = []; for (let i = 0; i < b.p.length; i += 2) P.push([b.p[i], b.p[i + 1]]); return P; };
const buildings = scenery.buildings.map((b, k) => ({ k, kind: b.k, P: ring(b) })), solid = buildings.filter((b) => !['roof', 'carport', 'shell'].includes(b.kind) && Math.abs(b.P[0][0]) < 700 && Math.abs(b.P[0][1]) < 1200);
const looks = Object.values(STANDS), wall = (x, y) => { const o = {}; T.wall(x, y, o); return o.d; };
/** Points over the ground a stand covers, between its two rounded ends. */
const ground = scenery.stands.map((st, k) => { const o = looks[k], P = seatLine(st.front, 34), l = P[P.length - 1].s, out = []; for (let s = o.trim[0]; s <= l - o.trim[1]; s += 3) for (let q = 0; q <= reach(o); q += reach(o) / 6) { const p = along(P, s); out.push([p.x + p.nx * q, p.y + p.ny * q]); } for (const s of [o.trim[0] - 3.2, l - o.trim[1] + 3.2]) for (let q = reach(o) - 10; q < reach(o); q += 2) { const p = along(P, Math.max(0, Math.min(l, s))), w = s - Math.max(0, Math.min(l, s)); out.push([p.x + p.nx * q - p.ny * w, p.y + p.ny * q + p.nx * w]); } return out; }); // with the stairs outside both ends
const pit = (x, y) => { let d = 1e9; for (let i = 0; i < L.n; i += 2) d = Math.min(d, Math.hypot(L.x[i] - x, L.y[i] - y)); return d; };
const road = (x, y) => { let d = 1e9; for (let i = 0; i < T.x.length; i++) d = Math.min(d, Math.hypot(T.x[i] - x, T.y[i] - y)); return d; };

test('every mapped stand has its own design and no two are alike', () => {
  assert.equal(looks.length, scenery.stands.length); assert.equal(new Set(looks.map((s) => JSON.stringify([s.rows, s.bays, s.seats, s.peak, s.clad]))).size, looks.length);
});
test('the stands are behind the barriers, off the pit lane and in no building', () => {
  ground.forEach((points, k) => { for (const [x, y] of points) {
    const where = `stand ${k} at ${x.toFixed(0)}, ${y.toFixed(0)}`; assert.ok(wall(x, y) < 0, `${where}: ${wall(x, y).toFixed(1)} m on the track side`); assert.ok(pit(x, y) > 5, `${where}: in the pit lane`);
    for (const b of solid) assert.ok(!inside(b.P, x, y), `${where}: in building ${b.k}`);
  } });
});
test('no stand runs into another, and each looks at the track', () => {
  ground.forEach((a, i) => ground.forEach((b, j) => { if (i < j) for (const [x, y] of a) for (const [u, v] of b) assert.ok(Math.hypot(x - u, y - v) > 3, `stands ${i} and ${j}`); }));
  scenery.stands.forEach((st, k) => { const P = seatLine(st.front, 34), p = along(P, P[P.length - 1].s / 2); assert.ok(road(p.x, p.y) < road(p.x + p.nx * 15, p.y + p.ny * 15), `stand ${k}`); });
});
// The tower's foot is 8.5 m wide each way; its dish is 46 m up, over nothing but its own ground.
test('masts, stair towers and the tower at Turn 1 are off the road and out of the pit lane', () => {
  for (const [x, y, r] of [...DISHES.map(([x, y]) => [x, y, 2.7]), ...STAIRS.map(([x, y, w]) => [x, y, w / 2]), [TOWER.x, TOWER.y, 8.5]]) { assert.ok(wall(x, y) < -r, `${x}, ${y}: ${wall(x, y).toFixed(1)}`); assert.ok(pit(x, y) > r + 5, `${x}, ${y}: pit lane`); }
  for (const [x, y] of DISHES) for (const b of solid) assert.ok(!inside(b.P, x, y), `mast ${x}, ${y} in building ${b.k}`);
});
test('the harbour lies clear of the road and of every building', () => {
  for (let x = -75; x < 490; x += 4) for (let y = -520; y < -30; y += 4) if (inside(BASIN, x, y)) { assert.ok(wall(x, y) < 0, `water on the track at ${x}, ${y}`); for (const b of solid) assert.ok(!inside(b.P, x, y), `building ${b.k} stands in the water at ${x}, ${y}`); }
  for (const [ax, ay, bx, by] of FINGERS) assert.ok(inside(BASIN, (ax + bx) / 2, (ay + by) / 2), `a pier at ${ax}, ${ay} is on land`);
});
test('the pit exit tunnel stays dry', () => {
  const sea = JSON.parse(fs.readFileSync(new URL('../public/tracks/yas-marina/track.json', import.meta.url))).farZ - 1.6; let deep = 0;
  for (let i = 0; i < L.n; i++) if (L.z[i] < sea + 0.3) { deep++; assert.ok(L.x[i] > DRY[0] + 6 && L.x[i] < DRY[2] - 6 && L.y[i] > DRY[1] + 6 && L.y[i] < DRY[3] - 6, `under water at ${L.x[i].toFixed(0)}, ${L.y[i].toFixed(0)}`); } assert.ok(deep > 0);
});
test('boats float in the harbour, none through another', () => {
  const all = berths(), hull = all.map(([x, y, a, l, kind]) => { const w = l * [0.185, 0.27, 0.26][kind], out = []; for (let s = -l / 2; s <= l / 2; s += l / 12) for (const e of [-w / 2, 0, w / 2]) out.push([x + Math.cos(a) * s - Math.sin(a) * e, y + Math.sin(a) * s + Math.cos(a) * e]); return { x, y, a, l, w, out }; }); assert.ok(all.length > 40, `${all.length} boats`);
  hull.forEach((b, i) => { for (const [x, y] of b.out) { assert.ok(inside(BASIN, x, y), `boat ${i} is aground at ${x.toFixed(0)}, ${y.toFixed(0)}`); hull.forEach((c, j) => { if (i === j) return; const u = x - c.x, v = y - c.y, s = u * Math.cos(c.a) + v * Math.sin(c.a), o = -u * Math.sin(c.a) + v * Math.cos(c.a); assert.ok(Math.abs(s) > c.l / 2 || Math.abs(o) > c.w / 2, `boats ${i} and ${j}`); }); } });
});
test('villas and halls are buildings on the map, each in one list only', () => {
  const all = [...VILLAS, ...HALLS]; assert.equal(new Set(all).size, all.length); for (const k of all) { assert.ok(scenery.buildings[k], `building ${k}`); for (const [x, y] of buildings[k].P) assert.ok(wall(x, y) < 0, `building ${k} reaches the track`); }
});
test('cars, small trees and stalls keep clear of the road, the stands, the masts and every building', () => {
  const cars = parked(), stalls = STALLS.flatMap(([x, y, l, w]) => [[0, 0], [l, 0], [l, w], [0, w], [l / 2, w / 2]].map(([a, b]) => [x + a * 0.993 + b * 0.12, y + a * 0.12 - b * 0.993])), all = [...cars, ...TREES, ...stalls]; assert.ok(cars.length > 400, `${cars.length} cars`);
  for (const [x, y] of all) { const where = `${x.toFixed(0)}, ${y.toFixed(0)}`; assert.ok(wall(x, y) < -2, `${where} is on the road`); for (const b of solid) assert.ok(!inside(b.P, x, y), `${where} is in building ${b.k}`); for (const [u, v] of ground.flat()) assert.ok(Math.hypot(u - x, v - y) > 3, `${where} is in a stand`); }
  for (const [x, y] of [...TREES, ...stalls]) { for (const [u, v] of cars) assert.ok(Math.hypot(u - x, v - y) > 1.8, `a car at ${u.toFixed(0)}, ${v.toFixed(0)}`); for (const [u, v] of DISHES) assert.ok(Math.hypot(u - x, v - y) > 1.2, `a mast at ${u}, ${v}`); }
});
// The pictures from the cars show tall masts all round, long rows of low lamps on one side at a time, and a line of lamps under the roofs along the start straight.
test('light masts and low lamps stand behind the barriers, clear of the pit lane, the stands, the harbour and every building', () => {
  const { masts, posts } = raceLights(T, L, scenery), all = [...masts, ...posts]; assert.ok(masts.length > 50 && masts.length < 130, `${masts.length} masts`); assert.ok(posts.length > 200, `${posts.length} low lamps`);
  for (const { x, y } of all) { const where = `${x.toFixed(0)}, ${y.toFixed(0)}`; assert.ok(wall(x, y) < -0.8, `${where}: ${wall(x, y).toFixed(1)}`); assert.ok(pit(x, y) > 5, `${where}: pit lane`); assert.ok(!inside(BASIN, x, y), `${where}: in the water`); for (const b of buildings) if (b.kind !== 'roof' && b.kind !== 'carport') assert.ok(!inside(b.P, x, y), `${where}: in building ${b.k}`); for (const [u, v] of ground.flat()) assert.ok(Math.hypot(u - x, v - y) > 2, `${where}: in a stand`); }
  for (const p of posts) for (const q of posts) if (Math.abs(p.s - q.s) < 12) assert.equal(p.side, q.side, `low lamps on both sides at ${p.s}`);
});
test('the lamps light the road all the way round, evenly enough to race', () => {
  const { lamps } = raceLights(T, L, scenery); assert.ok(lamps.length < 330, `${lamps.length} lamps`); const { light, at } = balance(lamps, T), dark = at.filter((_, k) => light[k] < 0.4); assert.equal(dark.length, 0, `dark at ${dark.slice(0, 8).map((p) => p.map(Math.round).join()).join(' ')}`);
});
