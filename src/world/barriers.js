// What stands at the edge of the circuit: steel rails or concrete walls, tyre walls where a car would hit hard, sponsor boards in runs, debris fences and light panels.
import * as THREE from 'three';
import { canvasTexture, geometry, patch, rng, simplerFar } from './util.js';
import { PLACE } from './places.js';
import { onBridge, underBridge } from './structures.js';

const BOARDS = [['#ffffff', '#00843d', 'aramco'], ['#ffd100', '#111', 'PIRELLI'], ['#00573f', '#c9a84c', 'ROLEX'], ['#0d1b3d', '#fff', 'crypto.com'], ['#bd8b4a', '#fff', 'ETIHAD'], ['#ffcc00', '#d40511', 'DHL'], ['#205527', '#fff', 'Heineken'], ['#e2231a', '#fff', 'Lenovo'], ['#232f3e', '#ff9900', 'aws'], ['#e10600', '#fff', 'F1']];
const FH = 1.05, TH = 0.4, STEP = 2, PANEL = 3; // wall height, thickness; metres between points; points per sponsor panel
// barrier outlines from the track data, every 2 m, with the direction away from the track
export function outlines(C) {
  const T = C.track, o = {}; return C.json.walls.map((w) => {
    const P = []; let carry = 0; for (let i = 0; i + 3 < w.length; i += 2) { const dx = w[i + 2] - w[i], dy = w[i + 3] - w[i + 1], l = Math.hypot(dx, dy); let u = carry; for (; u < l; u += STEP) P.push({ x: w[i] + (dx * u) / l, y: w[i + 1] + (dy * u) / l }); carry = u - l; }
    let s = 0; P.forEach((p, k) => { T.wall(p.x, p.y, o); p.nx = -o.nx; p.ny = -o.ny; p.z = C.groundZ(p.x, p.y); p.i = T.nearest(p.x, p.y); if (k) s += Math.hypot(p.x - P[k - 1].x, p.y - P[k - 1].y); p.s = s; const d = -(p.x - T.x[p.i]) * T.ty[p.i] + (p.y - T.y[p.i]) * T.tx[p.i]; p.gap = Math.abs(d) - (d > 0 ? T.wl : T.wr)[p.i]; p.side = Math.sign(d); p.over = onBridge(C, p.i * T.step) || underBridge(C, p.i * T.step); p.roofed = T.inTunnel(p.i * T.step, 2); p.cut = p.over || cutByLane(C.lane, p); }); /* a bridge brings its own walls */
    for (let pass = 0; pass < 2; pass++) P.forEach((p, k) => { const a = P[(k + P.length - 1) % P.length], b = P[(k + 1) % P.length], x = a.nx + 2 * p.nx + b.nx, y = a.ny + 2 * p.ny + b.ny, l = Math.hypot(x, y) || 1; p.nx = x / l; p.ny = y / l; }); return P;
  });
}
// true where the pit lane passes through the track's barrier
function cutByLane(L, p) {
  for (const [a, b] of L.cover[1] < L.cover[0] ? [[Math.max(0, L.enter - 30), Math.min(L.n - 1, L.leave + 20)]] : [[L.enter - 30, L.enter + 22], [L.leave - 30, L.leave + 20]]) for (let i = a; i <= b; i++) { const dx = p.x - L.x[i], dy = p.y - L.y[i], al = dx * L.tx[i] + dy * L.ty[i]; if (Math.abs(al) > 0.8) continue; const d = -dx * L.ty[i] + dy * L.tx[i]; const m = i > L.enter + 22 && i < L.leave - 30 ? 0.9 : 0.1; if (d < L.wl[i] - m && d > -L.wr[i] + m) return true; /* along the garages the lane may touch the pit wall without opening it */ }
  return false;
}
// Tyre walls stand where a car that fails to turn would arrive fast and nearly head on: follow the straight-ahead path from every corner entry to the barrier.
function markTyres(T, lines) {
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
function markBoards(T, lines) {
  const rnd = rng(7); let last = -1;
  for (const P of lines) for (let k = 0; k + PANEL <= P.length;) {
    const p = P[k], s = p.i * T.step; let bend = 0; for (let q = -20; q <= 20; q += 4) bend = Math.max(bend, Math.abs(T.rl.k[(p.i + q + T.n) % T.n])); const start = s < 350 || s > T.length - 250, run = PANEL * (4 + Math.floor(rnd() * 6));
    if (rnd() < (p.gap > 30 ? 0.15 : bend > 0.004 ? 0.72 : start ? 0.8 : 0.3)) { let b; do b = Math.floor(rnd() * BOARDS.length); while (b === last); last = b; for (let q = 0; q < run && k + q < P.length; q++) P[k + q].board = [b, q % PANEL]; }
    k += run;
  }
}
const boardTexture = () => canvasTexture(8192, 164, (g, w, h) => BOARDS.forEach(([bg, fg, text], k) => { const b = w / BOARDS.length; g.fillStyle = bg; g.fillRect(k * b, 0, b, h); g.fillStyle = fg; g.font = `700 ${h * 0.6}px "Titillium Web", system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, k * b + b / 2, h * 0.54); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(k * b, 0, 3, h); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(k * b, h - 7, b, 7); }));
// three W-beams on posts, 4 m of rail per repeat
const railTexture = () => canvasTexture(512, 256, (g, w, h) => {
  g.fillStyle = '#23262a'; g.fillRect(0, 0, w, h); for (const x of [0, w / 2]) { g.fillStyle = '#5d6267'; g.fillRect(x + 4, 0, 16, h); }
  for (let b = 0; b < 3; b++) { const y = 6 + b * 84, H = 74, r = g.createLinearGradient(0, y, 0, y + H); for (const [a, c] of [[0, '#7c8288'], [0.12, '#c3c8cc'], [0.3, '#9aa0a5'], [0.42, '#5f656a'], [0.5, '#4e5358'], [0.58, '#747a7f'], [0.72, '#b7bcc0'], [0.88, '#8b9196'], [1, '#54595e']]) r.addColorStop(a, c); g.fillStyle = r; g.fillRect(0, y, w, H); g.fillStyle = 'rgba(30,32,35,.55)'; g.fillRect(0, y, 2, H); for (const x of [12, w / 2 + 12]) { g.fillStyle = '#3a3e42'; g.beginPath(); g.arc(x, y + H / 2, 5, 0, 7); g.fill(); } }
});
// cast concrete: a joint every 4 m, a darker foot, rubber scuffs
const wallTexture = () => canvasTexture(1024, 256, (g, w, h) => {
  const rnd = rng(11); g.fillStyle = '#b3b2ac'; g.fillRect(0, 0, w, h); for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '235,233,226' : '95,94,90'},${0.03 + rnd() * 0.06})`; const r = 4 + rnd() * 46; g.fillRect(rnd() * w, rnd() * h, r * 2, r * 0.5); }
  for (let k = 0; k < 26; k++) { g.strokeStyle = `rgba(25,25,27,${0.06 + rnd() * 0.16})`; g.lineWidth = 2 + rnd() * 9; const x = rnd() * w, y = h * (0.35 + rnd() * 0.55); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 60 + rnd() * 260, y - 12 + rnd() * 24); g.stroke(); }
  for (let k = 0; k < 40; k++) { const x = rnd() * w, r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, 'rgba(60,58,54,.22)'); r.addColorStop(1, 'rgba(60,58,54,0)'); g.fillStyle = r; g.fillRect(x, 0, 3 + rnd() * 9, h); }
  const f = g.createLinearGradient(0, h * 0.75, 0, h); f.addColorStop(0, 'rgba(50,47,42,0)'); f.addColorStop(1, 'rgba(50,47,42,.5)'); g.fillStyle = f; g.fillRect(0, 0, w, h); for (const x of [0, w / 2]) { g.fillStyle = 'rgba(30,30,30,.7)'; g.fillRect(x, 0, 5, h); }
});

