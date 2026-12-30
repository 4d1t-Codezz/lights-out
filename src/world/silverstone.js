// The buildings of Silverstone on their mapped spots: the Wing with its sawtooth roof of angled blades, the hotel opposite and the glass bridge between them, the old National pits, and every grandstand.
// Real: places, outlines and most heights (OpenStreetMap, satellite picture), which stands have a roof (Silverstone's own list for 2026), the Wing's sawtooth roof up to 30 m, its solar panels, the podium at its pit entry end, the hotel's five floors with balconies over the track.
// Guessed, by eye or from general knowledge: the exact slope of each blade, colours of facades, seats under the roofs, the number of rows, and where tents, big screens, small camping tents and motorhomes stand on race day; the look of the lodges, the Porsche centre and the Aston Martin factory. Abbey A and Vale are on the satellite picture but not among the map's stands.
import * as THREE from 'three';
import { NOISE, canvasTexture, flooded, geometry, patch, pitBuilding, sunThrough } from './util.js';
import { along, frame } from './build.js';
import { seatLine } from './seating.js';
import { outsideLane } from '../sim/pit.js';
import { wettable } from './wet.js';
import { PIPE, Site, banner, facing, hash, lamps, marquee, r, rail, small } from './stands.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), WHITE = '#eceeed', CHAR = '#33383e';
const PRINTS = [['#14203f', '#f0eee8', 'SILVERSTONE'], ['#b3121c', '#f0eee8', 'BRITISH GRAND PRIX'], ['#e7e5de', '#14203f', 'THE HOME OF BRITISH MOTOR RACING'], ['#c4161f', '#f4f2ec', 'FORMULA 1'], ['#17181b', '#e9e9e6', 'COPSE  MAGGOTTS  BECKETTS'], ['#e06a12', '#17181b', 'STOWE'], ['#1d4f8f', '#f0eee8', 'SILVERSTONE 1948'], ['#dedcd4', '#a3202a', 'HANGAR STRAIGHT']];

/** Tinted glass that mirrors the sky, with floors and rooms that light up after dark; the shared glass turns black over areas this large. */
function facade(flood) {
  const m = new THREE.MeshStandardMaterial({ color: 0x6d8794, roughness: 0.1, metalness: 0.82, emissive: 0xffdcae, emissiveIntensity: 0, side: THREE.DoubleSide, vertexColors: true });
  patch(m, 'sky glass', { vertHead: 'varying vec2 vPane;', vert: { begin_vertex: '@\nvPane = uv;' }, fragHead: `varying vec2 vPane; ${NOISE}`, frag: {
    color_fragment: '@\n{ vec2 c = floor(vPane / vec2(1.4, 2.35)); diffuseColor.rgb *= 0.62 + 0.38 * nHash(c); vec2 g = abs(fract(vPane / vec2(1.4, 2.35)) - 0.5), f = fwidth(vPane / vec2(1.4, 2.35)) + 0.004; float line = max(smoothstep(0.48 - f.x, 0.485 + f.x, g.x) * min(1.0, 0.05 / f.x), smoothstep(0.47 - f.y, 0.48 + f.y, g.y) * min(1.0, 0.08 / f.y)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42), 0.8 * line); }',
    emissivemap_fragment: 'totalEmissiveRadiance *= (0.18 + 0.5 * nHash(floor(vPane / vec2(2.8, 2.35)) + 3.7)) * (0.7 + 0.3 * nHash(floor(vPane / vec2(1.4, 2.35)))) * (0.3 + 0.7 * fract(vPane.y / 2.35));' } });
  return flooded(m, flood, 0.35);
}

// ---------- grandstands
const roofed = (name, rows, seat, more) => ({ name, rows, seat, base: 2.2, rise: 0.44, deep: 0.84, full: 0.95, roof: 'sheet', lift: 4.6, fall: 1.2, print: [0, 1], skin: '#b9bec2', truss: PIPE, ...more });
const open = (name, rows, seat, more) => ({ name, rows, seat, base: 1.9, rise: 0.42, deep: 0.82, full: 0.93, print: [0, 3], skin: null, vom: 1, ...more });
/** One design for every stand of the map, in its order (scenery.json). shift: metres moved back from the mapped line, where that touches the barrier. */
export const STANDS = {
  0: roofed('Copse A', 10, '#27406e', { rise: 0.46, print: [4, 0], lift: 4.2 }), 1: roofed('Copse B', 10, '#2a2d33', { base: 2.8, print: [1], truss: '#8d9499' }), 2: roofed('Copse C', 9, '#6d7378', { print: [4], fall: 0.4, skin: '#d5d8d8' }),
  3: roofed('Becketts', 18, '#1f3d77', { base: 2.6, rise: 0.47, lift: 5.6, fall: -1.4, print: [4, 0, 1], full: 0.98, skin: '#cfd3d5', accent: '#a7242c' }), 4: roofed('Village B', 16, '#2b2c44', { print: [3, 0], lift: 5, truss: '#4a5058' }), 5: open('Farm Curve', 11, '#2c2a45', { print: [0, 6], vom: 2, full: 0.9 }),
  6: roofed('Woodcote A', 19, '#33557f', { base: 2.4, rise: 0.48, lift: 5.2, print: [2, 0], full: 0.9 }), 7: roofed('National Pit Straight', 12, '#75797c', { print: [6, 2], lift: 4.4, skin: '#e2e3e0', shift: 1 }), 8: open('The View', 9, '#565149', { base: 2.8, deck: true, print: [0], full: 0.86 }),
  9: roofed('Luffield', 16, '#8a2329', { base: 2.8, rise: 0.46, lift: 5.4, print: [1, 0, 2], full: 0.97, accent: '#d6d7d4', fall: 1.8 }), 10: roofed('Abbey B', 16, '#22365f', { base: 2.4, rise: 0.47, print: [3, 0, 6], shift: 1.6, full: 0.97, lift: 5 }), 11: roofed('Woodcote B', 17, '#46678c', { base: 2.4, rise: 0.48, print: [0, 2], shift: 3.6, truss: '#7c848b', full: 0.86 }),
  12: roofed('International Paddock', 11, '#dcdcd6', { glazed: true, print: [3], lift: 3.8, full: 0.8, skin: '#f0efea', fall: 0.6 }), 13: roofed('Jim Clark', 11, '#3e5b4a', { ribs: true, shift: 6, print: [2], base: 1.4, lift: 3.4, fall: -0.8, skin: '#8f979b', full: 0.84 }), 14: open('Silverstone Six', 20, '#25272e', { deck: true, print: [1], full: 0.94 }),
  15: roofed('Wellington', 9, '#8b9297', { base: 1.5, print: [6], lift: 3.6, fall: -0.9, ribs: true, full: 0.88 }), 16: roofed('Hamilton Straight A', 18, '#232a44', { base: 3, rise: 0.49, print: [3, 1], lift: 5.8, fall: -1.7, full: 0.99, accent: '#5c6f9e' }), 17: open('Chapel', 12, '#4c535b', { print: [4], base: 1.4, full: 0.95 }),
  18: roofed('Luffield Corner', 16, '#a2352f', { print: [1, 2], lift: 4.8, fall: 0.9, truss: '#5a6168', full: 0.93 }), 19: roofed('Stirling B', 9, '#50555b', { print: [2], base: 2, lift: 4 }), 20: open('Stirling A', 8, '#7d8387', { print: [2], base: 1.2, full: 0.82 }), 21: open('Copse D', 15, '#33373f', { print: [4], full: 0.92 }),
  22: open('Stowe B', 15, '#30343b', { print: [5], accent: '#cf6413', full: 0.99, base: 2.3 }), 23: open('Club A', 14, '#2a2b3c', { print: [0], full: 0.96 }), 24: roofed('Club B', 19, '#26406f', { base: 2.8, rise: 0.48, lift: 5.8, fall: 1.4, print: [0, 1, 3], full: 0.99, skin: '#dadddd' }), 25: open('Village A', 13, '#2b2a47', { print: [3], base: 2.2 }), 26: open('Stowe A', 17, '#2b2f36', { print: [5, 0], accent: '#cf6413', full: 0.99, vom: 2 }), 27: open('Stowe C', 14, '#363b43', { print: [0, 5], accent: '#cf6413', full: 0.97, base: 1.5 }) };
/** Two more, traced on the satellite picture: the front row walked with the track on the left. */
export const TRACED = [{ front: [-455, -311, -494, -357], depth: 14, style: open('Abbey A', 13, '#2f2b45', { print: [3, 1], full: 0.95, base: 2.4 }) }, { front: [-550, -868.5, -441.5, -969], depth: 15, style: open('Vale', 15, '#2d3239', { print: [0, 3, 6], vom: 2, full: 0.9 }) }];
/** The front of a stand moved back from the track by `by` metres. */
export function moved(front, by) { if (!by) return front; const n = front.length, x = front[n - 2] - front[0], y = front[n - 1] - front[1], l = Math.hypot(x, y); return front.map((v, i) => v + ((i % 2 ? -x : y) / l) * by); }

