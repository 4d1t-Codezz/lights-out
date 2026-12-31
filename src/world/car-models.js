// Real 2026 cars (Tyler_Dave's CC-BY models from Sketchfab, optimised into public/cars/).
// Each model is flattened into the car frame (+X forward, +Y up, ground at y = 0), and its combined
// wheel meshes are split into four wheels so they can spin and the fronts can steer.
import * as THREE from 'three';
import { SEAT } from './seat.js';
import { addLimbs, loadLimbs, suitOf } from './hands.js';
import { helmet } from './helmet.js';
import { DRIVERS } from '../game/drivers.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { COMPOUNDS } from '../sim/params.js';
import { patch, NOISE, grab } from './util.js';

const FILE_FOR_TEAM = {
  McLaren: 'mclaren', 'Red Bull Racing': 'redbull', Audi: 'audi', Mercedes: 'mercedes', Ferrari: 'ferrari',
  Cadillac: 'cadillac', 'Haas F1 Team': 'haas', 'Aston Martin': 'aston', Williams: 'williams',
  Alpine: 'williams', 'Racing Bulls': 'redbull', // no free model yet: repainted relatives (below)
};
// Repainted relatives. The colour is worked out from the position on the car, in metres: p.x forward, p.y up, p.z to the side.
const REPAINT = {
  Alpine: { match: /paint|chasis|chassis/, trim: '#ff5fb0', art: `vec3 blue = vec3(0.004, 0.10, 0.50), pink = vec3(0.95, 0.12, 0.42), dark = vec3(0.012);
    float back = smoothstep(-0.012, 0.012, -p.x - 1.0 + 1.15 * (p.y - 0.45)), nose = smoothstep(-0.01, 0.01, p.x - 2.35 - 0.6 * abs(p.z)), line = smoothstep(0.012, 0.0, abs(-p.x - 0.9 + 1.15 * (p.y - 0.45)) - 0.02);
    vec3 c = mix(blue, pink, max(back, nose)); c = mix(c, vec3(0.9), line); c = mix(dark, c, smoothstep(0.17, 0.19, p.y + 0.02 * p.x));` },
  'Racing Bulls': { match: /paint/, trim: '#2246e6', art: `vec3 white = vec3(0.86, 0.87, 0.89), blue = vec3(0.01, 0.055, 0.72), red = vec3(0.75, 0.01, 0.02);
    float back = smoothstep(-0.012, 0.012, -p.x - 1.15 + 1.3 * (p.y - 0.45)), line = smoothstep(0.012, 0.0, abs(-p.x - 1.05 + 1.3 * (p.y - 0.45)) - 0.022), top = smoothstep(0.012, 0.0, abs(p.z) - 0.05) * step(1.0, p.x);
    vec3 c = mix(white, blue, max(back, top)); c = mix(c, red, line);` },
};
const WHEEL = /wheel_hub|force_india_wheel|tread|sidewall|discs|tyre|tire|rim/i;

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
    const n = m.name || '', p = g.attributes.position, q = g.attributes.normal; if (o.material?.transparent) o.material.forceSinglePass = true; /* see-through and two-sided would be drawn twice, with its shader looked up again each time; stickers are flat */ if (o.material?.map) o.material.map.anisotropy = 8; if (q && o.material?.transparent && !/glass/i.test(n)) { const lift = /sw[_ ]/i.test(n) ? 0.0006 : 0.0015; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + q.getX(i) * lift, p.getY(i) + q.getY(i) * lift, p.getZ(i) + q.getZ(i) * lift); } // stickers lie exactly on the paint and would flicker through it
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
    const rubber = new THREE.Box3();
    for (const m of meshes) if (/tread|tyre|tire|sidewall/i.test(m.material.name)) rubber.union(m.geometry.boundingBox);
    const c = (rubber.isEmpty() ? box : rubber).getCenter(new THREE.Vector3());
    const pivot = new THREE.Group(); pivot.position.copy(c); pivot.name = 'pivot_' + key; pivot.userData.front = key[0] === 'F';
    const spin = new THREE.Group(); spin.name = 'spin_' + key; pivot.add(spin);
    for (const m of meshes) { m.geometry.translate(-c.x, -c.y, -c.z); m.castShadow = true; spin.add(m); }
    root.add(pivot);
  }
  return root;
}

