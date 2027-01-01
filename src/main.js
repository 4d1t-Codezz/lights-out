import { controller, keyboard, prompt as binding } from './game/controls.js';
// Lights Out: loads the circuit and cars, runs sessions (race, hot lap, practice, online), menus, cameras, sound and drawing.
// URL options for testing: ?go=hot|race|practice, ?auto=0.95 lets the AI drive, ?shot=1, ?room=CODE, ?tabs, and any setting (?time=night&driver=LEC).
import '@fontsource/titillium-web/400.css';
import '@fontsource/titillium-web/600.css';
import '@fontsource/titillium-web/700.css';
import './style.css';
import * as THREE from 'three';
import { Qualifying } from './game/quali.js';
import { Lens, sharp } from './world/post.js';
import { Cockpit } from './world/cockpit.js';
import { SEAT } from './world/seat.js';
import { RearView } from './world/rearview.js';
import { loadCircuit } from './world/data.js';
import { buildCircuit, racingLine } from './world/circuit.js';
import { buildSurroundings } from './world/surroundings.js';
import { buildWild } from './world/wild.js';
import { drawFirst, drawLate, standStill } from './world/util.js';
import { makeSky, TIMES } from './world/sky.js';
import { lightUp } from './world/lamps.js';
import { grab, arrived, fullPictures } from './world/util.js';
import { Warmup } from './world/warm.js';
import { Wet } from './world/wet.js';
import { loadCar, TEAMS, wheelSpin, raining, carFile } from './world/car-models.js';
import { buildPit } from './world/pit.js';
import { Effects } from './world/effects.js';
import { PowerUpView } from './world/powerups.js';
import { ITEMS } from './sim/powerups.js';
import { Car } from './sim/car.js';
import { CAR, COMPOUNDS, tyresFor } from './sim/params.js';
import { wetPace } from './sim/profile.js'; import { Race, gridSpot, LATE, fieldSkill, levelTime, levelOf, SLOWEST } from './sim/race.js'; import { WARNINGS } from './sim/stewards.js';
import { STOP } from './sim/pit.js';
import { Input } from './game/input.js';
import { Cameras, CAMERAS, inCar } from './game/cameras.js';
import { Sound } from './game/sound.js';
import { Ghost, poleLap } from './game/ghost.js';
import { Menu, el } from './game/menu.js';
import { Room, newCode, cleanCode, lastSeat, onlineReady, SEATS } from './game/net.js';
import { DRIVERS, TEAM_COLOR, TEAM_NAME } from './game/drivers.js';
import { LapTimer } from './game/laps.js';
import { PLACE, PLACES } from './world/places.js';
import { Globe } from './world/globe.js';
import { ATLAS } from './game/atlas.js';
import { circuitPage } from './game/circuits.js';
import { Loading } from './game/loading.js';
import { MUSIC_SOURCES, createMusicPlayer } from './music/musicPlayer.js';
import { createMusicCard } from './music/musicCard.js';
import { Hud, bodywork, clock } from './game/hud.js';
import { circuitTile, driverTile, glyph, sessionTile } from './game/tiles.js';
import { TIPS } from './game/tips.js';
import { firstDetail, Pace } from './game/detail.js';
import { neighbourhoods } from './world/neighbourhoods.js';
import { NEWS, VERSION, unseen, seen } from './game/news.js';

const $ = (id) => document.getElementById(id), BASE = import.meta.env.BASE_URL, Q = new URLSearchParams(location.search);
const loading = new Loading(BASE), step = (k, msg) => loading.step(k, msg);

// ---------- settings
const YN = [['1', 'On'], ['0', 'Off']], nice = (t) => TEAM_NAME[t] || t;
const OPTS = {
  track: ['Circuit', Object.entries(PLACES).map(([k, p]) => [k, p.name])],
  tc: ['Traction control', [['2', 'High'], ['1', 'Low'], ['0', 'Off']]], abs: ['Anti-lock brakes', YN], autoGears: ['Automatic gears', YN], autoAero: ['Automatic straight mode', YN], steer: ['Slide control', [['2', 'High'], ['1', 'Low'], ['0', 'Off']]], help: ['Driving help', [['easy', 'Full'], ['mid', 'Some'], ['real', 'None']]], line: ['Racing line', YN], autoPit: ['Automatic pit lane', YN],
  time: ['Time of day', [['race', `As the real race (${TIMES[PLACE.time].label.toLowerCase()})`], ...Object.entries(TIMES).map(([k, t]) => [k, t.label])]], weather: ['Weather', [['dry', 'Dry'], ['rain', 'Rain']]], quality: ['Graphics', [['high', 'High'], ['fast', 'Fast']]], blur: ['Motion blur', YN], vol: ['Sound', [['0', 'Off'], ['0.25', '25%'], ['0.5', '50%'], ['0.8', '80%'], ['1', '100%']]], rumble: ['Controller rumble', YN], view: ['Camera', CAMERAS], rear: ['Rear view at the top', YN], pillar: ['Halo pillar in the cockpit', [['clear', 'See-through'], ['solid', 'Solid']]],
  driver: ['Driver', DRIVERS.map((d) => [d.code, d.name])], laps: ['Laps', [3, 5, 8, 12, 20].map((n) => [String(n), String(n)])], opp: ['Opponents', [1, 5, 9, 13, 17, 21].map((n) => [String(n), String(n)])], spread: ['Gap between drivers', [['0.0005', 'Close'], ['0.0011', 'Like the real grid'], ['0.0022', 'Wide']]], adapt: ['Adjust to my pace', [['0', 'Off'], ['1', 'After each race']]], grid: ['Your grid place', [['last', 'Last'], ['mid', 'Middle'], ['pole', 'Pole']]],
  tyre: ['Start tyres', tyresFor(false).map((k) => [k, COMPOUNDS[k].name])], ghost: ['Race against', [['best', 'My best lap'], ['pole', 'Real 2026 pole'], ['off', 'Nobody']]], traffic: ['Other cars', [['0', 'None'], ['5', '5'], ['11', '11']]], power: ['Power-ups', [['0', 'Off'], ['1', 'On'], ['2', 'Fun Mode']]],
};
const S = { track: 'yas-marina', tc: '1', abs: '1', autoGears: '1', autoAero: '1', steer: '1', line: '1', autoPit: '1', time: 'race', weather: 'dry', sky: 1, quality: 'high', blur: '1', vol: '0.8', rumble: '1', view: 'chase', rear: '0', pillar: 'clear', help: 'mid', driver: 'NOR', laps: '5', opp: '13', level: '70', aggr: '50', slips: '30', spread: '0.0011', adapt: '1', grid: 'mid', tyre: 'S', ghost: 'best', traffic: '0', power: '0', name: '', music: 'off' };
try { const old = JSON.parse(localStorage.getItem('lights-out-2') || '{}'); if (!old.sky || old.timeV !== 2) delete old.time; /* once: back to each circuit's real race time */ if (old.view === 'helmet') old.view = 'cockpit'; /* that view is gone: the same seat without the visor */ if (old.aiV !== 2) delete old.adapt; /* once: the AI's level follows the player's, until they turn that off */ Object.assign(S, old, { timeV: 2, aiV: 2 }); } catch { /* start fresh */ }
for (const k of Object.keys(OPTS)) { if (Q.has(k)) S[k] = Q.get(k); if (!OPTS[k][1].some(([v]) => v === S[k])) S[k] = OPTS[k][1][0][0]; }

const seat = () => DRIVERS.find((d) => d.code === S.driver), HELP_SET = { easy: { tc: '2', abs: '1', steer: '2' }, mid: { tc: '1', abs: '1', steer: '1' }, real: { tc: '0', abs: '0', steer: '0' } };

