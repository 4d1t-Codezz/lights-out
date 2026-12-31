// Grandstands, banners, event tents and plain buildings, for the circuits that draw their own (cota.js, spa.js, monza.js, vegas.js).
import * as THREE from 'three';
import { canvasTexture, flooded, geometry, rng, sunThrough } from './util.js';
import { Kit, SCALE, along, frame, materials } from './build.js';
import { seatLine } from './seating.js';
import { makeCrowd } from './crowd.js';
import { makeFlags } from './flags.js';

export const r = rng(29), PIPE = '#e9e6de', FONT = '"Titillium Web", system-ui', V = (x, y, z) => new THREE.Vector3(x, y, z);
export const hash = (a, b) => { const q = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return q - Math.floor(q); };
export const facing = (F) => F.yaw + Math.PI; // people look out over the front of a frame

/** Rows of seats on a frame: steps, chairs, and a place for a person in most of them. */
export function tier(K, F, people, { s, o, h, rows, deep = 1, rise = 0.53, gap = 11.3, full = 0.93, seat = '#85898c' }) {
  for (let k = 0; k < rows; k++) {
    const oo = o + k * deep, y = h + (k + 1) * rise; K.box('concrete', F, s, [oo, oo + deep], [k ? y - rise * 1.6 : h - 0.4, y], null, 'b');
    for (let a = s[0] + 0.7; a < s[1] - 1; a += gap) {
      const b = Math.min(a + gap - 1.3, s[1] - 0.4); if (b - a < 1) continue; const here = full * (0.72 + 0.3 * hash(a, o)) * (hash(a + (k >> 2) * 7.7, o + 3) < 0.12 ? 0.35 : 1), shade = new THREE.Color(seat).multiplyScalar(0.8 + 0.35 * r()); /* some blocks fuller than others, some rows bleached */ K.box('seat', F, [a, b], [oo + 0.42, oo + 0.8], [y + 0.38, y + 0.44], shade, 'b'); K.box('seat', F, [a, b], [oo + 0.8, oo + 0.85], [y + 0.44, y + 0.84], shade, 'b');
      for (let q = a + 0.28; q < b - 0.2; q += 0.55) if (r() < here) people.push(new THREE.Matrix4().makeRotationY(facing(F) + (r() - 0.5) * 0.5).setPosition(F.at(q, oo + 0.62, y + 0.43)));
    }
  }
}
export function rail(K, F, s, o, h, glass = true) { K.pipe('steel', F.at(s[0], o, h + 1.08), F.at(s[1], o, h + 1.08), 0.035); for (let a = s[0]; a <= s[1] + 0.01; a += 2.4) K.pipe('steel', F.at(a, o, h), F.at(a, o, h + 1.08), 0.03, 5); if (glass) K.face('pane', [F.at(s[1], o, h + 0.08), F.at(s[0], o, h + 0.08), F.at(s[0], o, h + 1), F.at(s[1], o, h + 1)]); }
export const lamps = (K, F, pts) => { for (const [s, o, h, w = 0.35] of pts) K.box('lamp', F, [s - w, s + w], [o - w, o + w], [h - 0.06, h]); };

