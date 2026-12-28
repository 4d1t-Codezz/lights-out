// Liquid glass behind the menus and the on-screen readouts: frosted in the middle, bent at the rim like a drop of water. Every element with data-glass gets a pane.
// The panes are drawn into the picture itself, from a small copy of it, because CSS can only frost what is behind an element by redrawing the page every frame.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const MOST = 40;
const paneMaterial = () => new THREE.ShaderMaterial({
  transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, uniforms: { tBehind: { value: null }, tIris: { value: null }, uPage: { value: new THREE.Vector2() }, uPixel: { value: 1 }, uLod: { value: 0 } },
  vertexShader: `attribute vec4 box; attribute float corner; uniform vec2 uPage; varying vec2 vAt; varying vec4 vBox; varying float vCorner;
    void main() { vBox = box; vCorner = corner; vAt = box.xy + position.xy * (box.zw + 1.0); gl_Position = vec4(vAt.x / uPage.x * 2.0 - 1.0, 1.0 - vAt.y / uPage.y * 2.0, 0.0, 1.0); }`,
  fragmentShader: `uniform sampler2D tBehind, tIris; uniform vec2 uPage; uniform float uPixel, uLod; varying vec2 vAt; varying vec4 vBox; varying float vCorner; // lengths are CSS pixels
    const float BEZEL = 20.0, THICKNESS = 34.0, INDEX = 1.5;
    float edge(vec2 p) { vec2 q = abs(p) - vBox.zw + vCorner; return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - vCorner; }
    vec3 look(vec2 at, float lod) { return textureLod(tBehind, vec2(at.x, uPage.y - at.y) / uPage, max(0.0, uLod + lod)).rgb; }
    vec3 frosted(vec2 at, float lod) { vec2 h = vec2(0.6, -0.6) * exp2(lod); return 0.25 * (look(at + h.xx, lod) + look(at + h.xy, lod) + look(at + h.yx, lod) + look(at + h.yy, lod)); } // four looks hide the blocks of the coarse copy
    vec3 shown(vec3 c) {
      c *= texture2D(tIris, vec2(0.5)).r;
      #ifdef TONE_MAPPING
        c = toneMapping(c);
      #endif
      return linearToOutputTexel(vec4(c, 1.0)).rgb;
    }
    void main() {
      vec2 p = vAt - vBox.xy; float d = edge(p), cover = clamp(0.5 - d * uPixel, 0.0, 1.0); if (cover <= 0.0) discard;
      vec2 e = vec2(1.0, 0.0), outward = normalize(vec2(edge(p + e.xy) - edge(p - e.xy), edge(p + e.yx) - edge(p - e.yx)) + 1e-5);
      // The rim curves down, (1 - (1 - t)^4)^(1/4) high, and bends the view; blue a little more than red.
      float t = clamp(-d / BEZEL, 0.02, 1.0), rest = 1.0 - t, rise = 1.0 - rest * rest * rest * rest, slope = rest * rest * rest * pow(rise, -0.75);
      vec3 ray = refract(vec3(0.0, 0.0, -1.0), normalize(vec3(outward * slope, 1.0)), 1.0 / INDEX); vec2 bend = ray.xy / -ray.z * THICKNESS; float lod = mix(0.6, 2.7, smoothstep(0.0, 0.8, t));
      vec3 c = shown(vec3(frosted(vAt + bend * 0.94, lod).r, frosted(vAt + bend, lod).g, frosted(vAt + bend * 1.06, lod).b));
      // White text has to stay readable over a bright sky as well as over the night.
      float behind = dot(shown(0.5 * (frosted(vBox.xy, 5.0) + frosted(vBox.xy - vec2(vBox.z * 0.6, 0.0), 5.0))), vec3(0.2126, 0.7152, 0.0722));
      c = max(mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, 1.45), 0.0); c *= mix(1.0, 0.5, smoothstep(0.3, 0.85, dot(c, vec3(0.2126, 0.7152, 0.0722)))); /* a bright patch must not swallow the words on it */ c = mix(c, vec3(0.05, 0.06, 0.08), mix(0.30, 0.62, smoothstep(0.15, 0.7, behind)));
      // Light runs along the rim where it faces up to the left, and leaves opposite.
      float facing = dot(outward, vec2(-0.6, -0.8)), line = smoothstep(1.7, 0.3, -d), halo = smoothstep(12.0, 0.0, -d), light = mix(0.45, 1.0, smoothstep(0.02, 0.5, behind));
      c += light * (line * (0.12 + 0.62 * facing * facing) + halo * 0.10 * facing * facing); gl_FragColor = vec4(c, cover);
    }` });

export class Glass {
  constructor() {
    this.behind = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.shrink = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tColor: { value: null } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'varying vec2 vUv; uniform sampler2D tColor; void main() { gl_FragColor = min(texture2D(tColor, vUv), vec4(24.0)); }' }));
    const g = (this.geo = new THREE.InstancedBufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('box', (this.box = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4))); g.setAttribute('corner', (this.corner = new THREE.InstancedBufferAttribute(new Float32Array(MOST), 1))); g.instanceCount = 0;
    const mesh = new THREE.Mesh(g, paneMaterial()); mesh.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(mesh); this.uniforms = mesh.material.uniforms; this.camera = new THREE.Camera(); this.round = new WeakMap();
    const plain = matchMedia('(prefers-reduced-transparency: reduce), (prefers-contrast: more)'), set = () => { this.on = !plain.matches; document.documentElement.classList.toggle('glass', this.on); }; plain.addEventListener('change', set); set(); // without glass the panels have a solid background of their own
  }
  setSize(w, h) { this.behind.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); }
  // Finds the panes on the page. Right before a frame the page is already laid out, so this only reads.
  find() {
    let n = 0; if (this.on) for (const e of document.querySelectorAll('[data-glass]')) {
      const b = e.getBoundingClientRect(); if (b.width < 8 || b.height < 8 || n === MOST || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      let round = this.round.get(e); if (round == null) { const style = getComputedStyle(e); this.round.set(e, (round = (parseFloat(style.borderTopLeftRadius) || 0) * (b.width / parseFloat(style.width) || 1))); } // the readouts can be zoomed
      this.box.setXYZW(n, b.x + b.width / 2, b.y + b.height / 2, b.width / 2, b.height / 2); this.corner.setX(n++, Math.min(round, b.width / 2, b.height / 2));
    }
    this.geo.instanceCount = n; this.box.needsUpdate = this.corner.needsUpdate = true;
  }
  render(renderer, picture, iris, pixel) {
    this.find(); if (!this.geo.instanceCount) return; const u = this.uniforms, tone = renderer.toneMapping, clears = renderer.autoClear; renderer.autoClear = false;
    renderer.toneMapping = THREE.NoToneMapping; this.shrink.material.uniforms.tColor.value = picture; renderer.setRenderTarget(this.behind); this.shrink.render(renderer); renderer.toneMapping = tone; renderer.setRenderTarget(null);
    u.tBehind.value = this.behind.texture; u.tIris.value = iris; u.uPage.value.set(innerWidth, innerHeight); u.uPixel.value = pixel; u.uLod.value = Math.log2(this.behind.width / innerWidth); renderer.render(this.scene, this.camera); renderer.autoClear = clears;
  }
}
