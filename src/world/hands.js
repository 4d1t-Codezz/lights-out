// The driver's gloved hands, arms and legs. The glove is a real hand's shape closed round the grip, the sleeve a cloth simulation; both are made by scripts/driver. The arms bend at the elbow and follow the wheel.
import * as THREE from 'three';
import { NOISE, patch } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), UPPER = 0.29, FORE = 0.265, ROUND = 0.07, DRAPED = (52 * Math.PI) / 180; // m; the elbow is rounded over this far each way; the bend the sleeve was draped at (as in scripts/driver/sleeve.py)
const WRIST = V(-0.083, 0.0075, 0.0355), HALF = 0.0175, LOW = -0.008; // m; where the sleeve ends, from the middle of the grip; half the depth of a grip; how far below the middle of the wheel the hands hold it

let data = null, asked = null;
/** Fetches the shapes of the glove and the sleeve; needed once before addLimbs. */
export function loadLimbs(base) {
  return (asked ||= fetch(`${base}models/driver.bin`).then((r) => { if (!r.ok) throw new Error(`driver.bin: ${r.status}`); return r.arrayBuffer(); }).then((b) => { data = unpack(b); }).catch((e) => { asked = null; throw e; }));
}
export function unpack(buffer) {
  const [points, triangles, round, along] = new Uint32Array(buffer, 0, 4); let at = 16; const take = (Kind, n) => { const a = new Kind(buffer, at, n); at += n * Kind.BYTES_PER_ELEMENT; return a; }, metres = (n) => Float32Array.from(take(Int16Array, n), (v) => v / 1e5), m = round * along;
  const pos = metres(points * 3), rest = metres(points * 3), drape = metres(m * 3), fold = metres(m), tri = take(Uint16Array, triangles * 3), nor = Float32Array.from(take(Int8Array, points * 3), (v) => v / 127), shade = Float32Array.from(take(Uint8Array, points), (v) => v / 255); return { pos, rest, drape, fold, tri, nor, shade, round, along };
}
const flip = (a) => a.map((v, i) => (i % 3 === 2 ? -v : v)), turned = (ix) => { for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; return ix; }, attr = (g, name, a, n) => g.setAttribute(name, new THREE.BufferAttribute(a, n));

/** The middle of an arm bent by b, t metres from the shoulder: [towards the bend, along the upper arm, how far it has turned]. */
export function middle(t, b) { const a = (Math.max(0, Math.min(2 * ROUND, t - UPPER + ROUND)) / (2 * ROUND)) * b, r = (2 * ROUND) / b, past = Math.max(0, t - UPPER - ROUND); return [r * (1 - Math.cos(a)) + past * Math.sin(b), Math.min(t, UPPER - ROUND) + r * Math.sin(a) + past * Math.cos(b), a]; }
/** How far the elbow must bend for the wrist to be this far from the shoulder. */
export function bendFor(reach) { let lo = 0.02, hi = 2.6; for (let i = 0; i < 18; i++) { const b = (lo + hi) / 2, [x, y] = middle(UPPER + FORE, b); if (Math.hypot(x, y) > reach) lo = b; else hi = b; } return (lo + hi) / 2; }

