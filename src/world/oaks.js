// Broad, round-headed trees (live oak, cedar elm): a forked trunk and a crown of leafy sprays lit as one soft ball.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { W, simplerFar, reindexed, canvasTexture, geometry, patch, flooded, rng, sunThrough } from './util.js';
export function oaks(C, flood) {
  const rand = rng(11), between = (a, b) => a + rand() * (b - a), g = new THREE.Group(), t = C.scenery.trees; if (!t.length) return g;
  const leaf = canvasTexture(512, 512, (c, w) => { // one spray: twigs running out from the middle, crowded with small leaves
    c.fillStyle = 'rgba(62,78,40,0.004)'; c.fillRect(0, 0, w, w); c.lineCap = 'round'; const r = rng(5);
    for (let k = 0; k < 26; k++) { const a = r() * 6.28, l = w * (0.2 + 0.26 * r()); c.strokeStyle = '#4b4032'; c.lineWidth = 3; c.beginPath(); c.moveTo(w / 2, w / 2); c.lineTo(w / 2 + Math.cos(a) * l, w / 2 + Math.sin(a) * l); c.stroke(); }
    for (let k = 0; k < 1500; k++) { const a = r() * 6.28, d = w * 0.47 * Math.sqrt(r()) * (0.82 + 0.18 * Math.sin(a * 5 + 1)), x = w / 2 + Math.cos(a) * d, y = w / 2 + Math.sin(a) * d, v = r(); c.fillStyle = ['#4d5f30', '#5d7139', '#3d4d27', '#6c7f45', '#475a2e'][Math.floor(v * 5)]; c.save(); c.translate(x, y); c.rotate(r() * 6.28); c.beginPath(); c.ellipse(0, 0, 10, 4.6, 0, 0, 7); c.fill(); c.restore(); }
  }, { wrap: false });
  const kinds = [0, 1, 2].map((kind) => {
    const limbs = [], add = (x0, y0, z0, x1, y1, z1, r0, r1) => { const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1), l = a.distanceTo(b), q = new THREE.CylinderGeometry(r1, r0, l, 7, 1, true); q.translate(0, l / 2, 0); q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())); q.translate(x0, y0, z0); limbs.push(q); };
    add(0, -0.3, 0, 0.1, 2.1, 0, 0.34, 0.24); const balls = [[0, 5.4, 0, 2.3]]; for (let k = 0; k < 5; k++) { const a = k * 1.257 + between(-0.3, 0.3) + kind, d = between(1.7, 2.6), y = between(3.5, 4.9); add(0.1, 2.0, 0, Math.cos(a) * d * 0.8, y - 0.3, Math.sin(a) * d * 0.8, 0.17, 0.07); balls.push([Math.cos(a) * d, y, Math.sin(a) * d, between(1.5, 2.1)]); }
    const pos = [], nor = [], uv = [], col = [], idx = [], n = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3();
    balls.forEach(([bx, by, bz, R], b) => { const N = b ? 15 : 20; for (let k = 0; k < N; k++) {
      const h = 1 - (2 * (k + 0.5)) / N, a = k * 2.39996 + b, f = Math.sqrt(1 - h * h); n.set(f * Math.cos(a), h, f * Math.sin(a)); up.set(between(-1, 1), between(-1, 1), between(-1, 1)).normalize(); u.crossVectors(up, n).normalize(); u.addScaledVector(n, between(-0.5, 0.5)).normalize(); v.crossVectors(n, u).normalize(); const s = R * between(0.62, 0.85), o = pos.length / 3;
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.set(bx, by, bz).addScaledVector(n, R * 0.72).addScaledVector(u, x * s).addScaledVector(v, y * s); pos.push(p.x, p.y, p.z); const q = p.clone().sub(up.set(0, 3.4, 0)).normalize().multiplyScalar(0.7).addScaledVector(n, 0.5).normalize(); nor.push(q.x, q.y, q.z); uv.push((x + 1) / 2, (y + 1) / 2); const c = 0.5 + 0.5 * Math.min(1, Math.max(0, (p.y - 2.2) / 4.4)); col.push(c, c, c); } idx.push(o, o + 1, o + 2, o, o + 2, o + 3); } });
    const crown = geometry(pos, idx, { uv: [uv, 2], color: [col, 3] }); crown.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); const wide = [], sprays = pos.length / 12, fi = []; /* from afar: a third of the sprays, each larger, on a bare trunk */
    for (let k = 0; k < sprays; k++) { const c = [0, 1, 2].map((a) => (pos[k * 12 + a] + pos[k * 12 + 6 + a]) / 2); for (let q = 0; q < 12; q++) wide.push(c[q % 3] + (pos[k * 12 + q] - c[q % 3]) * 1.5); if (k % 3 === 0) fi.push(...idx.slice(k * 6, k * 6 + 6)); }
    const distant = reindexed(crown, fi), trunks = mergeGeometries(limbs); distant.setAttribute('position', new THREE.Float32BufferAttribute(wide, 3)); return [trunks, crown, reindexed(trunks, Array.from(trunks.index.array).slice(0, 42)), distant];
  });
  const wood = flooded(new THREE.MeshStandardMaterial({ color: 0x5a4f43, roughness: 1 }), flood, 0.1), green = flooded(new THREE.MeshStandardMaterial({ map: leaf, vertexColors: true, alphaTest: 0.35, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.8 }), flood, 0.1);
  patch(green, 'palm', { frag: { normal_fragment_begin: 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;' } }); sunThrough(green, 0.38);
  const cells = new Map(), q = new THREE.Quaternion(), e = new THREE.Euler(), tint = new THREE.Color();
  for (let k = 0; k < t.length; k += 2) { const x = t[k], y = t[k + 1], wall = {}; C.track.wall(x, y, wall); if (wall.d > -1) continue; const s = between(0.65, 1.25), key = `${Math.floor(x / 250)},${Math.floor(y / 250)},${k / 2 % 3}`; if (!cells.has(key)) cells.set(key, []); cells.get(key).push(new THREE.Matrix4().compose(W(x, y, C.groundZ(x, y) - 0.1), q.setFromEuler(e.set(0, rand() * 6.28, 0)), new THREE.Vector3(s, s * between(0.8, 1.1), s))); }
  for (const [key, list] of cells) { const [limb, crown, pole, distant] = kinds[+key.split(',')[2]]; for (const [geo, mat, far] of [[limb, wood, pole], [crown, green, distant]]) { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((M, k) => { m.setMatrixAt(k, M); const v = 0.8 + ((k * 37) % 23) / 60; m.setColorAt(k, tint.setRGB(v * (1 + ((k * 13) % 7) * 0.035), v, v * 0.9)); }); m.computeBoundingSphere(); m.castShadow = true; simplerFar(m, far, 130); g.add(m); } }
  return g;
}
