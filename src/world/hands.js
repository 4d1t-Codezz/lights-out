// The driver's gloved hands, arms and legs. The glove is sculpted from smooth blended shapes; the arms bend at the elbow and follow the wheel.
import * as THREE from 'three';
import { NOISE, patch } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), UPPER = 0.29, FORE = 0.265, CUFF = V(-0.094, -0.0325, 0.03); // m; where the sleeve starts, from the middle of the grip

// Right hand round an upright grip at the origin. x: away from the driver, y: up, z: outward. [from, to, radius at each end, blend, which part]
const BONES = (() => {
  const b = [], add = (a, c, r0, r1, k, part) => b.push({ a, d: c.map((v, i) => v - a[i]), r0, r1, k, part });
  for (let i = 0; i < 4; i++) {
    const y = 0.031 - i * 0.0215, s = [1, 1.04, 1, 0.88][i], K = [0.006, y, 0.033]; add([-0.052, y * 0.5 - 0.012, 0.024], K, 0.0135, 0.0122 * s, 0.011, 0);
    add(K, [0.029, y - 0.002, 0.021], 0.0118 * s, 0.0108 * s, 0.004, 1); add([0.029, y - 0.002, 0.021], [0.031, y - 0.004, -0.004], 0.0107 * s, 0.01 * s, 0.003, 1); add([0.031, y - 0.004, -0.004], [0.014, y - 0.005, -0.019], 0.01 * s, 0.009 * s, 0.003, 1);
  }
  add([-0.05, -0.004, 0.016], [-0.03, 0.024, 0.006], 0.0165, 0.0135, 0.01, 0); add([-0.03, 0.024, 0.006], [-0.0215, 0.05, -0.008], 0.0132, 0.0112, 0.005, 2); add([-0.0215, 0.05, -0.008], [-0.019, 0.066, -0.02], 0.0112, 0.0098, 0.003, 2);
  add([-0.05, -0.014, 0.024], [-0.085, -0.028, 0.029], 0.0235, 0.0245, 0.014, 0); add([-0.08, -0.026, 0.0285], [-0.102, -0.036, 0.0305], 0.0275, 0.031, 0.004, 3); return b;
})();
function field(x, y, z) {
  let d = 1; for (const q of BONES) {
    const px = x - q.a[0], py = y - q.a[1], pz = z - q.a[2], [dx, dy, dz] = q.d, t = Math.max(0, Math.min(1, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz))), e = Math.hypot(px - dx * t, py - dy * t, pz - dz * t) - (q.r0 + (q.r1 - q.r0) * t);
    const h = Math.max(q.k - Math.abs(d - e), 0) / q.k; d = Math.min(d, e) - h * h * q.k * 0.25;
  } return d;
}
// Turns the shape into triangles (surface nets), with a colour index per corner.
function sculpt() {
  const lo = [-0.14, -0.085, -0.04], h = 0.0032, N = [60, 54, 34], f = new Float32Array((N[0] + 1) * (N[1] + 1) * (N[2] + 1)), at = (i, j, k) => (i * (N[1] + 1) + j) * (N[2] + 1) + k;
  for (let i = 0; i <= N[0]; i++) for (let j = 0; j <= N[1]; j++) for (let k = 0; k <= N[2]; k++) f[at(i, j, k)] = field(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const id = new Int32Array(f.length).fill(-1), pos = [], nor = [], ix = [], E = 0.0012;
  for (let i = 0; i < N[0]; i++) for (let j = 0; j < N[1]; j++) for (let k = 0; k < N[2]; k++) {
    let n = 0, sx = 0, sy = 0, sz = 0; for (let e = 0; e < 12; e++) { const ax = e >> 2, u = e & 1, v = (e >> 1) & 1, p = ax === 0 ? [0, u, v] : ax === 1 ? [u, 0, v] : [u, v, 0], q = [...p]; q[ax] = 1; const a = f[at(i + p[0], j + p[1], k + p[2])], b = f[at(i + q[0], j + q[1], k + q[2])]; if (a < 0 === b < 0) continue; const t = a / (a - b); sx += p[0] + (q[0] - p[0]) * t; sy += p[1] + (q[1] - p[1]) * t; sz += p[2] + (q[2] - p[2]) * t; n++; }
    if (!n) continue; id[at(i, j, k)] = pos.length / 3; const x = lo[0] + (i + sx / n) * h, y = lo[1] + (j + sy / n) * h, z = lo[2] + (k + sz / n) * h; pos.push(x, y, z); const c = field(x, y, z); const g = V(field(x + E, y, z) - c, field(x, y + E, z) - c, field(x, y, z + E) - c).normalize(); nor.push(g.x, g.y, g.z);
  }
  for (let i = 1; i < N[0]; i++) for (let j = 1; j < N[1]; j++) for (let k = 1; k < N[2]; k++) for (let ax = 0; ax < 3; ax++) {
    const a = f[at(i, j, k)], b = f[at(i + (ax === 0), j + (ax === 1), k + (ax === 2))]; if (a < 0 === b < 0) continue; const u = [(ax + 1) % 3, (ax + 2) % 3], c = (m, n) => { const p = [i, j, k]; p[u[0]] -= m; p[u[1]] -= n; return id[at(...p)]; }, q = [c(0, 0), c(1, 0), c(1, 1), c(0, 1)]; if (q.some((v) => v < 0)) continue;
    if (a < 0) ix.push(q[0], q[1], q[2], q[0], q[2], q[3]); else ix.push(q[0], q[2], q[1], q[0], q[3], q[2]);
  }
  return { pos, nor, ix };
}
let shape = null; const gloves = new Map();
// the team's colour over the back, dark grip on the palm and fingertips, a white cuff; drawn per pixel so the edges are clean
function gloveMaterial(color) {
  return patch(new THREE.MeshStandardMaterial({ name: 'glove', color: 0xffffff, roughness: 0.88 }), 'glove', { uniforms: { uTeam: { value: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.05).multiplyScalar(0.5) } }, vertHead: 'attribute float aSide; varying vec3 vG;', vert: { begin_vertex: '@\nvG = vec3(position.xy, position.z * aSide); ' }, fragHead: 'varying vec3 vG; uniform vec3 uTeam;', frag: { map_fragment: `
    vec3 dk = vec3(0.028, 0.029, 0.033), lt = vec3(0.45), g = dk; float e = 0.0006; float thumb = smoothstep(0.004, 0.0, distance(vG, vec3(-0.0225, clamp(vG.y, 0.02, 0.07), mix(0.004, -0.02, clamp((vG.y - 0.02) / 0.046, 0.0, 1.0)))) - 0.0125);
    float back = smoothstep(0.0225 - e, 0.0225 + e, vG.z + 0.004 * sin(vG.x * 90.0)); g = mix(g, uTeam, back); g = mix(g, dk * 1.9, thumb * (1.0 - back));
    float seam = abs(vG.x + 0.006 - 0.0) ; g = mix(g, lt, back * smoothstep(0.0016, 0.0010, seam)); g = mix(g, dk, step(vG.x, -0.0775) * smoothstep(0.0012, 0.0006, abs(vG.x + 0.0785))); g = mix(g, uTeam, smoothstep(-0.0785, -0.0797, vG.x)); g = mix(g, lt, smoothstep(-0.0975, -0.0985, vG.x));
    diffuseColor.rgb = g;` } });
}
function glove(side) {
  const key = side; if (gloves.has(key)) return gloves.get(key); const S = (shape ||= sculpt()), g = new THREE.BufferGeometry(), pos = [...S.pos], nor = [...S.nor], ix = [...S.ix];
  if (side < 0) { for (let i = 2; i < pos.length; i += 3) { pos[i] = -pos[i]; nor[i] = -nor[i]; } for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aSide', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3).fill(side), 1)); g.setIndex(ix); gloves.set(key, g); return g;
}
// A sleeve along y from 0 to 1: smooth cloth with a few irregular creases, most of them where the arm bends
function sleeve(r0, r1, folds, seed, bend = 0) {
  const g = new THREE.CylinderGeometry(1, 1, 1, 28, 48, true); g.translate(0, 0.5, 0); const p = g.attributes.position, rnd = (k) => { const v = Math.sin(k * 127.1 + seed * 311.7) * 43758.5453; return v - Math.floor(v); };
  const C = Array.from({ length: 13 }, (_, k) => { const near = rnd(k) ** 1.8; return { y: bend ? 1 - near : near, a: rnd(k + 40) * 6.28, t: (rnd(k + 80) - 0.5) * 0.22, w: 0.02 + 0.025 * rnd(k + 120), h: (0.0012 + 0.0022 * rnd(k + 160)) * folds }; }); // height, angle, tilt, width, depth
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)); let r = (r0 + (r1 - r0) * y) * (1 + 0.06 * Math.sin(Math.PI * y)); for (const c of C) { const d = Math.cos(a - c.a), e = (y - c.y - c.t * Math.sin(a - c.a)) / c.w; if (d > -0.2) r -= c.h * Math.exp(-e * e) * (d + 0.2) / 1.2; } if (!bend) r += Math.max(0, r0 + (r1 - r0) * y - r) * Math.max(0, Math.min(1, (y - 0.72) / 0.12)); p.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r); } // smooth at the wrist, where the glove's cuff is inside
  g.setAttribute('aElbow', new THREE.Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => (bend ? p.getY(i) : 1 - p.getY(i))), 1)); g.setAttribute('aCuff', new THREE.Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => (bend ? 0 : p.getY(i))), 1));
  g.computeVertexNormals(); const n = g.attributes.normal; for (let j = 0; j <= 48; j++) { const u = j * 29, v = u + 28, m = V(n.getX(u) + n.getX(v), n.getY(u) + n.getY(v), n.getZ(u) + n.getZ(v)).normalize(); n.setXYZ(u, m.x, m.y, m.z); n.setXYZ(v, m.x, m.y, m.z); } return g; // no seam
}
const geo = {}, Y = V(0, 1, 0);
// where the wheel's two grips are, from its own shape
function grip(wheel) {
  let zm = 0; const pts = []; wheel.updateMatrixWorld(true); const inv = wheel.matrixWorld.clone().invert(), m4 = new THREE.Matrix4(), v = V(0, 0, 0);
  wheel.traverse((o) => { if (!o.isMesh) return; m4.multiplyMatrices(inv, o.matrixWorld); const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count; for (let k = 0; k < n; k++) { v.fromBufferAttribute(p, ix ? ix.getX(k) : k).applyMatrix4(m4); if (Math.abs(v.y + 0.005) < 0.03 && v.z > 0.08) { pts.push([v.x, v.z]); zm = Math.max(zm, v.z); } } });
  if (!pts.length) return V(0, 0, 0.125); const near = pts.filter((q) => q[1] > zm - 0.034); let a = 9, b = -9; for (const q of near) { a = Math.min(a, q[0]); b = Math.max(b, q[0]); } return V((a + b) / 2, 0.004, zm - 0.021);
}

