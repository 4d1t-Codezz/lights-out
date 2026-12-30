// Everything round the circuit, from scenery.json: grandstands and crowds, the pit building, every mapped building,
// the hotel over the track, bridges, trees, the marina and its boats.
import { OWN } from './own.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { W, canvasTexture, loadTexture, geometry, patch, flooded, rng, NOISE, pitBuilding, simplerFar, swapShapes, reindexed, sunThrough } from './util.js';
import { outsideLane } from '../sim/pit.js';
import { makeCrowd } from './crowd.js';
import { oaks } from './oaks.js';
import { crossings } from './structures.js';
import { PLACE } from './places.js';
import { polyline, seatLine } from './seating.js';
import { stadium } from './stadium.js';
import { sweep, along } from './build.js';
import { orb } from './neon.js';

const rand = rng(7), between = (a, b) => a + rand() * (b - a);
const ROW = 0.9, RISE = 0.48, SEAT = 0.55, BASE = 2.4, BAY = 18;
const FONT = '"Titillium Web", system-ui';

// Yas-style white sail roof: peaks at the masts every bay, dips between them, scalloped front edge.
function canopy(P, depth, y, mat, flat) {
  const pos = [], idx = [], uv = [], J = 9, L = P[P.length - 1].s, sub = 8, N = Math.max(1, Math.round(L / BAY)) * sub;
  for (let i = 0; i <= N; i++) {
    const p = along(P, (L * i) / N), u = ((i / sub) % 1) * 2 - 1, mast = u * u;
    for (let j = 0; j <= J; j++) {
      const v = j / J; let o = -4.5 + 2.6 * (1 - mast) * (1 - v) + v * (depth + 5);
      let h = y + 5.5 * (1 - v) ** 1.4 * (0.35 + 0.65 * mast) + 1.9 * mast * Math.sin(Math.PI * Math.min(1, v * 1.1)) - 2.2 * v;
      if (flat || PLACE.roofs) { o = -1.5 + v * (depth + 2.5); h = y + 2.4 - 1.8 * v - (j ? 0 : 0.5); } // a plain sheet roof, with a lip at the front
      pos.push(p.x + p.nx * o, p.z0 + h, -(p.y + p.ny * o)); uv.push(i / sub, v);
      if (i && j) { const b = i * (J + 1) + j, a = b - J - 1; idx.push(a - 1, b - 1, a, a, b - 1, b); }
    }
  }
  const m = new THREE.Mesh(geometry(pos, idx, { uv: [uv, 2] }), mat); m.castShadow = true; m.receiveShadow = true; return m;
}
const sailMaterial = () => sunThrough(new THREE.MeshStandardMaterial({ color: 0xf3f0e8, roughness: 0.75, side: THREE.DoubleSide, emissive: 0xfff4e2, emissiveIntensity: 0 }), 0.3, [1, 0.98, 0.93]);

