"""Real surroundings from OpenStreetMap and the photo: buildings, grandstands, bridges, trees, water and boats -> scenery.json, far.jpg, water.png."""
import sys, re, os, cv2
from geo import *
from scipy.ndimage import gaussian_filter1d as gf
from scipy.spatial import cKDTree
c = Circuit(sys.argv[1]); T = json.load(open(f'{c.out}/track.json')); C = np.array([T['x'], T['y']]).T; N = len(C); tree = cKDTree(C); WL, WR = np.array(T['wl']), np.array(T['wr']); HW = (WL + WR) / 2; tv, nv = frame(C)
num = lambda v: float(re.findall(r'[\d.]+', v)[0]) if v and re.findall(r'[\d.]+', v) else None
def raw(g): return np.array([c.ll2m(p['lat'], p['lon']) for p in g])
def pts(g): P = raw(g); return P[:-1] if len(P) > 2 and np.hypot(*(P[0] - P[-1])) < .5 else P
area = lambda P: abs(np.dot(P[:, 0], np.roll(P[:, 1], 1)) - np.dot(P[:, 1], np.roll(P[:, 0], 1))) / 2
fl = lambda P, k=2: [round(float(v), k) for v in np.asarray(P).ravel()]
def dens(P, h=1., closed=True):
    Q = np.vstack([P, P[:1]]) if closed else P; l = np.r_[0, np.cumsum(np.hypot(*np.diff(Q, axis=0).T))]; u = np.arange(0, l[-1] - (h * .5 if closed else 0), h) if closed else np.linspace(0, l[-1], max(2, round(l[-1] / h) + 1)); return np.stack([np.interp(u, l, Q[:, k]) for k in (0, 1)], 1)
def offs(P):  # distance outside the road edge, station, side
    d, i = tree.query(P); s = ((P - C[i]) * nv[i]).sum(1); return np.abs(s) - np.where(s > 0, WL[i], WR[i]), i, np.sign(s)
def ray(P, o, u, far=80.):  # distances where a ray meets a polygon outline
    A, B = P, np.roll(P, -1, 0); e = B - A; den = u[0] * e[:, 1] - u[1] * e[:, 0]; w = A - o
    with np.errstate(all='ignore'): t = (w[:, 0] * e[:, 1] - w[:, 1] * e[:, 0]) / den; k = (w[:, 0] * u[1] - w[:, 1] * u[0]) / den
    return np.sort(t[(np.abs(den) > 1e-9) & (k >= 0) & (k < 1) & (t > .5) & (t < far)])
def stand(P):
    """The edge facing the track as a line, left to right seen from the seats, and the depth behind it."""
    Q = dens(P, 1.); ctr = np.array([np.dot(Q[:, 0], np.ones(len(Q))), Q[:, 1].sum()]) / len(Q); d, i = tree.query(Q); m = cv2.contourArea(P.astype(np.float32))
    front = np.array([len(ray(P, q, (C[k] - q) / max(np.hypot(*(C[k] - q)), .1), float(dd))) == 0 for q, k, dd in zip(Q, i, d)]); n = len(Q); best = (0, 0); k = 0
    if front.all(): return None
    st = int(np.argmin(front)); run = 0
    for a in range(1, n + 1):
        if front[(st + a) % n]: run += 1
        else: run = 0
        if run > best[0]: best = (run, (st + a) % n)
    L, e = best; idx = (e - L + 1 + np.arange(L)) % n; F = Q[idx]
    if L < 30: return None
    F = np.stack([gf(F[:, k], 5, mode='nearest') for k in (0, 1)], 1); F = dens(F, 2., False); t = np.gradient(F, axis=0); t /= np.hypot(*t.T)[:, None]; nn = np.stack([-t[:, 1], t[:, 0]], 1)
    j = tree.query(F)[1]; s = np.sign(np.median(((C[j] - F) * nn).sum(1))); out = -s * nn; D = np.array([next(iter(ray(P, f + o * .2, o)), 0) for f, o in zip(F, out)]); md = np.median(D); ok = D > md * .6; ok &= D < md * 1.7; a, b = np.argmax(ok), len(ok) - np.argmax(ok[::-1]); F, D = F[a:b], np.clip(D[a:b], md * .6, md * 1.25)
    if s < 0: F, D = F[::-1], D[::-1]
    return F, float(np.percentile(D, 35))
