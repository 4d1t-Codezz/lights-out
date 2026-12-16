// Online cars under a bad connection: 90 ms each way, up to 60 ms jitter, 5% of messages lost. Host drives 6 AI cars; a second computer only sees the messages.
import test from 'node:test'; import assert from 'node:assert/strict'; import { loadTrack, loadPit } from '../scripts/load-track.mjs'; import { Race } from '../src/sim/race.js'; import { Clock, follow, pack, rateFor, unpack } from '../src/game/sync.js';
const T = loadTrack('yas-marina'), lane = loadPit('yas-marina', T), DT = 1 / 60;
function run({ delay, jitter, loss, secs, cut = null, rate = 20 }) {
  let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, es = (remote) => Array.from({ length: 6 }, (_, i) => ({ name: 'D' + i, team: lane.teams[i], skill: 0.95 - i * 0.004, remote, owner: 'h' }));
  const A = new Race(T, lane, es(false), { laps: 9, seed: 3, strategy: false }), B = new Race(T, lane, es(true), { laps: 9, seed: 3, strategy: false }); for (const R of [A, B]) { R.startLights(1); } const wire = [], err = [], step = []; let acc = 0, was = null;
  for (let t = 0; t < secs; t += DT) {
    A.update(DT, null); acc += DT; if (acc > 1 / rate) { acc -= 1 / rate; const m = { t: t + DT, c: A.cars.map(pack) }; if (rnd() > loss && !(cut && t > cut[0] && t < cut[1])) wire.push([t + delay + rnd() * jitter, m]); }
    for (let k = wire.length; k--;) if (wire[k][0] <= t) { const [[, m]] = wire.splice(k, 1); for (const q of m.c) unpack(B.cars[q[0]], q, m.t); }
    for (const c of B.cars) follow(c, t + DT, DT, T, lane); if (t < 8) continue;
    err.push(...B.cars.map((c, i) => Math.hypot(c.car.x - A.cars[i].car.x, c.car.y - A.cars[i].car.y)));
    const p = B.cars.map((c) => [c.car.x, c.car.y]); if (was) step.push(...B.cars.map((c, i) => Math.hypot(p[i][0] - was[i][0], p[i][1] - was[i][1]) - Math.max(0.2, A.cars[i].car.speed) * DT)); was = p;
  }
  err.sort((a, b) => a - b); step.sort((a, b) => a - b); return { mid: err[err.length >> 1], p95: err[Math.floor(err.length * 0.95)], worst: err.at(-1), jump: Math.max(-step[Math.floor(step.length * 0.002)], step[Math.floor(step.length * 0.998)]) };
}
test('cars stay where they should be with lag, jitter and loss', () => { const q = run({ delay: 0.09, jitter: 0.06, loss: 0.05, secs: 60 }); console.log('lag', q); assert.ok(q.mid < 0.3, `middle error ${q.mid}`); assert.ok(q.p95 < 1.5, `95% error ${q.p95}`); assert.ok(q.jump < 0.35, `jump ${q.jump}`); });
test('a 1.5 s dropout keeps cars on the road and recovers', () => { const q = run({ delay: 0.06, jitter: 0.03, loss: 0, secs: 40, cut: [20, 21.5], rate: 12 }); console.log('dropout', q); assert.ok(q.mid < 0.3 && q.worst < 60); });
test('the clock finds the host time through uneven lag', () => { const c = new Clock(), off = 123.4; let r = 5; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let k = 0; k < 12; k++) { const sent = k * 0.2, up = 0.04 + rnd() * 0.06, down = 0.04 + rnd() * 0.06; c.reply(sent, sent + up + off, sent + up + down); c.step(0.2); } assert.ok(Math.abs(c.offset - off) < 0.03, String(c.offset - off)); assert.equal(rateFor(2), 20); assert.equal(rateFor(8), 10); });
