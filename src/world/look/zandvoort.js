// What sets this circuit apart, on top of its line in places.js. Plain settings, read off pictures from the cars (2021 to 2026) and, for where each kerb and patch of asphalt begins and ends, off the satellite picture.
// turf: dry dune grass, olive with straw in it. bluePaint is off: the shadows in the satellite picture were taken for paint. What really is painted, outside turns 1 and 3, stands in `fields`; its lettering is in zandvoort.js.
const WHITE = '#e6e4de', ORANGE = '#df7a2b', RED = '#cf3f30', BLUE = '#2f4b86', DUST = '#857f52', ASPHALT = '#76787a', GREEN = '#3f9a5c', SKY = '#3f78a6';

/** The wide kerb at the exit of a corner: long blocks of orange and white, and at its far end the last few metres in the red, white and blue of the flag. */
const exit = (from, to, side) => [[from, to - 11, side, { kerb: [ORANGE, WHITE], block: 9 }], [to - 11, to, side, { kerb: [RED, WHITE, BLUE], block: 3 }]];
/** Asphalt right up to the white line, where elsewhere there is grass. */
const asphalt = (from, to, side) => [from, to, side, { strip: [[99, ASPHALT]] }];

// Boards, by their number in `boards`. A printed panel is 6 m of wall, so every border below lies where one panel ends and the next begins.
const [GREEN_BEER, ZERO, OIL, OIL_BLUE, WATCH, PARCELS, CRUISES, TYRES, CROWN, HASHTAG, BARE] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, -1];
/** Panels of 6 m that take turns along a straight. */
const inTurns = (from, to, side, ...boards) => Array.from({ length: Math.round((to - from) / 6) }, (_, k) => [from + 6 * k, from + 6 * k + 5.5, side, boards[k % boards.length]]);

export default {
  own: 'zandvoort', wild: true, forest: 'ardennes', bluePaint: false, town: { glass: 200, balconies: 6, walls: ['#d9d2c4', '#b98a68', '#e6e2d8', '#c9c4b8', '#a9765a'] }, ground: 'Building the grandstands and the dunes',
  sky: { as: 'cumulus', day: { sky: 1.6 } },
  road: [1.2, 1.34, 1.42], rubber: 0.15, patched: 0.03,
  turf: '0.098, 0.126, 0.028', dry: 0.3, straw: '0.165, 0.132, 0.056',
  rails: true, tyres: false, boardShare: 0, fence: '#7b8078',
  boards: [['#0f6b38', '#f2f2ee', 'Heineken'], ['#23509e', '#f2f2ee', '0.0'], ['#1f7a45', '#f2f2ee', 'aramco'], ['#2c6ea6', '#f2f2ee', 'aramco'], ['#17191d', '#e4e4e0', 'TAG Heuer'], ['#f0bd00', '#c4141f', 'DHL'], ['#1c2a55', '#eef0f2', 'MSC CRUISES'], ['#f2cf00', '#c4141f', 'PIRELLI'], ['#0a5a37', '#cdb56c', 'ROLEX'], ['#15171a', '#eeeeea', '#DutchGP']],
  walls: [
    [3641, 3897, 1, GREEN_BEER], ...inTurns(-359, 301, 1, GREEN_BEER, ZERO), [301, 523, 1, GREEN_BEER], [523, 671, 1, HASHTAG], [671, 985, 1, OIL], [985, 1181, 1, HASHTAG], [1181, 1695, 1, WATCH], [1695, 1997, 1, BARE], [1997, 2425, 1, PARCELS], [2425, 2769, 1, CRUISES], [2769, 3105, 1, TYRES], [3105, 3641, 1, CROWN],
    [3645, 3801, -1, BARE], [3801, 3929, -1, GREEN_BEER], ...inTurns(-327, -123, -1, GREEN_BEER, ZERO), [-123, -73, -1, GREEN_BEER], ...inTurns(-73, 317, -1, GREEN_BEER, ZERO), [317, 437, -1, GREEN_BEER], [437, 675, -1, HASHTAG], [675, 1019, -1, OIL], [1019, 1189, -1, HASHTAG], [1189, 1695, -1, WATCH], [1695, 2003, -1, BARE], [2003, 2295, -1, PARCELS], [2295, 2425, -1, BARE], [2425, 2749, -1, CRUISES], [2749, 3153, -1, TYRES], [3153, 3189, -1, HASHTAG], [3189, 3645, -1, CROWN],
  ],
  paint: { // the narrow kerbs on the inside of the corners are faded red and white in short blocks; most of the lap has no kerb at all, only the line and then grass
    kerb: ['#a85540', '#dcd9d0'], block: 1.3, vergeWidth: 0.2, strip: [[0.04, WHITE], [99, DUST]],
    sections: [
      ...exit(436, 514, 1), ...exit(726, 784, 1), ...exit(898, 986, -1), ...exit(1804, 1862, 1), ...exit(2082, 2252, 1), ...exit(2582, 2660, -1), ...exit(3214, 3302, -1), ...exit(3558, 3648, 1),
      [1246, 1300, 1, { kerb: [RED, WHITE, ORANGE], block: 2.2 }], [1372, 1406, -1, { kerb: ['#d9912f', WHITE], block: 2.4 }], [798, 924, 1, { kerb: ['#b7b1a4', WHITE], block: 2.4 }], [2486, 2574, 1, { kerb: ['#b7b1a4', WHITE], block: 2.4 }],
      asphalt(317, 352, 1), asphalt(930, 988, 1), asphalt(3700, 3985, 1), asphalt(4190, 330, -1), [786, 898, -1, { strip: [[0.04, WHITE], [99, GREEN]] }],
    ],
  },
  // turn 3: a strip along the foot of the bank. Turn 1: the mouth of the old escape road, blue along the line and green behind it, both running out to a point.
  fields: [[786, 903, -1, 0.5, 3.3, GREEN, SKY, 13],
    { c: '#3560b4', p: [-227.5, 395.4, -223.4, 402.4, -218, 408.6, -211.7, 413.9, -204.5, 417.8, -196.8, 420.4, -202.8, 419.9, -211, 417.5, -220.9, 411.7, -232.5, 397.9] },
    { c: GREEN, p: [-232.5, 397.9, -220.9, 411.7, -211, 417.5, -202.8, 419.9, -196.8, 420.4, -198, 424.8, -206.5, 425.7, -217.7, 423.2, -229.8, 414.5, -238.8, 401] }],
  gantries: [['#0b5a2c', '#f2f0ea', 'Heineken']], // the signs over the road, in turns from the start line on
};
