// The racing line is shaped by trying thousands of small changes. liveLap works out only the stretch a change affects, and must agree with the whole lap worked out afresh.
import test from 'node:test'; import assert from 'node:assert/strict'; import { loadTrack } from '../scripts/load-track.mjs'; import { speedProfile, liveLap } from '../src/sim/profile.js';
const rnd = ((s) => () => ((s = (s * 16807) % 2147483647) / 2147483647))(7);
for (const id of ['spa', 'red-bull-ring']) test(`trying changes one at a time gives the lap time of a full calculation (${id})`, () => {
  const T = loadTrack(id), n = T.n, plan = new Float32Array(n).fill(0.45); T.buildLine(); const live = liveLap(T, { plan }); assert.ok(Math.abs(live.t - speedProfile(T, { plan }).t) < 1e-6);
  for (let k = 0; k < 60; k++) { const c = k ? Math.floor(rnd() * n) : 3, R = 4 + Math.floor(rnd() * 30), amp = (rnd() - 0.5) * 1.6, before = live.t, was = T.line.slice(); // the first change reaches across the finish line
    for (let q = -R; q <= R; q++) T.line[(c + q + n) % n] += amp * Math.cos((q / (R + 1)) * Math.PI / 2) ** 2; live.change(c - R, 2 * R + 1);
    const k1 = T.rl.k.slice(), fresh = loadTrack(id); fresh.line.set(T.line); fresh.buildLine(); const full = speedProfile(fresh, { plan }); assert.ok(Math.abs(live.t - full.t) < 1e-6, `change ${k} at ${c}: ${live.t} against ${full.t}`); assert.deepEqual(k1, fresh.rl.k);
    if (k % 2) { T.line.set(was); live.undo(); assert.ok(Math.abs(live.t - before) < 1e-9); } }
  const end = speedProfile(T, { plan }); assert.ok(Math.abs(live.t - end.t) < 1e-6, 'nothing drifts after many changes');
});
