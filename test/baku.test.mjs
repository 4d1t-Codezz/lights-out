// The stands of Baku, the wall of the Old City and a dozen buildings are not on the map, so make sure they are where they can be.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadPit, loadTrack } from '../scripts/load-track.mjs';
import { inside } from '../src/world/stands.js';
import { EXTRA, SPECIAL, STANDS, WALL, avenueTrees, cityWall, clearTrees, covers, oldHouses, railOf, streetPaint } from '../src/world/baku.js';

const T = loadTrack('baku'), L = loadPit('baku', T), scenery = JSON.parse(fs.readFileSync(new URL('../public/tracks/baku/scenery.json', import.meta.url)));
const pairs = (p) => { const P = []; for (let i = 0; i < p.length; i += 2) P.push([p[i], p[i + 1]]); return P; }, solid = (b) => !['roof', 'carport'].includes(b.k);
const rings = scenery.buildings.map((b, k) => ({ name: b.name || `building ${k}`, k, solid: solid(b), P: pairs(b.p) })).filter((b) => b.solid && Math.abs(b.P[0][0]) < 1400 && Math.abs(b.P[0][1]) < 1200);
/** Points along the walls of an outline. */
const walls = (P) => P.flatMap(([x, y], i) => { const [u, v] = P[(i + 1) % P.length], n = Math.ceil(Math.hypot(u - x, v - y) / 2); return Array.from({ length: n }, (_, k) => [x + ((u - x) * k) / n, y + ((v - y) * k) / n]); });
const ground = (st) => { const f = railOf(st, T, scenery), out = [], n = f.length / 2; for (let k = 0; k + 1 < n; k++) { const [x, y, u, v] = f.slice(k * 2, k * 2 + 4), l = Math.hypot(u - x, v - y), nx = (v - y) / l, ny = -(u - x) / l; for (const q of [0, 0.5, 1]) for (let d = 0; d <= st.depth; d += st.depth / 4) out.push([x + (u - x) * q + nx * d, y + (v - y) * q + ny * d]); } return out; };
const offThePits = (x, y, name) => { for (let i = 0; i < L.n; i += 4) assert.ok(Math.hypot(L.x[i] - x, L.y[i] - y) > 5, `${name} stands in the pit lane`); };

