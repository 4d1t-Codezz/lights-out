"""Trace both painted white lines on the satellite image. Gives the true centreline and true widths."""
import sys
from geo import *
from scipy.ndimage import gaussian_filter1d as gf, median_filter
c = Circuit(sys.argv[1]); lum = c.load_sat().max(2); STEP, DL, W = 2.0, .15, 16; w_ = dict(mode='wrap')
C, L = resample(c.osm_path(), STEP); d = np.arange(-W, W + 1e-6, DL)
for k in (0, 1): C[:, k] = gf(C[:, k], 1.5, **w_)
def measure(C):
    S = gf(strip(c, C, d, lum), 1.2, axis=0, **w_)  # averaged along the track: paint is continuous, noise is not
    cs = np.cumsum(np.pad(S, ((0, 0), (1, 0))), 1); win = int(2 / DL); g = int(.35 / DL); out = []
    for sg in (1, -1):
        idx = np.where((d * sg > 4.2) & (d * sg < 13))[0]; idx = idx if sg > 0 else idx[::-1]; sc = np.zeros((len(S), len(idx)))
        for q, j in enumerate(idx):
            inner = (cs[:, j - g] - cs[:, j - g - win]) / win if sg > 0 else (cs[:, j + g + win + 1] - cs[:, j + g + 1]) / win
            sc[:, q] = np.clip(S[:, j] - inner, 0, 90) - .35 * np.clip(inner - 70, 0, 200)
        p = dp(sc, 2, 6.); w = d[idx][p] * sg; out += [gf(median_filter(w, 9, **w_), 2, **w_), sc[np.arange(len(S)), p]]
    return out
for it in range(4):
    C, L = resample(C, STEP); wl, ql, wr, qr = measure(C); _, n = frame(C); C = C + n * ((wl - wr) / 2)[:, None]
    for k in (0, 1): C[:, k] = gf(C[:, k], 2., **w_)
wl, ql, wr, qr = measure(C)
print(f'length {resample(C, STEP)[1]:.0f} m (official {c.cfg["officialLength"]}), mean width {(wl + wr).mean():.1f} m, unclear line {(ql < 15).mean() * 100:.1f}% / {(qr < 15).mean() * 100:.1f}%')
np.savez(f'{c.raw}/edges.npz', C=C, wl=wl, wr=wr)
