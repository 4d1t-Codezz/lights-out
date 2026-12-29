// Yas Marina, Abu Dhabi: five permanent grandstands and the pit building, all under white tent roofs on masts, and what stands round the harbour.
// Real, measured on the satellite picture: where everything stands, the number and width of the roof bays, the round stepped terraces at the ends of four stands.
// Judged by eye: heights, the number of rows, the colours of seats and walls, and how full each stand is.
import * as THREE from 'three';
import { flooded, geometry, patch, pitBuilding, rng, sunThrough } from './util.js';
import { along, frame } from './build.js';
import { glowing } from './neon.js';
import { seatLine } from './seating.js';
import { PIPE, Site, banner, facing, lamps, rail } from './stands.js';

const r = rng(243), V = (x, y, z) => new THREE.Vector3(x, y, z), SAND = '#d8cbb2', CREAM = '#ece5d6', DEEP = 0.86;
const PRINTS = [['#0b3b6e', '#f2f0ea', 'YAS MARINA CIRCUIT'], ['#c40d1a', '#f4f2ec', 'FORMULA 1'], ['#e9e7e1', '#0b3b6e', 'ABU DHABI GRAND PRIX'], ['#0f7f8c', '#f2f0ea', 'YAS ISLAND'], ['#14171c', '#e9e7e1', 'ABU DHABI'], ['#0a6b3d', '#f2f0ea', 'UNITED ARAB EMIRATES'], ['#3b2a6b', '#f2f0ea', 'TWILIGHT RACE'], ['#d8c08a', '#2a2118', 'YAS MARINA']];

/** The five mapped stands, by their number in scenery.json. trim: metres at each end without a roof; caps: radius of the round terrace at the start and at the end (0: none). */
export const STANDS = {
  0: { name: 'Marina', rows: 20, base: 3.4, rise: 0.47, bays: 17, trim: [2, 3], caps: [0, 0], seats: ['#c9ced2', '#2b6ca3'], stripe: 3, full: 0.96, prints: [2, 0], clad: '#cfc6b4', peak: 8.6 },
  1: { name: 'South', rows: 19, base: 2.8, rise: 0.5, bays: 11, trim: [0, 14], caps: [0, 12], seats: ['#1f5fae', '#16406f'], stripe: 2, full: 0.9, prints: [3, 1], clad: '#d8cbb2', peak: 10.5 },
  2: { name: 'West', rows: 18, base: 3, rise: 0.48, bays: 14, trim: [12, 13], caps: [11, 12], seats: ['#2f7f95', '#d9dcdc'], stripe: 5, full: 0.93, prints: [0, 4, 2], clad: '#c4b9a4', peak: 10 },
  3: { name: 'North', rows: 21, base: 2.6, rise: 0.46, bays: 21, trim: [13, 13], caps: [12, 12], seats: ['#d5d8d9', '#8e979d'], stripe: 7, full: 0.87, prints: [1, 3, 5], clad: '#e0d8c8', peak: 9.4 },
  4: { name: 'Main', rows: 23, base: 3.6, rise: 0.5, bays: 17, trim: [12, 12], caps: [11, 11], seats: ['#1d4f8f', '#c9ced2'], stripe: 9, full: 0.98, prints: [2, 1, 0], clad: '#d3c7b0', peak: 10, boxes: true } };
/** How far a stand of n rows reaches back from its front line, without the feet of the roof. */
export const reach = (o) => 4 + o.rows * DEEP + 3;

