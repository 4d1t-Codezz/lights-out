// Mediterranean pines: stone pines with a bare reddish trunk under a wide flat umbrella, and Aleppo pines, crooked, with loose clouds of needles at several heights.
import { clump, leafy, plant } from './clumps.js';
import { canvasTexture, rng } from './util.js';

const BARK = 0.11, CARDS = [[0.14, 0.56], [0.58, 1]]; // where the bark and the two sprays of needles lie in the picture, from left to right
/** Sprays of needles, every needle a stroke, beside a strip of plated bark. */
function drawNeedles(c, w, h) {
  const r = rng(812), line = (x, y, u, v) => { c.beginPath(); c.moveTo(x, y); c.lineTo(u, v); c.stroke(); };
  c.fillStyle = 'rgba(48,60,34,0.004)'; c.fillRect(0, 0, w, h); // the colour that shows through at the edges of the needles from far away
  c.fillStyle = '#3f2f27'; c.fillRect(0, 0, w * (BARK + 0.012), h); for (let k = 0; k < 900; k++) { const m = 0.78 + 0.4 * r(), x = r() * w * BARK, y = r() * h; c.fillStyle = `rgb(${Math.round(104 * m)},${Math.round((84 + 8 * r()) * m)},${Math.round(72 * m)})`; c.beginPath(); c.ellipse(x, y, 2 + 3.5 * r(), 7 + 13 * r(), (r() - 0.5) * 0.3, 0, 7); c.fill(); } // tall plates of bark with dark cracks between
  for (const [a, b] of CARDS) {
    const cx = ((a + b) / 2) * w, R = ((b - a) / 2) * w, tufts = []; c.lineCap = 'round';
    for (let k = 0; k < 9; k++) { const lean = (k - 4) * 0.62 + (r() - 0.5) * 0.3, L = R * (1.5 - 0.17 * Math.abs(k - 4)) * (0.8 + 0.25 * r()); let x = cx, y = h * 0.62, turn = lean; for (let q = 0; q < 9; q++) { const u = x + Math.sin(turn) * L / 11, v = y - Math.cos(turn) * L / 11; c.strokeStyle = '#4b3627'; c.lineWidth = 5 - q * 0.45; line(x, y, u, v); x = u; y = v; turn += (r() - 0.5) * 0.5; if (q > 0) tufts.push([x, y, turn + (r() - 0.5) * 1.6, q / 9]); } }
    for (let k = 0; k < 34; k++) { const t = r() * 6.28, d = Math.sqrt(r()) * 0.62 * R; tufts.push([cx + Math.cos(t) * d, h * 0.52 + Math.sin(t) * d * 1.05, t + 1.57, d / R]); }
    tufts.sort((p, q) => q[1] - p[1]); // the ones above lie in front, in more light
    for (const [x, y, turn, out] of tufts) { const shade = 0.55 + 0.75 * r() + 0.25 * out - 0.25 * (y / h - 0.5); for (let k = 0; k < 30; k++) { const t = turn + (r() + r() - 1) * 1.9, l = R * (0.12 + 0.11 * r()), m = shade * (0.45 + 0.65 * (k / 30) + 0.25 * r()); c.strokeStyle = `rgb(${Math.round(64 * m)},${Math.round(76 * m)},${Math.round(43 * m)})`; c.lineWidth = 1.5 + r(); line(x, y, x + Math.sin(t) * l, y - Math.cos(t) * l); } } // each tuft has its own shade, with the light needles drawn over the dark ones
  }
}

const shape = (bones, puffs, seed) => clump({ bones, puffs, seed, bark: BARK, cards: CARDS });
/** Stone pine: trunk of this height, umbrella of this radius, how far it leans, number of clouds. */
function stone(high, reach, lean, count, seed) {
  const rand = rng(seed), bend = [lean * 0.35 + (rand() - 0.5) * 0.5, high * 0.5, (rand() - 0.5) * 0.7], fork = [lean, high, (rand() - 0.5) * 0.6], bones = [[[0, -0.8, 0], bend, 0.3, 0.24], [bend, fork, 0.24, 0.19]], puffs = [], main = [];
  const arms = 4 + Math.floor(rand() * 2); for (let k = 0; k < arms; k++) { const t = (k / arms) * 6.28 + rand() * 0.7, d = reach * (0.36 + 0.14 * rand()), e = [fork[0] + Math.cos(t) * d, high + 1.1 + 0.6 * rand(), fork[2] + Math.sin(t) * d]; main.push(e); bones.push([fork, e, 0.13, 0.07]); }
  const long = 0.82 + 0.36 * rand(), turn = rand() * 3; for (let k = 0; k < count; k++) { const t = k * 2.39996 + turn, d = reach * Math.sqrt((k + 0.4) / count) * (0.86 + 0.24 * rand()), x = fork[0] + Math.cos(t) * d * long, z = fork[2] + Math.sin(t) * d / long, R = 1.05 + 0.5 * rand(), y = high + 2.55 - 1.15 * (d / reach) ** 2 + (rand() - 0.5) * 0.5; puffs.push([x, y, z, R]); const near = main.reduce((a, b) => (Math.hypot(a[0] - x, a[2] - z) < Math.hypot(b[0] - x, b[2] - z) ? a : b)); bones.push([near, [x, y - 0.25, z], 0.06, 0.025]); }
  return shape(bones, puffs, seed + 1);
}
/** Aleppo pine: a crooked trunk that runs on into the crown, with clouds of needles on branches at several heights. */
function aleppo(high, lean, seed) {
  const rand = rng(seed), P = [[0, -0.8, 0]]; for (let k = 1; k <= 4; k++) P.push([lean * (k / 4) ** 1.4 + (rand() - 0.5) * 0.9, (high * k) / 4, (rand() - 0.5) * 1.1]); const bones = P.slice(1).map((b, k) => [P[k], b, 0.29 - k * 0.055, 0.235 - k * 0.055]), puffs = [[P[4][0], high + 0.5, P[4][2], 1.35]];
  for (let k = 0; k < 11; k++) { const f = 0.5 + 0.47 * (k / 10), i = Math.min(3, Math.floor(f * 4)), q = f * 4 - i, a = P[i].map((v, j) => v + (P[i + 1][j] - v) * q), t = k * 2.39996 + rand() * 0.9, d = (1 - (f - 0.5) * 1.25) * (2.1 + 1.6 * rand()), e = [a[0] + Math.cos(t) * d, a[1] + 0.5 + 0.7 * rand(), a[2] + Math.sin(t) * d]; bones.push([a, e, 0.085, 0.03]); puffs.push([...e, 0.95 + 0.55 * rand()]); }
  return shape(bones, puffs, seed + 1);
}

/** Plants pines on these places (x, y, x, y ...) and adds them to the group. */
export function pines(C, group, flood, places) {
  const kinds = [stone(6.6, 3.7, 0.4, 15, 11), aleppo(9.6, 1.6, 23), stone(8, 4.3, -0.7, 18, 37), stone(5.4, 2.9, 0.9, 12, 41), aleppo(8.2, -1.3, 59), stone(7.4, 3.3, -0.2, 13, 67)];
  plant(C, group, leafy(canvasTexture(1024, 512, drawNeedles, { wrap: false }), [1.25, 1.25, 1.2], flood, 0.12), places, kinds, { name: 'pine', size: [0.88, 1.42], tint: [[0.95, 1.12], [0.88, 1]] });
}
