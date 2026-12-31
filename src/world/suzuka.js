// Suzuka on its mapped spots: the pit building stepping down the hill, V1 and V2 across the straight, the stands on their earth banks, the big wheel and the amusement park.
// Plans, colours, rows and roofs are read off the satellite picture and the map. No heights are published there: storeys, roof heights and the wheel (about 50 m across,
// from its slanted outline in the picture) are judged by eye, and so are the number of its cabins, how full each stand is, the cloths on the rails and the colours of the park's small houses.
import * as THREE from 'three';
import { NOISE, canvasTexture, flooded, geometry, patch, pitBuilding, rng, smooth, toWall } from './util.js';
import { outsideLane } from '../sim/pit.js';
import { outlines } from './barriers.js';
import { clump, leafy, plant } from './clumps.js';
import { wettable } from './wet.js';
import { Kit, SCALE, along, frame } from './build.js';
import { seatLine } from './seating.js';
import { makeLake } from './lake.js';
import { crossings } from './structures.js';
import { PIPE, Site, banner, facing, hash, lamps, marquee, r, rail, small } from './stands.js';

const PRINTS = [['#c4161f', '#f4f2ec', 'SUZUKA CIRCUIT'], ['#e9e7e0', '#17181b', 'JAPANESE GRAND PRIX'], ['#17181b', '#e9e9e6', 'FORMULA 1'], ['#e9e7e0', '#b3121c', '鈴鹿サーキット'], ['#14203f', '#e9e9e6', 'SUZUKA 1962'], ['#0f6b5c', '#eef0ea', '日本グランプリ'], ['#b3121c', '#f4f2ec', 'がんばれニッポン'], ['#dcd8cc', '#14203f', 'S CURVES  SPOON  130R']];
const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** The open stands, in the order of the map (scenery.json). Every one is rows of concrete steps on an earth bank or a frame. blocks: [share of the length, rows, how full]. */
const bank = (name, blocks, more) => ({ name, blocks, base: 1.6, rise: 0.36, gap: 9, step: '#b9b5a9', seat: 'plank', tint: '#a08a68', back: 'turf', prints: [0, 1], flags: 4, ...more });
export const BANKS = {
  2: bank('L', [[1, 10, 0.5]], { base: 1.1, rise: 0.3, gap: 16, step: '#8d8a74', seat: 'lawn', prints: [7], flags: 5 }),
  4: bank('Q2 west', [[1, 19, 0.96]], { base: 3.4, rise: 0.46, gap: 8, step: '#a9adb0', seat: 'chair', tint: '#8b9298', back: 'frame', prints: [2, 0], flags: 3 }),
  5: bank('Q2 middle', [[1, 19, 0.93]], { base: 3.9, rise: 0.46, gap: 8, step: '#a4a8ac', seat: 'chair', tint: '#9aa0a5', back: 'frame', prints: [1, 5], flags: 3 }),
  6: bank('Q2 east', [[1, 18, 0.97]], { base: 6.6, rise: 0.46, gap: 9.2, step: '#a9adb0', seat: 'chair', tint: '#7f868d', back: 'frame', prints: [6, 2], flags: 2 }),
  7: bank('Q1', [[0.52, 11, 0.95], [0.48, 11, 0.89]], { base: 1.9, rise: 0.38, gap: 7.8, step: '#b7aa94', tint: '#a88d68', prints: [3, 0] }),
  8: bank('R', [[0.36, 22, 0.94], [0.64, 22, 0.97]], { base: 2.1, rise: 0.38, gap: 7.7, step: '#b5a78f', tint: '#b0946c', back: 'wall', prints: [0, 2, 1], flags: 6 }),
  9: bank('S', [[1, 23, 0.92]], { base: 2.4, rise: 0.4, gap: 10.8, step: '#c3b69e', tint: '#b99c72', back: 'wall', prints: [4, 0], flags: 4 }),
  10: bank('A1', [[1, 19, 0.9]], { base: 1.2, rise: 0.33, gap: 11, step: '#5f8a74', seat: 'chair', tint: '#4b7c66', prints: [5, 0], flags: 5 }),
  11: bank('A1 end', [[1, 9, 0.72]], { base: 1.0, rise: 0.33, gap: 12, step: '#688f7a', seat: 'chair', tint: '#53836d', prints: [2], flags: 1 }),
  12: bank('B2 east', [[1, 16, 0.94]], { base: 3.2, rise: 0.47, gap: 8.4, step: '#7fa592', seat: 'chair', tint: '#5d8a75', back: 'frame', prints: [0, 3], flags: 3 }),
  13: bank('B1 and B2', [[1, 21, 0.96]], { base: 2.6, rise: 0.47, gap: 8, step: '#86a998', seat: 'chair', tint: '#64917c', back: 'frame', prints: [1, 0, 6], flags: 5 }),
  14: bank('D5', [[0.3, 18, 0.88], [0.7, 14, 0.94]], { base: 1.8, rise: 0.36, gap: 8.6, step: '#cfc6b3', seat: 'step', prints: [7, 2], flags: 2 }),
  15: bank('D1 to D4', [[0.17, 12, 0.93], [0.31, 8, 0.86], [0.2, 15, 0.95], [0.32, 15, 0.9]], { base: 1.7, rise: 0.36, gap: 10, step: '#d3cab8', seat: 'step', prints: [6, 0, 7], flags: 8 }),
  16: bank('C', [[0.24, 22, 0.88], [0.4, 23, 0.95], [0.36, 23, 0.97]], { base: 1.9, rise: 0.34, gap: 9.6, step: '#4f8069', seat: 'chair', tint: '#3f705b', back: 'wall', prints: [0, 5, 1, 3], flags: 10 }),
  17: bank('E south', [[0.55, 18, 0.96], [0.45, 18, 0.88]], { base: 2.2, rise: 0.4, gap: 7.4, step: '#a7a49a', seat: 'bench', tint: '#c9ccca', prints: [2, 7], flags: 4 }),
  18: bank('E north', [[1, 14, 0.9]], { base: 1.9, rise: 0.38, gap: 7, step: '#b1a996', seat: 'bench', tint: '#c3bfae', prints: [0], flags: 3 }),
  19: bank('G bridge', [[1, 12, 0.82]], { base: 3.6, rise: 0.36, gap: 9.3, step: '#8e8f8c', seat: 'bench', tint: '#d9dbd8', prints: [4, 1], flags: 3 }),
  20: bank('I', [[1, 13, 0.97]], { base: 2.3, rise: 0.38, gap: 6.4, step: '#8b8a84', seat: 'bench', tint: '#dcd9cd', prints: [3, 0], flags: 3 }),
  21: bank('M terrace', [[1, 6, 0.55]], { base: 1.0, rise: 0.34, gap: 15, step: '#9a8f77', seat: 'lawn', prints: [7], flags: 3 }),
  22: bank('G 130R', [[1, 12, 0.93]], { base: 2.6, rise: 0.36, gap: 9.8, step: '#93938f', seat: 'bench', tint: '#cfd2d0', prints: [7, 0], flags: 4 }),
  23: bank('P terrace', [[1, 9, 0.6]], { base: 1.3, rise: 0.32, gap: 14, step: '#84846a', seat: 'lawn', prints: [2, 3], flags: 4 }) };
/** The three that belong together on the main straight have builders of their own. */
export const MAIN = { 0: 'V2', 1: 'VIP', 3: 'V1' };
export const WHEEL = { x: 558, y: 255, r: 25, hub: 28.5, cabins: 32, ux: -0.6, uy: 0.8 };

/** Mown grass on the banks the stands are cut into; the ground itself has no such banks in the height data. */
const turf = (flood) => flooded(patch(new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide }), 'suzukaTurf', { vertHead: 'varying vec3 vT;', vert: { begin_vertex: '@\nvT = position;' }, fragHead: `varying vec3 vT; ${NOISE}`,
  frag: { color_fragment: '@\n{ vec2 q = vT.xz; float n = 0.5 * nNoise(q * 0.9) + 0.3 * nNoise(q * 4.1) + 0.2 * nNoise(vec2(q.x + q.y, vT.y) * 11.0); diffuseColor.rgb = mix(vec3(0.072, 0.074, 0.022), vec3(0.150, 0.118, 0.046), smoothstep(0.3, 0.68, n)) * (0.66 + 0.6 * nNoise(q * 0.13)); }' } }), flood, 0.08);

/** The kerbs as they are painted here, over the plain ones of circuit.js. Where cars run wide: a white edge, a thin blue line, a row of short red and white stripes, a row of green with white wedges, a white line and a broad green band. On the inside of a corner only a strip of green behind the kerb.
 * Every row ends so many metres from the road, as read off pictures against the width the kerbs have in the data. */
