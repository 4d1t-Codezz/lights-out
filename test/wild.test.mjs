// The woods and car parks round a circuit are read off a photo, so make sure none of them ended up on the track.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PLACES } from '../src/world/places.js';

for (const id of Object.keys(PLACES).filter((k) => PLACES[k].wild)) {
  const dir = new URL(`../public/tracks/${id}/`, import.meta.url), T = JSON.parse(fs.readFileSync(new URL('track.json', dir))), bin = fs.readFileSync(new URL('woods.bin', dir));
  const gap = (x, y) => { let d = Infinity; for (let i = 0; i < T.n; i += 3) d = Math.min(d, Math.hypot(T.x[i] - x, T.y[i] - y)); return d; };
  test(`${id}: no tree of the woods stands near the road, and all have a believable height`, () => {
    const t = new Int16Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length)); assert.ok(t.length > 3000 && t.length % 3 === 0);
    // the third number is the height in tenths of a metre, plus 1000 for every kind of tree where a forest has several
    const forest = !!PLACES[id].forest, tallest = forest ? 450 : 150, room = forest ? 12 : 30; for (let k = 0; k < t.length; k += 3) { const kind = Math.floor(t[k + 2] / 1000), h = t[k + 2] % 1000; assert.ok(h >= 30 && h <= tallest, `height ${h}`); assert.ok(forest ? kind >= 1 && kind <= 8 : kind === 0, `kind ${kind}`); if (Math.hypot(t[k], t[k + 1]) < 2500) assert.ok(gap(t[k], t[k + 1]) > room, `tree at ${t[k]}, ${t[k + 1]}`); }
  });
  test(`${id}: car parks keep clear of the road`, () => {
    for (const a of JSON.parse(fs.readFileSync(new URL('raceday.json', dir)))) { assert.ok(['car', 'camper', 'truck'].includes(a.k)); const inside = (x, y) => { let q = false; const p = a.p; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > y !== p[j + 1] > y && x < ((p[j] - p[i]) * (y - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) q = !q; return q; }; assert.ok(!T.x.some((x, i) => inside(x, T.y[i])), `${a.k} area crosses the road`); }
  });
}