function grandstand(C, site, st, o) {
  const front = moved(st.front, o.shift), K = site.kitAt(front[0], front[1]), P = seatLine(front, st.depth + 5), L = P[P.length - 1].s, z0 = Math.max(...P.map((p) => C.groundZ(p.x, p.y))) - 0.05; for (const p of P) p.z0 = z0;
  const at = (s, u, h) => { const p = along(P, Math.max(0, Math.min(L, s))); return V(p.x + p.nx * u, z0 + h, -(p.y + p.ny * u)); }, ground = (s, u) => { const p = along(P, Math.max(0, Math.min(L, s))); return C.groundZ(p.x + p.nx * u, p.y + p.ny * u) - z0; }, yaw = (s) => { const p = along(P, s); return Math.atan2(-p.nx, p.ny); }, F = { at };
  const rows = Math.min(o.rows, Math.floor((st.depth - 1) / o.deep)), D = 0.5 + rows * o.deep, top = o.base + rows * o.rise, nb = Math.max(1, Math.round(L / 13.5)), w = L / nb, base = new THREE.Color(o.seat), accent = o.accent && new THREE.Color(o.accent), quad = (m, a, b, c, d, col) => K.face(m, [a, b, c, d], col);
  for (let b = 0; b < nb; b++) { // blocks of seats between the stairs, most with an opening the crowd comes through
    const s0 = b * w + 0.6, s1 = (b + 1) * w - 0.6, n = Math.floor((s1 - s0) / 0.5), hole = o.vom && b % o.vom === 0 && rows > 8 ? { a: (s0 + s1) / 2 - 1.3, b: (s0 + s1) / 2 + 1.3, k0: 3, k1: 7 } : null, folk = [], busy = o.full * (0.74 + 0.28 * hash(b + L, o.base)), away = r() < 0.4 ? [r() * rows, s0 + r() * w, 1.2 + 2 * r()] : null;
    for (let k = 0; k < rows; k++) {
      const u = 0.5 + k * o.deep, y = o.base + (k + 1) * o.rise, tone = new THREE.Color().setScalar(0.62 + 0.12 * r()), parts = hole && k >= hole.k0 && k < hole.k1 ? [[s0, hole.a], [hole.b, s1]] : [[s0, s1]];
      for (const [a, e] of parts) { quad('concrete', at(e, u, y), at(a, u, y), at(a, u + o.deep, y), at(e, u + o.deep, y), tone); quad('concrete', at(e, u, y - o.rise), at(a, u, y - o.rise), at(a, u, y), at(e, u, y), tone); }
      for (const h of [0, 1]) { const t = u + (h * o.deep) / 2, g = y - o.rise + ((h + 1) * o.rise) / 2; quad('concrete', at(s0, t, g), at(s0 - 1.2, t, g), at(s0 - 1.2, t + o.deep / 2, g), at(s0, t + o.deep / 2, g), '#d8d4c4'); quad('concrete', at(s0, t, g - o.rise / 2), at(s0 - 1.2, t, g - o.rise / 2), at(s0 - 1.2, t, g), at(s0, t, g), '#a9a698'); }
      for (let q = 0; q < n; q++) {
        const s = s0 + 0.25 + q * 0.5; if (hole && k >= hole.k0 && k < hole.k1 && s > hole.a - 0.3 && s < hole.b + 0.3) continue; if (r() < 0.006) continue;
        const c = (accent && (k === 0 || (b * 7 + (k >> 2)) % 9 === 0) ? accent : base).clone().multiplyScalar(0.78 + 0.4 * r()), x0 = s - 0.21, x1 = s + 0.21; quad('seat', at(x1, u + 0.36, y + 0.42), at(x0, u + 0.36, y + 0.42), at(x0, u + 0.72, y + 0.39), at(x1, u + 0.72, y + 0.39), c); quad('seat', at(x1, u + 0.72, y + 0.39), at(x0, u + 0.72, y + 0.39), at(x0, u + 0.8, y + 0.8), at(x1, u + 0.8, y + 0.8), c);
        if (r() < busy * (away && Math.hypot((k - away[0]) * o.deep, s - away[1]) < away[2] ? 0.15 : 1)) folk.push(new THREE.Matrix4().makeRotationY(yaw(s) + (r() - 0.5) * 0.6).setPosition(at(s + (r() - 0.5) * 0.1, u + 0.56, y + 0.42)));
      }
    }
    if (hole) { const u0 = 0.5 + hole.k0 * o.deep, u1 = 0.5 + hole.k1 * o.deep, y0 = o.base + hole.k0 * o.rise, y1 = o.base + (hole.k1 + 1) * o.rise; quad('concrete', at(hole.b, u0, y0), at(hole.a, u0, y0), at(hole.a, u1, y0), at(hole.b, u1, y0), '#e2dac4'); quad('dark', at(hole.b, u1, y0), at(hole.a, u1, y0), at(hole.a, u1, y1 - 0.4), at(hole.b, u1, y1 - 0.4), '#ffffff'); K.box('concrete', F, [hole.a, hole.b], [u1 - 0.1, u1 + 0.1], [y1 - 0.5, y1 + 0.9]);
      for (const e of [hole.a, hole.b]) { K.face('concrete', [at(e, u0, y0), at(e, u1, y0), at(e, u1, y1 + 0.1), at(e, u0, y0 + 0.5)], '#b9b6aa'); K.pipe('steel', at(e, u0, y0 + 1.1), at(e, u1, y1 + 0.9), 0.03, 4); K.pipe('steel', at(e, u0, y0), at(e, u0, y0 + 1.1), 0.03, 4); } }
    site.blocks.push(folk);
    // underneath: raking beams on posts, open to the light where the stand is a temporary one
    for (const s of [b * w + 0.1, b * w + w / 3, b * w + (2 * w) / 3]) { K.pipe('steel', at(s, 0.4, o.base - 0.2), at(s, D, top - 0.25), 0.1, 4); for (const f of [0.05, 0.35, 0.68, 1]) { const u = D * f; K.pipe('steel', at(s, u, ground(s, u) - 0.3), at(s, u, o.base + f * (top - o.base) - 0.25), 0.07, 4); } if (!o.skin) K.pipe('steel', at(s, D * 0.35, ground(s, D * 0.35)), at(s, D, top - 0.4), 0.05, 4); }
    const a = b * w, e = a + w; K.box('concrete', F, [a, e], [0.3, 0.5], [o.base - 0.5, o.base + 0.5]); K.pipe('steel', at(a, 0.35, o.base + 1.1), at(e, 0.35, o.base + 1.1), 0.035, 4); for (let q = 0; q < 5; q++) K.pipe('steel', at(a + (q * w) / 5, 0.35, o.base + 0.5), at(a + (q * w) / 5, 0.35, o.base + 1.1), 0.025, 4);
    if (o.base > 1.3) { if (r() < 0.8) banner(site.cloths, (t, q, h) => at(t, 0.24 - q * 0.3, h), a + 0.2, e - 0.3, o.base - 1.25, o.base + 0.35, o.print[b % o.print.length], true); quad('ribbed', at(e, 0.42, Math.min(ground(a, 0), ground(e, 0)) - 0.4), at(a, 0.42, Math.min(ground(a, 0), ground(e, 0)) - 0.4), at(a, 0.42, o.base - 0.5), at(e, 0.42, o.base - 0.5), '#5d646a'); }
    const lo = (s) => ground(s, D + 0.4) - 0.4; if (o.skin) { const g0 = lo(a), g1 = lo(e), wall = (y0, y1, c, m = 'ribbed') => quad(m, at(a, D + 0.4, y0), at(e, D + 0.4, y0), at(e, D + 0.4, y1), at(a, D + 0.4, y1), c); wall(Math.min(g0, g1), 2.9, '#6f767c'); wall(2.9, top + 1.1, o.skin); if (b % 2 === 0) K.box('dark', F, [a + w * 0.3, a + w * 0.3 + 3], [D + 0.36, D + 0.46], [g0, 2.5]); }
    else { for (const h of [top + 0.55, top + 1.1]) K.pipe('steel', at(a, D, h), at(e, D, h), 0.03, 4); K.pipe('steel', at(a, D, top - 0.3), at(a, D, top + 1.1), 0.04, 4); if (!o.deck && r() < 0.75) banner(site.cloths, (t, q, h) => at(t, D + 0.12 + q, h), a + 0.3, e - 0.3, top - 0.9, top + 1, o.print[(b + 1) % o.print.length]); if (b % 2) site.jacks.push({ at: at(a, D, top + 4.4), yaw: 0.6 + 0.3 * r(), w: 2.3, h: 1.35, pole: top }); }
    if (r() < 0.45) site.jacks.push({ at: at(a + 2 + r() * (w - 5), 0.26, o.base + 1.12), yaw: yaw(a + w / 2), w: 1.5 + 0.5 * r(), h: 0.95, hang: true });
  }
  for (const e of [0, L]) { K.face('ribbed', [at(e, 0.4, ground(e, 0) - 0.4), at(e, D + 0.4, ground(e, D) - 0.4), at(e, D + 0.4, top + (o.skin ? 1.1 : 0.2)), at(e, 0.4, o.base + 0.3)], o.skin || '#565c62'); K.pipe('steel', at(e, 0.4, o.base + 1.1), at(e, D, top + 1.1), 0.035, 4); }
  if (o.roof) { // white sheets in 5 m panels between ribs, held out over the seats by trusses from behind; the fall is towards the back, or towards the front where it is negative
    const n = Math.max(2, Math.round(L / 5)), pw = L / n, tip = -2.6, back = D + 1.5, H = top + o.lift, N = 5, edge = (q) => H + (o.fall > 0 ? o.fall * (1 - q) : -o.fall * q) + 0.35 * Math.sin(Math.PI * q), U = (q) => tip + (back - tip) * q;
    for (let i = 0; i < n; i++) { const a = i * pw, e = a + pw, tone = new THREE.Color(o.ribs ? '#c3c8ca' : '#f1f1ec').multiplyScalar(0.86 + 0.14 * r()); for (let q = 0; q < N; q++) { const p = q / N, t = (q + 1) / N; for (const [m, d] of [[o.ribs ? 'ribbed' : 'membrane', 0.06], ['paint', -0.05]]) quad(m, at(a, U(p), edge(p) + d), at(e, U(p), edge(p) + d), at(e, U(t), edge(t) + d), at(a, U(t), edge(t) + d), d < 0 ? '#f2f5f7' : tone); K.pipe('paint', at(a, U(p), edge(p) + 0.1), at(a, U(t), edge(t) + 0.1), 0.05, 4, '#d9dbd9'); }
      K.box('paint', F, [a, e], [tip - 0.1, tip], [edge(0) - 0.45, edge(0) + 0.2], '#f3f4f2'); K.box('paint', F, [a, e], [back, back + 0.15], [edge(1) - 0.3, edge(1) + 0.15], '#c5c9cb');
      if (i % 2 === 0 || i === n - 1) { const s = i === n - 1 ? L - 0.15 : a + 0.15, g = ground(s, back - 0.6) - 0.5, deep = (q) => edge(q) - 0.25 - 1.5 * q; K.pipe('paint', at(s, back - 0.6, g), at(s, back - 0.6, edge(1)), 0.2, 6, o.truss); K.pipe('paint', at(s, U(0), edge(0) - 0.12), at(s, U(1), edge(1) - 0.12), 0.1, 4, o.truss); K.pipe('paint', at(s, U(0), deep(0)), at(s, U(1), deep(1)), 0.08, 4, o.truss); for (let q = 0; q < 6; q++) { K.pipe('paint', at(s, U(q / 6), edge(q / 6) - 0.12), at(s, U((q + 1) / 6), deep((q + 1) / 6)), 0.045, 4, o.truss); K.pipe('paint', at(s, U((q + 1) / 6), edge((q + 1) / 6) - 0.12), at(s, U((q + 1) / 6), deep((q + 1) / 6)), 0.045, 4, o.truss); } lamps(K, F, [[Math.min(L - 1, a + pw / 2), U(0.45), edge(0.45) - 0.12, 0.13]]); } }
    if (o.glazed) K.box('glass', F, [0.3, L - 0.3], [D - 0.3, D - 0.15], [top + 0.2, H + 0.1]); else for (let i = 0; i < n; i += 1) if (hash(i, L) < 0.55) quad('pane', at(i * pw, D + 0.2, top + 1.1), at((i + 1) * pw, D + 0.2, top + 1.1), at((i + 1) * pw, D + 0.2, H - 0.8), at(i * pw, D + 0.2, H - 0.8));
  }
  if (o.deck) { // suites in a row behind the top seats
    const b = Math.max(D + 3, st.depth + 1); K.box('white', F, [0, L], [D, b], [top - 0.3, top]); K.box('glass', F, [0.3, L - 0.3], [D + 1.5, D + 1.6], [top, top + 2.6]); K.box('paint', F, [-0.3, L + 0.3], [D + 0.2, b + 0.4], [top + 2.6, top + 2.95], '#8d9194'); for (let s = 0; s <= L; s += L / Math.round(L / 6)) { K.pipe('paint', at(s, b - 0.2, ground(s, b) - 0.4), at(s, b - 0.2, top + 2.6), 0.12, 5, CHAR); K.pipe('paint', at(s, D + 0.5, top), at(s, D + 0.5, top + 2.6), 0.06, 4, CHAR); } K.box('ribbed', F, [0, L], [b - 0.15, b], [top, top + 2.6], '#8b8f90'); }
}

