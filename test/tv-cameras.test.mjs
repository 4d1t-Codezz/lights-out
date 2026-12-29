import test from 'node:test'; import assert from 'node:assert/strict';
import { loadTrack } from '../scripts/load-track.mjs'; import { Cameras, clearance } from '../src/game/cameras.js'; import { ATLAS } from '../src/game/atlas.js'; import { gridSpot } from '../src/sim/race.js';

test('every TV camera stands beside the road and on its side of the barrier, so no fence is in the picture', () => {
  for (const id of ['cota', 'monza']) {
    const T = loadTrack(id), spots = new Cameras({}, T).spots; assert.ok(spots.length > 20);
    for (const { s, p } of spots) {
      const i = Math.round(s / T.step) % T.n, o = {}, at = T.locate(p.x, -p.z, i, {}); T.wall(p.x, -p.z, o, { i, s });
      assert.ok(at.d > T.wl[i] || at.d < -T.wr[i], `${id} ${s}: on the road`); assert.ok(o.d > 0, `${id} ${s}: ${o.d} m from the barrier`);
    }
  }
});

test('the camera circling the car behind the menus never leaves the track at any circuit', () => {
  for (const id of Object.keys(ATLAS)) {
    const T = loadTrack(id), g = gridSpot(T, 0), c = T.posAt(g.s, g.d), o = {}; for (let a = 0; a < 6.28; a += 0.05) { const [x, y] = [Math.cos(a), Math.sin(a)], far = clearance(T, c.x, c.y, x, y, 10.6); T.wall(c.x + x * far, c.y + y * far, o); assert.ok(o.d > 0.3, `${id} at ${a.toFixed(2)}: ${o.d}`); assert.ok(far >= 3.5 && far <= 10.6); }
  }
});
