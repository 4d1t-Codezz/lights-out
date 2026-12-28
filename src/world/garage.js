// What stands inside each team's garage and on its pit-wall stand, the people who work there, and the pictures on their screens.
import * as THREE from 'three';
import { canvasTexture } from './util.js';
import { put, BOX, CYL, CONE, TYRE } from './parts.js';
import { kitOf, HELMET, CAP_SET, SET, CAP, BARE } from './crew.js';
import { DRIVERS } from '../game/drivers.js';
const FONT = '"Titillium Web", system-ui', PI = Math.PI;
export const TEAM_COLOR = { McLaren: '#ff8000', Mercedes: '#00d7b6', 'Red Bull Racing': '#2b4fae', Ferrari: '#e3001b', Williams: '#1868db', 'Racing Bulls': '#6c98ff', 'Aston Martin': '#229971', 'Haas F1 Team': '#9c9fa2', Audi: '#d8301a', Alpine: '#00a1e8', Cadillac: '#a9a9ad' };
const PANEL = { McLaren: '#2a2c30', Mercedes: '#23272b', 'Red Bull Racing': '#16203f', Ferrari: '#8c0f18', Williams: '#12306f', 'Racing Bulls': '#c8cfdd', 'Aston Martin': '#0c4a3d', 'Haas F1 Team': '#2b2d31', Audi: '#34373b', Alpine: '#10397d', Cadillac: '#1d1e21' };
export const panelOf = (team) => PANEL[team] || '#33363b'; // walls and cupboards
const short = (t) => t.replace(' F1 Team', '').replace(' Racing', '').toUpperCase();

// three pictures per team: 0 the sign above the doors, 1 the back wall, 2 a narrow panel with the two drivers
export function teamArt(teams) {
  const n = teams.length, W = 2048, R = 192;
  const map = canvasTexture(W, R * n, (c, w, h) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.textBaseline = 'middle'; c.textAlign = 'center'; teams.forEach((t, k) => {
      const y = k * R, col = TEAM_COLOR[t] || '#888', [suit, trim] = kitOf(t), bg = panelOf(t), pale = t === 'Racing Bulls', ink = pale ? '#16224e' : '#fff';
      c.fillStyle = '#14161a'; c.fillRect(0, y, 1024, R); c.fillStyle = col; c.fillRect(0, y + R - 20, 1024, 20); c.fillStyle = '#fff'; c.font = `700 112px ${FONT}`; c.fillText(short(t), 512, y + R * 0.47, 980);
      const x = 1024, l = 640; c.save(); c.beginPath(); c.rect(x, y, l, R); c.clip(); c.fillStyle = bg; c.fillRect(x, y, l, R); const bar = (a, b, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(x + a, y + R); c.lineTo(x + a + 120, y); c.lineTo(x + b + 120, y); c.lineTo(x + b, y + R); c.fill(); }; bar(-70, 30, col); bar(46, 66, suit === bg ? trim : suit); bar(82, 92, trim); bar(500, 640, col); c.fillStyle = ink; c.font = `700 84px ${FONT}`; c.fillText(short(t), x + 345, y + R * 0.5, 330); c.restore();
      const X = 1664, two = DRIVERS.filter((d) => d.team === t).slice(0, 2); c.fillStyle = bg; c.fillRect(X, y, 384, R); c.fillStyle = col; c.fillRect(X, y, 384, 10); c.fillRect(X + 188, y + 30, 8, R - 60); two.forEach((d, q) => { c.fillStyle = ink; c.font = `700 76px ${FONT}`; c.fillText(d.code, X + 96 + q * 192, y + R * 0.46); c.fillStyle = col; c.fillRect(X + 46 + q * 192, y + R * 0.72, 100, 8); });
    });
  }, { wrap: false });
  return { map, uv: (k, row) => { const x = [[0, 0.5], [0.5, 0.8125], [0.8125, 1]][row]; return [x[0] + 0.001, 1 - (k + 1) / n + 0.0015, x[1] - 0.001, 1 - k / n - 0.0015]; } };
}

