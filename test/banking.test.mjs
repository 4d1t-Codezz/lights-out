// Banked corners, on a made-up circle of 40 m radius (about as tight as the banked hairpin at Zandvoort) driven to the left, 16 m wide, tilted into the bend by 0, 10 or -5 degrees.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Track, BANKED } from '../src/sim/track.js'; import { Car } from '../src/sim/car.js'; import { Driver } from '../src/sim/driver.js'; import { speedProfile, latLimit } from '../src/sim/profile.js'; import { CAR as P } from '../src/sim/params.js';
const R = 40, G = 9.81, HALF = 8, BANK = 10, rad = (d) => (d * Math.PI) / 180;
function circle(deg, top = deg) { // top: the angle at the outside edge, where the bank gets steeper towards it
  // left-hand bend: into the bend means the right side is the high one, so the road falls to the left
  const n = 126, l = 2 * Math.PI * R, same = (v) => new Array(n).fill(v), a = (i) => (i / n) * 2 * Math.PI;
  const T = new Track({ id: 'circle', name: 'Circle', n, step: l / n, length: l, x: same(0).map((_, i) => R * Math.sin(a(i))), y: same(0).map((_, i) => R - R * Math.cos(a(i))), z: same(0), wl: same(HALF), wr: same(HALF), kerbL: same(0), kerbR: same(0), line: same(0), modes: [], sectors: [], gantries: [], walls: [], ...(deg ? { bank: same(-(Math.tan(rad(deg)) + Math.tan(rad(top))) / 2), bow: same((Math.tan(rad(top)) - Math.tan(rad(deg))) / (2 * HALF)) } : {}) });
  T.wall = (x, y, o) => Object.assign(o, { d: 50, nx: 0, ny: 1 }); return T; // no barriers here
}
const flat = circle(0), steep = circle(BANK), away = circle(-5), m = P.mass + P.fuel;
const hold = (T, v, secs) => { const c = new Car(T), prof = speedProfile(T), d = new Driver(T, { ...prof, v: prof.v.map(() => v), aim: prof.aim.map(() => v) }); c.reset(0, 0, v); for (let i = 0; i < secs * 200; i++) c.update(1 / 200, d.drive(c)); return c; };
const perKg = (c, key) => c.w.reduce((a, w) => a + w[key], 0) / m;

test('the outside of a banked bend is the high side, and the ground is level beyond the bank', () => {
  const at = (d) => steep.posAt(50, d).z, up = Math.tan(rad(BANK)); assert.ok(Math.abs(at(-5) - 5 * up) < 0.02, `${at(-5)}`); assert.ok(Math.abs(at(5) + 5 * up) < 0.02); assert.equal(at(-HALF - BANKED - 3), at(-HALF - BANKED - 9));
  const p = steep.posAt(50, -5), L = steep.locate(p.x, p.y, p.i, {}); assert.ok(Math.abs(L.z - p.z) < 0.03, 'a car stands on the road that is drawn'); assert.equal(flat.posAt(50, -5).z, 0);
  const q = steep.posAt(50, -HALF - BANKED - 2); assert.equal(steep.locate(q.x, q.y, q.i, {}).bank, 0);
});
test('a bank that steepens towards the outside is gentle at the bottom, steep at the top, and quicker up there', () => {
  const T = circle(4.5, 19), at = (d) => { const p = T.posAt(50, d); return T.locate(p.x, p.y, p.i, {}); }, deg = (d) => (-Math.atan(at(d).bank) * 180) / Math.PI; assert.ok(Math.abs(deg(HALF - 0.01) - 4.5) < 0.1, `${deg(HALF)}`); assert.ok(Math.abs(deg(-HALF + 0.01) - 19) < 0.1, `${deg(-HALF)}`);
  const slope = (at(-6.05).z - at(-5.95).z) / 0.1; assert.ok(Math.abs(slope + at(-6).bank) < 0.01, 'the car leans the way the road it stands on does');
  const grip = (d) => { const L = Object.create(T); L.rl = null; L.line = new Float64Array(T.n).fill(d); L.buildLine(); const v = speedProfile(L).lim[60]; return (v * v) / (R - d); }; assert.ok(grip(-5) > grip(5) + 5, `${grip(-5).toFixed(1)} high, ${grip(5).toFixed(1)} m/s2 low`);
});
test('the bank carries part of the turn, and all of it at the speed it is made for', () => {
  const side = (T, tan, v) => { const c = hold(T, v, 6), a = perKg(c, 'Fy'), want = (c.speed ** 2 / R - G * tan) * Math.cos(Math.atan(tan)); assert.ok(Math.abs(a - want) < 0.15, `${a.toFixed(2)} against ${want.toFixed(2)} m/s2 at ${c.speed.toFixed(1)} m/s`); return a; }, up = Math.tan(rad(BANK)), v = Math.sqrt(G * R * up); // 8.3 m/s
  assert.ok(Math.abs(side(steep, up, v)) < 0.35); side(steep, up, 20); side(flat, 0, 20);
});
test('cornering on a bank presses the car into the road', () => {
  const v = 20, a = hold(steep, v, 6), b = hold(flat, v, 6), extra = perKg(a, 'Fz') - perKg(b, 'Fz'), want = G * Math.cos(rad(BANK)) + (a.speed ** 2 / R) * Math.sin(rad(BANK)) - G; assert.ok(Math.abs(extra - want) < 0.35, `${extra.toFixed(2)} against ${want.toFixed(2)} m/s2`);
});
test('the speed a driver plans for rises on a bank and falls when the road leans away', () => {
  const [a, b, c] = [flat, steep, away].map((T) => speedProfile(T).lim[60] * 3.6); assert.ok(b > a * 1.12, `${a.toFixed(0)} flat, ${b.toFixed(0)} banked`); assert.ok(c < a - 2, `${c.toFixed(0)} leaning away`);
  const v = speedProfile(steep).lim[60], k = Math.abs(steep.rl.k[60]); assert.ok(Math.abs(latLimit(v, 0, m, 1, Math.tan(rad(BANK)), k) - k * v * v) < 0.05, 'the planned speed is the limit');
});
test('a computer driver holds the banked bend at the planned speed, which is too fast for the flat one', () => {
  const v = speedProfile(steep).lim[60] * 0.96, on = hold(steep, v, 8), off = hold(flat, v, 8); assert.ok(Math.abs(on.loc.d) < 2 && on.speed > v * 0.95, `${on.loc.d.toFixed(1)} m off line at ${(on.speed * 3.6).toFixed(0)} km/h`); assert.ok(Math.abs(off.loc.d) > 3 || off.speed < v * 0.95, `flat: ${off.loc.d.toFixed(1)} m, ${(off.speed * 3.6).toFixed(0)} km/h`);
});
