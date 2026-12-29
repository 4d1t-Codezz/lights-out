// The loading screen: the circuit from above, its outline drawn as far as the loading has got, where in the world it is, and five red lights that come on one by one and go out when the game is ready.
import { ATLAS } from './atlas.js';
import { outline } from './outline.js';
import { PLACE } from '../world/places.js';
import { picture } from './tiles.js';

const TIPS = ['Soft tyres grip best and wear fastest. Hard tyres last longest.', 'The dashes on the road turn red where you need to brake.', 'A broken front wing costs you grip in every corner. Pit to get a new one.', 'The wings open on the straights for less drag, and shut again for the corners.', 'Rain means less grip, slippery kerbs and green intermediate tyres.',
  'Every circuit starts at the time of day its real race is held.', 'Stay close behind another car on a straight and it pulls you along.', 'The picture of your car shows which tyres are worn and which parts are hurt.'];
const $ = (id) => document.getElementById(id), degrees = (v, plus, minus) => `${Math.abs(v).toFixed(2)}° ${v < 0 ? minus : plus}`;
export class Loading {
  constructor(base) {
    const a = ATLAS[PLACE.id], dir = `${base}tracks/${PLACE.id}/`; this.root = $('load'); this.bulbs = [...$('startTree').children];
    $('loadTrack').textContent = PLACE.name; $('loadWhere').textContent = PLACE.where; $('loadFacts').textContent = `${a.km.toFixed(3)} km, ${a.corners} corners, first Grand Prix in ${a.since}`; $('loadAt').textContent = `${degrees(a.lat, 'N', 'S')}  ${degrees(a.lon, 'E', 'W')}`;
    const src = picture(base, PLACE.id); if (!$('loadPhoto').src.endsWith(src.replace(/^\.\//, ''))) $('loadPhoto').src = src; /* index.html asks for it before this script is here */ $('loadTip').textContent = TIPS[Math.floor(Math.random() * TIPS.length)]; $('loadWorld').style.backgroundImage = `url("${base}tex/world.svg")`; $('loadPin').style.cssText = `left: ${((a.lon + 180) / 360) * 100}%; top: ${((80 - a.lat) / 138) * 100}%`;
    outline(base, PLACE.id).then((svg) => { // the photo of the circuit with its outline over it, first faint, then as far as the loading has got
      const [x, y, w, h] = svg.dataset.photo.split(' ').map(Number), line = svg.querySelector('path'), photo = document.createElementNS(svg.namespaceURI, 'image'); svg.setAttribute('viewBox', `${x} ${y} ${w} ${h}`); $('loadMap').style.setProperty('--shape', w / h);
      for (const [k, v] of Object.entries({ x, y, width: w, height: h, href: `${dir}sat_s.jpg`, preserveAspectRatio: 'none' })) photo.setAttribute(k, v); line.setAttribute('pathLength', 100); const done = line.cloneNode(); done.id = 'loadLine'; svg.prepend(photo); line.after(done); $('loadMap').replaceChildren(svg); this.draw();
    }).catch(() => {}); // only a decoration
    this.k = 0;
  }
  draw() { const line = $('loadLine'); if (line) line.style.strokeDashoffset = 100 - this.k * 100; }
  // How far the loading has got, from 0 to 1. Resolves once the page had a chance to show it: building the circuit blocks everything for a while.
  step(k, msg) {
    this.k = k; $('loadPct').textContent = `${Math.round(k * 100)}%`; if (msg) $('loadmsg').textContent = msg; this.bulbs.forEach((b, i) => b.classList.toggle('on', k >= (i + 1) / 5 - 0.12)); this.draw();
    return new Promise((r) => { const go = setTimeout(r, 60); requestAnimationFrame(() => setTimeout(() => { clearTimeout(go); r(); })); }); // a hidden window gets no animation frames
  }
  finish(atOnce) { if (atOnce) return this.root.remove(); this.root.classList.add('go'); for (const b of this.bulbs) b.classList.remove('on'); setTimeout(() => this.root.remove(), 600); }
}
