// A circuit that crosses over itself, on a small made-up figure of eight: 12 m wide, the second pass 6 m above the first, barriers 5 m beyond the road.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Track } from '../src/sim/track.js'; import { Car } from '../src/sim/car.js'; import { Driver } from '../src/sim/driver.js'; import { touch } from '../src/sim/race.js'; import { follow } from '../src/game/sync.js'; import { loadTrack } from '../scripts/load-track.mjs';
const HALF = 6, RUNOFF = 5, GAP = 1.9, HIGH = 6;
function eight(crossed = true, tall = 90) { // tall: half the height of the figure, which sets how sharply the roads cross (90: 80 degrees, 31: 45 degrees)
  const P = [], M = 40000; let l = 0, last = null; const at = (u) => [150 * Math.sin(u), tall * Math.sin(2 * u)], pts = []; for (let k = 0; k <= M; k++) { const p = at((k / M) * 2 * Math.PI + 0.9); if (last) l += Math.hypot(p[0] - last[0], p[1] - last[1]); pts.push([l, ...p]); last = p; }
  const n = Math.round(l / 2), step = l / n; for (let i = 0, k = 0; i < n; i++) { while (pts[k][0] < i * step) k++; P.push(pts[k].slice(1)); }
  const mid = P.map(([x, y], i) => [Math.hypot(x, y), i]).sort((a, b) => a[0] - b[0]), a = mid[0][1], b = mid.find(([, i]) => Math.min(Math.abs(i - a), n - Math.abs(i - a)) * step > 150)[1], [under, over] = [Math.min(a, b), Math.max(a, b)];
  const z = P.map((_, i) => { const d = Math.min(Math.abs(i - over), n - Math.abs(i - over)) * step; return d > 150 ? 0 : HIGH * (0.5 + 0.5 * Math.cos((Math.PI * Math.max(0, d - 40)) / 110)); }), g = { x0: -190, y0: -130, w: 760, h: 520, g: 0.5 }, m = g.w * g.h, ground = new Uint8Array(2 * m);
  for (let q = 0; q < g.h; q++) for (let p = 0; p < g.w; p++) { const x = g.x0 + (p + 0.5) * g.g, y = g.y0 + (q + 0.5) * g.g; let d = 1e9; for (const [u, v] of P) d = Math.min(d, (x - u) ** 2 + (y - v) ** 2); ground[m + q * g.w + p] = Math.max(0, Math.min(255, Math.round(128 + 8 * (HALF + RUNOFF - Math.sqrt(d))))); }
  const same = (v) => new Array(n).fill(v), j = { id: 'eight', name: 'Eight', n, step, length: l, x: P.map((p) => p[0]), y: P.map((p) => p[1]), z, wl: same(HALF), wr: same(HALF), kerbL: same(0), kerbR: same(0), line: same(0), modes: [], sectors: [], gantries: [], walls: [], ground: g };
  if (crossed) j.crossings = [[under * step, over * step]]; return { T: new Track(j, ground), under: under * step, over: over * step };
}
const E = eight(), still = { steer: 0, throttle: 0, brake: 0, up: false, down: false }, drive = (T, s, d, v, turn, secs, each = () => {}) => { const c = new Car(T); c.reset(s, d, v); c.hd += turn; for (let i = 0; i < secs * 200; i++) { c.update(1 / 200, { ...still }); each(c); } return c; };
const corners = (c) => [[2.75, 0.95], [2.75, -0.95], [-2.45, 0.95], [-2.45, -0.95]].map(([a, b]) => { const h = Math.cos(c.hd), k = Math.sin(c.hd); return E.T.locate(c.x + h * a - k * b, c.y + k * a + h * b, c.loc.i, {}).d; });