const ROWS = { white: 0.27, blue: 0.36, red: 0.94, green: 1.72, line: 1.83 }, WIDE = 1.45, STRIPE = 0.3, REACH = 3.4; // WIDE: kerbs at least this wide are the ones cars run out over. REACH: as far from the road as the paint goes; the tall grass begins behind it
export function kerbRuns(T) {
  const runs = []; for (const side of [1, -1]) { const k = side > 0 ? T.kerbL : T.kerbR; let a = -1; for (let i = 0; i <= T.n; i++) { const on = i < T.n && k[i] > 0.5; if (on && a < 0) a = i; if (on || a < 0) continue; const w = Math.max(...k.slice(a, i)); if (i - a > 4) runs.push({ side, from: a, to: i - 1, w, out: w > WIDE }); a = -1; } } return runs;
}
function kerbs(C, flood) {
  const T = C.track, pos = [], row = [], idx = []; for (const { side, from, to, w, out } of kerbRuns(T)) {
    const more = out ? 5 : 3, edge = side > 0 ? T.wl : T.wr, n = to - from + 2 * more, steps = out ? [0, ROWS.white, w * 0.5, w, w + 0.1, w + 0.42, w + 0.9, w + 1.35] : [w - 0.04, w + 0.1, w + 0.42, w + 0.75], cols = steps.length + 1; let last = false; // the green runs on a little past both ends of the kerb and tapers off there
    for (let q = 0; q <= n; q++) {
      const i = (from - more + q + T.n) % T.n, a = edge[i], end = Math.min(q, n - q), room = toWall(T, i, side, true) - a - 0.5, full = out ? REACH : w + 1.05 + 0.12 * Math.sin(i * 0.9) + 0.09 * Math.sin(i * 2.3), far = Math.max(w + 0.06, Math.min(room, w + (full - w) * smooth(0, out ? 7 : 9, end))), on = q >= more && q <= n - more, b = pos.length / 3; let clear = room > w && (on || !out);
      const top = (d) => (!on ? 0.012 : d < w * 0.25 ? 0.002 + 0.102 * (d / w) : 0.0275 + 0.0275 * Math.min(1, (d / w - 0.25) / 0.75)); // the kerb of circuit.js, which this lies on
      for (const s of [...steps, far]) { const d = Math.min(s, far), x = T.x[i] - T.ty[i] * side * (a + d), y = T.y[i] + T.tx[i] * side * (a + d), land = C.groundZ(x, y) + 0.03, own = T.heightAt(i, side * (a + d)) + top(d) + 0.007, f = smooth(w, w + 0.55, d); if (outsideLane(C.lane, x, y) < 0.4) clear = false; pos.push(x, d <= w ? own : Math.max(land, own * (1 - f) + land * f), -y); row.push(d, i * T.step, out ? w : -w, far - d); }
      if (clear && last) for (let c = 0; c + 1 < cols; c++) { const p = b - cols + c, e = b + c; idx.push(...(side > 0 ? [p, p + 1, e, p + 1, e + 1, e] : [p, e, p + 1, p + 1, e, e + 1])); } last = clear;
    }
  }
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.66, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -8, side: THREE.DoubleSide }), at = (v) => v.toFixed(2); patch(mat, 'suzukaKerbs', { vertHead: 'attribute vec4 aRow; varying vec4 vRow; varying vec2 vG;', vert: { begin_vertex: '@\nvRow = aRow; vG = position.xz;' }, fragHead: `varying vec4 vRow; varying vec2 vG; ${NOISE}`,
    frag: { color_fragment: `@
      { float d = vRow.x, s = vRow.y, aa = fwidth(d) + 0.004, as = fwidth(s) / ${at(2 * STRIPE)}, ph = fract(s / ${at(2 * STRIPE)}), blur = clamp(as * 1.3 - 0.25, 0.0, 1.0);
        vec3 white = vec3(0.80, 0.79, 0.765), red = vec3(0.60, 0.030, 0.055), green = vec3(0.026, 0.28, 0.105), c = green;
        if (vRow.z > 0.0) {
          float mid_ = abs(ph - 0.5), stripe = mix(smoothstep(0.25 - as, 0.25 + as, mid_), 0.5, blur), u = clamp((d - ${at(ROWS.red)}) / ${at(ROWS.green - ROWS.red)}, 0.0, 1.0), wedge = mix(smoothstep(0.27 * u + as, 0.27 * u - as, mid_), 0.54 * u, blur); // a wedge starts as a point at a white stripe and widens to the line
          c = mix(white, vec3(0.055, 0.30, 0.56), smoothstep(${at(ROWS.white)} - aa, ${at(ROWS.white)} + aa, d)); c = mix(c, mix(white, red, stripe), smoothstep(${at(ROWS.blue)} - aa, ${at(ROWS.blue)} + aa, d)); c = mix(c, mix(green, white, wedge), smoothstep(${at(ROWS.red)} - aa, ${at(ROWS.red)} + aa, d)); c = mix(c, white, smoothstep(${at(ROWS.green)} - aa, ${at(ROWS.green)} + aa, d)); c = mix(c, green, smoothstep(${at(ROWS.line)} - aa, ${at(ROWS.line)} + aa, d));
        }
        float broad = nNoise(vG * 0.35), mid = nNoise(vG * 1.9), fine = mix(0.5, nNoise(vG * 31.0), 1.0 - smoothstep(0.02, 0.2, aa)), skid = smoothstep(0.62, 0.9, nNoise(vec2(s * 0.09, d * 3.1))) * smoothstep(2.4, 0.6, d);
        c *= (0.80 + 0.16 * broad + 0.12 * mid) * (0.90 + 0.2 * fine); c = mix(c, vec3(0.045), 0.42 * skid); c = mix(c, vec3(0.20, 0.17, 0.12), smoothstep(0.75, 0.0, vRow.w) * smoothstep(0.3, 0.75, mid) * 0.75); diffuseColor.rgb = c; }`, // rubber where tyres cross it, dust from the gravel at its outer edge
      lights_physical_fragment: '@\nmaterial.specularF90 *= mix(0.3, 1.0, uWet);' } });
  wettable(mat, 'edge'); flooded(mat, flood, 0.35); const m = new THREE.Mesh(geometry(pos, idx, { aRow: [row, 4] }), mat); m.name = 'kerbs'; m.receiveShadow = true; m.renderOrder = 1; return m;
}

/** Where the barrier is wrapped in sheets of red, white and green, as [from, to, side], in metres along the lap. Spoon, the S curves, Dunlop and the chicane are seen on pictures from the cars; the outside of the hairpin is a guess. */
export const WRAPPED = [[1395, 1478, 1], [1885, 2085, -1], [2868, 2970, -1], [4105, 4215, 1], [5396, 5421, 1]];
const BLOCK = 1.7; // m of each colour
/** The barrier's own line along these stretches only: working out all of it a second time would take too long. */
export function wrappedLines(C) {
  const T = C.track, all = []; for (const [from, to, side] of WRAPPED) {
    const spots = []; for (let s = from; s <= to; s += 12) { const p = T.posAt(s); spots.push([p.x, p.y]); }
    const near = (x, y) => spots.some(([a, b]) => (a - x) ** 2 + (b - y) ** 2 < 75 * 75), bits = C.json.walls.flatMap((w) => { const out = []; let run = []; for (let k = 0; k <= w.length; k += 2) if (k < w.length && near(w[k], w[k + 1])) run.push(w[k], w[k + 1]); else { if (run.length > 12) out.push(run); run = []; } return out; });
    for (const P of outlines({ ...C, json: { ...C.json, walls: bits } })) { let run = []; P.forEach((p, k) => { const s = p.i * T.step, on = p.side === side && !p.cut && s >= from && s <= to && k > 2 && k < P.length - 3; if (on) run.push(p); if (!on || k === P.length - 1) { if (run.length > 4) all.push(run); run = []; } }); }
  }
  return all;
}
function wraps(C, flood) {
  const pos = [], uv = [], idx = [], shape = [[-0.06, -0.12], [-0.09, 0.5], [-0.05, 1.05], [0.06, 1.1], [0.46, 1.09], [0.48, 0.6]], m = shape.length; // [away from the track, up]: over the front and the top of the barrier, a hand in front of it
  wrappedLines(C).forEach((P, q) => { const b = pos.length / 3; P.forEach((p, k) => {
    let up = 0; shape.forEach(([o, h], j) => { if (j) up += Math.hypot(o - shape[j - 1][0], h - shape[j - 1][1]); const out = o + (j && j < 4 ? 0.025 * Math.sin(k * 2.7 + j) : 0); pos.push(p.x + p.nx * out, p.z + h + (j > 1 ? 0.02 * Math.sin(k * 1.9) : 0), -(p.y + p.ny * out)); uv.push(p.s + q * 340, up); });
    if (k) for (let j = 0; j + 1 < m; j++) { const a = b + (k - 1) * m + j, e = a + m; idx.push(a, e, a + 1, a + 1, e, e + 1); }
  }); });
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.62, side: THREE.DoubleSide }); patch(mat, 'suzukaWraps', { vertHead: 'varying vec2 vW;', vert: { begin_vertex: '@\nvW = uv;' }, fragHead: `varying vec2 vW; ${NOISE}
      vec3 sheet(float k) { float m = mod(k, 3.0), h = nHash(vec2(k, 7.0)); vec3 c = m < 0.5 ? vec3(0.74, 0.715, 0.66) : m < 1.5 ? vec3(0.50, 0.028, 0.026) : vec3(0.014, 0.125, 0.060); if (nHash(vec2(k, 3.0)) > 0.965) c = vec3(0.62, 0.16, 0.03); return c * (0.74 + 0.36 * h); }`, // one in thirty has been replaced by an orange one
    frag: { color_fragment: `@
      { float b = vW.x / ${BLOCK.toFixed(2)}, k = floor(b), f = b - k, aa = fwidth(b) + 0.004, near_ = 1.0 - smoothstep(0.03, 0.2, fwidth(vW.x)); vec3 c = mix(sheet(k), sheet(k + 1.0), smoothstep(1.0 - aa, 1.0, f));
        float dirt = nNoise(vec2(vW.x * 0.9, vW.y * 2.5)), fold = nNoise(vec2(vW.x * 5.0 + vW.y, vW.y * 0.8)); c *= mix(1.0, 0.86 + 0.28 * fold, near_) * (0.86 + 0.18 * dirt); c = mix(c, vec3(0.115, 0.10, 0.075), smoothstep(0.42, 0.02, vW.y) * (0.35 + 0.5 * dirt)); c = mix(c, vec3(0.03), smoothstep(0.66, 0.86, nNoise(vec2(vW.x * 0.35, vW.y * 6.0))) * 0.35);
        c *= 1.0 - 0.4 * near_ * smoothstep(0.02, 0.0, min(f, 1.0 - f) * ${BLOCK.toFixed(2)}); diffuseColor.rgb = c; }` } }); // folds, mud from below, black marks and the seams
  flooded(mat, flood, 0.35); const o = new THREE.Mesh(geometry(pos, idx, { uv: [uv, 2] }), mat); o.name = 'wraps'; o.castShadow = o.receiveShadow = true; return o;
}

/** The two earth banks the road drops between on the way out of Spoon: the height data is too coarse for them. On the left the land the corner lies on, cut off steeply beside the road; on the right a wooded hill with a bare face.
 * crest: height of its top above the sea of the data; steep: metres up for every metre away from the road; top: metres of crest; back: how it falls away behind; reach: where it has to end; ease: metres it takes to rise at either end. */
