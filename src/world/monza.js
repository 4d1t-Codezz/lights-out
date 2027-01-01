// The buildings of the Autodromo Nazionale Monza on their mapped spots: the pits with their ribbed white roof, the podium over the lane, the old stands of the start straight, the banked oval and the arched footbridges.
// Positions are measured on the satellite picture; heights nobody publishes are judged by eye from photographs.
import * as THREE from 'three';
import { canvasTexture, flooded, geometry, pitBuilding, rng, toWall } from './util.js';
import { beside, frame } from './build.js';
import { PIPE, Site, banner, bleachers, covered, facing, inside, lamps, marquee, r, rail, small, straight } from './stands.js';
import { outsideLane } from '../sim/pit.js';
import { woods } from './woods.js';

const PRINTS = [['#b3121c', '#f0eee8', 'FORMULA 1'], ['#e7e5de', '#17181b', 'AUTODROMO NAZIONALE MONZA'], ['#17181b', '#e9e9e6', "GRAN PREMIO D'ITALIA"], ['#1b6e3c', '#f0eee8', 'MONZA'], ['#b30f1c', '#f4d11e', 'FORZA RAGAZZI'], ['#dedcd4', '#a3202a', 'MONZA 1922'], ['#14203f', '#e9e9e6', 'TEMPIO DELLA VELOCITA'], ['#c4161f', '#f4f2ec', 'TIFOSI']];

/** The permanent stands under roofs, in the order of the map (scenery.json). */
export const COVERED = {
  0: { name: 'Laterale Destra', rows: 17, base: 2.6, rise: 0.46, roof: '#c3c5c2', rib: '#2e3236', clad: '#8d9190', seat: '#9a9da0', full: 0.97, print: 1, fall: 0.7 },
  2: { name: 'Laterale Sinistra', rows: 17, base: 2.6, rise: 0.46, roof: '#cfd0cc', rib: '#2e3236', clad: '#8d9190', seat: '#8f9396', full: 0.95, print: 6, fall: 0.7 },
  3: { name: 'Centrale', rows: 15, base: 4.2, rise: 0.5, roof: '#6d6b66', rib: '#d8d2c4', clad: '#cfc8b8', seat: '#7c2a2c', full: 0.96, boxes: true, print: 2, fall: 0.3 },
  16: { name: 'Uscita Box', rows: 10, base: 2.4, rise: 0.46, roof: '#ecebe6', rib: '#e4e4df', clad: '#a7abac', seat: '#83888c', full: 0.9, print: 3, fall: 0.5 },
  19: { name: 'Vedano', rows: 14, base: 2.2, rise: 0.45, roof: '#b9bcb9', rib: '#3a3f43', clad: '#7f8587', seat: '#94989a', full: 0.94, print: 0, fall: 0.9 } };
const open = (name, blocks, more) => ({ name, base: 1.5, rise: 0.36, seat: 'bench', tint: '#9fb0b8', blocks, skirt: [0, 4], front: 'open', flags: 4, ...more });
export const MAPPED = {
  1: open('Parabolica', [[1, 15, 0, 0.95]], { roof: 'sheet', front: 'panel', skirt: [2] }), 4: open('Laterale Parabolica A', [[1, 12, 0, 0.9]], { skirt: [4, 7] }), 5: open('Laterale Parabolica B', [[1, 11, 0.5, 0.82]], { tint: '#8ea6b3', skirt: [3] }), 7: open('Laterale Parabolica C', [[1, 13, 0, 0.96]], { skirt: [7, 1] }),
  9: open('Laterale Parabolica D', [[0.6, 12, 0, 0.88], [0.4, 10, 0.8, 0.93]], { skirt: [0, 2, 4] }), 15: open('Laterale Parabolica E', [[1, 12, 0, 0.78]], { tint: '#a9b4b8', skirt: [5] }), 6: open('Ascari Due', [[1, 5, 0, 0.9]], { base: 0.8, flags: 2, skirt: [4] }), 8: open('Amici Autodromo', [[1, 9, 0, 0.97]], { tint: '#a8322f', skirt: [7] }),
  10: open('Uscita Ascari B', [[1, 9, 0, 0.84]], { skirt: [6, 0] }), 11: open('Parabolica Interna A', [[0.5, 10, 0, 0.86], [0.5, 9, 0.6, 0.94]], { skirt: [1, 4] }), 12: open('Museo', [[1, 8, 0, 0.7]], { seat: 'plank', tint: '#a9a08e', flags: 1, skirt: [5] }), 13: open('Uscita Ascari A', [[1, 9, 0, 0.91]], { tint: '#8ea6b3', skirt: [4, 3] }),
  14: open('Parabolica Interna B', [[1, 8, 0, 0.8]], { skirt: [2, 7] }), 17: open('Alta Velocita A', [[0.4, 12, 0, 0.93], [0.6, 12, 0.4, 0.86]], { skirt: [0, 7, 1] }), 18: open('Prima Variante', [[0.34, 27, 0, 0.98], [0.33, 27, 0, 0.94], [0.33, 25, 0.9, 0.97]], { base: 2, rise: 0.4, tint: '#c4c8c8', seat: 'bucket', front: 'panel', flags: 9, skirt: [1, 0, 6, 4] }),
  20: open('Alta Velocita B', [[1, 12, 0, 0.89]], { tint: '#93a7b1', skirt: [4, 2] }), 21: open('Alta Velocita C', [[1, 11, 0.6, 0.95]], { skirt: [7, 3, 0] }), 22: open('Ascari Tre', [[1, 9, 0, 0.92]], { tint: '#a8322f', skirt: [0] }), 23: open('Piscina', [[1, 11, 0, 0.93]], { roof: 'sheet', front: 'panel', skirt: [6, 1] }),
  24: open('Ascari', [[0.5, 9, 0, 0.98], [0.5, 9, 0.3, 0.9]], { skirt: [4, 0, 7] }), 25: open('Seconda Variante', [[1, 9, 0, 0.94]], { skirt: [3, 4] }), 26: open('Roggia', [[1, 9, 0, 0.87]], { tint: '#8ea6b3', skirt: [7, 2] }), 27: open('Serraglio', [[1, 6, 0, 0.74]], { base: 0.9, flags: 2, skirt: [1] }), 28: open('Goodyear', [[1, 10, 0, 0.9]], { skirt: [5, 4] }) };