// ---------- the Wing
const WING = { a: [-577.28, -598.06], u: [0.5764, 0.8171], l: 376 }, wingAt = (s, o) => [WING.a[0] + WING.u[0] * s + WING.u[1] * o, WING.a[1] + WING.u[1] * s - WING.u[0] * o]; // s from the pit entry end to the Abbey end, o away from the track
/** The blades of the roof, from the pit entry to Abbey: from, to, height of the front edge at each end. Each starts high and falls away until the next one cuts in above it. */
export const BLADES = [[35, 97, 24, 16.4], [97, 185, 27, 16.6], [185, 302, 19.6, 13.8], [302, 377, 17.4, 13.4]];
/** Where the prow stands on the ground, in the Wing's own measurements; clear of the pit entry road that swings past it. */
export const PROW = [[4.5, -3.2], [12, -7.4], [20, -8.2], [36, -7.4], [36, 7.6], [22.9, 5.6], [5.5, 2.3]];

function wing(C, site) {
  const K = site.near, L = C.lane, B = pitBuilding(C), z = Math.max(...[...L.boxes].map((s) => L.z[Math.round(s)] - 0.02)), F = frame(wingAt(0, 0), wingAt(WING.l, 0), z), G = frame(B.a, B.b, z), T1 = 5.7, T2 = 10.4, l = WING.l, at = F.at, dots = [], lip = (s) => -11 + (3.6 * s) / l;
  // The lane into the pits bends round this end of the building, and pit.js closes the front all the way to the end of the footprint, right across that road. So the garages' own wall starts at the first garage.
  { const cut = 38; C.pitBuilding = { ...B, a: [B.a[0] + B.ux * cut, B.a[1] + B.uy * cut], l: B.l - cut, ring: [[B.a[0] + B.ux * cut, B.a[1] + B.uy * cut], B.b, B.ring[2], B.ring[B.ring.length - 1]] }; }
  // the ground floor behind the garages, the slab over them, and the white edge above the lane
  K.box('ribbed', F, [36, l], [10.6, 20.7], [-5.5, T1], '#b9c0c5', 'tb'); K.face('concrete', [at(36, lip(36), T1 - 0.02), at(36, 20.7, T1 - 0.02), at(l, 20.7, T1 - 0.02), at(l, lip(l), T1 - 0.02)], '#c9ccca'); K.face('concrete', [at(36, lip(36), T1 + 0.35), at(l, lip(l), T1 + 0.35), at(l, -5, T1 + 0.35), at(36, -5, T1 + 0.35)], '#c9ccca');
  K.face('paint', [at(l, lip(l), T1 - 0.5), at(20, lip(20), T1 - 0.5), at(20, lip(20), T1 + 0.75), at(l, lip(l), T1 + 0.75)], WHITE); K.face('ribbed', [at(l, G.l > 0 ? 1.1 : 0, -5.5), at(l, 20.7, -5.5), at(l, 20.7, T1), at(l, -6.4, T1), at(l, -6.4, 0)], '#b9c0c5');
  for (let s = 20; s < l; s += 2.6) K.pipe('steel', at(s, lip(s) + 0.1, T1 + 0.7), at(s, lip(s) + 0.1, T1 + 1.45), 0.025, 4); K.pipe('steel', at(20, lip(20) + 0.1, T1 + 1.45), at(l, lip(l) + 0.1, T1 + 1.45), 0.04, 5); K.face('pane', [at(l, lip(l) + 0.1, T1 + 0.75), at(20, lip(20) + 0.1, T1 + 0.75), at(20, lip(20) + 0.1, T1 + 1.4), at(l, lip(l) + 0.1, T1 + 1.4)]);
  // first floor: glass from end to end; second floor: glass leaning out under the blades
  K.box('sky', F, [36, l - 0.3], [-6.4, -6.25], [T1 + 0.35, T2 - 0.4]); K.box('paint', F, [35, l], [-7.4, -5.6], [T2 - 0.45, T2 + 0.1], WHITE); for (let s = 36; s < l; s += 4.2) K.box('paint', F, [s - 0.06, s + 0.06], [-6.6, -6.4], [T1 + 0.35, T2 - 0.4], '#9aa1a6', 'tb');
  const people = []; for (let s = 24; s < l - 2; s += 0.62) if (r() < 0.62 * (0.4 + Math.abs(Math.sin(s / 14)))) people.push(new THREE.Matrix4().makeRotationY(facing(F) + (r() - 0.5) * 0.9).setPosition(at(s, lip(s) + 0.5 + 2 * r() ** 2, T1 + 0.82))); site.blocks.push(people);
  BLADES.forEach(([s0, s1, h0, h1], k) => {
    const n = Math.round((s1 - s0) / 5.2), w = (s1 - s0) / n, FRONT = -10.6, RIDGE = 10.2, BACK = 22.4, h = (s) => h0 + ((h1 - h0) * (s - s0)) / (s1 - s0), up = (s) => h(s) + 1.7, low = (s) => Math.max(T2 + 1.2, h(s) - 2.4), skew = (s, o) => s + (k === 0 && s < s0 + 1 ? (o - FRONT) * 0.24 : 0); // the southern edge of the roof runs at an angle
    for (let i = 0; i < n; i++) {
      const a = s0 + i * w, b = a + w, tone = 0.86 + 0.16 * r(), A = (o, y) => at(skew(a, o), o, y), Z = (o, y) => at(b, o, y), dark = new THREE.Color(k < 2 ? '#8d9da3' : '#949ca8').multiplyScalar(tone), pale = new THREE.Color(k < 1 ? '#b3bfbc' : '#cfd3d6').multiplyScalar(tone), flat = (m, o0, y0, o1, y1, c) => K.face(m, [A(o0, y0(a)), Z(o0, y0(b)), Z(o1, y1(b)), A(o1, y1(a))], c);
      flat('ribbed', FRONT, h, RIDGE, up, dark); flat('ribbed', RIDGE, up, BACK, low, pale); flat('paint', FRONT - 0.05, (s) => h(s) - 1.15, FRONT - 0.05, (s) => h(s) + 0.12, WHITE); flat('paint', FRONT, (s) => h(s) - 1.15, -6.6, (s) => h(s) - 1.7, '#dfe2e2'); flat('paint', -6.6, (s) => h(s) - 1.7, -5.4, (s) => h(s) - 1.5, '#c4c9cb');
      flat('paint', BACK, (s) => low(s) - 0.7, BACK, (s) => low(s) + 0.1, WHITE); flat('paint', BACK, (s) => low(s) - 0.7, 20.7, (s) => low(s) - 0.7, '#c4c9cb'); flat('ribbed', 20.7, () => T1, 20.7, (s) => low(s) - 0.6, i % 6 === 5 ? '#e4e6e6' : '#c9ced1');
      if (i % 3 < 2) { const u0 = RIDGE - 1.4, u1 = RIDGE - 8, S = (s, o) => h(s) + ((up(s) - h(s)) * (o - FRONT)) / (RIDGE - FRONT) + 0.18; K.face('glass', [at(a + 0.5, u1, S(a, u1)), at(b - 0.5, u1, S(b, u1)), at(b - 0.5, u0, S(b, u0)), at(a + 0.5, u0, S(a, u0))]); } // solar panels in blocks
      K.face('sky', [at(a, -6.3, T2), at(b, -6.3, T2), at(b, -7.6, h(b) - 1.62), at(a, -7.6, h(a) - 1.62)]); K.pipe('paint', at(a, -6.42, T2), at(a, -7.7, h(a) - 1.62), 0.07, 4, '#c9cdcf'); if (h(a) - T2 > 7) K.pipe('paint', at(a, -7.02, T2 + (h(a) - T2) * 0.5), at(b, -7.02, T2 + (h(b) - T2) * 0.5), 0.05, 4, '#c9cdcf');
      if (i % 2 === 0) dots.push([a + w / 2, -8.6, h(a + w / 2) - 1.5, 0.14]);
    }
    // the sharp southern end of each blade: a glazed cheek under a white edge, and the front corner run out to a point
    const e = (o, y) => at(skew(s0, o), o, y), foot = k ? BLADES[k - 1][3] : T2, tip = at(s0 - (k ? 6.5 : 11), FRONT - 0.6, h0 + (k ? 0.75 : 1.3)); K.face('sky', [e(-6.4, foot - 1.2), e(20.6, foot - 2.4), e(20.6, low(s0) - 0.6), e(RIDGE, up(s0) - 0.4), e(-7.4, h0 - 1.2)]); K.pipe('paint', e(FRONT, h0 - 0.4), e(RIDGE, up(s0) - 0.2), 0.42, 5, '#f6f7f6'); K.pipe('paint', e(RIDGE, up(s0) - 0.2), e(BACK, low(s0) - 0.3), 0.36, 5, '#f6f7f6');
    for (const q of [-2, 3, 8, 13, 17]) K.pipe('paint', e(q, foot - 1.6), e(q, q < RIDGE ? h0 + (1.7 * (q - FRONT)) / (RIDGE - FRONT) - 0.4 : up(s0) - (q - RIDGE) * 0.3 - 0.4), 0.07, 4, '#c9cdcf');
    K.face('ribbed', [tip, at(s0, FRONT, h0 + 0.1), e(3, h0 + 1.2)], '#e8eaea'); K.face('paint', [tip, e(3, h0 + 0.7), e(-6.6, h0 - 1.7), at(s0, FRONT, h0 - 1.15)], '#dfe2e2'); K.face('paint', [tip, at(s0, FRONT, h0 - 1.15), at(s0, FRONT, h0 + 0.12)], WHITE);
  });
  { const y = BLADES[3][3]; K.face('ribbed', [at(l, -6.4, T1), at(l, 20.7, T1), at(l, 20.7, y - 2.2), at(l, 10.2, y + 1.6), at(l, -7.6, y - 1.2)], '#c5c9cb'); K.pipe('paint', at(l + 1, -10.6, y - 0.4), at(l + 1, 10.2, y + 1.3), 0.3, 5, '#f6f7f6'); K.pipe('paint', at(l + 1, 10.2, y + 1.3), at(l + 1, 22.4, T2 + 1), 0.3, 5, '#f6f7f6'); K.box('sky', { at: (t, o, h) => at(l + o, t, h) }, [-4, 8], [0.02, 0.1], [T1 + 0.8, T2 + 1.6]); }
  // the prow: a wedge of white and glass over the pit entry, its deck open to the sky, with the podium looking down the lane
  const ring = (P, y0, y1, m, c) => P.forEach((p, i) => { const q = P[(i + 1) % P.length]; K.face(m, [at(...p, y0), at(...q, y0), at(...q, y1), at(...p, y1)], c); }), DECK = [[0.5, -3.4], [11, -11.7], [36, -9.6], [36, 7.6], [22.9, 5.6], [5.5, 2.3], [3.2, -0.3]], TD = 8.6;
  ring(PROW, -6, T1 - 0.6, 'skin', '#7f878d'); ring(PROW.slice(0, 4), -4.2, -0.8, 'sky'); ring(DECK, T1 - 0.6, T1 + 0.6, 'skin', WHITE); ring(DECK.map(([s, o]) => [s + (18 - s) * 0.03, o * 0.95]), T1 + 0.6, TD - 0.4, 'sky'); ring(DECK, TD - 0.4, TD + 0.5, 'skin', WHITE); for (const y of [T1 - 0.6, TD]) K.face('concrete', DECK.map((p) => at(...p, y)), '#cfd2d0');
  DECK.forEach((p, i) => { const q = DECK[(i + 1) % DECK.length]; if (i === 2) return; K.pipe('steel', at(...p, TD + 1.5), at(...q, TD + 1.5), 0.04, 5); K.face('pane', [at(...p, TD + 0.5), at(...q, TD + 0.5), at(...q, TD + 1.45), at(...p, TD + 1.45)]); });
  K.face('skin', [at(0.5, -3.4, T1 - 0.6), at(11, -11.7, T1 - 0.6), at(11, -11.7, TD + 0.6), at(0.5, -3.4, TD + 7.5)], '#f3f4f3'); for (const [p, q] of [[[0.5, -3.4], [3.2, -0.3]], [[3.2, -0.3], [11.6, -10.9]]]) K.face('skin', [at(...p, T1 - 0.6), at(...q, T1 - 0.6), at(...q, q[0] > 5 ? TD + 0.6 : TD + 6), at(...p, p[0] > 1 ? TD + 6 : TD + 7.5)], '#cfd3d4'); K.face('skin', [at(0.5, -3.4, TD + 7.5), at(3.2, -0.3, TD + 6), at(11.6, -10.9, TD + 0.6), at(11, -11.7, TD + 0.6)], WHITE); // the fin at the very end
  K.face('ribbed', [at(36, -7, T1), at(36, 7.6, T1), at(36, 7.6, T2 + 3), at(36, -7, T2 + 3)], '#d5d8d9'); K.box('sky', { at: (t, o, h) => at(36 - o, t, h) }, [-5.6, 6], [0.02, 0.1], [TD + 0.2, TD + 3]);
  const E = { at: (t, o, h) => at(24 + t, -9.2 + o, TD + h) }; K.box('paint', E, [-5.5, 5.5], [0, 3.6], [0, 0.35], '#17181b'); K.box('paint', E, [-5.5, 5.5], [3.7, 3.9], [0, 4.2], '#14203f'); banner(site.cloths, (t, q, h) => E.at(t, 3.64 - q * 0.05, h), -5.2, 5.2, 1.9, 3.9, 1, true); for (const [t, y] of [[0, 1.2], [-2.1, 0.9], [2.1, 0.7]]) K.box('paint', E, [t - 0.95, t + 0.95], [1.1, 2.4], [0.35, y], '#e9ebeb');
  // the paddock side: doors to every garage, a strip of offices
  for (let s = 40; s < l - 6; s += 9.05) K.box('dark', F, [s, s + 4.6], [20.68, 20.76], [-4.2, 0.6]); K.box('sky', F, [40, l - 4], [20.7, 20.78], [T1 + 1, T1 + 3]); K.box('paint', F, [37, l], [20.7, 23.2], [3.1, 3.4], WHITE); for (let s = 44; s < l; s += 18.1) K.pipe('paint', at(s, 23, 3.2), at(s, 20.7, 5.4), 0.06, 4, PIPE);
  lamps(K, F, dots); return { F, z };
}

