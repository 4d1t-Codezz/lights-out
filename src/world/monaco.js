// Monaco on race weekend: the pit building between the start straight and the harbour, and the grandstands that are only put up for these few weeks.
// Real: the place and length of the pit building, with its garages on the harbour side. Judged by eye from pictures: its storeys, its colours, the banners.
import * as THREE from 'three';
import { pitBuilding, rng } from './util.js';
import { frame } from './build.js';
import { PIPE, Site, banner, bleachers, facing, rail } from './stands.js';
import { standFront } from './vegas.js';

const r = rng(1929), PALE = '#e4e3de';
const PRINTS = [['#b3141f', '#f4f2ec', 'GRAND PRIX DE MONACO'], ['#f1eee6', '#b3141f', 'MONACO'], ['#1b2740', '#ecebe6', 'PRINCIPAUTÉ DE MONACO'], ['#e9e6dc', '#1d2430', 'GRAND PRIX DE MONACO'], ['#b3141f', '#f4f2ec', 'FORMULA 1'], ['#24476b', '#f0eee6', 'PORT HERCULE'], ['#efece4', '#24476b', 'MONTE-CARLO'], ['#17181b', '#e9e9e6', 'FORMULA 1']];

// The stands. No map shows them, because they are taken down after the race. Those round the port, the pool, Sainte-Dévote, the casino and Rascasse stand where stands are put up in reality; exact ends, rows and colours are judged. The one on the straight, the one at the new chicane and the one below Beau Rivage are added because there is room.
const LEFT = 1, RIGHT = -1, open = (name, tint, blocks, more) => ({ name, base: 1.5, rise: 0.4, seat: 'bucket', tint, blocks, skirt: [0, 1], front: 'cloth', flags: 3, ...more });
export const STANDS = [
  { from: 74, to: 104, side: LEFT, depth: 6, style: open('Boulevard Albert 1er', '#7d868c', [[1, 6, 0, 0.8]], { base: 2.2, seat: 'bench', skirt: [2, 0], flags: 2 }) },
  { from: 180, to: 201, side: LEFT, depth: 10, style: open('Sainte-Dévote A1', '#a92a30', [[0.62, 10, 0, 0.97], [0.38, 7, 1.6, 0.9]], { skirt: [0, 3], flags: 4 }) },
  { from: 216, to: 236, side: LEFT, depth: 9.5, style: open('Sainte-Dévote A4', '#d8d5cc', [[1, 10, 0, 0.95]], { base: 2.6, rise: 0.46, skirt: [1, 6], front: 'open', roof: 'sail', flags: 0 }) },
  { from: 2252, to: 2292, side: RIGHT, depth: 9, style: open('Beau Rivage', '#8f8674', [[0.45, 7, 0, 0.85], [0.55, 9, 0, 0.75]], { seat: 'plank', base: 0.7, rise: 0.34, skirt: [6], front: 'open', flags: 2 }) },
  { from: 2040, to: 2074, side: LEFT, depth: 7.4, style: open('Nouvelle Chicane', '#2f6a86', [[0.3, 6, 0, 0.9], [0.7, 8, 0, 0.93]], { rise: 0.36, skirt: [5, 1, 0], flags: 3 }) },
  { from: 2398, to: 2413, side: RIGHT, depth: 14, style: open('Tabac K1', '#b8332f', [[1, 14, 0, 0.98]], { base: 2.0, rise: 0.47, skirt: [0, 4], flags: 5 }) },
  { from: 2417, to: 2453, side: RIGHT, depth: 15, style: open('Port K3', '#c8c6bf', [[0.5, 15, 0, 0.96], [0.5, 12, 1.2, 0.93]], { base: 1.2, rise: 0.44, skirt: [3, 1, 6], front: 'panel', flags: 4 }) },
  { from: 2458, to: 2488, side: RIGHT, depth: 16, style: open('Port K5', '#2c4a78', [[1, 12, 0, 0.94]], { base: 2.4, rise: 0.42, skirt: [2], roof: 'deck', flags: 0 }) },
  { from: 2493, to: 2524, side: RIGHT, depth: 14, style: open('Port K6', '#b03a34', [[0.35, 9, 0, 0.9], [0.3, 13, 0, 0.97], [0.35, 10, 0, 0.88]], { rise: 0.41, seat: 'bench', skirt: [0, 2, 1], flags: 3 }) },
  { from: 2566, to: 2590, side: LEFT, depth: 8, style: open('Piscine L', '#e0ddd2', [[1, 8, 0, 0.93]], { base: 1.0, rise: 0.37, skirt: [6, 5], front: 'panel', flags: 3 }) },
  { from: 2604, to: 2640, side: LEFT, depth: 9, style: open('Piscine N', '#5c7f94', [[0.4, 9, 0, 0.96], [0.6, 7, 0, 0.9]], { base: 1.9, seat: 'bench', skirt: [5, 0], flags: 4 }) },
  { from: 2690, to: 2716, side: RIGHT, depth: 13, style: open('Piscine P', '#c33a32', [[1, 12, 0, 0.95]], { base: 1.8, rise: 0.48, skirt: [1, 0], roof: 'sheet', flags: 0 }) },
  { from: 2728, to: 2764, side: LEFT, depth: 14, style: open('Quai T1', '#c9ccce', [[0.5, 14, 0, 0.97], [0.5, 14, 0, 0.92]], { base: 1.7, rise: 0.45, skirt: [0, 6, 3], flags: 6 }) },
  { from: 2769, to: 2803, side: LEFT, depth: 15, style: open('Quai T3', '#24507f', [[0.72, 13, 0, 0.95], [0.28, 9, 2.4, 0.85]], { base: 2.1, rise: 0.43, seat: 'bench', skirt: [5, 2], front: 'open', flags: 3 }) },
  { from: 2808, to: 2842, side: LEFT, depth: 13, style: open('Quai T5', '#b22f2c', [[0.33, 8, 0, 0.92], [0.34, 10, 0, 0.97], [0.33, 13, 0, 0.94]], { base: 1.3, rise: 0.46, skirt: [4, 0, 1], front: 'panel', flags: 4 }) },
  { from: 2966, to: 2994, side: LEFT, depth: 10, style: open('Noghès V', '#807a6e', [[0.6, 10, 0, 0.93], [0.4, 8, 0, 0.8]], { base: 1.6, rise: 0.39, seat: 'plank', skirt: [2, 6], flags: 3 }) },
  { from: 3014, to: 3044, side: RIGHT, depth: 9, style: open('Noghès B', '#d5d2c8', [[1, 9, 0, 0.9]], { base: 0.9, rise: 0.35, seat: 'bench', skirt: [1], front: 'panel', roof: 'sail', flags: 0 }) },
  { from: 906, to: 934, side: RIGHT, depth: 9, style: open('Casino B', '#a32c33', [[0.5, 8, 0, 0.9], [0.5, 10, 0, 0.95]], { base: 1.1, rise: 0.38, skirt: [6, 0], front: 'panel', flags: 2 }) },
];