// ---------- renderer
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), powerPreference: 'high-performance' }); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.debug.checkShaderErrors = import.meta.env.DEV; /* reading every shader's log back stalls loading; the shaders are checked while developing */
// If the graphics driver restarts, everything drawn at load is gone. Loading again is the only clean way back, but never in an endless loop.
$('view').addEventListener('webglcontextlost', () => {
  let was = []; try { was = JSON.parse(sessionStorage.getItem('lost') || '[]').filter((t) => Date.now() - t < 120000); sessionStorage.setItem('lost', JSON.stringify([...was, Date.now()])); } catch { was = [0, 0, 0]; }
  if (was.length < 3) setTimeout(() => location.reload(), 400); else if ($('loadmsg')) $('loadmsg').textContent = 'The graphics driver keeps stopping. Close other programs, then reload this page.'; else hud?.note('The graphics driver keeps stopping. Reload the page.', 60);
});
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 0.15, 14000);
const lens = new Lens(renderer, scene, camera), cockpit = new Cockpit(scene, renderer), rearView = new RearView(scene, renderer, $('rear')), wet = new Wet(renderer, scene), setSky = (on = S.weather === 'rain') => { const turned = on !== wet.on; T.wet = on; wet.set(on); raining.value = on; if (turned) resize(); return sky.set(S.time, on); };
const warm = new Warmup(renderer, scene, camera, lens.main); let hold = false; // hold: keep the last picture up while new shaders are built
const gpuName = () => { const gl = renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER); };
const sharpness = new Pace(firstDetail(gpuName(), innerWidth * innerHeight * Math.min(devicePixelRatio, 2) ** 2)); // resolution scale, lowered further while the computer can't hold 60 fps
function resize() {
  document.documentElement.style.setProperty('--hud', Math.min(1, innerHeight / 975, innerWidth / 1050)); /* the whole display shrinks with the window, so its panels never overlap */
  const short = sharpness.detail < 1, misty = short && wet.on ? 0.9 : 1, dark = short && TIMES[S.time === 'race' ? PLACE.time : S.time].night ? 0.84 : 1; // where the graphics chip is short of time, the wet road's reflections are paid for with pixels the mist hides, and the light of all the lamps with some the night hides
  const r = Math.min(devicePixelRatio, 2) * sharpness.detail * misty * dark * (S.quality === 'high' ? 1 : 0.75); renderer.setPixelRatio(r); renderer.setSize(innerWidth, innerHeight, false); lens.sharpen(r / Math.min(devicePixelRatio, 2));
  lens.setSize(Math.max(2, Math.floor(innerWidth * r)), Math.max(2, Math.floor(innerHeight * r))); lens.shade = S.quality === 'high'; lens.blur = S.blur === '1'; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ---------- load the world
{ // ask for every file the start needs at once, the most needed first; each is then fetched only once
  const dir = `${BASE}tracks/${PLACE.id}/`, web = /^https?:/.test(location.protocol), t = TIMES[S.time === 'race' ? PLACE.time : S.time];
  for (const f of ['track.json', 'terrain.bin', 'ground.bin', 'scenery.json', 'pit.json', 'pole.json', 'ai.json']) grab(dir + f, 'high');
  grab(carFile(BASE, seat().team, false), 'high'); if (t?.file) for (const x of ['.bin', '.jpg']) grab(`${BASE}tex/${t.file}${x}`, 'high');
  for (const f of web ? ['sat_s.jpg', 'far_s.jpg'] : ['sat.jpg', 'far.jpg']) grab(dir + f, 'high'); for (const f of ['asphalt_track_diff.webp', 'asphalt_track_nor.webp', 'aerial_grass_rock_diff_1k.jpg', 'sandy_gravel_02_diff_1k.jpg']) grab(`${BASE}tex/${f}`);
  grab(`${BASE}models/crew.glb`); if (web) for (const f of ['sat.jpg', 'far.jpg']) grab(dir + f, 'low');
}
await step(0.08, `Loading ${PLACE.name}`); await document.fonts.load('700 20px "Titillium Web"').catch(() => {});
const json = (f) => grab(f).then((b) => b.text()).then(JSON.parse), [C, poleData, aiData] = await Promise.all([loadCircuit(BASE, PLACE.id), json(`${BASE}tracks/${PLACE.id}/pole.json`).catch(() => null), json(`${BASE}tracks/${PLACE.id}/ai.json`).catch(() => null)]);
const WET_SIGHT = 90; // m: cars further off are not mirrored in the wet road
const T = C.track, lane = C.lane, pole = poleData && poleLap(poleData, T.length), pace = aiData?.laps ?? null;
await step(0.3, 'Building the circuit'); const circuit = buildCircuit(C, BASE); scene.add(circuit.group);
await step(0.45, PLACE.ground); const wild = PLACE.wild ? await buildWild(C, circuit) : null; if (wild) scene.add(wild.group); const around = buildSurroundings(C, circuit.flood); scene.add(around.group); circuit.raiseMasts(); for (const q of [circuit.group, around.group, ...(wild ? [wild.group] : [])]) { neighbourhoods(q); drawLate(q); standStill(q); }
await step(0.6, 'Opening the garages'); const pits = await buildPit(C, circuit.flood, BASE); scene.add(pits.group); pits.gun = (at, long) => { const d = camera.position.distanceTo(at); if (d > 70) return; const p = rel.copy(at).project(camera); sound.gun(0, 1 / (1 + d / 9), Math.max(-0.8, Math.min(0.8, p.z > 1 ? -p.x : p.x)), long); };
await step(0.75, 'Loading the car and sky'); const sky = makeSky(scene, renderer, BASE, S.quality === 'high' ? 2048 : 1536, Array.from({ length: T.n }, (_, i) => new THREE.Vector3(T.x[i], T.heightAt(i, 0), -T.y[i]))), aid = racingLine(T), fx = new Effects(scene, T), boosts = new PowerUpView(scene, T, fx); scene.add(aid); sky.lamps(lightUp(C.lamps, T, C.groundZ, (x, y) => { if (!T.tunnels.length) return false; const o = T.locate(x, y, -1); return T.inTunnel(o.s) && Math.abs(o.d) < 14; }));

// ---------- car models: full detail for yours, light versions for everyone else, kept for reuse
const pool = []; // { key, model, busy }
async function getModel(team, lod) {
  const key = team + lod; let p = pool.find((q) => q.key === key && !q.busy);
  if (!p) { p = { key, busy: true, model: null }; pool.push(p); p.model = await loadCar(BASE, team, CAR, { lod, color: TEAM_COLOR[team] }); p.model.visible = false; sharp(p.model); scene.add(p.model); }
  p.busy = true; return p.model;
}
pits.loan = { take: (team) => getModel(team, true), back: (m) => freeModel(m) };
function freeModel(m) { const p = pool.find((q) => q.model === m); if (p) { p.busy = false; m.visible = false; } }
let model = null, myTeam = null, want = null, crewFor = null; // your car, also on show behind the menus
async function setTeam(team) { want = team; if (team === myTeam && model) return model.userData.wear(seat().code); const m = await getModel(team, false); if (want !== team) return freeModel(m); if (model) freeModel(model); drawFirst(m); m.userData.wear(seat().code); model = m; myTeam = team; m.visible = true; if (crewFor) readyCrew(); }
await Promise.all([setTeam(seat().team), setSky()]);

// ---------- session
const input = new Input(), ctl = input.out, cams = new Cameras(camera, T, lane, C.scenery.bridges), hud = new Hud(T, lane), sound = new Sound(), ghost = new Ghost(T, pole);
const still = { steer: 0, throttle: 0, brake: 0, up: false, down: false, aero: false, overtake: false };
const show = new Car(T, {}); { const g = gridSpot(T, 0); show.reset(g.s, g.d, 0); } // the car on the grid behind the menus
let ses = null, laps = new LapTimer(T), room = null, paused = false, ghostModel = null, ghostGlass = null, starting = false; const ghostCar = new Car(T, {}); cams.set(S.view);
const me = () => ses?.race.me, car = () => (ses ? ses.race.me.car : show);
function applyOpts() {
  aid.visible = S.line === '1' && !!ses && cams.mode !== 'tv'; sound.vol = +S.vol; input.rumbleOn = S.rumble === '1'; ghost.kind = S.ghost; if (!ses) return; const c = me(); c.auto = S.autoPit === '1';
  if (!c.pilot) { const help = c.car.easy ? HELP_SET.easy : S; Object.assign(c.car.assists, { tc: +help.tc, abs: +help.abs, autoGears: S.autoGears === '1', autoAero: S.autoAero === '1', steer: +help.steer }); } /* Fun Mode is easy to drive, whatever is chosen for the other races */
}
for (const k of ['level', 'aggr', 'slips']) { if (Q.has(k)) S[k] = Q.get(k); S[k] = String(Math.round(Math.min(100, Math.max(0, +S[k] || 0)))); }
const myName = () => S.name.trim() || seat().name.split(' ').at(-1), codeOf = (n) => n.normalize('NFD').replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase() || 'YOU';
const mine = () => ({ ...seat(), human: true });
const bot = (i) => ({ skill: fieldSkill(pace, +S.level, i, +S.spread), aggression: S.aggr / 100, mistakes: S.slips / 100 }); // how the i-th best opponent drives
function rivals(n) { // an even spread of the real field, without the driver whose seat you took
  const list = DRIVERS.filter((d) => d !== seat()), pick = list.filter((_, i) => Math.floor((i * n) / 21) !== Math.floor(((i + 1) * n) / 21));
  return pick.map((d) => ({ ...d, ...bot(list.indexOf(d)) }));
}
const WEAR = (n) => Math.min(3.2, Math.max(1, 14 / n)); // short races wear tyres faster, so a stop can pay off
async function begin(kind, opt = {}) {
  if (starting) return; starting = true; sound.start(); hud.visible(true); hud.note('Getting the cars ready', 60); end(false);
  try {
    const rain = kind === 'online' ? !!opt.start.wet : S.weather === 'rain'; if (rain !== T.wet) { await setSky(rain); await warm.compile(); ghost.load(); } // online, the host's weather is everybody's
    let entries, o = {};
    if (kind === 'hot') { const s = T.length - 620, i = Math.round(s / T.step) % T.n; entries = [mine()]; o = { open: true, flying: true, fuel: 8, wear: 0.25, start: { s, d: T.line[i], v: T.speed[i] * 0.9 } }; }
    else if (kind === 'quali') { opt.q ||= new Qualifying(DRIVERS, seat(), { time: levelTime(pace, +S.level) * (T.wet ? wetPace(T) : 1), spread: +S.spread }); const s = T.length - 620, i = Math.round(s / T.step) % T.n; entries = [{ ...mine(), tyre: 'S' }]; o = { open: true, flying: true, fuel: 8, wear: 0.25, start: { s, d: T.line[i], v: T.speed[i] * 0.9 } }; }
    else if (kind === 'practice') { entries = [mine(), ...rivals(+S.traffic)]; o = { open: true, fuel: 25, strategy: false }; }
    else if (kind === 'race' && opt.grid) { /* from qualifying */ entries = opt.grid.map((c) => (c.me ? { ...mine(), tyre: S.tyre } : { ...c, me: undefined, runs: undefined, ...bot(c.i) })); o = { laps: +S.laps, seed: 1 + Math.floor(Math.random() * 9999), wear: WEAR(+S.laps) }; }
    else if (kind === 'race') { entries = rivals(+S.opp); opt.power ??= +S.power; opt.catchUp = opt.power === 2; entries.splice(S.grid === 'pole' ? 0 : S.grid === 'mid' ? entries.length >> 1 : entries.length, 0, { ...mine(), tyre: S.tyre }); o = { laps: +S.laps, seed: 1 + Math.floor(Math.random() * 9999), wear: WEAR(+S.laps) }; }
    else { const d = opt.start; entries = d.grid.map((g) => ({ name: g.name, code: g.ai ? g.code : codeOf(g.name), team: g.team, owner: g.id, bot: !!g.ai, skill: g.skill, aggression: g.aggression, mistakes: g.mistakes, human: g.id === room.id && !g.ai, remote: g.id !== room.id, tyre: g.ai ? undefined : 'S' })); o = { laps: d.laps, seed: d.seed, wear: WEAR(d.laps), power: d.power, catchUp: !!d.catchUp }; }
    if (kind === 'race') Object.assign(o, { power: opt.power || 0, catchUp: !!opt.catchUp });
    const mates = entries.filter((e) => !e.human), [, others] = await Promise.all([setTeam(entries.find((e) => e.human).team), Promise.all(mates.map((e) => getModel(e.team, true))), (kind === 'hot' || kind === 'quali') && S.ghost !== 'off' && ghostShape(), fullPictures()]); warm.add(); while (warm.step(1e9)); /* anything not yet on the graphics card goes there now, not in the first seconds of driving */
    const race = new Race(T, lane, entries, o); race.cars.forEach((c) => { c.model = c.human ? model : others.shift(); c.model.visible = true; c.model.userData.wear(c.code); });
    ses = { kind, race, opt, t: 0, over: 0 }; me().nextTyre = T.wet ? 'I' : kind === 'race' && S.tyre === 'S' ? 'M' : 'S'; laps = new LapTimer(T); ghost.begin(); fx.clear(); boosts.start(race); hud.clearNews(); cams.set(S.view); cams.angle = -me().car.hd + 2.3; applyOpts(); if (kind === 'online') { race.noContact = opt.start.contact === 0; room.attach(race, opt.start.seed); if (race.power) race.power.tell = (e) => room?.tell(e); }
    if (Q.has('auto')) race.takeWheel(me(), +Q.get('auto') || 0.95);
    hud.note({ hot: 'Flying lap starts at the line', practice: 'Practice', quali: opt.q ? `${opt.q.name}: two flying laps. ${opt.q.cut ? `Top ${opt.q.cut} go through` : 'The fastest takes pole'}` : '' }[kind] || '', kind === 'race' ? 0.1 : kind === 'quali' ? 5 : 2.5); closeMenu();
  } finally { starting = false; calm = performance.now() + 4000; }
}
async function ghostShape() {
  if (ghostModel) return; ghostModel = await loadCar(BASE, 'McLaren', CAR, { lod: true, color: '#8fd3ff' }); const q = ghostGlass = new THREE.MeshStandardMaterial({ color: 0x9fdcff, emissive: 0x2a6f9c, emissiveIntensity: 0.5, transparent: true, opacity: 0.3, roughness: 0.4 });
  ghostModel.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.material = q; m.renderOrder = 3; } if (m.name === 'shadow') m.visible = false; }); ghostModel.visible = false; scene.add(ghostModel);
}
function end(toMenu = true) { // leave the session
  if (ses) for (const c of ses.race.cars) if (c.model !== model) freeModel(c.model); room?.attach(null); ses = null; if (ghostModel) ghostModel.visible = false; hud.lights(-1); hud.stop(null); hud.power(null); hud.tags([]); pits.clear(); fx.clear(); boosts.stop(); aid.visible = false; show.compound = 'S';
  if (toMenu) openMenu(room ? 'room' : 'home');
}

