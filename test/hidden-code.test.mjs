// Much of this code sits on long lines, where a "//" note in the middle silently switches off everything after it. That once cost the grandstands their chairs and Austin its trees.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const CODE = /(?:^|[;{},)] *)\/\/ (?!.*`).* (?:const \w|let \w|for \((?:const|let) |if \(|K\.\w+\(|return [\w(]).*[;}]$/;
test('the pattern knows code from words', () => {
  assert.ok(CODE.test("const a = 1; // some rows bleached K.box('seat', F);")); assert.ok(CODE.test('x(); // however near for (let k = 0; k < 3; k++) f(k);'));
  assert.ok(!CODE.test('x(); // people look out over the front, if (and only if) they can')); assert.ok(!CODE.test('f(); // for every tree; the rest wait'));
});
test('no line of the game hides code behind a comment', () => {
  const root = new URL('../src/', import.meta.url), found = [];
  for (const f of fs.readdirSync(root, { recursive: true })) if (f.endsWith('.js')) fs.readFileSync(new URL(f, root), 'utf8').split('\n').forEach((line, k) => { if (CODE.test(line)) found.push(`${f}:${k + 1}`); });
  assert.deepEqual(found, []);
});