/** People standing about on a terrace: along F from s0 to s1, up to `wide` metres behind o. */
function guests(F, list, [s0, s1], o, h, full, wide = 1.8) { for (let s = s0 + 0.4; s < s1 - 0.4; s += 0.8) if (r() < full * (0.4 + 0.6 * Math.sin(s / 9 + h) ** 2)) list.push(new THREE.Matrix4().makeRotationY(facing(F) + (r() - 0.5) * 1.3).setPosition(F.at(s, o + wide * r() ** 2, h + 0.47))); }

/** Three white storeys put together from modules: garages (drawn with the pit lane), and two floors of teams and guests behind glass. The back looks down on the start straight through the plane trees. */
function pits(C, site) {
  const K = site.near, B = pitBuilding(C), L = C.lane, z = Math.max(...[...L.boxes].map((s) => L.z[Math.round(s)] - 0.02)), F = L.right > 0 ? frame(B.a, B.b, z) : frame(B.b, B.a, z), l = F.l, d = B.depth, T1 = 5.7, T2 = 9.5, TOP = 13.2, n = Math.round(l / 6.1), w = l / n, folk = Array.from({ length: Math.ceil(n / 5) }, () => []);
  for (let k = 0; k < n; k++) {
    const a = k * w, e = a + w, s = [a, e], crowd = folk[Math.floor(k / 5)], stair = k % 11 === 5;
    // floors and the glass set back behind a gallery on the pit side
    for (const [h, out] of [[T1, -2.2], [T2, -1.2]]) { K.box('white', F, s, [out, d], [h - 0.3, h + 0.12], PALE); K.box('glass', F, [a + 0.07, e - 0.07], [1.5, 1.6], [h + 0.12, h + 3.45]); K.box('paint', F, [a - 0.07, a + 0.07], [1.42, 1.66], [h + 0.12, h + 3.5], '#dfe1e2', 'tb'); rail(K, F, s, out + 0.1, h + 0.12); guests(F, crowd, s, out + 0.5, h + 0.12, 0.6, 1.2); }
    K.box('ribbed', F, s, [-1.9, d + 0.25], [TOP - 0.45, TOP], '#d9dad8'); K.box('paint', F, s, [-2, -1.88], [TOP - 0.55, TOP + 0.12], '#f0efeb'); K.box('dark', F, s, [9.45, 9.55], [-1.5, T1 - 0.3]);
    // thin steel posts tie the galleries to the roof
    K.pipe('paint', F.at(a, -1.75, T1), F.at(a, -1.75, TOP - 0.5), 0.07, 6, PIPE); if (k % 2) K.pipe('paint', F.at(a, -1.75, T2 + 0.1), F.at(e, -1.75, TOP - 0.6), 0.025, 4, PIPE);
    // the back: pale panels with a joint at every module, a window band on each floor, grilles below
    K.box('white', F, s, [d - 0.15, d], [-2.2, TOP - 0.4], k % 7 === 3 ? '#cfd2d2' : PALE, 'tb'); K.box('dark', F, [e - 0.03, e + 0.03], [d, d + 0.02], [-2, TOP - 0.45]);
    if (!stair) for (const h of [T1 + 1, T2 + 1]) { K.box('glass', F, [a + 0.35, e - 0.35], [d, d + 0.03], [h, h + 1.75]); K.box('paint', F, [a + 0.25, e - 0.25], [d, d + 0.12], [h - 0.1, h], '#b9bcbd'); K.box('paint', F, [a + 0.2, e - 0.2], [d, d + 0.7], [h + 1.8, h + 1.86], '#8f9598'); }
    if (!stair) K.box('ribbed', F, [a + 0.5, e - 0.5], [d, d + 0.05], [0.2, 2.9], k % 3 ? '#8b9093' : '#5f666b');
    // stairs in open steel up the back wall
    if (stair) { for (let q = 0; q < 6; q++) { const h0 = (q * (T2 + 0.1)) / 6, h1 = ((q + 1) * (T2 + 0.1)) / 6, [p0, p1] = q % 2 ? [e - 0.8, a + 0.8] : [a + 0.8, e - 0.8], o = d + (q % 2 ? 0.45 : 1.25); K.face('steel', [F.at(p0, o - 0.38, h0), F.at(p1, o - 0.38, h1), F.at(p1, o + 0.38, h1), F.at(p0, o + 0.38, h0)], '#8d9396'); K.pipe('steel', F.at(p0, o + 0.4, h0 + 1), F.at(p1, o + 0.4, h1 + 1), 0.03, 4); K.pipe('steel', F.at(p0, o + 0.4, h0), F.at(p1, o + 0.4, h1), 0.06, 4); } for (const q of [a + 0.1, e - 0.1]) K.pipe('steel', F.at(q, d + 1.7, -1.5), F.at(q, d + 1.7, T2 + 1.2), 0.06, 5); }
    // on the roof: machines, a row of white sunshades, guests at the rail
    if (k % 4 === 1) { K.box('ribbed', F, [a + 0.8, a + 3.6], [d - 4, d - 1.6], [TOP, TOP + 1.5], '#b4b8b9'); K.pipe('steel', F.at(a + 4.4, d - 2.6, TOP), F.at(a + 4.4, d - 2.6, TOP + 1.1), 0.35, 8); }
    if (k % 9 < 5) { const m = F.at((a + e) / 2, 3.4, TOP + 3.7), c = [[a, 0.6], [e, 0.6], [e, 6.2], [a, 6.2]].map(([q, o]) => F.at(q, o, TOP + 2.6)); c.forEach((p, q) => { K.face('cloth', [p, c[(q + 1) % 4], m], '#f4f1e8'); K.pipe('steel', F.at(q % 3 ? e - 0.08 : a + 0.08, q > 1 ? 6.1 : 0.7, TOP), p, 0.04, 5); }); guests(F, crowd, s, -1.3, TOP, 0.75, 6); }
    rail(K, F, s, -1.7, TOP, false); if (k % 3 === 0) banner(site.cloths, (u, o, h) => F.at(u, -2.24 - o * 0.25, h), a + 0.2, Math.min(l, a + w * 2 - 0.3), T1 - 0.95, T1 + 0.05, [0, 3, 6, 2][(k / 3) % 4], true);
  }
  for (const s of [0, l]) { K.box('white', F, s ? [l - 0.2, l] : [0, 0.2], [-0.1, d], [-2.2, TOP - 0.4], PALE, 'tb'); const e = s ? l + 0.06 : -0.06; K.face('glass', [F.at(e, 4, T1 + 0.8), F.at(e, 12, T1 + 0.8), F.at(e, 12, TOP - 1.2), F.at(e, 4, TOP - 1.2)]); }
  // race control looks out over the last corner of the building from a glass box on the roof
  const R = [l * 0.05, l * 0.05 + 13]; K.box('glass', F, R, [0.6, 7.4], [TOP + 0.3, TOP + 3.1]); K.box('white', F, [R[0] - 0.7, R[1] + 0.7], [-0.4, 8.2], [TOP + 3.1, TOP + 3.5], PALE); K.box('white', F, R, [0.5, 7.5], [TOP, TOP + 0.35], PALE); for (const q of [2, 6, 10]) K.pipe('steel', F.at(R[0] + q, 6, TOP + 3.5), F.at(R[0] + q, 6, TOP + 7 + q * 0.3), 0.05, 5);
  // printed cloths tied along the wall of the straight, and a flag at every third module
  for (let k = 2; k < n - 2; k += 4) { const back = frame(F.ground(l, d), F.ground(0, d), z); banner(site.cloths, (u, o, h) => back.at(u, 0.1 + o * 0.2, h), l - (k + 3) * w + 0.3, l - k * w - 0.2, 3.45, 4.95, [0, 3, 6, 2, 1][(k >> 2) % 5]); }
  for (let k = 1; k < n; k += 3) { K.pipe('paint', F.at(k * w, d - 0.4, TOP), F.at(k * w, d - 0.4, TOP + 5.2), 0.045, 5, PIPE); site.flags.push({ at: F.at(k * w, d - 0.4, TOP + 5.1), yaw: 0.7 + 0.2 * r(), w: 2.2, h: 1.4, kind: [6, 7, 5][k % 3] }); }
  site.blocks.push(...folk);
}

export function build(C, flood, time) {
  const site = new Site(C, flood, PRINTS), drawn = new Map();
  for (const b of C.scenery.buildings) if (b.k === 'pit') drawn.set(b, 'all');
  pits(C, site);
  for (const st of STANDS) { const front = standFront(st, C.track); bleachers(C, site.kitAt(front[0], front[1]), { front, depth: st.depth }, st.style, site.blocks, site.cloths, site.flags); }
  for (const f of site.flags) if (f.kind === undefined || f.kind < 4) f.kind = 4 + Math.floor(r() * 8); // the first four flags on the shared sheet are another country's
  return { group: site.group, chunks: site.finish(time), draws: (b) => drawn.get(b), update(night) { site.update(night); } };
}
