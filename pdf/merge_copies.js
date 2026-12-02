// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// merge_copies.js - F3: merge ANOTHER COPY of the open PDF into it (team work). Implementing bim-compiler prompts/PDF_EDITING_BASICS.md F3 - Witness: W-MERGE-COPIES (pdf/tests/witness_merge_copies.js).
// This file holds NO merge, NO hashing and NO journal format: SheetHistory.merge / mergeEntry (erp/sheet_history.js) compute the merge, pdf_history.js judges a carried history,
//   pdf_write.js writes the pages. What is here is the mapping between a history cell and a place on a page, in both directions, and the words.
// env = { SH: SheetHistory, RR: ReportReader, PH: PdfHistory, PW: PdfWrite, EL: EditLayer }   (handed in, like pdf_history.js; a host or a witness supplies them)
// A / B = { bytes, items, lines }   this copy / the other copy: the PDF bytes, the reader's text items per page (PdfOpen.open().items), the history lines carried inside
// inspect(env, A, B)                -> { ok:false, named, message } (R2) | { ok:true, changes, conflicts, follows, notMerged, ... }    nothing is written
// commit(env, A, B, picks, opts)    -> { ok:false, named, message, ... } | { ok:true, bytes, pages, entry, line, snapshot, derived, ... }   the merged BYTES and the merge entry; picks = { "<sheet>!<cell>": 'a' | 'b' }
// reconcile(env, A, C, items, actor, at) -> after the merged bytes were READ BACK (items): every figure the pages print = the record, else { ok:false }; adds the totals-follow entry (R7)
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.PdfMerge = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  function log(s) { if (typeof console !== 'undefined') console.log(s); }
  function no(named, message, more) { log('§MERGE-REFUSED named=' + named + ' message="' + message + '"'); return Object.assign({ ok: false, named: named, message: message }, more || {}); }
  function when(at) { return String(at || '').slice(0, 16).replace('T', ' '); }
  function short(h) { return String(h || '').slice(0, 12); }
  function shown(c) { return c == null ? '(empty)' : String(c.v); }
  function addr(cell) { var m = /^([A-Z]+)(\d+)$/.exec(cell) || ['', 'A', '0'], c = 0; for (var i = 0; i < m[1].length; i++) c = c * 26 + (m[1].charCodeAt(i) - 64); return [Number(m[2]), c]; }
  // ── which sheet of the history is what (pdf_history.js owns the names; the patterns here only READ them) ──
  function kindOf(sheet, PH) {
    var s = String(sheet), m;
    if ((m = /^Report(?: p([1-9]\d*))?$/.exec(s))) return { kind: 'figure', page: Number(m[1] || 1) };
    if ((m = /^_door_text(?: p([1-9]\d*))?$/.exec(s))) return { kind: 'text', page: Number(m[1] || 1) };
    if ((m = /^_door_add(?: p([1-9]\d*))?$/.exec(s))) return { kind: 'other', what: 'added text', page: Number(m[1] || 1) };
    if ((m = /^_door_pic(?: p([1-9]\d*))?$/.exec(s))) return { kind: 'other', what: 'picture change', page: Number(m[1] || 1) };
    if (s === '_door_form') return { kind: 'other', what: 'form field', page: null };
    if (s === '_door_tags') return { kind: 'other', what: 'mark for the ERP', page: null };
    return { kind: 'other', what: 'other record (' + s + ')', page: null };
  }
  function parse(lines) { return (lines || []).map(function (l) { return typeof l === 'string' ? JSON.parse(l) : l; }); }
  // who and when, AS RECORDED: the last entry after the fork that set this cell (never invented)
  function lastSet(entries, from, sheet, cell) {
    var out = null; entries.slice(from).forEach(function (e) { (e.payload.ops || []).forEach(function (o) { if (o.sheet === sheet && o.cell === cell) out = { seq: e.seq, actor: e.actor, at: e.at, after: o.after }; }); }); return out;
  }
  function byOrder(a, b) { if (a.sheet !== b.sheet) return a.sheet < b.sheet ? -1 : 1; var x = addr(a.cell), y = addr(b.cell); return x[0] - y[0] || x[1] - y[1]; }

  // ── the gate: R2. Every refusal is named and worded; nothing is computed before it passes ──
  async function gate(env, A, B) {
    var SH = env.SH, PH = env.PH, RR = env.RR;
    if (!A || !A.lines || !A.lines.length) return no('no-history-here', 'This file carries no history that can be continued, so it cannot be merged with another copy. Change something with this page, or save it from this page, first.');
    if (!B || !B.lines || !B.lines.length) /*MUT-UNSTAMPED*/ return no('no-history-other', 'The other file carries no history: it was never saved by this page, so nothing says what it changed. It is not merged.');
    var va = await SH.verify(A.lines); if (!va.ok) return no('this-broken', 'The history of this file does not verify (entry ' + va.brokenAt + ': ' + va.why + '). Nothing is merged.');
    var c = await PH.check(SH, RR, B.lines, B.items);
    if (c.state === 'broken' /*MUT-BROKEN*/) return no('other-broken', 'The history carried in the other file was changed by hand: entry ' + c.brokenAt + ' of ' + c.entries + ' does not verify (' + c.why + '). It is not merged.');
    if (c.state === 'mismatch') return no('other-changed-outside', 'The other file was changed outside this page: ' + c.first.cell + (c.first.page > 1 ? ' on page ' + c.first.page : '') + ' prints ' + (c.first.printed === undefined ? '(nothing)' : c.first.printed) + ' but its history says ' + (c.first.history === undefined ? '(nothing)' : c.first.history) + ' (' + c.differ + ' of ' + c.of + ' cells differ). It is not merged.');
    var ah = parse(A.lines), bh = c.history || parse(B.lines), m = SH.merge(ah, bh), head = bh.length ? bh[bh.length - 1].hash : null;
    if (!m.ok /*MUT-LINEAGE*/) return no('different-lineage', 'These are not copies of one document: the two histories do not start from the same first entry. They are not merged.');
    if (ah.some(function (e) { return e.meta && e.meta.merge && e.meta.merge.other === head; })) return no('already-merged', 'That copy was already merged into this one (its last entry ' + short(head) + ' is recorded here).');
    if (bh.length === m.fork) return no('nothing-new', 'The other copy holds no entry this one lacks: there is nothing to merge.');
    return { ok: true, ah: ah, bh: bh, m: m, head: head };
  }

  // ── cell -> place on a page, and the write (R5, R12). ops = [{ sheet, cell, kind:'figure'|'text', page, after:{v,f}, before }] ──
  // returns { ok, bytes, res:[{ op, status:'write'|'same'|'follows'|'refused', now, will, reason, message, followed }], pages, items, changes }
  async function buildWrites(env, A, ops) {
    var PW = env.PW, RR = env.RR, EL = env.EL, items = A.items.slice(), edits = [], res = [], runs = {}, tgs = {};
    var pageRuns = async function (p) { if (!runs[p]) { try { var r = await PW.listRuns(A.bytes, p); runs[p] = { runs: r, why: r.pageLock || null }; } catch (e) { runs[p] = { runs: [], why: { reason: (e && e.named) || 'damaged', message: (e && e.message) || String(e) } }; } } return runs[p]; };
    var targets = async function (p) { if (!tgs[p]) { var pr = await pageRuns(p), R0 = RR.read(A.items, { page: p }); tgs[p] = EL.targets(pr.why ? [] : pr.runs, R0, [], pr.why, A.items[p - 1]); } return tgs[p]; };
    var push = function (e) {   // one cell edited twice (its total followed two figures): the FIRST old text, the LAST new text, ONE edit
      var k = edits.filter(function (x) { return x.page === e.page && x.cell === e.cell; })[0]; if (k) { k.newText = e.newText; k.f = e.f || k.f; } else edits.push(e);
    };
    for (var i = 0; i < ops.length; i++) {
      var op = ops[i], p = op.page, r = { op: op, status: 'refused', now: null, will: null }, ref = function (reason, message) { r.reason = reason; r.message = message; res.push(r); };
      if (!(p >= 1 && p <= items.length)) { ref('no-such-page', 'this copy has no page ' + p); continue; }
      var pr = await pageRuns(p); if (pr.why) { ref(pr.why.reason, pr.why.message); continue; }
      if (op.after == null) { ref('cell-removed', 'the other copy removed this ' + (op.kind === 'figure' ? 'figure' : 'text') + ' (a page was reorganised there): that is not merged'); continue; }
      if (op.kind === 'figure') {
        var R = RR.read(items, { page: p }), k = R.sheet[op.cell]; if (!k) { ref('no-such-cell', 'this copy prints no figure ' + op.cell + ' on page ' + p); continue; }
        r.now = k.text;
        if (typeof op.after.v === 'number' && k.v === op.after.v) { r.status = 'same'; r.will = k.text; res.push(r); continue; }   // this copy already prints it (a page the other copy only recorded, or the same figure)
        if (op.after.f != null && k.f) { r.status = 'follows'; r.will = null; res.push(r); continue; }   // a total: it follows its figures (written with them), checked after the read-back
        if (typeof op.after.v !== 'number') {   // a text in a table cell
          var T = await targets(p), t = T.list.filter(function (x) { return x.cell === op.cell && x.kind !== 'image'; })[0]; if (!t) { ref('no-target', 'the editor offers no place to change ' + op.cell + ' on page ' + p); continue; }
          if (t.lock) { ref(t.lock, t.why); continue; }
          var nt = String(op.after.v); r.now = t.text; if (nt === t.text) { r.status = 'same'; r.will = nt; res.push(r); continue; }
          push({ cell: op.cell, page: p, box: t.edit || t.box, oldText: t.text, newText: nt, align: 'left' }); r.status = 'write'; r.will = nt; res.push(r); continue;
        }
        var F = PW.figureEdits(R, op.cell, String(op.after.v)); if (!F.ok) { ref(F.reason, F.message); continue; }
        if (F.same) { r.status = 'same'; r.will = k.text; res.push(r); continue; }
        F.edits.forEach(push); items = PW.applyToItems(items, F.edits).pages; r.status = 'write'; r.will = F.edits[0].newText; r.followed = F.followed; res.push(r);
      } else {   // a text run outside a table: _door_text, cell A<run + 1>
        var T2 = await targets(p), idx = Number(String(op.cell).slice(1)) - 1, t2 = T2.list.filter(function (x) { return x.kind === 'run' && !x.cell && x.run === idx; })[0];
        if (!t2) { ref('no-target', 'this copy has no editable text no. ' + (idx + 1) + ' on page ' + p); continue; }
        if (t2.lock) { ref(t2.lock, t2.why); continue; }
        var nt2 = String(op.after.v); r.now = t2.text; if (nt2 === t2.text) { r.status = 'same'; r.will = nt2; res.push(r); continue; }
        push({ cell: op.cell, page: p, box: t2.edit || t2.box, oldText: t2.text, newText: nt2, align: 'left' }); r.status = 'write'; r.will = nt2; res.push(r);
      }
    }
    if (false /*MUT-DROPLAST*/) edits.pop();
    var bad = res.filter(function (x) { return x.status === 'refused'; });
    if (bad.length) return { ok: false, bytes: A.bytes, res: res, pages: [], items: A.items, changes: [] };
    if (!edits.length) return { ok: true, bytes: A.bytes, res: res, pages: [], items: A.items, changes: [] };
    var W = await PW.rewriteText(A.bytes, edits, { substitute: true });
    if (!W.ok) { var f = W.refused[0] || {}; res.forEach(function (x) { if (x.status === 'write' && (!f.cell || x.op.cell === f.cell)) { x.status = 'refused'; x.reason = f.reason; x.message = f.message; } }); return { ok: false, bytes: A.bytes, res: res, pages: [], items: A.items, changes: [] }; }
    var pages = []; edits.forEach(function (e) { if (pages.indexOf(e.page) < 0) pages.push(e.page); }); pages.sort(function (a, b) { return a - b; });
    return { ok: true, bytes: W.bytes, res: res, pages: pages, items: items, changes: W.changes };
  }

  // ── the analysis (R4, R6, R7, R8): what each side did since the fork, from the engine's own merge ──
  // the value a side's FIRST record of a cell observed: when a page was first read by the page (actor "report-reader", the cell new to the chain) that value is the printed original, not an edit.
  //   Without it, two people who each first opened the same page (the shared start never recorded it) and changed DIFFERENT cells would be told every cell of it is a conflict (F3.1 #5).
  function observed(entries, from, sheet, cell) {
    for (var i = from; i < entries.length; i++) { var ops = entries[i].payload.ops || []; for (var j = 0; j < ops.length; j++) { var o = ops[j]; if (o.sheet === sheet && o.cell === cell) return entries[i].actor === 'report-reader' && o.before == null ? o.after : null; } }
    return null;
  }
  function sameCell(x, y) { return (x == null && y == null) || (x != null && y != null && x.v === y.v); }
  function rowOf(cell) { return String(cell).replace(/^[A-Z]+/, ''); }
  function analyse(env, A, g) {
    var m = g.m, ah = g.ah, bh = g.bh, fork = m.fork, base = env.SH.asOf(ah, fork), out = { changes: [], conflicts: [], follows: [], notMerged: [], mine: [], same: 0, recorded: 0, auto: {} }, seen = {};
    var cellOf = function (S, sh, c) { return S[sh] && S[sh][c] ? S[sh][c] : null; };
    var detail = function (sh, cell) { var d = cellOf(m.merged, sh, 'A' + rowOf(cell)); return d && typeof d.v === 'string' ? d.v : null; };
    var other = function (kd, sheet, cell, sb, both, extra) {   // one line per ROW of a record sheet (an added text is A<n> = the text, B<n> = where): never two lines for one addition
      var k = sheet + '#' + rowOf(cell); if (seen[k]) return; seen[k] = 1; out.notMerged.push(Object.assign({ sheet: sheet, cell: cell, what: kd.what, page: kd.page, detail: kd.what === 'added text' || kd.what === 'form field' ? detail(sheet, cell) : null, who: sb && sb.actor, at: sb && sb.at, both: !!both }, extra || {}));
    };
    (m.applied || []).forEach(function (x) {
      var kd = kindOf(x.sheet, env.PH), after = cellOf(m.merged, x.sheet, x.cell);
      if (x.from === 'both') { out.same++; if (kd.kind === 'figure' && after && after.f != null && !sameCell(cellOf(base, x.sheet, x.cell), after)) out.follows.push({ key: x.sheet + '!' + x.cell, sheet: x.sheet, cell: x.cell, kind: kd.kind, page: kd.page, same: true }); return; }   // a total both sides changed to the SAME value may still need both changes (X + dx, Y + dy with dx = dy)
      if (x.from === 'a') { var sa = lastSet(ah, fork, x.sheet, x.cell), oa0 = observed(ah, fork, x.sheet, x.cell); if (oa0 && sameCell(oa0, after)) { out.recorded++; return; } out.mine.push({ sheet: x.sheet, cell: x.cell, kind: kd.kind, page: kd.page, before: shown(cellOf(base, x.sheet, x.cell)), after: shown(after), who: sa && sa.actor, at: sa && sa.at }); return; }
      var sb = lastSet(bh, fork, x.sheet, x.cell), before = cellOf(base, x.sheet, x.cell);
      if (kd.kind === 'other' /*MUT-NOTMERGED*/) { other(kd, x.sheet, x.cell, sb); return; }
      out.changes.push({ sheet: x.sheet, cell: x.cell, kind: kd.kind, page: kd.page, before: before, after: after, who: sb && sb.actor, at: sb && sb.at, seq: sb && sb.seq });
    });
    (m.conflicts || []).forEach(function (c) {
      var kd = kindOf(c.sheet, env.PH), sa = lastSet(ah, fork, c.sheet, c.cell), sb = lastSet(bh, fork, c.sheet, c.cell), key = c.sheet + '!' + c.cell;
      var row = { key: key, sheet: c.sheet, cell: c.cell, kind: kd.kind, page: kd.page, base: c.base, a: c.a, b: c.b, whoA: sa && sa.actor, atA: sa && sa.at, whoB: sb && sb.actor, atB: sb && sb.at };
      if (kd.kind === 'other') { out.auto[key] = 'a'; other(kd, c.sheet, c.cell, sb, true); return; }   // this copy's record stays; the other's is listed
      if (c.base == null) {   // the shared start never recorded this cell: each side's first record of it is the printed original; a side whose final value IS that original changed nothing
        var oa = observed(ah, fork, c.sheet, c.cell), ob = observed(bh, fork, c.sheet, c.cell);
        if (oa && sameCell(oa, c.a) && !(ob && sameCell(ob, c.b))) { out.auto[key] = 'b'; out.changes.push({ sheet: c.sheet, cell: c.cell, kind: kd.kind, page: kd.page, before: oa, after: c.b, who: sb && sb.actor, at: sb && sb.at, seq: sb && sb.seq }); return; }
        if (ob && sameCell(ob, c.b) && !(oa && sameCell(oa, c.a))) { out.auto[key] = 'a'; out.mine.push({ sheet: c.sheet, cell: c.cell, kind: kd.kind, page: kd.page, before: shown(ob), after: shown(c.a), who: sa && sa.actor, at: sa && sa.at }); return; }
      }
      if (c.a && c.b && c.a.f != null && c.b.f != null /*MUT-DERIVED*/) out.follows.push(row);   // R7: a total both sides changed follows the figures; it is not a choice
      else out.conflicts.push(row);
    });
    out.changes.sort(byOrder); out.conflicts.sort(byOrder);
    return out;
  }
  function opOf(c) { return { sheet: c.sheet, cell: c.cell, kind: c.kind, page: c.page, after: c.after, before: c.before }; }

  // ── words ──
  function label(c) { return c.kind === 'text' ? 'text no. ' + (Number(String(c.cell).slice(1))) : (c.cell ? 'figure ' + c.cell : 'cell'); }
  function who(w, at) { return w ? ' (' + w + (at ? ', ' + when(at) : '') + ')' : ''; }
  function changeWords(c) {
    var b = c.now != null ? c.now : shown(c.before), a = c.will != null ? c.will : shown(c.after);
    if (c.status === 'refused') return 'Page ' + c.page + ', ' + label(c) + ': cannot be written here (' + c.reason + ': ' + c.message + ')';
    if (c.status === 'same') return 'Page ' + c.page + ', ' + label(c) + ': already ' + a;
    if (c.status === 'follows') return 'Page ' + c.page + ', ' + label(c) + ' is a total: it follows the figures above it';
    return 'Page ' + c.page + ', ' + label(c) + ': ' + b + ' -> ' + a + who(c.who, c.at);
  }
  function conflictWords(c) {
    return 'Page ' + c.page + ', ' + label(c) + ': this copy has ' + shown(c.a) + who(c.whoA, c.atA) + ', the other copy has ' + shown(c.b) + who(c.whoB, c.atB) + '; the shared start had ' + shown(c.base) + '. Pick one.';
  }
  function notMergedWords(n) {
    var pg = n.page ? ' on page ' + n.page : '';
    return 'Changed in the other copy, not merged: ' + n.what + (n.detail ? ' "' + n.detail + '"' : '') + pg + who(n.who, n.at) + (n.both ? ' (both copies changed it; this copy\'s record is kept)' : '');
  }

  async function inspect(env, A, B) {
    var g = await gate(env, A, B); if (!g.ok) return g;
    var a = analyse(env, A, g), W = await buildWrites(env, A, a.changes.map(opOf)), changes = a.changes.map(function (c, i) {
      var r = W.res[i] || {}; var o = Object.assign({}, c, { status: r.status, now: r.now, will: r.will, reason: r.reason, message: r.message, followed: r.followed }); o.words = changeWords(o); return o;
    });
    a.conflicts.forEach(function (c) { c.words = conflictWords(c); }); a.notMerged.forEach(function (n) { n.words = notMergedWords(n); });
    var refused = changes.filter(function (c) { return c.status === 'refused'; });
    var out = { ok: true, fork: g.m.fork, theirsEntries: g.bh.length - g.m.fork, mineEntries: g.ah.length - g.m.fork, recorded: a.recorded, changes: changes, conflicts: a.conflicts, follows: a.follows, notMerged: a.notMerged, mine: a.mine, same: a.same, refused: refused, head: g.head,
      mergeable: !refused.length };
    log('§MERGE-INSPECT ok=true fork=' + out.fork + ' theirs=' + out.theirsEntries + ' mine=' + out.mineEntries + ' changes=' + changes.length + ' write=' + changes.filter(function (c) { return c.status === 'write'; }).length + ' same=' + changes.filter(function (c) { return c.status === 'same'; }).length + ' follows=' + changes.filter(function (c) { return c.status === 'follows'; }).length +
      ' refused=' + refused.length + ' conflicts=' + a.conflicts.length + ' totalsFollow=' + a.follows.length + ' notMerged=' + a.notMerged.length + ' mineChanged=' + a.mine.length + ' recordedOnly=' + a.recorded + ' bothSame=' + a.same);
    return out;
  }

  async function commit(env, A, B, picks, opts) {
    opts = opts || {}; var SH = env.SH, g = await gate(env, A, B); if (!g.ok) return g;
    var a = analyse(env, A, g), all = {}, missing = [];
    Object.keys(a.auto).forEach(function (k) { all[k] = a.auto[k]; });   // a side that only observed the original: the other side's change stands
    a.conflicts.forEach(function (c) { var p = picks && picks[c.key]; if (p === 'a' || p === 'b') all[c.key] = p /*MUT-PICK*/; else if (opts.silent /*MUT-SILENT*/) all[c.key] = 'b'; else missing.push(c); });
    if (missing.length) return no('unresolved', missing.length + (missing.length === 1 ? ' conflict has' : ' conflicts have') + ' no pick: ' + missing.map(function (c) { return label(c) + ' on page ' + c.page; }).join(', ') + '. Nothing is merged until each is picked.', { unresolved: missing });
    a.follows.forEach(function (c) { all[c.key] = 'a'; });                                    // R7: recorded as this copy's value; the next entry records what the page prints
    var me = await SH.mergeEntry(g.ah, g.bh, all, opts.actor || 'you', opts.at);
    if (me.verdict !== 'RECORDED') return no('engine-' + String(me.verdict).toLowerCase(), me.why || 'the history engine did not record the merge');
    var wops = []; me.entry.payload.ops.forEach(function (o) { var kd = kindOf(o.sheet, env.PH); if (kd.kind === 'other') return; wops.push({ sheet: o.sheet, cell: o.cell, kind: kd.kind, page: kd.page, after: o.after, before: o.before }); });
    wops.sort(byOrder);
    var W = await buildWrites(env, A, wops);
    if (!W.ok) { var bad = W.res.filter(function (x) { return x.status === 'refused'; }); return no('unwritable', 'Nothing is merged: ' + bad.map(function (x) { return 'page ' + x.op.page + ' ' + label(x.op) + ' (' + x.reason + ': ' + x.message + ')'; }).join('; ') + '.', { refused: bad }); }
    log('§MERGE-COMMIT ok=true entries=' + g.ah.length + '+1 ops=' + me.entry.ops + ' writes=' + W.res.filter(function (x) { return x.status === 'write'; }).length + ' pages=' + W.pages.join(',') + ' picks=' + JSON.stringify(me.entry.meta.merge.picks) + ' derived=' + a.follows.length + ' bytesIn=' + A.bytes.length + ' bytesOut=' + W.bytes.length);
    return { ok: true, bytes: W.bytes, pages: W.pages, changes: W.changes, res: W.res, entry: me.entry, line: me.line, snapshot: me.snapshot, derived: a.follows.map(function (c) { return c.key; }), history: g.ah, head: g.head, otherEntries: me.entry.meta.merge.otherEntries };
  }

  // after the merged bytes were read back: the printed figures must equal the record (what PdfHistory.check demands at the next open). A derived total (R7) may differ: it is recorded by one more entry
  async function reconcile(env, A, C, items, actor, at) {
    var SH = env.SH, RR = env.RR, PH = env.PH, final = C.snapshot, miss = [], derived = {}; (C.derived || []).forEach(function (k) { derived[k] = 1; });
    Object.keys(final).forEach(function (s) {
      var kd = kindOf(s, PH); if (kd.kind !== 'figure' || !(kd.page <= items.length)) return;
      var was = final[s], now = RR.toSnapshot(RR.read(items, { page: kd.page })).Report, all = {}; Object.keys(was).concat(Object.keys(now)).forEach(function (c) { all[c] = 1; });
      Object.keys(all).forEach(function (c) { var h = was[c] ? was[c].v : undefined, n = now[c] ? now[c].v : undefined; if (h !== n) miss.push({ sheet: s, cell: c, history: h, printed: n, f: was[c] ? was[c].f : null, derived: !!derived[s + '!' + c] }); });
    });
    var bad = miss.filter(function (x) { return !x.derived; });
    if (bad.length) return no('reread-differs', 'The merged file does not print what its history says: ' + bad[0].cell + ' prints ' + bad[0].printed + ' but the record says ' + bad[0].history + ' (' + bad.length + ' cells). Nothing is merged.', { first: bad[0], count: bad.length });
    var entries = [C.entry], lines = [C.line], snap = final, follow = null;
    if (miss.length /*MUT-NOFOLLOW*/) {
      var next = {}; Object.keys(final).forEach(function (s) { next[s] = Object.assign({}, final[s]); });
      miss.forEach(function (x) { next[x.sheet][x.cell] = { v: x.printed, f: x.f }; });
      var r = await SH.record(C.history.concat([C.entry]), final, next, (actor || 'you') + ' (merge: totals follow)', at);
      if (r.entry) { entries.push(r.entry); lines.push(r.line); snap = next; follow = miss.map(function (x) { return x.sheet + '!' + x.cell; }); }
    }
    log('§MERGE-RECONCILE ok=true entries=' + entries.length + ' totalsFollowed=' + JSON.stringify(follow || []) + ' cellsChecked=' + Object.keys(final).length);
    return { ok: true, entries: entries, lines: lines, snapshot: snap, followed: follow || [] };
  }

  // undo / redo of a merge (R10): ONE entry that returns every cell the merge changed, or applies them again
  async function turn(env, history, from, to, actor, at) {
    var r = await env.SH.record(history, from, to, actor, at); return r;
  }
  return { inspect: inspect, commit: commit, reconcile: reconcile, turn: turn, kindOf: kindOf, buildWrites: buildWrites, changeWords: changeWords, conflictWords: conflictWords, notMergedWords: notMergedWords };
});
