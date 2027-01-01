// Fun Mode: the wild power-ups. They may turn a race upside down, but a race must always stay a race that counts laps and ends, on every computer alike.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { loadTrack, loadPit } from '../scripts/load-track.mjs'; import { Race } from '../src/sim/race.js'; import { ITEMS, WARN, boxSpots } from '../src/sim/powerups.js'; import { pack, unpack } from '../src/game/sync.js'; import { keyLap } from '../scripts/keybot.mjs';
const DT = 1 / 60, T = loadTrack('monza'), lane = loadPit('monza', T), WILD = Object.keys(ITEMS).filter((k) => ITEMS[k].wild), still = { steer: 0, throttle: 0, brake: 0 };
const field = (n, o = {}, each = () => ({})) => { const R = new Race(T, lane, Array.from({ length: n }, (_, i) => ({ name: 'D' + i, team: lane.teams[i % lane.teams.length], skill: 0.95 - i * 0.004, ...each(i) })), { laps: 4, seed: 5, power: 2, ...o }); R.startLights(1); return R; };
const run = (R, secs, seen) => { for (let t = 0; t < secs; t += DT) { R.update(DT, still); for (const e of R.events.splice(0)) seen?.(e); } };
const quiet = (R) => { R.power.boxes = []; for (const c of R.cars) c.item = null; };
const give = (R, c, item) => { c.item = item; return R.power.use(c); };

