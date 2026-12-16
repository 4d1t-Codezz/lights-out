// Online rooms. Everyone simulates their own car and sends its position about 12 times a second; the room's first player is the host,
// sets the race up, starts it, and also runs the AI cars. Messages go through Supabase Realtime, or between browser tabs when testing.
import { place } from './ghost.js';
import { PLACE } from '../world/places.js';
const URL_ = import.meta.env.VITE_RT_URL, KEY = import.meta.env.VITE_RT_KEY, RATE = 1 / 12, ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const onlineReady = () => !!(URL_ && KEY) || new URLSearchParams(location.search).has('tabs');
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => ALPHA[b % ALPHA.length]).join('');
export const cleanCode = (s) => s.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);

// Both transports offer: send(type, data), members (id -> info), setInfo(info), close(), and call onMessage, onMembers and onStatus.
class Tabs { // same computer only
  constructor(code, id, info, on) { Object.assign(this, { id, info, on, members: new Map([[id, info]]), seen: new Map() }); this.ch = new BroadcastChannel(`lights-out-${PLACE.id}-${code}`); this.ch.onmessage = (e) => { const { type, from, data } = e.data; if (type === '~here') { const fresh = !this.members.has(from); this.members.set(from, data); this.seen.set(from, Date.now()); if (fresh) this.hello(); on.members(this.members); } else if (type === '~bye') { this.members.delete(from); on.members(this.members); } else on.message(type, data, from); }; this.timer = setInterval(() => { this.hello(); for (const [k, t] of this.seen) if (Date.now() - t > 8000) { this.seen.delete(k); this.members.delete(k); on.members(this.members); } }, 2000); this.hello(); setTimeout(() => { on.status('open'); on.members(this.members); }, 50); }
  hello() { this.ch.postMessage({ type: '~here', from: this.id, data: this.info }); }
  setInfo(i) { this.info = i; this.members.set(this.id, i); this.hello(); this.on.members(this.members); }
  send(type, data) { this.ch.postMessage({ type, from: this.id, data }); }
  close() { clearInterval(this.timer); this.ch.postMessage({ type: '~bye', from: this.id }); this.ch.close(); }
}
class Cloud {
  constructor(code, id, info, on) { Object.assign(this, { id, info, on, members: new Map(), shut: false }); this.open(code).catch(() => on.status('failed')); }
  async open(code) {
    const { createClient } = await import('@supabase/supabase-js'); if (this.shut) return; this.sb = createClient(URL_, KEY, { auth: { persistSession: false, autoRefreshToken: false }, realtime: { params: { eventsPerSecond: 25 } } });
    const ch = (this.ch = this.sb.channel(`lo-${PLACE.id}-${code}`, { config: { broadcast: { self: false, ack: false }, presence: { key: this.id } } }));
    ch.on('broadcast', { event: 'm' }, ({ payload: p }) => this.on.message(p.t, p.d, p.f)); ch.on('presence', { event: 'sync' }, () => { const s = ch.presenceState(); this.members = new Map(Object.entries(s).map(([k, v]) => [k, v.at(-1)])); this.on.members(this.members); });
    ch.subscribe(async (st) => { if (st === 'SUBSCRIBED') { await ch.track(this.info); this.live = true; this.on.status('open'); } else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') { this.live = false; this.on.status('failed'); } else if (st === 'CLOSED' && !this.shut) this.on.status('closed'); });
  }
  setInfo(i) { this.info = i; if (this.live) this.ch.track(i); }
  send(type, data) { if (this.live) this.ch.send({ type: 'broadcast', event: 'm', payload: { t: type, d: data, f: this.id } }); }
  close() { this.shut = true; if (this.sb) this.sb.removeAllChannels(); }
}

const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
export class Room {
  // on: { members, status, start, config, left }
  constructor(code, me, on) {
    this.code = code; this.id = Math.random().toString(36).slice(2, 10); this.on = on; this.joined = Date.now(); this.offset = 0; this.rtt = null; this.race = null; this.cfg = { laps: 5, ai: 0, level: 70, aggr: 50 }; this.status = 'connecting'; this.info = { ...me, joined: this.joined, racing: false };
    const T = new URLSearchParams(location.search).has('tabs') ? Tabs : Cloud; this.t = new T(code, this.id, this.info, { message: (t, d, f) => this.got(t, d, f), members: (m) => this.sync(m), status: (s) => { this.status = s; if (s === 'open') this.ping(); on.status?.(s); } }); this.pinger = setInterval(() => this.ping(), 3000);
  }
  get people() { return [...(this.t?.members || new Map())].filter(([, v]) => v).map(([id, v]) => ({ id, ...v })).sort((a, b) => a.joined - b.joined || (a.id < b.id ? -1 : 1)); }
  get host() { return this.people[0]?.id; }
  get isHost() { return this.host === this.id; }
  now() { return performance.now() / 1000 + this.offset; } // the host's clock, seconds
  ping() { if (!this.isHost && this.host) this.t.send('ping', { to: this.host, a: performance.now() / 1000 }); else this.offset = 0; }
  sync() { const h = this.host; if (h !== this.lastHost) { this.lastHost = h; this.rtt = null; if (h) this.ping(); if (this.isHost) this.t.send('cfg', this.cfg); } else if (this.isHost) this.t.send('cfg', this.cfg); if (this.race) { const ids = new Set(this.people.map((p) => p.id)); for (const c of this.race.cars) if (c.remote && !c.out && c.finish == null && !ids.has(c.owner)) { c.out = true; this.on.left?.(c); } } this.on.members?.(); }
  update(info) { Object.assign(this.info, info); this.t.setInfo({ ...this.info }); }
  setCfg(c) { Object.assign(this.cfg, c); if (this.isHost) this.t.send('cfg', this.cfg); }
  got(type, d, from) {
    if (type === 'ping' && d.to === this.id) this.t.send('pong', { to: from, a: d.a, h: performance.now() / 1000 });
    else if (type === 'pong' && d.to === this.id) { const n = performance.now() / 1000, rtt = n - d.a; if (this.rtt == null || rtt < this.rtt * 1.2) { this.rtt = Math.min(rtt, this.rtt ?? rtt); this.offset = d.h + rtt / 2 - n; } }
    else if (type === 'cfg' && from === this.host) { this.cfg = d; this.on.config?.(); } else if (type === 'start' && from === this.host) this.on.start?.(d); else if (type === 's') this.states(d, from);
  }
  // host: build the grid and tell everyone. Returns the same message the others receive.
  start(grid) { const d = { at: this.now() + 6, grid, laps: this.cfg.laps, hold: 0.6 + Math.random() * 2.2, seed: 1 + Math.floor(Math.random() * 9999) }; this.t.send('start', d); return d; }
  attach(race) { this.race = race; this.acc = 0; this.update({ racing: !!race }); }
  states(d, from) {
    const R = this.race; if (!R) return; for (const q of d.c) { const c = R.cars[q[0]]; if (!c || !c.remote || c.owner !== from || (c.net && d.t < c.net.t)) continue; const [, x, y, hd, u, r, steer, thr, brk, gear, rpm, prog, lap, best, fin, fl, comp, dmg, pit, lps] = q;
      c.net = { t: d.t, x, y, hd, u, r, pit }; Object.assign(c.car, { wantSteer: steer, thr, brk, gear, rpm, compound: comp, damage: dmg }); c.netProg = prog; c.lap = lap; c.best = best || null; c.aeroWant = !!(fl & 1); c.out = c.out || !!(fl & 2); c.penalty = 0; if (fin && c.finish == null) { c.finish = fin; c.laps = lps; R.flag = true; R.emit('finish', { c }); } c.inLane = !!(fl & 4); }
  }
  // every frame: send our own cars, and move everyone else's
  step(dt) {
    const R = this.race; if (!R) return; this.acc += dt; const now = this.now();
    if (this.acc > RATE) { this.acc = Math.min(this.acc - RATE, RATE); const out = []; R.cars.forEach((c, i) => { if (c.remote) return; const a = c.car; out.push([i, r2(a.x), r2(a.y), r3(a.hd), r2(a.u), r3(a.r), r3(a.steer), r2(a.thr), r2(a.brk), a.gear, Math.round(a.rpm), r2(c.prog), c.lap, c.best ? r3(c.best) : 0, c.finish ? r3(c.finish) : 0, (a.aeroOpen ? 1 : 0) | (c.out ? 2 : 0) | (a.inPit ? 4 : 0), a.compound, r2(a.damage), c.visit ? r2(c.visit.progress) : -2, c.laps || 0]); }); this.t.send('s', { t: r3(now), c: out }); }
    for (const c of R.cars) {
      if (!c.remote || !c.net) continue; const n = c.net, car = c.car, age = Math.max(0, Math.min(0.5, now - n.t)), h = n.hd + n.r * age * 0.5; // carry on along the last known path
      const lane = c.inLane ? R.lane : R.T; if (car.track !== lane) { car.track = lane; lane.locate(car.x, car.y, -1, car.loc); }
      const tx = n.x + Math.cos(h) * n.u * age, ty = n.y + Math.sin(h) * n.u * age, th = n.hd + n.r * age, k = 1 - Math.exp(-9 * dt), far = Math.hypot(tx - car.x, ty - car.y) > 12, w = far ? 1 : k, cx = car.x + Math.cos(car.hd) * car.u * dt * (far ? 0 : 1), cy = car.y + Math.sin(car.hd) * car.u * dt * (far ? 0 : 1);
      place(car, cx + (tx - cx) * w, cy + (ty - cy) * w, car.hd + Math.atan2(Math.sin(th - car.hd), Math.cos(th - car.hd)) * (far ? 1 : 1 - Math.exp(-12 * dt)), dt, n.u); car.steer += ((car.wantSteer || 0) - car.steer) * k; car.aero += ((c.aeroWant ? 1 : 0) - car.aero) * Math.min(1, dt * 5); c.prog = c.netProg + n.u * age; c.progress = n.pit;
    }
  }
  close() { clearInterval(this.pinger); this.t.close(); this.race = null; }
}
