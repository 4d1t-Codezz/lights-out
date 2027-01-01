"""Gravel traps the ground data took for grass or bare ground: smooth, pale sand on the satellite picture that begins beside the road.
data-raw/.venv/bin/python -I scripts/track/20_gravel.py <id> [--sandy 0.62] [--write]     --sandy: the most blue there may be to red, where pale concrete is as smooth as the gravel (every picture has its own tint, so look at the printed colours first). Without --write it only says what it finds and draws gravel-<id>.png in data-raw/. A second run finds nothing new."""
import gzip, json, sys, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
Image.MAX_IMAGE_PIXELS = None
GRAVEL, LEAST, NEAR, REACH = 3, 300, 14, 80  # class; square metres; a trap begins this close to the edge of the road and ends this far from it
SANDY = float(sys.argv[sys.argv.index('--sandy') + 1]) if '--sandy' in sys.argv else 0.8
LIGHT = float(sys.argv[sys.argv.index('--light') + 1]) if '--light' in sys.argv else 0.36
id_ = sys.argv[1]; D = f'public/tracks/{id_}/'; g = json.load(open(D + 'track.json'))['ground']; w, h, m = g['w'], g['h'], g['g']
raw = np.frombuffer(gzip.decompress(open(D + 'ground.bin', 'rb').read()), np.uint8).copy(); surf = raw[:w * h].reshape(h, w); out_ = nd.distance_transform_edt(raw[2 * w * h:].reshape(h, w) > 128) * m  # row 0 is the south edge
a = (np.asarray(Image.open(D + 'sat.jpg').convert('RGB').resize((w, h), Image.BOX)).astype(np.float32)[::-1] / 255) ** 2.2; one = a.mean(-1); r, gr, b = (1e-3 + nd.uniform_filter(a[..., k], 5) for k in range(3)); l = (r + gr + b) / 3
rough = np.sqrt(np.maximum(nd.uniform_filter(one * one, 7) - nd.uniform_filter(one, 7) ** 2, 0)) / np.maximum(l, 0.01)
sand = (l > LIGHT) & (rough < 0.07) & (b / r > 0.42) & (b / r < SANDY) & (gr / r > 0.74) & (gr / r < 0.95) & (out_ > 1) & (out_ < REACH)
S = json.load(open(D + 'scenery.json')); roofs = Image.new('1', (w, h)); pen = ImageDraw.Draw(roofs)  # pale roofs and stands are not gravel
for q in S['buildings'] + S.get('stands', []):
    P = q.get('p') or q.get('poly') if isinstance(q, dict) else q
    if P: P = np.array(P, float).reshape(-1, 2); pen.polygon([((x - g['x0']) / m, (y - g['y0']) / m) for x, y in P], fill=1)
sand &= ~nd.binary_dilation(np.asarray(roofs), iterations=4); sand = nd.binary_closing(nd.binary_opening(sand, iterations=3), iterations=4) & (out_ > 0.5); lab, n = nd.label(sand); keep = np.zeros(n + 1, bool)
for k, box in enumerate(nd.find_objects(lab), 1):
    part = lab[box] == k; area = part.sum() * m * m; inner = nd.binary_erosion(part, iterations=int(3 / m)).sum() * m * m
    if area < LEAST or out_[box][part].min() > NEAR or inner < 0.3 * area: continue  # thin strips are service roads
    keep[k] = True; y, x = (np.array(nd.center_of_mass(part)) + [box[0].start, box[1].start]) * m; print(f'  {id_}: {area:.0f} m2 at {g["x0"] + x:.0f}, {g["y0"] + y:.0f}, brightness {l[box][part].mean():.2f}, blue to red {(b[box][part] / r[box][part]).mean():.2f}, already gravel {100 * (surf[box][part] == GRAVEL).mean():.0f}%')
new = keep[lab]; pale = json.load(open(f'scripts/track/circuits/{id_}.json')).get('paleGravel')
if pale:  # traps the ground data took for concrete: all concrete near the road is gravel, except in the boxes called slabs (west, south, east, north: the paddock and yards); patches: boxes where tarmac is gravel too
    X, Y = np.meshgrid(g['x0'] + (np.arange(w) + .5) * m, g['y0'] + (np.arange(h) + .5) * m); among = lambda boxes: np.any([(X > a) & (X < c) & (Y > b_) & (Y < d) for a, b_, c, d in boxes], 0)
    new |= ((surf == 4) & ~among(pale['slabs']) | (surf == 0) & among(pale.get('patches', []))) & (out_ > 0) & (out_ < REACH)
add = new & (surf != GRAVEL); print(id_, 'added m2', round(add.sum() * m * m))
pic = (np.clip(a, 0, 1) ** 0.45 * 255).astype(np.uint8).copy(); pic[surf == GRAVEL] = pic[surf == GRAVEL] // 2 + np.array([0, 90, 0], np.uint8); pic[add] = pic[add] // 2 + np.array([127, 0, 110], np.uint8); Image.fromarray(pic[::-1]).resize((w // 2, h // 2)).save(f'data-raw/gravel-{id_}.png')
if '--write' in sys.argv: raw[:w * h][new.ravel()] = GRAVEL; open(D + 'ground.bin', 'wb').write(gzip.compress(raw.tobytes(), 9, mtime=0)); print('written')