seen, B, S, big = set(), [], [], []
for f in ('buildings', 'buildings_wide'):
    if not os.path.exists(f'{c.raw}/{f}.json'): continue
    for e in json.load(open(f'{c.raw}/{f}.json', encoding='utf8'))['elements']:
        t = e.get('tags', {}); part = t.get('building:part'); k = t.get('building') or t.get('man_made') or t.get('leisure') or part
        if e['id'] in seen or 'geometry' not in e or k in (None, 'no', 'pier', 'breakwater', 'bridge', 'construction', 'groyne', 'pipeline', 'embankment', 'ceremonial_gate') or len(e['geometry']) < 4: continue
        P = pts(e['geometry']); a = area(P); seen.add(e['id']); name = t.get('name:en') or t.get('name') or ''; d, i = tree.query(P); near = d.min()
        if a < 25 or (part and near > 250) or (part and k not in ('yes', 'hotel')): continue
        if k == 'grandstand' or 'grandstand' in name.lower():
            r = stand(P) if near < 160 else None
            if r: S.append(dict(name=name or 'Grandstand', front=fl(r[0]), depth=round(r[1], 1), len=round(2. * (len(r[0]) - 1)))); continue
            k = 'yes'
        h = num(t.get('height')) or (num(t.get('building:levels')) or 0) * 3.4 or {'carport': 3, 'roof': 5, 'service': 4, 'house': 7, 'villa': 8, 'residential': 9, 'apartments': 22, 'hotel': 28, 'stadium': 30, 'storage_tank': 12, 'tower': 30}.get(k) or (6 if a < 250 else 9 if a < 1500 else 13)
        b = num(t.get('min_height')) or (num(t.get('building:min_level')) or 0) * 3.4; off, _, side = offs(dens(P, 2.)); o = {}
        if t.get('roof:shape') == 'dome' and t.get('building:material') == 'glass' and a > 1500: o = {'k': 'shell'}  # the hotel's glass grid
        elif off.min() < 1.5 and b < 5: continue  # a map outline that would stand on the road
        elif k in ('roof', 'carport', 'storage_tank', 'stadium', 'tower'): o = {'k': k}
        rec = dict(p=fl(P), h=round(h, 1), b=round(b, 1), **({'name': name} if name else {}), **o); B.append(rec); big.append((rec, P, a))
for cfg in c.cfg.get('pitBuilding', [None])[:1]:  # the long building beside the start line is the pit building
    best = None
    for rec, P, a in big:
        q = dens(P, 4.); off, i, side = offs(q); s = i * T['step']; on = (off < 45) & ((s > T['length'] - 120) | (s < T['startS'] + 250)); L = on.sum()
        if L > 30 and a > 2500 and (best is None or L > best[0]): best = (L, rec)
    if best: best[1]['k'] = 'pit'; best[1]['h'] = max(best[1]['h'], 14); print('pit building', best[1].get('name'), best[0])
# bridges that pass over the track
BR = []
for e in json.load(open(f'{c.raw}/surroundings.json', encoding='utf8'))['elements']:
    t = e.get('tags', {})
    if t.get('bridge') and t.get('highway') not in (None, 'steps') and 'geometry' in e:
        P = raw(e['geometry']); q = dens(P, 2., False); off, i, _ = offs(q)
        if off.min() < 0: k = int(np.argmin(off)); BR.append(dict(p=fl(P), w={'motorway': 17, 'motorway_link': 8, 'secondary': 9, 'unclassified': 8}.get(t['highway'], 3.5), s=round(float(i[k] * T['step']))))
tr = []
for e in json.load(open(f'{c.raw}/surroundings.json', encoding='utf8'))['elements']:
    t = e.get('tags', {})
    if t.get('natural') == 'tree' and 'lat' in e: tr.append(c.ll2m(e['lat'], e['lon']))
    elif t.get('natural') == 'tree_row' and 'geometry' in e: tr += list(dens(raw(e['geometry']), 7., False))
