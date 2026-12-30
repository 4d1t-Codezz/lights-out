// A city after dark: hotel fronts washed with coloured light, neon tubes, LED screens and lit names. By day the same walls are plain plaster and glass.
import * as THREE from 'three';
import { NOISE, canvasTexture, flooded, geometry, patch, rng } from './util.js';

const FONT = '"Titillium Web", system-ui', r = rng(1931);

/** Walls of many buildings in one mesh. uv is metres along the wall and metres above the ground; every other choice travels with the corners. */
export class Fronts {
  constructor() { this.q = { p: [], uv: [], c: [], g: [], a: [], t: [] }; }
  /** ring: corners counter-clockwise. look: wall and glow colours, bay (metres per window), glass 0 or 1, lit (share of rooms), strip (metres between lines of light, 0 for none), crown (light round the top), shops (a bright ground floor). */
  add(ring, z, low, top, look, seed) {
    const c = new THREE.Color(look.wall), g = new THREE.Color(look.glow).multiplyScalar(look.wash ?? 1), { q } = this; let run = 0;
    ring.forEach(([ax, ay], i) => { const [bx, by] = ring[(i + 1) % ring.length], l = Math.hypot(bx - ax, by - ay); if (l < 0.05) return; for (const [x, y, h, u] of [[ax, ay, low, run], [bx, by, low, run + l], [bx, by, top, run + l], [ax, ay, low, run], [bx, by, top, run + l], [ax, ay, top, run]]) { q.p.push(x, h, -y); q.uv.push(u, h - z); q.c.push(c.r, c.g, c.b); q.g.push(g.r, g.g, g.b); q.a.push(look.bay ?? 3.6, look.glass ?? 0, look.lit ?? 0.35, seed % 97); q.t.push(top - z, look.crown ?? 0, look.strip ?? 0, look.shops ?? 0); } run += l; });
  }
  mesh(mat) { const { q } = this, m = new THREE.Mesh(geometry(q.p, null, { uv: [q.uv, 2], color: [q.c, 3], aGlow: [q.g, 3], aLook: [q.a, 4], aTop: [q.t, 4] }), mat); m.castShadow = m.receiveShadow = true; return m; }
}

