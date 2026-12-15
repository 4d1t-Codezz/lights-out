// People: the pit crew that runs out, changes four wheels and walks back, and the bodies used for everyone in the garages.
// The character is the Mixamo "X Bot" with its idle, walk and run; every working pose is worked out live from where the hands and feet need to be.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { STOP } from '../sim/pit.js';
import { COMPOUNDS } from '../sim/params.js';
import { patch } from './util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const A = V(), B = V(), C_ = V(), D = V(), E = V(), F = V(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), M4 = new THREE.Matrix4(), UP = V(0, 1, 0);

// ---------- the character: one skinned mesh in overalls, gloves, boots and a helmet
let proto = null;
export function loadPerson(base) { return (proto ||= build(base)); }
async function build(base) {
  const gltf = await new GLTFLoader().loadAsync(`${base}models/crew.glb`), scene = gltf.scene, skins = []; scene.traverse((o) => o.isSkinnedMesh && skins.push(o)); scene.updateMatrixWorld(true);
  const sk = skins[0].skeleton, names = sk.bones.map((b) => b.name.replace('mixamorig', '').replace(':', ''));
  // the character is a slim robot: give it the straight, loose outline of somebody in fireproof overalls
  const rest = names.map((_, i) => V().setFromMatrixPosition(sk.boneInverses[i].clone().invert())), at = (n) => rest[names.indexOf(n)], tube = { Arm: ['ForeArm', 0.066, 0.056], ForeArm: ['Hand', 0.056, 0.044], UpLeg: ['Leg', 0.102, 0.078], Leg: ['Foot', 0.077, 0.066] }, ax = V(), rv = V(), rv2 = V();
  const shape = (p, name, k) => {
    const side = /^(Left|Right)(Arm|ForeArm|UpLeg|Leg)$/.exec(name);
    if (side) { const a = at(name), [to, r0, r1] = tube[side[2]], b = at(side[1] + to); ax.copy(b).sub(a); const l = ax.length(); ax.normalize(); rv.copy(p).sub(a); const s = rv.dot(ax), u = clamp(s / l, 0, 1); rv.addScaledVector(ax, -s); const r = rv.length() || 1e-4, R = mix(r0, r1, u) * k; p.addScaledVector(rv, (mix(r, R, 0.85) - r) / r); }
    else if (/Spine|Hips|Shoulder/.test(name)) { const y = p.y, W = y < 1.0 ? mix(0.168, 0.16, clamp((y - 0.82) / 0.18, 0, 1)) : mix(0.16, 0.188, clamp((y - 1.0) / 0.3, 0, 1)), Z = y < 1.1 ? 0.118 : 0.125, z0 = at('Spine').z, zz = p.z - z0, e = Math.hypot(p.x / W, zz / Z) || 1e-4; if (y < 1.36 && Math.abs(p.x) < 0.24) { const f = mix(1, k / e, 0.8 * (1 - clamp((y - 1.24) / 0.12, 0, 1)) * clamp((y - 0.8) / 0.08, 0, 1)); p.x *= f; p.z = z0 + zz * f; } }
    else if (name === 'Neck') { const n = at('Neck'), r = Math.hypot(p.x, p.z - n.z) || 1e-4, f = Math.max(r, 0.074) / r; p.x *= f; p.z = n.z + (p.z - n.z) * f; }
    return p;
  };
  const geos = skins.map((m, mi) => {
    const g = new THREE.BufferGeometry(), s = m.geometry, n = s.attributes.position.count, P = new Float32Array(n * 3), N = new Float32Array(n * 3), J = new Uint16Array(n * 4), WT = new Float32Array(n * 4), part = new Float32Array(n), remap = m.skeleton.bones.map((b) => sk.bones.findIndex((q) => q.name === b.name));
    for (let i = 0; i < n; i++) {
      let top = 0, tw = -1;
      for (let k = 0; k < 4; k++) { const j = remap[s.attributes.skinIndex.getComponent(i, k)], w = s.attributes.skinWeight.getComponent(i, k); J[i * 4 + k] = Math.max(0, j); WT[i * 4 + k] = w; if (w > tw) { tw = w; top = j; } }
      const nm = names[top] || '', p = /Hand/.test(nm) ? 1 : /Foot|Toe/.test(nm) ? 2 : /Head|Eye/.test(nm) ? 3 : /Neck/.test(nm) ? 2 : 0;
      const x = s.attributes.position.getX(i), y = s.attributes.position.getY(i), z = s.attributes.position.getZ(i), a = s.attributes.normal.getX(i), b = s.attributes.normal.getY(i), c = s.attributes.normal.getZ(i);
      const puff = p === 1 ? 0.006 : p === 2 ? 0.012 : p === 3 ? -0.01 : 0.006 + 0.007 * Math.sin(y * 46 + x * 21) * Math.sin(z * 40 + y * 13 + x * 33); // loose overalls
      const q = shape(rv2.set(x, y, z), nm, mi ? 1 : 0.95); P.set([q.x + a * puff, q.y + b * puff, q.z + c * puff], i * 3); N.set([a, b, c], i * 3); part[i] = p;
    }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(WT, 4)); g.setAttribute('aPart', new THREE.BufferAttribute(part, 1)); g.setIndex(Array.from(s.index.array)); g.computeVertexNormals(); return g;
  });
  const head = names.indexOf('Head'), hp = V().setFromMatrixPosition(sk.boneInverses[head].clone().invert());
  const hat = (geo, part, x, y, z) => {
    geo.deleteAttribute('uv'); geo.translate(hp.x + x, hp.y + y, hp.z + z); const n = geo.attributes.position.count, J = new Uint16Array(n * 4), WT = new Float32Array(n * 4); for (let i = 0; i < n; i++) { J[i * 4] = head; WT[i * 4] = 1; }
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(WT, 4)); geo.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(n).fill(part), 1)); return geo;
  };
  const shell = new THREE.SphereGeometry(0.142, 20, 14); shell.scale(0.94, 1.08, 1.12); const visor = new THREE.SphereGeometry(0.147, 16, 6, 0.35, Math.PI - 0.7, 1.15, 0.62); visor.scale(0.94, 1.08, 1.12); geos.push(hat(shell, 4, 0, 0.085, 0.02), hat(visor, 5, 0, 0.085, 0.022));
  const geo = mergeGeometries(geos), keep = skins[0]; for (const m of skins.slice(1)) m.removeFromParent(); keep.geometry = geo; keep.frustumCulled = false; keep.name = 'person'; const clips = {}; for (const a of gltf.animations) clips[a.name] = a;
  return { scene, geo, clips };
}
const suitCode = { // paints the overalls by body part, with a lighter yoke and stripes
  frag: {
    map_fragment: `vec3 sc = uSuit; float yy = vBind.y, ax = abs(vBind.x);
    if (vPart < 0.5) { if (yy > 1.36 && ax < 0.34) sc = uTrim; if (ax > 0.4 && ax < 0.45) sc = uTrim; if (yy < 0.98 && yy > 0.945) sc = vec3(0.03); if (yy < 0.5 && yy > 0.44) sc = uTrim; sc *= 0.86 + 0.1 * sin(yy * 60.0 + vBind.x * 25.0) * sin(vBind.z * 50.0 + yy * 22.0); }
    else if (vPart < 1.5) sc = vec3(0.025); else if (vPart < 3.5) sc = vec3(0.02); else if (vPart < 4.5) sc = abs(vBind.x) < 0.022 ? uTrim : uSuit * 1.15; else sc = vec3(0.012);
    diffuseColor.rgb = sc;`,
    roughnessmap_fragment: 'float roughnessFactor = vPart > 4.5 ? 0.08 : vPart > 3.5 ? 0.25 : 0.88;', opaque_fragment: 'outgoingLight += diffuseColor.rgb * uLit * 0.55;\n@',
  },
};
export const LIT = { value: 0.1 }; // garage and pit-lane lamps
const suits = new Map();
function suit(color, trim) {
  const k = color + trim; if (!suits.has(k)) suits.set(k, patch(new THREE.MeshStandardMaterial({ roughness: 0.9 }), 'suit', { uniforms: { uSuit: { value: new THREE.Color(color) }, uTrim: { value: new THREE.Color(trim) }, uLit: LIT }, vertHead: 'attribute float aPart; varying float vPart; varying vec3 vBind;', vert: { begin_vertex: '@\nvPart = aPart; vBind = position;' }, fragHead: 'varying float vPart; varying vec3 vBind; uniform vec3 uSuit, uTrim; uniform float uLit;', ...suitCode }));
  return suits.get(k);
}
// overalls and trim per team
const KIT = { McLaren: ['#d85a00', '#121316'], Mercedes: ['#15181c', '#00b8a4'], 'Red Bull Racing': ['#101b3f', '#d8142e'], Ferrari: ['#b80d18', '#f3e9e0'], Williams: ['#0a2a7a', '#e8eefc'], 'Racing Bulls': ['#e8ebf2', '#1e3fb4'], 'Aston Martin': ['#00493f', '#c9e000'], 'Haas F1 Team': ['#1b1c1f', '#d7dade'], Audi: ['#c9ccd0', '#c81020'], Alpine: ['#0b3f9c', '#ff7fc0'], Cadillac: ['#141416', '#d6d8db'] };
export const kitOf = (team) => KIT[team] || ['#222', '#ddd'];

