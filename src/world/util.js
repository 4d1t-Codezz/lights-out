// Small shared helpers. Ground coordinates (x east, y north, z up, metres) map to three.js as (x, z, -y).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const W = (x, y, z = 0) => new THREE.Vector3(x, z, -y);
export const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

export function canvasTexture(w, h, draw, { repeat, srgb = true, wrap = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (repeat) t.repeat.set(...repeat);
  t.anisotropy = 16; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
// Every file is fetched once, from the moment it is first asked for: the game asks for all it needs at the start and builds while the rest arrives.
const files = new Map(), waits = new Set();
export const grab = (url, priority = 'auto') => { let f = files.get(url); if (!f) files.set(url, (f = fetch(url, { priority }).then((r) => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.blob(); }))); return f; };
export const arrived = () => Promise.all([...waits]); // everything asked for so far is in place
const track = (p) => { waits.add(p); p.catch(() => {}).finally(() => waits.delete(p)); return p; };
// Pictures are decoded away from the game's own thread where the browser can (older Safari can't flip them, so it gets plain images).
const safari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent), bitmaps = typeof createImageBitmap === 'function' && !(safari && +(navigator.userAgent.match(/Version\/(\d+)/)?.[1] || 0) < 17);
export async function picture(blob, flip = true) {
  if (bitmaps) return { img: await createImageBitmap(blob, { imageOrientation: flip ? 'flipY' : 'from-image', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), flipped: true };
  const img = new Image(), url = URL.createObjectURL(blob); img.src = url; try { await img.decode(); } finally { URL.revokeObjectURL(url); } return { img, flipped: false };
}
const textures = new Map(), web = /^https?:/.test(globalThis.location?.protocol);
// preview: on the web a small copy comes first, and the full picture replaces it when it arrives (sharp() waits for that)
export function loadTexture(url, { srgb = false, wrap = true, preview = null } = {}) {
  const key = `${url} ${srgb} ${wrap}`; if (textures.has(key)) return textures.get(key);
  const t = new THREE.Texture(); textures.set(key, t); if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  const put = ({ img, flipped }) => { if (t.image) t.dispose(); /* a different size needs fresh room on the card */ t.image = img; t.flipY = !flipped; t.needsUpdate = true; t.onUpdate = () => { img.close?.(); t.onUpdate = null; }; };
  const full = () => grab(url, preview ? 'low' : 'auto').then((b) => picture(b)).then(put);
  if (preview && web) { track(grab(preview, 'high').then((b) => picture(b)).then(put)); later.push(full()); } else track(full()); return t;
}
const later = []; export const fullPictures = () => Promise.all(later); // the full-size photos that replace the small first ones
export function geometry(pos, idx, extra = {}) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  for (const [k, [arr, n]] of Object.entries(extra)) g.setAttribute(k, new THREE.Float32BufferAttribute(arr, n));
  if (idx) g.setIndex(idx); g.computeVertexNormals(); return g;
}
// Adds code to a built-in material: declarations, and replacements for named shader chunks.
// Joins the pieces of a group that share a material and never move by themselves, so the graphics card is asked once instead of once a piece.
export function joined(group) {
  const kinds = new Map(); for (const m of group.children) if (m.isMesh && !m.isInstancedMesh && !Array.isArray(m.material)) { if (!kinds.has(m.material)) kinds.set(m.material, []); kinds.get(m.material).push(m); }
  for (const [material, list] of kinds) if (list.length > 1) { const one = new THREE.Mesh(mergeGeometries(list.map((m) => { m.updateMatrix(); return m.geometry.clone().applyMatrix4(m.matrix); })), material); one.castShadow = list[0].castShadow; one.receiveShadow = list[0].receiveShadow; one.renderOrder = list[0].renderOrder; group.remove(...list); group.add(one); }
  return group;
}
export function patch(mat, key, { uniforms = {}, vertHead = '', vert = {}, fragHead = '', frag = {} }) {
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey?.() ?? '';
  mat.onBeforeCompile = (sh, r) => {
    prev?.call(mat, sh, r); Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${vertHead}`); for (const [k, v] of Object.entries(vert)) sh.vertexShader = sh.vertexShader.replace(`#include <${k}>`, v.replace('@', `#include <${k}>`));
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${fragHead}`); for (const [k, v] of Object.entries(frag)) sh.fragmentShader = sh.fragmentShader.replace(`#include <${k}>`, v.replace('@', `#include <${k}>`));
  };
  mat.customProgramCacheKey = () => prevKey + key; return mat;
}
export const NOISE = `
  float nHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float nNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(nHash(i), nHash(i + vec2(1, 0)), f.x), mix(nHash(i + vec2(0, 1)), nHash(i + vec2(1, 1)), f.x), f.y); }`;

