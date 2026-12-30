// The land around a circuit (scripts/track/15_land.py) must meet the road, meet itself where near and far join, and leave the lap alone.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const ids = fs.readdirSync('public/tracks').filter((id) => fs.existsSync(`public/tracks/${id}/land.bin`)); assert.ok(ids.length);
const { farLand, levelLane, nearLand } = await import('../src/world/land.js'); const { loadPit, loadTrack } = await import('../scripts/load-track.mjs');
for (const id of ids) test(`${id}: the ground meets the road, and the near and far land meet`, () => {
  const d = `public/tracks/${id}/`, i16 = (f) => { const b = fs.readFileSync(d + f); return new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); }, j = JSON.parse(fs.readFileSync(d + 'track.json')), t = j.terrain, far = farLand(j, i16('land.bin')), near = nearLand(j, i16('terrain.bin'), far); let worst = 0;
  const hidden = (s) => [...(j.tunnels || []).map(([a, b]) => [a - 20, b + 20]), ...(j.crossings || []).flat().map((s0) => [s0 - 80, s0 + 80])].some(([a, b]) => s >= a && s <= b); // under a roof or on a bridge the ground is not the road
  for (let i = 0; i < j.n; i++) if (!hidden(i * j.step)) worst = Math.max(worst, Math.abs(near(j.x[i], j.y[i]) - j.z[i])); assert.ok(worst < 0.6, `ground and road differ by ${worst.toFixed(2)} m`);
  let gap = 0; for (let k = 0; k <= 200; k++) for (const [x, y] of [[t.x0 + (k / 200) * (t.w - 1.01) * t.g, t.y0], [t.x0, t.y0 + (k / 200) * (t.h - 1.01) * t.g]]) gap = Math.max(gap, Math.abs(near(x, y) - far.at(x, y))); assert.ok(gap < 0.25, /* two grids of different spacing cannot agree exactly on a steep slope; a quarter of a metre, 700 m away, is less than a pixel */ `a step of ${gap.toFixed(2)} m where the near ground ends`);
});
for (const id of ids) test(`${id}: the ground follows the pit lane and leaves the road alone`, () => {
  const b = fs.readFileSync(`public/tracks/${id}/terrain.bin`), heights = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), T = loadTrack(id), j = T.meta, lane = loadPit(id, T), groundZ = nearLand(j, heights, null), before = Array.from({ length: T.n }, (_, i) => groundZ(T.x[i], T.y[i]));
  levelLane({ lane, track: T, heights, groundZ }, j.terrain);
  let worst = 0, at = 0; for (let i = 0; i < lane.n; i++) if (!(lane.dig[i] > 0)) { const o = Math.abs(groundZ(lane.x[i], lane.y[i]) - lane.z[i]); if (o > worst) { worst = o; at = i; } } assert.ok(worst < 0.5, `lane and ground differ by ${worst.toFixed(2)} m at ${at} m of the lane`);
  const moved = Math.max(...before.map((z, i) => Math.abs(z - groundZ(T.x[i], T.y[i])))); assert.ok(moved < 0.3, `the ground under the road moved by ${moved.toFixed(2)} m`);
});
test('the ground beside a road that dives under a bridge stays low enough not to come through the abutment', async () => {
  const { gradeVerges } = await import('../src/world/land.js'), b = fs.readFileSync('public/tracks/suzuka/terrain.bin'), h = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), T = loadTrack('suzuka'), t = T.meta.terrain; gradeVerges(T, t, h);
  const groundZ = nearLand(T.meta, h, null), [under] = T.meta.crossings[0]; for (let s = under - 25; s <= under + 25; s += 1) for (const side of [1, -1]) { const at = T.posAt(s, 0), half = (side > 0 ? T.wl : T.wr)[at.i]; for (const out of [0.5, 1.5, 2.5]) { const p = T.posAt(s, side * (half + out)), up = groundZ(p.x, p.y) - T.z[at.i]; assert.ok(up < 0.8, `${up.toFixed(1)} m above the road, ${out} m beside it at ${s.toFixed(0)} m`); } }
});
for (const id of ids) test(`${id}: no bank of earth lies over the pit lane`, async () => {
  const { gradeVerges } = await import('../src/world/land.js'), b = fs.readFileSync(`public/tracks/${id}/terrain.bin`), heights = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), T = loadTrack(id), t = T.meta.terrain, L = loadPit(id, T), groundZ = nearLand(T.meta, heights, null), C = { lane: L, track: T, heights, groundZ }; gradeVerges(T, t, heights); levelLane(C, t);
  let over = 0, most = 0; for (let i = 0; i < L.n; i++) { if (L.dig[i] > 0) continue; let up = 0; for (let d = -L.wr[i]; d <= L.wl[i]; d += 0.5) up = Math.max(up, groundZ(L.x[i] - L.ty[i] * d, L.y[i] + L.tx[i] * d) - L.z[i]); most = Math.max(most, up); if (up > 0.05) over++; }
  assert.ok(over <= 45 && most < 0.4, `ground over ${over} m of the lane, up to ${most.toFixed(2)} m`); // at Interlagos the lane dives away so close beside the track that the ground carrying the track still covers the lane's outer edge for 44 m; without the cut it was 300 m and 0.9 m
});
for (const id of ids) test(`${id}: no hill comes through the floor of a tunnel`, async (t_) => {
  const T = loadTrack(id); if (!T.tunnels.length) return t_.skip('no tunnel'); const { gradeVerges } = await import('../src/world/land.js'), b = fs.readFileSync(`public/tracks/${id}/terrain.bin`), h = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); gradeVerges(T, T.meta.terrain, h);
  const groundZ = nearLand(T.meta, h, null), o = {}; let most = -9, where = 0; for (const [from, to] of T.tunnels) for (let s = from + 6; s <= to - 6; s += 2) for (const side of [1, -1]) { const half = (side > 0 ? T.wl : T.wr)[Math.round(s / T.step) % T.n]; for (let out = 0; out < 12; out += 0.5) { const p = T.posAt(s, side * (half + out)); T.wall(p.x, p.y, o); if (o.d < 0) break; const up = groundZ(p.x, p.y) - p.z; if (up > most) { most = up; where = s; } } }
  assert.ok(most < 0.35, `${most.toFixed(2)} m above the road at ${where.toFixed(0)} m`);
});
