// The buildings of the Red Bull Ring on their mapped spots: the pits, the Red Bull Wing over the start, the blue and silver stands, the bull under its arch, and the farms and church of Schönberg.
// Outlines, roof colours and the chequered seats are read off the satellite picture (2020s); the wing's length (over 90 m), the bull's height (17 m with its arch) and the 7 m of its horns are published.
// Guessed: every other height, the fronts of the buildings, the church tower, how full each stand is, and where on the banks people sit.
import * as THREE from 'three';
import { drawLate, geometry, grab, pitBuilding, rng, standStill } from './util.js';
import { Kit, SCALE, along, frame } from './build.js';
import { polyline, seatLine } from './seating.js';
import { makeCrowd } from './crowd.js';
import { makeLake } from './lake.js';
import { woods } from './woods.js';
import { PIPE, Site, banner, bleachers, facing, inside, lamps, marquee, r, rail, small, tier } from './stands.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), SILVER = '#b9bdc4', BLUE = '#3d5188', ROOF = '#8f97a5', DARK = '#3a4048';
const PRINTS = [['#14203f', '#e9e9e6', 'RED BULL RING'], ['#b3121c', '#f0eee8', 'FORMULA 1'], ['#e7e5de', '#17181b', 'AUSTRIAN GRAND PRIX'], ['#1f6a3a', '#f0eee8', 'STEIERMARK'], ['#e2661a', '#f4f2ec', 'ORANJE'], ['#c8102e', '#f2f0ea', 'SPIELBERG'], ['#17181b', '#e9e9e6', 'SERVUS IM MURTAL'], ['#dedcd4', '#14203f', 'ÖSTERREICHRING 1969']];

/** The big stands. front: walked with the track on the left, in metres; tiers from the front up; seats alternate silver and blue from block to block as they do from the air. */
export const STANDS = {
  start: { name: 'Start/Ziel, west', front: [43, -376, 154, -344.2], depth: 17, base: 3.2, tiers: [{ rows: 13, deep: 0.92, rise: 0.5 }], full: 1.2, seats: [SILVER, BLUE], roof: { clear: 4, over: 1.4, fall: 1.7, colour: ROOF, fins: 2 }, wall: '#565c64', print: 0 },
  finish: { name: 'Start/Ziel, east', front: [251, -316.6, 446, -266.8], depth: 17, base: 3.2, tiers: [{ rows: 13, deep: 0.92, rise: 0.5 }], full: 1.12, seats: [BLUE, SILVER, SILVER], roof: { clear: 4, over: 1.4, fall: 1.7, colour: '#858d9d', fins: 2 }, wall: '#565c64', print: 2 },
  nord: { name: 'Nord', of: 3, depth: 26, curved: true, base: 2.4, tiers: [{ rows: 21, deep: 0.96, rise: 0.52 }], full: 1.16, seats: ['#7d838c', '#7d838c', BLUE], roof: { clear: 4.4, over: 2.2, fall: 2.6, colour: '#8a92a2', fins: 1 }, wall: '#8d949c', print: 5 },
  lower: { back: ['#8e959d', '#8e959d', '#2b3c66'], name: 'Red Bull, lower', of: 0, depth: 35, base: 1.8, tiers: [{ rows: 16, deep: 1, rise: 0.4 }, { rows: 14, deep: 1, rise: 0.47, gap: 2.6, lift: 0.9 }], full: 1.2, seats: [BLUE, SILVER], white: true, print: 4, flags: 9 },
  upper: { back: ['#9aa0a6'], name: 'Red Bull, upper', of: 4, depth: 19, base: 2.2, tiers: [{ rows: 17, deep: 1.03, rise: 0.45 }], full: 1.15, seats: ['#4a5c8c', '#5a6a94', '#4a5c8c', '#9aa1ab'], print: 1, flags: 7 },
  mitte: { back: ['#2b3c66', '#a3a9af'], name: 'Mitte', front: [-120.8, -16.2, -194.7, 78], depth: 42, base: 1.6, tiers: [{ rows: 15, deep: 1, rise: 0.38 }, { rows: 15, deep: 1, rise: 0.46, gap: 2, lift: 0.6, more: 7 }], bay: 14.6, full: 1.05, seats: [SILVER, '#62719c'], print: 7, flags: 6 },
  thirteen: { back: ['#8a9198', '#7d848b'], name: 'Tribüne 13', front: [-579, 472, -668, 462], depth: 51.5, base: 2, tiers: [{ rows: 22, deep: 1, rise: 0.36 }, { rows: 23, deep: 1, rise: 0.42, gap: 3, lift: 0.8 }], bay: 12.7, full: 1.1, seats: ['#7f92b4', '#7f92b4', '#8c9cba'], white: true, print: 3, flags: 8 },
  ten: { back: ['#33466f', '#33466f', '#989ea5'], name: 'T10', front: [655, -204, 651, -58], depth: 22, base: 2.4, tiers: [{ rows: 9, deep: 0.98, rise: 0.4 }, { rows: 10, deep: 0.98, rise: 0.46, gap: 1.4, lift: 0.5 }], bay: 18.2, full: 1.18, seats: ['#6c7ba3', '#6c7ba3', SILVER], print: 6, flags: 6 } };
const tubes = (name, blocks, more) => ({ name, base: 1.5, rise: 0.36, seat: 'bucket', tint: '#55668f', blocks, skirt: [0, 2], front: 'open', flags: 4, ...more });
/** The smaller stands of steel tubes. Steiermark steps back block by block; the one in the infield has wooden benches and no name on the map. */
export const OPEN = {
  steiermark: { front: [-156, -427.6, -62, -404], depth: 13, style: tubes('Steiermark', [[0.2, 11, 0, 0.95], [0.2, 11, 0.5, 0.9], [0.2, 11, 0, 0.97], [0.2, 11, 0.5, 0.93], [0.2, 11, 0, 0.9]], { skirt: [3, 0, 4] }) },
  ost: { front: [651, -50, 651, 10], depth: 12, style: tubes('Ost', [[0.55, 11, 0, 0.8], [0.45, 10, 0.8, 0.9]], { tint: '#8d97ae', skirt: [2, 5], flags: 3 }) },
  infield: { front: [15, 113.5, 84, 131.5], depth: 19, style: tubes('Infield', [[0.6, 19, 1, 0.75], [0.4, 21, 0, 0.85]], { seat: 'plank', tint: '#a08d8a', skirt: [6, 1, 4], flags: 5 }) } };
