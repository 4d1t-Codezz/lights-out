"""Grass the map missed: patches the satellite photo shows as green but ground.bin calls asphalt. Run after 5_build.py.
usage: python scripts/track/10_grass.py yas-marina [--write]"""
import gzip, json, sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
Image.MAX_IMAGE_PIXELS = None
D = f'public/tracks/{sys.argv[1]}/'; j = json.load(open(D + 'track.json')); g = j['ground']; w, h = g['w'], g['h']; raw = np.frombuffer(gzip.decompress(open(D + 'ground.bin', 'rb').read()), np.uint8).copy(); surf = raw[:w * h].reshape(h, w)  # row 0 is the south edge
im = np.asarray(Image.open(D + 'sat.jpg').convert('RGB').resize((w, h), Image.BOX)).astype(np.float32)[::-1]; im = nd.uniform_filter(im, (5, 5, 1)); r, gr, b = im[..., 0], im[..., 1], im[..., 2]
print({k: int((surf == k).sum()) for k in range(5)}); known = surf == 2; print('known grass g/r, g/b quartiles', np.percentile((gr / r)[known], [10, 25, 50, 75]), np.percentile((gr / b)[known], [10, 25, 50, 75])); hard = surf == 0; print('asphalt', np.percentile((gr / r)[hard], [25, 50, 75, 90]), np.percentile((gr / b)[hard], [25, 50, 75, 90]))
green = (gr > r * 1.06) & (gr > b * 1.04)
dist = (raw[2 * w * h:].reshape(h, w).astype(np.float32) - 128) / 16  # metres outside the road edge, at most 8
# shadows on asphalt look green too, so only patches mostly ringed by known grass count
cand = green & (surf == 0) & (dist > 2.2); lab, m = nd.label(cand); ring = np.zeros(m + 1); turf = np.zeros(m + 1)
for ax, d in ((0, 2), (0, -2), (1, 2), (1, -2)):
    L2, S2 = np.roll(lab, d, ax), np.roll(surf, d, ax); e = (lab > 0) & (L2 != lab); ring += np.bincount(lab[e], minlength=m + 1); turf += np.bincount(lab[e & (S2 == 2)], minlength=m + 1)
ok = turf > 0.6 * np.maximum(ring, 1); ok[0] = False; new = ok[lab]
print('added m2', new.sum() * g['g'] ** 2); out = surf.copy(); out[new] = 2
pic = np.zeros((h, w, 3), np.uint8) + 60; pic[out == 2] = (40, 90, 40); pic[new] = (255, 60, 220); pic[out == 3] = (200, 170, 110); pic[dist < 0] = (200, 200, 200); Image.fromarray(pic[::-1]).resize((w // 2, h // 2)).save('shots/grass.png')
if '--write' in sys.argv: raw[:w * h] = out.ravel(); open(D + 'ground.bin', 'wb').write(gzip.compress(raw.tobytes(), 9)); print('written')
