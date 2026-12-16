// The circuit itself: road, edge paint, kerbs, ground, barriers, fences, gantries, marker boards and floodlights.
import * as THREE from 'three';
import { W, NOISE, canvasTexture, loadTexture, geometry, patch, makeFloodMask, flooded } from './util.js';
import { PLACE } from './places.js';

const pt = (T, i, d, lift = 0) => { const k = (i + T.n) % T.n; return [T.x[k] - T.ty[k] * d, T.z[k] + lift, -(T.y[k] + T.tx[k] * d)]; };
// a band along the track between two lateral offsets; cols(i) lists [offset, lift, ...attribute values]
export function band(T, from, to, cols, names = []) {
  const pos = [], idx = [], uv = [], ex = names.map(() => []), m = cols(0).length;
  for (let i = from; i <= to; i++) {
    const c = cols((i + T.n) % T.n); for (const [d, lift, ...a] of c) { const p = pt(T, i, d, lift); pos.push(...p); uv.push(p[0] / 3, -p[2] / 3); a.forEach((v, k) => ex[k].push(...[v].flat())); }
    if (i > from) { const b = (i - from) * m, a = b - m; for (let q = 0; q < m - 1; q++) idx.push(a + q, a + q + 1, b + q, a + q + 1, b + q + 1, b + q); }
  }
  const n = pos.length / 3; return geometry(pos, idx, { uv: [uv, 2], ...Object.fromEntries(names.map((k, j) => [k, [ex[j], ex[j].length / n]])) });
}

function roadMesh(T, tex) {
  const g = band(T, 0, T.n, (i) => [T.wl[i], T.wl[i] / 2, 0, -T.wr[i] / 2, -T.wr[i]].map((d) => [d, 0, [d, T.wl[i], T.wr[i], T.line[i]]]), ['aRoad']);
  const s = new Float32Array(g.attributes.position.count); for (let k = 0; k < s.length; k++) s[k] = Math.floor(k / 5) * T.step; g.setAttribute('aS', new THREE.BufferAttribute(s, 1));
  const slow = new Float32Array(s.length); for (let k = 0; k < s.length; k++) { const i = Math.floor(k / 5) % T.n, a = T.speed[(i + T.n - 6) % T.n], b = T.speed[(i + 6) % T.n], c = (b * b - a * a) / (24 * T.step); slow[k] = c < 0 ? Math.min(1, -c / 30) : Math.min(0.75, (c / 11) * Math.max(0, 1 - T.speed[i] / 55)); } g.setAttribute('aSlow', new THREE.BufferAttribute(slow, 1)); // where tyres work hardest: braking zones and corner exits
  const mat = new THREE.MeshStandardMaterial({ map: tex.asphalt, normalMap: tex.asphaltN, normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.86 });
  patch(mat, 'road', {
    vertHead: 'attribute vec4 aRoad; attribute float aS, aSlow; varying vec4 vRoad; varying float vS, vSlow;', vert: { begin_vertex: '@\nvRoad = aRoad; vS = aS; vSlow = aSlow;' },
    fragHead: `varying vec4 vRoad; varying float vS, vSlow; float gRub; float gPaint; ${NOISE}`,
    frag: {
      map_fragment: `
        float d = vRoad.x, q = (d - vRoad.w) / 1.9, aa = fwidth(d) + 0.004;
        vec3 scan = texture2D(map, vMapUv).rgb, scan2 = texture2D(map, vMapUv.yx * 0.37 + 0.21).rgb; // two scales hide the repeat
        float mean = dot(textureLod(map, vec2(0.5), 11.0).rgb, vec3(0.333)), grain = clamp(dot(scan * 0.6 + scan2 * 0.4, vec3(0.333)) / mean, 0.35, 2.4);
        float macro = 0.82 + 0.2 * nNoise(vec2(vS * 0.02, d * 0.25)) + 0.14 * nNoise(vMapUv * 0.9);
        float streak = 0.7 + 0.3 * nNoise(vec2(vS * 0.05, d * 5.0)) ;
        gRub = exp(-q * q) * streak * (0.75 + 0.4 * vSlow);
        float o = d - vRoad.w, tl = 0.0; for (int i = 0; i < 4; i++) { float fi = float(i), sh = (nNoise(vec2(vS * 0.013 + fi * 7.3, fi * 3.1)) - 0.5) * 2.6, on = smoothstep(0.5, 0.75, nNoise(vec2(vS * 0.028 + fi * 19.0, fi * 5.7))); float w = 0.13 + 0.05 * fi * 0.5; tl += on * (smoothstep(w + aa, w - aa, abs(o - sh - 0.78)) + smoothstep(w + aa, w - aa, abs(o - sh + 0.78))); } // pairs of black lines left by locked and spinning tyres
        float lines = min(1.0, tl * 0.55) * vSlow * (0.55 + 0.45 * nNoise(vec2(vS * 1.3, d * 9.0))); float wide = exp(-q * q * 0.16) * 0.35 * streak; // the racing line, and a broader grey band round it
        float alb = 0.092 * mix(1.0, grain, 0.5) * macro * (1.0 - 0.5 * gRub) * (1.0 - wide) * (1.0 - 0.6 * lines); alb *= 1.12;
        float seam = smoothstep(0.03 + aa, 0.02, abs(d + 0.6)) * 0.1; alb *= 1.0 - seam; // where two strips of asphalt meet
        vec3 col = vec3(alb, alb * 0.995, alb * 0.985);
        float e = d > 0.0 ? vRoad.y - d : vRoad.z + d; gPaint = smoothstep(0.02 - aa, 0.02 + aa, e) * smoothstep(0.17 + aa, 0.17 - aa, e); // white edge line
        col = mix(col, vec3(0.62) * (0.8 + 0.2 * grain), gPaint * 0.93); diffuseColor.rgb = col;`,
      roughnessmap_fragment: 'float roughnessFactor = roughness - 0.2 * gRub - 0.25 * gPaint;',
    },
  });
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.frustumCulled = false; return m;
}

