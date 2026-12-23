// Headless pictures of the running game.  node scripts/shot.mjs <name> "<query>" [station,offset,kmh,camera ...]
// Each extra argument places the car on the track and takes one picture, saved in shots/.
import { chromium } from 'playwright-core'; import fs from 'node:fs';
const [name, query = '', ...spots] = process.argv.slice(2), b = await chromium.launch({ channel: 'chrome', headless: true, args: [`--use-angle=${process.platform === 'darwin' ? 'metal' : 'd3d11'}`, '--ignore-gpu-blocklist', '--mute-audio'] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } }), errs = []; p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errs.push(m.text().slice(0, 600)); }); p.on('pageerror', (e) => errs.push('PAGE ' + e.stack.slice(0, 600)));
fs.mkdirSync('shots', { recursive: true }); const t0 = Date.now(); await p.goto(`http://localhost:5190/?shot=1&${query}`); await p.waitForFunction(() => window.LO && !document.getElementById('load'), null, { timeout: 90000 }).catch((e) => errs.push(String(e).slice(0, 200))); console.log('loaded in', Date.now() - t0, 'ms');
if (!spots.length) { await p.waitForTimeout(1500); await p.screenshot({ path: `shots/${name}.png` }); }
for (const [i, s] of spots.entries()) {
  const [st, d, v, cam = 'chase'] = s.split(','); await p.evaluate(([st, d, v, cam]) => { const { car, cams } = window.LO; car.reset(+st, +d, +v / 3.6); cams.set(cam); window.LO.input.k.gas = +v > 0; }, [st, d, v, cam]);
  await p.waitForTimeout(700); await p.screenshot({ path: `shots/${name}-${i}.png`, timeout: 90000 });
}
console.log(await p.evaluate(() => { const i = window.LO?.renderer.info; return i && JSON.stringify({ fps: window.LO.fps, calls: i.render.calls, tris: i.render.triangles, tex: i.memory.textures, geo: i.memory.geometries }); })); console.log([...new Set(errs)].join('\n') || 'no errors'); await b.close();