const curve = (keys, v) => { let k = 1; while (k < keys.length - 1 && keys[k][0] < v) k++; const [a, p] = keys[k - 1], [b, q] = keys[k], t = Math.min(1, Math.max(0, (v - a) / (b - a))), s = t * t * (3 - 2 * t); return p + (q - p) * (0.5 * t + 0.5 * s); };
/** A tent roof along a line: every bay is a sheet pushed up by one mast in its middle and tied down along both seams, so its front runs out into points and its back opens in arches. Returns its height at bay coordinate u, depth v. */
function tent(site, P, { from, to, bays, front, back, seam, mid }) {
  const pos = [], idx = [], uv = [], col = [], J = 12, sub = 10, N = bays * sub, shape = (u, v) => { const c = Math.abs(2 * u - 1), x = 1 - c, S = curve(seam, v), g = x ** (1 + 0.9 * Math.exp(-(((v - 0.5) / 0.2) ** 2))); return [front[1] + (front[0] - front[1]) * c ** 1.7 + v * (back[1] + (back[0] - back[1]) * c ** 2 - front[1] - (front[0] - front[1]) * c ** 1.7), S + (curve(mid, v) - S) * g, c]; };
  for (let i = 0; i <= N; i++) { const p = along(P, from + ((to - from) * i) / N), u = (i % sub) / sub; for (let j = 0; j <= J; j++) { const v = j / J, [o, h, c] = shape(u, v), k = 0.93 - 0.13 * c ** 6 - 0.05 * v + 0.05 * r(); pos.push(p.x + p.nx * o, p.z0 + h, -(p.y + p.ny * o)); uv.push(i / sub, v); col.push(k, k * 0.985, k * 0.95); if (i && j) { const b = i * (J + 1) + j, a = b - J - 1; idx.push(a - 1, b - 1, a, a, b - 1, b); } } }
  site.mesh(geometry(pos, idx, { uv: [uv, 2], color: [col, 3] }), site.M.sail); return shape;
}
/** The flag of the Emirates on a pole, held out by the evening breeze. */
function flag(K, at, tall, w) {
  const n = 6, d = 0.5 + 0.5 * r(), P = (s, h) => at.clone().add(V(s * 0.86, tall - h - s * s * 0.03 * d, s * 0.5 + 0.35 * Math.sin(s * 2.1 + d * 9))), h = w / 2; K.pipe('paint', at, at.clone().add(V(0, tall + 0.2, 0)), 0.05, 5, PIPE);
  for (let k = 0; k < n; k++) { const a = (k * w) / n, b = ((k + 1) * w) / n; if (k * 4 < n) { K.face('cloth', [P(a, h), P(b, h), P(b, 0), P(a, 0)], '#b5121b'); continue; } ['#0a7a43', '#efeee9', '#17181a'].forEach((c, q) => K.face('cloth', [P(a, (h * (q + 1)) / 3), P(b, (h * (q + 1)) / 3), P(b, (h * q) / 3), P(a, (h * q) / 3)], c)); }
}

