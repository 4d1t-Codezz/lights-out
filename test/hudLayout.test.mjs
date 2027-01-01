import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const sheet = fs.readFileSync(new URL('../src/style.css', import.meta.url), 'utf8').replace(/\/\*.*?\*\//gs, '');

/** What a property comes to, in pixels before the display is scaled, in a wide window this high. */
function pixels(selector, property, height) {
  const rules = sheet.replace(/^@media (.*?) \{(.*)\}$/gm, (_, when, inside) => (height <= Number(when.match(/^\(max-height: (\d+)px\)$/)?.[1]) ? inside : ''));
  const read = (from, name) => rules.split('}').map((rule) => rule.split('{')).filter(([names]) => names.trim() === from)
    .flatMap(([, body]) => body.split(';')).map((line) => line.split(/:(.*)/s)).filter(([key]) => key.trim() === name).at(-1)?.[1].trim();
  const sum = read(selector, property).replace('var(--hud, 1)', '1').replace(/var\((--[\w-]+)\)/g, (_, name) => read(':root', name)).replace(/calc|px/g, '');
  assert.match(sum, /^[\d\s.+*()-]+$/, `${selector} ${property} at ${height}`);
  return Function(`return ${sum}`)();
}

test('the music stands beside the tyre panel, never on it, from a small window to fullscreen', () => {
  for (const height of [600, 790, 800, 801, 900, 932, 1080, 1440]) {
    const gap = pixels('.ui-music.driving', 'left', height) - pixels('#tyres', 'left', height) - pixels('#tyres', 'width', height);
    assert.equal(gap, 16, `in a window ${height} high`);
  }
});