export const BANKS_AT_SPOON = [{ from: 4052, to: 4432, side: 1, crest: 8.4, steep: 0.74, top: 9, back: 0.16, reach: 62, ease: [70, 60] }, { from: 4206, to: 4356, side: -1, crest: 5.6, steep: 1.05, top: 5, back: 0.42, reach: 33, ease: [34, 46] }];
const FOOT = 0.9; // m from the face of the barrier to the foot of the bank
/** How high such a bank stands above the road, o metres behind its foot, at s metres along the lap where the road is `road` high. */
export function bankHeight(b, s, o, road) {
  const lumps = 0.5 * Math.sin(s * 0.071 + 1) + 0.35 * Math.sin(s * 0.19 + o * 0.11) + 0.16 * Math.sin(s * 0.53 + o * 0.4), full = Math.max(0, (b.crest + lumps - road) * smooth(0, b.ease[0], s - b.from) * smooth(0, b.ease[1], b.to - s)), wide = full / b.steep, rise = o < wide ? full * (1 - (1 - o / wide) ** 1.35) : full;
  return Math.max(0, rise - Math.max(0, o - wide - b.top) * b.back) * smooth(0, 6, b.reach - o);
}
const EVERY = 4; // m between two cross sections of a bank
/** Where the foot of a bank runs: for every cross section the metres along the lap, the point of the track beside it and how far from its middle. */
function footOf(T, b) {
  const raw = Array.from({ length: Math.round((b.to - b.from) / EVERY) + 1 }, (_, k) => { const s = b.from + EVERY * k, i = Math.round(s / T.step) % T.n; return { s, i, d: toWall(T, i, b.side, true) + FOOT }; });
  return raw.map(({ s, i, d }, k) => { const about = raw.slice(Math.max(0, k - 2), k + 3); return { s, i, d: Math.max(d, about.reduce((v, q) => v + q.d, 0) / about.length) }; }); // the barrier is measured on a grid of half metres: without this the foot of the bank would be a saw
}
/** The point o metres behind that foot, on top of the bank or of the ground, whichever is higher. */
function onBank(C, b, { s, i, d }, o) {
  const T = C.track, u = b.side * (d + o), x = T.x[i] - T.ty[i] * u, y = T.y[i] + T.tx[i] * u, land = C.groundZ(x, y) - 0.4, h = bankHeight(b, s, o, T.z[i]); return { x, y, z: h < 0.05 ? land : Math.max(land, T.z[i] + h - 0.3) };
}
function spoonBanks(C, flood) {
  const pos = [], idx = [], at = [], O = [0, 1, 2.2, 3.6, 5.2, 7, 9, 11.5, 14.5, 18, 23, 28, 33, 42, 52, 62]; for (const b of BANKS_AT_SPOON) {
    const cols = O.filter((o) => o <= b.reach), m = cols.length, base = pos.length / 3;
    footOf(C.track, b).forEach((foot, k) => cols.forEach((o, j) => { const { x, y, z } = onBank(C, b, foot, o); pos.push(x, z, -y); at.push(foot.s, o, b.side < 0 ? 1 : 0.25); if (k && j) { const e = base + k * m + j, a = e - m; idx.push(...(b.side > 0 ? [a - 1, a, e - 1, a, e, e - 1] : [a - 1, e - 1, a, a, e - 1, e])); } }));
  }
  const mat = new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide }); patch(mat, 'spoonBanks', { vertHead: 'attribute vec3 aAt; varying vec3 vAt; varying float vSteep;', vert: { begin_vertex: '@\nvAt = vec3(aAt.x, aAt.y * 1.25, aAt.z); vSteep = 1.0 - abs(normal.y);' }, fragHead: `varying vec3 vAt; varying float vSteep; ${NOISE}`,
    frag: { color_fragment: `@
      { vec2 q = vAt.xy + 1.3 * vec2(nNoise(vAt.xy * 0.4), nNoise(vAt.yx * 0.4 + 5.0)); float near_ = 1.0 - smoothstep(0.03, 0.25, max(fwidth(vAt.x), fwidth(vAt.y))), n = 0.5 * nNoise(q * 0.16) + 0.3 * nNoise(q * 0.62) + 0.2 * nNoise(q * 2.3), tuft = smoothstep(0.5, 0.78, nNoise(q * vec2(0.42, 0.6) + 7.0)), clod = nNoise(q * 1.1 + 2.0), fine = mix(0.5, 0.5 * nNoise(q * 5.3) + 0.5 * nNoise(q * vec2(17.0, 8.0)), near_);
        vec3 c = mix(vec3(0.050, 0.050, 0.016), vec3(0.128, 0.092, 0.036), smoothstep(0.3, 0.66, n)); c = mix(c, vec3(0.050, 0.066, 0.014), smoothstep(0.48, 0.8, nNoise(q * 0.075 + 3.0)) * 0.75); c = mix(c, vec3(0.026, 0.025, 0.013), tuft * 0.8); c = mix(c, vec3(0.090, 0.058, 0.032), smoothstep(0.66, 0.85, clod) * 0.45);
        c = mix(c, vec3(0.082, 0.058, 0.036) * (0.55 + 0.8 * clod), vAt.z * smoothstep(0.14, 0.34, vSteep)); diffuseColor.rgb = c * (0.55 + 0.75 * fine); }` } }); // tussocks of old grass, some green coming through, dark scrub, and bare earth where it is steep
  flooded(mat, flood, 0.08); const o = new THREE.Mesh(geometry(pos, idx, { aAt: [at, 3] }), mat); o.name = 'spoon'; o.receiveShadow = o.castShadow = true; return o;
}

/** The grass comes right up to the white line here, but the map of the ground shows a metre or two of asphalt beside much of it. Where grass or gravel begins soon behind such a strip, this covers it with turf, ragged at both edges and dusty where cars have been over it. */
const VERGE = { from: 0.1, most: 2.75 }; // m from the line: where it begins, and how far the map may show asphalt before it counts as run-off that is really there
export function vergeWidths(C, side) {
  const T = C.track, g = C.json.ground, edge = side > 0 ? T.wl : T.wr, kerb = side > 0 ? T.kerbL : T.kerbR, bridges = crossings(C), raw = new Float32Array(T.n);
  for (let i = 0; i < T.n; i++) {
    const s = i * T.step, at = (d) => [T.x[i] - T.ty[i] * side * (edge[i] + d), T.y[i] + T.tx[i] * side * (edge[i] + d)]; if (kerb[i] > 0.5 || bridges.some((q) => Math.min(Math.abs(s - q.over), Math.abs(s - q.under)) < 45)) continue;
    let w = 0; for (let d = 0.75; d <= VERGE.most; d += 0.5) { const [x, y] = at(d), kind = C.surf[Math.floor((y - g.y0) / g.g) * g.w + Math.floor((x - g.x0) / g.g)]; if (kind === 0) continue; if (kind > 1) w = d + 0.35; break; }
    if (w > toWall(T, i, side, true) - edge[i] - 0.1 || outsideLane(C.lane, ...at(w)) < 0.6 || outsideLane(C.lane, ...at(0)) < 0.6) w = 0; raw[i] = w;
  }
  return raw.map((_, i) => { let v = 0; for (let k = -3; k <= 3; k++) v += raw[(i + k + T.n) % T.n] / 7; return kerb[i] > 0.5 || !raw[i] ? 0 : v; });
}
function verges(C, flood) {
  const T = C.track, pos = [], row = [], idx = []; for (const side of [1, -1]) {
    const edge = side > 0 ? T.wl : T.wr, wide = vergeWidths(C, side); let last = false; for (let i = 0; i <= T.n; i += 2) {
      const k = i % T.n, w = wide[k], on = w > 0.45, b = pos.length / 3; if (on) for (const d of [VERGE.from, w * 0.5, w]) { const u = side * (edge[k] + d), x = T.x[k] - T.ty[k] * u, y = T.y[k] + T.tx[k] * u, own = T.heightAt(k, u) + 0.018, land = C.groundZ(x, y) + 0.03; pos.push(x, d === VERGE.from ? own : Math.max(land, d < 1 ? own : land), -y); row.push(d, w); }
      if (on && last) for (let c = 0; c < 2; c++) { const p = b - 3 + c, e = b + c; idx.push(...(side > 0 ? [p, p + 1, e, p + 1, e + 1, e] : [p, e, p + 1, p + 1, e, e + 1])); } last = on;
    }
  }
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -6, side: THREE.DoubleSide }); patch(mat, 'suzukaVerges', { vertHead: 'attribute vec2 aRow; varying vec2 vRow, vG;', vert: { begin_vertex: '@\nvRow = aRow; vG = position.xz;' }, fragHead: `varying vec2 vRow, vG; ${NOISE}`,
    frag: { color_fragment: `@
      { float near_ = 1.0 - smoothstep(0.02, 0.2, fwidth(vRow.x)), edge_ = nNoise(vG * 1.3) * 0.7 + nNoise(vG * 7.0) * 0.3; if (vRow.x < ${VERGE.from.toFixed(2)} + 0.24 * edge_ * edge_ || vRow.x > vRow.y - 0.55 * edge_) discard;
        float n = 0.55 * nNoise(vG * 0.09) + 0.3 * nNoise(vG * 0.7) + 0.15 * nNoise(vG * 3.1), fine = mix(0.5, nNoise(vG * 23.0), near_), worn = smoothstep(0.55, 0.8, nNoise(vG * vec2(0.13, 0.17) + 9.0)) * smoothstep(1.7, 0.2, vRow.x);
        vec3 c = mix(vec3(0.078, 0.082, 0.024), vec3(0.150, 0.118, 0.046), smoothstep(0.32, 0.66, n)); c = mix(c, vec3(0.150, 0.122, 0.082), 0.75 * worn); diffuseColor.rgb = c * (0.62 + 0.62 * fine); }` } });
  flooded(mat, flood, 0.1); const m = new THREE.Mesh(geometry(pos, idx, { aRow: [row, 2] }), mat); m.name = 'verges'; m.receiveShadow = true; return m;
}

