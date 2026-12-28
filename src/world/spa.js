// The buildings of Spa-Francorchamps on their mapped spots: the F1 pits, the old endurance pits on the hill down to Eau Rouge, and the grandstands.
// Shapes and colours come from photographs and the satellite picture; heights nobody publishes are judged by eye from the photographs.
import * as THREE from 'three';
import { pitBuilding } from './util.js';
import { frame } from './build.js';
import { PIPE, Site, banner, bleachers, facing, lamps, marquee, r, rail, small, tier } from './stands.js';

const BLUE = '#2a4db0', DARK = '#767e86', PRINTS = [['#111214', '#f2c71b', 'SPA-FRANCORCHAMPS'], ['#b3121c', '#f0eee8', 'FORMULA 1'], ['#e7e5de', '#17181b', 'BELGIAN GRAND PRIX'], ['#f2c71b', '#17181b', 'EAU ROUGE  RAIDILLON'], ['#1c4d34', '#e9e9e6', 'ARDENNES'], ['#17181b', '#e9e9e6', 'CIRCUIT DE SPA-FRANCORCHAMPS'], ['#e2661a', '#f4f2ec', 'ORANJE'], ['#dedcd4', '#a3202a', 'FRANCORCHAMPS 1921']];

/** The covered stands, in the order of the map (scenery.json). The other mapped stands are temporary ones, below. */
export const COVERED = {
  0: { name: 'F1', rows: 21, base: 3.4, rise: 0.46, roof: '#a4473a', rib: '#7d3a30', seat: '#8d9196', full: 0.95, print: 1 }, // the red corrugated roof opposite the pits
  2: { name: 'Raidillon', rows: 20, base: 2.8, rise: 0.5, roof: DARK, rib: '#c9cdd0', seat: '#6d7378', full: 0.96, boxes: true, print: 3 },
  3: { name: 'Endurance', rows: 27, base: 3, rise: 0.47, roof: DARK, rib: '#c9cdd0', seat: '#757b80', full: 0.93, boxes: true, print: 5 } };
const open = (name, blocks, more) => ({ name, base: 1.7, rise: 0.36, seat: 'bucket', tint: BLUE, blocks, skirt: [0, 5], front: 'open', flags: 5, ...more }), roofed = (name, rows, more) => open(name, [[1, rows, 0, 0.92]], { tint: '#9ea3a7', roof: 'sheet', front: 'panel', flags: 3, ...more });
export const MAPPED = { 1: roofed('Rallycross', 24, { skirt: [2, 4] }), 4: { ...open('Terraces', [[0.5, 13, 0, 0.86], [0.5, 12, 0.6, 0.78]]), seat: 'plank', tint: '#a9a69c', base: 0.6, flags: 7, skirt: [1, 6, 2] }, 5: roofed('La Source 1', 18), 6: roofed('La Source 2', 16, { skirt: [3, 1] }) };
/** Stands the map doesn't have, traced on the satellite picture: the front row, walked with the track on the left, in metres. */
export const TRACED = [
  { front: [-113.4, 698.4, -159.5, 754.5], depth: 18, style: open('Kemmel 1', [[0.5, 19, 0, 0.93], [0.5, 19, 0.8, 0.85]]) }, { front: [-64.2, 637.1, -107.1, 691.6], depth: 18, style: open('Kemmel 2', [[0.35, 19, 0, 0.8], [0.65, 19, 0.5, 0.95]], { skirt: [6, 3] }) },
  { front: [-41.4, 608.7, -61.3, 637.5], depth: 14, style: open('Kemmel 3', [[1, 14, 0, 0.88]], { skirt: [4] }) }, { front: [44.8, 554.3, 29.1, 577.8], depth: 18, style: open('Eau Rouge 1', [[1, 19, 0, 0.97]], { tint: '#7b4f63', skirt: [3, 0] }) }, { front: [61.6, 518.7, 45.9, 546.4], depth: 18, style: open('Eau Rouge 2', [[1, 19, 0, 0.98]], { skirt: [6] }) },
  { front: [-493.9, 1031.2, -527.4, 1048], depth: 18, style: open('La Source 3', [[1, 19, 0, 0.94]], { skirt: [0, 6] }) }, { front: [-467.7, 1020.7, -492.3, 1039], depth: 14, style: open('La Source 4', [[1, 15, 0, 0.82]], { skirt: [2] }) },
  { front: [145.7, -745.4, 157.4, -860.9], depth: 13, style: open('Pouhon', [[0.34, 13, 0, 0.9], [0.33, 13, 0.4, 0.96], [0.33, 13, 0, 0.7]], { skirt: [5, 6, 4] }) }, { front: [-251.9, 122.5, -267.1, 170.2], depth: 13, style: open('Blanchimont', [[1, 13, 0, 0.75]], { tint: '#8fb0c4', skirt: [1] }) },
  { front: [-376.7, 507.2, -376.7, 471.6], depth: 11.5, style: roofed('Chicane 1', 12) }, { front: [-373.7, 466.3, -373.7, 436.4], depth: 11.5, style: roofed('Chicane 2', 12, { skirt: [6] }) }];
