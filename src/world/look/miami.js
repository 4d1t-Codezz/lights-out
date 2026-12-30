// What sets this circuit apart, on top of its line in places.js. Plain settings only.
// arched: src/world/miami.js draws the footbridges and the motorway ramps. turf: the hue of the grass in the satellite picture, as linear red, green, blue.
// Walls, kerbs and paint are read off pictures taken from the cars and beside the road, 2022 to 2026; where they changed from year to year the newest one counts.
const TURQUOISE = '#009896', ROYAL = '#253f82', PURPLE = '#4a1836', GREEN = '#12854a', SCREED = '#66645f';
const [CRYPTO, TAG, ARAMCO, PIRELLI, HEINEKEN, QATAR, BULL, DHL, HARD, VUITTON] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], LEFT = 1, RIGHT = -1;
/** Painted ground from near to far (metres from the white line) in lanes, because its edges run at a slant: row(d) gives [from, to, colour] for the lane at d. It may reach past the barrier, where it is cut off. */
const apron = (side, near, far, step, row) => Array.from({ length: Math.round((far - near) / step) }, (_, k) => row(k * step).map(([from, to, colour]) => [from, to, side, near + k * step, near + (k + 1) * step, colour])).flat();
const BEHIND = 1.2; // where the painted strip ends

export default {
  own: 'miami', arched: true, turf: '0.092, 0.100, 0.052',
  sky: { as: 'cumulus', day: { fog: 0xc6d2dc, fogD: 0.00021 } }, day: [268, 44], // half past four, the middle of a race that starts at four
  bluePaint: [0.004, 0.31, 0.30], road: [1, 1.07, 1.26], runoff: [0.96, 1, 1.1],
  paint: { kerb: ['#b25a34', '#dcdad3'], block: 2.4, vergeWidth: 1.25, strip: [[-0.22, TURQUOISE], [99, '#e2e2de']] },
  tyres: false, // they stand behind the printed walls
  boards: [['#1d2752', '#ffffff', 'crypto.com'], ['#0d0e11', '#f4f4f2', 'TAG Heuer'], ['#0f8f50', '#ffffff', 'aramco'], ['#dfc600', '#c81e25', 'PIRELLI'], ['#17803c', '#f4f4f2', 'Heineken'], ['#561532', '#e9dfe4', 'QATAR AIRWAYS'], ['#7fa9bd', '#c8182b', 'Red Bull'], ['#dfc000', '#c4101f', 'DHL'], ['#0c0c10', '#f4f4f2', 'Hard Rock'], ['#191d52', '#e8d9b4', 'LOUIS VUITTON']],
  walls: [
    [5110, 392, LEFT, CRYPTO], [5296, 380, RIGHT, CRYPTO], [392, 742, LEFT, TAG], [380, 742, RIGHT, TAG], [742, 1404, 0, ARAMCO], [1404, 1716, 0, PIRELLI], [1716, 2392, LEFT, HEINEKEN], [1716, 1948, RIGHT, QATAR], [1948, 2392, RIGHT, HEINEKEN],
    [2392, 2640, 0, BULL], [2640, 3108, 0, DHL], [3108, 3402, 0, HARD], [3402, 3640, 0, PIRELLI], [3640, 4096, 0, CRYPTO], [4096, 4756, LEFT, DHL], [4096, 4262, RIGHT, DHL], [4262, 4452, RIGHT, QATAR], [4452, 4756, RIGHT, DHL], [4756, 5110, LEFT, VUITTON], [4756, 5120, RIGHT, VUITTON], [5120, 5296, RIGHT, QATAR],
  ],
  fields: [
    ...apron(LEFT, BEHIND, 27, 0.5, (d) => [[372, Math.max(396, 426 - 3.2 * d), ROYAL], [Math.max(396, 426 - 3.2 * d), 484 - 0.5 * d, TURQUOISE]]), // outside turn 1: royal blue first, turquoise beyond it
    ...apron(RIGHT, BEHIND, 16, 0.7, (d) => (d < 1.5 ? [[350, 456, TURQUOISE]] : [[352 + 1.5 * d, 446 - 1.8 * d, ROYAL]])), // and inside it, up to the pit exit
    ...apron(RIGHT, BEHIND, 14, 1, (d) => [[494 + 1.5 * d, 614, TURQUOISE]]),
    ...apron(RIGHT, BEHIND, 19, 1, (d) => (d > 3 && d < 12 ? [[1140, 1186 + d, TURQUOISE], [1186 + d, 1300 - 2 * d, GREEN], [1300 - 2 * d, 1350 - d, TURQUOISE]] : [[1140, 1350 - d, TURQUOISE]])),
    ...apron(LEFT, BEHIND, 41, 1, (d) => [[1294 + 0.4 * d, 1458, TURQUOISE]]),
    ...apron(RIGHT, BEHIND, 3.2, 1, (d) => [[1504 + 4 * d, 1668 - 4 * d, TURQUOISE]]),
    ...apron(LEFT, BEHIND, 9.2, 1, () => [[1622, 1722, TURQUOISE]]),
    ...apron(LEFT, BEHIND, 5.2, 1, () => [[3098, 3188, TURQUOISE]]),
    ...apron(RIGHT, BEHIND, 7.2, 1, (d) => [[3196 + 4 * d, 3346, TURQUOISE]]),
    ...apron(LEFT, BEHIND, 5.2, 1, () => [[3464, 3576, TURQUOISE]]),
    ...apron(RIGHT, BEHIND, 13.2, 1, () => [[3464, 3582, TURQUOISE]]),
    ...apron(LEFT, BEHIND, 4.2, 1, () => [[3588, 3628, TURQUOISE]]),
    ...apron(RIGHT, BEHIND, 38, 1, (d) => [[4884 - 0.2 * d, 4958, TURQUOISE]]),
    ...apron(LEFT, BEHIND, 8.2, 1, () => [[4892, 4964, TURQUOISE]]),
    ...apron(LEFT, BEHIND, 9.2, 1, () => [[4990, 5114, TURQUOISE]]),
    ...apron(RIGHT, BEHIND, 31, 0.7, (d) => (d > 3.5 && d < 14 ? [[5122 + 4 * d, 5198 + 2 * d, TURQUOISE], [5198 + 2 * d, 5292, PURPLE]] : [[5122 + 4 * d, 5296, TURQUOISE]])), // inside the last corner, with the airline's field in it
    ...apron(RIGHT, BEHIND, 5.2, 1, (d) => [[5296, 5352 - 4 * d, TURQUOISE]]),
    ...[[1064, 1140, LEFT], [2150, 2262, LEFT], [2352, 2384, LEFT], [2494, 2614, LEFT], [2768, 2836, LEFT], [3632, 3804, LEFT], [4582, 4592, LEFT], [4728, 4812, LEFT], [708, 740, RIGHT], [890, 990, RIGHT], [1040, 1140, RIGHT], [2142, 2284, RIGHT], [3632, 4882, RIGHT]].flatMap(([from, to, side]) => apron(side, BEHIND, 3.2, 1, () => [[from, to, SCREED]])), // no grass grows between the paint and the walls: bare screed, blurred with the green behind it in the satellite picture
  ],
  gantries: [['#0c1a38', '#f2f0ea', 'crypto.com']], // the signs over the road, in turns from the start line on
};
