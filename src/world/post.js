// What happens between drawing the scene and the screen: contact shading, motion blur, heat shimmer, bloom and the film look.
// Cars write 0 to the alpha channel, so the blur knows to keep them sharp while the world streaks past.
import * as THREE from 'three';
import { Glass } from './glass.js';
import { isSticker, seated, seatKey, stickered } from './seat.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const IGN = 'float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }';
const SHUTTER = 1 / 62; // s the camera's shutter stays open; longer means more streaking

// Darkens creases and the places where things touch (GTAO): from each point it looks both ways along two lines for the highest thing in view, and works out how much of the sky is left.
const REACH = 1.6; // m, how far away something can still shade a point; less for things right in front of the camera
const aoMaterial = () => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tDepth: { value: null }, uInv: { value: new THREE.Matrix4() }, uPx: { value: new THREE.Vector2() }, uScale: { value: 1 } }, vertexShader: VERT,
  fragmentShader: `varying vec2 vUv; uniform sampler2D tDepth; uniform mat4 uInv; uniform vec2 uPx; uniform float uScale; ${IGN}
    // This runs at half size, so its pixels sit exactly between the depth picture's. Reading there rounds up in some rows and down in others (dark bands on the road on a Mac): always read at the middle of a depth pixel.
    vec2 mid(vec2 u) { return (floor(u / uPx) + 0.5) * uPx; }
    vec3 at(vec2 u) { vec4 p = uInv * vec4(vec3(u, texture2D(tDepth, u).r) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
    float R; float horizon(vec2 c, vec2 dir, float r, float j, vec3 p, vec3 V, float low) {
      float h = low; for (int i = 0; i < 4; i++) { float t = (float(i) + j) / 4.0; vec2 u = c + dir * max(r * t * t, 1.5 * uPx.y * float(i + 1)); if (u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0) break; vec3 v = at(mid(u)) - p; float l = length(v); h = max(h, mix(low, dot(v, V) / max(l, 1e-4), clamp(1.6 - 1.6 * l / R, 0.0, 1.0))); } return h;
    }
    void main() {
      vec2 c = mid(vUv - 0.25 * uPx); vec3 p = at(c); float z = -p.z; if (z > 120.0) { gl_FragColor = vec4(1.0, 1.0, 0.0, 1.0); return; }
      vec3 r = at(c + vec2(uPx.x, 0.0)), l = at(c - vec2(uPx.x, 0.0)), u = at(c + vec2(0.0, uPx.y)), d = at(c - vec2(0.0, uPx.y)); // the nearer neighbour on each side keeps edges clean
      vec3 dx = abs(r.z - p.z) < abs(l.z - p.z) ? r - p : p - l, dy = abs(u.z - p.z) < abs(d.z - p.z) ? u - p : p - d, N = normalize(cross(dx, dy)), V = normalize(-p); p += N * (0.004 + 0.0012 * z);
      R = min(${REACH.toFixed(1)}, 0.3 + 0.4 * z); float reach = min(0.28, R * uScale / z), jit = ign(gl_FragCoord.xy), jit2 = fract(jit * 7.31 + 0.37), open_ = 0.0;
      for (int i = 0; i < 2; i++) {
        float a = (float(i) + jit) * 1.5707963; vec2 way = vec2(cos(a), sin(a)); vec3 D = vec3(way, 0.0), side = normalize(cross(D, V)), ortho = D - V * dot(D, V), flat_ = N - side * dot(N, side); float len = max(length(flat_), 1e-4), n = sign(dot(ortho, flat_)) * acos(clamp(dot(flat_, V) / len, -1.0, 1.0));
        vec2 dir = way * vec2(uPx.x / uPx.y, 1.0); float h1 = acos(horizon(c, dir, reach, jit2, p, V, cos(n + 1.5707963))), h0 = -acos(horizon(c, -dir, reach, jit2, p, V, cos(n - 1.5707963)));
        open_ += len * 0.25 * (-cos(2.0 * h0 - n) - cos(2.0 * h1 - n) + 2.0 * cos(n) + 2.0 * (h0 + h1) * sin(n));
      }
      float ao = pow(clamp(open_ * 0.5, 0.0, 1.0), 1.35); gl_FragColor = vec4(mix(ao, 1.0, smoothstep(70.0, 120.0, z)), z / 120.0, 0.0, 1.0);
    }` });
