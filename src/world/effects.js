// Tyre smoke, dust, gravel, sparks and the black marks tyres leave. Everything lives in three fixed-size buffers, so it never slows down.
import * as THREE from 'three';
const PUFFS = 1100, SPARKS = 260, MARKS = 5000, rnd = Math.random;

// soft round puffs that grow, drift and fade
class Puffs {
  constructor(scene) {
    const n = PUFFS, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.a = new Float32Array(n * 4); this.b = new Float32Array(n * 4); g.setAttribute('aPos', (this.A = new THREE.InstancedBufferAttribute(this.a, 4).setUsage(THREE.DynamicDrawUsage))); g.setAttribute('aCol', (this.B = new THREE.InstancedBufferAttribute(this.b, 4).setUsage(THREE.DynamicDrawUsage))); g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uLight: { value: 1 } }, vertexShader: 'attribute vec4 aPos, aCol; varying vec4 vC; varying vec2 vU; varying float vK; void main() { vU = position.xy; vC = aCol; vK = fract(aPos.x * 3.7 + aPos.w); vec4 p = viewMatrix * vec4(aPos.xyz, 1.0); p.xy += position.xy * aPos.w; gl_Position = projectionMatrix * p; }',
      fragmentShader: `varying vec4 vC; varying vec2 vU; varying float vK; uniform float uLight; float h(vec2 p) { return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main() { float r = length(vU); if (r > 1.0) discard; float c = 0.55 * n(vU * 2.2 + vK * 40.0) + 0.45 * n(vU * 5.0 + vK * 90.0), a = vC.a * smoothstep(1.0, 0.15, r + (0.5 - c) * 0.55); if (a < 0.003) discard; gl_FragColor = vec4(vC.rgb * uLight * (0.82 + 0.25 * vU.y + 0.2 * c), a); }` });
    this.m = new THREE.Mesh(g, m); this.m.frustumCulled = false; this.m.renderOrder = 4; scene.add(this.m); this.p = []; this.spare = Array.from({ length: n }, () => ({}));
  }
  add(x, y, z, vx, vy, vz, size, grow, life, r, g, b, alpha) { const q = this.spare.pop() || this.p.shift(); Object.assign(q, { x, y, z, vx, vy, vz, size, grow, life, t: 0, r, g, b, alpha }); this.p.push(q); }
  update(dt, light, cam) {
    const P = this.p; let k = 0; for (const q of P) { q.t += dt; if (q.t >= q.life) { this.spare.push(q); continue; } const d = Math.exp(-2.2 * dt); q.vx *= d; q.vz *= d; q.vy *= Math.exp(-0.9 * dt); q.x += (q.vx + 0.7) * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.size += q.grow * dt * (1 - (0.6 * q.t) / q.life); P[k++] = q; } P.length = k;
    for (const q of P) q.d = (q.x - cam.x) ** 2 + (q.z - cam.z) ** 2; P.sort((a, b) => b.d - a.d); // far ones first
    P.forEach((q, i) => { const f = q.t / q.life, near = Math.min(1, Math.max(0, (Math.sqrt(q.d) - 1.2) / 3)); this.a[i * 4] = q.x; this.a[i * 4 + 1] = q.y + q.size * 0.35; this.a[i * 4 + 2] = q.z; this.a[i * 4 + 3] = q.size; this.b[i * 4] = q.r; this.b[i * 4 + 1] = q.g; this.b[i * 4 + 2] = q.b; this.b[i * 4 + 3] = q.alpha * Math.min(1, f * 12) * (1 - f) ** 1.5 * near; });
    const g = this.m.geometry; g.instanceCount = P.length; this.m.visible = P.length > 0; this.A.needsUpdate = this.B.needsUpdate = true; this.m.material.uniforms.uLight.value = light;
  }
  clear() { this.spare.push(...this.p); this.p.length = 0; this.m.geometry.instanceCount = 0; }
}

