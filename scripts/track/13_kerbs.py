"""Kerbs and small edge corrections read off the unrolled satellite photo by hand, written straight into track.json and scenery.json.
Run after 5_build.py (or on a finished circuit), then 6_line.mjs and 11_ai.mjs. In the config, distances from the finish line:
kerbs [[side, from, to, width]], edgeFix [[side, from, to, metres the painted line lies further out (+) or in (-)]], paint {kerb: 2 or 4 colours, block: metres per colour}."""
import sys, json, numpy as np
from scipy.ndimage import gaussian_filter1d as gf
from geo import Circuit
c = Circuit(sys.argv[1]); cfg = c.cfg; f = f'{c.out}/track.json'; T = json.load(open(f)); n, h = T['n'], T['step']; L = n * h; s = np.arange(n) * h; r = lambda a: [round(float(v), 2) for v in a]
within = lambda a, b: (s - a) % L <= (b - a) % L
for side, K, W in ((1, 'kerbL', 'wl'), (-1, 'kerbR', 'wr')):
    k = np.zeros(n)
    for o in cfg['kerbs']:
        if o[0] == side: k[within(o[1], o[2])] = o[3] if len(o) > 3 else 1.35
    T[K] = r(k); fix = np.zeros(n)
    for o in cfg.get('edgeFix', []):
        if o[0] == side: fix[within(o[1], o[2])] = o[3]
    T.setdefault('edge0', {}); T['edge0'].setdefault(W, T[W]); T[W] = r(np.array(T['edge0'][W]) + gf(fix, 4, mode='wrap'))  # edge0 keeps the measured edge, so this can run again
    print(W, f'{(k > 0).sum() * h:.0f} m of kerb')
if not cfg.get('edgeFix'): T.pop('edge0', None)
json.dump(T, open(f, 'w'), separators=(',', ':')); g = f'{c.out}/scenery.json'; S = json.load(open(g)); S['paint'] = cfg['paint']; json.dump(S, open(g, 'w'), separators=(',', ':'))
