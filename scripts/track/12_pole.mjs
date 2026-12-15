// The real pole lap as distance against time, for the ghost and the live gap.   node scripts/track/12_pole.mjs cota
import fs from 'node:fs'; const id = process.argv[2], R = new URL('../../', import.meta.url), j = JSON.parse(fs.readFileSync(new URL(`test/real/${id}.json`, R))), l = j.laps[0], s = [], t = [];
l.s.forEach((v, i) => { if (!s.length || v > s.at(-1)) { s.push(v); t.push(l.t[i]); } });
fs.writeFileSync(new URL(`public/tracks/${id}/pole.json`, R), JSON.stringify({ source: `OpenF1 session ${j.session} (CC BY-NC-SA 4.0)`, driver: l.driver, lap: l.lap, s, t })); console.log(l.driver, l.lap, s.length, s[0], s.at(-1));
