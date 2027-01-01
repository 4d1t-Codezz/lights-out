"""Grass banks for spectators that the height data doesn't have: its points are 30 m apart, and a bank is hardly wider than that. -> terrain.bin
data-raw/.venv/bin/python -I scripts/track/25_banks.py <id> [--write]     Without --write it only says what it would do. Run after 15_land.py, which makes terrain.bin anew; it notes in track.json that the banks are in, so that they are never put on twice.
"banks" in circuits/<id>.json: crest: points [east, north, height] along the top, traced on the satellite picture; front: metres from there down to the foot, on the side of the track; flat: how far the top runs on behind the crest; back: metres from there down to the land behind."""
import json, sys, numpy as np
id_ = sys.argv[1]; D = f'public/tracks/{id_}/'; j = json.load(open(D + 'track.json')); t = j['terrain']; unit = t.get('unit', .01); sys.exit(f'{id_} has its banks already: run 15_land.py first') if t.get('banks') else None; raw = np.fromfile(D + 'terrain.bin', '<i2'); T = raw.reshape(t['h'], t['w']) * unit; was = T.copy()
X, Y = np.meshgrid(t['x0'] + np.arange(t['w']) * t['g'], t['y0'] + np.arange(t['h']) * t['g']); road = np.column_stack([j['x'], j['y']])
KEEP = 30  # m from the middle of the road that stay as they are
def slope(d, wide):  # 1 at the top, 0 from the foot on: straight in between and rounded at both ends
    q = np.clip(1 - d / wide, 0, 1); return np.where(q < .15, q * q / .3, np.where(q > .85, .85 - (1 - q) ** 2 / .3, q - .075)) / .85
for bank in json.load(open(f'scripts/track/circuits/{id_}.json')).get('banks', []):
    P = np.array(bank['crest'], float); reach = max(bank['front'], bank['flat'] + bank['back']) + 5; near = (X > P[:, 0].min() - reach) & (X < P[:, 0].max() + reach) & (Y > P[:, 1].min() - reach) & (Y < P[:, 1].max() + reach); x, y = X[near], Y[near]; best = np.full(x.shape, 1e9); top = np.zeros(x.shape); side = np.zeros(x.shape)
    for a, b in zip(P, P[1:]):
        e = b[:2] - a[:2]; l = np.hypot(*e); s = np.clip(((x - a[0]) * e[0] + (y - a[1]) * e[1]) / l ** 2, 0, 1); dx, dy = x - a[0] - s * e[0], y - a[1] - s * e[1]; d = np.hypot(dx, dy); k = d < best; best[k] = d[k]; top[k] = (a[2] + s * (b[2] - a[2]))[k]; side[k] = np.sign(e[0] * dy - e[1] * dx)[k]
    mid = P[len(P) // 2, :2]; n = np.argmin(np.hypot(*(road - mid).T)); i = np.argmin(np.hypot(x - (mid[0] + (road[n, 0] - mid[0]) * .2), y - (mid[1] + (road[n, 1] - mid[1]) * .2))); front = side == side[i]  # the side the track is on
    w = np.where(front, slope(best, bank['front']), slope(best - bank['flat'], bank['back'])); far = np.min([np.hypot(x - a, y - b) for a, b in road[::4]], 0); w *= np.clip((far - KEEP) / 12, 0, 1); g = T[near]; T[near] = np.where(top > g, g + (top - g) * w, g)
    print(f"{id_}: bank of {np.hypot(*np.diff(P[:, :2], axis=0).T).sum():.0f} m, up to {(T - was)[near].max():.1f} m higher than the map, steepest {np.degrees(np.arctan(np.hypot(*np.gradient(T, t['g']))[near].max())):.0f} degrees")
out = np.round(T / unit).astype('<i2')
if '--write' in sys.argv: out.tofile(D + 'terrain.bin'); t['banks'] = True; json.dump(j, open(D + 'track.json', 'w'), separators=(',', ':')); print('written')
