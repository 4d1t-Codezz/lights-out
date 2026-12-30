// Where the pit lane passes through the barriers, a wall doesn't just stop: a small gap to the next wall is closed, and an end that faces the cars has tyres in front of it.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { loadTrack, loadPit } from '../scripts/load-track.mjs'; import { outlines } from '../src/world/barriers.js'; import { wallEnds } from '../src/world/wall-ends.js'; import { outsideLane } from '../src/sim/pit.js';

const circuit = (id) => { const track = loadTrack(id), lane = loadPit(id, track), json = JSON.parse(readFileSync(new URL(`../public/tracks/${id}/track.json`, import.meta.url))); return { track, lane, json, groundZ: (x, y) => { const q = track.locate(x, y, track.nearest(x, y), {}); return track.heightAt(q.i, q.d); } }; };
for (const id of ['monaco', 'montreal', 'miami', 'interlagos', 'monza']) test(`the walls by the pits at ${id} are joined up or protected`, () => {
  const C = circuit(id), T = C.track, { joins, cushions, free } = wallEnds(C, outlines(C)), q = {}, clear = (x, y, m) => { T.locate(x, y, T.nearest(x, y), q); return outsideLane(C.lane, x, y) > m && Math.max(q.d - q.wl, -q.d - q.wr) > m; };
  for (const P of outlines(C)) P.forEach((p, k) => { if (p.cut || !P[(k + 1) % P.length].cut || P[(k + 1) % P.length].over) return; const o = outsideLane(C.lane, p.x + p.nx * 0.4, p.y + p.ny * 0.4); assert.ok(o > 0, `a barrier ends ${(-o).toFixed(2)} m inside the lane`); });
  assert.ok(joins.length + cushions.length > 0, 'nothing was done');
  for (const { a, b } of joins) for (let f = 0; f <= 1; f += 0.1) assert.ok(clear(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, 0.09), 'a joining wall stands on the road or in the lane');
  for (const [x, y] of cushions) assert.ok(clear(x, y, 0.3), 'tyres stand on the road or in the lane');
  for (const e of free) for (const f of free) if (e !== f && !e.near.includes(f)) assert.ok(Math.hypot(e.x - f.x, e.y - f.y) > 1.5, 'two walls almost meet and were left open');
});
