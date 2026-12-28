import test from 'node:test'; import assert from 'node:assert/strict';
import { Ghost } from '../src/game/ghost.js';

const shelf = new Map(); globalThis.localStorage = { getItem: (k) => shelf.get(k) ?? null, setItem: (k, v) => shelf.set(k, v), removeItem: (k) => shelf.delete(k) };

test('a best lap in the rain is kept apart from the dry one, and each can be cleared', () => {
  const T = { id: 'somewhere', wet: false }, ghost = new Ghost(T, null);
  shelf.set(ghost.key, JSON.stringify({ time: 90 })); T.wet = true; shelf.set(ghost.key, JSON.stringify({ time: 101 }));
  ghost.load(); assert.equal(ghost.best.time, 101);
  ghost.forget(); ghost.load(); assert.equal(ghost.best, null);
  T.wet = false; ghost.load(); assert.equal(ghost.best.time, 90);
});
