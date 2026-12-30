// The stands, tents and houses of Mexico City were placed from the satellite picture, so make sure nothing stands on the road, in the pit lane or inside anything else, and that the way out of the stadium is free.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadPit, loadTrack } from '../scripts/load-track.mjs';
import { ADDED, FORO, MAIN, STEPS, TUBES, footprints, houses } from '../src/world/mexico.js';
import { inside } from '../src/world/stands.js';
import look from '../src/world/look/mexico.js';

const read = (f) => fs.readFileSync(new URL(`../public/tracks/mexico/${f}`, import.meta.url)), T = loadTrack('mexico'), L = loadPit('mexico', T), scenery = JSON.parse(read('scenery.json')), bin = read('woods.bin'), woods = new Int16Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length));
const built = footprints(scenery), ring = (b) => { const P = []; for (let i = 0; i < b.p.length; i += 2) P.push([b.p[i], b.p[i + 1]]); return P; }, BALL_PARK = new Set([78, 79, 80, 81, 82, 83, 84, 85]); // the parts of the ball park's own building, which its stands belong in
const around = scenery.buildings.map((b, k) => ({ k, kind: b.k, P: ring(b) })).filter(({ P }) => Math.abs(P[0][0]) < 900 && Math.abs(P[0][1]) < 750), town = houses();
const cover = (P, step = 2) => { const [a, b, c, d] = P, out = [], u = Math.ceil(Math.max(Math.hypot(b[0] - a[0], b[1] - a[1]), Math.hypot(c[0] - d[0], c[1] - d[1])) / step), v = Math.ceil(Math.hypot(d[0] - a[0], d[1] - a[1]) / step); for (let i = 0; i <= u; i++) for (let j = 0; j <= v; j++) { const s = i / u, t = j / v; out.push([0, 1].map((k) => (a[k] * (1 - s) + b[k] * s) * (1 - t) + (d[k] * (1 - s) + c[k] * s) * t)); } return out; }; // points all over a four-sided piece
const shrunk = (P) => { const c = [0, 1].map((k) => (P[0][k] + P[1][k] + P[2][k] + P[3][k]) / 4); return P.map((p) => p.map((v, k) => c[k] + (v - c[k]) * 0.96)); };
const trees = []; for (let k = 0; k < woods.length; k += 3) if (Math.abs(woods[k]) < 820 && Math.abs(woods[k + 1]) < 612) /* the detailed ground */ trees.push([woods[k], woods[k + 1]]);

test('no two stands at Mexico City are alike', () => {
  const all = [...Object.values(MAIN), ...Object.values(TUBES), ...Object.values(STEPS), ...ADDED.map((s) => s.style)]; assert.equal(new Set(all.map(({ name, ...s }) => JSON.stringify(s))).size, all.length); assert.equal(new Set(all.map((s) => s.name)).size, all.length);
  for (const s of [...Object.values(TUBES), ...ADDED.map((a) => a.style)]) assert.ok(Math.abs(s.blocks.reduce((a, b) => a + b[0], 0) - 1) < 1e-9, `${s.name}: its blocks fill its whole length`);
});
test('stands, tents and houses stand behind the barriers and clear of the pit lane', () => {
  const o = {}; for (const { name, P } of [...built, ...town.map((h) => ({ name: `house ${h.i}, ${h.j}`, P: h.P }))]) for (const [x, y] of cover(P, 3)) { T.wall(x, y, o); assert.ok(o.d < -0.3, `${name} at ${x.toFixed(0)}, ${y.toFixed(0)} is ${o.d.toFixed(1)} m inside the barrier`); for (let i = 0; i < L.n; i += 2) assert.ok(Math.hypot(x - L.x[i], y - L.y[i]) > 5, `${name} stands in the pit lane at ${x.toFixed(0)}, ${y.toFixed(0)}`); }
});
test('the road out of the stadium runs through the gap in its stands', () => {
  const near = []; for (let i = 0; i < T.n; i++) if (T.x[i] < -650 && T.x[i] > -690 && T.y[i] > 340 && T.y[i] < 430) near.push(T.y[i]); assert.ok(near.length > 5); for (const y of near) assert.ok(y < FORO.gap[0] && y > FORO.gap[1]);
});
test('nothing stands inside anything else', () => {
  for (const [i, { name, deck, P }] of built.entries()) for (const [x, y] of cover(shrunk(P))) {
    if (!deck) for (const q of built.slice(i + 1)) if (q.name !== name && !q.deck) assert.ok(!inside(q.P, x, y), `${name} and ${q.name} meet at ${x.toFixed(0)}, ${y.toFixed(0)}`);
    for (const h of around) if (h.kind !== 'roof' && !(name.startsWith('Ball park') && BALL_PARK.has(h.k)) && !(name === MAIN.south.name && h.k === 170)) assert.ok(!inside(h.P, x, y), `${name} stands in building ${h.k} at ${x.toFixed(0)}, ${y.toFixed(0)}`);
  }
  for (const h of town) for (const [x, y] of cover(shrunk(h.P), 4)) for (const b of around) assert.ok(!inside(b.P, x, y), `house ${h.i}, ${h.j} stands in building ${b.k}`);
});
test('no tree grows through a stand or a building, and none in the pit lane', () => {
  for (const [x, y] of trees) { for (const b of [...built, ...around]) assert.ok(!inside(b.P, x, y), `a tree at ${x}, ${y} stands in ${b.name ?? `building ${b.k}`}`); for (const h of town) assert.ok(!inside(shrunk(h.P), x, y), `a tree at ${x}, ${y} stands in house ${h.i}, ${h.j}`); for (let i = 0; i < L.n; i += 4) assert.ok(Math.hypot(x - L.x[i], y - L.y[i]) > 5, `a tree at ${x}, ${y} stands in the pit lane`); }
});
test('the park round the lap has its trees', () => assert.ok(trees.length > 3000));

test('the green strips and the blue line lie along kerbs, and every stretch of wall has a board that exists', () => {
  for (const [from, to, side] of look.paint.sections) { const k = side > 0 ? T.kerbL : T.kerbR; let on = 0, n = 0; for (let s = from; s < to; s += T.step) { n++; if (k[Math.round(s / T.step) % T.n] > 0.5) on++; } assert.ok(on / n > 0.6, `the strip from ${from} to ${to} m has a kerb in front of it`); }
  for (const [from, to, , board] of look.walls) assert.ok(from < to && to <= 4297 && (board === -1 || look.boards[board]), `board ${board} from ${from} to ${to} m`);
});
