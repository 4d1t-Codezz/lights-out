"""Cross-section at every station: kerbs, run-off surfaces, barriers, height. Writes data-raw/<id>/section.npz."""
import sys, glob, datetime as D, cv2
from geo import *
from scipy.ndimage import gaussian_filter1d as gf, gaussian_filter, median_filter, binary_closing, binary_opening, grey_closing
from scipy.spatial import cKDTree
c = Circuit(sys.argv[1]); cfg = c.cfg; im = c.load_sat(); W = dict(mode='wrap')
e = np.load(f'{c.raw}/edges.npz'); STEP = 2.0
A = np.column_stack([e['C'], e['wl'], e['wr']])
A, L = resample(A, STEP, cfg['finishS']); C = A[:, :2]; wl, wr = A[:, 2], A[:, 3]; N = len(C); h = L / N; t, n = frame(C); k = curvature(C, h)
x_ = np.arange(N) * h  # distance from the finish line
for o in cfg.get('edgeFix', []):  # [side, from, to, metres the painted line lies further out (+) or in (-)] where step 2 traced the wrong line
    f = np.where((x_ >= o[1]) & (x_ <= o[2]), float(o[3]), 0.); f = gf(f, 4, **W); wl, wr = (wl + f, wr) if o[0] == 1 else (wl, wr + f)
C, wl, wr = steady(C, wl, wr, h); t, n = frame(C); k = curvature(C, h)
S0 = lambda s: (s - cfg['finishS']) % L  # raw station -> distance from the finish line
# ---- surface classes from colour: 0 asphalt 1 paint 2 grass 3 gravel/sand 4 concrete 5 building/canopy/water
def classify(p):
    q = cv2.cvtColor(np.clip(p, 0, 255).astype(np.uint8), cv2.COLOR_BGR2HSV).astype(int); H, S, V = q[..., 0], q[..., 1], q[..., 2]
    if 'classes' in cfg: return c.classes(H, S, V)
    o = np.full(H.shape, 4, np.uint8)
    o[(V < 92) & (S < 95)] = 0; o[V < 36] = 0
    o[(H > 92) & (H < 125) & (S > 70) & (V > 55)] = 1
    o[(H > 32) & (H < 92) & (S > 60) & (V < 130) & (V >= 36)] = 2
    o[(H > 14) & (H < 36) & (S > 18) & (V > 205)] = 3
    o[(V > 225) & (S < 18)] = 5
    return o
DL = .25; R = 60; d = np.arange(-R, R + 1e-6, DL); ST = strip(c, C, d, cv2.GaussianBlur(im, (0, 0), 1.1)); K = surface(ST, road_colour(ST, d)[:, None], cfg.get('gravel')) if cfg.get('auto') else classify(ST)
# grandstands and buildings are solid (unless they bridge the track)
solid = np.zeros(im.shape[:2], np.uint8)
for b in json.load(open(f'{c.raw}/buildings.json', encoding='utf8'))['elements']:
    if 'building' not in b['tags'] or b['tags'].get('building') in ('roof', 'no', 'carport') or 'geometry' not in b: continue
    px, py = c.m2px(*c.ll2m(np.array([p['lat'] for p in b['geometry']]), np.array([p['lon'] for p in b['geometry']]))); cv2.fillPoly(solid, [np.stack([px, py], 1).round().astype(np.int32)], 1)
