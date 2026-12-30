// What sets this circuit apart, on top of its line in places.js. Plain settings only, read off onboard pictures of 2024 to 2026.
// turf: the hue of the grass in the satellite picture, as linear red, green, blue. sea is off and arched is on because montreal.js draws the river and the bridges itself.
const RED = '#b22a34', WHITE = '#dedcd6', LAWN = '#4d5a24', ROW = [[99, RED, WHITE]]; // ROW: behind every kerb runs a second, narrower row of blocks, out of step with the first
const kerbs = [[240, 284, 1], [418, 474, 1], [762, 806, 1], [1238, 1294, 1], [1402, 1442, 1], [2046, 2100, 1], [2781, 2841, 1], [3929, 3953, 1], [306, 392, -1], [720, 752, -1], [778, 848, -1], [1300, 1342, -1], [2008, 2034, -1], [2675, 2735, -1], [3905, 3919, -1], [3983, 4029, -1]];

export default {
  own: 'montreal', wild: true, forest: 'ardennes', turf: '0.074, 0.100, 0.037', sea: false, arched: true, ground: 'Building the island, the grandstands and the Biosphere',
  sky: 'white', // qualifying and race of 2024 and 2026 ran under one even sheet of cloud
  road: [0.99, 0.97, 1.03], runoff: [0.95, 0.94, 1.0], rubber: 0.3, patched: 0, // laid new for 2024: one even dark grey with a breath of violet, no repairs
  paint: { kerb: [RED, WHITE], block: 0.8, strip: [[99, LAWN]], sections: kerbs.map(([from, to, side]) => [from, to, side, { strip: ROW }]) }, // no painted strip: a thin white line, then grass (montreal.js lays it)
  // One sponsor for a whole stretch, almost without a gap. The order round the lap is partly a guess: seen are the start, Senna, turns 6 to 10 and the last chicane.
  boards: [['#c2101c', '#f4f1f1', 'Lenovo'], ['#edc900', '#b3121c', 'PIRELLI'], ['#131c33', '#e8ecf2', 'salesforce'], ['#0c0d11', '#e6e4df', 'FORMULA 1'], ['#17713f', '#e6d79c', 'ROLEX'], ['#7c1c4a', '#f1ecee', 'QATAR AIRWAYS'], ['#10142c', '#e3d9bd', 'LOUIS VUITTON'], ['#2340a8', '#eef1fa', 'bonjour québec'], ['#10224c', '#eef1f6', 'crypto.com'], ['#1f4a94', '#ecf0f7', 'AMERICAN EXPRESS']],
  walls: [
    [4120, 140, 0, 0], [140, 420, 1, 1], [140, 300, -1, 1], [300, 420, -1, 3], [420, 690, 0, 8], [690, 820, 0, 1], [820, 1160, 1, 8], [820, 1160, -1, 3], [1160, 1460, 0, 1], [1460, 1960, 0, 9],
    [1960, 2160, 1, 3], [1960, 2170, -1, 5], [2160, 2490, 1, 4], [2170, 2490, -1, 4], [2490, 2672, 1, 2], [2490, 2660, -1, 3], [2672, 2900, 1, 4], [2660, 2900, -1, 4], [2900, 3300, 0, 8], [3300, 3930, 1, 6], [3300, 3870, -1, 6],
    [3870, 3930, -1, 3], [3930, 4040, -1, 7], [4040, 4120, -1, 1], [3930, 4060, 1, 3], [4060, 4120, 1, -1],
  ],
  tyres: false, fence: '#b9bec1', fans: 'red', woodTint: [1.25, 1.3, 1.0],
  fields: [
    [306, 312, -1, 1.9, 6, '#1b1e23'], [312, 320, -1, 1.9, 10, '#1b1e23'], [320, 348, -1, 1.9, 14, '#1b1e23'], [348, 356, -1, 1.9, 10, '#1b1e23'], [356, 364, -1, 1.9, 6, '#1b1e23'], [324, 344, -1, 7.6, 9.2, '#c3b322', '#1b1e23', 2], // Senna: black, with yellow letters
    [2028, 2034, 1, 0.4, 2, '#cf7429'], [2034, 2040, 1, 0.4, 3.4, '#cf7429'], [2040, 2046, 1, 0.4, 3, '#cf7429'], [2046, 2052, 1, 1.8, 2.8, '#cf7429'], // turn 9: orange before the kerb
    [2684, 2738, 1, 0.8, 40, '#4f9fb4'], // the way straight on at the hairpin, sky blue in 2026
    [3890, 3896, -1, 0.4, 3, '#7d4a4a'], [3896, 3904, -1, 0.4, 4.4, '#7d4a4a'], [3904, 3920, -1, 2.3, 4.4, '#7d4a4a'], [3904, 3910, -1, 2.3, 3.6, '#c9702c'], [3892, 3898, -1, 3, 5.6, '#2c6157'], [3898, 3914, -1, 4.4, 7.6, '#2c6157'], // last chicane: brick red, orange, dark green
    [3980, 4120, -1, 0.4, 2.7, '#38604c'], [4004, 4010, -1, 1.9, 2.7, '#1d1e21'], // the foot of the Wall of Champions
  ],
};
