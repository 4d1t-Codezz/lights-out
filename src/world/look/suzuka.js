// What sets this circuit apart, on top of its line in places.js. Read off pictures from the cars in 2024, 2025 and 2026, when the race was in late March or early April. Plain settings only.
// sky: on race day nearly white and flat, the sun a soft disc behind haze: shadows are there, but faint. road: new asphalt, darker than most and a touch violet; the line cars take can hardly be told from the rest.
// turf, straw, dry: the grass has just come through the winter, straw yellow to olive, with more red than green in many places. The red, white and green walls, the second row of the kerbs and the banks at Spoon are built in ../suzuka.js.
const [BLUE, GREEN, MSC, QATAR, PIRELLI, HEINEKEN, PARAMOUNT, LENOVO, GP, WHITE] = Array(10).keys();
/** Two boards in turns, one every 6 m: count of them from this place on. They only show whole words where the barrier's own panels begin, so the numbers below are read off its outline. */
const turns = (from, count, side) => Array.from({ length: count }, (_, k) => [from + 6 * k - 0.9, from + 6 * k + 4.9, side, k % 2 ? GREEN : BLUE]);
export default {
  own: 'suzuka', wild: true, forest: 'ardennes', ground: 'Building the big wheel, the grandstands and the crossover',
  sky: { as: 'white', day: { sun: 3.4, hemi: 0.7, env: 1.4 } },
  road: [0.84, 0.83, 0.91], rubber: 0.14, patched: 0.04,
  turf: '0.105, 0.112, 0.030', straw: '0.190, 0.150, 0.052', dry: 0.7, gravelTint: '0.86, 0.82, 0.76',
  woodTint: [1.4, 0.98, 1.25], bluePaint: [0.024, 0.26, 0.1],
  fence: '#3d4144', tyres: false, wall: '#d4d6d6', boardShare: 0,
  paint: { kerb: ['#cf2338', '#eceae6'], block: 0.3, strip: [[0.1, '#57554f'], [99, '#5f5b52']] },
  boards: [['#1a7fb8', '#ffffff', 'aramco'], ['#3fa63c', '#ffffff', 'aramco'], ['#151d3d', '#dfe2ea', 'MSC    MSC'], ['#571236', '#f0e9ec', 'QATAR AIRWAYS'], ['#edbd08', '#c4161f', 'PIRELLI'], ['#17713a', '#f4f4f0', 'Heineken'], ['#1c56b0', '#f4f6fa', 'Paramount+'], ['#c81e22', '#ffffff', 'Lenovo'], ['#17171a', '#e9e9e6', '#JapaneseGP'], ['#dedcd4', '#b4b3ac', '']],
  walls: [
    [-246, -89, 1, MSC], [-88.5, -85.5, 1, GREEN], ...turns(-84, 7, 1), [-42.5, -39.5, 1, GREEN], ...turns(-38, 55, 1), ...turns(294, 6, 1), [330.5, 640, 1, WHITE], // the start straight's left side; towards Turn 1 white blocks
    [-246, -114, -1, QATAR], ...turns(-112, 12, -1), ...turns(-38, 55, -1), // the pit wall
    [641, 800, 1, GP], [800, 905, 1, PIRELLI], [690, 870, -1, PIRELLI], [905, 1090, -1, LENOVO], [1290, 1440, -1, WHITE], [1480, 1650, 1, QATAR], [1650, 1740, 1, GP], [2230, 2440, 1, QATAR], [2490, 2690, 1, QATAR], [2620, 2790, -1, PARAMOUNT],
    [3010, 3190, 1, PARAMOUNT], [3010, 3240, -1, HEINEKEN], [3640, 3790, -1, HEINEKEN], [3860, 4215, -1, MSC], [4216, 4262, 1, MSC], [4480, 4700, 1, LENOVO], [5060, 5210, -1, LENOVO], [5250, 5330, 1, WHITE],
  ],
  pruned: [[860, 1180, -1, 0, 60, 1, 0], [5340, 5400, 1, 0, 25, 1, 0], [3000, 3320, 1, 0, 120, 0.36, 0.6, [7, 8, 5]], [0, 5900, 0, 0, 120, 0.57, 0.75, [7, 8, 5]], [0, 5900, 0, 120, 1500, 0.72, 1, [7, 8, 5, 6]]], // round crowns (5 to 8 in woods.js), a low and even dark band on every picture; nothing but fence right of the climb out of turn 2, and no tree beside the stand at the chicane
};
