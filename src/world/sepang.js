// Sepang, Malaysia: the double grandstand between the two straights under its white leaf roofs, the round roof at Turn 15, the pit building, and what stands round them.
// Real, measured on the satellite picture: where everything stands, the number and size of the roof bays (59 on each straight, 18 round the tower), how far the roofs reach out, the cable pylons
// behind the Turn 1 and Turn 4 to 7 stands, SEPANG CIRCUIT on the roof, the folded roof of the pit building with its red terrace, the solar roofs, the zigzag canopies, the flag on the bank, the pond and the rows of palms beside it.
// Judged by eye: heights, numbers of rows, seat colours, how full each stand is. The roof of the round tower is drawn 1 to 2 m smaller than measured, so that it ends above the kerb.
// Guessed: every wall not seen from above, the kiosks, what the control tower looks like, which containers lie where, the colours of the zigzag canopies' posts.
import * as THREE from 'three';
import { canvasTexture, flooded, geometry, noiseMap, patch, pitBuilding, reindexed, rng, simplerFar, sunThrough, toWall, NOISE } from './util.js';
import { along, beside, frame } from './build.js';
import { seatLine } from './seating.js';
import { parkTrees } from './jungle.js';
import { pruned } from './pruned.js';
import { makeLake } from './lake.js';
import { PIPE, Site, banner, facing, lamps, marquee, rail, small, straight, tier } from './stands.js';
import { band } from './circuit.js';
import { outlines } from './barriers.js';
import { makeCrowd } from './crowd.js';
import LOOK from './look/sepang.js';

const r = rng(515), V = (x, y, z) => new THREE.Vector3(x, y, z), WALL = '#d3deee', LOW = -2.2;
const PRINTS = [['#0c2f6b', '#f2f0ea', 'SEPANG INTERNATIONAL CIRCUIT'], ['#c40d1a', '#f4f2ec', 'FORMULA 1'], ['#e9e7e1', '#a3141f', 'MALAYSIA'], ['#f0c22a', '#1a2350', 'SELAMAT DATANG'], ['#14171c', '#e9e7e1', 'SEPANG'], ['#0f6a5a', '#f2f0ea', 'SEPANG INTERNATIONAL CIRCUIT'], ['#1a2350', '#f0c22a', 'MALAYSIA'], ['#e9e7e1', '#14171c', 'SEPANG CIRCUIT']];

/** The six mapped stands, by their number in scenery.json. deep: metres from one row to the next. */
export const STANDS = {
  0: { name: 'F', kind: 'pylons', bays: 8, rows: 26, deep: 0.95, base: 2.6, rise: 0.52, seats: ['#c9ced1', '#2a5fa0'], stripe: 3, full: 0.8, prints: [0, 7], roof: [19.4, 21.6, 18.6], mast: 31, lettered: true },
  1: { name: 'Hillstand', kind: 'hill', bays: 53, rows: 9, deep: 0.88, base: 0.7, rise: 0.42, seats: ['#8f9698', '#7d8587', '#a4aaa9'], stripe: 1, full: 0.62, prints: [5, 2] },
  2: { name: 'K1', kind: 'pylons', bays: 10, rows: 22, deep: 1, base: 3.2, rise: 0.5, seats: ['#b7282f', '#d9d6cd'], stripe: 2, full: 0.86, prints: [2, 6, 1], roof: [18.2, 19.4, 17.6], mast: 27 },
  3: { name: 'Main', kind: 'leaves', bays: 59, rows: 20, deep: 0.86, base: 2.9, rise: 0.5, seats: ['#2b5c9e', '#dadcd8', '#2b5c9e'], stripe: 5, full: 0.93, prints: [0, 4] },
  4: { name: 'Back straight', kind: 'leaves', bays: 59, rows: 19, deep: 0.88, base: 3.3, rise: 0.51, seats: ['#c7a53a', '#8a8f90', '#b8bcba'], stripe: 7, full: 0.72, prints: [4, 2, 5] },
  5: { name: 'Turn 15', kind: 'round', bays: 9, rows: 8, deep: 0.9, base: 5.6, rise: 0.5, seats: ['#d7d9d6', '#b7282f'], stripe: 2, full: 0.88, prints: [6] } };
/** The round roof at Turn 15 and the fan where the two rows of leaves meet. */
export const TOWER = { x: 366, y: -31, r: 29, drum: 9 }, FAN = { x: 321, y: -34 };
const LEAF = { front: -6, mast: 17.8, back: 22 }; // metres out from the front line

/** Metres along and out from the curved front of a mapped stand, level in every bay. Outward is away from the track. */
function curved(st, reach) {
  const P = seatLine(st.front, reach), L = P[P.length - 1].s, xy = (s, o) => { const p = along(P, Math.max(0, Math.min(L, s))), e = s < 0 ? s : s > L ? s - L : 0; return [p.x + p.nx * o - p.ny * e, p.y + p.ny * o + p.nx * e]; };
  return { L, xy, bay: (z, mid) => { const p = along(P, Math.max(0, Math.min(L, mid))); return { z, yaw: Math.atan2(p.nx, -p.ny), at: (s, o, h) => { const [x, y] = xy(s, o); return V(x, z + h, -y); } }; } };
}
/** A smooth sheet through a grid of points, gathered per 300 m of land. */
function skin(site, m, grid, tone = 1) {
  const g = grid[0][0], key = `${m},${Math.floor(g.x / 300)},${Math.floor(g.z / 300)}`; if (!site.skins.has(key)) site.skins.set(key, { m, p: [], u: [], c: [], i: [] }); const q = site.skins.get(key), n = grid[0].length, b = q.p.length / 3;
  grid.forEach((row, i) => row.forEach((v, j) => { const k = tone * (0.94 + 0.06 * r()); q.p.push(v.x, v.y, v.z); q.u.push(i / (grid.length - 1), j / (n - 1)); q.c.push(k, k, k * 0.985); if (i && j) { const d = b + i * n + j, a = d - n; q.i.push(a - 1, d - 1, a, a, d - 1, d); } }));
}
const lerpKeys = (keys, v) => { let k = 1; while (k < keys.length - 1 && keys[k][0] < v) k++; const [a, p] = keys[k - 1], [b, q] = keys[k], t = Math.min(1, Math.max(0, (v - a) / (b - a))); return p + (q - p) * t * t * (3 - 2 * t); };

/** One leaf of the great roof: hung from the steel arms along both seams, sagging between them, with a scalloped front and arches at the back. Returns [out, height] at (u across, v from front to back). */
function leaf(u, v, top) {
  const x = 1 - Math.abs(2 * u - 1), g = Math.sin((x * Math.PI) / 2), front = LEAF.front + 0.7 * g + 1.1 * Math.abs(Math.sin(2 * Math.PI * u)) ** 0.8, back = LEAF.back - 3.6 * g, seam = lerpKeys([[0, 6.2], [0.45, 8], [0.84, 9.3], [1, 3.8]], v), mid = lerpKeys([[0, 5.5], [0.45, 5.9], [0.84, 6.8], [1, 6.9]], v);
  return [front + (back - front) * v, top + seam + (mid - seam) * g];
}
/** The steel over a seam: a mast at the back, two chords that taper to the front tip, and stays down to the back. */
function arm(K, at, top, low) {
  const head = top + 12.2, tip = at(0, LEAF.front, top + 6.4), H = at(0, LEAF.mast, head); K.pipe('paint', at(0, LEAF.mast, low), H, 0.34, 8, PIPE, 0.2);
  for (const e of [-1, 1]) { const m = at(e * 1.15, LEAF.mast - 1.6, top + 10.4); K.pipe('paint', tip, m, 0.13, 5, PIPE); K.pipe('paint', m, H, 0.1, 4, PIPE); K.pipe('paint', m, at(0, LEAF.back, top + 3.9), 0.1, 4, PIPE); for (const t of [0.35, 0.7]) K.pipe('paint', tip.clone().lerp(m, t), at(0, LEAF.front + (LEAF.mast - 1.6 - LEAF.front) * t, top + leaf(0, t * 0.8, 0)[1]), 0.06, 4, PIPE); }
  K.pipe('steel', H, tip.clone().lerp(H, 0.3), 0.04, 4); K.pipe('paint', at(0, LEAF.back, top + 3.9), at(0, LEAF.back - 1.6, low), 0.13, 5, PIPE); K.pipe('paint', at(0, LEAF.mast, top + 1.5), at(0, 6, top + 7.2), 0.12, 5, PIPE);
}

/** What breaks up the bare end wall of a stand: ribs that climb with the rows, a ledge, a door and slits of glass. at(e, o, h): e metres out from the wall. */
function relief(K, at, o, D, low, first) {
  const G = { at }, top = o.base + o.rows * o.rise, line = (q) => Math.min(top + 1, o.base + 0.9 + Math.max(0, (q - first) / o.deep) * o.rise); for (let q = 0.3; q < D + 2.6; q += 3.4) K.box('white', G, [0, 0.4], [q, q + 0.45], [low, line(q)], '#bccad8'); K.box('white', G, [0, 0.28], [0, D + 2.8], [2.7, 3.05], '#bccad8'); K.box('dark', G, [0, 0.06], [D - 1.8, D + 0.8], [low, 2.3]);
  for (let q = 7.4; q < D; q += 3.4) if (line(q) > 6.6) K.box('glass', G, [0, 0.08], [q + 0.4, q + 1.9], [4.2, Math.min(line(q) - 1.4, 6.6)]);
}

