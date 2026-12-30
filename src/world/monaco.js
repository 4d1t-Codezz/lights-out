// Monaco on race weekend: the pit building between the start straight and the harbour, and the grandstands that are only put up for these few weeks.
// Real: the place and length of the pit building, with its garages on the harbour side; the shoreline, quays and jetties (OpenStreetMap); where the boats are moored (mapped from the satellite picture).
// Judged by eye from pictures: storeys, colours, banners, the shapes of the boats. Set by hand: the sea stands at -7.2 m on the scale of the height data, about a metre below the quay by the pool, because the data has no quay walls.
import * as THREE from 'three';
import { NOISE, canvasTexture, flooded, geometry, loadTexture, patch, pitBuilding, rng, toWall } from './util.js';
import { Kit, frame } from './build.js';
import { PIPE, Site, banner, bleachers, facing, hash, inside, rail } from './stands.js';
import { Fronts } from './neon.js';
import { standFront } from './vegas.js';
import { BOX, O, Parts, glowMat } from './parts.js';
import { PLACE } from './places.js';

const r = rng(1929), PALE = '#e4e3de';
const PRINTS = [['#b3141f', '#f4f2ec', 'GRAND PRIX DE MONACO'], ['#f1eee6', '#b3141f', 'MONACO'], ['#1b2740', '#ecebe6', 'PRINCIPAUTÉ DE MONACO'], ['#e9e6dc', '#1d2430', 'GRAND PRIX DE MONACO'], ['#b3141f', '#f4f2ec', 'FORMULA 1'], ['#24476b', '#f0eee6', 'PORT HERCULE'], ['#a81c30', '#f0e6df', 'CASINO DE MONTE-CARLO'], ['#17181b', '#e9e9e6', 'FORMULA 1']];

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
  const K = site.near, B = pitBuilding(C), L = C.lane, z = Math.max(...[...L.boxes].map((s) => L.z[Math.round(s)] - 0.02)), F = L.right > 0 ? frame(B.a, B.b, z) : frame(B.b, B.a, z), l = F.l, T1 = 5.7, T2 = 9.5, TOP = 13.2, n = Math.round(l / 6.1), w = l / n, folk = Array.from({ length: Math.ceil(n / 5) }, () => []), o_ = {};
  // the real building bends with the road; this straight one gets shallower where the barrier of the straight comes near, and stops where there is no room for rooms
  const room = (s) => { let e = 3; for (; e < B.depth + 1; e += 0.25) { C.track.wall(...F.ground(s, e), o_); if (o_.d > -1.2) break; } return Math.min(B.depth, e - 0.8); }, D = Array.from({ length: n }, (_, k) => Math.min(room(k * w), room((k + 1) * w)));
  for (let k = 0; k < n; k++) {
    const d = D[k]; if (d < 6) continue; const a = k * w, e = a + w, s = [a, e], crowd = folk[Math.floor(k / 5)], stair = k % 11 === 5 && d > B.depth - 0.5;
    // floors and the glass set back behind a gallery on the pit side
    for (const [h, out] of [[T1, -2.2], [T2, -1.2]]) { K.box('white', F, s, [out, d], [h - 0.3, h + 0.12], PALE); K.box('glass', F, [a + 0.07, e - 0.07], [1.5, 1.6], [h + 0.12, h + 3.45]); K.box('paint', F, [a - 0.07, a + 0.07], [1.42, 1.66], [h + 0.12, h + 3.5], '#dfe1e2', 'tb'); rail(K, F, s, out + 0.1, h + 0.12); guests(F, crowd, s, out + 0.5, h + 0.12, 0.6, 1.2); }
    K.box('ribbed', F, s, [-1.9, d + 0.25], [TOP - 0.45, TOP], '#d9dad8'); K.box('paint', F, s, [-2, -1.88], [TOP - 0.55, TOP + 0.12], '#f0efeb'); if (d > 10) K.box('dark', F, s, [9.45, 9.55], [-1.5, T1 - 0.3]);
    // thin steel posts tie the galleries to the roof
    K.pipe('paint', F.at(a, -1.75, T1), F.at(a, -1.75, TOP - 0.5), 0.07, 6, PIPE); if (k % 2) K.pipe('paint', F.at(a, -1.75, T2 + 0.1), F.at(e, -1.75, TOP - 0.6), 0.025, 4, PIPE);
    // the back: pale panels with a joint at every module, a window band on each floor, grilles below
    K.box('white', F, s, [d - 0.15, d], [-2.2, TOP - 0.4], k % 7 === 3 ? '#cfd2d2' : PALE, 'tb'); K.box('dark', F, [e - 0.03, e + 0.03], [d, d + 0.02], [-2, TOP - 0.45]);
    if (!stair) for (const h of [T1 + 1, T2 + 1]) { K.box('glass', F, [a + 0.35, e - 0.35], [d, d + 0.03], [h, h + 1.75]); K.box('paint', F, [a + 0.25, e - 0.25], [d, d + 0.12], [h - 0.1, h], '#b9bcbd'); K.box('paint', F, [a + 0.2, e - 0.2], [d, d + 0.7], [h + 1.8, h + 1.86], '#8f9598'); }
    if (!stair) K.box('ribbed', F, [a + 0.5, e - 0.5], [d, d + 0.05], [0.2, 2.9], k % 3 ? '#8b9093' : '#5f666b');
    // stairs in open steel up the back wall
    if (stair) { for (let q = 0; q < 6; q++) { const h0 = (q * (T2 + 0.1)) / 6, h1 = ((q + 1) * (T2 + 0.1)) / 6, [p0, p1] = q % 2 ? [e - 0.8, a + 0.8] : [a + 0.8, e - 0.8], o = d + (q % 2 ? 0.45 : 1.25); K.face('steel', [F.at(p0, o - 0.38, h0), F.at(p1, o - 0.38, h1), F.at(p1, o + 0.38, h1), F.at(p0, o + 0.38, h0)], '#8d9396'); K.pipe('steel', F.at(p0, o + 0.4, h0 + 1), F.at(p1, o + 0.4, h1 + 1), 0.03, 4); K.pipe('steel', F.at(p0, o + 0.4, h0), F.at(p1, o + 0.4, h1), 0.06, 4); } for (const q of [a + 0.1, e - 0.1]) K.pipe('steel', F.at(q, d + 1.7, -1.5), F.at(q, d + 1.7, T2 + 1.2), 0.06, 5); }
    // on the roof: machines, a row of white sunshades, guests at the rail
    if (k % 4 === 1 && d > 9) { K.box('ribbed', F, [a + 0.8, a + 3.6], [d - 4, d - 1.6], [TOP, TOP + 1.5], '#b4b8b9'); K.pipe('steel', F.at(a + 4.4, d - 2.6, TOP), F.at(a + 4.4, d - 2.6, TOP + 1.1), 0.35, 8); }
    if (k % 9 < 5 && d > 7) { const m = F.at((a + e) / 2, 3.4, TOP + 3.7), c = [[a, 0.6], [e, 0.6], [e, 6.2], [a, 6.2]].map(([q, o]) => F.at(q, o, TOP + 2.6)); c.forEach((p, q) => { K.face('cloth', [p, c[(q + 1) % 4], m], '#f4f1e8'); K.pipe('steel', F.at(q % 3 ? e - 0.08 : a + 0.08, q > 1 ? 6.1 : 0.7, TOP), p, 0.04, 5); }); guests(F, crowd, s, -1.3, TOP, 0.75, 6); }
    rail(K, F, s, -1.7, TOP, false); if (k % 3 === 0) banner(site.cloths, (u, o, h) => F.at(u, -2.24 - o * 0.25, h), a + 0.2, Math.min(l, a + w * 2 - 0.3), T1 - 0.95, T1 + 0.05, [0, 3, 6, 2][(k / 3) % 4], true);
  }
  const last = D.filter((d) => d >= 6).length * w; for (const s of [0, last]) { const d = s ? D[Math.round(last / w) - 1] : D[0]; K.box('white', F, s ? [last - 0.2, last] : [0, 0.2], [-0.1, d], [-2.2, TOP - 0.4], PALE, 'tb'); const e = s ? last + 0.06 : -0.06, q = d - 1.5; K.face('glass', [F.at(e, 4, T1 + 0.8), F.at(e, q, T1 + 0.8), F.at(e, q, TOP - 1.2), F.at(e, 4, TOP - 1.2)]); }
  // race control looks out over the last corner of the building from a glass box on the roof
  const R = [l * 0.05, l * 0.05 + 13]; K.box('glass', F, R, [0.6, 7.4], [TOP + 0.3, TOP + 3.1]); K.box('white', F, [R[0] - 0.7, R[1] + 0.7], [-0.4, 8.2], [TOP + 3.1, TOP + 3.5], PALE); K.box('white', F, R, [0.5, 7.5], [TOP, TOP + 0.35], PALE); for (const q of [2, 6, 10]) K.pipe('steel', F.at(R[0] + q, 6, TOP + 3.5), F.at(R[0] + q, 6, TOP + 7 + q * 0.3), 0.05, 5);
  // printed cloths tied along the wall of the straight, and a flag at every third module
  for (let k = 2; k < n - 2; k += 4) { const d = Math.min(D[k], D[k + 1], D[k + 2]), back = frame(F.ground(l, d), F.ground(0, d), z); if (d > 6) banner(site.cloths, (u, o, h) => back.at(u, 0.1 + o * 0.2, h), l - (k + 3) * w + 0.3, l - k * w - 0.2, 3.45, 4.95, [0, 3, 6, 2, 1][(k >> 2) % 5]); }
  for (let k = 1; k < n; k += 3) { const d = Math.min(D[k - 1], D[k]); if (d < 6) continue; K.pipe('paint', F.at(k * w, d - 0.4, TOP), F.at(k * w, d - 0.4, TOP + 5.2), 0.045, 5, PIPE); site.flags.push({ at: F.at(k * w, d - 0.4, TOP + 5.1), yaw: 0.7 + 0.2 * r(), w: 2.2, h: 1.4, kind: [6, 7, 5][k % 3] }); }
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
        diffuseColor.rgb = diffuse * mix(vec3(0.007, 0.036, 0.046), vec3(0.005, 0.024, 0.052), open_) * (0.8 + 0.4 * nNoise(vQ * 0.013)); }`,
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
  const water = smoothSea(time), sea = new THREE.Mesh(geometry([-660, SEA, far, far, SEA, far, far, SEA, -far, -660, SEA, -far], [0, 1, 2, 0, 2, 3]), water); sea.receiveShadow = true; g.add(sea);
  // walls of cut stone with a pale coping; where the land behind is lower than a quay would be, the wall stands up to quay height
  const high = LAND.slice(0, SHORE).map(([x, y], i) => { const [u, v] = LAND[i + 1], l = Math.hypot(u - x, v - y) || 1; return Math.max(i < 54 ? -5.9 : -6.2, C.groundZ((x + u) / 2 - ((v - y) / l) * 2, (y + v) / 2 + ((u - x) / l) * 2)); });
  for (let i = 0; i + 1 < SHORE; i++) { const [a, b] = [LAND[i], LAND[i + 1]], F = frame(b, a, 0), h = high[i], h1 = i ? high[i - 1] : h; if (F.l < 0.3) continue; K.box('concrete', F, [0, F.l], [-0.15, 0.6], [lo, h], '#d9d3c6', 'tb'); K.box('concrete', F, [-0.3, F.l + 0.3], [-0.25, 1.1], [h - 0.12, h + 0.14], '#c6c0b2', 'b'); if (Math.abs(h1 - h) > 0.4) K.box('concrete', F, [F.l - 0.5, F.l], [-0.1, 6], [lo, Math.max(h, h1)], '#d9d3c6', 'b'); for (let s = 5; s < F.l - 2; s += 11) { K.pipe('paint', F.at(s, 0.6, h + 0.1), F.at(s, 0.6, h + 0.55), 0.13, 6, '#2b2e31'); if (s % 3 < 1.5) K.pipe('dark', F.at(s + 4, -0.3, h - 0.9), F.at(s + 6, -0.3, h - 0.9), 0.32, 6); } }
  // decks, wearing the satellite picture like the ground does
  const G = C.json.ground, photo = site.photo = flooded(new THREE.MeshStandardMaterial({ map: loadTexture(C.dir + 'sat.jpg', { srgb: true, wrap: false, preview: C.dir + 'sat_s.jpg' }), roughness: 0.95 }), site.flood, 1);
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
  return { update(night) { mat.emissiveIntensity = 0.75 * night; water.color.setScalar(1 - 0.8 * night); /* lamps on masts light it from everywhere, which real water would not show */ } };
}

const pick = (list) => list[Math.floor(r() * list.length)], ringOf = (p) => { const P = pairs(p); return THREE.ShapeUtils.area(P.map(([x, y]) => new THREE.Vector2(x, y))) > 0 ? P : P.reverse(); }, middle = (P) => [P.reduce((a, p) => a + p[0], 0) / P.length, P.reduce((a, p) => a + p[1], 0) / P.length];
const OLD = 0, BALCONIES = 1, BANDS = 2, GROUND = 4.4; // the three kinds of front, and the height of a ground floor
const PLASTER = ['#efe0c0', '#ecd6a8', '#e6c48c', '#e2b77e', '#eac3a4', '#e3ab8c', '#efcfbb', '#f0e8d6', '#f2ede2', '#dcc39a', '#e9d3b0', '#d99f78'], PALES = ['#efece4', '#e9e3d6', '#f1eadb', '#e2dccf', '#ead9bd', '#e6cfb6', '#d9d2c5'], SHUTTERS = ['#5f7f6e', '#6d8a7a', '#7c9198', '#8a7a62', '#54707c', '#b9b3a2', '#7a5a48'], AWNINGS = ['#c8762c', '#d9a24a', '#a8432f', '#e6dcc2', '#3f6a5c', '#d8c39a', '#b85c3a', '#41618a'];
// Buildings nobody measured are given 6 m on the map. In Monaco they are blocks of flats, so by their ground area they get four to seven storeys here; these few really are low.
const LOW = new Set([843, 892, 904, 1000, 912, 963, 962]);
// Not drawn: second outlines of the casino and the café, and three small pieces of the apartment houses that are built whole below.
export const REPLACED = new Set([839, 836, 962, 1022, 1023]);

/** The fronts of the Riviera: plaster with shuttered windows, flats behind long balconies, and bands of windows, all worked out in the shader. */
function rivieraFronts(flood) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, emissive: 0xffffff, emissiveIntensity: 0, side: THREE.DoubleSide });
  patch(m, 'riviera', {
    vertHead: 'attribute vec3 aGlow; attribute vec4 aLook, aTop; varying vec2 vAt; varying vec3 vTrim; varying vec4 vLook, vTop;', vert: { begin_vertex: '@\nvAt = uv; vTrim = aGlow; vLook = aLook; vTop = aTop;' },
    fragHead: `varying vec2 vAt; varying vec3 vTrim; varying vec4 vLook, vTop; ${NOISE}
      float strip(float x, float a, float b, float w) { return smoothstep(a - w, a + w, x) - smoothstep(b - w, b + w, x); }`,
    frag: { color_fragment: `@
      float bay = vLook.x, storey = vTop.z, under_ = step(vAt.y, -0.01), Y = vAt.y - ${GROUND.toFixed(1)} * (1.0 - under_), left_ = vTop.x - vAt.y; /* cellars on a slope have windows too */ vec2 g = vec2(vAt.x / bay, Y / storey), id = floor(g), f = fract(g), w = max(fwidth(vAt) / vec2(bay, storey), vec2(1e-4)); float far_ = smoothstep(0.22, 0.8, max(w.x, w.y)), up = max(step(0.0, Y), under_) * step(1.1, left_), seed = vLook.w;
      float n1 = nHash(id + seed), n2 = nHash(id * 1.9 + seed + 5.0), x = (f.x - 0.5) * bay, y = f.y * storey; vec2 s = w * vec2(bay, storey) * 0.6; vec3 wall = diffuseColor.rgb, base = wall, glass = mix(vec3(0.035, 0.045, 0.055), vec3(0.16, 0.18, 0.19), n1 * n1 * 0.6); float pane = 0.0;
      wall *= 0.9 + 0.12 * nNoise(vAt * vec2(0.07, 0.05) + seed) + 0.07 * nNoise(vAt * vec2(1.1, 0.10) + seed); // rain and sun on the plaster
      if (vLook.y < 0.5) { // tall windows with shutters, a rail in front, mouldings between the storeys
        float shut = step(0.80, n1), open_ = strip(abs(x), -1.0, 0.56, s.x) * strip(y, 0.22, 2.42, s.y), leaf = strip(abs(x), mix(0.60, -1.0, shut), mix(1.12, 0.56, shut), s.x) * strip(y, 0.22, 2.42, s.y), frame_ = strip(abs(x), -1.0, 0.72, s.x) * strip(y, 0.1, 2.6, s.y);
        wall = mix(wall, min(vec3(0.9), base * 1.16 + 0.03), frame_ * (1.0 - open_)); wall *= 1.0 - 0.35 * strip(abs(x), -1.0, 0.78, s.x) * strip(y, 2.6, 2.74, s.y); // light surround, shadow above it
        float louvre = 0.82 + 0.18 * mix(smoothstep(0.2, 0.6, fract(y * 9.0)), 0.6, smoothstep(0.05, 0.4, s.y * 9.0)); wall = mix(wall, vTrim * louvre * (0.85 + 0.25 * n2), leaf); pane = open_ * (1.0 - shut);
        vec3 room = mix(glass, vec3(0.42, 0.40, 0.36), 0.7 * step(0.62, n2) * strip(abs(x), 0.2, 0.56, s.x)); room *= 1.0 - 0.75 * strip(abs(x), -1.0, 0.035, s.x); wall = mix(wall, room, pane); // curtains, and the bar between the two leaves
        float bars = mix(strip(fract(vAt.x * 8.0), 0.0, 0.28, 0.12), 0.3, smoothstep(0.1, 0.5, s.x * 8.0)); wall = mix(wall, vec3(0.045), 0.85 * strip(abs(x), -1.0, 0.95, s.x) * max(bars * strip(y, 0.05, 1.0, s.y), strip(y, 0.97, 1.04, s.y)) * step(0.5, fract(seed * 0.37 + id.y * 0.5)));
        float ledge = strip(y, 3.0, 3.18, s.y); wall = mix(wall, base * 1.12, ledge * 0.8); wall *= 1.0 - 0.3 * strip(y, 2.88, 3.0, s.y);
        wall = mix(wall, mix(base * 0.88, vTrim * 0.6, 0.14), far_ * 0.8);
      } else if (vLook.y < 1.5) { // a balcony along every floor: slab, parapet, and rooms in the shade behind it
        float solid = step(0.45, fract(seed * 0.618)); vec3 rail_ = solid > 0.5 ? min(vec3(0.88), base * 1.1) : mix(vec3(0.10, 0.13, 0.14), base * 0.5, 0.3); float wing = strip(abs(x), bay * 0.5 - 0.10, bay, s.x), deep = smoothstep(0.9, storey, y);
        float door = strip(abs(x), -1.0, bay * 0.36, s.x) * strip(y, 0.0, 2.35, s.y); pane = door * (1.0 - wing); vec3 room = mix(base * 0.52, glass, door); room *= 1.0 - 0.55 * deep; room = mix(room, vec3(0.50, 0.47, 0.42), 0.55 * step(0.7, n2) * door * step(0.0, x)); wall = mix(room, base * 0.62, wing);
        float blind = step(0.70, n1) * strip(y, 1.62 + 0.4 * n2, 2.6, s.y) * (1.0 - wing); wall = mix(wall, vTrim * (0.75 + 0.35 * step(0.5, fract(vAt.x * 1.9))), blind); pane *= 1.0 - blind;
        float low_ = strip(y, 0.0, 1.05, s.y); wall = mix(wall, rail_ * (0.9 + 0.1 * n2), low_ * (solid > 0.5 ? 1.0 : 0.72)); pane *= 1.0 - low_; float slab = strip(y, storey - 0.24, storey, s.y); wall = mix(wall, min(vec3(0.9), base * 1.14), slab); wall *= 1.0 - 0.45 * strip(y, storey - 0.5, storey - 0.24, s.y);
        wall = mix(wall, base * 0.80, far_ * 0.75);
      } else { // bands of glass between smooth parapets
        float band_ = strip(y, 0.95, 2.55, s.y) * (1.0 - strip(abs(x), bay * 0.5 - 0.07, bay, s.x)); pane = band_; vec3 room = mix(glass, vec3(0.52, 0.50, 0.46), 0.6 * step(0.74, n1) * step(1.7 - n2, y)); room *= 1.0 - 0.6 * strip(abs(x), -1.0, 0.03, s.x); wall = mix(wall, room, band_); wall *= 1.0 - 0.3 * strip(y, 2.55, 2.75, s.y) - 0.12 * strip(y, 0.8, 0.95, s.y);
        wall = mix(wall, base * 0.72, far_ * 0.75);
      }
      vec3 plain = base * (0.86 + 0.14 * nNoise(vAt * vec2(0.3, 0.2) + seed)); wall = mix(plain, wall, up); pane *= up; if (left_ < 1.1) { wall = mix(min(vec3(0.9), base * 1.13), wall * 0.7, strip(left_, 0.75, 1.1, s.y)); }
      float shop = 0.0; if (Y < 0.0 && under_ < 0.5) { // the street: shopfronts between stone piers, or a plain rendered base with doors
        float q = vAt.x / 4.2, u = (fract(q) - 0.5) * 4.2, k = nHash(vec2(floor(q), seed)), wq = fwidth(vAt.x) * 0.6 + 0.004; shop = vTop.w * strip(abs(u), -1.0, 1.62, wq) * strip(vAt.y, 0.45, 2.95, wq) * step(0.22, k); wall = base * mix(0.92, 0.78, vTop.w) * (1.0 - 0.3 * strip(fract(vAt.y / 0.55), 0.0, 0.06, 0.03) * vTop.w); wall = mix(wall, mix(vec3(0.05, 0.05, 0.055), vec3(0.24, 0.20, 0.16), nNoise(vec2(vAt.x * 1.7, vAt.y * 2.1) + seed) * 0.7), shop);
        float sign_ = vTop.w * strip(abs(u), -1.0, 1.75, wq) * strip(vAt.y, 3.05, 3.65, wq); wall = mix(wall, mix(vTrim * 0.8, vec3(0.08), step(0.6, k)), sign_ * step(0.22, k)); float door = (1.0 - vTop.w * step(0.22, k)) * strip(abs(u), -1.0, 0.7, wq) * strip(vAt.y, -3.0, 2.5, wq); wall = mix(wall, vTrim * 0.4, door); wall *= 1.0 - 0.35 * strip(vAt.y, 3.9, 4.4, 0.05 + wq); pane = shop; }
      diffuseColor.rgb = wall;`,
    roughnessmap_fragment: 'float roughnessFactor = mix(roughness, 0.13, pane);',
    emissivemap_fragment: `{ float on = step(1.0 - vLook.z, nHash(id * 1.3 + seed + 9.0)), b = nHash(id * 2.1 + seed); vec3 lamp_ = mix(vec3(1.0, 0.62, 0.30), vec3(0.95, 0.86, 0.72), step(0.7, b)) * (0.2 + 0.8 * b * b); vec3 room = mix(lamp_ * on, vec3(0.9, 0.62, 0.36) * vLook.z * 0.55, far_ * 0.7);
      totalEmissiveRadiance *= pane * mix(room * 1.5, vec3(1.0, 0.76, 0.5) * (0.35 + 0.65 * nHash(vec2(floor(vAt.x / 4.2), seed + 3.0))), shop) + 0.05 * vColor.rgb * vec3(1.0, 0.75, 0.5) * exp(-max(0.0, vAt.y) / 7.0); }` } });
  return flooded(m, flood, 0.12);
}

/** What the map says about a building, and what has to be guessed: the look of its front, by its height, size and number. */
function character(b, k, P, close) {
  const seed = Math.abs(Math.round(P[0][0] * 7 + P[0][1] * 3)) + k, area = Math.abs(THREE.ShapeUtils.area(P.map(([x, y]) => new THREE.Vector2(x, y)))), rock = P[0][1] < -470 && P[0][0] < 160 && P[0][0] > -640; let h = b.h;
  if ((h === 6 || h === 6.8) && !LOW.has(k) && close) h = rock ? 9.5 + (seed % 3) * 1.6 : area < 90 ? 7.8 : area < 170 ? 11 + (seed % 3) * 3.2 : 14.2 + (seed % 4) * 3.2;
  let mode = rock ? OLD : h > 34 ? (seed % 5 < 4 ? BALCONIES : BANDS) : h > 21 ? [BALCONIES, OLD, BALCONIES, OLD, BANDS][seed % 5] : [OLD, OLD, BALCONIES, OLD, BANDS][seed % 5];
  const known = KNOWN[k] || {}; if (known.mode !== undefined) mode = known.mode; if (known.h) h = known.h;
  return { h, seed, mode, area, rock, blank: known.blank, look: { wall: known.wall ?? (mode === OLD ? PLASTER[seed % PLASTER.length] : PALES[seed % PALES.length]), glow: known.trim ?? (mode === OLD ? SHUTTERS[seed % SHUTTERS.length] : AWNINGS[seed % AWNINGS.length]), bay: mode === OLD ? 2.9 + (seed % 4) * 0.25 : mode === BALCONIES ? 3.8 + (seed % 4) * 0.4 : 1.6, glass: mode, lit: 0.22 + 0.04 * (seed % 5), strip: 3.2, shops: known.shops ?? (!rock && h > 9 && seed % 3 < 2 ? 1 : 0) } };
}

/** Balconies, awnings and mouldings that stand out from a front near the road. F runs along the wall with the street on its right. */
function relief(K, F, l, { h, mode, seed, look }) {
  const { bay, glow } = look, trim = new THREE.Color(look.wall).multiplyScalar(1.1), n = Math.floor((h - GROUND - 1.3) / 3.2); K.box('white', F, [-0.2, l + 0.2], [0, 0.5], [h - 0.55, h + 0.05], trim); K.box('white', F, [0, l], [0, 0.22], [GROUND - 0.35, GROUND - 0.05], trim);
  if (mode === BALCONIES) { const glassy = (seed * 0.618) % 1 < 0.45, e = l - 0.3; if (e > 3) for (let q = 0; q < n; q++) { const y = GROUND + q * 3.2, s = [0.3, e]; K.box('white', F, s, [0, 1.3], [y - 0.2, y], trim); if (glassy) { K.face('pane', [F.at(e, 1.25, y), F.at(0.3, 1.25, y), F.at(0.3, 1.25, y + 1), F.at(e, 1.25, y + 1)]); K.pipe('steel', F.at(0.3, 1.25, y + 1.02), F.at(e, 1.25, y + 1.02), 0.03, 4); } else K.box('white', F, s, [1.18, 1.3], [y, y + 0.95], trim, 'b'); for (let a = 0.3 + bay; a < e - 1; a += bay) K.face('white', [F.at(a, 0, y), F.at(a, 1.2, y), F.at(a, 1.2, y + 3), F.at(a, 0, y + 3)], trim);
    for (let a = 0.4; a + bay < e; a += bay) if (r() < 0.27) { const drop = 0.5 + 0.8 * r(), o = 1.2 + 0.5 * r(); K.face('cloth', [F.at(a + 0.1, 0.05, y + 2.85), F.at(a + bay - 0.2, 0.05, y + 2.85), F.at(a + bay - 0.2, o, y + 2.85 - drop), F.at(a + 0.1, o, y + 2.85 - drop)], glow); K.face('cloth', [F.at(a + 0.1, o, y + 2.85 - drop), F.at(a + bay - 0.2, o, y + 2.85 - drop), F.at(a + bay - 0.2, o, y + 2.6 - drop), F.at(a + 0.1, o, y + 2.6 - drop)], glow); } } }
  else if (mode === OLD) { for (let q = 0; q < n; q++) { const y = GROUND + q * 3.2 + 0.06, long = q === 0 || (seed % 3 === 0 && q === n - 1), every = 1 + (seed % 2); for (let a = bay * 0.5; a < l - 1; a += bay) { if (long ? a > bay * 0.5 : (Math.round(a / bay) + q) % every) continue; const [s0, s1] = long ? [0.4, l - 0.4] : [Math.max(0.1, a - 0.95), Math.min(l - 0.1, a + 0.95)], o = long ? 0.95 : 0.6; if (s1 - s0 < 1) continue; K.box('white', F, [s0, s1], [0, o], [y - 0.16, y], trim); K.box('paint', F, [s0, s1], [o - 0.06, o - 0.02], [y + 0.94, y + 1], '#1d2023'); for (let u = s0; u <= s1; u += long ? 0.3 : 0.24) K.face('paint', [F.at(u, o - 0.04, y), F.at(u + 0.035, o - 0.04, y), F.at(u + 0.035, o - 0.04, y + 0.95), F.at(u, o - 0.04, y + 0.95)], '#1d2023'); } } }
  if (look.shops) for (let a = 0; a + 4.2 < l; a += 4.2) if (r() < 0.55) K.face('cloth', [F.at(a + 0.4, 0.05, 3.1), F.at(a + 3.8, 0.05, 3.1), F.at(a + 3.8, 1.7, 2.45), F.at(a + 0.4, 1.7, 2.45)], pick(AWNINGS));
}

/** Tiled roofs that fall to every side, for houses whose outline allows it. */
function tiled(K, P, z, colour) { const [cx, cy] = middle(P), rise = Math.min(3.4, 1.2 + Math.sqrt(P.length) * 0.5), V = (p, f, h) => new THREE.Vector3(cx + (p[0] - cx) * f, h, -(cy + (p[1] - cy) * f)); P.forEach((p, i) => { const q = P[(i + 1) % P.length]; K.face('shingle', [V(p, 1.05, z), V(q, 1.05, z), V(q, 0.36, z + rise), V(p, 0.36, z + rise)], colour); }); K.face('shingle', P.map((p) => V(p, 0.36, z + rise)), colour); }

/** The map draws a building over the tunnel down to the ground, which would put its front between the pillars. That part of its outline moves out behind the tunnel's wall. */
export function besideTunnel(T, P, clear = 4.2) {
  const at = {}, near = (x, y) => T.locate(x, y, T.nearest(x, y), at), over = ([x, y]) => { const q = near(x, y); return T.inTunnel(q.s, 4) && Math.abs(q.d) < 30; }; if (!P.some(over)) return P;
  const fine = P.flatMap((a, i) => { const b = P[(i + 1) % P.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3)); return over(a) || over(b) ? Array.from({ length: n }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]) : [a]; }); let moved = false;
  const out = fine.map(([x, y]) => { const q = near(x, y), side = Math.sign(q.d), e = Math.abs(q.d) - (side > 0 ? q.wl : q.wr); if (!T.inTunnel(q.s, 4) || e >= clear) return [x, y]; moved = true; const p = T.posAt(q.s, q.d + side * (clear - e)); return [p.x, p.y]; }); return moved ? out : P;
}

function town(C, site, drawn) {
  const near = new Fronts(), far = new Fronts(), T = C.track, G = C.json.ground, road = [], pos = [], uv = [], idx = []; for (let s = 0; s < T.length; s += 6) { const c = T.posAt(s); road.push([c.x, c.y]); } const toRoad = (x, y) => { let d = 1e9, q = road[0]; for (const p of road) { const e = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (e < d) { d = e; q = p; } } return { d: Math.sqrt(d), q }; };
  const lid = (P, top) => { const at = pos.length / 3; for (const [u, v] of P) { pos.push(u, top, -v); uv.push((u - G.x0) / (G.w * G.g), (v - G.y0) / (G.h * G.g)); } for (const t of THREE.ShapeUtils.triangulateShape(P.map(([u, v]) => new THREE.Vector2(u, v)), [])) idx.push(...t.map((q) => q + at)); };
  const block = (P, z, low, own) => { // a building near the circuit: its fronts, its roof with the satellite picture on it, and what stands out from the sides along the road
    const { h, look } = own; near.add(P, z, low, z + h, look, own.seed); P.forEach((a, i) => { const e = P[(i + 1) % P.length], l = Math.hypot(e[0] - a[0], e[1] - a[1]); if (l < 4.5 || h < 8 || own.blank) return; const m = [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2], { d, q } = toRoad(...m), face = ((q[0] - m[0]) * (e[1] - a[1]) - (q[1] - m[1]) * (e[0] - a[0])) / l / (d || 1); if (d < 80 && (face > 0.2 || own.show)) relief(site.kitAt(...m), frame(a, e, z), l, own); }); };
  C.scenery.buildings.forEach((b, k) => {
    if (drawn.has(b) || b.k === 'roof' || b.k === 'carport') return; if (REPLACED.has(k)) { drawn.set(b, 'all'); return; }
    const P = besideTunnel(T, ringOf(b.p)), [x, y] = middle(P), away = Math.hypot(x, y) > 1100 ? 1e4 : toRoad(x, y).d, close = away < 420 || !!KNOWN[k], own = character(b, k, P, close), zs = P.map((p) => C.groundZ(...p)), low = Math.min(...zs);
    if (!close) { const z = C.groundZ(b.p[0], b.p[1]); far.add(P, z, b.b ? z + b.b : low - 1, z + Math.max(b.h, (b.b || 0) + 2.5), own.look, own.seed); drawn.set(b, 'walls'); return; } // the shared code lays the roof on these, by the same rule for its height
    const door = KNOWN[k]?.door, z = door ? C.groundZ(...door) : low, hip = P.length < 9 && own.h < 26 && own.mode === OLD && own.area < 700 && own.area > Math.abs(THREE.ShapeUtils.area(hull(P))) * 0.93; drawn.set(b, 'all'); if (!door) own.h += Math.min(Math.max(...zs) - low, 14); // on a slope the storeys start at the downhill side and are counted from the uphill one, as they are in this town
    block(P, z, b.b ? z + b.b : low - 1.5, own);
    if (hip) tiled(site.kitAt(x, y), P, z + own.h, ['#c98a63', '#b9764f', '#cf9a72', '#a9694a'][own.seed % 4]); else lid(P, z + own.h);
  });
  for (const e of EXTRA) { const P = ringOf(e.p), zs = P.map((p) => C.groundZ(...p)), z = e.z ?? Math.max(...zs), own = { h: e.h, mode: e.mode, seed: e.seed ?? 3, show: true, look: { wall: e.wall, glow: e.trim, bay: e.mode === OLD ? 3.1 : e.mode === BALCONIES ? 4.2 : 1.6, glass: e.mode, lit: 0.35, strip: 3.2, shops: e.shops ?? 0 } }; block(P, z, e.over ? z : Math.min(...zs) - 1.5, own); lid(P, z + e.h); if (e.over) lid([...P].reverse(), z); }
  const M = rivieraFronts(site.flood), roofs = new THREE.Mesh(geometry(pos, idx, { uv: [uv, 2] }), site.photo); roofs.castShadow = roofs.receiveShadow = true; site.group.add(near.mesh(M), far.mesh(M), roofs); return { update(night) { M.emissiveIntensity = night; } };
}
/** The smallest outline without dents round some corners, to tell a plain house from an L or a U. */
function hull(P) { const S = P.map(([x, y]) => new THREE.Vector2(x, y)).sort((a, b) => a.x - b.x || a.y - b.y), turn = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x), half = (L) => { const H = []; for (const p of L) { while (H.length > 1 && turn(H[H.length - 2], H[H.length - 1], p) <= 0) H.pop(); H.push(p); } return H.slice(0, -1); }; return [...half(S), ...half([...S].reverse())]; }

const round = (x, y, rad, n = 14) => Array.from({ length: n }, (_, k) => [x + rad * Math.cos((k * 2 * Math.PI) / n), y + rad * Math.sin((k * 2 * Math.PI) / n)]).flat(), WHITE = '#efede6';
/** Buildings the map leaves out, traced from the satellite picture. Heights and fronts are judged. `over`: it stands on the roof of the tunnel, so it starts above the road. */
export const EXTRA = [
  { name: 'Hôtel de Paris', p: [94, 291, 146, 243, 147, 228, 146, 214, 140, 201, 129, 194, 115, 191, 107, 186, 50, 234, 82.5, 279], h: 28, mode: OLD, wall: '#f1e7d3', trim: '#8d8a7e', shops: 1 },
  ...[[12, 335], [37, 320], [54, 306], [72, 291], [28, 270], [46, 256]].map(([x, y], k) => ({ name: `One Monte-Carlo ${k + 1}`, p: round(x, y, 10.5), h: 21 + (k % 3) * 3, mode: BALCONIES, wall: '#e9e6de', trim: '#d8d2c2', seed: 5 + k * 13 })),
  { name: 'Hotel over the tunnel', p: [363, 410, 341, 383, 327, 365, 316, 367, 301, 358, 299, 349, 317, 347, 332, 345, 340, 338, 343, 323, 351, 306, 373, 301, 360, 323, 363, 334, 370, 347, 370, 360, 373, 382, 376, 392, 374, 406], h: 15.5, z: 6.7, over: true, mode: BALCONIES, wall: WHITE, trim: '#d9d6cc', seed: 8 },
  { name: 'Hotel over the tunnel, upper storeys', p: [361, 404, 343, 382, 330, 364, 341, 352, 366, 360, 369, 382, 371, 392, 370, 402], h: 9, z: 22.2, over: true, mode: BALCONIES, wall: WHITE, trim: '#d9d6cc', seed: 21 },
  { name: 'Garden wing', p: [299, 349, 311, 347, 297, 325, 303, 302, 292, 296, 285, 318, 290, 335], h: 13, mode: BALCONIES, wall: WHITE, trim: '#cfd6d2', seed: 5 },
  { name: 'Monte Carlo Star', p: [268, 241, 240, 202, 218, 178, 184, 153, 170, 143, 177, 129, 209, 124, 216, 128, 252, 126, 276, 152, 265, 176, 294, 215, 282, 214], h: 24, z: 6.8, over: true, mode: BALCONIES, wall: '#f0ece2', trim: '#c9b48a', seed: 34 },
  { name: 'Portier, south', p: [339, 426, 356, 426, 356, 472, 339, 472], h: 12, mode: BANDS, wall: '#ece8de', trim: '#41618a' },
  { name: 'Portier, over the road', p: [339, 472, 357, 472, 357, 505, 339, 505], h: 5, z: 8.6, over: true, mode: BANDS, wall: '#ece8de', trim: '#41618a' },
  { name: 'Portier, north', p: [339, 505, 358, 505, 358, 547, 339, 547], h: 12, mode: BANDS, wall: '#ece8de', trim: '#41618a' },
];
/** Heights the map has wrong, and colours worth having right. */
const KNOWN = { 0: { h: 27, mode: OLD, wall: '#efe9da', trim: '#a9a392', shops: 0 }, 863: { h: 20, mode: OLD, wall: '#ece7da', trim: '#a9a392', shops: 0 }, 1061: { h: 16.5, door: [164, 262], mode: OLD, wall: '#ecdfc2', trim: '#7f8a7c', shops: 0 }, 1062: { h: 13, mode: OLD, wall: '#f1eadb', trim: '#5f7f6e', shops: 1 }, 391: { h: 12.5, mode: BANDS, wall: '#eddcc6', trim: '#d8c39a' }, 392: { h: 9, mode: BANDS, wall: '#efe9dc', trim: '#d8c39a' }, 58: { wall: '#f0e6cf', mode: OLD }, 53: { wall: '#f2e8d4', mode: OLD }, 40: { wall: '#eee2c8', mode: OLD }, 68: { h: 8.5, mode: BANDS, wall: '#e8c792', trim: '#b9b3a2', shops: 0, blank: true } };
/** The Yacht Club, long and white with decks like a ship. Its outline, from the satellite picture. */
export const CLUB = [109, 54, 175, 71, 214, 81, 222, 100, 204, 110, 178, 103, 140, 83, 113, 73];
/** The road on arches in front of Sainte-Dévote, from the map: its two ends and its width. How high it stands is judged. */
export const VIADUCT = { from: [-393.4, 53], to: [-304.4, 94], wide: 8.4, deck: 8.6 };

/** A roof block of old green copper: steep sides, a flat top with a crest. */
function copper(K, x, y, u, [l, w], z, rise, lean = 0.24) { const F = frame([x - (u[0] * l) / 2 - (u[1] * w) / 2, y - (u[1] * l) / 2 + (u[0] * w) / 2], [x + (u[0] * l) / 2 - (u[1] * w) / 2, y + (u[1] * l) / 2 + (u[0] * w) / 2], z), a = [[0, 0], [l, 0], [l, w], [0, w]], P = (q, h, k) => F.at(l / 2 + (q[0] - l / 2) * k, w / 2 + (q[1] - w / 2) * k, h); a.forEach((q, i) => { const e = a[(i + 1) % 4]; K.face('ribbed', [P(q, 0, 1.03), P(e, 0, 1.03), P(e, rise, 1 - lean), P(q, rise, 1 - lean)], ['#bfe3d2', '#cdeedd'][i % 2]); K.line('paint', [P(q, rise, 1 - lean), P(e, rise, 1 - lean)], 0.12, 4, '#9db3a4'); K.pipe('paint', P(q, 0, 1.03), P(q, rise, 1 - lean), 0.14, 4, '#86a394'); }); K.face('ribbed', a.map((q) => P(q, rise, 1 - lean)), '#d3eee0'); K.box('white', F, [-0.5, l + 0.5], [-0.5, w + 0.5], [-0.6, 0], '#efe4ca'); }

function casino(C, site) {
  const K = site.near, z = C.groundZ(164, 262), F = frame([187, 291], [162, 256], z), l = F.l, u = [0.581, 0.814], TOP = 16.5, CREAM = '#f0e3c6'; // the front that looks at the square
  for (const [x, y, lx, ly, h, rise] of [[196, 262, 40, 30, TOP, 5], [220, 292, 26, 20, TOP + 1, 6], [245, 332, 25, 22, TOP + 1, 6.5], [264, 353, 24, 24, TOP + 1.5, 7]]) copper(K, x, y, u, [lx, ly], z + h, rise);
  for (const s of [10, 27]) { // two towers, each with an open lantern under a small dome
    const S = [s, s + 6]; K.box('white', F, S, [-5, 1], [-1, TOP + 6], CREAM); for (const h of [TOP + 0.2, TOP + 6]) K.box('white', F, [s - 0.4, s + 6.4], [-5.4, 1.4], [h - 0.35, h + 0.15], '#f7efdc'); for (const h of [6.4, 11.4]) K.box('glass', F, [s + 2, s + 4], [1, 1.06], [h, h + 3.2]); K.box('dark', F, [s + 1.9, s + 4.1], [1, 1.05], [TOP + 1.6, TOP + 4.6]);
    for (const [q, o] of [[0.6, -4.4], [5.4, -4.4], [0.6, 0.4], [5.4, 0.4], [3, 0.4], [3, -4.4]]) K.pipe('white', F.at(s + q, o, TOP + 6), F.at(s + q, o, TOP + 9), 0.28, 8, CREAM); K.box('white', F, [s - 0.1, s + 6.1], [-5.1, 1.1], [TOP + 9, TOP + 9.5], CREAM); for (let k = 0; k < 5; k++) { const a = (k / 5) * 1.45, b = ((k + 1) / 5) * 1.45; K.pipe('ribbed', F.at(s + 3, -2, TOP + 9.5 + 3.1 * Math.sin(a)), F.at(s + 3, -2, TOP + 9.5 + 3.1 * Math.sin(b)), 2.9 * Math.cos(a), 12, '#c4e6d6', 2.9 * Math.cos(b)); } K.pipe('paint', F.at(s + 3, -2, TOP + 12.5), F.at(s + 3, -2, TOP + 15), 0.12, 5, '#b99a4a', 0.03);
  }
  // the clock between them, under a curved gable
  K.box('white', F, [16, 27], [-1.5, 0.8], [TOP - 0.5, TOP + 2.8], CREAM); for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI, b = ((k + 1) / 8) * Math.PI; K.face('white', [F.at(21.5, 0.8, TOP + 2.8), F.at(21.5 + 5 * Math.cos(b), 0.8, TOP + 2.8 + 2.6 * Math.sin(b)), F.at(21.5 + 5 * Math.cos(a), 0.8, TOP + 2.8 + 2.6 * Math.sin(a))], CREAM); } const disc = (rad, o, col) => K.face('paint', Array.from({ length: 24 }, (_, k) => F.at(21.5 - rad * Math.cos((k / 24) * 2 * Math.PI), o, TOP + 2.6 + rad * Math.sin((k / 24) * 2 * Math.PI))), col); disc(1.7, 0.86, '#b99a4a'); disc(1.45, 0.9, '#f4f0e2'); K.pipe('dark', F.at(21.5, 0.96, TOP + 2.6), F.at(21.5, 0.96, TOP + 3.7), 0.06, 4); K.pipe('dark', F.at(21.5, 0.96, TOP + 2.6), F.at(20.8, 0.96, TOP + 2.3), 0.07, 4);
  // columns, tall arched windows, and the glass canopy over the doors
  for (let s = 1.5; s < l; s += 3.35) { if (s > 9 && s < 34 && !(s > 16.5 && s < 27)) continue; K.pipe('white', F.at(s, 0.5, 5.6), F.at(s, 0.5, TOP - 1.4), 0.42, 10, '#f6ecd6'); K.box('white', F, [s - 0.6, s + 0.6], [0, 1.1], [TOP - 1.4, TOP - 0.9], '#f6ecd6'); }
  for (let s = 3.2; s < l - 2; s += 3.35) { if (s > 8 && s < 34 && !(s > 16.5 && s < 27)) continue; K.box('glass', F, [s - 0.9, s + 0.9], [0.3, 0.36], [6.4, 12]); K.face('glass', Array.from({ length: 9 }, (_, k) => F.at(s + 0.9 * Math.cos((k / 8) * Math.PI), 0.36, 12 + 0.9 * Math.sin((k / 8) * Math.PI))).reverse()); K.box('white', F, [s - 1.15, s + 1.15], [0, 0.5], [5.8, 6.3], '#f6ecd6'); }
  K.box('pane', F, [14, 29], [0.6, 6.4], [4.9, 4.96]); for (let s = 14; s <= 29; s += 2.5) K.pipe('paint', F.at(s, 0.4, 6.1), F.at(s, 6.4, 4.9), 0.06, 5, '#3d4a44'); K.box('paint', F, [13.9, 29.1], [6.3, 6.5], [4.6, 5.1], '#3d4a44'); for (const s of [14.4, 28.6]) K.pipe('paint', F.at(s, 6.1, 0), F.at(s, 6.1, 4.8), 0.13, 8, '#3d4a44'); K.box('concrete', F, [11, 32], [0, 5], [-0.4, 0.45], '#d8cfbb'); K.box('concrete', F, [12, 31], [0, 3.5], [0.4, 0.8], '#d8cfbb'); for (let s = 12.5; s < 31; s += 3) K.box('lamp', F, [s - 0.2, s + 0.2], [2, 2.4], [4.8, 4.88]);
  for (let s = 0.2; s < l; s += 0.55) if (s < 9 || s > 34) K.pipe('white', F.at(s, 0.6, TOP + 0.05), F.at(s, 0.6, TOP + 0.95), 0.11, 5, CREAM); for (const S of [[0, 9.6], [33.4, l]]) K.box('white', F, S, [0.4, 0.8], [TOP + 0.95, TOP + 1.15], CREAM);
  // the café across the square: small domes on its corners
  const zc = C.groundZ(171, 380); for (const [x, y] of [[166, 356], [178, 343], [193, 331]]) copper(K, x, y, [0.7, 0.71], [8, 8], zc + 13, 4.2, 0.55);
  // the fountain in the middle of the square
  const w = C.groundZ(141, 299), Q = frame([141, 299], [142, 299], w), ring = (rad, h, n = 24) => Array.from({ length: n + 1 }, (_, k) => Q.at(rad * Math.cos((k / n) * 2 * Math.PI), rad * Math.sin((k / n) * 2 * Math.PI), h)); K.line('stone', ring(4.6, 0.35), 0.42, 6, '#d9cfb8'); K.face('glass', ring(4.4, 0.5).slice(0, -1)); K.pipe('stone', Q.at(0, 0, 0), Q.at(0, 0, 1.7), 0.35, 8, '#d9cfb8'); K.pipe('stone', Q.at(0, 0, 1.5), Q.at(0, 0, 1.8), 0.4, 14, '#d9cfb8', 1.5);
}

/** The chapel of the town's saint, and the road on arches that passes in front of it. */
function devote(C, site) {
  const K = site.near, z = C.groundZ(-382, 84), F = frame([-386, 78], [-377, 89], z), l = F.l, CREAM = '#f3ead6', OCHRE = '#e3bd84'; // the front, towards the first corner
  K.box('white', F, [0, l], [-0.6, 0.35], [-2, 9], OCHRE); K.face('white', [F.at(l + 0.3, 0.4, 9), F.at(l + 0.3, -0.6, 9), F.at(l / 2, -0.6, 13), F.at(l / 2, 0.4, 13)], CREAM); K.face('white', [F.at(-0.3, -0.6, 9), F.at(-0.3, 0.4, 9), F.at(l / 2, 0.4, 13), F.at(l / 2, -0.6, 13)], CREAM); K.face('white', [F.at(0, 0.36, 9), F.at(l, 0.36, 9), F.at(l / 2, 0.36, 12.8)].reverse(), OCHRE);
  for (const s of [0.4, l * 0.3, l * 0.7, l - 0.4]) K.box('white', F, [s - 0.4, s + 0.4], [0.3, 0.7], [-2, 8.6], CREAM); for (const h of [5.2, 8.8]) K.box('white', F, [-0.2, l + 0.2], [0.3, 0.85], [h, h + 0.4], CREAM); K.box('wood', F, [l / 2 - 1.2, l / 2 + 1.2], [0.36, 0.42], [-0.6, 3.6], '#5a3a26'); K.face('glass', Array.from({ length: 16 }, (_, k) => F.at(l / 2 - 1.1 * Math.cos((k / 16) * 2 * Math.PI), 0.42, 7 + 1.1 * Math.sin((k / 16) * 2 * Math.PI)))); for (const s of [l * 0.15, l * 0.85]) K.box('glass', F, [s - 0.5, s + 0.5], [0.36, 0.42], [1, 3.8]);
  const S = [l - 4, l - 0.4]; K.box('white', F, S, [-4.6, -1], [6, 16.5], OCHRE); for (const h of [12, 16.4]) K.box('white', F, [S[0] - 0.3, S[1] + 0.3], [-4.9, -0.7], [h, h + 0.4], CREAM); K.box('dark', F, [S[0] + 1.1, S[1] - 1.1], [-1, -0.95], [13, 15.6]); K.box('dark', F, [S[1], S[1] + 0.05], [-3.5, -2.1], [13, 15.6]); K.box('dark', F, [S[0] - 0.05, S[0]], [-3.5, -2.1], [13, 15.6]); const tip = F.at(l - 2.2, -2.8, 21), c = [[S[0], -4.6], [S[1], -4.6], [S[1], -1], [S[0], -1]].map(([s, o]) => F.at(s, o, 16.8)); c.forEach((p, k) => K.face('shingle', [p, c[(k + 1) % 4], tip], '#b9764f')); K.pipe('dark', tip, F.at(l - 2.2, -2.8, 22.6), 0.05, 4);
  const body = frame([-386, 78], [-406, 93], z), w = 14; K.face('shingle', [body.at(0, 0.4, 8.6), body.at(body.l, 0.4, 8.6), body.at(body.l, -w / 2, 12.2), body.at(0, -w / 2, 12.2)], '#bf7c55'); K.face('shingle', [body.at(0, -w, 8.6), body.at(body.l, -w, 8.6), body.at(body.l, -w / 2, 12.2), body.at(0, -w / 2, 12.2)], '#bf7c55');
  // the arches
  const { from, to, wide, deck } = VIADUCT, V = frame(from, to, 0), n = 6, w0 = V.l / n, o = [-wide / 2, wide / 2], low = -3, rad = w0 / 2 - 1.1, spring = deck - 1.4 - rad; for (let k = 0; k < n; k++) { const a = k * w0; for (const [q0, q1] of [[a, a + 1.1], [a + w0 - 1.1, a + w0]]) K.box('concrete', V, [q0, q1], o, [low, spring], '#efe4cb', 'tb');
    for (let j = 0; j < 10; j++) { const t0 = (j / 10) * Math.PI, t1 = ((j + 1) / 10) * Math.PI, m = a + w0 / 2, P = (t, e) => V.at(m - rad * Math.cos(t), e, spring + rad * Math.sin(t)), U = (t, e) => V.at(m - (w0 / 2) * Math.cos(t) , e, deck - 0.4); K.face('concrete', [P(t0, o[0]), P(t0, o[1]), P(t1, o[1]), P(t1, o[0])], '#d8cdb4'); K.face('concrete', [P(t0, o[1]), P(t1, o[1]), U(t1, o[1]), U(t0, o[1])], '#efe4cb'); K.face('concrete', [P(t0, o[0]), P(t1, o[0]), U(t1, o[0]), U(t0, o[0])], '#efe4cb'); }
    for (const e of o) { for (const [q0, q1] of [[a, a + 1.1], [a + w0 - 1.1, a + w0]]) K.face('concrete', [V.at(q0, e, spring), V.at(q1, e, spring), V.at(q0 === a ? a : a + w0, e, deck - 0.4)], '#efe4cb'); } }
  K.box('concrete', V, [-6, V.l + 6], [o[0] - 0.4, o[1] + 0.4], [deck - 0.45, deck], '#d5cbb4'); for (const e of [o[0] - 0.3, o[1]]) { K.box('concrete', V, [-6, V.l + 6], [e, e + 0.3], [deck + 0.85, deck + 1.05], '#f3ead4'); for (let s = -6; s < V.l + 6; s += 0.62) K.box('concrete', V, [s, s + 0.2], [e + 0.05, e + 0.25], [deck, deck + 0.85], '#efe4cb', 'tb'); } for (const s of [[-7, 0], [V.l, V.l + 7]]) K.box('concrete', V, s, [o[0] - 0.1, o[1] + 0.1], [low, deck - 0.4], '#efe4cb', 'tb');
}

/** Decks stacked like those of a ship, each shorter than the one below, all glass behind white rails. */
function yachtClub(C, site) {
  site.M.tint = new THREE.MeshStandardMaterial({ color: 0x3c5661, roughness: 0.09, metalness: 0.2, side: THREE.DoubleSide }); const K = site.near, base = ringOf(CLUB), z = Math.max(...base.map((p) => C.groundZ(...p))), [cx, cy] = middle(base), lay = (f, slide) => base.map(([x, y]) => [cx + (x - cx) * f + slide, cy + (y - cy) * (0.4 + 0.6 * f) + slide * 0.27]); let h = 0;
  for (let k = 0; k < 5; k++) { const P = lay(1 - 0.085 * k, k * 3), I = lay(0.915 - 0.085 * k, k * 3), H = k ? 3.5 : 4.4; P.forEach((p, i) => { const j = (i + 1) % P.length, q = P[j], G = frame(I[i], I[j], z), E = frame(p, q, z); if (k < 4) { K.box('tint', G, [0, G.l], [-0.1, 0], [k ? h : -2, h + H - 0.35], null, 'tb'); for (let s = 0; s < G.l; s += 3.4) K.box('white', G, [s, s + 0.2], [0, 0.25], [k ? h : -2, h + H - 0.35], WHITE, 'tb'); } if (k) { K.box('white', E, [0, E.l], [-0.25, 0], [h - 0.7, h + 0.8], WHITE); K.pipe('steel', E.at(0, -0.15, h + 1), E.at(E.l, -0.15, h + 1), 0.035, 4); K.face('pane', [E.at(0, -0.15, h + 0.75), E.at(E.l, -0.15, h + 0.75), E.at(E.l, -0.15, h + 1), E.at(0, -0.15, h + 1)]); } }); if (k) { const S = P.map(([x, y]) => new THREE.Vector2(x, y)); for (const t of THREE.ShapeUtils.triangulateShape(S, [])) K.face('white', t.map((i) => new THREE.Vector3(P[i][0], z + h, -P[i][1])), WHITE); } h += H; }
  const M = frame([cx + 2, cy + 1], [cx + 10, cy + 3], z + h - 3.4); K.pipe('white', M.at(0, 0, 0), M.at(-3, 0, 16), 0.45, 8, WHITE, 0.12); K.pipe('white', M.at(-6, 0, 8), M.at(2, 0, 9.5), 0.12, 5, WHITE); for (const s of [-6, 2]) K.pipe('steel', M.at(-3, 0, 16), M.at(s * 2.4, 0, 0), 0.03, 4);
}

/** The pool between the two halves of the harbour corner, its diving tower and its changing rooms. */
function pool(C, site) {
  const K = site.near, z = -6.05, V = (x, y, h) => new THREE.Vector3(x, h, -y), P = [[-317.6, -210.4], [-309, -259.6], [-289.6, -255], [-297.6, -207]]; site.M.pool = new THREE.MeshStandardMaterial({ color: 0x127a92, roughness: 0.06, side: THREE.DoubleSide }); K.face('pool', P.map(([x, y]) => V(x, y, z + 0.06)));
  P.forEach((p, i) => K.box('white', frame(p, P[(i + 1) % 4], z), [0, Math.hypot(P[(i + 1) % 4][0] - p[0], P[(i + 1) % 4][1] - p[1])], [-0.5, 0.35], [-0.6, 0.18], '#e8e4d8', 'b')); for (let k = 1; k < 8; k++) { const f = k / 8, at = (a, b) => V(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, z + 0.12); K.pipe('paint', at(P[0], P[3]), at(P[1], P[2]), 0.07, 4, k % 2 ? '#d8d4c8' : '#c4483c'); }
  const F = frame([-303, -260.5], [-291, -257.7], z); for (const [s, h] of [[2, 3], [6, 5], [10, 10]]) { K.box('concrete', F, [s - 0.5, s + 0.5], [0.4, 1.4], [-0.4, h], '#e4e0d6'); K.box('concrete', F, [s - 1.1, s + 1.1], [-3.4, 1.8], [h, h + 0.22], '#efece4'); for (const e of [s - 1.05, s + 1.05]) { K.pipe('steel', F.at(e, -2.2, h + 1.2), F.at(e, 1.7, h + 1.2), 0.035, 4); for (const o of [-2.2, -0.3, 1.7]) K.pipe('steel', F.at(e, o, h + 0.2), F.at(e, o, h + 1.2), 0.03, 4); } } K.pipe('steel', F.at(9.2, 1.6, 0), F.at(9.2, 1.6, 10), 0.4, 6, '#cfd3d4');
  const R = frame([-294, -187.5], [-326, -191], z); K.box('white', R, [0, R.l], [-0.2, 4.2], [-0.5, 3.3], '#f0ede4'); K.box('glass', R, [1, R.l - 1], [-0.26, -0.2], [0.8, 2.5]); K.box('paint', R, [0, R.l], [-1.6, -0.2], [2.85, 3], '#24608a');
  for (let k = 0; k < 26; k++) { const x = -291 + 3.2 * r() - 0.16 * k * 0.4, y = -212 - k * 1.6, B = frame([x, y], [x + 1.9, y + 0.3], z); K.box('white', B, [0, 1.9], [0, 0.6], [0.05, 0.35], ['#e8e6de', '#3b7ea1'][k % 2], 'b'); }
}

/** The palace on the edge of the Rock: four wings round a court, square towers with battlements. Its outline is traced; the towers' places are judged. */
function palace(C, site) {
  const K = site.near, z = 29.5, WALL = '#ecd7ae', q = [[-411, -579], [-438, -628], [-497, -593], [-472, -544]]; q.forEach((a, i) => { const b = q[(i + 1) % 4], F = frame(a, b, z), h = i === 0 ? 15 : 12.5; K.box('white', F, [0, F.l], [-11, 0], [-9, h], WALL, 'tb'); K.face('shingle', [F.at(-0.4, 0.5, h), F.at(F.l + 0.4, 0.5, h), F.at(F.l, -5.5, h + 3), F.at(0, -5.5, h + 3)], '#bf7c55'); K.face('shingle', [F.at(-0.4, -11.5, h), F.at(F.l + 0.4, -11.5, h), F.at(F.l, -5.5, h + 3), F.at(0, -5.5, h + 3)], '#b9764f'); K.box('white', F, [0, F.l], [0, 0.35], [h - 0.6, h], '#f6ecd6'); for (const y of [2, 7]) for (let s = 3; s < F.l - 2; s += 3.8) { K.box('white', F, [s - 0.9, s + 0.9], [0, 0.12], [y - 0.3, y + 3.1], '#f6ecd6'); K.box('glass', F, [s - 0.6, s + 0.6], [0.12, 0.16], [y, y + 2.7]); }
    const w = i === 3 ? 6.5 : 8, T0 = frame(F.ground(-1.5, 1.5), F.ground(-1.5 + w, 1.5), z), top = i % 2 ? 21 : 24; K.box('white', T0, [0, w], [-w, 0], [-12, top], '#e4c897'); K.box('white', T0, [-0.4, w + 0.4], [-w - 0.4, 0.4], [top - 0.6, top + 0.5], '#eedcb6'); for (let s = -0.4; s < w; s += 1.6) for (const o of [[-0.1, 0.4], [-w - 0.4, -w + 0.1]]) { K.box('white', T0, [s, s + 0.9], o, [top + 0.5, top + 1.6], '#eedcb6', 'b'); K.box('white', T0, [o[0] + (o[0] > -1 ? w : w), o[1] + w].map((v) => v), [-s - 0.9, -s], [top + 0.5, top + 1.6], '#eedcb6', 'b'); } K.box('dark', T0, [w / 2 - 0.5, w / 2 + 0.5], [0, 0.05], [top - 5, top - 2.6]); });
  const F = frame(q[3], q[0], z); K.pipe('paint', F.at(F.l - 3, -4, 24), F.at(F.l - 3, -4, 33), 0.08, 5, PIPE); site.flags.push({ at: F.at(F.l - 3, -4, 32.9), yaw: 0.7, w: 3.4, h: 2.2, kind: 7 });
}

/** Palms, which the shared trees of this circuit don't include: round the fountain, along the port and by the beach. */
const leafPicture = () => canvasTexture(256, 64, (c) => { c.clearRect(0, 0, 256, 64); c.fillStyle = '#fff'; c.fillRect(0, 60, 4, 4); c.lineCap = 'round'; for (let k = 0; k < 62; k++) { const x = 10 + k * 3.8, l = 31 * Math.sin(Math.PI * Math.min(1, 0.16 + (k / 62) * 0.86)) ** 0.7; for (const e of [-1, 1]) { const v = 150 + 80 * r(); c.strokeStyle = `rgb(${v * 0.86},${v},${v * 0.6})`; c.lineWidth = 2.1; c.beginPath(); c.moveTo(x, 32); c.lineTo(x + 9 + 5 * r(), 32 + e * l); c.stroke(); } } c.strokeStyle = '#c9c48a'; c.lineWidth = 3; c.beginPath(); c.moveTo(4, 32); c.lineTo(250, 32); c.stroke(); }, { wrap: false });
const palmGeometry = () => { const p = [], c = [], t = [], put = (V, col, U) => { const q = new THREE.Color(col); for (let i = 1; i + 1 < V.length; i++) for (const j of [0, i, i + 1]) { p.push(...V[j]); c.push(q.r, q.g, q.b); t.push(...(U ? U[j] : [0.006, 0.03])); } }, H = 7.4; for (let k = 0; k < 7; k++) for (let j = 0; j < 6; j++) { const a = (k / 7) * 6.2832, b = ((k + 1) / 7) * 6.2832, y0 = (j / 6) * H, y1 = ((j + 1) / 6) * H, R = (y, e) => 0.25 - 0.012 * y + e + (y > H - 0.1 ? 0.12 : 0), bend = (y) => 0.012 * y * y, P = (q, y, e) => [Math.cos(q) * R(y, e) + bend(y), y, Math.sin(q) * R(y, e)]; put([P(a, y0, 0), P(a, y1, 0.05), P(b, y1, 0.05), P(b, y0, 0)], j % 2 ? '#8a7860' : '#76664f'); }
  for (let k = 0; k < 34; k++) { const a = k * 2.4, tilt = 1.2 - (k / 34) * 1.6, L = 2.9 + 0.5 * Math.sin(k * 5.1), x0 = 0.012 * H * H, spine = (f) => [x0 + Math.cos(a) * L * f * Math.cos((tilt - f * 1.5) * 0.6), H + 0.15 + L * (Math.sin(tilt) * f - 0.62 * f * f), Math.sin(a) * L * f * Math.cos((tilt - f * 1.5) * 0.6)], n = [-Math.sin(a), 0, Math.cos(a)], col = k > 30 ? '#8f8250' : ['#6f8f47', '#7c9a50', '#5f8040'][k % 3]; for (let j = 0; j < 4; j++) { const f0 = j / 4, f1 = (j + 1) / 4, s0 = spine(f0), s1 = spine(f1); for (const e of [1, -1]) { const o = (s) => [s[0] + n[0] * 0.55 * e, s[1] - 0.24, s[2] + n[2] * 0.55 * e]; put([s0, s1, o(s1), o(s0)], col, [[0.02 + f0 * 0.98, 0.5], [0.02 + f1 * 0.98, 0.5], [0.02 + f1 * 0.98, 0.5 + 0.5 * e], [0.02 + f0 * 0.98, 0.5 + 0.5 * e]]); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.computeVertexNormals(); return g; };
function palms(C, site, rings) {
  const T = C.track, L = C.lane, o = {}, at = [], add = (x, y) => { T.wall(x, y, o); if (o.d > -1.5 || rings.some((P) => inside(P, x, y))) return; for (let i = 0; i < L.n; i += 3) if (Math.hypot(L.x[i] - x, L.y[i] - y) < 6) return; at.push([x, y, 0.75 + 0.5 * r()]); };
  for (const [rad, n] of [[9, 6], [16, 9]]) for (let k = 0; k < n; k++) { const a = (k / n) * 6.2832 + rad; add(141 + Math.cos(a) * rad, 299 + Math.sin(a) * rad); } const beside = (from, to, step, side, gap) => { for (let s = from; s < to; s += step) { const c = T.posAt(s), nx = -Math.sin(c.hd) * side, ny = Math.cos(c.hd) * side; if (STANDS.some((q) => q.side === side && s > q.from - 5 && s < q.to + 5)) continue; let w = 0; for (; w < 40; w += 0.5) { T.wall(c.x + nx * w, c.y + ny * w, o); if (o.d < -gap) break; } add(c.x + nx * w, c.y + ny * w); } };
  beside(2160, 2360, 11, LEFT, 3); beside(1890, 2030, 12, LEFT, 2.5); beside(2300, 2540, 13, RIGHT, 2.2); beside(640, 780, 14, RIGHT, 2.6); beside(1440, 1500, 10, LEFT, 2.5); for (let k = 0; k < 9; k++) add(-322 + k * 1.1, -205 - k * 6.5);
  const m = new THREE.InstancedMesh(palmGeometry(), flooded(new THREE.MeshStandardMaterial({ map: leafPicture(), alphaTest: 0.4, vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }), site.flood, 0.4), at.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0); at.forEach(([x, y, e], i) => { m.setMatrixAt(i, M.compose(new THREE.Vector3(x, C.groundZ(x, y) - 0.1, -y), q.setFromAxisAngle(up, r() * 6.28), new THREE.Vector3(e, e, e))); m.setColorAt(i, new THREE.Color().setScalar(0.8 + 0.3 * r())); }); m.computeBoundingSphere(); m.castShadow = m.receiveShadow = true; site.group.add(m);
}

/** The bank between the two roads of the hairpin, f from 0 at the turn to 1 where the barriers of the map begin: [lap distance, metres outside the left edge of the road]. scripts/track/19_islands.mjs makes the same bank solid. */
export const BANK = { low: (f) => [1256 + 96 * f, 0.25 + 2.2 * Math.max(0, (f - 0.88) / 0.12)], up: (f) => [1246 - 86 * f, 1.5 + 2.8 * Math.max(0, (f - 0.8) / 0.2)] };

/** Between the two roads of the hairpin the height data drops six metres in one step, which leaves torn ground there. In the real place it is a planted bank held by walls, so that is what stands in front of it. */
function hairpin(C, site) {
  const K = site.kitAt(290, 430), T = C.track, N = 29, V = (p, z) => new THREE.Vector3(p[0], z, -p[1]), out = (s, e) => { const c = T.posAt(s), i = Math.round(s / T.step), o = T.wl[i] + e; return { at: [c.x - Math.sin(c.hd) * o, c.y + Math.cos(c.hd) * o], z: c.z }; }, mix = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], rows = [];
  for (let k = 0; k <= N; k++) { const f = k / N, a = out(...BANK.low(f)), b = out(...BANK.up(f)), l = Math.hypot(b.at[0] - a.at[0], b.at[1] - a.at[1]), step = Math.min(0.25, 1.1 / l), rise = b.z - a.z; rows.push({ a, b, low: a.at, mid: mix(a.at, b.at, step), up: b.at, z0: a.z - 1.5, z1: a.z + 0.8 + rise * 0.8, z2: b.z + 0.75, l }); }
  const wall = (p, q, za, zb, ya, yb) => { K.face('concrete', [V(p, za), V(q, zb), V(q, yb), V(p, ya)], '#e3d9c3'); const n = Math.hypot(q[0] - p[0], q[1] - p[1]); if (n > 0.05) { const F = frame(p, q, 0); K.face('concrete', [V(p, ya + 0.02), V(q, yb + 0.02), F.at(F.l, -0.35, yb + 0.02), F.at(0, -0.35, ya + 0.02)], '#ddd6c6'); } };
  for (let k = 0; k < N; k++) { const p = rows[k], q = rows[k + 1]; wall(p.low, q.low, p.z0, q.z0, p.z1, q.z1); wall(p.mid, q.mid, p.z1 - 0.3, q.z1 - 0.3, p.z2, q.z2); K.face('concrete', [V(p.low, p.z1), V(q.low, q.z1), V(q.mid, q.z1 + 0.1), V(p.mid, p.z1 + 0.1)], '#5d5140'); K.face('concrete', [V(p.mid, p.z2), V(q.mid, q.z2), V(q.up, q.z2), V(p.up, p.z2)], '#6f7a52'); K.face('stone', [V(p.up, p.b.z - 1), V(q.up, q.b.z - 1), V(q.up, q.z2), V(p.up, p.z2)], '#cfc6b4');
    for (const [e, z, n] of [[mix(p.low, p.mid, 0.5), p.z1, 3], [mix(p.mid, p.up, 0.5), p.z2, p.l > 4 ? 5 : 0]]) for (let j = 0; j < n; j++) { const c = mix(e, z === p.z1 ? mix(q.low, q.mid, 0.5) : mix(q.mid, q.up, 0.2 + 0.6 * r()), (j + 0.5) / n), h = 0.5 + 0.7 * r(), g = ['#4c6135', '#5b7040', '#6f7f49', '#a8476a'][Math.floor(r() * 3.35)]; for (let i = 0; i < 3; i++) K.pipe('membrane', V(c, z + (i * h) / 3), V(c, z + ((i + 1) * h) / 3), [0.35, 0.62, 0.45][i], 7, g, [0.62, 0.45, 0.05][i]); } }
  for (let k = 1; k < N; k += 2) { const { low, mid: m, z0, z1 } = rows[k], q = mix(low, m, 0.5); K.pipe('concrete', V(q, z0), V(q, z1 + 0.12), 0.75, 4, '#ece3cf', 0.6); }
  const e = rows[N]; wall(e.low, e.up, e.z0, e.z0, e.z1, e.z2);
}

export const DEVOTE = [[-400, 36], [-392, 58], [-376, 80], [-366, 76], [-340, 82], [-318, 74], [-300, 62], [-300, 40], [-350, 5], [-372, 10]]; // the square by the chapel, at the first corner
/** Paving laid over ground that the shared map calls grass: a mesh on the same grid as the height data, inside an outline, behind the barriers and left of the road. */
export function paved(C, site, outline, colour) {
  const K = site.kitAt(...outline[0]), o = {}, at = {}, xs = outline.map((p) => p[0]), ys = outline.map((p) => p[1]), t = C.json.terrain, step = t.g / 2, P = (x, y) => new THREE.Vector3(x, C.groundZ(x, y) + 0.09, -y);
  for (let x = t.x0 + Math.floor((Math.min(...xs) - t.x0) / step) * step; x < Math.max(...xs); x += step) for (let y = t.y0 + Math.floor((Math.min(...ys) - t.y0) / step) * step; y < Math.max(...ys); y += step) { const cx = x + step / 2, cy = y + step / 2; C.track.wall(cx, cy, o); if (o.d > -1.3 || !inside(outline, cx, cy) || C.track.locate(cx, cy, C.track.nearest(cx, cy), at).d < 0) continue; /* right of the road the pit lane comes up through it */ const c = new THREE.Color(colour).multiplyScalar(0.9 + 0.12 * hash(cx, cy)); K.face('concrete', [P(x, y), P(x + step, y), P(x + step, y + step), P(x, y + step)], c); }
}

/** An eye used to sunlight sees a tunnel as a black hole with two rows of lamps, and gets used to it while driving in. The camera's own iris (post.js) opens less than half as far as that, so what lines the tunnel is dimmed while the camera is outside. */
function dimFromOutside(mat, T, from, to) {
  const at = (s) => { const p = T.posAt(s); return new THREE.Vector4(p.x, -p.y, Math.cos(p.hd), -Math.sin(p.hd)); }; // a place on the lap and the way the road runs there
  return patch(mat, 'dimmed', { uniforms: { uMouth: { value: at(from) }, uExit: { value: at(to) } }, vertHead: 'uniform vec4 uMouth, uExit; varying float vUsed;', vert: { begin_vertex: '@\nvUsed = mix(0.2, 1.0, smoothstep(-6.0, 26.0, dot(cameraPosition.xz - uMouth.xy, uMouth.zw)) * smoothstep(-4.0, 14.0, dot(uExit.xy - cameraPosition.xz, uExit.zw)));' },
    fragHead: 'varying float vUsed;', frag: { opaque_fragment: 'outgoingLight *= vUsed;\n@' } });
}
const HILL = 0, SEASIDE = 1, CEILING = 2, FLOOR = 3;
/** What the tunnel is lined with: large stone panels behind wire mesh towards the hill, a painted wall behind the pillars towards the sea, where a few bays let daylight in, bare concrete above, and the asphalt on to the barriers. uv: metres along the tunnel, and up or across. */
function lining(flood, kind, length) {
  const look = {
    [HILL]: `float panel = floor(vIn.x / 3.72), tileX = floor(vIn.x / 1.24), tileY = floor(vIn.y / 0.62);
      vec3 c = vec3(0.108, 0.082, 0.074) * (0.80 + 0.24 * nHash(vec2(tileX, tileY)) + 0.18 * nHash(vec2(panel, 4.0))) * (0.74 + 0.32 * nNoise(vIn * vec2(0.6, 0.22)) + 0.12 * nNoise(vIn * vec2(6.0, 1.1)));
      c *= 1.0 - 0.5 * cut(vIn.x, 1.24, 0.008); c *= 1.0 - 0.5 * cut(vIn.y, 0.62, 0.008); c *= 1.0 - 0.72 * cut(vIn.x, 3.72, 0.075); c *= 1.0 - 0.32 * smoothstep(1.7, 0.2, vIn.y); c *= 1.0 - 0.3 * max(cut(vIn.x + 0.2, 0.5, 0.004), cut(vIn.y + 0.1, 0.5, 0.004)); // tiles, gaps between the panels, dirt from the road, and the mesh in front`,
    [SEASIDE]: `float bay = floor(vIn.x / 4.0), u = fract(vIn.x / 4.0) * 4.0, dice = nHash(vec2(bay, 3.0)), aa = fwidth(vIn.x) + 0.01, ab = fwidth(vIn.y) + 0.01;
      vec3 c = mix(vec3(0.165, 0.098, 0.068), vec3(0.135, 0.094, 0.076), nHash(vec2(floor(bay / 5.0), 8.0))) * (0.72 + 0.3 * nNoise(vIn * vec2(0.5, 0.35)) + 0.12 * nNoise(vIn * vec2(5.0, 1.3))); c *= 1.0 - 0.4 * smoothstep(1.6, 0.0, vIn.y);
      float door = step(0.88, dice) * smoothstep(1.3 - aa, 1.3 + aa, u) * smoothstep(2.5 + aa, 2.5 - aa, u) * smoothstep(3.1 + ab, 3.1 - ab, vIn.y), gap = step(dice, 0.2) * smoothstep(1.1 - aa, 1.1 + aa, u) * smoothstep(3.6 + aa, 3.6 - aa, u) * smoothstep(2.5 - ab, 2.5 + ab, vIn.y) * smoothstep(4.2 + ab, 4.2 - ab, vIn.y);
      c = mix(c, vec3(0.03, 0.026, 0.022), max(door, gap)); gDay = vec3(0.50, 0.57, 0.62) * gap * (0.4 + 0.7 * nNoise(vIn * vec2(1.3, 2.2)));`,
    [CEILING]: `vec3 c = vec3(0.30, 0.275, 0.255) * (0.66 + 0.34 * nNoise(vIn * vec2(0.23, 0.4)) + 0.2 * nNoise(vIn * vec2(1.9, 3.1)) - 0.16 * nNoise(vIn * 11.0)); c *= 1.0 - 0.4 * cut(vIn.x, 6.0, 0.02); c *= 1.0 - 0.18 * cut(vIn.y, 2.4, 0.012); // soot, and the joints of the slabs`,
    [FLOOR]: `vec3 c = vec3(0.088, 0.086, 0.083) * (0.78 + 0.26 * nNoise(vIn * vec2(0.09, 0.9)) + 0.16 * nNoise(vIn * vec2(0.5, 2.3))) * (0.86 + 0.28 * nNoise(vIn * 43.0) * (1.0 - smoothstep(0.01, 0.05, fwidth(vIn.x))));`,
  }[kind];
  const mat = patch(new THREE.MeshStandardMaterial({ roughness: [0.66, 0.8, 0.92, 0.95][kind], side: THREE.DoubleSide }), 'lining' + kind, {
    vertHead: 'varying vec2 vIn;', vert: { begin_vertex: '@\nvIn = uv;' }, fragHead: `varying vec2 vIn; vec3 gDay = vec3(0.0); ${NOISE}
      float cut(float x, float every, float w) { float f = max(fwidth(x), 1e-4), d = abs(fract(x / every + 0.5) - 0.5) * every; return smoothstep(w + f, w, d) * min(1.0, 2.0 * w / f + 0.25); } // a line every so many metres; far away it only darkens`,
    frag: { map_fragment: `${look}\n      diffuseColor.rgb = c; gDay += c * vec3(0.62, 0.74, 0.92) * exp((vIn.x - ${length.toFixed(1)}) / 7.0); // cool daylight creeps in at the far end`, emissivemap_fragment: '@\ntotalEmissiveRadiance += gDay * (1.0 - uNight);' },
  });
  return flooded(mat, flood, 0.35);
}
/** Seen from the dark the open air is burnt out: a sheet of glare across the way out, which thins as you come nearer and is not drawn at all once you are there or outside. */
function glare(C, site, flood, to, left, right) {
  const T = C.track, p = T.posAt(to), a = T.posAt(to, left), b = T.posAt(to, -right), pos = [a.x, p.z + 0.02, -a.y, b.x, p.z + 0.02, -b.y, b.x, p.z + 5.55, -b.y, a.x, p.z + 5.55, -a.y];
  const mat = patch(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, fog: false }), 'glare', { uniforms: { uNight: flood.uNight, uExit: { value: new THREE.Vector4(p.x, -p.y, Math.cos(p.hd), -Math.sin(p.hd)) } }, vertHead: 'uniform float uNight; uniform vec4 uExit; varying float vVeil, vFoot; varying vec2 vOver;',
    vert: { begin_vertex: '@\nfloat ahead = dot(uExit.xy - cameraPosition.xz, uExit.zw); vVeil = 0.86 * smoothstep(26.0, 105.0, ahead) * (1.0 - uNight); vFoot = 1.0 - smoothstep(45.0, 110.0, ahead); vOver = uv;', project_vertex: '@\nif (vVeil <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);' }, fragHead: 'varying float vVeil, vFoot; varying vec2 vOver;', frag: { color_fragment: '@\ndiffuseColor = vec4(vec3(1.9, 1.9, 1.86), vVeil * mix(1.0, smoothstep(0.0, 0.6, vOver.y), vFoot));' } });
  const m = new THREE.Mesh(geometry(pos, [0, 1, 2, 0, 2, 3], { uv: [[0, 0, 1, 0, 1, 1, 0, 1], 2] }), mat); m.renderOrder = 3; site.group.add(m);
}
const BURIED = [1514, 1580], buried = (s) => s > BURIED[0] + 2 && s < BURIED[1] - 2; // here the height data has the hill inside the tunnel, and the shared barrier climbs up on it: the panels stand in front of both, with rails and lamps of their own
/** The long tunnel from the inside. structures.js builds its roof, lamps, plain wall and the columns of the open side; in reality both sides are closed: panels towards the hill, and pillars before a painted wall towards the sea, with more rails on top of the barrier. */
export function tunnelSides(T) {
  const [from, to] = T.tunnels.at(-1), len = to - from, n = Math.round(len / 2), S = Array.from({ length: n + 1 }, (_, k) => from + (len * k) / n), o = {};
  const face = (s, side) => { let d = (side > 0 ? T.wl : T.wr)[Math.round(s / T.step) % T.n] + 1; for (; d < 14; d += 0.05) { const p = T.posAt(s, side * d); T.wall(p.x, p.y, o); if (o.d <= 0) break; } return d; }; // where the barrier's front stands
  const [L, R] = [1, -1].map((side) => { const w = S.map((s) => toWall(T, Math.round(s / T.step) % T.n, side) + 0.5), wide = w.map((_, k) => Math.max(...w.slice(Math.max(0, k - 4), k + 5))); return wide.map((_, k) => { const a = wide.slice(Math.max(0, k - 2), k + 3); return Math.max(w[k], a.reduce((p, v) => p + v, 0) / a.length); }); }); // the line of the walls in structures.js
  return { from, to, S, left: L, right: R.map((d, k) => (buried(S[k]) ? face(S[k], -1) + 0.02 : d)), rail: S.map((s) => face(s, 1)), foot: S.map((s) => (buried(s) ? face(s, -1) - 0.13 : 0)) };
}
function tunnel(C, site, flood) {
  const T = C.track, { from, to, S, left, right, rail, foot } = tunnelSides(T), TOP = 5.57, V = (s, d, h) => { const p = T.posAt(s, d); return new THREE.Vector3(p.x, p.z + h, -p.y); }, wide = (side, k) => (side > 0 ? T.wl : T.wr)[Math.round(S[k] / T.step) % T.n], own = (m) => dimFromOutside(m, T, from, to);
  const sheet = (kind, a, b) => { const pos = [], uv = [], idx = []; S.forEach((s, k) => { for (const [d, h, v] of [a(k), b(k)]) { const p = V(s, d, h); pos.push(p.x, p.y, p.z); uv.push(s - from, v); } if (k) { const q = 2 * k; idx.push(q - 2, q, q - 1, q - 1, q, q + 1); } }); site.mesh(geometry(pos, idx, { uv: [uv, 2] }), own(lining(flood, kind, to - from)), kind !== FLOOR); }; // from a to b, each [metres left of the middle, height, measure on the picture], with its face on the right as seen along the tunnel when a is below b
  sheet(HILL, (k) => [-right[k] + 0.07, TOP, TOP], (k) => [-right[k] + 0.07, -0.4, -0.4]); sheet(SEASIDE, (k) => [left[k] + 0.64, -0.4, -0.4], (k) => [left[k] + 0.64, TOP, TOP]); sheet(CEILING, (k) => [left[k] + 0.64, TOP, 0], (k) => [-right[k] + 0.07, TOP, left[k] + right[k]]);
  for (const side of [1, -1]) sheet(FLOOR, (k) => [side > 0 ? wide(1, k) + 3 : -wide(-1, k), 0.03, 0], (k) => [side > 0 ? wide(1, k) : -wide(-1, k) - 3, 0.03, 3]);
  const K = new Kit(), M = { pillar: own(flooded(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), flood, 0.35)), rail: own(flooded(new THREE.MeshStandardMaterial({ color: 0x9fa3a5, metalness: 0.45, roughness: 0.6, side: THREE.DoubleSide }), flood, 0.35)) };
  let c = 0; for (let s = from + 1; s < to - 1; s += 4, c++) { const k = Math.min(S.length - 1, Math.round((s - from) / 2)), a = T.posAt(s, left[k]), b = T.posAt(s + 0.8, left[k]), F = frame([a.x, a.y], [b.x, b.y], a.z), tone = new THREE.Color('#77776f').multiplyScalar(0.86 + 0.28 * hash(c, 3)); K.box('pillar', F, [-0.02, F.l + 0.02], [-0.63, 0.03], [-0.5, TOP], tone, 'tb'); } // every other one stands round a column of structures.js
  // three more rails above the barrier, each folded like a W, on posts
  const FOLD = [[0.05, 0], [0, 0.05], [0, 0.1], [0.07, 0.15], [0, 0.2], [0, 0.25], [0.05, 0.3]];
  for (let k = 0; k + 1 < S.length; k++) { for (let q = 0; q < 3; q++) for (let j = 0; j + 1 < FOLD.length; j++) { const [o0, h0] = FOLD[j], [o1, h1] = FOLD[j + 1], y = 1.1 + q * 0.33, a = rail[k] + 0.14, b = rail[k + 1] + 0.14; K.face('rail', [V(S[k], a + o0, y + h0), V(S[k + 1], b + o0, y + h0), V(S[k + 1], b + o1, y + h1), V(S[k], a + o1, y + h1)]); } if (k % 2 === 0) K.pipe('rail', V(S[k], rail[k] + 0.3, 1), V(S[k], rail[k] + 0.3, 2.2), 0.06, 4); }
  for (let k = 0; k + 1 < S.length; k++) if (foot[k] && foot[k + 1]) for (let q = 0; q < 3; q++) for (let j = 0; j + 1 < FOLD.length; j++) { const [o0, h0] = FOLD[j], [o1, h1] = FOLD[j + 1], y = 0.06 + q * 0.34; K.face('rail', [V(S[k + 1], -foot[k + 1] - o0, y + h0), V(S[k], -foot[k] - o0, y + h0), V(S[k], -foot[k] - o1, y + h1), V(S[k + 1], -foot[k + 1] - o1, y + h1)]); }
  const bulbs = new Parts(); for (let s = from + 1, k = 0; s < to; s += 1.6, k++) { const q = Math.round((s - from) / 2); if (!foot[q]) continue; const p = T.posAt(s); O.position.copy(V(s, 0.35 - foot[q], 5.38)); O.rotation.set(-0.6, p.hd, 0); O.scale.set(1.15, 0.12, 0.26); O.updateMatrix(); bulbs.add(BOX, O.matrix, k % 7 ? PLACE.tunnel.tube : '#fff3df', 1.9); } site.group.add(bulbs.mesh(glowMat(), false)); // like those of structures.js, which are behind the panels here
  K.meshes(M, site.group); glare(C, site, flood, to - 0.4, left.at(-1), right.at(-1));
  // the sign over the entrance, and printed sheets along the fence before it
  banner(site.cloths, (u, e, h) => V(from - 0.12 - e * 0.1, 3.6 - u, h), 0, 7.2, 5.62, 6.62, 6);
  const out = (s) => { const i = Math.round(s / T.step) % T.n; return toWall(T, i, 1) + 0.12; }; for (let s = 1452; s < 1500; s += 8) banner(site.cloths, (u, e, h) => V(u, out(u) - e * 0.1, h), s, s + 7.9, 1.12, 2.2, 6);
}

