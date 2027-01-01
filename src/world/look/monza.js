// What sets this circuit apart, on top of its line in places.js. Plain settings only, read off pictures from the cars in 2024, 2025 and 2026 (new asphalt, flat kerbs in the order of the flag) and off the satellite picture.
const GREEN = '#27834f', GREEN2 = '#2e8f5a', RED = '#a8262a', WHITE = '#c9c9c4', NAVY = '#141a33', LAP = 5789;
const GRASS = ['#4d602a', '#50632b', '#53652d', '#4e622c'], EARTH = ['#6b6544', '#5a5f33', '#66633f', '#525a2e'], ASPHALT = '#57585b';

// The grass grows right up to the white line, where the older map has a strip of bare concrete. It comes in pieces of uneven length, width and colour, so that its edge looks grown and not drawn.
const some = (k, n) => { const q = Math.sin(k * 12.9898 + n * 78.233) * 43758.5453; return q - Math.floor(q); };
const verge = (from, to, side, far, colours = GRASS, near = 0.55) => { const out = [], len = (to - from + LAP) % LAP; for (let a = 0, k = from + side; a < len; k++) { const b = Math.min(len, a + 4 + 8 * some(k, 1)); out.push([(from + a) % LAP, (from + b) % LAP, side, near, far * (0.78 + 0.44 * some(k, 2)), colours[Math.floor(some(k, 3) * colours.length)]]); a = b; } return out; };
const grass = [
  [5700, 890, 1, 2.3], [560, 900, -1, 2.2], [1125, 1322, 1, 2.6], [1125, 1318, -1, 2.1], [1322, 1950, 1, 1.3], [1335, 1545, -1, 3.1], [1545, 2136, -1, 2.0], [1950, 2106, 1, 2.2], [2292, 2470, 1, 2.2], [2300, 2482, -1, 2.2], [2470, 2612, 1, 1.2], [2482, 2600, -1, 2.8],
  [2600, 2860, -1, 2.0], [2740, 2842, 1, 2.3], [2860, 3010, -1, 2.4], [3850, 3962, -1, 2.2], [3992, 4110, 1, 1.9], [4186, 4460, 1, 2.2], [4300, 5104, -1, 2.2], [4460, 4930, 1, 2.2], [5104, 5600, -1, 2.4],
].flatMap((q) => verge(...q));
const dust = [[3010, 3900, -1], [3020, 3896, 1]].flatMap(([a, b, side]) => [...verge(a, b, side, 2.5), ...verge(a, b, side, 1.3, EARTH)]); // between the woods the road's edge is dust, bare earth and thin grass
const bars = [0, 1, 2, 3].map((k) => [2150 + 5.2 * k, 2151.3 + 5.2 * k, -1, 3.4, 15.5 - 1.7 * k, WHITE]); // white bars across the asphalt where a car goes straight on at the Roggia

