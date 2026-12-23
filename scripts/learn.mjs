// The test driver laps repeatedly, carrying more speed wherever it stayed tidy and less where it slid or ran wide.
import { speedProfile } from '../src/sim/profile.js'; import { runLap } from './lap.mjs';
export function learn(T, { laps = 40, start = 0.92, plan = T.plan, log = null, assists = {}, width = 1.0, quali = false } = {}) {
  const n = T.n, B = 12, nb = Math.ceil(n / B), sc = new Float64Array(nb).fill(start); let step = 0.02, best = null; const full = () => { const o = new Float64Array(n); for (let i = 0; i < n; i++) { const u = i / B - 0.5, a = Math.floor(u), f = u - a; o[i] = sc[(a + nb) % nb] * (1 - f) + sc[(a + 1) % nb] * f; } return o; };
  for (let l = 0; l < laps; l++) {
    const c = full(), p = speedProfile(T, { plan, corner: c, quali }), r = runLap(T, p, plan, { assists, quali }); const bad = new Float64Array(nb); const q = r.tr;
    for (let i = 0; i < q.s.length; i++) { const b = Math.floor(q.s[i] / T.step / B) % nb, st = Math.round(q.s[i] / T.step) % n, wide = q.d[i] > T.wl[st] + (T.kerbL[st] > 0 ? 0.2 : -0.5) || q.d[i] < -T.wr[st] - (T.kerbR[st] > 0 ? 0.2 : -0.5); if (wide) bad[b] = Math.max(bad[b], 2); if (Math.abs(q.e[i]) > width) bad[b] = Math.max(bad[b], Math.abs(q.e[i]) / width); if (q.slipR[i] > 1.35 && q.v[i] > 60) bad[b] = Math.max(bad[b], q.slipR[i] / 1.35); }
    const clean = r.ok && r.off < 0.05 && Math.max(...bad) < 2.5; if (clean && (!best || r.t < best.r.t)) best = { r, p, c, l }; if (log) log(`lap ${l}: ${r.ok ? r.t.toFixed(2) : 'lost it at ' + r.s.toFixed(0)}  off ${(r.off || 0).toFixed(1)} s  sloppy zones ${[...bad].filter((x) => x > 1).length}${clean ? '' : '  (not clean)'}`);
    const dn = new Float64Array(nb); for (let b = 0; b < nb; b++) if (bad[b] > 1) for (let k = -1; k <= 4; k++) { const z = (b - k + nb) % nb; dn[z] = Math.max(dn[z], Math.min(3, bad[b]) * (k < 0 ? 0.4 : 1 - k * 0.17)); } // the mistake was made before it showed
    for (let b = 0; b < nb; b++) sc[b] = Math.max(0.6, Math.min(1.06, dn[b] ? sc[b] * (1 - step * 0.8 * dn[b]) : sc[b] * (1 + step * 0.5))); if (l > 12) step *= 0.94;
  } return best;
}
