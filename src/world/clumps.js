// Trees made of clouds of leafy sprays on real limbs, for circuits whose trees the shared ones don't fit (pines.js, jungle.js).
// Trunk and leaves share one picture, with a strip of bark on its left, and one shape, so that a tree is a single draw.
import * as THREE from 'three';
import { flooded, geometry, patch, rng, simplerFar, sunThrough } from './util.js';

/** One tree, in metres with y up. Returns it whole, and with half the sprays, each larger, for far away.
 * bones: limbs as [from, to, thick, thin], the first three being the trunk. puffs: clouds of sprays as [x, height, z, radius, which sprays]. fronds: single leaves as { p: four corners, uv: [left, right, bottom, top], light }.
 * bark: how much of the picture's width is bark. cards: [left, right] of every spray in the picture. sprays: how many a cloud. flat: how much lower than wide they are. wood: colour of the bark. */
export function clump({ bones = [], puffs = [], fronds = [], seed = 1, bark, cards, sprays = 9, flat = 0.68, wood = [1.02, 0.92, 0.88] }) {
  const rand = rng(seed), between = (a, b) => a + rand() * (b - a), pos = [], nor = [], uv = [], col = [], idx = [], wide = [], few = [], W = THREE.Vector3, up = new W(0, 1, 0);
  bones.forEach(([a, b, r0, r1], limb) => {
    const A = new W(...a), axis = new W(...b).sub(A), len = axis.length(), q = new THREE.Quaternion().setFromUnitVectors(up, axis.clone().normalize()), o = pos.length / 3, sides = limb < 3 ? 7 : 4;
    for (let k = 0; k <= sides; k++) for (const e of [0, 1]) { const t = (k / sides) * 6.2832, n = new W(Math.cos(t), 0, Math.sin(t)).applyQuaternion(q), R = e ? r1 : r0, p = n.clone().multiplyScalar(R).add(A).addScaledVector(axis, e), tone = Math.min(1, 0.72 + 0.06 * p.y); pos.push(p.x, p.y, p.z); wide.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push((k / sides) * bark * 0.9 + 0.004, (e * len) / 4 + a[1] * 0.07); col.push(wood[0] * tone, wood[1] * tone, wood[2] * tone); }
    for (let k = 0; k < sides; k++) { const i = o + k * 2, six = [i, i + 1, i + 3, i, i + 3, i + 2]; idx.push(...six); if (limb < 3) few.push(...six); }
  });
  const top = Math.max(...puffs.map((p) => p[1] + p[3] * 0.6)), low = Math.min(...puffs.map((p) => p[1] - p[3] * 0.5)), mid = puffs.reduce((s, p) => [s[0] + p[0] / puffs.length, s[1] + p[2] / puffs.length], [0, 0]); let card = 0;
  for (const [cx, cy, cz, R, which] of puffs) for (let k = 0; k < sprays; k++, card++) {
    const h = 0.95 - (1.5 * (k + 0.5)) / sprays, t = k * 2.39996 + cx * 3, f = Math.sqrt(1 - h * h), n = new W(f * Math.cos(t), h, f * Math.sin(t)), u = new W(between(-1, 1), between(-0.3, 0.3), between(-1, 1)).cross(n).normalize(), v = new W().crossVectors(n, u).normalize(); if (v.y < 0) { v.negate(); u.negate(); } // leaves point up and outwards
    n.addScaledVector(v, between(-0.5, 0.35)).normalize(); v.addScaledVector(n, -v.dot(n)).normalize(); const s = R * between(0.72, 1.0), c = new W(cx + n.x * R * 0.62, cy + n.y * R * 0.4, cz + n.z * R * 0.62), o = pos.length / 3, [a, b] = cards[which ?? card % cards.length], flip = rand() < 0.5;
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const off = new W(u.x * x + v.x * y, (u.y * x + v.y * y) * flat, u.z * x + v.z * y).multiplyScalar(s), p = off.clone().add(c); pos.push(p.x, p.y, p.z); wide.push(c.x + off.x * 1.4, c.y + off.y * 1.4, c.z + off.z * 1.4);
      const m = new W((p.x - cx) / R * 0.7 + (p.x - mid[0]) * 0.1, 0.35 + (p.y - cy) / R * 0.9, (p.z - cz) / R * 0.7 + (p.z - mid[1]) * 0.1).normalize(); nor.push(m.x, m.y, m.z); uv.push(flip === x > 0 ? a : b, (y + 1) / 2);
      const l = Math.min(1, Math.max(0.3, 0.42 + 0.34 * ((p.y - cy) / R + 0.5) + 0.3 * ((p.y - low) / (top - low) - 0.3))); col.push(l, l, l * 0.96); }
    const six = [o, o + 1, o + 2, o, o + 2, o + 3]; idx.push(...six); if (card % 2 === 0) few.push(...six);
  }
  for (const { p, uv: [a, b, c, d], light } of fronds) {
    const o = pos.length / 3; p.forEach((q, k) => { pos.push(...q); wide.push(...q); const n = new W(q[0], 0, q[2]).multiplyScalar(0.25).add(new W(0, 0.8, 0)).normalize(); nor.push(n.x, n.y, n.z); uv.push(k === 0 || k === 3 ? a : b, k < 2 ? c : d); const l = light * (k < 2 ? 0.8 : 1); col.push(l, l, l * 0.9); }); const six = [o, o + 1, o + 2, o, o + 2, o + 3]; idx.push(...six); few.push(...six);
  }
  const make = (p, i) => { const g = geometry(p, i, { uv: [uv, 2], color: [col, 3] }); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g; }; return [make(pos, idx), make(wide, few)];
}

