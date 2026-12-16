// Builds the pit lane (public/tracks/<id>/pit.json) from OpenStreetMap: path, height (with the tunnel), width and boxes.
// Usage: node scripts/track/9_pit.mjs yas-marina
import fs from 'node:fs'; import { loadTrack } from '../load-track.mjs';
const id = process.argv[2] || 'yas-marina', root = new URL('../../', import.meta.url), rd = (p) => JSON.parse(fs.readFileSync(new URL(p, root), 'utf8'));
const T = loadTrack(id), cfg = rd(`scripts/track/circuits/${id}.json`), P = cfg.pit, j = T.meta, a0 = (cfg.lat0 * Math.PI) / 180, mlat = 111132.92 - 559.82 * Math.cos(2 * a0) + 1.175 * Math.cos(4 * a0), mlon = 111412.84 * Math.cos(a0) - 93.5 * Math.cos(3 * a0);
const osm = rd(`data-raw/${id}/raceway.json`).elements, terrain = new Int16Array(fs.readFileSync(new URL(`public/tracks/${id}/terrain.bin`, root)).buffer.slice(0)), t = j.terrain;
const groundZ = (x, y) => { const u = (x - t.x0) / t.g, v = (y - t.y0) / t.g, a = Math.floor(u), b = Math.floor(v), p = u - a, q = v - b, k = b * t.w + a, h = terrain; return ((h[k] * (1 - p) + h[k + 1] * p) * (1 - q) + (h[k + t.w] * (1 - p) + h[k + t.w + 1] * p) * q) / 100; };
let pts = []; for (const w of P.ways) { const g = osm.find((e) => e.id === w).geometry.map((q) => [(q.lon - cfg.lon0) * mlon, (q.lat - cfg.lat0) * mlat]); pts.push(...(pts.length ? g.slice(1) : g)); }
const loc = {}, smooth = (a, b, v) => { const u = Math.min(1, Math.max(0, (v - a) / (b - a))); return u * u * (3 - 2 * u); };
const resample = (pts) => { const o = [pts[0]]; let carry = 0; for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], l = Math.hypot(bx - ax, by - ay); let u = 1 - carry; for (; u <= l; u += 1) o.push([ax + ((bx - ax) * u) / l, ay + ((by - ay) * u) / l]); carry = l - (u - 1); } return o; };
const blur = (a, s) => { const n = a.length, r = Math.ceil(3 * s); return a.map((_, i) => { let v = 0, w = 0; for (let q = -r; q <= r; q++) { const k = Math.exp(-(q * q) / (2 * s * s)); v += k * a[Math.min(n - 1, Math.max(0, i + q))]; w += k; } return v / w; }); };
pts = resample(pts);
// beside the garages the real lane is parallel to the track, so put its fast lane at a fixed distance from the pit wall
const mainOf = (x, y) => { T.locate(x, y, -1, loc); return [loc.s, loc.d, loc.z]; }, inBoxes = (s) => { const u = ((s - P.straight[0] + T.length) % T.length), L = (P.straight[1] - P.straight[0] + T.length) % T.length; return u < L ? smooth(0, 30, u) * smooth(0, 30, L - u) : 0; };
pts = pts.map(([x, y]) => { const [s, d] = mainOf(x, y), k = inBoxes(s), p = T.posAt(s, d + (P.fastLane - d) * k); return [p.x, p.y]; });
let X = blur(pts.map((p) => p[0]), 4), Y = blur(pts.map((p) => p[1]), 4); pts = resample(X.map((x, i) => [x, Y[i]])); X = pts.map((p) => p[0]); Y = pts.map((p) => p[1]);
const side = Math.sign(P.garages), n = X.length, M = pts.map(([x, y]) => mainOf(x, y)); let turns = 0; const ms = M.map(([s], i) => { if (i && s < M[i - 1][0] - T.length / 2) turns++; return s + turns * T.length; }); for (let i = 1; i < n; i++) ms[i] = Math.max(ms[i], ms[i - 1]); // the lap distance each metre of pit lane counts for
const at = (s) => ms.findIndex((v) => v >= s), L = T.length, A = at(P.gore[0]), B = at(P.gore[1] + L), wl = [], wr = [];
for (let i = 0; i < n; i++) { const k = inBoxes(M[i][0]), a = P.half + (Math.abs(P.fastLane - P.wall) - P.half) * k, b = P.half + (Math.abs(P.garages - P.fastLane) - P.half) * k; wl.push(side < 0 ? a : b); wr.push(side < 0 ? b : a); }
// height: on the ground, level with the track at both ends, and down under the track in between
let gz = blur(X.map((x, i) => groundZ(x, Y[i])), 5); gz = gz.map((z, i) => { const [, d, mz] = M[i], k = Math.max(1 - smooth(8, 14, Math.abs(d)), 0); return z * (1 - k) + mz * k; }); gz = blur(gz, 3);
const c0 = P.tunnel ? at(P.tunnel[0] + L) : 0, c1 = P.tunnel ? at(P.tunnel[1] + L) : -1, R = P.ramp, dig = X.map((_, i) => (!P.tunnel ? 0 : i < c0 ? smooth(c0 - R, c0, i) : i > c1 ? 1 - smooth(c1, c1 + R, i) : 1)), z = blur(gz.map((v, i) => v - (P.depth || 0) * dig[i]), 4);
const slope = Math.max(...z.map((v, i) => (i ? Math.abs(v - z[i - 1]) : 0))), f = (a, k = 3) => a.map((v) => +v.toFixed(k));
const boxes = P.teams.map((_, k) => at(P.boxes[0] + ((P.boxes[1] - P.boxes[0]) * (k + 0.5)) / P.teams.length + L));
fs.writeFileSync(new URL(`public/tracks/${id}/pit.json`, root), JSON.stringify({ n, step: 1, x: f(X), y: f(Y), z: f(z), wl: f(wl, 2), wr: f(wr, 2), ms: f(ms, 2), enter: A, leave: B, cover: [c0, c1], dig: f(dig), limit: [at(P.limit[0]), at(P.limit[1] + L)], speed: P.speed, boxes, teams: P.teams, boxD: P.box - P.fastLane, garages: P.garages, fastLane: P.fastLane }));
// no tree may stand on the lane or lean over it
const sf = new URL(`public/tracks/${id}/scenery.json`, root), sc = JSON.parse(fs.readFileSync(sf)), tr = sc.trees, keep = []; if (tr) { for (let k = 0; k < tr.length; k += 2) if (!X.some((x, i) => i % 3 === 0 && Math.hypot(x - tr[k], Y[i] - tr[k + 1]) < 8.5)) keep.push(tr[k], tr[k + 1]); if (keep.length < tr.length) { sc.trees = keep; fs.writeFileSync(sf, JSON.stringify(sc)); console.log('trees cleared from the lane:', (tr.length - keep.length) / 2); } }
console.log({ n, A, B, cover: [c0, c1], steepest: slope.toFixed(3), boxes: boxes.join(), zmin: Math.min(...z).toFixed(2), wlA: wl[A], wr: wr[boxes[0]].toFixed(1), limit: [at(P.limit[0]), at(P.limit[1] + L)] });