/** The big tents of the paddock: middle, long side, short side, bearing of the long side in degrees. */
const TENTS = [[-225, 709, 17, 12, -48], [-214.5, 698.6, 17, 12, -48], [-204, 685.5, 16, 12, -48], [-222.4, 680.2, 15, 11, -48], [-180.5, 664.5, 18, 12, -48], [-170, 656.6, 16, 12, -48], [-151.7, 641, 16, 13, -48], [-201.5, 662, 14, 11, -48], [-196.2, 612, 18, 13, -48], [-180.5, 604.3, 16, 12, -48], [-141.2, 483.6, 22, 13, -62], [-122.8, 449.6, 22, 16, -62], [-175.3, 460, 18, 14, -20], [-151.7, 460, 20, 14, -62], [-193.6, 473.2, 17, 14, -20], [-20, 497, 21, 18, -30]];

/** The front of a mapped stand as a straight wall. The map walks it with the track on its left, so outward is away from the track. */
const straight = (C, front) => { const n = front.length, a = [front[0], front[1]], b = [front[n - 2], front[n - 1]], F = frame(a, b, 0); let z = -1e9, low = 1e9; for (let s = 0; s <= F.l; s += 6) { const h = C.groundZ(...F.ground(s, 0)); z = Math.max(z, h); low = Math.min(low, h, C.groundZ(...F.ground(s, 26))); } return { F: frame(a, b, z), low: low - z - 1 }; };

