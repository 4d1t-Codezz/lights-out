// The buildings of the Circuit of the Americas, as they really are: the main grandstand and the observation tower from the architects'
// published section and elevation drawings (Miró Rivera Architects), the pit building from photographs, everything else on its mapped spot.
import * as THREE from 'three';
import { canvasTexture, geometry, sunThrough, flooded, pitBuilding } from './util.js';
import { frame } from './build.js';
import { FONT, PIPE, Site, V, bleachers, facing, inside, lamps, marquee, r, rail, small, tier } from './stands.js';

const RED = '#a5141c';
function mainStand(C, K, blocks, screens) {
  const st = C.scenery.stands[0], n = st.front.length, a = [st.front[0], st.front[1]], b = [st.front[n - 2], st.front[n - 1]], F = frame(a, b, 0), z = (s, o) => C.groundZ(...F.ground(s, o)), [S0, S1] = [62, 185];
  // the long lower bleachers step with the ground, all along the straight
  for (let s = 0; s < F.l - 6; s += 24) { const e = Math.min(F.l, s + 24), G = { ...F, z: z((s + e) / 2, -1) - 0.1, at: null }; G.at = (q, o, h) => F.at(q, o, h + G.z); const folk = []; K.box('concrete', G, [s, e], [-0.1, 0.25], [-1, 2.9]); tier(K, G, folk, { s: [s + 0.3, e], o: 0.25, h: 2, rows: 9, deep: 0.92, rise: 0.34, gap: 11.7, full: 0.9 }); K.box('concrete', G, [s, e], [8.4, 11.7], [-1, 5.05]); rail(K, G, [s, e], 0.08, 2.9, false); blocks.push(folk);
    const up = []; if (s + 1 < S1 && e > S0) tier(K, G, up, { s: [Math.max(s, S0) + 0.3, Math.min(e, S1)], o: 11.7, h: 5.6, rows: 4, deep: 1.2, rise: 0.5, gap: 11.7, full: 0.85 }); blocks.push(up); }
  const G = frame(a, b, z((S0 + S1) / 2, -1)), W = S1 - S0;
  // the great upper tier, carried on columns, with a red wall at its back
  for (let s = S0; s < S1; s += W / 5) { const folk = []; tier(K, G, folk, { s: [s + 0.05, s + W / 5], o: 9.9, h: 9.6, rows: 14, deep: 1, rise: 0.53, gap: 8.7 }); blocks.push(folk); }
  K.box('white', G, [S0, S1], [9.55, 9.9], [9.1, 10.9]); rail(K, G, [S0, S1], 9.6, 10.9, false); K.face('concrete', [G.at(S0, 9.9, 9.1), G.at(S1, 9.9, 9.1), G.at(S1, 24, 16.4), G.at(S0, 24, 16.4)]); K.box('paint', G, [S0, S1], [25.6, 25.9], [17, 20.2], RED);
  K.box('concrete', G, [S0, S1], [23.9, 27], [16.6, 17.02]); for (let s = S0 + 2; s < S1; s += 12.1) { K.box('concrete', G, [s - 0.35, s + 0.35], [17.2, 18.1], [-1, 13]); K.box('concrete', G, [s - 0.35, s + 0.35], [26.4, 27.2], [-1, 25]); K.pipe('steel', G.at(s, 17.6, 9.4), G.at(s, 10.4, 9.2), 0.22); }
  K.box('dark', G, [S0, S1], [27.4, 27.8], [-1, 17]); // the shade under the tier
  // suites: a glass front behind a balcony, two breaks for the big screens
  const breaks = [S0 + 10, S0 + 83]; K.box('white', G, [S0 + 10, S1], [22.6, 27], [19.95, 20.5]); rail(K, G, [S0 + 10, S1], 22.75, 20.5); K.box('white', G, [S0, S1], [22.55, 22.75], [19.6, 20.75]);
  K.box('glass', G, [S0, S1], [26.8, 27], [20.5, 23.9]); K.box('white', G, [S0, S1], [26.3, 38], [23.9, 26]); const folk = []; for (let s = S0 + 12; s < S1 - 1; s += 0.75) for (const o of [23.5, 24.5]) if (r() < 0.62) folk.push(new THREE.Matrix4().makeRotationY(facing(G) + (r() - 0.5)).setPosition(G.at(s, o, 20.97 + (o > 24 ? 0.2 : 0)))); blocks.push(folk);
  for (const s of breaks) { K.box('dark', G, [s - 4.7, s + 4.7], [22.2, 22.5], [19.9, 25.4]); screens.push([G, s, 22.15, 22.65, 8.8, 5]); }
  // the block behind, the white end walls and the entry building with its braced lift tower
  K.box('white', G, [S0, S1], [27.8, 37.6], [-1, 26], null, 'tb'); K.box('concrete', G, [S0, S1], [27, 37.6], [25.6, 26.05]); K.box('dark', G, [S0 + 3, S1 - 3], [37.55, 37.7], [0, 4.6]); K.box('glass', G, [S0 + 3, S1 - 3], [37.6, 37.72], [8, 11.5]);
  for (const [s, e] of [[S0 - 0.5, S0], [S1, S1 + 0.5]]) { K.box('white', G, [s, e], [24, 37.8], [-1, 26.6]); K.face('white', [G.at(s, 9.6, 9.1), G.at(s, 24, 16.4), G.at(s, 24, 26.4), G.at(s, 9.6, 12)]); }
  K.box('white', G, [12, S0 - 0.5], [22, 37.6], [-1, 9]); K.box('glass', G, [14, S0 - 3], [21.9, 22], [5, 8.2]); K.box('dark', G, [14, S0 - 3], [21.92, 22], [-0.5, 3.4]);
  for (const [s, o] of [[S0 - 7, 27], [S0 - 7, 34], [S0 - 1.5, 27], [S0 - 1.5, 34]]) K.pipe('steel', G.at(s, o, 0), G.at(s, o, 29), 0.2); for (let h = 4; h < 29; h += 6) for (const [p, q] of [[[S0 - 7, 27], [S0 - 1.5, 27]], [[S0 - 7, 34], [S0 - 7, 27]]]) { K.pipe('steel', G.at(p[0], p[1], h), G.at(q[0], q[1], h), 0.12); K.pipe('steel', G.at(p[0], p[1], h), G.at(q[0], q[1], Math.min(29, h + 6)), 0.1); }
  for (let k = 0; k < 9; k++) { const s = S0 + 8 + k * 13.4, o = 30 + (k % 3) * 1.6; K.box('steel', G, [s, s + 2.6 + (k % 2)], [o, o + 2], [26, 27.5 + (k % 3) * 0.3]); }
  // a white roof of pipes stretched over the shops at the back, and the sails
  for (let o = 38; o < 46; o += 0.8) K.pipe('paint', G.at(S0 + 6, o, 5.8 - (o - 38) * 0.05), G.at(S1 - 6, o, 5.8 - (o - 38) * 0.05), 0.06, 4, PIPE); for (let s = S0 + 8; s < S1 - 6; s += 8) K.pipe('paint', G.at(s, 37.6, 6), G.at(s, 46, 5.3), 0.12, 5, PIPE);
  return sails(K, G, S0 - 1, S1 + 1, 11);
}
/** The cream membrane: a peak over every truss, a valley between, scalloped along the front where it hangs from cable to cable. */
function sails(K, G, s0, s1, bays) {
  const pos = [], uv = [], idx = [], N = 14, J = 12, w = (s1 - s0) / bays; let row = 0;
  for (let i = 0; i <= bays * N; i++) {
    const t = ((i / N) % 1) * 2 - 1, near = t * t, s = s0 + (i / N) * w, tip = 8.2 + 3.4 * (1 - near); // furthest out at the trusses
    for (let j = 0; j <= J; j++) { const f = j / J, o = tip + (28.5 - tip) * f, ridge = 28.4 + 0.9 * Math.sin(Math.PI * Math.min(1, f * 1.12)) - 2.3 * Math.max(0, f - 0.5) * 2 * Math.max(0, f - 0.5) * 2, sag = (1 - near) * (1.5 - 0.5 * f); const p = G.at(s, o, ridge - sag); pos.push(p.x, p.y, p.z); uv.push(s / 5, o / 5); if (i && j) { const b = row + j, a = b - J - 1; idx.push(a - 1, b - 1, a, a, b - 1, b); } }
    row += J + 1;
  }
  for (let k = 0; k <= bays; k++) { const s = s0 + k * w; for (const [a, b, q] of [[[27, 24.6], [17.6, 26.2], 0.2], [[17.6, 26.2], [8.4, 28.1], 0.15], [[17.6, 26.2], [17.8, 29], 0.11], [[17.8, 29], [8.4, 28.2], 0.09], [[17.8, 29], [27.5, 26.4], 0.1], [[17.6, 26.2], [13, 28.7], 0.07], [[17.6, 26.2], [22.6, 27.9], 0.07]]) K.pipe('paint', G.at(s, a[0], a[1]), G.at(s, b[0], b[1]), q, 7, PIPE); K.pipe('paint', G.at(s - w / 3, 13.5, 27.4), G.at(s, 17.6, 26.3), 0.07, 5, PIPE); K.pipe('paint', G.at(s + w / 3, 13.5, 27.4), G.at(s, 17.6, 26.3), 0.07, 5, PIPE); lamps(K, G, [[s, 11.4, 27.1, 0.3], [s, 15, 26.4, 0.3], [s + w / 2, 25.9, 23.85, 0.25]]); }
  return geometry(pos, idx, { uv: [uv, 2] });
}

