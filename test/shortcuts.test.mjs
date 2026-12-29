import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import zlib from 'node:zlib'; import { Track } from '../src/sim/track.js';
const NEAR = 35, APART = 250; // m between two roads that must have a wall between them, and how far apart along the lap they have to be. Wider ground is run-off, open at the real circuits too
const HOLD = 0.9; // m: half a car

for (const id of fs.readdirSync('public/tracks').filter((d) => fs.existsSync(`public/tracks/${d}/track.json`))) test(`${id}: no car can cross over to another part of the lap`, () => {
  const T = new Track(JSON.parse(fs.readFileSync(`public/tracks/${id}/track.json`)), new Uint8Array(zlib.gunzipSync(fs.readFileSync(`public/tracks/${id}/ground.bin`)))), o = {}, open = [];
  for (let i = 0; i < T.n; i += 2) for (let k = i + 2; k < T.n; k += 2) {
    const dx = T.x[k] - T.x[i], dy = T.y[k] - T.y[i], l = Math.hypot(dx, dy), along = Math.min((k - i) * T.step, T.length - (k - i) * T.step); if (l > NEAR || along < APART || T.onDeck(i * T.step) || T.onDeck(k * T.step)) continue;
    let least = Infinity; for (let q = 0; q <= l && least >= HOLD; q += 0.25) least = Math.min(least, T.wall(T.x[i] + (dx * q) / l, T.y[i] + (dy * q) / l, o).d); if (least >= HOLD) open.push(`${Math.round(i * T.step)} to ${Math.round(k * T.step)} m`);
  }
  assert.equal(open.length, 0, `open between ${open.slice(0, 3).join(', ')} and ${open.length} places in all`);
});
