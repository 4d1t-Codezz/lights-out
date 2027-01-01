// Interlagos: the white tented pit building, the stands of the uphill start straight, the infield bowl with its lake, and the city of low houses right beyond the walls.
// Where things stand is measured on the satellite picture and the map; the colour of every roof near the lap is the one it has there (ROOFS).
// Guessed: heights and facades (by eye), seat colours, how full it is, how deep and how tall the stand outside turn 1 is (Setor D: its length and place come from pictures from the cars, but its far half is shallower than the real one, because trees stand there), the place and size of the other stands no map shows (Setor G, Laranjinha), how tall the white lattice masts are, and the wall painting, which is a pattern of our own and not the real mural.
import * as THREE from 'three';
import { canvasTexture, flooded, geometry, patch, pitBuilding, rng, NOISE } from './util.js';
import { along, beside, frame } from './build.js';
import { FONT, PIPE, Site, banner, bleachers, facing, inside, lamps, marquee, rail, straight, tier } from './stands.js';
import { seatLine } from './seating.js';
import { makeLake } from './lake.js';
import { wettable } from './wet.js';

const ROOFS = 'wrwwrrdwbggrbgdrddwgrwgoroowggwggogooooorooroooooorrrgggoogooorooogrggwggggrogoororoowoooogooorooorrrrrooroogogooooroorwoooroooooorggorogooooroorggrooooooogroorogggggggooroooooooooogrogggwgoogoooooroogrooggrorrogroororwggrgoooowrgogggrggowoooorogwwgdgddgggoorrrroggggggogrdwoooogorrgwgooggooroooorggooogoggggoogoorwwogorooorgggooooogooooooooooooorrooooooooooogrooogooggoggorrrgwggoggrroorggoorbrgorogooroorgorgrrorrorogorrororowrorggoogggrgwgwgggoworoggogorrorrggdrrrgoorrogorgwogrrgorgorroorrroooorgrgororogroooogoorgrowoggooorrooooggroororooooooooooorroororrrorgrrroorogoroooorgrogooggggrorrgooogoooggooogrrogogrorgdgrgooroogggrorwrorogorwoogroorrggoowoogorogwoogoorooowrgrwrrorwgooorrdooogoooogggoooowwogoooooogoodroroooroogodgoororrooogorwrgdoggooooowoggrrwroooooooooooooooooowogrgooroooogoooroooooooooggoogroggrooooogooogrodrroooooggogwwrggooowrgrgoogoggwooggoogggwgrroooorogoodgrroggoorrrogrrroroooororrgwooooooodoooodororooooooowooooooogoowgrooogogrgdworggogrgoogdgwoorowogoogooorgrogrogwgooogoooooogooogroogwwrowoowooorrrgrgogogrrggrooogoooooooowoooooooogorrwoboogoowogrodorooooooooooooooooogooorowoooowooooooooooooogoroooooogogooooodooooodgrooogooogdrgorgogrwdoggorrwoggroogoogggwgwogwwggwgoggooooogggrrowgggoggwowooooororrggrrowrrggrroggwrrogrrwgroogowrwgrgwwgooogoogroogoooroogoogoooooogororogowoorogoorgrogoggwrooooooooowogogorgorogroggogggororrrorooowooowrwodoowoooogwogrgogggoooogooogrooooggrgroroggrooooogroggogrrwrooooooorroooorooooooooooooooooorooooodgorrrgdroroodooooooooooooogooorogrrrrrogrogdorogrgrwgroroogorrogrowgrrrgooorrrroggrrowgwroroooorgogooogogwrrorrgworgrrwwrooogrdrrrdorrrgrrrorrgggwrgogorrrrogrooooorgrroogrooooooooooogogooowgoooooooowwwwrwwgwwwwggowwwwwwwwrgorowrdggroooogrgoorrgwgworoogoooooodggggroooooorrrgrrrgroogrgooogoooooorooorooowwoowggrrwwworrooooorgoggororoorooooororoooooorrooogoooroorrrrrrogrrrroooorororgooroogroooorooooooorrooogrrrrrrrrorrrrrorowoooggoooowgrrrrrroooororrorrgoggogrgrrorddrrggggrrdwgoororooooooorrooogoooooooogorooorrgoorroogrorgwooooororooooggwoooooooooooorrooooggooroogrogogoogooooogoogoooorrrgooorrrowrrroorooggggoogwgrooooooggrrgorogoowoooooogggorgoooooorgoroorooogoowrrrwororogrogoorrrorrwooggwrrrogoogooooooooororgogogooooooooogrorgooogoooooggoooowogoooooogoooooowooogwooorgowooooooorgrwooooorwwoooorooooooogrroroggrrorgrgroorrrrrwgworroooooogoogooogorgggorgroggogwrgoooooogooooogrrwwrgrwrwgrooooogoooorogorggggrgrgrrwrwrrwoooooooooggooorrwggrrgrgogoogogoogogoogowogogwrrgggooooorgrgororrrrdggdoorroorrroogooogggrgogdgorrooroorrdrooorroorroggrowgogrrorrrordoororrgrddrooddgrgdgrrwroororrrrgggrgwoooggrgoggrorrgorgoooogogooooooogooodooorwgrgroororrrgoroogogrrrrroororrorrgggoroorgggrdrooooggrrggoorrdrrrrrrgoggowgorwrdroggrrooorrororgr'; // buildings under 20 m within 420 m of the lap, in the order of the map: o orange tiles, r old brown tiles, g grey sheets, w white metal, d dark, b blue
const r = rng(1940), pick = (list) => list[Math.floor(r() * list.length)], V = (x, y, z) => new THREE.Vector3(x, z, -y);
const PRINTS = [['#0b5d33', '#f4d62c', 'INTERLAGOS'], ['#b3121c', '#f0eee8', 'FORMULA 1'], ['#e7e5de', '#17181b', 'AUTÓDROMO JOSÉ CARLOS PACE'], ['#16213f', '#e8eaee', 'MSC CRUISES'], ['#f0c818', '#14582f', 'SENNA SEMPRE'], ['#17181b', '#e9e9e6', 'SÃO PAULO'], ['#1c4f9c', '#f4f2ec', 'VAI BRASIL'], ['#dedcd4', '#0b5d33', 'OBRIGADO SENNA']];

/** The three roofed stands of the start straight, by their number on the map: B with its glass boxes, the one called Pit Stop, and M with the city's words on its roof. seats: rows in the open before the roof begins, in metres. */
export const COVERED = {
  0: { name: 'Setor M', deep: 30, rows: 26, rise: 0.42, base: 2.3, seat: '#3f5f86', other: '#a9b1b6', full: 0.95, print: 0, words: ['CITY OF SÃO PAULO', 'ALWAYS AHEAD'], lift: 5.2, fall: 0.5, wall: '#c9c5ba' },
  1: { name: 'Pit Stop', deep: 29, rows: 23, rise: 0.45, base: 2.6, seat: '#2f7a55', other: '#d3b23a', full: 0.9, print: 3, lift: 4.6, fall: 1.6, wall: '#b9b7ae' },
  2: { name: 'Setor B', deep: 30, rows: 20, rise: 0.44, base: 2.5, seat: '#8a9096', other: '#6e757c', full: 0.93, print: 5, boxes: true, slots: true, lift: 7.4, fall: 0.2, wall: '#d6d1c4' } };
/** Bare concrete steps, poured in lengths with a yellow stair between them: the long one of Setor A on the climb, and the smooth older one before the straight. */
export const TERRACES = {
  3: { name: 'Setor A', rows: 12, deep: 0.95, rise: 0.4, base: 1.7, length: 15.2, stair: '#c9a24a', seat: '#5e7690', full: 0.92, print: 1 },
  4: { name: 'Setor A, straight', rows: 17, deep: 0.95, rise: 0.42, base: 1.9, length: 23, stair: '#b9b4a6', seat: '#c7a437', full: 0.96, print: 6 } };
