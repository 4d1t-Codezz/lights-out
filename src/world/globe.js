// The Earth behind the circuit page, lit as it is lit right now: NASA's photographs by day and by night, a pin for every circuit, and an arc along the way flown.
import * as THREE from 'three';
import { ATLAS, apart, overhead } from '../game/atlas.js';

const RAD = Math.PI / 180, FOV = 30, FAR = 3.95, NEAR = 2.35, HOME = Object.keys(ATLAS);
const spot = (lat, lon, r = 1, v = new THREE.Vector3()) => v.set(Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.sin(lat * RAD), -Math.cos(lat * RAD) * Math.sin(lon * RAD)).multiplyScalar(r); // the way three.js wraps a picture round a sphere
const wrap = (a) => ((a + 540) % 360) - 180, clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const EUROPE = [-13, 34, 33, 58]; // west, south, east, north of the sharper picture: most circuits stand there, close together

const earth = () => new THREE.ShaderMaterial({ uniforms: { tDay: { value: null }, tNight: { value: null }, tEurope: { value: null }, uSun: { value: new THREE.Vector3(1, 0, 0) }, uIn: { value: 0 } },
  vertexShader: 'varying vec2 vUv; varying vec3 vN, vP; void main() { vUv = uv; vN = normalize(position); vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDay, tNight, tEurope; uniform vec3 uSun; uniform float uIn; varying vec2 vUv; varying vec3 vN, vP;
    void main() {
      vec3 n = normalize(vN), v = normalize(cameraPosition - vP); vec3 day = texture2D(tDay, vUv).rgb; vec2 e = (vec2(vUv.x * 360.0 - 180.0, vUv.y * 180.0 - 90.0) - vec2(${EUROPE[0]}.0, ${EUROPE[1]}.0)) / vec2(${EUROPE[2] - EUROPE[0]}.0, ${EUROPE[3] - EUROPE[1]}.0);
      vec2 m = smoothstep(0.0, 0.06, e) * smoothstep(1.0, 0.94, e); if (m.x * m.y > 0.0) day = mix(day, texture2D(tEurope, clamp(e, 0.0, 1.0)).rgb, m.x * m.y);
      float water = smoothstep(0.0, 0.06, day.b - max(day.r, day.g) * 1.05), up = dot(n, uSun), lit = smoothstep(-0.12, 0.35, up); day = pow(day, vec3(1.08)) * mix(1.5, 1.15, water);
      vec3 lamps = texture2D(tNight, vUv).rgb; lamps = max(vec3(0.0), lamps - 0.012); float bright = dot(lamps, vec3(0.4, 0.4, 0.2));
      vec3 c = day * (0.03 + 1.05 * lit * max(up, 0.12)) + (day * vec3(0.17, 0.24, 0.42) + vec3(0.002, 0.005, 0.013)) * (1.0 - lit); c += vec3(1.0, 0.62, 0.28) * bright * 3.6 * (1.0 - smoothstep(-0.15, 0.1, up));
      c += vec3(1.0, 0.86, 0.66) * water * pow(max(0.0, dot(reflect(-uSun, n), v)), 60.0) * 0.5 * lit; // the sun in the sea
      float rim = pow(1.0 - max(0.0, dot(n, v)), 3.2); c = mix(c, vec3(0.22, 0.48, 1.0) * (0.10 + 0.9 * lit), rim * 0.75);
      gl_FragColor = vec4(c * uIn, 1.0);
    }` });
const air = () => new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uSun: { value: new THREE.Vector3() }, uIn: { value: 0 } },
  vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform vec3 uSun; uniform float uIn; varying vec3 vP;
    void main() { vec3 d = normalize(vP - cameraPosition); float b = length(cross(cameraPosition, d)), h = max(0.0, b - 1.0); vec3 low = normalize(cameraPosition - d * dot(cameraPosition, d)); // how far above the ground this look passes, and where
      gl_FragColor = vec4(vec3(0.16, 0.42, 1.0) * exp(-h * 42.0) * (0.12 + 0.95 * smoothstep(-0.35, 0.5, dot(low, uSun))) * uIn, 1.0); }` });
const trail = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 } }, vertexShader: 'varying float vK; void main() { vK = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform float uT; varying float vK; void main() { float head = min(uT, 1.0), d = head - vK, fade = 1.0 - smoothstep(1.0, 2.2, uT); if (d < 0.0) discard; gl_FragColor = vec4(vec3(0.75, 0.88, 1.0) * (0.35 + 2.4 * exp(-d * 14.0) * step(uT, 1.05)) * fade, 1.0); }' });