/** The high-speed oval of 1955 is an arc of this circle; it passes over today's track at one place. */
export const OVAL = { x: -75, y: 350, r: 332, from: 0.32, to: 2.42, wide: 10.5, high: 3.9 };

function pits(C, site) {
  const K = site.near, B = pitBuilding(C), L = C.lane, z = Math.max(C.groundZ(...B.ring[0]), ...[...L.boxes].map((s) => L.z[Math.round(s)] - 0.02)), F = L.right > 0 ? frame(B.a, B.b, z) : frame(B.b, B.a, z), l = F.l, D = Math.min(22, B.depth), T1 = 5.7, EAVE = 10.6, bays = Math.round(l / 6.4), w = l / bays;
  K.box('concrete', F, [0, l], [9.2, D], [-2, EAVE - 0.4], '#bcc2c6', 'tb'); for (const s of [0, l - 0.3]) K.box('concrete', F, [s, s + 0.3], [0, D], [-2, EAVE + 0.6], '#bcc2c6', 'tb');
  // the terrace over the garages: a concrete edge, glass leaning out over the lane in a white steel grid
  K.box('concrete', F, [0, l], [-3.2, 9.4], [T1 - 0.05, T1 + 0.45], '#b3b9bd'); K.box('concrete', F, [0, l], [-3.3, -3.2], [T1 - 0.5, T1 + 0.9], '#bcc2c6'); K.box('glass', F, [0.4, l - 0.4], [1.2, 1.32], [T1 + 0.45, EAVE - 0.4]);
  const lean = (h) => -3.2 - 1.5 * ((h - T1 - 0.9) / (EAVE - T1 - 0.9)); for (let k = 0; k <= bays * 2; k++) { const s = Math.min(l - 0.05, (k * w) / 2); K.pipe('paint', F.at(s, lean(T1 + 0.9), T1 + 0.9), F.at(s, lean(EAVE), EAVE), k % 2 ? 0.045 : 0.1, 5, PIPE); if (k % 2 === 0) { K.pipe('paint', F.at(s, lean(EAVE), EAVE), F.at(s, 1.2, EAVE + 0.8), 0.09, 5, PIPE); K.pipe('paint', F.at(s, lean(T1 + 3), T1 + 3), F.at(s, 1.2, EAVE + 0.5), 0.06, 5, PIPE); } }
  for (const h of [T1 + 1, T1 + 2.1, T1 + 3.2, T1 + 4.3]) K.pipe('paint', F.at(0, lean(h), h), F.at(l, lean(h), h), 0.045, 4, PIPE);
  const folk = []; for (let s = 1.5; s < l - 1.5; s += 0.62) if (r() < 0.72 * (0.45 + Math.abs(Math.sin(s / 13)))) folk.push(new THREE.Matrix4().makeRotationY(facing(F) + (r() - 0.5) * 0.9).setPosition(F.at(s, -2.6 + 2.4 * r() ** 2, T1 + 0.92))); site.blocks.push(folk);
  // a low white vault in panels between ribs, some of them yellowed
  const N = 8, span = (q) => -5 + (D + 6.2) * q, vault = (q) => EAVE + 0.2 + 2.3 * Math.sin(Math.PI * (0.06 + 0.88 * q)); for (let k = 0; k < bays; k++) { const c = new THREE.Color('#e9e7df').multiplyScalar(0.84 + 0.16 * r()); if (r() < 0.2) c.lerp(new THREE.Color('#b9b09a'), 0.35); for (let q = 0; q < N; q++) { const a = q / N, b = (q + 1) / N; K.face('membrane', [F.at(k * w, span(a), vault(a)), F.at((k + 1) * w, span(a), vault(a)), F.at((k + 1) * w, span(b), vault(b)), F.at(k * w, span(b), vault(b))], c); K.pipe('paint', F.at(k * w, span(a), vault(a) + 0.1), F.at(k * w, span(b), vault(b) + 0.1), 0.13, 5, '#f1f0ea'); } }
  K.box('paint', F, [-0.3, l + 0.3], [-5.15, -4.95], [EAVE + 0.35, EAVE + 0.95], '#dfe1e0'); const dots = []; for (let s = 3; s < l; s += w) dots.push([s, -3.6, EAVE + 0.5, 0.12]); lamps(K, F, dots);
  for (let s = 22; s < l; s += 47) for (let q = 0; q < 4; q++) K.box('white', F, [s + q * 1.7, s + q * 1.7 + 1.1], [D, D + 8.5], [3 + q * 1.5, 3.4 + q * 1.5]); // the stairs behind, a flight at a time
  for (let s = 4; s < l - 6; s += 8.2) K.box('dark', F, [s, s + 4], [D - 0.02, D + 0.06], [-0.4, 3.3]); for (let s = 2; s < l - 3; s += 3.2) K.box('glass', F, [s, s + 2.2], [D, D + 0.06], [T1 + 0.8, T1 + 2.5]);
  // the round stair towers at both ends
  for (const [x, y] of [[-420, -133], [-445, -375]]) { const g = C.groundZ(x, y), at = (h) => new THREE.Vector3(x, g + h, -y); K.pipe('white', at(-1), at(8.5), 5.6, 24, '#d8d5cb'); K.pipe('glass', at(8.5), at(11.4), 5.4, 24); K.pipe('paint', at(11.4), at(12.2), 6.6, 24, '#d5d7d6'); K.pipe('paint', at(12.2), at(12.9), 6.6, 24, '#9a9d9c', 2.2); for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6, o = new THREE.Vector3(Math.cos(a) * 5.65, 0, Math.sin(a) * 5.65); K.pipe('paint', at(0).add(o), at(11.4).add(o), 0.09, 4, '#b4b6b4'); } }
  return { F, z };
}