/** The two halves of the double grandstand. */
function leaves(C, site, st, o, k0) {
  const { F, low } = straight(C, st.front), w = F.l / o.bays, D = 0.6 + o.rows * o.deep, top = o.base + o.rows * o.rise, tint = o.seats, roofs = Math.floor((F.l - 11.5) / w); let folk = [];
  for (let k = 0; k < o.bays; k++) {
    // the frame is walked from the track's left, so on one side the tower is at the far end and on the other at the near end
    const a = k * w, b = a + w, [x, y] = F.ground(a + w / 2, 8), K = site.kitAt(x, y), G = { yaw: F.yaw, at: (s, q, h) => F.at(a + s, q, h) }, n = k0 + k;
    tier(K, F, folk, { s: [a, b], o: 0.6, h: o.base, rows: o.rows, deep: o.deep, rise: o.rise, gap: w, full: o.full * (n % 11 === 4 ? 0.55 : 1), seat: tint[Math.floor(n / o.stripe) % tint.length] });
    if (k % 2 || k === o.bays - 1) { site.blocks.push(folk); folk = []; }
    K.box('concrete', F, [a, b], [-0.05, 0.6], [low, o.base + 0.1], '#cdd6e0'); K.pipe('steel', F.at(a, 0.1, o.base + 1.1), F.at(b, 0.1, o.base + 1.1), 0.035, 4); for (let s = a; s < b; s += 2.5) K.pipe('steel', F.at(s, 0.1, o.base), F.at(s, 0.1, o.base + 1.1), 0.028, 4);
    if (r() > 0.1) banner(site.cloths, (u, q, h) => F.at(u, -0.1 - q * 0.3, h), a + 0.2, b - 0.2, o.base - 1.35, o.base + 0.02, o.prints[Math.floor(n / 2) % o.prints.length], true);
    // behind: a promenade under the seats, open galleries above it, seen from the mall between the two stands
    K.box('concrete', F, [a, b], [D, D + 2.8], [top - 0.35, top], '#c9d0d8'); K.box('concrete', F, [a, b], [D - 4.5, D + 2.8], [4.1, 4.5], '#c9d0d8'); K.box('dark', F, [a, b], [D - 4.6, D - 4.4], [low, top - 2.6]); K.box('white', F, [a, b], [D + 2.65, D + 2.85], [4.1, 5.6], WALL); K.box('white', F, [a, b], [D + 2.65, D + 2.85], [top - 0.4, top + 1.1], WALL);
    if (n % 3 !== 1) K.box(n % 4 === 0 ? 'glass' : 'white', F, [a + 0.8, b - 0.8], [D - 1.5, D - 1.3], [low, 3.6], n % 4 ? ['#dcd6c6', '#b7403a', '#d9b458'][n % 3] : null); K.box('concrete', F, [a - 0.3, a + 0.3], [D + 2, D + 2.7], [low, top], '#c9d0d8', 'tb');
    lamps(K, F, [[a + w / 2, D + 1, 4.05, 0.25], [a + w / 2, 7, top + 5.3, 0.3]]);
  }
  for (const [s, e] of [[0, -1], [F.l, 1]]) { const K = site.kitAt(...F.ground(s, 8)), q = s + e * 0.15; for (const z of [q, q - e * 0.3]) K.face('white', [F.at(z, 0, low), F.at(z, D + 2.8, low), F.at(z, D + 2.8, top + 1.1), F.at(z, D, top + 1.1), F.at(z, 0.6, o.base + 1.1), F.at(z, 0, o.base + 1.1)], WALL); relief(K, (t, e2, h) => F.at(q + e * t, e2, h), o, D, low, 0.6); }
  // which end the tower stands at
  const near = Math.hypot(F.ground(0, 0)[0] - TOWER.x, F.ground(0, 0)[1] - TOWER.y) < 100, from = near ? F.l - roofs * w : 0;
  for (let k = 0; k <= roofs; k++) {
    const a = from + k * w, K = site.kitAt(...F.ground(a, 8)); arm(K, (s, q, h) => F.at(a + s, q, h), top, low); if (k === roofs) break; const N = 12, J = 7, grid = [];
    for (let i = 0; i <= N; i++) { const row = []; for (let j = 0; j <= J; j++) { const [q, h] = leaf(i / N, j / J, top); row.push(F.at(a + (i / N) * w, q, h)); } grid.push(row); } skin(site, 'sail', grid);
  }
  // stair blocks in the mall behind
  for (const s of k0 ? [28, 72, 120, 172, 221, 274, 327, 405, 470] : [38, 126, 166, 226, 280, 324, 420, 505]) { const t = near ? F.l - s : s, K = site.kitAt(...F.ground(t, 24)); K.box('concrete', F, [t - 10, t + 10], [D + 2.8, D + 8.6], [low, 4.2], '#c6caca'); K.box('dark', F, [t - 8.6, t - 5], [D + 8.55, D + 8.65], [0, 2.7]); K.box('dark', F, [t + 5, t + 8.6], [D + 8.55, D + 8.65], [0, 2.7]); rail(K, F, [t - 10, t + 10], D + 8.4, 4.2, false); K.face('concrete', [F.at(t - 7, D + 2.9, 4.2), F.at(t + 7, D + 2.9, 4.2), F.at(t + 7, D + 2.9, top), F.at(t - 7, D + 2.9, top)], '#b9bdbd'); }
}

