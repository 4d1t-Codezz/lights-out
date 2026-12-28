// The AI has to be worth racing: it keeps its pace in traffic, gets past slower cars, and everybody lines up properly.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { loadTrack, loadPit } from '../scripts/load-track.mjs'; import { Race, fieldSkill, gridSpot } from '../src/sim/race.js';
const T = loadTrack('cota'), lane = loadPit('cota', T), table = JSON.parse(readFileSync(new URL('../public/tracks/cota/ai.json', import.meta.url))).laps;
const bot = (level) => ({ name: 'L' + level, team: 'McLaren', skill: fieldSkill(table, level, 0), aggression: 0.5, mistakes: 0, tyre: 'M' });
const rolling = (levels, seed = 1) => { const R = new Race(T, lane, levels.map(bot), { laps: 9, seed, strategy: false }); R.state = 'race'; R.cars.forEach((c, k) => R.moveTo(c, 200 - 25 * k, T.line[0], 55)); return R; };
const until = (R, seconds, done) => { while (R.t < seconds && !done()) { R.update(1 / 60, null); R.events.length = 0; } };

test('front tyres stand just behind the line of the grid box', () => {
  const R = new Race(T, lane, [bot(80), bot(80), bot(80)], { laps: 3 });
  R.cars.forEach((c, k) => { const w = c.car.w[0], front = T.slot.s - 8 * k - (c.car.loc.s + w.x + 0.355); assert.ok(front > 0 && front < 0.2, `car ${k + 1}: ${front.toFixed(2)} m behind the line`); assert.ok(Math.abs(c.car.loc.d - gridSpot(T, k).d) < 0.05); });
});
test('an AI car stuck behind an equal one keeps its pace', () => {
  const alone = rolling([88]), pair = rolling([88, 88]); until(alone, 250, () => alone.cars[0].times.length > 1); until(pair, 250, () => pair.cars[1].times.length > 1);
  const lost = pair.cars[1].times[1] - alone.cars[0].times[1]; assert.ok(lost < 1, `loses ${lost.toFixed(2)} s a lap`);
});
test('the AI gets past a car 4 % slower within a lap and a half', () => {
  for (const seed of [1, 2]) { const R = rolling([68, 88], seed), [slow, quick] = R.cars; until(R, 150, () => quick.prog > slow.prog + 6); assert.ok(quick.prog > slow.prog + 6, `seed ${seed}: still ${(slow.prog - quick.prog).toFixed(0)} m behind`); }
});
