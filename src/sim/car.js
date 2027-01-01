// One car. Flat rigid body on the track surface, four spinning wheels, combined-slip tyres, speed-squared aero,
// V6 + hybrid, brakes and driver aids. Fixed 1 kHz steps. No graphics here.
import { CAR, SURFACE, COMPOUNDS, ersMost, lapRecharge } from './params.js';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), G = 9.81, DT = 0.001;
const P = CAR, TY = P.tyre, TBF = Math.tan(Math.PI / (2 * TY.shape)), TBR = Math.tan(Math.PI / (2 * TY.shapeR)); // peak of the tyre curve sits at slip 1
export const tyreCurve = (s) => Math.sin(TY.shape * Math.atan(TBF * s)), rearCurve = (s) => Math.sin(TY.shapeR * Math.atan(TBR * s));
// grip left at a surface temperature: full near 100 C, a few percent down when cold or overheated
export const tempGrip = (t) => { const d = (t - TY.optTemp) / TY.tempWidth, l = 0.22 * d * d; return 1 - l / (1 + l / 0.11); };
// grip left as the tread goes: a slow fade, then a steeper drop over the last fifth
export const wearGrip = (w) => 1 - 0.07 * w - Math.max(0, w - 0.8) * 0.3;
export const ICE_KW = (rpm) => { const r = clamp(rpm, 3000, P.ice.limit), hi = r > 12000 ? 1 - 0.00008 * (r - 12000) : 1; return (P.fuelFlow(r) / 3.6) * P.ice.efficiency * hi; };
export const WHEEL_RPM_PER_KMH = 60 / (3.6 * 2 * Math.PI * P.wheelRadius);
export const gearRatio = (g) => P.rpmPerKmh[g] / WHEEL_RPM_PER_KMH;

