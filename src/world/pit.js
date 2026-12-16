// The pit lane you can drive through: road and markings, eleven working garages, the stands on the pit wall, the tunnel under
// the track, and the people. Built in the lane's own measurements, so it follows whatever pit.json says.
import * as THREE from 'three';
import { geometry, patch, flooded, canvasTexture, loadTexture, NOISE } from './util.js';
import { band } from './circuit.js';
import { loadPerson, bakePeople, crowd, Crew, kitOf, LIT } from './crew.js';
const FONT = '"Titillium Web", system-ui', clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const TEAM_COLOR = { McLaren: '#ff8000', Mercedes: '#00d7b6', 'Red Bull Racing': '#2b4fae', Ferrari: '#e3001b', Williams: '#1868db', 'Racing Bulls': '#6c98ff', 'Aston Martin': '#229971', 'Haas F1 Team': '#9c9fa2', Audi: '#d8301a', Alpine: '#00a1e8', Cadillac: '#a9a9ad' };
const DEEP = 9, OPEN_H = 4.2, TOP_H = 5.9; // garage depth, door height, top of the team sign

// collects many coloured boxes into one mesh; glow = how strongly a part lights itself
class Parts {
  constructor() { Object.assign(this, { p: [], n: [], c: [], g: [], i: [] }); this.col = new THREE.Color(); }
  add(geo, m, color, glow = 0) {
    const P = geo.attributes.position, N = geo.attributes.normal, b = this.p.length / 3, v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m); this.col.set(color);
    for (let k = 0; k < P.count; k++) { v.fromBufferAttribute(P, k).applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, k).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(this.col.r, this.col.g, this.col.b); this.g.push(glow); }
    const I = geo.index; if (I) for (let k = 0; k < I.count; k++) this.i.push(b + I.getX(k)); else for (let k = 0; k < P.count; k++) this.i.push(b + k);
  }
  mesh(mat, shadow = true) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aGlow', new THREE.Float32BufferAttribute(this.g, 1)); g.setIndex(this.i); const m = new THREE.Mesh(g, mat); m.castShadow = shadow; m.receiveShadow = true; return m; }
}
const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 18), TYRE = new THREE.TorusGeometry(0.25, 0.115, 10, 22), O = new THREE.Object3D();
TYRE.scale(1, 1, 1.5);
const glowMat = (rough = 0.6, metal = 0) => patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: metal }), 'glow', { uniforms: { uLit: LIT }, vertHead: 'attribute float aGlow; varying float vGlow;', vert: { begin_vertex: '@\nvGlow = aGlow;' }, fragHead: 'varying float vGlow; uniform float uLit;', frag: { opaque_fragment: 'outgoingLight += diffuseColor.rgb * (vGlow * 2.2 + uLit * step(vGlow, 0.01));\n@' } });

