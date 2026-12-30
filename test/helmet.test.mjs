// Every driver wears a helmet of their own, so that cars of one team can be told apart.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DRIVERS } from '../src/game/drivers.js';
import { kitOf } from '../src/world/helmet.js';

test('no two drivers wear the same helmet', () => { const seen = new Set(DRIVERS.map((d) => kitOf(d.code).join())); assert.equal(seen.size, DRIVERS.length); });
test('somebody unknown gets one in the colour of their team, the same every time', () => { const kit = kitOf('ZED', '#00d7b6'); assert.ok(kit.includes('#00d7b6')); assert.deepEqual(kitOf('ZED', '#00d7b6'), kit); });
