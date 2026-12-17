// The rear view across the top of the screen: what is behind the car, the way round a mirror shows it. Costs nothing while it is off.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const HFOV = 58;

export class RearView {
  constructor(scene, renderer, frame) {
    this.scene = scene; this.renderer = renderer; this.frame = frame; this.tick = 0; this.fresh = true; this.cam = new THREE.PerspectiveCamera(20, 4, 0.25, 1600); this.look = new THREE.Vector3();
    this.pic = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, uniforms: { tPic: { value: this.pic.texture }, uSize: { value: new THREE.Vector2() }, uR: { value: 8 } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `varying vec2 vUv; uniform sampler2D tPic; uniform vec2 uSize; uniform float uR;
        void main() {
          vec2 q = abs(vUv - 0.5) * uSize - uSize * 0.5 + uR; float d = length(max(q, 0.0)) - uR, a = clamp(0.5 - d, 0.0, 1.0); // rounded corners
          gl_FragColor = vec4(texture2D(tPic, vec2(1.0 - vUv.x, vUv.y)).rgb, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor.a = a;
        }` }));
  }
  // after the main picture. hide: things that aren't there in a mirror, such as the car itself and the racing line
  render(on, model, hide, every = 1) {
    this.frame.hidden = !on; if (!on) { this.fresh = true; return; } const r = this.renderer, at = this.frame.getBoundingClientRect(), z = innerWidth / (this.frame.parentElement.getBoundingClientRect().width || innerWidth) /* browsers disagree on whether this includes the display's zoom */, b = { left: at.left * z, bottom: at.bottom * z, width: at.width * z, height: at.height * z }, px = r.getPixelRatio(), w = Math.round(b.width * px), h = Math.round(b.height * px); if (w < 8 || h < 8) return;
    const tone = r.toneMapping, auto = r.autoClear, c = this.cam;
    if (this.fresh || this.tick++ % every === 0) {
      if (this.pic.width !== w || this.pic.height !== h) { this.pic.setSize(w, h); c.aspect = w / h; c.fov = (2 * Math.atan(Math.tan((HFOV * Math.PI) / 360) / c.aspect) * 180) / Math.PI; c.updateProjectionMatrix(); }
      const shadows = r.shadowMap.autoUpdate, seen = hide.map((o) => o.visible), body = model.userData.body; body.updateWorldMatrix(true, false); body.localToWorld(c.position.set(-1.6, 1.25, 0)); c.up.set(0, 1, 0).applyQuaternion(model.quaternion); c.lookAt(body.localToWorld(this.look.set(-21.6, 0.35, 0)));
      for (const o of hide) o.visible = false; r.toneMapping = THREE.NoToneMapping; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.pic); r.clear(); r.render(this.scene, c); r.setRenderTarget(null); r.shadowMap.autoUpdate = shadows; r.toneMapping = tone; hide.forEach((o, i) => { o.visible = seen[i]; }); this.fresh = false;
    }
    const u = this.quad.material.uniforms, y = innerHeight - b.bottom; u.uSize.value.set(w, h); u.uR.value = 8 * px; r.autoClear = false; r.setRenderTarget(null); r.setViewport(b.left, y, b.width, b.height); this.quad.render(r); r.setViewport(0, 0, innerWidth, innerHeight); r.autoClear = auto;
  }
}