function laneRoad(L, tex, flood) {
  const from = Math.max(0, L.enter - 14), to = Math.min(L.n - 2, L.leave + 14), g = band(L, from, to, (i) => [[L.wl[i] + 0.15, 0.012, L.wl[i] + 0.15], [L.wl[i] * 0.4, 0.02, L.wl[i] * 0.4], [-L.wr[i] * 0.4, 0.02, -L.wr[i] * 0.4], [-L.wr[i] - 0.35, 0.012, -L.wr[i] - 0.35]].map(([d, h, a]) => [d, h, [a, L.wl[i], L.wr[i]]]), ['aLane']);
  if (L.right < 0) { const A = g.attributes.aLane; for (let k = 0; k < A.count; k++) A.setXYZ(k, -A.getX(k), A.getZ(k), A.getY(k)); } // the shader thinks of the garages as being on the right
  const s = new Float32Array(g.attributes.position.count); for (let k = 0; k < s.length; k++) s[k] = from + Math.floor(k / 4); g.setAttribute('aS', new THREE.BufferAttribute(s, 1));
  const mat = new THREE.MeshStandardMaterial({ map: tex.map, normalMap: tex.normal, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.85, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 0.6, polygonOffsetUnits: 2 }), n = L.boxes.length;
  patch(mat, 'pitlane', {
    uniforms: { uBoxes: { value: [...L.boxes] }, uTeams: { value: L.teams.map((t) => new THREE.Color(TEAM_COLOR[t] || '#888')) }, uLim: { value: new THREE.Vector2(...L.limit) }, uBoxD: { value: -Math.abs(L.boxD) }, uStrip: { value: 0.75 - Math.abs(L.garages - L.fastLane) } },
    vertHead: 'attribute vec3 aLane; attribute float aS; varying vec3 vLane; varying float vS;', vert: { begin_vertex: '@\nvLane = aLane; vS = aS;' },
    fragHead: `varying vec3 vLane; varying float vS; uniform float uBoxes[${n}]; uniform vec3 uTeams[${n}]; uniform vec2 uLim; uniform float uBoxD, uStrip; float gP; ${NOISE}
      float ln(float x, float w, float a) { return smoothstep(w + a, w - a, abs(x)); }
      float within(float v, float a, float b, float q) { return smoothstep(a - q, a + q, v) * smoothstep(b + q, b - q, v); }`,
    frag: {
      map_fragment: `float d = vLane.x, ad = fwidth(d) + 0.004, as = fwidth(vS) + 0.004, zone = within(vS, uLim.x, uLim.y, as);
        float mean = dot(textureLod(map, vec2(0.5), 11.0).rgb, vec3(0.333)), grain = clamp(dot(texture2D(map, vMapUv).rgb, vec3(0.333)) / mean, 0.4, 2.2), inner = smoothstep(-2.5 + ad, -2.5 - ad, d) * zone;
        float alb = mix(0.085, 0.15, inner) * mix(1.0, grain, 0.45) * (0.84 + 0.3 * nNoise(vec2(vS * 0.05, d * 0.6))); alb *= 1.0 - 0.3 * exp(-pow((abs(d) - 0.8) / 0.35, 2.0)) * (0.6 + 0.4 * nNoise(vec2(vS * 0.08, d * 3.0)));
        vec3 c = vec3(alb), white = vec3(0.6) * (0.85 + 0.2 * grain); gP = max(ln(d - vLane.y + 0.35, 0.06, ad), ln(d + vLane.z - 0.5, 0.06, ad) * (1.0 - zone)); gP = max(gP, ln(d + 2.5, 0.075, ad) * zone);
        gP = max(gP, max(ln(vS - uLim.x, 0.16, as), ln(vS - uLim.y, 0.16, as)) * within(d, -20.0, vLane.y - 0.4, ad)); vec3 pc = white;
        for (int k = 0; k < ${n}; k++) {
          float x = vS - uBoxes[k], e = d - uBoxD; if (abs(x) > 15.2) continue;
          alb = exp(-pow((abs(e) - 0.8) / 0.2, 2.0)) * within(x, -1.5, 9.5, 1.2); c *= 1.0 - 0.62 * alb * (0.5 + 0.5 * nNoise(vec2(x * 0.9, d * 7.0))); // rubber from a hundred getaways
          float box = max(ln(abs(e) - 1.32, 0.05, ad) * within(x, -3.4, 3.1, as), ln(x - 3.1, 0.06, as) * within(e, -1.35, 1.35, ad)); float nose = ln(x - 1.75, 0.05, as) * (within(e, 0.55, 1.35, ad) + within(e, -1.35, -0.55, ad));
          if (box > 0.01) { gP = max(gP, box); pc = mix(pc, white, box); } if (nose > 0.01) { gP = max(gP, nose); pc = mix(pc, vec3(0.75, 0.6, 0.03), nose); }
          float strip = within(d, uStrip - 0.2, uStrip + 0.2, ad) * within(x, -14.6, 14.6, as); if (strip > 0.01) { gP = max(gP, strip); pc = mix(pc, uTeams[k] * 0.7, strip); }
        }
        diffuseColor.rgb = mix(c, pc, clamp(gP, 0.0, 1.0) * 0.92);`,
      roughnessmap_fragment: 'float roughnessFactor = roughness - 0.25 * gP;', opaque_fragment: 'outgoingLight += diffuseColor.rgb * uLit;\n@',
    },
  });
  patch(mat, 'lit', { uniforms: { uLit: LIT }, fragHead: 'uniform float uLit;' }); flooded(mat, flood, 0.5); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.frustumCulled = false; return m;
}