const gloves = new Map(), sleeves = new Map();
function glove(side) {
  if (gloves.has(side)) return gloves.get(side); const g = new THREE.BufferGeometry(), left = side < 0; attr(g, 'position', left ? flip(data.pos) : data.pos, 3); attr(g, 'normal', left ? flip(data.nor) : data.nor, 3); attr(g, 'aRest', data.rest, 3); attr(g, 'aShade', data.shade, 1); g.setIndex(new THREE.BufferAttribute(left ? turned(data.tri.slice()) : data.tri, 1)); gloves.set(side, g); return g;
}
// The sleeve as it was draped. aOff is each point's place beside the middle of the arm, so that the shader can bend the arm anew: across it, along it and out of the plane it bends in.
function sleeve(side) {
  if (sleeves.has(side)) return sleeves.get(side); const { drape, fold, round, along } = data, g = new THREE.BufferGeometry(), n = along * (round + 1), off = new Float32Array(n * 3), pos = new Float32Array(n * 3), arm = new Float32Array(n * 3), ix = [];
  for (let i = 0, k = 0; i < along; i++) { const t = (i / (along - 1)) * (UPPER + FORE), [cx, cy, a] = middle(t, DRAPED), c = Math.cos(a), s = Math.sin(a); for (let j = 0; j <= round; j++, k++) { const q = i * round + (j % round), u = drape[q * 3], v = drape[q * 3 + 1], w = drape[q * 3 + 2] * side; off.set([u, v, w], k * 3); pos.set([cx + u * c + v * s, cy - u * s + v * c, w], k * 3); arm.set([t, (j / round) * Math.PI * 2, fold[q]], k * 3); } }
  for (let i = 0; i < along - 1; i++) for (let j = 0; j < round; j++) { const a = i * (round + 1) + j, b = a + round + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  attr(g, 'position', pos, 3); attr(g, 'aOff', off, 3); attr(g, 'aArm', arm, 3); g.setIndex(side > 0 ? ix : turned(ix)); g.computeVertexNormals(); const N = g.attributes.normal, flat = new Float32Array(n * 3); for (let i = 0; i < along; i++) { const u = i * (round + 1), v = u + round, m = V(N.getX(u) + N.getX(v), N.getY(u) + N.getY(v), N.getZ(u) + N.getZ(v)).normalize(); N.setXYZ(u, m.x, m.y, m.z); N.setXYZ(v, m.x, m.y, m.z); } // no seam
  for (let k = 0; k < n; k++) { const a = middle(arm[k * 3], DRAPED)[2], c = Math.cos(a), s = Math.sin(a), x = N.getX(k), y = N.getY(k); flat.set([x * c - y * s, x * s + y * c, N.getZ(k)], k * 3); } attr(g, 'aNor', flat, 3); sleeves.set(side, g); return g;
}
const BEND = `attribute vec3 aOff, aNor, aArm; uniform float uBend; varying vec3 vArm;
  vec3 armMiddle(float t) { float a = clamp(t - ${(UPPER - ROUND).toFixed(4)}, 0.0, ${(2 * ROUND).toFixed(4)}) / ${(2 * ROUND).toFixed(4)} * uBend, r = ${(2 * ROUND).toFixed(4)} / uBend, past = max(0.0, t - ${(UPPER + ROUND).toFixed(4)}); return vec3(r * (1.0 - cos(a)) + past * sin(uBend), min(t, ${(UPPER - ROUND).toFixed(4)}) + r * sin(a) + past * cos(uBend), a); }`;
const bent = { beginnormal_vertex: '@\n{ float a = armMiddle(aArm.x).z, c = cos(a), s = sin(a); objectNormal = vec3(aNor.x * c + aNor.y * s, aNor.y * c - aNor.x * s, aNor.z); }', begin_vertex: '@\n{ vec3 m = armMiddle(aArm.x); float c = cos(m.z), s = sin(m.z); transformed = vec3(m.x + aOff.x * c + aOff.y * s, m.y + aOff.y * c - aOff.x * s, aOff.z); vArm = aArm; }' };

const BUMP = `vec3 bumped(vec3 pos, vec3 n, float h) { vec3 sx = dFdx(pos), sy = dFdy(pos), r1 = cross(sy, n), r2 = cross(n, sx); float det = dot(sx, r1); vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); float most = 0.9 * abs(det), long_ = length(g); if (long_ > most) g *= most / max(long_, 1e-20); return normalize(mix(n, normalize(abs(det) * n - g + n * 1e-14), smoothstep(0.10, 0.45, dot(n, normalize(-pos))))); }`; // no relief where the cloth turns away from the eye, or its edge breaks up into dots; a slope is no steeper than cloth can have, so that no lone pixel sparkles
const FINE = 'float even(float q) { return 1.0 - smoothstep(0.7, 2.0, fwidth(q)); }'; // how much of a pattern is left once its lines are finer than the pixels
const dye = (c, k = 0.62) => { const q = new THREE.Color(c).multiplyScalar(k); return { value: q.setRGB(Math.max(q.r, 0.022), Math.max(q.g, 0.022), Math.max(q.b, 0.024)) }; }; // black cloth is never quite black
// The team's colour over the back, sewn to a dark palm with rubber printed on it. Drawn on the open hand (vRest: x along the fingers from the wrist, y towards the thumb, z out of the back of the hand), so it stays put on the closed one.
function gloveMaterial(color, line) {
  return patch(new THREE.MeshStandardMaterial({ name: 'glove', color: 0xffffff, roughness: 0.82 }), 'glove', { uniforms: { uTeam: dye(color), uTrim: dye(line) }, vertHead: 'attribute vec3 aRest; attribute float aShade; varying vec3 vRest; varying float vShade;', vert: { begin_vertex: '@\nvRest = aRest; vShade = aShade;' }, fragHead: `varying vec3 vRest; varying float vShade; uniform vec3 uTeam, uTrim; float gSew; ${NOISE} ${BUMP} ${FINE}`, frag: { map_fragment: `
    vec3 r = vRest; float e = 0.0004, thumb = smoothstep(0.026, 0.032, r.y) * smoothstep(0.03, 0.015, r.x), half_ = mix(0.0305 - 0.05 * max(0.0, r.x - 0.08), 0.004, thumb), back = smoothstep(half_ - e, half_ + e, r.z), far_ = length(vViewPosition), fine = 1.0 - smoothstep(0.5, 1.0, far_);
    float joint = min(abs(r.x - 0.078 + 0.004 * smoothstep(0.0, -0.05, r.y) * 3.0), abs(r.x - 0.101 + 0.004 * smoothstep(0.0, -0.05, r.y) * 4.0)), knuckle = abs(r.x - 0.034 + max(0.0, -r.y - 0.02) * 0.4), crease = smoothstep(0.0055, 0.0, joint) * (0.6 + 0.4 * sin(r.x * 2600.0)) * (1.0 - thumb);
    float seam = smoothstep(0.0011, 0.0005, abs(r.z - half_)), knit = 0.5 + 0.5 * sin(r.x * 5200.0) * sin((r.y + r.z) * 5200.0) * even(r.x * 5200.0) * even((r.y + r.z) * 5200.0), dots = smoothstep(0.0011, 0.0008, length(mod(vec2(r.x + 0.002 * step(0.004, mod(r.y, 0.008)), r.y), 0.004) - 0.002)) * (1.0 - back);
    vec3 dark = vec3(0.040, 0.041, 0.045), g = mix(dark, uTeam, back); g = mix(g, vec3(0.056, 0.057, 0.062), dots * fine); float cuff = smoothstep(-0.0560 + e, -0.0560 - e, r.x), strap = smoothstep(0.0105, 0.0100, abs(r.x + 0.069)); g = mix(g, dark * 1.3, cuff); g = mix(g, uTrim, strap * cuff);
    float pad = smoothstep(0.0125, 0.0115, knuckle) * back * (1.0 - thumb) * smoothstep(-0.058, -0.054, r.y); g = mix(g, uTeam * 0.55, pad); float edge = smoothstep(0.0011, 0.0004, abs(knuckle - 0.012)) * back * (1.0 - thumb);
    gSew = -0.0009 * seam - 0.0005 * edge - 0.0008 * crease * back + 0.0007 * pad + 0.0010 * strap * cuff - 0.0010 * smoothstep(0.0012, 0.0003, abs(r.x + 0.056)) + 0.0009 * (nNoise(r.xy * 95.0 + r.z * 60.0) - 0.5) + 0.00010 * knit * fine;
    g *= (1.0 - 0.5 * seam) * (1.0 - 0.35 * edge) * (1.0 - 0.3 * crease * back) * (0.9 + 0.2 * nNoise(r.xy * 60.0)) * (0.92 + 0.16 * knit * fine); diffuseColor.rgb = g * mix(0.12, 1.0, pow(max(vShade, 0.0), 0.8));`, normal_fragment_maps: '@\nnormal = bumped(-vViewPosition, normal, gSew);' } });
}
// Where the wheel's right grip is and how far it leans, from the wheel's own surface as the driver sees it. The grips stand out towards the driver and lean, each team's its own way.
export function gripFrom(tris) {
  let zm = 0; for (const t of tris) for (let k = 0; k < 9; k += 3) { const q = (k + 3) % 9, a = t[k + 1] + 0.005, b = t[q + 1] + 0.005; if (Math.abs(a) < 0.03) zm = Math.max(zm, t[k + 2]); if (a * b < 0) zm = Math.max(zm, t[k + 2] + ((t[q + 2] - t[k + 2]) * a) / (a - b)); } if (!zm) return { x: 0, y: 0, z: 0.125, lean: 0.6 };
  const z = zm - 0.021, near = (y) => { let x = 9; for (const [ax, ay, az, bx, by, bz, cx, cy, cz] of tris) { const d = (by - cy) * (az - cz) + (cz - bz) * (ay - cy); if (Math.abs(d) < 1e-12) continue; const u = ((by - cy) * (z - cz) + (cz - bz) * (y - cy)) / d, v = ((cy - ay) * (z - cz) + (az - cz) * (y - cy)) / d; if (u >= 0 && v >= 0 && u + v <= 1) x = Math.min(x, u * ax + v * bx + (1 - u - v) * cx); } return x; };
  const front = [-0.045, -0.035, -0.025, -0.015, -0.005, 0.005, 0.015, 0.025].map((y) => [y, near(y)]).filter((q) => q[1] < 1), n = front.length; if (n < 3) return { x: 0, y: 0, z, lean: 0.6 };
  const my = front.reduce((a, q) => a + q[0], 0) / n, mx = front.reduce((a, q) => a + q[1], 0) / n, slope = front.reduce((a, q) => a + (q[0] - my) * (q[1] - mx), 0) / front.reduce((a, q) => a + (q[0] - my) ** 2, 0), lean = Math.max(0.3, Math.min(0.85, Math.atan(slope))), y = LOW;
  return { x: mx + slope * (y - my) + HALF / Math.cos(lean), y, z, lean };
}
function grip(wheel) {
  wheel.updateMatrixWorld(true); const inv = wheel.matrixWorld.clone().invert(), m4 = new THREE.Matrix4(), v = V(0, 0, 0), tris = [];
  wheel.traverse((o) => { if (!o.isMesh) return; m4.multiplyMatrices(inv, o.matrixWorld); const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count; for (let k = 0; k < n; k += 3) { const t = []; for (let q = 0; q < 3; q++) { v.fromBufferAttribute(p, ix ? ix.getX(k + q) : k + q).applyMatrix4(m4); t.push(v.x, v.y, v.z); } if (Math.max(t[2], t[5], t[8]) > 0.06) tris.push(t); } }); return gripFrom(tris);
}

// Each team's race suit: cloth, the panel along the outside of the arm, the line beside it, and the gloves. three: thin stripes down from the shoulder in place of the panel.
// Reported for 2026: Ferrari red with more white, Mercedes black with three white stripes, Audi black and silver with red, Racing Bulls white and blue. The others follow the car's own colours, judged by eye.
export const SUITS = {
  McLaren: { cloth: '#e87a08', panel: '#15161a', line: '#e6e2da', glove: '#e87a08' }, Mercedes: { cloth: '#0e0f12', panel: '#e4e6e8', line: '#0e0f12', glove: '#1a1c20', three: true }, 'Red Bull Racing': { cloth: '#0c1530', panel: '#152456', line: '#b3122a', glove: '#15234f' },
  Ferrari: { cloth: '#a30c16', panel: '#e9e3dc', line: '#121214', glove: '#a30c16' }, Williams: { cloth: '#0a1c54', panel: '#1c62cc', line: '#e8ecf4', glove: '#0e2a78' }, 'Racing Bulls': { cloth: '#d4d8e0', panel: '#1b3aa6', line: '#7f97dc', glove: '#1b3aa6' },
  'Aston Martin': { cloth: '#00382e', panel: '#005748', line: '#b9d000', glove: '#00443a' }, 'Haas F1 Team': { cloth: '#d2d4d8', panel: '#17181b', line: '#b80f26', glove: '#1b1c1f' }, Audi: { cloth: '#111215', panel: '#aeb2b8', line: '#c30f1d', glove: '#15161a' },
  Alpine: { cloth: '#0a2a7c', panel: '#0a0f28', line: '#e874b4', glove: '#0a2a7c' }, Cadillac: { cloth: '#111214', panel: '#d2d4d8', line: '#6c7076', glove: '#1a1b1e' },
};
export const suitOf = (team, color) => SUITS[team] || { cloth: '#121318', panel: color, line: '#b0b0b0', glove: color };
// Three layers of loose cloth with the team's panel along the outside of the arm. The big folds are in the shape itself; here are the weave, the seams, the knitted cuff and the shade down in the folds.
function sleeveMaterial({ cloth, panel, line, three }, leg = false) {
  const uBend = { value: DRAPED }, uniforms = { uBend, uCloth: dye(cloth), uBand: dye(panel), uLine: dye(line), uThree: { value: three ? 1 : 0 }, uLeg: { value: leg ? 1 : 0 } }, suit = patch(new THREE.MeshStandardMaterial({ name: 'suit', roughness: 1 }), 'sleeve', { uniforms, vertHead: BEND, vert: bent,
    fragHead: `varying vec3 vArm; uniform vec3 uCloth, uBand, uLine; uniform float uThree, uLeg; float gCloth; ${NOISE} ${BUMP} ${FINE}`,
    frag: { map_fragment: `float t = vArm.x, th = vArm.y, side = abs(mod(th - 0.9 + 3.14159, 6.28318) - 3.14159), e = fwidth(side) + 0.01, far_ = length(vViewPosition), fine = 1.0 - smoothstep(0.45, 0.95, far_), knit = smoothstep(0.5215, 0.5225, t) * (1.0 - uLeg), below = smoothstep(0.03, 0.05, t) * (1.0 - uLeg); vec3 c = uCloth;
      if (uThree > 0.5) c = mix(c, uBand, smoothstep(0.09 + e, 0.09 - e, min(side, abs(side - 0.36))) * below); else { c = mix(c, uBand, smoothstep(0.42 + e, 0.42 - e, side) * below); c = mix(c, uLine, smoothstep(0.06 + e, 0.06 - e, abs(side - 0.54)) * below); }
      float sewn = smoothstep(0.02 + e, 0.02, abs(side - 0.74)), thread = smoothstep(0.012 + e, 0.012, abs(abs(side - 0.74) - 0.05)) * step(0.4, fract(t * 260.0)), hem = smoothstep(0.0012, 0.0006, abs(t - 0.5200)) * (1.0 - uLeg), ribs = th * 84.0, rib = 0.5 + 0.5 * sin(ribs) * even(ribs), weave = 0.5 + 0.5 * sin(t * 4200.0 + th * 150.0) * even(t * 4200.0 + th * 150.0);
      c = mix(c, uCloth * (0.52 + 0.2 * rib), knit); c *= (1.0 - 0.45 * sewn) * (1.0 + 0.25 * thread * fine) * (1.0 - 0.5 * hem) * (0.93 + 0.14 * nNoise(vec2(th * 2.0, t * 24.0))) * (0.95 + 0.10 * weave * fine);
      vec2 pull = vec2(th * 0.9 + t * 9.0, t * 27.0 - th * 0.8 + 1.7 * nNoise(vec2(th * 0.8, t * 9.0))); float a1 = nNoise(pull), a2 = nNoise(pull * vec2(2.1, 2.3) + 7.3), crease = (1.0 - abs(2.0 * a1 - 1.0)) * 0.7 + (1.0 - abs(2.0 * a2 - 1.0)) * 0.3; crease *= crease * (1.0 - knit); // thick cloth creases across the arm wherever it is pushed together
      c *= mix(0.34, 1.12, smoothstep(-0.0032, 0.0026, vArm.z)) * (1.0 - 0.42 * smoothstep(0.35, 0.95, crease)); // little light finds its way down into a fold
      c *= mix(mix(0.42, 1.0, smoothstep(0.30, 0.50, t)), 1.0, uLeg); // the elbows are down between the sides of the car
      c = mix(vec3(dot(c, vec3(0.3, 0.6, 0.1))), c, 0.88);
      c *= mix(1.0, mix(0.26, 0.14, smoothstep(0.12, 0.42, t)), uLeg); // the legs lie deep in the car
      diffuseColor.rgb = c; gCloth = -0.0030 * crease + 0.0011 * (nNoise(vec2(th * 5.0, t * 70.0)) + 0.5 * nNoise(vec2(th * 13.0, t * 160.0))) - 0.0008 * sewn + 0.0005 * knit * rib - 0.0010 * hem + 0.00006 * weave * fine;`,
      normal_fragment_maps: '@\nnormal = bumped(-vViewPosition, normal, gCloth);' } });
  suit.userData.bend = uBend; suit.userData.shadow = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), 'sleeve', { uniforms: { uBend }, vertHead: BEND, vert: { begin_vertex: bent.begin_vertex } }); return suit;
}

