// The real surroundings of Yas Marina: satellite imagery for the ground, every OpenStreetMap building
// extruded to its real height (windows light up after dark), the W hotel's LED grid shell over the track,
// Ferrari World's red roof and palms along the circuit. Positions come from public/data/world.json,
// already converted into race-data metres by scripts/build-geo.mjs.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { W, canvasTexture, applyFloodMask } from './world.js';

const rand = (a, b) => a + Math.random() * (b - a);
const WINDOW_W = 3.6, FLOOR_H = 3.3, CELLS = 8; // facade texture: 8 x 8 window cells

export async function loadWorldData(base) { return (await fetch(`${base}data/world.json`)).json(); }

function satellitePlane(geo, y, base) {
  const [tl, tr, br, bl] = geo.corners.map(([x, yy]) => W(x, yy, y));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...tl.toArray(), ...tr.toArray(), ...br.toArray(), ...bl.toArray()], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setIndex([0, 3, 1, 1, 3, 2]);
  const tex = new THREE.TextureLoader().load(`${base}${geo.img}`); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16;
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex }));
}

// The three kinds of facade around Yas Island: glass curtain walls (towers and hotels), punched windows in a
// rendered wall, and ribbon windows. One texture cell is one window bay by one floor. The glass is coated,
// so it is glossy and partly metallic (it reflects the sky, blue-grey by day); after dark some rooms light
// up (the emissive map). All maps of a style share one random layout.
const FACADES = ['curtain', 'punched', 'ribbon'];
const PANES = { // glass in one cell, as [x0, y0, x1, y1] fractions, y from the top of the floor
  curtain: [[0.015, 0.02, 0.493, 0.8], [0.507, 0.02, 0.985, 0.8]], // spandrel panel along the floor slab
  punched: [[0.2, 0.2, 0.8, 0.74]],
  ribbon: [[0, 0.24, 0.496, 0.76], [0.504, 0.24, 1, 0.76]],
};
function facadeTextures(style) {
  const S = 1024, w = S / CELLS, cells = [];
  for (let i = 0; i < CELLS; i++) for (let j = 0; j < CELLS; j++) {
    // A third of rooms lit: warm lamps or cool office light, at varied brightness, some with blinds part-drawn.
    const lit = Math.random() < 0.35 ? { rgb: Math.random() < 0.6 ? [255, 190, 120] : [200, 222, 255], k: 0.3 + Math.random() * 0.7, blind: Math.random() < 0.4 ? Math.random() * 0.6 : 0 } : null;
    cells.push({ i, j, tone: Math.random(), lit });
  }
  const glow = ({ rgb, k }, f) => `rgb(${rgb.map((v) => (v * k * f) | 0).join(',')})`;
  const panes = (fn) => { for (const k of cells) for (const [a, b, d, e] of PANES[style]) fn(k, k.i * w + a * w, k.j * w + b * w, (d - a) * w, (e - b) * w); };
  const map = canvasTexture(S, (c) => {
    c.fillStyle = style === 'curtain' ? '#8f98a2' : '#ffffff'; c.fillRect(0, 0, S, S); // aluminium, or render tinted per building
    panes((k, x, y, pw, ph) => {
      const g = c.createLinearGradient(x, y, x, y + ph), v = 84 + k.tone * 40;
      g.addColorStop(0, `rgb(${v + 14},${v + 24},${v + 32})`); g.addColorStop(1, `rgb(${v * 0.6},${v * 0.75},${v * 0.9})`);
      c.fillStyle = g; c.fillRect(x, y, pw, ph);
      if (style === 'punched') { c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(x, y + ph, pw, w * 0.035); c.fillRect(x - w * 0.02, y, w * 0.02, ph); } // reveal shadows
    });
  });
  // Roughness in green, metalness in blue (three.js reads those channels). Glass is glossy but not
  // mirror-sharp, so night reflections don't tile into neon blocks.
  const surface = canvasTexture(S, (c) => { c.fillStyle = 'rgb(0,192,0)'; c.fillRect(0, 0, S, S); panes((k, x, y, pw, ph) => { c.fillStyle = 'rgb(0,58,100)'; c.fillRect(x, y, pw, ph); }); });
  surface.colorSpace = THREE.NoColorSpace;
  const emissiveMap = canvasTexture(S, (c) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, S, S);
    panes((k, x, y, pw, ph) => {
      if (!k.lit) return;
      const g = c.createLinearGradient(x, y, x, y + ph); // ceiling lights: brightest at the top of the room
      g.addColorStop(0, glow(k.lit, 1)); g.addColorStop(1, glow(k.lit, 0.4));
      c.fillStyle = g; c.fillRect(x, y, pw, ph);
      if (k.lit.blind) { c.fillStyle = glow(k.lit, 0.18); c.fillRect(x, y, pw, ph * k.lit.blind); }
    });
  });
  return { map, roughnessMap: surface, metalnessMap: surface, emissiveMap };
}

