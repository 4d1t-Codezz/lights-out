// The pit lane you can drive through: road and markings, eleven working garages, the stands on the pit wall, the tunnel under
// the track, and the people. Built in the lane's own measurements, so it follows whatever pit.json says.
import * as THREE from 'three';
import { geometry, patch, flooded, canvasTexture, loadTexture, pitBuilding, NOISE } from './util.js';
import { Parts, Quads, put, glowMat, BOX, CYL, O } from './parts.js';
import { furnish, perch, teamArt, Screens, panelOf, TEAM_COLOR } from './garage.js';
import { band } from './circuit.js';
import { wettable } from './wet.js';
import { loadPerson, bakePeople, crowd, Crew, kitOf, LIT } from './crew.js';
const FONT = '"Titillium Web", system-ui', clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const DEEP = 9, OPEN_H = 4.2, TOP_H = 5.9, INDOORS = (x, y, z) => { const t = Math.min(1, Math.max(0, (z - 0.1) / 5)); return z < 0.1 ? 0 : Math.min(1, 0.25 + 0.75 * t * (2 - t) + (y > 3 ? 0.15 : 0)); }; // garage depth, door height, top of the team sign

function laneRoad(C, tex, flood) {
  // beside the road the lane is trimmed at the road's edge and meets its height there; aOut: metres outside that edge
  const L = C.lane, T = C.track, q = {}, meet = (i, d, lift) => { if (L.dig[i] > 0.02) return [lift, 9]; const x = L.x[i] - L.ty[i] * d, y = L.y[i] + L.tx[i] * d; T.locate(x, y, T.nearest(x, y), q); const out = Math.max(q.d - q.wl, -q.d - q.wr), k = Math.min(1, Math.max(0, out / 3)), off = T.heightAt(q.i, q.d) - L.heightAt(i, d); return [lift + (Math.abs(off) < 0.8 ? off * (1 - k * k * (3 - 2 * k)) : 0), Math.min(9, out)]; };
  const from = 0, to = L.n - 2, g = band(L, from, to, (i) => [[L.wl[i] + 0.15, 0.012, L.wl[i] + 0.15], [L.wl[i] * 0.4, 0.02, L.wl[i] * 0.4], [-L.wr[i] * 0.4, 0.02, -L.wr[i] * 0.4], [-L.wr[i] - 0.15 - 0.2 * Math.min(1, i / 60, (L.n - 1 - i) / 60), 0.012, -L.wr[i] - 0.15 - 0.2 * Math.min(1, i / 60, (L.n - 1 - i) / 60)]].map(([d, h, a]) => { const [lift, out] = meet(i, d, h); return [d, lift, [a, L.wl[i], L.wr[i]], out]; }), ['aLane', 'aOut']);
  if (L.right < 0) { const A = g.attributes.aLane; for (let k = 0; k < A.count; k++) A.setXYZ(k, -A.getX(k), A.getZ(k), A.getY(k)); } // the shader thinks of the garages as being on the right
  const s = new Float32Array(g.attributes.position.count); for (let k = 0; k < s.length; k++) s[k] = from + Math.floor(k / 4); g.setAttribute('aS', new THREE.BufferAttribute(s, 1));
  const mat = new THREE.MeshStandardMaterial({ map: tex.map, normalMap: tex.normal, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.85, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 0.6, polygonOffsetUnits: 2 }), n = L.boxes.length;
  patch(mat, 'pitlane', {
    uniforms: { uBoxes: { value: [...L.boxes] }, uTeams: { value: L.teams.map((t) => new THREE.Color(TEAM_COLOR[t] || '#888')) }, uLim: { value: new THREE.Vector2(...L.limit) }, uBoxD: { value: -Math.abs(L.boxD) }, uStrip: { value: 0.75 - Math.abs(L.garages - L.fastLane) } },
    vertHead: 'attribute vec3 aLane; attribute float aS, aOut; varying vec3 vLane; varying float vS, vOut;', vert: { begin_vertex: '@\nvLane = aLane; vS = aS; vOut = aOut;' },
    fragHead: `varying vec3 vLane; varying float vS, vOut; uniform float uBoxes[${n}]; uniform vec3 uTeams[${n}]; uniform vec2 uLim; uniform float uBoxD, uStrip; float gP; ${NOISE}
      float ln(float x, float w, float a) { return smoothstep(w + a, w - a, abs(x)); }
      float within(float v, float a, float b, float q) { return smoothstep(a - q, a + q, v) * smoothstep(b + q, b - q, v); }`,
    frag: {
      map_fragment: `if (vOut < 0.0) discard; float d = vLane.x, ad = fwidth(d) + 0.004, as = fwidth(vS) + 0.004, zone = within(vS, uLim.x, uLim.y, as);
        float mean = dot(textureLod(map, vec2(0.5), 11.0).rgb, vec3(0.333)), grain = clamp(dot(texture2D(map, vMapUv).rgb, vec3(0.333)) / mean, 0.4, 2.2), inner = smoothstep(-2.5 + ad, -2.5 - ad, d) * zone, slab = smoothstep(-2.95 + ad, -2.95 - ad, d) * zone;
        float alb = mix(0.085, 0.15, inner) * mix(1.0, grain, 0.45) * (0.84 + 0.3 * nNoise(vec2(vS * 0.05, d * 0.6))); alb *= 1.0 - 0.3 * exp(-pow((abs(d) - 0.8) / 0.35, 2.0)) * (0.6 + 0.4 * nNoise(vec2(vS * 0.08, d * 3.0)));
        float far_ = max(ad, as), blot = nNoise(vec2(vS * 0.21, d * 0.33) + 7.0), spill = nNoise(vec2(vS * 0.7, d * 1.1) + 31.0), seam = max(ln(abs(fract(vS / 5.0) - 0.5) * 5.0, 0.02, as) * min(1.0, 0.04 / as), ln(abs(fract((d + 2.95) / 4.2) - 0.5) * 4.2, 0.02, ad) * min(1.0, 0.04 / ad));
        vec3 c = mix(vec3(alb), vec3(0.232, 0.222, 0.204) * mix(1.0, grain, 0.3) * (0.78 + 0.34 * blot) * (0.94 + 0.12 * nHash(floor(vec2(vS / 5.0 + 0.5, (d + 2.95) / 4.2 + 0.5)))), slab), white = vec3(0.5) * (0.85 + 0.2 * grain); // concrete slabs before the garages, each a little different, asphalt beside the wall
        c *= 1.0 - 0.62 * seam * slab; c *= 1.0 - 0.5 * smoothstep(0.62, 0.86, spill) * mix(0.35, 1.0, slab); c = mix(c, vec3(0.045), 0.75 * ln(d + 2.78, 0.06, ad) * zone); // oil and water stains; the grating of the drain between the two
        float mend = step(0.72, nHash(vec2(floor(vS / 11.0), 3.0))) * within(fract(vS / 11.0), 0.12, 0.8, as / 11.0) * within(d, -1.9, 0.5 + 1.2 * nHash(vec2(floor(vS / 11.0), 9.0)), ad) * (1.0 - slab); c *= 1.0 - 0.24 * mend; // asphalt cut open and filled again
        float inset = 0.08 + 0.27 * smoothstep(0.4, 4.0, vOut); /* at the mouth the lines run into the road's own */ gP = max(ln(d - vLane.y + inset, 0.06, ad), ln(d + vLane.z - inset, 0.06, ad) * (1.0 - zone)); gP = max(gP, ln(d + 2.5, 0.075, ad) * zone);
        gP = max(gP, max(ln(vS - uLim.x, 0.16, as), ln(vS - uLim.y, 0.16, as)) * within(d, -20.0, vLane.y - 0.4, ad)); vec3 pc = white;
        for (int k = 0; k < ${n}; k++) {
          float x = vS - uBoxes[k], e = d - uBoxD; if (abs(x) > 15.2) continue;
          alb = exp(-pow((abs(e) - 0.8) / 0.2, 2.0)) * within(x, -1.5, 9.5, 1.2); c *= 1.0 - 0.62 * alb * (0.5 + 0.5 * nNoise(vec2(x * 0.9, d * 7.0))); // rubber from a hundred getaways
          float box = max(ln(abs(e) - 1.32, 0.05, ad) * within(x, -3.4, 3.1, as), ln(x - 3.1, 0.06, as) * within(e, -1.35, 1.35, ad)); float nose = ln(x - 1.75, 0.05, as) * (within(e, 0.55, 1.35, ad) + within(e, -1.35, -0.55, ad));
          if (box > 0.01) { gP = max(gP, box); pc = mix(pc, white, box); } if (nose > 0.01) { gP = max(gP, nose); pc = mix(pc, vec3(0.75, 0.6, 0.03), nose); }
          float strip = within(d, uStrip - 0.2, uStrip + 0.2, ad) * within(x, -14.6, 14.6, as); if (strip > 0.01) { gP = max(gP, strip); pc = mix(pc, uTeams[k] * 0.7, strip); }
        }
        diffuseColor.rgb = mix(c, pc, clamp(gP, 0.0, 1.0) * (0.92 - 0.5 * smoothstep(0.45, 0.85, nNoise(vec2(vS * 0.9, d * 6.0))) * smoothstep(0.35, 0.7, blot)));`,
      roughnessmap_fragment: 'float roughnessFactor = roughness - 0.25 * gP;', opaque_fragment: 'outgoingLight += diffuseColor.rgb * uLit;\n@',
    },
  });
  patch(mat, 'lit', { uniforms: { uLit: LIT }, fragHead: 'uniform float uLit;' }); wettable(mat, 'lane'); flooded(mat, flood, 0.5); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.frustumCulled = false; return m;
}

