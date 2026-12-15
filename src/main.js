// Lights Out, stage 1: one 2026 car on Yas Marina.
// URL options for testing: ?auto=0.95 lets the test driver drive, ?shot=1 skips the menu, ?car=Ferrari, and any setting (?time=night).
import '@fontsource/titillium-web/400.css';
import '@fontsource/titillium-web/600.css';
import '@fontsource/titillium-web/700.css';
import './style.css';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { loadCircuit } from './world/data.js';
import { buildCircuit, racingLine } from './world/circuit.js';
import { buildSurroundings } from './world/surroundings.js';
import { makeSky, TIMES } from './world/sky.js';
import { loadCar, TEAMS } from './world/car-models.js';
import { Car } from './sim/car.js';
import { CAR } from './sim/params.js';
import { Driver } from './sim/driver.js';
import { speedProfile } from './sim/profile.js';
import { Input } from './game/input.js';
import { Cameras } from './game/cameras.js';
import { LapTimer } from './game/laps.js';
import { Hud, clock } from './game/hud.js';

const $ = (id) => document.getElementById(id), BASE = import.meta.env.BASE_URL, Q = new URLSearchParams(location.search);
const step = (k, msg) => { $('loadbar').style.width = `${k * 100}%`; if (msg) $('loadmsg').textContent = msg; return new Promise((r) => { setTimeout(r); }); };

// ---------- settings
const YN = [['1', 'On'], ['0', 'Off']];
const OPTS = {
  tc: ['Traction control', [['2', 'High'], ['1', 'Low'], ['0', 'Off']]], abs: ['Anti-lock brakes', YN], autoGears: ['Automatic gears', YN], autoAero: ['Automatic straight mode', YN],
  steer: ['Steering help', YN], line: ['Racing line', YN], time: ['Time of day', Object.entries(TIMES).map(([k, t]) => [k, t.label])], quality: ['Graphics', [['high', 'High'], ['fast', 'Fast']]],
};
const S = { tc: '1', abs: '1', autoGears: '1', autoAero: '1', steer: '1', line: '1', time: 'twilight', quality: 'high' };
try { Object.assign(S, JSON.parse(localStorage.getItem('lights-out') || '{}')); } catch { /* start fresh */ }
for (const k of Object.keys(OPTS)) { if (Q.has(k)) S[k] = Q.get(k); if (!OPTS[k][1].some(([v]) => v === S[k])) S[k] = OPTS[k][1][0][0]; }