const open = (name, blocks, more) => ({ name, base: 1.7, rise: 0.4, seat: 'bench', tint: '#aab4ba', blocks, skirt: [0, 1], front: 'cloth', flags: 5, ...more }), RIGHT = -1;
/** The stand of steel tubes the map has outside turn 3: silver tent roofs with two red stretches. */
export const TURN3 = { 5: open('Curva 3', [[1, 8, 0, 0.92]], { base: 1.3, tint: '#8f9ca6', skirt: [3, 1, 5], front: 'panel', flags: 0 }) };
/** Stands no map shows. front or line: the front rail, track on its left; or from and to: metres round the lap, on the outside. named: how much of its sheeting carries the sponsor, from the near end. */
export const ADDED = [
  { front: [-216.2, -503.3, -211.8, -510.1, -206.6, -517.2, -201.5, -524, -195.4, -531.6, -188.6, -539.6, -181.3, -547.3, -173.8, -553.8, -166.5, -558.9, -158.9, -563.2, -150.5, -566.6, -143.1, -568.4], depth: 12.5, named: 0.62, style: open('Setor D', [[1, 13, 0, 0.95]], { base: 3.3, rise: 0.34, tint: '#5c6f94', front: 'sheet', flags: 0, skirt: [3, 0] }) }, // follows the wall round the outside of turn 1, as in every picture from the cars
  { line: [-206, 173, -250, 173], depth: 13, style: open('Laranjinha', [[1, 13, 0, 0.9]], { tint: '#d9772a', skirt: [7, 5], flags: 4 }) },
  { from: 846, to: 906, depth: 19, style: open('Setor G1', [[1, 21, 0, 0.93]], { skirt: [1, 6], roof: 'sheet' }) },
  { from: 912, to: 968, depth: 19, style: open('Setor G2', [[1, 22, 0, 0.97]], { tint: '#93a7b1', skirt: [3, 0, 5], flags: 6 }) },
  { from: 1060, to: 1124, depth: 18, style: open('Setor G3', [[0.45, 20, 0, 0.88], [0.55, 18, 0.8, 0.95]], { tint: '#5b8f6e', skirt: [0, 4], flags: 4 }) },
  { from: 1196, to: 1272, depth: 20, style: open('Setor G4', [[0.55, 23, 0, 0.96], [0.45, 23, 0, 0.9]], { tint: '#c2c7c8', skirt: [6, 2, 1], front: 'panel', flags: 7 }) },
  { from: 1280, to: 1352, depth: 18, style: open('Setor G5', [[1, 20, 0, 0.86]], { tint: '#6f8fb8', roof: 'sail', skirt: [5, 7], flags: 3 }) },
  { front: [-142.9, -567.7, -137, -567.9, -131, -569.6, -124, -572.3, -113, -574.7, -100, -576.3, -84, -577.4, -68, -578.2, -55, -578.5], depth: 5.2, style: open('Setor D, far end', [[1, 5, 0, 0.93]], { base: 3.3, rise: 0.42, tint: '#566a8e', front: 'sheet', flags: 0, skirt: [0, 3], level: true }) }]; // the same stand on past the escape road, level while the ground falls 10 m: from the cars in turn 1 its end is seen right behind the end of the infield wall, which is where the outer wall stops on the satellite picture
/** The front rail of an added stand, as the map would draw it: with the track on its left. */
export function frontOf(st, T) {
  if (st.front) return st.front;
  if (st.line) { const [a, b, c, d] = st.line, n = 8; return Array.from({ length: n + 1 }, (_, k) => [a + ((c - a) * k) / n, b + ((d - b) * k) / n]).flat(); }
  const o = {}, P = [], n = Math.round((st.to - st.from) / 8); let w = 0;
  const gap = Array.from({ length: n + 1 }, (_, k) => { const c = T.posAt(st.from + ((st.to - st.from) * k) / n), nx = Math.sin(c.hd), ny = -Math.cos(c.hd); for (w = 0; w < 70; w += 0.5) { T.wall(c.x + nx * w, c.y + ny * w, o); if (o.d < 0) break; } return { c, nx, ny, w }; }), far = Math.max(...gap.map((g) => g.w)) + 3.6; // straight along the straight, clear of the barrier at its widest
  for (const { c, nx, ny } of gap) P.push(c.x + nx * far, c.y + ny * far); return P;
}
const box4 = (a, b, o0, o1) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, P = (q, o) => [q[0] + uy * o, q[1] - ux * o]; return [P(a, o0), P(b, o0), P(b, o1), P(a, o1)]; };
/** The ground every stand, tent and new building of this file covers, a piece at a time, so that the test can check them against the road and each other. */
export function footprints(T, scenery) {
  const out = [], along = (name, front, depth) => { const P = seatLine(front, depth), m = Math.max(1, Math.round(P[P.length - 1].s / 24)), at = (k) => { const q = P[Math.round(((P.length - 1) * k) / m)]; return [q.x, q.y]; }; for (let k = 0; k < m; k++) out.push({ name, P: box4(at(k), at(k + 1), -0.2, depth) }); };
  scenery.stands.forEach((st, k) => { const o = COVERED[k] || TERRACES[k] || TURN3[k]; along(o.name, COVERED[k] ? [st.front[0], st.front[1], st.front.at(-2), st.front.at(-1)] : st.front, COVERED[k] ? o.deep : TERRACES[k] ? 1 + o.rows * o.deep : st.depth); });
  for (const st of ADDED) along(st.style.name, frontOf(st, T), st.depth); out.push({ name: 'Hospitality', P: box4([-151, -208], [-50, -116], 0, 45) });
  TENTS.forEach(([x, y, l, w, deg], k) => { const a = (deg * Math.PI) / 180, u = [Math.cos(a), Math.sin(a)]; out.push({ name: `tent ${k}`, P: box4([x - (u[0] * l) / 2, y - (u[1] * l) / 2], [x + (u[0] * l) / 2, y + (u[1] * l) / 2], -w / 2, w / 2) }); }); return out;
}
/** The lake at the foot of the bowl, drawn round on the satellite picture. */
export const LAKE = [[378, 575], [312, 580], [270, 565], [255, 557], [244, 529], [235, 518], [230, 501], [221, 492], [229, 484], [226, 473], [219, 465], [221, 451], [205, 431], [195, 428], [195, 407], [188, 397], [183, 377], [174, 350], [173, 315], [180, 303], [246, 304], [257, 323], [265, 345], [270, 361], [289, 369], [290, 388], [306, 403], [312, 420], [319, 430], [318, 457], [331, 473], [345, 488], [358, 495], [357, 527], [363, 541], [380, 556]];
/** White lattice masts of the infield, by the foot of each on the picture; nobody publishes how tall they are. */
export const MASTS = [[28, -171], [-13, -227], [13, -240], [-58, -284], [-31, -297], [-5, -311], [21, -323], [57, -419], [-82, 146], [370, 416]];
/** White tents: the ones beside the lake road and two in the infield. x, y, length, width, bearing of the long side in degrees. */
export const TENTS = [[196, 541, 22, 14, 62], [184, 508, 18, 11, 66], [180, 478, 32, 11, 66], [163, 466, 12, 9, 66], [150, 421, 16, 9, 64], [143, 404, 16, 9, 64], [41, -301, 50, 9, 53], [17, -360, 11, 11, 20]];
const OWN = { pit: 0, tower: 1832, hospitality: 2, tanks: [8, 9, 10, 11, 12], bowl: 1865 };

/** Painted plaster in the plain colour asked for: the shared one is tinted like old limestone, which turned a white building and every house the same tan. */
const plaster = (flood) => flooded(patch(new THREE.MeshStandardMaterial({ roughness: 0.9, vertexColors: true, side: THREE.DoubleSide }), 'plaster', { vertHead: 'varying vec3 vWall;', vert: { begin_vertex: '@\nvWall = position;' }, fragHead: `varying vec3 vWall; ${NOISE}`, frag: { color_fragment: '@\n{ vec2 q = vec2(vWall.x + vWall.z, vWall.y); diffuseColor.rgb *= 0.74 + 0.14 * nNoise(q * vec2(0.15, 0.22)) + 0.12 * nNoise(q * vec2(2.1, 0.3)); }' } }), flood, 0.3);
const stood = (F, s, o, h, turn = 0.9) => new THREE.Matrix4().makeRotationY(facing(F) + (r() - 0.5) * turn).setPosition(F.at(s, o, h));

/** One bay of a tent roof: held up at both sides by steel arches, pushed up in its middle by a mast, its front edge hollowed between the struts. */
function sail(tents, F, [s0, s1], [o0, o1], h, { arch = 1.5, peak = 2.1, hollow = 0, fall = 0 }) {
  const N = 8, b = tents.p.length / 3;
  for (let q = 0; q <= N; q++) for (let k = 0; k <= N; k++) { const u = k / N, v = q / N, x = u * 2 - 1, y = v * 2 - 1, d = Math.min(1, Math.hypot(x, y)), o = o0 + hollow * (1 - x * x) * (1 - v) ** 2 + (o1 - o0) * v, p = F.at(s0 + (s1 - s0) * u, o, h + arch * Math.sin(Math.PI * v) - 0.7 * (1 - x * x) + peak * (1 - d) ** 1.7 - fall * v); tents.p.push(p.x, p.y, p.z); tents.u.push(x, y); if (q && k) { const e = b + q * (N + 1) + k, a = e - N - 1; tents.i.push(a, a - 1, e - 1, e, a, e - 1); } }
}