/** The podium: a round deck held out over the pit lane and the edge of the track, reached by a walkway from the building. */
function podium(C, site, { F, z }) {
  const K = site.near, x = -468, y = -342, h = 7.1, at = (a, q, up) => new THREE.Vector3(x + Math.cos(a) * q, z + up, -(y + Math.sin(a) * q)), n = 28, ring = (q0, q1, a, b, m, c) => { for (let k = 0; k < n; k++) { const u = (k * 2 * Math.PI) / n, v = ((k + 1) * 2 * Math.PI) / n; K.face(m, [at(u, q0, a), at(v, q0, a), at(v, q1, b), at(u, q1, b)], c); } };
  ring(5.2, 5.4, h - 0.9, h + 0.15, 'paint', '#a3131d'); ring(5.4, 0.01, h, h, 'concrete'); ring(0.01, 5.2, h - 0.9, h - 0.9, 'ribbed', '#d3d5d5'); ring(5.38, 5.38, h + 1.05, h + 1.13, 'paint', '#d9dcde'); for (let k = 0; k < n; k++) K.pipe('paint', at((k * 2 * Math.PI) / n, 5.36, h), at((k * 2 * Math.PI) / n, 5.36, h + 1.1), 0.03, 4, '#d9dcde');
  const ux = (F.at(1, 0, 0).x - F.at(0, 0, 0).x), uy = -(F.at(1, 0, 0).z - F.at(0, 0, 0).z), o = F.ground(0, 0), s = (x - o[0]) * ux + (y - o[1]) * uy, off = (x - o[0]) * uy - (y - o[1]) * ux; // where it stands, measured along the building
  K.box('ribbed', F, [s - 1.6, s + 1.6], [off + 4.6, -3], [h - 0.9, h], '#d3d5d5'); for (const e of [-1.6, 1.6]) { K.pipe('paint', F.at(s + e, off, h + 3.6), F.at(s + e, 1, 12.4), 0.12, 6, PIPE); K.pipe('paint', F.at(s + e, off, h + 3.6), F.at(s + e, off, h), 0.12, 6, PIPE); for (let q = off + 5; q < -3; q += 2) K.pipe('paint', F.at(s + e, q, h), F.at(s + e, q, h + 1.1), 0.03, 4, '#d9dcde'); K.pipe('paint', F.at(s + e, off + 5, h + 1.1), F.at(s + e, -3, h + 1.1), 0.04, 4, '#d9dcde'); }
  banner(site.cloths, (t, q, up) => F.at(t, off + 3.2 - q * 0.1, up), s - 3.4, s + 3.4, h + 0.3, h + 2.9, 2); for (const [e, up] of [[0, 1], [-1.5, 0.7], [1.5, 0.45]]) K.box('paint', F, [s + e - 0.7, s + e + 0.7], [off + 1.2, off + 2.4], [h, h + up], '#17181b');
}

/** The hospitality building past the pits: two floors of terraces under a wide white roof. */
function hospitality(C, site) {
  const K = site.near, a = [-437, -129], b = [-428, -39], z = C.groundZ(-430, -84), F = frame(a, b, z), l = F.l, D = 27; K.box('white', F, [0, l], [1.4, D], [-2, 12], '#e6e3da', 'tb');
  for (const h of [0.2, 4.2, 8.2]) { K.box('glass', F, [1, l - 1], [1.3, 1.42], [h, h + 3]); if (h > 1) { K.box('concrete', F, [0, l], [-1.8, 1.4], [h - 0.6, h - 0.15]); rail(K, F, [0, l], -1.7, h - 0.15); } for (let s = 0.6; s < l; s += 3.7) K.box('paint', F, [s, s + 0.14], [1.2, 1.32], [h, h + 3], '#3a3f45', 'tb'); }
  for (let s = 0.4; s < l; s += 11.1) K.pipe('paint', F.at(s, -1.7, 0), F.at(s, -1.7, 12), 0.15, 6, PIPE);
  K.face('ribbed', [F.at(-1, -3, 12), F.at(l + 1, -3, 12), F.at(l + 1, D / 2, 13.6), F.at(-1, D / 2, 13.6)], '#eceae4'); K.face('ribbed', [F.at(-1, D / 2, 13.6), F.at(l + 1, D / 2, 13.6), F.at(l + 1, D + 1, 12), F.at(-1, D + 1, 12)], '#eceae4'); K.box('paint', F, [-1, l + 1], [-3.1, -2.9], [11.5, 12.15], '#e4e6e6');
  const folk = []; for (const h of [4.2, 8.2]) for (let s = 1; s < l - 1; s += 0.7) if (r() < 0.5) folk.push(new THREE.Matrix4().makeRotationY(facing(F) + (r() - 0.5)).setPosition(F.at(s, -1.1 + r(), h + 0.32))); site.blocks.push(folk);
}

