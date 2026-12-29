// Hard Rock Stadium, which the lap of Miami runs round: a white square canopy hung from four spires, open over the grass.
// Sizes along and across are read off the satellite photo; the canopy's height is the map's, the spires reach 107 m.
import * as THREE from 'three';
import { canvasTexture, geometry, flooded } from './util.js';

const HOLE = [0.6, 0.47], OPENING = [0.49, 0.35], WALL = 0.89, SPIRE = [0.71, 0.71], SPIRE_TOP = 107, DECKS = 5, BAY = 9;

/** The four corners of a footprint with bulging sides: the longest diagonal, then the point furthest from it on each side. */
export function squareOf(P) {
  let a = P[0], c = P[1], far = 0; for (const p of P) for (const q of P) { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d > far) { far = d; a = p; c = q; } }
  const off = (p) => (c[0] - a[0]) * (p[1] - a[1]) - (c[1] - a[1]) * (p[0] - a[0]), s = [...P].sort((p, q) => off(p) - off(q)); return [a, s[0], c, s[s.length - 1]];
}

export function stadium(C, flood) {
  const b = C.scenery.buildings.find((q) => q.name === 'Hard Rock Stadium'); if (!b) return null;
  const P = []; for (let i = 0; i < b.p.length; i += 2) P.push([b.p[i], b.p[i + 1]]);
  let [p, q, r, s] = squareOf(P); if (Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(r[0] - q[0], r[1] - q[1])) [p, q, r, s] = [q, r, s, p]; // u runs along the longer side, like the field
  const mid = (k) => (p[k] + q[k] + r[k] + s[k]) / 4, along = (k) => (q[k] + r[k] - p[k] - s[k]) / 4, across = (k) => (s[k] + r[k] - p[k] - q[k]) / 4;
  const O = [mid(0), mid(1)], U = [along(0), along(1)], V = [across(0), across(1)], lu = Math.hypot(...U), lv = Math.hypot(...V), z = C.groundZ(...O), H = b.h, g = new THREE.Group();
  const at = (u, v, h) => [O[0] + U[0] * u + V[0] * v, z + h, -(O[1] + U[1] * u + V[1] * v)], CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  /** Four sides between two rectangles, each [u, v, height]; the texture runs in metres along and from 0 to 1 up. */
  const ring = (A, B, mat, wide = 1) => {
    const pos = [], uv = [], idx = []; CORNERS.forEach(([x, y], k) => { const [m, n] = CORNERS[(k + 1) % 4], L = (k % 2 ? lv * A[1] : lu * A[0]) * 2 / wide, o = pos.length / 3; pos.push(...at(x * A[0], y * A[1], A[2]), ...at(m * A[0], n * A[1], A[2]), ...at(x * B[0], y * B[1], B[2]), ...at(m * B[0], n * B[1], B[2])); uv.push(0, 0, L, 0, 0, 1, L, 1); idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); });
    return put(geometry(pos, idx, { uv: [uv, 2] }), mat);
  };
  const put = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m); return m; }, lit = (o) => flooded(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7, ...o }), flood, 0.15);
  const white = lit({ color: 0xeef0f1 }), steel = lit({ color: 0xc9d6dd, metalness: 0.3, roughness: 0.4 }), glass = lit({ color: 0x9fc0d2, roughness: 0.25, transparent: true, opacity: 0.7 }), grass = lit({ color: 0x2b4720, roughness: 1 });
  const decks = lit({ map: canvasTexture(128, 640, (c, w, h) => { // open floors: a white parapet, shade behind it, a column every bay
    c.fillStyle = '#2a3036'; c.fillRect(0, 0, w, h); const f = h / DECKS; for (let k = 0; k < DECKS; k++) { const sh = c.createLinearGradient(0, k * f, 0, (k + 1) * f); sh.addColorStop(0, '#14181c'); sh.addColorStop(1, '#4a525a'); c.fillStyle = sh; c.fillRect(0, k * f, w, f); c.fillStyle = '#c4c8ca'; c.fillRect(0, k * f, 12, f); c.fillStyle = '#e9ebec'; c.fillRect(0, k * f, w, f * 0.1); if (k < DECKS - 1) c.fillRect(0, (k + 0.74) * f, w, f * 0.26); }
  }) });
  const seats = lit({ map: canvasTexture(64, 256, (c, w, h) => { c.fillStyle = '#0b7f8c'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.16)'; for (let k = 0; k < h; k += 8) c.fillRect(0, k, w, 2); c.fillStyle = '#c9ced1'; c.fillRect(0, 0, 3, h); }) });
  const wall = H * 0.68, [hu, hv] = HOLE, [ou, ov] = OPENING;
  ring([1, 1, H - 3], [hu, hv, H], white); ring([1, 1, H - 4.5], [hu, hv, H - 1.5], white); ring([1, 1, H - 4.5], [1, 1, H - 3], white); // the canopy, rising a little to the middle
  ring([hu, hv, H], [ou, ov, H + 1], glass); ring([ou, ov, H - 0.8], [ou, ov, H + 1], steel);
  ring([WALL, WALL, -1], [WALL, WALL, wall], decks, BAY); ring([WALL, WALL, wall], [0.8, 0.78, wall], white);
  ring([0.5, 0.36, 1.5], [0.66, 0.56, 13], seats, 12); ring([0.66, 0.56, 17], [0.8, 0.78, wall], seats, 12); ring([0.66, 0.56, 13], [0.66, 0.56, 17], white); ring([0.5, 0.36, -1], [0.5, 0.36, 1.5], white);
  put(geometry(CORNERS.flatMap(([u, v]) => at(u * 0.5, v * 0.36, 0.3)), [0, 1, 2, 0, 2, 3]), grass);
  const ramp = new THREE.CylinderGeometry(13, 13, wall, 28, 1, true), wound = ramp.attributes.uv; for (let k = 0; k < wound.count; k++) wound.setX(k, wound.getX(k) * 9);
  const rope = (a, c, w) => { const A = new THREE.Vector3(...a), D = new THREE.Vector3(...c).sub(A), m = put(new THREE.CylinderGeometry(w, w, D.length(), 5), steel); m.position.copy(A).addScaledVector(D, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize()); };
  for (const [u, v] of CORNERS) {
    put(ramp, decks).position.set(...at(u * 0.87, v * 0.86, wall / 2)); // the spiral ramps
    const [x, , y] = at(u * SPIRE[0], v * SPIRE[1], 0), m = put(new THREE.CylinderGeometry(0.35, 1.9, SPIRE_TOP, 12), steel); m.position.set(x, z + SPIRE_TOP / 2, y);
    for (const [du, dv] of [[0.24, 0], [-0.24, 0], [0, 0.26], [0, -0.26], [0.2, 0.2], [-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2]]) rope([x, z + SPIRE_TOP - 6, y], at(u * SPIRE[0] + du, v * SPIRE[1] + dv, H - 1.5), 0.14);
  }
  return g;
}