/** The short roof before Portier is open to daylight at both ends and has only a few weak lamps, unlike the long tunnel. */
function underpass(C) { const [from, to] = C.track.tunnels[0], mid = C.track.posAt((from + to) / 2); for (const l of C.lamps) if (l.always && Math.hypot(l.x - mid.x, l.y - mid.y) < (to - from) / 2 + 6) l.power *= 0.3; }

/** Where the hill comes through the tunnel (see `buried`) it would lie on the edge of the road as well. The ground is drawn last, after everything that is solid, so a sheet without colour, drawn just before it, hides that hill and nothing else: along the road's edge, and across at both ends. Only from the road's side: a car close to the wall is behind it. */
function hideHill(C, site) {
  const T = C.track, pos = [], idx = [], [from, to] = BURIED, edge = (s) => T.wr[Math.round(s / T.step) % T.n] - 0.7, put = (s, d) => { const p = T.posAt(s, -d); for (const h of [0.02, 5.5]) pos.push(p.x, p.z + h, -p.y); };
  put(from, 12); for (let s = from; s <= to; s += 2) put(s, edge(s)); put(to, 12); for (let k = 2; k < pos.length / 3; k += 2) idx.push(k - 2, k - 1, k, k, k - 1, k + 1);
  const m = new THREE.Mesh(geometry(pos, idx), new THREE.MeshBasicMaterial({ colorWrite: false })); m.name = 'hidden hill'; m.renderOrder = 0.5; site.group.add(m);
}

