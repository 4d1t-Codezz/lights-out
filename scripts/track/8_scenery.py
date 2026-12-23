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
def beside(P, gap=2.5):
    """A building whose outline reaches over the road, cut back to the roadside. Map outlines are often a metre or two out. None if most of it would go, or it still reaches the road: then the map is wrong."""
    Q = dens(P); off, i, sd = offs(Q); own = np.sign(np.median(sd)); d = np.where(sd == own, off + np.where(sd > 0, WL[i], WR[i]), -1e3); least = np.where(own > 0, WL[i], WR[i]) + gap; over = d < least
    Q[over] = C[i[over]] + own * nv[i[over]] * least[over, None]; Q = cv2.approxPolyDP(Q.astype(np.float32), .2, True)[:, 0].astype(float)
    return Q if len(Q) > 2 and area(Q) > .6 * area(P) and offs(dens(Q))[0].min() > 1.5 else None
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
    off, _, sd = offs(F); clear = (off > 1.5) & (np.sign(sd) == np.sign(np.median(sd)))  # an outline that takes in a bridge over the road runs across it: keep the longest piece that stays beside it
    if not clear.all():
        e = np.flatnonzero(np.diff(np.r_[0, clear.astype(int), 0])).reshape(-1, 2); a, b = e[np.argmax(e[:, 1] - e[:, 0])] if len(e) else (0, 0)
        if b - a < 8: return None
        F, D = F[a:b], D[a:b]
    if s < 0: F, D = F[::-1], D[::-1]
    return F, float(np.percentile(D, 35))
seen, B, S, big = set(), [], [], []
for f in ('buildings', 'buildings_wide', 'surroundings'):  # open stands are often on the map without being buildings
    if not os.path.exists(f'{c.raw}/{f}.json'): continue
    for e in json.load(open(f'{c.raw}/{f}.json', encoding='utf8'))['elements']:
        t = e.get('tags', {}); part = t.get('building:part'); k = t.get('building') or t.get('man_made') or t.get('leisure') or part
        if e['id'] in seen or 'geometry' not in e or k in (None, 'no', 'pier', 'breakwater', 'bridge', 'construction', 'groyne', 'pipeline', 'embankment', 'ceremonial_gate') or len(e['geometry']) < 4: continue
        open_ = t.get('leisure') == 'bleachers' and not t.get('building')
        if f == 'surroundings' and not open_: continue
        P = pts(e['geometry']); a = area(P); seen.add(e['id']); name = t.get('name:en') or t.get('name') or ''; d, i = tree.query(P); near = d.min()
        if a < 25 or (part and near > 250) or (part and k not in ('yes', 'hotel')): continue
        if k == 'grandstand' or t.get('grandstand') == 'yes' or t.get('leisure') == 'bleachers' or re.search(r'grandstand|\btribun[ae]\b|hoofdtribune', f"{t.get('name', '')} {name}", re.I):
            r = stand(P) if near < 160 else None
            if r: S.append(dict(name=name or 'Grandstand', front=fl(r[0]), depth=round(r[1], 1), len=round(2. * (len(r[0]) - 1)))); continue
            if near < 160: print(f'a grandstand on the map that could not be drawn as one: {name or "no name"} at {T["step"] * i[d.argmin()]:.0f} m, {near:.0f} m from the middle of the road, {a:.0f} m2')
            if open_: continue  # too small or too odd to draw as a stand, and no building either
            k = 'yes'
        h = num(t.get('height')) or (num(t.get('building:levels')) or 0) * 3.4 or {'carport': 3, 'roof': 5, 'service': 4, 'house': 7, 'villa': 8, 'residential': 9, 'apartments': 22, 'hotel': 28, 'stadium': 30, 'storage_tank': 12, 'tower': 30}.get(k) or (6 if a < 250 else 9 if a < 1500 else 13)
        b = num(t.get('min_height')) or (num(t.get('building:min_level')) or 0) * 3.4; off, _, side = offs(dens(P, 2.)); o = {}
        if t.get('roof:shape') == 'dome' and t.get('building:material') == 'glass' and a > 1500: o = {'k': 'shell'}  # the hotel's glass grid
        elif off.min() < 1.5 and b < 5:
            P = beside(P)
            if P is None: continue
        if not o and k in ('roof', 'carport', 'storage_tank', 'stadium', 'tower'): o = {'k': k}
        rec = dict(p=fl(P), h=round(h, 1), b=round(b, 1), **({'name': name} if name else {}), **o); B.append(rec); big.append((rec, P, a))
for m_ in c.cfg.get('noStands', []):  # places the map calls a stand but the photo shows as bare ground: the metres where the middle of the front row is
    k = min(range(len(S)), key=lambda q: abs(T['step'] * tree.query(np.array(S[q]['front']).reshape(-1, 2).mean(0))[1] - m_)); print('no stand in the photo:', S[k]['name'], 'at', m_); S.pop(k)
