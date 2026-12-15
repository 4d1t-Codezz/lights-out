// Builds the circuit from the centre line in race.json: asphalt, lines, kerbs, run-off, walls, fences,
// pit lane, floodlights and ground. Data coords (x, y ground, z up) map to three.js as (x, z, -y).
import * as THREE from 'three';

export const W = (x, y, z = 0) => new THREE.Vector3(x, z, -y);

export function canvasTexture(size, draw, repeat = [1, 1]) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// A strip that follows the centre line between two lateral offsets, at a height offset.
export function strip(tm, stations, left, right, opts = {}) {
  // Keep the winding facing up whichever way round the two offsets were given.
  if (left(stations[0]) < right(stations[0])) [left, right] = [right, left];
  const pos = [], uv = [], idx = [];
  const { lift = 0, vScale = 0.1 } = opts;
  let v = 0;
  stations.forEach((i, k) => {
    const nx = -tm.ty[i], ny = tm.tx[i], L = left(i), R = right(i), z = tm.z[i] + lift;
    pos.push(tm.x[i] + nx * L, z, -(tm.y[i] + ny * L), tm.x[i] + nx * R, z, -(tm.y[i] + ny * R));
    if (k > 0) v += tm.seg[stations[k - 1]] * vScale;
    uv.push(0, v, 1, v);
    if (k > 0) { const a = (k - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// Vertical wall along a lateral offset, from lift to lift + h.
function wall(tm, stations, offset, h, lift = 0) {
  const pos = [], uv = [], idx = [];
  let v = 0;
  stations.forEach((i, k) => {
    const nx = -tm.ty[i], ny = tm.tx[i], o = offset(i), x = tm.x[i] + nx * o, y = tm.y[i] + ny * o, z = tm.z[i] + lift;
    pos.push(x, z, -y, x, z + h, -y);
    if (k > 0) v += tm.seg[stations[k - 1]] / 4;
    uv.push(v, 0, v, 1);
    if (k > 0) { const a = (k - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export class TrackModel {
  constructor(meta) {
    const { x, y, z, halfWidth } = meta.track;
    this.n = x.length; this.x = x; this.y = y; this.z = z; this.hw = halfWidth;
    this.tx = new Float64Array(this.n); this.ty = new Float64Array(this.n); this.seg = new Float64Array(this.n); this.cum = new Float64Array(this.n + 1);
    for (let i = 0; i < this.n; i++) {
      const j = (i + 1) % this.n, dx = x[j] - x[i], dy = y[j] - y[i], l = Math.hypot(dx, dy);
      this.tx[i] = dx / l; this.ty[i] = dy / l; this.seg[i] = l; this.cum[i + 1] = this.cum[i] + l;
    }
    this.length = this.cum[this.n];
    this.k = new Float64Array(this.n); // signed curvature (1/m), positive = left
    const span = 8;
    for (let i = 0; i < this.n; i++) {
      const a = (i - span + this.n) % this.n, b = (i + span) % this.n;
      let dh = Math.atan2(this.ty[b], this.tx[b]) - Math.atan2(this.ty[a], this.tx[a]);
      while (dh > Math.PI) dh -= 2 * Math.PI; while (dh < -Math.PI) dh += 2 * Math.PI;
      this.k[i] = dh / ((2 * span * this.length) / this.n);
    }
    this.runoff = { left: this.clearance(1), right: this.clearance(-1) };
  }
  stationIndex(s) { s = ((s % this.length) + this.length) % this.length; let lo = 0, hi = this.n - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (this.cum[m] <= s) lo = m; else hi = m - 1; } return lo; }
  point(i, d, lift = 0) { return W(this.x[i] - this.ty[i] * d, this.y[i] + this.tx[i] * d, this.z[i] + lift); }

  // How far run-off can extend on one side before it would reach another part of the circuit.
  clearance(side) {
    const cell = 25, grid = new Map(), key = (a, b) => `${a},${b}`;
    for (let i = 0; i < this.n; i++) { const k = key(Math.floor(this.x[i] / cell), Math.floor(this.y[i] / cell)); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); }
    const out = new Float64Array(this.n);
    for (let i = 0; i < this.n; i++) {
      let r = 13;
      for (let d = this.hw[i] + 2; d <= this.hw[i] + 30; d += 2) {
        const px = this.x[i] - this.ty[i] * d * side, py = this.y[i] + this.tx[i] * d * side;
        let hit = false;
        for (let gx = -1; gx <= 1 && !hit; gx++) for (let gy = -1; gy <= 1 && !hit; gy++) {
          for (const j of grid.get(key(Math.floor(px / cell) + gx, Math.floor(py / cell) + gy)) || []) {
            const ds = Math.abs(this.cum[i] - this.cum[j]); if (Math.min(ds, this.length - ds) < 120) continue;
            if (Math.hypot(px - this.x[j], py - this.y[j]) < this.hw[j] + 4) { hit = true; break; }
          }
        }
        if (hit) { r = Math.max(1.5, Math.min(13, (d - this.hw[i]) / 2 - 1)); break; }
      }
      out[i] = r;
    }
    const sm = new Float64Array(this.n); // windowed minimum so walls don't zig-zag
    for (let i = 0; i < this.n; i++) { let m = Infinity; for (let j = -10; j <= 10; j++) m = Math.min(m, out[(i + j + this.n) % this.n]); sm[i] = m; }
    return sm;
  }
}

// Scanned CC0 surface sets from Poly Haven (public/tex): colour, normal and roughness maps.
const texLoader = new THREE.TextureLoader();
function pbr(name, repeat, opts = {}) {
  const load = (suffix, srgb) => {
    const t = texLoader.load(`${import.meta.env.BASE_URL}tex/${name}_${suffix}.jpg`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 16;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return new THREE.MeshStandardMaterial({ map: load('diff', true), normalMap: load('nor'), roughnessMap: load('rough'), ...opts });
}

// Track asphalt from the scanned set, made neutral grey at a set albedo. The scan is a near-black brown,
// and repeating it every 3 m shows up as stripes from a distance, so slow noise varies its brightness.
function asphaltMaterial(albedo) {
  // Constant roughness: the scanned roughness map aliases into stripes at a distance under the lights.
  const mat = pbr('asphalt_track', [5, 1], { normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.9 });
  mat.roughnessMap = null;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uAlbedo = { value: albedo };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uAlbedo;
        float aHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float aNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(aHash(i), aHash(i + vec2(1, 0)), f.x), mix(aHash(i + vec2(0, 1)), aHash(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        {
          float grain = clamp(dot(diffuseColor.rgb, vec3(0.333)) / 0.014, 0.3, 2.5); // the scan averages ~0.014 linear
          vec2 m = vMapUv * vec2(0.6, 3.0); // metres-ish: 3 m per repeat along and across
          float macro = 0.8 + 0.25 * aNoise(m * 0.07) + 0.12 * aNoise(m * 0.31);
          diffuseColor.rgb = vec3(uAlbedo * mix(1.0, grain, 0.45) * macro);
        }`);
  };
  mat.customProgramCacheKey = () => 'asphalt';
  return mat;
}

// Trackside advertising panels in the style of an F1 weekend, printed on the barriers.
function sponsorTexture() {
  const boards = [
    ['#ffffff', '#00843d', 'aramco'], ['#ffd100', '#111', 'PIRELLI'], ['#00573f', '#c9a84c', 'ROLEX'],
    ['#0d1b3d', '#fff', 'crypto.com'], ['#bd8b4a', '#fff', 'ETIHAD'], ['#ffcc00', '#d40511', 'DHL'],
    ['#205527', '#fff', 'Heineken'], ['#e2231a', '#fff', 'Lenovo'], ['#232f3e', '#ff9900', 'aws'], ['#e10600', '#fff', 'F1'],
  ];
  const W_ = 4096, H = 90, c = document.createElement('canvas'); c.width = W_; c.height = H;
  const g = c.getContext('2d'), w = W_ / boards.length;
  boards.forEach(([bg, fg, text], k) => {
    g.fillStyle = bg; g.fillRect(k * w, 0, w, H);
    g.fillStyle = fg; g.font = `700 ${H * 0.52}px system-ui, Helvetica, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, k * w + w / 2, H * 0.53);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(k * w, 0, 2, H);
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 16;
  return t;
}

export function buildWorld(meta, quality) {
  const group = new THREE.Group();
  const tm = new TrackModel(meta);
  const all = Array.from({ length: tm.n + 1 }, (_, i) => i % tm.n);

  // The texture covers about 3 m, so it repeats 5x across the 15 m track and every 3 m along it.
  const asphalt = asphaltMaterial(0.065);
  const road = new THREE.Mesh(strip(tm, all, (i) => tm.hw[i], (i) => -tm.hw[i], { vScale: 1 / 3 }), asphalt);
  road.receiveShadow = true; group.add(road);

  // Rubber laid down along the real racing line: a dark, slightly polished band about a car wide.
  const line = meta.track.racingLine;
  const rubberTex = canvasTexture(64, (c, s) => { const gr = c.createLinearGradient(0, 0, s, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.8)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, s, s); });
  rubberTex.colorSpace = THREE.NoColorSpace;
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x050505, alphaMap: rubberTex, transparent: true, opacity: 0.3, roughness: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  const rubber = new THREE.Mesh(strip(tm, all, (i) => line[i] + 1.6, (i) => line[i] - 1.6, { lift: 0.005 }), rubberMat);
  rubber.receiveShadow = true; group.add(rubber);

  // Run-off out to the barriers: older, sun-bleached asphalt. It also hides the real track's paint in
  // the satellite photo, which sits a few metres off the reconstructed line in places.
  const runoffMat = asphaltMaterial(0.11);
  for (const [side, ro] of [[1, tm.runoff.left], [-1, tm.runoff.right]]) {
    const m = new THREE.Mesh(strip(tm, all, (i) => side * tm.hw[i], (i) => side * (tm.hw[i] + ro[i] + 0.3), { lift: -0.01, vScale: 1 / 3 }), runoffMat);
    m.receiveShadow = true; group.add(m);
  }

  const white = new THREE.MeshStandardMaterial({ color: 0xc4c4c4, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 });
  for (const side of [1, -1]) group.add(new THREE.Mesh(strip(tm, all, (i) => side * (tm.hw[i] - 0.15), (i) => side * (tm.hw[i] - 0.4), { lift: 0.015 }), white));

  // Kerbs: red/white blocks wherever the track bends hard.
  const kerbTex = canvasTexture(64, (c, s) => { c.fillStyle = '#d0141a'; c.fillRect(0, 0, s, s / 2); c.fillStyle = '#c9c9c9'; c.fillRect(0, s / 2, s, s / 2); });
  const kerbMat = new THREE.MeshStandardMaterial({ map: kerbTex, roughness: 0.7 });
  const runs = []; let cur = [];
  for (let i = 0; i < tm.n; i++) {
    if (Math.abs(tm.k[i]) > 0.006) { if (cur.length && i !== cur[cur.length - 1] + 1) { runs.push(cur); cur = []; } cur.push(i); }
  }
  if (cur.length) runs.push(cur);
  for (const r of runs) {
    if (r.length < 4) continue;
    const before = [...Array(6).keys()].map((k) => (r[0] - 6 + k + tm.n) % tm.n);
    const after = [...Array(6).keys()].map((k) => (r[r.length - 1] + 1 + k) % tm.n);
    // As at a real circuit: a kerb all through the inside of the corner, and on the outside only
    // from the apex to the exit, where cars run wide.
    const inside = Math.sign(r.reduce((a, i) => a + tm.k[i], 0));
    const apex = r.reduce((best, i, j) => (Math.abs(tm.k[i]) > Math.abs(tm.k[r[best]]) ? j : best), 0);
    for (const [side, run] of [[inside, before.concat(r, after)], [-inside, r.slice(apex).concat(after)]]) {
      if (run.length < 4) continue;
      group.add(new THREE.Mesh(strip(tm, run, (i) => side * (tm.hw[i] + 1.3), (i) => side * tm.hw[i], { lift: 0.04, vScale: 0.33 }), kerbMat));
    }
  }

  // Walls and catch fences at the edge of the run-off (the run-off itself is the satellite image).
  // Run-off is older, lighter asphalt; barriers are painted concrete.
  // Barriers wrapped in sponsor panels (each panel ~5 m), like every F1 circuit on race day.
  const boards = sponsorTexture(); boards.repeat.set(4 / 50, 1);
  const wallMat = new THREE.MeshStandardMaterial({ map: boards, roughness: 0.55, side: THREE.DoubleSide });
  // Both barriers are seen from both sides (the track one way, the grandstands the other). A texture reads
  // mirrored from a back face, so back faces sample it flipped.
  wallMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      diffuseColor *= texture2D(map, gl_FrontFacing ? vMapUv : vec2(-vMapUv.x, vMapUv.y));`);
  };
  wallMat.customProgramCacheKey = () => 'boards';
  // Catch fence: thin wire mesh you mostly see through, with a top cable.
  const fenceTex = canvasTexture(128, (c, s) => { c.clearRect(0, 0, s, s); c.strokeStyle = 'rgba(190,195,200,0.55)'; c.lineWidth = 1; for (let k = -s; k < s * 2; k += 16) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + s, s); c.moveTo(k + s, 0); c.lineTo(k, s); c.stroke(); } c.fillStyle = 'rgba(210,210,215,0.9)'; c.fillRect(0, 0, s, 3); });
  fenceTex.repeat.set(1, 1);
  const fenceMat = new THREE.MeshStandardMaterial({ map: fenceTex, transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide, metalness: 0.6, roughness: 0.4 });
  for (const [side, ro] of [[1, tm.runoff.left], [-1, tm.runoff.right]]) {
    const edge = (i) => side * (tm.hw[i] + ro[i]);
    group.add(new THREE.Mesh(wall(tm, all, edge, 1.1, -0.05), wallMat));
    if (quality !== 'low') group.add(new THREE.Mesh(wall(tm, all, edge, 3.6, 1.05), fenceMat));
  }

  // Pit lane from real car positions.
  if (meta.pitLane) {
    const p = meta.pitLane, pts = p.x.map((_, i) => W(p.x[i], p.y[i], p.z[i] - 0.02));
    const curve = new THREE.CatmullRomCurve3(pts), N = Math.max(20, pts.length * 4), pos = [], idx = [];
    for (let k = 0; k <= N; k++) {
      const a = curve.getPoint(k / N), t = curve.getTangent(k / N), nrm = new THREE.Vector3(-t.z, 0, t.x).normalize().multiplyScalar(6);
      pos.push(a.x + nrm.x, a.y, a.z + nrm.z, a.x - nrm.x, a.y, a.z - nrm.z);
      if (k) { const b = (k - 1) * 2; idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    group.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x55575b, roughness: 0.9, side: THREE.DoubleSide })));
  }

  // Chequered start/finish line.
  {
    const i = tm.stationIndex(meta.track.sLine);
    const chk = canvasTexture(64, (c) => { for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) { c.fillStyle = (a + b) % 2 ? '#111' : '#f5f5f5'; c.fillRect(a * 8, b * 8, 8, 8); } });
    chk.repeat.set(1, 6);
    group.add(new THREE.Mesh(strip(tm, [i, (i + 1) % tm.n], (k) => tm.hw[k], (k) => -tm.hw[k], { lift: 0.02, vScale: 0.5 }), new THREE.MeshStandardMaterial({ map: chk, polygonOffset: true, polygonOffsetFactor: -3 })));
  }


  // Floodlight poles every 55 m, alternating sides; heads glow once the sun is down.
  const poleGeo = new THREE.CylinderGeometry(0.18, 0.28, 22, 6); poleGeo.translate(0, 11, 0);
  const headGeo = new THREE.BoxGeometry(2.6, 1.2, 0.5); headGeo.translate(0, 22, 0);
  const poles = [];
  for (let s = 0, k = 0; s < tm.length; s += 55, k++) {
    const i = tm.stationIndex(s), side = k % 2 ? 1 : -1, ro = side > 0 ? tm.runoff.left[i] : tm.runoff.right[i];
    if (ro < 3) continue;
    poles.push({ p: tm.point(i, side * (tm.hw[i] + ro + 2.5)), yaw: Math.atan2(tm.tx[i] * side, -tm.ty[i] * side) });
  }
  const poleMesh = new THREE.InstancedMesh(poleGeo, new THREE.MeshStandardMaterial({ color: 0x8a8d92, metalness: 0.6, roughness: 0.5 }), poles.length);
  const headMat = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xfff6e0, emissiveIntensity: 0 });
  const headMesh = new THREE.InstancedMesh(headGeo, headMat, poles.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
  poles.forEach(({ p, yaw }, k) => { q.setFromAxisAngle(up, yaw); m.compose(p, q, one); poleMesh.setMatrixAt(k, m); headMesh.setMatrixAt(k, m); });
  group.add(poleMesh, headMesh);

  const flood = makeFloodMask(tm, poles.map((x) => x.p));
  // At night everything on the circuit falls off away from the lights the same way.
  applyFloodMask(asphalt, flood, 0.7);
  for (const mat of [runoffMat, rubberMat, white, kerbMat, wallMat]) applyFloodMask(mat, flood, 0.55);
  return { group, tm, floodHeads: headMat, flood, poles: poles.map((x) => x.p) };
}

// Floodlight falloff: at night only the circuit is lit. A mask texture (bright near the track and in
// pools under each pole, dark further out) scales the final lighting of materials it is applied to.
export function makeFloodMask(tm, poles) {
  const pad = 450, xs = [], zs = [];
  for (let i = 0; i < tm.n; i += 4) { xs.push(tm.x[i]); zs.push(-tm.y[i]); }
  const minX = Math.min(...xs) - pad, minZ = Math.min(...zs) - pad, size = Math.max(Math.max(...xs) - minX, Math.max(...zs) - minZ) + pad;
  const S = 2048, k = S / size, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
  g.globalCompositeOperation = 'lighter';
  const blob = (x, z, r, a) => { const gr = g.createRadialGradient((x - minX) * k, (z - minZ) * k, 0, (x - minX) * k, (z - minZ) * k, r * k); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect((x - minX - r) * k, (z - minZ - r) * k, 2 * r * k, 2 * r * k); };
  for (let i = 0; i < tm.n; i += 6) blob(tm.x[i], -tm.y[i], 42, 0.16);
  for (const p of poles) blob(p.x, p.z, 30, 0.22);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.NoColorSpace; tex.flipY = false; // canvas rows map to +z
  return { uFloodMask: { value: tex }, uFloodBox: { value: new THREE.Vector3(minX, minZ, size) }, uNight: { value: 0 } };
}
export function applyFloodMask(material, uniforms, floor = 0.04) {
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = (shader, r) => {
    prev?.(shader, r);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vFloodXZ;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 floodW = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          floodW = instanceMatrix * floodW;
        #endif
        vFloodXZ = (modelMatrix * floodW).xz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vFloodXZ; uniform sampler2D uFloodMask; uniform vec3 uFloodBox; uniform float uNight;')
      .replace('#include <opaque_fragment>', `float floodLit = clamp(texture2D(uFloodMask, (vFloodXZ - uFloodBox.xy) / uFloodBox.z).r * 1.6, ${floor.toFixed(3)}, 1.0);
        outgoingLight *= mix(1.0, floodLit, uNight);
        #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => 'flood' + floor;
  return material;
}