/** Every stand by name with its front and depth, for the build and the test. */
export const outlines = (scenery) => [...Object.entries(STANDS).map(([k, st]) => ({ k, name: st.name, front: st.front || scenery.stands[st.of].front, depth: st.depth })), { k: 'wing', name: 'Red Bull Wing', front: WING, depth: 28 }, ...Object.entries(OPEN).map(([k, st]) => ({ k, name: st.style.name, front: st.front, depth: st.depth }))];
export const WING = [155.6, -343.6, 249.4, -320];
export const BULL = { x: -99, y: 49.5, feet: [[-110.6, 57], [-89, 42.6]], top: 17.2 };
export const PONDS = [Array.from({ length: 14 }, (_, k) => [69.5 + 20 * Math.cos((k * Math.PI) / 7), -190.5 + 11.5 * Math.sin((k * Math.PI) / 7)]), Array.from({ length: 14 }, (_, k) => [-473 + 12 * Math.cos((k * Math.PI) / 7), 110 + 19 * Math.sin((k * Math.PI) / 7)])];
/** Grass banks where people sit on blankets, as outlines. */
export const BANKS = [[[-292, 398], [-286, 434], [-151, 451], [-112, 440], [-151, 391], [-228, 389]], [[-53, 391], [92, 401], [170, 403], [209, 383], [92, 389], [-5, 378], [-63, 380]], [[-218, 129], [-180, 134], [-207, 88], [-157, 13], [-126, -31], [-160, -21], [-209, 61]], [[-714, 372], [-641, 318], [-607, 289], [-675, 289], [-723, 333]]];

/** A big stand, block by block, straight or bent: steps and chairs, a walkway between two tiers, and either a steel roof with a wall behind or open scaffolding. */
function arena(C, site, st) {
  const flat = st.front || C.scenery.stands[st.of].front, n = flat.length, P = st.curved ? seatLine(flat, st.depth) : polyline([flat[0], flat[1], flat[n - 2], flat[n - 1]]), L = P[P.length - 1].s, N = Math.round(L / (st.bay || 10.6)), w = L / N, X = (s, o) => { const p = along(P, s); return [p.x + p.nx * o, p.y + p.ny * o]; };
  // open stands go down a slope block by block, as the real ones do; under a roof everything is level
  const level = (from, to) => { let z = -1e9, low = 1e9; for (let s = from; s <= to + 0.01; s += (to - from) / Math.ceil((to - from) / 6)) { z = Math.max(z, C.groundZ(...X(s, 0))); for (const o of [0, st.depth / 2, st.depth]) low = Math.min(low, C.groundZ(...X(s, o))); } return { z, low: low - z - 1 }; }, whole = st.roof ? level(0, L) : null;
  let folk = []; for (let i = 0; i < N; i++) {
    const { z, low } = whole || level(i * w, (i + 1) * w);
    const [a, b, a1, b1] = [X(i * w, 0), X((i + 1) * w, 0), X(i * w, 1), X((i + 1) * w, 1)], F = { z, yaw: Math.atan2(b[1] - a[1], b[0] - a[0]), at: (s, o, h) => { const t = s / w, g = (k) => (a[k] + (a1[k] - a[k]) * o) * (1 - t) + (b[k] + (b1[k] - b[k]) * o) * t; return V(g(0), z + h, -g(1)); } }, K = site.kitAt(...a), end = i === 0 ? 0 : i === N - 1 ? w : null;
    let o = 0.6, h = st.base; const side = [[0, h]]; st.tiers.forEach((T, j) => {
      if (T.gap) { K.box('concrete', F, [0, w], [o, o + T.gap], [h - 0.35, h]); K.box('concrete', F, [0, w], [o + T.gap - 0.2, o + T.gap], [h, h + T.lift + 0.4], null, 'b'); if (i % 2 === 0) K.box('dark', F, [w / 2 - 1.2, w / 2 + 1.2], [o + T.gap - 0.26, o + T.gap - 0.18], [h, h + 1.2]); side.push([o, h], [o + T.gap, h]); o += T.gap; h += T.lift; }
      const rows = T.rows + (T.more && i >= N / 2 ? T.more : 0), seat = st.white && j ? '#c6c9cd' : st.seats[(i + j) % st.seats.length]; tier(K, F, folk, { s: [0, w], o, h, rows, deep: T.deep, rise: T.rise, gap: w, full: st.full * (j ? 0.94 : 1), seat }); o += rows * T.deep; h += rows * T.rise;
    }); side.push([o, h]); const D = o, top = h;
    K.box('concrete', F, [0, w], [0, 0.6], [low, st.base + 0.05]); K.box('paint', F, [0, w], [-0.05, 0], [low, st.base + 0.05], i % 2 ? '#7d8590' : '#868e99', 'tb'); rail(K, F, [0, w], 0.1, st.base + 0.05, false); K.box('concrete', F, [0, w], [D, D + (st.roof ? 2.4 : 0.9)], [top - 0.3, top]); if (!st.roof || i % 2 === 0) banner(site.cloths, (u, q, up) => F.at(u, -0.14 - q * 0.3, up), 0.4, w - 0.3, st.base - (st.roof ? 1.45 : 1.65), st.base - 0.1, (st.print + i * 3) % 8, true);
    if (st.roof) cover(K, F, st, { roofs: site.roofs, w, D, top, low, end, i, side }); else scaffold(K, F, st, { cloths: site.cloths, w, D, top, low, end, i, side });
    if (i % 2 || i === N - 1) { site.blocks.push(folk); folk = []; }
    for (let q = 0; !st.roof && q < st.flags / N; q++) if (r() < st.flags / N) { K.pipe('steel', F.at(w / 2, D + 0.7, top), F.at(w / 2, D + 0.7, top + 5), 0.05, 5); site.flags.push({ at: F.at(w / 2, D + 0.7, top + 4.9), yaw: 0.6 + 0.3 * r(), w: 2.3, h: 1.45, kind: i % 3 === 0 ? 0 : i % 3 === 1 ? 1 : undefined }); }
    if (i % 2) site.flags.push({ at: F.at(w * (0.2 + 0.5 * r()), -0.02, st.base + 1.1), yaw: facing(F), w: 1.2 + 0.6 * r(), h: 0.8 + 0.3 * r(), hang: true });
  }
}
/** A thin metal roof on raked steel beams, bowed slightly and falling to the back, with short upright fins on top. */
function cover(K, F, st, { roofs, w, D, top, low, end, i, side }) {
  const R = st.roof, back = D + 2.4, tip = -R.over, H = top + R.clear, edge = (q) => { const f = (q - tip) / (back + 1 - tip); return H + R.fall * (1 - f) + 0.7 * Math.sin(Math.PI * f); }, S = [0, 1, 2, 3, 4].map((k) => tip + ((back + 1 - tip) * k) / 4);
  for (let k = 0; k < 4; k++) for (const [d, m, c, kit] of [[0.12, 'paint', R.colour, roofs], [-0.04, 'ribbed', '#5a5f66', K]]) kit.face(m, [F.at(0, S[k], edge(S[k]) + d), F.at(w, S[k], edge(S[k]) + d), F.at(w, S[k + 1], edge(S[k + 1]) + d), F.at(0, S[k + 1], edge(S[k + 1]) + d)], c);
  K.box('paint', F, [0, w], [tip - 0.12, tip], [edge(tip) - 0.32, edge(tip) + 0.2], '#666c74'); for (let k = 0; k < R.fins; k++) { const s = (w * (k + 0.5)) / R.fins, a = tip + (back - tip) * 0.35, b = tip + (back - tip) * 0.72, A = F.at(s, a, edge(a) + 0.1), B = F.at(s, b, edge(b) + 0.1); K.face('paint', [A, B, F.at(s, b, edge(b) + 1)], '#626a78'); }
  for (const s of end === null || end === 0 ? [0.15] : [0.15, w - 0.15]) { const P = (q, h) => F.at(s, q, h), under = (q) => edge(q) - 0.15 - 1.3 * Math.max(0, (q - tip) / (back - tip)); K.pipe('paint', P(back, low), P(back, edge(back)), 0.22, 6, PIPE); for (let k = 0; k < 4; k++) { const a = S[k], b = Math.min(back, S[k + 1]); K.pipe('paint', P(a, edge(a) - 0.12), P(b, edge(b) - 0.12), 0.1, 5, PIPE); K.pipe('paint', P(a, under(a)), P(b, under(b)), 0.08, 5, PIPE); K.pipe('paint', P(b, under(b)), P(b, edge(b) - 0.12), 0.05, 4, PIPE); K.pipe('paint', P(a, edge(a) - 0.12), P(b, under(b)), 0.05, 4, PIPE); } K.pipe('paint', P(D * 0.7, top * 0.75), P(D * 0.7, under(D * 0.7)), 0.13, 6, PIPE); }
  K.box('paint', F, [0, w], [back, back + 0.2], [low, H - 1.4], i % 2 ? st.wall : new THREE.Color(st.wall).multiplyScalar(0.93), 'tb'); for (let s = 0; s < w; s += w / 6) K.box('paint', F, [s, s + 0.07], [back + 0.2, back + 0.28], [low, H - 1.4], '#8d949d', 'tb'); K.box('glass', F, [0.3, w - 0.3], [back - 0.02, back + 0.24], [H - 1.4, H - 0.4]); K.box('dark', F, [w / 2 - 1.4, w / 2 + 1.4], [back + 0.18, back + 0.26], [low, 2.6]); lamps(K, F, [[w / 2, D * 0.35, edge(D * 0.35) - 0.1, 0.35]]);
  if (end !== null) { const q = end ? end - 0.1 : 0.1; K.face('paint', [F.at(q, 0, low), F.at(q, back, low), F.at(q, back, top + 0.4), ...[...side].reverse().map(([a, b]) => F.at(q, a, b + 0.4))], st.wall); }
}
/** The frame of a temporary stand: posts, braces and rails, white mesh on the sides, stairs up the back. */
function scaffold(K, F, st, { cloths, w, D, top, low, end, i, side }) {
  const under = (q) => { let k = 1; while (k < side.length - 1 && side[k][0] < q) k++; const [a, b] = [side[k - 1], side[k]], f = (q - a[0]) / (b[0] - a[0] || 1); return a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, f)) - 0.3; }, m = Math.max(3, Math.round(D / 5)), tone = () => new THREE.Color().setScalar(0.72 + 0.35 * r());
  for (const s of end ? [0, w] : [0]) for (let k = 0; k <= m; k++) { const q = (D * k) / m; K.pipe('steel', F.at(s, q, low), F.at(s, q, under(q)), 0.06, 4, tone()); if (k) K.pipe('steel', F.at(s, q - D / m, low + 1), F.at(s, q, under(q)), 0.04, 4, tone()); }
  for (const h of [0.6, 1.15]) K.pipe('steel', F.at(0, D + 0.85, top + h), F.at(w, D + 0.85, top + h), 0.035, 4); for (let k = 0; k < 3; k++) K.pipe('steel', F.at((w * k) / 3, D + 0.85, k ? top - 0.3 : low), F.at((w * k) / 3, D + 0.85, top + 1.15), 0.04, 4); for (let h = 2; h < top - 1; h += 3) K.pipe('steel', F.at(0, D, h), F.at(w, D, h), 0.045, 4, tone());
  K.pipe('steel', F.at(i % 2 ? w : 0, D, low + 1), F.at(i % 2 ? 0 : w, D, top - 0.5), 0.045, 4, tone()); if (i % 2 === 0) banner(cloths, (u, q, h) => F.at(u, D + 0.95 + q, h), 0.2, w - 0.2, top - 0.4, top + 1.1, (st.print + i) % 8);
  K.box('ribbed', F, [0.05, w - 0.05], [D + 0.02, D + 0.08], [Math.max(low, -0.5) + 2.6, top - 0.2], st.back[i % st.back.length], 'tb');
  if (i % 3 === 1) { const n = Math.max(3, Math.round((top - low) / 1.6)); for (let k = 0; k < n; k++) { const h = top - ((k + 1) * (top - Math.max(low, 0))) / n; K.box('steel', F, [w / 2 - 1.5, w / 2 + 1.5], [D + 1 + k * 1.5, D + 2.5 + k * 1.5], [h, h + 0.12]); K.pipe('steel', F.at(w / 2 + 1.5, D + 1 + k * 1.5, h), F.at(w / 2 + 1.5, D + 1 + k * 1.5, h + 1.1), 0.03, 4); } }
  for (const s of [0.03, w - 0.03]) K.face('membrane', [...(end !== null && Math.abs(s - end) < 1 ? [F.at(s, 0, Math.max(low, -1)), F.at(s, D, Math.max(low, -1))] : [F.at(s, 0, side[0][1] - 1.2), F.at(s, D, top - 1.2)]), ...[...side].reverse().map(([a, b]) => F.at(s, a, b + 0.1))], '#c9cdd2');
}