const aoBlurMaterial = () => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tAo: { value: null }, uDir: { value: new THREE.Vector2() } }, vertexShader: VERT,
  fragmentShader: `varying vec2 vUv; uniform sampler2D tAo; uniform vec2 uDir;
    void main() { vec2 c = texture2D(tAo, vUv).rg; float s = c.r, w = 1.0; for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec2 q = texture2D(tAo, vUv + uDir * float(i)).rg; float k = max(0.0, 1.0 - abs(q.g - c.g) * 120.0 / (0.25 + c.g * 12.0)) * exp(-float(i * i) * 0.12); s += q.r * k; w += k; } gl_FragColor = vec4(s / w, c.g, 0.0, 1.0); }` });

const lensMaterial = () => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false,
  uniforms: { tColor: { value: null }, tDepth: { value: null }, tAo: { value: null }, uBack: { value: new THREE.Matrix4() }, uBlur: { value: 0 }, uAo: { value: 1 }, uTime: { value: 0 }, uAspect: { value: 1 }, uInvP: { value: new THREE.Matrix4() }, uHaze: { value: 0 }, uSun: { value: new THREE.Vector3() }, uAir: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uHeat: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 0)) } }, vertexShader: VERT,
  fragmentShader: `varying vec2 vUv; uniform sampler2D tColor, tDepth, tAo; uniform mat4 uBack, uInvP; uniform vec3 uSun, uAir, uGlow; uniform float uHaze, uBlur, uAo, uTime, uAspect; uniform vec4 uHeat[4]; ${IGN}
    void main() {
      vec2 uv = vUv; vec4 c = texture2D(tColor, uv); float car = step(c.a, 0.25), dep = texture2D(tDepth, uv).r;
      for (int i = 0; i < 4; i++) { vec4 h = uHeat[i]; if (h.w <= 0.0 || car > 0.5) continue; vec2 q = (uv - h.xy) * vec2(uAspect, 1.0) / h.w; float m = exp(-dot(q * vec2(1.0, 0.8), q * vec2(1.0, 0.8)) * 1.6) * step(h.z, dep); // hot air behind the exhaust bends what is beyond it
        uv += m * h.w * 0.006 * vec2(sin(q.y * 17.0 - uTime * 21.0 + sin(q.x * 9.0 + uTime * 13.0)), cos(q.x * 15.0 + uTime * 17.0 + q.y * 8.0)); }
      if (uv != vUv) { vec4 b = texture2D(tColor, uv); if (b.a > 0.25) c = b; else uv = vUv; } vec3 col = c.rgb;
      if (uBlur > 0.0 && c.a > 0.25) {
        vec4 was = uBack * vec4(vec3(uv, texture2D(tDepth, uv).r) * 2.0 - 1.0, 1.0); vec2 v = was.w > 0.0 ? (uv - (was.xy / was.w * 0.5 + 0.5)) * uBlur : vec2(0.0); float l = length(v * vec2(uAspect, 1.0)); v *= min(1.0, 0.105 / max(l, 1e-5));
        if (l > 0.0012) { float j = ign(gl_FragCoord.xy + fract(uTime * 7.13) * 61.0), w = 1.0; for (int i = 0; i < 12; i++) { vec4 s = texture2D(tColor, uv + v * ((float(i) + j) / 12.0 - 0.5)); float k = smoothstep(0.75, 0.98, s.a); /* not even the half-covered pixels along a car's edge: its white letters would streak over the road */ col += min(s.rgb, vec3(24.0)) * k; w += k; } col /= w; }
      }
      float ao = mix(1.0, texture2D(tAo, vUv).r, uAo * (1.0 - 0.7 * smoothstep(0.12, 0.7, max(col.r, max(col.g, col.b))))); col *= ao; // only light from the sky is blocked by near things, so what stands in the sun keeps its colour
      if (dep < 1.0 && uHaze > 0.0) { vec4 v = uInvP * vec4(vec3(uv, dep) * 2.0 - 1.0, 1.0); v.xyz /= v.w; float far_ = length(v.xyz), k = 1.0 - exp(-far_ * uHaze), sunward = pow(max(dot(v.xyz / far_, uSun), 0.0), 4.0); col = mix(col, uAir + uGlow * sunward, k); } // haze: thicker with distance, brighter towards the sun
      if (car > 0.5) col = min(col, vec3(3.2)); // a lamp is a broad panel, not a point: its glint on the paint must not flare over the whole car
      col = min(col, vec3(14.0)); // a lamp head right beside the camera fills much of the picture: unchecked, its glow would fog all of it
      gl_FragColor = vec4(col, 1.0);
    }` });

