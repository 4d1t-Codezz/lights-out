// The terraces, ponds and tents at Shanghai were read off the satellite picture, so make sure nothing stands on the road, in the pit lane, in a building or inside anything else.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadPit, loadTrack } from '../scripts/load-track.mjs';
import { along } from '../src/world/build.js';
import { seatLine } from '../src/world/seating.js';
import { inside } from '../src/world/stands.js';
import { BANKS, BAYS, HALL, LAKE, LILIES, MAIN, MASTS, PAVILIONS, PONDS, RIVER, SHELLS, TAKEN, TENTS, TERRACES, WALKS, WINGS, lilyDepth, lilyFront, lilyLine, mainLine, reach, shrubs, tentFrame, terrace } from '../src/world/shanghai.js';

const read = (f) => fs.readFileSync(new URL(`../public/tracks/shanghai/${f}`, import.meta.url)), T = loadTrack('shanghai'), L = loadPit('shanghai', T), scenery = JSON.parse(read('scenery.json')), flatland = { groundZ: () => 0 };
const ring = (b) => { const P = []; for (let i = 0; i < b.p.length; i += 2) P.push([b.p[i], b.p[i + 1]]); return P; }, wall = (x, y) => { const o = {}; T.wall(x, y, o); return o.d; };
const pit = (x, y) => { let d = 1e9; for (let i = 0; i < L.n; i += 2) d = Math.min(d, Math.hypot(L.x[i] - x, L.y[i] - y)); return d; }, road = (x, y) => { let d = 1e9; for (let i = 0; i < T.x.length; i += 2) d = Math.min(d, Math.hypot(T.x[i] - x, T.y[i] - y)); return d; };
const solid = scenery.buildings.map((b, k) => ({ k, P: ring(b), b })).filter(({ k, b }) => !b.k && !TAKEN.has(k) && Math.hypot(b.p[0], b.p[1]) < 1200);
const box = (F, D) => { const out = []; for (let s = 0; s <= F.l; s += 3) for (let o = 0; o <= D; o += D / 8) out.push(F.ground(s, o)); return out; };
/** Under the round roofs every bay has a front of its own. */
const lilyGround = (k) => { const F = lilyLine(k), D = lilyDepth(k), out = []; for (let i = 0; i < BAYS; i++) for (const t of [0, 0.25, 0.5, 0.75, 1]) for (let q = lilyFront(k, i), n = 0; n <= 8; n++) out.push(F.ground(((i + t) * F.l) / BAYS, q + ((D - q) * n) / 8)); return out; };
/** Points over the ground each stand covers, by name. */
const ground = new Map([
  ['main', box(mainLine(scenery.stands[0].front), MAIN.deep)],
  ...Object.entries(TERRACES).map(([name, o]) => { const P = seatLine(o.line.flat(), reach(o)), l = P[P.length - 1].s, out = []; for (let s = 0; s <= l; s += 3) for (let q = 0; q <= reach(o); q += reach(o) / 8) { const p = along(P, s); out.push([p.x + p.nx * q, p.y + p.ny * q]); } for (const e of [0, l]) for (let q = reach(o) - 9; q < reach(o); q += 2) { const p = along(P, e), t = e ? 2.2 : -2.2; out.push([p.x + p.nx * q - p.ny * t, p.y + p.ny * q + p.nx * t]); } return [name, out]; }), // with the stairs outside both ends
  ...Object.keys(LILIES).map((k) => [`lilies ${k}`, lilyGround(k)]),
  ...Object.keys(BANKS).map((k) => { const P = seatLine(scenery.stands[k].front, 21), l = P[P.length - 1].s, out = []; for (let s = 0; s <= l; s += 3) for (let q = 0; q <= 14; q += 2) { const p = along(P, s); out.push([p.x + p.nx * q, p.y + p.ny * q]); } return [`bank ${k}`, out]; })]);
const say = (x, y) => `${x.toFixed(0)}, ${y.toFixed(0)}`;

