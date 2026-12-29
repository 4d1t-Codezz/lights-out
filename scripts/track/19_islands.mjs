// Barriers the map lacks: closes ground between two roads that every car could cross. Writes into ground.bin, where the game reads the distance to the nearest barrier (1/8 m steps, 128 = at the barrier).
// node scripts/track/19_islands.mjs            Running it again changes nothing: a cell only ever gets nearer to a barrier.
import fs from 'node:fs'; import zlib from 'node:zlib'; import { loadTrack } from '../load-track.mjs'; import { BANK } from '../../src/world/monaco.js';

const FROM = 0.08; // the lower road's racing line brushes the first metres of the bank, so the solid part begins just behind the turn

/** The hairpin at Monaco: the planted bank between the road going down and the road coming back. */
export function hairpin(T, n = 60) {
  const side = (at, from) => Array.from({ length: n + 1 }, (_, k) => { const [s, gap] = at(from + ((1 - from) * k) / n), c = T.posAt(s), o = T.wl[c.i] + gap; return [c.x - Math.sin(c.hd) * o, c.y + Math.cos(c.hd) * o]; });
  return [...side(BANK.low, FROM), ...side(BANK.up, 0).reverse()];
}
const inside = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
/** Metres to the outline, negative inside it. */
export function away(P, x, y) {
  let d = Infinity; P.forEach(([a, b], k) => { const [c, e] = P[(k + 1) % P.length], l = (c - a) ** 2 + (e - b) ** 2 || 1, f = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (e - b)) / l)); d = Math.min(d, Math.hypot(x - a - (c - a) * f, y - b - (e - b) * f)); });
  return inside(P, x, y) ? -d : d;
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const T = loadTrack('monaco'), P = hairpin(T), file = new URL('../../public/tracks/monaco/ground.bin', import.meta.url), raw = Buffer.from(zlib.gunzipSync(fs.readFileSync(file))), { x0, y0, w, h, g } = T.g, at = w * h; let changed = 0;
  for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) {
    const x = x0 + (a + 0.5) * g, y = y0 + (b + 0.5) * g; if (Math.hypot(x - P[0][0], y - P[0][1]) > 160) continue;
    const v = Math.max(0, Math.min(255, Math.round(128 + 8 * away(P, x, y)))), k = at + b * w + a; if (v < raw[k]) { raw[k] = v; changed++; }
  }
  fs.writeFileSync(file, zlib.gzipSync(raw, { level: 9 })); console.log(changed, 'cells are nearer to a barrier now');
}