const PALETTE = ['#e9e2d3', '#f2efe8', '#d8cdb8', '#c9c2b6', '#e4ddd0', '#b9c4cf', '#d6d9de', '#efe6d4'];
const GLASS_TINTS = ['#c4d6e0', '#b5cfc9', '#d9cbb4', '#cfd3d8', '#aebfd0'];

// Maps a data-frame point to UVs on a satellite quad (corners tl, tr, br, bl; close to axis-aligned).
function satUV(sat, x, y) {
  const [tl, tr, , bl] = sat.corners;
  return [(x - tl[0]) / (tr[0] - tl[0]), (y - bl[1]) / (tl[1] - bl[1])];
}
function insideSat(sat, x, y) { const [u, v] = satUV(sat, x, y); return u >= 0 && u <= 1 && v >= 0 && v <= 1; }

function buildingsGeometry(list, groundY, world) {
  const buckets = FACADES.map(() => ({ p: [], uv: [], c: [] })), col = new THREE.Color();
  const roofs = { near: { p: [], uv: [] }, far: { p: [], uv: [] } };
  for (const b of list) {
    const pts = []; for (let i = 0; i < b.p.length; i += 2) pts.push([b.p[i], b.p[i + 1]]);
    const top = Math.max(b.h, b.b + 4), y0 = groundY + b.b, y1 = groundY + top;
    const hash = Math.abs(Math.round(b.p[0] * 7 + b.p[1] * 3));
    const style = top > 25 ? (hash % 4 ? 0 : 2) : hash % 3; // towers are mostly glass
    col.set(style === 0 ? GLASS_TINTS[hash % GLASS_TINTS.length] : PALETTE[hash % PALETTE.length]);
    const { p: wp, uv: wu, c: wc } = buckets[style];
    let run = 0;
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length], len = Math.hypot(bx - ax, by - ay);
      const A = W(ax, ay, y0), B = W(bx, by, y0), C = W(bx, by, y1), D = W(ax, ay, y1);
      const u0 = run / WINDOW_W / CELLS, u1 = (run + len) / WINDOW_W / CELLS, v0 = b.b / FLOOR_H / CELLS, v1 = top / FLOOR_H / CELLS;
      for (const [p, u, v] of [[A, u0, v0], [B, u1, v0], [C, u1, v1], [A, u0, v0], [C, u1, v1], [D, u0, v1]]) { wp.push(p.x, p.y, p.z); wu.push(u, v); wc.push(col.r, col.g, col.b); }
      run += len;
    }
    const tris = THREE.ShapeUtils.triangulateShape(pts.map(([x, y]) => new THREE.Vector2(x, y)), []);
    const which = insideSat(world.sat.near, pts[0][0], pts[0][1]) ? 'near' : 'far', R = roofs[which];
    for (const t of tris) for (const k of t) { const q = W(pts[k][0], pts[k][1], y1); R.p.push(q.x, q.y, q.z); R.uv.push(...satUV(world.sat[which], pts[k][0], pts[k][1])); }
  }
  const walls = buckets.map(({ p, uv, c }) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    g.computeVertexNormals();
    return g;
  });
  const roofGeo = {};
  for (const [k, R] of Object.entries(roofs)) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(R.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(R.uv, 2)); g.computeVertexNormals();
    roofGeo[k] = g;
  }
  return { walls, roofs: roofGeo };
}

function palmGeometries() {
  const trunk = new THREE.CylinderGeometry(0.16, 0.28, 9, 7, 6); trunk.translate(0, 4.5, 0);
  const pos = trunk.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setX(i, pos.getX(i) + Math.pow(pos.getY(i) / 9, 2) * 0.6);
  trunk.computeVertexNormals();
  const fronds = [];
  for (let k = 0; k < 10; k++) {
    const f = new THREE.PlaneGeometry(1.1, 4.6, 1, 6); f.translate(0, 2.3, 0); f.rotateX(-Math.PI / 2);
    const p = f.attributes.position;
    for (let i = 0; i < p.count; i++) { const z = -p.getZ(i); p.setY(i, 0.9 * z - 0.22 * z * z); }
    f.computeVertexNormals(); f.rotateY((k / 10) * Math.PI * 2 + rand(-0.15, 0.15)); f.translate(0.6, 9, 0);
    fronds.push(f);
  }
  const leaf = canvasTexture(128, (c, s) => {
    c.clearRect(0, 0, s, s); c.strokeStyle = '#3d6b2a'; c.lineWidth = 3; c.beginPath(); c.moveTo(s / 2, 0); c.lineTo(s / 2, s); c.stroke();
    for (let y = 4; y < s; y += 5) { const w = (s / 2) * Math.sin((y / s) * Math.PI) * 0.95; c.strokeStyle = y % 10 ? '#4f8a35' : '#3a6a28'; c.beginPath(); c.moveTo(s / 2, y); c.lineTo(s / 2 - w, y + 9); c.moveTo(s / 2, y); c.lineTo(s / 2 + w, y + 9); c.stroke(); }
  });
  return { trunk, crown: mergeGeometries(fronds), leaf };
}

