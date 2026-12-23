// The wings lie flat only inside a zone, and stand up again in a bend that needs the downforce, in the car and in the lap planner alike.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
import { Track } from '../src/sim/track.js'; import { speedProfile } from '../src/sim/profile.js'; import { CAR as P } from '../src/sim/params.js';
const load = (id) => JSON.parse(readFileSync(new URL(`../public/tracks/${id}/track.json`, import.meta.url)));
const config = (id) => JSON.parse(readFileSync(new URL(`../scripts/track/circuits/${id}.json`, import.meta.url)));

test('a zone right round the lap makes the straights faster and no bend slower', () => {
  const none = new Track({ ...load('barcelona'), modes: [] }), all = new Track({ ...load('barcelona'), modes: [[0, 1e5]] }), a = speedProfile(none), b = speedProfile(all);
  assert.ok(b.t < a.t - 0.2, `${a.t.toFixed(2)} s without, ${b.t.toFixed(2)} s with`);
  const R = none.rl; let checked = 0; for (let i = 0; i < none.n; i++) if (Math.abs(R.k[i]) * a.v[i] ** 2 > P.aero.shutAt + 1) { checked++; assert.ok(b.v[i] > a.v[i] - 0.3, `${(i * none.step).toFixed(0)} m: ${(a.v[i] * 3.6).toFixed(0)} km/h, ${(b.v[i] * 3.6).toFixed(0)} with the zone`); }
  assert.ok(checked > 200);
});

test('the built circuits have the zones their configs give', () => {
  for (const id of readdirSync(new URL('../public/tracks/', import.meta.url))) { let c; try { c = config(id); } catch { continue; } if (c.straightMode) assert.deepEqual(load(id).modes, c.straightMode, id); }
});