function covered(C, site, st, o) {
  const K = site.kitAt(st.front[0], st.front[1]), { F, low } = straight(C, st.front), l = F.l, deep = Math.min(0.92, (st.depth - 1.6) / o.rows), D = 0.6 + o.rows * deep, top = o.base + o.rows * o.rise, bays = Math.round(l / 9.7), w = l / bays, H = top + (o.boxes ? 7.6 : 5.6);
  for (let s = 0; s < l - 1; s += l / Math.round(l / 20)) { const folk = []; tier(K, F, folk, { s: [s + 0.05, s + l / Math.round(l / 20)], o: 0.6, h: o.base, rows: o.rows, deep, rise: o.rise, gap: w, full: o.full, seat: o.seat }); site.blocks.push(folk); }
  K.box('concrete', F, [0, l], [-0.05, 0.6], [low, o.base + 0.1]); rail(K, F, [0, l], 0.1, o.base + 0.1, false); K.box('concrete', F, [0, l], [D, D + 2.4], [top - 0.3, top]);
  for (let s = 0.6, k = o.print; s < l - 4; s += w * 2, k += 5) banner(site.cloths, (u, q, h) => F.at(u, -0.12 - q * 0.3, h), s, Math.min(l - 0.4, s + w * 2 - 0.5), o.base - 1.5, o.base - 0.05, k % 8, true);
  K.box('ribbed', F, [0, l], [D + 2.4, D + 2.6], [low, H - 1.2], DARK, 'tb'); for (const s of [0, l]) { const q = s ? s - 0.12 : 0.12; K.face('ribbed', [F.at(q, 0, low), F.at(q, D + 2.5, low), F.at(q, D + 2.5, H - 1.4), F.at(q, D * 0.55, top - 0.2), F.at(q, 0, o.base + 0.4)], '#6f757a'); }
  if (o.boxes) { // glass boxes along the back, under the roof
    K.box('concrete', F, [0, l], [D - 0.6, D + 2.4], [top + 2.7, top + 3.05]); K.box('glass', F, [0.4, l - 0.4], [D - 0.2, D - 0.05], [top + 3.05, H - 1.3]); K.box('glass', F, [0.4, l - 0.4], [D + 0.9, D + 1], [top, top + 2.7]); for (let s = 0; s <= l; s += w / 3) K.pipe('paint', F.at(s, D - 0.24, top), F.at(s, D - 0.24, H - 1.2), 0.06, 4, '#d9dcde'); }
  // steel: a column and a cantilevered truss at every bay, the roof laid on top, falling towards the back
  const back = D + 2.2, tip = -2.4, edge = (q) => H + 1.9 * (1 - (q - tip) / (back + 1.4 - tip)); for (let i = 0; i <= bays; i++) {
    const s = Math.min(l - 0.2, Math.max(0.2, i * w)), P = (q, h) => F.at(s, q, h), under = (q) => edge(q) - 0.25 - 1.7 * Math.max(0, (q - tip) / (back - tip)); K.pipe('paint', P(back, low), P(back, edge(back)), 0.24, 6, PIPE); K.pipe('paint', P(D * 0.62, o.base + 0.62 * o.rows * o.rise), P(D * 0.62, under(D * 0.62)), 0.17, 6, PIPE);
    K.pipe('paint', P(tip, edge(tip) - 0.2), P(back, edge(back) - 0.2), 0.12, 5, PIPE); K.pipe('paint', P(tip, under(tip)), P(back, under(back)), 0.1, 5, PIPE); for (let k = 0; k < 7; k++) { const a = tip + ((back - tip) * k) / 7, b = tip + ((back - tip) * (k + 1)) / 7; K.pipe('paint', P(a, edge(a) - 0.2), P(b, under(b)), 0.055, 4, PIPE); K.pipe('paint', P(b, under(b)), P(b, edge(b) - 0.2), 0.055, 4, PIPE); }
    K.face('ribbed', [P(tip, edge(tip) + 0.55), P(back + 1.4, edge(back + 1.4) + 0.55), P(back + 1.4, edge(back + 1.4)), P(tip, edge(tip))], o.rib);
    if (i < bays) { const e = i * w + w; for (const [h, m, c] of [[0.1, 'ribbed', o.roof], [-0.02, 'ribbed', '#7e8286']]) K.face(m, [F.at(i * w, tip, edge(tip) + h), F.at(e, tip, edge(tip) + h), F.at(e, back + 1.4, edge(back + 1.4) + h), F.at(i * w, back + 1.4, edge(back + 1.4) + h)], c); lamps(K, F, [[i * w + w / 2, D * 0.3, edge(D * 0.3) - 0.1, 0.4]]); } }
  K.box('paint', F, [-0.2, l + 0.2], [tip - 0.15, tip], [edge(tip) - 0.4, edge(tip) + 0.6], o.rib);
}

