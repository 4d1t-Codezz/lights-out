// Flags on poles and cloth hung over rails: thin fabric that waves and lets the sun through.
import * as THREE from 'three';
import { PLACE } from './places.js';
import { canvasTexture, flooded, patch, rng, sunThrough } from './util.js';

const KINDS = 12, W = 192, H = 120;
const AMERICAN = new Set(['miami', 'las-vegas']);
// Host countries whose flags are stripes, from top to bottom. The others fly the chequered flag here; a circuit with a more detailed flag draws it in its own file.
const STRIPES = { madrid: ['#aa151b', '#f1bf00', '#f1bf00', '#aa151b'], monaco: ['#ce1126', '#f2f0ea'], singapore: ['#d5222d', '#f2f0ea'], hungaroring: ['#c8313e', '#f2f0ea', '#3f6b4a'], 'red-bull-ring': ['#c8102e', '#f2f0ea', '#c8102e'], zandvoort: ['#a91f32', '#f2f0ea', '#1e4785'], 'yas-marina': ['#00732f', '#f2f0ea', '#17181b'] };
function hostFlag(c, x) {
  const stripes = STRIPES[PLACE.id]; if (stripes) stripes.forEach((q, i) => { c.fillStyle = q; c.fillRect(x, (i * H) / stripes.length, W, H / stripes.length + 1); });
  else for (let a = 0; a < 8; a++) for (let b = 0; b < 5; b++) { c.fillStyle = (a + b) % 2 ? '#141518' : '#ecebe6'; c.fillRect(x + a * 24, b * 24, 24, 24); }
  if (PLACE.id === 'yas-marina') { c.fillStyle = '#c8102e'; c.fillRect(x, 0, W / 4, H); }
}
function sheet() { // twelve flags side by side
  return canvasTexture(W * KINDS, H, (c) => {
    const bars = (x, cols, up) => cols.forEach((q, i) => { c.fillStyle = q; if (up) c.fillRect(x + (i * W) / cols.length, 0, W / cols.length + 1, H); else c.fillRect(x, (i * H) / cols.length, W, H / cols.length + 1); }), star = (x, y, r) => { c.beginPath(); for (let k = 0; k < 10; k++) { const a = (k * Math.PI) / 5 - Math.PI / 2, q = k % 2 ? r * 0.4 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); };
    const text = (x, s, col, size) => { c.fillStyle = col; c.font = `800 ${size}px "Titillium Web", system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x + W / 2, H / 2 + 4); };
    const usa = (x) => { bars(x, Array.from({ length: 13 }, (_, i) => (i % 2 ? '#e9e7e2' : '#a81f2d'))); c.fillStyle = '#28305c'; c.fillRect(x, 0, W * 0.42, (H * 7) / 13); c.fillStyle = '#e9e7e2'; for (let a = 0; a < 6; a++) for (let b = 0; b < 5; b++) star(x + 9 + a * 12.5, 8 + b * 12, 3.4); };
    const texas = (x) => { bars(x, ['#e9e7e2', '#a81f2d']); c.fillStyle = '#1d2c5e'; c.fillRect(x, 0, W / 3, H); c.fillStyle = '#e9e7e2'; star(x + W / 6, H / 2, 24); };
    if (PLACE.own === 'spa') { bars(0, ['#17181b', '#f0c31c', '#c4202c'], true); bars(W, ['#a3202c', '#e9e7e2', '#254185']); bars(2 * W, ['#17181b', '#f0c31c', '#c4202c'], true); bars(3 * W, ['#17181b', '#b8202c', '#eab81e']); } else if (PLACE.own === 'monza') { for (const k of [0, 2]) bars(k * W, ['#1b7f43', '#e9e7e2', '#bd2430'], true); for (const [k, n] of [[1, '44'], [3, '16']]) { c.fillStyle = '#b30f1c'; c.fillRect(k * W, 0, W, H); text(k * W, n, '#f4d11e', 76); } } else if (PLACE.own === 'cota') { usa(0); texas(W); usa(2 * W); texas(3 * W); } else for (const k of [0, 1, 2, 3]) if (AMERICAN.has(PLACE.id)) usa(k * W); else hostFlag(c, k * W); bars(4 * W, ['#0a6640', '#e9e7e2', '#b8202c'], true); bars(5 * W, ['#a3202c', '#e9e7e2', '#254185']); bars(6 * W, ['#1b7f43', '#e9e7e2', '#bd2430'], true);
    c.fillStyle = '#c40d1a'; c.fillRect(7 * W, 0, W, H); text(7 * W, 'F1', '#f2f0ea', 76); c.fillStyle = '#f07c10'; c.fillRect(8 * W, 0, W, H); text(8 * W, '81', '#16181c', 72); c.fillStyle = '#b30f1c'; c.fillRect(9 * W, 0, W, H); text(9 * W, '16', '#f4d11e', 72); c.fillStyle = '#17234f'; c.fillRect(10 * W, 0, W, H); text(10 * W, '1', '#e23b2f', 84);
    for (let a = 0; a < 8; a++) for (let b = 0; b < 5; b++) { c.fillStyle = (a + b) % 2 ? '#141518' : '#ecebe6'; c.fillRect(11 * W + a * 24, b * 24, 24, 24); }
  }, { wrap: false });
}
/** list: { at: Vector3 of the top corner at the pole, yaw, w, h, kind?, hang? }. hang: laid over a rail, so it barely moves. */
export function makeFlags(list, time, flood) {
  const r = rng(91), g = new THREE.PlaneGeometry(1, 1, 10, 3).translate(0.5, -0.5, 0), a = new Float32Array(list.length * 3); list.forEach((f, i) => a.set([f.kind ?? Math.floor(r() * KINDS), r() * 40, f.hang ? 0.12 : 0.75 + 0.4 * r()], i * 3)); g.setAttribute('iFlag', new THREE.InstancedBufferAttribute(a, 3));
  const mat = patch(new THREE.MeshStandardMaterial({ map: sheet(), side: THREE.DoubleSide, roughness: 0.75 }), 'flag', { uniforms: { uFlagT: time }, vertHead: 'attribute vec3 iFlag; uniform float uFlagT;', vert: {
    uv_vertex: `@\nvMapUv = vec2((iFlag.x + 0.004 + 0.992 * uv.x) / ${KINDS}.0, uv.y);`,
    begin_vertex: '@\n{ float k = uv.x * iFlag.z, t = uFlagT * 5.2 + iFlag.y; transformed.z += k * (0.16 * sin(uv.x * 7.0 - t) + 0.07 * sin(uv.x * 13.0 + uv.y * 4.0 - t * 1.7)); transformed.y -= k * uv.x * (0.22 + 0.10 * sin(t * 0.31)); transformed.x *= 1.0 - 0.10 * k; if (iFlag.z < 0.2) transformed.z += 0.05 * sin(uv.x * 9.0 + iFlag.y) * (1.0 - uv.y); }' } });
  flooded(sunThrough(mat, 0.45, [1, 1, 1]), flood, 0.25); const m = new THREE.InstancedMesh(g, mat, list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  list.forEach((f, i) => { m.setMatrixAt(i, M.compose(f.at, q.setFromEuler(e.set(0, f.yaw, 0)), new THREE.Vector3(f.w, f.h, f.w))); m.setColorAt(i, new THREE.Color().setScalar(0.72 + 0.28 * r())); }); m.computeBoundingSphere(); m.castShadow = true; m.receiveShadow = true; return m;
}
