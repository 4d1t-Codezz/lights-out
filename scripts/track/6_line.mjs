// Offline: shapes the racing line for lap time with the game's own car model, then plans the hybrid deployment.
// Patches public/tracks/<id>/track.json (line, plan, speed).   node scripts/track/6_line.mjs yas-marina
import fs from 'node:fs'; import { loadTrack, loadReal } from '../load-track.mjs'; import { speedProfile, liveLap, planDeployment } from '../../src/sim/profile.js'; import { learn } from '../learn.mjs'; import { CAR as P } from '../../src/sim/params.js';
const id = process.argv[2], f = new URL(`../../public/tracks/${id}/track.json`, import.meta.url), j = JSON.parse(fs.readFileSync(f)), T = loadTrack(id), n = T.n, h = T.step; const keep = process.argv.includes('--keep-line'); if (!keep) { if (j.baseLine) T.line.set(j.baseLine); else j.baseLine = j.line; T.buildLine(); }
const hi = T.wl.map((w, i) => w - (T.kerbL[i] > 0 ? 0.75 : 1.1)), lo = T.wr.map((w, i) => -(w - (T.kerbR[i] > 0 ? 0.75 : 1.1))); const plan0 = new Float32Array(n).fill(0.45);
const live = liveLap(T, { plan: plan0, quali: true }), cost = () => { const k = T.rl.k; let r = 0, q = 0; for (let i = 0; i < n; i++) { const d = k[(i + 2) % n] - k[i]; r += d * d; const e = k[(i + 1) % n] - 2 * k[i] + k[(i + n - 1) % n]; q += e * e; } return live.t + r * 260 + q * 1200; };
let best = cost(); console.log('start', speedProfile(T, { plan: plan0, quali: true }).t.toFixed(3)); const t0 = Date.now();
if (!keep) for (const [width, amp, sweeps] of [[44, 0.8, 6], [30, 0.5, 8], [20, 0.3, 8], [34, 0.2, 6], [14, 0.12, 6]]) for (let sw = 0; sw < sweeps; sw++) { let won = 0; const sp = Math.max(2, Math.round(width / h / 2)), ph = (sw * 3) % sp, R = Math.round((width * 1.6) / h);
  for (let c = ph; c < n; c += sp) for (const sg of [1, -1]) { for (let rep = 0; rep < 3; rep++) { const old = []; for (let q = -R; q <= R; q++) { const i = (c + q + n) % n, w = Math.cos((q / (R + 1)) * Math.PI / 2) ** 2; old.push(T.line[i]); T.line[i] = Math.max(lo[i], Math.min(hi[i], T.line[i] + sg * amp * w)); } live.change(c - R, 2 * R + 1); const t = cost(); if (t < best - 1e-5) { won += best - t; best = t; } else { for (let q = -R, z = 0; q <= R; q++) T.line[(c + q + n) % n] = old[z++]; live.undo(); break; } } }
  if (won < 0.002) break; }
T.buildLine(); console.log('line optimised', speedProfile(T, { plan: plan0, quali: true }).t.toFixed(3), 's in', ((Date.now() - t0) / 1000).toFixed(0), 's');
const cfg = JSON.parse(fs.readFileSync(new URL(`./circuits/${id}.json`, import.meta.url)));
const r = (a, p) => [...a].map((v) => +v.toFixed(p)); j.line = r(T.line, 3); T.line.set(j.line); T.buildLine();
const tops = loadReal(id).laps.slice(0, 12).map((l) => Math.max(...l.v)).sort((x, y) => x - y), until = tops[tops.length >> 1] - 5; // km/h: the power fades from here, so the car tops out where the real ones do
const held = new Float32Array(n).fill(1); for (const [a, b, k] of cfg.careful || []) for (let i = Math.round(a / h); i <= Math.round(b / h); i++) held[i % n] *= k; // corners real drivers take well under this car model's limit: [from, to, factor]
const race = planDeployment(T, { log: console.log, until, corner: held }), quali = planDeployment(T, { quali: true, drawdown: 3.8, until, corner: held, log: console.log }); j.plan = r(race.plan, 2); j.planQ = r(quali.plan, 2);
// the test driver then learns how much of the theoretical limit it can really use in each corner
const driven = learn(T, { plan: Float32Array.from(j.planQ), laps: 60, quali: true }); if (!driven) throw new Error('no clean lap'); console.log('driven lap', driven.r.t.toFixed(2), driven.r.sec.map((v) => v.toFixed(2)).join(' '));
if (cfg.careful) { driven.c = driven.c.map((c, i) => c * held[i]); driven.p = speedProfile(T, { plan: Float32Array.from(j.planQ), corner: driven.c, quali: true }); }
j.corner = r(driven.c, 3); j.speed = r(driven.p.v, 2); fs.writeFileSync(f, JSON.stringify(j));