// titanium skid blocks throw sparks at speed; hard contact does too
class Sparks {
  constructor(scene) {
    const g = new THREE.BufferGeometry(); this.pos = new Float32Array(SPARKS * 6); this.col = new Float32Array(SPARKS * 6); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage)); g.setDrawRange(0, 0);
    this.m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); this.m.frustumCulled = false; this.m.renderOrder = 5; scene.add(this.m); this.p = [];
  }
  add(x, y, z, vx, vy, vz, life = 0.5) { if (this.p.length >= SPARKS) this.p.shift(); this.p.push({ x, y, z, vx, vy, vz, g: y, t: 0, life: life * (0.5 + rnd()) }); }
  update(dt) {
    this.p = this.p.filter((q) => (q.t += dt) < q.life); this.p.forEach((q, i) => { q.vy -= 9.8 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < q.g - 0.04 && q.vy < 0) { q.vy *= -0.4; q.y = q.g - 0.04; } const s = 0.016, f = (1 - q.t / q.life) * 3; this.pos.set([q.x, q.y, q.z, q.x - q.vx * s, q.y - q.vy * s, q.z - q.vz * s], i * 6); this.col.set([f * 1.6, f * 0.85, f * 0.3, f * 0.6, f * 0.18, 0], i * 6); });
    const g = this.m.geometry; g.setDrawRange(0, this.p.length * 2); g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; this.m.visible = this.p.length > 0;
  }
  clear() { this.p = []; this.m.visible = false; }
}

