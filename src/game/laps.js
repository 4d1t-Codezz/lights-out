// Lap and sector times. A lap only counts if at least one wheel stayed on the track all the way round.
export class LapTimer {
  constructor(T) { this.T = T; this.best = this.last = null; this.bestSec = [null, null, null]; this.abort(); }
  abort() { this.time = null; this.valid = true; this.shown = []; this.prev = null; this.sector = 0; this.gone = 0; this.running = this.first = false; } // the next lap starts at the line
  standing(car) { this.start = car.t; this.running = true; this.sector = 0; this.gone = 0; this.first = true; this.prev = car.lapS; } // a race's first lap starts with the lights and never counts as a best lap
  update(car) { // returns true when a lap is completed
    const s = car.lapS, T = this.T, p = this.prev; this.prev = s; if (!car.onTrack) this.valid = false; if (p == null) return false;
    let ds = s - p; if (ds < -T.length / 2) ds += T.length; else if (ds > T.length / 2) ds -= T.length; // negative when driving the wrong way
    const passed = (line) => car.t - (car.speed > 1 ? (s - line) / car.speed : 0); let done = false; // the exact moment the line was crossed
    if (ds > 0 && s < p) {
      const at = passed(0); if (this.running && this.sector === 2) { this.last = at - this.start; this.split(2, this.last - this.gone); this.lastValid = this.valid && !this.first; if (this.lastValid && (this.best == null || this.last < this.best)) this.best = this.last; done = true; }
      this.first = false; this.start = at; this.running = true; this.sector = 0; this.gone = 0; this.valid = car.onTrack; if (!done) this.shown = [];
    } else if (this.running && ds > 0 && this.sector < 2 && p < T.sectors[this.sector] && s >= T.sectors[this.sector]) {
      const t = passed(T.sectors[this.sector]) - this.start; if (this.sector === 0) this.shown = []; this.split(this.sector, t - this.gone); this.gone = t; this.sector++;
    }
    this.time = this.running ? car.t - this.start : null; return done;
  }
  split(i, t) { const b = this.bestSec[i], good = this.valid && !this.first && (b == null || t < b); if (good) this.bestSec[i] = t; this.shown[i] = { t, k: good ? 'best' : 'ok' }; }
}
