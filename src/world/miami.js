// Miami: a circuit laid through the car parks of Hard Rock Stadium (stadium.js draws the stadium itself).
// Real, measured on the satellite picture: the pit building's outline, its white ribbed roof, the paved terrace along its front and the two links to the stadium; the nine footbridges; the three motorway ramps over Turns 14 to 16 and which of them runs on top; the tennis stands; the white containers east of Turn 13; where palms stand and where broad trees do.
// Known to be there in race week, but on no map or picture: the stands beside the track, the marina of yachts on painted water inside Turns 6 to 8, the beach club inside Turns 12 and 13. The names of the start, Turn 1, marina, beach and Turn 18 stands are the organiser's.
// Guessed: the exact outline, rows, colours and fullness of every race stand, all heights but the pit building's 14 m, the club house at the marina, how the yachts lie, the pools and cabins, the white tents, the parked cars, and every front not seen from above.
import * as THREE from 'three';
import { canvasTexture, flooded, geometry, patch, pitBuilding, rng, sunThrough } from './util.js';
import { Kit, frame } from './build.js';
import { makeCrowd } from './crowd.js';
import { oaks } from './oaks.js';
import { polyline } from './seating.js';
import { PIPE, Site, bleachers, facing, inside, lamps, marquee, rail } from './stands.js';

const r = rng(305), V = (x, y, z) => new THREE.Vector3(x, y, z), TEAL = '#1f9aa5', CORAL = '#e0705a', TAN = '#cdb79a', WHITE = '#eceae4', SIT = 0.47;
const PRINTS = [['#0f8f9c', '#f4f2ec', 'MIAMI INTERNATIONAL AUTODROME'], ['#c40d1a', '#f4f2ec', 'FORMULA 1'], ['#12263f', '#7fd6d8', 'MIAMI GRAND PRIX'], ['#e0705a', '#fbf3e6', 'MIAMI GARDENS'], ['#efece4', '#0f8f9c', 'MIAMI'], ['#d9518c', '#fdf2f4', 'FLORIDA'], ['#14171c', '#e9e7e1', 'FORMULA 1'], ['#f0c26a', '#2a2118', 'RACE WEEK MIAMI']];
const style = (name, blocks, more = {}) => ({ name, blocks, tint: '#a9b2b6', base: 1.8, rise: 0.42, seat: 'bench', front: 'cloth', flags: 3, skirt: [0, 2], ...more });