# grandstands the map does not have, read off the photo: [name, side (1 left, -1 right), depth, [[metres from the finish line, metres from the centre of the road to the front row], ...]]
for name, sg, deep, front in c.cfg.get('stands', []):
    u, near = np.array(front, float).T; v = np.arange(u.min(), u.max() + .01, 2.) if u[-1] - u[0] > 20 else u; d = np.interp(v, u, near) if len(v) != len(u) else near; i = np.round(v / T['step']).astype(int) % len(C); F = dens(C[i] + sg * nv[i] * d[:, None], 2., False)  # evenly along the front row, which may run away from the road
    F = np.stack([gf(F[:, k], 2, mode='nearest') for k in (0, 1)], 1); F = F[::-1] if sg > 0 else F  # the road lies to the left of the front row
    q = np.gradient(F, axis=0); q /= np.hypot(*q.T)[:, None]; floor = np.vstack([F, (F + deep * np.stack([q[:, 1], -q[:, 0]], 1))[::-1]]).astype(np.float32); inside = [r for r, P, _ in big if cv2.pointPolygonTest(floor, tuple(map(float, P.mean(0))), False) >= 0]  # the map has some stands as plain buildings
    twice = [r for r in S if not r.get('hand') and cv2.pointPolygonTest(cv2.convexHull(floor), tuple(map(float, np.array(r['front']).reshape(-1, 2).mean(0))), True) > -4]  # already there from the map: the one read off the photo was checked against it
    if twice: print(f'{name}: replaces the map\'s', ', '.join(r['name'] for r in twice)); S[:] = [r for r in S if not any(r is x for x in twice)]
    if inside: print(f'{name}: takes the place of', ', '.join(r.get('name', 'a map building') for r in inside)); B[:] = [r for r in B if not any(r is x for x in inside)]; big[:] = [g for g in big if not any(g[0] is x for x in inside)]
    S.append(dict(name=name, hand=1, front=fl(F), depth=deep, len=round(float(np.hypot(*np.diff(F, axis=0).T).sum()))))
for st_ in S:  # the map can have a stand twice, as seats and as the structure under them: a block that stands inside the seats would hide them
    F = np.array(st_['front']).reshape(-1, 2); q = np.gradient(F, axis=0); q /= np.maximum(np.hypot(*q.T), 1e-6)[:, None]; floor = np.vstack([F, (F + (st_['depth'] + 3) * np.stack([q[:, 1], -q[:, 0]], 1))[::-1]]); o_ = floor.min(0) - 60; wh = tuple(int(v) for v in np.ptp(floor, 0) + 120); at_ = lambda P: [np.round(P - o_).astype(np.int32)]; m_ = np.zeros(wh[::-1], np.uint8); cv2.fillPoly(m_, at_(floor), 1); gone = []
    for r, P, a in big:
        if r['b'] < 3 and (P.min(0) > o_).all() and (P.max(0) < o_ + wh).all(): z_ = np.zeros_like(m_); cv2.fillPoly(z_, at_(P), 1); gone += [r] if (z_ & m_).sum() > .8 * z_.sum() and z_.sum() > 60 else []
    if gone: print(f"{st_['name']}: leaves out", len(gone), 'block(s) standing in its seats'); B[:] = [r for r in B if not any(r is x for x in gone)]; big[:] = [g for g in big if not any(g[0] is x for x in gone)]
for r, P, a in list(big):  # a stadium's outline, where the map also has its stands one by one, would be a solid block over the field; a roof over seats has to clear them
    held = [s_ for s_ in S if cv2.pointPolygonTest(P.astype(np.float32), tuple(map(float, np.array(s_['front']).reshape(-1, 2).mean(0))), False) >= 0]
    if r.get('k') == 'stadium' and len(held) > 0: print(r.get('name', 'a stadium') + ': drawn as its', len(held), 'stand(s)'); B[:] = [x for x in B if x is not r]; big[:] = [g for g in big if g[0] is not r]
    if r.get('k') == 'roof' and held and r['h'] == 5: r['h'] = round(8 + .55 * max(s_['depth'] for s_ in held), 1)
if c.cfg.get('pitBuilding'):  # gone from the map but standing in the race week photo: [from, to (metres from the finish line), d of its front, d of its back, height]
    a_, b_, f_, k_, h_ = c.cfg['pitBuilding']; i = np.round(np.arange(a_, b_ + 1, 4.) / T['step']).astype(int) % len(C); P = np.vstack([C[i] + nv[i] * f_, (C[i] + nv[i] * k_)[::-1]]); hull = P.astype(np.float32)
    gone = [r for r, Q, _ in big if cv2.pointPolygonTest(hull, tuple(map(float, Q.mean(0))), False) >= 0]; print('pit building from the photo, takes the place of', len(gone), 'map building(s)'); B[:] = [r for r in B if not any(r is x for x in gone)]; B.append(dict(p=fl(P), h=h_, b=0, k='pit'))
