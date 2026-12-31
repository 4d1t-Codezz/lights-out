// The circuit itself: road, edge paint, kerbs, ground, barriers, fences, gantries, marker boards and floodlights.
import * as THREE from 'three';
import { joined, W, NOISE, GRAIN, noiseMap, canvasTexture, loadTexture, geometry, patch, flooded, rng, toWall } from './util.js';
import { DECK } from '../sim/track.js';
import { outsideLane } from '../sim/pit.js';
import { structures, onBridge, underBridge } from './structures.js';
import { fillDark, lamp } from './lamps.js';
import { PLACE } from './places.js';
import { heightUnit } from './land.js';
import { outlines, barriers } from './barriers.js';
import { wettable } from './wet.js';
import { paintedFields } from './paint.js';

const pt = (T, i, d, lift = 0) => { const k = (i + T.n) % T.n; return [T.x[k] - T.ty[k] * d, T.heightAt(k, d) + lift, -(T.y[k] + T.tx[k] * d)]; };
// a band along the track between two lateral offsets; cols(i) lists [offset, lift, ...attribute values]
export function band(T, from, to, cols, names = []) {
  const pos = [], idx = [], uv = [], ex = names.map(() => []), m = cols(0).length;
  for (let i = from; i <= to; i++) {
    const c = cols((i + T.n) % T.n); for (const [d, lift, ...a] of c) { const p = pt(T, i, d, lift); pos.push(...p); uv.push(p[0] / 3, -p[2] / 3); a.forEach((v, k) => ex[k].push(...[v].flat())); }
    if (i > from) { const b = (i - from) * m, a = b - m; for (let q = 0; q < m - 1; q++) idx.push(a + q, a + q + 1, b + q, a + q + 1, b + q + 1, b + q); }
  }
  const n = pos.length / 3; return geometry(pos, idx, { uv: [uv, 2], ...Object.fromEntries(names.map((k, j) => [k, [ex[j], ex[j].length / n]])) });
}

