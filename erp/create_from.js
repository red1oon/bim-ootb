// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: GPL-2.0-only
// create_from.js - the hook behind a "Create lines from" button, and the one window its forms share (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §AD-ALIGN A3; Witness: W-BUTTON-ROUTES).
// The engine asks get(tableName), as AbstractADWindowContent.java:3820 asks WCreateFromFactory.create(gridTab) -> ICreateFromFactory; no form = the button goes on to its column's process.
//   form = { title(env), params: [[cell, cell], ...], columns: [{ label(env), type: 'date'|'text'|'amount', editable }], rows(env, values) -> [[cell, ...]], info(env, picked) -> text, save(trx, env, picked) }
//   cell of params = { name, label(env), list: [table, column]|null, rule (an AD_Val_Rule applies), mandatory, value(env), type: 'text'|'amount'|'date', to: a second cell of the same type (from - to) }
//   env = the host's seam: { get(column) of the header record, query(sql, args), element(column), msg(value, english), lookup(table, column) -> [{ id, name }], commit(fn(trx), cb(error)), done(cancelled, error) }
// open() is WCreateFromWindow.java: parameters, a list with a Select column, Select All, ReQuery, OK (off without a pick), Cancel, a status line.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./layered_registry.js'), require('./ad_display.js'));
  else root.CreateFrom = factory(root.LayeredRegistry, root.AdDisplay);
})(typeof self !== 'undefined' ? self : this, function (LR, AD) {
  'use strict';
  var REG = LR.create(), key = function (t) { return String(t).toLowerCase(); };
  function register(table, form, opts) { REG.add(key(table), form, opts); }
  function unregister(table, owner) { return REG.remove(key(table), owner); }
  function get(table) { var t = REG.top(key(table)); return t ? t.value : null; }
  function tables() { return REG.keys().sort(); }

  var CSS = '#idmp-createfrom{position:fixed;inset:0;z-index:96;background:rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center}' +
    '#idmp-createfrom .cf{width:min(900px,96vw);height:min(800px,92vh);box-sizing:border-box;display:flex;flex-direction:column;background:var(--idmp-panel,#fff);color:var(--idmp-text,#333);border:1px solid var(--idmp-border,#c9c9c9);border-radius:4px;box-shadow:0 8px 28px rgba(0,0,0,.35);font-size:12px}' +
    '#idmp-createfrom .hd{padding:8px 12px;font-weight:600;border-bottom:1px solid var(--idmp-border,#c9c9c9)}#idmp-createfrom .pa{display:grid;grid-template-columns:15% 35% 15% 35%;gap:4px 0;padding:8px;align-items:center}' +
    '#idmp-createfrom .pa label{text-align:right;padding-right:6px}#idmp-createfrom .pa .v{display:flex;gap:4px;align-items:center}#idmp-createfrom .pa input,#idmp-createfrom .pa select{flex:1;min-width:0;box-sizing:border-box;height:24px;font:inherit}' +
    '#idmp-createfrom .ls{flex:1;overflow:auto;border-top:1px solid var(--idmp-border,#c9c9c9);border-bottom:1px solid var(--idmp-border,#c9c9c9)}#idmp-createfrom table{border-collapse:collapse;width:100%}#idmp-createfrom th{position:sticky;top:0;background:var(--idmp-panel,#fff);text-align:left}' +
    '#idmp-createfrom th,#idmp-createfrom td{padding:3px 8px;border-bottom:1px solid var(--idmp-border,#e0e0e0)}#idmp-createfrom .c{text-align:center}#idmp-createfrom .r{text-align:right}#idmp-createfrom .ft{display:flex;gap:8px;padding:8px 12px}#idmp-createfrom .ft .g{flex:1}' +
    '#idmp-createfrom .ft button{width:44px;height:29px;display:flex;align-items:center;justify-content:center;border:none;border-radius:3px;background:rgb(0,147,249);color:#fff;cursor:pointer}#idmp-createfrom .ft button:disabled{opacity:.5;cursor:default}#idmp-createfrom .st{padding:4px 12px;border-top:1px solid var(--idmp-border,#c9c9c9)}';
  var show = function (type, v) { return v == null ? '' : type === 'date' ? AD.date(v) : type === 'amount' ? AD.number(12, v) : typeof v === 'object' && 'name' in v ? String(v.name) : String(v); };
  var read = function (type, t) { t = String(t || '').trim(); if (!t) return null; return type === 'date' ? AD.parseDate(t) : type === 'amount' ? AD.parseNumber(t) : t; };

  function open(form, env) {
    var doc = document, mk = function (tag, cls, text) { var e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }, old = doc.getElementById('idmp-createfrom'); if (old) old.remove();
    if (!doc.getElementById('idmp-createfrom-css')) { var st = mk('style', null, CSS); st.id = 'idmp-createfrom-css'; doc.head.appendChild(st); }
    var ov = mk('div'), box = mk('div', 'cf'), title = mk('div', 'hd', form.title(env)), pa = mk('div', 'pa'), ls = mk('div', 'ls'), ft = mk('div', 'ft'), status = mk('div', 'st'), rows = [], ticks = [], editors = {};
    ov.id = 'idmp-createfrom'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', title.textContent); title.setAttribute('data-cf-title', '1'); status.setAttribute('data-cf-status', '1');
    var label = function (t) { var l = mk('label', null, t); l.setAttribute('data-cf-label', '1'); return l; };
    var editor = function (c) { var e;
      if (c.list) { e = mk('select'); if (!c.mandatory) e.appendChild(mk('option')); env.lookup(c.list[0], c.list[1]).forEach(function (r) { var o = mk('option', null, r.name); o.value = r.id; e.appendChild(o); }); } else { e = mk('input'); e.type = 'text'; }
      e.setAttribute('data-cf-param', c.name); if (c.tip) e.title = c.tip(env); var v = c.value ? c.value(env) : null; e.value = v == null ? '' : c.list ? String(v) : show(c.type, v); editors[c.name] = { el: e, type: c.type || 'text' }; return e; };
    form.params.forEach(function (line) { line.forEach(function (c) { var v = mk('div', 'v'); pa.appendChild(label(c.label(env))); v.appendChild(editor(c)); if (c.to) { v.appendChild(label('-')); v.appendChild(editor(c.to)); } pa.appendChild(v); }); });
    var picked = function () { return rows.filter(function (r, i) { return ticks[i].checked; }); };
    var info = function () { var p = picked(); status.textContent = p.length + ' - ' + form.info(env, p); ok.disabled = !p.length; };   // setStatusLine :290-300
    // an editable cell shows its editor on a ticked row (the list renders editors on the selected row only); the row keeps the typed value, an unreadable one is put back
    var cell = function (td, row, i, c, on) { td.textContent = ''; if (!on || !c.editable) { td.textContent = show(c.type, row[i]); return; }
      var e = mk('input'); e.type = 'text'; e.size = 10; e.value = show(c.type, row[i]); e.addEventListener('change', function () { var v = read(c.type, e.value); if (c.type === 'date' ? /^\d{4}-\d\d-\d\d$/.test(v || '') : v != null) row[i] = v; e.value = show(c.type, row[i]); }); td.appendChild(e); };
    var load = function () { var vals = {}; Object.keys(editors).forEach(function (n) { vals[n] = read(editors[n].type, editors[n].el.value); }); rows = form.rows(env, vals); ticks = [];
      var t = mk('table'), h = mk('tr'), body = mk('tbody'); h.appendChild(mk('th', 'c', env.msg('Select', 'Select'))); form.columns.forEach(function (c) { h.appendChild(mk('th', c.type === 'amount' ? 'r' : null, c.label(env))); }); t.appendChild(mk('thead')).appendChild(h);
      rows.forEach(function (row) { var tr = mk('tr'), first = mk('td', 'c'), tick = mk('input'), tds; tick.type = 'checkbox'; tr.setAttribute('data-cf-row', '1'); first.appendChild(tick); tr.appendChild(first); ticks.push(tick);
        tds = form.columns.map(function (c, i) { var td = mk('td', c.type === 'amount' ? 'r' : null); cell(td, row, i, c, false); tr.appendChild(td); return td; });
        tick._draw = function () { form.columns.forEach(function (c, i) { if (c.editable) cell(tds[i], row, i, c, tick.checked); }); }; tick.addEventListener('change', function () { tick._draw(); info(); }); body.appendChild(tr); });
      t.appendChild(body); ls.textContent = ''; ls.appendChild(t); info(); console.log('§CREATEFROM rows=' + rows.length + ' values=' + JSON.stringify(vals)); };
    var close = function (cancelled, error) { ov.remove(); env.done(cancelled, error); };
    var foot = function (id, text, icon, fn) { var x = mk('button'); x.type = 'button'; x.title = text; x.setAttribute('aria-label', text); x.setAttribute('data-cf', id); x.innerHTML = window.OverlayKit && OverlayKit.ico ? OverlayKit.ico(icon, 16) : ''; x.addEventListener('click', fn); ft.appendChild(x); return x; };
    foot('all', env.msg('SelectAll', 'Select All'), 'checkList', function () { var on = ticks.some(function (t) { return !t.checked; }); ticks.forEach(function (t) { t.checked = on; t._draw(); }); info(); });   // all ticked = untick all (tableChanged :240-256)
    foot('refresh', env.msg('Refresh', 'ReQuery'), 'redo2', load); ft.appendChild(mk('div', 'g'));
    var ok = foot('ok', env.msg('OK', 'OK'), 'check', function () { var p = picked(); if (!p.length || ok._run) return; ok._run = true; env.commit(function (trx) { form.save(trx, env, p); }, function (err) { console.log('§CREATEFROM saved picked=' + p.length + (err ? ' error="' + err + '"' : '')); close(false, err); }); });
    foot('cancel', env.msg('Cancel', 'Cancel'), 'xmark', function () { close(true); });
    ov.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); close(true); } });
    [title, pa, ls, ft, status].forEach(function (x) { box.appendChild(x); }); ov.appendChild(box); doc.body.appendChild(ov); load(); var f = pa.querySelector('select,input'); if (f) f.focus();
  }
  return { register: register, unregister: unregister, get: get, tables: tables, open: open };
});
