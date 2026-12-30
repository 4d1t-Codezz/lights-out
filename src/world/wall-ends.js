// Where the pit lane passes through the barriers, walls end. Small gaps between two ends are closed with a piece of wall, and a free end that faces the cars gets a stack of tyres.
import { outsideLane } from '../sim/pit.js';

const REACH = 7, WALL = 0.2, FACE = 0.18, BACK = 0.75, LIP = 1.05; // m: the widest gap that is closed; half the thickness of a joining wall; the lane's own wall, from its edge to its front and its back; how high it stands

/** The concrete walls along the pit lane, as unbroken runs of its metres on one side (s: 1 left, -1 right): everywhere the track's own barrier is not already standing. */
export function laneWalls(C) {
  const L = C.lane, T = C.track, o = {}, runs = []; for (const s of [1, -1]) {
    let run = null; for (let i = Math.max(0, L.enter - 30); i <= Math.min(L.n - 1, L.leave + 20); i++) { // as far as cutByLane takes the track's barrier away
      const w = (s > 0 ? L.wl : L.wr)[i], mouth = i < L.enter + 16 || i > L.leave - 16, d = s * (w + (mouth ? 1.2 : 0.2)); T.wall(L.x[i] - L.ty[i] * d, L.y[i] + L.tx[i] * d, o); // in the mouth openPitLane has moved the edge itself to the lane's side, so ask a metre further out
      const garage = s === -L.right && i > L.limit[0] + 100 && i < L.limit[1] - 1, need = !garage && (L.dig[i] > 0.015 || o.d < (mouth ? -1.2 : -1)); // its own thickness, or its face comes through the track's barrier
      if (!need) { run = null; continue; } if (!run) runs.push((run = { s, from: i, to: i })); run.to = i;
    }
  }
  return runs;
}

// Every end: its middle, its height, and the way the wall would have gone on.
function allEnds(C, lines) {
  const L = C.lane, out = []; for (const P of lines) for (let k = 0; k < P.length; k++) { const p = P[k], q = P[(k + P.length - 1) % P.length]; if (p.cut === q.cut) continue; const [e, on] = p.cut ? [q, p] : [p, q]; if (e.over || on.over) continue; const l = Math.hypot(on.x - e.x, on.y - e.y) || 1, back = WALL + (e.tyre ? 0.75 : 0); out.push({ x: e.x + e.nx * back, y: e.y + e.ny * back, z: e.z, ux: (on.x - e.x) / l, uy: (on.y - e.y) / l }); }
  for (const { s, from, to } of laneWalls(C)) for (const [i, way] of [[from, -1], [to, 1]]) { if (L.dig[i] > 0.015) continue; const d = s * ((s > 0 ? L.wl : L.wr)[i] + (FACE + BACK) / 2); out.push({ x: L.x[i] - L.ty[i] * d, y: L.y[i] + L.tx[i] * d, z: L.z[i], ux: way * L.tx[i], uy: way * L.ty[i] }); }
  return out;
}

/** joins: pieces of wall from end a to end b. cushions: tyre stacks [x, y, z]. free: the ends that stay open; near: those that can't be joined to it because the road or the lane lies between. */
export function wallEnds(C, lines) {
  const T = C.track, L = C.lane, q = {}, clear = (x, y, m) => { T.locate(x, y, T.nearest(x, y), q); return outsideLane(L, x, y) > m && Math.max(q.d - q.wl, -q.d - q.wr) > m; };
  const E = allEnds(C, lines), pairs = [], joined = new Set(), joins = [], cushions = []; for (const e of E) e.near = [];
  E.forEach((a, i) => E.slice(i + 1).forEach((b) => { const gap = Math.hypot(b.x - a.x, b.y - a.y); if (gap > REACH) return; let open = Math.abs(a.z - b.z) < 0.8; for (let f = 0; f <= 1 && open; f += 0.1) open = clear(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, 0.1); if (open) pairs.push({ a, b, gap }); else { a.near.push(b); b.near.push(a); } }));
  for (const { a, b, gap } of pairs.sort((p, r) => p.gap - r.gap)) { if (joined.has(a) || joined.has(b)) { a.near.push(b); b.near.push(a); continue; } joined.add(a).add(b); if (gap > 0.05) joins.push({ a, b }); }
  const free = E.filter((e) => !joined.has(e)); for (const e of free) {
    let k = 0, best = 1e9; for (let i = 0; i < L.n; i++) { const r = (L.x[i] - e.x) ** 2 + (L.y[i] - e.y) ** 2; if (r < best) { best = r; k = i; } } if (e.ux * L.tx[k] + e.uy * L.ty[k] > -0.3) continue; // the cars drive away from this end
    for (const side of [-1, 0, 1]) { const x = e.x + e.ux * 0.42 - e.uy * side * 0.68, y = e.y + e.uy * 0.42 + e.ux * side * 0.68; if (clear(x, y, 0.36)) cushions.push([x, y, e.z]); }
  }
  return { joins, cushions, free };
}
export const JOIN = { half: WALL, height: LIP };
