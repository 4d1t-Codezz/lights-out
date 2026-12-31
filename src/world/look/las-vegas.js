// What sets this circuit apart, on top of its line in places.js. Plain settings only, read off pictures from the cars at night (2023 to 2026).
const GREEN = 0, BLUE = 1, MAROON = 2, PINK = 3, RED = 4, BLACK = 5, YELLOW = 6, SKYBLUE = 7, NAVY = 8, WHITE = 9; // numbers in `boards`
export default {
  uplit: false, // no glow on the horizon and no lamps under the palms: pictures from the cars show a black sky and dark trees
  sky: { night: { sky: 0.4, exposure: 1.1, fog: 0x08080a, fogD: 0.00012, bloom: 0.04 } },
  road: [0.60, 0.62, 0.59], runoff: [0.5, 0.52, 0.5], rubber: 0.22, patched: 0.05, // new, dark, smooth asphalt with hardly a joint
  boards: [['#0e6b33', '#e9f3ea', 'HEINEKEN'], ['#1246a8', '#ffffff', 'ARAMCO'], ['#4d1320', '#b98f96', 'LAS VEGAS GP'], ['#c21a5b', '#ffffff', 'T-MOBILE'], ['#b3121a', '#ffffff', 'F1 LAS VEGAS'], ['#0d0e12', '#e6e6e2', 'GLOBANT'], ['#e2b400', '#b3121a', 'PIRELLI'], ['#1a5fd0', '#ffffff', 'PARAMOUNT'], ['#14182c', '#cfd6e6', 'LANDMAN'], ['#b9aeb0', '#4a2230', 'STRIP CIRCUIT']],
  walls: [[190, 300, -1, GREEN], [300, 350, -1, BLUE], [350, 470, -1, GREEN], [200, 420, 1, BLUE], [470, 600, -1, RED], [600, 740, -1, BLACK], [480, 700, 1, MAROON], [760, 980, 1, BLUE], [980, 1200, 1, NAVY], [1200, 1440, 1, WHITE], [760, 1100, -1, MAROON], [1100, 1440, -1, BLACK], [1440, 1690, 1, NAVY], [1690, 1890, 1, PINK], [1690, 1880, -1, MAROON],
    [1880, 1960, -1, SKYBLUE], [1960, 2030, -1, NAVY], [1890, 2060, 1, SKYBLUE], [2060, 2170, 1, BLUE], [2170, 2240, 1, GREEN], [2240, 2320, 1, BLUE], [2030, 2330, -1, NAVY], [2320, 3130, 1, MAROON], [2330, 3060, -1, BLACK], [3130, 3330, 1, NAVY], [3060, 3330, -1, BLUE],
    [3330, 3640, -1, MAROON], [3640, 3900, -1, BLACK], [3900, 4330, -1, MAROON], [4330, 4600, -1, WHITE], [4600, 5000, -1, MAROON], [3330, 3600, 1, WHITE], [3600, 3860, 1, BLUE], [3860, 4180, 1, RED], [4180, 4420, 1, GREEN], [4420, 4570, 1, NAVY], [4570, 4900, 1, BLACK], [4900, 5110, 1, MAROON], [5000, 5180, -1, NAVY], [5190, 5330, 1, YELLOW]],
  paint: { block: 2.6, strip: [[99, '#4c4d4a']] }, turf: '0.045, 0.045, 0.042', dry: 0, // asphalt from wall to wall, no grass
  boardShare: 1.3, wall: '#8f8a88', fence: '#74797c',
  fields: [[2052, 2152, -1, 0.9, 16, '#1d2f86'], [1985, 2050, 1, 0.9, 13, '#1d2f86']], // blue in 2025, green the year before
};
