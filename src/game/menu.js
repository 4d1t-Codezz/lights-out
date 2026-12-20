// Menu pages. Everything is a list you can walk with the arrow keys, the left stick or the D-pad: up and down move, left and right change a value.
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter((k) => k != null)); return e; };
export class Menu {
  constructor(pages) { this.pages = pages; this.dlg = document.getElementById('menu'); this.box = document.getElementById('page'); this.hint = document.getElementById('hint'); this.stack = []; this.last = {};
    this.dlg.addEventListener('cancel', (e) => { e.preventDefault(); this.back(); });
    this.dlg.addEventListener('keydown', (e) => { const d = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.key]; if (!d) return; if (e.target.tagName === 'INPUT' && (d === 'left' || d === 'right')) return; e.preventDefault(); this.nav(d); }); }
  get open() { return this.dlg.open; }
  get page() { return this.stack.at(-1); }
  show(name, { root = false } = {}) { if (root) this.stack = []; if (this.page !== name) this.stack.push(name); this.draw(); if (!this.dlg.open) this.dlg.showModal(); this.focus(); this.onShow?.(name); }
  close() { this.dlg.close(); this.stack = []; this.onShow?.(null); }
  back() { const p = this.pages[this.page]; if (p?.leave?.() === false) return; if (this.stack.length > 1) { this.stack.pop(); this.draw(); this.focus(); this.onShow?.(this.page); } else this.onRoot?.(); }
  draw() { // a page is { title, sub, rows: [...], side } or a function returning one
    const P = this.pages[this.page], p = P.make(), b = this.box; this.items = []; this.cols = 0; this.dlg.dataset.page = this.page; if (p.grid) return this.drawGrid(p); b.replaceChildren(el('h1', { textContent: p.title })); this.dlg.className = p.wide ? 'wide' : p.slim ? 'slim' : p.pop ? 'pop' : ''; if (p.sub) b.append(el('p', { className: 'sub', textContent: p.sub })); if (p.sideFirst) b.append(p.side);
    const list = el('div', { className: 'list' }); for (const r of p.rows) { const n = this.row(r); if (n) { if (r.code) n.dataset.code = r.code; if (r.pad != null) n.dataset.pad = r.pad; list.append(n); } } b.append(list); if (p.side && !p.sideFirst) b.append(p.side); this.hint.textContent = p.hint ?? (p.rows.some((r) => r?.values || r?.range) ? 'Left and right change a setting. Enter or A selects, Esc or B goes back.' : 'Enter or A selects, Esc or B goes back.');
  }
  drawGrid(p) { // cells in rows of p.grid.cols, with a live panel on top
    const g = el('div', { className: 'grid' }), b = this.box; g.style.setProperty('--cols', p.grid.cols); this.cols = p.grid.cols; this.dlg.className = 'full';
    for (const c of p.grid.cells) { const n = c.make(); if (c.on) n.classList.add('main'); n.onfocus = () => c.focus(); n.onmouseenter = () => n.focus({ preventScroll: true }); n.onclick = () => c.pick(); this.items.push(n); g.append(n); }
    b.replaceChildren(p.top, g); this.hint.textContent = p.hint;
  }
  row(r) {
    if (!r) return null; if (r.text) return el('p', { className: 'info', textContent: r.text }); if (r.node) return r.node;
    if (r.input) { const i = el('input', { value: r.value || '', maxLength: r.max || 16, placeholder: r.placeholder || '', spellcheck: false, autocomplete: 'off' }); i.oninput = () => r.input(i.value, i); i.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); r.enter?.(); } }; const l = el('label', { className: 'row' }, el('span', { textContent: r.label }), i); i._row = r; this.items.push(i); return l; }
    if (r.range) { const [lo, hi, by = 1] = r.range, b = el('button', { className: 'row opt slide', type: 'button' }), v = el('b'), fill = el('i'), bar = el('div', { className: 'bar' }, fill), paint = () => { const q = r.get(); v.textContent = r.show ? r.show(q) : q; fill.style.width = `${((q - lo) / (hi - lo)) * 100}%`; }, put = (q) => { r.set(Math.round(Math.min(hi, Math.max(lo, q)) / by) * by); paint(); };
      let held = 0, at = 0; b._step = (d) => { const now = performance.now(); held = now - at < 260 ? held + 1 : 0; at = now; put(r.get() + d * by * (held > 5 ? 5 : 1)); }; // faster when held down
      const drag = (e) => { const q = bar.getBoundingClientRect(); put(lo + ((e.clientX - q.left) / q.width) * (hi - lo)); }; bar.onpointerdown = (e) => { bar.setPointerCapture(e.pointerId); drag(e); bar.onpointermove = drag; }; bar.onpointerup = bar.onpointercancel = () => { bar.onpointermove = null; }; b.append(el('span', { textContent: r.label }), v, bar); paint(); this.items.push(b); return b; }
    if (r.values) { const b = el('button', { className: 'row opt', type: 'button' }), v = el('b'), paint = () => { const k = r.values.findIndex(([q]) => q === r.get()); v.textContent = r.values[Math.max(0, k)][1]; }; const step = (d) => { const n = r.values.length, k = r.values.findIndex(([q]) => q === r.get()), j = r.wrap === false ? Math.min(n - 1, Math.max(0, k + d)) : (k + d + n) % n; r.set(r.values[j][0]); paint(); r.after?.(); };
      const arrow = (d, t) => { const a = el('i', { textContent: t }); a.onclick = (e) => { e.stopPropagation(); step(d); }; return a; }; b.append(el('span', { textContent: r.label }), el('em', {}, arrow(-1, '‹'), v, arrow(1, '›'))); b.onclick = () => step(1); b._step = step; paint(); this.items.push(b); return b; }
    const b = el('button', { className: 'row go' + (r.main ? ' main' : ''), type: 'button', disabled: !!r.off }, el('span', { textContent: r.label }), r.note ? el('small', { textContent: r.note }) : null); b.onclick = () => r.go(); if (!r.off) this.items.push(b); b._key = r.label; return b;
  }
  refresh() { const i = this.items?.indexOf(document.activeElement), v = document.activeElement?.tagName === 'INPUT' ? [document.activeElement.selectionStart] : null; this.draw(); const t = this.items[Math.max(0, Math.min(i, this.items.length - 1))]; t?.focus({ preventScroll: true }); if (v && t?.setSelectionRange) t.setSelectionRange(v[0], v[0]); }
  focus() { const k = this.last[this.page], t = this.items.find((i) => i._key && i._key === k) || this.items.find((i) => i.classList.contains('main')) || this.items[0]; t?.focus(); }
  nav(d) {
    const i = this.items.indexOf(document.activeElement), n = this.items.length; if (!n) return d === 'back' && this.back();
    if (this.cols && d !== 'ok' && d !== 'back') { const c = this.cols, k = Math.max(0, i), x = k % c, y = (k - x) / c, t = d === 'left' ? y * c + ((x + c - 1) % c) : d === 'right' ? y * c + ((x + 1) % c) : (k + (d === 'up' ? n - c : c)) % n; this.items[t]?.focus(); this.onMove?.(); }
    else if (d === 'up' || d === 'down') { const t = this.items[(Math.max(i, d === 'up' ? 0 : -1) + (d === 'up' ? n - 1 : 1)) % n]; t.focus(); t.scrollIntoView({ block: 'nearest' }); this.last[this.page] = t._key; this.onMove?.(); } else if (d === 'left' || d === 'right') { const a = this.items[i]; if (a?._step) { a._step(d === 'left' ? -1 : 1); this.onMove?.(); } }
    else if (d === 'ok') { const a = this.items[i]; if (a?._row?.enter) a._row.enter(); else a?.click(); } else if (d === 'back') this.back();
  }
}
export { el };