// ---------- one animated person
const LIMB = [['LeftArm', 'LeftForeArm', 'LeftHand'], ['RightArm', 'RightForeArm', 'RightHand']];
const turnBone = (b, q) => { b.parent.getWorldQuaternion(Q2); b.quaternion.premultiply(Q2.clone().invert().multiply(q).multiply(Q2)); };
function reach(a, b, c, target, pole) { // two-bone limb: puts joint c on the target, bending towards the pole
  A.setFromMatrixPosition(a.matrixWorld); B.setFromMatrixPosition(b.matrixWorld); C_.setFromMatrixPosition(c.matrixWorld); const l1 = A.distanceTo(B), l2 = B.distanceTo(C_); D.copy(target).sub(A); const d = clamp(D.length(), Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.004); D.normalize();
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); E.copy(pole).addScaledVector(D, -pole.dot(D)).normalize(); F.copy(D).multiplyScalar(x).addScaledVector(E, h).normalize(); // elbow or knee direction
  turnBone(a, Q.setFromUnitVectors(B.sub(A).normalize(), F)); a.updateMatrixWorld(true);
  B.setFromMatrixPosition(b.matrixWorld); C_.setFromMatrixPosition(c.matrixWorld); E.copy(A).addScaledVector(D, d).sub(B).normalize(); turnBone(b, Q.setFromUnitVectors(C_.sub(B).normalize(), E)); b.updateMatrixWorld(true);
}
const STAND = { hip: 0, lean: 0, twist: 0, kneel: 0, wide: 0, hold: 0, back: 0 };
export class Person {
  constructor(P, mat, seed = 0) {
    this.root = clone(P.scene); this.mesh = this.root.getObjectByName('person'); this.mesh.material = mat; this.mesh.castShadow = true; this.mesh.receiveShadow = true;
    const b = (this.b = {}); this.root.traverse((o) => { if (o.isBone) b[o.name.replace('mixamorig', '').replace(':', '')] = o; });
    this.mx = new THREE.AnimationMixer(this.root); this.act = ['idle', 'walk', 'run'].map((k) => { const a = this.mx.clipAction(P.clips[k]); a.play(); a.time = (seed * 0.37) % a.getClip().duration; return a; });
    Object.assign(this, { seed, p: V(), yaw: 0, v: 0, goal: V(), goalYaw: 0, max: 4, pose: { ...STAND }, want: { ...STAND }, hands: [V(), V()], handTo: [null, null], first: true }); this.root.scale.setScalar(0.96 + ((seed * 7.13) % 1) * 0.07);
  }
  put(x, y, z, yaw) { this.p.set(x, y, z); this.goal.copy(this.p); this.yaw = this.goalYaw = yaw; this.v = 0; this.first = true; }
  go(x, z, yaw, max = 4) { this.goal.set(x, this.p.y, z); this.goalYaw = yaw; this.max = max; }
  get there() { return Math.hypot(this.goal.x - this.p.x, this.goal.z - this.p.z) < 0.12; }
  update(dt) {
    const dx = this.goal.x - this.p.x, dz = this.goal.z - this.p.z, d = Math.hypot(dx, dz), want = Math.min(this.max, Math.sqrt(2 * 5 * d), d / Math.max(dt, 1e-3)); this.v += clamp(want - this.v, -9 * dt, 6 * dt); if (d < 0.02) this.v = 0;
    const st = Math.min(d, this.v * dt); if (d > 1e-4) { this.p.x += (dx / d) * st; this.p.z += (dz / d) * st; }
    const face = d > 0.45 ? Math.atan2(dx, dz) : this.goalYaw, turn = Math.atan2(Math.sin(face - this.yaw), Math.cos(face - this.yaw)); this.yaw += turn * (1 - Math.exp(-9 * dt));
    const v = this.v, run = ease(1.9, 3, v), move = ease(0.1, 0.8, v), [a, w, r] = this.act; a.weight = 1 - move; w.weight = move * (1 - run); r.weight = move * run; w.timeScale = Math.max(0.3, v / 1.45); r.timeScale = Math.max(0.5, v / 3.9);
    const k = this.first ? 1 : 1 - Math.exp(-11 * dt), still = 1 - move, P = this.pose; for (const q in P) P[q] = mix(P[q], this.want[q] * (q === 'hold' ? 1 : still), k);
    this.root.position.copy(this.p); this.root.rotation.y = this.yaw; this.mx.update(dt); this.root.updateMatrixWorld(true); this.bend(dt, still); this.first = false;
  }
  bend(dt, still) {
    const b = this.b, P = this.pose, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), rx = -fz, rz = fx, busy = Math.max(P.hip, P.kneel, P.wide, Math.abs(P.lean)); // forward and right on the ground
    const local = (f, r, y) => V(this.p.x + fx * f + rx * r, this.p.y + y, this.p.z + fz * f + rz * r);
    if (busy > 0.02) {
      const h = b.Hips, ax = V(-rx, 0, -rz); A.setFromMatrixPosition(h.matrixWorld); A.y -= P.hip; A.x -= fx * P.back; A.z -= fz * P.back; h.position.copy(h.parent.worldToLocal(A)); h.updateMatrixWorld(true); turnBone(h, new THREE.Quaternion().setFromAxisAngle(ax, P.lean * 0.3)); h.updateMatrixWorld(true);
      const q = new THREE.Quaternion().setFromAxisAngle(ax, P.lean * 0.24), t = new THREE.Quaternion().setFromAxisAngle(UP, P.twist * 0.33).multiply(q); for (const n of ['Spine', 'Spine1', 'Spine2']) { turnBone(b[n], t); b[n].updateMatrixWorld(true); } turnBone(b.Neck, q.setFromAxisAngle(ax, -P.lean * 0.28)); b.Neck.updateMatrixWorld(true);
      const w = Math.min(1, busy * 4) * still, pole = V(fx, 0.15, fz);
      if (w > 0.02) [['Left', -1], ['Right', 1]].forEach(([n, s]) => { // feet stay planted while the body works
        const foot = b[n + 'Foot'], now = V().setFromMatrixPosition(foot.matrixWorld), knee = s > 0, to = local(knee ? mix(-0.04, -0.46, P.kneel) : mix(0.04, 0.3, P.kneel), s * (0.12 + 0.12 * P.wide), knee ? mix(0.1, 0.13, P.kneel) : 0.1); now.lerp(to, w);
        foot.getWorldQuaternion(Q2); const fq = Q2.clone(); if (knee && P.kneel > 0.02) fq.premultiply(new THREE.Quaternion().setFromAxisAngle(ax, 1.1 * P.kneel));
        reach(b[n + 'UpLeg'], b[n + 'Leg'], foot, now, knee && P.kneel > 0.1 ? V(fx * 0.7, -0.9, fz * 0.7) : pole.clone().add(V(rx * s * 0.35, 0, rz * s * 0.35))); foot.parent.getWorldQuaternion(Q2); foot.quaternion.copy(Q2.invert().multiply(fq)); foot.updateMatrixWorld(true);
      });
    }
    if (P.hold > 0.02) for (const i of [0, 1]) if (this.handTo[i]) {
      const H = this.hands[i]; if (this.first || H.distanceTo(this.handTo[i]) > 2.5) H.copy(this.handTo[i]); else H.lerp(this.handTo[i], 1 - Math.exp(-30 * dt));
      const n = LIMB[i], hand = b[n[2]], s = i ? 1 : -1, to = V().setFromMatrixPosition(hand.matrixWorld).lerp(H, P.hold); reach(b[n[0]], b[n[1]], hand, to, V(rx * s * 0.8 - fx * 0.3, -0.75, rz * s * 0.8 - fz * 0.3));
    }
  }
}