/** The hill beside the way out of the tunnel is held by a high wall of rough stone, up to the first house. */
function retaining(C, site) {
  const T = C.track, K = site.kitAt(150, 120), V = (s, d, h) => { const p = T.posAt(s, d); return new THREE.Vector3(p.x, p.z + h, -p.y); }, out = (s) => { const i = Math.round(s / T.step) % T.n; return -toWall(T, i, -1) - 1.1; }, top = (s) => 6.9 - 0.022 * (s - 1884) + 0.15 * Math.sin(s * 0.7);
  for (let s = 1881; s < 1934; s += 2.65) { const e = s + 2.65, a = out(s), b = out(e), tone = new THREE.Color('#8f806a').multiplyScalar(0.84 + 0.26 * hash(s, 5)); K.face('stone', [V(e, b, -0.5), V(s, a, -0.5), V(s, a - 0.35, top(s)), V(e, b - 0.35, top(e))], tone); K.face('concrete', [V(e, b - 0.2, top(e)), V(s, a - 0.2, top(s)), V(s, a - 1.6, top(s) + 0.05), V(e, b - 1.6, top(e) + 0.05)], '#b8ab97'); for (const h of [0.5, 1]) K.pipe('steel', V(s, a - 0.6, top(s) + h), V(e, b - 0.6, top(e) + h), 0.03, 4); K.pipe('steel', V(s, a - 0.6, top(s)), V(s, a - 0.6, top(s) + 1.05), 0.035, 4); }
}
/** The trees of the boulevard, close behind the barrier on the left of the start straight. The map leaves them out; the picture from the air shows their crowns over the edge of the road. [from, to] of each row, clear of the gantries and the stand. */
export const BOULEVARD = [[3126, 3306], [20, 68], [110, 156]];
export function boulevard(T) { const out = []; for (const [from, to] of BOULEVARD) for (let s = from + 3; s < to; s += 7.5 + 4 * hash(s, 2)) { const i = Math.round(s / T.step) % T.n, p = T.posAt(s, toWall(T, i, 1) + 2.4 + 1.3 * hash(s, 9)); out.push(p.x, p.y); } return out; }

