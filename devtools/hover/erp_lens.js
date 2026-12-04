// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — SPEC (W-ERP-LENS), bim-compiler prompts/SQL_DOCTOR.md §D11.12 / §D11.13 (owner decision 2026-12-04). DEV-ONLY: never loaded by a shipped page, never by the product's Help panel.
// ISSUE: "which statements touched the record I have open, and which code line asked for them?" took a breakpoint, the lookup's SQL copied into another editor, and a replay.
// WHAT:  a developer overlay, loaded by a bookmarklet like erp_hover.js. It loads erp/sql_lens.js ITSELF (late, after the boot: the page's sql.js instances share one Database class, so a late patch sees every later
//        statement), hooks the factory, turns the recorder on, and shows ONE generic panel for the open record: the statements that name its table and carry its id, each with the rules that matched, time, SQL, arguments
//        and the first caller that is not a data-access helper as a vscode:// link (the root is read from erp_index.json, like erp_hover.js). The record is read from the open form's own marks (data-ad-table, data-ad-record):
//        NO per-window or per-table code (AD-LAYER LAW; a static scan in the witness holds this file to it). Alt+L shows or hides the panel; OFF restores the original sql.js methods and removes the panel.
//        rowsFor() is PURE (the node witness can call it); install() is the page half. Changes nothing in the ERP: it never runs or edits a statement (step 3 does, on a copy).
//        Step 3 (§D11.15): each row has an EDIT button: the SQL and its arguments can be changed and run on ONE muted COPY of the page database; only a single SELECT is run (anything else is refused and not run anywhere); the result is a DIFF against the
//        original statement run on the same copy, the grid behind a click; SQLite-vs-PostgreSQL warnings appear while typing. OFF closes the copy.
// LOG:   §ERP_LENS copy bytes=N ms=M   ·   §ERP_LENS installed lens=on root=<dir>   ·   §ERP_LENS record=<table>#<id> statements=N strong=S shown=K   ·   §ERP_LENS off restored=Y   Read the log after every run - exit code is not evidence.
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else if (root && root.document) api.install(root);
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var CAP_ROWS = 200;
  // PURE: the rows of the panel for one record. Lens = the recorder (erp/sql_lens.js API); opts = { strong, root }
  function rowsFor(Lens, table, id, opts) {
    opts = opts || {}; var hits = Lens.touching(table, id, { strong: !!opts.strong }), H = Lens.helpers(3);
    return hits.map(function (h) {
      var e = h.entry, c = Lens.caller(e, 3, H);
      return { entry: e, seq: e.seq, kind: e.kind, ms: Math.round(e.ms * 10) / 10, rules: h.rules.join(''), strong: h.strong, sql: e.sql, params: e.params, nrows: e.nrows, caller: c ? c.frame : null, all_helpers: c ? c.all_helpers : false, link: c ? Lens.link(c.frame, opts.root) : null };
    });
  }
  // the open record: the FORM's own marks (a grid row also carries them, but a row is not the open record)
  function recordOf(doc) {
    var f = doc.querySelector('#idmp-form[data-ad-table][data-ad-record], .idmp-form[data-ad-table][data-ad-record]');
    return f ? { table: String(f.getAttribute('data-ad-table')).toLowerCase(), id: f.getAttribute('data-ad-record') } : null;
  }
  function install(win) {
    if (win.__ERP_LENS) return win.__ERP_LENS;
    var doc = win.document, state = { root: null, shown: true, key: null, count: -1, strong: false, rows: [], total: 0, copy: null, editing: 0 }, api = { state: state, rowsFor: rowsFor, recordOf: recordOf, ready: null, refresh: null, off: null }, timer = null, panel = null, Lens = null;
    function say(m) { try { console.log('§ERP_LENS ' + m); } catch (e) { /* no console */ } }
    function el(tag, css, text) { var e = doc.createElement(tag); if (css) e.style.cssText = css; if (text != null) e.textContent = text; return e; }
    function build() {
      panel = el('div', 'position:fixed;z-index:99998;right:8px;bottom:8px;width:600px;max-height:46vh;overflow:auto;padding:8px 10px;border-radius:5px;font:11px/1.4 ui-monospace,monospace;background:rgba(20,24,30,.95);color:#e8eef5;box-shadow:0 2px 10px rgba(0,0,0,.45)');
      panel.id = 'erp-lens-panel';
      var head = el('div', 'display:flex;gap:10px;align-items:center;margin-bottom:6px;position:sticky;top:0;background:rgba(20,24,30,.98)');
      var title = el('b', 'flex:1', 'SQL lens'); title.id = 'erp-lens-title';
      var lab = el('label', 'cursor:pointer'), cb = el('input'); cb.type = 'checkbox'; cb.id = 'erp-lens-strong'; cb.onchange = function () { state.strong = cb.checked; refresh(true); }; lab.appendChild(cb); lab.appendChild(doc.createTextNode(' strong only'));
      var rb = el('button', 'cursor:pointer', 'refresh'); rb.id = 'erp-lens-refresh'; rb.onclick = function () { refresh(true); };
      var ob = el('button', 'cursor:pointer', 'OFF'); ob.id = 'erp-lens-off'; ob.onclick = function () { api.off(); };
      head.appendChild(title); head.appendChild(lab); head.appendChild(rb); head.appendChild(ob); panel.appendChild(head);
      var body = el('div'); body.id = 'erp-lens-body'; panel.appendChild(body); doc.body.appendChild(panel);
    }
    function recordKey() { var r = recordOf(doc); return r ? r.table + '#' + r.id : null; }
    function getCopy() {   // ONE muted copy of the PAGE database, made when the first re-run is asked; a fresh copy re-takes it; OFF closes it (spec §D11.15 rule 2)
      if (!state.copy) { state.copy = Lens.copyOf(win.SQL, win.__idmpDb); say('copy bytes=' + state.copy.bytes + ' ms=' + state.copy.ms); } return state.copy;
    }
    function toggleEditor(rowEl, r) {
      var ex = rowEl.querySelector('.erp-lens-editor'); if (ex) { rowEl.removeChild(ex); state.editing = Math.max(0, state.editing - 1); return; }
      state.editing++; var ed = el('div', 'margin-top:4px;padding:4px;border:1px solid #475569;border-radius:4px'); ed.className = 'erp-lens-editor';
      var ta = el('textarea', 'width:100%;height:64px;font:11px ui-monospace,monospace;background:#0f172a;color:#e8eef5;border:1px solid #334155'); ta.className = 'erp-lens-sql'; ta.value = r.sql;
      var ar = el('input', 'width:100%;margin-top:3px;font:11px ui-monospace,monospace;background:#0f172a;color:#e8eef5;border:1px solid #334155'); ar.className = 'erp-lens-args'; ar.value = r.params == null ? '' : JSON.stringify(r.params);
      var flags = el('div', 'color:#fbbf24;margin-top:3px'), res = el('div', 'margin-top:4px'); flags.className = 'erp-lens-flags'; res.className = 'erp-lens-result';
      var run = el('button', 'cursor:pointer;margin-top:3px', 'run on copy'); run.className = 'erp-lens-run'; var fresh = el('button', 'cursor:pointer;margin:3px 0 0 6px', 'fresh copy'); fresh.className = 'erp-lens-fresh';
      function showFlags() { flags.textContent = ''; Lens.dialect(ta.value).forEach(function (f) { var x = el('div', null, '\u26A0 ' + f.text); x.className = 'erp-lens-flag'; x.setAttribute('data-flag', f.id); flags.appendChild(x); }); }
      ta.oninput = showFlags; showFlags();
      fresh.onclick = function () { if (state.copy) { try { state.copy.db.close(); } catch (e) { /* closed */ } state.copy = null; } getCopy(); res.textContent = 'a fresh copy of the page database was taken'; };
      run.onclick = function () {
        var args; try { args = ar.value.trim() === '' ? null : JSON.parse(ar.value); } catch (e) { res.textContent = 'arguments must be JSON (an array)'; return; }
        var out = Lens.rerun(getCopy().db, r.entry, { sql: ta.value, params: args }, { pageDb: Lens.dbId(win.__idmpDb) }); res.textContent = '';
        res.setAttribute('data-state', out.refused ? 'refused' : (out.error ? 'error' : (out.diff && out.diff.same ? 'same' : 'diff')));
        if (out.refused) { res.appendChild(el('div', 'color:#f87171', 'refused: ' + out.why + ' (nothing was run)')); return; }
        if (out.error) { res.appendChild(el('div', 'color:#f87171', 'error: ' + out.error)); return; }
        var added = out.diff.added, removed = out.diff.removed;
        res.appendChild(el('div', 'color:#7dd3fc', 'original on the copy: ' + out.orig.nrows + ' rows  \u00B7  edited: ' + out.edited.nrows + ' rows  \u00B7  ' + (out.diff.same ? 'no difference' : '+' + added.length + ' added, \u2212' + removed.length + ' removed') + '  \u00B7  ' + out.ms + ' ms'
          + (out.recorded_sample_matches === false ? '  \u00B7  the books have moved since it ran' : '') + (out.handle_differs ? '  \u00B7  captured on ANOTHER database handle: the page database may answer differently' : '')));
        removed.slice(0, 20).forEach(function (x) { var d = el('div', 'color:#f87171', '\u2212 ' + JSON.stringify(x)); d.className = 'erp-lens-removed'; res.appendChild(d); });
        added.slice(0, 20).forEach(function (x) { var d = el('div', 'color:#4ade80', '+ ' + JSON.stringify(x)); d.className = 'erp-lens-added'; res.appendChild(d); });
        var gb = el('button', 'cursor:pointer;margin-top:3px', 'show grid'); gb.className = 'erp-lens-grid'; var gd = el('div', 'display:none;margin-top:3px;white-space:pre'); gd.className = 'erp-lens-gridbody';
        gb.onclick = function () { gd.style.display = gd.style.display === 'none' ? 'block' : 'none'; };
        gd.textContent = [out.edited.columns.join(' | ')].concat(out.edited.rows.slice(0, 50).map(function (x) { return x.map(function (c) { return c == null ? 'NULL' : String(c).slice(0, 40); }).join(' | '); })).join('\n') + (out.edited.truncated ? '\n(more rows not shown)' : '');
        res.appendChild(gb); res.appendChild(gd);
      };
      ed.appendChild(ta); ed.appendChild(ar); ed.appendChild(flags); ed.appendChild(run); ed.appendChild(fresh); ed.appendChild(res); rowEl.appendChild(ed);
    }
    function render(rec, rows, total) {
      var title = doc.getElementById('erp-lens-title'), body = doc.getElementById('erp-lens-body'); if (!title || !body) return;
      var strongN = rows.filter(function (r) { return r.strong; }).length;
      panel.setAttribute('data-mode', 'record'); panel.setAttribute('data-record', rec ? rec.table + '#' + rec.id : ''); panel.setAttribute('data-rows', String(rows.length));
      title.textContent = rec ? 'SQL lens  ·  ' + rec.table + '#' + rec.id + '  ·  ' + rows.length + ' statements (' + strongN + ' strong)  ·  recorded ' + total : 'SQL lens  ·  no record open (open a record in its form)';
      while (body.firstChild) body.removeChild(body.firstChild); state.editing = 0;
      if (!state.root) body.appendChild(el('div', 'color:#fbbf24', 'no erp_index.json: run node devtools/hover/gen_erp_index.js for the vscode:// links'));
      rows.slice(0, CAP_ROWS).forEach(function (r) {
        var d = el('div', 'border-top:1px solid #334155;padding:4px 0'); d.className = 'erp-lens-row'; d.setAttribute('data-seq', String(r.seq));
        d.appendChild(el('span', 'color:#7dd3fc', '#' + r.seq + ' ' + r.kind + ' ' + r.ms + ' ms  rules ' + r.rules + (r.strong ? '' : ' (weak)') + (r.nrows != null ? '  rows ' + r.nrows : '') + '   '));
        if (r.caller) { var a = el('a', 'color:#4ade80'), t = r.caller.file + ':' + r.caller.line + (r.all_helpers ? ' (helpers only)' : ''); a.textContent = t; a.className = 'erp-lens-link'; if (r.link) a.href = r.link; d.appendChild(a); }
        d.appendChild(el('div', 'white-space:pre-wrap;color:#fbbf24', String(r.sql).slice(0, 300)));
        if (r.params != null) d.appendChild(el('div', 'color:#94a3b8', 'args ' + JSON.stringify(r.params).slice(0, 300)));
        var eb = el('button', 'cursor:pointer;margin-top:3px', 'edit'); eb.className = 'erp-lens-edit'; eb.onclick = function () { toggleEditor(d, r); }; d.appendChild(eb);
        body.appendChild(d);
      });
      if (rows.length > CAP_ROWS) body.appendChild(el('div', 'color:#94a3b8', 'showing ' + CAP_ROWS + ' of ' + rows.length));
    }
    // §D12.3 P4 (bim-compiler prompts/SQL_DOCTOR.md): INSPECT mode - the panel shows ONE action's statements, given by the doctor's Inspect (Lens.inspectWindow): the reads that returned NO
    //   row first, ranked by the refusal's code path, each with its caller (vscode link), SQL and arguments; "back" returns to the open record.
    function renderInspect(v) {
      var title = doc.getElementById('erp-lens-title'), body = doc.getElementById('erp-lens-body'); if (!title || !body) return;
      panel.setAttribute('data-mode', 'inspect'); panel.setAttribute('data-norow', String(v.noRow.length));
      title.textContent = 'SQL lens  ·  Inspect: ' + v.label + '  ·  ' + v.n + ' statements, ' + v.noRow.length + ' returned no row';
      while (body.firstChild) body.removeChild(body.firstChild);
      var back = el('button', 'cursor:pointer;margin-bottom:4px', 'back to the open record'); back.id = 'erp-lens-back'; back.onclick = function () { state.inspect = null; refresh(true); }; body.appendChild(back);
      v.noRow.slice(0, 20).forEach(function (r, i) {
        var d = el('div', 'border-top:1px solid #334155;padding:4px 0;' + (i === 0 ? 'background:rgba(248,113,113,.12)' : '')); d.className = 'erp-lens-row erp-lens-norow'; d.setAttribute('data-seq', String(r.seq)); d.setAttribute('data-rank', String(i + 1));
        d.appendChild(el('span', 'color:#f87171;font-weight:bold', 'NO ROW  '));
        d.appendChild(el('span', 'color:#7dd3fc', '#' + r.seq + ' ' + r.kind + '  rank ' + (i + 1) + (r.joinFrame ? '  joins the failing path at ' + r.joinFrame.fn + ' (' + r.join + ' from the failure)   ' : '  not on the failing path   ')));
        if (r.caller) { var a = el('a', 'color:#4ade80'); a.textContent = r.caller.file + ':' + r.caller.line + (r.caller.fn ? ' (' + r.caller.fn + ')' : ''); a.className = 'erp-lens-link'; var ln = Lens.link(r.caller, state.root); if (ln) a.href = ln; d.appendChild(a); }
        d.appendChild(el('div', 'white-space:pre-wrap;color:#fbbf24', String(r.sql).slice(0, 400)));
        if (r.params != null) d.appendChild(el('div', 'color:#94a3b8', 'args ' + JSON.stringify(r.params).slice(0, 300)));
        body.appendChild(d);
      });
      body.appendChild(el('div', 'color:#94a3b8;margin-top:4px', (v.n - v.noRow.length) + ' other statements of this action returned rows' + (v.missing ? '; ' + v.missing + ' older ones had left the ring' : '')));
      say('inspect record=' + v.recordSeq + ' statements=' + v.n + ' norow=' + v.noRow.length + ' first=' + (v.noRow[0] ? '#' + v.noRow[0].seq + ' ' + v.noRow[0].tables.join(',') + ' join=' + v.noRow[0].join : 'none'));
    }
    api.inspect = function (v) { state.inspect = v; if (!state.shown && panel) { state.shown = true; panel.style.display = 'block'; } renderInspect(v); };
    function refresh(force) {
      if (!Lens || !panel) return; if (state.inspect) return;   // Inspect mode holds until "back"
      if (!force && state.editing && recordKey() === state.key) return;   // never re-draw a row while its editor is open (the record changing closes it)
      var rec = recordOf(doc), key = rec ? rec.table + '#' + rec.id : null, cnt = Lens.count();
      if (!force && key === state.key && cnt === state.count) return;
      var rows = rec ? rowsFor(Lens, rec.table, rec.id, { strong: state.strong, root: state.root }) : [];
      if (key !== state.key) say('record=' + (key || 'none') + ' statements=' + rows.length + ' strong=' + rows.filter(function (r) { return r.strong; }).length + ' shown=' + Math.min(rows.length, CAP_ROWS));
      state.key = key; state.count = cnt; state.rows = rows; state.total = cnt; render(rec, rows, cnt);
    }
    api.refresh = function () { refresh(true); };
    api.off = function () {
      if (timer) { win.clearInterval(timer); timer = null; } if (state.copy) { try { state.copy.db.close(); } catch (e) { /* closed */ } state.copy = null; } if (Lens) { Lens.off(); Lens.unhookFactory(); }
      if (panel && panel.parentNode) panel.parentNode.removeChild(panel); panel = null; delete win.__ERP_LENS; say('off restored=Y');
    };
    win.addEventListener('keydown', function (e) { if (e.altKey && (e.code === 'KeyL' || e.key === 'l')) { e.preventDefault(); if (panel) { state.shown = !state.shown; panel.style.display = state.shown ? 'block' : 'none'; } } });
    function start() {
      Lens = win.SqlLens; Lens.hookFactory(win); Lens.on({ cap: 20000, rowCap: 20, frames: 16, stackLimit: 30 });   /* §D12.3 P4: frames deep enough for Inspect's shared-path ranking */ build();
      timer = win.setInterval(function () { refresh(false); }, 700); refresh(true); say('installed lens=on root=' + (state.root || 'none'));
    }
    api.ready = win.fetch('/devtools/hover/erp_index.json?' + Date.now()).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }).then(function (ix) { state.root = ix && ix.root ? ix.root : null; })
      .then(function () { return win.SqlLens ? null : new Promise(function (res, rej) { var s = doc.createElement('script'); s.src = '/erp/sql_lens.js?' + Date.now(); s.onload = res; s.onerror = function () { rej(new Error('erp/sql_lens.js did not load')); }; doc.head.appendChild(s); }); })
      .then(start);
    win.__ERP_LENS = api; return api;
  }
  return { rowsFor: rowsFor, recordOf: recordOf, install: install };
});
