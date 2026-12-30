// How high the ground is, near the circuit and out to the horizon.
// The land beyond the near ground: heights on rings that open out with distance, in tenths of a metre above farZ (scripts/track/15_land.py).
export function farLand({ land: l, farZ }, h) {
  const k = Math.log(l.r1 / l.r0) / (l.rings - 1), z = (i, s) => farZ + h[i * l.spokes + (s % l.spokes)] / 10;
  return { ...l, z, radius: (i) => l.r0 * Math.exp(k * i), at(x, y) {
    const u = Math.min(l.rings - 1.001, Math.max(0, Math.log(Math.hypot(x - l.x, y - l.y) / l.r0) / k)), v = ((Math.atan2(y - l.y, x - l.x) / (2 * Math.PI) + 1) % 1) * l.spokes, i = Math.floor(u), s = Math.floor(v), f = u - i, e = v - s;
    return (z(i, s) * (1 - e) + z(i, s + 1) * e) * (1 - f) + (z(i + 1, s) * (1 - e) + z(i + 1, s + 1) * e) * f;
  } };
}
// The near ground is a grid of whole numbers of `unit` metres; beyond it the far land, or a flat plain where a circuit has none.
export const heightUnit = (terrain) => terrain.unit || 0.01; // metres per step of the near ground: coarser where the hills are too high for hundredths
export function nearLand({ terrain: t, farZ }, h, far) {
  const unit = heightUnit(t);
  return (x, y) => {
    const u = (x - t.x0) / t.g, v = (y - t.y0) / t.g; if (u < 0 || v < 0 || u >= t.w - 1 || v >= t.h - 1) return far ? far.at(x, y) : farZ; const a = Math.floor(u), b = Math.floor(v), p = u - a, q = v - b, k = b * t.w + a;
    return ((h[k] * (1 - p) + h[k + 1] * p) * (1 - q) + (h[k + t.w] * (1 - p) + h[k + t.w + 1] * p) * q) * unit;
  };
}
// Between the road and its barriers the ground is graded: it leaves the road's edge at no more than GRADE and carries none of the lumps a height map 4 m apart leaves there. Beyond the barriers that fades out.
const GRADE = 0.1, BEYOND = 14;
export function gradeVerges(T, t, h) {
  const unit = heightUnit(t), R = 44, road = new Map(), o = {}, q = {};
  for (let i = 0; i < T.n; i++) { const s = i * T.step; if (T.onDeck(s) || T.inTunnel(s, 12)) continue; for (let b = Math.ceil((T.y[i] - R - t.y0) / t.g); b <= (T.y[i] + R - t.y0) / t.g; b++) for (let a = Math.ceil((T.x[i] - R - t.x0) / t.g); a <= (T.x[i] + R - t.x0) / t.g; a++) { if (a < 1 || b < 1 || a >= t.w - 1 || b >= t.h - 1) continue; const k = b * t.w + a, r = Math.hypot(t.x0 + a * t.g - T.x[i], t.y0 + b * t.g - T.y[i]), low = r < Math.max(T.wl[i], T.wr[i]) + 1.5 * t.g ? T.z[i] : 1e9; let m = road.get(k); if (!m) road.set(k, (m = { r, i, low })); else if (r < m.r) { m.r = r; m.i = i; } m.low = Math.min(m.low, low); } }
  const cells = []; for (const [k, m] of road) {
    const x = t.x0 + (k % t.w) * t.g, y = t.y0 + Math.floor(k / t.w) * t.g; T.locate(x, y, m.i, q); if (T.onDeck(q.s)) continue; /* beside a road that dives under a bridge: the road above must not lift this ground through the abutment */ const out = Math.max(q.d - q.wl, -q.d - q.wr); T.wall(x, y, o); if (o.d < -BEYOND) continue;
    if (m.low < T.z[q.i] - 2.5) { const z = h[k] * unit; cells.push({ k, out: 0, wall: 0, was: z, z: Math.min(z, m.low - 0.1) }); continue; } // a second road close by and much lower, as below Monaco's hairpin: the wall between them holds the height, not a slope that would poke through it
    if (out < 1.5) { const top = T.heightAt(q.i, Math.max(-q.wr, Math.min(q.wl, q.d))) - 0.1, z = h[k] * unit; if (z > top) cells.push({ k, out, wall: o.d, was: z, z: top }); continue; } // under the road and at its edge the ground only has to stay below it
    const edge = T.heightAt(q.i, q.d > 0 ? q.wl : -q.wr), z = h[k] * unit; cells.push({ k, out, wall: o.d, was: z, z: Math.max(edge - 0.1 - GRADE * out, Math.min(edge + 0.02 + GRADE * out, z)) });
  }
  const now = new Map(cells.map((c) => [c.k, c])), at = (k) => now.get(k)?.z ?? h[k] * unit;
  for (let pass = 0; pass < 6; pass++) { const next = cells.map((c) => (c.wall > -5 && c.out > 3 ? 0.4 * c.z + 0.15 * (at(c.k - 1) + at(c.k + 1) + at(c.k - t.w) + at(c.k + t.w)) : c.z)); cells.forEach((c, i) => { c.z = next[i]; }); }
  for (const c of cells) { const f = Math.min(1, Math.max(0, (c.wall + BEYOND) / (BEYOND - 3))); h[c.k] = Math.round((c.was + (c.z - c.was) * f) / unit); }
  clearTunnels(T, t, h);
}
/** The map only knows the hill over a tunnel. Between its walls the ground stays below the road. */
function clearTunnels(T, t, h) {
  const unit = heightUnit(t), q = {}, o = {}, seen = new Set(); for (const [from, to] of T.tunnels) for (let s = from; s <= to; s += T.step) { const i = Math.round(s / T.step) % T.n, R = Math.max(T.wl[i], T.wr[i]) + 14;
    for (let b = Math.max(0, Math.ceil((T.y[i] - R - t.y0) / t.g)); b <= Math.min(t.h - 1, (T.y[i] + R - t.y0) / t.g); b++) for (let a = Math.max(0, Math.ceil((T.x[i] - R - t.x0) / t.g)); a <= Math.min(t.w - 1, (T.x[i] + R - t.x0) / t.g); a++) { const k = b * t.w + a; if (seen.has(k)) continue; const x = t.x0 + a * t.g, y = t.y0 + b * t.g; T.locate(x, y, i, q); if (!T.inTunnel(q.s)) continue; seen.add(k); T.wall(x, y, o); if (o.d < -1.5 * t.g) continue; // a point just behind the wall still lifts the ground in front of it
      h[k] = Math.min(h[k], Math.floor((T.heightAt(q.i, Math.max(-q.wr, Math.min(q.wl, q.d))) - 0.1) / unit)); } }
}
// A pit lane is never as steep as the ground on the map can be (scripts/track/9_pit.mjs), so where the two differ the ground is brought to the lane, fading out over 8 m beside it.
export function levelLane(C, t) {
  const L = C.lane, h = C.heights, unit = heightUnit(t), FADE = 8, move = new Map();
  for (let i = 0; i < L.n; i++) { if (L.dig[i] > 0) continue; const off = L.z[i] - C.groundZ(L.x[i], L.y[i]), by = Math.sign(off) * Math.max(0, Math.abs(off) - 0.1); if (!by) continue; const R = Math.max(L.wl[i], L.wr[i]) + FADE;
    for (let b = Math.ceil((L.y[i] - R - t.y0) / t.g); b <= (L.y[i] + R - t.y0) / t.g; b++) for (let a = Math.ceil((L.x[i] - R - t.x0) / t.g); a <= (L.x[i] + R - t.x0) / t.g; a++) { if (a < 0 || b < 0 || a >= t.w || b >= t.h) continue;
      const dx = t.x0 + a * t.g - L.x[i], dy = t.y0 + b * t.g - L.y[i], d = dy * L.tx[i] - dx * L.ty[i], out = Math.max(0, Math.hypot(dx, dy) - (d > 0 ? L.wl[i] : L.wr[i])), f = Math.max(0, 1 - out / FADE), k = b * t.w + a, m = move.get(k); if (f > 0 && (!m || out < m.out || (out === m.out && Math.hypot(dx, dy) < m.r))) move.set(k, { out, r: Math.hypot(dx, dy), by: by * f }); } }
  for (const [k, m] of move) h[k] += Math.round(m.by / unit);
  // That moves the ground as a whole, so on a hillside the uphill half still lies over the lane: there it is cut away, and the bank starts beside the lane.
  const T = C.track, cap = new Map(), CORE = 1.5 * t.g, BANK = 0.7, q = {}; for (let i = 0; i < L.n; i++) { if (L.dig[i] > 0) continue; const R = Math.max(L.wl[i], L.wr[i]) + CORE + FADE;
    for (let b = Math.ceil((L.y[i] - R - t.y0) / t.g); b <= (L.y[i] + R - t.y0) / t.g; b++) for (let a = Math.ceil((L.x[i] - R - t.x0) / t.g); a <= (L.x[i] + R - t.x0) / t.g; a++) { if (a < 0 || b < 0 || a >= t.w || b >= t.h) continue; const dx = t.x0 + a * t.g - L.x[i], dy = t.y0 + b * t.g - L.y[i], d = dy * L.tx[i] - dx * L.ty[i], r = Math.hypot(dx, dy), k = b * t.w + a; if (!(cap.get(k)?.r <= r)) cap.set(k, { r, top: L.z[i] - 0.06 + BANK * Math.max(0, r - (d > 0 ? L.wl[i] : L.wr[i]) - CORE) }); } } // the nearest metre of the lane counts: it climbs, and a lower one further on would undercut it
  for (const [k, { top }] of cap) { if (h[k] * unit <= top) continue; const x = t.x0 + (k % t.w) * t.g, y = t.y0 + Math.floor(k / t.w) * t.g; T.locate(x, y, T.nearest(x, y), q); const out = Math.max(q.d - q.wl, -q.d - q.wr); if (out < 1) continue; const low = out > t.g ? top : Math.max(top, T.heightAt(q.i, Math.max(-q.wr, Math.min(q.wl, q.d))) - 0.4); if (h[k] * unit > low) h[k] = Math.round(low / unit); } // what carries the track stays, and right beside it the ground goes no lower than the verge reaches
}