const sp_ = (c) => Math.hypot(c.u, c.v);
const LOOSE = 0.6, KIND = 0.55; // grip below which ground counts as loose, and how much of what it lacks slide control gives back while part of the car is still on the road: a wheel over the line must not throw somebody who drives with help
const FIRMER = 0.12; // how much more the front brake on the road may do than the one on the grass, of its full force
// A person's car in Fun Mode forgives: more grip everywhere, loose ground that never grabs, and little harm from a knock or a broken wing. Engine, wings and brakes are those of the normal car.
// Measured with a beginner on keys who brakes late and enters bends too fast, over two laps: about 12 spins with the normal car, 1 with this one.
const EASY = { grip: 1.35, hurt: 0.3 };
export class Car {
  constructor(track, opts = {}) {
    this.track = this.main = track; this.wing = track.wing || [1, 1]; this.lane = null; this.compound = 'S'; this.tow = 0; this.limiter = false; this.assists = { tc: 1, abs: 1, autoGears: true, steer: 1, autoAero: true, ...opts.assists }; this.deployMap = opts.deployMap || null; this.quali = !!opts.quali; /* qualifying's electric rules, and every lap starts on a full battery, as after a lap spent charging */ this.overtakeOn = false; /* Overtake Mode: set by the race */ this.easy = false; /* set by the race as well */
    this.w = [0, 1, 2, 3].map((i) => ({ front: i < 2, left: i % 2 === 0, x: i < 2 ? P.wheelbase * (1 - P.frontWeight) : -P.wheelbase * P.frontWeight, y: (i % 2 === 0 ? 1 : -1) * (i < 2 ? P.trackFront : P.trackRear) / 2, om: 0, rot: 0, steer: 0, Fz: 1900, temp: 90, core: 88, wear: 0, kappa: 0, alpha: 0, slip: 0, Fx: 0, Fy: 0, surf: SURFACE.asphalt, brakeT: 400, bump: 0 }));
    this.loc = {}; this.fuel = opts.fuel ?? P.fuel; this.bias = P.brake.bias; this.reset(0, 0, 0);
  }
  // energy into the battery, unless it is full or the lap's allowance is used up. Returns whether it went in
  recharge(kw, dt) {
    if (this.soc >= P.ers.store || this.harvested >= lapRecharge(this.main, { quali: this.quali, overtake: this.overtakeOn })) return false;
    const mj = (kw * dt) / 1000; this.soc = Math.min(P.ers.store, this.soc + mj); this.harvested += mj; this.ersKw = -kw; return true;
  }
  repair() {
    this.damage = 0;
    this.parts = { front: 0, rear: 0, left: 0, right: 0 }; this.wingHits = [0, 0]; // left and right end of the front wing, only for the damage picture
  }
  impact(x, y, severity) {
    if (this.armor || severity <= 0) return; if (this.easy) severity *= EASY.hurt;
    const key = x > 1.85 ? 'front' : x < -1.75 ? 'rear' : y > 0 ? 'left' : 'right';
    const factor = key === 'front' ? 2.25 : key === 'rear' ? 1.65 : 1.35;
    this.parts[key] = Math.min(1, this.parts[key] + factor * severity); if (key === 'front') this.wingHits[y > 0 ? 0 : 1] += factor * severity;
    this.damage = Math.min(1, this.damage + severity);
  }
  reset(s, d = 0, v = 0) {
    this.repair();
    this.track = this.main; this.tow = 0; this.limiter = false;
    const p = this.track.posAt(s, d); Object.assign(this, { x: p.x, y: p.y, z: p.z, hd: p.hd, u: v, v: 0, r: 0, ax: 0, ay: 0, axS: 0, ayS: 0, gear: v > 5 ? 1 : 1, shiftT: 0, sinceShift: 1, rpm: P.ice.idle, soc: P.ers.store, harvested: 0, deployed: 0, ersKw: 0, aero: 0, aeroWant: false, aeroOpen: false, turning: 0, steer: 0, thr: 0, brk: 0, tcCut: 0, launched: v > 14, odo: 0, t: 0, hit: 0, hitSide: 0, overtake: false, tick: 0, pushS: 0, holdS: 0, onTrack: true, wrecked: false });
    for (const w of this.w) { w.om = v / P.wheelRadius; w.kappa = w.alpha = w.slip = 0; w.abs = 1; }
    this.track.locate(this.x, this.y, p.i, this.loc); if (v > 5) while (this.gear < 8 && (v * 3.6) * P.rpmPerKmh[this.gear] > 11000) this.gear++;
  }
  // into the pit lane when the car drives through its entrance, back to the track at its exit
  changeRoad() {
    const p = this.lane; if (!p) return; const L = this.loc;
    if (this.track === this.main) { const s = L.s; if ((p.onRight ? L.d > -this.main.wr[L.i] : L.d < this.main.wl[L.i]) || s < p.ms[p.enter] - 5 || s > p.ms[p.enter] + 60) return; const i = p.nearest(this.x, this.y), q = p.locate(this.x, this.y, i, {}); if (q.s < p.enter || q.s > p.enter + 40 || q.d > q.wl || q.d < -q.wr) return; this.track = p; p.locate(this.x, this.y, i, L); this.pitted = true; }
    else if (L.s > p.leave) { this.track = this.main; this.main.locate(this.x, this.y, -1, L); }
  }
  get inPit() { return this.track !== this.main; }
  get lapS() { return this.inPit ? this.lane.lapS(this.loc) : this.loc.s; }
  get speed() { return Math.hypot(this.u, this.v); }
  get kmh() { return this.speed * 3.6; }
  get mass() { return P.mass + this.fuel; }
  get bite() { return (this.gripScale || 1) * (this.easy ? EASY.grip : 1) * (this.main.hold ?? 1); } // what power-ups, an easy car and the circuit make of the tyres' grip
  // steering lock that just reaches the front tyres' best angle at this speed; keyboards and pads steer within it
  steerLimit() {
    const v = Math.max(this.u, 4), A = P.aero.corner, m = this.mass, ay = TY.mu * (G + (0.5 * P.aero.rho * A.cla * this.wing[0] * v * v) / m); const k = Math.min((this.bite * ay + G * Math.abs(this.loc.bank || 0)) / (v * v), 0.085);
    return Math.min(P.steerMax, P.wheelbase * k + TY.peakAngleF * 0.92 + Math.max(0, Math.abs(this.v / v) - 0.03)); // and more when catching a slide
  }
  // c: { steer -1..1 (left positive), throttle 0..1, brake 0..1, up, down, aero, overtake, deploy }
  update(dt, c) { this.acc = (this.acc || 0) + dt; this.controls(c); let n = 0; while (this.acc >= DT && n++ < 100) { this.acc -= DT; this.step(DT); } if (n >= 100) this.acc = 0; }
  controls(c) {
    this.in = c; const a = this.assists;
    if (c.up && !a.autoGears) this.shift(1); if (c.down && !a.autoGears) this.shift(-1); c.up = c.down = false;
  }
  shift(dir) {
    const g = this.gear + dir; if (g < 1 || g > 8 || this.shiftT > 0) return; if (dir < 0 && this.u * 3.6 * P.rpmPerKmh[g] > P.ice.limit) return;
    this.gear = g; this.shiftT = P.shiftTime; this.sinceShift = 0;
  }
  step(dt) {
    const c = this.in, T = this.track; this.rubber = COMPOUNDS[this.compound].grip; const wearRate = COMPOUNDS[this.compound].wear * (this.wearScale ?? 1), L = this.loc, m = this.mass, W = this.w, a = this.assists; this.t += dt; this.tick++; this.sinceShift += dt; this.hit *= 1 - 3 * dt;
    if (this.tick % 4 === 1) { const s0 = L.s; T.locate(this.x, this.y, L.i, L); if (T === this.main && s0 > T.length * 0.9 && L.s < T.length * 0.1) { this.harvested = this.deployed = 0; /* a new lap, a new recharge allowance */ if (this.quali) this.soc = P.ers.store; } if (this.lane && this.tick % 16 === 1) { this.changeRoad(); if (this.track !== T) return; } this.senseWheels(); this.autoSystems(0.004); }
    const u = this.u, v = this.v, r = this.r, sp = Math.hypot(u, v), kmh = Math.abs(u) * 3.6, off = this.wrecked ? 0 : 1;
    // pedals and steering have a little physical travel time
    this.thr += clamp((c.throttle * off) - this.thr, -dt * 12, dt * 9); this.brk += clamp(c.brake - this.brk, -dt * 14, dt * 11);
    const lock = (a.steer && a.steer < 3) || c.keys ? this.steerLimit() : P.steerMax; let want = clamp(c.steer, -1, 1) * lock;
    if (a.steer && u > 8) { const ar = Math.atan((v + r * W[2].x) / u), over = Math.abs(ar) - TY.peakAngleR * (a.steer === 3 ? 1.12 : 0.85); if (over > 0) { const help = Math.sign(ar) * over * (a.steer > 1 ? 1.9 : 1.4), both = a.steer < 3 && want * ar > 0; want = clamp(both ? Math.sign(ar) * Math.max(Math.abs(want), Math.abs(help)) : want + help, -P.steerMax, P.steerMax); } } /* assisted hands catch a slide. Half a catch is worse than none: it gives the front tyres back the grip that turns the car round. Who already steers against the slide gets no more on top, which would throw the car the other way */ this.steer += clamp(want - this.steer, -dt * 1.9, dt * 1.9);
    // ---- aero: Corner Mode to Straight Mode and back
    const open = this.aeroOpen ? 1 : 0; this.aero += clamp(open - this.aero, -dt / P.aero.moveTime * 2.2, dt / P.aero.moveTime);
    const A = P.aero, q = 0.5 * A.rho * sp * sp, e = this.aero, hurt = this.easy ? EASY.hurt : 1, pods = hurt * (this.parts.left + this.parts.right), dm = 1 - 0.11 * pods, yaw = Math.abs(v) / Math.max(sp, 8), yawLoss = 1 - Math.min(0.65, 2.2 * yaw * yaw); // a sliding car loses its downforce, the rear end first
    const down = q * this.wing[0] * (A.corner.cla + (A.straight.cla - A.corner.cla) * e) * dm * yawLoss * (1 - 0.1 * this.tow), drag = q * this.wing[1] * (1 - 0.3 * this.tow) * ((A.corner.cda + (A.straight.cda - A.corner.cda) * e) * (1 + 0.12 * hurt * this.damage + 0.22 * pods) + 0.9 * (v / Math.max(sp, 8)) ** 2), fs = (A.frontShare + (A.frontShareStraight - A.frontShare) * e) + Math.min(0.05, 0.22 * Math.max(0, yaw - 0.06));
    // ---- loads: weight, downforce, crests and dips, load transfer
    this.axS += (this.ax - this.axS) * dt * 28; this.ayS += (this.ay - this.ayS) * dt * 28;
    const cosd = Math.cos(this.hd) * L.tx + Math.sin(this.hd) * L.ty, vs = u * cosd, tilt = Math.atan(L.bank || 0), level = Math.cos(tilt), toLeft = this.ayS * cosd + this.axS * (L.tx * Math.sin(this.hd) - L.ty * Math.cos(this.hd)), wt = m * Math.max(1.5, G * level + L.kz * vs * vs - toLeft * Math.sin(tilt)), /* turning on a banked road presses the car into it */ hL = P.cgHeight / P.wheelbase, lo = m * this.axS * hL;
    const fa = wt * P.frontWeight + down * fs * (1 - 0.91 * hurt * this.parts.front) - lo, ra = wt * (1 - P.frontWeight) + down * (1 - fs) * (1 - 0.77 * hurt * this.parts.rear) + lo, leanS = (this.ayS + G * (L.bank || 0) * cosd) * level, lf = (m * leanS * P.cgHeight * P.rollFront) / P.trackFront, lr = (m * leanS * P.cgHeight * (1 - P.rollFront)) / P.trackRear;
    W[0].Fz = fa / 2 - lf; W[1].Fz = fa / 2 + lf; W[2].Fz = ra / 2 - lr; W[3].Fz = ra / 2 + lr;
    // ---- power
    const gr = gearRatio(this.gear), omR = (W[2].om + W[3].om) / 2, shaft = omR * gr * 9.549; let drive = 0; const spinning = Math.max(P.ice.idle, shaft);
    const launch = P.ice.idle + this.thr * 5200; this.rpm += ((shaft > launch ? shaft : Math.max(launch, P.ice.idle)) - this.rpm) * Math.min(1, dt * 60); this.ersKw = 0;
    const ease = a.tc ? clamp(1.5 - Math.max(W[2].slip, W[3].slip), 0.1, 1) : clamp(2 - Math.max(W[2].slip, W[3].slip), 0.35, 1); /* engine braking and recovery ease off when the rear tyres slide */ const tq = (kw, rpm) => (kw * 9549) / Math.max(rpm, 2500); // Nm at the crank
    if (this.shiftT > 0) this.shiftT -= dt;
    else if (shaft > P.ice.limit) drive = -60;
    else {
      const ice = ICE_KW(this.rpm); drive = this.thr * Math.min(tq(ice, this.rpm), 420) - ease * (1 - this.thr) * (25 + spinning * 0.004) * clamp(omR / 12, 0, 1); /* the clutch opens as the car stops, so the engine can't push it backwards */ if (this.limiter && u > this.limiter) drive = Math.min(drive, (this.limiter - u) * 150);
      if (kmh > P.ers.minSpeedFromStart) this.launched = true;
      const full = this.thr > 0.97 && this.brk < 0.02 && !this.inPit; let k = 0; const ov = c.overtake, rule = { quali: this.quali, overtake: this.overtakeOn }, cap = Math.min(ersMost(this.main, L.s, kmh, rule), (P.ers.torque * spinning) / 9549);
      if (this.launched && this.soc > 0.01 && this.thr > 0.3 && !this.inPit) { const plan = this.deployMap ? this.deployMap[L.i] : 1; k = ov ? 1 : full ? plan : Math.max(0, plan) * this.thr; }
      // part throttle: the engine answers the pedal first, and what it can make beyond that charges the battery. The torque at the wheels stays what the pedal asked for
      const part = this.launched && !ov && !full && this.thr > 0.05 && this.brk < 0.02 && kmh > 60 && !this.inPit && !this.limiter; if (part) { const top = Math.min(tq(ice, this.rpm), 420), ask = drive + (k > 0 ? tq(k * cap * (1 - this.tcCut), spinning) : 0), spare = ((top - ask) * Math.max(spinning, 2500)) / 9549; k = 0;
        if (spare < 0) { const kw = Math.min(-spare, cap); drive = top + tq(kw, spinning); this.soc = Math.max(0, this.soc - kw * dt / 1000); this.deployed += kw * dt / 1000; this.ersKw = kw; }
        else { drive = ask; const kw = Math.min(spare, P.ers.partLoad) * 0.95; this.recharge(kw, dt); } }
      if (part); else if (full && k < 0) { const kw = -k * P.ers.power; if (this.recharge(kw, dt)) drive -= tq(kw, spinning); }
      else if (k > 0) { const kw = k * cap * (1 - this.tcCut); drive += tq(kw, spinning); this.soc = Math.max(0, this.soc - kw * dt / 1000); this.deployed += kw * dt / 1000; this.ersKw = kw; }
      else if (this.thr < 0.05 && this.brk < 0.05 && kmh > 60) { const kw = P.ers.offThrottle * ease; if (this.recharge(kw, dt)) drive -= tq(kw, spinning); }
    }
    if (drive > 0) drive *= (1 - this.tcCut) * (1 - 0.62 * (this.holdS || 0)); const Tw = (drive * gr * (drive > 0 ? P.driveline : 1)) / 2;
    // ---- brakes, with hybrid recovery on the rear axle
    const hold = this.thr < 0.02 && Math.abs(u) < 1.2 ? 0.12 : 0; /* standing on a slope: the brakes hold the car until the throttle is pressed */ const BF = Math.max(this.brk, hold) * P.brake.maxForce * P.wheelRadius, bt = [BF * this.bias / 2, BF * this.bias / 2, BF * (1 - this.bias) / 2, BF * (1 - this.bias) / 2]; const spread = clamp(60 * (W[2].om - W[3].om), -1, 1) * (70 + 0.3 * Math.abs(Tw)); // limited-slip differential
    if (this.brk > 0.03 && kmh > 25) { const kw = Math.min(P.ers.power, (bt[2] * W[2].om * W[2].abs + bt[3] * W[3].om * W[3].abs) / 1000) * 0.95; if (kw > 0) this.recharge(kw, dt); }
    // ---- tyres
    let Fx = 0, Fy = 0, Mz = 0, rollR = 0; const cs = Math.cos(this.steer), sn = Math.sin(this.steer), R = P.wheelRadius, kind = a.steer && (this.onTrack || this.easy), bite = this.bite;
    for (let i = 0; i < 4; i++) {
      const w = W[i], S = w.surf, st = w.front; w.steer = st ? this.steer : 0; const vx0 = u - r * w.y, vy0 = v + r * w.x, vx = st ? vx0 * cs + vy0 * sn : vx0, vy = st ? -vx0 * sn + vy0 * cs : vy0;
      const Fz = Math.max(0, w.Fz * (1 + w.bump)), den = Math.max(Math.abs(vx), 3), kap = (w.om * R - vx) / den, tal = -vy / den, pa = st ? TY.peakAngleF : TY.peakAngleR; // sideways slip as a tangent
      const ls = 1 - TY.loadSens * (Fz / TY.refLoad - 1), grip = ls * (kind && S.mu < LOOSE ? S.mu + (1 - S.mu) * KIND : S.mu) * (this.main.wet ? S.wet : 1) * tempGrip(w.temp) * wearGrip(0.6 * w.wear + 0.1 * (W[0].wear + W[1].wear + W[2].wear + W[3].wear)) * this.rubber * (st ? 1 : TY.rearGrip) * bite;
      const sx = kap / TY.peakSlip, sy = Math.atan(tal) / pa, s = Math.hypot(sx, sy) + 1e-6, f = (st ? tyreCurve(s) : rearCurve(s)) * grip * Fz, sec = (f * TY.muLong) / (s * TY.peakSlip); let fx = (f * TY.muLong * sx) / s; const fy = (f * TY.mu * sy) / s;
      // wheel spin, solved implicitly so it stays stable at any speed
      const I = st ? P.wheelInertiaF : P.wheelInertiaR + 0.5 * P.engineInertia * gr * gr, gain = (sec * R) / den, I2 = I + dt * gain * R; let TQ = st ? 0 : Tw + (i === 2 ? -spread : spread);
      let om = w.om + (dt * (TQ - fx * R)) / I2; const bk = (bt[i] * w.abs * dt) / I2; om = Math.abs(om) <= bk ? 0 : om - Math.sign(om) * bk; const lim = f * TY.muLong + 1; fx = clamp(fx + gain * (om - w.om), -lim, lim); w.om = om; w.rot += om * dt;
      // rolling resistance and soft ground, fading to zero at a standstill
      const rr = (TY.rolling + S.drag * Math.min(1.4, 0.5 + sp / 40)) * Fz * clamp(vx / 2, -1, 1); w.kappa = kap; w.alpha = Math.atan(tal); w.slip = s; w.Fx = fx; w.Fy = fy; const lx = fx - rr, X = st ? lx * cs - fy * sn : lx, Y = st ? lx * sn + fy * cs : fy;
      Fx += X; Fy += Y; Mz += w.x * Y - w.y * X; rollR += rr;
      // heat from sliding and flexing, cooling to air and road
      const pw0 = (Math.abs(fx * (w.om * R - vx)) + Math.abs(fy * vy)) / 1000, pw = pw0 / (1 + pw0 / TY.heatMax), over = Math.max(0, w.temp - 112); /* a melting surface smears instead of gripping, so a long slide settles at a temperature and never runs away */ w.temp += dt * (pw * TY.heat * (S.drag > 0.05 ? 0.3 : 1) + (w.core - w.temp) * 0.55 - (w.temp - 32) * (0.015 + sp * 0.0017) - over * over * 0.012); w.core += dt * ((w.temp - w.core) * 0.05 + Fz * sp * 0.0000022 - (w.core - 30) * 0.0035); w.wear = Math.min(1, w.wear + dt * pw * TY.wearRate * wearRate * (1 + over * 0.015)); w.temp = clamp(w.temp, 20, 220);
      w.brakeT += dt * ((bt[i] * w.abs * Math.abs(om)) / 1000 * 1.15 - (w.brakeT - 60) * (0.012 + sp * 0.0011));
    }
    // ---- body
    const along = G * L.slope * m, hx = Math.cos(this.hd), hy = Math.sin(this.hd), sx = L.tx * hx + L.ty * hy, sy = -L.tx * hy + L.ty * hx; Fx -= along * sx; Fy -= along * sy; if (L.bank) { const fall = G * L.bank * m; Fy = Fy / level - fall * sx; Fx += fall * sy; } /* a banked road carries part of the turn: x and y are measured on the map, so sideways tyre force counts for a little more */ const dv = drag / Math.max(sp, 0.1); Fx -= dv * u; Fy -= dv * v;
    if (this.push || this.hold || this.pushS || this.holdS) { // power-ups: a shove or a drag through the centre of the car, so it never upsets the tyres
      this.pushS = (this.pushS || 0) + clamp((this.push || 0) - (this.pushS || 0), -dt * 14, dt * 14); this.holdS = (this.holdS || 0) + clamp((this.hold || 0) - (this.holdS || 0), -dt * 1.6, dt * 2.4);
      Fx += m * this.pushS * this.thr * (this.brk < 0.02 ? 1 : 0) * clamp(1.35 - Math.abs(this.ayS) / 14, 0, 1) * clamp(((this.pushTop || 100) - u) / 32, 0, 1) - m * 5.5 * this.holdS * clamp((u - (this.holdTo || 40)) / 14, 0, 1);
    }
    const ax = Fx / m, ay = Fy / m; this.ax = ax; this.ay = ay; this.u += dt * (ax + v * r); this.v += dt * (ay - u * r); this.r += (dt * (Mz - Math.sign(r) * Math.min(Math.abs(r) * 900, 40) - r * sp * 34)) / P.yawInertia;
    this.x += dt * (this.u * hx - this.v * hy); this.y += dt * (this.u * hy + this.v * hx); this.hd += dt * this.r; this.z = L.z; this.odo += sp * dt; this.fuel = Math.max(0, this.fuel - dt * this.thr * 0.0194);
    if (this.tick % 4 === 0) this.contact();
  }
  senseWheels() { // what each tyre is standing on
    const L = this.loc, c = Math.cos(this.hd), s = Math.sin(this.hd); let out = 0;
    for (const w of this.w) { const wx = c * w.x - s * w.y, wy = s * w.x + c * w.y, d = L.d - wx * L.ty + wy * L.tx; w.surf = this.track.surfaceAt(this.x + wx, this.y + wy, d, L); w.d = d; if (d > L.wl + 0.15 || d < -L.wr - 0.15) out++; const rough = w.surf.rough; w.bump = rough ? rough * 0.5 * Math.sin(this.odo * 4.2 + w.x * 4 + w.y) * Math.min(1, this.speed / 15) : 0; }
    this.onTrack = out < 4; this.wheelsOff = out;
  }
  autoSystems(dt) { // gearbox, wings, traction control and ABS
    const c = this.in, a = this.assists, W = this.w, u = this.u, kmh = u * 3.6;
    if (a.autoGears && this.shiftT <= 0 && this.sinceShift > 0.09) { const rp = kmh * P.rpmPerKmh[this.gear]; if (rp > P.shiftUp && this.gear < 8 && this.thr > 0.2 && W[2].slip < 2.2) this.shift(1); else if (this.gear > 1 && kmh * P.rpmPerKmh[this.gear - 1] < (this.brk > 0.1 ? 11300 : 10300)) this.shift(-1); }
    const zone = this.inModeZone(); this.aeroOpen = (a.autoAero ? zone && this.flatOut(dt) : c.aero && zone) && this.brk < 0.05 && u > 20; this.modeZone = zone;
    if (a.tc) { const s = Math.max(W[2].slip * Math.sign(Math.max(0, W[2].kappa)), W[3].slip * Math.sign(Math.max(0, W[3].kappa))), high = a.tc === 2, tgt = high ? 0.8 : 1.35; this.tcCut = clamp(this.tcCut + dt * (s > tgt ? (s - tgt) * (high ? 42 : 10) : high ? -3.2 : -8), 0, high ? 0.97 : 0.6); } else this.tcCut = 0; // Low only softens wheelspin, so the throttle can still turn the car round
    for (const w of W) { if (!a.abs) { w.abs = 1; continue; }  const s = w.kappa < 0 ? w.slip : 0; w.abs = clamp(w.abs + dt * (s > 1.0 ? -(s - 1.0) * 60 : 7), 0.02, 1); }
    // one side on grass or gravel: ABS eases the brakes on the other side too, or the side that bites would yank the car round
    if (a.abs) for (const [l, r] of [[W[0], W[1]], [W[2], W[3]]]) { if (l.surf.mu === r.surf.mu) continue; const [soft, firm] = l.surf.mu < r.surf.mu ? [l, r] : [r, l]; if (soft.surf.mu < LOOSE) firm.abs = Math.min(firm.abs, soft.abs + (firm.front ? FIRMER : 0)); }
  }
  // Automatic Straight Mode goes by the bend of the road, not by the steering: a nudge back to the racing line pulls just as hard for a moment, and must not cost the straight. Only a turn that lasts counts as a bend of its own.
  flatOut(dt) {
    const A = P.aero, R = this.track.rl; this.turning = Math.abs(this.ay) > A.shutAt ? (this.turning || 0) + dt : 0;
    return this.thr > (this.aeroOpen ? 0.5 : 0.9) && (!R || Math.abs(R.k[this.loc.i]) * this.u * this.u < A.shutAt) && this.turning < A.nudge;
  }
  inModeZone() { const s = this.loc.s; for (const [a, b] of this.track.modes) if (a <= b ? s >= a && s <= b : s >= a || s <= b) return true; return false; }
  contact() { // barriers push back, scrape and break things; they never help
    const c = Math.cos(this.hd), s = Math.sin(this.hd), o = (this._w ||= {}), hw = P.width / 2;
    if (this.inPit) this.track.hint = this.loc.i;
    for (let i = 0; i < 4; i++) {
      const lx = i < 2 ? P.noseX : P.tailX, ly = i % 2 ? -hw : hw, rx = c * lx - s * ly, ry = s * lx + c * ly; this.track.wall(this.x + rx, this.y + ry, o, this.loc); if (o.d >= 0) continue;
      const pen = Math.min(0.6, -o.d); this.x += o.nx * pen; this.y += o.ny * pen;
      const vx = this.u * c - this.v * s - this.r * ry, vy = this.u * s + this.v * c + this.r * rx, vn = vx * o.nx + vy * o.ny; if (vn >= 0) continue;
      const m = this.mass, rn = rx * o.ny - ry * o.nx, jn = (-(1 + 0.12) * vn) / (1 / m + (rn * rn) / P.yawInertia), tx = -o.ny, ty = o.nx, vt = vx * tx + vy * ty, rt = rx * ty - ry * tx, jt = clamp(-vt / (1 / m + (rt * rt) / P.yawInertia), -0.55 * jn, 0.55 * jn), ix = jn * o.nx + jt * tx, iy = jn * o.ny + jt * ty;
      this.u += (ix * c + iy * s) / m; this.v += (-ix * s + iy * c) / m; this.r += (rx * iy - ry * ix) / P.yawInertia;
      this.hit = Math.max(this.hit, -vn); this.hitSide = ly; this.impact(Math.abs(c * o.nx + s * o.ny) < 0.28 ? 0 : lx, ly, Math.max(0, -vn - 1.2) * 0.045 + (sp_(this) > 8 ? 0.0004 : 0)); if (-vn > 17 || this.damage >= 1) this.wrecked = true;
    }
  }
}
