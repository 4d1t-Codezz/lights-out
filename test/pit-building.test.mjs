import { test } from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readdirSync, readFileSync } from 'node:fs'; import { loadTrack, loadPit } from '../scripts/load-track.mjs'; import { pitBuilding } from '../src/world/util.js';
const root = new URL('../public/tracks/', import.meta.url);
for (const id of readdirSync(root).filter((d) => existsSync(new URL(`${d}/pit.json`, root)))) test(`${id} has a pit building that covers every garage`, () => {
  const track = loadTrack(id), lane = loadPit(id, track), scenery = JSON.parse(readFileSync(new URL(`${id}/scenery.json`, root)));
  assert.equal(scenery.buildings.filter((b) => b.k === 'pit').length, 1, 'one building must be marked as the pit building, or the circuit does not load');
  const b = pitBuilding({ track, lane, scenery }); assert.ok(b.l >= b.gap * lane.boxes.length, `the building is ${b.l.toFixed(0)} m long, the garages need ${(b.gap * lane.boxes.length).toFixed(0)} m`);
});