// concrete walls: along the lane where the track's own barrier is not already standing, and down both sides of the tunnel
function walls(C, L, flood) {
  const T = C.track, o = {}, P = [], U = [], I = [], lights = new Parts(), g = new THREE.Group(), mat = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, side: THREE.DoubleSide }), 'pitwall', {
    vertHead: 'varying vec2 vW;', vert: { begin_vertex: '@\nvW = uv;' }, fragHead: `varying vec2 vW; uniform float uLit; ${NOISE}`, uniforms: { uLit: LIT },
    frag: { map_fragment: 'float q = fwidth(vW.y) + 0.004, st = smoothstep(0.82 - q, 0.82 + q, vW.y) * smoothstep(1.0 + q, 1.0 - q, vW.y), j = smoothstep(0.02, 0.0, abs(fract(vW.x / 4.0) - 0.5) * 4.0 - 0.01); diffuseColor.rgb = mix(vec3(0.36, 0.355, 0.34) * (0.75 + 0.35 * nNoise(vW * vec2(0.8, 2.2))) * (1.0 - 0.35 * j) * (0.7 + 0.3 * smoothstep(0.0, 0.5, vW.y)), vec3(0.03, 0.16, 0.5), st);', opaque_fragment: 'outgoingLight += diffuseColor.rgb * uLit * 1.5;\n@' },
  });
  const at = (i, d, y) => { const x = L.x[i] - L.ty[i] * d, q = L.y[i] + L.tx[i] * d; return [x, y, -q]; }, [c0, c1] = L.cover;
  for (const s of [1, -1]) {
    let run = false; for (let i = Math.max(0, L.enter - 30); i <= Math.min(L.n - 1, L.leave + 20); i++) { // as far as cutByLane takes the track's barrier away
      const w = (s > 0 ? L.wl : L.wr)[i], p = at(i, s * (w + 0.2), 0), mouth = i < L.enter + 16 || i > L.leave - 16, q = mouth ? at(i, s * (w + 1.2), 0) : p; T.wall(q[0], -q[2], o); /* in the mouth openPitLane has moved the edge itself to the lane's side, so ask a metre further out */ const dug = L.dig[i] > 0.015, garage = s === -L.right && i > L.limit[0] + 100 && i < L.limit[1] - 1, need = !garage && (dug || o.d < (mouth ? -1.2 : -1) /* its own thickness, or its face comes through the track's barrier */); if (!need) { run = false; continue; }
      const z = L.z[i], under = i >= c0 && i <= c1, top = under ? z + 4.25 : dug ? Math.max(z + 1.05, C.groundZ(p[0], -p[2]) + 1) : z + 1.05, b = P.length / 3, foot = Math.max(1.4, top - z + 0.3), Q = [[0.18, z - 0.3, -0.3], [0.18, top, top - z], [0.75, top, top - z + 0.4], [0.8, top - foot, top - z - 1]]; for (const [m, n] of [[0, 1], [1, 2], [2, 3]]) for (const [o, y, v] of [Q[m], Q[n]]) { P.push(...at(i, s * (w + o), y)); U.push(i, v); } if (run) for (let k = 0; k < 6; k += 2) { const q = [b - 6 + k, b + k, b - 5 + k, b - 5 + k, b + k, b + 1 + k]; I.push(...(s < 0 ? q.reverse() : q)); } run = true; /* both sides face the lane, or the wall throws a shadow on itself */ // face, top and back each have corners of their own, or the light runs round the edges in zigzags
      if (dug && i % 4 === 0) { O.position.set(...at(i, s * (w + 0.12), z + (under ? 3.4 : Math.min(3, top - z - 0.5)))); O.rotation.set(0, L.hd[i], 0); O.scale.set(2.2, 0.12, 0.08); O.updateMatrix(); lights.add(BOX, O.matrix, '#fff1d6', under ? 1.6 : 0.5); }
    }
  }
  if (c1 > c0) { let run = false; for (let i = c0; i <= c1; i++) { const z = L.z[i] + 4.25, b = P.length / 3; P.push(...at(i, L.wl[i] + 0.3, z), ...at(i, -L.wr[i] - 0.3, z)); U.push(i, 0.4, i, 0.6); if (run) I.push(b - 2, b, b - 1, b - 1, b, b + 1); run = true; if (i % 6 === 0) { O.position.set(...at(i, 0, z - 0.06)); O.rotation.set(0, L.hd[i], 0); O.scale.set(3.4, 0.08, 0.24); O.updateMatrix(); lights.add(BOX, O.matrix, '#ffffff', 1.8); } } }
  if (c1 > c0) for (const i of [c0, c1]) { const z = L.z[i] + 4.25, b = P.length / 3, up = Math.max(C.groundZ(...((q) => [q[0], -q[2]])(at(i, 0, 0))) + 1.1, z + 0.6); P.push(...at(i, L.wl[i] + 0.8, z), ...at(i, -L.wr[i] - 0.8, z), ...at(i, L.wl[i] + 0.8, up), ...at(i, -L.wr[i] - 0.8, up)); U.push(0, 0.2, 7, 0.2, 0, 0.9, 7, 0.9); I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
  const m = new THREE.Mesh(geometry(P, I, { uv: [U, 2] }), flooded(mat, flood, 0.5)); m.receiveShadow = true; m.castShadow = true; g.add(m, lights.mesh(glowMat(), false)); return g;
}