/** One of the five permanent stands: concrete rows with coloured seats, tunnels through them, a clad back, and the tent roof. */
function stand(C, site, st, o) {
  const P = seatLine(st.front, 34), z0 = Math.max(...P.map((p) => C.groundZ(p.x, p.y))) - 0.05, L = P[P.length - 1].s; for (const p of P) p.z0 = z0;
  const put = (s, q, h) => { const p = along(P, Math.max(0, Math.min(L, s))); return V(p.x + p.nx * q, z0 + h, -(p.y + p.ny * q)); }, face = (s) => { const p = along(P, s); return Math.atan2(-p.nx, p.ny); }, S0 = o.trim[0], S1 = L - o.trim[1], w = (S1 - S0) / o.bays, F0 = 4, D = reach(o), top = o.base + o.rows * o.rise, low = -2.5, tint = o.seats.map((c) => new THREE.Color(c));
  for (let k = 0; k < o.bays; k++) for (let half = 0; half < 2; half++) {
    const a = S0 + (k + half / 2) * w, b = a + w / 2, m = along(P, (a + b) / 2), K = site.kitAt(m.x, m.y), Q = { at: (t, q, h) => put(a + (b - a) * t, q, h) }, folk = [], hole = half === 0 ? b : a, busy = o.full * (r() < 0.12 ? 0.55 : 0.82 + 0.2 * r()), block = (k * 2 + half) % o.stripe === 0 ? 1 : 0;
    K.face('concrete', [put(a, 0, low), put(b, 0, low), put(b, 0, o.base + 0.95), put(a, 0, o.base + 0.95)], '#c9c4b8'); K.face('concrete', [put(a, 0, o.base + 0.95), put(b, 0, o.base + 0.95), put(b, 0.25, o.base + 0.95), put(a, 0.25, o.base + 0.95)]); K.face('concrete', [put(b, 0.25, o.base), put(a, 0.25, o.base), put(a, 0.25, o.base + 0.95), put(b, 0.25, o.base + 0.95)]); K.face('concrete', [put(a, 0.25, o.base), put(b, 0.25, o.base), put(b, F0, o.base), put(a, F0, o.base)], '#b9b4a9');
    for (let q = 0; q < o.rows; q++) {
      const e = F0 + q * DEEP, h = o.base + (q + 1) * o.rise, gate = q > 6 && q < 11 && w > 13; K.face('concrete', [put(a, e, h - o.rise), put(b, e, h - o.rise), put(b, e, h), put(a, e, h)], '#aaa69c'); K.face('concrete', [put(a, e, h), put(b, e, h), put(b, e + DEEP, h), put(a, e + DEEP, h)], '#bcb7ac');
      const s0 = a + 0.65 + (gate && hole === a ? 1.3 : 0), s1 = b - 0.65 - (gate && hole === b ? 1.3 : 0), c = tint[block ^ (q === 0 || q === o.rows - 1 ? 1 : 0)].clone().multiplyScalar(0.84 + 0.22 * r()); K.face('chairs', [put(s0, e + 0.36, h + 0.42), put(s1, e + 0.36, h + 0.42), put(s1, e + 0.74, h + 0.4), put(s0, e + 0.74, h + 0.4)], c); K.face('chairs', [put(s0, e + 0.74, h + 0.4), put(s1, e + 0.74, h + 0.4), put(s1, e + 0.83, h + 0.82), put(s0, e + 0.83, h + 0.82)], c);
      for (let s = s0 + 0.28; s < s1 - 0.2; s += 0.55) if (r() < busy * (q < 2 ? 0.75 : 1)) folk.push(new THREE.Matrix4().makeRotationY(face(s) + (r() - 0.5) * 0.4).setPosition(put(s, e + 0.52, h + 0.42)));
    }
    if (w > 13 && half === 0) { const e = F0 + 7 * DEEP, h = o.base + 7 * o.rise, G = { at: (s, q, u) => put(b + s, e + q, h + u) }; K.box('concrete', G, [-1.25, 1.25], [0.02, 4 * DEEP], [0, 2.5], '#c4beb1', 'b'); K.box('dark', G, [-0.95, 0.95], [-0.03, 0.1], [0, 2.15]); }
    const back = D - 0.2; K.face('concrete', [put(a, F0 + o.rows * DEEP, top), put(b, F0 + o.rows * DEEP, top), put(b, back, top), put(a, back, top)]); K.face('ribbed', [put(b, back, 3.4), put(a, back, 3.4), put(a, back, top + 1.1), put(b, back, top + 1.1)], o.clad); K.face('ribbed', [put(a, back - 0.05, top), put(b, back - 0.05, top), put(b, back - 0.05, top + 1.1), put(a, back - 0.05, top + 1.1)], o.clad); // the back: panels over an open passage with doors and kiosks
    K.face('white', [put(b, back - 2.2, low), put(a, back - 2.2, low), put(a, back - 2.2, 3.5), put(b, back - 2.2, 3.5)], SAND); K.face('dark', [put(b - 1.2, back - 2.14, 0), put(a + 2, back - 2.14, 0), put(a + 2, back - 2.14, 2.6), put(b - 1.2, back - 2.14, 2.6)]); K.box('lamp', Q, [0.42, 0.58], [back - 1.2, back - 1], [3.3, 3.36]);
    if (o.boxes) { K.box('glass', Q, [0.02, 0.98], [back - 2.4, back - 2.3], [top, top + 2.7]); K.box('concrete', Q, [0, 1], [back - 3.2, back], [top + 2.7, top + 3], CREAM); }
    const n = o.prints; if (r() > 0.08) banner(site.cloths, (u, q, h) => put(u, -0.06 - q * 0.25, h), a + 0.15, b - 0.15, o.base - 0.75, o.base + 0.85, n[(k * 2 + half) % n.length], true); site.blocks.push(folk);
    for (let q = 0; q < 2; q++) if (r() < 0.5) { const s = a + 0.5 + r() * (b - a - 2.5); site.flags.push({ at: put(s, -0.12, o.base + 1), yaw: face(s), w: 1.2 + 0.5 * r(), h: 0.8 + 0.2 * r(), hang: true, kind: 4 + Math.floor(r() * 8) }); }
  }
  // both ends: walls that follow the rows, and the round terrace
  for (const [s, e, R] of [[S0, -1, o.caps[0]], [S1, 1, o.caps[1]]]) {
    const p = along(P, s), K = site.kitAt(p.x, p.y), D1 = D - 0.2; K.face('concrete', [put(s, 0, low), put(s, D1, low), put(s, D1, top + 1.1), put(s, F0 + o.rows * DEEP, top + 1), put(s, F0, o.base + 1), put(s, 0, o.base + 0.95)], '#c6bfb0'); if (!R) continue;
    const mid = R + 1.4, tx = -p.ny * -e, ty = p.nx * -e, at = (a, q, h) => { const u = Math.cos(a) * q, v = mid + Math.sin(a) * q; return V(p.x + tx * u + p.nx * v, z0 + h, -(p.y + ty * u + p.ny * v)); }, n = 6, hi = o.base + 3.6, folk = [], M = 14;
    for (let k = 0; k < n; k++) { const q0 = (R * k) / n, q1 = (R * (k + 1)) / n, h = hi - k * 0.62; for (let i = 0; i < M; i++) { const a = -Math.PI / 2 + (i * Math.PI) / M, b = a + Math.PI / M, T = e > 0 ? [a, b] : [b, a]; K.face('concrete', [at(T[0], q0, h), at(T[0], q1, h), at(T[1], q1, h), at(T[1], q0, h)], k % 2 ? '#c9c3b6' : '#bdb7aa'); K.face('concrete', [at(T[0], q1, k === n - 1 ? low : h - 0.62), at(T[1], q1, k === n - 1 ? low : h - 0.62), at(T[1], q1, h), at(T[0], q1, h)], '#b3ada0'); if (k === n - 1) { K.pipe('steel', at(a, q1 - 0.1, h + 1.05), at(b, q1 - 0.1, h + 1.05), 0.035, 4); K.pipe('steel', at(a, q1 - 0.1, h), at(a, q1 - 0.1, h + 1.05), 0.03, 4); } if (k > 0 && r() < 0.8) for (let t = 0; t < 1; t += 0.7 / (q0 + 0.5)) if (r() < 0.45) { const g = a + (b - a) * t, x = at(g, q0 + 0.9, h + 0.47), y = at(g, q0 + 2, h); folk.push(new THREE.Matrix4().makeRotationY(Math.atan2(y.x - x.x, y.z - x.z)).setPosition(x)); } } }
    site.blocks.push(folk);
  }
  // the roof, and the steel that holds it
  const oB = D + 6.5, shape = tent(site, P, { from: S0, to: S1, bays: o.bays, front: [-2.4, 0.4], back: [oB, D + 2.6], seam: [[0, top + 6.6], [0.25, top + 5.2], [0.6, top + 5], [0.82, top + 3.4], [1, 5.5]], mid: [[0, top + 4.2], [0.28, top + 6.4], [0.5, top + o.peak], [0.74, top + 5.4], [1, top + 2.4]] });
  for (let k = 0; k <= o.bays; k++) {
    const s = S0 + k * w, p = along(P, s), K = site.kitAt(p.x, p.y), on = (v, d = -0.12) => { const [q, h] = shape(0, v); return put(s, q, h + d); }; for (let j = 0; j < 8; j++) K.pipe('paint', on(j / 8), on((j + 1) / 8), 0.13, 5, PIPE);
    const f = F0 + o.rows * DEEP * 0.62, h = o.base + 0.62 * o.rows * o.rise; K.pipe('paint', put(s, f, h), on(0.06), 0.2, 7, PIPE, 0.11); K.pipe('paint', put(s, f, h), on(0.52), 0.17, 6, PIPE); K.pipe('paint', put(s, D + 0.6, low), on(0.8), 0.24, 7, PIPE); K.pipe('paint', put(s, oB + 0.6, low), on(1), 0.2, 6, PIPE); K.pipe('steel', on(1), put(s, oB + 3.2, -0.6), 0.04, 4);
    lamps(K, { at: (q, e, u) => put(s + q, e, u) }, [[0, shape(0, 0.2)[0], shape(0, 0.2)[1] - 0.5, 0.3], [0, shape(0, 0.55)[0], shape(0, 0.55)[1] - 0.5, 0.3]]); if (k === o.bays) continue;
    const t = s + w / 2, c = shape(0.5, 0.5), g = Math.min(o.rows, Math.max(0, (c[0] - F0) / DEEP)); K.pipe('paint', put(t, c[0], o.base + g * o.rise), put(t, c[0], c[1] + 1.1), 0.15, 6, PIPE, 0.09); if ((k + st.len) % 4 < 1) flag(K, put(t, c[0], c[1] + 1), 3.4, 2.6);
  }
}

