// What sets this circuit apart, on top of its line in places.js. Plain settings only.
// turf and bluePaint: the hue measured on the satellite picture. trees 'oak': the date palms of the shared code don't grow here, sepang.js plants oil palms of its own.
// paleGravel: the map has the traps down as concrete; the real concrete lies in the boxes called slabs (west, south, east, north): the paddock and the yard inside turn 13; patches: a corner of the trap at turn 15 that the map has down as tarmac.
// jungle: the trees of jungle.js instead of European ones; woodTint: how light they are; boards: every far tree turns its full width to the camera.
// gravelTint: the traps here are pale cream sand, not grey stone.
export default { own: 'sepang', wild: true, gravelTint: '1.2, 1.13, 0.94', paleGravel: { slabs: [[-385, -34, 12, 235], [-30, -34, 170, 75], [-165, -298, -2, -165]], patches: [[440, -56, 482, -6]] }, jungle: true, boards: true, woodTint: [1.12, 1.06, 0.95], forest: 'ardennes', trees: 'oak', turf: '0.076, 0.100, 0.030', bluePaint: [0.03, 0.21, 0.17], ground: 'Building the double grandstand and the palms' };