export const TEAMS = Object.keys(FILE_FOR_TEAM), carFile = (base, team, lod) => `${base}cars/${FILE_FOR_TEAM[team]}${lod ? '-lod' : ''}.glb`;

function repaint(obj, scheme) {
  obj.traverse((o) => {
    if (!o.isMesh) return;
    const n = (o.material?.name || '').toLowerCase();
    if (/decal|number|_color/.test(n)) { o.visible = false; return; }
    if (scheme.match.test(n)) { const m = (o.material = new THREE.MeshPhysicalMaterial({ name: o.material.name, roughness: 0.34, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.06, side: o.material.side })); patch(m, 'art' + scheme.trim, { vertHead: 'varying vec3 vCar;', vert: { begin_vertex: '@\nvCar = position;' }, fragHead: 'varying vec3 vCar;', frag: { map_fragment: `vec3 p = vCar; ${scheme.art} diffuseColor.rgb = c;` } }); }
    else if (/detail/.test(n)) { o.material = o.material.clone(); o.material.map = null; o.material.color.set(scheme.trim); }
  });
}

// Soft darkness under the floor, which the key-light shadow alone doesn't give.
function contactShadow() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 64, 2, 32, 64, 31);
  gr.addColorStop(0, 'rgba(0,0,0,0.85)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.setTransform(1, 0, 0, 2, 0, -64); g.fillStyle = gr; g.fillRect(0, 0, 64, 128);
  const geo = new THREE.PlaneGeometry(2.5, 6); geo.rotateX(-Math.PI / 2); geo.rotateY(Math.PI / 2); geo.translate(0.2, 0.025, 0);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -12 })); m.name = 'shadow'; m.renderOrder = 1; return m;
}

const KEY = ['FL', 'FR', 'RL', 'RR'], KERB = 0.055;
// How far a wheel is lifted by the kerb it is standing on.
function kerbLift(w, L) { const left = w.d > 0, over = left ? w.d - L.wl : -w.d - L.wr, k = left ? L.kl : L.kr; return over > 0 && over < k ? KERB * Math.min(1, over / k + 0.1) : 0; }

// Moves the triangles of some separate parts (picked by their size and place) out of the body into their own group, so they can move.
function cutOut(body, box, pick, mat = null) {
  const out = new THREE.Group(), c = new THREE.Vector3(), B = new THREE.Box3(...box.map((v) => new THREE.Vector3(...v)));
  for (const m of [...body.children]) {
    if (!m.isMesh || (mat && !mat.test(m.material?.name || ''))) continue; const g = m.geometry.index ? m.geometry : null, pos = m.geometry.attributes.position, idx = g ? g.index.array : Uint32Array.from({ length: pos.count }, (_, i) => i), near = [];
    for (let t = 0; t < idx.length; t += 3) { c.set(0, 0, 0); for (let q = 0; q < 3; q++) c.add(_v.fromBufferAttribute(pos, idx[t + q])); if (B.containsPoint(c.divideScalar(3))) near.push(t); } if (!near.length) continue;
    const id = new Map(), par = [], find = (a) => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; }, w = (i) => { const k = `${Math.round(pos.getX(i) * 500)},${Math.round(pos.getY(i) * 500)},${Math.round(pos.getZ(i) * 500)}`; let v = id.get(k); if (v === undefined) { v = par.length; id.set(k, v); par.push(v); } return v; };
    for (const t of near) { const a = find(w(idx[t])); par[find(w(idx[t + 1]))] = a; par[find(w(idx[t + 2]))] = a; }
    const parts = new Map(); for (const t of near) { const r = find(w(idx[t])); let p = parts.get(r); if (!p) parts.set(r, (p = { t: [], b: new THREE.Box3() })); p.t.push(t); for (let q = 0; q < 3; q++) p.b.expandByPoint(_v.fromBufferAttribute(pos, idx[t + q])); }
    const take = new Set(); for (const p of parts.values()) if (pick(p.b)) for (const t of p.t) take.add(t); if (!take.size) continue;
    const a = [], b = []; for (let t = 0; t < idx.length; t += 3) (take.has(t) ? a : b).push(idx[t], idx[t + 1], idx[t + 2]); const part = m.geometry.clone(); part.setIndex(a); out.add(new THREE.Mesh(part, m.material)); m.geometry = m.geometry.clone(); m.geometry.setIndex(b);
  }
  return out;
}
const _v = new THREE.Vector3(), V3 = THREE.Vector3;
// puts a cut-out group on a hinge
function hinge(g, at) { const h = new THREE.Group(); h.position.copy(at); for (const m of g.children) { m.geometry.deleteAttribute('tangent'); m.geometry.translate(-at.x, -at.y, -at.z); m.castShadow = true; } h.add(g); return h; }

