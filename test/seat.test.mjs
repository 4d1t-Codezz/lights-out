// The driver's own cockpit goes dark and its wheel glows by adding code to three.js' shaders: these tests notice when an update of three.js moves the places it goes into.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { isSticker, SEAT, seated, seatKey, stickered } from '../src/world/seat.js';
import { TIMES, WET_TIMES } from '../src/world/sky.js';

const made = (name) => { const s = { uniforms: {}, vertexShader: THREE.ShaderLib.physical.vertexShader, fragmentShader: THREE.ShaderLib.physical.fragmentShader }; seated(s, name); return s; };

test('paint gets the dark cockpit and the drops, each once', () => {
  const s = made('redbull_paint.007'); assert.equal(s.vertexShader.split('vSeat = position').length, 2); assert.equal(s.fragmentShader.split('float own =').length, 2); assert.equal(s.fragmentShader.split('bead(vSeat, ').length, 2); assert.ok(!s.fragmentShader.includes('uGlow * diffuseColor')); assert.equal(s.uniforms.uSeat, SEAT.uSeat);
});
test('dials glow on every team\'s wheel, shift lights follow the engine, and nothing else lights up', () => {
  for (const n of ['redbull_steeringwheel.004', 'mcl39_sw', 'sf25_sw_decals', 'mercedes_sw.005', 'rtt_sw_buttons.002', 'indicator_lights']) assert.equal(seatKey(n), 'lit', n);
  for (const n of ['CLEARLED.003', 'clearled']) { assert.equal(seatKey(n), 'shift', n); assert.ok(made(n).fragmentShader.includes('step(at_, uRev)')); }
  for (const n of ['redbull_wheel_hub.007', 'sidewall.007', 'glass.005', 'ferrari_paint']) assert.equal(seatKey(n), '', n);
});
test('stickers down in the cockpit are shaded, the lettering on the wheel is not', () => {
  const m = (name) => Object.assign(new THREE.MeshPhysicalMaterial(), { name }); assert.ok(isSticker(m('sf25_decals'))); for (const n of ['sf25_sw_decals', 'sw_decals.003', 'glass.005']) assert.ok(!isSticker(m(n)), n);
  const s = { uniforms: {}, vertexShader: THREE.ShaderLib.physical.vertexShader, fragmentShader: THREE.ShaderLib.physical.fragmentShader }; stickered(s); assert.equal(s.vertexShader.split('vSeat = position').length, 2); assert.equal(s.fragmentShader.split('vSeat.y - uCab.y').length, 2); assert.equal(s.uniforms.uSeat, SEAT.uSeat);
});
test('every hour, wet or dry, says how its picture is developed', () => {
  for (const [k, t] of [...Object.entries(TIMES), ...Object.entries(WET_TIMES)]) { for (const c of ['low', 'high', 'sheen']) assert.equal(t.grade[c].length, 3, `${k} ${c}`); assert.equal(t.grade.leaf.length, 2, k); for (const c of ['curve', 'edge', 'sat', 'glow']) assert.ok(Number.isFinite(t.grade[c]), `${k} ${c}`); }
});
test('every team has a race suit of its own', async () => {
  const { SUITS } = await import('../src/world/hands.js'), { TEAMS } = await import('../src/world/car-models.js'), looks = new Set(TEAMS.map((t) => { assert.ok(SUITS[t], `${t} has no suit`); return JSON.stringify(SUITS[t]); })); assert.equal(looks.size, TEAMS.length);
});
