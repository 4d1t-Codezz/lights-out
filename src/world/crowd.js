// Spectators: seated people built from body parts (skin, shirt, trousers, hair, shoes), drawn as one
// instanced mesh per stand. Each person gets their own clothes and skin tone, turns their head to follow
// the nearest car, and throws their arms up when something happens near their stand.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const SKIN = 0, SHIRT = 1, PANTS = 2, HAIR = 3, SHOE = 4;
const LEFT_ARM = 1, RIGHT_ARM = 2, HEAD = 4;

function tag(geo, part, rig = 0) {
  const g = geo, n = g.attributes.position.count;
  g.deleteAttribute('uv');
  g.setAttribute('aPart', new THREE.Float32BufferAttribute(new Float32Array(n).fill(part), 1));
  g.setAttribute('aRig', new THREE.Float32BufferAttribute(new Float32Array(n).fill(rig), 1));
  return g;
}
function limb(r, a, b, radial) {
  const g = new THREE.CapsuleGeometry(r, a.distanceTo(b), 2, radial);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return g;
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// A seated adult facing +Z, origin on the seat surface. `radial` sets the detail level.
function personGeometry(radial) {
  const parts = [];
  for (const s of [1, -1]) {
    parts.push(tag(limb(0.075, V(0.1 * s, 0.09, 0), V(0.11 * s, 0.11, 0.42), radial), PANTS));
    parts.push(tag(limb(0.058, V(0.11 * s, 0.11, 0.43), V(0.11 * s, -0.34, 0.47), radial), PANTS));
    const shoe = new THREE.BoxGeometry(0.1, 0.08, 0.25); shoe.translate(0.11 * s, -0.4, 0.52); parts.push(tag(shoe, SHOE));
    const arm = s > 0 ? LEFT_ARM : RIGHT_ARM;
    parts.push(tag(limb(0.052, V(0.2 * s, 0.5, -0.02), V(0.24 * s, 0.27, 0.06), radial), SHIRT, arm));
    parts.push(tag(limb(0.042, V(0.24 * s, 0.27, 0.06), V(0.15 * s, 0.2, 0.3), radial), SKIN, arm));
    const hand = new THREE.SphereGeometry(0.045, radial, Math.max(3, radial >> 1)); hand.translate(0.14 * s, 0.19, 0.34); parts.push(tag(hand, SKIN, arm));
  }
  const torso = new THREE.CapsuleGeometry(0.15, 0.36, 2, radial); torso.scale(1.18, 1, 0.72); torso.translate(0, 0.33, -0.02);
  parts.push(tag(torso, SHIRT));
  parts.push(tag(limb(0.05, V(0, 0.56, -0.02), V(0, 0.68, -0.01), radial), SKIN, HEAD));
  const head = new THREE.SphereGeometry(0.1, radial + 2, radial); head.scale(0.88, 1.12, 1); head.translate(0, 0.78, 0);
  parts.push(tag(head, SKIN, HEAD));
  const hair = new THREE.SphereGeometry(0.106, radial + 2, radial, 0, Math.PI * 2, 0, Math.PI * 0.52); hair.scale(0.9, 1.12, 1.02); hair.rotateX(-0.35); hair.translate(0, 0.8, -0.012);
  parts.push(tag(hair, HAIR, HEAD));
  const nose = new THREE.ConeGeometry(0.018, 0.04, 4); nose.rotateX(Math.PI / 2); nose.translate(0, 0.77, 0.1); parts.push(tag(nose, SKIN, HEAD));
  return mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)));
}
// Seen from across the track a handful of boxes is enough.
function farGeometry() {
  const box = (w, h, d, x, y, z, part, rig = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return tag(g, part, rig).toNonIndexed(); };
  return mergeGeometries([
    box(0.36, 0.5, 0.2, 0, 0.32, -0.02, SHIRT), box(0.3, 0.14, 0.45, 0, 0.1, 0.2, PANTS), box(0.17, 0.2, 0.19, 0, 0.76, 0, SKIN, HEAD), box(0.19, 0.08, 0.2, 0, 0.87, -0.01, HAIR, HEAD),
    box(0.08, 0.36, 0.08, 0.23, 0.36, 0.02, SHIRT, LEFT_ARM), box(0.08, 0.36, 0.08, -0.23, 0.36, 0.02, SHIRT, RIGHT_ARM),
  ]);
}
// On the other side of the circuit a person is a few pixels tall: shoulders, lap, head and hair in 19 faces.
function tinyGeometry() {
  const at = (g, x, y, z, part, rig = 0) => { g.translate(x, y, z); return tag(g, part, rig).toNonIndexed(); }, torso = new THREE.CylinderGeometry(0.2, 0.2, 0.5, 4, 1, true, Math.PI / 4); torso.scale(1.75, 1, 0.75); const lap = new THREE.PlaneGeometry(0.32, 0.5); lap.rotateX(-0.75);
  return mergeGeometries([at(torso, 0, 0.32, -0.02, SHIRT), at(lap, 0, 0.0, 0.3, PANTS), at(new THREE.CylinderGeometry(0.11, 0.11, 0.2, 3, 1, true), 0, 0.75, 0, SKIN, HEAD), at(new THREE.CylinderGeometry(0.02, 0.135, 0.1, 3, 1, true), 0, 0.88, -0.01, HAIR, HEAD)]);
}
// Across the track: the same person with far fewer faces.
function midGeometry() {
  const V3 = (g, x, y, z, part, rig = 0) => { g.translate(x, y, z); const t = tag(g, part, rig); return t.index ? t.toNonIndexed() : t; }, cap = (r, l, sx, sz) => { const g = new THREE.CapsuleGeometry(r, l, 1, 6, 1); g.scale(sx, 1, sz); return g; }, parts = [];
  parts.push(V3(cap(0.15, 0.36, 1.18, 0.72), 0, 0.33, -0.02, SHIRT), V3(new THREE.IcosahedronGeometry(0.105, 1), 0, 0.77, 0, SKIN, HEAD));
  const hair = new THREE.SphereGeometry(0.114, 6, 3, 0, Math.PI * 2, 0, Math.PI * 0.5); hair.rotateX(-0.35); parts.push(V3(hair, 0, 0.79, -0.012, HAIR, HEAD));
  const open = (r, a, b, part, rig) => { const g = new THREE.CylinderGeometry(r, r, a.distanceTo(b), 4, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())); return V3(g, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, part, rig); };
  for (const s of [1, -1]) { const arm = s > 0 ? LEFT_ARM : RIGHT_ARM; parts.push(open(0.075, V(0.1 * s, 0.09, 0), V(0.11 * s, 0.11, 0.45), PANTS), open(0.06, V(0.11 * s, 0.11, 0.43), V(0.11 * s, -0.36, 0.47), PANTS), open(0.055, V(0.2 * s, 0.52, -0.02), V(0.24 * s, 0.26, 0.06), SHIRT, arm), open(0.045, V(0.24 * s, 0.27, 0.06), V(0.14 * s, 0.19, 0.35), SKIN, arm)); }
  return mergeGeometries(parts);
}
let HI = null, MID = null, LO = null, TINY = null, MAT = null;

