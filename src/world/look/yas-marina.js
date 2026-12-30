// What sets this circuit apart, on top of its line in places.js. Plain settings only.
// Colours and places are read off pictures from the cars (2021 to 2025). How far the painted run-off reaches is measured on the satellite picture.
const TEAL = '#0d6269', WHITE = '#d9dcdc', RED = '#b3222e';
// Run-off with teal stripes along the track and bare asphalt between them: [from, to, side, metres it reaches from the white line, where it begins if not right behind the kerb].
const STRIPED = [[424, 452, -1, 30], [452, 480, -1, 20], [480, 540, -1, 16], [540, 592, -1, 12], [652, 676, -1, 14], [676, 694, -1, 26], [1078, 1112, 1, 24], [1112, 1152, 1, 26], [2652, 2676, -1, 16], [2676, 2714, -1, 24, 6.6], [2714, 2752, -1, 33], [2752, 2776, -1, 24], [2776, 2794, -1, 16],
  [3676, 3692, -1, 30], [3692, 3736, -1, 40], [3736, 3772, -1, 27], [3772, 3830, -1, 21], [3830, 3872, -1, 28], [3872, 3906, -1, 21], [3906, 3946, -1, 16], [3946, 3988, -1, 13], [3988, 4024, -1, 8], [4250, 4300, 1, 36], [4300, 4352, 1, 31], [4352, 4376, 1, 27], [4376, 4470, 1, 18], [4470, 4502, 1, 14], [4886, 4900, 1, 12], [4900, 4922, 1, 24], [4922, 4940, 1, 34], [5104, 5128, 1, 16], [5128, 5172, 1, 15], [5172, 5196, 1, 9]];
const stripes = STRIPED.flatMap(([from, to, side, far, near = 2.4]) => Array.from({ length: Math.max(1, Math.ceil((far - near - 0.8) / 5)) }, (_, k) => [from, to, side, near + k * 5, Math.min(far, near + 2.6 + k * 5), TEAL]));

export default {
  own: 'yas-marina',
  road: [0.86, 0.86, 0.87], runoff: [0.86, 0.86, 0.87],
  sky: { as: 'clear', // the race starts as the sun goes down in a haze of dust, peach low down and pale above it, and ends under a dark blue sky with no star to be seen
    sunset: { sun: 6.5, env: 0.95, hemi: 0.55, hemiColor: 0xf0dfd0, exposure: 1.2, haze: 0.0003, veil: [[1.5, 1.08, 0.72], 0.8, [0.62, 0.62, 0.68]], fog: 0xd9bfa6, grade: { low: [1.01, 1, 1], high: [1.01, 1, 0.97], curve: 0.22, edge: 1.2 } },
    twilight: { sky: 0.3, lamps: 3.9, veil: [[1.7, 1.1, 0.9], 0.62, [0.34, 0.42, 0.66]], fog: 0x4a4350, exposure: 1.05 },
    night: { lamps: 3.8, sky: 1.7, fog: 0x1b1a2b },
  },
  trusses: true, // the light masts, rows of low lamps and roof lamps are the circuit's own (src/world/yas-marina.js); without this the shared masts would stand among them
  bluePaint: [0.12, 0.105, 0.07], crisp: true, // the satellite picture's old bright blue run-off: turned back into asphalt (two fifths of the blue shine through, which this colour makes up for), under the stripes as they are painted now
  paint: { kerb: [RED, WHITE], block: 1.3, strip: [[1.12, TEAL], [99, WHITE]] },
  fields: [...stripes, [1424, 1498, -1, 1.8, 24, TEAL], [1436, 1500, 1, 1.8, 9, TEAL], [1340, 1424, 1, 1.8, 11, TEAL], [1584, 1652, -1, 2.2, 6, TEAL], [2680, 2714, -1, 1.7, 5.6, '#c04f18']],
  rails: true, wall: '#d8cbb6', tyres: false, patched: 0,
  boards: [['#121319', '#e4e5e8', 'ETIHAD'], ['#e3bf14', '#b5141c', 'DHL'], ['#e3bf14', '#b5141c', 'PIRELLI'], ['#101b3a', '#dfe3ec', 'MSC CRUISES'], ['#0d0e13', '#a9c93a', 'LENOVO'], ['#dfe0dd', '#0a6b4a', 'ARAMCO']],
  boardShare: 0.35,
  walls: [[4960, 700, 0, 0], [1290, 1420, 0, 1], [1420, 1660, 0, 2], [2590, 2900, 0, 1], [3480, 3700, 0, 2], [3700, 3900, 0, 1], [3900, 4110, 0, 2], [4180, 4420, 0, 3], [4420, 4480, 0, 4], [4480, 4760, 0, 3]],
  gantries: [['#8d9196', '#1b1c1f', 'ETIHAD AIRWAYS'], ['#e8b81c', '#c01820', 'PIRELLI']], // the signs over the road, in turns from the start line on
};
