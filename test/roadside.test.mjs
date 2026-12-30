// Faults seen from the driver's seat at circuits whose data was put right by hand: tree trunks on the road side of a barrier, and kerbs across the mouth of the pit lane.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadPit, loadTrack } from '../scripts/load-track.mjs';

const TRUNK = 0.16, WIDEST = 1.45; // the picture of kind 5 has its trunk this share of its width off the middle; the widest a tree is drawn for its height (woods.js)

for (const id of ['barcelona', 'montreal']) test(`${id}: no tree of kind 5 can swing its trunk past the barrier`, () => {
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