// ---------- menu
let autoFast = false; // Fast graphics chosen by the game itself, for this visit only
const save = () => { try { localStorage.setItem('lights-out-2', JSON.stringify(autoFast ? { ...S, quality: 'high' } : S)); } catch { /* private mode */ } };
async function setOpt(k, v, tell) {
  if (k === 'quality') { autoFast = sharpness.fast = false; sharpness.reset(); } S[k] = v; save();
  if (tell) hud.note(`${OPTS[k][0]}: ${OPTS[k][1].find(([q]) => q === v)[1]}`); if (k === 'view') cams.set(v); applyOpts();
  if (k === 'weather' && ses) { hud.note('The weather changes with the next session', 4); return; } // the road, the tyres and the AI are set for this one
  if (k === 'time' || k === 'weather') { hold = true; try { await setSky(ses ? T.wet : undefined); await warm.compile(); ghost.load(); } finally { hold = false; resize(); } } /* the last picture stays up while the new lighting's shaders are built */ if (k === 'quality' || k === 'blur') resize(); if (k === 'help') Object.assign(S, HELP_SET[v]); if (k === 'tc' || k === 'abs' || k === 'steer') S.help = Object.keys(HELP_SET).find((h) => ['tc', 'abs', 'steer'].every((q) => HELP_SET[h][q] === S[q])) || ''; if (k === 'help' || k === 'tc' || k === 'abs' || k === 'steer') { save(); applyOpts(); }
  if (k === 'music') music.select(v); if (k === 'driver') { room?.update({ team: seat().team, name: myName() }); if (!ses) await setTeam(seat().team); }
}
const row = (k) => ({ label: OPTS[k][0], tip: TIPS[k], values: OPTS[k][1], get: () => S[k], set: (v) => setOpt(k, v) }), driverRow = () => ({ label: 'Driver', note: `${seat().name}, ${nice(seat().team)}`, go: () => menu.show('driver') }), head = (label) => ({ head: label }),
  where = () => ({ beside: true, cards: [{ kind: 'circuit', label: PLACE.name, note: 'Change circuit', tile: circuitTile({ base: BASE, id: PLACE.id, name: PLACE.name, best: ghost.best && clock(ghost.best.lap), light: TIMES[PLACE.time].label }), go: () => menu.show('track') }, { kind: 'driver', label: seat().name, note: 'Change driver', color: TEAM_COLOR[seat().team], tile: driverTile({ ...seat(), team: nice(seat().team) }), go: () => menu.show('driver') }] }), // on every page that starts a session
  how = () => { const R = ses.race, m = me(), k = m.car, worn = Math.round(Math.max(...k.w.map((w) => w.wear)) * 100), hurt = bodywork(k).filter(([, , v]) => v > 0).length; // beside the pause menu
    return { node: sessionTile(R.cars.length > 1 && !R.open ? `P${m.pos}` : PLACE.name, [...(R.laps && !R.open ? [['Lap', `${Math.min(R.laps, Math.max(1, m.lap + 1))} of ${R.laps}`]] : []), ['Last lap', clock(laps.last)], ['Best lap', clock(laps.best)], ['Tyres', `${COMPOUNDS[k.compound].name}, ${worn}% worn`], ['Damage', hurt ? `${hurt} ${hurt > 1 ? 'parts' : 'part'} hurt` : 'None'], ['Battery', `${Math.round((k.soc / CAR.ers.store) * 100)}%`]]) }; },
  mode = (label, to, note, o) => ({ label, note, shape: glyph(to), go: () => menu.show(to), ...o }), controlsPage = () => { settingsTab = 'controls'; menu.show('settings'); }, page = (label, to, note) => ({ label, note, go: () => menu.show(to) }), main = (label, fn, o = {}) => ({ label, go: fn, main: true, ...o });
const PRESET = [['10', 'Beginner'], ['30', 'Rookie'], ['50', 'Amateur'], ['70', 'Pro'], ['88', 'Expert'], ['100', 'Champion']], levelName = (v) => PRESET.reduce((a, p) => (+v >= +p[0] - 5 ? p : a))[1], lapFor = (v) => clock(levelTime(pace, +v));
const slide = (k, label, text, get = () => +S[k], set = (v) => { S[k] = String(v); save(); }) => ({ label, range: [0, 100], get, set, show: text }), word = (...w) => (v) => `${w[Math.min(w.length - 1, Math.floor((v / 100.01) * w.length))]}, ${v}`;
const AGGR = word('Polite', 'Fair', 'Pushy', 'Ruthless'), SLIPS = word('Hardly any', 'Some', 'Many', 'Lots'), aiRow = () => ({ label: 'AI drivers', note: `${levelName(S.level)}, level ${S.level}`, go: () => menu.show('ai') });
function adapt() { // after a race: move the AI's level part of the way to the player's, judged by best laps in the same race
  const R = ses.race; if (R.power?.fun) return; /* its car and its rockets say nothing about the other races */ const rival = Math.min(...R.cars.filter((c) => c.ai && c.best).map((c) => c.best)), mineBest = me().best; if (S.adapt !== '1' || !mineBest || !Number.isFinite(rival)) return; const was = +S.level, to = clampLevel(was + ((rival - mineBest) / pace.at(-1)[1] / SLOWEST) * 100 * 0.6); if (to === was) return; S.level = String(to); save(); ses.tuned = `AI level ${was} to ${to} for the next race.`; }
const clampLevel = (v) => Math.round(Math.min(100, Math.max(0, v)));
const matchPace = () => { S.level = String(levelOf(pace, ghost.best.lap * 1.002)); save(); hud.note(`AI level ${S.level}: laps of ${lapFor(S.level)}`); menu.refresh(); };
const gapText = (c, lead) => (c.finish == null ? (c.out ? 'Out' : 'Running') : c === lead ? clock(c.finish) : c.laps < lead.laps ? `+${lead.laps - c.laps} lap${lead.laps - c.laps > 1 ? 's' : ''}` : `+${(c.finish - lead.finish).toFixed(1)}`);
function table(rows) { const t = el('table', { className: rows.length > 16 ? 'long' : '' }); rows.forEach(([cls, ...cells], k) => { const r = el('tr', { className: cls }); for (const v of cells) r.append(el(k || cls ? 'td' : 'th', { textContent: v })); t.append(r); }); return t; }
const say = (msg) => { if (menu.open) menu.hint.textContent = msg; else hud.note(msg, 4); }; // the line under the menu while it is open
const waiting = () => (room ? room.people.filter((p) => p.id !== room.id && p.racing && !p.done) : []); // players who are still out there
const results = () => { const R = ses.race; return table([['', '', 'Driver', 'Team', 'Best lap', 'Time'], ...R.order.map((c, i) => [c === R.me ? 'me' : ' ', i + 1, c.name, nice(c.team), clock(c.best), gapText(c, R.order[0])])]); };
let showLook = null; let globe = null; // the Earth, made when the circuit page is first opened
const bestAt = (id) => { try { const g = JSON.parse(localStorage.getItem(`lights-out-ghost-${id}`)); return g ? clock(g.lap) : null; } catch { return null; } };
const circuits = (online = false) => ({ globe: circuitPage({ globe: (globe ??= new Globe(BASE)), base: BASE, best: bestAt, back: () => menu.back(), light: (id) => TIMES[PLACES[id].time].label, sub: online ? 'Everyone in the room moves together.' : `${Object.keys(ATLAS).length} circuits. The Earth is lit as it is right now.`,
  choose: (id) => { if (!online) return goTo(id, null, menu.stack.at(-2)); /* back to the page the choice was made from */ say(`Moving everyone to ${PLACES[id].name}`); room?.move(id); } }) });