// rubber laid on the road as a ribbon behind each sliding tyre; the oldest marks are reused first
class Marks {
  constructor(scene) {
    const g = new THREE.BufferGeometry(), idx = []; this.pos = new Float32Array(MARKS * 12); this.alpha = new Float32Array(MARKS * 4); for (let i = 0; i < MARKS; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aA', new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8, vertexShader: 'attribute float aA; varying float vA; void main() { vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float vA; void main() { if (vA < 0.01) discard; gl_FragColor = vec4(vec3(0.008), vA); }' });
    this.m = new THREE.Mesh(g, m); this.m.frustumCulled = false; this.m.renderOrder = 1; scene.add(this.m); this.i = 0; this.last = new Map();
  }
  lay(key, x, y, z, nx, nz, w, a) { // (nx, nz): sideways across the tyre
    const p = this.last.get(key), L = [x + nx * w, y, z + nz * w], R = [x - nx * w, y, z - nz * w]; if (a < 0.03) { this.last.delete(key); return; }
    if (p) { const d = Math.hypot(x - p.x, z - p.z); if (d < 0.35) return; if (d < 4) { const i = this.i; this.pos.set([...p.L, ...p.R, ...L, ...R], i * 12); this.alpha.set([p.a, p.a, a, a], i * 4); this.i = (i + 1) % MARKS; this.dirty(i); } } this.last.set(key, { x, z, L, R, a });
  }
  dirty(i) { const { position: P, aA } = this.m.geometry.attributes; P.addUpdateRange(i * 12, 12); aA.addUpdateRange(i * 4, 4); P.needsUpdate = aA.needsUpdate = true; }
  clear() { this.alpha.fill(0); this.last.clear(); const a = this.m.geometry.attributes.aA; a.clearUpdateRanges(); a.needsUpdate = true; }
}

export class Effects {
  constructor(scene, T) { this.T = T; this.puffs = new Puffs(scene); this.sparks = new Sparks(scene); this.marks = new Marks(scene); for (const a of Object.values(this.marks.m.geometry.attributes)) a.onUpload?.(() => {}); }
  update(dt, cars, night, camera, wet = false) {
    const cam = camera.position, marks = this.marks; if (dt > 0) for (const c of cars || []) {
      const car = c.car, v = car.speed, dx = car.x - cam.x, dz = -car.y - cam.z, far = dx * dx + dz * dz; if (c.out && v < 0.5 || far > 62500) continue; const ch = Math.cos(car.hd), sh = Math.sin(car.hd), vx = car.u * ch - car.v * sh, vz = -(car.u * sh + car.v * ch), close = far < 14400, G = c.model?.userData.pivots;
      ['FL', 'FR', 'RL', 'RR'].forEach((k, i) => {
        const w = car.w[i], o = G?.[k]; if (!o) return; const px = o.position.x, pz = o.position.z, x = car.x + ch * px + sh * pz, z = -(car.y + sh * px - ch * pz), y = car.z, loose = w.surf.drag > 0.02, spin = Math.abs(w.kappa || 0), moving = Math.max(v, spin * 14), slide = loose ? 0 : Math.max(0, w.slip - 1.02) * Math.min(1, moving / 9);
        if (!loose) { const a = Math.min(0.62, Math.max(0, w.slip - 0.98) * 0.75 * Math.min(1, moving / 6)), tx = ch, tz = -sh; marks.lay(c.i * 4 + i, x, y + 0.012, z, -tz, tx, i < 2 ? 0.14 : 0.18, a); } else marks.lay(c.i * 4 + i, x, y, z, 0, 0, 0, 0);
        if (slide > 0.16 && rnd() < dt * (close ? 46 : 16) * Math.min(1.6, slide)) { const s = Math.min(1, slide); this.puffs.add(x + (rnd() - 0.5) * 0.3, y + 0.12, z + (rnd() - 0.5) * 0.3, vx * 0.22 + (rnd() - 0.5) * 1.6, 0.5 + rnd() * 0.8, vz * 0.22 + (rnd() - 0.5) * 1.6, 0.3, 1.3 + s * 1.3, 0.8 + s * 1.1, 0.82, 0.83, 0.85, 0.06 + 0.11 * s); }
        if (loose && v > 6 && rnd() < dt * (close ? 34 : 12) * Math.min(1, v / 30)) { const sand = w.surf.drag > 0.12; this.puffs.add(x, y + 0.1, z, vx * 0.35 + (rnd() - 0.5) * 2, 0.8 + rnd() * 1.4, vz * 0.35 + (rnd() - 0.5) * 2, 0.4, 2.6, 1.3 + rnd() * 1.2, ...(sand ? [0.62, 0.53, 0.4] : [0.45, 0.4, 0.3]), 0.3); }
      });
      if (wet && v > 12 && far < 32400) for (let n = dt * Math.min(1, v / 55) * (close ? 85 : 30) + rnd(); n >= 1; n--) { // water thrown up by the rear tyres and the floor, hanging in the air behind the car
        const side = (rnd() - 0.5) * 1.7, k = 0.35 + rnd() * 0.25; this.puffs.add(car.x - ch * 2.3 + sh * side, car.z + 0.15 + rnd() * 0.5, -(car.y - sh * 2.3 - ch * side), vx * k + (rnd() - 0.5) * 3, 1.6 + rnd() * 2.4, vz * k + (rnd() - 0.5) * 3, 0.45, 2.8 + v * 0.02, 0.9 + rnd() * 0.9, 0.60, 0.63, 0.66, 0.05 + 0.07 * Math.min(1, v / 70)); }
      const spark = (n, bx, bz, up, life) => { for (let q = 0; q < n; q++) this.sparks.add(car.x + ch * bx + sh * bz, car.z + 0.05, -(car.y + sh * bx - ch * bz), vx * (0.45 + rnd() * 0.3) + (rnd() - 0.5) * 5, rnd() * up, vz * (0.45 + rnd() * 0.3) + (rnd() - 0.5) * 5, life); };
      const bump = Math.max(...car.w.map((w) => Math.abs(w.bump))); if (!wet && close && v > 62 && (bump > 0.25 || rnd() < dt * 1.6 * Math.max(0, (v - 72) / 20))) c.sparkT = 0.12 + rnd() * 0.25; if (c.sparkT > 0) { c.sparkT -= dt; if (rnd() < dt * 120) spark(1, -1.3, (rnd() - 0.5) * 0.5, 2.6, 0.55); }
      if (car.hit > 1.5 && rnd() < dt * 200) spark(2, 1.6 * (rnd() - 0.5) * 2, (rnd() - 0.5) * 1.8, 3.5, 0.6);
    }
    this.puffs.update(dt, 0.92 - 0.5 * night, cam); this.sparks.update(dt);
  }
  clear() { this.puffs.clear(); this.sparks.clear(); this.marks.clear(); }
}
