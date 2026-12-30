// The race stands, footbridges and motorway ramps of Miami were placed by hand on the satellite picture, so make sure nothing stands on the road, in the pit lane, in a building, or inside anything else.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadPit, loadTrack } from '../scripts/load-track.mjs';
import { along, frame } from '../src/world/build.js';
import { seatLine } from '../src/world/seating.js';
import { inside } from '../src/world/stands.js';
import { BOXES, CABINS, CLUB, MURALS, POOLS, RACE, RAMPS, SAND, SCRIPTS, TENNIS, TENTS, TERRACES, WATER, YACHTS, beam, clear, duplexRing, footprints, frontOf, muralLines, parked, pierSpots, planted, postSpots, rampPoints, scriptLines, spans, tentRing, terraceRing } from '../src/world/miami.js';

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

const rings = footprints(T, scenery), { palms, broad } = planted(T, scenery, rings), pairs = (l) => Array.from({ length: l.length / 2 }, (_, k) => [l[2 * k], l[2 * k + 1]]);
test('trees and parked cars stand off the road, off the pit lane and in nothing that is built', () => {
  const cars = parked(T, rings, [...palms, ...broad]); assert.ok(cars.length > 1500 && palms.length > 800 && broad.length > 4000, `${cars.length} cars, ${palms.length / 2} palms, ${broad.length / 2} other trees`);
  for (const [list, off] of [[pairs(palms), 1.5], [pairs(broad), 4], [cars, 2]]) for (const [x, y] of list) { const where = `${x.toFixed(0)}, ${y.toFixed(0)}`; assert.ok(wall(x, y) <= -off, `${where}: ${wall(x, y).toFixed(1)}`); assert.ok(clear(rings, x, y, 0.5), `${where} is inside something`); assert.ok(pit(x, y) > 4, `${where} is in the pit lane`); }
});
test('the marina, the beach club, the cabins and the tents are clear of the road, the pit lane, the stands and every building', () => {
  const block = ([ax, ay, bx, by, w]) => { const F = frame([ax, ay], [bx, by], 0), out = []; for (let s = 0; s <= F.l; s += F.l / 8) for (const o of [0, w]) out.push(F.ground(s, o)); return out; }, things = { water: WATER.flat(), sand: SAND.flat(), club: Array.from({ length: 21 }, (_, k) => [-1, 1].map((e) => [CLUB.x + e * beam(k / 20), CLUB.y + (CLUB.l * k) / 20])).flat(), duplex: duplexRing() };
  CABINS.forEach((c, k) => { things[`cabins ${k}`] = block(c); }); BOXES.forEach((c, k) => { things[`containers ${k}`] = block([c[0] - c[4] / 2, c[1], c[2] - c[4] / 2, c[3], c[4]]); }); TENTS.forEach((e, k) => { things[`tent ${k}`] = tentRing(e); }); POOLS.forEach(([x, y, l, w], k) => { things[`pool ${k}`] = [[x, y], [x + l, y], [x, y + w], [x + l, y + w]]; });
  const seats = [...race, ...tennis].flat(); for (const [name, P] of Object.entries(things)) for (const [x, y] of P) { const where = `${name} at ${x.toFixed(0)}, ${y.toFixed(0)}`; assert.ok(wall(x, y) < -1, `${where}: ${wall(x, y).toFixed(1)}`); assert.ok(pit(x, y) > 5, `${where}: pit lane`); for (const b of solid) assert.ok(!inside(b.P, x, y), `${where}: building ${b.k}`); for (const [u, v] of seats) assert.ok(Math.hypot(u - x, v - y) > 1.5, `${where}: in a stand`); }
});
test('the yachts lie on the painted water, none through another', () => {
  const sea = [...WATER[0], ...[...WATER[1]].reverse()], hulls = YACHTS.map(([x, y, a, L], n) => { const t = (a * Math.PI) / 180, out = []; for (let s = 0; s <= 1.001; s += 0.1) for (const e of [-1, 0, 1]) { const q = L * (n > 7 ? s - 0.5 : s), w = e * L * 0.125 * (s < 0.5 ? 1 : Math.max(0, 1 - ((s - 0.5) / 0.5) ** 2.1)); out.push([x + Math.cos(t) * q - Math.sin(t) * w, y + Math.sin(t) * q + Math.cos(t) * w]); } return out; });
  hulls.forEach((P, i) => { for (const [x, y] of P) { assert.ok(inside(sea, x, y), `yacht ${i} is aground at ${x.toFixed(0)}, ${y.toFixed(0)}`); hulls.forEach((Q, j) => { if (i !== j) assert.ok(Q.every(([u, v]) => Math.hypot(u - x, v - y) > 0.8), `yachts ${i} and ${j}`); }); } });
});
test('the yacht club has the published size and touches neither the yachts nor the footbridges', () => {
  assert.deepEqual([CLUB.l, CLUB.w, CLUB.h].map((m) => Math.round(m / 0.3048)), [264, 96, 50]);
  const hull = [...Array.from({ length: 21 }, (_, k) => [CLUB.x + beam(k / 20) * 1.04, CLUB.y + (CLUB.l * k) / 20]), ...Array.from({ length: 21 }, (_, k) => [CLUB.x - beam(1 - k / 20) * 1.04, CLUB.y + CLUB.l * (1 - k / 20)])], near = (x, y) => Math.min(...hull.map(([u, v]) => Math.hypot(u - x, v - y)));
  for (const [x, y] of [...YACHTS, ...spans(scenery).flatMap((b) => [b.a, b.b])]) assert.ok(!inside(hull, x, y) && near(x, y) > 2, `something at ${x.toFixed(0)}, ${y.toFixed(0)}`);
});
test('the race stands are the eight the organiser sells, with the rows and the covered rows of the seat guide', () => {
  const rows = Object.fromEntries(RACE.map((st) => [st.name, [Math.min(st.style.blocks[0][1], Math.floor((st.depth - 1) / 0.82)), st.under]]));
  assert.deepEqual(rows, { 'Start and finish': [30, 12], 'Turn 1 north': [33, 14], 'Marina H': [27, 13], 'Marina J': [27, 13], 'Marina K': [27, 13], 'South Beach': [35, 15], 'North Beach': [30, 12], 'Turn 18': [24, 13] });
});
test('no post of a footbridge stands on the road or in the pit lane', () => {
  for (const b of spans(scenery)) { const F = frame(b.a, b.b, 0), at = postSpots(T, L, b); assert.ok(at.length > 4, `bridge ${b.k} stands on something`); for (const [s, e] of at) { const [x, y] = F.ground(s, e); assert.ok(wall(x, y) < -1.2 && pit(x, y) > 3.8, `bridge ${b.k} at ${x.toFixed(0)}, ${y.toFixed(0)}`); } }
});
test('what is painted or hung for the look of the place lies where the road and the walls leave room', () => {
  const json = JSON.parse(fs.readFileSync(new URL('../public/tracks/miami/track.json', import.meta.url)));
  for (const e of TERRACES) { const [a, b, c, d] = terraceRing(e), P = [a, b, c, d]; P.forEach((p, k) => { const q = P[(k + 1) % 4]; for (let f = 0; f < 1; f += 0.1) { const x = p[0] + (q[0] - p[0]) * f, y = p[1] + (q[1] - p[1]) * f, where = `terraces at ${x.toFixed(0)}, ${y.toFixed(0)}`; assert.ok(wall(x, y) < -1.5, where); assert.ok(pit(x, y) > 5, where); for (const [u, v] of race.flat()) assert.ok(Math.hypot(u - x, v - y) > 1.5, `${where} in a stand`); } }); }
  muralLines(T, json.walls).forEach((P, n) => { const [from, to, side] = MURALS[n]; assert.ok(P.length > 1 && P.at(-1).s - P[0].s > (to - from) / 2, `painted wall ${n} is cut short`); P.forEach((p, k) => { assert.equal(p.side, side); assert.ok(Math.abs(wall(p.x, p.y)) < 0.3 && p.s >= from && p.s <= to); if (k) for (let f = 0.1; f < 1; f += 0.1) assert.ok(Math.abs(wall(p.x + (P[k - 1].x - p.x) * f, p.y + (P[k - 1].y - p.y) * f)) < 0.4, `painted wall ${n} leaves the barrier near ${p.s.toFixed(0)}`); }); });
  for (const one of SCRIPTS) for (const [x, y] of scriptLines(T, one).flat(2)) { const where = `Miami at ${x.toFixed(0)}, ${y.toFixed(0)}`; assert.ok(wall(x, y) > 0.2, where); assert.ok(road(x, y) > 6.5, `${where} on the road`); assert.ok(pit(x, y) > 4, `${where} in the pit lane`); }
});
