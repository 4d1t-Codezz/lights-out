import test from 'node:test';
import assert from 'node:assert/strict';
import { pad } from '../scripts/abuse.mjs';
import { loadTrack, loadPit } from '../scripts/load-track.mjs';
import { Car } from '../src/sim/car.js';
import { Race, touch } from '../src/sim/race.js';
import { pack, unpack } from '../src/game/sync.js';
import { Input } from '../src/game/input.js';
import { compoundLook } from '../src/world/car-models.js';
import { MeshStandardMaterial } from 'three';
import { COMPOUNDS } from '../src/sim/params.js';

test('the Silverstone apron has room to run wide and contains grass and gravel', () => {
  const t = loadTrack('silverstone'), gaps = [], ground = new Set();
  for (let i = 0; i < t.n; i += 10) for (const side of [-1,1]) {
    const edge = (side > 0 ? t.wl : t.wr)[i], wall = {};
    let d = 0;
    for (; d < 80; d++) {
      const {x,y} = t.posAt(i*t.step, side*(edge+d));
      t.wall(x,y,wall);
      if (wall.d < 0) break;
      const g = t.g;
      ground.add(t.surf[Math.floor((y-g.y0)/g.g)*g.w+Math.floor((x-g.x0)/g.g)]);
    }
    assert.ok(d > 0);
    gaps.push(d);
  }
  assert.ok(gaps.sort((a,b)=>a-b)[gaps.length/2] > 12);
  assert.ok(ground.has(2) && ground.has(3));
});

test('front wing loss halves high speed turn response and repairs restore the car', () => {
  function turn(x) {
    const car = new Car(pad);
    car.reset(0,0,65);
    if (x) car.impact(x,0,0.5);
    for (let i=0;i<40;i++) car.update(.01,{steer:.5, throttle:0, brake:0});
    return car;
  }
  const normal = turn(), broken = turn(2.5);
  assert.ok(broken.ay < normal.ay * .65);
  assert.equal(broken.parts.front,1);
  assert.equal(broken.parts.rear,0);
  assert.ok(turn(-2).r > normal.r);
  broken.impact(0,-1,.2);
  assert.ok(broken.parts.right > 0 && broken.parts.left === 0);
  broken.repair();
  assert.equal(broken.damage,0);
  assert.equal(Object.values(broken.parts).reduce((a,b)=>a+b),0);
});

test('contact damages opposite ends and remote drivers see the same damage', () => {
  const a = new Car(pad), b = new Car(pad);
  b.x = 5.1; a.u = 20;
  assert.ok(touch(a,b)>15);
  assert.equal(a.parts.front,1);
  assert.ok(b.parts.rear>0 && b.parts.front===0);
  const peer = {car:new Car(pad)};
  unpack(peer,pack({car:a,prog:0,lap:0},0),1);
  assert.equal(peer.car.parts.front,1);
});

test('two cars with overlap hold separate lanes without braking for each other', () => {
  const t = loadTrack('monza'), lane = loadPit('monza',t);
  const r = new Race(t,lane,lane.teams.slice(0,2).map(team=>({team})),{open:true});
  r.cars.forEach((c,i)=>{
    c.prog = 180 + i;
    c.car.reset(c.prog,i?1.6:-1.6,50);
    c.ai.think = 0;
  });
  for (const c of r.cars) {
    c.ai.plan(c,r.cars,.01);
    assert.ok(c.ai.beside);
    assert.ok(c.ai.want*c.car.loc.d > 0);
    assert.ok(c.ai.cap>50);
  }
});

test('standard pad uses analog triggers, swaps hold and tap actions and remembers them', () => {
  const buttons = Array.from({length:16},()=>({value:0,pressed:false}));
  const device = {id:'Xbox',index:0,connected:true,mapping:'standard',axes:[-.6,0],buttons};
  const saved = new Map();
  const globals = {addEventListener(){},document:{addEventListener(){}},navigator:{getGamepads:()=>[device]},
    localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}};
  const originals = Object.getOwnPropertyDescriptors(globalThis);
  try {
    for (const [k,value] of Object.entries(globals)) Object.defineProperty(globalThis,k,{value,configurable:true});
    const input = new Input();
    input.swap('pad',14,0); input.swap('keys','KeyV','KeyZ');
    const reloaded = new Input();
    buttons[7].value = .6; buttons[0].pressed = true;
    const state = reloaded.update(.01,0);
    assert.ok(state.throttle>.5 && state.throttle<.7 && state.steer>0);
    assert.deepEqual(reloaded.take(),['rear']);
    assert.equal(reloaded.key('rear'),'KeyZ');
    buttons[14].pressed=true;
    assert.ok(reloaded.update(.01,0).overtake);
    assert.deepEqual(reloaded.take(),[]);
  } finally {
    for (const k of Object.keys(globals)) if (originals[k]) Object.defineProperty(globalThis,k,originals[k]); else delete globalThis[k];
  }
});

test('compound shader follows the selected rubber on both race and pit wheels', () => {
  const m = new MeshStandardMaterial({name:'tread_medium'});
  for (const key of ['S','M','H','M']) {
    const material = compoundLook(compoundLook(m,'S'),key);
    const shader = {uniforms:{},vertexShader:'',fragmentShader:'#include <map_fragment>'};
    material.onBeforeCompile(shader);
    assert.equal('#'+shader.uniforms.uCompound.value.getHexString(),COMPOUNDS[key].color);
    assert.match(shader.fragmentShader,/stripe/);
  }
});

test('a wheel keeps out of the motion blur whatever tyre is fitted', () => {
  for (const key of ['S','M','H']) {
    const material = compoundLook(new MeshStandardMaterial({name:'tread_medium'}),key), shader = {uniforms:{},vertexShader:'',fragmentShader:'#include <dithering_fragment>'};
    material.onBeforeCompile(shader);
    assert.match(shader.fragmentShader,/gl_FragColor\.a = 0\.0/); // the mark post.js reads
  }
});