/** Spring: cherry trees in flower, and trees along the edge of the woods that have no leaves yet, as x, y, x, y ... The cherries stand in one row above the barrier outside Turn 2; the row is on the satellite picture, and that these are the cherries of the photographs is a guess. */
export const CHERRIES = [1031, -393, 1034, -401, 1030, -409, 1033, -417, 1029, -425, 1032, -433, 1028, -441, 1030, -449, 1027, -457, 1030, -465, 1028, -473];
export const LEAFLESS = [934, -395, 917, -493, 877, -473, 858, -464, 821, -388, 770, -329, 705, -287, 644, -360, 670, -281, 588, -310, 239, 125, 212, 116, 200, 115, 98, 42, 46, 62, 79, 13, 11, 27, 5, 8, 33, -36, -22, -22, -43, -25, -50, -116, -95, -30, -136, -124, -166, -104, -220, -15, -208, 4, -219, 20, -238, 171, -260, 222, -261, 242, -253, 285, -259, 293, -273, 280, -287, 248, -335, 190, -499, 153, -533, 168, -552, 171, -570, 173, -646, 252, -660, 261, -674, 267, -737, 252, -766, 279, -705, 342, -855, 571, -876, 574, -632, 151, -456, 134, -392, 113, -371, 65, -328, 91, -293, 86, -275, 84, -243, 72, -158, -9, -53, -16, 61, 84, 160, 178, 165, 198];
const ON_BANKS = [[4112, 13], [4139, 19], [4158, 15], [4184, 17], [4203, 23], [4226, 18], [4251, 21], [4270, 17], [4296, 23], [4327, 18], [4361, 20]], ON_HILL = [[4229, 9], [4237, 14], [4246, 7.5], [4255, 12], [4263, 8], [4272, 15], [4281, 9], [4292, 7], [4300, 13], [4311, 8.5], [4322, 11]]; // [metres along the lap, metres behind the foot of the bank]
const BARK = 0.1, FLOWERS = [[0.12, 0.4], [0.41, 0.69]], TWIGS = [[0.7, 0.99]]; // where bark, two sprays of flowers and one of bare twigs lie in the picture, from left to right
function drawSprays(c, w, h) {
  const r = rng(404), twig = (x, y, turn, long, thick, tint, tips) => { for (let q = 0; q < 6; q++) { const u = x + (Math.sin(turn) * long) / 6, v = y - (Math.cos(turn) * long) / 6; c.strokeStyle = tint; c.lineWidth = thick * (1 - q * 0.12); c.beginPath(); c.moveTo(x, y); c.lineTo(u, v); c.stroke(); x = u; y = v; turn += (r() - 0.5) * 0.45; tips?.push([x, y, turn]); } }; c.lineCap = 'round';
  c.fillStyle = 'rgba(150,128,138,0.004)'; c.fillRect(0, 0, w * 0.695, h); c.fillStyle = 'rgba(96,82,70,0.12)'; c.fillRect(w * 0.695, 0, w, h); // the colour that shows through at the edges from far away; behind the twigs it is just too faint to be drawn itself, and keeps them in one piece where they are thinner than a dot of the picture
  c.fillStyle = '#3a302c'; c.fillRect(0, 0, w * (BARK + 0.012), h); for (let k = 0; k < 420; k++) { const m = 0.7 + 0.5 * r(); c.fillStyle = `rgb(${Math.round(92 * m)},${Math.round(78 * m)},${Math.round(70 * m)})`; c.fillRect(r() * w * BARK, r() * h, 3 + 9 * r(), 1 + 2.5 * r()); } // cherry bark has short lines across it
  for (const [a, b] of [...FLOWERS, ...TWIGS]) {
    const cx = ((a + b) / 2) * w, R = ((b - a) / 2) * w, tips = [], flowers = a < TWIGS[0][0]; for (let k = 0; k < 7; k++) twig(cx + (r() - 0.5) * R * 0.3, h * 0.94, (k - 3) * 0.27 + (r() - 0.5) * 0.2, h * (0.86 - 0.07 * Math.abs(k - 3)), flowers ? 4 : 7, flowers ? '#54443c' : '#66564b', tips);
    if (flowers) { for (const [x, y] of tips) for (let q = 0; q < 26; q++) { const t = r() * 6.28, d = R * 0.27 * Math.sqrt(r()), m = 0.62 + 0.42 * r() - 0.16 * (Math.sin(t) > 0 ? 1 : 0), px = Math.min(b * w - 5, Math.max(a * w + 5, x + Math.cos(t) * d)); c.fillStyle = `rgb(${Math.round(244 * m)},${Math.round((214 + 14 * r()) * m)},${Math.round((226 + 8 * r()) * m)})`; c.beginPath(); c.ellipse(px, Math.max(5, y + Math.sin(t) * d), 2 + 3 * r(), 1.6 + 2.2 * r(), r() * 3, 0, 7); c.fill(); } }
    else for (const [x, y, turn] of [...tips]) for (let q = 0; q < 3; q++) { const t = turn + (r() - 0.5) * 1.7, l = h * (0.08 + 0.12 * r()); if (Math.abs(x + Math.sin(t) * l * 1.3 - cx) < R - 4 && y - l > 6) twig(x, y, t, l, 3.6, r() < 0.4 ? '#8a7869' : '#6d5c50'); }
  }
}
/** One such tree. high: of the trunk; reach: of the crown, in metres; wide: how much further the crown goes sideways than up; cards: its sprays. */
function springTree(high, reach, wide, clouds, cards, sprays, seed) {
  const rand = rng(seed), lean = (rand() - 0.5) * 0.7, fork = [lean, high, (rand() - 0.5) * 0.5], bones = [[[0, -0.8, 0], [lean * 0.4, high * 0.5, 0], 0.26, 0.2], [[lean * 0.4, high * 0.5, 0], fork, 0.2, 0.16]], puffs = [];
  for (let k = 0; k < clouds; k++) { const t = k * 2.39996 + rand(), out = Math.sqrt((k + 0.5) / clouds), x = fork[0] + Math.cos(t) * out * reach * wide, z = fork[2] + Math.sin(t) * out * reach * wide, y = high + reach * (0.35 + 1.0 * (1 - out) + 0.35 * rand()); bones.push([fork, [x, y - 0.2, z], 0.08, 0.025]); puffs.push([x, y, z, reach * (0.42 + 0.16 * rand())]); }
  return clump({ bones, puffs, seed: seed + 1, bark: BARK, cards, sprays, flat: 0.8, wood: [0.95, 0.88, 0.84] });
}
function springTrees(C, flood, group) {
  const T = C.track, high = new Map(), stand = []; BANKS_AT_SPOON.forEach((b, k) => { const feet = footOf(T, b); for (const [s, o] of k ? ON_HILL : ON_BANKS) { const { x, y, z } = onBank(C, b, feet[Math.round((s - b.from) / EVERY)], o); high.set(`${x},${y}`, z); stand.push(x, y); } });
  const mat = leafy(canvasTexture(1024, 256, drawSprays, { wrap: false }), [1.05, 1.02, 1.0], flood, 0.2), ground = { ...C, groundZ: (x, y) => high.get(`${x},${y}`) ?? C.groundZ(x, y) };
  plant(ground, group, mat, CHERRIES, [springTree(2.1, 2.9, 1.25, 13, FLOWERS, 8, 7), springTree(1.8, 3.3, 1.2, 14, FLOWERS, 8, 19), springTree(2.4, 2.6, 1.35, 12, FLOWERS, 8, 31)], { name: 'cherry', size: [0.85, 1.25], tint: [[0.98, 1.04], [0.98, 1.05]] });
  plant(ground, group, mat, [...LEAFLESS, ...stand], [springTree(3.4, 3.4, 0.8, 11, TWIGS, 6, 43), springTree(2.6, 2.9, 0.95, 10, TWIGS, 6, 57), springTree(4.4, 3.8, 0.7, 12, TWIGS, 6, 71)], { name: 'leafless', size: [0.75, 1.35], tint: [[0.94, 1.12], [0.86, 1]] });
}

/** A frame whose floor runs downhill with the straight: za at its start, zb at its end. */
const tilted = (a, b, za, zb) => { const F = frame(a, b, 0); return { ...F, at: (s, o, h) => F.at(s, o, h + za + (zb - za) * (s / F.l)) }; };
const sit = (list, F, s, o, h) => list.push(new THREE.Matrix4().makeRotationY(facing(F) + (r() - 0.5) * 0.5).setPosition(F.at(s, o, h)));
/** A Japanese flag of thin cloth on a pole. */
function hinomaru(K, at, yaw, w = 1.9) {
  const h = w * 0.66, c = Math.cos(yaw), s = Math.sin(yaw), P = (u, v, q = 0) => { const b = 0.12 * w * Math.sin(u * 5.5 + yaw * 3) * u + q; return V(at.x + c * u * w - s * b, at.y - v * h - 0.12 * w * u * u, at.z - s * u * w - c * b); };
  for (let i = 0; i < 6; i++) K.face('paint', [P(i / 6, 1), P((i + 1) / 6, 1), P((i + 1) / 6, 0), P(i / 6, 0)], '#dedcd6');
  for (const q of [0.012, -0.012]) K.face('paint', Array.from({ length: 14 }, (_, k) => { const a = (k * Math.PI) / 7; return P(0.5 + 0.2 * Math.cos(a), 0.5 + 0.3 * Math.sin(a), q); }), '#b01024');
}