export function buildScenery(meta, tm, world, standCenters, flood, base) {
  const group = new THREE.Group();
  const groundY = Math.min(...meta.track.z) - 0.35;

  // Satellite ground: wide area first, the detailed circuit image just above it.
  const far = satellitePlane(world.sat.far, groundY - 0.25, base), near = satellitePlane(world.sat.near, groundY, base);
  const satMats = [far.material, near.material];
  for (const m of [far, near]) { applyFloodMask(m.material, flood, 0.3); group.add(m); }

  // Real buildings.
  const { walls, roofs } = buildingsGeometry(world.buildings, groundY, world);
  const wallMats = FACADES.map((style) => new THREE.MeshStandardMaterial({ vertexColors: true, ...facadeTextures(style), emissive: 0xffffff, emissiveIntensity: 0, roughness: 1, metalness: 1 }));
  const wallMeshes = walls.map((g, k) => { const mesh = new THREE.Mesh(g, wallMats[k]); mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); return mesh; });
  const roofMats = [], roofMeshes = [];
  for (const k of ['near', 'far']) {
    const mat = new THREE.MeshBasicMaterial({ map: (k === 'near' ? near : far).material.map });
    roofMats.push(mat);
    const r = new THREE.Mesh(roofs[k], mat); r.castShadow = true; group.add(r); roofMeshes.push(r);
  }

  // W hotel grid shell, centred on the track where it passes under the hotel, along the track.
  let shellMat = null, shell = null;
  if (world.wHotel) {
    let best = 0, bd = Infinity;
    for (let i = 0; i < tm.n; i++) { const d = Math.hypot(tm.x[i] - world.wHotel.x, tm.y[i] - world.wHotel.y); if (d < bd) { bd = d; best = i; } }
    const shellTex = canvasTexture(256, (c, s) => { c.clearRect(0, 0, s, s); c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 3; for (let k = -s; k <= s * 2; k += 32) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + s, s); c.moveTo(k + s, 0); c.lineTo(k, s); c.stroke(); } });
    shellTex.repeat.set(22, 8);
    shellMat = new THREE.MeshBasicMaterial({ map: shellTex, color: 0x8a5cff, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
    shell = new THREE.Mesh(new THREE.SphereGeometry(1, 72, 24, 0, Math.PI * 2, 0, Math.PI / 2), shellMat);
    shell.scale.set(110, 50, 44); shell.position.copy(tm.point(best, 0, groundY - tm.z[best] + 6)); shell.rotation.y = Math.atan2(-tm.ty[best], tm.tx[best]);
    group.add(shell);
  }

  // Palms just outside the walls, away from the stands.
  const { trunk, crown, leaf } = palmGeometries();
  const spots = [];
  for (let s = 0; s < tm.length; s += 26) for (const side of [1, -1]) {
    if (Math.random() < 0.45) continue;
    const i = tm.stationIndex(s), ro = side > 0 ? tm.runoff.left[i] : tm.runoff.right[i];
    if (ro < 4) continue;
    const p = tm.point(i, side * (tm.hw[i] + ro + rand(3, 9)), groundY - tm.z[i]);
    if (standCenters.some((c) => c.distanceTo(p) < 120)) continue;
    spots.push(p);
  }
  const trunkMesh = new THREE.InstancedMesh(trunk, new THREE.MeshStandardMaterial({ color: 0x8a7458, roughness: 1 }), spots.length);
  const crownMesh = new THREE.InstancedMesh(crown, new THREE.MeshStandardMaterial({ map: leaf, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8 }), spots.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  spots.forEach((p, k) => { const sc = rand(0.85, 1.3); q.setFromAxisAngle(up, rand(0, Math.PI * 2)); m.compose(p, q, new THREE.Vector3(sc, sc, sc)); trunkMesh.setMatrixAt(k, m); crownMesh.setMatrixAt(k, m); });
  trunkMesh.castShadow = crownMesh.castShadow = true;
  for (const mat of [trunkMesh.material, crownMesh.material]) applyFloodMask(mat, flood, 0.3);
  group.add(trunkMesh, crownMesh);

  return {
    group,
    occluders: [...wallMeshes, ...roofMeshes, trunkMesh, crownMesh], // for camera line-of-sight checks
    palms: spots,
    hotelShell: shell,
    update(time, night) {
      for (const mat of wallMats) {
        mat.emissiveIntensity = 0.5 * night; // only the lit windows glow
        mat.roughness = 1 + 1.5 * night; mat.metalness = 1 - 0.7 * night; // the night panorama is a neon city; Yas glass reads dark
        mat.color.setScalar(0.72 - 0.5 * night); // pale render reads as white glare in the low sun otherwise
      }
      for (const m of [...satMats, ...roofMats]) m.color.setScalar(0.95 - 0.45 * night);
      if (shellMat) { shellMat.color.setHSL((0.72 + time * 0.01) % 1, 0.85, 0.5); shellMat.opacity = 0.2 + 0.65 * night; }
    },
  };
}
