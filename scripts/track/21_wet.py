"""Water is not grass. Where water.png says water, the ground class in ground.bin becomes 0 (nothing in particular), so that no grass grows and nobody sits there.
data-raw/.venv/bin/python -I scripts/track/21_wet.py <id> [--write]     Without --write it only counts. A second run finds nothing."""
import gzip, json, os, sys, numpy as np
from PIL import Image
GRASS = 2
id_ = sys.argv[1]; D = f'public/tracks/{id_}/'; g = json.load(open(D + 'track.json'))['ground']; w, h = g['w'], g['h']
if not os.path.exists(D + 'water.png'): print(id_, 'has no water map'); sys.exit()
raw = np.frombuffer(gzip.decompress(open(D + 'ground.bin', 'rb').read()), np.uint8).copy(); surf = raw[:w * h].reshape(h, w)  # row 0 is the south edge, the picture's first row the north edge
wet = (np.asarray(Image.open(D + 'water.png').convert('L').resize((w, h), Image.BILINEAR))[::-1] > 110) & (surf == GRASS)
print(id_, 'grass in water, m2:', round(wet.sum() * g['g'] ** 2))
if '--write' in sys.argv and wet.any(): surf[wet] = 0; open(D + 'ground.bin', 'wb').write(gzip.compress(raw.tobytes(), 9, mtime=0)); print('written')
