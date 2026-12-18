"""Pack everything the game needs into public/tracks/<id>/: track.json, ground.bin (surface + barrier distance), satellite textures, scenery."""
import sys, gzip, cv2
from geo import *
from scipy.ndimage import gaussian_filter, gaussian_filter1d as gf
from scipy.spatial import cKDTree
import contourpy
c = Circuit(sys.argv[1]); cfg = c.cfg; im = c.load_sat(); q = dict(np.load(f'{c.raw}/section.npz')); line = np.load(f'{c.raw}/line.npz')['d']
C, wl, wr, z, L = q['C'], q['wl'], q['wr'], q['z'], float(q['L']); N = len(C); h = L / N; t, n = frame(C)
# ---- barriers as real outlines on the ground: everything between the centreline and each station's barrier is open
G = .5; pad = 40; x0, y0 = np.floor(C.min(0) - 60 - pad); x1, y1 = np.ceil(C.max(0) + 60 + pad); gw, gh = int((x1 - x0) / G), int((y1 - y0) / G); SS = 2
op = np.zeros((gh * SS, gw * SS), np.uint8); px = lambda P: np.round((P - [x0, y0]) / G * SS * 16).astype(np.int32)
for i in range(N):
    j = (i + 1) % N
    for sg, w in ((1, q['wallL']), (-1, q['wallR'])):
        cv2.fillConvexPoly(op, px(np.array([C[i], C[j], C[j] + sg * n[j] * w[j], C[i] + sg * n[i] * w[i]])), 1, cv2.LINE_8, 4)
op = cv2.morphologyEx(op, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (37, 37)))
m = gaussian_filter(op.astype(np.float32), 5); keep = np.zeros_like(op)  # rounding must not push a barrier onto the kerb
for i in range(N):
    j = (i + 1) % N; a, b = wl[[i, j]] + 1.8, wr[[i, j]] + 1.8; cv2.fillConvexPoly(keep, px(np.array([C[i] + n[i] * a[0], C[j] + n[j] * a[1], C[j] - n[j] * b[1], C[i] - n[i] * b[0]])), 1, cv2.LINE_8, 4)
m = np.maximum(m, gaussian_filter(keep.astype(np.float32), 1.5)); op = (m > .5).astype(np.uint8)
nc, lab, st, _ = cv2.connectedComponentsWithStats(1 - op);  # islands too small to be real
for k in range(1, nc):
    if st[k, 4] < cfg.get('minIsland', 60) * SS * SS / G / G: m[lab == k] = 1
op = (m > .5).astype(np.uint8); sd = (cv2.distanceTransform(op, cv2.DIST_L2, 5) - cv2.distanceTransform(1 - op, cv2.DIST_L2, 5)) * G / SS
sdf = sd.reshape(gh, SS, gw, SS).mean((1, 3)); walls = []
for w in contourpy.contour_generator(z=m).lines(.5):
    w = w.astype(np.float32); ap = cv2.approxPolyDP(w.reshape(-1, 1, 2), .35, False)[:, 0]
    P = (ap + .5) / SS * G + [x0, y0]
    if len(P) > 3: walls.append(P)
