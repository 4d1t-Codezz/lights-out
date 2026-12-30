// Most stands of Singapore are on no map, since they only stand for a few weeks. So make sure they are where they can be, and that nothing stands inside anything else.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadPit, loadTrack } from '../scripts/load-track.mjs';
import { inside } from '../src/world/stands.js';
import { HEIGHTS, LOOKS, SPECIAL, STANDS, TRUSSES, overhead, plant, railOf, rigging, underStand } from '../src/world/singapore.js';
import { balance, shine } from '../src/world/lamps.js';
import { beside } from '../src/world/build.js';
import { outsideLane } from '../src/sim/pit.js';

const T = loadTrack('singapore'), L = loadPit('singapore', T), scenery = JSON.parse(fs.readFileSync(new URL('../public/tracks/singapore/scenery.json', import.meta.url)));
const rings = scenery.buildings.map((b) => { const P = []; for (let i = 0; i < b.p.length; i += 2) P.push([b.p[i], b.p[i + 1]]); return { name: b.name || b.k, k: b.k, base: b.b || 0, P }; }).filter(({ P: [[x, y]] }) => Math.abs(x) < 1100 && Math.abs(y) < 1000);
/** Points all over the ground a stand covers. */
const ground = (st) => { const f = railOf(st, T, scenery), out = [], n = f.length / 2; for (let k = 0; k + 1 < n; k++) { const [x, y, u, v] = f.slice(k * 2, k * 2 + 4), l = Math.hypot(u - x, v - y), nx = (v - y) / l, ny = -(u - x) / l; for (const q of [0, 0.5, 1]) for (let d = 0; d <= st.depth; d += st.depth / 4) out.push([x + (u - x) * q + nx * d, y + (v - y) * q + ny * d]); } return out; };