/** The pits: garages under one long glazed floor with a balcony, a flat white roof broken by two dark stairwells, and an open terrace towards the exit of the last corner. */
function pits(C, site) {
  const K = site.near, B = pitBuilding(C), L = C.lane, z = Math.max(C.groundZ(...B.ring[0]), ...[...L.boxes].map((s) => L.z[Math.round(s)] - 0.02)), F = L.right > 0 ? frame(B.a, B.b, z) : frame(B.b, B.a, z), l = F.l, D = Math.min(24, B.depth), T1 = 5.7, TOP = 10.2;
  const a0 = F.ground(0, 0), s = (x) => Math.max(0, Math.min(l, (a0[0] - x) / Math.abs(F.ux))); // the map's x as metres from the east end
  const ROOFS = [[340, 325, 11.4, '#d3d5d7'], [325, 283, 13.4, '#b4b8bf'], [283, 216, 0, '#9a9ca3'], [216, 192, TOP, '#d6d8da'], [192, 176, 13.8, DARK], [176, 159, TOP, '#d6d8da'], [159, 143, 0, '#a4a6ac'], [143, 40, TOP, '#d6d8da']]; // from, to, height (0: an open terrace), colour, all from the air
  K.box('paint', F, [0, l], [9, D], [-3, T1], '#b9bdc2', 'tb'); for (const e of [0, l - 0.3]) K.box('paint', F, [e, e + 0.3], [0, D], [-3, T1 + 0.4], '#b9bdc2', 'tb');
  K.box('paint', F, [0, l], [-2.6, D], [T1 - 0.05, T1 + 0.35], '#8c8f95'); K.box('paint', F, [-0.1, l + 0.1], [-2.75, -2.6], [T1 - 0.35, T1 + 0.5], '#d0d3d6'); K.box('paint', F, [-0.1, l + 0.1], [-2.79, -2.74], [T1 - 0.1, T1 + 0.05], '#1c2c58'); rail(K, F, [0, l], -2.45, T1 + 0.35);
  ROOFS.forEach(([x0, x1, h, c], k) => {
    const a = k ? s(x0) : 0, b = k === ROOFS.length - 1 ? l : s(x1); if (b - a < 1) return; if (!h) { // the terrace on the roof: a white parapet, tables and parasols
      for (const o of [0.6, D - 0.3]) K.box('paint', F, [a, b], [o, o + 0.25], [T1 + 0.35, T1 + 1.4], '#c9cccf'); for (let q = a + 4; q < b - 3; q += 6.4) for (const o of [5, 12]) { K.pipe('paint', F.at(q, o, T1 + 0.3), F.at(q, o, T1 + 2.6), 0.05, 5, '#d9dcde'); K.pipe('cloth', F.at(q, o, T1 + 2.4), F.at(q, o, T1 + 3), 1.7, 8, (q | 0) % 3 ? '#f0ede4' : '#26376b', 0.05); } return; }
    K.box('paint', F, [a, b], [1.6, D], [T1 + 0.3, h - 0.3], c === DARK ? '#50565e' : '#c3c6ca', 'tb'); K.box('glass', F, [a + 0.3, b - 0.3], [1.45, 1.58], [T1 + 0.35, Math.min(h - 0.4, 9.7)]); K.box('glass', F, [a + 0.6, b - 0.6], [D, D + 0.08], [T1 + 1.2, T1 + 3]); if (h > 12) K.box('glass', F, [a + 0.5, b - 0.5], [1.5, 1.56], [10.4, h - 0.8]);
    for (let q = a + 0.3; q < b; q += 4.7) K.box('paint', F, [q - 0.09, q + 0.09], [0.9, 1.5], [T1 + 0.35, h - 0.3], '#cfd2d5', 'tb'); const out = c === DARK ? 0.4 : -2.4; K.box('paint', F, [a, b], [out, D + 0.5], [h - 0.3, h + 0.12], c); K.box('paint', F, [a, b], [out - 0.08, out], [h - 0.42, h + 0.24], c === DARK ? '#50565e' : '#d6d8da');
    if (k !== 4) for (let q = a + 6; q < b - 5; q += 13) K.box('ribbed', F, [q, q + 2.6], [D * 0.55, D * 0.55 + 1.8], [h + 0.1, h + 1.1], '#c4c8cb'); const dots = []; for (let q = a + 2; q < b; q += 4.7) dots.push([q, out + 1.1, h - 0.31, 0.12]); lamps(K, F, dots);
  });
  // race control sits in the raised part, above the pit exit side: a mast with cameras on its roof
  K.pipe('steel', F.at(s(300), 8, 13.4), F.at(s(300), 8, 22), 0.12, 6); K.box('dark', F, [s(300) - 0.7, s(300) + 0.7], [7.5, 8.5], [17, 17.8]);
  const folk = []; for (let q = 2; q < l - 2; q += 0.75) if (r() < 0.62 * (0.35 + Math.abs(Math.sin(q / 15)))) folk.push(new THREE.Matrix4().makeRotationY(facing(F) + (r() - 0.5) * 1.1).setPosition(F.at(q, -2.1 + 2.4 * r() ** 2, T1 + 0.82))); site.blocks.push(folk);
  // the lane falls along the building while its floors are level: panels close the wedge above the garages, and the wall past the last one at each end
  const spots = [...L.boxes].map((q) => { const g = L.posAt(q, L.garages - L.fastLane), e = (g.x - a0[0]) * F.ux + (g.y - a0[1]) * F.uy; return { e, h: L.z[Math.round(q)] - z }; }).sort((p, q) => p.e - q.e), first = spots[0].e - B.gap / 2, pitch = B.gap, last = first + pitch * spots.length, panel = (a, b, lo, k) => { if (T1 - 0.2 - lo > 0.3) K.box('paint', F, [a + 0.03, b - 0.03], [-0.08, 0], [lo, T1 - 0.2], k % 2 ? '#bcc0c5' : '#b2b7bd'); };
  spots.forEach(({ h }, k) => { for (let q = 0; q < 4; q++) panel(first + k * pitch + (q * pitch) / 4, first + k * pitch + ((q + 1) * pitch) / 4, h + 5.75, k + q); });
  for (const [a, b, h] of [[0, first, spots[0].h - 0.6], [last, l, spots[spots.length - 1].h - 0.6]]) { const n = Math.max(1, Math.round((b - a) / 5)), w = (b - a) / n; for (let k = 0; k < n; k++) { const q = a + k * w; panel(q, q + w, h, k); if (w > 3.5 && k % 6 !== 5) { K.box('dark', F, [q + 0.5, q + w - 0.5], [-0.11, -0.06], [h, h + 3.9]); for (let y = 0.4; y < 3.8; y += 0.55) K.box('ribbed', F, [q + 0.5, q + w - 0.5], [-0.13, -0.1], [h + y, h + y + 0.5], '#a7adb4'); } } }
  for (let q = 4; q < l - 6; q += 8.2) K.box('dark', F, [q, q + 4], [D - 0.02, D + 0.06], [-0.4, 3.6]);
  for (const x of [330, 262, 150, 84]) { const q = s(x); for (let k = 0; k < 11; k++) K.box('concrete', F, [q + k * 0.55, q + (k + 1) * 0.55], [D + 0.1, D + 1.9], [(k * T1) / 11, (k * T1) / 11 + 0.5]); K.pipe('steel', F.at(q, D + 1.9, 1.1), F.at(q + 6, D + 1.9, T1 + 1.1), 0.04, 4); }
}