else:  # the long building beside the start line is the pit building
    best = None
    for rec, P, a in big:
        q = dens(P, 4.); off, i, side = offs(q); s = i * T['step']; on = (off < 45) & (np.sign(side) == np.sign(c.cfg['pit']['garages']) if c.cfg.get('pit') else True) & ((s > T['length'] - 120) | (s < T['startS'] + 250)); L = on.sum()
        if L > 30 and a > 2500 and (best is None or L > best[0]): best = (L, rec)
    if not best: raise SystemExit('no pit building on the map beside the start line: read it off the photo (pitBuilding in the config), the game cannot load without one')
    best[1]['k'] = 'pit'; best[1]['h'] = max(best[1]['h'], 14); print('pit building', best[1].get('name'), best[0])
# bridges that pass over the track
BR = []
for e in json.load(open(f'{c.raw}/surroundings.json', encoding='utf8'))['elements']:
    t = e.get('tags', {})
    if t.get('bridge') and t.get('highway') not in (None, 'steps') and 'geometry' in e:
        P = raw(e['geometry']); q = dens(P, 2., False); off, i, _ = offs(q)
        if off.min() < 0:
            k = int(np.argmin(off)); at = float(i[k] * T['step'])
            if any(abs((at - g + T['length'] / 2) % T['length'] - T['length'] / 2) < 10 for g in c.cfg.get('noBridge', [])): continue  # still on the map, but gone in the photo
            BR.append(dict(p=fl(P), w={'motorway': 17, 'trunk': 14, 'primary': 12, 'secondary': 9, 'footway': 3.5, 'path': 3.5, 'cycleway': 3.5, 'pedestrian': 5, 'service': 5, 'track': 4}.get(t['highway'], 8), s=round(at)))
for s_, a_, z_, w_, *paint_ in c.cfg.get('bridges', []):  # seen in the photo but not on the map
    k = int(round(s_ / T['step'])) % N; BR.append(dict(p=fl([C[k] + nv[k] * a_, C[k] + nv[k] * z_]), w=w_, s=round(s_), **({'c': paint_[0]} if paint_ else {})))
tr = []
for e in json.load(open(f'{c.raw}/surroundings.json', encoding='utf8'))['elements']:
    t = e.get('tags', {})
    if t.get('natural') == 'tree' and 'lat' in e: tr.append(c.ll2m(e['lat'], e['lon']))
    elif t.get('natural') == 'tree_row' and 'geometry' in e: tr += list(dens(raw(e['geometry']), 7., False))
tr = np.array(tr).reshape(-1, 2)
if len(tr): tr = tr[offs(tr)[0] > 6]
if c.cfg.get('photoTrees'):  # no mapped trees here: woods are dark, green-brown and rough in the photo, so plant one in each dark rough patch
    from scipy.ndimage import uniform_filter; im = c.load_sat(); G = T['ground']; X, Y = np.meshgrid(np.arange(G['x0'] + 2, G['x0'] + G['w'] * G['g'] - 2, 1.), np.arange(G['y0'] + 2, G['y0'] + G['h'] * G['g'] - 2, 1.)); u, v = c.m2px(X, Y); q = cv2.remap(cv2.GaussianBlur(im, (0, 0), 1.), u.astype(np.float32), v.astype(np.float32), cv2.INTER_LINEAR).astype(np.float32); V = q.max(2); mu = uniform_filter(V, 9); sd = np.sqrt(np.maximum(uniform_filter(V * V, 9) - mu * mu, 0)); ch = q[..., 1] - q[..., 0]
    pale = c.cfg.get('pale', 1.)  # in a pale, sunlit photo trees are lighter too
    ok = (mu < 100 * pale) & (sd > 15) & (V < 88 * pale) & (uniform_filter(ch, 9) > 4); of = offs(np.stack([X.ravel(), Y.ravel()], 1))[0].reshape(X.shape); ok &= of > c.cfg.get('treeGap', 16)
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
    # a circuit with no trees in its photo still needs one row here, placed far from the track
    tr = np.array(keep_ if len(keep_) else [[C[:, 0].max() + 900., C[:, 1].max() + 900.]]); print('trees from the photo', len(keep_))
