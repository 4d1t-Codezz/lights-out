// Lakes and ponds beside a circuit.
import * as THREE from 'three';
import { NOISE, flooded, geometry, patch } from './util.js';
import { inside } from './stands.js';

/** Still water inside a shoreline (map metres). The height data slopes across lakes, so the water lies on the ground as the data has it, and only its light is level. */
export function makeLake(C, site, time, shoreline) {
  const t = C.json.terrain, xs = shoreline.map((p) => p[0]), ys = shoreline.map((p) => p[1]), pos = [], deep = [], idx = [], i0 = Math.floor((Math.min(...xs) - t.x0) / t.g) - 1, i1 = Math.ceil((Math.max(...xs) - t.x0) / t.g) + 1, j0 = Math.floor((Math.min(...ys) - t.y0) / t.g) - 1, j1 = Math.ceil((Math.max(...ys) - t.y0) / t.g) + 1, w = i1 - i0 + 1;
  const shore = (x, y) => { let d = 1e9; shoreline.forEach(([a, b], k) => { const [c, e] = shoreline[(k + 1) % shoreline.length], l = (c - a) ** 2 + (e - b) ** 2, f = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (e - b)) / l)); d = Math.min(d, Math.hypot(x - a - (c - a) * f, y - b - (e - b) * f)); }); return inside(shoreline, x, y) ? d : -d; };
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = t.x0 + i * t.g, y = t.y0 + j * t.g; pos.push(x, C.heights[j * t.w + i] * (t.unit || 0.01) + 0.3, -y); deep.push(shore(x, y)); if (i > i0 && j > j0) { const k = (j - j0) * w + i - i0; idx.push(k - w - 1, k - w, k, k - w - 1, k, k - 1); } }
  const mat = patch(new THREE.MeshStandardMaterial({ color: 0x1a2a12, roughness: 0.16, envMapIntensity: 0.55 }), 'lake', { uniforms: { uLakeT: time }, vertHead: 'attribute float aDeep; varying float vDeep; varying vec2 vLake;', vert: { begin_vertex: '@\nvDeep = aDeep; vLake = position.xz;' }, fragHead: `varying float vDeep; varying vec2 vLake; uniform float uLakeT; ${NOISE}`,
    frag: { map_fragment: 'if (vDeep + 1.6 * nNoise(vLake * 0.35) < 0.8) discard; diffuseColor.rgb = mix(vec3(0.045, 0.05, 0.02), diffuseColor.rgb, smoothstep(0.0, 7.0, vDeep)) * (0.85 + 0.3 * nNoise(vLake * 0.03));', normal_fragment_maps: '{ vec2 q = vLake * 0.7 + uLakeT * vec2(0.25, 0.1); float k = 0.05 * (1.0 - smoothstep(80.0, 500.0, length(vViewPosition))); vec3 up = normalize(vec3((nNoise(q) - 0.5) * k + (nNoise(q * 3.1) - 0.5) * k, 1.0, (nNoise(q + 17.0) - 0.5) * k)); normal = normalize((viewMatrix * vec4(up, 0.0)).xyz); }' } });
  const m = site.mesh(geometry(pos, idx, { aDeep: [deep, 1] }), flooded(mat, site.flood, 0.08), false); m.name = 'lake'; m.renderOrder = 3;
}
