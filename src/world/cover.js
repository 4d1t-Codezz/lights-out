// What lies beside the road, for the tyres. circuit.js and paint.js draw it from the settings of each circuit (`paint` and `fields` in src/world/look/<id>.js) over the plain map of the ground;
// from the same settings this works out what a wheel finds there. So grass on the picture is slippery, and paint and asphalt on the picture hold, whatever the older map says.
import { LAID, SURFACE_BY_ID } from '../sim/params.js';
import { outsideLane } from '../sim/pit.js';
import { pieces } from './paint.js';
import { lawnWidth } from './montreal.js';
import { kerbRuns, vergeWidths } from './suzuka.js';
import { PAINTED } from './interlagos.js';
import { smooth, toWall } from './util.js';

const ASPHALT = SURFACE_BY_ID.indexOf('asphalt'), GRASS = SURFACE_BY_ID.indexOf('grass'), GRAVEL = SURFACE_BY_ID.indexOf('gravel'), { STEP, MAP, HARD } = LAID;
/** The colours of strips and fields that stand for grass, bare earth or gravel. All others are paint, asphalt or concrete. A new earthy colour has to be named here or in test/cover.test.mjs, which looks for forgotten ones. */
export const LOOSE = {
  '#466026': GRASS, '#3f1f26': GRASS, '#cdc0a6': GRAVEL, // Melbourne: lawn, dyed grass, gravel
  '#4d602a': GRASS, '#50632b': GRASS, '#53652d': GRASS, '#4e622c': GRASS, '#6b6544': GRASS, '#5a5f33': GRASS, '#66633f': GRASS, '#525a2e': GRASS, // Monza: grass, and the thin grass and bare earth between the woods
  '#3f5316': GRASS, // Montreal: lawn
  '#5d5f38': GRASS, // Red Bull Ring: worn grass
  '#8a7d66': GRASS, '#4c5936': GRASS, // Shanghai: straw, lawn
  '#857f52': GRASS, // Zandvoort: dry grass and dust
  '#6d6645': GRASS, '#8f8778': GRAVEL, // Barcelona: dusty grass, gravel
  '#5f5a4c': GRASS, '#4f4f2a': GRASS, '#876c48': GRAVEL, // Silverstone: worn grass, grass, gravel
  '#33501f': GRASS, // Hungaroring: artificial grass
};
const kindOf = (colour) => LOOSE[colour] ?? HARD;

/** What is painted between the white line and the ground. sections: [from, to, side (1 left, -1 right, 0 both), { kerb, block, strip }]; strip: up to four bands behind the line or the kerb, [metres from the line where it ends (less than 0: from the strip's outer edge), colour, second colour in turns with the first].
 * sets: every kind of edge this circuit has; which: the one at each station on this side. */
export function edges(T, paint, side) {
  const plain = { kerb: paint.kerb, block: paint.block, strip: paint.strip ?? [[-0.2, paint.verge[0]], [99, paint.verge[1]]] }, sets = [plain, ...(paint.sections ?? []).map(([, , , o]) => ({ ...plain, ...o }))], which = new Float32Array(T.n);
  (paint.sections ?? []).forEach(([from, to, q], n) => { if (q && q !== side) return; const len = (((to - from) % T.length) + T.length) % T.length; for (let i = 0; i < T.n; i++) if ((((i * T.step - from) % T.length) + T.length) % T.length <= len) which[i] = n + 1; });
  return { sets, which };
}
/** How far the strip reaches from the white line: past the kerb where there is one, and with its last colour some way down the lip that runs to the ground (the ground lies about 0.1 m lower). */
export const stripEnd = (width, kerb) => Math.max(width, kerb + 0.12);
export const LIP = 0.45, SEEN = 0.35; // m: how wide the lip is, and how much of it stands above the ground

/** For the points of a band along the road: how far each is outside the pit lane, so that kerbs, painted strips and the white line stop where the lane opens. */
export function pitGap({ track: T, lane: L }) {
  const near = new Array(T.n); for (let i = 0; i < L.n; i++) { if (L.dig[i] > 0.02) continue; const c = Math.round(L.ms[i] / T.step), q = ((c % T.n) + T.n) % T.n; if (Math.hypot(L.x[i] - T.x[q], L.y[i] - T.y[q]) > T.wl[q] + T.wr[q] + 14) continue; for (let u = -8; u <= 8; u++) { const k = (q + u + T.n) % T.n, m = (near[k] ||= [i, i]); m[0] = Math.min(m[0], i); m[1] = Math.max(m[1], i); } }
  return (i, d) => { const m = near[i]; if (!m) return 9; const x = T.x[i] - T.ty[i] * d, y = T.y[i] + T.tx[i] * d; return Math.min(9, outsideLane(L, x, y, [Math.max(0, m[0] - 12), Math.min(L.n - 1, m[1] + 12)])); };
}