const link = () => { const here = /^http/.test(location.protocol), b = here ? location.origin + location.pathname + location.hash : import.meta.env.VITE_SHARE_URL || '', [a, h] = b.split('#'); return `${a}?${Q.has('tabs') ? 'tabs&' : ''}track=${PLACE.id}&room=${room.code}${h ? '#' + h : ''}`; };
const comeBack = onlineReady() ? lastSeat() : null; let joinCode = cleanCode(comeBack?.code || Q.get('room') || ''), netMsg = '';
const goTo = (track, code, back) => { try { localStorage.setItem('lights-out-2', JSON.stringify({ ...S, track, time: track === S.track ? S.time : 'race' })); /* a new circuit starts at the time its race is really run */ } catch { /* the address carries it too */ } const q = new URLSearchParams(location.search); for (const k of ['track', 'go', 'room', 'menu']) q.delete(k); q.set('track', track); if (back) q.set('menu', back); if (code) q.set('room', code); location.search = q; };
let settingsTab = 'driving';
const STARTS = ['race', 'weekend', 'fun', 'hot', 'practice']; // the pages that start a session
const pages = {
  home: () => ({ title: 'Lights Out', hint: `Arrows or D-pad to move, Enter or A to select. Version ${VERSION}`, rows: [
    { cols: 2, cards: [mode('Race', 'race', `${S.laps} laps against ${S.opp === '1' ? '1 rival' : `${S.opp} rivals`}, ${levelName(S.level)}`, { main: true }), mode('Fun Mode', 'fun', 'Swap places, break wings, fire rockets'), mode('Grand Prix', 'weekend', 'Qualify, then race the full grid'), mode('Online', 'online', 'Race your friends'), mode('Hot lap', 'hot', ghost.best ? `Your best: ${clock(ghost.best.lap)}` : 'Chase your best lap'), mode('Practice', 'practice', 'No lights, no finish')] },
    where(), { cards: [{ label: 'Settings', small: true, go: () => menu.show('settings') }, { label: 'Controls', small: true, go: controlsPage }, { label: "What's new", small: true, go: () => menu.show('news') }] }] }),
  track: () => circuits(),
  race: () => ({ title: 'Race', sub: 'Five red lights, a standing start, and a pit stop if your tyres need it.', rows: [main('Start race', () => begin('race')), where(), head('Race'), row('laps'), row('opp'), aiRow(), row('grid'), row('power'), head('Car and light'), row('help'), row('tyre'), row('time')] }),
  fun: () => ({ title: 'Fun Mode', sub: 'The rules thrown out, in a car that is easy to drive: more grip, full driving help and hardly any damage. Drive through the glowing boxes and use what you get.', rows: [main('Start race', () => begin('race', { power: 2 })), onlineReady() ? { label: 'Play with friends', note: 'Opens a room in Fun Mode', go: () => joinRoom(newCode(), { made: true, cfg: { power: 2, catchUp: 1, ai: 6 } }) } : null, page('What the boxes give', 'items'), where(), head('Race'), row('laps'), row('opp'), aiRow(), row('grid'), head('Light'), row('time')] }),
  items: () => ({ wide: true, title: 'Fun Mode power-ups', sub: 'The further back you are, the wilder they get. A shield stops anything aimed at you.', side: table([['', 'Power-up', 'What it does'], ...Object.values(ITEMS).map((I) => [' ', I.name, I.tip])]), rows: [main('Done', () => menu.back())] }),
  weekend: () => ({ title: 'Grand Prix', sub: 'Qualifying in three knockout parts, then the race from where you qualified, against all 21 others.', rows: [main('Start qualifying', () => begin('quali')), where(), head('Race'), row('laps'), aiRow(), head('Car and light'), row('help'), row('tyre'), row('time')] }),
  quali: () => { // after each part
    const q = ses.opt.q, last = q.done || !q.through, all = last ? q.finish() : q.board, p = all.indexOf(q.me) + 1, race = () => begin('race', { grid: all });
    return { wide: true, title: last ? (p === 1 ? 'Pole position' : `You start P${p}`) : `Through to Q${q.seg + 2}`, sub: last ? (q.reached === 2 ? 'The grid is set.' : `Knocked out in Q${q.reached + 1}. The grid is set.`) : `P${p} in ${q.name}${q.me.time ? ` with ${clock(q.me.time)}` : ''}. The slowest six are out.`, side: table([['', '', 'Driver', 'Team', last ? 'Best time' : 'Time'], ...all.map((c, i) => [c.me ? 'me' : !last && i >= [16, 10][q.seg] ? 'gone' : ' ', i + 1, c.name, nice(c.team), clock(c.time)])]), rows: [last ? main('Start the race', race) : main(`Start Q${q.seg + 2}`, () => { q.next(); begin('quali', { q }); }), { label: 'Main menu', go: () => end() }] }; },
  hot: () => ({ title: 'Hot lap', sub: 'You join at speed, just before the line. Only clean laps count.', rows: [main('Start lap', () => begin('hot')), where(), head('Lap'), row('ghost'), row('help'), row('time'), { text: `Your best: ${ghost.best ? clock(ghost.best.lap) : 'not set yet'}.${pole ? ` The real 2026 pole: ${clock(pole.lap)}.` : ''}` }, ghost.best ? { label: 'Clear my best lap', go: () => { ghost.forget(); menu.refresh(); } } : null] }),
  practice: () => ({ title: 'Practice', sub: 'Drive as long as you like. Pit stops work here too.', rows: [main('Start driving', () => begin('practice')), where(), head('Session'), row('traffic'), aiRow(), row('help'), row('time')] }),
  ai: () => ({ title: 'AI drivers', sub: `At level 100 the best of them lap ${PLACE.name} about as fast as the real pole.`, rows: [{ label: 'Preset', values: PRESET, get: () => PRESET.reduce((a, p) => (+S.level >= +p[0] - 5 ? p : a))[0], set: (v) => { S.level = v; save(); }, after: () => menu.refresh() }, slide('level', 'Level', (v) => `${v}, laps of ${lapFor(v)}`), slide('aggr', 'Aggression', AGGR), slide('slips', 'Mistakes', SLIPS), row('spread'), row('adapt'), ghost.best && !T.wet ? { label: 'Match my best lap', note: clock(ghost.best.lap), go: matchPace } : { text: 'Set a clean hot lap here and you can match the AI to it.' }, main('Done', () => menu.back())] }),
  driver: () => { // the whole grid along the bottom, the car you're looking at above it
    const info = el('div', { className: 'who' }), start = S.driver; const paint = (d) => { const q = DRIVERS.indexOf(d) + 1; info.style.setProperty('--team', TEAM_COLOR[d.team]); info.replaceChildren(el('b', { textContent: d.number }), el('div', {}, el('h1', { textContent: d.name }), el('p', { textContent: nice(d.team) }), el('p', { className: 'sub', textContent: `Qualified ${q} of 22 at the real 2026 Abu Dhabi Grand Prix` }))); };
    paint(seat()); const cells = TEAMS.flatMap((t) => [DRIVERS.filter((d) => d.team === t)[0]]).concat(TEAMS.map((t) => DRIVERS.filter((d) => d.team === t)[1])).map((d) => ({ key: d.code, on: d.code === start, make: () => { const c = el('button', { type: 'button', className: 'seat' }, el('small', { textContent: d.number }), el('b', { textContent: d.code }), el('span', { textContent: nice(d.team) })); c.style.setProperty('--team', TEAM_COLOR[d.team]); return c; }, focus: () => { paint(d); setTeam(d.team); }, pick: () => { setOpt('driver', d.code); menu.back(); } }));
    return { grid: { cols: TEAMS.length, cells }, top: info, title: 'Choose your driver', hint: 'Move to look at a car. Enter or A picks that driver, Esc or B goes back.' }; },
  settings: () => {
    const pad = [...(navigator.getGamepads?.() || [])].find((p) => p?.connected), tab = {
      driving: () => ['help', 'tc', 'steer', 'abs', 'autoGears', 'autoAero', 'line', 'autoPit'].map(row),
      picture: () => ['quality', 'time', 'weather', 'blur', 'view', 'rear', 'pillar'].map(row),
      sound: () => [row('vol'), row('rumble'), { ...row('music'), after: () => menu.refresh() }, ...(S.music === 'off' ? [] : [{ label: 'Play or pause music', go: music.toggle }, { label: 'Next song', go: music.next }, { label: 'Previous song', go: music.previous }])],
      controls: () => [{ text: pad ? `${input.nameOf(pad)} connected.` : 'No controller found. Plug one in and press a button on it.' }, page('Keyboard', 'keyboard', 'See and change the keys'), page('Controller', 'gamepad', 'Test and change the buttons'), pad && pad.mapping !== 'standard' ? main('Set up my wheel', () => input.startCalibration((m) => { menu.box.querySelector('.info').textContent = m; }, () => hud.note('Wheel ready'))) : null],
    };
    return { title: 'Settings', tabs: { list: [['driving', 'Driving'], ['picture', 'Picture'], ['sound', 'Sound'], ['controls', 'Controls']], on: settingsTab, pick: (t) => { settingsTab = t; } }, rows: tab[settingsTab]() }; },
  news: () => { const n = NEWS[0]; seen(); return { title: n.title, sub: `What's new in version ${n.version}`, pop: true, rows: [{ node: el('ul', { className: 'news' }, ...n.items.map(([h, t]) => el('li', {}, el('b', { textContent: h }), el('span', { textContent: t })))) }, main('Got it', () => menu.back())], hint: 'Enter or A closes this.' }; },
  gamepad: () => controller(input,menu,row('rumble')),
  keyboard: () => keyboard(input,menu),
  pause: () => { const net = ses?.kind === 'online'; return { hint: net ? 'Enter or A selects. Esc or B goes back to driving.' : 'Enter or A selects. Esc or B resumes.', title: net ? 'Race menu' : 'Paused', sub: net ? 'The race carries on while this is open.' : '', rows: [main(net ? 'Back to driving' : 'Resume', closeMenu), net ? null : ses?.kind === 'quali' ? { label: `End ${ses.opt.q.name} now`, go: endPart } : { label: 'Restart', go: () => begin(ses.kind, ses.opt) }, page('Settings', 'settings'), { label: 'Controls', go: controlsPage }, { label: net ? 'Leave race' : 'Main menu', go: () => end() }, ses ? how() : null] }; },
  results: () => { const c = me(); return { wide: true, title: c.out ? 'Retired' : `You finished P${c.pos}`, sub: [c.best ? `Best lap ${clock(c.best)}.` : '', c.penalty ? `${c.penalty} seconds of penalties added.` : '', ses.tuned || '', ses.scored ? `${ses.scored} points.` : ''].join(' ').trim(), side: results(), rows: ses.kind === 'online' ? [room?.isHost && !waiting().length ? main('Race again', () => { end(); startOnline(); }) : null, { label: 'Back to room', main: !room?.isHost || !!waiting().length, go: () => end() }, !room?.isHost ? { text: 'The next race starts for you too when the host starts it.' } : waiting().length ? { text: `Still racing: ${waiting().map((p) => p.name).join(', ')}.` } : null] : [main('Race again', () => begin('race', ses.opt)), { label: 'Main menu', go: () => end() }] }; },
  online: () => ({ title: 'Online', sub: onlineReady() ? `Open a room at ${PLACE.name}, send the link to your friends, and race. Joining takes you to the room's circuit.` : 'Online play is not set up in this build.', rows: !onlineReady() ? [main('Back', () => menu.back())] : [{ input: (v) => setOpt('name', v), label: 'Your name', value: S.name, placeholder: 'You', max: 14 }, driverRow(), main('Create a room', () => joinRoom(newCode(), { made: true })), { input: (v, i) => { joinCode = i.value = cleanCode(v); }, enter: () => joinRoom(joinCode), label: 'Room code', value: joinCode, max: 5, placeholder: 'ABCDE' }, { label: 'Join room', go: () => joinRoom(joinCode) }, netMsg ? { text: netMsg } : null] }),
  room: () => {
    if (!room) return { title: 'Online', rows: [main('Back', () => menu.back())] }; const P = room.people, host = room.isHost, wait = waiting(), G = room.cfg, open = room.status === 'open', alone = open && P.length === 1 && !room.made, points = P.some((p) => p.pts), off = (v) => ['off', 'on', 'on Fun Mode'][v];
    const state = (p) => (p.racing ? (p.done ? 'Finished' : 'Racing') : p.id === room.host ? 'Host' : 'Ready');
    return { title: `Room ${room.code}`, sideFirst: true, sub: { open: `${PLACE.name}. ${P.length} of ${SEATS} players here`, connecting: 'Connecting' }[room.status] || 'Connection lost. Trying again.', side: table([['', 'Driver', 'Car', points ? 'Points' : '', points ? 'Wins' : '', ''], ...[...P].sort((a, b) => b.pts - a.pts).map((p) => [p.id === room.id ? 'me' : ' ', p.name, nice(p.team), points ? p.pts : '', points ? p.wins : '', state(p)])]), rows: [
      alone ? { text: `Nobody else is in room ${room.code} yet. If you expected somebody, check the code, and that you all have the same version of the game.` } : null, room.old ? { text: 'Players here have different versions of the game. Everyone should reload the page, or update the app, before racing.' } : null, P.length > SEATS ? { text: `Only the first ${SEATS} players can race.` } : null,
      host ? main('Start race', startOnline, { off: !open || wait.length > 0, note: wait.length ? `Waiting for ${wait.map((p) => p.name).join(', ')}` : '' }) : { text: wait.length ? 'A race is under way. You are in the next one.' : `The host starts the race. ${G.laps} laps, ${G.ai || 'no'} AI cars, power-ups ${off(G.power)}.` }, host && open && wait.length ? { label: 'Start without waiting', note: 'Ends their race', go: startOnline } : null,
      { label: 'Copy invite link', go: async () => { try { await navigator.clipboard.writeText(link()); say('Link copied'); } catch { say(link()); } } },
      host ? { label: 'Race settings', note: `${G.laps} laps, ${G.ai || 'no'} AI cars, power-ups ${off(G.power)}`, go: () => menu.show('rules') } : null, host ? { label: 'Circuit', note: PLACE.name, off: wait.length > 0, go: () => menu.show('moveroom') } : null, driverRow(), { label: 'Leave room', go: () => menu.back() }] };
  },
  rules: () => { const G = room?.cfg, cfg = (label, k, values, o = {}) => ({ label, values, get: () => G[k], set: (v) => room?.setCfg({ [k]: v }), ...o }); if (!G) return { title: 'Race settings', rows: [main('Back', () => menu.back())] };
    return { title: 'Race settings', sub: G.power === 2 ? 'Fun Mode: swap places with the leader, break wings, drop oil. Everybody\'s car is easy to drive.' : G.power ? 'Drive through the glowing boxes to pick up a power-up. None of them make your car harder to drive.' : 'A plain race, without power-ups.', rows: [cfg('Laps', 'laps', OPTS.laps[1].map(([v, n]) => [+v, n])), cfg('Power-ups', 'power', [[1, 'On'], [2, 'Fun Mode'], [0, 'Off']], { after: () => menu.refresh() }), cfg('Help for players behind', 'catchUp', [[0, 'Off'], [1, 'On']]), cfg('Starting order', 'grid', [['random', 'Random'], ['points', 'Leader at the back']]), cfg('Contact between cars', 'contact', [[1, 'On'], [0, 'Off']]), cfg('AI cars', 'ai', [[0, 'None'], [3, '3'], [6, '6'], [10, '10'], [14, '14']], { after: () => menu.refresh() }), G.ai ? slide('', 'AI level', (v) => `${v}, laps of ${lapFor(v)}`, () => G.level, (v) => room.setCfg({ level: v })) : null, G.ai ? slide('', 'AI aggression', AGGR, () => G.aggr, (v) => room.setCfg({ aggr: v })) : null, main('Done', () => menu.back())] };
  },
  moveroom: () => circuits(true),
};
const menu = new Menu(Object.fromEntries(Object.entries(pages).map(([k, make]) => [k, { make, leave: k === 'room' ? () => { leaveRoom(); } : k === 'driver' ? () => { setTeam(seat().team); } : null }])));
// ---------- the player's own music: Spotify or Apple Music in the Mac app, or songs from this computer
const music = createMusicPlayer(), musicCard = createMusicCard({ player: music, onSource: (v) => setOpt('music', v), onToast: (msg) => say(msg) });
OPTS.music = ['Music from', [...music.available.map((k) => [k, MUSIC_SOURCES[k].label]), ['off', 'Off']]];
const playing = () => ['ready', 'silent'].includes(music.state.status), placeMusic = () => { musicCard.moveTo(menu.open ? menu.dlg : document.body); musicCard.element.classList.toggle('driving', !menu.open); musicCard.element.hidden = !menu.open && (!hud.shown || !playing()); };
music.select(S.music);
menu.onRoot = () => { if (menu.page === 'room') { leaveRoom(); menu.show('home', { root: true }); } else if (ses) { if (menu.page === 'results' || menu.page === 'quali') end(); else closeMenu(); } }; menu.onMove = () => sound.start();
function openMenu(to) { paused = input.locked = true; input.release(); hud.visible(false); menu.show(to, { root: true }); }
function closeMenu() { paused = input.locked = false; input.release(); if (menu.open) menu.close(); hud.visible(true); }
addEventListener('pointerdown', () => sound.start()); addEventListener('keydown', () => sound.start());
input.onPad = (on, name, setup) => { hud.note(on ? `${name} connected${setup ? '. Set it up under Controls' : ''}` : `${name} disconnected`); if (!on && ses && !paused && ses.kind !== 'online') openMenu('pause'); if (menu.open && ['settings','gamepad'].includes(menu.page)) menu.refresh(); };

