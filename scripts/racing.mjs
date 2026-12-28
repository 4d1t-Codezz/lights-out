// How lively and how clean the AI's racing is. node scripts/racing.mjs <id> [level] [aggression] [mistakes] [laps]
// Counts on-track passes (not in the pits, not in the first 15 s), contacts, spins and retirements, with the grid in mixed order.
import { readFileSync } from 'node:fs'; import { loadTrack, loadPit } from './load-track.mjs'; import { Race, fieldSkill } from '../src/sim/race.js';
const [id = 'monza', level = 90, aggression = 0.5, mistakes = 0.3, laps = 4] = process.argv.slice(2).map((v, i) => (i ? +v : v)), T = loadTrack(id), lane = loadPit(id, T), table = JSON.parse(readFileSync(new URL(`../public/tracks/${id}/ai.json`, import.meta.url))).laps, sum = { passes: 0, contacts: 0, hard: 0, spins: 0, out: 0 }; const best = [], where = {}; const t0 = performance.now(); let steps = 0;
for (const seed of process.env.SEED ? [+process.env.SEED] : [1, 2]) {
  let r = seed * 77; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, order = Array.from({ length: 20 }, (_, i) => ({ i, o: i + rnd() * 10 })).sort((a, b) => a.o - b.o).map((x) => x.i);
  const R = new Race(T, lane, order.map((i) => ({ name: 'D' + (i + 1), team: lane.teams[i % 11], skill: fieldSkill(table, level, i), aggression, mistakes })), { laps, seed, strategy: false }); R.startLights(); let ahead = null;
  while (R.t < laps * 160 && R.cars.some((c) => c.finish == null && !c.out)) { R.update(1 / 60, null); steps++;
    for (const e of R.events) { if (e.type === 'contact') { sum.contacts++; if (e.v > 4) { sum.hard++; const k = Math.round(e.a.car.lapS / 50) * 50; where[k] = (where[k] || 0) + 1; if (R.t > 40) sum.later = (sum.later || 0) + 1; } } if (e.type === 'retired') sum.out++; } R.events.length = 0;
    for (const c of R.cars) { if (c.lost && !c.was) sum.spins++; c.was = c.lost; }
    if (Math.round(R.t * 60) % 60 === 0) { const now = new Map(R.cars.map((c) => [c, c.prog])); if (ahead && R.t > 15) for (const a of R.cars) for (const b of R.cars) if (a !== b && a.finish == null && b.finish == null && ahead.get(a) < ahead.get(b) - 1 && now.get(a) > now.get(b) + 1) sum.passes++; if (!ahead) ahead = now; else for (const a of R.cars) ahead.set(a, now.get(a)); } }
  best.push(...R.cars.map((c) => c.best)); }
best.sort((a, b) => a - b); console.log(id, `level ${level} aggr ${aggression}`, JSON.stringify(sum), 'best', best[0]?.toFixed(2), 'median', best[best.length >> 1]?.toFixed(2), 'worst', best.at(-1)?.toFixed(2), 'ms/frame', ((performance.now() - t0) / steps).toFixed(2), JSON.stringify(where));