// For the points of a band along the road: how far each is outside the pit lane, so that kerbs, painted strips and the white line stop where the lane opens.
function pitGap(C) {
  const T = C.track, L = C.lane, near = new Array(T.n); for (let i = 0; i < L.n; i++) { if (L.dig[i] > 0.02) continue; const c = Math.round(L.ms[i] / T.step), q = ((c % T.n) + T.n) % T.n; if (Math.hypot(L.x[i] - T.x[q], L.y[i] - T.y[q]) > T.wl[q] + T.wr[q] + 14) continue; for (let u = -8; u <= 8; u++) { const k = (q + u + T.n) % T.n, m = (near[k] ||= [i, i]); m[0] = Math.min(m[0], i); m[1] = Math.max(m[1], i); } }
  return (i, d) => { const m = near[i]; if (!m) return 9; const x = T.x[i] - T.ty[i] * d, y = T.y[i] + T.tx[i] * d; return Math.min(9, outsideLane(L, x, y, [Math.max(0, m[0] - 12), Math.min(L.n - 1, m[1] + 12)])); };
}
function roadMesh(C, tex) {
  const T = C.track, gap = pitGap(C);
  const across = T.bow.some(Boolean) ? 6 : 2, wide = 2 * across + 1; // strips each side of the centre: more where a bank curves, so that cars stand on it
  const g = band(T, 0, T.n, (i) => Array.from({ length: wide }, (_, q) => (1 - q / across) * (q < across ? T.wl : T.wr)[i]).map((d) => [d, 0, [d, T.wl[i], T.wr[i], T.line[i]], gap(i, d)]), ['aRoad', 'aPit']);
  const s = new Float32Array(g.attributes.position.count); for (let k = 0; k < s.length; k++) s[k] = Math.floor(k / wide) * T.step; g.setAttribute('aS', new THREE.BufferAttribute(s, 1));
  const slow = new Float32Array(s.length); for (let k = 0; k < s.length; k++) { const i = Math.floor(k / wide) % T.n, a = T.speed[(i + T.n - 6) % T.n], b = T.speed[(i + 6) % T.n], c = (b * b - a * a) / (24 * T.step); slow[k] = c < 0 ? Math.min(1, -c / 30) : Math.min(0.75, (c / 11) * Math.max(0, 1 - T.speed[i] / 55)); } g.setAttribute('aSlow', new THREE.BufferAttribute(slow, 1)); // where tyres work hardest: braking zones and corner exits
  const mat = new THREE.MeshStandardMaterial({ map: tex.asphalt, normalMap: tex.asphaltN, normalScale: new THREE.Vector2(1.1, 1.1), roughness: 0.9 });
  patch(mat, 'road', {
    uniforms: { uGrain: { value: noiseMap() }, uPatched: { value: PLACE.patched ?? 0.12 }, uWild: { value: PLACE.wild ? 1 : 0 }, uRubber: { value: PLACE.rubber ?? 0.35 }, uTone: { value: new THREE.Vector3(...(PLACE.road ?? [1, 1, 1])) } }, // road: the asphalt's own colour against ordinary asphalt (red, green, blue). rubber: how black the line is where every car goes, 0 to 1; on pictures from the cars it can hardly be seen. patched: the share of 40 m stretches with a repaired strip
    vertHead: 'attribute vec4 aRoad; attribute float aS, aSlow, aPit; varying vec4 vRoad; varying float vS, vSlow, vMean, vPit; uniform sampler2D map;', vert: { begin_vertex: '@\nvRoad = aRoad; vPit = aPit; vS = aS; vSlow = aSlow; vMean = dot(textureLod(map, vec2(0.5), 11.0).rgb, vec3(0.333));' } /* vMean: how bright the scan is on the whole, the same everywhere, so it is looked up here and not at every pixel */,
    fragHead: `varying vec4 vRoad; varying float vS, vSlow, vMean, vPit; uniform float uPatched, uWild, uRubber; uniform vec3 uTone; float gLine, gRub, gPaint, gDust, gNew, gStone; ${GRAIN}
      float box(float x, float a, float b, float s) { return smoothstep(a - s, a + s, x) * smoothstep(b + s, b - s, x); }`,
    frag: {
      map_fragment: `
        float d = vRoad.x, o = d - vRoad.w, q = o / 1.75, aa = fwidth(d) + 0.004, as = fwidth(vS) + 0.01, e = d > 0.0 ? vRoad.y - d : vRoad.z + d; // o: metres from the racing line, e: from the road's edge
        vec3 scan = texture2D(map, vMapUv).rgb, scan2 = texture2D(map, vMapUv.yx * 0.37 + 0.21).rgb; // two scales hide the repeat
        gStone = clamp(dot(scan * 0.6 + scan2 * 0.4, vec3(0.333)) / vMean, 0.35, 2.4);
        vec4 big = tNoise(vec2(vS * 0.021, d * 0.24)), mid = tNoise(vMapUv * 1.3), run = tNoise(vec2(vS * 0.045, d * 4.3)), fine = tNoise(vec2(vS, d) * 9.0); // cloudy tone, stains, streaks along the road, dirt
        // the paver lays strips of about 4 m side by side, each a slightly different mix, with a joint between them
        float lane = (d + 40.0) / 3.9, strip = floor(lane), joint = (fract(lane + 0.5) - 0.5) * 3.9, side_ = floor(lane + 0.5), row_ = floor(vS / 310.0) * 7.0 + 0.5, tone = mix(textureLod(uGrain, vec2((side_ - 1.0) * 17.3 + 0.5, row_) / 23.0, 0.0).r, textureLod(uGrain, vec2(side_ * 17.3 + 0.5, row_) / 23.0, 0.0).r, smoothstep(-aa - 0.01, aa + 0.01, joint)) - 0.5; // looked up without the picture's smaller copies, which would tear the line between two strips
        // repairs: a strip or two dug out and laid again, darker and smoother, its edge sealed with tar
        float cell = floor(vS / 40.0); vec4 dice = texture2D(uGrain, (vec2(cell * 3.0 + 0.5, strip * 5.0 + 0.5)) / 256.0, -8.0); float at = fract(vS / 40.0) * 40.0, from = 1.5 + dice.g * 16.0, to = from + 5.0 + dice.b * 17.0, isNew = step(1.0 - uPatched, dice.r);
        gNew = isNew * box(at, from, to, as) * smoothstep(0.0, aa + 0.02, abs(joint)); float seal = isNew * box(at, from - 0.05, to + 0.05, as) * (1.0 - box(at, from + 0.03, to - 0.03, as)) + isNew * box(at, from, to, as) * box(abs(joint), 0.02, 0.055, 0.012 + 0.5 * aa);
        float streak = 0.55 + 0.9 * (run.r - 0.5) + 0.45, load = mix(0.62, 0.86, uWild) + 0.5 * vSlow; gLine = clamp(exp(-q * q) * streak * load + exp(-q * q * 0.2) * mix(0.3, 0.42, uWild) * streak, 0.0, 1.0); gRub = uRubber * gLine; // rubber: dark and dense where every car goes, a grey band around it
        float pairs = 0.0; for (int i = 0; i < 3; i++) { float fi = float(i); vec4 t = tNoise(vec2(vS * 0.013 + fi * 37.3, fi * 23.1 + 0.5)); float sh = (t.r - 0.5) * 3.2, on = smoothstep(mix(0.5, 0.36, uWild), 0.72, t.g), w = 0.12 + 0.04 * fi; pairs += on * (smoothstep(w + aa, w - aa, abs(o - sh - 0.78)) + smoothstep(w + aa, w - aa, abs(o - sh + 0.78))); } // black pairs left by locked and spinning tyres
        float lines = min(1.0, pairs * mix(0.6, 0.95, uWild)) * max(0.6 * uWild, smoothstep(0.1, 0.5, vSlow)) * (0.5 + 0.6 * run.g);
        gDust = smoothstep(2.2, 5.0, abs(o)) * (0.45 + 0.9 * (big.b - 0.3)) + 0.8 * smoothstep(0.9, 0.1, e) * mid.g; gDust = clamp(gDust, 0.0, 1.0); // nobody sweeps the outside
        float near_ = 1.0 - smoothstep(8.0, 26.0, length(vViewPosition)), crumb = tNoise(vec2(vS, d) * 34.0).b, off = abs(o) - 2.9; float marble = near_ * smoothstep(0.74, 0.86, crumb) * smoothstep(1.7, 0.0, abs(off - 0.6)) * smoothstep(0.35, 0.65, mid.b) * (0.4 + 0.6 * vSlow); // rolled-up rubber thrown clear of the line
        float alb = mix(0.098, 0.082, uWild) * mix(1.0, gStone, mix(0.72, 0.42, uWild)) * (0.80 + 0.26 * big.r + 0.16 * mid.r) * (1.0 + 0.22 * tone);
        alb *= 1.0 - mix(0.32, 0.2, uWild) * gNew; alb *= 1.0 - 0.6 * seal; alb *= 1.0 - 0.13 * smoothstep(0.035 + aa, 0.02, abs(joint)); alb *= 1.0 - mix(0.66, 0.74, uWild) * gRub; alb *= 1.0 - 0.62 * min(1.0, 1.3 * uRubber) * lines; alb *= 1.0 - 0.34 * marble;
        vec3 col = alb * uTone * mix(vec3(1.0, 0.992, 0.975), mix(vec3(1.30, 1.21, 1.06), vec3(1.22, 1.18, 1.10), uWild), gDust * (0.7 + 0.6 * fine.r));
        gPaint = smoothstep(0.02 - aa, 0.02 + aa, e) * smoothstep(0.17 + aa, 0.17 - aa, e) * (0.62 + 0.38 * smoothstep(0.25, 0.5, mid.a + 0.5 * run.b)) * (1.0 - 0.55 * gRub); // the white edge line, worn, and blackened where cars cross it
        gPaint *= mix(smoothstep(-0.5 * as, 0.5 * as, abs(fract(vS / 3.0) - 0.5) * 3.0 - 0.75), 1.0, smoothstep(-0.05, 0.1, vPit)); // dashed across the mouth of the pit lane
        col = mix(col, vec3(0.60) * (0.72 + 0.28 * gStone), gPaint); diffuseColor.rgb = col;`,
      roughnessmap_fragment: 'float roughnessFactor = clamp(roughness - 0.30 * gRub - 0.10 * gNew - 0.22 * gPaint + 0.06 * gDust + 0.10 * (1.0 - gStone), 0.42, 1.0);', // polished rubber shines against a low sun, dust doesn't
      lights_physical_fragment: '@\nfloat gloss = mix(mix(0.3, 0.6, gRub), 1.0, uWet); material.specularF90 *= gloss * gloss; material.specularColorBlended *= gloss;', // seen flat against the sun, the holes between the stones swallow the glare a smooth surface would give; water fills them
      normal_fragment_maps: 'vec3 mapN = texture2D(normalMap, vNormalMapUv).xyz * 2.0 - 1.0; mapN.xy *= normalScale * (1.0 - 0.55 * gRub) * (1.0 - 0.35 * gNew) * (1.0 - 0.4 * gPaint); normal = normalize(tbn * mapN);', // rubber and paint fill the gaps between the stones
    },
  });
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.frustumCulled = false; return m;
}