// ---------- grandstands
function grandstands(C, flood, own) { // own: the circuit draws its own (cota.js, spa.js)
  const g = new THREE.Group(), chunks = [], time = { value: 0 }, two = { side: THREE.DoubleSide };
  const conc = new THREE.MeshStandardMaterial({ color: 0x8f9296, roughness: 0.9, ...two }), clad = new THREE.MeshStandardMaterial({ color: 0xc9ccd2, roughness: 0.6, ...two });
  const steel = new THREE.MeshStandardMaterial({ color: 0xaeb3b9, metalness: 0.5, roughness: 0.5 }), sail = sailMaterial();
  const seatMat = new THREE.MeshStandardMaterial({ roughness: 0.5, ...two, map: canvasTexture(64, 64, (c) => { c.fillStyle = '#54585e'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#1f5fae'; c.fillRect(5, 4, 54, 60); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(5, 4, 54, 8); }) });
  const bannerMat = new THREE.MeshStandardMaterial({ roughness: 0.6, ...two, map: canvasTexture(4096, 160, (c, w, h) => {
    c.fillStyle = '#0b1220'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = `700 84px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let k = 0; k < 4; k++) c.fillText(k % 2 ? C.json.name.toUpperCase() : 'FORMULA 1', ((k + 0.5) * w) / 4, h * 0.54);
  }) });
  const poles = [];
  for (const st of own ? [] : C.scenery.stands) {
    const P = seatLine(st.front, st.depth + 5), z0 = Math.max(...P.map((p) => C.groundZ(p.x, p.y))) - 0.05; for (const p of P) p.z0 = z0;
    const rows = Math.max(8, Math.min(30, Math.floor((st.depth - 2) / ROW))), top = BASE + rows * RISE, L = P[P.length - 1].s, D = 0.15 + rows * ROW;
    const covered = !PLACE.roofs || PLACE.roofs.test(st.name || ''), eave = covered ? 5.2 : 1.3;
    const prof = [[0, -1.2], [0, BASE + 0.9], [0.15, BASE + 0.9], [0.15, BASE]];
    for (let r = 0; r < rows; r++) prof.push([0.15 + r * ROW, BASE + (r + 1) * RISE], [0.15 + (r + 1) * ROW, BASE + (r + 1) * RISE]);
    const tiers = new THREE.Mesh(sweep(P, prof, 0.25), conc); tiers.receiveShadow = tiers.castShadow = true; g.add(tiers);
    const ban = sweep(P, [[-0.05, 0.8], [-0.05, BASE + 0.8]]), bu = ban.attributes.uv; for (let k = 0; k < bu.count; k++) bu.setXY(k, -bu.getX(k) / 61.4, bu.getY(k) / BASE); g.add(new THREE.Mesh(ban, bannerMat));
    const back = new THREE.Mesh(sweep(P, [[D + 0.3, -1.2], [D + 0.3, top + eave]]), clad); back.castShadow = true; g.add(back);
    const seats = []; for (let r = 0; r < rows; r++) { const y = BASE + (r + 1) * RISE, o = 0.6 + r * ROW; seats.push(sweep(P, [[o - 0.2, y + 0.42], [o + 0.16, y + 0.4], [o + 0.24, y + 0.82]])); }
    const sg = mergeGeometries(seats), u = sg.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, u.getX(k) / SEAT, u.getY(k) * 1.3);
    const sm = new THREE.Mesh(sg, seatMat); sm.receiveShadow = true; g.add(sm);
    if (covered) g.add(canopy(P, D, top + 6.2, sail, !!PLACE.roofs));
    const bays = Math.max(1, Math.round(L / BAY));
    if (covered) for (let b = 0; b <= bays; b++) { const p = along(P, (L * b) / bays); for (const [o, h, y0] of [[D + 0.8, top + 5, 0], [D * 0.62, top + 8, BASE + ((D * 0.62) / ROW) * RISE]]) poles.push([p.x + p.nx * o, z0 + y0, -(p.y + p.ny * o), h - y0]); }
    for (const p of [P[0], P[P.length - 1]]) { const sh = [[0, -1.2], [0, BASE + 0.9], [D + 0.3, top + eave], [D + 0.3, -1.2]].map(([o, h]) => [p.x + p.nx * o, z0 + h, -(p.y + p.ny * o)]); g.add(new THREE.Mesh(geometry(sh.flat(), [0, 1, 2, 0, 2, 3]), clad)); }
    // people, in blocks about 20 m long so distant and hidden blocks cost little
    const nb = Math.max(1, Math.round(L / 20)), sets = Array.from({ length: nb }, () => []);
    for (let r = 0; r < rows; r++) {
      const o = 0.57 + r * ROW, y = z0 + BASE + (r + 1) * RISE + 0.42; let acc = 0;
      for (let k = 1; k < P.length; k++) {
        const a = P[k - 1], b = P[k], ax = a.x + a.nx * o, ay = a.y + a.ny * o, bx = b.x + b.nx * o, by = b.y + b.ny * o, l = Math.hypot(bx - ax, by - ay), yaw = Math.atan2(-(a.nx + b.nx), a.ny + b.ny);
        for (; acc < l; acc += SEAT) {
          const f = acc / l, s = a.s + (b.s - a.s) * f; const block = Math.sin(Math.floor(s / BAY) * 12.9 + Math.floor(P[0].x) + (Math.floor(r / 7) * 4.1)) * 43758.5; if (s % BAY < 1.2 || rand() > 0.95 * (0.7 + 0.32 * (block - Math.floor(block)))) continue; // aisles, empty seats, and blocks that sold badly
          sets[Math.min(nb - 1, Math.floor((s / L) * nb))].push(new THREE.Matrix4().makeRotationY(yaw + between(-0.15, 0.15)).setPosition(ax + (bx - ax) * f, y, -(ay + (by - ay) * f)));
        }
        acc -= l;
      }
    }
    for (const set of sets) if (set.length) { const c = makeCrowd(set, time); g.add(c.group); chunks.push(c); }
  }
  const pg = new THREE.CylinderGeometry(0.16, 0.2, 1, 8); pg.translate(0, 0.5, 0);
  const pm = new THREE.InstancedMesh(pg, steel, poles.length), M = new THREE.Matrix4();
  poles.forEach(([x, y, z, h], k) => pm.setMatrixAt(k, M.makeScale(1, h, 1).setPosition(x, y, z))); pm.castShadow = true; if (poles.length) g.add(pm);
  for (const m of [conc, clad, seatMat, bannerMat, steel]) flooded(m, flood, 0.25);
  return { group: g, chunks, time, sail };
}

// ---------- buildings: four facade styles, windows that light up after dark, roofs textured from the photo
const CELLS = 8, WIN = 3.6, FLOOR = 3.3, STYLES = ['curtain', 'punched', 'ribbon', 'balcony'];
const PANES = { curtain: [[0.015, 0.02, 0.493, 0.8], [0.507, 0.02, 0.985, 0.8]], punched: [[0.2, 0.2, 0.8, 0.74]], ribbon: [[0, 0.24, 0.496, 0.76], [0.504, 0.24, 1, 0.76]], balcony: [[0.1, 0.12, 0.47, 0.98], [0.53, 0.12, 0.9, 0.98]] };
function facade(style) {
  const S = 1024, w = S / CELLS, cells = [];
  for (let i = 0; i < CELLS; i++) for (let j = 0; j < CELLS; j++) cells.push({ i, j, tone: rand(), lit: rand() < 0.35 ? { rgb: rand() < 0.6 ? [255, 190, 120] : [200, 222, 255], k: between(0.3, 1), blind: rand() < 0.4 ? rand() * 0.6 : 0 } : null });
  const panes = (fn) => { for (const k of cells) for (const [a, b, d, e] of PANES[style]) fn(k, (k.i + a) * w, (k.j + b) * w, (d - a) * w, (e - b) * w); };
  const glow = ({ rgb, k }, f) => `rgb(${rgb.map((v) => (v * k * f) | 0).join(',')})`;
  const map = canvasTexture(S, S, (c) => {
    c.fillStyle = style === 'curtain' ? '#8f98a2' : '#fff'; c.fillRect(0, 0, S, S);
    panes((k, x, y, a, b) => { const g = c.createLinearGradient(x, y, x, y + b), v = 84 + k.tone * 40; g.addColorStop(0, `rgb(${v + 14},${v + 24},${v + 32})`); g.addColorStop(1, `rgb(${v * 0.6},${v * 0.75},${v * 0.9})`); c.fillStyle = g; c.fillRect(x, y, a, b); });
    if (style === 'balcony') for (let j = 0; j < CELLS; j++) { const y = j * w; c.fillStyle = 'rgba(40,38,44,.42)'; c.fillRect(0, y + w * 0.06, S, w * 0.12); /* the shadow of the floor above */ c.fillStyle = '#f4f1ea'; c.fillRect(0, y + w * 0.66, S, w * 0.3); c.fillStyle = 'rgba(60,58,62,.5)'; for (let x = 0; x < S; x += 9) c.fillRect(x, y + w * 0.7, 3, w * 0.22); c.fillStyle = '#fff'; c.fillRect(0, y + w * 0.95, S, w * 0.09); }
  });
  const surf = canvasTexture(S, S, (c) => { c.fillStyle = 'rgb(0,192,0)'; c.fillRect(0, 0, S, S); panes((k, x, y, a, b) => { c.fillStyle = 'rgb(0,58,100)'; c.fillRect(x, y, a, b); }); }, { srgb: false });
  const emissiveMap = canvasTexture(S, S, (c) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, S, S);
    panes((k, x, y, a, b) => {
      if (!k.lit) return; const g = c.createLinearGradient(x, y, x, y + b); g.addColorStop(0, glow(k.lit, 1)); g.addColorStop(1, glow(k.lit, 0.4)); c.fillStyle = g; c.fillRect(x, y, a, b);
      if (k.lit.blind) { c.fillStyle = glow(k.lit, 0.18); c.fillRect(x, y, a, b * k.lit.blind); }
    });
  });
  return { map, roughnessMap: surf, metalnessMap: surf, emissiveMap };
}
const TEAMS = [['#ff8000', 'McLaren'], ['#27f4d2', 'Mercedes'], ['#1b2b5e', 'Red Bull'], ['#e8002d', 'Ferrari'], ['#1868db', 'Williams'], ['#6692ff', 'Racing Bulls'], ['#229971', 'Aston Martin'], ['#dee1e2', 'Haas'], ['#f50537', 'Audi'], ['#00a1e8', 'Alpine'], ['#9c9fa2', 'Cadillac'], ['#15151e', 'FIA']];
function pitTextures() { // twelve garages: lit openings with team-coloured surrounds, glass hospitality above
  const Wd = 4096, H = 512, b = Wd / 12;
  const draw = (em) => (c) => {
    c.fillStyle = em ? '#000' : '#e9eaec'; c.fillRect(0, 0, Wd, H);
    TEAMS.forEach(([col, name], k) => {
      const x = k * b; if (!em) { c.fillStyle = col; c.fillRect(x + 4, H * 0.56, b - 8, H * 0.09); }
      const g = c.createLinearGradient(0, H * 0.66, 0, H); g.addColorStop(0, em ? '#b9c2cc' : '#cfd5dc'); g.addColorStop(0.5, em ? '#5f666e' : '#8d949c'); g.addColorStop(1, em ? '#22262b' : '#42464c'); c.fillStyle = g; c.fillRect(x + 14, H * 0.66, b - 28, H * 0.34);
      c.fillStyle = em ? '#101316' : '#1b1e23'; for (const q of [0.14, 0.5, 0.86]) c.fillRect(x + b * q - 9, H * 0.72, 18, H * 0.28);
      c.fillStyle = col; c.globalAlpha = em ? 0.3 : 0.9; for (const q of [0.2, 0.56]) c.fillRect(x + b * q, H * 0.7, b * 0.24, H * 0.14); c.globalAlpha = 1;
      c.fillStyle = em ? '#777' : k === 7 ? '#111' : '#fff'; c.font = `700 34px ${FONT}`; c.textAlign = 'center'; c.fillText(name.toUpperCase(), x + b / 2, H * 0.625);
      for (const y of [0.08, 0.33]) for (let q = 0; q < 4; q++) { // hospitality suites behind glass: ceiling lights, a back wall, people
        const X = x + (q / 4) * b + 3, Y = H * y, w = b / 4 - 6, h = H * 0.17, lit = ((k * 5 + q * 3 + (y > 0.2 ? 2 : 0)) % 7) > 1; if (!em) { const gl = c.createLinearGradient(X, Y, X + w * 0.4, Y + h); gl.addColorStop(0, '#5d7080'); gl.addColorStop(0.5, '#34424e'); gl.addColorStop(1, '#222c35'); c.fillStyle = gl; c.fillRect(X, Y, w, h); }
        else { const gl = c.createLinearGradient(0, Y, 0, Y + h); gl.addColorStop(0, lit ? '#c9b48a' : '#15181d'); gl.addColorStop(0.45, lit ? '#7d6c4c' : '#0e1014'); gl.addColorStop(1, lit ? '#2c2519' : '#08090b'); c.fillStyle = gl; c.fillRect(X, Y, w, h); if (lit) { c.fillStyle = '#fff3d8'; for (let e = 0; e < 4; e++) c.fillRect(X + (e + 0.4) * (w / 4), Y + 6, w / 11, 4); } }
        if (lit) { c.fillStyle = em ? '#0c0b09' : '#1a2026'; for (let e = 0; e < 5; e++) { const px = X + w * (0.1 + 0.17 * e + 0.06 * ((k * 3 + q + e * 2) % 3)), ph = h * (0.42 + 0.06 * ((e + q) % 3)); c.beginPath(); c.arc(px, Y + h - ph, 5, 0, 7); c.fill(); c.fillRect(px - 6, Y + h - ph + 5, 12, ph); } }
        c.fillStyle = em ? '#000' : '#b9bfc5'; c.fillRect(X + w / 2 - 1.5, Y, 3, h); }
    });
  };
  return { map: canvasTexture(Wd, H, draw(false)), emissiveMap: canvasTexture(Wd, H, draw(true)) };
}
const TINT = { wall: ['#e9e2d3', '#f2efe8', '#d8cdb8', '#c9c2b6', '#e4ddd0', '#b9c4cf', '#d6d9de', '#efe6d4'], glass: ['#c4d6e0', '#b5cfc9', '#d9cbb4', '#cfd3d8', '#aebfd0'] };
// The side of the pit building that faces the track, as a line the sail roof can follow.
function pitFront(T, R) {
  const pts = [];
  for (let s = T.length - 140; s < T.length + 330; s += 4) {
    const c = T.posAt(s), nx = Math.sin(c.hd), ny = -Math.cos(c.hd); let best = 99; // look right from the track
    R.forEach(([ax, ay], i) => { const [bx, by] = R[(i + 1) % R.length], ex = bx - ax, ey = by - ay, den = nx * ey - ny * ex; if (Math.abs(den) < 1e-6) return; const t = ((ax - c.x) * ey - (ay - c.y) * ex) / den, k = ((ax - c.x) * ny - (ay - c.y) * nx) / den; if (k >= 0 && k <= 1 && t > 8 && t < best) best = t; });
    if (best < 70) pts.push([c.x + nx * best, c.y + ny * best]);
  }
  return pts.length > 10 ? polyline(pts.flat()) : null; // travelling along the lap, "outward" is to the right, away from the track
}
/** draws(building) says what a circuit's own file has drawn of it already: 'all', 'walls', or nothing. */
/** A rectangle that stands where the outline P stands, along its longest wall and with the same area. */
export function plainOutline(P) {
  let u = [1, 0], long = 0, area = 0; P.forEach(([x, y], i) => { const [q, v] = P[(i + 1) % P.length], l = Math.hypot(q - x, v - y); area += x * v - q * y; if (l > long) { long = l; u = [(q - x) / l, (v - y) / l]; } });
  const a = P.map(([x, y]) => x * u[0] + y * u[1]), c = P.map(([x, y]) => y * u[0] - x * u[1]), a0 = Math.min(...a), a1 = Math.max(...a), c0 = Math.min(...c), c1 = Math.max(...c), k = Math.sqrt(Math.min(1, Math.abs(area) / 2 / ((a1 - a0) * (c1 - c0) || 1))) / 2, am = (a0 + a1) / 2, cm = (c0 + c1) / 2, l = (a1 - a0) * k, w = (c1 - c0) * k;
  return [[-l, -w], [l, -w], [l, w], [-l, w]].map(([e, f]) => [u[0] * (am + e) - u[1] * (cm + f), u[1] * (am + e) + u[0] * (cm + f)]);
}
const PLAIN = { beyond: 700, below: 9 }; // m: low houses this far past the detailed ground stand as plain rectangles, because their corners are smaller than a pixel from the road

function buildings(C, flood, draws) {
  const g = new THREE.Group(), B = STYLES.map(() => ({ p: [], uv: [], c: [] })), pit = { p: [], uv: [] }, roof = { near: { p: [], uv: [] }, far: { p: [], uv: [] } };
  const col = new THREE.Color(), G = C.json.ground, F = C.scenery.far; let front = null;
  for (const b of C.scenery.buildings) {
    const done = draws?.(b); if (done === 'all') continue; if (b.k === 'shell' || b.name === 'Sphere' || b.name === 'Hard Rock Stadium') continue; /* the Sphere in Las Vegas is drawn as a ball by sphere(), Miami's stadium by stadium.js */
    const own = b.k === 'pit' ? pitBuilding(C) : null, n = own ? own.ring.length : b.p.length / 2, P = own ? own.ring : []; let a2 = 0; if (!own) for (let i = 0; i < n; i++) P.push([b.p[2 * i], b.p[2 * i + 1]]);
    P.forEach(([x, y], i) => { const [u, v] = P[(i + 1) % n]; a2 += x * v - u * y; }); const away = Math.max(G.x0 - P[0][0], P[0][0] - G.x0 - G.w * G.g, G.y0 - P[0][1], P[0][1] - G.y0 - G.h * G.g), R = !b.k && n > 4 && b.h < PLAIN.below && away > PLAIN.beyond ? plainOutline(P) : a2 > 0 ? P : P.slice().reverse();
    const g0 = C.groundZ(P[0][0], P[0][1]), L = C.lane, z = b.k === 'pit' ? Math.max(g0, ...[...L.boxes].map((s) => L.z[Math.round(s)] - 0.02)) : g0, base = b.b || 0, y0 = base ? z + base : Math.min(...P.map(([x, y]) => C.groundZ(x, y))) - 1, /* on a slope the walls reach down to the lowest corner */ y1 = z + Math.max(b.h, base + 2.5), hash = Math.abs(Math.round(P[0][0] * 7 + P[0][1] * 3)), town = PLACE.town, /* what this city is built of; elsewhere anything tall is glass */ st = b.h > (town?.glass ?? 25) ? (hash % 4 ? 0 : 2) : b.k ? 1 : town ? (hash % 10 < town.balconies ? 3 : 1) : hash % 3, walls = town?.walls || TINT.wall;
    const isPit = b.k === 'pit', O = isPit ? pit : B[st]; col.set(b.k === 'storage_tank' ? '#dfe2e4' : st === 0 ? TINT.glass[hash % 5] : walls[hash % walls.length]);
    if (b.k !== 'roof' && b.k !== 'carport' && done !== 'walls') {
      let run = 0;
      R.forEach(([ax, ay], i) => {
        const [bx, by] = R[(i + 1) % R.length], l = Math.hypot(bx - ax, by - ay), cut = isPit && own.ring.indexOf(R[i]) < 2 && own.ring.indexOf(R[(i + 1) % n]) < 2 ? 5.65 / (y1 - z) : 0, yb = cut ? z + 5.65 : y0, // pit.js builds real garages under the cut
          su = isPit ? 1 / 144 : 1 / (WIN * CELLS), V = isPit ? [cut ? (yb - y0) / (y1 - y0) : 0, 1] : [(y0 - z) / FLOOR / CELLS, (y1 - z) / FLOOR / CELLS], u0 = run * su, u1 = (run + l) * su; run += l;
        for (const [x, y, h, u, v] of [[ax, ay, yb, u0, V[0]], [bx, by, yb, u1, V[0]], [bx, by, y1, u1, V[1]], [ax, ay, yb, u0, V[0]], [bx, by, y1, u1, V[1]], [ax, ay, y1, u0, V[1]]]) { O.p.push(x, h, -y); O.uv.push(u, v); if (O.c) O.c.push(col.r, col.g, col.b); }
      });
    }
    const near = P[0][0] > G.x0 && P[0][0] < G.x0 + G.w * G.g && P[0][1] > G.y0 && P[0][1] < G.y0 + G.h * G.g, Q = roof[near ? 'near' : 'far'];
    const uv = near ? (x, y) => [(x - G.x0) / (G.w * G.g), (y - G.y0) / (G.h * G.g)] : (x, y) => [(x - F.x) / (2 * F.r) + 0.5, (y - F.y) / (2 * F.r) + 0.5];
    for (const t of THREE.ShapeUtils.triangulateShape(R.map(([x, y]) => new THREE.Vector2(x, y)), [])) for (const k of t) { Q.p.push(R[k][0], y1, -R[k][1]); Q.uv.push(...uv(...R[k])); }
    if (isPit && (front = pitFront(C.track, R))) for (const p of front) p.z0 = y1;
  }
  const add = (o, mat, shadow = true) => { if (!o.p.length) return; const m = new THREE.Mesh(geometry(o.p, null, { uv: [o.uv, 2], ...(o.c ? { color: [o.c, 3] } : {}) }), mat); m.castShadow = shadow; m.receiveShadow = true; g.add(m); };
  const mats = STYLES.filter((_, k) => B[k].p.length).map((s) => flooded(new THREE.MeshStandardMaterial({ vertexColors: true, ...facade(s), emissive: 0xffffff, emissiveIntensity: 0, roughness: 1, metalness: 1, side: THREE.DoubleSide }), flood, 0.12)); B.filter((o) => o.p.length).forEach((o, k) => add(o, mats[k]));
  const pitMat = flooded(new THREE.MeshStandardMaterial({ ...pitTextures(), emissive: 0xffffff, emissiveIntensity: 0.15, roughness: 0.5, side: THREE.DoubleSide }), flood, 0.5); add(pit, pitMat);
  const sail = sailMaterial(); if (front) g.add(canopy(front, 24, 1.5, sail));
  for (const k of ['near', 'far']) { const t = loadTexture(C.dir + (k === 'near' ? 'sat.jpg' : 'far.jpg'), { srgb: true, wrap: false, preview: C.dir + (k === 'near' ? 'sat_s.jpg' : 'far_s.jpg') }); /* the same pictures as the ground, loaded once */ add(roof[k], flooded(new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, side: THREE.DoubleSide }), flood, 0.12), k === 'near'); }
  return { group: g, mats, pitMat, sail };
}

// ---------- the Sphere in Las Vegas: a ball 157 m across and 112 m tall, its whole skin a screen made of LEDs
function sphere(C, time) {
  const b = C.scenery.buildings.find((q) => q.name === 'Sphere'); if (!b) return null;
  let x = 0, y = 0, n = b.p.length / 2, r = 0; for (let i = 0; i < n; i++) { x += b.p[2 * i] / n; y += b.p[2 * i + 1] / n; } for (let i = 0; i < n; i++) r = Math.max(r, Math.hypot(b.p[2 * i] - x, b.p[2 * i + 1] - y));
  const R = Math.max(r, 70), mat = orb(time), m = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), mat);
  m.position.set(x, C.groundZ(x, y) + (b.h || 112) - R, -y); m.castShadow = m.receiveShadow = true; return { mesh: m, mat };
}

// ---------- the hotel: two towers under a steel grid that changes colour at night, joined over the track
function hotel(C) {
  const S = C.scenery.buildings.filter((b) => b.k === 'shell'); if (!S.length) return null;
  const g = new THREE.Group(), f = facade('curtain'), two = { side: THREE.DoubleSide }, body = new THREE.MeshStandardMaterial({ ...f, emissive: 0xffffff, emissiveIntensity: 0, roughness: 1, metalness: 1, ...two });
  const grid = canvasTexture(128, 128, (c, s) => { c.fillStyle = '#000'; c.fillRect(0, 0, s, s); c.strokeStyle = '#fff'; c.lineWidth = 9; c.beginPath(); c.moveTo(0, s / 2); c.lineTo(s / 2, 0); c.lineTo(s, s / 2); c.lineTo(s / 2, s); c.closePath(); c.stroke(); }, { srgb: false });
  const shell = new THREE.MeshStandardMaterial({ color: 0xdfe6ea, alphaMap: grid, alphaTest: 0.25, roughness: 0.35, metalness: 0.5, emissive: 0x7a4dff, emissiveIntensity: 0, ...two });
  const deckMat = new THREE.MeshStandardMaterial({ color: 0xb8b4aa, roughness: 0.9, ...two }), colMat = new THREE.MeshStandardMaterial({ color: 0xc8c8c4, roughness: 0.8 }), centers = [];
  const put = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); return m; };
  for (const b of S) {
    const P = []; for (let i = 0; i < b.p.length; i += 2) P.push([b.p[i], b.p[i + 1]]);
    // principal axes of the footprint give an oval
    let cx = P.reduce((a, p) => a + p[0], 0) / P.length, cy = P.reduce((a, p) => a + p[1], 0) / P.length, xx = 0, yy = 0, xy = 0; for (const [x, y] of P) { xx += (x - cx) ** 2; yy += (y - cy) ** 2; xy += (x - cx) * (y - cy); }
    const a = 0.5 * Math.atan2(2 * xy, xx - yy), ca = Math.cos(a), sa = Math.sin(a), us = P.map(([x, y]) => (x - cx) * ca + (y - cy) * sa), vs = P.map(([x, y]) => -(x - cx) * sa + (y - cy) * ca);
    const A = (Math.max(...us) - Math.min(...us)) / 2, Bm = (Math.max(...vs) - Math.min(...vs)) / 2, ou = (Math.max(...us) + Math.min(...us)) / 2, ov = (Math.max(...vs) + Math.min(...vs)) / 2; cx += ou * ca - ov * sa; cy += ou * sa + ov * ca;
    const z = C.groundZ(cx, cy), H = b.h, ring = (k, h, sc, M) => { const t = (k / M) * Math.PI * 2, u = A * sc * Math.cos(t), v = Bm * sc * Math.sin(t); return [cx + u * ca - v * sa, z + h, -(cy + u * sa + v * ca)]; };
    const tube = (M, J, prof, ru, rv) => { const pos = [], uv = [], idx = []; for (let j = 0; j <= J; j++) { const [h, s] = prof(j / J); for (let k = 0; k <= M; k++) { pos.push(...ring(k, h, s, M)); uv.push((k / M) * ru, (j / J) * rv); if (j && k) { const q = j * (M + 1) + k, r = q - M - 1; idx.push(r - 1, r, q - 1, q - 1, r, q); } } } return geometry(pos, idx, { uv: [uv, 2] }); };
    const per = Math.PI * (3 * (A + Bm) - Math.sqrt((3 * A + Bm) * (A + 3 * Bm)));
    put(tube(64, 1, (v) => [9 + v * (H - 20), 0.86], Math.round(per / (WIN * CELLS)), (H - 20) / (FLOOR * CELLS)), body);
    const oval = new THREE.ShapeGeometry(new THREE.Shape(Array.from({ length: 48 }, (_, k) => { const p = ring(k, 0, 0.86, 48); return new THREE.Vector2(p[0], -p[2]); }))); oval.rotateX(-Math.PI / 2); for (const h of [H - 11, 9]) put(oval, deckMat).position.y = z + h;
    for (let k = 0; k < 12; k++) { const p = ring(k, 0, 0.78, 12); put(new THREE.CylinderGeometry(0.7, 0.9, 10, 10), colMat).position.set(p[0], z + 4.5, p[2]); }
    put(tube(96, 20, (v) => [6 + v * (H - 4), 1.04 + 0.1 * Math.sin(Math.PI * Math.min(1, v * 1.25)) - 0.79 * Math.max(0, v - 0.55) ** 1.5], Math.round(per / 2.4), Math.round(H / 2.4)), shell); centers.push({ x: cx, y: cy });
  }
  if (centers.length > 1) { // the link bridge across the circuit, with the grid arching over it
    const [a, b] = centers, dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, z = C.groundZ(mx, my), box = put(new THREE.BoxGeometry(L * 0.8, 7, 9), body); box.position.set(mx, z + 14.5, -my); box.rotation.y = Math.atan2(dy, dx);
    const pos = [], uv = [], idx = [], M = 28, N = 40;
    for (let i = 0; i <= N; i++) { const e = i / N - 0.5, u = e * L * 0.86, flare = 1 + 2.2 * Math.abs(e) ** 1.6; for (let k = 0; k <= M; k++) { const t = (k / M) * Math.PI * 1.5 - Math.PI * 0.25, v = Math.cos(t) * 12.5 * flare, h = 15 + Math.sin(t) * 11.5 * flare; pos.push(mx + (u * dx - v * dy) / L, z + Math.max(8, h), -(my + (u * dy + v * dx) / L)); uv.push(((i / N) * L) / 2.4, k); if (i && k) { const q = i * (M + 1) + k, r = q - M - 1; idx.push(r - 1, r, q - 1, q - 1, r, q); } } }
    put(geometry(pos, idx, { uv: [uv, 2] }), shell);
  }
  return { group: g, shell, body };
}

function bridges(C, flood) {
  const g = new THREE.Group(), T = C.track, deck = flooded(new THREE.MeshStandardMaterial({ color: 0xa9a9a5, roughness: 0.85, side: THREE.DoubleSide }), flood, 0.35), glass = new THREE.MeshStandardMaterial({ color: 0x9fb4bd, roughness: 0.2, metalness: 0.2, transparent: true, opacity: 0.45, side: THREE.DoubleSide, emissive: 0xffb45c, emissiveIntensity: 0 }); g.userData.glass = glass; /* lit from inside at night */ const painted = (c) => { const m = deck.clone(); m.color.set(c); return flooded(m, flood, 0.35); };
  for (const b of PLACE.arched ? [] : C.scenery.bridges) { // arched: the circuit's own file draws them
    if (crossings(C).some((q) => { const o = T.posAt(q.over), n = b.p.length, x = b.p[n - 2] - b.p[0], y = b.p[n - 1] - b.p[1], l = Math.hypot(x, y); return Math.hypot((b.p[0] + b.p[n - 2]) / 2 - o.x, (b.p[1] + b.p[n - 1]) / 2 - o.y) < 20 && Math.abs(x * Math.cos(o.hd) + y * Math.sin(o.hd)) > 0.9 * l; })) continue; // the map lists the circuit's own bridge too, and structures.js draws that one
    const P = polyline(b.p), h = T.z[Math.round(b.s / T.step) % T.n] + (b.w > 5 ? 7.2 : 6.4), w = b.w / 2, o = {}; for (const p of P) p.z0 = h;
    const m = new THREE.Mesh(sweep(P, [[-w, 1.1], [-w, -1.2], [w, -1.2], [w, 1.1], [w - 0.25, 1.1], [w - 0.25, 0], [-w + 0.25, 0], [-w + 0.25, 1.1], [-w, 1.1]], 0.2), b.c ? painted(b.c) : deck); m.castShadow = m.receiveShadow = true; g.add(m);
    const long = P[P.length - 1].s, whole = long > 22 ? long / Math.round(long / 34 + 0.15) : 34; // metres of one print: about 34, so that the last one ends with the bridge and not in the middle of a word
    if (PLACE.own) for (const e of [-1, 1]) { // a printed sheet along each side, a little weathered
      const print = flooded(new THREE.MeshStandardMaterial({ roughness: 0.75, side: THREE.DoubleSide, map: canvasTexture(2048, 128, (c, q, y) => { c.fillStyle = '#14203f'; c.fillRect(0, 0, q, y); c.fillStyle = '#b3121c'; c.fillRect(0, y * 0.86, q, y * 0.14); c.fillStyle = '#f0eee8'; c.font = `700 76px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(C.json.name.toUpperCase(), q * 0.28, y * 0.47, q * 0.52); c.fillText('FORMULA 1', q * 0.77, y * 0.47); for (let k = 0; k < 260; k++) { c.fillStyle = `rgba(${k % 2 ? '20,18,14' : '230,225,215'},${0.03 + rand() * 0.05})`; c.fillRect(rand() * q, 0, 2 + rand() * 14, y * (0.2 + 0.8 * rand())); } }) }), flood, 0.35), geo = sweep(P, [[e * (w + 0.03), -1.1], [e * (w + 0.03), 1.05]], 1), u = geo.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, (e * u.getX(k)) / whole, u.getY(k) / 2.15); g.add(new THREE.Mesh(geo, print)); }
    if (b.w < 5) g.add(new THREE.Mesh(sweep(P, [[-w, 1.1], [-w, 2.8], [w, 2.8], [w, 1.1]]), glass));
    for (let s = 2; s < P[P.length - 1].s; s += 14) { const p = along(P, s); T.wall(p.x, p.y, o); if (o.d > -1.5 || outsideLane(C.lane, p.x, p.y) < 1.5) continue; const z = C.groundZ(p.x, p.y), c = new THREE.Mesh(new THREE.CylinderGeometry(b.w / 10 + 0.15, b.w / 10 + 0.2, h - z, 10), deck); c.position.set(p.x, (h + z) / 2 - 0.6, -p.y); c.castShadow = true; g.add(c); } // legs, outside the walls only
  }
  return g;
}

