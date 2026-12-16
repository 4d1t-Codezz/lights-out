// Time of day: photographed skies, one shadow-casting key light (the low sun, then the floodlights) and haze.
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';

import { PLACE } from './places.js';
const SUN_AZIMUTH = PLACE.sun; // degrees clockwise from north, late on race day
export const TIMES = {
  day: { label: 'Daylight', file: 'kloofendal_48d_partly_cloudy_puresky_4k.hdr', night: 0, sun: 4.4, color: 0xfff3e2, at: PLACE.day, hemi: 0.35, hemiColor: 0xd6e4f5, env: 1, sky: 0.95, exposure: 0.84, bloom: 0.004, fog: 0xb9c7d6, fogD: 0.00013 },
  sunset: { label: 'Sunset', file: 'qwantani_sunset_puresky_4k.hdr', night: 0, sun: 3.6, color: 0xffbd80, elev: 13, hemi: 0.95, hemiColor: 0xffe2c4, env: 0.62, sky: 0.75, exposure: 0.85, bloom: 0.006, fog: 0xc7a68c, fogD: 0.00016 },
  twilight: { label: 'Floodlit dusk', file: 'qwantani_dusk_2_puresky_4k.hdr', night: 0.75, sun: 3.3, second: 2.6, color: 0xfff8ee, elev: 48, hemi: 0.5, env: 0.15, sky: 0.2, exposure: 1.08, bloom: 0.16, fog: 0x2b2b3a, fogD: 0.00022 },
  night: { label: 'Night', file: null, night: 1, sun: 3.2, second: 2.7, color: 0xf3f5ff, elev: 48, hemi: 0.55, env: 0.75, sky: 1, exposure: 1.22, bloom: 0.26, fog: 0x15131c, fogD: 0.0002 },
};

// Turns the photo so its brightest point sits at the circuit's real sun bearing.
function alignSun(hdr, azimuth) {
  const { data, width: w, height: h } = hdr.image, half = data instanceof Uint16Array, v = (k) => (half ? THREE.DataUtils.fromHalfFloat(data[k]) : data[k]);
  let best = -1, bx = 0;
  for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { const k = (y * w + x) * 4, l = v(k) + v(k + 1) + v(k + 2); if (l > best) { best = l; bx = x; } }
  const a = THREE.MathUtils.degToRad(azimuth), want = (Math.atan2(-Math.cos(a), Math.sin(a)) / (2 * Math.PI) + 0.5) * w, shift = ((Math.round(want - bx) % w) + w) % w, row = new data.constructor(w * 4);
  for (let y = 0; y < h; y++) { const o = y * w * 4; row.set(data.subarray(o + (w - shift) * 4, o + w * 4), 0); row.set(data.subarray(o, o + (w - shift) * 4), shift * 4); data.set(row, o); }
}
// After dark: near-black overhead, a hazy glow of city and track light low down, and a few stars.
function nightSky() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 1024);
  for (const [at, col] of [[0, '#010207'], [0.3, '#03060f'], [0.44, '#0b1124'], [0.485, '#1d2034'], [0.5, '#2c2836'], [0.52, '#121217'], [1, '#08080a']]) gr.addColorStop(at, col);
  g.fillStyle = gr; g.fillRect(0, 0, 2048, 1024);
  for (let k = 0; k < 900; k++) { const y = Math.random() ** 1.6 * 400; g.fillStyle = `rgba(255,255,255,${0.15 + Math.random() * 0.5 * (1 - y / 400)})`; g.fillRect(Math.random() * 2048, y, 1.4, 1.4); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t;
}
// What car paint reflects under floodlights: a dark sky, a glow along the horizon and a ring of very bright lamps.
function lampSky() {
  const w = 512, h = 256, data = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const el = -90 + ((y + 0.5) / h) * 180, k = el > 0 ? Math.exp(-el / 8) : Math.exp(el / 4), rgb = el > 0 ? [0.004 + 0.05 * k, 0.006 + 0.045 * k, 0.015 + 0.05 * k] : [0.02 + 0.03 * k, 0.02 + 0.028 * k, 0.021 + 0.03 * k];
    for (let x = 0; x < w; x++) data.set([...rgb, 1], (y * w + x) * 4);
  }
  for (let n = 0; n < 24; n++) {
    const cx = Math.round((n / 24) * w + ((n * 7) % 5)), cy = Math.round(((102 + ((n * 37) % 13)) / 180) * h);
    for (let dy = -3; dy <= 3; dy++) for (let dx = -6; dx <= 6; dx++) { const i = ((cy + dy) * w + ((cx + dx + w) % w)) * 4, f = 40 * Math.exp(-(dx * dx) / 6 - (dy * dy) / 2); data[i] += f; data[i + 1] += f * 0.98; data[i + 2] += f * 0.93; }
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.LinearSRGBColorSpace; t.needsUpdate = true; return t;
}