function pitHouse(C, K, blocks, screens) {
  const B = pitBuilding(C), L = C.lane, z = Math.max(C.groundZ(B.ring[0][0], B.ring[0][1]), ...[...L.boxes].map((s) => L.z[Math.round(s)] - 0.02)), side = L.right > 0; // the frame's outward side must be the building's
  const A = side ? B.a : B.b, E = side ? B.b : B.a, F = frame(A, E, z), l = F.l, D = 25, groups = 5, w = (l - 12) / groups, T1 = 5.7, T2 = 9.9, TOP = 14.1;
  K.box('stone', F, [0, l], [9.4, D], [-2, T1], null, 'tb'); for (const s of [-0.02, l + 0.02]) K.face('stone', s < 1 ? [F.at(s, 0, -2), F.at(s, D, -2), F.at(s, D, T1), F.at(s, 0, T1)] : [F.at(s, D, -2), F.at(s, 0, -2), F.at(s, 0, T1), F.at(s, D, T1)]);
  // two decks reaching out over the pit lane, the lower one the whole length
  for (const [h, o, thick] of [[T1, -4.2, 0.5], [T2, -3, 0.7]]) {
    if (h === T1) { K.box('white', F, [0, l], [o, 9.4], [h - 0.05, h + thick]); rail(K, F, [0, l], o + 0.12, h + thick); }
    K.box('glass', F, [6, l - 6], [4.2, 4.4], [h + thick, h + (h === T1 ? 4.2 : TOP - T2)]);
    for (let g = 0; g < groups; g++) {
      const a = 6 + g * w + 3, b = a + w - 6; if (h === T2) { K.box('white', F, [a, b], [o, 4.4], [h - 0.15, h + thick]); K.face('white', [F.at(a, o, h - 0.15), F.at(b, o, h - 0.15), F.at(b, 4.2, h - 0.75), F.at(a, 4.2, h - 0.75)]); rail(K, F, [a, b], o + 0.12, h + thick); }
      const folk = []; for (let k = 0; k < 3; k++) { const oo = o + 0.9 + k * 1.05, y = h + thick + k * 0.42; if (k) K.box('concrete', F, [a, b], [oo - 0.5, 4.2], [h + thick, y]); for (let s = a + 0.5; s < b - 0.4; s += 0.6) { if (s % 14 < 1.4) continue; K.box('seat', F, [s - 0.22, s + 0.22], [oo + 0.1, oo + 0.5], [y + 0.36, y + 0.43], '#4c5a50', 'b'); K.box('seat', F, [s - 0.22, s + 0.22], [oo + 0.5, oo + 0.55], [y + 0.43, y + 0.82], '#4c5a50', 'b'); if (r() < 0.7) folk.push(new THREE.Matrix4().makeRotationY(facing(F) + (r() - 0.5) * 0.7).setPosition(F.at(s, oo + 0.3, y + 0.44))); } } blocks.push(folk);
    }
  }
  // white piers between the groups; two carry the big screens
  for (let g = 0; g <= groups; g++) { const s = 6 + g * w; K.box('white', F, [s - 2.9, s + 2.9], [-0.6, 4.6], [T1 + 0.5, TOP]); if (g && g < groups) { K.box('dark', F, [s - 2.6, s + 2.6], [-0.8, -0.6], [T1 + 1.6, T1 + 5.4]); screens.push([F, s, -0.84, T1 + 3.5, 5, 3.5]); } }
  // the deep flat roof, its soffit full of small lamps, and all the plant that sits on top
  K.box('white', F, [-3.5, l + 3.5], [-6.6, D + 1], [TOP, TOP + 0.55]); K.box('white', F, [-3.5, l + 3.5], [-6.6, -6.2], [TOP + 0.55, TOP + 0.8]); K.box('concrete', F, [0, l], [1.5, D - 1], [TOP + 0.55, TOP + 1.1]); const dots = []; for (let s = 4; s < l; s += 6.2) dots.push([s, -4.6, TOP - 0.01, 0.14], [s, -1.6, TOP - 0.01, 0.14]); lamps(K, F, dots);
  for (let g = 0; g < groups; g++) { const s = 14 + g * w; K.box('white', F, [s + 28, s + 35], [5, 12], [TOP + 1, TOP + 4.2]); for (let k = 0; k < 9; k++) { const a = s + (k * 7.3) % 44, o = 4 + (k * 5) % 15; K.box('steel', F, [a, a + 2 + (k % 3)], [o, o + 1.8], [TOP + 1, TOP + 2 + (k % 3) * 0.45]); } K.pipe('steel', F.at(s, 14, TOP + 1.5), F.at(s + 40, 14, TOP + 1.5), 0.25); }
  // the paddock side: stone below, white and glass above; and glass at both ends
  K.box('white', F, [0, l], [D - 0.3, D], [T1, TOP], null, 'tb'); for (const h of [T1 + 1.2, T2 + 1]) K.box('glass', F, [4, l - 4], [D - 0.05, D + 0.05], [h, h + 1.9]); for (let s = 8; s < l - 8; s += 14) K.box('dark', F, [s, s + 5], [D - 0.05, D + 0.04], [0, 3.6]);
  for (const s of [0, l]) { K.box('white', F, [Math.min(s, s ? s - 0.4 : 0), s ? s : 0.4], [8, D], [T1, TOP]); K.box('glass', F, [s ? s - 6 : 0.1, s ? s - 0.1 : 6], [4.2, 8], [T1 + 0.5, TOP]); }
}