/** The teams' motorhomes, in two rows behind the Wing. Their places and shapes are made up; the paddock is real. */
function motorhomes(C, site) {
  const COL = ['#1b2b5e', '#b4121c', '#0f1114', '#d8661a', '#d9dadb', '#0c4d3e', '#14509a', '#c4c7c9', '#e8e8e6', '#8f1218', '#24262b'];
  for (let k = 0; k < 11; k++) { const s = 48 + k * 29.5 + (k > 4 ? 4 : 0), o = 46 + (k % 2) * 1.5, [x, y] = wingAt(s, o), z = C.groundZ(...wingAt(s + 10, o + 7)) + 0.05, F = frame([x, y], wingAt(s + 21 + (k % 3), o), z), l = F.l, D = 13, K = site.kitAt(x, y), c = COL[k], n = k % 3 === 1 ? 2 : 3, H = 3.3;
    K.box('paint', F, [0, l], [1.2, D], [-0.6, n * H], c, 'tb'); for (let q = 0; q < n; q++) { K.box('sky', F, [0.7, l - 0.7], [1.05, 1.18], [q * H + 0.3, q * H + H - 0.45]); if (q) { K.box('paint', F, [0, l], [-1.2, 1.2], [q * H - 0.2, q * H + 0.02], WHITE); rail(K, F, [0, l], -1.1, q * H); } for (let t = 0.7; t < l; t += 3) K.box('paint', F, [t - 0.05, t + 0.05], [0.95, 1.06], [q * H + 0.3, q * H + H - 0.45], '#24272b', 'tb'); }
    K.box('paint', F, [-0.4, l + 0.4], [k % 2 ? -1.6 : 0.6, D + 0.3], [n * H, n * H + 0.35], k % 4 === 0 ? c : '#d4d7d8'); if (k % 3 === 0) { K.box('sky', F, [l * 0.3, l * 0.7], [4, 9], [n * H + 0.35, n * H + 2.8]); K.box('paint', F, [l * 0.28, l * 0.72], [3.6, 9.4], [n * H + 2.8, n * H + 3], WHITE); } }
}

