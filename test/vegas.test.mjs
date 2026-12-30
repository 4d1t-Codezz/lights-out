// The stands of Las Vegas are not on the map, since they only stand for a few weeks. So make sure they, and the famous hotels, are where they can be.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadPit, loadTrack } from '../scripts/load-track.mjs';
import { inside } from '../src/world/stands.js';
import { HOTELS, LEDS, STANDS, TRUSSES, standFront } from '../src/world/vegas.js';

const T = loadTrack('las-vegas'), L = loadPit('las-vegas', T), scenery = JSON.parse(fs.readFileSync(new URL('../public/tracks/las-vegas/scenery.json', import.meta.url)));
const rings = scenery.buildings.map((b) => { const P = []; for (let i = 0; i < b.p.length; i += 2) P.push([b.p[i], b.p[i + 1]]); return { name: b.name || b.k, k: b.k, P }; }).filter(({ P: [[x, y]] }) => Math.abs(x + 100) < 1100 && Math.abs(y) < 1300);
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
test('each hotel sign hangs on the hotel of that name', () => {
  for (const [k, word] of [[461, 'Bellagio'], [97, 'Cosmopolitan'], [99, 'Planet Hollywood'], [8, 'Palazzo'], [9, 'Venetian'], [144, 'Wynn'], [488, 'Encore'], [25, 'Waldorf'], [477, 'Park MGM'], [85, 'LINQ'], [90, 'Horseshoe'], [149, 'Ellis Island']]) { assert.match(scenery.buildings[k].name, new RegExp(word)); assert.match(HOTELS[k].sign[0], new RegExp(word, 'i')); }
});
test('the pit wall stands between the road and every garage', () => { // barriers.js opens the track's barrier wherever the lane reaches more than 0.9 m past it
  const o = {}; for (let i = Math.round(L.boxes[0]) - 20; i <= L.boxes.at(-1) + 5; i++) { const d = -L.wr[i]; T.wall(L.x[i] - L.ty[i] * d, L.y[i] + L.tx[i] * d, o); assert.ok(o.d < 0.8, `the lane reaches ${o.d.toFixed(1)} m over the pit wall, ${i} m into it`); }
});
test('lamps hang along the whole lap, and every wall of screens faces a truss', () => { // the wall under the lamps is the dark one, so screens stand opposite
  const on = (s, side) => TRUSSES.some(([from, to, q]) => q === side && (((s - from) % T.length) + T.length) % T.length <= to - from);
  for (let s = 0; s < T.length; s += 5) assert.ok([0, 10].some((d) => on(s + d, 1) || on(s + d, -1)), `no lamps at ${s}`);
  for (const [from, to, side] of LEDS) for (let s = from; s <= to; s += 5) assert.ok(on(s, -side), `screens at ${s} face no lamps`);
});
