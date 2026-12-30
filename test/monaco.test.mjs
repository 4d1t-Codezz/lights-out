// The stands of Monaco are not on the map, since they only stand for a few weeks. So make sure they are where they can be.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadPit, loadTrack } from '../scripts/load-track.mjs';
import { inside } from '../src/world/stands.js';
import { CLUB, DEVOTE, EXTRA, REPLACED, STANDS, VIADUCT, paved, tunnelSides, boulevard } from '../src/world/monaco.js';
import { standFront } from '../src/world/vegas.js';

const T = loadTrack('monaco'), L = loadPit('monaco', T), scenery = JSON.parse(fs.readFileSync(new URL('../public/tracks/monaco/scenery.json', import.meta.url)));
const rings = scenery.buildings.filter((b, k) => !REPLACED.has(k)).map((b) => { const P = []; for (let i = 0; i < b.p.length; i += 2) P.push([b.p[i], b.p[i + 1]]); return { name: b.name || b.k, k: b.k, P }; }).filter(({ P: [[x, y]] }) => Math.hypot(x, y) < 900);
/** Points all over the ground a stand covers. */
const ground = (st) => { const f = standFront(st, T), out = [], n = f.length / 2; for (let k = 0; k + 1 < n; k++) { const [x, y, u, v] = f.slice(k * 2, k * 2 + 4), l = Math.hypot(u - x, v - y), nx = (v - y) / l, ny = -(u - x) / l; for (const q of [0, 0.5, 1]) for (let d = 0; d <= st.depth; d += st.depth / 4) out.push([x + (u - x) * q + nx * d, y + (v - y) * q + ny * d]); } return out; };

test('every stand is behind the barriers, off the pit lane, and in nobody\'s building', () => {
  const o = {}; for (const st of STANDS) for (const [x, y] of ground(st)) {
    T.wall(x, y, o); assert.ok(o.d < 0, `${st.style.name}: ${o.d.toFixed(1)} m on the track side at ${x.toFixed(0)}, ${y.toFixed(0)}`);
    for (let i = 0; i < L.n; i += 4) assert.ok(Math.hypot(L.x[i] - x, L.y[i] - y) > 5, `${st.style.name} stands in the pit lane`);
    for (const b of rings) if (b.k !== 'roof' && b.k !== 'carport') assert.ok(!inside(b.P, x, y), `${st.style.name} stands in ${b.name || 'a building'} at ${x.toFixed(0)}, ${y.toFixed(0)}`);
  }
});
test('every stand faces the track', () => {
  const road = (x, y) => Math.min(...T.x.map((q, i) => Math.hypot(q - x, T.y[i] - y)));
  for (const st of STANDS) { const f = standFront(st, T), k = 2 * Math.floor(f.length / 4), [x, y, u, v] = f.slice(k - 2, k + 2), l = Math.hypot(u - x, v - y); assert.ok(road(x, y) < road(x + ((v - y) / l) * 12, y - ((u - x) / l) * 12), st.style.name); }
});
test('no two stands are alike, and no two overlap', () => {
  const look = STANDS.map(({ style: { name, ...s } }) => JSON.stringify(s)); assert.equal(new Set(look).size, STANDS.length);
  for (const { style } of STANDS) assert.ok(Math.abs(style.blocks.reduce((a, b) => a + b[0], 0) - 1) < 1e-9, `${style.name}: its blocks fill its whole length`);
  STANDS.forEach((a, i) => STANDS.forEach((b, j) => { if (i < j && a.side === b.side) assert.ok(a.to < b.from || b.to < a.from, `${a.style.name} and ${b.style.name}`); }));
});
const pairs = (p) => { const P = []; for (let i = 0; i < p.length; i += 2) P.push([p[i], p[i + 1]]); return P; };
/** Points along the walls of an outline, and through its middle. */
const walls = (P) => P.flatMap(([x, y], i) => { const [u, v] = P[(i + 1) % P.length], n = Math.ceil(Math.hypot(u - x, v - y) / 2); return Array.from({ length: n }, (_, k) => [x + ((u - x) * k) / n, y + ((v - y) * k) / n]); });
const bridge = (() => { const { from: [x, y], to: [u, v], wide } = VIADUCT, l = Math.hypot(u - x, v - y), nx = ((v - y) / l) * (wide / 2), ny = (-(u - x) / l) * (wide / 2); return [[x + nx, y + ny], [u + nx, v + ny], [u - nx, v - ny], [x - nx, y - ny]]; })();
const added = [...EXTRA.map((e) => ({ name: e.name, over: e.over, z: e.z, P: pairs(e.p) })), { name: 'Yacht Club', P: pairs(CLUB) }, { name: 'viaduct', P: bridge }];
test('buildings added to the map stand clear of the road and the pit lane, or high enough over the tunnel', () => {
  const o = {}; for (const { name, over, z, P } of added) {
    if (over) { for (let s = 0; s < T.length; s += 2) { const c = T.posAt(s); if (inside(P, c.x, c.y)) { assert.ok(z > c.z + 6.4, `${name} hangs into the tunnel at ${s}`); assert.ok((s > 1385 && s < 1423) || (s > 1500 && s < 1884), `${name} hangs over open road at ${s}`); } } continue; }
    for (const [x, y] of walls(P)) { T.wall(x, y, o); assert.ok(o.d < 0, `${name} reaches ${o.d.toFixed(1)} m over the barrier at ${x.toFixed(0)}, ${y.toFixed(0)}`); for (let i = 0; i < L.n; i += 4) assert.ok(Math.hypot(L.x[i] - x, L.y[i] - y) > 5, `${name} stands in the pit lane`); }
  }
});
test('buildings added to the map and the stands do not stand inside one another', () => {
  const plain = added.filter((a) => !a.over); for (const st of STANDS) for (const [x, y] of ground(st)) for (const a of added) assert.ok(!inside(a.P, x, y), `${st.style.name} stands in ${a.name}`);
  for (const a of plain) for (const b of rings) if (b.k !== 'roof' && b.k !== 'carport') for (const [x, y] of walls(b.P)) assert.ok(!inside(a.P, x, y), `${a.name} runs into ${b.name || 'a building'} at ${x.toFixed(0)}, ${y.toFixed(0)}`);
});

