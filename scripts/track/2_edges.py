"""Trace both painted white lines on the satellite image. Gives the true centreline and true widths."""
import sys
from geo import *
from scipy.ndimage import gaussian_filter1d as gf, median_filter
c = Circuit(sys.argv[1]); im = c.load_sat(); lum = im.max(2); STOP = c.cfg.get('edgeStop', 0); STEP, DL, W = 2.0, .15, 20; w_ = dict(mode='wrap')
C, L = resample(c.osm_path(), STEP); d = np.arange(-W, W + 1e-6, DL)
for k in (0, 1): C[:, k] = gf(C[:, k], 1.5, **w_)
paint = ((im[..., 2] - im[..., 0] > 60) | (im[..., 0] - im[..., 2] > 18) | (im.min(2) > 205)).astype(np.float32) if STOP else None  # for circuits with painted run-off: red, blue or white, so not the road
def measure(C):
    PA = gf(strip(c, C, d, paint), 1.2, axis=0, **w_) if STOP else None
    S = gf(strip(c, C, d, lum), 1.2, axis=0, **w_)  # averaged along the track: paint is continuous, noise is not
    cs = np.cumsum(np.pad(S, ((0, 0), (1, 0))), 1); win = int(2 / DL); g = int(.35 / DL); out = []
    for sg in (1, -1):
        idx = np.where((d * sg > 4.2) & (d * sg < c.cfg.get('maxHalf', 13)))[0]; idx = idx if sg > 0 else idx[::-1]; sc = np.zeros((len(S), len(idx)))
        for q, j in enumerate(idx):
            inner = (cs[:, j - g] - cs[:, j - g - win]) / win if sg > 0 else (cs[:, j + g + win + 1] - cs[:, j + g + 1]) / win
            sc[:, q] = np.clip(S[:, j] - inner, 0, 90) - .35 * np.clip(inner - 70, 0, 200)
        if STOP: sc -= STOP * np.clip(np.cumsum(PA[:, idx], 1) * DL - .5, 0, 4)  # metres of paint already crossed
        p = dp(sc, 2, 6.); w = d[idx][p] * sg; out += [gf(median_filter(w, 9, **w_), 2, **w_), sc[np.arange(len(S)), p]]
    return out
for it in range(4):
    C, L = resample(C, STEP); wl, ql, wr, qr = measure(C); _, n = frame(C); C = C + n * ((wl - wr) / 2)[:, None]
    for k in (0, 1): C[:, k] = gf(C[:, k], 2., **w_)
wl, ql, wr, qr = measure(C)
for sg, pts in c.cfg.get('edge', []):  # an edge set by hand: [side, [[s, offset], ...]], for where trees or extra lines hide it
    st = np.arange(len(C)) * resample(C, STEP)[1] / len(C); q = np.array(pts, float); m = (st >= q[0, 0]) & (st <= q[-1, 0]); (wl if sg > 0 else wr)[m] = np.interp(st[m], q[:, 0], q[:, 1]) * sg
if c.cfg.get('narrow'):  # stretches [side, from, to, full width] where the trace jumped to an outer line on the grass
    st = np.arange(len(C)) * resample(C, STEP)[1] / len(C)
    for sg, a, b, full in c.cfg['narrow']:
        m = np.clip(np.minimum(st - a, b - st) / 12, 0, 1); m = m * m * (3 - 2 * m)
        if sg == 0: x = m * np.minimum(full - wl - wr, 0) / 2; wl += x; wr += x; continue  # both sides alike
        w, o = (wl, wr) if sg > 0 else (wr, wl); w += m * np.minimum(full - o - w, 0)
    _, n = frame(C); C = C + n * ((wl - wr) / 2)[:, None]; wl = wr = (wl + wr) / 2
