// What sets this circuit apart, on top of its line in places.js. Plain settings only. The colours and places of paint, boards and lawn are read off pictures from the cars, 2019 to 2026.
const GREEN = '#3a7f4c', WHITE = '#f0f2f2', RED = '#c8372a', GREY = '#5f5d5a', BLUE = '#2a49b4', ORANGE = '#dd7a2e';
const [HEINEKEN, ZERO, PIRELLI, ALLWYN, ROLEX, DHL, CRYPTO, LENOVO, F1, CDMX] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]; // the boards below, by number
/** Two names in turns along a wall, as they are printed there: `long` metres of the first, `short` of the second. */
const turns = (from, to, side, a, b, long = 12, short = 6) => Array.from({ length: Math.ceil((to - from) / (long + short)) }, (_, k) => { const s = from + k * (long + short); return [[s, Math.min(to, s + long), side, a], [s + long, Math.min(to, s + long + short), side, b]]; }).flat().filter(([p, q]) => q > p);
/** Where a kerb has the green strip behind it, and how far out that reaches: [from, to, side, metres from the white line]. */
const BEHIND = [[1010, 1178, 1, 2.8], [1186, 1236, -1, 2.6], [1284, 1302, 1, 5.5], [1340, 1372, -1, 2.8], [1362, 1548, 1, 3.4], [2042, 2114, 1, 3], [2102, 2148, -1, 2.8], [2148, 2250, 1, 3.4], [2248, 2308, -1, 2.8], [2298, 2370, 1, 3.4], [2488, 2592, -1, 2.6], [2672, 2774, -1, 2.9], [2731, 2817, 1, 2.8], [2823, 2973, 1, 3], [2969, 3033, -1, 3], [3041, 3107, 1, 3], [3115, 3209, -1, 3.2], [3221, 3325, 1, 2.6], [3567, 3643, 1, 2.6], [3637, 3671, -1, 2.8], [3783, 3819, -1, 2.6], [3931, 3963, 1, 2.8], [4003, 4035, -1, 2.6], [4139, 4235, -1, 7]];
/** Kerbs that lie flat: they are on pictures from the cars, but neither on the satellite picture nor in the measured kerbs, so they are paint and the wheels do not feel them. */
const FLAT = [[2364, 2452, 1], [3806, 3872, 1], [3880, 3930, -1]];
export default {
  own: 'mexico', wild: true, forest: 'ardennes', // the broad crowns of the Ardennes sheet stand in for the ash, eucalyptus and jacaranda of the park
  sky: { as: 'clear' }, woodTint: [0.46, 0.42, 0.44],
  turf: '0.080, 0.142, 0.014', gravelTint: '0.26, 0.68, 0.12', dry: 0.15, straw: '0.120, 0.125, 0.034', // the satellite picture shows the dry season, with bare tan ground everywhere; in the race week all of it is bright mown lawn, and there is no gravel
  feels: { gravel: 'grass' }, // so that lawn is as slippery as it looks
  warmPaint: false, bluePaint: false,
  paint: { kerb: [RED, WHITE], block: 2.4, strip: [[0.1, WHITE], [99, GREY]], sections: BEHIND.map(([a, b, side]) => [a, b, side, { strip: [[99, GREEN]] }]) },
  fields: [
    ...BEHIND.map(([a, b, side, far]) => [a, b, side, 0.6, far, GREEN]),
    ...FLAT.flatMap(([a, b, side]) => [[a, b, side, 0.55, 1.6, RED, WHITE, 2], [a, b, side, 1.6, side > 0 && a > 3000 ? 6 : 3.4, GREEN]]),
    [1302, 1322, 1, 1.45, 4.6, '#a9aaa8'], [2118, 2130, -1, 1.5, 2.8, ORANGE], [2264, 2276, -1, 1.5, 2.8, ORANGE], // pale concrete inside turn 2; the raised orange blocks inside turns 5 and 6
    [1178, 1284, 1, 0.55, 1.3, GREEN], [2250, 2298, 1, 0.55, 1.3, GREEN], // a narrow line outside the first corner and the hairpin
    // the stadium: blue all round the outside of its two hairpins, with a green line at the road and the white of big letters in it
    [3764, 3868, -1, 1.6, 60, GREY], // the run-off is asphalt from before the blue begins, not the lawn of the infield
    [3776, 3868, -1, 0.55, 1.5, GREEN], [3796, 3852, -1, 1.5, 2.7, RED], [3776, 3868, -1, 2.7, 60, BLUE], [3882, 3934, 1, 0.55, 60, BLUE], [3930, 3936, -1, 1.6, 14, GREEN], [3880, 3930, -1, 3.4, 14, GREEN],
    ...[[3786, 2, 4, 9], [3792, 4, 5, 6.4], [3800, 2, 4, 10], [3808, 6, 7.5, 9], [3820, 2, 4.5, 11], [3826, 4, 8, 9.6], [3838, 2, 4, 10], [3846, 6, 5, 6.6]].map(([s, l, near, far]) => [s, s + l, -1, near, far, WHITE]),
    [2664, 2670, -1, 9, 60, WHITE], [2670, 2676, -1, 6, 60, WHITE], [2676, 2790, -1, 2.9, 60, WHITE],
  ],
  boards: [['#0c7a3e', '#f4f4f0', 'Heineken'], ['#1c4fa8', '#f4f4f0', '0.0'], ['#f2cc0c', '#d0201c', 'PIRELLI'], ['#1a6f9c', '#f4f4f0', 'allwyn'], ['#0a6a42', '#e3c25c', 'ROLEX'], ['#f5c800', '#d02018', 'DHL'], ['#14203c', '#e8ecf4', 'crypto.com'], ['#cf2430', '#f6f4f2', 'Lenovo'], ['#141518', '#f2f2f0', 'FORMULA 1'], ['#e9e7e2', '#c2185b', 'MÉXICO']],
  walls: [...turns(0, 960, 0, HEINEKEN, ZERO), [960, 1180, 0, PIRELLI], [1180, 1450, 0, ALLWYN], [1450, 1990, 0, ROLEX], [1990, 2076, 0, DHL], [2076, 2170, 0, ROLEX], [2170, 2310, 0, CRYPTO], [2310, 2500, 0, LENOVO], [2500, 2640, 0, F1], [2640, 2830, 0, LENOVO], [2830, 3000, 0, -1], [3000, 3180, 0, F1], [3180, 3600, 0, PIRELLI], [3600, 3760, 0, F1], ...turns(3760, 3990, 0, F1, CDMX), [3990, 4130, 0, F1], [4130, 4230, 1, CDMX], [4130, 4230, -1, F1], ...turns(4230, 4297, 0, HEINEKEN, ZERO)],
  tyres: false, fence: '#777c7e',
  town: { glass: 60, balconies: 3, walls: ['#e9e2d2', '#d8c7a6', '#cfcbc2', '#c98f6e', '#e3c98f', '#b9b6ae', '#efece4', '#b86a52', '#a9bcc0', '#d9a98a'] },
};