/** The pit building: garages, a glass floor and an open terrace over them, all under two long rows of white tents. */
function pits(C, site) {
  const K = site.near, B = pitBuilding(C), L = C.lane, z = Math.max(...[...L.boxes].map((s) => L.z[Math.round(s)] - 0.02)), F = L.right > 0 ? frame(B.a, B.b, z) : frame(B.b, B.a, z), l = F.l, D = Math.min(45, B.depth), T1 = 5.75, T2 = 10.2, EAVE = 14.4, n = Math.round(l / 12.1), w = l / n, mid = 20.5, folk = [];
  // solid part behind the garages, floors, and the glass
  K.box('plaster', F, [0, l], [9.3, D - 3], [-7, T2], '#f4f4f1', 'tb'); K.box('concrete', F, [0, l], [-3, D - 1], [T1 - 0.05, T1 + 0.4], '#c4c2ba'); K.box('concrete', F, [0, l], [-2.4, D - 1], [T2 - 0.05, T2 + 0.4], '#c4c2ba'); K.box('paint', F, [0, l], [-3.12, -3], [T1 - 0.4, T1 + 0.62], '#e9e9e5'); K.box('paint', F, [0, l], [-2.52, -2.4], [T2 - 0.35, T2 + 0.55], '#e9e9e5');
  K.box('glass', F, [0.3, l - 0.3], [0.7, 0.82], [T1 + 0.4, T2 - 0.1]); K.box('glass', F, [0.3, l - 0.3], [5.2, 5.32], [T2 + 0.4, EAVE]); rail(K, F, [0, l], -2.85, T1 + 0.5); rail(K, F, [0, l], -2.25, T2 + 0.5);
  for (const s of [0, l - 0.35]) { K.box('plaster', F, [s, s + 0.35], [0, D - 1], [-7, T2], '#cfcdc4', 'tb'); K.box('glass', F, [s, s + 0.3], [6, D - 4], [T2 + 0.4, EAVE], null, 'tb'); }
  for (let k = 0; k <= n * 3; k++) { const s = Math.min(l - 0.1, 0.1 + (k * w) / 3); K.box('paint', F, [s - 0.06, s + 0.06], [0.55, 0.7], [T1 + 0.4, T2], '#8f959a', 'tb'); }
  for (let k = 0; k < n; k++) {
    const s = [k * w, (k + 1) * w], old = r(); sail(site.tents, F, s, [-4.6, mid], EAVE, { hollow: 2.1, peak: 2.4 + 0.3 * old }); sail(site.tents, F, s, [mid + 0.7, D + 0.8], EAVE - 0.3, { arch: 1.3, peak: 1.1, fall: 1.1 });
    lamps(K, F, [[s[0] + w / 2, -1.2, T2 - 0.1, 0.12], [s[0] + w / 2, 3, EAVE - 0.9, 0.2]]);
  }
  for (let k = 0; k <= n; k++) { // the white steel: a post, a strut out to the tip over the lane, an arch under each seam
    const s = Math.min(l - 0.15, Math.max(0.15, k * w)), P = (o, h) => F.at(s, o, h); K.pipe('paint', P(-2.3, T1), P(-2.3, EAVE + 0.4), 0.16, 8, PIPE); K.pipe('paint', P(-2.3, T2 + 1.6), P(-6.4, EAVE + 0.25), 0.1, 6, PIPE); K.pipe('paint', P(-6.6, EAVE + 0.2), P(-2.3, EAVE + 0.5), 0.13, 6, PIPE); K.pipe('paint', P(5.6, T2), P(5.6, EAVE + 1), 0.16, 6, PIPE);
    for (const [a, b, up, fall] of [[-4.6, mid, 1.5, 0], [mid + 0.7, D + 0.8, 1.3, 1.1]]) for (let q = 0; q < 8; q++) { const h = (v) => EAVE - (up < 1.4 ? 0.3 : 0) + up * Math.sin(Math.PI * v) - fall * v + 0.02; K.pipe('paint', P(a + ((b - a) * q) / 8, h(q / 8)), P(a + ((b - a) * (q + 1)) / 8, h((q + 1) / 8)), 0.12, 5, PIPE); }
    if (k < n) { K.pipe('paint', P(mid, T2), P(mid, EAVE + 1), 0.2, 6, PIPE); K.pipe('paint', P(D - 0.4, -7), P(D - 0.4, EAVE - 1.2), 0.2, 6, PIPE); }
  }
  for (const [h, o, share] of [[T1 + 0.87, -2.4, 0.62], [T2 + 0.87, -1.8, 0.74]]) for (let s = 1.2; s < l - 1; s += 0.62) if (r() < share * (0.4 + Math.abs(Math.sin(s / 17)))) folk.push(stood(F, s, o + 1.9 * r() ** 2, h)); site.blocks.push(folk);
  // towards the paddock: team doors, a walkway, stairs and three bridges to the trucks
  K.box('concrete', F, [0, l], [D - 3, D], [T1 - 0.3, T1], '#aeaca3'); rail(K, F, [0, l], D - 0.1, T1, false); for (let s = 3; s < l - 6; s += 8.1) { K.box('dark', F, [s, s + 3.6], [D - 3.05, D - 2.95], [0.1, 3.4]); K.box('glass', F, [s - 1.6, s + 5.6], [D - 3.08, D - 2.95], [T1 + 0.5, T1 + 3.3]); K.box('paint', F, [s + 6, s + 6.3], [D - 3.7, D - 3], [-7, T2], '#7f878c', 'b'); K.box('paint', F, [s - 1.6, s + 5.6], [D - 4.4, D - 2.7], [3.6, 3.85], ['#1b2b5e', '#b3202a', '#1f6f5c', '#2b2d31', '#d9d9d5'][Math.floor(s / 27) % 5]); }
  for (const f of [0.17, 0.5, 0.83]) for (let q = 0; q < 12; q++) K.box('concrete', F, [l * f + q * 0.7, l * f + q * 0.7 + 0.7], [D, D + 2.2], [-1 + q * 0.45, -0.6 + q * 0.5], '#aeaca3');
  // the word over the finish end, as big letters on the parapet
  const names = canvasTexture(1024, 96, (c, a, b) => { c.fillStyle = '#e9e9e5'; c.fillRect(0, 0, a, b); c.fillStyle = '#17304f'; c.font = `800 74px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('AUTÓDROMO DE INTERLAGOS', a / 2, b * 0.55, a - 40); }), sign = (s) => [F.at(s + 17, -3.16, T1 - 0.38), F.at(s, -3.16, T1 - 0.38), F.at(s, -3.16, T1 + 0.6), F.at(s + 17, -3.16, T1 + 0.6)], pos = [], uv = [], idx = [];
  for (const s of [l * 0.2, l * 0.52, l * 0.82]) { const b = pos.length / 3; sign(s).forEach((p) => pos.push(p.x, p.y, p.z)); uv.push(0, 0, 1, 0, 1, 1, 0, 1); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); } site.mesh(geometry(pos, idx, { uv: [uv, 2] }), flooded(new THREE.MeshStandardMaterial({ map: names, roughness: 0.6, side: THREE.DoubleSide }), site.flood, 0.35), false);
  return { F, z };
}

/** Race control: the older concrete block at the end of the pits, with ribbon windows, a white curved piece and a painted stair. */
function tower(C, site) {
  const K = site.near, a = [-263, -161], b = [-231, -153], z = C.groundZ(-240, -185), F = frame([a[0] + 8.7, a[1] - 38], a, z), l = F.l, W = 33, low = -9; // from the garages towards the pit entry, outward away from the track
  K.box('concrete', F, [0, l], [0, W * 0.62], [low, 14.2], '#e6e1d4', 'b'); K.box('concrete', F, [l * 0.18, l], [W * 0.62, W], [low, 9.4], '#dcd7ca', 'b'); for (const h of [4.6, 8.2, 11.6]) { K.box('glass', F, [1, l - 1], [-0.06, 0.02], [h, h + 1.7]); K.box('concrete', F, [0.2, l - 0.2], [-0.9, 0], [h - 0.35, h - 0.1], '#d8cdb6'); K.box('glass', F, [l - 0.02, l + 0.06], [1.4, W * 0.56], [h, h + 1.7]); }
  for (let q = 0; q < 9; q++) { const f = q / 9, g = (q + 1) / 9, h = (t) => 9.4 + 3.6 * Math.sin(Math.PI * 0.5 * t); K.face('ribbed', [F.at(l, W * (0.62 + 0.13 * f), h(f)), F.at(l * 0.2, W * (0.62 + 0.13 * f), h(f)), F.at(l * 0.2, W * (0.62 + 0.13 * g), h(g)), F.at(l, W * (0.62 + 0.13 * g), h(g))], '#eeece6'); }
  for (let s = 1; s < l * 0.8; s += 3.4) for (const h of [-1, 2.6, 6.2]) K.box('glass', F, [l * 0.18 + s, l * 0.18 + s + 2.2], [W, W + 0.05], [h, h + 1.7]); for (let o = W * 0.64; o < W - 2; o += 3) K.box('glass', F, [l * 0.18 - 0.05, l * 0.18], [o, o + 1.9], [2.6, 7.6]); for (let o = 1; o < W * 0.6; o += 3.3) K.box('concrete', F, [l, l + 0.5], [o, o + 0.35], [low, 14.2], '#cfc9ba', 'b'); K.box('paint', F, [l - 6, l - 0.5], [-1.8, 4.6], [14.2, 17.6], '#eeeeea'); K.box('glass', F, [l - 6.05, l - 0.45], [-1.86, 4.66], [15, 16.9], null, 'tb'); K.pipe('steel', F.at(l * 0.4, 9, 14), F.at(l * 0.4, 9, 27), 0.16, 6, null, 0.07); ['#e8c531', '#e3a12c', '#d9718c', '#c7457a'].forEach((c, q) => K.box('paint', F, [l, l + 1.7], [W * 0.5 + q * 3.4, W * 0.5 + q * 3.4 + 3.4], [low, 8.6 - q * 1.7], c, 'b'));
}

/** The hospitality centre: three glass floors, a flat white deck at one end and white ribs that bend down over the long side. */
function hospitality(C, site) {
  const K = site.near, F = frame([-151, -208], [-50, -116], C.groundZ(-100, -165)), l = F.l, D = 45, low = -6, TOP = 17.4, n = 24; K.box('plaster', F, [2, l - 2], [3, D - 4], [low, TOP - 1], '#dcdad2', 'tb');
  for (const h of [0.4, 5.8, 11.2]) { K.box('plaster', F, [0, l], [0, D], [h - 0.5, h], '#f2f1ec'); for (const o of [-0.12, D]) K.box('paint', F, [0, l], [o, o + 0.12], [h - 1.25, h + 0.35], '#eeeeea'); for (let s = 1.6; s < l; s += 5.4) for (const o of [1.7, D - 2.3]) K.box('paint', F, [s, s + 0.16], [o, o + 0.6], [h, h + 4.7], '#d9dad6', 'tb'); K.box('glass', F, [1.6, l - 1.6], [2.2, 2.32], [h, h + 4.7]); K.box('glass', F, [1.6, l - 1.6], [D - 2.4, D - 2.28], [h, h + 4.7]); for (const s of [1.4, l - 1.5]) K.box('glass', F, [s, s + 0.1], [2.2, D - 2.3], [h, h + 4.7]); if (h > 1) for (const o of [0.15, D - 0.15]) rail(K, F, [0, l], o, h); }
  K.box('plaster', F, [0, l], [0, D * 0.72], [TOP - 0.9, TOP - 0.3], '#e4e3dd'); K.box('membrane', F, [0, l * 0.36], [0, D * 0.74], [TOP + 2.6, TOP + 3.1], '#f1f0eb'); K.box('glass', F, [1, l * 0.35], [1, D * 0.7], [TOP - 0.3, TOP + 2.6], null, 'tb'); K.box('dark', F, [l * 0.1, l * 0.23], [D * 0.42, D * 0.56], [TOP + 3.1, TOP + 3.16]);
  const bend = (t) => { const e = D * 0.6; return t < 0.55 ? [(t / 0.55) * e, TOP + 2.8 + 0.6 * Math.sin((Math.PI * t) / 0.55)] : [e + (D + 0.6 - e) * Math.sin(((t - 0.55) / 0.45) * Math.PI * 0.5), 6.2 + (TOP - 3.4) * Math.cos(((t - 0.55) / 0.45) * Math.PI * 0.5)]; }, N = 16;
  for (let k = 0; k <= n; k++) { const s = Math.min(l - 0.3, (k * l) / n); for (let q = s < l * 0.36 ? 9 : 0; q < N; q++) { const [a, g] = bend(q / N), [b, h] = bend((q + 1) / N); K.pipe('paint', F.at(s, a, g), F.at(s, b, h), 0.28, 6, '#efeee9'); if (k < n && q >= 9 && q < 15) K.face('pane', [F.at(s, a, g), F.at(s + l / n, a, g), F.at(s + l / n, b, h), F.at(s, b, h)]); } }
  const folk = []; for (const h of [5.8, 11.2]) for (let s = 2; s < l - 2; s += 0.8) if (r() < 0.4) folk.push(stood(F, s, 0.6 + 1.3 * r(), h + 0.47)); site.blocks.push(folk);
}

/** A stand of the start straight: concrete rows, the front ones in the open, and a flat white roof over the rest on columns and deep beams. */
function covered(C, site, st, o) {
  const K = site.kitAt(st.front[0], st.front[1]), { F, low } = straight(C, st.front), l = F.l, deep = (o.deep - 4.2) / o.rows, D = 0.8 + o.rows * deep, top = o.base + o.rows * o.rise, first = o.deep * 0.4, parts = Math.round(l / 19), w = l / parts, H = top + o.lift;
  for (let k = 0; k < parts; k++) { const folk = []; for (const [a, b] of [[0, 9], [9, o.rows]]) tier(K, F, folk, { s: [k * w + 0.75, (k + 1) * w - 0.75], o: 0.8 + a * deep, h: o.base + a * o.rise, rows: b - a, deep, rise: o.rise, gap: w / 2, full: o.full * (0.86 + 0.16 * r()), seat: (k + (a ? 1 : 0)) % 3 ? o.seat : o.other }); site.blocks.push(folk); } // blocks of seats in two colours
  for (let k = 0; k <= parts; k++) { const s = Math.min(l - 0.75, Math.max(0.75, k * w)); for (let q = 0; q < o.rows; q += 1) K.box('concrete', F, [s - 0.75, s + 0.75], [0.8 + q * deep, 0.8 + (q + 1) * deep], [o.base + q * o.rise - 0.4, o.base + (q + 1) * o.rise - 0.04], q % 2 ? '#b8b1a0' : '#c7bfa9', 'b'); } // stairs
  K.box('concrete', F, [0, l], [-0.1, 0.8], [low, o.base + 0.15], o.wall); rail(K, F, [0, l], 0.05, o.base + 0.15, false); K.box('concrete', F, [0, l], [D, o.deep], [top - 0.35, top], '#aaa89f'); K.box(o.boxes ? 'plaster' : 'concrete', F, [0, l], [o.deep - 0.35, o.deep], [low, o.boxes ? H - 0.6 : top + 1.2], o.wall, 'tb');
  for (let s = 0.4; s < l - 4; s += 4.7) { K.box('concrete', F, [s, s + 0.5], [o.deep, o.deep + 0.6], [low, top + 1.2], '#bcb8ac', 'b'); for (const h of [low + 1, 3.4, 7]) if (h + 2 < top) K.box('dark', F, [s + 1.1, s + 4.1], [o.deep, o.deep + 0.03], [h, h + (h === low + 1 ? 2.6 : 1.7)], '#2c2d2e'); }
  for (const s of [0, l]) K.face('concrete', [F.at(s, 0, low), F.at(s, o.deep, low), F.at(s, o.deep, top), F.at(s, D, top), F.at(s, 0.8, o.base + 0.3), F.at(s, 0, o.base)], o.wall); for (const s of [0.1, l - 0.1]) { K.pipe('steel', F.at(s, 0.8, o.base + 1.2), F.at(s, D, top + 1.1), 0.04); K.pipe('steel', F.at(s, 0.8, o.base + 0.7), F.at(s, D, top + 0.6), 0.03); }
  for (let s = 0.8, k = o.print; s < l - 6; k += 3) { const e = Math.min(l - 0.6, s + 8 + 9 * r()); if (r() < 0.86) banner(site.cloths, (u, q, h) => F.at(u, -0.16 - q * 0.3, h), s, e, o.base - 1.35, o.base + 0.02, k % 8, true); s = e + 0.3 + 1.5 * r(); }
  if (o.boxes) { K.box('concrete', F, [0, l], [D - 5.5, o.deep], [top + 2.5, top + 2.9], '#cfcabc'); K.box('glass', F, [0.4, l - 0.4], [D - 5.3, D - 5.18], [top + 2.9, H - 0.7]); K.box('glass', F, [0.4, l - 0.4], [o.deep, o.deep + 0.05], [top + 0.8, H - 1.4]); rail(K, F, [0, l], D - 5.45, top + 2.9, false); }
  const roof = (q) => H + 0.35 - (o.fall * (q - first)) / (o.deep - first), bays = Math.round(l / 9.4), v = l / bays; for (let k = 0; k <= bays; k++) {
    const s = Math.min(l - 0.3, Math.max(0.3, k * v)), P = (q, h) => F.at(s, q, h), under = (q) => top - (D - q) * (o.rise / deep) + 0.2; K.box('paint', F, [s - 0.12, s + 0.12], [first - 0.6, o.deep + 0.8], [H - 0.75, H - 0.1], '#dadcd9'); for (const q of [o.deep * 0.66, o.deep - 0.6]) K.pipe('paint', P(q, Math.min(top, under(q))), P(q, H - 0.6), 0.2, 8, '#dadcd9'); K.pipe('paint', P(o.deep * 0.66, H - 2.6), P(first + 1.2, H - 0.6), 0.1, 6, '#dadcd9'); // raked props hold the free front edge
    if (k < bays) for (const [a, b] of o.slots ? [[first, first + 5.4], [first + 8.4, o.deep + 1.2]] : [[first, first + 6.4], [first + 6.5, first + 12.6], [first + 12.7, o.deep + 1.2]]) { const c = new THREE.Color('#eeede8').multiplyScalar(0.74 + 0.12 * r()); K.face('plaster', [F.at(k * v + v, a, roof(a)), F.at(k * v, a, roof(a)), F.at(k * v, b, roof(b)), F.at(k * v + v, b, roof(b))], c); }
    if (k < bays) lamps(K, F, [[k * v + v / 2, first + 4, H - 0.72, 0.3]]);
  }
  K.box('paint', F, [-0.2, l + 0.2], [first - 0.25, first], [H - 0.5, H + 0.75], '#e6e6e1');
  if (o.words) { // the city's words, laid on the roof for the helicopters
    const t = canvasTexture(2048, 256, (c, a, b) => { c.clearRect(0, 0, a, b); c.fillStyle = '#1b1d20'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 128px ${FONT}`; c.fillText(o.words[0], a / 2, 66, a - 40); c.font = `400 104px ${FONT}`; c.fillText(o.words[1], a / 2, 190, a - 40); }, { wrap: false }), s0 = l * 0.2, s1 = l * 0.79, a = first + 1.6, b = first + 14.4, q = [[s1, a], [s0, a], [s0, b], [s1, b]].map(([s, e]) => F.at(s, e, roof(e) + 0.2)); // read from behind the stand, as in the picture
    site.mesh(geometry(q.flatMap((p) => [p.x, p.y, p.z]), [0, 1, 2, 0, 2, 3], { uv: [[0, 0, 1, 0, 1, 1, 0, 1], 2] }), flooded(new THREE.MeshStandardMaterial({ map: t, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, roughness: 0.8, side: THREE.DoubleSide }), site.flood, 0.3), false);
  }
}

