// The electric rules of 2026, circuit by circuit: how much power at what speed, how much energy may be put back per lap, and when a driver has Overtake Mode.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
import { ersCap, lapRecharge, ersMost, fading } from '../src/sim/params.js'; import { Track } from '../src/sim/track.js'; import { Car } from '../src/sim/car.js'; import { Race } from '../src/sim/race.js';
import { speedProfile, energy, planDeployment } from '../src/sim/profile.js'; import { loadTrack, loadPit } from '../scripts/load-track.mjs'; import { pad } from '../scripts/abuse.mjs';
const json = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url)));

test('the power curves are the FIA\'s', () => {
  for (const [kmh, usual, overtake, street, streetOvertake] of [[150, 350, 350, 350, 350], [200, 350, 350, 350, 350], [250, 350, 350, 175, 250], [290, 350, 350, 35, 170], [300, 300, 350, 0, 150], [310, 250, 350, 0, 0], [340, 100, 300, 0, 0], [345, 0, 200, 0, 0], [355, 0, 0, 0, 0]])
    assert.deepEqual([ersCap(kmh), ersCap(kmh, true), ersCap(kmh, false, true), ersCap(kmh, true, true)], [usual, overtake, street, streetOvertake], `${kmh} km/h`);
});

test('qualifying uses the higher curve all lap; in the race some corners are held to 250 kW', () => {
  const T = { length: 5000, ers: { race: 8, quali: 6, low: [[1000, 1500]] } };
  assert.equal(ersMost(T, 1200, 280, { quali: true }), 350); assert.equal(ersMost(T, 1200, 280), 250); assert.equal(ersMost(T, 1600, 280), 350);
  assert.equal(ersMost(T, 1600, 320), 200); assert.equal(ersMost(T, 1600, 320, { overtake: true }), 350); assert.equal(ersMost(T, 1200, 280, { overtake: true }), 250, 'overtake does not lift the limit there');
  assert.deepEqual([lapRecharge(T), lapRecharge(T, { overtake: true }), lapRecharge(T, { quali: true })], [8, 8.5, 6]);
});

test('a car cannot recharge more than the lap allows', () => {
  const T = { ...pad, ers: { race: 1, quali: 0.5, low: [] } }; for (const [quali, most] of [[false, 1], [true, 0.5]]) {
    const c = new Car(T, { quali }); c.reset(0, 0, 90); c.soc = 0; for (let k = 0; k < 200 * 12; k++) { if (c.speed < 40) c.u = 90; c.update(1 / 200, { steer: 0, throttle: 0, brake: 0.6 }); } assert.ok(c.harvested > most * 0.98 && c.harvested < most + 0.01, `${c.harvested.toFixed(2)} of ${most} MJ`); assert.ok(c.soc < most + 0.01); }
});

test('the planner keeps to the same limits as the car', () => {
  const T = loadTrack('barcelona'); T.ers = { race: 8.5, quali: 7, low: [] }; const free = speedProfile(T, { plan: new Float32Array(T.n).fill(1) }), quali = speedProfile(T, { plan: new Float32Array(T.n).fill(1), quali: true });
  T.ers.low = [[0, T.length]]; const low = speedProfile(T, { plan: new Float32Array(T.n).fill(1) }); assert.ok(quali.t < free.t - 0.05 && low.t > free.t + 0.1, `${quali.t.toFixed(2)} ${free.t.toFixed(2)} ${low.t.toFixed(2)}`);
  T.ers.low = []; T.ers.race = 3; const plan = new Float32Array(T.n).fill(-0.5); assert.ok(Math.abs(energy(T, speedProfile(T, { plan }), plan).won - 3) < 0.001, 'charging stops at the allowance');
});