/** The Red Bull Wing: a glazed hall shaped like a car's spoiler, lying across the middle of the start stand between two end plates. */
function wing(C, site) {
  const K = site.near, a = WING.slice(0, 2), b = WING.slice(2), z = Math.max(C.groundZ(...a), C.groundZ(...b)), F = frame(a, b, z), l = F.l, base = 3.2, rows = 12, D = 0.6 + rows * 0.92, low = -5, seatTop = base + rows * 0.5, SKIN = '#c4cad4';
  const parts = 9, w = l / parts; for (let i = 0; i < parts; i++) { const folk = []; tier(K, F, folk, { s: [i * w, (i + 1) * w], o: 0.6, h: base, rows, deep: 0.92, rise: 0.5, gap: w, full: 1.2, seat: i % 2 ? SILVER : BLUE }); site.blocks.push(folk); if (i % 2 === 0) banner(site.cloths, (u, q, h) => F.at(u, -0.14 - q * 0.3, h), i * w + 0.4, (i + 1) * w - 0.3, base - 1.45, base - 0.1, [0, 2, 0, 5, 0][i / 2], true); }
  K.box('concrete', F, [0, l], [-0.05, 0.6], [low, base + 0.05]); rail(K, F, [0, l], 0.1, base + 0.05, false); K.box('concrete', F, [0, l], [D, D + 3], [seatTop - 0.3, seatTop]);
  // the section of the spoiler: over and under skins from the leading edge to the back
  const skin = (q, up) => { const f = (q + 3) / 31; return up ? 15.2 + 2.1 * Math.sin(Math.PI * Math.min(1, 0.16 + 0.84 * f)) - 1.7 * f : 14.7 - 0.9 * f; }, Q = 8; for (let k = 0; k < Q; k++) { const o0 = -3 + (31 * k) / Q, o1 = -3 + (31 * (k + 1)) / Q; for (let i = 0; i < 12; i++) { const s0 = (l * i) / 12, s1 = (l * (i + 1)) / 12; site.roofs.face('paint', [F.at(s0, o0, skin(o0, 1)), F.at(s1, o0, skin(o0, 1)), F.at(s1, o1, skin(o1, 1)), F.at(s0, o1, skin(o1, 1))], new THREE.Color(ROOF).multiplyScalar(0.95 + 0.08 * r())); } K.face('paint', [F.at(0, o1, skin(o1, 0)), F.at(l, o1, skin(o1, 0)), F.at(l, o0, skin(o0, 0)), F.at(0, o0, skin(o0, 0))], '#c9ced6'); }
  K.box('paint', F, [0, l], [-3.15, -2.95], [skin(-3, 0) - 0.05, skin(-3, 1) + 0.12], SKIN); K.box('paint', F, [0, l], [27.9, 28.1], [skin(28, 0) - 0.05, skin(28, 1) + 0.15], SKIN); for (let k = 0; k < 14; k++) K.box('dark', F, [(k + 0.9) * (l / 15), (k + 0.9) * (l / 15) + 1.4], [6, 7.4], [skin(6, 1), skin(6, 1) + 0.35], '#9fb0c2');
  // the hall: glass leaning out over the seats, in tall white frames, on a floor that floats over the last rows
  const F0 = 10.1, lean = (h) => 6 - 3.2 * ((h - F0) / 4.4); K.box('paint', F, [0, l], [6, 27], [F0 - 0.7, F0], '#c9ced6'); K.face('glass', [F.at(l, lean(F0), F0), F.at(0, lean(F0), F0), F.at(0, lean(14.4), 14.4), F.at(l, lean(14.4), 14.4)]); for (let k = 0; k <= 26; k++) { const s = Math.min(l - 0.05, (l * k) / 26); K.pipe('paint', F.at(s, lean(F0) - 0.05, F0), F.at(s, lean(14.5) - 0.05, 14.5), k % 2 ? 0.05 : 0.12, 5, '#e3e6ea'); } K.pipe('paint', F.at(0, lean(12.2) - 0.05, 12.2), F.at(l, lean(12.2) - 0.05, 12.2), 0.06, 4, '#e3e6ea'); K.box('paint', F, [0, l], [5.8, 6.1], [F0 - 0.75, F0 + 0.05], SKIN);
  // end plates like a rear wing's, cut away at the lower front corner
  for (const s of [-0.5, l]) { const ring = [[-3.4, 13.4], [4.5, 8.8], [28.4, 8.8], [28.4, 14.8], [20, 16.6], [6, 17.9], [-3.4, 16.9]], P = (d) => ring.map(([o, h]) => F.at(s + d, o, h)); K.face('paint', P(0), '#d3d8df'); K.face('paint', P(0.5).reverse(), '#d3d8df'); ring.forEach(([o, h], k) => { const [q, g] = ring[(k + 1) % ring.length]; K.face('paint', [F.at(s, o, h), F.at(s + 0.5, o, h), F.at(s + 0.5, q, g), F.at(s, q, g)], '#aab1bb'); }); }
  for (let k = 0; k < 8; k++) for (const o of [13.2, 24]) K.pipe('paint', F.at(4 + (k * (l - 8)) / 7, o, low), F.at(4 + (k * (l - 8)) / 7, o, F0), 0.35, 8, '#d9dde2');
  // behind: the welcome centre, glass on the road side under a low canopy that sticks out more at the west end
  K.box('glass', F, [0, l], [25.4, 25.6], [low, F0 - 0.7]); K.box('paint', F, [0, l], [14.6, 25.2], [low, 4], '#d6d9dd', 't'); for (let s = 0; s <= l; s += l / 20) K.box('paint', F, [s - 0.1, s + 0.1], [25.5, 25.9], [low, F0 - 0.7], '#e3e6ea', 'tb'); const canopy = [[-8, 26], [l + 18, 24], [l + 16, 28], [l * 0.6, 34], [-8, 35]]; for (const [h, c] of [[4.4, '#99a0ab'], [3.9, '#d0d3d7']]) K.face('paint', canopy.map(([s, o]) => F.at(s, o, h)), c); canopy.forEach(([s, o], k) => { const [q, e] = canopy[(k + 1) % canopy.length]; K.face('paint', [F.at(s, o, 3.9), F.at(q, e, 3.9), F.at(q, e, 4.5), F.at(s, o, 4.5)], '#eceeee'); }); for (const [s, o] of [[-6, 34], [20, 33.4], [46, 33], [72, 31], [94, 29], [110, 26]]) K.pipe('paint', F.at(s, o - 0.6, low), F.at(s, o - 0.6, 3.9), 0.16, 6, PIPE);
}

