// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// timeline.js - the ENGINE of the history scrubber: what each entry of the file's own history IS, how its change is turned back, and the document as it was at step k.
// Implementing bim-compiler prompts/PDF_EDITING_BASICS.md F4 (R1-R14) - Witness: W-HISTORY-SCRUB (pdf/tests/witness_history_scrub.js).
// No PDF code, no hashing, no second log here: the writers are called (PdfWrite.figureEdits / rewriteText, PdfAddText, PdfPictures, PdfForms), the sheet names are read through PdfHistory.kindOfSheet,
//   the replay is SheetHistory.asOf. The one new piece of writing is dropLastContent (take the stream an Add text appended off its page), built on the same PdfFile writer.
// make(D) -> T, D = { PW, PA, PP, PF, RR, EL, PO, PH, SH, pdfjs }   (all handed in: a browser passes its globals, a witness requires the files)
//   T.analyse(history)            -> { infos, n, first }   one info per entry: { seq, actor, at, kinds, page, pages, genesis, merge, brk, undo, restore, wall, read }   (no bytes touched)
//   T.label(info)                 -> the one-line words of the entry, from its own ops (R3)
//   T.preview(bytes, history, k, opt) -> Promise<{ ok, bytes, steps, ms, cached } | { ok:false, why:'blocked'|'refused'|'range', by, message }>   the document after entry k (0 = before entry 1), from the bytes AFTER entry N
//   T.boxesAt(bytes, info)        -> Promise<[{ page, box:[x0,y0,x1,y1] (page points, y down), what, before, after }]>   the changed items where they stand in `bytes` (R11)
//   T.dropLastContent(bytes, page, check) -> Promise<{ ok, bytes, reason, message }>
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.PdfTimeline = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  function log(s) { if (typeof console !== 'undefined') console.log(s); }
  function now() { return typeof performance !== 'undefined' ? performance.now() : Date.now(); }
  function str(c) { return c == null ? null : typeof c.v === 'string' ? c.v : c.v == null ? '' : String(c.v); }
  function cut(t, n) { t = String(t == null ? '' : t).replace(/\s+/g, ' '); return t.length > (n || 28) ? t.slice(0, (n || 28) - 1) + '…' : t; }
  function addrN(cell) { var m = /^[A-Z]+(\d+)$/.exec(cell); return m ? Number(m[1]) : 0; }
  function colOf(cell) { var m = /^([A-Z]+)\d+$/.exec(cell); return m ? m[1] : ''; }
  var UNDO = /\((undo|redo)\)$/, RESTORE = /^you \(restore to step (\d+)\)$/;

  // a picture's recorded state, 'box a,b,c,d; crop none|a,b,c,d; image N' (pictures.js stateOf)
  function picState(t) {
    var m = /^box ([-\d.,]+|none); crop ([-\d.,]+|none); image (\S+)$/.exec(String(t == null ? '' : t)); if (!m) return null;
    var r = function (x) { return x === 'none' ? null : x.split(',').map(Number); };
    return { box: r(m[1]), crop: r(m[2]), image: m[3] };
  }
  function sameRect(a, b, tol) { if (!a && !b) return true; if (!a || !b || a.length !== 4 || b.length !== 4) return false; return a.every(function (v, i) { return Math.abs(v - b[i]) <= (tol || 0.03); }); }
  // what a picture entry did: 'move' (same size, crop and image: invertible), else the word for what it was (a wall)
  function picKind(before, after) {
    var b = picState(before), a = picState(after); if (!b || !a) return { what: 'unreadable', move: false };
    if (b.image !== a.image) return { what: a.image === 'removed' ? 'deleted' : 'replaced', move: false };
    if (!sameRect(b.crop, a.crop, 0.03)) return { what: 'cropped', move: false };
    if (!b.box || !a.box) return { what: 'unreadable', move: false };
    var bw = b.box[2] - b.box[0], bh = b.box[3] - b.box[1], aw = a.box[2] - a.box[0], ah = a.box[3] - a.box[1];
    if (sameRect(b.box, a.box, 0.03)) return { what: 'turned or flipped (its place did not change)', move: false };   // a turn of 180 degrees, a flip, or a square turned: the recorded place is the same, the picture is not
    if (Math.abs(bw - aw) <= 0.03 && Math.abs(bh - ah) <= 0.03) return { what: 'moved', move: true, dx: a.box[0] - b.box[0], dy: a.box[1] - b.box[1] };
    return { what: 'resized or turned', move: false };
  }
  // the text lines an added-text stream shows ((..) Tj strings, WinAnsi decoded)
  function streamLines(txt, WIN) {
    var out = [], re = /\(((?:\\[\s\S]|[^\\)])*)\)\s*Tj/g, m;
    while ((m = re.exec(txt))) {
      var raw = m[1], s = '';
      for (var i = 0; i < raw.length; i++) {
        var c = raw[i];
        if (c === '\\') { var n = raw[++i]; if (/[0-7]/.test(n)) { var o = n; while (o.length < 3 && /[0-7]/.test(raw[i + 1] || '')) o += raw[++i]; s += WIN && WIN[parseInt(o, 8)] || String.fromCharCode(parseInt(o, 8)); } else s += n; }
        else s += WIN && WIN[c.charCodeAt(0)] && c.charCodeAt(0) > 126 ? WIN[c.charCodeAt(0)] : c;
      }
      out.push(s);
    }
    return out;
  }

  function make(D) {
    var PW = D.PW, PA = D.PA, PP = D.PP, PF = D.PF, RR = D.RR, EL = D.EL, PO = D.PO, PH = D.PH, SH = D.SH, K = PW.kit;

    // ───────────────────────── 1. what an entry is (no bytes) ─────────────────────────
    function analyse(history, prior) {
      var infos = prior && prior.infos && prior.n <= history.length && (!prior.n || (history[prior.n - 1] && prior.last === history[prior.n - 1].hash)) ? prior.infos.slice(0, prior.n) : [], orig = prior && infos.length ? prior.orig : {}, start = infos.length;
      if (!start) orig = {};
      for (var i = start; i < history.length; i++) infos.push(info(history[i], orig));
      var first = infos.length ? !infos[0].neutral : false;
      return { infos: infos, n: history.length, first: first, orig: orig, last: history.length ? history[history.length - 1].hash : null };
    }
    function info(e, orig) {
      var I = { seq: e.seq, actor: e.actor, at: e.at, kinds: {}, pages: [], page: 0, was: (e.meta && e.meta.was) || {}, genesis: !!(e.meta && e.meta.genesis), mark: e.meta && (e.meta.checkpoint || e.meta.clean) ? String(e.meta.checkpoint ? 'checkpoint' : 'clean copy') : null, merge: e.meta && e.meta.merge ? e.meta.merge : null, brk: false, undo: null, restore: null, wall: null, read: false, neutral: true, ops: (e.payload && e.payload.ops) || [] };
      var u = UNDO.exec(String(e.actor)); I.undo = u ? u[1] : null; var r = RESTORE.exec(String(e.actor)); I.restore = r ? Number(r[1]) : null;
      var pageSet = {}; I.ops.forEach(function (o) {
        var k = PH.kindOfSheet(o.sheet); (I.kinds[k.kind] = I.kinds[k.kind] || []).push(o); o._k = k; if (k.page) pageSet[k.page] = 1;
        if ((k.kind === 'text' || k.kind === 'pic' || k.kind === 'form') && colOf(o.cell) === (k.kind === 'form' ? 'C' : 'B') && o.after) { var ov = PH.originRead(str(o.after)); if (ov != null) orig[o.sheet + '!A' + addrN(o.cell)] = ov; }   // the origin cell of a row: remembered for later entries whose op has no `before`
        if (k.kind === 'form' && colOf(o.cell) === 'A' && o.after) orig['N:' + o.sheet + '!' + o.cell] = str(o.after);   // the field's name, for an entry that only changes its value
      });
      I.pages = Object.keys(pageSet).map(Number).sort(function (a, b) { return a - b; }); I.page = I.pages[0] || 0;
      if (I.kinds.break) I.brk = true;
      var cellOps = I.kinds.cell || [];
      I.read = cellOps.length > 0 && cellOps.every(function (o) { return o.before == null; }) && Object.keys(I.kinds).every(function (k) { return k === 'cell' || k === 'break' || k === 'marks'; });
      I.neutral = Object.keys(I.kinds).every(function (k) { return k === 'break' || k === 'marks' || (k === 'cell' && I.kinds[k].every(function (o) { return o.before == null; })); });
      I.wall = wallOf(I, orig);
      return I;
    }
    // the value an op replaced: its own `before`, else the origin recorded for that row
    function beforeOf(o, I, orig) { if (o.before != null) return str(o.before); var oc = PH.originCell(o.sheet, o.cell); if (!oc) return null; var own = (I.ops || []).filter(function (x) { return x.sheet === o.sheet && x.cell === oc; })[0], ov = own && own.after ? PH.originRead(str(own.after)) : null; return ov != null ? ov : orig[o.sheet + '!' + o.cell] != null ? orig[o.sheet + '!' + o.cell] : null; }
    // the text a number cell printed BEFORE the entry (the entry's own meta.was, inside its hash), else null: a file saved before the scrubber never recorded it
    function printBefore(I, sheet, cell) { var w = I.was && I.was[sheet]; return w && w[cell] != null ? String(w[cell]) : null; }
    function formName(I, n, orig) { var own = (I.ops || []).filter(function (x) { return x.sheet === '_door_form' && x.cell === 'A' + n; })[0]; return own && own.after ? str(own.after) : orig['N:_door_form!A' + n] || null; }
    function wallOf(I, orig) {
      var ks = Object.keys(I.kinds), why = null;
      ks.forEach(function (k) {
        if (why) return; var ops = I.kinds[k];
        if (k === 'organise') why = 'Organise (the pages were reordered, turned, deleted or merged)';
        else if (k === 'other') why = 'a change of a kind this page does not know (' + ops[0].sheet + ')';
        else if (k === 'cell') { ops.forEach(function (o) { if (why || o.before == null || typeof o.before.v !== 'number') return; if (printBefore(I, o.sheet, o.cell) == null) why = 'a figure edited before the text it printed was recorded (a file saved before the scrubber): its earlier print cannot be put back exactly'; }); }
        else if (k === 'text') { ops.forEach(function (o) { if (why || colOf(o.cell) !== 'A') return; if (o.after == null && o.before == null) return; if (beforeOf(o, I, orig) == null) why = 'a text edited before its earlier text was recorded (a plain text\'s earlier sentence is not kept inside the file, on purpose: it would stay in the history)'; }); }
        else if (k === 'form') { ops.forEach(function (o) { if (why || colOf(o.cell) !== 'B') return; if (o.before == null && beforeOf({ sheet: o.sheet, cell: 'A' + addrN(o.cell), before: null }, I, orig) == null) why = 'a form field filled over a value that was not kept (a text field\'s earlier value is kept only when empty: a filled one would stay inside the file)'; }); }
        else if (k === 'pic') { ops.forEach(function (o) {
          if (why || colOf(o.cell) !== 'A') return; var b = beforeOf(o, I, orig), a = str(o.after);
          if (b == null || b === 'absent') { why = 'a picture added or edited before its earlier place was recorded'; return; }
          var pk = picKind(b, a); if (!pk.move) why = 'a picture ' + pk.what;
        }); }
      });
      return why;
    }

    // ───────────────────────── 2. its words (R3) ─────────────────────────
    function show(c) { return c == null ? '(nothing)' : typeof c.v === 'number' ? String(Number(c.v.toPrecision(15))) : '"' + cut(c.v, 24) + '"'; }
    function label(I, orig) {
      orig = orig || {}; var t = '', p = I.page ? 'p' + I.page + ' ' : '';
      var cellOps = (I.kinds.cell || []).filter(function (o) { return o.before != null; });
      if (I.kinds.break) t = 'a new history starts here';
      else if (I.mark) t = 'a ' + I.mark + ' (a history starts here)';
      else if (I.merge) t = 'merged a copy (' + I.merge.otherEntries + (I.merge.otherEntries === 1 ? ' entry' : ' entries') + ')';
      else if (I.restore != null) t = 'restored to step ' + I.restore + ' (' + I.ops.length + (I.ops.length === 1 ? ' change' : ' changes') + ')';
      else if (I.kinds.organise) t = String(str(I.kinds.organise[0].after) || 'Organise').replace(/^#\d+\s*/, '');
      else if (cellOps.length) {
        var prim = cellOps.filter(function (o) { return !(o.after && o.after.f); })[0] || cellOps[0], num = function (c) { return c == null ? '(empty)' : typeof c.v === 'number' ? String(Number(c.v.toPrecision(15))) : cut(c.v, 20); };
        t = 'p' + PH.kindOfSheet(prim.sheet).page + ' ' + prim.cell + ': ' + num(prim.before) + ' -> ' + num(prim.after) + (cellOps.length > 1 ? ' (+' + (cellOps.length - 1) + ' followed)' : '');
      } else if (I.kinds.text) {
        var o = I.kinds.text.filter(function (x) { return colOf(x.cell) === 'A'; })[0] || I.kinds.text[0], b = beforeOf(o, I, orig);
        t = p + 'text: "' + cut(b == null ? '?' : b, 30) + '" -> "' + cut(str(o.after), 30) + '"';
      } else if (I.kinds.add) {
        var oa = I.kinds.add.filter(function (x) { return colOf(x.cell) === 'A'; })[0] || I.kinds.add[0];
        t = oa.after && str(oa.after) !== '' ? p + 'text added: "' + cut(str(oa.after), 28) + '"' : p + 'added text taken back';
      } else if (I.kinds.pic) {
        var op = I.kinds.pic.filter(function (x) { return colOf(x.cell) === 'A'; })[0] || I.kinds.pic[0], pb = beforeOf(op, I, orig), pk = picKind(pb == null ? '' : pb, str(op.after)), id = addrN(op.cell);
        t = pb === 'absent' ? p + 'picture ' + id + ' added' : pk.move ? p + 'picture ' + id + ' moved' + (pk.dx || pk.dy ? ' (' + Math.round(pk.dx * 100) / 100 + ', ' + Math.round(pk.dy * 100) / 100 + ' pt)' : '') : p + 'picture ' + id + ' ' + pk.what;
      } else if (I.kinds.form) {
        var r = I.kinds.form.filter(function (x) { return colOf(x.cell) === 'B'; })[0], nmv = r ? formName(I, addrN(r.cell), orig) : null, fb = r ? beforeOf({ sheet: r.sheet, cell: 'A' + addrN(r.cell), before: null }, I, orig) : null;
        t = r ? 'form' + (nmv ? ' "' + cut(nmv, 18) + '"' : ' field') + ': ' + (r.before != null ? show(r.before) : fb != null ? '"' + cut(fb, 16) + '"' : '(as it was)') + ' -> ' + (r.after == null ? '""' : show(r.after)) : 'form field changed';
      } else if (I.kinds.marks) t = 'marks ' + (I.kinds.marks[0].after && str(I.kinds.marks[0].after) ? 'set' : 'cleared');
      else if ((I.kinds.cell || []).length) t = 'p' + I.page + ' first read (' + I.kinds.cell.length + (I.kinds.cell.length === 1 ? ' cell' : ' cells') + ')';
      else t = 'a change';
      return (I.undo ? I.undo + ': ' : '') + t;
    }

    // ───────────────────────── 3. a writer for "take the appended stream off" ─────────────────────────
    async function dropLastContent(bytes, page, check) {
      try {
        var F = await new K.PdfFile(bytes).load(), pages = F.pages(), pg = pages[page - 1]; if (!pg) return { ok: false, reason: 'no-such-page', message: 'the file has ' + pages.length + ' page(s)' };
        var cv = pg.dict.Contents, refs = null, holder = null;
        if (Array.isArray(cv)) refs = cv; else if (cv && cv.ref != null) { var co = F.obj(cv.ref); if (co && Array.isArray(co.val)) { refs = co.val; holder = co; } }
        if (!refs || refs.length < 2) return { ok: false, reason: 'one-stream', message: 'page ' + page + ' has one content stream: there is no appended one to take off' };
        var last = refs[refs.length - 1], so = last && last.ref != null ? F.obj(last.ref) : null; if (!so || !so.stream) return { ok: false, reason: 'not-a-stream', message: 'the last content entry of page ' + page + ' is not a stream' };
        var data = await F.data(so), txt = ''; for (var i = 0; i < data.bytes.length; i++) txt += String.fromCharCode(data.bytes[i]);
        if (check && !check(txt)) return { ok: false, reason: 'not-the-added-text', message: 'the last content stream of page ' + page + ' is not the text that was added' };
        var keep = refs.slice(0, -1), replaced = {};
        if (holder) replaced[holder.num] = K.bytesOf(holder.num + ' ' + holder.gen + ' obj\n' + K.ser(keep) + '\nendobj\n');
        else { if (pg.num == null) return { ok: false, reason: 'damaged', message: 'page ' + page + ' is not an object of its own' }; var po = F.obj(pg.num), d2 = Object.assign({}, pg.dict); d2.Contents = keep; replaced[pg.num] = K.bytesOf(pg.num + ' ' + po.gen + ' obj\n' + K.ser({ dict: d2 }) + '\nendobj\n'); }
        return { ok: true, bytes: await F.build(replaced) };
      } catch (e) { return { ok: false, reason: (e && e.named) || 'damaged', message: (e && e.message) || String(e) }; }
    }

    // ───────────────────────── 4. reading a state ─────────────────────────
    async function readText(bytes, pagesWanted) {
      var r = await PO.open(D.pdfjs, bytes, { textLater: true, keep: true }); if (!r.ok) return r;
      try { if (pagesWanted) { for (var i = 0; i < pagesWanted.length; i++) await r.readPage(pagesWanted[i]); } else await r.readText(); }
      finally { var d = r.doc; delete r.doc; try { await d.destroy(); } catch (e) { /* gone */ } }
      return r;
    }
    function num(n, style) { var x = RR.parseNum(String(n), style || 'dot'); return x ? x.v : null; }

    // ───────────────────────── 5. the inverse of ONE entry (R6) ─────────────────────────
    //   -> { ok, bytes, note } | { ok:false, message }   `orig` = the origins recorded by earlier entries
    async function inverse(bytes, I, orig) {
      var cur = bytes, notes = [], fail = function (m) { return { ok: false, message: m }; }, g;
      // 1. text runs (_door_text): the run's text must be what the entry says it became, then it is written back
      var byPage = function (k) { var o = {}; (I.kinds[k] || []).forEach(function (x) { (o[x._k.page] = o[x._k.page] || []).push(x); }); return o; };
      var tx = byPage('text');
      for (var tp of Object.keys(tx).map(Number)) {
        var runs = await PW.listRuns(cur, tp); if (runs.pageLock) return fail('page ' + tp + ' cannot be written back (' + runs.pageLock.message + ')');
        var T = EL.targets(runs, null, [], null, [], null), edits = [];
        for (var o of tx[tp].filter(function (x) { return colOf(x.cell) === 'A'; })) {
          var b = beforeOf(o, I, orig), a = str(o.after), t = T.list.filter(function (x) { return x.kind === 'run' && x.run === addrN(o.cell) - 1; })[0];
          if (b == null) return fail('the earlier text of run ' + o.cell + ' was not recorded');
          if (!t) return fail('page ' + tp + ' has no text run ' + o.cell); if (t.lock) return fail('page ' + tp + ' run ' + o.cell + ' cannot be written back (' + t.why + ')');
          var same = t.text === a || (num(t.text) != null && num(t.text) === num(a)); if (!same) return fail('page ' + tp + ' run ' + o.cell + ' reads "' + cut(t.text, 30) + '", the entry says it became "' + cut(a, 30) + '"');
          edits.push({ cell: o.cell, page: tp, box: t.edit || t.box, oldText: t.text, newText: b, align: 'left' });
        }
        if (edits.length) { var W = await PW.rewriteText(cur, edits, { substitute: true }); if (!W.ok) return fail('the earlier text of page ' + tp + ' cannot be written: ' + W.refused[0].message); cur = W.bytes; notes.push('text p' + tp + ' x' + edits.length); }
      }
      // 2. table cells (Report sheets): a number is written back as the EXACT text it printed (the entry's meta.was), a text cell as its recorded words; the totals that followed are cells of the same entry
      var cl = byPage('cell');
      for (var cp of Object.keys(cl).map(Number)) {
        var ops = cl[cp].filter(function (x) { return x.before != null; }); if (!ops.length) continue;
        var rd = await readText(cur, [cp]); if (!rd.ok) return fail('the page could not be read (' + rd.message + ')');
        var R = RR.read(rd.items, { page: cp }), ed = [];
        for (var tc of ops) {
          var kc = R.sheet[tc.cell]; if (!kc || !R.map[tc.cell]) return fail('page ' + cp + ' has no cell ' + tc.cell);
          var isNum = typeof tc.before.v === 'number', back = isNum ? printBefore(I, tc.sheet, tc.cell) : str(tc.before);
          if (back == null) return fail('the printed text of ' + tc.cell + ' was not recorded');
          if (isNum) { var nv = num(kc.text, R.style); if (nv == null || Math.abs(nv - Number(tc.after.v)) > 1e-9) return fail('cell ' + tc.cell + ' reads "' + cut(kc.text, 24) + '", the entry says it became ' + str(tc.after)); }
          else if (kc.text !== str(tc.after)) return fail('cell ' + tc.cell + ' reads "' + cut(kc.text, 24) + '", the entry says "' + cut(str(tc.after), 24) + '"');
          ed.push({ cell: tc.cell, page: cp, box: R.map[tc.cell].box, oldText: kc.text, newText: back, align: isNum ? PW.alignOf(R, tc.cell).align : 'left' });
        }
        var Wt = await PW.rewriteText(cur, ed, { substitute: true }); if (!Wt.ok) return fail('the earlier text of cell ' + ed[0].cell + ' cannot be written: ' + Wt.refused[0].message); cur = Wt.bytes; notes.push('cells p' + cp + ' x' + ed.length);
      }
      // 3. pictures: a move, translated back by the difference of the recorded boxes
      var pc = byPage('pic');
      for (var pp of Object.keys(pc).map(Number)) {
        for (var po of pc[pp].filter(function (x) { return colOf(x.cell) === 'A'; })) {
          var pb = beforeOf(po, I, orig), pk = picKind(pb == null ? '' : pb, str(po.after)); if (!pk.move) return fail('a picture change that is not a move cannot be turned back');
          var Wp = await PP.rewrite(cur, [{ page: pp, pic: addrN(po.cell), op: 'move', dx: -pk.dx, dy: -pk.dy }]); if (!Wp.ok) return fail('the picture cannot be moved back: ' + Wp.refused[0].message); cur = Wp.bytes; notes.push('picture ' + addrN(po.cell) + ' moved back');
        }
      }
      // 4. form fields: the earlier value, through the same filler
      var fo = I.kinds.form || [];
      if (fo.length) {
        var L = await PF.list(cur); if (!L.ok) return fail('the form could not be read (' + ((L.file && L.file.message) || 'no form') + ')');
        var fills = [];
        for (var fb of fo.filter(function (x) { return colOf(x.cell) === 'B'; })) {
          var n = addrN(fb.cell), name = formName(I, n, orig);
          if (!name) return fail('the field of row ' + n + ' is not named in this history');
          var fd = L.fields.filter(function (x) { return x.name === name; })[0]; if (!fd) return fail('the form has no field "' + name + '"');
          var bv = fb.before != null ? str(fb.before) : beforeOf({ sheet: fb.sheet, cell: 'A' + n, before: null }, I, orig); if (bv == null) return fail('the earlier value of "' + name + '" was not recorded');
          var val = fd.kind === 'checkbox' ? bv === 'true' : fd.kind === 'choice' && (fd.flags & 2097152) ? (bv === '' ? [] : bv.split('; ')) : bv;
          fills.push({ name: name, value: val });
        }
        if (fills.length) { var Wf = await PF.fill(cur, fills); if (!Wf.ok) return fail('the earlier form value cannot be written: ' + Wf.refused[0].message); cur = Wf.bytes; notes.push('form x' + fills.length); }
      }
      // 5. added text: an added row is taken off, a taken-back row is added again
      var ad = byPage('add');
      for (var ap of Object.keys(ad).map(Number)) {
        var rowsA = {}; ad[ap].forEach(function (x) { var n = addrN(x.cell); (rowsA[n] = rowsA[n] || {})[colOf(x.cell)] = x; });
        for (var rn of Object.keys(rowsA).map(Number)) {
          var rw = rowsA[rn], A = rw.A, B = rw.B;
          if (A && (A.before == null || str(A.before) === '') && A.after && str(A.after) !== '') {   // added: take its stream off
            var lines = str(A.after).split('\n'), Wd = await dropLastContent(cur, ap, function (txt) { var ls = streamLines(txt, PW.WIN); return ls.length === lines.length && ls.every(function (l, i) { return l === lines[i]; }); });
            if (!Wd.ok) return fail('the text added on page ' + ap + ' cannot be taken off: ' + Wd.message); cur = Wd.bytes; notes.push('added text p' + ap + ' off');
          } else if (A && A.before && str(A.before) !== '' && (A.after == null || str(A.after) === '')) {   // taken back: add it again where it was
            var where = B && B.before ? str(B.before).split(' ') : null; if (!where || where.length < 5) return fail('where the text was added on page ' + ap + ' was not recorded');
            var Wa = await PA.addText(cur, [{ page: ap, x: Number(where[0]), y: Number(where[1]), text: str(A.before), font: where[2], size: Number(where[3]), color: where[4] }]); if (!Wa.ok) return fail('the text cannot be added again: ' + Wa.refused[0].message); cur = Wa.bytes; notes.push('added text p' + ap + ' back');
          }
        }
      }
      return { ok: true, bytes: cur, note: notes.join('; ') };
    }

    // ───────────────────────── 6. R7: the finished preview read back against the recorded values of that step ─────────────────────────
    async function verifyAt(bytes, snap, nPages, orig, expect) {
      var rd = await readText(bytes, null); if (!rd.ok) return { ok: false, message: 'the preview does not open (' + rd.message + ')' };
      if (nPages && rd.pages !== nPages) return { ok: false, message: 'the preview has ' + rd.pages + ' pages, the file has ' + nPages };
      var first = null, judged = 0, miss = function (what, exp, got) { if (!first) first = { what: what, expected: exp, got: got }; };
      var runsByPage = {}, picsByPage = {}, formList = null, pagesNeeded = {}, wantForm = false;
      Object.keys(orig || {}).forEach(function (key) { var m = /^(.+)!A(\d+)$/.exec(key); if (!m || /^N:/.test(key)) return; var k = PH.kindOfSheet(m[1]); if (k.kind === 'text' || k.kind === 'pic') pagesNeeded[k.kind + k.page] = k; if (k.kind === 'form') wantForm = true; });
      for (var pk of Object.keys(pagesNeeded)) { var kk = pagesNeeded[pk]; if (kk.page > rd.pages) continue; if (kk.kind === 'text') runsByPage[kk.page] = await PW.listRuns(bytes, kk.page); else picsByPage[kk.page] = await PP.list(bytes, kk.page); }
      if (wantForm) formList = await PF.list(bytes);
      var sheets = Object.keys(snap || {});
      for (var s of sheets) {
        var k = PH.kindOfSheet(s), cells = snap[s], keys = Object.keys(cells).filter(function (a) { return cells[a] && cells[a].v != null && cells[a].v !== ''; });
        if (!keys.length) continue;
        if (k.kind === 'cell') {
          if (k.page > rd.pages) { miss(s, 'a page ' + k.page, 'the file has ' + rd.pages + ' pages'); continue; }
          var snapR = RR.toSnapshot(RR.read(rd.items, { page: k.page })).Report || {}, all = {}; Object.keys(cells).concat(Object.keys(snapR)).forEach(function (a) { all[a] = 1; });
          Object.keys(all).forEach(function (a) { var h = cells[a] ? cells[a].v : undefined, n = snapR[a] ? snapR[a].v : undefined; if (h === '') h = undefined; judged++; if (h !== n) miss(s + '!' + a, h, n); });
        } else if (k.kind === 'text') {
          var runs = await PW.listRuns(bytes, k.page); keys.filter(function (a) { return colOf(a) === 'A'; }).forEach(function (a) { var r = runs[addrN(a) - 1], exp = cells[a].v; judged++; if (!r) return miss(s + '!' + a, exp, '(no such run)'); var same = r.text === String(exp) || (num(r.text) != null && num(r.text) === (typeof exp === 'number' ? exp : num(exp))); if (!same) miss(s + '!' + a, exp, r.text); });
        } else if (k.kind === 'add') {
          var runsA = await PW.listRuns(bytes, k.page); keys.filter(function (a) { return colOf(a) === 'A'; }).forEach(function (a) { var first1 = String(cells[a].v).split('\n')[0]; judged++; if (!runsA.some(function (r) { return r.text === first1; })) miss(s + '!' + a, first1, '(not on the page)'); });
        } else if (k.kind === 'pic') {
          var pl = await PP.list(bytes, k.page); keys.filter(function (a) { return colOf(a) === 'A'; }).forEach(function (a) { var st = picState(cells[a].v); if (!st || st.image === 'removed') return; var pic = pl.filter(function (x) { return x.id === addrN(a); })[0]; judged++; if (!pic) return miss(s + '!' + a, cells[a].v, '(no such picture)'); if (!sameRect(pic.box, st.box, 0.05)) miss(s + '!' + a, st.box && st.box.join(','), pic.box.join(',')); });
        } else if (k.kind === 'form') {
          var L = await PF.list(bytes); if (!L.ok) { if (keys.length) miss(s, 'a form', 'no readable form'); continue; }
          keys.filter(function (a) { return colOf(a) === 'A'; }).forEach(function (a) {
            var n = addrN(a), nm = String(cells[a].v), fd = L.fields.filter(function (x) { return x.name === nm; })[0], bc = cells['B' + n], cc = cells['C' + n];
            var exp = bc && bc.v != null && bc.v !== '' ? String(bc.v) : cc ? String(cc.v) : null; if (exp == null && !(bc && bc.v === '')) return; judged++;
            if (!fd) return miss(s + '!' + a, nm, '(no such field)'); var got = PH.formText(fd.value); if (exp == null) exp = ''; if (got !== exp && !(fd.kind === 'checkbox' && got === String(exp === 'true'))) miss(s + '!B' + n, exp, got);
          });
        }
      }
      // the text each number cell that a LATER entry changed printed at step k: that entry's own meta.was, read back EXACTLY (not only its value)
      var rk = {}; Object.keys(expect || {}).forEach(function (key) { var m = /^(.+)!([A-Z]+\d+)$/.exec(key); if (!m) return; var kd = PH.kindOfSheet(m[1]); if (kd.kind !== 'cell' || kd.page > rd.pages) return; var Rk = rk[kd.page] || (rk[kd.page] = RR.read(rd.items, { page: kd.page })), kk = Rk.sheet[m[2]]; judged++; if (!kk) miss(key + ' (printed)', expect[key], '(no such cell)'); else if (kk.text !== expect[key]) miss(key + ' (printed)', expect[key], kk.text); });
      // a row first recorded LATER (a run, a picture, a field edited after step k) must stand at step k as the origin recorded with that first edit says
      Object.keys(orig || {}).forEach(function (key) {
        var m = /^(.+)!A(\d+)$/.exec(key); if (!m || /^N:/.test(key)) return; var k = PH.kindOfSheet(m[1]), n = Number(m[2]), held = snap && snap[m[1]] && snap[m[1]]['A' + n]; if (held && held.v != null && held.v !== '') return; var ov = orig[key];
        if (k.kind === 'text') { var rs = runsByPage[k.page]; if (!rs) return; var r = rs[n - 1]; judged++; if (!r || (r.text !== ov && !(num(r.text) != null && num(r.text) === num(ov)))) miss(m[1] + '!A' + n + ' (as first seen)', ov, r ? r.text : '(no such run)'); }
        else if (k.kind === 'pic') { var ps = picsByPage[k.page]; if (!ps) return; var st = picState(ov), pic = ps.filter(function (x) { return x.id === n; })[0]; if (!st || !st.box) return; judged++; if (!pic || !sameRect(pic.box, st.box, 0.05)) miss(m[1] + '!A' + n + ' (as first seen)', st.box && st.box.join(','), pic ? pic.box.join(',') : '(no such picture)'); }
        else if (k.kind === 'form') { var nm = orig['N:' + m[1] + '!A' + n]; if (!formList || !formList.ok || !nm) return; var fd = formList.fields.filter(function (x) { return x.name === nm; })[0]; judged++; if (!fd) return miss(m[1] + '!A' + n + ' (as first seen)', nm, '(no such field)'); var got = PH.formText(fd.value); if (got !== ov && !(fd.kind === 'checkbox' && got === String(ov === 'true'))) miss('form "' + nm + '" (as first seen)', ov, got); }
      });
      return first ? { ok: false, message: 'the preview does not read as recorded at ' + first.what + ': expected ' + JSON.stringify(first.expected) + ', read ' + JSON.stringify(first.got), first: first, judged: judged } : { ok: true, judged: judged, pages: rd.pages };
    }

    // ───────────────────────── 7. the document as it was at step k (R5, R7, R8, R12) ─────────────────────────
    //   cache: a Map step -> bytes owned by the caller (kept across calls: dragging step by step costs one inverse each); opt = { cache, budget, analysis, noVerify }
    async function preview(bytes, history, k, opt) {
      opt = opt || {}; var t0 = now(), A = opt.analysis || analyse(history), N = history.length, cache = opt.cache || new Map(), budget = opt.budget || 32 * 1048576;
      if (!(k >= 0 && k <= N) || (k === 0 && !A.first)) return { ok: false, why: 'range', message: 'there is no step ' + k };
      cache.set(N, bytes);
      var s = N; for (var q = k; q <= N; q++) if (cache.has(q)) { s = q; break; }
      var cur = cache.get(s), steps = 0;
      // R8: the wall is checked for EVERY entry between the state in hand and k before any bytes are written (a blocked step costs nothing)
      for (var w = s; w > k; w--) if (A.infos[w - 1].wall) { return { ok: false, why: 'blocked', by: { seq: A.infos[w - 1].seq, step: w, kind: Object.keys(A.infos[w - 1].kinds).join('+'), reason: A.infos[w - 1].wall }, message: 'step ' + k + ' cannot be shown: step ' + w + ' (' + label(A.infos[w - 1], A.orig) + ') cannot be undone here: ' + A.infos[w - 1].wall }; }
      for (var j = s; j > k; j--) {
        var I = A.infos[j - 1];
        if (I.neutral) { cache.set(j - 1, cur); continue; }
        var r = await inverse(cur, I, A.orig); /*MUT-AFTER*/
        if (!r.ok) return { ok: false, why: 'refused', by: { seq: I.seq, step: j }, message: 'step ' + k + ' cannot be shown: step ' + j + ' could not be undone (' + r.message + ')' };
        cur = r.bytes; steps++; cache.set(j - 1, cur);
      }
      var out = cache.get(k) || cur;
      var skip = opt.noVerify; /*MUT-NOVERIFY*/
      if (!skip) {
        var exp = {}; for (var jj = k + 1; jj <= N; jj++) { var Ij = A.infos[jj - 1]; (Ij.kinds.cell || []).forEach(function (o) { if (o.before == null || typeof o.before.v !== 'number') return; var key = o.sheet + '!' + o.cell, w = Ij.was && Ij.was[o.sheet] && Ij.was[o.sheet][o.cell]; if (!(key in exp) && w != null) exp[key] = String(w); }); }
        var v = await verifyAt(out, SH.asOf(history, k), opt.pages, A.orig, exp); if (!v.ok) return { ok: false, why: 'refused', by: { step: k }, message: 'step ' + k + ' is not shown: ' + v.message, first: v.first };
      }
      var held = 0, keys = Array.from(cache.keys()).filter(function (x) { return x !== N; }); keys.forEach(function (x) { held += cache.get(x).length; });
      if (held > budget) { keys.sort(function (a, b) { return Math.abs(b - k) - Math.abs(a - k); }); while (held > budget && keys.length) { var d = keys.shift(); if (d === k) continue; held -= cache.get(d).length; cache.delete(d); } }
      var ms = Math.round(now() - t0); log('§TL-PREVIEW step=' + k + ' of=' + N + ' inverses=' + steps + ' fromStep=' + s + ' ms=' + ms + ' bytes=' + out.length + ' cached=' + cache.size + ' heapMB=' + (typeof performance !== 'undefined' && performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : -1));
      return { ok: true, bytes: out, steps: steps, ms: ms, from: s };
    }

    // ───────────────────────── 8. the changed items where they stand (R11) ─────────────────────────
    async function boxesAt(bytes, I, orig) {
      var out = [], o;
      var runBoxOf = function (t) { return t.box; };
      for (var c of (I.kinds.cell || []).filter(function (x) { return x.before != null || !I.read; })) {
        var k = c._k.page, rd = boxesAt._rd && boxesAt._rd.p === k && boxesAt._rd.b === bytes ? boxesAt._rd.R : null;
        if (!rd) { var r0 = await readText(bytes, [k]); if (!r0.ok) continue; rd = RR.read(r0.items, { page: k }); boxesAt._rd = { b: bytes, p: k, R: rd }; }
        if (rd.map[c.cell]) out.push({ page: k, box: rd.map[c.cell].box.slice(), what: c.cell, before: c.before ? str(c.before) : null, after: c.after ? str(c.after) : null });
      }
      for (var tp of Object.keys((function () { var p = {}; (I.kinds.text || []).forEach(function (x) { p[x._k.page] = 1; }); return p; })()).map(Number)) {
        var runs = await PW.listRuns(bytes, tp); if (runs.pageLock) continue; var T = EL.targets(runs, null, [], null, [], null);
        (I.kinds.text || []).filter(function (x) { return colOf(x.cell) === 'A' && x._k.page === tp; }).forEach(function (x) { var t = T.list.filter(function (y) { return y.run === addrN(x.cell) - 1; })[0]; if (t) out.push({ page: tp, box: runBoxOf(t).slice(), what: x.cell, before: beforeOf(x, I, orig || {}), after: str(x.after) }); });
      }
      for (var ap of Object.keys((function () { var p = {}; (I.kinds.add || []).forEach(function (x) { p[x._k.page] = 1; }); return p; })()).map(Number)) {
        var ra = await PW.listRuns(bytes, ap); var Ta = EL.targets(ra, null, [], null, [], null);
        (I.kinds.add || []).filter(function (x) { return colOf(x.cell) === 'A' && x.after && str(x.after) !== ''; }).forEach(function (x) { var l1 = str(x.after).split('\n')[0], t = Ta.list.filter(function (y) { return y.text === l1; }).pop(); if (t) out.push({ page: ap, box: t.box.slice(), what: x.cell, before: null, after: str(x.after) }); });
      }
      for (var pp of Object.keys((function () { var p = {}; (I.kinds.pic || []).forEach(function (x) { p[x._k.page] = 1; }); return p; })()).map(Number)) {
        var pl = await PP.list(bytes, pp);
        (I.kinds.pic || []).filter(function (x) { return colOf(x.cell) === 'A'; }).forEach(function (x) { var pic = pl.filter(function (y) { return y.id === addrN(x.cell); })[0]; if (pic) out.push({ page: pp, box: (pic.visible || pic.box).slice(), what: 'picture ' + addrN(x.cell), before: beforeOf(x, I, orig || {}), after: str(x.after) }); });
      }
      if ((I.kinds.form || []).length) {
        var L = await PF.list(bytes);
        if (L.ok) (I.kinds.form || []).filter(function (x) { return colOf(x.cell) === 'B'; }).forEach(function (x) { var n = addrN(x.cell), name = formName(I, n, orig || {}), fd = name ? L.fields.filter(function (y) { return y.name === name; })[0] : null; if (fd && fd.widgets && fd.widgets[0]) { var wd = fd.widgets[0]; out.push({ page: wd.page, box: wd.rect.slice(), what: 'form ' + name, before: x.before ? str(x.before) : null, after: x.after ? str(x.after) : null }); } });
      }
      void o; return out;
    }

    return { analyse: analyse, label: label, preview: preview, boxesAt: boxesAt, dropLastContent: dropLastContent, verifyAt: verifyAt, inverse: inverse, picKind: picKind, picState: picState, streamLines: streamLines, beforeOf: beforeOf };
  }
  return { make: make, picKind: picKind, picState: picState };
});
