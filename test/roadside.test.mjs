// Faults seen from the driver's seat at circuits whose data was put right by hand: tree trunks on the road side of a barrier, kerbs and barriers in the mouth of the pit lane, grass on paved run-off.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadPit, loadTrack } from '../scripts/load-track.mjs';
import { SURFACE } from '../src/sim/params.js';
import { levelGarages } from '../src/world/data.js';
import { gradeVerges, levelLane, nearLand } from '../src/world/land.js';

const TRUNK = 0.16, WIDEST = 1.45; // the picture of kind 5 has its trunk this share of its width off the middle; the widest a tree is drawn for its height (woods.js)

for (const id of ['barcelona', 'montreal', 'mexico', 'interlagos']) test(`${id}: no tree of kind 5 can swing its trunk past the barrier`, () => {
  const T = loadTrack(id), o = {}, b = fs.readFileSync(new URL(`../public/tracks/${id}/woods.bin`, import.meta.url));
  for (let k = 0; k + 5 < b.length; k += 6) { const x = b.readInt16LE(k), y = b.readInt16LE(k + 2), v = b.readInt16LE(k + 4); if (Math.floor(v / 1000) !== 5) continue; T.wall(x, y, o); if (o.d > -2.5) continue; /* woods.js leaves these out */ assert.ok(((v % 1000) / 10) * WIDEST * TRUNK <= 0.4 - o.d, `the tree at ${x}, ${y}, ${(-o.d).toFixed(1)} m behind the barrier`); }
});

for (const id of ['barcelona']) test(`${id}: no kerb runs into the pit lane where it leaves the road`, () => {
  const T = loadTrack(id), L = loadPit(id, T), q = {};
  for (let i = 0; i < L.enter + 60; i++) { const side = L.onRight ? -1 : 1, d = -side * (side < 0 ? L.wl[i] : L.wr[i]), x = L.x[i] - L.ty[i] * d, y = L.y[i] + L.tx[i] * d; T.locate(x, y, T.nearest(x, y), q); const over = side * q.d - (side < 0 ? q.wr : q.wl); if (over < -0.3) continue; const k = side < 0 ? q.kr : q.kl; assert.ok(k < 0.5 || over > k, `a kerb ${k} m wide at ${q.s.toFixed(0)} m, the lane ${over.toFixed(1)} m from the road`); }
});

test('madrid: the pit wall stands between the start straight and the pit lane from the garages to Turn 1', () => {
  const T = loadTrack('madrid'), L = loadPit('madrid', T), o = {}; for (let i = L.enter + 60; i <= 740; i++) { const d = L.wl[i]; T.wall(L.x[i] - L.ty[i] * d, L.y[i] + L.tx[i] * d, o); assert.ok(o.d < 0.9, `the lane is ${o.d.toFixed(1)} m on the road's side of the wall at ${i} m along it, so the wall is left out there`); }
});
for (const [id, from, to] of [['madrid', 90, 127], ['montreal', 82, 92]]) test(`${id}: the barrier at the way in stops at the edge of the pit lane`, () => {
  const T = loadTrack(id), L = loadPit(id, T), q = {}; for (const w of T.walls) for (let k = 0; k + 1 < w.length; k += 2) { L.locate(w[k], w[k + 1], L.nearest(w[k], w[k + 1]), q); if (q.i < from || q.i > to) continue; assert.ok(q.d > 0 || q.d < -q.wr, `a corner of the barrier ${(q.d + q.wr).toFixed(1)} m inside the lane`); }
});
test('mexico: the run-off in the stadium and outside Turn 8 is asphalt, as on the satellite picture', () => {
  const T = loadTrack('mexico'), o = {}, q = {}; for (const [from, to, side] of [[3790, 3930, 1], [3850, 3930, -1], [2860, 2920, -1]]) for (let s = from; s <= to; s += 3) for (let d = (side > 0 ? T.wl : T.wr)[T.posAt(s).i] + 1; ; d += 1) {
    const { x, y } = T.posAt(s, side * d); T.wall(x, y, o); if (o.d < 0.7) break; T.locate(x, y, T.nearest(x, y), q); if (q.s < from - 20 || q.s > to + 20) break; assert.notEqual(T.surfaceAt(x, y, q.d, q), SURFACE.grass, `grass at ${s} m, ${side * d.toFixed(0)} m from the centre`);
  }
});
for (const [id, from, to, most] of [['monaco', 165, 285, 0.05], ['interlagos', 685, 870, 0.35]]) test(`${id}: the ground stays under the pit lane from ${from} to ${to} m along it`, () => {
  const read = (f) => fs.readFileSync(new URL(`../public/tracks/${id}/${f}`, import.meta.url)), json = JSON.parse(read('track.json')), b = read('terrain.bin'), heights = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), T = loadTrack(id), L = loadPit(id, T), groundZ = nearLand(json, heights, null), C = { lane: L, json, track: T, scenery: JSON.parse(read('scenery.json')), groundZ, heights };
  gradeVerges(T, json.terrain, heights); levelLane(C, json.terrain); levelGarages(C, json.terrain);
  for (let i = from; i <= to; i++) for (let d = -L.wr[i]; d <= L.wl[i]; d += 0.25) { const over = groundZ(L.x[i] - L.ty[i] * d, L.y[i] + L.tx[i] * d) - L.z[i]; assert.ok(over <= most, `the ground stands ${over.toFixed(2)} m above the lane at ${i} m along it, ${d.toFixed(1)} m from its middle`); }
});
test('interlagos: the barrier at the way out begins behind the wall of the pit lane', () => {
  const T = loadTrack('interlagos'), L = loadPit('interlagos', T), q = {}; for (const w of T.walls) for (let k = 0; k + 1 < w.length; k += 2) { L.locate(w[k], w[k + 1], L.nearest(w[k], w[k + 1]), q); if (q.i < 1198 || q.i > 1204 || Math.abs(q.d) > 6) continue; const past = q.d - q.wl; assert.ok(past > 0.3 || past < -2, `a corner of the barrier ${past.toFixed(1)} m from the edge at ${q.i} m along the lane`); }
});
