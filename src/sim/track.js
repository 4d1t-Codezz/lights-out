// The track as the physics sees it: nearest station, height, surface under a point and distance to the barriers.
// Every lookup takes the caller's last station, so a circuit that crosses over itself stays unambiguous.
import { SURFACE, SURFACE_BY_ID } from './params.js';
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export class Track {
  constructor(j, ground) {
    Object.assign(this, { id: j.id, name: j.name, event: j.event, n: j.n, step: j.step, length: j.length, startS: j.startS, slot: j.slot, sectors: j.sectors, gantries: j.gantries, modes: j.modes, walls: j.walls, wing: j.wing || [1, 1], grip: j.grip || 1, meta: j }); /* grip: how much the surface gives against an average circuit */
    for (const k of ['x', 'y', 'z', 'wl', 'wr', 'kerbL', 'kerbR', 'line']) this[k] = Float64Array.from(j[k]);
    for (const k of ['plan', 'planQ', 'corner']) if (j[k]) this[k] = Float32Array.from(j[k]); if (j.speed) this.speed = Float64Array.from(j.speed);
    const n = this.n, F = () => new Float64Array(n); this.tx = F(); this.ty = F(); this.hd = F(); this.slope = F(); this.kz = F(); this.seg = F(); this.k = F();
    for (let i = 0; i < n; i++) { const a = (i + n - 1) % n, b = (i + 1) % n, dx = this.x[b] - this.x[a], dy = this.y[b] - this.y[a], l = Math.hypot(dx, dy); this.tx[i] = dx / l; this.ty[i] = dy / l; this.hd[i] = Math.atan2(dy, dx); this.slope[i] = (this.z[b] - this.z[a]) / l; this.kz[i] = (this.z[b] - 2 * this.z[i] + this.z[a]) / (l * l / 4); this.seg[i] = Math.hypot(this.x[b] - this.x[i], this.y[b] - this.y[i]); }
    for (let i = 0; i < n; i++) this.k[i] = wrapA(this.hd[(i + 1) % n] - this.hd[(i + n - 1) % n]) / (2 * this.step);
    if (ground) { const g = j.ground; this.g = g; const m = g.w * g.h; this.surf = ground.subarray(0, m); this.sdf = ground.subarray(m, 2 * m); }
    this.buildLine();
  }
  buildLine() { // racing line: points, heading, curvature, distance
    const n = this.n, F = () => new Float64Array(n), L = (this.rl = { x: F(), y: F(), k: F(), hd: F(), ds: F(), slope: F(), kz: F() });
    for (let i = 0; i < n; i++) { L.x[i] = this.x[i] - this.ty[i] * this.line[i]; L.y[i] = this.y[i] + this.tx[i] * this.line[i]; }
    for (let i = 0; i < n; i++) { const a = (i + n - 1) % n, b = (i + 1) % n; L.hd[i] = Math.atan2(L.y[b] - L.y[a], L.x[b] - L.x[a]); L.ds[i] = Math.hypot(L.x[b] - L.x[i], L.y[b] - L.y[i]); }
    for (let i = 0; i < n; i++) { const a = (i + n - 1) % n, b = (i + 1) % n; L.k[i] = wrapA(L.hd[b] - L.hd[a]) / (L.ds[a] + L.ds[i]); L.slope[i] = this.slope[i]; L.kz[i] = this.kz[i]; }
    const raw = L.k.slice(); for (let i = 0; i < n; i++) { let a = 0; for (let q = -3; q <= 3; q++) a += (4 - Math.abs(q)) * raw[(i + q + n) % n]; L.k[i] = a / 16; } // a car can't follow 2 m wiggles
  }
  // nearest station, searched outward from a hint (or everywhere when there is none)
  nearest(x, y, hint = -1) {
    const n = this.n; let b = -1, bd = Infinity;
    if (hint < 0) { for (let i = 0; i < n; i++) { const d = (x - this.x[i]) ** 2 + (y - this.y[i]) ** 2; if (d < bd) { bd = d; b = i; } } return b; }
    for (let q = -8; q <= 8; q++) { const i = (hint + q + n) % n, d = (x - this.x[i]) ** 2 + (y - this.y[i]) ** 2; if (d < bd) { bd = d; b = i; } }
    return b;
  }
  // fills out: i, f, s, d, z, hd, slope, kz and interpolated widths
  locate(x, y, hint, out = {}) {
    const n = this.n; let i = this.nearest(x, y, hint); let along = (x - this.x[i]) * this.tx[i] + (y - this.y[i]) * this.ty[i];
    if (along < 0) { i = (i + n - 1) % n; along = (x - this.x[i]) * this.tx[i] + (y - this.y[i]) * this.ty[i]; }
    const j = (i + 1) % n, f = Math.min(1, Math.max(0, along / this.seg[i])), g = 1 - f; out.i = i; out.f = f; out.s = (i + f) * this.step;
    const tx = this.tx[i] * g + this.tx[j] * f, ty = this.ty[i] * g + this.ty[j] * f, l = Math.hypot(tx, ty); out.tx = tx / l; out.ty = ty / l;
    const px = this.x[i] * g + this.x[j] * f, py = this.y[i] * g + this.y[j] * f; out.d = -(x - px) * out.ty + (y - py) * out.tx;
    out.z = this.z[i] * g + this.z[j] * f; out.slope = this.slope[i] * g + this.slope[j] * f; out.kz = this.kz[i] * g + this.kz[j] * f; out.hd = Math.atan2(ty, tx);
    out.wl = this.wl[i] * g + this.wl[j] * f; out.wr = this.wr[i] * g + this.wr[j] * f; out.kl = this.kerbL[i]; out.kr = this.kerbR[i]; return out;
  }
  surfaceAt(x, y, d, p) { // p: result of locate() near this point, d: offset of the point
    const over = d > 0 ? d - p.wl : -d - p.wr, kerb = d > 0 ? p.kl : p.kr;
    if (over <= 0.05) return SURFACE.asphalt; if (over <= kerb) return SURFACE.kerb;
    if (!this.surf) return SURFACE.asphalt; const g = this.g, a = Math.floor((x - g.x0) / g.g), b = Math.floor((y - g.y0) / g.g);
    if (a < 0 || b < 0 || a >= g.w || b >= g.h) return SURFACE.grass; return SURFACE[SURFACE_BY_ID[this.surf[b * g.w + a]]];
  }
  wall(x, y, out) { // signed distance to the nearest barrier (inside positive) and the direction back to the track
    const g = this.g, u = (x - g.x0) / g.g - 0.5, v = (y - g.y0) / g.g - 0.5, a = Math.max(0, Math.min(g.w - 2, Math.floor(u))), b = Math.max(0, Math.min(g.h - 2, Math.floor(v))), p = u - a, q = v - b, S = this.sdf, k = b * g.w + a;
    const s00 = S[k], s10 = S[k + 1], s01 = S[k + g.w], s11 = S[k + g.w + 1]; out.d = ((s00 * (1 - p) + s10 * p) * (1 - q) + (s01 * (1 - p) + s11 * p) * q - 128) / 8;
    let nx = (s10 - s00) * (1 - q) + (s11 - s01) * q, ny = (s01 - s00) * (1 - p) + (s11 - s10) * p; const l = Math.hypot(nx, ny) || 1; out.nx = nx / l; out.ny = ny / l; return out;
  }
  posAt(s, d = 0) { const n = this.n, u = (((s % this.length) + this.length) % this.length) / this.step, i = Math.floor(u) % n, j = (i + 1) % n, f = u - Math.floor(u), l = (a) => a[i] * (1 - f) + a[j] * f; const tx = l(this.tx), ty = l(this.ty); return { x: l(this.x) - ty * d, y: l(this.y) + tx * d, z: l(this.z), hd: Math.atan2(ty, tx), i }; }
}