tr = np.array(tr).reshape(-1, 2)
if len(tr): tr = tr[offs(tr)[0] > 6]
if c.cfg.get('photoTrees'):  # no mapped trees here: woods are dark, green-brown and rough in the photo, so plant one in each dark rough patch
    from scipy.ndimage import uniform_filter; im = c.load_sat(); G = T['ground']; X, Y = np.meshgrid(np.arange(G['x0'] + 2, G['x0'] + G['w'] * G['g'] - 2, 1.), np.arange(G['y0'] + 2, G['y0'] + G['h'] * G['g'] - 2, 1.)); u, v = c.m2px(X, Y); q = cv2.remap(cv2.GaussianBlur(im, (0, 0), 1.), u.astype(np.float32), v.astype(np.float32), cv2.INTER_LINEAR).astype(np.float32); V = q.max(2); mu = uniform_filter(V, 9); sd = np.sqrt(np.maximum(uniform_filter(V * V, 9) - mu * mu, 0)); ch = q[..., 1] - q[..., 0]
    ok = (mu < 100) & (sd > 15) & (V < 88) & (uniform_filter(ch, 9) > 4); of = offs(np.stack([X.ravel(), Y.ravel()], 1))[0].reshape(X.shape); ok &= of > 16
    for rec, P, _ in big: cv2.fillPoly(o_ := ok.astype(np.uint8), [np.round((P - [X[0, 0], Y[0, 0]])).astype(np.int32)], 0); ok &= o_ > 0
    for s in S:
        F = np.array(s['front']).reshape(-1, 2); t_ = F[-1] - F[0]; t_ /= np.hypot(*t_); B_ = F[::-1] + np.array([-t_[1], t_[0]]) * -(s['depth'] + 4); o_ = ok.astype(np.uint8); cv2.fillPoly(o_, [np.round(np.vstack([F, B_]) - [X[0, 0], Y[0, 0]]).astype(np.int32)], 0); ok &= o_ > 0
    near_ = np.zeros(ok.shape, np.uint8); pp = lambda P: np.round(P - [X[0, 0], Y[0, 0]]).astype(np.int32)  # the shadows beside buildings, stands and bridges are dark too
    for rec, P, a_ in big:
        if a_ > 250: cv2.fillPoly(near_, [pp(P)], 1)
    for s in S: cv2.polylines(near_, [pp(np.array(s['front']).reshape(-1, 2))], False, 1, int(2 * s['depth']))
    for b_ in BR: cv2.polylines(near_, [pp(np.array(b_['p']).reshape(-1, 2))], False, 1, 8)
    ok &= cv2.dilate(near_, np.ones((45, 45), np.uint8)) == 0
    dens_ = uniform_filter(ok.astype(np.float32), 25); ok &= dens_ > .12  # a lone dark spot is a post or a shadow
    r_ = np.random.default_rng(3); yy, xx = np.nonzero(ok); o_ = r_.permutation(len(xx)); grid = set(); keep_ = []
    for k in o_:
        key = (int(xx[k] // 8), int(yy[k] // 8))
        if key in grid: continue
        grid.add(key); keep_.append([X[0, 0] + xx[k], Y[0, 0] + yy[k]])
    tr = np.array(keep_); w_ = 1 / (30 + offs(tr)[0]); n_ = min(len(tr), c.cfg['photoTrees']); tr = tr[r_.choice(len(tr), n_, replace=False, p=w_ / w_.sum())]; print('trees from the photo', len(keep_), 'kept', n_)
# ---- open water, read from the photo (dark, blue-green, large and flat)
im = c.load_sat(); G = T['ground']; R0 = 1.; w, h = int(G['w'] * G['g']), int(G['h'] * G['g']); X, Y = np.meshgrid(G['x0'] + np.arange(w) + .5, G['y0'] + h - np.arange(h) - .5); u, v = c.m2px(X, Y)
a = cv2.remap(cv2.GaussianBlur(im, (0, 0), 1.5), u.astype(np.float32) - .5, v.astype(np.float32) - .5, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); r, g, b = a[..., 2], a[..., 1], a[..., 0]
dark = ((r < 15) & (g < 36) & (b < 40) & (g > r * 1.4) & (b > g * .3)).astype(np.uint8); dark = cv2.morphologyEx(dark, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)); nc, lab, st, _ = cv2.connectedComponentsWithStats(dark); keep = np.isin(lab, [k for k in range(1, nc) if st[k, 4] > 6000]).astype(np.uint8)
keep &= offs(np.stack([X.ravel(), Y.ravel()], 1))[0].reshape(h, w) > 12
boats = [[x, y, round(math.radians(a_), 2), l, round(l * (.2 if l > 25 else .26), 1)] for x, y, a_, l in c.cfg.get('boats', [])]  # placed by eye from the photo
cv2.imwrite(f'{c.out}/water.png', cv2.resize(keep * 255, (w // 2, h // 2), interpolation=cv2.INTER_AREA))
# the wide photo, resampled onto a plain north-up square
c.M = json.load(open(f'{c.raw}/far.json')); far = cv2.imread(f'{c.raw}/far.jpg'); R = c.cfg.get('farRadius', 3600) - 60; m = (C.min(0) + C.max(0)) / 2; M = 3072; g = (np.arange(M) + .5) / M * 2 * R - R; X, Y = np.meshgrid(m[0] + g, m[1] - g); u, v = c.m2px(X, Y)
cv2.imwrite(f'{c.out}/far.jpg', cv2.remap(far, u.astype(np.float32) - .5, v.astype(np.float32) - .5, cv2.INTER_LINEAR), [cv2.IMWRITE_JPEG_QUALITY, 86])
json.dump(dict(paint=c.cfg['paint'], buildings=B, stands=S, bridges=BR, boats=boats, trees=fl(tr, 1), far=dict(x=round(float(m[0]), 1), y=round(float(m[1]), 1), r=R)), open(f'{c.out}/scenery.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
print(len(B), 'buildings;', len(tr), 'trees;', len(boats), 'boats; bridges', [(b['s'], b['w']) for b in BR]); print([(s['name'], s['len'], s['depth']) for s in S])
# picture to check
o = cv2.cvtColor(cv2.cvtColor(np.clip(a, 0, 255).astype(np.uint8), cv2.COLOR_BGR2GRAY), cv2.COLOR_GRAY2BGR); o[keep > 0] = (90, 40, 0); f = lambda P: np.round((np.asarray(P).reshape(-1, 2) * [1, -1] + [-G['x0'], G['y0'] + h]) * 8).astype(np.int32)
for b in B: cv2.polylines(o, [f(b['p'])], True, {'pit': (0, 255, 0), 'shell': (255, 0, 255)}.get(b.get('k'), (0, 200, 200)), 1, cv2.LINE_AA, 3)
for s in S:
    F = np.array(s['front']).reshape(-1, 2); cv2.polylines(o, [f(F)], False, (0, 0, 255), 3, cv2.LINE_AA, 3); t = F[1] - F[0]; t /= np.hypot(*t); cv2.line(o, tuple(int(v) for v in f(F[0])[0]), tuple(int(v) for v in f(F[0] + np.array([-t[1], t[0]]) * -s['depth'])[0]), (0, 128, 255), 2, cv2.LINE_AA, 3)
for b in BR: cv2.polylines(o, [f(b['p'])], False, (255, 255, 0), 2, cv2.LINE_AA, 3)
for P_ in tr: cv2.circle(o, tuple(int(v_) for v_ in f(P_)[0] // 8), 3, (0, 255, 120), 1)
for x, y, t, l, w_ in boats: q = np.array([[-l, -w_], [l, -w_], [l, w_], [-l, w_]]) / 2; cs, sn = math.cos(t), math.sin(t); cv2.polylines(o, [f(q @ np.array([[cs, sn], [-sn, cs]]) + [x, y])], True, (0, 255, 0), 1, cv2.LINE_AA, 3)
cv2.imwrite(f'{c.raw}/check_scenery.png', o)