/** A loft of flat steel plates along a bent spine: [forward, up, side, half width, half height] at every step. F: at(forward, side, up). */
function plates(K, F, spine, n, colour, m = 'seat') {
  const c = spine.map(([f, u, s]) => V(f, u, s)), rings = spine.map(([, , , rx, ry], k) => { const d = c[Math.min(k + 1, c.length - 1)].clone().sub(c[Math.max(0, k - 1)]).normalize(), side = V(0, 0, 1).addScaledVector(d, -d.z).normalize(), up = side.clone().cross(d); return Array.from({ length: n }, (_, q) => { const a = (q * 2 * Math.PI) / n; return c[k].clone().addScaledVector(side, Math.cos(a) * rx).addScaledVector(up, Math.sin(a) * ry); }); }), W = (v) => F.at(v.x, v.z, v.y), tint = () => new THREE.Color(colour).multiplyScalar(0.72 + 0.5 * r());
  for (let k = 0; k + 1 < rings.length; k++) for (let q = 0; q < n; q++) { const [a, b, d, e] = [rings[k][q], rings[k][(q + 1) % n], rings[k + 1][(q + 1) % n], rings[k + 1][q]].map(W), t = tint(); K.face(m, [a, b, d], t); K.face(m, [a, d, e], t); }
  for (const ring of [rings[0], rings[rings.length - 1]]) K.face(m, ring.map(W), tint());
}
/** The Bull of Spielberg: rusted steel plates, gilded horns 7 m across, charging south-west through a slender arch. Its place, bearing and span are from the air; the pose is guessed. */
function bull(C, site) {
  const K = site.kitAt(BULL.x, BULL.y), z = C.groundZ(BULL.x, BULL.y), dir = [-0.565, -0.825], F = frame([BULL.x, BULL.y], [BULL.x + dir[0], BULL.y + dir[1]], z), RUST = '#5e3827', GOLD = '#c8972c';
  plates(K, F, [[-4.7, 6.6, 0, 0.5, 0.7], [-4.2, 6.5, 0, 1.4, 1.7], [-2.9, 6.8, 0, 1.75, 2.1], [-1, 7.3, 0, 1.6, 1.85], [0.9, 8, 0, 1.75, 2.2], [2.5, 8.9, 0, 1.95, 2.7], [3.8, 9.3, 0, 1.75, 2.35], [4.9, 9.1, 0, 1.25, 1.6], [5.7, 8.5, 0, 1.05, 1.15], [6.6, 7.5, 0, 0.8, 0.9], [7.4, 6.5, 0, 0.55, 0.62], [7.7, 6.1, 0, 0.45, 0.45]], 12, RUST);
  for (const s of [-1, 1]) {
    plates(K, F, [[-3.4, 7, s * 0.9, 0.8, 1.5], [-3, 5.5, s * 1.15, 0.75, 1.25], [-2.5, 3.9, s * 1.2, 0.5, 0.75], [-3.4, 2.7, s * 1.2, 0.36, 0.42], [-4, 2, s * 1.2, 0.32, 0.36], [-3.7, 0.7, s * 1.2, 0.27, 0.3], [-3.4, 0.05, s * 1.2, 0.42, 0.46]], 8, RUST);
    plates(K, F, [[3, 8.3, s * 1.1, 0.75, 1.3], [3.6, 6.8, s * 1.4, 0.62, 0.85], [5, 5.8 + s * 0.5, s * 1.45, 0.42, 0.5], [5.1, 4.6 + s * 0.6, s * 1.45, 0.3, 0.32], [4.4, 3.5 + s * 0.7, s * 1.45, 0.27, 0.28], [4.5, 3 + s * 0.7, s * 1.45, 0.38, 0.38]], 8, RUST);
    plates(K, F, [[5.6, 9.4, s * 0.6, 0.34, 0.34], [5.7, 9.7, s * 1.7, 0.32, 0.32], [6.1, 10, s * 2.7, 0.25, 0.25], [6.8, 10.6, s * 3.3, 0.15, 0.15], [7.3, 11.5, s * 3.5, 0.03, 0.03]], 8, GOLD, 'paint'); plates(K, F, [[5.3, 9.2, s * 0.9, 0.12, 0.3], [5.1, 9.2, s * 1.7, 0.08, 0.25], [5, 9, s * 2.1, 0.03, 0.05]], 6, RUST);
  }
  plates(K, F, [[-4.6, 7.4, 0, 0.18, 0.18], [-5.6, 8.6, 0.1, 0.13, 0.13], [-6.6, 8.4, 0.3, 0.12, 0.12], [-7.1, 7, 0.4, 0.3, 0.3], [-7, 6.2, 0.4, 0.05, 0.05]], 6, RUST);
  K.pipe('concrete', F.at(-3.4, 0, -1.5), F.at(-3.4, 0, 0.1), 3.4, 20, '#a5a6a6'); K.pipe('concrete', F.at(-3.4, 0, 0.08), F.at(-3.4, 0, 0.1), 3.4, 20, '#a5a6a6', 0.01); // the slab it leaps from
  const [[ax, ay], [bx, by]] = BULL.feet, A = frame([ax, ay], [bx, by], z), N = 26, P = (k, side, out) => { const f = k / N, e = 4 * f * (1 - f), wide = 0.5 + 1.25 * (1 - e) ** 1.4, thick = 0.24 + 0.4 * (1 - e), th = Math.PI * f; return A.at(A.l * f - Math.cos(th) * thick * out * 0.9, side * wide, -0.6 + (BULL.top + 0.6) * e ** 0.86 + Math.sin(th) * thick * out); };
  for (let k = 0; k < N; k++) for (const [p, q] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]]) K.face('paint', [P(k, ...p), P(k, ...q), P(k + 1, ...q), P(k + 1, ...p)], '#b4bac2');
}

