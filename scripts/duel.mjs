// How well one AI driver races one other car. node scripts/duel.mjs <track id> [level] [aggression]
// alone: its lap. chased: its lap with a car glued to its gearbox (what defending costs it). behind: its lap stuck behind an equal car.
// hunts: seconds it needs to pass a car that is 1, 2 or 4 % slower. passed: how far back it is a lap after a faster car went by.
import { readFileSync } from 'node:fs'; import { loadTrack, loadPit } from './load-track.mjs'; import { Race, fieldSkill } from '../src/sim/race.js';
const only = process.env.ONLY; // one of chased, behind, hunts, to run parts side by side
const [id = 'cota', level = 88, aggression = 0.5] = process.argv.slice(2).map((v, i) => (i ? +v : v)), T = loadTrack(id), lane = loadPit(id, T), N = T.length, table = JSON.parse(readFileSync(new URL(`../public/tracks/${id}/ai.json`, import.meta.url))).laps;
const skill = (l) => fieldSkill(table, l, 0), bot = (l, o = {}) => ({ name: 'L' + l, team: 'McLaren', skill: skill(l), aggression, mistakes: 0, tyre: 'M', ...o });
const race = (cars, seed) => { const R = new Race(T, lane, cars, { laps: 9, seed, strategy: false }); R.state = 'race'; R.rolling = true; return R; };
const roll = (R, gap) => R.cars.forEach((c, k) => R.moveTo(c, 200 - gap * k, T.line[0], T.speed[Math.round(200 / T.step)] * 0.8)); // already moving, one behind the other
const run = (R, until, each) => { while (R.t < until) { R.update(1 / 60, null); R.events.length = 0; if (each?.() === false) break; } };
const lapOf = (c, k = 1) => c.times[k], mean = (a) => a.reduce((x, y) => x + y, 0) / a.length, seeds = [1, 2, 3];
const out = {}, part = (k, f) => { if (!only || only === k) f(); };
part('chased', () => { out.alone = +mean(seeds.map((s) => { const R = race([bot(level)], s); roll(R, 0); run(R, 400, () => R.cars[0].times.length < 2); return lapOf(R.cars[0]); })).toFixed(2); });
// the chaser has no body and no wish of its own: it is always 9 m behind, on the same piece of road
part('chased', () => { out.chased = +mean(seeds.map((s) => { const R = race([bot(level), bot(level, { remote: true })], s), [a, b] = R.cars; roll(R, 9); b.ghosted = 0; R.noContact = true; run(R, 400, () => { b.prog = a.prog - 9; const q = ((b.prog % N) + N) % N, i = Math.round(q / T.step) % T.n, o = T.posAt(q, a.car.loc.d); Object.assign(b.car, { x: o.x, y: o.y, u: a.car.u + 1.5, v: 0, hd: a.car.hd }); b.car.loc.i = i; b.car.loc.d = a.car.loc.d; b.car.loc.s = q; return a.times.length < 2; }); return lapOf(a); })).toFixed(2); });
const hunt = (slower) => seeds.map((s) => { const R = race([bot(level - slower * 5), bot(level)], s), [a, b] = R.cars; roll(R, 25); let at = null; run(R, 260, () => { if (b.prog > a.prog + 6) { at = R.t; return false; } }); return at == null ? '-' : Math.round(at); });
part('behind', () => { out.behind = seeds.map((s) => { const R = race([bot(level), bot(level)], s), [a, b] = R.cars; roll(R, 25); run(R, 260, () => b.times.length < 2); return +(lapOf(b) ?? 999).toFixed(2); }); });
part('hunts', () => { for (const k of [1, 2, 4, 8]) out[`hunts ${k}%`] = hunt(k); });
console.log(id, `level ${level} aggression ${aggression}`, only || '', out);
