// What sets this circuit apart, on top of its line in places.js. Plain settings only.
// turf: the hue measured on the satellite picture. trees 'oak': the date palms of the shared code don't grow here, sepang.js plants oil palms of its own.
// jungle: the trees of jungle.js instead of European ones; woodTint: how light they are.
// Everything else is read off pictures from the cars at the 2026 race weekend: pale haze without one clear cloud, turquoise and white kerbs, black new asphalt between the kerbs and nearly white gravel, green paint outside Turn 14.
// walls: sepang.js hangs printed cloth over these stretches, tyres and all. The blue at Turn 1 is from the satellite picture; no picture from 2026 shows it.
const TURQUOISE = '#4fd0a8', WHITE = '#e2e2de', BLACK = '#3a3b3c', TAR = '#4b4c4b', GREEN = '#2fc763', BLUE = '#2b7fae', DRAIN = '#b4b1a2', RIBS = ['#7d6851', '#928672'];
const inside = { block: 0.2 }; // on the inside of the corners the kerb has narrow stripes
export default {
  own: 'sepang', wild: true, jungle: true, forest: 'ardennes', trees: 'oak', rails: true, ground: 'Building the double grandstand and the palms',
  sky: { as: 'white', day: { sun: 6.8, color: 0xfff1de, hemi: 0.36, env: 1.15, sky: 2.7, fog: 0xb9bebd, fogD: 0.00048, veil: [[0.42, 0.435, 0.428], 0.78] } },
  road: [1.14, 1.17, 1.2], gravelTint: '1.22, 1.24, 1.2', woodTint: [0.62, 0.62, 0.55], turf: '0.078, 0.094, 0.024', straw: '0.140, 0.112, 0.046', dry: 0.55, bluePaint: [0.028, 0.45, 0.12],
  paint: { kerb: [TURQUOISE, WHITE], block: 1, strip: [[0.12, WHITE], [99, '#5b5c55']], sections: [[610, 750, -1, inside], [780, 835, 1, inside], [836, 1010, -1, inside], [1575, 1625, -1, inside], [1910, 2075, 1, inside], [2145, 2275, -1, inside], [2535, 2590, -1, inside], [2665, 2705, -1, inside], [3130, 3190, 1, inside], [3240, 3345, -1, inside], [3510, 3590, -1, inside], [3835, 3895, 1, inside], [4190, 4275, -1, inside], [5100, 5230, 1, inside]] },
  fields: [[1190, 1345, 1, 1.2, 3.6, BLACK], [1572, 1598, 1, 0.2, 4.5, BLACK], [1598, 1628, 1, 0.2, 9, BLACK], [1628, 1692, 1, 0.2, 13, BLACK], [2275, 2392, 1, 1.3, 5.6, BLACK], [2392, 2540, 1, 1.3, 2.6, BLACK], [2565, 2605, 1, 0.3, 9, TAR], [2605, 2710, 1, 0.3, 12, TAR], [2710, 2800, 1, 1.7, 8.5, TAR], [2800, 2905, 1, 1.2, 5, TAR], [3345, 3515, 1, 1.1, 4.2, BLACK], [3590, 3660, 1, 1.3, 4, BLACK],
    { p: [-487, -233, -494, -246, -494, -271, -483, -297, -463, -323, -434, -340, -400, -350, -360, -354, -331, -350, -331, -344, -360, -344, -386, -340, -411, -329, -437, -311, -457, -291, -471, -273, -477, -260, -477, -243], c: GREEN }, { p: [-535, 22, -563, 22, -582, 13, -598, -4, -605, -23, -602, -42, -591, -61, -566, -73, -557, -75, -576, -64, -586, -48, -590, -29, -587, -11, -576, 5, -560, 16, -535, 19], c: BLUE },
    [640, 745, -1, 4.3, 4.9, DRAIN], [845, 1140, -1, 3.2, 3.8, DRAIN], [2262, 2335, -1, 4, 4.6, DRAIN], [3225, 3290, -1, 3.4, 4, DRAIN], [800, 826, 1, 1.2, 2.9, ...RIBS, 0.4], [3140, 3186, 1, 1.2, 3.2, ...RIBS, 0.4], [5128, 5190, 1, 1.2, 2.8, ...RIBS, 0.4]],
  boards: [['#17242a', '#e6e8e6', 'GULF AIR'], ['#1a2150', '#eef0f2', 'standard chartered'], ['#f2c21a', '#c4202a', 'DHL'], ['#b8222c', '#f2efe9', 'STING'], ['#1d7a3c', '#f2f2ee', 'Heineken'], ['#1f4fa8', '#f2f2ee', '0.0'], ['#0c8a5c', '#eef4ee', 'aramco'], ['#2a62b4', '#eef4ee', 'aramco'], ['#f0c814', '#c01a22', 'PIRELLI'], ['#3aa58c', '#eeeeea', 'SEPANG']],
  walls: [[5300, 520, 0, 0], [850, 1090, 1, 1], [760, 1010, -1, 1], [1100, 1650, 0, 2], [2400, 2575, 1, 3], [3500, 3960, 0, 4], [4000, 4262, 1, 6]],
  tyres: ['#3da78e', '#d8d8d3'],
  pruned: [[780, 1810, 0, 0, 60, 1, 0], [780, 1810, 0, 60, 120, 0.6, 0.7, [5, 6]], [780, 1810, 1, 120, 400, 0.6, 1]], // Turns 3 and 4: grassy crests with palms in single file and low wooded hills behind. 5 and 6 are the palms among the pictures of jungle.js; close to the road sepang.js has better ones
};
