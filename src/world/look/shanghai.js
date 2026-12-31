// What sets this circuit apart, on top of its line in places.js. Plain settings only, read off onboard pictures of the races and qualifying sessions of 2024 to 2026 and, for where the paint and the kerbs lie, off the satellite picture.
// sky: all three races ran under one even white-grey sheet of cloud, in air so hazy that trees 300 m away are half washed out. road: the asphalt laid in 2024 is dark and a little cool.
// turf: the dry, sandy grass of the banks as the satellite picture has it, as linear red, green, blue. In March it is straw all over, lighter than the road.
// ownGrass: green infield, straw banks and pale paving lie side by side here, so the ground keeps the picture's own colours instead of one turf.
const GREEN = '#48a166', NAVY = '#232a4e', RED = '#bf2a35', WHITE = '#dcdcd6', STRAW = '#8a7d66', TAR = '#4b4b4c', LAWN = '#4c5936';
export default {
  own: 'shanghai', wild: true, ownGrass: true, warmPaint: 'red', turf: '0.146, 0.122, 0.070', forest: 'ardennes', ground: 'Building the wings, the water lilies and the paddock lake',
  sky: { as: 'white', day: { sky: 3.6, fog: 0xc0c8c2, fogD: 0.0005, haze: 0.0005 } }, woodTint: [0.72, 0.68, 0.8], road: [0.96, 0.985, 0.99], rubber: 0.25, patched: 0.03, runoff: [0.8, 0.83, 0.86], bluePaint: [0.062, 0.335, 0.13], dry: 0.6,
  wall: '#5f9684', tyres: false,
  boards: [['#12733c', '#ffffff', 'Heineken 0.0'], ['#c9202c', '#ffffff', 'Lenovo'], ['#20243c', '#c9a878', 'LOUIS VUITTON'], ['#17181b', '#f2f2f0', 'TAG Heuer'], ['#2450a4', '#f4f6fa', 'standard chartered'], ['#f0d91c', '#c8202c', 'PIRELLI'], ['#f2b600', '#c8102e', 'DHL'], ['#5a0f34', '#f4eef0', 'QATAR AIRWAYS'], ['#1a6fc4', '#ffffff', 'aramco'], ['#1b1c20', '#e8e8e6', 'FORMULA 1']],
  walls: [
    [5110, 440, 0, 0], [440, 860, 1, 1], [440, 700, -1, 9], [700, 912, -1, 1], [860, 1010, 1, 9], [912, 1010, -1, 9], [1010, 1370, 1, 2], [1010, 1440, -1, -1], [1370, 1640, 1, 3], [1640, 1760, 1, 7], [1440, 1900, -1, -1], [1760, 2270, 1, -1], [1900, 2100, -1, 9],
    [2270, 2620, 1, 4], [2380, 2570, -1, 4], [2620, 2730, 1, 1], [2570, 2870, -1, 8], [2730, 3010, 1, -1], [3010, 3330, 1, 5], [2990, 3130, -1, 5], [3130, 3330, -1, 9], [3330, 3830, 0, -1], [3830, 4180, 1, 2], [3830, 4180, -1, -1], [4180, 4795, 0, 6], [4795, 5110, 1, 0], [4795, 5000, -1, 8], [5000, 5110, -1, -1]],
  paint: { kerb: [RED, WHITE], block: 2.5, strip: [[99, STRAW]], sections: [
    [5320, 350, 1, { strip: [[99, LAWN]] }], [5400, 350, -1, { strip: [[99, '#8d867c']] }], [520, 650, 1, { strip: [[99, GREEN]] }], [650, 862, 1, { strip: [[99, TAR]] }],
    [862, 940, 1, { strip: [[99, RED]] }], [2300, 2520, 1, { strip: [[99, TAR]] }], [2580, 2848, -1, { strip: [[99, GREEN]] }], [3330, 3413, -1, { strip: [[99, GREEN]] }], [3400, 3815, 1, { strip: [[99, GREEN]] }], [4795, 4895, 1, { strip: [[99, GREEN]] }]] },
  fields: [
    // the mown strip between the start straight and the wall; narrow next to the wall, because a piece that reaches behind it is left out whole
    [5320, 5446, 1, 0.3, 5.5, LAWN], [5446, 370, 1, 0.3, 2.2, LAWN], [5446, 370, 1, 2.2, 2.6, LAWN], [5446, 370, 1, 2.6, 2.85, LAWN], [5446, 370, 1, 2.85, 3.05, LAWN],
    // Turns 1 to 3: green outside at the way in, a green edge inside, dark blue on the asphalt before Turn 3, and its kerb with a broad red band and green behind
    [527, 646, 1, 0.4, 6, GREEN], [786, 861, 1, 0.5, 11, NAVY], [862, 934, 1, 1.2, 2.9, RED], [860, 940, 1, 2.9, 6.8, GREEN],
    // Turn 6
    [1574, 1628, -1, 1.2, 3.1, RED], [1580, 1640, -1, 3.1, 6.4, GREEN], [1588, 1660, 1, 1.4, 9, NAVY], [1592, 1655, 1, 9, 9.7, WHITE], [1660, 1757, 1, 1.2, 4.2, GREEN],
    // Turns 8 to 10
    [2330, 2452, 1, 4.4, 8.2, GREEN], [2455, 2530, 1, 5, 7.4, '#4d5fa8', '#cfd2de', 4], [2580, 2665, -1, 1, 6.8, GREEN], [2683, 2790, -1, 0.5, 6.6, GREEN], [2790, 2848, -1, 0.5, 6.6, '#2f7d4c'],
    // the infield of Turn 12, and the way out onto the long straight, with a sponsor's field behind the green
    [3335, 3412, -1, 1.2, 10.8, GREEN], [3400, 3598, 1, 1.2, 3.2, GREEN], [3598, 3813, 1, 1.2, 6, GREEN], [3600, 3735, 1, 6, 6.35, '#c4552f'], [3600, 3735, 1, 6.35, 8.6, '#d9cfc7', '#c4604a', 3.1], [3600, 3735, 1, 8.6, 11.2, '#cf7c62', '#d9cfc7', 4.3],
    // the hairpin
    [4792, 4895, 1, 1, 8, GREEN], [4806, 4842, 1, 8, 12, '#3f78c0', '#d6dade', 3], [5196, 5306, -1, 1.1, 2.5, GREEN]],
  gantries: [['#0b5a2c', '#f2f0ea', 'Heineken'], ['#14203f', '#e8e2d2', 'LOUIS VUITTON']], // the signs over the road, in turns from the start line on
  pruned: [[0, 5500, 0, 0, 120, 0.5, 0.5], [0, 5500, 0, 120, 1500, 0.6, 0.85]], // young planted trees on a flat plain: from the cars they are a low line at the horizon, and hardly one stands above a fence
};