function f1Pits(C, site) {
  const K = site.near, B = pitBuilding(C), L = C.lane, z = Math.max(C.groundZ(...B.ring[0]), ...[...L.boxes].map((s) => L.z[Math.round(s)] - 0.02)), F = L.right > 0 ? frame(B.a, B.b, z) : frame(B.b, B.a, z), l = F.l, D = Math.min(26, B.depth), T1 = 5.7, T2 = 9.5, TOP = 13.2;
  K.box('ribbed', F, [0, l], [9.4, D], [-3, TOP], DARK, 'tb'); for (const s of [0, l - 0.3]) K.box('ribbed', F, [s, s + 0.3], [0, D], [-3, TOP], '#8a9299', 'tb');
  for (const [h, o, set] of [[T1, -3.4, 0.7], [T2, -1.9, 1.8]]) { // two glazed floors behind terraces
    K.box('concrete', F, [0, l], [o, 9.4], [h - 0.05, h + 0.4]); K.box('paint', F, [0, l], [o - 0.08, o], [h - 0.2, h + 0.5], h === T1 ? '#e4e6e6' : DARK); rail(K, F, [0, l], o + 0.12, h + 0.4); K.box('glass', F, [0.4, l - 0.4], [set, set + 0.12], [h + 0.4, h + 3.75]);
    for (let s = 0.5; s < l; s += 2.9) K.box('paint', F, [s - 0.05, s + 0.05], [set - 0.08, set], [h + 0.4, h + 3.75], '#25292d', 'tb'); K.box('paint', F, [0, l], [set - 0.06, set], [h + 2.7, h + 2.8], '#25292d');
    const folk = []; for (let s = 2; s < l - 2; s += 0.8) if (r() < (h === T1 ? 0.5 : 0.35) * (0.4 + Math.abs(Math.sin(s / 17)))) folk.push(new THREE.Matrix4().makeRotationY(facing(F) + (r() - 0.5) * 1.2).setPosition(F.at(s, o + 0.7 + 1.5 * r(), h + 0.87))); site.blocks.push(folk);
  }
  for (let s = 3; s < l; s += 11.6) { K.pipe('paint', F.at(s, -3.2, T1 + 0.4), F.at(s, -3.2, TOP), 0.13, 6, '#c9cdd0'); K.pipe('paint', F.at(s, -3.2, TOP - 1.6), F.at(s, -5.4, TOP), 0.08, 5, '#c9cdd0'); }
  // the white roof, in lengths with a dark gap at each stair tower, which looks out over the paddock behind
  const parts = 6, w = l / parts; for (let k = 0; k < parts; k++) { const a = k * w + (k ? 1.6 : -1), b = (k + 1) * w - (k < parts - 1 ? 1.6 : -1); K.box('paint', F, [a, b], [-6, D + 0.8], [TOP, TOP + 0.35], '#d3d6d8'); K.box('paint', F, [a, b], [-6.1, -6], [TOP - 0.1, TOP + 0.55], '#eceeee'); for (let s = a + 3; s < b; s += 5.8) K.box('ribbed', F, [s, s + 0.25], [-5.8, D], [TOP + 0.35, TOP + 0.6], '#ffffff', 'b'); if (k) { K.box('ribbed', F, [k * w - 1.6, k * w + 1.6], [6, D + 5], [-3, TOP + 1.9], '#8a9299'); K.box('glass', F, [k * w - 1.1, k * w + 1.1], [D + 5, D + 5.08], [1, TOP + 1]); } }
  // the lane climbs 5 m along the building while its floors are level: grey panels close the wedge above the garages, and the wall past the last one at each end, where pit.js leaves plain white
  const ux = (B.b[0] - B.a[0]) / l, uy = (B.b[1] - B.a[1]) / l, spots = [...L.boxes].map((q) => { const g = L.posAt(q, L.garages - L.fastLane), s = (g.x - B.a[0]) * ux + (g.y - B.a[1]) * uy; return { s: L.right > 0 ? s : l - s, h: L.z[Math.round(q)] - z }; }).sort((p, q) => p.s - q.s), first = spots[0].s - B.gap / 2, last = spots[spots.length - 1].s + B.gap / 2, pitch = (last - first) / spots.length;
  const panel = (a, b, low, k) => { if (T1 - 0.2 - low < 0.3) return; K.box('ribbed', F, [a + 0.04, b - 0.04], [-0.08, 0], [low, T1 - 0.2], k % 2 ? '#a9b0b6' : '#99a1a8'); };
  spots.forEach(({ h }, k) => { const a = first + k * pitch; for (let q = 0; q < 3; q++) panel(a + (q * pitch) / 3, a + ((q + 1) * pitch) / 3, h + 5.75, k + q); });
  for (const [a, b, h] of [[0, first, spots[0].h - 0.6], [last, l, spots[spots.length - 1].h - 0.6]]) { const n = Math.max(1, Math.round((b - a) / 4.8)), w = (b - a) / n; for (let k = 0; k < n; k++) { const s = a + k * w; panel(s, s + w, h, k); if (k % 3 === 1) { K.box('dark', F, [s + 0.8, s + 3.8], [-0.11, -0.06], [h, h + 3.9]); K.box('paint', F, [s + 0.7, s + 3.9], [-0.13, -0.05], [h + 3.9, h + 4.1], '#e4e6e6'); } } }
  const dots = []; for (let s = 5; s < l; s += 5.8) dots.push([s, -4.2, TOP - 0.01, 0.13]); lamps(K, F, dots); for (const h of [T1 + 1, T2 + 0.8]) K.box('glass', F, [3, l - 3], [D, D + 0.08], [h, h + 1.8]); for (let s = 5; s < l - 7; s += 9.5) K.box('dark', F, [s, s + 4.4], [D - 0.02, D + 0.06], [-0.5, 3.4]);
}

