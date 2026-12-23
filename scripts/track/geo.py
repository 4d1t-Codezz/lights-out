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
    def load_sat(s, kind=np.float32):  # np.uint8 takes a quarter of the memory, enough for looking at
        import cv2
        s.im = cv2.imread(f'{s.raw}/sat.jpg').astype(kind, copy=False); s.M = json.load(open(f'{s.raw}/sat.json')); return s.im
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

def stations(C, P, h, back=60., ahead=250.):
    """The station of each point of a driven lap. The nearest road is looked for close to the point before: where a circuit crosses itself the nearest one of all can be the other road."""
    N = len(C); w = np.arange(-round(back / h), round(ahead / h) + 1); o = np.zeros(len(P), int); o[0] = np.hypot(*(C - P[0]).T).argmin()
    for k in range(1, len(P)): j = (o[k - 1] + w) % N; o[k] = j[np.hypot(*(C[j] - P[k]).T).argmin()]
    return o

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

def save_cfg(cfg, cid):
    """A circuit's config, one setting per line so changes are easy to read."""
    open(f'{ROOT}/scripts/track/circuits/{cid}.json', 'w', encoding='utf8', newline='\n').write('{\n' + ',\n'.join(f' {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}' for k, v in cfg.items()) + '\n}\n')

def road_colour(S, d):
    """The road's own colour at every station of a strip, so surfaces can be judged against it."""
    from scipy.ndimage import gaussian_filter1d as gf, median_filter
    inn = np.abs(d) < 3; return np.stack([gf(median_filter(np.median(S[:, inn, k], 1), 31, mode='wrap'), 12, mode='wrap') for k in range(3)], 1)

def surface(bgr, ref, gravel=None):
    """Surface from colour relative to the road beside it (circuits with "auto"): 0 asphalt 1 paint 2 grass 3 gravel 4 concrete. gravel: [brightness, red over blue], both against the road."""
    a = np.maximum(bgr.astype(np.float32), 4.); r = np.maximum(ref, 4.); B, G, R = (a[..., k] / r[..., k] for k in range(3)); v = a.mean(-1) / r.mean(-1); warm = R / B; green = 2 * G / (R + B); o = np.zeros(v.shape, np.uint8)
    o[(v > 1.5) & (np.abs(warm - 1) < .12)] = 4
    o[(green > 1.055) | ((warm > 1.3) & (v < 1.1) & (green > .98))] = 2  # green, or dry
    g = gravel or [1.15, 1.12]; o[(v > g[0]) & (warm > g[1]) & (green < 1.08)] = 3
    o[(R / G > 1.35) & (R / B > 1.35) & (v > .6)] = 1; o[(B / R > 1.3) & (v > .6)] = 1
    return o

def light(srgb): a = np.asarray(srgb, np.float32) / 255; return np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)  # how much light a photo's colour stands for

def expose(im, gain):
    """The photo with its light multiplied by gain (one number, or one per colour)."""
    out = im.copy()
    for k, g in enumerate(np.broadcast_to(np.asarray(gain, float), 3)): v = light(np.arange(256)) * g; out[..., k] = np.clip(np.round(np.where(v <= .0031308, v * 12.92, 1.055 * v ** (1 / 2.4) - .055) * 255), 0, 255).astype(np.uint8)[im[..., k]]
    return out

def feed_fit(C, P):
    """The position feed (metres) laid onto the centreline by a small turn, scale and shift: typical miss, matrix, shift."""
    from scipy.spatial import cKDTree
    tree = cKDTree(C)
    def fit(T, th, sc, it=60):
        Rm = sc * np.array([[math.cos(th), -math.sin(th)], [math.sin(th), math.cos(th)]])
        for _ in range(it):
            Q = P @ Rm.T + T; dist, i = tree.query(Q); kk = dist < np.quantile(dist, .9); a, b = P[kk], C[i[kk]]; am, bm = a.mean(0), b.mean(0); a = a - am; b = b - bm
            cc, ss = (a * b).sum(), (a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]).sum(); th = math.atan2(ss, cc); sc = math.hypot(cc, ss) / (a ** 2).sum()
            Rm = sc * np.array([[math.cos(th), -math.sin(th)], [math.sin(th), math.cos(th)]]); T = bm - Rm @ am
        return np.median(dist), Rm, T
    base = C.mean(0) - P.mean(0); seeds = sorted((np.median(tree.query(P[::7] + base + [ox, oy])[0]), ox, oy) for ox in range(-600, 601, 100) for oy in range(-600, 601, 100))[:4]
    return min((fit(base + [ox, oy], 0, 1) for _, ox, oy in seeds), key=lambda r: r[0])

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
def steady(C, wl, wr, h, span=90.):
    """Edges and centre without the few centimetres they wander along straights (a pixel of the photo is 15 to 30 cm), which a low camera shows at once. A curve fitted over `span` metres, used where the road is
    nearly straight; real steps, like the road opening at a pit exit, stay as traced."""
    from scipy.signal import savgol_filter; from scipy.ndimage import gaussian_filter1d
    _, n = frame(C); w = int(span / h) | 1; fit = lambda P: savgol_filter(P, w, 3, axis=0, mode='wrap'); k = np.abs(gaussian_filter1d(curvature(fit(C), h), 25 / h, mode='wrap')); calm = np.clip((1 / 300 - k) / (1 / 300 - 1 / 700), 0, 1)
    def one(P):
        Q = fit(P); off = np.hypot(*(Q - P).T); ok = gaussian_filter1d(calm * (gaussian_filter1d(np.clip(off, 0, 1), 4 / h, mode='wrap') < .25), 10 / h, mode='wrap'); return P + (Q - P) * ok[:, None]
    A, L_, R_ = one(C), one(C + n * wl[:, None]), one(C - n * wr[:, None]); _, m = frame(A); return A, ((L_ - A) * m).sum(1), ((A - R_) * m).sum(1)