// Everything between the white line and the run-off: kerbs where the photo shows them, painted edge strip elsewhere.
function edgeMesh(C, side) {
  const T = C.track, paint = C.scenery.paint, gap = pitGap(C);
  const w = side > 0 ? T.wl : T.wr, k = side > 0 ? T.kerbL : T.kerbR, V = paint.vergeWidth;
  const turf = new Uint8Array(T.n); for (const [q, from, to] of paint.turf || []) if (q === side) for (let i = 0; i < T.n; i++) if (((i * T.step - from) % T.length + T.length) % T.length <= to - from) turf[i] = 1;
  const over = (i) => onBridge(C, i * T.step), strip = (i) => (over(i) || underBridge(C, i * T.step) ? Math.min(V, DECK.gap - 0.45) : V); // at a crossing the strip ends inside the bridge's walls
  const meet = (i, d) => { if (over(i)) return -0.03; const p = pt(T, i, d); return Math.max(-0.7, Math.min(0.7, C.groundZ(p[0], -p[2]) - p[1])) - 0.03; }; // the outer lip runs up or down to the ground
  const at = (i) => { // the kerb (nothing where there is none), then the painted or turf strip behind it. aEdge: metres from the line, strip width, 1 kerb / 0 paint / 2 turf
    const kw = k[i] > 0.5 ? k[i] : 0, a = w[i], h = kw ? 0.055 : 0.012, end = Math.max(strip(i), kw + 0.12), z = turf[i] ? 2 : 0, K = kw ? 1 : z; // no kerb: no sliver of its colours either
    const c = [[a, 0.002, [0, kw || end, K]], [a + kw * 0.25, kw ? h * 0.5 : 0.004, [kw * 0.25, kw || end, K]], [a + kw, kw ? h : 0.005, [kw, kw || end, K]], [a + kw, kw ? h : 0.005, [kw, end, z]], [a + kw + 0.1, 0.012, [kw + 0.1, end, z]], [a + end, 0.01, [end, end, z]], [a + end + 0.45, meet(i, side * (a + end + 0.45)), [end + 0.1, end, z]]].map(([d, l, v]) => [side * d, l, v, gap(i, side * d)]); return side > 0 ? c.reverse() : c;
  };
  // What is painted where. sections: [from, to, side (1 left, -1 right, 0 both), { kerb, block, strip }]; strip: up to four bands behind the line or the kerb, [metres from the line where it ends (less than 0: from the strip's outer edge), colour, second colour in turns with the first]
  const plain = { kerb: paint.kerb, block: paint.block, strip: paint.strip ?? [[-0.2, paint.verge[0]], [99, paint.verge[1]]] }, sets = [plain, ...(paint.sections ?? []).map(([, , , o]) => ({ ...plain, ...o }))], S = sets.length, which = new Float32Array(T.n); (paint.sections ?? []).forEach(([from, to, q], n) => { if (q && q !== side) return; const len = (((to - from) % T.length) + T.length) % T.length; for (let i = 0; i < T.n; i++) if ((((i * T.step - from) % T.length) + T.length) % T.length <= len) which[i] = n + 1; });
  const g = band(T, 0, T.n, at, ['aEdge', 'aPit']), s = new Float32Array(g.attributes.position.count); for (let q = 0; q < s.length; q++) s[q] = Math.floor(q / 7) * T.step; g.setAttribute('aS', new THREE.BufferAttribute(s, 1)); const sn = new Float32Array(s.length); for (let q = 0; q < sn.length; q++) sn[q] = which[Math.floor(q / 7) % T.n]; g.setAttribute('aSet', new THREE.BufferAttribute(sn, 1));
  const c = (h) => new THREE.Color(h), bands = sets.flatMap(({ strip: b }) => Array.from({ length: 4 }, (_, k) => b[Math.min(k, b.length - 1)])), mat = new THREE.MeshStandardMaterial({ map: null, roughness: 0.62, side: THREE.DoubleSide });
  patch(mat, 'edge' + S, {
    uniforms: { uKerb: { value: sets.flatMap(({ kerb: k }) => [c(k[0]), c(k[1]), c(k[2] || k[0])]) }, uTurf: { value: c('#2f6b45') }, uTo: { value: bands.map((b) => b[0]) }, uOne: { value: bands.map((b) => c(b[1])) }, uTwo: { value: bands.map((b) => c(b[2] || b[1])) }, uBlock: { value: sets.map((o) => o.block) } },
    vertHead: 'attribute vec3 aEdge; attribute float aS, aPit, aSet; varying vec3 vEdge; varying float vS, vPit; varying vec2 vP; flat out int vSet;', vert: { begin_vertex: '@\nvEdge = aEdge; vSet = int(aSet + 0.5); vPit = aPit; vS = aS; vP = position.xz;' },
    fragHead: `varying vec3 vEdge; varying float vS, vPit; varying vec2 vP; flat in int vSet; uniform vec3 uKerb[${3 * S}], uOne[${4 * S}], uTwo[${4 * S}], uTurf; uniform float uTo[${4 * S}], uBlock[${S}]; float gRidge, gWear; ${NOISE}`,
    frag: { map_fragment: `
      if (vPit < 0.0) discard;
      float block = uBlock[vSet], aq = fwidth(vEdge.x) + 0.004, as = fwidth(vS) / block, ph = fract(vS / (2.0 * block)) * 2.0;
      float st = smoothstep(-as, as, ph - 0.0) * (1.0 - smoothstep(1.0 - as, 1.0 + as, ph)) + smoothstep(2.0 - as, 2.0 + as, ph); st = mix(st, 0.5, clamp(as * 1.2 - 0.3, 0.0, 1.0));
      vec3 kerb = mix(uKerb[vSet * 3 + 1], fract(vS / (4.0 * block)) < 0.5 ? uKerb[vSet * 3] : uKerb[vSet * 3 + 2], st), verge = mix(uOne[vSet * 4], uTwo[vSet * 4], st);
      for (int b = 1; b < 4; b++) { float to_ = uTo[vSet * 4 + b - 1]; if (to_ < 0.0) to_ += vEdge.y; verge = mix(verge, mix(uOne[vSet * 4 + b], uTwo[vSet * 4 + b], st), smoothstep(to_ - aq, to_ + aq, vEdge.x)); }
      float wear = 0.72 + 0.28 * nNoise(vP * 1.7) - 0.22 * smoothstep(0.55, 0.9, nNoise(vec2(vS * 0.11, vEdge.x * 2.2))) ; // tyre marks and dirt
      float fine = 1.0 - smoothstep(0.1, 0.5, fwidth(vS) * 4.0), ridge = fract(vS / 0.35), grit = nNoise(vP * 38.0) * fine;
      gRidge = step(0.5, vEdge.z) * step(vEdge.z, 1.5) * fine * smoothstep(0.08, 0.3, vEdge.x); wear *= mix(1.0, 0.72 + 0.4 * smoothstep(0.0, 0.22, ridge), gRidge) * (0.93 + 0.14 * grit); gWear = wear;
      float isK = step(0.5, vEdge.z) * step(vEdge.z, 1.5), isT = step(1.5, vEdge.z); verge = mix(verge, uTurf * (0.75 + 0.4 * grit), isT); diffuseColor.rgb = mix(verge, kerb, isK) * wear * 0.9;`,
      roughnessmap_fragment: 'float roughnessFactor = clamp(roughness + (0.9 - gWear) * 0.6, 0.35, 0.95);', lights_physical_fragment: '@\nmaterial.specularF90 *= mix(0.3, 1.0, uWet);', // paint on rough ground keeps its colour against the sun
      normal_fragment_maps: `@
      { vec3 along_ = normalize(dFdx(vViewPosition) * dFdy(vS) - dFdy(vViewPosition) * dFdx(vS) + 1e-6); normal = normalize(normal + along_ * gRidge * 0.45 * (fract(vS / 0.35) < 0.22 ? 1.0 : -0.25)); } // sawtooth ridges across the kerb` },
  });
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = false; m.frustumCulled = false; return m;
}

