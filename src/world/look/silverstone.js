// What sets this circuit apart, on top of its line in places.js. Plain settings only.
// Read off pictures from the cars of 2023 to 2026: kerbs of white blocks on bare asphalt with red slabs behind the apexes, green strips at the exits, long bands of boards in one colour for each corner and no tyre walls in sight.
// turf, straw, dry: olive lawns burnt to straw, as in the summers of 2025 and 2026. bluePaint: the green paint the satellite picture shows in the run-off.
// road, runoff: the asphalt is an even grey with a hint of purple, darker than the ordinary mix.
// arched: src/world/silverstone.js draws the bridges, and the paint that is finer than these settings can say.
const GREEN = '#1a6544', RED = '#ab2a20', BLUE = '#1d3f8f', GRAVEL = '#876c48', WHITE = '#e9e9e4', WORN = '#5f5a4c', BLOCK = '#dfdfda', ASPHALT = '#3a393f';
const line = [0.2, WHITE], exit = { strip: [line, [99, GREEN]] };
const slab = (s, side, near, long = 2.6) => [s, s + long, side, near, near + 1.25, RED]; // a red block behind the kerb of an apex

export default {
  own: 'silverstone', arched: true, wild: true, forest: 'ardennes', woodTint: [0.66, 0.62, 0.66], sky: 'cumulus',
  turf: '0.080, 0.080, 0.022', dry: 0.55, straw: '0.124, 0.096, 0.040', bluePaint: [0.02, 0.14, 0.05], gravelTint: '0.80, 0.72, 0.57',
  road: [0.82, 0.89, 1.09], runoff: [0.84, 0.89, 1.05], patched: 0.03, rubber: 0.25, tyres: false,
  paint: {
    kerb: [ASPHALT, '#ecece8'], block: 2.4, strip: [line, [99, WORN]],
    sections: [[5008, 5128, -1, { block: 2, strip: [line, [99, BLOCK, ASPHALT]] }], [876, 932, -1, { block: 2, strip: [line, [99, BLOCK, ASPHALT]] }], [488, 664, 1, exit], [1240, 1420, 0, exit], [2262, 2372, 1, exit], [2480, 2560, 1, exit], [3114, 3275, 1, exit], [3725, 3970, 1, exit], [4955, 5250, 1, exit], [5490, 5580, -1, exit], [5711, 130, 1, exit], [5600, 5711, 1, { kerb: ['#a03428', '#ecece8'], strip: [line, [99, GREEN]] }]],
  },
  fields: [
    [490, 600, 1, 1.4, 2.2, GREEN], [860, 872, 1, 0.5, 3.2, GREEN], [968, 988, 1, 1.2, 3.3, GREEN], [1190, 1262, 1, 0.5, 1.6, GREEN], [1262, 1440, -1, 1.2, 2.6, GREEN],
    [2262, 2374, 1, 1.2, 3.1, GREEN], [2480, 2562, 1, 1.8, 3.2, GREEN], [3114, 3268, 1, 1.5, 2.5, GREEN], [3728, 3790, 1, 1.2, 3.3, GREEN], [3926, 3968, 1, 1.2, 3.3, GREEN],
    [4958, 5252, 1, 0.5, 2.6, GREEN], [5496, 5580, -1, 1.1, 3.2, GREEN], [5606, 5830, 1, 1.4, 3.3, GREEN], [5830, 110, 1, 1.1, 2.7, GREEN], [5836, 112, 1, 2.7, 9, GRAVEL],
    [866, 908, -1, 1.7, 7, '#4f4f2a'], [2216, 2300, -1, 3.4, 12, '#155a2e'], [5104, 5134, -1, 2.1, 6, BLUE], [5118, 5150, -1, 6, 8.5, GREEN], [5134, 5156, -1, 2.1, 6, GREEN],
    [5008, 5128, -1, 0.5, 1.8, ASPHALT, BLOCK, 2], [876, 932, -1, 0.5, 1.7, ASPHALT, BLOCK, 2], // kerbs that lie flat on the ground, newer than the satellite picture
    slab(396, -1, 1.5), slab(412, -1, 1.5), slab(897, -1, 2), slab(1010, 1, 1.3), slab(1026, 1, 1.3), slab(1232, 1, 1.6), slab(1966, 1, 1.3), slab(1982, 1, 1.7), slab(2146, -1, 1.4), slab(2206, -1, 1.6),
    slab(3064, -1, 1.5), slab(3079, -1, 1.5), slab(3734, -1, 1.5), slab(3848, 1, 1.4), slab(4006, -1, 2), slab(5042, -1, 2.1), slab(5067, -1, 2.1), slab(5500, 1, 2), slab(5516, 1, 2), slab(5560, -1, 1.5),
  ],
  // the names seen on the walls in those pictures, and plain red and white for the painted concrete between them
  boards: [['#4a1836', '#efe9ec', 'QATAR AIRWAYS'], ['#cf2f2b', '#fff', 'Lenovo'], ['#1c2340', '#f4f4f4', 'aws'], ['#f0b90b', '#a8181c', 'PIRELLI'], ['#f3b700', '#c40a14', 'DHL'], ['#0f4a3c', '#f2f2ee', 'allwyn'], ['#0d6b57', '#f2f2ee', 'aramco'], ['#b3202c', '#b3202c', ''], ['#dcdcd8', '#dcdcd8', ''], ['#1a1f3d', '#eceade', 'EXPLORA']],
  boardShare: 0.5,
  walls: [
    [5760, 330, 0, 0], [330, 560, 0, 1], [780, 980, 1, 5], [980, 1130, -1, 5], [1130, 1330, 0, 3], [1850, 2070, -1, 6], [2070, 2190, 1, 2], [2190, 2405, 1, 1], [2405, 2430, 1, 7], [2430, 2445, 1, 8], [2445, 2480, 1, 7],
    [2960, 3050, 1, 2], [3050, 3110, 1, 7], [3110, 3165, 1, 8], [3165, 3215, 1, 7], [3215, 3235, 1, 8], [3640, 3700, 1, 7], [3700, 3740, 1, 8], [3740, 3800, 1, 7], [3990, 4030, 1, 7], [4030, 4060, 1, 8], [4060, 4240, 1, 7],
    [4265, 4350, -1, 7], [4350, 4410, -1, 8], [4410, 4480, -1, 7], [4545, 4705, -1, 8], [4705, 4860, -1, 7], [4865, 4930, -1, 8], [4300, 4420, 1, 4], [4600, 4720, 1, 4],
    [4900, 5270, 1, 0], [5290, 5470, 1, 9], [5470, 5760, 1, 3], [5215, 5232, -1, 8], [5232, 5258, -1, 7], [5258, 5290, -1, 8], [5290, 5322, -1, 7], [5322, 5352, -1, 8],
  ],
};