const STEP_DOWN = 0.9; // m of slope under one level stand
const PRINT_ROWS = 8; // on the sheet of banner prints
export function banner(cloths, at, s0, s1, lo, hi, row, flip = false) { // a printed sheet tied at its corners: it sags along the top, bellies out and no two hang the same
  const N = 8, sag = 0.05 + 0.14 * r(), belly = 0.08 + 0.25 * r(), slip = r() < 0.12 ? 0.4 + 0.5 * r() : 0, words = Math.max(1, Math.round(Math.abs(s1 - s0) / 8)) / 2, u0 = r() < 0.5 ? 0 : 0.5, fade = 0.62 + 0.38 * r(), b = cloths.p.length / 3; // slip: one corner has come loose; words: the print holds its name twice, and a sheet shows whole names only, made to its own length
  for (let q = 0; q <= 3; q++) for (let k = 0; k <= N; k++) { const f = k / N, v = q / 3, arch = 4 * f * (1 - f), w = at(s0 + (s1 - s0) * f, belly * arch * (1 - 0.6 * v) + 0.03 * Math.sin(f * 21 + q), lo + (hi - lo) * v - sag * arch * v - slip * f ** 6 * v); cloths.p.push(w.x, w.y, w.z); cloths.u.push(u0 + words * (flip ? 1 - f : f), 1 - (row + 1 - v * 0.98 - 0.01) / PRINT_ROWS); cloths.c.push(fade, fade, fade); if (k && q) { const d = b + q * (N + 1) + k, a = d - N - 1; cloths.i.push(a - 1, d - 1, a, a, d - 1, d); } }
}
/** The front of a stand, moved back as a whole if the map has it on or too near the barrier. */
const CLEAR = 1.8;
export function clearFront(C, front) {
  const T = C.track, o = {}; let need = 0, n = [0, 0]; for (let i = 0; i + 3 < front.length; i += 2) { const dx = front[i + 2] - front[i], dy = front[i + 3] - front[i + 1], l = Math.hypot(dx, dy) || 1, m = Math.ceil(l / 4); for (let q = 0; q <= m; q++) { const x = front[i] + (dx * q) / m, y = front[i + 1] + (dy * q) / m, s = T.nearest(x, y); if (Math.hypot(x - T.x[s], y - T.y[s]) > 60) continue; T.wall(x, y, o); need = Math.max(need, CLEAR + o.d); } n = [n[0] + dy, n[1] - dx]; }
  const l = Math.hypot(...n); if (need <= 0 || !l) return front; const by = Math.min(need, 9) / l; return front.map((v, k) => v + n[k % 2] * by);
}
/** A temporary stand of steel tubes, from a style such as those in STANDS (cota.js). */
export function bleachers(C, K, st, style, blocks, cloths, flags) {
  const P = seatLine(clearFront(C, st.front), st.depth + 5), ROW = 0.82, L = P[P.length - 1].s; let z0 = 0;
  const put = (s, o, h) => { const p = along(P, Math.max(0, Math.min(L, s))); return V(p.x + p.nx * o, z0 + h, -(p.y + p.ny * o)); }, low = (s, o) => { const p = along(P, Math.max(0, Math.min(L, s))); return C.groundZ(p.x + p.nx * o, p.y + p.ny * o) - z0; }, faceOf = (s) => { const p = along(P, s); return Math.atan2(-p.nx, p.ny); };
  const steel = () => { const v = 0.72 + 0.4 * r(); return r() < 0.09 ? [v * 0.95, v * 0.7, v * 0.52] : [v, v, v * 1.01]; }, tube = (a, b, w) => { const [x, y, z] = steel(); K.pipe('steel', a, b, w, 4, new THREE.Color(x, y, z)); }, base = new THREE.Color(style.tint), worn = (k = 0.16) => base.clone().multiplyScalar(1 - k + 1.6 * k * r()).lerp(new THREE.Color('#9b978c'), 0.22 * r()); // rust here and there, sun-bleached paint
  // on a slope the builders split a stand into shorter ones, each level in itself and a step lower than the last, so that none stands on stilts; one with `level` does, and keeps the height of its highest ground
  const height = (s) => { const p = along(P, Math.max(0, Math.min(L, s))); return C.groundZ(p.x, p.y); }, pieces = []; { let a = 0; for (const [share, ...rest] of style.blocks) { const l = share * L; let lo = 1e9, hi = -1e9; for (let s = a; s <= a + l; s += 4) { const z = height(s); lo = Math.min(lo, z); hi = Math.max(hi, z); } const m = style.level ? 1 : Math.max(1, Math.min(Math.floor(l / 12), Math.ceil((hi - lo) / STEP_DOWN))); for (let q = 0; q < m; q++) pieces.push([share / m, ...rest, q ? 0.25 : 1.1, q < m - 1 ? 0.25 : 1.1]); a += l; } }
  let from = 0; pieces.forEach(([share, want, back, full, before, after], n) => {
    const s0 = from + (n ? before : 0), s1 = (from += share * L) - (n < pieces.length - 1 ? after : 0); z0 = -1e9; for (let s = s0; s <= s1 + 1; s += 3) z0 = Math.max(z0, height(Math.min(s, s1))); z0 -= 0.05; const rows = Math.max(3, Math.min(want, Math.floor((st.depth - back - (style.name === 'Lawn' ? 0 : 1)) / ROW))), D = rows * ROW, at = (s, o, h) => put(s, o + back, h), B = style.base, top = B + rows * style.rise, folk = Array.from({ length: Math.max(1, Math.round((s1 - s0) / 22)) }, () => []), parts = Math.max(1, Math.round((s1 - s0) / 7.3)), w = (s1 - s0) / parts;
    for (let q = 0; q < parts; q++) {
      const a = s0 + q * w + 0.6, b = s0 + (q + 1) * w - 0.6, F = { at: (t, o, h) => at(a + (b - a) * t, o, h) }, W = { at: (t, o, h) => at(a - 0.6 + w * t, o, h) }, busy = full * (0.66 + 0.4 * r()), hole = r() < 0.35 ? [r() * rows, a + r() * (b - a), 1.5 + 2.5 * r()] : null; // some sections sold badly, and here and there a group hasn't come back from lunch
      for (let k = 0; k < rows; k++) {
        const o = k * ROW, y = B + k * style.rise + (r() - 0.5) * 0.012; K.box(style.seat === 'plank' ? 'wood' : 'steel', W, [0, 1], [o, o + 0.5], [y - 0.05, y], new THREE.Color().setScalar(0.62 + 0.3 * r()), 'b');
        if (style.seat !== 'bucket') K.box(style.seat === 'plank' ? 'wood' : 'steel', F, [0, 1], [o + 0.5, o + 0.8], [y + 0.36, y + 0.43], worn(), 'b');
        for (let s = a + 0.25; s < b - 0.2; s += 0.52) {
          if (style.seat === 'bucket') { if (r() < 0.012) continue; const c = r() < 0.02 ? new THREE.Color('#c9c5b8') : worn(0.2), G = { at: (t, u, h) => at(s + t, u, h) }; K.box('seat', G, [-0.21, 0.21], [o + 0.42, o + 0.8], [y + 0.38, y + 0.43], c, 'b'); K.face('seat', [G.at(0.21, o + 0.8, y + 0.43), G.at(-0.21, o + 0.8, y + 0.43), G.at(-0.19, o + 0.88, y + 0.8), G.at(0.19, o + 0.88, y + 0.8)], c); }
          const thin = Math.min(1, 0.55 + (rows - k) / rows) * (hole && Math.hypot((k - hole[0]) * ROW, s - hole[1]) < hole[2] ? 0.1 : 1); if (r() < busy * thin) folk[Math.min(folk.length - 1, Math.floor(((s - s0) / (s1 - s0)) * folk.length))].push(new THREE.Matrix4().makeRotationY(faceOf(s) + (r() - 0.5) * 0.6).setPosition(at(s + (r() - 0.5) * 0.12, o + 0.64, y + 0.43)));
          else if (r() < 0.05) { const t = r() * 0.3; K.box('paint', { at: (u, v, h) => at(s + u, v, h) }, [0, 0.07 + 0.1 * r()], [o + 0.1 + t, o + 0.18 + t], [y, y + 0.03 + 0.16 * r()], ['#e8e6e0', '#b5202a', '#2c5a9a', '#d8c79a', '#3a7a4a'][Math.floor(r() * 5)], 'b'); } // cups, bags and programmes left behind
        }
        if (k % 2 === 0 && r() < 0.16) folk[0].push(new THREE.Matrix4().makeRotationY(faceOf(a) + (r() < 0.5 ? 1.4 : -1.4)).setPosition(at(a - 0.6, o + 0.3, y + 0.47))); // on the stairs
      }
    }
    // the frame underneath, open rails, and whatever hangs on them
    const bay = 2.75 + 0.6 * r(), nb = Math.max(2, Math.ceil((s1 - s0) / bay)), S = (i) => s0 + ((s1 - s0) * i) / nb, depths = Math.max(2, Math.round(D / 5)); for (let i = 0; i <= nb; i++) { const s = S(i), end = i === 0 || i === nb; for (let j = 0; j <= depths; j++) { const o = (D * j) / depths, h = B + (o / ROW) * style.rise; tube(at(s, o, low(s, o + back)), at(s, o, h - 0.1), 0.045); if (j && (end || i % 3 === 0) && r() < 0.93) { const u = o - D / depths; tube(at(s, u, low(s, u + back)), at(s, o, h - 0.1), 0.032); } if (i && j === depths && i % 2 === 0) tube(at(S(i - 1), o, low(S(i - 1), o + back)), at(s, o, h - 0.2), 0.032); if (i && j && h > 3.4) tube(at(S(i - 1), o, h * 0.5), at(s, o, h * 0.5), 0.03); } tube(at(s, 0, B - 0.15), at(s, D, top - 0.15), 0.065); tube(at(s, D, top), at(s, D, top + 1.2), 0.035); tube(at(s, -0.05, B - 0.2), at(s, -0.05, B + 1), 0.035); if (i) for (const [o, h] of [[D, top + 1.2], [D, top + 0.6], [-0.05, B + 1], [-0.05, B + 0.5]]) tube(at(S(i - 1), o, h), at(s, o, h), 0.028); }
    for (const e of [s0, s1]) for (const h of [0.55, 1.1]) tube(at(e, 0, B + h), at(e, D, top + h), 0.03);
    if (style.skirt) for (let s = s0, k = n; s < s1 - 2; k++) { const e = Math.min(s1, s + 6 + 5 * r()); if (r() > 0.08) banner(cloths, (u, o, h) => at(u, D + 0.08 + o, h), s, e, top - (r() < 0.25 ? 1.9 : 0.7), top + 1.15, style.skirt[k % style.skirt.length]); s = e + 0.15; }
    if (style.front === 'cloth' && B > 1) for (let s = s0, k = n + 1; s < s1 - 2; k++) { const e = Math.min(s1, s + 5 + 6 * r()); if (r() > 0.06) banner(cloths, (u, o, h) => at(u, -0.1 - o * 0.4, h), s, e, 0.25, B - 0.12, style.skirt[k % style.skirt.length], true); s = e + 0.1; } else if (style.front === 'panel') K.box('white', { at: (t, o, h) => at(s0 + (s1 - s0) * t, o, h) }, [0, 1], [-0.2, -0.08], [-0.5, B - 0.05]);
    for (let q = 0; q < (s1 - s0) / 16; q++) { const s = s0 + 1 + r() * (s1 - s0 - 3); flags.push({ at: at(s, -0.12, B + 1.02), yaw: faceOf(s), w: 1.1 + 0.6 * r(), h: 0.75 + 0.3 * r(), hang: true }); } // fans' flags tied to the front rail
    for (let q = 0, m = Math.round(style.flags * share); q < m; q++) { const s = s0 + ((q + 0.5) / m) * (s1 - s0), h = top + 4.6 + 0.5 * r(); tube(at(s, D + 0.1, top), at(s, D + 0.1, h), 0.05); flags.push({ at: at(s, D + 0.1, h - 0.1), yaw: 0.6 + 0.3 * r(), w: 2.3, h: 1.45, kind: q % 3 === 0 ? 0 : q % 3 === 1 ? 1 : undefined }); }
    const roofed = { at: (t, o, h) => at(s0 + (s1 - s0) * t, o, h) }; if (style.roof === 'sheet') { // a long white fabric roof on raked steel masts, open to the front
      const m = Math.round((s1 - s0) / 9.5), H = top + 4.4, N = 6; for (let i = 0; i < m; i++) { const u0 = i / m, u1 = (i + 1) / m; for (let k = 0; k < N; k++) for (let j = 0; j < 4; j++) { const h = (f, g) => H - 0.4 + 2.1 * Math.sin(Math.PI * (0.12 + 0.76 * f)) - 0.55 * Math.sin(Math.PI * g) , o = (f) => -2.2 + (D + 4) * f, a = k / N, b = (k + 1) / N, c = j / 4, d = (j + 1) / 4, X = (g) => u0 + (u1 - u0) * g; K.face('cloth', [roofed.at(X(c), o(a), h(a, c)), roofed.at(X(d), o(a), h(a, d)), roofed.at(X(d), o(b), h(b, d)), roofed.at(X(c), o(b), h(b, c))], new THREE.Color().setScalar(0.9 + 0.1 * r())); } }
      for (let i = 0; i <= m; i++) { const t = i / m; K.pipe('paint', roofed.at(t, D + 1.4, -1), roofed.at(t, D + 1.4, H + 0.2), 0.16, 6, PIPE); K.pipe('paint', roofed.at(t, D + 1.4, H - 2.2), roofed.at(t, D * 0.35, H + 1.4), 0.1, 5, PIPE); K.pipe('paint', roofed.at(t, D + 1.4, H + 0.1), roofed.at(t, -2.2, H + 0.2), 0.09, 5, PIPE); }
    } else if (style.roof === 'sail') { for (let i = 0, m = Math.max(1, Math.round((s1 - s0) / 11)); i < m; i++) { const t0 = i / m, t1 = (i + 1) / m, mid = (t0 + t1) / 2, H = top + 3 + 0.8 * r(), tip = roofed.at(mid, D * 0.55, H + 2.6), c = [[t0, -1, H - 0.7], [t1, -1, H - 0.2 - 0.6 * r()], [t1, D + 1, H], [t0, D + 1, H - 0.4]].map((q) => roofed.at(...q)); c.forEach((q, k) => { const z = c[(k + 1) % 4], e = q.clone().lerp(z, 0.5).lerp(tip, 0.13); K.face('cloth', [q, e, tip]); K.face('cloth', [e, z, tip]); }); K.pipe('steel', roofed.at(mid, D * 0.55, top - 3), tip, 0.09, 6); c.forEach((q) => K.pipe('steel', V(q.x, q.y - 9, q.z), q, 0.07, 5)); } }
    else if (style.roof === 'deck') { // a hospitality deck behind and above the seats
      K.box('white', roofed, [0, 1], [D, st.depth], [top - 0.35, top]); K.box('glass', roofed, [0.02, 0.98], [D + 3.4, D + 3.5], [top, top + 2.7]); K.box('white', roofed, [-0.02, 1.02], [D + 0.6, st.depth + 0.6], [top + 2.7, top + 3.05]); for (let i = 0; i <= 6; i++) { K.pipe('paint', roofed.at(i / 6, D + 0.9, top), roofed.at(i / 6, D + 0.9, top + 2.7), 0.07, 5, PIPE); K.pipe('paint', roofed.at(i / 6, st.depth - 0.3, -1), roofed.at(i / 6, st.depth - 0.3, top), 0.14, 6, PIPE); } for (let s = s0 + 1; s < s1 - 1; s += 0.9) if (r() < 0.6) folk[0].push(new THREE.Matrix4().makeRotationY(faceOf(s) + (r() - 0.5) * 2).setPosition(at(s, D + 1.2 + 1.8 * r(), top + 0.47))); }
    blocks.push(...folk);
  });
}

