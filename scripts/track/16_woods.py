"""Woods from the photos, out to the horizon -> woods.bin: python scripts/track/16_woods.py cota [--show]
A wood is dark, and rough from one metre to the next; a field, a road or a pond is one or the other. Each tree is three whole numbers: metres east and north, and its height in tenths of a metre."""
import gzip, json, sys
import numpy as np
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
near = plant(d + 'sat.jpg', g['x0'], g['y0'], wide, high, 3, 5.5, 0.47, 0.17, nearOk)
away = plant(d + 'far.jpg', far['x'] - far['r'], far['y'] - far['r'], 2 * far['r'], 2 * far['r'], 9.2, 14, 0.36, 0.06, farOk)
old = np.array(s['trees']).reshape(-1, 2); near = near[np.concatenate([np.sqrt(((q[:, None] - old[None]) ** 2).sum(2)).min(1) for q in np.array_split(near, 20)]) > 5]  # the mapped trees are already there
size = lambda n, lo, hi: np.round(10 * np.clip(rng.normal((lo + hi) / 2, (hi - lo) / 5, n), lo, hi))
out = np.concatenate([np.column_stack([near, size(len(near), 4.5, 9.5)]), np.column_stack([away, size(len(away), 6, 12)])]); np.round(out).astype('<i2').tofile(d + 'woods.bin'); print(len(near), 'trees near,', len(away), 'further out')
if '--show' in sys.argv:
    for n, path, x0, y0, w, h, p in [('near', 'sat.jpg', g['x0'], g['y0'], wide, high, near), ('far', 'far.jpg', far['x'] - far['r'], far['y'] - far['r'], 2 * far['r'], 2 * far['r'], away)]:
        im = np.array(Image.open(d + path).convert('RGB').resize((1100, int(1100 * h / w)))); i = np.clip(((p[:, 0] - x0) / w * im.shape[1]).astype(int), 0, im.shape[1] - 1); j = np.clip(((1 - (p[:, 1] - y0) / h) * im.shape[0]).astype(int), 0, im.shape[0] - 1); im[j, i] = [255, 0, 255]; Image.fromarray(im).save(f'shots/woods-{n}.jpg')