// The same kind of noise from a small picture: one lookup instead of a page of sums, and it fades to plain grey far away instead of flickering. Four unrelated patterns, 0 to 1.
let grains = null;
export function noiseMap() {
  if (grains) return grains; const N = 256, r = rng(4711), px = new Uint8Array(N * N * 4).map(() => r() * 256);
  grains = new THREE.DataTexture(px, N, N, THREE.RGBAFormat); grains.wrapS = grains.wrapT = THREE.RepeatWrapping; grains.magFilter = THREE.LinearFilter; grains.minFilter = THREE.LinearMipmapLinearFilter; grains.generateMipmaps = true; grains.anisotropy = 8; grains.needsUpdate = true; return grains;
}
export const GRAIN = `uniform sampler2D uGrain; vec4 tNoise(vec2 p) { return texture2D(uGrain, p / 256.0); }`;

// Leaves and thin cloth let some of the sunlight through: they glow when the sun is behind them, and their shaded side is never black. `directLight` is three.js's own, the key light.
export const sunThrough = (mat, share, tint = [1.09, 1.06, 0.82]) => patch(mat, `thin${share} ${tint}`, { frag: { lights_fragment_end: `@
  #if NUM_DIR_LIGHTS > 0
    { float away = clamp(0.5 - 0.5 * dot(geometryNormal, directLight.direction), 0.0, 1.0), facing = pow(clamp(dot(-geometryViewDir, directLight.direction), 0.0, 1.0), 5.0);
      reflectedLight.directDiffuse += directLight.color * diffuseColor.rgb * vec3(${tint.map((v) => v.toFixed(2)).join(', ')}) * RECIPROCAL_PI * ${share.toFixed(2)} * (0.55 * away + 1.6 * facing); }
  #endif` } });

// After dark only the circuit is lit: a mask (bright near the track, pools under the lights, dark further out)
// scales the light reaching every material that asks for it.
/** How much lamplight reaches the ground, on a square grid: [x0, z0, side] in metres and `n` cells along a side. 1 is the usual level on the road. It rises under each lamp, sinks between two, and dies away beyond the fences. */
export function floodField(track, poles, [x0, z0, side], n) {
  const cell = side / n, reach = new Float32Array(n * n), pool = new Float32Array(n * n);
  const around = (x, z, r, put) => { const X = (x - x0) / cell - 0.5, Z = (z - z0) / cell - 0.5, R = r / cell; for (let b = Math.max(0, Math.ceil(Z - R)); b <= Math.min(n - 1, Z + R); b++) for (let a = Math.max(0, Math.ceil(X - R)); a <= Math.min(n - 1, X + R); a++) { const d = Math.hypot(a - X, b - Z) * cell; if (d < r) put(b * n + a, d); } };
  const NEAR = 24, FAR = 118, every = Math.max(1, Math.round(12 / track.step)); // the stands stay lit, the fields behind them do not
  for (let i = 0; i < track.n; i += every) around(track.x[i], -track.y[i], FAR, (k, d) => { const t = Math.min(1, Math.max(0, (FAR - d) / (FAR - NEAR))); reach[k] = Math.max(reach[k], t * t); });
  for (const p of poles) around(p.x + Math.sin(p.yaw) * 11, p.z + Math.cos(p.yaw) * 11, 42, (k, d) => { pool[k] += Math.exp(-d * d / 300); }); // a lamp points at the road, not at its own foot
  return reach.map((v, k) => v * (poles.length ? 0.61 + 0.62 * (1 - Math.exp(-1.4 * pool[k])) : 1));
}
const FLOOD_TOP = 1.25; // the brightest the mask can say
export function makeFloodMask(track, poles) {
  const pad = 420, x0 = Math.min(...track.x) - pad, z0 = -Math.max(...track.y) - pad, size = Math.max(Math.max(...track.x) - x0, -Math.min(...track.y) - z0) + pad, n = 768;
  const tex = new THREE.DataTexture(Uint8Array.from(floodField(track, poles, [x0, z0, size], n), (v) => Math.min(255, (v / FLOOD_TOP) * 255)), n, n, THREE.RedFormat); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.unpackAlignment = 1; tex.needsUpdate = true;
  return { uFloodMask: { value: tex }, uFloodBox: { value: new THREE.Vector3(x0, z0, size) }, uNight: { value: 0 } };
}
export const flooded = (mat, flood, floor = 0.05) => patch(mat, 'flood' + floor, {
  uniforms: flood, vertHead: 'varying vec2 vFloodXZ;',
  vert: { project_vertex: `@
    vec4 floodW = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      floodW = instanceMatrix * floodW;
    #endif
    vFloodXZ = (modelMatrix * floodW).xz;` },
  fragHead: 'varying vec2 vFloodXZ; uniform sampler2D uFloodMask; uniform vec3 uFloodBox; uniform float uNight;',
  frag: { opaque_fragment: `outgoingLight *= mix(1.0, clamp(texture2D(uFloodMask, (vFloodXZ - uFloodBox.xy) / uFloodBox.z).r * ${FLOOD_TOP}, ${floor.toFixed(3)}, ${FLOOD_TOP}), uNight);\n@` },
});