test('every stand is behind the barriers, off the pit lane, and in nobody\'s building', () => {
  const o = {}, wrong = []; for (const st of STANDS) for (const [x, y] of ground(st)) {
    T.wall(x, y, o); if (o.d >= 0) wrong.push(`${st.style.name}: ${o.d.toFixed(1)} m on the track side at ${x.toFixed(0)}, ${y.toFixed(0)}`); offThePits(x, y, st.style.name);
    for (const b of [...rings, ...EXTRA.map((e) => ({ name: 'an added building', P: pairs(e.p) }))]) if (inside(b.P, x, y)) wrong.push(`${st.style.name} stands in ${b.name} at ${x.toFixed(0)}, ${y.toFixed(0)}`);
  }
  assert.deepEqual([...new Set(wrong)], []);
});
test('every stand faces the track, no two are alike and no two overlap', () => {
  const road = (x, y) => Math.min(...T.x.map((q, i) => Math.hypot(q - x, T.y[i] - y))), plots = STANDS.map(ground); STANDS.forEach((st, i) => {
    const f = railOf(st, T, scenery), k = 2 * Math.floor(f.length / 4), [x, y, u, v] = f.slice(k - 2, k + 2), l = Math.hypot(u - x, v - y); assert.ok(road(x, y) < road(x + ((v - y) / l) * 12, y - ((u - x) / l) * 12), st.style.name); assert.ok(Math.abs(st.style.blocks.reduce((a, b) => a + b[0], 0) - 1) < 1e-9, `${st.style.name}: its blocks fill its whole length`);
    plots.forEach((q, j) => { if (j > i) assert.ok(Math.min(...plots[i].map(([a, b]) => Math.min(...q.map(([c, d]) => Math.hypot(a - c, b - d))))) > 3, `${st.style.name} and ${STANDS[j].style.name}`); }); });
  assert.equal(new Set(STANDS.map(({ style: { name, ...s } }) => JSON.stringify(s))).size, STANDS.length);
});
test('the stands are the organiser\'s list for 2026, and only Absheron C has a roof', () => {
  assert.deepEqual(STANDS.map((st) => st.style.name).sort(), ['Absheron A', 'Absheron B', 'Absheron C', 'Absheron D', 'Absheron E', 'Azneft A', 'Azneft B', 'Bulvar', 'Champions', 'City', 'Filarmoniya', 'Giz Galasi', 'Icheri Sheher', 'Khazar', 'Marina', 'Mugham', 'Sahil', 'Zafar']);
  assert.deepEqual(STANDS.filter((st) => st.style.roof).map((st) => st.style.name), ['Absheron C']);
});
test('buildings added to the map stand clear of the road, the pit lane and the map\'s own buildings', () => {
  const o = {}, wrong = []; EXTRA.forEach((e, i) => { const P = pairs(e.p), name = `added building ${i}`; for (const [x, y] of walls(P)) { T.wall(x, y, o); if (o.d >= 0) wrong.push(`${name} is ${o.d.toFixed(1)} m over the barrier at ${x.toFixed(0)}, ${y.toFixed(0)}`); offThePits(x, y, name); } for (const b of rings) if (walls(b.P).some(([x, y]) => inside(P, x, y)) || walls(P).some(([x, y]) => inside(b.P, x, y))) wrong.push(`${name} runs into ${b.name}`); }); assert.deepEqual(wrong, []);
});
test('the houses filled in between the real ones of the Old City keep clear of them, of each other and of the road', () => {
  const C = { track: T, scenery }, houses = oldHouses(C, scenery.buildings).map((b) => pairs(b.p)), o = {}; assert.ok(houses.length > 150, `${houses.length} houses`);
  for (const P of houses) for (const [x, y] of P) { T.wall(x, y, o); assert.ok(o.d < -4); for (const b of rings) assert.ok(!inside(b.P, x, y), `a house in ${b.name}`); }
});
test('the city wall stands beside the road, never on it', () => {
  const o = {}, hit = new Set(); for (const line of WALL) line.slice(1).forEach(([u, v], i) => { const [x, y] = line[i], n = Math.ceil(Math.hypot(u - x, v - y)); for (let k = 0; k <= n; k++) { const p = [x + ((u - x) * k) / n, y + ((v - y) * k) / n]; T.wall(...p, o); assert.ok(o.d < 0, `${o.d.toFixed(1)} m over the barrier at ${p.map(Math.round)}`); for (const b of rings) if (!SPECIAL.walls.includes(b.k)) if (inside(b.P, ...p)) hit.add(`${b.name} at ${p.map(Math.round)}`); } }); assert.deepEqual([...hit], []);
});
test('the stone of the city wall stays behind the barrier: its walk and its towers do not lean over the road', () => {
  const o = {}, wrong = new Set(), check = (V) => { for (const v of V) { T.wall(v.x, -v.z, o); if (o.d > -0.4) wrong.add(`${o.d.toFixed(1)} m at ${Math.round(v.x)}, ${Math.round(-v.z)}`); } };
  const kit = { face: (m, V) => check(V), box: (m, F, S, O, H) => { for (const s of S) for (const u of O) check([F.at(s, u, H[0])]); } }; cityWall({ track: T, groundZ: () => 0 }, { kitAt: () => kit }); assert.deepEqual([...wrong], []);
});
test('no tree grows through a stand or an added building', () => {
  const kept = clearTrees({ track: T, scenery }, [...EXTRA, ...oldHouses({ track: T, scenery }, scenery.buildings)].map((b) => pairs(b.p))), o = {}; assert.ok(kept.length > scenery.trees.length * 0.7); for (let k = 0; k < kept.length; k += 2) { T.wall(kept[k], kept[k + 1], o); assert.ok(o.d < 0, 'a tree on the road'); for (const e of EXTRA) assert.ok(!inside(pairs(e.p), kept[k], kept[k + 1])); }
});
test('the paint and the drain covers of the city streets lie between the white lines', () => {
  const at = (w, s) => w[Math.round(s / T.step) % T.n], wrong = [], on = (s, d) => { if (d > at(T.wl, s) - 0.2 || d < 0.2 - at(T.wr, s)) wrong.push(`${d.toFixed(1)} m at ${Math.round(s)}`); };
  for (const [from, to, left, right] of streetPaint(T)) for (const s of [from, to]) { on(s, left); on(s, right); } for (const [s, d] of covers(T)) { on(s, d - 0.36); on(s, d + 0.36); } assert.deepEqual(wrong, []);
});
test('the trees along the avenues stand behind the walls, off the pit lane and in nobody\'s house', () => {
  const o = {}, trees = pairs(avenueTrees({ track: T, lane: L, scenery })); assert.ok(trees.length > 150); for (const [x, y] of trees) { T.wall(x, y, o); assert.ok(o.d < -2.5, 'a tree at the road'); offThePits(x, y, 'a tree'); for (const b of rings) assert.ok(!inside(b.P, x, y), `a tree in ${b.name}`); }
});