/** The endurance pits step down the hill garage by garage: concrete piers, a dark steel frame, one long row of windows, railings on the roof. The round tower stands where the row bends. */
function oldPits(C, site) {
  const K = site.near, STEEL = '#596169', D = 11.5;
  for (const [a, b] of [[[-314.2, 850.4], [-235.6, 762.9]], [[-209.3, 729.9], [-120.2, 630.3]]]) {
    const base = frame(a, b, 0), n = Math.round(base.l / 6.1), w = base.l / n;
    for (let k = 0; k < n; k++) {
      const z = C.groundZ(...base.ground((k + 0.5) * w, -2)) - 0.05, F = { ...base, z, at: (s, o, h) => base.at(s, o, h + z) }, s = k * w, e = s + w, shut = r() < 0.3; K.box('concrete', F, [s, s + 0.8], [0, D], [-3, 3.9], '#d9d2c2'); K.box('dark', F, [s + 0.8, e], [D - 2.4, D - 2.2], [-3, 3.9]); K.box('concrete', F, [s, e], [0, D], [-3, 0.04], null, 'b'); K.box('concrete', F, [s, e], [-0.25, D], [3.9, 4.25]);
      if (shut) K.box('ribbed', F, [s + 0.8, e], [0.4, 0.5], [0, 3.3], '#aeb3b6'); else for (let q = 0; q < 2; q++) K.box('paint', F, [s + 1.2 + q * 2.5, s + 3.2 + q * 2.5], [D - 3.1, D - 2.4], [0, 1 + r()], ['#b5202a', '#2c5a9a', '#d9dcde', '#e2a21a', '#3a3f45'][Math.floor(r() * 5)]); K.box('paint', F, [s + 0.8, e], [-0.06, 0.1], [3.3, 3.9], k % 4 ? '#eef0ef' : '#d8b11c');
      K.box('ribbed', F, [s, e], [0, 0.2], [4.25, 5], STEEL); K.box('glass', F, [s, e], [0.08, 0.18], [5, 7.4]); for (const q of [0, 1 / 3, 2 / 3]) K.box('paint', F, [s + q * w - (q ? 0.05 : 0.14), s + q * w + (q ? 0.05 : 0.14)], [-0.12, 0.08], [q ? 5 : 0, 7.4], STEEL, 'tb'); K.box('paint', F, [s, e], [-0.04, 0.08], [6.5, 6.58], STEEL);
      K.box('ribbed', F, [s, e], [D - 0.2, D], [-3, 7.4], '#757b80'); K.box('ribbed', F, [s, e], [-1.1, D + 0.4], [7.4, 7.85], '#9aa1a7'); const P = (t, h) => F.at(t, -0.9, h); for (const h of [8.4, 8.95]) K.pipe('paint', P(s, h), P(e, h), 0.035, 4, STEEL); K.pipe('paint', P(s, 7.8), P(s, 9), 0.05, 4, STEEL); K.pipe('paint', P(s, 7.9), P(e, 8.95), 0.025, 4, STEEL); K.pipe('paint', P(e, 7.9), P(s, 8.95), 0.025, 4, STEEL);
      if (!k || k === n - 1) { const t = k ? e : s; K.box('concrete', F, [t - 0.2, t + 0.2], [0, D], [-3, 7.6], '#cfc8b8'); }
    }
  }
  const x = -221.5, y = 746, z = C.groundZ(x, y), at = (h) => new THREE.Vector3(x, z + h, -y); K.pipe('white', at(-2), at(9), 5, 10); K.pipe('glass', at(9), at(11.9), 5.4, 10); K.pipe('ribbed', at(8.6), at(9.1), 5.7, 10, STEEL); K.pipe('ribbed', at(11.9), at(12.4), 6.1, 10, STEEL); K.pipe('ribbed', at(12.4), at(13.4), 6.1, 10, STEEL, 0.4); K.pipe('steel', at(13), at(19), 0.07);
}

