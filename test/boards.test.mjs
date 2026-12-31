// A sponsor's name on the walls is seen whole or not at all: never cut where the next sponsor begins, where the wall stops or where tyres stand before it, and never wider than its own board.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadPit, loadTrack } from '../scripts/load-track.mjs';
import { NAMES, PANEL, drawBoards, markBoards, markTyres, outlines } from '../src/world/barriers.js';
import { PLACES } from '../src/world/places.js';

for (const [id, place] of Object.entries(PLACES)) test(`${id}: every sponsor's name on the walls is whole`, () => {
  const track = loadTrack(id), json = JSON.parse(fs.readFileSync(new URL(`../public/tracks/${id}/track.json`, import.meta.url))), lines = outlines({ track, lane: loadPit(id, track), json, groundZ: () => 0, scenery: { bridges: [] } });
  if (place.tyres !== false) markTyres(track, lines); markBoards(track, lines, place); let whole = 0;
  for (const P of lines) {
    const n = P.length, name = (k) => { const a = P[(k + n) % n], b = P[(k + 1) % n]; return a.board?.[1] >= 0 && !a.cut && !b.cut && !a.tyre && !b.tyre ? a.board : null; }; // what is to be read on the 2 m of wall after point k
    for (let k = 0; k < n; k++) { const part = name(k); if (!part) continue; const [sponsor, j] = part; for (let q = 0; q < PANEL; q++) assert.deepEqual(name(k - j + q), [sponsor, q], `at ${Math.round(P[k].i * track.step)} m a name is cut`); whole += j === 0; }
  }
  assert.ok(whole > 50, `only ${whole} names round the lap`);
});
test('a long name is squeezed into its own board', () => {
  for (const { boards = NAMES } of Object.values(PLACES)) { const W = 8192, wide = W / boards.length, seen = [], g = { fillRect() {}, fillText(text, x, y, most) { seen.push([text, x, most]); } }; drawBoards(g, W, 164, boards); assert.equal(seen.length, boards.length); seen.forEach(([text, x, most], k) => assert.ok(most <= 0.92 * wide && Math.abs(x - (k + 0.5) * wide) < 1, `${text} may be ${most} wide on a board of ${wide}`)); }
});
