#!/usr/bin/env node
// ⚠ DO NOT REMOVE - W-HAND-MARKS (bim-compiler prompts/SHEET_FRONT_DOOR.md §37, build order 2). READ THE LOG after every run: every verdict is a §HANDMARKS line, the exit code is not evidence.
// Copyright (c) 2025-2026 Redhuan D. Oon  SPDX-License-Identifier: MIT
// WITNESS + MEASUREMENT ONLY - NO PRODUCT CODE IS CHANGED. A product fault this finds is REPORTED WITH ITS COUNT; a fix is a separate slice with its own spec section.
// THE ISSUE THIS PROVES OR DISPROVES (§37): the lane's promise is "the user MARKS the file and the ERP opens it as its document". Never measured: does marking BY HAND reach "Ready" on REAL invoices, and is the ERP draft then
//   the invoice? The ORACLE is not invented: a ZUGFeRD / Factur-X PDF carries its own invoice as XML inside the file (pdf.js getAttachments(), via pdf_open.js - the reader the page already has; no new library).
//   For each public file WITH such XML: find each XML value's PRINTED CELL on page 1 (the reader's own sheet), press the marks the way a user would (role, then that cell) through the page's own API (DoorMarks.template +
//   judge; the saved file is made by pdf/tests/marks_fixture.js, which W-PDF-MARKS M2/M3 proves equals what the real page downloads), record the FIRST reason the file stops, and for the Ready ones drop the marked PDF on the
//   LOCAL ERP (the real erp/idempiere.html, headless, the dialog answered OK as a user would) and compare the draft with the XML field by field.
// STOP REASONS, first one wins, in this order: no-xml | xml-unread | page1-no-table | partner/date not printed (by role) | lines on more than one page | line role not printed (by role) | the page's own verdict words | Ready.
//   A role the page does NOT need for "Ready" (number, currency, subtotal, total, price, amount) that is not printed is counted by role (§HANDMARKS-UNPRINTED) but is not a stop: the user simply leaves it out.
//   "Printed" = a cell of page 1 whose text IS the value (a user marks whole cells); a value only INSIDE a longer cell is counted apart ("inside"), a figure printed with a unit apart ("unit"). Nothing is guessed.
// CONTROL: a made ZUGFeRD-style file (the sample invoice + a CII XML that agrees with it) -> Ready, drafted, equal.   MUTANTS: a mark on the wrong cell (quantity and price swapped; the number on the date cell) -> NOT equal;
//   the XML's total / a line price changed -> NOT equal. Each must flip the verdict. A verdict with nothing judged prints INCONCLUSIVE. Corpus = the public set, UNTRUSTED data (read only; never executed).
// Command: env -u DBUS_SESSION_BUS_ADDRESS node pdf/tests/witness_hand_marks_oracle.js | tee logs/hand_marks_$(date +%s).log      (HM_CORPUS=<folder> HM_KIND=supplier|customer HM_NO_ERP=1 HM_ONLY=<n> HM_NO_CONTROL=1)
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), http = require('http'), crypto = require('crypto');
var ROOT = path.join(__dirname, '..', '..'), PDFD = path.join(ROOT, 'pdf'), ERP = path.join(ROOT, 'erp');
if (!global.crypto || !global.crypto.subtle) global.crypto = crypto.webcrypto;
if (!process.env.SQLJS) process.env.SQLJS = path.join(ROOT, 'tests/node_modules/sql.js');
var CORPUS = process.env.HM_CORPUS || '/tmp/wt-reader-ra/corpus_public', KIND = process.env.HM_KIND || 'supplier', NO_ERP = process.env.HM_NO_ERP === '1', ONLY = process.env.HM_ONLY ? Number(process.env.HM_ONLY) : 0;
var say = function (s) { process.stdout.write(s + '\n'); }, sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); }, J = JSON.stringify;
var pdfjs = require(path.join(ROOT, 'modeller/lib/pdfjs/pdf.min.js')); pdfjs.GlobalWorkerOptions.workerSrc = path.join(ROOT, 'modeller/lib/pdfjs/pdf.worker.min.js');
var PO = require(path.join(PDFD, 'pdf_open.js')), RR = require(path.join(PDFD, 'report_reader.js')), PW = require(path.join(PDFD, 'pdf_write.js')), DM = require(path.join(PDFD, 'door_marks.js')), SD = require(path.join(ERP, 'sheet_door.js')),
  MFX = require(path.join(PDFD, 'tests/marks_fixture.js')), MSI = require(path.join(PDFD, 'corpus/make_sample_invoice.js'));
