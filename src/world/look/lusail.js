// What sets this circuit apart, on top of its line in places.js: plain settings, and the painted run-off, whose patterns are worked out tile by tile below.
// turf: the run-off here is asphalt under blown sand, so what the ground map calls grass takes that colour from the satellite picture. feels: and it grips like asphalt; there is no lawn inside these barriers.
// sand: under the lamps the real sand is ochre, twice as much red as blue (sRGB 138, 123, 74 and 225, 208, 155), where the satellite picture has it nearly white.
// ownGrass: sand, paving and asphalt lie side by side, so the ground keeps the picture's colours. warmPaint is for red only: the yellow in the picture is sand or earth.
// trusses: the floodlight masts are those of src/world/lusail.js, so the shared ones stay away.
// Real: where every band and pattern lies and how wide it is, read off the satellite picture of the 2024 and 2025 races to about a metre; the colours, off onboard pictures under the lamps. Judged by eye: which tile of a pattern has which colour.
const ORANGE = '#cf6420', MAROON = '#6b2740', CORAL = '#d4606a', BLUE = '#31478f', NAVY = '#1b1f3f', CREAM = '#cbc596', SKY = '#66a5c6', GREEN = '#4b8a48', PINE = '#1f4a3a', SALMON = '#cf9184', LILAC = '#8d7fb0';
const LEFT = 1, RIGHT = -1, TILE = 2; // m along one side of a tile

/** Tiles between two edges that may swing in and out: near(s) and far(s) in metres from the white line; colour(i, j): of tile i along the lap in row j. Neighbours of one colour, side by side away from the road, become one piece. */
function tiles(from, to, side, near, far, colour, deep = TILE) {
  const out = []; for (let i = 0; from + (i + 0.5) * TILE < to; i++) {
    const s = from + (i + 0.5) * TILE, a = near(s), b = far(s); let run = null;
    for (let j = Math.floor(a / deep); j * deep < b - 0.05; j++) { const c = colour(i, j), end = Math.min(b, (j + 1) * deep); if (run?.[5] === c) run[4] = end; else out.push((run = [s - TILE / 2, s + TILE / 2, side, Math.max(a, j * deep), end, c])); }
  }
  return out;
}
/** An edge that swells from one width to another and back, over the given metres at each end. */
const swell = (from, to, low, high, rise, fall = rise) => (s) => { const t = Math.min(1, Math.max(0, Math.min((s - from) / rise, (to - s) / fall))); return low + (high - low) * t * t * (3 - 2 * t); }, flat = (v) => () => v;
const chance = (i, j, k = 0) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
/** Diamonds one inside the other, seven tiles from one to the next: rings lists the colours from the middle outwards. middle: the row they are centred on. */
const diamonds = (rings, middle, every = 7) => (i, j) => rings[Math.min(rings.length - 1, Math.abs((((i % every) + every) % every) - (every >> 1)) + Math.abs(j - middle))];
/** Cream ground with loose long lozenges on it, never two rows alike. */
const loose = (colours, share = 0.3) => (i, j) => { const long = 3 + Math.floor(chance(j, 5) * 4), k = Math.floor((i + 9 * chance(j, 1)) / long); return chance(k, j) < share ? colours[Math.floor(chance(k, j, 3) * colours.length)] : CREAM; };
/** One pattern that breaks up into another towards both ends, over the given number of tiles. */
const fading = (inner, outer, n, over) => (i, j) => (chance(i, j, 9) < Math.min(i, n - i) / over ? inner(i, j) : outer(i, j));

