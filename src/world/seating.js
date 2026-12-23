// The line a grandstand is built along. No graphics in here, so it can be tested.

// Points of a polyline, each with its distance along and its own outward direction (away from the track).
export function polyline(flat) {
  const P = [];
  for (let i = 0; i < flat.length; i += 2) P.push({ x: flat[i], y: flat[i + 1], z0: 0 });
  P.forEach((p, k) => {
    const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    p.nx = (b.y - a.y) / l; p.ny = -(b.x - a.x) / l;
    p.s = k ? P[k - 1].s + Math.hypot(p.x - P[k - 1].x, p.y - P[k - 1].y) : 0;
  });
  return P;
}
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const smoothed = (P, keys, reach) => P.map((p, k) => { const o = {}; for (const m of keys) o[m] = 0; let w = 0; const r = Math.min(reach, k, P.length - 1 - k); /* the ends stay where they are */ for (let q = -r; q <= r; q++) { const f = 1 + r - Math.abs(q); w += f; for (const m of keys) o[m] += P[k + q][m] * f; } for (const m of keys) o[m] /= w; return o; });
// How much of the row `depth` metres behind the front runs backwards, in metres: seats there would cross over each other.
export function folded(P, depth) {
  let m = 0; for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], dx = b.x - a.x, dy = b.y - a.y; if ((dx + (b.nx - a.nx) * depth) * dx + (dy + (b.ny - a.ny) * depth) * dy < 0) m += Math.hypot(dx, dy); } return m;
}
// The front of a stand as the map has it is the outline of a building: it hooks round the corners at both ends and follows every bay of a scalloped roof. Rows of seats do neither.
export function seatLine(front, depth) {
  let P = polyline(front); const dir = (k) => Math.atan2(P[k + 1].y - P[k].y, P[k + 1].x - P[k].x), n = P.length; if (n < 4) return P;
  const main = (from, step) => { const d = []; for (let k = from, l = 0; k >= 0 && k < n - 1 && l < 24; k += step) { d.push(dir(k)); l += P[k + 1].s - P[k].s; } const mid = d[Math.floor(d.length / 2)], off = d.map((v) => turn(mid, v)).sort((x, y) => x - y); return mid + off[off.length >> 1]; }; // the way the stand runs near this end
  let a = 0, b = n - 1; const first = main(0, 1), last = main(n - 2, -1); while (b - a > 4 && Math.abs(turn(first, dir(a))) > 0.35) a++; while (b - a > 4 && Math.abs(turn(last, dir(b - 1))) > 0.35) b--;
  const cut = (Q) => polyline(Q.flatMap((p) => [p.x, p.y])); if (P[b].s - P[a].s > 0.6 * P[n - 1].s) P = cut(P.slice(a, b + 1));
  let bends = 0, net = 0; for (let k = 1; k < P.length - 1; k++) { const t = turn(dir(k - 1), dir(k)); bends += Math.abs(t); net += t; } if (bends - Math.abs(net) > 2.5) P = cut(smoothed(P, ['x', 'y'], 10));
  for (let reach = 2; folded(P, depth) > 0 && reach < 2 * P.length; reach = Math.ceil(reach * 1.5)) { // rows that lean the same way as their neighbours never cross
    const N = P.map((_, k) => { let x = 0, y = 0; for (let q = Math.max(0, k - reach); q <= Math.min(P.length - 1, k + reach); q++) { x += P[q].nx; y += P[q].ny; } const l = Math.hypot(x, y) || 1; return [x / l, y / l]; }); P.forEach((p, k) => { [p.nx, p.ny] = N[k]; }); }
  return P;
}