/** Concrete steps poured straight onto the bank, a length at a time, with a painted stair in every gap. */
function terraces(C, site, st, o) {
  const P = seatLine(st.front, st.depth), L = P[P.length - 1].s, n = Math.round(L / o.length), D = 0.7 + o.rows * o.deep, at = (s) => { let k = 1; while (k < P.length - 1 && P[k].s < s) k++; const a = P[k - 1], b = P[k], f = (s - a.s) / (b.s - a.s || 1); return [a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f]; };
  for (let k = 0; k < n; k++) {
    const a = at((L * k) / n), b = at((L * (k + 1)) / n), z = Math.max(C.groundZ(...a), C.groundZ(...b)), F = frame(a, b, z), l = F.l, K = site.kitAt(...a), folk = [], tone = new THREE.Color(o.seat).multiplyScalar(0.85 + 0.3 * r()), top = o.base + o.rows * o.rise;
    tier(K, F, folk, { s: [1.7, l], o: 0.7, h: o.base, rows: o.rows, deep: o.deep, rise: o.rise, gap: l, full: o.full * (0.84 + 0.18 * r()), seat: tone }); site.blocks.push(folk); for (let q = 0; q < o.rows; q++) K.box('concrete', F, [-0.15, 1.7], [0.7 + q * o.deep, 0.7 + (q + 1) * o.deep], [o.base + q * o.rise - 0.4, o.base + (q + 1) * o.rise + 0.02], new THREE.Color(o.stair).multiplyScalar(0.82 + 0.3 * r()), 'b');
    K.box('concrete', F, [-0.1, l + 0.1], [-0.1, 0.7], [-1.5, o.base + 0.1], '#b9b5a8'); K.box('concrete', F, [-0.15, l + 0.15], [D, D + 0.3], [-2, top + 1.15], new THREE.Color('#b3ada0').multiplyScalar(0.85 + 0.2 * r())); rail(K, F, [0, l], 0, o.base + 0.1, false); if (k === 0 || k === n - 1) { const s = k ? l + 0.1 : -0.1; K.face('concrete', [F.at(s, 0, -1.5), F.at(s, D, -1.5), F.at(s, D, top), F.at(s, 0, o.base)], '#b3ada0'); }
    if (r() < 0.7) banner(site.cloths, (u, q, h) => F.at(u, -0.16 - q * 0.25, h), 0.8, l - 0.8 - 3 * r(), 0.35, o.base - 0.05, (o.print + k * 3) % 8, true); if (k % 2) K.pipe('steel', F.at(0.2, D + 0.4, -1), F.at(0.2, D + 0.4, top + 5.4), 0.06, 5); site.wave.push(...(k % 2 ? [{ p: F.at(0.2, D + 0.4, top + 5.3), yaw: 0.7, w: 2.3, h: 1.6 }] : [])); if (r() < 0.6) site.wave.push({ p: F.at(3 + r() * (l - 7), -0.14, o.base + 1.1), yaw: F.yaw, w: 1.9, h: 1.25, hang: 1 });
  }
}