/** Rows cut into a bank: a grass slope in front, steps with whatever people sit on there, a path along the top and what holds it up behind. */
function terrace(C, site, st, o) {
  const K = site.kitAt(st.front[0], st.front[1]), P = seatLine(st.front, st.depth + 6), L = P[P.length - 1].s, wall = {};
  P.map((_, k) => { let z = 0, n = 0; for (let q = Math.max(0, k - 8); q <= Math.min(P.length - 1, k + 8); q++, n++) z += C.groundZ(P[q].x, P[q].y); return z / n; }).forEach((z, k) => { P[k].z0 = z; });
  const spot = (s, q) => { const c = clamp(s, 0, L), p = along(P, c), e = s - c; return [p.x + p.nx * q - p.ny * e, p.y + p.ny * q + p.nx * e, p.z0]; }, at = (s, q, h) => { const [x, y, z] = spot(s, q); return V(x, z + h, -y); }, land = (s, q) => { const [x, y, z] = spot(s, q); return C.groundZ(x, y) - z; }, look = (s) => { const p = along(P, clamp(s, 0, L)); return Math.atan2(-p.nx, p.ny); };
  const F = { at, l: L }, most = Math.max(...o.blocks.map((b) => b[1])), deep = (st.depth - 0.8) / most, base = new THREE.Color(o.tint), stone = new THREE.Color(o.step), worn = (c, k = 0.14) => c.clone().multiplyScalar(1 - k + 2 * k * r()), topOf = (rows) => o.base + rows * o.rise;
  const folk = Array.from({ length: Math.max(1, Math.round(L / 200)) }, () => []); let from = 0; o.blocks.forEach(([share, rows, full], n) => {
    const s0 = from + (n ? 1 : 0), s1 = (from += share * L) - (n < o.blocks.length - 1 ? 1 : 0), bays = Math.max(1, Math.round((s1 - s0) / o.gap)), w = (s1 - s0) / bays, D = rows * deep, top = topOf(rows);
    for (let q = 0; q < bays; q++) {
      const a = s0 + q * w, b = a + w, sold = full * (0.78 + 0.27 * r()), gone = r() < 0.3 ? [r() * rows, a + r() * w, 1.3 + 1.6 * r()] : null, tone = worn(stone, 0.07);
      for (let k = 0; k < rows; k++) {
        const u = k * deep, y = o.base + k * o.rise, e = u + deep; K.face('concrete', [at(a, u, y - o.rise), at(b, u, y - o.rise), at(b, u, y), at(a, u, y)], tone); K.face('concrete', [at(a, u, y), at(b, u, y), at(b, e, y), at(a, e, y)], tone); if (o.seat !== 'lawn') K.box('concrete', F, [a, a + 1.05], [u + deep * 0.45, e], [y, y + o.rise * 0.5], o.seat === 'step' ? '#8f8a7e' : '#a5a39b', 'b'); // a half step in every aisle
        if (o.seat === 'plank' || o.seat === 'bench') K.box(o.seat === 'plank' ? 'wood' : 'steel', F, [a + 1.15, b - 0.05], [u + deep * 0.42, u + deep * 0.8], [y + 0.32, y + 0.4], worn(base), 'b');
        if (o.seat === 'chair') { const c = worn(base, 0.1); K.box('seat', F, [a + 1.15, b - 0.05], [u + deep * 0.4, u + deep * 0.82], [y + 0.34, y + 0.4], c, 'b'); K.face('seat', [at(a + 1.15, u + deep * 0.83, y + 0.36), at(b - 0.05, u + deep * 0.83, y + 0.36), at(b - 0.05, u + deep * 0.93, y + 0.74), at(a + 1.15, u + deep * 0.93, y + 0.74)], c); }
        for (let s = a + (o.seat === 'lawn' ? 0.4 : 1.45); s < b - 0.2; s += 0.56) if (r() < sold * (hash(s >> 1, k) < 0.1 ? 0.3 : 1) * (gone && Math.hypot((k - gone[0]) * deep, s - gone[1]) < gone[2] ? 0.1 : 1)) folk[Math.min(folk.length - 1, Math.floor((s / L) * folk.length))].push(new THREE.Matrix4().makeRotationY(look(s) + (r() - 0.5) * 0.6).setPosition(at(s + (r() - 0.5) * 0.14, u + deep * 0.6, y + (o.seat === 'step' || o.seat === 'lawn' ? 0.3 : 0.4))));
      }
    }
    // the earth it stands on
    const N = Math.max(2, Math.round((s1 - s0) / 7)), S = (i) => s0 + ((s1 - s0) * i) / N, E = D + 2.3, foot = Array.from({ length: N + 1 }, (_, i) => { const s = S(i), [x, y] = spot(s, 0); C.track.wall(x, y, wall); const f = clamp(o.base * 1.6, 0.4, Math.max(0.4, -wall.d - 2.6)), g = Math.max(0, top - land(s, E)) * 1.35, slope = o.back === 'turf' ? Math.min(g, 9) : 0; return { s, f, slope }; });
    for (let i = 1; i <= N; i++) {
      const p = foot[i - 1], q = foot[i]; K.face('turf', [at(p.s, -p.f, land(p.s, -p.f) - 0.4), at(q.s, -q.f, land(q.s, -q.f) - 0.4), at(q.s, 0, o.base - o.rise), at(p.s, 0, o.base - o.rise)]); K.face('concrete', [at(p.s, D, top - o.rise), at(q.s, D, top - o.rise), at(q.s, E, top - o.rise), at(p.s, E, top - o.rise)], '#8e8b82');
      if (o.back === 'turf') K.face('turf', [at(q.s, E + q.slope, Math.min(top - o.rise, land(q.s, E + q.slope)) - 0.4), at(p.s, E + p.slope, Math.min(top - o.rise, land(p.s, E + p.slope)) - 0.4), at(p.s, E, top - o.rise), at(q.s, E, top - o.rise)]);
      else if (o.back === 'wall') { K.face('concrete', [at(q.s, E, land(q.s, E) - 0.5), at(p.s, E, land(p.s, E) - 0.5), at(p.s, E, top - o.rise), at(q.s, E, top - o.rise)], i % 5 ? '#a39f93' : '#8b887e'); K.box('concrete', F, [q.s - 0.2, q.s + 0.2], [E, E + 0.35], [land(q.s, E) - 0.5, top - o.rise], '#928e83', 'b'); }
      else { for (const [d, h] of [[E, top - o.rise], [D * 0.55, o.base + 0.5 * rows * o.rise]]) K.pipe('steel', at(q.s, d, land(q.s, d) - 0.3), at(q.s, d, h), 0.13, 5); K.pipe('steel', at(p.s, E, land(p.s, E)), at(q.s, E, top - o.rise), 0.06, 4); K.pipe('steel', at(p.s, E, top * 0.55), at(q.s, E, top * 0.55), 0.07, 4); K.pipe('steel', at(q.s, D * 0.55, land(q.s, D * 0.55)), at(q.s, E, top - o.rise), 0.07, 4); }
      rail(K, { at }, [p.s, q.s], E - 0.1, top - o.rise, false); rail(K, { at }, [p.s, q.s], -0.05, o.base - o.rise, false);
    }
    for (const [s, d] of [[s0, -1], [s1, 1]]) { // both ends: grass falling away, or a plain side wall
      const out = o.back === 'turf' && ((d < 0 && !n) || (d > 0 && n === o.blocks.length - 1)) ? 2.6 : 0, M = 5, line = (i) => (E * i) / M, high = (i) => o.base - o.rise + Math.min(1, (E * i) / M / D) * rows * o.rise; for (let i = 0; i < M; i++) { const u = line(i), v = line(i + 1); K.face(out ? 'turf' : 'concrete', [at(s + d * out, u, land(s + d * out, u) - 0.4), at(s + d * out, v, land(s + d * out, v) - 0.4), at(s, v, high(i + 1)), at(s, u, high(i))], out ? null : '#a09c90'); }
    }
    for (let s = s0 + 1, k = n; s < s1 - 5; k++) { const e = Math.min(s1 - 0.5, s + 7 + 6 * r()); if (hash(s, n) > 0.45) banner(site.cloths, (u, q, h) => at(u, -0.14 - q * 0.3, h), s, e, o.base - o.rise + 0.02, o.base - o.rise + 1.05, o.prints[k % o.prints.length], true); s = e + 0.4 + 4 * r(); }
    for (let q = 0, m = Math.round(o.flags * share); q < m; q++) { const s = s0 + ((q + 0.5) / m) * (s1 - s0), h = top + 4.2 + r(); K.pipe('steel', at(s, E - 0.2, top - o.rise), at(s, E - 0.2, h), 0.045, 5); if (q % 3 === 2) site.flags.push({ at: at(s, E - 0.2, h - 0.1), yaw: 0.6 + 0.3 * r(), w: 2.2, h: 1.4, kind: 7 + Math.floor(r() * 5) }); else hinomaru(K, at(s, E - 0.2, h - 0.1), 0.5 + 0.4 * r(), 2.1); }
    for (let q = 0; q < (s1 - s0) / 22; q++) { const s = s0 + 1 + r() * (s1 - s0 - 3); site.flags.push({ at: at(s, -0.1, o.base - o.rise + 1.06), yaw: look(s), w: 1.1 + 0.5 * r(), h: 0.7 + 0.25 * r(), hang: true, kind: 7 + Math.floor(r() * 5) }); }
  });
  site.blocks.push(...folk);
}