/** What some circuits lay over the strips themselves, in their own files. Per side a function that gives, for a station, [from, to, kind] in metres from the white line. */
export const OWN = {
  montreal: ({ track: T, lane }, side) => { // lawns, which come to a point where they end
    const wide = Array.from({ length: T.n }, (_, i) => lawnWidth(T, lane, i, side)), kerb = side > 0 ? T.kerbL : T.kerbR;
    return (i) => { let to = 99; for (let q = -4; q <= 4; q++) to = Math.min(to, wide[(i + q + T.n) % T.n] + Math.abs(q) * 0.7); return [kerb[i] > 0.5 ? kerb[i] + 0.5 : 0.02, to, GRASS]; };
  },
  suzuka: (C, side) => { // turf up to the line, ragged at both edges; and the painted rows behind the kerbs, which run on past their ends and taper off there (the sizes are those of kerbs() in suzuka.js)
    const T = C.track, wide = vergeWidths(C, side), edge = side > 0 ? T.wl : T.wr, painted = new Float32Array(T.n); for (const { from, to, w, out, side: q } of kerbRuns(T)) { if (q !== side) continue;
      const more = out ? 5 : 3, n = to - from + 2 * more, full = out ? 3.4 : w + 1.05; for (let k = 0; k <= n; k++) { const i = (from - more + k + T.n) % T.n, room = toWall(T, i, side, true) - edge[i] - 0.5; if (room > w && (out ? k >= more && k <= n - more : true)) painted[i] = Math.max(w + 0.06, Math.min(room, w + (full - w) * smooth(0, out ? 7 : 9, Math.min(k, n - k)))); } }
    return (i) => (painted[i] ? [0, painted[i], HARD] : [0.15, wide[i] > 0.45 ? wide[i] - 0.25 : 0, GRASS]);
  },
  interlagos: ({ track: T }, side) => (i) => { const s = i * T.step, q = PAINTED.find(([k, a, b]) => k === side && s >= a && s <= b); return [0, q ? q[3] : 0, HARD]; }, // blocks painted beyond the kerbs
};

/** Tells the track what the picture shows beside the road. C: as loadCircuit makes it, with surf and roadDist, the maps of the ground; look: the circuit's settings.
 * look.feels: { gravel: 'grass' }: a surface of the map that the picture turns into another one, by its colour alone.
 * map: the ground's surfaces with the painted fields laid over them. left, right: for every station a row of steps outwards from the edge of the road, each MAP (nothing laid there), HARD or the number of a loose surface. */
export function cover(C, look) {
  const { track: T, scenery: { paint }, surf, roadDist } = C, V = paint.vergeWidth, near = Math.max(0.5, V - 0.1) - 0.4, feels = Object.entries(look.feels ?? {}).map(([a, b]) => [SURFACE_BY_ID.indexOf(a), SURFACE_BY_ID.indexOf(b)]);
  let map = surf; if (look.fields?.length || feels.length) map = Uint8Array.from(surf); // the picture itself goes on being drawn from the plain map
  for (const [a, b] of feels) for (let k = 0; k < map.length; k++) if (map[k] === a) map[k] = b;
  for (const { P, c } of pieces(T, look.fields ?? [])) { const kind = kindOf(c); eachCell(P, T.g, (k) => { if ((roadDist[k] / 255 - 0.502) * 15.94 <= near) return; if (kind !== HARD) map[k] = kind; else if (map[k] === GRASS || map[k] === GRAVEL) map[k] = ASPHALT; }); }
  const gap = pitGap(C), own = OWN[look.own], rows = [1, -1].map((side) => {
    const kerb = side > 0 ? T.kerbL : T.kerbR, edge = side > 0 ? T.wl : T.wr, { sets, which } = edges(T, paint, side), laid = own?.(C, side), bands = sets.map(({ strip }) => strip.map(([to, c]) => [to, kindOf(c)]));
    return Array.from({ length: T.n }, (_, i) => {
      const kw = kerb[i] > 0.5 ? kerb[i] : 0, end = stripEnd(V, kw), seen = end + SEEN + STEP / 2, over = laid?.(i), row = []; for (let d = STEP / 2; d < Math.max(seen, over?.[1] ?? 0); d += STEP) {
        const band = bands[which[i]], kind = over && d >= over[0] && d < over[1] ? over[2] : d < seen ? (band.find(([to]) => d < (to < 0 ? to + end : to)) ?? band.at(-1))[1] : MAP; row.push(gap(i, side * (edge[i] + d)) < 0 ? MAP : kind);
      }
      return row;
    });
  }), wide = Math.max(...rows.flat().map((r) => r.length)), [left, right] = rows.map((R) => { const out = new Uint8Array(T.n * wide); R.forEach((row, i) => out.set(row, i * wide)); return out; });
  T.cover = { map, wide, left, right };
}
/** Calls f with the number of every cell of the ground map whose middle lies inside a polygon. */
function eachCell(P, { x0, y0, g, w, h }, f) {
  const Y = P.map((p) => p[1]), first = (v, o) => Math.ceil((v - o) / g - 0.5); for (let j = Math.max(0, first(Math.min(...Y), y0)); j < Math.min(h, first(Math.max(...Y), y0)); j++) {
    const y = y0 + (j + 0.5) * g, cuts = []; P.forEach(([ax, ay], n) => { const [bx, by] = P[(n + 1) % P.length]; if (ay > y !== by > y) cuts.push(((bx - ax) * (y - ay)) / (by - ay) + ax); }); cuts.sort((p, q) => p - q);
    for (let n = 0; n + 1 < cuts.length; n += 2) for (let i = Math.max(0, first(cuts[n], x0)); i < Math.min(w, first(cuts[n + 1], x0)); i++) f(j * w + i);
  }
}

/** Where the pictures of the real place show no gravel, the older map's gravel is asphalt, on the picture and under the tyres. */
export function withoutGravel(ground, json, look) { if (!look.noGravel) return; const n = json.ground.w * json.ground.h; for (let k = 0; k < n; k++) if (ground[k] === GRAVEL) ground[k] = ASPHALT; }
