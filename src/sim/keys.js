// Turns on/off keys into steering and pedal positions the way quick hands and feet would. Pure, so tests can use it.
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export class KeyPedals {
  constructor() { this.steer = 0; this.throttle = 0; this.brake = 0; }
  update(dt, k, kmh) { // k: { left, right, gas, brake }
    const t = (k.left ? 1 : 0) - (k.right ? 1 : 0), f = clamp(kmh / 300, 0, 1), on = 3.4 - 1.7 * f, back = 5.5; // calmer hands at speed
    const turning = t !== 0, rate = turning ? (this.steer * t < 0 ? back + on : on) : back; this.steer += clamp(t - this.steer, -rate * dt, rate * dt);
    this.throttle += clamp((k.gas ? 1 : 0) - this.throttle, -8 * dt, 4.5 * dt); this.brake += clamp((k.brake ? 1 : 0) - this.brake, -10 * dt, 7 * dt); return this;
  }
}
