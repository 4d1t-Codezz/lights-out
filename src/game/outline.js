// A circuit's outline as a drawing on the page, so its line can be made thicker, coloured or drawn bit by bit. Only a decoration: without it the page simply has a gap there.
import { el } from './menu.js';
const drawings = new Map();
export async function outline(base, id) {
  if (!drawings.has(id)) drawings.set(id, fetch(`${base}tracks/${id}/outline.svg`).then((r) => (r.ok ? r.text() : Promise.reject(new Error(r.statusText)))).then((t) => new DOMParser().parseFromString(t, 'image/svg+xml').documentElement));
  return document.importNode(await drawings.get(id), true);
}
export const shape = (base, id) => { const box = el('i', { className: 'shape' }); outline(base, id).then((svg) => box.replaceChildren(svg), () => {}); return box; };
