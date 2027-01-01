"""The real land around a circuit: hills near the road, and mountains to the horizon -> terrain.bin (redone), land.bin, hills.jpg.

Heights are the open Terrain Tiles data set (about 30 m between points; sources: README). They are fitted to the road's own heights, which come from the cars: the difference along the road is spread outwards and
added to the map's heights, so the ground still meets the road. The road and the first 45 m beside it stay as 5_build.py made them. Run after 8_scenery.py (it needs water.png)."""
import sys, json, math, os, time, concurrent.futures as cf, urllib.request, cv2
from geo import *
from scipy.ndimage import gaussian_filter, gaussian_filter1d, distance_transform_edt
from scipy.spatial import cKDTree
c = Circuit(sys.argv[1]); UA = {'User-Agent': 'track-builder'}; OUT = 13800.; RINGS, SPOKES = 90, 384
j = json.load(open(f'{c.out}/track.json')); t = j['terrain']; sc = json.load(open(f'{c.out}/scenery.json')); old = f'{c.raw}/terrain0.npz'
if 'land' not in j: np.savez(old, T=np.fromfile(f'{c.out}/terrain.bin', '<i2'), farZ=j['farZ'])  # 5_build.py's own ground, so that this step can be run again
o = np.load(old); T0 = o['T'].reshape(t['h'], t['w']) / 100.; far0 = float(o['farZ'])
C = np.column_stack([j['x'], j['y']]); z = np.array(j['z']); mid = np.array([sc['far']['x'], sc['far']['y']]); h = j['step']
# ---- map tiles
def tile(url, f):
    for _ in range(5):
        if os.path.exists(f): return f
        try: d = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30).read(); open(f + '.part', 'wb').write(d); os.replace(f + '.part', f)
        except Exception: time.sleep(2)
    sys.exit(f'tile failed {url}')
def mosaic(url, kind, Z, R):
    """Tiles covering R metres each way from the middle, and a function from metres to pixels."""
    n = 2 ** Z; X = lambda x: ((x / c.mlon + c.lon0) + 180) / 360 * n; Y = lambda y: (1 - np.arcsinh(np.tan(np.radians(y / c.mlat + c.lat0))) / math.pi) / 2 * n
    a, b, d, e = int(X(mid[0] - R)), int(X(mid[0] + R)), int(Y(mid[1] + R)), int(Y(mid[1] - R)); os.makedirs(f'{c.raw}/tiles', exist_ok=True); q = [(x, y) for x in range(a, b + 1) for y in range(d, e + 1)]
    with cf.ThreadPoolExecutor(8) as ex: fs = list(ex.map(lambda p: tile(url.format(z=Z, x=p[0], y=p[1]), f'{c.raw}/tiles/{kind}_{Z}_{p[0]}_{p[1]}'), q))
    M = np.zeros(((e - d + 1) * 256, (b - a + 1) * 256, 3), np.uint8)
    for (x, y), f in zip(q, fs): M[(y - d) * 256:(y - d + 1) * 256, (x - a) * 256:(x - a + 1) * 256] = cv2.imread(f)
    return M, lambda x, y: ((X(np.asarray(x, float)) - a) * 256 - .5, (Y(np.asarray(y, float)) - d) * 256 - .5), 40075016.7 * math.cos(math.radians(c.lat0)) / n / 256
def heights(Z, R):
    M, px, m = mosaic('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png', 'dem', Z, R); M = M.astype(np.float32); return M[..., 2] * 256 + M[..., 1] + M[..., 0] / 256 - 32768, px, m
at = lambda A, px, x, y: map_coordinates(A, px(x, y)[::-1], order=1, mode='nearest')
X, Y = np.meshgrid(t['x0'] + np.arange(t['w']) * t['g'], t['y0'] + np.arange(t['h']) * t['g'])
E, pe, me = heights(14, max(np.ptp(X), np.ptp(Y)) / 2 + 300); city = c.cfg.get('city', 120)
def bare(E, m):  # trees and buildings are in these heights: what is narrower than `city` metres and stands above its surroundings is taken off
    n = int(city / m) | 1; return cv2.morphologyEx(E.astype(np.float32), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))) if n > 1 else E
