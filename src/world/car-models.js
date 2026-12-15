// Real 2026 cars (Tyler_Dave's CC-BY models from Sketchfab, optimised into public/cars/).
// Each model is flattened into the car frame (+X forward, +Y up, ground at y = 0), and its combined
// wheel meshes are split into four wheels so they can spin and the fronts can steer.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const FILE_FOR_TEAM = {
  McLaren: 'mclaren', 'Red Bull Racing': 'redbull', Audi: 'audi', Mercedes: 'mercedes', Ferrari: 'ferrari',
  Cadillac: 'cadillac', 'Haas F1 Team': 'haas', 'Aston Martin': 'aston', Williams: 'williams',
  Alpine: 'williams', 'Racing Bulls': 'redbull', // no free model yet: repainted relatives (below)
};
const REPAINT = { Alpine: { paint: '#1565c8', trim: '#ff6fb5' }, 'Racing Bulls': { paint: '#f3f4f6', trim: '#2246e6' } };
const WHEEL = /wheel_hub|sidewall|discs|tyre|tire|rim/i;

// The rain light on the crash structure and the two strips on the rear-wing endplates; they flash while harvesting.
function addRearLights(car, rearX, wingTopY) {
  const mat = new THREE.MeshStandardMaterial({ color: 0x220000, emissive: 0xff1208, emissiveIntensity: 0 });
  for (const [w, h, d, y, z] of [[0.03, 0.07, 0.16, 0.45, 0], [0.03, 0.22, 0.025, wingTopY - 0.2, 0.53], [0.03, 0.22, 0.025, wingTopY - 0.2, -0.53]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(rearX, y, z); car.add(m); }
  return mat;
}

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

// Compressed (meshopt-quantised) attributes are small normalised integers; expand them to floats so
// transforms can be baked into them without clamping.
function toFloat(geo) {
  for (const [name, a] of Object.entries(geo.attributes)) {
    if (a.array instanceof Float32Array && !a.normalized) continue;
    const out = new Float32Array(a.count * a.itemSize);
    for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) out[i * a.itemSize + c] = a.getComponent(i, c);
    geo.setAttribute(name, new THREE.BufferAttribute(out, a.itemSize));
  }
  return geo;
}

// Bakes every mesh's world transform into its geometry so the car is one flat, predictable group.
function flatten(scene) {
  const root = new THREE.Group(), turn = new THREE.Matrix4().makeRotationY(Math.PI / 2); // model faces +Z; ours +X
  scene.updateMatrixWorld(true);
  const meshes = [];
  scene.traverse((o) => { if (o.isMesh) meshes.push(o); });
  for (const o of meshes) {
    const g = toFloat(o.geometry.clone()); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(turn, o.matrixWorld));
    const m = new THREE.Mesh(g, o.material); m.name = o.material?.name || o.name; m.castShadow = true; m.receiveShadow = true;
    root.add(m);
  }
  const box = new THREE.Box3().setFromObject(root);
  for (const m of root.children) m.geometry.translate(0, -box.min.y, 0);
  return root;
}

// Splits a mesh that holds all four wheels into one mesh per corner, each centred on its hub.
function splitWheels(root) {
  const corners = new Map(); // key 'FL' etc. -> list of meshes
  for (const m of [...root.children]) {
    if (!WHEEL.test(m.material?.name || '')) continue;
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, pos = g.attributes.position;
    const tris = { FL: [], FR: [], RL: [], RR: [] };
    for (let t = 0; t < pos.count; t += 3) {
      const cx = (pos.getX(t) + pos.getX(t + 1) + pos.getX(t + 2)) / 3, cz = (pos.getZ(t) + pos.getZ(t + 1) + pos.getZ(t + 2)) / 3;
      tris[(cx > 0 ? 'F' : 'R') + (cz < 0 ? 'L' : 'R')].push(t);
    }
    for (const [key, list] of Object.entries(tris)) {
      if (!list.length) continue;
      const part = new THREE.BufferGeometry();
      for (const [name, attr] of Object.entries(g.attributes)) {
        const arr = new attr.array.constructor(list.length * 3 * attr.itemSize);
        list.forEach((t, k) => { for (let v = 0; v < 3; v++) for (let c = 0; c < attr.itemSize; c++) arr[(k * 3 + v) * attr.itemSize + c] = attr.array[(t + v) * attr.itemSize + c]; });
        part.setAttribute(name, new THREE.BufferAttribute(arr, attr.itemSize, attr.normalized));
      }
      if (!corners.has(key)) corners.set(key, []);
      corners.get(key).push(new THREE.Mesh(part, m.material));
    }
    root.remove(m);
  }
  for (const [key, meshes] of corners) {
    const box = new THREE.Box3(); for (const m of meshes) { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); }
    const c = box.getCenter(new THREE.Vector3());
    const pivot = new THREE.Group(); pivot.position.copy(c); pivot.name = 'pivot_' + key; pivot.userData.front = key[0] === 'F';
    const spin = new THREE.Group(); spin.name = 'spin_' + key; pivot.add(spin);
    for (const m of meshes) { m.geometry.translate(-c.x, -c.y, -c.z); m.castShadow = true; spin.add(m); }
    root.add(pivot);
  }
  return root;
}

export const TEAMS = Object.keys(FILE_FOR_TEAM);

function repaint(obj, scheme) {
  obj.traverse((o) => {
    if (!o.isMesh) return;
    const n = (o.material?.name || '').toLowerCase();
    if (/decal|number|_color/.test(n)) { o.visible = false; return; }
    if (/paint/.test(n)) { o.material = o.material.clone(); o.material.map = null; o.material.color.set(scheme.paint); }
    else if (/detail/.test(n)) { o.material = o.material.clone(); o.material.map = null; o.material.color.set(scheme.trim); }
  });
}