/** What is left of the banked oval: a slab of old concrete, steeper towards its outer edge, on an earth bank that climbs to a bridge where it crosses the track. */
function oval(C, site) {
  const { x, y, r: R, from, to, wide, high } = OVAL, T = C.track, n = Math.round(((to - from) * R) / 5), P = (a, q) => [x + Math.cos(a) * (R + q), y + Math.sin(a) * (R + q)], rows = [], near = []; for (let i = 0; i < T.n; i += 3) near.push([T.x[i], T.y[i], T.z[i]]);
  for (let k = 0; k <= n; k++) { const a = from + ((to - from) * k) / n, [px, py] = P(a, 0); let d = 1e9, tz = 0; for (const [u, v, w] of near) { const e = Math.hypot(u - px, v - py); if (e < d) { d = e; tz = w; } } rows.push({ a, d, tz, g: C.groundZ(px, py) }); }
  const cross = rows.reduce((m, q, k) => (q.d < rows[m].d ? k : m), 0), deck = rows[cross].tz + 6.9; rows.forEach((q, k) => { const u = Math.max(0, 1 - Math.abs(k - cross) / 22), up = u * u * (3 - 2 * u); q.z = q.g + 0.25 + (deck - q.g) * up; q.over = Math.abs(k - cross) < 4; });
  const lift = [0, 0.13, 0.42, 1], tint = () => new THREE.Color('#b1aa9b').multiplyScalar(0.72 + 0.4 * r()), Q = (q, i, dz = 0) => { const [u, v] = P(q.a, (wide * i) / 3 - wide / 2); return new THREE.Vector3(u, q.z + high * lift[i] + dz, -v); }, foot = (q, side) => { const [u, v] = P(q.a, side * (wide / 2 + 2 + (q.z - q.g) * 0.9)); return new THREE.Vector3(u, C.groundZ(u, v) - 0.3, -v); };
  for (let k = 1; k <= n; k++) {
    const p = rows[k - 1], q = rows[k], K = site.kitAt(...P(q.a, 0)); for (let i = 0; i < 3; i++) K.face('concrete', [Q(p, i), Q(p, i + 1), Q(q, i + 1), Q(q, i)], tint());
    K.pipe('steel', Q(p, 3, 0.7), Q(q, 3, 0.7), 0.09, 4, '#7f7468'); K.pipe('steel', Q(q, 3), Q(q, 3, 0.9), 0.06, 4, '#7f7468');
    if (p.over || q.over) { K.box('concrete', { at: (t, o, h) => Q(p, o ? 3 : 0).lerp(Q(q, o ? 3 : 0), t).add(new THREE.Vector3(0, h, 0)) }, [0, 1], [0, 1], [-1.3, -0.05], '#a39c8e', 't'); continue; }
    K.face('concrete', [foot(q, 1), Q(q, 3), Q(p, 3), foot(p, 1)], new THREE.Color('#6f7250').multiplyScalar(0.7 + 0.3 * r())); K.face('concrete', [foot(p, -1), Q(p, 0), Q(q, 0), foot(q, -1)], new THREE.Color('#6f7250').multiplyScalar(0.7 + 0.3 * r()));
  }
  for (const k of [cross - 4, cross + 4]) { const q = rows[k], [u, v] = P(q.a, -wide / 2), [s, t] = P(q.a, wide / 2), F = frame([u, v], [s, t], 0); site.kitAt(u, v).box('concrete', F, [-0.5, F.l + 0.5], [-0.8, 0.8], [q.g - 2, q.z + 0.1], '#9b9486'); }
}

