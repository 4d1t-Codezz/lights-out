// The woods round a circuit, out to the horizon (woods.bin, from scripts/track/16_woods.py). A tree this far off is a photograph of a scanned one (scripts/trees/bake.mjs) that turns to face you, lit as the round thing it stands for.
import * as THREE from 'three';
import { PLACE } from './places.js';
import { jungle } from './jungle.js';
import { pruned } from './pruned.js';
import { loadTexture, flooded, patch, rng, sunThrough } from './util.js';

const SHAPE = [0.5, 0.5, 0.66, 0.66, 1, 1, 1, 1]; // how wide each picture in ardennes.webp is for its height: two old firs, two young ones, two beeches, two broad crowns
const FOOT = { ardennes: [0, 0, 0, 0, 0.146, 0, 0, 0], trees: [0, 0, 0, 0, 0.189, -0.203, 0, 0] }; // how far from the middle of its picture a leaning tree has its foot, as a share of the width: it turns on that, or the trunk swings metres aside as a car passes
const KINDS = 8, NEAR = 70; // metres from the road within which a tree gets a real trunk and branches (oaks.js)

export function woods(C, bin, flood) {
  const t = new Int16Array(bin), T = C.track, SIDE = PLACE.forest ? 350 : 700, out = new THREE.Group(), close = [], cells = new Map(), spots = [], own = PLACE.jungle ? jungle() : null /* rain forest of its own instead of the scanned trees */, shape = own?.shape || SHAPE; for (let i = 0; i < T.n; i += 8) spots.push([T.x[i], T.y[i]]);
  const forest = !!PLACE.forest, mapped = forest ? [] : C.scenery.trees, all = [], wall = {}; for (let k = 0; k < t.length; k += 3) all.push([t[k], t[k + 1], (t[k + 2] % 1000) / 10, Math.floor(t[k + 2] / 1000)]); /* forest: every tree is in woods.bin and is drawn from its picture, however near */ for (let k = 0; k < mapped.length; k += 2) all.push([mapped[k], mapped[k + 1], 5 + ((k * 7) % 30) / 10]);
  if (own) { const u = rng(63); for (const q of all) [q[3], q[2]] = own.pick(q[3], q[2], u()); }
  for (const [x, y, h, kind] of pruned(T, all, PLACE.pruned)) {
    let d = Infinity; for (const [a, b] of spots) d = Math.min(d, (a - x) ** 2 + (b - y) ** 2);
    if (d < NEAR * NEAR) { if (!forest) { close.push(x, y); continue; } C.track.wall(x, y, wall); if (wall.d > -2.5) continue; }
    const key = `${Math.floor(x / SIDE)},${Math.floor(y / SIDE)}`; if (!cells.has(key)) cells.set(key, []); cells.get(key).push([x, y, h, kind]);
  }
  const mat = flooded(new THREE.MeshStandardMaterial({ map: own?.map || loadTexture(`${import.meta.env.BASE_URL}tex/${PLACE.forest || 'trees'}.webp`, { srgb: true, wrap: false }), color: new THREE.Color(...(PLACE.woodTint || [1, 1, 1])), alphaTest: 0.4, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.9 }), flood, 0.05), r = rng(31), M = new THREE.Matrix4(), tint = new THREE.Color();
  const face = {
    uniforms: { uFoot: { value: own ? new Array(KINDS).fill(0) : FOOT[PLACE.forest || 'trees'] } }, vertHead: 'attribute float aKind; uniform float uFoot[8]; varying vec2 vLeaf; varying vec3 vRight, vToward;',
    vert: {
      uv_vertex: `@\nvMapUv = vec2((uv.x + aKind) / ${KINDS}.0, uv.y); vLeaf = uv;`,
      begin_vertex: `vec3 stand = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; vec2 to = normalize(cameraPosition.xz - stand.xz + 1e-4); float wide = position.x - uFoot[int(aKind + 0.5)]; vec3 transformed = vec3(to.y * wide, position.y, -to.x * wide);
        vRight = (viewMatrix * vec4(to.y, 0.0, -to.x, 0.0)).xyz * sign(instanceMatrix[0][0]); vToward = (viewMatrix * vec4(to.x, 0.0, to.y, 0.0)).xyz;`,
    },
  };
  const shade = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: mat.map, alphaTest: 0.4, side: THREE.DoubleSide }); patch(shade, 'woodsShade', face); // its shadow is the picture turned to the sun
  patch(mat, 'woods', { ...face,
    fragHead: 'varying vec2 vLeaf; varying vec3 vRight, vToward;',
    frag: {
      map_fragment: `vec4 front = texture2D(map, vMapUv), back = texture2D(map, vec2((2.0 * floor(vMapUv.x * ${KINDS}.0) + 1.0) / ${KINDS}.0 - vMapUv.x, vMapUv.y * 0.96 + 0.035)); back.a *= smoothstep(0.34, 0.46, vLeaf.y); // the far side of the crown, in its own shade: one picture alone is so thin that the sky shows through as white holes
        float whole = front.a + back.a * (1.0 - front.a); diffuseColor *= vec4((front.rgb * front.a + back.rgb * 0.62 * back.a * (1.0 - front.a)) / max(whole, 0.01), whole);`,
      normal_fragment_begin: 'vec2 ball = (vLeaf - vec2(0.5, 0.45)) * vec2(1.7, 1.5); vec3 up = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz, normal = normalize(vRight * ball.x + up * (ball.y + 0.25) + vToward * 0.55), nonPerturbedNormal = normal;', aomap_fragment: '@\nreflectedLight.indirectDiffuse *= 1.7; reflectedLight.indirectSpecular *= 0.2; reflectedLight.directSpecular *= 0.35;' },
  });
  sunThrough(mat, 0.5);
  for (const list of cells.values()) {
    const g = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0); g.setAttribute('aKind', new THREE.InstancedBufferAttribute(new Float32Array(list.map((l) => (l[3] ? l[3] - 1 : Math.floor(r() * KINDS)))), 1));
    const m = new THREE.InstancedMesh(g, mat, list.length);
    list.forEach(([x, y, h, kind], i) => { const w = h * (forest ? shape[kind - 1] * (1.05 + 0.4 * r()) : 1.15 + 0.4 * r()) * (r() < 0.5 ? -1 : 1), v = 1.5 + 0.9 * r(); /* a negative width turns the picture round; depth has to turn with it, or the tree stands askew to the camera, seen thin or edge on */ m.setMatrixAt(i, M.makeScale(w, h * (forest ? 1 : 1.18), w).setPosition(x, C.groundZ(x, y) - 0.4, -y)); if (forest) { const k = kind < 5 && !own ? 0.62 + 0.4 * r() : 0.72 + 0.5 * r(); /* spruce is dark and bluish, beech a mid green */ m.setColorAt(i, kind < 5 && !own ? tint.setRGB(k * 0.72, k * 0.98, k * 1.02) : tint.setRGB(k * (0.72 + 0.2 * r()), k, k * 0.62)); } else m.setColorAt(i, tint.setRGB(v * (0.92 + 0.3 * r()), v, v * 0.85)); });
    m.computeBoundingSphere(); if (forest) { m.castShadow = true; m.customDepthMaterial = shade; } out.add(m);
  }
  return { group: out, close };
}
