// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE - grid.js: the VIRTUAL grid of the /xls page (bim-compiler prompts/XLS_LOCAL_EDITOR.md §X6.2 R3). Own tiny code, no library. Only the rows and columns in view exist as DOM nodes (a screenful, ~600 nodes);
//   the scroller's inner box has the full size so the scroll bar is true. The data comes from a provider: { rows, cols, text(r, c), cls(r, c) } - this file knows no workbook.
//   A § line says how many nodes a render made and how long it took (PERF BUDGET: count what is held). Host: browser.
(function (root) {
  'use strict';
  var ROW_H = 22, COL_W = 96, HEAD_W = 52, HEAD_H = 24, OVER = 2;
  function colName(n) { var s = ''; while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = (n - m - 1) / 26; } return s; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function Grid(el, opt) {
    this.el = el; this.opt = opt || {}; this.p = { rows: 1, cols: 1, text: function () { return ''; }, cls: function () { return ''; } };
    el.innerHTML = '<div class="g-corner"></div><div class="g-colh"><div class="g-colh-in"></div></div><div class="g-rowh"><div class="g-rowh-in"></div></div><div class="g-scroll" tabindex="0" role="grid" aria-label="Sheet"><div class="g-size"><div class="g-layer"></div><div class="g-sel"></div></div></div>';
    this.scroll = el.querySelector('.g-scroll'); this.size = el.querySelector('.g-size'); this.layer = el.querySelector('.g-layer'); this.sel = el.querySelector('.g-sel');
    this.colhIn = el.querySelector('.g-colh-in'); this.rowhIn = el.querySelector('.g-rowh-in'); this.selR = 1; this.selC = 1; this.nodes = 0; this.renders = 0; this.lastMs = 0;
    var self = this, pending = false;
    this.scroll.addEventListener('scroll', function () { if (!pending) { pending = true; requestAnimationFrame(function () { pending = false; self.render(); }); } });
    window.addEventListener('resize', function () { self.render(); });
  }
  Grid.prototype.setData = function (p) {
    this.p = p; this.size.style.width = (p.cols * COL_W) + 'px'; this.size.style.height = (p.rows * ROW_H) + 'px'; this.selR = 1; this.selC = 1; this.scroll.scrollTop = 0; this.scroll.scrollLeft = 0; this.render(); this.moveSel();
  };
  Grid.prototype.range = function () {
    var s = this.scroll, vw = s.clientWidth || 800, vh = s.clientHeight || 400;
    return { r1: Math.max(1, Math.floor(s.scrollTop / ROW_H) + 1 - OVER), r2: Math.min(this.p.rows, Math.ceil((s.scrollTop + vh) / ROW_H) + OVER), c1: Math.max(1, Math.floor(s.scrollLeft / COL_W) + 1 - OVER), c2: Math.min(this.p.cols, Math.ceil((s.scrollLeft + vw) / COL_W) + OVER) };
  };
  Grid.prototype.render = function () {
    var t0 = performance.now(), g = this.range(), out = [], r, c, p = this.p;
    for (r = g.r1; r <= g.r2; r++) for (c = g.c1; c <= g.c2; c++) {
      var t = p.text(r, c), k = p.cls(r, c);
      out.push('<div class="g-c' + (k ? ' ' + k : '') + '" data-r="' + r + '" data-c="' + c + '" style="top:' + ((r - 1) * ROW_H) + 'px;left:' + ((c - 1) * COL_W) + 'px">' + esc(t) + '</div>');
    }
    this.layer.innerHTML = out.join('');
    var ch = [], rh = [];
    for (c = g.c1; c <= g.c2; c++) ch.push('<div class="g-h" style="left:' + ((c - 1) * COL_W) + 'px">' + colName(c) + '</div>');
    for (r = g.r1; r <= g.r2; r++) rh.push('<div class="g-h" style="top:' + ((r - 1) * ROW_H) + 'px">' + r + '</div>');
    this.colhIn.innerHTML = ch.join(''); this.rowhIn.innerHTML = rh.join('');
    this.colhIn.style.transform = 'translateX(' + (-this.scroll.scrollLeft) + 'px)'; this.rowhIn.style.transform = 'translateY(' + (-this.scroll.scrollTop) + 'px)';
    this.nodes = (g.r2 - g.r1 + 1) * (g.c2 - g.c1 + 1); this.renders++; this.lastMs = +(performance.now() - t0).toFixed(2); this.lastRange = g;
  };
  Grid.prototype.moveSel = function () { this.sel.style.top = ((this.selR - 1) * ROW_H) + 'px'; this.sel.style.left = ((this.selC - 1) * COL_W) + 'px'; this.sel.style.width = (COL_W - 1) + 'px'; this.sel.style.height = (ROW_H - 1) + 'px'; };
  Grid.prototype.select = function (r, c, keep) {
    r = Math.max(1, Math.min(this.p.rows, r)); c = Math.max(1, Math.min(this.p.cols, c)); this.selR = r; this.selC = c; this.moveSel();
    var s = this.scroll, top = (r - 1) * ROW_H, left = (c - 1) * COL_W, vh = s.clientHeight, vw = s.clientWidth;
    if (top < s.scrollTop) s.scrollTop = top; else if (top + ROW_H > s.scrollTop + vh) s.scrollTop = top + ROW_H - vh;
    if (left < s.scrollLeft) s.scrollLeft = left; else if (left + COL_W > s.scrollLeft + vw) s.scrollLeft = left + COL_W - vw;
    this.render(); if (!keep && this.opt.onSelect) this.opt.onSelect(r, c);
  };
  Grid.prototype.cellAt = function (ev) { var n = ev.target.closest && ev.target.closest('.g-c'); return n ? { r: +n.dataset.r, c: +n.dataset.c } : null; };
  Grid.prototype.box = function (r, c) { var b = this.scroll.getBoundingClientRect(); return { x: b.left - this.scroll.scrollLeft + (c - 1) * COL_W, y: b.top - this.scroll.scrollTop + (r - 1) * ROW_H, w: COL_W, h: ROW_H }; };
  Grid.prototype.pageRows = function () { return Math.max(1, Math.floor(this.scroll.clientHeight / ROW_H) - 1); };
  Grid.ROW_H = ROW_H; Grid.COL_W = COL_W; Grid.colName = colName;
  root.XlsGrid = Grid;
})(typeof self !== 'undefined' ? self : this);