/** People on the grass, in groups with blankets and parasols, thinner towards the edges. */
function banks(C, site, time) {
  return BANKS.flatMap((P, n) => {
    const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], T = C.track, folk = [], orange = [], K = site.kitAt(P[0][0], P[0][1]), look = (x, y) => { let d = 1e9, b = 0; for (let i = 0; i < T.n; i += 6) { const e = Math.hypot(T.x[i] - x, T.y[i] - y); if (e < d) { d = e; b = i; } } return Math.atan2(T.x[b] - x, -(T.y[b] - y)); }, groups = Math.round(((x1 - x0) * (y1 - y0)) / 34);
    for (let g = 0; g < groups; g++) {
      const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0); if (!inside(P, x, y)) continue; const a = look(x, y), m = 2 + Math.floor(5 * r()), list = r() < 0.28 ? orange : folk, turn = r() * 3; for (let q = 0; q < m; q++) { const u = x + (r() - 0.5) * 3.4, v = y + (r() - 0.5) * 2.6; if (inside(P, u, v)) list.push(new THREE.Matrix4().makeRotationY(a + (r() - 0.5) * 0.9).setPosition(V(u, C.groundZ(u, v) + 0.44, -v))); }
      const spot = (s, o, h) => { const u = x + Math.cos(turn) * s - Math.sin(turn) * o, v = y + Math.sin(turn) * s + Math.cos(turn) * o; return V(u, C.groundZ(u, v) + h, -v); }; if (r() < 0.6) K.face('wood', [spot(-1.1, -0.8, 0.07), spot(1.1, -0.8, 0.07), spot(1.1, 0.8, 0.07), spot(-1.1, 0.8, 0.07)], ['#7c2a2c', '#2c4a72', '#4a6a44', '#b9ab88', '#c06a24'][Math.floor(r() * 5)]);
      if (r() < 0.09) { K.pipe('steel', spot(0, 0, 0), spot(0, 0, 2.3), 0.025, 4); K.pipe('cloth', spot(0, 0, 1.95), spot(0, 0, 2.4), 1.25, 8, ['#e8e2d2', '#26376b', '#b8282c', '#d8701c'][Math.floor(r() * 4)], 0.04); } else if (r() < 0.07) { K.pipe('steel', spot(0, 0, 0), spot(0, 0, 4.2), 0.03, 4); site.flags.push({ at: spot(0, 0, 4.1), yaw: 0.6 + 0.3 * r(), w: 1.6, h: 1.05, kind: n % 2 ? 0 : undefined }); }
    }
    return [[folk, {}], [orange, { suit: '#d9620f' }]].filter(([p]) => p.length).map(([p, o]) => { const c = makeCrowd(p, time, { stand: 0.35, ...o }); site.group.add(c.group); return c; });
  });
}

