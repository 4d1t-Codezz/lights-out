import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ATLAS, REGIONS, apart, overhead, timeAt, travel } from '../src/game/atlas.js';
import { PLACES } from '../src/world/places.js';

test('every circuit has its place on the globe, where its map really is', () => {
  assert.deepEqual(Object.keys(ATLAS).sort(), Object.keys(PLACES).sort());
  for (const [id, a] of Object.entries(ATLAS)) {
    const T = JSON.parse(readFileSync(new URL(`../public/tracks/${id}/track.json`, import.meta.url), 'utf8'));
    assert.ok(apart(a, { lat: T.lat0, lon: T.lon0 }) < 0.01, id);
    assert.equal(Math.round(a.km * 1000), T.officialLength, id);
    assert.ok(REGIONS.some(([r]) => r === a.region), id);
    assert.match(timeAt(a.zone), /^\d\d:\d\d$/);
  }
});

test('left and right travel round the world and back, up and down walk the list', () => {
  const ids = Object.keys(ATLAS); let at = 'cota'; const seen = new Set();
  for (let i = 0; i < ids.length; i++) { seen.add(at); at = travel('right', at, ids); }
  assert.equal(at, 'cota'); assert.equal(seen.size, ids.length);
  for (const id of ids) { assert.equal(travel('left', travel('right', id, ids), ids), id); assert.equal(travel('up', travel('down', id, ids), ids), id); }
});

test('the sun stands over the right half of the world', () => {
  const noon = overhead(new Date('2026-06-21T12:00:00Z')); assert.ok(Math.abs(noon.lon) < 1 && Math.abs(noon.lat - 23.4) < 0.5);
  const night = overhead(new Date('2026-12-21T00:00:00Z')); assert.ok(Math.abs(Math.abs(night.lon) - 180) < 1 && Math.abs(night.lat + 23.4) < 0.5);
});