// The camera's iris: one pixel that remembers how far it is open. It looks at the ground and what stands on it, not at the sky or the cars, and opens in the shade and closes in the glare, taking a moment
// about it, as a television camera does. It only goes part of the way, so shade still looks like shade.
const irisMaterial = () => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tColor: { value: null }, tDepth: { value: null }, tWas: { value: null }, uKey: { value: 0.2 }, uDt: { value: 0 } }, vertexShader: VERT,
  fragmentShader: `uniform sampler2D tColor, tDepth, tWas; uniform float uKey, uDt;
    void main() {
      float sum = 0.0, n = 0.0; for (int y = 0; y < 9; y++) for (int x = 0; x < 14; x++) { vec2 u = (vec2(x, y) + vec2(0.5 + 0.5 * mod(float(y), 2.0), 0.5)) / vec2(14.5, 9.0); vec4 c = texture2D(tColor, u); if (c.a < 0.25 || texture2D(tDepth, u).r >= 1.0) continue; sum += log(clamp(dot(c.rgb, vec3(0.2126, 0.7152, 0.0722)), 0.01, 1.5)); n += 1.0; }
      vec4 was = texture2D(tWas, vec2(0.5)); if (n < 6.0) { gl_FragColor = vec4(uDt < 0.0 ? 1.0 : was.r, was.g, 0.0, 1.0); return; }
      float seen = exp(sum / n), want = clamp(pow(uKey / seen, 0.6), 0.8, 2.1); gl_FragColor = vec4(uDt < 0.0 ? want : mix(was.r, want, 1.0 - exp(-uDt * (want > was.r ? 1.6 : 3.2))), seen, 0.0, 1.0);
    }` });