test('a car on the bridge is stopped at the parapet, on both sides', () => {
  for (const side of [1, -1]) { let out = 0, low = 99, hit = 0; const c = drive(E.T, E.over - 14, 0, 30, side * 0.6, 0.8, (q) => { if (Math.abs(q.loc.s - E.over) < 22) { out = Math.max(out, ...corners(q).map(Math.abs)); low = Math.min(low, q.z); } hit = Math.max(hit, q.hit); });
    assert.ok(hit > 5, `hit at ${hit.toFixed(1)} m/s`); assert.ok(out > HALF + GAP - 0.5 && out < HALF + GAP + 0.5, `reached ${out.toFixed(2)} m from the centre`); assert.ok(low > HIGH - 0.1, `fell to ${low.toFixed(2)} m`); assert.ok(c.damage > 0); }
});
test('a car on the lower road drives under the bridge without touching anything', () => {
  let hit = 0, high = 0; const c = drive(E.T, E.under - 35, 2, 50, 0, 1.6, (q) => { hit = Math.max(hit, q.hit); high = Math.max(high, q.z); });
  assert.ok(c.loc.s > E.under + 30, `only got to ${(c.loc.s - E.under).toFixed(0)} m past it`); assert.equal(hit, 0); assert.equal(c.damage, 0); assert.ok(high < 0.1, `climbed to ${high.toFixed(2)} m`);
});
test('the bridge walls point back to the road and leave the rest of the lap alone', () => {
  const T = E.T, a = {}, b = {}; for (const s of [E.over, E.under]) for (const side of [1, -1]) { const p = T.posAt(s, side * (HALF + GAP + 1)), i = Math.round(s / T.step), c = T.posAt(s); T.wall(p.x, p.y, a, { i, s }); assert.ok(Math.abs(a.d + 1) < 0.05, `${a.d}`); assert.ok(a.nx * (c.x - p.x) + a.ny * (c.y - p.y) > 0); }
  for (const s of [E.over + 40, E.over - 40, E.under + 40, E.under - 40]) { const p = T.posAt(s, 9), i = Math.round(s / T.step); assert.deepEqual(T.wall(p.x, p.y, a, { i, s }), T.wall(p.x, p.y, b)); }
});
test('the bridge walls reach across the finish line', () => { const { T } = E, D = Object.assign(Object.create(T), { decks: [T.length - 4] }), o = {}, p = D.posAt(6, HALF + GAP + 1); D.wall(p.x, p.y, o, { i: 3, s: 6 }); assert.ok(Math.abs(o.d + 1) < 0.05, `${o.d}`); });
test('a track without a crossing gives the same walls with and without the car\'s location', () => {
  for (const T of [eight(false).T, loadTrack('spa')]) { const a = {}, b = {}; assert.equal(T.decks.length, 0); for (let s = 0; s < T.length; s += 7) for (const d of [-14, -7.5, 0, 7.5, 14]) { const p = T.posAt(s, d); assert.deepEqual(T.wall(p.x, p.y, a, { i: p.i, s }), T.wall(p.x, p.y, b)); } }
});
test('cars on the two levels never touch', () => { const a = new Car(E.T), b = new Car(E.T), c = new Car(E.T); a.reset(E.under, 0, 40); b.reset(E.over, 0, 40); c.reset(E.over + 3, 0.5, 20); assert.equal(touch(a, b), 0); assert.ok(touch(b, c) > 0); });
test('the bridge and the tunnel are drawn clear of every road, with the walls where cars are stopped', async () => {
  const { structures } = await import('../src/world/structures.js'), { T } = E, near = (s) => Math.round(s / T.step), low = {}; T.tunnels = [[E.under + 70, E.under + 130, 1]];
  const groundZ = (x, y) => { const L = T.locate(x, y, near(E.under), low); return Math.abs(L.s - E.under) < 30 && Math.abs(L.d) < HALF + 8 ? 0 : T.z[T.nearest(x, y)]; }, g = structures({ json: { crossings: [[E.under, E.over]] }, track: T, groundZ }, {}), P = []; T.tunnels = [];
  for (const m of g.children) { const V = m.geometry.attributes.position, I = m.geometry.index.array, at = (k) => [V.getX(k), -V.getZ(k), V.getY(k)]; for (let k = 0; k < I.length; k += 3) { const [a, b, c] = [at(I[k]), at(I[k + 1]), at(I[k + 2])], n = Math.ceil(Math.max(...[[a, b], [a, c], [b, c]].map(([p, q]) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]))) / 0.4); for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) P.push(a.map((v, e) => v + ((b[e] - v) * i) / n + ((c[e] - v) * j) / n)); } }
  for (const [name, from, to] of [['lower road', E.under - 45, E.under + 45], ['bridge', E.over - 45, E.over + 45], ['tunnel', E.under + 60, E.under + 140]]) { let side = 99, roof = 99, inWay = 0;
    for (let s = from; s <= to; s += 6) for (const [x, y, z] of P) { const c = T.posAt(s); if (Math.abs(x - c.x) > 16 || Math.abs(y - c.y) > 16) continue; const p = T.locate(x, y, near(s), {}); if (Math.abs(p.s - s) > 4) continue; const out = Math.abs(p.d) - HALF, h = z - p.z; if (h > 0.02 && h < 1) side = Math.min(side, out); if (out < GAP - 0.05 && h > 1) roof = Math.min(roof, h); if (out < GAP - 0.05 && h > 0.02 && h < 4.2) inWay++; }
    assert.equal(inWay, 0, `${name}: ${inWay} points in the way`); if (name === 'tunnel') assert.ok(roof > 5 && roof < 6, `tunnel lamps at ${roof}`); else assert.ok(Math.abs(side - GAP) < 0.1, `${name}: wall ${side} m outside the road`); if (name === 'lower road') assert.ok(roof > 4.3 && roof < HIGH, `bridge at ${roof}`); }
});
test('the bridge walls that are drawn are solid all the way, at a sharp crossing too', async () => {
  const { crossings } = await import('../src/world/structures.js');
  for (const tall of [90, 31]) { const { T, under, over } = eight(true, tall), low = {}, near = Math.round(under / T.step), groundZ = (x, y) => { const L = T.locate(x, y, near, low); return Math.abs(L.s - under) < 30 && Math.abs(L.d) < HALF + 8 ? 0 : T.z[T.nearest(x, y)]; }, [q] = crossings({ json: { crossings: [[under, over]] }, track: T, groundZ });
    for (const [end, dir] of [[q.from, -1], [q.to, 1]]) for (const side of [-1, 1]) { const s = over + dir * (end - 0.5), p = T.posAt(s, side * (HALF + GAP + 1)), o = {}; T.wall(p.x, p.y, o, { i: Math.round(s / T.step) % T.n, s }); assert.ok(Math.abs(o.d + 1) < 0.1, `figure ${tall}: drawn for ${end} m, but ${o.d.toFixed(2)} m to the wall at its end`); } }
});
test('an AI driver put down on the bridge follows the bridge', () => { for (const s of [E.over, E.under]) for (const d of [-4, 4]) { const D = new Driver(E.T, null), c = new Car(E.T); c.reset(s, d, 30); D.lineNear(c.x, c.y, c.loc.i); assert.ok(Math.abs(D.i * E.T.step - s) < 12, `${D.i * E.T.step} instead of ${s}`); } });
test('another player\'s car stays on its own level', () => { // first heard of, and then not heard of for a while, right at the crossing
  for (const s of [E.over, E.under]) for (const d of [-4, 4]) for (const age of [0, 0.6]) { const p = E.T.posAt(s, d), car = new Car(E.T), c = { car, ex: 0, ey: 0, eh: 0, net: { t: 0, x: p.x, y: p.y, hd: p.hd, u: 1, v: 0, r: 0, ax: 0, pit: -2, prog: s + 2 * E.T.length, fresh: true } }; follow(c, age, 1 / 60, E.T, null); assert.ok(Math.abs(car.loc.s - s) < 12, `at ${car.loc.s} instead of ${s}`); }
});