// ---------- renderer
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), powerPreference: 'high-performance' }); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 0.15, 14000);
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: THREE.HalfFloatType })), bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.1, 0.4, 2);
composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(new OutputPass());
let detail = 1; // resolution scale, lowered only if the PC can't hold 60 fps
function resize() {
  const r = Math.min(devicePixelRatio, 2) * detail * (S.quality === 'high' ? 1 : 0.75); renderer.setPixelRatio(r); renderer.setSize(innerWidth, innerHeight, false);
  composer.setPixelRatio(r); composer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ---------- load the world
await step(0.08); await document.fonts.load('700 20px "Titillium Web"').catch(() => {});
const C = await loadCircuit(BASE, 'yas-marina'), T = C.track;
await step(0.3, 'Building the circuit'); const circuit = buildCircuit(C, BASE); scene.add(circuit.group);
await step(0.5, 'Building the grandstands and marina'); const around = buildSurroundings(C, circuit.flood); scene.add(around.group);
await step(0.7, 'Loading the car and sky'); const sky = makeSky(scene, renderer, BASE, S.quality === 'high' ? 4096 : 2048);
const [model] = await Promise.all([loadCar(BASE, TEAMS.includes(Q.get('car')) ? Q.get('car') : 'McLaren', CAR), sky.set(S.time)]), aid = racingLine(T); scene.add(model, aid);

// ---------- the car and its driver
const car = new Car(T, { deployMap: T.plan }), input = new Input(), ctl = input.out, cams = new Cameras(camera), hud = new Hud(T), laps = new LapTimer(T);
const auto = Q.has('auto') ? new Driver(T, speedProfile(T, { plan: T.plan, scale: +Q.get('auto') || 0.95 })) : null;
function toGrid() { car.damage = 0; car.reset(T.slot.s, T.slot.side * 3.3, 0); for (const w of car.w) Object.assign(w, { temp: 90, core: 88, wear: 0, brakeT: 400 }); car.fuel = CAR.fuel; laps.abort(); cams.yaw = null; }
function toTrack() { const s = car.loc.s, v = car.wrecked || car.speed < 15 ? 0 : 15, t = car.t; car.reset(s, T.line[Math.round(s / T.step) % T.n], v); car.t = t; laps.prev = null; laps.valid = false; cams.yaw = null; }
function applyOpts() { Object.assign(car.assists, { tc: +S.tc, abs: +S.abs, autoGears: S.autoGears === '1', autoAero: S.autoAero === '1', steer: +S.steer }); aid.visible = S.line === '1'; }
toGrid(); applyOpts();

// ---------- menu
async function setOpt(k, v, tell) {
  S[k] = v; try { localStorage.setItem('lights-out', JSON.stringify(S)); } catch { /* private mode */ }
  selects[k].value = v; if (tell) hud.note(`${OPTS[k][0]}: ${OPTS[k][1].find(([q]) => q === v)[1]}`); applyOpts(); if (k === 'time') await sky.set(v); if (k === 'quality') resize();
}
const selects = {}; for (const [k, [label, values]] of Object.entries(OPTS)) { const l = document.createElement('label'), s = (selects[k] = document.createElement('select')); l.append(label, s); for (const [v, n] of values) s.add(new Option(n, v)); s.value = S[k]; s.onchange = () => setOpt(k, s.value); $('opts').append(l); }
const menu = $('menu'); let paused = false;
const openMenu = () => { paused = input.locked = true; if (!menu.open) menu.showModal(); $('drive').focus(); }, closeMenu = () => { paused = input.locked = false; input.release(); menu.close(); };
$('drive').onclick = closeMenu; $('restart').onclick = () => { toGrid(); closeMenu(); }; menu.addEventListener('cancel', (e) => { e.preventDefault(); closeMenu(); });
function act(a) {
  if (a === 'menu') return paused ? closeMenu() : openMenu(); if (paused) return;
  if (a === 'up' || a === 'down') ctl[a] = !car.assists.autoGears; else if (a === 'aero') ctl.aero = !ctl.aero; else if (a === 'reset') toTrack(); else if (a === 'camera') hud.note(cams.next(), 1); else if (a === 'hud') hud.toggle();
  else { const v = OPTS[a][1].map(([q]) => q); setOpt(a, v[(v.indexOf(S[a]) + 1) % v.length], true); }
}

// ---------- frame loop
let last = 0, time = 0, frames = 0, since = 0, fps = 0, slow = 0;
function simulate(dt) {
  input.update(dt, car.kmh); for (const a of input.take()) act(a); if (paused) return;
  if (car.brk > 0.05) ctl.aero = false; // the wings close when you brake
  car.update(dt, auto ? auto.drive(car) : ctl); if (laps.update(car)) hud.note(laps.lastValid ? `Lap ${clock(laps.last)}` : `${clock(laps.last)}, track limits`, 4);
  if (car.wrecked) hud.note('Car wrecked. Press R', 1); else if (car.hit > 4) hud.note(`Damage ${Math.round(car.damage * 100)}%`, 2); else if (car.speed < 1 && !car.onTrack) hud.note('Press R to get back on track', 1);
}
function draw(dt) {
  model.userData.update(car, dt, time); cams.update(dt, car, model); sky.follow(model.position); circuit.flood.uNight.value = sky.night; circuit.lampGlow.emissiveIntensity = 5 * sky.night; bloom.strength = sky.bloom;
  around.update(time, sky.night, camera.position, model.position); aid.userData.update(car.loc.s, car.speed); composer.render(dt);
}
function frame(now) {
  requestAnimationFrame(frame); if (!last) { last = now; return; } const real = (now - last) / 1000, dt = Math.min(0.05, real); last = now; time += dt; simulate(dt); draw(dt); hud.update(dt, car, laps, fps);
  frames++; since += real; if (since < 0.5) return; fps = Math.round(frames / since); frames = since = 0;
  if (document.visibilityState !== 'visible' || Q.has('shot')) return; slow = fps < 57 ? slow + 1 : 0; if (slow > 5 && detail > 0.6) { detail -= 0.1; slow = 0; resize(); }
}
await step(0.9, 'Warming up'); $('hud').hidden = false; await renderer.compileAsync(scene, camera); draw(0.016); hud.update(0, car, laps, 0); $('load').remove();
window.LO = { car, model, cams, camera, scene, renderer, laps, sky, T, C, hud, input, draw, setOpt, toGrid, get fps() { return fps; }, get detail() { return detail; } };
if (!auto && !Q.has('shot')) openMenu(); requestAnimationFrame(frame);
