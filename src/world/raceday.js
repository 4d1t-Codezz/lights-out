// What a race weekend brings to the land round the track: full car parks, campers and lorries (raceday.json), and people on the grass banks with their tents, and marshals at their posts.
// The parking areas are real ones; which cars stand there, and where people sit, is made up.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NOISE, flooded, geometry, rng, simplerFar } from './util.js';
import { makeCrowd } from './crowd.js';

const paint = (g, color, body = 0) => { const n = g.attributes.position.count, c = new THREE.Color(color); g.deleteAttribute('uv'); g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => c.toArray()).flat(), 3)); g.setAttribute('aBody', new THREE.Float32BufferAttribute(new Float32Array(n).fill(body), 1)); return g.index ? g.toNonIndexed() : g; };
const box = (w, h, d, x, y, z, color, body = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return paint(g, color, body); };
// a shape seen from the side, [forward, up] corners, `w` wide at the bottom and `top` at the top
function side(pts, w, top, color, body) {
  const hi = Math.max(...pts.map((p) => p[1])), lo = Math.min(...pts.map((p) => p[1])), half = (y) => (w + (top - w) * ((y - lo) / (hi - lo))) / 2, pos = [], tri = (a, b, c) => pos.push(...a, ...b, ...c), P = (q, s) => [s * half(q[1]), q[1], q[0]];
  const shape = THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(...p)), []); for (const [a, b, c] of shape) { tri(P(pts[a], 1), P(pts[c], 1), P(pts[b], 1)); tri(P(pts[a], -1), P(pts[b], -1), P(pts[c], -1)); }
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; tri(P(p, 1), P(p, -1), P(q, 1)); tri(P(q, 1), P(p, -1), P(q, -1)); });
  const g = geometry(pos, null, { uv: [new Array((pos.length / 3) * 2).fill(0), 2] }); return paint(g, color, body);
}
const wheels = (r, w, zs) => zs.flatMap((z) => [1, -1].map((s) => { const g = new THREE.CylinderGeometry(r, r, 0.22, 9); g.rotateZ(Math.PI / 2); g.translate(s * (w / 2 - 0.1), r, z); return paint(g, '#17181a'); }));
const GLASS = '#10161c';
export function vehicles() { // forward is +z; body 1 takes the paint of each car
  const lamps = (w, y, f, b) => [box(w * 0.92, 0.12, 0.05, 0, y, f, '#c9d0d4'), box(w * 0.92, 0.12, 0.05, 0, y + 0.05, b, '#6a0f12')];
  const saloon = [side([[-2.25, 0.3], [2.25, 0.3], [2.3, 0.62], [1.1, 0.95], [-1.7, 1.0], [-2.3, 0.92]], 1.82, 1.66, '#ffffff', 1), side([[1.05, 0.94], [0.25, 1.4], [-1.05, 1.42], [-1.85, 0.99]], 1.62, 1.22, GLASS), box(1.2, 0.03, 1.2, 0, 1.425, -0.4, '#ffffff', 1), ...lamps(1.7, 0.66, 2.24, -2.27), ...wheels(0.33, 1.84, [1.38, -1.35])];
  const suv = [side([[-2.3, 0.38], [2.25, 0.38], [2.35, 0.85], [1.15, 1.12], [-2.3, 1.15], [-2.38, 0.7]], 1.95, 1.84, '#ffffff', 1), side([[1.1, 1.1], [0.45, 1.68], [-2.0, 1.7], [-2.26, 1.13]], 1.78, 1.42, GLASS), box(1.42, 0.05, 2.35, 0, 1.71, -0.8, '#ffffff', 1), ...lamps(1.8, 0.85, 2.28, -2.34), ...wheels(0.39, 1.98, [1.45, -1.45])];
  const pickup = [side([[-2.85, 0.45], [2.75, 0.45], [2.85, 0.95], [1.55, 1.18], [-2.85, 1.18]], 2.02, 1.92, '#ffffff', 1), side([[1.5, 1.16], [0.8, 1.78], [-0.75, 1.8], [-0.95, 1.17]], 1.82, 1.5, GLASS), box(1.5, 0.05, 1.45, 0, 1.81, 0.02, '#ffffff', 1), box(1.6, 0.04, 1.7, 0, 1.185, -1.95, '#15171a'), ...lamps(1.9, 0.95, 2.78, -2.87), ...wheels(0.42, 2.05, [1.85, -1.75])];
  const caravan = [side([[-3.1, 0.6], [2.7, 0.6], [3.3, 1.3], [3.0, 2.5], [2.2, 2.85], [-2.6, 2.85], [-3.2, 2.3]], 2.3, 2.2, '#ffffff', 1), box(2.32, 0.5, 1.1, 0, 2.0, 1.2, GLASS), box(2.32, 0.5, 0.8, 0, 2.0, -1.6, GLASS), box(0.03, 1.8, 0.7, 1.15, 1.6, -0.2, '#d2cec2'), box(2.0, 0.05, 3.2, 2.1, 2.6, -0.2, '#8a3a34'), box(0.05, 2.5, 0.05, 3.05, 1.3, 1.3, '#a4a6a8'), box(0.05, 2.5, 0.05, 3.05, 1.3, -1.7, '#a4a6a8'), box(0.12, 0.12, 1.6, 0, 0.62, 3.9, '#3a3c40'), ...wheels(0.36, 2.35, [-0.5, -1.3])];
  const coach = [box(2.5, 2.7, 10.6, 0, 2.05, 0, '#ffffff', 1), box(2.52, 0.8, 9.4, 0, 2.45, -0.3, GLASS), box(2.3, 1.3, 0.08, 0, 2.4, 5.3, GLASS), box(2.53, 0.3, 10.62, 0, 1.0, 0, '#3b3f45'), box(1.6, 0.25, 2, 0, 3.5, -2, '#cfccc4'), ...wheels(0.48, 2.5, [3.6, -3.2])];
  const camper = [box(2.45, 2.55, 7.6, 0, 1.95, -0.7, '#f4f1ea', 1), side([[3.1, 0.7], [4.6, 0.7], [4.55, 1.3], [3.9, 2.3], [3.1, 2.5]], 2.3, 2.1, '#dedbd2'), box(2.0, 0.75, 0.1, 0, 1.75, 4.28, GLASS), box(2.48, 0.42, 7.3, 0, 1.25, -0.7, '#ffffff', 1), ...[-3, -1, 1.2].map((z) => box(2.49, 0.55, 0.9, 0, 2.25, z, GLASS)), box(0.9, 0.3, 0.9, 0, 3.35, -1, '#d8d6cf'), ...wheels(0.42, 2.4, [3.3, -2.6])];
  const truck = [box(2.55, 2.75, 12.6, 0, 2.45, -2.4, '#ffffff', 1), box(2.57, 0.16, 12.62, 0, 1.2, -2.4, '#c9ccce'), box(2.57, 0.12, 12.62, 0, 3.72, -2.4, '#c9ccce'), ...[-7, -4, -1, 2].map((z) => box(2.58, 2.4, 0.05, 0, 2.45, z, '#2a2c30')), box(2.1, 2.3, 0.06, 0, 2.4, -8.72, '#9ba0a4'), box(2.3, 0.6, 5.2, 0, 0.75, -1.2, '#3a3d42'), box(2.4, 0.35, 12.2, 0, 0.95, -2.4, '#1a1b1d'), side([[4.4, 0.55], [6.7, 0.55], [6.7, 2.0], [6.35, 3.3], [4.4, 3.5]], 2.45, 2.35, '#ffffff', 1), box(2.2, 0.95, 0.1, 0, 2.45, 6.58, GLASS), ...wheels(0.5, 2.5, [5.7, 3.4, -5.6, -6.8, -8])];
  const join = (l) => mergeGeometries(l.map((g) => { const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); return q; }));
  const plain = (l, w, h) => join([box(l[0], h[0], l[1], 0, h[0] / 2 + 0.3, 0, '#ffffff', 1), box(w[0], h[1], w[1], 0, h[0] + 0.3 + h[1] / 2, w[2], GLASS)]); // far away: a body and its windows
  return { car: [[join(saloon), plain([1.8, 4.5], [1.4, 2.2, -0.4], [0.65, 0.42])], [join(suv), plain([1.92, 4.6], [1.6, 2.9, -0.7], [0.8, 0.52])], [join(pickup), plain([2, 5.6], [1.65, 2.1, 0.2], [0.8, 0.55])]], camper: [[join(camper), join([box(2.45, 2.8, 8.6, 0, 1.9, 0, '#ffffff', 1)])], [join(caravan), join([box(2.3, 2.2, 6, 0, 1.7, 0, '#ffffff', 1)])], [join(coach), join([box(2.5, 3, 10.6, 0, 1.9, 0, '#ffffff', 1), box(2.52, 0.8, 9.4, 0, 2.45, 0, GLASS)])]], truck: [[join(truck), join([box(2.55, 3.3, 14.6, 0, 2.2, -1, '#ffffff', 1)])]] };
}
const COLORS = { car: ['#d9dadb', '#e8e8e6', '#e8e8e6', '#1b1c1f', '#1b1c1f', '#4b4f55', '#6f747a', '#8f9499', '#7a1519', '#1c2f55', '#27415f', '#5c5446', '#31403a', '#b9b2a2'], camper: ['#e6e3da', '#d6cfbd', '#c3c8ca', '#b5a688', '#8796a2', '#e6e3da', '#5b4d44', '#9fb0a4', '#dfd9c8', '#6d7f90'], truck: ['#101b3f', '#b80d18', '#e8e8e6', '#e06a00', '#15181c', '#0a2a7a', '#d9dadb', '#0c4d3e'] };
const ROOM = { car: { w: 2.75, l: 5.6, aisle: 6.4, full: 0.86 }, camper: { w: 6.2, l: 10, aisle: 7, full: 0.8 }, truck: { w: 4.4, l: 17, aisle: 9, full: 0.72 } };

