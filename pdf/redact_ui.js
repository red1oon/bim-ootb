// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// redact_ui.js - the "Redact" panel of the PDF page: draw a box on a page, or type the words to remove; the panel says what each would remove; Redact removes the text from the file (pdf/redact.js) and the page reopens the copy.
// Implementing bim-compiler prompts/PDF_EDITING_BASICS.md F1.2 R1-R6 - Witness: W-REDACT (pdf/tests/witness_redact.js, cases RD7).  No PDF code here: the panel keeps a list of targets and hands it to PdfRedact.
// init(host): host = { hasFile() -> bool, pages() -> n, pageDiv(p), size(p) -> [W, H] page points, bytes() -> the file now, apply(result) -> Promise (the page reopens the copy), say(text) }.   sync(): the panel follows the open file.
(function (root, factory) { root.PdfRedactUI = factory(root.PdfRedact); })(typeof self !== 'undefined' ? self : this, function (RX) {
  'use strict';
  var host = null, on = false, caps = [], pend = [], seen = null, busy = false;
  var $ = function (id) { return document.getElementById(id); };
  var CSS = '.rd-cap{position:absolute;inset:0;z-index:7;cursor:crosshair;background:rgba(200,30,30,.05)}.rd-band,.rd-pend{position:absolute;border:2px dashed #c0392b;background:rgba(192,57,43,.14);pointer-events:none;z-index:8}.rd-pend{z-index:6}' +
    '#rd-row{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center;margin:4px 0 8px}#rd-text{flex:1 1 9em;min-width:7em}#rd-box[aria-pressed=true]{background:#c0392b;color:#fff}#rd-list{flex-basis:100%;font-size:12px;margin:0;padding:0;list-style:none}#rd-list li{display:flex;gap:6px;align-items:center;margin:2px 0}#rd-list button{padding:0 6px}#rd-say{font-size:12px;color:var(--mute);flex-basis:100%}#rd-say.bad{color:#b03a2e}';
  function log(s) { console.log(s); }
  function css() { if (document.getElementById('rd-css')) return; var s = document.createElement('style'); s.id = 'rd-css'; s.textContent = CSS; document.head.appendChild(s); }
  function say(t, bad) { var e = $('rd-say'); if (e) { e.textContent = t || ''; e.classList.toggle('bad', !!bad); } if (host && host.say && t) host.say(t); }
  function html() {
    var h = document.createElement('h3'); h.id = 'rd-h'; h.textContent = 'Redact'; var d = document.createElement('div'); d.id = 'rd-row';
    d.innerHTML = '<button id="rd-box" type="button" disabled aria-pressed="false" title="Drag a box over the text to remove it. The text is taken out of the file, not covered. Esc stops">Draw a box</button> <input id="rd-text" type="search" disabled placeholder="Words to remove" aria-label="Words to remove from every page"> <button id="rd-find" type="button" disabled>Add</button>' +
      ' <label><input id="rd-marker" type="checkbox" checked> Black box where it was</label> <button id="rd-go" type="button" disabled title="Take the listed text out of the file. The history and the undo steps from before are removed too: they hold the text">Redact</button>' +
      '<ul id="rd-list"></ul><div id="rd-say" role="status" aria-live="polite">The text is removed from the file, not covered. The history and undo steps from before are removed too.</div>';
    var aside = document.querySelector('aside'); if (!aside) return false; var at = $('at-h') || null; aside.insertBefore(h, at); aside.insertBefore(d, at); return true;
  }
  function clearOverlays() { document.querySelectorAll('.rd-pend').forEach(function (e) { e.remove(); }); }
  function paint() {
    clearOverlays(); if (!host) return;
    pend.forEach(function (t, i) { if (!t.box) return; var d = host.pageDiv(t.page), sz = host.size(t.page); if (!d || !sz) return; var e = document.createElement('div'); e.className = 'rd-pend'; e.dataset.i = String(i); e.dataset.page = String(t.page); e.style.left = (t.box[0] / sz[0] * 100) + '%'; e.style.top = (t.box[1] / sz[1] * 100) + '%'; e.style.width = ((t.box[2] - t.box[0]) / sz[0] * 100) + '%'; e.style.height = ((t.box[3] - t.box[1]) / sz[1] * 100) + '%'; d.appendChild(e); });
  }
  function words(t) {
    if (t.res === undefined) return 'checking...';
    if (!t.res.ok) return t.res.refused.map(function (r) { return r.message; }).join(' ');
    return t.res.found.map(function (f) { return f.items + ' on page ' + f.page; }).join(', ') + (t.res.notReached.length ? ' (not reached: ' + t.res.notReached.map(function (n) { return n.message; }).join('; ') + ')' : '');
  }
  function render() {
    var ul = $('rd-list'); if (!ul) return; ul.innerHTML = '';
    pend.forEach(function (t, i) { var li = document.createElement('li'), x = document.createElement('button'); x.type = 'button'; x.textContent = '×'; x.setAttribute('aria-label', 'Take this off the list'); x.addEventListener('click', function () { pend.splice(i, 1); paint(); render(); });
      var sp = document.createElement('span'); sp.className = 'rd-item'; sp.dataset.i = String(i); sp.textContent = (t.text != null ? '"' + t.text + '": ' : 'Page ' + t.page + ' box: ') + words(t); li.appendChild(x); li.appendChild(sp); ul.appendChild(li); });
    var okAny = pend.length > 0 && pend.every(function (t) { return t.res && (t.res.ok || t.res.refused.some(function (r) { return r.reason === 'picture-under-box'; })); });
    $('rd-go').disabled = !okAny || busy || !host.hasFile();
  }
  async function preview(t) {
    t.res = undefined; render(); var b = host.bytes(); var tg = t.text != null ? { text: t.text } : { page: t.page, box: t.box };
    var r = await RX.find(b, [tg], { allowPictures: false }); if (!pend.some(function (x) { return x === t; })) return; t.res = r; render();
    log('§RDX-PANEL item=' + (t.text != null ? 'text' : 'box page=' + t.page) + ' ok=' + r.ok + ' items=' + r.items + ' found=' + r.found.map(function (f) { return 'p' + f.page + ':' + f.items; }).join(',') + (r.refused.length ? ' refused=' + r.refused.map(function (x) { return x.reason; }).join(',') : '') + ' notReached=' + r.notReached.length);
  }
  function add(t) { pend.push(t); seen = host.bytes(); paint(); render(); return preview(t); }
  function caps_off() { caps.forEach(function (c) { c.remove(); }); caps = []; }
  function caps_on() {
    caps_off(); var n = host.pages();
    for (var p = 1; p <= n; p++) {
      var d = host.pageDiv(p); if (!d) continue; var cap = document.createElement('div'); cap.className = 'rd-cap'; cap.dataset.page = String(p); cap.title = 'Drag a box over the text to remove';
      (function (cap, p) {
        var a = null, band = null;
        cap.addEventListener('pointerdown', function (ev) { if (ev.button) return; var r = cap.getBoundingClientRect(); a = { x: ev.clientX - r.left, y: ev.clientY - r.top, r: r }; band = document.createElement('div'); band.className = 'rd-band'; cap.appendChild(band); try { cap.setPointerCapture(ev.pointerId); } catch (e) { /* no capture */ } ev.preventDefault(); });
        cap.addEventListener('pointermove', function (ev) { if (!a) return; var x = ev.clientX - a.r.left, y = ev.clientY - a.r.top; band.style.left = Math.min(a.x, x) + 'px'; band.style.top = Math.min(a.y, y) + 'px'; band.style.width = Math.abs(x - a.x) + 'px'; band.style.height = Math.abs(y - a.y) + 'px'; });
        cap.addEventListener('pointerup', function (ev) {
          if (!a) return; var r = a.r, x = ev.clientX - r.left, y = ev.clientY - r.top, sz = host.size(p), k = sz[0] / r.width, b = [Math.min(a.x, x) * k, Math.min(a.y, y) * k, Math.max(a.x, x) * k, Math.max(a.y, y) * k]; band.remove(); band = null; a = null;
          if (b[2] - b[0] < 2 || b[3] - b[1] < 2) return; log('§RDX-UI draw page=' + p + ' box=' + b.map(function (v) { return Math.round(v * 100) / 100; }).join(',')); add({ page: p, box: b });
        });
      })(cap, p); d.appendChild(cap); caps.push(cap);
    }
  }
  function set(v) { on = !!v && !!host && host.hasFile(); $('rd-box').setAttribute('aria-pressed', String(on)); $('rd-box').textContent = on ? 'Drawing: drag on a page (Esc stops)' : 'Draw a box'; if (on) caps_on(); else caps_off(); log('§RDX-MODE on=' + on + ' overlays=' + caps.length); }
  async function go() {
    if (busy || !pend.length) return; busy = true; render(); var b = host.bytes(), targets = pend.map(function (t) { return t.text != null ? { text: t.text } : { page: t.page, box: t.box }; }), marker = $('rd-marker').checked, allowPictures = pend.some(function (t) { return t.res && t.res.refused.some(function (r) { return r.reason === 'picture-under-box'; }); });
    say('Removing the text...');
    try {
      var r = await RX.redact(b, targets, { marker: marker, allowPictures: allowPictures });
      if (!r.ok) { say('Nothing was changed: ' + r.refused.map(function (x) { return x.message; }).join(' '), true); return; }
      pend = []; paint(); render(); set(false); await host.apply(r);
      var nr = r.notReached.length ? ' Not reached: ' + r.notReached.map(function (n) { return n.message; }).join('; ') + '.' : '';
      say('Removed ' + r.items + (r.items === 1 ? ' item' : ' items') + ' (' + r.removed.map(function (x) { return x.items + ' on page ' + x.page; }).join(', ') + '). The text is gone from the file; the history and undo steps from before are gone too.' + nr);
    } finally { busy = false; render(); }
  }
  function sync() {
    if (!host || !$('rd-go')) return; var has = host.hasFile(); $('rd-box').disabled = $('rd-text').disabled = $('rd-find').disabled = !has;
    if (!has || (seen && host.bytes() !== seen)) { pend = []; seen = null; clearOverlays(); render(); if (on && !has) set(false); }
    if (on && has && (caps.length !== host.pages() || caps.some(function (c) { return !c.isConnected; }))) caps_on();
    if (has && pend.length) paint();
  }
  function init(h) {
    host = h; css(); if (!html()) return;
    $('rd-box').addEventListener('click', function () { set(!on); });
    var addText = function () { var v = $('rd-text').value; if (!/\S/.test(v) || !host.hasFile()) return; $('rd-text').value = ''; add({ text: v }); };
    $('rd-find').addEventListener('click', addText); $('rd-text').addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); addText(); } });
    $('rd-go').addEventListener('click', go);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && on) set(false); });
    sync();
  }
  return { init: init, sync: sync, set: set, isOn: function () { return on; }, pending: function () { return pend.length; } };
});
