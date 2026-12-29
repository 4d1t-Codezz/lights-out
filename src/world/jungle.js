// The trees round Sepang: closed rain forest edge, tall emergent trees above it, palms, wide rain trees by the roads. Near the road they are real shapes (clumps.js); further off woods.js shows pictures of the same shapes, drawn here when the circuit loads.
// Species and sizes are by eye: the satellite picture shows only crowns from above.
import * as THREE from 'three';
import { clump, leafy, plant } from './clumps.js';
import { canvasTexture, rng } from './util.js';

const BARK = 0.08, CARDS = [[0.1, 0.37], [0.39, 0.66], [0.68, 0.88]], FROND = [0.9, 0.995]; // from left to right in the picture: bark, small leaves, more small leaves, big leaves, one leaf of a palm
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
/** Sprays of leaves, every leaf a stroke or a blade, beside a strip of pale mossy bark. */
function drawLeaves(c, w, h) {
  const r = rng(518); c.fillStyle = 'rgba(66,88,38,0.004)'; c.fillRect(0, 0, w, h); // the colour that shows through at the edges of the leaves from far away
  c.fillStyle = '#5b5145'; c.fillRect(0, 0, w * (BARK + 0.01), h); for (let k = 0; k < 500; k++) { const m = 0.7 + 0.5 * r(), moss = r() < 0.25; c.fillStyle = moss ? `rgb(${Math.round(86 * m)},${Math.round(98 * m)},${Math.round(62 * m)})` : `rgb(${Math.round(134 * m)},${Math.round(122 * m)},${Math.round(104 * m)})`; c.beginPath(); c.ellipse(r() * w * BARK, r() * h, 2 + 5 * r(), 8 + 26 * r(), 0, 0, 7); c.fill(); }
  CARDS.forEach(([a, b], kind) => {
    const cx = ((a + b) / 2) * w, R = ((b - a) / 2) * w, H = h / 2, big = kind === 2, spots = []; for (let k = 0; k < (big ? 150 : 620); k++) { const t = r() * 6.28, d = Math.sqrt(r()) * (0.78 + 0.16 * Math.sin(t * 5 + kind)); spots.push([cx + Math.cos(t) * d * R, H - Math.sin(t) * d * H, t, d]); } spots.sort((p, q) => q[1] - p[1] + (r() - 0.5) * 260); // leaves higher up lie in front
    const bunch = Array.from({ length: 40 }, () => 0.62 + 0.62 * r()); // whole twigs lie in light or in shade
    for (const [x, y, t, d] of spots) { const twig = bunch[(Math.floor((x - cx + R) / (R / 3)) * 7 + Math.floor(y / (h / 6))) % 40], m = twig * (0.62 + 0.55 * r() + 0.15 * d), warm = r(), L = (big ? 44 : 19) * (0.75 + 0.5 * r()), B = L * (big ? 0.32 : 0.36), turn = Math.PI / 2 - t + (r() - 0.5) * 1.7; c.save(); c.translate(x, y); c.rotate(turn); c.fillStyle = `rgb(${Math.round((66 + 38 * warm * warm) * m)},${Math.round((98 + 12 * warm) * m)},${Math.round(44 * m)})`; c.beginPath(); c.moveTo(0, L * 0.5); c.quadraticCurveTo(B, 0, 0, -L * 0.62); c.quadraticCurveTo(-B, 0, 0, L * 0.5); c.fill(); if (big) { c.strokeStyle = `rgba(150,170,96,${0.35 * m})`; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, L * 0.45); c.lineTo(0, -L * 0.5); c.stroke(); } c.restore(); } });
  { const [a, b] = FROND, cx = ((a + b) / 2) * w, half = ((b - a) / 2) * w - 2; c.lineCap = 'round'; for (let y = h - 6, k = 0; y > 6; y -= 7, k++) for (const s of [-1, 1]) { const m = 0.7 + 0.5 * r(); c.strokeStyle = `rgb(${Math.round(84 * m)},${Math.round(110 * m)},${Math.round(50 * m)})`; c.lineWidth = 4; c.beginPath(); c.moveTo(cx, y); c.quadraticCurveTo(cx + s * half * 0.5, y - 14, cx + s * half * (0.8 + 0.2 * r()), y - 40); c.stroke(); } c.strokeStyle = '#8b8f50'; c.lineWidth = 5; c.beginPath(); c.moveTo(cx, h); c.lineTo(cx, 0); c.stroke(); }
}

