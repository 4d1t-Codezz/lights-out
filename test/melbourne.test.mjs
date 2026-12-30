// Melbourne's race stands are on no map: they were placed by hand, so make sure nothing stands on the road, in the lake or inside anything else, and that no two stands look alike.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadPit, loadTrack } from '../scripts/load-track.mjs';
import { BRIDGES, ISLANDS, LAKE, PALMS, SCREENS, STANDS, TENTS, TREES, oldMarks, stationed } from '../src/world/melbourne.js';
import { inside } from '../src/world/stands.js';

const read = (f) => fs.readFileSync(new URL(`../public/tracks/melbourne/${f}`, import.meta.url)), T = loadTrack('melbourne'), L = loadPit('melbourne', T), scenery = JSON.parse(read('scenery.json')), bin = read('woods.bin'), woods = new Int16Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length));
// The trees on the detailed ground; further out 16_woods.py plants from a coarse picture without looking at the houses.
const G = T.ground || JSON.parse(read('track.json')).ground, onGround = (x, y) => x > G.x0 && x < G.x0 + G.w * G.g && y > G.y0 && y < G.y0 + G.h * G.g, trees = []; for (let k = 0; k < woods.length; k += 3) if (onGround(woods[k], woods[k + 1])) trees.push([woods[k], woods[k + 1]]); for (let k = 0; k < TREES.length; k += 2) trees.push([TREES[k], TREES[k + 1]]);
const pairs = (f) => { const P = []; for (let i = 0; i < f.length; i += 2) P.push([f[i], f[i + 1]]); return P; }, houses = scenery.buildings.map((b) => ({ name: b.name || 'a building', P: pairs(b.p) })).filter(({ P }) => Math.abs(P[0][0]) < 1000 && Math.abs(P[0][1]) < 1100);
const grid = ([a, b, c, d], n = 12, m = 4) => { const o = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const u = i / n, v = j / m; o.push([0, 1].map((k) => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (d[k] * (1 - u) + c[k] * u) * v)); } return o; };
const box = ([x, y, l, w, deg]) => { const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => [x + (p * l * c - q * w * s) / 2, y + (p * l * s + q * w * c) / 2]); };
const plans = [...STANDS.map((s) => ({ name: s.name, P: stationed(T, s).outline })), ...TENTS.map((t, k) => ({ name: `tent ${k}`, P: box(t) })), ...SCREENS.map(([x, y, deg], k) => ({ name: `screen ${k}`, P: box([x, y, 3, 11, deg]) }))];