// How far from the middle of the road the barrier stands beside station i. own: the road's own walls where the circuit crosses itself, instead of the ground's.
export function toWall(T, i, side, own = false) { const o = {}, at = own ? { i, s: i * T.step } : null; for (let d = (side > 0 ? T.wl : T.wr)[i]; d < 45; d += 0.5) { T.wall(T.x[i] - T.ty[i] * side * d, T.y[i] + T.tx[i] * side * d, o, at); if (o.d < 0.2) return d; } return 20; }
// The pit building as the pit lane sees it: its front stands exactly on the line of the garages, so the wall, the doors and the crews agree.
// Real footprints have notches, and at Monza the longest side is the back, so the ends and the depth come from the footprint and the rest is straight.
export function pitBuilding(C) {
  if (C.pitBuilding) return C.pitBuilding; const L = C.lane, n = L.boxes.length, G = L.garages - L.fastLane, at = (s) => { const p = L.posAt(s, G); return [p.x, p.y]; }, a = at(L.boxes[0]), b = at(L.boxes[n - 1]), l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, out = L.right > 0 ? [uy, -ux] : [-uy, ux], gap = l / (n - 1);
  const b0 = C.scenery.buildings.find((q) => q.k === 'pit'), along = [], deep = []; for (let i = 0; i < b0.p.length; i += 2) { const x = b0.p[i] - a[0], y = b0.p[i + 1] - a[1]; along.push(x * ux + y * uy); deep.push(x * out[0] + y * out[1]); }
  const s0 = Math.min(-gap / 2 - 0.4, ...along), s1 = Math.max(l + gap / 2 + 0.4, ...along), D = Math.max(14, ...deep), pt = (s, d) => [a[0] + ux * s + out[0] * d, a[1] + uy * s + out[1] * d], A = pt(s0, 0), B = pt(s1, 0);
  return (C.pitBuilding = { a: A, b: B, l: s1 - s0, ux, uy, gap, depth: D, ring: [A, B, ...clearOfTrack(C.track, pt, s0, s1, D)] });
}
// The back of the pit building as a rectangle can reach the track where it bends round the building's end (Las Vegas, Turn 1), so cut its far corners at an angle, as little as keeps them 3 m outside the barriers.
function clearOfTrack(T, pt, s0, s1, D0) {
  const o = {}, ok = (p, q) => { for (let k = 0; k <= 16; k++) { T.wall(p[0] + ((q[0] - p[0]) * k) / 16, p[1] + ((q[1] - p[1]) * k) / 16, o); if (o.d > -3) return false; } return true; };
  const corner = (end, dir, D, far) => { /* best cut at one end: e is the depth kept at that end, c how far the back edge starts in from it */
    let best = null; for (let c = 0; c <= (s1 - s0) / 2; c += 4) for (let e = D; e >= 0; e -= 3) { const E = pt(end, e), F = pt(end + dir * c, D), loss = c * (D - e); if (best && loss >= best.loss) continue; if (ok(pt(end, 0), E) && ok(E, F) && ok(F, far)) best = { loss, pts: c || e < D ? [E, F] : [F] }; }
    return best;
  };
  for (let D = D0; D >= 11; D -= 3) { const b = corner(s1, -1, D, pt((s0 + s1) / 2, D)), a = corner(s0, 1, D, pt((s0 + s1) / 2, D)); if (a && b) return [...b.pts, ...a.pts.reverse()]; }
  return [pt(s1, 11), pt(s0, 11)];
}
// Scenery never moves: working out where each of its thousands of pieces stands once, instead of every frame, leaves the processor time for the race.
export const standStill = (root) => root.traverse((o) => { if (o.matrixAutoUpdate) { o.updateMatrix(); o.matrixAutoUpdate = false; } });
// Repeated things (trees, tyre walls) swap to a simpler shape once the whole group is `reach` metres away.
const SWAPS = []; export const simplerFar = (mesh, far, reach) => { SWAPS.push({ mesh, near: mesh.geometry, far, reach }); };
export const swapShapes = (cam, zoom = 1) => { for (const { mesh: m, near, far, reach } of SWAPS) m.geometry = m.boundingSphere.center.distanceTo(cam) * zoom - m.boundingSphere.radius > reach ? far : near; };
export const eachSwap = (fn) => { for (const { mesh, near, far } of SWAPS) fn(mesh, near, far); };
export const reindexed = (geo, index) => { const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(index); return g; };
