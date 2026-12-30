// What sets this circuit apart, on top of its line in places.js. Plain settings only, read off pictures from the cars (2021 to 2026) and beside the track.
const RED = '#b23a2a', WHITE = '#cfcec8', ROAD = '#575552', GUTTER = '#4a4742'; // between the white line and the wall lies the street's own asphalt, dirtier towards the wall
const blocks = { block: 2, strip: [[1.05, WHITE, RED], [99, GUTTER]] }, inside = (paint) => ({ block: 1.6, strip: [[0.5, WHITE, RED], [99, paint]] }), lines = { strip: [[0.3, RED], [0.55, WHITE], [0.85, RED], [99, WHITE]] }; // flat painted kerbs; a painted corner behind red and white teeth; long red and white lines
const QATAR = 0, ROLEX = 1, PIRELLI = 2, LENOVO = 3, MSC = 4, VUITTON = 5, LIQUI = 6, BLACK = 7, BARE = -1, L = 1, R = -1, BOTH = 0;

export default { own: 'baku', noGravel: true, dry: 0.15,
  sky: { as: 'clear', day: { color: 0xffe9cb, fog: 0xcfd3d3, fogD: 0.00022, haze: 0.0003, bloom: 0.008 } },
  road: [0.97, 0.965, 0.9], patched: 0.22, rubber: 0.3, boardShare: 0, wall: '#f4e9cf', fence: '#b4b8b8',
  boards: [['#5f1336', '#e9e1e4', 'QATAR AIRWAYS'], ['#0a4d39', '#d6bd6c', 'ROLEX'], ['#e0b51c', '#b4301c', 'PIRELLI'], ['#b01820', '#efe6e4', 'Lenovo'], ['#161d45', '#e6e7ec', 'MSC CRUISES'], ['#211c56', '#e3d0a4', 'LOUIS VUITTON'], ['#d9d9d6', '#b0202a', 'LIQUI MOLY'], ['#151517', '#e9e9e5', '#AZERBAIJANGP']],
  // One sponsor holds a whole stretch of the lap; the long flat-out run and the insides of some corners are bare concrete.
  walls: [[5640, 262, BOTH, QATAR], [262, 330, L, BLACK], [262, 420, R, QATAR], [420, 700, R, ROLEX], [330, 520, L, ROLEX], [520, 640, L, BARE], [640, 700, L, ROLEX],
    [700, 1480, L, PIRELLI], [700, 1190, R, BARE], [1190, 1480, R, PIRELLI], [1480, 1640, L, BARE], [1480, 1610, R, LIQUI], [1610, 1730, BOTH, VUITTON], [1730, 1850, L, ROLEX], [1730, 1790, R, BARE], [1790, 1850, R, VUITTON],
    [1850, 2235, BOTH, LENOVO], [2235, 2400, R, BLACK], [2235, 2400, L, BARE], [2400, 2530, BOTH, LENOVO], [2530, 2705, BOTH, MSC],
    [2705, 3060, R, PIRELLI], [2705, 2880, L, BARE], [2880, 3330, L, PIRELLI], [3060, 3330, R, BARE], [3330, 3600, L, BARE], [3330, 3480, R, ROLEX], [3480, 3700, R, BARE], [3600, 3760, L, MSC],
    [3700, 3880, R, ROLEX], [3880, 4080, L, VUITTON], [3960, 4070, R, BARE], [4070, 4240, R, QATAR], [4170, 4260, L, ROLEX], [4260, 5640, BOTH, BARE]],
  paint: { vergeWidth: 1.4, strip: [[0.75, ROAD], [99, GUTTER]], sections: [
    [282, 322, L, blocks], [340, 425, R, blocks], [650, 684, L, blocks], [700, 752, R, blocks], [1512, 1552, L, blocks], [1566, 1628, R, blocks], [1650, 1722, R, lines], [1732, 1768, R, inside('#c9c9c4')], [1782, 1840, L, blocks],
    [2046, 2112, L, inside('#2f7a5c')], [2132, 2192, R, inside('#c9c9c4')], [2204, 2246, L, blocks], [2534, 2600, R, inside('#1b2350')], [2862, 2900, R, blocks], [2922, 2952, L, blocks], [3764, 3800, L, blocks], [3820, 3868, R, blocks], [4108, 4146, L, blocks], [4166, 4236, R, blocks]] } };
