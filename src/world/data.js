// Loads a circuit's files and answers "how high is the ground here?".
import { Track } from '../sim/track.js';
import { PitLane, openPitLane } from '../sim/pit.js';
import { pitBuilding, grab } from './util.js';
async function gunzip(blob) { // the dev server and the app may or may not have unpacked it already
  const b = new Uint8Array(await blob.arrayBuffer()); if (b[0] !== 0x1f || b[1] !== 0x8b) return b;
  return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}
export async function loadCircuit(base, id) {
  const dir = `${base}tracks/${id}/`, get = (f) => grab(dir + f, 'high'), json_ = (b) => b.text().then(JSON.parse);
  const [json, scenery, ground, terrain, pit] = await Promise.all([get('track.json').then(json_), get('scenery.json').then(json_), get('ground.bin').then(gunzip), get('terrain.bin').then((b) => b.arrayBuffer()), get('pit.json').then(json_)]);
  const track = new Track(json, ground), t = json.terrain, h = new Int16Array(terrain), m = json.ground.w * json.ground.h;
  const groundZ = (x, y) => {
    const u = (x - t.x0) / t.g, v = (y - t.y0) / t.g; if (u < 0 || v < 0 || u >= t.w - 1 || v >= t.h - 1) return json.farZ; const a = Math.floor(u), b = Math.floor(v), p = u - a, q = v - b, k = b * t.w + a;
    return ((h[k] * (1 - p) + h[k + 1] * p) * (1 - q) + (h[k + t.w] * (1 - p) + h[k + t.w + 1] * p) * q) / 100;
  };
  const roadDist = ground.subarray(2 * m, 3 * m), lane = new PitLane(pit, track); openPitLane(track, lane, { dist: roadDist });
  const C = { lane, dir, json, track, scenery, groundZ, heights: h, surf: ground.subarray(0, m), sdf: ground.subarray(m, 2 * m), roadDist }; levelGarages(C, t); return C;
}
// The garages have flat floors, so the measured ground under them is lowered until none of it comes through.
function levelGarages(C, t) {
  const F = pitBuilding(C), L = C.lane, h = C.heights, side = L.right > 0 ? 1 : -1, boxes = [...L.boxes].map((s) => { const p = L.posAt(s, L.garages - L.fastLane); return [(p.x - F.a[0]) * F.ux + (p.y - F.a[1]) * F.uy, L.z[Math.round(s)]]; }), reach = F.gap / 2 + t.g;
  for (let j = 0; j < t.h; j++) for (let i = 0; i < t.w; i++) { const x = t.x0 + i * t.g - F.a[0], y = t.y0 + j * t.g - F.a[1], a = x * F.ux + y * F.uy, d = side * (x * F.uy - y * F.ux); if (d < -t.g || d > 9.5 + t.g || a < -t.g || a > F.l + t.g) continue; for (const [b, z] of boxes) if (Math.abs(a - b) < reach) h[j * t.w + i] = Math.min(h[j * t.w + i], Math.round(z * 100) - 15); }
}
