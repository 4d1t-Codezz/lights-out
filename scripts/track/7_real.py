"""Real qualifying laps placed on our track: speed, throttle, brake and gear against distance. Writes test/real/<id>.json."""
import sys, glob, datetime as D
from geo import *
from scipy.spatial import cKDTree
c = Circuit(sys.argv[1]); q = np.load(f'{c.raw}/section.npz'); C, L = q['C'], float(q['L']); N = len(C); h = L / N; t, _ = frame(C); tr = cKDTree(C); tp = lambda x: D.datetime.fromisoformat(x).timestamp()
names = {d['driver_number']: d['name_acronym'] for d in json.load(open(f'{c.raw}/drivers_q.json'))}; out = []; ratio = {}
for f in sorted(glob.glob(f'{c.raw}/laps/q_*.json')):
    d = json.load(open(f)); l = d['lap']; T = l['lap_duration']; t0 = tp(l['date_start'])
    P = np.array([[p['x'], p['y']] for p in d['loc']]) / 10 @ q['Rm'].T + q['T']; tt = np.array([tp(p['date']) for p in d['loc']]); _, i = tr.query(P); s = np.unwrap(i * h + ((P - C[i]) * t[i]).sum(1), period=L)
    ct = np.array([tp(p['date']) for p in d['car']]); v = np.array([p['speed'] for p in d['car']], float)
    # position lags the car data slightly; pick the shift where distance travelled agrees best with speed
    g = np.arange(ct[0] + 2, ct[-1] - 2, .1); vs = np.interp(g, ct, v) / 3.6
    lag = min(np.arange(-.6, .61, .05), key=lambda a: np.mean(((np.interp(g + .5 + a, tt, s) - np.interp(g - .5 + a, tt, s)) - np.convolve(vs, np.ones(10) / 10, 'same'))[20:-20] ** 2))
    x = np.interp(ct + lag, tt, s); x -= round((x[np.argmin(np.abs(ct - t0))]) / L) * L; m = (x > -30) & (x < L + 30)
    r = dict(driver=names[l['driver_number']], lap=T, s1=l['duration_sector_1'], s2=l['duration_sector_2'], s3=l['duration_sector_3'], trap=l['st_speed'])
    for k, a in (('s', x), ('t', ct - t0), ('v', v), ('rpm', [p['rpm'] for p in d['car']]), ('gear', [p['n_gear'] for p in d['car']]), ('thr', [p['throttle'] for p in d['car']]), ('brk', [int(p['brake'] > 0) for p in d['car']])): r[k] = [round(float(y), 2) for y in np.array(a, float)[m]]
    for p in d['car']:
        if p['throttle'] > 95 and p['speed'] > 60: ratio.setdefault(p['n_gear'], []).append(p['rpm'] / p['speed'])
    out.append(r)
out.sort(key=lambda r: r['lap']); os.makedirs(f'{ROOT}/test/real', exist_ok=True); json.dump(dict(source='OpenF1 (CC BY-NC-SA 4.0)', session=c.cfg['qualifyingSession'], laps=out), open(f'{ROOT}/test/real/{c.id}.json', 'w'), separators=(',', ':'))
for g in sorted(ratio): print('gear', g, 'rpm per km/h', round(np.median(ratio[g]), 2), 'spread', round(np.std(ratio[g]), 2), len(ratio[g]))
print([(r['driver'], r['lap']) for r in out[:6]])
v = np.array(out[0]['v']); rp = np.array(out[0]['rpm']); g = np.array(out[0]['gear']); up = np.where(np.diff(g) > 0)[0]; print('upshift rpm', rp[up], 'max', max(max(r['rpm']) for r in out), 'top', [max(r['v']) for r in out[:8]])
