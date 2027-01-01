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
    const float INDEX = 1.5;
    // Corners bend in gradually, as on an iPhone, instead of starting as a circle; a capsule keeps its round ends.
    float edge(vec2 p) {
      vec2 q = abs(p) - vBox.zw + vCorner, o = max(q, 0.0) + 1e-4; float n = vCorner < min(vBox.z, vBox.w) - 1.0 ? 2.4 : 2.0;
      return min(max(q.x, q.y), 0.0) + pow(pow(o.x, n) + pow(o.y, n), 1.0 / n) - vCorner;
    }
    vec3 look(vec2 at, float lod) { return textureLod(tBehind, vec2(at.x, uPage.y - at.y) / uPage, max(0.0, uLod + lod)).rgb; }
    vec3 few(vec2 at, float lod) { vec2 h = vec2(0.6, -0.6) * exp2(lod); return 0.25 * (look(at + h.xx, lod) + look(at + h.xy, lod) + look(at + h.yx, lod) + look(at + h.yy, lod)); }
    vec3 many(vec2 at, float lod) { // a wide, even frost: two rings of looks, so the blocks of the coarse copy never show
      float r = exp2(lod); vec3 c = look(at, lod) * 2.0;
      for (int i = 0; i < 6; i++) { float a = float(i) * 1.0472; vec2 w = vec2(cos(a), sin(a)); c += look(at + w * r * 0.95, lod) * 1.5 + look(at + vec2(w.x * 0.866 - w.y * 0.5, w.x * 0.5 + w.y * 0.866) * r * 1.9, lod) * 0.7; }
      return c / 15.2;
    }
    vec3 shown(vec3 c) {
      c *= texture2D(tIris, vec2(0.5)).r;
      #ifdef TONE_MAPPING
        c = toneMapping(c);
      #endif
      return linearToOutputTexel(vec4(c, 1.0)).rgb;
    }
    float light(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
    void main() {
      vec2 p = vAt - vBox.xy; float d = edge(p), cover = clamp(0.5 - d * uPixel, 0.0, 1.0); if (cover <= 0.0) discard;
      vec2 e = vec2(1.0, 0.0), outward = normalize(vec2(edge(p + e.xy) - edge(p - e.xy), edge(p + e.yx) - edge(p - e.yx)) + 1e-5);
      // Small panes are clear drops, large ones thick and frosted, so what is behind a menu never competes with its words.
      float size = min(vBox.z, vBox.w), large = smoothstep(26.0, 130.0, size), bezel = min(mix(16.0, 30.0, large), size), deep = mix(2.4, 3.9, large), t = clamp(-d / bezel, 0.02, 1.0);
      vec3 c;
      if (t < 1.0) { // the rim curves down, (1 - (1 - t)^4)^(1/4) high, and bends the view; blue a little more than red
        float rest = 1.0 - t, rise = 1.0 - rest * rest * rest * rest, slope = rest * rest * rest * pow(rise, -0.75);
        vec3 ray = refract(vec3(0.0, 0.0, -1.0), normalize(vec3(outward * slope, 1.0)), 1.0 / INDEX); vec2 bend = ray.xy / -ray.z * mix(34.0, 62.0, large); float lod = mix(1.0, deep, smoothstep(0.0, 0.85, t));
        c = vec3(few(vAt + bend * 0.92, lod).r, few(vAt + bend, lod).g, few(vAt + bend * 1.08, lod).b); c = shown(mix(c, many(vAt, deep), smoothstep(0.45, 1.0, t)));
      } else c = shown(many(vAt, deep));
      // Every brightness lands between a deep and a middle grey, keeping its colour: white words stay readable over the sky and over the night, and no patch shouts.
      float l = light(c), level = mix(0.09, 0.065, large) + mix(0.38, 0.33, large) * (1.0 - exp(-1.5 * l)); c = max(mix(vec3(l), c, mix(1.45, 1.5, large)), 0.0) * level / max(l, 0.02); c = mix(vec3(level), c, smoothstep(0.0, 0.12, l) * 0.9);
      // A thin glint where the rim faces the light, up to the left, and a weaker one where the light leaves. The sides stay without a line.
      float facing = dot(outward, vec2(-0.555, -0.832)), glint = facing > 0.0 ? facing * facing * facing : 0.55 * facing * facing * facing * facing, line = smoothstep(1.5, 0.2, -d), glow = smoothstep(9.0, 0.0, -d);
      c += (0.4 + level) * (line * (0.07 + 0.95 * glint) + glow * glow * 0.2 * glint); gl_FragColor = vec4(c, cover);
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
  setSize(w, h) { this.round = new WeakMap(); /* the readouts grow with the window, and their corners with them */ this.behind.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); }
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
