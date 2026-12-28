// Keyboard, gamepad and wheel. Produces one control state for the car, named button presses, and menu moves; sends rumble back.
import { KeyPedals } from '../sim/keys.js';

const HOLD = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'brake', KeyS: 'brake', ShiftLeft: 'overtake', ShiftRight: 'overtake', KeyB: 'back' };
const TAP = { KeyE: 'up', KeyQ: 'down', Space: 'aero', KeyR: 'reset', KeyC: 'camera', KeyV: 'rear', KeyT: 'time', KeyH: 'hud', KeyM: 'mute', KeyP: 'pit', KeyN: 'tyre', Escape: 'menu', Digit1: 'tc', Digit2: 'abs', Digit3: 'autoGears', Digit4: 'line', Digit5: 'steer', Digit6: 'autoAero', KeyF: 'use', Digit7: 'say0', Digit8: 'say1', Digit9: 'say2', Digit0: 'say3', KeyJ: 'songBack', KeyK: 'songPlay', KeyL: 'songNext' };
// X, Y, LB, RB, Back, Start, the two stick clicks, D-pad down, D-pad left, D-pad right, D-pad up. A is held for overtake, B to look back.
const PAD = { 0: 'overtake', 1: 'back', 2: 'aero', 3: 'camera', 4: 'down', 5: 'up', 8: 'reset', 9: 'menu', 10: 'use', 11: 'mute', 12: 'hud', 13: 'pit', 14: 'rear', 15: 'tyre' };
const NAV = { 12: 'up', 13: 'down', 14: 'left', 15: 'right', 0: 'ok', 1: 'back', 4: 'prev', 5: 'next', 9: 'start' };
const deadzone = (v, d) => (Math.abs(v) < d ? 0 : (v - Math.sign(v) * d) / (1 - d)), clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const tidy = (id) => id.replace(/\s*\((?:STANDARD GAMEPAD|Vendor).*$/i, '').trim() || 'Controller';

const defaults = { keys: { ...HOLD, ...TAP }, pad: PAD };
const storage = 'lights-out-controls-v1';
export class Input {
  resetBindings(device) {
    this.bindings[device] = structuredClone(defaults[device]);
    this.saveBindings();
  }
  saveBindings() {
    try { localStorage.setItem(storage, JSON.stringify(this.bindings)); } catch { /* private mode */ }
  }
  swap(device, old, next) {
    const map = this.bindings[device], other = map[next];
    if (device === 'pad' && !other) return;
    map[next] = map[old];
    if (other) map[old] = other;
    else if (old !== next) delete map[old];
    this.saveBindings();
  }
  button(action) { return Object.keys(this.bindings.pad).find(k => this.bindings.pad[k] === action); }
  key(action) { return Object.keys(this.bindings.keys).find(k => this.bindings.keys[k] === action); }

  constructor() {
    this.bindings = structuredClone(defaults);
    try {
      const saved = JSON.parse(localStorage.getItem(storage));
      if (saved && ['keys','pad'].every(k => Object.values(saved[k]).sort().join() === Object.values(defaults[k]).sort().join()))
        this.bindings = saved;
    } catch { /* use defaults */ }
    this.k = {}; this.pedals = new KeyPedals(); this.taps = []; this.navs = []; this.prev = {}; this.seen = new Map(); this.device = 'keyboard'; this.locked = false; this.lookBack = false; this.onPad = null; this.rumbleOn = true; this.rT = 0; this.active = null; this.navT = 0; this.navDir = null; this.calib = null;
    try { this.wheels = JSON.parse(localStorage.getItem('lights-out-wheels') || '{}'); } catch { this.wheels = {}; }
    this.out = { steer: 0, throttle: 0, brake: 0, up: false, down: false, aero: false, overtake: false };
    addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return; const action = this.bindings.keys[e.code], a = Object.values(HOLD).includes(action) && action, t = !a && action; if (!a && !t) return;
      if (this.locked) return; // the menu handles its own keys
      e.preventDefault(); if (a) { this.k[a] = true; this.device = 'keyboard'; } if (t && !e.repeat) { this.taps.push(t); this.device = 'keyboard'; }
    });
    addEventListener('keyup', (e) => { if (e.key === 'Meta') this.k = {}; /* a Mac never reports keys let go while Cmd is down, which would leave the throttle stuck */ const a = this.bindings.keys[e.code]; if (a) this.k[a] = false; });
    addEventListener('gamepadconnected', (e) => { this.seen.set(e.gamepad.index, performance.now()); this.onPad?.(true, this.nameOf(e.gamepad), e.gamepad.mapping !== 'standard' && !this.wheels[e.gamepad.id]); });
    addEventListener('gamepaddisconnected', (e) => { this.seen.delete(e.gamepad.index); delete this.prev[e.gamepad.index]; if (this.active === e.gamepad.index) { this.active = null; if (this.device !== 'keyboard') { this.device = 'keyboard'; this.onPad?.(false, this.nameOf(e.gamepad)); } } });
    const clear = () => { this.k = {}; }; addEventListener('blur', clear); document.addEventListener('visibilitychange', clear);
  }
  nameOf(p) { return /xbox|xinput|045e/i.test(p.id) ? 'Xbox controller' : /dualsense|054c.*0ce6/i.test(p.id) ? 'DualSense controller' : /dualshock|wireless controller|054c/i.test(p.id) ? 'PlayStation controller' : tidy(p.id); }
  // The pad that was touched last. Windows can list one controller twice (cable and Bluetooth), and only one copy moves.
  pad() {
    const pads = [...(navigator.getGamepads?.() || [])].filter((p) => p?.connected), now = performance.now(); let best = null, bt = -1;
    for (const p of pads) {
      const sig = p.axes.map((v) => Math.round(v * 12)).join() + p.buttons.map((b) => Math.round((b.value || 0) * 10)).join(''), was = this.prev[p.index] || (this.prev[p.index] = { b: [] }); if (was.sig !== undefined && was.sig !== sig) this.seen.set(p.index, now); was.sig = sig;
      const t = (this.seen.get(p.index) || 0) + (p.mapping === 'standard' ? 0.5 : 0); if (t > bt) { bt = t; best = p; }
    }
    if (best) this.active = best.index; return best;
  }
  read(p) { // steering, throttle and brake from one device
    if (p.mapping === 'standard') { const x = deadzone(p.axes[0] || 0, 0.07); return [-Math.sign(x) * Math.abs(x) ** 1.5, deadzone(p.buttons[7]?.value || 0, 0.03), deadzone(p.buttons[6]?.value || 0, 0.03)]; }
    const c = this.wheels[p.id], ped = (q) => { if (!q) return 0; const v = q.button != null ? p.buttons[q.button]?.value || 0 : p.axes[q.axis] ?? q.rest; return clamp((v - q.rest) / (q.full - q.rest), 0, 1); };
    if (c) return [clamp((p.axes[c.steer.axis] || 0) / c.steer.left, -1, 1), ped(c.gas), ped(c.brake)];
    // Not set up and not a layout the browser knows. A pedal or trigger rests at one end of its travel, a stick in the middle: only an axis seen resting at an end can be a pedal, so a stick never holds the throttle half open.
    const was = this.prev[p.index], rest = (was.rest ||= []), g = (i) => { const v = p.axes[i]; if (v == null) return 0; if (rest[i] == null) { if (v !== 0) rest[i] = Math.abs(v) > 0.9 ? Math.sign(v) : 0; return 0; } return rest[i] ? deadzone(clamp(Math.abs(v - rest[i]) / 2, 0, 1), 0.04) : 0; };
    const x = p.axes[0] || 0, a = g(2), b = g(5), c1 = g(1), many = p.buttons.length >= 12, t = (i) => (many ? deadzone(p.buttons[i]?.value || 0, 0.03) : 0); if (rest[2] === -1 && rest[5] === -1) return [-deadzone(x, 0.07), b, a]; /* triggers: left brakes, right drives */ return [-deadzone(x, many ? 0.07 : 0.01), Math.max(a, t(7)), Math.max(rest[5] ? b : c1, t(6))]; // wheels: throttle on axis 2, brake on 5 or 1
  }
  update(dt, kmh, slip = 0) {
    const o = this.out, p = this.pad(), K = this.pedals.update(dt, this.k, kmh, slip); let steer = K.steer, gas = K.throttle, brake = K.brake, boost = !!this.k.overtake, back = !!this.k.back;
    if (p) {
      const std = p.mapping === 'standard', [s, g, b] = this.read(p), was = this.prev[p.index]; if (std) { boost ||= !!p.buttons[this.button('overtake')]?.pressed; back ||= !!p.buttons[this.button('back')]?.pressed; }
      if (Math.abs(s) > 0.1 || g > 0.1 || b > 0.1) this.device = std ? 'gamepad' : 'wheel'; if (this.device !== 'keyboard') { steer = s; gas = g; brake = b; }
      p.buttons.forEach((q, i) => { if (q.pressed && !was.b[i]) { if (this.locked) { if (NAV[i]) this.navs.push(NAV[i]); if (i < 4 || i > 11) this.device = std ? 'gamepad' : 'wheel'; } else if (std && this.bindings.pad[i]) {
        this.device = 'gamepad';
        const action = this.bindings.pad[i];
        if (action !== 'overtake' && action !== 'back') this.taps.push(action);
      } else if (!std && (i === 4 || i === 5)) this.taps.push(i === 4 ? 'up' : 'down'); } was.b[i] = q.pressed; });
      if (this.locked) this.stick(dt, p); if (this.calib) this.calibrate(p);
    }
    o.steer = steer; o.throttle = gas; o.brake = brake; o.overtake = boost; o.keys = this.device === 'keyboard'; this.lookBack = back; return o;
  }
  stick(dt, p) { // the left stick and a held D-pad move through the menu, repeating while held
    const x = p.axes[0] || 0, y = p.axes[1] || 0, B = p.buttons; let d = null; if (Math.abs(y) > 0.55 && Math.abs(y) >= Math.abs(x)) d = y > 0 ? 'down' : 'up'; else if (Math.abs(x) > 0.6) d = x > 0 ? 'right' : 'left'; const held = B[12]?.pressed ? 'up' : B[13]?.pressed ? 'down' : B[14]?.pressed ? 'left' : B[15]?.pressed ? 'right' : null, dir = d || held;
    if (dir !== this.navDir) { this.navDir = dir; this.navT = 0.38; if (d) this.navs.push(d); } else if (dir && (this.navT -= dt) < 0) { this.navT = 0.11; this.navs.push(dir); }
  }
  // Wheel set-up: the player turns left, then presses each pedal, and we note which axis moved.
  startCalibration(say, done) { this.calib = { step: 0, say, done, base: null, t: performance.now(), res: {} }; say('Let go of the wheel and pedals'); }
  calibrate(p) {
    const c = this.calib, now = performance.now(), v = [...p.axes, ...p.buttons.map((b) => b.value || 0)], nA = p.axes.length; if (!c.base) { if (now - c.t > 1800) { c.base = v; c.step = 1; c.say('Turn the wheel fully left'); } return; }
    let m = -1, md = 0; v.forEach((x, i) => { const d = Math.abs(x - c.base[i]); if (d > md && !(c.step > 1 && i === c.res.steer?.axis) && !(c.step > 2 && i === c.res.gasI)) { md = d; m = i; } }); if (c.m !== m || md < (c.step === 1 ? 0.25 : 0.5)) { c.m = m; c.hold = now; c.peak = 0; return; }
    if (md > (c.peak || 0) + 0.01) { c.peak = md; c.full = v[m]; c.hold = now; } if (now - c.hold < 500) return; const ped = m >= nA ? { button: m - nA, rest: c.base[m], full: c.full } : { axis: m, rest: c.base[m], full: c.full };
    if (c.step === 1) { c.res.steer = { axis: m, left: c.full }; c.step = 2; c.say('Now press the throttle all the way'); } else if (c.step === 2) { c.res.gas = ped; c.res.gasI = m; c.step = 3; c.say('Now press the brake all the way'); } else { c.res.brake = ped; this.wheels[p.id] = c.res; try { localStorage.setItem('lights-out-wheels', JSON.stringify(this.wheels)); } catch { /* private mode */ } this.calib = null; c.say('Wheel ready'); c.done?.(); }
    c.m = -1; c.peak = 0;
  }
  // What the driver would feel: kerbs and rough ground, locked or spinning tyres, gear changes and hits.
  rumble(dt, car, on) {
    this.rT -= dt; if (!this.rumbleOn || this.device !== 'gamepad' || this.rT > 0) return; this.rT = 0.07; const p = navigator.getGamepads?.()[this.active], act = p?.vibrationActuator; if (!act?.playEffect) return;
    const W = car.w, v = Math.min(1, car.speed / 25), rough = Math.max(...W.map((w) => Math.abs(w.bump) + (w.surf.rough || 0) * 0.5)) * v, front = Math.max(W[0].slip, W[1].slip), lock = Math.max(0, ...W.map((w) => (w.kappa < 0 && car.brk > 0.1 ? w.slip - 1.05 : 0))), spin = Math.max(0, ...W.slice(2).map((w) => (w.kappa > 0 && car.thr > 0.3 ? w.slip - 1.05 : 0)));
    const strong = on ? clamp(rough * 1.5 + Math.min(1, car.hit / 9) + (car.shiftT > 0 ? 0.28 : 0), 0, 1) : 0, weak = on ? clamp(rough * 0.9 + lock * 0.7 + spin * 0.4 + Math.max(0, front - 1) * 0.35 * v + (car.rpm > 12300 ? 0.15 : 0) + Math.min(1, car.hit / 12), 0, 1) : 0;
    if (strong < 0.03 && weak < 0.03) { if (this.buzz) { this.buzz = false; act.reset?.(); } return; } this.buzz = true; const L = clamp(lock * 1.2 + (car.brk > 0.1 ? rough * 0.5 : 0), 0, 1), R = clamp(spin * 0.9, 0, 1), both = act.effects?.includes('trigger-rumble');
    act.playEffect(both && (L > 0.05 || R > 0.05) ? 'trigger-rumble' : 'dual-rumble', { duration: 110, startDelay: 0, strongMagnitude: strong, weakMagnitude: weak, leftTrigger: L, rightTrigger: R }).catch?.(() => {});
  }
  take() { const t = this.taps; this.taps = []; return t; }
  takeNav() { const t = this.navs; this.navs = []; return t; }
  release() { this.k = {}; this.taps = []; this.navs = []; }
}