// Everything between the white line and the run-off: kerbs where the photo shows them, painted edge strip elsewhere.
function edgeMesh(T, side, paint) {
  const w = side > 0 ? T.wl : T.wr, k = side > 0 ? T.kerbL : T.kerbR, V = paint.vergeWidth;
  const turf = new Uint8Array(T.n); for (const [q, from, to] of paint.turf || []) if (q === side) for (let i = 0; i < T.n; i++) if (((i * T.step - from) % T.length + T.length) % T.length <= to - from) turf[i] = 1;
  const at = (i) => { // the kerb (nothing where there is none), then the painted or turf strip behind it. aEdge: metres from the line, strip width, 1 kerb / 0 paint / 2 turf
    const kw = k[i] > 0.5 ? k[i] : 0, a = w[i], h = kw ? 0.055 : 0.012, end = Math.max(V, kw + 0.12), z = turf[i] ? 2 : 0;
    const c = [[a, 0.002, [0, kw, 1]], [a + kw * 0.25, kw ? h * 0.5 : 0.004, [kw * 0.25, kw, 1]], [a + kw, kw ? h : 0.005, [kw, kw, 1]], [a + kw, kw ? h : 0.005, [kw, end, z]], [a + kw + 0.1, 0.012, [kw + 0.1, end, z]], [a + end, 0.01, [end, end, z]], [a + end + 0.1, -0.06, [end + 0.1, end, z]]].map(([d, l, v]) => [side * d, l, v]); return side > 0 ? c.reverse() : c;
  };
  const g = band(T, 0, T.n, at, ['aEdge']), s = new Float32Array(g.attributes.position.count); for (let q = 0; q < s.length; q++) s[q] = Math.floor(q / 7) * T.step; g.setAttribute('aS', new THREE.BufferAttribute(s, 1));
  const c = (h) => new THREE.Color(h), mat = new THREE.MeshStandardMaterial({ map: null, roughness: 0.62, side: THREE.DoubleSide });
  patch(mat, 'edge', {
    uniforms: { uK1: { value: c(paint.kerb[0]) }, uK2: { value: c(paint.kerb[1]) }, uK3: { value: c(paint.kerb[2] || paint.kerb[0]) }, uTurf: { value: c('#2f6b45') }, uV1: { value: c(paint.verge[0]) }, uV2: { value: c(paint.verge[1]) }, uBlock: { value: paint.block } },
    vertHead: 'attribute vec3 aEdge; attribute float aS; varying vec3 vEdge; varying float vS; varying vec2 vP;', vert: { begin_vertex: '@\nvEdge = aEdge; vS = aS; vP = position.xz;' },
    fragHead: `varying vec3 vEdge; varying float vS; varying vec2 vP; uniform vec3 uK1, uK2, uK3, uV1, uV2, uTurf; uniform float uBlock; float gRidge, gWear; ${NOISE}`,
    frag: { map_fragment: `
      float aq = fwidth(vEdge.x) + 0.004, as = fwidth(vS) / uBlock, ph = fract(vS / (2.0 * uBlock)) * 2.0;
      float st = smoothstep(-as, as, ph - 0.0) * (1.0 - smoothstep(1.0 - as, 1.0 + as, ph)) + smoothstep(2.0 - as, 2.0 + as, ph); st = mix(st, 0.5, clamp(as * 1.2 - 0.3, 0.0, 1.0));
      vec3 kerb = mix(uK2, fract(vS / (4.0 * uBlock)) < 0.5 ? uK1 : uK3, st), verge = mix(uV1, uV2, smoothstep(vEdge.y - 0.2 - aq, vEdge.y - 0.2 + aq, vEdge.x));
      float wear = 0.72 + 0.28 * nNoise(vP * 1.7) - 0.22 * smoothstep(0.55, 0.9, nNoise(vec2(vS * 0.11, vEdge.x * 2.2))) ; // tyre marks and dirt
      float fine = 1.0 - smoothstep(0.1, 0.5, fwidth(vS) * 4.0), ridge = fract(vS / 0.35), grit = nNoise(vP * 38.0) * fine;
      gRidge = step(0.5, vEdge.z) * step(vEdge.z, 1.5) * fine * smoothstep(0.08, 0.3, vEdge.x); wear *= mix(1.0, 0.72 + 0.4 * smoothstep(0.0, 0.22, ridge), gRidge) * (0.93 + 0.14 * grit); gWear = wear;
      float isK = step(0.5, vEdge.z) * step(vEdge.z, 1.5), isT = step(1.5, vEdge.z); verge = mix(verge, uTurf * (0.75 + 0.4 * grit), isT); diffuseColor.rgb = mix(verge, kerb, isK) * wear * 0.9;`,
      roughnessmap_fragment: 'float roughnessFactor = clamp(roughness + (0.9 - gWear) * 0.6, 0.35, 0.95);',
      normal_fragment_maps: `@
      { vec3 along_ = normalize(dFdx(vViewPosition) * dFdy(vS) - dFdy(vViewPosition) * dFdx(vS) + 1e-6); normal = normalize(normal + along_ * gRidge * 0.45 * (fract(vS / 0.35) < 0.22 ? 1.0 : -0.25)); } // sawtooth ridges across the kerb` },
  });
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = false; m.frustumCulled = false; return m;
}

