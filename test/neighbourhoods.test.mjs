import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { neighbourhoods } from '../src/world/neighbourhoods.js';

const row = (n, gap) => { // n small boxes in a row, as one mesh
  const P = [], I = []; for (let i = 0; i < n; i++) { const b = new THREE.BoxGeometry(4, 4, 4), a = P.length / 3; b.translate(i * gap, 0, 0); P.push(...b.attributes.position.array); I.push(...[...b.index.array].map((k) => k + a)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g;
};
const corners = (g) => { const p = g.attributes.position, l = []; for (let k = 0; k < g.index.count; k += 3) l.push([0, 1, 2].map((j) => { const i = g.index.getX(k + j); return [p.getX(i), p.getY(i), p.getZ(i)].join(); }).join(' ')); return l; };
const all = (root) => { const l = []; root.traverse((m) => { if (m.isMesh) l.push(m); }); return l; };

test('a mesh as long as the circuit becomes neighbourhoods, with every triangle kept once', () => {
  const m = new THREE.Mesh(row(300, 10), new THREE.MeshBasicMaterial()), before = corners(m.geometry).sort(), root = new THREE.Group(); m.castShadow = true; m.renderOrder = 2; root.add(m); neighbourhoods(root, { worth: 100 });
  const parts = all(root); assert.ok(parts.length > 5); assert.deepEqual(parts.flatMap((q) => corners(q.geometry)).sort(), before);
  for (const q of parts) { q.geometry.boundingSphere ?? q.geometry.computeBoundingSphere(); assert.ok(q.geometry.boundingSphere.radius < 250); assert.equal(q.castShadow, true); assert.equal(q.renderOrder, 2); assert.equal(q.material, m.material); }
  m.visible = false; let seen = 0; root.traverseVisible((q) => { if (q.isMesh) seen++; }); assert.equal(seen, 0, 'hiding the mesh hides all of it');
});
test('every corner of a part lies inside the ball it is judged by, so nothing in view is left out', () => {
  const root = new THREE.Group(); root.add(new THREE.Mesh(row(300, 10), new THREE.MeshBasicMaterial())); neighbourhoods(root, { worth: 100 }); const v = new THREE.Vector3();
  for (const { geometry: g } of all(root)) for (const i of g.index.array) assert.ok(g.boundingSphere.distanceToPoint(v.fromBufferAttribute(g.attributes.position, i)) < 1e-3);
});
test('repeated things keep their places and colours', () => {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 400), M = new THREE.Matrix4(), c = new THREE.Color(), list = (q) => Array.from({ length: q.count }, (_, i) => { q.getMatrixAt(i, M); q.getColorAt(i, c); return `${M.elements[12]} ${c.r.toFixed(3)}`; });
  for (let i = 0; i < 400; i++) { m.setMatrixAt(i, M.makeTranslation(i * 8, 0, 0)); m.setColorAt(i, c.setRGB(i / 400, 0, 0)); } const before = list(m).sort(), root = new THREE.Group(); root.add(m); neighbourhoods(root, { worth: 100 });
  const parts = all(root); assert.ok(parts.length > 5); assert.deepEqual(parts.flatMap(list).sort(), before);
});
test('small things, and things that move their own corners, are left alone', () => {
  const root = new THREE.Group(), small = new THREE.Mesh(row(5, 10), new THREE.MeshBasicMaterial()), waving = new THREE.Mesh(row(300, 10), new THREE.MeshBasicMaterial()); waving.frustumCulled = false; root.add(small, waving); neighbourhoods(root, { worth: 100 }); assert.equal(all(root).length, 2);
});
test('a mesh is not cut into crumbs: each piece costs the processor something', () => {
  const root = new THREE.Group(); root.add(new THREE.Mesh(row(600, 40), new THREE.MeshBasicMaterial())); neighbourhoods(root, { worth: 1200 }); const n = all(root).length; assert.ok(n > 1 && n <= 6, String(n));
});
test('a mesh on all four sides of the middle, too light to cut in four, is drawn whole at once', () => { // it always touches four squares, however large they grow
  const g = row(300, 4), root = new THREE.Group(); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) - 600, p.getY(i), (Math.floor(i / 24) % 2 ? 1 : -1) * 400 + p.getZ(i));
  root.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial())); const t = performance.now(); neighbourhoods(root, { worth: 1300 }); assert.equal(all(root).length, 1); assert.ok(performance.now() - t < 200, `took ${Math.round(performance.now() - t)} ms`);
});