/** A footbridge: a deck between two tied steel arches under a curved clear cover, with stairs down to the park at both ends. */
function arches(C, site) {
  const T = C.track; for (const b of C.scenery.bridges) {
    if (Math.hypot(b.p[0] - 175, b.p[1] - 578) < 30) continue; /* those two are the oval's own */ const n = b.p.length, F = frame([b.p[0], b.p[1]], [b.p[n - 2], b.p[n - 1]], T.z[Math.round(b.s / T.step) % T.n] + 6), l = F.l, K = site.kitAt(b.p[0], b.p[1]), N = 14, W = 1.9, BLUE = '#6f8a99', rise = (t) => 0.6 + 3.4 * Math.sin(Math.PI * t);
    K.box('ribbed', F, [0, l], [-W, W], [-0.5, 0], '#8f979b'); for (const o of [-W, W]) for (let k = 0; k < N; k++) { const s = (k * l) / N, e = ((k + 1) * l) / N; K.pipe('paint', F.at(s, o, rise(k / N)), F.at(e, o, rise((k + 1) / N)), 0.16, 6, BLUE); K.pipe('paint', F.at(e, o, 0), F.at(e, o, rise((k + 1) / N)), 0.05, 4, BLUE); K.pipe('paint', F.at(s, o, 1.1), F.at(e, o, 1.1), 0.04, 4, BLUE); }
    for (let k = 1; k < N; k++) { const s = (k * l) / N, e = ((k + 1) * l) / N; for (let q = 0; q < 6; q++) { const A = (i) => [Math.cos((i * Math.PI) / 6) * W, 1.4 + Math.sin((i * Math.PI) / 6) * 1.5], [a, h] = A(q), [c, g] = A(q + 1); K.pipe('paint', F.at(s, a, h), F.at(s, c, g), 0.04, 4, BLUE); if (k < N - 1) K.face('pane', [F.at(s, a, h), F.at(e, a, h), F.at(e, c, g), F.at(s, c, g)]); } }
    for (const [s, d] of [[0, -1], [l, 1]]) { const ground = C.groundZ(...F.ground(s, 0)) - F.z; K.box('concrete', F, d < 0 ? [s - 1.4, s] : [s, s + 1.4], [-W, W], [ground - 1, 0]); for (let k = 0; k < 12; k++) K.box('concrete', F, d < 0 ? [s - 1.4 - (k + 1) * 0.75, s - 1.4 - k * 0.75] : [s + 1.4 + k * 0.75, s + 1.4 + (k + 1) * 0.75], [-W, W], [ground - 1, (ground * (k + 1)) / 12]); }
  }
}

/** The white tents of the paddock: middle, long side, short side, bearing of the long side in degrees. */
const TENTS = [[-352, -180, 24, 14, 84], [-330, -182, 24, 14, 84], [-396, -345, 18, 12, 84], [-330, -330, 30, 15, 84], [-300, -320, 30, 15, 84], [-268, -250, 26, 14, 84], [-268, -215, 26, 14, 84], [-545, -150, 18, 12, 84], [-548, -260, 22, 12, 84], [-540, 90, 20, 12, 84]];

/** Where the flat kerbs have a raised orange hump behind them: from, to (metres of the lap), side. */
export const HUMPS = [[929, 948, -1], [964, 991, 1], [2137, 2166, 1], [2177, 2199, -1]];
const BLUE_LINE = [[996, 1110, -1], [4170, 4290, -1]]; // since 2026 a thin light blue line runs beside the white one at these exits
/** What is fixed to the kerbs: a white border on the side of the road, and the orange humps in the chicanes that keep cars from cutting them. */
function kerbs(C, site) {
  const T = C.track, pos = [], col = [], idx = [], rnd = rng(83), L = T.length, within = (s, list, side) => list.some(([a, b, q]) => q === side && s >= a && s <= b);
  const ribbon = (side, i0, n, row) => { let m = 0; for (let q = 0; q <= n; q++) { const i = (i0 + q) % T.n, cols = row(q, i); m = cols.length; cols.forEach(([d, h, c]) => { pos.push(T.x[i] - T.ty[i] * side * d, T.heightAt(i, side * d) + h, -(T.y[i] + T.tx[i] * side * d)); col.push(c.r, c.g, c.b); }); if (q) { const b = pos.length / 3 - m, a = b - m; for (let k = 0; k + 1 < m; k++) idx.push(...(side > 0 ? [a + k, b + k, a + k + 1, a + k + 1, b + k, b + k + 1] : [a + k, a + k + 1, b + k, a + k + 1, b + k + 1, b + k])); } } };
  const top = (e, w) => (e < w / 4 ? 0.002 + (0.0255 * e) / (w / 4) : 0.0275 + (0.0275 * (e - w / 4)) / (w * 0.75)); // how high the kerb is e metres from the line (edgeMesh in circuit.js)
  for (const side of [1, -1]) {
    const K = side > 0 ? T.kerbL : T.kerbR, W = side > 0 ? T.wl : T.wr, on = (i) => K[(i + T.n) % T.n] > 0.5; for (let i = 0; i < T.n; i++) { if (!on(i) || on(i - 1)) continue; let n = 0; while (on(i + n + 1)) n++; if (n < 2) continue;
      const blue = within(((i + n / 2) * T.step) % L, BLUE_LINE, side), at = (e, q, c) => [W[q] + e, top(e, K[q]) + 0.007, c]; ribbon(side, i, n, (q, j) => { const worn = 0.42 + 0.24 * rnd() - (rnd() < 0.18 ? 0.15 : 0), white = new THREE.Color(worn, worn * 0.995, worn * 0.96), b = blue ? new THREE.Color(0.2, 0.42, 0.62) : white, w = 0.36 + 0.05 * rnd(); return [at(-0.07, j, b), at(0.11, j, b), at(0.111, j, white), at(w, j, white)]; }); }
  }
  for (const [from, to, side] of HUMPS) {
    const K = side > 0 ? T.kerbL : T.kerbR, W = side > 0 ? T.wl : T.wr, i0 = Math.round(from / T.step), n = Math.round((to - from) / T.step); ribbon(side, i0, n, (q, i) => {
      const u = Math.min(1, Math.min(q, n - q) / 2.5), k = 0.25 + 0.75 * u * (2 - u), o = W[i] + Math.max(K[i], 0.9), dirt = 0.72 + 0.3 * rnd(), c = new THREE.Color(0.5 * dirt, 0.085 * dirt, 0.016 * dirt), low = c.clone().multiplyScalar(0.6); return [[o - 0.03, 0.02, low], [o + 0.08, 0.05 + 0.05 * k, c], [o + 0.3 * k, 0.05 + 0.085 * k, c], [o + 0.58 * k, 0.05 + 0.06 * k, c], [o + 0.78 * k, 0.0, low]]; });
  }
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }), m = site.mesh(geometry(pos, idx, { color: [col, 3] }), mat, false); m.name = 'kerbs';
}

