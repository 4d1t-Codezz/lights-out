// Online rooms. Everyone simulates their own car and sends how it is moving 10 to 20 times a second (sync.js). The room's first player is the host: they
// set the race up and start it. The first player still racing also runs the AI cars. Messages go through Supabase Realtime, or between browser tabs when testing.
import { Clock, follow, pack, rateFor, unpack } from './sync.js';
import { PLACE } from '../world/places.js';
import { version } from '../../package.json';
const URL_ = import.meta.env.VITE_RT_URL, KEY = import.meta.env.VITE_RT_KEY, r3 = (v) => Math.round(v * 1000) / 1000, ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', tabs = () => new URLSearchParams(location.search).has('tabs');
export const onlineReady = () => !!(URL_ && KEY) || tabs(), VERSION = version, SEATS = 8;
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => ALPHA[b % ALPHA.length]).join('');
export const cleanCode = (s) => s.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);

// Both transports find out who is in the room before they announce this player: on.enter(members) returns what to announce. They offer send(type, data),
// members (id -> info), setInfo(info) and close(), and call on.message, on.members and on.status.
class Tabs { // same computer only
  constructor(code, id, on) {
    Object.assign(this, { id, on, info: null, members: new Map(), seen: new Map() }); const ch = (this.ch = new BroadcastChannel(`lights-out-3-${code}`));
    ch.onmessage = (e) => {
      const { type, from, data } = e.data; if (type === '~who') return this.hello(); if (type === '~bye') { this.members.delete(from); return this.told(); } if (type !== '~here') return on.message(type, data, from);
      this.seen.set(from, Date.now()); this.members.set(from, data); this.told();
    };
    ch.postMessage({ type: '~who', from: id }); this.timer = setInterval(() => { this.hello(); for (const [k, t] of this.seen) if (Date.now() - t > 8000) { this.seen.delete(k); this.members.delete(k); this.told(); } }, 2000);
    setTimeout(() => { if (!this.ch) return; this.info = on.enter(this.members); this.members.set(id, this.info); this.hello(); on.status('open'); this.told(); }, 250);
  }
  told() { if (this.info) this.on.members(); }
  hello() { if (this.info) this.ch.postMessage({ type: '~here', from: this.id, data: this.info }); }
  setInfo(i) { if (!this.info) return; this.info = i; this.members.set(this.id, i); this.hello(); this.on.members(); }
  send(type, data) { if (this.info) this.ch.postMessage({ type, from: this.id, data }); }
  close() { clearInterval(this.timer); this.ch?.postMessage({ type: '~bye', from: this.id }); this.ch?.close(); this.ch = null; this.info = null; }
}
class Cloud {
  constructor(code, id, on) { Object.assign(this, { id, info: null, on, members: new Map(), shut: false }); this.open(code).catch(() => on.status('failed')); }
  async open(code) {
    const { createClient } = await import('@supabase/supabase-js'); if (this.shut) return; this.sb = createClient(URL_, KEY, { auth: { persistSession: false, autoRefreshToken: false }, realtime: { params: { eventsPerSecond: 40 } } });
    const ch = (this.ch = this.sb.channel(`lo3-${code}`, { config: { broadcast: { self: false, ack: false }, presence: { key: this.id } } })); let heard; const first = new Promise((r) => { heard = r; });
    ch.on('broadcast', { event: 'm' }, ({ payload: p }) => { if (this.info) this.on.message(p.t, p.d, p.f); });
    ch.on('presence', { event: 'sync' }, () => { this.members = new Map(Object.entries(ch.presenceState()).map(([k, v]) => [k, v.at(-1)])); heard(); if (this.info) this.on.members(); });
    ch.subscribe(async (st) => {
      if (st === 'SUBSCRIBED') { if (!this.info) { await Promise.race([first, new Promise((r) => { setTimeout(r, 1800); })]); if (this.shut) return; this.info = this.on.enter(this.members); } await ch.track(this.info); this.live = true; this.on.status('open'); }
      else { this.live = false; if (!this.shut) this.on.status(st === 'CLOSED' ? 'closed' : 'failed'); }
    });
  }
  setInfo(i) { if (!this.info) return; this.info = i; if (this.live) this.ch.track(i); }
  send(type, data) { if (this.live) this.ch.send({ type: 'broadcast', event: 'm', payload: { t: type, d: data, f: this.id } }); }
  close() { this.shut = true; this.live = false; if (this.sb) this.sb.removeAllChannels(); }
}

