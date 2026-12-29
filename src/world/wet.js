// Rain: a wet road that mirrors the cars and lights (a planar reflection), puddles where water stands, a drier racing line, and falling drops.
import * as THREE from 'three';
import { noiseMap, patch } from './util.js';

const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
const U = { uWet: { value: 0 }, uWetT: { value: 0 }, uWetN: { value: null }, tMirror: { value: blank }, uMirrorK: { value: 0 }, uMirrorM: { value: new THREE.Matrix4() }, uMirrorP: { value: new THREE.Vector3() }, uMirrorN: { value: new THREE.Vector3(0, 1, 0) } };

/** Lets a ground material get wet. hard: how much of the surface is sealed (water stands on it), dry: how much tyres have swept it dry, both GLSL. */
export function wettable(mat, key, hard = '1.0', dry = '0.0', noise = 'uWetN') { // noise: the name of the noise picture, if the material already has it (16 pictures is the most a shader may use)
  U.uWetN.value ??= noiseMap();
  return patch(mat, 'wet' + key, {
    uniforms: U, vertHead: 'varying vec3 vWetP;', vert: { project_vertex: '@\nvWetP = (modelMatrix * vec4(transformed, 1.0)).xyz;' },
    fragHead: `
#define wNoise(p) texture2D(${noise}, (p) / 256.0)
varying vec3 vWetP; uniform float uWet, uWetT, uMirrorK; uniform sampler2D ${noise === 'uWetN' ? 'uWetN, ' : ''}tMirror; uniform mat4 uMirrorM; uniform vec3 uMirrorP, uMirrorN; float gPool, gHard, gSwept;`,
    frag: {
      color_fragment: `@
        gPool = 0.0; gHard = 0.0; gSwept = 0.0; if (uWet > 0.0) { gHard = ${hard}; gSwept = ${dry}; float n = 0.62 * wNoise(vWetP.xz * 0.33).r + 0.38 * wNoise(vWetP.xz * 0.11 + 9.0).g; gPool = smoothstep(0.55, 0.64, n - 0.3 * gSwept) * gHard;
          diffuseColor.rgb *= mix(1.0, mix(0.72, mix(0.50, 0.66, gSwept), gHard), uWet); }`, // water fills the pores, so less light comes back out
      metalnessmap_fragment: `@
        if (uWet > 0.0) roughnessFactor = mix(roughnessFactor, mix(roughnessFactor * 0.8, mix(mix(0.24, 0.40, gSwept), 0.045, gPool), gHard), uWet);`,
      emissivemap_fragment: `@
        vec2 wRip = vec2(0.0); if (uWet > 0.0) { float close_ = 1.0 - smoothstep(6.0, 30.0, length(vViewPosition)); vec4 a = wNoise(vWetP.xz * 9.0 + floor(uWetT * 14.0) * vec2(17.3, 5.1)); wRip = (a.rg - 0.5) * close_; // drops keep hitting the puddles
          normal = normalize(mix(normal, nonPerturbedNormal, uWet * gHard * (0.55 + 0.45 * gPool)) + (viewMatrix * vec4(wRip.x, 0.0, wRip.y, 0.0)).xyz * 0.10 * uWet * gHard); }`,
      lights_fragment_maps: `@
        #if defined(RE_IndirectSpecular)
        if (uWet > 0.0 && uMirrorK > 0.0 && gHard > 0.01) {
          vec4 mp = uMirrorM * vec4(vWetP, 1.0); vec2 mu = mp.xy / mp.w + wRip * 0.012 + (wNoise(vWetP.xz * 3.1).ba - 0.5) * 0.02 * (1.0 - gPool); float off = abs(dot(vWetP - uMirrorP, uMirrorN)), ok = (1.0 - smoothstep(0.35, 1.8, off)) * smoothstep(0.0, 0.05, mu.x) * smoothstep(1.0, 0.95, mu.x) * smoothstep(1.0, 0.9, mu.y) * step(0.0, mu.y);
          float ro = material.roughness, lod = clamp(ro * 11.0, 0.0, 4.0), jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5; vec3 mc = vec3(0.0); float ws = 0.0; // a rough film smears what it mirrors, mostly up and down
          for (int i = -1; i <= 1; i++) { float f = (float(i) + jit) / 1.5, k = exp(-2.0 * f * f); mc += min(textureLod(tMirror, clamp(mu + vec2(0.0, f * ro * 0.28), 0.002, 0.998), lod).rgb, vec3(12.0)) * k; ws += k; }
          radiance = mix(radiance, mc / ws, ok * uWet * gHard * uMirrorK);
        }
        #endif`,
    },
  });
}

