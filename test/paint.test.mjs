// Painted run-off follows the road, on the side and as wide as the settings say.
import test from 'node:test';
import assert from 'node:assert/strict';
import { clip, painted, pieces } from '../src/world/paint.js';

const area = (P) => P.reduce((a, [x, y], i) => { const [u, v] = P[(i + 1) % P.length]; return a + (x * v - u * y) / 2; }, 0), R = 100, n = 314, T = { n, step: (2 * Math.PI * R) / n, length: 2 * Math.PI * R, wl: Array(n).fill(6), wr: Array(n).fill(7), posAt(s, d = 0) { const a = s / R; return { x: (R - d) * Math.cos(a), y: (R - d) * Math.sin(a) }; } }; // a round track, driven anticlockwise: left is inside
test('a shape is cut to the triangle it lies in', () => {
  const tri = [[0, 0], [4, 0], [4, 4]]; assert.ok(Math.abs(area(clip([[-9, -9], [9, -9], [9, 9], [-9, 9]], tri)) - 8) < 1e-9, 'a big one fills it'); assert.equal(clip([[10, 10], [12, 10], [12, 12]], tri).length, 0); assert.ok(Math.abs(area(clip([[1, 0], [3, 0], [3, 1], [1, 1]], tri)) - 2) < 1e-9, 'a small one inside stays whole');
});
test('a field lies beside the road, from its near to its far edge', () => {
  for (const [side, near, far] of [[1, R - 6 - 2, R - 6 - 10], [-1, R + 7 + 2, R + 7 + 10]]) { const Q = pieces(T, [[50, 90, side, 2, 10, '#123456']]); assert.equal(Q.length, 20); for (const { P, c } of Q) { assert.equal(c, '#123456'); const r = P.map((p) => Math.hypot(...p)); for (const [k, want] of [near, near, far, far].entries()) assert.ok(Math.abs(r[k] - want) < 0.05); } }
});
test('a field may run over the start line, and two colours take turns', () => {
  const Q = pieces(T, [[T.length - 10, 10, 1, 2, 4, '#aa0000', '#ffffff', 5]]); assert.equal(Q.length, 10); assert.deepEqual(Q.map((q) => q.c === '#aa0000'), [true, true, false, false, false, true, true, false, false, false].map((v, k) => Math.floor(((k + 0.5) * 20) / 10 / 5) % 2 === 0));
});
test('no grass grows where the ground is painted, and all of it stays elsewhere', () => {
  const map = { x0: -120, y0: -120, g: 1, w: 240, h: 240 }, on = painted(T, [[50, 90, 1, 2, 10, '#123456']], map), at = (s, d) => { const { x, y } = T.posAt(s, d); return on[Math.floor(y + 120) * 240 + Math.floor(x + 120)]; };
  for (const s of [55, 70, 85]) { assert.equal(at(s, 6 + 6), 255); assert.equal(at(s, 6 + 14), 0); assert.equal(at(s, 0), 0); } assert.equal(at(120, 6 + 6), 0); assert.ok(painted(T, undefined, map).every((v) => v === 0));
});
