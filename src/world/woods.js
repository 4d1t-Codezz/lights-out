// The woods round a circuit, out to the horizon (woods.bin, from scripts/track/16_woods.py). A tree this far off is a picture of one that turns to face you, lit as the round thing it stands for.
import * as THREE from 'three';
import { canvasTexture, flooded, patch, rng, sunThrough } from './util.js';

const KINDS = 4, PX = 512, NEAR = 70; // metres from the road within which a tree gets a real trunk and branches (oaks.js)

// Four trees side by side: leaves painted clump by clump from the back to the front, dark inside and underneath, bright on top.
function portraits() {
  return canvasTexture(PX * KINDS, PX, (c) => {
    const r = rng(23), leaf = (x, y, s, v) => { c.fillStyle = `rgb(${(40 + 88 * v) | 0},${(52 + 96 * v) | 0},${(26 + 46 * v) | 0})`; c.beginPath(); c.ellipse(x, y, s, s * 0.5, r() * 6.28, 0, 7); c.fill(); };
    c.fillStyle = 'rgba(58,72,38,0.004)'; c.fillRect(0, 0, PX * KINDS, PX);
    for (let k = 0; k < KINDS; k++) {
      const cx = PX * (k + 0.5), slim = [1, 0.86, 1.06, 0.74][k]; c.strokeStyle = '#3a3128'; c.lineCap = 'round';
      for (let b = 0; b < 7; b++) { c.lineWidth = b ? 7 : 20; c.beginPath(); c.moveTo(cx, PX); c.quadraticCurveTo(cx + (r() - 0.5) * 30, PX * 0.72, cx + (b ? (r() - 0.5) * 300 * slim : 0), PX * (b ? 0.35 + 0.25 * r() : 0.5)); c.stroke(); }
      const clumps = Array.from({ length: 46 }, () => { const a = r() * 6.28, d = Math.sqrt(r()); return [cx + Math.cos(a) * d * 178 * slim, PX * 0.44 + Math.sin(a) * d * 168, 34 + 34 * r(), r()]; }).sort((a, b) => a[3] - b[3]);
      for (const [x, y, s, depth] of clumps) for (let n = 0; n < 150; n++) { const a = r() * 6.28, d = Math.sqrt(r()) * s, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.8, up = 0.5 - (py - y) / (2.2 * s), high = 1 - py / PX; leaf(px, py, 4 + 4 * r(), Math.min(1, Math.max(0, 0.5 * up + 0.3 * high + 0.25 * depth + 0.24 * (r() - 0.5) - 0.12))); }
    }
  }, { wrap: false });
}

export function woods(C, bin, flood) {
  const t = new Int16Array(bin), T = C.track, out = new THREE.Group(), close = [], cells = new Map(), spots = []; for (let i = 0; i < T.n; i += 8) spots.push([T.x[i], T.y[i]]);
  const mapped = C.scenery.trees, all = []; for (let k = 0; k < t.length; k += 3) all.push([t[k], t[k + 1], t[k + 2] / 10]); for (let k = 0; k < mapped.length; k += 2) all.push([mapped[k], mapped[k + 1], 5 + ((k * 7) % 30) / 10]);
  for (const [x, y, h] of all) {
    let d = Infinity; for (const [a, b] of spots) d = Math.min(d, (a - x) ** 2 + (b - y) ** 2);
    if (d < NEAR * NEAR) { close.push(x, y); continue; }
    const key = `${Math.floor(x / 700)},${Math.floor(y / 700)}`; if (!cells.has(key)) cells.set(key, []); cells.get(key).push([x, y, h]);
  }
  const mat = flooded(new THREE.MeshStandardMaterial({ map: portraits(), alphaTest: 0.4, roughness: 0.9 }), flood, 0.05), r = rng(31), M = new THREE.Matrix4(), tint = new THREE.Color();
  patch(mat, 'woods', {
    vertHead: 'attribute float aKind; varying vec2 vLeaf; varying vec3 vRight, vToward;',
    vert: {
      uv_vertex: `@\nvMapUv = vec2((uv.x + aKind) / ${KINDS}.0, uv.y); vLeaf = uv;`,
      begin_vertex: `vec3 stand = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; vec2 to = normalize(cameraPosition.xz - stand.xz + 1e-4); vec3 transformed = vec3(to.y * position.x, position.y, -to.x * position.x);
        vRight = (viewMatrix * vec4(to.y, 0.0, -to.x, 0.0)).xyz; vToward = (viewMatrix * vec4(to.x, 0.0, to.y, 0.0)).xyz;`,
    },
    fragHead: 'varying vec2 vLeaf; varying vec3 vRight, vToward;',
    frag: { normal_fragment_begin: 'vec2 ball = (vLeaf - vec2(0.5, 0.45)) * vec2(1.7, 1.5); vec3 up = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz, normal = normalize(vRight * ball.x + up * (ball.y + 0.25) + vToward * 0.55), nonPerturbedNormal = normal;' },
  });
  sunThrough(mat, 0.25);
  for (const list of cells.values()) {
    const g = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0); g.setAttribute('aKind', new THREE.InstancedBufferAttribute(new Float32Array(list.length).map(() => Math.floor(r() * KINDS)), 1));
    const m = new THREE.InstancedMesh(g, mat, list.length);
    list.forEach(([x, y, h], i) => { const w = h * (1.0 + 0.35 * r()), v = 0.62 + 0.34 * r(); m.setMatrixAt(i, M.makeScale(w, h * 1.08, w).setPosition(x, C.groundZ(x, y) - 0.4, -y)); m.setColorAt(i, tint.setRGB(v * (0.92 + 0.3 * r()), v, v * 0.85)); });
    m.computeBoundingSphere(); out.add(m);
  }
  return { group: out, close };
}
