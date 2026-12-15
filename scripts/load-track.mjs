import fs from 'node:fs'; import zlib from 'node:zlib'; import { Track } from '../src/sim/track.js';
const root = new URL('..', import.meta.url);
export const loadTrack = (id) => { const d = new URL(`public/tracks/${id}/`, root); return new Track(JSON.parse(fs.readFileSync(new URL('track.json', d))), new Uint8Array(zlib.gunzipSync(fs.readFileSync(new URL('ground.bin', d))))); };
export const loadReal = (id) => JSON.parse(fs.readFileSync(new URL(`test/real/${id}.json`, root)));
