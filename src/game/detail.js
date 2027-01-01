// How sharp the picture is drawn: 1 is every pixel of the screen. A Retina screen has more pixels than a laptop's graphics chip can fill 60 times a second,
// so the game starts at a sharpness the chip is likely to manage instead of finding it by running slowly first.
export const LEAST = 0.5;
const LIMITS = [[/Apple M\d+ (Max|Ultra)/, Infinity], [/Apple M\d+ Pro/, 4.2e6], [/Apple|Intel|Iris|UHD|Radeon\(?T?M?\)? (Graphics|Vega)|Adreno|Mali/, 1.6e6]]; // pixels a frame
export function firstDetail(gpu, pixels) { const limit = LIMITS.find(([name]) => name.test(gpu || ''))?.[1] ?? Infinity; return Math.max(LEAST, Math.min(1, Math.sqrt(limit / pixels))); }
// The next sharpness to try after running too slowly. The time a frame takes goes with the number of pixels, the square of this.
export const nextDetail = (detail, fps) => Math.max(LEAST, detail * Math.min(0.94, Math.max(0.72, Math.sqrt(fps / 60))));

// Keeps the game smooth: given the frame rate twice a second, it lowers the sharpness (and in the end the graphics setting) while the computer can't keep up, and brings both back once it can,
// so a short burst of work by another program doesn't blur the rest of the visit. Every change is a trial of two seconds and is taken back if it didn't help, or if it cost the frame rate.
export class Pace {
  constructor(first) { this.top = this.detail = first; this.fast = false; this.reset(); this.wait = 20; }
  reset() { this.slow = this.near = this.good = 0; this.trial = null; this.stuck = false; } // a new session or a new choice of graphics
  start(up, fps, detail, fast) { this.trial = { up, fps, detail: this.detail, fast: this.fast, n: 0, sum: 0 }; this.detail = detail; this.fast = fast; this.slow = this.near = this.good = 0; return true; }
  // mayFast: the player left the graphics on High, so they may be switched for them. True when detail or fast changed.
  feed(fps, mayFast) {
    const t = this.trial; if (t) {
      t.sum += fps; if (++t.n < 4) return false; const now = t.sum / 4, keep = t.up ? now >= 57 : t.fast !== this.fast || now >= Math.min(59, t.fps * 1.04 + 0.5); this.trial = null; if (keep) { if (t.up) this.wait = 20; return false; }
      this.detail = t.detail; this.fast = t.fast; if (t.up) this.wait = Math.min(240, this.wait * 2); else this.stuck = true; return true; // stuck: the limit is the processor or the screen, not the number of pixels
    }
    this.slow = fps < 57 ? this.slow + 1 : 0; this.good = fps >= 59 ? this.good + 1 : 0; this.near = fps < 59 ? this.near + 1 : 0;
    if (this.slow > 1 && this.detail > LEAST && !this.stuck) return this.start(false, fps, nextDetail(this.detail, fps), this.fast);
    if (this.near > 5 && this.detail > LEAST && !this.stuck) return this.start(false, fps, Math.max(LEAST, this.detail * 0.95), this.fast); // a picture lost in every half second, three seconds long: that is seen as a stutter
    if (this.slow > 8 && fps < 45 && mayFast && !this.fast) return this.start(false, fps, this.detail, true);
    if (this.good >= this.wait) { this.stuck = false; if (this.detail < this.top) return this.start(true, fps, Math.min(this.top, this.detail * 1.18), this.fast); if (this.fast) return this.start(true, fps, this.detail, false); }
    return false;
  }
}
