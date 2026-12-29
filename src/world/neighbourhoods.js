// The graphics chip draws a mesh whole or not at all. One that runs round the whole circuit is therefore always drawn whole, behind the camera and all,
// and again for the shadows. This cuts such meshes into neighbourhoods, so that only the ones in view cost anything. The picture stays the same.
import * as THREE from 'three';

const CELL = 260, WIDEST = 20000, WIDE = 300, WORTH = 5000; // metres, metres, metres, triangles: every piece costs the processor a little, so it has to spare the graphics chip at least this much
// Sorts things by the square they stand in. The squares grow until each holds enough on average. Things on all four sides of the middle never share one square, so beyond WIDEST they stay together.
function sorted(n, place, most) {
  for (let size = CELL; size < WIDEST; size *= 1.5) { const cells = new Map(); for (let i = 0; i < n; i++) { const [x, z] = place(i), key = `${Math.floor(x / size)},${Math.floor(z / size)}`, l = cells.get(key); if (l) l.push(i); else cells.set(key, [i]); } if (cells.size <= Math.max(1, most)) return [...cells.values()]; }
  return [];
}
const alike = (part, m) => { Object.assign(part, { name: m.name, castShadow: m.castShadow, receiveShadow: m.receiveShadow, renderOrder: m.renderOrder, customDepthMaterial: m.customDepthMaterial }); part.layers.mask = m.layers.mask; return part; };

function cutMesh(m, worth) {
  const g = m.geometry, p = g.attributes.position, index = g.index, n = (index ? index.count : p.count) / 3, at = (k) => (index ? index.getX(k) : k), v = new THREE.Vector3();
  const cells = sorted(n, (t) => { let x = 0, z = 0; for (let k = t * 3; k < t * 3 + 3; k++) { x += p.getX(at(k)) / 3; z += p.getZ(at(k)) / 3; } return [x, z]; }, n / worth); if (cells.length < 2) return;
  const parts = cells.map((ts) => { // the corners themselves are shared, not copied
    const list = ts.flatMap((t) => [at(t * 3), at(t * 3 + 1), at(t * 3 + 2)]), q = new THREE.BufferGeometry(), box = new THREE.Box3(), ball = new THREE.Sphere(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(new THREE.BufferAttribute(p.count > 65535 ? new Uint32Array(list) : new Uint16Array(list), 1));
    for (const i of list) box.expandByPoint(v.fromBufferAttribute(p, i)); box.getCenter(ball.center); for (const i of list) ball.radius = Math.max(ball.radius, ball.center.distanceTo(v.fromBufferAttribute(p, i))); q.boundingBox = box; q.boundingSphere = ball; return q;
  });
  m.geometry = parts[0]; for (const q of parts.slice(1)) m.add(alike(new THREE.Mesh(q, m.material), m)); // the rest hang from the first, so hiding it hides them all
}
function cutInstances(m, worth, each) {
  const M = new THREE.Matrix4(), c = new THREE.Color(), cells = sorted(m.count, (i) => { m.getMatrixAt(i, M); return [M.elements[12], M.elements[14]]; }, (each * m.count) / worth); if (cells.length < 2) return;
  const parts = cells.map((list) => { const q = new THREE.InstancedMesh(m.geometry, m.material, list.length); list.forEach((i, k) => { m.getMatrixAt(i, M); q.setMatrixAt(k, M); if (m.instanceColor) { m.getColorAt(i, c); q.setColorAt(k, c); } }); q.computeBoundingSphere(); return q; });
  const [first, ...rest] = parts; m.instanceMatrix = first.instanceMatrix; m.instanceColor = first.instanceColor; m.count = first.count; m.boundingSphere = first.boundingSphere; m.boundingBox = null; for (const q of rest) m.add(alike(q, m));
}
export function neighbourhoods(root, { worth = WORTH } = {}) {
  const list = []; root.traverse((m) => { if (m.isMesh && m.frustumCulled && !m.isSkinnedMesh && !Array.isArray(m.material) && !m.geometry.isInstancedBufferGeometry) list.push(m); });
  for (const m of list) {
    const g = m.geometry, each = (g.index ? g.index.count : g.attributes.position.count) / 3;
    if (m.isInstancedMesh) { if (each * m.count < worth * 2 || Object.values(g.attributes).some((a) => a.isInstancedBufferAttribute)) continue; if (!m.boundingSphere) m.computeBoundingSphere(); if (m.boundingSphere.radius > WIDE) cutInstances(m, worth, each); continue; }
    if (each < worth * 2 || g.drawRange.count !== Infinity) continue; if (!g.boundingSphere) g.computeBoundingSphere(); if (g.boundingSphere.radius > WIDE) cutMesh(m, worth);
  }
}
