// How sharp the picture starts, and how it gives way when the computer can't keep up.
import test from 'node:test'; import assert from 'node:assert/strict'; import { firstDetail, nextDetail, LEAST, Pace } from '../src/game/detail.js';
const RETINA = 1470 * 880 * 4, APPLE = (n) => `ANGLE (Apple, ANGLE Metal Renderer: Apple ${n}, Unspecified Version)`;
test('a laptop chip starts below full Retina sharpness, a big graphics card does not', () => {
  const air = firstDetail(APPLE('M3'), RETINA); assert.ok(air > 0.55 && air < 0.75, `${air}`); assert.ok(firstDetail(APPLE('M3 Pro'), RETINA) > air); assert.equal(firstDetail(APPLE('M3 Max'), RETINA), 1);
  assert.equal(firstDetail('ANGLE (NVIDIA, NVIDIA GeForce RTX 4080 SUPER Direct3D11)', 3840 * 2160), 1); assert.ok(firstDetail('ANGLE (Intel, Intel(R) Iris(R) Xe Graphics)', RETINA) < 1);
});
test('a small window is never blurred, and an unknown chip is trusted', () => { assert.equal(firstDetail(APPLE('M3'), 1280 * 720), 1); assert.equal(firstDetail('', RETINA), 1); assert.equal(firstDetail(undefined, RETINA), 1); });
test('the slower it runs, the bigger the step down, but never below the least', () => {
  assert.ok(nextDetail(1, 25) < nextDetail(1, 50)); assert.ok(nextDetail(1, 56) < 1); let d = 1; for (let i = 0; i < 20; i++) d = nextDetail(d, 20); assert.equal(d, LEAST);
});

// A pretend computer: a frame takes some time for the processor and some for every pixel; Fast is lighter. seconds of play → the state at the end.
const play = (P, seconds, { cpu = 5, gpu = 10 }, mayFast = true) => { let changes = 0, fps; for (let i = 0; i < seconds * 2; i++) { fps = Math.min(60, 1000 / Math.max(cpu, gpu * P.detail ** 2 * (P.fast ? 0.5 : 1))); if (P.feed(Math.round(fps), mayFast)) changes++; } return { fps, changes }; };
test('a computer that keeps up is left alone', () => { const P = new Pace(0.7); assert.equal(play(P, 120, { gpu: 12 }).changes, 0); assert.equal(P.detail, 0.7); });
test('too many pixels: the sharpness drops until it is smooth, and stays there', () => { const P = new Pace(1), r = play(P, 60, { gpu: 30 }); assert.equal(r.fps, 60); assert.ok(P.detail > 0.6 && P.detail < 0.76, `${P.detail}`); assert.equal(P.fast, false); });
test('after a burst of other work the full picture comes back', () => { const P = new Pace(0.7); play(P, 40, { cpu: 28, gpu: 70 }); assert.ok(P.detail < 0.7 && P.fast); play(P, 120, { gpu: 12 }); assert.equal(P.detail, 0.7); assert.equal(P.fast, false); });
test('when the processor is the limit the picture is not blurred for nothing', () => { const P = new Pace(1); play(P, 30, { cpu: 20, gpu: 5 }); assert.equal(P.detail, 1); });
test('trying for more than it can hold gets rarer, not constant flicker', () => { const P = new Pace(1), r = play(P, 600, { gpu: 30 }); assert.ok(r.changes < 24, `${r.changes} changes in ten minutes`); });
test("the player's own choice of graphics is never switched", () => { const P = new Pace(1); play(P, 60, { cpu: 40, gpu: 90 }, false); assert.equal(P.fast, false); });
test('a dip is met within a second, but one slow moment alone changes nothing', () => { const P = new Pace(0.7); assert.equal(P.feed(52, true), false); assert.equal(P.feed(60, true), false); assert.equal(P.detail, 0.7); assert.equal(P.feed(55, true), false); assert.equal(P.feed(54, true), true); assert.ok(P.detail < 0.7); });
test('a few lost pictures every second, for seconds on end, are not good enough either', () => { const P = new Pace(0.7), r = play(P, 12, { gpu: 17.4 / 0.49 }); assert.equal(r.fps, 60); assert.ok(P.detail > 0.62 && P.detail < 0.7, `${P.detail}`); assert.ok(r.changes <= 2, `${r.changes} changes`); });
test('if fewer pixels do not bring the last few pictures back, the sharpness stays', () => { const P = new Pace(1); play(P, 30, { cpu: 17.3, gpu: 5 }); assert.equal(P.detail, 1); });