KS = strip(c, C, d, solid.astype(np.float32)) > .5; KS[KS[:, np.abs(d) < 5].any(1)] = False; K[KS] = 5
votes = np.stack([gf(gf((K == q).astype(np.float32), 3, axis=0, **W), 1.5, axis=1) for q in range(6)], 2); Ks = votes.argmax(2)
# ---- barriers: the drivable apron ends where colour turns to service road, building or water
zero = len(d) // 2; tree = cKDTree(C); wall = {}; wcol = {}
for sg, hw in ((1, wl), (-1, wr)):
    J = zero + sg * np.arange(0, zero + 1); D_ = np.arange(0, zero + 1) * DL; V = votes[:, J]; off = D_[None] - hw[:, None]
    gain = V @ np.array([.7, 1., .25, .55, -1., -3.]); gain -= .9 * np.clip((off - 22) / 20, 0, 1) * (V[..., 0] + V[..., 2])
    gain = np.where(off < 1.8, 1., gain)
    # never reach another part of the circuit, and never past the inside of the bend
    P = C[:, None] + sg * n[:, None] * D_[None, :, None]; _, near = tree.query(P.reshape(-1, 2)); near = near.reshape(N, -1)
    gap = np.abs(near - np.arange(N)[:, None]); gap = np.minimum(gap, N - gap) * h
    first = np.array([np.argmax(g > 3 * D_ + 25) if (g > 3 * D_ + 25).any() else zero for g in gap]); lim = np.where(first < zero, D_[first] - 3, R)
    lim = np.minimum(lim, np.where(k * sg > 1e-4, .8 / np.maximum(k * sg, 1e-4), R)); lim = np.maximum(lim, hw + 2.2)
    u = np.cumsum(gain, 1) * DL; u = np.where((D_[None] > lim[:, None]) | (off < 2.0), -1e6, u)
    p = dp(u, 6, .35); ww = D_[p] - hw; ww = grey_closing(ww, int(44 / h), **W)  # ignore narrow service roads and gates
    for o in cfg.get('barriers', []):
        if o['side'] == sg: m = (np.arange(N) * h - o['from']) % L <= (o['to'] - o['from']) % L; ww[m] = np.minimum(ww[m], o['d'])
    drawn = np.zeros(N, bool)  # where the barrier was traced by hand it is known, so the limits for a guessed one do not apply
    for side, pts in cfg.get('wallPath', []):  # barriers traced by hand: [side, [[distance from the finish, metres beyond the edge], ...]]
        if side == sg: q = np.array(pts, float); m = (np.arange(N) * h >= q[0, 0]) & (np.arange(N) * h <= q[-1, 0]); ww[m] = np.interp(np.arange(N)[m] * h, q[:, 0], q[:, 1])
    for side, pts in cfg.get('wallTrace', []):  # the same, but in metres from the centreline, as read off the unrolled photo
        if side == sg: q = np.array(pts, float); x = np.arange(N) * h; m = (x >= q[0, 0]) & (x <= q[-1, 0]); ww[m] = np.interp(x[m], q[:, 0], q[:, 1]) - hw[m]; drawn |= m
        if side == sg and (q[:, 1] <= 0).any(): raise SystemExit('wallTrace: distances are metres from the middle of the road, always positive; the side is the first value')
    w_ = gf(ww + hw, 1.5, **W); wall[sg] = np.where(drawn, np.maximum(w_, hw + 1.0), np.maximum(np.minimum(w_, lim), hw + 2.0))
# ---- kerbs: blocks alternating along the track just outside the line
hs = .4; M = round(L / hs); ii = np.arange(M) * hs / h; g = lambda a: np.interp(ii, np.arange(N + 1), np.r_[a, a[0]])
Cf = np.stack([g(C[:, 0]), g(C[:, 1])], 1); kerb = {}; kcol = {}
for sg, hw in ((1, wl), (-1, wr)):
    dd = np.arange(.3, 3.2, .15); tf, nf = frame(Cf); P = Cf[:, None] + sg * nf[:, None] * (g(hw)[:, None] + dd[None])[..., None]; px, py = c.m2px(P[..., 0], P[..., 1])
    s = np.stack([map_coordinates(im[:, :, q], [py - .5, px - .5], order=1) for q in range(3)], 2); lu = s.mean(2)
    hi = lu - gf(lu, 2.4 / hs, axis=0, **W); mod = np.sqrt(gf(hi ** 2, 3 / hs, axis=0, **W)); mean = gf(lu, 3 / hs, axis=0, **W)
    on = (mod > 21) & (mean > 92); cnt = on.sum(1) * .15; raw = cnt > .55
    raw = binary_closing(np.r_[raw, raw, raw], np.ones(int(9 / hs)))[M:2 * M]; raw = binary_opening(np.r_[raw, raw, raw], np.ones(int(16 / hs)))[M:2 * M]
    for o in cfg.get('noKerb', []):
        if o['side'] == sg: raw &= ~((np.arange(M) * hs - o['from']) % L <= (o['to'] - o['from']) % L)
    if 'kerbs' in cfg: raw = np.zeros(M, bool)  # listed by hand: [side, from, to, width]
    for o in cfg.get('kerbs', []):
        if o[0] == sg: raw |= (np.arange(M) * hs - o[1]) % L <= (o[2] - o[1]) % L
    width = np.clip(gf(median_filter(cnt, int(12 / hs), **W), 4 / hs, **W) * 1.15, .9, 2.0) * raw
    if 'kerbs' in cfg:
        width = np.zeros(M)
        for o in cfg['kerbs']:
            if o[0] == sg: width[(np.arange(M) * hs - o[1]) % L <= (o[2] - o[1]) % L] = o[3] if len(o) > 3 else 1.35
        width = np.where(raw, np.maximum(gf(width, .6 / hs, **W), .7), 0)
    kerb[sg] = np.interp(np.arange(N) * h / hs, np.arange(M), width); dark = raw[:, None] & on & (hi < -6); kcol[sg] = np.median(s[dark], 0)[::-1]