// Each team's race suit: cloth, the panel along the outside of the arm, the line beside it, and the gloves. three: thin stripes down from the shoulder in place of the panel.
// Reported for 2026: Ferrari red with more white, Mercedes black with three white stripes, Audi black and silver with red, Racing Bulls white and blue. The others follow the car's own colours, judged by eye.
export const SUITS = {
  McLaren: { cloth: '#e87a08', panel: '#15161a', line: '#e6e2da', glove: '#e87a08' }, Mercedes: { cloth: '#0e0f12', panel: '#e4e6e8', line: '#0e0f12', glove: '#1a1c20', three: true }, 'Red Bull Racing': { cloth: '#0c1530', panel: '#152456', line: '#b3122a', glove: '#15234f' },
  Ferrari: { cloth: '#a30c16', panel: '#e9e3dc', line: '#121214', glove: '#a30c16' }, Williams: { cloth: '#0a1c54', panel: '#1c62cc', line: '#e8ecf4', glove: '#0e2a78' }, 'Racing Bulls': { cloth: '#d4d8e0', panel: '#1b3aa6', line: '#7f97dc', glove: '#1b3aa6' },
  'Aston Martin': { cloth: '#00382e', panel: '#005748', line: '#b9d000', glove: '#00443a' }, 'Haas F1 Team': { cloth: '#d2d4d8', panel: '#17181b', line: '#b80f26', glove: '#1b1c1f' }, Audi: { cloth: '#111215', panel: '#aeb2b8', line: '#c30f1d', glove: '#15161a' },
  Alpine: { cloth: '#0a2a7c', panel: '#0a0f28', line: '#e874b4', glove: '#0a2a7c' }, Cadillac: { cloth: '#111214', panel: '#d2d4d8', line: '#6c7076', glove: '#1a1b1e' },
};
const suitOf = (team, color) => SUITS[team] || { cloth: '#121318', panel: color, line: '#b0b0b0', glove: color };
function sleeveMaterial(m, { cloth, panel, line, three }) {
  const dye = (c) => ({ value: new THREE.Color(c).multiplyScalar(0.62) }); return patch(m, 'sleeve', { uniforms: { uCloth: dye(cloth), uBand: dye(panel), uLine: dye(line), uThree: { value: three ? 1 : 0 } }, vertHead: 'attribute float aElbow, aCuff; varying vec3 vArm; varying vec2 vEnds;', vert: { begin_vertex: '@\nvArm = position; vEnds = vec2(aElbow, aCuff);' },
    fragHead: `varying vec3 vArm; varying vec2 vEnds; uniform vec3 uCloth, uBand, uLine; uniform float uThree; float gFold, gKnit; ${NOISE}
      // a race suit is three layers of loose cloth: it gathers in creases across the arm, most of them at the elbow, and in long soft folds between
      float creases(float a, float y) {
        float h = 0.0; for (int i = 0; i < 4; i++) { float k = float(i), sway = sin(a + k * 1.9) * (0.5 + 0.25 * k) + 0.35 * sin(a * 2.0 + k * 4.1), f = y * (13.0 + 7.0 * k) + sway * 1.7 + k * 2.3, r = 1.0 - abs(sin(f)); h += r * r * r * (0.35 + 0.65 * nNoise(vec2(a * 0.9 + k * 7.0, y * 3.0 + k * 3.0))) * (0.5 - 0.09 * k); }
        return h; }
      vec3 bumped(vec3 pos, vec3 n, float h) { vec3 sx = dFdx(pos), sy = dFdy(pos), r1 = cross(sy, n), r2 = cross(n, sx); float det = dot(sx, r1); vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(det) * n - g); }`,
    frag: { map_fragment: `float round_ = atan(vArm.z, vArm.x), side = abs(abs(round_) - 1.5708), e = fwidth(side) + 0.01, along = smoothstep(0.1, 0.12, vArm.y), far_ = length(vViewPosition); diffuseColor.rgb = uCloth; gFold = creases(round_, vArm.y) * (0.45 + 0.75 * smoothstep(0.45, 1.0, vEnds.x)) * (1.0 - smoothstep(0.86, 0.9, vEnds.y)); gKnit = smoothstep(0.895, 0.905, vEnds.y);
      if (uThree > 0.5) { float s = min(side, abs(side - 0.26)); diffuseColor.rgb = mix(uCloth, uBand, smoothstep(0.065 + e, 0.065 - e, s)); }
      else { diffuseColor.rgb = mix(uCloth, uBand, smoothstep(0.30 + e, 0.30 - e, side) * along); diffuseColor.rgb = mix(diffuseColor.rgb, uLine, smoothstep(0.05 + e, 0.05 - e, abs(side - 0.40)) * along); }
      float stitch = smoothstep(0.012 + e, 0.012, abs(side - 0.62)) * step(0.35, fract(vArm.y * 62.0)) + smoothstep(0.004, 0.002, abs(vEnds.y - 0.885)) * step(0.35, fract(round_ * 9.0)); // two seams, sewn with a double thread
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.55, clamp(stitch, 0.0, 1.0)); diffuseColor.rgb = mix(diffuseColor.rgb, uCloth * (0.55 + 0.35 * (0.5 + 0.5 * sin(round_ * 54.0))), gKnit); // a knitted cuff
      diffuseColor.rgb *= (0.62 + 0.5 * smoothstep(0.0, 0.55, gFold)) * (0.9 + 0.2 * nNoise(vec2(round_ * 2.0, vArm.y * 9.0))) * (0.93 + 0.14 * nNoise(vec2(round_ * 60.0, vArm.y * 320.0)) * (1.0 - smoothstep(0.4, 0.9, far_)));`,
      normal_fragment_maps: '@\nnormal = bumped(-vViewPosition, normal, gFold * 0.0052 + gKnit * 0.0007 * sin(atan(vArm.z, vArm.x) * 54.0));' } });
}

