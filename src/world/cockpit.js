// The player's own cockpit: mirrors that show what is behind, and a live display on the steering wheel.
import * as THREE from 'three';
import { suitOf } from './hands.js';
import { SEAT } from './seat.js';
import { CAR } from '../sim/params.js';

const VERT = 'uniform vec4 uBox; varying vec3 vQ; void main() { vQ = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const SCREEN = 'uniform vec4 uBox; varying vec3 vQ; void main() { vQ = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); vec4 near = projectionMatrix * modelViewMatrix * vec4(position - vec3(0.035, 0.0, 0.0), 1.0); gl_Position.z = near.z / near.w * gl_Position.w; }'; // in front of the light strips and the steering column's end, which some models leave in the way
const HFOV = 62, ASPECT = 4.6; // of the one rearward picture both mirrors share

// Bounds of the triangles a mesh really draws (its attributes may hold more).
function bounds(m, side = 0) {
  const p = m.geometry.attributes.position, ix = m.geometry.index, n = ix ? ix.count : p.count, b = { z0: 9, z1: -9, y0: 9, y1: -9 };
  for (let k = 0; k < n; k++) { const i = ix ? ix.getX(k) : k, z = side ? Math.abs(p.getZ(i)) : p.getZ(i), y = p.getY(i); b.z0 = Math.min(b.z0, z); b.z1 = Math.max(b.z1, z); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y); } return new THREE.Vector4(b.z0, b.z1, b.y0, b.y1);
}

const PADS = { Ferrari: '#5c0b12' }; // photographs show Ferrari's padding in its own red; the others are taken to be black
// How high the inner walls of the cockpit stand beside the driver.
function rim(body, seat) {
  const high = []; for (const o of body.children) { if (!o.isMesh || !o.geometry.attributes.normal) continue; const p = o.geometry.attributes.position, n = o.geometry.attributes.normal; for (let i = 0; i < p.count; i++) { const x = p.getX(i) - seat, z = Math.abs(p.getZ(i)), y = p.getY(i); if (x > 0.2 && x < 0.5 && z > 0.1 && z < 0.27 && y > 0.6 && y < 0.78 && Math.abs(n.getZ(i)) > 0.7) high.push(y); } }
  return high.length ? high.sort((a, b) => a - b)[Math.floor(high.length * 0.95)] : 0.7;
}

// The halo's centre pillar stands right on the racing line. A driver's two eyes see round it, so here its middle part is drawn as a faint copy.
const FADE = 'float pillar(vec3 p) { return 1.0 - 0.8 * smoothstep(0.735, 0.765, p.y) * (1.0 - smoothstep(0.855, 0.895, p.y)) * (1.0 - smoothstep(0.034, 0.055, abs(p.z))); }';
function ghost(m, lid) {
  const g = m.clone(); g.transparent = true; g.depthWrite = false; Object.assign(g, { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: lid ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor });
  g.onBeforeCompile = (s, r) => {
    m.onBeforeCompile?.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPil;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPil = position;');
    s.fragmentShader = s.fragmentShader.replace('gl_FragColor.a = 0.0;', '').replace('#include <common>', `#include <common>\nvarying vec3 vPil; ${FADE}`).replace('#include <dithering_fragment>', `#include <dithering_fragment>\ngl_FragColor.a = ${lid ? 'gl_FragColor.a *' : ''} pillar(vPil);`);
  }; g.customProgramCacheKey = () => `${m.customProgramCacheKey()}pillar${+lid}`; return g;
}
// splits a mesh in two: the pillar's triangles, and the rest
function split(o) {
  const p = o.geometry.attributes.position, ix = o.geometry.index; if (!ix) return null; const a = [], b = [], hit = (i) => Math.abs(p.getZ(i)) < 0.04 && p.getY(i) > 0.74 && p.getY(i) < 0.885 && p.getX(i) > 0.84 && p.getX(i) < 1.3;
  for (let k = 0; k < ix.count; k += 3) { const t = [ix.getX(k), ix.getX(k + 1), ix.getX(k + 2)]; (t.some(hit) ? b : a).push(...t); } if (!b.length) return null;
  const part = (list) => { const g = new THREE.BufferGeometry(); for (const [k, v] of Object.entries(o.geometry.attributes)) g.setAttribute(k, v); g.setIndex(list); return g; }, lid = !!o.material.transparent, m = new THREE.Mesh(part(b), ghost(o.material, lid)); m.renderOrder = lid ? 9 : 8; m.visible = false; m.receiveShadow = o.receiveShadow; o.parent.add(m); return { o, m, full: o.geometry, rest: part(a) };
}

