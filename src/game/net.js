// Online rooms. Everyone simulates their own car and sends how it is moving 10 to 20 times a second (sync.js); the room's first player is the host,
// sets the race up, starts it, and also runs the AI cars. Messages go through Supabase Realtime, or between browser tabs when testing.
import { Clock, follow, pack, rateFor, unpack } from './sync.js';
import { PLACE } from '../world/places.js';
const URL_ = import.meta.env.VITE_RT_URL, KEY = import.meta.env.VITE_RT_KEY, r3 = (v) => Math.round(v * 1000) / 1000, ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const onlineReady = () => !!(URL_ && KEY) || new URLSearchParams(location.search).has('tabs');
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => ALPHA[b % ALPHA.length]).join('');
export const cleanCode = (s) => s.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);

// Both transports offer: send(type, data), members (id -> info), setInfo(info), close(), and call onMessage, onMembers and onStatus.
class Tabs { // same computer only
  constructor(code, id, info, on) { Object.assign(this, { id, info, on, members: new Map([[id, info]]), seen: new Map() }); this.ch = new BroadcastChannel(`lights-out-2-${PLACE.id}-${code}`); this.ch.onmessage = (e) => { const { type, from, data } = e.data; if (type === '~here') { const fresh = !this.members.has(from); this.members.set(from, data); this.seen.set(from, Date.now()); if (fresh) this.hello(); on.members(this.members); } else if (type === '~bye') { this.members.delete(from); on.members(this.members); } else on.message(type, data, from); }; this.timer = setInterval(() => { this.hello(); for (const [k, t] of this.seen) if (Date.now() - t > 8000) { this.seen.delete(k); this.members.delete(k); on.members(this.members); } }, 2000); this.hello(); setTimeout(() => { on.status('open'); on.members(this.members); }, 50); }
  hello() { this.ch.postMessage({ type: '~here', from: this.id, data: this.info }); }
  setInfo(i) { this.info = i; this.members.set(this.id, i); this.hello(); this.on.members(this.members); }
  send(type, data) { this.ch.postMessage({ type, from: this.id, data }); }
  close() { clearInterval(this.timer); this.ch.postMessage({ type: '~bye', from: this.id }); this.ch.close(); }
}
class Cloud {
  constructor(code, id, info, on) { Object.assign(this, { id, info, on, members: new Map(), shut: false }); this.open(code).catch(() => on.status('failed')); }
  async open(code) {
    const { createClient } = await import('@supabase/supabase-js'); if (this.shut) return; this.sb = createClient(URL_, KEY, { auth: { persistSession: false, autoRefreshToken: false }, realtime: { params: { eventsPerSecond: 40 } } });
    const ch = (this.ch = this.sb.channel(`lo2-${PLACE.id}-${code}`, { config: { broadcast: { self: false, ack: false }, presence: { key: this.id } } }));
    ch.on('broadcast', { event: 'm' }, ({ payload: p }) => this.on.message(p.t, p.d, p.f)); ch.on('presence', { event: 'sync' }, () => { const s = ch.presenceState(); this.members = new Map(Object.entries(s).map(([k, v]) => [k, v.at(-1)])); this.on.members(this.members); });
    ch.subscribe(async (st) => { if (st === 'SUBSCRIBED') { await ch.track(this.info); this.live = true; this.on.status('open'); } else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') { this.live = false; this.on.status('failed'); } else if (st === 'CLOSED' && !this.shut) this.on.status('closed'); });
  }
  setInfo(i) { this.info = i; if (this.live) this.ch.track(i); }
  send(type, data) { if (this.live) this.ch.send({ type: 'broadcast', event: 'm', payload: { t: type, d: data, f: this.id } }); }
  close() { this.shut = true; if (this.sb) this.sb.removeAllChannels(); }
}

const now_ = () => performance.now() / 1000;
export class Room {
  // on: { members, status, start, config, left, taken }
  constructor(code, me, on) {
    this.code = code; this.id = Math.random().toString(36).slice(2, 10); this.on = on; this.joined = Date.now(); this.clock = new Clock(); this.race = null; this.cfg = { laps: 5, ai: 0, level: 70, aggr: 50, contact: 1 }; this.status = 'connecting'; this.info = { ...me, joined: this.joined, racing: false };
    const T = new URLSearchParams(location.search).has('tabs') ? Tabs : Cloud; this.t = new T(code, this.id, this.info, { message: (t, d, f) => this.got(t, d, f), members: (m) => this.sync(m), status: (s) => { this.status = s; if (s === 'open') this.pings(); on.status?.(s); } }); this.pinger = setInterval(() => this.ping(), 2000);
  }
  get people() { return [...(this.t?.members || new Map())].filter(([, v]) => v).map(([id, v]) => ({ id, ...v })).sort((a, b) => a.joined - b.joined || (a.id < b.id ? -1 : 1)); }
  get host() { return this.people[0]?.id; }
  get isHost() { return this.host === this.id; }
  get rtt() { return this.isHost ? 0 : this.clock.rtt; }
  now() { return now_() + this.clock.offset; } // the host's clock, seconds
  ping() { if (!this.isHost && this.host) this.t.send('ping', { to: this.host, a: now_() }); }
  pings() { for (let k = 0; k < 5; k++) setTimeout(() => this.ping(), k * 180); } // a quick burst, to get the clock right before the first race
  sync() {
    const h = this.host, moved = h !== this.lastHost; if (moved) { this.lastHost = h; this.clock.reset(); if (h) this.pings(); } if (this.isHost) this.t.send('cfg', this.cfg);
    this.on.members?.();
  }
  missing(R, dt) { // players who dropped out: a short gap is forgiven, then the next host drives the AI cars and the player's own car retires
    const ids = new Set(this.people.map((p) => p.id)), h = this.host; this.gone ||= new Map(); if (!ids.size) return; let took = false;
    for (const c of R.cars) { if (c.out || c.finish != null || !c.owner || c.owner === this.id) continue; if (ids.has(c.owner)) { this.gone.delete(c.owner); continue; } if (!this.gone.has(c.owner)) this.gone.set(c.owner, 0); const t = this.gone.get(c.owner); if (c.bot && h && t > 1) { c.owner = h; if (this.isHost) { R.adopt(c); took = true; } } else if (!c.bot && t > 6) { c.out = true; this.on.left?.(c); } }
    for (const [k, t] of this.gone) this.gone.set(k, t + dt); if (took) this.on.taken?.();
  }
  update(info) { Object.assign(this.info, info); this.t.setInfo({ ...this.info }); }
  setCfg(c) { Object.assign(this.cfg, c); if (this.isHost) this.t.send('cfg', this.cfg); }
  got(type, d, from) {
    if (type === 'ping' && d.to === this.id) this.t.send('pong', { to: from, a: d.a, h: this.now() });
    else if (type === 'pong' && d.to === this.id) this.clock.reply(d.a, d.h, now_());
    else if (type === 'cfg' && from === this.host) { Object.assign(this.cfg, d); this.on.config?.(); } else if (type === 'start' && from === this.host) { if (d.seed !== this.begun) { this.begun = d.seed; this.on.start?.(d); } } else if (type === 's') this.states(d, from);
  }
  // host: build the grid and tell everyone, more than once in case a message is lost. Returns the same message the others receive.
  start(grid) { const d = { at: this.now() + 7, grid, laps: this.cfg.laps, contact: this.cfg.contact, hold: 0.6 + Math.random() * 2.2, seed: 1 + Math.floor(Math.random() * 1e6) }; this.begun = d.seed; for (const ms of [0, 600, 1500, 3000]) setTimeout(() => this.t.send('start', d), ms); return d; }
  attach(race) { this.race = race; this.acc = 0; this.update({ racing: !!race }); }
  states(d, from) { const R = this.race; if (!R) return; for (const q of d.c) { const c = R.cars[q[0]]; if (c?.remote && c.owner === from && unpack(c, q, d.t)) { R.flag = true; R.emit('finish', { c }); } } }
  // every frame: send our own cars, and move everyone else's
  step(dt) {
    this.clock.step(dt); const R = this.race; if (!R) return; this.missing(R, dt); this.acc += dt; const now = this.now(), every = 1 / rateFor(this.people.length);
    if (this.acc > every) { this.acc = Math.min(this.acc - every, every); const out = []; R.cars.forEach((c, i) => { if (!c.remote) out.push(pack(c, i)); }); this.t.send('s', { t: r3(now), c: out }); }
    for (const c of R.cars) if (c.remote) follow(c, now, dt, R.T, R.lane);
  }
  close() { clearInterval(this.pinger); this.t.close(); this.race = null; }
}
