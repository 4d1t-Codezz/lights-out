// What sets this circuit apart, on top of its line in places.js. Plain settings only.
// Colours and places are read off pictures from the cars (2021 to 2025). How far the painted run-off reaches is measured on the satellite picture.
const TEAL = '#12777d', WHITE = '#d9dcdc', RED = '#b3222e';
// Run-off with teal stripes along the track and bare asphalt between them: [from, to, side, metres it reaches from the white line].
const STRIPED = [[424, 452, -1, 30], [452, 480, -1, 20], [480, 540, -1, 16], [540, 592, -1, 12], [652, 676, -1, 14], [676, 694, -1, 26], [1078, 1112, 1, 24], [1112, 1152, 1, 26], [2652, 2676, -1, 16], [2676, 2696, -1, 24], [2696, 2752, -1, 33], [2752, 2776, -1, 24], [2776, 2794, -1, 16],
  [3676, 3692, -1, 30], [3692, 3736, -1, 40], [3736, 3772, -1, 27], [3772, 3830, -1, 21], [3830, 3872, -1, 28], [3872, 3906, -1, 21], [3906, 3946, -1, 16], [3946, 3988, -1, 13], [3988, 4024, -1, 8], [4250, 4300, 1, 36], [4300, 4352, 1, 31], [4352, 4376, 1, 27], [4376, 4470, 1, 18], [4470, 4502, 1, 14], [4886, 4900, 1, 12], [4900, 4922, 1, 24], [4922, 4940, 1, 34], [5104, 5128, 1, 16], [5128, 5172, 1, 15], [5172, 5196, 1, 9]];
const stripes = STRIPED.flatMap(([from, to, side, far]) => Array.from({ length: Math.floor((far - 2.4) / 4.3) + 1 }, (_, k) => [from, to, side, 2.4 + k * 4.3, Math.min(far, 5 + k * 4.3), TEAL]));

export default {
  own: 'yas-marina',
  trusses: true, // the light masts, rows of low lamps and roof lamps are the circuit's own (src/world/yas-marina.js); without this the shared masts would stand among them
  bluePaint: [0.15, 0.12, 0.06], crisp: true, // the satellite picture's old bright blue run-off: turned back into asphalt (two fifths of the blue shine through, which this colour makes up for), under the stripes as they are painted now
  paint: { kerb: [RED, WHITE], block: 1.3, strip: [[1.12, TEAL], [99, WHITE]] },
  fields: [...stripes, [1424, 1498, -1, 1.8, 24, TEAL], [1436, 1500, 1, 1.8, 9, TEAL], [1340, 1424, 1, 1.8, 11, TEAL], [1584, 1652, -1, 2.2, 6, TEAL], [2684, 2712, -1, 1.7, 4.4, '#c9541b']],
  rails: true, wall: '#d8cbb6', tyres: false, patched: 0,
  boards: [['#121319', '#e4e5e8', 'ETIHAD'], ['#e3bf14', '#b5141c', 'DHL'], ['#e3bf14', '#b5141c', 'PIRELLI'], ['#101b3a', '#dfe3ec', 'MSC CRUISES'], ['#0d0e13', '#a9c93a', 'LENOVO'], ['#dfe0dd', '#0a6b4a', 'ARAMCO']],
  boardShare: 0.35,
  walls: [[4960, 700, 0, 0], [1290, 1420, 0, 1], [1420, 1660, 0, 2], [2590, 2900, 0, 1], [3480, 3700, 0, 2], [3700, 3900, 0, 1], [3900, 4110, 0, 2], [4180, 4420, 0, 3], [4420, 4480, 0, 4], [4480, 4760, 0, 3]],
};
