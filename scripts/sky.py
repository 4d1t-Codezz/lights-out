"""Packs a Poly Haven sky (.hdr, about 20 MB) into what the game loads: a JPEG, a coarse brightness map, and the few pixels too bright for either (the sun).
usage: python scripts/sky.py <in.hdr> <out name without extension>      needs numpy, scipy and Pillow"""
import sys, numpy as np, scipy.ndimage as nd
from PIL import Image

def read(f):
    d = open(f, 'rb').read(); i = d.index(b'\n\n') + 2; j = d.index(b'\n', i); dim = d[i:j].split(); h, w = int(dim[1]), int(dim[3]); p = j + 1; out = np.zeros((h, w, 4), 'u1'); b = np.frombuffer(d, 'u1')
    for y in range(h):
        p += 4
        for c in range(4):
            x = 0
            while x < w:
                n = int(b[p])
                if n > 128: n -= 128; out[y, x:x + n, c] = b[p + 1]; p += 2
                else: out[y, x:x + n, c] = b[p + 1:p + 1 + n]; p += 1 + n
                x += n
    return out
linear = lambda q: np.where(q[..., 3:] > 0, q[..., :3] * np.exp2(q[..., 3:].astype(int) - 128.0) / 255, 0) # scaled as three.js reads .hdr files
K, TOP = 16, 8.0 # one brightness sample per 16 pixels; anything brighter than TOP is stored on its own

def grow(G, h, w): # what the graphics card makes of the coarse map: bilinear, round the horizon without a seam
    y = np.clip((np.arange(h) + .5) / K - .5, 0, G.shape[0] - 1); x = (np.arange(w) + .5) / K - .5; y0 = np.floor(y).astype(int); y1 = np.minimum(y0 + 1, G.shape[0] - 1); fy = (y - y0)[:, None]; x0 = np.floor(x).astype(int); fx = x - x0; x1 = (x0 + 1) % G.shape[1]; x0 %= G.shape[1]
    a = G[:, x0] * (1 - fx) + G[:, x1] * fx; return a[y0] * (1 - fy) + a[y1] * fy
srgb = lambda v: np.where(v <= .0031308, v * 12.92, 1.055 * np.maximum(v, 1e-9) ** (1 / 2.4) - .055)
unsrgb = lambda v: np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4)

def pack(src, out, quality=95):
    rgbe = read(src); a = linear(rgbe); h, w, _ = a.shape; m = np.clip(a.max(2), 2.0 ** -12, TOP)
    g = m.reshape(h // K, K, w // K, K).max((1, 3)); g = nd.maximum_filter(g, 3, mode=('nearest', 'wrap')); code = np.clip(np.ceil((np.log2(g) + 12) * 16), 0, 255).astype('u1'); gain = np.exp2(grow(code / 16.0 - 12, h, w))[..., None]
    base = np.clip(np.round(srgb(np.clip(a / gain, 0, 1)) * 255), 0, 255).astype('u1'); Image.fromarray(base).save(out + '.jpg', quality=quality, subsampling=0, optimize=True, progressive=False)
    hot = np.argwhere((a > gain[..., 0][..., None] * 1.02).any(2)); s = a[::4, ::4].sum(2); sun = int(s.argmax() % s.shape[1]) * 4 # column of the brightest point
    with open(out + '.bin', 'wb') as f: f.write(np.array([w, h, w // K, h // K, sun, len(hot), 0, 0], '<u4').tobytes()); f.write(code.tobytes()); f.write(hot[:, ::-1].astype('<u2').tobytes()); f.write(rgbe[hot[:, 0], hot[:, 1]].tobytes())
    back = unsrgb(np.asarray(Image.open(out + '.jpg').convert('RGB')) / 255.0) * gain; back[hot[:, 0], hot[:, 1]] = a[hot[:, 0], hot[:, 1]]; return a, back, len(hot), sun
if __name__ == '__main__':
    import os
    q = int(sys.argv[3]) if len(sys.argv) > 3 else 95; a, b, n, sun = pack(sys.argv[1], sys.argv[2], q)
    aces = lambda v: np.clip((v * (2.51 * v + .03)) / (v * (2.43 * v + .59) + .14), 0, 1); A, B = srgb(aces(a * .8)) * 255, srgb(aces(b * .8)) * 255; d = np.abs(A - B) # on a screen, out of 255
    print(sys.argv[2], f'{(os.path.getsize(sys.argv[2] + ".jpg") + os.path.getsize(sys.argv[2] + ".bin")) / 1e6:.2f} MB, {n} bright pixels, sun at {sun}; on screen: mean error {d.mean():.2f}, 99.9% below {np.percentile(d, 99.9):.1f}, worst {d.max():.1f}; total light {b.sum() / a.sum():.5f}')
