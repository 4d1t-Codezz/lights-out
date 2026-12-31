// woods.bin was read off satellite pictures, which show neither how high a tree is nor whether a dark patch is a tree at all. `pruned` in a look file sets right what the pictures from the cars contradict, stretch by stretch, without touching the file.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadTrack } from '../scripts/load-track.mjs';
import { pruned } from '../src/world/pruned.js';
import { PLACES } from '../src/world/places.js';

const T = loadTrack('barcelona'), HIGH = 10;
/** A row of trees every metre of a stretch, d metres to the left of the white line (to the right of the other one when negative): x, y, height, kind. */
const row = (from, to, d) => Array.from({ length: to - from }, (_, k) => { const s = from + k, i = T.posAt(s).i, p = T.posAt(s, d + Math.sign(d) * (d > 0 ? T.wl : T.wr)[i]); return [p.x, p.y, HIGH, 3]; });
const read = (id) => { const b = fs.readFileSync(new URL(`../public/tracks/${id}/woods.bin`, import.meta.url)), t = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), out = []; for (let k = 0; k < t.length; k += 3) out.push([t[k], t[k + 1], (t[k + 2] % 1000) / 10, Math.floor(t[k + 2] / 1000)]); return out; };

test('without a rule every tree stays as it is', () => { const trees = row(200, 260, -20); assert.deepEqual(pruned(T, trees), trees); assert.deepEqual(pruned(T, trees, []), trees); });
test('a rule reaches only its stretch, its side and its distance from the white line', () => {
  const rule = [[200, 300, -1, 10, 30, 1, 0]], left = (trees) => pruned(T, trees, rule).length;
  assert.equal(left(row(210, 290, -20)), 0, 'in the stretch'); for (const [name, trees] of [['before it', row(120, 190, -20)], ['after it', row(310, 380, -20)], ['the other side', row(210, 290, 20)], ['nearer', row(210, 290, -5)], ['further', row(210, 290, -40)]]) assert.equal(left(trees), trees.length, name);
  assert.equal(pruned(T, row(210, 290, 20), [[200, 300, 0, 10, 30, 1, 0]]).length, 0, 'side 0 is both');
});
test('a stretch may run over the start line, and round the whole lap', () => {
  const end = Math.floor(T.length), trees = [...row(end - 40, end - 2, 20), ...row(2, 40, 20)]; assert.equal(pruned(T, trees, [[end - 60, 60, 1, 0, 50, 1, 0]]).length, 0); assert.equal(pruned(T, trees, [[60, end - 60, 1, 0, 50, 1, 0]]).length, trees.length); assert.equal(pruned(T, trees, [[0, T.length, 1, 0, 50, 1, 0]]).length, 0);
});
test('the trees that stay are lower, each by its own measure, and stand at uneven distances', () => {
  const trees = row(200, 600, -20), before = JSON.stringify(trees), out = pruned(T, trees, [[190, 610, -1, 0, 60, 0.5, 0.4]]), heights = out.map((q) => q[2]), mean = heights.reduce((a, b) => a + b) / heights.length;
  assert.ok(Math.abs(out.length / trees.length - 0.4) < 0.08, `${out.length} of ${trees.length} stay`); assert.ok(Math.abs(mean - HIGH / 2) < 0.4, `${mean} m on average`); assert.ok(new Set(heights.map((h) => h.toFixed(1))).size > 10, 'all one height');
  const gaps = new Set(out.slice(1).map((q, k) => Math.round(Math.hypot(q[0] - out[k][0], q[1] - out[k][1])))); assert.ok(gaps.size > 3, 'evenly spaced'); assert.equal(JSON.stringify(trees), before, 'the list that was handed in has changed'); assert.deepEqual(pruned(T, trees, [[190, 610, -1, 0, 60, 0.5, 0.4]]), out, 'another wood every time');
});
test('a rule can change what grows there, and the first rule that fits counts', () => {
  const out = pruned(T, row(200, 400, -20), [[200, 300, -1, 0, 60, 1, 1, [7, 8]], [190, 410, -1, 0, 60, 1, 1, [5]]]); assert.deepEqual([...new Set(out.slice(10, 90).map((q) => q[3]))].sort(), [7, 8]); assert.deepEqual([...new Set(out.slice(110, 190).map((q) => q[3]))], [5]);
});
test('Barcelona: the grass strip right of the way to Turn 4 is bare, and the wood behind it still stands', () => {
  const right = (trees, near, far) => trees.filter(([x, y]) => { const L = T.locate(x, y, T.nearest(x, y)), off = -L.d - L.wr; return L.s >= 1399 && L.s <= 1486 && off >= near && off < far; }).length, all = read('barcelona'), now = pruned(T, all, PLACES.barcelona.pruned);
  assert.ok(right(all, 0, 24) > 20, 'the map has them'); assert.equal(right(now, 0, 24), 0); assert.ok(right(now, 24, 70) > 20);
});
