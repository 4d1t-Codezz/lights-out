// Walks the lap of every circuit on both sides and lists where the grip beside the road is not what the picture shows.
//   node scripts/surfaces.mjs [track ...] [--map]     --map: the grip as the plain map of the ground has it, without what is drawn over it
// The picture is worked out here a second time and on its own, spot by spot, from the settings circuit.js and paint.js draw from; src/world/cover.js, which the game uses, is what gets checked. Only its list of loose colours and OWN, the layers a few circuits lay themselves, are taken over from there, so a mistake in those does not show here.
import fs from 'node:fs'; import { loadPit, loadTrack } from './load-track.mjs'; import { SURFACE, SURFACE_BY_ID } from '../src/sim/params.js'; import { outsideLane } from '../src/sim/pit.js';
import { LOOSE, OWN } from '../src/world/cover.js'; import { pieces } from '../src/world/paint.js'; import { PLACES } from '../src/world/places.js';
const LIP = 0.35, inside = (P, x, y) => P.reduce((odd, [ax, ay], i) => { const [bx, by] = P[(i + 1) % P.length]; return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !odd : odd; }, false);
export const circuits = () => fs.readdirSync(new URL('../public/tracks/', import.meta.url)).filter((d) => fs.existsSync(new URL(`../public/tracks/${d}/track.json`, import.meta.url)));
/** What is drawn `over` metres outside the edge of the road just after station i: { kind: 0 hard, 2 grass, 3 gravel, layer }. */
function picture(id, T, lane) {
  const look = PLACES[id] ?? {}, scenery = JSON.parse(fs.readFileSync(new URL(`../public/tracks/${id}/scenery.json`, import.meta.url))), paint = { ...scenery.paint, ...look.paint }, V = paint.vergeWidth, g = T.g, plain = paint.strip ?? [[-0.2, paint.verge[0]], [99, paint.verge[1]]], feels = (n) => { const to = look.feels?.[SURFACE_BY_ID[n]]; return to ? SURFACE_BY_ID.indexOf(to) : n; };
  const cells = new Map(), CELL = 8; pieces(T, look.fields ?? []).forEach((q) => { const X = q.P.map((p) => p[0]), Y = q.P.map((p) => p[1]); for (let a = Math.floor(Math.min(...X) / CELL); a <= Math.max(...X) / CELL; a++) for (let b = Math.floor(Math.min(...Y) / CELL); b <= Math.max(...Y) / CELL; b++) { const k = a + ',' + b; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(q); } });
  const C = { track: T, json: T.meta, lane, surf: T.surf, groundZ: () => 0 }, layers = Object.fromEntries([1, -1].map((side) => [side, OWN[look.own]?.(C, side) ?? (() => [0, 0, 0])])), own = (i, side, over) => { const [from, to, kind] = layers[side](i); return over >= from && over < to ? (kind > 1 ? kind : 0) : null; };
  const section = (i, side) => { let strip = plain; for (const [from, to, q, o] of paint.sections ?? []) if (o.strip && (!q || q === side) && (((i * T.step - from) % T.length) + T.length) % T.length <= (((to - from) % T.length) + T.length) % T.length) strip = o.strip; return strip; };
  const ground = (x, y) => { const u = (x - g.x0) / g.g - 0.5, v = (y - g.y0) / g.g - 0.5, a = Math.floor(u), b = Math.floor(v), p = u - a, q = v - b, n = [0, 0, 0, 0, 0]; for (const [c, d, f] of [[a, b, (1 - p) * (1 - q)], [a + 1, b, p * (1 - q)], [a, b + 1, (1 - p) * q], [a + 1, b + 1, p * q]]) n[feels(T.surf[d * g.w + c])] += f; return n[2] > 0.5 ? 2 : n[3] > 0.5 ? 3 : 0; }; // the picture mixes the four nearest squares of the map
  return (i, side, over) => {
    const o = own(i, side, over); if (o !== null) return { kind: o, layer: 'own' };
    const kerb = (side > 0 ? T.kerbL : T.kerbR)[i], end = Math.max(V, (kerb > 0.5 ? kerb : 0) + 0.12); if (over < end + LIP) { const strip = section(i, side), [, c] = strip.find(([to]) => over < (to < 0 ? to + end : to)) ?? strip.at(-1); return { kind: LOOSE[c] ?? 0, layer: 'strip' }; }
    const W = side > 0 ? T.wl : T.wr, p = T.posAt((i + 0.5) * T.step, side * ((W[i] + W[(i + 1) % T.n]) / 2 + over)); let f = null; for (const q of cells.get(Math.floor(p.x / CELL) + ',' + Math.floor(p.y / CELL)) ?? []) if (inside(q.P, p.x, p.y)) f = q; if (f) return { kind: LOOSE[f.c] ?? 0, layer: 'field' };
    return { kind: ground(p.x, p.y), layer: 'ground' };
  };
}
/** Every spot where the two differ: [metres along the lap, side, metres from the edge of the road, drawn, felt, layer]. Spots within half a square of the map of a border are left out: there the picture itself is a blend. */
export function walk(id, { every = 10, step = 0.25, reach = 15, map = false } = {}) {
  const T = loadTrack(id), lane = loadPit(id, T), drawn = picture(id, T, lane), out = [], o = {}, q = {}; let seen = 0; if (map) T.cover = null;
  for (let s = 0; s < T.length - every / 2; s += every) for (const side of [1, -1]) for (let over = step; over < reach; over += step) {
    const i = Math.round(s / T.step) % T.n, kerb = (side > 0 ? T.kerbL : T.kerbR)[i], W = side > 0 ? T.wl : T.wr, { x, y } = T.posAt((i + 0.5) * T.step, side * ((W[i] + W[(i + 1) % T.n]) / 2 + over)); if (over <= kerb + 0.01) continue;
    T.wall(x, y, o, { i, s: i * T.step }); if (o.d < 0.1 || outsideLane(lane, x, y) < 0.5) break; T.locate(x, y, T.nearest(x, y), q); if (Math.abs(q.i - i) > 8 && Math.abs(q.i - i) < T.n - 8) break; // the wall, the pit lane, another part of the lap
    const { kind, layer } = drawn(i, side, over), loose = layer === 'strip' || layer === 'own', near = loose ? [[0, -0.12], [0, 0.12]] : [[0, -0.36], [0, 0.36], [-1, 0], [1, 0]]; if (near.some(([a, b]) => drawn((i + a + T.n) % T.n, side, over + b).kind !== kind)) continue; seen++;
    T.locate(x, y, i, q); const S = T.surfaceAt(x, y, q.d, q), felt = S === SURFACE.grass ? 2 : S === SURFACE.gravel ? 3 : 0; if (S !== SURFACE.kerb && felt !== kind) out.push([i * T.step, side, over, kind, felt, layer]);
  }
  return { out, seen };
}
if (process.argv[1]?.endsWith('surfaces.mjs')) {
  const NAME = { 0: 'hard', 2: 'grass', 3: 'gravel' }, args = process.argv.slice(2), map = args.includes('--map'), ids = args.filter((a) => !a.startsWith('--')); for (const id of ids.length ? ids : circuits()) {
    const { out, seen } = walk(id, { map }), kinds = {}, spots = {}; for (const [s, side, over, a, b, layer] of out) { const k = `${NAME[a]} drawn (${layer}), ${NAME[b]} felt`; (kinds[k] ||= new Set()).add(s + ',' + side); if (over < 2) (spots[k] ||= new Set()).add(s + ',' + side); }
    console.log(`${id}: ${out.length} of ${seen} spots differ${out.length ? ': ' : ''}${Object.entries(kinds).map(([k, v]) => `${k} along ${v.size * 10} m of edge (${(spots[k]?.size ?? 0) * 10} m within 2 m of the line)`).join('; ')}`);
  }
}