// Adds hands to the wheel, and arms and legs to the car. Returns a function that bends the arms each frame.
export function addLimbs(body, wheel, seat, color, team) {
  const kit = suitOf(team, color), cloth = gloveMaterial(kit.glove, kit.line), at = grip(wheel), wr = WRIST.clone().applyAxisAngle(V(0, 0, 1), at.lean), x = V(0, 0, 0), y = V(0, 0, 0), z = V(0, 0, 0), d = V(0, 0, 0), n = V(0, 0, 0), w = V(0, 0, 0), M = new THREE.Matrix4();
  const limb = (side, leg) => { const suit = sleeveMaterial(kit, leg), o = new THREE.Mesh(sleeve(side), suit); o.castShadow = true; o.customDepthMaterial = suit.userData.shadow; o.frustumCulled = false; body.add(o); return o; };
  // from a (shoulder or hip) to b (wrist or foot), the joint between them on the side of `out`; girth: how thick, size: how long
  const lay = (o, a, b, out, size = 1, girth = 1) => { d.subVectors(b, a); const bend = bendFor(d.length() / size), [ex, ey] = middle(UPPER + FORE, bend), L = Math.hypot(ex, ey); d.normalize(); n.copy(out).addScaledVector(d, -out.dot(d)).normalize(); y.copy(d).multiplyScalar(ey / L).addScaledVector(n, ex / L); x.copy(d).multiplyScalar(ex / L).addScaledVector(n, -ey / L); z.crossVectors(x, y); M.makeBasis(x, y, z); o.quaternion.setFromRotationMatrix(M); o.position.copy(a); o.scale.set(size, size, size * girth); o.material.userData.bend.value = bend; };
  const arms = [-1, 1].map((s) => { const h = new THREE.Mesh(glove(s), cloth); h.position.set(at.x, at.y, s * at.z); h.rotation.z = at.lean; h.castShadow = true; wheel.add(h); return { s, wrist: V(at.x + wr.x, at.y + wr.y, s * (at.z + wr.z)), shoulder: V(seat - 0.02, 0.5, s * 0.195), out: V(0, -1, s * 0.55), arm: limb(s) }; });
  for (const s of [-1, 1]) lay(limb(s, true), V(seat + 0.14, 0.27, s * 0.085), V(wheel.position.x + 0.44, 0.3, s * 0.1), V(0, 1, s * 0.2), 1.66, 0.92);
  return () => { wheel.updateMatrix(); for (const a of arms) lay(a.arm, a.shoulder, w.copy(a.wrist).applyMatrix4(wheel.matrix), a.out); };
}
