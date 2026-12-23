"""Start a new circuit: python scripts/track/new.py <id> [<id> ...] (or "all").
Writes a first scripts/track/circuits/<id>.json, never over an existing one, and data-raw/<id>/raceway.json with the lap as one road (way 1), taken from the outlines in
data-raw/f1-circuits.geojson (github.com/bacinger/f1-circuits, MIT). Run it again once 0_laps.py has saved the laps: they show which way round the circuit is driven."""
import sys, glob
from geo import *
from scipy.spatial import cKDTree
# id: outline, name, event, OpenF1 meeting, hours from UTC on race day, street circuit
NEW = {
    'melbourne': ('au-1953', 'Albert Park Circuit', 'Australian Grand Prix', 1279, 11, False), 'shanghai': ('cn-2004', 'Shanghai International Circuit', 'Chinese Grand Prix', 1280, 8, False),
    'suzuka': ('jp-1962', 'Suzuka Circuit', 'Japanese Grand Prix', 1281, 9, False), 'miami': ('us-2022', 'Miami International Autodrome', 'Miami Grand Prix', 1284, -4, False),
    'montreal': ('ca-1978', 'Circuit Gilles-Villeneuve', 'Canadian Grand Prix', 1285, -4, False), 'monaco': ('mc-1929', 'Circuit de Monaco', 'Monaco Grand Prix', 1286, 2, True),
    'barcelona': ('es-1991', 'Circuit de Barcelona-Catalunya', 'Barcelona Grand Prix', 1287, 2, False), 'red-bull-ring': ('at-1969', 'Red Bull Ring', 'Austrian Grand Prix', 1288, 2, False),
    'hungaroring': ('hu-1986', 'Hungaroring', 'Hungarian Grand Prix', 1291, 2, False), 'zandvoort': ('nl-1948', 'Circuit Zandvoort', 'Dutch Grand Prix', 1292, 2, False),
    'madrid': ('es-2026', 'Madring', 'Spanish Grand Prix', 1294, 2, True), 'baku': ('az-2016', 'Baku City Circuit', 'Azerbaijan Grand Prix', 1295, 4, True),
    'sepang': ('my-1999', 'Sepang International Circuit', 'Bahrain Grand Prix', 1308, 8, False), 'singapore': ('sg-2008', 'Marina Bay Street Circuit', 'Singapore Grand Prix', 1296, 8, True),
    'mexico': ('mx-1962', 'Autódromo Hermanos Rodríguez', 'Mexico City Grand Prix', 1298, -6, False), 'interlagos': ('br-1940', 'Autódromo José Carlos Pace', 'São Paulo Grand Prix', 1299, -3, False),
    'lusail': ('qa-2004', 'Lusail International Circuit', 'Qatar Grand Prix', 1301, 3, False),
}
OUT = {f['properties']['id']: f for f in json.load(open(f'{ROOT}/data-raw/f1-circuits.geojson', encoding='utf8'))['features']}

def driven_backwards(c, P):
    """True if the laps run against the outline. The position feed is in decimetres, turned and shifted a little against the map; only the direction matters here."""
    f = sorted(glob.glob(f'{c.raw}/laps/q_*.json'))
    if not f: return None
    X = np.array([[p['x'], p['y']] for p in json.load(open(f[0]))['loc']], float) / 10; C, L = resample(P, 5.); X = X - (X.min(0) + X.max(0)) / 2 + (C.min(0) + C.max(0)) / 2; tree = cKDTree(C)
    for _ in range(30): _, i = tree.query(X); X = X + (C[i] - X).mean(0)
    s = np.diff(tree.query(X)[1]); s = (s + len(C) / 2) % len(C) - len(C) / 2; return bool(np.median(s[np.abs(s) > 0]) < 0)

for cid in (NEW if sys.argv[1:] == ['all'] else sys.argv[1:]):
    key, name, event, meeting, utc, street = NEW[cid]; f = OUT[key]; G = f['geometry']['coordinates']; cf = f'{ROOT}/scripts/track/circuits/{cid}.json'; lon, lat = np.array(G).T
    if not os.path.exists(cf):
        json.dump(dict(id=cid, name=name, event=event, osmNames=[], osmWays=[1], bacinger=key, lat0=round(float(lat.min() + lat.max()) / 2, 4), lon0=round(float(lon.min() + lon.max()) / 2, 4), qualifyingSession=0, meeting=meeting,
            officialLength=f['properties']['length'], farRadius=3600, utcOffset=utc, edgeStop=0 if street else 60, maxHalf=13), open(cf, 'w', encoding='utf8'), indent=1, ensure_ascii=False)
    c = Circuit(cid); back = driven_backwards(c, np.stack(c.ll2m(lat, lon), 1)[:-1]); G = G[::-1] if back else G
    json.dump(dict(elements=[dict(type='way', id=1, tags=dict(highway='raceway', name=name), geometry=[dict(lat=q[1], lon=q[0]) for q in G])]), open(f'{c.raw}/raceway.json', 'w', encoding='utf8'))
    if os.path.exists(f'{c.raw}/laps_q.json'):
        k = json.load(open(f'{c.raw}/laps_q.json'))[0]['session_key']
        if c.cfg['qualifyingSession'] != k: c.cfg['qualifyingSession'] = k; json.dump(c.cfg, open(cf, 'w', encoding='utf8'), indent=1, ensure_ascii=False)
    print(cid, 'direction', {None: 'not known yet (no laps)', True: 'turned round to match the laps', False: 'as drawn'}[back], 'session', c.cfg['qualifyingSession'])