// ---------- the hotel opposite, and the bridge to it
function hotel(C, site) {
  const K = site.kitAt(-540, -430), z = C.groundZ(-545, -425), F = frame(wingAt(218, -72.2), wingAt(95.8, -80.6), z), l = F.l, D = 19.4, at = F.at, G = 4.4, H = 3.15, TOP = G + 4 * H, folk = []; // from the Abbey end; outward is away from the track
  K.box('paint', F, [0, 118.7], [1.7, D], [-1.5, TOP], '#c3c8ca', 'tb'); K.box('sky', F, [1, 118], [1.5, 1.65], [0, G - 0.5]); K.box('paint', F, [118.7, l], [1.7, D], [10.2, TOP], '#7d8489', 't'); K.box('concrete', F, [0, 118.7], [1.7, D], [TOP - 0.05, TOP + 0.05], '#8f9496');
  for (let q = 0; q < 4; q++) { const y = G + q * H, n = 32, w = 118.7 / n; K.box('concrete', F, [0, 118.7], [-0.1, 1.7], [y - 0.32, y], '#dfe1e0'); for (let k = 0; k < n; k++) { const a = k * w; K.box('paint', F, [a + 0.25, a + w - 0.25], [1.6, 1.68], [y, y + H - 0.35], hash(k >> 2, q) < 0.3 ? '#8a8f92' : '#4b5258', 'tb'); K.box('sky', F, [a + 0.7, a + w - 0.8], [1.5, 1.58], [y + 0.05, y + 2.35]); K.box('paint', F, [a - 0.07, a + 0.07], [-0.1, 1.6], [y, y + H - 0.32], '#eef0ef', 'tb'); K.face('pane', [at(a + w, -0.04, y + 0.05), at(a, -0.04, y + 0.05), at(a, -0.04, y + 1.05), at(a + w, -0.04, y + 1.05)]); K.pipe('steel', at(a, -0.04, y + 1.08), at(a + w, -0.04, y + 1.08), 0.03, 4); for (let g = 0; g < 2; g++) if (r() < 0.62) folk.push(new THREE.Matrix4().makeRotationY(facing(F) + (r() - 0.5)).setPosition(at(a + 0.8 + g * 1.4 + r() * 0.4, 0.5, y + 0.47))); } }
  K.box('concrete', F, [-0.2, 119], [-0.15, D + 0.2], [TOP - 0.35, TOP + 0.5], '#eceeed', 'tb'); K.box('paint', F, [18.6, 81.6], [3.2, D - 0.5], [TOP, TOP + 3.4], '#5a6168', 'b'); K.box('sky', F, [19, 81], [3.05, 3.18], [TOP + 0.15, TOP + 2.8]); K.box('paint', F, [18, 82.2], [0.4, D], [TOP + 3.3, TOP + 3.65], '#8d9599'); for (let s = 20; s < 82; s += 7.6) K.pipe('paint', at(s, 0.8, TOP), at(s, 0.8, TOP + 3.3), 0.09, 5, PIPE); // the rooftop bar and its terrace
  rail(K, F, [0, 118.7], 0.1, TOP + 0.4); for (let s = 1; s < 118; s += 0.75) if (r() < 0.55) folk.push(new THREE.Matrix4().makeRotationY(facing(F) + (r() - 0.5)).setPosition(at(s, 0.7 + 1.3 * r(), TOP + 0.5))); site.blocks.push(folk);
  K.box('paint', F, [0, 118.7], [D, D + 0.04], [-1.5, G - 0.4], '#5a6168'); // the side away from the track: a dark ground floor, a band at every floor, tall windows with a panel beside each
  for (let q = 0; q < 4; q++) { K.box('paint', F, [-0.05, 118.75], [D, D + 0.12], [G + q * H - 0.3, G + q * H], '#8d9599'); for (let s = 1.4; s < 116; s += 3.7) { const y = G + q * H, left = hash(Math.round(s * 10), q) < 0.5; K.box('sky', F, [s, s + 1.5], [D, D + 0.05], [y + 0.25, y + 2.45]); K.box('paint', F, left ? [s - 0.9, s] : [s + 1.5, s + 2.4], [D, D + 0.06], [y + 0.25, y + 2.45], '#59626a'); } }
  for (let s = 6; s < 112; s += 7.4) K.box('sky', F, [s, s + 4.6], [D + 0.04, D + 0.09], [0.2, G - 1]); for (const s of [84, 92, 110]) K.box('ribbed', F, [s, s + 4], [6, 12], [TOP, TOP + 1.9], '#9aa0a3'); K.box('concrete', F, [-6, 116], [-7, 1.5], [-1.5, 0.04], '#b9b4a8'); K.box('paint', F, [30, 78], [-6.6, -6.4], [0, 1.1], CHAR);
}
/** Every bridge of the map: the glass one from the hotel, and the two roads over the track on concrete walls. */
function bridges(C, site, z) {
  const T = C.track, seen = []; for (const b of C.scenery.bridges) {
    const n = b.p.length, a = [b.p[0], b.p[1]], e = [b.p[n - 2], b.p[n - 1]], mid = [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2]; if (seen.some((q) => Math.hypot(q[0] - mid[0], q[1] - mid[1]) < 14)) continue; seen.push(mid); const K = site.kitAt(...mid), tz = T.z[Math.round(b.s / T.step) % T.n];
    if (Math.abs(b.s - 108) < 30) { const F = frame(a, e, z + 5.9), l = F.l, m = Math.round(l / 3.6), w = l / m, W = 1.9, H = 3.1; K.box('concrete', F, [-1, l + 1.5], [-W, W], [-0.35, 0], '#9aa0a3'); K.box('ribbed', F, [-1, l + 1.5], [-W - 0.2, W + 0.2], [H, H + 0.3], '#e6e8e8'); for (const o of [-W, W]) { for (const y of [-0.2, H]) K.box('paint', F, [-1, l + 1.5], [o - 0.12, o + 0.12], [y - 0.2, y + 0.2], '#d9dcdd'); K.face('pane', [F.at(0, o, 0.1), F.at(l, o, 0.1), F.at(l, o, H - 0.2), F.at(0, o, H - 0.2)]); for (let k = 0; k <= m; k++) { K.pipe('paint', F.at(k * w, o, 0), F.at(k * w, o, H), 0.07, 4, '#e6e8e8'); if (k < m) K.pipe('paint', F.at(k * w, o, k % 2 ? 0 : H), F.at((k + 1) * w, o, k % 2 ? H : 0), 0.05, 4, '#e6e8e8'); } } const dots = []; for (let k = 1; k < m; k += 2) dots.push([k * w, 0, H - 0.02, 0.16]); lamps(K, F, dots); continue; }
    const F0 = frame(a, e, tz + 6.4), x = 9, F = frame(F0.ground(-x, 0), F0.ground(F0.l + x, 0), tz + 6.4), l = F.l, W = 4.6, wall = {}; K.box('concrete', F, [0, l], [-W, W], [-1.1, 0], '#a39f93'); K.box('dark', F, [0, l], [-W + 0.6, W - 0.6], [0, 0.03]); for (const o of [-W, W - 0.35]) { K.box('concrete', F, [0, l], [o, o + 0.35], [0, 1.15], '#b3afa3'); K.pipe('steel', F.at(0, o + 0.17, 1.7), F.at(l, o + 0.17, 1.7), 0.05, 4); for (let s = 0; s <= l; s += 2.4) K.pipe('steel', F.at(s, o + 0.17, 1.1), F.at(s, o + 0.17, 1.7), 0.04, 4); banner(site.cloths, (t, q, h) => F.at(t, o < 0 ? o - 0.05 - q * 0.1 : o + 0.4 + q * 0.1, h), x + 2, l - x - 2, -0.95, 1.05, 2, o < 0); }
    for (const d of [0, 1]) { let s = d ? l : 0; for (let t = 0; t < l / 2; t += 0.5) { const q = d ? l - t : t; T.wall(...F.ground(q, 0), wall); if (wall.d > -2.2) break; s = q; } const run = d ? [s, l + 34] : [-34, s], g = (q, o) => C.groundZ(...F.ground(q, o)) - F.z; K.box('concrete', F, d ? [s, s + 0.9] : [s - 0.9, s], [-W, W], [g(s, 0) - 1, -0.4], '#8f8b80'); // walls where the deck lands, and banks of earth behind them for the road to climb
      const step = 4; for (let q = run[0]; q < run[1] - 0.1; q += step) { const f = Math.min(run[1], q + step), top = (t) => { const far = d ? t - l : -t; return far <= 0 ? -0.02 : Math.max(g(t, 0) + 0.05, -0.02 - ((-g(t, 0)) * far) / 34); }, y0 = top(q), y1 = top(f); K.face('dark', [F.at(q, -W + 0.6, y0), F.at(f, -W + 0.6, y1), F.at(f, W - 0.6, y1), F.at(q, W - 0.6, y0)]); for (const o of [-1, 1]) K.face('concrete', [F.at(q, o * (W - 0.6), y0), F.at(f, o * (W - 0.6), y1), F.at(f, o * (W + 1 + (y1 - g(f, o * W)) * 1.1), g(f, o * W) - 0.3), F.at(q, o * (W + 1 + (y0 - g(q, o * W)) * 1.1), g(q, o * W) - 0.3)], '#5c6b3c'); } }
  }
  // dark steel trusses over the National straight and at Vale, from the satellite picture
  for (const [a, e] of [[[-16, 588], [-22.5, 628]], [[-404, -872], [-383.5, -846.5]]]) { const mid = [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2], i = T.nearest(...mid), F = frame(a, e, T.z[i] + 6.6), l = F.l, K = site.kitAt(...mid), m = Math.round(l / 2.6), w = l / m; for (const o of [-1, 1]) for (const y of [0, 1.8]) K.pipe('paint', F.at(0, o, y), F.at(l, o, y), 0.09, 4, '#2c3a36'); for (let k = 0; k <= m; k++) for (const o of [-1, 1]) { K.pipe('paint', F.at(k * w, o, 0), F.at(k * w, o, 1.8), 0.05, 4, '#2c3a36'); if (k < m) K.pipe('paint', F.at(k * w, o, k % 2 ? 0 : 1.8), F.at((k + 1) * w, o, k % 2 ? 1.8 : 0), 0.04, 4, '#2c3a36'); } K.box('steel', F, [0, l], [-1, 1], [-0.06, 0], '#6a706d'); for (const s of [0, l]) for (const o of [-1, 1]) K.pipe('paint', F.at(s, o, C.groundZ(...F.ground(s, o)) - F.z - 0.4), F.at(s, o, 1.8), 0.12, 6, '#2c3a36'); }
}

// ---------- the National pits and the other buildings people know
const corners = (b) => { const P = []; for (let i = 0; i < b.p.length; i += 2) P.push([b.p[i], b.p[i + 1]]); return P; };
/** The tightest frame along direction u round a footprint: s along u, outward to its right. */
function boxed(C, P, u) { const s = P.map(([x, y]) => x * u[0] + y * u[1]), o = P.map(([x, y]) => x * u[1] - y * u[0]), s0 = Math.min(...s), s1 = Math.max(...s), o0 = Math.min(...o), at = (a, q) => [u[0] * a + u[1] * q, u[1] * a - u[0] * q], z = Math.max(...P.map(([x, y]) => C.groundZ(x, y))); return { F: frame(at(s0, o0), at(s1, o0), z), D: Math.max(...o) - o0 }; }
const unit = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y); return [x / l, y / l]; };
const longest = (P) => P.map((p, i) => [p, P[(i + 1) % P.length]]).reduce((m, e) => (Math.hypot(e[0][0] - e[1][0], e[0][1] - e[1][1]) > Math.hypot(m[0][0] - m[1][0], m[0][1] - m[1][1]) ? e : m));

