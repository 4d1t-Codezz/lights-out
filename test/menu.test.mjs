// Moving through a grid of cells with arrows or a D-pad, when the last row is not full.
import test from 'node:test'; import assert from 'node:assert/strict'; import { step, walk } from '../src/game/grid.js';
const DIRS = ['left', 'right', 'up', 'down'];
test('every move lands on a cell and stays in its row or its column', () => {
  for (const [n, cols] of [[23, 5], [23, 3], [23, 2], [22, 2], [6, 3], [1, 5]]) for (let i = 0; i < n; i++) for (const d of DIRS) {
    const t = step(d, i, n, cols); assert.ok(t >= 0 && t < n, `${d} from ${i} of ${n} went to ${t}`); if (d === 'left' || d === 'right') assert.equal(Math.floor(t / cols), Math.floor(i / cols)); else assert.equal(t % cols, i % cols);
  }
});
test('moving there and back returns to the same cell', () => { for (let i = 0; i < 23; i++) for (const [a, b] of [['left', 'right'], ['up', 'down']]) { assert.equal(step(b, step(a, i, 23, 5), 23, 5), i); assert.equal(step(a, step(b, i, 23, 5), 23, 5), i); } });
test('the ends wrap round', () => { assert.equal(step('right', 22, 23, 5), 20); assert.equal(step('left', 20, 23, 5), 22); assert.equal(step('down', 22, 23, 5), 2); assert.equal(step('down', 19, 23, 5), 4); assert.equal(step('up', 4, 23, 5), 19); });

// A menu page mixes full-width rows with lines of cards: each line lists the items on it, from left to right.
const PAGE = [[0, 1], [2, 3], [4], [5, 6, 7]];
test('up and down go to the nearest item of the next line and wrap round', () => {
  assert.equal(walk('down', 0, PAGE), 2); assert.equal(walk('down', 1, PAGE), 3); assert.equal(walk('down', 3, PAGE), 4); assert.equal(walk('up', 4, PAGE), 2); assert.equal(walk('up', 7, PAGE), 4); assert.equal(walk('up', 0, PAGE), 5); assert.equal(walk('down', 7, PAGE), 1);
});
test('left and right stay on the line, and a full-width row keeps them for changing its value', () => {
  assert.equal(walk('right', 0, PAGE), 1); assert.equal(walk('right', 1, PAGE), 0); assert.equal(walk('left', 5, PAGE), 7); assert.equal(walk('left', 4, PAGE), null);
});
test('every item can be reached from the first one', () => {
  const seen = new Set([0]), todo = [0]; while (todo.length) { const i = todo.pop(); for (const d of DIRS) { const t = walk(d, i, PAGE); if (t != null && !seen.has(t)) { seen.add(t); todo.push(t); } } } assert.equal(seen.size, 8);
});