/** Stands put up for the race: a front line that walks with the track on its left, and how far back they reach. */
export const RACE = [
  { name: 'Start and finish', from: 246, to: 8, side: 1, depth: 27, style: style('Start', [[0.26, 29, 0, 0.95], [0.25, 29, 0, 0.98], [0.24, 27, 1.4, 0.93], [0.25, 29, 0, 0.97]], { base: 2.8, rise: 0.47, seat: 'bucket', tint: '#2a8f9b', front: 'panel', flags: 8, skirt: [0, 1, 4] }) },
  { name: 'Turn 1', front: [178, -76, 206, -68, 234, -59, 262, -50], depth: 19, style: style('Turn 1', [[0.5, 21, 0, 0.97], [0.5, 19, 1.2, 0.92]], { base: 2.4, rise: 0.46, tint: '#8fa3ad', flags: 5, skirt: [1, 0] }) },
  { name: 'Turn 1 north', front: [290, 10, 268, 13, 246, 15, 226, 17], depth: 12, style: style('Turn 1 north', [[1, 12, 0, 0.9]], { tint: '#c7cbcb', roof: 'sail', front: 'panel', skirt: [3] }) },
  { name: 'Turn 5', front: [62, -249, 90, -243, 118, -235, 146, -224], depth: 15, style: style('Turn 5', [[0.36, 16, 0, 0.88], [0.64, 17, 0, 0.95]], { tint: '#9fb0a8', skirt: [2, 5] }) },
  { name: 'Marina north', front: [-672, 1, -700, -6, -728, -13, -756, -21], depth: 10, style: style('Marina north', [[1, 10, 0, 0.93]], { base: 1.5, tint: '#b9c0c2', front: 'panel', flags: 4, skirt: [4, 0] }) },
  { name: 'Marina west', front: [-802, -84, -802, -106, -800, -128, -795, -150, -786, -171], depth: 17, style: style('Marina west', [[0.4, 18, 0, 0.96], [0.6, 19, 0, 0.9]], { base: 2.2, rise: 0.45, tint: '#5f8f9a', roof: 'deck', flags: 4, skirt: [0, 3, 2] }) },
  { name: 'Marina south', front: [-748, -220, -724, -216, -700, -212, -676, -208], depth: 13, style: style('Marina south', [[0.55, 14, 0, 0.94], [0.45, 12, 0.8, 0.86]], { tint: '#b2a793', skirt: [7, 1], seat: 'plank' }) },
  { name: 'Turn 9', from: 1868, to: 1972, side: -1, depth: 11, style: style('Turn 9', [[0.3, 11, 0, 0.82], [0.4, 12, 0, 0.9], [0.3, 10, 0.6, 0.78]], { base: 1.4, tint: '#a3a9ab', skirt: [5, 6] }) },
  { name: 'Turn 11', front: [628, -121, 648, -110, 668, -99, 690, -86], depth: 18, style: style('Turn 11', [[1, 20, 0, 0.95]], { base: 2.2, rise: 0.46, tint: '#b9604f', flags: 5, skirt: [3, 2] }) },
  { name: 'Beach', front: [588, 62, 583, 40, 582, 18, 585, -4, 592, -22], depth: 18, style: style('Beach', [[0.34, 19, 0, 0.97], [0.33, 20, 0, 0.93], [0.33, 18, 0.8, 0.98]], { base: 2.4, rise: 0.45, tint: '#d8c39a', roof: 'sheet', flags: 6, skirt: [3, 5, 0] }) },
  { name: 'Turn 13', front: [682, 77, 664, 77, 646, 77.5, 628, 78], depth: 11, style: style('Turn 13', [[1, 11, 0, 0.87]], { base: 1.2, tint: '#aab8bd', front: 'panel', skirt: [6, 4] }) },
  { name: 'Turn 18', front: [-466, 180, -440, 177, -414, 177, -390, 183, -368, 193], depth: 19, style: style('Turn 18', [[0.5, 21, 0, 0.94], [0.5, 22, 0, 0.98]], { base: 2.6, rise: 0.46, tint: '#6d8794', flags: 6, skirt: [2, 0, 1] }) },
];
/** The front rail of a race stand as the map would draw it. */
export function frontOf(st, T) {
  if (st.front) return st.front; const o = {}, out = []; for (let k = 0; k <= 12; k++) { const p = T.posAt(st.from + ((st.to - st.from) * k) / 12), nx = -Math.sin(p.hd) * st.side, ny = Math.cos(p.hd) * st.side; let d = 6; for (; d < 40; d += 0.25) { T.wall(p.x + nx * d, p.y + ny * d, o); if (o.d < -2.4) break; } out.push(p.x + nx * d, p.y + ny * d); } return out;
}
/** The mapped stands of the tennis courts, by their number in scenery.json: aluminium benches, nearly empty on a race day. */
export const TENNIS = Array.from({ length: 19 }, (_, k) => style(k < 2 ? 'Tennis show court' : 'Tennis', [[1, [11, 13, 20, 21, 5, 7, 3, 4, 3, 3, 3, 4, 5, 6, 5, 18, 16, 11, 5][k], 0, [0.2, 0.16, 0.34, 0.4, 0.1, 0.12, 0.05, 0.08, 0.04, 0.06, 0.03, 0.55, 0.08, 0.1, 0.07, 0.36, 0.3, 0.14, 0.11][k]]], { base: [0.9, 1, 1.8, 1.9, 0.5, 0.6, 0.4, 0.45, 0.4, 0.42, 0.44, 0.5, 0.6, 0.55, 0.52, 2, 1.7, 0.8, 0.62][k], rise: 0.36 + (k % 4) * 0.02, tint: ['#9fb0bb', '#a9b5bd', '#8ea6b6', '#93a9b7', '#b4bbbf'][k % 5], front: 'open', flags: 0, skirt: k === 2 || k === 3 || k > 14 ? [k % 2 ? 4 : 0] : null }));

