// The M-11 motorway between the fairground and Valdebebas, which the circuit passes under twice, with its traffic.
// Real: the two carriageways (OpenStreetMap, December 2026) and what the road looks like (satellite picture). The race track crosses below it in both tunnels.
// Guessed: the height data has the motorway level with the race track, so its rise over the two tunnels, its walls and their length are made up; so are the vehicles, their number and their speed. On a race weekend it may be busier or closed.
import * as THREE from 'three';
import { GRAIN, flooded, geometry, loadTexture, noiseMap, patch, rng } from './util.js';
import { vehicles } from './raceday.js';

/** The middle of each carriageway, in the direction of travel. */
export const WAYS = {
  east: [[-982, 280], [-895, 200], [-831, 152], [-762, 108], [-721, 86], [-686, 69], [-638, 50], [-583, 29], [-528, 11], [-480, -1], [-434, -10], [-379, -19], [-330, -23], [-258, -27], [-128, -35], [3, -42], [83, -45], [418, -60], [671, -71], [751, -76], [833, -82], [898, -89], [990, -109]],
  west: [[1050, -107], [1014, -95], [978, -84], [893, -67], [825, -62], [788, -60], [615, -56], [194, -35], [98, -31], [-185, -18], [-324, -9], [-371, -5], [-422, 7], [-499, 23], [-573, 43], [-626, 61], [-677, 84], [-730, 110], [-775, 134], [-823, 166], [-863, 196], [-901, 227], [-941, 263], [-994, 317], [-1058, 397], [-1128, 490]] };
/** Lanes used by traffic: metres to the right of the middle, metres a second. One speed for a whole lane, so nobody drives into the car in front. */
export const LANES = [[3.6, 23], [0, 27], [-3.6, 31]];
/** Metres from the middle of a carriageway to the wall beside it. */
export const EDGE = 8.5;
const STEP = 4, FLAT = 18, SLOPE = 0.055, BEND = 40, REACH = 330, OVER = 6.75; // metres: between two points of a road; half the level stretch over a tunnel; how steeply it comes down again, and how gently that begins; how far from the tunnel a ramp may still run; deck above the race track (the tunnel's roof ends at 6.5)
const smooth = (a, b, v) => { const q = Math.min(1, Math.max(0, (v - a) / (b - a))); return q * q * (3 - 2 * q); };
/** The higher of the two, with a rounded foot where one runs into the other. */
const higher = (a, b, round = 1.6) => { const q = Math.max(0, round - Math.abs(a - b)) / round; return Math.max(a, b) + (q * q * round) / 4; };

