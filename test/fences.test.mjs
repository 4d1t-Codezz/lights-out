// Every circuit is fenced nearly all the way round, the pit wall too, with a gap for each team's stand.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { loadTrack, loadPit } from '../scripts/load-track.mjs'; import { fencing, outlines } from '../src/world/barriers.js';
const root = new URL('../public/tracks/', import.meta.url);
for (const id of readdirSync(root).filter((d) => existsSync(new URL(`${d}/pit.json`, root)))) test(`${id} is fenced round the track and along the pit wall`, () => {
  const track = loadTrack(id), lane = loadPit(id, track), json = JSON.parse(readFileSync(new URL(`${id}/track.json`, root))), { onPitWall, fenced } = fencing(lane);
  const all = outlines({ track, lane, json, groundZ: () => 0, scenery: { bridges: [] } }).flat().filter((p) => !p.cut && !p.roofed), share = (list) => list.filter(fenced).length / list.length;
  assert.ok(share(all) > 0.95, `${(share(all) * 100).toFixed(0)} % of the barriers have a fence`);
  const pit = all.filter((p) => onPitWall(p.x, p.y)); if (!pit.length) return; // Monaco's lane is behind its garages
  const box = (p) => Math.min(...[...lane.boxes].map((s) => Math.hypot(lane.x[Math.round(s)] - p.x, lane.y[Math.round(s)] - p.y))), far = Math.max(...lane.wl, ...lane.wr) + 6;
  assert.ok(share(pit) > 0.4, `${(share(pit) * 100).toFixed(0)} % of the pit wall has a fence`); for (const p of pit) if (!fenced(p)) assert.ok(box(p) < far, 'the only gaps are at the stands');
});