/** The front of a mapped stand as a straight wall. The map walks it with the track on its left, so outward is away from the track. */
export const straight = (C, line) => { const front = clearFront(C, line), n = front.length, a = [front[0], front[1]], b = [front[n - 2], front[n - 1]], F = frame(a, b, 0); let z = -1e9, low = 1e9; for (let s = 0; s <= F.l; s += 6) { const h = C.groundZ(...F.ground(s, 0)); z = Math.max(z, h); low = Math.min(low, h, C.groundZ(...F.ground(s, 26))); } return { F: frame(a, b, z), low: low - z - 1 }; };

// The end of a stand, outside its last seats so that no step pokes through: concrete up to the seats, a windbreak of light metal sheets on posts above them, a rail along the slope and a door at the bottom.
function endWall(C, K, F, q, last, { D, top, H, low, base }) {
  const P = (o, h) => F.at(q, o, h), out = last ? 1 : -1, on = (o, h, by) => F.at(q + out * by, o, h), turned = (list) => (last ? list : list.reverse()), slope = (o) => base + 0.35 + ((top - 0.25 - base) * Math.max(0, o - 0.6)) / (D - 0.6), lid = (o) => (o < D * 0.55 ? slope(o) + 0.3 + ((top - 0.2 - slope(D * 0.55) - 0.3) * (o - 0.6)) / (D * 0.55 - 0.6) : top - 0.2 + ((H - 1.2 - top) * (o - D * 0.55)) / (D * 0.45 + 2.5));
  K.face('concrete', turned([P(0, low), P(D + 2.5, low), P(D + 2.5, top + 0.1), P(D, top + 0.1), P(0.6, base + 0.35), P(0, base + 0.35)])); K.face('ribbed', turned([P(0.6, base + 0.35), P(D, top + 0.1), P(D + 2.5, top + 0.1), P(D + 2.5, H - 1.4), P(D * 0.55, top - 0.2), P(0.6, base + 0.65)]), '#c3c8ca');
  const n = Math.max(3, Math.round(D / 2.6)); for (let k = 1; k <= n; k++) { const o = 0.6 + ((D - 0.6) * k) / n; K.pipe('paint', on(o, slope(o) - 0.3, 0.05), on(o, lid(o), 0.05), 0.045, 5, '#d5d9da'); } K.pipe('paint', on(0.6, base + 0.35, 0.06), on(D, top + 0.1, 0.06), 0.05, 5, '#d5d9da'); K.pipe('paint', on(0.6, base + 0.65, 0.05), on(D * 0.55, top - 0.2, 0.05), 0.05, 5, '#d5d9da');
  const o = D * 0.72, z = Math.max(low, C.groundZ(...F.ground(q, o + 0.6))); if (slope(o) - z > 2.7) { K.face('paint', turned([on(o, z, 0.03), on(o + 1.2, z, 0.03), on(o + 1.2, z + 2.15, 0.03), on(o, z + 2.15, 0.03)]), '#4b5a63'); K.pipe('lamp', on(o + 0.3, z + 2.4, 0.08), on(o + 0.9, z + 2.4, 0.08), 0.04, 4); }
}