/** The tents over the stand outside turn 3: a plain sheet roof, silver grey with two red stretches. */
function turn3Roof(C, site, st) {
  const P = seatLine(st.front, st.depth), L = P[P.length - 1].s, n = Math.round(L / 5), K = site.kitAt(P[0].x, P[0].y), z = Math.max(...P.map((p) => C.groundZ(p.x, p.y))), at = (s, o, h) => { let k = 1; while (k < P.length - 1 && P[k].s < s) k++; const a = P[k - 1], b = P[k], f = Math.min(1, (s - a.s) / (b.s - a.s || 1)); return V(a.x + (b.x - a.x) * f + a.nx * o, a.y + (b.y - a.y) * f + a.ny * o, z + h); };
  for (let k = 0; k < n; k++) { const a = (k * L) / n, b = ((k + 1) * L) / n, m = (a + b) / 2, red = k < 2 || (k > n * 0.67 && k < n * 0.8), c = new THREE.Color(red ? '#b3202a' : '#c9ced1').multiplyScalar(0.8 + 0.25 * r()); for (const [s, t] of [[a, m], [m, b]]) K.face('membrane', [at(t, -1.4, t === m ? 8.2 : 7.4), at(s, -1.4, s === m ? 8.2 : 7.4), at(s, 7.8, s === m ? 7.2 : 6.5), at(t, 7.8, t === m ? 7.2 : 6.5)], c); for (const o of [-0.6, 7.6]) K.pipe('paint', at(a, o, -0.5), at(a, o, o < 0 ? 7.3 : 6.5), 0.07, 5, PIPE); }
}

/** Round the stand outside turn 1: blue sheeting as tall as a man can reach twice, sponsor sheets on the first part of it, and a low white roof with a yellow edge that leaves the crowd in the shade. */
function turn1(C, site, { front, depth, style, named = 0 }) {
  const P = seatLine(front, depth), L = P[P.length - 1].s, n = Math.round(L / 5), K = site.kitAt(front[0], front[1]), B = style.base, D = depth - 1, eave = B + 3.4, back = eave + 0.27 * (D + 2.6); // one pitch, so that the roofs of its two halves meet
  const ground = (p) => C.groundZ(p.x, p.y), floor = style.level ? ground(P[0]) : null; // below nought is always measured from the ground: feet and sheeting reach down to it
  const at = (s, o, h) => { const p = along(P, s); return V(p.x + p.nx * o, p.y + p.ny * o, (h < 0 ? ground(p) : floor ?? ground(p)) + h); }, wall = (m, a, b, o, lo, hi, c) => K.face(m, [at(a, o, lo), at(b, o, lo), at(b, o, hi), at(a, o, hi)], c);
  for (let k = 0; k < n; k++) {
    const a = (k * L) / n, b = ((k + 1) * L) / n, old = (hex, by) => new THREE.Color(hex).multiplyScalar(1 - by + 2 * by * r());
    wall('membrane', a, b, -0.25, -0.8, B + 0.05, old('#283f7c', 0.12)); wall('dark', a, b, D + 0.3, B, back - 0.1);
    for (const [q, u, h0, h1] of [[0, 0.5, eave, (eave + back) / 2], [0.5, 1, (eave + back) / 2, back]]) { const o0 = -1.3 + (D + 2.6) * q, o1 = -1.3 + (D + 2.6) * u; for (const [m, down, c] of [['membrane', 0, old('#d5d8d6', 0.08)], ['dark', 0.12, null]]) K.face(m, [at(a, o0, h0 - down), at(b, o0, h0 - down), at(b, o1, h1 - down), at(a, o1, h1 - down)], c); }
    wall('membrane', a, b, -1.33, eave - 0.5, eave - 0.02, old('#c3c02f', 0.1)); wall('membrane', a, b, -1.34, eave - 0.02, eave + 0.3, old('#c9cbc6', 0.08));
    K.pipe('paint', at(a, -0.7, -0.5), at(a, -0.7, eave), 0.055, 5, '#aeb1b2'); K.pipe('paint', at(a, D + 0.5, -0.8), at(a, D + 0.5, back), 0.09, 5, '#aeb1b2');
  }
  for (let s = 1; s < L * named; s += 8.1) banner(site.cloths, (u, o, h) => at(u, -0.32 - o * 0.2, h), s, s + 7.9, 1.05, 2.95, 3, true);
}