/** A stand under a flat white roof that hangs from cable pylons behind it: at Turn 1 and before Turn 7. */
function pylons(C, site, st, o) {
  const B = curved(st, st.depth + 2), L = B.L, w = L / o.bays, D = 1 + o.rows * o.deep, top = o.base + o.rows * o.rise, z = Math.max(...Array.from({ length: 20 }, (_, i) => C.groundZ(...B.xy((i * L) / 19, 0)))), low = Math.min(...Array.from({ length: 40 }, (_, i) => C.groundZ(...B.xy(((i % 20) * L) / 19, i < 20 ? 0 : st.depth)))) - z - 1.2, deck = st.depth, [h0, h1, h2] = o.roof, over = (v) => h0 + (h1 - h0) * Math.sin(v * Math.PI * 0.5) + (h2 - h1) * v * v;
  for (let k = 0; k < o.bays; k++) {
    const a = k * w, b = a + w, G = B.bay(z, a + w / 2), K = site.kitAt(...B.xy(a + w / 2, 8)), parts = Math.round(w / 9.5), P = w / parts; let folk = [];
    for (let q = 0; q < parts; q++) { const s0 = a + q * P, S = B.bay(z, s0 + P / 2); tier(K, S, folk, { s: [s0, s0 + P], o: 1, h: o.base, rows: o.rows, deep: o.deep, rise: o.rise, gap: P, full: o.full * (0.8 + 0.25 * r()), seat: o.seats[(k * parts + q) % o.stripe ? 0 : 1] }); K.box('concrete', S, [s0, s0 + P], [0, 1], [low, o.base + 0.1], '#cbd4de'); K.box('white', S, [s0, s0 + P], [D + 2.6, D + 2.85], [4.6, top + 1.1], o.lettered ? '#d3deee' : '#bccbd6'); K.box('dark', S, [s0, s0 + P], [D - 3, D - 2.8], [low, 4.6]); K.box('concrete', S, [s0, s0 + P], [D, D + 2.8], [top - 0.3, top], '#cdc8bc'); K.pipe('steel', S.at(s0, 0.15, o.base + 1.15), S.at(s0 + P, 0.15, o.base + 1.15), 0.035, 4); if (r() > 0.12) banner(site.cloths, (u, e, h) => S.at(u, -0.1 - e * 0.3, h), s0 + 0.2, s0 + P - 0.2, o.base - 1.3, o.base + 0.05, o.prints[(k + q) % o.prints.length], true); if (!o.lettered) K.box('glass', S, [s0 + 0.8, s0 + P - 0.8], [D + 2.85, D + 2.9], [top - 3.4, top - 1.2]); }
    site.blocks.push(folk);
    for (const [m, dh, tone] of [['sail', 0, 1.04], ['sail', -0.75, 0.85]]) { const grid = []; for (let i = 0; i <= 4; i++) { const row = []; for (let j = 0; j <= 6; j++) row.push(G.at(a + (i * w) / 4, -1.4 + (deck + 1.4) * (j / 6), over(j / 6) + dh)); grid.push(row); } skin(site, m, grid, tone); }
    for (const q of [-1.4, deck]) for (let i = 0; i < 4; i++) { const v = (q + 1.4) / (deck + 1.4); K.face('paint', [G.at(a + (i * w) / 4, q, over(v) - 0.75), G.at(a + ((i + 1) * w) / 4, q, over(v) - 0.75), G.at(a + ((i + 1) * w) / 4, q, over(v) + 0.1), G.at(a + (i * w) / 4, q, over(v) + 0.1)], '#d5d8d6'); }
    lamps(K, G, [[a + w * 0.3, 6, over(0.2) - 0.8, 0.35], [a + w * 0.7, 6, over(0.2) - 0.8, 0.35]]);
  }
  for (let k = 0; k <= o.bays; k++) { // at every seam a column in the back row, a beam under the roof, and behind most of them a pylon that holds the front up
    const s = Math.min(L - 0.3, Math.max(0.3, k * w)), G = B.bay(z, s), K = site.kitAt(...B.xy(s, 8)); K.pipe('paint', G.at(s, D + 1.4, low), G.at(s, D + 1.4, over(0.86) - 0.8), 0.32, 8, PIPE); for (let j = 0; j < 6; j++) { const p = (v) => G.at(s, -1.4 + (deck + 1.4) * v, over(v) - 1.05); K.pipe('paint', p(j / 6), p((j + 1) / 6), 0.24, 5, PIPE); const t = (v) => G.at(s, -1.4 + (deck + 1.4) * v, over(v) + 0.06); K.pipe('dark', t(j / 6), t((j + 1) / 6), 0.07, 3); }
    if (k === 0 || k === o.bays) { const e = k ? 0.1 : -0.1; K.face('white', [G.at(s + e, 0, low), G.at(s + e, D + 2.8, low), G.at(s + e, D + 2.8, top + 1.1), G.at(s + e, D, top + 1.1), G.at(s + e, 1, o.base + 1.1), G.at(s + e, 0, o.base + 1.1)], WALL); relief(K, (t, q, h) => G.at(s + (k ? 0.12 + t : -0.12 - t), q, h), o, D, low, 1); continue; }
    const head = G.at(s, deck + 2.6, o.mast), foot = (e, q) => { const [x, y] = B.xy(s + e, q); return V(x, C.groundZ(x, y) - 0.5, -y); }; for (const e of [-2.6, 2.6]) K.pipe('paint', foot(e, deck + 1.6), head, 0.3, 7, PIPE, 0.16); K.pipe('paint', foot(0, deck + 7), head, 0.2, 6, PIPE);
    for (const [e, v] of [[0, 0.22], [-w * 0.28, 0.42], [w * 0.28, 0.42], [0, 0.62], [-w * 0.2, 0.86], [w * 0.2, 0.86]]) K.pipe('steel', head, G.at(s + e, -1.4 + (deck + 1.4) * v, over(v) + 0.1), 0.055, 4); 
  }
  if (o.lettered) { // the name on the roof, read from the track side of the picture: it runs from the far end back to the start
    const G = B.bay(z, L / 2); for (const [text, s0, s1] of [['SEPANG', 130.5, 83.5], ['CIRCUIT', 61.5, 18.5]]) { const grid = [], pos = [], uv = [], idx = [], n = 7; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const q = 8.6 + (10.8 * j) / n, p = G.at(s0 + ((s1 - s0) * i) / n, q, over((q + 1.4) / (deck + 1.4)) + 0.45); pos.push(p.x, p.y, p.z); uv.push(i / n, j / n); if (i && j) { const d = i * (n + 1) + j, c = d - n - 1; idx.push(c - 1, d - 1, c, c, d - 1, d); } }
      const mat = flooded(new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide, transparent: true, alphaTest: 0.35, map: canvasTexture(1024, 236, (c, W, H) => { c.fillStyle = '#5c6058'; c.font = `italic 900 ${H * 1.12}px "Titillium Web", system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, W / 2, H * 0.54, W * 0.98); }, { wrap: false }) }), site.flood, 0.1); site.mesh(geometry(pos, idx, { uv: [uv, 2] }), mat, false).name = 'letters'; } }
}

/** The long low stand on the bank outside Turns 9 to 11: benches of seats on the grass under a row of small white awnings. */
function hill(C, site, st, o) {
  const B = curved(st, st.depth + 3), w = B.L / o.bays, D = 0.8 + o.rows * o.deep, top = o.base + o.rows * o.rise; let folk = [];
  for (let k = 0; k < o.bays; k++) {
    const a = k * w, b = a + w, m = a + w / 2, z = Math.max(C.groundZ(...B.xy(m, 0)), C.groundZ(...B.xy(m, 6)) - 1.5), low = Math.min(C.groundZ(...B.xy(m, 0)), C.groundZ(...B.xy(m, 12))) - z - 1.2, G = B.bay(z, m), K = site.kitAt(...B.xy(m, 5)), gapHere = k % 9 === 8;
    if (!gapHere) tier(K, G, folk, { s: [a, b], o: 0.8, h: o.base, rows: o.rows, deep: o.deep, rise: o.rise, gap: w, full: o.full * (0.6 + 0.7 * r()), seat: o.seats[k % 3] }); if (k % 3 === 2 || k === o.bays - 1) { site.blocks.push(folk); folk = []; }
    K.box('concrete', G, [a, b], [0, 0.8], [low, o.base + 0.1], '#bdb7a9'); if (gapHere) K.face('concrete', [G.at(a, 0.8, o.base), G.at(b, 0.8, o.base), G.at(b, D, top), G.at(a, D, top)], '#aaa596'); K.box('concrete', G, [a, b], [D, D + 2.2], [low, top], '#b5afa1'); 
    K.pipe('steel', G.at(a, 0.15, o.base + 1.1), G.at(b, 0.15, o.base + 1.1), 0.03, 4); for (const s of [a, m]) K.pipe('steel', G.at(s, 0.15, o.base), G.at(s, 0.15, o.base + 1.1), 0.025, 4); K.pipe('steel', G.at(a, D + 2.1, top + 1.1), G.at(b, D + 2.1, top + 1.1), 0.03, 4);
    if (k % 3 === 1 && r() < 0.8) banner(site.cloths, (u, q, h) => G.at(u, -0.08 - q * 0.2, h), a + 0.3, b - 0.3, o.base - 0.55, o.base + 0.95, o.prints[k % 2], true);
    // each awning is a sheet arched over one bay, held by a leaning mast behind the last row
    const N = 6, J = 4, grid = [], H = top + 3.1, lift = 0.12 * Math.sin(k * 2.3); for (let i = 0; i <= N; i++) { const row = []; for (let j = 0; j <= J; j++) { const u = i / N, v = j / J, x = Math.sin(Math.PI * u); row.push(G.at(a + u * w, -0.9 + 0.8 * x * (1 - v) + (st.depth + 0.4) * v - 0.7 * x * v, H + lift + 0.75 * x + 1.1 * (1 - v) ** 1.4 - 0.3 * v)); } grid.push(row); } skin(site, 'sail', grid, 0.95);
    const E = (q) => G.at(a, q, H + lift + 1.1 * (1 - (q + 0.9) / (st.depth + 0.4)) ** 1.4 - 0.12); K.pipe('paint', G.at(a, D + 1.6, low), G.at(a, D + 1, H + 2.6), 0.13, 6, PIPE, 0.09); K.pipe('paint', E(-0.8), E(5), 0.07, 4, PIPE); K.pipe('paint', E(5), E(st.depth - 0.6), 0.07, 4, PIPE); K.pipe('steel', G.at(a, D + 1, H + 2.6), E(1), 0.03, 3); K.pipe('steel', G.at(a, D + 1, H + 2.6), E(st.depth - 0.6), 0.03, 3);
  }
}

/** The round end at Turn 15: seats on a drum, under a roof like an open flower on one mast, and the fan of leaves that joins it to the double stand. */
function round(C, site, st, o) {
  const B = curved(st, o.rows * o.deep + 2), w = B.L / o.bays, top = o.base + o.rows * o.rise, z = -0.2, K = site.kitAt(TOWER.x, TOWER.y), polar = (cx, cy) => (a, q, h) => V(cx + Math.cos(a) * q, z + h, -(cy + Math.sin(a) * q)), T = polar(TOWER.x, TOWER.y), folk = [];
  for (let k = 0; k < o.bays; k++) { const a = k * w, b = a + w, G = B.bay(z, a + w / 2); tier(K, G, folk, { s: [a, b], o: 0.6, h: o.base, rows: o.rows, deep: o.deep, rise: o.rise, gap: w, full: o.full, seat: o.seats[k % 2] }); K.box('white', G, [a, b], [-0.05, 0.6], [LOW, o.base + 0.1], WALL); K.box('glass', G, [a + 0.5, b - 0.5], [-0.12, -0.04], [2.2, 4]); K.pipe('steel', G.at(a, 0.1, o.base + 1.1), G.at(b, 0.1, o.base + 1.1), 0.035, 4); banner(site.cloths, (u, q, h) => G.at(u, -0.1 - q * 0.2, h), a + 0.2, b - 0.2, o.base - 1.1, o.base + 0.9, o.prints[0], true); }
  site.blocks.push(folk);
  // the core behind the seats: a round building with a glass gallery, and a terrace that runs back to the double stand
  const ring = (m, q, h0, h1, c, n = 28) => { for (let i = 0; i < n; i++) { const a = (i * Math.PI * 2) / n, b = ((i + 1) * Math.PI * 2) / n; K.face(m, [T(a, q, h0), T(b, q, h0), T(b, q, h1), T(a, q, h1)], c); } }, disc = (m, q, h, c, n = 28) => K.face(m, Array.from({ length: n }, (_, i) => T((i * Math.PI * 2) / n, q, h)), c);
  ring('white', TOWER.drum, LOW, 9.6, WALL); ring('glass', TOWER.drum - 0.4, 9.6, 12.6); ring('white', TOWER.drum + 0.5, 12.6, 13.4, WALL); disc('concrete', TOWER.drum + 0.5, 13.4, '#c4bfb2');
  { const P = [[333, -16], [352, -13.5], [372, -13], [383, -20], [383, -39], [372, -47], [352, -50.5], [336, -54]].map(([x, y]) => [x, y]), h = 5.4; K.face('concrete', P.slice().reverse().map(([x, y]) => V(x, z + h, -y)), '#c9c4b8'); P.forEach(([x, y], i) => { const [u, v] = P[(i + 1) % P.length]; K.face('white', [V(x, z + LOW, -y), V(u, z + LOW, -v), V(u, z + h + 1, -v), V(x, z + h + 1, -y)], WALL); }); }
  // 18 petals: ridges under the trusses, sagging between, the edge scalloped
  const n = 18, R = TOWER.r, up = (t) => 33.5 - 10.4 * t ** 0.82; for (let k = 0; k < n; k++) {
    const a0 = ((k - 0.5) * Math.PI * 2) / n, da = (Math.PI * 2) / n, grid = []; for (let i = 0; i <= 8; i++) { const u = i / 8, x = Math.sin(Math.PI * u), row = []; for (let j = 0; j <= 7; j++) { const t = j / 7, q = 2 + (R - 2 - 1.5 * x + 0.5 * Math.sin(2 * Math.PI * u) ** 2) * t; row.push(T(a0 + u * da, q, up(t) - 1.5 * x * t ** 0.8)); } grid.push(row); } skin(site, 'sail', grid);
    const tip = T(a0, R + 0.2, up(1) + 0.1), hub = T(a0, 1.6, 36.4); for (const e of [-1, 1]) { const m = T(a0 + (e * 0.75) / 9, 9, up(0.3) + 2.5); K.pipe('paint', hub, m, 0.17, 5, PIPE); K.pipe('paint', m, tip, 0.17, 5, PIPE, 0.1); K.pipe('paint', m, T(a0, 9, up(0.27)), 0.07, 4, PIPE); K.pipe('paint', m.clone().lerp(tip, 0.5), T(a0, 19, up(0.63)), 0.06, 4, PIPE); }
    if (k % 2 === 0) K.pipe('paint', T(a0, TOWER.drum - 1, 13.4), T(a0, 17.5, up(0.57) - 0.1), 0.2, 6, PIPE); lamps(K, { at: (s, q, h) => T(a0 + s / 14, 14 + q, h) }, [[0, 0, up(0.44) - 0.7, 0.3]]);
  }
  K.pipe('paint', T(0, 0, 13), T(0, 0, 38.5), 1, 14, '#c9cccb', 0.5); K.pipe('dark', T(0, 0, 35.4), T(0, 0, 36.8), 1.9, 16); K.pipe('steel', T(0, 0, 38), T(0, 0, 42), 0.07, 5);
  // the fan: seven leaves from a second mast
  const Q = polar(FAN.x, FAN.y), top2 = 12.9, far = (a) => 15 + 11.5 * Math.sin(a) ** 2, m = 8, span = Math.PI * 1.02; for (let k = 0; k < m; k++) { const a0 = -span / 2 + (k * span) / m, da = span / m, grid = []; for (let i = 0; i <= 8; i++) { const u = i / 8, x = Math.sin(Math.PI * u), row = []; for (let j = 0; j <= 6; j++) { const t = j / 6, a = a0 + u * da; row.push(Q(a, 1 + (far(a) - 1 - 1.1 * x) * t, top2 + 10 - 3.4 * t - 1.3 * x * t)); } grid.push(row); } skin(site, 'sail', grid); }
  for (let k = 0; k <= m; k++) { const a = -span / 2 + (k * span) / m; K.pipe('paint', Q(a, 0.6, top2 + 12), Q(a, far(a), top2 + 6.8), 0.15, 5, PIPE, 0.09); } K.pipe('paint', Q(0, 0, LOW), Q(0, 0, top2 + 12.6), 0.6, 10, PIPE, 0.35);
}

// ---------- the pits
/** The pit building: garages (pit.js draws those), a glass floor behind a balcony, and a roof of folded plates that runs out into 21 points over the pit lane. */
function pits(C, site) {
  const K = site.near, B = pitBuilding(C), L = C.lane, z = Math.max(...[...L.boxes].map((s) => L.z[Math.round(s)] - 0.02)), F = L.right > 0 ? frame(B.a, B.b, z) : frame(B.b, B.a, z), l = F.l, D = Math.min(24, B.depth), T1 = 5.6, T2 = 9.9, H = 14.6, o0 = F.ground(0, 0), sOf = (x, y) => (x - o0[0]) * F.ux + (y - o0[1]) * F.uy, folk = [], SKIN = '#99a8aa';
  const east = sOf(79, 8) < l / 2 ? 1 : -1, S = (x) => (east > 0 ? sOf(79, 8) + (79 - x) : sOf(79, 8) - (79 - x)); // metres along for a map x, whichever way the frame runs
  const seg = (x0, x1) => [Math.max(0, Math.min(S(x0), S(x1))), Math.min(l, Math.max(S(x0), S(x1)))], tail = seg(64, 80), terrace = seg(31, 50), main = seg(-252, 64);
  K.box('white', F, [0, l], [9.2, D], [-2, T2], '#d0dbe6', 'tb'); for (const s of [0, l - 0.3]) K.box('white', F, [s, s + 0.3], [0, D], [-2, T2 + 1], WALL); for (const [s, e] of [[0, -1], [l, 1]]) { const G = { at: (t, q, h) => F.at(s + e * t, q, h) }; for (const h of [1, T1 + 0.9]) for (let q = 1.5; q < D - 3; q += 4) K.box('glass', G, [0, 0.07], [q, q + 3], [h, h + 2.6]); K.box('white', G, [0, 0.3], [0, D], [T1 - 0.2, T1 + 0.3], '#dfe6ec'); }
  K.box('concrete', F, [0, l], [-3.4, D], [T1 - 0.05, T1 + 0.35], '#d3d3cb'); K.box('paint', F, [0, l], [-3.55, -3.4], [T1 - 0.5, T1 + 0.5], '#dfe3e1'); K.box('concrete', F, [0, l], [-1.6, D + 0.6], [T2 - 0.25, T2 + 0.15], '#cfcfc6'); K.box('paint', F, [0, l], [-1.75, -1.6], [T2 - 0.55, T2 + 0.3], '#dfe3e1'); K.box('glass', F, [0.4, l - 0.4], [1.4, 1.5], [T1 + 0.35, T2 - 0.25]); rail(K, F, [0, l], -3.3, T1 + 0.35);
  // top floor: a glass wall under the points, set back at the red terrace over the winners' podium
  for (const [a, b] of east > 0 ? [[tail[1], terrace[0]], [terrace[1], main[1]]] : [[main[0], terrace[0]], [terrace[1], tail[0]]]) if (b > a) { K.box('glass', F, [a, b], [2.2, 2.35], [T2 + 0.15, H - 0.9]); K.box('white', F, [a, b], [D - 0.3, D], [T2, H - 2.4], WALL); rail(K, F, [a, b], -1.5, T2 + 0.15, false); }
  K.box('paint', F, terrace, [-1.5, 8.6], [T2 + 0.15, T2 + 0.22], '#a8343a'); K.box('glass', F, terrace, [8.6, 8.75], [T2 + 0.2, H - 1.2]); rail(K, F, terrace, -1.4, T2 + 0.2); { const c = (terrace[0] + terrace[1]) / 2; for (const [e, h] of [[0, 1], [-2.2, 0.7], [2.2, 0.5]]) K.box('white', F, [c + e - 1, c + e + 1], [0.6, 2.4], [T2 + 0.2, T2 + 0.2 + h], '#ecebe6'); K.box('paint', F, [c - 6, c + 6], [4.4, 4.6], [T2 + 0.2, T2 + 4], '#1a2350'); }
  // the roof, one fold to every 16.4 m: two seams with a knee, and a point between them
  const n = 19, w = (main[1] - main[0]) / n, back = D + 1.4; for (let k = 0; k < n; k++) {
    const a = main[0] + k * w, b = a + w, m = a + w / 2, cut = m > terrace[0] - 1 && m < terrace[1] + 1, kn = cut ? 8.4 : 3.6, P = (s, q, h) => F.at(s, q, h), Bk = [P(a, back, H - 1.6), P(b, back, H - 1.6)], Kn = [P(a, kn, H + 0.9), P(b, kn, H + 0.9)], up = SKIN, side = ['#a4b1b3', '#919fa2'];
    const plates = [[[Bk[0], Bk[1], Kn[1], Kn[0]], up]]; if (!cut) { const tip = P(m, -5.2, H + 1.5), fa = P(a, -1.9, H - 0.6), fb = P(b, -1.9, H - 0.6); plates.push([[Kn[0], Kn[1], tip], up], [[Kn[0], tip, fa], side[0]], [[Kn[1], fb, tip], side[1]]); for (const s of [a, b]) { K.pipe('paint', P(s, 1.8, T2), P(s, kn, H + 0.7), 0.13, 5, '#7f8d8f'); } for (const t of [a, b]) K.pipe('paint', P(t, kn, H + 1), tip, 0.09, 4, '#7f8d8f'); K.pipe('paint', P(m, 0.4, T2), P(m, -4.2, H + 1.2), 0.12, 5, '#7f8d8f'); }
    for (const [V4, c] of plates) { K.face('sail', V4, c); K.face('sail', V4.map((v) => v.clone().add(V(0, -0.22, 0))), '#c4d2d6'); }
    for (const s of [a, b]) K.pipe('paint', P(s, back, H - 1.45), P(s, kn, H + 1), 0.1, 4, '#76858a'); 
    if (k > 0 && k < n - 1 && !cut) { const q0 = 9.4, q1 = 15.4, hh = (q) => H + 0.9 - (2.5 * (q - kn)) / (back - kn) + 0.4; for (const [e0, e1] of k % 4 === 2 ? [[0.12, 0.88]] : [[0.1, 0.48], [0.52, 0.9]]) K.face('glass', [P(a + w * e0, q1, hh(q1)), P(a + w * e1, q1, hh(q1)), P(a + w * e1, q0, hh(q0)), P(a + w * e0, q0, hh(q0))]); }
    lamps(K, F, [[m, -1, T1 - 0.1, 0.3], [m, 5, T2 - 0.3, 0.3]]);
  }
  for (let s = 0.5; s < l; s += 0.75) { const quiet = 0.3 + 0.45 * Math.abs(Math.sin(s / 23)); if (r() < quiet) folk.push(new THREE.Matrix4().makeRotationY(facing(F) + (r() - 0.5) * 0.9).setPosition(F.at(s, -2.9 + 2.2 * r() ** 2, T1 + 0.82))); if (r() < quiet * 0.5) folk.push(new THREE.Matrix4().makeRotationY(facing(F) + (r() - 0.5)).setPosition(F.at(s, -1.2 + 2.4 * r() ** 2, T2 + 0.62))); }
  const step = Math.ceil(folk.length / 4); for (let k = 0; k < 4; k++) site.blocks.push(folk.slice(k * step, (k + 1) * step));
  // round tower at the Turn 1 end
  const drum = (s, q, R, h0, h1, m, c, N = 20) => { for (let i = 0; i < N; i++) { const a = (i * 2 * Math.PI) / N, b = ((i + 1) * 2 * Math.PI) / N, p = (t, h) => F.at(s + Math.cos(t) * R, q + Math.sin(t) * R, h); K.face(m, [p(a, h0), p(b, h0), p(b, h1), p(a, h1)], c); } K.face(m === 'glass' ? 'concrete' : m, Array.from({ length: N }, (_, i) => F.at(s + Math.cos((i * 2 * Math.PI) / N) * R, q + Math.sin((i * 2 * Math.PI) / N) * R, h1)), c); };
  const west = S(-257) , W = Math.max(8.2, Math.min(l - 8.2, west)); drum(W, 7.6, 7.6, -2, 4.4, 'white', WALL); drum(W, 7.6, 7.2, 4.4, 7.4, 'glass'); drum(W, 7.6, 7.6, 7.4, 8.8, 'white', WALL); drum(W, 7.6, 7.2, 8.8, 12, 'glass'); drum(W, 7.6, 7.7, 12, 13.6, 'white', WALL); drum(W, 7.6, 6.3, 13.6, 16.4, 'glass'); drum(W, 7.6, 7.2, 16.4, 17.1, 'white', '#f0efe9');
  // the start tower: a bay window under a crown of folded plates, and the lift shaft with race control behind it
  { const c = S(60), R = 8.4; drum(c, 3.6, R, T1 + 0.2, T1 + 1.3, 'white', WALL); drum(c, 3.6, R - 0.3, T1 + 1.3, H + 0.6, 'glass'); drum(c, 3.6, R + 0.1, H + 0.6, H + 1.6, 'white', WALL); const hub = F.at(c, 8, H + 7.4), N = 7; for (let i = 0; i < N; i++) { const t = (j) => Math.PI + (j * Math.PI) / N, p = (j, q, h) => F.at(c + Math.cos(t(j)) * q, 6 + Math.sin(t(j)) * q, h); K.face('paint', [hub, p(i, 9.4, H + 1.9), p(i + 0.5, 11.6, H + 3.2)], '#b4c4c4'); K.face('paint', [hub, p(i + 0.5, 11.6, H + 3.2), p(i + 1, 9.4, H + 1.9)], '#a5b6b6'); K.pipe('paint', hub, p(i + 0.5, 11.6, H + 3.3), 0.1, 4, '#76858a'); }
    K.box('white', F, [c - 4.6, c + 4.6], [10, 19.5], [-2, 23.5], '#dcdad1'); K.box('glass', F, [c - 5.4, c + 5.4], [9.2, 20.3], [23.5, 27]); K.box('white', F, [c - 6, c + 6], [8.6, 20.9], [27, 27.8], '#ecebe5'); for (const h of [11, 14.5, 18, 21]) K.box('glass', F, [c - 4.65, c + 4.65], [11.6, 17.9], [h, h + 1.4]); K.pipe('steel', F.at(c, 15, 27.8), F.at(c, 15, 34), 0.09, 5); for (const e of [-3, 2.4]) K.pipe('steel', F.at(c + e, 13, 27.8), F.at(c + e, 13, 31), 0.05, 4); }
  if (tail[1] - tail[0] > 4) { K.box('white', F, tail, [0.5, D], [T2, T2 + 3.4], '#e4e4dd'); K.box('glass', F, [tail[0] + 0.6, tail[1] - 0.6], [0.4, 0.5], [T2 + 0.6, T2 + 2.9]); const e = tail[0] < l / 2 ? tail[0] : tail[1]; K.box('glass', F, [e - 0.08, e + 0.08], [2, D - 2], [T2 + 0.7, T2 + 2.8]); K.box('paint', F, [tail[0] - 0.4, tail[1] + 0.4], [-0.6, D + 0.4], [T2 + 3.4, T2 + 3.75], '#dfe3e1'); }
  // the paddock side: strips of glass, a stair at every other seam, and the small white tents the teams sit under
  for (let k = 0; k < n; k++) { const a = main[0] + k * w; K.box('glass', F, [a + 1.4, a + w - 1.4], [D, D + 0.06], [T1 + 0.9, T1 + 3]); K.box('dark', F, [a + 2, a + w - 5], [D - 0.02, D + 0.05], [-0.3, 3.3]); K.box('white', F, [a - 0.4, a + 0.4], [D, D + 0.7], [-2, H - 2], WALL, 'tb'); if (k % 5 === 4) continue; const c = a + w * 0.5, g = []; for (let i = 0; i <= 6; i++) { const row = []; for (let j = 0; j <= 3; j++) row.push(F.at(c - 4 + (8 * i) / 6, D + 3.4 + (6.4 * j) / 3, 3 + 1.5 * Math.sin((Math.PI * i) / 6) + 0.15 * Math.sin((Math.PI * j) / 3))); g.push(row); } skin(site, 'sail', g); for (const e of [-4, 4]) for (const q of [3.4, 9.8]) K.pipe('paint', F.at(c + e, D + q, -1.5), F.at(c + e, D + q, 3), 0.07, 5, PIPE); K.box('wood', F, [c - 2.4, c + 2.4], [D + 5, D + 6.6], [0, 0.8], '#8d6c4a', 'b'); }
}

// ---------- the other buildings, by their number in scenery.json
export const SOLAR = [4, 36, 37, 38, 39, 40, 41, 42], CANOPIES = [45, 91, 92, 93, 107];
const DECKS = { 1: ['#a9ada4', 6.6], 2: ['#a3a79f', 6.2], 17: ['#7a8078', 8.4], 6: ['#9aa09a', 7.6], 101: ['#e6e6df', 5.4], 99: ['#8f958f', 4.6], 25: ['#6f756e', 6.8], 26: ['#6c716b', 4.6], 0: ['#6f756f', 9], 44: ['#6f756f', 9], 47: ['#7d9cba', 6.5], 20: ['#dfe2e0', 6], 95: ['#dcdfdc', 6.4] };
/** A flat roof inside a pale edge. The two never lie over each other: from far above they would flicker. */
function deck(K, F, [s0, s1], [o0, o1], h, m, roof, edge = 1.3) {
  for (const o of [[o0, o0 + edge], [o1 - edge, o1]]) K.box('paint', F, [s0, s1], o, [h - 0.5, h], '#e6e8e4'); for (const s of [[s0, s0 + edge], [s1 - edge, s1]]) K.box('paint', F, s, [o0 + edge, o1 - edge], [h - 0.5, h], '#e6e8e4'); K.box(m, F, [s0 + edge, s1 - edge], [o0 + edge, o1 - edge], [h - 0.5, h - 0.15], roof);
}
function houses(C, site) {
  small(C, site, { taken: new Set([3, ...CANOPIES]), special: (k, { F, l, w, lo, n }) => {
    const K = site.kitAt(...F.ground(l / 2, w / 2));
    if (SOLAR.includes(k)) { // team buildings: two floors of glass and plaster under a wide flat roof covered in solar panels
      const h = 7.4; K.box('white', F, [1, l - 1], [1, w - 1], [lo, h], ['#e9e6dc', '#dfe0da', '#ece4d2'][n % 3], 'b'); for (const o of [0.9, w - 0.98]) for (const e of [0.7, 4.3]) K.box('glass', F, [2, l - 2], [o, o + 0.08], [e, e + 2.3]); for (const s of [0.9, l - 0.98]) K.box('glass', F, [s, s + 0.08], [3, w - 3], [4.3, 6.6]); K.box('concrete', F, [0, l], [0, w], [3.45, 3.75], '#c8c4b8'); K.box('paint', F, [-0.4, l + 0.4], [-0.4, w + 0.4], [h, h + 0.5], '#6b6d67');
      const cols = Math.floor((l - 2) / 2.1); for (let i = 0; i < cols; i++) for (const [a, b] of [[0.9, w * 0.47], [w * 0.52, w - 0.9]]) K.box('panel', F, [1 + i * 2.1, 2.95 + i * 2.1], [a, b], [h + 0.62, h + 0.7], null, 'b'); for (let s = 0; s <= l; s += l / 4) for (const o of [0, w]) K.pipe('paint', F.at(s, o, lo), F.at(s, o, h), 0.13, 6, PIPE); return true; }
    const d = DECKS[k]; if (!d) return false; const [roof, h] = d;
    if (k === 25) { // the south paddock: a row of garages that open on the back straight's own pit lane
      const front = F.ground(l / 2, 0)[1] > F.ground(l / 2, w)[1] ? 0 : w, e = front ? 1 : -1; K.box('white', F, [0, l], [0, w], [lo, h - 0.5], '#d8d5ca', 'b'); K.box('ribbed', F, [-0.8, l + 0.8], [front ? -0.6 : -3.2, front ? w + 3.2 : w + 0.6], [h - 0.5, h], roof); for (let s = 2, i = 0; s < l - 6; s += 6.2, i++) K.box(i % 5 === 2 ? 'dark' : 'ribbed', F, [s, s + 5], [front + e * 0.05 - 0.05, front + e * 0.05 + 0.05], [lo, 3.9], i % 5 === 2 ? null : '#b9bdba'); K.box('paint', F, [0, l], [front + e * 0.1 - 0.06, front + e * 0.1 + 0.06], [4.3, 5.3], '#1a2350'); return true; }
    if (k === 17) { for (const [a, b] of [[0, w * 0.42], [w * 0.58, w]]) { K.box('white', F, [0.6, l - 0.6], [a + 0.6, b - 0.6], [lo, h - 0.6], '#dcdad0', 'b'); deck(K, F, [0, l], [a, b], h, 'paint', roof); for (let s = 4; s < l - 6; s += 8) K.box('dark', F, [s, s + 5], [a + 0.5, a + 0.62], [lo, 4]); } K.box('white', F, [l * 0.9, l], [w * 0.3, w * 0.7], [lo, h - 1], '#dcdad0'); return true; }
    K.box('white', F, [0.4, l - 0.4], [0.4, w - 0.4], [lo, h - 0.5], '#e2dfd5', 'b'); deck(K, F, [0, l], [0, w], h, 'ribbed', roof); for (const o of [0.32, w - 0.4]) { K.box('glass', F, [1.6, l - 1.6], [o, o + 0.08], [1, Math.min(3.2, h - 1)]); if (h > 6) K.box('glass', F, [1.6, l - 1.6], [o, o + 0.08], [4.2, h - 1]); } for (let s = 0.8; s < l; s += 4.4) for (const o of [0.1, w - 0.1]) K.box('white', F, [s, s + 0.5], [o - 0.2, o + 0.2], [lo, h - 0.5], '#d3d0c6', 'tb'); return true;
  } });
  for (const k of CANOPIES) { const p = C.scenery.buildings[k].p, P = []; for (let i = 0; i < p.length; i += 2) P.push([p[i], p[i + 1]]); const K = site.kitAt(...P[0]), z = Math.max(...P.map((q) => C.groundZ(...q))) + 4.4; K.face('paint', P.map(([x, y]) => V(x, z, -y)), '#e2e4e0'); P.forEach(([x, y], i) => { const [u, v] = P[(i + 1) % P.length]; K.face('paint', [V(x, z - 0.35, -y), V(u, z - 0.35, -v), V(u, z + 0.02, -v), V(x, z + 0.02, -y)], '#d3d6d2'); if (i % 3 === 0) K.pipe('paint', V(x, C.groundZ(x, y) - 0.3, -y), V(x, z - 0.2, -y), 0.11, 6, PIPE); }); }
}

/** Zigzag canopies over the paths of the mall, red triangles against white ones: points along the middle of each. */
export const ZIGZAG = [[[-246, -81], [-239, -86], [-228, -90], [-214, -92], [-200, -89], [-188, -82], [-183, -78]], [[-131, -76], [-115, -80], [-100, -82], [-85, -79], [-70, -73], [-58, -66]], [[-238, -133], [-228, -122], [-220, -118], [-206, -116], [-192, -117], [-180, -113], [-168, -103], [-155, -95], [-140, -92], [-124, -93], [-112, -99], [-101, -107]], [[89, -75], [97, -66], [108, -57], [122, -54], [135, -54], [148, -58], [160, -63], [172, -61], [184, -55], [196, -48.5], [212, -45.5], [230, -46], [250, -48]]];
function mall(C, site) {
  for (const line of ZIGZAG) { const P = seatLine(line.flat(), 1), L = P[P.length - 1].s, n = Math.round(L / 2.6), K = site.kitAt(...line[2]), at = (s, o, h) => { const p = along(P, Math.min(L, Math.max(0, s))); return V(p.x + p.nx * o, h - 0.3, -(p.y + p.ny * o)); };
    for (let k = 0; k < n; k++) { const a = (k * L) / n, b = ((k + 1) * L) / n, m = (a + b) / 2, h = 5.1 + 0.25 * Math.sin(k); K.face('cloth', [at(a, -2.1, h), at(b, -2.1, h), at(m, 2.1, h + 0.5)], '#b4574c'); K.face('cloth', [at(m, 2.1, h + 0.5), at(b, -2.1, h), at(b + (b - a) / 2, 2.1, h + 0.5)], '#e9e4da'); if (k % 3 === 0) K.pipe('paint', at(a, 0, -0.6), at(a, 0, h + 0.2), 0.09, 6, PIPE); } }
}
/** The flag of Malaysia laid out on the bank beside the Turn 1 stand, waving, as it lies there on the picture: its upper and lower edge from the pole to the fly. */
export const FLAG = { upper: [[-563, 97], [-578, 102], [-598, 111], [-619, 117]], lower: [[-572, 73], [-588, 90], [-603, 102], [-621, 112]] };
function flag(C, site) {
  const N = 40, J = 8, at = (P, t) => { const q = t * (P.length - 1), i = Math.min(P.length - 2, Math.floor(q)), f = q - i; return [P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f]; }, pos = [], uv = [], idx = []; for (let i = 0; i <= N; i++) { const a = at(FLAG.lower, i / N), b = at(FLAG.upper, i / N); for (let j = 0; j <= J; j++) { const x = a[0] + ((b[0] - a[0]) * j) / J, y = a[1] + ((b[1] - a[1]) * j) / J; pos.push(x, C.groundZ(x, y) + 0.35, -y); uv.push(i / N, j / J); if (i && j) { const d = i * (J + 1) + j, c = d - J - 1; idx.push(c - 1, d - 1, c, c, d - 1, d); } } }
  site.mesh(geometry(pos, idx, { uv: [uv, 2] }), flooded(new THREE.MeshStandardMaterial({ roughness: 0.95, side: THREE.DoubleSide, map: canvasTexture(1024, 512, malaysia, { wrap: false }) }), site.flood, 0.1), false).name = 'flag';
}
/** Fourteen stripes, a blue corner, a crescent and a star with fourteen points. */
function malaysia(c, w, h) {
  for (let k = 0; k < 14; k++) { c.fillStyle = k % 2 ? '#e2ddd2' : '#ad3a38'; c.fillRect(0, (k * h) / 14, w, h / 14 + 1); } c.fillStyle = '#1b2452'; c.fillRect(0, 0, w / 2, (h * 8) / 14); const y = (h * 4) / 14; c.fillStyle = '#d9b43a'; c.beginPath(); c.arc(w * 0.19, y, h * 0.2, 0, 7); c.fill(); c.fillStyle = '#1b2452'; c.beginPath(); c.arc(w * 0.215, y, h * 0.17, 0, 7); c.fill(); c.fillStyle = '#d9b43a'; c.beginPath(); for (let k = 0; k < 28; k++) { const a = (k * Math.PI) / 14, q = h * (k % 2 ? 0.075 : 0.165); c.lineTo(w * 0.31 + Math.sin(a) * q, y - Math.cos(a) * q); } c.fill();
}
/** Poles with the flag of Malaysia along the mall and at the entrance. */
export const POLES = [...Array.from({ length: 10 }, (_, k) => [-300 - k * 26, -84 - k * 0.6]), ...Array.from({ length: 10 }, (_, k) => [-300 - k * 26, -163 - k * 1.2]), [342, -34], [350, -20], [350, -45]];
function poles(C, site) {
  const pos = [], uv = [], idx = [], N = 8; for (const [x, y] of POLES) { const z = C.groundZ(x, y), K = site.kitAt(x, y), T = x > 0 ? 8.5 : 9.5, top = x > 0 ? 5.2 : 0; K.pipe('paint', V(x, z - 0.4 + top, -y), V(x, z + T + top, -y), 0.08, 6, PIPE, 0.05); const b = pos.length / 3, turn = 0.5 + 0.2 * r(), f = r() * 6; for (let i = 0; i <= N; i++) for (const j of [0, 1]) { const u = i / N, e = 0.22 * u * Math.sin(u * 7 + f); pos.push(x + Math.cos(turn) * u * 3 - Math.sin(turn) * e, z + T + top - 0.1 - (1 - j) * 1.5 - 0.35 * u * u, -y + Math.sin(turn) * u * 3 + Math.cos(turn) * e); uv.push(u, j); if (i && j) { const d = b + i * 2 + 1; idx.push(d - 3, d - 1, d - 2, d - 2, d - 1, d); } } }
  site.mesh(geometry(pos, idx, { uv: [uv, 2] }), flooded(sunThrough(new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide, map: canvasTexture(512, 256, malaysia, { wrap: false }) }), 0.4, [1, 1, 1]), site.flood, 0.2)).name = 'flags';
}
/** The yard north of Turn 4: rows of shipping containers. x, y of a row's start, and how many stand in it. */
export const YARD = [[-440, 531, 15], [-440, 523, 15], [-436, 508, 14], [-430, 499, 14], [-425, 488, 13]];
function yard(C, site) {
  const at = []; for (const [x, y, n] of YARD) for (let k = 0; k < n; k++) for (let q = 0; q < 1 + (r() < 0.35); q++) if (r() < 0.82) at.push([x + k * 12.8, y, q * 2.6, 0.02 * (r() - 0.5)]);
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(12, 2.55, 2.44).translate(0, 1.28, 0), site.M.crate, at.length), M = new THREE.Matrix4(), c = new THREE.Color(); at.forEach(([x, y, h, a], i) => { m.setMatrixAt(i, M.makeRotationY(a).setPosition(x, C.groundZ(x, y) + h, -y)); m.setColorAt(i, c.set(['#a3533c', '#c9c8c0', '#3f6b8a', '#b98a3e', '#7f8a86', '#d6d3c8', '#8c3b34'][Math.floor(r() * 7)]).multiplyScalar(0.7 + 0.3 * r())); }); m.computeBoundingSphere(); m.castShadow = m.receiveShadow = true; site.group.add(m);
}

// ---------- what the race weekend of 2026 brought, read off pictures from the cars
/** Printed cloth hung over the walls and tyre stacks: creased, sagging along the top, no two metres alike, with an orange block at every gap for the marshals. The stretches and the names are the look file's walls and boards. */
const HIGH = 1.1, ORANGE = LOOK.boards.length, MODE = ORANGE + 1, NEXT = { 4: 5, 6: 7 } /* boards that hang in turns with another one */, wide = (k) => (k >= ORANGE ? 6 : (2.4 + 0.34 * LOOK.boards[k][2].length) * (NEXT[k] ? 2 : 1)); // wide: metres one row of the picture covers
function cloth(site) {
  const rows = [...LOOK.boards.map((b, k) => (NEXT[k] ? [b, LOOK.boards[NEXT[k]]] : [b])), [['#c8481c', '#c8481c', '']], [['#e9e9e5', '#26282b', 'SM']]], n = rows.length;
  const map = canvasTexture(1024, 96 * n, (c, w, h) => { const H = h / n, q = rng(23); c.textAlign = 'center'; c.textBaseline = 'middle'; rows.forEach((row, k) => row.forEach(([bg, fg, text], j) => {
    const W = w / row.length, x0 = j * W; c.fillStyle = bg; c.fillRect(x0, k * H, W, H); c.save(); c.translate(x0 + W / 2, (k + 0.53) * H); c.scale(((w / wide(k)) * HIGH) / H, 1); c.fillStyle = fg; c.font = `700 ${H * 0.66}px "Titillium Web", system-ui`; c.fillText(text, 0, 0); c.restore();
    if (k < MODE) for (let i = 0; i < 26 / row.length; i++) { const x = x0 + q() * W, s = 8 + 34 * q(), g = c.createLinearGradient(x, 0, x + s, 0), dark = q() < 0.6 ? '0,0,0' : '255,255,255'; g.addColorStop(0, `rgba(${dark},0)`); g.addColorStop(0.5, `rgba(${dark},${0.05 + 0.13 * q()})`); g.addColorStop(1, `rgba(${dark},0)`); c.fillStyle = g; c.fillRect(x, k * H, s, H); } /* creases */
    const foot = c.createLinearGradient(0, (k + 0.7) * H, 0, (k + 1) * H); foot.addColorStop(0, 'rgba(60,52,40,0)'); foot.addColorStop(1, 'rgba(60,52,40,.45)'); c.fillStyle = foot; c.fillRect(x0, k * H, W, H); })); });
  const mat = flooded(new THREE.MeshStandardMaterial({ map, roughness: 0.75, side: THREE.DoubleSide }), site.flood, 0.35), p = [], u = [], idx = [];
  return { /** A strip through points that run from left to right as you look at it. at(k): the corners from the foot up; u0, u1: metres of print. */
    strip(row, a, b, u0, u1, hs) { const o = p.length / 3; for (const [P, x] of [[a, u0], [b, u1]]) P.forEach((v, j) => { p.push(v.x, v.y, v.z); u.push(x / wide(row), 1 - (row + 0.98 - 0.96 * hs[j]) / n); }); const N = a.length; for (let j = 0; j + 1 < N; j++) idx.push(o + j, o + N + j, o + N + j + 1, o + j, o + N + j + 1, o + j + 1); },
    done() { const m = site.mesh(geometry(p, idx, { uv: [u, 2] }), mat, false); m.name = 'print'; return m; } };
}
const hash = (a, b = 0) => { const q = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return q - Math.floor(q); };
/** The stretch of the look file's walls a point of the barrier lies in: the number of its board, or -1. */
export const boardAt = (p, T) => { let k = -1; for (const [from, to, side, n] of LOOK.walls) if ((!side || side === p.side) && (((p.i * T.step - from) % T.length) + T.length) % T.length <= (((to - from) % T.length) + T.length) % T.length) k = n; return k; };
function prints(C, site, X) {
  const T = C.track, HS = [0, 0.3, 0.72, 1, 1]; for (const P of outlines(C)) {
    const n = P.length, k0 = P.map((p) => (p.cut ? -1 : boardAt(p, T))), right = (() => { const a = P[0], b = P[1]; return (b.x - a.x) * a.ny - (b.y - a.y) * a.nx; })() > 0; // whether the line runs from left to right as seen from the track
    const at = (i) => { const p = P[i % n], h = hash(p.x, p.y), g = hash(p.y, p.x), O = (out, high) => V(p.x - p.nx * out, p.z + high, -(p.y - p.ny * out)); return [O(0.05, -0.05), O(0.09 + 0.05 * h, 0.32), O(0.07 + 0.07 * g, 0.78), O(0.03, HIGH - 0.07 * h), O(p.gap > 5 ? -0.78 : -0.42, HIGH + 0.02 - 0.05 * g)]; };
    for (let i = 0; i < n; i++) { const k = k0[i]; if (k < 0 || k0[(i + 1) % n] !== k) continue; const row = Math.floor(P[i].s / 2) % 41 === 17 && P[i].gap < 60 ? ORANGE : k, s = P[i].s, a = at(i), b = at(i + 1); if (right) X.strip(row, a, b, s, s + 2, HS); else X.strip(row, b, a, -s - 2, -s, HS); }
  }
}
/** The yellow arch that stands round the gantry before Turn 4, and the boards that tell the drivers to open the wings. */
export const ARCH = 1281, MODES = [[1262, -1], [34, 1], [3700, -1]];
function arches(C, site, X) {
  const T = C.track, i = Math.round(ARCH / T.step), side = (sd) => { const d = sd * (toWall(T, i, sd, true) + 1.2), p = T.posAt(ARCH, d); return [p.x, p.y]; }, F = frame(side(1), side(-1), T.posAt(ARCH).z), K = site.kitAt(...F.ground(F.l / 2, 0)), Y = '#d9ab10'; // across the road from the left to the right; o > 0 looks ahead or back, whichever way it lies
  K.box('paint', F, [-0.35, F.l + 0.35], [-1.5, 1.5], [6.3, 8.6], Y); for (const s of [0.3, F.l - 0.3]) K.box('paint', F, [s - 0.6, s + 0.6], [-1.4, 1.4], [-0.6, 6.4], Y);
  for (const e of [-1, 1]) { const c = F.l / 2, q = (s, h) => F.at(s, e * 1.54, h), L = e > 0 ? 1 : -1; for (const m of [c - 10, c, c + 10]) X.strip(2, [q(m - 3.4 * L, 6.6), q(m - 3.4 * L, 8.4)], [q(m + 3.4 * L, 6.6), q(m + 3.4 * L, 8.4)], 0, wide(2), [0, 1]); }
  for (const [s, sd] of MODES) { const [x, y] = beside(T, s, sd, -0.9), p = T.posAt(s), z = C.groundZ(x, y), rx = Math.sin(p.hd), ry = -Math.cos(p.hd), q = (e, h) => V(x + rx * e, z + h, -(y + ry * e)); X.strip(MODE, [q(-0.8, 0.75), q(-0.8, 1.7)], [q(0.8, 0.75), q(0.8, 1.7)], wide(MODE) / 2 - 0.45, wide(MODE) / 2 + 0.45, [0.08, 0.92]); for (const e of [-0.6, 0.6]) site.kitAt(x, y).pipe('steel', q(e, -0.2), q(e, 0.8), 0.03, 4); }
}
/** On the inside of the corners a white and a blue band run along the kerb, between the white line and the stripes. */
function kerbBands(C, site) {
  const T = C.track, mat = flooded(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }), site.flood, 0.35), white = new THREE.Color('#d6d6d2').toArray(), blue = new THREE.Color('#23679f').toArray();
  for (const [from, to, side] of LOOK.paint.sections) {
    const w = side > 0 ? T.wl : T.wr, k = side > 0 ? T.kerbL : T.kerbR, cols = (i) => { const kw = k[i] > 0.5 ? k[i] : 0, up = (x) => 0.008 + (x < kw * 0.25 ? (x / (kw * 0.25)) * 0.0275 : 0.0275 + ((x - kw * 0.25) / (kw * 0.75)) * 0.0275), c = [[0.01, white], [0.2, white], [0.2, blue], [0.46, blue]].map(([x, c]) => [side * (w[i] + (kw ? x : 0)), kw ? up(x) : -0.05, c]); return side > 0 ? c.reverse() : c; };
    const m = site.mesh(band(T, Math.round(from / T.step), Math.round(to / T.step), cols, ['color']), mat, false); m.name = 'kerbband';
  }
}
/** The bank outside Turn 3, between the fence and the palms on its crest, where people sit in the grass by the hundred, many under umbrellas. */
export const BANK = [[-622, 124], [-592, 124], [-580, 160], [-578, 200], [-574, 240], [-560, 285], [-548, 318], [-576, 328], [-602, 276], [-620, 234], [-631, 190], [-628, 150]];
function hillside(C, site, time) {
  const q = rng(91), folk = [], T = C.track, o = {}; for (let g = 0; g < 900; g++) {
    const x = -632 + 84 * q(), y = 124 + 204 * q(); if (!within(BANK, x, y)) continue; T.wall(x, y, o); if (o.d > -6) continue; const i = T.nearest(x, y), a = Math.atan2(T.x[i] - x, -(T.y[i] - y)), many = 1 + Math.floor(4 * q()), K = site.kitAt(x, y);
    for (let k = 0; k < many; k++) { const u = x + 2.6 * (q() - 0.5), v = y + 2 * (q() - 0.5); folk.push(new THREE.Matrix4().makeRotationY(a + (q() - 0.5) * 0.8).setPosition(V(u, C.groundZ(u, v) + 0.44, -v))); }
    if (q() < 0.16) { const z = C.groundZ(x, y); K.pipe('steel', V(x, z, -y), V(x, z + 1.9, -y), 0.02, 3); K.pipe('cloth', V(x, z + 1.55, -y), V(x, z + 1.95, -y), 0.75, 7, ['#1c1e22', '#24407c', '#b8302c', '#d8d4c8', '#1c1e22', '#2c7a5c'][Math.floor(6 * q())], 0.04); }
  }
  const c = makeCrowd(folk, time, { stand: 0.3 }); site.group.add(c.group); return c;
}
/** White tents behind the wall outside Turn 14, and slim lamp masts round the infield, whose heads are never lit in this race. */
export const TENTS = [[-590, -262, 30, 12, 62], [-604, -222, 20, 10, 62], [-575, -180, 40, 12, 28]], MASTS = [[-505, 20], [-440, 10], [-390, 330], [-300, 300], [-60, 390], [-70, 300], [-470, -100], [-400, -260], [-330, -150], [60, 90], [230, 260], [330, 150], [420, 60], [470, -60], [360, -190], [60, -300], [90, -400], [-60, -290], [-200, -240], [-560, 330]];
function weekend(C, site) {
  TENTS.forEach(([x, y, l, w, deg], n) => { const a = (deg * Math.PI) / 180, F = frame([x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l], 0), zs = [[0, 0], [l, 0], [l, w], [0, w]].map(([s, o]) => C.groundZ(...F.ground(s, o))); F.z = Math.max(...zs); marquee(site.kitAt(x, y), Object.assign(frame([x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l], Math.max(...zs))), l, w, Math.min(...zs) - F.z - 0.3, site.tents, n * 2 + 1); });
  for (const [x, y] of MASTS) { const z = C.groundZ(x, y), K = site.kitAt(x, y), h = 26 + 7 * hash(x, y); K.pipe('steel', V(x, z - 0.5, -y), V(x, z + h, -y), 0.26, 7, '#b9bdbb', 0.13); const F = frame([x - 1, y], [x + 1, y], z); K.box('dark', F, [-0.4, 2.4], [-0.25, 0.25], [h - 0.2, h + 0.5]); }
}

// ---------- palms and water
/** The pond south of Turn 14, traced on the satellite pictures. */
export const POND = [[-735, -380], [-700, -368], [-655, -370], [-636, -380], [-618, -400], [-600, -422], [-580, -440], [-560, -460], [-545, -472], [-525, -482], [-505, -492], [-488, -502], [-470, -509], [-463, -516], [-480, -523], [-502, -526], [-530, -539], [-545, -547], [-570, -545], [-600, -536], [-640, -521], [-668, -511], [-690, -519], [-725, -514], [-740, -460]];
/** Oil palms planted in lines along the roads and the pond: metres between two, then the points of the line. */
const LINES = [[6.2, [-598, -353], [-580, -378], [-552, -416], [-520, -445], [-490, -468], [-465, -484], [-440, -488], [-395, -490], [-350, -488], [-318, -479], [-292, -462]], [7, [-628, -362], [-611, -391], [-590, -415], [-569, -436], [-544, -462], [-510, -476], [-485, -492], [-458, -505], [-436, -510]], [7.5, [-548, -360], [-530, -385]], [6.5, [-498, -412], [-480, -425], [-455, -432], [-430, -446], [-405, -452]], [6.5, [-366, -448], [-340, -443], [-312, -427], [-285, -418]], [7, [-393, -511], [-370, -518], [-330, -514]], [8, [-500, -533], [-470, -531], [-444, -524]], [8, [-496, -543], [-468, -541], [-440, -536]],
  [8, [-150, 462], [-95, 476], [-40, 502]], [7.5, [-606, 300], [-590, 345], [-565, 385]], [8, [555, 210], [610, 150]], [8, [-585, -300], [-560, -330]], [8, [290, -262], [300, -330], [296, -400], [262, -480], [215, -540]], [8, [-110, -330], [-150, -345], [-165, -395]], [9, [330, -205], [385, -212], [440, -216], [500, -205]], [10, [620, 120], [650, 60], [668, 10]], [9, [-700, -100], [-655, -96], [-640, -104]]];
/** Taller palms in single file on the crests outside Turns 3 and 4: the skyline of this circuit in every picture from the cars. */
const CRESTS = [[4.6, [85, 535], [97, 500], [104, 465], [99, 425], [94, 385], [90, 340], [88, 300], [94, 255], [112, 222], [140, 215], [170, 232], [200, 252], [235, 290]], [4.6, [-626, 120], [-632, 150], [-636, 190], [-625, 235], [-606, 280], [-592, 310], [-580, 335]], [9, [-566, -196], [-590, -214], [-612, -240]]];
/** Plantations: a triangle grid of palms inside an outline. */
export const PLANTED = [[[262, 556], [470, 556], [600, 470], [676, 380], [676, 232], [600, 268], [500, 330], [395, 420]]];
const within = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if (b > y !== e > y && x < ((d - a) * (y - b)) / (e - b) + a) c = !c; } return c; };
/** Where oil palms stand, clear of the road, the pit lane and every building: x, y, size, and what kind: 1 a tall one, 2 one of a plantation. */
export function palmSpots({ track: T, scenery, lane }) {
  const q = rng(77), out = [], road = []; for (let i = 0; i < T.n; i += 4) road.push([T.x[i], T.y[i]]); if (lane) for (let i = 0; i < lane.x.length; i += 8) road.push([lane.x[i], lane.y[i]]);
  const rings = scenery.buildings.map((b) => { const P = []; for (let i = 0; i < b.p.length; i += 2) P.push([b.p[i], b.p[i + 1]]); return P; }).filter((P) => Math.abs(P[0][0]) < 800 && Math.abs(P[0][1]) < 700), free = (x, y) => road.every(([a, b]) => Math.hypot(a - x, b - y) > 26) && !rings.some((P) => within(P, x, y) || P.some(([a, b], i) => { const [c, d] = P[(i + 1) % P.length], l = (c - a) ** 2 + (d - b) ** 2 || 1, f = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / l)); return Math.hypot(x - a - (c - a) * f, y - b - (d - b) * f) < 3.5; }));
  const crowded = (x, y) => { for (let k = 0; k < PARK.length; k += 2) if (Math.hypot(PARK[k] - x, PARK[k + 1] - y) < 6) return true; return false; }, put = (x, y, s, tall = 0) => { if (free(x, y) && !(tall === 1 && crowded(x, y))) out.push([x, y, s, tall]); };
  for (const [list, tall] of [[LINES, 0], [CRESTS, 1]]) for (const [gap, ...P] of list) for (let i = 0; i + 1 < P.length; i++) { const [a, b] = P[i], [c, d] = P[i + 1], l = Math.hypot(c - a, d - b); for (let s = gap / 2; s < l; s += gap) if (q() < 0.93) put(a + ((c - a) * s) / l + (q() - 0.5), b + ((d - b) * s) / l + (q() - 0.5), (tall ? 1 : 0.75) + 0.35 * q(), tall); }
  for (const P of PLANTED) { const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]); for (let y = Math.min(...ys), j = 0; y < Math.max(...ys); y += 8.2, j++) for (let x = Math.min(...xs) + (j % 2) * 4.7; x < Math.max(...xs); x += 9.4) if (within(P, x, y) && q() < 0.93) put(x + 1.6 * (q() - 0.5), y + 1.6 * (q() - 0.5), 0.95 + 0.35 * q(), 2); }
  return out;
}
/** Trees near the road, picked from the woods of the map: x, y, x, y ... */
export const PARK = [-247,-349,-279,-77,-387,-168,-24,282,-6,208,45,306,-110,400,0,190,-350,-159,-116,480,-174,456,-132,390,484,-95,-260,-80,-480,215,-444,56,-146,384,-435,36,-132,475,-389,-245,-107,-379,-76,-405,-227,439,-568,46,-201,450,-429,-168,-402,-163,-155,469,501,134,-16,509,-390,-160,-70,-414,-480,191,-548,51,-167,465,46,340,-122,-373,-480,140,-13,195,-426,3,-477,124,-217,449,-586,44,-122,488,-7,180,-58,-430,-284,426,208,-279,-463,99,-446,-163,58,35,206,-267,-20,199,-562,65,45,388,-128,376,-431,62,-134,-374,-47,-447,-114,500,199,-242,-119,-389,-461,107,-4,517,-316,-394,-286,434,-128,-384,-471,-163,202,-216,-326,-396,-196,470,-311,427,-487,-169,-29,199,-337,-399,-145,361,-296,435,-29,532,-500,-175,-3,524,-139,-382,204,57,-412,44,-125,-395,36,112,-324,428,-175,484,200,-227,95,52,-337,425,-129,505,-244,459,-513,349,-379,17,169,224,-485,372,-397,-400,103,56,-504,360,128,58,-524,-304,-91,43,-472,381,11,525,-274,452,111,224,-96,-428,-40,198,-286,449,-537,-216,127,220,-294,447,161,224,-514,-176,-460,390,-626,-98,170,76,172,232,-453,-382,-150,-386,-536,-287,210,86,-140,349,-531,-196,102,238,-66,541,-352,429,-525,349,-77,-448,-524,-183,86,298,-537,-206,-424,407,-210,482,-87,-441,-341,434,-383,25,20,109,135,65,201,70,-133,-405,-273,35,-260,-402,115,65,28,101,-506,369,87,306,89,64,-70,-458,-109,-427,-367,428,92,286,-490,381,22,528,235,292,-268,-407,45,89,-4,125,228,289,-548,-226,86,322,561,-205,128,229,-128,522,-157,334,-15,-507,-547,-215,-187,498,28,64,-51,196,296,312,-126,345,-152,513,43,-548,-460,401,-484,389,-403,-413,-385,427,-140,339,-546,-288,-107,352,-88,-450,-627,-112,-140,519,-96,-444,-502,379,-524,362,245,-294,120,234,237,-257,246,-344,-617,-122,415,-222,336,88,-95,57,-374,432,-436,413,-221,-393,-146,54,-477,396,-426,417,-385,35,-324,451,-406,424,-451,409,-14,126,-110,-437,-389,47,352,93,-273,-417,-639,53,55,73,41,80,-560,-245,-211,-393,-556,-215,-192,505,311,321,-176,-387,246,-391,-652,38,-594,279,-148,-411,671,-46,-159,-402,20,90,-32,69,90,357,-630,66,-598,271,-637,-114,26,541,-141,528,-61,195,-2,72,-256,482,-157,322,-154,523,430,-230,-66,-480,-385,56,12,74,-658,33,-626,-127,-62,69,-447,418,651,-110,-607,253,-52,70,-273,52,-79,68,-214,57,-125,333,-139,327,-414,430,22,76,-106,340];
const PALMS = [5, 6]; // their numbers among the pictures of jungle.js
/** What stands at these places. On pictures from the cars hardly any broad tree stands by itself, but palms do: three in five places have one, and the rules of the look file make or remove more. */
export function parkPlaces(T, rules) {
  const palms = [], broad = []; for (let k = 0; k < PARK.length; k += 2) { const n = k / 2, at = [PARK[k], PARK[k + 1], 0.75 + ((k * 7) % 11) / 32]; if (n % 5 < 3) palms.push([...at, n % 5 === 1 ? 0 : 1]); else for (const [x, y, , kind] of pruned(T, [[...at, 0]], rules)) if (PALMS.includes(kind)) palms.push([...at, kind === 5 ? 1 : 0]); else broad.push(x, y); }
  return { palms, broad };
}
/** An oil palm: a thick trunk in old leaf stems, high metres up to the leaves, and a wide dark crown of arching fronds. Returns the crown three times: whole, with fewer pieces for far away, and with half the fronds for the thick of a plantation. */
function palmShape(high) {
  const p = [], u = [], n = [], c = [], near = [], far = [], few = [], F = 30, J = 6; for (let k = 0; k < F; k++) {
    const age = k / F, az = k * 2.39996, up = 1.35 - 1.75 * age, len = 4.3 + 1.3 * Math.sin(Math.PI * Math.min(1, age + 0.25)), ca = Math.cos(az), sa = Math.sin(az), b0 = p.length / 3; let x = 0.25, y = high;
    for (let j = 0; j <= J; j++) { const t = j / J, a = Math.max(-1.45, up - 1.5 * t ** 1.5), w = 0.75 * Math.sin(Math.PI * Math.min(1, 0.14 + 0.88 * t)) ** 0.6 + 0.05; if (j) { x += (Math.cos(a) * len) / J; y += (Math.sin(a) * len) / J; } for (const e of [-1, 0, 1]) { const lift = Math.abs(e) * w * -0.35, X = x, Z = e * w; p.push(X * ca - Z * sa, y + lift, X * sa + Z * ca); u.push((e + 1) / 2, t); const l = Math.hypot(X, y - high + 1, 0.8); n.push((X / l) * ca, Math.max(0.15, (y - high + 1) / l + 0.35), (X / l) * sa); const v = (0.4 + 0.6 * Math.min(1, X / 2.4)) * (1.05 - 0.25 * age), dry = age > 0.9 ? 1.5 : 1; c.push(v * dry, v * (dry > 1 ? 1.1 : 1), v * 0.9); } if (j) for (const q of [0, 1]) { const d = b0 + j * 3 + q, a1 = d - 3; near.push(a1, d, a1 + 1, a1 + 1, d, d + 1); if (j === 3 || j === J) { const a2 = d - 9; for (const list of k % 2 ? [far] : [far, few]) list.push(a2, d, a2 + 1, a2 + 1, d, d + 1); } } }
  }
  const make = (idx) => { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', p, 3], ['normal', n, 3], ['uv', u, 2], ['color', c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(idx); return g; }, crown = make(near);
  return { trunk: new THREE.CylinderGeometry(high > 6 ? 0.3 : 0.42, 0.36, high + 0.5, 7, 1).translate(0, high / 2 + 0.1, 0), crown, light: reindexed(crown, far), sparse: reindexed(crown, few) };
}
function palms(C, site, single) {
  const low = palmShape(4.6), KINDS = [low, palmShape(8), { ...low, light: low.sparse }], leafs = canvasTexture(128, 512, (c, w, h) => { c.fillStyle = 'rgba(52,72,34,0.004)'; c.fillRect(0, 0, w, h); c.lineCap = 'round'; for (let y = h - 4, k = 0; y > 4; y -= 7, k++) for (const s of [-1, 1]) { c.strokeStyle = ['#4d6a30', '#40592a', '#587638', '#374f25'][(k * 3 + (s > 0)) % 4]; c.lineWidth = 4.4; c.beginPath(); c.moveTo(w / 2, y); c.quadraticCurveTo(w / 2 + s * w * 0.28, y - 12, w / 2 + s * (w / 2 - 3) * (0.8 + 0.2 * ((k * 7) % 5) / 5), y - 34); c.stroke(); } c.strokeStyle = '#7b8246'; c.lineWidth = 5; c.beginPath(); c.moveTo(w / 2, h); c.lineTo(w / 2, 0); c.stroke(); }, { wrap: false });
  const green = sunThrough(patch(flooded(new THREE.MeshStandardMaterial({ map: leafs, vertexColors: true, alphaTest: 0.3, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.7 }), site.flood, 0.08), 'oilpalm', { frag: { normal_fragment_begin: 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;' } }), 0.3), bark = flooded(new THREE.MeshStandardMaterial({ color: 0x54483a, roughness: 1 }), site.flood, 0.08), cells = new Map();
  for (const [x, y, s, kind] of [...palmSpots({ track: C.track, scenery: C.scenery, lane: C.lane }), ...single]) { const k = `${Math.floor(x / 200)},${Math.floor(y / 200)},${kind}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push([x, y, s]); }
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), tint = new THREE.Color(); for (const [key, list] of cells) { const { trunk, crown, light } = KINDS[+key.split(',')[2]]; for (const [geo, mat] of [[trunk, bark], [crown, green]]) { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach(([x, y, s], i) => { m.setMatrixAt(i, M.compose(V(x, C.groundZ(x, y) - 0.2, -y), q.setFromEuler(e.set(0, (x * 7.1 + y * 3.3) % 6.28, 0)), V(s, s * (0.9 + ((i * 37) % 11) / 40), s))); const v = 0.8 + ((i * 53) % 17) / 45; m.setColorAt(i, tint.setRGB(v * (0.95 + ((i * 29) % 7) / 40), v, v * 0.9)); }); m.computeBoundingSphere(); m.castShadow = true; m.receiveShadow = false; m.name = 'palms'; site.group.add(m); if (geo === crown) simplerFar(m, light, 110); } }
}

function materialsOf(site) {
  const { M, flood } = site; M.sail = flooded(sunThrough(patch(new THREE.MeshStandardMaterial({ color: 0xdedfd4, roughness: 0.78, vertexColors: true, side: THREE.DoubleSide }), 'leafroof', { uniforms: { uGrain: { value: noiseMap() } }, vertHead: 'varying vec2 vQ; varying vec3 vAt;', vert: { begin_vertex: '@\nvQ = uv; vAt = position;' }, fragHead: `varying vec2 vQ; varying vec3 vAt; ${NOISE}`,
    frag: { color_fragment: '@\n{ vec2 g = abs(fract(vQ * vec2(4.0, 1.0)) - 0.5), f = fwidth(vQ * vec2(4.0, 1.0)); float seam = smoothstep(0.5 - 1.2 * f.x - 0.012, 0.5, g.x) * (1.0 - smoothstep(0.05, 0.3, f.x)); diffuseColor.rgb *= (1.0 - 0.10 * seam) * (0.90 + 0.10 * nNoise(vAt.xz * 0.22) + 0.05 * nNoise(vAt.xz * 1.3)); }' } }), 0.2, [0.92, 0.97, 1.0]), flood, 0.3);
  M.panel = flooded(new THREE.MeshStandardMaterial({ color: 0x1a2028, roughness: 0.28, metalness: 0.2 }), flood, 0.2); M.crate = flooded(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }), flood, 0.15);
}
/** neighbourhoods.js cuts large meshes into squares until there are few enough, which hangs when a mesh of 10 to 20 thousand triangles lies on all four sides of the middle of the map. Such a mesh is light enough to be drawn whole. */
function keepWhole(group) {
  group.traverse((m) => { if (!m.isMesh) return; const g = m.geometry, n = ((g.index ? g.index.count : g.attributes.position.count) / 3) * (m.isInstancedMesh ? m.count : 1); if (n < 10000 || n >= 20000) return; if (m.isInstancedMesh) m.computeBoundingSphere(); else g.computeBoundingSphere(); if ((m.boundingSphere || g.boundingSphere).radius > 300) m.frustumCulled = false; });
}
export function build(C, flood, time) {
  const site = new Site(C, flood, PRINTS); site.skins = new Map(); materialsOf(site); const S = C.scenery.stands;
  pits(C, site); for (const [k, o] of Object.entries(STANDS)) ({ leaves, pylons, hill, round })[o.kind](C, site, S[k], o, +k === 4 ? 3 : 0);
  houses(C, site); mall(C, site); flag(C, site); poles(C, site); yard(C, site); { const X = cloth(site); prints(C, site, X); arches(C, site, X); X.done(); } kerbBands(C, site); weekend(C, site); const people = hillside(C, site, time); const park = parkPlaces(C.track, LOOK.pruned); palms(C, site, park.palms); parkTrees(C, site.group, site.flood, park.broad); makeLake(C, site, time, POND); const pond = site.group.getObjectByName('lake'); pond.material.color.set('#3a4a22');
  patch(pond.material, 'weed', { frag: { color_fragment: '@\n{ vec2 w = (vLake - vec2(-622.0, 482.0)) / vec2(62.0, 40.0); float mat_ = smoothstep(0.35, 0.62, nNoise(vLake * 0.09) * 0.6 + nNoise(vLake * 0.6) * 0.45 - 0.35 * dot(w, w) + 0.06); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.040, 0.095, 0.040), mat_ * 0.8); }' } }); /* mats of floating weed, where the picture shows them */
  for (const { m, p, u, c, i } of site.skins.values()) site.mesh(geometry(p, i, { uv: [u, 2], color: [c, 3] }), site.M[m]).name = 'roof';
  const chunks = [...site.finish(time), people]; site.group.traverse((m) => { if (m.name === 'roof' || m.name === 'sail' || m.name === 'cloth') m.receiveShadow = false; }); /* a thin sheet would throw stripes of its own shadow on itself */ keepWhole(site.group); return { group: site.group, chunks, update(night) { site.update(night); } };
}