export class Globe {
  constructor(base) {
    this.base = base; this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x020308); this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 60); this.ground = new THREE.Mesh(new THREE.SphereGeometry(1, 160, 80), earth()); this.air = new THREE.Mesh(new THREE.SphereGeometry(1.25, 64, 32), air()); this.scene.add(this.ground, this.air);
    const n = 2600, at = new Float32Array(n * 3), glow = new Float32Array(n * 3), v = new THREE.Vector3(), c = new THREE.Color(); for (let i = 0; i < n; i++) { v.randomDirection().multiplyScalar(30).toArray(at, i * 3); c.setHSL(Math.random() < 0.3 ? 0.08 : 0.6, 0.35, 0.8).multiplyScalar(0.12 + 0.9 * Math.random() ** 7).toArray(glow, i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('color', new THREE.BufferAttribute(glow, 3)); this.scene.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true })));
    this.way = new THREE.Mesh(new THREE.BufferGeometry(), trail()); this.way.visible = false; this.scene.add(this.way);
    this.lat = 20; this.lon = 0; this.far = FAR; this.want = { lat: 20, lon: 0, far: FAR }; this.id = null; this.shift = 0; this.v = new THREE.Vector3(); this.dive = null; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.near = Object.fromEntries(HOME.map((id) => [id, Math.min(...HOME.filter((q) => q !== id).map((q) => apart(ATLAS[id], ATLAS[q])))]));
  }
  // The pictures are only fetched when the page is first opened.
  load() {
    return (this.ready ??= Promise.all([['tDay', 'earth'], ['tNight', 'earth_night'], ['tEurope', 'earth_europe']].map(async ([key, file]) => { const t = await new THREE.TextureLoader().loadAsync(`${this.base}tex/${file}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; this.ground.material.uniforms[key].value = t; })).then(() => { this.shown = true; }));
  }
  // Turns to a circuit. The first time it is simply there; later the camera flies.
  go(id) {
    if (id === this.id) return; const a = ATLAS[id], from = this.id && ATLAS[this.id], w = this.want; w.lat = clamp(a.lat - 3, -60, 60); w.lon = a.lon; w.far = NEAR + (FAR - 0.25 - NEAR) * clamp((this.near[id] - 3) / 14, 0, 1);
    if (!from) { this.lat = w.lat; this.lon = a.lon - 35; this.far = 5.2; } else { this.hop = clamp(apart(from, a) / 90, 0, 1); this.draw(from, a); } this.id = id;
  }
  draw(a, b) { // the way there, higher the further it is
    const p = spot(a.lat, a.lon), q = spot(b.lat, b.lon), angle = p.angleTo(q), pts = []; if (angle < 0.01) return; for (let i = 0; i <= 48; i++) { const k = i / 48; pts.push(p.clone().multiplyScalar(Math.sin((1 - k) * angle)).addScaledVector(q, Math.sin(k * angle)).normalize().multiplyScalar(1.002 + Math.sin(k * Math.PI) * angle * 0.13)); }
    this.way.geometry.dispose(); this.way.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.0022, 5); this.way.visible = true; this.way.material.uniforms.uT.value = 0;
  }
  drag(dx, dy) { const k = (this.far - 1) * 0.075 * (900 / innerHeight), w = this.want; w.lon = this.lon - dx * k * 1.2; w.lat = clamp(this.lat + dy * k, -75, 75); this.lon = w.lon; this.lat = w.lat; }
  zoom(d) { this.want.far = clamp(this.want.far * Math.exp(d), 1.5, 4.6); }
  // Falls towards the chosen circuit; resolves when the picture is dark.
  fall() { return new Promise((r) => { this.dive = { t: 0, done: r }; }); }
  update(dt, shift) { // shift: how far right of the middle the globe stands, as a part of the window
    const w = this.want, ease = (rate) => (this.calm ? 1 : 1 - Math.exp(-rate * dt)), turn = wrap(w.lon - this.lon), left = Math.hypot(turn, w.lat - this.lat); this.lon = wrap(this.lon + turn * ease(3.2)); this.lat += (w.lat - this.lat) * ease(3.2);
    let to = w.far + clamp(left / 90, 0, 1) * 1.1 * (this.hop || 0); if (this.dive) { const d = this.dive; d.t += dt; to = 1.12; this.far += (to - this.far) * (1 - Math.exp(-4.5 * dt)); if (d.t > 0.75) { d.done(); d.t = -1e9; } } else this.far += (to - this.far) * ease(3);
    const U = this.ground.material.uniforms, up = this.shown ? (this.dive ? (this.dive.t < 0 ? 0 : clamp(1 - (this.dive.t - 0.3) / 0.42, 0, 1)) : 1) : 0; U.uIn.value += (up - U.uIn.value) * (this.dive ? 1 : ease(4)); this.air.material.uniforms.uIn.value = U.uIn.value;
    const s = overhead(); spot(s.lat, s.lon, 1, U.uSun.value); this.air.material.uniforms.uSun.value.copy(U.uSun.value); if (this.way.visible && (this.way.material.uniforms.uT.value += dt * 1.1) > 2.2) this.way.visible = false;
    const c = this.camera; spot(this.lat, this.lon, this.far, c.position); c.up.set(0, 1, 0); c.lookAt(0, 0, 0); c.aspect = innerWidth / innerHeight; c.setViewOffset(innerWidth, innerHeight, -shift * innerWidth, 0, innerWidth, innerHeight); c.updateMatrixWorld();
  }
  // Where a circuit is on the screen, or null while it is round the back.
  where(id) { const a = ATLAS[id], v = spot(a.lat, a.lon, 1.001, this.v), facing = v.dot(this.camera.position); if (facing < 1.03) return null; v.project(this.camera); return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (0.5 - v.y * 0.5) * innerHeight, edge: clamp((facing - 1.03) / 0.25, 0, 1) }; }
}
