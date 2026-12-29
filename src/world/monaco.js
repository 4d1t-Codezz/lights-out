// Monaco on race weekend: the pit building between the start straight and the harbour, and the grandstands that are only put up for these few weeks.
// Real: the place and length of the pit building, with its garages on the harbour side; the shoreline, quays and jetties (OpenStreetMap); where the boats are moored (mapped from the satellite picture).
// Judged by eye from pictures: storeys, colours, banners, the shapes of the boats. Set by hand: the sea stands at -7.2 m on the scale of the height data, about a metre below the quay by the pool, because the data has no quay walls.
import * as THREE from 'three';
import { NOISE, flooded, geometry, loadTexture, patch, pitBuilding, rng } from './util.js';
import { frame } from './build.js';
import { PIPE, Site, banner, bleachers, facing, inside, rail } from './stands.js';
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

const pairs = (list) => { const P = []; for (let i = 0; i < list.length; i += 2) P.push([list[i], list[i + 1]]); return P; };
// The shoreline, counter-clockwise round the land: Quai Antoine, the long jetty, the port, the sea front to Larvotto, then inland and back round the Rock. SHORE is how many of its corners have a quay wall.
const SHORE = 193, SEA = -7.2, LAND = pairs([182,-521,183,-518,185,-516,192,-513,196,-513,200,-514,202,-512,198,-510,196,-508,195,-505,196,-501,195,-499,191,-497,190,-493,192,-491,196,-486,191,-481,192,-473,195,-468,198,-432,208,-420,231,-392,265,-350,295,-315,284,-308,336,-242,392,-175,507,-32,485,-16,260,-287,249,-278,208,-285,164,-248,152,-187,113,-195,116,-214,117,-216,120,-229,132,-227,148,-310,148,-313,154,-342,139,-346,134,-347,131,-348,122,-350,89,-360,56,-369,54,-370,10,-382,6,-382,-4,-385,-28,-394,-42,-398,-97,-414,-119,-342,-103,-337,-99,-333,-101,-328,-107,-325,-143,-336,-147,-341,-146,-346,-140,-348,-126,-344,-104,-416,-135,-425,-137,-425,-164,-433,-169,-434,-186,-439,-196,-402,-205,-398,-212,-394,-217,-390,-223,-385,-229,-379,-238,-366,-244,-355,-249,-342,-255,-313,-259,-292,-257,-278,-259,-265,-264,-239,-262,-239,-250,-236,-239,-293,-236,-292,-233,-292,-245,-236,-206,-228,-193,-288,-189,-288,-187,-287,-183,-286,-211,-141,-215,-142,-222,-143,-211,-200,-213,-201,-212,-205,-250,-212,-260,-155,-263,-156,-265,-156,-254,-213,-271,-216,-286,-140,-293,-131,-303,-127,-315,-128,-316,-107,-315,-87,-314,-76,-312,-66,-307,-47,-303,-35,-297,-22,-293,-14,-284,2,-245,8,-172,18,-99,29,-94,30,-87,31,-70,33,-56,24,-41,25,-10,30,-12,41,77,53,101,-70,89,-72,92,-88,96,-108,135,-101,129,-71,107,48,176,66,181,68,189,69,191,70,222,78,224,80,243,86,268,92,280,62,322,-41,341,-34,344,-30,290,102,297,105,303,113,299,116,306,124,307,129,344,176,328,212,361,257,354,276,376,304,368,322,386,344,378,362,388,377,379,397,377,402,375,405,374,408,376,448,376,458,396,458,409,487,454,468,424,394,418,397,415,391,422,389,415,374,422,372,409,341,434,330,446,361,475,350,541,510,557,530,607,563,628,589,641,620,643,654,636,687,576,794,760,1400,-1500,1400,-1500,-560,-669,-563,-660,-568,-638,-580,-617,-586,-596,-594,-578,-599,-565,-603,-544,-606,-511,-622,-502,-628,-494,-637,-479,-654,-476,-662,-473,-675,-458,-687,-447,-708,-435,-734,-428,-741,-413,-741,-402,-734,-390,-723,-383,-714,-370,-713,-359,-718,-349,-720,-337,-728,-327,-733,-320,-744,-309,-762,-296,-785,-286,-793,-264,-791,-255,-795,-248,-801,-229,-806,-203,-806,-193,-806,-177,-806,-161,-806,-149,-806,-127,-801,-96,-758,-81,-753,-52,-718,-39,-706,-26,-697,-1,-678,9,-665,21,-655,43,-673,71,-682,163,-544,177,-530]);
const reach = (x, y) => { let d = 1e9; for (let i = 0; i < SHORE; i++) { const [ax, ay] = LAND[i], [bx, by] = LAND[i + 1], u = bx - ax, v = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * u + (y - ay) * v) / (u * u + v * v || 1))); d = Math.min(d, Math.hypot(ax + u * t - x, ay + v * t - y)); } return d; }; // metres to the nearest quay