/** The observation tower and the stage roof at its foot: one sweep of red pipes that falls from the top and fans out over the amphitheatre. */
function tower(C, K) {
  const x = -189, y = -40, dir = [-0.625, 0.78], F = frame([x, y], [x + dir[0] * 100, y + dir[1] * 100], C.groundZ(x, y)), at = (d, side, h) => F.at(d, side, h), w = 4.4, R = 21;
  const path = new THREE.CatmullRomCurve3([[-15, 74.6], [-10, 76.1], [-3, 76.5], [1.6, 74.4], [2.6, 66], [3.6, 46], [5.4, 29], [9.5, 20], [17, 17.2], [40, 17.9], [68, 19.4]].map(([d, h]) => V(d, h, 0)), false, 'centripetal').getPoints(54), wide = (d) => w + 21 * Math.max(0, (d - 9) / 59) ** 1.15;
  for (let k = 0; k < R; k++) { const q = (k / (R - 1)) * 2 - 1, cut = path.filter((p) => p.x < 68 - 7 * q * q); K.line('veil', cut.map((p) => at(p.x, q * wide(p.x), p.y)), 0.13, 6); }
  for (let h = 24; h < 74; h += 6.6) { const p = path.reduce((a, b) => (Math.abs(b.y - h) < Math.abs(a.y - h) && b.x > 0 ? b : a), V(3, 50, 0)); K.pipe('paint', at(p.x, -w, h), at(p.x, w, h), 0.08, 5, PIPE); for (const s of [-w, 0, w]) K.pipe('paint', at(p.x, s, h), at(-0.4, s * 0.7, h), 0.06, 5, PIPE); }
  for (const d of [20, 30, 40, 50, 60]) { const h = path.reduce((a, b) => (Math.abs(b.x - d) < Math.abs(a.x - d) ? b : a)).y - 0.25, e = wide(d); K.pipe('paint', at(d, -e, h), at(d, e, h), 0.16, 6, PIPE); }
  // the shaft: a white steel frame round the lift, with stairs winding up between its posts
  const [d0, d1, s1] = [-6.4, -0.4, 3.4]; for (const d of [d0, d1]) for (const s of [-s1, 0, s1]) K.pipe('paint', at(d, s, -1), at(d, s, 75.5), 0.17, 6, PIPE); K.box('white', F, [-4.6, -2.2], [-1.3, 1.3], [-1, 75]);
  for (let h = 0, k = 0; h < 68; h += 3.6, k++) { const f = k % 2 ? 1 : -1; for (const s of [-s1, s1]) { K.pipe('paint', at(d0, s, h), at(d1, s, h), 0.09, 5, PIPE); K.pipe('paint', at(f > 0 ? d0 : d1, s, h), at(f > 0 ? d1 : d0, s, h + 3.6), 0.07, 5, PIPE); } for (const d of [d0, d1]) { K.pipe('paint', at(d, -s1, h), at(d, s1, h), 0.09, 5, PIPE); K.pipe('paint', at(d, -s1 * f, h), at(d, s1 * f, h + 3.6), 0.07, 5, PIPE); }
    for (const [d, z0, z1] of [[-5.7, h, h + 1.8], [-1.3, h + 1.8, h + 3.6]]) { const a = d < -3 ? 1 : -1; for (const [e, up] of [[0, 0], [0.62, 1.05]]) K.face('paint', [at(d - 0.62, -2.6 * a, z0 + up * 0.02), at(d + 0.62, -2.6 * a, z0 + up * 0.02), at(d + 0.62, 2.6 * a, z1), at(d - 0.62, 2.6 * a, z1)].map((p) => p), PIPE); for (const e of [-0.62, 0.62]) K.face('paint', [at(d + e, -2.6 * a, z0), at(d + e, 2.6 * a, z1), at(d + e, 2.6 * a, z1 + 1.05), at(d + e, -2.6 * a, z0 + 1.05)], PIPE); K.box('paint', F, [-6.3, -0.5], a > 0 ? [2.5, 3.4] : [-3.4, -2.5], [z1 - 0.1, z1], PIPE); } }
  // the deck at 70 m, with a glass edge that hangs out over nothing
  K.box('white', F, [-14, 2], [-5, 5], [69.4, 70]); for (const s of [-5, 5]) K.face('pane', [at(-14, s, 70), at(2, s, 70), at(2, s, 71.4), at(-14, s, 71.4)]); K.face('pane', [at(-14, -5, 70), at(-14, 5, 70), at(-14, 5, 71.4), at(-14, -5, 71.4)]);
  // the stage: a black box on white V-shaped legs, the clear roof stretched between the pipes
  for (const d of [22, 32]) for (const s of [-0.8, -0.3, 0.3, 0.8]) for (const e of [-1.7, 1.7]) K.pipe('paint', at(d, s * wide(d) * 0.9, 0), at(d + e, s * wide(d) * 0.95 + e * 0.4, 17), 0.2, 7, PIPE);
  K.box('dark', F, [38, 40], [-15, 15], [-1, 16]); for (const s of [-15, 12]) K.box('dark', F, [38, 56], [s, s + 3], [-1, 16.6]); K.box('dark', F, [38, 57], [-15, 15], [14.6, 16.8]); K.box('concrete', F, [36, 60], [-16, 16], [-1.5, 1.2]);
  const M = [], N = 16, U = []; const I = []; path.filter((p) => p.x > 19).forEach((p, i, all) => { for (let k = 0; k <= N; k++) { const q = at(p.x, ((k / N) * 2 - 1) * wide(p.x), p.y + 0.16); M.push(q.x, q.y, q.z); U.push(k, i); if (i && k) { const b = i * (N + 1) + k, a = b - N - 1; I.push(a - 1, b - 1, a, a, b - 1, b); } } }); return geometry(M, I, { uv: [U, 2] });
}

