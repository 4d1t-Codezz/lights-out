"""A shore the map drew wrongly, from the satellite picture: dark, smooth ground joined to the water is water too, and specks inside it are filled -> water.png. Run 21_wet.py after it.
Trees standing in the water or within EDGE metres of it go from scenery.json: they were read from the dark line along the sea wall.
data-raw/.venv/bin/python -I scripts/track/22_shore.py <id> [--write]     Without --write it only draws shore-<id>.png in data-raw/: old water blue, new water pink."""
import json, sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
Image.MAX_IMAGE_PIXELS = None
DARK, SMOOTH, SPECK, EDGE = 0.035, 0.006, 1500, 9  # linear light; how much it varies over 9 m; pixels (one is a metre square); metres
id_ = sys.argv[1]; D = f'public/tracks/{id_}/'; old = np.asarray(Image.open(D + 'water.png').convert('L')) > 127; h, w = old.shape
a = (np.asarray(Image.open(D + 'sat.jpg').convert('RGB').resize((w, h), Image.BOX)).astype(np.float32) / 255) ** 2.2; one = a.mean(-1); mean = nd.uniform_filter(one, 9); vary = np.sqrt(np.maximum(nd.uniform_filter(one * one, 9) - mean ** 2, 0))
calm = nd.binary_dilation(nd.binary_opening((mean < DARK) & (vary < SMOOTH), iterations=4), iterations=4)  # the 9 m window stops short of the shore: grow back
lab, n = nd.label(calm | old); size = np.bincount(lab.ravel()); wet = np.isin(lab, np.unique(lab[old])) & (lab > 0)
holes, m = nd.label(~wet); hs = np.bincount(holes.ravel()); wet |= (holes > 0) & (hs[holes] < SPECK); wet = nd.binary_opening(wet, iterations=2) | (wet & old)
track = json.load(open(D + 'track.json')); g = track['ground']; print(id_, 'old m2', old.sum(), 'new m2', wet.sum(), 'added', (wet & ~old).sum())
pic = (np.clip(a, 0, 1) ** 0.45 * 255).astype(np.uint8); pic[old] = pic[old] // 2 + np.array([0, 40, 120], np.uint8); add = wet & ~old; pic[add] = pic[add] // 2 + np.array([127, 0, 110], np.uint8); Image.fromarray(pic).save(f'data-raw/shore-{id_}.png')
S = json.load(open(D + 'scenery.json')); T = np.array(S['trees'], float).reshape(-1, 2); k = w / (g['w'] * g['g']); u, v = ((T[:, 0] - g['x0']) * k).astype(int), (h - 1 - (T[:, 1] - g['y0']) * k).astype(int); on = (T[:, 0] >= g['x0']) & (u < w) & (v >= 0) & (v < h)
out_ = nd.distance_transform_edt(~wet) / k; bad = np.zeros(len(T), bool); bad[on] = out_[v[on], u[on]] < EDGE; print('trees at the water', bad.sum())
if '--write' in sys.argv:
    S['trees'] = [round(float(q), 1) for q in T[~bad].ravel()]; json.dump(S, open(D + 'scenery.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
    Image.fromarray((nd.gaussian_filter(wet.astype(np.float32), 0.7) * 255).astype(np.uint8)).save(D + 'water.png'); print('written')
