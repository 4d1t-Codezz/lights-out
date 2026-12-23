// Turns on/off keys into steering and pedal positions the way quick hands and feet would. Pure, so tests can use it.
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const SOFT = 0.45; // at 300 km/h the first touch of a key turns the wheel this much less, so a tap only nudges the car; holding it still gives full lock
export class KeyPedals {
  constructor() { this.steer = 0; this.hand = 0; this.throttle = 0; this.brake = 0; }
  update(dt, k, kmh, slip = 0) { // k: { left, right, gas, brake }; slip: how far the driven wheels are past their best grip. A key can't be half pressed, so the foot eases off by itself when they spin
    const t = (k.left ? 1 : 0) - (k.right ? 1 : 0), f = clamp(kmh / 300, 0, 1), on = 3.4 - 1.7 * f, back = 5.5; // calmer hands at speed
    const turning = t !== 0, rate = turning ? (this.hand * t < 0 ? back + on : on) : back; this.hand += clamp(t - this.hand, -rate * dt, rate * dt); this.steer = this.hand * (1 - SOFT * f * (1 - Math.abs(this.hand)));
    this.throttle += clamp((k.gas ? clamp(1 - (slip - 0.85) * 1.1, 0.15, 1) : 0) - this.throttle, -8 * dt, 4.5 * dt); this.brake += clamp((k.brake ? 1 : 0) - this.brake, -10 * dt, 7 * dt); return this;
  }
}
