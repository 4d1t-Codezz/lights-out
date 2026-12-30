// What sets this circuit apart, on top of its line in places.js. Plain settings only.
// turf and bluePaint: the hue measured on the satellite picture. trees 'oak': the date palms of the shared code don't grow here, sepang.js plants oil palms of its own.
// jungle: the trees of jungle.js instead of European ones; woodTint: how light they are; boards: every far tree turns its full width to the camera.
// sky, paint, fields, boards, tyres and gravelTint: read off pictures from the cars at the 2026 race weekend: pale haze without a clear cloud, turquoise and white kerbs, black new asphalt between the kerbs and nearly white gravel.
const TURQUOISE = '#58c4a4', WHITE = '#e2e2de', BLACK = '#3b3d3d', GREEN = '#2fae5e';
const LINE = [[0.12, WHITE], [99, '#5b5c55']]; // behind the white line where there is no kerb: thin old paint, then bare ground
export default {
  own: 'sepang', wild: true, jungle: true, forest: 'ardennes', trees: 'oak', rails: true, ground: 'Building the double grandstand and the palms',
  sky: { as: 'white', day: { sun: 5.4, color: 0xfff1de, hemi: 0.55, sky: 3.6, fog: 0xc6c9c8, fogD: 0.00045 } },
  gravelTint: '1.5, 1.48, 1.36', woodTint: [0.62, 0.62, 0.55], turf: '0.095, 0.098, 0.030', straw: '0.150, 0.118, 0.050', dry: 0.6, bluePaint: [0.03, 0.21, 0.17],
  paint: { kerb: [TURQUOISE, WHITE], block: 0.8, strip: LINE },
  // black new asphalt behind the kerbs at the exits, then the painted run-off outside Turn 14
  fields: [[1190, 1345, 1, 1.2, 3.6, BLACK], [2275, 2540, 1, 1.3, 5.4, BLACK], [2590, 2700, 1, 1, 4.6, BLACK], [2715, 2900, 1, 1.7, 4.8, BLACK], [3345, 3515, 1, 1.1, 4.5, BLACK], [3590, 3660, 1, 1.3, 4.2, BLACK], [4075, 4190, 1, 1.2, 1.9, BLACK], [4075, 4205, 1, 1.9, 24, GREEN]],
  boards: [['#17242a', '#e6e8e6', 'GULF AIR'], ['#1a2150', '#eef0f2', 'standard chartered'], ['#f2c21a', '#c4202a', 'DHL'], ['#b8222c', '#f2efe9', 'STING'], ['#1d7a3c', '#f2f2ee', 'Heineken'], ['#0c8a5c', '#eef4ee', 'aramco'], ['#2a62b4', '#eef4ee', 'aramco'], ['#f0c814', '#c01a22', 'PIRELLI'], ['#3aa58c', '#eeeeea', 'SEPANG'], ['#e4e4de', '#1a2c5c', 'FORMULA 1']],
  walls: [[5300, 520, 0, 0], [760, 1085, 0, 1], [1085, 1660, 0, 2], [2230, 2560, 1, 3], [3560, 3960, 0, 4], [4000, 4260, 0, 5]],
  tyres: ['#4cb89c', '#dededa'],
};
