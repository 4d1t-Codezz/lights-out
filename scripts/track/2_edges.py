"""Trace both painted white lines on the satellite image. Gives the true centreline and true widths."""
import sys
from geo import *
from scipy.ndimage import gaussian_filter1d as gf, median_filter
c = Circuit(sys.argv[1]); im = c.load_sat(); lum = im.max(2); STOP = c.cfg.get('edgeStop', 0); STEP, DL, W = 2.0, .15, 20; PULL = c.cfg.get('widthPull', 0); w_ = dict(mode='wrap')
C, L = resample(c.osm_path(), STEP); d = np.arange(-W, W + 1e-6, DL)
for k in (0, 1): C[:, k] = gf(C[:, k], 1.5, **w_)
paint = ((im[..., 2] - im[..., 0] > 60) | (im[..., 0] - im[..., 2] > 18) | (im.min(2) > 205)).astype(np.float32) if STOP else None  # for circuits with painted run-off: red, blue or white, so not the road
def measure(C):
    PA = gf(strip(c, C, d, paint), 1.2, axis=0, **w_) if STOP else None
    S = gf(strip(c, C, d, lum), 1.2, axis=0, **w_)  # averaged along the track: paint is continuous, noise is not
    LV, GAIN = 70, 1  # a road this dark or darker is as expected
    if c.cfg.get('auto'):  # otherwise go by the road's own brightness: on pale asphalt the line stands out less, and pale does not mean paint
        ref = gf(median_filter(np.median(S[:, np.abs(d) < 3], 1), 31, **w_), 12, **w_)[:, None]; LV = np.maximum(70, ref[:, 0] * 1.12); GAIN = np.clip(170 / (255 - np.minimum(ref[:, 0], 250)), 1, 3.4)
        if STOP: raw = strip(c, C, d, im); lo_ = raw.min(2); PA = gf((((raw[..., 2] - raw[..., 0] > 60) | (raw[..., 0] - raw[..., 2] > 18 + .12 * ref) | (lo_ > np.maximum(205, ref * 1.16)))).astype(np.float32), 1.2, axis=0, **w_)
    cs = np.cumsum(np.pad(S, ((0, 0), (1, 0))), 1); win = int(2 / DL); g = int(.35 / DL); out = []
    for sg in (1, -1):
        idx = np.where((d * sg > 4.2) & (d * sg < c.cfg.get('maxHalf', 13)))[0]; idx = idx if sg > 0 else idx[::-1]; sc = np.zeros((len(S), len(idx)))
        for q, j in enumerate(idx):
            inner = (cs[:, j - g] - cs[:, j - g - win]) / win if sg > 0 else (cs[:, j + g + win + 1] - cs[:, j + g + 1]) / win
            sc[:, q] = np.clip((S[:, j] - inner) * GAIN, 0, 90) - .35 * np.clip(inner - LV, 0, 200)
        if STOP: sc -= STOP * np.clip(np.cumsum(PA[:, idx], 1) * DL - .5, 0, 4)  # metres of paint already crossed
        if PULL: sc -= PULL * np.clip(np.abs(d[idx] * sg - c.cfg['width'] / 2) - .5, 0, 5)  # "widthPull": the line is looked for near the known width
        p = dp(sc, 2, 6.); w = d[idx][p] * sg; out += [gf(median_filter(w, 9, **w_), 2, **w_), sc[np.arange(len(S)), p]]
    return out
def onto_road(C, R=20., passes=3):
    """"onRoad", for streets and parks without clear white lines: slides the line sideways onto the road, going by the asphalt in the photo and the streets on the map."""
    import json, cv2; from scipy.spatial import cKDTree
    W2 = c.cfg['width'] / 2; kinds = ('motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'raceway', 'primary_link', 'secondary_link', 'tertiary_link', 'trunk_link', 'service', 'living_street'); Q = []
    for e in json.load(open(f'{c.raw}/surroundings.json', encoding='utf8'))['elements']:
        if e.get('tags', {}).get('highway') not in kinds or len(e.get('geometry', [])) < 2 or e['tags'].get('tunnel'): continue
        P = np.array([c.ll2m(p['lat'], p['lon']) for p in e['geometry']]); s = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; X = np.stack([np.interp(np.arange(0, s[-1] + 1, 1.), s, P[:, k]) for k in (0, 1)], 1)
        if len(X) > 2: g = np.gradient(X, axis=0); Q.append(np.hstack([X, g / np.maximum(np.hypot(*g.T), 1e-6)[:, None]]))
    Q = np.vstack(Q) if Q else np.zeros((0, 4)); soft = cv2.GaussianBlur(im, (0, 0), 1.2); dd = np.arange(-R - W2 - 4, R + W2 + 4.01, .5); cand = np.arange(-R, R + .01, .5); at = lambda v: np.clip(((v - dd[0]) / .5).round().astype(int), 0, len(dd))
    for it in range(passes):
        C, _ = resample(C, STEP); t, n = frame(C); S = strip(c, C, dd, soft); A = gf((surface(S, road_colour(S, dd)[:, None]) == 0).astype(np.float32), 3, axis=0, **w_); cs = np.cumsum(np.pad(A, ((0, 0), (1, 0))), 1) * .5; M = np.zeros((len(C), len(dd)), np.float32)
        a, b, a3, b3 = at(cand - W2), at(cand + W2), at(cand - W2 - 3), at(cand + W2 + 3); road = (cs[:, b] - cs[:, a]) / (2 * W2); beside = (cs[:, a] - cs[:, a3] + cs[:, b3] - cs[:, b]) / 6
        if len(Q):
            dist, i = cKDTree(C).query(Q[:, :2]); ok = (dist < R + W2) & (np.abs((Q[:, 2:] * t[i]).sum(1)) > .9); o = ((Q[:, :2] - C[i]) * n[i]).sum(1); np.add.at(M, (i[ok], np.clip(((o[ok] - dd[0]) / .5).round().astype(int), 0, len(dd) - 1)), 1.); M = np.minimum(gf(gf(M, 3, axis=0, **w_), 1.5, axis=1) * 5, 1.)
        ms = np.cumsum(np.pad(M, ((0, 0), (1, 0))), 1) * .5; near = np.minimum((ms[:, at(cand + W2 * .8)] - ms[:, at(cand - W2 * .8)]) / 3, 1.5)
        off = gf(median_filter(cand[dp(40 * road - 22 * beside + c.cfg.get('mapPull', 14) * near - .25 * np.abs(cand), 2, 5.)], 7, **w_), 3, **w_); C = C + n * off[:, None]; C = np.stack([gf(C[:, k], 3, **w_) for k in (0, 1)], 1); print(f'onto the road, pass {it + 1}: moved {np.abs(off).mean():.1f} m on average, {np.abs(off).max():.1f} at most')
    return C
if c.cfg.get('onRoad'): C = onto_road(C)
FIXED = c.cfg.get('fixedWidth')  # no usable photo (Madrid was still a building site): the outline as drawn, at the known width
for it in range(0 if FIXED else 4):
    C, L = resample(C, STEP); wl, ql, wr, qr = measure(C); _, n = frame(C); C = C + n * ((wl - wr) / 2)[:, None]
    for k in (0, 1): C[:, k] = gf(C[:, k], 2., **w_)
if FIXED: C, L = resample(C, STEP); wl, wr = np.full(len(C), FIXED / 2), np.full(len(C), FIXED / 2); ql = qr = np.zeros(len(C))
else: wl, ql, wr, qr = measure(C)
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
