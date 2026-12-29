// Marina Bay on race night: the pit building, the race stands, the colonial town round the Padang, the bay with its domes, wheel and three towers, and the light trusses all round the lap.
// Real: outlines and most heights are the map's; what the map misses (Victoria Theatre, Anderson Bridge, the Helix, the lotus museum, the run-off at Turns 1 and 18) is measured on the satellite picture. 165 m wheel with 28 cabins, trusses 10 m up with a pylon every 32 m and a lamp every 4 m: published figures.
// Guessed: the race stands other than the pit one are named after the real ones, but only their corner is known, so their exact spot, length and rows are judged by eye. NS Square was a building site in the satellite picture and is due in 2027; how far it has got is a guess. Tower heights the map has wrong are listed in HEIGHTS.
import * as THREE from 'three';
import { pitBuilding } from './util.js';
import { frame } from './build.js';
import { Names, Screens, glowing } from './neon.js';
import { PIPE, Site, bleachers, facing, lamps, rail } from './stands.js';
import { beside, standFront } from './vegas.js';
import { rng } from './util.js';

const r = rng(1965), LEFT = 1, RIGHT = -1, V = (x, y, z) => new THREE.Vector3(x, z, -y);
const PRINTS = [['#c40d1a', '#f4f2ec', 'SINGAPORE GRAND PRIX'], ['#e7e5de', '#c40d1a', 'FORMULA 1'], ['#14203f', '#e9e9e6', 'MARINA BAY STREET CIRCUIT'], ['#17181b', '#f0eee8', 'NIGHT RACE'], ['#b3121c', '#f4d11e', 'SINGAPORE'], ['#2a1450', '#f0b8ff', 'RACE WEEK'], ['#0e4d4a', '#f0eee8', 'MARINA BAY'], ['#dedcd4', '#17181b', 'LIGHTS OUT']];

const open = (name, blocks, more) => ({ name, base: 1.6, rise: 0.38, seat: 'bench', tint: '#aab4ba', blocks, skirt: [0, 1], front: 'cloth', flags: 3, ...more });
/** The stands. Either metres along the lap (from, to, side), or a front rail of its own (front: the track is on its left) where the run-off keeps people away from the road. */
export const STANDS = [
  { mapped: [0, 0.36], depth: 30, style: open('Pit South', [[0.34, 32, 0, 0.95], [0.33, 32, 0, 0.98], [0.33, 30, 1, 0.9]], { base: 2.6, rise: 0.46, seat: 'bucket', tint: '#8d959b', front: 'panel', flags: 7, skirt: [0, 1, 3] }) },
  { mapped: [0.37, 0.61], depth: 31, style: open('Super Pit', [[0.5, 33, 0, 0.97], [0.5, 33, 0, 0.99]], { base: 3.4, rise: 0.48, seat: 'bucket', tint: '#b3202a', front: 'panel', flags: 6, skirt: [4, 0] }) },
  { mapped: [0.62, 1], depth: 30, style: open('Pit North', [[0.26, 30, 1.4, 0.88], [0.37, 32, 0, 0.96], [0.37, 32, 0, 0.92]], { base: 2.6, rise: 0.46, seat: 'bucket', tint: '#6f7c86', front: 'panel', flags: 7, skirt: [2, 1, 0] }) },
  { from: 262, to: 326, side: RIGHT, depth: 20, style: open('Pit Exit', [[1, 22, 0, 0.9]], { skirt: [1, 3], tint: '#98a6ad' }) },
  { front: [673, 396, 671, 412, 669, 428, 667, 440], depth: 16, style: open('Turn 1', [[1, 17, 0, 0.96]], { roof: 'deck', front: 'panel', skirt: [0] }) },
  { front: [652, 466, 632, 466, 612, 466, 592, 466], depth: 17, style: open('Turn 2', [[0.5, 19, 0, 0.94], [0.5, 17, 0.8, 0.88]], { tint: '#93a4b5', skirt: [5, 1] }) },
  { from: 476, to: 528, side: LEFT, depth: 10, style: open('Chicane', [[1, 9, 0, 0.93]], { base: 1.2, flags: 2, skirt: [4] }) },
  { from: 872, to: 976, side: RIGHT, depth: 17, style: open('Republic', [[0.42, 18, 0, 0.86], [0.58, 19, 0, 0.93]], { skirt: [6, 0, 2] }) },
  { from: 1236, to: 1306, side: LEFT, depth: 10, style: open('Raffles', [[1, 9, 0, 0.95]], { tint: '#b98a4a', roof: 'sheet', front: 'panel', skirt: [2] }) },
  { from: 1866, to: 1972, side: RIGHT, depth: 18, style: open('Stamford', [[0.3, 19, 0, 0.9], [0.4, 20, 0, 0.97], [0.3, 17, 1.2, 0.84]], { skirt: [1, 4, 0], flags: 5 }) },
  { from: 2414, to: 2484, side: LEFT, depth: 24, style: open('Padang A', [[0.5, 26, 0, 0.98], [0.5, 26, 0, 0.95]], { base: 2.2, rise: 0.43, seat: 'bucket', tint: '#c4c8c8', front: 'panel', flags: 5, skirt: [0, 5] }) },
  { from: 2494, to: 2560, side: LEFT, depth: 23, style: open('Padang B', [[1, 25, 0, 0.96]], { base: 2.2, rise: 0.43, tint: '#a8b3b8', roof: 'deck', flags: 4, skirt: [4, 2] }) },
  { from: 2792, to: 2848, side: RIGHT, depth: 15, style: open('Empress', [[1, 16, 0, 0.91]], { tint: '#9f8f6c', skirt: [3, 0] }) },
  { from: 3424, to: 3516, side: LEFT, depth: 13, style: open('Connaught', [[0.55, 13, 0, 0.94], [0.45, 12, 0.5, 0.89]], { skirt: [6, 1], tint: '#8fa7b8' }) },
  { from: 4448, to: 4530, side: LEFT, depth: 13, style: open('Promenade', [[0.4, 13, 0, 0.9], [0.6, 13, 0, 0.96]], { roof: 'sail', skirt: [5, 0] }) },
  { front: [710, -216, 720, -202, 730, -188, 740, -174], depth: 15, style: open('Marina Bay', [[1, 16, 0, 0.93]], { tint: '#7f6fae', skirt: [2, 0], flags: 4 }) },
  { front: [745, -152, 743, -136, 741, -120, 739, -104], depth: 14, style: open('Bayfront', [[1, 15, 0, 0.87]], { skirt: [1, 6], roof: 'sheet', front: 'panel' }) }];
