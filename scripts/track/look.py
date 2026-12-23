"""The satellite photo unrolled along the track, for reading positions by eye: python look.py <id> <from> <to> [half width, 20] [--zero] [--plain]
Left of the track is up, the cars drive to the right. Ticks along the top are metres (from the finish; with --zero from the timing zero, before the finish is known); the scale at the side is metres left (+) or right (-) of the centreline.
Green: road edges. Red: barriers. Magenta: kerbs. Yellow: racing line of the position feed. Cyan: pit path from the config. Orange: edges of the finished pit lane. White: finish line, start line and pole slot. --plain leaves the photo clean."""
import sys, cv2
from geo import *
a = [v for v in sys.argv[1:] if not v.startswith('--')]; c = Circuit(a[0]); lo, hi, R = float(a[1]), float(a[2]), float(a[3]) if len(a) > 3 else 20.; zero, plain = '--zero' in sys.argv, '--plain' in sys.argv; im = c.load_sat(np.uint8); PX = 5 if hi - lo <= 1400 and R <= 30 else 3
sec = f'{c.raw}/section.npz'; W = {}
if zero or not os.path.exists(sec):
    e = np.load(f'{c.raw}/edges.npz'); A, L = resample(np.column_stack([e['C'], e['wl'], e['wr']]), 1., c.cfg.get('timing', 0.)); C, W['wl'], W['wr'] = A[:, :2], A[:, 2], A[:, 3]; shift = (c.cfg.get('finishS', 0) - c.cfg.get('timing', 0)) if 'timing' in c.cfg else 0
else:
    q = np.load(sec); cols = ['wl', 'wr', 'wallL', 'wallR', 'kerbL', 'kerbR', 'feedD']; A, L = resample(np.column_stack([q['C'][:, :2]] + [q[k] for k in cols]), 1.); C = A[:, :2]; W = {k: A[:, 2 + j] for j, k in enumerate(cols)}; shift = 0
N = len(C); h = L / N; t, n = frame(C); d = np.arange(R, -R - 1e-6, -1 / PX); rows = []; span = 1500 / PX
marks = [] if plain or 'finishS' not in c.cfg else [('finish', shift), ('start', shift + (c.cfg['startS'] - c.cfg['finishS'] + L / 2) % L - L / 2), ('pole', shift + (c.cfg['firstSlot']['s'] - c.cfg['finishS'] + L / 2) % L - L / 2)]
built, lane = f'{c.out}/pit.json', []
if not zero and not plain and os.path.exists(built): # the finished pit lane, laid back along the track it runs beside
    q = json.load(open(built)); P = np.column_stack([q['x'], q['y']]); g = np.gradient(P, axis=0); g /= np.hypot(*g.T)[:, None]; side = np.stack([-g[:, 1], g[:, 0]], 1)
    for w in (np.array(q['wl']), -np.array(q['wr'])): E = P + side * w[:, None]; k = ((E[:, None] - C[None]) ** 2).sum(2).argmin(1); lane.append(np.stack([np.unwrap(k * h, period=L), ((E - C[k]) * n[k]).sum(1)], 1))
for s0 in np.arange(lo, hi, span):
    s = np.arange(s0, min(s0 + span, hi), 1 / PX); i = np.floor(s / h).astype(int); f = (s / h - i)[:, None]; P = C[i % N] * (1 - f) + C[(i + 1) % N] * f; nn = n[i % N] * (1 - f) + n[(i + 1) % N] * f; X = P[:, 0] + nn[:, 0] * d[:, None]; Y = P[:, 1] + nn[:, 1] * d[:, None]; u, v = c.m2px(X, Y)
    o = np.clip(cv2.remap(im, u.astype(np.float32) - .5, v.astype(np.float32) - .5, cv2.INTER_LINEAR), 0, 255).astype(np.uint8); y = lambda v: np.round((R - v) * PX).astype(int)
    def draw(v, col, on=None):
        for x_, y_ in enumerate(y(v[i % N])):
            if 0 <= y_ < len(o) and (on is None or on[i[x_] % N]): o[y_:y_ + 1, x_] = col
    if not plain:
        draw(W['wl'], (0, 255, 0)); draw(-W['wr'], (0, 255, 0))
        if 'wallL' in W: draw(W['wallL'], (0, 0, 255)); draw(-W['wallR'], (0, 0, 255)); draw(W['wl'] + W['kerbL'], (255, 0, 255), W['kerbL'] > 0); draw(-W['wr'] - W['kerbR'], (255, 0, 255), W['kerbR'] > 0); draw(W['feedD'], (0, 255, 255))
        for nm, m in marks:
            for z in (m, m + L, m - L):
                if s0 <= z < s[-1]: x_ = int((z - s0) * PX); cv2.line(o, (x_, 0), (x_, len(o)), (255, 255, 255), 1); cv2.putText(o, nm, (x_ + 2, len(o) - 4), 0, .4, (255, 255, 255), 1)
        path = c.cfg.get('pit', {}).get('path')
        if path:
            pp = np.array(path, float); us = np.unwrap(pp[:, 0], period=L) + shift
            for z in (0, L, -L):
                g = np.stack([(us + z - s0) * PX, (R - pp[:, 1]) * PX], 1); cv2.polylines(o, [np.clip(g, -30000, 30000).astype(np.int32)], False, (255, 255, 0), 1)
    for z in (0, L, -L):
        for e in lane:
            g = np.clip(np.stack([(e[:, 0] + z - s0) * PX, (R - e[:, 1]) * PX], 1), -30000, 30000).astype(np.int32)
            for a_, b_ in zip(g[:-1], g[1:]):
                if abs(b_[0] - a_[0]) < 8 * PX: cv2.line(o, tuple(map(int, a_)), tuple(map(int, b_)), (0, 140, 255), 1) # inside a tight bend the lane has no place beside the track, so nothing is drawn there
    bar = np.full((16, o.shape[1], 3), 30, np.uint8)
    for m in np.arange(np.ceil(s0 / 10) * 10, s[-1], 10): x_ = int((m - s0) * PX); cv2.line(bar, (x_, 10 if m % 50 else 0), (x_, 16), (255, 255, 255), 1); m % 50 or cv2.putText(bar, f'{m:.0f}', (x_ + 3, 11), 0, .38, (120, 255, 255), 1)
    o = np.vstack([bar, o]); side = np.full((len(o), 34, 3), 30, np.uint8)
    for m in np.arange(-R + R % 5, R + .1, 5): cv2.putText(side, f'{m:+.0f}', (2, int((R - m) * PX) + 20), 0, .38, (255, 255, 255), 1)
    o = np.hstack([side, o]); rows.append(np.hstack([o, np.zeros((len(o), int(span * PX) + 36 - o.shape[1], 3), np.uint8)]))
f = f'{c.raw}/look_{a[1]}_{a[2]}.jpg'; cv2.imwrite(f, np.vstack(rows), [cv2.IMWRITE_JPEG_QUALITY, 88]); print(f, f'lap {L:.0f} m')
