"""Offline racing line: blends minimum curvature with shortest path inside the real track width. Writes data-raw/<id>/line.npz."""
import sys, scipy.sparse as sp
from geo import *
import osqp
c = Circuit(sys.argv[1]); q = np.load(f'{c.raw}/section.npz'); C, wl, wr, L = q['C'], q['wl'], q['wr'], float(q['L']); N = len(C); h = L / N; t, n = frame(C)
hi = wl - np.where(q['kerbL'] > 0, .80, 1.10); lo = -(wr - np.where(q['kerbR'] > 0, .80, 1.10))
I = sp.identity(N, format='csr'); sh = lambda k: sp.csr_matrix((np.ones(N), (np.arange(N), (np.arange(N) + k) % N)), (N, N)); nx, ny = sp.diags(n[:, 0]), sp.diags(n[:, 1])
def qp(J, r):
    m = osqp.OSQP(); f = 1e4; m.setup(sp.csc_matrix(J.T @ J) * f, -(J.T @ r) * f, sp.csc_matrix(I), lo, hi, verbose=False, eps_abs=1e-5, eps_rel=1e-5, max_iter=40000); return np.clip(m.solve().x, lo, hi)
def solve(wlen):
    a = np.zeros(N)
    for _ in range(5):
        P = C + n * a[:, None]; D1 = (sh(1) - sh(-1)) / 2; D2 = sh(1) - 2 * I + sh(-1); dx, dy = D1 @ P[:, 0], D1 @ P[:, 1]; ds = np.hypot(dx, dy)
        # curvature is linear in the sideways shift when the heading is held at the last iterate
        A = sp.diags(1 / ds ** 2) @ (sp.diags(-dy / ds) @ D2 @ nx + sp.diags(dx / ds) @ D2 @ ny); b = -((-dy / ds) * (D2 @ C[:, 0]) + (dx / ds) * (D2 @ C[:, 1])) / ds ** 2
        G = sh(1) - I; B = sp.vstack([sp.diags(1 / ds) @ G @ nx, sp.diags(1 / ds) @ G @ ny]) * wlen; e = np.r_[-(G @ C[:, 0]) / ds, -(G @ C[:, 1]) / ds] * wlen
        J = sp.vstack([A, B, (D2 @ D2) * 2e-4]).tocsr(); r = np.r_[b, e, np.zeros(N)]
        a = .25 * a + .75 * qp(J, r)
    return a
out = {}
for w in (.004, .008, .015, .025, .04):
    a = solve(w); P = C + n * a[:, None]; k = curvature(P, 1) * 2 / np.hypot(*(np.roll(P, -1, 0) - np.roll(P, 1, 0)).T)
    v = np.minimum(np.sqrt(30 / np.maximum(np.abs(k), 1e-5)), 92); seg = np.hypot(*(np.roll(P, -1, 0) - P).T)
    for _ in range(2):
        for i in range(N): v[i] = min(v[i], math.sqrt(v[i - 1] ** 2 + 2 * seg[i - 1] * max(0, 12 * (1 - (v[i - 1] / 92) ** 2))))
        for i in range(N - 1, -1, -1): v[i] = min(v[i], math.sqrt(v[(i + 1) % N] ** 2 + 2 * seg[i] * 38))
    T = (seg / v).sum(); dif = a - q['feedD']; print(f'length weight {w}: length {seg.sum():.0f} m, rough lap {T:.2f} s, vs real cars: mean offset {np.mean(dif):+.2f} m, typical gap {np.median(np.abs(dif - dif.mean())):.2f} m, peak curvature {np.abs(k).max():.4f}'); out[w] = (T, a)
lim = min(o[0] for o in out.values()) + .12; best = max(w for w in out if out[w][0] <= lim); print("using", best); np.savez(f"{c.raw}/line.npz", d=out[best][1])