function hills(l) {
  const pos = [], uv = [], idx = []; for (let i = 0; i < l.rings; i++) for (let s = 0; s < l.spokes; s++) { const r = l.radius(i), a = (s / l.spokes) * 2 * Math.PI, x = l.x + r * Math.cos(a), y = l.y + r * Math.sin(a), k = i * l.spokes + s, b = i * l.spokes + ((s + 1) % l.spokes); pos.push(x, l.z(i, s) - 0.3, -y); uv.push(x / 3, y / 3); if (i < l.rings - 1) idx.push(k, k + l.spokes, b + l.spokes, k, b + l.spokes, b); }
  return geometry(pos, idx, { uv: [uv, 2] });
}
function groundMeshes(C, tex) {
  const { json, heights } = C, t = json.terrain, unit = heightUnit(t), g = json.ground, far = C.scenery.far, out = new THREE.Group(), n = g.w * g.h, px = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { const s = C.surf[i]; px[i * 4] = s === 2 ? 255 : 0; px[i * 4 + 1] = s === 3 ? 255 : 0; px[i * 4 + 2] = s === 0 ? 255 : 0; px[i * 4 + 3] = C.roadDist[i]; }
  const cls = new THREE.DataTexture(px, g.w, g.h, THREE.RGBAFormat); cls.magFilter = cls.minFilter = THREE.LinearFilter; cls.needsUpdate = true;
  const U = { uCls: { value: cls }, uSat: { value: loadTexture(C.dir + 'sat.jpg', { srgb: true, wrap: false, preview: C.dir + 'sat_s.jpg' }) }, uFar: { value: loadTexture(C.dir + 'far.jpg', { srgb: true, wrap: false, preview: C.dir + 'far_s.jpg' }) }, uWater: { value: loadTexture(C.dir + 'water.png', { wrap: false }) }, ...(C.land ? { uHills: { value: loadTexture(C.dir + 'hills.jpg', { srgb: true, wrap: false }) }, uHillsBox: { value: new THREE.Vector3(C.land.x, C.land.y, C.land.r1) } } : {}), uGrain: { value: noiseMap() }, uGrass: { value: tex.grass }, uGravel: { value: tex.gravel },
    uBox: { value: new THREE.Vector4(g.x0, g.y0, g.w * g.g, g.h * g.g) }, uFarBox: { value: new THREE.Vector3(far.x, far.y, far.r) }, uHole: { value: new THREE.Vector4(t.x0, t.y0, t.x0 + (t.w - 1) * t.g, t.y0 + (t.h - 1) * t.g) } };
  const strip = Math.max(0.5, C.scenery.paint.vergeWidth - 0.1).toFixed(2); // under the kerbs and the painted strip the ground is not drawn; a copy a little lower fills any gap at their edge
  const make = (isFar, under) => patch(new THREE.MeshStandardMaterial({ map: tex.asphalt, normalMap: isFar ? null : tex.asphaltN, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.95, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 8 }), 'ground' + isFar + under, {
    uniforms: U, vertHead: 'varying vec2 vG; varying vec3 vMean; uniform sampler2D map, uGrass, uGravel; float whole(sampler2D t) { return max(dot(textureLod(t, vec2(0.5), 11.0).rgb, vec3(0.333)), 0.001); }', vert: { begin_vertex: '@\nvG = vec2(position.x, -position.z); vMean = vec3(whole(map), whole(uGrass), whole(uGravel));' },
    fragHead: `varying vec2 vG; varying vec3 vMean; uniform sampler2D uCls, uSat, uFar, uWater, uGrass, uGravel; uniform vec4 uBox, uHole; uniform vec3 uFarBox; ${C.land ? 'uniform sampler2D uHills; uniform vec3 uHillsBox;' : ''} float gSea; ${GRAIN}
      float lum(vec3 c) { return dot(c, vec3(0.333)); }
      float det(sampler2D t, vec2 u, float whole) { return lum(texture2D(t, u).rgb * 0.6 + texture2D(t, u.yx * 0.31 + 0.4).rgb * 0.4) / whole; }`,
    frag: {
      map_fragment: `
        vec2 u = (vG - uBox.xy) / uBox.zw, uf = (vG - uFarBox.xy) / (2.0 * uFarBox.z) + 0.5; vec2 b = min(u, 1.0 - u); float near_ = smoothstep(0.0, 0.015, min(b.x, b.y * 1.9));
        vec4 cl = texture2D(uCls, u); float rd = (cl.a - 0.502) * 15.94; if (${under ? `rd < -0.6 || rd > 7.0` : `near_ > 0.0 && rd < ${strip}`}) discard;
        ${isFar ? 'if (vG.x > uHole.x && vG.y > uHole.y && vG.x < uHole.z && vG.y < uHole.w) discard;' : 'if (near_ > 0.0 && texture2D(uWater, u).r > 0.5) discard;'}
        float edge = max(abs(uf.x - 0.5), abs(uf.y - 0.5)); vec3 fp = mix(texture2D(uFar, uf).rgb, ${C.land ? 'texture2D(uHills, (vG - uHillsBox.xy) / (2.0 * uHillsBox.z) + 0.5).rgb' : 'vec3(0.06, 0.075, 0.08)'}, smoothstep(0.44, 0.5, edge));
        vec3 photo = mix(fp, texture2D(uSat, u).rgb, near_); gSea = smoothstep(0.02, 0.006, photo.r) * step(photo.r * 1.4, photo.g) * (1.0 - near_) * ${PLACE.woodFloor ? '0.0' : '1.0'}; // dark green far away is sea, except where the hills are wooded
        float dist = length(vViewPosition), k = 1.0 - smoothstep(40.0, 220.0, dist), close_ = (1.0 - smoothstep(12.0, 75.0, dist)) * near_; cl *= near_;
        vec3 broad = texture2D(uSat, u, 4.5).rgb; float mint = smoothstep(0.45, 0.6, broad.b / max(broad.g, 0.004)) * smoothstep(1.3, 1.8, broad.g / max(broad.r, 0.004)) * smoothstep(0.03, 0.08, lum(broad)); ${PLACE.crisp ? 'mint = smoothstep(0.15, 0.55, mint); ' : ''}cl.r *= 1.0 - mint; /* green paint is not grass; crisp: the photo is so blurred there that the paint needs its edge back; elsewhere it would make patches of faint green */ photo = mix(photo, broad, 0.72 * close_); // a satellite pixel is a blur from the driver's seat: up close keep only its broad colour and let the scans do the detail
        photo = mix(photo, vec3(lum(photo)), 0.18) * 0.72 + 0.006; float pl = lum(photo), po = max(0.0, pl - 0.14); photo *= (min(pl, 0.14) + po / (1.0 + 3.5 * po)) / max(pl, 0.003) * mix(vec3(1.0), vec3(${PLACE.gravelTint || '1.06, 1.0, 0.86'}), cl.g); /* bright ground in the photo has sunlight in it already: gravel and concrete reflect about 30% */ ${PLACE.sand ? `photo *= mix(vec3(1.0), vec3(${PLACE.sand}), smoothstep(0.08, 0.2, lum(photo)));` : ''} // the photo is punchier than real ground; sand: what the pale ground is multiplied by
        float hard = det(map, vG / 3.0, vMean.x), gr = det(uGrass, vG / 2.4, vMean.y), gv = det(uGravel, vG / 2.0, vMean.z), other = 1.0 - clamp(cl.r + cl.g, 0.0, 1.0);
        vec4 clump = tNoise(vG * 0.33), stain = tNoise(vG * 0.06);
        float dt = hard * 0.55 * other + 0.45 * other + cl.r * gr + cl.g * gv;
        vec3 c = photo; c = mix(c, vec3(${PLACE.turf || (PLACE.lush ? '0.050, 0.118, 0.017' : PLACE.wild ? '0.058, 0.094, 0.027' : '0.052, 0.084, 0.024')}) * (0.72 + 0.35 * stain.r + 0.3 * clump.b) * (0.8 + 0.4 * smoothstep(-0.2, 0.2, sin(vG.x * 0.52 + vG.y * 0.31))), cl.r * mix(${PLACE.ownGrass ? '0.22' : PLACE.lush ? '0.8' : PLACE.wild ? '0.68' : '0.35'}, ${PLACE.ownGrass ? '0.3' : PLACE.lush ? '0.88' : '0.8'}, k)); // watered, mown turf
        float hardL = lum(c), lift = sqrt(hardL * hardL + 0.0036); float blu = ${Array.isArray(PLACE.bluePaint) ? 'smoothstep(1.8, 3.0, photo.g / max(photo.r, 0.004)) * smoothstep(1.3, 1.8, photo.b / max(photo.r, 0.004))' + (PLACE.crisp ? '; blu = smoothstep(0.2, 0.7, max(blu, mint)); blu *= 1.0' : '') : 'smoothstep(1.18, 1.5, photo.b / max(photo.r, 0.004)) * smoothstep(0.87, 0.95, photo.b / max(photo.g, 0.004))' /* new asphalt has a teal cast in the photo; blue paint is never greener than it is blue */} * other * near_ * ${PLACE.bluePaint ? '1.0' : '0.0'}; float hue = 1.0 - min(c.r, min(c.g, c.b)) / max(max(c.r, max(c.g, c.b)), 0.003), plain = 1.0 - smoothstep(0.3, 0.55, hue); lift = mix(lift, 0.11 + 0.35 * (lift - 0.11), plain * close_ * step(0.11, lift) * (1.0 - smoothstep(0.55, 0.8, lum(broad)))); /* asphalt beside green or white paint is grey, not a milky blur of both */ c = mix(c, (c + mix(0.35, 0.9, plain) * (vec3(lum(c)) - c)) * lift / max(hardL, 0.003), other * near_ * (1.0 - blu)); c = mix(c, mix(vec3(${Array.isArray(PLACE.bluePaint) ? PLACE.bluePaint.map((v) => v.toFixed(3)).join(', ') : '0.035, 0.12, 0.30'}), c, 0.25), blu * 0.8);
        ${PLACE.warmPaint ? `vec3 raw = mix(texture2D(uSat, u).rgb, texture2D(uSat, u, 1.5).rgb, close_); float warm = (1.0 - smoothstep(0.42, 0.62, raw.b / max(raw.r, 0.004))) * smoothstep(0.22, 0.4, raw.r) * other * near_${PLACE.warmPaint === 'red' ? ' * smoothstep(0.55, 0.42, raw.g / max(raw.r, 0.004))' : ''}; c = mix(c, mix(vec3(0.40, 0.035, 0.028), vec3(0.62, 0.43, 0.045), smoothstep(0.42, 0.62, raw.g / max(raw.r, 0.004))), warm * 0.85);` : ''} // the photo's shadows and fresh asphalt come out black; real asphalt never is
        float dry = smoothstep(0.35, 0.75, stain.g) * cl.r; c = mix(c, vec3(${PLACE.straw || '0.115, 0.098, 0.044'}) * (0.7 + 0.6 * clump.r), dry * ${(PLACE.dry ?? (PLACE.lush ? 0.08 : 0.4)).toFixed(3)}); // dry: how much of it. Grass grows in clumps, with drier patches
        ${PLACE.woodFloor ? `c = mix(c, vec3(0.030, 0.034, 0.016) * (0.7 + 0.6 * clump.r), cl.r * 0.85 * smoothstep(${PLACE.woodFloor.toFixed(3)}, ${(PLACE.woodFloor * 0.45).toFixed(3)}, lum(broad)));` : ''} // under the trees lies needle litter in shade, not turf
        c *= mix(1.0, 0.66 + 0.68 * (0.6 * clump.g + 0.4 * tNoise(vG * 1.9).r), near_ * (cl.r * 0.8 + 0.35)) * mix(1.0, 0.8 + 0.12 * stain.r, other * near_); // weathered concrete is darker than it looks from above
        ${PLACE.runoff ? `c *= mix(vec3(1.0), vec3(${PLACE.runoff.map((v) => v.toFixed(3)).join(', ')}), other * near_ * plain * (1.0 - blu));` : ''} // the asphalt beside the road
        diffuseColor.rgb = c * mix(1.0, clamp(dt, 0.3, 2.2), k) * (0.9 + 0.2 * stain.b);`,
      roughnessmap_fragment: 'float roughnessFactor = mix(roughness, 0.18, gSea);', lights_physical_fragment: '@\nmaterial.specularF90 *= mix(0.2, 1.0, max(uWet * (1.0 - smoothstep(60.0, 260.0, length(vViewPosition))), gSea));',
    },
  });
  const mat = make(false), low = make(false, true), CH = 48, T = C.track;
  for (let a = 0; a < t.w - 1; a += CH) for (let b = 0; b < t.h - 1; b += CH) {
    const w = Math.min(CH, t.w - 1 - a) + 1, h = Math.min(CH, t.h - 1 - b) + 1, pos = new Float32Array(w * h * 3), uv = new Float32Array(w * h * 2), nor = new Float32Array(w * h * 3), idx = [], H = (i, j) => heights[Math.min(t.h - 1, Math.max(0, j)) * t.w + Math.min(t.w - 1, Math.max(0, i))] * unit;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i, x = t.x0 + (a + i) * t.g, y = t.y0 + (b + j) * t.g, A = a + i, B = b + j; pos.set([x, H(A, B), -y], k * 3); uv.set([x / 3, y / 3], k * 2); const dx = (H(A + 1, B) - H(A - 1, B)) / (2 * t.g), dy = (H(A, B + 1) - H(A, B - 1)) / (2 * t.g), l = Math.hypot(dx, dy, 1); nor.set([-dx / l, 1 / l, dy / l], k * 3); if (i < w - 1 && j < h - 1) idx.push(k, k + 1, k + w + 1, k, k + w + 1, k + w); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); q.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); q.setIndex(idx); const m = new THREE.Mesh(q, mat); m.receiveShadow = true; m.renderOrder = 1; out.add(m); /* drawn after the stands, trees and cars, so ground they hide is skipped */
    const ax = t.x0 + a * t.g - 12, ay = t.y0 + b * t.g - 12, e = CH * t.g + 24; if (T.x.some((x, i) => x > ax && x < ax + e && T.y[i] > ay && T.y[i] < ay + e)) { const u = new THREE.Mesh(q, low); u.position.y = -0.5; u.receiveShadow = true; u.renderOrder = 2; out.add(u); }
  }
  const R = 11000, y = json.farZ - 0.3, fm = new THREE.Mesh(C.land ? hills(C.land) : geometry([far.x - R, y, -far.y + R, far.x + R, y, -far.y + R, far.x + R, y, -far.y - R, far.x - R, y, -far.y - R], [0, 1, 2, 0, 2, 3], { uv: [[0, 0, 1, 0, 1, 1, 0, 1], 2] }), make(true)); fm.renderOrder = 2; out.add(fm);
  return { group: out, mats: [mat, low, fm.material], maps: U };
}

