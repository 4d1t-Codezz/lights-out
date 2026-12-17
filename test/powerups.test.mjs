// Power-ups must never make the car hard to drive: the same driver laps with effects being thrown at the car all the way round and may not spin or leave the road more than without them.
import test from 'node:test'; import assert from 'node:assert/strict'; import { loadTrack, loadPit } from '../scripts/load-track.mjs'; import { Race, levelTime } from '../src/sim/race.js'; import { ITEMS, WARN, boxSpots } from '../src/sim/powerups.js'; import { keyLap } from '../scripts/keybot.mjs'; import { pack, unpack } from '../src/game/sync.js';
const DT = 1 / 60, TRACKS = ['yas-marina', 'cota', 'monza', 'spa'], tracks = new Map(), load = (id) => { if (!tracks.has(id)) { const T = loadTrack(id); tracks.set(id, [T, loadPit(id, T)]); } return tracks.get(id); };
const HELP = { full: { tc: 2, abs: 1, steer: 2 }, some: { tc: 1, abs: 1, steer: 1 }, none: { tc: 0, abs: 0, steer: 0 } };
// one person-shaped driver alone on the track, with the given help, for secs seconds. hit(fx, t): what power-ups do to the car
function drive(id, help, hit, secs = 150, skill = 0.88) {
  const [T, lane] = load(id), R = new Race(T, lane, [{ name: 'me', human: true, team: lane.teams[0] }], { laps: 50, power: true }), c = R.me, k = c.car; R.startLights(0.5); let spins = 0, off = 0, was = false, slip = 0, v = 0, n = 0;
  for (let t = 0; t < secs; t += DT) { if (R.state === 'race' && !c.pilot) R.takeWheel(c, skill); if (c.pilot) Object.assign(k.assists, HELP[help]); if (R.t > 8) hit?.(c, R, t); R.update(DT, { steer: 0, throttle: 0, brake: 0 }); R.events.length = 0; if (R.t < 8) continue; const yaw = Math.abs(Math.atan2(k.v, Math.max(5, k.u))), sp = yaw > 0.6 || k.u < 0; if (sp && !was) spins++; was = sp; if (!k.onTrack) off += DT; slip = Math.max(slip, yaw); v += k.speed; n++; }
  return { spins, off: +off.toFixed(1), yaw: +slip.toFixed(2), kmh: Math.round((v / n) * 3.6), lap: c.best };
}
const every = (secs, f) => { let next = 10; return (c, R, t) => { if (t >= next) { next = t + secs; f(c, R); } }; };
const slowed = (item) => every(5.3, (c, R) => { c.fx.safe = 0; c.fx.shield = 0; R.power.land(c, item, c); }), given = (item) => every(5.3, (c, R) => { c.item = item; R.power.use(c); });
for (const id of TRACKS) test(`power-ups keep the car drivable at ${id}`, () => {
  for (const help of ['some', 'none']) {
    const base = drive(id, help, null), runs = { boost: drive(id, help, given('boost')), grip: drive(id, help, given('grip')), cut: drive(id, help, slowed('cut')), foam: drive(id, help, slowed('foam')), field: drive(id, help, slowed('field')) };
    console.log(id, help, 'none', JSON.stringify(base)); for (const [k, r] of Object.entries(runs)) { console.log('   ', k, JSON.stringify(r)); assert.ok(r.spins <= base.spins + (help === 'none' ? 1 : 0), `${k}: ${r.spins} spins, ${base.spins} without`); assert.ok(r.off <= base.off + 1.5, `${k}: ${r.off} s off the road, ${base.off} without`); }
    assert.ok(runs.boost.kmh > base.kmh, 'boost is faster'); assert.ok(runs.cut.kmh < base.kmh - 8, 'a power cut is slower');
  }
});
test('there are boxes on every circuit, on the road and well apart', () => { for (const id of TRACKS) { const [T] = load(id), b = boxSpots(T), rows = [...new Set(b.map((q) => q.row))]; assert.ok(rows.length >= 4, `${id}: ${rows.length}`); for (const q of b) { const i = Math.round(q.s / T.step); assert.ok(q.d < T.wl[i] - 1 && q.d > 1 - T.wr[i]); } } });
test('a race with power-ups: AI drivers use them all, everybody finishes, nobody gets stuck', () => {
  const [T, lane] = load('monza'), R = new Race(T, lane, Array.from({ length: 12 }, (_, i) => ({ name: 'D' + i, team: lane.teams[i % lane.teams.length], skill: 0.95 - i * 0.004 })), { laps: 4, seed: 5, power: true }), used = {}, struck = {}; R.startLights(1); let t = 0;
  for (; t < 900 && R.cars.some((c) => c.finish == null && !c.out); t += DT) { R.update(DT, null); for (const e of R.events.splice(0)) { if (e.type === 'used') used[e.item] = (used[e.item] || 0) + 1; if (e.type === 'struck' || e.type === 'blocked') struck[e.type] = (struck[e.type] || 0) + 1; } }
  console.log('used', used, struck, 'out', R.cars.filter((c) => c.out).length, 'time', Math.round(R.order[0].finish)); assert.ok(R.cars.filter((c) => c.out).length <= 1); assert.ok(Object.keys(used).length >= 6, Object.keys(used).join()); assert.ok(struck.struck > 3);
});
test('a shield stops one attack, attacks come with a warning, and nobody is hit twice in a row', () => {
  const [T, lane] = load('monza'), mk = (n) => ({ name: n, team: lane.teams[0], human: n === 'me' }), R = new Race(T, lane, [mk('me'), { ...mk('b'), remote: true }], { laps: 9, power: true }), [a, b] = R.cars; R.startLights(0.1); while (R.t < 6) R.update(DT, { steer: 0, throttle: 0.3, brake: 0 }); R.events.length = 0; const run = (s) => { for (let t = 0; t < s; t += DT) R.update(DT, { steer: 0, throttle: 0, brake: 0 }); return R.events.splice(0).map((e) => e.type); };
  a.fx.shield = 9; R.power.got({ k: 'use', c: b.i, it: 'cut', to: [a.i] }); assert.ok(run(WARN - 0.2).includes('warn')); assert.equal(a.fx.shield > 0, true); assert.ok(run(0.5).includes('blocked')); assert.equal(a.fx.shield, 0); R.power.got({ k: 'use', c: b.i, it: 'cut', to: [a.i] }); assert.ok(!run(2).includes('struck')); a.fx.safe = 0; R.power.got({ k: 'use', c: b.i, it: 'cut', to: [a.i] }); assert.ok(run(2).includes('struck')); assert.ok(a.fx.hold > 0);
  const q = pack(a, 0); unpack(b, q, 1); assert.equal(b.show & 8, 8); run(6); assert.equal(a.fx.hold, 0);
});
// Keys are only ever fully on or off, 12 decisions a second: the roughest hands there are.
test('a keyboard driver copes with every effect', () => {
  const beat = (on, off) => (car, t) => { if (t < 8) return; const a = t % 6 < 3.5; Object.assign(car, a ? on : off); };
  for (const id of TRACKS) { const [T] = load(id), o = { scale: 0.8, seconds: 290 }, base = keyLap(T, o), runs = { boost: keyLap(T, { ...o, hit: beat({ push: 6.5 }, { push: 0 }) }), behind: keyLap(T, { ...o, hit: (c) => { c.push = 2.6; } }), slowed: keyLap(T, { ...o, hit: beat({ hold: 1, holdTo: 38 }, { hold: 0 }) }), grip: keyLap(T, { ...o, hit: beat({ gripScale: 1.16 }, { gripScale: 1 }) }) };
    for (const [k, r] of Object.entries({ none: base, ...runs })) { console.log(id, k, `lap ${r.lap?.toFixed(1)}, spinning ${r.spin.toFixed(2)} s, off ${r.off.toFixed(1)} s, hits ${r.hits}`); assert.ok(r.lap, `${id} ${k} no lap`); assert.ok(r.spin <= base.spin + 0.05, `${id} ${k} spins`); assert.ok(r.off <= base.off + 2, `${id} ${k} off ${r.off}`); assert.ok(r.hits <= base.hits, `${id} ${k} hits`); } }
});
