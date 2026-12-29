// Mediterranean pines: stone pines with a bare reddish trunk under a wide flat umbrella, and Aleppo pines, crooked, with loose clouds of needles at several heights.
// Trunk and needles share one picture and one shape, so that a tree is a single draw.
import * as THREE from 'three';
import { canvasTexture, flooded, geometry, patch, rng, simplerFar, sunThrough } from './util.js';

const BARK = 0.11, CARDS = [[0.14, 0.56], [0.58, 1]]; // where the bark and the two sprays of needles lie in the picture, from left to right
/** Sprays of needles, every needle a stroke, beside a strip of plated bark. */
function drawNeedles(c, w, h) {
  const r = rng(812), line = (x, y, u, v) => { c.beginPath(); c.moveTo(x, y); c.lineTo(u, v); c.stroke(); };
  c.fillStyle = 'rgba(48,60,34,0.004)'; c.fillRect(0, 0, w, h); // the colour that shows through at the edges of the needles from far away
  c.fillStyle = '#3f2f27'; c.fillRect(0, 0, w * (BARK + 0.012), h); for (let k = 0; k < 900; k++) { const m = 0.78 + 0.4 * r(), x = r() * w * BARK, y = r() * h; c.fillStyle = `rgb(${Math.round(104 * m)},${Math.round((84 + 8 * r()) * m)},${Math.round(72 * m)})`; c.beginPath(); c.ellipse(x, y, 2 + 3.5 * r(), 7 + 13 * r(), (r() - 0.5) * 0.3, 0, 7); c.fill(); } // tall plates of bark with dark cracks between
  for (const [a, b] of CARDS) {
    const cx = ((a + b) / 2) * w, R = ((b - a) / 2) * w, tufts = []; c.lineCap = 'round';
    for (let k = 0; k < 9; k++) { const lean = (k - 4) * 0.62 + (r() - 0.5) * 0.3, L = R * (1.5 - 0.17 * Math.abs(k - 4)) * (0.8 + 0.25 * r()); let x = cx, y = h * 0.62, turn = lean; for (let q = 0; q < 9; q++) { const u = x + Math.sin(turn) * L / 11, v = y - Math.cos(turn) * L / 11; c.strokeStyle = '#4b3627'; c.lineWidth = 5 - q * 0.45; line(x, y, u, v); x = u; y = v; turn += (r() - 0.5) * 0.5; if (q > 0) tufts.push([x, y, turn + (r() - 0.5) * 1.6, q / 9]); } }
    for (let k = 0; k < 34; k++) { const t = r() * 6.28, d = Math.sqrt(r()) * 0.62 * R; tufts.push([cx + Math.cos(t) * d, h * 0.52 + Math.sin(t) * d * 1.05, t + 1.57, d / R]); }
    tufts.sort((p, q) => q[1] - p[1]); // the ones above lie in front, in more light
    for (const [x, y, turn, out] of tufts) { const shade = 0.55 + 0.75 * r() + 0.25 * out - 0.25 * (y / h - 0.5); for (let k = 0; k < 30; k++) { const t = turn + (r() + r() - 1) * 1.9, l = R * (0.12 + 0.11 * r()), m = shade * (0.45 + 0.65 * (k / 30) + 0.25 * r()); c.strokeStyle = `rgb(${Math.round(64 * m)},${Math.round(76 * m)},${Math.round(43 * m)})`; c.lineWidth = 1.5 + r(); line(x, y, x + Math.sin(t) * l, y - Math.cos(t) * l); } } // each tuft has its own shade, with the light needles drawn over the dark ones
  }
}

