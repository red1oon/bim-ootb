// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// add_text_ui.js - the "Add text" panel and the text box of the PDF page (a text box like a word processor): turn it on, click a spot on any page, type, Enter. The writing is PdfAddText (add_text.js) through the page's host.
// Implementing bim-compiler prompts/PDF_EDITING_BASICS.md E2.2 R1, R10 - Witness: W-ADD-TEXT (pdf/tests/witness_add_text.js, cases AT8-AT10). No PDF code here: this file reads the panel's choices, maps a click to page points and hands ONE item to host.add.
// init(host): host = { hasFile() -> bool, pages() -> n, pageDiv(p), size(p) -> [W, H] page points, add(item) -> Promise<{ ok, message }>, say(text) }.   sync(): the panel follows the open file (called by the page).
(function (root, factory) { root.PdfAddTextUI = factory(root.PdfAddText); })(typeof self !== 'undefined' ? self : this, function (AT) {
  'use strict';
  var host = null, on = false, caps = [], editor = null;
  var $ = function (id) { return document.getElementById(id); };
  var CSS = '.at-cap{position:absolute;inset:0;z-index:7;cursor:crosshair;background:rgba(31,111,235,.04)}.at-ed{position:absolute;z-index:8}.at-ed textarea{display:block;margin:0;padding:0;border:1px dashed #1f6feb;background:rgba(255,255,255,.85);resize:none;overflow:hidden;line-height:1.2;white-space:pre;min-width:6em;outline:none}' +
    '#at-row{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center;margin:4px 0 8px}#at-row input[type=number]{width:4.2em}#at-row input[type=color]{width:2.4em;height:1.8em;padding:0}#at-btn[aria-pressed=true]{background:var(--accent);color:#fff}#at-say{font-size:12px;color:var(--mute);flex-basis:100%}';
  function log(s) { console.log(s); }
  function css() { if (document.getElementById('at-css')) return; var s = document.createElement('style'); s.id = 'at-css'; s.textContent = CSS; document.head.appendChild(s); }
  function choice() {   // the panel's three controls and the size and colour, as one item's settings
    var fam = $('at-font').value, size = Number($('at-size').value);
    return { font: AT.baseOf(fam, $('at-b').checked, $('at-i').checked), size: size, color: $('at-col').value, family: fam };
  }
  function cssFont(fam) { return fam === 'Times' ? '"Times New Roman", Times, serif' : fam === 'Courier' ? '"Courier New", Courier, monospace' : 'Helvetica, Arial, sans-serif'; }
  function closeEditor() { if (editor) { var e = editor; editor = null; e.remove(); } }
  function openEditor(cap, p, ev) {
    closeEditor(); var sz = host.size(p), r = cap.getBoundingClientRect(), W = sz[0], H = sz[1], x = (ev.clientX - r.left) / r.width * W, y = (ev.clientY - r.top) / r.height * H, c = choice();
    var wrap = document.createElement('div'), ta = document.createElement('textarea'), k = r.width / W;
    wrap.className = 'at-ed'; wrap.dataset.page = String(p); wrap.style.left = (x / W * 100) + '%'; wrap.style.top = (y / H * 100) + '%';
    ta.setAttribute('aria-label', 'Text to add on page ' + p + ': Enter adds it, Shift+Enter starts a new line, Esc cancels'); ta.rows = 1;
    ta.style.fontFamily = cssFont(c.family); ta.style.fontSize = (c.size * k) + 'px'; ta.style.color = c.color; ta.style.fontWeight = /Bold/.test(c.font) ? '700' : '400'; ta.style.fontStyle = /Italic|Oblique/.test(c.font) ? 'italic' : 'normal';
    wrap.appendChild(ta); cap.appendChild(wrap); editor = wrap;
    var grow = function () { var n = ta.value.split('\n'); ta.rows = n.length; ta.style.width = Math.max(6, Math.max.apply(null, n.map(function (l) { return l.length; })) + 1) + 'ch'; };
    var done = false, end = function (commit) {
      if (done) return; done = true; var text = ta.value, cur = choice(); closeEditor(); if (!commit || !/\S/.test(text)) return;
      // the click is the top-left of the text; the engine takes the first line's BASELINE (E2.2 R2): down by the edit layer's own ascent
      var item = { page: p, x: x, y: y + AT.ASC * cur.size, text: text, font: cur.font, size: cur.size, color: cur.color };
      log('§ADDTEXT-UI page=' + p + ' click=' + (Math.round(x * 100) / 100) + ',' + (Math.round(y * 100) / 100) + ' baseline=' + (Math.round(item.y * 100) / 100) + ' font=' + cur.font + ' size=' + cur.size + ' color=' + cur.color + ' chars=' + text.length);
      Promise.resolve(host.add(item)).then(function (r) { if (r && r.message) say(r.message); });
    };
    ta.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); end(true); } else if (e.key === 'Escape') { e.preventDefault(); end(false); } });
    ta.addEventListener('input', grow);
    ta.addEventListener('blur', function (e) { if (e.relatedTarget && $('at-row') && $('at-row').contains(e.relatedTarget)) return; end(false); });
    ta.addEventListener('click', function (e) { e.stopPropagation(); });
    var y0 = window.scrollY; try { ta.focus({ preventScroll: true }); } catch (e) { ta.focus(); } grow();
    log('§ADDTEXT-EDITOR page=' + p + ' windowScrolled=' + (window.scrollY - y0));
  }
  function say(t) { $('at-say').textContent = t || ''; if (host && host.say) host.say(t); }
  function caps_on() {
    caps_off(); var n = host.pages();
    for (var p = 1; p <= n; p++) {
      var d = host.pageDiv(p); if (!d) continue; var cap = document.createElement('div'); cap.className = 'at-cap'; cap.dataset.page = String(p); cap.title = 'Click where the text should start';
      (function (cap, p) { cap.addEventListener('click', function (ev) { if (ev.target !== cap) return; openEditor(cap, p, ev); }); })(cap, p); d.appendChild(cap); caps.push(cap);
    }
  }
  function caps_off() { closeEditor(); caps.forEach(function (c) { c.remove(); }); caps = []; }
  function set(v) {
    on = !!v && !!host && host.hasFile(); $('at-btn').setAttribute('aria-pressed', String(on)); $('at-btn').textContent = on ? 'Adding text: click the page (Esc stops)' : 'Add text';
    if (on) caps_on(); else caps_off();
    log('§ADDTEXT-MODE on=' + on + ' overlays=' + caps.length);
  }
  function sync() {   // the panel follows the file: only with a file open; a closed or new file ends the mode
    if (!host || !$('at-btn')) return; var has = host.hasFile(); $('at-btn').disabled = !has;
    if (on && (!has || caps.length !== host.pages() || caps.some(function (c) { return !c.isConnected; }))) { if (has) caps_on(); else set(false); }
  }
  function init(h) {
    host = h; css(); if (!$('at-btn')) return;
    $('at-btn').addEventListener('click', function () { set(!on); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && on && !editor && !(e.target && e.target.closest && e.target.closest('.el-ed'))) set(false); });
    sync();
  }
  return { init: init, sync: sync, set: set, isOn: function () { return on; } };
});
