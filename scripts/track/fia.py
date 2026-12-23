"""Check a circuit against the FIA's own map and read the official lines off it.   python scripts/track/fia.py <id> <competition notes.pdf> [page]
The FIA publishes "Competition Notes - Circuit Map" for every race (fia.com, event documents); the map is its second page and drawn to scale. This lays the built centreline over it (moved, turned and scaled, never bent),
says how far apart the two are, and prints in metres from the finish line: the straight-mode zones (red: normal grip, blue: low grip), the overtake lines (green), and the timing and safety-car lines (black).
data-raw/<id>/fia.jpg shows it: centreline magenta, pit lane orange; fia-worst.jpg is the place where the two differ most. Where another line crosses a zone the reading breaks in two: look at the picture before copying numbers into straightMode or ers.overtake."""
import sys, json, subprocess, os, numpy as np, cv2
from scipy.optimize import least_squares
ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
cid, pdf = sys.argv[1:3]; page = sys.argv[3] if len(sys.argv) > 3 else '2'; raw = f'{ROOT}/data-raw/{cid}'; os.makedirs(raw, exist_ok=True)
subprocess.run(['pdftoppm', '-r', '400', '-f', page, '-l', page, '-png', '-singlefile', pdf, f'{raw}/fia'], check=True)
sheet = cv2.imread(f'{raw}/fia.png'); os.remove(f'{raw}/fia.png'); h = len(sheet); im = sheet[int(h * .19):int(h * .885)]  # without the heading and the footer
b, g, r = (im[..., k].astype(int) for k in range(3)); grey = (abs(r - g) < 9) & (abs(b - g) < 9) & (g > 120) & (g < 246)
ink = dict(red=(r > 190) & (g < 80) & (b < 80), blue=(b > 190) & (r < 80), green=(g > 190) & (r < 110) & (b < 80), black=(r < 70) & (g < 70) & (b < 70))

# ---- the road on the map is the biggest connected grey or striped shape; its middle is the ridge of the distance to its edges
m = cv2.morphologyEx(((grey | ink['red'] | ink['blue']) * 255).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
n, label, box, _ = cv2.connectedComponentsWithStats(m); road = (label == max(range(1, n), key=lambda q: box[q, 2] * box[q, 3])).astype(np.uint8)
inside = cv2.distanceTransform(road, cv2.DIST_L2, 5); peak = inside >= cv2.dilate(inside, np.ones((3, 3))) - 1e-3; half = np.percentile(inside[peak & (inside > 0)], 60)
off_middle = cv2.GaussianBlur(cv2.distanceTransform(1 - (peak & (inside > half * .75)).astype(np.uint8), cv2.DIST_L2, 5), (0, 0), 1.5)
def at(image, u): return cv2.remap(image.astype(np.float32), u[:, 0].astype(np.float32), u[:, 1].astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=400).ravel()

# ---- lay the built centreline on it: try every direction, then settle the best few
T = json.load(open(f'{ROOT}/public/tracks/{cid}/track.json')); step = T['step']; mine = np.c_[T['x'], -np.array(T['y'])]; some = mine[::12]; mid = mine[::4].mean(0)
def place(p, pts): s, t, x, y = p; c, z = np.cos(t) * s, np.sin(t) * s; d = pts - mid; return np.c_[c * d[:, 0] - z * d[:, 1] + x, z * d[:, 0] + c * d[:, 1] + y]
ys, xs = np.nonzero(road); q = np.c_[xs, ys]; centre = q.mean(0); size = lambda v, c: np.sqrt(((v - c) ** 2).sum(1).mean()); s0 = size(q, centre) / size(mine, mid)
tries = sorted((np.minimum(at(off_middle, place((s0 * e, t, *centre), some)), 80).mean(), s0 * e, t) for t in np.linspace(0, 2 * np.pi, 180, endpoint=False) for e in (.94, .97, 1, 1.03, 1.06)); starts = []
for c in tries:
    if all(abs((c[2] - k[2] + np.pi) % (2 * np.pi) - np.pi) > .15 for k in starts): starts.append(c)
    if len(starts) == 4: break
limits = ([s0 * .88, -9, *(centre - 300)], [s0 * 1.12, 9, *(centre + 300)])
def settle(x, pts, soft, d): return least_squares(lambda p: at(off_middle, place(p, pts)), x, bounds=limits, x_scale=[s0 * .01, .01, 5, 5], loss='soft_l1', f_scale=soft, diff_step=d, max_nfev=60)
fit = settle(min((settle([s, t, *centre], some, 10, 3e-3) for _, s, t in starts), key=lambda o: o.cost).x, mine[::4], 3, 3e-4).x; scale = fit[0]; U = place(fit, mine); apart = at(off_middle, U) / scale
print(f'{cid}: {np.median(apart):.1f} m from the FIA\'s middle of the road (median), 9 in 10 within {np.percentile(apart, 90):.1f} m, worst {apart.max():.1f} m at {apart.argmax() * step:.0f} m')

# ---- lines drawn on or across the road, in metres from the finish
N = len(U); along = np.roll(U, -3, 0) - np.roll(U, 3, 0); along /= np.hypot(*along.T)[:, None]; side = np.c_[-along[:, 1], along[:, 0]]; reach = np.arange(-half * 1.6, half * 1.6 + .1); shift = reach[np.array([at(inside, U + side * v) for v in reach]).argmax(0)]
shift = np.convolve(np.r_[shift[-10:], shift, shift[:10]], np.ones(21) / 21, 'valid'); middle = U + side * shift[:, None]
def runs(colour, gap, least):
    on = np.flatnonzero(np.max([at(ink[colour], middle + side * v) for v in np.arange(-half * .55, half * .56)], 0) > .5); out = []
    for i in on:
        if out and i - out[-1][1] <= gap: out[-1][1] = i
        else: out.append([i, i])
    if len(out) > 1 and out[0][0] + N - out[-1][1] <= gap: out[0][0] = out.pop()[0]  # across the finish line
    return [[round(a * step), round(z * step)] for a, z in out if (z - a) % N * step >= least]
for colour, name, gap, least in [('red', 'straight mode', 14, 60), ('blue', 'straight mode, low grip', 14, 60), ('green', 'overtake detection and activation', 6, 0), ('black', 'timing and safety-car lines', 6, 0)]: print(f'  {name}: {runs(colour, gap, least)}')
print('  in the game now: straight mode', T['modes'], 'overtake', (T.get('ers') or {}).get('overtake'), 'sectors', [round(v) for v in T['sectors']])
view = im.copy()
for x, y in U[::2]: cv2.circle(view, (int(x), int(y)), 2, (200, 0, 200), -1)
for k in range(0, N, int(500 / step)): cv2.putText(view, str(round(k * step)), tuple(int(v) for v in U[k] + side[k] * 60), 0, 1.4, (200, 0, 200), 3)
if os.path.exists(f'{ROOT}/public/tracks/{cid}/pit.json'):
    pit = json.load(open(f'{ROOT}/public/tracks/{cid}/pit.json'))
    for x, y in place(fit, np.c_[pit['x'], -np.array(pit['y'])]): cv2.circle(view, (int(x), int(y)), 2, (0, 120, 255), -1)
x, y = (int(v) for v in U[apart.argmax()]); w = int(140 * scale); cv2.imwrite(f'{raw}/fia-worst.jpg', view[max(0, y - w):y + w, max(0, x - w):x + w])
cv2.imwrite(f'{raw}/fia.jpg', cv2.resize(view, None, fx=.45, fy=.45, interpolation=cv2.INTER_AREA))
