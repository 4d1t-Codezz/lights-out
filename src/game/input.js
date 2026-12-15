// Keyboard, gamepad and wheel. Produces one control state for the car plus named button presses.
import { KeyPedals } from '../sim/keys.js';

const HOLD = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'brake', KeyS: 'brake', ShiftLeft: 'overtake', ShiftRight: 'overtake' };
const TAP = { KeyE: 'up', KeyQ: 'down', Space: 'aero', KeyR: 'reset', KeyC: 'camera', KeyT: 'time', KeyH: 'hud', Escape: 'menu', Digit1: 'tc', Digit2: 'abs', Digit3: 'autoGears', Digit4: 'line', Digit5: 'steer', Digit6: 'autoAero' };
const PAD = { 2: 'aero', 3: 'camera', 4: 'down', 5: 'up', 8: 'reset', 9: 'menu' }; // X, Y, LB, RB, Back, Start. A is held for overtake.
const deadzone = (v, d) => (Math.abs(v) < d ? 0 : (v - Math.sign(v) * d) / (1 - d));

export class Input {
  constructor() {
    this.k = {}; this.pedals = new KeyPedals(); this.taps = []; this.prev = []; this.device = 'keyboard'; this.locked = false;
    this.out = { steer: 0, throttle: 0, brake: 0, up: false, down: false, aero: false, overtake: false };
    addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return; const a = HOLD[e.code], t = TAP[e.code]; if (!a && !t) return;
      if (this.locked) return; // the menu handles its own keys
      e.preventDefault(); if (a) { this.k[a] = true; this.device = 'keyboard'; } if (t && !e.repeat) this.taps.push(t);
    });
    addEventListener('keyup', (e) => { const a = HOLD[e.code]; if (a) this.k[a] = false; });
    const clear = () => { this.k = {}; }; addEventListener('blur', clear); document.addEventListener('visibilitychange', clear);
  }
  pad() { let best = null; for (const p of navigator.getGamepads?.() || []) if (p?.connected && (!best || p.mapping === 'standard')) best = p; return best; }
  update(dt, kmh) {
    const o = this.out, p = this.pad(), K = this.pedals.update(dt, this.k, kmh); let steer = K.steer, gas = K.throttle, brake = K.brake, boost = !!this.k.overtake;
    if (p) {
      const std = p.mapping === 'standard'; let s, g, b;
      if (std) { const x = deadzone(p.axes[0] || 0, 0.06); s = -Math.sign(x) * Math.abs(x) ** 1.4; g = p.buttons[7]?.value || 0; b = p.buttons[6]?.value || 0; boost ||= !!p.buttons[0]?.pressed; }
      else { const ped = (v) => (v == null || v === 0 ? 0 : (1 - v) / 2); s = -(p.axes[0] || 0); g = ped(p.axes[2]); b = ped(p.axes[5] ?? p.axes[1]); } // common wheel layout: pedals rest at +1
      if (Math.abs(s) > 0.1 || g > 0.1 || b > 0.1) this.device = std ? 'gamepad' : 'wheel';
      if (this.device !== 'keyboard') { steer = s; gas = g; brake = b; }
      p.buttons.forEach((q, i) => { if (q.pressed && !this.prev[i] && std && PAD[i]) this.taps.push(PAD[i]); this.prev[i] = q.pressed; });
    }
    o.steer = steer; o.throttle = gas; o.brake = brake; o.overtake = boost; return o;
  }
  take() { const t = this.taps; this.taps = []; return t; }
  release() { this.k = {}; this.taps = []; }
}