# ---- height, plus the car path used to check our racing line
tp = lambda q: D.datetime.fromisoformat(q).timestamp(); laps = [json.load(open(f)) for f in sorted(glob.glob(f'{c.raw}/laps/q_*.json'))]
raw = np.vstack([[[p['x'], p['y'], p['z']] for p in l['loc']] for l in laps]) / 10; P = raw[:, :2]
def fit(T, th, sc, it=60):
    Rm = sc * np.array([[math.cos(th), -math.sin(th)], [math.sin(th), math.cos(th)]])
    for _ in range(it):
        Q = P @ Rm.T + T; dist, i = tree.query(Q); kk = dist < np.quantile(dist, .9); a, b = P[kk], C[i[kk]]; am, bm = a.mean(0), b.mean(0); a = a - am; b = b - bm
        cc, ss = (a * b).sum(), (a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]).sum(); th = math.atan2(ss, cc); sc = math.hypot(cc, ss) / (a ** 2).sum()
        Rm = sc * np.array([[math.cos(th), -math.sin(th)], [math.sin(th), math.cos(th)]]); T = bm - Rm @ am
    return np.median(dist), Rm, T
base = C.mean(0) - P.mean(0); seeds = sorted((np.median(tree.query(P[::7] + base + [ox, oy])[0]), ox, oy) for ox in range(-600, 601, 100) for oy in range(-600, 601, 100))[:4]
err, Rm, T = min((fit(base + [ox, oy], 0, 1) for _, ox, oy in seeds), key=lambda r: r[0])
Q = P @ Rm.T + T; _, i = tree.query(Q); fs = (i * h + ((Q - C[i]) * t[i]).sum(1)) % L; fd = ((Q - C[i]) * n[i]).sum(1)
b = (fs / 10).astype(int); nb = int(L // 10) + 1; good = [q for q in range(nb) if (b == q).sum() > 3]
zb = np.interp(np.arange(nb), good, [np.median(raw[b == q, 2]) for q in good], period=nb); db = np.interp(np.arange(nb), good, [np.median(fd[b == q]) for q in good], period=nb)
z = gf(np.interp(np.arange(N) * h, np.arange(nb) * 10 + 5, zb, period=L), 12 / h, **W); z -= np.median(z)
feedD = gf(np.interp(np.arange(N) * h, np.arange(nb) * 10 + 5, db, period=L), 4 / h, **W)
kz = (np.roll(z, -1) - 2 * z + np.roll(z, 1)) / h ** 2
print(f'feed fit {err:.2f} m, height {z.min():.1f}..{z.max():.1f} m, max slope {np.abs(np.gradient(z, h)).max() * 100:.1f}%, vertical curvature {kz.min():.5f}..{kz.max():.5f}')
print('kerbs', *(f'{(kerb[s] > 0).mean() * L:.0f} m colour {kcol[s].round()}' for s in (1, -1)), 'barrier distance median', *(f'{np.median(wall[s] - hw):.1f}' for s, hw in ((1, wl), (-1, wr))))
# ---- surfaces from edge to barrier, every metre
prof = {sg: np.stack([Ks[np.arange(N), np.clip(zero + sg * np.round((hw + .5 + q) / DL).astype(int), 0, len(d) - 1)] for q in range(60)], 1) for sg, hw in ((1, wl), (-1, wr))}
np.savez(f'{c.raw}/section.npz', C=C, wl=wl, wr=wr, k=k, L=L, z=z, feedD=feedD, Rm=Rm, T=T, wallL=wall[1], wallR=wall[-1], kerbL=kerb[1], kerbR=kerb[-1], profL=prof[1], profR=prof[-1])
if len(sys.argv) > 2:  # debug picture
    pal = np.array([[60, 60, 60], [230, 120, 30], [40, 140, 40], [150, 220, 250], [170, 170, 170], [255, 255, 255]], np.uint8); a = np.clip(ST, 0, 255).astype(np.uint8); b_ = pal[Ks]
    for q in range(N):
        for im_ in (a, b_):
            for v, col in ((wl[q], (0, 255, 0)), (-wr[q], (0, 255, 0)), (wall[1][q], (0, 0, 255)), (-wall[-1][q], (0, 0, 255)), (feedD[q], (0, 255, 255))):
                j = int(round((v + R) / DL)); im_[q, max(0, j - 1):j + 1] = col
            if kerb[1][q]: im_[q, int((wl[q] + R) / DL):int((wl[q] + kerb[1][q] + R) / DL) + 1] = (255, 0, 255)
            if kerb[-1][q]: im_[q, int((-wr[q] - kerb[-1][q] + R) / DL):int((-wr[q] + R) / DL) + 1] = (255, 0, 255)
    for q in range(0, N, 900):
        r = np.vstack([x.transpose(1, 0, 2)[::-1, q:q + 900][60:-60] for x in (a, b_)]).copy()
        for m in range(q - q % 50, min(q + 900, N), 50): cv2.putText(r, str(round(m * h)), (m - q, 12), 0, .4, (0, 0, 255), 1)
        cv2.imwrite(f'{sys.argv[2]}/sec{q // 900}.jpg', cv2.resize(r, None, fx=1.6, fy=1.2))
