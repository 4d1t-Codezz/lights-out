// Chase, cockpit and T-cam.
import * as THREE from 'three';

export const CAMERAS = [['chase', 'Chase'], ['tcam', 'T-cam'], ['cockpit', 'Cockpit']];
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class Cameras {
  constructor(camera) { this.cam = camera; this.mode = 'chase'; this.yaw = null; this.g = 0; this.lat = 0; this.t = 0; this.look = new THREE.Vector3(); }
  set(mode) { this.mode = mode; this.yaw = null; }
  next() { const i = (CAMERAS.findIndex(([k]) => k === this.mode) + 1) % CAMERAS.length; this.set(CAMERAS[i][0]); return CAMERAS[i][1]; }
  update(dt, car, model) {
    const c = this.cam, v = car.speed, p = model.position, look = this.look, cut = this.yaw == null; this.t += dt; this.g = damp(this.g, car.ax, 5, dt); this.lat = damp(this.lat, car.ay, 5, dt);
    const rough = Math.max(...car.w.map((w) => Math.abs(w.bump))), shake = (rough * 0.05 + (v / 90) ** 2 * 0.0035) * (0.6 + 0.4 * Math.sin(this.t * 61)), sx = Math.sin(this.t * 83) * shake, sy = Math.sin(this.t * 97 + 1) * shake;
    const travel = v > 4 ? car.hd + Math.atan2(car.v, Math.max(car.u, 1)) * 0.6 : car.hd; this.yaw = cut ? travel : this.yaw + wrap(travel - this.yaw) * (1 - Math.exp(-9 * dt)); let fov;
    if (this.mode === 'chase') {
      const back = 5.6 + 0.012 * v - this.g * 0.018, cy = Math.cos(this.yaw), sn = Math.sin(this.yaw), slope = model.userData.pitch || 0;
      c.position.set(p.x - cy * back, p.y + 1.72 + sy * 0.4 - slope * back, p.z + sn * back); look.set(p.x + cy * 7, p.y + 0.72 + slope * 7, p.z - sn * 7); c.up.set(0, 1, 0); fov = 52 + 13 * Math.min(1, v / 92);
    } else {
      const inside = this.mode === 'cockpit', [ex, ey, ez] = model.userData.eyes[this.mode], body = model.userData.body; body.updateWorldMatrix(true, false);
      body.localToWorld(c.position.set(ex - (inside ? this.g * 0.0006 : 0), ey + sy * (inside ? 1 : 0.5), ez + (inside ? this.lat * 0.0007 : 0)));
      body.localToWorld(look.set(ex + 10, ey - (inside ? 0.45 : 1.15) + sy * 2, ez - (inside ? car.steer * 7 : 0) + sx)); c.up.set(0, 1, 0).applyQuaternion(model.quaternion); fov = inside ? 66 : 62;
    }
    c.lookAt(look); c.near = this.mode === 'cockpit' ? 0.05 : 0.15; c.fov = cut ? fov : damp(c.fov, fov, 6, dt); c.updateProjectionMatrix();
  }
}
