"""The sleeve of a race suit, draped over a bent arm by a small cloth simulation, so that its folds fall where real ones do: gathered inside the elbow, loose above the cuff.
python sleeve.py <out.npz>. The arm lies in a plane: shoulder at the origin, elbow at (0, UPPER), wrist bent forward. The grid runs round the arm (AROUND) and from shoulder to wrist (ALONG)."""
import sys
import numpy as np
UPPER, FORE, BEND = 0.29, 0.265, np.radians(52)  # m, m, how far the elbow is from straight
AROUND, ALONG, LOOSE, FULL = 64, 176, float(sys.argv[2]) if len(sys.argv) > 2 else 1.10, 1.16
PULL = float(sys.argv[3]) if len(sys.argv) > 3 else 1.5  # how hard its weight pulls: thick cloth grips itself and hardly slides  # points; how much longer and wider than the arm the cloth is
rng = np.random.default_rng(5)

def centre(t):
    """Middle of the arm at t metres from the shoulder, its direction, with the elbow rounded over 7 cm."""
    R = 0.07; a = np.clip((t - UPPER + R) / (2 * R), 0, 1) * BEND; ts = np.linspace(0, UPPER + FORE, 1200); aa = np.clip((ts - UPPER + R) / (2 * R), 0, 1) * BEND
    xs = np.concatenate([[0], np.cumsum(np.sin(aa[:-1]) * np.diff(ts))]); ys = np.concatenate([[0], np.cumsum(np.cos(aa[:-1]) * np.diff(ts))]); return np.stack([np.interp(t, ts, xs), np.interp(t, ts, ys), np.zeros_like(t)], -1), a
def girth(t):
    """Radius of the arm: shoulder, biceps, elbow, the swell of the forearm, wrist."""
    return np.interp(t, [0, 0.12, 0.25, 0.30, 0.36, 0.44, 0.52, 0.555], [0.053, 0.049, 0.041, 0.0415, 0.0425, 0.037, 0.0295, 0.0285])

total = UPPER + FORE; t = np.linspace(0, total, ALONG); th = np.linspace(0, 2 * np.pi, AROUND, endpoint=False); C, A = centre(t); r = girth(t)
frame = lambda A: (np.stack([np.cos(A), -np.sin(A), np.zeros_like(A)], -1), np.tile([0, 0, 1.0], (len(A), 1)))
U, W = frame(A); wide = 1.0 + (FULL - 1.0) * np.clip((total - t) / 0.05, 0, 1)
P = C[:, None] + (r * (1 + 0.6 * (wide - 1)))[:, None, None] * (np.cos(th)[None, :, None] * U[:, None] + np.sin(th)[None, :, None] * W[:, None])
low = rng.normal(size=P.shape); k = np.fft.fftfreq(ALONG)[:, None] * ALONG; m = np.fft.fftfreq(AROUND)[None] * AROUND; low = np.real(np.fft.ifft2(np.fft.fft2(low, axes=(0, 1)) * np.exp(-((k / 13) ** 2 + (m / 2.2) ** 2))[..., None], axes=(0, 1))); P += low / np.abs(low).max() * 0.011
La = total / (ALONG - 1) * (1 + (LOOSE - 1) * (0.45 + 0.55 * np.clip((t - 0.1) / 0.15, 0, 1)) * (1 + 0.35 * np.sin(t * 61) * np.sin(t * 23 + 1))); Lr = 2 * np.pi * r * wide / AROUND
V = np.zeros_like(P); pin = np.zeros(ALONG, bool); pin[:2] = pin[-3:] = True; P0 = P.copy(); g = np.array([-0.9, 0.44, 0.12]); g = g / np.linalg.norm(g) * PULL; ts = np.linspace(0, total, 600); Cs, _ = centre(ts); rs = girth(ts)

def pull(i, j, rest, stiff):  # keeps two layers of points the right distance apart; i and j never share a point
    global P
    d = P[j] - P[i]; l = np.linalg.norm(d, axis=-1, keepdims=True); c = 0.5 * stiff * (l - rest) / np.maximum(l, 1e-9) * d; P[i] += c; P[j] -= c
