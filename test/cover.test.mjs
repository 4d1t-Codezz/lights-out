// What the picture shows beside the road and what the tyres find there have to be the same: grass drawn is grass, paint and asphalt drawn hold.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { circuits, walk } from '../scripts/surfaces.mjs';
import { LOOSE } from '../src/world/cover.js';
import { PLACES } from '../src/world/places.js';

for (const id of circuits()) test(`${id}: the grip beside the road is that of the surface drawn there`, () => {
  const { out, seen } = walk(id); assert.ok(seen > 2000, `only ${seen} spots looked at`);
  assert.ok(out.length < 0.01 * seen, `${out.length} of ${seen} spots differ, the first at ${out.slice(0, 3).map(([s, side, over, drawn, felt]) => `${s.toFixed(0)} m ${side > 0 ? 'left' : 'right'} ${over} m out: ${drawn} drawn, ${felt} felt`).join('; ')}`);
});

// Colours that look like earth or grass but are paint, concrete or worn asphalt on the pictures of the real place.
const PAINT = { '#9c991f': 'Barcelona, yellow', '#8a8514': 'Interlagos, yellow', '#857a66': 'Interlagos, paving blocks', '#dd7a2e': 'Mexico, orange', '#c3b322': 'Montreal, yellow letters', '#cf7429': 'Montreal, orange', '#c9702c': 'Montreal, orange', '#b09a1e': 'Red Bull Ring, yellow', '#7d6851': 'Sepang, ribs behind the kerbs', '#928672': 'Sepang, ribs behind the kerbs' };
const earthy = (c) => { const [r, g, b] = [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16) / 255), hi = Math.max(r, g, b), lo = Math.min(r, g, b), l = (hi + lo) / 2, sat = hi === lo ? 0 : (hi - lo) / (1 - Math.abs(2 * l - 1)), hue = hi === lo ? 0 : hi === r ? (60 * (g - b)) / (hi - lo) : hi === g ? 120 + (60 * (b - r)) / (hi - lo) : 240; return hue > 25 && hue < 110 && sat > 0.12 && sat < 0.8 && l < 0.6; };
test('every earthy colour beside a road is named as loose ground or as paint', () => {
  const forgotten = []; for (const id of circuits()) {
    const look = PLACES[id] ?? {}, paint = { ...JSON.parse(fs.readFileSync(new URL(`../public/tracks/${id}/scenery.json`, import.meta.url))).paint, ...look.paint }, strips = [paint.strip ?? paint.verge.map((c) => [0, c]), ...(paint.sections ?? []).map(([, , , o]) => o.strip ?? [])].flat(), used = new Set([...strips.flatMap(([, a, b]) => [a, b]), ...(look.fields ?? []).flatMap((f) => (f.p ? [f.c] : [f[5], f[6]]))].filter((c) => typeof c === 'string'));
    for (const c of used) if (earthy(c) && !LOOSE[c] && !PAINT[c]) forgotten.push(`${id} ${c}`);
  }
  assert.deepEqual(forgotten, []);
});