test('every grandstand at Melbourne has a design of its own', () => {
  const whole = STANDS.filter((s, k) => STANDS.findIndex((q) => (q.of ?? q.name) === (s.of ?? s.name)) === k); // parts of one stand share its look
  assert.equal(new Set(STANDS.map((s) => s.name)).size, STANDS.length); assert.equal(new Set(STANDS.map(({ name, of, side, from, to, ...look }) => JSON.stringify(look))).size, STANDS.length); assert.equal(new Set(whole.map((s) => `${s.rows} ${s.seat} ${s.roof} ${s.back}`)).size, whole.length);
});
test('the grandstands of 2026 stand in the order and on the side the seating guides give', () => {
  const by = (n) => STANDS.filter((s) => (s.of ?? s.name) === n), left = ['Moss', 'Jones', 'Hill', 'Turn 4', 'Stewart', 'Button', 'Clark', 'Waite', 'Vettel', 'Lauda', 'Schumacher', 'Prost', 'Senna', 'Fangio', 'Piastri'], first = left.map((n) => by(n)[0].from);
  assert.deepEqual(first, [...first].sort((a, b) => a - b), 'round the lap'); for (const n of left) for (const s of by(n)) assert.equal(s.side, 1, n); for (const n of ['Brabham', 'Ricciardo', 'Webber']) for (const s of by(n)) assert.equal(s.side, -1, n);
  const P = by('Piastri')[0]; assert.ok(P.from < T.length && P.to > T.length, 'Piastri stands across the start line'); assert.deepEqual([...new Set(STANDS.filter((s) => s.roof).map((s) => s.of ?? s.name))].sort(), ['Button', 'Clark', 'Fangio', 'Piastri', 'Prost', 'Ricciardo', 'Schumacher', 'Senna']);
});
test('stands, tents and screens keep clear of the road, the barriers, the pit lane, the water, the houses and each other', () => {
  const o = {}; plans.forEach(({ name, P }, k) => { for (const [x, y] of grid(P)) {
    const at = `${name} at ${x.toFixed(0)}, ${y.toFixed(0)}`; T.wall(x, y, o); assert.ok(o.d < -2, `${at} reaches the barrier (${o.d.toFixed(1)})`); for (let i = 0; i < T.n; i += 2) assert.ok(Math.hypot(T.x[i] - x, T.y[i] - y) > 9, `${at} is on the road`); for (let i = 0; i < L.n; i += 4) assert.ok(Math.hypot(L.x[i] - x, L.y[i] - y) > 7, `${at} is in the pit lane`);
    assert.ok(!inside(LAKE, x, y), `${at} is in the lake`); for (const h of houses) assert.ok(!inside(h.P, x, y), `${at} is in ${h.name}`); plans.forEach((q, j) => { if (j !== k) assert.ok(!inside(q.P, x, y), `${at} is in ${q.name}`); }); } });
});
test('no tree grows in the lake, the road, a building, a stand or a tent', () => {
  const o = {}; for (const [x, y] of trees) { const at = `a tree at ${x}, ${y}`; if (inside(LAKE, x, y)) assert.ok(ISLANDS.some((P) => inside(P, x, y)), `${at} stands in the lake`); T.wall(x, y, o); for (const h of houses) assert.ok(!inside(h.P, x, y), `${at} stands in ${h.name}`); for (const { name, P } of plans) assert.ok(!inside(P, x, y), `${at} stands in ${name}`); for (let i = 0; i < L.n; i += 4) assert.ok(Math.hypot(x - L.x[i], y - L.y[i]) > 5, `${at} stands in the pit lane`); }
  for (let i = 0; i < T.n; i += 4) for (const [x, y] of trees) if (Math.abs(x - T.x[i]) < 12 && Math.abs(y - T.y[i]) < 12) assert.ok(Math.hypot(x - T.x[i], y - T.y[i]) > 9, `a tree at ${x}, ${y} stands on the road`);
});
test('the lake lies right beside the lap, and the road, the palms and the bridges stay out of it', () => {
  let beside = 0, n = 0; for (let i = 0; i < T.n; i += 20, n++) { assert.ok(!inside(LAKE, T.x[i], T.y[i]), `the road runs through the lake at ${T.x[i]}, ${T.y[i]}`); if (LAKE.some(([x, y]) => Math.hypot(x - T.x[i], y - T.y[i]) < 60)) beside++; } assert.ok(beside / n > 0.3, `water within 60 m along ${((100 * beside) / n).toFixed(0)} % of the lap`);
  const o = {}; for (const [x, y] of PALMS) { assert.ok(!inside(LAKE, x, y), `the palm at ${x}, ${y} is in the lake`); T.wall(x, y, o); assert.ok(o.d < -2, `the palm at ${x}, ${y} is on the track`); for (const { name, P } of plans) assert.ok(!inside(P, x, y), `the palm at ${x}, ${y} is in ${name}`); for (const h of houses) assert.ok(!inside(h.P, x, y), `the palm at ${x}, ${y} is in ${h.name}`); }
  for (const P of ISLANDS) for (const [x, y] of P) assert.ok(inside(LAKE, x, y), 'an island lies in the lake'); for (const s of BRIDGES) for (const q of STANDS) assert.ok(s < q.from - 6 || s > q.to + 6, `the bridge at ${s} m starts in ${q.name}`);
});
test('the old markings of the public road lie on the road, inside its white lines', () => {
  const marks = oldMarks(T); assert.ok(marks.length > 400, `${marks.length} marks`);
  for (const run of marks) for (const [s, d, half] of run) { const i = Math.round(s / T.step) % T.n; assert.ok(d + half < T.wl[i] && d - half > -T.wr[i], `${s.toFixed(0)} m, ${d.toFixed(1)} m left of the middle`); }
});