// ---------- online
const SAY = ['Good race!', 'Sorry!', 'Watch out!', 'See you later!'], POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
function joinRoom(code, { made = false, seat: back = null, cfg = null } = {}) {
  if (code.length !== 5) { netMsg = 'A room code has 5 letters or numbers.'; return menu.refresh(); } netMsg = ''; leaveRoom(); sound.start(); let drawn = ''; const again = () => { if (!menu.open || (menu.page !== 'room' && !(menu.page === 'results' && ses?.kind === 'online'))) return; const now = JSON.stringify([room?.people, room?.cfg, room?.status]); if (now === drawn) return; drawn = now; menu.refresh(); };
  room = new Room(code, { name: myName(), team: seat().team }, { members: again, config: again, status: again, start: (d) => { if (d.grid.some((g) => g.id === room.id && !g.ai)) beginWhenFree(d); }, left: (c) => hud.news(c, 'left the race'), taken: () => {}, event: told, move: (place) => { say(`The room is at ${PLACES[place]?.name || 'another circuit'}. Going there`); if (PLACES[place]) goTo(place, code); } }, back); if (cfg) room.setCfg(cfg); room.made = made || !!back; menu.show('room', { root: !!back });
}
function beginWhenFree(d, n = 0) { if (!starting) begin('online', { start: d }); else if (n < 40) setTimeout(() => beginWhenFree(d, n + 1), 250); } // another session was still loading
function leaveRoom() { room?.close(); room = null; }
function told(e, from) { // one-off news from another player
  if (e.k === 'say') { const p = room.people.find((q) => q.id === from); if (p && SAY[e.m]) { hud.news(p, SAY[e.m], true); sound.beep(980, 0.07, 0.06); } } else if (ses?.kind === 'online') ses.race.power?.got(e);
}
function startOnline() { // the host draws the grid: AI in front, players behind
  const P = room.people.slice(0, SEATS), used = new Set(P.map((p) => p.team)), seats = [...DRIVERS.filter((d) => !used.has(d.team)), ...DRIVERS.filter((d) => used.has(d.team))], G = room.cfg;
  const bots = seats.slice(0, G.ai).map((d, i) => ({ id: room.id, ai: 1, name: d.name, code: d.code, team: d.team, skill: fieldSkill(pace, G.level, i), aggression: G.aggr / 100, mistakes: 0.3 })), people = P.map((p) => ({ id: p.id, name: p.name, team: p.team, o: Math.random() + (G.grid === 'points' ? p.pts : 0) })).sort((a, b) => a.o - b.o).map(({ o, ...p }) => p);
  begin('online', { start: room.start([...bots, ...people], S.weather === 'rain') });
}
function rightTime(R) { // the race clock follows the room's, so a computer that stalled still gets the right finish time
  const d = ses.opt.start, want = room.now() - d.at - 5 - d.hold; if ((R.state === 'race' || R.state === 'done') && want > 0 && Math.abs(want - R.t) > 0.3) R.t = want;
}
function duels(R) { // who passed whom, among the players
  const c = me(), was = (ses.duel ||= new Map()); if (R.state !== 'race' || R.t < 8) return; for (const o of R.cars) { if (o === c || !o.owner || o.bot || o.out || c.out || o.finish != null || c.finish != null) continue; const gap = o.prog - c.prog, w = was.get(o), side = Math.abs(gap) < 6 ? w : gap > 0 ? 1 : -1; if (w && side !== w) hud.news(o, side > 0 ? 'passed you' : 'is behind you now'); was.set(o, side); }
}

