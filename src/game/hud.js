// On-screen readouts. Only touches the page when a value has changed.
const $ = (id) => document.getElementById(id), seen = new Map();
const on = (key, v, fn) => { if (seen.get(key) !== v) { seen.set(key, v); fn(v); } };
const text = (id, v) => on(id, v, () => { $(id).textContent = v; }), cls = (id, v) => on(id + '.', v, () => { $(id).className = v; }), bar = (id, axis, v) => on(id + '~', Math.round(v * 200) / 200, (q) => { $(id).style.transform = `scale${axis}(${q})`; });
export const clock = (t) => (t == null ? '-:--.---' : `${Math.floor(t / 60)}:${(t % 60).toFixed(3).padStart(6, '0')}`);
const LEDS = 15, tyreColor = (t) => (t < 70 ? '#3a8ad8' : t < 85 ? '#37b5a0' : t < 115 ? '#27c46a' : t < 130 ? '#f5b82e' : '#e8202a');

export class Hud {
  constructor(T) {
    $('track').textContent = T.name; $('revs').innerHTML = '<i></i>'.repeat(LEDS); this.leds = [...$('revs').children]; this.tyres = [...$('tyres').children]; this.sec = [...$('sectors').children]; this.noteT = 0;
    const x0 = Math.min(...T.x), x1 = Math.max(...T.x), y0 = Math.min(...T.y), y1 = Math.max(...T.y); let d = ''; for (let i = 0; i < T.n; i += 4) d += `${i ? 'L' : 'M'}${T.x[i].toFixed(0)} ${(-T.y[i]).toFixed(0)}`;
    $('map').setAttribute('viewBox', `${x0} ${-y1} ${x1 - x0} ${y1 - y0}`); $('mapline').setAttribute('d', d + 'Z'); $('mapcar').setAttribute('r', (y1 - y0) / 45);
  }
  toggle() { const s = $('hud').style; s.visibility = s.visibility ? '' : 'hidden'; }
  note(msg, secs = 1.6) { text('note', msg); $('note').classList.add('show'); this.noteT = secs; }
  update(dt, car, lap, fps) {
    text('gear', String(car.gear)); on('kmh', Math.round(car.kmh), (v) => { $('speed').firstElementChild.textContent = v; });
    on('revs', car.rpm < 9600 ? 0 : Math.min(LEDS, Math.ceil(((car.rpm - 9600) / 2100) * LEDS)), (n) => this.leds.forEach((l, i) => { l.style.background = i >= n ? '' : i < 5 ? '#27c46a' : i < 10 ? '#e8202a' : '#4d7dff'; }));
    bar('thr', 'Y', car.thr); bar('brk', 'Y', car.brk); bar('soc', 'X', car.soc / 4); const kw = Math.round(car.ersKw / 10) * 10; cls('battery', kw > 0 ? 'use' : kw < 0 ? 'charge' : '');
    text('ers', `Battery ${Math.round(car.soc * 25)}%${kw > 0 ? `, using ${kw} kW` : kw < 0 ? `, charging ${-kw} kW` : ''}`); cls('aero', car.aeroOpen ? 'on' : car.modeZone ? 'ready' : ''); cls('ot', car.in?.overtake && kw > 0 ? 'on' : '');
    this.tyres.forEach((e, i) => on('tyre' + i, Math.round(car.w[i].temp), (t) => { e.textContent = t; e.style.borderColor = tyreColor(t); }));
    text('lap', clock(lap.time)); text('last', clock(lap.last)); text('best', clock(lap.best)); cls('times', lap.valid ? '' : 'bad');
    this.sec.forEach((e, i) => { const s = lap.shown[i]; on('sec' + i, s ? s.t.toFixed(2) + s.k : '', () => { e.textContent = s ? s.t.toFixed(2) : ''; e.className = s?.k || ''; }); });
    $('mapcar').setAttribute('cx', car.x.toFixed(1)); $('mapcar').setAttribute('cy', (-car.y).toFixed(1)); text('fps', fps ? `${fps} fps` : ''); if (this.noteT > 0 && (this.noteT -= dt) <= 0) $('note').classList.remove('show');
  }
}
