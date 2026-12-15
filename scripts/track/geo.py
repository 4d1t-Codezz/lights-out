"""Shared helpers: circuit config, local metres (x east, y north), satellite pixels, periodic track frames."""
import json, math, sys, os
import numpy as np
from scipy.ndimage import map_coordinates
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))

class Circuit:
    def __init__(s, cid):
        s.id = cid
        s.cfg = json.load(open(f'{ROOT}/scripts/track/circuits/{cid}.json', encoding='utf8'))
        s.raw = f'{ROOT}/data-raw/{cid}'; s.out = f'{ROOT}/public/tracks/{cid}'
        os.makedirs(s.raw, exist_ok=True); os.makedirs(s.out, exist_ok=True)
        s.lat0, s.lon0 = s.cfg['lat0'], s.cfg['lon0']; a = math.radians(s.lat0)
        s.mlat = 111132.92 - 559.82 * math.cos(2 * a) + 1.175 * math.cos(4 * a)
        s.mlon = 111412.84 * math.cos(a) - 93.5 * math.cos(3 * a)
    def ll2m(s, lat, lon): return (lon - s.lon0) * s.mlon, (lat - s.lat0) * s.mlat
    def load_sat(s):
        import cv2
        s.im = cv2.imread(f'{s.raw}/sat.jpg').astype(np.float32); s.M = json.load(open(f'{s.raw}/sat.json')); return s.im
    def m2px(s, x, y):
        M = s.M; N = 2 ** M['z']; lat = np.asarray(y, float) / s.mlat + s.lat0; lon = np.asarray(x, float) / s.mlon + s.lon0
        return ((lon + 180) / 360 * N - M['x0']) * 256, ((1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * N - M['y0']) * 256
    def classes(s, H, S, V):
        """Surface from colour by the circuit's own rules [class, h0, h1, s0, s1, v0, v1], later ones win; None if it has none."""
        if 'classes' not in s.cfg: return None
        o = np.zeros(H.shape, np.uint8)
        for k, h0, h1, s0, s1, v0, v1 in s.cfg['classes']: o[((H >= h0) & (H <= h1) if h0 <= h1 else (H >= h0) | (H <= h1)) & (S >= s0) & (S <= s1) & (V >= v0) & (V <= v1)] = k
        return o
    def osm_path(s):
        o = json.load(open(f'{s.raw}/raceway.json', encoding='utf8')); names, ids = s.cfg['osmNames'], s.cfg.get('osmWays')
        ways = [[s.ll2m(p['lat'], p['lon']) for p in w['geometry']] for w in o['elements'] if (w['id'] in ids if ids else w['tags'].get('name') in names)]
        path = ways.pop(0)
        while ways:
            k = min(range(len(ways)), key=lambda i: math.dist(path[-1], ways[i][0])); w = ways.pop(k)
            path += w[1:] if math.dist(path[-1], w[0]) < 1 else w
        return np.array(path[:-1] if math.dist(path[0], path[-1]) < 1 else path)

def resample(P, step, origin=0.0):
    """Evenly spaced points round a closed path, starting `origin` metres in."""
    Q = np.vstack([P, P[:1]]); c = np.r_[0, np.cumsum(np.hypot(np.diff(Q[:, 0]), np.diff(Q[:, 1])))]; L = c[-1]; n = round(L / step)
    u = (np.arange(n) * L / n + origin) % L
    return np.stack([np.interp(u, c, Q[:, k]) for k in range(Q.shape[1])], 1), L

def frame(C):
    t = np.roll(C[:, :2], -1, 0) - np.roll(C[:, :2], 1, 0); t /= np.hypot(*t.T)[:, None]
    return t, np.stack([-t[:, 1], t[:, 0]], 1)

def curvature(C, h):
    t, _ = frame(C); a = np.unwrap(np.arctan2(t[:, 1], t[:, 0])); d = np.roll(a, -1) - np.roll(a, 1)
    return ((d + math.pi) % (2 * math.pi) - math.pi) / (2 * h)

def strip(c, C, d, a):
    """Image `a` sampled on a straightened grid: rows along the track, columns at offsets d (left positive)."""
    _, n = frame(C); X = C[:, 0, None] + n[:, 0, None] * d; Y = C[:, 1, None] + n[:, 1, None] * d; px, py = c.m2px(X, Y)
    f = lambda q: map_coordinates(q, [py - .5, px - .5], order=1, mode='nearest')
    return f(a) if a.ndim == 2 else np.stack([f(a[:, :, k]) for k in range(a.shape[2])], 2)

def dp(score, maxstep, pen):
    """Best continuous path through a periodic score grid: one column per row, moves of up to maxstep columns."""
    n, m = score.shape; S = np.vstack([score] * 3); c = S[0].copy(); B = np.zeros(S.shape, np.int16)
    for i in range(1, len(S)):
        best = np.full(m, -1e18); arg = np.zeros(m, np.int16)
        for k in range(-maxstep, maxstep + 1):
            v = np.full(m, -1e18)
            if k >= 0: v[k:] = c[:m - k]
            else: v[:k] = c[-k:]
            v = v - pen * abs(k); u = v > best; best[u] = v[u]; arg[u] = k
        c = best + S[i]; B[i] = arg
    j = int(c.argmax()); out = np.zeros(len(S), int)
    for i in range(len(S) - 1, -1, -1): out[i] = j; j -= B[i, j]
    return out[n:2 * n]