/** Buildings inside the circuit that are not houses: [height, walls, roof] by their place in the map file. */
const PLAIN = { 96: [6, '#e4e6e7', '#d5d8da'], 98: [4.5, '#6b7177', '#33363b'], 99: [5, '#dfe1e2', '#eceeee'], 100: [4.5, '#50565c', '#c9ccce'], 102: [4.5, '#e4e4e0', '#ecece8'], 103: [5, '#c6c8c4', '#7d8288'], 104: [6.5, '#7b8188', '#3c4046'] };
const CHURCH = 97, HOTEL = 68;
/** Farms, the church and the hotel of Schönberg: white walls below, dark boards and a long balcony above, and a wide brown roof. */
function village(C, site) {
  return (k, { F, l, w, lo, n, P, gable }) => {
    const K = site.townAt(...P[0]), [x, y] = P[0], area = l * w;
    if (PLAIN[k]) { const [h, wall, roof] = PLAIN[k]; K.box('paint', F, [0, l], [0, w], [lo, h], wall, 'tb'); K.box('paint', F, [-0.3, l + 0.3], [-0.3, w + 0.3], [h, h + 0.45], roof); for (const o of [[-0.05, 0.02], [w - 0.02, w + 0.05]]) for (let s = 1.5; s < l - 4; s += 5.2) { K.box('glass', F, [s, s + 3.6], o, [1, 2.9]); if (s % 3 < 1) K.box('dark', F, [s + 3.9, s + 4.9], o, [0, 2.4]); } return true; }
    if (k === CHURCH) {
      gable('shingle', 'paint', 8, 6.5, 0.4, '#5b5e66', '#dcd7ca'); const west = F.at(0, 0, 0).x < F.at(l, 0, 0).x, s0 = west ? -4.6 : l - 0.6, S = [s0, s0 + 5.2], O = [w / 2 - 2.6, w / 2 + 2.6], M = (h, e) => [F.at(S[0] - e, O[0] - e, h), F.at(S[1] + e, O[0] - e, h), F.at(S[1] + e, O[1] + e, h), F.at(S[0] - e, O[1] + e, h)], tip = F.at((S[0] + S[1]) / 2, w / 2, 29);
      K.box('paint', F, S, O, [lo, 18], '#dcd7ca', 'b'); const eaves = M(17.8, 0.4); eaves.forEach((q, i) => K.face('shingle', [q, tip, eaves[(i + 1) % 4]], '#54585f')); K.pipe('steel', tip, tip.clone().add(V(0, 1.6, 0)), 0.05, 4); for (const o of [[O[0] - 0.05, O[0]], [O[1], O[1] + 0.05]]) K.box('dark', F, [S[0] + 1.8, S[1] - 1.8], o, [13.5, 16]); for (let s = 5; s < l - 5; s += 5.5) for (const o of [[-0.05, 0.02], [w - 0.02, w + 0.05]]) K.box('glass', F, [s, s + 1.1], o, [3, 6]); return true;
    }
    if (k === HOTEL) {
      const ring = P.map((p) => [...p]), z = Math.max(...ring.map((p) => C.groundZ(...p))), turn = ring.reduce((a, [u, v], i) => { const [p, q] = ring[(i + 1) % ring.length]; return a + u * q - p * v; }, 0); if (turn > 0) ring.reverse();
      ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], e = Math.hypot(q[0] - p[0], q[1] - p[1]); if (e < 0.4) return; const G = frame(q, p, z); K.box('paint', G, [0, e], [-0.3, 0], [-6, 5.8], '#d8d2c3', 'tb'); K.box('wood', G, [0, e], [-0.3, 0.04], [5.8, 8.9], '#5a4331', 'tb'); K.box('shingle', G, [-0.8, e + 0.8], [-0.5, 1.1], [8.9, 9.4], '#5c5550'); for (let f = 0; f < 3; f++) for (let s = 1.2; s < e - 1.8; s += 3.1) K.box('glass', G, [s, s + 1.4], [0, 0.07], [0.7 + f * 3, 2.3 + f * 3]); });
      for (const t of THREE.ShapeUtils.triangulateShape(ring.map((p) => new THREE.Vector2(...p)), [])) K.face('shingle', t.map((i) => V(ring[i][0], z + 9.4, -ring[i][1])), '#66605a'); return true;
    }
    if (area < 85 || area > 1000 || Math.hypot(x, y) > 1150) return false; const barn = area > 380 || n % 4 === 1, h = barn ? 5.6 : 5.4, rise = Math.min(5.5, w * 0.3), roof = ['#7a5f50', '#6a5a52', '#85604a', '#5f5a58'][n % 4];
    gable('shingle', 'paint', h, rise, 1.1, roof, barn ? '#cbc1ab' : ['#d9d3c5', '#d6c9ac', '#cfcac0'][n % 3]); K.box('wood', F, [-0.06, l + 0.06], [-0.06, w + 0.06], [barn ? 2.6 : 3, h], barn ? '#5d4632' : '#6e523a', 'tb'); for (const s of [-0.07, l + 0.07]) K.face('wood', [F.at(s, 0, h), F.at(s, w, h), F.at(s, w / 2, h + rise - 0.1)], '#5d4632');
    if (barn) { K.box('dark', F, [l * 0.4, l * 0.4 + 4], [-0.1, 0], [0, 3.8]); K.box('dark', F, [l * 0.4, l * 0.4 + 4], [w, w + 0.1], [0, 3.8]); return true; }
    for (const [o, d] of [[0, -1], [w, 1]]) { const q = (a, b) => (d < 0 ? [o - b, o - a] : [o + a, o + b]); for (let s = 1.2; s < l - 1.8; s += 2.9) for (const f of [0.9, 3.6]) { K.box('glass', F, [s, s + 1.1], q(0.05, 0.11), [f, f + 1.3]); K.box('paint', F, [s - 0.1, s + 1.2], q(0.05, 0.13), [f - 0.1, f], '#e9e4d8'); } K.box('wood', F, [0.5, l - 0.5], q(0.06, 1.05), [2.95, 3.1], '#4c3826'); K.box('wood', F, [0.5, l - 0.5], q(0.98, 1.05), [3.1, 4], '#5c4430'); for (let s = 0.9; s < l - 1.6; s += 1.5) K.box('paint', F, [s, s + 1], q(1.05, 1.25), [3.75, 4.05], r() < 0.7 ? '#b3262e' : '#d06a8a'); } // geraniums along the balcony
    K.box('white', F, [l * 0.3, l * 0.3 + 0.9], [w * 0.4, w * 0.4 + 0.9], [h, h + rise + 0.9], '#e6dfd0'); return true;
  };
}