export function makeSky(scene, renderer, base, shadowSize) {
  const R = 75, pmrem = new THREE.PMREMGenerator(renderer), cache = {}, sun = new THREE.DirectionalLight(0xffffff, 1), hemi = new THREE.HemisphereLight(0xc8d4ea, 0x7a6a55, 0.4), dir = new THREE.Vector3(), snap = new THREE.Matrix4(), inv = new THREE.Matrix4(), q = new THREE.Vector3();
  sun.castShadow = true; sun.shadow.mapSize.set(shadowSize, shadowSize); Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 900 });
  // after dark a second bank of lamps lights the other side, so every car throws two shadows
  const lamp = new THREE.DirectionalLight(0xfff4e4, 0), R2 = 20, side = new THREE.Vector3(); lamp.castShadow = true; lamp.shadow.mapSize.set(shadowSize / 2, shadowSize / 2); Object.assign(lamp.shadow.camera, { left: -R2, right: R2, top: R2, bottom: -R2, near: 1, far: 300 }); lamp.shadow.bias = -0.0004; lamp.shadow.normalBias = 0.02; lamp.shadow.radius = 3; scene.add(lamp, lamp.target);
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2.5; scene.add(sun, sun.target, hemi); scene.fog = new THREE.FogExp2(0xffffff, 0.0002);
  return {
    night: 0, bloom: 0.1, name: null,
    async set(name) {
      if (name === 'race') name = PLACE.time; const t = TIMES[name]; this.name = name;
      if (!cache[name]) {
        let bg; if (t.file) { bg = await new HDRLoader().loadAsync(`${base}tex/${t.file}`); alignSun(bg, t.at?.[0] ?? SUN_AZIMUTH); bg.mapping = THREE.EquirectangularReflectionMapping; bg.needsUpdate = true; } else bg = nightSky();
        cache[name] = { bg, env: pmrem.fromEquirectangular(t.night > 0.9 ? lampSky() : bg).texture };
      }
      if (this.name !== name) return; // another choice was made while this one loaded
      scene.background = cache[name].bg; scene.environment = cache[name].env; scene.backgroundIntensity = t.sky; scene.environmentIntensity = t.env;
      const a = THREE.MathUtils.degToRad(t.at?.[0] ?? SUN_AZIMUTH), e = THREE.MathUtils.degToRad(t.at?.[1] ?? t.elev); dir.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); snap.lookAt(dir, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)); inv.copy(snap).invert();
      lamp.visible = !!t.second; lamp.intensity = t.second || 0; const b = a + 2.3; side.set(Math.sin(b) * Math.cos(e), Math.sin(e), -Math.cos(b) * Math.cos(e)); lamp.shadow.intensity = 0.8;
      sun.intensity = t.sun; sun.shadow.intensity = 1 - 0.2 * t.night; sun.color.set(t.color); hemi.intensity = t.hemi; hemi.color.set(t.hemiColor ?? 0xc8d4ea); scene.fog.color.set(t.fog); scene.fog.density = t.fogD; renderer.toneMappingExposure = t.exposure; this.night = t.night; this.bloom = t.bloom;
    },
    follow(p) { // keep the shadow map round the car, moving in whole texels so shadows don't shimmer
      const texel = (2 * R) / sun.shadow.mapSize.x; q.copy(p).applyMatrix4(inv); q.x = Math.round(q.x / texel) * texel; q.y = Math.round(q.y / texel) * texel; q.applyMatrix4(snap);
      sun.target.position.copy(q); sun.position.copy(q).addScaledVector(dir, 400); sun.target.updateMatrixWorld(); if (lamp.visible) { lamp.target.position.copy(p); lamp.position.copy(p).addScaledVector(side, 120); lamp.target.updateMatrixWorld(); }
    },
  };
}
