// Sets right what the map of trees (woods.bin) has wrong in a stretch of the lap. The satellite shows crowns from above: how high they are is a guess, and a bank in shade can pass for a wood. Pictures from the cars show both.
import { hash } from './stands.js';

const EVERY = 8; // stations between two that are tried first; T.locate searches as many to each side of the best one

/** The trees that are left, changed where a rule says so. trees: [x, y, height, kind, ...]; the list itself stays as it is.
 * rules: [from, to, side, near, far, height, kept, kinds?], and the first one that fits a tree counts.
 * from, to: metres of the lap (0 to T.length: all of it). side: 1 left, -1 right, 0 both. near, far: metres from the white line.
 * height: what the height is multiplied by, a little different for each tree. kept: share of the trees that stay, 0 to 1. kinds: numbers of the pictures in woods.js they become. */
export function pruned(T, trees, rules = []) {
  if (!rules.length) return trees;
  const plans = rules.map(([from, to, side, near, far, height, kept, kinds]) => {
    const span = to - from >= T.length ? T.length : (to - from + T.length) % T.length, first = Math.floor(from / T.step), at = Array.from({ length: Math.ceil(span / T.step / EVERY) + 1 }, (_, k) => (first + k * EVERY) % T.n), X = at.map((i) => T.x[i]), Y = at.map((i) => T.y[i]), reach = far + 40; // the road's own width and the bend between two stations
    return { from, span, side, near, far, height, kept, kinds, at, box: [Math.min(...X) - reach, Math.max(...X) + reach, Math.min(...Y) - reach, Math.max(...Y) + reach] };
  }), L = {};
  const fits = ({ from, span, side, near, far, at, box }, x, y) => {
    if (x < box[0] || x > box[1] || y < box[2] || y > box[3]) return false;
    let best = 0, least = Infinity; for (const i of at) { const d = (T.x[i] - x) ** 2 + (T.y[i] - y) ** 2; if (d < least) { least = d; best = i; } }
    T.locate(x, y, best, L); const off = Math.abs(L.d) - (L.d > 0 ? L.wl : L.wr); return (L.s - from + T.length) % T.length <= span && side * L.d >= 0 && off >= near && off < far;
  };
  return trees.flatMap((tree) => {
    const [x, y, h, kind, ...more] = tree, plan = plans.find((p) => fits(p, x, y)); if (!plan) return [tree]; if (hash(x, y) >= plan.kept) return [];
    return [[x, y, h * plan.height * (plan.height === 1 ? 1 : 0.8 + 0.4 * hash(y, x)), plan.kinds ? plan.kinds[Math.floor(hash(x + 0.5, y) * plan.kinds.length)] : kind, ...more]];
  });
}