// What already stands somewhere: buildings, stands and water, drawn once on a small map.
function taken(C) {
  const g = C.json.ground, w = Math.ceil((g.w * g.g) / 1.5), h = Math.ceil((g.h * g.g) / 1.5), c = document.createElement('canvas'); c.width = w; c.height = h; const k = c.getContext('2d', { willReadFrequently: true }), X = (x) => (x - g.x0) / 1.5, Y = (y) => (y - g.y0) / 1.5; k.fillStyle = k.strokeStyle = '#fff'; k.lineWidth = 4;
  for (const b of C.scenery.buildings) if (b.p) { k.beginPath(); for (let i = 0; i < b.p.length; i += 2) k.lineTo(X(b.p[i]), Y(b.p[i + 1])); k.closePath(); k.fill(); k.stroke(); }
  for (const s of C.scenery.stands) { k.lineWidth = (2 * (s.depth || 15) + 8) / 1.5; k.beginPath(); for (let i = 0; i < s.front.length; i += 2) k.lineTo(X(s.front[i]), Y(s.front[i + 1])); k.stroke(); }
  const px = k.getImageData(0, 0, w, h).data; return (x, y) => { const a = Math.floor(X(x)), b = Math.floor(Y(y)); return a < 0 || b < 0 || a >= w || b >= h || px[(b * w + a) * 4 + 3] > 40; };
}
const inside = (p, x, y) => { let q = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > y !== p[j + 1] > y && x < ((p[j] - p[i]) * (y - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) q = !q; return q; };

function parked(C, areas, busy, mat, out) {
  const r = rng(41), kinds = vehicles(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), tint = new THREE.Color(), S = new THREE.Vector3(1, 1, 1), wall = {}; let n = 0;
  for (const { k, a, p } of areas) {
    const R = ROOM[k], ca = Math.cos((a * Math.PI) / 180), sa = Math.sin((a * Math.PI) / 180), us = [], vs = []; for (let i = 0; i < p.length; i += 2) { us.push(p[i] * ca + p[i + 1] * sa); vs.push(-p[i] * sa + p[i + 1] * ca); }
    const cells = new Map(), pair = 2 * R.l + R.aisle, u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs);
    for (let row = 0; v0 + (row >> 1) * pair < v1; row++) for (let u = u0; u < u1; u += R.w) {
      const v = v0 + (row >> 1) * pair + (row & 1 ? R.l : 0) + R.l / 2, x = u * ca - v * sa, y = u * sa + v * ca; if (r() > R.full || !inside(p, x, y) || busy(x, y) || busy(x + 3, y + 3) || busy(x - 3, y - 3)) continue; C.track.wall(x, y, wall); if (wall.d > -5) continue;
      const kind = Math.floor(r() * kinds[k].length), key = `${Math.floor(x / 160)},${Math.floor(y / 160)},${kind}`; if (!cells.has(key)) cells.set(key, []); const yaw = (a * Math.PI) / 180 + ((row & 1) !== (r() < 0.25 ? 1 : 0) ? Math.PI : 0) + (r() - 0.5) * 0.05;
      const e = 1.5, z = (dx, dy) => C.groundZ(x + dx, y + dy), gx = (z(e, 0) - z(-e, 0)) / (2 * e), gy = (z(0, e) - z(0, -e)) / (2 * e); Q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-gx, 1, gy).normalize()).multiply(new THREE.Quaternion().setFromEuler(E.set(0, yaw, 0)));
      cells.get(key).push([new THREE.Matrix4().compose(new THREE.Vector3(x, z(0, 0), -y), Q, S), tint.set(COLORS[k][Math.floor(r() * COLORS[k].length)]).clone()]); n++;
    }
    for (const [key, list] of cells) { const [near, far] = kinds[k][+key.split(',')[2]], m = new THREE.InstancedMesh(near, mat, list.length); list.forEach(([q, c], i) => { m.setMatrixAt(i, q); m.setColorAt(i, c); }); m.computeBoundingSphere(); m.castShadow = true; m.receiveShadow = true; simplerFar(m, far, k === 'car' ? 60 : 160); out.add(m); }
  }
  return n;
}