export class Cockpit {
  constructor(scene, renderer) {
    this.scene = scene; this.renderer = renderer; this.car = null; this.was = []; this.halo = []; this.tick = 0; this.lcdT = 1;
    this.rear = new THREE.WebGLRenderTarget(644, 140, { type: THREE.HalfFloatType, samples: 4 }); this.cam = new THREE.PerspectiveCamera((2 * Math.atan(Math.tan((HFOV * Math.PI) / 360) / ASPECT) * 180) / Math.PI, ASPECT, 0.25, 450);
    const c = document.createElement('canvas'); c.width = 512; c.height = 288; this.g = c.getContext('2d'); this.lcd = new THREE.CanvasTexture(c); this.lcd.colorSpace = THREE.SRGBColorSpace; this.lcd.anisotropy = 8;
  }
  attach(model) {
    if (model === this.car) return; for (const [o, m] of this.was) o.material = m; this.was = []; this.clear(false); for (const h of this.halo) { h.m.removeFromParent(); h.rest.dispose(); h.m.geometry.dispose(); h.m.material.dispose(); } this.halo = []; this.car = model; if (!model) return;
    const seat = model.userData.eyes.cockpit[0] - model.userData.eyes.ahead; SEAT.uCab.value.set(seat, rim(model.userData.body, seat), 0); const kit = suitOf(model.userData.team, '#1a1b1e'); SEAT.uPad.value.set(PADS[model.userData.team] || '#1d1f23'); SEAT.uSew.value.set(kit.glove).multiplyScalar(0.7);
    const body = model.userData.body, wheel = body.getObjectByName('part_wheel'), list = []; body.traverse((o) => { if (!o.isMesh || o.material.isShaderMaterial || !o.geometry.attributes.position) return; for (let q = o; q && q !== body; q = q.parent) if (q === wheel) return; list.push(o); }); this.halo = list.map(split).filter(Boolean);
    model.traverse((o) => {
      if (!o.isMesh || o.material.isShaderMaterial) return; const n = o.material.name || '', mirror = /mirror(?!light)/i.test(n), lcd = /lcd/i.test(n); if (!mirror && !lcd) return; this.was.push([o, o.material]);
      o.material = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uBox: { value: bounds(o, mirror) }, tPic: { value: mirror ? this.rear.texture : this.lcd }, uGlow: SEAT.uGlow }, vertexShader: mirror ? VERT : SCREEN, fragmentShader: mirror
        ? `varying vec3 vQ; uniform vec4 uBox; uniform sampler2D tPic; void main() { // each mirror looks a little outward: its inner edge along the side of the car, its outer edge across the track
            float t = clamp((abs(vQ.z) - uBox.x) / (uBox.y - uBox.x), 0.0, 1.0), h = clamp((vQ.y - uBox.z) / (uBox.w - uBox.z), 0.0, 1.0); vec2 u = vec2(0.5 - sign(vQ.z) * mix(0.13, 0.49, t), mix(0.04, 0.96, h)); gl_FragColor = vec4(texture2D(tPic, u).rgb * vec3(0.78, 0.82, 0.84), 0.0); }`
        : `varying vec3 vQ; uniform vec4 uBox; uniform sampler2D tPic; uniform float uGlow; void main() { vec2 u = vec2((vQ.z - uBox.x) / (uBox.y - uBox.x), (vQ.y - uBox.z) / (uBox.w - uBox.z)); gl_FragColor = vec4(texture2D(tPic, u).rgb * (0.9 + 0.6 * uGlow), 0.0); }` });
    });
  }
  // see-through pillar on or off
  clear(on) { if (on === this.open) return; this.open = on; for (const h of this.halo) { h.o.geometry = on ? h.rest : h.full; h.m.visible = on; } }
  // what a 2026 wheel shows, in three columns as the teams lay it out: speed, battery and the gap on the left, the gear over the four tyres in the middle, lap times on the right
  draw(car, laps, delta) {
    const g = this.g, W = 512, H = 288, box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, text = (s, x, y, size, c = '#fff', al = 'left') => { g.fillStyle = c; g.font = `700 ${size}px "Titillium Web", system-ui`; g.textAlign = al; g.fillText(s, x, y); };
    const clock = (t) => (t == null ? '-:--.--' : `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`), b = Math.max(0, Math.min(1, car.soc / CAR.ers.store)), time = (y, name, value, c) => { box(340, y - 20, 160, 64, `${c}30`); text(name, 494, y, 19, c, 'right'); text(value, 494, y + 37, 42, c, 'right'); };
    box(0, 0, W, H, '#010203'); const power = car.ersKw > 5 ? '#ff9d1c' : car.ersKw < -5 ? '#36e06a' : '#5aa8ff'; text(Math.round(car.kmh), 12, 56, 66); text('KM/H', 14, 78, 18, '#aab2ba'); text(`${Math.round(b * 100)}%`, 12, 128, 48); box(12, 144, 132, 56, delta == null ? '#1a2026' : delta > 0 ? '#c8421a' : '#1f9d4a'); text(delta == null ? '--.--' : `${delta > 0 ? '+' : '-'}${Math.abs(delta).toFixed(2)}`, 78, 186, 40, '#fff', 'center'); text('TO BEST', 14, 224, 18, '#aab2ba');
    box(16, 240, 128, 26, '#161b20'); box(16, 240, 128 * b, 26, power);
    text(car.gear > 0 ? car.gear : 'N', W / 2, 138, 148, '#fff', 'center'); box(208, 154, 96, 28, car.aero > 0.5 ? '#1f9d4a' : '#22303c'); text(car.aero > 0.5 ? 'STRAIGHT' : 'CORNER', W / 2, 175, 19, '#fff', 'center');
    car.w.forEach((w, i) => { const t = w.temp, c = t < 75 ? '#2f7fe8' : t < 112 ? '#23a552' : '#e2461c', x = i % 2 ? 260 : 178, y = i < 2 ? 194 : 236; box(x, y, 74, 36, c); text(`${Math.round(t)}°`, x + 37, y + 28, 28, '#fff', 'center'); }); // order: front left, front right, rear left, rear right
    time(32, 'LAP', clock(laps.time), '#ff4a38'); time(104, 'LAST', clock(laps.last), '#ff9a2a'); time(176, 'BEST', clock(laps.best), '#c65cff'); text(car.compound ? `TYRE ${car.compound}` : '', 490, 262, 24, '#fff', 'right'); this.lcd.needsUpdate = true;
  }
  // before the main picture. on: is the cockpit or T-cam in use. Returns true when it drew the mirrors, which takes a good part of a frame
  update(dt, on, car, laps, delta, hide, misty) {
    if (!on || !this.car) return false; if ((this.lcdT += dt) > 0.06) { this.lcdT = 0; this.draw(car, laps, delta); } if (this.tick++ % 3) return false; // twenty times a second is plenty for a mirror
    const r = this.renderer, c = this.cam, b = this.car.userData.body, tone = r.toneMapping, shadows = r.shadowMap.autoUpdate, seen = hide.map((o) => o.visible); b.updateWorldMatrix(true, false); b.localToWorld(c.position.set(0.75, 0.86, 0)); const far = misty ? 230 : 450; if (c.far !== far) { c.far = far; c.updateProjectionMatrix(); } const q = b.localToWorld(new THREE.Vector3(-9, 0.5, 0)); c.up.set(0, 1, 0).applyQuaternion(this.car.quaternion); c.lookAt(q);
    for (const o of hide) o.visible = false; r.toneMapping = THREE.NoToneMapping; r.shadowMap.autoUpdate = false; const rt = r.getRenderTarget(); this.busy = true; r.setRenderTarget(this.rear); r.clear(); r.render(this.scene, c); this.busy = false; r.setRenderTarget(rt); r.shadowMap.autoUpdate = shadows; r.toneMapping = tone; hide.forEach((o, i) => { o.visible = seen[i]; }); return true;
  }
}