// ---------- equipment
const metal = new THREE.MeshStandardMaterial({ color: 0x8d949b, metalness: 0.8, roughness: 0.35 }), black = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.6 }), red = new THREE.MeshStandardMaterial({ color: 0xb3121a, roughness: 0.35 });
const part = (g, geo, mat, x, y, z, rx = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = true; g.add(m); return m; };
function gunModel(mat) { // the socket is at the origin, the body along +z
  const g = new THREE.Group(); part(g, new THREE.CylinderGeometry(0.052, 0.06, 0.26, 14), mat, 0, 0, 0.2, Math.PI / 2); part(g, new THREE.CylinderGeometry(0.038, 0.034, 0.12, 12), metal, 0, 0, 0.05, Math.PI / 2); part(g, new THREE.BoxGeometry(0.035, 0.15, 0.05), black, 0, -0.1, 0.27); part(g, new THREE.CylinderGeometry(0.014, 0.014, 0.5, 8), black, 0, -0.2, 0.5, 1.15); return g;
}
function jackModel(mat) {
  const g = new THREE.Group(), arm = new THREE.Group(); part(g, new THREE.BoxGeometry(0.5, 0.05, 0.42), metal, 0, 0.1, 0); for (const z of [-0.24, 0.24]) part(g, new THREE.CylinderGeometry(0.09, 0.09, 0.05, 16), black, 0.12, 0.09, z, Math.PI / 2); part(g, new THREE.BoxGeometry(0.12, 0.05, 0.34), black, -0.28, 0.16, 0);
  for (const z of [-0.15, 0.15]) part(arm, new THREE.CylinderGeometry(0.02, 0.02, 1.05, 10), mat, 0.5, 0, z, 0, Math.PI / 2); part(arm, new THREE.CylinderGeometry(0.02, 0.02, 0.5, 10), black, 1.03, 0, 0, Math.PI / 2); arm.position.set(0.15, 0.14, 0); g.add(arm); g.userData.arm = arm; return g;
}
function bottleModel() { const g = new THREE.Group(); part(g, new THREE.CylinderGeometry(0.085, 0.085, 0.46, 16), red, 0, 0, 0); part(g, new THREE.CylinderGeometry(0.03, 0.05, 0.1, 10), black, 0, 0.27, 0); return g; }

