// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE - app.js: the glue of the /xls page (bim-compiler prompts/XLS_LOCAL_EDITOR.md §X6). READ the console: the §XLS-* lines are the evidence; a screenshot is not.
// One file, one rule: every edit goes through xlsx_patch.js IN PLACE (only the named parts change), every history entry through erp/sheet_history.js, every value shown comes from the file. Nothing leaves this page:
//   no request but the page's own files (sw.js), no account, no upload. The user's workbook is read with the File API and handed back with a download.
(function () {
  'use strict';
  var XP = XlsxPatch, SR = SheetRead, CALC = XlsCalc, RC = XlsRecalc, SH = SheetHistory, SA = SheetAddin, XH = XlsHistory, FE = XlsxFeatures;
  var $ = function (id) { return document.getElementById(id); };
  function log(s) { console.log(s); }
  XP.log = log;
  var S = { name: 'workbook.xlsx', orig: null, states: [], idx: -1, book: null, si: 0, view: null, hist: { state: 'none', lines: [], history: [] }, touched: new Map(), stale: new Map(), editing: false, busy: Promise.resolve(), sel: null, features: [], notice: '' };
  var grid = new XlsGrid($('grid'), { onSelect: function (r, c) { showCell(r, c); } });
  function heapMB() { return performance && performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function say(msg, cls) { var el = $('status'); el.textContent = msg; el.className = cls || ''; }
  function addrOf(r, c) { return XlsGrid.colName(c) + r; }
  function parseAddr(a) { var m = /^([A-Z]+)(\d+)$/.exec(a); if (!m) return null; var c = 0; for (var i = 0; i < m[1].length; i++) c = c * 26 + (m[1].charCodeAt(i) - 64); return { r: Number(m[2]), c: c }; }
  function cur() { return S.states[S.idx]; }

  // ── refusal panel: one plain sentence + the hand-off, file unchanged ──
  function refusal(res) {
    $('refusal').hidden = false; $('refusal').innerHTML = '<b>Not opened here.</b> ' + esc(res.say) + ' <span class="handoff">' + esc(res.handoff.charAt(0).toUpperCase() + res.handoff.slice(1)) + '.</span> <i>Your file has not been changed.</i>';
    log('§XLS-REFUSED reason=' + res.reason + ' say="' + res.say + '"');
  }
  function clearRefusal() { $('refusal').hidden = true; $('refusal').textContent = ''; }

  // ── open ──
  async function openBytes(bytes, name) {
    var t0 = performance.now(); clearRefusal();
    if (bytes.length > XP.LIMITS.zipBytes) { refusal(XP.refuse('too-large', Math.round(bytes.length / 1048576) + ' MB, the light tier takes up to ' + XP.LIMITS.zipBytes / 1048576 + ' MB', null)); return { ok: false, reason: 'too-large' }; }
    var u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), r = XP.sheets(u8);
    if (!r.ok) { refusal(r); return { ok: false, reason: r.reason }; }
    var book = SR.openBook(u8), vis = -1; book.sheets.forEach(function (s, i) { if (vis < 0 && s.state === 'visible') vis = i; }); if (vis < 0) vis = 0;
    if (book.sheets[vis].kind !== 'worksheet') { refusal(XP.refuse('not-a-worksheet', 'the first sheet is a ' + book.sheets[vis].kind, null)); return { ok: false, reason: 'not-a-worksheet' }; }
    var view = book.view(vis), z = book.z;
    if (z.by[book.sheets[vis].part].usize > XP.LIMITS.sheetBytes) { refusal(XP.refuse('too-large', 'the first sheet is ' + Math.round(z.by[book.sheets[vis].part].usize / 1048576) + ' MB inflated', null)); return { ok: false, reason: 'too-large' }; }
    if (view.maxRow > 1048000) { refusal(XP.refuse('sheet-full', null, null)); return { ok: false, reason: 'sheet-full' }; }
    S.name = name || 'workbook.xlsx'; S.orig = u8; S.states = [{ bytes: u8, note: 'as opened' }]; S.idx = 0; S.touched = new Map(); S.stale = new Map();
    var h = await XH.load(SH, SR, book); S.hist = h;
    await useBook(book, vis);
    var feats = FE.keptAsIs(u8); S.features = feats;
    renderPanel(); renderTabs(); renderKept(); renderNotice();
    var sheetBytes = z.by[book.sheets[vis].part].usize, ms = +(performance.now() - t0).toFixed(1);
    log('§XLS-OPEN name=withheld zipBytes=' + u8.length + ' sheetBytes=' + sheetBytes + ' rows=' + view.maxRow + ' sheets=' + book.sheets.length + ' history=' + h.state + ':' + h.entries + ' openMs=' + ms + ' msPerSheetMB=' + (sheetBytes ? +(ms / (sheetBytes / 1048576)).toFixed(1) : 0) + ' heapMB=' + heapMB() + ' domNodes=' + grid.nodes + ' keptAsIs=' + (FE.keptWords(feats) || 'nothing'));
    say('Opened ' + S.name + '. Click a cell to see its value; type to change it. Enter, Tab and the arrow keys move; Esc cancels.');
    $('app').classList.add('open'); grid.scroll.focus();
    return { ok: true, sheet: book.sheets[vis].name };
  }
  async function useBook(book, si) {
    var part = book.sheets[si] && book.sheets[si].part;   // a sheet part above the light-tier bound is never inflated: refused with the hand-off, the sheet on screen stays
    if (part && book.z.by[part] && book.z.by[part].usize > XP.LIMITS.sheetBytes && S.view) { refusal(XP.refuse('too-large', 'the sheet ' + book.sheets[si].name + ' is ' + Math.round(book.z.by[part].usize / 1048576) + ' MB inflated', null)); S.book = book; return; }
    S.book = book; S.si = si; S.view = book.view(si);
    if (!S.view.ok) { refusal(XP.refuse('not-a-worksheet', S.view.kind, null)); return; }
    var b = S.view.bounds();
    var prov = { rows: Math.max(b.rows + 50, 100), cols: Math.max(b.cols + 6, 26), text: function (r, c) { var cell = S.view.cell(r, c); return cell ? SR.display(S.book, cell) : ''; },
      cls: function (r, c) { var cell = S.view.cell(r, c), k = ''; if (cell) { if (cell.t === 'n' || (cell.t === 'b')) k += 'num'; if (cell.f !== null) k += ' fml'; if (S.stale.has(S.view.name + '!' + addrOf(r, c))) k += ' stale'; } return k; } };
    prov.rows = Math.min(prov.rows, 1048576); prov.cols = Math.min(prov.cols, 16384);
    var keep = S.sel; grid.setData(prov); if (keep && keep.si === si) grid.select(keep.r, keep.c); else showCell(1, 1);
  }
  function renderTabs() {
    var t = $('tabs'); t.innerHTML = '';
    S.book.sheets.forEach(function (s, i) {
      if (s.state !== 'visible' || s.name === XH.SHEET) return; var b = document.createElement('button'); b.className = 'tab' + (i === S.si ? ' on' : ''); b.textContent = s.name; b.title = s.kind === 'worksheet' ? 'Show this sheet' : 'This is a ' + s.kind + ', not a sheet of cells';
      b.disabled = s.kind !== 'worksheet'; b.addEventListener('click', function () { S.sel = null; useBook(S.book, i).then(renderTabs); }); t.appendChild(b);
    });
  }
  function renderKept() { var w = FE.keptWords(S.features); $('kept').textContent = w ? 'Kept as is (this page does not edit them): ' + w + '.' : ''; }

  // ── the cell under the cursor ──
  function showCell(r, c) {
    S.sel = { si: S.si, r: r, c: c }; var cell = S.view.cell(r, c), a = addrOf(r, c);
    $('addr').textContent = a;
    var f = cell && cell.f !== null ? (cell.f === '' ? '(shared formula)' : '=' + cell.f) : '', v = cell ? SR.display(S.book, cell) : '';
    $('fx-formula').textContent = f; $('fx-value').textContent = cell ? (v === '' ? '(empty)' : v) : '(empty)'; var st = S.stale.get(S.view.name + '!' + a);
    $('fx-stale').textContent = st ? 'stale: this formula needs a full app to recalculate (' + st + ')' : ''; $('fx-stale').hidden = !st;
    if (S.panelOpen) renderStory();
  }

  // ── typing -> a value for the engine ──
  var NUM = /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i;
  function typed(text, cell) {
    if (text === '') return { kind: 'clear' };
    if (text[0] === '=' && text.length > 1) return { kind: 'formula', formula: text.slice(1) };
    if (text[0] === "'") return { kind: 'set', value: text.slice(1) };
    if (/^(true|false)$/i.test(text)) return { kind: 'set', value: text.toLowerCase() === 'true' };
    if (NUM.test(text.trim())) return { kind: 'set', value: Number(text.trim()) };
    if (/^\d{4}-\d{2}-\d{2}$/.test(text.trim()) && cell && S.book.isDate(cell.s)) return { kind: 'date', date: text.trim() };
    return { kind: 'set', value: text };
  }

  // ── apply a batch of edits [{ sheet (name), cell, kind, value|formula|date }]: plan dependents, patch IN PLACE, record history, push the undo state ──
  function applyBatch(items, who, source) {
    return (S.busy = S.busy.then(function () { return doApply(items, who, source); }).catch(function (e) { log('§XLS-ERROR ' + (e && e.stack || e)); say('Something went wrong and nothing was changed: ' + (e && e.message || e), 'bad'); return { ok: false, error: String(e && e.message || e) }; }));
  }
  async function doApply(items, who, source) {
    var t0 = performance.now(), st = cur(), bytes = st.bytes, book = S.book, bySheet = Object.create(null);
    items.forEach(function (it) { var si = -1; book.sheets.forEach(function (s, i) { if (s.name === it.sheet) si = i; }); if (si < 0) throw new Error('no sheet ' + it.sheet); it.si = si; var a = parseAddr(it.cell); if (!a) throw new Error('bad address ' + it.cell); it.r = a.r; it.c = a.c; (bySheet[si] = bySheet[si] || []).push(it); });
    // dependents, per edited sheet
    var edits = [], stale = [], plans = [];
    Object.keys(bySheet).forEach(function (k) {
      var si = Number(k), v = book.view(si), list = bySheet[k];
      var re = list.map(function (it) { return it.kind === 'formula' ? { r: it.r, c: it.c, formula: it.formula } : { r: it.r, c: it.c, value: it.kind === 'clear' ? null : it.kind === 'date' ? XP.dateSerial(it.date, book.date1904) : it.value }; });
      var plan = RC.plan(book, si, re, { log: log }); plans.push({ si: si, plan: plan, list: list });
      list.forEach(function (it) {
        var set = it.kind === 'clear' ? null : it.kind === 'date' ? { date: it.date } : it.kind === 'formula' ? { formula: it.formula, value: plan.own[it.cell] } : it.value;
        edits.push({ sheet: si + 1, cell: it.cell, set: set });
      });
      plan.updates.forEach(function (u) { edits.push({ sheet: si + 1, cell: u.cell, set: { recache: u.value } }); });
      plan.stale.forEach(function (s) { stale.push(s); });
      if (plan.own) Object.keys(plan.own).forEach(function (k2) { if (plan.own[k2] === undefined) stale.push({ sheet: v.name, cell: k2, why: 'this formula is outside what the page can calculate' }); });
    });
    var res = XP.patch(bytes, edits, {});
    if (!res.ok) { refusal(res); say('Not changed. ' + res.say + ' ' + res.handoff.charAt(0).toUpperCase() + res.handoff.slice(1) + '.', 'bad'); return { ok: false, reason: res.reason, say: res.say }; }
    if (res.noop) { say('Nothing changed: that cell already holds that.'); return { ok: true, noop: true }; }
    clearRefusal();
    var out = res.bytes, userOps = res.ops.filter(function (o) { return !o.recache && !o.noop; }), entry = null, histNote = '';
    if (S.hist.state === 'broken') histNote = ' The history in this file does not verify, so this edit is not recorded (Save a clean copy starts fresh).';
    else if (userOps.length) {
      var rec = await XH.record(SH, S.hist.history, userOps, who, new Date().toISOString());
      if (rec.verdict === 'RECORDED') {
        entry = rec.entry; var hist2 = S.hist.history.concat([entry]), lines2 = S.hist.lines.concat([rec.line]);
        var hs = XP.setHiddenSheet(out, XH.SHEET, XH.rows(SA, lines2)); if (!hs.ok) throw new Error('history sheet: ' + hs.say);
        out = hs.bytes; S.hist = { state: 'ok', lines: lines2, history: hist2, entries: lines2.length };
      }
    }
    // session state: whole-file bytes (undo = the previous bytes), capped
    S.states = S.states.slice(0, S.idx + 1); S.states.push({ bytes: out, note: source || 'edit', hist: S.hist }); S.idx = S.states.length - 1; trimStates();
    // touched cells per part (for "Changed in your file: sheet1.xml (3 cells)")
    var nb = SR.openBook(out);
    edits.forEach(function (e) { var part = nb.sheets[e.sheet - 1] && nb.sheets[e.sheet - 1].part; if (part) { var s = S.touched.get(part) || new Set(); s.add(e.cell); S.touched.set(part, s); } });
    // stale flags: the plan's own reasons, kept for the cells still holding stale values
    var newStale = new Map(S.stale); edits.forEach(function (e) { newStale.delete(book.sheets[e.sheet - 1].name + '!' + e.cell); }); stale.forEach(function (x) { newStale.set(x.sheet + '!' + x.cell, x.why); }); S.stale = newStale;
    S.hist.entries = S.hist.lines.length;
    await useBook(nb, S.si); renderTabs(); renderPanel(); renderNotice();
    var cells = items.length, upd = plans.reduce(function (n, p) { return n + p.plan.updates.length; }, 0), ms = +(performance.now() - t0).toFixed(1);
    var sheetBytes = nb.z.by[nb.sheets[S.si].part] ? nb.z.by[nb.sheets[S.si].part].usize : 0;
    log('§XLS-EDIT source=' + (source || 'typed') + ' cells=' + cells + ' recalculated=' + upd + ' stale=' + stale.length + ' changed=' + res.changed.modified.join(',') + (res.changed.deleted.length ? ' deleted=' + res.changed.deleted.join(',') : '') + ' history=' + (entry ? '#' + entry.seq : 'none') + ' zipBytes=' + out.length + ' ms=' + ms + ' msPerSheetMB=' + (sheetBytes ? +(ms / (sheetBytes / 1048576)).toFixed(1) : 0) + ' heapMB=' + heapMB() + ' undoDepth=' + S.idx);
    var m = 'Changed ' + cells + (cells === 1 ? ' cell' : ' cells'); if (upd) m += ' and refreshed ' + upd + ' formula' + (upd === 1 ? '' : 's') + ' that depend' + (upd === 1 ? 's' : '') + ' on ' + (cells === 1 ? 'it' : 'them'); m += '.';
    if (stale.length) m += ' ' + stale.length + ' formula' + (stale.length === 1 ? '' : 's') + ' could not be recalculated here: ' + (stale.length === 1 ? 'it keeps' : 'they keep') + ' the file\'s old value and ' + (stale.length === 1 ? 'is' : 'are') + ' marked stale until a full app recalculates (the file is set to recalculate when opened).';
    say(m + histNote + ' Ctrl+Z undoes it.', stale.length ? 'warn' : '');
    return { ok: true, entry: entry && entry.seq, updates: upd, stale: stale.length, changed: res.changed };
  }
  function trimStates() {   // whole-file undo: keep the most recent states within 192 MiB in all (the oldest go; the page says so)
    var total = 0, keepFrom = 0, i; for (i = S.states.length - 1; i >= 0; i--) { total += S.states[i].bytes.length; if (total > 192 * 1048576 && i < S.states.length - 1) { keepFrom = i + 1; break; } }
    if (keepFrom > 0) { S.states = S.states.slice(keepFrom); S.idx = S.states.length - 1; log('§XLS-UNDO-TRIMMED kept=' + S.states.length); }
  }
  async function stateChanged(note) {
    var st = cur(), nb = SR.openBook(st.bytes); S.hist = st.hist || (await XH.load(SH, SR, nb)); await useBook(nb, Math.min(S.si, nb.sheets.length - 1)); renderTabs(); renderPanel(); renderNotice(); say(note);
  }
  async function undo() { if (S.idx <= 0) { say('Nothing to undo.'); return; } S.idx--; recomputeStale(); await stateChanged('Undone. The file is back to how it was before that change.'); log('§XLS-UNDO depth=' + S.idx); }
  async function redo() { if (S.idx >= S.states.length - 1) { say('Nothing to redo.'); return; } S.idx++; await stateChanged('Redone.'); log('§XLS-REDO depth=' + S.idx); }
  function recomputeStale() { /* stale marks belong to the last edit only; after an undo they are re-derived on the next edit */ S.stale = new Map(); }

  // ── the "Changed in your file" line (by RAW bytes against the file as opened) ──
  function renderNotice() {
    var el = $('changed'); if (S.idx <= 0) { el.textContent = 'No changes yet. Your file is exactly as you opened it.'; $('dl').disabled = false; return; }
    var d = XP.partsDiff(S.orig, cur().bytes), names = [], nb = S.book, sheetPart = Object.create(null); nb.sheets.forEach(function (s) { if (s.part) sheetPart[s.part] = s; });
    d.modified.concat(d.added).forEach(function (n) {
      var s = sheetPart[n]; if (s && s.name === XH.SHEET) names.push('the hidden history sheet'); else if (s) { var k = S.touched.get(n); names.push(n.replace(/^xl\/worksheets\//, '') + (k ? ' (' + k.size + (k.size === 1 ? ' cell)' : ' cells)') : '')); }
      else names.push(n.replace(/^xl\/(_rels\/)?/, '').replace(/^\[/, '[')); });
    d.deleted.forEach(function (n) { names.push(n.replace(/^xl\//, '') + ' (removed; a full app rebuilds it)'); });
    var rest = d.total - d.modified.length - d.added.length; if (d.identical !== rest) rest = d.identical;
    el.textContent = 'Changed in your file: ' + names.join(', ') + '. Everything else (' + d.identical + ' of ' + d.total + ' parts) is byte-for-byte yours.';
    log('§XLS-CHANGED modified=' + d.modified.join(',') + ' added=' + (d.added.join(',') || '-') + ' deleted=' + (d.deleted.join(',') || '-') + ' identical=' + d.identical + ' total=' + d.total);
  }

  // ── editing: the one input over the cell ──
  var ed = document.createElement('input'); ed.className = 'g-edit'; ed.setAttribute('aria-label', 'Cell content'); ed.spellcheck = false; ed.autocomplete = 'off'; ed.hidden = true; grid.size.appendChild(ed);
  function startEdit(initial) {
    if (!S.view || !S.view.ok) return; var r = grid.selR, c = grid.selC, cell = S.view.cell(r, c);
    var base = cell ? (cell.f !== null && cell.f !== '' ? '=' + cell.f : cell.t === 'str' && cell.v !== null && (NUM.test(String(cell.v).trim()) || /^(true|false)$/i.test(String(cell.v)) || cell.v === '') ? "'" + cell.v : SR.display(S.book, cell)) : '';
    if (cell && cell.f === '') base = '';
    S.editing = true; ed.hidden = false; ed.style.top = ((r - 1) * XlsGrid.ROW_H) + 'px'; ed.style.left = ((c - 1) * XlsGrid.COL_W) + 'px'; ed.style.height = (XlsGrid.ROW_H - 1) + 'px'; ed.value = initial !== undefined ? initial : base; ed.dataset.orig = base; ed.focus();
    if (initial === undefined) ed.select();
  }
  function endEdit() { S.editing = false; ed.hidden = true; ed.value = ''; grid.scroll.focus(); }
  async function commitEdit(move) {
    if (!S.editing) return; var text = ed.value, orig = ed.dataset.orig, r = grid.selR, c = grid.selC; endEdit();
    if (text !== orig) { var cell = S.view.cell(r, c), t = typed(text, cell), it = { sheet: S.view.name, cell: addrOf(r, c), kind: t.kind, value: t.value, formula: t.formula, date: t.date }; await applyBatch([it], $('who').value.trim() || 'unknown', 'typed'); }
    if (move === 'down') grid.select(r + 1, c); else if (move === 'right') grid.select(r, c + 1); else if (move === 'left') grid.select(r, c - 1); else showCell(r, c);
  }
  ed.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); commitEdit(e.shiftKey ? 'up' : 'down'); }
    else if (e.key === 'Tab') { e.preventDefault(); commitEdit(e.shiftKey ? 'left' : 'right'); }
    else if (e.key === 'Escape') { e.preventDefault(); endEdit(); say('Cancelled. Nothing was changed.'); }
    e.stopPropagation();
  });
  ed.addEventListener('blur', function () { if (S.editing) commitEdit(null); });
  grid.scroll.addEventListener('keydown', function (e) {
    if (S.editing) return; var r = grid.selR, c = grid.selC, k = e.key, mod = e.ctrlKey || e.metaKey;
    if (mod && (k === 'z' || k === 'Z')) { e.preventDefault(); (e.shiftKey ? redo : undo)(); return; }
    if (mod && (k === 'y' || k === 'Y')) { e.preventDefault(); redo(); return; }
    if (mod || e.altKey) return;
    if (k === 'ArrowDown') { e.preventDefault(); grid.select(r + 1, c); } else if (k === 'ArrowUp') { e.preventDefault(); grid.select(r - 1, c); } else if (k === 'ArrowRight') { e.preventDefault(); grid.select(r, c + 1); } else if (k === 'ArrowLeft') { e.preventDefault(); grid.select(r, c - 1); }
    else if (k === 'Tab') { e.preventDefault(); grid.select(r, c + (e.shiftKey ? -1 : 1)); } else if (k === 'PageDown') { e.preventDefault(); grid.select(r + grid.pageRows(), c); } else if (k === 'PageUp') { e.preventDefault(); grid.select(r - grid.pageRows(), c); }
    else if (k === 'Home') { e.preventDefault(); grid.select(r, 1); } else if (k === 'Enter' || k === 'F2') { e.preventDefault(); startEdit(); }
    else if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); applyBatch([{ sheet: S.view.name, cell: addrOf(r, c), kind: 'clear' }], $('who').value.trim() || 'unknown', 'typed'); }
    else if (k.length === 1) { e.preventDefault(); startEdit(k); }
  });
  grid.scroll.addEventListener('pointerdown', function (e) { var h = grid.cellAt(e); if (h) { if (S.editing) commitEdit(null); grid.select(h.r, h.c); grid.scroll.focus(); } });
  grid.scroll.addEventListener('dblclick', function (e) { var h = grid.cellAt(e); if (h) { grid.select(h.r, h.c); startEdit(); } });

  // ── history panel ──
  S.panelOpen = false; S.pick = null;
  function renderPanel() {
    var h = S.hist, el = $('hist-list'), sz = XH.size(h.lines, h.history);
    var head = h.state === 'broken' ? 'The history carried in this file does not verify (entry ' + h.brokenAt + ' of ' + h.entries + ': ' + h.why + '). It is left as it is; edits are not recorded in it.' : h.state === 'none' ? 'No history yet. Your first change starts one; it is kept inside the file as a hidden sheet.' : 'History: ' + h.entries + (h.entries === 1 ? ' line' : ' lines') + ' (' + sz.edits + ' edits), verified, kept inside the file as the hidden sheet ' + XH.SHEET + '. Times are as recorded by this device\'s clock.';
    $('hist-head').textContent = head;
    $('hist-size').textContent = h.state === 'ok' ? 'Size: ' + (sz.bytes / 1024).toFixed(1) + ' KiB of ' + XH.LIMIT.bytes / 1024 + ' KiB, ' + h.lines.length + ' of ' + XH.LIMIT.entries + ' lines.' + (sz.over ? ' It is over the limit: a checkpoint squashes old entries into one (you choose; nothing is squashed on its own).' : '') : '';
    $('hist-size').className = sz.over ? 'warn' : '';
    var rows = []; h.history.slice().reverse().forEach(function (e) { rows.push('<li data-seq="' + e.seq + '" class="' + (S.pick === e.seq ? 'on' : '') + '" tabindex="0"><b>#' + e.seq + '</b> ' + esc(e.actor) + ' <span class="t">' + esc(XH.time(e)) + '</span> <span class="n">' + esc(XH.entryWords(e)) + '</span></li>'); });
    el.innerHTML = rows.join(''); renderDetail(); renderStory();
    $('hist-open').textContent = 'History' + (h.entries ? ' (' + h.entries + ')' : '');
  }
  function renderDetail() {
    var h = S.hist.history, e = h.filter(function (x) { return x.seq === S.pick; })[0], d = $('hist-detail'), b1 = $('hist-rewind'), b2 = $('hist-cp');
    if (!e) { d.innerHTML = '<i>Select an entry to see its cells, rewind to it, or checkpoint up to it.</i>'; b1.disabled = true; b2.disabled = true; return; }
    var ops = e.payload.ops.slice(0, 30).map(function (o) { return '<div><code>' + esc(o.sheet + '!' + o.cell) + '</code>: ' + esc(show(o.before)) + ' &rarr; ' + esc(show(o.after)) + '</div>'; }).join('');
    d.innerHTML = '<b>#' + e.seq + '</b> by ' + esc(e.actor) + ', recorded by this device\'s clock at ' + esc(XH.time(e)) + '<br>' + ops + (e.payload.ops.length > 30 ? '<div>... and ' + (e.payload.ops.length - 30) + ' more cells</div>' : '');
    var pts = XH.rewindPoints(S.hist.history); b1.disabled = S.hist.state !== 'ok' || pts.indexOf(e.seq) < 0; b2.disabled = S.hist.state !== 'ok' || S.hist.history.indexOf(e) < 0;
    b1.title = b1.disabled ? 'This point was squashed into a checkpoint and can no longer be restored' : 'Make a new entry that puts every cell changed after this one back as it was here. Nothing is deleted.';
  }
  function show(c) { return c === null || c === undefined ? '(empty)' : (c.f ? '=' + c.f + ' ' : '') + (c.v === null || c.v === undefined ? '' : String(c.v)); }
  function renderStory() {
    var el = $('hist-story'); if (!S.view || !S.sel || S.hist.state !== 'ok') { el.textContent = ''; return; }
    var a = addrOf(S.sel.r, S.sel.c), st = SH.cellStory(S.hist.history, S.view.name, a);
    el.innerHTML = '<b>Story of ' + a + '</b>' + (st.length ? '' : ': no recorded change') + st.map(function (x) { return '<div>#' + x.seq + ' ' + esc(String(x.at).slice(0, 16).replace('T', ' ')) + ' ' + esc(x.actor) + ': ' + esc(show(x.before)) + ' &rarr; ' + esc(show(x.after)) + (x.typedOverFormula ? ' (typed over a formula)' : '') + '</div>'; }).join('');
  }
  $('hist-open').addEventListener('click', function () { S.panelOpen = !S.panelOpen; $('side').hidden = !S.panelOpen; if (S.panelOpen) renderPanel(); });
  $('hist-list').addEventListener('click', function (e) { var li = e.target.closest('li'); if (li) { S.pick = Number(li.dataset.seq); renderPanel(); } });
  $('hist-rewind').addEventListener('click', function () {
    var n = S.pick; if (n === null) return; var plan = XH.rewindPlan(S.hist.history, n), items = [];
    plan.edits.forEach(function (x) { var t = x.target; items.push(t === null || t === undefined ? { sheet: x.sheet, cell: x.cell, kind: 'clear' } : t.f ? { sheet: x.sheet, cell: x.cell, kind: 'formula', formula: t.f } : t.v === null ? { sheet: x.sheet, cell: x.cell, kind: 'clear' } : { sheet: x.sheet, cell: x.cell, kind: 'set', value: t.v }); });
    if (!items.length) { say('Nothing to rewind: no cell changed after that entry.'); return; }
    applyBatch(items, $('who').value.trim() || 'unknown', 'rewind to #' + n).then(function (r) { if (r.ok) say('Rewound to after entry #' + n + ' as a NEW entry; the earlier entries are all still there.' + (plan.skipped.length ? ' ' + plan.skipped.length + ' cell(s) could not be restored: ' + plan.skipped[0].why + '.' : '')); });
  });
  $('hist-cp').addEventListener('click', async function () {
    var k = S.hist.history.map(function (e) { return e.seq; }).indexOf(S.pick) + 1; if (k < 1) return;
    var r = await SH.checkpoint(S.hist.history, k, $('who').value.trim() || 'unknown', new Date().toISOString());
    if (r.verdict !== 'RECORDED') { say('Not squashed: ' + r.why + '.', 'bad'); return; }
    var hs = XP.setHiddenSheet(cur().bytes, XH.SHEET, XH.rows(SA, r.lines)); if (!hs.ok) { say(hs.say, 'bad'); return; }
    S.hist = { state: 'ok', lines: r.lines, history: r.history, entries: r.lines.length }; S.states = S.states.slice(0, S.idx + 1); S.states.push({ bytes: hs.bytes, note: 'checkpoint', hist: S.hist }); S.idx++; S.pick = null;
    await stateChanged('');
    log('§XLS-CHECKPOINT squashed=' + r.squashed + ' linesBefore=' + r.before + ' linesAfter=' + r.after + ' bytes=' + XH.bytesOf(r.lines));
    say('Squashed the first ' + k + ' entries into one checkpoint. Rewinding to a point inside them is no longer possible; later entries are unchanged. Ctrl+Z undoes it.');
  });

  // ── download / clean copy ──
  function saveAs(bytes, filename) { var b = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); }
  function outName(suffix) { return S.name.replace(/\.xlsx$/i, '') + (suffix || '') + '.xlsx'; }
  $('dl').addEventListener('click', function () { if (!S.orig) return; saveAs(cur().bytes, outName(S.idx > 0 ? '_edited' : '')); log('§XLS-DOWNLOAD bytes=' + cur().bytes.length + ' history=' + S.hist.entries); say('Downloaded ' + outName(S.idx > 0 ? '_edited' : '') + (S.hist.state === 'ok' && S.hist.entries ? ' with its history inside. To share without the history, use Save a clean copy.' : '.')); });
  $('clean').addEventListener('click', function () {
    if (!S.orig) return; var r = XP.cleanCopy(cur().bytes, XH.SHEET); if (!r.ok) { say(r.say, 'bad'); return; }
    var d = XP.partsDiff(S.orig, r.bytes); saveAs(r.bytes, outName('_clean')); S.cleanLast = r.bytes;
    log('§XLS-CLEAN-COPY bytes=' + r.bytes.length + ' historyRemoved=' + (r.notes.indexOf('history-sheet-removed') >= 0) + ' orphanStringsBlanked=' + r.blanked);
    say('Saved a clean copy: the history sheet is not in it' + (r.blanked ? ', and ' + r.blanked + ' leftover text string' + (r.blanked === 1 ? '' : 's') + ' no cell uses any more ' + (r.blanked === 1 ? 'was' : 'were') + ' emptied' : '') + '. Its history starts a new chain. Your open session is unchanged.');
  });
  $('undo').addEventListener('click', undo); $('redo').addEventListener('click', redo);
  $('pick').addEventListener('change', function (e) { var f = e.target.files[0]; if (f) readFile(f); e.target.value = ''; });
  $('open').addEventListener('click', function () { $('pick').click(); });
  function readFile(f) { if (f.size > XP.LIMITS.zipBytes) { refusal(XP.refuse('too-large', Math.round(f.size / 1048576) + ' MB, the light tier takes up to ' + XP.LIMITS.zipBytes / 1048576 + ' MB', null)); return; } f.arrayBuffer().then(function (ab) { return openBytes(new Uint8Array(ab), f.name); }); }
  document.addEventListener('dragover', function (e) { e.preventDefault(); $('drop').classList.add('over'); });
  document.addEventListener('dragleave', function () { $('drop').classList.remove('over'); });
  document.addEventListener('drop', function (e) { e.preventDefault(); $('drop').classList.remove('over'); var f = e.dataTransfer && e.dataTransfer.files[0]; if (f) readFile(f); });
  $('who').value = (function () { try { return localStorage.getItem('xls.who') || ''; } catch (e) { return ''; } })();
  $('who').addEventListener('change', function () { try { localStorage.setItem('xls.who', $('who').value); } catch (e) { /* private mode */ } });

  // ── the surface the witnesses read (values, not pixels) ──
  window.XLS = {
    open: openBytes, edit: function (sheet, cell, text, who) { var a = parseAddr(cell), c = S.book.view(S.book.sheets.map(function (s) { return s.name; }).indexOf(sheet)).cell(a.r, a.c), t = typed(text, c); return applyBatch([{ sheet: sheet, cell: cell, kind: t.kind, value: t.value, formula: t.formula, date: t.date }], who || 'witness', 'typed'); },
    undo: undo, redo: redo, bytes: function () { return cur().bytes; }, original: function () { return S.orig; },
    info: function () { return { sheet: S.view && S.view.name, sel: S.sel && addrOf(S.sel.r, S.sel.c), depth: S.idx, states: S.states.length, history: { state: S.hist.state, entries: S.hist.entries, lines: S.hist.lines.length }, stale: Array.from(S.stale.keys()), editing: S.editing, nodes: grid.nodes, renders: grid.renders, lastRenderMs: grid.lastMs, heapMB: heapMB(), notice: $('changed').textContent, kept: $('kept').textContent, status: $('status').textContent, hist: S.hist.history }; },
    cellText: function (r, c) { return S.view ? (S.view.cell(r, c) ? SR.display(S.book, S.view.cell(r, c)) : '') : null; }, clean: function () { return XP.cleanCopy(cur().bytes, XH.SHEET); }, cleanLast: function () { return S.cleanLast; },
    historyLines: function () { return S.hist.lines.slice(); }, setHistoryLinesForTest: null, state: S
  };
  log('§XLS-BOOT engine=' + typeof XP.patch + ' reader=' + typeof SR.openBook + ' calc=' + typeof CALC.evaluate + ' history=' + typeof SH.record + ' checkpoint=' + typeof SH.checkpoint + ' chunks=' + typeof SA.splitLine + ' zlib=' + (typeof XHost !== 'undefined' ? 'sync-js' : 'node'));
})();