var puppeteer; try { puppeteer = require('puppeteer'); } catch (e) { try { puppeteer = require(path.join(os.homedir(), 'bim-compiler', 'node_modules', 'puppeteer')); } catch (e2) { puppeteer = null; } }
var realLog = console.log, realWarn = console.warn; var quiet = function () { console.log = function () {}; console.warn = function () {}; }, loud = function () { console.log = realLog; console.warn = realWarn; };
var CHECKS = { judged: 0, failed: 0 };
function check(key, rule, ok, info) { CHECKS.judged++; if (!ok) CHECKS.failed++; say('  §HANDMARKS-CHECK key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + J(info).slice(0, 500))); }

// ═══ the oracle: the XML inside the file (CII = ZUGFeRD / Factur-X / XRechnung, UBL) ═══
// a minimal tree reader: local names only, attributes, text; entities and CDATA. (No library: the page has none either, and the XML here is only READ.)
function xmlTree(src) {
  var root = { n: '#', a: {}, c: [], t: '' }, st = [root], i = 0, ent = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
  var un = function (s) { return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, function (m, e) { return e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : (ent[e] != null ? ent[e] : m); }); };
  while (i < src.length) {
    var lt = src.indexOf('<', i);
    if (lt < 0) break;
    if (lt > i) st[st.length - 1].t += un(src.slice(i, lt));
    if (src.startsWith('<!--', lt)) { var e0 = src.indexOf('-->', lt); i = e0 < 0 ? src.length : e0 + 3; continue; }
    if (src.startsWith('<![CDATA[', lt)) { var e1 = src.indexOf(']]>', lt); st[st.length - 1].t += src.slice(lt + 9, e1 < 0 ? src.length : e1); i = e1 < 0 ? src.length : e1 + 3; continue; }
    if (src[lt + 1] === '?' || src[lt + 1] === '!') { var e2 = src.indexOf('>', lt); i = e2 < 0 ? src.length : e2 + 1; continue; }
    var gt = lt + 1, q = null; while (gt < src.length && (q || src[gt] !== '>')) { var ch = src[gt]; if (q) { if (ch === q) q = null; } else if (ch === '"' || ch === "'") q = ch; gt++; }
    var tag = src.slice(lt + 1, gt);
    if (tag[0] === '/') { if (st.length > 1) st.pop(); i = gt + 1; continue; }
    var self = tag[tag.length - 1] === '/', body = self ? tag.slice(0, -1) : tag, nm = /^[^\s/>]+/.exec(body)[0], a = {};
    body.slice(nm.length).replace(/([^\s=]+)\s*=\s*("([^"]*)"|'([^']*)')/g, function (m, k, v, d, s) { a[k.replace(/^.*:/, '')] = un(d != null ? d : s); return ''; });
    var node = { n: nm.replace(/^.*:/, ''), a: a, c: [], t: '' }; st[st.length - 1].c.push(node); if (!self) st.push(node); i = gt + 1;
  }
  return root.c[0] || null;
}
function descs(n, name, out) { out = out || []; (n.c || []).forEach(function (k) { if (k.n === name) out.push(k); descs(k, name, out); }); return out; }
function kids(n, name) { return (n.c || []).filter(function (k) { return k.n === name; }); }
function at(n, p) {   // 'A/B/C': A anywhere below n (first, depth first), then B, C as children
  var s = p.split('/'), cur = n && descs(n, s[0])[0]; for (var i = 1; cur && i < s.length; i++) cur = kids(cur, s[i])[0]; return cur || null;
}
var tx = function (n) { return n ? n.t.replace(/\s+/g, ' ').trim() : null; };
function xmlDate(s, fmt) { s = String(s || '').trim(); if (/^\d{8}$/.test(s) && (!fmt || fmt === '102')) return s.slice(0, 4) + '-' + s.slice(4, 6) + '-' + s.slice(6); if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10); return null; }
// -> { syntax, number, date, currency, seller:{name,country}, buyer:{name,country}, lineTotal, taxBasis, grand, tax, lines:[{name, qty, price, amount, unit}] } | { error }
function parseInvoice(xml) {
  var root = xmlTree(xml); if (!root) return { error: 'not XML' };
  if (/^(CrossIndustryInvoice|CrossIndustryDocument)$/.test(root.n)) {
    var doc = at(root, 'ExchangedDocument') || at(root, 'HeaderExchangedDocument') || {}, dt = at(doc, 'IssueDateTime/DateTimeString'), party = function (nm) { var p = descs(root, nm)[0]; return p ? { name: tx(at(p, 'Name')) || tx(kids(p, 'Name')[0]), country: tx(at(p, 'PostalTradeAddress/CountryID')) } : { name: null, country: null }; };
    var sum = descs(root, 'SpecifiedTradeSettlementHeaderMonetarySummation')[0] || descs(root, 'SpecifiedTradeSettlementMonetarySummation')[0], amt = function (nm) { return sum ? tx(kids(sum, nm)[0]) : null; };
    var lines = descs(root, 'IncludedSupplyChainTradeLineItem').map(function (li) {
      var q = at(li, 'BilledQuantity'), pr = at(li, 'NetPriceProductTradePrice/ChargeAmount') || at(li, 'GrossPriceProductTradePrice/ChargeAmount') || at(li, 'ChargeAmount');
      return { name: tx(at(li, 'SpecifiedTradeProduct/Name')), qty: tx(q), unit: q && q.a.unitCode || null, price: tx(pr), amount: tx(at(li, 'SpecifiedTradeSettlementLineMonetarySummation/LineTotalAmount')) };
    });
    return { syntax: 'CII', number: tx(kids(doc, 'ID')[0]), date: xmlDate(tx(dt), dt && dt.a.format), currency: tx(at(root, 'InvoiceCurrencyCode')), seller: party('SellerTradeParty'), buyer: party('BuyerTradeParty'),
      lineTotal: amt('LineTotalAmount'), taxBasis: amt('TaxBasisTotalAmount'), grand: amt('GrandTotalAmount'), tax: amt('TaxTotalAmount'), lines: lines };
  }
  if (root.n === 'Invoice') {   // UBL 2.x
    var pty = function (side) { var p = at(root, side + '/Party'); return p ? { name: tx(at(p, 'PartyLegalEntity/RegistrationName')) || tx(at(p, 'PartyName/Name')), country: tx(at(p, 'PostalAddress/Country/IdentificationCode')) } : { name: null, country: null }; };
    var mon = at(root, 'LegalMonetaryTotal'), ma = function (nm) { return mon ? tx(kids(mon, nm)[0]) : null; };
    return { syntax: 'UBL', number: tx(kids(root, 'ID')[0]), date: xmlDate(tx(kids(root, 'IssueDate')[0])), currency: tx(kids(root, 'DocumentCurrencyCode')[0]), seller: pty('AccountingSupplierParty'), buyer: pty('AccountingCustomerParty'),
      lineTotal: ma('LineExtensionAmount'), taxBasis: ma('TaxExclusiveAmount'), grand: ma('PayableAmount') || ma('TaxInclusiveAmount'), tax: tx(at(root, 'TaxTotal/TaxAmount')),
      lines: kids(root, 'InvoiceLine').map(function (li) { var q = kids(li, 'InvoicedQuantity')[0]; return { name: tx(at(li, 'Item/Name')), qty: tx(q), unit: q && q.a.unitCode || null, price: tx(at(li, 'Price/PriceAmount')), amount: tx(kids(li, 'LineExtensionAmount')[0]) }; }) };
  }
  return { error: 'XML root <' + root.n + '> is neither CII nor UBL invoice' };
}
// exact decimal strings, compared as numbers: '61.7500' == '61.75'
function dn(s) { if (s == null) return null; var m = /^([+-]?)(\d*)(?:\.(\d*))?$/.exec(String(s).trim()); if (!m || (m[2] === '' && !m[3])) return null; var f = (m[3] || '').replace(/0+$/, ''), i = (m[2] || '0').replace(/^0+(?=\d)/, ''); var neg = m[1] === '-' && (i !== '0' || f !== ''); return (neg ? '-' : '') + i + (f ? '.' + f : ''); }
var deq = function (a, b) { var x = dn(a), y = dn(b); return x != null && y != null && x === y; };
var norm = function (s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().toLowerCase(); };

