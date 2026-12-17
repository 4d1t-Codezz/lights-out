// All sound is made here, nothing is recorded. The engine is a small model: six cylinders fire in turn, each firing sends
// a pressure pulse down one of two exhaust pipes, and the pipes ring. Adapted from the author's own kart game (MIT).
class EngineDSP {
  constructor(sr, seed) {
    Object.assign(this, { sr, ph: 0, n: 0, seed: seed || 12345, buf: [new Float32Array(4096), new Float32Array(4096)], wi: [0, 0], lp: [0, 0], pa: [0, 0], pt: [1, 1], hp: 0, hpx: 0, b1: 0, b2: 0, gw: 0, rpm: 4500, load: 0, cut: 0, vol: 0, gv: 0, ers: 0, r: 4500, ld: 0, spool: 0, tph: 0, eph: 0, mlp: 0, fl: 0, thr: 1, wv: 0, nz: 0, dop: 1, near: 1, half: 0 });
    this.ca = []; this.ct = []; for (let c = 0; c < 6; c++) { this.ca.push(0.84 + 0.32 * this.rnd()); this.ct.push(0.86 + 0.28 * this.rnd()); } this.L = [Math.round(sr / 388), Math.round(sr / 431)];
  }
  rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  render(o) {
    const N = o.length, sr = this.sr, TW = 6.2832;
    for (let i = 0; i < N; i++) {
      this.gv += (this.vol - this.gv) * 0.0015; this.r += (this.rpm * this.dop - this.r) * 0.004; this.ld += (this.load - this.ld) * 0.003; const rpm = this.r, load = this.ld, cut = this.cut > 0.5, fr = (rpm / 60) * 3, tau0 = 1 / (fr * 2.0 + 520);
      this.wv += (this.rnd() - 0.5) * 0.0008 - this.wv * 0.0004; this.ph += (fr * (1 + this.wv * 0.6)) / sr;
      if (this.ph >= this.thr) { // one cylinder fires
        this.ph -= this.thr; this.n++; const b = this.n & 1, c = this.n % 6; this.thr = 1 + (this.rnd() - 0.5) * 0.04 + (b ? 0.035 : -0.035); this.tau = tau0 * this.ct[c];
        let a = (0.2 + 0.8 * load) * this.ca[c] * (1 + 0.2 * (this.rnd() - 0.5)); if (cut) a = this.rnd() < 0.2 ? 1.5 : 0.04; else if (load < 0.06 && rpm > 7600 && this.rnd() < 0.02) a = 1.2; this.pa[b] = a; this.pt[b] = 0;
      }
      let s = 0; for (let b = 0; b < 2; b++) { let ex = 0; const t = this.pt[b]; if (t < 0.014) { const x = t / this.tau; this.nz += (this.rnd() * 2 - 1 - this.nz) * 0.35; ex = this.pa[b] * x * Math.exp(1 - x) * (0.75 + 0.75 * this.nz); this.pt[b] += 1 / sr; } const B = this.buf[b], L = this.L[b], w = this.wi[b], d = B[(w - L + 4096) & 4095]; this.lp[b] += 0.36 * (d - this.lp[b]); const y = ex - 0.6 * this.lp[b]; B[w] = y; this.wi[b] = (w + 1) & 4095; s += y; }
      const wn = this.rnd() * 2 - 1, f = Math.min(0.95, 2 * Math.sin((Math.PI * Math.min(7000, fr * 2.1)) / sr)); this.b1 += f * (wn - this.b1 - 0.5 * this.b2); this.b2 += f * this.b1;
      this.half += fr / 3 / sr; if (this.half > 1) this.half -= 1; this.gw += ((rpm / 60) * 23) / sr; if (this.gw > 1) this.gw -= 1;
      s = s * 0.95 + this.b2 * (0.06 + 0.16 * load) + Math.sin(this.half * TW) * 0.1 * (0.4 + load) + Math.sin(this.gw * TW) * 0.014 * this.near * (0.6 + 0.8 * this.rnd()); // crank rumble and straight-cut gears
      this.spool += (Math.min(1, (load * rpm) / 9000) - this.spool) * 0.00004; this.tph += (3100 + this.spool * 5200) / sr; if (this.tph > 1) this.tph -= 1; s += Math.sin(this.tph * TW) * 0.035 * this.spool * this.spool * this.near; // turbo
      if (load < 0.08 && this.spool > 0.35) { this.fl += 21 / sr; if (this.fl % 1 < 0.35) s += wn * 0.12 * this.spool * this.near; }
      const e = Math.min(1, Math.abs(this.ers) / 350); this.eph += ((rpm / 60) * 12) / sr; if (this.eph > 1) this.eph -= 1; if (e > 0.02) s += (Math.sin(this.eph * TW) + 0.4 * Math.sin(this.eph * TW * 2)) * 0.05 * e * this.near * (this.ers < 0 ? 1.4 : 0.8); // the hybrid motor's whine
      this.mlp += (s - this.mlp) * 0.6; s = Math.tanh(this.mlp * 1.5); const y = s - this.hpx + 0.996 * this.hp; this.hpx = s; this.hp = y; o[i] = y * 0.6 * this.gv;
    }
  }
}
const RIVALS = 4, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export class Sound {
  constructor() { this.ctx = null; this.vol = 0.8; this.muted = false; this.quiet = true; }
  // browsers only allow sound after a click, key or button press, so this is called from those
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; } let ctx; try { ctx = new AudioContext({ latencyHint: 'interactive' }); } catch { return; } this.ctx = ctx;
    const comp = ctx.createDynamicsCompressor(); Object.assign(comp.threshold, { value: -14 }); comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.15; const m = (this.master = ctx.createGain()); m.gain.value = 0; m.connect(comp); comp.connect(ctx.destination);
    const nb = (this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // walls and stands throw the sound back; the tunnel does so much more
    const ir = (len, decay, hp) => { const n = Math.floor(ctx.sampleRate * len), b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const a = b.getChannelData(c); for (let i = 0; i < n; i++) { const t = i / ctx.sampleRate; a[i] = t < hp ? 0 : (Math.random() * 2 - 1) * Math.exp(-t * decay); } } return b; };
    const wet = (b, g) => { const c = ctx.createConvolver(), q = ctx.createGain(); c.buffer = b; q.gain.value = g; m.connect(c); c.connect(q); q.connect(comp); return q; }; this.open = wet(ir(1.2, 4.5, 0.03), 0.1); this.tunnel = wet(ir(1.6, 2.6, 0.004), 0);
    const loop = (type, freq, q = 0.7) => { const s = ctx.createBufferSource(); s.buffer = nb; s.loop = true; s.start(0, Math.random()); const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = ctx.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(m); return { f, g: g.gain }; };
    this.wind = loop('lowpass', 500); this.hiss = loop('bandpass', 2600, 0.5); this.roll = loop('lowpass', 170); this.sq = loop('bandpass', 1250, 5); this.sq2 = loop('bandpass', 2350, 7); this.dirt = loop('lowpass', 750); this.scrape = loop('bandpass', 1900, 1.2); this.crowd = loop('bandpass', 620, 0.6);
    const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'square'; o.frequency.value = 74; og.gain.value = 0; const of = ctx.createBiquadFilter(); of.type = 'lowpass'; of.frequency.value = 420; o.connect(og); og.connect(of); of.connect(m); o.start(); this.kerb = { o, g: og.gain };
    this.eq = ctx.createBiquadFilter(); this.eq.type = 'peaking'; this.eq.frequency.value = 2400; this.eq.Q.value = 0.9; this.eq.gain.value = 4; const lo = ctx.createBiquadFilter(); lo.type = 'lowshelf'; lo.frequency.value = 190; lo.gain.value = 4; this.lp = ctx.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 9500; this.eq.connect(lo); lo.connect(this.lp); this.lp.connect(m);
    const code = `const EngineDSP = ${EngineDSP.toString()};\nregisterProcessor('v6', class extends AudioWorkletProcessor { constructor(o) { super(); this.d = new EngineDSP(sampleRate, o.processorOptions.seed); this.port.onmessage = (e) => Object.assign(this.d, e.data); } process(i, o) { this.d.render(o[0][0]); return true; } });`;
    this.me = null; this.rivals = []; const url = URL.createObjectURL(new Blob([code], { type: 'application/javascript' }));
    ctx.audioWorklet.addModule(url).then(() => { const make = (seed, to) => { const n = new AudioWorkletNode(ctx, 'v6', { numberOfInputs: 0, outputChannelCount: [1], processorOptions: { seed } }); n.connect(to); return n.port; }; this.me = make(1234, this.eq); for (let k = 0; k < RIVALS; k++) { const f = ctx.createBiquadFilter(), p = ctx.createStereoPanner(); f.type = 'lowpass'; f.frequency.value = 5000; f.connect(p); p.connect(m); this.rivals.push({ port: make(5000 + k * 977, f), f, p, d: null }); } });
  }
  burst(dur, freq, q, gain, type = 'bandpass', at = 0) { const c = this.ctx; if (!c || this.quiet) return; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + at; s.buffer = this.noise; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0004, t + dur); s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random()); s.stop(t + dur + 0.02); }
  beep(freq, dur = 0.12, gain = 0.12, at = 0) { const c = this.ctx; if (!c) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at; o.type = 'sine'; o.frequency.value = freq; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.008); g.gain.setValueAtTime(gain, t + dur - 0.02); g.gain.linearRampToValueAtTime(0, t + dur); o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02); }
  hit(v) { this.burst(0.3, 190, 0.7, clamp(v * 0.07, 0.05, 0.8), 'lowpass'); this.burst(0.12, 1400, 0.8, clamp(v * 0.03, 0.02, 0.35)); }
  gun(at = 0, vol = 1, pan = 0, long = 0.34) { // wheel gun: the air motor spins up, hammers, and runs down
    const c = this.ctx; if (!c || this.quiet) return; const t = c.currentTime + at, e = t + long, out = c.createGain(), p = c.createStereoPanner(); p.pan.value = pan; out.gain.setValueAtTime(0.0004, t); out.gain.exponentialRampToValueAtTime(0.5 * vol, t + 0.03); out.gain.setValueAtTime(0.5 * vol, e - 0.05); out.gain.exponentialRampToValueAtTime(0.0004, e + 0.16); out.connect(p); p.connect(this.master);
    const o = c.createOscillator(), f = c.createBiquadFilter(), og = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(760, t + 0.1); o.frequency.setValueAtTime(760, e - 0.04); o.frequency.exponentialRampToValueAtTime(230, e + 0.16); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.8; og.gain.value = 0.3; o.connect(f); f.connect(og); og.connect(out); o.start(t); o.stop(e + 0.2);
    const n = c.createBufferSource(), nf = c.createBiquadFilter(), ng = c.createGain(), beat = c.createOscillator(), bg = c.createGain(); n.buffer = this.noise; n.loop = true; nf.type = 'bandpass'; nf.frequency.value = 2900; nf.Q.value = 0.9; ng.gain.value = 0.55; beat.type = 'square'; beat.frequency.value = 43; bg.gain.value = 0.45; beat.connect(bg); bg.connect(ng.gain); n.connect(nf); nf.connect(ng); ng.connect(out); n.start(t, Math.random()); n.stop(e + 0.2); beat.start(t); beat.stop(e + 0.2);
  }
  clank(at = 0, vol = 1) { for (const [f, g] of [[620, 0.5], [1480, 0.3], [2350, 0.18]]) this.burst(0.11, f, 9, g * vol, 'bandpass', at); this.burst(0.1, 160, 0.8, 0.5 * vol, 'lowpass', at); } // jack
  chime(up = true) { (up ? [660, 880, 1320] : [520, 390, 260]).forEach((f, k) => this.beep(f, up ? 0.1 : 0.2, 0.1, k * (up ? 0.06 : 0.11))); }
  warn() { for (const k of [0, 0.22, 0.44]) this.beep(1150, 0.11, 0.1, k); }
  whoosh() { this.burst(0.7, 700, 0.6, 0.5); this.burst(0.45, 2200, 0.7, 0.16, 'bandpass', 0.05); }
  thud(at = 0) { this.burst(0.16, 130, 0.8, 0.6, 'lowpass', at); }
  // car: the player's; others: [{ car, dist, pan, speed towards us }], near to far; view: 'cockpit' | 'tcam' | 'chase' | 'tv'
  update(dt, car, others, view, { running, tunnel = 0, crowd = 0.3 } = {}) {
    const c = this.ctx; if (!c) return; this.quiet = !running || this.muted; const t = c.currentTime, set = (p, v, k = 0.04) => p.setTargetAtTime(v, t, k); set(this.master.gain, this.quiet ? 0 : this.vol, 0.06); if (!this.me) return;
    const v = car.speed, in_ = view === 'cockpit' || view === 'helmet', W = car.w, roadside = view === 'tv';
    this.me.postMessage({ rpm: car.rpm, load: car.shiftT > 0 ? 0 : car.thr, cut: car.shiftT > 0 ? 1 : 0, vol: roadside ? 0.6 : 0.95, ers: car.ersKw, near: in_ ? 1 : view === 'tcam' ? 0.8 : 0.35 }); set(this.lp.frequency, in_ ? 6200 : view === 'tcam' ? 8200 : 10500, 0.1); set(this.eq.gain, in_ ? 2 : 5, 0.1);
    const air = (v / 90) ** 2; set(this.wind.g, air * (in_ ? 0.34 : 0.2)); set(this.wind.f.frequency, 260 + v * 9); set(this.hiss.g, air * (in_ ? 0.05 : 0.03)); set(this.roll.g, Math.min(1, v / 50) * 0.2);
    const slide = (w) => Math.max(0, w.slip - 0.92) * Math.min(1, v / 12) * (w.surf.drag > 0.02 ? 0 : 1), sl = Math.min(1, Math.max(...W.map(slide)) * 1.2), lock = W.some((w) => w.kappa < -0.25); set(this.sq.g, sl * 0.2); set(this.sq2.g, sl * (lock ? 0.2 : 0.07)); set(this.sq.f.frequency, 950 + sl * 420 + v * 3); set(this.sq2.f.frequency, 2000 + sl * 600);
    const off = W.filter((w) => w.surf.drag > 0.02).length / 4, k = W.filter((w) => w.surf.rough === 0.3).length; set(this.dirt.g, off * Math.min(1, v / 20) * 0.6); set(this.kerb.g, k ? Math.min(1, v / 25) * 0.16 * Math.min(2, k) : 0, 0.015); this.kerb.o.frequency.setTargetAtTime(clamp(v * 1.05, 14, 88), t, 0.02); set(this.scrape.g, Math.min(0.3, Math.max(0, car.hit - 0.2) * 0.12)); set(this.crowd.g, crowd * 0.035, 0.5); set(this.tunnel.gain, tunnel * 0.75, 0.08); set(this.open.gain, 0.1 * (1 - tunnel), 0.08);
    if (car.hit > 2 && !(this.wasHit > 2)) this.hit(car.hit); this.wasHit = car.hit; if (car.gear !== this.gear) { if (this.gear) this.burst(0.05, 210, 0.9, in_ ? 0.4 : 0.2, 'lowpass'); this.gear = car.gear; }
    this.rivals.forEach((r, i) => { const o = others[i]; if (!o) { r.port.postMessage({ vol: 0 }); return; } const q = o.car, g = 0.95 / (1 + (o.dist / 9) ** 1.5); r.port.postMessage({ rpm: q.rpm, load: q.shiftT > 0 ? 0 : q.thr, cut: q.shiftT > 0 ? 1 : 0, vol: g, ers: 0, near: 0.1, dop: 343 / (343 - clamp(o.closing, -90, 90)) }); set(r.f.frequency, clamp(11000 / (1 + o.dist / 22), 900, 11000)); set(r.p.pan, clamp(o.pan, -0.9, 0.9)); });
  }
}