// The driver: helmet and shoulders. The arms and the hands on the wheel come from hands.js.
function driver(color, team, fine) {
  const g = new THREE.Group(), { mesh, wear } = helmet(color, fine), shoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.24, 6, 14), new THREE.MeshStandardMaterial({ color: suitOf(team, color).cloth, roughness: 0.85 })); shoulders.rotation.x = Math.PI / 2; shoulders.position.set(-0.03, -0.22, 0); shoulders.castShadow = true;
  g.add(mesh, shoulders); wear(DRIVERS.find((d) => d.team === team)?.code || ''); return { man: g, wear };
}

// Spinning wheels: print smears the way the wheel turns, and only that way, so the tyre's edge and its coloured ring stay sharp. The tread is scrubbed grey rubber with fine grain, not flat black.
export const wheelSpin = { value: 0 }, raining = { value: false }; // raining: every car must show its rain light
const wheelMaterials = new WeakMap();
export function compoundLook(m, compound) {
  const source = wheelMaterials.get(m)?.source || m;
  let set = wheelMaterials.get(source);
  if (!set) {
    set = { source };
    wheelMaterials.set(source, set);
    for (const [key, spec] of Object.entries(COMPOUNDS)) {
      set[key] = wheelLook(source, /tread|tyre|tire|sidewall/i.test(source.name), spec);
      wheelMaterials.set(set[key], set);
    }
  }
  return set[compound];
}
function wheelLook(m, tyre, { color, rain }) {
  m = m.clone(); m.userData.wheel = m.userData.sharp = true; /* a clone loses the mark that keeps cars out of the motion blur (post.js): it is written below */ if (tyre) { m.roughness = 0.82; m.metalness = 0; }
  return patch(m, tyre ? 'tyre' : 'hub', { uniforms: { uSheen: SEAT.uSheen, uSpin: wheelSpin, uCompound: { value: new THREE.Color(color) } }, vertHead: 'varying vec3 vWh, vWn;', vert: { begin_vertex: '@\nvWh = position; vWn = normal;' }, fragHead: `varying vec3 vWh, vWn; uniform float uSpin; uniform vec3 uCompound, uSheen; ${NOISE}`,
    frag: { map_fragment: `
      #ifdef USE_MAP
        { // how far the print moves on the picture for one step round the axle
          vec3 px = dFdx(vWh), py = dFdy(vWh), round_ = vec3(-vWh.y, vWh.x, 0.0) * 0.16 * uSpin; vec2 ux = dFdx(vMapUv), uy = dFdy(vMapUv); float a = dot(px, px), b = dot(px, py), d = dot(py, py), e = dot(px, round_), f = dot(py, round_), k = a * d - b * b;
          vec2 go = k > 1e-20 ? (ux * (e * d - f * b) + uy * (f * a - e * b)) / k : vec2(0.0); go *= min(1.0, 0.06 / max(length(go), 1e-6)); vec4 sum = vec4(0.0); vec2 wide = length(go) * 0.25 > length(ux) ? go * 0.25 : ux, thin = length(ux) < length(uy) ? ux : uy; /* each look reaches the next one, and the outer ones count for less: a smear with soft ends, no row of copies */
          for (int i = -4; i <= 4; i++) sum += textureGrad(map, vMapUv + go * float(i) / 4.0, length(go) > 1e-4 ? wide : ux, length(go) > 1e-4 ? thin : uy) * (5.0 - abs(float(i))); diffuseColor *= sum / 25.0;
        }
      #endif
      ${tyre ? `float tread = smoothstep(0.75, 0.93, abs(normalize(vWn.xy + 1e-5).x * vWn.x + normalize(vWn.xy + 1e-5).y * vWn.y)) * step(0.3, length(vWh.xy)), ang = atan(vWh.y, vWh.x);
      float still = 1.0 - uSpin, fine = mix(0.5, nNoise(vec2(ang * 90.0, vWh.z * 260.0)), still), band = mix(0.5, nNoise(vec2(ang * 5.0, vWh.z * 14.0)), still); // turning, the grain runs together into one even grey, not into rings
      vec3 rub = vec3(0.034, 0.033, 0.033) * (0.85 + 0.4 * fine + 0.3 * band); ${rain ? `
      { // grooves that pump water: two round the tyre and slanted ones across it, which run together into grey as it turns
        float z = abs(vWh.z), step_ = fract((ang * 2.86 + z * 3.4) * 2.0) - 0.5, aaR = fwidth(z) + 1e-4, aaS = clamp(fwidth(ang) * 5.72, 0.001, 0.5), slant = smoothstep(0.075 + aaS, 0.075 - aaS, abs(step_)) * smoothstep(0.012, 0.022, z), ring_ = smoothstep(0.006 + aaR, 0.006 - aaR, abs(z - 0.045));
        rub *= 1.0 - 0.8 * max(ring_, mix(slant, 0.16, smoothstep(0.1, 0.5, uSpin)));
      }` : ''}
      diffuseColor.rgb = mix(max(diffuseColor.rgb, vec3(0.018)), rub, tread);` : ''}
      // Desaturate baked lettering and print a stripe on both actual sidewalls.
      float radius = length(vWh.xy);
      if (radius <= 0.225) {
        // Some source rims use a multicolour material mask as albedo.
        diffuseColor.rgb = vec3(clamp(dot(diffuseColor.rgb, vec3(.16,.32,.05)), .018, .24));
      } else {
        float grey = dot(diffuseColor.rgb, vec3(.25,.6,.15)); ${tyre ? 'grey = mix(grey, mix(grey, 0.03 + 0.012 * smoothstep(.283, .295, radius) * (1.0 - smoothstep(.318, .33, radius)), 1.0 - tread), smoothstep(0.15, 0.6, uSpin)); // at speed the lettering runs together into one faint ring' : ''}
        float aa = clamp(fwidth(radius), .0007, .012);
        float stripe = 1.0 - smoothstep(.008-aa, .008+aa, abs(radius-.274));
        diffuseColor.rgb = mix(vec3(max(.016,grey)), uCompound, stripe * smoothstep(.25,.7,abs(vWn.z)));
      }`,
      normal_fragment_maps: '@\nnormal = normalize(mix(normal, nonPerturbedNormal, 0.85 * uSpin));', aomap_fragment: '@\nreflectedLight.indirectSpecular += uSheen * smoothstep(0.1, 0.95, dot(normal, viewMatrix[1].xyz)) * (0.25 + 0.75 * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.0));', dithering_fragment: '@\ngl_FragColor.a = 0.0;' } });
}

