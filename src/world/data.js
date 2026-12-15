// Loads a circuit's files and answers "how high is the ground here?".
import { Track } from '../sim/track.js';
import { PitLane, openPitLane } from '../sim/pit.js';
async function gunzip(res) { // the dev server and the app may or may not have unpacked it already
  const b = new Uint8Array(await res.arrayBuffer()); if (b[0] !== 0x1f || b[1] !== 0x8b) return b;
  return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}
export async function loadCircuit(base, id) {
  const dir = `${base}tracks/${id}/`, get = (f) => fetch(dir + f);
  const [json, scenery, ground, terrain, pit] = await Promise.all([get('track.json').then((r) => r.json()), get('scenery.json').then((r) => r.json()), get('ground.bin').then(gunzip), get('terrain.bin').then((r) => r.arrayBuffer()), get('pit.json').then((r) => r.json())]);
  const track = new Track(json, ground), t = json.terrain, h = new Int16Array(terrain), m = json.ground.w * json.ground.h;
  const groundZ = (x, y) => {
    const u = (x - t.x0) / t.g, v = (y - t.y0) / t.g; if (u < 0 || v < 0 || u >= t.w - 1 || v >= t.h - 1) return json.farZ; const a = Math.floor(u), b = Math.floor(v), p = u - a, q = v - b, k = b * t.w + a;
    return ((h[k] * (1 - p) + h[k + 1] * p) * (1 - q) + (h[k + t.w] * (1 - p) + h[k + t.w + 1] * p) * q) / 100;
  };
  const roadDist = ground.subarray(2 * m, 3 * m), lane = new PitLane(pit, track); openPitLane(track, lane, { dist: roadDist });
  return { lane, dir, json, track, scenery, groundZ, heights: h, surf: ground.subarray(0, m), sdf: ground.subarray(m, 2 * m), roadDist };
}