test('flat out, the electric power fades no faster than the rules allow and comes back only where they allow it', () => {
  for (const [id, quali] of [['monza', true], ['monza', false], ['barcelona', true]]) {
    const T = loadTrack(id), rule = fading(T, quali), { plan, prof, runs, E } = planDeployment(T, { quali, drawdown: quali ? 3.8 : 0 }), n = T.n, kw = (i) => (plan[i] > 0 ? plan[i] * ersMost(T, i * T.step, prof.v[i] * 3.6, { quali }) : plan[i] * 350); let faded = 0;
    for (const r of runs) { let t = 0, was = null, began = null; for (let k = 0; k < r.count; k++) { const i = (r.from + k) % n, p = plan[i], v = prof.v[i] * 3.6, now = kw(i); if (was) assert.ok(p <= was.p + 0.02 || began, `${id}: no more power at ${Math.round(i * T.step)} m`);
      if (p < 0.99 && began === null) { began = { at: was ? was.kw : 350, t, free: rule.free(i * T.step, v) }; if (!began.free && began.at - 150 > 100) assert.ok(now >= began.at - 156, `${id}: ${began.at.toFixed()} to ${now.toFixed()} kW at once at ${Math.round(i * T.step)} m`); }
      if (began && !began.free && t > began.t) { const least = began.at - 150 - rule.rate * Math.max(0, t - began.t - 1); if (least > 106) { faded++; assert.ok(now >= Math.min(least - 6, ersMost(T, i * T.step, v, { quali }) - 1), `${id}: ${now.toFixed()} kW at ${Math.round(i * T.step)} m, ${least.toFixed()} is the least`); } }
      was = { p, kw: now }; t += T.rl.ds[i] / prof.v[i]; } }
    assert.ok(faded > 20, 'something faded'); assert.ok(E.won <= lapRecharge(T, { quali }) + 1e-6 && E.used - E.won <= (quali ? 3.8 : 0.01) + 0.01 && E.low > (quali ? 0.1 : -9), `${id} spends ${E.used.toFixed(2)}, recovers ${E.won.toFixed(2)}, lowest ${E.low.toFixed(2)}`);
  }
});

test('overtake mode goes to a driver within a second at the detection line, for one lap', () => {
  const T = loadTrack('barcelona'), lane = loadPit('barcelona', T); T.ers = { race: 8.5, quali: 7, low: [], overtake: [3000, 3200] };
  const field = (gap) => { const R = new Race(T, lane, ['a', 'b'].map((name, i) => ({ name, team: i ? 'Ferrari' : 'McLaren', skill: 0.95, mistakes: 0 })), { laps: 5, strategy: false }); R.state = 'race'; R.t = 10; R.cars.forEach((c, k) => { const s = 2900 - k * gap, i = Math.round(s / T.step); c.car.reset(s, T.line[i], 40); c.car.launched = true; c.prog = T.length + s; c.last = s; c.lap = 1; c.ai.off = 0; }); return R; };
  const run = (R, until, each = () => {}) => { for (let k = 0; k < 60 * 120 && R.cars[1].prog < until; k++) { R.update(1 / 60, {}); each(R); } }, N = T.length;
  const near = field(30); run(near, N + 3190); assert.equal(near.cars[1].car.overtakeOn, false, 'not before the activation line'); run(near, N + 3260); assert.equal(near.cars[1].car.overtakeOn, true); assert.equal(near.cars[0].car.overtakeOn, false, 'the car in front has nobody to catch');
  const far = field(160); run(far, N + 3260); assert.equal(far.cars[1].car.overtakeOn, false, 'more than a second behind');
  near.cars[0].car.reset(2000, 0, 60); near.cars[0].prog = N * 2 + 2000; near.cars[0].last = 2000; near.cars[0].out = true; run(near, 2 * N + 3260); assert.equal(near.cars[1].car.overtakeOn, false, 'gone a lap later with nobody ahead');
});

test('every built circuit has the electric rules its config gives', () => {
  for (const id of readdirSync(new URL('../public/tracks/', import.meta.url))) { let c; try { c = json(`scripts/track/circuits/${id}.json`); } catch { continue; } const L = json(`public/tracks/${id}/track.json`).length;
    assert.ok(c.ers, `${id} has no electric rules`); assert.deepEqual(json(`public/tracks/${id}/track.json`).ers, c.ers, id); assert.ok(c.ers.quali >= 5 && c.ers.quali <= 9 && c.ers.race >= 7 && c.ers.race <= 8.5, id);
    assert.ok(c.ers.fade === 50 || c.ers.fade === 100, id); for (const s of [...c.ers.low.flat(), ...c.ers.overtake, ...['drop', 'dropQ', 'again', 'againQ'].flatMap((k) => (c.ers[k] || []).flat())]) assert.ok(s >= 0 && s <= L, `${id} ${s}`); }
});
