// What stands at the edge of the circuit: steel rails or concrete walls, tyre walls where a car would hit hard, sponsor boards in runs, debris fences and light panels.
import { outsideLane } from '../sim/pit.js';
import * as THREE from 'three';
import { canvasTexture, geometry, patch, rng, simplerFar } from './util.js';
import { PLACE } from './places.js';
import { onBridge, underBridge } from './structures.js';
import { JOIN, laneWalls, wallEnds } from './wall-ends.js';

export const NAMES = [['#ffffff', '#00843d', 'aramco'], ['#ffd100', '#111', 'PIRELLI'], ['#00573f', '#c9a84c', 'ROLEX'], ['#0d1b3d', '#fff', 'crypto.com'], ['#bd8b4a', '#fff', 'ETIHAD'], ['#ffcc00', '#d40511', 'DHL'], ['#205527', '#fff', 'Heineken'], ['#e2231a', '#fff', 'Lenovo'], ['#232f3e', '#ff9900', 'aws'], ['#e10600', '#fff', 'F1']], BOARDS = PLACE.boards ?? NAMES; // boards: the names seen at this circuit, [wall, letters, text]
export const PANEL = 3; const PLAIN = -1, FH = 1.05, TH = 0.4, MESH = 2.9, LEAN = [0.6, 0.55], STEP = 2; // points per sponsor panel; in the place of a point's number in its panel: no name here; wall height, thickness; the fence above it: upright part, then how far its top leans over the track and rises; metres between points
// barrier outlines from the track data, every 2 m, with the direction away from the track
export function outlines(C) {
  const T = C.track, o = {}, walled = new Set(); for (const w of laneWalls(C)) for (let i = w.from; i <= w.to; i++) walled.add(w.s * (i + 1)); return C.json.walls.map((w) => {
    const P = []; let carry = 0; for (let i = 0; i + 3 < w.length; i += 2) { const dx = w[i + 2] - w[i], dy = w[i + 3] - w[i + 1], l = Math.hypot(dx, dy); let u = carry; for (; u < l; u += STEP) P.push({ x: w[i] + (dx * u) / l, y: w[i + 1] + (dy * u) / l }); carry = u - l; }
    let s = 0; P.forEach((p, k) => { T.wall(p.x, p.y, o); p.nx = -o.nx; p.ny = -o.ny; p.z = C.groundZ(p.x, p.y); p.i = T.nearest(p.x, p.y); if (k) s += Math.hypot(p.x - P[k - 1].x, p.y - P[k - 1].y); p.s = s; const d = -(p.x - T.x[p.i]) * T.ty[p.i] + (p.y - T.y[p.i]) * T.tx[p.i]; p.gap = Math.abs(d) - (d > 0 ? T.wl : T.wr)[p.i]; p.side = Math.sign(d); p.over = onBridge(C, p.i * T.step) || underBridge(C, p.i * T.step); p.roofed = T.inTunnel(p.i * T.step, 2); p.cut = p.over || cutByLane(C.lane, p, walled); }); /* a bridge brings its own walls */
    for (let pass = 0; pass < 2; pass++) P.forEach((p, k) => { const a = P[(k + P.length - 1) % P.length], b = P[(k + 1) % P.length], x = a.nx + 2 * p.nx + b.nx, y = a.ny + 2 * p.ny + b.ny, l = Math.hypot(x, y) || 1; p.nx = x / l; p.ny = y / l; }); trim(C.lane, P); return P;
  });
}
// true where the pit lane passes through the track's barrier, or where the lane's own wall already stands in its place (walled: the lane's metres that have one, counted from 1, less than 0 on the right)
function cutByLane(L, p, walled) {
  for (const [a, b] of L.cover[1] < L.cover[0] ? [[Math.max(0, L.enter - 30), Math.min(L.n - 1, L.leave + 20)]] : [[L.enter - 30, L.enter + 22], [L.leave - 30, L.leave + 20]]) for (let i = a; i <= b; i++) { const dx = p.x - L.x[i], dy = p.y - L.y[i], al = dx * L.tx[i] + dy * L.ty[i]; if (Math.abs(al) > 0.8) continue; const d = -dx * L.ty[i] + dy * L.tx[i]; const m = i > L.enter + 22 && i < L.leave - 30 ? 0.9 : 0.1; if (d < L.wl[i] - m && d > -L.wr[i] + m) return true; if (walled.has(Math.sign(d) * (i + 1)) && L.dig[i] <= 0.015 && Math.abs(d) - (d > 0 ? L.wl : L.wr)[i] < 0.8) return true; /* along the garages the lane may touch the pit wall without opening it */ }
  return false;
}
// The barrier meets the lane at an angle, so where it stops its last metres, and its back even more, would stand in the lane. It is cut back until it is clear; where it runs along the lane instead, it moves aside.
const TRIM = 6, ASIDE = 1; // points it may lose; m it may move
function trim(L, P) {
  const n = P.length, room = (p) => Math.min(outsideLane(L, p.x, p.y), outsideLane(L, p.x + p.nx * TH, p.y + p.ny * TH)) - 0.05, was = P.map((p) => p.cut);
  for (const way of [1, -1]) for (let k = 0; k < n; k++) { if (!was[k] || P[k].over) continue; const run = []; for (let q = 1; q <= 40; q++) { const at = (((k + way * q) % n) + n) % n; if (was[at] || room(P[at]) >= 0) break; run.push(P[at]); } const near = run.length > TRIM ? run.findIndex((p) => room(p) > -ASIDE) : -1, from = near < 0 ? run.length : near; for (const p of run.slice(0, from)) p.cut = true; for (const p of run.slice(from)) { const by = Math.min(ASIDE, -room(p)); if (by > 0) { p.x -= p.nx * by; p.y -= p.ny * by; } } }
}
// Tyre walls stand where a car that fails to turn would arrive fast and nearly head on: follow the straight-ahead path from every corner entry to the barrier.
export function markTyres(T, lines) {
  const o = {}, all = lines.flat();
  for (let i = 0; i < T.n; i += 2) {
    const v = T.speed[i]; let k = 0; for (let q = 0; q < 15; q++) k = Math.max(k, Math.abs(T.rl.k[(i + q) % T.n])); if (k < 0.004 || v < 28) continue;
    for (const turn of [0, 0.09, -0.09]) {
      const hd = T.rl.hd[i] + turn, cx = Math.cos(hd), cy = Math.sin(hd); let x = T.rl.x[i], y = T.rl.y[i], far = 0; for (let q = 0; q < 60 && far < 170; q++) { T.wall(x, y, o); if (o.d < 0.3) break; const st = Math.max(0.5, Math.min(o.d, 8)); x += cx * st; y += cy * st; far += st; }
      if (o.d >= 0.3 || far < 14 || -(cx * o.nx + cy * o.ny) < 0.36) continue; for (const p of all) if (!p.cut && p.gap > 5 && Math.abs(p.x - x) < 7 && Math.abs(p.y - y) < 7) p.tyre = true;
    }
  }
  for (const P of lines) { const n = P.length, t = P.map((p) => p.tyre); for (let k = 0; k < n; k++) if (!t[k] && !P[k].cut && P[k].gap > 5) { let a = false, b = false; for (let q = 1; q <= 5; q++) { a ||= t[(k - q + n) % n]; b ||= t[(k + q) % n]; } if (a && b) P[k].tyre = true; } } // close short gaps
}
// Sponsor boards come in runs of one name, mostly around the corners and along the start straight; the rest is bare wall.
export function markBoards(T, lines, place = PLACE) { // boardShare: how much of the rest has boards, against the usual. walls: stretches painted in one sponsor's colours, [from, to, side (0 both), number in boards, or -1 for bare wall]
  const rnd = rng(7), share = place.boardShare ?? 1, count = (place.boards ?? NAMES).length, L = T.length; let last = -1;
  for (const P of lines) for (let k = 0; k + PANEL <= P.length;) {
    const p = P[k], s = p.i * T.step; let bend = 0; for (let q = -20; q <= 20; q += 4) bend = Math.max(bend, Math.abs(T.rl.k[(p.i + q + T.n) % T.n])); const start = s < 350 || s > T.length - 250, run = PANEL * (4 + Math.floor(rnd() * 6));
    if (rnd() < (p.gap > 30 ? 0.15 : bend > 0.004 ? 0.72 : start ? 0.8 : 0.3) * share) { let b; do b = Math.floor(rnd() * count); while (b === last); last = b; for (let q = 0; q < run && k + q < P.length; q++) P[k + q].board = [b, q % PANEL]; }
    k += run;
  }
  for (const [from, to, side, k] of place.walls ?? []) for (const P of lines) for (let a = 0; a < P.length; a += PANEL) { // a panel goes to the sponsor its middle belongs to, so that no name is split between two
    const p = P[Math.min(a + 1, P.length - 1)]; if ((!side || p.side === side) && ((p.i * T.step - from) % L + L) % L <= ((to - from) % L + L) % L) for (let q = 0; q < PANEL && a + q < P.length; q++) P[a + q].board = k < 0 ? undefined : [k, q];
  }
  for (const P of lines) for (let a = 0; a < P.length; a += PANEL) { // where the wall stops, or tyres stand before it, there is no room for the whole name: what is left of that panel keeps the sponsor's colour only
    const stood = (k) => { const p = P[k % P.length]; return !p.cut && !p.tyre; }; let whole = a + PANEL <= P.length; for (let q = 0; q <= PANEL; q++) whole &&= stood(a + q); if (!whole) for (let q = 0; q < PANEL && a + q < P.length; q++) if (P[a + q].board) P[a + q].board[1] = PLAIN;
  }
}
export const drawBoards = (g, w, h, boards) => boards.forEach(([bg, fg, text], k) => { const b = w / boards.length; g.fillStyle = bg; g.fillRect(k * b, 0, b, h); g.fillStyle = fg; g.font = `700 ${h * 0.6}px "Titillium Web", system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, k * b + b / 2, h * 0.54, b * 0.9); /* a longer name is squeezed: it would run on into the next board */ g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(k * b, 0, 3, h); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(k * b, h - 7, b, 7); });
const boardTexture = () => canvasTexture(8192, 164, (g, w, h) => drawBoards(g, w, h, BOARDS));
// three W-beams on posts, 4 m of rail per repeat
const railTexture = () => canvasTexture(512, 256, (g, w, h) => {
  g.fillStyle = '#23262a'; g.fillRect(0, 0, w, h); for (const x of [0, w / 2]) { g.fillStyle = '#5d6267'; g.fillRect(x + 4, 0, 16, h); }
  for (let b = 0; b < 3; b++) { const y = 6 + b * 84, H = 74, r = g.createLinearGradient(0, y, 0, y + H); for (const [a, c] of [[0, '#7c8288'], [0.12, '#c3c8cc'], [0.3, '#9aa0a5'], [0.42, '#5f656a'], [0.5, '#4e5358'], [0.58, '#747a7f'], [0.72, '#b7bcc0'], [0.88, '#8b9196'], [1, '#54595e']]) r.addColorStop(a, c); g.fillStyle = r; g.fillRect(0, y, w, H); g.fillStyle = 'rgba(30,32,35,.55)'; g.fillRect(0, y, 2, H); for (const x of [12, w / 2 + 12]) { g.fillStyle = '#3a3e42'; g.beginPath(); g.arc(x, y + H / 2, 5, 0, 7); g.fill(); } }
});
// cast concrete: a joint every 4 m, a darker foot, rubber scuffs
const wallTexture = () => canvasTexture(1024, 256, (g, w, h) => {
  const rnd = rng(11); g.fillStyle = '#b3b2ac'; g.fillRect(0, 0, w, h); for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '235,233,226' : '95,94,90'},${0.03 + rnd() * 0.06})`; const r = 4 + rnd() * 46; g.fillRect(rnd() * w, rnd() * h, r * 2, r * 0.5); }
  for (let k = 0; k < 26; k++) { g.strokeStyle = `rgba(25,25,27,${0.04 + rnd() * 0.09})`; g.lineWidth = 2 + rnd() * 9; const x = rnd() * w, y = h * (0.35 + rnd() * 0.55); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 60 + rnd() * 260, y - 12 + rnd() * 24); g.stroke(); }
  for (let k = 0; k < 40; k++) { const x = rnd() * w, r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, 'rgba(60,58,54,.12)'); r.addColorStop(1, 'rgba(60,58,54,0)'); g.fillStyle = r; g.fillRect(x, 0, 3 + rnd() * 9, h); }
  const f = g.createLinearGradient(0, h * 0.75, 0, h); f.addColorStop(0, 'rgba(50,47,42,0)'); f.addColorStop(1, 'rgba(50,47,42,.5)'); g.fillStyle = f; g.fillRect(0, 0, w, h); for (const x of [0, w / 2]) { g.fillStyle = 'rgba(30,30,30,.7)'; g.fillRect(x, 0, 5, h); }
});

