import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readdirSync, existsSync } from 'node:fs'; import { loadTrack, loadPit } from '../scripts/load-track.mjs';
const root = new URL('../public/tracks/', import.meta.url);
for (const id of readdirSync(root).filter((d) => existsSync(new URL(`${d}/pit.json`, root)))) test(`the way into the pits at ${id} never takes a car across the road and back`, () => {
  const T = loadTrack(id), lane = loadPit(id, T), side = Math.sign(lane.fastLane); let detour = 0, off = false, at = 0;
  for (let i = 0; i < 400 && !off; i++) { const q = T.locate(lane.x[i], lane.y[i], -1, {}); off = Math.abs(q.d) > (q.d > 0 ? q.wl : q.wr); if (off) break; const line = T.line[Math.round(q.s / T.step) % T.n], away = line * side - q.d * side; if (away > detour) { detour = away; at = q.s; } }
  assert.ok(detour < 3.2, `${detour.toFixed(1)} m further from the lane than the racing line, at ${at.toFixed(0)} m`);
});