// ---------- the pit building: garages (pit.js draws those), two floors of glass suites set back behind terraces, and a long white roof over the upper one
/** Metres out from the garage doors: the upper glass, the front edge of the roof, its back edge. Heights: both terraces, and the roof's front. */
export const PITS = { glass: [2.8, 9.6], roof: [8.2, 25], deep: 25, floors: [5.65, 9.9], top: 14 };
function pits(C, site) {
  const K = site.near, B = pitBuilding(C), L = C.lane, z = Math.max(...[...L.boxes].map((s) => L.z[Math.round(s)] - 0.02)), F = L.right > 0 ? frame(B.a, B.b, z) : frame(B.b, B.a, z), l = F.l, D = Math.min(PITS.deep, B.depth), [T1, T2] = PITS.floors, H = PITS.top, [G1, G2] = PITS.glass, bays = 32, w = l / bays, folk = [];
  K.box('white', F, [0, l], [11, D - 0.6], [-1.5, T2], '#d9dad6', 'tb'); for (const s of [0, l - 0.3]) { K.box('white', F, [s, s + 0.3], [0, D - 0.6], [-1.5, T2 + 0.3], WHITE); K.box('white', F, [s, s + 0.3], [G2, D - 0.6], [T2, H - 0.3], WHITE); }
  // the lower terrace: pale paving out over the pit lane, tables, planters; the upper one: dark boards stepping down to a rail
  K.box('concrete', F, [0, l], [-3.2, 11.2], [T1 - 0.05, T1 + 0.3], TAN); K.box('paint', F, [0, l], [-3.4, -3.2], [T1 - 0.6, T1 + 0.45], '#f1f0ec'); K.box('paint', F, [0, l], [-3.43, -3.4], [T1 - 0.32, T1 - 0.1], TEAL); rail(K, F, [0, l], -3.1, T1 + 0.3); K.box('glass', F, [0.4, l - 0.4], [G1, G1 + 0.1], [T1 + 0.3, T2 - 0.3]);
  K.box('wood', F, [0, l], [0.4, G2 + 2], [T2 - 0.25, T2 + 0.1], '#6d5a49'); K.box('paint', F, [0, l], [0.2, 0.4], [T2 - 0.65, T2 + 0.25], '#f1f0ec'); rail(K, F, [0, l], 0.5, T2 + 0.1); K.box('glass', F, [0.4, l - 0.4], [G2, G2 + 0.1], [T2 + 0.1, H - 0.7]);
  for (const [k, h] of [[0, 0.32], [1, 0.64], [2, 0.96]]) K.box('wood', F, [2, l - 2], [5.4 + k * 1.1, 6.5 + k * 1.1 + (k === 2 ? 0.8 : 0)], [T2 + 0.1, T2 + 0.1 + h], '#7a6654', 'b'); // three broad steps to sit on, facing the grid
  for (let k = 0; k <= bays; k++) { const s = Math.min(l - 0.2, Math.max(0.2, k * w)); for (const [o, a, b] of [[G1 - 0.1, T1, T2 - 0.2], [G2 - 0.1, T2, H - 0.6]]) K.box('paint', F, [s - 0.12, s + 0.12], [o - 0.1, o + 0.15], [a, b], '#e9e8e3', 'tb'); K.pipe('paint', F.at(s, -2.9, T1 + 0.3), F.at(s, 0.7, T2 - 0.5), 0.07, 5, PIPE); K.pipe('paint', F.at(s, G2 - 0.9, T2), F.at(s, G2 - 0.9, H - 0.4), 0.11, 6, PIPE); }
  // the roof: white standing-seam panels, falling gently to the back; its front edge is an open white grille
  const [a, b] = PITS.roof, slope = (o) => H + 0.35 - 0.5 * ((o - a) / (b - a)); K.face('ribbed', [F.at(-0.8, a + 3, slope(a + 3)), F.at(-0.8, b, slope(b)), F.at(l + 0.8, b, slope(b)), F.at(l + 0.8, a + 3, slope(a + 3))], '#ffffff'); K.box('white', F, [-0.8, l + 0.8], [a + 3, b], [H - 0.75, H - 0.45], WHITE, 't'); for (const o of [a, b - 0.15]) K.box('paint', F, [-0.8, l + 0.8], [o, o + 0.15], [H - 0.7, slope(o) + 0.06], '#f3f2ee'); for (const s of [-0.8, l + 0.65]) K.box('paint', F, [s, s + 0.15], [a, b], [H - 0.7, H + 0.05], '#f3f2ee');
  for (let q = 0; q < 6; q++) K.box('paint', F, [-0.8, l + 0.8], [a + 0.35 + q * 0.45, a + 0.55 + q * 0.45], [H - 0.35, H - 0.1], '#f3f2ee'); for (let s = 0; s <= l; s += w) K.box('paint', F, [s - 0.06, s + 0.06], [a, a + 3], [H - 0.55, H - 0.35], '#f3f2ee'); for (let s = w; s < l; s += w) K.box('paint', F, [s - 0.05, s + 0.05], [a + 3, b], [H - 0.2, H + 0.36], '#dcdddb'); for (let k = 0; k < 9; k++) { const s = 14 + k * (l - 30) / 8; K.box('white', F, [s, s + 3.4], [19, 21.4], [H, H + 1.2], '#cfd3d3'); } // seams, and machines on the roof
  for (let k = 0; k < bays; k++) { // each bay of terrace is furnished its own way
    const s0 = k * w, kind = (k * 5 + 2) % 4; lamps(K, F, [[s0 + w / 2, 6, H - 0.8, 0.2], [s0 + w / 2, -0.6, T2 - 0.7, 0.18]]);
    if (kind === 0) { K.pipe('paint', F.at(s0 + w / 2, -1, T1 + 0.3), F.at(s0 + w / 2, -1, T1 + 2.7), 0.04, 5, PIPE); const top = F.at(s0 + w / 2, -1, T1 + 3.15), c = Array.from({ length: 8 }, (_, i) => F.at(s0 + w / 2 + 1.7 * Math.cos((i * Math.PI) / 4), -1 + 1.7 * Math.sin((i * Math.PI) / 4), T1 + 2.6)); c.forEach((p, i) => K.face('cloth', [p, c[(i + 1) % 8], top], i % 2 ? '#ffffff' : TEAL)); } else if (kind === 1) K.box('wood', F, [s0 + 1.2, s0 + w - 1.2], [-1.6, -1], [T1 + 0.3, T1 + 1.35], '#a98b66', 'b'); else for (const s of [s0 + 1.6, s0 + w - 2.4]) K.box('white', F, [s, s + 0.8], [-1.9, -1.1], [T1 + 0.3, T1 + 1.02], '#ffffff', 'b');
    for (let s = s0 + 0.4; s < s0 + w; s += 0.62) { if (r() < 0.5) folk.push(new THREE.Matrix4().makeRotationY(facing(F) + (r() - 0.5) * 0.9).setPosition(F.at(s, -2.6 + 3.6 * r() ** 2, T1 + 0.3 + SIT))); for (let q = 0; q < 3; q++) if (r() < 0.42) folk.push(new THREE.Matrix4().makeRotationY(facing(F) + (r() - 0.5) * 0.6).setPosition(F.at(s, 5.9 + q * 1.1, T2 + 0.55 + q * 0.32))); if (r() < 0.3) folk.push(new THREE.Matrix4().makeRotationY(facing(F) + (r() - 0.5) * 0.8).setPosition(F.at(s, 1.2 + r(), T2 + 0.1 + SIT))); }
  }
  // the paddock side: doors and strips of window under an open gallery, and the two enclosed links to the stadium
  for (let s = 4; s < l - 6; s += w) { K.box('dark', F, [s, s + 3], [D - 0.62, D - 0.55], [0, 2.7]); K.box('glass', F, [s - 1.5, s + 4.5], [D - 0.62, D - 0.55], [T1 + 0.9, T1 + 3]); K.pipe('paint', F.at(s + 5.2, D + 1.4, -1.5), F.at(s + 5.2, D + 1.4, H - 0.6), 0.16, 6, PIPE); } for (const h of [T1, T2]) { K.box('concrete', F, [0, l], [D - 0.6, D + 1.6], [h - 0.25, h], '#cfcdc6'); rail(K, F, [0, l], D + 1.5, h, false); }
  for (const s of [0.09, 0.69]) { K.box('white', F, [s * l, s * l + 5], [D + 1.6, D + 17], [T1, T1 + 3.2], WHITE); K.box('glass', F, [s * l - 0.05, s * l + 5.05], [D + 2, D + 16.6], [T1 + 0.9, T1 + 2.5], null, 'tb'); }
  const part = Math.ceil(folk.length / 5); for (let k = 0; k < 5; k++) site.blocks.push(folk.slice(k * part, (k + 1) * part));
}