// Eight pictures that every screen in the pits shows one of: the running order and the map are live.
const TW = 256, TH = 160;
export const tile = (k) => [(k % 4) / 4 + 0.002, 1 - (Math.floor(k / 4) + 1) / 2 + 0.004, ((k % 4) + 1) / 4 - 0.002, 1 - Math.floor(k / 4) / 2 - 0.004];
export class Screens {
  constructor(T) { this.T = T; this.map = canvasTexture(TW * 4, TH * 2, (c) => { this.c = c; }, { wrap: false }); const xs = [...T.x], ys = [...T.y]; this.x0 = Math.min(...xs); this.y0 = Math.min(...ys); this.k = Math.min((TW - 30) / (Math.max(...xs) - this.x0), (TH - 24) / (Math.max(...ys) - this.y0)); this.last = null; this.still(); this.draw([], null, 0); }
  box(k, bg = '#05080d') { const c = this.c, x = (k % 4) * TW, y = Math.floor(k / 4) * TH; c.fillStyle = bg; c.fillRect(x, y, TW, TH); return [x, y]; }
  still() {
    const c = this.c, r = (a) => (((Math.sin(a * 91.7) * 43758.5) % 1) + 1) % 1, cols = ['#36a2ff', '#35d07f', '#f2c230', '#ff4d6a'];
    for (const k of [1, 5]) { const [x, y] = this.box(k); for (let q = 0; q < 4; q++) { c.strokeStyle = '#1a222d'; c.lineWidth = 1; c.strokeRect(x + 6, y + 6 + q * 38, TW - 12, 34); c.strokeStyle = cols[(q + k) % 4]; c.lineWidth = 2; c.beginPath(); let v = 0.5; for (let i = 0; i < 80; i++) { const z = r(Math.floor(i / 9) + q * 13 + k * 31); v += (z - v) * 0.3; c[i ? 'lineTo' : 'moveTo'](x + 8 + i * 3, y + 36 + q * 38 - v * 26); } c.stroke(); } }
    { const [x, y] = this.box(3); c.font = `600 13px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#9fb0c4'; c.fillText('STRATEGY', x + 10, y + 14); const C3 = ['#e8202a', '#f5c91d', '#e8ebee']; for (let q = 0; q < 8; q++) { let a = 0; for (let s = 0; s < 3 && a < 1; s++) { const l = Math.min(1 - a, 0.2 + r(q * 5 + s) * 0.45); c.fillStyle = C3[(q + s) % 3]; c.fillRect(x + 12 + a * 230, y + 28 + q * 16, l * 230 - 2, 10); a += l; } } }
    { const [x, y] = this.box(4, '#0a1622'); for (let q = 0; q < 26; q++) { const u = x + 40 + r(q) * 180, v = y + 30 + r(q + 40) * 100, g = c.createRadialGradient(u, v, 1, u, v, 26); g.addColorStop(0, ['rgba(40,160,255,.5)', 'rgba(40,220,120,.45)', 'rgba(240,210,60,.35)'][q % 3]); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x, y, TW, TH); } c.lineWidth = 1; c.strokeStyle = 'rgba(255,255,255,.25)'; for (const q of [20, 45, 70]) { c.beginPath(); c.arc(x + 128, y + 80, q, 0, 7); c.stroke(); } }
    { const [x, y] = this.box(7); c.textAlign = 'left'; c.font = `600 15px ${FONT}`; ['RACE CONTROL', 'TRACK CLEAR', 'PIT LANE OPEN', 'WIND 2.1 m/s', 'AIR 27  TRACK 38', 'HUMIDITY 52%'].forEach((s, q) => { c.fillStyle = q === 1 ? '#35d07f' : q ? '#dfe6ee' : '#f2c230'; c.fillText(s, x + 14, y + 22 + q * 24); }); }
  }
  draw(cars, me, time) {
    const c = this.c, list = cars?.length ? cars.slice().sort((a, b) => (a.out ? 1 : 0) - (b.out ? 1 : 0) || (b.prog || 0) - (a.prog || 0)) : [], lead = list[0];
    for (const d of DRIVERS) if (list.length < 20 && !list.some((q) => q.code === d.code)) list.push({ code: d.code, team: d.team, wait: true }); const rows = list.slice(0, 22), key = rows.map((q) => q.code).join() + Math.floor(time / 1.5); if (key === this.last) return; this.last = key;
    c.textBaseline = 'middle'; for (const k of [0, 6]) { const [x, y] = this.box(k), half = 11; rows.forEach((q, i) => { const a = x + 6 + Math.floor(i / half) * 126, b = y + 10 + (i % half) * 14; c.fillStyle = TEAM_COLOR[q.team] || '#888'; c.fillRect(a, b - 5, 4, 10); c.font = `700 12px ${FONT}`; c.textAlign = 'left'; c.fillStyle = q === me ? '#ffe14a' : '#eef2f6'; c.fillText(`${i + 1} ${q.code || ''}`, a + 8, b); c.textAlign = 'right'; c.fillStyle = k ? '#b36bff' : '#9fb0c4'; c.fillText(q.out ? 'OUT' : q.car && q.car.inPit ? 'PIT' : i && q.prog != null ? `+${Math.min(99, (lead.prog - q.prog) / 62).toFixed(1)}` : i || q.wait ? '' : 'LAP', a + 116, b); }); }
    { const [x, y] = this.box(2), T = this.T, px = (v) => x + 15 + (v - this.x0) * this.k, py = (v) => y + TH - 12 - (v - this.y0) * this.k; c.strokeStyle = '#c9d3de'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < T.n; i += 6) c[i ? 'lineTo' : 'moveTo'](px(T.x[i]), py(T.y[i])); c.closePath(); c.stroke(); for (const q of cars || []) { if (q.out || !q.car) continue; c.fillStyle = TEAM_COLOR[q.team] || '#fff'; c.beginPath(); c.arc(px(q.car.x), py(q.car.y), q === me ? 5 : 3.5, 0, 7); c.fill(); } }
    this.map.needsUpdate = true;
  }
}

const STRIPE = { S: '#d81e28', M: '#e8c21c', H: '#d9dcde' }, KEYS3 = ['S', 'M', 'H'];
// Adds a person standing in frame M (turned by `yaw`), looking along +z of that frame turned by `face`.
function folk(x) {
  return (M, yaw, clip, px, pz, face, o = {}) => { const p = new THREE.Vector3(px, (o.up || 0) + 0.02, pz).applyMatrix4(M), q = { x: p.x, y: p.y, z: p.z, yaw: yaw + face, clip, team: x.team, look: CAP_SET, box: x.k, high: !!o.up, ...o }; if (o.path) { const a = new THREE.Vector3(o.path[0], 0, o.path[1]).applyMatrix4(M), b = new THREE.Vector3(o.path[2], 0, o.path[3]).applyMatrix4(M); q.path = [a.x, a.z, b.x, b.z]; } x.people.push(q); };
}

export function furnish(x) {
  const { k, team, gap, w, deep: D, room, art, wallArt, tv, M } = x, col = TEAM_COLOR[team] || '#888', [suit, trim] = kitOf(team), dark = panelOf(team), h = gap / 2, R = (a) => (((Math.sin(a * 127.1 + k * 311.7) * 43758.5453) % 1) + 1) % 1, soft = suit === '#e8ebf2' || suit === '#c9ccd0' ? '#4a5160' : suit;
  const S = (...a) => put(room.solid, M, BOX, ...a), G = (...a) => put(room.shiny, M, BOX, ...a), rod = (c, px, py, pz, d, l, rx = 0, rz = 0) => put(room.solid, M, CYL, c, px, py, pz, d, l, d, 0, rx, rz), man = folk(x), who = (clip, px, pz, face, o) => man(M, x.yaw, clip, px, pz, face, o);
  const screen = (n, px, py, pz, sx, sy, out = true, tilt = 0) => { S('#0b0c0e', px, py, pz + (out ? 0.03 : -0.03), sx + 0.06, sy + 0.06, 0.04); tv.add(M, tile(n), [px - sx / 2, py - sy / 2, pz + (out ? -0.012 : 0.012)], [px + sx / 2, py - sy / 2, pz + (out ? -0.012 : 0.012)], sy, out, tilt); }; // out: seen from the pit lane
  const tyre = (px, py, pz, kind, { along = 'z', blanket = false } = {}) => { const c = STRIPE[kind], p = blanket ? [soft, '#15161a', c] : ['#131417', '#2b2e33', c]; put(room.solid, M, TYRE, p, px, py, pz, 1, 1, 1, 0, along === 'y' ? PI / 2 : 0, 0, along === 'x' ? PI / 2 : 0); };
  const chair = (px, pz, face) => { const c = Math.cos(face), s = Math.sin(face), at = (a, b) => [px + a * c + b * s, pz - a * s + b * c]; let [a, b] = at(0, -0.42); G('#1a1b1e', a, 0.42, b, 0.44, 0.05, 0.42, 0, 0, 0, face); [a, b] = at(0, -0.64); G(col, a, 0.72, b, 0.42, 0.34, 0.04, 0, 0, 0, face); for (const u of [-0.19, 0.19]) for (const v of [-0.24, -0.62]) { [a, b] = at(u, v); rod('#8b9097', a, v < -0.5 ? 0.43 : 0.21, b, 0.025, v < -0.5 ? 0.86 : 0.42); } };
  const cupboard = (px, pz, len, face) => { // a run of drawers with a worktop; face -1 or 1: which way along x the drawers open
    G(dark, px, 0.5, pz, 0.56, 0.96, len); G('#b9bec4', px, 1.0, pz, 0.6, 0.04, len + 0.02); const n = Math.round(len / 0.75); for (let q = 0; q < n; q++) { const z = pz - len / 2 + (q + 0.5) * (len / n); for (let d = 0; d < 4; d++) S('#0c0d0f', px + face * 0.282, 0.16 + d * 0.22, z, 0.006, 0.012, len / n - 0.08); S(col, px + face * 0.283, 0.94, z, 0.006, 0.03, len / n - 0.06); }
    for (let q = 0; q < n; q++) { const z = pz - len / 2 + (q + 0.3 + R(q + px) * 0.4) * (len / n), t = Math.floor(R(q * 3 + pz + px) * 5); if (t === 0) { G(trim, px, 1.11, z, 0.3, 0.18, 0.34); G('#24262a', px, 1.215, z, 0.31, 0.03, 0.35); } else if (t === 1) { rod('#b3121a', px, 1.13, z, 0.1, 0.22); rod('#2266c8', px + 0.12, 1.11, z + 0.14, 0.08, 0.18); } else if (t === 2) { G('#17181b', px, 1.03, z, 0.28, 0.02, 0.38); S('#2c6fd6', px - face * 0.13, 1.14, z, 0.012, 0.2, 0.36, 0.5); } else if (t === 3) { rod(col, px, 1.06, z, 0.12, 0.3, PI / 2); rod('#9aa0a6', px, 1.06, z - 0.2, 0.06, 0.12, PI / 2); } }
  };
  // ceiling: long lamps, cable trays
  for (let q = -1; q <= 1; q++) for (const z of [1.5, 4.4, 7.4]) S('#ffffff', q * w, 4.14, z, w - 1.6, 0.05, 0.16, 1.5); for (const z of [2.9, 6.0]) S('#1c1e21', 0, 3.98, z, gap - 1, 0.06, 0.28);
  // back wall
  for (let q = -1; q <= 1; q++) wallArt.add(M, art.uv(k, 1), [q * w - w * 0.47, 0.6, D - 0.02], [q * w + w * 0.47, 0.6, D - 0.02], (w * 0.94) / 3.33, true);
  for (const s of [-1, 1]) {
    const X = s * w, inner = s * (w / 2 + 0.32), outer = s * (h - 0.6), L0 = 2.5, L1 = D - 0.3, len = L1 - L0;
    // the partition towards the engineers, cupboards on both sides of the car
    G(dark, s * (w / 2), 1.3, (L0 + L1) / 2, 0.08, 2.6, len); G(col, s * (w / 2), 2.62, (L0 + L1) / 2, 0.09, 0.04, len); cupboard(inner, (L0 + L1) / 2, len, s); cupboard(outer, 6.7, 3.6, -s);
    // a frame of lamps over the car, with two screens for the driver and crew
    const top = 3.05, hw = 1.35; for (const e of [-1, 1]) { G('#202327', X + e * hw, top, 3.9, 0.1, 0.12, 5.2); S('#ffffff', X + e * hw, top - 0.07, 3.9, 0.07, 0.02, 5.0, 1.7); rod('#33373c', X + e * hw, 3.6, 1.7, 0.03, 1.1); rod('#33373c', X + e * hw, 3.6, 6.1, 0.03, 1.1); } for (const z of [1.3, 6.5]) { G(soft, X, top, z, hw * 2 + 0.1, 0.16, 0.1); G(col, X, top - 0.06, z, hw * 2, 0.03, 0.11); }
    screen(s > 0 ? 0 : 6, X - 0.62, 2.62, 6.45, 1.1, 0.66); screen(s > 0 ? 1 : 5, X + 0.62, 2.62, 6.45, 1.1, 0.66);
    // painted bay
    for (const e of [-1, 1]) G(col, X + e * 1.35, 0.013, 3.7, 0.06, 0.008, 6); G(col, X, 0.013, 6.7, 2.76, 0.008, 0.06);
    // blanketed tyres on a rack along the outer wall, a stack of old ones by the door
    const rx = s * (h - 0.64); for (const y of [0.08, 0.86]) { for (const e of [-0.2, 0.2]) rod('#8b9097', rx + e, y, 3.1, 0.035, 3.2, PI / 2); for (let q = 0; q < 4; q++) tyre(rx, y + 0.375, 1.85 + q * 0.79, KEYS3[(q + k + (y > 0.5 ? 1 : 0)) % 3], { along: 'x', blanket: true }); } for (const z of [1.5, 4.65]) for (const e of [-0.22, 0.22]) rod('#8b9097', rx + e, 0.8, z, 0.04, 1.6); G(soft, rx, 1.66, 3.1, 0.5, 0.06, 3.3); for (let q = 0; q < 4; q++) S('#1a1b1e', rx - s * 0.24, 1.1, 1.85 + q * 0.79, 0.02, 0.9, 0.03);
    const sx = X - s * (w / 2 - 1.15); for (let q = 0; q < 4; q++) tyre(sx, 0.16 + q * 0.31, 1.5, KEYS3[(k + (s > 0 ? 1 : 0)) % 3], { along: 'y' });
    // the starter on its trolley
    G(col, X + s * 1.75, 0.34, 5.6, 0.5, 0.5, 0.36); rod('#b0b5bb', X + s * 1.75, 0.34, 5.36, 0.4, 0.06, PI / 2); for (const e of [-0.2, 0.2]) rod('#15161a', X + s * 1.75 + e, 0.07, 5.6, 0.14, 0.05, 0, PI / 2);
    if (s > 0) wallArt.add(M, art.uv(k, 2), [w / 2 - 0.05, 1.25, L0 + 2.7], [w / 2 - 0.05, 1.25, L0 + 0.2], 1.2, true); else wallArt.add(M, art.uv(k, 2), [-w / 2 + 0.05, 1.25, L0 + 0.2], [-w / 2 + 0.05, 1.25, L0 + 2.7], 1.2, true);
    // people around the car
    who('work', s * (w / 2 + 1.12), 4.2 + R(s + 2) * 2.4, (-s * PI) / 2, { look: R(s + 3) > 0.5 ? CAP_SET : SET }); who('idle', X - s * (1.6 + R(s + 4) * 0.5), 0.75, PI + (R(s + 5) - 0.5), { look: R(s + 6) > 0.4 ? CAP_SET : CAP, shirt: R(s + 7) > 0.5 }); who('crouch', outer - s * 1.15, 2.3 + R(s + 8) * 1.6, (s * PI) / 2, { look: R(s + 9) > 0.5 ? SET : CAP }); who('work', outer - s * 0.82, 6.1 + R(s + 10) * 1.2, (s * PI) / 2, { look: CAP_SET });
  }
  who('talk', -w + 0.5, 7.35, 1.2, { shirt: true }); who('talk', -w + 1.35, 7.5, -1.7, { look: SET }); who(R(20) > 0.5 ? 'talk' : 'idle', w - 0.4, 7.4, PI + 0.4, { shirt: true, look: SET });
  // the engineers in the middle: a desk across the room, screens in front of them, the wall of pictures behind
  const dw = w - 2.2, n = dw > 6.2 ? 5 : 4; G(dark, 0, 0.36, 5.3, dw, 0.72, 0.06); G(col, 0, 0.66, 5.265, dw, 0.05, 0.02); G('#c9cdd2', 0, 0.74, 5.65, dw + 0.1, 0.04, 0.85); wallArt.add(M, art.uv(k, 1), [-1.0, 0.03, 5.262], [1.0, 0.03, 5.262], 0.6, true);
  for (let q = 0; q < n; q++) { const px = (q - (n - 1) / 2) * (dw / n); for (const e of [-0.28, 0.28]) { screen((q * 3 + (e > 0 ? 1 : 0) + k) % 8, px + e, 1.05, 5.5, 0.52, 0.33, false); G('#17181b', px + e, 1.05, 5.44, 0.5, 0.3, 0.02); } rod('#17181b', px, 0.82, 5.5, 0.05, 0.16); G('#17181b', px, 0.77, 5.82, 0.42, 0.02, 0.15); chair(px, 6.1, PI); who('desk', px, 6.1, PI, { look: R(q + 30) > 0.35 ? SET : CAP_SET, shirt: true }); }
  for (let q = 0; q < 3; q++) screen([2, 0, 4][q], (q - 1) * Math.min(1.9, dw / 3), 3.3, D - 0.1, Math.min(1.75, dw / 3 - 0.15), 1.05);
  // in front of them: the crew waiting for the call, helmets on, and a spare nose on its stand
  const nx = -(w / 2 - 1.75), N = (c, px, py, pz, sx, sy, sz, rx = 0, rz = 0) => G(c, nx + px, py, pz, sx, sy, sz, 0, rx, rz); put(room.shiny, M, CONE, col, nx, 1.0, 2.35, 0.5, 1.25, 0.34, 0, -PI / 2 - 0.05); N(suit, 0, 1.05, 2.9, 0.42, 0.34, 0.3); for (let q = 0; q < 3; q++) N(['#101113', '#1b1d20', col][q], 0, 0.84 + q * 0.055, 1.66 + q * 0.14, 1.86, 0.018, 0.2, 0.22 + q * 0.12); for (const e of [-1, 1]) { N(suit, e * 0.94, 0.93, 1.82, 0.02, 0.24, 0.5); rod('#8b9097', nx + e * 0.3, 0.42, 2.2, 0.03, 0.84); } N('#8b9097', 0, 0.06, 2.2, 0.8, 0.04, 0.9);
  const seats = w > 8.5 ? 4 : 3; for (let q = 0; q < seats; q++) { const px = w / 2 - 1.15 - q * 0.72; chair(px, 2.25, PI); who(R(q + 50) > 0.5 ? 'sit' : 'rest', px, 2.25, PI + (R(q + 51) - 0.5) * 0.4, { look: HELMET, crew: true }); }
  who('walk', 0, 0, 0, { path: [-w / 2 + 1, 3.9, w / 2 - 1, 3.75], look: CAP_SET, shirt: R(60) > 0.5 });
  // outside by the pillars, clear of the cars: extinguisher, wheel guns on their trolley, gas bottles
  for (const s of [-1, 1]) { const px = (s * w) / 2; rod('#b3121a', px - 0.22, 0.32, -0.3, 0.17, 0.6); rod('#15161a', px - 0.22, 0.66, -0.3, 0.06, 0.1); G(soft, px + 0.15, 0.45, -0.38, 0.36, 0.86, 0.34); G(col, px + 0.15, 0.89, -0.38, 0.38, 0.03, 0.36); for (const e of [-0.08, 0.1]) { rod('#9aa0a6', px + 0.15 + e, 0.97, -0.38, 0.06, 0.24, PI / 2); rod('#0f1012', px + 0.15 + e, 0.93, -0.28, 0.035, 0.14); } } for (let e = 0; e < 3; e++) rod(e < 2 ? '#1f7a3a' : '#26292d', -h + 1.05 + e * 0.22, 0.62, 0.62, 0.19, 1.24);
  if (k % 4 === 1) { who('idle', -w / 2 - 0.9, -0.75, PI + 0.5, { team: 'press', look: CAP, shirt: true }); who('talk', -w / 2 - 1.6, -0.6, 1.4, { team: 'press', look: BARE, shirt: true }); } if (k % 3 === 0) who('idle', w / 2 + 0.95, -0.6, PI - 0.3, { team: 'marshal', look: CAP });
}

// The stand on the pit wall: six seats looking over the track. In this frame +z points into the pit lane and the wall's face is at z = -0.28.
export function perch(x) {
  const { k, team, gap, room, art, wallArt, tv, W } = x, col = TEAM_COLOR[team] || '#888', [suit] = kitOf(team), dark = panelOf(team), S = (...a) => put(room.solid, W, BOX, ...a), G = (...a) => put(room.shiny, W, BOX, ...a), rod = (c, px, py, pz, d, l, rx = 0, rz = 0) => put(room.solid, W, CYL, c, px, py, pz, d, l, d, 0, rx, rz), man = folk(x), who = (clip, px, pz, face, o) => man(W, x.wallYaw, clip, px, pz, face, o), up = 0.42, n = 6, sp = 1.02, L = n * sp + 0.5, R = (a) => (((Math.sin(a * 57.1 + k * 91.7) * 43758.5453) % 1) + 1) % 1;
  G(dark, 0, up / 2, -0.06, L, up, 0.42); G(col, 0, up - 0.03, 0.156, L, 0.05, 0.015); G('#24272b', 0, 1.13, -0.28, L, 0.05, 0.72); G(col, 0, 1.13, 0.083, L, 0.05, 0.012); G(dark, 0, 1.45, -0.63, L, 0.6, 0.04); wallArt.add(W, art.uv(k, 0), [2.6, 1.17, -0.655], [-2.6, 1.17, -0.655], 0.56);
  for (const s of [-1, 0, 1]) G('#202327', (s * L) / 2, 2.0, -0.55, 0.1, 1.8, 0.1); for (const s of [-1, 1]) { G(dark, (s * L) / 2, 1.85, -0.28, 0.04, 1.4, 0.6); G(col, (s * L) / 2, 2.5, -0.1, 0.05, 0.04, 0.95); }
  G('#1b1d20', 0, 2.95, 0.07, L + 0.5, 0.14, 1.26); G(suit, 0, 3.03, 0.07, L + 0.5, 0.03, 1.27); G('#5b5f64', 0, 2.87, 0.07, L + 0.3, 0.03, 1.1); G(dark, 0, 3.0, 0.71, L + 0.5, 0.36, 0.04); wallArt.add(W, art.uv(k, 0), [-1.0, 2.83, 0.735], [1.0, 2.83, 0.735], 0.34); S('#ffffff', 0, 2.845, 0.1, L - 0.4, 0.02, 0.1, 1.1); rod('#c9cdd2', -L / 2 + 0.4, 3.6, -0.4, 0.04, 1.2); rod('#c9cdd2', L / 2 - 0.5, 3.45, -0.4, 0.03, 0.9); G('#e9ebee', L / 2 - 1.1, 3.14, -0.3, 0.5, 0.24, 0.4);
  for (let q = 0; q < n; q++) {
    const px = (q - (n - 1) / 2) * sp; for (const e of [-0.25, 0.25]) { S('#0b0c0e', px + e, 1.45, -0.5, 0.49, 0.34, 0.04, 0, -0.12); tv.add(W, tile((q * 2 + (e > 0 ? 1 : 0) + k) % 8), [px + e - 0.225, 1.3, -0.455], [px + e + 0.225, 1.3, -0.455], 0.3, false, -0.036); } S('#0b0c0e', px, 2.1, -0.52, 0.82, 0.46, 0.04, 0, 0.12); tv.add(W, tile([0, 2, 6, 4, 1, 3][(q + k) % 6]), [px - 0.38, 1.9, -0.515], [px + 0.38, 1.9, -0.515], 0.4, false, 0.048);
    G('#17181b', px, up + 0.4, 0.42, 0.4, 0.06, 0.36); G('#1b1c1f', px, up + 0.66, 0.6, 0.34, 0.24, 0.05); G(col, px, up + 0.77, 0.6, 0.35, 0.02, 0.055); rod('#5d6268', px, up / 2 + 0.2, 0.42, 0.07, up + 0.36); G('#2a2d31', px, 0.02, 0.42, 0.36, 0.03, 0.3); who(R(q) > 0.25 ? 'desk' : 'rest', px, 0.02, PI + (R(q + 9) - 0.5) * 0.25, { up, look: R(q + 3) > 0.45 ? SET : CAP_SET, shirt: true }); S('#17181b', px, 1.165, -0.12, 0.36, 0.015, 0.14);
  }
  // beside it: the pit board, and every few teams a marshal with a flag and an extinguisher
  const bx = L / 2 + 0.75; G('#0d0e10', bx + 0.1, 1.55, -0.42, 0.62, 0.95, 0.04); for (let q = 0; q < 3; q++) G(q ? '#f2d21c' : col, bx + 0.1, 1.86 - q * 0.28, -0.445, 0.44, 0.16, 0.012); who('idle', bx + 0.05, 0.1, PI, { look: CAP_SET });
  if (k % 2 === 0 && gap > 20) { const m = -gap / 2; who(k % 4 ? 'idle' : 'talk', m, 0.1, k % 4 ? PI : 2.2, { team: 'marshal', look: CAP }); rod('#b3121a', m + 0.55, 0.32, -0.12, 0.18, 0.62); rod('#d9dcde', m - 0.45, 1.35, -0.2, 0.025, 1.1, 0.12); S('#f2d21c', m - 0.45, 1.78, -0.38, 0.02, 0.34, 0.36); }
}