/** A road as points every STEP metres, its corners rounded off: x, y and the way it runs. */
function line(P) {
  const raw = []; let left = 0; for (let k = 0; k + 1 < P.length; k++) { const [a, b] = P[k], [c, d] = P[k + 1], l = Math.hypot(c - a, d - b); let s = left; for (; s < l; s += STEP) raw.push([a + ((c - a) * s) / l, b + ((d - b) * s) / l]); left = s - l; }
  const mean = raw.map((_, i) => { const w = Math.min(7, i, raw.length - 1 - i), q = raw.slice(i - w, i + w + 1); return [0, 1].map((k) => q.reduce((t, p) => t + p[k], 0) / q.length); });
  return mean.map(([x, y], i) => { const a = mean[Math.max(0, i - 1)], b = mean[Math.min(mean.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { x, y, ux: (b[0] - a[0]) / l, uy: (b[1] - a[1]) / l }; });
}
const beside = (p, right) => [p.x + p.uy * right, p.y - p.ux * right];
const nearest = (L, x, y) => { let best = 0, d = 1e9; L.forEach((p, i) => { const q = (p.x - x) ** 2 + (p.y - y) ** 2; if (q < d) { d = q; best = i; } }); return best; };

/** Where the motorway runs and how high: deck(i, left, z), the road's height at point i of the eastbound carriageway and so many metres to its left, over ground at z; height(x, y) for anywhere on it; width(i), how far left the lifted road reaches; first and last, the points between which it is lifted at all. */
export function survey(T, groundZ) {
  const east = line(WAYS.east), west = line(WAYS.west), across = (i) => { const p = east[i], w = west[nearest(west, p.x, p.y)]; return (w.x - p.x) * -p.uy + (w.y - p.y) * p.ux; }, width = (i) => across(i) + EDGE + 4 * smooth(-330, -440, east[i].x); // five lanes instead of three west of there
  const rises = T.tunnels.map(([from, to]) => {
    const axis = []; for (let s = from; s <= to; s += 1) axis.push(T.posAt(s)); const cross = (right) => { let best = 0, near = 1e9; east.forEach((p, i) => { const [x, y] = beside(p, right); for (const q of axis) { const d = Math.hypot(q.x - x, q.y - y); if (d < near) { near = d; best = i; } } }); return best; };
    const mid = cross(0), lean = (cross(-across(mid)) - mid) / across(mid), under = axis.filter((q) => { const e = east[nearest(east, q.x, q.y)], left = (q.x - e.x) * -e.uy + (q.y - e.y) * e.ux; return left > -EDGE - 2 && left < width(mid) + 2; }); // the tunnel runs askew under the road: the crown moves along with it
    return { mid, crown: (left) => mid + lean * left, top: Math.max(...under.map((q) => q.z)) + OVER };
  });
  const deck = (i, left, z) => rises.reduce((h, R) => higher(h, R.top - SLOPE * (Math.hypot(Math.max(0, Math.abs(i - R.crown(left)) * STEP - FLAT), BEND) - BEND)), z), n = REACH / STEP;
  const height = (x, y) => { const i = nearest(east, x, y), p = east[i]; return deck(i + ((x - p.x) * p.ux + (y - p.y) * p.uy) / STEP, (x - p.x) * -p.uy + (y - p.y) * p.ux, groundZ(x, y)); };
  return { east, west, rises, width, deck, height, first: Math.max(0, Math.round(Math.min(...rises.map((R) => R.mid)) - n)), last: Math.min(east.length - 1, Math.round(Math.max(...rises.map((R) => R.mid)) + n)) };
}
/** The lifted road as rows of points from its right wall to its left: x, y, height of the road, height of the ground. */
export function surface(S, groundZ, columns = 10) {
  const rows = []; for (let i = S.first; i <= S.last; i++) { const p = S.east[i], w = S.width(i), row = []; for (let k = 0; k <= columns; k++) { const left = -EDGE + ((w + EDGE) * k) / columns, [x, y] = beside(p, -left), z = groundZ(x, y); row.push([x, y, S.deck(i, left, z), z]); } rows.push(row); } return rows;
}
/** Every lane as a table of points along it. */
export const lanes = (S) => ['east', 'west'].flatMap((way) => LANES.map(([right, speed]) => ({ way, speed, slow: right > 1, P: S[way].map((p) => { const [x, y] = beside(p, right); return [x, y, S.height(x, y)]; }) })));

/** The lifted road: a skin with the satellite picture on it, between two concrete walls. */
function deck(C, site, S) {
  const pos = [], idx = [], fade = [], o = {}, box = C.json.ground, rows = surface(S, C.groundZ), N = rows[0].length - 1;
  rows.forEach((row, q) => row.forEach(([x, y, z, g], k) => { pos.push(x, z + 0.04, -y); fade.push(Math.min(1, (z - g) / 0.35)); const b = pos.length / 3 - 1; if (q && k && Math.max(fade[b], fade[b - 1], fade[b - N - 1], fade[b - N - 2]) > 0) idx.push(b - N - 2, b - 1, b - N - 1, b - N - 1, b - 1, b); }));
  for (const [k, out] of [[0, 1], [N, -1]]) for (let q = 1; q < rows.length; q++) { // walls: down to the ground, but only to the roof where they pass over a tunnel
    const a = rows[q - 1][k], b = rows[q][k]; if (Math.max(a[2] - a[3], b[2] - b[3]) < 0.4) continue; const K = site.kitAt(a[0], a[1]), p = S.east[S.first + q], at = ([x, y], inward, h) => new THREE.Vector3(x - p.uy * out * inward, h, -(y + p.ux * out * inward)), [c, d] = out > 0 ? [a, b] : [b, a];
    K.face('concrete', [at(c, 0, c[2] + 0.95), at(d, 0, d[2] + 0.95), at(d, 0.35, d[2] + 0.95), at(c, 0.35, c[2] + 0.95)], '#8f979d'); K.face('concrete', [at(d, 0.35, d[2]), at(c, 0.35, c[2]), at(c, 0.35, c[2] + 0.95), at(d, 0.35, d[2] + 0.95)], '#7f8890');
    for (let e = 0; e < STEP; e++) { const [u, v] = [e, e + 1].map((f) => c.map((w, j) => w + ((d[j] - w) * f) / STEP)), over = [u, v].some(([x, y]) => { C.track.wall(x, y, o); return o.d > -0.6; }), foot = (w) => (over ? w[2] - 0.35 : w[3] - 0.6); K.face('concrete', [at(u, 0, foot(u)), at(v, 0, foot(v)), at(v, 0, v[2] + 0.95), at(u, 0, u[2] + 0.95)], '#7f8890'); }
  }
  const mat = patch(new THREE.MeshStandardMaterial({ roughness: 0.95, transparent: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }), 'motorway', { uniforms: { uGrain: { value: noiseMap() }, uSat: { value: loadTexture(`${C.dir}sat.jpg`, { srgb: true, wrap: false, preview: `${C.dir}sat_s.jpg` }) }, uBox: { value: new THREE.Vector4(box.x0, box.y0, box.w * box.g, box.h * box.g) } }, vertHead: 'attribute float aFade; varying float vFade; varying vec2 vG;', vert: { begin_vertex: '@\nvFade = aFade; vG = vec2(position.x, -position.z);' }, fragHead: `varying float vFade; varying vec2 vG; uniform sampler2D uSat; uniform vec4 uBox; ${GRAIN}`,
    // the same tones as the ground around it (circuit.js), or the join would show
    frag: { color_fragment: `@
      { vec2 u = (vG - uBox.xy) / uBox.zw; float near_ = 1.0 - smoothstep(12.0, 75.0, length(vViewPosition)); vec3 photo = mix(texture2D(uSat, u).rgb, texture2D(uSat, u, 3.0).rgb, 0.6 * near_); photo = mix(photo, vec3(dot(photo, vec3(0.333))), 0.45) * 0.72 + 0.006;
        float l = dot(photo, vec3(0.333)), over = max(0.0, l - 0.14); photo *= (min(l, 0.14) + over / (1.0 + 3.5 * over)) / max(l, 0.003) * sqrt(l * l + 0.0036) / max(l, 0.003); vec4 a = tNoise(vG * 0.06), b = tNoise(vG * 1.9), c = tNoise(vG * 9.0);
        diffuseColor.rgb = photo * (0.66 + 0.24 * a.r + 0.14 * b.g + near_ * 0.3 * (c.b - 0.5)); diffuseColor.a = smoothstep(0.0, 1.0, vFade); }` } });
  const m = new THREE.Mesh(geometry(pos, idx, { aFade: [fade, 1] }), flooded(mat, site.flood, 0.05)); m.castShadow = m.receiveShadow = true; m.renderOrder = 3; m.name = 'motorway'; site.group.add(m);
}

const PAINT = ['#d9dadb', '#e8e8e6', '#e8e8e6', '#1b1c1f', '#2a2c30', '#4b4f55', '#6f747a', '#8f9499', '#7a1519', '#1c2f55', '#27415f', '#5c5446'], TRAILER = ['#e8e8e6', '#d9dadb', '#c9ccce', '#27415f', '#8d2f26', '#3f5d49', '#b7a56a'];
/** Who drives in a lane: kind of vehicle, where along it, its paint. Lorries and coaches keep to the right. */
export function traffic(lane, seed) { const r = rng(seed), out = [], end = (lane.P.length - 1) * STEP; for (let s = 20 * r(); s < end - 50;) { const heavy = lane.slow && r() < 0.34, kind = heavy ? (r() < 0.78 ? 3 : 4) : Math.floor(r() * 2.4), list = heavy ? TRAILER : PAINT; out.push({ s, kind, tint: list[Math.floor(r() * list.length)] }); s += (heavy ? 45 : 26) + 95 * r() ** 1.6; } return out; }

/** Lamps after dark: two white in front with their light on the road, two red behind. aEnd says at which end of the vehicle a corner belongs, so that one shape serves a small car and a lorry. */
function lampGeometry() {
  const p = [], c = [], end = [], quad = (e, ...V) => [0, 1, 2, 0, 2, 3].forEach((k) => { const [x, y, z, q] = V[k]; p.push(x, y, z); c.push(...q); end.push(e); }), W = [1.5, 1.38, 1.15], R = [1.1, 0.05, 0.03];
  for (const x of [-0.72, 0.72]) for (const [e, y, k, w] of [[1, 0.68, W, 0.16], [-1, 0.8, R, 0.2]]) quad(e, [x - w, y - 0.09, e * 0.04, k], [x + w, y - 0.09, e * 0.04, k], [x + w, y + 0.09, e * 0.04, k], [x - w, y + 0.09, e * 0.04, k]);
  const glow = (x, z) => [x, 0.09, z, W.map((v) => v * 0.075 * Math.max(0, 1 - Math.abs(x) / 2.6) * (z < 4 ? 0.2 + 0.2 * z : Math.max(0, 1 - (z - 4) / 14) ** 1.5))]; for (const [a, b] of [[0.3, 2], [2, 4], [4, 7], [7, 11], [11, 18]]) for (const [u, v] of [[-2.6, -1.2], [-1.2, 0], [0, 1.2], [1.2, 2.6]]) quad(1, glow(u, a), glow(u, b), glow(v, b), glow(v, a));
  return geometry(p, null, { color: [c, 3], aEnd: [end, 1] });
}

/** Builds the motorway and returns what keeps it moving. */
export function motorway(C, site, time) {
  const S = survey(C.track, C.groundZ), all = lanes(S), V = vehicles(), shapes = [...V.car, ...V.truck, V.camper[2]].map(([near]) => near), half = shapes.map((g) => { g.computeBoundingBox(); return g.boundingBox.max.z; }); deck(C, site, S);
  const mat = flooded(patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.1, side: THREE.DoubleSide }), 'traffic', { vertHead: 'attribute float aBody;', vert: { color_vertex: 'vColor = vec4(mix(color.rgb, color.rgb * instanceColor.rgb, aBody), 1.0);' } }), site.flood, 0.12), cars = all.flatMap((lane, k) => traffic(lane, 300 + k).map((q) => ({ ...q, lane }))), tint = new THREE.Color();
  const add = (geo, m, n) => { const M = new THREE.InstancedMesh(geo, m, n); M.frustumCulled = false; M.instanceMatrix.setUsage(THREE.DynamicDrawUsage); site.group.add(M); return M; };
  const meshes = shapes.map((g, kind) => { const mine = cars.filter((c) => c.kind === kind), M = add(g, mat, mine.length); mine.forEach((c, i) => { c.i = i; M.setColorAt(i, tint.set(c.tint)); }); M.castShadow = M.receiveShadow = true; return M; });
  const glow = patch(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), 'headlamps', { vertHead: 'attribute float aEnd, aHalf;', vert: { begin_vertex: '@\ntransformed.z += aEnd * aHalf;' } }), shape = lampGeometry(); shape.setAttribute('aHalf', new THREE.InstancedBufferAttribute(Float32Array.from(cars, (c) => half[c.kind]), 1));
  const lamps = add(shape, glow, cars.length); lamps.renderOrder = 4; // after the road they shine on
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), A = new THREE.Matrix4(); let was = NaN;
  return (night) => {
    lamps.visible = night > 0.05; glow.color.setScalar(night); if (time.value === was) return; was = time.value;
    cars.forEach((c, n) => {
      const { P, speed } = c.lane, end = (P.length - 1) * STEP, s = (c.s + was * speed) % end, q = s / STEP, i = Math.min(P.length - 2, Math.floor(q)), f = q - i, a = P[i], b = P[i + 1], size = Math.min(1, s / 40, (end - s) / 40) + 1e-3; // grows out of the haze at either end of the road
      Z.set(b[0] - a[0], b[2] - a[2], a[1] - b[1]).normalize(); X.set(Z.z, 0, -Z.x).normalize(); Y.crossVectors(Z, X); A.makeBasis(X, Y, Z).setPosition(a[0] + (b[0] - a[0]) * f, a[2] + (b[2] - a[2]) * f + 0.05, -(a[1] + (b[1] - a[1]) * f)); const e = A.elements; for (let k = 0; k < 11; k++) e[k] *= size;
      meshes[c.kind].setMatrixAt(c.i, A); lamps.setMatrixAt(n, A);
    });
    for (const M of [...meshes, lamps]) M.instanceMatrix.needsUpdate = true;
  };
}