/** The walls themselves: windows with rooms behind them, light thrown up from the ground, lines of light, a glowing top and shop fronts. */
export function frontMaterial(flood) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, emissive: 0xffffff, emissiveIntensity: 0, side: THREE.DoubleSide });
  patch(m, 'front', {
    vertHead: 'attribute vec3 aGlow; attribute vec4 aLook, aTop; varying vec2 vAt; varying vec3 vGlow; varying vec4 vLook, vTop;', vert: { begin_vertex: '@\nvAt = uv; vGlow = aGlow; vLook = aLook; vTop = aTop;' },
    fragHead: `varying vec2 vAt; varying vec3 vGlow; varying vec4 vLook, vTop; ${NOISE}
      float band(float x, float a, float b, float w) { return smoothstep(a - w, a + w, x) - smoothstep(b - w, b + w, x); }`,
    frag: { color_fragment: `@
      vec2 g = vAt / vec2(vLook.x, 3.3), id = floor(g), f = fract(g), w = max(fwidth(g), vec2(1e-4)); float far_ = smoothstep(0.35, 1.1, max(w.x, w.y)), glass_ = vLook.y, shop = vTop.w * (1.0 - step(5.0, vAt.y)), up = vAt.y / vTop.x;
      vec4 e = mix(vec4(0.27, 0.73, 0.2, 0.84), vec4(0.03, 0.97, 0.05, 0.9), glass_); float ledge = vTop.w * step(5.0, vAt.y); // a casino's upper walls are plain panels with ledges, not rooms
      float pane = mix(band(f.x, e.x, e.y, w.x * 0.6) * band(f.y, e.z, e.w, w.y * 0.6), (e.y - e.x) * (e.w - e.z), far_) * (1.0 - smoothstep(vTop.x - 2.6, vTop.x - 2.0, vAt.y)) * (1.0 - vTop.w);
      float stain = 0.86 + 0.2 * nNoise(vAt * vec2(0.09, 0.05) + vLook.w) + 0.08 * nNoise(vAt * vec2(1.3, 0.12)), line_ = 1.0 - 0.18 * (1.0 - far_) * (1.0 - band(f.y, 0.02, 1.0, w.y)) - 0.3 * ledge * (1.0 - far_) * (1.0 - band(fract(vAt.x / 2.4), 0.02, 0.98, w.x));
      vec3 wall = diffuseColor.rgb * stain * line_; diffuseColor.rgb = mix(wall, mix(vec3(0.05, 0.06, 0.075), diffuseColor.rgb * 0.35, 0.35 + 0.3 * glass_) * (1.0 - 0.6 * (1.0 - far_) * band(f.x, 0.485, 0.515, w.x)), pane);`,
    roughnessmap_fragment: 'float roughnessFactor = mix(roughness, 0.14, pane);',
    emissivemap_fragment: `{
      float a = nHash(id + vLook.w * 7.1), b = nHash(id * 1.7 + 3.3 + vLook.w), on = step(1.0 - vLook.z, a), floorOn = step(0.93, nHash(vec2(id.y, vLook.w))); on = max(on, floorOn * 0.7);
      vec3 room = mix(vec3(1.0, 0.63, 0.3), vec3(0.74, 0.86, 1.0), step(0.72, b)) * (0.22 + 0.78 * b * b) * (1.0 - 0.65 * step(0.6, fract(b * 13.0)) * step(0.45, f.y)); // some curtains are drawn half way
      room *= mix((0.3 + 0.85 * f.y * f.y + 0.5 * band(f.y, 0.78, 0.86, w.y)) * (0.55 + 0.75 * nNoise(vec2(f.x * 5.0 + a * 40.0, f.y * 3.0 + b * 17.0))), 1.0, clamp(far_ * 1.5, 0.0, 1.0)); // a ceiling lamp, furniture in the way
      vec3 rooms = mix(room * on, vec3(0.92, 0.66, 0.42) * vLook.z * 0.42, far_ * 0.75) * pane * 0.62;
      float beam = mix(0.3 + 1.25 * pow(max(0.001, 0.5 + 0.5 * cos(vAt.x * 6.2832 / (vLook.x * 2.0))), 2.6), 1.0, smoothstep(1.0, 30.0, vAt.y)) * (0.85 + 0.3 * nNoise(vAt * 0.11 + vLook.w)), wash = 0.72 * exp(-max(0.0, vAt.y - 5.0 * vTop.w) / 7.0) + 0.4 * exp(-vAt.y / 80.0) + 0.06; // lamps in the ground, one to every third window
      float crown = vTop.y * smoothstep(vTop.x - 7.0, vTop.x - 0.6, vAt.y); vec3 lit = mix(vGlow, vec3(dot(vGlow, vec3(0.4))) * vec3(1.0, 0.84, 0.66), 0.22) * (0.25 + 0.75 * vColor.rgb) * (wash * beam * (1.0 - 0.86 * pane) + 1.5 * crown * (1.0 - 0.6 * pane));
      if (ledge > 0.0) { float q = (vAt.y - 5.0) / 5.4, px = fwidth(q) * 5.4; lit += vGlow * 1.7 * clamp(0.14 / max(px, 0.14), 0.0, 1.0) * (1.0 - smoothstep(0.07, 0.07 + max(px, 0.05), abs(fract(q + 0.5) - 0.5) * 5.4)); }
      if (vTop.z > 0.0) { float q = vAt.x / vTop.z, d = abs(fract(q) - 0.5) * vTop.z, px = fwidth(q) * vTop.z; lit += vGlow * 2.4 * clamp(0.32 / max(px, 0.32), 0.0, 1.0) * (1.0 - smoothstep(0.16, 0.16 + max(px, 0.08), d)) * step(6.0, vAt.y); }
      if (shop > 0.0) { float k = floor(vAt.x / 6.4), u = fract(vAt.x / 6.4), n = nHash(vec2(k, vLook.w)); vec3 inside_ = mix(vec3(1.0, 0.74, 0.46), n > 0.75 ? vec3(0.5, 0.75, 1.0) : n > 0.6 ? vec3(1.0, 0.42, 0.62) : vec3(1.0, 0.84, 0.66), 0.7); lit += inside_ * (0.25 + 0.75 * nHash(vec2(k, 4.0))) * band(u, 0.07, 0.93, 0.012) * band(vAt.y, 0.5, 3.7, 0.05) * (0.45 + 0.55 * smoothstep(0.4, 3.6, vAt.y)) * (0.7 + 0.5 * nNoise(vAt * vec2(1.6, 1.1))); }
      totalEmissiveRadiance *= rooms + lit; }` } });
  return flooded(m, flood, 0.12);
}

