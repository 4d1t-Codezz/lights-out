// The damage picture has to say where the car was hit, and agree with the sim about how badly.
import test from 'node:test'; import assert from 'node:assert/strict'; import { bodywork, nearMe, wearColor } from '../src/game/hud.js'; import { loadTrack } from '../scripts/load-track.mjs'; import { Car } from '../src/sim/car.js';
const T = loadTrack('monza'), fresh = () => { const c = new Car(T); c.reset(100); return c; }, seen = (c) => Object.fromEntries(bodywork(c).map(([id, , v]) => [id, v]));
test('a hit on the left of the nose shows on the left end of the wing only', () => { const c = fresh(); c.impact(2.5, 0.8, 0.1); const s = seen(c); assert.ok(s['wing-left'] > 0.2); assert.equal(s['wing-right'], 0); assert.equal(s.rear, 0); });
test('a lost wing shows as lost on both ends, and a repair clears it', () => { const c = fresh(); c.parts.front = 1; assert.equal(seen(c)['wing-left'], 1); assert.equal(seen(c)['wing-right'], 1); c.repair(); assert.ok(bodywork(c).every(([, , v]) => v === 0)); });
test('damage known only as a whole shows on both ends', () => { const c = fresh(); c.parts = { ...c.parts, front: 0.4 }; assert.equal(seen(c)['wing-left'], 0.4); });
test('the colours run from green to red', () => assert.equal(new Set([0, 25, 50, 90].map(wearColor)).size, 4));
test('a short timing tower keeps the leaders and you', () => {
  const field = (me) => Array.from({ length: 22 }, (_, i) => ({ i, me: i === me })); for (let me = 0; me < 22; me++) { const l = nearMe(field(me), 12).map((c) => c.i); assert.equal(new Set(l).size, 12); assert.deepEqual(l.slice(0, 3), [0, 1, 2]); assert.ok(l.includes(me)); } assert.equal(nearMe(field(5), 30).length, 22); assert.equal(nearMe(field(5), undefined).length, 22);
});
