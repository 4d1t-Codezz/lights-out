// The Hungaroring: the pit building and covered main grandstand rebuilt for 2025 and 2026, and the open stands on the banks round the bowl.
// Measured on the satellite picture and the map: where everything stands, how long and deep it is, the roofs' colours, the dark panels on the main roof, the stairs in the open stands and the colour of their seats.
// Published by the architects and the circuit: pits over 340 m long on five levels counting the machine yard on the roof, terraces that stand out on every floor, a louvred pergola over the second-floor terrace, cladding in pearl white, rough sheet metal and burgundy steel, limewashed concrete; a grandstand for about 10,300, all covered, on concrete pillars 30 m apart, with glass-fronted commentary boxes and a terrace above the seats.
// Guessed: every height, which parts are burgundy, the lettering, how full it is, the banners, the tents behind the main stand, the team houses in the paddock, the steel stand at turn 12 (the map has one, the picture only its levelled ground), what the lattice masts are for.
import * as THREE from 'three';
import { canvasTexture, flooded, geometry, patch, rng, NOISE } from './util.js';
import { frame } from './build.js';
import { FONT, PIPE, Site, banner, bleachers, facing, lamps, marquee, rail, tier } from './stands.js';
import { seatLine } from './seating.js';

const r = rng(1986), V = (x, y, z) => new THREE.Vector3(x, z, -y);
const PRINTS = [['#a3202c', '#f0eee8', 'HUNGARORING'], ['#17181b', '#e9e9e6', 'FORMULA 1'], ['#2f6b45', '#f0eee8', 'MAGYAR NAGYDÍJ'], ['#e7e5de', '#17181b', 'HUNGARIAN GRAND PRIX'], ['#e0660c', '#17181b', 'MOGYORÓD'], ['#14203f', '#e9e9e6', 'BUDAPEST'], ['#dedcd4', '#a3202c', 'HAJRÁ MAGYAROK'], ['#6a1c28', '#e9e9e6', 'HUNGARORING 1986']];

/** Ground beside the start straight: s metres on from the finish line, o metres to the right of the road's middle (the pits; negative is the grandstand). */
export const strip = (s, o) => [-50.06 - 0.78408 * s + 0.62066 * o, -482.85 + 0.62066 * s + 0.78408 * o];
export const PITS = { from: -14, to: 325, front: 26.5, depth: 28 };
export const MAIN = { from: 11, to: 281, front: 12.6, depth: 33.6, props: 40 };

const stand = (name, blocks, more) => ({ name, blocks, base: 1.6, rise: 0.42, deep: 0.84, seat: '#7f8088', other: '#8f8f94', back: 'frame', step: '#b4afa4', prints: [0, 1], flags: 4, full: 0.92, ...more });
/** The open stands by their number on the map (scenery.json). blocks: how many lengths of seats lie between the stairs; the seats have the colour they show in the picture. */
export const OPEN = {
  2: stand('Silver 5 north', 4, { base: 1.4, rise: 0.34, seat: '#4d4468', other: '#5c5278', prints: [3, 0], flags: 2, full: 0.86 }),
  3: stand('Silver 5 south', 4, { base: 1.5, rise: 0.36, seat: '#54486f', other: '#6a5f84', prints: [5], flags: 3, full: 0.94 }),
  4: stand('Apex 3', 4, { base: 2.2, rise: 0.45, seat: '#8a4a42', other: '#c9c2b6', mix: 'rows', back: 'wall', prints: [0, 7], flags: 6 }),
  5: stand('Pit Exit 2', 4, { base: 1.8, rise: 0.4, seat: '#b99a9c', other: '#c6aeae', prints: [2, 5], flags: 3, full: 0.9 }),
  6: stand('Pit Exit 1', 3, { base: 2.3, rise: 0.4, seat: '#c2a7a8', other: '#8f7f88', mix: 'blocks', back: 'wall', prints: [6, 1], flags: 2, full: 0.95 }),
  7: stand('T1', 5, { base: 2.0, rise: 0.46, seat: '#6c6f84', other: '#7b7d90', prints: [0, 4, 1], flags: 8, full: 0.97 }),
  8: stand('Chicane 2 west', 1, { base: 1.7, rise: 0.4, seat: '#8c5a50', other: '#99685c', prints: [4], flags: 2, full: 0.9 }),
  9: stand('Chicane 2, planks', 4, { base: 1.5, rise: 0.38, seat: 'plank', other: '#c3a47c', prints: [1], flags: 1, full: 0.84, step: '#c0b7a5' }),
  10: stand('Chicane 2 middle', 2, { base: 1.8, rise: 0.4, seat: '#94625a', other: '#85564f', mix: 'blocks', prints: [0], flags: 2, full: 0.96 }),
  11: stand('Chicane 2 east', 4, { base: 1.9, rise: 0.41, seat: '#8e5b52', other: '#a07268', prints: [3, 6], flags: 4, full: 0.93 }),
  12: stand('Chicane 1 north', 6, { base: 1.3, rise: 0.37, seat: 'plank', other: '#c9ab80', prints: [2, 1], flags: 3, full: 0.88, step: '#bcb29f' }),
  13: stand('Chicane 3', 5, { base: 3.4, rise: 0.42, seat: '#9d5f52', other: '#d8d2c6', mix: 'ends', back: 'wall', prints: [7, 4], flags: 5, full: 0.9 }),
  14: stand('Apex 2', 4, { base: 2.3, rise: 0.47, seat: '#443c62', other: '#6b4a50', mix: 'rows', prints: [5, 0], flags: 6, full: 0.95 }),
  15: stand('Apex 1', 4, { base: 2.1, rise: 0.45, seat: '#585470', other: '#7d7b8a', mix: 'blocks', prints: [1, 2], flags: 4, full: 0.97 }),
  16: stand('Grand Prix 1', 4, { base: 2.0, rise: 0.44, seat: '#7c7f86', other: '#686b75', prints: [3, 0], flags: 5, full: 0.95 }),
  17: stand('Grid 3', 4, { base: 2.0, rise: 0.45, seat: '#878a90', other: '#75777f', back: 'wall', prints: [0, 5], flags: 3, full: 0.91 }),
  18: stand('Grid 1 and 2', 6, { base: 1.9, rise: 0.46, seat: '#8d939c', other: '#7c828d', prints: [2, 3, 1], flags: 9, full: 0.94 }),
  19: stand('Grand Prix 2', 3, { base: 4.6, rise: 0.43, seat: '#676073', other: '#7a7386', prints: [1, 6], flags: 3, full: 0.93 }),
  20: stand('Podium and Club', 5, { base: 4.9, rise: 0.44, seat: '#86798e', other: '#a196a4', mix: 'blocks', prints: [0, 3], flags: 6, full: 0.9 }),
  21: stand('Upper Grid', 4, { base: 4.4, rise: 0.42, seat: '#b0a2b4', other: '#9f93a6', back: 'wall', prints: [5, 2], flags: 3, full: 0.85 }) };
