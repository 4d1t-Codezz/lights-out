// Spa's stands were traced by hand on the satellite picture, so make sure they stand where people can sit, and that no two look alike.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadTrack } from '../scripts/load-track.mjs';
import { COVERED, MAPPED, TRACED } from '../src/world/spa.js';

const T = loadTrack('spa'), scenery = JSON.parse(fs.readFileSync(new URL('../public/tracks/spa/scenery.json', import.meta.url)));

test('every mapped stand at Spa has one design: covered or temporary', () => {
  scenery.stands.forEach((_, k) => assert.ok(!!COVERED[k] !== !!MAPPED[k], `stand ${k}`));
});
test('no two temporary stands are alike', () => {
  const all = [...Object.values(MAPPED), ...TRACED.map((t) => t.style)], look = all.map(({ name, ...s }) => JSON.stringify(s));
  assert.equal(new Set(all.map((s) => s.name)).size, all.length); assert.equal(new Set(look).size, all.length);
  for (const s of all) assert.ok(Math.abs(s.blocks.reduce((a, b) => a + b[0], 0) - 1) < 1e-9, `${s.name}: its blocks fill its whole length`);
});
test('the traced stands are behind the barriers, front and back', () => {
  const o = {}; for (const { front: [x0, y0, x1, y1], depth, style } of TRACED) {
    const l = Math.hypot(x1 - x0, y1 - y0), n = [(y1 - y0) / l, -(x1 - x0) / l]; // away from the track, with the track on the left
    for (let k = 0; k <= 10; k++) for (const d of [0, depth / 2, depth]) { T.wall(x0 + ((x1 - x0) * k) / 10 + n[0] * d, y0 + ((y1 - y0) * k) / 10 + n[1] * d, o); assert.ok(o.d < 0, `${style.name}: ${o.d.toFixed(1)} m from the barrier at ${k / 10}, ${d} m back`); }
    const mid = [(x0 + x1) / 2, (y0 + y1) / 2], road = (x, y) => Math.min(...T.x.map((q, i) => Math.hypot(q - x, T.y[i] - y))); assert.ok(road(...mid) < road(mid[0] + n[0] * depth, mid[1] + n[1] * depth), `${style.name} faces the track`);
  }
});