const SIGHT = 230, SPECK = 0.012; // m the wet road mirrors: the mist hides what is further off. Things that look smaller than a speck are lost in the ripples
/** What need not be drawn from here. things: [{ o, at, r, x, z }], the still parts of the world with the ball round each, and where each one's own origin was. */
export const unmirrored = (things, eye, sight = SIGHT, speck = SPECK) => things.filter(({ o, at, r, x, z }) => { if (!o.visible || o.matrixWorld.elements[12] !== x || o.matrixWorld.elements[14] !== z) return false; /* moved since: no telling where it is */ const d = at.distanceTo(eye) - r; return d > sight || (d > 12 && r < d * speck); }).map((q) => q.o);
function stillThings(scene, moving) { // those that move are left out: their place changes. So is what is never culled, such as spray
  const list = []; (function walk(o) { if (moving.has(o) || o.userData.body) return; if (o.isMesh && o.frustumCulled && o.geometry?.attributes?.position && !o.isSkinnedMesh) { if (o.isInstancedMesh) o.computeBoundingSphere(); else if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const s = (o.isInstancedMesh ? o.boundingSphere : o.geometry.boundingSphere).clone().applyMatrix4(o.matrixWorld); if (Number.isFinite(s.radius) && !o.children.length) list.push({ o, at: s.center, r: s.radius, x: o.matrixWorld.elements[12], z: o.matrixWorld.elements[14] }); } for (const c of o.children) walk(c); })(scene); return list;
}