function nationalPits(C, site) {
  for (const k of [11, 12]) {
    const P = corners(C.scenery.buildings[k]); let u = unit(...longest(P)); if (u[0] < 0) u = [-u[0], -u[1]]; const { F, D } = boxed(C, P, u), l = F.l, K = site.kitAt(...P[0]), n = Math.round(l / 5.2), w = l / n, E = 7.6, at = F.at, R = E + 2.7;
    K.box('white', F, [0, l], [4.6, D], [-1.5, E], '#e9e7df', 'tb'); K.box('concrete', F, [0, l], [0, 4.6], [3.75, 4.1], '#c9c7be'); K.box('paint', F, [0, l], [-0.08, 0.04], [3.4, 4.2], '#1c3f7a'); rail(K, F, [0, l], 0.15, 4.1); K.box('glass', F, [0.5, l - 0.5], [4.45, 4.58], [4.3, E - 0.5]); K.box('concrete', F, [0, l], [-3, 4.6], [-1.5, 0.03], '#bdb9ac');
    for (let q = 0; q < n; q++) { const a = q * w, shut = hash(q, k) < 0.55; K.box('white', F, [a, a + 0.55], [0, 4.6], [-1, 3.75], '#e4e2da', 'tb'); if (shut) K.box('ribbed', F, [a + 0.55, a + w], [0.7, 0.8], [0, 3.45], q % 5 ? '#b9bec1' : '#8f979c'); else K.box('dark', F, [a + 0.55, a + w], [4.3, 4.4], [0, 3.5]); K.box('paint', F, [a + 0.05, a + 0.5], [-0.03, 0.02], [1.6, 2.4], '#f0eee6'); if (q % 2 === 0) K.pipe('paint', at(a, 0.4, 4.1), at(a, 0.4, E), 0.09, 5, PIPE); }
    const roof = (a, b, o0, o1, y0, y1, c) => K.face('ribbed', [at(a, o0, y0), at(b, o0, y0), at(b, o1, y1), at(a, o1, y1)], c), hip = D / 2; for (let q = 0; q < n; q++) { const a = Math.max(-0.8, q * w), b = q === n - 1 ? l + 0.8 : (q + 1) * w, c = k === 11 && b < l * 0.62 ? '#efefeb' : q % 2 ? '#b2b8b8' : '#a9b0b0', lim = (s) => Math.max(0, Math.min(1, Math.min(s + 0.8, l + 0.8 - s) / hip)); for (const sd of [0, 1]) { const o0 = sd ? D + 0.8 : -1.2, top = (s) => at(s, o0 + (D / 2 - o0) * lim(s), E + (R - E) * lim(s)); K.face('ribbed', lim(b) > 0 ? [at(a, o0, E), at(b, o0, E), top(b), top(a)] : [at(a, o0, E), at(b, o0, E), top(a)], c); } }
    for (const [s, d] of [[-0.8, 1], [l + 0.8, -1]]) K.face('ribbed', [at(s, -1.2, E), at(s, D + 0.8, E), at(s + d * hip, D / 2, R)], '#a4abab'); roof(0, l, -1.2, -1.15, E - 0.4, E + 0.05, '#e9eae8'); for (let s = 4; s < l - 5; s += 9) K.box('dark', F, [s, s + 3.6], [D - 0.02, D + 0.05], [0, 3.4]); for (let s = 2; s < l - 3; s += 3.6) K.box('glass', F, [s, s + 2.2], [D, D + 0.05], [4.6, 6.2]);
    const folk = []; for (let s = 1; s < l - 1; s += 0.8) if (r() < 0.4) folk.push(new THREE.Matrix4().makeRotationY(facing(F) + (r() - 0.5)).setPosition(at(s, 0.6 + 1.5 * r(), 4.57))); site.blocks.push(folk);
  }
  const K = site.kitAt(-240, 580), wall = (P, z, y0, y1, m, c) => P.forEach((p, i) => { const q = P[(i + 1) % P.length]; K.face(m, [V(p[0], z + y0, -p[1]), V(q[0], z + y0, -q[1]), V(q[0], z + y1, -q[1]), V(p[0], z + y1, -p[1])], c); }), cap = (P, y, m, c) => { for (const t of THREE.ShapeUtils.triangulateShape(P.map((p) => new THREE.Vector2(...p)), [])) K.face(m, t.map((i) => V(P[i][0], y, -P[i][1])), c); };
  { const P = corners(C.scenery.buildings[206]), z = Math.max(...P.map((p) => C.groundZ(...p))); wall(P, z, -1, 3.2, 'white', '#dcdad2'); wall(P, z, 3.2, 3.7, 'paint', '#1c3f7a'); wall(P, z, 3.7, 6.2, 'glass'); wall(P, z, 6.2, 6.8, 'paint', WHITE); cap(P, z + 6.8, 'ribbed', '#6f7a78'); // the Woodcote suites round the old pit entry, and the commentary tower at their end
    const F = frame([-229, 583], [-220, 584.5], z), l = F.l; K.box('white', F, [0, l], [-3, 5], [-1, 11.5], '#e4e2da', 'tb'); K.box('glass', F, [-0.5, l + 0.5], [-3.6, 5.6], [11.5, 14.4], null, 'tb'); K.box('paint', F, [-1, l + 1], [-4.2, 6.2], [14.4, 14.9], CHAR); K.box('paint', F, [-0.6, l + 0.6], [-3.7, 5.7], [11.1, 11.5], '#1c3f7a'); K.pipe('steel', F.at(l / 2, 1, 14.9), F.at(l / 2, 1, 21), 0.07, 5); }
  { const P = corners(C.scenery.buildings[13]), z = Math.max(...P.map((p) => C.groundZ(...p))); wall(P, z, -1, 4, 'white', '#dedcd4'); wall(P, z, 4, 6.6, 'glass'); wall(P, z, 6.6, 7.4, 'ribbed', '#8d9599'); cap(P, z + 7.4, 'ribbed', '#838b8e'); }
  { const x = -305, y = 503, z = C.groundZ(x, y), R = 15.5, at = (a, q, h) => V(x + Math.cos(a) * q, z + h, -(y + Math.sin(a) * q)), n = 7, a0 = 1.95, w = (Math.PI * 1.06) / n; // the BRDC's clubhouse: a half circle under a white canopy with a peak over every bay
    for (let k = 0; k < n; k++) { const a = a0 + k * w, b = a + w, m = (a + b) / 2, tip = at(m, R * 0.72, 10.4), hub = V(x + 3, z + 7.6, -(y - 1)); K.face('glass', [at(a, R - 2.5, 0), at(b, R - 2.5, 0), at(b, R - 2.5, 6), at(a, R - 2.5, 6)]); K.box('concrete', { at: (t, o, h) => at(a + w * t, R - 2.6 + o, h) }, [0, 1], [0, 2.4], [3, 3.3]); for (const [p, q] of [[at(a, R, 6.2), at(m, R - 0.6, 7.2)], [at(m, R - 0.6, 7.2), at(b, R, 6.2)], [at(b, R, 6.2), hub], [hub, at(a, R, 6.2)]]) K.face('membrane', [p, q, tip]); K.pipe('paint', at(a, R - 0.4, 0), at(a, R, 6.2), 0.09, 5, PIPE); K.pipe('steel', at(a, R - 0.4, 4.3), at(b, R - 0.4, 4.3), 0.04, 4); }
    const F = frame([-307, 516], [-289, 501], z); K.box('white', F, [0, F.l], [-9, 3.5], [-1, 6.4], '#d8cfbd', 'b'); for (const o of [-9.06, 3.5]) for (const h of [0.6, 3.6]) for (let s = 1; s < F.l - 1.5; s += 2.7) K.box('glass', F, [s, s + 1.5], [o, o + 0.06], [h, h + 1.7]); K.box('paint', F, [-0.3, F.l + 0.3], [-9.3, 3.8], [6.3, 6.75], '#5a6168'); K.box('ribbed', F, [5, 9], [-6, -2], [6.7, 8.3], '#9aa0a3'); }
}

/** The Porsche Experience Centre beside the Hangar Straight: a dark glass ring round a courtyard, with a wing for the workshop. */
function ringHouse(C, site) {
  const x = 124, y = -746.5, z = C.groundZ(x, y), K = site.kitAt(x, y), n = 36, R = 14.3, q = 7, at = (k, d, h) => V(x + Math.cos((k * 2 * Math.PI) / n) * d, z + h, -(y + Math.sin((k * 2 * Math.PI) / n) * d));
  for (let k = 0; k < n; k++) { const put = (d0, h0, d1, h1, m, c) => K.face(m, [at(k, d0, h0), at(k + 1, d0, h0), at(k + 1, d1, h1), at(k, d1, h1)], c); put(R - 1, -1, R - 1, 3.7, 'sky'); put(R, 3.7, R, 4.6, 'paint', '#d9dcdd'); put(R - 0.7, 4.6, R - 0.7, 7.6, 'sky'); put(R + 0.4, 7.6, R + 0.4, 8.5, 'paint', '#2a2d31'); put(R + 0.4, 8.5, q, 8.9, 'ribbed', '#3c4146'); put(q, -1, q, 8.9, 'sky'); put(R, 3.7, R - 1, 3.7, 'paint', '#c4c9cb'); }
  K.pipe('white', V(x, z - 1, -y), V(x, z + 4, -y), 4, 20, '#cfd2d2'); K.pipe('ribbed', V(x, z + 4, -y), V(x, z + 4.6, -y), 4.4, 20, '#9aa0a3', 1); const F = frame([134, -752], [152, -756], z); K.box('ribbed', F, [0, F.l], [0, 14], [-1, 6.2], '#4a5056'); K.box('sky', F, [1, F.l - 1], [-0.1, 0], [0.3, 3.6]);
}
/** Aston Martin's factory over the road, and the museum in the old wartime hangar. */
function factories(C, site) {
  for (const [k, h] of [[82, 11], [980, 10], [981, 12]]) { const P = corners(C.scenery.buildings[k]), z = Math.max(...P.map((p) => C.groundZ(...p))), K = site.townAt(...P[0]); P.forEach((p, i) => { const q = P[(i + 1) % P.length], face = (y0, y1, m, c) => K.face(m, [V(p[0], z + y0, -p[1]), V(q[0], z + y0, -q[1]), V(q[0], z + y1, -q[1]), V(p[0], z + y1, -p[1])], c); face(-2, 1, 'concrete'); face(1, h - 1.4, 'sky'); face(h - 1.4, h, 'ribbed', '#dfe3e1'); face(h * 0.5, h * 0.5 + 0.5, 'paint', '#1c4f41'); }); for (const t of THREE.ShapeUtils.triangulateShape(P.map((p) => new THREE.Vector2(...p)), [])) K.face('ribbed', t.map((i) => V(P[i][0], z + h, -P[i][1])), '#a7adaf'); }
  const P = corners(C.scenery.buildings[51]), { F, D } = boxed(C, P, unit(...longest(P))), l = F.l, K = site.townAt(...P[0]); K.box('ribbed', F, [0, l], [0, D], [-2, 7.4], '#5d6a62', 'tb'); const N = 8, a = (q) => [D * (0.5 - 0.5 * Math.cos((Math.PI * q) / N)), 7.4 + 3.6 * Math.sin((Math.PI * q) / N)]; for (let q = 0; q < N; q++) { const [o, y] = a(q), [e, t] = a(q + 1); K.face('ribbed', [F.at(-0.6, o, y), F.at(l + 0.6, o, y), F.at(l + 0.6, e, t), F.at(-0.6, e, t)], '#dfe1de'); for (const s of [0, l]) K.face('ribbed', [F.at(s, o, 7.3), F.at(s, e, 7.3), F.at(s, e, t), F.at(s, o, y)], '#75827a'); } K.box('sky', F, [l * 0.35, l * 0.65], [-0.1, 0], [0, 6]);
}