/** A permanent stand under a roof on steel trusses. */
export function covered(C, site, st, o) {
  const K = site.kitAt(st.front[0], st.front[1]), { F, low } = straight(C, st.front), l = F.l, deep = Math.min(0.92, (st.depth - 1.6) / o.rows), D = 0.6 + o.rows * deep, top = o.base + o.rows * o.rise, bays = Math.round(l / 9.7), w = l / bays, H = top + (o.boxes ? 7.6 : 5.6);
  for (let s = 0; s < l - 1; s += l / Math.round(l / 20)) { const folk = []; tier(K, F, folk, { s: [s + 0.05, s + l / Math.round(l / 20)], o: 0.6, h: o.base, rows: o.rows, deep, rise: o.rise, gap: w, full: o.full, seat: o.seat }); site.blocks.push(folk); }
  K.box('concrete', F, [0, l], [-0.05, 0.6], [low, o.base + 0.1]); rail(K, F, [0, l], 0.1, o.base + 0.1, false); K.box('concrete', F, [0, l], [D, D + 2.4], [top - 0.3, top]);
  for (let s = 0.6, k = o.print; s < l - 4; s += w * 2, k += 5) banner(site.cloths, (u, q, h) => F.at(u, -0.12 - q * 0.3, h), s, Math.min(l - 0.4, s + w * 2 - 0.5), o.base - 1.5, o.base - 0.05, k % 8, true);
  K.box('ribbed', F, [0, l], [D + 2.4, D + 2.6], [low, H - 1.2], (o.clad || '#767e86'), 'tb'); for (const s of [0, l]) endWall(C, K, F, s ? s + 0.07 : -0.07, s > 0, { D, top, H, low, base: o.base });
  if (o.boxes) { // glass boxes along the back, under the roof
    K.box('concrete', F, [0, l], [D - 0.6, D + 2.4], [top + 2.7, top + 3.05]); K.box('glass', F, [0.4, l - 0.4], [D - 0.2, D - 0.05], [top + 3.05, H - 1.3]); K.box('glass', F, [0.4, l - 0.4], [D + 0.9, D + 1], [top, top + 2.7]); for (let s = 0; s <= l; s += w / 3) K.pipe('paint', F.at(s, D - 0.24, top), F.at(s, D - 0.24, H - 1.2), 0.06, 4, '#d9dcde'); }
  // steel: a column and a cantilevered truss at every bay, the roof laid on top, falling towards the back
  const back = D + 2.2, tip = -2.4, edge = (q) => H + (o.fall ?? 1.9) * (1 - (q - tip) / (back + 1.4 - tip)); for (let i = 0; i <= bays; i++) {
    const s = Math.min(l - 0.2, Math.max(0.2, i * w)), P = (q, h) => F.at(s, q, h), under = (q) => edge(q) - 0.25 - 1.7 * Math.max(0, (q - tip) / (back - tip)); K.pipe('paint', P(back, low), P(back, edge(back)), 0.24, 6, PIPE); K.pipe('paint', P(D * 0.62, o.base + 0.62 * o.rows * o.rise), P(D * 0.62, under(D * 0.62)), 0.17, 6, PIPE);
    K.pipe('paint', P(tip, edge(tip) - 0.2), P(back, edge(back) - 0.2), 0.12, 5, PIPE); K.pipe('paint', P(tip, under(tip)), P(back, under(back)), 0.1, 5, PIPE); for (let k = 0; k < 7; k++) { const a = tip + ((back - tip) * k) / 7, b = tip + ((back - tip) * (k + 1)) / 7; K.pipe('paint', P(a, edge(a) - 0.2), P(b, under(b)), 0.055, 4, PIPE); K.pipe('paint', P(b, under(b)), P(b, edge(b) - 0.2), 0.055, 4, PIPE); }
    K.face('ribbed', [P(tip, edge(tip) + 0.55), P(back + 1.4, edge(back + 1.4) + 0.55), P(back + 1.4, edge(back + 1.4)), P(tip, edge(tip))], o.rib);
    if (i < bays) { const e = i * w + w; for (const [h, m, c] of [[0.1, 'ribbed', o.roof], [-0.02, 'ribbed', '#7e8286']]) K.face(m, [F.at(i * w, tip, edge(tip) + h), F.at(e, tip, edge(tip) + h), F.at(e, back + 1.4, edge(back + 1.4) + h), F.at(i * w, back + 1.4, edge(back + 1.4) + h)], c); lamps(K, F, [[i * w + w / 2, D * 0.3, edge(D * 0.3) - 0.1, 0.4]]); } }
  K.box('paint', F, [-0.2, l + 0.2], [tip - 0.15, tip], [edge(tip) - 0.4, edge(tip) + 0.6], o.rib);
}