/** The ground leaves out whatever the shared water picture marks as sea. That picture counts moored boats and pontoons as land, which leaves them lying flat on the water, so here it is drawn again from the shoreline. */
function shoreMask(C) {
  const g = C.json.ground, t = loadTexture(C.dir + 'water.png', { wrap: false }), c = document.createElement('canvas'); c.width = g.w >> 1; c.height = g.h >> 1; const x = c.getContext('2d'), k = c.width / (g.w * g.g);
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000'; x.beginPath(); for (const [a, b] of LAND) x.lineTo((a - g.x0) * k, c.height - (b - g.y0) * k); x.fill();
  const swap = () => { if (!t.image) { setTimeout(swap, 50); return; } t.dispose(); t.image = c; t.flipY = true; t.onUpdate = null; t.needsUpdate = true; }; swap();
}

const smoothSea = (time) => patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.07, metalness: 0 }), 'port', { uniforms: { uTime: time }, vertHead: 'varying vec2 vQ;', vert: { begin_vertex: '@\nvQ = position.xz;' },
  fragHead: `varying vec2 vQ; uniform float uTime; ${NOISE}
    float wv(vec2 p) { return nNoise(p * 0.22 + uTime * 0.10) + 0.5 * nNoise(p * 0.8 - uTime * vec2(0.22, 0.12)) + 0.22 * nNoise(p * 2.6 + uTime * vec2(0.1, 0.45)); }`,
  frag: { color_fragment: `@
      { float open_ = smoothstep(150.0, 700.0, vQ.x * 0.55 + vQ.y * 0.8); // the shelter of the port, and the deep water outside the jetties
        diffuseColor.rgb = mix(vec3(0.010, 0.052, 0.058), vec3(0.006, 0.030, 0.062), open_) * (0.8 + 0.4 * nNoise(vQ * 0.013)); }`,
    normal_fragment_maps: `{ float e = 0.15, h = wv(vQ), k = (0.055 + 0.05 * smoothstep(150.0, 700.0, vQ.x * 0.55 + vQ.y * 0.8)) * (1.0 - 0.75 * smoothstep(60.0, 600.0, length(vViewPosition)));
      vec3 nw = normalize(vec3(-(wv(vQ + vec2(e, 0.0)) - h) / e * k, 1.0, -(wv(vQ + vec2(0.0, e)) - h) / e * k)); normal = normalize((viewMatrix * vec4(nw, 0.0)).xyz); }` } });