/** The pit building: garages, two glazed floors behind terraces and flat pale roofs in seven lengths, each a step lower as the straight falls; both ends are round. */
function pits(C, site) {
  const K = site.near, L = C.lane, B = pitBuilding(C), base = L.right > 0 ? frame(B.a, B.b, 0) : frame(B.b, B.a, 0), l = base.l, D = Math.min(30.4, B.depth), T1 = 5.8, T2 = 9.7, TOP = 13.6, n = 7, W = 12, w = (l - 2 * W) / n;
  const doors = [...L.boxes].map((q) => { const g = L.posAt(q, L.garages - L.fastLane); return { s: (g.x - base.at(0, 0, 0).x) * base.ux + (g.y + base.at(0, 0, 0).z) * base.uy, z: L.z[Math.round(q)] }; }).sort((p, q) => p.s - q.s), floor = (s) => { const k = doors.reduce((m, q, i) => (Math.abs(q.s - s) < Math.abs(doors[m].s - s) ? i : m), 0); return doors[k].z; };
  const levels = Array.from({ length: n }, (_, k) => Math.max(...[0.02, 0.25, 0.5, 0.75, 0.98].map((f) => floor(W + (k + f) * w))) - 0.02), raised = (z) => ({ ...base, z, at: (s, o, h) => base.at(s, o, h + z) });
  const guests = [[], []]; site.blocks.push(...guests); levels.forEach((z, k) => {
    const F = raised(z), a = W + k * w, b = a + w; K.box('white', F, [a, b], [9.4, D], [-4, TOP - 0.3], '#b7c6dc', 'tb'); K.box('ribbed', F, [a + 0.02, b - 0.02], [-3.6, D + 0.4], [TOP - 0.3, TOP + 0.1], k % 2 ? '#d3d6d3' : '#dee0dd'); K.box('paint', F, [a, b], [-3.9, -3.6], [TOP - 0.75, TOP + 0.35], '#dfe1e0'); K.box('white', F, [a - 0.18, a + 0.18], [-0.4, D + 0.3], [-4, TOP + 0.7], '#c8d0d9');
    for (const [h, o, set] of [[T1, -2.9, 0.9], [T2, -1.7, 1.7]]) {
      K.box('concrete', F, [a, b], [o, 9.4], [h - 0.05, h + 0.35], '#c2c4c1'); K.box('paint', F, [a, b], [o - 0.08, o], [h - 0.35, h + 0.45], h === T1 ? '#e2e4e3' : '#aeb2b3'); rail(K, F, [a + 0.1, b - 0.1], o + 0.12, h + 0.35); K.box('glass', F, [a + 0.3, b - 0.3], [set, set + 0.12], [h + 0.35, h + 3.7]);
      for (let s = a + 1.8; s < b; s += 3.6) K.box('paint', F, [s - 0.05, s + 0.05], [set - 0.09, set], [h + 0.35, h + 3.7], '#3a3f45', 'tb');
      const folk = guests[k < 4 ? 0 : 1]; for (let s = a + 1; s < b - 1; s += 0.75) if (r() < (h === T1 ? 0.6 : 0.4) * (0.35 + Math.abs(Math.sin(s / 11)))) sit(folk, F, s, o + 0.6 + 1.6 * r(), h + 0.82);
    }
    for (let s = a + 3; s < b; s += 7.6) { K.pipe('paint', F.at(s, -2.7, T1 + 0.35), F.at(s, -2.7, TOP - 0.3), 0.11, 6, '#c9cdd0'); } lamps(K, F, Array.from({ length: 6 }, (_, q) => [a + ((q + 0.5) * w) / 6, -1.2, TOP - 0.31, 0.13]));
    // on the roof: the machine deck the picture shows in the back corner of every length
    K.box('ribbed', F, [a + 2, a + 13], [D - 11, D - 4.5], [TOP + 0.1, TOP + 1.5], '#a9aca9'); for (let q = 0; q < 3; q++) K.box('paint', F, [a + 3 + q * 3.3, a + 5.4 + q * 3.3], [D - 9.6, D - 6], [TOP + 1.5, TOP + 2.5], '#c4c6c3');
    // the white gallery along the paddock side, a low vault
    const A = (q) => [D + 0.2 + 6 * (q / 5), T2 + 3.2 - 2.6 * (q / 5) ** 2]; for (let q = 0; q < 5; q++) { const [o, h] = A(q), [o1, h1] = A(q + 1); K.face('membrane', [F.at(a, o, h), F.at(b, o, h), F.at(b, o1, h1), F.at(a, o1, h1)], '#eceae4'); } for (let s = a + 1; s < b - 5.4; s += 6.6) { K.pipe('paint', F.at(s, D + 5.9, -4), F.at(s, D + 5.9, T2 + 0.6), 0.12, 6, PIPE); K.box('glass', F, [s + 0.6, s + 5.4], [D, D + 0.2], [T1 + 0.9, T1 + 2.7]); K.box('dark', F, [s + 0.9, s + 4.9], [D, D + 0.2], [-0.6, 3.2]); } K.box('concrete', F, [a, b], [D, D + 5.6], [T1 - 0.4, T1 - 0.05], '#c6c5bf'); rail(K, F, [a, b], D + 5.5, T1 - 0.05, false);
  });
  // grey panels close the wedge between the level floors and the garages going downhill, and the wall past the last garage at each end
  const pitch = (doors[doors.length - 1].s - doors[0].s) / (doors.length - 1), level = (s) => levels[clamp(Math.floor((s - W) / w), 0, n - 1)], panel = (a, b, low, k) => { const F = raised(level((a + b) / 2)), h = low - F.z; if (T1 - 0.3 - h > 0.2) K.box('ribbed', F, [a, b], [-0.22, -0.1], [h, T1 - 0.3], k % 2 ? '#b9bcbb' : '#c3c6c5'); };
  doors.forEach((q, k) => { for (let i = 0; i < 6; i++) { const a = q.s - pitch / 2 + (i * pitch) / 6; if (a > W && a + pitch / 6 < l - W) panel(a, a + pitch / 6, q.z + 5.85, i + k); } }); for (const [a, b, z] of [[W, doors[0].s - pitch / 2, doors[0].z], [doors[doors.length - 1].s + pitch / 2, l - W, doors[doors.length - 1].z]]) for (let s = a, k = 0; s < b - 0.5; s += 4.5, k++) panel(s, Math.min(b, s + 4.5), z - 0.8, k);
  // the round ends, along the mapped outline: bands of glass between white floors
  for (const [z, pts] of [[levels[0], [[W, -0.3], [3, -0.3], [0.4, 2.4], [0, 8], [0.3, 12.5], [2.6, 19.7], [5.4, 26.3], [8.7, D], [W, D]]], [levels[n - 1], [[l - W, D], [l - 9, 29], [l - 4.6, 21.9], [l - 2.3, 15.9], [l, 10.6], [l - 0.4, 4.5], [l - 3.6, -0.3], [l - W, -0.3]]]]) {
    const F = raised(z); for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], put = (m, h0, h1, c, f = 1) => { const Q = ([s, o]) => [l / 2 + (s - l / 2) * f, o]; const p = Q(a), q = Q(b); K.face(m, [F.at(p[0], p[1], h0), F.at(q[0], q[1], h0), F.at(q[0], q[1], h1), F.at(p[0], p[1], h1)], c); }; put('white', -4, 3, '#c8d0d9'); put('glass', 3, 5.2); put('paint', 5.2, 6.4, '#e4e6e5'); put('glass', 6.4, 9.2); put('paint', 9.2, 10.2, '#e4e6e5'); put('glass', 10.2, 12.9); put('paint', 12.9, 14, '#e4e6e5'); }
    K.face('ribbed', pts.map(([s, o]) => F.at(s, o, TOP + 0.3)), '#dee0dd');
  }
}