/** The restaurant at the foot of Eau Rouge follows its mapped outline: one low glass front under a deep flat roof. */
function lounge(C, K, P) {
  const ring = P.map((p) => [...p]), z = Math.max(...ring.map((p) => C.groundZ(...p))), turn = ring.reduce((a, [x, y], i) => { const [p, q] = ring[(i + 1) % ring.length]; return a + x * q - p * y; }, 0); if (turn > 0) ring.reverse();
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], e = Math.hypot(q[0] - p[0], q[1] - p[1]); if (e < 0.05) return; const F = frame(q, p, z); K.box('stone', F, [0, e], [-0.3, 0], [-4, 0.7]); K.box('glass', F, [0, e], [-0.25, -0.1], [0.7, 3.7]); K.box('paint', F, [-0.6, e + 0.6], [-0.4, 1.1], [3.7, 4.3], '#5d646b'); for (let s = 0; s < e; s += 2.6) K.box('paint', F, [s, s + 0.12], [-0.12, 0], [0.7, 3.7], '#3a3f45'); });
  for (const t of THREE.ShapeUtils.triangulateShape(ring.map((p) => new THREE.Vector2(...p)), [])) K.face('ribbed', t.map((i) => new THREE.Vector3(ring[i][0], z + 4.25, -ring[i][1])), '#a7adb2');
}
const windowAt = (K, F, s, o, h) => { K.box('glass', F, [s, s + 1.3], o, [h, h + 1.5]); K.box('paint', F, [s - 0.1, s + 1.4], [o[0] - 0.02, o[1] + 0.02], [h - 0.12, h], '#3a3f45'); };

export function spa(C, flood, time) {
  const site = new Site(C, flood, PRINTS), { town, blocks, cloths, flags, tents } = site, put = (st, style) => bleachers(C, site.kitAt(st.front[0], st.front[1]), st, style, blocks, cloths, flags);
  C.scenery.stands.forEach((st, k) => {
    if (COVERED[k]) return covered(C, site, st, COVERED[k]); if (k !== 1) return put(st, MAPPED[k]);
    const F = straight(C, st.front).F, d = st.depth; put({ ...st, front: [...F.ground(F.l, d), ...F.ground(0, d)] }, MAPPED[1]); // this one looks the other way, into the rallycross arena
  });
  for (const st of TRACED) put(st, st.style); f1Pits(C, site); oldPits(C, site);
  TENTS.forEach(([x, y, l, w, deg], k) => { const a = (deg * Math.PI) / 180, u = [Math.cos(a), Math.sin(a)], c = [x - (u[0] * l) / 2 - (u[1] * w) / 2, y - (u[1] * l) / 2 + (u[0] * w) / 2], F = frame(c, [c[0] + u[0] * l, c[1] + u[1] * l], C.groundZ(x, y)); marquee(town, F, l, w, -2.5, tents, k * 7 + 1); });
  const pits = C.scenery.buildings.findIndex((b) => b.k === 'pit'), old = C.scenery.buildings.reduce((best, b, k, all) => (k !== pits && b.p.length > (all[best]?.p.length ?? 0) ? k : best), -1);
  // the hotel beside Eau Rouge: white walls, rows of dark windows, a slate roof
  const lounges = C.scenery.buildings.findIndex((b) => b.name === "Salons de l'Eau Rouge"), special = (k, { F, l, w, gable, P }) => {
    if (k === lounges) { lounge(C, town, P); return true; } const [x, y] = F.ground(l / 2, w / 2); if (Math.hypot(x + 125, y - 565) > 65) return false; const floors = l * w > 400 ? 3 : 2, eave = floors * 3.1; gable('shingle', 'white', eave, Math.min(5, w * 0.24), 0.6, '#6f757c', '#f4f1ea');
    for (let q = 0; q < floors; q++) for (const o of [[-0.05, 0.02], [w - 0.02, w + 0.05]]) for (let s = 1.4; s < l - 1.6; s += 3.1) windowAt(town, F, s, o, 0.9 + q * 3.1); return true;
  };
  small(C, town, { taken: new Set([pits, old]), special });
  const chunks = site.finish(time); return { group: site.group, chunks, update: (night) => site.update(night) };
}
