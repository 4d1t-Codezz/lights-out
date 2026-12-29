// The stewards: track limits, cut corners and avoidable contact, after Formula 1's own habits. Time is added to the result, as for a jump start or speeding in the pit lane.
export const WARNINGS = 3, // track-limits warnings before the first penalty
  LONG = 0.3, // s with all four wheels over the line before anyone looks
  CUT = 18, // m saved by leaving the road that count as a cut corner
  SLOW = 0.7, // share of the circuit's own speed below which nothing was gained by running wide
  EXCUSE = 4, // s after a knock in which running wide is forgiven
  BUMP = 4, CRASH = 9; // m/s into another car: 5 seconds, 10 seconds
const wrap = (d, n) => d - Math.round(d / n) * n;

export class Stewards {
  constructor(race) { this.race = race; this.off = new Map(); this.knocked = new Map(); this.fined = new Map(); }
  fine(c, secs, why) { c.penalty += secs; this.race.emit('penalty', { c, secs, why }); }
  watch(c, dt) {
    const car = c.car, T = this.race.T; if (c.out || c.finish != null || c.visit || car.inPit) { this.off.delete(c); return; } let o = this.off.get(c);
    if (!car.onTrack) { if (!o) this.off.set(c, (o = { t: 0, s: car.lapS, odo: car.odo, pace: 0 })); o.t += dt; o.pace += (dt * car.speed) / T.speed[car.loc.i]; return; }
    if (!o) return; this.off.delete(c); if (o.t < LONG || c.ghosted > 0 || this.race.t - (this.knocked.get(c) ?? -99) < EXCUSE) return;
    const along = wrap(car.lapS - o.s, T.length), saved = along - (car.odo - o.odo); if (saved > CUT) return this.fine(c, 5, 'cutting the corner'); if (o.pace / o.t < SLOW || along < 0) return;
    c.warned = (c.warned || 0) + 1; if (c.warned > WARNINGS) this.fine(c, 5, 'track limits'); else this.race.emit('limits', { c, n: c.warned });
  }
  // v: how hard they met. The car that drove its nose into the other is to blame; side by side it is a racing incident.
  contact(a, b, v) {
    const t = this.race.t, nose = (p, q) => { const dx = q.car.x - p.car.x, dy = q.car.y - p.car.y, f = dx * Math.cos(p.car.hd) + dy * Math.sin(p.car.hd), s = Math.abs(-dx * Math.sin(p.car.hd) + dy * Math.cos(p.car.hd)); return f > 2.5 && f > 1.5 * s; };
    this.knocked.set(a, t); this.knocked.set(b, t); if (v < BUMP || t < 12) return; /* the first corners are a crowd: nobody is fined there */ const A = nose(a, b), B = nose(b, a); if (A === B) return; const c = A ? a : b, hurt = A ? b : a;
    if (c.remote || c.finish != null || t - (this.fined.get(c) ?? -99) < 5 || hurt.lost) return; this.fined.set(c, t); this.fine(c, v > CRASH ? 10 : 5, `hitting ${hurt.name}`);
  }
}
