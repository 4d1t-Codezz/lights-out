"""Woods from the photos, out to the horizon -> woods.bin: python scripts/track/16_woods.py cota [--show]
A wood is dark, and rough from one metre to the next; a field, a road or a pond is one or the other. Each tree is three whole numbers: metres east and north, and 1000 x its kind plus its height in tenths of a metre.
Kind 0 is whatever tree the circuit has; the Ardennes (FOREST) have 1-2 old fir, 3-4 young fir, 5-6 beech and 7-8 a broad crown, as they stand in tex/ardennes.webp."""
import gzip, json, os, sys
import cv2, numpy as np
from PIL import Image, ImageFilter
Image.MAX_IMAGE_PIXELS = None
id_ = sys.argv[1]; d = f'public/tracks/{id_}/'; t = json.load(open(d + 'track.json')); s = json.load(open(d + 'scenery.json')); g = t['ground']; far = s['far']; rng = np.random.default_rng(5)
REACH = 3300  # metres from the middle of the circuit

def density(path, w, h):  # how much each cell of a w x h grid looks like a wood, 0 to 1, row 0 in the south
    full = Image.open(path).convert('L'); k = max(1, round(full.width / w / 4)); fine = np.asarray(full.resize((w * 4, h * 4), Image.BOX), float)[::-1] / 255
    c = fine.reshape(h, 4, w, 4); lum, rough = c.mean((1, 3)), c.std((1, 3))
    soft = lambda a, r: np.asarray(Image.fromarray(np.uint8(np.clip(a, 0, 1) * 255)).filter(ImageFilter.GaussianBlur(r)), float) / 255
    return soft(lum, 1.5), soft(np.clip(rough * 4, 0, 1), 1.5)

raw = gzip.decompress(open(d + 'ground.bin', 'rb').read()); m = g['w'] * g['h']; surf = np.frombuffer(raw[:m], np.uint8).reshape(g['h'], g['w'])
sdf = np.frombuffer(raw[m:2 * m], np.uint8).reshape(g['h'], g['w']); water = np.asarray(Image.open(d + 'water.png').convert('L').resize((g['w'], g['h'])))[::-1] > 90
wide, high = g['w'] * g['g'], g['h'] * g['g']; track = np.stack([t['x'], t['y']], 1)[::5]

def plant(path, x0, y0, w, h, cell, step, dark, gate, keep):
    lum, rough = density(path, int(w / cell), int(h / cell)); xs, ys = np.meshgrid(np.arange(x0, x0 + w, step), np.arange(y0, y0 + h, step)); p = np.stack([xs.ravel(), ys.ravel()], 1); p += rng.uniform(-0.48, 0.48, p.shape) * step
    i = np.clip(((p[:, 0] - x0) / cell).astype(int), 0, lum.shape[1] - 1); j = np.clip(((p[:, 1] - y0) / cell).astype(int), 0, lum.shape[0] - 1)
    score = np.clip((dark - lum[j, i]) / 0.10, 0, 1) * np.clip((rough[j, i] - gate) / 0.10, 0, 1) * (lum[j, i] > 0.15); p = p[rng.uniform(size=len(p)) < score]
    return p[keep(p)]

def nearOk(p):
    a = np.clip(((p[:, 0] - g['x0']) / g['g']).astype(int), 0, g['w'] - 1); b = np.clip(((p[:, 1] - g['y0']) / g['g']).astype(int), 0, g['h'] - 1)
    gap = np.concatenate([np.sqrt(((q[:, None] - track[None]) ** 2).sum(2)).min(1) for q in np.array_split(p, 40)])
    return (surf[b, a] == 2) & ~water[b, a] & (gap > 38)
def farOk(p):
    inside = (p[:, 0] > g['x0']) & (p[:, 0] < g['x0'] + wide) & (p[:, 1] > g['y0']) & (p[:, 1] < g['y0'] + high)
    return ~inside & (np.hypot(p[:, 0] - far['x'], p[:, 1] - far['y']) < REACH)
