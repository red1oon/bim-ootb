// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// explain_ui.js - the screen of "Explain this figure": a click on a figure of the page opens a small panel (what the page's own arithmetic says produces it, from explain.js) and boxes the contributing figures on their pages.
// Implementing bim-compiler prompts/PDF_EDITING_BASICS.md F2 (F2.2 R5-R8) - Witness: W-EXPLAIN page cases (EX6). The words are explain.js's; the boxes are the reader's live boxes (R.map[cell].box, page points, y down), drawn in % of the page
//   exactly as edit_layer.js draws its own. Nothing is computed here. A figure no relation produces says so and draws nothing.
// attach(host) with host = { read(page) -> the reader result of that page, size(page), pageDiv(page), D() -> { RR, cellsOf, DM?, SD? }, marks() -> { tpl, rd } | null, layerPage() -> the page whose layer is mounted, said(text) }
// click(target) from the layer's hooks   show(page, cell)   close()   reset()
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.ExplainUI = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var host = null, panel = null, styled = false, cur = null;
  function log(s) { if (typeof console !== 'undefined') console.log(s); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function css() {
    if (styled) return; styled = true; var s = el('style');
    s.textContent = '#ex-panel{position:fixed;right:12px;bottom:12px;z-index:25;width:min(430px,94vw);max-height:60vh;overflow:auto;background:var(--panel,#fff);color:var(--ink,#1c2430);border:1px solid var(--accent,#1f6feb);border-radius:8px;box-shadow:0 6px 24px rgba(0,0,0,.28);padding:8px 10px 10px;font-size:13.5px;line-height:1.4}' +
      '#ex-panel[hidden]{display:none}#ex-panel .ex-t{font-weight:700;margin-right:24px}#ex-panel .ex-x{position:absolute;top:4px;right:6px;border:0;background:transparent;color:inherit;cursor:pointer;font-size:16px;min-height:0;padding:0 4px}' +
      '#ex-panel .ex-eq{margin:4px 0;font-weight:600;overflow-wrap:anywhere}#ex-panel table{border-collapse:collapse;margin:4px 0;width:100%}#ex-panel td{padding:1px 6px 1px 0;vertical-align:top}#ex-panel td.v{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}' +
      '#ex-panel .ex-res{margin-top:4px}#ex-panel .ex-res.good{color:var(--good,#1a7f37)}#ex-panel .ex-res.bad{color:var(--bad,#b42318);font-weight:600}#ex-panel .ex-none{color:var(--mute,#5c6776)}' +
      '.ex-hl{position:absolute;z-index:3;pointer-events:none;background:rgba(31,111,235,.20);outline:2px solid #1f6feb;border-radius:2px}.ex-hl.self{background:rgba(26,127,55,.16);outline-color:#1a7f37}';
    document.head.appendChild(s);
  }
  function place(e, b, W, H) { e.style.left = (b[0] / W * 100) + '%'; e.style.top = (b[1] / H * 100) + '%'; e.style.width = (Math.max(0.5, b[2] - b[0]) / W * 100) + '%'; e.style.height = (Math.max(0.5, b[3] - b[1]) / H * 100) + '%'; }
  function clearBoxes() { document.querySelectorAll('.ex-hl').forEach(function (x) { x.remove(); }); }
  function boxesFor(o) {   // the contributing figures' real boxes, from the live reader result of each page
    var want = [{ page: o.page, cell: o.cell, self: true }].concat(o.ok ? o.terms.map(function (t) { return { page: t.page, cell: t.cell }; }) : []), n = 0, out = [];
    if (!o.ok) want = [];
    want.forEach(function (w) {
      var R = host.read(w.page /*MUT-STALEBOX*/), m = R && R.map && R.map[w.cell], div = host.pageDiv(w.page), sz = host.size(w.page); if (!m || !div || !sz) return;
      var e = el('div', 'ex-hl' + (w.self ? ' self' : '')); e.dataset.page = w.page; e.dataset.cell = w.cell; e.dataset.box = m.box.join(','); place(e, m.box, sz[0], sz[1]); div.appendChild(e); n++; out.push({ page: w.page, cell: w.cell, box: m.box });
    });
    return out;
  }
  function ensure() {
    if (panel) return panel; css(); panel = el('div'); panel.id = 'ex-panel'; panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Explain this figure');
    document.body.appendChild(panel); return panel;
  }
  function draw(o) {
    var P = ensure(); P.innerHTML = ''; P.hidden = false; P.dataset.cell = o.cell; P.dataset.page = o.page; P.dataset.ok = String(!!o.ok);
    var x = el('button', 'ex-x', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.addEventListener('click', close); P.appendChild(x);
    P.appendChild(el('div', 'ex-t', 'Explain this figure'));
    if (!o.ok) { P.dataset.kind = 'none'; delete P.dataset.holds; P.appendChild(el('div', 'ex-none', o.words + ' (page ' + o.page + ', ' + o.cell + ')')); return; }
    P.dataset.kind = o.kind; P.dataset.holds = String(o.holds); P.dataset.source = o.source;
    P.appendChild(el('div', 'ex-eq', o.lines[0]));
    var tb = el('table'); o.terms.forEach(function (t) {
      var tr = el('tr'); tr.dataset.cell = t.cell; tr.dataset.page = t.page;
      var byCol = o.kind === 'PROD' || o.kind === 'ROW' || o.kind === 'ROWCELL';
      tr.appendChild(el('td', '', (t.k < 0 ? '− ' : '') + (o.source === 'marks' ? 'page ' + t.page + ', ' : '') + (byCol ? t.label : 'row ' + t.row + (t.label ? ' (' + t.label + ')' : ''))));
      tr.appendChild(el('td', 'v', t.text)); tb.appendChild(tr);
    }); P.appendChild(tb);
    P.appendChild(el('div', 'ex-res ' + (o.holds === true ? 'good' : o.holds === false ? 'bad' : ''), o.lines[o.lines.length - 1]));
  }
  function show(page, cell) {
    if (!host) return null; var R = host.read(page), D = host.D(), M = host.marks(), o;
    try { o = window.Explain.explain(D, R, page, cell, M ? { marks: M } : null); } catch (e) { o = { ok: false, none: true, cell: cell, page: page, words: window.Explain.NONE }; log('§EXPLAIN-ERROR page=' + page + ' cell=' + cell + ' ' + (e && e.message || e)); }
    clearBoxes(); draw(o); var b = boxesFor(o); cur = { o: o, boxes: b };
    log('§EXPLAIN-PANEL page=' + page + ' cell=' + cell + ' kind=' + (o.ok ? o.kind : 'none') + ' boxes=' + b.length + ' pages=' + b.map(function (x) { return x.page; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(',') + ' text="' + (o.ok ? o.lines.join(' | ') : o.words).replace(/"/g, "'") + '"');
    return o;
  }
  function click(t) {
    if (!host || !t || !t.cell || t.kind === 'image') return; var p = host.layerPage(), R = host.read(p); if (!R || !R.sheet[t.cell] || R.sheet[t.cell].t !== 'n') return;   // a figure only
    show(p, t.cell);
  }
  function close() { if (panel) panel.hidden = true; clearBoxes(); cur = null; }
  function reset() { close(); }
  function attach(h) {
    host = h;
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !e.defaultPrevented && panel && !panel.hidden) { var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return; e.preventDefault(); close(); log('§EXPLAIN-CLOSE via=escape'); } });
  }
  return { attach: attach, click: click, show: show, close: close, reset: reset, state: function () { return cur; } };
});
