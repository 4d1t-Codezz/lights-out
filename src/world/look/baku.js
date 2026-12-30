// What sets this circuit apart, on top of its line in places.js. Plain settings only, read off pictures from the cars (2021 to 2026) and beside the track.
const RED = '#b64731', WHITE = '#cfcec8', ROAD = '#575552', GUTTER = '#4a4742'; // between the white line and the wall lies the street's own asphalt, dirtier towards the wall
const blocks = { block: 2, strip: [[1.05, WHITE, RED], [99, GUTTER]] }, inside = (paint) => ({ block: 1.6, strip: [[0.5, WHITE, RED], [99, paint]] }), lines = { strip: [[0.3, RED], [0.55, WHITE], [0.85, RED], [99, WHITE]] }; // flat painted kerbs; a painted corner behind red and white teeth; long red and white lines
const QATAR = 0, ROLEX = 1, PIRELLI = 2, LENOVO = 3, MSC = 4, VUITTON = 5, LIQUI = 6, BLACK = 7, BARE = -1, L = 1, R = -1;
const along = (side, from, ...ends) => ends.map(([to, board], k) => [k ? ends[k - 1][0] : from, to, side, board]); // one side of the lap: where each stretch ends, and its board

export default { own: 'baku', noGravel: true, dry: 0.15,
  sky: { as: 'clear', day: { color: 0xffe9cb, fog: 0xcfd3d3, fogD: 0.00024, haze: 0.0005, bloom: 0.014, hemi: 1.0, hemiColor: 0xffecd4, env: 2.0 } },
  road: [0.95, 0.98, 0.955], patched: 0.22, rubber: 0.3, boardShare: 0, wall: '#fdf0d2', fence: '#b4b8b8', tyres: ['#8c9092', '#9e2f27'],
  boards: [['#5f1336', '#e9e1e4', 'QATAR AIRWAYS'], ['#0a4d39', '#d6bd6c', 'ROLEX'], ['#dcb928', '#b4351f', 'PIRELLI'], ['#b01820', '#efe6e4', 'Lenovo'], ['#161d45', '#e6e7ec', 'MSC CRUISES'], ['#211c56', '#e3d0a4', 'LOUIS VUITTON'], ['#d9d9d6', '#b0202a', 'LIQUI MOLY'], ['#151517', '#e9e9e5', '#AZERBAIJANGP']],
  // One sponsor holds a whole stretch of the lap; the long flat-out run and the insides of some corners are bare concrete. The ends lie between two boards, so none is cut.
  walls: [...along(L, 5641.8, [263, QATAR], [329, BLACK], [517, ROLEX], [637, BARE], [697, ROLEX], [1477.2, PIRELLI], [1639.2, BARE], [1729.2, VUITTON], [1849.3, ROLEX], [2181.3, LENOVO], [2463.4, BARE], [2529.4, LENOVO], [2703.4, MSC], [2881.4, BARE], [3331.5, PIRELLI], [3599.5, BARE], [3761.5, MSC], [3881.6, BARE], [4079.6, VUITTON], [4169.6, BARE], [4257.6, ROLEX], [5641.8, BARE]),
    ...along(R, 5639.8, [417.1, QATAR], [701.1, ROLEX], [1187.2, BARE], [1481.2, PIRELLI], [1607.2, LIQUI], [1727.2, VUITTON], [1791.3, BARE], [1851.3, VUITTON], [2231.3, LENOVO], [2399.3, BLACK], [2531.4, LENOVO], [2703.4, MSC], [3057.4, PIRELLI], [3329.5, BARE], [3477.5, ROLEX], [3697.5, BARE], [3879.6, ROLEX], [4071.6, BARE], [4237.6, QATAR], [5639.8, BARE])],
  fields: [[5980, 312, R, 1.5, 4.4, '#524f4b']], // the wall of the start straight stands back; the map has specks of grass in front of it, where the street really is asphalt
  paint: { vergeWidth: 1.75, strip: [[0.75, ROAD], [99, GUTTER]], sections: [
    [282, 322, L, blocks], [340, 425, R, blocks], [650, 684, L, blocks], [700, 752, R, blocks], [1512, 1552, L, blocks], [1566, 1628, R, blocks], [1650, 1722, R, lines], [1732, 1768, R, inside('#c9c9c4')], [1782, 1840, L, blocks],
    [2046, 2112, L, inside('#2f7a5c')], [2132, 2192, R, inside('#c9c9c4')], [2204, 2246, L, blocks], [2534, 2600, R, inside('#1b2350')], [2862, 2900, R, blocks], [2922, 2952, L, blocks], [3764, 3800, L, blocks], [3820, 3868, R, blocks], [4108, 4146, L, blocks], [4166, 4236, R, blocks]] },
  gantries: [['#0a4d39', '#d6bd6c', 'ROLEX']], // the signs over the road, in turns from the start line on
};