const tree = (o) => ({ ...o, bark: BARK, cards: CARDS });
const trunk = (high, lean, thick, rand) => { const mid = [lean * 0.4 + (rand() - 0.5) * 0.4, high * 0.5, (rand() - 0.5) * 0.5], fork = [lean, high, (rand() - 0.5) * 0.5]; return { fork, bones: [[[0, -0.8, 0], mid, thick, thick * 0.8], [mid, fork, thick * 0.8, thick * 0.62]] }; };
/** A crown on limbs: clouds spread over a dome, and under it as far down as full (0 to 1) says. high: where the trunk forks; reach: radius; dome: height of the crown; size: of a cloud. skirt: clouds round the foot. */
function crowned({ high, reach, dome, count, lean = 0, thick = 0.3, size = [1.2, 1.9], flat = 0.85, wood = [1, 1, 1], skirt = 0, full = 0.55, which, seed, sprays = 8 }) {
  const rand = rng(seed), { fork, bones } = trunk(high, lean, thick, rand), puffs = [], turn = rand() * 6;
  for (let k = 0; k < count; k++) { const q = (k + 0.5) / count, t = k * 2.39996 + turn, d = reach * Math.sqrt(q) * (0.82 + 0.3 * rand()), y = high + dome * (0.15 + 0.85 * Math.sqrt(Math.max(0, 1 - (d / reach / 1.12) ** 2))) * (1 - full * (k % 3 ? rand() * 0.45 : 0.55 + 0.45 * rand())), e = [fork[0] + Math.cos(t) * d, y, fork[2] + Math.sin(t) * d]; puffs.push([...e, size[0] + (size[1] - size[0]) * rand(), rand() < 0.15 ? 2 : which]); if (k % 2 === 0) bones.push([fork, [e[0] * 0.9 + fork[0] * 0.1, y - 0.5, e[2] * 0.9 + fork[2] * 0.1], thick * 0.36, 0.04]); }
  for (let k = 0; k < skirt; k++) { const t = (k / skirt) * 6.28 + rand(), d = reach * (0.45 + 0.4 * rand()), R = 1.1 + 0.8 * rand(); puffs.push([Math.cos(t) * d, R * 0.5 + (k % 3 === 0 ? 0 : rand()) * Math.min(high, 6) * 0.75, Math.sin(t) * d, R, k % 3 === 0 ? 2 : k % 2]); }
  return tree({ bones, puffs, seed: seed + 1, sprays, flat, wood });
}
/** A palm: a slender ringed trunk and arching leaves, each of four pieces. */
function palm({ high, len, count, thick, lean, seed }) {
  const rand = rng(seed), { fork: [fx, fy, fz], bones } = trunk(high, lean, thick, rand), fronds = [];
  for (let k = 0; k < count; k++) { const age = k / count, t = k * 2.39996, ca = Math.cos(t), sa = Math.sin(t), up = 1.35 - 1.7 * age, l = len * (0.85 + 0.3 * rand()), wide = len * 0.2; let x = 0.1, y = fy; for (let j = 0; j < 4; j++) { const a = Math.max(-1.4, up - 1.5 * ((j + 0.5) / 4) ** 1.4), X = x + (Math.cos(a) * l) / 4, Y = y + (Math.sin(a) * l) / 4, at = (s, h, e) => [fx + ca * s - sa * e, h, fz + sa * s + ca * e]; fronds.push({ p: [at(x, y, -wide), at(x, y, wide), at(X, Y, wide), at(X, Y, -wide)], uv: [...FROND, j / 4, (j + 1) / 4], light: 0.55 + 0.45 * Math.min(1, (j + 1) / 3) * (1 - 0.35 * age) }); x = X; y = Y; } }
  return tree({ bones, fronds, seed, wood: [0.95, 0.9, 0.82] });
}
// From tall forest trees to the bushes at its foot, in metres.
const FOREST = [
  crowned({ high: 6, reach: 4.8, dome: 9.5, count: 30, lean: 0.4, skirt: 15, size: [1.4, 2.4], seed: 3 }), crowned({ high: 5, reach: 5.4, dome: 8.6, count: 30, lean: -0.6, skirt: 16, size: [1.3, 2.6], seed: 15 }),
  crowned({ high: 16, reach: 5, dome: 7.4, count: 20, lean: 0.8, thick: 0.42, size: [1.2, 2.1], flat: 0.7, full: 0.45, wood: [1.35, 1.32, 1.25], skirt: 9, seed: 29 }), crowned({ high: 13, reach: 5.6, dome: 6.6, count: 20, lean: -0.7, thick: 0.4, size: [1.3, 2.1], flat: 0.7, full: 0.35, wood: [1.25, 1.2, 1.1], skirt: 9, seed: 36 }),
  palm({ high: 12, len: 4.4, count: 22, thick: 0.22, lean: 1.2, seed: 41 }), palm({ high: 3.4, len: 5, count: 24, thick: 0.36, lean: 0.2, seed: 53 }),
  crowned({ high: 2, reach: 4.8, dome: 7.4, count: 24, skirt: 16, size: [1.2, 2.2], seed: 62 }), crowned({ high: 1.4, reach: 5.2, dome: 5.4, count: 22, lean: 0.3, skirt: 17, size: [1.1, 2], which: 2, seed: 77 })];