// A car is dozens of meshes, and drawing each one again for its shadow was a third of all the work of a frame. One merged shape casts the shadow instead; it is empty in the picture itself.
// A shadow is painted in dots of 3 cm, so corners closer than that are one corner to it: far fewer triangles, the same shadow.
export function coarse(g, grid = 0.02) {
  const p = g.attributes.position, ids = new Map(), P = [], I = [], kept = new Set(), id = Array.from({ length: p.count }, (_, i) => { const c = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v / grid)), k = c.join(); let n = ids.get(k); if (n === undefined) { n = ids.size; ids.set(k, n); P.push(...c.map((v) => v * grid)); } return n; });
  for (let k = 0; k < g.index.count; k += 3) { const t = [0, 1, 2].map((j) => id[g.index.getX(k + j)]); if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue; const f = t.indexOf(Math.min(...t)), turned = [t[f], t[(f + 1) % 3], t[(f + 2) % 3]], key = turned.join(); if (kept.has(key)) continue; kept.add(key); I.push(...turned); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); return q;
}
class ShadowShape extends THREE.Mesh { onBeforeShadow() { this.geometry.setDrawRange(0, Infinity); } onAfterShadow() { this.geometry.setDrawRange(0, 0); } }
function mergeShadows(into, groups) { // groups: [parent whose meshes cast, where that parent stands]
  const bySide = new Map();
  for (const [g, at] of groups) g.traverse((m) => {
    if (!m.isMesh || !m.castShadow) return; m.castShadow = false; if (m.material.transparent) return;
    const q = new THREE.BufferGeometry(), p = m.geometry.attributes.position; q.setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: p.count * 3 }, (_, i) => p.getComponent((i / 3) | 0, i % 3)), 3)); q.setIndex(m.geometry.index ? [...m.geometry.index.array] : Array.from({ length: p.count }, (_, i) => i)); q.translate(at.x, at.y, at.z);
    const side = m.material.side; if (!bySide.has(side)) bySide.set(side, []); bySide.get(side).push(q);
  });
  for (const [side, list] of bySide) { const m = new ShadowShape(coarse(mergeGeometries(list)), new THREE.MeshBasicMaterial({ side, colorWrite: false, depthWrite: false })); m.geometry.setDrawRange(0, 0); m.name = 'shadowshape'; m.castShadow = true; into.add(m); }
}

