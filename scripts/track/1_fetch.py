"""Download OpenStreetMap data and satellite tiles for a circuit into data-raw/<id>/ (not committed)."""
import sys, json, math, os, time, concurrent.futures as cf, urllib.request, urllib.parse
from PIL import Image
from geo import Circuit
# "zoom": 18 for a circuit the service has no closer photo of (Suzuka), at half the detail
c = Circuit(sys.argv[1]); Z = c.cfg.get('zoom', 19); PAD = 250; UA = {'User-Agent': 'track-builder'}
def overpass(q, out):
    if os.path.exists(out): return
    for k in range(18):
        srv = ['https://overpass.private.coffee', 'https://overpass-api.de', 'https://overpass.kumi.systems'][k % 3]
        try:
            d = urllib.request.urlopen(urllib.request.Request(srv + '/api/interpreter', urllib.parse.urlencode({'data': q}).encode(), UA), timeout=200).read()
            if json.loads(d)['elements']: open(out, 'wb').write(d); return
        except Exception as e: print('retry', srv, e, flush=True); time.sleep(min(90, 6 * 1.5 ** k))  # the free servers ask for longer and longer waits when they are full
    sys.exit('Overpass failed')
overpass(f'[out:json][timeout:90];way[highway=raceway](around:4000,{c.lat0},{c.lon0});out tags geom;', f'{c.raw}/raceway.json')
P = c.osm_path(); la = lambda y: y / c.mlat + c.lat0; lo = lambda x: x / c.mlon + c.lon0
x0, y0 = P.min(0) - PAD; x1, y1 = P.max(0) + PAD; bb = f'{la(y0)},{lo(x0)},{la(y1)},{lo(x1)}'
overpass('[out:json][timeout:180];(' + ''.join(f'{t}[{k}]({bb});' for t, k in [('node', 'natural'), ('way', 'natural'), ('way', 'landuse'), ('way', 'barrier'), ('way', 'building'), ('way', 'leisure'), ('way', 'surface'), ('way', 'highway')]) + ');out tags geom;', f'{c.raw}/surroundings.json')
overpass(f'[out:json][timeout:180];(way[building]({bb});way["building:part"]({bb}););out tags geom;', f'{c.raw}/buildings.json')
n = 2 ** Z; X = lambda l: int((l + 180) / 360 * n); Y = lambda l: int((1 - math.asinh(math.tan(math.radians(l))) / math.pi) / 2 * n)
tx0, tx1, ty0, ty1 = X(lo(x0)), X(lo(x1)), Y(la(y1)), Y(la(y0)); os.makedirs(f'{c.raw}/tiles', exist_ok=True)
# "wayback": an older Esri World Imagery release, for a circuit whose current photo is clouded (release numbers: s3-us-west-2.amazonaws.com/config.maptiles.arcgis.com/waybackconfig.json)
IMG = f"https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/{c.cfg['wayback']}" if c.cfg.get('wayback') else 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile'
def get(t):
    f = f'{c.raw}/tiles/{Z}_{t[0]}_{t[1]}.jpg'
    for _ in range(5):
        if os.path.exists(f): return f
        try: d = urllib.request.urlopen(urllib.request.Request(f'{IMG}/{Z}/{t[1]}/{t[0]}', headers=UA), timeout=30).read(); open(f + '.part', 'wb').write(d); os.replace(f + '.part', f)  # a dropped connection must not leave an empty tile behind
        except Exception: time.sleep(2)
    sys.exit(f'tile failed {t}')
ts = [(x, y) for x in range(tx0, tx1 + 1) for y in range(ty0, ty1 + 1)]
if not os.path.exists(f'{c.raw}/sat.jpg'):
    with cf.ThreadPoolExecutor(8) as ex: fs = list(ex.map(get, ts))
    im = Image.new('RGB', ((tx1 - tx0 + 1) * 256, (ty1 - ty0 + 1) * 256))
    for t, f in zip(ts, fs): im.paste(Image.open(f), ((t[0] - tx0) * 256, (t[1] - ty0) * 256))
    small = im.resize((tx1 - tx0 + 1, ty1 - ty0 + 1), Image.BOX); blank = sum(max(p) - min(p) < 4 and 200 < p[0] < 210 for p in small.getdata()) / len(ts)  # the service sends a plain grey tile where it has no photo
    if blank > .05: sys.exit(f'{blank * 100:.0f}% of the photo is missing at zoom {Z}: set "zoom": {Z - 1} in the config')
    im.save(f'{c.raw}/sat.jpg', quality=92); json.dump(dict(z=Z, x0=tx0, x1=tx1, y0=ty0, y1=ty1, w=im.width, h=im.height), open(f'{c.raw}/sat.json', 'w'))
# ---- buildings for the skyline, and a wide low-resolution photo for everything beyond the circuit
R = c.cfg.get('farRadius', 3600); far = f'{la(-R)},{lo(-R)},{la(R)},{lo(R)}'; mid = (P.min(0) + P.max(0)) / 2
overpass(f'[out:json][timeout:180];(way[building]({far});way[man_made]({far});way[leisure=stadium]({far}););out tags geom;', f'{c.raw}/buildings_wide.json')
Z = 16; n = 2 ** Z; cx, cy = mid; a, b = X(lo(cx - R)), X(lo(cx + R)); d, e = Y(la(cy + R)), Y(la(cy - R)); ts = [(x, y) for x in range(a, b + 1) for y in range(d, e + 1)]
if not os.path.exists(f'{c.raw}/far.jpg'):
    with cf.ThreadPoolExecutor(8) as ex: fs = list(ex.map(get, ts))
    im = Image.new('RGB', ((b - a + 1) * 256, (e - d + 1) * 256))
    for t, f in zip(ts, fs): im.paste(Image.open(f), ((t[0] - a) * 256, (t[1] - d) * 256))
    im.save(f'{c.raw}/far.jpg', quality=90); json.dump(dict(z=Z, x0=a, y0=d, w=im.width, h=im.height), open(f'{c.raw}/far.json', 'w'))
