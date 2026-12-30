// After dark the light has to come from the lamps: an evenly lit road, stands that catch some of it, dark fields behind them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ShadePicker, balance, fillDark, lamp, lampCells, shine } from '../src/world/lamps.js';

const straight = { n: 301, step: 2, x: Array.from({ length: 301 }, (_, i) => 200 + i * 2), y: Array(301).fill(500), heightAt: () => 0 }; // 600 m due east
const mast = (x, more) => lamp({ x, y: 485, z: 24, aim: [0, 0.5, -0.85], reach: 95, ...more }), row = (...X) => X.map((x) => mast(x)), sum = (list, x, y, z = 0) => list.reduce((a, l) => a + shine(l, x, y, z), 0);
test('the road is lit evenly, though the gaps between the lamps differ', () => {
  const X = [120, 162, 200, 245, 284, 326, 371, 410, 452, 490, 533, 575, 614, 659, 700, 742, 780, 825, 866], list = row(...X), road = Array.from({ length: 100 }, (_, k) => 200 + k * 6), spread = (L) => { const E = road.map((x) => sum(L, x, 500)); return Math.min(...E) / Math.max(...E); }, before = spread(row(...X)), { light } = balance(list, straight);
  assert.ok(Math.min(...light) > 0.7, `darkest ${Math.min(...light)}`); assert.ok(Math.max(...light) < 1.4, `brightest ${Math.max(...light)}`); assert.ok(spread(list) > before, `${spread(list)} is no better than ${before}`);
});
test('light dies away beyond the stands', () => {
  const list = row(300, 350, 400, 450, 500, 550, 600, 650, 700); balance(list, straight); const road = sum(list, 500, 500), stand = sum(list, 500, 540, 4), field = sum(list, 500, 640);
  assert.ok(stand < road); assert.ok(stand > 0.1 * road, 'stands stay lit'); assert.equal(field, 0);
});
test('where the road would stay dark, lamps are added', () => {
  const list = row(220, 270, 320), had = list.length, added = fillDark(list, straight, (x) => mast(x)); assert.ok(added.length > 3); assert.equal(list.length, had + added.length); const { light } = balance(list, straight); assert.ok(Math.min(...light) > 0.65, `darkest ${Math.min(...light)}`);
});
test('every spot is lit by the lamps strongest there, and they make up for the ones left out', () => {
  const list = Array.from({ length: 9 }, (_, k) => mast(480 + k * 5)), c = lampCells(list), x = 500, y = 500, cell = Math.floor((y - c.y0) / 8) * c.w + Math.floor((x - c.x0) / 8), ids = [...c.at.slice(cell * 4, cell * 4 + 4)], mx = c.x0 + (Math.floor((x - c.x0) / 8) + 0.5) * 8, my = c.y0 + (Math.floor((y - c.y0) / 8) + 0.5) * 8, by = (id) => shine(list[id], mx, my, 1);
  for (let k = 1; k < 4; k++) assert.ok(by(ids[k - 1]) >= by(ids[k])); const rest = list.map((_, id) => id).filter((id) => !ids.includes(id)); for (const id of rest) assert.ok(by(id) <= by(ids[3]) * 1.0001); assert.ok(c.gain[cell] > 1);
});
test('in a tunnel only the tunnel\'s own lamps burn, and by day only those', () => {
  const list = [mast(500), lamp({ x: 500, y: 500, z: 5, under: true, always: true, wide: -0.35, reach: 17 })], here = (c) => { const k = Math.floor((500 - c.y0) / 8) * c.w + Math.floor((500 - c.x0) / 8); return [...c.at.slice(k * 4, k * 4 + 4)].filter((id) => id < list.length); };
  assert.deepEqual(here(lampCells(list, () => 0, () => true)), [1]); assert.ok(here(lampCells(list)).includes(0)); assert.deepEqual(here(lampCells(list, () => 0, () => false, false)), [1]); assert.equal(lampCells([mast(500)], () => 0, () => false, false).w, 1, 'no lamp burns by day: nothing to look up');
});
test('shadows never jump from one lamp to another', () => {
  const list = row(200, 250, 300, 350, 400, 450, 500, 550, 600, 650, 700, 750, 800); balance(list, straight); const pick = new ShadePicker(list); let was = pick.at(210, 500, 0.5), before = was.slots.map((id, k) => [id, was.fade[k]]);
  for (let x = 210; x < 790; x += 0.1) { const now = pick.at(x, 500, 0.5); now.slots.forEach((id, k) => { const [old, fade] = before[k]; if (id !== old) { assert.ok(fade < 0.12, `lamp ${old} let go at ${fade.toFixed(2)}, x ${x}`); assert.ok(now.fade[k] < 0.12 || old < 0, `lamp ${id} came in at ${now.fade[k].toFixed(2)}, x ${x}`); } }); before = now.slots.map((id, k) => [id, now.fade[k]]); }
});
