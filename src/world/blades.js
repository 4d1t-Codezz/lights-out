// Real blades of grass round the camera. One patch of tufts is drawn again and again where the camera looks; every tuft reads its own place, height and colour from the same maps the ground is painted from, so it never slides.
import { PLACE } from './places.js';
import * as THREE from 'three';
import { heightUnit } from './land.js';
import { painted } from './paint.js';
import { flooded, geometry, noiseMap, patch, rng, sunThrough } from './util.js';

const SIDE = 50, AHEAD = 18, COUNT = 27000, BLADES = 8; // the patch: metres across, how far in front of the camera its middle lies, tufts, blades in each

function tuft() {
  const pos = [], idx = [], tip = [], r = rng(3);
  for (let b = 0; b < BLADES; b++) {
    const a = r() * 6.28, o = 0.2 * Math.sqrt(r()), x = Math.cos(a * 3) * o, z = Math.sin(a * 3) * o, w = 0.009 + 0.007 * r(), h = 0.55 + 0.45 * r(), lean = 0.9 * r(), c = Math.cos(a), s = Math.sin(a), k = pos.length / 3;
    pos.push(x - c * w, 0, z - s * w, x + c * w, 0, z + s * w, x - s * lean * h, h, z + c * lean * h); tip.push(0, 0, 1); idx.push(k, k + 1, k + 2);
  }
  return geometry(pos, idx, { aTip: [tip, 1] });
}