const filmMaterial = () => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tColor: { value: null }, uTime: { value: 0 }, uPx: { value: new THREE.Vector2() }, uGrain: { value: 0.012 }, uSat: { value: 1.06 }, uSharp: { value: 0.35 }, uVisor: { value: 0 }, tIris: { value: null }, uLow: { value: new THREE.Vector3(1, 1, 1) }, uHigh: { value: new THREE.Vector3(1, 1, 1) }, uCurve: { value: 0 }, uLeaf: { value: new THREE.Vector2() }, uEdge: { value: 1 }, uOpen: { value: 0 }, uShade: { value: 0.03 }, uBlack: { value: 0 } }, vertexShader: VERT,
  fragmentShader: `varying vec2 vUv; uniform sampler2D tColor, tIris; uniform vec3 uLow, uHigh; uniform float uTime, uGrain, uSat, uSharp, uVisor, uCurve, uEdge, uOpen, uShade, uBlack; uniform vec2 uPx, uLeaf;
    vec3 seen(vec2 u) { vec3 t = max(vec3(0.0), texture2D(tColor, u).rgb); return t / (1.0 + max(t.r, max(t.g, t.b))); } // squeezed to 0..1, as film would: in raw light the edge of a dark pole against the sky can't be averaged
    float lumen(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
    void main() {
      vec2 q = vUv - 0.5; float r2 = dot(q, q); vec3 m = seen(vUv), a = seen(vUv - uPx), b = seen(vUv + vec2(uPx.x, -uPx.y)), d_ = seen(vUv + vec2(-uPx.x, uPx.y)), e_ = seen(vUv + uPx);
      float la = lumen(a), lb = lumen(b), ld = lumen(d_), le = lumen(e_), lm = lumen(m), low = min(lm, min(min(la, lb), min(ld, le))), high = max(lm, max(max(la, lb), max(ld, le))), edge = smoothstep(0.1, 0.24, high - low);
      vec3 around = 0.25 * (a + b + d_ + e_); m = clamp(m + clamp(m - around, -0.04, 0.04) * uSharp * (1.0 - edge), 0.0, 0.998);
      if (edge > 0.0) { // smooths the steps along a hard edge (after T. Lottes, FXAA)
        vec2 dir = vec2((ld + le) - (la + lb), (la + ld) - (lb + le)); dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + max((la + lb + ld + le) * 0.03125, 0.0078)), -3.0, 3.0) * uPx; // a short reach, so that lettering stays readable
        vec3 near_ = 0.5 * (seen(vUv - dir / 6.0) + seen(vUv + dir / 6.0)), wide = 0.5 * near_ + 0.25 * (seen(vUv - dir * 0.5) + seen(vUv + dir * 0.5)); float lw = lumen(wide); m = mix(m, lw < low || lw > high ? near_ : wide, edge);
      }
      vec3 c = m / (1.0 - max(m.r, max(m.g, m.b))); // a touch of lens sharpness, and more for a picture that is enlarged to fill the screen
      c.r = mix(c.r, texture2D(tColor, vUv - q * r2 * 0.0012).r, 0.4 * (1.0 - edge)); c.b = mix(c.b, texture2D(tColor, vUv + q * r2 * 0.0012).b, 0.4 * (1.0 - edge)); // and of colour fringing in the corners
      c *= max(0.0, 1.0 - (0.75 * r2 * r2 + 0.28 * r2) * uEdge) * texture2D(tIris, vec2(0.5)).r;
      { float y = dot(c, vec3(0.2126, 0.7152, 0.0722)), more = pow(1.0 + uShade / (y + uShade * 0.02), uOpen); c = mix(vec3(y), c, 0.3 + 0.7 / more) * more; } // a television camera opens up the shade: what the sun or the lamps reach stays as it is, what they don't gets brighter the darker it is, and a little greyer
      if (uVisor > 0.0) { // looking out of a helmet: the visor's opening, out of focus, and the sun strip along its top
        vec2 p = vec2(q.x * 2.0, q.y * 2.0 + 0.02); float top = 1.0 - 0.10 * p.x * p.x, bot = 1.02 - 0.16 * p.x * p.x, e = p.y > 0.0 ? p.y / top : -p.y / bot, d = pow(pow(abs(p.x) / 1.03, 7.0) + pow(e, 7.0), 1.0 / 7.0);
        c *= mix(vec3(1.0), vec3(0.30, 0.33, 0.40), smoothstep(0.70, 0.80, p.y / top)); c *= vec3(0.97, 0.975, 0.95); float rim = smoothstep(0.86, 0.985, d); c = mix(c, vec3(0.0035, 0.0037, 0.0042), rim); c += vec3(0.010, 0.011, 0.013) * smoothstep(0.94, 0.975, d) * smoothstep(1.02, 0.985, d) * smoothstep(0.2, -0.9, p.y);
      }
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      float l = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722)); gl_FragColor.rgb = max(vec3(0.0), mix(vec3(l), gl_FragColor.rgb, uSat));
      #include <colorspace_fragment>
      { vec3 g = clamp(gl_FragColor.rgb, 0.0, 1.0); g = mix(g, g * g * (3.0 - 2.0 * g), uCurve); g *= mix(uLow, uHigh, smoothstep(0.08, 0.75, dot(g, vec3(0.2126, 0.7152, 0.0722)))); { float green = max(0.0, g.g - max(g.r, g.b)); g.r += green * uLeaf.x; g.g -= green * uLeaf.y; } gl_FragColor.rgb = uBlack + g * (1.0 - uBlack); } // the film: black is never quite black behind glass; deeper shadows, and a different tint for shade and light
      float n = fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 211.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5; gl_FragColor.rgb += n * uGrain;
    }` });

