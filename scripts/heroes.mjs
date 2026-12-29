// The picture of every circuit for the loading screen and the menus: a car at speed in the light of its real race.  node scripts/heroes.mjs [circuit ...]   (with the game running on port 5190)
import { chromium } from 'playwright-core'; import fs from 'node:fs'; import { ATLAS } from '../src/game/atlas.js';
// Where on the lap (0 to 1) and whose car: another team each time.
const PICKS = { silverstone: [0.97, 'NOR'], zandvoort: [0.97, 'VER'], spa: [0.97, 'RUS'], 'red-bull-ring': [0.3, 'HAD'], hungaroring: [0.97, 'BOT'], monza: [0.65, 'HAM'], monaco: [0.3, 'CAM'], barcelona: [0.3, 'ALO'], madrid: [0.65, 'SAI'], montreal: [0.97, 'STR'], cota: [0.97, 'COL'], 'las-vegas': [0.65, 'LAW'],
  miami: [0.3, 'GAS'], mexico: [0.3, 'PER'], interlagos: [0.65, 'BOR'], baku: [0.3, 'ALB'], lusail: [0.3, 'PIA'], 'yas-marina': [0.3, 'NOR'], shanghai: [0.97, 'ANT'], suzuka: [0.97, 'LIN'], sepang: [0.97, 'BEA'], singapore: [0.3, 'RUS'], melbourne: [0.97, 'PIA'] };
const W = 1920, H = 1080, b = await chromium.launch({ channel: 'chrome', headless: true, args: [`--use-angle=${process.platform === 'darwin' ? 'metal' : 'd3d11'}`, '--ignore-gpu-blocklist', '--mute-audio'] });
for (const id of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(PICKS)) {
  const [at, driver] = PICKS[id], c = await b.newContext({ viewport: { width: W, height: H } }), p = await c.newPage(); await p.addInitScript((d) => localStorage.setItem('lights-out-2', JSON.stringify({ quality: 'high', line: '0', driver: d, view: 'chase', time: 'race' })), driver);
  await p.goto(`http://localhost:5190/?shot=1&track=${id}`); await p.waitForFunction(() => window.LO && !document.getElementById('load'), null, { timeout: 60000 }); await p.waitForTimeout(2500);
  const data = await p.evaluate((s) => { window.requestAnimationFrame = () => 0; for (const e of document.querySelectorAll('#hud, dialog, .ui-music')) e.style.display = 'none'; const { car, cams, model, camera, renderer, draw } = window.LO; cams.set('chase');
    cams.update = () => { const eye = camera.position.clone().set(7.5, 0.75, 3.4), to = eye.clone().set(-1, 0.75, 0); model.updateMatrixWorld(); model.localToWorld(eye); model.localToWorld(to); camera.position.copy(eye); camera.up.set(0, 1, 0); camera.near = 0.05; camera.fov = 42; camera.lookAt(to); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); };
    for (let i = 13; i >= 0; i--) { car.reset(s - i, 0, 60); draw(1 / 60); } return renderer.domElement.toDataURL('image/jpeg', 0.8); }, ATLAS[id].km * 1000 * at);
  fs.writeFileSync(`public/tracks/${id}/hero.jpg`, Buffer.from(data.split(',')[1], 'base64')); console.log(id, Math.round(fs.statSync(`public/tracks/${id}/hero.jpg`).size / 1024), 'KB'); await c.close();
}
await b.close();
