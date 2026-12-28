// The circuit page: the globe with a pin for every circuit, the list beside it, and a card about the one in view.
import { el } from './menu.js';
import { ATLAS, REGIONS, timeAt, travel } from './atlas.js';
import { shape } from './outline.js';
import { PLACE, PLACES } from '../world/places.js';

let region = 'all'; // stays as it was the next time

// best(id): the player's best lap there as text, or null. choose(id): what happens when a circuit is picked.
export function circuitPage({ globe, base, best, choose, back, sub, light }) {
  globe.load(); const ids = Object.keys(ATLAS).filter((id) => region === 'all' || ATLAS[id].region === region), pins = new Map(), items = [];
  let on = [globe.id, PLACE.id].find((id) => ids.includes(id)) || ids[0], armed = null, leaving = false;
  const stage = el('div', { className: 'globeStage' }), card = el('section', { className: 'circuitCard' }), list = el('div', { className: 'circuitList' }); card.dataset.glass = '';
  const pick = async (id) => { if (leaving) return; if (id === PLACE.id) return back(); leaving = true; page.classList.add('leaving'); await globe.fall(); await choose(id); leaving = false; page.classList.remove('leaving'); globe.dive = null; };
  const show = (id) => {
    on = id; globe.go(id); const a = ATLAS[id], mine = best(id); for (const [k, p] of pins) p.classList.toggle('on', k === id);
    const go = el('button', { type: 'button', className: 'row go main', tabIndex: -1, textContent: id === PLACE.id ? 'You are here' : 'Race here' }); go.onclick = () => pick(id);
    card.replaceChildren(shape(base, id), el('h2', { textContent: PLACES[id].name }), el('p', { className: 'sub', textContent: PLACES[id].where.includes(a.country) || a.country === PLACES[id].name ? PLACES[id].where : `${PLACES[id].where}, ${a.country}` }),
      el('dl', {}, ...[['Length', `${a.km.toFixed(3)} km`], ['Corners', a.corners], ['First Grand Prix', a.since], ['Race light', light(id)], ['Time there now', timeAt(a.zone)], ['Your best lap', mine || 'Not set yet']].flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { textContent: v })])), go);
  };
  for (const id of ids) {
    const row = el('button', { type: 'button', className: 'circuitRow' + (id === on ? ' main' : '') }, shape(base, id), el('b', { textContent: PLACES[id].name }), el('span', { textContent: id === PLACE.id ? 'You are here' : ATLAS[id].country })); row._key = id;
    row.onfocus = () => show(id); row.onpointerdown = () => { armed = on === id && document.activeElement === row; }; row.onclick = (e) => { if (e.detail === 0 || armed) pick(id); }; items.push(row); list.append(row); // the first click of the mouse looks, the second goes
    const pin = el('button', { type: 'button', className: 'pin', tabIndex: -1 }, el('i'), el('span', { textContent: PLACES[id].name })); pin.setAttribute('aria-label', PLACES[id].name); pin.onclick = () => { if (on === id) pick(id); else { row.focus({ preventScroll: true }); row.scrollIntoView({ block: 'nearest' }); } }; pins.set(id, pin); stage.append(pin);
  }
  let from = null; // turning the globe by hand, wherever the hand comes down; without moving it is a click on a pin
  stage.onpointerdown = (e) => { from = [e.clientX, e.clientY]; };
  stage.onpointermove = (e) => { if (!from) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; if (!stage.classList.contains('held')) { if (Math.hypot(dx, dy) < 4) return; stage.setPointerCapture(e.pointerId); stage.classList.add('held'); } globe.drag(dx, dy); from = [e.clientX, e.clientY]; };
  stage.onpointerup = stage.onpointercancel = () => { from = null; stage.classList.remove('held'); };
  stage.onwheel = (e) => { e.preventDefault(); globe.zoom(clampWheel(e.deltaY)); };
  const side = el('section', { className: 'circuitSide' }, el('h1', { textContent: 'Choose a circuit' }), el('p', { className: 'sub', textContent: sub })), page = el('div', { className: 'globePage' }, stage, side, card); side.dataset.glass = '';
  return {
    node: page, items, tabs: { list: REGIONS, on: region, pick: (r) => { region = r; } }, put: (tabs, backButton) => { if (backButton) side.prepend(backButton); side.append(tabs, list); },
    move: (d, i) => items.findIndex((r) => r._key === travel(d, items[Math.max(0, i)]._key, ids)), start: () => items.find((r) => r._key === on),
    hint: 'Up and down walk the list, left and right travel round the world. Drag to turn the globe. Q and E, or LB and RB, change region. Enter or A goes there, Esc or B goes back.',
    frame() { const panes = [side, card].map((e) => e.getBoundingClientRect()), under = (q) => panes.some((r) => q.x > r.left - 12 && q.x < r.right + 12 && q.y > r.top - 12 && q.y < r.bottom + 12); for (const [id, p] of pins) { const at = globe.where(id); p.hidden = !at || leaving || under(at); if (at) { p.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px)`; p.style.opacity = at.edge; } } },
    shift: () => { const a = side.getBoundingClientRect(), b = card.getBoundingClientRect(); return innerWidth < 900 ? 0 : (a.right + b.left) / 2 / innerWidth - 0.5; }, // the middle of what the panels leave free
  };
}
const clampWheel = (d) => Math.max(-0.25, Math.min(0.25, d * 0.0012));
