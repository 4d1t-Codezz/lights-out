// Building blocks for the pit lane: many coloured boxes, cylinders and tyres joined into one mesh, and flat panels that share a picture.
import * as THREE from 'three';
import { NOISE, geometry, patch } from './util.js';
import { LIT } from './crew.js';

// glow = how strongly a part lights itself. shade(x, y, z), if set, says how far from daylight a point is (0 to 1), in the measurements of whoever puts the part there. A geometry with a `tint` attribute takes a list of colours instead of one.
export class Parts {
  constructor(shade = null) { Object.assign(this, { p: [], n: [], c: [], g: [], d: [], i: [], shade }); }
  add(geo, m, color, glow = 0, local = null) {
    const P = geo.attributes.position, N = geo.attributes.normal, T = geo.attributes.tint, b = this.p.length / 3, v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m), cols = (Array.isArray(color) ? color : [color]).map((c) => new THREE.Color(c));
    for (let k = 0; k < P.count; k++) { if (this.shade && local) { v.fromBufferAttribute(P, k).applyMatrix4(local); this.d.push(this.shade(v.x, v.y, v.z)); } else this.d.push(0); v.fromBufferAttribute(P, k).applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, k).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); const c = cols[T ? Math.min(cols.length - 1, T.getX(k)) : 0]; this.c.push(c.r, c.g, c.b); this.g.push(glow); }
    const I = geo.index; if (I) for (let k = 0; k < I.count; k++) this.i.push(b + I.getX(k)); else for (let k = 0; k < P.count; k++) this.i.push(b + k);
  }
  mesh(mat, shadow = true) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aGlow', new THREE.Float32BufferAttribute(this.g, 1)); g.setAttribute('aShade', new THREE.Float32BufferAttribute(this.d, 1)); g.setIndex(this.i); const m = new THREE.Mesh(g, mat); m.castShadow = shadow; m.receiveShadow = true; return m; }
}
export const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 14), CONE = new THREE.CylinderGeometry(0.22, 0.5, 1, 12), O = new THREE.Object3D();
// an F1 tyre on its wheel, lying along z: rubber, rim, and the compound's stripe
export const TYRE = (() => {
  const half = [[0.02, 0.09, 1], [0.19, 0.1, 1], [0.228, 0.14, 1], [0.228, 0.14, 0], [0.262, 0.15, 0], [0.262, 0.15, 2], [0.285, 0.15, 2], [0.285, 0.15, 0], [0.335, 0.14, 0], [0.355, 0.11, 0]], all = [...half.map(([r, h, t]) => [r, -h, t]), ...half.slice().reverse()], g = new THREE.LatheGeometry(all.map(([r, h]) => new THREE.Vector2(r, h)), 18), n = g.attributes.position.count, t = new Float32Array(n);
  for (let k = 0; k < n; k++) t[k] = all[k % all.length][2]; g.setAttribute('tint', new THREE.BufferAttribute(t, 1)); g.rotateX(Math.PI / 2); return g;
})();
export const put = (S, M, geo, color, x, y, z, sx = 1, sy = 1, sz = 1, glow = 0, rx = 0, rz = 0, ry = 0) => { O.position.set(x, y, z); O.rotation.set(rx, ry, rz); O.scale.set(sx, sy, sz); O.updateMatrix(); S.add(geo, O.matrix.clone().premultiply(M), color, glow, O.matrix); };
export const glowMat = (rough = 0.6, metal = 0) => patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: metal }), 'glow', { uniforms: { uLit: LIT }, vertHead: 'attribute float aGlow, aShade; varying float vGlow, vShade; varying vec3 vAt;', vert: { begin_vertex: '@\nvGlow = aGlow; vShade = aShade; vAt = position;' }, fragHead: `varying float vGlow, vShade; varying vec3 vAt; uniform float uLit; ${NOISE}`, frag: {
    color_fragment: '@\ndiffuseColor.rgb *= 0.8 + 0.16 * nNoise(vec2(vAt.x + vAt.z, vAt.y) * vec2(0.9, 1.7)) + 0.1 * nNoise(vec2(vAt.x - vAt.z, vAt.y) * vec2(9.0, 3.0));', // handled, wiped and rained on: nothing in a pit lane is one flat colour
    aomap_fragment: '@\nreflectedLight.indirectDiffuse *= 1.0 - 0.8 * vShade; reflectedLight.indirectSpecular *= 1.0 - 0.9 * vShade;', opaque_fragment: 'outgoingLight += diffuseColor.rgb * (vGlow * 2.2 + uLit * (1.0 - 0.35 * vShade) * step(vGlow, 0.01));\n@' } });
// upright panels; uv = [u0, v0, u1, v1]. a and b are the bottom corners; flip when the side you look at has b on its left
export class Quads {
  constructor() { Object.assign(this, { p: [], u: [], i: [] }); }
  add(M, [u0, v0, u1, v1], a, b, high, flip = false, tilt = 0) { const q = this.p.length / 3; for (const c of [a, b, [b[0], b[1] + high, b[2] + tilt], [a[0], a[1] + high, a[2] + tilt]]) this.p.push(...new THREE.Vector3(...c).applyMatrix4(M).toArray()); if (flip) this.u.push(u1, v0, u0, v0, u0, v1, u1, v1); else this.u.push(u0, v0, u1, v0, u1, v1, u0, v1); this.i.push(q, q + 1, q + 2, q, q + 2, q + 3); }
  geometry() { return geometry(this.p, this.i, { uv: [this.u, 2] }); }
}
