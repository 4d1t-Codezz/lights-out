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
// A pit lane is never as steep as the ground on the map can be (scripts/track/9_pit.mjs), so where the two differ the ground is brought to the lane, fading out over 8 m beside it.
export function levelLane(C, t) {
  const L = C.lane, h = C.heights, unit = heightUnit(t), FADE = 8, move = new Map();
  for (let i = 0; i < L.n; i++) { if (L.dig[i] > 0) continue; const off = L.z[i] - C.groundZ(L.x[i], L.y[i]), by = Math.sign(off) * Math.max(0, Math.abs(off) - 0.1); if (!by) continue; const R = Math.max(L.wl[i], L.wr[i]) + FADE;
    for (let b = Math.ceil((L.y[i] - R - t.y0) / t.g); b <= (L.y[i] + R - t.y0) / t.g; b++) for (let a = Math.ceil((L.x[i] - R - t.x0) / t.g); a <= (L.x[i] + R - t.x0) / t.g; a++) { if (a < 0 || b < 0 || a >= t.w || b >= t.h) continue;
      const dx = t.x0 + a * t.g - L.x[i], dy = t.y0 + b * t.g - L.y[i], d = dy * L.tx[i] - dx * L.ty[i], out = Math.max(0, Math.hypot(dx, dy) - (d > 0 ? L.wl[i] : L.wr[i])), f = Math.max(0, 1 - out / FADE), k = b * t.w + a, m = move.get(k); if (f > 0 && (!m || out < m.out || (out === m.out && Math.hypot(dx, dy) < m.r))) move.set(k, { out, r: Math.hypot(dx, dy), by: by * f }); } }
  for (const [k, m] of move) h[k] += Math.round(m.by / unit);
}