/** Every temporary stand is its own: how many rows, what people sit on, what covers it, what hangs on it, and how worn and how full it is. The order is the map's (scenery.json).
 * blocks: [share of the length, rows, how far it is set back, how full]; rows are cut to what fits on the mapped footprint. */
export const STANDS = [null,
  { name: 'Turn 1', base: 2.6, rise: 0.34, seat: 'bench', tint: '#c9cdd0', blocks: [[0.58, 30, 0, 0.97], [0.42, 24, 2.2, 0.9]], skirt: [0, 1, 6], front: 'open', flags: 6 },
  { name: 'Turn 19', base: 1.5, rise: 0.38, seat: 'bucket', tint: '#a3202a', blocks: [[1, 26, 0, 0.8]], skirt: [2, 7], front: 'cloth', flags: 3 },
  { name: 'Turn 15', base: 1.7, rise: 0.30, seat: 'bench', tint: '#aeb2b4', blocks: [[0.34, 34, 0, 0.94], [0.37, 27, 1.4, 0.72], [0.29, 31, 0.4, 0.88]], skirt: [0, 3, 1, 5], front: 'open', flags: 8 },
  { name: 'Turn 12', base: 2.1, rise: 0.40, seat: 'bucket', tint: '#d7d8d4', blocks: [[1, 23, 0, 0.92]], skirt: [4, 0], front: 'panel', roof: 'sheet', flags: 4 },
  { name: 'Turn 19 terrace', base: 1.2, rise: 0.36, seat: 'bucket', tint: '#27456f', blocks: [[0.3, 13, 0, 0.7], [0.4, 16, 0, 0.9], [0.3, 11, 1.8, 0.55]], skirt: [5], front: 'cloth', roof: 'sail', flags: 2 },
  { name: 'Lawn', base: 0.45, rise: 0.30, seat: 'plank', tint: '#8a6f4f', blocks: [[0.46, 5, 0, 0.6], [0.54, 5, 0.5, 0.75]], skirt: null, front: 'open', flags: 0 },
  { name: 'Turn 13 deck', base: 3.1, rise: 0.42, seat: 'bucket', tint: '#3c4247', blocks: [[1, 9, 0, 0.75]], skirt: [6], front: 'panel', roof: 'deck', flags: 2 },
  { name: 'Turn 20', base: 1.9, rise: 0.33, seat: 'bench', tint: '#b9bbb4', blocks: [[0.64, 27, 0, 0.9], [0.36, 18, 3, 0.45]], skirt: [7, 3], front: 'cloth', flags: 5 }];