FOREST = {'spa': dict(dark=0.275, farDark=0.20, reach=2900), 'monza': dict(dark=0.30, farDark=0.24, reach=2300, firs=0, rings=[(-75, 350, 332, 9)])}  # closed forest, right up to the fences
OWN = f'scripts/track/areas/{id_}.json'
if os.path.exists(OWN) and 'forest' in json.load(open(OWN)): FOREST[id_] = json.load(open(OWN))['forest']  # each circuit's own settings
def built(o):
    """Where a tree cannot stand though the photo is dark there (shade beside a wall looks like a wood): 1 m cells of buildings, grandstands, the pit lane and old roads (rings: x, y, radius, half width)."""
    m = np.zeros((int(high), int(wide)), np.uint8); at = lambda p: np.int32(np.round(np.asarray(p, float).reshape(-1, 2) - [g['x0'], g['y0']])); L = json.load(open(d + 'pit.json'))
    for b in s['buildings']: cv2.fillPoly(m, [at(b['p'])], 1)
    for st in s['stands']:
        f = np.asarray(st['front']).reshape(-1, 2); u = f[-1] - f[0]; u /= np.hypot(*u); cv2.fillPoly(m, [at(np.concatenate([f, f[::-1] + np.array([u[1], -u[0]]) * (st['depth'] + 2)]))], 1)
    m = cv2.dilate(m, np.ones((7, 7), np.uint8)); cv2.polylines(m, [at(np.stack([L['x'], L['y']], 1))], False, 1, 16)
    for x, y, r, half in o.get('rings', []): cv2.circle(m, tuple(int(v) for v in at([x, y])[0]), r, 1, 2 * half)
    return m
def closed(o):
    """Every tree of a closed forest: tight along its edges and beside the track, where it is seen, thinner and taller inside. Spruce stands are the darker, bluer ones."""
    def mask(path, w, h, dark, gate, green_least):
        full = Image.open(path).convert('RGB').resize((w * 2, h * 2), Image.BOX); f = np.asarray(full, float)[::-1] / 255; l = f @ [0.299, 0.587, 0.114]; b = lambda a, r: cv2.GaussianBlur(np.float32(a), (0, 0), r)
        lum, rough = b(l, 2.2), np.sqrt(np.maximum(b(l * l, 2.2) - b(l, 2.2) ** 2, 0)); green = b(f[..., 1] - f[..., 0], 2.2); wood = (lum < dark) & (rough > gate) & (green > green_least)
        wood = b(wood, 1.6) > 0.55; return wood[::2, ::2], b(wood.astype('f'), 7)[::2, ::2], (b(l, 9) - b(f[..., 1] - f[..., 2], 9) * 0.6)[::2, ::2]
    def grow(M, x0, y0, w, h, step, fine, keep):
        wood, depth, hue = M; pick = lambda a, p: a[np.clip(((p[:, 1] - y0) / h * a.shape[0]).astype(int), 0, a.shape[0] - 1), np.clip(((p[:, 0] - x0) / w * a.shape[1]).astype(int), 0, a.shape[1] - 1)]
        xs, ys = np.meshgrid(np.arange(x0, x0 + w, fine), np.arange(y0, y0 + h, fine)); p = np.stack([xs.ravel(), ys.ravel()], 1); p += rng.uniform(-0.45, 0.45, p.shape) * fine; p = p[pick(wood, p)]; gap = keep(p); p, gap = p[gap > 0], gap[gap > 0]
        edge = pick(depth, p) < 0.8; tight = edge | (gap < 45); keepIt = tight | (rng.uniform(size=len(p)) < (fine / step) ** 2); p, edge, tight, gap = p[keepIt], edge[keepIt], tight[keepIt], gap[keepIt]
        patches = np.sin(p[:, 0] / 61 + 2 * np.sin(p[:, 1] / 83)) * np.sin(p[:, 1] / 47 + 1.3); fir = pick(hue, p) + 0.03 * patches + rng.normal(0, 0.015, len(p)) < (np.quantile(pick(hue, p), 0.74) if o.get('firs', 1) else -9); u = rng.uniform(size=len(p)); front = edge & (u < 0.6)
        kind = np.where(fir, np.where(front, 3, 1), np.where(front, 7, 5)) + (rng.uniform(size=len(p)) < 0.5); tall = np.where(fir, np.where(front, rng.uniform(9, 17, len(p)), rng.uniform(19, 29, len(p))), np.where(front, rng.uniform(9, 16, len(p)), rng.uniform(15, 23, len(p))))
        return np.column_stack([p, 1000 * kind + np.round(tall * 10)])
    block = built(o)
    def byTrack(p):  # metres to the road, 0 where no tree may stand
        a = np.clip(((p[:, 0] - g['x0']) / g['g']).astype(int), 0, g['w'] - 1); b = np.clip(((p[:, 1] - g['y0']) / g['g']).astype(int), 0, g['h'] - 1); gap = np.concatenate([np.sqrt(((q[:, None] - track[None]) ** 2).sum(2)).min(1) for q in np.array_split(p, 200)]); free = block[np.clip((p[:, 1] - g['y0']).astype(int), 0, block.shape[0] - 1), np.clip((p[:, 0] - g['x0']).astype(int), 0, block.shape[1] - 1)] == 0; return np.where((gap > 13) & ~water[b, a] & free, gap, 0)
    def beyond(p): inside = (p[:, 0] > g['x0']) & (p[:, 0] < g['x0'] + wide) & (p[:, 1] > g['y0']) & (p[:, 1] < g['y0'] + high); return np.where(~inside & (np.hypot(p[:, 0] - far['x'], p[:, 1] - far['y']) < o['reach']), 999.0, 0)
    n = grow(mask(d + 'sat.jpg', int(wide), int(high), o['dark'], 0.035, o.get('green', 0.03)), g['x0'], g['y0'], wide, high, 11, 5.5, byTrack); r = 2 * far['r']; m = grow(mask(d + 'far.jpg', 1536, 1536, o['farDark'], 0.0, o.get('farGreen', 0.03)), far['x'] - far['r'], far['y'] - far['r'], r, r, 19, 13, beyond); return n, m
