// What is built over the road itself: the bridge where a circuit crosses over itself (track.json `crossings`: [[lower road, upper road]]) and covered tunnels (`tunnels`: [[from, to, open side]]), all in metres from the finish.
import { lamp } from './lamps.js';
import * as THREE from 'three';
import { geometry, patch, flooded, toWall, NOISE } from './util.js';
import { DECK } from '../sim/track.js';
import { PLACE } from './places.js';
import { Parts, glowMat, BOX, O } from './parts.js';

const HIGH = 1.05, THICK = 0.35, ROOM = 4.6; // the bridge's walls: height and thickness, like the barriers; clear height kept over the lower road
const ROOF = 5.6, SLAB = 0.9, BAY = 8; // tunnel: clear height, thickness of the roof, metres between columns
const spot = (T, s, d, y) => { const p = T.posAt(s, d); return [p.x, y ?? p.z, -p.y]; };

// The crossings with everything that depends on the ground worked out once: from and to are how far the deck runs each way until the bank has come up to the road, at least as far as the physics has walls.
export function crossings(C) {
  if (C.crossings) return C.crossings; const T = C.track, st = (s) => Math.round(s / T.step) % T.n;
  return (C.crossings = (C.json.crossings || []).map(([under, over]) => {
    const low = (p) => { let i = st(under); for (let k = 0; k < 6; k++) i = T.nearest(p.x, p.y, i); return T.locate(p.x, p.y, i, {}); }, beside = (p) => { const L = low(p); return Math.abs(L.d) - (L.d > 0 ? L.wl : L.wr); }; // metres outside the edge of the lower road
    const half = (s, side) => side * ((side > 0 ? T.wl : T.wr)[st((s + T.length) % T.length)] + DECK.gap + THICK), sides = (s) => [half(s, 1), 0, half(s, -1)].map((d) => T.posAt(s, d));
    const end = (dir) => { let a = DECK.reach; while (a < 60 && sides(over + dir * a).some((p) => C.groundZ(p.x, p.y) < p.z - 0.4)) a += 2; return a; }, from = end(-1), to = end(1);
    let gap = 99; for (let a = -from; a <= to; a++) for (const p of sides(over + a)) if (beside(p) < DECK.gap) gap = Math.min(gap, p.z - low(p).z); const deep = Math.min(1.1, Math.max(0.3, gap - ROOM)); // a low bridge gets a thinner deck
    const front = (dir, side) => { let a = 0; while (a < 60 && beside(T.posAt(over + dir * a, half(over + dir * a, side))) < DECK.gap + THICK + 0.05) a += 0.25; return a; }; // where the deck's edge has cleared the lower road and its wall: the abutments start there
    return { under, over, from, to, deep, half, low, fronts: [-1, 1].map((dir) => [dir, front(dir, 1), front(dir, -1)]) };
  }));
}
const apart = (T, a, b) => { const x = a - b; return x - Math.round(x / T.length) * T.length; };
export const onBridge = (C, s) => crossings(C).some((q) => { const a = apart(C.track, s, q.over); return a >= -q.from && a <= q.to; });
export const underBridge = (C, s) => crossings(C).some((q) => Math.abs(apart(C.track, s, q.under)) <= DECK.reach);