// The park's wood beside the track, over what the map of trees has: tall thin hornbeams and oaks that stand above the rest, some already rust-brown in early September, bare dead ones since the storm of July 2023, and the spruces of Lesmo.
// from, to (metres of the lap), side, nearest and furthest from the barrier, how many, kinds as in woods.js, share that is brown, size against the other groves
const GROVES = [[900, 1300, -1, 16, 46, 14, [5, 6, 8], 0.3, 0.65], [1140, 1320, 1, 14, 38, 9, [5, 6, 7], 0.35, 0.7], [1320, 1960, 1, 6, 40, 44, [5, 6, 8], 0.28], [1300, 2100, -1, 9, 36, 46, [5, 6, 7], 0.25], [2120, 2470, 1, 15, 42, 11, [5, 6, 8], 0.3, 0.62], [2470, 2650, 1, 5, 30, 18, [5, 6, 8], 0.4], [2480, 2640, -1, 12, 36, 5, [5, 6, 7], 0.2, 0.85], [2640, 2860, -1, 8, 34, 15, [5, 6, 7], 0.2], [2660, 3010, 1, 4, 26, 30, [1, 2, 3, 1], 0], [2900, 3860, -1, 7, 34, 60, [5, 6, 8], 0.22], [3020, 3900, 1, 7, 34, 56, [5, 6, 7], 0.22], [3950, 4160, -1, 10, 44, 22, [5, 6, 8], 0.35], [3990, 4110, 1, 8, 40, 14, [5, 6, 8], 0.3], [4260, 4700, 1, 14, 46, 22, [5, 6, 7], 0.25], [4260, 5000, -1, 12, 46, 30, [5, 6, 8], 0.25], [5130, 5420, 1, 8, 40, 24, [5, 6, 8], 0.3]], BARE = 0.1;
/** The trees of these groves, clear of the track, the pit lane, the old oval and everything that is built: [east, north, height, kind, 'green' | 'rust' | 'bare']. */
export function grown(T, lane, scenery) {
  const rnd = rng(1922), o = {}, out = [], ring = (p) => Array.from({ length: p.length / 2 }, (_, i) => [p[2 * i], p[2 * i + 1]]), by = Array.from({ length: Math.ceil(T.n / 15) }, (_, i) => [T.x[i * 15], T.y[i * 15]]), built = scenery.buildings.filter(({ p }) => p.length > 4 && by.some(([x, y]) => Math.abs(p[0] - x) < 130 && Math.abs(p[1] - y) < 130)).map((b) => ring(b.p)).map((P) => ({ P, x0: Math.min(...P.map((p) => p[0])) - 5, x1: Math.max(...P.map((p) => p[0])) + 5, y0: Math.min(...P.map((p) => p[1])) - 5, y1: Math.max(...P.map((p) => p[1])) + 5 }));
  const seats = scenery.stands.map(({ front, depth }) => ({ P: ring(front), far: (depth || 15) + 6 })), toLine = (x, y, [a, b], [c, d]) => { const l2 = (c - a) ** 2 + (d - b) ** 2 || 1, t = Math.min(1, Math.max(0, ((x - a) * (c - a) + (y - b) * (d - b)) / l2)); return Math.hypot(x - a - t * (c - a), y - b - t * (d - b)); }, tents = TENTS.map(([x, y, l, w]) => [x, y, Math.hypot(l, w) / 2 + 5]);
  const free = (x, y) => { T.wall(x, y, o); if (o.d > -3.5 || outsideLane(lane, x, y) < 9 || Math.abs(Math.hypot(x - OVAL.x, y - OVAL.y) - OVAL.r) < OVAL.wide / 2 + 4 || tents.some(([a, b, q]) => Math.hypot(x - a, y - b) < q)) return false; if (seats.some(({ P, far }) => P.some((p, i) => i && toLine(x, y, P[i - 1], p) < far))) return false; return !built.some(({ P, x0, x1, y0, y1 }) => x > x0 && x < x1 && y > y0 && y < y1 && [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]].some(([a, b]) => inside(P, x + a, y + b))); };
  for (const [from, to, side, near, far, count, kinds, brown, size = 1] of GROVES) for (let k = 0; k < count; k++) {
    const s = from + ((to - from) * (k + rnd())) / count, [x, y] = beside(T, s, side, near + (far - near) * rnd() ** 1.6).map(Math.round), kind = kinds[Math.floor(rnd() * kinds.length)], dice = rnd(), high = size * (kind < 5 ? 17 + 9 * rnd() : kind < 7 ? 19 + 8 * rnd() : 13 + 6 * rnd()); if (!free(x, y) || out.some((q) => Math.hypot(q[0] - x, q[1] - y) < 3)) continue; out.push([x, y, Math.round(high * 10) / 10, kind, dice < brown ? 'rust' : kind > 4 && dice > 1 - BARE ? 'bare' : 'green']);
  }
  return out;
}
/** A dead tree: a grey trunk that has lost its top, and what is left of its boughs. */
function bareTree(K, x, y, z, h, rnd) {
  const c = new THREE.Color('#6d645a').multiplyScalar(0.55 + 0.35 * rnd()), P = (a, q, up) => new THREE.Vector3(x + Math.cos(a) * q, z + up, -(y + Math.sin(a) * q)), lean = rnd() * 6.28, off = 0.5 + rnd(), at = (t) => P(lean, off * t * t * 1.6, h * t); K.line('wood', [P(0, 0, -0.5), at(0.35), at(0.7)], 0.2, 5, c); K.pipe('wood', at(0.7), at(1), 0.13, 4, c, 0.04);
  for (let k = 0, n = 6 + Math.floor(rnd() * 5); k < n; k++) { const t = 0.42 + (0.52 * (k + rnd())) / n, a = k * 2.4 + rnd(), l = (1.15 - t) * h * (0.16 + 0.16 * rnd()), b = at(t), m = b.clone().add(new THREE.Vector3(Math.cos(a) * l * 0.6, l * 0.5, Math.sin(a) * l * 0.6)), e = m.clone().add(new THREE.Vector3(Math.cos(a + 0.5) * l * 0.45, l * 0.75, Math.sin(a + 0.5) * l * 0.45)), e2 = m.clone().add(new THREE.Vector3(Math.cos(a - 0.7) * l * 0.5, l * 0.35, Math.sin(a - 0.7) * l * 0.5)); K.pipe('wood', b, m, 0.07, 4, c, 0.045); K.pipe('wood', m, e, 0.045, 3, c, 0.012); K.pipe('wood', m, e2, 0.035, 3, c, 0.012); }
}
function grove(C, site, flood) {
  const list = grown(C.track, C.lane, C.scenery), rnd = rng(23), leafy = list.filter((q) => q[4] !== 'bare'), brown = new Set(leafy.filter((q) => q[4] === 'rust').map(([x, y]) => `${x},${y}`)), M = new THREE.Matrix4(), tint = new THREE.Color();
  const { group } = woods(C, new Int16Array(leafy.flatMap(([x, y, h, kind]) => [x, y, kind * 1000 + Math.round(h * 10)])).buffer, flood); group.name = 'grove'; site.group.add(group);
  for (const m of group.children) for (let k = 0; k < m.count; k++) { m.getMatrixAt(k, M); if (!brown.has(`${Math.round(M.elements[12])},${Math.round(-M.elements[14])}`)) continue; const v = 0.6 + 0.5 * rnd(), dry = rnd(); m.setColorAt(k, tint.setRGB(v * (0.96 + 0.26 * dry), v * (0.84 - 0.05 * dry), v * 0.56)); } // from a tired yellowish green to rust
  for (const [x, y, h, , how] of list) if (how === 'bare') bareTree(site.kitAt(x, y), x, y, C.groundZ(x, y), h, rnd);
}