if id_ in FOREST:
    near, away = closed(FOREST[id_]); out = np.concatenate([near, away])
    for shore in FOREST[id_].get('clear', []): out = out[[cv2.pointPolygonTest(np.float32(shore), (float(x), float(y)), True) < -1 for x, y in out[:, :2]]]  # lakes: taken out last, so every other tree keeps its place
else:
    near = plant(d + 'sat.jpg', g['x0'], g['y0'], wide, high, 3, 5.5, 0.47, 0.17, nearOk)
    away = plant(d + 'far.jpg', far['x'] - far['r'], far['y'] - far['r'], 2 * far['r'], 2 * far['r'], 9.2, 14, 0.36, 0.06, farOk)
    old = np.array(s['trees']).reshape(-1, 2); near = near[np.concatenate([np.sqrt(((q[:, None] - old[None]) ** 2).sum(2)).min(1) for q in np.array_split(near, 20)]) > 5]  # the mapped trees are already there
    size = lambda n, lo, hi: np.round(10 * np.clip(rng.normal((lo + hi) / 2, (hi - lo) / 5, n), lo, hi))
    out = np.concatenate([np.column_stack([near, size(len(near), 4.5, 9.5)]), np.column_stack([away, size(len(away), 6, 12)])])
np.round(out).astype('<i2').tofile(d + 'woods.bin'); print(len(near), 'trees near,', len(away), 'further out')
if '--show' in sys.argv:
    for n, path, x0, y0, w, h, p in [('near', 'sat.jpg', g['x0'], g['y0'], wide, high, near), ('far', 'far.jpg', far['x'] - far['r'], far['y'] - far['r'], 2 * far['r'], 2 * far['r'], away)]:
        im = np.array(Image.open(d + path).convert('RGB').resize((1100, int(1100 * h / w)))); i = np.clip(((p[:, 0] - x0) / w * im.shape[1]).astype(int), 0, im.shape[1] - 1); j = np.clip(((1 - (p[:, 1] - y0) / h) * im.shape[0]).astype(int), 0, im.shape[0] - 1); im[j, i] = np.where((p[:, 2:3] // 1000) % 9 < 3, [255, 0, 255], [255, 220, 0]) if p.shape[1] > 2 else [255, 0, 255]; Image.fromarray(im).save(f'shots/woods-{n}.jpg')