/** Lodges with terraces that look over the fence at Maggotts (Escapade). Their outlines are on the map; their look is a guess. */
function lodge(C, site, k, { F, l, w, lo }) {
  const K = site.kitAt(...F.ground(l / 2, w / 2)), wood = ['#8a6a4b', '#5b5148', '#a08262', '#77706a'][k % 4], H = 6.1; K.box('wood', F, [0, l], [0, w], [lo, 3], wood, 'tb'); K.box('white', F, [0.6, l], [0.8, w - 0.8], [3, H], k % 3 ? '#e9e6de' : '#5a5f63', 'tb'); K.box('concrete', F, [0, l], [0, w], [2.85, 3.1], '#cfcbc0'); K.box('ribbed', F, [-0.5, l + 0.6], [-0.3, w + 0.3], [H, H + 0.35], '#4a4f54');
  for (const o of [-0.05, w]) K.box('sky', F, [1, l - 1.2], [o, o + 0.05], [0.2, 2.6]); for (const o of [0.72, w - 0.8]) K.box('sky', F, [1.4, l - 1], [o, o + 0.06], [3.3, 5.6]); for (const s of [-0.05, l]) K.box('sky', F, [s, s + 0.05], [1.4, w - 1.4], [0.4, 5.5]); for (const o of [0.06, w - 0.06]) rail(K, F, [0, l], o, 3.1);
}

/** Big screens for the grandstands, on steel legs: x, y, and the point they face. Real ones stand somewhere else every year. */
export const SCREENS = [[330, -250, 420, -190], [-575, -690, -690, -720], [-213, -1026, -215, -1160], [225, 520, 330, 580]];
function screens(C, site) {
  const mat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.35, emissive: 0xffffff, emissiveIntensity: 0.55, emissiveMap: canvasTexture(1024, 576, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5f7f9c'); g.addColorStop(0.42, '#a9b6bd'); g.addColorStop(0.43, '#4b6a35'); g.addColorStop(0.6, '#57753c'); g.addColorStop(0.61, '#55565a'); g.addColorStop(1, '#38393c'); c.fillStyle = g; c.fillRect(0, 0, w, h); // a wide shot of the track, and the running order down its side
    c.fillStyle = '#d9d9d4'; c.beginPath(); c.moveTo(0, h * 0.72); c.lineTo(w, h * 0.63); c.lineTo(w, h * 0.645); c.lineTo(0, h * 0.75); c.fill(); for (const [x, y, k, q] of [[600, 420, 1, '#b4121c'], [770, 392, 0.7, '#e06a12'], [880, 378, 0.5, '#27b8a4']]) { c.fillStyle = '#111'; c.fillRect(x - 70 * k, y + 14 * k, 150 * k, 16 * k); c.fillStyle = q; c.fillRect(x - 60 * k, y, 130 * k, 20 * k); } c.fillStyle = 'rgba(12,14,20,.88)'; c.fillRect(24, 24, 210, 500); c.font = '700 30px "Titillium Web", system-ui'; c.textBaseline = 'middle';
    ['HAM', 'NOR', 'RUS', 'VER', 'PIA', 'LEC', 'ANT', 'ALB', 'SAI', 'ALO', 'GAS', 'HAD'].forEach((n, k) => { c.fillStyle = '#e8e8e4'; c.fillText(`${k + 1}`, 40, 56 + k * 39); c.fillText(n, 104, 56 + k * 39); }); }, { wrap: false }) });
  for (const [x, y, tx, ty] of SCREENS) { const l = Math.hypot(tx - x, ty - y), u = [-(ty - y) / l, (tx - x) / l], z = C.groundZ(x, y), F = frame([x - u[0] * 5.5, y - u[1] * 5.5], [x + u[0] * 5.5, y + u[1] * 5.5], z), K = site.kitAt(x, y); K.box('dark', F, [-0.2, 11.2], [-0.5, 0], [3.8, 10.4]); for (const s of [0.6, 5.5, 10.4]) { K.pipe('steel', F.at(s, -0.7, -0.3), F.at(s, -0.7, 10.4), 0.13, 5); K.pipe('steel', F.at(s, -4, -0.3), F.at(s, -0.7, 8), 0.09, 4); } K.box('concrete', F, [0, 11], [-4.4, 0], [-0.4, 0.5]);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 6.08), mat); m.position.copy(F.at(5.5, 0.06, 7.1)); m.rotation.y = Math.atan2(tx - x, -(ty - y)); m.name = 'screen'; site.group.add(m); }
}

/** Small tents of the campsites, in loose rows on the striped fields behind Club and Vale and north of Woodcote. The fields are real, each tent is made up. */
const CAMPS = [[-757, -1035, -640, -960, -43], [-750, -950, -600, -870, -43], [-690, -1160, -560, -1090, 8], [-700, 640, -600, 715, 28]];
function campsites(C, site) {
  const spots = [], wall = {}; for (const [x0, y0, x1, y1, deg] of CAMPS) { const a = (deg * Math.PI) / 180, c = Math.cos(a), n = Math.sin(a), mx = (x0 + x1) / 2, my = (y0 + y1) / 2; for (let u = -110; u < 110; u += 5.2) for (let v = -90; v < 90; v += 7.5) { if (r() < 0.45) continue; const p = u + 2 * r(), q = v + 2.5 * r(), x = mx + p * c - q * n, y = my + p * n + q * c; if (x < x0 || x > x1 || y < y0 || y > y1) continue; C.track.wall(x, y, wall); if (wall.d < -8) spots.push([x, y, a]); } }
  const g = new THREE.SphereGeometry(1, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), m = new THREE.InstancedMesh(g, flooded(new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide }), site.flood, 0.2), spots.length), M = new THREE.Matrix4(), e = new THREE.Color(), COL = ['#2f5a3a', '#4f7a4a', '#1f3f77', '#8b9298', '#c06a1c', '#7a1f28', '#c9c2ae', '#3a5f7a', '#55603a', '#23272c'];
  spots.forEach(([x, y, a], i) => { m.setMatrixAt(i, M.makeRotationY(a + (r() - 0.5) * 0.8).scale(V(1.5 + 0.9 * r(), 1.1 + 0.6 * r(), 1.1 + 0.5 * r())).setPosition(x, C.groundZ(x, y) - 0.05, -y)); m.setColorAt(i, e.set(COL[Math.floor(r() * COL.length)]).multiplyScalar(0.8 + 0.4 * r())); }); m.computeBoundingSphere(); m.castShadow = true; m.receiveShadow = true; m.name = 'camp'; site.group.add(m);
}

// ---------- British flags, which the shared sheet in flags.js doesn't have
function britishFlags(list, time, flood) {
  const W = 256, H = 154, tex = canvasTexture(W * 4, H, (c) => {
    const line = (x0, y0, x1, y1, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }, tile = (k, bg, fn) => { c.save(); c.beginPath(); c.rect(k * W, 0, W, H); c.clip(); c.translate(k * W, 0); c.fillStyle = bg; c.fillRect(0, 0, W, H); fn(); c.restore(); };
    const jack = () => { for (const [a, b] of [[0, H], [H, 0]]) { line(0, a, W, b, 30, '#e9e7e2'); line(0, a, W, b, 10, '#b5202c'); } line(W / 2, 0, W / 2, H, 52, '#e9e7e2'); line(0, H / 2, W, H / 2, 52, '#e9e7e2'); line(W / 2, 0, W / 2, H, 30, '#b5202c'); line(0, H / 2, W, H / 2, 30, '#b5202c'); };
    tile(0, '#1d2c5e', jack); tile(1, '#e9e7e2', () => { line(W / 2, 0, W / 2, H, 32, '#b5202c'); line(0, H / 2, W, H / 2, 32, '#b5202c'); }); tile(2, '#2a5ea8', () => { line(0, 0, W, H, 28, '#e9e7e2'); line(0, H, W, 0, 28, '#e9e7e2'); }); tile(3, '#b30f1c', () => { c.fillStyle = '#f4d11e'; c.font = '800 104px "Titillium Web", system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('44', W / 2, H / 2 + 6); });
  }, { wrap: false }), g = new THREE.PlaneGeometry(1, 1, 10, 3).translate(0.5, -0.5, 0), a = new Float32Array(list.length * 3); list.forEach((f, i) => a.set([[0, 0, 0, 0, 1, 1, 2, 3][Math.floor(r() * 8)], r() * 40, f.hang ? 0.12 : 0.75 + 0.4 * r()], i * 3)); g.setAttribute('iFlag', new THREE.InstancedBufferAttribute(a, 3));
  const mat = patch(new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.75 }), 'jack', { uniforms: { uFlagT: time }, vertHead: 'attribute vec3 iFlag; uniform float uFlagT;', vert: { uv_vertex: '@\nvMapUv = vec2((iFlag.x + 0.004 + 0.992 * uv.x) / 4.0, uv.y);', begin_vertex: '@\n{ float k = uv.x * iFlag.z, t = uFlagT * 5.2 + iFlag.y; transformed.z += k * (0.16 * sin(uv.x * 7.0 - t) + 0.07 * sin(uv.x * 13.0 + uv.y * 4.0 - t * 1.7)); transformed.y -= k * uv.x * (0.22 + 0.10 * sin(t * 0.31)); transformed.x *= 1.0 - 0.10 * k; }' } });
  flooded(sunThrough(mat, 0.45, [1, 1, 1]), flood, 0.25); const m = new THREE.InstancedMesh(g, mat, list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); list.forEach((f, i) => { m.setMatrixAt(i, M.compose(f.at, q.setFromEuler(e.set(0, f.yaw, 0)), new THREE.Vector3(f.w, f.h, f.w))); m.setColorAt(i, new THREE.Color().setScalar(0.72 + 0.28 * r())); }); m.computeBoundingSphere(); m.castShadow = true; m.receiveShadow = true; return m;
}

