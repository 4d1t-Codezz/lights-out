// A kit for real buildings: boxes, beams, pipes and swept shapes gathered by material, so a whole building is a handful of draws.
import * as THREE from 'three';
import { geometry, loadTexture, flooded, patch, NOISE } from './util.js';

// Sweeps a profile of [outward, height] pairs along a line of points. Every piece of the profile is its own strip, so steps keep hard edges.
export function sweep(P, profile, uvScale = 1) {
  const pos = [], uv = [], idx = [], acc = [0];
  for (let q = 1; q < profile.length; q++) acc.push(acc[q - 1] + Math.hypot(profile[q][0] - profile[q - 1][0], profile[q][1] - profile[q - 1][1]));
  for (let q = 0; q + 1 < profile.length; q++) P.forEach((p, k) => {
    for (const e of [q, q + 1]) { pos.push(p.x + p.nx * profile[e][0], p.z0 + profile[e][1], -(p.y + p.ny * profile[e][0])); uv.push(p.s * uvScale, acc[e] * uvScale); }
    if (k) { const b = pos.length / 3 - 2; idx.push(b - 2, b, b - 1, b - 1, b, b + 1); }
  });
  return geometry(pos, idx, { uv: [uv, 2] });
}
export function along(P, s) {
  let k = 1; while (k < P.length - 1 && P[k].s < s) k++;
  const a = P[k - 1], b = P[k], f = (s - a.s) / (b.s - a.s || 1), o = {};
  for (const m of ['x', 'y', 'nx', 'ny', 'z0']) o[m] = a[m] + (b[m] - a[m]) * f;
  return o;
}

/** A point beside the lap: s metres along, on one side, gap metres behind the barrier. */
export function beside(T, s, side, gap) { const c = T.posAt(s), nx = -Math.sin(c.hd) * side, ny = Math.cos(c.hd) * side, o = {}; let w = 0; for (; w < 60; w += 0.25) { T.wall(c.x + nx * w, c.y + ny * w, o); if (o.d < 0) break; } return [c.x + nx * (w + gap), c.y + ny * (w + gap)]; }
/** A straight wall to measure from: s metres along from a towards b, o metres out from it (positive to the right of a to b), h metres above z. */
export function frame(a, b, z) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
  return { l, z, ux, uy, yaw: Math.atan2(uy, ux), at: (s, o, h) => new THREE.Vector3(a[0] + ux * s + uy * o, z + h, -(a[1] + uy * s - ux * o)), ground: (s, o) => [a[0] + ux * s + uy * o, a[1] + uy * s - ux * o] };
}