/** The chain of open diamonds round the outside of Turn 1: the middle of each on the map. */
const CHAIN = [[-654, 384], [-640, 391], [-627, 398], [-613, 401], [-598, 398], [-584, 390], [-573, 382], [-560, 374], [-548, 365], [-535, 357], [-522, 348], [-509, 340], [-497, 331], [-484, 323], [-472, 314], [-459, 305]];
const chain = CHAIN.flatMap(([x, y], k) => { const [a, b] = [CHAIN[Math.max(0, k - 1)], CHAIN[Math.min(CHAIN.length - 1, k + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, c = [CORAL, SKY, NAVY][k % 3], at = (u, v) => [x + ux * u - uy * v, y + uy * u + ux * v], P = [[7.4, 0], [0, 5.6], [-7.4, 0], [0, -5.6]], hole = 0.32; return P.map((p, q) => { const o = P[(q + 1) % 4]; return { p: [...at(...p), ...at(...o), ...at(o[0] * hole, o[1] * hole), ...at(p[0] * hole, p[1] * hole)], c }; }); });

const WIDE = 6, bulge = swell(733, 862, WIDE, 23, 62), bulge16 = swell(4925, 5078, WIDE, 10.5, 45); // WIDE: the painted strip next to the road (paint.vergeWidth); what lies further out is laid on the ground as fields
const edged = (inner, edge, first, last) => (i, j) => (j <= first || j >= last ? (i % 2 ? NAVY : edge) : inner(i, j)), blueDiamonds = diamonds([SKY, NAVY, SKY, SKY, NAVY], 5);
const fields = [
  // outside Turn 1: maroon with a cream rim, green diamonds, cream, and the chain
  ...tiles(733, 862, LEFT, flat(WIDE), bulge, () => MAROON, 40), ...tiles(735, 805, LEFT, bulge, (s) => bulge(s) + swell(735, 805, 0.5, 3.6, 25)(s), () => CREAM, 60), ...tiles(805, 885, LEFT, (s) => (s < 862 ? bulge(s) : WIDE), swell(790, 900, 8, 31, 40, 48), edged(diamonds([BLUE, GREEN, BLUE, GREEN, GREEN], 9), GREEN, 2, 14)), ...tiles(885, 985, LEFT, flat(WIDE), swell(860, 988, WIDE, 15, 20, 62), loose([GREEN, NAVY, PINE, CORAL])), ...chain,
  // outside Turns 4 to 6 and the hairpin after them: coral, lilac and pale blue
  ...tiles(1715, 2027, LEFT, flat(WIDE), swell(1705, 2035, WIDE, 29, 70, 95), fading(edged(diamonds([SKY, CORAL, LILAC, CORAL, CORAL], 8), LILAC, 3, 13), loose([CORAL, SKY, NAVY, CORAL], 0.42), 156, 46)), ...tiles(2220, 2326, RIGHT, flat(WIDE), swell(2205, 2340, WIDE, 27, 45, 60), fading(edged(diamonds([SKY, CORAL, SKY, CORAL, LILAC], 7), LILAC, 3, 12), loose([SKY, CORAL, CREAM], 0.4), 53, 12)),
  // outside Turns 9 and 10: pale blue on navy, then green on navy
  ...tiles(2885, 3118, LEFT, flat(WIDE), swell(2872, 3128, WIDE, 22, 55, 50), fading(edged(diamonds([SKY, NAVY, SKY, NAVY, NAVY], 6), CORAL, 3, 9), loose([SKY, NAVY, CORAL, PINE], 0.38), 116, 44)), ...tiles(3150, 3376, RIGHT, flat(WIDE), swell(3136, 3392, WIDE, 27, 60, 80), fading(edged(diamonds([NAVY, GREEN, NAVY, GREEN, GREEN], 8), PINE, 3, 12), loose([GREEN, NAVY, CORAL, PINE], 0.4), 113, 40)),
  // the long blue carpet outside Turns 12 to 14, and the one before Turn 15
  ...tiles(3780, 4430, LEFT, flat(WIDE), swell(3768, 4442, WIDE, 28, 95, 150), fading(edged(blueDiamonds, GREEN, 3, 12), loose([SKY, NAVY, GREEN, CORAL], 0.4), 325, 95)), ...tiles(4500, 4720, RIGHT, flat(WIDE), swell(4486, 4732, WIDE, 28, 50, 60), fading(edged(blueDiamonds, NAVY, 3, 12), loose([SKY, NAVY, BLUE], 0.4), 110, 34)), ...tiles(4728, 4893, RIGHT, flat(WIDE), (s) => 11 - (3.5 * (s - 4728)) / 165, () => CORAL, 40),
  // outside the last corner: maroon again, and blue and green
  ...tiles(4925, 5078, LEFT, flat(WIDE), bulge16, () => MAROON, 40), ...tiles(4955, 5047, LEFT, bulge16, swell(4938, 5060, 9, 30, 40), edged(diamonds([BLUE, GREEN, BLUE, GREEN, BLUE], 10), BLUE, 5, 14)), ...tiles(5047, 5155, LEFT, bulge16, swell(5010, 5160, WIDE, 14, 20, 70), loose([GREEN, NAVY, SKY])),
  [1283, 1385, RIGHT, WIDE, 30, '#30394f'], // a block of bluish asphalt inside Turn 3
];
/** The bands next to the road: [from, to, side, the metres from the white line where each colour ends]. Beyond the last one lies bare asphalt. */
const BARE = '#69685f', bands = (list, side) => list.map(([from, to, ...to_]) => [from, to, side, { strip: [...to_, [99, BARE]].slice(0, 4) }]);
const sections = [
  [5205, 530, LEFT, { block: 1.7, strip: [[1.2, CORAL], [2.9, SKY, BLUE], [4.7, BLUE, SKY], [99, CORAL]] }], // the start straight: rows of blue diamonds between two coral lines
  ...bands([[555, 862, [WIDE, MAROON]], [862, 985, [5.5, ORANGE]], [985, 1165, [3.5, ORANGE]], [1185, 1527, [6, ORANGE]], [1527, 2060, [5.5, BLUE]], [2070, 2365, [3, BLUE]], [2365, 2743, [5.5, BLUE]], [2743, 3120, [5.5, NAVY]], [3120, 3535, [2.5, NAVY]], [3550, 4035, [5.5, NAVY]], [4035, 4168, [3, PINE], [5.5, SALMON]], [4168, 4240, [5.5, CORAL]], [4240, 4388, [3, PINE], [5.5, SALMON]], [4388, 4432, [5.5, CORAL]], [4432, 4660, [3.5, CORAL]], [4675, 4893, [6, CORAL]], [4893, 5173, [5.6, MAROON]]], LEFT),
  ...bands([[5190, 480, [3, MAROON]], [550, 700, [2.5, MAROON]], [700, 935, [2.2, ORANGE]], [995, 1240, [6, ORANGE]], [1270, 1390, [3.7, ORANGE]], [1420, 1527, [2, ORANGE]], [1527, 1810, [2.5, BLUE]], [1850, 2030, [3, BLUE]], [2050, 2170, [5.5, BLUE]], [2170, 2240, [5.5, NAVY]], [2240, 2340, [5.5, BLUE]], [2365, 2740, [3, BLUE]], [2743, 3080, [3.5, NAVY]], [3120, 3390, [6, NAVY]], [3390, 4035, [3, NAVY]], [4035, 4430, [3.3, CORAL]], [4435, 4555, [6, CORAL]], [4555, 4728, [3, PINE], [5, SALMON]], [4728, 4893, [6, CORAL]], [4893, 5110, [6, MAROON]]], RIGHT),
];
export default {
  own: 'lusail', feels: { grass: 'asphalt' }, ownGrass: true, warmPaint: 'red', turf: '0.108, 0.107, 0.094', sand: '0.86, 0.70, 0.40', trusses: true, rubber: 0.25, road: [0.72, 0.73, 0.75],
  paint: { kerb: ['#7c2a50', '#d9d9d5'], vergeWidth: WIDE, strip: [[99, BARE]], sections }, fields,
  boards: [['#4f122c', '#f1eeea', 'QATAR AIRWAYS'], ['#0e1a3a', '#e9ebf0', 'crypto.com'], ['#f0f0ee', '#0a7a42', 'aramco'], ['#1b1c20', '#f2c200', 'PIRELLI'], ['#174f9c', '#eef1f5', 'AMERICAN EXPRESS'], ['#c9151c', '#f3f1ee', 'Lenovo'], ['#f2c200', '#c40a14', 'DHL'], ['#26303c', '#f08c00', 'aws']],
  walls: [[5100, 660, 0, 0]], boardShare: 0.45, tyres: ['#4c1a2e', '#8d8985'],
  gantries: [['#5c1230', '#f2f0ea', 'QATAR AIRWAYS'], ['#0c1a38', '#f2f0ea', 'crypto.com']], // the signs over the road, in turns from the start line on
};
