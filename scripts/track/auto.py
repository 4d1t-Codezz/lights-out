"""Reads what it can of a circuit's config from the real laps.
python auto.py <id> place     after 2_edges.py: finish line, grid and sector lines, from the timing data and the photo readings in "photo"
python auto.py <id> corners   after 7_real.py: the corner and braking windows validate.mjs compares, and the straight-mode zones
"photo", all in metres from the timing zero (where the position feed has the car when a lap starts): finish, pole [front of the pole slot, side: 1 left, -1 right], start [the start line; left out, it is 2.4 m ahead of pole]. look.py <id> --zero shows the photo on that scale."""
import sys, glob, datetime as D
from geo import *
c = Circuit(sys.argv[1]); cfg = c.cfg; tp = lambda x: D.datetime.fromisoformat(x).timestamp()

def place():
    C, L = resample(np.load(f'{c.raw}/edges.npz')['C'], 2.); h = L / len(C); t, n = frame(C); laps = [json.load(open(f)) for f in sorted(glob.glob(f'{c.raw}/laps/q_*.json'))]
    err, Rm, T = feed_fit(C, np.vstack([[[p['x'], p['y']] for p in l['loc']] for l in laps]) / 10); at = []
    for l in laps:
        P = np.array([[p['x'], p['y']] for p in l['loc']]) / 10 @ Rm.T + T; tt = np.array([tp(p['date']) for p in l['loc']]); i = stations(C, P, h); s = np.unwrap(i * h + ((P - C[i]) * t[i]).sum(1), period=L); q = l['lap']; t0 = tp(q['date_start'])
        if s[-1] < s[0]: sys.exit('the laps run backwards along the road: run new.py again, then 2_edges.py')
        at.append([np.interp(t0 + v, tt, s) for v in (0, q['duration_sector_1'], q['duration_sector_1'] + q['duration_sector_2'], q['lap_duration'])])
    at = np.array(at); m0 = np.angle(np.median(np.cos(at[:, 0] * 2 * np.pi / L)) + 1j * np.median(np.sin(at[:, 0] * 2 * np.pi / L))) * L / 2 / np.pi
    for _ in range(6): off = (at[:, 0] - m0 + L / 2) % L - L / 2; ok = np.abs(off) < 40; m0 += np.median(off[ok])  # a few laps carry a start time that is seconds out
    mid = np.r_[m0, m0 + np.median(at[ok, 1:] - at[ok, :1], 0)]; off = off[:, None]
    zero = float(mid[0] % L); ph = cfg.setdefault('photo', {}); fin = ph.get('finish', -28); pole = ph.get('pole', [fin + 6, 1]); w = lambda v: round(float(v % L), 1)
    cfg.update(timing=w(zero), finishS=w(zero + fin), startS=w(zero + ph.get('start', pole[0] + 2.4)), firstSlot=dict(s=w(zero + pole[0]), side=pole[1]), sectors=[w(mid[1] + fin), w(mid[2] + fin)])
    print(f'feed fits the road to {err:.2f} m; timing zero at {zero:.1f} ({ok.sum()} of {len(at)} laps agree, spread {off[ok, 0].std():.1f} m, lap end {(mid[3] - zero + L / 2) % L - L / 2:+.1f} m); finish {fin:+} m{"" if "finish" in ph else " ASSUMED"}, pole slot {pole}{"" if "pole" in ph else " ASSUMED"}')
    g0 = (cfg['startS'] - cfg['finishS']) % L + 14; cfg.setdefault('gantries', [round(g0 % L)] + [round(g0 + k * L / 6) % round(L) for k in range(1, 6)]); cfg.setdefault('noKerb', []); cfg.setdefault('barriers', []); cfg.setdefault('straightMode', []); cfg.setdefault('photoTrees', 6000)
    cfg.setdefault('paint', dict(kerb=['#b2302c', '#e6e6e2'], block=2.4, verge=['#e6e6e2', '#e6e6e2'], vergeWidth=.5)); save_cfg(cfg, c.id)

def corners():
    q = np.load(f'{c.raw}/section.npz'); C, L = q['C'], float(q['L']); N = len(C); h = L / N; from_ = json.load(open(f'{ROOT}/test/real/{c.id}.json'))['laps'][:12]; x = np.arange(0, L, 2.); V = np.median([np.interp(x, *map(np.array, (l['s'], l['v']))) for l in from_], 0); TH = np.median([np.interp(x, l['s'], l['thr']) for l in from_], 0)
    M = len(x); near = lambda s, a, b: np.arange(int((s + a) / 2), int((s + b) / 2) + 1) % M; low = [i for i in range(M) if V[i] == V[near(x[i], -60, 60)].min() and V[near(x[i], -400, 0)].max() - V[i] > 14 and V[near(x[i], 0, 300)].max() - V[i] > 8]; low = [i for k, i in enumerate(low) if k == 0 or x[i] - x[low[k - 1]] > 40]
    f = f'{c.raw}/corners.json'; J = None
    try: J = [(k['number'], np.array([k['trackPosition']['x'], k['trackPosition']['y']]) / 10 @ q['Rm'].T + q['T']) for k in json.load(open(f))['corners']]
    except Exception: print('no published corner numbers: numbered in the order they come')
    from scipy.spatial import cKDTree
    S = [(k, cKDTree(C).query(p)[1] * h) for k, p in J] if J else []; out, brk, used = [], [], set()
    for j, i in enumerate(low):
        s = x[i]; k = min(S, key=lambda r: abs((r[1] - s + L / 2) % L - L / 2)) if S else None; name = f'T{k[0]}' if k and abs((k[1] - s + L / 2) % L - L / 2) < 90 else f'C{j + 1}'
        if name in used: continue
        used.add(name); out.append([name, round(max(0, s - 50)), round(min(L, s + 50))]); prev = x[low[j - 1]] + 30 if j else 0; a = max(prev, s - 460)
        if s - a > 40 and V[int(a / 2):i].max() - V[i] > 45: brk.append([name, round(a), round(s - 10)])
    k = np.abs(np.convolve(np.r_[q['k'], q['k'], q['k']], np.ones(15) / 15, 'same')[N:2 * N]); kk = np.interp(x, np.arange(N) * h, k); fast = (TH > 96) & (kk < 1 / 420) & (V > 170); z = []; i0 = None
    st = int(np.argmin(fast)); r = np.roll(fast, -st)
    for i in range(M + 1):
        if i < M and r[i]: i0 = i if i0 is None else i0
        elif i0 is not None:
            if (i - i0) * 2 > 300: z.append([round(float(x[(i0 + st) % M])), round(float(x[(i - 1 + st) % M]))])
            i0 = None
    cfg.update({k: v for k, v in dict(corners=out, braking=brk, straightMode=z).items() if k not in cfg.get('keep', [])}); save_cfg(cfg, c.id)  # "keep": values set by hand
    print('corners', *(f'{n}:{V[int((a + b) / 4)]:.0f}' for n, a, b in out)); print('braking', brk); print('straight mode', z, 'top speed', V.max().round())
globals()[sys.argv[2]]()
