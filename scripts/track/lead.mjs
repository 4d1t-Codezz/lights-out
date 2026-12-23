// How a car gets into the pit lane. The map says where the lane runs, but not how to drive onto it, so this finds where the lane really leaves the road and puts a drivable way in before that point:
// off the racing line and along the road for long enough to brake, then one even curve onto the lane. 9_pit.mjs uses it; on circuits already built: node scripts/track/lead.mjs <id> ...
import fs from 'node:fs'; import { loadTrack } from '../load-track.mjs';
const CURVE = 40, ROAD = 70, BRAKE = 200, HAIRPIN = 1 / 25, r = (v, k) => +v.toFixed(k); // metres: the turn-in, the least road before the lane leaves it, the room to slow down for the speed limit, and the curve (1/m) of a corner as slow as that limit
const smooth = (a, len) => a.map((v, i) => { if (i > len + 12) return v; let sum = 0, w = 0; for (let q = -12; q <= 12; q++) { const j = i + q, g = Math.exp(-(q * q) / 32), u = j < 0 ? 2 * a[0] - a[-j] : a[j]; sum += g * u; w += g; } return r(sum / w, 3); }); // no kink where the two parts meet
export function leadIn(lane, T, by = null) { // lane: the contents of pit.json. by: [metres before the lane leaves the road where the way in starts, and where it leaves the racing line], set by hand
  const side = Math.sign(lane.fastLane), at = Array.from({ length: Math.min(lane.n, 400) }, (_, i) => T.locate(lane.x[i], lane.y[i], -1, {})), off = at.findIndex((q) => q.d * side > (side > 0 ? q.wl : q.wr)); if (off < 5) throw new Error('the pit lane must start on the road and then leave it');
  const c = at[off], slope = (c.d - at[off - 5].d) / 5, back = (u) => (c.s - u + T.length) % T.length, turned = (u) => { const q = T.posAt(back(u), 0).hd - T.posAt(c.s, 0).hd; return Math.atan2(Math.sin(q), Math.cos(q)); }; // turned: how far the road itself bends in the last u metres before the lane leaves it
  // The way across the road, from the lane backwards: at first in the lane's own direction, then turning until it runs along the road. Where the road bends away from the lane a car hardly has to turn at all.
  const across = (turn) => { const d = [c.d]; for (let u = 1; u <= turn; u++) { const a = slope - turned(u - 0.5); if (a * slope <= 0) break; d.push(d[u - 1] - a * (1 - (u - 0.5) / turn)); } return d; };
  const lineAt = (u) => T.line[Math.round(back(u) / T.step) % T.n], edge = (side > 0 ? c.wr : c.wl) - 2; let way = null, worst = 1e9; // the turn that leaves the least to swing across from the racing line, and stays on the road
  const widest = Math.max(12, Math.min(CURVE, Math.floor((2 * (Math.abs(c.d) + edge)) / Math.max(Math.abs(slope), 1e-3)))); // the curve must fit between the far edge and the lane
  for (let turn = Math.min(widest, Math.max(15, Math.ceil(Math.abs(slope) * 80))); turn <= widest; turn++) { const d = across(turn), from = d.at(-1), swing = Math.max(0, (lineAt(d.length + 40) - from) * side) + Math.max(0, -from * side - edge) * 10 - turn * 0.02; if (swing < worst) { worst = swing; way = d; } }
  const turn = way.length - 1;
  const len = by ? by[0] : Math.max(ROAD, turn + 30, BRAKE - (lane.limit[0] - off)); let held = by ? by[0] - by[1] : 0; // a hairpin on the way in (Rascasse) is taken on the racing line, as slowly as the pit lane: the car moves across after it
  if (!by) for (let i = 0; i < len - turn - 10; i++) if (Math.abs(T.rl.k[Math.round(back(len - i) / T.step) % T.n]) > HAIRPIN) held = i;
  const front = Array.from({ length: len }, (_, i) => { const m = len - i, u = Math.min(m, turn), s = (c.s - m + T.length) % T.length, d = way[u], k = Math.min(1, Math.max(0, i - held) / (len - turn - held || 1)), ease = k * k * (3 - 2 * k), line = T.line[Math.round(s / T.step) % T.n]; return T.posAt(s, line + (d - line) * ease); });
  const on = (v) => v - off + len, join = (a, b) => a.concat(b.slice(off)), o = { ...lane, n: lane.n - off + len, x: smooth(join(front.map((p) => p.x), lane.x), len), y: smooth(join(front.map((p) => p.y), lane.y), len), z: join(front.map((p) => r(p.z, 3)), lane.z), ms: join(front.map((_, i) => r(lane.ms[off] - len + i, 2)), lane.ms) };
  for (const k of ['wl', 'wr', 'dig']) o[k] = join(new Array(len).fill(k === 'dig' ? 0 : lane[k][off]), lane[k]);
  return Object.assign(o, { enter: len - 10, leave: on(lane.leave), cover: lane.cover[1] < lane.cover[0] ? lane.cover : lane.cover.map(on), limit: lane.limit.map(on), boxes: lane.boxes.map(on) });
}
if (process.argv[1]?.endsWith('lead.mjs')) for (const id of process.argv.slice(2)) {
  const f = new URL(`../../public/tracks/${id}/pit.json`, import.meta.url), lane = JSON.parse(fs.readFileSync(f)), o = leadIn(lane, loadTrack(id)); fs.writeFileSync(f, JSON.stringify(o)); console.log(id, 'road before the turn-off', lane.enter, '->', o.enter, 'm, lane', lane.n, '->', o.n);
}