// Concrete as one mesh. rows: cross-sections with the same number of points; every face between two neighbouring points is its own strip, so edges stay hard.
class Concrete {
  constructor() { Object.assign(this, { p: [], u: [], i: [] }); }
  sweep(rows) {
    for (let q = 0; q + 1 < rows[0].length; q++) { let s = 0; rows.forEach((r, k) => { const a = r[q], b = r[q + 1], o = this.p.length / 3; if (k) s += Math.hypot(a[0] - rows[k - 1][q][0], a[2] - rows[k - 1][q][2]); this.p.push(...a, ...b); this.u.push(s, 0, s, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])); if (k) this.i.push(o - 2, o, o - 1, o - 1, o, o + 1); }); }
  }
  closed(rows) { this.sweep(rows.map((r) => [...r, r[0]])); for (const r of [rows[0], rows.at(-1)]) this.sweep([[r[0], r[1]], [r[3], r[2]]]); } // four corners all the way round, and both ends
  mesh(flood) {
    const mat = patch(new THREE.MeshStandardMaterial({ roughness: 0.88, side: THREE.DoubleSide }), 'structure', { vertHead: 'varying vec2 vW;', vert: { begin_vertex: '@\nvW = uv;' }, fragHead: `varying vec2 vW; ${NOISE}`, // cast in 4 m lengths, stained from the foot up
      frag: { map_fragment: 'float j = smoothstep(0.025, 0.005, abs(fract(vW.x / 4.0) - 0.5) * 4.0 - 0.01) * (1.0 - smoothstep(0.02, 0.2, fwidth(vW.x))); diffuseColor.rgb = vec3(0.37, 0.365, 0.35) * (0.78 + 0.22 * nNoise(vW * vec2(0.7, 2.1)) + 0.12 * nNoise(vW * 9.0)) * (1.0 - 0.35 * j);' } });
    const m = new THREE.Mesh(geometry(this.p, this.i, { uv: [this.u, 2] }), flooded(mat, flood, 0.35)); m.castShadow = m.receiveShadow = true; return m;
  }
}

function bridge(C, q, K) {
  const T = C.track, edge = (s, side) => q.half(s, side) - side * THICK, along = (a, b, step = 2) => { const n = Math.max(1, Math.ceil((b - a) / step)); return Array.from({ length: n + 1 }, (_, k) => a + ((b - a) * k) / n); }, ground = (s, d) => { const p = T.posAt(s, d); return C.groundZ(p.x, p.y); };
  const wall = (ss, side, foot) => K.closed(ss.map((s) => { const z = T.posAt(s).z, a = edge(s, side), b = q.half(s, side); return [spot(T, s, a, z - foot), spot(T, s, a, z + HIGH), spot(T, s, b, z + HIGH), spot(T, s, b, z - foot)]; }));
  const deck = along(q.over - q.from, q.over + q.to), low = along(q.under - DECK.reach, q.under + DECK.reach);
  for (const side of [1, -1]) { wall(deck, side, q.deep); wall(low, side, 0.3); K.sweep(deck.map((s) => { const z = T.posAt(s).z; return [spot(T, s, edge(s, side), z - 0.04), spot(T, s, edge(s, side) - side * (DECK.gap + 0.2), z - 0.04)]; })); } // parapets that hide the edge of the deck, the walls of the road below, and the floor from the road's edge to the parapet
  K.sweep(deck.map((s) => { const z = T.posAt(s).z - q.deep; return [spot(T, s, q.half(s, 1), z), spot(T, s, q.half(s, -1), z)]; }));
  for (const [dir, l, r] of q.fronts) { // abutments: a face along the lower road and a side wall down each edge of the deck to the bank
    const top = (s) => T.posAt(s).z - q.deep + 0.02, foot = (s, d) => Math.min(top(s), ground(s, d)) - 0.5, far = dir > 0 ? q.to : q.from, a = q.over + dir * l, b = q.over + dir * r, da = q.half(a, 1), db = q.half(b, -1); K.sweep([[spot(T, a, da, foot(a, da)), spot(T, a, da, top(a))], [spot(T, b, db, foot(b, db)), spot(T, b, db, top(b))]]);
    for (const [side, start] of [[1, l], [-1, r]]) if (start < far) K.sweep(along(start, far).map((e) => { const s = q.over + dir * e, d = q.half(s, side); return [spot(T, s, d, foot(s, d)), spot(T, s, d, top(s))]; }));
  }
  for (const [s, dir] of [[q.over - q.from, -1], [q.over + q.to, 1], [q.under - DECK.reach, -1], [q.under + DECK.reach, 1]]) for (const side of [1, -1]) { // where these walls end the circuit's own barrier may stand further out: a wall across closes the gap
    const i = Math.round((s + T.length) / T.step) % T.n, d0 = Math.abs(q.half(s, side)), d1 = toWall(T, i, side) + 0.4; if (d1 > d0 + 0.4) K.closed(along(d0, d1).map((d) => { const z = ground(s, side * d), e = s - dir * THICK; return [spot(T, s, side * d, z - 0.3), spot(T, s, side * d, z + HIGH), spot(T, e, side * d, z + HIGH), spot(T, e, side * d, z - 0.3)]; }));
  }
}

