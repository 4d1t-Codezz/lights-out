// The woods are planted where the satellite picture is dark and rough, and the shade beside a grandstand looks the same: such a tree hides the seats or grows through the roof.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadTrack } from '../scripts/load-track.mjs';
const FRONT = 14; // metres in front of the seats in which no tree may stand
const SHADE = { monza: [[-498, -364], [422, 1195]], silverstone: [[-420, 361]], 'red-bull-ring': [[467, -265]] }; // lawns and paving beside the end of a stand that were once taken for a wood
for (const id of ['spa', 'monza', 'silverstone', 'red-bull-ring', 'hungaroring']) test(`no tree stands in or in front of a grandstand: ${id}`, () => {
  const at = (f) => fs.readFileSync(new URL(`../public/tracks/${id}/${f}`, import.meta.url)), T = loadTrack(id), scenery = JSON.parse(at('scenery.json')), b = at('woods.bin'), woods = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), wall = {};
  for (const st of scenery.stands) {
    const f = st.front, [ax, ay] = f, [bx, by] = f.slice(-2), l = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / l, uy = (by - ay) / l, i = T.nearest((ax + bx) / 2, (ay + by) / 2), side = (T.x[i] - ax) * uy - (T.y[i] - ay) * ux > 0 ? 1 : -1; // which side of the front row the road is on
    if (Math.hypot(T.x[i] - (ax + bx) / 2, T.y[i] - (ay + by) / 2) > 80) continue;
    for (let k = 0; k < woods.length; k += 3) { const x = woods[k] - ax, y = woods[k + 1] - ay, s = x * ux + y * uy, d = side * (x * uy - y * ux); if (s < 0 || s > l || d > FRONT || d < -st.depth) continue; T.wall(woods[k], woods[k + 1], wall); assert.ok(wall.d > -2.5, `tree at ${woods[k]}, ${woods[k + 1]} by ${st.name}`); } // woods.js leaves out the ones nearer the barrier than that
  }
  for (const [x, y] of SHADE[id] || []) for (let k = 0; k < woods.length; k += 3) assert.ok(Math.hypot(woods[k] - x, woods[k + 1] - y) > 4, `tree at ${woods[k]}, ${woods[k + 1]}`);
});