function gantries(C) {
  const T = C.track, g = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: 0xb9bdc2, metalness: 0.5, roughness: 0.45 }), dark = new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.6 }); let lights = null;
  const face = ([ground, ink, words]) => canvasTexture(2048, 128, (c, w, h) => { c.fillStyle = ground; c.fillRect(0, 0, w, h); c.fillStyle = ink; c.font = '700 74px "Titillium Web", system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; const wide = c.measureText(words).width + 260, n = Math.max(1, Math.floor(w / wide)); for (let k = 0; k < n; k++) c.fillText(words, ((k + 0.5) * w) / n, h * 0.54); }, { wrap: false }), signs = (PLACE.gantries || [['#e10600', '#ffffff', `FORMULA 1   ${C.json.event.toUpperCase()}   2026`]]).map((look) => new THREE.MeshStandardMaterial({ map: face(look), roughness: 0.6 })); // a short name is printed several times across
  T.gantries.forEach((s, q) => {
    const sign = signs[q % signs.length];
    const i = Math.round(s / T.step) % T.n, [dl, dr] = [1, -1].map((sd) => { const d = toWall(T, i, sd, true), foot = pt(T, i, sd * (d + 0.9)); return d + (outsideLane(C.lane, foot[0], -foot[2]) < 0.4 ? 0.6 : 1.2); }), /* where the pit lane is right behind it the legs stand on the wall itself */ w = dl + dr, f = new THREE.Group(), a = pt(T, i, (dl - dr) / 2), H = 6.6; f.position.set(...a); f.rotation.y = T.hd[i]; // local +x forward, -z left
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.5, w), steel); beam.position.y = H + 0.75; const bw = Math.min(w - 1, 22), fr = new THREE.Mesh(new THREE.PlaneGeometry(bw, 1.35), sign); fr.position.set(-1.22, H + 0.75, 0); fr.rotation.y = -Math.PI / 2; const bk = fr.clone(); bk.position.x = 1.22; bk.rotation.y = Math.PI / 2; f.add(beam, fr, bk);
    for (const sd of [1, -1]) for (const x of [-0.9, 0.9]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.35, H + 0.6, 0.35), steel); p.position.set(x, H / 2 - 0.3, sd * (w / 2 - 0.3)); f.add(p); }
    if (q === 0) { // the start lights hang under the first gantry
      lights = []; const c0 = -(dl - dr) / 2; for (let k = 0; k < 5; k++) { const pod = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.5, 0.62), dark); pod.position.set(-1.0, H - 0.75, -c0 + (2 - k) * 0.95 * -1); f.add(pod); const mat = new THREE.MeshStandardMaterial({ color: 0x1a0503, emissive: 0xff1404, emissiveIntensity: 0 }); lights.push(mat); for (const y of [0.28, -0.28]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 20), mat); l.rotation.z = Math.PI / 2; l.position.set(-1.2, H - 0.75 + y, pod.position.z); f.add(l); } }
    }
    f.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); g.add(joined(f));
  });
  return { group: g, lights, mats: [steel, ...signs] };
}
function paintMarks(T) { // finish line, start line and grid boxes
  const g = new THREE.Group(), white = new THREE.MeshStandardMaterial({ color: 0xcfcfcd, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 });
  const quad = (s0, s1, d0, d1, mat, k = 1) => { const pos = [], uv = [], idx = [], n = Math.max(1, Math.ceil(Math.abs(d1 - d0) / 2)); for (let a = 0; a <= n; a++) for (const s of [s0, s1]) { const d = d0 + ((d1 - d0) * a) / n, p = T.posAt(s, d); pos.push(p.x, p.z + 0.006, -p.y); uv.push(((d - d0) / 1) * k, s === s0 ? 0 : 1); if (a && s === s1) { const b = a * 2; idx.push(b - 2, b, b - 1, b - 1, b, b + 1); } } const m = new THREE.Mesh(geometry(pos, idx, { uv: [uv, 2] }), mat); m.receiveShadow = true; g.add(m); };
  const chk = new THREE.MeshStandardMaterial({ map: canvasTexture(64, 64, (c) => { for (let a = 0; a < 2; a++) for (let b = 0; b < 4; b++) { c.fillStyle = (a + b) % 2 ? '#111' : '#e4e4e4'; c.fillRect(a * 32, b * 16, 32, 16); } }), roughness: 0.7, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }); white.side = THREE.DoubleSide;
  const w = (s) => { const i = Math.round(s / T.step) % T.n; return [T.wl[i] - 0.17, -T.wr[i] + 0.17]; }; quad(-0.5, 0.5, ...w(0), chk, 2); quad(T.startS, T.startS + 0.35, ...w(T.startS), white);
  for (let k = 0; k < 22; k++) { const s = T.slot.s - 8 * k, d = T.slot.side * (k % 2 ? -1 : 1) * 3.3; quad(s + 0.05, s + 0.2, d - 1.3, d + 1.3, white); for (const e of [-1.3, 1.18]) quad(s - 1.1, s + 0.05, d + e, d + e + 0.12, white); }
  return { group: joined(g), mats: [white, chk] };
}
function markerBoards(C) { // 150 / 100 / 50 boards before every big braking zone, on the outside of the corner
  const T = C.track, g = new THREE.Group(), v = T.speed, n = T.n, mats = {}, post = new THREE.MeshStandardMaterial({ color: 0x555a60 });
  for (const t of [150, 100, 50]) mats[t] = new THREE.MeshStandardMaterial({ map: canvasTexture(128, 160, (c, w, h) => { c.fillStyle = '#f2f2f0'; c.fillRect(0, 0, w, h); c.fillStyle = '#111'; c.font = '700 74px "Titillium Web", system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, w / 2, h / 2 + 4); }, { wrap: false }), roughness: 0.6 });
  const spots = []; if (!v) return { group: g, mats: [], spots };
  for (let i = 0; i < n; i++) { // slowest points, and where the car turns in before them
    let lo = true; for (let q = -25; q <= 25 && lo; q++) if (v[(i + q + n) % n] < v[i] || (q < 0 && v[(i + q + n) % n] === v[i])) lo = false; if (!lo) continue;
    let top = v[i], j = i; while (v[(j - 1 + n) % n] >= v[j] - 0.05 && i - j < 160) { j = (j - 1 + n) % n; top = Math.max(top, v[j]); if (j > i) break; } if (top - v[i] < 28) continue;
    let t = i; for (let q = 0; q < 60; q++) { const a = (i - q + n) % n; if (Math.abs(T.rl.k[a]) > 0.0045) t = a; else if (q > 8) break; } const side = -Math.sign(T.rl.k[i]); spots.push(t * T.step);
    for (const m of [150, 100, 50]) { const a = Math.round((t * T.step - m) / T.step + n) % n, d = Math.min(toWall(T, a, side, true) - 0.5, (side > 0 ? T.wl : T.wr)[a] + 5), p = pt(T, a, side * d), o = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.25, 1), post), face = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.25), mats[m]); b.position.y = 1.75; face.position.set(-0.031, 1.75, 0); face.rotation.y = -Math.PI / 2; const s = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.2, 0.07), post); s.position.y = 0.6; o.add(b, s, face); o.position.set(p[0], onBridge(C, a * T.step) ? p[1] : C.groundZ(p[0], -p[2]), p[2]); o.rotation.y = T.hd[a]; o.updateMatrix(); for (const m of [...o.children]) { m.applyMatrix4(o.matrix); m.castShadow = true; g.add(m); } }
  }
  return { group: joined(g), mats: [], spots };
}
// Masts beside the track, 31 m apart on average, on alternating sides where there is room, in the mix of heights a real circuit has.
const MAST = { every: 50, high: [19, 30], reach: 95 };
function floodlights(C, lines) {
  const { every, high, reach } = { ...MAST, ...PLACE.lamps }, r = rng(77), g = new THREE.Group(), clear = (x, y) => !C.lane || !C.lane.x.some((q, i) => (q - x) ** 2 + (C.lane.y[i] - y) ** 2 < (Math.max(C.lane.wl?.[i] || 4, C.lane.wr?.[i] || 4) + 1.2) ** 2);
  const stand = (p, H) => { const x = p.x + p.nx * 4, y = p.y + p.ny * 4, a = Math.atan2(-p.ny, -p.nx) + (r() - 0.5) * 0.24; return lamp({ x: x + 0.4 * Math.cos(a), y: y + 0.4 * Math.sin(a), z: p.z + H, aim: [Math.cos(a), Math.sin(a), -1 - 0.3 * r()], reach, foot: [x, y, p.z], H }); }, ok = (p) => !p.over && !p.roofed && clear(p.x + p.nx * 4, p.y + p.ny * 4);
  const own = []; if (!PLACE.trusses) for (const P of lines) { let next = 10; for (const p of P) if (p.s >= next && ok(p)) { next = p.s + every * (0.88 + 0.24 * r()); if (!own.some((q) => Math.hypot(p.x + p.nx * 4 - q.x, p.y + p.ny * 4 - q.y) < every * 0.45)) own.push(stand(p, high[0] + (high[1] - high[0]) * r())); } }
  C.lamps.push(...own); const all = lines.flat(), steel = new THREE.MeshStandardMaterial({ color: 0x8a8d92, metalness: 0.6, roughness: 0.5 });
  const face = canvasTexture(256, 96, (c, w, h) => { c.fillStyle = '#05060a'; c.fillRect(0, 0, w, h); for (let a = 0; a < 8; a++) for (let b = 0; b < 3; b++) { const g = c.createRadialGradient(a * 32 + 16, b * 32 + 16, 1, a * 32 + 16, b * 32 + 16, 14); g.addColorStop(0, '#fff'); g.addColorStop(0.55, '#dfe8ff'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(a * 32, b * 32, 32, 32); } }), glow = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffffff, emissiveMap: face, emissiveIntensity: 0, side: THREE.DoubleSide });
  return { group: g, glow,
    /** Once everything that carries lamps is built: masts where the road would stay dark, and all masts put up. */
    raise() {
      const near = (x, y, max, test) => { let best = null, d0 = max; for (const p of all) { const d = Math.hypot(p.x - x, p.y - y); if (d < d0 && test(p)) { best = p; d0 = d; } } return best; }, apart = (p, gap) => !C.lamps.some((l) => Math.hypot(l.x - p.x - p.nx * 4, l.y - p.y - p.ny * 4) < gap), H = PLACE.trusses ? 11 : high[0] + 3;
      const more = fillDark(C.lamps, C.track, (x, y, z) => { const p = near(x, y, 80, (q) => ok(q) && apart(q, 12)); if (p) return stand(p, H); const w = near(x, y, 60, (q) => !q.over && apart(q, 12)); return w ? { ...stand(w, 15), foot: null } : null; }); // under a stand's roof the lamps hang from its edge
      const M = [...own, ...more].filter((l) => l.foot), pole = new THREE.CylinderGeometry(0.16, 0.34, 1, 8); pole.translate(0, 0.5, 0); const rack = new THREE.BoxGeometry(4.2, 1.7, 0.35), head = new THREE.PlaneGeometry(4, 1.5, 1, 1); head.rotateX(0.35); head.translate(0, -0.05, 0.32); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), small = PLACE.trusses ? 0.45 : 1;
      if (M.length) for (const [geo, mat, top] of [[pole, steel, false], [rack, steel, true], [head, glow, true]]) { const mesh = new THREE.InstancedMesh(geo, mat, M.length); M.forEach((l, k) => { const s = top ? small * (0.72 + 0.28 * ((k * 7) % 5) / 4) : 1; mesh.setMatrixAt(k, m4.compose(new THREE.Vector3(l.foot[0], l.foot[2] + (top ? l.H : 0), -l.foot[1]), q.setFromAxisAngle(up, Math.atan2(l.aim[0], -l.aim[1])), new THREE.Vector3(s, top ? s : l.H, s))); }); mesh.frustumCulled = false; g.add(mesh); }
    } };
}

