// Loads a circuit's files and answers "how high is the ground here?".
import { Track } from '../sim/track.js';
import { SURFACE_BY_ID } from '../sim/params.js';
import { PitLane, openPitLane } from '../sim/pit.js';
import { pitBuilding, grab } from './util.js';
import { PLACE, PLACES } from './places.js';
import { farLand, gradeVerges, heightUnit, levelLane, nearLand } from './land.js';
const GRAVEL = SURFACE_BY_ID.indexOf('gravel');
async function gunzip(blob) { // the dev server and the app may or may not have unpacked it already
  const b = new Uint8Array(await blob.arrayBuffer()); if (b[0] !== 0x1f || b[1] !== 0x8b) return b;
  return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}
export async function loadCircuit(base, id) {
  const dir = `${base}tracks/${id}/`, get = (f) => grab(dir + f, 'high'), json_ = (b) => b.text().then(JSON.parse);
  const asked = get('track.json').then(json_), far = asked.then((j) => (j.land ? get('land.bin').then((b) => b.arrayBuffer()) : null));
  const [json, scenery, ground, terrain, pit, hills] = await Promise.all([asked, get('scenery.json').then(json_), get('ground.bin').then(gunzip), get('terrain.bin').then((b) => b.arrayBuffer()), get('pit.json').then(json_), far]);
  const look = id === PLACE.id ? PLACE : PLACES[id] ?? {}; Object.assign(scenery.paint, look.paint); if (look.noGravel) { const n = json.ground.w * json.ground.h; for (let k = 0; k < n; k++) if (ground[k] === GRAVEL) ground[k] = 0; } // the pictures of the real place overrule the older map
  const track = new Track(json, ground), t = json.terrain, h = new Int16Array(terrain), land = hills && farLand(json, new Int16Array(hills)), m = json.ground.w * json.ground.h;
  const groundZ = nearLand(json, h, land);
  const roadDist = ground.subarray(2 * m, 3 * m), lane = new PitLane(pit, track); openPitLane(track, lane, { dist: roadDist, verge: Math.max(0.5, scenery.paint.vergeWidth - 0.1) });
  const C = { lane, land, dir, json, track, scenery, groundZ, heights: h, surf: ground.subarray(0, m), sdf: ground.subarray(m, 2 * m), roadDist }; gradeVerges(track, t, h); levelLane(C, t); levelGarages(C, t); track.ground = groundZ; track.verge = scenery.paint.vergeWidth; return C;
}
// The garages have flat floors, so the measured ground under them is lowered until none of it comes through.
export function levelGarages(C, t) {
  const F = pitBuilding(C), L = C.lane, h = C.heights, unit = heightUnit(t), side = L.right > 0 ? 1 : -1, boxes = [...L.boxes].map((s) => { const p = L.posAt(s, L.garages - L.fastLane); return [(p.x - F.a[0]) * F.ux + (p.y - F.a[1]) * F.uy, L.z[Math.round(s)]]; }), reach = F.gap / 2 + t.g;
  for (let j = 0; j < t.h; j++) for (let i = 0; i < t.w; i++) { const x = t.x0 + i * t.g - F.a[0], y = t.y0 + j * t.g - F.a[1], a = x * F.ux + y * F.uy, d = side * (x * F.uy - y * F.ux); if (d < -t.g || d > 9.5 + t.g || a < -t.g || a > F.l + t.g) continue; for (const [b, z] of boxes) if (Math.abs(a - b) < reach) h[j * t.w + i] = Math.min(h[j * t.w + i], Math.round((z - 0.15) / unit)); }
}
