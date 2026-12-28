import test from 'node:test'; import assert from 'node:assert/strict';
import { loadTrack } from '../scripts/load-track.mjs'; import { Cameras } from '../src/game/cameras.js';

test('every TV camera stands beside the road and on its side of the barrier, so no fence is in the picture', () => {
  for (const id of ['cota', 'monza']) {
    const T = loadTrack(id), spots = new Cameras({}, T).spots; assert.ok(spots.length > 20);
    for (const { s, p } of spots) {
      const i = Math.round(s / T.step) % T.n, o = {}, at = T.locate(p.x, -p.z, i, {}); T.wall(p.x, -p.z, o, { i, s });
      assert.ok(at.d > T.wl[i] || at.d < -T.wr[i], `${id} ${s}: on the road`); assert.ok(o.d > 0, `${id} ${s}: ${o.d} m from the barrier`);
    }
  }
});