/** V1, the long open stand right on the straight; V2 behind and above it under the big cantilevered roof; and the VIP tower at the Turn 1 end. */
function mainStands(C, site) {
  const S = C.scenery.stands, ends = (f) => [[f[0], f[1]], [f[f.length - 2], f[f.length - 1]]], floor = (f) => ends(f).map((p) => C.groundZ(...p) - 0.05);
  { // V1: grey benches in three depths, as far back as V2 and the tower leave room
    const f = S[3].front, [a, b] = ends(f), F = tilted(a, b, ...floor(f)), K = site.kitAt(650, 45), deep = 0.84, rise = 0.4, B = 2.1; for (const [s0, s1, rows] of [[0, 32, 23], [33, 89, 17], [90, F.l, 14]]) {
      const bays = Math.round((s1 - s0) / 7.4), w = (s1 - s0) / bays; let folk = []; for (let q = 0; q < bays; q++) { const u = s0 + q * w, sold = 0.97 * (0.82 + 0.2 * r()); if (q % 14 === 0) site.blocks.push((folk = [])); for (let k = 0; k < rows; k++) { const o = 0.4 + k * deep, y = B + k * rise, v = 0.78 + 0.25 * r(); K.face('concrete', [F.at(u, o, y - rise), F.at(u + w, o, y - rise), F.at(u + w, o, y), F.at(u, o, y)], '#918f88'); K.face('concrete', [F.at(u, o, y), F.at(u + w, o, y), F.at(u + w, o + deep, y), F.at(u, o + deep, y)], '#85837c'); K.box('steel', F, [u + 1.1, u + w - 0.05], [o + 0.36, o + 0.68], [y + 0.32, y + 0.39], new THREE.Color(v, v, v * 0.98), 'b'); K.box('concrete', F, [u, u + 1], [o + 0.4, o + deep], [y, y + rise / 2], '#a9a79f', 'b'); for (let s = u + 1.4; s < u + w - 0.2; s += 0.56) if (r() < sold) sit(folk, F, s + 0.1 * r(), o + 0.52, y + 0.4); } }
      const D = 0.4 + rows * deep, top = B + rows * rise; K.box('concrete', F, [s0, s1], [0.2, 0.4], [-1, B - rise + 0.9], '#b4b1a8'); if (s0 !== 90) K.box('concrete', F, [s0, s1], [D, D + 1.8], [top - rise - 0.3, top - rise], '#9b988f'); K.box('concrete', F, [s0, s1], [D + 1.4, D + 1.6], [-1, top + 0.7], '#a8a59b', 'b'); for (const s of [s0, s1]) K.face('concrete', [F.at(s, 0.2, -1), F.at(s, D + 1.5, -1), F.at(s, D + 1.5, top), F.at(s, 0.2, B)], '#a5a298');
    }
    for (let s = 4, k = 0; s < F.l - 12; s += 12.6, k++) banner(site.cloths, (u, q, h) => F.at(u, 0.12 - q * 0.2, h), s, s + 11.6, 0.35, 1.75, [0, 1, 2, 3, 4][k % 5], true); for (let s = 9; s < F.l; s += 17) site.flags.push({ at: F.at(s, 0.1, B + 0.55), yaw: facing(F), w: 1.4, h: 0.85, hang: true, kind: 7 + Math.floor(r() * 5) }); for (let s = 4; s < 30; s += 8) hinomaru(K, F.at(s, 21.2, 16.4), 0.6, 2.2), K.pipe('steel', F.at(s, 21.2, 10), F.at(s, 21.2, 16.6), 0.05, 5);
  }
  { // V2: seats over a glazed concourse, a steel roof hung from masts at the back
    const f = S[0].front, [a, b] = ends(f), F = tilted(a, b, ...floor(f)), l = F.l, K = site.kitAt(640, 90), deep = 0.86, rise = 0.5, B = 8.6, rows = 22, O = 2.4, D = O + rows * deep, top = B + rows * rise, bays = 24, w = l / bays, H = top + 6.4, back = D + 2.6; let folk = [];
    for (let q = 0; q < bays; q++) { const u = q * w, sold = 0.98 * (0.86 + 0.15 * r()); if (q % 12 === 0) site.blocks.push((folk = [])); for (let k = 0; k < rows; k++) { const o = O + k * deep, y = B + k * rise, c = new THREE.Color(k < 8 ? '#b39a6e' : '#8a5a4a').multiplyScalar(0.82 + 0.28 * r()); K.face('concrete', [F.at(u, o, y - rise), F.at(u + w, o, y - rise), F.at(u + w, o, y), F.at(u, o, y)], '#a7a49b'); K.face('concrete', [F.at(u, o, y), F.at(u + w, o, y), F.at(u + w, o + deep, y), F.at(u, o + deep, y)], '#9a978e'); K.box('seat', F, [u + 1.1, u + w - 0.05], [o + 0.36, o + 0.7], [y + 0.34, y + 0.4], c, 'b'); K.face('seat', [F.at(u + 1.1, o + 0.72, y + 0.36), F.at(u + w - 0.05, o + 0.72, y + 0.36), F.at(u + w - 0.05, o + 0.8, y + 0.78), F.at(u + 1.1, o + 0.8, y + 0.78)], c); K.box('concrete', F, [u, u + 1], [o + 0.42, o + deep], [y, y + rise / 2], '#b7b4aa', 'b'); for (let s = u + 1.4; s < u + w - 0.2; s += 0.55) if (r() < sold) sit(folk, F, s + 0.1 * r(), o + 0.54, y + 0.41); } }
    K.box('concrete', F, [0, l], [O - 0.6, O], [B - 1.6, B + 0.9], '#c9c6bc'); K.box('concrete', F, [0, l], [O - 0.6, back], [B - 1.9, B - 1.6], '#a5a29a'); K.box('glass', F, [0, l], [O + 3.4, O + 3.5], [4, B - 1.9]); K.box('concrete', F, [0, l], [O + 1.2, back], [-1.5, 3.9], '#b5b2a8', 'b'); K.box('concrete', F, [0, l], [D, back], [top - rise - 0.3, top - rise], '#a5a29a');
    for (let s = 3, k = 0; s < l - 14; s += 15.2, k++) banner(site.cloths, (u, q, h) => F.at(u, O - 0.72 - q * 0.2, h), s, s + 13, B - 1.5, B + 0.2, [0, 3, 2, 1, 5][k % 5], true); K.box('paint', F, [0, l], [back, back + 0.2], [2.8, H - 0.6], '#a5a7a4', 'tb'); for (let q = 0; q <= l; q += 3.8) K.box('paint', F, [q - 0.06, q + 0.06], [back + 0.2, back + 0.3], [2.8, H - 0.6], '#8d908e', 'tb'); for (const h of [B - 2, B + 3, B + 8]) K.box('glass', F, [1, l - 1], [back + 0.2, back + 0.4], [h, h + 1.6]); for (const s of [0, l]) K.face('paint', [F.at(s, O - 0.5, -1), F.at(s, back, -1), F.at(s, back, H - 0.8), F.at(s, D * 0.55, B + 8), F.at(s, O - 0.5, B)], '#a9aba8');
    const tip = O + 0.4, edge = (q) => H + 1.5 - 1.7 * ((q - tip) / (back + 0.8 - tip)); for (let i = 0; i <= bays; i++) { const s = clamp(i * w, 0.2, l - 0.2), p = (q, h) => F.at(s, q, h); K.pipe('paint', p(back, -1), p(back, H + 5.2), 0.26, 7, PIPE); K.pipe('paint', p(back, H + 5), p(tip + 3, edge(tip + 3) + 0.2), 0.075, 5, '#f1f0ea'); K.pipe('paint', p(back, H + 5), p(D * 0.62, edge(D * 0.62) + 0.2), 0.065, 5, '#f1f0ea'); K.pipe('paint', p(back - 1.4, H + 4.3), p(back + 1.4, H + 4.3), 0.07, 5, '#f1f0ea'); K.pipe('paint', p(tip, edge(tip) - 0.25), p(back, edge(back) - 0.35), 0.17, 6, PIPE); K.pipe('paint', p(back, H - 4), p(D * 0.72, edge(D * 0.72) - 0.3), 0.11, 5, PIPE);
      if (i < bays) { const e = i * w + w, c = new THREE.Color('#ccd2d1').multiplyScalar(0.93 + 0.12 * r()); K.box('ribbed', { at: (t, q, h) => F.at(i * w + w * t, tip + (back + 0.8 - tip) * q, edge(tip + (back + 0.8 - tip) * q) + h) }, [0, 1], [0, 1], [-0.06, 0.14], c); lamps(K, F, [[i * w + w / 2, D * 0.4, edge(D * 0.4) - 0.08, 0.35], [e - w / 2, D * 0.75, edge(D * 0.75) - 0.08, 0.3]]); } }
    K.box('paint', F, [-0.2, l + 0.2], [tip - 0.18, tip], [H + 0.95, H + 1.95], '#dfe1e0');
  }
  { // the VIP tower: three open terraces of seats, stepping back under a flat stone-coloured roof
    const st = S[1], [a, b] = ends(st.front), F = frame(a, b, Math.max(...floor(st.front))), l = F.l, D = st.depth, K = site.kitAt(735, -10), T = [8.2, 12.6, 17], TOP = 22.4; K.box('white', F, [0, l], [7, D], [-2, TOP], '#cfc3ae', 'tb'); K.box('concrete', F, [0, l], [0.4, 7], [-2, T[0] - 0.3], '#b9b2a2', 'b');
    const folk = []; site.blocks.push(folk); T.forEach((h, k) => { const o = 0.4 + k * 1.5; K.box('concrete', F, [0, l], [o, 7.2], [h - 0.35, h], '#c6bda9'); K.box('white', F, [0, l], [o - 0.12, o + 0.06], [h - 0.5, h + 0.75], '#d2c7b1'); K.box('glass', F, [0.3, l - 0.3], [6.8, 6.95], [h, h + 3.7]); for (let s = 0; s <= l + 0.1; s += l / 9) K.box('white', F, [clamp(s - 0.15, 0, l), clamp(s + 0.15, 0, l)], [o, 7], [h, h + 4], '#cbbfa8', 'tb'); for (const q of [0, 1]) for (let s = 0.8; s < l - 0.8; s += 0.66) if (r() < 0.75) sit(folk, F, s, o + 1.2 + q * 1.1, h + 0.42 + q * 0.3); });
    K.box('concrete', F, [-0.4, l + 0.4], [2.6, D + 0.4], [TOP, TOP + 0.6], '#b8ae9c'); for (let s = 6; s < l - 4; s += 9.5) K.box('steel', F, [s, s + 3], [D * 0.55, D * 0.55 + 2.2], [TOP + 0.6, TOP + 1.8], '#9b9a94'); for (const h of [1, 5, 9, 13, 17]) for (let s = 2; s < l - 3; s += 4.6) K.box('glass', F, [s, s + 2.8], [D, D + 0.2], [h, h + 1.7]); for (const s of [-0.2, l + 0.2]) for (const h of [9, 13, 17]) for (let o = 9; o < D - 3; o += 4) K.face('glass', [F.at(s, o, h), F.at(s, o + 2.4, h), F.at(s, o + 2.4, h + 1.7), F.at(s, o, h + 1.7)]);
    banner(site.cloths, (u, q, h) => F.at(u, 0.2 - q * 0.2, h), 4, 26, T[0] - 2.4, T[0] - 0.6, 0, true); banner(site.cloths, (u, q, h) => F.at(u, 0.2 - q * 0.2, h), 29, 51, T[0] - 2.4, T[0] - 0.6, 3, true);
  }
}

/** The Circuit Wheel: a white wheel on red legs, its face to the main straight. */
function wheel(C, site) {
  const { x, y, r: R, hub, cabins: N, ux, uy } = WHEEL, K = site.kitAt(x, y), z = C.groundZ(x, y), at = (u, o, h) => V(x + ux * u + uy * o, z + h, -(y + uy * u - ux * o)), W = 1.7, RED = '#b3201f', rim = (k, o, q = R) => { const a = (k * 2 * Math.PI) / N; return at(Math.cos(a) * q, o, hub + Math.sin(a) * q); };
  for (let k = 0; k < N; k++) { for (const o of [-W, W]) { K.pipe('paint', rim(k, o), rim(k + 1, o), 0.13, 5, '#e6e5df'); K.pipe('paint', rim(k, o, R - 2.4), rim(k + 1, o, R - 2.4), 0.09, 4, '#e6e5df'); K.pipe('paint', rim(k, o, R - 2.4), rim(k + 1, o), 0.05, 4, '#e6e5df'); K.pipe('paint', rim(k, o), at(0, o * 1.25, hub), 0.055, 4, '#dddcd6'); K.pipe('paint', rim(k, o), rim(k, o, R - 2.4), 0.06, 4, '#e6e5df'); } K.pipe('paint', rim(k, -W), rim(k, W), 0.06, 4, '#e6e5df'); K.pipe('paint', rim(k, -W, R - 2.4), rim(k, W, R - 2.4), 0.05, 4, '#e6e5df');
    const p = rim(k, 0, R + 0.2), G = { at: (u, o, h) => at(0, 0, 0).set(p.x + ux * u + uy * o, p.y + h, p.z - (uy * u - ux * o)) }, c = ['#b3201f', '#e4b51f', '#2d6fb0', '#3b8f58', '#e6e5df', '#d9772a', '#7a4b9a', '#d76f92'][k % 8]; K.box('paint', G, [-0.95, 0.95], [-0.95, 0.95], [-2.55, -1.7], c); K.box('glass', G, [-0.88, 0.88], [-0.88, 0.88], [-1.7, -0.8], null, 'tb'); K.box('paint', G, [-1, 1], [-1, 1], [-0.8, -0.55], c); K.pipe('paint', G.at(0, 0, -0.6), G.at(0, 0, 0.1), 0.07, 5, '#c9cdd0'); for (const o of [-W - 0.2, W + 0.2]) K.box('lamp', { at: (u, d, h) => rim(k, o + d, R - 1.2).add(V(ux * u, h, -uy * u)) }, [-0.12, 0.12], [-0.05, 0.05], [-0.12, 0.12]); }
  K.pipe('paint', at(0, -3.3, hub), at(0, 3.3, hub), 0.85, 12, '#d9d8d2'); for (const d of [-1, 1]) { const top = at(0, d * 3, hub); for (const u of [-10.5, 10.5]) { K.pipe('paint', at(u, d * 8.5, -1), top, 0.62, 8, RED, 0.42); for (const f of [0.22, 0.45, 0.68]) if (u < 0) K.pipe('paint', at(-10.5, d * 8.5, -1).lerp(top, f), at(10.5, d * 8.5, -1).lerp(top, f), 0.2, 6, RED); } }
  const F = frame([x + ux * -9 + uy * -7, y + uy * -9 - ux * -7], [x + ux * 9 + uy * -7, y + uy * 9 - ux * -7], z); K.box('concrete', F, [0, 18], [0, 14], [-1.5, 1.5], '#b9a79c'); for (const s of [0, 18]) rail(K, { at: (t, o, h) => F.at(s, t, h) }, [0, 14], 0, 1.5, false); K.box('paint', F, [6, 12], [0.6, 3.4], [1.5, 4.4], '#c9c6be'); K.box('paint', F, [5.4, 12.6], [0, 4], [4.4, 4.7], RED); // the platform and its ticket booth
}

