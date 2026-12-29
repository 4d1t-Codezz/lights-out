// Pieces that share a material are drawn as one: they must stay where they stood.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { joined } from '../src/world/util.js';

test('pieces of one material become one, in the same place', () => {
  const steel = new THREE.MeshStandardMaterial(), lamp = new THREE.MeshStandardMaterial(), g = new THREE.Group();
  for (const x of [-3, 4]) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 1), steel); m.position.x = x; m.castShadow = true; g.add(m); } g.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), lamp));
  const box = new THREE.Box3().setFromObject(g).clone(); joined(g); assert.equal(g.children.length, 2); assert.ok(new THREE.Box3().setFromObject(g).equals(box)); assert.equal(g.children.find((m) => m.material === steel).castShadow, true);
});