const LINE = '#a8a59c', YELLOW = '#a67a12';
/** Paint of an ordinary town road, which the cars simply drive over. lines: [from, to, metres left of the middle at both ends, colour, length of a dash, of the gap after it, width]; bars: crossings, [from, to]; lids: manholes, [s, metres left of the middle]. Which lines run where is read off pictures from the cars; their exact places are judged. */
export const STREET = {
  lines: [
    [3150, 150, 2.3, 2.3, YELLOW], [288, 640, 0.7, 0.7, LINE], [300, 600, 2.6, 2.6, LINE, 3, 5], [640, 760, 0.4, 0.9, LINE, 1.6, 1.4], [980, 1100, 0.3, 0.3, LINE], [1290, 1345, 0.6, 0.6, LINE, 1.5, 1.5], [1290, 1330, -3.0, -3.0, YELLOW],
    [1446, 1505, 0.4, 0.9, LINE], [1505, 1884, 0.9, 0.9, LINE], [1505, 1884, -1.9, -1.9, LINE, 3, 4.5], [1884, 2062, 0.9, 1.1, LINE], [1920, 2050, 3.2, 3.0, LINE, 2.4, 4], [2176, 2350, 0.3, 0.3, LINE], [2180, 2350, -2.4, -2.4, LINE, 2.4, 4],
    [2400, 2512, 0.2, 0.2, LINE], [2400, 2512, 2.7, 2.7, LINE, 1.2, 1.8], [2750, 2870, 0.4, 0.4, LINE, 3, 3], [2936, 3000, 2.2, 1.4, LINE, 1.6, 2.4], [3030, 3150, 0.4, 0.4, LINE, 3, 4.5],
  ],
  bars: [[47, 50], [68, 71], [1284, 1287.5], [1006, 1009], [3098, 3101]],
  lids: [[24, -1.1], [92, 1.4], [337, -1.6], [409, 1.9], [512, -0.8], [655, 1.2], [868, -1.7], [905, 0.9], [1033, -1.2], [1187, 1.1], [1308, -1.9], [1467, -1.4], [1965, -1.3], [2031, 2.1], [2247, -0.9], [2438, -1.5], [2473, 1.5], [2612, 0.8], [2798, -1.6], [2982, 0.7], [3124, -1.2], [3239, 1.0]],
};
/** Flat shapes on the road, in pieces that end where the pieces of the road do, so that they lie on it. Each: corners as [s, metres left of the middle], and its colour. */
export function streetPaint(T) {
  const out = [], strip = (a, b, d0, d1, w, c) => { for (let s = a; s < b - 1e-6;) { const e = Math.min(b, (Math.floor(s / T.step + 1e-6) + 1) * T.step), D = (q) => d0 + ((d1 - d0) * (q - a)) / (b - a || 1); out.push({ c, P: [[s, D(s) - w / 2], [e, D(e) - w / 2], [e, D(e) + w / 2], [s, D(s) + w / 2]] }); s = e; } };
  for (const [from, to_, d0, d1, c, dash = 0, gap = 0, w = 0.13] of STREET.lines) { const to = to_ < from ? to_ + T.length : to_, D = (s) => d0 + ((d1 - d0) * (s - from)) / (to - from); if (!dash) strip(from, to, d0, d1, w, c); else for (let s = from; s + dash < to; s += dash + gap) strip(s, s + dash, D(s), D(s + dash), w, c); }
  for (const [a, b] of STREET.bars) { const i = Math.round(a / T.step) % T.n; for (let d = -T.wr[i] + 0.7; d + 0.5 < T.wl[i] - 0.5; d += 1) strip(a, b, d + 0.25, d + 0.25, 0.5, LINE); }
  for (const [s, d] of STREET.lids) for (const [rad, c] of [[0.42, '#4a4844'], [0.34, '#2b2a29']]) out.push({ c, lid: true, P: Array.from({ length: 12 }, (_, k) => [s + rad * Math.cos((k / 6) * Math.PI), d + rad * Math.sin((k / 6) * Math.PI)]) });
  return out;
}
function street(C, site, flood) {
  const T = C.track, pos = [], idx = [], col = [], c = new THREE.Color(); for (const { P, c: h, lid } of streetPaint(T)) { const b = pos.length / 3; c.set(h); P.forEach(([s, d]) => { const p = T.posAt(s, d); pos.push(p.x, p.z + 0.006, -p.y); col.push(c.r, c.g, c.b); }); for (let k = 1; k + 1 < P.length; k++) idx.push(b, b + k, b + k + 1); }
  const mat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }), 'street', { vertHead: 'varying vec2 vOn;', vert: { begin_vertex: '@\nvOn = position.xz;' }, fragHead: `varying vec2 vOn; ${NOISE}`,
    frag: { color_fragment: '@\n{ float near_ = 1.0 - smoothstep(0.03, 0.14, fwidth(vOn.x) + fwidth(vOn.y)), worn = 0.55 * nNoise(vOn * 0.7) + 0.45 * nNoise(vOn * 21.0); if (near_ > 0.0 && worn < 0.29 * near_) discard; diffuseColor.rgb *= 0.66 + 0.42 * nNoise(vOn * 0.33 + 7.0) - 0.1 * nNoise(vOn * 9.0); }' } }); // thousands of tyres have worn holes in it, down to the asphalt
  const m = new THREE.Mesh(geometry(pos, idx, { color: [col, 3] }), flooded(mat, flood)); m.receiveShadow = true; site.group.add(m);
}