// ---------- one team's crew for one stop
const KEYS = ['FL', 'FR', 'RL', 'RR'];
export class Crew {
  constructor(P, team, parent, onGun) {
    const [a, b] = kitOf(team), S = suit(a, b), trim = new THREE.MeshStandardMaterial({ color: b, roughness: 0.4 }); Object.assign(this, { group: new THREE.Group(), team, people: [], onGun, c: null, state: 'gone' }); parent.add(this.group); this.group.visible = false;
    const add = (role, o = {}) => { const p = new Person(P, S, this.people.length * 1.7 + 0.3); Object.assign(p, { role, s: 1, ...o }); this.people.push(p); this.group.add(p.root); p.tool = role === 'gun' ? gunModel(trim) : role.startsWith('jack') ? jackModel(trim) : role === 'guard' ? bottleModel() : null; if (p.tool) this.group.add(p.tool); };
    KEYS.forEach((k, i) => { for (const r of ['gun', 'off', 'on']) add(r, { k, s: i % 2 ? 1 : -1 }); }); add('jackF'); add('jackR'); for (const s of [-1, 1]) add('wing', { s }); for (const s of [-1, 1]) add('steady', { s }); add('guard');
  }
  garage(i, deep) { return this.world(-8 + ((i * 5.3) % 16), 0, this.box.side * (this.box.out + deep + ((i * 1.9) % 2.5))); }
  // box: where the car should stop { x, y, z, yaw, out: distance to the garage front }
  call(c, box) {
    this.end(); Object.assign(this, { c, box, state: 'out', t: 0, lock: 0, served: false, guns: 0, frame: new THREE.Matrix4().makeRotationY(box.yaw).setPosition(box.x, box.y, box.z) }); this.group.visible = true;
    const u = c.model.userData, piv = u.pivots; this.hub = {}; this.wheels = {};
    for (const k of KEYS) {
      const o = piv[k], old = new THREE.Group(), neu = new THREE.Group(); this.hub[k] = { x: o.position.x, y: o.userData.y, z: o.position.z }; old.add(o.children[0].clone()); neu.add(o.children[0].clone());
      neu.traverse((m) => { if (m.isMesh && m.geometry.type === 'RingGeometry') m.material = new THREE.MeshStandardMaterial({ color: COMPOUNDS[c.visit?.next || 'M'].color, roughness: 0.7, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); }); old.visible = false; this.group.add(old, neu); this.wheels[k] = { old, neu };
    }
    this.nose = u.box.max.x; this.tail = u.box.min.x;
    this.people.forEach((p, i) => { const q = this.garage(i, 2.5); p.put(q.x, q.y, q.z, box.face); p.wait = 0.15 + ((i * 0.61) % 1) * 1.3; p.leave = 0.5 + ((i * 0.83) % 1) * 1.6; p.handTo = [null, null]; p.wheel = p.jack = null; p.out = 0.4; p.want = { ...STAND }; Object.assign(p.pose, STAND); });
  }
  world(x, y, z, out = V()) { return out.set(x, y, z).applyMatrix4(this.frame); }
  get yaw() { return Math.atan2(this.frame.elements[8], this.frame.elements[10]); }
  end() {
    if (!this.c) return; for (const k of KEYS) { const o = this.c.model?.userData.pivots?.[k], w = this.wheels?.[k]; if (o) o.visible = true; if (w) this.group.remove(w.old, w.neu); } this.c = null; this.state = 'gone'; this.group.visible = false;
  }
  update(dt, time) {
    const c = this.c; if (!c) return; this.t += dt; const vis = c.visit, p = vis ? vis.progress : c.progress >= 0 ? c.progress : this.served ? 99 : -1;
    if (p >= 0 && p < 50) { this.served = true; this.lock = Math.min(1, this.lock + dt * 4); }
    if (this.state === 'out' && ((p > 50 && this.served) || (!vis && !c.car.inPit && this.t > 3))) { this.state = 'back'; this.t = 0; }
    if (this.served && this.state === 'out') { // everyone works from where the car really stopped
      const a = V(this.box.x, this.box.y, this.box.z).lerp(V(c.car.x, c.car.z, -c.car.y), this.lock), d = Math.atan2(Math.sin(c.car.hd - this.box.yaw), Math.cos(c.car.hd - this.box.yaw)); this.frame.makeRotationY(this.box.yaw + d * this.lock).setPosition(a);
    }
    const q = this.state === 'back' ? 99 : p, piv = c.model.userData.pivots, lift = q > 0.05 && q < STOP.down - 0.08 ? 0.07 : 0; let home = 0;
    if (q < 50) for (const [a, b] of [[STOP.up, STOP.gunOff], [STOP.on, STOP.gunOn]]) if (q > a && q < b && this.guns < a + 1) { this.guns = a + 1; this.onGun?.(this.box); }
    for (const k of KEYS) { piv[k].visible = !(q >= STOP.gunOff && q < STOP.on); this.wheels[k].old.visible = q >= STOP.gunOff; this.wheels[k].neu.visible = q < STOP.on; }
    this.people.forEach((m, i) => {
      if (this.state === 'out') { if (this.t > m.wait) this.work(m, q, time, lift); }
      else if (this.t > m.leave) { const g = this.garage(i, 4); m.go(g.x, g.z, this.box.face, 1.3 + ((i * 0.37) % 1) * 1.1); m.want = { ...STAND, hold: m.role === 'off' || m.tool ? 1 : 0 }; if (m.there) home++; }
      m.p.y = this.box.y; this.carry(m, q); m.update(dt);
    });
    if (this.state === 'back' && (home === this.people.length || this.t > 25)) this.end();
  }
  place(m, x, z, fx, fz, max = 4.4) { const w = this.world(x, 0, z); m.go(w.x, w.z, Math.atan2(fx, fz) + this.yaw, max); }
  set(m, o) { m.want = { ...STAND, ...o }; }
  work(m, p, time, lift) {
    const s = m.s, h = m.k && this.hub[m.k], z0 = h ? Math.abs(h.z) + 0.2 : 0, sway = Math.sin(time * 1.7 + m.seed * 5) * 0.03;
    if (m.role === 'gun') {
      const back = p > STOP.gunOn + 0.15, on = (p > STOP.up - 0.12 && p < STOP.gunOff) || (p > STOP.on - 0.06 && p < STOP.gunOn); this.place(m, h.x - 0.06, s * (z0 + (back ? 1.0 : 0.86)), 0, -s);
      m.out = mix(m.out, on ? 0 : p > STOP.gunOff && p < STOP.on ? 0.5 : 0.34 + sway, on ? 0.45 : 0.22); m.buzz = on ? Math.sin(time * 190) * 0.004 : 0;
      if (back) { this.set(m, { hip: 0.02, lean: 0.05, hold: 1 }); const low = this.world(h.x - 0.1, 1.0, s * (z0 + 0.75)), up = this.world(h.x - 0.3 * s, 2.02, s * (z0 + 0.9)); m.handTo = [low, up]; } // arm up: this corner is done
      else this.set(m, { hip: 0.44, lean: on ? 0.55 : 0.3, kneel: 1, hold: 1 });
    } else if (m.role === 'off') {
      const t = ease(STOP.gunOff, STOP.off, p), gone = ease(STOP.off, STOP.off + 0.5, p); this.place(m, h.x + 0.74 + 0.5 * gone, s * (z0 + 0.3 + 0.8 * t), -1, -s * 0.25, 3); this.set(m, { hip: mix(0.26 + sway, 0.12, gone), lean: mix(0.85, 0.5, gone), wide: 1, hold: 1, back: 0.1 });
      m.wheel = [h.x + 0.1 * t + 0.62 * ease(STOP.gunOff + 0.16, STOP.off, p) + 0.35 * gone, h.y + lift * (1 - t) + 0.05 * Math.sin(Math.PI * t), s * (Math.abs(h.z) + 0.42 * ease(STOP.gunOff, STOP.gunOff + 0.25, p) + 0.45 * t + 0.3 * gone)];
    } else if (m.role === 'on') {
      const t = ease(STOP.off - 0.16, STOP.on - 0.03, p), done = ease(STOP.on + 0.05, STOP.on + 0.5, p); this.place(m, h.x - 0.86 - 0.2 * done, s * (z0 + 0.72 - 0.42 * t + 0.35 * done), 1, -s * 0.35, p < 0 ? 4.4 : 3); this.set(m, { hip: mix(0.16 + sway, 0.26, t) * (1 - done * 0.8), lean: mix(0.5, 0.85, t) * (1 - done * 0.85), wide: 1, hold: 1 - done });
      m.wheel = m.there || p > 0 ? [h.x - 0.5 * (1 - ease(0.1, 0.9, t)), h.y + 0.09 * (1 - t) + lift * t, s * (Math.abs(h.z) + 0.72 * (1 - ease(0.35, 1, t)))] : null;
    } else if (m.role.startsWith('jack')) {
      const f = m.role === 'jackF' ? 1 : -1, e = f > 0 ? this.nose : this.tail, away = ease(STOP.gunOn + 0.02, STOP.down + 0.25, p) * (f > 0 ? 1 : 0.35), z = away * 1.75; this.place(m, e + f * (1.28 + away * 0.5), z, -f, 0, p > 0 ? 5 : 4.4);
      m.down = p >= 0 ? ease(0, STOP.up, p) * (1 - ease(STOP.gunOn + 0.02, STOP.down - 0.05, p)) : 0; this.set(m, { hip: 0.05 + 0.2 * m.down, lean: 0.25 + 0.45 * m.down, wide: 1, hold: 1 }); m.jack = [e + f * 0.12 + f * away * 0.6, z, f];
    } else if (m.role === 'wing') {
      this.place(m, this.nose - 0.42, s * 1.5, -0.1, -s); const w = p > 0 && p < 1.9 ? Math.sin(time * 14) * 0.03 : 0; this.set(m, p > 2.1 ? { hip: 0.02 } : { hip: 0.45, lean: 0.6, kneel: 1, hold: 1 }); m.handTo = [this.world(this.nose - 0.3, 0.3 + w, s * 1.0), this.world(this.nose - 0.55, 0.28 - w, s * 1.02)]; if (s < 0) m.handTo.reverse();
    } else if (m.role === 'steady') {
      const a = p >= 0 && p < 2.15 ? 1 : 0; this.place(m, -0.35, s * (a ? 0.98 : 1.75), 0.1, -s, 3); this.set(m, { hip: 0.06 * a, lean: 0.5 * a, wide: a, hold: a }); m.handTo = [this.world(-0.1, 0.8, s * 0.42), this.world(-0.6, 0.86, s * 0.34)]; if (s < 0) m.handTo.reverse();
    } else if (m.role === 'guard') { this.place(m, -2.2, 3.3 * this.box.side, 0.4, -this.box.side); this.set(m, { hold: 1, lean: 0.05 }); }
  }
  // tools and wheels follow the person, or the person's hands follow them
  carry(m, p) {
    const yaw = this.yaw, fx = Math.sin(m.yaw), fz = Math.cos(m.yaw), out = this.state === 'out', there = Math.hypot(m.p.x - m.goal.x, m.p.z - m.goal.z) < 0.6, at = (f, r, y) => V(m.p.x + fx * f - fz * r, m.p.y + y, m.p.z + fz * f + fx * r), g = m.tool;
    if (m.role === 'gun') {
      const h = this.hub[m.k], z0 = Math.abs(h.z) + 0.17, k = m.s;
      if (out && there && this.t > m.wait && p < STOP.gunOn + 0.15) { const o = m.out; this.world(h.x + (m.buzz || 0), h.y + (p > 0.1 ? 0.07 : 0) + o * 0.3, k * (z0 + o), g.position); g.rotation.set(0, yaw + (k > 0 ? 0 : Math.PI), 0); const y = g.position.y - this.box.y; m.handTo = [this.world(h.x - 0.02 * k, y + 0.05, k * (z0 + o + 0.14)), this.world(h.x + 0.02 * k, y - 0.1, k * (z0 + o + 0.28))]; }
      else { if (!(out && there && p > STOP.gunOn)) { m.want.hold = 1; m.handTo = [at(0.34, -0.1, 1.06), at(0.22, 0.14, 1.0)]; } const t = m.handTo[0]; if (g.position.distanceTo(t) > 1) g.position.copy(t); else g.position.lerp(t, 0.4); g.rotation.set(0, m.yaw + Math.PI, 0); }
    } else if (m.role === 'off' || m.role === 'on') {
      const r = m.role === 'off' ? 1 : -1, w = this.wheels[m.k][r > 0 ? 'old' : 'neu'];
      if (out && m.wheel && there) { const [X, Y, Z] = m.wheel, a = this.world(X + r * 0.3, Y + 0.19, Z + m.s * 0.1), b = this.world(X + r * 0.2, Y - 0.16, Z + m.s * 0.2); this.world(X, Y, Z, w.position); w.rotation.set(0, yaw, 0); m.handTo = r * m.s > 0 ? [a, b] : [b, a]; }
      else { if (r > 0 && out) { m.want.hold = 0; return; } w.position.copy(at(0.42, 0, 0.92)); w.rotation.set(0, m.yaw + Math.PI / 2, 0); m.want.hold = r < 0 && !out ? 0 : 1; m.handTo = [at(0.4, -0.27, 0.78), at(0.4, 0.27, 0.78)]; }
    } else if (m.role.startsWith('jack')) {
      const arm = g.userData.arm; if (out && there && m.jack) { const [x, z, f] = m.jack; this.world(x, 0, z, g.position); g.rotation.y = yaw + (f > 0 ? 0 : Math.PI); arm.rotation.z = mix(0.95, 0.42, m.down || 0); } else { g.position.copy(at(0.95, 0, 0)); g.rotation.y = m.yaw + Math.PI / 2; arm.rotation.z = 0.8; }
      g.updateMatrixWorld(true); const e = arm.localToWorld(V(1.03, 0, 0.2)), f = arm.localToWorld(V(1.03, 0, -0.2)), left = at(0, -1, 1); m.handTo = left.distanceTo(e) < left.distanceTo(f) ? [e, f] : [f, e]; m.want.hold = 1;
    } else if (m.role === 'guard') { g.position.copy(at(0.3, 0.02, 0.98)); g.rotation.set(0, m.yaw, 0.25); m.handTo = [at(0.28, -0.1, 1.2), at(0.28, 0.12, 0.86)]; m.want.hold = 1; }
  }
}

// ---------- people in the background: poses baked into a texture so dozens cost one draw call
export const CLIPS = { idle: 0, talk: 1, type: 2, walk: 3, crouch: 4 }; const FR = 24;
export function bakePeople(P) {
  const p = new Person(P, suit('#888', '#eee'), 0), geo = P.geo, n = geo.attributes.position.count, names = Object.keys(CLIPS), W = 2048, per = Math.ceil(n / W), H = per * FR * names.length, pos = new Float32Array(W * H * 4), nor = new Float32Array(W * H * 4);
  const len = { idle: 4, talk: 3.2, type: 2, walk: P.clips.walk.duration, crouch: 3 }, v = V(), no = V(), sm = new THREE.Matrix4(), N3 = new THREE.Matrix3(), sk = p.mesh.skeleton, SI = geo.attributes.skinIndex.array, SW = geo.attributes.skinWeight.array, PA = geo.attributes.position.array, NA = geo.attributes.normal.array; p.root.scale.setScalar(1);
  names.forEach((c, ci) => {
    p.put(0, 0, 0, 0);
    for (let f = 0; f < FR; f++) {
      const t = (f / FR) * len[c], a = (f / FR) * Math.PI * 2, s = Math.sin(a), s2 = Math.sin(a * 2 + 1); p.pose = { ...STAND }; p.want = { ...STAND }; p.first = true; p.handTo = [null, null]; const set = (o, l, r) => { Object.assign(p.want, o); p.handTo = [V(...l), V(...r)]; };
      if (c === 'talk') set({ hold: 1, twist: s * 0.15, lean: 0.04 }, [0.2 + 0.05 * s, 1.12 + 0.1 * s2, 0.34], [-0.22 - 0.06 * s2, 1.05 + 0.14 * s, 0.32]);
      else if (c === 'type') set({ hold: 1, lean: 0.3, twist: s * 0.06 }, [0.14 + 0.02 * s2, 1.04 + 0.015 * Math.sin(a * 6), 0.5], [-0.14 + 0.03 * s, 1.04 + 0.015 * Math.sin(a * 5), 0.5]);
      else if (c === 'crouch') set({ hip: 0.45, kneel: 1, lean: 0.55 + 0.05 * s, hold: 1 }, [0.14, 0.5 + 0.06 * s, 0.55], [-0.14 + 0.05 * s2, 0.42 + 0.05 * s2, 0.55]);
      else if (c === 'idle') set({ hold: 1, lean: -0.03, twist: s * 0.05 }, [-0.06, 1.13, 0.2], [0.07, 1.08, 0.23]); // arms crossed
      if (c === 'walk') { p.act[0].weight = p.act[2].weight = 0; p.act[1].weight = 1; p.act[1].time = t; p.mx.update(0); p.root.position.set(0, 0, 0); p.root.rotation.y = 0; p.root.updateMatrixWorld(true); } else { p.act[0].time = 0.5 + 0.05 * s; p.update(0.0001); }
      sk.update(); const M = sk.boneMatrices;
      for (let i = 0; i < n; i++) {
        const e = sm.elements; e.fill(0); for (let k = 0; k < 4; k++) { const w = SW[i * 4 + k]; if (!w) continue; const o = SI[i * 4 + k] * 16; for (let q = 0; q < 16; q++) e[q] += M[o + q] * w; }
        v.fromArray(PA, i * 3).applyMatrix4(sm); no.fromArray(NA, i * 3).applyMatrix3(N3.setFromMatrix4(sm)).normalize(); const o = ((ci * FR + f) * per * W + i) * 4; pos[o] = v.x; pos[o + 1] = v.y; pos[o + 2] = v.z; nor[o] = no.x; nor[o + 1] = no.y; nor[o + 2] = no.z;
      }
    }
  });
  const tex = (d) => { const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; }; return { tp: tex(pos), tn: tex(nor), W, per, len: names.map((k) => len[k]), geo };
}
// list: [{ x, y, z, yaw, clip, team, path: [x, z, x, z] for walkers }]
export function crowd(bake, list) {
  const n = list.length, src = bake.geo, geo = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'aPart']) geo.setAttribute(k, src.attributes[k]); geo.setIndex(src.index); const a = new Float32Array(n * 2), c1 = new Float32Array(n * 3), c2 = new Float32Array(n * 3), col = new THREE.Color();
  list.forEach((p, i) => { a.set([CLIPS[p.clip], (i * 0.618) % 1], i * 2); const [u, v] = kitOf(p.team); col.set(u).toArray(c1, i * 3); col.set(v).toArray(c2, i * 3); }); geo.setAttribute('aWho', new THREE.InstancedBufferAttribute(a, 2)); geo.setAttribute('aC1', new THREE.InstancedBufferAttribute(c1, 3)); geo.setAttribute('aC2', new THREE.InstancedBufferAttribute(c2, 3));
  const U = { uP: { value: bake.tp }, uN: { value: bake.tn }, uT: { value: 0 }, uLen: { value: bake.len }, uLit: LIT }, mat = patch(new THREE.MeshStandardMaterial({ roughness: 0.9 }), 'crowdsuit', {
    uniforms: U,
    vertHead: `attribute float aPart; attribute vec2 aWho; attribute vec3 aC1, aC2; varying float vPart; varying vec3 vBind, vC1, vC2; uniform highp sampler2D uP, uN; uniform float uT; uniform float uLen[5];
      vec3 pick(highp sampler2D t, float f) { int i = gl_VertexID, r = int(aWho.x + 0.5) * ${FR * bake.per} + int(f + 0.5) * ${bake.per} + i / ${bake.W}; return texelFetch(t, ivec2(i % ${bake.W}, r), 0).xyz; }
      float fr() { return mod(uT / uLen[int(aWho.x + 0.5)] + aWho.y, 1.0) * ${FR}.0; }`,
    vert: { beginnormal_vertex: `vec3 objectNormal = pick(uN, mod(floor(fr()), ${FR}.0));`, begin_vertex: `float ff = fr(); vec3 transformed = mix(pick(uP, mod(floor(ff), ${FR}.0)), pick(uP, mod(floor(ff) + 1.0, ${FR}.0)), fract(ff)); vPart = aPart; vBind = position; vC1 = aC1; vC2 = aC2;` },
    fragHead: 'varying float vPart; varying vec3 vBind, vC1, vC2; uniform float uLit;\n#define uSuit vC1\n#define uTrim vC2', ...suitCode,
  });
  const m = new THREE.InstancedMesh(geo, mat, n), o = new THREE.Object3D(); m.frustumCulled = false; const put = (i, x, y, z, yaw) => { o.position.set(x, y, z); o.rotation.set(0, yaw, 0); o.scale.setScalar(0.95 + ((i * 0.37) % 1) * 0.09); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }; list.forEach((p, i) => put(i, p.x, p.y, p.z, p.yaw));
  m.userData.update = (time) => {
    U.uT.value = time; let any = false;
    list.forEach((p, i) => { if (!p.path) return; any = true; const [ax, az, bx, bz] = p.path, l = Math.hypot(bx - ax, bz - az), d = (time * 1.35 + i * 7) % (2 * l), back = d >= l, f = back ? 2 - d / l : d / l; put(i, ax + (bx - ax) * f, p.y, az + (bz - az) * f, Math.atan2(bx - ax, bz - az) + (back ? Math.PI : 0)); }); if (any) m.instanceMatrix.needsUpdate = true;
  };
  return m;
}
