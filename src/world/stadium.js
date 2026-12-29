// Hard Rock Stadium, which the lap of Miami runs round: a white square canopy hung from four spires, open over the grass.
// Published: canopy 157 ft and spires 357 ft above the ground, eight pillars under the canopy, two spiral ramps at every corner. Sizes along and across are read off the satellite photo.
// Guessed: where exactly the pillars and ramps stand (two at each end of the four trusses that cross under the spires), the heights of the floors, and what is printed on the banners.
import * as THREE from 'three';
import { canvasTexture, geometry, flooded } from './util.js';
import { Kit, frame } from './build.js';

const HOLE = [0.6, 0.47], OPENING = [0.49, 0.35], WALL = 0.89, SPIRE = [0.71, 0.71], SPIRE_TOP = 108.8, CANOPY = 47.9, FLOORS = [0, 6.4, 11.8, 17.2, 22.6, 28], BAY = 9.2;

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
  const O = [mid(0), mid(1)], U = [along(0), along(1)], V = [across(0), across(1)], lu = Math.hypot(...U), lv = Math.hypot(...V), z = C.groundZ(...O), H = CANOPY, g = new THREE.Group();
  const at = (u, v, h) => [O[0] + U[0] * u + V[0] * v, z + h, -(O[1] + U[1] * u + V[1] * v)], CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  /** Four sides between two rectangles, each [u, v, height]; the texture runs in metres along and from 0 to 1 up. */
  const ring = (A, B, mat, wide = 1) => {
    const pos = [], uv = [], idx = []; CORNERS.forEach(([x, y], k) => { const [m, n] = CORNERS[(k + 1) % 4], L = (k % 2 ? lv * A[1] : lu * A[0]) * 2 / wide, o = pos.length / 3; pos.push(...at(x * A[0], y * A[1], A[2]), ...at(m * A[0], n * A[1], A[2]), ...at(x * B[0], y * B[1], B[2]), ...at(m * B[0], n * B[1], B[2])); uv.push(0, 0, L, 0, 0, 1, L, 1); idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); });
    return put(geometry(pos, idx, { uv: [uv, 2] }), mat);
  };
  const put = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m); return m; }, lit = (o) => flooded(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7, ...o }), flood, 0.15);
  const white = lit({ color: 0xeef0f1 }), steel = lit({ color: 0xc9d6dd, metalness: 0.3, roughness: 0.4 }), glass = lit({ color: 0x9fc0d2, roughness: 0.25, transparent: true, opacity: 0.7 }), grass = lit({ color: 0x2b4720, roughness: 1 });
  const seats = lit({ map: canvasTexture(64, 256, (c, w, h) => { c.fillStyle = '#0b7f8c'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.16)'; for (let k = 0; k < h; k += 8) c.fillRect(0, k, w, 2); c.fillStyle = '#c9ced1'; c.fillRect(0, 0, 3, h); }) });
  const wall = H * 0.68, [hu, hv] = HOLE, [ou, ov] = OPENING;
  ring([1, 1, H - 3], [hu, hv, H], white); ring([1, 1, H - 4.5], [hu, hv, H - 1.5], white); ring([1, 1, H - 4.5], [1, 1, H - 3], white); // the canopy, rising a little to the middle
  ring([hu, hv, H], [ou, ov, H + 1], glass); ring([ou, ov, H - 0.8], [ou, ov, H + 1], steel);
  ring([WALL, WALL, wall], [0.8, 0.78, wall], white);
  ring([0.5, 0.36, 1.5], [0.66, 0.56, 13], seats, 12); ring([0.66, 0.56, 17], [0.8, 0.78, wall], seats, 12); ring([0.66, 0.56, 13], [0.66, 0.56, 17], white); ring([0.5, 0.36, -1], [0.5, 0.36, 1.5], white);
  put(geometry(CORNERS.flatMap(([u, v]) => at(u * 0.5, v * 0.36, 0.3)), [0, 1, 2, 0, 2, 3]), grass);
  const rope = (a, c, w) => { const A = new THREE.Vector3(...a), D = new THREE.Vector3(...c).sub(A), m = put(new THREE.CylinderGeometry(w, w, D.length(), 5), steel); m.position.copy(A).addScaledVector(D, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize()); };
  for (const [u, v] of CORNERS) {
    const [x, , y] = at(u * SPIRE[0], v * SPIRE[1], 0), m = put(new THREE.CylinderGeometry(0.35, 1.9, SPIRE_TOP, 12), steel); m.position.set(x, z + SPIRE_TOP / 2, y);
    for (const [du, dv] of [[0.24, 0], [-0.24, 0], [0, 0.26], [0, -0.26], [0.2, 0.2], [-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2]]) rope([x, z + SPIRE_TOP - 6, y], at(u * SPIRE[0] + du, v * SPIRE[1] + dv, H - 1.5), 0.14);
  }
  facade({ g, lit, z, wall, H, spot: (u, v) => [O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v] });
  return g;
}

/** Four fronts of open floors between concrete columns, two spiral ramps at each corner, printed banners, and the trusses and pillars that carry the canopy. */
function facade({ g, lit, z, wall, H, spot }) {
  const K = new Kit(), at3 = (u, v, h) => { const [x, y] = spot(u, v); return new THREE.Vector3(x, z + h, -y); }, WHITE = '#e6e6e1', CONC = '#c3c1b9', AQUA = '#0f8f98';
  const prints = canvasTexture(1024, 512, (c, w, h) => { const n = 6, q = w / n, ink = [['#0b7f8c', '#e9e6dc', '#e2722e'], ['#e2722e', '#0b7f8c', '#f1eee4'], ['#123a56', '#19a0a8', '#e9e6dc'], ['#e9e6dc', '#0b7f8c', '#e2722e'], ['#0f6f7c', '#123a56', '#e2722e'], ['#c95a2a', '#f1eee4', '#123a56']]; // waves, suns and palm leaves: no words
    ink.forEach(([a, b, d], k) => { c.save(); c.beginPath(); c.rect(k * q, 0, q, h); c.clip(); c.translate(k * q, 0); c.fillStyle = a; c.fillRect(0, 0, q, h); c.fillStyle = d; c.beginPath(); c.arc(q * (0.3 + 0.4 * (k % 2)), h * 0.26, q * 0.24, 0, 7); c.fill(); if (k % 2) for (let i = 0; i < 9; i++) { c.save(); c.translate(q * 0.5, h * 0.96); c.rotate((i - 4) * 0.3); c.fillStyle = b; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(q * 0.16, -h * 0.28, 0, -h * 0.55); c.quadraticCurveTo(-q * 0.05, -h * 0.26, 0, 0); c.fill(); c.restore(); } else for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? a : b; c.beginPath(); c.moveTo(0, h * (0.58 + i * 0.1)); c.bezierCurveTo(q * 0.35, h * (0.46 + i * 0.1), q * 0.6, h * (0.7 + i * 0.1), q, h * (0.55 + i * 0.1)); c.lineTo(q, h); c.lineTo(0, h); c.fill(); } c.restore(); }); }, { wrap: false });
  const mats = { white: lit({ vertexColors: true, roughness: 0.75 }), shade: lit({ vertexColors: true, roughness: 0.95 }), steel: lit({ vertexColors: true, metalness: 0.3, roughness: 0.45 }), glass: lit({ color: 0x141b20, roughness: 0.12, metalness: 0.2 }) }, sheets = { p: [], u: [], i: [] };
  const helix = (F, s, o, R, way) => { // a ramp winding round an open well, with a parapet on both sides
    const TURNS = 5, N = 26 * TURNS, P = (k, r, h) => { const a = (way * k * Math.PI * 2) / 26 + 0.4; return F.at(s + Math.cos(a) * r, o + Math.sin(a) * r, h + ((wall - 1.2) * k) / N); };
    for (let k = 0; k < N; k++) { for (const [r0, h0, r1, h1, m, c] of [[R, -0.5, R, 1.15, 'white', WHITE], [R - 0.3, 0, R - 0.3, 1.15, 'white', '#a9aba8'], [R - 0.3, 1.15, R, 1.15, 'white', WHITE], [R, -0.5, R - 4.6, -0.5, 'shade', '#77797a'], [R - 0.3, 0, R - 4.6, 0, 'shade', '#8f908c'], [R - 4.6, -0.5, R - 4.6, 1.1, 'white', '#b9bab5']]) K.face(m, [P(k, r0, h0), P(k + 1, r0, h0), P(k + 1, r1, h1), P(k, r1, h1)], c); }
    for (let k = 0; k < 13; k++) { const a = (k * Math.PI * 2) / 13; K.pipe('shade', F.at(s + Math.cos(a) * (R - 0.7), o + Math.sin(a) * (R - 0.7), -1), F.at(s + Math.cos(a) * (R - 0.7), o + Math.sin(a) * (R - 0.7), wall - 1), 0.24, 5, '#9c9c96'); } K.pipe('shade', F.at(s, o, -1), F.at(s, o, wall + 0.6), R - 4.7, 14, '#7d8080'); };
  const turn = (([ax, ay], [bx, by], [cx, cy]) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax) > 0)(spot(-1, -1), spot(1, -1), spot(1, 1)), ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; if (!turn) ring.reverse(); // walked so that outward is on the right
  ring.forEach(([u, v], side) => {
    const [m, n] = ring[(side + 1) % 4], F = frame(spot(u * WALL, v * WALL), spot(m * WALL, n * WALL), z), l = F.l, E = 22.6, bays = Math.round((l - 2 * E) / BAY), w = (l - 2 * E) / bays;
    K.box('shade', F, [2, l - 2], [-6.2, -6], [-1, wall], '#3b4247', 'tb'); K.box('glass', F, [E, l - E], [-2.6, -2.5], [FLOORS[2] + 0.3, FLOORS[3] - 0.6]); K.box('glass', F, [E, l - E], [-4, -3.9], [0, 4.6]);
    FLOORS.slice(1).forEach((h, k) => { K.box('white', F, [1, l - 1], [-6, 0.5], [h - 0.55, h], k % 2 ? '#d7d7d2' : WHITE); K.box('white', F, [1, l - 1], [0.2, 0.5], [h, h + 1.05], WHITE, 'b'); K.pipe('steel', F.at(1, 0.35, h + 1.3), F.at(l - 1, 0.35, h + 1.3), 0.05, 4, '#9aa0a2'); if (k === 1) K.box('white', F, [1, l - 1], [0.5, 0.54], [h - 0.1, h + 0.35], AQUA); for (let q = 0; q < bays; q++) { const t = E + (q + 0.5) * w, seed = (q * 7 + k * 3 + side * 5) % 6; K.box('shade', F, [t - w * 0.3, t + w * (seed > 3 ? 0.05 : 0.3)], [-5.98, -5.9], [h + 0.2, h + (seed % 2 ? 2.6 : 3.3)], ['#6f6a5f', '#23292d', '#7a7f80', '#1f2a30', '#58636a', '#2b3135'][seed]); } }); // stalls, doors and dark openings at the back of each floor
    for (let q = 0; q <= bays; q++) { const s = E + q * w; K.box('white', F, [s - 0.5, s + 0.5], [-0.7, 1.1], [-1, FLOORS[5]], CONC, 'tb'); K.face('white', [F.at(s - 0.5, 1.1, FLOORS[5]), F.at(s + 0.5, 1.1, FLOORS[5]), F.at(s + 0.5, 4.6, wall), F.at(s - 0.5, 4.6, wall)], CONC); for (const e of [-0.5, 0.5]) K.face('white', [F.at(s + e, -0.7, FLOORS[5]), F.at(s + e, 1.1, FLOORS[5]), F.at(s + e, 4.6, wall), F.at(s + e, -0.7, wall)], CONC); }
    K.face('white', [F.at(1, 0.5, FLOORS[5] + 1.05), F.at(l - 1, 0.5, FLOORS[5] + 1.05), F.at(l - 1, 4.7, wall), F.at(1, 4.7, wall)], '#cfcfc9'); K.box('white', F, [0, l], [-1, 4.9], [wall, wall + 0.9], WHITE); K.box('white', F, [0, l], [4.9, 4.95], [wall + 0.2, wall + 0.6], AQUA); // the back of the upper deck leans out over the floors
    const spots = [[0.12, 0.3, 0.7, 0.88], [0.2, 0.5, 0.8], [0.08, 0.36, 0.64, 0.92], [0.26, 0.5, 0.74]][side]; spots.forEach((f, q) => { const k = Math.min(bays - 2, Math.floor(f * bays)), a = E + k * w + 0.7, e = a + 2 * w - 1.4, j = (q * 2 + side * 3 + 1) % 6, d = sheets.p.length / 3; for (const [s, h, x, y] of [[a, 8.2, 0, 0], [e, 8.2, 1, 0], [e, 27.2, 1, 1], [a, 27.2, 0, 1]]) { const p = F.at(s, 0.95, h); sheets.p.push(p.x, p.y, p.z); sheets.u.push((j + 0.01 + x * 0.98) / 6, y); } sheets.i.push(d, d + 1, d + 2, d, d + 2, d + 3); for (const h of [8.2, 27.2]) K.pipe('steel', F.at(a, 0.95, h), F.at(e, 0.95, h), 0.08, 5, '#c9cccd'); });
    helix(F, 12, 2, 9.4, 1); helix(F, l - 12, 2, 9.4, -1);
  });
  const [su, sv] = SPIRE, deep = 6.5, beam = (a, b) => { const n = 18, top = (t) => a.clone().lerp(b, t), low = (t) => { const p = top(t); p.y -= deep * Math.min(1, 0.35 + 2.6 * Math.min(t, 1 - t)); return p; }; for (const f of [top, low]) for (let k = 0; k < n; k++) K.pipe('steel', f(k / n), f((k + 1) / n), 0.45, 6, '#dfe2e2'); for (let k = 0; k < n; k++) { K.pipe('steel', top(k / n), low((k + 1) / n), 0.22, 4, '#dfe2e2'); K.pipe('steel', low(k / n), top(k / n), 0.22, 4, '#dfe2e2'); } };
  for (const e of [-1, 1]) { beam(at3(-0.96, e * sv, H - 4.4), at3(0.96, e * sv, H - 4.4)); beam(at3(e * su, -0.96, H - 4.6), at3(e * su, 0.96, H - 4.6)); for (const f of [-1, 1]) for (const [u, v] of [[e * 0.955, f * sv], [e * su, f * 0.955]]) { K.pipe('white', at3(u, v, -1), at3(u, v, H - 5.5), 1.75, 14, WHITE, 1.35); K.pipe('white', at3(u, v, -1), at3(u, v, 2.4), 2.3, 14, CONC); } }
  K.meshes(mats, g); const cloth = new THREE.Mesh(geometry(sheets.p, sheets.i, { uv: [sheets.u, 2] }), lit({ map: prints, color: 0xffffff, roughness: 0.85 })); cloth.receiveShadow = true; g.add(cloth);
}