/** The tall blue board on the pit wall by the finish line, which hides the lane from the cars on that side. */
function pitBoard(C, site) {
  const T = C.track, K = site.kitAt(...beside(T, 0, 1, 0)), at = (s, o, h) => { const [x, y] = beside(T, s, 1, 0.35 - o); return V(x, y, T.posAt(s).z + h); };
  for (let s = -36; s < 18; s += 6) for (const o of [0, -0.16]) K.face('paint', [at(s, o, 0), at(s + 6, o, 0), at(s + 6, o, 2.8), at(s, o, 2.8)], new THREE.Color('#141d38').multiplyScalar(0.9 + 0.2 * r()));
  for (let s = -35.6; s < 17; s += 9) banner(site.cloths, (u, o, h) => at(u, 0.05 + o * 0.1, h), s, s + 8.2, 0.75, 2.15, 3);
}

/** Blocks painted beyond the kerbs of the track data, or where it has none: [side, from, to (metres round the lap), metres wide, metres from one colour to the next]. */
export const PAINTED = [[-1, 436, 508, 1.5, 0.95], [1, 2206, 2326, 2.8, 0.34]];
/** The kerbs here turn from yellow to green to blue and start again. The shared kerb goes back to its second colour in between, so this is a thin skin over all of them, together with the broad white line beside them. */
function kerbs(C, site) {
  const T = C.track, pos = [], at = [], idx = [], ROW = 6;
  for (const side of [1, -1]) for (let i = 0, last = -9; i < T.n; i++) {
    const s = i * T.step, more = PAINTED.find(([q, a, b]) => q === side && s >= a && s <= b), w = (side > 0 ? T.wl : T.wr)[i], own = (side > 0 ? T.kerbL : T.kerbR)[i], kw = own > 0.5 ? own : 0, wide = Math.max(kw, more ? more[3] : 0); if (!wide) continue;
    for (const d of [0, kw * 0.25, kw, Math.min(kw + 0.08, wide), Math.min(kw + 0.6, wide), wide]) { // raised as far as the kerb itself reaches, then down on the ground
      const o = side * (w + d), x = T.x[i] - T.ty[i] * o, y = T.y[i] + T.tx[i] * o, road = T.heightAt(i, o); pos.push(x, d <= kw && kw ? road + (d > kw * 0.5 ? 0.055 : d ? 0.0275 : 0.002) + 0.004 : d < 0.5 ? road + 0.016 : C.groundZ(x, y) + 0.018, -y); at.push(d, kw, s, more ? more[4] : 0.95);
    }
    const b = pos.length / 3 - ROW; if (last === i - 1) for (let q = 0; q < ROW - 1; q++) idx.push(b - ROW + q, b - ROW + q + 1, b + q, b - ROW + q + 1, b + q + 1, b + q); last = i;
  }
  const mat = patch(new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -8 }), 'three colours', {
    uniforms: { uPaint: { value: C.scenery.paint.kerb.map((c) => new THREE.Color(c)) } }, vertHead: 'attribute vec4 aKerb; varying vec4 vKerb; varying vec2 vP;', vert: { begin_vertex: '@\nvKerb = aKerb; vP = position.xz;' },
    fragHead: `varying vec4 vKerb; varying vec2 vP; uniform vec3 uPaint[3]; ${NOISE} vec3 turn(float n) { n = mod(n, 3.0); return n < 0.5 ? uPaint[0] : n < 1.5 ? uPaint[1] : uPaint[2]; }`,
    frag: { map_fragment: `
      float u = vKerb.z / vKerb.w + 0.06 * (nNoise(vP * 3.1) - 0.5), wide = fwidth(vKerb.z) / vKerb.w, a = max(wide, 0.02), n = floor(u), f = u - n, aq = fwidth(vKerb.x) + 0.004, close = 1.0 - smoothstep(0.1, 0.5, wide);
      vec3 paint = mix(mix(turn(n - 1.0), turn(n), smoothstep(-a, a, f)), turn(n + 1.0), smoothstep(1.0 - a, 1.0 + a, f)) * mix(1.0, 0.84 + 0.3 * nHash(vec2(n, floor(vKerb.y * 4.0))), close); // some blocks were painted again later than others
      paint = mix(paint, (uPaint[0] + uPaint[1] + uPaint[2]) / 3.0, clamp(wide * 1.2 - 0.3, 0.0, 1.0));
      float stepped = step(vKerb.w, 0.5) * step(vKerb.x, vKerb.y) * smoothstep(0.35, 0.5, vKerb.x) * close; paint *= mix(1.0, 0.55 + 0.6 * f, stepped); // the inner half of the finest kerb is a flight of small ramps
      float tyres = smoothstep(0.5, 0.85, nNoise(vec2(vKerb.z * 0.09, vKerb.x * 2.6))) * (1.0 - smoothstep(0.6, 1.8, vKerb.x)), dirt = smoothstep(0.62, 0.9, nNoise(vP * 1.9)), grit = nNoise(vP * 38.0);
      diffuseColor.rgb = mix(paint, vec3(0.62, 0.62, 0.6), 1.0 - smoothstep(0.32 - aq, 0.32 + aq, vKerb.x)) * (0.8 + 0.2 * nNoise(vP * 0.8)) * (1.0 - 0.45 * tyres) * (1.0 - 0.35 * dirt) * mix(1.0, 0.9 + 0.2 * grit, close);`,
      lights_physical_fragment: '@\nmaterial.specularF90 *= mix(0.3, 1.0, uWet);' } }); // paint on rough ground keeps its colour against the sun
  wettable(mat, 'edge'); const m = site.mesh(geometry(pos, idx, { aKerb: [at, 4] }), flooded(mat, site.flood, 0.35), false); m.renderOrder = 1; m.name = 'kerbs';
}

/** The painted wall below the pit entry, along the outside of Laranjinha. The real one is a street artist's mural for Ayrton Senna; this is a pattern of coloured triangles with a yellow, green and blue helmet, made up here. */
export const WALL = [[[-276, 151], [-286, 142], [-294, 129], [-299, 114], [-302, 98], [-304, 82]], [[-279, -24], [-277, -36], [-275, -48], [-276, -62]]];
function mural(C, site) {
  const S = 2048, H = 192, map = canvasTexture(S, H, (c) => {
    const q = rng(77), col = ['#1c7a44', '#f0c62a', '#1f4f9e', '#e8622a', '#c22f4c', '#38a6b8', '#f3ece0', '#6b3a86', '#f08aa0', '#17355e'], cell = 48; for (let x = 0; x < S; x += cell) for (let y = 0; y < H; y += cell) { const a = col[Math.floor(q() * 10)], b = col[Math.floor(q() * 10)]; c.fillStyle = a; c.fillRect(x, y, cell, cell); c.fillStyle = b; c.beginPath(); if (q() < 0.5) { c.moveTo(x, y); c.lineTo(x + cell, y); c.lineTo(x, y + cell); } else { c.moveTo(x, y); c.lineTo(x + cell, y); c.lineTo(x + cell, y + cell); } c.fill(); if (q() < 0.3) { c.fillStyle = col[Math.floor(q() * 10)]; c.beginPath(); c.arc(x + cell / 2, y + cell / 2, cell * 0.3, 0, 7); c.fill(); } }
    for (const x of [420, 1440]) { c.save(); c.translate(x, H / 2 + 6); c.fillStyle = '#f2ead9'; c.fillRect(-150, -H, 300, 2 * H); c.beginPath(); c.ellipse(0, 0, 92, 82, 0, 0, 7); c.clip(); c.fillStyle = '#f3cd1e'; c.fillRect(-100, -100, 200, 200); c.fillStyle = '#1d8a48'; c.fillRect(-100, -44, 200, 20); c.fillStyle = '#1d47a0'; c.fillRect(-100, 34, 200, 20); c.fillStyle = '#14161a'; c.beginPath(); c.roundRect(-8, -18, 130, 46, 16); c.fill(); c.restore(); }
    for (let k = 0; k < 500; k++) { c.fillStyle = `rgba(30,24,18,${0.02 + 0.05 * q()})`; c.fillRect(q() * S, q() * H, 2 + 5 * q(), 20 + 90 * q()); } // rain streaks
  }), pos = [], uv = [], idx = [], K = site.kitAt(-290, 60); let run = 0;
  for (const line of WALL) { const b0 = pos.length / 3; line.forEach(([x, y], k) => { if (k) run += Math.hypot(x - line[k - 1][0], y - line[k - 1][1]); const g = C.groundZ(x, y); for (const [h, v] of [[g - 1, 0], [g + 5.6, 1]]) { pos.push(x, h, -y); uv.push(run / 62, v); } if (k) { const b = b0 + k * 2; idx.push(b - 2, b - 1, b, b, b - 1, b + 1); const [u, w] = line[k - 1], e = C.groundZ(u, w); K.pipe('concrete', V(u, w, e + 5.65), V(x, y, g + 5.65), 0.24, 5, '#b9b5a8'); } }); }
  site.mesh(geometry(pos, idx, { uv: [uv, 2] }), flooded(new THREE.MeshStandardMaterial({ map, roughness: 0.9, side: THREE.DoubleSide }), site.flood, 0.25), false);
}