// concrete walls: along the lane where the track's own barrier is not already standing, and down both sides of the tunnel
function walls(C, L, flood) {
  const T = C.track, o = {}, P = [], U = [], I = [], lights = new Parts(), g = new THREE.Group(), mat = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, side: THREE.DoubleSide }), 'pitwall', {
    vertHead: 'varying vec2 vW;', vert: { begin_vertex: '@\nvW = uv;' }, fragHead: `varying vec2 vW; uniform float uLit; ${NOISE}`, uniforms: { uLit: LIT },
    frag: { map_fragment: 'float q = fwidth(vW.y) + 0.004, st = smoothstep(0.82 - q, 0.82 + q, vW.y) * smoothstep(1.0 + q, 1.0 - q, vW.y), j = smoothstep(0.02, 0.0, abs(fract(vW.x / 4.0) - 0.5) * 4.0 - 0.01); diffuseColor.rgb = mix(vec3(0.36, 0.355, 0.34) * (0.75 + 0.35 * nNoise(vW * vec2(0.8, 2.2))) * (1.0 - 0.35 * j) * (0.7 + 0.3 * smoothstep(0.0, 0.5, vW.y)), vec3(0.03, 0.16, 0.5), st);', opaque_fragment: 'outgoingLight += diffuseColor.rgb * uLit * 1.5;\n@' },
  });
  const at = (i, d, y) => { const x = L.x[i] - L.ty[i] * d, q = L.y[i] + L.tx[i] * d; return [x, y, -q]; }, [c0, c1] = L.cover;
  for (const s of [1, -1]) {
    let run = false; for (let i = L.enter - 12; i <= L.leave + 4; i++) {
      const w = (s > 0 ? L.wl : L.wr)[i], p = at(i, s * (w + 0.2), 0); T.wall(p[0], -p[2], o); const dug = L.dig[i] > 0.015, garage = s === -L.right && i > L.limit[0] + 100 && i < L.limit[1] - 1, need = !garage && (dug || o.d < -0.6); if (!need) { run = false; continue; }
      const z = L.z[i], under = i >= c0 && i <= c1, top = under ? z + 4.25 : Math.max(z + 1.05, dug ? C.groundZ(p[0], -p[2]) + 1 : 0), b = P.length / 3; P.push(...at(i, s * (w + 0.18), z - 0.3), ...at(i, s * (w + 0.18), top), ...at(i, s * (w + 0.75), top), ...at(i, s * (w + 0.8), top - 1.4)); for (const v of [-0.3, top - z, top - z + 0.4, top - z - 1]) U.push(i, v); if (run) for (let k = 0; k < 3; k++) I.push(b - 4 + k, b + k, b - 3 + k, b - 3 + k, b + k, b + 1 + k); run = true;
      if (dug && i % 4 === 0) { O.position.set(...at(i, s * (w + 0.12), z + (under ? 3.4 : Math.min(3, top - z - 0.5)))); O.rotation.set(0, L.hd[i], 0); O.scale.set(2.2, 0.12, 0.08); O.updateMatrix(); lights.add(BOX, O.matrix, '#fff1d6', under ? 1.6 : 0.5); }
    }
  }
  if (c1 > c0) { let run = false; for (let i = c0; i <= c1; i++) { const z = L.z[i] + 4.25, b = P.length / 3; P.push(...at(i, L.wl[i] + 0.3, z), ...at(i, -L.wr[i] - 0.3, z)); U.push(i, 0.4, i, 0.6); if (run) I.push(b - 2, b, b - 1, b - 1, b, b + 1); run = true; if (i % 6 === 0) { O.position.set(...at(i, 0, z - 0.06)); O.rotation.set(0, L.hd[i], 0); O.scale.set(3.4, 0.08, 0.24); O.updateMatrix(); lights.add(BOX, O.matrix, '#ffffff', 1.8); } } }
  if (c1 > c0) for (const i of [c0, c1]) { const z = L.z[i] + 4.25, b = P.length / 3, up = Math.max(C.groundZ(...((q) => [q[0], -q[2]])(at(i, 0, 0))) + 1.1, z + 0.6); P.push(...at(i, L.wl[i] + 0.8, z), ...at(i, -L.wr[i] - 0.8, z), ...at(i, L.wl[i] + 0.8, up), ...at(i, -L.wr[i] - 0.8, up)); U.push(0, 0.2, 7, 0.2, 0, 0.9, 7, 0.9); I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
  const m = new THREE.Mesh(geometry(P, I, { uv: [U, 2] }), flooded(mat, flood, 0.5)); m.receiveShadow = true; m.castShadow = true; g.add(m, lights.mesh(glowMat(), false)); return g;
}

