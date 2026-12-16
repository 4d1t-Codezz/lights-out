// What changes from one circuit to the next besides its files: names, where the evening sun stands, what grows there.
export const PLACES = {
  'yas-marina': { name: 'Yas Marina', where: 'Abu Dhabi', sun: 243, trees: 'palm', trackside: 'YAS MARINA CIRCUIT', sea: true, bluePaint: true, masts: true, ground: 'Building the grandstands and marina' },
  cota: { name: 'Circuit of the Americas', where: 'Austin, Texas', sun: 256, trees: 'oak', trackside: 'CIRCUIT OF THE AMERICAS', sea: false, bluePaint: true, ground: 'Building the grandstands and the tower' },
  monza: { name: 'Monza', where: 'Italy', sun: 266, trees: 'oak', rails: true, trackside: 'AUTODROMO NAZIONALE MONZA', sea: false, roofs: /Laterale (Destra|Sinistra)|Centrale|Piscina|Vedano/, ground: 'Building the grandstands and the forest' },
  spa: { name: 'Spa-Francorchamps', where: 'Belgium', sun: 268, trees: 'oak', rails: true, trackside: 'CIRCUIT DE SPA-FRANCORCHAMPS', sea: false, roofs: /Tribune|Grandstand/, warmPaint: true, ground: 'Building the grandstands and the Ardennes forest' },
};
const saved = () => { try { return JSON.parse(localStorage.getItem('lights-out-2') || '{}').track; } catch { return null; } };
const id = [typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('track'), saved()].find((k) => PLACES[k]) || 'yas-marina';
export const PLACE = { id, ...PLACES[id] };