/** Anything that gives off its own colour: tubes of neon, and steel or plaster washed evenly with light. */
export const glowing = (more = {}) => patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: 0xffffff, emissiveIntensity: 0, side: THREE.DoubleSide, ...more }), 'glowing', { frag: { emissivemap_fragment: 'totalEmissiveRadiance *= vColor.rgb;' } });

// ---------- pictures on LED screens: 32 of them, invented shows and race posters
const COLS = 4, ROWS = 8, PW = 512, PH = 256;
const POSTERS = [['LAS VEGAS', 'GRAND PRIX', '#0c0c12', '#ff2438', 'stripes'], ['LIVE', 'TONIGHT', '#3a0a5e', '#ff4fd8', 'rays'], ['JACKPOT', '$1,204,377', '#5e0a12', '#ffd23f', 'rays'], ['FORMULA 1', 'SATURDAY 10 PM', '#e10600', '#ffffff', 'car'], ['MAGIC', 'NIGHTLY 8:30', '#06214f', '#6fe3ff', 'stars'], ['STEAKHOUSE', 'OPEN LATE', '#24100a', '#ff9a3c', 'plain'], ['POKER ROOM', '24 HOURS', '#0b3d25', '#f3f0e2', 'suits'], ['SUMMER POOL', 'PARTY', '#00a6b8', '#fff36b', 'sun'],
  ['COMEDY', 'EVERY NIGHT', '#ffb400', '#20120a', 'rays'], ['RACE WEEK', 'NOVEMBER', '#101018', '#f5f5f5', 'check'], ['COCKTAILS', 'ROOFTOP', '#3d0b3a', '#ff7ab8', 'sun'], ['SLOTS', 'LOOSEST IN TOWN', '#1a0b63', '#ffe14a', 'suits'], ['ACROBATS', 'NEW SHOW', '#0a4a63', '#ffd9a0', 'stars'], ['BUFFET', 'ALL YOU CAN EAT', '#b3121c', '#fff4d6', 'plain'], ['LIGHTS OUT', 'AND AWAY WE GO', '#07070b', '#ff1f2f', 'lights'], ['SHOWROOM', 'RESIDENCY', '#1b1b3a', '#c9b6ff', 'rays'],
  ['BOXING', 'MAIN EVENT', '#111111', '#ffcf3a', 'stripes'], ['NIGHTCLUB', 'DOORS 10:30', '#120024', '#38f0ff', 'stripes'], ['WEDDINGS', 'NO WAITING', '#ff5f92', '#ffffff', 'sun'], ['PIT STOP BAR', 'HAPPY HOUR', '#0d2b1c', '#8dff9e', 'check'], ['SEAFOOD', 'FRESH DAILY', '#073b6b', '#e8f8ff', 'plain'], ['BIG WHEEL', 'RIDE THE NIGHT', '#2b0a55', '#ff8de1', 'wheel'], ['VIVA', 'LAS VEGAS', '#0a0a12', '#ffd76a', 'stars'], ['TURN 14', 'WATCH IT LIVE', '#c40d1a', '#ffffff', 'car'],
  ['SPEAKEASY', 'KNOCK TWICE', '#1d120a', '#e2b36a', 'plain'], ['CIRCUS', 'UNDER THE TOP', '#c2185b', '#ffe57a', 'rays'], ['ROOMS', 'FROM $49', '#0b2a6b', '#ffffff', 'plain'], ['DINER', 'BREAKFAST ALL DAY', '#0a6a6a', '#ffd1dc', 'check'], ['SPORTS BOOK', 'PLACE YOUR SEAT', '#122212', '#9cff57', 'lights'], ['STARGAZER', 'WORLD TOUR', '#220a3d', '#ffffff', 'stars'], ['SPA', 'SLOW DOWN', '#3c6e5e', '#f4ffe9', 'sun'], ['ROULETTE', 'RED OR BLACK', '#7a0710', '#ffffff', 'wheel']];