/** One pine. puffs: clouds of needles as [x, height, z, radius]; bones: limbs as [from, to, thick, thin], in metres with y up. Returns it whole, and with half the sprays, each larger, for far away. */
function shape(bones, puffs, seed) {
  const rand = rng(seed), between = (a, b) => a + rand() * (b - a), pos = [], nor = [], uv = [], col = [], idx = [], wide = [], few = [], W = THREE.Vector3, up = new W(0, 1, 0);
  bones.forEach(([a, b, r0, r1], limb) => {
    const A = new W(...a), axis = new W(...b).sub(A), len = axis.length(), q = new THREE.Quaternion().setFromUnitVectors(up, axis.clone().normalize()), o = pos.length / 3, sides = limb < 3 ? 7 : 4;
    for (let k = 0; k <= sides; k++) for (const e of [0, 1]) { const t = (k / sides) * 6.2832, n = new W(Math.cos(t), 0, Math.sin(t)).applyQuaternion(q), R = e ? r1 : r0, p = n.clone().multiplyScalar(R).add(A).addScaledVector(axis, e), tone = Math.min(1, 0.72 + 0.06 * p.y); pos.push(p.x, p.y, p.z); wide.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push((k / sides) * BARK * 0.9 + 0.004, (e * len) / 4 + a[1] * 0.07); col.push(1.02 * tone, 0.92 * tone, 0.88 * tone); }
    for (let k = 0; k < sides; k++) { const i = o + k * 2, six = [i, i + 1, i + 3, i, i + 3, i + 2]; idx.push(...six); if (limb < 3) few.push(...six); }
  });
  const top = Math.max(...puffs.map((p) => p[1] + p[3] * 0.6)), low = Math.min(...puffs.map((p) => p[1] - p[3] * 0.5)), mid = puffs.reduce((s, p) => [s[0] + p[0] / puffs.length, s[1] + p[2] / puffs.length], [0, 0]); let card = 0;
  for (const [cx, cy, cz, R] of puffs) for (let k = 0; k < 9; k++, card++) {
    const h = 0.95 - (1.5 * (k + 0.5)) / 9, t = k * 2.39996 + cx * 3, f = Math.sqrt(1 - h * h), n = new W(f * Math.cos(t), h, f * Math.sin(t)), u = new W(between(-1, 1), between(-0.3, 0.3), between(-1, 1)).cross(n).normalize(), v = new W().crossVectors(n, u).normalize(); if (v.y < 0) { v.negate(); u.negate(); } // needles point up and outwards
    n.addScaledVector(v, between(-0.5, 0.35)).normalize(); v.addScaledVector(n, -v.dot(n)).normalize(); const s = R * between(0.72, 1.0), c = new W(cx + n.x * R * 0.62, cy + n.y * R * 0.4, cz + n.z * R * 0.62), o = pos.length / 3, [a, b] = CARDS[card % 2], flip = rand() < 0.5;
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const off = new W(u.x * x + v.x * y, (u.y * x + v.y * y) * 0.68, u.z * x + v.z * y).multiplyScalar(s), p = off.clone().add(c); pos.push(p.x, p.y, p.z); wide.push(c.x + off.x * 1.4, c.y + off.y * 1.4, c.z + off.z * 1.4);
      const m = new W((p.x - cx) / R * 0.7 + (p.x - mid[0]) * 0.1, 0.35 + (p.y - cy) / R * 0.9, (p.z - cz) / R * 0.7 + (p.z - mid[1]) * 0.1).normalize(); nor.push(m.x, m.y, m.z); uv.push(flip === x > 0 ? a : b, (y + 1) / 2);
      const l = Math.min(1, Math.max(0.3, 0.42 + 0.34 * ((p.y - cy) / R + 0.5) + 0.3 * ((p.y - low) / (top - low) - 0.3))); col.push(l, l, l * 0.96); }
    const six = [o, o + 1, o + 2, o, o + 2, o + 3]; idx.push(...six); if (card % 2 === 0) few.push(...six);
  }
  const make = (p, i) => { const g = geometry(p, i, { uv: [uv, 2], color: [col, 3] }); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g; }; return [make(pos, idx), make(wide, few)];
}
/** Stone pine: trunk of this height, umbrella of this radius, how far it leans, number of clouds. */
function stone(high, reach, lean, count, seed) {
  const rand = rng(seed), bend = [lean * 0.35 + (rand() - 0.5) * 0.5, high * 0.5, (rand() - 0.5) * 0.7], fork = [lean, high, (rand() - 0.5) * 0.6], bones = [[[0, -0.8, 0], bend, 0.3, 0.24], [bend, fork, 0.24, 0.19]], puffs = [], main = [];
  const arms = 4 + Math.floor(rand() * 2); for (let k = 0; k < arms; k++) { const t = (k / arms) * 6.28 + rand() * 0.7, d = reach * (0.36 + 0.14 * rand()), e = [fork[0] + Math.cos(t) * d, high + 1.1 + 0.6 * rand(), fork[2] + Math.sin(t) * d]; main.push(e); bones.push([fork, e, 0.13, 0.07]); }
  const long = 0.82 + 0.36 * rand(), turn = rand() * 3; for (let k = 0; k < count; k++) { const t = k * 2.39996 + turn, d = reach * Math.sqrt((k + 0.4) / count) * (0.86 + 0.24 * rand()), x = fork[0] + Math.cos(t) * d * long, z = fork[2] + Math.sin(t) * d / long, R = 1.05 + 0.5 * rand(), y = high + 2.55 - 1.15 * (d / reach) ** 2 + (rand() - 0.5) * 0.5; puffs.push([x, y, z, R]); const near = main.reduce((a, b) => (Math.hypot(a[0] - x, a[2] - z) < Math.hypot(b[0] - x, b[2] - z) ? a : b)); bones.push([near, [x, y - 0.25, z], 0.06, 0.025]); }
  return shape(bones, puffs, seed + 1);
}
/** Aleppo pine: a crooked trunk that runs on into the crown, with clouds of needles on branches at several heights. */
function aleppo(high, lean, seed) {
  const rand = rng(seed), P = [[0, -0.8, 0]]; for (let k = 1; k <= 4; k++) P.push([lean * (k / 4) ** 1.4 + (rand() - 0.5) * 0.9, (high * k) / 4, (rand() - 0.5) * 1.1]); const bones = P.slice(1).map((b, k) => [P[k], b, 0.29 - k * 0.055, 0.235 - k * 0.055]), puffs = [[P[4][0], high + 0.5, P[4][2], 1.35]];
  for (let k = 0; k < 11; k++) { const f = 0.5 + 0.47 * (k / 10), i = Math.min(3, Math.floor(f * 4)), q = f * 4 - i, a = P[i].map((v, j) => v + (P[i + 1][j] - v) * q), t = k * 2.39996 + rand() * 0.9, d = (1 - (f - 0.5) * 1.25) * (2.1 + 1.6 * rand()), e = [a[0] + Math.cos(t) * d, a[1] + 0.5 + 0.7 * rand(), a[2] + Math.sin(t) * d]; bones.push([a, e, 0.085, 0.03]); puffs.push([...e, 0.95 + 0.55 * rand()]); }
  return shape(bones, puffs, seed + 1);
}