/** Everything smaller, by its footprint: white event tents on the grass, metal sheds, and houses with pitched roofs further out. */
export function small(C, site, { taken = new Set(), special = () => false, tall = 20 }) { // special(k, ...) draws a building of its own and says so
  C.scenery.buildings.forEach((b, k) => {
    if (taken.has(k) || b.h >= tall) return; const K = site.townAt(b.p[0], b.p[1]), P = []; for (let i = 0; i < b.p.length; i += 2) P.push([b.p[i], b.p[i + 1]]); let best = null; // the tightest rectangle round the footprint
    P.forEach((p, i) => { const q = P[(i + 1) % P.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 1) return; const u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const [x, y] of P) { const a = x * u[0] + y * u[1], c = -x * u[1] + y * u[0]; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, c); b1 = Math.max(b1, c); } const area = (a1 - a0) * (b1 - b0); if (!best || area < best.area) best = { area, u, a0, a1, b0, b1 }; }); if (!best) return;
    let { u, a0, a1, b0, b1 } = best; if (b1 - b0 > a1 - a0) { u = [-u[1], u[0]]; [a0, a1, b0, b1] = [b0, b1, -a1, -a0]; } const at = (a, c) => [u[0] * a - u[1] * c, u[1] * a + u[0] * c], l = a1 - a0, w = b1 - b0, near = Math.hypot(at((a0 + a1) / 2, 0)[0] - 150, 0) < 1500; if (l < 2.5 || w < 2) return;
    const zs = P.map(([x, y]) => C.groundZ(x, y)), low = Math.min(...zs), z = Math.min(Math.max(...zs), low + 9), /* on a step in the height data a house would stand on a tower */ lo = low - z - 0.6, F = frame(at(a0, b1), at(a1, b1), z), n = Math.abs(Math.round(P[0][0] * 7 + P[0][1] * 3)), area = l * w; // frame runs along the long side, outward is across
    const gable = (roof, wall, eave, rise, over, colour, tint) => { K.box(wall, F, [0, l], [0, w], [lo, eave], tint, 'tb'); for (const s of [0, l]) K.face(wall, s ? [F.at(s, w, eave), F.at(s, 0, eave), F.at(s, w / 2, eave + rise)] : [F.at(s, 0, eave), F.at(s, w, eave), F.at(s, w / 2, eave + rise)], tint); const e = -over, d = eave - (over * rise) / (w / 2); K.face(roof, [F.at(l + over, e, d), F.at(e, e, d), F.at(e, w / 2, eave + rise), F.at(l + over, w / 2, eave + rise)], colour); K.face(roof, [F.at(e, w - e, d), F.at(l + over, w - e, d), F.at(l + over, w / 2, eave + rise), F.at(e, w / 2, eave + rise)], colour); };
    if (special(k, { F, l, w, lo, n, P, gable, at, a0, a1, b0 })) return;
    if (area > 330 || (b.h > 8 && area > 90)) { const h = Math.min(b.h, 4 + Math.sqrt(area) * 0.13), t = ['#ffffff', '#e8e2d4', '#c9d0d4', '#d9cdb8'][n % 4]; gable('ribbed', near && n % 3 === 0 ? 'white' : 'ribbed', h, w * 0.09, 0.3, '#f3f3f0', t); for (let s = 4; s < l - 5; s += 9) { K.box('dark', F, [s, s + 3.6], [-0.05, 0.02], [0, Math.min(3.8, h - 0.4)]); } }
    else { const t = ['#fff8ea', '#e2d6bd', '#d6d8d4', '#c9b79a', '#b9c4c6', '#e9e4da'][n % 6], h = b.h > 6 ? 5 : 2.8; gable(n % 5 === 0 ? 'ribbed' : 'shingle', n % 7 === 0 ? 'stone' : 'white', h, Math.min(2.6, w * 0.26), 0.45, null, t); if (near) for (let s = 1.3; s < l - 1.6; s += 3.3) for (const o of [[-0.04, 0.01], [w - 0.01, w + 0.04]]) K.box('glass', F, [s, s + 1.3], o, [0.9, 2.2]); }
  });
}
export const inside = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if (b > y !== e > y && x < ((d - a) * (y - b)) / (e - b) + a) c = !c; } return c; };
export function marquee(K, F, l, w, lo, tents, n) { // white event tents: a frame, clear sides, and a taut peaked roof for every bay
  const nb = Math.max(1, Math.round(l / 10)), nw = Math.max(1, Math.round(w / 12)), a = l / nb, c = w / nw, H = 2.9 + (n % 5) * 0.28, peak = 1.7 + (n % 4) * 0.55, open = n % 3 === 0; K.box('concrete', F, [-0.5, l + 0.5], [-0.5, w + 0.5], [lo, 0.12]); if (!open) for (const o of [0, w]) K.box(n % 2 ? 'pane' : 'membrane', F, [0, l], [o - 0.02, o + 0.02], [0.1, H], null, 'tb'); for (const s of [0, l]) K.box('membrane', F, [s - 0.02, s + 0.02], [0, w], [0.1, H], null, 'tb');
  for (let i = 0; i <= nb; i++) for (const o of [0, w]) K.pipe('paint', F.at(i * a, o, 0), F.at(i * a, o, H), 0.09, 5, PIPE);
  for (let i = 0; i < nb; i++) for (let j = 0; j < nw; j++) { const pos = [], uv = [], idx = [], N = 8, base = tents.p.length / 3; for (let q = 0; q <= N; q++) for (let t = 0; t <= N; t++) { const x = (t / N) * 2 - 1, y = (q / N) * 2 - 1, d = Math.max(Math.abs(x), Math.abs(y)), p = F.at((i + (x + 1) / 2) * a, (j + (y + 1) / 2) * c, H + peak * (1 - d) ** (1.3 + (n % 3) * 0.35) + 0.05); tents.p.push(p.x, p.y, p.z); tents.u.push(x, y); if (q && t) { const b = base + q * (N + 1) + t, e = b - N - 1; tents.i.push(e - 1, e, b - 1, e, b, b - 1); } } }
}