export function barriers(C, lines) {
  const T = C.track, g = new THREE.Group(), steel = PLACE.rails; markTyres(T, lines); markBoards(T, lines);
  const boards = new THREE.MeshStandardMaterial({ map: boardTexture(), roughness: 0.55, side: THREE.DoubleSide }), bare = new THREE.MeshStandardMaterial({ map: steel ? railTexture() : wallTexture(), roughness: steel ? 0.5 : 0.9, metalness: steel ? 0.45 : 0, side: THREE.DoubleSide }), conc = new THREE.MeshStandardMaterial({ color: steel ? 0x83888c : 0xa5a49e, roughness: 0.85, side: THREE.DoubleSide });
  patch(boards, 'boards', { frag: { map_fragment: 'diffuseColor *= texture2D(map, gl_FrontFacing ? vMapUv : vec2(1.0 - vMapUv.x, vMapUv.y));' } });
  const L = C.lane, b0 = Math.round(L.boxes[0]) - 25, b1 = Math.round(L.boxes[L.boxes.length - 1]) + 25, onPitWall = (x, y) => { for (let i = b0; i <= b1; i += 3) { const w = L.right > 0 ? L.wl[i] : -L.wr[i]; if (Math.hypot(L.x[i] - L.ty[i] * w - x, L.y[i] + L.tx[i] * w - y) < 4.5) return true; } return false; };
  const fenceTex = canvasTexture(128, 128, (c, s) => { c.clearRect(0, 0, s, s); c.strokeStyle = 'rgba(178,184,190,.8)'; c.lineWidth = 1.6; for (let k = 0; k <= s; k += 16) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k, s); c.moveTo(0, k); c.lineTo(s, k); c.stroke(); } });
  const fence = new THREE.MeshStandardMaterial({ map: fenceTex, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide, metalness: 0.5, roughness: 0.5 }), cap = [], capI = [], posts = [], tyres = [], rnd = rng(5);
  for (const P of lines) {
    const n = P.length, clockwise = (() => { const a = P[0], b = P[1]; return (b.x - a.x) * a.ny - (b.y - a.y) * a.nx; })() > 0; // which way text runs, seen from the track
    const set = { board: [[], [], []], bare: [[], [], []] }, N = [], NU = [], NI = [], total = P[n - 1].s + STEP, rep = Math.max(1, Math.round(total / 4));
    for (let k = 0; k <= n; k++) {
      const p = P[k % n], s = k === n ? total : p.s, q = P[(k + n - 1) % n], solid = k && !p.cut && !q.cut, back = (a) => (a.tyre ? 0.75 : 0); // the rail behind a tyre wall stands back by one tyre
      if (solid) {
        const isB = q.board && !q.tyre && !p.tyre, [F, U, I] = set[isB ? 'board' : 'bare'], b = F.length / 3; let u0 = (((k - 1) * STEP) / total) * rep * (total / STEP / n), u1 = ((k * STEP) / total) * rep * (total / STEP / n);
        if (isB) { const [w, j] = q.board; u0 = (w + (clockwise ? 1 - j / PANEL : j / PANEL)) / BOARDS.length; u1 = (w + (clockwise ? 1 - (j + 1) / PANEL : (j + 1) / PANEL)) / BOARDS.length; }
        for (const [a, u] of [[q, u0], [p, u1]]) { const x = a.x + a.nx * back(a), y = a.y + a.ny * back(a); F.push(x, a.z - 0.1, -y, x, a.z + FH, -y); U.push(u, 0, u, 1); } I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
      }
      const bk = back(p), ix = p.x + p.nx * bk, iy = p.y + p.ny * bk, ox = p.x + p.nx * (TH + bk), oy = p.y + p.ny * (TH + bk), c = cap.length / 3; cap.push(ix, p.z + FH, -iy, ox, p.z + FH, -oy, ox, p.z - 0.2, -oy); if (solid) for (const e of [0, 1]) capI.push(c - 3 + e, c + e, c - 2 + e, c - 2 + e, c + e, c + 1 + e);
      const open = (!steel || p.gap < 16 || p.tyre || p.board) && p.gap > 1 && !p.roofed &&!(p.gap < 3.2 && p.side === (C.lane.onRight ? 1 : -1) && (p.i * T.step > T.length - 200 || p.i * T.step < 360)) && !onPitWall(p.x, p.y), fx = p.x + p.nx * (0.25 + bk), fy = p.y + p.ny * (0.25 + bk), e = N.length / 3; N.push(fx, p.z + FH, -fy, fx, p.z + FH + 2.6, -fy, fx - p.nx * 0.7, p.z + FH + 3.2, -(fy - p.ny * 0.7)); NU.push(s / 1.2, 0, s / 1.2, 2.2, s / 1.2, 3); // no fence on the pit wall
      if (solid && open) for (const a of [0, 1]) NI.push(e - 3 + a, e + a, e - 2 + a, e - 2 + a, e + a, e + 1 + a); if (open && !p.cut && k % 2 === 0) posts.push([fx, p.z + FH, -fy]);
      if (solid && q.tyre && p.tyre) for (let a = 0; a < 3; a++) { const f = (a + 0.5) / 3, x = q.x + (p.x - q.x) * f + p.nx * 0.36, y = q.y + (p.y - q.y) * f + p.ny * 0.36; tyres.push([x, q.z + (p.z - q.z) * f, -y, Math.floor(tyres.length / 6) % 2]); }
    }
    for (const [k, mat] of [['board', boards], ['bare', bare]]) { const [F, U, I] = set[k]; if (!I.length) continue; const m = new THREE.Mesh(geometry(F, I, { uv: [U, 2] }), mat); m.receiveShadow = true; m.castShadow = true; g.add(m); }
    const f = new THREE.Mesh(geometry(N, NI, { uv: [NU, 2] }), fence); f.renderOrder = 2; g.add(f);
  }
  const cm = new THREE.Mesh(geometry(cap, capI), conc); cm.receiveShadow = true; g.add(cm);
  const M = new THREE.Matrix4(), pg = new THREE.BoxGeometry(0.08, 2.65, 0.08); pg.translate(0, 1.3, 0); const pm = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ color: 0x777c82, metalness: 0.6, roughness: 0.5 }), posts.length); posts.forEach(([x, y, z], k) => pm.setMatrixAt(k, M.makeTranslation(x, y, z))); g.add(pm);
  // stacks of five tyres, bolted together, every other group painted white; in chunks so that the ones out of view cost nothing
  const prof = [new THREE.Vector2(0.14, 1.04)]; for (let k = 4; k >= 0; k--) prof.push(new THREE.Vector2(0.27, k * 0.21 + 0.2), new THREE.Vector2(0.335, k * 0.21 + 0.155), new THREE.Vector2(0.335, k * 0.21 + 0.055), new THREE.Vector2(0.27, k * 0.21 + 0.01)); const tg = new THREE.LatheGeometry(prof.reverse(), 10), tf = new THREE.LatheGeometry([new THREE.Vector2(0.325, 0.01), new THREE.Vector2(0.325, 1.04), new THREE.Vector2(0.14, 1.04)], 6), rubber = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), paint = [new THREE.Color(0x17181a), new THREE.Color(PLACE.tyres || 0xd9d9d6)];
  for (let a = 0; a < tyres.length; a += 90) { const part = tyres.slice(a, a + 90), m = new THREE.InstancedMesh(tg, rubber, part.length); part.forEach(([x, y, z, c], k) => { m.setMatrixAt(k, M.makeRotationY(rnd() * 6).setPosition(x, y, z)); m.setColorAt(k, paint[c]); }); m.computeBoundingSphere(); m.receiveShadow = true; m.castShadow = true; simplerFar(m, tf, 50); g.add(m); }
  const panels = lightPanels(C, lines); g.add(panels.group);
  return { group: g, mats: [boards, bare, conc, fence, rubber, ...panels.mats], tyres: tyres.length, panels };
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
