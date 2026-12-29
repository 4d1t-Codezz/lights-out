"""Packs the gloved hand (hand.py) and the draped sleeve (sleeve.py) into public/models/driver.bin, which src/world/hands.js reads.
python pack.py <hand.npz> <sleeve.npz> <out>. Whole numbers: lengths in 1/100000 m, normals in 1/127, shade in 1/255."""
import sys
import numpy as np
hand, slv = np.load(sys.argv[1]), np.load(sys.argv[2]); q16 = lambda a: np.round(np.asarray(a) * 1e5).astype('<i2').tobytes()
S, t, A = slv['S'], slv['t'], None; UP, FORE, BEND, R = float(slv['upper']), float(slv['fore']), float(slv['bend']), 0.07
a = np.clip((t - UP + R) / (2 * R), 0, 1) * BEND; ts = np.linspace(0, UP + FORE, 6000); aa = np.clip((ts - UP + R) / (2 * R), 0, 1) * BEND; mid = lambda f: np.interp(t, ts, np.concatenate([[0], np.cumsum((f(aa[:-1]) + f(aa[1:])) / 2 * np.diff(ts))]))
d = S - np.stack([mid(np.sin), mid(np.cos), 0 * t], -1)[:, None]; U = np.stack([np.cos(a), -np.sin(a), 0 * a], -1)[:, None]; T = np.stack([np.sin(a), np.cos(a), 0 * a], -1)[:, None]; off = np.stack([(d * U).sum(-1), (d * T).sum(-1), d[..., 2]], -1)  # across the arm in the plane it bends in, along it, and out of that plane
V, Tr = hand['V'], hand['T']; out = b''.join([np.array([len(V), len(Tr), S.shape[1], S.shape[0]], '<u4').tobytes(), q16(V), q16(hand['R']), q16(off), q16(slv['depth']), Tr.astype('<u2').tobytes(), np.round(hand['N'] * 127).astype('i1').tobytes(), np.round(hand['ao'] * 255).astype('u1').tobytes()])
open(sys.argv[3], 'wb').write(out); print(len(V), 'glove points,', S.shape[0] * S.shape[1], 'sleeve points,', len(out) // 1024, 'KB')