E = gaussian_filter(bare(E, me), 25 / me)
# ---- fit to the road
road = at(E, pe, C[:, 0], C[:, 1]); diff = z - road; diff = gaussian_filter1d(diff, 60 / h, mode='wrap'); base = float(np.median(diff)); rel = z - road - base
tree = cKDTree(C[::4]); D, I = tree.query(np.column_stack([X.ravel(), Y.ravel()]), k=48); w = 1 / (D + 25) ** 2; F = ((diff[::4][I] - base) * w).sum(1) / w.sum(1); D0 = D[:, 0]; fade = np.clip(1 - (D0 - 150) / 500, 0, 1); F = base + F * fade * fade * (3 - 2 * fade)
D0 = D0.reshape(X.shape); G = at(E, pe, X, Y) + F.reshape(X.shape)
print(f'road heights against the map: agree within {np.std(rel):.1f} m (worst {np.abs(rel).max():.1f}); road {np.ptp(z):.0f} m, map along the road {np.ptp(road):.0f} m')
# ---- water stays level: the sea, and anything drawn as water
A, pa, ma = heights(12, OUT + 300); A = bare(A, ma); scale = [(s, gaussian_filter(A, s / ma)) for s in (15, 45, 135)]
wet = cv2.imread(f'{c.out}/water.png', 0) if c.cfg.get('sea') else None; farZ = far0
if wet is not None and (wet > 127).any():
    g = j['ground']; ys, xs = np.nonzero(wet > 127); wx = g['x0'] + (xs + .5) / wet.shape[1] * g['w'] * g['g']; wy = g['y0'] + g['h'] * g['g'] * (1 - (ys + .5) / wet.shape[0]); sea = float(np.median(at(E, pe, wx, wy))); shore = cKDTree(np.column_stack([wx, wy])[::7]).query(C)[0]; shore = shore < max(80, np.sort(shore)[len(C) // 20]); beside = float(np.percentile(diff[shore], 90))  # the road beside the water tells how high it is above it; roofs still in the map only ever make the map too high, so go by where it is lowest
    farZ = min(sea + beside + 1.6, float(z[shore].min()) - .4); u = (X - g['x0']) / (g['w'] * g['g']) * wet.shape[1], (g['y0'] + g['h'] * g['g'] - Y) / (g['h'] * g['g']) * wet.shape[0]; W = map_coordinates((wet > 127).astype(np.float32), u[::-1], order=1, cval=0) > .5
    k = np.clip(distance_transform_edt(~W) * t['g'] / 60, 0, 1); G = farZ + (np.maximum(G, farZ) - farZ) * k; print(f'sea level {sea:.1f} m on the map, {farZ - 1.6:.1f} m here'); level = sea + 1.
else: level = -1e9
# ---- the far land, on rings that open out with distance
half = np.array([X[0, -1] - X[0, 0], Y[-1, 0] - Y[0, 0]]) / 2; ctr = np.array([X[0].mean(), Y[:, 0].mean()]); r0 = float((half - np.abs(ctr - mid)).min() * .85); r = r0 * (OUT / r0) ** (np.arange(RINGS) / (RINGS - 1)); a = np.arange(SPOKES) / SPOKES * 2 * math.pi
RR, AA = np.meshgrid(r, a, indexing='ij'); PX, PY = mid[0] + RR * np.cos(AA), mid[1] + RR * np.sin(AA); q = np.clip(np.log(np.maximum(RR * .006, 15.) / 15.) / np.log(3), 0, 1.999); lo = q.astype(int); L = [at(S, pa, PX, PY) for _, S in scale]
V = np.choose(lo, L[:2]) * (1 - (q - lo)) + np.choose(lo, L[1:]) * (q - lo); P = np.where(V <= level, farZ, np.maximum(V + base, farZ if level > -1e8 else -1e9))
def ring(x, y):  # the far land's height at a point, as the game reads it
    d = np.hypot(x - mid[0], y - mid[1]); u = np.clip(np.log(np.maximum(d, r0) / r0) / math.log(OUT / r0) * (RINGS - 1), 0, RINGS - 1.001); v = np.arctan2(y - mid[1], x - mid[0]) / (2 * math.pi) * SPOKES % SPOKES; i, k = u.astype(int), v.astype(int) % SPOKES; f, e = u - i, v - np.floor(v); k2 = (k + 1) % SPOKES
    return (P[i, k] * (1 - e) + P[i, k2] * e) * (1 - f) + (P[i + 1, k] * (1 - e) + P[i + 1, k2] * e) * f
rim = np.minimum(np.minimum(X - X[0, 0], X[0, -1] - X), np.minimum(Y - Y[0, 0], Y[-1, 0] - Y)); k = np.clip(rim / 200, 0, 1); k = k * k * (3 - 2 * k); G = ring(X, Y) * (1 - k) + G * k  # the two meet at the edge of the near ground
b = np.clip((D0 - 45) / 160, 0, 1); b = b * b * (3 - 2 * b); T = T0 + (G - far0) * b
# a bank between two pieces of road at different heights is saw-toothed, because each square took the height of the road nearest to it: even it out, leaving the road and its verges as they are
near_ = cKDTree(C).query(np.column_stack([X.ravel(), Y.ravel()]), distance_upper_bound=200)[0].reshape(X.shape); gy, gx = np.gradient(T, t['g']); bank = cv2.dilate((np.hypot(gx, gy) > .6).astype(np.uint8), np.ones((9, 9), np.uint8)).astype(bool) & (near_ > 10) & (rim > 40)
if bank.any():
    for _ in range(60): T = np.where(bank, gaussian_filter(T, 1.), T)
unit = .01 if np.abs(T).max() < 327 else .02; t['unit'] = unit; t.pop('banks', None); lim = 3270.; P = np.clip(P, farZ - lim, farZ + lim); np.round(np.clip(T / unit, -32700, 32700)).astype('<i2').tofile(f'{c.out}/terrain.bin'); np.round((P - farZ) * 10).astype('<i2').tofile(f'{c.out}/land.bin')
j['farZ'] = round(farZ, 2); j['land'] = dict(x=round(float(mid[0]), 1), y=round(float(mid[1]), 1), r0=round(r0, 2), r1=OUT, rings=RINGS, spokes=SPOKES); json.dump(j, open(f'{c.out}/track.json', 'w'), separators=(',', ':'))
# ---- the photo beyond far.jpg, in far.jpg's colours
M, pm, _ = mosaic('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', 'hills', 13, OUT); S = 1536; e = (np.arange(S) + .5) / S * 2 * OUT - OUT; x_, y_ = np.meshgrid(mid[0] + e, mid[1] - e); u, v = pm(x_, y_)
H = cv2.remap(cv2.GaussianBlur(M, (0, 0), .7), u.astype(np.float32), v.astype(np.float32), cv2.INTER_LINEAR).astype(np.float32); f = cv2.imread(f'{c.out}/far.jpg').astype(np.float32); FR = sc['far']['r']; s = int(S * FR / OUT / 2); f = cv2.resize(f, (2 * s, 2 * s), interpolation=cv2.INTER_AREA); m = H[S // 2 - s:S // 2 + s, S // 2 - s:S // 2 + s]
for q in range(3): g_ = np.clip(f[..., q].std() / max(m[..., q].std(), 1), .7, 1.4); H[..., q] = (H[..., q] - m[..., q].mean()) * g_ + f[..., q].mean()
cv2.imwrite(f'{c.out}/hills.jpg', np.clip(H, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 80])
print(f'near ground {T.min() - farZ:+.0f}..{T.max() - farZ:+.0f} m, far land {P.min() - farZ:+.0f}..{P.max() - farZ:+.0f} m, files {sum(os.path.getsize(f"{c.out}/{x}") for x in ("land.bin", "hills.jpg")) // 1024} KB')