// the pit lane and 4 m beside it: no place for spectators, parked cars or marshals' huts
export function pitGround(L, beside = 4) {
  const cells = new Set(), key = (x, y) => `${Math.round(x / 2)},${Math.round(y / 2)}`; for (let i = 0; i < L.n; i++) for (let d = -L.wr[i] - beside; d <= L.wl[i] + beside; d += 1) cells.add(key(L.x[i] - L.ty[i] * d, L.y[i] + L.tx[i] * d)); return (x, y) => cells.has(key(x, y));
}

function banks(C, busy, trees, time, mat, out) { // people sit where grass looks onto the track over the fence, thick in some places and thin in others
  const T = C.track, g = C.json.ground, r = rng(53), hash = (a, b) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return q - Math.floor(q); }, wave = (s) => { const a = s / 85, i = Math.floor(a), f = a - i, e = f * f * (3 - 2 * f); return hash(i, 1) * (1 - e) + hash(i + 1, 1) * e; };
  const groups = new Map(), tents = [], wall = {}, tall = new Set(); for (let i = 0; i < trees.length; i += 2) tall.add(`${Math.round(trees[i] / 3)},${Math.round(trees[i + 1] / 3)}`);
  const grass = (x, y) => { const a = Math.floor((x - g.x0) / g.g), b = Math.floor((y - g.y0) / g.g); return a >= 0 && b >= 0 && a < g.w && b < g.h && C.surf[b * g.w + a] === 2; };
  for (const sd of [1, -1]) for (let i = 0; i < T.n; i++) {
    const s = i * T.step, busyHere = wave(s + (sd > 0 ? 0 : 9000)); if (busyHere < 0.42) continue; let edge = 0; for (let d = (sd > 0 ? T.wl : T.wr)[i]; d < 70; d += 1) { T.wall(T.x[i] - T.ty[i] * sd * d, T.y[i] + T.tx[i] * sd * d, wall); if (wall.d < -0.3) { edge = d; break; } } if (!edge) continue;
    for (let row = 0; row < 15; row++) {
      if (r() > (busyHere - 0.3) * 1.5 * (1 - row / 22)) continue; const d = edge + 4.5 + row * 1.7 + r() * 0.9, j = r() * T.step, x = T.x[i] - T.ty[i] * sd * d + T.tx[i] * j, y = T.y[i] + T.tx[i] * sd * d + T.ty[i] * j;
      if (!grass(x, y) || busy(x, y) || tall.has(`${Math.round(x / 3)},${Math.round(y / 3)}`)) continue; T.wall(x, y, wall); if (wall.d > -3) continue;
      const l = T.locate(x, y, T.nearest(x, y)); if (Math.abs(l.d) < 0.8 * d) continue; // another part of the track is closer: not a bank
      if (row > 8 && r() < 0.05) { tents.push([x, y, r()]); continue; }
      const z = C.groundZ(x, y), key = `${Math.floor(x / 80)},${Math.floor(y / 80)}`, dx = T.x[i] - x, dy = T.y[i] - y; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(new THREE.Matrix4().makeRotationY(Math.atan2(dx, -dy) + (r() - 0.5) * 0.7).setPosition(x, z + 0.42, -y));
    }
  }
  const chair = mergeGeometries([box(0.5, 0.03, 0.42, 0, 0, 0.02, '#ffffff', 1), (() => { const g = new THREE.BoxGeometry(0.5, 0.46, 0.03); g.rotateX(-0.22); g.translate(0, 0.25, -0.24); return paint(g, '#ffffff', 1); })(), ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => box(0.025, 0.44, 0.025, a * 0.24, -0.21, b * 0.2, '#2a2c2f')), box(0.04, 0.03, 0.4, 0.27, 0.2, 0, '#2a2c2f'), box(0.04, 0.03, 0.4, -0.27, 0.2, 0, '#2a2c2f')]); // folding chairs: nobody sits on air
  const chunks = []; let n = 0; for (const list of groups.values()) { const up = list.map(() => r() < 0.45), c = makeCrowd(list, time, { stand: (i) => up[i] }), sat = list.filter((_, i) => !up[i]); out.add(c.group); chunks.push(c); n += list.length;
    if (sat.length) { const m = new THREE.InstancedMesh(chair, mat, sat.length), k = new THREE.Color(); sat.forEach((q, i) => { m.setMatrixAt(i, q); m.setColorAt(i, k.set(['#1f3f77', '#20242a', '#8a1a20', '#2f5a3a', '#5a5e62', '#c06a1c'][Math.floor(r() * 6)]).multiplyScalar(0.7 + 0.5 * r())); }); m.computeBoundingSphere(); m.castShadow = true; m.receiveShadow = true; c.chairs = m; out.add(m); } }
  const roof = new THREE.ConeGeometry(2.35, 0.85, 4, 1, true); roof.rotateY(Math.PI / 4); roof.translate(0, 2.75, 0); const flap = new THREE.CylinderGeometry(2.35, 2.35, 0.25, 4, 1, true); flap.rotateY(Math.PI / 4); flap.translate(0, 2.22, 0);
  const tent = mergeGeometries([paint(roof, '#ffffff', 1), paint(flap, '#ffffff', 1), ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => box(0.05, 2.2, 0.05, a * 1.6, 1.1, b * 1.6, '#9a9da0'))]);
  if (tents.length) { const m = new THREE.InstancedMesh(tent, mat, tents.length), c = new THREE.Color(), M = new THREE.Matrix4(); tents.forEach(([x, y, q], i) => { m.setMatrixAt(i, M.makeRotationFromEuler(new THREE.Euler((r() - 0.5) * 0.06, q * 6, (r() - 0.5) * 0.06)).scale(new THREE.Vector3(0.75 + 0.7 * r(), 0.88 + 0.25 * r(), 0.75 + 0.5 * r())).setPosition(x, C.groundZ(x, y), -y)); m.setColorAt(i, c.set(['#eceae4', '#d9d5c8', '#24407a', '#a8201f', '#e07818', '#2b2d30', '#3d6b4a', '#c9b23a', '#7f8a94'][Math.floor(q * 9)]).multiplyScalar(0.75 + 0.3 * r())); }); m.computeBoundingSphere(); m.castShadow = true; out.add(m); }
  return { chunks, n };
}