/** A motor yacht L metres long and W wide: a flared hull, and `decks` storeys of dark glass under white roofs that step back towards the bow. Built along x with its bow at +x; y 0 is the waterline. */
function yacht(L, W, decks, { mast = false, hull = '#f3f3f0', step = 2.35 } = {}) {
  const p = [], c = [], g = [], N = 12, free = 0.55 + L * 0.036, tint = new THREE.Color(), put = (V, col, glass = 0) => { tint.set(col); for (let i = 1; i + 1 < V.length; i++) for (const v of [V[0], V[i], V[i + 1]]) { p.push(...v); c.push(tint.r, tint.g, tint.b); g.push(glass); } };
  const half = (t) => (W / 2) * Math.min(1, 0.86 + 0.5 * t) * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.42) / 0.58) ** 2.3)), top = (t) => free * (0.86 + 0.5 * t * t), X = (t, h) => (t - 0.5) * L + (t > 0.6 ? (h * 0.55 * (t - 0.6)) / 0.4 : 0);
  for (const e of [1, -1]) for (let k = 0; k < N; k++) { const a = k / N, b = (k + 1) / N, P = (t, f) => { const h = -0.5 + (top(t) + 0.5) * f; return [X(t, h), h, e * half(t) * (0.72 + 0.28 * f ** 0.6)]; }; for (const [f0, f1, col] of [[0, 0.2, '#23272d'], [0.2, 0.62, hull], [0.62, 1, hull]]) { const q = [P(a, f0), P(b, f0), P(b, f1), P(a, f1)]; put(e > 0 ? q : q.reverse(), col); } }
  for (let k = 0; k < N; k++) { const a = k / N, b = (k + 1) / N; put([[X(a, top(a)), top(a), half(a)], [X(b, top(b)), top(b), half(b)], [X(b, top(b)), top(b), -half(b)], [X(a, top(a)), top(a), -half(a)]], a < 0.28 ? '#b08a5c' : '#dcd8cc'); } put([[X(0, 0), -0.5, -half(0) * 0.72], [X(0, 0), -0.5, half(0) * 0.72], [X(0, 0), top(0), half(0)], [X(0, 0), top(0), -half(0)]], hull);
  const room = (x0, x1, w, h0, h1, col, glass, rake = 0) => { const R = (h, s) => [[x0, h, w * s], [x1 - (x1 - x0) * 0.22 - rake * (h - h0), h, w * s], [x1 - rake * (h - h0), h, w * 0.45 * s], [x1 - rake * (h - h0), h, -w * 0.45 * s], [x1 - (x1 - x0) * 0.22 - rake * (h - h0), h, -w * s], [x0, h, -w * s]], a = R(h0, 1), b = R(h1, 1); a.forEach((q, i) => { const j = (i + 1) % 6; put([q, a[j], b[j], b[i]], col, glass); }); put(b, col); };
  let h = top(0.3) + 0.02; for (let k = 0; k < decks; k++) { const f = k / Math.max(1, decks), x0 = -L * (0.3 - 0.07 * k * (decks > 5 ? 0.15 : 1)), x1 = L * (0.3 - (0.13 * k) / Math.sqrt(decks)), w = (W / 2) * (0.86 - 0.16 * f), s = L < 16 ? 1.3 : step; room(x0, x1, w * 0.93, h, h + 0.4 * s, '#f1f0ec', 0, 0.5); room(x0, x1 - 0.2 * s, w * 0.92, h + 0.4 * s, h + 0.8 * s, '#0c1218', 1, 0.7); room(x0 - L * 0.05, x1 - 0.1 * s, w, h + 0.8 * s, h + s, '#f6f5f1', 0, 0.4); h += s; }
  if (L > 24) { room(-L * 0.12, -L * 0.04, W * 0.1, h, h + 1.6, '#eceae5', 0, -0.4); room(-L * 0.1, -L * 0.07, W * 0.24, h + 1.1, h + 1.3, '#e8e6e0', 0); room(-L * 0.092, -L * 0.082, 0.1, h + 1.3, h + 3.6, '#d9d9d6', 0); }
  if (mast) { const m = L * 1.25, box = (x, y0, y1, w) => room(x - w, x + w, w, y0, y1, '#d4d7d8', 0); box(L * 0.06, free, m, 0.09); room(-L * 0.36, L * 0.05, 0.12, free + 1.7, free + 2.1, '#2f4a6d', 0); for (const [x, y] of [[L * 0.48, free], [-L * 0.48, free]]) put([[x, y, 0.02], [x, y, -0.02], [L * 0.06, m, -0.02], [L * 0.06, m, 0.02]], '#7e8487'); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); q.setAttribute('aPane', new THREE.Float32BufferAttribute(g, 1)); q.computeVertexNormals(); return q;
}