// ---------- over the road: scaffold footbridges with stairs, and the ramps of the motorway
/** Colour of the lattice of each footbridge, by its number in scenery.json; the ramps (0 to 2) are drawn from RAMPS instead. */
const LATTICE = { 3: '#8f979b', 4: '#8f979b', 5: '#3f6a4c', 6: '#9aa1a4', 7: '#456f52', 8: '#3c6649', 9: '#a4a9aa', 10: '#a0a6a8' };
/** The ramps, traced on the satellite picture: [x, y, height of the road above the ground]. The first runs above the other two; its shadow is twice as long. */
export const RAMPS = [
  { half: 5.4, line: [[372, 236, 1.6], [420, 239.6, 4], [470, 239.6, 6.6], [540, 239, 10], [600, 237.8, 12.4], [650, 235.4, 14], [700, 229, 14.7], [736, 218, 14.9], [768, 201, 14.8], [796, 176, 14.4], [818, 146, 13], [833, 110, 10.6], [841, 70, 7.8], [845, 25, 4.8], [846, -20, 2.2], [846, -55, 0.3]] },
  { half: 5, line: [[596, 168.5, 0.3], [640, 166, 3.4], [690, 162.5, 7], [721, 161.8, 9], [754.6, 169.5, 9.1], [779.5, 182, 8.8], [803.6, 201, 8.4], [826, 229.4, 8], [838, 252, 7.6], [845, 281.5, 7.2], [846.2, 327.4, 7], [845, 380, 5], [842, 440, 2], [840, 480, 0.3]] },
  { half: 4.4, line: [[592, 206, 0.3], [630, 217, 3], [662, 229, 6], [683.7, 238.7, 7.2], [703.5, 253.3, 7.3], [725, 278, 7.2], [742, 306, 6.6], [754, 336, 5.4], [762, 370, 3], [767, 405, 0.4]] } ];
