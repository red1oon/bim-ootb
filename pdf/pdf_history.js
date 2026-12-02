// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// pdf_history.js - the ONE owner of "the history of this file": the S9 lines travel INSIDE the downloaded PDF (an embedded file,
//   _door_history.jsonl) and inside the downloaded .xlsx (the hidden sheet _door_history, the Excel menu's own row-of-chunks convention).
// Implementing bim-compiler prompts/PDF_EDITOR.md §4.5 - Witness: W-PDF-HISTORY (pdf/tests/witness_pdf_history.js).
// No second log format: every entry is made and verified by erp/sheet_history.js (handed in as SH); the reader (RR) and the writer (PW)
//   are handed in too, so this file holds no PDF and no hashing code of its own.
// check(SH, RR, lines, items) -> { state:'none'|'ok'|'broken'|'mismatch', ... }   the carried history, verified AND bound to the numbers on the page
// facts(checkResult) -> the same, as plain facts for the Verify panel (F2a): entries, first/last actor+time, genesis/head fingerprints, first differing cell
// adopt(checkResult, lines) -> { history, lines, snap, brk } - continue the chain, or start over with the break to record
// start(SH, RR, history, snap, R, page, brk, actor, at) -> the page's sheet as first read: the genesis entry, or an entry that adds this page
// save(PW, bytes, lines) -> the PDF with the lines inside        toWorkbook(XLSX, wb, lines, split, limit) -> the .xlsx with the hidden sheet
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.PdfHistory = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var NAME = '_door_history.jsonl', SHEET = '_door_history', BREAK = '_door_break';
  function log(s) { if (typeof console !== 'undefined') console.log(s); }
  function sheetOf(page) { return Number(page) > 1 ? 'Report p' + Number(page) : 'Report'; }
  // the sheet that holds the texts changed OUTSIDE a table on one page (a run's index restarts on every page, so each page has its own sheet; page 1 keeps '_door_text' exactly as before)
  function textSheetOf(page) { return Number(page) > 1 ? '_door_text p' + Number(page) : '_door_text'; /*MUT-TEXTSHEET*/ }
  // the sheet that holds the picture changes of one page (E3a): the cell is A<image object number before the edit>, which does not shift when another picture is added or removed
  function pictureSheetOf(page) { return Number(page) > 1 ? '_door_pic p' + Number(page) : '_door_pic'; }
  // E2 (prompts/PDF_EDITING_BASICS.md R8): the sheet that holds the texts ADDED to one page (one row per addition: A = the text, B = where and how); page 1 '_door_add', then '_door_add p<N>'
  function addSheetOf(page) { return Number(page) > 1 ? '_door_add p' + Number(page) : '_door_add'; /*MUT-ADDSHEET*/ }
  // E4 (bim-compiler prompts/PDF_EDITING_BASICS.md E4.2 R9): the sheet that records the form fields filled in this file: cell A<n> = the field's full name, B<n> = its value as a STRING (never parsed: 007 stays 007)
  // F4 (bim-compiler prompts/PDF_EDITING_BASICS.md F4.1 item 2): the value 90.52 does not say the cell printed "90,52", not "90,5200". An entry that changes number cells therefore carries, in its own meta (inside its hash),
  //   what each of them printed BEFORE: meta.was = { "<sheet>": { "<cell>": "<printed text>" } }. wasMeta(sheet, { cell: text }) -> the meta to hand to the recorder, or {} when there is none.
  function wasMeta(sheet, texts) { var o = {}; Object.keys(texts || {}).forEach(function (c) { if (texts[c] != null) o[c] = String(texts[c]); }); if (!Object.keys(o).length) return {}; var w = {}; w[sheet] = o; return { was: w }; }
  function formSheet() { return '_door_form'; }
  function formText(v) { return Array.isArray(v) ? v.join('; ') : typeof v === 'string' ? v : String(v); }
  async function formEntry(SH, history, snap, changes, actor, at) {
    var next = {}; Object.keys(snap || {}).forEach(function (s) { next[s] = Object.assign({}, snap[s]); });
    var sh = next[formSheet()] = next[formSheet()] || {}; /*MUT-NOFORMREC*/
    (changes || []).forEach(function (c) {
      if (c.was !== undefined && !sh['A' + c.n] && keepOrigin(formSheet(), formText(c.was), c.kind)) sh['C' + c.n] = { v: originValue(formText(c.was)), f: null };   // F4.2 R1/1: what the field held BEFORE its first record, kept in the same entry (the scrubber's inverse writes it back)
      sh['A' + c.n] = { v: String(c.name), f: null }; sh['B' + c.n] = { v: formText(c.value), f: null };
    });
    var r = await SH.record(history, snap, next, actor, at);
    return { verdict: r.verdict, entry: r.entry, line: r.line, snapshot: next };
  }
  // F4 (bim-compiler prompts/PDF_EDITING_BASICS.md F4.2 R6): what a sheet of the history IS, from its name - the inverse of sheetOf / textSheetOf / addSheetOf / pictureSheetOf / formSheet, so no second place knows the names
  //   -> { kind: 'cell'|'text'|'add'|'pic'|'form'|'marks'|'break'|'organise'|'other', page }
  function kindOfSheet(name) {
    var n = String(name), m;
    if ((m = /^Report(?: p([1-9]\d*))?$/.exec(n))) return { kind: 'cell', page: Number(m[1] || 1) };
    if ((m = /^_door_text(?: p([1-9]\d*))?$/.exec(n))) return { kind: 'text', page: Number(m[1] || 1) };
    if ((m = /^_door_add(?: p([1-9]\d*))?$/.exec(n))) return { kind: 'add', page: Number(m[1] || 1) };
    if ((m = /^_door_pic(?: p([1-9]\d*))?$/.exec(n))) return { kind: 'pic', page: Number(m[1] || 1) };
    if (n === formSheet()) return { kind: 'form', page: 0 };
    if (n === '_door_tags') return { kind: 'marks', page: 0 };
    if (n === BREAK) return { kind: 'break', page: 0 };
    if (n === '_door_organise') return { kind: 'organise', page: 0 };
    return { kind: 'other', page: 0 };
  }
  // the cell that keeps the value a cell had BEFORE its first record, on the same sheet: text runs and pictures A<n> -> B<n>, a form field's A<n> -> C<n> (B<n> is its value); null for a kind that needs none
  // an origin is kept as a JSON string, so an EMPTY earlier value ("") is still a recorded value (an empty cell would read as "not recorded") and a text that looks like a number stays exactly as it was
  function originValue(text) { return JSON.stringify(String(text == null ? '' : text)); }
  function originRead(v) { try { var x = JSON.parse(String(v)); return typeof x === 'string' ? x : null; } catch (e) { return null; } }
  // WHAT an origin may keep (privacy first: the history travels inside the file, bim-compiler prompts/PDF_EDITING_BASICS.md F1.1 found that a text run edited once leaves its original sentence OUT of the history, and W-REDACT RD1 asserts it):
  //   a picture's earlier place (geometry, no content): kept; a form field's earlier value: kept for a field of fixed choices (check box, radio, list) and for a text field only when it is EMPTY (nothing to leak); a text run's earlier sentence: NOT kept (KEEP_TEXT_ORIGIN = false). A first edit of such a run is a wall for the scrubber, said on the tick.
  var KEEP_TEXT_ORIGIN = false;
  function keepOrigin(sheet, text, fieldKind) { var k = kindOfSheet(sheet).kind; return k === 'pic' ? true : k === 'form' ? (fieldKind && fieldKind !== 'text' ? true : String(text) === '') : k === 'text' ? KEEP_TEXT_ORIGIN : false; }   // a form field of fixed choices (check box, radio, list) holds no free text: kept; a text field: only when empty
  function originCell(sheet, cell) {
    var k = kindOfSheet(sheet).kind, m = /^A(\d+)$/.exec(String(cell)); if (!m) return null;
    return k === 'text' || k === 'pic' ? 'B' + m[1] : k === 'form' ? 'C' + m[1] : null;
  }
  function pageOf(sheet) { var m = /^Report(?: p([1-9]\d*))?$/.exec(String(sheet)); return m ? Number(m[1] || 1) : null; }
  function toBytes(lines) { return new TextEncoder().encode((lines || []).map(function (l) { return l + '\n'; }).join('')); }
  function addr(cell) { var m = /^([A-Z]+)(\d+)$/.exec(cell) || ['', 'A', '0'], c = 0; for (var i = 0; i < m[1].length; i++) c = c * 26 + (m[1].charCodeAt(i) - 64); return [Number(m[2]), c]; }
  function byCell(a, b) { var x = addr(a), y = addr(b); return x[0] - y[0] || x[1] - y[1]; }
  function show(v) { return v === undefined ? '(nothing)' : v === null ? '(empty)' : String(v); }
  function short(h) { return String(h || '').slice(0, 12); }

  // the carried history against the file it came in: verified by the S9 engine, then replayed and compared with what the reader reads NOW
  async function check(SH, RR, lines, items) {
    if (!lines || !lines.length) return { state: 'none', entries: 0 };
    var v = { ok: true }; /*MUT-ACCEPT*/ v = await SH.verify(lines);
    if (!v.ok) return { state: 'broken', entries: lines.length, brokenAt: v.brokenAt, why: v.why };
    var history = lines.map(function (l) { return JSON.parse(l); }), snap = SH.asOf(history, history.length), last = history[history.length - 1];
    Object.keys(snap).forEach(function (k) { if (!Object.keys(snap[k]).length /*MUT-EMPTYSHEET*/) delete snap[k]; });   // a sheet whose every cell was cleared is a page that LEFT the file (Organise, SHEET_FRONT_DOOR §41): not a recorded sheet, and not owed a match against whatever page now has its number
    var out = { state: 'ok', entries: history.length, history: history, snap: snap, head: last.hash, pages: [], of: 0, differ: 0, first: null, kind: null };
    var skip = false; /*MUT-NOBIND*/
    Object.keys(snap).filter(function (s) { return s.indexOf('_door_') !== 0; }).sort(function (a, b) { return (pageOf(a) || 0) - (pageOf(b) || 0); }).forEach(function (s) {
      if (skip) return;
      var p = pageOf(s), was = snap[s], now = p && p <= (items || []).length ? RR.toSnapshot(RR.read(items, { page: p })).Report : {}, all = {};
      if (p) out.pages.push(p);
      Object.keys(was).concat(Object.keys(now)).forEach(function (a) { all[a] = 1; });
      Object.keys(all).sort(byCell).forEach(function (a) {
        out.of++;
        var h = was[a] ? was[a].v : undefined, n = now[a] ? now[a].v : undefined; if (h === n) return;
        out.differ++; if (h === undefined || n === undefined) out.kind = 'other-file';
        if (!out.first) out.first = { sheet: s, page: p, cell: a, history: h, printed: n };
      });
    });
    if (out.differ) { out.state = 'mismatch'; out.kind = out.kind || 'changed-outside'; }
    return out;
  }
  // F2a (bim-compiler prompts/PDF_EDITING_BASICS.md F2.2 R1): what a check result says about the carried history, as FACTS for the Verify panel (pdf/verify.js): the entry count, who and when of the first and last entries
  //   as recorded, the 12-hex fingerprints of the genesis and head hashes, the first differing cell. Nothing is judged here: the verdict stays check()'s. A broken chain has no entries to quote, only where it breaks.
  function facts(c) {
    if (!c || c.state === 'none') return { state: 'none', entries: 0 };
    var o = { state: c.state, entries: c.entries };
    if (c.state === 'broken') { o.brokenAt = c.brokenAt; o.why = c.why; return o; }
    var h = c.history || [], f = h[0], l = h[h.length - 1], one = function (e) { return { seq: e.seq, actor: e.actor, at: e.at }; };
    o.first = one(f); o.last = one(l); o.genesis = short(f.hash); o.head = short(l /*MUT-FPRINT*/.hash); o.cells = c.of; o.differ = c.differ; o.pages = c.pages.slice();
    if (c.first) { o.firstDiff = { page: c.first.page, cell: c.first.cell, printed: c.first.printed === undefined ? null : c.first.printed, recorded: c.first.history === undefined ? null : c.first.history }; o.kind = c.kind; }
    return o;
  }
  // continue, or not: ONLY an intact history that matches the page is taken up; anything else leaves an empty history and the break to record
  function adopt(c, lines) {
    var go = !!c && c.state === 'ok'; /*MUT-RESTART*/
    return go ? { history: c.history.slice(), lines: lines.slice(), snap: c.snap, brk: null } : { history: [], lines: [], snap: null, brk: breakNote(c) };
  }
  // what a break is, in one sentence: recorded in the next genesis (a cell of its own, so the digest protects it) and shown to the user
  function breakNote(c) {
    if (!c || (c.state !== 'broken' && c.state !== 'mismatch')) return null;
    if (c.state === 'broken') return 'The history carried in this file was changed by hand: entry ' + c.brokenAt + ' of ' + c.entries + ' does not verify (' + c.why + '). A new history starts here.';
    var f = c.first;
    return 'The history carried in this file (' + c.entries + ' entries, last ' + short(c.head) + ') does not match the page: ' + f.cell + (f.page > 1 ? ' on page ' + f.page : '') + ' prints ' + show(f.printed) + ', the history says ' + show(f.history) +
      ' (' + c.differ + ' of ' + c.of + ' cells differ: ' + (c.kind === 'other-file' ? 'this is another file\'s history' : 'the PDF was changed outside this editor') + '). A new history starts here.';
  }
  function words(c, entries, verified) {
    if (c && (c.state === 'broken' || c.state === 'mismatch') && !entries) return breakNote(c).replace(' A new history starts here.', ' It is not continued: the next change starts a new history that records this.');
    if (!entries) return 'No history yet. Your first change, or Show grid, starts one; it is kept inside the PDF and the .xlsx you download.';
    return 'History: ' + entries + (entries === 1 ? ' entry' : ' entries') + ', ' + (verified ? 'verified' : 'NOT verified') + (c && c.state === 'ok' ? ', carried inside this file and continued' : '') + '. It is kept inside the PDF and the .xlsx you download.';
  }
  // the sheet of one page as first read: genesis when the history is empty (with the break, if one was found), else an entry adding this page
  async function start(SH, RR, history, snap, R, page, brk, actor, at) {
    var next = {}; Object.keys(snap || {}).forEach(function (s) { next[s] = snap[s]; });
    next[sheetOf(page)] = RR.toSnapshot(R).Report;
    if (!history.length && brk) { /*MUT-NOBREAK*/ next[BREAK] = { A1: { v: brk, f: null } }; }
    var r = await SH.record(history, history.length ? (snap || {}) : null, next, actor || 'report-reader', at);
    return { verdict: r.verdict, entry: r.entry, line: r.line, snapshot: r.entry ? next : (snap || null) };
  }
  async function save(PW, bytes, lines) {
    var r = await PW.embedFile(bytes, NAME, toBytes(lines));
    log('§PDFHIST-SAVE ok=' + r.ok + ' entries=' + (lines || []).length + ' lineBytes=' + toBytes(lines).length + ' bytesIn=' + bytes.length + ' bytesOut=' + r.bytes.length + ' added=' + (r.bytes.length - bytes.length) + ' replaced=' + r.replaced + (r.ok ? '' : ' reason=' + r.refused[0].reason));
    return r;
  }
  // the Excel menu's convention (erp/sheet_addin/host_shim.js): one entry per ROW, cut into chunks across columns, text cells, very hidden
  function toRows(lines, split, limit) { return (lines || []).map(function (l) { return split(l, limit); }); }
  function toWorkbook(XLSX, wb, lines, split, limit) {
    var rows = toRows(lines, split, limit); /*MUT-NOSHEET*/
    if (!rows.length) return wb;
    var ws = XLSX.utils.aoa_to_sheet(rows); Object.keys(ws).forEach(function (k) { if (k[0] !== '!') { ws[k].t = 's'; ws[k].z = '@'; } });
    XLSX.utils.book_append_sheet(wb, ws, SHEET);
    wb.Workbook = wb.Workbook || {}; wb.Workbook.Sheets = wb.Workbook.Sheets || []; while (wb.Workbook.Sheets.length < wb.SheetNames.length) wb.Workbook.Sheets.push({ Hidden: 0 });
    wb.Workbook.Sheets[wb.SheetNames.indexOf(SHEET)] = { Hidden: 2 };
    return wb;
  }
  // the .xlsx bytes, one owner: deflate ON (SheetJS stores uncompressed by default, and JSON lines double in size as XML text: §4.5.4)
  function xlsxBytes(XLSX, wb) { return new Uint8Array(XLSX.write(wb, { type: 'array', bookType: 'xlsx', compression: true /*MUT-STORED*/ })); }
  // a cell's story, one plain line per value it had
  function story(SH, history, sheet, cell) {
    var one = function (c) { return c == null ? '(empty)' : String(c.v); };
    return SH.cellStory(history || [], sheet, cell).map(function (s) { return '#' + s.seq + ' ' + String(s.at).slice(0, 16).replace('T', ' ') + ' ' + s.actor + ': ' + one(s.before) + ' -> ' + one(s.after) + (s.typedOverFormula ? ' (typed over a total)' : ''); });
  }
  return { NAME: NAME, SHEET: SHEET, BREAK: BREAK, sheetOf: sheetOf, textSheetOf: textSheetOf, formSheet: formSheet, wasMeta: wasMeta, formEntry: formEntry, formText: formText, pictureSheetOf: pictureSheetOf, addSheetOf: addSheetOf, kindOfSheet: kindOfSheet, originCell: originCell, keepOrigin: keepOrigin, originValue: originValue, originRead: originRead, pageOf: pageOf, toBytes: toBytes, check: check, facts: facts, adopt: adopt, breakNote: breakNote, words: words, start: start, save: save, toRows: toRows, toWorkbook: toWorkbook, xlsxBytes: xlsxBytes, story: story };
});