export function build(C, flood, time) {
  const site = new Site(C, flood, PRINTS), drawn = new Map();
  for (const b of C.scenery.buildings) if (b.k === 'pit') drawn.set(b, 'all');
  pits(C, site); const port = harbour(C, site, time), streets = town(C, site, drawn);
  casino(C, site); devote(C, site); yachtClub(C, site); pool(C, site); palace(C, site); hairpin(C, site); paved(C, site, DEVOTE, '#b9b2a4'); tunnel(C, site, flood); hideHill(C, site); underpass(C); retaining(C, site); street(C, site, flood); C.scenery.trees.push(...boulevard(C.track)); palms(C, site, [...C.scenery.buildings.map((b) => pairs(b.p)), ...EXTRA.map((e) => pairs(e.p)), pairs(CLUB)].filter((P) => Math.hypot(...P[0]) < 900));
  for (const st of STANDS) { const front = standFront(st, C.track); bleachers(C, site.kitAt(front[0], front[1]), { front, depth: st.depth }, st.style, site.blocks, site.cloths, site.flags); }
  for (const f of site.flags) if (f.kind === undefined || f.kind < 4) f.kind = 4 + Math.floor(r() * 8); // the first four flags on the shared sheet are another country's
  return { group: site.group, chunks: site.finish(time), draws: (b) => drawn.get(b), update(night) { site.update(night); port.update(night); streets.update(night); } };
}
