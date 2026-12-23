import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readdirSync, existsSync } from 'node:fs'; import { loadTrack, loadPit } from '../scripts/load-track.mjs';
const root = new URL('../public/tracks/', import.meta.url);
for (const id of readdirSync(root).filter((d) => existsSync(new URL(`${d}/pit.json`, root)))) test(`every pit box at ${id} can be driven into`, () => {
  const lane = loadPit(id, loadTrack(id)), side = lane.boxD > 0 ? lane.wl : lane.wr;
  lane.boxes.forEach((s, k) => { for (let q = -8; q <= 8; q += 2) assert.ok(side[Math.round(s + q)] > Math.abs(lane.boxD) + 1.1, `box ${k + 1}: ${side[Math.round(s + q)]} m of apron at ${q} m, the car stands ${Math.abs(lane.boxD).toFixed(1)} m out`); });
});