function marshals(C, busy, mat, out, time) { // a post every 190 m or so just behind the barrier: a hut on legs and two or three people in orange
  const T = C.track, r = rng(67), wall = {}, posts = [], people = [], M = new THREE.Matrix4(), step = Math.round(190 / T.step);
  const hut = mergeGeometries([box(2.4, 0.12, 2, 0, 1.3, 0, '#8b8d8f'), ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => box(0.09, 3.6, 0.09, a * 1.12, 1.8, b * 0.92, '#8b8d8f')), box(2.7, 0.1, 2.3, 0, 3.6, 0, '#e4e3df'), box(2.4, 0.7, 0.05, 0, 1.7, -0.98, '#e06a12'), box(0.05, 0.7, 2, 1.18, 1.7, 0, '#e4e3df'), box(0.05, 0.7, 2, -1.18, 1.7, 0, '#e4e3df')]); hut.scale(0.85, 0.8, 0.85);
  for (let i = Math.round(step / 2), sd = 1; i < T.n; i += step, sd = -sd) for (const s of [sd, -sd]) {
    let at = 0; for (let d = (s > 0 ? T.wl : T.wr)[i]; d < 60; d += 0.5) { T.wall(T.x[i] - T.ty[i] * s * d, T.y[i] + T.tx[i] * s * d, wall); if (wall.d < -2.2) { at = d; break; } } if (!at) continue;
    const x = T.x[i] - T.ty[i] * s * at, y = T.y[i] + T.tx[i] * s * at; if (busy(x, y)) continue; const z = C.groundZ(x, y), yaw = Math.atan2(T.x[i] - x, -(T.y[i] - y)); posts.push(M.makeRotationY(yaw + Math.PI).setPosition(x, z, -y).clone());
    people.push(M.makeRotationY(yaw + (r() - 0.5)).setPosition(x, z + 1.09, -y).clone()); for (let q = 0; q < 2; q++) { const o = 2.2 + 1.4 * r(), e = q ? 1 : -1; people.push(M.makeRotationY(yaw + (r() - 0.5) * 1.6).setPosition(x + T.tx[i] * o * e, C.groundZ(x + T.tx[i] * o * e, y + T.ty[i] * o * e), -(y + T.ty[i] * o * e)).clone()); } break;
  }
  for (const [geo, list] of [[hut, posts]]) { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((q, i) => m.setMatrixAt(i, q)); m.computeBoundingSphere(); m.castShadow = m.receiveShadow = true; out.add(m); }
  for (const q of people) q.elements[13] += 0.47; const crew = makeCrowd(people, time, { stand: 1, suit: '#d4500c' }); out.add(crew.group);
  return posts.length;
}