/** Everything a circuit builds for itself, gathered by material: `near` for buildings, `lattice` for open steelwork, `town` for whatever stands further out. */
export class Site {
  constructor(C, flood, prints) {
    const two = { side: THREE.DoubleSide }; Object.assign(this, { C, flood, prints, group: new THREE.Group(), near: new Kit(SCALE), lattice: new Kit(SCALE), town: new Kit(SCALE), cells: new Map(), streets: new Map(), blocks: [], cloths: { p: [], u: [], c: [], i: [] }, flags: [], tents: { p: [], u: [], i: [] } });
    this.M = Object.assign(materials(flood), { cloth: flooded(sunThrough(new THREE.MeshStandardMaterial({ color: 0xece8dc, roughness: 0.8, vertexColors: true, ...two }), 0.5, [1, 0.97, 0.9]), flood, 0.35), veil: new THREE.MeshStandardMaterial({ color: 0xa8121a, roughness: 0.45, emissive: 0xff1a12, emissiveIntensity: 0, vertexColors: true }) });
    this.canvas = flooded(sunThrough(new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.7, ...two, emissive: 0xffe7c6, emissiveIntensity: 0 }), 0.35, [1, 0.98, 0.93]), flood, 0.3);
  }
  /** A kit of its own for every 300 m of land, so that stands out of view are not drawn. */
  kitAt(x, y) { const k = `${Math.floor(x / 300)},${Math.floor(y / 300)}`; if (!this.cells.has(k)) this.cells.set(k, new Kit(SCALE)); return this.cells.get(k); }
  /** The same for the houses all round: small cells near the circuit, wide ones further out, where a few cover the whole view. */
  townAt(x, y) { const size = Math.max(Math.abs(x), Math.abs(y)) < 1500 ? 500 : 2500, k = `${size},${Math.floor(x / size)},${Math.floor(y / size)}`; if (!this.streets.has(k)) this.streets.set(k, new Kit(SCALE)); return this.streets.get(k); }
  mesh(geo, mat, cast = true) { const o = new THREE.Mesh(geo, mat); o.castShadow = cast; o.receiveShadow = true; this.group.add(o); return o; }
  /** Turns what was gathered into meshes, crowds and flags. */
  finish(time) {
    const { M, group: g, cloths, tents, prints, flood } = this; this.near.meshes(M, g, (m) => m !== 'pane' && m !== 'lamp'); for (const kit of [this.lattice, ...this.cells.values(), ...this.streets.values()]) kit.meshes(M, g, (m) => m !== 'pane'); this.town.meshes(M, g, (m) => m !== 'pane'); if (tents.p.length) this.mesh(geometry(tents.p, tents.i, { uv: [tents.u, 2] }), this.canvas);
    const print = flooded(sunThrough(new THREE.MeshStandardMaterial({ roughness: 0.8, vertexColors: true, side: THREE.DoubleSide, map: canvasTexture(2048, 1024, (c, w, h) => { const H = h / PRINT_ROWS; c.textAlign = 'center'; c.textBaseline = 'middle'; prints.forEach(([bg, fg, words], k) => { c.fillStyle = bg; c.fillRect(0, k * H, w, H); c.fillStyle = fg; c.font = `700 ${H * 0.6}px ${FONT}`; for (let q = 0; q < 2; q++) c.fillText(words, ((q + 0.5) * w) / 2, (k + 0.54) * H, w / 2 - 60); }); for (let k = 0; k < 900; k++) { c.fillStyle = `rgba(${r() < 0.5 ? '30,26,20' : '235,230,220'},${0.02 + 0.05 * r()})`; c.beginPath(); c.ellipse(r() * w, r() * h, 6 + 60 * r(), 3 + 16 * r(), r() * 3, 0, 7); c.fill(); } }) }), 0.25, [1, 1, 1]), flood, 0.3);
    if (cloths.p.length) this.mesh(geometry(cloths.p, cloths.i, { uv: [cloths.u, 2], color: [cloths.c, 3] }), print); g.add(makeFlags(this.flags, time, flood));
    const chunks = []; for (const b of this.blocks) if (b.length) { const c = makeCrowd(b, time); g.add(c.group); chunks.push(c); } return chunks;
  }
  update(night) { this.M.glass.emissiveIntensity = 0.9 * night; this.M.lamp.emissiveIntensity = 1.2 + 5 * night; this.M.veil.emissiveIntensity = 0.55 * night; this.canvas.emissiveIntensity = 0.12 * night; }
}