// one panel per team: row 0 the sign above the doors, row 1 the back wall, row 2 the timing screens
function teamArt(teams) {
  const n = teams.length, W = 2048, R = 128, draw = (em) => (c, w, h) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.textBaseline = 'middle'; teams.forEach((t, k) => {
      const y = k * R, col = TEAM_COLOR[t] || '#888', [suit] = kitOf(t), x1 = 1024; c.fillStyle = em ? '#1a1c1f' : '#14161a'; c.fillRect(0, y, 1024, R); c.fillStyle = col; c.fillRect(0, y + R - 14, 1024, 14); c.fillStyle = em ? '#cfd3d8' : '#fff'; c.font = `700 74px ${FONT}`; c.textAlign = 'center'; c.fillText(t.replace(' F1 Team', '').replace(' Racing', '').toUpperCase(), 512, y + R * 0.46);
      c.fillStyle = em ? '#3a3d42' : '#d9dce0'; c.fillRect(x1, y, 640, R); c.fillStyle = col; c.globalAlpha = em ? 0.4 : 1; c.beginPath(); c.moveTo(x1, y + R); c.lineTo(x1 + 190, y); c.lineTo(x1 + 270, y); c.lineTo(x1 + 80, y + R); c.fill(); c.fillStyle = suit; c.beginPath(); c.moveTo(x1 + 95, y + R); c.lineTo(x1 + 285, y); c.lineTo(x1 + 315, y); c.lineTo(x1 + 125, y + R); c.fill(); c.globalAlpha = 1; c.fillStyle = em ? '#555' : '#1a1c20'; c.font = `700 46px ${FONT}`; c.fillText(t.replace(' F1 Team', '').replace(' Racing', '').toUpperCase(), x1 + 460, y + R * 0.5);
      const X = 1664, rnd = (a) => ((Math.sin(a * 91.7 + k * 13.1) * 43758.5) % 1 + 1) % 1; c.fillStyle = '#05080c'; c.fillRect(X, y, 384, R); for (let q = 0; q < 3; q++) { const u = X + q * 128; c.strokeStyle = '#222'; c.strokeRect(u + 2, y + 2, 124, R - 4); if (q === 1) { for (let r = 0; r < 9; r++) { c.fillStyle = ['#e8eaed', '#b36bff', '#35d07f', '#f2c230'][Math.floor(rnd(r + 3) * 4)]; c.fillRect(u + 10, y + 12 + r * 12, 20 + rnd(r) * 30, 5); c.fillRect(u + 70, y + 12 + r * 12, 40, 5); } } else for (let r = 0; r < 3; r++) { c.strokeStyle = [col, '#35d07f', '#f2c230'][r]; c.lineWidth = 2; c.beginPath(); for (let v = 0; v < 30; v++) c[v ? 'lineTo' : 'moveTo'](u + 6 + v * 4, y + 24 + r * 36 + Math.sin(v * (0.4 + rnd(r + q) * 0.6) + r) * 12 * rnd(v + r)); c.stroke(); } }
    });
  };
  return { map: canvasTexture(W, R * n, draw(false), { wrap: false }), em: canvasTexture(W, R * n, draw(true), { wrap: false }), uv: (k, row) => { const x = [[0, 0.5], [0.5, 0.8125], [0.8125, 1]][row]; return [x[0] + 0.001, 1 - (k + 1) / n + 0.002, x[1] - 0.001, 1 - k / n - 0.002]; } };
}

