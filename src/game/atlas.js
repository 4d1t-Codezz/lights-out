// Where each circuit is on the globe, and what the circuit page says about it.
export const REGIONS = [['all', 'World'], ['europe', 'Europe'], ['americas', 'Americas'], ['gulf', 'Middle East'], ['asia', 'Asia Pacific']];
const at = (region, country, lat, lon, zone, km, corners, since) => ({ region, country, lat, lon, zone, km, corners, since }); // zone: for the time there now; since: the first Grand Prix here
export const ATLAS = {
  silverstone: at('europe', 'Great Britain', 52.0733, -1.0147, 'Europe/London', 5.891, 18, 1950),
  zandvoort: at('europe', 'Netherlands', 52.3881, 4.5459, 'Europe/Amsterdam', 4.259, 14, 1952),
  spa: at('europe', 'Belgium', 50.4372, 5.9714, 'Europe/Brussels', 7.004, 19, 1950),
  'red-bull-ring': at('europe', 'Austria', 47.2228, 14.7624, 'Europe/Vienna', 4.318, 10, 1970),
  hungaroring: at('europe', 'Hungary', 47.583, 19.2495, 'Europe/Budapest', 4.381, 14, 1986),
  monza: at('europe', 'Italy', 45.6196, 9.287, 'Europe/Rome', 5.793, 11, 1950),
  monaco: at('europe', 'Monaco', 43.7367, 7.4258, 'Europe/Monaco', 3.337, 19, 1950),
  barcelona: at('europe', 'Spain', 41.5695, 2.2579, 'Europe/Madrid', 4.655, 14, 1991),
  madrid: at('europe', 'Spain', 40.4725, -3.6187, 'Europe/Madrid', 5.416, 22, 2026),
  montreal: at('americas', 'Canada', 45.5057, -73.5259, 'America/Toronto', 4.361, 14, 1978),
  cota: at('americas', 'United States', 30.1346, -97.6359, 'America/Chicago', 5.513, 20, 2012),
  'las-vegas': at('americas', 'United States', 36.1164, -115.1657, 'America/Los_Angeles', 6.201, 17, 2023),
  miami: at('americas', 'United States', 25.9579, -80.2373, 'America/New_York', 5.412, 19, 2022),
  mexico: at('americas', 'Mexico', 19.4017, -99.09, 'America/Mexico_City', 4.304, 17, 1963),
  interlagos: at('americas', 'Brazil', -23.7017, -46.6973, 'America/Sao_Paulo', 4.309, 15, 1973),
  baku: at('gulf', 'Azerbaijan', 40.3693, 49.8431, 'Asia/Baku', 6.003, 20, 2016),
  lusail: at('gulf', 'Qatar', 25.4905, 51.4537, 'Asia/Qatar', 5.38, 16, 2021),
  'yas-marina': at('gulf', 'United Arab Emirates', 24.4697, 54.6056, 'Asia/Dubai', 5.281, 16, 2009),
  shanghai: at('asia', 'China', 31.3407, 121.2214, 'Asia/Shanghai', 5.451, 16, 2004),
  suzuka: at('asia', 'Japan', 34.8437, 136.5327, 'Asia/Tokyo', 5.807, 18, 1987),
  sepang: at('asia', 'Malaysia', 2.7609, 101.7378, 'Asia/Kuala_Lumpur', 5.543, 15, 1999),
  singapore: at('asia', 'Singapore', 1.2907, 103.858, 'Asia/Singapore', 4.928, 19, 2008),
  melbourne: at('asia', 'Australia', -37.846, 144.9704, 'Australia/Melbourne', 5.278, 14, 1996),
};
export const timeAt = (zone, now = new Date()) => new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit' }).format(now);
const RAD = Math.PI / 180;
// Degrees along the ground between two places.
export const apart = (a, b) => Math.acos(Math.min(1, Math.sin(a.lat * RAD) * Math.sin(b.lat * RAD) + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.cos((a.lon - b.lon) * RAD))) / RAD;
// Up and down walk the list; left and right travel west and east, round the world if need be.
export function travel(dir, id, ids) {
  const i = ids.indexOf(id), n = ids.length; if (i < 0) return ids[0]; if (dir === 'up' || dir === 'down') return ids[(i + (dir === 'down' ? 1 : n - 1)) % n];
  const round = [...ids].sort((a, b) => ATLAS[a].lon - ATLAS[b].lon), k = round.indexOf(id); return round[(k + (dir === 'right' ? 1 : n - 1)) % n];
}
// Where on Earth the sun stands overhead right now, good to a degree or so.
export function overhead(now = new Date()) { const day = (now - Date.UTC(now.getUTCFullYear(), 0, 1)) / 864e5; return { lat: -23.44 * Math.cos((2 * Math.PI * (day + 10)) / 365.25), lon: ((12 - (day % 1) * 24) * 15 + 540) % 360 - 180 }; }