// Soft darkness under the floor, which the key-light shadow alone doesn't give.
function contactShadow() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 64, 2, 32, 64, 31);
  gr.addColorStop(0, 'rgba(0,0,0,0.85)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.setTransform(1, 0, 0, 2, 0, -64); g.fillStyle = gr; g.fillRect(0, 0, 64, 128);
  const geo = new THREE.PlaneGeometry(2.5, 6); geo.rotateX(-Math.PI / 2); geo.rotateY(Math.PI / 2); geo.translate(0.2, 0.025, 0);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -12 })); m.renderOrder = 1; return m;
}

const KEY = ['FL', 'FR', 'RL', 'RR'], KERB = 0.055;
// How far a wheel is lifted by the kerb it is standing on.
function kerbLift(w, L) { const left = w.d > 0, over = left ? w.d - L.wl : -w.d - L.wr, k = left ? L.kl : L.kr; return over > 0 && over < k ? KERB * Math.min(1, over / k + 0.1) : 0; }

// Loads one team's car and lines its axles up with the physics car. userData.update(car) poses it from the simulation.
export async function loadCar(base, team, P) {
  const gltf = await loader.loadAsync(`${base}cars/${FILE_FOR_TEAM[team]}.glb`), root = splitWheels(flatten(gltf.scene)), g = new THREE.Group(), body = new THREE.Group(), pivots = {}, discs = {};
  if (REPAINT[team]) repaint(root, REPAINT[team]);
  for (const o of [...root.children]) if (o.name.startsWith('pivot_')) pivots[o.name.slice(6)] = o; else body.add(o);
  const fx = (pivots.FL.position.x + pivots.FR.position.x) / 2, rx = (pivots.RL.position.x + pivots.RR.position.x) / 2, dx = (P.wheelbase * (1 - 2 * P.frontWeight) - fx - rx) / 2; // centre the model's axles on the car's
  for (const o of body.children) o.geometry.translate(dx, 0, 0);
  for (const [k, o] of Object.entries(pivots)) {
    o.position.x += dx; o.userData.y = o.position.y; discs[k] = new THREE.MeshStandardMaterial({ color: 0x2a2220, emissive: 0xff4a10, emissiveIntensity: 0, metalness: 0.6, roughness: 0.4 });
    o.traverse((q) => { if (q.isMesh && /discs/i.test(q.material?.name || '')) q.material = discs[k]; }); g.add(o);
  }
  const box = new THREE.Box3().setFromObject(body), rain = addRearLights(body, box.min.x + 0.06, 0.95); g.add(body, contactShadow()); g.rotation.order = 'YZX';
  g.userData = { body, pivots, box, wheelbase: fx - rx, eyes: { cockpit: [-0.02, 0.86, 0], tcam: [-0.62, 1.08, 0] } };
  let top = -1, tx = 0, n = 0; body.traverse((o) => { if (!o.isMesh) return; const q = o.geometry.attributes.position; for (let i = 0; i < q.count; i++) if (q.getX(i) < 0.4 && q.getX(i) > -1.4) top = Math.max(top, q.getY(i)); }); // the T-cam pod is the highest thing on the car
  body.traverse((o) => { if (!o.isMesh) return; const q = o.geometry.attributes.position; for (let i = 0; i < q.count; i++) if (q.getY(i) > top - 0.05 && q.getX(i) < 0.4 && q.getX(i) > -1.4) { tx += q.getX(i); n++; } }); g.userData.eyes.tcam = [tx / n + 0.12, top + 0.02, 0]; g.userData.eyes.cockpit = [0.25, 0.84, 0];
  let heave = 0, pitch = 0, roll = 0;
  g.userData.update = (car, dt, time) => {
    const L = car.loc, ex = car.acc || 0, c = Math.cos(car.hd), s = Math.sin(car.hd), along = c * L.tx + s * L.ty, across = -s * L.tx + c * L.ty; // ex carries the pose on to the exact frame time
    g.position.set(car.x + (car.u * c - car.v * s) * ex, car.z + car.u * along * L.slope * ex, -(car.y + (car.u * s + car.v * c) * ex)); g.rotation.set(-Math.atan(L.slope * across), car.hd + car.r * ex, Math.atan(L.slope * along)); g.userData.pitch = L.slope * along;
    const up = car.w.map((w) => kerbLift(w, L) + Math.abs(w.bump) * 0.04), k = 1 - Math.exp(-18 * dt), low = 0.000002 * car.speed * car.speed; // stiff springs: an F1 car barely leans
    heave += ((up[0] + up[1] + up[2] + up[3]) / 4 - low - heave) * k; pitch += ((up[0] + up[1] - up[2] - up[3]) / (2 * P.wheelbase) + car.ax * 0.00028 - pitch) * k; roll += ((up[0] + up[2] - up[1] - up[3]) / 3.2 + car.ay * 0.00022 - roll) * k;
    body.position.y = heave; body.rotation.set(roll, 0, pitch);
    KEY.forEach((q, i) => { const w = car.w[i], o = pivots[q]; o.position.y = o.userData.y + up[i]; o.rotation.y = w.front ? w.steer : 0; o.children[0].rotation.z = -w.rot; discs[q].emissiveIntensity = Math.max(0, Math.min(5, (w.brakeT - 520) / 110)); });
    rain.emissiveIntensity = car.ersKw < -20 && (time * 8) % 1 < 0.5 ? 6 : 0;
  };
  return g;
}
