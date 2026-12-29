// The driver's arms: a draped sleeve that bends at the elbow until the wrist is where the wheel is.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { bendFor, middle, unpack } from '../src/world/hands.js';

test('the elbow bends just far enough for the hand to reach the wheel', () => {
  for (const reach of [0.3, 0.4, 0.48, 0.54]) { const [x, y] = middle(0.555, bendFor(reach)); assert.ok(Math.abs(Math.hypot(x, y) - reach) < 0.001, `${reach}: ${Math.hypot(x, y)}`); }
  assert.ok(bendFor(0.35) > bendFor(0.5)); assert.ok(bendFor(2) < 0.05, 'out of reach: the arm is straight');
});
test('the arm is one unbroken line, as long as a real arm', () => {
  for (const b of [0.05, 0.9, 1.8]) { let long = 0, was = middle(0, b); for (let t = 0.005; t < 0.5551; t += 0.005) { const p = middle(t, b); long += Math.hypot(p[0] - was[0], p[1] - was[1]); was = p; } assert.ok(Math.abs(long - 0.555) < 0.002, `${b}: ${long}`); }
});
test('the packed glove and sleeve are whole, and of human size', () => {
  const file = readFileSync(new URL('../public/models/driver.bin', import.meta.url)), d = unpack(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength)), n = d.pos.length / 3;
  assert.equal(d.nor.length, n * 3); assert.equal(d.shade.length, n); assert.equal(d.drape.length, d.round * d.along * 3); assert.ok(d.tri.every((i) => i < n)); assert.ok(d.pos.every((v) => Math.abs(v) < 0.13)); assert.ok(d.drape.every((v) => Math.abs(v) < 0.09)); assert.ok(d.shade.some((v) => v < 0.3) && d.shade.some((v) => v > 0.9));
});
