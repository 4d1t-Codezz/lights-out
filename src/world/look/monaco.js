// What sets this circuit apart, on top of its line in places.js. Plain settings only. sea is off because monaco.js brings its own, at the height of the quays, with its own boats.
// Read off pictures from the cars, 2018 to 2026. Colours are what paint or board has before the light falls on it, so they are darker than on the pictures.
const ROAD = '#66645f', STONE = '#a59c8f', RED = '#b02a34', WHITE = '#cfccc4', BRICK = '#8a5544'; // the asphalt runs on past the white line until the pale stone the barriers stand on
const LOW = [[1.15, ROAD], [99, RED, WHITE]]; // a flat kerb, painted right against the foot of the barrier
const [ROLEX, CASINO, MSC, PIRELLI, EXPLORA, SALES, ARAMCO, HEINEKEN, LENOVO, AWS] = Array(10).keys(), BARE = -1;
export default {
  own: 'monaco', sea: false,
  sky: { as: 'clear', day: { color: 0xfff4e6, hemiColor: 0xe4e4e2, grade: { low: [1.1, 1, 0.88] } } },
  road: [0.84, 0.85, 0.87], rubber: 0.28, patched: 0.34, // neutral town asphalt, dug up and laid again
  paint: { kerb: [RED, WHITE], block: 1.25, vergeWidth: 2, strip: [[1.7, ROAD], [99, STONE]], sections: [
    [1262, 1400, -1, { strip: [[0.75, RED, WHITE], [99, BRICK]] }], // round the hotel the pavement is red brick
    [1444, 1503, 1, { strip: LOW }], [1938, 2064, -1, { strip: LOW }],
  ] },
  boards: [['#0b6a45', '#e6d58e', 'ROLEX'], ['#ac2f42', '#f0e6df', 'CASINO'], ['#141d42', '#eef0f3', 'MSC'], ['#e8cb00', '#c4141f', 'PIRELLI'], ['#10182f', '#d9dde6', 'EXPLORA'], ['#141a33', '#dfe5ef', 'salesforce'], ['#1d4fa8', '#eef2f5', 'aramco'], ['#0f7a43', '#f2f2ee', 'Heineken'], ['#c3121d', '#f6f4f2', 'Lenovo'], ['#19202f', '#eef0f0', 'aws']],
  boardShare: 0.5, walls: [ // which name stands where; the armco is left to be seen where the pictures show it
    [3130, 172, -1, ROLEX], [3190, 60, 1, BARE], [60, 176, 1, ROLEX], [280, 560, 1, BARE], [300, 700, -1, SALES], [560, 700, 1, SALES], [700, 772, 0, EXPLORA], [772, 850, 1, CASINO], [850, 930, 1, ARAMCO], [890, 965, -1, CASINO],
    [1165, 1238, -1, ARAMCO], [1262, 1400, 1, BARE], [1400, 1505, 0, BARE], [1505, 1560, 0, BARE], [1560, 1838, 1, CASINO], [1560, 1882, -1, BARE], [1838, 1882, 1, BARE], [1886, 1950, 0, LENOVO], [1950, 2066, 0, BARE],
    [2396, 2512, 1, MSC], [2396, 2512, -1, EXPLORA], [2850, 2934, 1, HEINEKEN], [2880, 2934, -1, ARAMCO], [2934, 3012, 1, PIRELLI], [3012, 3074, 1, HEINEKEN],
  ],
  leaves: [1.45, 1.75, 1.4], // umbrella pines and holm oaks: dark, dull green
  tunnel: { tube: '#ffbf74', color: [1, 0.69, 0.45], power: 3.8 },
};