export function raceday(C, areas, trees, flood) {
  const out = new THREE.Group(), built = taken(C), pit = pitGround(C.lane), busy = (x, y) => built(x, y) || pit(x, y), time = { value: 0 };
  const mat = flooded(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.1, side: THREE.DoubleSide }), flood, 0.15), was = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.onBeforeCompile = (sh, r) => { was(sh, r); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aBody;').replace('#include <color_vertex>', 'vColor = vec4(mix(color.rgb, color.rgb * instanceColor.rgb, aBody), 1.0); vDirt = vec3(position.y, position.z + float(gl_InstanceID) * 3.7, aBody * (0.5 + 0.5 * fract(float(gl_InstanceID) * 0.618)));').replace('attribute float aBody;', 'attribute float aBody; varying vec3 vDirt;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vDirt; ${NOISE}`).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.17, 0.13), vDirt.z * (0.5 * smoothstep(1.3, 0.3, vDirt.x) + 0.16) * nNoise(vDirt.yx * vec2(1.6, 5.0)));'); }; mat.customProgramCacheKey = () => key + 'raceday'; // only the painted parts take the colour of each one
  const plain = flooded(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), flood, 0.25);
  const count = { parked: parked(C, areas, busy, mat, out), posts: marshals(C, busy, plain, out, time) }, { chunks, n } = banks(C, busy, trees, time, mat, out); count.fans = n; out.userData.count = count;
  return { group: out, update(t, cam, car, zoom) { time.value = t; if (chunks[0]) chunks[0].material.userData.uniforms.uFocus.value.copy(car); for (const c of chunks) { const d = c.center.distanceTo(cam) * zoom - c.radius; c.group.visible = d < 1100; if (c.chairs) c.chairs.visible = d < 260; } } };
}