export class Kit {
  constructor(scale = {}) { this.sets = new Map(); this.scale = scale; } // scale: metres one repeat of a material's picture covers
  set(m) { let q = this.sets.get(m); if (!q) this.sets.set(m, (q = { p: [], n: [], u: [], c: [] })); return q; }
  // a flat piece with any number of corners, counter-clockwise from outside; its picture is laid on in metres
  face(m, V, color = null) {
    const q = this.set(m), n = new THREE.Vector3().crossVectors(V[1].clone().sub(V[0]), V[2].clone().sub(V[0])).normalize(), k = 1 / (this.scale[m] || 1), side = Math.abs(n.y) > 0.75 ? (V.length === 4 ? V[1].clone().sub(V[0]).normalize() : new THREE.Vector3(1, 0, 0)) : new THREE.Vector3(0, 1, 0).cross(n).normalize(), up = n.clone().cross(side), c = color ? new THREE.Color(color) : null;
    for (let i = 1; i + 1 < V.length; i++) for (const v of [V[0], V[i], V[i + 1]]) { q.p.push(v.x, v.y, v.z); q.n.push(n.x, n.y, n.z); q.u.push(v.dot(side) * k, v.dot(up) * k); q.c.push(c ? c.r : 1, c ? c.g : 1, c ? c.b : 1); }
  }
  box(m, F, [s0, s1], [o0, o1], [h0, h1], color = null, skip = '') {
    const P = (s, o, h) => F.at(s, o, h), a = P(s0, o0, h0), b = P(s1, o0, h0), c = P(s1, o1, h0), d = P(s0, o1, h0), e = P(s0, o0, h1), f = P(s1, o0, h1), g = P(s1, o1, h1), i = P(s0, o1, h1);
    if (!skip.includes('t')) this.face(m, [i, g, f, e], color); if (!skip.includes('b')) this.face(m, [a, b, c, d], color);
    this.face(m, [b, a, e, f], color); this.face(m, [d, c, g, i], color); this.face(m, [a, d, i, e], color); this.face(m, [c, b, f, g], color);
  }
  pipe(m, A, B, r, sides = 6, color = null, r2 = r) {
    const q = this.set(m), dir = B.clone().sub(A), l = dir.length(); if (l < 1e-3) return; dir.divideScalar(l); const x = (Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).cross(dir).normalize(), y = dir.clone().cross(x), c = color ? new THREE.Color(color) : new THREE.Color(1, 1, 1), N = [];
    for (let k = 0; k <= sides; k++) { const a = (k / sides) * Math.PI * 2; N.push(x.clone().multiplyScalar(Math.cos(a)).addScaledVector(y, Math.sin(a))); }
    for (let k = 0; k < sides; k++) for (const [n, e, R] of [[k, A, r], [k + 1, A, r], [k + 1, B, r2], [k, A, r], [k + 1, B, r2], [k, B, r2]]) { q.p.push(e.x + N[n].x * R, e.y + N[n].y * R, e.z + N[n].z * R); q.n.push(N[n].x, N[n].y, N[n].z); q.u.push(n / sides, e === A ? 0 : l); q.c.push(c.r, c.g, c.b); }
  }
  line(m, pts, r, sides = 6, color = null) { for (let k = 0; k + 1 < pts.length; k++) this.pipe(m, pts[k], pts[k + 1], r, sides, color); }
  geometry(m) { const q = this.sets.get(m), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(q.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(q.c, 3)); return g; }
  /** One mesh per material that was used. */
  meshes(mats, group, shadow = () => true) { for (const m of this.sets.keys()) { const o = new THREE.Mesh(this.geometry(m), mats[m]); o.name = m; o.castShadow = shadow(m); o.receiveShadow = true; group.add(o); } }
}

