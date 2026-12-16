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
        m = np.clip(np.minimum(st - a, b - st) / 12, 0, 1); m = m * m * (3 - 2 * m); w, o = (wl, wr) if sg > 0 else (wr, wl); w += m * np.minimum(full - o - w, 0)
    _, n = frame(C); C = C + n * ((wl - wr) / 2)[:, None]; wl = wr = (wl + wr) / 2
print(f'length {resample(C, STEP)[1]:.0f} m (official {c.cfg["officialLength"]}), mean width {(wl + wr).mean():.1f} m, unclear line {(ql < 15).mean() * 100:.1f}% / {(qr < 15).mean() * 100:.1f}%')
np.savez(f'{c.raw}/edges.npz', C=C, wl=wl, wr=wr)
