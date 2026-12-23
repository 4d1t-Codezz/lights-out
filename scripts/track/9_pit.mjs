// Builds the pit lane (public/tracks/<id>/pit.json) from OpenStreetMap: path, height (with the tunnel), width and boxes.
// Usage: node scripts/track/9_pit.mjs yas-marina
import fs from 'node:fs'; import { loadTrack } from '../load-track.mjs'; import { leadIn } from './lead.mjs';
const id = process.argv[2] || 'yas-marina', root = new URL('../../', import.meta.url), rd = (p) => JSON.parse(fs.readFileSync(new URL(p, root), 'utf8'));
const T = loadTrack(id), cfg = rd(`scripts/track/circuits/${id}.json`), P = cfg.pit, j = T.meta, a0 = (cfg.lat0 * Math.PI) / 180, mlat = 111132.92 - 559.82 * Math.cos(2 * a0) + 1.175 * Math.cos(4 * a0), mlon = 111412.84 * Math.cos(a0) - 93.5 * Math.cos(3 * a0);
const terrain = new Int16Array(fs.readFileSync(new URL(`public/tracks/${id}/terrain.bin`, root)).buffer.slice(0)), t = j.terrain;
const groundZ = (x, y) => { const u = (x - t.x0) / t.g, v = (y - t.y0) / t.g, a = Math.floor(u), b = Math.floor(v), p = u - a, q = v - b, k = b * t.w + a, h = terrain; return ((h[k] * (1 - p) + h[k + 1] * p) * (1 - q) + (h[k + t.w] * (1 - p) + h[k + t.w + 1] * p) * q) * (t.unit || 0.01); };
let pts = []; if (P.path) { // drawn by hand: [[metres from the finish, metres left of the centreline], ...]
  const u = P.path.map(([s], i) => s + T.length * P.path.slice(1, i + 1).filter(([v], k) => v < P.path[k][0] - T.length / 2).length); for (let i = 1; i < u.length; i++) for (let s = u[i - 1]; s < u[i]; s += 2) { const f = (s - u[i - 1]) / (u[i] - u[i - 1]), p = T.posAt(s, P.path[i - 1][1] * (1 - f) + P.path[i][1] * f); pts.push([p.x, p.y]); }
} else { const osm = rd(`data-raw/${id}/raceway.json`).elements; for (const w of P.ways) { const g = osm.find((e) => e.id === w).geometry.map((q) => [(q.lon - cfg.lon0) * mlon, (q.lat - cfg.lat0) * mlat]); pts.push(...(pts.length ? g.slice(1) : g)); } }
const loc = {}, smooth = (a, b, v) => { const u = Math.min(1, Math.max(0, (v - a) / (b - a))); return u * u * (3 - 2 * u); };
const resample = (pts) => { const o = [pts[0]]; let carry = 0; for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], l = Math.hypot(bx - ax, by - ay); let u = 1 - carry; for (; u <= l; u += 1) o.push([ax + ((bx - ax) * u) / l, ay + ((by - ay) * u) / l]); carry = l - (u - 1); } return o; };
const blur = (a, s) => { const n = a.length, r = Math.ceil(3 * s); return a.map((_, i) => { let v = 0, w = 0; for (let q = -r; q <= r; q++) { const k = Math.exp(-(q * q) / (2 * s * s)); v += k * a[Math.min(n - 1, Math.max(0, i + q))]; w += k; } return v / w; }); };
pts = resample(pts);
// beside the garages the real lane is parallel to the track, so put its fast lane at a fixed distance from the pit wall
// The nearest road is looked for from just behind the point before to 150 m ahead of it: another part of the circuit can be nearer, as Monaco's harbour road is.
const mainOf = ([x, y], i) => { let near = -1; if (i) for (let q = -5, best = 1e9; q * T.step < 150; q++) { const k = (loc.i + q + T.n) % T.n, d = Math.hypot(T.x[k] - x, T.y[k] - y); if (d < best) { best = d; near = k; } } T.locate(x, y, near, loc); return [loc.s, loc.d, loc.z]; }, inBoxes = (s) => { const u = ((s - P.straight[0] + T.length) % T.length), L = (P.straight[1] - P.straight[0] + T.length) % T.length; return u < L ? smooth(0, 30, u) * smooth(0, 30, L - u) : 0; };
pts = pts.map((q, i) => { const [s, d] = mainOf(q, i), k = inBoxes(s), p = T.posAt(s, d + (P.fastLane - d) * k); return [p.x, p.y]; });
let X = blur(pts.map((p) => p[0]), 4), Y = blur(pts.map((p) => p[1]), 4); pts = resample(X.map((x, i) => [x, Y[i]])); X = pts.map((p) => p[0]); Y = pts.map((p) => p[1]);
const side = Math.sign(P.garages - P.fastLane) /* of the lane: at Monaco the garages stand between it and the track */, n = X.length, M = pts.map(mainOf); let turns = 0; const ms = M.map(([s], i) => { if (i && s < M[i - 1][0] - T.length / 2) turns++; return s + turns * T.length; }); for (let i = 1; i < n; i++) ms[i] = Math.max(ms[i], ms[i - 1]); // the lap distance each metre of pit lane counts for
const at = (s) => ms.findIndex((v) => v >= s), L = T.length, A = at(P.gore[0]), B = at(P.gore[1] + L), wl = [], wr = [];
// the apron is at full width 12 m before the first box and after the last, however short the straight part of the lane is, or cars could not reach those boxes
const boxAt = (k) => P.boxes[0] + ((P.boxes[1] - P.boxes[0]) * (k + 0.5)) / P.teams.length, apron = (s) => { const from = boxAt(0) - 42, u = (s - from + 2 * T.length) % T.length, l = boxAt(P.teams.length - 1) + 42 - from; return u < l ? smooth(0, 30, u) * smooth(0, 30, l - u) : 0; };
for (let i = 0; i < n; i++) { const k = inBoxes(M[i][0]), a = P.half + (Math.abs(P.fastLane - P.wall) - P.half) * k, b = P.half + (Math.abs(P.garages - P.fastLane) - P.half) * Math.max(k, apron(M[i][0])); wl.push(side < 0 ? a : b); wr.push(side < 0 ? b : a); }
// height: on the ground, level with the track at both ends, and down under the track in between
let gz = blur(X.map((x, i) => groundZ(x, Y[i])), 5); gz = gz.map((z, i) => { const [, d, mz] = M[i], k = Math.max(1 - smooth(8, 14, Math.abs(d)), 0); return z * (1 - k) + mz * k; }); gz = blur(gz, 3);
// A lane is never built steeper than STEEP, but the ground read off the map can be (a bank, a wall between two levels). Halfway between the highest and the lowest profile that keep to it is the closest one, and beside the track the track's own height goes first.
const STEEP = 0.12; if (gz.some((z, i) => i && Math.abs(z - gz[i - 1]) > STEEP)) {
  const reach = (a) => { const o = [...a]; for (let i = 1; i < n; i++) o[i] = Math.max(o[i], o[i - 1] - STEEP); for (let i = n - 2; i >= 0; i--) o[i] = Math.max(o[i], o[i + 1] - STEEP); return o; }, up = reach(gz), down = reach(gz.map((z) => -z)).map((z) => -z);
  const held = M.map(([, d], i) => (Math.abs(d) < 8 ? gz[i] : null)), low = reach(held.map((z) => z ?? -1e9)), high = reach(held.map((z) => (z == null ? -1e9 : -z))).map((z) => -z);
  gz = blur(gz.map((z, i) => held[i] ?? Math.max(low[i], Math.min(high[i], (up[i] + down[i]) / 2))), 5);
}
const c0 = P.tunnel ? at(P.tunnel[0] + L) : 0, c1 = P.tunnel ? at(P.tunnel[1] + L) : -1, R = P.ramp, dig = X.map((_, i) => (!P.tunnel ? 0 : i < c0 ? smooth(c0 - R, c0, i) : i > c1 ? 1 - smooth(c1, c1 + R, i) : 1)), z = blur(gz.map((v, i) => v - (P.depth || 0) * dig[i]), 4);
const slope = Math.max(...z.map((v, i) => (i ? Math.abs(v - z[i - 1]) : 0))), f = (a, k = 3) => a.map((v) => +v.toFixed(k));
const boxes = P.teams.map((_, k) => at(boxAt(k) + L));
const limit = [at(P.limit[0]), at(P.limit[1] + L)]; for (const [k, v] of Object.entries({ 'gore[0]': A, 'gore[1]': B, 'limit[0]': limit[0], 'limit[1]': limit[1], boxes: Math.min(...boxes) })) if (v < 0) throw new Error(`pit.${k} is past the end of the lane`);
const lane = leadIn({ n, step: 1, x: f(X), y: f(Y), z: f(z), wl: f(wl, 2), wr: f(wr, 2), ms: f(ms, 2), enter: A, leave: B, cover: [c0, c1], dig: f(dig), limit, speed: P.speed, boxes, teams: P.teams, boxD: P.box - P.fastLane, garages: P.garages, fastLane: P.fastLane }, T, P.lead); fs.writeFileSync(new URL(`public/tracks/${id}/pit.json`, root), JSON.stringify(lane));
// no tree may stand on the lane or lean over it
const sf = new URL(`public/tracks/${id}/scenery.json`, root), sc = JSON.parse(fs.readFileSync(sf)), tr = sc.trees, keep = []; if (tr) { for (let k = 0; k < tr.length; k += 2) if (!X.some((x, i) => i % 3 === 0 && Math.hypot(x - tr[k], Y[i] - tr[k + 1]) < 8.5)) keep.push(tr[k], tr[k + 1]); if (keep.length < tr.length) { sc.trees = keep; fs.writeFileSync(sf, JSON.stringify(sc)); console.log('trees cleared from the lane:', (tr.length - keep.length) / 2); } }
console.log({ n, A, B, cover: [c0, c1], steepest: slope.toFixed(3), boxes: boxes.join(), zmin: Math.min(...z).toFixed(2), wlA: wl[A], wr: wr[boxes[0]].toFixed(1), limit: [at(P.limit[0]), at(P.limit[1] + L)] });