/** Rides that stand above the trees of the park, along the lines the picture shows. */
const RAILS = [{ c: '#4f9fc4', h: [4.6, 5.4], pts: [[655, 560], [664, 580], [680, 589], [697, 582], [702, 560], [726, 536], [746, 515], [738, 495], [716, 467], [692, 477], [670, 480], [650, 497], [643, 516], [643, 537]] }, { c: '#2c62b4', h: [3, 11], pts: [[602, 193], [616, 204], [634, 208], [650, 203], [656, 190], [648, 178], [630, 184], [614, 180]] }, { c: '#8a6a45', h: [4, 14], pts: [[852, 388], [874, 384], [896, 362], [918, 336], [940, 322], [950, 338], [930, 352], [906, 374], [884, 398], [860, 402]] }];
function park(C, site) {
  for (const { c, h, pts } of RAILS) {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y], i) => V(x, C.groundZ(x, y) + h[0] + (h[1] - h[0]) * (0.5 + 0.5 * Math.sin(i * 2.1)), -y)), true), n = Math.round(curve.getLength() / 3), P = Array.from({ length: n + 1 }, (_, i) => curve.getPointAt((i % n) / n)), K = site.townAt(pts[0][0], pts[0][1]), side = (i) => { const d = P[(i + 1) % n].clone().sub(P[i % n]); return V(-d.z, 0, d.x).normalize().multiplyScalar(0.6); };
    for (let i = 0; i < n; i++) { const a = side(i), b = side(i + 1); for (const e of [-1, 1]) K.pipe('paint', P[i].clone().addScaledVector(a, e), P[i + 1].clone().addScaledVector(b, e), 0.1, 5, c); K.pipe('paint', P[i].clone().sub(a), P[i].clone().add(a), 0.06, 4, c); if (i % 3 === 0) K.pipe('paint', V(P[i].x, C.groundZ(P[i].x, -P[i].z) - 0.5, P[i].z), P[i], 0.16, 5, '#d6d5cf'); }
  }
  const K = site.townAt(730, 352); for (const [x, y, q, h, c] of [[731, 352, 9, 4, '#ece9e0'], [821, 465, 7, 4.5, '#d9c25a'], [623, 455, 4, 3, '#c9b79a']]) { const z = C.groundZ(x, y), p = (v) => V(x, z + v, -y); K.pipe('paint', p(h), p(h + q * 0.45), q, 16, c, 0.3); K.pipe('paint', p(h - 0.5), p(h), q, 16, '#b3303a'); for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4, e = V(Math.cos(a) * q * 0.9, 0, Math.sin(a) * q * 0.9); K.pipe('paint', p(-0.5).add(e), p(h).add(e), 0.09, 5, PIPE); } }
}

/** Where the track passes over itself: painted boards along both faces of the bridge, over the parapets that structures.js builds. */
export function crossover(C, site) {
  for (const q of crossings(C)) for (const side of [1, -1]) { const at = (u, o, h) => { const s = q.over + u, p = C.track.posAt(s, q.half(s, side) + side * (0.08 + o * 0.15)); return V(p.x, C.track.posAt(s).z + h, -p.y); }; for (const [a, b, row] of [[-13, -4.6, 2], [-4.2, 4.2, 0], [4.6, 13, 1]]) {
    banner(site.cloths, at, a, b, -q.deep + 0.05, 0.98, row, side > 0);
  } }
}

/** Every material in every square of land is a draw of its own, twice where it casts a shadow. So doors and stone join materials the houses use anyway, and things flat on a wall cast none. */
const FLUSH = new Set(['glass', 'dark', 'lamp', 'seat', 'pane', 'turf', 'wood']);
function lighten(site) {
  const join = (kit, from, to, tint) => { const a = kit.sets.get(from); if (!a) return; const b = kit.set(to), c = new THREE.Color(tint); for (const k of ['p', 'n', 'u']) for (const v of a[k]) b[k].push(v); for (let i = 0; i < a.c.length; i += 3) b.c.push(a.c[i] * c.r, a.c[i + 1] * c.g, a.c[i + 2] * c.b); kit.sets.delete(from); };
  for (const [key, kit] of site.streets) { const tile = kit.sets.get('shingle'); if (tile) for (let i = 0; i < tile.c.length; i += 3) { tile.c[i] *= 0.7; tile.c[i + 1] *= 0.8; tile.c[i + 2] *= 0.92; } /* grey clay tiles */ if (key.startsWith('3700')) { join(kit, 'shingle', 'white', '#77736c'); join(kit, 'ribbed', 'white', '#dfe3e6'); } join(kit, 'dark', 'paint', '#17181a'); join(kit, 'stone', 'white', '#e6dcc8'); join(kit, 'concrete', 'white', '#a5a39d'); } for (const kit of [site.near, ...site.cells.values()]) { for (const [m, c] of [['dark', '#17181a'], ['wood', '#ffffff'], ['seat', '#ffffff'], ['steel', '#a2a6a8']]) join(kit, m, 'paint', c); join(kit, 'membrane', 'white', '#e8e4d8'); }
}

/** Tents of the paddock and the square behind V2: middle, long side, short side, bearing of the long side in degrees. */
export const TENTS = [[724, 52, 20, 14, -50], [727, 100, 14, 12, -50], [757, 122, 22, 9, -52], [758, 101, 11, 11, -50], [799, 108, 16, 7, 72], [794, 88, 12, 10, 0], [782, 57, 11, 10, 0], [752, 43, 16, 11, -48], [704, 74, 14, 12, -45], [505, 268, 17, 9, -48], [435, 325, 24, 9, -28], [480, 20, 12, 11, -42]];

/** The lake in the woods between Spoon and 130R. */
export const LAKE = [[-909, 277], [-881, 270], [-858, 255], [-840, 229], [-840, 201], [-824, 190], [-794, 180], [-753, 196], [-734, 195], [-727, 170], [-737, 159], [-753, 145], [-745, 122], [-773, 104], [-804, 96], [-817, 114], [-822, 134], [-842, 142], [-878, 145], [-886, 170], [-888, 201], [-901, 226], [-911, 252]];
export function build(C, flood, time) {
  const site = new Site(C, flood, PRINTS), { town, tents } = site; site.M.turf = turf(flood); site.townAt = (x, y) => { const size = Math.max(Math.abs(x), Math.abs(y)) < 1500 ? 1000 : 3700, k = `${size},${Math.floor(x / size)},${Math.floor(y / size)}`; if (!site.streets.has(k)) site.streets.set(k, new Kit(SCALE)); return site.streets.get(k); }; site.kitAt = (x, y) => { const k = `${Math.floor(x / 420)},${Math.floor(y / 420)}`; if (!site.cells.has(k)) site.cells.set(k, new Kit(SCALE)); return site.cells.get(k); }; // wider squares than usual: this town is spread thin
  C.scenery.stands.forEach((st, k) => { if (BANKS[k]) terrace(C, site, st, BANKS[k]); }); mainStands(C, site); pits(C, site); makeLake(C, site, time, LAKE); wheel(C, site); park(C, site); crossover(C, site);
  TENTS.forEach(([x, y, l, w, deg], k) => { const a = (deg * Math.PI) / 180, u = [Math.cos(a), Math.sin(a)], c = [x - (u[0] * l) / 2 - (u[1] * w) / 2, y - (u[1] * l) / 2 + (u[0] * w) / 2]; marquee(town, frame(c, [c[0] + u[0] * l, c[1] + u[1] * l], C.groundZ(x, y)), l, w, -1.5, tents, k * 5 + 2); });
  const B = C.scenery.buildings, hotel = /ホテル|Hotel|館|Hall|Pavilion/, office = /オフィス|センターハウス|医務室|コントロールタワー|交通教育/;
  const shop = (k, { F, l, w, lo, gable }) => { // the park's shops and ride houses: painted walls, bright roofs, an awning over a counter
    const K = site.townAt(B[k].p[0], B[k].p[1]), h = Math.min(B[k].h, 3.2 + w * 0.12), roof = ['#74403a', '#4d6474', '#8a7a58', '#566b5c', '#6d6a66', '#80604c', '#66777b'][k % 7]; gable('paint', 'white', h, Math.min(3.4, w * 0.2), 0.5, roof, ['#e8d9c0', '#d9c9d2', '#c3d3dc', '#e6d08e', '#d6dfca'][k % 5]);
    for (let s = 1; s < l - 3; s += 4.4) { K.box('paint', F, [s, s + 2.8], [-0.18, 0.02], [0.9, 2.3], '#24272b'); for (let q = 0; q < 4; q++) K.face('paint', [F.at(s + q * 0.7, -1.1, 2.35), F.at(s + q * 0.7 + 0.7, -1.1, 2.35), F.at(s + q * 0.7 + 0.7, -0.02, 2.8), F.at(s + q * 0.7, -0.02, 2.8)], q % 2 ? '#e6e3da' : roof); } return true;
  };
  const special = (k, box) => { const { F, l, w, lo } = box, p = F.at(l / 2, w / 2, 0); // the hotels in the park and the flat-roofed offices of the paddock
    const name = B[k].name || '', guest = hotel.test(name) && F.at(0, 0, 0).x > 700 && F.at(0, 0, 0).x < 1200; if (!guest && !office.test(name)) return p.x > 590 && p.x < 1010 && -p.z > 230 && -p.z < 570 && l * w < 1500 ? shop(k, box) : false; const K = site.townAt(B[k].p[0], B[k].p[1]), tower = /コントロール/.test(name), floors = guest ? (name === 'Suzuka Circuit Hotel' ? 5 : 3) : tower ? 3 : 2, h = floors * 3.3;
    K.box('white', F, [0, l], [0, w], [lo, h], guest ? '#ded6c6' : '#b4c3d8', 'tb'); K.box('ribbed', F, [-0.5, l + 0.5], [-0.5, w + 0.5], [h, h + 0.5], guest ? '#5f8791' : '#8d908e'); for (let q = 0; q < floors; q++) for (const o of [[-0.18, 0.02], [w - 0.02, w + 0.18]]) if (guest) for (let s = 1.2; s < l - 2; s += 3.7) K.box('glass', F, [s, s + 2.3], o, [q * 3.3 + 0.9, q * 3.3 + 2.5]); else K.box('glass', F, [0.6, l - 0.6], o, [q * 3.3 + 1, q * 3.3 + 2.5]); return true;
  };
  small(C, site, { taken: new Set(B.flatMap((b, k) => (b.k === 'pit' ? [k] : []))), special });
  lighten(site); const chunks = site.finish(time); site.group.add(kerbs(C, flood), verges(C, flood), wraps(C, flood), spoonBanks(C, flood)); springTrees(C, flood, site.group); site.group.traverse((m) => { if (FLUSH.has(m.name)) m.castShadow = false; }); return { group: site.group, chunks, update: (night) => site.update(night) };
}
