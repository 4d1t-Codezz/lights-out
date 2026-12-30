// The light system of street races at night (Singapore, Las Vegas): lamps on a lattice truss that runs beside the track, all on one side, so that they never shine in a driver's eyes.
// Real, for Singapore: 10 m up, a pylon every 32 m, a lamp every 4 m. For Las Vegas, by the same makers, the pictures show the same.
import * as THREE from 'three';
import { beside, frame } from './build.js';
import { lamp } from './lamps.js';
import { glowing } from './neon.js';
import { flooded } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, z, -y), lerp = (a, b, t) => a + (b - a) * t;
/** beam is the lit face of a lamp: its emissiveIntensity goes up after dark. */
export const trussMaterials = (flood) => ({ truss: flooded(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.5, roughness: 0.45 }), flood, 0.3), lampBack: flooded(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }), flood, 0.3), beam: glowing() });
/** list: [from, to, side] in metres along the lap; side 1 is the left. avoid(x, y): spots where no pylon can stand. */
export function trusses(C, site, list, { H = 10, avoid = () => false } = {}) {
  const T = C.track, GREY = '#b7bcc0', over = (x, y) => C.scenery.bridges.some((b) => { for (let i = 0; i + 3 < b.p.length; i += 2) { const [ax, ay, bx, by] = b.p.slice(i, i + 4), l2 = (bx - ax) ** 2 + (by - ay) ** 2, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l2)); if (Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t) < b.w / 2 + 3) return true; } return false; });
  for (const [from, to, side] of list) { const n = Math.round((to - from) / 32), posts = Array.from({ length: n + 1 }, (_, k) => { const s = (from + ((to - from) * k) / n) % T.length, [x, y] = beside(T, s, side, 1.5), c = T.posAt(s), g = C.groundZ(x, y); return { x, y, g, in: [Math.sin(c.hd) * side, -Math.cos(c.hd) * side], off: over(x, y) || avoid(x, y), c }; });
    posts.forEach((p, k) => { if (p.off) return; const K = site.kitAt(p.x, p.y), q = (u, v, h) => V(p.x + u, p.y + v, p.g + h), C3 = [[0.35, 0], [-0.2, 0.32], [-0.2, -0.32]]; for (const [u, v] of C3) K.pipe('truss', q(u, v, -0.4), q(u, v, H + 0.7), 0.035, 4, GREY); for (let h = 0; h < H; h += 1) C3.forEach(([u, v], i) => { const [m, w] = C3[(i + 1) % 3]; K.pipe('truss', q(u, v, h), q(m, w, h + 1), 0.018, 3, GREY); }); K.box('concrete', frame([p.x - 0.7, p.y], [p.x + 0.7, p.y], p.g), [0, 1.4], [-0.7, 0.7], [-0.4, 0.45], '#9c9b95');
      const o = posts[k + 1]; if (!o || o.off || Math.hypot(o.x - p.x, o.y - p.y) > 44) return; const l = Math.hypot(o.x - p.x, o.y - p.y), F = frame([p.x, p.y], [o.x, o.y], 0), dir = side > 0 ? 1 : -1, hz = (s) => lerp(p.g, o.g, s / l) + H, at = (s, e, h) => F.at(s, dir * e, hz(s) + h); if (l < 5) return; for (let i = 1; i < 5; i++) if (over(...F.ground((l * i) / 5, 0))) return; const m = Math.max(2, Math.round(l / 2));
      for (const [e, h] of [[0.4, 0], [-0.4, 0], [0, 0.7]]) K.pipe('truss', at(0, e, h), at(l, e, h), 0.04, 4, GREY); for (let i = 0; i < m; i++) { const a = (i * l) / m, b = ((i + 1) * l) / m; for (const e of [-0.4, 0.4]) K.pipe('truss', at(a, i % 2 ? e : 0, i % 2 ? 0 : 0.7), at(b, i % 2 ? 0 : e, i % 2 ? 0.7 : 0), 0.02, 3, GREY); K.pipe('truss', at(a, i % 2 ? 0.4 : -0.4, 0), at(b, i % 2 ? -0.4 : 0.4, 0), 0.018, 3, GREY); }
      for (const t of [0.25, 0.75]) { const [x, y] = F.ground(l * t, dir * 0.6); C.lamps.push(lamp({ x, y, z: hz(l * t) - 0.4, aim: [...p.in, -1], wide: -0.05, reach: 50 })); } // four lamps count as one
      for (let a = 2; a < l - 0.5; a += 4) { const f = (t, e, h) => at(a + t, 0.55 + e, h - 0.15); K.face('lampBack', [f(-0.36, 0.05, 0.1), f(0.36, 0.05, 0.1), f(0.36, -0.12, -0.55), f(-0.36, -0.12, -0.55)], '#2a2d31'); K.face('beam', [f(-0.33, 0.07, 0.07), f(0.33, 0.07, 0.07), f(0.33, -0.1, -0.52), f(-0.33, -0.1, -0.52)], '#f4f6ff'); K.box('lampBack', { at: (t, e, h) => f(t, e, h) }, [-0.36, 0.36], [-0.4, -0.05], [-0.3, 0.05], '#33373b'); } }); }
}