test('every stand is behind the barriers, off the pit lane, and in nobody\'s building', () => {
  const o = {}, bad = []; for (const st of STANDS) for (const [x, y] of ground(st)) {
    const at = `${st.style.name} at ${x.toFixed(0)}, ${y.toFixed(0)}`; T.wall(x, y, o); if (o.d >= 0) bad.push(`${at}: ${o.d.toFixed(1)} m on the track side`);
    for (let i = 0; i < L.n; i += 4) if (Math.hypot(L.x[i] - x, L.y[i] - y) <= 5) bad.push(`${at}: in the pit lane`);
    for (const b of rings) if (b.k !== 'roof' && b.base < 9 && inside(b.P, x, y)) bad.push(`${at}: in ${b.name || 'a building'}`);
  }
  assert.deepEqual([...new Set(bad)], []);
});
test('every stand faces the track', () => {
  const road = (x, y) => Math.min(...T.x.map((q, i) => Math.hypot(q - x, T.y[i] - y)));
  for (const st of STANDS) { const f = railOf(st, T, scenery), k = 2 * Math.floor(f.length / 4), [x, y, u, v] = f.slice(k - 2, k + 2), l = Math.hypot(u - x, v - y); assert.ok(road(x, y) < road(x + ((v - y) / l) * 12, y - ((u - x) / l) * 12), st.style.name); }
});
test('no two stands are alike, and no two overlap', () => {
  const look = STANDS.map(({ style: { name, ...s } }) => JSON.stringify(s)); assert.equal(new Set(look).size, STANDS.length);
  for (const { style } of STANDS) assert.ok(Math.abs(style.blocks.reduce((a, b) => a + b[0], 0) - 1) < 1e-9, `${style.name}: its blocks fill its whole length`);
  const all = STANDS.map(ground); all.forEach((a, i) => all.forEach((b, j) => { if (i < j) assert.ok(!a.some(([x, y]) => b.some(([u, v]) => Math.hypot(x - u, y - v) < 1.5)), `${STANDS[i].style.name} and ${STANDS[j].style.name}`); }));
});
test('trees stand clear of the road, the stands, the buildings and the water', () => {
  const { rain, palms } = plant(scenery, T), rails = STANDS.map((st) => ({ f: railOf(st, T, scenery), depth: st.depth })), o = {}, bad = []; assert.ok(rain.length > 200 && palms.length > 20);
  for (const [x, y] of [...rain, ...palms]) { T.wall(x, y, o); if (o.d > -2) bad.push(`${x}, ${y}: too near the road`); if (underStand(rails, x, y, 0)) bad.push(`${x}, ${y}: in a stand`); if (rings.some((b) => b.k !== 'roof' && b.base < 9 && inside(b.P, x, y))) bad.push(`${x}, ${y}: in a building`); }
  assert.deepEqual(bad, []);
});
test('the light trusses leave the stands and the pit lane alone', () => {
  const rails = STANDS.map((st) => ({ f: railOf(st, T, scenery), depth: st.depth })), bad = [];
  for (const [from, to, side] of TRUSSES) { const n = Math.round((to - from) / 32); for (let k = 0; k <= n; k++) { const [x, y] = beside(T, (from + ((to - from) * k) / n) % T.length, side, 1.5); if (underStand(rails, x, y, 0.4)) bad.push(`pylon at ${x.toFixed(0)}, ${y.toFixed(0)}: in a stand`); for (let i = 0; i < L.n; i += 4) if (Math.hypot(L.x[i] - x, L.y[i] - y) <= 4) { bad.push(`pylon at ${x.toFixed(0)}, ${y.toFixed(0)}: in the pit lane`); break; } } }
  assert.deepEqual(bad, []);
});
test('the lamps light the road from one side: the wall across from them is bright, the one below them and the town behind it are dark', () => {
  const { lights } = rigging(T, overhead(scenery.bridges), () => 0); balance(lights, T); assert.ok(lights.length < 450, `${lights.length} lamps`);
  // the side the lamps are on, as seen on pictures taken from the cars: the grid, Turn 5, before Turn 9, before the hairpin, the Esplanade, Raffles Avenue
  for (const [s, side] of [[100, -1], [975, -1], [2112, 1], [2995, -1], [3300, 1], [3700, -1], [4090, 1]]) {
    const c = T.posAt(s), i = Math.round(s / T.step), nx = -Math.sin(c.hd), ny = Math.cos(c.hd), lit = (d, z, face) => lights.reduce((a, l) => { const p = T.posAt(s, d), v = [l.x - p.x, l.y - p.y, l.z - z], q = Math.hypot(...v), cos = face ? (v[0] * nx + v[1] * ny) * face : v[2]; return a + (cos > 0 ? (shine(l, p.x, p.y, z) * cos) / q : 0); }, 0);
    const edge = (q) => q * ((q > 0 ? T.wl : T.wr)[i] + 1.5), road = [-4, -2, 0, 2, 4].map((d) => lit(d, 0)), mean = road.reduce((a, v) => a + v) / 5, far = lit(edge(-side), 0.6, side), near = lit(edge(side), 0.6, -side);
    assert.ok(far > 0.3 * mean, `${s} m: the far wall gets ${(far / mean).toFixed(2)} of the road's light`); assert.ok(near < 0.1 * far, `${s} m: the wall below the lamps gets ${(near / far).toFixed(2)} of the light of the one across`);
    if (Math.abs(T.rl.k[i]) < 0.006) assert.ok(Math.max(...road) < 3 * Math.min(...road), `${s} m: the road is lit from ${Math.min(...road).toFixed(2)} to ${Math.max(...road).toFixed(2)}`); assert.ok(lit(edge(side) + side * 12, 3, side) < 0.05 * mean && lit(edge(-side) - side * 14, 3, side) < 0.2 * mean, `${s} m: the town is dark`);
  }
});
test('heights and looks belong to buildings the map has', () => { for (const k of [...Object.keys(HEIGHTS), ...Object.keys(LOOKS), ...Object.values(SPECIAL).flat()]) assert.ok(scenery.buildings[k], `building ${k}`); });
test('the columns of the expressway stand clear of the pit lane', () => { // surroundings.js puts one every 14 m along each bridge, from 2 m on, wherever it is behind the barriers
  const o = {}, bad = []; for (const { p, w } of scenery.bridges) for (let i = 2, from = 0, next = 2; i < p.length; i += 2) {
    const [x, y, u, v] = p.slice(i - 2, i + 2), l = Math.hypot(u - x, v - y); for (; next < from + l; next += 14) { const f = (next - from) / l, a = x + (u - x) * f, b = y + (v - y) * f; T.wall(a, b, o); if (o.d <= -1.5 && outsideLane(L, a, b) < w / 10 + 1) bad.push(`${a.toFixed(0)}, ${b.toFixed(0)}`); } from += l;
  }
  assert.deepEqual(bad, []);
});
test('the pit exit has no kink', () => { for (let i = 700; i < L.n - 4; i++) { const turn = Math.atan2(Math.sin(L.hd[i + 1] - L.hd[i]), Math.cos(L.hd[i + 1] - L.hd[i])); assert.ok(Math.abs(turn) < 0.12, `${turn.toFixed(2)} rad in one metre at ${i}`); } });