/** Steel tubes and planks for the race weekend, on the levelled ground at turn 12. */
export const STEEL = { 1: { name: 'Turn 12', base: 1.6, rise: 0.4, seat: 'plank', tint: '#b59a72', blocks: [[0.55, 18, 0, 0.94], [0.45, 16, 0, 0.88]], skirt: [0, 2, 1], front: 'cloth', flags: 6 } };
/** A stand the picture shows beside turn 6 and the map's outlines leave out. front: track on its left. */
export const EXTRA = [{ front: [357, 398, 344, 416.5, 331, 435], depth: 24, style: stand('Chicane 1 south', 5, { base: 1.6, rise: 0.4, seat: 'plank', other: '#b99b74', prints: [6, 3], flags: 5, full: 0.95, step: '#b9b0a0' }) }];

const box4 = (a, b, o0, o1) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, P = (q, o) => [q[0] + uy * o, q[1] - ux * o]; return [P(a, o0), P(b, o0), P(b, o1), P(a, o1)]; };
/** The front of an open stand cut into straight lengths, one between every two stairs. */
export function lengths(front, depth, n) { const P = seatLine(front, depth), L = P[P.length - 1].s, at = (s) => { let k = 1; while (k < P.length - 1 && P[k].s < s) k++; const a = P[k - 1], b = P[k], f = (s - a.s) / (b.s - a.s || 1); return [a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f]; }; return Array.from({ length: n }, (_, k) => [at((L * k) / n), at((L * (k + 1)) / n)]); }

/** White tents: the large one in the picture inside turn 12, and the fan zone behind the main stand (guessed). Middle, length, width, bearing of the long side in degrees. */
export const TENTS = [[463, -192, 31, 16, 49], ...[[70, 14], [104, 11], [136, 16], [172, 12], [206, 18]].map(([s, l]) => [...strip(s, -66), l, 9, 141.6])];
/** The teams' houses across the paddock road, by metres along the straight. */
export const HOUSES = Array.from({ length: 11 }, (_, k) => 22 + k * 26.4);
export const houseAt = (s) => box4(strip(s, 74), strip(s + 17, 74), 0, 9);
/** Buildings the map misses or draws in the wrong place: the office tower by the main gate and the blue-roofed sheds west of turn 1. Corner, corner along the long side, width to its right. */
export const OFFICE = [[-525, 77], [-525, 46], 28], WING = [[-523, 45], [-523, 15], 22], SHEDS = [[[-610, -180], [-545, -188], 8.5], [[-608.5, -164], [-594, -165], 14.5]];
/** Tall lattice masts, by their feet in the picture. */
export const MASTS = [[164, -690], [-93, -716], [391, 457]];
/** The ground everything in this file covers, a piece at a time, so that the test can check it against the road and itself. */
export function footprints(scenery) {
  const out = [{ name: 'Pits', P: box4(strip(PITS.from, PITS.front), strip(PITS.to, PITS.front), 0, PITS.depth) }, { name: 'Main grandstand', P: box4(strip(MAIN.to, -MAIN.front), strip(MAIN.from, -MAIN.front), 0, MAIN.props) }];
  const open = (name, front, depth, n) => { for (const [a, b] of lengths(front, depth, n)) out.push({ name, P: box4(a, b, -0.2, depth) }); };
  scenery.stands.forEach((st, k) => { if (OPEN[k]) open(OPEN[k].name, st.front, st.depth, OPEN[k].blocks); else if (STEEL[k]) open(STEEL[k].name, st.front, st.depth, 2); }); for (const e of EXTRA) open(e.style.name, e.front, e.depth, e.style.blocks);
  TENTS.forEach(([x, y, l, w, deg], k) => { const a = (deg * Math.PI) / 180, u = [Math.cos(a), Math.sin(a)]; out.push({ name: `tent ${k}`, P: box4([x - (u[0] * l) / 2, y - (u[1] * l) / 2], [x + (u[0] * l) / 2, y + (u[1] * l) / 2], -w / 2, w / 2) }); });
  HOUSES.forEach((s, k) => out.push({ name: `team house ${k}`, P: houseAt(s) })); for (const [name, [a, b, w]] of [['Office', OFFICE], ['Office wing', WING], ['Long shed', SHEDS[0]], ['Shed', SHEDS[1]]]) out.push({ name, P: box4(a, b, 0, w) }); return out;
}