/** White lattice masts with a ring at the top, all one shape. */
function masts(C, site) {
  const p = [], n = [], c = [], at = (x, y, z) => new THREE.Vector3(x, z, y), H = 17, K = new site.near.constructor(), half = (h) => 1.5 - 0.8 * (h / H); // three.js axes, foot at the origin
  for (let k = 0; k < 9; k++) { const a = (k * H) / 9, b = ((k + 1) * H) / 9, u = half(a), v = half(b); for (const [x, y] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { K.pipe('m', at(x * u, y * u, a - (k ? 0 : 1)), at(x * v, y * v, b), 0.09, 4); K.pipe('m', at(x * u, y * u, a), at(-y * v, x * v, b), 0.05, 3); K.pipe('m', at(x * v, y * v, b), at(-y * v, x * v, b), 0.05, 3); } }
  for (let k = 0; k < 10; k++) { const a = (k * Math.PI) / 5, b = ((k + 1) * Math.PI) / 5; for (const [R, h] of [[4.3, H], [3.7, H + 2.2]]) K.pipe('m', at(Math.cos(a) * R, Math.sin(a) * R, h), at(Math.cos(b) * R, Math.sin(b) * R, h), 0.13, 5); K.pipe('m', at(Math.cos(a) * 4.3, Math.sin(a) * 4.3, H), at(Math.cos(a) * 3.7, Math.sin(a) * 3.7, H + 2.2), 0.07, 4); if (k % 2) K.pipe('m', at(0, 0, H - 1.5), at(Math.cos(a) * 4.3, Math.sin(a) * 4.3, H), 0.08, 4); }
  const q = K.set('m'); p.push(...q.p); n.push(...q.n); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); const m = new THREE.InstancedMesh(g, flooded(new THREE.MeshStandardMaterial({ color: 0xe6e6e1, roughness: 0.5 }), site.flood, 0.25), MASTS.length), M = new THREE.Matrix4(); MASTS.forEach(([x, y], k) => m.setMatrixAt(k, M.makeRotationY(k * 0.7).setPosition(x, C.groundZ(x, y), -y))); m.computeBoundingSphere(); m.castShadow = true; site.group.add(m);
}

/** The waterworks across the avenue: five round reservoirs, two with blue domes, and the raised bowl. */
function waterworks(C, site) {
  OWN.tanks.forEach((k) => { const b = C.scenery.buildings[k], xs = b.p.filter((_, i) => i % 2 === 0), ys = b.p.filter((_, i) => i % 2), x = (Math.min(...xs) + Math.max(...xs)) / 2, y = (Math.min(...ys) + Math.max(...ys)) / 2, R = (Math.max(...xs) - Math.min(...xs)) / 2, z = C.groundZ(x, y), K = site.townAt(x, y), blue = k === 8 || k === 12, at = (h) => V(x, y, z + h); K.pipe('paint', at(-2), at(b.h), R, 36, blue ? '#5f86b8' : '#8fa9c4'); K.pipe('concrete', at(b.h), at(b.h + 0.5), R + 0.3, 36, '#9f9d94'); K.pipe(blue ? 'paint' : 'concrete', at(b.h + 0.3), at(b.h + (blue ? 1.9 : 0.6)), R, 36, blue ? '#234a92' : k === 11 ? '#4d473f' : '#98958a', 0.01); });
  const x = -408, y = 437, z = C.groundZ(x, y), K = site.townAt(x, y), at = (h) => V(x, y, z + h); [[-1, 3.2, 3], [3, 2.4, 14], [17, 2.4, 0]].slice(0, 2).forEach(([h, R, u]) => K.pipe('concrete', at(h), at(h + u + 2), R, 16, '#cfd3d4', 2.4)); K.pipe('concrete', at(17), at(22), 2.4, 24, '#d5d8d9', 9); K.pipe('paint', at(22), at(26), 9, 24, '#c9d3dc'); K.pipe('concrete', at(26), at(27.2), 9.1, 24, '#b9bcbb', 0.01);
}

