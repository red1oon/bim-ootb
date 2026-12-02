// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE - history.js: the page's history, light and housekeepable (bim-compiler prompts/XLS_LOCAL_EDITOR.md §X5.4, §X6.2 R8-R12). DELTAS, never versions: each entry holds only the cells it changed (before / after);
//   the file itself is the current state. The chain is made and verified ONLY by erp/sheet_history.js (handed in as SH): this file holds no hashing and no entry format. The lines live in the hidden sheet `_door_history` (the sheet
//   add-ins' own convention: one entry per row, cut into chunks across columns, host_shim.js splitLine), written in place by xlsx_patch.js setHiddenSheet.
// Times are "recorded by this device's clock" (never proof of when). No signing, no anchor. Host-neutral (browser + node, UMD).
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.XlsHistory = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var H = {}, SHEET = '_door_history', LIMIT = { bytes: 512 * 1024, entries: 1000 };
  H.SHEET = SHEET; H.LIMIT = LIMIT;
  function addrOf(cell) { var m = /^([A-Z]+)(\d+)$/.exec(cell) || ['', 'A', '0'], c = 0; for (var i = 0; i < m[1].length; i++) c = c * 26 + (m[1].charCodeAt(i) - 64); return [Number(m[2]), c]; }

  // the carried history of a book: read the hidden sheet through the read side, verify with the S9 engine. -> { state: 'none'|'ok'|'broken', lines, history, entries, why, brokenAt }
  H.load = async function (SH, SR, book) {
    var idx = -1; book.sheets.forEach(function (s, i) { if (s.name === SHEET) idx = i; });
    if (idx < 0) return { state: 'none', lines: [], history: [], entries: 0 };
    var v = book.view(idx), lines = [];
    if (!v.ok) return { state: 'broken', lines: [], history: [], entries: 0, why: 'the history sheet is not a worksheet', brokenAt: 1 };
    v.rowNum.forEach(function (n) { var cells = v.row(n); if (!cells.length) return; var s = ''; cells.forEach(function (c) { s += c.v === null || c.v === undefined ? '' : String(c.v); }); if (s !== '') lines.push(s); });
    if (!lines.length) return { state: 'none', lines: [], history: [], entries: 0 };
    var r = await SH.verify(lines);
    if (!r.ok) return { state: 'broken', lines: lines, history: [], entries: lines.length, why: r.why, brokenAt: r.brokenAt };
    return { state: 'ok', lines: lines, history: lines.map(function (l) { return JSON.parse(l); }), entries: lines.length };
  };
  // one entry for the ops of an edit (engine ops: { sheet, cell, before, after }); recalculated dependents are NOT recorded (they follow from the edit). -> { verdict, entry, line }
  H.record = async function (SH, history, ops, actor, at) {
    var prev = {}, next = {};
    ops.forEach(function (o) { if (o.recache || o.noop) return; (prev[o.sheet] = prev[o.sheet] || {})[o.cell] = o.before; (next[o.sheet] = next[o.sheet] || {})[o.cell] = o.after; });
    return SH.record(history, prev, next, actor, at);
  };
  // the rows the hidden sheet holds: one entry per row, chunks across columns
  H.rows = function (SA, lines) { return lines.map(function (l) { return SA.splitLine(SA.escapeAstral(l), SA.CELL_LIMIT); }); };
  H.bytesOf = function (lines) { var n = 0; lines.forEach(function (l) { n += l.length + 1; }); return n; };
  H.size = function (lines, history) { var b = H.bytesOf(lines), n = 0; history.forEach(function (e) { n += e.meta && e.meta.checkpoint ? e.meta.checkpoint.entries : 1; }); return { lines: lines.length, bytes: b, edits: n, over: lines.length > LIMIT.entries || b > LIMIT.bytes }; };
  // REWIND points: after entry n (n = its seq) or before the whole history (0). A checkpoint hides every point inside the squashed range.
  H.rewindPoints = function (history) { var out = [0], first = history[0], lo = first && first.meta && first.meta.checkpoint ? first.seq : 0; history.forEach(function (e) { if (e.seq >= lo && e.seq > 0) out.push(e.seq); }); return out.filter(function (n, i, a) { return a.indexOf(n) === i; }); };
  // the cells that differ between "now" and the state after entry n, as edits for the engine: value at n = the BEFORE of the first op after n that touches the cell.
  //   -> { edits: [{ sheet, cell, target: {v,f}|null }], skipped: [{ sheet, cell, why }] }   a cell whose recorded formula is a shared-formula follower ("(shared)") cannot be restored: reported.
  H.rewindPlan = function (history, n) {
    var seen = Object.create(null), edits = [], skipped = [];
    history.forEach(function (e) { if (e.seq <= n && !(e.meta && e.meta.checkpoint && n === 0)) return; e.payload.ops.forEach(function (o) { var k = o.sheet + '!' + o.cell; if (seen[k]) return; seen[k] = 1; edits.push({ sheet: o.sheet, cell: o.cell, target: o.before }); }); });
    edits = edits.filter(function (x) { if (x.target && x.target.f === '(shared)') { skipped.push({ sheet: x.sheet, cell: x.cell, why: 'its formula was shared with other cells and was not recorded in full' }); return false; } return true; });
    edits.sort(function (a, b) { var x = addrOf(a.cell), y = addrOf(b.cell); return x[0] - y[0] || x[1] - y[1]; });
    return { edits: edits, skipped: skipped };
  };
  H.shortWho = function (e) { return e.actor; };
  H.time = function (e) { return String(e.at).slice(0, 19).replace('T', ' '); };
  H.entryWords = function (e) {
    if (e.meta && e.meta.checkpoint) { var c = e.meta.checkpoint; return 'Checkpoint: ' + c.entries + ' earlier entries squashed (' + c.actors.join(', ') + '; ' + String(c.first).slice(0, 10) + ' to ' + String(c.last).slice(0, 10) + '), net change of ' + e.payload.ops.length + ' cells; head hash was ' + String(c.headHash).slice(0, 12); }
    return e.payload.ops.length + (e.payload.ops.length === 1 ? ' cell' : ' cells');
  };
  return H;
});
