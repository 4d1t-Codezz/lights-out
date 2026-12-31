import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { coarse, reach } from '../src/world/car-models.js';

test("the shadow's shape is far lighter than the car's, and nowhere more than a shadow dot from it", () => {
  const fine = new THREE.SphereGeometry(0.33, 160, 160), light = coarse(fine), v = new THREE.Vector3(); let out = 0;
  assert.ok(light.index.count < fine.index.count * 0.4, `${light.index.count} of ${fine.index.count}`); for (let i = 0; i < light.attributes.position.count; i++) out = Math.max(out, Math.abs(v.fromBufferAttribute(light.attributes.position, i).length() - 0.33)); assert.ok(out < 0.02, String(out));
});
test('big flat panels keep their corners and the way they face', () => {
  const box = new THREE.BoxGeometry(2, 1, 1), q = coarse(box), n = (g) => { const p = g.attributes.position, [a, b, c] = [0, 1, 2].map((j) => new THREE.Vector3().fromBufferAttribute(p, g.index.getX(j))); return b.sub(a).cross(c.sub(a)).normalize().toArray().map((v) => Math.round(v)).join(); };
  assert.equal(q.index.count, box.index.count); assert.equal(n(q), n(box));
});
test('a piece is as big as what there is to see of it, not as the gap between its halves', () => {
  const l = new THREE.PlaneGeometry(0.2, 0.05), both = mergeGeometries([l.clone().translate(0, 0, -0.75), l.clone().translate(0, 0, 0.75)]); assert.ok(reach(both) < 0.15, String(reach(both)));
  const body = new THREE.BoxGeometry(4, 0.5, 0.6); assert.ok(reach(body) > 1.9, String(reach(body)));
});