/** Sunlight thrown back by the ground: it is what lights the underside of a roof and the shaded side of a stand by day. main.js sets it with the sky. */
export const BOUNCE = { value: 0 };
/** The walls, metals and glass that buildings are made of. Photographed materials from Poly Haven (CC0); large soft stains keep them from looking tiled. */
export function materials(flood) {
  const base = import.meta.env.BASE_URL, two = { side: THREE.DoubleSide }, t = (f, srgb) => loadTexture(`${base}tex/${f}.webp`, { srgb });
  const real = (file, o, n = 0.8) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, ...two, ...o }); if (file) Object.assign(m, { map: t(file, true), normalMap: t(file + '_n'), normalScale: new THREE.Vector2(n, n) }); return m; };
  const tone = (m, [r, g, b]) => { m.color.setRGB(r, g, b); return m; }, M = {
    stone: tone(real('limestone', {}), [0.98, 0.93, 0.84]), white: tone(real('plaster', { roughness: 0.75 }, 0.35), [2.3, 2.22, 2.02]), concrete: tone(real('plaster', {}, 0.7), [1.25, 1.2, 1.1]), ribbed: tone(real('ribbed', { roughness: 0.5, metalness: 0.35 }), [3.2, 3.2, 3.1]), shingle: tone(real('shingle', {}), [1.5, 1.45, 1.4]),
    steel: real(null, { color: 0xa9adaf, metalness: 0.65, roughness: 0.42 }), paint: real(null, { color: 0xffffff, roughness: 0.45 }), seat: real(null, { color: 0xffffff, roughness: 0.5 }), dark: real(null, { color: 0x17181a, roughness: 0.8 }), membrane: real(null, { color: 0xf1ebdc, roughness: 0.8 }),
    wood: real(null, { color: 0xffffff, roughness: 0.85 }), glass: new THREE.MeshStandardMaterial({ color: 0x0b1013, roughness: 0.06, metalness: 0.25, envMapIntensity: 1.25, emissive: 0xffd9a4, emissiveIntensity: 0, ...two }), pane: new THREE.MeshStandardMaterial({ color: 0xa9c4c6, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.28, ...two, depthWrite: false }), lamp: new THREE.MeshStandardMaterial({ color: 0xfff2dc, emissive: 0xffe7c2, emissiveIntensity: 1.5, vertexColors: false }) };
  for (const k of ['stone', 'white', 'concrete', 'ribbed', 'shingle', 'membrane', 'steel', 'seat', 'wood']) patch(M[k], 'weather' + k, { uniforms: { uBounce: BOUNCE }, vertHead: 'varying vec3 vAt;', vert: { begin_vertex: '@\nvAt = position;' }, fragHead: `varying vec3 vAt; uniform float uBounce; ${NOISE}`, frag: { emissivemap_fragment: '@\n{ float down = 0.5 - 0.5 * inverseTransformDirection(normal, viewMatrix).y; totalEmissiveRadiance += diffuseColor.rgb * uBounce * down * down; }', color_fragment: `@
    #ifdef USE_MAP
      diffuseColor.rgb = mix(textureLod(map, vec2(0.5), 11.0).rgb * diffuse, diffuseColor.rgb, ${k === 'white' ? '0.35' : k === 'concrete' ? '0.55' : '1.0'});
    #endif
    { vec2 q = vec2(vAt.x + vAt.z, vAt.y); diffuseColor.rgb *= 0.93 + 0.08 * nNoise(q * vec2(0.13, 0.2)) + 0.05 * nNoise(q * vec2(1.7, 0.35)); ${k === 'white' || k === 'concrete' ? 'vec2 j = abs(fract(vMapUv * vec2(1.25, 1.6)) - 0.5) / fwidth(vMapUv * vec2(1.25, 1.6)); float near_ = 1.0 - smoothstep(0.02, 0.12, max(fwidth(vMapUv.x), fwidth(vMapUv.y))); diffuseColor.rgb *= 1.0 - 0.28 * near_ * (1.0 - smoothstep(0.4, 1.4, min(j.x, j.y))) ;' : ''} }` } }); // broad stains, and streaks where rain runs down
  patch(M.glass, 'rooms', { vertHead: 'varying vec2 vRoom;', vert: { begin_vertex: '@\nvRoom = uv;' }, fragHead: `varying vec2 vRoom; ${NOISE}`, frag: { emissivemap_fragment: `vec2 cell = floor(vRoom / vec2(3.0, 1.6)); float on = step(0.45, nHash(cell + 3.7)); totalEmissiveRadiance *= on * (0.5 + 0.5 * nHash(cell)) * (0.6 + 0.4 * smoothstep(0.0, 1.0, fract(vRoom.y / 1.6)));`,
    color_fragment: '@\n{ vec2 g = abs(fract(vRoom / vec2(1.5, 3.2)) - 0.5); float w = max(smoothstep(0.482, 0.49, g.x), smoothstep(0.488, 0.494, g.y)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.32), w); }' } }); // aluminium frames, and rooms with the lights on after dark
  for (const [k, m] of Object.entries(M)) if (k !== 'lamp') flooded(m, flood, 0.3);
  return M;
}
export const SCALE = { stone: 2.2, white: 5, concrete: 4, ribbed: 1.5, shingle: 2.4 };
