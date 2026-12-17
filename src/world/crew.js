// People: the pit crew that runs out, changes four wheels and walks back, and the bodies used for everyone in the garages.
// The character is the Mixamo "X Bot" with its idle, walk and run; every working pose is worked out live from where the hands and feet need to be.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { STOP } from '../sim/pit.js';
import { COMPOUNDS } from '../sim/params.js';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';
import { patch, canvasTexture, grab } from './util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const A = V(), B = V(), C_ = V(), D = V(), E = V(), F = V(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), M4 = new THREE.Matrix4(), UP = V(0, 1, 0);

// ---------- the character: one skinned mesh in overalls, gloves, boots and a helmet
let proto = null;
export function loadPerson(base) { return (proto ||= build(base)); }
async function build(base) {
  const gltf = await new GLTFLoader().parseAsync(await (await grab(`${base}models/crew.glb`)).arrayBuffer(), `${base}models/`), scene = gltf.scene, skins = []; scene.traverse((o) => o.isSkinnedMesh && skins.push(o)); scene.updateMatrixWorld(true);
  const sk = skins[0].skeleton, names = sk.bones.map((b) => b.name.replace('mixamorig', '').replace(':', ''));
  // the character is a slim robot: give it the straight, loose outline of somebody in fireproof overalls
  const rest = names.map((_, i) => V().setFromMatrixPosition(sk.boneInverses[i].clone().invert())), at = (n) => rest[names.indexOf(n)], tube = { Arm: ['ForeArm', 0.066, 0.056], ForeArm: ['Hand', 0.056, 0.044], UpLeg: ['Leg', 0.102, 0.078], Leg: ['Foot', 0.077, 0.066] }, ax = V(), rv = V(), rv2 = V();
  const tn = V(), shape = (p, name, k) => { // moves a point onto the outline and leaves the cloth's smooth normal in tn
    tn.set(0, 0, 0);
    const side = /^(Left|Right)(Arm|ForeArm|UpLeg|Leg)$/.exec(name);
    if (side) { const a = at(name), [to, r0, r1] = tube[side[2]], b = at(side[1] + to); ax.copy(b).sub(a); const l = ax.length(); ax.normalize(); rv.copy(p).sub(a); const s = rv.dot(ax), u = clamp(s / l, 0, 1); rv.addScaledVector(ax, -s); const r = rv.length() || 1e-4, R = mix(r0, r1, u) * k; tn.copy(rv).divideScalar(r); p.addScaledVector(rv, (mix(r, R, 0.97) - r) / r); }
    else if (/Spine|Hips|Shoulder/.test(name)) { const y = p.y, W = y < 1.0 ? mix(0.168, 0.16, clamp((y - 0.82) / 0.18, 0, 1)) : mix(0.16, 0.188, clamp((y - 1.0) / 0.3, 0, 1)), Z = y < 1.1 ? 0.118 : 0.125, z0 = at('Spine').z, zz = p.z - z0, e = Math.hypot(p.x / W, zz / Z) || 1e-4; if (y < 1.4 && Math.abs(p.x) < 0.24) { const a = 0.97 * (1 - clamp((y - 1.28) / 0.12, 0, 1)) * clamp((y - 0.8) / 0.08, 0, 1), f = mix(1, k / e, a); p.x *= f; p.z = z0 + zz * f; tn.set(p.x / (W * W), 0, (p.z - z0) / (Z * Z)).normalize().multiplyScalar(a); } }
    else if (name === 'Neck') { const n = at('Neck'), r = Math.hypot(p.x, p.z - n.z) || 1e-4, R = mix(0.086, 0.056, Math.sqrt(clamp((p.y - n.y + 0.02) / 0.1, 0, 1))), f = mix(r, R, 0.9) / r; p.x *= f; p.z = n.z + (p.z - n.z) * f; }
    return p;
  };
  const geos = skins.map((m, mi) => {
    const g = new THREE.BufferGeometry(), s = m.geometry, n = s.attributes.position.count, P = new Float32Array(n * 3), N = new Float32Array(n * 3), S = new Float32Array(n * 3), J = new Uint16Array(n * 4), WT = new Float32Array(n * 4), part = new Float32Array(n), remap = m.skeleton.bones.map((b) => sk.bones.findIndex((q) => q.name === b.name));
    for (let i = 0; i < n; i++) {
      let top = 0, tw = -1;
      for (let k = 0; k < 4; k++) { const j = remap[s.attributes.skinIndex.getComponent(i, k)], w = s.attributes.skinWeight.getComponent(i, k); J[i * 4 + k] = Math.max(0, j); WT[i * 4 + k] = w; if (w > tw) { tw = w; top = j; } }
      const nm = names[top] || '', p = /Hand/.test(nm) ? 1 : /Foot|Toe/.test(nm) ? 2 : /Head|Eye/.test(nm) ? 3 : /Neck/.test(nm) ? 10 : 0;
      const x = s.attributes.position.getX(i), y = s.attributes.position.getY(i), z = s.attributes.position.getZ(i), a = s.attributes.normal.getX(i), b = s.attributes.normal.getY(i), c = s.attributes.normal.getZ(i);
      const puff = p === 10 ? 0.004 : p === 1 ? 0.006 : p === 2 ? 0.012 : p === 3 ? -0.002 : 0.004 + 0.004 * Math.sin(y * 46 + x * 21) * Math.sin(z * 40 + y * 13 + x * 33); // loose overalls
      const q = shape(rv2.set(x, y, z), nm, mi ? 1 : 0.985); S.set([tn.x, tn.y, tn.z], i * 3); P.set([q.x + a * puff, q.y + b * puff, q.z + c * puff], i * 3); N.set([a, b, c], i * 3); part[i] = p;
    }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(WT, 4)); g.setAttribute('aPart', new THREE.BufferAttribute(part, 1)); g.setIndex(Array.from(s.index.array)); g.computeVertexNormals(); const no = g.attributes.normal; for (let i = 0; i < n; i++) { const w = Math.hypot(S[i * 3], S[i * 3 + 1], S[i * 3 + 2]); if (w < 0.01) continue; const a = 0.8 * w; rv.fromArray(S, i * 3).divideScalar(w); rv2.fromBufferAttribute(no, i); if (rv2.dot(rv) < -0.2) rv2.negate(); rv2.lerp(rv, a).normalize(); no.setXYZ(i, rv2.x, rv2.y, rv2.z); } return g;
  });
  const head = names.indexOf('Head'), hp = V().setFromMatrixPosition(sk.boneInverses[head].clone().invert());
  const hat = (geo, part, x, y, z) => {
    geo.deleteAttribute('uv'); geo.translate(hp.x + x, hp.y + y, hp.z + z); const n = geo.attributes.position.count, J = new Uint16Array(n * 4), WT = new Float32Array(n * 4); for (let i = 0; i < n; i++) { J[i * 4] = head; WT[i * 4] = 1; }
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(WT, 4)); geo.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(n).fill(part), 1)); return geo;
  };
  const shell = new THREE.SphereGeometry(0.131, 22, 16), chin = shell.attributes.position; for (let i = 0; i < chin.count; i++) if (chin.getY(i) < -0.02 && chin.getZ(i) > 0) chin.setZ(i, chin.getZ(i) * 1.12); shell.scale(0.94, 1.1, 1.1); shell.computeVertexNormals(); const visor = new THREE.SphereGeometry(0.1335, 18, 6, 0.3, Math.PI - 0.6, 1.2, 0.5); visor.scale(0.95, 1.1, 1.12); geos.push(hat(shell, 4, 0, 0.085, 0.012), hat(visor, 5, 0, 0.085, 0.014));
  const keep = skins[0], helmets = mergeGeometries(geos), skull = new THREE.SphereGeometry(0.098, 18, 14), sp = skull.attributes.position; // a plain human head for everybody without a helmet
  for (let i = 0; i < sp.count; i++) { let x = sp.getX(i) * 0.8, y = sp.getY(i) * 1.24, z = sp.getZ(i) * 1.02; if (y < -0.02) { const t = (-y - 0.02) / 0.1; x *= 1 - 0.28 * t; z = z > 0 ? z * (1 - 0.1 * t) : z * (1 - 0.45 * t); } if (z > 0.07) z += 0.02 * Math.exp(-((x / 0.014) ** 2) - ((y + 0.012) / 0.024) ** 2); sp.setXYZ(i, x, y, z); } skull.computeVertexNormals();
  const hair = new THREE.SphereGeometry(0.104, 16, 8, 0, Math.PI * 2, 0, 1.75); hair.scale(0.84, 1.16, 1.06); hair.rotateX(-0.42); const cap = new THREE.SphereGeometry(0.106, 18, 7, 0, Math.PI * 2, 0, 1.5); cap.scale(0.86, 1.05, 1.08); cap.rotateX(-0.08); const brim = new THREE.CylinderGeometry(0.084, 0.084, 0.007, 16, 1, false, -1.35, 2.7); brim.scale(0.92, 1, 1.25); brim.rotateX(0.16);
  const cups = [-1, 1].map((s) => { const g = new THREE.CylinderGeometry(0.036, 0.04, 0.03, 12); g.rotateZ(Math.PI / 2); return hat(g, 7, s * 0.09, 0.09, 0.0); }), bar = new THREE.TorusGeometry(0.102, 0.009, 6, 16, Math.PI); bar.scale(0.92, 1.22, 1); const mic = new THREE.CylinderGeometry(0.004, 0.004, 0.11, 5); mic.rotateX(Math.PI / 2 - 0.35);
  const geo = mergeGeometries([helmets, hat(skull, 6, 0, 0.1, 0.012), hat(hair, 8, 0, 0.115, 0.0), hat(cap, 9, 0, 0.128, 0.006), hat(brim, 9, 0, 0.142, 0.075), ...cups, hat(bar, 7, 0, 0.1, 0.0), hat(mic, 7, -0.07, 0.045, 0.06)]); for (const m of skins.slice(1)) m.removeFromParent(); eyeY.value = hp.y + 0.112; keep.geometry = helmets; keep.frustumCulled = false; keep.name = 'person'; const clips = {}; for (const a of gltf.animations) clips[a.name] = a;
  return { scene, geo, clips };
}
// Colours a person by body part. vLook.x: 0 helmet, 1 cap and headset, 2 headset, 3 cap, 4 bare head; vLook.y: 1 for team shirt and trousers instead of overalls.
const suitCode = {
  frag: {
    map_fragment: `vec3 sc = uSuit, skin = mix(vec3(0.56, 0.33, 0.23), vec3(0.13, 0.066, 0.042), vSk * vSk); float yy = vBind.y, ax = abs(vBind.x), rough = 0.88, fold = 0.9 + 0.07 * sin(yy * 46.0 + vBind.x * 21.0) * sin(vBind.z * 40.0 + yy * 19.0); bool shirt = vLook.y > 0.5;
    if (vPart < 0.5) {
      if (shirt) { if (yy < 0.965) sc = vec3(0.017, 0.019, 0.026); if (yy < 0.975 && yy > 0.94) sc = vec3(0.008); if (yy > 1.2 && ax < 0.3 && vBind.z < 0.0 && yy > 1.39) sc = uTrim; if (ax > 0.4 && ax < 0.415) sc = uTrim; if (ax > 0.415) { sc = skin; fold = 1.0; } }
      else { if (yy > 1.4 && ax < 0.36) sc = uTrim; if (yy < 0.93 && ax > 0.155 && ax < 0.3) sc = uTrim; if (ax > 0.6) sc = uTrim; if (yy < 0.975 && yy > 0.94) sc = vec3(0.02); if (yy < 0.58 && yy > 0.43 && vBind.z > 0.01) sc = vec3(0.022); if (yy < 0.2) sc = vec3(0.02); }
      vec2 nm = vBind.z < 0.0 ? vec2(0.5 - vBind.x / 0.3, (yy - 1.235) / 0.065) : vec2(0.5 + (vBind.x - 0.07) / 0.11, (yy - 1.27) / 0.026); /* the team's name across the back and small on the chest */
      if (ax < 0.16 && nm.x > 0.0 && nm.x < 1.0 && nm.y > 0.0 && nm.y < 1.0 && vRow >= 0.0) sc = mix(sc, dot(sc, vec3(0.33)) > 0.3 ? vec3(0.02) : vec3(0.8), texture2D(uNames, vec2(nm.x, 1.0 - (vRow + 1.0 - nm.y) / NROWS)).r);
      sc *= fold;
    }
    else if (vPart < 1.5) sc = shirt ? skin : vec3(0.025); else if (vPart < 2.5) sc = vec3(0.016); else if (vPart < 3.5) sc = vec3(0.02);
    else if (vPart < 4.5) { sc = abs(vBind.x) < 0.024 ? uTrim : uSuit * 1.1; rough = 0.22; } else if (vPart < 5.5) { sc = vec3(0.012); rough = 0.07; }
    else if (vPart < 6.5) { sc = skin; rough = 0.6; vec2 e = vec2(ax - 0.032, yy - EYE); if (vBind.z > 0.04) { sc *= 1.0 - 0.75 * smoothstep(0.017, 0.006, length(e * vec2(0.75, 1.7))); sc *= 1.0 - 0.35 * smoothstep(0.004, 0.0, abs(yy - EYE - 0.018)) * step(ax, 0.052) * step(0.014, ax); sc = mix(sc, vec3(0.28, 0.1, 0.085), 0.6 * smoothstep(0.006, 0.002, abs(yy - EYE + 0.068)) * step(ax, 0.024)); } if (fract(vSk * 7.3) > 0.6 && yy < EYE - 0.045 && vBind.z > -0.02) sc = mix(sc, vec3(0.05, 0.032, 0.022), 0.7); }
    else if (vPart < 7.5) { sc = vec3(0.02, 0.021, 0.024); rough = 0.35; } else if (vPart < 8.5) { float h = fract(vSk * 13.7); if ((vLook.x > 0.5 && vLook.x < 1.5 || vLook.x > 2.5 && vLook.x < 3.5) && yy > EYE + 0.035) discard; sc = h < 0.45 ? vec3(0.018, 0.012, 0.009) : h < 0.75 ? vec3(0.07, 0.04, 0.022) : h < 0.9 ? vec3(0.2, 0.13, 0.06) : vec3(0.22); } else if (vPart < 9.5) { sc = uSuit; if (vBind.z > 0.03 && ax < 0.03 && yy < EYE + 0.085 && yy > EYE + 0.055) sc = uTrim; } else sc = vLook.x < 0.5 ? vec3(0.02) : yy < EYE - 0.185 ? uSuit : skin;
    diffuseColor.rgb = sc;`,
    roughnessmap_fragment: 'float roughnessFactor = rough;', opaque_fragment: 'outgoingLight += diffuseColor.rgb * uLit * 0.55;\n@',
  },
};
export const LIT = { value: 0.1 }; // garage and pit-lane lamps
// overalls and trim per team, then the people who belong to the circuit
const KIT = { McLaren: ['#d85a00', '#121316'], Mercedes: ['#15181c', '#00b8a4'], 'Red Bull Racing': ['#101b3f', '#d8142e'], Ferrari: ['#b80d18', '#f3e9e0'], Williams: ['#0a2a7a', '#e8eefc'], 'Racing Bulls': ['#e8ebf2', '#1e3fb4'], 'Aston Martin': ['#00493f', '#c9e000'], 'Haas F1 Team': ['#1b1c1f', '#d7dade'], Audi: ['#c9ccd0', '#c81020'], Alpine: ['#0b3f9c', '#ff7fc0'], Cadillac: ['#141416', '#d6d8db'], marshal: ['#e25a08', '#f2f2ee'], press: ['#b9c21a', '#1d1f24'] };
export const kitOf = (team) => KIT[team] || ['#222', '#ddd'];
const ROWS = Object.keys(KIT), NAMES = { value: null }, rowOf = (team) => (team === 'press' ? -1 : ROWS.indexOf(team));
const nameArt = () => (NAMES.value ||= canvasTexture(512, 80 * ROWS.length, (c, w) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, 80 * ROWS.length); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; ROWS.forEach((t, i) => { const s = t.replace(' F1 Team', '').replace(' Racing', '').toUpperCase(); c.font = '700 84px "Titillium Web", system-ui'; const l = c.measureText(s).width; c.save(); c.translate(256, i * 80 + 45); c.scale(Math.min(1.25, 490 / l), 1); c.fillText(s, 0, 0); c.restore(); }); }, { srgb: false, wrap: false }));
const eyeY = { value: 1.6 }, consts = () => `\n#define NROWS ${ROWS.length}.0\n#define EYE ${eyeY.value.toFixed(4)}\nuniform sampler2D uNames;`;
const suits = new Map();
function suit(color, trim, row = -1) {
  const k = color + trim + row; if (!suits.has(k)) { nameArt(); suits.set(k, patch(new THREE.MeshStandardMaterial({ roughness: 0.9 }), 'suit', { uniforms: { uSuit: { value: new THREE.Color(color) }, uTrim: { value: new THREE.Color(trim) }, vRow: { value: row }, uNames: NAMES, uLit: LIT }, vertHead: 'attribute float aPart; varying float vPart; varying vec3 vBind;', vert: { begin_vertex: '@\nvPart = aPart; vBind = position;' }, fragHead: `varying float vPart; varying vec3 vBind; uniform vec3 uSuit, uTrim; uniform float uLit, vRow;${consts()}\n#define vLook vec2(0.0)\n#define vSk 0.3`, ...suitCode })); }
  return suits.get(k);
}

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
    const [a, b] = kitOf(team), S = suit(a, b, rowOf(team)), trim = new THREE.MeshStandardMaterial({ color: b, roughness: 0.4 }); Object.assign(this, { group: new THREE.Group(), team, people: [], onGun, c: null, state: 'gone' }); parent.add(this.group); this.group.visible = false;
    const add = (role, o = {}) => { const p = new Person(P, S, this.people.length * 1.7 + 0.3); Object.assign(p, { role, s: 1, ...o }); this.people.push(p); this.group.add(p.root); p.tool = role === 'gun' ? gunModel(trim) : role.startsWith('jack') ? jackModel(trim) : role === 'guard' ? bottleModel() : null; if (p.tool) this.group.add(p.tool); };
    KEYS.forEach((k, i) => { for (const r of ['gun', 'off', 'on']) add(r, { k, s: i % 2 ? 1 : -1 }); }); add('jackF'); add('jackR'); for (const s of [-1, 1]) add('wing', { s }); for (const s of [-1, 1]) add('steady', { s }); add('guard');
  }
  garage(i, deep) { return this.world(-8 + ((i * 5.3) % 16), 0, this.box.side * (this.box.out + deep + ((i * 1.9) % 2.5))); }
  // box: where the car should stop { x, y, z, yaw, out: distance to the garage front }
  call(c, box) {
    this.end(); Object.assign(this, { c, box, state: 'out', t: 0, lock: 0, served: false, guns: {}, again: 0, frame: new THREE.Matrix4().makeRotationY(box.yaw).setPosition(box.x, box.y, box.z) }); this.group.visible = true;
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
    const q = this.state === 'back' ? 99 : p, qk = {}, piv = c.model.userData.pivots, lift = q > 0.05 && q < STOP.down - 0.08 ? 0.07 : 0; let home = 0; KEYS.forEach((k, i) => { qk[k] = vis && q >= 0 && q < 50 ? vis.corner(i) : q; }); // every corner works at its own pace
    for (const k of KEYS) { const e = qk[k], n = e >= STOP.on && e < STOP.gunOn ? 2 : e > STOP.up && e < STOP.gunOff ? 1 : 0, h = this.hub[k]; if (n && (this.guns[k] || 0) < n) { this.guns[k] = n; this.onGun?.(this.world(h.x, 0.4, h.z), 0.36); } else if (n === 2 && vis?.held(KEYS.indexOf(k)) && this.t > (this.again || 0)) { this.again = this.t + 0.55; this.onGun?.(this.world(h.x, 0.4, h.z), 0.3); } }
    for (const k of KEYS) { const e = qk[k]; piv[k].visible = !(e >= STOP.gunOff && e < STOP.on); this.wheels[k].old.visible = e >= STOP.gunOff; this.wheels[k].neu.visible = e < STOP.on; }
    this.people.forEach((m, i) => {
      if (this.state === 'out') { if (this.t > m.wait) this.work(m, m.k ? qk[m.k] : q, time, lift); }
      else if (this.t > m.leave) { const g = this.garage(i, 4); m.go(g.x, g.z, this.box.face, 1.3 + ((i * 0.37) % 1) * 1.1); m.want = { ...STAND, hold: m.role === 'off' || m.tool ? 1 : 0 }; if (m.there) home++; }
      m.p.y = this.box.y; this.carry(m, m.k ? qk[m.k] : q); m.update(dt);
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

// ---------- people in the background: poses baked into a texture so a whole pit lane costs a few draw calls
export const CLIPS = { idle: 0, talk: 1, type: 2, walk: 3, crouch: 4, sit: 5, rest: 6, desk: 7, work: 8 }, HELMET = 0, CAP_SET = 1, SET = 2, CAP = 3, BARE = 4; const FR = 16;
const SHOWN = [[3, 4, 5], [6, 7, 8, 9], [6, 7, 8], [6, 8, 9], [6, 8]]; // head parts per kind of headgear
// Fewer triangles on the same vertices, one part at a time so that hidden parts never drag others along.
async function lighter(geo, share, error) {
  await MeshoptSimplifier.ready; const I = geo.index.array, A_ = geo.attributes.aPart.array, P = geo.attributes.position.array, groups = new Map(), out = [];
  for (let t = 0; t < I.length; t += 3) { const p = A_[I[t]], k = p > 3 && p < 10 ? p : 0; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(I[t], I[t + 1], I[t + 2]); }
  for (const g of groups.values()) { const n = Math.max(24, Math.floor((g.length * share) / 3)) * 3, [r] = MeshoptSimplifier.simplify(new Uint32Array(g), P, 3, Math.min(n, g.length), error); for (const v of r) out.push(v); } return new THREE.BufferAttribute(new Uint16Array(out), 1);
}
export async function bakePeople(P) {
  const p = new Person(P, suit('#888', '#eee'), 0), geo = P.geo, n = geo.attributes.position.count, names = Object.keys(CLIPS), W = 2048, per = Math.ceil(n / W), H = per * FR * names.length, pos = new Uint16Array(W * H * 4), nor = new Uint8Array(W * H * 4), half = THREE.DataUtils.toHalfFloat;
  const len = { idle: 4, talk: 3.2, type: 2, walk: P.clips.walk.duration, crouch: 3, sit: 4, rest: 5, desk: 2.6, work: 2.4 }, e = new Float32Array(16), sk = p.mesh.skeleton, SI = geo.attributes.skinIndex.array, SW = geo.attributes.skinWeight.array, PA = geo.attributes.position.array, NA = geo.attributes.normal.array; p.root.scale.setScalar(1);
  names.forEach((c, ci) => {
    p.put(0, 0, 0, 0);
    for (let f = 0; f < FR; f++) {
      const t = (f / FR) * len[c], a = (f / FR) * Math.PI * 2, s = Math.sin(a), s2 = Math.sin(a * 2 + 1); p.pose = { ...STAND }; p.want = { ...STAND }; p.first = true; p.handTo = [null, null]; const set = (o, l, r) => { Object.assign(p.want, o); p.handTo = [V(...l), V(...r)]; };
      if (c === 'talk') set({ hold: 1, twist: s * 0.15, lean: 0.04 }, [0.2 + 0.05 * s, 1.12 + 0.1 * s2, 0.34], [-0.22 - 0.06 * s2, 1.05 + 0.14 * s, 0.32]);
      else if (c === 'type') set({ hold: 1, lean: 0.3, twist: s * 0.06 }, [0.14 + 0.02 * s2, 1.04 + 0.015 * Math.sin(a * 5), 0.5], [-0.14 + 0.03 * s, 1.04 + 0.015 * Math.sin(a * 4), 0.5]);
      else if (c === 'work') set({ hold: 1, lean: 0.75 + 0.04 * s, wide: 0.6, hip: 0.08, twist: s2 * 0.08 }, [0.18 + 0.05 * s, 0.82 + 0.03 * s2, 0.56], [-0.16 + 0.06 * s2, 0.8 + 0.04 * s, 0.58]);
      else if (c === 'crouch') set({ hip: 0.45, kneel: 1, lean: 0.55 + 0.05 * s, hold: 1 }, [0.14, 0.5 + 0.06 * s, 0.55], [-0.14 + 0.05 * s2, 0.42 + 0.05 * s2, 0.55]);
      else if (c === 'sit') set({ hip: 0.43, back: 0.4, wide: 0.5, lean: 0.35 + 0.03 * s, hold: 1, twist: s * 0.08 }, [0.17, 0.62, 0.04], [-0.17, 0.62, 0.04]);
      else if (c === 'rest') set({ hip: 0.43, back: 0.4, wide: 0.35, lean: -0.06 + 0.02 * s, hold: 1, twist: s * 0.12 }, [-0.07, 0.83, -0.18], [0.08, 0.78, -0.15]);
      else if (c === 'desk') set({ hip: 0.43, back: 0.4, wide: 0.2, lean: 0.12 + 0.02 * s, hold: 1, twist: s * 0.1 }, [0.17 + 0.03 * s2, 0.76 + 0.012 * Math.sin(a * 5), 0.06], [-0.15 + 0.04 * s, 0.76 + 0.012 * Math.sin(a * 4), 0.07]);
      else if (c === 'idle') set({ hold: 1, lean: -0.03, twist: s * 0.05 }, [-0.06, 1.13, 0.2], [0.07, 1.08, 0.23]); // arms crossed
      if (c === 'walk') { p.act[0].weight = p.act[2].weight = 0; p.act[1].weight = 1; p.act[1].time = t; p.mx.update(0); p.root.position.set(0, 0, 0); p.root.rotation.y = 0; p.root.updateMatrixWorld(true); } else { p.act[0].time = 0.5 + 0.05 * s; p.update(0.0001); }
      sk.update(); const M = sk.boneMatrices;
      for (let i = 0; i < n; i++) {
        e.fill(0); for (let k = 0; k < 4; k++) { const w = SW[i * 4 + k]; if (!w) continue; const o = SI[i * 4 + k] * 16; for (let q = 0; q < 15; q++) e[q] += M[o + q] * w; }
        const x = PA[i * 3], y = PA[i * 3 + 1], z = PA[i * 3 + 2], a1 = NA[i * 3], b1 = NA[i * 3 + 1], c1 = NA[i * 3 + 2], nx = e[0] * a1 + e[4] * b1 + e[8] * c1, ny = e[1] * a1 + e[5] * b1 + e[9] * c1, nz = e[2] * a1 + e[6] * b1 + e[10] * c1, l = 127 / (Math.hypot(nx, ny, nz) || 1), o = ((ci * FR + f) * per * W + i) * 4;
        pos[o] = half(e[0] * x + e[4] * y + e[8] * z + e[12]); pos[o + 1] = half(e[1] * x + e[5] * y + e[9] * z + e[13]); pos[o + 2] = half(e[2] * x + e[6] * y + e[10] * z + e[14]); nor[o] = 128 + nx * l; nor[o + 1] = 128 + ny * l; nor[o + 2] = 128 + nz * l;
      }
    }
  });
  const tex = (d, type) => { const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, type); t.needsUpdate = true; return t; }, PT = geo.attributes.aPart.array; let pivot = 0; for (let i = 0; i < n; i++) if (PT[i] === 6) { pivot = i; break; }
  return { tp: tex(pos, THREE.HalfFloatType), tn: tex(nor, THREE.UnsignedByteType), W, per, pivot, len: names.map((k) => len[k]), geo, index: [geo.index, await lighter(geo, 0.3, 0.02), await lighter(geo, 0.09, 0.08)] };
}
const blobArt = () => canvasTexture(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,0.62)'); g.addColorStop(0.45, 'rgba(0,0,0,0.34)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }, { wrap: false });
// list: [{ x, y, z, yaw, clip, team, look, shirt, box, path: [x, z, x, z] for walkers }]. Three levels of detail, sorted afresh each frame.
export function crowd(bake, list, { near = 24, mid = 70, far = 240 } = {}) {
  const n = list.length, src = bake.geo, group = new THREE.Group(), col = new THREE.Color(), o = new THREE.Object3D(), U = { uP: { value: bake.tp }, uN: { value: bake.tn }, uT: { value: 0 }, uLen: { value: bake.len }, uNames: NAMES, uLit: LIT }; nameArt();
  const mat = patch(new THREE.MeshStandardMaterial({ roughness: 0.9 }), 'crowdsuit', {
    uniforms: U,
    vertHead: `attribute float aPart; attribute vec2 aWho; attribute vec3 aC1, aC2, aLook; varying float vPart, vSk, vRow; varying vec3 vBind, vC1, vC2; varying vec2 vLook; uniform highp sampler2D uP; uniform highp sampler2D uN; uniform float uT; uniform float uLen[${bake.len.length}];
      ivec2 cell(int i, float f) { int r = int(aWho.x + 0.5) * ${FR * bake.per} + int(f + 0.5) * ${bake.per} + i / ${bake.W}; return ivec2(i % ${bake.W}, r); }
      float fr() { return mod(uT / uLen[int(aWho.x + 0.5)] + aWho.y, 1.0) * ${FR}.0; }
      bool shown() { int p = int(aPart + 0.5), k = int(aLook.x + 0.5); if (p < 3 || p > 9) return true; ${SHOWN.map((q, k) => `if (k == ${k}) return ${q.map((v) => `p == ${v}`).join(' || ')};`).join(' ')} return false; }`,
    vert: { beginnormal_vertex: `vec3 objectNormal = texelFetch(uN, cell(gl_VertexID, mod(floor(fr()), ${FR}.0)), 0).xyz * 2.0 - 1.0;`, begin_vertex: `float ff = fr(); int vid = shown() ? gl_VertexID : ${bake.pivot}; vec3 transformed = mix(texelFetch(uP, cell(vid, mod(floor(ff), ${FR}.0)), 0).xyz, texelFetch(uP, cell(vid, mod(floor(ff) + 1.0, ${FR}.0)), 0).xyz, fract(ff)); vPart = aPart; vBind = position; vC1 = aC1; vC2 = aC2; vLook = aLook.xy; vRow = aLook.z; vSk = fract(aWho.y * 5.17);` },
    fragHead: `varying float vPart, vSk, vRow; varying vec3 vBind, vC1, vC2; varying vec2 vLook; uniform float uLit;${consts()}\n#define uSuit vC1\n#define uTrim vC2`, ...suitCode,
  });
  const KEY = [['aWho', 2], ['aC1', 3], ['aC2', 3], ['aLook', 3]], who = list.map((p, i) => { const [u, v] = kitOf(p.team); return [[CLIPS[p.clip], (i * 0.618) % 1], col.set(u).toArray(), col.set(v).toArray(), [p.look || 0, p.shirt ? 1 : 0, rowOf(p.team)]]; });
  const levels = bake.index.map((index) => { const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'aPart']) g.setAttribute(k, src.attributes[k]); g.setIndex(index); for (const [k, s] of KEY) { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } const m = new THREE.InstancedMesh(g, mat, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; m.receiveShadow = true; group.add(m); return m; });
  const spot = new THREE.CircleGeometry(0.42, 16); spot.rotateX(-Math.PI / 2); const blobs = new THREE.InstancedMesh(spot, new THREE.MeshBasicMaterial({ map: blobArt(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), n); blobs.frustumCulled = false; blobs.renderOrder = 1; group.add(blobs);
  const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), ball = new THREE.Sphere(new THREE.Vector3(), 1.4);
  group.userData.update = (time, camera, gone) => { // gone: boxes whose waiting mechanics are outside, working
    U.uT.value = time; fr.setFromProjectionMatrix(pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const at = [0, 0, 0], C = camera.position, wide = 40 / Math.max(20, camera.fov || 50); let bn = 0;
    list.forEach((p, i) => {
      if (p.crew && gone?.has(p.box)) return; let { x, z, yaw } = p;
      if (p.path) { const [ax, az, bx, bz] = p.path, l = Math.hypot(bx - ax, bz - az), d = (time * 1.35 + i * 7) % (2 * l), back = d >= l, f = back ? 2 - d / l : d / l; x = ax + (bx - ax) * f; z = az + (bz - az) * f; yaw = Math.atan2(bx - ax, bz - az) + (back ? Math.PI : 0); }
      const d = Math.hypot(x - C.x, p.y - C.y, z - C.z); if (d > far) return; if (d > 30 && !fr.intersectsSphere(ball.set(ball.center.set(x, p.y + 1, z), 1.4))) return;
      const k = d * Math.min(1, 1 / (wide * 1.1)) < near ? 0 : d < mid ? 1 : 2, m = levels[k], j = at[k]++; o.position.set(x, p.y, z); o.rotation.set(0, yaw, 0); o.scale.setScalar(0.95 + ((i * 0.37) % 1) * 0.09); o.updateMatrix(); m.setMatrixAt(j, o.matrix); KEY.forEach(([a, s], q) => m.geometry.attributes[a].array.set(who[i][q], j * s));
      if (!p.high && d < 120) { o.position.y += 0.012; o.scale.setScalar(p.clip === 'sit' || p.clip === 'rest' || p.clip === 'desk' ? 1.5 : 1); o.updateMatrix(); blobs.setMatrixAt(bn++, o.matrix); }
    });
    levels.forEach((m, k) => { m.count = at[k]; m.visible = at[k] > 0; if (!at[k]) return; m.instanceMatrix.needsUpdate = true; for (const [a] of KEY) m.geometry.attributes[a].needsUpdate = true; }); blobs.count = bn; blobs.visible = bn > 0; blobs.instanceMatrix.needsUpdate = true;
  };
  return group;
}
