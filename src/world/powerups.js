// What power-ups look like: the boxes hanging over the road, foam lying on it, and the glow around a car that is using one.
import * as THREE from 'three';
import { glow } from '../sim/powerups.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const FLOAT = 0.95, SIZE = 1.15, M = new THREE.Matrix4(), Qt = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), K = new THREE.Vector3();
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
// a bolt in a bright frame, on every side of the box
const face = (glow) => canvas(256, 256, (g) => {
  g.fillStyle = glow ? '#000' : '#0f1c2b'; g.fillRect(0, 0, 256, 256); g.lineJoin = 'round'; g.strokeStyle = '#4fd2ff'; g.lineWidth = 16; g.strokeRect(20, 20, 216, 216); g.fillStyle = '#ffd84a'; g.beginPath(); for (const [x, y] of [[150, 44], [74, 142], [122, 142], [104, 212], [182, 112], [134, 112]]) g.lineTo(x, y); g.closePath(); g.fill();
});
const foamMap = () => canvas(512, 512, (g) => {
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let k = 0; k < 900; k++) { const a = r() * 6.283, q = 205 * Math.sqrt(r()) * (0.86 + 0.14 * Math.sin(a * 5 + 1)), R = 9 + 20 * r() * (1.15 - q / 260), x = 256 + Math.cos(a) * q, y = 256 + Math.sin(a) * q, b = g.createRadialGradient(x - R * 0.3, y - R * 0.3, 0, x, y, R); b.addColorStop(0, 'rgba(255,250,253,.95)'); b.addColorStop(0.7, 'rgba(250,206,229,.85)'); b.addColorStop(1, 'rgba(228,150,192,0)'); g.fillStyle = b; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); }
});
const oilMap = () => canvas(512, 512, (g) => {
  let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let k = 0; k < 60; k++) { const a = r() * 6.283, q = 150 * Math.sqrt(r()), R = 40 + 55 * r() * (1.1 - q / 220), x = 256 + Math.cos(a) * q, y = 256 + Math.sin(a) * q, b = g.createRadialGradient(x, y, R * 0.7, x, y, R); b.addColorStop(0, 'rgba(9,8,14,.96)'); b.addColorStop(1, 'rgba(9,8,14,0)'); g.fillStyle = b; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
  g.globalCompositeOperation = 'source-atop'; g.lineWidth = 9; ['#7a3cff', '#1fb5c9', '#3fd07a', '#e0b030', '#e0409a'].forEach((c, k) => { g.strokeStyle = c; g.globalAlpha = 0.6; for (const [x, y, q] of [[215, 235, 62], [310, 290, 44]]) { g.beginPath(); g.ellipse(x, y, q + k * 11, (q + k * 11) * 0.7, 0.5, 0, 6.283); g.stroke(); } }); // a rainbow sheen, so it is seen in time
});
const bits = (c) => (c.remote ? c.show || 0 : glow(c.fx)), rnd = Math.random;