/** What such trees are painted with: the crown is lit as one soft ball, and thousands of small leaves don't mirror the sky the way one flat sheet would. */
export function leafy(map, color, flood, thin) {
  map.wrapT = THREE.RepeatWrapping; // the bark runs on up the trunk
  const mat = flooded(new THREE.MeshStandardMaterial({ map, color: new THREE.Color(...color), vertexColors: true, alphaTest: 0.35, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.95 }), flood, 0.1);
  patch(mat, 'clumps', { frag: { normal_fragment_begin: 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;', aomap_fragment: '@\nreflectedLight.indirectSpecular *= 0.15; reflectedLight.directSpecular *= 0.3;' } }); return sunThrough(mat, thin);
}

/** Plants trees of these kinds (from clump) on places x, y, x, y ..., each a little different, and adds them to the group. size and tint: from, to. side: metres of the squares they are drawn in; reach: metres from which the lighter shape does. */
export function plant(C, group, mat, places, kinds, { name, size, tint: [red, blue], side = 420, reach = 160 }) {
  const rand = rng(77), between = (a, b) => a + rand() * (b - a), cells = new Map(), q = new THREE.Quaternion(), e = new THREE.Euler(), tint = new THREE.Color(), N = kinds.length;
  for (let k = 0; k < places.length; k += 2) { const x = places[k], y = places[k + 1], key = `${Math.floor(x / side)},${Math.floor(y / side)},${((k / 2) * 5 + Math.abs(Math.round(x))) % N}`, s = between(...size), w = s * between(0.88, 1.16); if (!cells.has(key)) cells.set(key, []); cells.get(key).push(new THREE.Matrix4().compose(new THREE.Vector3(x, C.groundZ(x, y), -y), q.setFromEuler(e.set(between(-0.06, 0.06), rand() * 6.28, between(-0.06, 0.06))), new THREE.Vector3(w, s, w * between(0.92, 1.08)))); }
  for (const [key, list] of cells) { const [near, far] = kinds[+key.split(',')[2]], m = new THREE.InstancedMesh(near, mat, list.length); list.forEach((M, k) => { m.setMatrixAt(k, M); const v = between(0.8, 1.12); m.setColorAt(k, tint.setRGB(v * between(...red), v, v * between(...blue))); }); m.name = name; m.computeBoundingSphere(); m.castShadow = true; simplerFar(m, far, reach); group.add(m); }
}