/** The front rail of a stand as the map would draw it: with the track on its left. */
export function railOf(st, T, scenery) {
  if (st.front) return st.front; if (!st.mapped) return standFront(st, T);
  const f = scenery.stands[0].front, n = f.length / 2, a = [f[0], f[1]], b = [f[2 * n - 2], f[2 * n - 1]], at = (q) => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q], [q0, q1] = st.mapped; return [0, 0.25, 0.5, 0.75, 1].flatMap((q) => at(q0 + (q1 - q0) * q));
}

/** The pit building: garages, two long floors of glass behind white blades, plant rooms standing up out of a roof full of solar panels, and mint green roofs at both ends. */
function pits(C, site, screens, names) {
  const K = site.near, B = pitBuilding(C), L = C.lane, z = Math.max(...[...L.boxes].map((s) => L.z[Math.round(s)] - 0.02)), F = L.right > 0 ? frame(B.a, B.b, z) : frame(B.b, B.a, z), l = F.l, D = Math.min(24, B.depth), T1 = 5.7, T2 = 10, TOP = 14.6, n = Math.round(l / 5.3), w = l / n, folk = [], WALL = '#c9cbc9';
  K.box('white', F, [0, l], [9.4, D], [-2, TOP], WALL, 'tb'); K.box('concrete', F, [-0.4, l + 0.4], [-2.2, D + 0.4], [TOP - 0.1, TOP + 0.35], '#8c918e');
  for (const [h, e] of [[T1, -3.2], [T2, -2]]) { K.box('concrete', F, [0, l], [e, 9.4], [h - 0.05, h + 0.35], '#b4b6b4'); K.box('glass', F, [0.2, l - 0.2], [1.4, 1.5], [h + 0.35, h + 4.2]); K.box('paint', F, [0, l], [e - 0.1, e], [h - 0.4, h + 0.5], '#d9dbda'); rail(K, F, [0, l], e + 0.12, h + 0.35); }
  K.box('neon', F, [0, l], [-3.36, -3.3], [T1 + 0.3, T1 + 0.4], '#ff2a24'); K.box('paint', F, [-0.5, l + 0.5], [-3.9, -3.6], [TOP - 0.35, TOP + 0.55], '#e4e6e5'); K.box('ribbed', F, [-0.5, l + 0.5], [-3.7, 1.5], [TOP + 0.3, TOP + 0.42], '#dfe2e0'); K.box('neon', F, [0, l], [-3.95, -3.9], [TOP - 0.25, TOP - 0.17], '#ffe9cf');
  for (let k = 0; k <= n; k++) { const s = Math.min(l - 0.1, Math.max(0.1, k * w)); K.box('paint', F, [s - 0.06, s + 0.06], [-3.3, -2.7], [T1 + 0.4, TOP - 0.3], k % 4 ? '#dfe1e0' : '#aeb3b3'); if (k < n && k % 2 === 0) lamps(K, F, [[s + w / 2, -1.2, TOP - 0.1, 0.13], [s + w / 2, -1.2, T2 - 0.06, 0.13]]); }
  for (let s = 1; s < l - 1; s += 0.72) for (const [h, e, full] of [[T1 + 0.77, -2.7, 0.62], [T2 + 0.77, -1.5, 0.5]]) if (r() < full * (0.35 + 0.65 * Math.sin(s / 13) ** 2)) folk.push(new THREE.Matrix4().makeRotationY(facing(F) + (r() - 0.5) * 1.2).setPosition(F.at(s, e + 2.2 * r() ** 2, h)));
  site.blocks.push(folk);
  // the roof: rows of dark panels between plant rooms, which are also the stairs and lifts
  const cores = [0.11, 0.33, 0.55, 0.76].map((q) => q * l); let from = 3; for (const c of [...cores, l - 3]) { for (let o = 3; o + 2.6 < D - 1; o += 3) for (let s = from; s < c - 8; s += 13) K.face('dark', [F.at(Math.min(s + 12.4, c - 7), o, TOP + 0.7), F.at(s, o, TOP + 0.7), F.at(s, o + 2.5, TOP + 1.1), F.at(Math.min(s + 12.4, c - 7), o + 2.5, TOP + 1.1)], '#8fa0c0'); from = c + 7; }
  for (const c of cores) { K.box('white', F, [c - 6, c + 6], [3, D - 2], [TOP, TOP + 2.6], '#b9bdba', 'b'); for (let q = -4.5; q < 5; q += 3) K.box('steel', F, [c + q - 1, c + q + 1], [5, 8], [TOP + 2.6, TOP + 3.8], '#9aa0a0'); }
  // the back: louvres, doors and stair towers onto the paddock
  for (let s = 3; s < l - 5; s += 7.4) { K.box('dark', F, [s, s + 4.2], [D - 0.02, D + 0.06], [-0.3, 3.6]); K.box('glass', F, [s - 1, s + 5], [D, D + 0.06], [T1 + 0.8, T1 + 3.2]); K.box('glass', F, [s - 1, s + 5], [D, D + 0.06], [T2 + 0.6, T2 + 3.1]); } for (const c of cores) for (let h = 0; h < 4; h++) { K.box('concrete', F, [c - 4, c + 4], [D, D + 3], [h * 3.6 - 0.2, h * 3.6]); for (const s of [-4, 4]) K.pipe('paint', F.at(c + s, D + 2.9, -1), F.at(c + s, D + 2.9, TOP), 0.12, 5, PIPE); }
  for (const s of [0, l - 0.3]) K.box('white', F, [s, s + 0.3], [-3, D], [T1, TOP], WALL);
  // the wide green roofs past the ends: a hall to the north, the drivers' lounge to the south
  const mint = '#9ccbb9', hall = [[640, 243], [639, 300], [592, 262], [590, 243]].map(([x, y]) => [x, y, C.groundZ(x, y)]), lift = Math.max(...hall.map((p) => p[2])) + 8.6, top = hall.map(([x, y]) => V(x, y, lift)); K.face('ribbed', top, mint); hall.forEach(([x, y, g], i) => { const [u, v, e] = hall[(i + 1) % 4]; K.face('white', [V(x, y, g - 1), V(u, v, e - 1), V(u, v, lift), V(x, y, lift)], '#b4bdb8'); });
  for (const [f, k] of [[0.22, 3], [0.66, 1]]) { const s = l * f; K.box('paint', F, [s - 6.2, s + 6.2], [2, 2.4], [TOP + 0.8, TOP + 7.2], '#101215'); screens.add([F.at(s + 6, 1.95, TOP + 1), F.at(s - 6, 1.95, TOP + 1), F.at(s - 6, 1.95, TOP + 7), F.at(s + 6, 1.95, TOP + 7)], k); }
  names.add('MARINA BAY STREET CIRCUIT', frame([...F.ground(l, 0)], [...F.ground(0, 0)], z), l * 0.45, 4, TOP - 0.55, 1.7);
}

export function build(C, flood, time) {
  const site = new Site(C, flood, PRINTS), { group: g, M } = site, T = C.track, S = C.scenery, screens = new Screens(time), names = new Names([['MARINA BAY STREET CIRCUIT', '#ffffff']]), drawn = new Map();
  Object.assign(M, { neon: glowing(), pale: glowing() });
  S.buildings.forEach((b) => { if (b.k === 'pit') drawn.set(b, 'all'); }); pits(C, site, screens, names);
  for (const st of STANDS) { const front = railOf(st, T, S), K = site.kitAt(front[0], front[1]); bleachers(C, K, { front, depth: st.depth }, st.style, site.blocks, site.cloths, site.flags); }
  const chunks = site.finish(time); g.add(screens.mesh(), names.mesh());
  return { group: g, chunks, draws: (b) => drawn.get(b), update(night) { site.update(night); M.neon.emissiveIntensity = 0.15 + 2.2 * night; M.pale.emissiveIntensity = 0.34 * night; screens.mat.emissiveIntensity = 0.75 + 0.5 * night; names.mat.color.setScalar(0.75 + 0.7 * night); } };
}