export default {
  sky: { as: 'clear' },
  road: [0.82, 0.9, 1.0], runoff: [0.86, 0.93, 1.0], rubber: 0.16, patched: 0, // relaid all round in 2024: dark, smooth and even, with a faint blue cast
  turf: '0.078, 0.120, 0.024', dry: 0.1, bluePaint: [0.028, 0.27, 0.105], woodTint: [1.08, 0.82, 1.4], gravelTint: '1.1, 1.04, 0.92',
  tyres: false, fence: '#6b7073', boardShare: 0.35, // the tyre walls stand behind printed belts, which look like boards from the car
  boards: [['#f2c80a', '#c0141f', 'PIRELLI'], ['#0d0e10', '#dededa', 'TAG Heuer'], ['#1d4a94', '#cfdcee', 'AMEX'], ['#f0bd0a', '#c50d14', 'DHL'], ['#1c6e9c', '#d6ebe4', 'aramco'], ['#35152f', '#c9c0c6', 'QATAR AIRWAYS'], ['#141b3a', '#dededa', 'MSC'], ['#12245a', '#e6e6e4', 'crypto.com'], ['#1f2c78', '#e9e2dc', 'Barilla'], ['#5a2a94', '#e8e2ee', 'LAS VEGAS']],
  walls: [[5570, 892, 1, 0], [5590, 892, -1, 0], [950, 1125, -1, 9], [1125, 1315, 0, -1], [1315, 1960, 1, 4], [1318, 1560, -1, 5], [2080, 2475, 1, 1], [2090, 2300, -1, 1], [2300, 2475, -1, 2], [2475, 2640, 1, 2], [2475, 2640, -1, -1], [2640, 3020, 1, 3], [3020, 3850, 0, -1], [3850, 3985, 1, 6], [3985, 4090, 1, 7], [4180, 4470, 0, 8], [4470, 5110, 0, -1]],
  paint: {
    strip: [[99, GRASS[0], GRASS[2]]],
    sections: [
      [5600, 540, -1, { strip: [[99, ASPHALT, '#5e5f61']] }], [3010, 3900, 0, { strip: [[99, EARTH[0], EARTH[1]]] }], [1322, 1950, 1, { strip: [[99, GRASS[1], EARTH[2]]] }],
      [900, 996, 1, { strip: [[99, GREEN, GREEN2]] }], [918, 952, -1, { strip: [[99, GREEN, GREEN2]] }], [2112, 2174, 1, { strip: [[99, GREEN, GREEN2]] }], [2136, 2292, -1, { strip: [[99, GREEN, GREEN2]] }], [3896, 3992, 1, { strip: [[99, NAVY]] }], [4930, 5480, 1, { strip: [[99, GREEN, GREEN2]] }],
    ],
  },
  fields: [
    ...grass, ...dust,
    [903, 930, 1, 0.55, 3.2, GREEN], [930, 958, 1, 0.55, 5.6, GREEN, GREEN2, 9], [958, 996, 1, 0.55, 6.4, GREEN2, GREEN, 12], [922, 936, -1, 0.55, 2.6, GREEN], [936, 950, -1, 0.55, 4.4, GREEN2], // Rettifilo
    [2106, 2118, 1, 0.55, 1.7, GREEN], [2118, 2132, 1, 0.55, 3.4, GREEN], [2132, 2160, 1, 0.55, 5.4, GREEN, GREEN2, 11], [2160, 2174, 1, 0.55, 3.2, GREEN2], [2136, 2150, -1, 0.55, 3.8, GREEN], [2150, 2262, -1, 0.55, 2.5, GREEN, GREEN2, 27], [2262, 2292, -1, 0.55, 1.6, GREEN2], ...bars, // Roggia
    [3896, 3906, 1, 0.55, 4, NAVY], [3906, 3922, 1, 0.55, 7.5, NAVY], [3922, 3978, 1, 0.55, 10.5, NAVY], [3978, 3992, 1, 0.55, 6, NAVY], // Ascari: a sponsor's navy carpet inside the first left
    [4930, 5108, 1, 0.55, 1.35, GREEN, GREEN2, 31], [5230, 5480, 1, 0.55, 1.4, GREEN2, GREEN, 37], // the green edge of the Parabolica
    { p: [-257, -802, -254.4, -803.4, -250.6, -811.7, -301, -881, -323.3, -881, -300, -871, -281, -853, -266, -831], c: GREEN }, { p: [-250.2, -811, -250.6, -826, -276.5, -877.3, -301, -881], c: WHITE }, { p: [-250.6, -826, -252.4, -838, -255.6, -874.4, -276.5, -877.3], c: RED },
  ],
  pruned: [
    [900, 1290, 0, 0, 60, 0.6, 0.22], [900, 1290, 0, 60, 300, 0.55, 0.6], // out of the first chicane: open sky
    [1290, 1760, 1, 0, 45, 0.7, 0.15], [1290, 1760, 1, 45, 300, 0.6, 0.6], [1290, 1760, -1, 0, 60, 0.85, 0.5], // Curva Grande
    [2100, 2440, -1, 0, 60, 0.45, 0.1], [2100, 2440, -1, 60, 300, 0.42, 0.4], [2100, 2440, 1, 0, 60, 0.6, 0.26], [2100, 2440, 1, 60, 300, 0.6, 0.6], // Roggia and on to Lesmo
    [2440, 2620, 1, 0, 60, 1, 0.35], [2440, 2620, 1, 60, 300, 0.65, 0.5], [2440, 2640, -1, 0, 60, 0.75, 0.3], [2440, 2640, -1, 60, 300, 0.5, 0.4], // Lesmo 1: tall trees in groups, sky between them
    [3850, 4110, 0, 0, 60, 0.7, 0.4], [3850, 4110, 0, 60, 300, 0.75, 1], // Ascari
    [4110, 4700, 0, 0, 60, 0.55, 0.3], [4110, 4700, 0, 60, 300, 0.6, 0.8], // out of Ascari: low and sparse
  ], // the tunnel of trees at Serraglio, Lesmo 2 and the last corner are as on the pictures
};
