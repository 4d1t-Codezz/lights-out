// Low houses far from the road are drawn as plain rectangles to save work; make sure each still stands where the real one does.
import test from 'node:test';
import assert from 'node:assert/strict';
import { plainOutline } from '../src/world/surroundings.js';

const area = (P) => P.reduce((a, [x, y], i) => { const [u, v] = P[(i + 1) % P.length]; return a + x * v - u * y; }, 0) / 2;
const turned = (P, deg, [dx, dy]) => { const a = (deg * Math.PI) / 180; return P.map(([x, y]) => [dx + x * Math.cos(a) - y * Math.sin(a), dy + x * Math.sin(a) + y * Math.cos(a)]); };

test('a far house keeps its place, its size and its direction, whichever way round its outline is given', () => {
  const house = turned([[0, 0], [12, 0], [12, 4], [7, 4], [7, 8], [0, 8]], 33, [900, -1400]);
  for (const P of [house, house.slice().reverse()]) {
    const R = plainOutline(P); assert.equal(R.length, 4); assert.ok(area(R) > 0, 'the walls must face outwards'); assert.ok(Math.abs(area(R) - 76) < 0.01, `${area(R)} m2`);
    const [x, y] = turned([[6, 4]], 33, [900, -1400])[0]; assert.ok(Math.hypot((R[0][0] + R[2][0]) / 2 - x, (R[0][1] + R[2][1]) / 2 - y) < 0.01, 'it moved');
    const along = (Math.atan2(R[1][1] - R[0][1], R[1][0] - R[0][0]) * 180) / Math.PI; assert.ok(Math.abs(Math.sin(((along - 33) * Math.PI) / 180)) < 0.0001, `it turned to ${along}`);
  }
});