function tunnel(C, [from, to, open], K, lights) {
  const T = C.track, len = (((to - from) % T.length) + T.length) % T.length, n = Math.max(1, Math.round(len / 2)), S = Array.from({ length: n + 1 }, (_, k) => from + (len * k) / n), st = (s) => Math.round(s / T.step) % T.n;
  const [L, R] = [1, -1].map((side) => { const w = S.map((s) => toWall(T, st(s), side) + 0.5), wide = w.map((_, k) => Math.max(...w.slice(Math.max(0, k - 4), k + 5))); return wide.map((_, k) => { const a = wide.slice(Math.max(0, k - 2), k + 3); return side * Math.max(w[k], a.reduce((p, v) => p + v, 0) / a.length); }); }); // just behind the barriers, without their small steps
  const z = S.map((s) => T.posAt(s).z), block = (k0, k1, a, b, y0, y1) => K.closed(S.slice(k0, k1 + 1).map((s, q) => { const k = k0 + q; return [spot(T, s, a(k), z[k] + y0), spot(T, s, a(k), z[k] + y1), spot(T, s, b(k), z[k] + y1), spot(T, s, b(k), z[k] + y0)]; }));
  block(0, n, (k) => L[k] + 0.7, (k) => R[k] - 0.7, ROOF, ROOF + SLAB);
  for (const [side, D] of [[1, L], [-1, R]]) if (side !== open) block(0, n, (k) => D[k], (k) => D[k] + side * 0.6, -0.5, ROOF + 0.02);
    else for (let s = 1; s < len; s += BAY) { const at = from + s, k = Math.min(n, Math.round((s / len) * n)), y = T.posAt(at).z, d = D[k]; K.closed([0, 0.8].map((e) => [[d, -1], [d, ROOF + 0.02], [d + side * 0.6, ROOF + 0.02], [d + side * 0.6, -1]].map(([a, h]) => spot(T, at + e, a, y + h)))); }
  // a dense row of small lamps down each side, where the wall meets the ceiling, burning day and night: mostly amber, some white. Light is reckoned from one in every four.
  let k = 0; for (let s = 1; s < len - 0.5; s += 1.6, k++) { const at = from + s, p = T.posAt(at), q = Math.min(n, Math.round((s / len) * n)); for (const [side, D] of [[1, L], [-1, R]]) { const d = D[q] - side * 0.45, white = (k * 5 + (side > 0 ? 2 : 0)) % 7 === 0; O.position.set(...spot(T, at, d, p.z + ROOF - 0.22)); O.rotation.set(side * 0.6, p.hd, 0); O.scale.set(1.15, 0.12, 0.26); O.updateMatrix(); lights.add(BOX, O.matrix, white ? '#fff3df' : PLACE.tunnel?.tube ?? '#ffcf8c', 1.9);
    if (k % 4 === 1) { const e = spot(T, at, D[q] - side * 1.1, p.z + ROOF - 0.5); (C.lamps ??= []).push(lamp({ x: e[0], y: -e[2], z: e[1], reach: 17, wide: -0.35, color: PLACE.tunnel?.color ?? [1, 0.80, 0.52], power: 0.055 * (PLACE.tunnel?.power ?? 1), under: true, always: true })); } } }
}

export function structures(C, flood) {
  const g = new THREE.Group(), K = new Concrete(), lights = new Parts(); for (const q of crossings(C)) bridge(C, q, K); for (const t of C.track.tunnels) tunnel(C, t, K, lights);
  if (K.i.length) g.add(K.mesh(flood)); if (lights.i.length) g.add(lights.mesh(glowMat(), false)); return g;
}