// ---------- playing
function endPart() { const q = ses.opt.q; q.close(); q.reached = q.seg; ses.over = 0; openMenu('quali'); }
$('mirrorToggle').onclick = e => { act('rear'); e.currentTarget.blur(); };
function act(a) {
  const song = { songPlay: music.toggle, songNext: music.next, songBack: music.previous }[a]; if (song) return S.music === 'off' ? hud.note('Choose your music in the menu first', 2) : song();
  if (a === 'mute') { sound.muted = !sound.muted; return hud.note(sound.muted ? 'Sound off' : 'Sound on'); } if (a === 'menu') return paused ? closeMenu() : openMenu('pause'); if (paused || !ses) return; const c = me(), k = c.car;
  if (a === 'use' || (a === 'up' && k.assists.autoGears && ses.race.power?.items)) { ses.race.power?.use(c); return; } if (a.startsWith('say')) { if (ses.kind !== 'online' || ses.t - (ses.said || -9) < 1.2) return; ses.said = ses.t; const m = +a[3]; room?.tell({ k: 'say', m }); return hud.news({ name: 'You', team: c.team }, SAY[m], true); }
  if (a === 'up' || a === 'down') ctl[a] = !k.assists.autoGears; else if (a === 'aero') ctl.aero = !ctl.aero; else if (a === 'hud') hud.toggle(); else if (a === 'camera') { const n = cams.next(); setOpt('view', cams.mode); hud.note(n, 1); }
  else if (a === 'reset') { if (ses.kind === 'hot') begin('hot'); else if (ses.race.state === 'race' && !c.visit?.stationary) { ses.race.recover(c); laps.prev = null; laps.valid = false; cams.yaw = null; } }
  else if (a === 'tyre') { const l = tyresFor(T.wet); c.nextTyre = l[(l.indexOf(c.nextTyre) + 1) % l.length]; hud.note(`Next tyres: ${COMPOUNDS[c.nextTyre].name}`); }
  else if (a === 'pit') { if (c.visit) return; c.wantPit = !c.wantPit; hud.note(!c.wantPit ? 'Pit stop cancelled' : c.auto ? `Pit stop at the end of this lap, ${COMPOUNDS[c.nextTyre].name.toLowerCase()} tyres` : `Crew ready. The pit entry is on the ${lane.onRight ? 'right' : 'left'}`, 3); }
  else if (OPTS[a]) { const v = OPTS[a][1].map(([q]) => q); setOpt(a, v[(v.indexOf(S[a]) + 1) % v.length], true); }
}
function heard(e) { // what the race just told us
  const R = ses.race, c = e.c, my = c && c === R.me;
  if (e.type === 'light') { if (e.n) { hud.lights(e.n); sound.beep(440, 0.16, 0.14); } }
  else if (e.type === 'go') { hud.lights(0); sound.beep(880, 0.4, 0.12); ses.goT = 1.2; laps.standing(me().car); }
  else if (e.type === 'penalty') { if (my) { sound.warn(); hud.note(`${e.secs} second penalty for ${e.why}`, 4); } else if (e.why.startsWith('hitting')) hud.note(`${c.name}: ${e.secs} second penalty for ${e.why === `hitting ${R.me?.name}` ? 'hitting you' : e.why}`, 3); }
  else if (e.type === 'limits' && my) { sound.warn(); hud.note(`Track limits: warning ${e.n} of ${WARNINGS}`, 3); }
  else if (e.type === 'jump' && my) hud.note('Jump start: 5 seconds added', 4); else if (e.type === 'speeding' && my) hud.note('Speeding in the pit lane: 5 seconds added', 4);
  else if (e.type === 'pitin' && my) { hud.note('Pit lane: 80 km/h', 2.5); c.wantPit = false; } else if (e.type === 'fitted' && my) sound.clank(0, 0.5); else if (e.type === 'pitgo' && my) { const best = +(localStorage.getItem('lo-stop') || 99), t = +e.time.toFixed(2); if (t < best) localStorage.setItem('lo-stop', t); hud.note(`Stop: ${t.toFixed(1)} seconds${best < 99 && t < best ? ', your fastest yet' : ''}`, 3); sound.clank(); laps.valid = false; }
  else if (e.type === 'got') { if (my) sound.chime(); }
  else if (e.type === 'used') { if (my) { if (e.item === 'boost' || e.item === 'rocket') sound.whoosh(); else sound.beep(760, 0.12, 0.1); if (e.item === 'flip') hud.note('Upside down: first becomes last', 2.2); else if (e.to?.length) hud.note(`${ITEMS[e.item].name} sent to ${e.to.length > 1 ? 'everyone ahead' : e.to[0].name}`, 2); } else if (person(c) || e.to?.some(person)) hud.news(c, e.item === 'flip' ? 'is turning the race upside down' : e.to?.length ? `used ${ITEMS[e.item].name.toLowerCase()} on ${e.to.length > 1 ? 'everyone ahead' : e.to[0] === R.me ? 'you' : e.to[0].name}` : e.item === 'foam' ? 'dropped foam' : e.item === 'oil' ? 'dropped oil' : `used ${ITEMS[e.item].name.toLowerCase()}`); }
  else if (e.type === 'warn' && my) { sound.warn(); hud.note(`${e.item === 'flip' ? 'The order is about to turn over' : `${ITEMS[e.item].name} coming from ${e.by.name}`}${c.fx.shield > 0 ? '. Your shield is up' : c.item === 'shield' ? '. Use your shield' : ''}`, 1.6); }
  else if (e.type === 'struck') { if (my) { sound.chime(false); hud.note(STRUCK[e.item] || `${ITEMS[e.item].name}. Power back in ${Math.round(ITEMS[e.item].secs)} seconds`, 2.2); } else if (e.by === R.me) hud.news(c, { foam: 'hit your foam', oil: 'hit your oil', wreck: 'lost the front wing' }[e.item] || 'is slowed down'); }
  else if (e.type === 'traded') { boosts.flash(c); boosts.flash(e.by); if (my || e.by === R.me) { sound.whoosh(); cams.yaw = null; laps.prev = null; laps.valid = false; hud.note(`You swapped places with ${(my ? e.by : c).name}`, 2.5); } else if (person(c) || person(e.by)) hud.news(e.by, `swapped places with ${c.name}`); }
  else if (e.type === 'blocked') { if (my) { sound.clank(); hud.note('Your shield stopped it', 2); } else if (e.by === R.me) hud.news(c, 'blocked it with a shield'); }
  else if (e.type === 'retired') { if (my) room?.done(); hud.note(`${c.name} is out`, 2.5); } else if (e.type === 'lap' && my && !R.open && c.finish == null) hud.note(`${R.laps - c.lap === 1 ? 'Last lap. ' : ''}${clock(e.time)}`, 3);
  else if (e.type === 'finish' && my) { hud.note(`Finished P${c.pos}`, 5); ses.over = 4.5; if (ses.kind === 'race') adapt(); else if (ses.kind === 'online') room?.done(); } else if (e.type === 'late') { hud.note('Out of time', 5); ses.over = 3; room?.done(); } else if (e.type === 'finish' && person(c)) hud.news(c, 'finished'); if (e.type === 'flag' && !my) hud.note(`${c.name} wins. Finish within ${LATE / 60} minutes`, 4);
}
const STRUCK = { foam: 'Foam on the road. Slowing down', oil: 'Oil! Hold it straight', wreck: `Front wing gone. A new one in ${ITEMS.wreck.secs} seconds` };
const person = (c) => !!c && (c === me() || (!!c.owner && !c.bot));
function powerSlot(R, c) { // what you hold, or what is working on you
  const p = R.power, f = c.fx; if (!p?.items) return hud.power(null); if (f.hold > 0) return hud.power({ item: 'cut', name: 'Slowed down', tip: 'Brakes and steering work as normal', color: '#ff8a1f', fill: f.hold / 3, hurt: true });
  if (f.broken > 0 && !c.item) return hud.power({ item: 'wreck', name: 'No front wing', tip: 'Brake early. A new one is coming', color: ITEMS.wreck.color, fill: f.broken / ITEMS.wreck.secs, hurt: true });
  const on = ['rocket', 'ram', 'boost', 'grip', 'shield'].find((k) => f[k] > 0), key = input.device === 'gamepad' || input.device === 'wheel' ? (c.car.assists.autoGears ? (input.device === 'wheel' ? 'Shift up' : binding(input,'up')) : binding(input,'use')) : binding(input,'use');
  if (c.item) { const I = ITEMS[c.item]; return hud.power({ item: c.item, name: I.name, tip: I.tip, color: I.color, key, fill: on ? f[on] / ITEMS[on].secs : 0 }); } if (on) return hud.power({ item: on, name: ITEMS[on].name, tip: 'Working now', color: ITEMS[on].color, fill: f[on] / ITEMS[on].secs }); hud.power({ item: null, name: 'No power-up', tip: 'Drive through a box', fill: 0 });
}
const CORNER = ['front left', 'front right', 'rear left', 'rear right'];
function pitInfo(c) { // the panel at the bottom while pitting
  const v = c.visit, k = c.car; if (!v) return hud.stop(c.wantPit ? `Pit stop this lap, ${COMPOUNDS[c.nextTyre || (T.wet ? 'I' : 'M')].name.toLowerCase()} tyres` : null);
  const next = COMPOUNDS[v.next], at = (q) => (v.held(q) ? 2 : v.corner(q) >= STOP.gunOn ? 3 : v.corner(q) >= STOP.gunOff ? 1 : 0);
  if (v.stationary) { hud.stop(v.service < v.extra ? 'New front wing' : [0, 1, 2, 3].some((q) => v.held(q)) ? `Wheel nut stuck, ${CORNER[v.stuck.k]}` : next.name + ' tyres', v.service, [0, 1, 2, 3].map(at), next.color); if (v.progress > STOP.up && !v.up) { v.up = true; sound.clank(); } }
  else if (k.inPit) hud.stop(v.phase === 'in' ? `Your box: ${Math.max(0, Math.round(v.s - k.loc.s))} m, ${next.name.toLowerCase()} tyres` : c.auto && v.phase === 'out' && k.loc.s > lane.leave - 220 ? 'You drive from the end of the pit lane' : 'Pit exit'); else hud.stop('Pit lane');
}
function simulate(dt) {
  input.update(dt, car().kmh, Math.max(...car().w.slice(2).map((w) => (w.kappa > 0 ? w.slip : 0)))); if (menu.page === 'gamepad') menu.box.querySelector('.padView')?.paint(navigator.getGamepads?.()[input.active]);
  for (const a of input.take()) act(a); for (const n of input.takeNav()) { sound.start(); if (n !== 'start') menu.nav(n); else if (ses && menu.page !== 'results' && menu.page !== 'quali') closeMenu(); }
  input.rumble(dt, car(), !!ses && !paused); if (!ses || (paused && ses.kind !== 'online')) return; const R = ses.race, c = me(), k = c.car; ses.t += dt; if (ctl.brake > 0.05) ctl.aero = false; // the wings close when you brake
  if (R.state === 'grid') { if (ses.kind === 'online') { const late = room ? room.now() - ses.opt.start.at : 0; if (late >= 0) { R.startLights(ses.opt.start.hold); R.lightT = late; } } else if (ses.t > 3.4) R.startLights(); if (R.state === 'lights') { cams.yaw = null; hud.lights(0); } }
  if (ses.kind === 'online') { if ((paused || document.visibilityState !== 'visible') && k.speed < 25) c.ghosted = Math.max(c.ghosted || 0, 0.5); hud.net = room?.status !== 'open' ? 'reconnecting' : room.rtt == null ? '' : `${Math.round(room.rtt * 1000)} ms`; } else hud.net = ''; if (room && ses.kind === 'online') { rightTime(R); duels(R); } R.update(dt, paused || document.visibilityState !== 'visible' ? still : ctl); if (room && ses.kind === 'online') room.step(dt); for (const e of R.events.splice(0)) heard(e); if (ses.goT > 0 && (ses.goT -= dt) <= 0) hud.lights(-1); powerSlot(R, c);
  const from = laps.start, done = laps.update(k);
  if (done) { const best = !R.power && ghost.finish(laps.last, laps.lastValid); /* a lap with a push from a power-up is no record */ if (ses.kind === 'quali') { const q = ses.opt.q, before = q.me.time, end_ = q.lap(laps.last, laps.lastValid); hud.note(laps.lastValid ? `${clock(laps.last)}, ${before != null && laps.last >= before ? 'no improvement, ' : ''}P${q.place()}` : `${clock(laps.last)} deleted for track limits`, 4); if (end_) { ses.over = 3.5; R.takeWheel(c, 0.85); } } else if (R.open) hud.note(`${best ? 'Best lap' : 'Lap'} ${clock(laps.last)}${laps.lastValid ? '' : ', track limits'}`, 4); } if (laps.start !== from) ghost.begin(); ghost.sample(k, laps.time); pitInfo(c); if (ses.kind === 'quali' && !ses.over) { const top = ses.opt.q.update(dt)[0]; if (top && hud.noteT <= 0) hud.note(`${top.name} goes fastest: ${clock(top.time)}`, 2); }
  if (k.wrecked && !c.out) hud.note(`Car wrecked. Press ${binding(input,'reset')}`, 1); else if (k.hit > 4 && k.damage > 0.02) hud.note(k.parts.front === 1 ? 'Front wing lost · Pit for repairs' : 'Damage · Check bodywork', 2); else if (R.state === 'race' && R.t > 4 && k.speed < 1 && !k.onTrack && !k.inPit) hud.note(`Press ${binding(input,'reset')} to get back on track`, 1);
  if (ses.over > 0 && (ses.over -= dt) <= 0) { if (ses.kind === 'quali') endPart(); else { if (ses.kind === 'online' && !ses.scored && c.finish != null && room) { ses.scored = POINTS[c.pos - 1] || 0; if (R.cars.filter(person).length > 1) room.score(ses.scored, c.pos === 1); } openMenu('results'); } } else if (menu.open && menu.page === 'results' && (ses.redraw = (ses.redraw || 0) + dt) > 1) { ses.redraw = 0; menu.refresh(); }
}
const jackOf = (p) => (p > 0.05 && p < STOP.down - 0.08 ? 0.07 : 0), right = new THREE.Vector3(), rel = new THREE.Vector3(), frozen = () => paused && ses?.kind !== 'online';
function pose(dt) {
  if (!ses) return model.userData.update(show, dt, time); const R = ses.race, run = frozen() ? 0 : dt;
  for (const c of R.cars) { if (c.out) c.outT = (c.outT || 0) + run; c.model.visible = !(c.outT > 6) || c === me(); if (c.model.visible) c.model.userData.update(c.car, run, time, jackOf(c.visit ? c.visit.progress : c.progress ?? -1)); }
  if (ghostModel) { ghostModel.visible = (ses.kind === 'hot' || ses.kind === 'quali') && laps.time != null && ghost.pose(ghostCar, laps.time, run); if (ghostModel.visible) { ghostModel.userData.update(ghostCar, run, time); ghostGlass.opacity = 0.3 * Math.min(1, Math.max(0.12, (ghostModel.position.distanceTo(model.position) - 2) / 12)); } }
}
function look(dt) {
  if (!ses) { const look = menu.page === 'driver' ? [7.4, 1.25, 0, 0.55] : innerWidth < 900 ? [8, 1.6, 0, 0] : menu.beside.childElementCount && innerWidth > 1120 ? [10.6, 1.7, 0.75, 0] : [8, 1.6, 1.35, 0]; /* the car stands where the panels leave room, and glides there */ showLook = showLook ? showLook.map((v, i) => v + (look[i] - v) * Math.min(1, dt * 5)) : look; const [wide, high, side, drop] = showLook; return cams.orbit(dt, model, { wide, high, side, drop }); } if (me().finish != null) return cams.tv(dt, car(), model); if (ses.race.state === 'grid') return cams.orbit(dt, model, { wide: 7.5, high: 2.2, spin: 0.45 });
  const pv = ses ? me()?.visit : null; cams.side = lane.right; cams.stopped = !!pv?.stationary && pv.progress < STOP.down - 0.28; cams.behind = input.lookBack; cams.update(frozen() ? 0 : dt, car(), model);
}
function noise(dt) { // the four nearest cars are heard too
  const k = car(), live = !!ses && !frozen(), list = [], tv = cams.mode === 'tv' ? 0 : 1;
  if (live) { right.setFromMatrixColumn(camera.matrixWorld, 0); for (const c of ses.race.cars) { if (c === me() || c.out) continue; const q = c.car; rel.set(q.x - camera.position.x, q.z - camera.position.y, -q.y - camera.position.z); const dist = rel.length(); if (dist > 260) continue; rel.divideScalar(dist || 1); const vx = Math.cos(q.hd) * q.u - Math.cos(k.hd) * k.u * tv, vz = Math.sin(k.hd) * k.u * tv - Math.sin(q.hd) * q.u; list.push({ car: q, dist, pan: rel.dot(right), closing: -(rel.x * vx + rel.z * vz) }); } list.sort((a, b) => a.dist - b.dist); }
  const under = k.inPit && k.loc.i > lane.cover[0] && k.loc.i < lane.cover[1] ? 1 : 0, s = k.lapS; sound.update(dt, k, list, cams.mode, { running: live, tunnel: under, crowd: s < 600 || s > T.length - 500 ? 0.8 : 0.25 });
}