// ---------- paint finer than the look file can say, read off pictures from the cars of 2024 and 2025
/** Where a sky-blue line runs between the white line and the kerb, on the left: the exit of Luffield, and the start straight. [from, to] in metres along the lap. */
export const BLUE_LINE = [[2272, 2372], [5807, 46]];
/** Where white sawteeth stand on the green behind the white blocks of the kerb, on the left: the start straight only. */
export const TEETH = [[5807, 46]];
const RIM = 0.12, TOOTH = 0.95; // m from the kerb to the foot of a tooth, and from there to its tip
const within = (s, [from, to], L) => (((s - from) % L) + L) % L <= (((to - from) % L) + L) % L;
/** Every tooth as three points [metres along the lap, metres outside the white line]: two to a white block, the slope towards the coming cars and the tip at its far end. block: length of a kerb's block, which the kerb counts from the start line, dark first. */
export function sawteeth(T, block) {
  const out = []; for (let a = block; a + block < T.length; a += 2 * block) for (const k of [0, 1]) {
    const s0 = a + (k * block) / 2, s1 = s0 + block / 2, kerb = (s) => T.kerbL[Math.round(s / T.step) % T.n]; if (!TEETH.some((r) => within(s0, r, T.length) && within(s1, r, T.length)) || kerb(s0) < 0.5 || kerb(s1) < 0.5) continue;
    const foot = Math.max(kerb(s0), kerb(s1)) + RIM; out.push([[s0, foot], [s1, foot], [s1, foot + TOOTH]]);
  }
  return out;
}
function finePaint(C, flood) {
  const T = C.track, pos = [], col = [], idx = [], white = new THREE.Color('#dcdcd7'), blue = new THREE.Color('#5fa3dc');
  const put = (p, z, c) => { pos.push(p.x, z, -p.y); col.push(c.r, c.g, c.b); return pos.length / 3 - 1; }, clear = (p) => outsideLane(C.lane, p.x, p.y) > 0.1;
  for (const side of [1, -1]) { // a line as broad as on the pictures runs along the inner foot of every kerb, which rises from the white line in two steps (circuit.js)
    const w = side > 0 ? T.wl : T.wr, k = side > 0 ? T.kerbL : T.kerbR, up = (i, u) => (u < k[i] / 4 ? 0.002 + (0.0255 * u) / (k[i] / 4) : 0.0275 + (0.0275 * (u - k[i] / 4)) / (k[i] * 0.75)) + 0.004, at = (i, u) => ({ ...T.posAt(i * T.step, side * (w[i] + u)), u });
    for (let i = 0; i < T.n; i++) { const j = (i + 1) % T.n; if (k[i] < 0.5 || k[j] < 0.5 || !clear(at(i, 0.3)) || !clear(at(j, 0.3))) continue;
      const lined = side > 0 && BLUE_LINE.some((r) => within(i * T.step, r, T.length)); for (const [a, b, c] of [[0, 0.2, white], ...(lined ? [[0.2, 0.38, blue]] : [])]) { const [p, q, r, o] = [[i, a], [i, b], [j, a], [j, b]].map(([n, u]) => { const v = at(n, u); return put(v, v.z + up(n, u), c); }); idx.push(...(side > 0 ? [p, r, q, q, r, o] : [p, q, r, q, o, r])); } }
  }
  for (const tooth of sawteeth(T, C.scenery.paint.block)) { const P = tooth.map(([s, u]) => { const i = Math.round(s / T.step) % T.n; return T.posAt(s, T.wl[i] + u); }); if (!P.every(clear)) continue; const [a, b, c] = P.map((p) => put(p, Math.max(p.z, C.groundZ(p.x, p.y)) + 0.014, white)); idx.push(a, b, c); }
  const m = new THREE.Mesh(geometry(pos, idx, { color: [col, 3] }), wettable(flooded(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }), flood, 0.35), 'edge')); m.receiveShadow = true; m.renderOrder = 1; m.name = 'fine paint'; return m;
}

/** A row of tall tents with blue peaks, seen over the stands from Stowe in 2025: middles of the first and the last, on the sandy ground behind Vale. That they stood there is a guess from the direction they are seen in. */
export const PEAKS = { from: [-657, -855], to: [-595, -925], n: 9, r: 4.3, high: 13.5 };
function bluePeaks(C, site) {
  const { from, to, n, r: R, high } = PEAKS, K = site.town; for (let k = 0; k < n; k++) {
    const f = k / (n - 1), x = from[0] + (to[0] - from[0]) * f, y = from[1] + (to[1] - from[1]) * f, z = C.groundZ(x, y), H = high * (0.93 + 0.1 * r()), ring = [[R, 0], [R, 3], [R * 0.52, 5.2], [R * 0.2, H * 0.68], [0.05, H]], turn = r();
    for (let q = 0; q < 8; q++) { const [a, b] = [q, q + 1].map((e) => turn + (e * Math.PI) / 4), p = (u, e) => V(x + ring[u][0] * Math.cos(e), z + ring[u][1] - (u ? 0 : 0.6), -(y + ring[u][0] * Math.sin(e))); for (let u = 0; u < 4; u++) K.face('membrane', [p(u, a), p(u, b), p(u + 1, b), p(u + 1, a)], u ? (q % 4 ? '#2c56a0' : '#a9bfe0') : '#e7e8e6'); }
  }
}

/** The stands at Stowe wear yellow and lime since 2025. */
const LANDO = ['#d9d21c', '#d9d21c', '#c5d62a', '#b9c91f', '#e3dc3c', '#e06a12'], STOWE = [22, 26, 27];
function yellowStowe(C, chunks) {
  const c = new THREE.Color(), fronts = STOWE.map((k) => C.scenery.stands[k].front); for (const { group, center } of chunks) {
    if (!fronts.some((f) => { for (let i = 0; i < f.length; i += 2) if (Math.hypot(f[i] - center.x, f[i + 1] + center.z) < 45) return true; return false; })) continue;
    const a = group.geometry.attributes.iTint; for (let i = 0; i < a.count; i++) if (r() < 0.6) { c.set(LANDO[Math.floor(r() * LANDO.length)]); a.setXYZW(i, c.r, c.g, c.b, 0.92); } a.needsUpdate = true;
  }
}

/** White event tents: middle, long side, short side, bearing of the long side in degrees. The first four are on the satellite picture (the long one stands on the old runway); the rest are made up, on paved ground. */
export const TENTS = [[231.5, 281, 229, 21, 91], [-425.5, -762, 102, 12.5, 126.5], [-380.5, -21, 52, 13.5, 97.5], [-352, -73, 44, 13, -33.4], [-300, 690, 24, 14, 5], [-90, 690, 22, 12, 0], [-607, -868.5, 14, 13, -40], [-590, -844, 33, 8.5, -41], [330, 706, 20, 12, 0], [-340, -455, 26, 14, 55], [-300, -400, 26, 14, 55]];
/** Mapped buildings with a design of their own here. 25 is the Vale stand, 320 the fence round Aston Martin's whole site, 134 and 73 to 75 car parks and gardens in the picture. */
const TAKEN = new Set([11, 12, 13, 20, 23, 24, 25, 26, 30, 33, 39, 41, 51, 73, 75, 82, 206, 320, 980, 981, ...Array.from({ length: 25 }, (_, k) => 88 + k)]);

export function build(C, flood, time) {
  const site = new Site(C, flood, PRINTS); site.jacks = []; site.M.sky = facade(flood); site.M.skin = site.M.paint; site.M.ribbed.metalness = 0.1; site.M.ribbed.color.multiplyScalar(1.3); // skin: paint on faces the sun only grazes, which would throw a pattern of shadow on themselves
 
  C.scenery.stands.forEach((st, k) => grandstand(C, site, st, STANDS[k])); for (const { front, depth, style } of TRACED) grandstand(C, site, { front, depth }, style);
  const { z } = wing(C, site); motorhomes(C, site); hotel(C, site); bridges(C, site, z); nationalPits(C, site); ringHouse(C, site); factories(C, site); screens(C, site); campsites(C, site); bluePeaks(C, site); site.group.add(finePaint(C, flood));
  TENTS.forEach(([x, y, l, w, deg], k) => { const a = (deg * Math.PI) / 180, u = [Math.cos(a), Math.sin(a)], c = [x - (u[0] * l) / 2 - (u[1] * w) / 2, y - (u[1] * l) / 2 + (u[0] * w) / 2]; marquee(site.town, frame(c, [c[0] + u[0] * l, c[1] + u[1] * l], C.groundZ(x, y)), l, w, -1.5, site.tents, k * 3 + 1); });
  small(C, site, { taken: TAKEN, special: (k, q) => { const e = k === 85 || (k >= 135 && k <= 202 && C.scenery.buildings[k].p[0] > 330); if (e) lodge(C, site, k, q); return e; } });
  for (const f of site.jacks) if (f.pole) site.kitAt(f.at.x, -f.at.z).pipe('steel', V(f.at.x, f.at.y - 4.6, f.at.z), V(f.at.x, f.at.y + 0.1, f.at.z), 0.05, 5);
  const chunks = site.finish(time); yellowStowe(C, chunks); site.group.traverse((o) => { if (o.name === 'skin' || o.name === 'sky') o.castShadow = false; if (o.name === 'skin') o.receiveShadow = false; }); const jacks = britishFlags(site.jacks, time, flood); site.group.add(jacks);
  return { group: site.group, chunks, update: (night) => { site.update(night); site.M.sky.emissiveIntensity = 0.42 * night; }, draws: (b) => (b.k === 'tower' ? null : 'all') };
}
