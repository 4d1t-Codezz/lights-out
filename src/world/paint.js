// Paint on the ground beyond the kerbs: coloured run-off, sponsor fields, stripes. Every circuit lists its own as `fields` in src/world/look/<id>.js, read off pictures of the real place.
//   [from, to, side, near, far, colour, colour2, block]: along the lap from and to (metres), side 1 left or -1 right, near and far in metres from the white line; colour2: a second colour in turns with the first, block metres each
//   { p: [x, y, x, y, ...], c: colour }: any other shape, in the circuit's own metres
// Where two overlap, the later one covers the earlier: they are drawn in this order and leave the depth of the ground alone, so nothing flickers.
import * as THREE from 'three';
import { NOISE, geometry, patch } from './util.js';
import { heightUnit } from './land.js';
import { outsideLane } from '../sim/pit.js';
import { PLACE } from './places.js';

/** The part of a polygon inside a convex one that runs anticlockwise. Points are [x, y]. */
export function clip(P, by) {
  for (let k = 0; k < by.length && P.length; k++) { const [ax, ay] = by[k], [bx, by_] = by[(k + 1) % by.length], side = ([x, y]) => (bx - ax) * (y - ay) - (by_ - ay) * (x - ax), out = [];
    P.forEach((p, i) => { const q = P[(i + 1) % P.length], a = side(p), b = side(q); if (a >= 0) out.push(p); if ((a > 0 && b < 0) || (a < 0 && b > 0)) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); P = out; }
  return P;
}
/** The pieces of ground each field covers, as polygons on the plan with a colour: one for every 2 m along the lap. */
export function pieces(T, list) {
  const out = []; for (const f of list) {
    if (f.p) { out.push({ P: Array.from({ length: f.p.length / 2 }, (_, k) => [f.p[2 * k], f.p[2 * k + 1]]), c: f.c }); continue; }
    const [from, to, side, near, far, c, c2, block = 3] = f, len = (((to - from) % T.length) + T.length) % T.length, n = Math.max(1, Math.ceil(len / 2)), at = (s, d) => { const w = side > 0 ? T.wl : T.wr, q = (((s % T.length) + T.length) % T.length) / T.step, i = Math.floor(q) % T.n, u = q - Math.floor(q), p = T.posAt(s, side * (w[i] * (1 - u) + w[(i + 1) % T.n] * u + d)); return [p.x, p.y]; };
    for (let k = 0; k < n; k++) { const a = from + (len * k) / n, b = from + (len * (k + 1)) / n; out.push({ P: [at(a, near), at(b, near), at(b, far), at(a, far)], c: c2 && Math.floor(((k + 0.5) * len) / n / block) % 2 ? c2 : c }); }
  }
  return out;
}
/** Which cells of the ground map lie under paint: 255 there, 0 elsewhere. No grass grows through paint. */
export function painted(T, list, { x0, y0, g, w, h }) {
  const out = new Uint8Array(w * h); for (const { P } of pieces(T, list || [])) { const X = P.map((p) => p[0]), Y = P.map((p) => p[1]), cell = (v, o, n) => Math.max(0, Math.min(n - 1, Math.floor((v - o) / g)));
    for (let j = cell(Math.min(...Y), y0, h); j <= cell(Math.max(...Y), y0, h); j++) for (let i = cell(Math.min(...X), x0, w); i <= cell(Math.max(...X), x0, w); i++) { const x = x0 + i * g, y = y0 + j * g; if (clip(P, [[x, y], [x + g, y], [x + g, y + g], [x, y + g]]).length > 2) out[j * w + i] = 255; } }
  return out;
}
/** One flat mesh of all the painted fields, cut along the triangles of the ground so that it lies on them exactly. */
export function paintedFields(C, asphalt) {
  const list = PLACE.fields; if (!list?.length) return null;
  const { json, heights, lane, track: T } = C, t = json.terrain, unit = heightUnit(t), g = json.ground, strip = Math.max(0.5, C.scenery.paint.vergeWidth - 0.1), pos = [], uv = [], col = [], idx = [], o = {}, H = (i, j) => heights[j * t.w + i] * unit;
  const free = (x, y) => { const a = Math.floor((x - g.x0) / g.g), b = Math.floor((y - g.y0) / g.g); if (a < 0 || b < 0 || a >= g.w || b >= g.h) return false; T.wall(x, y, o); return (C.roadDist[b * g.w + a] / 255 - 0.502) * 15.94 > strip - 0.4 && o.d > -0.1 && outsideLane(lane, x, y) > 0; }; // never on the road, in the pit lane or behind the barriers
  for (const { P, c } of pieces(T, list)) {
    const X = P.map((p) => p[0]), Y = P.map((p) => p[1]), colour = new THREE.Color(c), i0 = Math.max(0, Math.floor((Math.min(...X) - t.x0) / t.g)), i1 = Math.min(t.w - 2, Math.floor((Math.max(...X) - t.x0) / t.g)), j0 = Math.max(0, Math.floor((Math.min(...Y) - t.y0) / t.g)), j1 = Math.min(t.h - 2, Math.floor((Math.max(...Y) - t.y0) / t.g));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = t.x0 + i * t.g, y = t.y0 + j * t.g, A = [x, y], B = [x + t.g, y], D = [x + t.g, y + t.g], E = [x, y + t.g], a = H(i, j), b = H(i + 1, j), d = H(i + 1, j + 1), e = H(i, j + 1);
      for (const [tri, z] of [[[A, B, D], (u, v) => a + (b - a) * u + (d - b) * v], [[A, D, E], (u, v) => a + (d - e) * u + (e - a) * v]]) { // the same two triangles as the ground's (circuit.js)
        const Q = clip(P, tri); if (Q.length < 3) continue; const mx = Q.reduce((s, q) => s + q[0], 0) / Q.length, my = Q.reduce((s, q) => s + q[1], 0) / Q.length; if (!free(mx, my)) continue;
        const k = pos.length / 3; for (const [px, py] of Q) { pos.push(px, z((px - x) / t.g, (py - y) / t.g) + 0.004, -py); uv.push(px / 3, py / 3); col.push(colour.r, colour.g, colour.b); }
        for (const [q, r, s] of THREE.ShapeUtils.triangulateShape(Q.map(([px, py]) => new THREE.Vector2(px, py)), [])) { const up = (Q[r][0] - Q[q][0]) * (Q[s][1] - Q[q][1]) - (Q[r][1] - Q[q][1]) * (Q[s][0] - Q[q][0]) > 0; idx.push(k + q, k + (up ? r : s), k + (up ? s : r)); }
      } }
  }
  if (!idx.length) return null; const mat = patch(new THREE.MeshStandardMaterial({ map: asphalt, vertexColors: true, roughness: 0.78, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -0.5, polygonOffsetUnits: -6 }), 'fields', {
    vertHead: 'varying vec2 vP; varying float vWhole; uniform sampler2D map;', vert: { begin_vertex: '@\nvP = position.xz; vWhole = max(dot(textureLod(map, vec2(0.5), 11.0).rgb, vec3(0.333)), 0.001);' }, fragHead: `varying vec2 vP; varying float vWhole; ${NOISE}`,
    frag: { map_fragment: 'float stone = clamp(dot(texture2D(map, vMapUv).rgb, vec3(0.333)) / vWhole, 0.4, 1.8), worn = 0.80 + 0.22 * nNoise(vP * 0.21) - 0.16 * smoothstep(0.55, 0.9, nNoise(vP * 1.3)); diffuseColor.rgb *= worn * mix(1.0, stone, 0.35);', lights_physical_fragment: '@\nmaterial.specularF90 *= mix(0.3, 1.0, uWet);' } }); // thin paint on rough asphalt: scuffed, and the stones show through
  const m = new THREE.Mesh(geometry(pos, idx, { uv: [uv, 2], color: [col, 3] }), mat); m.receiveShadow = true; m.renderOrder = 1; m.name = 'fields'; return m;
}
