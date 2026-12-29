// The buildings of the Autodromo Nazionale Monza on their mapped spots: the pits with their ribbed white roof, the podium over the lane, the old stands of the start straight, the banked oval and the arched footbridges.
// Positions are measured on the satellite picture; heights nobody publishes are judged by eye from photographs.
import * as THREE from 'three';
import { pitBuilding } from './util.js';
import { frame } from './build.js';
import { PIPE, Site, banner, bleachers, covered, facing, lamps, marquee, r, rail, small, straight } from './stands.js';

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

export function monza(C, flood, time) {
  const site = new Site(C, flood, PRINTS), { town, blocks, cloths, flags, tents } = site;
  C.scenery.stands.forEach((st, k) => { if (COVERED[k]) covered(C, site, k === 0 || k === 2 ? { ...st, depth: 17.8 } : st, COVERED[k]); else bleachers(C, site.kitAt(st.front[0], st.front[1]), st, MAPPED[k], blocks, cloths, flags); });
  podium(C, site, pits(C, site)); hospitality(C, site); oval(C, site); arches(C, site);
  TENTS.forEach(([x, y, l, w, deg], k) => { const a = (deg * Math.PI) / 180, u = [Math.cos(a), Math.sin(a)], c = [x - (u[0] * l) / 2 - (u[1] * w) / 2, y - (u[1] * l) / 2 + (u[0] * w) / 2]; marquee(town, frame(c, [c[0] + u[0] * l, c[1] + u[1] * l], C.groundZ(x, y)), l, w, -1.5, tents, k * 5 + 2); });
  const own = C.scenery.buildings.flatMap((b, k) => (b.k === 'pit' || b.name === 'Hospitality Building' ? [k] : [])); small(C, site, { taken: new Set(own) });
  const chunks = site.finish(time); return { group: site.group, chunks, update: (night) => site.update(night) };
}