test('swap trades places with the leader', () => {
  const R = field(6); quiet(R); run(R, 25); const last = R.order[5]; give(R, last, 'swap'); let traded = 0; const count = (e) => { if (e.type === 'traded') traded++; }; run(R, WARN - 0.1, count); assert.equal(traded, 0, 'the warning comes first');
  const first = R.order[0], was = [first.prog, last.prog], place = last.pos; run(R, 0.4, count); // the places at the moment it strikes: cars also pass each other during the warning
  assert.equal(traded, 1); assert.equal(last.pos, 1); assert.ok(place >= 5); assert.equal(first.pos, place); assert.ok(last.prog > was[0] && first.prog > was[1] && first.prog < was[0]); assert.ok(last.car.speed > 10, 'keeps moving'); run(R, 12); assert.ok(!last.out && !first.out);
});
test('a shield stops a swap, and the leader holding one gets a push instead', () => {
  const R = field(4); quiet(R); run(R, 20); const [a, , , d] = R.order; a.fx.shield = 9; give(R, d, 'swap'); const seen = []; run(R, WARN + 0.3, (e) => seen.push(e.type)); assert.ok(seen.includes('blocked') && !seen.includes('traded')); assert.ok(!a.mixed && !d.mixed, 'nobody moved');
  const lead = R.order[0]; give(R, lead, 'swap'); assert.ok(lead.fx.boost > 0);
});
test('upside down turns the whole order round', () => { const R = field(6); quiet(R); run(R, 25);
  // first pairs up with last and so on when the item is used, and each pair trades the places it holds when it strikes: cars also pass each other during the warning
  const mate = new Map(R.order.map((c, i) => [c, R.order[5 - i]])); give(R, R.order[5], 'flip'); let place, traded = 0; for (let i = 0; i < (WARN + 0.5) / DT && !traded; i++) { place = new Map(R.order.map((c) => [c, c.pos])); run(R, DT / 2, (e) => { if (e.type === 'traded') traded++; }); }
  run(R, DT / 2); assert.equal(traded, 3); /* one more step, which sorts the cars again */ for (const [c, m] of mate) assert.equal(c.pos, place.get(m), `${c.name} takes the place of ${m.name}`); assert.ok(R.order[0].pos === 1 && place.get(R.order[0]) >= 5, 'one of the last two now leads');
});
test('a swap across the line keeps the laps right, and the mixed lap is nobody\'s best', () => {
  const R = field(3); quiet(R); run(R, 60); const [a, , c] = R.order, laps = [a, c].map((q) => q.lap); a.prog += T.length; a.lap++; give(R, c, 'swap'); run(R, WARN + 0.2); assert.equal(c.lap, laps[0] + 1); assert.equal(a.lap, laps[1]); const best = c.best; let lap = 0; run(R, 100, (e) => { if (e.type === 'lap' && e.c === c && !lap) { lap = 1; assert.equal(c.best, best); } }); assert.ok(lap);
});
test('the wing breaker takes the front wing off for a while, then it is back', () => { const R = field(3); quiet(R); run(R, 20); const [, b, c] = R.order; give(R, c, 'wreck'); run(R, WARN + 0.2); assert.equal(b.car.parts.front, 1); run(R, ITEMS.wreck.secs + 0.5); assert.ok(b.car.parts.front < 1 && !b.out); });
test('a wrecking ball shoves the other car and stays whole', () => {
  const hit = (ball) => { const R = field(2, { strategy: false }, (i) => ({ human: i === 0, remote: i === 1 })), [a, b] = R.cars; quiet(R); run(R, 8); b.remote = false; b.ai = null; b.human = true; b.pilot = null; for (const [c, s, v] of [[a, 900, 60], [b, 908, 42]]) { c.car.reset(s, 0, v); c.last = s; c.prog = s; } if (ball) give(R, a, 'ram'); run(R, 0.6); return [a.car.speed, b.car.speed, a.car.damage]; };
  const [v0, w0, d0] = hit(false), [v1, w1, d1] = hit(true); assert.ok(w1 > w0 + 2, `${w1.toFixed(1)} against ${w0.toFixed(1)} m/s`); assert.ok(v1 > v0, 'the ball keeps its speed'); assert.ok(d0 > 0); assert.equal(d1, 0);
});
test('a rocket is quicker than a boost and oil takes the grip away for a moment', () => {
  const go = (it) => { const R = field(2); quiet(R); run(R, 20); const c = R.order[0]; c.car.reset(300, T.line[Math.round(300 / T.step)], 60); c.last = 300; give(R, c, it); run(R, 2.5); return c.car.speed; }; assert.ok(go('rocket') > go('boost') + 3);
  const R = field(2); quiet(R); run(R, 20); const c = R.order[1]; R.power.land(c, 'oil', R.order[0]); run(R, DT); assert.ok(c.car.gripScale < 0.7); run(R, ITEMS.oil.secs + 0.1); assert.equal(c.car.gripScale, 1);
});
test('a swap between two computers ends the same on both', () => {
  const each = (mine) => (i) => ({ human: i === mine, remote: i !== mine, owner: 'p' + i }), A = field(2, {}, each(0)), B = field(2, {}, each(1)), all = [A, B]; let post = []; all.forEach((R, k) => { quiet(R); R.power.tell = (e) => post.push([1 - k, JSON.parse(JSON.stringify(e))]); });
  const both = (secs) => { for (let t = 0; t < secs; t += DT) { all.forEach((R) => { R.update(DT, { steer: 0, throttle: 0.4, brake: 0 }); R.events.length = 0; }); all.forEach((R, k) => { const c = R.cars[k], o = all[1 - k].cars[k]; o.prog = c.prog; o.car.loc.s = c.car.loc.s; o.car.loc.d = c.car.loc.d; o.car.u = c.car.u; }); for (const [k, e] of post.splice(0)) all[k].power.got(e); } };
  both(8); A.cars[0].prog += 400; A.cars[0].car.reset(400, 0, 30); A.cars[0].last = 400; both(0.1); const was = [A.cars[0].prog, B.cars[1].prog]; assert.ok(was[0] > was[1] + 300); give(B, B.cars[1], 'swap'); both(WARN + 0.5); assert.ok(B.cars[1].prog > A.cars[0].prog + 200, 'swapped'); assert.equal(A.order[0].i, 1); assert.equal(B.order[0].i, 1);
});
test('what a car is using shows on the other computers', () => { const R = field(2, {}, (i) => ({ human: !i, remote: !!i })), [a, b] = R.cars; quiet(R); run(R, 8); give(R, a, 'ram'); unpack(b, pack(a, 0), 1); assert.ok(b.show & 16); assert.ok(b.car.heft > 1, 'and it is as heavy there'); });
test('normal power-ups stay as they were, and Fun Mode has more boxes', () => { const R = field(8, { power: true }), got = new Set(); run(R, 30); for (let k = 0; k < 3000; k++) got.add(R.power.draw(R.cars[k % 8])); for (const k of WILD) assert.ok(!got.has(k), k); assert.ok(field(2).power.boxes.length > R.power.boxes.length); assert.ok(boxSpots(T).length === R.power.boxes.length); });
for (const seed of [3, 9]) test(`a whole race of chaos ends for everybody (${seed})`, () => {
  const R = field(9, { seed, laps: 3 }), used = {}, sure = [[50, 'flip'], [120, 'swap']]; let t = 0, traded = 0; // luck alone may draw hardly any trades, and differs between computers, so the last car is handed one of each
  for (; t < 900 && R.cars.some((c) => c.finish == null && !c.out); t += DT) {
    if (sure.length && t > sure[0][0] && give(R, R.order.findLast((c) => !c.out && c.finish == null), sure[0][1])) sure.shift(); R.update(DT, null); for (const e of R.events.splice(0)) { if (e.type === 'used') used[e.item] = (used[e.item] || 0) + 1; if (e.type === 'traded') traded++; }
  }
  console.log('chaos', seed, used, 'traded', traded, 'out', R.cars.filter((c) => c.out).length); assert.ok(R.cars.every((c) => c.finish != null), 'nobody is knocked out for good'); assert.ok(WILD.filter((k) => used[k]).length >= 5, Object.keys(used).join()); assert.equal(sure.length, 0, 'both were used'); assert.ok(used.flip && used.swap); assert.ok(traded > 1);
});
test('in Fun Mode a person gets the easy car, the AI and every other race the normal one', () => {
  const one = (power) => field(3, { power }, (i) => ({ human: i === 1 })).cars.map((c) => c.car.easy); assert.deepEqual(one(2), [false, true, false]); for (const power of [false, 1, true]) assert.ok(!one(power).some(Boolean), `power-ups ${power}`);
});
test('whoever enters bends too fast, with slow hands, stays on the road in the easy car', () => {
  // one lap says little: a hair more speed moves it by seconds. Five circuits at three speeds each settle it
  let normal = 0, easy = 0, spin = 0; for (const id of ['cota', 'suzuka', 'monza', 'spa', 'silverstone']) { const t = loadTrack(id); for (const scale of [0.997, 1, 1.003]) { const o = { scale, hz: 8, seconds: 100 }; normal += keyLap(t, o).off; const r = keyLap(t, { ...o, assists: { tc: 2, steer: 2 }, hit: (c) => { c.easy = true; } }); easy += r.off; spin += r.spin; } }
  assert.ok(easy < normal / 3, `${easy.toFixed(1)} s off the road against ${normal.toFixed(1)}`); assert.ok(spin < 0.5, `spinning for ${spin.toFixed(1)} s`);
});
test('a knock does the easy car little harm, and a rescue mends it', () => {
  const [R, N] = [2, 0].map((power) => field(2, { power }, (i) => ({ human: i === 0 }))); for (const q of [R, N]) { run(q, 8); q.me.car.repair(); q.me.car.impact(2.5, 0.5, 0.3); } const [a, b] = [R.me.car, N.me.car]; assert.ok(a.damage < b.damage / 2 && a.parts.front < b.parts.front, `${a.damage} against ${b.damage}`);
  for (const q of [R, N]) q.recover(q.me); assert.equal(a.damage + a.parts.front, 0); assert.ok(b.parts.front > 0, 'in a normal race the wing stays broken');
});