function groundMeshes(C, tex) {
  const { json, heights } = C, t = json.terrain, g = json.ground, far = C.scenery.far, out = new THREE.Group(), n = g.w * g.h, px = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { const s = C.surf[i]; px[i * 4] = s === 2 ? 255 : 0; px[i * 4 + 1] = s === 3 ? 255 : 0; px[i * 4 + 2] = s === 0 ? 255 : 0; px[i * 4 + 3] = C.roadDist[i]; }
  const cls = new THREE.DataTexture(px, g.w, g.h, THREE.RGBAFormat); cls.magFilter = cls.minFilter = THREE.LinearFilter; cls.needsUpdate = true;
  const U = { uCls: { value: cls }, uSat: { value: loadTexture(C.dir + 'sat.jpg', { srgb: true, wrap: false }) }, uFar: { value: loadTexture(C.dir + 'far.jpg', { srgb: true, wrap: false }) }, uWater: { value: loadTexture(C.dir + 'water.png', { wrap: false }) }, uGrass: { value: tex.grass }, uGravel: { value: tex.gravel },
    uBox: { value: new THREE.Vector4(g.x0, g.y0, g.w * g.g, g.h * g.g) }, uFarBox: { value: new THREE.Vector3(far.x, far.y, far.r) }, uHole: { value: new THREE.Vector4(t.x0, t.y0, t.x0 + (t.w - 1) * t.g, t.y0 + (t.h - 1) * t.g) } };
  const make = (isFar) => patch(new THREE.MeshStandardMaterial({ map: tex.asphalt, normalMap: isFar ? null : tex.asphaltN, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.95, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 8 }), 'ground' + isFar, {
    uniforms: U, vertHead: 'varying vec2 vG;', vert: { begin_vertex: '@\nvG = vec2(position.x, -position.z);' },
    fragHead: `varying vec2 vG; uniform sampler2D uCls, uSat, uFar, uWater, uGrass, uGravel; uniform vec4 uBox, uHole; uniform vec3 uFarBox; float gSea; ${NOISE}
      float lum(vec3 c) { return dot(c, vec3(0.333)); }
      float det(sampler2D t, vec2 u) { return lum(texture2D(t, u).rgb * 0.6 + texture2D(t, u.yx * 0.31 + 0.4).rgb * 0.4) / max(lum(textureLod(t, vec2(0.5), 11.0).rgb), 0.001); }`,
    frag: {
      map_fragment: `
        vec2 u = (vG - uBox.xy) / uBox.zw, uf = (vG - uFarBox.xy) / (2.0 * uFarBox.z) + 0.5; vec2 b = min(u, 1.0 - u); float near_ = smoothstep(0.0, 0.015, min(b.x, b.y * 1.9));
        vec4 cl = texture2D(uCls, u); if (near_ > 0.0 && (cl.a - 0.502) * 15.94 < 0.5) discard;
        ${isFar ? 'if (vG.x > uHole.x && vG.y > uHole.y && vG.x < uHole.z && vG.y < uHole.w) discard;' : 'if (near_ > 0.0 && texture2D(uWater, u).r > 0.5) discard;'}
        float edge = max(abs(uf.x - 0.5), abs(uf.y - 0.5)); vec3 fp = mix(texture2D(uFar, uf).rgb, vec3(0.06, 0.075, 0.08), smoothstep(0.44, 0.5, edge));
        vec3 photo = mix(fp, texture2D(uSat, u).rgb, near_); gSea = smoothstep(0.02, 0.006, photo.r) * step(photo.r * 1.4, photo.g) * (1.0 - near_);
        float dist = length(vViewPosition), k = 1.0 - smoothstep(40.0, 220.0, dist), close_ = (1.0 - smoothstep(12.0, 75.0, dist)) * near_; cl *= near_;
        vec3 broad = texture2D(uSat, u, 4.5).rgb; photo = mix(photo, broad, 0.72 * close_); // a satellite pixel is a blur from the driver's seat: up close keep only its broad colour and let the scans do the detail
        photo = mix(photo, vec3(lum(photo)), 0.18) * 0.72 + 0.006; // the photo is punchier than real ground
        float hard = det(map, vG / 3.0), gr = det(uGrass, vG / 2.4), gv = det(uGravel, vG / 2.0), other = 1.0 - clamp(cl.r + cl.g, 0.0, 1.0);
        float dt = hard * 0.55 * other + 0.45 * other + cl.r * gr + cl.g * gv;
        vec3 c = photo; c = mix(c, vec3(0.052, 0.084, 0.024) * (0.72 + 0.35 * nNoise(vG * 0.05) + 0.3 * nNoise(vG * 0.7)) * (0.8 + 0.4 * smoothstep(-0.2, 0.2, sin(vG.x * 0.52 + vG.y * 0.31))), cl.r * mix(0.35, 0.8, k)); // watered, mown turf
        float hardL = lum(c), lift = sqrt(hardL * hardL + 0.0036); float blu = smoothstep(1.18, 1.5, photo.b / max(photo.r, 0.004)) * other * near_ * ${PLACE.bluePaint ? '1.0' : '0.0'}; c = mix(c, (c + 0.35 * (vec3(lum(c)) - c)) * lift / max(hardL, 0.003), other * near_ * (1.0 - blu)); c = mix(c, mix(vec3(0.035, 0.12, 0.30), c, 0.25), blu * 0.8);
        ${PLACE.warmPaint ? `vec3 raw = mix(texture2D(uSat, u).rgb, texture2D(uSat, u, 1.5).rgb, close_); float warm = (1.0 - smoothstep(0.42, 0.62, raw.b / max(raw.r, 0.004))) * smoothstep(0.22, 0.4, raw.r) * other * near_; c = mix(c, mix(vec3(0.40, 0.035, 0.028), vec3(0.62, 0.43, 0.045), smoothstep(0.42, 0.62, raw.g / max(raw.r, 0.004))), warm * 0.85);` : ''} // the photo's shadows and fresh asphalt come out black; real asphalt never is
        diffuseColor.rgb = c * mix(1.0, clamp(dt, 0.3, 2.2), k) * (0.9 + 0.2 * nNoise(vG * 0.09));`,
      roughnessmap_fragment: 'float roughnessFactor = mix(roughness, 0.18, gSea);',
    },
  });
  const mat = make(false), CH = 48;
  for (let a = 0; a < t.w - 1; a += CH) for (let b = 0; b < t.h - 1; b += CH) {
    const w = Math.min(CH, t.w - 1 - a) + 1, h = Math.min(CH, t.h - 1 - b) + 1, pos = new Float32Array(w * h * 3), uv = new Float32Array(w * h * 2), nor = new Float32Array(w * h * 3), idx = [], H = (i, j) => heights[Math.min(t.h - 1, Math.max(0, j)) * t.w + Math.min(t.w - 1, Math.max(0, i))] / 100;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i, x = t.x0 + (a + i) * t.g, y = t.y0 + (b + j) * t.g, A = a + i, B = b + j; pos.set([x, H(A, B), -y], k * 3); uv.set([x / 3, y / 3], k * 2); const dx = (H(A + 1, B) - H(A - 1, B)) / (2 * t.g), dy = (H(A, B + 1) - H(A, B - 1)) / (2 * t.g), l = Math.hypot(dx, dy, 1); nor.set([-dx / l, 1 / l, dy / l], k * 3); if (i < w - 1 && j < h - 1) idx.push(k, k + 1, k + w + 1, k, k + w + 1, k + w); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); q.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); q.setIndex(idx); const m = new THREE.Mesh(q, mat); m.receiveShadow = true; out.add(m);
  }
  const R = 11000, y = json.farZ - 0.3, fm = new THREE.Mesh(geometry([far.x - R, y, -far.y + R, far.x + R, y, -far.y + R, far.x + R, y, -far.y - R, far.x - R, y, -far.y - R], [0, 1, 2, 0, 2, 3], { uv: [[0, 0, 1, 0, 1, 1, 0, 1], 2] }), make(true)); out.add(fm);
  return { group: out, mats: [mat, fm.material] };
}