const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const SKINS = ['#f1c7a5', '#e0ac85', '#c68863', '#a86b47', '#8d5524', '#5c3a21', '#f6d3b8', '#d49b74'];
const HAIRS = ['#1a1410', '#2b1d14', '#3b2717', '#5a3b22', '#8a6a3f', '#b8955a', '#6e6e6e', '#1a1410'];
const CAPS = ['#ff8000', '#1e2a5a', '#dc0000', '#111111', '#ffffff', '#00a19c'];
const SHIRTS = ['#ff8000', '#ff8000', '#ff8000', '#1e2a5a', '#1e2a5a', '#1e2a5a', '#dc0000', '#dc0000', '#111111', '#111111', '#f4f4f4', '#f4f4f4', '#00a19c', '#5b6770', '#2f4f7f', '#c9b28d', '#7a1f2b', '#2e6b3a', '#e8d84a'];
const PANTS_C = ['#1e2433', '#2b2f38', '#3b4a63', '#c2b49a', '#111111', '#4a4a4a', '#55606e'];

// One material shared by every block of people.
function crowdMaterial(timeUniform) {
  const uniforms = { uTime: timeUniform, uExcite: { value: 0.1 }, uFocus: { value: new THREE.Vector3() } };
  const material = new THREE.MeshStandardMaterial({ roughness: 0.85 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float aPart; attribute float aRig; attribute vec3 iShirt; attribute vec3 iPants; attribute vec3 iSkin; attribute vec3 iHair; attribute float iPhase;
        uniform float uTime; uniform float uExcite; uniform vec3 uFocus; varying vec3 vPartColor;
        vec3 rotX(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c); }
        vec3 rotY(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c); }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vPartColor = aPart < 0.5 ? iSkin : aPart < 1.5 ? iShirt : aPart < 2.5 ? iPants : aPart < 3.5 ? iHair : vec3(0.04);
        float cheer = uExcite * step(0.3, iPhase);
        if (aRig > 0.5 && aRig < 2.5) {
          float side = aRig < 1.5 ? 1.0 : -1.0;
          vec3 sh = vec3(0.2 * side, 0.5, -0.02);
          float lift = cheer * (1.9 + 0.35 * sin(uTime * (6.0 + 3.0 * iPhase) + iPhase * 40.0));
          transformed = rotX(transformed - sh, -lift) + sh;
          transformed.x += side * cheer * 0.06 * (transformed.y - 0.4);
        }
        transformed.y += cheer * max(0.0, sin(uTime * 8.0 + iPhase * 30.0)) * 0.07;
        if (aRig > 3.5) {
          mat3 R = mat3(modelMatrix * instanceMatrix);
          vec3 wp = (modelMatrix * instanceMatrix * vec4(0.0, 0.7, 0.0, 1.0)).xyz;
          vec3 l = transpose(R) * (uFocus - wp);
          float yaw = clamp(atan(l.x, l.z), -1.25, 1.25) * (0.7 + 0.3 * iPhase);
          vec3 nk = vec3(0.0, 0.6, 0.0);
          transformed = rotY(transformed - nk, yaw) + nk;
        }`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPartColor;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vPartColor;');
  };
  material.userData.uniforms = uniforms; return material;
}

// Builds the crowd for one stand from seat transforms. Returns an object the stand and the frame loop use.
export function makeCrowd(seats, timeUniform) {
  HI ||= personGeometry(5); MID ||= midGeometry(); LO ||= farGeometry(); TINY ||= tinyGeometry();
  const n = seats.length;
  const attr = (k) => new THREE.InstancedBufferAttribute(new Float32Array(n * k), k);
  const shirt = attr(3), pants = attr(3), skin = attr(3), hair = attr(3), phase = attr(1);
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const kandura = Math.random() < 0.08; // local fans in a white kandura and ghutra
    c.set(kandura ? '#f7f7f2' : pick(SHIRTS)).toArray(shirt.array, i * 3);
    c.set(kandura ? '#f7f7f2' : pick(PANTS_C)).toArray(pants.array, i * 3);
    c.set(pick(SKINS)).toArray(skin.array, i * 3);
    c.set(kandura ? '#f2f2f2' : Math.random() < 0.3 ? pick(CAPS) : pick(HAIRS)).toArray(hair.array, i * 3);
    phase.array[i] = Math.random();
  }
  const material = (MAT ||= crowdMaterial(timeUniform));
  const build = (geo) => {
    const g = geo.clone();
    for (const [k, a] of [['iShirt', shirt], ['iPants', pants], ['iSkin', skin], ['iHair', hair], ['iPhase', phase]]) g.setAttribute(k, a);
    const mesh = new THREE.InstancedMesh(g, material, n);
    seats.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.computeBoundingSphere(); mesh.castShadow = mesh.receiveShadow = false;
    return mesh;
  };
  const levels = [build(HI), build(MID), build(LO), build(TINY)], hi = levels[0];
  for (const m of levels) m.instanceMatrix = hi.instanceMatrix; // every level of detail shares the same transforms
  const group = new THREE.Group(); group.add(...levels);
  return { group, material, center: hi.boundingSphere.center.clone(), radius: hi.boundingSphere.radius, setDetail(k) { levels.forEach((m, i) => { m.visible = i === k; }); } };
}