// Adds hands to the wheel, and arms and legs to the car. Returns a function that bends the arms each frame.
export function addLimbs(body, wheel, seat, color, team) {
  const kit = suitOf(team, color);
  geo.fore ||= sleeve(0.0435, 0.0362, 1.5, 0.4); geo.upper ||= sleeve(0.054, 0.044, 1.5, 2.1, 1); if (!geo.leg) { geo.leg = sleeve(0.082, 0.062, 1.5, 1.2); geo.leg.attributes.aCuff.array.fill(0); } if (!geo.joint) { const g = (geo.joint = new THREE.SphereGeometry(0.0425, 28, 20)), n = g.attributes.position.count; g.setAttribute('aElbow', new THREE.Float32BufferAttribute(new Float32Array(n).fill(1), 1)); g.setAttribute('aCuff', new THREE.Float32BufferAttribute(new Float32Array(n), 1)); }
  const suit = sleeveMaterial(new THREE.MeshStandardMaterial({ name: 'suit', roughness: 0.95 }), kit), trousers = sleeveMaterial(new THREE.MeshStandardMaterial({ name: 'suit', roughness: 0.95 }), { ...kit, panel: kit.cloth, line: kit.cloth, three: false }), cloth = gloveMaterial(kit.glove), at = grip(wheel), mesh = (g, m = suit) => { const o = new THREE.Mesh(g, m); o.castShadow = true; body.add(o); return o; };
  const lay = (o, a, b) => { o.position.copy(a); d.subVectors(b, a); o.scale.set(1, d.length(), 1); o.quaternion.setFromUnitVectors(Y, d.normalize()); }, d = V(0, 0, 0), w = V(0, 0, 0), e = V(0, 0, 0), bend = V(0, 0, 0);
  const arms = [-1, 1].map((s) => { const h = new THREE.Mesh(glove(s), cloth); h.position.set(at.x, at.y, s * at.z); h.castShadow = true; wheel.add(h); return { s, cuff: V(at.x + CUFF.x, at.y + CUFF.y, s * (at.z + CUFF.z)), shoulder: V(seat - 0.02, 0.5, s * 0.195), fore: mesh(geo.fore), upper: mesh(geo.upper), joint: mesh(geo.joint) }; });
  for (const s of [-1, 1]) { const hip = V(seat + 0.14, 0.27, s * 0.085), knee = V(wheel.position.x + 0.02, 0.43, s * 0.115); lay(mesh(geo.leg, trousers), hip, knee); lay(mesh(geo.leg, trousers), V(knee.x + 0.42, 0.3, s * 0.1), knee); }
  return () => {
    wheel.updateMatrix(); for (const a of arms) {
      w.copy(a.cuff).applyMatrix4(wheel.matrix); d.subVectors(w, a.shoulder); const L = Math.min(d.length(), UPPER + FORE - 0.004), k = (UPPER * UPPER - FORE * FORE + L * L) / (2 * L), out = Math.sqrt(Math.max(0, UPPER * UPPER - k * k)); d.normalize();
      bend.set(0, -1, a.s * 0.55).addScaledVector(d, -bend.dot(d)).normalize(); e.copy(a.shoulder).addScaledVector(d, k).addScaledVector(bend, out); e.z = a.s * Math.min(0.25, Math.abs(e.z)); lay(a.upper, a.shoulder, e); lay(a.fore, e, w); a.joint.position.copy(e);
    }
  };
}