const PRINTS = [['#10182c', '#e9e9e6', 'CIRCUIT OF THE AMERICAS'], ['#b3121c', '#f0eee8', 'FORMULA 1'], ['#e7e5de', '#1b2140', 'UNITED STATES GRAND PRIX'], ['#1d4f38', '#e9e9e6', 'AUSTIN  TEXAS'], ['#dedcd4', '#a3202a', 'COTA'], ['#24406f', '#dfe2e4', 'TURN 19'], ['#17181b', '#d9b23a', 'KEEP AUSTIN FAST'], ['#c9a02c', '#17181b', 'GENERAL ADMISSION']]; // one row each on the sheet of banner prints
function pylon(C, K, lap) { // the lap counter between the track and the pit exit
  const T = C.track, L = C.lane, o = {}, i = Math.round(352 / T.step); let d = T.wl[i]; for (; d < 30; d += 0.25) { T.wall(T.x[i] - T.ty[i] * d, T.y[i] + T.tx[i] * d, o); const x = T.x[i] - T.ty[i] * d, y = T.y[i] + T.tx[i] * d; let near = 99; for (let k = 0; k < L.n; k += 2) near = Math.min(near, Math.hypot(L.x[k] - x, L.y[k] - y) - Math.max(L.wl[k], L.wr[k])); if (o.d < -1.5 && near > 1.6) break; }
  const x = T.x[i] - T.ty[i] * d, y = T.y[i] + T.tx[i] * d, a = [x - T.ty[i] * 1.5, y + T.tx[i] * 1.5], b = [x + T.ty[i] * 1.5, y - T.tx[i] * 1.5], F = frame(a, b, C.groundZ(x, y)); K.box('dark', F, [0.9, 2.1], [-0.5, 0.5], [-1, 4]); K.box('dark', F, [0, 3], [-0.75, 0.75], [4, 23.2]); K.box('dark', F, [-0.6, 3.6], [-0.85, 0.85], [23.2, 27.6]);
  for (const o of [-0.78, 0.78]) lap.push([F, 1.5, o, 13.5, 2.8, 19], [F, 1.5, o * 1.12, 25.4, 4, 4.1]); return [x, y];
}