function posters() {
  return canvasTexture(COLS * PW, ROWS * PH, (c) => POSTERS.forEach(([a, b, bg, fg, art], n) => {
    c.save(); c.beginPath(); c.rect((n % COLS) * PW, Math.floor(n / COLS) * PH, PW, PH); c.clip(); c.translate((n % COLS) * PW, Math.floor(n / COLS) * PH); const g = c.createLinearGradient(0, 0, n % 2 ? PW : 0, PH); g.addColorStop(0, bg); g.addColorStop(1, '#' + new THREE.Color(bg).lerp(new THREE.Color(fg), 0.3).getHexString()); c.fillStyle = g; c.fillRect(0, 0, PW, PH); c.globalAlpha = 0.28; c.fillStyle = c.strokeStyle = fg;
    if (art === 'rays') for (let k = 0; k < 12; k++) { const q = (k * Math.PI) / 6; c.beginPath(); c.moveTo(PW / 2, PH * 0.6); c.lineTo(PW / 2 + 600 * Math.cos(q), PH * 0.6 + 600 * Math.sin(q)); c.lineTo(PW / 2 + 600 * Math.cos(q + 0.25), PH * 0.6 + 600 * Math.sin(q + 0.25)); c.fill(); }
    if (art === 'stripes') for (let k = -4; k < 12; k++) { c.beginPath(); c.moveTo(k * 70, PH); c.lineTo(k * 70 + 130, 0); c.lineTo(k * 70 + 160, 0); c.lineTo(k * 70 + 30, PH); c.fill(); }
    if (art === 'stars') for (let k = 0; k < 60; k++) { c.beginPath(); c.arc(r() * PW, r() * PH, 1 + 5 * r() ** 3, 0, 7); c.fill(); }
    if (art === 'sun') for (let k = 5; k > 0; k--) { c.beginPath(); c.arc(PW * 0.76, PH * 0.75, k * 42, 0, 7); c.fill(); }
    if (art === 'check') for (let k = 0; k < 16; k++) for (let q = 0; q < 2; q++) if ((k + q) % 2) { c.fillRect(k * 32, q * 32, 32, 32); c.fillRect(k * 32, PH - 64 + q * 32, 32, 32); }
    if (art === 'lights') { c.globalAlpha = 0.9; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(76 + k * 90, 46, 24, 0, 7); c.fill(); } }
    if (art === 'wheel') { c.lineWidth = 9; c.beginPath(); c.arc(PW * 0.8, PH * 0.52, 92, 0, 7); c.stroke(); for (let k = 0; k < 14; k++) { const q = (k * Math.PI) / 7; c.lineWidth = 3; c.beginPath(); c.moveTo(PW * 0.8, PH * 0.52); c.lineTo(PW * 0.8 + 92 * Math.cos(q), PH * 0.52 + 92 * Math.sin(q)); c.stroke(); } }
    if (art === 'suits') { c.font = '120px system-ui'; c.textAlign = 'center'; [...'♠♥♣♦'].forEach((q, k) => c.fillText(q, 64 + k * 128, k % 2 ? 240 : 108)); }
    if (art === 'car') { c.beginPath(); c.moveTo(40, 214); c.lineTo(150, 196); c.lineTo(230, 168); c.lineTo(300, 160); c.lineTo(420, 190); c.lineTo(480, 176); c.lineTo(480, 224); c.lineTo(40, 224); c.fill(); for (const q of [120, 410]) { c.beginPath(); c.arc(q, 216, 28, 0, 7); c.fill(); } }
    c.globalAlpha = 1; c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 ${art === 'lights' ? 74 : 92}px ${FONT}`; c.fillText(a, PW / 2, art === 'lights' ? 124 : 104, PW - 50); c.font = `600 40px ${FONT}`; c.fillText(b, PW / 2, 190, PW - 90); c.restore();
  }), { wrap: false });
}
/** Screens that change their picture every few seconds. add(corners from the lower left, counter-clockwise from the front, first picture). */
export class Screens {
  constructor(time) {
    this.p = []; this.u = []; this.k = []; this.mat = patch(new THREE.MeshStandardMaterial({ color: 0x08080a, roughness: 0.4, emissive: 0xffffff, emissiveMap: posters(), emissiveIntensity: 0.6, side: THREE.DoubleSide }), 'screens', { uniforms: { uShow: time }, vertHead: 'attribute vec2 aShow; varying vec2 vShow; varying vec2 vCell;', vert: { begin_vertex: '@\nvShow = aShow; vCell = uv;' }, fragHead: 'varying vec2 vShow, vCell; uniform float uShow;',
      frag: { emissivemap_fragment: `{ float t = uShow / 9.0 + vShow.y, n = mod(vShow.x + 5.0 * floor(t), ${COLS * ROWS}.0), cut = smoothstep(0.0, 0.05, fract(t)); vec2 q = clamp(vCell, 0.004, 0.996); vec2 at = (vec2(mod(n, ${COLS}.0), ${ROWS - 1}.0 - floor(n / ${COLS}.0)) + q) / vec2(${COLS}.0, ${ROWS}.0), dx = dFdx(q) / vec2(${COLS}.0, ${ROWS}.0), dy = dFdy(q) / vec2(${COLS}.0, ${ROWS}.0); totalEmissiveRadiance *= textureGrad(emissiveMap, at, dx, dy).rgb * cut * (0.94 + 0.06 * sin(vCell.y * 40.0 - uShow * 3.0)); }` } });
  }
  add([a, b, c, d], first) { for (const [v, x, y] of [[a, 0, 0], [b, 1, 0], [c, 1, 1], [a, 0, 0], [c, 1, 1], [d, 0, 1]]) { this.p.push(v.x, v.y, v.z); this.u.push(x, y); this.k.push(first % 32, (first * 0.37) % 1); } }
  mesh() { return new THREE.Mesh(geometry(this.p, null, { uv: [this.u, 2], aShow: [this.k, 2] }), this.mat); }
}

/** Names in lit letters. add(name, colour, a point F.at gives, width along the wall, height of the letters, foot of the letters). */
export class Names {
  constructor(list) {
    this.list = list; this.p = []; this.u = []; this.wide = {}; const R = 128, rows = Math.ceil(list.length / 2), W = 2048;
    this.map = canvasTexture(W, rows * R, (c) => { c.textBaseline = 'middle'; list.forEach(([name, colour, font], n) => { const x = (n % 2) * (W / 2), y = (Math.floor(n / 2) + 0.54) * R; c.font = `${font || `800 96px ${FONT}`}`; const w = Math.min(W / 2 - 40, c.measureText(name).width); this.wide[name] = { x: x + 16, w: w + 8, n }; c.shadowColor = colour; c.shadowBlur = 14; c.fillStyle = colour; c.fillText(name, x + 20, y, w); c.shadowBlur = 0; c.globalAlpha = 0.55; c.fillStyle = '#ffffff'; c.fillText(name, x + 20, y, w); c.globalAlpha = 1; }); }, { wrap: false }); this.rows = rows;
    this.mat = new THREE.MeshBasicMaterial({ map: this.map, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  }
  /** Centred on s, o metres in front of the wall. Returns how wide it came out. */
  add(name, F, s, o, foot, tall, most = 1e9) {
    const q = this.wide[name], k = Math.min(tall, (most * 100) / q.w) / 100, w = q.w * k, h = 128 * k, u0 = q.x / 2048, u1 = (q.x + q.w) / 2048, row = Math.floor(q.n / 2), v1 = 1 - row / this.rows, v0 = v1 - 1 / this.rows;
    for (const [x, y, u, v] of [[-1, 0, u0, v0], [1, 0, u1, v0], [1, 1, u1, v1], [-1, 0, u0, v0], [1, 1, u1, v1], [-1, 1, u0, v1]]) { const at = F.at(s + (x * w) / 2, o, foot + y * h); this.p.push(at.x, at.y, at.z); this.u.push(u, v); } return w;
  }
  mesh() { return new THREE.Mesh(geometry(this.p, null, { uv: [this.u, 2] }), this.mat); }
}

// ---------- LED strips on the inside of the track walls, and the lamps' glare
const BAND = { long: 24, foot: 0.14, top: 0.98 }; // m: one repeat of a strip's picture, its lower and its upper edge on the wall
/** What runs on the strips, a row each: colour, letters, darker shapes, words. Plain words, no logos. */
const BANDS = [['#b80d14', '#ffe9e6', '#4a0509', ['TEQUILA', 'LAS VEGAS GP']], ['#0c9a34', '#d8ffe0', '#064d1b', ['HEINEKEN', '0.0']], ['#2f6bff', '#f2f8ff', '#0d2f9c', ['LAS VEGAS', 'STRIP CIRCUIT']], ['#d8145f', '#fff0f6', '#7a0a38', ['T-MOBILE', 'TURN 6']]];
export class LedBands {
  constructor() {
    this.p = []; this.u = []; this.c = []; const map = canvasTexture(2048, 512, (c, w, h) => { const H = h / BANDS.length; c.textAlign = 'center'; c.textBaseline = 'middle'; BANDS.forEach(([bg, fg, dark, words], k) => { const y = k * H; c.fillStyle = bg; c.fillRect(0, y, w, H); c.fillStyle = dark; for (const [x, l] of [[0.44, 0.13], [0.93, 0.07]]) { c.beginPath(); c.moveTo(x * w, y); c.lineTo((x + l) * w, y); c.lineTo((x + l) * w - 60, y + H); c.lineTo(x * w - 60, y + H); c.fill(); } c.fillStyle = fg; c.font = `900 ${H * 0.74}px ${FONT}`; c.fillText(words[0], w * 0.21, y + H * 0.54, w * 0.36); c.font = `700 ${H * 0.56}px ${FONT}`; c.fillText(words[1], w * 0.73, y + H * 0.54, w * 0.28); }); });
    this.mat = new THREE.MeshStandardMaterial({ color: 0x0b0b0d, roughness: 0.35, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.6, vertexColors: true, side: THREE.DoubleSide }); patch(this.mat, 'ledband', { frag: { emissivemap_fragment: '@\ntotalEmissiveRadiance *= vColor.rgb;' } });
  }
  /** One piece of strip from a to b (east, north, height of the ground), as seen from the track with a on the left. at: metres along the strip, row: which picture, level: how bright this panel is beside the others. */
  add(a, b, at, row, level) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u0 = at / BAND.long, u1 = (at + l) / BAND.long, v1 = 1 - (row + 0.03) / BANDS.length, v0 = 1 - (row + 0.97) / BANDS.length; for (const [q, h, u, v] of [[a, BAND.foot, u0, v0], [b, BAND.foot, u1, v0], [b, BAND.top, u1, v1], [a, BAND.foot, u0, v0], [b, BAND.top, u1, v1], [a, BAND.top, u0, v1]]) { this.p.push(q[0], q[2] + h, -q[1]); this.u.push(u, v); this.c.push(level, level, level); } }
  mesh() { const m = new THREE.Mesh(geometry(this.p, null, { uv: [this.u, 2], color: [this.c, 3] }), this.mat); m.name = 'ledbands'; return m; }
}
/** The glare round a lamp: a small burnt-out core with a soft edge, only for those the lamp points at. Seen from behind, a lamp is dark. */
export class Glare {
  constructor() { this.p = []; this.a = []; this.e = []; this.i = []; }
  add(at, aim) { const b = this.p.length / 3; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { this.p.push(at.x, at.y, at.z); this.a.push(aim.x, aim.y, aim.z); this.e.push(x, y); } this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  mesh() {
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uN: { value: 0 } },
      vertexShader: `attribute vec3 aAim; attribute vec2 aEdge; uniform float uN; varying vec2 vE; varying float vK; void main() { vE = aEdge; vec4 m = modelViewMatrix * vec4(position, 1.0); float d = length(m.xyz), seen = dot(normalize(cameraPosition - (modelMatrix * vec4(position, 1.0)).xyz), aAim), big = max(0.8, 0.0065 * d); // far away a lamp is never smaller than the lens can draw
        vK = uN * smoothstep(-0.12, 0.4, seen) * smoothstep(3.0, 14.0, d) / big; m.xy += aEdge * big * (0.55 + 0.45 * smoothstep(-0.1, 0.6, seen)); m.z += 0.6; gl_Position = projectionMatrix * m; }`,
      fragmentShader: 'varying vec2 vE; varying float vK; void main() { float r = length(vE); if (r > 1.0 || vK < 0.002) discard; float core = exp(-r * r * 30.0), halo = 0.2 * (1.0 - r) * (1.0 - r); gl_FragColor = vec4(vec3(0.96, 1.0, 1.0) * vK * (6.0 * core + halo), 0.0); }' });
    const m = new THREE.Mesh(geometry(this.p, this.i, { aAim: [this.a, 3], aEdge: [this.e, 2] }), mat); m.renderOrder = 3; m.name = 'glare'; return m;
  }
}

/** The skin of the Sphere: four pictures that take turns, drawn by rows of round LEDs that show when you are close. All of them violet, magenta or red, as on race nights, and so is the light on the road beside it (vegas.js); no brighter than that road. */
export function orb(time) {
  const W = 1024, H = 512, art = canvasTexture(W * 2, H * 2, (c) => {
    const cell = (k, bg, draw) => { c.save(); c.beginPath(); c.rect((k % 2) * W, (k >> 1) * H, W, H); c.clip(); c.translate((k % 2) * W, (k >> 1) * H); c.fillStyle = bg; c.fillRect(0, 0, W, H); draw(); c.restore(); }, oval = (x, y, a, b, fill) => { c.fillStyle = fill; for (const q of [-W, 0, W]) { c.beginPath(); c.ellipse(x + q, y, a, b, 0, 0, 7); c.fill(); } };
    const sweeps = (n, colours, tall) => { for (let k = 0; k < n; k++) { const y = H * (0.1 + 0.8 * r()), t = tall * (0.3 + r() ** 2), lift = 40 + 70 * r(), at = Math.round(r() * 3) * W * 0.25; c.fillStyle = colours[k % colours.length]; for (const q of [-W, 0, W]) { c.beginPath(); c.moveTo(q + at, y); c.bezierCurveTo(q + at + W * 0.3, y - lift, q + at + W * 0.6, y + lift, q + at + W, y); c.bezierCurveTo(q + at + W * 0.6, y + lift + t, q + at + W * 0.3, y - lift + t, q + at, y); c.fill(); } } };
    cell(0, '#1c0a66', () => { for (let k = 0; k < 15; k++) { const x = ((k * 0.37) % 1) * W, y = H * (0.16 + 0.6 * ((k * 0.61) % 1)), R = 40 + 62 * ((k * 0.83) % 1); for (let q = 0; q < 7; q++) oval(x + q * 2.5, y - q * 2, R * (1 - q / 7), R * (1 - q / 7), ['#b07bff', '#5a2be0', '#e05ad8', '#3a18a8', '#8f6bff', '#a42bc8', '#1a0a4c'][q]); } });
    cell(1, '#a80f68', () => sweeps(16, ['#ff5fb4', '#7a0a4e', '#ffd3ea', '#d3278a', '#5b0b52'], 26));
    cell(2, '#b80f18', () => { c.strokeStyle = 'rgba(96,4,12,0.55)'; c.lineWidth = 2; for (let k = -H; k < W + H; k += 16) for (const e of [-1, 1]) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + e * H, H); c.stroke(); } sweeps(9, ['#ff8f96', '#e0303a', '#ffe3e4'], 9); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (const x of [W * 0.25, W * 0.75]) { c.font = `900 66px ${FONT}`; c.fillText('LAS VEGAS', x, H * 0.43, 330); c.fillText('GRAND PRIX', x, H * 0.56, 330); c.font = `600 30px ${FONT}`; c.fillText('2026', x, H * 0.66); } });
    cell(3, '#4a1a78', () => { for (let k = 0; k < 240; k++) { const y = H * (0.06 + 0.88 * r()), R = 3 + 34 * r() ** 3; oval(r() * W, y, R / Math.max(0.3, Math.sin((y / H) * Math.PI)), R, r() < 0.45 ? 'rgba(24,6,58,0.34)' : 'rgba(226,150,240,0.2)'); } for (let k = 0; k < 8; k++) oval(r() * W, H * (0.25 + 0.4 * r()), 70 + 70 * r(), 40 + 30 * r(), 'rgba(30,8,70,0.34)'); });
  }, { wrap: false });
  return patch(new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.5, metalness: 0.3, emissive: 0xffffff, emissiveMap: art, emissiveIntensity: 0.3 }), 'orb', { uniforms: { uOrb: time }, vertHead: 'varying vec2 vOrb;', vert: { begin_vertex: '@\nvOrb = uv;' }, fragHead: `varying vec2 vOrb; uniform float uOrb;`,
    frag: { emissivemap_pars_fragment: `@
      vec3 show_(float k, vec2 p, vec2 dx, vec2 dy) { vec2 q = vec2(fract(p.x), clamp(p.y, 0.004, 0.996)); q.x = clamp(q.x, 0.002, 0.998); return textureGrad(emissiveMap, (vec2(mod(k, 2.0), 1.0 - floor(k / 2.0)) + q) * 0.5, dx, dy).rgb; }`, emissivemap_fragment: `{ float t = uOrb / 22.0, k = mod(floor(t), 4.0), turn = uOrb * 0.0035; vec2 p = vOrb + vec2(turn, 0.0), dx = dFdx(vOrb) * 0.5, dy = dFdy(vOrb) * 0.5; if (abs(dx.x) > 0.2) dx.x = 0.0; if (abs(dy.x) > 0.2) dy.x = 0.0;
      vec3 c = mix(show_(k, p, dx, dy), show_(mod(k + 1.0, 4.0), p, dx, dy), smoothstep(0.94, 1.0, fract(t))); vec2 g = vec2(vOrb.x * 2300.0, vOrb.y * 1080.0), w = fwidth(g); float dot_ = 1.0 - smoothstep(0.25, 0.5, length(fract(g) - 0.5)), seen = 1.0 - smoothstep(0.25, 0.7, max(w.x, w.y)); totalEmissiveRadiance *= c * 0.6 * mix(0.7, 0.35 + 0.8 * dot_, seen); }` } });
}
