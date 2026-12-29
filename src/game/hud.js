// On-screen readouts. Only touches the page when a value has changed.
import { COMPOUNDS } from '../sim/params.js';
import { TEAM_COLOR } from './drivers.js';
const $ = (id) => document.getElementById(id), seen = new Map();
const on = (key, v, fn) => { if (seen.get(key) !== v) { seen.set(key, v); fn(v); } };
const text = (id, v) => on(id, v, () => { $(id).textContent = v; }), cls = (id, v) => on(id + '.', v, () => { $(id).className = v; }), show = (id, v) => on(id + '?', !!v, () => { $(id).hidden = !v; }), bar = (id, axis, v) => on(id + '~', Math.round(v * 200) / 200, (q) => { $(id).style.transform = `scale${axis}(${q})`; });
export const clock = (t) => (t == null ? '-:--.---' : `${Math.floor(t / 60)}:${(t % 60).toFixed(3).padStart(6, '0')}`);
const ICON = {
  rocket: 'M12 2c4 3.500 5 8 4 13H8C7 10 8 5.500 12 2zM8 11l-4 5 4 .5M16 11l4 5-4 .5M10 18l2 4 2-4M12 8a1 1 0 1 0 .01 0', ram: 'M14 9a6 6 0 1 0 .01 0M14 9V6l5-4M10 13.500a3 3 0 0 1 3-2', wreck: 'M2 9h8l-2 3 2 3H2zM22 9h-8l-2 3 2 3h8zM12 2v3M7 3l1.500 2.500M17 3l-1.500 2.500',
  oil: 'M12 2c4 5 6 8 6 11.500a6 6 0 0 1-12 0C6 10 8 7 12 2zM9.500 14a2.500 2.500 0 0 0 2.500 2.500', swap: 'M4 8h15l-4-4M20 16H5l4 4', flip: 'M7 21V4L3 8M7 4l4 4M17 3v17l4-4M17 20l-4-4', boost: 'M5 18 12 11l7 7M5 11l7-7 7 7', grip: 'M12 2a10 10 0 1 0 .01 0M12 8a4 4 0 1 0 .01 0M12 2v6M12 16v6M2 12h6M16 12h6', shield: 'M12 2 4 5v6c0 5.5 3.5 9 8 11 4.5-2 8-5.500 8-11V5z', repair: 'M20 6.500a5 5 0 0 1-6.800 5.600L6.500 19a2.100 2.100 0 0 1-3-3l7-6.600A5 5 0 0 1 16.500 3l-2.800 3 .6 2.700 2.700.6z', foam: 'M8 10a4.500 4.500 0 1 0 .01 0M16.500 4a3.500 3.500 0 1 0 .01 0M17.500 14a3 3 0 1 0 .01 0', cut: 'M13 2 5 13.500h5.500L9 22l9-12h-6z', field: 'M12 3 2 20h20zM12 9.500v5M12 17v.4', none: 'M4 4h16v16H4z' };
const LEDS = 15, tyreColor = (t) => (t < 70 ? '#3a8ad8' : t < 85 ? '#37b5a0' : t < 115 ? '#27c46a' : t < 130 ? '#f5b82e' : '#e8202a'), NS = 'http://www.w3.org/2000/svg';

