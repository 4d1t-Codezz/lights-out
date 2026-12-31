import fs from 'node:fs'; import zlib from 'node:zlib'; import { Track } from '../src/sim/track.js';
import { PitLane, openPitLane } from '../src/sim/pit.js';
import { cover, withoutGravel } from '../src/world/cover.js';
import { PLACES } from '../src/world/places.js';
const root = new URL('..', import.meta.url), circuits = new WeakMap(), read = (id, f) => fs.readFileSync(new URL(`public/tracks/${id}/${f}`, root)), json = (id, f) => JSON.parse(read(id, f));
/** A circuit without its picture, but with the same surfaces beside the road as in the game (loadCircuit in src/world/data.js). */
export const loadTrack = (id) => {
  const j = json(id, 'track.json'), ground = new Uint8Array(zlib.gunzipSync(read(id, 'ground.bin'))), look = PLACES[id] ?? {}, scenery = json(id, 'scenery.json'), m = j.ground.w * j.ground.h; Object.assign(scenery.paint, look.paint); withoutGravel(ground, j, look);
  const T = new Track(j, ground), C = { track: T, lane: new PitLane(json(id, 'pit.json'), T), json: j, scenery, look, surf: ground.subarray(0, m), roadDist: ground.subarray(2 * m, 3 * m), groundZ: () => 0 }; circuits.set(T, C); cover(C, look); return T;
};
export const loadReal = (id) => JSON.parse(fs.readFileSync(new URL(`test/real/${id}.json`, root)));
export const loadPit = (id, T) => { const lane = new PitLane(json(id, 'pit.json'), T), C = circuits.get(T); openPitLane(T, lane, C && { dist: C.roadDist, verge: Math.max(0.5, C.scenery.paint.vergeWidth - 0.1) }); if (C) { C.lane = lane; cover(C, C.look); } return lane; };