/** The pit building: garages (pit.js draws those), a floor of glass suites behind a balcony, an open deck under the tent roof, and stair towers down to the paddock. */
function pits(C, site) {
  const K = site.near, B = pitBuilding(C), L = C.lane, z = Math.max(...[...L.boxes].map((s) => L.z[Math.round(s)] - 0.02)), F = L.right > 0 ? frame(B.a, B.b, z) : frame(B.b, B.a, z), l = F.l, D = Math.min(23, B.depth), T1 = 5.7, T2 = 10.3, bays = 20, w = l / bays, folk = [];
  K.box('concrete', F, [0, l], [9.2, D], [-2, T2], SAND, 'tb'); for (const s of [0, l - 0.35]) K.box('concrete', F, [s, s + 0.35], [0, D], [-2, T2 + 1.1], SAND);
  K.box('concrete', F, [0, l], [-3.4, 9.4], [T1 - 0.05, T1 + 0.35], CREAM); K.box('paint', F, [0, l], [-3.55, -3.4], [T1 - 0.55, T1 + 0.5], '#f1efe9'); K.box('concrete', F, [0, l], [-2.2, D + 1.2], [T2 - 0.25, T2 + 0.15], CREAM); K.box('paint', F, [0, l], [-2.35, -2.2], [T2 - 0.6, T2 + 0.3], '#f1efe9'); K.box('glass', F, [0.4, l - 0.4], [1.1, 1.2], [T1 + 0.35, T2 - 0.25]); rail(K, F, [0, l], -3.3, T1 + 0.35); rail(K, F, [0, l], -2, T2 + 0.15); rail(K, F, [0, l], D + 1, T2 + 0.15);
  for (let k = 0; k <= bays * 3; k++) K.box('paint', F, [(k * w) / 3 - 0.07, (k * w) / 3 + 0.07], [0.9, 1.12], [T1 + 0.35, T2 - 0.25], '#e9e6de', 'tb');
  for (let k = 0; k < bays; k++) { // bars and lounges on the open deck, each bay furnished its own way
    const a = k * w, kind = (k * 7 + 3) % 4; if (kind < 2) { K.box('white', F, [a + 2.5, a + w - 2.5], [9, 16], [T2 + 0.15, T2 + 3], kind ? '#e6dfd0' : SAND); K.box('glass', F, [a + 3, a + w - 3], [8.9, 9], [T2 + 0.5, T2 + 2.6]); } else for (let q = 0; q < 5; q++) K.box('wood', F, [a + 1.5 + q * 3, a + 2.6 + q * 3], [6.5, 7.6], [T2 + 0.15, T2 + 0.95], '#8a6a48', 'b');
    for (let s = a + 0.4; s < a + w; s += 0.66) { if (r() < 0.62 * (0.4 + Math.abs(Math.sin(s / 17)))) folk.push(new THREE.Matrix4().makeRotationY(facing(F) + (r() - 0.5) * 0.9).setPosition(F.at(s, -1.6 + 3 * r() ** 2, T2 + 0.62))); if (r() < 0.38) folk.push(new THREE.Matrix4().makeRotationY(facing(F) + (r() - 0.5) * 1.2).setPosition(F.at(s, -2.9 + 2.6 * r() ** 2, T1 + 0.82))); }
    lamps(K, F, [[a + w / 2, -1.2, T2 - 0.27, 0.22], [a + w / 4, 5, T2 + 4.4, 0.25]]); K.pipe('steel', F.at(a + w / 4, 5, T2 + 4.4), F.at(a + w / 4, 5, T2 + 6), 0.03, 4);
  }
  const step = Math.ceil(folk.length / 4); for (let k = 0; k < 4; k++) site.blocks.push(folk.slice(k * step, (k + 1) * step).filter(Boolean));
  // the paddock side: a colonnade, strips of windows, and a stair tower at every notch the map shows
  for (let s = 3; s < l - 4; s += 7.2) { K.box('dark', F, [s, s + 4.6], [D - 0.02, D + 0.05], [-0.4, 3.4]); K.box('glass', F, [s, s + 5.4], [D, D + 0.06], [T1 + 0.9, T1 + 2.9]); K.box('white', F, [s - 1.1, s - 0.5], [D + 0.4, D + 1], [-2, T2 - 0.2], CREAM, 'tb'); }
  const o = F.ground(0, 0), sOf = (x, y) => (x - o[0]) * F.ux + (y - o[1]) * F.uy; for (const [x, y, wide] of STAIRS) { const s = sOf(x, y); K.box('white', F, [s - wide / 2, s + wide / 2], [D, D + 6.6], [-2, T2 + 2.9], CREAM); K.box('white', F, [s - wide / 2 - 0.3, s + wide / 2 + 0.3], [D - 0.4, D + 7], [T2 + 2.9, T2 + 3.3], '#f4f1ea'); K.box('glass', F, [s - wide / 2 + 0.8, s + wide / 2 - 0.8], [D + 6.6, D + 6.66], [0.2, T2 + 2]); }
  // the roof reaches out over the pit lane
  const n = [F.ground(0, 1)[0] - o[0], F.ground(0, 1)[1] - o[1]], P = [0, l].map((s) => { const [x, y] = F.ground(s, 0); return { x, y, nx: n[0], ny: n[1], s, z0: z }; }), E = T2 + 6.6, shape = tent(site, P, { from: -1.5, to: l + 1.5, bays, front: [-7.5, -4.6], back: [D + 5, D + 2.4], seam: [[0, E + 1.4], [0.25, E], [0.7, E - 1], [1, E - 4.6]], mid: [[0, E - 1], [0.26, E + 1.4], [0.5, E + 5.2], [0.75, E + 1], [1, E - 2.2]] });
  for (let k = 0; k <= bays; k++) { const s = Math.min(l - 0.2, Math.max(0.2, -1.5 + (k * (l + 3)) / bays)), on = (v) => { const [q, h] = shape(0, v); return F.at(s, q, h - 0.12); }; for (let j = 0; j < 7; j++) K.pipe('paint', on(j / 7), on((j + 1) / 7), 0.12, 5, PIPE); K.pipe('paint', F.at(s, 2.4, T2), on(0.05), 0.18, 7, PIPE, 0.1); K.pipe('paint', F.at(s, 2.4, T2), on(0.4), 0.16, 6, PIPE); K.pipe('paint', F.at(s, D + 1, -2), on(0.9), 0.2, 6, PIPE); if (k < bays) { const t = s + w / 2, c = shape(0.5, 0.5); K.pipe('paint', F.at(t, c[0], T2), F.at(t, c[0], c[1] + 1), 0.14, 6, PIPE, 0.08); if (k % 5 === 2) flag(K, F.at(t, c[0], c[1] + 0.9), 3.6, 3); } }
}
/** Where stair towers stand behind the pits (notches in the mapped outline): x, y, width. */
export const STAIRS = [[-102, -37, 6], [-91, -34, 6], [-75, -33, 6.5], [-35, -27, 6.5], [5.5, -21, 6.5], [54, -14, 10], [96, -8, 6.5], [137, -2, 6], [179, 4, 13]];