def fillet(V, rs):  # a path through corner points, each rounded off at its own radius
    out = [V[0]]
    for k in range(1, len(V) - 1):
        p, K, q = V[k - 1], V[k], V[k + 1]; ta, tb = (K - p) / np.linalg.norm(K - p), (q - K) / np.linalg.norm(q - K); th = np.arccos(np.clip(ta @ tb, -1, 1)); r = rs[k - 1]
        dk = min(r * np.tan(th / 2), .48 * np.linalg.norm(K - p), .48 * np.linalg.norm(q - K)); r = dk / max(np.tan(th / 2), 1e-6); P, Q = K - ta * dk, K + tb * dk
        if th < 1e-3: out.append(K); continue
        m = (P + Q) / 2 - K; O = K + m / np.linalg.norm(m) * r / np.cos(th / 2); a0, a1 = np.arctan2(*(P - O)[::-1]), np.arctan2(*(Q - O)[::-1]); a1 = a0 + (a1 - a0 + np.pi) % (2 * np.pi) - np.pi
        out += [P, *(O + r * np.c_[np.cos(np.linspace(a0, a1, 30)), np.sin(np.linspace(a0, a1, 30))]), Q]
    out.append(V[-1]); out = np.array(out); seg = np.hypot(*np.diff(out, axis=0).T); keep = np.r_[True, seg > 1e-6]; out = out[keep]
    cum = np.r_[0, np.cumsum(np.hypot(*np.diff(out, axis=0).T))]; u = np.linspace(0, cum[-1], max(3, int(cum[-1] / .5))); return np.c_[np.interp(u, cum, out[:, 0]), np.interp(u, cum, out[:, 1])]
def splice(C, wl, wr, i, j, new, full):
    run = np.r_[0, np.cumsum(np.hypot(*np.diff(new, axis=0).T))][1:-1]; m = np.clip(np.minimum(run, run[-1] - run) / 20, 0, 1); m = m * m * (3 - 2 * m); near = run < run[-1] / 2  # from the road's own width at each end to the corner's
    hl, hr = [(1 - m) * np.where(near, w[i], w[j]) + m * full / 2 for w in (wl, wr)]; X = np.vstack([np.c_[C[:i + 1], wl[:i + 1], wr[:i + 1]], np.c_[new[1:-1], hl, hr], np.c_[C[j:], wl[j:], wr[j:]]]); X, _ = resample(X, STEP)
    a = i * STEP; e = a + np.hypot(*np.diff(new, axis=0).T).sum(); st = np.arange(len(X)) * STEP; ramp = np.clip(np.minimum(st - a + 15, e + 15 - st) / 15, 0, 1)
    return X[:, :2], X[:, 2] + ramp * (np.minimum(X[:, 2], full / 2) - X[:, 2]), X[:, 3] + ramp * (np.minimum(X[:, 3], full / 2) - X[:, 3])
for a, b, full, vias in sorted(c.cfg.get('via', []), reverse=True):  # corners redrawn through given points [from, to, full width, [[x, y, radius], ...]], where the photo shows only an open junction
    i, j = int(a / STEP), int(b / STEP); V = np.array([C[i], *[v[:2] for v in vias], C[j]], float); C, wl, wr = splice(C, wl, wr, i, j, fillet(V, [v[2] for v in vias]), full)
    print(f'corner {a:.0f}-{b:.0f} redrawn through {len(vias)} points')
for a, b, r, full in sorted(c.cfg.get('square', []), reverse=True):  # street corners [from, to, radius, full width]: the photo shows an open junction, the race has barriers. Both roads run straight to where they meet, rounded off at the given radius
    st = np.arange(len(C)) * STEP; t, _ = frame(C); i, j = int(a / STEP), int(b / STEP); A, B, ta, tb = C[i], C[j], t[i], t[j]
    u, v = np.linalg.solve(np.c_[ta, -tb], B - A); K = A + u * ta; th = np.arccos(np.clip(ta @ tb, -1, 1)); dk = r * np.tan(th / 2); P, Q = K - ta * dk, K + tb * dk
    m = (P + Q) / 2 - K; O = K + m / np.linalg.norm(m) * r / np.cos(th / 2); a0, a1 = np.arctan2(*(P - O)[::-1]), np.arctan2(*(Q - O)[::-1]); a1 = a0 + (a1 - a0 + np.pi) % (2 * np.pi) - np.pi
    arc = O + r * np.c_[np.cos(np.linspace(a0, a1, 40)), np.sin(np.linspace(a0, a1, 40))]
    leg = lambda X, Y: X + np.linspace(0, 1, max(2, int(np.linalg.norm(Y - X) / .5)))[:, None] * (Y - X)
    new = np.vstack([A[None], leg(A, P)[1:], arc[1:-1], leg(Q, B)[:-1], B[None]]); C, wl, wr = splice(C, wl, wr, i, j, new, full)
    print(f'square corner {a:.0f}-{b:.0f}: turn {np.degrees(th):.0f} deg, legs {u:.0f} / {v:.0f} m')
print(f'length {resample(C, STEP)[1]:.0f} m (official {c.cfg["officialLength"]}), mean width {(wl + wr).mean():.1f} m, unclear line {(ql < 15).mean() * 100:.1f}% / {(qr < 15).mean() * 100:.1f}%')
np.savez(f'{c.raw}/edges.npz', C=C, wl=wl, wr=wr)
