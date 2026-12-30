// The ramps, the lattice pavilions, the garden and the car parks at Lusail were read off the satellite picture, so make sure nothing stands on the road, in the pit lane, in a building or inside anything else.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadPit, loadTrack } from '../scripts/load-track.mjs';
import { along, frame } from '../src/world/build.js';
import { seatLine } from '../src/world/seating.js';
import { inside } from '../src/world/stands.js';
import { FLAGS, GARDEN, GONE, LATTICE, LODGE, LOTS, MAIN, RAMP, RAMPS, RING, TEMPORARY, floodLamps, floodMasts, parked } from '../src/world/lusail.js';
import { balance } from '../src/world/lamps.js';

const T = loadTrack('lusail'), L = loadPit('lusail', T), scenery = JSON.parse(fs.readFileSync(new URL('../public/tracks/lusail/scenery.json', import.meta.url)));
const buildings = scenery.buildings.map((b, k) => { const P = []; for (let i = 0; i < b.p.length; i += 2) P.push([b.p[i], b.p[i + 1]]); return { k, kind: b.k, P }; }), solid = buildings.filter((b) => !['roof', 'carport'].includes(b.kind) && !GONE.includes(b.k) && Math.abs(b.P[0][0]) < 1100 && Math.abs(b.P[0][1]) < 1300);
const wall = (x, y) => { const o = {}; T.wall(x, y, o); return o.d; }, pit = (x, y) => { let d = 1e9; for (let i = 0; i < L.n; i += 2) d = Math.min(d, Math.hypot(L.x[i] - x, L.y[i] - y)); return d; };
const free = (x, y, what, but = []) => { assert.ok(wall(x, y) < 0, `${what} at ${x.toFixed(0)}, ${y.toFixed(0)}: ${wall(x, y).toFixed(1)} m on the track side`); assert.ok(pit(x, y) > 5, `${what} at ${x.toFixed(0)}, ${y.toFixed(0)}: in the pit lane`); for (const b of solid) if (!but.includes(b.k)) assert.ok(!inside(b.P, x, y), `${what} at ${x.toFixed(0)}, ${y.toFixed(0)}: in building ${b.k}`); };
const circle = (x, y, d) => Array.from({ length: 16 }, (_, k) => [x + Math.cos(k * 0.3927) * d, y + Math.sin(k * 0.3927) * d]);
/** Points over the ground every stand covers. */
const ground = scenery.stands.map((st, k) => { const out = []; if (k === MAIN.stand) { const f = st.front, F = frame([f[0], f[1]], [f[f.length - 2], f[f.length - 1]], 0); for (let s = 0; s <= F.l; s += 4) for (let q = 0; q <= MAIN.reach + 1; q += 3) out.push(F.ground(s, q)); return out; } const o = TEMPORARY[k], deep = Math.max(...o.blocks.map(([, rows, back]) => back + rows * 0.82)), P = seatLine(st.front, st.depth + 5), l = P[P.length - 1].s; for (let s = 0; s <= l; s += 3) for (let q = 0; q <= Math.min(deep, st.depth); q += 3) { const p = along(P, s); out.push([p.x + p.nx * q, p.y + p.ny * q]); } return out; });
const lodge = (() => { const F = frame(LODGE.a, LODGE.b, 0), out = []; for (let s = 0; s <= F.l; s += 4) for (let q = -1.6; q <= LODGE.depth; q += 3.6) out.push(F.ground(s, q)); return out; })();

test('every mapped stand has a design of its own', () => {
  assert.equal(Object.keys(TEMPORARY).length + 1, scenery.stands.length); assert.equal(new Set(Object.values(TEMPORARY).map((o) => JSON.stringify([o.base, o.rise, o.seat, o.tint, o.blocks]))).size, 5);
});
test('stands are behind the barriers, off the pit lane, in no building and not in each other', () => {
  ground.forEach((points, k) => { for (const [x, y] of points) free(x, y, `stand ${k}`); }); ground.forEach((a, i) => ground.forEach((b, j) => { if (i < j) for (const [x, y] of a) for (const [u, v] of b) assert.ok(Math.hypot(x - u, y - v) > 1.5, `stands ${i} and ${j}`); }));
});
test('ramps, pavilions, the oval canopy, the lodge and the flags stand clear', () => {
  for (const [x, y] of RAMPS) for (const p of circle(x, y, RAMP)) { free(...p, 'ramp'); assert.ok(ground[0].every(([u, v]) => Math.hypot(u - p[0], v - p[1]) > 0.8), `ramp at ${x}: in the main stand`); }
  for (const [x, y, d] of LATTICE) for (const p of circle(x, y, d)) free(...p, 'lattice', [47, 55]); for (const p of circle(RING.x, RING.y, RING.b)) free(...p, 'canopy', [47]); for (const p of lodge) free(...p, 'lodge'); for (const p of FLAGS) free(...p, 'flag');
});
test('plants and parked cars stand in no building, stand or ramp, and off the road', () => {
  const taken = [...ground.flat(), ...lodge]; for (const p of GARDEN) { free(...p, 'plant'); assert.ok(RAMPS.every(([x, y]) => Math.hypot(x - p[0], y - p[1]) > RAMP), 'plant in a ramp'); assert.ok(taken.every(([x, y]) => Math.hypot(x - p[0], y - p[1]) > 1.5), `plant ${p} in a stand`); }
  const cars = parked(); assert.ok(cars.length > 1500 && cars.length < 4500, `${cars.length} cars`); for (const [x, y] of cars) { free(x, y, 'car'); assert.ok(LOTS.some((q) => inside(q.P, x, y))); }
});
test('the young palms are off the road', () => { const t = scenery.trees; for (let i = 0; i < t.length; i += 2) if (Math.abs(t[i]) < 1000 && Math.abs(t[i + 1]) < 1000) assert.ok(wall(t[i], t[i + 1]) < 0, `palm at ${t[i]}, ${t[i + 1]}`); });
test('the floodlight masts stand where a car cannot reach them, and leave no dark stretch of road', () => {
  const masts = floodMasts(T), list = floodLamps(masts); for (const m of masts) { free(m.x, m.y, `mast of ${m.h} m`); assert.ok(m.h >= 6 && m.h <= 36, `a mast of ${m.h} m`); assert.ok(ground.flat().every(([u, v]) => Math.hypot(u - m.x, v - m.y) > 0.5), `mast at ${m.x.toFixed(0)}, ${m.y.toFixed(0)}: in a stand`); }
  assert.ok(list.length < 400, `${list.length} lamps`); const { light } = balance(list, T); assert.ok(Math.min(...light) > 0.5, `darkest spot ${Math.min(...light).toFixed(2)}`); assert.ok(light.filter((v) => v < 0.72).length < light.length * 0.02, 'long dark stretches');
});
