// What changes from one circuit to the next besides its files: names, where the sun stands in the evening and on race afternoon (day: [bearing, height] in degrees, 45 minutes into the 2026 race), when the race is run, what grows there.
import yasMarina from './look/yas-marina.js';
import silverstone from './look/silverstone.js';
import hungaroring from './look/hungaroring.js';
import redBullRing from './look/red-bull-ring.js';
import mexico from './look/mexico.js';
import zandvoort from './look/zandvoort.js';
import barcelona from './look/barcelona.js';
import suzuka from './look/suzuka.js';
import lusail from './look/lusail.js';
import shanghai from './look/shanghai.js';
import montreal from './look/montreal.js';
import miami from './look/miami.js';
import interlagos from './look/interlagos.js';
import melbourne from './look/melbourne.js';
import sepang from './look/sepang.js';
import monaco from './look/monaco.js';
import baku from './look/baku.js';
import singapore from './look/singapore.js';
import madrid from './look/madrid.js';
import cota from './look/cota.js';
import spa from './look/spa.js';
import monza from './look/monza.js';
import lasVegas from './look/las-vegas.js';

const TEAL = [0.03, 0.25, 0.16]; // for bluePaint: true where the run-off is painted blue, or the colour it has in the photo (red, green, blue, linear)
export const PLACES = {
  'yas-marina': { name: 'Yas Marina', where: 'Abu Dhabi', sun: 243, day: [211, 36], time: 'twilight', trees: 'palm', trackside: 'YAS MARINA CIRCUIT', sea: true, bluePaint: true, masts: true, ground: 'Building the grandstands and marina', ...yasMarina },
  cota: { warmPaint: true, patched: 0.2, wild: true, own: 'cota', rails: true, name: 'Circuit of the Americas', where: 'Austin, Texas', sun: 256, day: [226, 34], time: 'day', trees: 'oak', trackside: 'CIRCUIT OF THE AMERICAS', sea: false, bluePaint: true, ground: 'Building the grandstands and the tower', ...cota },
  monza: { bluePaint: [0.032, 0.195, 0.125], crisp: true, own: 'monza', wild: true, forest: 'ardennes', arched: true, fans: 'red', name: 'Monza', where: 'Italy', sun: 266, day: [229, 40], time: 'day', trees: 'oak', rails: true, trackside: 'AUTODROMO NAZIONALE MONZA', sea: false, ground: 'Building the grandstands and the forest', ...monza },
  'las-vegas': { own: 'vegas', trusses: true, uplit: true, name: 'Las Vegas', where: 'Las Vegas, Nevada', sun: 245, day: [214, 27], time: 'night', trees: 'palm', trackside: 'LAS VEGAS STRIP CIRCUIT', sea: false, masts: true, ground: 'Building the Strip', ...lasVegas },
  silverstone: { rails: true, name: 'Silverstone', where: 'Northamptonshire, England', sun: 290, day: [241, 48], time: 'day', trees: 'oak', trackside: 'SILVERSTONE', sea: false, ground: 'Building the grandstands and the Wing', ...silverstone },
  spa: { bluePaint: [0.032, 0.195, 0.125], crisp: true, own: 'spa', wild: true, lush: true, forest: 'ardennes', name: 'Spa-Francorchamps', where: 'Belgium', sun: 268, day: [230, 52], time: 'day', trees: 'oak', rails: true, trackside: 'CIRCUIT DE SPA-FRANCORCHAMPS', sea: false, roofs: /Tribune|Grandstand/, warmPaint: true, ground: 'Building the grandstands and the Ardennes forest', ...spa },
  hungaroring: { name: 'Hungaroring', where: 'Mogyoród, Hungary', sun: 285, day: [247, 45], time: 'day', trees: 'oak', rails: true, trackside: 'HUNGARORING', sea: false, roofs: /Hungaroring/, warmPaint: true, ground: 'Building the grandstands and the hills', ...hungaroring },
  'red-bull-ring': { name: 'Red Bull Ring', where: 'Spielberg, Austria', sun: 290, day: [247, 50], time: 'day', trees: 'oak', rails: true, trackside: 'RED BULL RING', sea: false, roofs: /Start\/Ziel/, warmPaint: true, ground: 'Building the grandstands and the Styrian hills', ...redBullRing },
  mexico: { name: 'Mexico City', where: 'Mexico', sun: 255, day: [229, 41], time: 'day', trees: 'oak', trackside: 'AUTÓDROMO HERMANOS RODRÍGUEZ', sea: false, roofs: /Grandstand|Platea Alta/, warmPaint: true, bluePaint: TEAL, ground: 'Building the grandstands and the Foro Sol', ...mexico },
  zandvoort: { name: 'Zandvoort', where: 'Netherlands', sun: 273, day: [222, 42], time: 'day', trees: 'oak', trackside: 'CIRCUIT ZANDVOORT', sea: false, roofs: /Hoofdtribune/, bluePaint: true, ground: 'Building the grandstands and the dunes', ...zandvoort },
  barcelona: { name: 'Barcelona', where: 'Montmeló, Spain', sun: 290, day: [241, 60], time: 'day', trees: 'oak', trackside: 'CIRCUIT DE BARCELONA-CATALUNYA', sea: false, roofs: /Principal/, warmPaint: true, bluePaint: TEAL, ground: 'Building the grandstands and the hills', ...barcelona },
  suzuka: { name: 'Suzuka', where: 'Japan', sun: 266, day: [240, 40], time: 'day', trees: 'oak', rails: true, trackside: 'SUZUKA CIRCUIT', sea: false, warmPaint: true, roofs: /V2|VIP/, bluePaint: TEAL, ground: 'Building the grandstands and the crossover', ...suzuka },
  lusail: { name: 'Lusail', where: 'Qatar', sun: 246, day: [223, 29], time: 'night', trees: 'palm', trackside: 'LUSAIL INTERNATIONAL CIRCUIT', sea: false, bluePaint: true, warmPaint: true, masts: true, ground: 'Building the grandstands and the desert', ...lusail },
  shanghai: { name: 'Shanghai', where: 'China', sun: 260, day: [248, 28], time: 'day', trees: 'oak', trackside: 'SHANGHAI INTERNATIONAL CIRCUIT', sea: false, warmPaint: true, roofs: /Section [AHK]/, bluePaint: TEAL, ground: 'Building the grandstands and the wings', ...shanghai },
  montreal: { name: 'Montréal', where: 'Canada', sun: 287, day: [263, 37], time: 'day', trees: 'oak', trackside: 'CIRCUIT GILLES-VILLENEUVE', sea: true, roofs: /^$/, ground: 'Building the grandstands and the island', ...montreal },
  miami: { name: 'Miami', where: 'Florida', sun: 282, day: [213, 78], time: 'day', trees: 'palm', trackside: 'MIAMI INTERNATIONAL AUTODROME', sea: false, roofs: /^$/, bluePaint: [0.09, 0.42, 0.48], ground: 'Building the grandstands and the stadium', ...miami },
  interlagos: { name: 'Interlagos', where: 'São Paulo, Brazil', sun: 257, day: [271, 49], time: 'day', trees: 'oak', trackside: 'AUTÓDROMO JOSÉ CARLOS PACE', sea: false, town: { glass: 120, balconies: 5, walls: ['#efeae0', '#e6dcc8', '#d9c3a5', '#cfd3d2', '#f4f1ea', '#d8a98a'] }, warmPaint: true, bluePaint: TEAL, ground: 'Building the grandstands and the city', ...interlagos },
  melbourne: { name: 'Melbourne', where: 'Australia', sun: 274, day: [309, 45], time: 'day', trees: 'oak', trackside: 'ALBERT PARK', sea: true, roofs: /^$/, ground: 'Building the grandstands and the lake', ...melbourne },
  sepang: { name: 'Sepang', where: 'Malaysia', sun: 265, day: [260, 49], time: 'day', trees: 'palm', trackside: 'SEPANG INTERNATIONAL CIRCUIT', sea: false, ground: 'Building the grandstands and the palms', ...sepang },
  monaco: { name: 'Monaco', where: 'Monte Carlo', sun: 289, day: [244, 55], time: 'day', trees: 'oak', rails: true, trackside: 'GRAND PRIX DE MONACO', sea: true, town: { glass: 95, balconies: 8, walls: ['#f3e7cf', '#f6eddb', '#ecd2a0', '#efd0ad', '#ecc6ae', '#f8f4ea', '#f1dca8', '#e9ddc8'] }, roofs: /^$/, ground: 'Building the harbour and the town', ...monaco },
  baku: { name: 'Baku', where: 'Azerbaijan', sun: 257, day: [239, 29], time: 'day', trees: 'oak', trackside: 'BAKU CITY CIRCUIT', sea: true, town: { glass: 60, balconies: 2, walls: ['#dcc8a2', '#d3bd93', '#e5d6b4', '#cbb58c', '#dfcfae', '#e9dfc8'] }, roofs: /^$/, ground: 'Building the grandstands and the old city', ...baku },
  singapore: { name: 'Singapore', where: 'Marina Bay', sun: 262, day: [258, 50], time: 'night', trees: 'oak', trackside: 'MARINA BAY STREET CIRCUIT', sea: true, masts: true, roofs: /^$/, ground: 'Building the grandstands and the bay', ...singapore },
  madrid: { name: 'Madrid', where: 'Spain', sun: 264, day: [216, 47], time: 'day', trees: 'oak', trackside: 'MADRING', sea: false, town: { glass: 45, balconies: 5, walls: ['#c07a58', '#b86f50', '#e6dccb', '#d9b590', '#efe9dc', '#cf9a78'] }, roofs: /^$/, ground: 'Building the grandstands and La Monumental', ...madrid },
};
const saved = () => { try { return JSON.parse(localStorage.getItem('lights-out-2') || '{}').track; } catch { return null; } };
const id = [typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('track'), saved()].find((k) => PLACES[k]) || 'yas-marina';
const trial = () => { try { return JSON.parse(new URLSearchParams(location.search).get('look')) ?? {}; } catch { return {}; } }; // while developing: try settings out without writing them down, ?look={"sky":"white"}
export const PLACE = { id, ...PLACES[id], ...(import.meta.env?.DEV ? trial() : {}) };