/** Painted or limewashed walls in the plain colour asked for, with soft stains so that a long wall isn't one flat tone. */
const plaster = (flood) => flooded(patch(new THREE.MeshStandardMaterial({ roughness: 0.85, vertexColors: true, side: THREE.DoubleSide }), 'hungaroWall', { vertHead: 'varying vec3 vWall;', vert: { begin_vertex: '@\nvWall = position;' }, fragHead: `varying vec3 vWall; ${NOISE}`, frag: { color_fragment: '@\n{ vec2 q = vec2(vWall.x + vWall.z, vWall.y); diffuseColor.rgb *= 0.78 + 0.1 * nNoise(q * vec2(0.12, 0.2)) + 0.08 * nNoise(q * vec2(1.9, 0.3)); }' } }), flood, 0.3);
const stood = (F, s, o, h, turn = 0.9) => new THREE.Matrix4().makeRotationY(facing(F) + (r() - 0.5) * turn).setPosition(F.at(s, o, h));
/** Lettering on a wall, seen from the front of a frame. */
function letters(site, F, spots, o, [h0, h1], len, words, bg, fg) {
  const map = canvasTexture(1024, 96, (c, a, b) => { c.fillStyle = bg; c.fillRect(0, 0, a, b); c.fillStyle = fg; c.font = `800 76px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(words, a / 2, b * 0.55, a - 40); }), pos = [], uv = [], idx = [];
  for (const s of spots) { const b = pos.length / 3; for (const p of [F.at(s + len, o, h0), F.at(s, o, h0), F.at(s, o, h1), F.at(s + len, o, h1)]) pos.push(p.x, p.y, p.z); uv.push(0, 0, 1, 0, 1, 1, 0, 1); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  site.mesh(geometry(pos, idx, { uv: [uv, 2] }), flooded(new THREE.MeshStandardMaterial({ map, roughness: 0.6, side: THREE.DoubleSide }), site.flood, 0.35), false);
}

const PEARL = '#dcdcd8', WINE = '#6a1c28', SHEET = '#8b8a86', LIME = '#c9c5bb';
/** The pit building: garages, two floors of glass behind terraces that step back, and a white ring of roof round an open yard of machines. */
function pits(C, site) {
  const K = site.near, L = C.lane, z = Math.max(...[...L.boxes].map((s) => L.z[Math.round(s)] - 0.02)), F = frame(strip(PITS.from, PITS.front), strip(PITS.to, PITS.front), z), l = F.l, D = PITS.depth, G = 5.65, T1 = 5.75, T2 = 10.3, T3 = 14.9, TOP = 18.6, n = 28, w = l / n, folk = [];
  const garages = [L.boxes[0], L.boxes[L.boxes.length - 1]].map((b) => { const p = L.posAt(b, L.garages - L.fastLane); return (p.x - strip(PITS.from, PITS.front)[0]) * F.ux + (p.y - strip(PITS.from, PITS.front)[1]) * F.uy; }), gap = (garages[1] - garages[0]) / (L.boxes.length - 1), g0 = garages[0] - gap / 2 - 0.4, g1 = garages[1] + gap / 2 + 0.4; // pit.js builds the garages between these two
  K.box('plaster', F, [0, l], [9.3, D], [-7, T1], LIME, 'tb'); K.box('plaster', F, [0, l], [4.4, D - 1.2], [T1, T3], PEARL, 'tb');
  for (const [a, b] of [[0, g0], [g1, l]]) { K.box('plaster', F, [a, b], [0, 9.3], [-3, G], LIME, 'b'); for (let s = a + 1; s < b - 4.4; s += 5.2) { K.box('dark', F, [s, s + 4.2], [-0.05, 0.02], [0, 3.9], '#4a4c50'); K.box('paint', F, [s, s + 4.2], [-0.08, -0.03], [3.9, 4.3], WINE); } }
  for (const s of [0, l - 0.4]) K.box('plaster', F, [s, s + 0.4], [0, D], [-7, T1], LIME, 'tb');
  // floors: thin slabs whose edges fold in and out from bay to bay
  const fold = (k) => (k % 2 ? 0.62 : 0); for (const [h, front, back] of [[T1, -1.9, D + 1.8], [T2, 0.6, D + 1.4]]) {
    K.box('concrete', F, [0, l], [front + 0.2, back], [h - 0.05, h + 0.35], '#b9b6ae');
    for (let k = 0; k < n; k++) { const a = k * w, b = a + w, lo = h - 0.5, hi = h + 0.95, c = new THREE.Color(PEARL).multiplyScalar(0.92 + 0.1 * r()); K.face('paint', [F.at(b, front - fold(k + 1), lo), F.at(a, front - fold(k), lo), F.at(a, front - 0.35 * fold(k), hi), F.at(b, front - 0.35 * fold(k + 1), hi)], c); K.face('paint', [F.at(b, front - fold(k + 1), lo), F.at(a, front - fold(k), lo), F.at(a, front + 0.3, lo), F.at(b, front + 0.3, lo)], '#a9a9a5'); K.face('paint', [F.at(b, front - 0.35 * fold(k + 1), hi), F.at(a, front - 0.35 * fold(k), hi), F.at(a, front + 0.14, hi), F.at(b, front + 0.14, hi)], PEARL); }
    K.box('paint', F, [0, l], [back - 0.12, back], [h - 0.4, h + 0.3], PEARL); rail(K, F, [0, l], back - 0.15, h + 0.35, false); }
  K.box('glass', F, [0.4, l - 0.4], [2.6, 2.72], [T1 + 0.35, T2 - 0.05]); K.box('glass', F, [0.4, l - 0.4], [6.2, 6.32], [T2 + 0.35, T3 - 0.05]); K.box('plaster', F, [0, l], [2.7, 6.2], [T2 - 0.4, T2], '#d2d2ce'); rail(K, F, [0, l], 0.8, T2 + 1.0, false);
  for (let k = 0; k <= n * 3; k++) { const s = Math.min(l - 0.12, 0.06 + (k * w) / 3); K.box('paint', F, [s - 0.05, s + 0.05], [2.45, 2.62], [T1 + 0.35, T2], '#7d8286', 'tb'); if (k % 3 === 0) K.box('paint', F, [s - 0.09, s + 0.09], [1.5, 1.68], [T2 + 0.35, T3], '#c4c5c2', 'tb'); }
  // stairs and lifts: burgundy steel from the ground to the roof, five of them
  for (const f of [0.09, 0.29, 0.5, 0.71, 0.905]) { const s = l * f; K.box('paint', F, [s - 2.6, s + 2.6], [1.9, 7], [T1 + 0.35, TOP - 0.7], WINE, 'b'); for (let q = -2.6; q < 2.7; q += 0.65) K.box('paint', F, [s + q - 0.04, s + q + 0.04], [1.82, 1.9], [T1 + 0.35, TOP - 0.7], '#4f141e', 'tb'); K.box('paint', F, [s - 4.4, s + 4.4], [D - 1.2, D + 0.4], [-3, TOP - 0.3], WINE, 'b'); }
  // the louvres of the pergola over the second floor's terrace, open to the sky between the blades
  for (let s = 0.3; s < l; s += 0.62) { const a = 0.35; K.face('paint', [F.at(s + 0.36, 1.2, T3 - a), F.at(s, 1.2, T3), F.at(s, 6.2, T3), F.at(s + 0.36, 6.2, T3 - a)], '#d6d6d1'); } for (const o of [1.1, 3.6, 6]) K.box('paint', F, [0, l], [o - 0.08, o + 0.08], [T3 - 0.42, T3 - 0.1], PEARL);
  // the ring of roof: a deep white band folded like the slabs, front and back, and solid ends
  const band = (o0, o1, from, to) => { K.box('plaster', F, [from, to], [o0, o1], [TOP - 0.5, TOP], '#eeeeea'); }; band(4.4, 11, 0, l); band(D - 2.6, D + 0.6, 0, l); band(4.4, D, 0, 15); band(4.4, D, l - 13, l);
  for (let k = 0; k < n; k++) { const a = k * w, b = a + w, c = new THREE.Color('#e4e4e0').multiplyScalar(0.92 + 0.1 * r()); K.face('paint', [F.at(b, 5.6 - fold(k + 1), T3 + 0.5), F.at(a, 5.6 - fold(k), T3 + 0.5), F.at(a, 4.3, TOP), F.at(b, 4.3, TOP)], c); K.face('ribbed', [F.at(a, D + 0.5, T3 - 0.2), F.at(b, D + 0.5, T3 - 0.2), F.at(b, D + 0.6, TOP), F.at(a, D + 0.6, TOP)], SHEET); }
  K.box('plaster', F, [0, l], [6.4, 6.6], [T3 - 0.1, T3 + 0.6], PEARL); K.box('concrete', F, [0, l], [5.4, D], [T3 - 0.1, T3 + 0.15], '#8d8a83'); for (const [a, b] of [[14.8, 15], [l - 13, l - 12.8]]) K.box('plaster', F, [a, b], [11, D - 2.6], [T3, TOP], '#bdbcb7', 'tb'); K.box('plaster', F, [15, l - 13], [10.8, 11], [T3, TOP - 0.5], '#bdbcb7', 'tb');
  for (const s of [0, l]) { K.box('plaster', F, s ? [l, l + 0.3] : [-0.3, 0], [4.3, D + 0.6], [T1, TOP], PEARL, 'tb'); K.box('glass', F, s ? [l + 0.3, l + 0.36] : [-0.36, -0.3], [7, D - 4], [T1 + 0.8, T2 - 0.6], null, 'tb'); K.box('paint', F, s ? [l + 0.3, l + 0.42] : [-0.42, -0.3], [7, D - 4], [T2 + 0.6, T3 - 0.3], WINE, 'tb'); }
  for (const [a, b] of [[52, 57], [87, 95], [116, 125], [154, 162], [203, 209], [236, 243], [285, 291]]) K.box('plaster', F, [a, b], [12.5, 23], [T3, TOP - 0.2 + 0.9 * r()], '#d9d8d3', 'b'); // the white blocks the picture shows in the yard, and machines between them
  for (let s = 24; s < 284; s += 4 + 5 * r()) { const o = 12.4 + 9 * r(), a = 1.4 + 2.2 * r(), h = 0.9 + 1.6 * r(); K.box('paint', F, [s, s + a], [o, o + 1.6 + 1.4 * r()], [T3 + 0.1, T3 + 0.2 + h], ['#8d9296', '#b4b6b5', '#6d7276', '#a39f94'][Math.floor(r() * 4)], 'b'); if (r() < 0.5) K.pipe('steel', F.at(s, o - 0.6, T3 + 0.7), F.at(s + 6, o - 0.6, T3 + 0.7), 0.22, 6); }
  for (let s = 293; s < l - 13; s += 3.6) K.box('paint', F, [s, s + 0.3], [11, D - 2.6], [TOP - 0.45, TOP - 0.05], '#e6e6e2'); for (const o of [14.5, 18, 21.5]) K.box('paint', F, [291, l - 13], [o, o + 0.3], [TOP - 0.45, TOP - 0.05], '#e6e6e2');
  for (let k = 0; k < n; k++) lamps(K, F, [[k * w + w / 2, 0.6, T2 - 0.5, 0.12], [k * w + w / 2, 4, T3 - 0.45, 0.12]]);
  // towards the paddock: doors, team floors, balconies
  for (let s = 2.5; s < l - 5; s += 8.45) { K.box('dark', F, [s, s + 3.6], [D, D + 0.05], [0, 3.5], '#55585c'); K.box('glass', F, [s - 1.4, s + 6], [D - 1.2, D - 1.1], [T1 + 0.5, T2 - 0.5]); K.box('glass', F, [s - 1.4, s + 6], [D - 1.2, D - 1.1], [T2 + 0.5, T3 - 0.4]); K.box('plaster', F, [s + 6.5, s + 6.9], [D, D + 1.7], [-3, T2], LIME, 'b'); }
  for (const [h, o, share] of [[T1 + 0.82, -1.4, 0.6], [T2 + 0.82, 1.3, 0.72]]) for (let s = 1.2; s < l - 1; s += 0.62) if (r() < share * (0.35 + Math.abs(Math.sin(s / 23)))) folk.push(stood(F, s, o + 1.1 * r() ** 2, h)); site.blocks.push(folk.slice(0, folk.length >> 1), folk.slice(folk.length >> 1));
  letters(site, F, [40, 160, 278], -2.62, [T1 - 0.4, T1 + 0.72], 22, 'HUNGARORING', PEARL, WINE);
}

/** The main grandstand: two banks of seats, glass commentary boxes and a terrace above them, all under one flat white roof on tall concrete pillars. */
function mainStand(C, site) {
  const F = frame(strip(MAIN.to, -MAIN.front), strip(MAIN.from, -MAIN.front), C.groundZ(...strip(140, -14))), l = F.l, parts = 18, w = l / parts, LOW = { o: 1, h: 2.2, rows: 14, rise: 0.4, deep: 0.84 }, HIGH = { o: 14.4, h: 9, rows: 11, rise: 0.56, deep: 0.84 }, mid = LOW.o + LOW.rows * LOW.deep, deck = HIGH.o + HIGH.rows * HIGH.deep, T = HIGH.h + HIGH.rows * HIGH.rise, H = 23.2, D = MAIN.depth, tip = -2.6;
  for (let k = 0; k < parts; k++) {
    const K = k < parts / 2 ? site.kitAt(...F.ground(20, 0)) : site.near, s = [k * w + 0.7, (k + 1) * w - 0.7], tone = ['#8a2b33', '#4b4e54', '#a9abab'];
    for (const [b, c] of [[LOW, tone[k % 6 === 2 ? 2 : k % 3 === 1 ? 0 : 1]], [HIGH, tone[k % 5 === 3 ? 2 : k % 2 ? 1 : 0]]]) { const folk = []; tier(K, F, folk, { s, o: b.o, h: b.h, rows: b.rows, deep: b.deep, rise: b.rise, gap: w / 2 - 0.4, full: 0.95 * (0.86 + 0.14 * r()), seat: c }); site.blocks.push(folk); }
    for (const b of [LOW, HIGH]) for (let q = 0; q < b.rows; q++) K.box('concrete', F, [k * w - 0.7, k * w + 0.7], [b.o + q * b.deep, b.o + (q + 1) * b.deep], [b.h + q * b.rise - 0.4, b.h + (q + 1) * b.rise - 0.03], q % 2 ? '#b3b0a6' : '#c4c1b6', 'b');
  }
  const K = site.near; K.box('plaster', F, [0, l], [0, 1], [-2, LOW.h + 0.2], LIME); rail(K, F, [0, l], 0.15, LOW.h + 0.2, false);
  K.box('concrete', F, [0, l], [mid, HIGH.o + 0.1], [6.9, 7.55], '#b5b2a8'); K.box('plaster', F, [0, l], [HIGH.o, HIGH.o + 0.2], [7, HIGH.h + 0.9], PEARL, 'b'); for (let k = 0; k < parts; k++) K.box('dark', F, [(k + 0.5) * w - 1.4, (k + 0.5) * w + 1.4], [HIGH.o - 0.06, HIGH.o], [7.55, 9.1]); // the walkway half way up, and the doors onto it
  // boxes for the commentators with leaning glass, then the terrace
  K.box('concrete', F, [0, l], [deck, D], [T - 0.45, T], '#b5b2a8'); K.box('plaster', F, [0, l], [deck + 0.4, deck + 0.7], [T, T + 0.9], PEARL); K.face('glass', [F.at(l * 0.74, deck - 0.3, T + 3.7), F.at(l * 0.26, deck - 0.3, T + 3.7), F.at(l * 0.26, deck + 0.7, T + 0.9), F.at(l * 0.74, deck + 0.7, T + 0.9)]); for (let s = l * 0.26; s <= l * 0.741; s += 4.05) K.pipe('paint', F.at(s, deck + 0.62, T + 0.9), F.at(s, deck - 0.38, T + 3.7), 0.07, 4, '#5c6064'); K.box('plaster', F, [l * 0.26, l * 0.74], [deck - 0.4, D - 1], [T + 3.7, T + 4.2], PEARL); K.box('plaster', F, [l * 0.26, l * 0.74], [D - 3.4, D - 3.2], [T, T + 3.7], '#c7c5be', 'tb');
  for (const [a, b] of [[0.4, l * 0.26 - 0.4], [l * 0.74 + 0.4, l - 0.4]]) { K.box('glass', F, [a, b], [D - 3.4, D - 3.28], [T, T + 3.4]); rail(K, F, [a, b], deck + 0.55, T + 0.6, false); const folk = []; for (let s = a + 1; s < b - 1; s += 0.6) for (const o of [1.2, 2.6]) if (r() < 0.5) folk.push(stood(F, s, deck + o + 0.8 * r(), T + 0.47)); site.blocks.push(folk); }
  // the back wall and the ends
  K.box('plaster', F, [0, l], [D - 1, D - 0.6], [-2, T], LIME, 'tb'); K.box('ribbed', F, [0, l], [D - 0.6, D - 0.45], [T - 0.6, T + 4], SHEET, 'tb'); for (let s = 4; s < l - 6; s += 15) { K.box('dark', F, [s, s + 6], [D - 0.6, D - 0.52], [0, 4.2], '#5b5d5f'); K.box('glass', F, [s + 7.5, s + 13], [D - 0.6, D - 0.5], [5.6, 8.4]); K.box('glass', F, [s, s + 5], [D - 0.6, D - 0.5], [9.8, 11.8]); }
  for (const s of [0.05, l - 0.05]) { K.face('plaster', [F.at(s, 0, -2), F.at(s, D - 0.8, -2), F.at(s, D - 0.8, T), F.at(s, deck, T), F.at(s, HIGH.o, HIGH.h + 0.9), F.at(s, HIGH.o, 7.5), F.at(s, mid, 7.8), F.at(s, 0, LOW.h + 0.3)], '#bdb9ae'); for (const [a, b] of [[[1, 3.4], [mid, 8.9]], [[HIGH.o, 10.2], [deck, T + 1.1]]]) K.pipe('steel', F.at(s, ...a), F.at(s, ...b), 0.05); K.box('paint', F, s < 1 ? [-0.1, 0.04] : [l - 0.04, l + 0.1], [17, 20.4], [0, 9], WINE, 'tb'); }
  // the roof: a flat box, white above and pale with small holes below, with two rows of dark panels
  const under = H - 1.5; K.box('plaster', F, [0, l], [tip, D], [H - 0.15, H], '#f1f1ee'); K.box('membrane', F, [0, l], [tip + 0.6, D - 0.2], [under - 0.05, under], '#c5c5c0'); K.box('plaster', F, [-0.15, 0.1], [tip + 0.4, D], [under, H], PEARL, 'tb'); K.box('plaster', F, [l - 0.1, l + 0.15], [tip + 0.4, D], [under, H], PEARL, 'tb'); K.box('plaster', F, [0, l], [D - 0.2, D], [under, H], PEARL, 'tb'); K.face('plaster', [F.at(l, tip + 0.7, under), F.at(0, tip + 0.7, under), F.at(0, tip, H), F.at(l, tip, H)], '#e9e9e5');
  for (const [a, b, share] of [[10.2, 18.6, 1], [24.8, 28.6, 0.94]]) for (let s = 5; s < l - 9; s += 9.6) { if (Math.abs(s - 62) < 5 || Math.abs(s - 206) < 4) continue; K.box('dark', F, [s, s + 8.6 * share], [a, b], [H, H + 0.22], '#5a5c60', 'b'); for (let q = a + 0.7; q < b - 0.2; q += 1.4) K.box('paint', F, [s + 0.15, s + 8.6 * share - 0.15], [q, q + 0.12], [H + 0.22, H + 0.27], '#55585d', 'b'); }
  for (const [a, b, c, d] of [[4.4, 4.7, 9.6, 29.2], [l - 4.7, l - 4.4, 9.6, 29.2], [61.8, 62.2, 9.6, 29.2], [205.8, 206.2, 9.6, 29.2], [4.4, l - 4.4, 9.4, 9.7], [4.4, l - 4.4, 20.2, 20.5], [4.4, l - 4.4, 29.1, 29.4]]) K.box('paint', F, [a, b], [c, d], [H, H + 0.35], '#3c3e42', 'b');
  for (let k = 0; k <= 9; k++) { const s = Math.min(l - 1.1, Math.max(1.1, (k * l) / 9)); K.box('plaster', F, [s - 0.6, s + 0.6], [deck + 1.1, deck + 3.4], [T - 3, under], '#d8d5cc', 'tb'); K.box('plaster', F, [s - 0.7, s + 0.7], [D - 1.9, D - 0.3], [-2, under], '#cfccc3', 'tb'); K.box('paint', F, [s - 0.25, s + 0.25], [tip + 1.4, D - 0.4], [under - 1.1, under], '#d5d5d1', 't'); K.pipe('paint', F.at(s, deck + 1.2, under - 5), F.at(s, 12.5, under - 0.9), 0.3, 8, '#d5d5d1'); } // one pillar every 30 m
  for (let k = 0; k < 30; k++) { const s = (k + 0.5) * (l / 30), f = F.ground(s, MAIN.props), g = C.groundZ(...f) - F.z; for (const d of [-3.6, 3.6]) K.pipe('paint', F.at(s + d, D - 0.3, H - 1.2), F.at(s, MAIN.props - 0.4, g - 0.3), 0.17, 6, '#dcdcd8'); K.box('concrete', F, [s - 0.7, s + 0.7], [MAIN.props - 1.2, MAIN.props], [g - 1, g + 0.5], '#b5b2a8', 'b'); } // white struts behind, in pairs
  for (let s = 1, k = 0; s < l - 8; k += 3) { const e = Math.min(l - 0.6, s + 9 + 8 * r()); if (r() < 0.8) banner(site.cloths, (u, q, h) => F.at(u, -0.08 - q * 0.3, h), s, e, 0.95, LOW.h + 0.1, k % 8, true); s = e + 0.4 + 2 * r(); }
  for (let k = 0; k < parts; k++) lamps(K, F, [[(k + 0.5) * w, 6, under - 0.08, 0.3], [(k + 0.5) * w, 20, under - 0.08, 0.3]]);
  letters(site, F, [l * 0.14, l * 0.78], tip - 0.02, [H - 1.25, H - 0.1], 24, 'HUNGARORING', '#e9e9e5', WINE); for (let q = 0; q < 12; q++) site.flags.push({ at: F.at(6 + q * (l - 12) / 11, -0.02, LOW.h + 1.15), yaw: F.yaw, w: 1.9, h: 1.25, hang: true, kind: q % 3 ? 0 : 6 + (q % 5) });
}

/** An open stand on its bank: lengths of concrete steps with a stair between each two, seats or planks as in the picture, a frame or a wall behind. */
function openStand(C, site, front, depth, o) {
  const cut = lengths(front, depth, o.blocks), z = Math.max(...cut.flat().map((p) => C.groundZ(...p))), rows = Math.floor((depth - 1.6) / o.deep), D = 0.8 + rows * o.deep, top = o.base + rows * o.rise;
  cut.forEach(([a, b], k) => {
    const F = frame(a, b, z), l = F.l, K = site.kitAt(...a), folk = [], plank = o.seat === 'plank', edge = 0.75, low = (s, q) => C.groundZ(...F.ground(s, q)) - z - 0.6, busy = o.full * (0.8 + 0.22 * r()), seat = (q) => new THREE.Color(o.mix === 'rows' ? (q > rows * 0.62 ? o.other : o.seat) : o.mix === 'blocks' ? (k % 2 ? o.other : o.seat) : o.mix === 'ends' ? (k === 0 || k === cut.length - 1 ? o.seat : o.other) : (q >> 2) % 3 === k % 3 ? o.other : o.seat).multiplyScalar(0.86 + 0.2 * r());
    if (plank) for (let q = 0; q < rows; q++) { const y = o.base + (q + 1) * o.rise, u = 0.8 + q * o.deep, c = new THREE.Color(o.other).multiplyScalar(0.78 + 0.34 * r()); K.box('concrete', F, [edge, l - edge], [u, u + o.deep], [q ? y - o.rise * 1.6 : o.base - 0.4, y], o.step, 'b'); K.box('wood', F, [edge, l - edge], [u + 0.42, u + 0.74], [y + 0.36, y + 0.43], c, 'b'); for (let s = edge + 0.5; s < l - edge; s += 2.4) K.box('steel', F, [s, s + 0.06], [u + 0.5, u + 0.66], [y, y + 0.36], null, 'tb'); for (let s = edge + 0.3; s < l - edge - 0.2; s += 0.54) if (r() < busy * (Math.sin(s * 0.4 + q * 0.3 + k * 2) > 0.93 ? 0.3 : 1)) folk.push(new THREE.Matrix4().makeRotationY(facing(F) + (r() - 0.5) * 0.6).setPosition(F.at(s, u + 0.58, y + 0.43))); }
    else for (let q = 0; q < rows; q += 4) tier(K, F, folk, { s: [edge - 0.5, l - edge + 0.3], o: 0.8 + q * o.deep, h: o.base + q * o.rise, rows: Math.min(4, rows - q), deep: o.deep, rise: o.rise, gap: l, full: busy, seat: seat(q) });
    site.blocks.push(folk); for (let q = 0; q < rows; q++) for (const [e, f] of [[0, edge], [l - edge, l]]) K.box('concrete', F, [e, f], [0.8 + q * o.deep, 0.8 + (q + 1) * o.deep], [o.base + q * o.rise - 0.45, o.base + (q + 1) * o.rise - 0.05], q % 2 ? '#a9a294' : '#bdb5a4', 'b'); // half a stair at either end
    K.box('concrete', F, [0, l], [-0.1, 0.8], [low(l / 2, 0) - 0.6, o.base + 0.1], o.step); rail(K, F, [0, l], 0.02, o.base + 0.1, false); K.pipe('steel', F.at(0, D + 0.1, top + 1.1), F.at(l, D + 0.1, top + 1.1), 0.04, 5); K.pipe('steel', F.at(0, D + 0.1, top + 0.6), F.at(l, D + 0.1, top + 0.6), 0.03, 5);
    if (o.back === 'wall') { K.box('concrete', F, [0, l], [D, D + 0.25], [Math.min(low(0, D), low(l, D)), top + 0.2], '#a8a294', 'b'); for (let s = 1.6; s < l - 3; s += 4.6) K.box('dark', F, [s, s + 1.3], [D + 0.25, D + 0.28], [0.2, 2.2], '#4d4a45'); }
    else { const m = Math.max(2, Math.round(l / 3)); for (let q = 0; q <= m; q++) { const s = (q * l) / m; for (const u of [D * 0.45, D * 0.72, D]) K.pipe('steel', F.at(s, u, low(s, u)), F.at(s, u, o.base + ((u - 0.8) / o.deep) * o.rise - 0.2), 0.06, 5); K.pipe('steel', F.at(s, D * 0.45, low(s, D * 0.45)), F.at(s, D, top - 0.4), 0.045, 4); K.pipe('steel', F.at(s, D + 0.1, top - 0.3), F.at(s, D + 0.1, top + 1.1), 0.035, 4); if (q && q % 2) K.pipe('steel', F.at(s - l / m, D, low(s, D)), F.at(s, D, top - 0.4), 0.04, 4); } for (const h of [0.35, 0.7]) K.pipe('steel', F.at(0, D, top * h), F.at(l, D, top * h), 0.04, 4); }
    for (const s of k === 0 && cut.length === 1 ? [0, l] : k === 0 ? [0] : k === cut.length - 1 ? [l] : []) { K.face('concrete', [F.at(s, 0, low(s, 0) - 0.4), F.at(s, D, low(s, D) - 0.4), F.at(s, D, top - 0.1), F.at(s, 0.8, o.base + 0.1), F.at(s, 0, o.base)], '#aea797'); K.pipe('steel', F.at(s, 0.8, o.base + 1.1), F.at(s, D, top + 1.1), 0.04, 5); }
    if (o.base > 3) K.box('concrete', F, [0, l], [-0.18, -0.1], [low(l / 2, 0) - 0.4, 0.9], '#8f8a7e'); if (r() < 0.8) { const e = l - 0.8 - 4 * r(); banner(site.cloths, (u, q, h) => F.at(u, -0.16 - q * 0.25, h), 0.8, e, o.base - 1.2, o.base + 0.05, o.prints[k % o.prints.length], true); }
    for (let q = 0; q < 2; q++) if (r() < 0.6) site.flags.push({ at: F.at(2 + r() * (l - 5), -0.12, o.base + 1.12), yaw: F.yaw, w: 1.5 + 0.5 * r(), h: 1 + 0.3 * r(), hang: true }); if (k < o.flags) { const s = 0.4 + (l - 0.8) * r(), h = top + 4.8 + r(); K.pipe('steel', F.at(s, D + 0.3, -0.5), F.at(s, D + 0.3, h), 0.05, 5); site.flags.push({ at: F.at(s, D + 0.3, h - 0.1), yaw: 0.7, w: 2.3, h: 1.45, kind: k % 2 ? undefined : 0 }); }
  });
}

/** The teams' houses across the paddock: two floors of glass in a plain frame, each with its own colours but nobody's name. */
function paddock(C, site) {
  HOUSES.forEach((s, k) => { const P = houseAt(s), F = frame(P[0], P[1], Math.max(...P.map((p) => C.groundZ(...p)))), K = site.kitAt(...P[0]), l = F.l, c = ['#d9d9d5', '#2b2d31', '#c9cbcb', '#1b2440', '#e2e0da'][k % 5], t = ['#d8701f', '#3f9a92', '#22305c', '#a11d26', '#26509a', '#3a55a5', '#1f6a56', '#9c2230', '#b0332c', '#c06a96', '#8f9296'][k], h = 6.6 + (k % 3) * 0.5; // three.js colours only: the houses carry no team's name
    K.box('dark', F, [0, l], [0, 9], [-1.5, 0.15]); K.box('glass', F, [0.3, l - 0.3], [1.2, 8.8], [0.15, h - 0.3], null, 'tb'); for (const y of [3.2, h - 0.5]) K.box('paint', F, [0, l], [y < 4 ? 0 : 0.4, 9], [y, y + 0.5], c, ''); for (const u of [0, l * 0.36, l - 0.5]) K.box('paint', F, [u, u + 0.5], [0.4, 9], [0, h], c, 'b'); K.box('paint', F, [l * 0.36, l - 0.5], [0.32, 0.42], [h - 1.4, h - 0.5], t); rail(K, F, [0.4, l - 0.4], 0.15, 3.7); });
}

/** The office tower by the main gate, white with dark glass, its lower wing, and the blue-roofed sheds behind the T1 stand. */
function gate(C, site) {
  const put = ([a, b, w], h, wall, roof, m = 'plaster') => { const z = Math.max(...box4(a, b, 0, w).map((p) => C.groundZ(...p))), F = frame(a, b, z), K = site.kitAt(...a); K.box(m, F, [0, F.l], [0, w], [-4, h], wall, 'tb'); K.box(m, F, [-0.3, F.l + 0.3], [-0.3, w + 0.3], [h, h + 0.4], roof); return { F, K, w }; };
  const { F, K, w } = put(OFFICE, 19, '#4a4d52', '#f0f0ec'); for (let h = 0.6; h < 18; h += 3.7) { for (const o of [[-0.08, 0], [w, w + 0.08]]) K.box('glass', F, [0.5, F.l - 0.5], o, [h, h + 2.5]); for (const s of [[-0.08, 0], [F.l, F.l + 0.08]]) K.box('glass', F, s, [0.5, w - 0.5], [h, h + 2.5], null, 'tb'); K.box('plaster', F, [-0.5, F.l + 0.5], [-0.5, w + 0.5], [h + 2.6, h + 3.1], '#e6e6e1'); } for (const [s, o] of [[8, 7], [8, 17], [21, 7], [21, 17]]) K.box('dark', F, [s, s + 5], [o, o + 5], [19.4, 19.5], '#77797c');
  const q = put(WING, 11, '#55585d', '#e9e9e4'); for (let h = 0.6; h < 10; h += 3.6) for (const o of [[-0.08, 0], [q.w, q.w + 0.08]]) q.K.box('glass', q.F, [0.5, q.F.l - 0.5], o, [h, h + 2.6]); for (let s = q.F.l; s < q.F.l + 6; s += 0.7) q.K.box('paint', q.F, [s, s + 0.12], [0, q.w], [10.4, 10.8], '#d9d9d5');
  for (const s of SHEDS) { const e = put(s, 4.6, '#c9cacb', '#3a5396', 'ribbed'); for (let u = 1.5; u < e.F.l - 4; u += 5) e.K.box('dark', e.F, [u, u + 3.4], [-0.06, 0], [0, 3.4], '#65686d'); }
}

/** Lattice masts: four legs that lean together, rings and crossed braces, a few dishes. */
function masts(C, site) {
  for (const [k, [x, y]] of MASTS.entries()) { const z = C.groundZ(x, y), H = 34, half = (h) => 2.6 - 2.1 * (h / H), at = (c, h) => V(x + half(h) * (c === 0 || c === 3 ? -1 : 1), y + half(h) * (c < 2 ? -1 : 1), z + h), K = site.lattice; for (let h = 0; h < H; h += 3.4) for (let c = 0; c < 4; c++) { const d = (c + 1) % 4; K.pipe('steel', at(c, h - (h ? 0 : 1)), at(c, h + 3.4), 0.1, 4); K.pipe('steel', at(c, h), at(d, h + 3.4), 0.045, 3); K.pipe('steel', at(c, h + 3.4), at(d, h + 3.4), 0.045, 3); } for (let q = 0; q < 4; q++) K.pipe('paint', V(x + 0.7, y, z + H - 3 - q * 3), V(x + 1.4, y + 0.4 * (q - k), z + H - 3 - q * 3), 0.7, 10, '#c9ccce', 0.7); K.pipe('steel', V(x, y, z + H), V(x, y, z + H + 5), 0.06, 5); }
}

/** Roofs near the circuit in the colours they have in the picture, by the building's number on the map: b blue, r red, w white, d dark, s sand, g grey. */
const ROOFS = { 1: 'g', 2: 'g', 3: 'g', 4: 's', 5: 's', 7: 'g', 8: 'd', 9: 'w', 10: 'w', 13: 'w', 14: 'g', 15: 's', 16: 's', 18: 'g', 19: 'g', 20: 's', 21: 'w', 22: 'r', 23: 'g', 24: 'r', 25: 'd', 26: 'b', 27: 'b', 28: 'r', 29: 'r', 30: 'r', 31: 'g', 32: 'g', 33: 'g', 34: 'r', 35: 'w', 37: 'g', 38: 'w', 39: 'd', 40: 'w', 41: 's', 42: 's', 43: 'w', 44: 's', 45: 'w', 46: 'w', 49: 'g', 50: 'r', 51: 'g', 53: 'g' };
const HUES = { b: '#34508f', r: '#a8443f', w: '#e4e3de', d: '#4a4648', s: '#b3a28c', g: '#8d8a84' };
function sheds(C, site, drawn) {
  for (const [id, hue] of Object.entries(ROOFS)) {
    const b = C.scenery.buildings[id], P = []; if (!b) continue; for (let i = 0; i < b.p.length; i += 2) P.push([b.p[i], b.p[i + 1]]); let best = null; P.forEach((p, i) => { const q = P[(i + 1) % P.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 1) return; const u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], a = P.map(([x, y]) => x * u[0] + y * u[1]), c = P.map(([x, y]) => y * u[0] - x * u[1]), e = { u, a0: Math.min(...a), a1: Math.max(...a), c0: Math.min(...c), c1: Math.max(...c) }; e.s = (e.a1 - e.a0) * (e.c1 - e.c0); if (!best || e.s < best.s) best = e; }); if (!best) continue;
    let { u, a0, a1, c0, c1 } = best; if (c1 - c0 > a1 - a0) { u = [-u[1], u[0]]; [a0, a1, c0, c1] = [c0, c1, -a1, -a0]; } const at = (a, c) => [u[0] * a - u[1] * c, u[1] * a + u[0] * c], zs = P.map((p) => C.groundZ(...p)), low = Math.min(...zs), z = Math.min(Math.max(...zs), low + 5), F = frame(at(a0, c1), at(a1, c1), z), l = F.l, w = c1 - c0, K = site.townAt(...P[0]), big = l * w > 350, h = big ? 6.5 : b.h > 6 ? 5.4 : 3.1, rise = Math.min(2.2, w * 0.1), colour = new THREE.Color(HUES[hue]).multiplyScalar(0.88 + 0.2 * r()), wall = big ? ['#c9c8c1', '#b9bdbd', '#d3cfc3'][id % 3] : ['#d9d3c4', '#cfcac0', '#c9c1ae', '#dcd9d0'][id % 4]; drawn.add(b);
    K.box('plaster', F, [0, l], [0, w], [low - z - 1, h], wall, 'tb'); if (id === '1' || id === '3') { K.box('plaster', F, [-0.4, l + 0.4], [-0.4, w + 0.4], [h, h + 0.5], colour); for (const y of id === '1' ? [0.7, 3.4] : [1, 3.6]) for (const o of [[-0.07, 0], [w, w + 0.07]]) for (let s = 0.8; s < l - 2; s += 3.6) K.box('glass', F, [s, s + 2.8], o, [y, y + 1.7]); continue; }
    K.face('ribbed', [F.at(l + 0.4, -0.4, h - 0.05), F.at(-0.4, -0.4, h - 0.05), F.at(-0.4, w / 2, h + rise), F.at(l + 0.4, w / 2, h + rise)], colour); K.face('ribbed', [F.at(-0.4, w + 0.4, h - 0.05), F.at(l + 0.4, w + 0.4, h - 0.05), F.at(l + 0.4, w / 2, h + rise), F.at(-0.4, w / 2, h + rise)], colour); for (const s of [0, l]) K.face('plaster', [F.at(s, 0, h), F.at(s, w, h), F.at(s, w / 2, h + rise)], wall);
    if ('28 29 30 21'.includes(id)) K.face('dark', [F.at(l * 0.85, w * 0.1, h + rise * 0.2 + 0.12), F.at(l * 0.15, w * 0.1, h + rise * 0.2 + 0.12), F.at(l * 0.15, w * 0.45, h + rise * 0.9 + 0.12), F.at(l * 0.85, w * 0.45, h + rise * 0.9 + 0.12)], '#3a3d46'); // panels for sunlight
    for (let s = 2; s < l - (big ? 5 : 1.8); s += big ? 9 : 3.4) for (const o of [[-0.06, 0], [w, w + 0.06]]) if (big && r() < 0.6) K.box('dark', F, [s, s + 3.8], o, [0, 4], '#6b6e70'); else K.box('glass', F, [s, s + 1.4], o, [1, 2.2]);
  }
}

/** The water park over the road from turn 5: white and coloured slides that wind down from their towers. Traced on the picture, their heights by eye. */
const SLIDES = [['#eceeed', 1.9, 13, [[95, 877], [104, 879], [109, 872], [112, 852], [121, 838], [128, 820], [137, 806], [143, 787], [151, 772], [163, 760]]], ['#eceeed', 1.9, 12, [[95, 877], [90, 870], [100, 855], [108, 836], [118, 818], [126, 800], [136, 780], [146, 764], [160, 757]]], ['#2f62ad', 0.9, 11, [[136, 853], [131, 842], [138, 834], [133, 824], [141, 818], [146, 808]]], ['#c9862a', 0.9, 12, [[160, 868], [170, 875], [180, 868], [190, 873], [196, 862], [187, 852], [193, 842]]], ['#b5562c', 0.9, 11, [[162, 862], [172, 858], [183, 862], [186, 850], [180, 840], [188, 836]]], ['#1f7a78', 0.9, 10, [[152, 820], [160, 812], [170, 815], [172, 804], [160, 798], [153, 790]]], ['#d8bb2a', 1.7, 15, [[214, 872], [203, 803]]], ['#2f62ad', 1.5, 15, [[219, 870], [208, 803]]]];
function waterPark(C, site) {
  for (const [colour, R, H, pts] of SLIDES) { const curve = new THREE.CatmullRomCurve3(pts.map(([x, y], k) => V(x, y, C.groundZ(x, y) + 0.8 + (H - 0.8) * (1 - k / (pts.length - 1)) ** 1.15))), P = curve.getPoints(pts.length * 5), K = site.townAt(120, 820), n = 7; for (let k = 0; k + 1 < P.length; k++) { const side = (i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; return V(b.z - a.z, b.x - a.x, 0).normalize(); }, a = side(k), b = side(k + 1); const ring = (p, s, q) => { const t = Math.PI * (q / n); return p.clone().addScaledVector(s, Math.cos(t) * R).add(new THREE.Vector3(0, -Math.sin(t) * R * 0.7, 0)); }; for (let q = 0; q < n; q++) K.face('paint', [ring(P[k], a, q), ring(P[k], a, q + 1), ring(P[k + 1], b, q + 1), ring(P[k + 1], b, q)], colour); if (k % 6 === 2) K.pipe('steel', P[k].clone().setY(P[k].y - R * 0.7), V(P[k].x, -P[k].z, C.groundZ(P[k].x, -P[k].z) - 0.5), 0.14, 5); }
    const [x, y] = pts[0], z = C.groundZ(x, y); for (const [a, b] of [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]]) K.pipe('steel', V(x + a, y + b, z - 1), V(x + a, y + b, z + H + 3), 0.12, 5); K.box('concrete', frame([x - 2.2, y + 2.2], [x + 2.2, y + 2.2], z), [0, 4.4], [0, 4.4], [H - 0.6, H - 0.2], '#b5b2a8'); K.box('paint', frame([x - 2.5, y + 2.5], [x + 2.5, y + 2.5], z), [0, 5], [0, 5], [H + 2.9, H + 3.2], colour); }
}

export function build(C, flood, time) {
  const site = new Site(C, flood, PRINTS), S = C.scenery, drawn = new Set([S.buildings[0], S.buildings[11], S.buildings[47]]); site.M.plaster = plaster(flood); site.canvas.color.multiplyScalar(0.82); // 11 and 47: the map's old outlines where the office stands now
  pits(C, site); mainStand(C, site); S.stands.forEach((st, k) => { if (OPEN[k]) openStand(C, site, st.front, st.depth, OPEN[k]); else if (STEEL[k]) bleachers(C, site.kitAt(st.front[0], st.front[1]), st, STEEL[k], site.blocks, site.cloths, site.flags); }); for (const e of EXTRA) openStand(C, site, e.front, e.depth, e.style);
  paddock(C, site); gate(C, site); masts(C, site); sheds(C, site, drawn); waterPark(C, site);
  TENTS.forEach(([x, y, l, w, deg], k) => { const a = (deg * Math.PI) / 180, u = [Math.cos(a), Math.sin(a)], c = [x - (u[0] * l) / 2 - (u[1] * w) / 2, y - (u[1] * l) / 2 + (u[0] * w) / 2]; marquee(site.town, frame(c, [c[0] + u[0] * l, c[1] + u[1] * l], C.groundZ(x, y)), l, w, -1.5, site.tents, k * 5 + 1); });
  return { group: site.group, chunks: site.finish(time), draws: (b) => (drawn.has(b) ? 'all' : null), update: (night) => site.update(night) };
}