const BOARDS = [['#ffffff', '#00843d', 'aramco'], ['#ffd100', '#111', 'PIRELLI'], ['#00573f', '#c9a84c', 'ROLEX'], ['#0d1b3d', '#fff', 'crypto.com'], ['#bd8b4a', '#fff', 'ETIHAD'], ['#ffcc00', '#d40511', 'DHL'], ['#205527', '#fff', 'Heineken'], ['#e2231a', '#fff', 'Lenovo'], ['#232f3e', '#ff9900', 'aws'], ['#e10600', '#fff', 'F1']];
function boardTexture() {
  return canvasTexture(8192, 164, (g, w, h) => BOARDS.forEach(([bg, fg, text], k) => { const b = w / BOARDS.length; g.fillStyle = bg; g.fillRect(k * b, 0, b, h); g.fillStyle = fg; g.font = `700 ${h * 0.56}px "Titillium Web", system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, k * b + b / 2, h * 0.54); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(k * b, 0, 3, h); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(k * b, h - 8, b, 8); }));
}
// barrier outlines from the track data, every 2 m, with the direction away from the track
function outlines(C) {
  const T = C.track, o = {}; return C.json.walls.map((w) => {
    const P = []; let carry = 0; for (let i = 0; i + 3 < w.length; i += 2) { const dx = w[i + 2] - w[i], dy = w[i + 3] - w[i + 1], l = Math.hypot(dx, dy); let u = carry; for (; u < l; u += 2) P.push({ x: w[i] + (dx * u) / l, y: w[i + 1] + (dy * u) / l }); carry = u - l; }
    let s = 0; P.forEach((p, k) => { T.wall(p.x, p.y, o); p.nx = -o.nx; p.ny = -o.ny; p.z = C.groundZ(p.x, p.y); p.i = T.nearest(p.x, p.y); if (k) s += Math.hypot(p.x - P[k - 1].x, p.y - P[k - 1].y); p.s = s; const d = -(p.x - T.x[p.i]) * T.ty[p.i] + (p.y - T.y[p.i]) * T.tx[p.i]; p.gap = Math.abs(d) - (d > 0 ? T.wl : T.wr)[p.i]; p.side = Math.sign(d); p.cut = cutByLane(C.lane, p); });
    for (let pass = 0; pass < 2; pass++) P.forEach((p, k) => { const a = P[(k + P.length - 1) % P.length], b = P[(k + 1) % P.length], x = a.nx + 2 * p.nx + b.nx, y = a.ny + 2 * p.ny + b.ny, l = Math.hypot(x, y) || 1; p.nx = x / l; p.ny = y / l; }); return P;
  });
}
const FH = 1.05, TH = 0.4;
// true where the pit lane passes through the track's barrier
function cutByLane(L, p) {
  for (const [a, b] of L.cover[1] < L.cover[0] ? [[Math.max(0, L.enter - 30), Math.min(L.n - 1, L.leave + 20)]] : [[L.enter - 30, L.enter + 22], [L.leave - 30, L.leave + 20]]) for (let i = a; i <= b; i++) { const dx = p.x - L.x[i], dy = p.y - L.y[i], al = dx * L.tx[i] + dy * L.ty[i]; if (Math.abs(al) > 0.8) continue; const d = -dx * L.ty[i] + dy * L.tx[i]; if (d < L.wl[i] - 0.1 && d > -L.wr[i] + 0.1) return true; }
  return false;
}
function barriers(C, lines) {
  const g = new THREE.Group(), cap = [], capI = [], posts = [], boards = new THREE.MeshStandardMaterial({ map: boardTexture(), roughness: 0.55, side: THREE.DoubleSide }), conc = new THREE.MeshStandardMaterial({ color: 0x9b9c98, roughness: 0.9, side: THREE.DoubleSide });
  patch(boards, 'boards', { frag: { map_fragment: 'diffuseColor *= texture2D(map, gl_FrontFacing ? vMapUv : vec2(-vMapUv.x, vMapUv.y));' } });
  const fenceTex = canvasTexture(128, 128, (c, s) => { c.clearRect(0, 0, s, s); c.strokeStyle = 'rgba(178,184,190,.8)'; c.lineWidth = 1.6; for (let k = 0; k <= s; k += 16) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k, s); c.moveTo(0, k); c.lineTo(s, k); c.stroke(); } });
  const fence = new THREE.MeshStandardMaterial({ map: fenceTex, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide, metalness: 0.5, roughness: 0.5 });
  for (const P of lines) {
    const n = P.length, clockwise = (() => { const a = P[0], b = P[1]; return (b.x - a.x) * a.ny - (b.y - a.y) * a.nx; })() > 0; // which way text runs, seen from the track
    const F = [], U = [], I = [], N = [], NU = [], NI = []; const total = P[n - 1].s + 2, rep = Math.max(1, Math.round(total / 50));
    for (let k = 0; k <= n; k++) {
      const p = P[k % n], solid = k && !p.cut && !P[(k - 1) % n].cut, s = k === n ? total : p.s, u = ((clockwise ? -1 : 1) * s * rep) / total, b = F.length / 3; F.push(p.x, p.z - 0.1, -p.y, p.x, p.z + FH, -p.y); U.push(u, 0, u, 1); if (solid) I.push(b - 2, b, b - 1, b - 1, b, b + 1);
      const ox = p.x + p.nx * TH, oy = p.y + p.ny * TH, c = cap.length / 3; cap.push(p.x, p.z + FH, -p.y, ox, p.z + FH, -oy, ox, p.z - 0.2, -oy); if (solid) for (const q of [0, 1]) capI.push(c - 3 + q, c + q, c - 2 + q, c - 2 + q, c + q, c + 1 + q);
      const open = p.gap > 1 && !(p.gap < 3.2 && p.side < 0 && (p.i * C.track.step > C.track.length - 200 || p.i * C.track.step < 360)), fx = p.x + p.nx * 0.25, fy = p.y + p.ny * 0.25, e = N.length / 3; N.push(fx, p.z + FH, -fy, fx, p.z + FH + 2.6, -fy, fx - p.nx * 0.7, p.z + FH + 3.2, -(fy - p.ny * 0.7)); NU.push(s / 1.2, 0, s / 1.2, 2.2, s / 1.2, 3); // no fence on the pit wall
      if (solid && open) for (const q of [0, 1]) NI.push(e - 3 + q, e + q, e - 2 + q, e - 2 + q, e + q, e + 1 + q); if (open && !p.cut && k % 2 === 0) posts.push([fx, p.z + FH, -fy, Math.atan2(-p.ny, p.nx)]);
    }
    const m = new THREE.Mesh(geometry(F, I, { uv: [U, 2] }), boards); m.receiveShadow = true; m.castShadow = true; g.add(m); const f = new THREE.Mesh(geometry(N, NI, { uv: [NU, 2] }), fence); f.renderOrder = 2; g.add(f);
  }
  const cm = new THREE.Mesh(geometry(cap, capI), conc); cm.receiveShadow = true; g.add(cm);
  const pg = new THREE.BoxGeometry(0.08, 2.65, 0.08); pg.translate(0, 1.3, 0); const pm = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ color: 0x777c82, metalness: 0.6, roughness: 0.5 }), posts.length), M = new THREE.Matrix4(); posts.forEach(([x, y, z], k) => pm.setMatrixAt(k, M.makeTranslation(x, y, z))); g.add(pm);
  return { group: g, mats: [boards, conc, fence] };
}

function toWall(T, i, side) { const o = {}; for (let d = (side > 0 ? T.wl : T.wr)[i]; d < 45; d += 0.5) { const p = pt(T, i, side * d); T.wall(p[0], -p[2], o); if (o.d < 0.2) return d; } return 20; }
function gantries(C) {
  const T = C.track, g = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: 0xb9bdc2, metalness: 0.5, roughness: 0.45 }), dark = new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.6 }); let lights = null;
  const face = canvasTexture(2048, 128, (c, w, h) => { c.fillStyle = '#e10600'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '700 74px "Titillium Web", system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`FORMULA 1   ${C.json.event.toUpperCase()}   2026`, w / 2, h * 0.54); }, { wrap: false }), sign = new THREE.MeshStandardMaterial({ map: face, roughness: 0.6 });
  T.gantries.forEach((s, q) => {
    const i = Math.round(s / T.step) % T.n, dl = toWall(T, i, 1) + 1.2, dr = toWall(T, i, -1) + 1.2, w = dl + dr, f = new THREE.Group(), a = pt(T, i, (dl - dr) / 2), H = 6.6; f.position.set(...a); f.rotation.y = T.hd[i]; // local +x forward, -z left
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.5, w), steel); beam.position.y = H + 0.75; const bw = Math.min(w - 1, 22), fr = new THREE.Mesh(new THREE.PlaneGeometry(bw, 1.35), sign); fr.position.set(-1.22, H + 0.75, 0); fr.rotation.y = -Math.PI / 2; const bk = fr.clone(); bk.position.x = 1.22; bk.rotation.y = Math.PI / 2; f.add(beam, fr, bk);
    for (const sd of [1, -1]) for (const x of [-0.9, 0.9]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.35, H + 0.6, 0.35), steel); p.position.set(x, H / 2 - 0.3, sd * (w / 2 - 0.3)); f.add(p); }
    if (q === 0) { // the start lights hang under the first gantry
      lights = []; const c0 = -(dl - dr) / 2; for (let k = 0; k < 5; k++) { const pod = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.5, 0.62), dark); pod.position.set(-1.0, H - 0.75, -c0 + (2 - k) * 0.95 * -1); f.add(pod); const mat = new THREE.MeshStandardMaterial({ color: 0x1a0503, emissive: 0xff1404, emissiveIntensity: 0 }); lights.push(mat); for (const y of [0.28, -0.28]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 20), mat); l.rotation.z = Math.PI / 2; l.position.set(-1.2, H - 0.75 + y, pod.position.z); f.add(l); } }
    }
    f.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); g.add(f);
  });
  return { group: g, lights, mats: [steel, sign] };
}
function paintMarks(T) { // finish line, start line and grid boxes
  const g = new THREE.Group(), white = new THREE.MeshStandardMaterial({ color: 0xcfcfcd, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 });
  const quad = (s0, s1, d0, d1, mat, k = 1) => { const pos = [], uv = [], idx = [], n = Math.max(1, Math.ceil(Math.abs(d1 - d0) / 2)); for (let a = 0; a <= n; a++) for (const s of [s0, s1]) { const d = d0 + ((d1 - d0) * a) / n, p = T.posAt(s, d); pos.push(p.x, p.z + 0.006, -p.y); uv.push(((d - d0) / 1) * k, s === s0 ? 0 : 1); if (a && s === s1) { const b = a * 2; idx.push(b - 2, b, b - 1, b - 1, b, b + 1); } } const m = new THREE.Mesh(geometry(pos, idx, { uv: [uv, 2] }), mat); m.receiveShadow = true; g.add(m); };
  const chk = new THREE.MeshStandardMaterial({ map: canvasTexture(64, 64, (c) => { for (let a = 0; a < 2; a++) for (let b = 0; b < 4; b++) { c.fillStyle = (a + b) % 2 ? '#111' : '#e4e4e4'; c.fillRect(a * 32, b * 16, 32, 16); } }), roughness: 0.7, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }); white.side = THREE.DoubleSide;
  const w = (s) => { const i = Math.round(s / T.step) % T.n; return [T.wl[i] - 0.17, -T.wr[i] + 0.17]; }; quad(-0.5, 0.5, ...w(0), chk, 2); quad(T.startS, T.startS + 0.35, ...w(T.startS), white);
  for (let k = 0; k < 22; k++) { const s = T.slot.s - 8 * k, d = T.slot.side * (k % 2 ? -1 : 1) * 3.3; quad(s + 0.05, s + 0.2, d - 1.3, d + 1.3, white); for (const e of [-1.3, 1.18]) quad(s - 1.1, s + 0.05, d + e, d + e + 0.12, white); }
  return { group: g, mats: [white, chk] };
}
function markerBoards(C) { // 150 / 100 / 50 boards before every big braking zone, on the outside of the corner
  const T = C.track, g = new THREE.Group(), v = T.speed, n = T.n, mats = {}, post = new THREE.MeshStandardMaterial({ color: 0x555a60 });
  for (const t of [150, 100, 50]) mats[t] = new THREE.MeshStandardMaterial({ map: canvasTexture(128, 160, (c, w, h) => { c.fillStyle = '#f2f2f0'; c.fillRect(0, 0, w, h); c.fillStyle = '#111'; c.font = '700 74px "Titillium Web", system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, w / 2, h / 2 + 4); }, { wrap: false }), roughness: 0.6 });
  const spots = []; if (!v) return { group: g, mats: [], spots };
  for (let i = 0; i < n; i++) { // slowest points, and where the car turns in before them
    let lo = true; for (let q = -25; q <= 25 && lo; q++) if (v[(i + q + n) % n] < v[i] || (q < 0 && v[(i + q + n) % n] === v[i])) lo = false; if (!lo) continue;
    let top = v[i], j = i; while (v[(j - 1 + n) % n] >= v[j] - 0.05 && i - j < 160) { j = (j - 1 + n) % n; top = Math.max(top, v[j]); if (j > i) break; } if (top - v[i] < 28) continue;
    let t = i; for (let q = 0; q < 60; q++) { const a = (i - q + n) % n; if (Math.abs(T.rl.k[a]) > 0.0045) t = a; else if (q > 8) break; } const side = -Math.sign(T.rl.k[i]); spots.push(t * T.step);
    for (const m of [150, 100, 50]) { const a = Math.round((t * T.step - m) / T.step + n) % n, d = Math.min(toWall(T, a, side) - 0.5, (side > 0 ? T.wl : T.wr)[a] + 5), p = pt(T, a, side * d), o = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.25, 1), [post, mats[m], post, post, post, post]); b.position.y = 1.75; const s = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.2, 0.07), post); s.position.y = 0.6; o.add(b, s); o.position.set(p[0], C.groundZ(p[0], -p[2]), p[2]); o.rotation.y = T.hd[a]; o.traverse((q) => { q.castShadow = true; }); g.add(o); }
  }
  return { group: g, mats: [], spots };
}
function floodlights(C, lines) {
  const spots = []; for (const P of lines) { let next = 10; for (const p of P) if (p.s >= next) { next += 62; spots.push({ x: p.x + p.nx * 4, z: -(p.y + p.ny * 4), y: p.z, yaw: Math.atan2(-p.nx, p.ny) }); } }
  const keep = spots.filter((p, k) => !spots.some((q, j) => j < k && Math.hypot(p.x - q.x, p.z - q.z) < 30)).filter((p) => !C.lane || !C.lane.x.some((x, i) => (x - p.x) ** 2 + (C.lane.y[i] + p.z) ** 2 < (Math.max(C.lane.wl?.[i] || 4, C.lane.wr?.[i] || 4) + 1.2) ** 2)), H = 26, pole = new THREE.CylinderGeometry(0.16, 0.34, H, 8); pole.translate(0, H / 2, 0); const rack = new THREE.BoxGeometry(4.2, 1.7, 0.35); rack.translate(0, H, 0); const head = new THREE.PlaneGeometry(4, 1.5, 1, 1); head.rotateX(0.35); head.translate(0, H - 0.05, 0.32);
  const lamps = canvasTexture(256, 96, (c, w, h) => { c.fillStyle = '#05060a'; c.fillRect(0, 0, w, h); for (let a = 0; a < 8; a++) for (let b = 0; b < 3; b++) { const g = c.createRadialGradient(a * 32 + 16, b * 32 + 16, 1, a * 32 + 16, b * 32 + 16, 14); g.addColorStop(0, '#fff'); g.addColorStop(0.55, '#dfe8ff'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(a * 32, b * 32, 32, 32); } });
  const steel = new THREE.MeshStandardMaterial({ color: 0x8a8d92, metalness: 0.6, roughness: 0.5 }), glow = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffffff, emissiveMap: lamps, emissiveIntensity: 0, side: THREE.DoubleSide }), g = new THREE.Group(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  for (const [geo, mat] of [[pole, steel], [rack, steel], [head, glow]]) { const m = new THREE.InstancedMesh(geo, mat, keep.length); keep.forEach((p, k) => m.setMatrixAt(k, M.compose(new THREE.Vector3(p.x, p.y, p.z), q.setFromAxisAngle(up, p.yaw), one))); m.frustumCulled = false; g.add(m); }
  return { group: g, glow, spots: keep };
}

export function buildCircuit(C, base) {
  const T = C.track, g = new THREE.Group(), t = (f, srgb) => loadTexture(`${base}tex/${f}.jpg`, { srgb });
  const tex = { asphalt: t('asphalt_track_diff', true), asphaltN: t('asphalt_track_nor'), grass: t('aerial_grass_rock_diff_1k', true), gravel: t('sandy_gravel_02_diff_1k', true) };
  const lines = outlines(C), lamps = floodlights(C, lines), flood = makeFloodMask(T, lamps.spots), road = roadMesh(T, tex), eL = edgeMesh(T, 1, C.scenery.paint), eR = edgeMesh(T, -1, C.scenery.paint), ground = groundMeshes(C, tex), walls = barriers(C, lines), gan = gantries(C), marks = paintMarks(T), boards = markerBoards(C);
  for (const m of [road.material, eL.material, eR.material, ...walls.mats, ...marks.mats, ...gan.mats]) flooded(m, flood, 0.35); for (const m of ground.mats) flooded(m, flood, 0.1);
  g.add(ground.group, road, eL, eR, marks.group, walls.group, gan.group, boards.group, lamps.group);
  return { group: g, flood, masts: lamps.group, lampGlow: lamps.glow, poles: lamps.spots, startLights: gan.lights, corners: boards.spots, outlines: lines };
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