/** Boards over the road as they hang there on a race weekend, on one picture: Pirelli's on the gantries of the start straight, a pale blue one after the Roggia, a dark one on the footbridge of the back straight. */
const OVER = [['#ee9a12', '#b5121c', 'PIRELLI'], ['#3a8cab', '#e4eef0', 'AMEX'], ['#1b2350', '#d9d4d0', 'Barilla']];
function overhead(C, site, flood) {
  const T = C.track, pos = [], uv = [], idx = [], K = site.lattice, map = canvasTexture(1024, 192, (c, w, h) => { const H = h / OVER.length; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${H * 0.72}px "Titillium Web", system-ui`; OVER.forEach(([wall, ink, text], k) => { c.fillStyle = wall; c.fillRect(0, k * H, w, H); c.fillStyle = ink; for (const u of [0.17, 0.5, 0.83]) c.fillText(text, u * w, (k + 0.55) * H); }); }, { wrap: false });
  const at = (s, d, up) => { const p = T.posAt(s, d); return new THREE.Vector3(p.x, p.z + up, -p.y); }, board = (s, d0, d1, low, high, k) => { // d0 is on the left as you drive towards it
    const n = pos.length / 3; for (const [d, h, u, v] of [[d0, low, 0, 0], [d1, low, 1, 0], [d1, high, 1, 1], [d0, high, 0, 1]]) { const p = at(s, d, h); pos.push(p.x, p.y, p.z); uv.push(u, 1 - (k + 1 - v) / OVER.length); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  for (const g of T.gantries) { if (g > 1000 && g < 5000) continue; const i = Math.round(g / T.step) % T.n, w = Math.min(toWall(T, i, 1, true), toWall(T, i, -1, true)) - 0.4; board(g - 1.3, w, -w, 6.55, 8.15, 0); }
  board(4727 - 2.3, 8.5, -8.5, 5.4, 7.4, 2);
  { const s = 2440, i = Math.round(s / T.step), [l, q] = [1, -1].map((side) => toWall(T, i, side, true) + 1.1); for (const [d, side] of [[l, 1], [-q, -1]]) { const foot = at(s, d, 0); foot.y = C.groundZ(foot.x, -foot.z); for (const o of [0, 1.1]) K.pipe('paint', at(s + o, d, foot.y - T.posAt(s, d).z - 0.3), at(s + o, d, 8.2), 0.09, 5, PIPE); for (let h = 1; h < 8; h += 1.4) K.pipe('paint', at(s, d, h), at(s + 1.1, d, h + 0.7), 0.04, 4, PIPE); }
    for (const [o, h] of [[0, 6.1], [0, 8.1], [1.1, 6.1], [1.1, 8.1]]) K.pipe('paint', at(s + o, l, h), at(s + o, -q, h), 0.07, 5, PIPE); board(s - 0.12, l, -q, 6.0, 8.2, 1); }
  const m = site.mesh(geometry(pos, idx, { uv: [uv, 2] }), flooded(new THREE.MeshStandardMaterial({ map, roughness: 0.6, side: THREE.DoubleSide }), flood, 0.35)); m.name = 'overhead';
}

/** The old light masts before the Parabolica, four round lamps one above the other on a slim square pole (they are never lit by day), and the two camera cranes that tower over the wood. */
function masts(C, site) {
  const T = C.track, rnd = rng(61), o = {}; [4868, 4941, 5009, 5082].forEach((s) => {
    const [x, y] = beside(T, s, -1, 1.5), z = C.groundZ(x, y), K = site.kitAt(x, y), high = 13.4 + 1.6 * rnd(), a = T.posAt(s).hd + Math.PI / 2, tilt = 0.012 * (rnd() - 0.5), P = (out, up, along = 0) => new THREE.Vector3(x + Math.cos(a) * out + Math.sin(a) * along + tilt * up, z + up, -(y + Math.sin(a) * out - Math.cos(a) * along)); K.pipe('wood', P(0, -0.5), P(0, high), 0.17, 4, '#6f675c', 0.12);
    for (let k = 0; k < 4; k++) { const h = high - 0.4 - k * 1.05, q = 0.28 * (rnd() - 0.5); K.pipe('paint', P(0.15, h), P(0.35, h), 0.05, 4, '#55585a'); K.pipe('paint', P(0.3, h + 0.05, 0), P(0.85, h - 0.18, q), 0.3, 9, '#4a4d50', 0.36); K.pipe('lamp', P(0.84, h - 0.176, q), P(0.86, h - 0.184, q), 0.3, 9, null, 0.02); }
  });
  for (const [s, side, gap, high, lean, colour, seen] of [[2303, 1, 9, 46, 0.05, '#b8372a', 2130], [4080, -1, 17, 40, 0.42, '#b98a1c', 3900]]) {
    const [x, y] = beside(T, s, side, gap), z = C.groundZ(x, y), K = site.kitAt(x, y), a = T.posAt(seen).hd + Math.PI / 2 /* it leans to the left for a car at `seen` */, tip = (t, dx = 0, dy = 0) => new THREE.Vector3(x + Math.cos(a) * lean * high * t + dx, z + 2.4 + high * t, -(y + Math.sin(a) * lean * high * t + dy)); T.wall(x, y, o); if (o.d > -4) continue;
    K.pipe('paint', tip(0), tip(0.4), 0.72, 4, colour, 0.66); K.pipe('paint', tip(0.38), tip(0.75), 0.58, 4, colour, 0.52); K.pipe('paint', tip(0.73), tip(1), 0.44, 4, colour, 0.36); const F = frame([x - 4.5, y - 1.3], [x + 4.5, y - 1.3], z); K.box('paint', F, [0, 9], [-2.6, 0], [0.7, 1.7], '#3b3d40'); K.box('paint', F, [2.6, 6], [-2.5, -0.1], [1.7, 3.3], colour); for (const u of [0.8, 2.4, 6.6, 8.2]) K.box('dark', F, [u - 0.55, u + 0.55], [-2.7, 0.1], [-0.2, 0.95]);
  }
}

export function monza(C, flood, time) {
  const site = new Site(C, flood, PRINTS), { town, blocks, cloths, flags, tents } = site;
  C.scenery.stands.forEach((st, k) => { if (COVERED[k]) covered(C, site, k === 0 || k === 2 ? { ...st, depth: 17.8 } : st, COVERED[k]); else bleachers(C, site.kitAt(st.front[0], st.front[1]), st, MAPPED[k], blocks, cloths, flags); });
  podium(C, site, pits(C, site)); hospitality(C, site); oval(C, site); arches(C, site); kerbs(C, site); overhead(C, site, flood); masts(C, site); grove(C, site, flood);
  TENTS.forEach(([x, y, l, w, deg], k) => { const a = (deg * Math.PI) / 180, u = [Math.cos(a), Math.sin(a)], c = [x - (u[0] * l) / 2 - (u[1] * w) / 2, y - (u[1] * l) / 2 + (u[0] * w) / 2]; marquee(town, frame(c, [c[0] + u[0] * l, c[1] + u[1] * l], C.groundZ(x, y)), l, w, -1.5, tents, k * 5 + 2); });
  const own = C.scenery.buildings.flatMap((b, k) => (b.k === 'pit' || b.name === 'Hospitality Building' ? [k] : [])); small(C, site, { taken: new Set(own) });
  const chunks = site.finish(time); return { group: site.group, chunks, update: (night) => site.update(night) };
}