// Reloading the page, or loading another circuit, brings a player back to the same room in the same seat. Kept for this browser tab only.
const SEAT = 'lights-out-room';
export function lastSeat() { try { const s = JSON.parse(sessionStorage.getItem(SEAT) || 'null'); sessionStorage.removeItem(SEAT); return s && Date.now() - s.at < 180000 ? s : null; } catch { return null; } }

const now_ = () => performance.now() / 1000, RESEND = 0.7;
export class Room {
  // on: { members, status, start, config, left, taken, event, move }. seat: from lastSeat(), when coming back
  constructor(code, me, on, seat = null) {
    this.code = code; this.id = seat?.id || Math.random().toString(36).slice(2, 10); this.on = on; this.clock = new Clock(); this.race = null; this.cfg = { laps: 5, ai: 0, level: 70, aggr: 50, contact: 1, power: 1, catchUp: 0, grid: 'random', ...seat?.cfg }; this.status = 'connecting'; this.count = 0; this.out = []; this.had = new Set(); this.gone = new Map();
    this.info = { ...me, ver: version, place: PLACE.id, moves: seat?.moves || 0, joined: seat?.joined || 0, pts: seat?.pts || 0, wins: seat?.wins || 0, racing: 0, left: 0, done: 0 }; // racing, left and done hold the number of the race
    this.t = new (tabs() ? Tabs : Cloud)(code, this.id, { enter: (m) => this.enter(m), message: (t, d, f) => this.got(t, d, f), members: () => this.sync(), status: (s) => { this.status = s; if (s === 'open') this.pings(); on.status?.(s); } }); this.pinger = setInterval(() => this.ping(), 2000);
    this.bye = () => { this.keep(); this.t.close(); }; addEventListener('pagehide', this.bye);
  }
  enter(m) { // take the next number, so the order never depends on anybody's computer clock
    const others = [...m].filter(([id, v]) => v && id !== this.id).map(([, v]) => v); if (!this.info.joined) this.info.joined = 1 + Math.max(0, ...others.map((p) => p.joined || 0)); this.came = others.length > 0; return { ...this.info };
  }
  get people() { const m = new Map(this.t?.members || []); if (this.info.joined && this.status !== 'connecting') m.set(this.id, this.info); return [...m].filter(([, v]) => v).map(([id, v]) => ({ id, ...v })).sort((a, b) => a.joined - b.joined || (a.id < b.id ? -1 : 1)); }
  get host() { return this.people[0]?.id; }
  get isHost() { return this.host === this.id; }
  get rtt() { return this.isHost ? 0 : this.clock.rtt; }
  get old() { const v = this.people.map((p) => p.ver || ''); return v.some((q) => q !== v[0]); } // not everybody has the same version
  now() { return now_() + this.clock.offset; } // the host's clock, seconds
  ping() { if (!this.isHost && this.host) this.t.send('ping', { to: this.host, a: now_() }); }
  pings() { for (let k = 0; k < 5; k++) setTimeout(() => this.ping(), k * 180); } // a quick burst, to get the clock right before the first race
  sync() {
    const P = this.people, h = P[0]?.id, moved = h !== this.lastHost; if (moved) { this.lastHost = h; this.clock.reset(); if (h) this.pings(); } if (this.isHost) this.t.send('cfg', this.cfg);
    if (P.length > 1 && !this.race && !this.moving) { // the room is at the circuit of whoever moved it last, or else the host's
      const top = P.reduce((a, p) => ((p.moves || 0) > (a.moves || 0) ? p : a)), newer = (top.moves || 0) > this.info.moves; if ((newer || (!top.moves && !this.isHost)) && top.place && top.place !== PLACE.id) return this.goes(top.place, top.moves || 0); if (newer) return this.update({ moves: top.moves });
    }
    const on = P.find((p) => p.racing && p.racing !== this.info.racing); if (on && !this.race && on.racing !== this.begun && on.racing !== this.asked) { this.asked = on.racing; this.t.send('again', { to: on.id, g: on.racing }); } // a race began without us hearing of it
    this.on.members?.();
  }
  goes(place, moves) { this.moving = true; this.info.moves = moves; this.info.place = place; this.on.move?.(place); }
  move(place) { const m = this.people.reduce((a, p) => Math.max(a, p.moves || 0), 0) + 1; for (const ms of [0, 250]) setTimeout(() => this.t.send('move', { place, moves: m }), ms); this.moving = true; setTimeout(() => this.goes(place, m), 500); } // host: everyone to another circuit
  keep() { if (this.info.joined && !this.quit) try { sessionStorage.setItem(SEAT, JSON.stringify({ at: Date.now(), code: this.code, id: this.id, joined: this.info.joined, moves: this.info.moves, pts: this.info.pts, wins: this.info.wins, cfg: this.cfg })); } catch { /* private mode */ } }
  // who has left the race: gone from the room, back in its menu, or never got here. Their car retires, and the first player still racing takes over the AI cars
  missing(R, dt) {
    const P = this.people; if (!P.length) return; const here = new Map(P.map((p) => [p.id, p])), drives = P.find((p) => p.racing === this.seed)?.id; let took = false;
    for (const id of new Set(R.cars.map((c) => c.owner))) {
      if (!id || id === this.id) continue; const p = here.get(id), g = this.gone.get(id) || { t: 0, quiet: 0 }; this.gone.set(id, g); if (p?.racing === this.seed) g.was = true; if (R.state === 'race') g.quiet += dt; const left = p?.left === this.seed || (p && g.was && p.racing !== this.seed); g.t = !p || left ? g.t + dt : 0; g.left = left;
    }
    for (const c of R.cars) {
      if (!c.owner || c.owner === this.id) continue; const g = this.gone.get(c.owner), slow = !g.was && R.t > 20; if (R.state === 'race' && !c.net) c.ghosted = 0.2; // still loading: drive through them
      if (c.bot) { if (c.out || c.finish != null) continue; const to = drives === c.owner ? (g.quiet > 4 ? this.id : null) : drives; if (to && (g.t > (g.left ? 0.1 : 1) || g.quiet > 4)) { c.owner = to; if (to === this.id) { R.adopt(c); took = true; } } }
      else if (!c.dropped && (g.left || g.t > 6 || slow)) { const over = c.finish != null; c.out = c.dropped = true; if (!over) this.on.left?.(c); }
    }
    if (took) this.on.taken?.();
  }
  update(info) { Object.assign(this.info, info); this.t.setInfo({ ...this.info }); }
  setCfg(c) { Object.assign(this.cfg, c); if (this.isHost) this.t.send('cfg', this.cfg); }
  got(type, d, from) {
    if (type === 'ping') { if (d.to === this.id) this.t.send('pong', { to: from, a: d.a, h: this.now() }); } else if (type === 'pong') { if (d.to === this.id) this.clock.reply(d.a, d.h, now_()); }
    else if (type === 's') this.states(d, from); else if (type === 'e') this.heard(d, from);
    else if (type === 'again') { if (d.to === this.id && this.sent?.seed === d.g && this.now() - this.sent.at < 25) this.t.send('start', this.sent); }
    else if (type === 'start') { if (d.seed !== this.begun) { this.begun = d.seed; this.sent = d; this.on.start?.(d); } }
    else if (from !== this.host) return; else if (type === 'cfg') { Object.assign(this.cfg, d); this.on.config?.(); } else if (type === 'move') { if (d.moves > this.info.moves && !this.moving) this.goes(d.place, d.moves); }
  }
  // host: tell everyone the grid, more than once in case a message is lost. Returns the same message the others receive.
  start(grid, wet) { const G = this.cfg, d = { at: this.now() + 7, grid, wet: wet ? 1 : 0, laps: G.laps, contact: G.contact, power: G.power, catchUp: G.catchUp, hold: 0.6 + Math.random() * 2.2, seed: 1 + Math.floor(Math.random() * 1e6) }; this.begun = d.seed; this.sent = d; for (const ms of [0, 600, 1500, 3000]) setTimeout(() => { if (this.begun === d.seed) this.t.send('start', d); }, ms); return d; }
  attach(race, seed = 0) { if (!race && !this.race) return; const was = this.seed; this.race = race; this.seed = seed; this.acc = 0; this.out = []; this.gone.clear(); this.update(race ? { racing: seed, done: 0, left: 0 } : { racing: 0, left: was }); }
  done() { if (!this.info.done) this.update({ done: this.seed }); }
  score(points, win) { this.update({ pts: this.info.pts + points, wins: this.info.wins + (win ? 1 : 0) }); }
  // one-off news: a message, a power-up. It rides along with the car updates for a moment, so one lost update doesn't lose it, and nobody handles it twice
  tell(d) { const e = { ...d, n: ++this.count }; if (this.race) this.out.push([now_(), e]); else for (const ms of [0, 300]) setTimeout(() => this.t.send('e', [e]), ms); }
  heard(list, from) { for (const e of list) { const k = `${from} ${e.n}`; if (this.had.has(k)) continue; this.had.add(k); if (this.had.size > 400) this.had.delete(this.had.values().next().value); this.on.event?.(e, from); } }
  states(d, from) {
    const R = this.race; if (!R || d.g !== this.seed) return; const g = this.gone.get(from); if (g) g.quiet = 0; if (d.e) this.heard(d.e, from);
    for (const q of d.c) {
      const c = R.cars[q[0]]; if (!c) continue; if (c.bot && c.owner !== from && this.rank(from) < this.rank(c.owner)) { c.owner = from; if (!c.remote) R.hand(c); } /* it had only gone quiet, and is back */
      if (!c.remote || c.owner !== from) continue; if (c.dropped && !(q[17] & 2) && !g?.left) { c.out = c.dropped = false; c.outT = 0; } if (unpack(c, q, d.t)) { const first = !R.flag; R.flag = true; if (first) R.emit('flag', { c }); R.emit('finish', { c }); }
    }
  }
  rank(id) { const k = this.people.findIndex((p) => p.id === id); return k < 0 ? 99 : k; }
  // every frame: send our own cars, and move everyone else's
  step(dt) {
    this.clock.step(dt); const R = this.race; if (!R) return; this.missing(R, dt); this.acc += dt; const now = this.now(), every = 1 / rateFor(this.people.length);
    if (this.acc > every) { this.acc = Math.min(this.acc - every, every); const list = [], m = { t: r3(now), g: this.seed, c: list }; R.cars.forEach((c, i) => { if (!c.remote) list.push(pack(c, i)); }); this.out = this.out.filter(([t]) => now_() - t < RESEND); if (this.out.length) m.e = this.out.map(([, e]) => e); this.t.send('s', m); }
    for (const c of R.cars) if (c.remote) follow(c, now, dt, R.T, R.lane);
  }
  close() { this.quit = true; clearInterval(this.pinger); removeEventListener('pagehide', this.bye); this.t.close(); this.race = null; }
}
