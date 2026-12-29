// The tiles beside a menu, like widgets on a phone: the circuit with its picture, the driver, and how the session is going.
import { el } from './menu.js';
import { ATLAS } from './atlas.js';
import { shape } from './outline.js';

export const picture = (base, id) => `${base}tracks/${id}/hero.jpg`; // taken in the game by scripts/heroes.mjs
const facts = (list) => el('dl', {}, ...list.flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { textContent: v })]));

export function circuitTile({ base, id, name, best, light }) {
  const a = ATLAS[id], photo = el('i', { className: 'photo' }, shape(base, id), el('b', { textContent: name }), el('span', { textContent: a.country === name ? `First Grand Prix in ${a.since}` : `${a.country}, since ${a.since}` })); photo.style.backgroundImage = `url("${picture(base, id)}")`;
  return [photo, facts([['Length', `${a.km.toFixed(3)} km`], ['Corners', a.corners], ['Race light', light], ['Your best lap', best || 'Not set yet']])];
}
export const driverTile = ({ name, number, team }) => [el('strong', { textContent: number }), el('b', { textContent: name }), el('span', { textContent: team })];
export const sessionTile = (title, list) => { const t = el('section', { className: 'card tile session' }, el('b', { textContent: title }), facts(list)); t.dataset.glass = ''; return t; };

// The line drawings on the home page, all on the same 24 by 24 grid.
const GLYPHS = {
  race: 'M5 21V4M5 5h14v9H5M9.7 5v9M14.3 5v9M5 9.5h14', fun: 'M13 2.5 5.5 13.5H11l-1 8 7.5-11H12z', weekend: 'M7.5 4h9v5.5a4.5 4.5 0 0 1-9 0zM7.5 5.5H4.200c0 3.200 1 4.800 3.600 5M16.5 5.5h3.300c0 3.200-1 4.800-3.600 5M12 14v4M8 20.5h8M9.5 18h5',
  online: 'M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M2.5 19.5c.3-3.600 2.800-5.5 6.5-5.5s6.200 1.900 6.5 5.5M16 4.800a3.300 3.300 0 0 1 0 6.400M17.800 14.300c2.300.6 3.600 2.300 3.800 5.200', hot: 'M12 21a7.700 7.700 0 1 0 0-15.400A7.700 7.700 0 0 0 12 21M12 13.300V9M9.5 2.5h5M18.5 6.5 20 5', practice: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5M3.300 10.5l6.300.8M20.700 10.5l-6.300.8M12 14.5V21',
};
export const glyph = (name) => el('i', { className: 'glyph', innerHTML: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${GLYPHS[name]}"/></svg>` });
