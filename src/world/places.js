// What changes from one circuit to the next besides its files: names, where the sun stands in the evening and on race afternoon (day: [bearing, height] in degrees, 45 minutes into the 2026 race), when the race is run, what grows there.
export const PLACES = {
  'yas-marina': { name: 'Yas Marina', where: 'Abu Dhabi', sun: 243, day: [211, 36], time: 'twilight', trees: 'palm', trackside: 'YAS MARINA CIRCUIT', sea: true, bluePaint: true, masts: true, ground: 'Building the grandstands and marina' },
  cota: { warmPaint: true, name: 'Circuit of the Americas', where: 'Austin, Texas', sun: 256, day: [226, 34], time: 'day', trees: 'oak', trackside: 'CIRCUIT OF THE AMERICAS', sea: false, bluePaint: true, ground: 'Building the grandstands and the tower' },
  monza: { name: 'Monza', where: 'Italy', sun: 266, day: [229, 40], time: 'day', trees: 'oak', rails: true, trackside: 'AUTODROMO NAZIONALE MONZA', sea: false, roofs: /Laterale (Destra|Sinistra)|Centrale|Piscina|Vedano/, ground: 'Building the grandstands and the forest' },
  'las-vegas': { name: 'Las Vegas', where: 'Las Vegas, Nevada', sun: 245, day: [214, 27], time: 'night', trees: 'palm', trackside: 'LAS VEGAS STRIP CIRCUIT', sea: false, masts: true, ground: 'Building the Strip' },
  silverstone: { rails: true, name: 'Silverstone', where: 'Northamptonshire, England', sun: 290, day: [241, 48], time: 'day', trees: 'oak', trackside: 'SILVERSTONE', sea: false, ground: 'Building the grandstands and the Wing' },
  spa: { name: 'Spa-Francorchamps', where: 'Belgium', sun: 268, day: [230, 52], time: 'day', trees: 'oak', rails: true, trackside: 'CIRCUIT DE SPA-FRANCORCHAMPS', sea: false, roofs: /Tribune|Grandstand/, warmPaint: true, ground: 'Building the grandstands and the Ardennes forest' },
};
const saved = () => { try { return JSON.parse(localStorage.getItem('lights-out-2') || '{}').track; } catch { return null; } };
const id = [typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('track'), saved()].find((k) => PLACES[k]) || 'yas-marina';
export const PLACE = { id, ...PLACES[id] };
