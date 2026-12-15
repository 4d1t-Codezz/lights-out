// Runs a whole race without graphics and reports what happened. node scripts/race.mjs [cars] [laps] [skill]
import { loadTrack, loadPit } from './load-track.mjs'; import { Race } from '../src/sim/race.js';
const [n = 20, laps = 4, skill = 0.95, seed = 1] = process.argv.slice(2).map(Number), ID = process.env.TRACK || 'yas-marina', T = loadTrack(ID), lane = loadPit(ID, T), tm = lane.teams;
const R = new Race(T, lane, Array.from({ length: n }, (_, i) => ({ name: 'D' + (i + 1), team: tm[i % tm.length], skill: skill * (1 - 0.0016 * i) })), { laps, seed }); R.startLights();
let hits = 0, big = 0, worst = 0, steps = 0, maxStep = 0; const t0 = performance.now(), log = [], pits = {}; const start = [...R.order];
while (R.t < laps * 130 && R.cars.some((c) => c.finish == null && !c.out)) {
  const a = performance.now(); R.update(1 / 60, null); const d = performance.now() - a; maxStep = Math.max(maxStep, d); steps++;
  for (const e of R.events) { if (e.type === 'contact') { hits++; if (e.v > 4) { big++; log.push(`${R.t.toFixed(1)} hit ${e.a.name} ${e.b.name} ${e.v.toFixed(1)} m/s at s ${e.a.car.lapS.toFixed(0)}`); } worst = Math.max(worst, e.v); } if (['pitin', 'pitgo', 'pitout', 'retired', 'jump'].includes(e.type)) log.push(`${R.t.toFixed(1)} ${e.type} ${e.c.name} ${e.time?.toFixed(2) ?? ''} s ${e.c.car.lapS.toFixed(0)}`); } R.events.length = 0;
}
console.log(log.slice(0, 60).join('\n')); const ms = performance.now() - t0; console.log({ cars: n, contacts: hits, over4ms: big, worst: worst.toFixed(1), msPerFrame: (ms / steps).toFixed(2), maxFrame: maxStep.toFixed(1), raceTime: R.t.toFixed(1) });
for (const c of R.order) console.log(String(c.pos).padStart(2), c.name.padEnd(4), 'from', c.i + 1, c.team.padEnd(16), 'stops', c.stops, 'best', c.best?.toFixed(2), 'finish', c.finish?.toFixed(1), c.out ? 'OUT' : '', 'dmg', c.car.damage.toFixed(2), 'wear', c.car.w[2].wear.toFixed(2), c.car.compound);