function palms(C, flood, more = []) {
  const trunk = new THREE.CylinderGeometry(0.17, 0.25, 8, 9, 8), p = trunk.attributes.position; trunk.translate(0, 4, 0); for (let i = 0; i < p.count; i++) { const h = p.getY(i) / 8, w = 1 + 0.35 * Math.max(0, h - 0.86) / 0.14 + 0.25 * Math.max(0, 0.08 - h) / 0.08; p.setX(i, p.getX(i) * w + h * h * 0.5); p.setZ(i, p.getZ(i) * w); } trunk.computeVertexNormals(); // swells at the foot, and under the crown where old stems were cut
  // a date palm's crown is a full ball of long, feathery fronds: young ones upright, the oldest hanging below the top of the trunk
  const fronds = [], N = 64, far = []; // far: the same fronds in two pieces each instead of seven
  for (let k = 0; k < N; k++) {
    const age = (k + 0.5) / N, up = 1.42 - 2.1 * age ** 1.1 + between(-0.12, 0.12), len = (3.2 + 1.0 * Math.sin(Math.PI * Math.min(1, age * 0.8 + 0.2))) * between(0.9, 1.08), bend = 0.9 + 0.7 * Math.sin(Math.PI * Math.min(1, age + 0.15)), J = 7, pos = [], uv = [], idx = [], roll = between(-0.5, 0.5); let x = 0.1, y = 0;
    for (let j = 0; j <= J; j++) { // follow the stem outward, each step drooping a little more
      const t = j / J, a = Math.max(-1.5, up - bend * t ** 1.6), w = 0.52 * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.9)) ** 0.7 + 0.04; if (j) { x += (Math.cos(a) * len) / J; y += (Math.sin(a) * len) / J; }
      const nx = -Math.sin(a), ny = Math.cos(a), tw = roll * t; for (const [sd, u] of [[-1, 0], [0, 0.5], [1, 1]]) { const lift = Math.abs(sd) * w * 0.55 + sd * tw * w; pos.push(x + nx * lift, y + ny * lift, sd * w); uv.push(u, t); } // leaflets stand up in a V along the stem
      if (j) for (const q of [0, 1]) { const c = j * 3 + q, d = c - 3; idx.push(d, c, d + 1, d + 1, c, c + 1); if (j === 3 || j === J) { const a0 = j === 3 ? q : 9 + q, o = k * (J + 1) * 3; far.push(o + a0, o + c, o + a0 + 1, o + a0 + 1, o + c, o + c + 1); } }
    }
    const f = geometry(pos, idx, { uv: [uv, 2] }), shade = []; const n = f.attributes.normal; for (let i = 0; i < n.count; i++) { const px = pos[i * 3], py = pos[i * 3 + 1] + 0.6, l = Math.hypot(px, py, 0.6); n.setXYZ(i, n.getX(i) * 0.35 + (px / l) * 0.65, Math.abs(n.getY(i)) * 0.35 + (py / l) * 0.65, n.getZ(i) * 0.5); const c = (0.42 + 0.58 * Math.min(1, px / 2.2)) * (age > 0.88 ? 1.15 : 1), dry = Math.max(0, age - 0.8) * 2.6; shade.push(c * (1 + dry * 0.9), c * (1 + dry * 0.25), c * (1 - dry * 0.3)); }
    f.setAttribute('color', new THREE.Float32BufferAttribute(shade, 3)); f.rotateY(k * 2.39996 + between(-0.2, 0.2)); f.translate(0.5, 7.85, 0); fronds.push(f);
  }
  const leaf = canvasTexture(256, 1024, (c, w, h) => { // the stem, with narrow leaflets swept toward the tip
    c.fillStyle = 'rgba(84,104,58,0.004)'; c.fillRect(0, 0, w, h); c.lineCap = 'round';
    for (let y = h - 4, k = 0; y > 6; y -= 8.5, k++) { const t = 1 - y / h, l = (w / 2 - 2) * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, t * 1.1 + 0.1))); for (const s of [-1, 1]) { c.strokeStyle = ['#66803f', '#566f37', '#748a4c', '#4c6331'][(k * 3 + (s > 0)) % 4]; c.lineWidth = 4.6; const q = y + ((k * 7) % 5) - 2, e = l * (0.86 + ((k * 13) % 7) * 0.02); c.beginPath(); c.moveTo(w / 2, q); c.quadraticCurveTo(w / 2 + s * e * 0.55, q - 22, w / 2 + s * e, q - 58); c.stroke(); } }
    const g = c.createLinearGradient(0, h, 0, 0); g.addColorStop(0, '#9a8c52'); g.addColorStop(1, '#7c8c4a'); c.strokeStyle = g; c.lineWidth = 8; c.beginPath(); c.moveTo(w / 2, h); c.lineTo(w / 2, 0); c.stroke();
  }, { wrap: false });
  const bark = canvasTexture(128, 512, (c, w, h) => { c.fillStyle = '#6f5f4a'; c.fillRect(0, 0, w, h); for (let r = 0; r < 26; r++) for (let q = -1; q < 5; q++) { const x = (q + (r % 2) / 2) * 32, y = r * 20, v = 78 + ((r * 31 + q * 17) % 40); c.fillStyle = `rgb(${v + 26},${v + 8},${v - 16})`; c.beginPath(); c.moveTo(x, y + 18); c.lineTo(x + 16, y - 4); c.lineTo(x + 32, y + 18); c.closePath(); c.fill(); c.strokeStyle = 'rgba(30,22,14,.75)'; c.lineWidth = 3; c.stroke(); } });
  const wood = flooded(new THREE.MeshStandardMaterial({ map: bark, roughness: 1 }), flood, 0.1), green = flooded(new THREE.MeshStandardMaterial({ map: leaf, vertexColors: true, alphaTest: 0.32, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.62 }), flood, 0.1), crown = mergeGeometries(fronds), distant = reindexed(crown, far), g = new THREE.Group();
  patch(green, 'palm', { frag: { normal_fragment_begin: 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;', aomap_fragment: '@\nreflectedLight.directSpecular *= 0.2; reflectedLight.indirectSpecular *= 0.4;' } }); /* the ball is smooth but leaves are not: its shine burnt the whole crown white */ sunThrough(green, 0.4); // light the crown as one soft ball, whichever side of a leaf faces us
  const t = [...C.scenery.trees, ...more], cells = new Map(), q = new THREE.Quaternion(), e = new THREE.Euler(), tint = new THREE.Color(); // planted in 250 m squares, so the ones out of view cost nothing
  for (let k = 0; k < t.length; k += 2) { const x = t[k], y = t[k + 1], s = between(0.7, 1.2), key = `${Math.floor(x / 250)},${Math.floor(y / 250)}`; if (!cells.has(key)) cells.set(key, []); cells.get(key).push(new THREE.Matrix4().compose(W(x, y, C.groundZ(x, y) - 0.1), q.setFromEuler(e.set(between(-0.035, 0.035), rand() * 6.28, between(-0.035, 0.035))), new THREE.Vector3(s, s * between(0.85, 1.15), s))); }
  for (const list of cells.values()) for (const [geo, mat] of [[trunk, wood], [crown, green]]) { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((M, k) => { m.setMatrixAt(k, M); const v = 0.82 + ((k * 37) % 23) / 60; m.setColorAt(k, tint.setRGB(v * (1 + ((k * 13) % 7) * 0.02), v, v * 0.94)); }); m.computeBoundingSphere(); m.castShadow = true; g.add(m); if (geo === crown) simplerFar(m, distant, 130); }
  if (PLACE.uplit) { for (const [m, c] of [[wood, 0xffa24d], [green, 0xc9a24a]]) { m.emissive.set(c); m.emissiveMap = m.map; } g.userData.uplight = (night) => { wood.emissiveIntensity = 0.85 * night; green.emissiveIntensity = 0.6 * night; }; g.userData.uplight(0); } // lamps at the foot of every palm
  return g;
}

function marina(C) {
  const g = new THREE.Group(), t = C.json.terrain, y = C.json.farZ - 1.6, time = { value: 0 }, water = new THREE.MeshStandardMaterial({ color: 0x06181c, roughness: 0.08, metalness: 0 });
  patch(water, 'water', { uniforms: { uTime: time }, vertHead: 'varying vec2 vQ;', vert: { begin_vertex: '@\nvQ = position.xz;' },
    fragHead: `varying vec2 vQ; uniform float uTime; ${NOISE}
      float wv(vec2 p) { return nNoise(p * 0.35 + uTime * 0.12) + 0.6 * nNoise(p * 0.9 - uTime * vec2(0.2, 0.1)) + 0.3 * nNoise(p * 2.3 + uTime * vec2(0.1, 0.4)); }`,
    frag: { normal_fragment_maps: `{ float e = 0.15, h = wv(vQ), k = 0.16 * (1.0 - smoothstep(60.0, 500.0, length(vViewPosition)) * 0.7);
      vec3 nw = normalize(vec3(-(wv(vQ + vec2(e, 0.0)) - h) / e * k, 1.0, -(wv(vQ + vec2(0.0, e)) - h) / e * k)); normal = normalize((viewMatrix * vec4(nw, 0.0)).xyz); }` } });
  const x0 = t.x0, x1 = t.x0 + t.w * t.g, z0 = -(t.y0 + t.h * t.g), z1 = -t.y0; g.add(new THREE.Mesh(geometry([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z0], [0, 1, 2, 0, 2, 3]), water));
  const hull = new THREE.MeshStandardMaterial({ color: 0xeef0f1, roughness: 0.25, metalness: 0.05 }), glass = new THREE.MeshStandardMaterial({ color: 0x10161c, roughness: 0.1, metalness: 0.4, emissive: 0xffd9a0, emissiveIntensity: 0 });
  const shape = (l, w) => { const s = new THREE.Shape(); s.moveTo(-l / 2, -w / 2); s.lineTo(l * 0.12, -w / 2); s.quadraticCurveTo(l * 0.38, -w * 0.42, l / 2, 0); s.quadraticCurveTo(l * 0.38, w * 0.42, l * 0.12, w / 2); s.lineTo(-l / 2, w / 2); return s; };
  for (const [bx, by, a, l, w] of C.scenery.boats) {
    const b = new THREE.Group(), levels = l > 40 ? 3 : l > 20 ? 2 : 1, hh = 0.6 + l * 0.045;
    const layer = (L, Wd, h, y0, off, mat) => { const e = new THREE.ExtrudeGeometry(shape(L, Wd), { depth: h, bevelEnabled: false, curveSegments: 6 }); e.rotateX(-Math.PI / 2); const q = new THREE.Mesh(e, mat); q.position.set(off, y0, 0); q.castShadow = true; b.add(q); };
    layer(l, w, hh, 0, 0, hull); for (let k = 0; k < levels; k++) { const f = 1 - 0.2 * (k + 1), yy = hh + k * 2.1, o = -l * 0.06 * (k + 1); layer(l * 0.62 * f, w * 0.8 * f, 1.5, yy, o, glass); layer(l * 0.66 * f, w * 0.86 * f, 0.6, yy + 1.5, o, hull); }
    b.position.set(bx, y - 0.2, -by); b.rotation.y = a + (rand() < 0.5 ? Math.PI : 0); g.add(b);
  }
  return { group: g, time, glass };
}

const LOW_OR_TOWER = (b) => (b.h < 20 || b.h > 70 ? 'all' : null); // the circuit's own file draws the low ones, and COTA its tower
const OWN_TIME = { value: 0 }; // the clock of the crowds a circuit's own buildings bring
export function buildSurroundings(C, flood) {
  const g = new THREE.Group(), own = PLACE.own ? OWN[PLACE.own](C, flood, OWN_TIME) : null, st = grandstands(C, flood, !!own), bl = buildings(C, flood, own && (own.draws ?? LOW_OR_TOWER)), ho = hotel(C), sp = sphere(C, OWN_TIME), arena = stadium(C, flood), ma = marina(C), woods = PLACE.trees === 'oak' ? oaks(C, flood) : palms(C, flood, own?.trees), br = bridges(C, flood); g.add(st.group, bl.group, br, woods); if (PLACE.sea) g.add(ma.group); if (ho) g.add(ho.group); if (sp) g.add(sp.mesh); if (arena) g.add(arena); if (own) { g.add(own.group); st.chunks.push(...own.chunks); } if (st.chunks[0]) flooded(st.chunks[0].material, flood, 0.3);
  return { group: g, update(time, night, cam, car, zoom = 1) { // zoom: a long lens brings things nearer, 1 for a normal one
    st.time.value = OWN_TIME.value = time; own?.update(night); ma.time.value = time; if (st.chunks[0]) st.chunks[0].material.userData.uniforms.uFocus.value.copy(car);
    swapShapes(cam, zoom);
    for (const m of bl.mats) { m.emissiveIntensity = 0.75 * night; m.color.setScalar(0.8 - 0.35 * night); }
    bl.pitMat.emissiveIntensity = 0.25 + 0.5 * night; bl.sail.emissiveIntensity = st.sail.emissiveIntensity = 0.2 * night; ma.glass.emissiveIntensity = 0.6 * night;
    br.userData.glass.emissiveIntensity = 0.55 * night; br.userData.glass.opacity = 0.45 + 0.4 * night;
    woods.userData?.uplight?.(night); if (sp) { sp.mat.emissiveIntensity = 0.35 + 1.15 * night; }
    if (ho) { ho.shell.emissive.setHSL((0.72 + time * 0.012) % 1, 0.85, 0.5); ho.shell.emissiveIntensity = 0.15 + 1.3 * night; ho.body.emissiveIntensity = 0.7 * night; }
  } };
}
