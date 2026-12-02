// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// explain.js - "Explain this figure": HOW the page's own arithmetic produces one printed figure, like SQL EXPLAIN. PURE (node + browser, UMD): no DOM, no PDF code, no hashing.
// Implementing bim-compiler prompts/PDF_EDITING_BASICS.md F2 (F2.2 R5-R8) - Witnesses: W-EXPLAIN (pdf/tests/witness_explain.js) + corpus_explain.js.
// DERIVES NOTHING. The relations are the ones the page ALREADY finds, one owner each: report_reader.js `checks` (SUM, ROW / ROWCELL, PROD, TOTAL; the rounding of a product is the reader's own decMulRound) and, across pages, the marks
//   (door_marks.js assemble + the engine's own check, erp/sheet_door.js check). This file only FORMATS a relation that is held, with exact decimals (BigInt) for the numbers it shows, and says what no relation produces: nothing.
//   No OCR, no model, no guess: a figure no relation produces gets exactly NONE, and no formula, list or box.
// D = { RR, cellsOf (edit_layer.js cellsOf), DM?, SD? }  (DM / SD = door_marks.js / sheet_door.js, only when the marks are loaded)
// explain(D, R, page, cell, opts) -> { ok:true, source:'page'|'marks', kind:'SUM'|'PROD'|'ROW'|'ROWCELL'|'TOTAL'|'LINE'|'SUBTOTAL', cell, page, printed, computed, holds:true|false|null, diff, head, terms:[{page, cell, text, label, k, row}], lines:[...] }
//                                | { ok:false, none:true, cell, page, words }          opts = { marks: { tpl, rd } }  rd(page) -> the reader's result of that page
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Explain = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var NONE = 'No relation on this page produces this figure.';
  function log(s) { if (typeof console !== 'undefined') console.log(s); }
  // ── exact decimals, for what is SHOWN (the verdict is the reader's / the engine's own) ──
  function dec(s) { var m = /^(-)?(\d+)(?:\.(\d+))?$/.exec(String(s)); if (!m) return null; var f = m[3] || ''; return { n: BigInt(m[2] + f) * (m[1] ? BigInt(-1) : BigInt(1)), s: f.length }; }
  function up(x, s) { return x.n * BigInt(10) ** BigInt(s - x.s); }
  function add(a, b) { var s = Math.max(a.s, b.s); return { n: up(a, s) + up(b, s), s: s }; }
  function neg(x) { return { n: -x.n, s: x.s }; }
  function sub(a, b) { return add(a, neg(b)); }
  function zero() { return { n: BigInt(0), s: 0 }; }
  function str(x, dp) {   // x as a plain decimal string with at least dp decimals
    var s = Math.max(dp || 0, x.s), n = up(x, s), neg_ = n < BigInt(0), a = (neg_ ? -n : n).toString(); while (a.length <= s) a = '0' + a;
    return (neg_ ? '-' : '') + (s ? a.slice(0, a.length - s) + '.' + a.slice(a.length - s) : a);
  }
  function fmt(x, dp, style, grouped) {   // x as the page prints figures: its decimal mark (. or ,) and, when the page groups thousands, its group mark
    var t = str(x, dp), neg_ = t.charAt(0) === '-', u = neg_ ? t.slice(1) : t, p = u.split('.'); if (grouped) p[0] = p[0].replace(/\B(?=(\d{3})+$)/g, style === 'comma' ? '.' : ',');
    return (neg_ ? '-' : '') + p.join(style === 'comma' ? ',' : '.');
  }
  // ── the page's own words ──
  function splitA(a) { var m = /^([A-Z]+)(\d+)$/.exec(String(a)); return m ? { col: m[1], row: Number(m[2]) } : null; }
  function colLess(a, b) { return a.length - b.length || (a < b ? -1 : a > b ? 1 : 0); }
  function clip(t) { t = String(t).replace(/\s+/g, ' ').trim(); return t.length > 40 ? t.slice(0, 39) + '…' : t; }
  function colLabel(R, col, fromRow) {   // the nearest printed TEXT above the rows, in that column; else the column letter
    for (var r = fromRow - 1; r >= 1; r--) { var k = R.sheet[col + r]; if (k && k.t === 's' && k.text) return clip(k.text); }
    return 'column ' + col;
  }
  function rowLabel(R, row) {   // the leftmost printed TEXT on the row
    var best = null; Object.keys(R.sheet).forEach(function (a) { var s = splitA(a); if (s && s.row === row && R.sheet[a].t === 's' && R.sheet[a].text && (!best || colLess(s.col, best.col) < 0)) best = { col: s.col, text: R.sheet[a].text }; });
    return best ? clip(best.text) : '';
  }
  function fig(D, R, a) { var k = R.sheet[a]; if (!k || k.t !== 'n') return null; var n = D.RR.parseNum(k.text, R.style); return n && !n.dash ? { k: k, n: n, d: dec(n.d) } : (n && n.dash ? { k: k, n: n, d: zero() } : null); }
  function dpOf(list) { var dp = 0; list.forEach(function (x) { if (x && x.n && x.n.dp > dp) dp = x.n.dp; }); return dp; }
  function groupedIn(R, texts) { var re = R.style === 'comma' ? /\d\.\d{3}(?!\d)/ : /\d,\d{3}(?!\d)/; return texts.some(function (t) { return re.test(String(t)); }); }
  function done(o) { var r = Object.assign({ ok: true }, o); return r; }
  function none(cell, page, why) { var r = { ok: false, none: true, cell: cell, page: page, words: NONE + (why ? ' ' + why : '') }; return r; }
  function gap(a, b) { var x = dec(a), y = dec(b); return x && y ? str(sub(x, y), Math.max(x.s, y.s)).replace(/^-/, '') : '?'; }

  // ── the page's own checks (report_reader.js checks) ──
  function fromChecks(D, R, page, cell) {
    var checks = R.checks || [], self = fig(D, R, cell); if (!self) return null;
    var at = splitA(cell); if (!at) return null;
    var mk = function (kind, head, terms, computed, holds, dp, extra) {
      holds = holds; /*MUT-HOLDS*/
      var grouped = groupedIn(R, [self.k.text].concat(terms.map(function (t) { return t.text; }))), c = fmt(computed, dp, R.style, grouped), diff = fmt(sub(self.d, computed), dp, R.style, grouped).replace(/^-/, ''), ln = [];
      ln.push(self.k.text + ' (' + cell + ') ' + head);
      terms.forEach(function (t) { var byCol = kind === 'PROD' || kind === 'ROW' || kind === 'ROWCELL'; ln.push((t.k < 0 ? '- ' : '') + (byCol ? t.label + ' (row ' + t.row + ')' : 'row ' + t.row + (t.label ? ' (' + t.label + ')' : '')) + ': ' + t.text + ' [' + t.cell + ']'); });
      ln.push('Worked out: ' + c + '. The page prints ' + self.k.text + '. ' + (holds === true ? 'It adds up' + (diff.replace(/[0.,]/g, '') === '' ? '.' : ' (within the half-cent the page allows; the exact difference is ' + diff + ').') : 'It does not add up: the difference is ' + diff + '.'));
      return done(Object.assign({ source: 'page', kind: kind, cell: cell, page: page, printed: self.k.text, computed: c, holds: holds, diff: diff, head: head, terms: terms, lines: ln }, extra || {}));
    };
    // TOTAL: a total below a proved subtotal = that subtotal +/- the figures printed between (tax, discount)
    var T = checks.filter(function (c) { return c.kind === 'TOTAL' && c.cell === cell; })[0];
    if (T) {
      var tt = T.terms.map(function (t) { var f = fig(D, R, t.cell), s = splitA(t.cell); return { page: page, cell: t.cell, text: f.k.text, label: rowLabel(R, s.row), k: t.k, row: s.row, _d: f.d }; }), acc = zero(); tt.forEach(function (t) { acc = t.k < 0 ? sub(acc, t._d) : add(acc, t._d); });
      tt.forEach(function (t) { delete t._d; });
      return mk('TOTAL', '= ' + tt.map(function (t, i) { return (i ? (t.k < 0 ? ' - ' : ' + ') : (t.k < 0 ? '-' : '')) + (t.label || t.cell); }).join('') + ' (the total printed below a subtotal that adds up)', tt, acc, T.ok, dpOf([self].concat(T.terms.map(function (t) { return fig(D, R, t.cell); }))));
    }
    // SUM: a total of the rows above it
    var S = checks.filter(function (c) { return c.kind === 'SUM' && c.cell === cell; })[0];
    if (S) {
      var cs = D.cellsOf(S.range); /*MUT-ROWIN*/ var st = splitA(cs[0]), lab = colLabel(R, st.col, st.row), tm = [], sum = zero(), fs = [];
      cs.forEach(function (a) { var f = fig(D, R, a); if (!f) return; var s = splitA(a); tm.push({ page: page, cell: a, text: f.k.text, label: rowLabel(R, s.row), k: 1, row: s.row }); sum = add(sum, f.d); fs.push(f); });
      var r0 = splitA(cs[0]).row, r1 = splitA(cs[cs.length - 1]).row;
      return mk('SUM', '= sum of rows ' + r0 + ' to ' + r1 + ' of ' + lab + ' (' + tm.length + ' figure' + (tm.length === 1 ? '' : 's') + ')', tm, sum, S.ok, dpOf(fs.concat([self])));
    }
    // a row rule that failed on this cell
    var B = checks.filter(function (c) { return c.kind === 'ROWCELL' && c.cell === cell; })[0];
    var Rw = B ? checks.filter(function (c) { return c.kind === 'ROW' && c.target === at.col; })[0] : checks.filter(function (c) { return c.kind === 'ROW' && c.target === at.col && c.body.indexOf(at.row) >= 0; })[0];
    if (Rw) {
      var rt = Rw.terms.map(function (t) { var a = t.col + at.row, f = fig(D, R, a) || { k: { text: '(nothing printed)' }, n: { dp: 0 }, d: zero() }; return { page: page, cell: a, text: f.k.text, label: colLabel(R, t.col, Math.min.apply(null, Rw.body)), k: t.k, row: at.row, _d: f.d, _f: f }; }), ac = zero();
      rt.forEach(function (t) { ac = t.k < 0 ? sub(ac, t._d) : add(ac, t._d); });
      var dpR = dpOf(rt.map(function (t) { return t._f; }).concat([self])); rt.forEach(function (t) { delete t._d; delete t._f; });
      return mk(B ? 'ROWCELL' : 'ROW', '= ' + rt.map(function (t, i) { return (i ? (t.k < 0 ? ' - ' : ' + ') : (t.k < 0 ? '-' : '')) + t.label; }).join('') + ' on this row (row ' + at.row + ')', rt, ac, !B, dpR);
    }
    // PROD: quantity x price on this row, the amount rounded as the reader proved it
    var P = checks.filter(function (c) { return c.kind === 'PROD' && c.target === at.col && c.body.indexOf(at.row) >= 0; })[0];
    if (P) {
      var fx = fig(D, R, P.factors[0] + at.row), fy = fig(D, R, P.factors[1] + at.row); if (!fx || !fy) return null;
      var pr = D.RR.decMulRound(fx.d, fy.d, P.dp), prod = { n: pr, s: P.dp }, lx = colLabel(R, P.factors[0], Math.min.apply(null, P.body)), ly = colLabel(R, P.factors[1], Math.min.apply(null, P.body));
      var tp = [{ page: page, cell: P.factors[0] + at.row, text: fx.k.text, label: lx, k: 1, row: at.row }, { page: page, cell: P.factors[1] + at.row, text: fy.k.text, label: ly, k: 1, row: at.row }];
      return mk('PROD', '= ' + lx + ' x ' + ly + ' on this row (' + fx.k.text + ' x ' + fy.k.text + ')', tp, prod, true, P.dp, { op: 'x' });
    }
    return null;
  }

  // ── across pages: the marks (door_marks.js assemble, the engine's own check) ──
  function fromMarks(D, M, page, cell) {
    if (!M || !M.tpl || !M.rd || !D.DM || !D.SD) return null;
    var A = D.DM.assemble(M.tpl, M.rd), E = D.DM.engine(M.tpl, M.rd); if (E.problems && E.problems.length) return { refused: E.problems[0] };
    var base = D.DM.baseOf(M.tpl); if (!A.multi && page !== base) return null;   // the marks of a one-page template speak of that page only
    var sty = A.R && A.R.style, ps = function (t) { return t == null ? t : sty === 'comma' ? String(t).replace('.', ',') : String(t); };   // the engine's decimals are '.'; the page's own mark is shown
    var tpl = A.tpl, sheetOf = function (p) { var r = M.rd(p); return r && r.sheet ? r : null; };
    var chk = D.SD.check(E.tpl, E.cells), checks = chk.checks || [], key = (A.multi ? 'p' + page + '!' : '') + cell;
    var where = function (vr) { return A.multi && A.vmap ? A.vmap[vr] : { page: base, row: vr }; };
    var addrOf = function (role, vr) {   // the real cell (page, address) that the virtual one stands for: the reader's own object, found by identity
      var col = tpl.lines.cols[role]; if (!col) return null; var w = where(vr); if (!w) return null;
      if (!A.multi) return { page: w.page, cell: col + w.row };
      var k = A.R.sheet[col + vr], R = sheetOf(w.page); if (!k || !R) return null;
      var hit = Object.keys(R.sheet).filter(function (a) { var s = splitA(a); return s && s.row === w.row && R.sheet[a] === k; })[0]; return hit ? { page: w.page, cell: hit } : null;
    };
    var at = function (a) { var f = a && sheetOf(a.page); return f && f.sheet[a.cell] ? f : null; };
    var term = function (a, role) { var R = at(a); if (!R) return null; var k = R.sheet[a.cell], s = splitA(a.cell); return { page: a.page, cell: a.cell, text: k.text, label: rowLabel(R, s.row) || D.DM.label('lines', role), k: 1, row: s.row }; };
    var L = tpl.lines || { from: 0, to: 0, cols: {} }, amtCol = L.cols.amount, role = null;
    Object.keys(tpl.header || {}).forEach(function (r) { if (tpl.header[r] === key) role = r; });
    if (role === 'subtotal') {
      var ck = checks.filter(function (c) { return c.check === 'subtotal'; })[0], tm = [];
      for (var vr = L.from; vr <= L.to; vr++) { var a = addrOf('amount', vr); if (!a) continue; /*MUT-PAGES*/ var t = term(a, 'amount'); if (t) tm.push(t); }
      var self = at({ page: page, cell: cell }); if (!tm.length || !self) return null;
      var pages = []; tm.forEach(function (t) { if (pages.indexOf(t.page) < 0) pages.push(t.page); });
      var head = '= sum of the ' + D.DM.label('lines', 'amount') + ' of every marked line (' + tm.length + ' lines on ' + (pages.length === 1 ? 'page ' : 'pages ') + pages.join(', ') + ')';
      var lines = [self.sheet[cell].text + ' (' + (page > 1 || A.multi ? 'page ' + page + ', ' : '') + cell + ') ' + head];
      tm.forEach(function (t) { lines.push('page ' + t.page + ', row ' + t.row + (t.label ? ' (' + t.label + ')' : '') + ': ' + t.text + ' [' + t.cell + ']'); });
      var holds = ck ? ck.ok : null; lines.push(ck ? 'Worked out: ' + ps(ck.computed) + '. The page prints ' + self.sheet[cell].text + '. ' + (ck.ok ? 'It adds up.' : 'It does not add up: the difference is ' + ps(gap(ck.printed, ck.computed)) + '.') : 'The page could not judge this total: ' + (chk.reason || 'the check did not run') + '.');
      return done({ source: 'marks', kind: 'SUBTOTAL', cell: cell, page: page, printed: self.sheet[cell].text, computed: ck ? ps(ck.computed) : null, holds: holds, diff: ck ? ps(gap(ck.printed, ck.computed)) : null, head: head, terms: tm, lines: lines });
    }
    if (role) return null;   // another header cell (the grand total is judged by the ERP, the partner and date are text): no relation here
    if (amtCol) for (var v = L.from; v <= L.to; v++) {
      var aa = addrOf('amount', v); if (!aa || aa.page !== page || aa.cell !== cell) continue;
      var c2 = checks.filter(function (c) { return c.check === 'line' && c.row === v; })[0], q = addrOf('qty', v), p = addrOf('price', v), tq = q && term(q, 'qty'), tp = p && term(p, 'price'), me = at(aa); if (!c2 || !tq || !tp || !me) return null;
      tq.label = D.DM.label('lines', 'qty'); tp.label = D.DM.label('lines', 'price');
      var hd = '= ' + tq.label + ' x ' + tp.label + ' on this row (' + tq.text + ' x ' + tp.text + ')';
      return done({ source: 'marks', kind: 'LINE', cell: cell, page: page, printed: me.sheet[cell].text, computed: ps(c2.computed), holds: c2.ok, diff: ps(gap(c2.printed, c2.computed)), head: hd, terms: [tq, tp], lines: [me.sheet[cell].text + ' (' + cell + ') ' + hd, tq.label + ': ' + tq.text + ' [' + tq.cell + ']', tp.label + ': ' + tp.text + ' [' + tp.cell + ']', 'Worked out: ' + ps(c2.computed) + '. The page prints ' + me.sheet[cell].text + '. ' + (c2.ok ? 'It adds up.' : 'It does not add up: the difference is ' + ps(gap(c2.printed, c2.computed)) + '.')] });
    }
    return null;
  }

  function explain(D, R, page, cell, opts) {
    var o;
    if (!R || !R.sheet || !R.sheet[cell] || R.sheet[cell].t !== 'n') o = none(cell, page);
    else { o = fromChecks(D, R, page, cell); if (!o && opts && opts.marks) { var m = fromMarks(D, opts.marks, page, cell); o = m && m.refused ? none(cell, page, 'The marks on this file cannot be read: ' + m.refused) : m; } if (!o) o = none(cell, page); /*MUT-INVENT*/ }
    log('§EXPLAIN page=' + page + ' cell=' + cell + ' ok=' + o.ok + (o.ok ? ' source=' + o.source + ' kind=' + o.kind + ' terms=' + o.terms.length + ' printed=' + o.printed + ' computed=' + o.computed + ' holds=' + o.holds : ' none=true'));
    return o;
  }
  return { explain: explain, NONE: NONE, dec: dec, str: str };
});