export function buildCircuit(C, base) {
  const T = C.track, g = new THREE.Group(), t = (f, srgb) => loadTexture(`${base}tex/${f}`, { srgb });
  const tex = { asphalt: t('asphalt_track_diff.webp', true), asphaltN: t('asphalt_track_nor.webp'), grass: t('aerial_grass_rock_diff_1k.jpg', true), gravel: t('sandy_gravel_02_diff_1k.jpg', true) };
  C.lamps = []; const lines = outlines(C), lamps = floodlights(C, lines), flood = { uNight: { value: 0 } }, road = roadMesh(C, tex), eL = edgeMesh(C, 1), eR = edgeMesh(C, -1), ground = groundMeshes(C, tex), fields = paintedFields(C, tex.asphalt), walls = barriers(C, lines), gan = gantries(C), marks = paintMarks(T), boards = markerBoards(C);
  wettable(road.material, 'road', '1.0', 'gLine', 'uGrain'); for (const m of [eL.material, eR.material]) wettable(m, 'edge'); for (const m of ground.mats) wettable(m, 'ground', '(1.0 - clamp(cl.r + cl.g, 0.0, 1.0)) * near_', '0.0', 'uGrain');
  if (fields) { wettable(fields.material, 'edge'); flooded(fields.material, flood, 0.35); g.add(fields); }
  for (const m of [road.material, eL.material, eR.material, ...walls.mats, ...marks.mats, ...gan.mats]) flooded(m, flood, 0.35); for (const m of ground.mats) flooded(m, flood, 0.1);
  g.add(ground.group, road, eL, eR, marks.group, walls.group, gan.group, boards.group, lamps.group, structures(C, flood));
  return { group: g, flood, masts: lamps.group, lampGlow: lamps.glow, raiseMasts: lamps.raise, startLights: gan.lights, corners: boards.spots, outlines: lines, panels: walls.panels, maps: ground.maps };
}