test('the lettering on every terrace reads the right way round from outside, on its ends as well', () => {
  const VERTICES = 36, wrong = []; // of one banner: 4 rows of 9
  for (const [name, o] of Object.entries(TERRACES)) {
    const kit = new Proxy({}, { get: () => () => {} }), cloths = { p: [], u: [], c: [], i: [] }; terrace(flatland, { kitAt: () => kit, blocks: [], flags: [], cloths }, o);
    const P = seatLine(o.line.flat(), reach(o)), foot = [...P.map((p) => [p.x, p.y]), ...P.map((p) => [p.x + p.nx * reach(o), p.y + p.ny * reach(o)]).reverse()], at = (k) => cloths.p.slice(k * 3, k * 3 + 3); assert.ok(cloths.p.length > 0);
    for (let b = 0; b < cloths.p.length / 3; b += VERTICES) {
      const A = at(b), B = at(b + 8), right = cloths.u[(b + 8) * 2] > cloths.u[b * 2] ? 1 : -1, dx = (B[0] - A[0]) * right, dz = (B[2] - A[2]) * right, l = Math.hypot(dx, dz), x = (A[0] + B[0]) / 2, y = -(A[2] + B[2]) / 2; // dx, dz: the way the words run
      if (inside(foot, x - (dz / l) * 1.5, y - (dx / l) * 1.5)) wrong.push(`${name} at ${say(x, y)}`); // the reader stands on this side
    }
  }
  assert.deepEqual(wrong, []);
});
test('no two stands are alike', () => {
  const looks = [...Object.values(TERRACES).map((o) => [o.rows, o.rise, o.block, o.clad, o.tint(0.5, 1)]), ...Object.values(LILIES).map((o) => [o.rows, o.rise, o.tints]), ...Object.values(BANKS).map((o) => [o.tint, o.blocks, o.seat])]; assert.equal(new Set(looks.map((o) => JSON.stringify(o))).size, looks.length);
});
test('every stand is behind the barriers, off the pit lane and in no building', () => {
  for (const [name, points] of ground) for (const [x, y] of points) { assert.ok(wall(x, y) < 0, `${name} at ${say(x, y)}: ${wall(x, y).toFixed(1)} m on the track side`); assert.ok(pit(x, y) > 5, `${name} at ${say(x, y)}: pit lane`); for (const b of solid) assert.ok(!inside(b.P, x, y), `${name} at ${say(x, y)}: in building ${b.k}`); }
});
test('no stand runs into another', () => { const all = [...ground]; all.forEach(([a, p], i) => all.slice(i + 1).forEach(([b, q]) => { for (const [x, y] of p) for (const [u, v] of q) assert.ok(Math.hypot(x - u, y - v) > 2, `${a} and ${b} at ${say(x, y)}`); })); });
test('every mapped stand is drawn: in its own place or as part of a terrace', () => {
  const all = [...ground.values()].flat(); scenery.stands.forEach((st, k) => { const n = st.front.length >> 1, i = (n >> 1) * 2, d = Math.min(...all.map(([x, y]) => Math.hypot(x - st.front[i], y - st.front[i + 1]))); assert.ok(d < 16, `stand ${k}: ${d.toFixed(0)} m away`); });
});
test('the towers under the wings leave the road and the pit lane free, and the wings span the whole straight', () => {
  for (const w of WINGS) { for (const [[x, y], R] of [[w.office, 15.6], [w.stairs, 6]]) { assert.ok(wall(x, y) < -R, `${say(x, y)}: ${wall(x, y).toFixed(1)}`); assert.ok(pit(x, y) > R + 3, `${say(x, y)}: pit lane ${pit(x, y).toFixed(1)}`); } for (const p of [w.south, w.north]) assert.ok(road(...p) > 40, 'a wing ends over the road'); }
});
test('water lies clear of the road, the stands and every building except the pavilions', () => {
  for (const R of [...LAKE, ...PONDS, ...RIVER]) { const xs = R.map((p) => p[0]), ys = R.map((p) => p[1]); for (let x = Math.min(...xs); x < Math.max(...xs); x += 4) for (let y = Math.min(...ys); y < Math.max(...ys); y += 4) if (inside(R, x, y)) { assert.ok(wall(x, y) < 0, `water on the track at ${say(x, y)}`); assert.ok(pit(x, y) > 5, `water in the pit lane at ${say(x, y)}`); for (const b of solid) assert.ok(!inside(b.P, x, y), `building ${b.k} in the water at ${say(x, y)}`); } }
  for (const [name, points] of ground) for (const [x, y] of points) for (const R of [...LAKE, ...PONDS, ...RIVER]) assert.ok(!inside(R, x, y), `${name} in the water at ${say(x, y)}`);
});
test('pavilions stand at the lake, walkways cross it, and none is on the road', () => {
  assert.equal(PAVILIONS.length, 26); for (const k of PAVILIONS) for (const [x, y] of ring(scenery.buildings[k])) { assert.ok(wall(x, y) < -3, `pavilion ${k}`); assert.ok(pit(x, y) > 15, `pavilion ${k}`); }
  for (const w of WALKS.slice(0, 1)) assert.ok(LAKE.some((R) => inside(R, ...w[2])), 'a walkway on dry land');
});
test('tents, gate roofs and the solar hall keep clear of the road, the stands and every building', () => {
  const spots = [...TENTS.map((t) => box(tentFrame(flatland, ...t), t[3])), ...SHELLS.map(([x, y, deg, l]) => [-0.5, 0, 0.5].map((q) => [x + Math.cos((deg * Math.PI) / 180) * l * q, y + Math.sin((deg * Math.PI) / 180) * l * q])), HALL];
  spots.forEach((points, k) => { for (const [x, y] of points) { assert.ok(wall(x, y) < -2, `${k} at ${say(x, y)} on the road`); assert.ok(pit(x, y) > 6, `${k} at ${say(x, y)} in the pit lane`); for (const b of solid) assert.ok(!inside(b.P, x, y), `${k} at ${say(x, y)} in building ${b.k}`); for (const [name, q] of ground) for (const [u, v] of q) assert.ok(Math.hypot(u - x, v - y) > 2, `${k} at ${say(x, y)} in ${name}`); } });
});
test('trees stand on land, off the road, out of the stands and the buildings', () => {
  const raw = read('woods.bin'), W = new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), waters = [...LAKE, ...PONDS, ...RIVER], all = [...ground.values()].flat(); let n = 0;
  for (let i = 0; i < W.length; i += 3) { const x = W[i], y = W[i + 1]; if (x < -715 || x > 716 || y < -643 || y > 632) continue; n++; assert.ok(wall(x, y) < -1, `tree on the road at ${say(x, y)}`); for (const R of waters) assert.ok(!inside(R, x, y), `tree in the water at ${say(x, y)}`); for (const b of [...solid, ...PAVILIONS.map((k) => ({ k, P: ring(scenery.buildings[k]) }))]) assert.ok(!inside(b.P, x, y), `tree in building ${b.k}`); for (const [u, v] of all) assert.ok(Math.hypot(u - x, v - y) > 1.5, `tree in a stand at ${say(x, y)}`); }
  assert.ok(n > 1000, `${n} trees`);
});
test('shrubs of the paddock garden grow on land, clear of pavilions, walkways and the road', () => {
  const list = shrubs({ scenery }); assert.ok(list.length > 200, `${list.length} shrubs`); for (const [x, y, R] of list) { assert.ok(wall(x, y) < -3, say(x, y)); assert.ok(pit(x, y) > 12, say(x, y)); for (const P of LAKE) assert.ok(!inside(P, x, y), `in the water at ${say(x, y)}`); for (const k of PAVILIONS) assert.ok(!inside(ring(scenery.buildings[k]), x, y), `in pavilion ${k}`); for (const w of WALKS) for (const [a, b] of w) assert.ok(Math.hypot(a - x, b - y) > R + 0.9, `on a walkway at ${say(x, y)}`); }
});
test('the light masts stand behind the barriers, off the pit lane, out of the stands and the buildings, and only on the left of the long straight', () => {
  for (const [x, y] of MASTS) {
    const at = say(x, y), i = T.nearest(x, y), s = i * T.step; assert.ok(wall(x, y) < -1, `mast on the road at ${at}`); assert.ok(pit(x, y) > 12, `mast in the pit lane at ${at}`); for (const b of solid) assert.ok(!inside(b.P, x, y), `mast in building ${b.k}`); for (const [name, q] of ground) for (const [u, v] of q) assert.ok(Math.hypot(u - x, v - y) > 1.5, `mast at ${at} in ${name}`);
    if (s > 3700 && s < 4200) assert.ok((y - T.y[i]) * T.tx[i] - (x - T.x[i]) * T.ty[i] > 0, `mast on the right at ${at}`);
  }
});