// ═══ finding each XML value's PRINTED cell on page 1 (the reader's own sheet) ═══
var DATE_PATTERNS = ['dd.MM.yyyy', 'd.M.yyyy', 'dd/MM/yyyy', 'd/M/yyyy', 'MM/dd/yyyy', 'M/d/yyyy', 'yyyy-MM-dd', 'yyyy/MM/dd', 'dd-MM-yyyy', 'd MMM yyyy', 'dd MMM yyyy', 'd MMMM yyyy', 'dd MMMM yyyy', 'MMMM d, yyyy', 'MMM d, yyyy', 'MMMM dd, yyyy', 'd. MMMM yyyy', 'dd. MMMM yyyy', 'yyyyMMdd'];
var MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function fmtDate(iso, pat) {
  var y = iso.slice(0, 4), m = Number(iso.slice(5, 7)), d = Number(iso.slice(8, 10)), two = function (n) { return (n < 10 ? '0' : '') + n; };
  return pat.replace(/yyyy|MMMM|MMM|MM|M|dd|d/g, function (t) { return t === 'yyyy' ? y : t === 'MMMM' ? MONTH[m - 1] : t === 'MMM' ? MONTH[m - 1].slice(0, 3) : t === 'MM' ? two(m) : t === 'M' ? String(m) : t === 'dd' ? two(d) : String(d); });
}
function sheetCells(R) {
  return Object.keys(R.sheet || {}).map(function (a) { var s = DM.split(a), k = R.sheet[a], n = RR.parseNum(k.text, R.style);   // a role that is a figure reads its cell by parseNum whatever the reader typed it (bare digits are typed text, yet the page marks them as a quantity)
     return { a: a, col: s.col, row: s.row, text: k.text, t: k.t, d: n ? n.d : null, lead: leadNum(k.text, R.style) }; })
    .sort(function (x, y) { return x.row - y.row || (x.col.length - y.col.length || (x.col < y.col ? -1 : 1)); });
}
function leadNum(text, style) {   // a figure followed by a unit word ("1.00 kg", "2 Stk"): the number and the unit
  var m = /^\s*([+-]?[\d.,']+)\s+([^\d\s.,][^\s]*)\s*$/.exec(String(text)); if (!m) return null; var n = RR.parseNum(m[1], style); return n ? { d: n.d, unit: m[2] } : null;
}
function colRank(c) { return c.length * 100 + c.charCodeAt(0); }
// the printed cell of a TEXT value: whole-cell equality (a user marks whole cells); "inside" = only within a longer cell
function findText(cells, value) {
  var v = norm(value); if (!v) return { hit: null, inside: false };
  var eq = cells.filter(function (c) { return norm(c.text) === v; });
  var inside = !eq.length && cells.some(function (c) { return norm(c.text).indexOf(v) >= 0; });
  var split = !eq.length && !inside && cells.some(function (a, i) { return cells.slice(i + 1, i + 6).some(function (b) { return norm(a.text) + ' ' + norm(b.text) === v; }); });
  return { hit: eq[0] || null, inside: inside, split: split };
}
function findNum(cells, value, fromRow) {
  var eq = cells.filter(function (c) { return c.d != null && deq(c.d, value) && (!fromRow || c.row > fromRow); });
  return { hits: eq, unit: !eq.length && cells.some(function (c) { return c.lead && deq(c.lead.d, value); }), anywhere: cells.filter(function (c) { return c.d != null && deq(c.d, value); }) };
}
function findDate(cells, iso) {
  if (!iso) return { hit: null, inside: false };
  for (var i = 0; i < cells.length; i++) for (var p = 0; p < DATE_PATTERNS.length; p++) { var r = SD.isoDay(cells[i].text, DATE_PATTERNS[p]); if (r.ok && r.iso === iso) return { hit: cells[i], pattern: DATE_PATTERNS[p], inside: false }; }
  var yy = cells.some(function (c) { return DATE_PATTERNS.some(function (p) { return /yyyy/.test(p) && norm(c.text) === norm(fmtDate(iso, p).replace(iso.slice(0, 4), iso.slice(2, 4))); }); });   // printed with a two-digit year, which the page refuses by name
  var inside = cells.some(function (c) { return DATE_PATTERNS.some(function (p) { return c.text.indexOf(fmtDate(iso, p)) >= 0 && c.text.length > fmtDate(iso, p).length; }); });
  return { hit: null, inside: inside, yy: yy };
}
// the line rows: the columns (quantity, price, amount) and rows at which the XML's lines are printed, in order. The best distinct-column choice by lines matched.
function findLines(cells, O) {
  var rows = {}, numCols = {}; cells.forEach(function (c) { (rows[c.row] = rows[c.row] || {})[c.col] = c; if (c.d != null) numCols[c.col] = 1; });
  var rn = Object.keys(rows).map(Number).sort(function (a, b) { return a - b; }), cols = Object.keys(numCols).sort(function (a, b) { return colRank(a) - colRank(b); }), L = O.lines, best = null;
  var has = function (j, role) { return L[j][role] != null && dn(L[j][role]) != null; };
  var opt = function (role) { return L.some(function (l, j) { return has(j, role); }) ? cols.concat([null]) : [null]; };
  opt('qty').forEach(function (qc) { if (!qc) return; opt('price').forEach(function (pc) { if (pc === qc) return; opt('amount').forEach(function (ac) {
    if (ac && (ac === qc || ac === pc)) return;
    var prev = 0, found = [], miss = 0;
    L.forEach(function (l, j) {
      var hit = null; for (var k = 0; k < rn.length; k++) { var r = rn[k]; if (r <= prev) continue; var rc = rows[r], ok = rc[qc] && rc[qc].d != null && deq(rc[qc].d, l.qty) && (!pc || !has(j, 'price') || (rc[pc] && rc[pc].d != null && deq(rc[pc].d, l.price))) && (!ac || !has(j, 'amount') || (rc[ac] && rc[ac].d != null && deq(rc[ac].d, l.amount))); if (ok) { hit = r; break; } }
      if (hit) { found.push(hit); prev = hit; } else miss++;
    });
    var score = found.length * 10 + (pc ? 1 : 0) + (ac ? 1 : 0);
    if (!best || score > best.score) best = { score: score, qc: qc, pc: pc, ac: ac, rows: found, matched: found.length };
  }); }); });
  return best || { score: 0, qc: null, pc: null, ac: null, rows: [], matched: 0 };
}
// why a line's quantity was not found: anchored on the amount (or price) column, is the quantity printed with a unit in its own cell, merged with other figures in one cell, or not on that row at all?
function whyNoQty(cells, O) {
  var rows = {}; cells.forEach(function (c) { (rows[c.row] = rows[c.row] || []).push(c); });
  var w = { unit: 0, merged: 0, plain: 0, noRow: 0 };
  O.lines.forEach(function (l) {
    var anchor = Object.keys(rows).filter(function (r) { return rows[r].some(function (c) { return c.d != null && ((l.amount != null && deq(c.d, l.amount)) || (l.price != null && deq(c.d, l.price))); }); })[0];
    if (!anchor) { w.noRow++; return; }
    var tok = function (c) { return String(c.text).split(/\s+/).some(function (t) { var n = RR.parseNum(t, 'dot') || RR.parseNum(t, 'comma'); return n && deq(n.d, l.qty); }); };
    if (rows[anchor].some(function (c) { return c.lead && deq(c.lead.d, l.qty); })) w.unit++; else if (rows[anchor].some(function (c) { return c.d == null && tok(c); })) w.merged++; else w.plain++;
  });
  return w;
}
function itemCol(cells, rowsFound, O, not) {
  var byCol = {};
  rowsFound.forEach(function (r, j) { cells.filter(function (c) { return c.row === r && c.d == null && !c.lead && not.indexOf(c.col) < 0; }).forEach(function (c) { var o = byCol[c.col] = byCol[c.col] || { n: 0, rel: 0 }; o.n++; var t = norm(c.text), nm = norm(O.lines[j].name); if (nm && (t === nm || nm.indexOf(t) === 0 && t.length >= 4 || t.indexOf(nm) >= 0)) o.rel++; }); });
  var cs = Object.keys(byCol).sort(function (a, b) { return byCol[b].n - byCol[a].n || byCol[b].rel - byCol[a].rel || colRank(a) - colRank(b); });
  return cs[0] ? { col: cs[0], n: byCol[cs[0]].n, rel: byCol[cs[0]].rel } : null;
}

// ═══ one file: from bytes to its FIRST stop reason (and the marked file when Ready) ═══
function wordsClass(w) { return String(w || '').replace(/"[^"]*"/g, '"…"').replace(/-?\d+([.,]\d+)*/g, 'N').replace(/\s+/g, ' ').trim(); }
var QUIET = function (fn) { quiet(); return Promise.resolve().then(fn).then(function (v) { loud(); return v; }, function (e) { loud(); throw e; }); };
async function analyse(bytes, kind, opts) {
  opts = opts || {}; var out = { stop: null, unprinted: {}, notes: [], picks: null, attempts: [] };
  var doc = await QUIET(function () { return PO.open(pdfjs, bytes, {}); });
  if (!doc.ok) { out.stop = 'not-opened:' + doc.named; return out; }
  out.pages = doc.pages;
  var names = Object.keys(doc.attachments), xmlName = names.filter(function (k) { return /\.xml$/i.test(k); })[0];
  if (!xmlName) { out.stop = 'no-xml'; return out; }
  var O = opts.oracle || parseInvoice(new TextDecoder('utf-8').decode(doc.attachments[xmlName])); out.xml = { name: xmlName, syntax: O.syntax || null };
  if (O.error) { out.stop = 'xml-unread'; out.notes.push(O.error); return out; }
  if (!O.lines || !O.lines.length) { out.stop = 'xml-no-lines'; out.notes.push('the XML profile carries no line items'); return out; }
  out.O = O;
  var R = await QUIET(function () { return RR.read(doc.items, { page: 1 }); }); out.R = R; out.pageVerdict = R.verdict;
  var cells = sheetCells(R); out.cells = cells.length;
  var later = async function () {   // where the XML's lines are printed when not on page 1: the best later page, by lines matched, then by lines located (their amount or price printed on a row)
    var best = null; for (var pg = 2; pg <= doc.pages; pg++) { var Rk = await QUIET(function () { return RR.read(doc.items, { page: pg }); }), ck = sheetCells(Rk); if (!ck.length) continue; var l = findLines(ck, O), w = whyNoQty(ck, O), located = O.lines.length - w.noRow;
      if (!best || l.matched > best.matched || (l.matched === best.matched && located > best.located)) best = { page: pg, matched: l.matched, located: located, unit: w.unit, merged: w.merged }; }
    return best;
  };
  if (!cells.length) { out.stop = 'page1-no-table'; out.notes.push(R.reason); if (doc.pages > 1) out.laterLines = await later(); return out; }
  var party = kind === 'customer' ? O.buyer : O.seller, miss = function (role, f) { out.unprinted[role] = typeof f === 'string' ? f : f.inside ? 'inside' : f.split ? 'split-over-cells' : f.yy ? 'two-digit-year' : 'absent'; };
  var picks = { kind: kind, sheet: 'Report', header: {}, cols: {} };
  // the partner (and, for a partner new to the books, its name and country)
  var pf = findText(cells, party.name); if (pf.hit) { picks.header.partner = pf.hit.a; picks.header.partnername = pf.hit.a; } else miss('partner', pf);
  if (party.country) { var cf = findText(cells, party.country); if (cf.hit) picks.header.countrycode = cf.hit.a; else miss('countrycode', cf); }
  var df = findDate(cells, O.date); if (df.hit) { picks.header.date = df.hit.a; picks.dateFormat = df.pattern; } else miss('date', O.date ? df : 'xml-date-unread');
  // the lines
  var ln = findLines(cells, O); out.lines = { xml: O.lines.length, matched: ln.matched, qc: ln.qc, pc: ln.pc, ac: ln.ac };
  var linesOk = ln.matched === O.lines.length, qtyWhy = null;
  if (!linesOk) {
    var w = whyNoQty(cells, O); out.linesWhy = w;
    if (doc.pages > 1) out.laterLines = await later();
    var L2 = out.laterLines, N = O.lines.length, onLater = !!L2 && L2.matched > 0 && ln.matched + L2.matched >= N - 0 || (!!L2 && ln.matched === 0 && L2.located >= N && w.noRow === N);
    out.spans = ln.matched > 0 && ln.matched < N && !!L2 && L2.matched > 0;   // some lines on page 1 and the rest on a later page
    qtyWhy = onLater || out.spans ? 'more-than-one-page' : w.unit > 0 && w.unit >= w.merged + w.plain ? 'with-unit' : w.merged > 0 && w.merged >= w.plain ? 'merged-in-a-cell' : w.noRow === N ? 'no-line-row' : 'absent';
    miss('qty', qtyWhy);
  }
  var last = ln.rows[ln.rows.length - 1] || 0;
  if (linesOk) {
    picks.cols.qty = ln.qc; if (ln.pc) picks.cols.price = ln.pc; else miss('price', 'absent'); if (ln.ac) picks.cols.amount = ln.ac; else miss('amount', 'absent');
    var ic = itemCol(cells, ln.rows, O, [ln.qc, ln.pc, ln.ac]); if (ic) { picks.cols.product = ic.col; out.itemRel = ic.rel + '/' + O.lines.length; } else miss('item', 'absent');
  }
  var nf = O.number ? findText(cells, O.number) : { hit: null }; if (nf.hit) picks.header.docno = nf.hit.a; else miss('docno', O.number ? nf : 'xml-number-unread');
  if (O.currency) { var uf = findText(cells, O.currency); if (uf.hit) picks.header.currency = uf.hit.a; else miss('currency', uf); }
  if (O.lineTotal) { var sf = findNum(cells, O.lineTotal, last).hits; if (sf.length) picks.header.subtotal = sf[0].a; else miss('subtotal', 'absent'); }
  if (O.grand) { var gf = findNum(cells, O.grand, last).hits; if (gf.length) picks.header.grandtotal = gf[gf.length - 1].a; else miss('grandtotal', 'absent'); }
  if (picks.header.subtotal && picks.header.subtotal === picks.header.grandtotal) delete picks.header.subtotal;   // one printed figure is the total; the lines are then not compared to a subtotal
  if (opts.mutatePicks) opts.mutatePicks(picks);   // a MUTANT only: a mark pressed on the wrong cell
  out.picks = picks;
  // the stop list, first wins: partner, date, lines (one page / which role), then the page's own words
  if (!picks.header.partner) { out.stop = 'not-printed:partner'; return out; }
  if (!picks.header.date) { out.stop = 'not-printed:date'; return out; }
  if (!linesOk) { out.stop = qtyWhy === 'more-than-one-page' ? 'lines-more-than-one-page' : 'not-printed:qty-' + qtyWhy; return out; }
  if (!picks.cols.product) { out.stop = 'not-printed:item'; return out; }
  // the marks, lightest last: A every role printed; B without subtotal and total; C also without price and amount. The first stop is the page's own words for A; Ready is the first attempt that reads ready.
  var ladder = [['all printed roles', picks], ['without subtotal and total', without(picks, ['subtotal', 'grandtotal'], [])], ['also without price and amount', without(picks, ['subtotal', 'grandtotal'], ['price', 'amount'])]], seen = {};
  for (var i = 0; i < ladder.length; i++) {
    var key = J(ladder[i][1]); if (seen[key]) continue; seen[key] = 1;
    var T = DM.template(ladder[i][1], R), jd = DM.judge(SD, T.tpl, R);
    out.attempts.push({ name: ladder[i][0], ready: jd.ready, verdict: jd.verdict, words: jd.words, problems: T.problems });
    if (jd.ready) { out.ready = { attempt: ladder[i][0], picks: ladder[i][1], tpl: T.tpl, judge: jd }; break; }
  }
  var first = out.attempts[0]; out.firstWords = first.words;
  out.stop = first.ready ? 'ready' : 'verdict:' + wordsClass(first.words);
  out.readyLater = !first.ready && !!out.ready;
  return out;
}
function without(p, hdr, cols) { var q = JSON.parse(JSON.stringify(p)); hdr.forEach(function (h) { delete q.header[h]; }); cols.forEach(function (c) { delete q.cols[c]; }); return q; }

// ═══ the corpus: unique by content, named by the manifest (public file names) ═══
function corpus() {
  var man = JSON.parse(fs.readFileSync(path.join(PDFD, 'tests/corpus_public_manifest.json'), 'utf8')), byHash = {}, files = [], dup = 0;
  man.files.forEach(function (f) { byHash[f.sha256] = f.path; });
  var found = []; try { fs.readdirSync(CORPUS).forEach(function (d) { var p = path.join(CORPUS, d); if (fs.statSync(p).isDirectory()) fs.readdirSync(p).forEach(function (f) { if (/\.pdf$/i.test(f)) found.push(path.join(p, f)); }); else if (/\.pdf$/i.test(d)) found.push(p); }); } catch (e) { return { files: [], err: String(e.message), manifest: man.files.length }; }
  var seen = {}, unknown = 0;
  found.sort().forEach(function (f) { var b = fs.readFileSync(f), h = crypto.createHash('sha256').update(b).digest('hex'); if (seen[h]) { dup++; return; } seen[h] = 1; if (!byHash[h]) { unknown++; return; } files.push({ name: byHash[h], sha: h, bytes: new Uint8Array(b) }); });
  files.sort(function (a, b) { return a.name < b.name ? -1 : a.name > b.name ? 1 : 0; });
  return { files: files, dup: dup, unknown: unknown, manifest: man.files.length, onDisk: found.length };
}
async function phaseA() {
  var C = corpus(); say('§HANDMARKS-CORPUS folder=' + CORPUS + ' onDisk=' + C.onDisk + ' unique=' + C.files.length + ' duplicates=' + C.dup + ' notInManifestOrSha=' + C.unknown + ' manifest=' + C.manifest + (C.err ? ' error=' + C.err : ''));
  var list = process.env.HM_NAME ? C.files.filter(function (f) { return f.name.indexOf(process.env.HM_NAME) >= 0; }) : ONLY ? C.files.slice(0, ONLY) : C.files, res = [];
  for (var i = 0; i < list.length; i++) {
    var f = list[i], r; try { r = await analyse(f.bytes, KIND); } catch (e) { r = { stop: 'crashed:' + String(e && e.message).slice(0, 80), unprinted: {}, attempts: [] }; }
    r.name = f.name; r.bytes = f.bytes; res.push(r);
    if (process.env.HM_DEBUG && f.name.indexOf(process.env.HM_DEBUG) >= 0) { say('§HANDMARKS-DEBUG xml=' + J(r.O)); say('§HANDMARKS-DEBUG picks=' + J(r.picks) + ' attempts=' + J(r.attempts) + ' unprinted=' + J(r.unprinted)); say('§HANDMARKS-DEBUG cells=' + (r.R ? Object.keys(r.R.sheet).map(function (a) { return a + '=' + J(r.R.sheet[a].text); }).join(' | ') : '-')); }
    say('§HANDMARKS-FILE ' + f.name + ' pages=' + (r.pages || '-') + ' xml=' + (r.xml ? r.xml.syntax + ':' + r.xml.name : 'none') + ' stop=' + r.stop + (r.lines ? ' lines=' + r.lines.matched + '/' + r.lines.xml : '') + (r.laterLines ? ' laterPage=' + r.laterLines.page + ':matched ' + r.laterLines.matched + ' located ' + r.laterLines.located + ' of ' + (r.O ? r.O.lines.length : '?') : '') + (r.ready ? ' readyBy="' + r.ready.attempt + '"' : '') + ' unprinted=' + J(r.unprinted));
  }
  return { C: C, res: res };
}
function tally(res) {
  var withXml = res.filter(function (r) { return r.stop !== 'no-xml' && r.stop.indexOf('not-opened') !== 0; }), stops = {}, unp = {}, later = { of: 0 };
  withXml.forEach(function (r) {
    var k = r.stop.indexOf('verdict:') === 0 ? 'verdict' : r.stop; stops[k] = (stops[k] || 0) + 1;
    Object.keys(r.unprinted).forEach(function (role) { var u = unp[role] = unp[role] || {}; u[r.unprinted[role]] = (u[r.unprinted[role]] || 0) + 1; });
    if ((r.stop === 'lines-more-than-one-page' || r.stop === 'page1-no-table') && r.O) { later.of++; var n = r.O.lines.length, L = r.laterLines, k = !L ? 'noLaterPageTable' : L.matched >= n ? 'allLinesReadOnALaterPage' : L.matched > 0 ? 'someLinesReadOnALaterPage' : L.located >= n ? 'locatedButQtyNotReadable(unit/merged)' : L.located > 0 ? 'someLocated' : 'notLocatedOnAnyPage'; later[k] = (later[k] || 0) + 1; }
  });
  return { all: res.length, withXml: withXml.length, noXml: res.length - withXml.length, stops: stops, unp: unp, later: later };
}

// ═══ the ERP side: the marked PDF dropped on the LOCAL ERP, the draft read from the books ═══
var MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.wasm': 'application/wasm', '.db': 'application/octet-stream', '.sql': 'text/plain; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };
var NET = { external: [], requests: 0 };
function serve() {
  return new Promise(function (res) {
    var srv = http.createServer(function (req, rsp) {
      var rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''), f = path.join(ROOT, rel);
      if (req.method !== 'GET' || f.indexOf(ROOT) !== 0 || !fs.existsSync(f) || !fs.statSync(f).isFile()) { rsp.writeHead(404); rsp.end(); return; }
      var body = fs.readFileSync(f); NET.requests++; rsp.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Content-Length': body.length, 'Cache-Control': 'no-cache' }); rsp.end(body);
    });
    srv.listen(0, '127.0.0.1', function () { res({ srv: srv, base: 'http://127.0.0.1:' + srv.address().port + '/' }); });
  });
}
async function waitLog(page, re, from, ms) { var t0 = Date.now(); while (Date.now() - t0 < (ms || 120000)) { var l = page.__log.slice(from || 0).filter(function (x) { return re.test(x); }); if (l.length) return l[l.length - 1]; await sleep(100); } throw new Error('no page line ' + re + ' within ' + (ms || 120000) + ' ms'); }
async function openErp(browser, base) {
  var ctx = await browser.createBrowserContext(), page = await ctx.newPage(); await page.setViewport({ width: 1440, height: 810 }); page.__log = [];
  page.on('console', function (m) { var t = m.text(); if (/^§/.test(t)) page.__log.push(t); }); await page.setRequestInterception(true);
  page.on('request', function (rq) { var u = rq.url(); if (u.indexOf(base) !== 0 && !/^(data|blob):/.test(u)) { NET.external.push(u.slice(0, 100)); return rq.abort(); } rq.continue(); });
  await page.goto(base + 'erp/idempiere.html', { waitUntil: 'load', timeout: 120000 });
  await waitLog(page, /^§IDEMPIERE boot db=/, 0, 180000); await waitLog(page, /^§DOOR-DROP overlay ready/, 0, 60000);
  var pick = function (list, nm) { return page.evaluate(function (l, n) { var e = Array.prototype.filter.call(document.querySelectorAll(l + ' .idmp-login-user'), function (x) { var m = x.querySelector('.nm'); return m && m.textContent.trim() === n; })[0]; if (e) e.click(); return !!e; }, list, nm); };
  await page.waitForFunction(function () { return document.getElementById('idmp-login').style.display === 'flex'; }, { timeout: 60000 });
  if (await pick('#idmp-login-clients', 'GardenWorld')) await sleep(300);
  await page.waitForFunction(function () { return document.querySelectorAll('#idmp-login-users .idmp-login-user').length > 0; }, { timeout: 30000 });
  if (!(await pick('#idmp-login-users', 'GardenAdmin'))) throw new Error('GardenAdmin is not on the login card');
  await page.waitForFunction(function () { var e = document.getElementById('idmp-login-step2'); return e && e.style.display !== 'none'; }, { timeout: 30000 });
  await page.evaluate(function (o) { var s = document.getElementById('idmp-login-org'); s.value = String(o); s.dispatchEvent(new Event('change')); }, 11);   // HQ: a document needs a real organisation
  await page.click('#idmp-login-ok');
  await page.waitForFunction(function () { var t = document.getElementById('idmp-tree'); return t && t.children.length > 0; }, { timeout: 60000 });
  await page.evaluate(function () { return new Promise(function (r) { window.__crud.withSidecar(function () { r(1); }); }); }); await sleep(1500);
  return { ctx: ctx, page: page, q: function (sql, params) { return page.evaluate(function (s, p) { return window.__crud.withTipQuery(function (q) { return q(s, p || []); }); }, sql, params || []); } };
}
function dropFile(page, name, bytes) {
  return page.evaluate(function (nm, b64) { var u = Uint8Array.from(atob(b64), function (c) { return c.charCodeAt(0); }), dt = new DataTransfer(); dt.items.add(new File([u], nm, { type: 'application/pdf' })); var el = document.querySelector('#idmp-content') || document.body, r = {};
    ['dragenter', 'dragover', 'drop'].forEach(function (n) { r[n] = !el.dispatchEvent(new DragEvent(n, { bubbles: true, cancelable: true, dataTransfer: dt })); }); return r; }, name, Buffer.from(bytes).toString('base64'));
}
// drop ONE file as a user would: answer the dialog OK (or "Use <Name>" when offered), wait for the page's own line for it
async function dropAndAnswer(page, name, bytes) {
  var o = { asked: [] }, from = page.__log.length; o.taken = await dropFile(page, name, bytes);
  var t0 = Date.now(), seenAsk = {}, line = null, rx = new RegExp('^§DOOR-DROP file="' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '" bytes=\\d+ state=');
  while (Date.now() - t0 < 120000) {
    line = page.__log.slice(from).filter(function (l) { return rx.test(l); })[0]; if (line) break;
    var ask = await page.evaluate(function () { var d = document.getElementById('door-drop-ask'); return d ? { text: (d.querySelector('[data-ask="text"]') || {}).textContent, buttons: Array.prototype.map.call(d.querySelectorAll('button'), function (b) { return b.getAttribute('data-ask'); }) } : null; });
    if (ask && !seenAsk[ask.text]) { seenAsk[ask.text] = 1; var k = ask.buttons.indexOf('use') >= 0 ? 'use' : 'ok'; o.asked.push({ text: ask.text, buttons: ask.buttons, answered: k }); await page.evaluate(function (kk) { var bt = document.querySelector('#door-drop-ask [data-ask="' + kk + '"]'); if (bt) bt.click(); }, k); }
    await sleep(150);
  }
  await sleep(1500);
  o.note = await page.evaluate(function () { return Array.prototype.map.call(document.querySelectorAll('#door-drop-note [data-door-drop-file]'), function (r) { return { state: r.getAttribute('data-state'), text: r.textContent }; }); });
  o.line = line || null; o.state = (/ state=(\w+)/.exec(line || '') || [])[1] || 'no-answer';
  return o;
}
// seeds = files dropped first in the same books (the user's books already hold the supplier); the file under test is the LAST drop
async function dropOnErp(browser, base, name, bytes, seeds) {
  var E = await openErp(browser, base), page = E.page, o = { name: name, asked: [], note: null, draft: null, seeds: [] };
  try {
    for (var si = 0; si < (seeds || []).length; si++) { var sd = await dropAndAnswer(page, seeds[si].name, seeds[si].bytes); o.seeds.push({ name: seeds[si].name, state: sd.state, note: sd.note && sd.note[0] ? sd.note[0].text : null }); await page.evaluate(function () { var n = document.getElementById('door-drop-note'); if (n) n.innerHTML = ''; }); }
    var before = (await E.q('SELECT c_invoice_id AS id FROM c_invoice', [])).map(function (r) { return String(r.id); });
    var d = await dropAndAnswer(page, name, bytes); o.taken = d.taken; o.asked = d.asked; o.note = d.note; o.line = d.line; o.state = d.state;
    var inv = (await E.q('SELECT i.*, bp.name AS bpname, bp.value AS bpvalue, cu.iso_code AS iso FROM c_invoice i LEFT JOIN c_bpartner bp ON bp.c_bpartner_id=i.c_bpartner_id LEFT JOIN c_currency cu ON cu.c_currency_id=i.c_currency_id', [])).filter(function (r) { return before.indexOf(String(r.c_invoice_id)) < 0; });
    o.newInvoices = inv.length;
    if (inv[0]) {
      var i0 = inv[0], ls = await E.q('SELECT line, qtyinvoiced, priceactual, linenetamt, description FROM c_invoiceline WHERE c_invoice_id=? ORDER BY line', [i0.c_invoice_id]), fa = await E.q('SELECT count(*) AS n FROM fact_acct WHERE ad_table_id=318 AND record_id=?', [i0.c_invoice_id]);
      o.draft = { partner: i0.bpname, number: i0.documentno, date: String(i0.dateinvoiced).slice(0, 10), currency: i0.iso, totallines: i0.totallines, grandtotal: i0.grandtotal, docstatus: i0.docstatus, posted: i0.posted, issotrx: i0.issotrx, fact: Number(fa[0].n),
        lines: ls.map(function (l) { return { qty: l.qtyinvoiced, price: l.priceactual, amount: l.linenetamt }; }) };
    }
  } finally { try { await E.ctx.close(); } catch (e) { /* closed */ } }
  return o;
}
// the draft against the XML, field by field. marked = the roles the marks covered (a field nobody marked is the ERP's own: minted number, the price list's currency, the books' tax)
function compare(O, kind, draft, picks) {
  var party = kind === 'customer' ? O.buyer : O.seller, diffs = [], judged = [], mk = function (role) { return !!(picks.header && picks.header[role]); };
  var num = function (a, b) { return a != null && b != null && Math.abs(Number(a) - Number(b)) < 0.00005; };
  var f = function (name, ok, role) { judged.push(name); if (!ok) diffs.push({ field: name, marked: role ? mk(role) : true }); };
  f('partner', norm(draft.partner) === norm(party.name), 'partnername'); f('number', draft.number === O.number, 'docno'); f('date', draft.date === O.date, 'date'); f('currency', draft.currency === O.currency, 'currency');
  f('totallines', num(draft.totallines, O.lineTotal), 'subtotal'); f('grandtotal', num(draft.grandtotal, O.grand), 'grandtotal'); f('lines.count', draft.lines.length === O.lines.length);
  var qd = 0, pd = 0, ad = 0, n = Math.min(draft.lines.length, O.lines.length);
  for (var i = 0; i < n; i++) { if (!num(draft.lines[i].qty, O.lines[i].qty)) qd++; if (!num(draft.lines[i].price, O.lines[i].price)) pd++; if (!num(draft.lines[i].amount, O.lines[i].amount)) ad++; }
  judged.push('line.qty', 'line.price', 'line.amount'); if (qd) diffs.push({ field: 'line.qty', marked: true, n: qd }); if (pd) diffs.push({ field: 'line.price', marked: !!picks.cols.price, n: pd }); if (ad) diffs.push({ field: 'line.amount', marked: !!picks.cols.amount, n: ad });
  return { equal: diffs.length === 0, equalOnMarked: diffs.filter(function (d) { return d.marked; }).length === 0, diffs: diffs, judged: judged.length };
}
// ONE file end to end: analyse -> (Ready) save the marked PDF -> drop -> compare.  returns the whole record.
async function endToEnd(browser, base, name, bytes, kind, aopts) {
  var a = await analyse(bytes, kind, aopts); a.name = name; if (!a.ready) return a;
  var F; try { F = await QUIET(function () { return MFX.make({ pdf: bytes, picks: a.ready.picks }); }); } catch (e) { a.stop = 'save-failed'; a.notes.push(String(e && e.message).slice(0, 160)); return a; }
  if (F.problems && F.problems.length) { a.stop = 'save-failed'; a.notes.push(F.problems.join(' ')); return a; }
  a.marked = F.pdf.length;
  if (!browser) { a.erp = null; return a; }
  a.erp = await dropOnErp(browser, base, 'marked.pdf', F.pdf);
  if (a.erp.draft) a.cmp = compare(a.O, a.kind || kind, a.erp.draft, a.ready.picks);
  return a;
}


// ═══ the control and the mutants: a made ZUGFeRD-style file (the sample invoice + a CII XML that agrees with what it prints) ═══
function ciiXml(v) {
  var line = function (l, i) { return '<ram:IncludedSupplyChainTradeLineItem><ram:AssociatedDocumentLineDocument><ram:LineID>' + (i + 1) + '</ram:LineID></ram:AssociatedDocumentLineDocument><ram:SpecifiedTradeProduct><ram:Name>' + l.name + '</ram:Name></ram:SpecifiedTradeProduct>' +
    '<ram:SpecifiedLineTradeAgreement><ram:NetPriceProductTradePrice><ram:ChargeAmount>' + l.price + '</ram:ChargeAmount></ram:NetPriceProductTradePrice></ram:SpecifiedLineTradeAgreement><ram:SpecifiedLineTradeDelivery><ram:BilledQuantity unitCode="C62">' + l.qty + '</ram:BilledQuantity></ram:SpecifiedLineTradeDelivery>' +
    '<ram:SpecifiedLineTradeSettlement><ram:SpecifiedTradeSettlementLineMonetarySummation><ram:LineTotalAmount>' + l.amount + '</ram:LineTotalAmount></ram:SpecifiedTradeSettlementLineMonetarySummation></ram:SpecifiedLineTradeSettlement></ram:IncludedSupplyChainTradeLineItem>'; };
  return '<?xml version="1.0" encoding="UTF-8"?><rsm:CrossIndustryInvoice xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100" xmlns:ram="urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100" xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100">' +
    '<rsm:ExchangedDocument><ram:ID>' + v.number + '</ram:ID><ram:TypeCode>380</ram:TypeCode><ram:IssueDateTime><udt:DateTimeString format="102">' + v.date.replace(/-/g, '') + '</udt:DateTimeString></ram:IssueDateTime></rsm:ExchangedDocument><rsm:SupplyChainTradeTransaction>' + v.lines.map(line).join('') +
    '<ram:ApplicableHeaderTradeAgreement><ram:SellerTradeParty><ram:Name>' + v.seller + '</ram:Name><ram:PostalTradeAddress><ram:CountryID>DE</ram:CountryID></ram:PostalTradeAddress></ram:SellerTradeParty><ram:BuyerTradeParty><ram:Name>' + v.buyer + '</ram:Name>' + (v.buyerCountry ? '<ram:PostalTradeAddress><ram:CountryID>' + v.buyerCountry + '</ram:CountryID></ram:PostalTradeAddress>' : '') + '</ram:BuyerTradeParty></ram:ApplicableHeaderTradeAgreement>' +
    '<ram:ApplicableHeaderTradeSettlement><ram:InvoiceCurrencyCode>' + v.currency + '</ram:InvoiceCurrencyCode><ram:SpecifiedTradeSettlementHeaderMonetarySummation><ram:LineTotalAmount>' + v.lineTotal + '</ram:LineTotalAmount><ram:TaxBasisTotalAmount>' + v.lineTotal + '</ram:TaxBasisTotalAmount><ram:TaxTotalAmount currencyID="' + v.currency + '">0.00</ram:TaxTotalAmount><ram:GrandTotalAmount>' + v.grand + '</ram:GrandTotalAmount></ram:SpecifiedTradeSettlementHeaderMonetarySummation></ram:ApplicableHeaderTradeSettlement></rsm:SupplyChainTradeTransaction></rsm:CrossIndustryInvoice>';
}
var CONTROL = { number: 'INV-2026-0042', date: '2026-11-20', seller: 'Control Seller GmbH', buyer: 'C&W Construction', currency: 'USD', lineTotal: '153.50', grand: '153.50', lines: [{ name: 'Oak', qty: '2', price: '61.75', amount: '123.50' }, { name: 'Elm', qty: '3', price: '10.00', amount: '30.00' }] };
// the page prints what the XML says (the demo books know the customer C&W Construction by name; the demo products Oak / Elm are known too), unless a mutant changes only the XML
function pageOf(v) { return { customer: v.buyer, number: v.number, date: v.date.slice(8) + '/' + v.date.slice(5, 7) + '/' + v.date.slice(0, 4), currency: v.currency, country: v.buyerCountry, subtotal: v.lineTotal, total: v.grand, lines: v.lines.map(function (l) { return [l.name, l.name + ' (printed)', l.qty, l.price, l.amount]; }) }; }
async function controlFile(over, xmlOnly) {
  var v = Object.assign({}, CONTROL, over || {}), pdf0 = await MSI.make(pageOf(xmlOnly ? CONTROL : v)), withXml = await PW.embedFile(pdf0, 'factur-x.xml', new TextEncoder().encode(ciiXml(v)));
  return new Uint8Array(withXml.bytes);
}
var MUTANTS = [
  { id: 'M1-quantity-and-price-pressed-on-each-other\'s-column', expect: ['line.qty', 'line.price'], over: { lineTotal: '130.00', grand: '130.00', lines: [{ name: 'Oak', qty: '4', price: '25.00', amount: '100.00' }, { name: 'Elm', qty: '3', price: '10.00', amount: '30.00' }] }, mutate: function (p) { var q = p.cols.qty; p.cols.qty = p.cols.price; p.cols.price = q; } },
  { id: 'M2-number-pressed-on-the-date-cell', expect: ['number'], mutate: function (p) { p.header.docno = p.header.date; } },
  { id: 'M3-xml-total-changed', expect: ['grandtotal'], over: { grand: '163.50' }, xmlOnly: true },
  { id: 'M4-xml-currency-changed', expect: ['currency'], over: { currency: 'EUR' }, xmlOnly: true }
];
function recLine(tag, a) {
  var e = a.erp, c = a.cmp;
  return '§HANDMARKS-' + tag + ' stop=' + a.stop + ' ready=' + !!a.ready + (a.ready ? ' readyBy="' + a.ready.attempt + '"' : '') + (e ? ' state=' + e.state + ' asked=' + J(e.asked.map(function (x) { return x.text; })) + ' note=' + J(e.note && e.note[0] ? e.note[0].text : null) + ' newInvoices=' + e.newInvoices : '') +
    (c ? ' equal=' + c.equal + ' equalOnMarked=' + c.equalOnMarked + ' fieldsJudged=' + c.judged + ' differ=' + J(c.diffs.map(function (d) { return d.field + (d.marked ? '' : '(unmarked)') + (d.n ? 'x' + d.n : ''); })) : '');
}
async function phaseControl(browser, base) {
  var ctl = await controlFile(), a = await endToEnd(browser, base, 'control', ctl, 'customer'); say(recLine('CONTROL', a));
  var okC = !!a.ready && !!a.erp && a.erp.state === 'drafted' && !!a.cmp && a.cmp.equal && a.cmp.judged >= 9 && a.erp.draft.docstatus === 'IP' && a.erp.draft.posted === 'N' && a.erp.draft.fact === 0;
  check('control', 'a made ZUGFeRD-style file whose XML and page agree is Ready, drafted (In Progress, nothing posted) and the draft equals the XML on every field judged (' + (a.cmp ? a.cmp.judged : 0) + ')', okC, { stop: a.stop, erp: a.erp && { state: a.erp.state, note: a.erp.note, asked: a.erp.asked }, cmp: a.cmp });
  var killed = 0, ran = 0;
  for (var i = 0; i < MUTANTS.length; i++) {
    var m = MUTANTS[i], f = m.over ? await controlFile(m.over, m.xmlOnly) : ctl, r = await endToEnd(browser, base, 'mutant', f, 'customer', { mutatePicks: m.mutate }); say(recLine('MUTANT ' + m.id, r)); ran++;
    var drafted = !!r.erp && r.erp.state === 'drafted' && !!r.cmp, flipped = drafted && !r.cmp.equal && m.expect.every(function (x) { return r.cmp.diffs.some(function (d) { return d.field === x; }); });
    if (flipped) killed++;
    check('mutant:' + m.id, 'the verdict flips: the draft is NOT reported equal, and the differing field(s) are named: ' + m.expect.join(', '), flipped, { stop: r.stop, state: r.erp && r.erp.state, cmp: r.cmp });
  }
  say('§HANDMARKS-MUTANTS killed=' + killed + '/' + ran + (a.cmp ? '' : ' (control gave no draft)'));
  return { control: okC, killed: killed, ran: ran };
}
// the Ready files, dropped on a fresh ERP each. Pass "as-is": the books know neither the partner nor the products (a new customer's first invoice). Pass "known-partner": the user's books already hold the partner - made through the
// ERP's own door first, by a made file that prints that partner's name and country (the real file's own address cannot supply a country cell, see §HANDMARKS-UNPRINTED countrycode) - then the real file is dropped.
async function phaseErp(browser, base, A, pass) {
  var ready = A.res.filter(function (r) { return !!r.ready && r.stop !== 'save-failed'; }), out = { pass: pass, ready: ready.length, saved: 0, drafted: 0, refused: 0, noAnswer: 0, equal: 0, equalOnMarked: 0, diffs: {}, refusals: {}, perFile: {} };
  for (var i = 0; i < ready.length; i++) {
    var r = ready[i], F; try { F = await QUIET(function () { return MFX.make({ pdf: r.bytes, picks: r.ready.picks }); }); } catch (e) { say('§HANDMARKS-SAVE ' + r.name + ' FAILED ' + String(e && e.message).slice(0, 160)); r.stop = 'save-failed'; continue; }
    if (F.problems && F.problems.length) { say('§HANDMARKS-SAVE ' + r.name + ' FAILED ' + J(F.problems)); r.stop = 'save-failed'; continue; }
    out.saved++;
    var seeds = [];
    if (pass === 'known-partner') {
      var party = KIND === 'customer' ? r.O.buyer : r.O.seller, sf = await controlFile({ number: 'SEED-0001', buyer: party.name, buyerCountry: 'FR' }), sa = await analyse(sf, 'customer');
      if (!sa.ready) { say('§HANDMARKS-SEED ' + r.name + ' NOT-READY ' + sa.stop); continue; }
      var SF = await QUIET(function () { return MFX.make({ pdf: sf, picks: sa.ready.picks }); }); seeds.push({ name: 'seed_partner.pdf', bytes: SF.pdf });
    }
    var e2 = await dropOnErp(browser, base, 'marked.pdf', F.pdf, seeds), cmp = e2.draft ? compare(r.O, KIND, e2.draft, r.ready.picks) : null; r['erp_' + pass] = e2; r['cmp_' + pass] = cmp;
    var shown = r.name.replace(/^library\/src\/test\/resources\//, '');
    say('§HANDMARKS-DROP pass=' + pass + ' ' + shown + ' state=' + e2.state + (e2.seeds.length ? ' seed=' + J(e2.seeds.map(function (x) { return x.state + ': ' + x.note; })) : '') + ' asked=' + J(e2.asked.map(function (x) { return x.text; })) + ' note=' + J(e2.note && e2.note[0] ? e2.note[0].text : null) + ' newInvoices=' + e2.newInvoices +
      (cmp ? ' equal=' + cmp.equal + ' equalOnMarked=' + cmp.equalOnMarked + ' differ=' + J(cmp.diffs.map(function (d) { return d.field + (d.marked ? '' : '(unmarked)') + (d.n ? 'x' + d.n : ''); })) + ' draft=' + J(e2.draft) + ' xml=' + J({ partner: (KIND === 'customer' ? r.O.buyer : r.O.seller).name, number: r.O.number, date: r.O.date, currency: r.O.currency, lineTotal: r.O.lineTotal, grand: r.O.grand, lines: r.O.lines.map(function (l) { return [l.qty, l.price, l.amount]; }) }) : ''));
    if (e2.state === 'drafted' && e2.draft) { out.drafted++; if (cmp.equal) out.equal++; if (cmp.equalOnMarked) out.equalOnMarked++; cmp.diffs.forEach(function (d) { var k = d.field + (d.marked ? '' : '(unmarked)'); out.diffs[k] = (out.diffs[k] || 0) + 1; }); }
    else if (e2.state === 'refused') { out.refused++; var w = wordsClass(e2.note && e2.note[0] ? e2.note[0].text : ''); out.refusals[w] = (out.refusals[w] || 0) + 1; } else out.noAnswer++;
  }
  return out;
}
(async function main() {
  say('§HANDMARKS-LOAD tree=' + ROOT + ' kind=' + KIND + ' corpus=' + CORPUS + ' puppeteer=' + (puppeteer && !NO_ERP ? 'yes' : (NO_ERP ? 'off (HM_NO_ERP)' : 'NO')));
  var A = await phaseA(), T = tally(A.res);
  say('§HANDMARKS-STOPS files=' + T.all + ' withOracle=' + T.withXml + ' noOracle=' + T.noXml + ' ' + J(T.stops));
  say('§HANDMARKS-UNPRINTED (role -> why not printed as a cell of page 1, among files with an oracle) ' + J(T.unp));
  say('§HANDMARKS-LATER-PAGES (of the files that stop at page1-no-table or lines-more-than-one-page) ' + J(T.later));
  var verdictWords = {}; A.res.filter(function (r) { return r.stop.indexOf('verdict:') === 0; }).forEach(function (r) { var k = r.stop.slice(8); verdictWords[k] = (verdictWords[k] || 0) + 1; }); say('§HANDMARKS-VERDICT-WORDS ' + J(verdictWords));
  var sum = Object.keys(T.stops).reduce(function (n, k) { return n + T.stops[k]; }, 0), noLines = T.stops['xml-no-lines'] || 0, unread = T.stops['xml-unread'] || 0;
  check('corpus', 'every PDF in the folder is a file of the manifest by its sha256 (none unknown, so nothing untracked is judged) and the set is not empty', A.C.unknown === 0 && A.C.files.length > 0, { unknown: A.C.unknown, files: A.C.files.length });
  check('partition', 'every file with an oracle has exactly ONE first stop reason (the counts add up to ' + T.withXml + ')', sum === T.withXml, { sum: sum, withXml: T.withXml });
  check('oracle-judged', 'files whose XML carries line items were judged (' + (T.withXml - noLines - unread) + ' of ' + T.withXml + '); XML profiles with no line items (' + noLines + ') and unreadable XML (' + unread + ') are counted apart', T.withXml - noLines - unread > 0, { withXml: T.withXml, noLines: noLines, unread: unread });
  var nReady = A.res.filter(function (r) { return !!r.ready; }).length, nLater = A.res.filter(function (r) { return r.readyLater; }).length;
  say('§HANDMARKS-READY withOracle=' + T.withXml + ' ready=' + nReady + ' (of which only after leaving the subtotal/total (and price/amount) unmarked: ' + nLater + ')');
  var erp = null, erp2 = null, ctl = null, srv = null, browser = null;
  if (puppeteer && !NO_ERP) {
    srv = await serve(); browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-gpu'], env: (function () { var e = Object.assign({}, process.env); delete e.DBUS_SESSION_BUS_ADDRESS; return e; })() });
    try {
      if (process.env.HM_NO_CONTROL !== '1') ctl = await phaseControl(browser, srv.base);
      erp = await phaseErp(browser, srv.base, A, 'as-is'); erp2 = await phaseErp(browser, srv.base, A, 'known-partner');
    } finally { await browser.close(); srv.srv.close(); }
    [erp, erp2].forEach(function (e) { say('§HANDMARKS-ERP pass=' + e.pass + ' ready=' + e.ready + ' saved=' + e.saved + ' drafted=' + e.drafted + ' refused=' + e.refused + ' noAnswer=' + e.noAnswer + ' draftEqualsXml=' + e.equal + ' draftEqualsXmlOnMarkedFields=' + e.equalOnMarked + ' differing=' + J(e.diffs) + ' refusals=' + J(e.refusals)); });
    say('§HANDMARKS-NET requestsToOtherHosts=' + NET.external.length + (NET.external.length ? ' ' + J(NET.external.slice(0, 5)) : ''));
  }
  // the verdict: INCONCLUSIVE when nothing was judged; PASS-PARTIAL when the ERP half did not run; FAIL when the control or a mutant fails (the instrument is not trusted)
  var v;
  if (!T.withXml) v = 'INCONCLUSIVE'; else if (CHECKS.failed) v = 'FAIL'; else if (!browser) v = 'PASS-PARTIAL'; else if (!ctl || !ctl.control) v = 'FAIL'; else v = 'PASS';
  say('§HANDMARKS-VERDICT ' + v + ' judged=' + (T.withXml + CHECKS.judged) + ' filesWithOracle=' + T.withXml + ' checks=' + CHECKS.judged + ' checksFailed=' + CHECKS.failed + (v === 'INCONCLUSIVE' ? ' (no file with an oracle was judged)' : '') + (!browser ? ' (the ERP half was not run)' : ''));
  process.exit(v === 'FAIL' ? 1 : 0);
})().catch(function (e) { loud(); say('§HANDMARKS-CRASH ' + (e && e.stack || e)); process.exit(1); });
