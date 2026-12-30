// trusses: the lamps hang on the trusses of src/world/singapore.js, so no tall masts.
// What sets this circuit apart, on top of its line in places.js. Plain settings only.
// sea: false, because singapore.js draws the bay itself, with the lights of the city mirrored in it.
const NAVY = 0, PURPLE = 1, YELLOW = 2, GREEN = 3, RED = 4, INDIGO = 5, DHL = 6, HEINEKEN = 7, BLACK = 8, WHITE = 9, BARE = -1; // places in the list of boards
const ASPHALT = '#59585a', GOLD = '#c3960f', BLUE = '#3850a4', SNOW = '#d9dadc', APEX = { strip: [[99, '#b2302c', '#dcdcd8']], block: 1.6 };
export default { own: 'singapore', trusses: true, sea: false, uplit: true, town: { glass: 55, balconies: 4, walls: ['#e9e6dc', '#dcd8cc', '#efe9da', '#d9cfbd', '#cfd4d4', '#e6dcc8'] },
  sky: { night: { sky: 0.6, fog: 0x121214 } }, // black over the lamps, as a camera set for the lit road sees it
  // one sponsor to each stretch, as on pictures from the cars. Not seen on any picture, so guessed: from Turn 6 to Turn 8, and St Andrew's Road.
  boards: [['#17296f', '#eef0f4', 'SINGAPORE AIR'], ['#741c4c', '#f0e6ec', 'QATAR AIRWAYS'], ['#f2cf0c', '#d3221c', 'PIRELLI'], ['#0c6a37', '#d2b04a', 'ROLEX'], ['#d6261e', '#f4f0ee', 'Lenovo'], ['#15235a', '#e6f2fa', 'salesforce'], ['#f5c400', '#cf0a14', 'DHL'], ['#1b7a30', '#f0f2ee', 'Heineken'], ['#15161a', '#d9d9d9', 'F1'], ['#dfe3e0', '#00764a', 'aramco']],
  walls: [[4440, 640, 0, NAVY], [4640, 4826, -1, BARE], [640, 880, 0, DHL], [880, 1075, 1, PURPLE], [880, 1075, -1, BLACK], [1075, 1500, 0, HEINEKEN], [1500, 1800, 0, WHITE], [1800, 2012, 0, INDIGO], [2012, 2200, 0, RED], [2200, 2300, 0, YELLOW], [2300, 2560, 0, WHITE], [2560, 2870, 0, INDIGO], [2870, 3034, 0, GREEN], [3010, 3095, -1, YELLOW], [3095, 3565, 0, BARE], [3565, 3905, 0, GREEN], [3905, 4262, 0, YELLOW], [4262, 4440, 1, HEINEKEN], [4262, 4360, -1, DHL], [4360, 4440, -1, NAVY]],
  // nearly everywhere only a thin white line, then bare asphalt up to the wall
  paint: { strip: [[99, ASPHALT]], sections: [[4, 345, -1, { strip: [[99, GOLD]] }], [410, 462, 1, { strip: [[99, BLUE]] }], [463, 582, -1, { strip: [[99, GOLD]] }], [500, 590, 1, { strip: [[99, BLUE]] }], [1792, 1822, 1, APEX], [1984, 2018, -1, APEX], [2606, 2672, 1, APEX], [2752, 2796, -1, APEX], [3026, 3052, 1, APEX], [3552, 3588, -1, APEX], [4286, 4326, -1, APEX], [4672, 4872, -1, { strip: [[99, SNOW]] }]] },
  fields: [[4, 345, -1, 0.4, 2.4, GOLD], [410, 462, 1, 1, 3, BLUE], [462, 582, -1, 1.1, 1.5, GOLD], [462, 582, -1, 1.5, 1.8, '#2f7d46'], [462, 582, -1, 1.8, 2.6, SNOW], [500, 590, 1, 0.9, 1.5, SNOW], [500, 590, 1, 1.5, 9, BLUE], [2606, 2672, 1, 0.45, 2.4, BLUE], [4662, 4894, -1, 1.2, 1.7, SNOW], [4662, 4894, -1, 1.7, 3.3, BLUE], [4662, 4820, -1, 3.3, 3.7, SNOW], [4662, 4820, -1, 3.7, 5, GOLD]],
  gantries: [['#c40d1a', '#ffffff', 'SINGAPORE AIRLINES']], // the signs over the road, in turns from the start line on
};