def rows(step, stiff, squeeze=1.0):
    for o in range(2 * step):
        a = np.arange(o, ALONG - step, 2 * step)
        if len(a):
            L = np.array([La[q:q + step].sum() for q in a])[:, None, None]; d = P[a + step] - P[a]; l = np.linalg.norm(d, axis=-1, keepdims=True); s = np.where(l > L, stiff, stiff * squeeze); c = 0.5 * s * (l - L) / np.maximum(l, 1e-9) * d; P[a] += c; P[a + step] -= c
def rings(step, stiff, squeeze=1.0):
    for o in range(2 * step):
        a = np.array([q for q in range(o, AROUND, 2 * step) if q + step <= AROUND + o - 0])
        b = (a + step) % AROUND; L = (Lr * step)[:, None, None]; d = P[:, b] - P[:, a]; l = np.linalg.norm(d, axis=-1, keepdims=True); s = np.where(l > L, stiff, stiff * squeeze); c = 0.5 * s * (l - L) / np.maximum(l, 1e-9) * d; P[:, a] += c; P[:, b] -= c
def shear(stiff):
    for sgn in (1, -1):
        for o in (0, 1):
            a = np.arange(o, ALONG - 1, 2); L = np.sqrt(La[a] ** 2 + Lr[a] ** 2)[:, None, None]; Q = np.roll(P[a + 1], -sgn, axis=1); d = Q - P[a]; l = np.linalg.norm(d, axis=-1, keepdims=True); c = 0.5 * stiff * (l - L) / np.maximum(l, 1e-9) * d; P[a] += c; P[a + 1] -= np.roll(c, sgn, axis=1)

dt = 1 / 90
for it in range(260):
    V = V * 0.95 + g * dt * 0.5; old = P.copy(); P = P + V * dt
    for _ in range(9):
        rows(1, 0.95); rings(1, 0.9, 0.6); shear(0.3); rows(2, 0.16); rows(4, 0.05, 0.3); rings(4, 0.10)
        near = np.argmin(np.linalg.norm(P[::1, ::8, None] - Cs[None, None, ::6], axis=-1), axis=-1) * 6 if _ == 0 else near  # nearest place along the arm
        n8 = np.repeat(near, 8, axis=1); best = n8; c = Cs[best]; d = P - c; l = np.linalg.norm(d, axis=-1, keepdims=True); R = (rs[best] + 0.0022)[..., None]; hit = l < R; P = np.where(hit, c + d / np.maximum(l, 1e-9) * R, P); P = np.where(hit, P + 0.8 * (old - P) * (1 - np.abs(d / np.maximum(l, 1e-9))), P)  # cloth that lies on the arm hardly slides
        P[pin] = P0[pin]
    V = (P - old) / dt
P = P - 0.0
# the folds of three layers of cloth are soft: a light smoothing, and the depth of each fold for its shade
S = P.copy()
for _ in range(3): S[1:-1] = 0.5 * S[1:-1] + 0.125 * (S[2:] + S[:-2] + np.roll(S, 1, 1)[1:-1] + np.roll(S, -1, 1)[1:-1])
B = S.copy()
for _ in range(60): B[1:-1] = 0.2 * B[1:-1] + 0.2 * (B[2:] + B[:-2] + np.roll(B, 1, 1)[1:-1] + np.roll(B, -1, 1)[1:-1])
dv = np.gradient(S, axis=0); du = (np.roll(S, -1, 1) - np.roll(S, 1, 1)) / 2; N = np.cross(du, dv); N /= np.linalg.norm(N, axis=-1, keepdims=True); out = S - C[:, None]; N *= np.sign((N * out).sum(-1)).mean() or 1
depth = ((S - B) * N).sum(-1)
print('folds from %.1f to %.1f mm, moved last step %.3f mm' % (depth.min() * 1000, depth.max() * 1000, np.abs(V).max() * dt * 1000)); np.savez(sys.argv[1], S=S, N=N, depth=depth, t=t, th=th, upper=UPPER, fore=FORE, bend=BEND)
