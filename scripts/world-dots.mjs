// The dotted world map of the loading screen: node scripts/world-dots.mjs ne_110m_land.geojson > public/tex/world.svg (coastlines: Natural Earth, public domain)
import { readFileSync } from 'node:fs';
const rings = JSON.parse(readFileSync(process.argv[2], 'utf8')).features.flatMap((f) => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates)).flat(), STEP = 2.5;
const land = (x, y) => rings.reduce((inside, r) => { for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) inside = !inside; return inside; }, false);
let d = ''; for (let y = 77.5; y > -56; y -= STEP) for (let x = -178.75; x < 180; x += STEP) if (land(x, y)) d += `M${+(x + 180).toFixed(2)} ${+(80 - y).toFixed(2)}h0`;
console.log(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 138"><path d="${d}" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/></svg>`);