# ---- surface under every half metre: 0 asphalt 1 paint 2 grass 3 gravel 4 concrete
gx, gy = np.meshgrid(x0 + (np.arange(gw) + .5) * G, y0 + (np.arange(gh) + .5) * G); sx, sy = c.m2px(gx, gy)
rgb = cv2.remap(cv2.GaussianBlur(im, (0, 0), 1.2), sx.astype(np.float32) - .5, sy.astype(np.float32) - .5, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
hsv = cv2.cvtColor(np.clip(rgb, 0, 255).astype(np.uint8), cv2.COLOR_BGR2HSV).astype(int); H, S, V = hsv[..., 0], hsv[..., 1], hsv[..., 2]
K = np.full((gh, gw), 4, np.uint8); K[((V < 92) & (S < 95)) | (V < 36)] = 0; K[(H > 92) & (H < 125) & (S > 70) & (V > 55)] = 1; K[(H > 32) & (H < 92) & (S > 60) & (V < 130) & (V >= 36)] = 2; K[(H > 14) & (H < 36) & (S > 18) & (V > 205)] = 3
K = c.classes(H, S, V) if 'classes' in cfg else K
K = np.stack([gaussian_filter((K == v).astype(np.float32), 1.6) for v in range(5)]).argmax(0).astype(np.uint8)
near = cv2.resize(keep, (gw, gh), interpolation=cv2.INTER_AREA) > 0; K[near & (K > 1)] = 0  # gantry and shadow marks on the track
# ---- distance from the road edge (negative on the road), so the ground can stop exactly where the road mesh starts
def rail(d, up=8):
    u = np.arange(N * up) / up; i = u.astype(int); f = (u - i)[:, None]; P = C[:, :2] + n * d[:, None]; return P[i] * (1 - f) + P[(i + 1) % N] * f
road = np.zeros_like(op); EL, ER = C[:, :2] + n * wl[:, None], C[:, :2] - n * wr[:, None]
for i in range(N):
    j = (i + 1) % N; cv2.fillConvexPoly(road, px(np.array([C[i, :2], C[j, :2], EL[j], EL[i]])), 1, cv2.LINE_8, 4); cv2.fillConvexPoly(road, px(np.array([C[i, :2], C[j, :2], ER[j], ER[i]])), 1, cv2.LINE_8, 4)
E = cKDTree(np.vstack([rail(wl), rail(-wr)])); g2 = np.stack([gx.ravel(), gy.ravel()], 1); de, _ = E.query(g2, k=1, distance_upper_bound=10, workers=-1); de = np.where(np.isfinite(de), de, 10).reshape(gh, gw)
inside = road.reshape(gh, SS, gw, SS).mean((1, 3)) > .5; rd = np.where(inside, -de, de)
open(f'{c.out}/ground.bin', 'wb').write(gzip.compress(K[::1].tobytes() + np.clip(np.round(sdf * 8 + 128), 0, 255).astype(np.uint8).tobytes() + np.clip(np.round(rd * 16 + 128), 0, 255).astype(np.uint8).tobytes(), 9))
# ---- terrain height: follow the track nearby, blend to a smooth base further out
TG = 4.; ext = 700; tx0, ty0 = x0 - ext, y0 - ext; tw, th = int((x1 - x0 + 2 * ext) / TG) + 1, int((y1 - y0 + 2 * ext) / TG) + 1; X, Y = np.meshgrid(tx0 + np.arange(tw) * TG, ty0 + np.arange(th) * TG)
tree = cKDTree(C); pts = np.stack([X.ravel(), Y.ravel()], 1); dist, idx = tree.query(pts, k=24); w = 1 / (dist + 1.5) ** 3; T = ((z[idx] * w).sum(1) / w.sum(1)).reshape(th, tw); D = dist[:, 0].reshape(th, tw)
# close to the road the ground is exactly at road height, so wheels never float or sink
i0 = idx[:, 0]; best = np.full(len(pts), 1e9); zz = np.zeros(len(pts))
for a, b_ in ((i0, (i0 + 1) % N), ((i0 - 1) % N, i0)):
    A, B = C[a, :2], C[b_, :2]; e = B - A; f = np.clip(((pts - A) * e).sum(1) / (e * e).sum(1), 0, 1); q_ = np.hypot(*(pts - A - e * f[:, None]).T); zz = np.where(q_ < best, z[a] * (1 - f) + z[b_] * f, zz); best = np.minimum(best, q_)
zz = zz.reshape(th, tw); k_ = np.clip((D - 22) / 25, 0, 1); T = zz * (1 - k_) + T * k_
far = np.median(z) - .6; b = np.clip((D - 45) / 160, 0, 1); b = b * b * (3 - 2 * b); T = T * (1 - b) + far * b
for s in (2, 4): T = np.where(D > 25, gaussian_filter(T, s) * np.clip((D - 25) / 40, 0, 1) + T * (1 - np.clip((D - 25) / 40, 0, 1)), T)
np.round(T * 100).astype('<i2').tofile(f'{c.out}/terrain.bin')
r = lambda a, p=3: [round(float(v), p) for v in a]
kc = {'L': q['kerbL'], 'R': q['kerbR']}; sec = [(s - cfg['finishS']) % L for s in cfg['sectors']]
json.dump(dict(id=c.id, name=cfg['name'], event=cfg['event'], officialLength=cfg['officialLength'], length=round(L, 2), n=N, step=h, x=r(C[:, 0]), y=r(C[:, 1]), z=r(z), wl=r(wl), wr=r(wr), kerbL=r(kc['L'], 2), kerbR=r(kc['R'], 2), line=r(line),
    startS=round((cfg['startS'] - cfg['finishS']) % L, 1), slot=dict(s=round((cfg['firstSlot']['s'] - cfg['finishS']) % L, 1), side=cfg['firstSlot']['side']), sectors=r(sec, 1), gantries=cfg.get('gantries', []), modes=cfg.get('straightMode', []), wing=cfg.get('wing', [1, 1]), grip=cfg.get('grip', 1),
    farZ=round(float(far), 2), walls=[r(P.ravel(), 2) for P in walls], ground=dict(x0=x0, y0=y0, w=gw, h=gh, g=G), terrain=dict(x0=tx0, y0=ty0, w=tw, h=th, g=TG), lat0=c.lat0, lon0=c.lon0, utc=cfg['utcOffset']), open(f'{c.out}/track.json', 'w'), separators=(',', ':'))
# ---- satellite, cropped to the ground grid at full resolution, plus a wider low-resolution version
RES = .3; W_, H_ = int((x1 - x0) / RES), int((y1 - y0) / RES); X, Y = np.meshgrid(x0 + (np.arange(W_) + .5) * RES, y1 - (np.arange(H_) + .5) * RES); sx, sy = c.m2px(X, Y)
cv2.imwrite(f'{c.out}/sat.jpg', cv2.remap(im, sx.astype(np.float32) - .5, sy.astype(np.float32) - .5, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE), [cv2.IMWRITE_JPEG_QUALITY, 88])
print(f'{N} stations, {len(walls)} barrier outlines ({sum(len(w) for w in walls)} points), ground {gw}x{gh}, satellite {W_}x{H_}')
o = cv2.cvtColor(np.array([[60, 60, 60], [230, 120, 30], [40, 140, 40], [150, 220, 250], [170, 170, 170]], np.uint8)[K][:, :, ::-1], cv2.COLOR_RGB2BGR); f = lambda P: np.round((P - [x0, y0]) / G * 8).astype(np.int32)
for P in walls: cv2.polylines(o, [f(P)], False, (0, 0, 255), 2, cv2.LINE_AA, 3)
for P, col in ((C + n * wl[:, None], (255, 255, 255)), (C - n * wr[:, None], (255, 255, 255)), (C + n * line[:, None], (0, 255, 255))): cv2.polylines(o, [f(P)], True, col, 1, cv2.LINE_AA, 3)
cv2.imwrite(f'{c.raw}/check.png', o[::-1])