/** Chain-link fence with steel cables across it, drawn from its size in metres: single wires up close, an even grey veil far away that thickens as you look along it. */
function fenceMaterial() {
  return patch(new THREE.MeshStandardMaterial({ color: PLACE.fence ?? 0x9da2a5, transparent: true, depthWrite: false, side: THREE.DoubleSide, metalness: 0.3, roughness: 0.55 }), 'chainlink', {
    vertHead: 'varying vec2 vMesh;', vert: { begin_vertex: '@\nvMesh = uv;' },
    fragHead: `varying vec2 vMesh;
      float wire(float x, float w) { float f = max(fwidth(x), 1e-4), h = max(w, 0.5 * f); return mix(smoothstep(h + 0.5 * f, h - 0.5 * f, abs(fract(x) - 0.5)) * w / h, 2.0 * w, smoothstep(0.35, 0.8, f)); }`,
    frag: { map_fragment: `float a_ = wire((vMesh.x + vMesh.y) / 0.085, 0.042), b_ = wire((vMesh.x - vMesh.y) / 0.085, 0.042), link = a_ + b_ - a_ * b_, cable = wire(vMesh.y / 0.58 + 0.45, 0.013);
      float turned = max(0.2, abs(dot(normalize(vNormal), normalize(vViewPosition)))); link = 1.0 - pow(1.0 - min(link, 0.98), mix(1.0, 1.0 / turned, smoothstep(0.2, 0.8, fwidth(vMesh.x) / 0.085)));
      diffuseColor.a = max(link * 0.9, cable); diffuseColor.rgb *= mix(0.8, 1.25, cable);` } });
}
/** An I-beam with a bent top; +x is towards the track. */
function postShape() {
  const p = [], idx = [], bar = (x0, y0, x1, y1, w, t) => { const l = Math.hypot(x1 - x0, y1 - y0), nx = ((y1 - y0) / l) * w, ny = (-(x1 - x0) / l) * w, b = p.length / 3; for (const [x, y] of [[x0, y0], [x1, y1]]) for (const [s, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.push(x + nx * s, y + ny * s, z * t); for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; idx.push(b + k, b + 4 + k, b + n, b + n, b + 4 + k, b + 4 + n); } };
  for (const [off, w, t] of [[0, 0.055, 0.006], [0.055, 0.006, 0.04], [-0.055, 0.006, 0.04]]) { bar(off, -0.05, off, MESH, w, t); bar(off, MESH, LEAN[0] + off, MESH + LEAN[1], w * 0.8, t); } const g = geometry(p, idx).toNonIndexed(); g.computeVertexNormals(); return g;
}

/** Which points of the barriers are on the pit wall, and which carry the fence: all of them but tunnels, and the places where a team's stand leans out over the pit wall with its boards (where that wall is close enough to reach). */
export function fencing(L) {
  const b0 = Math.round(L.boxes[0]) - 25, b1 = Math.round(L.boxes[L.boxes.length - 1]) + 25, edge = (i) => { const w = L.right > 0 ? L.wl[i] : -L.wr[i]; return [L.x[i] - L.ty[i] * w, L.y[i] + L.tx[i] * w, L.tx[i], L.ty[i]]; }, seats = [...L.boxes].map((s) => edge(Math.round(s)));
  const onPitWall = (x, y) => { for (let i = b0; i <= b1; i += 3) { const [a, b] = edge(i); if (Math.hypot(a - x, b - y) < 4.5) return true; } return false; };
  const atStand = (x, y) => seats.some(([a, b, tx, ty]) => Math.abs((x - a) * tx + (y - b) * ty) < 3.9 && Math.abs((y - b) * tx - (x - a) * ty) < 1.5);
  return { onPitWall, fenced: (p) => !p.roofed && !atStand(p.x, p.y) };
}

export function barriers(C, lines) {
  const T = C.track, g = new THREE.Group(), steel = PLACE.rails; if (PLACE.tyres !== false) markTyres(T, lines); markBoards(T, lines);
  const boards = new THREE.MeshStandardMaterial({ map: boardTexture(), roughness: 0.55, side: THREE.DoubleSide }), block = new THREE.MeshStandardMaterial({ map: wallTexture(), roughness: 0.9, side: THREE.DoubleSide }), bare = new THREE.MeshStandardMaterial({ map: steel ? railTexture() : block.map, roughness: steel ? 0.5 : 0.9, metalness: steel ? 0.45 : 0, color: PLACE.wall ?? 0xffffff, side: THREE.DoubleSide }), conc = new THREE.MeshStandardMaterial({ map: block.map, color: new THREE.Color(1.15, 1.12, 1.05), roughness: 0.92, side: THREE.DoubleSide });
  patch(boards, 'boards' + BOARDS.length, { frag: { map_fragment: `float row = vMapUv.x * ${BOARDS.length}.0; diffuseColor *= texture2D(map, gl_FrontFacing ? vMapUv : vec2((2.0 * floor(row) + 1.0 - row) / ${BOARDS.length}.0, vMapUv.y));` } }); // seen from behind, a board is turned round within its own place in the row
  const { onPitWall, fenced } = fencing(C.lane);
  const fence = fenceMaterial(), cap = [], capI = [], capU = [], posts = [], tyres = [], rnd = rng(5);
  for (const P of lines) {
    const n = P.length, clockwise = (() => { const a = P[0], b = P[1]; return (b.x - a.x) * a.ny - (b.y - a.y) * a.nx; })() > 0; // which way text runs, seen from the track
    const turned = (I) => (clockwise ? I : I.reverse()); // every wall faces the track, whichever way its line was drawn: a wall seen from behind throws a shadow on itself
    const set = { board: [[], [], []], bare: [[], [], []], block: [[], [], []] }, N = [], NU = [], NI = [], total = P[n - 1].s + STEP, rep = Math.max(1, Math.round(total / 4));
    let shut = false; for (let k = 0; k <= n; k++) {
      const p = P[k % n], s = k === n ? total : p.s, q = P[(k + n - 1) % n], solid = k && !p.cut && !q.cut, back = (a) => (a.tyre ? 0.75 : 0); // the rail behind a tyre wall stands back by one tyre
      if (solid) {
        const isB = q.board && !q.tyre && !p.tyre, [F, U, I] = set[isB ? 'board' : steel && onPitWall(p.x, p.y) ? 'block' : 'bare'], b = F.length / 3; let u0 = (((k - 1) * STEP) / total) * rep * (total / STEP / n), u1 = ((k * STEP) / total) * rep * (total / STEP / n);
        if (isB) { const [w, j] = q.board, at = (e) => (w + (j === PLAIN ? 0.02 : clockwise ? 1 - e / PANEL : e / PANEL)) / BOARDS.length; /* 0.02: the margin beside the name */ u0 = at(j); u1 = at(j + 1); }
        for (const [a, u] of [[q, u0], [p, u1]]) { const x = a.x + a.nx * back(a), y = a.y + a.ny * back(a); F.push(x, a.z - 0.1, -y, x, a.z + FH, -y); const v = isB && !clockwise ? (2 * q.board[0] + 1) / BOARDS.length - u : u; U.push(v, 0, v, 1); } I.push(...turned([b, b + 2, b + 1, b + 1, b + 2, b + 3]));
      }
      const bk = back(p), ix = p.x + p.nx * bk, iy = p.y + p.ny * bk, ox = p.x + p.nx * (TH + bk), oy = p.y + p.ny * (TH + bk), c = cap.length / 3; cap.push(ix, p.z + FH, -iy, ox, p.z + FH, -oy, ox, p.z - 0.2, -oy); capU.push(s / 8, 0.99, s / 8, 0.9, s / 8, 0); if (solid) for (const e of [0, 1]) capI.push(...turned([c - 3 + e, c + e, c - 2 + e, c - 2 + e, c + e, c + 1 + e]));
      if (k && p.cut !== q.cut) { const m = p.cut ? q : p, b0 = back(m), b1 = b0 + TH, e = cap.length / 3; for (const [d, h, v] of [[b0, -0.2, 0], [b0, FH, 0.9], [b1, FH, 0.9], [b1, -0.2, 0]]) { cap.push(m.x + m.nx * d, m.z + h, -(m.y + m.ny * d)); capU.push(m.s / 8 + d / 8, v); } const f = [e, e + 1, e + 2, e, e + 2, e + 3]; capI.push(...turned(p.cut ? f : f.reverse())); } // a wall is solid: where it stops you see its end
      const pits = onPitWall(p.x, p.y), open = fenced(p), stand = pits ? 0 : 0.25 + bk, fx = p.x + p.nx * stand, fy = p.y + p.ny * stand, e = N.length / 3, up = p.z + FH + MESH, lean = LEAN[0] * Math.min(1, Math.max(0.4, p.gap / 1.5)); // on the pit wall the fence is on the side of the track, clear of the teams' stands
      N.push(fx, p.z + FH, -fy, fx, up, -fy, fx - p.nx * lean, up + LEAN[1], -(fy - p.ny * lean)); NU.push(s, 0, s, MESH, s, MESH + 0.81);
      if (solid && open && shut) for (const a of [0, 1]) NI.push(e - 3 + a, e + a, e - 2 + a, e - 2 + a, e + a, e + 1 + a); if (!p.cut && (open ? k % 2 === 0 || !shut : shut && k)) posts.push([fx + p.nx * 0.05, p.z + FH, -(fy + p.ny * 0.05), Math.atan2(-p.ny, -p.nx), lean / LEAN[0]]); shut = open; // a post every 4 m and at both sides of an opening
      if (solid && q.tyre && p.tyre) for (let a = 0; a < 3; a++) { const f = (a + 0.5) / 3, x = q.x + (p.x - q.x) * f + p.nx * 0.36, y = q.y + (p.y - q.y) * f + p.ny * 0.36; if (outsideLane(C.lane, x, y) > 0.35) tyres.push([x, q.z + (p.z - q.z) * f, -y, Math.floor(tyres.length / 6) % 2]); }
    }
    for (const [k, mat] of [['board', boards], ['bare', bare], ['block', block]]) { const [F, U, I] = set[k]; if (!I.length) continue; const m = new THREE.Mesh(geometry(F, I, { uv: [U, 2] }), mat); m.receiveShadow = true; m.castShadow = true; g.add(m); }
    const f = new THREE.Mesh(geometry(N, NI, { uv: [NU, 2] }), fence); f.receiveShadow = true; f.renderOrder = 2; g.add(f);
  }
  const ends = wallEnds(C, lines); for (const [x, y, z] of ends.cushions) tyres.push([x, z, -y, Math.floor(tyres.length / 3) % 2]);
  for (const { a, b } of ends.joins) { // sides and top of the short walls that close small gaps
    const l = Math.hypot(b.x - a.x, b.y - a.y), px = (-(b.y - a.y) / l) * JOIN.half, py = ((b.x - a.x) / l) * JOIN.half, wall = [[1, -0.2, 0], [1, JOIN.height, 0.9], [-1, JOIN.height, 0.99], [-1, -0.2, 0]]; for (const [m, n] of [[0, 1], [1, 2], [2, 3]]) { const c = cap.length / 3; for (const e of [a, b]) for (const [s, h, v] of [wall[m], wall[n]]) { cap.push(e.x + px * s, e.z + h, -(e.y + py * s)); capU.push(e === a ? 0 : l / 8, v); } capI.push(c, c + 1, c + 2, c + 2, c + 1, c + 3); }
  }
  const cm = new THREE.Mesh(geometry(cap, capI, { uv: [capU, 2] }), conc); cm.receiveShadow = true; cm.castShadow = true; g.add(cm);
  const M = new THREE.Matrix4(), steelPost = new THREE.MeshStandardMaterial({ color: 0x8b9093, metalness: 0.55, roughness: 0.5, side: THREE.DoubleSide }), pg = postShape(); // in chunks, so that the posts out of view cost nothing
  for (let a = 0; a < posts.length; a += 120) { const part = posts.slice(a, a + 120), m = new THREE.InstancedMesh(pg, steelPost, part.length); part.forEach(([x, y, z, yaw, lean], k) => m.setMatrixAt(k, M.makeRotationY(yaw).scale(new THREE.Vector3(lean, 1, 1)).setPosition(x, y, z))); m.computeBoundingSphere(); m.castShadow = true; m.receiveShadow = true; g.add(m); }
  // stacks of five tyres, bolted together, every other group painted white; in chunks so that the ones out of view cost nothing
  const prof = [new THREE.Vector2(0.14, 1.04)]; for (let k = 4; k >= 0; k--) prof.push(new THREE.Vector2(0.27, k * 0.21 + 0.2), new THREE.Vector2(0.335, k * 0.21 + 0.155), new THREE.Vector2(0.335, k * 0.21 + 0.055), new THREE.Vector2(0.27, k * 0.21 + 0.01)); const tg = new THREE.LatheGeometry(prof.reverse(), 10), tf = new THREE.LatheGeometry([new THREE.Vector2(0.325, 0.01), new THREE.Vector2(0.325, 1.04), new THREE.Vector2(0.14, 1.04)], 6), rubber = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), two = [PLACE.tyres || 0xd9d9d6].flat(), paint = (two.length > 1 ? two : [0x17181a, ...two]).map((v) => new THREE.Color(v)); // tyres: the colour of every other group, or of both; false: no tyre walls
  for (let a = 0; a < tyres.length; a += 90) { const part = tyres.slice(a, a + 90), m = new THREE.InstancedMesh(tg, rubber, part.length); part.forEach(([x, y, z, c], k) => { m.setMatrixAt(k, M.makeRotationY(rnd() * 6).setPosition(x, y, z)); m.setColorAt(k, paint[c]); }); m.computeBoundingSphere(); m.receiveShadow = true; m.castShadow = true; simplerFar(m, tf, 50); g.add(m); }
  const panels = lightPanels(C, lines); g.add(panels.group);
  return { group: g, mats: [boards, bare, block, conc, fence, steelPost, rubber, ...panels.mats], tyres: tyres.length, panels };
}
// The numbered light panels the marshals use besides flags, one for each marshal sector: flashing yellow when a car is slow or stopped in the next 350 m, green just after the start.
function lightPanels(C, lines) {
  const T = C.track, g = new THREE.Group(), n = Math.round(T.length / 330), all = lines.flat().filter((p) => !p.cut && p.gap > 2.5 && p.gap < 24), box = new THREE.MeshStandardMaterial({ color: 0x101215, roughness: 0.6 }), list = [], L = T.length, dots = canvasTexture(64, 64, (c, s) => { c.fillStyle = '#000'; c.fillRect(0, 0, s, s); for (let a = 0; a < 16; a++) for (let b = 0; b < 16; b++) { c.fillStyle = '#fff'; c.fillRect(a * 4 + 1, b * 4 + 1, 2, 2); } });
  for (let k = 0; k < n; k++) {
    const i = Math.round(((k + 0.5) * T.n) / n), side = -Math.sign(T.rl.k[(i + 20) % T.n]) || 1, p = all.filter((q) => q.side === side && Math.abs(q.i - i) < 12).sort((a, b) => Math.abs(a.i - i) - Math.abs(b.i - i))[0]; if (!p) continue;
    const led = new THREE.MeshStandardMaterial({ color: 0x0a0b0c, roughness: 0.4, emissive: 0x000000, emissiveMap: dots }); list.push({ s: p.i * T.step, led, now: 0 }); const o = new THREE.Group(), num = new THREE.MeshStandardMaterial({ map: canvasTexture(64, 40, (c, w, h) => { c.fillStyle = '#ff7a00'; c.fillRect(0, 0, w, h); c.fillStyle = '#111'; c.font = '700 32px "Titillium Web", system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(k + 1, w / 2, h / 2 + 2); }, { wrap: false }), roughness: 0.6 });
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.95), [box, led, box, box, box, box]), b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.55), [box, num, box, box, box, box]), st = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.5, 0.1), box); a.position.y = 2.45; b.position.y = 1.75; st.position.y = 1.3; o.add(a, b, st); o.position.set(p.x + p.nx * 0.12, p.z, -(p.y + p.ny * 0.12)); o.rotation.y = T.hd[p.i]; o.traverse((q) => { q.castShadow = true; }); g.add(o);
  }
  const update = (t, slow, green) => { for (const q of list) { const c = slow.some((s) => (s - q.s + L) % L < 350) ? (t * 2.5 % 1 < 0.55 ? 0xffb400 : 0) : green ? 0x10ff40 : 0; if (c !== q.now) { q.now = c; q.led.emissive.set(c); q.led.emissiveIntensity = 2.5; } } };
  return { group: g, mats: [], update };
}
