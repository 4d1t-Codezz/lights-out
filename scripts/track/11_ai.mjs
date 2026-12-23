// How fast the AI laps a track at each skill level, for qualifying. node scripts/track/11_ai.mjs yas-marina
import { writeFileSync } from 'node:fs'; import { loadTrack, loadPit } from '../load-track.mjs'; import { Race } from '../../src/sim/race.js'; import { quickSpot } from '../lap.mjs';
const id = process.argv[2], T = loadTrack(id), lane = loadPit(id, T), laps = [0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.94, 0.97, 1].map((skill) => {
  const { s } = quickSpot(T, T.speed, T.length - 1400, T.length - 150), i = Math.round(s / T.step) % T.n, R = new Race(T, lane, [{ name: 'A', code: 'A', team: 'McLaren', human: true, tyre: 'S' }], { open: true, flying: true, fuel: 8, wear: 0.25, start: { s, d: T.line[i], v: T.speed[i] * 0.9 } });
  R.takeWheel(R.me, skill); R.me.pilot.moodT = 1e9; let off = 0; for (let k = 0; k < 18000 && R.me.times.length < 2; k++) { R.update(1 / 60, {}); if (!R.me.car.onTrack) off++; } if (off) console.log('off the track', skill, off / 60); return [skill, +R.me.times[1].toFixed(3)]; });
writeFileSync(new URL(`../../public/tracks/${id}/ai.json`, import.meta.url), JSON.stringify({ laps })); console.log(laps);
