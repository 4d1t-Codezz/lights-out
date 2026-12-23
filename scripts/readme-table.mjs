// Writes the table of all circuits against their real laps into README.md. node scripts/readme-table.mjs (after scripts/validate.mjs <id> --write for each)
import fs from 'node:fs'; import { PLACES } from '../src/world/places.js';
const root = new URL('../', import.meta.url), read = (f) => fs.readFileSync(new URL(f, root), 'utf8'), doc = (id) => `docs/VALIDATION${id === 'yas-marina' ? '' : '-' + id}.md`;
const rows = Object.keys(PLACES).filter((id) => fs.existsSync(new URL(doc(id), root))).map((id) => {
  const md = read(doc(id)), pick = (name) => md.match(new RegExp(`^\\| ${name} \\| ([^|]+) \\| ([^|]+) \\|`, 'm')).slice(1).map((v) => v.trim()), miss = (h) => md.match(new RegExp(`${h}[^\\n]*average miss ([\\d.]+|NaN)`))[1], lap = pick('Lap'), top = pick('Top speed');
  return `| [${PLACES[id].name}](${doc(id)}) | ${lap[0]} | ${lap[1]} | ${top[0]} | ${top[1]} | ${miss('Minimum corner speed')} | ${miss('Braking point')} |`; });
const table = ['| Circuit | Real pole (s) | Simulated (s) | Real top speed (km/h) | Simulated | Corner speed, average miss (km/h) | Braking point, average miss (m) |', '|---|---|---|---|---|---|---|', ...rows].join('\n');
fs.writeFileSync(new URL('README.md', root), read('README.md').replace(/<!-- circuits:start -->[\s\S]*<!-- circuits:end -->/, () => `<!-- circuits:start -->\n${table}\n<!-- circuits:end -->`)); console.log(table);