export async function buildPit(C, flood, base) {
  const L = C.lane, g = new THREE.Group(), solid = new Parts(INDOORS), shiny = new Parts(INDOORS), art = teamArt(L.teams), wallArt = new Quads(), tv = new Quads(), people = [], n = L.boxes.length, F = pitBuilding(C), { ux, uy, gap } = F, w = gap / 3;
  const t = (f, srgb) => loadTexture(`${base}tex/${f}.webp`, { srgb }), tex = { map: t('asphalt_track_diff', true), normal: t('asphalt_track_nor') }; g.add(laneRoad(C, tex, flood), walls(C, L, flood));
  const yaw = Math.atan2(uy, ux) + (L.right < 0 ? Math.PI : 0), top = Math.max(C.groundZ(F.ring[0][0], F.ring[0][1]), ...[...L.boxes].map((s) => L.z[Math.round(s)] - 0.02)) + TOP_H - 0.25; // level with the highest garage where the lane climbs
  const frame = (along, y) => new THREE.Matrix4().makeRotationY(yaw).setPosition(F.a[0] + ux * along, y, -(F.a[1] + uy * along)); // +x along the lane, +z into the garage
  const boxes = L.boxes.map((s, k) => { const p = L.posAt(s, L.boxD), i = Math.round(s), along = (p.x - F.a[0]) * ux + (p.y - F.a[1]) * uy, out = Math.abs(-(p.x - F.a[0]) * uy + (p.y - F.a[1]) * ux); return { k, s, x: p.x, y: L.z[i], z: -p.y, yaw: L.hd[i], along, out, side: L.right, face: L.hd[i] + (L.right > 0 ? Math.PI : 0), team: L.teams[k] }; });
  const a0 = boxes[0].along, pitch = (boxes[n - 1].along - a0) / (n - 1); for (const b of boxes) { b.slip = (b.along - a0 - b.k * pitch) * (L.right > 0 ? 1 : -1); b.M = frame(a0 + b.k * pitch, b.y); } // the garages are evenly spaced; the boxes painted on the lane are up to 0.9 m off that
  const solidMat = flooded(glowMat(0.7), flood, 0.55), shinyMat = flooded(glowMat(0.28, 0.15), flood, 0.55), rigs = [], RIG = { on: new THREE.Color('#1bff5a'), off: new THREE.Color('#ff1a12') }, rooms = [];
  for (const b of boxes) {
    const { M, k, team } = b, h = gap / 2, col = TEAM_COLOR[team] || '#888', [suit] = kitOf(team), H = top - b.y, S = (...a) => put(solid, M, BOX, ...a), G = (...a) => put(shiny, M, BOX, ...a), sw = 4.6 * Math.min(1, w / 10);
    // shell: floor, ceiling, back, sides, pillars between three doors, and the team's sign
    const dark = panelOf(team); G('#777c82', 0, -0.04, DEEP / 2 - 0.2, gap, 0.1, DEEP + 0.4); G(col, 0, 0.012, 0.35, gap - 1.7, 0.012, 0.14); S('#33363b', 0, OPEN_H + 0.1, DEEP / 2, gap, 0.2, DEEP); S(dark, 0, OPEN_H / 2, DEEP + 0.1, gap, OPEN_H, 0.2); for (const s of [-1, 1]) S(dark, s * (h - 0.16), OPEN_H / 2, DEEP / 2, 0.32, OPEN_H, DEEP);
    for (const x of [-h + 0.45, -w / 2, w / 2, h - 0.45]) { S('#b4b7b8', x, OPEN_H / 2, 0.15, 0.9, OPEN_H, 0.5); S(suit, x, 1.25, -0.12, 0.7, 2.3, 0.05); S(col, x, 2.5, -0.12, 0.7, 0.14, 0.06); } S('#a5a9ab', 0, (OPEN_H + H) / 2, 0.2, gap, H - OPEN_H, 0.5);
    const sign = Math.min(H, TOP_H) - OPEN_H; S('#14161a', 0, OPEN_H + sign / 2, -0.03, gap - 0.5, sign - 0.16, 0.06); { const [u0, v0, , v1] = art.uv(k, 0), blank = [u0, v0, u0 + 0.004, v1]; for (const e of [-1, 1]) wallArt.add(M, blank, [e < 0 ? -gap / 2 + 0.25 : sw, OPEN_H + 0.12, -0.08], [e < 0 ? -sw : gap / 2 - 0.25, OPEN_H + 0.12, -0.08], sign - 0.24, true); } /* the same print, without letters, on either side of the name */ S(col, 0, OPEN_H + 0.17, -0.07, gap - 0.5, 0.07, 0.03); wallArt.add(M, art.uv(k, 0), [-sw, OPEN_H + 0.12, -0.08], [sw, OPEN_H + 0.12, -0.08], sign - 0.24, true); // one board across all three doors, the name in the middle
    // the rig over the car: two beams, hoses and the release light
    M.multiply(new THREE.Matrix4().makeTranslation(b.slip, 0, 0)); const z0 = -b.out, beam = suit === '#e8ebf2' || suit === '#c9ccd0' ? '#d5d8dc' : suit; for (const x of [-1.75, 1.75]) { G(beam, x, 3.35, z0 / 2 - 0.5, 0.16, 0.22, b.out + 1.3); G(col, x, 3.35, z0 - 1.16, 0.18, 0.24, 0.05); S('#ffffff', x, 3.22, z0 / 2 - 0.5, 0.06, 0.03, b.out + 0.6, 0.9); } for (const z of [z0 - 0.95, z0 + 0.95]) G(beam, 0, 3.35, z, 4.4, 0.14, 0.14);
    for (const x of [-1.75, 1.75]) for (const z of [z0 - 1.0, z0 + 1.0]) { put(solid, M, CYL, '#17181a', x * 1.04, 2.35, z + (z < z0 ? -0.1 : 0.1), 0.035, 2.0, 0.035); put(solid, M, CYL, col, x * 1.04, 1.4, z + (z < z0 ? -0.1 : 0.1), 0.06, 0.16, 0.06); }
    const fw = L.right; G(beam, 3.1 * fw, 3.35, z0, 2.8, 0.12, 0.12); put(solid, M, CYL, '#17181a', 4.4 * fw, 3.2, z0, 0.04, 0.3, 0.04); S('#1c1e21', 4.4 * fw, 2.86, z0, 0.12, 0.44, 0.62); const light = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: RIG.off })); light.matrixAutoUpdate = false; light.matrix.copy(M).multiply(new THREE.Matrix4().makeScale(0.06, 0.34, 0.52).setPosition(4.35 * fw, 2.86, z0)); light.material.toneMapped = false; g.add(light); rigs.push(light);
    M.multiply(new THREE.Matrix4().makeTranslation(-b.slip, 0, 0));
    // everything inside, and the stand on the pit wall, as one piece per team that is only drawn when you are near
    const i = Math.round(b.s), wd = L.right > 0 ? L.wl[i] - 0.1 : 0.1 - L.wr[i], wallYaw = L.hd[i] + (L.right > 0 ? 0 : Math.PI), W = new THREE.Matrix4().makeRotationY(wallYaw).setPosition(L.x[i] - L.ty[i] * wd, L.z[i], -(L.y[i] + L.tx[i] * wd)), room = { solid: new Parts(INDOORS), shiny: new Parts(INDOORS) }, ctx = { k, team, gap, w, deep: DEEP, room, art, wallArt, tv, M, W, people, yaw, wallYaw };
    furnish(ctx); perch(ctx); const r = new THREE.Group(); r.add(room.solid.mesh(solidMat), room.shiny.mesh(shinyMat)); g.add(r); rooms.push(r);
  }
  // the rest of the building front, past the last garage at each end
  for (const [a, b] of [[0, boxes[0].along - gap / 2], [boxes[n - 1].along + gap / 2, F.l]]) { const l = b - a; if (l > 0.2) { const i = clamp(Math.round(L.boxes[0] + (a + l / 2) - boxes[0].along), 0, L.n - 1), y = Math.min(L.z[i], L.z[Math.round(L.boxes[0])]) - 2; put(solid, frame(a + l / 2, 0), BOX, '#a5a9ab', 0, (y + top) / 2, 0.25, l, top - y, 0.5); } }
  // signs at each end of the speed limit
  const board = (s, text, bg, fg) => { const i = Math.round(s), m = new THREE.Mesh(new THREE.CircleGeometry(0.55, 32), new THREE.MeshStandardMaterial({ map: canvasTexture(128, 128, (c, q) => { c.fillStyle = bg; c.fillRect(0, 0, q, q); c.strokeStyle = fg; c.lineWidth = 14; c.beginPath(); c.arc(64, 64, 56, 0, 7); c.stroke(); c.fillStyle = '#111'; c.font = `700 ${text.length > 2 ? 44 : 62}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 64, 68); }, { wrap: false }), emissive: 0xffffff, emissiveIntensity: 0.12, roughness: 0.6 })); m.material.emissiveMap = m.material.map; const d = L.right > 0 ? L.wl[i] + 0.5 : -L.wr[i] - 0.5; m.position.set(L.x[i] - L.ty[i] * d, L.z[i] + 2.1, -(L.y[i] + L.tx[i] * d)); m.rotation.y = L.hd[i] - Math.PI / 2; const W = new THREE.Matrix4().setPosition(m.position.x + L.tx[i] * 0.05, L.z[i], m.position.z - L.ty[i] * 0.05); put(solid, W, CYL, '#8a8f95', 0, 1.05, 0, 0.07, 2.1, 0.07); m.updateMatrix(); solid.add(CYL, m.matrix.clone().multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)).multiply(new THREE.Matrix4().makeScale(1.1, 0.02, 1.1).setPosition(0, -0.02, 0)), '#73787d'); /* a plain metal back */ g.add(m); };
  board(L.limit[0], String(L.j?.speed || Math.round(L.vmax * 3.6)), '#fff', '#d11'); board(L.limit[1], 'END', '#fff', '#222');
  g.add(solid.mesh(solidMat), shiny.mesh(shinyMat)); const screens = new Screens(C.track);
  const panels = new THREE.Mesh(wallArt.geometry(), new THREE.MeshStandardMaterial({ map: art.map, emissiveMap: art.map, emissive: 0xffffff, emissiveIntensity: 0.25, roughness: 0.5, side: THREE.DoubleSide })), sets = new THREE.Mesh(tv.geometry(), new THREE.MeshStandardMaterial({ color: 0x000000, emissiveMap: screens.map, emissive: 0xffffff, emissiveIntensity: 0.85, roughness: 0.7, side: THREE.DoubleSide })); g.add(panels, sets);
  const P = await loadPerson(base), bake = await bakePeople(P), folk = crowd(bake, people); g.add(folk); const crews = new Map(), busy = new Map(), gone = new Set(), parked = new Map(), api = { group: g, boxes, gun: null, people, folk, rooms, screens, loan: null, garaged: false, parked, eye: new THREE.Vector3() };
  const crewOf = (team, slot) => { const key = team + slot; if (!crews.has(key)) { if (crews.size >= 4) for (const [q, c] of crews) if (!c.c) { g.remove(c.group); crews.delete(q); break; } crews.set(key, new Crew(P, team, g, (at, long) => api.gun?.(at, long))); } return crews.get(key); };
  api.ready = (team) => crewOf(team, 0).group; // your own crew is made ahead, so the first stop does not stutter
  const near = new THREE.Vector3(), centre = new THREE.Vector3(boxes[n >> 1].x, boxes[n >> 1].y, boxes[n >> 1].z), dist = (b) => near.set(b.x, b.y, b.z).distanceTo(api.eye);
  // cars standing in the garages while only part of the field is out: borrowed from the pool, a few at a time, the nearest first
  const park = (cars) => {
    const want = new Map(); if (api.loan && api.garaged) for (const [, b] of boxes.map((b) => [dist(b), b]).filter(([d]) => d < 95).sort((p, q) => p[0] - q[0]).slice(0, 3)) { const out = (cars || []).filter((c) => c.team === b.team && !c.out).length; for (const s of [-1, 1].slice(0, Math.max(0, 2 - out))) if (want.size < 4) want.set(b.k * 2 + (s > 0 ? 1 : 0), [b, s]); }
    for (const [key, p] of parked) if (!want.has(key)) { if (p.model) api.loan.back(p.model); p.dead = true; parked.delete(key); }
    for (const [key, [b, s]] of want) if (!parked.has(key)) { const p = {}; parked.set(key, p); api.loan.take(b.team).then((m) => { if (p.dead) return api.loan.back(m); p.model = m; m.position.set(s * w, 0.02, 4.1).applyMatrix4(b.M); m.rotation.set(0, yaw + Math.PI / 2, 0); m.visible = true; }); }
  };
  let look = 0; api.update = (dt, time, night, cars, me, camera) => {
    api.eye.copy(camera.position); LIT.value = 0.1 + 0.24 * night; panels.material.emissiveIntensity = 0.1 + 0.32 * night; sets.material.emissiveIntensity = 0.9 - 0.2 * night; const far = api.eye.distanceTo(centre), close = far < 420; folk.visible = close; gone.clear(); for (const c of busy.values()) if (c.c) gone.add(c.box.k); if (close) folk.userData.update(time, camera, gone);
    rooms.forEach((r, k) => { r.visible = close && dist(boxes[k]) < 190; }); look -= dt; if (look < 0) { look = 0.5; park(cars); if (far < 260) screens.draw(cars, me, time); }
    for (const c of cars || []) { // who is coming in?
      if (busy.has(c) || c.out || !c.model) continue; const v = c.visit, lane = c.car.inPit, s = c.car.loc.s, b = boxes[c.box]; if (!b || !lane || (v ? v.phase !== 'in' : c.progress >= 50 || s > b.s)) continue; if (b.s - s > 190 || b.s < s - 3) continue;
      if (c !== me && dist(b) > 160) continue; if (c !== me && [...busy.values()].length >= 2) continue; const crew = crewOf(c.team, 0); if (crew.c) continue; crew.call(c, b); busy.set(c, crew);
    }
    for (const [c, crew] of busy) { if (!(cars || []).includes(c) || (crew.c === c && c !== me && dist(crew.box) > 260)) { crew.end(); busy.delete(c); continue; } crew.update(dt, time); if (crew.state === 'gone') busy.delete(c); }
    rigs.forEach((m) => { m.visible = false; }); for (const [, crew] of busy) { const m = rigs[crew.box.k], go = crew.state === 'back'; if (!go || crew.t < 4) { m.visible = true; m.material.color.copy(go ? RIG.on : RIG.off); } }
  };
  api.clear = () => { for (const c of busy.values()) c.end(); busy.clear(); }; api.crews = crews; return api;
}