const PARK = [crowned({ high: 3.2, reach: 5.6, dome: 3.6, count: 20, lean: 0.5, thick: 0.3, size: [1.3, 1.9], flat: 0.7, full: 0.3, seed: 81 }), crowned({ high: 2.2, reach: 3.1, dome: 5.2, count: 18, lean: -0.2, thick: 0.22, size: [1.1, 1.7], seed: 94 }), crowned({ high: 3.4, reach: 3.8, dome: 6.4, count: 21, lean: 0.3, thick: 0.26, size: [1.1, 1.9], seed: 107 }), palm({ high: 7.5, len: 4.2, count: 20, thick: 0.2, lean: 0.9, seed: 113 })];

/** Trees near the road, at x, y, x, y ... */
export function parkTrees(C, group, flood, places) {
  plant(C, group, leafy(canvasTexture(2048, 512, drawLeaves, { wrap: false }), [1.2, 1.2, 1.0], flood, 0.25), places, PARK.map(clump), { name: 'jungle', size: [0.8, 1.3], tint: [[0.9, 1.22], [0.8, 1]], side: 500, reach: 110 });
}

/** A picture of one tree seen from the side: its sprays are laid one over the other, the far ones first, each a flat piece of the leaf picture. Returns metres of height in the picture. */
function portrait(c, x0, size, o, sheets) {
  const [g] = clump(o), p = g.attributes.position.array, uv = g.attributes.uv.array, col = g.attributes.color.array, n = g.attributes.position.count, W = sheets[0].width, H = sheets[0].height; let top = 0, side = 0; for (let k = 0; k < n; k++) { top = Math.max(top, p[k * 3 + 1]); side = Math.max(side, Math.abs(p[k * 3])); }
  const high = Math.max(top, side * 2) * 1.03, s = size / high, X = (k) => x0 + size / 2 + p[k * 3] * s, Y = (k) => size - p[k * 3 + 1] * s, first = n - (o.fronds?.length || 0) * 4 - (o.puffs?.length || 0) * (o.sprays || 9) * 4, parts = [];
  c.save(); c.beginPath(); c.rect(x0 + 4, 2, size - 8, size); c.clip(); c.lineCap = 'round'; (o.bones || []).forEach(([a, b, r0, r1], i) => { const v = i < 2 ? 0.62 : 0.42; /* limbs inside a crown stand in its shade */ c.strokeStyle = `rgb(${[122, 110, 94].map((q, j) => Math.round(Math.min(255, q * v * o.wood[j]))).join()})`; c.lineWidth = Math.max(1.5, (r0 + r1) * s); c.beginPath(); c.moveTo(x0 + size / 2 + a[0] * s, size - a[1] * s); c.lineTo(x0 + size / 2 + b[0] * s, size - b[1] * s); c.stroke(); });
  let zmin = Infinity, zmax = -Infinity; for (let k = first; k < n; k += 4) { const z = (p[k * 3 + 2] + p[k * 3 + 8]) / 2; parts.push([z, k]); zmin = Math.min(zmin, z); zmax = Math.max(zmax, z); } parts.sort((a, b) => a[0] - b[0]);
  for (const [z, k] of parts) {
    const light = ((col[k * 3] + col[k * 3 + 6]) / 2) * (0.62 + 0.38 * ((z - zmin) / (zmax - zmin + 0.01))), sheet = sheets[Math.min(sheets.length - 1, Math.max(0, Math.round(light * sheets.length) - 1))], u0 = Math.min(uv[k * 2], uv[k * 2 + 2]), u1 = Math.max(uv[k * 2], uv[k * 2 + 2]), flip = uv[k * 2] > uv[k * 2 + 2], v0 = uv[k * 2 + 1], v1 = uv[k * 2 + 5], sw = (u1 - u0) * W, sh = (v1 - v0) * H;
    const A = flip ? k + 2 : k + 3, B = flip ? k + 3 : k + 2, D = flip ? k + 1 : k; /* the corners at the top left, top right and bottom left of the piece */ c.setTransform((X(B) - X(A)) / sw, (Y(B) - Y(A)) / sw, (X(D) - X(A)) / sh, (Y(D) - Y(A)) / sh, X(A), Y(A)); c.drawImage(sheet, u0 * W, (1 - v1) * H, sw, sh, 0, 0, sw, sh);
  }
  c.setTransform(1, 0, 0, 1, 0, 0); c.restore();
}
/** What woods.js needs to show this forest: the pictures side by side, how wide each is for its height, and which of them a tree of the map becomes. */
export function jungle() {
  const S = 512, leaves = canvas(2048, 512, drawLeaves), sheets = Array.from({ length: 8 }, (_, k) => canvas(2048, 512, (c, w, h) => { c.drawImage(leaves, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = `rgba(10,15,6,${(1 - (k + 1) / 8).toFixed(3)})`; c.fillRect(0, 0, w, h); }));
  const map = canvasTexture(S * FOREST.length, S, (c, w, h) => { c.fillStyle = 'rgba(48,66,28,0.004)'; c.fillRect(0, 0, w, h); FOREST.forEach((o, k) => portrait(c, k * S, S, o, sheets)); }, { wrap: false });
  // front: at the edge of the wood, where leaves reach the ground. h: height in metres on the map of trees.
  const pick = (kind, h, u) => (kind > 6 ? (u < 0.12 ? [6, h * 0.62] : u < 0.18 ? [5, h * 1.05] : u < 0.4 ? [1 + (u < 0.29), h * 1.05] : [7 + (u < 0.72), h * 0.9]) : u < 0.06 ? [3 + (u < 0.03), h * 1.3] : u < 0.13 ? [5, h] : [1 + (u < 0.6), h]);
  return { map, shape: [0.86, 0.86, 0.8, 0.8, 0.8, 0.86, 0.9, 0.95], pick };
}
