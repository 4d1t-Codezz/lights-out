"""Walls between two roads of one lap that run side by side, where the first pass left the ground between them open.
data-raw/.venv/bin/python -I scripts/track/23_divide.py <id> [--write]     Reads `divide` in circuits/<id>.json: [[from, to, half, shift], ...] puts a wall midway between the road at those metres of the lap and the other road beside it, half: metres from its middle to its face, shift: metres towards the other road (0 when left out); [[[x, y], [x, y], ...], half] follows points on the ground. A road that would touch the wall gets narrower there. Run it after 5_build.py. Without --write it only says what it would do."""
import gzip, json, sys, numpy as np, contourpy
from scipy.ndimage import gaussian_filter
id_ = sys.argv[1]; D = f'public/tracks/{id_}/'; j = json.load(open(D + 'track.json')); g = j['ground']; w, h, m = g['w'], g['h'], g['g']; n, step = j['n'], j['step']
raw = np.frombuffer(gzip.decompress(open(D + 'ground.bin', 'rb').read()), np.uint8).copy(); sd = raw[w * h:2 * w * h].reshape(h, w)  # a view: changing it changes raw
X, Y, wl, wr = (np.array(j[k], float) for k in ('x', 'y', 'wl', 'wr')); APART = 200  # metres along the lap that make it another road
EDGE, EASE = .9, 12  # metres from the painted edge to the face of the wall; stations over which a road gets narrower
def middle(a, b, shift=0):
    out = []
    for s in np.arange(a, b + 1, 4.):
        i = int(round(s / step)) % n; along = np.abs(np.arange(n) - i) * step; along = np.minimum(along, n * step - along); d = np.hypot(X - X[i], Y - Y[i]); d[along < APART] = 1e9; k = int(d.argmin()); u = np.array([X[k] - X[i], Y[k] - Y[i]]) / d[k]
        def edge(i, u): t = np.array([X[(i + 1) % n] - X[i - 1], Y[(i + 1) % n] - Y[i - 1]]); return wl[i] if t[0] * u[1] - t[1] * u[0] > 0 else wr[i]
        out.append(np.array([X[i], Y[i]]) + u * ((edge(i, u) + d[k] - edge(k, -u)) / 2 + shift))
    P = np.array(out); return np.array([P[max(0, q - 1):q + 2].mean(0) for q in range(len(P))])
def make_room(P, half):  # the AI drivers steer by the edges of the road, so no edge may lie under the wall
    d = away(P, X, Y); near = P[np.hypot(P[:, None, 0] - X, P[:, None, 1] - Y).argmin(0)]; left = (np.roll(X, -1) - np.roll(X, 1)) * (near[:, 1] - Y) - (np.roll(Y, -1) - np.roll(Y, 1)) * (near[:, 0] - X) > 0
    for name, wide, here in (('left', wl, left), ('right', wr, ~left)):
        cut = np.where(here, np.maximum(0, wide - (d - half - EDGE)), 0); most = np.max([np.roll(cut, q) for q in range(-EASE, EASE + 1)], 0); cut = np.mean([np.roll(most, q) for q in range(-EASE, EASE + 1)], 0)
        if cut.max() > .01: print(f'  {name} edge moved in by up to {cut.max():.2f} m over {(cut > .01).sum() * step:.0f} m, narrowest road {(wl + wr - cut)[cut > .01].min():.1f} m'); wide -= cut
def away(P, x, y):  # distance to a chain of points
    d = np.full(np.shape(x), np.inf)
    for a, b in zip(P[:-1], P[1:]): v = b - a; t = np.clip(((x - a[0]) * v[0] + (y - a[1]) * v[1]) / max(v @ v, 1e-9), 0, 1); d = np.minimum(d, np.hypot(x - a[0] - t * v[0], y - a[1] - t * v[1]))
    return d
soft = gaussian_filter(sd.astype(np.float32), 3); crisp = np.zeros((h, w), bool)  # the outlines are drawn from distances kept in steps of 12 cm, so they are smoothed, but not where a thin wall would melt away
def lines(): return [np.stack([g['x0'] + (q[:, 0] + .5) * m, g['y0'] + (q[:, 1] + .5) * m], 1) for q in contourpy.contour_generator(z=np.where(crisp, sd, soft)).lines(128.)]
def thin(P, tol=.06):  # drops points that lie on a straight line
    if len(P) < 3: return P
    a, b = P[0], P[-1]; v = b - a; l = np.hypot(*v); d = np.hypot(*(P - a).T) if l < 1e-6 else np.abs((P[:, 0] - a[0]) * v[1] - (P[:, 1] - a[1]) * v[0]) / l; k = int(d.argmax())
    return np.array([a, b]) if d[k] < tol else np.vstack([thin(P[:k + 1], tol)[:-1], thin(P[k:], tol)])
sys.setrecursionlimit(10000); cfg = json.load(open(f'scripts/track/circuits/{id_}.json')); walls = [np.array(q).reshape(-1, 2) for q in j['walls']]
for item in cfg['divide']:
    P, half = (np.array(item[0], float), item[1]) if isinstance(item[0], list) else (middle(*item[:2], *item[3:]), item[2]); x0, y0 = P.min(0) - half - 17; x1, y1 = P.max(0) + half + 17
    make_room(P, half)
    a, b = max(0, int((x0 - g['x0']) / m)), max(0, int((y0 - g['y0']) / m)); c, d = min(w, int((x1 - g['x0']) / m)), min(h, int((y1 - g['y0']) / m)); gx, gy = np.meshgrid(g['x0'] + (np.arange(a, c) + .5) * m, g['y0'] + (np.arange(b, d) + .5) * m)
    new = np.clip(np.round((away(P, gx, gy) - half) * 8 + 128), 0, 255).astype(np.uint8); sd[b:d, a:c] = np.minimum(sd[b:d, a:c], new); crisp[b:d, a:c] |= away(P, gx, gy) < half + 2; touch = lambda q: away(P, q[:, 0], q[:, 1]).min() < half + 1
    kept = [q for q in walls if not touch(q)]; added = [thin(q) for q in lines() if len(q) > 3 and touch(q)]; print(f'{id_}: {np.hypot(*np.diff(P, axis=0).T).sum():.0f} m of wall, {len(walls) - len(kept)} outlines replaced by {len(added)}'); walls = kept + added
if '--write' in sys.argv:
    j['wl'], j['wr'] = np.round(wl, 3).tolist(), np.round(wr, 3).tolist(); j['walls'] = [np.round(q, 2).ravel().tolist() for q in walls]; open(D + 'ground.bin', 'wb').write(gzip.compress(raw.tobytes(), 9, mtime=0)); json.dump(j, open(D + 'track.json', 'w'), separators=(',', ':')); print('written')
