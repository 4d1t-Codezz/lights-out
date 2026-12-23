import { test } from 'node:test'; import assert from 'node:assert/strict'; import { squareOf } from '../src/world/stadium.js';
test('a footprint with bulging sides comes back as its four corners, in order round it', () => {
  const corners = [[0, 0], [270, 30], [240, 280], [-30, 250]], P = corners.flatMap(([x, y], k) => { const [u, v] = corners[(k + 1) % 4], l = Math.hypot(u - x, v - y); return [[x, y], ...[0.3, 0.6].map((f) => [x + (u - x) * f + (v - y) / l * 12, y + (v - y) * f - (u - x) / l * 12])]; });
  const key = (Q) => Q.map(String).sort(); assert.deepEqual(key(squareOf(P)), key(corners));
  const S = squareOf(P), side = (k) => Math.hypot(S[(k + 1) % 4][0] - S[k][0], S[(k + 1) % 4][1] - S[k][1]); for (const k of [0, 1, 2, 3]) assert.ok(side(k) < 300, 'neighbours follow each other, never the diagonal');
});