// ---------- frame loop
let last = 0, time = 0, frames = 0, since = 0, fps = 0, calm = 0;
const hot = Array.from({ length: 4 }, () => ({ p: new THREE.Vector3(), size: 0, d: 0 }));
function hotAir(cars) { // the exhausts of the nearest running cars
  if (!cars.length) return []; const l = cars.filter((c) => c.model?.visible && !c.out).map((c) => [c, c.model.position.distanceToSquared(camera.position)]).sort((a, b) => a[1] - b[1]).slice(0, 4);
  return l.map(([c], i) => { const h = hot[i], k = c.car; h.p.set(-3.1, 0.9, 0).applyQuaternion(c.model.quaternion).add(c.model.position); h.size = 0.55 + 0.25 * Math.min(1, k.throttle ?? 1); return h; });
}
function draw(dt) {
  if (menu.open && menu.move && globe) { const page = menu.globe, was = renderer.toneMappingExposure; globe.update(dt, page.shift()); page.frame(); renderer.toneMappingExposure = 1; lens.still(globe.scene, globe.camera, dt, 0.12); renderer.toneMappingExposure = was; return; }
  pose(dt); look(dt); const p = model.position, lit = ses ? ses.race.lights : 0, cars = ses ? ses.race.cars : [], run = frozen() ? 0 : dt; wheelSpin.value = ses ? Math.min(1, car().speed / 35) : 0; sky.follow(p, camera, T.inTunnel(car().lapS)); sky.layShade(pool.map((q) => q.model).filter(Boolean)); sky.shelter(T.inTunnel(car().lapS) ? 1 : 0, dt); circuit.flood.uNight.value = sky.night; circuit.lampGlow.emissiveIntensity = 5 * sky.night; circuit.masts.visible = !!PLACE.masts || sky.night > 0; lens.strength = sky.bloom; lens.air = sky.air; lens.key = sky.key; lens.grade(sky.grade); const R = ses?.race, live = R && R.state === 'race'; circuit.panels.update(time, live && R.t > 15 ? cars.filter((c) => !c.out && !c.car.inPit && c.finish == null && c.car.speed < 14).map((c) => c.car.lapS) : [], live && !R.open && R.t < 8); circuit.startLights?.forEach((m, i) => { m.emissiveIntensity = i < lit ? 7 : 0; });
  boosts.update(run, time, cars, ses ? me() : null, !!ses && inCar(cams.mode) && !cams.behind && me().finish == null, sky.night); if (ses?.kind === 'online') nameTags(cars); fx.update(run, cars, sky.night, camera, wet.on); pits.garaged = !!ses && ses.kind !== 'race' && ses.kind !== 'online'; pits.update(run, time, sky.night, cars, me(), camera); const zoom = Math.min(1, Math.tan((camera.fov * Math.PI) / 360) / 0.45); around.update(time, sky.night, camera.position, p, zoom); wild?.update(time, camera, p, zoom); if (aid.visible) aid.userData.update(car().lapS, car().speed); const on = !!ses && (inCar(cams.mode) || cams.mode === 'tcam'), in_ = on && inCar(cams.mode) && !cams.behind && ses.race.state !== 'grid' && me().finish == null; cockpit.attach(model); model.userData.driver.visible = !in_; model.userData.seen(inCar(cams.mode)); const others = pool.filter((q) => q.model?.visible && q.model !== model).map((q) => [q.model, q.model.position.distanceTo(camera.position)]), trim = (k) => { for (const [m, d] of others) m.userData.trim(d * zoom * k); }; const near_ = wet.on ? 1.6 : 1; trim(near_ * 2.5); /* the small picture in the mirrors needs fewer small parts, and mist hides them sooner */ cockpit.clear(in_ && S.pillar !== 'solid'); SEAT.uSeat.value = in_ ? 1 : 0; SEAT.uDrops.value = wet.on ? 1 : 0; SEAT.uGlow.value = sky.grade.glow; SEAT.uDark.value = sky.grade.dark; SEAT.uDropT.value = time; SEAT.uSheen.value.fromArray(sky.grade.sheen); SEAT.uRev.value = Math.min(1, Math.max(0, (car().rpm - 9000) / 3000)); const busy = cockpit.update(dt, on, car(), laps, ses?.race.open ? ghost.delta(car(), laps.time) : null, [aid, ...(wild?.unseen ?? []), ...(ghostModel ? [ghostModel] : [])], wet.on); lens.heat = wet.on ? [] : hotAir(cars); trim(wet.on ? 4 : near_); wet.before(run, camera, model, lens.w, lens.h, [aid, fx.marks.m, ...(wild?.unseen ?? []), ...others.filter((q) => q[1] > WET_SIGHT).map((q) => q[0])], sky.night, T.inTunnel(car().lapS), busy); if (wet.on) trim(near_); wet.veil(camera, sky.night); lens.render(run); wet.after();
  const label = binding(input,'rear') + (S.rear === '1' ? ' · Hide mirror' : ' · Show mirror');
  if ($('mirrorToggle').textContent !== label) $('mirrorToggle').textContent = label;
  const rear = S.rear === '1' && !!ses && !cams.behind && hud.shown; $('hud').classList.toggle('rear', rear); rearView.render(rear, model, [model, aid, ...(wild?.unseen ?? []), ...(ghostModel ? [ghostModel] : [])], S.quality === 'high' && fps > 57 ? 1 : 2); // the mirror is a second picture of the whole track
}
const tagAt = new THREE.Vector3();
function nameTags(cars) { // over the other players' cars, not the AI's
  const list = []; if (hud.shown) for (const c of cars) { if (c === me() || !person(c) || c.out || !c.model?.visible) continue; tagAt.copy(c.model.position); tagAt.y += 1.75; const d = tagAt.distanceTo(camera.position); if (d > 260 || d < 3) continue; tagAt.project(camera); if (tagAt.z > 1 || Math.abs(tagAt.x) > 1.05 || Math.abs(tagAt.y) > 1.05) continue; list.push({ text: `${c.name}${c.show & 8 ? ', slowed' : c.show & 1 ? ', boost' : ''}`, team: c.team, x: ((tagAt.x + 1) / 2) * innerWidth, y: ((1 - tagAt.y) / 2) * innerHeight, fade: Math.min(1, (270 - d) / 90) }); } hud.tags(list);
}
function catchUp(real) { for (let left = Math.min(1.5, real); left > 1e-4 && ses; left -= 0.05) simulate(Math.min(0.05, left)); } // online time never slows down, however slow the computer
try { // a hidden tab gets no frames: in an online race a small timer keeps this player's cars and the host's AI cars going
  const beat = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 50)'], { type: 'text/javascript' }))); beat.onmessage = () => { if (document.visibilityState === 'visible' || ses?.kind !== 'online' || starting || !last) return; const now = performance.now(); if (now - last < 40) return; const real = (now - last) / 1000; last = now; time += real; input.release(); catchUp(real); };
} catch { /* no workers: the race waits while the tab is hidden */ }
function frame(now) {
  requestAnimationFrame(frame); if (!last) { last = now; return; } const real = (now - last) / 1000, dt = Math.min(0.05, real); last = now; time += dt; if (ses?.kind === 'online') catchUp(real); else simulate(dt); placeMusic(); if (!hold) { warm.step(ses ? 2 : 5); draw(dt); } noise(dt); if (ses) hud.race(ses.race, me(), ses.kind === 'quali' ? ses.opt.q : null); hud.update(dt, car(), laps, fps, ses?.race.open ? ghost : null);
  frames++; since += real; if (since < 0.5) return; fps = Math.round(frames / since); frames = since = 0;
  if (document.visibilityState !== 'visible' || Q.has('shot') || starting || hold || now < calm) return; // calm: the first seconds of a session are busy, so not judged
  if (!sharpness.feed(fps, (S.quality === 'high' || autoFast) && !!ses && !paused)) return;
  if (sharpness.fast !== autoFast) { autoFast = sharpness.fast; S.quality = autoFast ? 'fast' : 'high'; if (autoFast) hud.note('Graphics on Fast for now, to keep the game smooth', 4); }
  resize();
}
window.LO = { SEAT, setSky, setTeam, T, C, lane, cams, camera, scene, renderer, lens, sky, hud, input, draw, setOpt, begin, end, menu, sound, ghost, pits, fx, boosts, act, joinRoom, startOnline, openMenu, closeMenu, S, get car() { return car(); }, get model() { return model; }, get laps() { return laps; }, get ses() { return ses; }, get room() { return room; }, get paused() { return paused; }, get fps() { return fps; }, get globe() { return globe; }, get detail() { return sharpness.detail; } };
await step(0.9, 'Warming up'); $('hud').hidden = false; applyOpts(); await Promise.all([warm.compile(), arrived()]); warm.all(); await step(1, 'Ready'); openMenu('home');
if (Q.get('go') || Q.has('shot')) await begin(Q.get('go') || 'practice'); else if (comeBack) joinRoom(comeBack.code, { seat: comeBack }); else if (joinCode && onlineReady()) menu.show('online'); else if (unseen() || Q.has('news')) menu.show('news'); else if (STARTS.includes(Q.get('menu'))) menu.show(Q.get('menu')); // a new circuit was chosen on that page
draw(0.016); loading.finish(Q.has('shot')); requestAnimationFrame(frame);
// While the menu is up: the other teams' cars and the ghost are loaded and sent to the graphics card a little at a time, so a race starts at once
(async () => { const rest = () => new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 600 }) : setTimeout(r, 200))); for (const team of TEAMS) { await rest(); if (ses || starting) break; const m = await Promise.all([0, 1, 2].map(() => getModel(team, true))); m.forEach(freeModel); warm.add(); } /* three of each: two race, one waits in a garage */ if (!ses) await ghostShape(); warm.add(); await fullPictures(); })().catch(() => {});
const readyCrew = () => { if (crewFor === myTeam) return; crewFor = myTeam; warm.add(pits.ready(myTeam)); }; readyCrew();