// The driving aid: a coloured line on the road, green where you can stay flat, red where you must brake.
export function racingLine(T) {
  const n = T.n, g = band(T, 0, n, (i) => [0.22, -0.22].map((e) => [T.line[i] + e, 0.02, T.speed[i]]), ['aV']), s = new Float32Array((n + 1) * 2); for (let k = 0; k < s.length; k++) s[k] = (k >> 1) * T.step; g.setAttribute('aS', new THREE.BufferAttribute(s, 1));
  const U = { uS: { value: 0 }, uV: { value: 0 }, uL: { value: T.length } }, mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -10, toneMapped: false,
    vertexShader: 'attribute float aV, aS; varying float vV, vS; void main() { vV = aV; vS = aS; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying float vV, vS; uniform float uS, uV, uL; void main() { float a = mod(vS - uS + uL, uL); if (a > 260.0) discard;
      float over = uV - vV; vec3 c = mix(vec3(0.05, 0.75, 0.2), vec3(0.95, 0.7, 0.03), smoothstep(-1.5, 2.5, over)); c = mix(c, vec3(0.95, 0.06, 0.03), smoothstep(3.0, 9.0, over));
      float dash = smoothstep(0.0, 0.08, fract(vS / 4.0)) * smoothstep(0.62, 0.54, fract(vS / 4.0)); gl_FragColor = vec4(c, 0.72 * dash * smoothstep(2.0, 9.0, a) * (1.0 - smoothstep(170.0, 260.0, a))); }` });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 1; m.userData.update = (s_, v) => { U.uS.value = s_; U.uV.value = v; }; return m;
}
