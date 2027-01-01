import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { loadTrack } from '../scripts/load-track.mjs'; import { CAMERAS, Cameras, inCar } from '../src/game/cameras.js'; import { ATLAS } from '../src/game/atlas.js';

const V = 45, DT = 1 / 60, up = new THREE.Vector3(0, 1, 0);
function rig(T) { const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.15, 14000); return { camera, cams: new Cameras(camera, T) }; }
// A car that follows the middle of the road from s0 for `seconds`; see(s, camera, model) is called after every picture.
function drive(T, mode, s0, seconds, see, { bump = 0 } = {}) {
  const { camera, cams } = rig(T), model = new THREE.Object3D(), car = { main: T, ax: 0, ay: 0, u: V, v: 0, speed: V, steer: 0, w: [{ bump }] }; cams.set(mode);
  for (let t = 0; t < seconds; t += DT) { const s = (s0 + V * t) % T.length, p = T.posAt(s); car.hd = p.hd; car.lapS = s; model.position.set(p.x, p.z, -p.y); model.quaternion.setFromAxisAngle(up, p.hd); cams.update(DT, car, model); camera.updateMatrixWorld(); see(s, camera, model); }
}
const spot = (T, s, camera, h = 0) => { const p = T.posAt(s); return new THREE.Vector3(p.x, p.z + h, -p.y).project(camera); }; // -1 to 1 across the picture

test('the easy camera is on offer, there is one view from the seat, and every camera has its own name', () => { assert.ok(CAMERAS.some(([k]) => k === 'easy')); assert.deepEqual(CAMERAS.filter(([k]) => inCar(k)).map(([k]) => k), ['cockpit']); assert.equal(new Set(CAMERAS.map(([, n]) => n)).size, CAMERAS.length); });

test('the easy camera shows more of the road ahead than the chase camera, at every circuit', () => {
  for (const id of Object.keys(ATLAS)) {
    const T = loadTrack(id), off = (mode) => { let sum = 0, n = 0, seen = 0; for (let s = 0; s < T.length; s += T.length / 12) drive(T, mode, s, 2, (at, c) => { const q = spot(T, at + 60, c); sum += Math.min(2, Math.abs(q.x)); seen += Math.abs(q.x) < 0.9 && q.z < 1; n++; }); return [sum / n, seen / n]; };
    const [easy, seen] = off('easy'), [chase] = off('chase'); assert.ok(easy < chase, `${id}: the road 60 m ahead is ${easy.toFixed(2)} from the middle, ${chase.toFixed(2)} with the chase camera`); assert.ok(seen > 0.9, `${id}: seen ${(seen * 100).toFixed(0)} % of the time`);
  }
});

test('the easy camera neither shakes nor hides the car', () => {
  const T = loadTrack('spa'), smooth = [], rough = []; drive(T, 'easy', 900, 3, (s, c, m) => { smooth.push(c.position.clone()); const q = m.position.clone().project(c); assert.ok(Math.abs(q.x) < 0.45 && q.y > -0.9 && q.y < 0, `the car stands at ${q.x.toFixed(2)}, ${q.y.toFixed(2)}`); });
  drive(T, 'easy', 900, 3, (s, c) => rough.push(c.position.clone()), { bump: 1 }); smooth.forEach((p, i) => assert.ok(p.distanceTo(rough[i]) < 1e-9, 'bumps in the road reach the camera'));
});

test('the easy camera stays inside the walls of a street circuit', () => {
  for (const id of ['monaco', 'baku', 'singapore']) { const T = loadTrack(id), o = {}; for (let s = 0; s < T.length; s += T.length / 20) drive(T, 'easy', s, 1.5, (at, c) => { const i = Math.round(at / T.step) % T.n; T.wall(c.position.x, -c.position.z, o, { i, s: at }); assert.ok(o.d > 0.1, `${id} at ${at.toFixed(0)} m: ${o.d.toFixed(2)} m from the wall`); }); }
});