const templates = new Map();
// The model's wheel carries an older car's tyre dial, a pie of bright colours. Today's is black with pale marks; the place is that of the dial on the sheet of stickers (the model counts from another copy of the sheet, hence fract).
const plainDial = (m, own) => patch(m, 'dial' + own, { frag: { map_fragment: `@
  { vec2 q = (fract(vMapUv) - vec2(0.3507, 0.5843)) / 0.119; float r = length(q), turn = r > 0.0 ? atan(q.y, q.x) / 6.2832 * 14.0 : 0.0, mark = (1.0 - smoothstep(0.05, 0.09, abs(fract(turn) - 0.5) * r)) * step(0.80, r) * step(r, 0.97);
    if (r < 1.03) diffuseColor.rgb = mix(vec3(0.010), vec3(0.42), mark); }${own ? '' : `
  { vec2 s = fract(vMapUv); if (s.y > 0.905 && s.x > 0.24 && s.x < 0.76 || s.x > 0.885 && s.y > 0.68 && s.y < 0.89) discard; } // a borrowed wheel without its owner's names`}` } });

// Loads one team's car once and lines its axles up with the physics car. lod: the light version used for other cars.
async function template(base, team, P, lod) {
  const gltf = await loader.parseAsync(await (await grab(carFile(base, team, lod), lod ? 'low' : 'high')).arrayBuffer(), `${base}cars/`), root = splitWheels(flatten(gltf.scene)), body = new THREE.Group(), pivots = {};
  if (REPAINT[team]) repaint(root, REPAINT[team]);
  for (const o of [...root.children]) if (o.name.startsWith('pivot_')) pivots[o.name.slice(6)] = o; else body.add(o);
  // Teams run satin paint to save weight. The models came with mirror-like paint, which washes out under floodlights.
  const seen = new Set(); for (const o of body.children) { const m = o.material; if (!m || seen.has(m)) continue; seen.add(m); const n = (m.name || '').toLowerCase(); if (!/paint|chas|decal|color|carbon/.test(n) || /sw[_ ]/.test(n)) continue; const paint = /paint|chas/.test(n); m.metalness = Math.min(m.metalness, paint ? 0.12 : 0.05); m.roughness = Math.max(m.roughness, paint ? 0.42 : 0.46); if (m.isMeshPhysicalMaterial) Object.assign(m, /carbon/.test(n) ? { clearcoat: 0, roughness: 0.34 } : { clearcoat: 1, clearcoatRoughness: 0.06 }); /* lacquer: without it every car looks like dull plastic. Bare carbon does with a smoother surface, which costs nothing */ if (m.specularIntensity > 1 || m.specularIntensity == null) m.specularIntensity = 1; m.specularColor?.setRGB(1, 1, 1); }
  const fx = (pivots.FL.position.x + pivots.FR.position.x) / 2, rx = (pivots.RL.position.x + pivots.RR.position.x) / 2, dx = (P.wheelbase * (1 - 2 * P.frontWeight) - fx - rx) / 2; // centre the model's axles on the car's
  for (const o of body.children) o.geometry.translate(dx, 0, 0); for (const o of Object.values(pivots)) o.position.x += dx;
  const box = new THREE.Box3().setFromObject(body), eyes = {};
  let top = -1, tx = 0, n = 0; const each = (fn) => body.traverse((o) => { if (!o.isMesh) return; const q = o.geometry.attributes.position; for (let i = 0; i < q.count; i++) if (q.getX(i) < 0.4 && q.getX(i) > -1.4) fn(q.getX(i), q.getY(i)); }); each((x, y) => { top = Math.max(top, y); }); each((x, y) => { if (y > top - 0.05) { tx += x; n++; } }); eyes.tcam = [tx / n + 0.12, top + 0.02, 0]; // the T-cam pod is the highest thing on the car
  { const x = P.wheelbase * (1 - P.frontWeight) - 0.25; let high = 0; body.traverse((o) => { if (!o.isMesh) return; const q = o.geometry.attributes.position; for (let i = 0; i < q.count; i++) if (Math.abs(q.getX(i) - x) < 0.25 && Math.abs(q.getZ(i)) > 0.03 && Math.abs(q.getZ(i)) < 0.12) high = Math.max(high, q.getY(i)); }); eyes.nose = [x, high + 0.07, 0]; } // on top of the nose, between the front wheels
  // parts that move: the rear wing's flap, the front wing's upper flaps and the steering wheel
  const sz = new V3(), find = (b) => { b.getSize(sz); return sz; }, x0 = box.min.x, x1 = box.max.x;
  const rear = cutOut(body, [[x0 - 0.1, 0.7, -0.6], [x0 + 0.75, 1.05, 0.6]], (b) => { const s = find(b); return s.z > 0.6 && s.x < 0.34 && b.min.y > 0.79 && s.y < 0.16; });
  const front = cutOut(body, [[x1 - 0.75, 0.12, -1.0], [x1 + 0.05, 0.36, 1.0]], (b) => { const s = find(b); return s.z > 0.35 && s.x < 0.42 && b.min.y > 0.17 && b.max.x < x1 - 0.12; });
  const nose = cutOut(body, [[x1 - 0.78, -0.1, -1.1], [x1 + 0.1, 0.46, 1.1]], () => true);
  nose.name = 'part_nose';
  body.add(nose);
  const wheel = cutOut(body, [[0.5, 0.42, -0.24], [1.0, 0.78, 0.24]], (b) => { const s = find(b); return s.z < 0.36 && s.x < 0.3 && s.y < 0.32; }, /sw[_ ]|_sw|steeringwheel|lcd|clearled|indicator|kers|^black$/i);
  if (FILE_FOR_TEAM[team] === 'redbull') wheel.traverse((o) => { if (/sw_decals/.test(o.material?.name || '')) o.material = plainDial(o.material.clone(), !REPAINT[team]); });
  const parts = {}; for (const [k, g] of Object.entries({ rear, front, wheel })) { if (!g.children.length) continue; const b = new THREE.Box3().setFromObject(g); parts[k] = hinge(g, k === 'wheel' ? b.getCenter(new V3()) : new V3(b.min.x + 0.02, b.min.y + 0.02, 0)); body.add(parts[k]); } if (parts.wheel) parts.wheel.userData.wheel = true; const seat = (parts.wheel?.position.x ?? 0.82) - 0.6; eyes.ahead = 0.07; eyes.tcam = [seat - 0.2, 1.11, -0.07]; eyes.cockpit = [seat + eyes.ahead, 0.79, 0]; eyes.down = 0.45 + Math.max(0, 0.68 - (parts.wheel?.position.y ?? 0.68)) * 6.5; // every team seats its driver in a slightly different place, always the same reach from the wheel. The camera above the driver sits just behind the helmet, on the left of the air intake
  if (lod) { for (const o of [...body.children]) if (o.isMesh) { if (/lcd|clearled|indicator|sw_|_sw|kers|chrome|cinture|glass|cockpit_metal|mirror_right/i.test(o.material?.name || '')) body.remove(o); else o.castShadow = /paint|carbon|chas|color/i.test(o.material?.name || ''); } if (parts.wheel) body.remove(parts.wheel); }
  for (const [k, o] of Object.entries(parts)) { o.name = 'part_' + k; if (lod) o.traverse((m) => { m.castShadow = false; }); } // a rival's flaps move in the shadow of the wing they belong to
  // The nose can break off, so it keeps a shadow of its own. Your own wheels do too: their steering is seen from close by.
  const still = new THREE.Vector3(), solid = new THREE.Group(); for (const o of [...body.children]) if (o.isMesh) solid.children.push(o); for (const o of nose.children) o.castShadow = true;
  mergeShadows(body, [[solid, still], ...(lod ? Object.values(pivots).map((o) => [o, o.position]) : [])]); mergeShadows(nose, [[nose, still]]);
  return { body, pivots, box, eyes, seat, wheelbase: fx - rx, parts: Object.keys(parts) };
}

// How big a piece looks, in metres: two mirror glasses are a metre and a half apart and still only a few centimetres of glass.
export function reach(g) {
  const p = g.attributes.position, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), at = (k) => (g.index ? g.index.getX(k) : k); let area = 0;
  for (let k = 0; k < (g.index?.count ?? p.count); k += 3) { a.fromBufferAttribute(p, at(k)); b.fromBufferAttribute(p, at(k + 1)).sub(a); c.fromBufferAttribute(p, at(k + 2)).sub(a); area += b.cross(c).length() / 2; }
  if (!g.boundingSphere) g.computeBoundingSphere(); return Math.min(g.boundingSphere.radius, Math.sqrt(area));
}
export async function loadCar(base, team, P, { lod = false, color = '#ddd' } = {}) {
  const key = team + lod; if (!templates.has(key)) templates.set(key, template(base, team, P, lod)); const T = await templates.get(key), g = new THREE.Group(), body = T.body.clone(), pivots = {}, discs = {}, rolling = [], part = (k) => body.getObjectByName('part_' + k);
  for (const [k, src] of Object.entries(T.pivots)) {
    const o = (pivots[k] = src.clone()); o.userData = { y: src.position.y }; discs[k] = new THREE.MeshStandardMaterial({ color: 0x2a2220, emissive: 0xff4a10, emissiveIntensity: 0, metalness: 0.6, roughness: 0.4 });
    o.traverse((q) => {
      if (!q.isMesh) return;
      if (/discs/i.test(q.material.name)) q.material = discs[k];
      else rolling.push(q);
    });
    g.add(o);
  }
  const nose = part('nose');
  const { man, wear } = driver(color, team, !lod); if (lod) man.traverse((o) => { o.castShadow = false; }); /* lost in the shadow of the car */ man.position.set(T.seat, 0.74, 0); body.add(man); const rain = addRearLights(body, T.box.min.x + 0.06, 0.95); g.add(body, contactShadow()); g.rotation.order = 'YZX';
  const rear = part('rear'), front = part('front'), wheel = part('wheel'); let limbs = null; if (wheel) { await loadLimbs(base); wheel.rotation.order = 'ZXY'; limbs = addLimbs(body, wheel, T.seat, color, team); }
  g.traverse((o) => { if (o.isMesh && !o.material.isMeshBasicMaterial) o.receiveShadow = true; }); // every part: a wing, wheel or driver left out glows in the sun when the car is in the shade
  g.userData = { team, body, pivots, rain, discs, driver: man, wear, box: T.box, wheelbase: T.wheelbase, eyes: T.eyes, parts: T.parts };
  const small = [], hot = new Set(Object.values(discs)); if (lod) g.traverse((o) => { if (!o.isMesh || o.castShadow || o.name === 'shadow') return; const r = (o.geometry.userData.reach ??= reach(o.geometry)); if (r < 0.6) small.push([o, r, hot.has(o.material)]); });
  g.userData.trim = (d) => { for (const [o, r, disc] of small) o.visible = r > d * 0.004 && (!disc || d < 12 || o.material.emissiveIntensity > 0); }; // a brake disc hides behind its rim until it glows. // d: how far it looks from here, in metres. A car is some 45 pieces, and the little ones are a few dots wide from here on
  const inside = []; for (const q of [wheel, man]) q?.traverse((o) => { if (o.castShadow) inside.push(o); }); body.traverse((o) => { if (o.castShadow && o.material?.name === 'suit' && !inside.includes(o)) inside.push(o); }); g.userData.seen = (on) => { for (const o of inside) o.castShadow = on; }; // gloves, suit and steering wheel: their shadows are lost in the car's own unless you sit there
  let heave = 0, pitch = 0, roll = 0, lift = 0, comp = null;
  g.userData.update = (car, dt, time, jack = 0) => {
    const L = car.loc, ex = car.acc || 0, c = Math.cos(car.hd), s = Math.sin(car.hd), along = c * L.tx + s * L.ty, across = -s * L.tx + c * L.ty, climb = L.slope * along - (L.bank || 0) * across, cant = L.slope * across + (L.bank || 0) * along; // climb, cant: how the road rises ahead of the car and to its left; ex carries the pose on to the exact frame time
    g.position.set(car.x + (car.u * c - car.v * s) * ex, car.z + car.u * climb * ex, -(car.y + (car.u * s + car.v * c) * ex)); g.rotation.set(-Math.atan(cant), car.hd + car.r * ex, Math.atan(climb)); g.userData.pitch = climb;
    const up = car.w.map((w) => (car.inPit ? 0 : kerbLift(w, L)) + Math.abs(w.bump) * 0.04), k = 1 - Math.exp(-18 * dt), low = 0.000002 * car.speed * car.speed; // stiff springs: an F1 car barely leans
    heave += ((up[0] + up[1] + up[2] + up[3]) / 4 - low - heave) * k; pitch += ((up[0] + up[1] - up[2] - up[3]) / (2 * P.wheelbase) + car.ax * 0.00028 - pitch) * k; roll += ((up[0] + up[2] - up[1] - up[3]) / 3.2 + car.ay * 0.00022 - roll) * k; lift += (jack - lift) * Math.min(1, dt * 30);
    body.position.y = heave + lift; body.rotation.set(roll, 0, pitch);
    KEY.forEach((q, i) => { const w = car.w[i], o = pivots[q]; o.userData.travel = (o.userData.travel || 0) + (up[i] - (o.userData.travel || 0)) * (1 - Math.exp(-42 * dt)); o.position.y = o.userData.y + o.userData.travel + lift; o.rotation.y = w.front ? w.steer : 0; o.children[0].rotation.z = -w.rot; discs[q].emissiveIntensity = Math.max(0, Math.min(5, (w.brakeT - 640) / 70)); });
    if (comp !== car.compound) { comp = car.compound; for (const m of rolling) m.material = compoundLook(m.material, comp); }
    nose.visible = (car.parts?.front || 0) < 1;
    if (front) front.visible = nose.visible;
    if (rear) rear.visible = (car.parts?.rear || 0) < 1;
    if (rear) rear.rotation.z = -0.5 * car.aero; if (front) front.rotation.z = -0.26 * car.aero; if (wheel) { wheel.rotation.x = -car.steer * 5.5; limbs(); } man.rotation.set(car.ay * 0.004, car.steer * 0.5, -0.05 + car.ax * 0.0016);
    rain.emissiveIntensity = (raining.value && (time * 4) % 1 < 0.5) || (car.ersKw < -20 && (time * 8) % 1 < 0.5) ? 6 : 0;
  };
  return g;
}