export function cota(C, flood, time) {
  const site = new Site(C, flood, PRINTS), { group: g, near, lattice, town, blocks, cloths, flags, tents, M } = site, screens = [], lap = [], two = { side: THREE.DoubleSide }, mesh = (...a) => site.mesh(...a);
  const special = (k, { F, l, w, lo, n, P, gable, at, a0, a1, b0 }) => {
    if (k === 1) { // the medical and media building beside the last corner
      const ring = P.map(([x, y]) => [x, y]); let a2 = 0; ring.forEach(([x, y], i) => { const [p, q] = ring[(i + 1) % ring.length]; a2 += x * q - p * y; }); if (a2 > 0) ring.reverse(); const top = F.z;
      ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], G = frame(q, p, top), e = Math.hypot(q[0] - p[0], q[1] - p[1]); town.box('stone', G, [0, e], [-0.3, 0], [lo, 4.4]); town.box('white', G, [0, e], [-0.25, 0.1], [4.4, 11.6]); if (e > 7) for (const h of [1.4, 5.6, 8.8]) town.box('glass', G, [1.6, e - 1.6], [0, 0.16], [h, h + (h < 2 ? 2.2 : 1.7)]); town.box('concrete', G, [0, e], [-0.4, 0.25], [11.6, 12.1]); });
      const shape = THREE.ShapeUtils.triangulateShape(ring.map(([x, y]) => new THREE.Vector2(x, y)), []); for (const t of shape) town.face('concrete', t.map((i) => V(ring[i][0], top + 11.5, -ring[i][1]))); for (let q = 0; q < 14; q++) { const s = 6 + ((q * 13.7) % (l - 14)), o = 6 + ((q * 8.9) % (w - 14)), [x, y] = F.ground(s, o); if (inside(P, x, y)) town.box('steel', F, [s, s + 2.6], [o, o + 1.8], [11.4, 12.9]); }
      return true;
    }
    if (k >= 97 && k <= 129) { if (k === 97 || k === 98) { // the amphitheatre's red seats, rising away from the stage
        const d = (q) => Math.hypot(q[0] + 227, q[1] - 7), G = d(F.ground(l / 2, 0)) < d(F.ground(l / 2, w)) ? F : frame(at(a1, b0), at(a0, b0), F.z), folk = [], rows = Math.max(3, Math.floor(w / 0.95)); town.box('concrete', G, [0, l], [0, w], [lo, 0.1]); tier(town, G, folk, { s: [0, l], o: 0, h: 0.1, rows, deep: 0.95, rise: 0.26, gap: 9, full: 0.3, seat: RED }); town.box('concrete', G, [0, l], [w - 0.2, w], [lo, rows * 0.26 + 1]); blocks.push(folk); } else if (k === 111 || k === 112) gable('ribbed', 'ribbed', 4.2, 0.8, 0.4); else marquee(town, F, l, w, lo, tents, n); return true; }
    return false;
  };
  const roof = mainStand(C, near, blocks, screens); pitHouse(C, near, blocks, screens); const clear = tower(C, lattice); pylon(C, near, lap); C.scenery.stands.forEach((st, k) => { if (k) bleachers(C, lattice, st, STANDS[k], blocks, cloths, flags); }); small(C, town, { taken: new Set([0, 2, 104, 105]), special });
  const sail = flooded(sunThrough(new THREE.MeshStandardMaterial({ color: 0xe9dfc8, roughness: 0.8, ...two, emissive: 0xffe2b4, emissiveIntensity: 0 }), 0.42, [1, 0.94, 0.8]), flood, 0.4), film = new THREE.MeshStandardMaterial({ color: 0xdfe6ea, roughness: 0.15, transparent: true, opacity: 0.45, depthWrite: false, ...two }); mesh(roof, sail); mesh(clear, film, false);
  // screens and the lap counter
  const picture = (w, h, draw, k) => new THREE.MeshStandardMaterial({ color: 0x050607, roughness: 0.35, emissive: 0xffffff, emissiveIntensity: k, emissiveMap: canvasTexture(w, h, draw, { wrap: false }), side: THREE.DoubleSide }), panel = (F, s, o, h, w, tall, mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, tall), mat); m.position.copy(F.at(s, o, h)); m.rotation.y = F.yaw + (o < 0 || F.flip ? Math.PI : 0); g.add(m); return m; };
  const tv = picture(512, 300, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#6f8fb8'); q.addColorStop(0.45, '#c8cfd4'); q.addColorStop(0.46, '#58703f'); q.addColorStop(0.62, '#48603a'); q.addColorStop(0.63, '#3a3b3d'); q.addColorStop(1, '#2a2b2d'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.fillStyle = '#b3161e'; c.beginPath(); c.moveTo(0, h * 0.66); c.lineTo(w, h * 0.6); c.lineTo(w, h * 0.63); c.lineTo(0, h * 0.72); c.fill(); c.fillStyle = '#10131c'; c.fillRect(12, 12, 118, 190); c.font = `600 17px ${FONT}`; for (let k = 0; k < 9; k++) { c.fillStyle = ['#ff8000', '#27f4d2', '#e8002d', '#3671c6', '#64c4ff'][k % 5]; c.fillRect(18, 22 + k * 20, 4, 14); c.fillStyle = '#fff'; c.fillText(`${k + 1}  ${['NOR', 'RUS', 'LEC', 'VER', 'SAI', 'PIA', 'HAM', 'ANT', 'ALO'][k]}`, 30, 35 + k * 20); } }, 0.9);
  for (const [F, s, o, h, w, tall] of screens) { const m = panel(F, s, o, h, w, tall, tv); m.rotation.y = F.yaw + Math.PI; m.position.add(V(0, 0, 0)); }
  const board = picture(192, 1216, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2f2ee'; c.font = `700 74px ${FONT}`; c.textAlign = 'left'; c.fillText('LAP', 16, 84); ['4', '81', '16', '1', '63', '44', '12', '14', '55', '23'].forEach((q, k) => { const y = 190 + k * 104; c.fillStyle = '#fff'; c.textAlign = 'left'; c.fillText(String(k + 1), 14, y + 20); c.fillStyle = '#ff3a1c'; c.textAlign = 'right'; c.fillText(q, w - 14, y + 20); }); }, 1.1), crown = picture(256, 264, (c, w, h) => { c.fillStyle = '#101a34'; c.fillRect(0, 0, w, h); c.fillStyle = '#c4161f'; c.fillRect(0, h * 0.72, w, h * 0.28); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `800 82px ${FONT}`; c.fillText('COTA', w / 2, h * 0.5); c.font = `700 32px ${FONT}`; c.fillText('AUSTIN  TX', w / 2, h * 0.9); }, 0.8);
  lap.forEach(([F, s, o, h, w, tall], k) => panel(F, s, o, h, w, tall, k % 2 ? crown : board));
  const chunks = site.finish(time);
  return { group: g, chunks, update(night) { site.update(night); sail.emissiveIntensity = 0.16 * night; tv.emissiveIntensity = 0.9 - 0.25 * night; } };
}
