"""Green paint and pale concrete the map took for grass. The ground shader (circuit.js, `mint`) draws it as paint by its colour on the satellite photo; this gives the tyres the same answer, in ground.bin.
Strips thinner than a wheel stay as they are: beside a white line the photo's sharpening tints real grass. Run after 10_grass.py, 14_runoff.py and 20_gravel.py.
usage: python scripts/track/24_green_paint.py <id> [--write]"""
import gzip, json, sys, cv2, numpy as np
from scipy import ndimage as nd
GRASS, PAINT, CONCRETE = 2, 1, 4
GRASS_AFTER_ALL = {'spa': [(848, 40)]}  # [metres of the lap, metres round it]: the shadow of the start gantry on the grass
SLABS = {'hungaroring': (.66, .86)}  # how much blue there is to red in the old concrete beside the road; the gravel there is yellow (0.58), grass is darker and greener. Its seams show on the photo, and pictures from the cars have it outside Turn 5
id_ = sys.argv[1]; D = f'public/tracks/{id_}/'; j = json.load(open(D + 'track.json')); g = j['ground']; w, h, cell = g['w'], g['h'], g['g']
raw = np.frombuffer(gzip.decompress(open(D + 'ground.bin', 'rb').read()), np.uint8).reshape(3, h, w).copy(); surf, wall, road = raw
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
im = cv2.cvtColor(cv2.imread(D + 'sat.jpg'), cv2.COLOR_BGR2RGB).astype(np.float32) / 255; im = np.where(im <= .04045, im / 12.92, ((im + .055) / 1.055) ** 2.4)
im = cv2.resize(cv2.GaussianBlur(im, (0, 0), 2 ** 4.5 / 2.5), (w, h), interpolation=cv2.INTER_AREA)[::-1]  # as soft as the shader's view of it (texture level 4.5); row 0 is the south
r, gr, b = im[..., 0], im[..., 1], im[..., 2]; mint = step(.45, .6, b / np.maximum(gr, .004)) * step(1.3, 1.8, gr / np.maximum(r, .004)) * step(.03, .08, im.mean(2)) > .5
disc = lambda m: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * round(m / cell) + 1,) * 2); near = lambda a, m: cv2.dilate(a.astype(np.uint8), disc(m)) > 0
green = mint & (surf == GRASS) & (wall >= 128 - 16); wide = cv2.morphologyEx((mint & (surf != 3)).astype(np.uint8), cv2.MORPH_OPEN, disc(.75)) > 0  # a strip may be half paint on the map already: how wide it is counts with that half
new = green & near(wide & green, .6); lab, n = nd.label(near(new, .6)); size = np.bincount(lab.ravel(), weights=new.ravel()) * cell ** 2; new &= size[lab] >= 8  # m2
for s, reach in GRASS_AFTER_ALL.get(id_, []):
    i = int(s / j['step']); yy, xx = np.ogrid[:h, :w]; new &= (g['x0'] + (xx + .5) * cell - j['x'][i]) ** 2 + (g['y0'] + (yy + .5) * cell - j['y'][i]) ** 2 > reach ** 2
closed = cv2.morphologyEx((new | (surf != GRASS)).astype(np.uint8), cv2.MORPH_CLOSE, disc(.75)) > 0; new |= closed & (surf == GRASS) & near(new, .9)  # no slivers of grass between paint and road
slab = np.zeros_like(new)
if id_ in SLABS:
    lo, hi = SLABS[id_]; pale = (im.mean(2) > .36) & (b / np.maximum(r, .004) > lo) & (b / np.maximum(r, .004) < hi) & (gr < r * 1.02) & (wall >= 128 - 16); pale = cv2.morphologyEx(cv2.morphologyEx(pale.astype(np.uint8), cv2.MORPH_OPEN, disc(1.5)), cv2.MORPH_CLOSE, disc(1.5)) > 0
    lab, n = nd.label(pale); slab = (np.bincount(lab.ravel(), weights=pale.ravel()) * cell ** 2 >= 60)[lab] & pale & (surf == GRASS) & ~new
apron = (wall >= 128) & ((road / 255 - .502) * 15.94 > .5); before, after = ((apron & mint & (surf == GRASS) & ~q).sum() * cell ** 2 for q in (np.zeros_like(new), new))
print(f'{id_:15s} green paint driven as grass: {before:6.0f} m2 before, {after:5.0f} after; {new.sum() * cell ** 2:6.0f} m2 changed' + (f', concrete {slab.sum() * cell ** 2:.0f} m2' if slab.any() else ''))
if '--write' in sys.argv: surf[new] = PAINT; surf[slab] = CONCRETE; open(D + 'ground.bin', 'wb').write(gzip.compress(raw.tobytes(), 9, mtime=0))
