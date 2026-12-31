// Easy, chase, cockpit, T-cam, nose, trackside TV cameras, and the slow circle round the car behind the menus.
import * as THREE from 'three';

export const CAMERAS = [['chase', 'Chase'], ['easy', 'Easy drive'], ['tcam', 'T-cam'], ['nose', 'Nose'], ['cockpit', 'Cockpit'], ['helmet', 'Helmet'], ['tv', 'TV cameras']];
export const inCar = (mode) => mode === 'cockpit' || mode === 'helmet'; // looking out from the driver's seat
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// TV cameras: one every 180 m or so on the outside of the bend, 5 to 9 m up on an arm that reaches over the barrier, so neither posts nor wires stand in the picture.
function trackside(T, lane, bridges = []) {
  const out = [], o = {}, low = (s) => bridges.some((b) => Math.abs(((s - b.s + T.length * 1.5) % T.length) - T.length / 2) < 120); /* near a footbridge the camera stands below its deck, or it would see only the bridge */
  for (let s = 60; s < T.length - 60; s += 180) {
    const i = Math.round(s / T.step) % T.n; let k = 0; for (let q = -20; q <= 20; q++) k += T.k[(i + q + T.n) % T.n]; const side = k > 0 ? -1 : 1; let d = (side > 0 ? T.wl : T.wr)[i]; for (; d < 34; d += 0.5) { const p = T.posAt(s, side * d); T.wall(p.x, p.y, o, { i, s }); if (o.d < 0.3) break; }
    const inside = T.onDeck(s) || T.inTunnel(s, 6), p = T.posAt(s, side * Math.max(d - 1.1, (side > 0 ? T.wl : T.wr)[i] + 0.4)); out.push({ s, p: new THREE.Vector3(p.x, p.z + (inside || low(s) ? 3 : 4.6 + ((out.length * 7) % 5)), -p.y) });
  } return out;
}
// How far from (x, y) one can go along (dx, dy) and still stand 0.7 m clear of the walls: at most `most`, and never closer than 3.5 m.
export function clearance(T, x, y, dx, dy, most) { const o = {}; for (let d = 3.5; d < most; d += 0.1) { T.wall(x + dx * d, y + dy * d, o); if (o.d < 0.7) return Math.max(3.5, d - 0.1); } return most; }
export class Cameras {
  constructor(camera, T, lane, bridges) { this.T = T; this.spots = trackside(T, lane, bridges); this.spot = null; this.angle = 0; this.zoom = 30; this.behind = false; this.aim = new THREE.Vector3(); this.cam = camera; this.mode = 'chase'; this.yaw = null; this.g = 0; this.lat = 0; this.t = 0; this.look = new THREE.Vector3(); this.stop = 0; this.side = 1; this.lead = 0; this.back = 0; this.tilt = 0; }
  set(mode) { this.mode = mode; this.yaw = null; }
  next() { const i = (CAMERAS.findIndex(([k]) => k === this.mode) + 1) % CAMERAS.length; this.set(CAMERAS[i][0]); return CAMERAS[i][1]; }
  // round the car, for the menus. wide: how far back; side: moves the car to the right of the menu
  orbit(dt, model, { wide = 6.4, high = 1.5, side = 0, spin = 0.12, drop = 0 } = {}) { // drop: moves the car up the screen
    const c = this.cam, p = model.position; this.angle += dt * spin; this.yaw = null; this.spot = null; const a = this.angle, far = clearance(this.T, p.x, -p.z, Math.cos(a), -Math.sin(a), wide); c.position.set(p.x + Math.cos(a) * far, p.y + high, p.z + Math.sin(a) * far); c.up.set(0, 1, 0); c.near = 0.15; c.fov = Math.min(64, Math.atan((Math.tan(0.3316) * wide) / far) * 2 * 57.2958); // where a wall is in the way: nearer, with a wider lens
    const rx = Math.sin(a), rz = -Math.cos(a); this.look.set(p.x - rx * side, p.y + 0.5 - drop, p.z - rz * side); c.lookAt(this.look); c.updateProjectionMatrix();
  }
  tv(dt, car, model) { // the nearest camera follows the car and zooms; it hands over once the car is past
    const c = this.cam, p = model.position, s = car.lapS, L = car.main.length, gap = (q) => { let g = q.s - s; if (g < -L / 2) g += L; if (g > L / 2) g -= L; return g; }; let cut = false;
    if (!this.spot || gap(this.spot) < -75 || gap(this.spot) > 300) { let best = null, bg = 1e9; for (const q of this.spots) { const g = gap(q); if (g > 15 && g < bg) { bg = g; best = q; } } if (best && best !== this.spot) { this.spot = best; cut = true; } }
    this.aim.set(p.x, p.y + 0.5, p.z); if (cut) this.look.copy(this.aim); else this.look.lerp(this.aim, 1 - Math.exp(-14 * dt)); c.position.copy(this.spot.p); c.up.set(0, 1, 0); const d = c.position.distanceTo(p), f = Math.max(7, Math.min(48, (2 * Math.atan(6.5 / d) * 180) / Math.PI)); c.near = 0.3; c.fov = cut ? f : damp(c.fov, f, 3, dt); c.lookAt(this.look); c.updateProjectionMatrix(); this.yaw = null;
  }
  // The view that asks least of the player: high and well back, so the car never hides the road; no shaking, no zooming; and it turns into a bend before the car does, so there is always road to be seen.
  easy(dt, car, model, cut) {
    const T = this.T, c = this.cam, v = car.speed, p = model.position, travel = v > 4 ? car.hd + Math.atan2(car.v, Math.max(car.u, 1)) * 0.5 : car.hd, s = car.lapS, ahead = T.posAt(s + 20 + 0.8 * v), way = wrap(Math.atan2(ahead.y + p.z, ahead.x - p.x) - travel), turn = this.behind ? Math.PI : 0;
    const want = this.behind || car.inPit || Math.abs(way) > 1.3 ? 0 : Math.max(-0.6, Math.min(0.6, way)), slope = model.userData.pitch || 0; // facing the wrong way, or in the pit lane, the road ahead is no guide
    this.yaw = cut ? travel : this.yaw + wrap(travel - this.yaw) * (1 - Math.exp(-7 * dt)); this.lead = cut ? want : damp(this.lead, want, 3.2, dt); this.tilt = cut ? slope : damp(this.tilt, slope, 4, dt);
    const q = this.yaw + turn + 0.5 * this.lead, l = this.yaw + turn + this.lead, sign = this.behind ? -1 : 1, o = {}, at = { i: Math.round(s / T.step) % T.n, s }, [bx, by] = [-Math.cos(q), -Math.sin(q)]; let back = 2.5; for (; back < 8.4; back += 0.4) { T.wall(p.x + bx * (back + 0.4), -p.z + by * (back + 0.4), o, car.inPit ? null : at); if (o.d < 0.5) break; } // nearer where a wall is in the way
    this.back = cut ? back : damp(this.back, back, back < this.back ? 12 : 2.5, dt); c.position.set(p.x + bx * this.back, p.y + 1.3 + 0.24 * this.back - sign * this.tilt * this.back, p.z - by * this.back);
    this.look.set(p.x + Math.cos(l) * 11, p.y + 0.5 + sign * this.tilt * 11, p.z - Math.sin(l) * 11); c.up.set(0, 1, 0); c.lookAt(this.look); c.near = 0.15; c.fov = 64; c.updateProjectionMatrix();
  }
  update(dt, car, model) {
    if (this.mode === 'tv') return this.tv(dt, car, model); const c = this.cam, v = car.speed, p = model.position, look = this.look, cut = this.yaw == null; this.t += dt; this.g = damp(this.g, car.ax, 5, dt); this.lat = damp(this.lat, car.ay, 5, dt);
    if (this.mode === 'easy') return this.easy(dt, car, model, cut);
    const rough = Math.max(...car.w.map((w) => Math.abs(w.bump))), shake = (rough * 0.05 + (v / 90) ** 2 * 0.0035) * (0.6 + 0.4 * Math.sin(this.t * 61)), sx = Math.sin(this.t * 83) * shake, sy = Math.sin(this.t * 97 + 1) * shake;
    const travel = v > 4 ? car.hd + Math.atan2(car.v, Math.max(car.u, 1)) * 0.6 : car.hd; this.yaw = cut ? travel : this.yaw + wrap(travel - this.yaw) * (1 - Math.exp(-9 * dt)); let fov;
    if (this.mode === 'chase') {
      const back = 5.6 + 0.012 * v - this.g * 0.018, q = this.yaw + (this.behind ? Math.PI : 0), cy = Math.cos(q), sn = Math.sin(q), slope = (model.userData.pitch || 0) * (this.behind ? -1 : 1);
      c.position.set(p.x - cy * back, p.y + 1.72 + sy * 0.4 - slope * back, p.z + sn * back); look.set(p.x + cy * 7, p.y + 0.72 + slope * 7, p.z - sn * 7); c.up.set(0, 1, 0); fov = 52 + 13 * Math.min(1, v / 92);
      this.stop = Math.max(0, Math.min(1, this.stop + dt * (this.stopped && !this.behind ? 1.5 : -2.6))); if (this.stop > 0) { // during a pit stop it walks round to the front corner on the pit-wall side, clear of the crew, and is back behind the car for the launch
        const w = this.stop * this.stop * (3 - 2 * this.stop), a = car.hd + this.side * (Math.PI - 2.28 * w), r = 5.6 + 0.9 * Math.sin(Math.PI * w) + 0.5 * w; this.aim.set(p.x + Math.cos(a) * r, p.y + 1.72 + 0.75 * w, p.z - Math.sin(a) * r); c.position.lerp(this.aim, Math.min(1, w * 6)); this.aim.set(p.x, p.y + 0.55, p.z); look.lerp(this.aim, w); fov += (54 - fov) * w;
      }
    } else {
      const inside = inCar(this.mode), head = this.mode === 'helmet' ? 2.2 : 1, [ex, ey, ez] = model.userData.eyes[inside ? 'cockpit' : this.behind ? 'tcam' : this.mode], body = model.userData.body; body.updateWorldMatrix(true, false);
      body.localToWorld(c.position.set(ex - (inside ? this.g * 0.0006 * head : 0), ey + sy * (inside ? head : 0.5), ez + (inside ? this.lat * 0.0007 * head : 0)));
      if (this.behind) body.localToWorld(c.position.set(ex - (inside ? 1.6 : 0.5), ey + 0.28, ez)); body.localToWorld(look.set(ex + (this.behind ? -10 : 10), ey - (inside ? model.userData.eyes.down : this.behind ? 1.15 : this.mode === 'nose' ? 0.35 : 3.5) + sy * 2, ez - (inside ? car.steer * 7 : 0) + sx)); c.up.set(0, 1, 0).applyQuaternion(model.quaternion); if (head > 1) c.up.applyAxisAngle(this.aim.subVectors(look, c.position).normalize(), this.lat * 0.0011); fov = inside ? (head > 1 ? 62 : 58) : 62;
    }
    c.lookAt(look); c.near = inCar(this.mode) ? 0.05 : 0.15; c.fov = cut ? fov : damp(c.fov, fov, 6, dt); c.updateProjectionMatrix();
  }
}
