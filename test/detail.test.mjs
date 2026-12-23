// How sharp the picture starts, and how it gives way when the computer can't keep up.
import test from 'node:test'; import assert from 'node:assert/strict'; import { firstDetail, nextDetail, LEAST } from '../src/game/detail.js';
const RETINA = 1470 * 880 * 4, APPLE = (n) => `ANGLE (Apple, ANGLE Metal Renderer: Apple ${n}, Unspecified Version)`;
test('a laptop chip starts below full Retina sharpness, a big graphics card does not', () => {
  const air = firstDetail(APPLE('M3'), RETINA); assert.ok(air > 0.55 && air < 0.75, `${air}`); assert.ok(firstDetail(APPLE('M3 Pro'), RETINA) > air); assert.equal(firstDetail(APPLE('M3 Max'), RETINA), 1);
  assert.equal(firstDetail('ANGLE (NVIDIA, NVIDIA GeForce RTX 4080 SUPER Direct3D11)', 3840 * 2160), 1); assert.ok(firstDetail('ANGLE (Intel, Intel(R) Iris(R) Xe Graphics)', RETINA) < 1);
});
test('a small window is never blurred, and an unknown chip is trusted', () => { assert.equal(firstDetail(APPLE('M3'), 1280 * 720), 1); assert.equal(firstDetail('', RETINA), 1); assert.equal(firstDetail(undefined, RETINA), 1); });
test('the slower it runs, the bigger the step down, but never below the least', () => {
  assert.ok(nextDetail(1, 25) < nextDetail(1, 50)); assert.ok(nextDetail(1, 56) < 1); let d = 1; for (let i = 0; i < 20; i++) d = nextDetail(d, 20); assert.equal(d, LEAST);
});