const WALLS = ['#f1ead9', '#e3d3b0', '#d8b98d', '#c9d2cf', '#efe6cf', '#dba98a', '#b7c7b4', '#e5c36d', '#c8d6e0', '#d2cdc1'], TILES = { o: ['#ffa56e', '#ff9860', '#ffb486', '#f08e5c'], r: ['#c08a6c', '#cc9a7c', '#ac8068'], g: ['#a2a39d', '#8c8d88', '#b0aea4'], w: ['#eeeeea', '#dfe2e2'], d: ['#5f605d', '#74726b'], b: ['#5a7ea6'] };
/** The tightest rectangle round a footprint, its frame along the long side, and how much of it the footprint fills. */
function rectangle(P, z) {
  let best = null, area = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); area += p[0] * q[1] - q[0] * p[1]; if (l < 1) return; const u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], a = P.map(([x, y]) => x * u[0] + y * u[1]), c = P.map(([x, y]) => y * u[0] - x * u[1]), a0 = Math.min(...a), a1 = Math.max(...a), c0 = Math.min(...c), c1 = Math.max(...c), s = (a1 - a0) * (c1 - c0); if (!best || s < best.s) best = { s, u, a0, a1, c0, c1 }; }); if (!best) return null;
  let { u, a0, a1, c0, c1 } = best; if (c1 - c0 > a1 - a0) { u = [-u[1], u[0]]; [a0, a1, c0, c1] = [c0, c1, -a1, -a0]; } const at = (a, c) => [u[0] * a - u[1] * c, u[1] * a + u[0] * c]; return { F: frame(at(a0, c1), at(a1, c1), z), l: a1 - a0, w: c1 - c0, fill: Math.abs(area) / 2 / best.s };
}
/** The city beyond the walls: plastered and bare brick houses wall to wall, each under a roof of its real colour, many with a blue water tank on top. */
function houses(C, site, taken) {
  const T = C.track, road = []; for (let i = 0; i < T.n; i += 8) road.push([T.x[i], T.y[i]]); const drawn = new Set(); let k = 0;
  C.scenery.buildings.forEach((b, id) => {
    if (b.h >= 20) return; const P = []; for (let i = 0; i < b.p.length; i += 2) P.push([b.p[i], b.p[i + 1]]); const cx = P.reduce((a, p) => a + p[0], 0) / P.length, cy = P.reduce((a, p) => a + p[1], 0) / P.length; let d = 1e9; for (const [x, y] of road) d = Math.min(d, (x - cx) ** 2 + (y - cy) ** 2); if (d > 420 * 420) return; const kind = ROOFS[k++]; if (taken.has(id) || b.k === 'roof' || b.k === 'pit') return; // petrol stations and canopies stay with the shared code
    const zs = P.map((p) => C.groundZ(...p)), low = Math.min(...zs), z = Math.min(Math.max(...zs), low + 6), R = rectangle(P, z); if (!R || R.l < 2.5 || R.w < 2) return; drawn.add(b); const { F, l, w } = R, K = site.townAt(cx, cy), seed = Math.abs(Math.round(P[0][0] * 7 + P[0][1] * 3)), near = d < 230 * 230, lo = low - z - 1, big = l * w > 420, brick = !big && seed % 6 === 0, wall = brick ? '#b98468' : big ? ['#d5d3ca', '#b9bdbd', '#cbbfa8', '#8fa0a8'][seed % 4] : WALLS[seed % 10], h = Math.max(2.9, b.h - (kind === 'o' ? 0.8 : 0)), tile = new THREE.Color(TILES[kind][seed % TILES[kind].length]).multiplyScalar(0.8 + 0.3 * r()), pitched = R.fill > 0.78 && 'or'.includes(kind); if (pitched) tile.multiplyScalar(1.6); // the shingle picture is dark, and clay tiles are not
    if (R.fill > 0.78) K.box('plaster', F, [0, l], [0, w], [lo, h], wall, 'tb'); else { let a = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; }); const Q = a > 0 ? P : P.slice().reverse(); Q.forEach((p, i) => { const q = Q[(i + 1) % Q.length]; K.face('plaster', [V(p[0], p[1], z + lo), V(q[0], q[1], z + lo), V(q[0], q[1], z + h), V(p[0], p[1], z + h)], wall); }); for (const t of THREE.ShapeUtils.triangulateShape(Q.map((p) => new THREE.Vector2(...p)), [])) K.face(kind === 'd' ? 'concrete' : 'ribbed', t.map((i) => V(Q[i][0], Q[i][1], z + h)), tile); }
    if (pitched) { const e = 0.4, rise = Math.min(2.3, w * 0.22), hip = seed % 3 ? 0 : Math.min(l * 0.3, w * 0.45), A = F.at(hip - e, w / 2, h + rise), B = F.at(l - hip + e, w / 2, h + rise), q = [F.at(-e, -e, h - 0.1), F.at(l + e, -e, h - 0.1), F.at(l + e, w + e, h - 0.1), F.at(-e, w + e, h - 0.1)]; K.face('shingle', [q[1], q[0], A, B], tile); K.face('shingle', [q[3], q[2], B, A], tile); K.face(hip ? 'shingle' : 'plaster', [q[0], q[3], A], hip ? tile : wall); K.face(hip ? 'shingle' : 'plaster', [q[2], q[1], B], hip ? tile : wall); }
    else if (R.fill > 0.78) { const fall = kind === 'd' ? 0 : 0.5; K.face(kind === 'd' ? 'concrete' : 'ribbed', [F.at(l, 0, h + fall), F.at(0, 0, h + fall), F.at(0, w, h), F.at(l, w, h)], tile); if (near) for (const o of [0, w - 0.15]) K.box('plaster', F, [0, l], [o, o + 0.15], [h - 0.1, h + 0.75], wall, 'b'); }
    if (!big && !pitched && seed % 2 === 0 && d < 330 * 330) { const s = l * (0.25 + 0.5 * r()), o = w * (0.3 + 0.4 * r()); K.pipe('paint', F.at(s, o, h + 0.4), F.at(s, o, h + 1.5), 0.75, 7, '#2f63a6', 0.9); K.pipe('paint', F.at(s, o, h + 1.5), F.at(s, o, h + 1.8), 0.95, 7, '#3a70b4', 0.1); }
    if (d < 330 * 330) for (let f = 0.95; f < h - 1.2; f += 3) for (let s = 1.1 + (seed % 3) * 0.3; s < l - 1.5; s += big ? 6 : 3.1) for (const o of near ? [-0.04, w + 0.04] : [seed % 2 ? -0.04 : w + 0.04]) { const door = f < 1 && (seed + Math.floor(s)) % 4 === 0; K.face(door ? 'dark' : 'glass', [F.at(s, o, door ? 0 : f), F.at(s + (door ? 1 : 1.4), o, door ? 0 : f), F.at(s + (door ? 1 : 1.4), o, f + 1.15), F.at(s, o, f + 1.15)]); }
  });
  return drawn;
}

/** Brazil's flag, which the shared sheet of flags doesn't have: on poles, and tied over the rails. */
function brazil(site, time) {
  const map = canvasTexture(256, 180, (c, w, h) => { c.fillStyle = '#0a7a3c'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2ce1b'; c.beginPath(); c.moveTo(w * 0.08, h / 2); c.lineTo(w / 2, h * 0.09); c.lineTo(w * 0.92, h / 2); c.lineTo(w / 2, h * 0.91); c.fill(); c.fillStyle = '#1c3a86'; c.beginPath(); c.arc(w / 2, h / 2, h * 0.245, 0, 7); c.fill(); c.strokeStyle = '#eef0ee'; c.lineWidth = 6; c.beginPath(); c.arc(w * 0.44, h * 0.93, h * 0.47, -1.75, -0.98); c.stroke(); }, { wrap: false }), list = site.wave, g = new THREE.PlaneGeometry(1, 1, 8, 2).translate(0.5, -0.5, 0), a = new Float32Array(list.length * 2); list.forEach((f, k) => a.set([r() * 40, f.hang ? 0.1 : 0.9], k * 2)); g.setAttribute('aWave', new THREE.InstancedBufferAttribute(a, 2));
  const mat = flooded(patch(new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: 0.8 }), 'brazil', { uniforms: { uWaveT: time }, vertHead: 'attribute vec2 aWave; uniform float uWaveT;', vert: { begin_vertex: '@\n{ float k = uv.x * aWave.y, t = uWaveT * 5.0 + aWave.x; transformed.z += k * (0.15 * sin(uv.x * 7.0 - t) + 0.06 * sin(uv.x * 13.0 + uv.y * 4.0 - t * 1.7)); transformed.y -= k * uv.x * 0.25; }' } }), site.flood, 0.25), m = new THREE.InstancedMesh(g, mat, list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  list.forEach((f, k) => m.setMatrixAt(k, M.compose(f.p, q.setFromEuler(e.set(0, f.yaw, 0)), new THREE.Vector3(f.w, f.h, f.w)))); m.computeBoundingSphere(); m.castShadow = true; site.group.add(m);
}

export function build(C, flood, time) {
  const site = new Site(C, flood, PRINTS), S = C.scenery, taken = new Set([OWN.pit, OWN.tower, OWN.hospitality, OWN.bowl, ...OWN.tanks]); site.wave = []; site.M.plaster = plaster(flood); site.canvas.color.multiplyScalar(0.72); // tents that have stood in the city's air for years, and that must not burn out in the sun
 
  pits(C, site); tower(C, site); hospitality(C, site); S.stands.forEach((st, k) => { if (COVERED[k]) covered(C, site, st, COVERED[k]); else if (TERRACES[k]) terraces(C, site, st, TERRACES[k]); else { bleachers(C, site.kitAt(st.front[0], st.front[1]), st, TURN3[k], site.blocks, site.cloths, site.flags); turn3Roof(C, site, st); } });
  for (const st of ADDED) { const front = frontOf(st, C.track); bleachers(C, site.kitAt(front[0], front[1]), { front, depth: st.depth }, st.style, site.blocks, site.cloths, site.flags); if (st.front) turn1(C, site, st); }
  kerbs(C, site); pitBoard(C, site); const a = beside(C.track, 399.5, -1, -0.2), b = beside(C.track, 403.5, -1, -0.2); site.kitAt(...a).box('paint', frame(a, b, C.groundZ(...a)), [0, Math.hypot(b[0] - a[0], b[1] - a[1])], [-0.16, 0.16], [-0.2, 1.2], '#d2531d'); // the orange block where the marshals step through the wall: from turn 1 it stands right under the end of the stand
  site.flags.forEach((f, k) => { if (f.hang ? k % 3 === 0 : k % 2 === 0) { site.wave.push({ p: f.at, yaw: f.yaw, w: f.w * 1.1, h: f.h * 1.1, hang: f.hang }); f.gone = true; } else f.kind = 5 + (k % 7); }); site.flags = site.flags.filter((f) => !f.gone); // the first five of the shared flags belong to other countries' races
  mural(C, site); makeLake(C, site, time, LAKE); masts(C, site); waterworks(C, site); const drawn = houses(C, site, taken);
  TENTS.forEach(([x, y, l, w, deg], k) => { const a = (deg * Math.PI) / 180, u = [Math.cos(a), Math.sin(a)], c = [x - (u[0] * l) / 2 - (u[1] * w) / 2, y - (u[1] * l) / 2 + (u[0] * w) / 2]; marquee(site.town, frame(c, [c[0] + u[0] * l, c[1] + u[1] * l], C.groundZ(x, y)), l, w, -1.5, site.tents, k * 5 + 2); });
  const chunks = site.finish(time); brazil(site, time); const mine = new Set([...taken].map((k) => S.buildings[k]));
  return { group: site.group, chunks, draws: (b) => (mine.has(b) || drawn.has(b) ? 'all' : null), update: (night) => site.update(night) };
}