/** What the map leaves out and the picture shows: a hall and an office at the driving centre, white tents, and a covered footbridge of steel over the road behind Turn 1. Middle, long side, short side, bearing. */
export const HALLS = [[173, -132, 74, 25, 91, 6.5], [172, -38, 40, 13, 91, 5]]; export const TENTS = [[-139, 103, 16, 7, 62], [-130, 105.5, 16, 7, 62], [-97, 92, 34, 14, -17], [-262, -427, 46, 12, 9]];
export const placed = (x, y, l, w, deg) => { const a = (deg * Math.PI) / 180, u = [Math.cos(a), Math.sin(a)], c = [x - (u[0] * l) / 2 - (u[1] * w) / 2, y - (u[1] * l) / 2 + (u[0] * w) / 2]; return [c, [c[0] + u[0] * l, c[1] + u[1] * l]]; };
function extras(C, site) {
  for (const [x, y, l, w, deg, h] of HALLS) { const F = frame(...placed(x, y, l, w, deg), C.groundZ(x, y)), K = site.kitAt(x, y); K.box('paint', F, [0, l], [0, w], [-3, h], '#a9b0b7', 'tb'); K.box('paint', F, [-0.4, l + 0.4], [-0.4, w + 0.4], [h, h + 0.4], '#9fa6b0'); for (let s = 2; s < l - 5; s += 7) for (const o of [[-0.06, 0], [w, w + 0.06]]) K.box('glass', F, [s, s + 5], o, [1, 3.6]); }
  TENTS.forEach(([x, y, l, w, deg], k) => marquee(site.town, frame(...placed(x, y, l, w, deg), C.groundZ(x, y)), l, w, -2, site.tents, k * 5 + 2));
  const a = [-9, -433], b = [12, -401], F = frame(a, b, Math.max(C.groundZ(...a), C.groundZ(...b), C.groundZ(2, -417) + 5.2)), l = F.l, K = site.kitAt(...a), n = 11, W = 2.2; K.box('concrete', F, [0, l], [-W, W], [-0.35, 0]); K.box('ribbed', F, [-0.3, l + 0.3], [-W - 0.3, W + 0.3], [3, 3.15], '#a9aeb3');
  for (const o of [-W, W]) { for (const h of [0, 3]) K.pipe('paint', F.at(0, o, h), F.at(l, o, h), 0.12, 6, '#8d949b'); for (let k = 0; k <= n; k++) { const s = (l * k) / n; K.pipe('paint', F.at(s, o, 0), F.at(s, o, 3), 0.07, 5, '#8d949b'); if (k) K.pipe('paint', F.at(s - l / n, o, k % 2 ? 0 : 3), F.at(s, o, k % 2 ? 3 : 0), 0.05, 5, '#8d949b'); } }
  for (const s of [0.6, l - 0.6]) K.box('concrete', F, [s - 0.6, s + 0.6], [-W, W], [C.groundZ(...F.ground(s, 0)) - F.z - 1, -0.3]);
}

/** White saw teeth on the blue strip behind the kerbs at the exits of Turns 6 and 8, three to every pair of kerb blocks, as on pictures from 2023 to 2026: [from, to, side], 1 is the left. */
export const TEETH = [[2826, 2918, -1], [3276, 3384, 1]];
const TOOTH = { pair: 4.8, long: 0.72, wide: 1.45 }; // metres: from one group to the next, one tooth along the road, and from its tip at the kerb to its base
export function sawTeeth(T) {
  const out = []; for (const [from, to, side] of TEETH) for (let a = from; a + 3 * TOOTH.long <= to; a += TOOTH.pair) for (let k = 0; k < 3; k++) { const s = a + k * TOOTH.long, i = Math.round(s / T.step) % T.n, kerb = (side > 0 ? T.kerbL : T.kerbR)[i]; if (kerb < 0.5) continue; const d = (side > 0 ? T.wl : T.wr)[i] + kerb + 0.2; out.push({ i, side, edge: d, P: [[s, d], [s, d + TOOTH.wide], [s + TOOTH.long, d + TOOTH.wide]] }); }
  return out;
}
function teeth(C, site) {
  const T = C.track, pos = [], idx = []; for (const { i, side, edge, P } of sawTeeth(T)) {
    const k = pos.length / 3; for (const [s, d] of P) { const p = T.posAt(s, side * d), g = C.groundZ(p.x, p.y), lip = T.heightAt(i, side * d) + 0.01, f = Math.min(1, (d - edge + 0.08) / 0.45); pos.push(p.x, Math.max(g, lip + (g - lip) * f) + 0.014, -p.y); } // behind the kerb the edge of the road runs down to the ground (circuit.js)
    idx.push(...(side < 0 ? [k, k + 1, k + 2] : [k, k + 2, k + 1]));
  }
  const m = new THREE.Mesh(geometry(pos, idx), new THREE.MeshStandardMaterial({ color: '#cfcdc6', roughness: 0.85, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -16 })); m.receiveShadow = true; m.renderOrder = 1; m.name = 'teeth'; site.group.add(m);
}

/** The spruce slopes round the circuit are a closed dark wall on every picture; the map of woods has a tree every ten metres. Two more beside each one, on the slopes only: x, y and 1000 x kind + height in tenths of a metre, as in woods.bin. */
export function denser(T, bin) {
  const rand = rng(47), spots = []; for (let i = 0; i < T.n; i += 12) spots.push([T.x[i], T.y[i]]);
  const out = []; for (let k = 0; k < bin.length; k += 3) {
    const [x, y, v] = [bin[k], bin[k + 1], bin[k + 2]], far = Math.hypot(x, y); if (far < 500 || far > 1750 || spots.some(([a, b]) => (a - x) ** 2 + (b - y) ** 2 < 110 ** 2)) continue;
    for (let q = 0; q < 2; q++) { const a = rand() * 6.283, d = 4.5 + 4 * rand(); out.push(Math.round(x + d * Math.cos(a)), Math.round(y + d * Math.sin(a)), 1000 * (rand() < 0.85 ? 1 + Math.floor(rand() * 2) : Math.floor(v / 1000)) + Math.round((v % 1000) * (0.75 + 0.3 * rand()))); }
  }
  return new Int16Array(out);
}
function slopes(C, site) {
  grab(C.dir + 'woods.bin').then((b) => b.arrayBuffer()).then((bin) => { const g = woods(C, denser(C.track, new Int16Array(bin)).buffer, site.flood).group; g.name = 'slopes'; g.traverse((m) => { m.castShadow = false; }); drawLate(g); standStill(g); site.group.add(g); }); // the file is here already: the woods near the road came out of it (wild.js)
}

export function redBullRing(C, flood, time) {
  const site = new Site(C, flood, PRINTS), { town, blocks, cloths, flags } = site; site.roofs = new Kit(SCALE); /* the upper skins of thin roofs: the lower ones cast the shadow, or a roof would shade itself in stripes */
  for (const st of Object.values(STANDS)) arena(C, site, st); for (const st of Object.values(OPEN)) bleachers(C, site.kitAt(st.front[0], st.front[1]), st, st.style, blocks, cloths, flags);
  pits(C, site); wing(C, site); bull(C, site); extras(C, site); teeth(C, site); slopes(C, site); for (const shore of PONDS) makeLake(C, site, time, shore);
  small(C, site, { taken: new Set(C.scenery.buildings.flatMap((b, k) => (b.k === 'pit' ? [k] : []))), special: village(C, site) });
  site.roofs.meshes(site.M, site.group, () => false); const chunks = [...banks(C, site, time), ...site.finish(time)]; return { group: site.group, chunks, update: (night) => site.update(night) };
}
export { redBullRing as build };