// Marks a car's materials, so the blur leaves it sharp.
export function sharp(root) {
  root.traverse((o) => { for (const m of o.isMesh ? [o.material].flat() : []) { if (m.userData.sharp) continue; m.userData.sharp = true; if (m.transparent) { if (m.blending === THREE.NormalBlending && !m.isShaderMaterial) Object.assign(m, { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); if (isSticker(m)) { const prev = m.onBeforeCompile, key = m.customProgramCacheKey?.() ?? ''; m.onBeforeCompile = (s, r) => { prev?.call(m, s, r); stickered(s); }; m.customProgramCacheKey = () => key + 'sticker'; m.needsUpdate = true; } continue; } /* stickers keep the mark of the paint below them */ const prev = m.onBeforeCompile, key = m.customProgramCacheKey?.() ?? ''; m.onBeforeCompile = (s, r) => { prev?.call(m, s, r); if (m.isMeshStandardMaterial) seated(s, m.name || ''); s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a = 0.0;'); }; const look = seatKey(m.name || ''); m.customProgramCacheKey = () => key + 'sharp' + look; m.needsUpdate = true; } });
}

export class Lens {
  constructor(renderer, scene, camera) {
    Object.assign(this, { renderer, scene, camera, blur: true, shade: true, strength: 0.1, heat: [], time: 0 });
    this.main = new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(4, 4, THREE.FloatType) }); this.mid = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    this.ao = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false })); this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.1, 0.4, 2); this.white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); this.white.needsUpdate = true;
    this.q = { ao: new FullScreenQuad(aoMaterial()), soft: new FullScreenQuad(aoBlurMaterial()), lens: new FullScreenQuad(lensMaterial()), film: new FullScreenQuad(filmMaterial()), iris: new FullScreenQuad(irisMaterial()) }; this.glass = new Glass(); this.key = 0.2; this.iris = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }));
    this.was = new THREE.Matrix4(); this.vp = new THREE.Matrix4(); this.eye = new THREE.Vector3(); this.fresh = true; this.v = new THREE.Vector3();
  }
  setSize(w, h) { this.main.setSize(w, h); this.mid.setSize(w, h); const a = Math.ceil(w / 2), b = Math.ceil(h / 2); for (const t of this.ao) t.setSize(a, b); this.bloom.setSize(Math.ceil(a / 2), Math.ceil(b / 2)); /* a blur needs no fine detail */ this.glass.setSize(w, h); this.w = w; this.h = h; this.fresh = true; }
  sharpen(shown) { this.q.film.material.uniforms.uSharp.value = 0.35 + 0.75 * Math.max(0, 1 - shown); } // shown: how many of the screen's pixels are really drawn, along one side
  pass(quad, target) { this.renderer.setRenderTarget(target); quad.render(this.renderer); }
  // heat: places where hot air leaves the cars, as world positions with a size
  render(dt) {
    const { renderer: r, camera: c, q } = this, tone = r.toneMapping; this.time += dt; r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(this.main); r.clear(); r.render(this.scene, c); this.calls = r.info.render.calls; this.tris = r.info.render.triangles;
    let ao = this.white; if (this.shade) {
      const u = q.ao.material.uniforms; u.tDepth.value = this.main.depthTexture; u.uInv.value.copy(c.projectionMatrixInverse); u.uPx.value.set(1 / this.w, 1 / this.h); u.uScale.value = c.projectionMatrix.elements[5] / 2; this.pass(q.ao, this.ao[0]);
      const s = q.soft.material.uniforms; s.tAo.value = this.ao[0].texture; s.uDir.value.set(1 / this.ao[0].width, 0); this.pass(q.soft, this.ao[1]); s.tAo.value = this.ao[1].texture; s.uDir.value.set(0, 1 / this.ao[0].height); this.pass(q.soft, this.ao[0]); ao = this.ao[0].texture;
    }
    const l = q.lens.material.uniforms; this.vp.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); const cut = this.fresh || this.eye.distanceTo(c.position) > 5 + 130 * dt; l.uBack.value.copy(this.vp).invert().premultiply(this.was);
    l.uBlur.value = this.blur && !cut && dt > 0 ? Math.min(3, SHUTTER / dt) : 0; l.tColor.value = this.main.texture; l.tDepth.value = this.main.depthTexture; l.tAo.value = ao; l.uTime.value = this.time; l.uAspect.value = c.aspect; l.uInvP.value.copy(c.projectionMatrixInverse); if (this.air) { const a = this.air; l.uHaze.value = a.density; l.uAir.value.copy(a.color); l.uGlow.value.copy(a.glow); l.uSun.value.copy(a.sun).transformDirection(c.matrixWorldInverse); } this.was.copy(this.vp); this.eye.copy(c.position); this.fresh = false;
    for (let i = 0; i < 4; i++) { const h = this.heat[i], o = l.uHeat.value[i]; o.w = 0; if (!h) continue; this.v.copy(h.p).applyMatrix4(c.matrixWorldInverse); const z = -this.v.z; if (z < 1 || z > 90) continue; this.v.applyMatrix4(c.projectionMatrix); o.set(this.v.x / 2 + 0.5, this.v.y / 2 + 0.5, this.v.z / 2 + 0.5, (h.size * c.projectionMatrix.elements[5]) / 2 / z); }
    const e = q.iris.material.uniforms; e.tColor.value = this.main.texture; e.tDepth.value = this.main.depthTexture; e.tWas.value = this.iris[0].texture; e.uKey.value = this.key; e.uDt.value = cut ? -1 : dt; this.pass(q.iris, this.iris[1]); this.iris.reverse();
    this.pass(q.lens, this.mid); this.bloom.strength = this.strength; if (this.strength > 0) this.bloom.render(r, null, this.mid, dt, false);
    r.toneMapping = tone; this.develop(this.mid.texture, this.iris[0].texture, this.visor);
  }
  // Something other than the circuit, such as the globe: no air, no moving blur, a fixed iris.
  still(scene, camera, dt, glow) {
    const r = this.renderer, tone = r.toneMapping; this.time += dt; this.fresh = true; r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(this.main); r.clear(); r.render(scene, camera); this.bloom.strength = glow; this.bloom.render(r, null, this.main, dt, false); r.toneMapping = tone; this.develop(this.main.texture, this.white, false);
  }
  grade({ low, high, curve, edge, sat, leaf, open, black }) { const f = this.q.film.material.uniforms; f.uLow.value.fromArray(low); f.uHigh.value.fromArray(high); f.uCurve.value = curve; f.uEdge.value = edge; f.uSat.value = sat; f.uLeaf.value.fromArray(leaf); f.uOpen.value = open; f.uShade.value = 0.3 * this.key; f.uBlack.value = black; }
  develop(picture, iris, visor) { const f = this.q.film.material.uniforms; f.tColor.value = picture; f.tIris.value = iris; f.uTime.value = this.time; f.uVisor.value = visor ? 1 : 0; f.uPx.value.set(1 / this.w, 1 / this.h); this.pass(this.q.film, null); this.glass.render(this.renderer, picture, iris, this.w / innerWidth); }
}