/** Port Hercule: the sea, the quay walls, decks where the height data sinks below them, pontoons, and the boats of race week. */
function harbour(C, site, time) {
  const g = site.group, K = site.near, lo = SEA - 2.5, far = 7000; shoreMask(C);
  const sea = new THREE.Mesh(geometry([-660, SEA, far, far, SEA, far, far, SEA, -far, -660, SEA, -far], [0, 1, 2, 0, 2, 3]), smoothSea(time)); sea.receiveShadow = true; g.add(sea);
  // walls of cut stone with a pale coping; where the land behind is lower than a quay would be, the wall stands up to quay height
  const high = LAND.slice(0, SHORE).map(([x, y], i) => { const [u, v] = LAND[i + 1], l = Math.hypot(u - x, v - y) || 1; return Math.max(i < 54 ? -5.9 : -6.2, C.groundZ((x + u) / 2 - ((v - y) / l) * 2, (y + v) / 2 + ((u - x) / l) * 2)); });
  for (let i = 0; i + 1 < SHORE; i++) { const [a, b] = [LAND[i], LAND[i + 1]], F = frame(b, a, 0), h = high[i], h1 = i ? high[i - 1] : h; if (F.l < 0.3) continue; K.box('stone', F, [0, F.l], [-0.15, 0.6], [lo, h], '#a39a88', 'tb'); K.box('concrete', F, [-0.3, F.l + 0.3], [-0.25, 1.1], [h - 0.12, h + 0.14], '#c6c0b2', 'b'); if (Math.abs(h1 - h) > 0.4) K.box('stone', F, [F.l - 0.5, F.l], [-0.1, 6], [lo, Math.max(h, h1)], '#a39a88', 'b'); for (let s = 5; s < F.l - 2; s += 11) { K.pipe('paint', F.at(s, 0.6, h + 0.1), F.at(s, 0.6, h + 0.55), 0.13, 6, '#2b2e31'); if (s % 3 < 1.5) K.pipe('dark', F.at(s + 4, -0.3, h - 0.9), F.at(s + 6, -0.3, h - 0.9), 0.32, 6); } }
  // decks, wearing the satellite picture like the ground does
  const G = C.json.ground, photo = flooded(new THREE.MeshStandardMaterial({ map: loadTexture(C.dir + 'sat.jpg', { srgb: true, wrap: false, preview: C.dir + 'sat_s.jpg' }), roughness: 0.95 }), site.flood, 1);
  const deck = (P, z) => { const S = P.map(([x, y]) => new THREE.Vector2(x, y)), idx = THREE.ShapeUtils.triangulateShape(S, []).flat(), pos = [], uv = []; for (const [x, y] of P) { pos.push(x, z, -y); uv.push((x - G.x0) / (G.w * G.g), (y - G.y0) / (G.h * G.g)); } const m = new THREE.Mesh(geometry(pos, idx, { uv: [uv, 2] }), photo); m.receiveShadow = true; g.add(m); };
  deck([...LAND.slice(0, 55), [-90, -445], [0, -430], [60, -420], [100, -440], [130, -500], [163, -544]], -5.95); deck([...LAND.slice(54, 66), [-100, -430]], -6.25); deck(LAND.slice(132, 138), -6.2); deck([...LAND.slice(147, 152)], -6.2);
  // pontoons, as the satellite picture shows them
  for (const [ax, ay, bx, by, w] of [[-75, -390, -41, -262, 5], [-15, -380, 9, -282, 5], [42, -365, 55, -310, 5], [-96, 29, -86, -90, 6]]) { const F = frame([ax, ay], [bx, by], SEA); K.box('concrete', F, [0, F.l], [-w / 2, w / 2], [-0.6, 0.75], '#b9b5aa', 'b'); K.box('wood', F, [0, F.l], [-w / 2 + 0.5, w / 2 - 0.5], [0.75, 0.8], '#a48d6c', 'b'); for (let s = 4; s < F.l; s += 12) for (const o of [-w / 2 + 0.3, w / 2 - 0.3]) { K.box('white', F, [s, s + 0.35], [o - 0.15, o + 0.15], [0.75, 1.75], '#dfe3e4', 'b'); K.box('lamp', F, [s, s + 0.35], [o - 0.1, o + 0.1], [1.75, 1.82]); } }
  // the boats, bow away from the quay they are tied to
  const mat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.04, emissive: 0xffcf94, emissiveIntensity: 0, side: THREE.DoubleSide }), 'yacht', { vertHead: 'attribute float aPane; varying float vPane; varying vec3 vBoat;', vert: { begin_vertex: '@\nvPane = aPane; vBoat = position;' }, fragHead: `varying float vPane; varying vec3 vBoat; ${NOISE}`, frag: { roughnessmap_fragment: '@\nroughnessFactor = mix(roughnessFactor, 0.08, vPane);', emissivemap_fragment: '@\ntotalEmissiveRadiance *= vPane * step(0.35, nHash(floor(vBoat.xy * vec2(0.45, 0.42)) + 2.0));' } }); flooded(mat, site.flood, 0.4);
  const kinds = [[10, 3.3, 1, {}], [12, 3.8, 1, { hull: '#24364f' }], [13, 3.9, 0, { mast: true }], [21, 5.4, 2, {}], [23, 5.8, 2, { hull: '#e9e4d6' }], [38, 7.6, 3, {}], [44, 8.4, 3, { hull: '#1f2f49' }], [64, 11.4, 4, {}], [190, 25, 9, { step: 2.9 }]].map(([L, W, n, o]) => ({ L, W, geo: yacht(L, W, n, o), at: [] })), up = new THREE.Vector3(0, 1, 0), free = [];
  const moor = (k, x, y, a, l, w) => { const q = kinds[k], e = l / q.L; q.at.push([new THREE.Matrix4().compose(new THREE.Vector3(x, SEA, -y), new THREE.Quaternion().setFromAxisAngle(up, a), new THREE.Vector3(e, Math.min(1.25, 0.4 + 0.6 * e), Math.min(1.3, w / q.W))), r()]); };
  for (const [x, y, a, l, w] of C.scenery.boats) { const ux = (Math.cos(a) * l) / 2, uy = (Math.sin(a) * l) / 2; if (inside(LAND, x, y) || inside(LAND, x + ux * 0.8, y + uy * 0.8) || inside(LAND, x - ux * 0.8, y - uy * 0.8)) continue; const turn = reach(x + ux, y + uy) < reach(x - ux, y - uy) ? Math.PI : 0, q = r(), k = l < 15 ? (q < 0.4 ? 0 : q < 0.62 ? 1 : 2) : l < 29 ? (q < 0.5 ? 3 : 4) : l < 50 ? (q < 0.65 ? 5 : 6) : 7; moor(k, x, y, a + turn, Math.min(l, 85), w); free.push([x, y, l]); }
  moor(8, 374, -124, Math.atan2(271, 225), 190, 25); // the cruise ship the satellite picture shows along the jetty
  for (const { geo, at } of kinds) if (at.length) { const m = new THREE.InstancedMesh(geo, mat, at.length); at.forEach(([M, q], i) => { m.setMatrixAt(i, M); m.setColorAt(i, new THREE.Color().setScalar(0.86 + 0.14 * q)); }); m.computeBoundingSphere(); m.castShadow = m.receiveShadow = true; g.add(m); }
  return { update(night) { mat.emissiveIntensity = 0.75 * night; } };
}

export function build(C, flood, time) {
  const site = new Site(C, flood, PRINTS), drawn = new Map();
  for (const b of C.scenery.buildings) if (b.k === 'pit') drawn.set(b, 'all');
  pits(C, site); const port = harbour(C, site, time);
  for (const st of STANDS) { const front = standFront(st, C.track); bleachers(C, site.kitAt(front[0], front[1]), { front, depth: st.depth }, st.style, site.blocks, site.cloths, site.flags); }
  for (const f of site.flags) if (f.kind === undefined || f.kind < 4) f.kind = 4 + Math.floor(r() * 8); // the first four flags on the shared sheet are another country's
  return { group: site.group, chunks: site.finish(time), draws: (b) => drawn.get(b), update(night) { site.update(night); port.update(night); } };
}