/** Points every few metres along a ramp, with the direction across it. */
export function rampPoints(R, step = 6) {
  const P = polyline(R.line.flatMap(([x, y]) => [x, y])), curve = new THREE.CatmullRomCurve3(R.line.map(([x, y, h]) => V(x, y, h))), n = Math.round(P.at(-1).s / step), Q = curve.getPoints(n), out = polyline(Q.flatMap((p) => [p.x, p.y])); out.forEach((p, k) => { p.h = Math.max(0.05, Q[k].z); }); return out;
}
/** Where a ramp may have a pier: behind the barriers, and not on another ramp's road. */
export const pierSpots = (T, R, at) => { const o = {}; return rampPoints(R, 2).filter((p, k) => k % 11 === 5 && p.h > 4 && [-3, 0, 3].every((e) => [-1, 0, 1].every((f) => { T.wall(p.x + p.nx * e - p.ny * f, p.y + p.ny * e + p.nx * f, o); return o.d < -0.8; })) && at.every((q) => q === R || rampPoints(q, 4).every((u) => Math.hypot(u.x - p.x, u.y - p.y) > 9 || u.h > p.h))); };
function ramps(C, site) {
  for (const R of RAMPS) {
    const P = rampPoints(R), K = (p) => site.townAt(p.x, p.y), at = (p, o, h) => V(p.x + p.nx * o, C.groundZ(p.x, p.y) * (1 - Math.min(1, p.h / 4)) + p.h + h, -(p.y + p.ny * o)), w = R.half;
    for (let k = 0; k + 1 < P.length; k++) { const a = P[k], b = P[k + 1], q = K(a), strip = (m, [o0, h0], [o1, h1], c) => q.face(m, [at(a, o0, h0), at(b, o0, h0), at(b, o1, h1), at(a, o1, h1)], c), solid = a.h < 4.6;
      strip('concrete', [-w + 0.3, 0], [w - 0.3, 0], '#8f8e88'); for (const e of [-1, 1]) { strip('concrete', [e * w, -0.3], [e * w, 0.95], '#c9c6bc'); strip('concrete', [e * (w - 0.3), 0], [e * (w - 0.3), 0.95], '#c9c6bc'); strip('concrete', [e * (w - 0.3), 0.95], [e * w, 0.95], '#d2cfc6'); if (solid) q.face('concrete', [V(a.x + a.nx * e * w, C.groundZ(a.x, a.y) - 0.6, -(a.y + a.ny * e * w)), V(b.x + b.nx * e * w, C.groundZ(b.x, b.y) - 0.6, -(b.y + b.ny * e * w)), at(b, e * w, -0.3), at(a, e * w, -0.3)], '#bab6aa'); else { strip('concrete', [e * w, -0.3], [e * (w - 1.2), -0.45], '#aeaaa0'); strip('concrete', [e * (w - 1.2), -0.45], [e * (w - 1.4), -1.5], '#b3afa4'); } }
      if (!solid) { strip('concrete', [-w + 1.4, -1.5], [w - 1.4, -1.5], '#8d8a82'); } if (k % 2 === 0) strip('paint', [w - 1.05, 0.02], [w - 0.9, 0.02], '#d9d7cf'); strip('paint', [-w + 0.9, 0.02], [-w + 1.05, 0.02], '#c8a94a'); }
    for (const p of pierSpots(C.track, R, RAMPS)) { const q = K(p), z = C.groundZ(p.x, p.y), top = at(p, 0, -1.5).y, X = (o, h) => V(p.x + p.nx * o, h, -(p.y + p.ny * o)); q.pipe('concrete', X(0, z - 0.8), X(0, top - 1.1), 0.95, 12, '#bdb9ae'); q.pipe('concrete', X(-w + 1, top - 0.6), X(w - 1, top - 0.6), 0.72, 8, '#b8b4a9'); }
  }
}
export const spans = (S) => S.bridges.map((b, k) => ({ k, w: b.w, s: b.s, a: [b.p[0], b.p[1]], b: [b.p.at(-2), b.p.at(-1)] })).filter((b) => LATTICE[b.k]);
function footbridges(C, site) {
  const T = C.track, o = {}; for (const { k, w, s: road, a, b } of spans(C.scenery)) {
    const z = T.z[Math.round(road / T.step) % T.n] + 7, F = frame(a, b, z), l = F.l, K = site.kitAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), c = LATTICE[k], h = w / 2, wide = w > 5, n = Math.max(3, Math.round(l / 2.6)), S = (i) => (l * i) / n, H = wide ? 3.1 : 2.7, low = (s, q) => C.groundZ(...F.ground(s, q)) - z, free = (s, q) => { T.wall(...F.ground(s, q), o); return o.d < -1.2; };
    K.box('wood', F, [0, l], [-h, h], [-0.12, 0], '#8b8578'); K.box('steel', F, [0, l], [-h, h], [-0.5, -0.42], '#777d80');
    for (const e of [-h, h]) { for (const [y, t] of [[-0.75, 0.09], [0, 0.07], [1.1, 0.045], [H, 0.08]]) K.pipe('paint', F.at(0, e, y), F.at(l, e, y), t, 5, c); for (let i = 0; i <= n; i++) { K.pipe('paint', F.at(S(i), e, -0.75), F.at(S(i), e, H), 0.055, 4, c); if (i < n) K.pipe('paint', F.at(S(i), e, i % 2 ? 0 : H), F.at(S(i + 1), e, i % 2 ? H : 0), 0.04, 4, c); } }
    for (let i = 0; i <= n; i++) { K.pipe('paint', F.at(S(i), -h, H), F.at(S(i), h, H), 0.05, 4, c); K.pipe('paint', F.at(S(i), -h, -0.6), F.at(S(i), h, -0.6), 0.06, 4, c); }
    const print = (s0, s1, e, row) => { const N = 6, q = site.cloths, base = q.p.length / 3; for (let i = 0; i <= N; i++) for (const v of [0, 1]) { const p = F.at(s0 + ((s1 - s0) * i) / N, e, -0.55 + 1.55 * v); q.p.push(p.x, p.y, p.z); q.u.push((((s1 - s0) * (e > 0 ? 1 - i / N : i / N)) / 16), 1 - (row + 1 - v * 0.98 - 0.01) / 8); q.c.push(0.85, 0.85, 0.85); if (i && v) { const d = base + i * 2 + 1; q.i.push(d - 3, d - 1, d - 2, d - 2, d - 1, d); } } };
    let from = -1; for (let s = 0; s <= l; s += 0.5) { const over = !free(s, 0); if (over && from < 0) from = s; if ((!over || s + 0.5 > l) && from >= 0) { for (const e of [-h - 0.1, h + 0.1]) print(from + 1, s - 1, e, k % 3 === 0 ? 4 : k % 3 === 1 ? 0 : 2); from = -1; } } // a printed sheet over each road it crosses
    for (let s = 0.4; s < l; s += 2.4) for (const e of [-h + 0.2, h - 0.2]) if (free(s, e)) { K.pipe('steel', F.at(s, e, low(s, e) - 0.3), F.at(s, e, -0.6), 0.07, 5, '#9a9fa2'); if (s > 2 && free(s - 2.4, e)) { K.pipe('steel', F.at(s - 2.4, e, low(s, e) + 0.2), F.at(s, e, -0.8), 0.035, 4, '#9a9fa2'); K.pipe('steel', F.at(s - 2.4, e, -3.4), F.at(s, e, -3.4), 0.035, 4, '#9a9fa2'); } }
    for (const end of [0, l]) { const sg = end ? -1 : 1, foot = low(end, 0), f = Math.max(2, Math.round(-foot / 2.4)), rise = -foot / f; let room = 0; while (room < 8 && free(end + sg * (room + 1), 0)) room++; if (room < 4) continue; // flights of stairs back and forth under each end
      for (let i = 0; i < f; i++) { const s0 = end + sg * (i % 2 ? room : 0.4), s1 = end + sg * (i % 2 ? 0.4 : room), q0 = -h + 0.4 + (i % 2) * (h - 0.4), q1 = q0 + h - 0.6, y0 = foot + i * rise, y1 = y0 + rise; K.face('steel', [F.at(s0, q0, y0), F.at(s0, q1, y0), F.at(s1, q1, y1), F.at(s1, q0, y1)], '#83898c'); for (const q of [q0, q1]) K.pipe('steel', F.at(s0, q, y0 + 1), F.at(s1, q, y1 + 1), 0.035, 4); } }
    if (wide) { const folk = []; for (let s = 1; s < l - 1; s += 0.9) if (r() < 0.35) folk.push(new THREE.Matrix4().makeRotationY(facing(F) + (r() < 0.5 ? Math.PI : 0) + (r() - 0.5) * 1.6).setPosition(F.at(s, (r() - 0.5) * (w - 1.6), SIT))); site.standing.push(...folk); }
  }
}

export function build(C, flood, time) {
  const site = new Site(C, flood, PRINTS), T = C.track, S = C.scenery, drawn = new Map(); site.standing = [];
  pits(C, site); drawn.set(S.buildings.find((b) => b.k === 'pit'), 'all');
  for (const st of RACE) { const front = frontOf(st, T); bleachers(C, site.kitAt(front[0], front[1]), { front, depth: st.depth }, st.style, site.blocks, site.cloths, site.flags); }
  S.stands.forEach((st, k) => bleachers(C, site.kitAt(st.front[0], st.front[1]), st, TENNIS[k], site.blocks, site.cloths, site.flags));
  ramps(C, site); footbridges(C, site); const chunks = site.finish(time);
  if (site.standing.length) { const c = makeCrowd(site.standing, time, { stand: 1 }); site.group.add(c.group); chunks.push(c); }
  return { group: site.group, chunks, draws: (b) => drawn.get(b), update(night) { site.update(night); } };
}