/** Plants pines on these places (x, y, x, y ...) and adds them to the group. */
export function pines(C, group, flood, places, { side = 420, reach = 160 } = {}) {
  const rand = rng(77), between = (a, b) => a + rand() * (b - a), kinds = [stone(6.6, 3.7, 0.4, 15, 11), aleppo(9.6, 1.6, 23), stone(8, 4.3, -0.7, 18, 37), stone(5.4, 2.9, 0.9, 12, 41), aleppo(8.2, -1.3, 59), stone(7.4, 3.3, -0.2, 13, 67)];
  const map = canvasTexture(1024, 512, drawNeedles, { wrap: false }); map.wrapT = THREE.RepeatWrapping; // the bark runs on up the trunk
  const mat = flooded(new THREE.MeshStandardMaterial({ map, color: new THREE.Color(1.25, 1.25, 1.2), vertexColors: true, alphaTest: 0.35, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.95 }), flood, 0.1);
  patch(mat, 'needles', { frag: { normal_fragment_begin: 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;', aomap_fragment: '@\nreflectedLight.indirectSpecular *= 0.15; reflectedLight.directSpecular *= 0.3;' } }); sunThrough(mat, 0.12);
  const cells = new Map(), q = new THREE.Quaternion(), e = new THREE.Euler(), tint = new THREE.Color();
  for (let k = 0; k < places.length; k += 2) { const x = places[k], y = places[k + 1], key = `${Math.floor(x / side)},${Math.floor(y / side)},${(((k / 2) * 5 + Math.abs(Math.round(x))) % 6)}`, s = between(0.88, 1.42), w = s * between(0.88, 1.16); if (!cells.has(key)) cells.set(key, []); cells.get(key).push(new THREE.Matrix4().compose(new THREE.Vector3(x, C.groundZ(x, y), -y), q.setFromEuler(e.set(between(-0.06, 0.06), rand() * 6.28, between(-0.06, 0.06))), new THREE.Vector3(w, s, w * between(0.92, 1.08)))); }
  for (const [key, list] of cells) { const [near, far] = kinds[+key.split(',')[2]], m = new THREE.InstancedMesh(near, mat, list.length); list.forEach((M, k) => { m.setMatrixAt(k, M); const v = between(0.8, 1.12); m.setColorAt(k, tint.setRGB(v * between(0.95, 1.12), v, v * between(0.88, 1))); }); m.name = 'pine'; m.computeBoundingSphere(); m.castShadow = true; simplerFar(m, far, reach); group.add(m); }
}