test('the planted bank inside the hairpin stops a car from both roads, and leaves the racing line free', () => {
  const T = loadTrack('monaco'), o = {}, beside = (s, d) => { const c = T.posAt(s); T.wall(c.x - Math.sin(c.hd) * d(c.i), c.y + Math.cos(c.hd) * d(c.i), o); return o.d; };
  for (let s = 1268; s <= 1338; s += 5) assert.ok(beside(s, (i) => T.wl[i] + 1.5) < 0, `open ground beside the lower road at ${s} m`);
  for (let s = 1180; s <= 1240; s += 5) assert.ok(beside(s, (i) => T.wl[i] + 2.5) < 0, `open ground beside the upper road at ${s} m`);
  for (let s = 1340; s <= 1352; s += 2) assert.ok(beside(s, (i) => T.wl[i] + 4) < 0, `a way round the end of the bank at ${s} m`);
  for (let s = 1160; s <= 1360; s += 2) assert.ok(beside(s, (i) => T.line[i]) > 1.2, `the racing line is ${o.d.toFixed(2)} m from a barrier at ${s} m`);
});
test('the paving at Sainte-Dévote stays off the pit lane', () => {
  const at = [], site = { kitAt: () => ({ face: (_, P) => at.push(...P) }) }, { terrain } = JSON.parse(fs.readFileSync(new URL('../public/tracks/monaco/track.json', import.meta.url)));
  paved({ json: { terrain }, groundZ: () => 0, track: T }, site, DEVOTE, '#b9b2a4'); assert.ok(at.length > 100, 'the square is still paved');
  for (const { x, z } of at) for (let i = 0; i < L.leave; i++) assert.ok(Math.hypot(L.x[i] - x, L.y[i] + z) > 3, `paving in the pit lane at ${x.toFixed(0)}, ${(-z).toFixed(0)}`);
});
test('a barrier stands on the harbour side of the pit exit until it joins the road', () => {
  const { walls } = JSON.parse(fs.readFileSync(new URL('../public/tracks/monaco/track.json', import.meta.url))), lines = walls.map((w) => w.p ?? w);
  const reach = (x, y) => { let best = Infinity; for (const p of lines) for (let k = 0; k + 3 < p.length; k += 2) { const [a, b, c, d] = p.slice(k, k + 4), l = (c - a) ** 2 + (d - b) ** 2 || 1, f = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / l)); best = Math.min(best, Math.hypot(a + (c - a) * f - x, b + (d - b) * f - y)); } return best; };
  for (let i = 699; i < L.leave; i++) { const d = L.wr[i] + 0.3, gap = reach(L.x[i] + L.ty[i] * d, L.y[i] - L.tx[i] * d); assert.ok(gap < 0.5, `no barrier within ${gap.toFixed(1)} m of the lane's edge at ${i} m along it`); }
});

test('what lines the tunnel and the trees of the boulevard stand behind the barriers', () => {
  const track = T, o = {}, { S, left, right, rail } = tunnelSides(track), behind = (x, y, what) => { track.wall(x, y, o); assert.ok(o.d <= 0.1, /* the panels cover the barrier itself where the hill lifts it, so they stand a few centimetres before it */ `${what} stands ${o.d.toFixed(2)} m before the barrier`); };
  S.forEach((s, k) => { for (const [d, what] of [[left[k] + 0.03, 'pillar'], [rail[k] + 0.14, 'upper rail'], [0.07 - right[k], 'panel']]) { const p = track.posAt(s, d); behind(p.x, p.y, `${what} at ${s.toFixed(0)} m`); } });
  const trees = boulevard(track); assert.ok(trees.length > 20); for (let k = 0; k < trees.length; k += 2) behind(trees[k], trees[k + 1], `tree ${k / 2}`);
});