export async function buildPit(C, flood, base) {
  const L = C.lane, g = new THREE.Group(), solid = new Parts(), shiny = new Parts(), art = teamArt(L.teams), AP = [], AU = [], AI = [], people = [], n = L.boxes.length, K = new THREE.Color();
  const t = (f, srgb) => loadTexture(`${base}tex/${f}.jpg`, { srgb }), tex = { map: t('asphalt_track_diff', true), normal: t('asphalt_track_nor') }; g.add(laneRoad(L, tex, flood), walls(C, L, flood));
  // the front of the real pit building: the wall of it that runs along the garages
  const pit = C.scenery.buildings.find((b) => b.k === 'pit'), F = { a: null, b: null, l: 0 }; for (let i = 0; i < pit.p.length; i += 2) { const j = (i + 2) % pit.p.length, l = Math.hypot(pit.p[j] - pit.p[i], pit.p[j + 1] - pit.p[i + 1]); if (l > F.l) { F.l = l; F.a = [pit.p[i], pit.p[i + 1]]; F.b = [pit.p[j], pit.p[j + 1]]; } }
  const mid = Math.round(L.boxes[n >> 1]); let ux = (F.b[0] - F.a[0]) / F.l, uy = (F.b[1] - F.a[1]) / F.l; if (ux * L.tx[mid] + uy * L.ty[mid] < 0) { [F.a, F.b] = [F.b, F.a]; ux = -ux; uy = -uy; } const yaw = Math.atan2(uy, ux) + (L.right < 0 ? Math.PI : 0), top = Math.max(C.groundZ(pit.p[0], pit.p[1]), ...[...L.boxes].map((s) => L.z[Math.round(s)] - 0.02)) + TOP_H - 0.25; // level with the highest garage where the lane climbs
  const frame = (along, y) => new THREE.Matrix4().makeRotationY(yaw).setPosition(F.a[0] + ux * along, y, -(F.a[1] + uy * along)); // +x along the lane, +z into the garage
  const boxes = L.boxes.map((s, k) => { const p = L.posAt(s, L.boxD), i = Math.round(s), along = (p.x - F.a[0]) * ux + (p.y - F.a[1]) * uy, out = Math.abs(-(p.x - F.a[0]) * uy + (p.y - F.a[1]) * ux); return { k, s, x: p.x, y: L.z[i], z: -p.y, yaw: L.hd[i], along, out, side: L.right, face: L.hd[i] + (L.right > 0 ? Math.PI : 0), team: L.teams[k], M: frame(along, L.z[i]) }; }), gap = (boxes[n - 1].along - boxes[0].along) / (n - 1);
  const put = (S, M, geo, color, x, y, z, sx, sy, sz, glow = 0, rx = 0, rz = 0, ry = 0) => { O.position.set(x, y, z); O.rotation.set(rx, ry, rz); O.scale.set(sx, sy, sz); O.updateMatrix(); S.add(geo, O.matrix.clone().premultiply(M), color, glow); };
  const quad = (M, k, row, a, b, c, d) => { const [u0, v0, u1, v1] = art.uv(k, row), q = AP.length / 3; for (const p of [a, b, c, d]) AP.push(...new THREE.Vector3(...p).applyMatrix4(M).toArray()); if (row === 2 && M.flip) AU.push(u0, v0, u1, v0, u1, v1, u0, v1); else AU.push(u1, v0, u0, v0, u0, v1, u1, v1); AI.push(q, q + 1, q + 2, q, q + 2, q + 3); };
  const person = (M, team, clip, x, z, face, path) => { const p = new THREE.Vector3(x, 0.02, z).applyMatrix4(M), o = { x: p.x, y: p.y, z: p.z, yaw: yaw + face, clip, team }; if (path) { const a = new THREE.Vector3(path[0], 0, path[1]).applyMatrix4(M), b = new THREE.Vector3(path[2], 0, path[3]).applyMatrix4(M); o.path = [a.x, a.z, b.x, b.z]; } people.push(o); };
  const rigs = [], RIG = { on: new THREE.Color('#1bff5a'), off: new THREE.Color('#ff1a12') };
  for (const b of boxes) {
    const { M, k, team } = b, h = gap / 2, col = TEAM_COLOR[team] || '#888', [suit, trim] = kitOf(team), H = top - b.y, R = (a) => (((Math.sin(a * 127.1 + k * 311.7) * 43758.5453) % 1) + 1) % 1;
    // shell: floor, ceiling, back, sides, pillars between three doors, and the team's sign
    put(shiny, M, BOX, '#8f949a', 0, -0.04, DEEP / 2 - 0.2, gap, 0.1, DEEP + 0.4); put(shiny, M, BOX, col, 0, 0.012, 0.35, gap - 1.7, 0.012, 0.14); put(solid, M, BOX, '#d4d7da', 0, OPEN_H + 0.1, DEEP / 2, gap, 0.2, DEEP); put(solid, M, BOX, '#c9ccd1', 0, OPEN_H / 2, DEEP + 0.1, gap, OPEN_H, 0.2); for (const s of [-1, 1]) put(solid, M, BOX, '#e4e6e9', s * (h - 0.05), OPEN_H / 2, DEEP / 2, 0.1, OPEN_H, DEEP);
    for (const x of [-h + 0.45, -h / 3, h / 3, h - 0.45]) { put(solid, M, BOX, '#eceef0', x, OPEN_H / 2, 0.15, 0.9, OPEN_H, 0.5); put(solid, M, BOX, suit, x, 1.25, -0.12, 0.7, 2.3, 0.05); put(solid, M, BOX, col, x, 2.5, -0.12, 0.7, 0.14, 0.06); } put(solid, M, BOX, '#e9eaec', 0, (OPEN_H + H) / 2, 0.2, gap, H - OPEN_H, 0.5);
    for (let q = -1; q <= 1; q++) quad(M, k, 0, [q * gap / 3 - 4.6, OPEN_H + 0.12, -0.08], [q * gap / 3 + 4.6, OPEN_H + 0.12, -0.08], [q * gap / 3 + 4.6, Math.min(H, TOP_H) - 0.12, -0.08], [q * gap / 3 - 4.6, Math.min(H, TOP_H) - 0.12, -0.08]);
    for (let q = 0; q < 3; q++) { const x = (q - 1) * (gap / 3); quad(M, k, 1, [x - 4.7, 0.95, DEEP - 0.02], [x + 4.7, 0.95, DEEP - 0.02], [x + 4.7, 3.1, DEEP - 0.02], [x - 4.7, 3.1, DEEP - 0.02]); for (const z of [1.6, 4.4, 7.2]) put(solid, M, BOX, '#ffffff', x, OPEN_H - 0.05, z, 6.6, 0.06, 0.22, 1.5); }
    // two car bays with tool chests, screens and tyres, and a workshop between them
    for (const s of [-1, 1]) {
      const x = s * (gap / 3); for (const e of [-1, 1]) { put(shiny, M, BOX, suit, x + e * 3.1, 0.5, 6.4, 0.75, 0.95, 2.2); put(shiny, M, BOX, trim, x + e * 3.1, 1.0, 6.4, 0.78, 0.05, 2.24); for (let d = 0; d < 4; d++) put(solid, M, BOX, '#9aa0a6', x + e * 2.715, 0.2 + d * 0.2, 6.4, 0.02, 0.02, 1.9); }
      put(solid, M, BOX, '#1a1c1f', x, 2.6, 5.2, 0.08, 3.2, 0.08); put(solid, M, BOX, '#1a1c1f', x, 2.3, 5.1, 2.5, 0.9, 0.06); quad(M, k, 2, [x - 1.2, 1.9, 5.06], [x + 1.2, 1.9, 5.06], [x + 1.2, 2.7, 5.06], [x - 1.2, 2.7, 5.06]);
      for (let q = 0; q < 3; q++) for (let e = 0; e < 4; e++) { const tx = x + s * (2.4 - q * 0.0) + (q - 1) * 0.78 * 0 + (e < 2 ? 0 : 0), ty = 0.36 + q * 0.71; put(solid, M, TYRE, '#131416', tx + s * 0.9, ty, 1.5 + e * 0.48, 1, 1, 1); put(solid, M, TYRE, ['#d81e28', '#e8c21c', '#d9dcde'][(e + k) % 3], tx + s * 0.9, ty, 1.5 + e * 0.48, 1.04, 1.04, 0.12); }
    }
    put(shiny, M, BOX, '#25282c', 0, 0.46, 7.9, 6.8, 0.92, 0.9); put(shiny, M, BOX, '#b8bdc3', 0, 0.94, 7.9, 6.9, 0.05, 1.0); for (let q = 0; q < 4; q++) { const x = -2.5 + q * 1.65; put(solid, M, BOX, '#111', x, 1.42, 8.05, 1.35, 0.8, 0.05); quad(M, k, 2, [x - 0.62, 1.07, 8.01], [x + 0.62, 1.07, 8.01], [x + 0.62, 1.78, 8.01], [x - 0.62, 1.78, 8.01]); } put(solid, M, CYL, '#b3121a', -h + 1.25, 0.42, 1.0, 0.26, 0.84, 0.26); put(solid, M, BOX, suit, 3.6, 0.6, 3.2, 1.0, 1.2, 0.8); put(solid, M, BOX, '#d8dbdf', 3.6, 1.28, 3.2, 1.0, 0.14, 0.8);
    // the rig over the car: two beams, hoses and the release light
    const z0 = -b.out, beam = suit === '#e8ebf2' || suit === '#c9ccd0' ? '#d5d8dc' : suit; for (const x of [-1.75, 1.75]) { put(shiny, M, BOX, beam, x, 3.35, z0 / 2 - 0.5, 0.16, 0.22, b.out + 1.3); put(shiny, M, BOX, col, x, 3.35, z0 - 1.16, 0.18, 0.24, 0.05); put(solid, M, BOX, '#ffffff', x, 3.22, z0 / 2 - 0.5, 0.06, 0.03, b.out + 0.6, 0.9); } for (const z of [z0 - 0.95, z0 + 0.95]) put(shiny, M, BOX, beam, 0, 3.35, z, 4.4, 0.14, 0.14);
    for (const x of [-1.75, 1.75]) for (const z of [z0 - 1.0, z0 + 1.0]) { put(solid, M, CYL, '#17181a', x * 1.04, 2.35, z * 1 + (z < z0 ? -0.1 : 0.1), 0.035, 2.0, 0.035); put(solid, M, CYL, col, x * 1.04, 1.4, z + (z < z0 ? -0.1 : 0.1), 0.06, 0.16, 0.06); }
    const fw = L.right; put(shiny, M, BOX, beam, 3.1 * fw, 3.35, z0, 2.8, 0.12, 0.12); put(solid, M, BOX, '#0d0e10', 4.4 * fw, 2.95, z0, 0.16, 0.7, 0.95); const light = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: RIG.off })); O.position.set(4.3 * fw, 2.95, z0); O.rotation.set(0, 0, 0); O.scale.set(0.06, 0.5, 0.75); O.updateMatrix(); light.applyMatrix4(O.matrix.clone().premultiply(M)); light.material.toneMapped = false; g.add(light); rigs.push(light);
    // the stand on the pit wall
    const i = Math.round(b.s), wd = L.right > 0 ? L.wl[i] - 0.1 : 0.1 - L.wr[i], W = new THREE.Matrix4().makeRotationY(L.hd[i] + (L.right > 0 ? 0 : Math.PI)).setPosition(L.x[i] - L.ty[i] * wd, L.z[i], -(L.y[i] + L.tx[i] * wd)); for (const x of [-3, 0, 3]) put(shiny, W, BOX, '#2a2d31', x, 1.95, -0.1, 0.1, 1.9, 0.1); put(shiny, W, BOX, suit, 0, 2.95, 0.15, 7, 0.16, 1.5); put(shiny, W, BOX, col, 0, 2.95, 0.91, 7, 0.17, 0.03); put(solid, W, BOX, '#fff', 0, 2.85, 0.2, 6.2, 0.03, 0.1, 1.0); put(shiny, W, BOX, '#d8dbdf', 0, 1.1, 0.12, 6.4, 0.06, 0.45);
    for (let q = 0; q < 5; q++) { const x = -2.5 + q * 1.25; put(solid, W, BOX, '#0e0f11', x, 1.6, -0.02, 1.1, 0.75, 0.06); quad(W, k, 2, [x - 0.5, 1.28, 0.02], [x + 0.5, 1.28, 0.02], [x + 0.5, 1.92, 0.02], [x - 0.5, 1.92, 0.02]); }
    // people
    const p = (clip, x, z, f, path) => person(M, team, clip, x, z, f, path); p('type', -1.7 + R(1), 7.05, 0); p('type', 1.2 + R(2) * 1.2, 7.05, 0); p(R(3) > 0.5 ? 'talk' : 'idle', -gap / 3 + 1.2, 3.6, 2.4 + R(4)); p('talk', -gap / 3 + 2.2, 2.7, -0.9); p('crouch', gap / 3 - 0.6 + R(5), 4.6 + R(6), 0.4 + R(7) * 2); p('idle', gap / 3 + 1 * R(8) - 2.2, 1.4, Math.PI + R(9) - 0.5); p('walk', 0, 0, 0, [-h + 2, 2.0 + R(10) * 1.5, h - 2.5, 2.6 + R(11)]);
  }
  for (const [a, b] of [[0, boxes[0].along - gap / 2], [boxes[n - 1].along + gap / 2, F.l]]) { const l = b - a; if (l > 0.2) { const i = clamp(Math.round(L.boxes[0] + (a + l / 2) - boxes[0].along), 0, L.n - 1), y = Math.min(L.z[i], L.z[Math.round(L.boxes[0])]) - 2; put(solid, frame(a + l / 2, 0), BOX, '#dcdfe2', 0, (y + top) / 2, 0.25, l, top - y, 0.5); } }
  // signs at each end of the speed limit
  const board = (s, text, bg, fg) => { const i = Math.round(s), m = new THREE.Mesh(new THREE.CircleGeometry(0.55, 32), new THREE.MeshStandardMaterial({ map: canvasTexture(128, 128, (c, w) => { c.fillStyle = bg; c.fillRect(0, 0, w, w); c.strokeStyle = fg; c.lineWidth = 14; c.beginPath(); c.arc(64, 64, 56, 0, 7); c.stroke(); c.fillStyle = '#111'; c.font = `700 62px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 64, 68); }, { wrap: false }), emissive: 0xffffff, emissiveIntensity: 0.12, roughness: 0.6 })); m.material.emissiveMap = m.material.map; const d = L.right > 0 ? L.wl[i] + 0.5 : -L.wr[i] - 0.5; m.position.set(L.x[i] - L.ty[i] * d, L.z[i] + 2.1, -(L.y[i] + L.tx[i] * d)); m.rotation.y = L.hd[i] - Math.PI / 2; const W = new THREE.Matrix4().setPosition(m.position.x + L.tx[i] * 0.05, L.z[i], m.position.z - L.ty[i] * 0.05); put(solid, W, CYL, '#8a8f95', 0, 1.05, 0, 0.07, 2.1, 0.07); g.add(m); };
  board(L.limit[0], String(L.j?.speed || Math.round(L.vmax * 3.6)), '#fff', '#d11'); board(L.limit[1], 'END', '#fff', '#222');
  g.add(solid.mesh(flooded(glowMat(0.7), flood, 0.55)), shiny.mesh(flooded(glowMat(0.28, 0.15), flood, 0.55)));
  const panels = new THREE.Mesh(geometry(AP, AI, { uv: [AU, 2] }), new THREE.MeshStandardMaterial({ map: art.map, emissiveMap: art.em, emissive: 0xffffff, emissiveIntensity: 0.6, roughness: 0.5, side: THREE.DoubleSide })); g.add(panels); void K;
  const P = await loadPerson(base), bake = bakePeople(P), folk = crowd(bake, people); g.add(folk); const crews = new Map(), busy = new Map(), api = { group: g, boxes, gun: null };
  const crewOf = (team, slot) => { const key = team + slot; if (!crews.has(key)) { if (crews.size >= 4) for (const [q, c] of crews) if (!c.c) { g.remove(c.group); crews.delete(q); break; } crews.set(key, new Crew(P, team, g, (b) => api.gun?.(b))); } return crews.get(key); };
  const near = new THREE.Vector3(), centre = new THREE.Vector3(boxes[n >> 1].x, boxes[n >> 1].y, boxes[n >> 1].z);
  api.update = (dt, time, night, cars, me, camera) => {
    LIT.value = 0.1 + 0.24 * night; panels.material.emissiveIntensity = 0.5 + 0.5 * night; const far = camera.position.distanceTo(centre); folk.visible = far < 420; if (folk.visible) folk.userData.update(time);
    for (const c of cars || []) { // who is coming in?
      if (busy.has(c) || c.out || !c.model) continue; const v = c.visit, lane = c.car.inPit, s = c.car.loc.s, b = boxes[c.box]; if (!b || !lane || (v ? v.phase !== 'in' : c.progress >= 50 || s > b.s)) continue; if (b.s - s > 190 || b.s < s - 3) continue;
      if (c !== me && camera.position.distanceTo(near.set(b.x, b.y, b.z)) > 160) continue; if (c !== me && [...busy.values()].length >= 2) continue; const crew = crewOf(c.team, 0); if (crew.c) continue; crew.call(c, b); busy.set(c, crew);
    }
    for (const [c, crew] of busy) { if (!(cars || []).includes(c) || (crew.c === c && c !== me && camera.position.distanceTo(near.set(crew.box.x, crew.box.y, crew.box.z)) > 260)) { crew.end(); busy.delete(c); continue; } crew.update(dt, time); if (crew.state === 'gone') busy.delete(c); }
    rigs.forEach((m) => { m.visible = false; }); for (const [c, crew] of busy) { const m = rigs[crew.box.k], go = crew.state === 'back'; void c; if (!go || crew.t < 4) { m.visible = true; m.material.color.copy(go ? RIG.on : RIG.off); } }
  };
  api.clear = () => { for (const c of busy.values()) c.end(); busy.clear(); }; api.crews = crews; return api;
}