// Where the whole field doesn't fit: the first three, then the cars around you.
export function nearMe(list, room) {
  if (!(room < list.length)) return list; const n = Math.max(6, room), rest = n - 3, me = Math.max(0, list.findIndex((c) => c.me)), from = Math.min(list.length - rest, Math.max(3, me - (rest >> 1))); return [...list.slice(0, 3), ...list.slice(from, from + rest)];
}
// Worn or broken, in per cent: green, yellow, orange, red.
export const wearColor = (v) => (v < 20 ? '#30d158' : v < 40 ? '#ffd60a' : v < 70 ? '#ff9f0a' : '#ff453a');
// The pieces of the car in the damage picture. The sim knows one front wing; the picture shows which end of it was hit.
export function bodywork({ parts, wingHits: [l, r] }) {
  const known = l || r, side = (v) => (parts.front >= 1 || !known ? parts.front : Math.min(1, v)); return [['wing-left', 'Left front wing', side(l)], ['wing-right', 'Right front wing', side(r)], ['left', 'Left sidepod', parts.left], ['right', 'Right sidepod', parts.right], ['rear', 'Rear wing', parts.rear]];
}
export class Hud {
  constructor(T, lane) {
    $('track').textContent = T.name; $('revs').innerHTML = '<i></i>'.repeat(LEDS); this.leds = [...$('revs').children]; this.tyres = [...$('tyres').querySelectorAll('.tyre')]; this.loss = {}; this.sec = [...$('sectors').children]; this.bulbs = [...$('lights').children]; this.noteT = 0; this.rows = []; this.dots = []; this.tick = 0;
    const x0 = Math.min(...T.x), x1 = Math.max(...T.x), y0 = Math.min(...T.y), y1 = Math.max(...T.y), path = (R, n, close) => { let d = ''; for (let i = 0; i < n; i += 4) d += `${i ? 'L' : 'M'}${R.x[i].toFixed(0)} ${(-R.y[i]).toFixed(0)}`; return d + (close ? 'Z' : ''); };
    $('map').setAttribute('viewBox', `${x0} ${-y1} ${x1 - x0} ${y1 - y0}`); $('mapline').setAttribute('d', path(T, T.n, true)); $('mappit').setAttribute('d', path(lane, lane.n)); this.r = (y1 - y0) / 45;
  }
  get shown() { const s = $('hud').style; return !$('hud').hidden && s.opacity !== '0' && !s.visibility; }
  toggle() { const s = $('hud').style; s.visibility = s.visibility ? '' : 'hidden'; }
  visible(v) { $('hud').style.opacity = v ? 1 : 0; }
  note(msg, secs = 1.6) { text('note', msg); $('note').classList.add('show'); this.noteT = secs; }
  lights(n) { show('lights', n >= 0); on('bulbs', n, () => this.bulbs.forEach((b, i) => { b.className = i < n ? 'on' : ''; })); } // -1 hides the panel
  // the power-up slot. v: null to hide it, or { item, key, fill (0 to 1), name, tip, color, hurt }
  power(v) {
    show('power', v); if (!v) return; on('pw', [v.item, v.key, v.name, v.tip, v.hurt].join(), () => { $('powericon').setAttribute('d', ICON[v.item || 'none']); $('powername').textContent = v.name; $('powertip').textContent = v.tip; $('powerkey').textContent = v.key || ''; const e = $('power'); e.className = (v.item ? '' : 'empty') + (v.hurt ? ' hurt' : ''); e.style.setProperty('--item', v.color || '#5b6370'); }); bar('powerbar', 'X', v.fill || 0);
  }
  // one line of race news. who: { name, team }; say: a message a player sent
  news(who, msg, say = false) { const li = document.createElement('li'), b = document.createElement('b'); if (who) { b.textContent = who.name; li.style.setProperty('--who', TEAM_COLOR[who.team] || '#fff'); } li.className = say ? 'say' : ''; li.append(b, ` ${msg}`); const f = $('feed'); f.append(li); while (f.children.length > 5) f.firstChild.remove(); setTimeout(() => li.remove(), say ? 8000 : 6000); }
  clearNews() { $('feed').replaceChildren(); }
  // names floating over the other players' cars. list: [{ text, team, x, y, fade }] in screen pixels
  tags(list) {
    const t = $('tags'); while (t.children.length < list.length) t.append(document.createElement('span')); [...t.children].forEach((e, i) => { const v = list[i]; on('tag?' + i, !!v, () => { e.hidden = !v; }); if (!v) return; on('tag' + i, v.text + v.team, () => { e.textContent = v.text; e.style.setProperty('--team', TEAM_COLOR[v.team] || '#999'); }); e.style.transform = `translate(${v.x.toFixed(1)}px, ${v.y.toFixed(1)}px) translate(-50%, -100%)`; e.style.opacity = v.fade.toFixed(2); });
  }
  stop(msg, time, wheels, tyre) { // wheels: for each corner 0 waiting, 1 off, 2 stuck, 3 done
    show('stop', msg != null); if (msg == null) return; text('stopmsg', msg); text('stoptime', time != null ? `${time.toFixed(1)} s` : ''); on('stopcar', wheels ? wheels.join('') + tyre : '', () => { const e = $('stopcar'); e.hidden = !wheels; if (wheels) { e.style.setProperty('--tyre', tyre); [...e.children].forEach((i, k) => { i.className = ['', 'off', 'stuck', 'done'][wheels[k]]; }); } });
  }
  race(R, me, q) { // running order, gaps and the dots on the map
    const many = R.cars.length > 1, race = many && !R.open; if (!q) { show('tower', many); show('place', race); } if (race) { text('pos', `P${me.pos}`); text('laps', R.laps - me.lap === 1 && me.lap >= 0 ? 'Last lap' : `Lap ${Math.min(R.laps, Math.max(1, me.lap + 1))} of ${R.laps}`); }
    while (this.dots.length < R.cars.length) { const c = document.createElementNS(NS, 'circle'); $('mapcars').append(c); this.dots.push(c); } while (this.dots.length > R.cars.length) this.dots.pop().remove();
    R.cars.forEach((c, i) => { const d = this.dots[i], mine = c === me; d.setAttribute('cx', c.car.x.toFixed(1)); d.setAttribute('cy', (-c.car.y).toFixed(1)); on('dot' + i, c.team + mine + c.out + R.cars.length, () => { d.setAttribute('r', this.r * (mine ? 1.25 : 0.8)); d.setAttribute('fill', mine ? '#fff' : TEAM_COLOR[c.team] || '#999'); d.style.stroke = mine ? '#e8202a' : '#000'; d.style.display = c.out ? 'none' : ''; }); });
    if (q) return this.quali(q); if (!many || (this.tick = (this.tick + 1) % 15)) return;
    this.tower(R.order.map((c, i) => ({ code: c.code, team: c.team, me: c === me, out: c.out && c.finish == null, tyre: c.car.compound, fine: c.penalty, text: c.finish != null ? (i === 0 ? 'Finished' : `+${c.gap.toFixed(1)}`) : c.out ? 'Out' : c.car.inPit ? 'Pit' : i === 0 ? (R.state === 'race' ? 'Leader' : '') : R.open ? (c.best ? clock(c.best) : '') : R.t < 3 ? '' : c.lap < R.order[0].lap - 1 ? `+${R.order[0].lap - c.lap} laps` : `+${c.gap.toFixed(1)}` })));
  }
  quali(q) { // times so far, and a line above the cars that would be knocked out
    show('tower', true); show('place', true); text('pos', q.name); text('laps', q.me.time == null ? `Lap ${Math.min(2, q.used + 1)} of 2` : `P${q.place()}`); if ((this.tick = (this.tick + 1) % 15)) return; const best = q.cars[0].time;
    this.tower(q.cars.map((c, i) => ({ code: c.code, team: c.team, me: c.me, drop: q.cut && i >= q.cut, cut: i === q.cut && i > 0, tyre: 'S', text: c.time == null ? 'No time' : i === 0 ? clock(c.time) : `+${(c.time - best).toFixed(3)}` })));
  }
  tower(all) {
    const t = $('tower'); if (!(this.fit = ((this.fit ?? -1) + 1) % 60)) this.room = Math.floor(($('tyres').getBoundingClientRect().top - t.getBoundingClientRect().top - 28) / 21); /* once a second: looking at sizes costs time */ const list = nearMe(all, this.room); while (this.rows.length < list.length) { const li = document.createElement('li'); li.innerHTML = '<i></i><b></b><span></span><em></em>'; t.append(li); this.rows.push(li); } while (this.rows.length > list.length) { this.rows.pop().remove(); seen.delete('row' + this.rows.length); }
    list.forEach((c, i) => { const li = this.rows[i]; on('row' + i, [c.code, c.text, c.fine, c.team, c.me, c.tyre, c.out, c.drop, c.cut].join(), () => { li.className = (c.me ? 'me' : '') + (c.out ? ' out' : c.drop ? ' drop' : '') + (c.cut ? ' cut' : ''); li.children[0].style.background = TEAM_COLOR[c.team] || '#999'; li.children[1].textContent = c.code; li.children[2].textContent = c.text; if (c.fine) { const m = document.createElement('mark'); m.textContent = `${c.fine}s`; m.title = 'Penalty'; li.children[2].prepend(m); } li.children[3].textContent = c.tyre; li.children[3].style.color = COMPOUNDS[c.tyre].color; }); });
  }
  update(dt, car, lap, fps, ghost) {
    text('gear', String(car.gear)); on('kmh', Math.round(car.kmh), (v) => { $('speed').firstElementChild.textContent = v; });
    on('revs', car.rpm < 9600 ? 0 : Math.min(LEDS, Math.ceil(((car.rpm - 9600) / 2100) * LEDS)), (n) => this.leds.forEach((l, i) => { l.style.background = i >= n ? '' : i < 5 ? '#30d158' : i < 10 ? '#ff4245' : '#0091ff'; }));
    bar('thr', 'Y', car.thr); bar('brk', 'Y', car.brk); bar('soc', 'X', car.soc / 4); const kw = Math.round(car.ersKw / 10) * 10; cls('battery', kw > 0 ? 'use' : kw < 0 ? 'charge' : '');
    text('ers', `Battery ${Math.round(car.soc * 25)}%${kw > 0 ? `, using ${kw} kW` : kw < 0 ? `, charging ${-kw} kW` : ''}`); cls('aero', car.aeroOpen ? 'on' : car.modeZone && !car.inPit ? 'ready' : ''); cls('ot', car.in?.overtake && kw > 0 ? 'on' : car.overtakeOn && !car.inPit ? 'ready' : ''); show('pit', car.inPit); cls('pit', car.limiter ? 'on' : '');
    const C = COMPOUNDS[car.compound];
    on('comp', car.compound, () => { $('compound').textContent = C.name; $('compound').style.color = C.color; });
    this.tyres.forEach((e, i) => { const w = car.w[i], worn = Math.min(100, Math.round(w.wear * 100)), t = Math.round(w.temp), [share, heat] = e.querySelectorAll('text'); on('tyre' + i, worn, () => { share.textContent = `${worn}%`; e.style.setProperty('--c', wearColor(worn)); }); on('heat' + i, t, () => { heat.textContent = `${t}°`; e.style.setProperty('--heat', tyreColor(t)); }); });
    const whole = Math.round(car.damage * 100); on('whole', whole, () => $('damage-core').style.setProperty('--c', wearColor(whole))); // the middle of the car: everything it has taken together
    const damaged = []; for (const [id, name, part] of bodywork(car)) {
      const loss = Math.round(part * 100), e = $('damage-' + id); on('part' + id, loss, () => { const worse = loss > (this.loss[id] ?? 0); this.loss[id] = loss; e.style.setProperty('--c', wearColor(loss)); e.classList.toggle('lost', loss >= 100); if (worse) { e.classList.remove('struck'); e.getBoundingClientRect(); e.classList.add('struck'); } });
      if (loss) damaged.push([loss, name]);
    }
    damaged.sort((a, b) => b[0] - a[0]); text('wear', damaged.length ? `${damaged[0][1]} ${damaged[0][0] >= 100 ? 'lost' : `${damaged[0][0]}%${damaged.length > 1 ? '' : ' damaged'}`}${damaged.length > 1 ? `, ${damaged.length - 1} more` : ''}` : 'No damage');
    text('lap', clock(lap.time)); text('last', clock(lap.last)); text('best', clock(lap.best)); cls('times', lap.valid ? '' : 'bad'); const ref = ghost?.refTime; show('ref', ref); show('refname', ref); if (ref) { text('ref', clock(ref)); text('refname', ghost.kind === 'pole' ? 'Pole' : 'Ghost'); }
    const d = ghost?.delta(car, lap.time); text('delta', d == null ? '' : `${d < 0 ? '−' : '+'}${Math.abs(d).toFixed(2)}`); cls('delta', d == null ? '' : d < 0 ? 'up' : 'down');
    this.sec.forEach((e, i) => { const s = lap.shown[i]; on('sec' + i, s ? s.t.toFixed(2) + s.k : '', () => { e.textContent = s ? s.t.toFixed(2) : ''; e.className = s?.k || ''; }); });
    text('fps', [fps ? `${fps} fps` : '', this.net].filter(Boolean).join('   ')); if (this.noteT > 0 && (this.noteT -= dt) <= 0) $('note').classList.remove('show');
  }
}
