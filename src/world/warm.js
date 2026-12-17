// Getting the graphics card ready before anything is needed. The first time a shader, a model or a picture is drawn the card has to
// build or receive it, which used to make the first seconds of a race stutter. Here everything is drawn once, a few pieces per frame,
// into a tiny picture nobody sees, while the menu is up.
import * as THREE from 'three';
import { eachSwap } from './util.js';

const LAYER = 7;
export class Warmup {
  constructor(renderer, scene, camera, target) {
    Object.assign(this, { renderer, scene, camera, target, queue: [], busy: false, done: new WeakSet() });
    this.tiny = new THREE.WebGLRenderTarget(8, 8, { samples: target.samples, type: target.texture.type }); this.cam = new THREE.PerspectiveCamera(); this.cam.layers.set(LAYER);
  }
  // shaders for everything in the scene, hidden things too, built for the picture the game really draws into
  async compile(root = this.scene) {
    const r = this.renderer, was = r.getRenderTarget(), tone = r.toneMapping; r.setRenderTarget(this.target); r.toneMapping = THREE.NoToneMapping;
    const p = r.compileAsync(root, this.camera, this.scene); r.setRenderTarget(was); r.toneMapping = tone; await p;
  }
  // draws only these objects, each once, whether they are shown now or not
  draw(list) {
    const r = this.renderer, keep = [], lit = []; this.scene.traverse((o) => { if (o.isLight) { lit.push(o); o.layers.enable(LAYER); } });
    const show = (o) => { keep.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; o.layers.enable(LAYER); };
    for (const o of list) { for (let p = o.parent; p && p !== this.scene; p = p.parent) if (!p.visible) { keep.push([p, false, p.frustumCulled]); p.visible = true; } show(o); }
    this.cam.position.copy(this.camera.position); this.cam.quaternion.copy(this.camera.quaternion); this.cam.updateMatrixWorld(); this.cam.projectionMatrix.copy(this.camera.projectionMatrix); this.cam.projectionMatrixInverse.copy(this.camera.projectionMatrixInverse);
    const was = r.getRenderTarget(), tone = r.toneMapping; r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(this.tiny); r.render(this.scene, this.cam); r.setRenderTarget(was); r.toneMapping = tone;
    for (const [o, v, f] of keep.reverse()) { o.visible = v; o.frustumCulled = f; o.layers.disable(LAYER); } for (const l of lit) l.layers.disable(LAYER); for (const o of list) this.done.add(o);
  }
  // queue every drawable thing under root that has not been warmed yet, and the simpler far-away shapes
  add(root = this.scene) {
    const list = []; root.traverse((o) => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && !this.done.has(o)) list.push(o); }); for (let i = 0; i < list.length; i += 8) this.queue.push(list.slice(i, i + 8));
    eachSwap((m, near, far) => { if (!this.done.has(far)) { this.done.add(far); this.queue.push(() => { const g = m.geometry; m.geometry = far; this.draw([m]); m.geometry = g; }); } });
  }
  // one slice per call, at most about `ms` milliseconds of work; true while there is more to do
  step(ms = 6) {
    const t0 = performance.now(); while (this.queue.length && performance.now() - t0 < ms * 0.5) { const job = this.queue.shift(); if (typeof job === 'function') job(); else this.draw(job.filter((o) => o.parent)); } return this.queue.length > 0;
  }
  // everything at once (while a loading screen is up anyway)
  all(root) { this.add(root); while (this.step(1e9)); }
}