export function build(C, flood, time) {
  const site = new Site(C, flood, PRINTS), drawn = new Map(), B = C.scenery.buildings;
  const sail = flooded(sunThrough(glowing({ color: 0xf6f2e8, roughness: 0.75, emissive: 0xfff0dc }), 0.3, [1, 0.98, 0.93]), flood, 0.35), chairs = flooded(patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide }), 'chairs', { vertHead: 'varying vec2 vChair;', vert: { begin_vertex: '@\nvChair = uv;' }, fragHead: 'varying vec2 vChair;', frag: { color_fragment: '@\n{ float w = fwidth(vChair.x) / 0.55 + 0.001, x = abs(fract(vChair.x / 0.55) - 0.5); diffuseColor.rgb *= mix(1.0, 0.25, smoothstep(0.42 - w, 0.42 + w, x) * (1.0 - smoothstep(0.2, 0.6, w))); }' } }), flood, 0.3); /* a gap between every two chairs */ Object.assign(site.M, { sail, chairs });
  C.scenery.stands.forEach((st, k) => stand(C, site, st, STANDS[k])); pits(C, site); drawn.set(B.find((b) => b.k === 'pit'), 'all');
  const chunks = site.finish(time); return { group: site.group, chunks, draws: (b) => drawn.get(b), update(night) { site.update(night); sail.emissiveIntensity = 0.2 * night; } };
}