# ---- open water, read from the photo (dark, blue-green, large and flat)
im = c.load_sat(); G = T['ground']; R0 = 1.; w, h = int(G['w'] * G['g']), int(G['h'] * G['g']); X, Y = np.meshgrid(G['x0'] + np.arange(w) + .5, G['y0'] + h - np.arange(h) - .5); u, v = c.m2px(X, Y)
a = cv2.remap(cv2.GaussianBlur(im, (0, 0), 1.5), u.astype(np.float32) - .5, v.astype(np.float32) - .5, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); r, g, b = a[..., 2], a[..., 1], a[..., 0]
dark = ((r < 15) & (g < 36) & (b < 40) & (g > r * 1.4) & (b > g * .3)).astype(np.uint8); dark = cv2.morphologyEx(dark, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)); nc, lab, st, _ = cv2.connectedComponentsWithStats(dark); keep = np.isin(lab, [k for k in range(1, nc) if st[k, 4] > 6000]).astype(np.uint8)
if c.cfg.get('water'):  # lighter or greener water: spread out from marked points [x, y in metres, how much the colour may change from one 2 m square to the next]
    s_ = cv2.medianBlur(np.clip(cv2.resize(a, (w // 2, h // 2), interpolation=cv2.INTER_AREA), 0, 255).astype(np.uint8), 9); W_ = np.zeros((h // 2, w // 2), np.uint8)
    for x, y, q in c.cfg['water']: m_ = np.zeros((h // 2 + 2, w // 2 + 2), np.uint8); cv2.floodFill(s_.copy(), m_, (int((x - G['x0']) / 2), int((G['y0'] + h - y) / 2)), 0, (q,) * 3, (q,) * 3, 8 | cv2.FLOODFILL_MASK_ONLY | (1 << 8)); W_ |= m_[1:-1, 1:-1]; print(f'water from {x:.0f}, {y:.0f}: {m_[1:-1, 1:-1].sum() * 4 / 1e4:.1f} ha')
    keep |= cv2.resize(cv2.morphologyEx(W_, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)), (w, h), interpolation=cv2.INTER_NEAREST)
keep &= offs(np.stack([X.ravel(), Y.ravel()], 1))[0].reshape(h, w) > 12
if len(tr) > 1:  # the dark edge of a lake looks like a tree in the photo
    wet = cv2.dilate(keep, np.ones((5, 5), np.uint8)); on = wet[np.clip((G['y0'] + h - tr[:, 1]).astype(int), 0, h - 1), np.clip((tr[:, 0] - G['x0']).astype(int), 0, w - 1)] > 0; on &= (tr[:, 0] > G['x0']) & (tr[:, 0] < G['x0'] + w) & (tr[:, 1] > G['y0']) & (tr[:, 1] < G['y0'] + h)
    if on.any() and not on.all(): tr = tr[~on]; print(int(on.sum()), 'trees stood in the water and are gone')
if c.cfg.get('photoTrees'): w_ = 1 / (30 + offs(tr)[0]); tr = tr[r_.choice(len(tr), min(len(tr), c.cfg['photoTrees']), replace=False, p=w_ / w_.sum())]  # the nearest ones first
boats = [[x, y, round(math.radians(a_), 2), l, round(l * (.2 if l > 25 else .26), 1)] for x, y, a_, l in c.cfg.get('boats', [])]  # placed by eye from the photo
cv2.imwrite(f'{c.out}/water.png', cv2.resize(keep * 255, (w // 2, h // 2), interpolation=cv2.INTER_AREA))
# the wide photo, resampled onto a plain north-up square
c.M = json.load(open(f'{c.raw}/far.json')); far = cv2.imread(f'{c.raw}/far.jpg'); R = c.cfg.get('farRadius', 3600) - 60; m = (C.min(0) + C.max(0)) / 2; M = 3072; g = (np.arange(M) + .5) / M * 2 * R - R; X, Y = np.meshgrid(m[0] + g, m[1] - g); u, v = c.m2px(X, Y)
far = cv2.remap(far, u.astype(np.float32) - .5, v.astype(np.float32) - .5, cv2.INTER_LINEAR); j_ = json.load(open(f'{c.out}/track.json'))['ground']; s_ = cv2.imread(f'{c.out}/sat.jpg', cv2.IMREAD_REDUCED_COLOR_8)
bx = [int(round(q)) for q in ((j_['x0'] - m[0] + R) / 2 / R * M, (j_['x0'] + j_['w'] * j_['g'] - m[0] + R) / 2 / R * M, (m[1] + R - j_['y0'] - j_['h'] * j_['g']) / 2 / R * M, (m[1] + R - j_['y0']) / 2 / R * M)]; ratio = light(s_).mean((0, 1)) / light(far[max(0, bx[2]):bx[3], max(0, bx[0]):bx[1]]).mean((0, 1)); print('far photo, light multiplied by', np.clip(ratio, .5, 1.6).round(2), 'to match the near one')
cv2.imwrite(f'{c.out}/far.jpg', expose(far, np.clip(ratio, .5, 1.6)), [cv2.IMWRITE_JPEG_QUALITY, 86])
for s in S: s.pop('hand', None)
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
