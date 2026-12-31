// The track as the physics sees it: nearest station, height, surface under a point and distance to the barriers.
// Every lookup takes the caller's last station, so a circuit that crosses over itself stays unambiguous.
import { LAID, SURFACE, SURFACE_BY_ID, WET_GRIP } from './params.js';
export const DECK = { reach: 36, gap: 1.9 }; // m: how far each way along the lap a bridge's own walls run (the sharper the crossing, the later the bank meets the road: 30 at 45 degrees), and how far outside the edge of the road they stand
export const BANKED = 4; // m: how far beyond the edge of the road a banked corner's slope carries on before the ground is level again
export const LINE_REACH = 5; // stations each side of a change in the line whose curvature changes with it
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export class Track {
  wet = false; // rain on the road
  get hold() { return this.grip * (this.wet ? WET_GRIP : 1); } // grip of the road as it is now
  constructor(j, ground) {
    Object.assign(this, { id: j.id, name: j.name, event: j.event, n: j.n, step: j.step, length: j.length, startS: j.startS, slot: j.slot, sectors: j.sectors, gantries: j.gantries, modes: j.modes, walls: j.walls, wing: j.wing || [1, 1], grip: j.grip || 1, ers: j.ers || null, decks: (j.crossings || []).flat(), tunnels: j.tunnels || [], meta: j }); /* decks: where the circuit crosses itself, both the lower and the upper road; tunnels: [from, to, open side: 1 left, -1 right, 0 none]; grip: how much the surface gives against an average circuit */
    for (const k of ['x', 'y', 'z', 'wl', 'wr', 'kerbL', 'kerbR', 'line']) this[k] = Float64Array.from(j[k]);
    for (const k of ['plan', 'planQ', 'corner']) if (j[k]) this[k] = Float32Array.from(j[k]); if (j.speed) this.speed = Float64Array.from(j.speed);
    this.bank = j.bank ? Float64Array.from(j.bank) : new Float64Array(this.n); // how much the road rises per metre to the left, at its centre: negative where a left-hand bend is banked
    this.bow = j.bow ? Float64Array.from(j.bow) : new Float64Array(this.n); // and how much steeper that gets per metre, for a bank that steepens towards the outside
    const n = this.n, F = () => new Float64Array(n); this.tx = F(); this.ty = F(); this.hd = F(); this.slope = F(); this.kz = F(); this.seg = F(); this.k = F(); this.bankS = F(); this.bankK = F(); this.bowS = F(); this.bowK = F();
    for (let i = 0; i < n; i++) { const a = (i + n - 1) % n, b = (i + 1) % n, dx = this.x[b] - this.x[a], dy = this.y[b] - this.y[a], l = Math.hypot(dx, dy); this.tx[i] = dx / l; this.ty[i] = dy / l; this.hd[i] = Math.atan2(dy, dx); this.slope[i] = (this.z[b] - this.z[a]) / l; this.kz[i] = (this.z[b] - 2 * this.z[i] + this.z[a]) / (l * l / 4); this.seg[i] = Math.hypot(this.x[b] - this.x[i], this.y[b] - this.y[i]); this.bankS[i] = (this.bank[b] - this.bank[a]) / l; this.bankK[i] = (this.bank[b] - 2 * this.bank[i] + this.bank[a]) / (l * l / 4); this.bowS[i] = (this.bow[b] - this.bow[a]) / l; this.bowK[i] = (this.bow[b] - 2 * this.bow[i] + this.bow[a]) / (l * l / 4); }
    for (let i = 0; i < n; i++) this.k[i] = wrapA(this.hd[(i + 1) % n] - this.hd[(i + n - 1) % n]) / (2 * this.step);
    if (ground) { const g = j.ground; this.g = g; const m = g.w * g.h; this.surf = ground.subarray(0, m); this.sdf = ground.subarray(m, 2 * m); }
    this.buildLine();
  }
  // racing line: points, heading, curvature, distance. from, count: only the stations around a stretch where `line` has just changed
  buildLine(from = 0, count = this.n) {
    const n = this.n, all = count >= n, F = () => new Float64Array(n), each = (more, f) => { if (all) for (let i = 0; i < n; i++) f(i, (i + n - 1) % n, (i + 1) % n); else for (let q = from - more; q < from + count + more; q++) { const i = ((q % n) + n) % n; f(i, (i + n - 1) % n, (i + 1) % n); } };
    if (all) { this.rl = { x: F(), y: F(), k: F(), hd: F(), ds: F(), slope: F(), kz: F(), bank: F(), raw: F() }; } const L = this.rl;
    each(0, (i) => { const d = this.line[i]; L.x[i] = this.x[i] - this.ty[i] * d; L.y[i] = this.y[i] + this.tx[i] * d; L.slope[i] = this.slopeAt(i, d); L.kz[i] = this.crestAt(i, d); L.bank[i] = this.bankAt(i, d); });
    each(1, (i, a, b) => { L.hd[i] = Math.atan2(L.y[b] - L.y[a], L.x[b] - L.x[a]); L.ds[i] = Math.hypot(L.x[b] - L.x[i], L.y[b] - L.y[i]); });
    each(2, (i, a, b) => { L.raw[i] = wrapA(L.hd[b] - L.hd[a]) / (L.ds[a] + L.ds[i]); });
    each(LINE_REACH, (i) => { let a = 0; for (let q = -3; q <= 3; q++) a += (4 - Math.abs(q)) * L.raw[(i + q + n) % n]; L.k[i] = a / 16; }); // a car can't follow 2 m wiggles
  }
  // height of the road surface at station i, d metres left of the centre
  onBank(i, d) { return Math.max(-this.wr[i] - BANKED, Math.min(this.wl[i] + BANKED, d)); }
  heightAt(i, d) { const c = this.onBank(i, d); return this.z[i] + c * (this.bank[i] + (this.bow[i] * c) / 2); }
  bankAt(i, d) { return d === this.onBank(i, d) ? this.bank[i] + this.bow[i] * d : 0; } // slope to the left there
  slopeAt(i, d) { const c = this.onBank(i, d); return this.slope[i] + c * (this.bankS[i] + (this.bowS[i] * c) / 2); } // slope ahead
  crestAt(i, d) { const c = this.onBank(i, d); return this.kz[i] + c * (this.bankK[i] + (this.bowK[i] * c) / 2); } // how the slope ahead changes
  // Beyond the painted strip a car stands on the ground itself. ground: (x, y) => height, verge: the strip's width; the game sets both when a circuit loads
  offRoad(x, y, L) {
    const o = Math.max(L.d - L.wl, -L.d - L.wr) - this.verge; if (o <= 0 || this.onDeck(L.s) || this.inTunnel(L.s, 12)) return; const f = Math.min(1, o / 1.5), g = this.ground, h = 1.6, z = g(x, y); if (Math.abs(z - L.z) > 2 + 0.5 * o) return; /* a wall holds the road up here: the ground is not where the car is */ const dx = (g(x + h, y) - g(x - h, y)) / (2 * h), dy = (g(x, y + h) - g(x, y - h)) / (2 * h);
    L.z += (z - L.z) * f; L.slope += (dx * L.tx + dy * L.ty - L.slope) * f; L.bank += (-dx * L.ty + dy * L.tx - L.bank) * f; L.kz *= 1 - f;
  }
  // nearest station, searched outward from a hint (or everywhere when there is none)
  nearest(x, y, hint = -1) {
    const n = this.n; let b = -1, bd = Infinity;
    if (hint < 0) { for (let i = 0; i < n; i++) { const d = (x - this.x[i]) ** 2 + (y - this.y[i]) ** 2; if (d < bd) { bd = d; b = i; } } return b; }
    for (let q = -8; q <= 8; q++) { const i = (hint + q + n) % n, d = (x - this.x[i]) ** 2 + (y - this.y[i]) ** 2; if (d < bd) { bd = d; b = i; } }
    return b;
  }
  // fills out: i, f, s, d, z, hd, slope, bank, kz and interpolated widths
  locate(x, y, hint, out = {}) {
    const n = this.n; let i = this.nearest(x, y, hint); let along = (x - this.x[i]) * this.tx[i] + (y - this.y[i]) * this.ty[i];
    if (along < 0) { i = (i + n - 1) % n; along = (x - this.x[i]) * this.tx[i] + (y - this.y[i]) * this.ty[i]; }
    const j = (i + 1) % n, f = Math.min(1, Math.max(0, along / this.seg[i])), g = 1 - f; out.i = i; out.f = f; out.s = (i + f) * this.step;
    const tx = this.tx[i] * g + this.tx[j] * f, ty = this.ty[i] * g + this.ty[j] * f, l = Math.hypot(tx, ty); out.tx = tx / l; out.ty = ty / l;
    const px = this.x[i] * g + this.x[j] * f, py = this.y[i] * g + this.y[j] * f; out.d = -(x - px) * out.ty + (y - py) * out.tx;
    out.z = this.heightAt(i, out.d) * g + this.heightAt(j, out.d) * f; out.bank = this.bankAt(i, out.d) * g + this.bankAt(j, out.d) * f; out.slope = this.slopeAt(i, out.d) * g + this.slopeAt(j, out.d) * f; out.kz = this.crestAt(i, out.d) * g + this.crestAt(j, out.d) * f; out.hd = Math.atan2(ty, tx);
    out.wl = this.wl[i] * g + this.wl[j] * f; out.wr = this.wr[i] * g + this.wr[j] * f; out.kl = this.kerbL[i]; out.kr = this.kerbR[i]; if (this.ground) this.offRoad(x, y, out); return out;
  }
  // cover: what the picture shows beside the road (src/world/cover.js), set when a circuit loads. Without it only the map of the ground counts
  surfaceAt(x, y, d, p) { // p: result of locate() near this point, d: offset of the point
    const over = d > 0 ? d - p.wl : -d - p.wr, kerb = d > 0 ? p.kl : p.kr;
    if (over <= 0.05) return SURFACE.asphalt; if (over <= kerb) return SURFACE.kerb;
    if (!this.surf) return SURFACE.asphalt; const c = this.cover, k = Math.floor(over / LAID.STEP), laid = c && k < c.wide ? (d > 0 ? c.left : c.right)[p.i * c.wide + k] : LAID.MAP; if (laid > LAID.HARD) return SURFACE[SURFACE_BY_ID[laid]];
    const g = this.g, a = Math.floor((x - g.x0) / g.g), b = Math.floor((y - g.y0) / g.g), out = a < 0 || b < 0 || a >= g.w || b >= g.h, under = out ? SURFACE.grass : SURFACE[SURFACE_BY_ID[(c ? c.map : this.surf)[b * g.w + a]]];
    return laid === LAID.HARD && (under === SURFACE.grass || under === SURFACE.gravel) ? SURFACE.asphalt : under; // paint and paving hold, whatever the map says below them
  }
  onDeck(s) { for (const q of this.decks) { const a = Math.abs(s - q); if (Math.min(a, this.length - a) < DECK.reach) return true; } return false; }
  inTunnel(s, more = 0) { const L = this.length; return this.tunnels.some(([a, b]) => (((s - a + more) % L) + L) % L <= (((b - a) % L) + L) % L + 2 * more); } // more: metres added at each end
  // the same answer as wall() for a road with a wall on each side, `gap` metres outside its edges; L: result of locate() at the point
  between(L, gap, out) { const l = L.wl + gap - L.d, r = L.d + L.wr + gap, side = l < r ? -1 : 1; out.d = Math.min(l, r); out.nx = -L.ty * side; out.ny = L.tx * side; return out; }
  // signed distance to the nearest barrier (inside positive) and the direction back to the track. at: the asker's own { i, s }. The grid is flat, so where the circuit crosses itself it is open along both roads, and only `at` tells the bridge from the road below
  wall(x, y, out, at = null) {
    if (at && this.decks.length && this.onDeck(at.s)) return this.between(this.locate(x, y, at.i, (this.own ||= {})), DECK.gap, out);
    const g = this.g, u = (x - g.x0) / g.g - 0.5, v = (y - g.y0) / g.g - 0.5, a = Math.max(0, Math.min(g.w - 2, Math.floor(u))), b = Math.max(0, Math.min(g.h - 2, Math.floor(v))), p = u - a, q = v - b, S = this.sdf, k = b * g.w + a;
    const s00 = S[k], s10 = S[k + 1], s01 = S[k + g.w], s11 = S[k + g.w + 1]; out.d = ((s00 * (1 - p) + s10 * p) * (1 - q) + (s01 * (1 - p) + s11 * p) * q - 128) / 8;
    let nx = (s10 - s00) * (1 - q) + (s11 - s01) * q, ny = (s01 - s00) * (1 - p) + (s11 - s10) * p; const l = Math.hypot(nx, ny) || 1; out.nx = nx / l; out.ny = ny / l; return out;
  }
  posAt(s, d = 0) { const n = this.n, u = (((s % this.length) + this.length) % this.length) / this.step, i = Math.floor(u) % n, j = (i + 1) % n, f = u - Math.floor(u), l = (a) => a[i] * (1 - f) + a[j] * f; const tx = l(this.tx), ty = l(this.ty); return { x: l(this.x) - ty * d, y: l(this.y) + tx * d, z: this.heightAt(i, d) * (1 - f) + this.heightAt(j, d) * f, hd: Math.atan2(ty, tx), i }; }
}