export class PowerUpView {
  constructor(scene, T, fx) {
    this.T = T; this.fx = fx; this.scene = scene; this.foam = new Map(); this.shells = []; this.flames = []; this.group = new THREE.Group(); scene.add(this.group); this.boxMat = new THREE.MeshStandardMaterial({ map: face(false), emissiveMap: face(true), emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.35, metalness: 0.1 });
    this.geo = new RoundedBoxGeometry(SIZE, SIZE, SIZE, 3, 0.12); this.foamMat = new THREE.MeshStandardMaterial({ map: foamMap(), transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -10 });
    this.shellGeo = new THREE.SphereGeometry(1, 28, 16); this.shellMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(1, 0.8, 0.25) } }, vertexShader: 'varying vec3 vN, vV, vP; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vP = position; vV = normalize(-p.xyz); vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec3 vN, vV, vP; uniform float uT; uniform vec3 uC; void main() { float f = pow(1.0 - abs(dot(vN, vV)), 4.0), b = smoothstep(0.94, 1.0, sin(vP.x * 9.0 - uT * 4.0)); gl_FragColor = vec4(uC * 1.25, f * 0.5 + b * 0.05); }' });
    this.ballMat = this.shellMat.clone(); this.ballMat.uniforms.uC.value.setRGB(1, 0.12, 0.2); /* unlit: from the low camera a glossy patch only mirrors the pale sky and vanishes */ this.oilMat = new THREE.MeshBasicMaterial({ map: oilMap(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -10 });
    this.flameGeo = new THREE.ConeGeometry(0.1, 1.15, 14, 1, true); this.flameGeo.rotateZ(Math.PI / 2); this.flameGeo.translate(-0.575, 0, 0); this.flameMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uHot: { value: new THREE.Color(0.75, 0.95, 1) }, uCool: { value: new THREE.Color(0.1, 0.45, 1) }, uPow: { value: 0.9 } }, vertexShader: 'varying float vX; void main() { vX = -position.x / 1.15; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float vX; uniform float uT, uPow; uniform vec3 uHot, uCool; void main() { float f = (1.0 - vX) * (0.75 + 0.25 * sin(vX * 26.0 - uT * 60.0)); gl_FragColor = vec4(mix(uHot, uCool, vX) * uPow * f, f); }' });
    this.rocketMat = this.flameMat.clone(); this.rocketMat.uniforms.uHot.value.setRGB(1, 0.62, 0.2); this.rocketMat.uniforms.uCool.value.setRGB(1, 0.16, 0.03); this.rocketMat.uniforms.uPow.value = 0.55;
  }
  start(race) { // a new race, or none
    this.stop(); this.power = race?.power; const B = this.power?.boxes; if (!B?.length) return; this.at = B.map((b) => { const p = this.T.posAt(b.s, b.d); return [p.x, p.z + FLOAT, -p.y]; }); this.grow = B.map(() => 1);
    this.boxes = new THREE.InstancedMesh(this.geo, this.boxMat, B.length); this.boxes.castShadow = true; this.boxes.frustumCulled = false; this.boxes.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.group.add(this.boxes);
  }
  stop() { if (this.boxes) { this.group.remove(this.boxes); this.boxes.dispose(); this.boxes = null; } for (const m of this.foam.values()) { this.group.remove(m); m.geometry.dispose(); } this.foam.clear(); for (const m of [...this.shells, ...this.flames]) m.visible = false; this.power = null; }
  patch(f) { // foam follows the shape of the road
    const N = 8, R = 2.7, pos = [], uv = [], nor = [], ix = []; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const u = i / N, v = j / N, p = this.T.posAt(f.s + (u - 0.5) * 2 * R, f.d + (v - 0.5) * 2 * R); pos.push(p.x, p.z + 0.03, -p.y); uv.push(u, v); nor.push(0, 1, 0); if (i && j) { const b = j * (N + 1) + i, a = b - N - 1; ix.push(a - 1, a, b, a - 1, b, b - 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, f.kind === 'oil' ? this.oilMat : this.foamMat); m.receiveShadow = true; m.renderOrder = 2; return m;
  }
  one(list, geo, mat, i) { if (!list[i]) { const m = (list[i] = new THREE.Mesh(geo, mat)); m.renderOrder = 6; m.frustumCulled = false; this.group.add(m); } return list[i]; }
  update(dt, time, cars, me, inside, night) {
    const pw = this.power; if (!pw) return; this.boxMat.emissiveIntensity = 0.75 + 0.5 * night; this.shellMat.uniforms.uT.value = this.ballMat.uniforms.uT.value = this.rocketMat.uniforms.uT.value = this.flameMat.uniforms.uT.value = time % 100;
    if (this.boxes) { pw.boxes.forEach((b, i) => { const was = this.grow[i], to = b.gone > 0 ? 0 : 1; this.grow[i] = to ? Math.min(1, was + dt * 4) : 0; const [x, y, z] = this.at[i]; if (!to && was > 0.5) this.burst(x, y, z, b.took); Qt.setFromAxisAngle(UP, time * 1.3 + i); const k = Math.max(0.0001, this.grow[i]); this.boxes.setMatrixAt(i, M.compose(P.set(x, y + Math.sin(time * 2 + i) * 0.08, z), Qt, K.set(k, k, k))); }); this.boxes.instanceMatrix.needsUpdate = true; }
    const live = new Set(); for (const f of pw.foam) { if (f.t > 1e8) continue; live.add(f.id); if (!this.foam.has(f.id)) { const m = this.patch(f); this.foam.set(f.id, m); this.group.add(m); } } for (const [id, m] of this.foam) if (!live.has(id)) { this.group.remove(m); m.geometry.dispose(); this.foam.delete(id); }
    let s = 0, b = 0; for (const c of cars) {
      const q = c.out ? 0 : bits(c), mine = c === me && inside; if (!q || !c.model?.visible) continue; const o = c.model, car = c.car, ch = Math.cos(car.hd), sh = Math.sin(car.hd), vx = car.u * ch, vz = -car.u * sh;
      if (q & 20 && !mine) { const m = this.one(this.shells, this.shellGeo, this.shellMat, s++); m.material = q & 16 ? this.ballMat : this.shellMat; m.visible = true; m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.translateY(0.5); m.scale.set(3.15, 1.05, 1.35); }
      if (q & 33 && !mine) { const m = this.one(this.flames, this.flameGeo, this.flameMat, b++); m.visible = true; m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.translateX(-2.75); m.translateY(0.62); const big = q & 32 ? 1.7 : 1; m.material = q & 32 ? this.rocketMat : this.flameMat; m.scale.set((0.85 + rnd() * 0.3) * big, big * 0.8 + 0.2, big * 0.8 + 0.2); if (q & 32 && rnd() < dt * 40) this.fx.puffs.add(car.x - ch * 3.6, car.z + 0.6, -(car.y - sh * 3.6), vx * 0.3 + rnd() - 0.5, 0.6, vz * 0.3 + rnd() - 0.5, 0.4, 2.4, 0.9, 0.55, 0.5, 0.48, 0.35); }
      if (q & 8 && rnd() < dt * 26) this.fx.puffs.add(car.x - ch * 2.6, car.z + 0.55, -(car.y - sh * 2.6), vx * 0.5 + rnd() - 0.5, 0.7, vz * 0.5 + rnd() - 0.5, 0.25, 1.5, 0.9, 0.3, 0.27, 0.25, 0.3);
      if (q & 2 && rnd() < dt * 30) { const e = rnd() < 0.5 ? 1 : -1; this.fx.puffs.add(car.x - ch * 1.6 - sh * e * 0.8, car.z + 0.1, -(car.y - sh * 1.6 + ch * e * 0.8), vx * 0.75, 0.6, vz * 0.75, 0.12, 0.7, 0.55, 0.2, 1, 0.5, 0.35); }
    }
    for (let k = s; k < this.shells.length; k++) this.shells[k].visible = false; for (let k = b; k < this.flames.length; k++) this.flames[k].visible = false;
  }
  flash(c) { const m = c.car; for (let k = 0; k < 3; k++) this.burst(m.x, m.z + 0.7, -m.y, c); for (let k = 0; k < 22; k++) { const a = rnd() * 6.283; this.fx.puffs.add(m.x + Math.cos(a) * 2.4, m.z + 0.3, -m.y + Math.sin(a) * 2.4, Math.cos(m.hd) * m.u * 0.8 + Math.cos(a) * 3, 1 + rnd() * 2, -Math.sin(m.hd) * m.u * 0.8 + Math.sin(a) * 3, 0.5, 2.2, 0.8, 0.25, 0.95, 0.85, 0.45); } } // two cars have just changed places
  burst(x, y, z, c) { const v = c ? c.car.u * 0.6 : 0, h = c ? c.car.hd : 0; for (let k = 0; k < 14; k++) this.fx.sparks.add(x, y, z, Math.cos(h) * v + (rnd() - 0.5) * 9, rnd() * 5, -Math.sin(h) * v + (rnd() - 0.5) * 9, 0.5); }
}
