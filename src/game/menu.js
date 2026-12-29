// Menu pages. Everything is a list you can walk with the arrow keys, the left stick or the D-pad: up and down move, left and right change a value.
import { step as across, walk } from './grid.js';
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter((k) => k != null)); return e; };
const CHEVRON = '<svg viewBox="0 0 12 20" aria-hidden="true"><path d="M10 2 2 10l8 8"/></svg>';
const isSwitch = (values) => values.length === 2 && values.every(([, name]) => name === 'On' || name === 'Off');
export class Menu {
  constructor(pages) { this.pages = pages; this.dlg = document.getElementById('menu'); this.box = document.getElementById('page'); this.hint = document.getElementById('hint'); this.beside = el('aside'); /* tiles next to the page, or under it in a narrow window */ this.hint.before(this.beside); this.dlg.addEventListener('pointermove', (e) => this.lit(e)); this.stack = []; this.last = {}; this.mark = el('i', { className: 'cursor' }); /* the drop of light that glides to whatever is selected */ this.dlg.addEventListener('focusin', (e) => this.point(e.target)); addEventListener('resize', () => this.point(document.activeElement));
    this.dlg.addEventListener('cancel', (e) => { e.preventDefault(); this.back(); });
    this.dlg.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) this.back(); return; } /* the browser closes a dialog outright on a second Esc in a row, without asking */ const typing = e.target.tagName === 'INPUT', d = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.key] || (!typing && this.tabs && { q: 'prev', e: 'next' }[e.key.toLowerCase()]); if (!d || e.metaKey || e.ctrlKey) return; if (typing && (d === 'left' || d === 'right')) return; e.preventDefault(); this.nav(d); }); }
  point(item) {
    if (!this.items?.includes(item)) return; const m = this.mark, t = item.tagName === 'INPUT' ? item.closest('.row') : item, host = t.closest('.circuitList, .grid, aside') || this.box, a = t.getBoundingClientRect(), b = host.getBoundingClientRect(), same = m.parentNode === host && a.width > 0; // it only glides within one list
    if (!same) { m.style.transition = 'none'; host.prepend(m); } m.className = 'cursor' + (t.matches('.row.main, .tile') ? ' none' : ''); Object.assign(m.style, { width: `${a.width}px`, height: `${a.height}px`, borderRadius: getComputedStyle(t).borderRadius, transform: `translate(${a.left - b.left + host.scrollLeft}px, ${a.top - b.top + host.scrollTop}px)` }); if (!same) { m.offsetWidth; m.style.transition = ''; }
  }
  // Glass lights up from within where the pointer is.
  lit(e) { const t = e.target.closest?.('.row, .card, .seat, .circuitRow'); if (!t) return; const r = t.getBoundingClientRect(); t.style.setProperty('--x', `${e.clientX - r.left}px`); t.style.setProperty('--y', `${e.clientY - r.top}px`); }
  get open() { return this.dlg.open; }
  get page() { return this.stack.at(-1); }
  show(name, { root = false } = {}) { const at = document.activeElement?._key; if (this.page && at && this.dlg.open) this.last[this.page] = at; /* coming back lands on the same item */ if (root) this.stack = []; if (this.page !== name) this.stack.push(name); this.draw(); if (!this.dlg.open) this.dlg.showModal(); this.focus(); this.onShow?.(name); }
  close() { this.dlg.close(); this.stack = []; this.onShow?.(null); }
  back() { const p = this.pages[this.page]; if (p?.leave?.() === false) return; if (this.stack.length > 1) { this.stack.pop(); this.draw(); this.focus(); this.onShow?.(this.page); } else this.onRoot?.(); }
  draw() { // a page is { title, sub, rows: [...], side } or a function returning one
    const P = this.pages[this.page], p = P.make(), b = this.box; this.items = []; this.lines = []; this.cols = 0; this.tabs = p.tabs || null; this.pageHint = ''; this.beside.replaceChildren(); this.dlg.dataset.page = this.page; this.move = null; this.dlg.toggleAttribute('data-glass', !p.grid && !p.globe); if (p.grid) return this.drawGrid(p); if (p.globe) return this.drawGlobe(p.globe); b.replaceChildren(...[this.backButton(), el('h1', { textContent: p.title })].filter(Boolean)); this.dlg.className = p.wide ? 'wide' : p.slim ? 'slim' : p.pop ? 'pop' : ''; if (p.sub) b.append(el('p', { className: 'sub', textContent: p.sub })); if (p.tabs) b.append(this.tabBar(p.tabs)); if (p.sideFirst) b.append(p.side);
    const list = el('div', { className: 'list' }); for (const r of p.rows) { const from = this.items.length, n = this.row(r); for (let i = from, w = r?.beside ? 1 : r?.cards ? r.cols || r.cards.length : 1; i < this.items.length; i += w) this.lines.push(this.items.slice(i, i + w).map((_, k) => i + k)); if (n && (r.beside || n.matches('.tile'))) { this.beside.append(...(r.beside ? n.children : [n])); } else if (n) { if (r.code) n.dataset.code = r.code; if (r.pad != null) n.dataset.pad = r.pad; list.append(n); } } b.append(list); if (p.side && !p.sideFirst) b.append(p.side); this.pageHint = this.hint.textContent = p.hint ?? (p.tabs ? 'Q and E, or LB and RB, change page. ' : '') + (p.rows.some((r) => r?.values || r?.range) ? 'Left and right change a setting. ' : '') + (this.stack.length > 1 ? 'Enter or A selects, Esc or B goes back.' : 'Enter or A selects.');
  }
  backButton() { if (this.stack.length < 2) return null; const b = el('button', { className: 'back', type: 'button', tabIndex: -1, innerHTML: CHEVRON }); b.setAttribute('aria-label', 'Back'); b.onclick = () => this.back(); return b; } // for the mouse; keys and pads have their own
  tabBar({ list, on, pick }) { const bar = el('div', { className: 'tabs' }); for (const [id, label] of list) { const b = el('button', { type: 'button', textContent: label, tabIndex: -1, className: id === on ? 'on' : '' }); b.setAttribute('aria-pressed', id === on); b.onclick = () => { pick(id); this.draw(); this.focus(); }; bar.append(b); } return bar; }
  drawGrid(p) { // cells in rows of p.grid.cols, with a live panel on top
    const g = el('div', { className: 'grid' }), b = this.box; g.style.setProperty('--cols', p.grid.cols); this.cols = p.grid.cols; this.dlg.className = 'full';
    for (const c of p.grid.cells) { const n = c.make(); if (c.on) n.classList.add('main'); n.onfocus = () => c.focus(); n.onmouseenter = () => n.focus({ preventScroll: true }); n.onclick = () => c.pick(); this.items.push(n); g.append(n); }
    const top = el('div', { className: 'gridTop' }, this.backButton(), p.top); top.dataset.glass = g.dataset.glass = ''; b.replaceChildren(top, g); this.hint.textContent = p.hint;
  }
  drawGlobe(g) { // a page that lays itself out; see circuits.js
    this.dlg.className = 'full'; this.globe = g; this.items = g.items; this.tabs = g.tabs; this.move = g.move; g.put(this.tabBar(g.tabs), this.backButton()); this.box.replaceChildren(g.node); this.hint.textContent = g.hint;
  }
  row(r) {
    if (!r) return null; if (r.head) return el('h2', { textContent: r.head }); if (r.cards) { const g = el('div', { className: 'cards' }); g.style.setProperty('--cols', r.cols || r.cards.length); g.append(...r.cards.map((c) => this.card(c))); return g; } const n = this.plain(r), t = this.items.at(-1); if (r.label && t && (n === t || n?.contains?.(t))) { t._key = r.label; if (r.tip) { t.addEventListener('focus', () => { this.hint.textContent = r.tip; }); t.addEventListener('blur', () => { this.hint.textContent = this.pageHint; }); } } return n;
  }
  card(c) { if (c.tile) { const b = el('button', { type: 'button', className: `card tile ${c.kind}` }, ...c.tile); b.dataset.glass = ''; b.setAttribute('aria-label', `${c.label}, ${c.note}`); if (c.color) b.style.setProperty('--team', c.color); b.onclick = () => c.go(); b._key = c.label; this.items.push(b); return b; }
    const b = el('button', { type: 'button', className: 'card' + (c.main ? ' main' : '') + (c.small ? ' small' : '') }, c.shape || null, el('b', { textContent: c.label }), c.note ? el('span', { textContent: c.note }) : null); if (c.color) { b.classList.add('team'); b.style.setProperty('--team', c.color); } b.onclick = () => c.go(); b._key = c.label; this.items.push(b); return b; }
  plain(r) {
    if (r.text) return el('p', { className: 'info', textContent: r.text }); if (r.node) return r.node;
    if (r.input) { const i = el('input', { value: r.value || '', maxLength: r.max || 16, placeholder: r.placeholder || '', spellcheck: false, autocomplete: 'off' }); i.oninput = () => r.input(i.value, i); i.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); r.enter?.(); } }; const l = el('label', { className: 'row' }, el('span', { textContent: r.label }), i); i._row = r; this.items.push(i); return l; }
    if (r.range) { const [lo, hi, by = 1] = r.range, b = el('button', { className: 'row opt slide', type: 'button' }), v = el('b'), fill = el('i'), bar = el('div', { className: 'bar' }, fill), paint = () => { const q = r.get(); v.textContent = r.show ? r.show(q) : q; fill.style.width = `${((q - lo) / (hi - lo)) * 100}%`; }, put = (q) => { r.set(Math.round(Math.min(hi, Math.max(lo, q)) / by) * by); paint(); };
      let held = 0, at = 0; b._step = (d) => { const now = performance.now(); held = now - at < 260 ? held + 1 : 0; at = now; put(r.get() + d * by * (held > 5 ? 5 : 1)); }; // faster when held down
      const drag = (e) => { const q = bar.getBoundingClientRect(); put(lo + ((e.clientX - q.left) / q.width) * (hi - lo)); }; bar.onpointerdown = (e) => { bar.setPointerCapture(e.pointerId); drag(e); bar.onpointermove = drag; }; bar.onpointerup = bar.onpointercancel = () => { bar.onpointermove = null; }; b.append(el('span', { textContent: r.label }), v, bar); paint(); this.items.push(b); return b; }
    if (r.values && isSwitch(r.values)) {
      const b = el('button', { className: 'row opt', type: 'button' }, el('span', { textContent: r.label }), el('i', { className: 'switch' })), named = (name) => r.values.find(([, n]) => n === name)[0], paint = () => b.setAttribute('aria-checked', r.get() === named('On')), flip = (on) => { r.set(named(on ? 'On' : 'Off')); paint(); r.after?.(); };
      b.setAttribute('role', 'switch'); b._step = b.onclick = () => flip(r.get() !== named('On')); paint(); this.items.push(b); return b;
    }
    if (r.values) { const b = el('button', { className: 'row opt', type: 'button' }), v = el('b'), paint = () => { const k = r.values.findIndex(([q]) => q === r.get()); v.textContent = r.values[Math.max(0, k)][1]; }; const step = (d) => { const n = r.values.length, k = r.values.findIndex(([q]) => q === r.get()), j = r.wrap === false ? Math.min(n - 1, Math.max(0, k + d)) : (k + d + n) % n; r.set(r.values[j][0]); paint(); r.after?.(); };
      const arrow = (d, t) => { const a = el('i', { textContent: t }); a.onclick = (e) => { e.stopPropagation(); step(d); }; return a; }; b.append(el('span', { textContent: r.label }), el('em', {}, arrow(-1, '‹'), v, arrow(1, '›'))); b.onclick = () => step(1); b._step = step; paint(); this.items.push(b); return b; }
    const b = el('button', { className: 'row go' + (r.main ? ' main' : ''), type: 'button', disabled: !!r.off }, el('span', { textContent: r.label }), r.note ? el('small', { textContent: r.note }) : null); b.onclick = () => r.go(); if (!r.off) this.items.push(b); b._key = r.label; return b;
  }
  refresh() { const i = this.items?.indexOf(document.activeElement), v = document.activeElement?.tagName === 'INPUT' ? [document.activeElement.selectionStart] : null; this.draw(); const t = this.items[Math.max(0, Math.min(i, this.items.length - 1))]; t?.focus({ preventScroll: true }); if (v && t?.setSelectionRange) t.setSelectionRange(v[0], v[0]); }
  focus() { const k = this.last[this.page], t = (this.move && this.globe.start()) || this.items.find((i) => i._key && i._key === k) || this.items.find((i) => i.classList.contains('main')) || this.items[0]; t?.focus(); }
  // Right from the end of a line leads to the tiles beside the page, left from a tile back to the page.
  across(d, i) {
    const tile = this.beside.querySelector('button'), here = this.items[i]; if (!tile || !here || getComputedStyle(this.beside).position !== 'fixed') return null; const line = this.lines.find((l) => l.includes(i));
    if (this.beside.contains(here)) return d === 'left' || d === 'right' ? this.items.find((t) => t._key === this.from && !this.beside.contains(t)) || this.items[0] : null;
    if (d !== 'right' || here._step || line.at(-1) !== i) return null; this.from = here._key; return tile;
  }
  nav(d) {
    const i = this.items.indexOf(document.activeElement), n = this.items.length; if (!n) return d === 'back' && this.back(); const over = this.across(d, i); if (over) { over.focus(); this.onMove?.(); return; }
    if (this.move && ['up', 'down', 'left', 'right'].includes(d)) { const t = this.items[this.move(d, i)]; t.focus({ preventScroll: true }); t.scrollIntoView({ block: 'nearest' }); this.onMove?.(); }
    else if (this.cols && d !== 'ok' && d !== 'back') { this.items[across(d, Math.max(0, i), n, this.cols)].focus(); this.onMove?.(); }
    else if (d === 'prev' || d === 'next') { if (!this.tabs) return; const { list, on, pick } = this.tabs, k = list.findIndex(([id]) => id === on); pick(list[(k + (d === 'next' ? 1 : list.length - 1)) % list.length][0]); this.draw(); this.focus(); this.onMove?.(); }
    else if (d === 'up' || d === 'down' || ((d === 'left' || d === 'right') && i >= 0 && walk(d, i, this.lines) != null)) { const t = this.items[i < 0 ? 0 : walk(d, i, this.lines)]; t.focus(); t.scrollIntoView({ block: 'nearest' }); this.last[this.page] = t._key; this.onMove?.(); } else if (d === 'left' || d === 'right') { const a = this.items[i]; if (a?._step) { a._step(d === 'left' ? -1 : 1); this.onMove?.(); } }
    else if (d === 'ok') { const a = this.items[i]; if (a?._row?.enter) a._row.enter(); else a?.click(); } else if (d === 'back') this.back();
  }
}
export { el };
