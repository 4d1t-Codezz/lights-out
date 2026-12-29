// The race stands, footbridges and motorway ramps of Miami were placed by hand on the satellite picture, so make sure nothing stands on the road, in the pit lane, in a building, or inside anything else.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadPit, loadTrack } from '../scripts/load-track.mjs';
import { along } from '../src/world/build.js';
import { seatLine } from '../src/world/seating.js';
import { inside } from '../src/world/stands.js';
import { RACE, RAMPS, TENNIS, frontOf, pierSpots, rampPoints } from '../src/world/miami.js';

const T = loadTrack('miami'), L = loadPit('miami', T), scenery = JSON.parse(fs.readFileSync(new URL('../public/tracks/miami/scenery.json', import.meta.url)));
const ring = (b) => { const P = []; for (let i = 0; i < b.p.length; i += 2) P.push([b.p[i], b.p[i + 1]]); return P; };
const solid = scenery.buildings.map((b, k) => ({ k, kind: b.k, P: ring(b) })).filter((b) => !['roof', 'carport'].includes(b.kind) && Math.abs(b.P[0][0]) < 1000 && Math.abs(b.P[0][1]) < 700);
const wall = (x, y) => { const o = {}; T.wall(x, y, o); return o.d; };
const pit = (x, y) => { let d = 1e9; for (let i = 0; i < L.n; i += 2) d = Math.min(d, Math.hypot(L.x[i] - x, L.y[i] - y)); return d; };
const road = (x, y) => { let d = 1e9; for (let i = 0; i < T.x.length; i++) d = Math.min(d, Math.hypot(T.x[i] - x, T.y[i] - y)); return d; };
/** Points over the ground a stand covers. */
const covers = (front, depth) => { const P = seatLine(front, depth + 5), l = P.at(-1).s, out = []; for (let s = 0; s <= l; s += 3) for (let q = 0; q <= depth; q += depth / 5) { const p = along(P, s); out.push([p.x + p.nx * q, p.y + p.ny * q]); } return out; };
const race = RACE.map((st) => covers(frontOf(st, T), st.depth)), tennis = scenery.stands.map((st) => covers(st.front, st.depth));

test('every stand has its own design and no two are alike', () => {
  assert.equal(TENNIS.length, scenery.stands.length); const all = [...RACE.map((s) => s.style), ...TENNIS]; assert.equal(new Set(all.map((s) => JSON.stringify([s.blocks, s.base, s.rise, s.tint, s.roof, s.seat]))).size, all.length);
});
test('the race stands are behind the barriers, off the pit lane, in no building, and look at the track', () => {
  race.forEach((points, k) => { for (const [x, y] of points) {
    const where = `${RACE[k].name} at ${x.toFixed(0)}, ${y.toFixed(0)}`; assert.ok(wall(x, y) < -1, `${where}: ${wall(x, y).toFixed(1)} m on the track side`); assert.ok(pit(x, y) > 5, `${where}: in the pit lane`); for (const b of solid) assert.ok(!inside(b.P, x, y), `${where}: in building ${b.k}`);
  } });
  RACE.forEach((st) => { const P = seatLine(frontOf(st, T), st.depth + 5), p = along(P, P.at(-1).s / 2); assert.ok(road(p.x, p.y) < road(p.x + p.nx * 12, p.y + p.ny * 12), st.name); });
});
test('no stand runs into another', () => {
  const all = [...race, ...tennis]; race.forEach((a, i) => all.forEach((b, j) => { if (i < j) for (const [x, y] of a) for (const [u, v] of b) assert.ok(Math.hypot(x - u, y - v) > 2.5, `stands ${RACE[i].name} and ${RACE[j]?.name ?? `tennis ${j - race.length}`}`); }));
});
test('the ramps clear every road by at least 5 m, stand on piers beside it, and pass over each other', () => {
  for (const R of RAMPS) for (const p of rampPoints(R, 3)) for (const e of [-R.half, 0, R.half]) { const x = p.x + p.nx * e, y = p.y + p.ny * e; if (wall(x, y) > -0.3) { const i = T.nearest(x, y); assert.ok(p.h - 1.5 - T.z[i] > 5, `${(p.h - 1.5 - T.z[i]).toFixed(1)} m over the road at ${x.toFixed(0)}, ${y.toFixed(0)}`); } }
  for (const R of RAMPS) for (const p of pierSpots(T, R, RAMPS)) assert.ok(wall(p.x, p.y) < -0.8, `pier at ${p.x}, ${p.y}`);
  for (const p of rampPoints(RAMPS[0], 3)) for (const R of RAMPS.slice(1)) for (const q of rampPoints(R, 3)) if (Math.hypot(p.x - q.x, p.y - q.y) < 9) assert.ok(p.h - q.h > 5, `ramps ${(p.h - q.h).toFixed(1)} m apart at ${p.x.toFixed(0)}, ${p.y.toFixed(0)}`);
});