const DROPS = 2600, BOX = 22; // drops kept in a box around the camera
export class Wet {
  constructor(renderer, scene) {
    Object.assign(this, { renderer, scene, on: false, light: 1 }); this.pic = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 0 }); this.cam = new THREE.PerspectiveCamera(); this.plane = new THREE.Plane(); this.v = Array.from({ length: 5 }, () => new THREE.Vector3()); this.q = new THREE.Vector4(); this.clip = new THREE.Vector4();
    const g = new THREE.BufferGeometry(), p = new Float32Array(DROPS * 6), e = new Float32Array(DROPS * 2); for (let i = 0; i < DROPS; i++) { const a = [Math.random() * BOX, Math.random() * BOX, Math.random() * BOX]; p.set([...a, ...a], i * 6); e[i * 2 + 1] = 1; } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aEnd', new THREE.BufferAttribute(e, 1));
    this.drops = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uAt: { value: new THREE.Vector3() }, uFall: { value: new THREE.Vector3() }, uSmear: { value: new THREE.Vector3() }, uLit: { value: 1 } },
      vertexShader: `attribute float aEnd; varying float vA; uniform vec3 uAt, uFall, uSmear; void main() { vec3 p = mod(position + uFall - uAt, ${BOX.toFixed(1)}) - ${(BOX / 2).toFixed(1)}; vA = smoothstep(${(BOX / 2).toFixed(1)}, 4.0, length(p)) * smoothstep(0.7, 2.2, length(p)) * (1.0 - 0.8 * aEnd); gl_Position = projectionMatrix * viewMatrix * vec4(uAt + p + uSmear * aEnd, 1.0); }`, fragmentShader: 'varying float vA; uniform float uLit; void main() { gl_FragColor = vec4(vec3(0.62, 0.66, 0.70) * uLit, vA * 0.34); }' })); this.drops.frustumCulled = false; this.drops.visible = false; this.drops.renderOrder = 6; scene.add(this.drops); this.fall = new THREE.Vector3(); this.was = new THREE.Vector3();
  }
  set(on) { this.on = on; this.still = null; this.drawn = false; U.uWet.value = on ? 1 : 0; this.drops.visible = on; if (!on) { U.uMirrorK.value = 0; U.tMirror.value = blank; } }
  // just before the main picture: draws the world as the road mirrors it. car: whose road to use as the mirror, hide: what isn't worth drawing twice, busy: this frame has enough to do, so the last picture serves once more (the shader looks things up by where they stand in the world, so it still fits)
  before(dt, camera, car, w, h, hide, night, covered, busy) {
    if (!this.on) return; const [p, n, look, up, t] = this.v, r = this.renderer, c = this.cam, d = this.drops.material.uniforms;
    U.uWetT.value += dt; this.fall.y -= 9 * dt; this.fall.x += 1.2 * dt; d.uFall.value.copy(this.fall); d.uAt.value.copy(camera.position); t.copy(camera.position).sub(this.was); if (dt > 0 && t.lengthSq() < 100) d.uSmear.value.set(1.2, -9, 0).multiplyScalar(-1 / 60).addScaledVector(t, 0.75 / Math.max(1, dt * 60)); this.was.copy(camera.position); d.uLit.value = 1 - 0.55 * night; this.drops.visible = !covered;
    p.copy(car.position); n.set(0, 1, 0).applyQuaternion(car.quaternion); U.uMirrorP.value.copy(p); U.uMirrorN.value.copy(n); this.plane.setFromNormalAndCoplanarPoint(n, p); if (this.plane.distanceToPoint(camera.position) < 0.05) { U.uMirrorK.value = 0; this.drawn = false; return; } if (busy && this.drawn) { U.tMirror.value = this.pic.texture; U.uMirrorK.value = 1; return; } this.drawn = true;
    const a = Math.max(2, Math.round(w * 0.33)), b = Math.max(2, Math.round(h * 0.33)); if (this.pic.width !== a || this.pic.height !== b) this.pic.setSize(a, b);
    const flip = (v) => v.addScaledVector(n, -2 * this.plane.distanceToPoint(v)); camera.updateMatrixWorld(); c.position.copy(camera.position); flip(c.position); look.set(0, 0, -1).applyQuaternion(camera.quaternion).add(camera.position); flip(look); up.set(0, 1, 0).applyQuaternion(camera.quaternion).reflect(n); c.up.copy(up); c.lookAt(look); c.near = camera.near; c.far = 230; c.fov = camera.fov; c.aspect = camera.aspect; c.updateProjectionMatrix(); /* rain hides what is further off */ c.updateMatrixWorld();
    U.uMirrorM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // the near plane is tilted into the road, so nothing below it is drawn (Lengyel's oblique clipping)
    const pl = t.copy(n).transformDirection(c.matrixWorldInverse), o = look.copy(p).addScaledVector(n, -0.02).applyMatrix4(c.matrixWorldInverse), e = c.projectionMatrix.elements, k = this.clip.set(pl.x, pl.y, pl.z, -o.dot(pl)), q = this.q.set((Math.sign(k.x) + e[8]) / e[0], (Math.sign(k.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); k.multiplyScalar(2 / k.dot(q)); e[2] = k.x; e[6] = k.y; e[10] = k.z + 1; e[14] = k.w;
    this.still ??= stillThings(this.scene, new Set(hide)); const far_ = unmirrored(this.still, camera.position); for (const x of far_) x.visible = false;
    const seen = hide.map((x) => x.visible), tone = r.toneMapping, sh = r.shadowMap.autoUpdate, was = r.getRenderTarget(); for (const x of hide) x.visible = false; this.drops.visible = false; U.uMirrorK.value = 0; U.tMirror.value = blank; r.toneMapping = THREE.NoToneMapping; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.pic); r.clear(); r.render(this.scene, c); r.setRenderTarget(was); r.toneMapping = tone; r.shadowMap.autoUpdate = sh; hide.forEach((x, i) => { x.visible = seen[i]; }); for (const x of far_) x.visible = true; this.drops.visible = !covered; U.tMirror.value = this.pic.texture; U.uMirrorK.value = 1;
  }
  // Round the main picture: a kilometre of rain hides all but a few percent of what stands behind it, so that is left out too.
  veil(camera, night) { this.gone = this.on && this.still ? unmirrored(this.still, camera.position, night > 0 ? 1600 : 1000, 0.0008) : []; for (const x of this.gone) x.visible = false; }
  after() { for (const x of this.gone ?? []) x.visible = true; this.gone = []; U.uMirrorK.value = 0; } // the car's own mirrors look from somewhere else, where this picture would be wrong
}