export function blades(C, maps, flood) {
  const t = C.json.terrain, unit = heightUnit(t), high = new Float32Array(t.w * t.h).map((_, i) => C.heights[i] * unit), r = rng(17);
  const lift = new THREE.DataTexture(high, t.w, t.h, THREE.RedFormat, THREE.FloatType); lift.needsUpdate = true; // the card reads single points of it, so plain whole samples are enough
  const map = C.json.ground, bare = new THREE.DataTexture(painted(C.track, PLACE.fields, map), map.w, map.h, THREE.RedFormat); bare.unpackAlignment = 1; bare.needsUpdate = true;
  const src = tuft(), g = new THREE.InstancedBufferGeometry(); for (const k in src.attributes) g.setAttribute(k, src.attributes[k]); g.setIndex(src.index); g.instanceCount = COUNT;
  g.setAttribute('aSpot', new THREE.InstancedBufferAttribute(new Float32Array(COUNT * 4).map(() => r()), 4));
  const uMid = { value: new THREE.Vector2() }, uTime = { value: 0 }, mat = flooded(new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.DoubleSide }), flood, 0.1);
  patch(mat, 'blades', {
    uniforms: { uCls: maps.uCls, uSat: maps.uSat, uWater: maps.uWater, uBox: maps.uBox, uGrain: { value: noiseMap() }, uLift: { value: lift }, uBare: { value: bare }, uGrid: { value: new THREE.Vector3(t.x0, t.y0, t.g) }, uMid, uTime },
    vertHead: `attribute vec4 aSpot; attribute float aTip; uniform sampler2D uCls, uSat, uGrain, uWater, uBare; uniform highp sampler2D uLift; uniform vec4 uBox; uniform vec3 uGrid; uniform vec2 uMid; uniform float uTime; varying vec3 vBlade;
      float at(ivec2 c) { return texelFetch(uLift, clamp(c, ivec2(0), textureSize(uLift, 0) - 1), 0).r; }
      float groundAt(vec2 p) { vec2 q = (p - uGrid.xy) / uGrid.z; ivec2 c = ivec2(floor(q)); vec2 f = fract(q); float a = at(c), d = at(c + 1), m = f.x > f.y ? at(c + ivec2(1, 0)) : at(c + ivec2(0, 1)); return f.x > f.y ? a + (m - a) * f.x + (d - m) * f.y : a + (m - a) * f.y + (d - m) * f.x; } // the same two triangles the ground is made of`,
    vert: {
      beginnormal_vertex: 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);', // lit like the lawn it is part of
      begin_vertex: `
        vec2 g_ = (floor((uMid - aSpot.xy * ${SIDE}.0) / ${SIDE}.0 + 0.5) + aSpot.xy) * ${SIDE}.0, u = (g_ - uBox.xy) / uBox.zw; // the copy of this tuft nearest the middle of the patch
        vec4 cl = textureLod(uCls, u, 0.0); float rd = (cl.a - 0.502) * 15.94, eye = distance(cameraPosition.xz, vec2(g_.x, -g_.y)), rim = 1.0 - smoothstep(${(SIDE / 2 - 9).toFixed(1)}, ${(SIDE / 2).toFixed(1)}, max(abs(g_.x - uMid.x), abs(g_.y - uMid.y)));
        vec3 transformed = vec3(0.0, -9999.0, 0.0); vBlade = vec3(0.0);
        if (rim > 0.0 && cl.r > 0.55 && rd > 3.45 && eye > 0.5 && min(min(u.x, u.y), min(1.0 - u.x, 1.0 - u.y)) > 0.0 && textureLod(uWater, u, 0.0).r < 0.5 && textureLod(uBare, u, 0.0).r < 0.5) { // only where grass grows, and not in a lake; anywhere else the rest is skipped
          vec4 n1 = textureLod(uGrain, g_ * 0.05 / 256.0, 0.0), n2 = textureLod(uGrain, g_ * 0.33 / 256.0, 0.0);
          float wild = smoothstep(7.0, 7.9, rd), tall = mix(0.075, 0.2, wild * smoothstep(0.35, 0.7, n1.r)) * (0.7 + 0.6 * aSpot.z) * (0.75 + 0.5 * n2.g); // mown beside the track, left to grow further out
          float turn = aSpot.w * 6.2832, cs = cos(turn), sn = sin(turn), wide = 1.0 + 0.03 * eye; vec3 b = vec3(position.x * wide, position.y * tall, position.z * wide); b.xz = vec2(b.x * cs - b.z * sn, b.x * sn + b.z * cs);
          b.xz += aTip * tall * 0.35 * vec2(sin(uTime * 2.1 + g_.x * 0.7), cos(uTime * 1.7 + g_.y * 0.6)); transformed = vec3(g_.x, groundAt(g_) - 0.015, -g_.y) + b * rim;
          vec3 photo = textureLod(uSat, u, 4.5).rgb * 0.72; ${PLACE.ownGrass ? 'rim *= smoothstep(1.12, 1.3, photo.g / max(photo.b, 0.004)) * (1.0 - smoothstep(0.24, 0.32, photo.g));' : ''} vec3 turf = vec3(${PLACE.turf || (PLACE.lush ? '0.050, 0.120, 0.018' : '0.060, 0.098, 0.026')}) * (0.75 + 0.5 * n1.r), dry = vec3(0.19, 0.155, 0.07);
          vBlade = mix(mix(photo, turf, 0.72), dry, smoothstep(0.7, 0.98, aSpot.z) * 0.3 + 0.22 * smoothstep(0.4, 0.75, n1.g)) * (0.85 + 0.3 * aSpot.w) * mix(0.8, 1.14, aTip);
        }`,
    },
    fragHead: 'varying vec3 vBlade;', frag: { map_fragment: 'diffuseColor.rgb = vBlade;', normal_fragment_begin: 'vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;' },
  });
  sunThrough(mat, 0.3);
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.receiveShadow = true; const look = new THREE.Vector3();
  return { mesh, update(time, cam) { mesh.visible = cam.position.y - C.groundZ(cam.position.x, -cam.position.z) < 14 && cam.fov > 24; if (!mesh.visible) return; /* from high up or through a long lens there are no blades to see */ uTime.value = time; cam.getWorldDirection(look); const l = Math.hypot(look.x, look.z) || 1; uMid.value.set(cam.position.x + (look.x / l) * AHEAD, -cam.position.z - (look.z / l) * AHEAD); } };
}
