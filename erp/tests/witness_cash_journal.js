#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-CASH-JOURNAL (bim-compiler prompts/SQLiteIDEMPIERE.md §G6-n.4; TWIN CARDINAL RULE). READ THE LOG after every run: §CASHJ lines are the evidence, the exit code is not.
// ISSUE it proves or disproves: the shipped engine had no Cash Journal document. A C_Cash header could not be saved (`null value in column "docstatus"`), had no Prepare / Complete / Void and no books
//   (found by the bridge's CASH arm on the kernel, 2026-12-22). Legacy: MCash.java / MCashLine.java / Doc_Cash.java / Doc_AllocationHdr.getCashAcct :791-804 (file:line in erp/model_cash.js and model_post.js).
//   Expected values come from the Java rule over the seed's own rows (C_CashBook_Acct, C_BP_Customer_Acct, C_AcctSchema_GL / _Default, C_Charge_Acct, C_BankAccount_Acct, C_Conversion_Rate), never from the code under test.
// Claims: C1 a new journal saves with the ctor's defaults (DR / CO, balances 0, not approved / posted / processed) and the cash book's org.
//   C2 the line rules: an Invoice line takes the invoice's currency and the cash book's org, Line = MAX + 10; an Invoice line without an invoice becomes General Expense; the header's
//      StatementDifference = the active lines' sum and EndingBalance = Beginning + it after every line save.
//   C3 the window shape (saved, then completed in a second transaction): CO, header + lines processed, DocAction CL; ONE allocation CO with the line's amount on the invoice and the cash line; the invoice paid;
//      the journal's books per schema = CashTransfer CR + CashAsset DR (Suspense Balancing DR where the cash book has no asset account in that schema); the allocation's books = CashTransfer DR / Receivable CR.
//   C4 the one-transaction shape (created AND completed in one composite transaction): the same journal books, but the allocation finds no cash book outside the transaction: Receivable CR against
//      Suspense Balancing DR in the schema of the document's currency and Realized Loss DR in the other schema (measured on the pilot: allocation 1002233 = 698 / 723).
//   C5 an Invoice line on an invoice that is not completed: Complete is refused with the line's message, the journal is not CO, no allocation exists.
//   C6 a journal of every other cash type (Expense, Receipt, Charge, Difference, Bank Account Transfer): CO, books = the Java table of Doc_Cash.createFacts :150-248, balanced in source; the transfer line
//      got its closed, allocated payment.
//   C7 Void of the C3 journal: its allocation reversed (inactive, RE), the invoice open again, the lines zero with the "Voided (Amount=...)" note, Name + '^', DocStatus VO, the journal's Fact_Acct deleted.
// Premise: cash book 101 (HQ, USD) carries its five accounts in schema 101, GardenWorld posts immediately (CLIENT_ACCOUNTING = I), invoice 103 is a completed AR invoice in the book's currency - else INCONCLUSIVE.
// FALSIFIERS: G6N4_BREAK=noalloc (completeIt skips the allocation) must FAIL C3, C4 and C7's allocation check; G6N4_BREAK=intrx (the allocation reads the cash book INSIDE the transaction) must FAIL C4 and only C4.
// Run: [G6N4_BREAK=noalloc|intrx] node erp/tests/witness_cash_journal.js > <log>
'use strict';
var path = require('path');
if (!global.window) global.window = {};
if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
var ERP = path.join(__dirname, '..'), BREAK = process.env.G6N4_BREAK || '';
var _log = console.log; console.log = function () {};
function say(s) { _log(s); }
var pass = 0, fail = 0, inc = 0, perClaim = {};
function chk(id, rule, ok, info) { var c = id.split('.')[0]; perClaim[c] = perClaim[c] || { j: 0, f: 0 }; perClaim[c].j++; if (ok) pass++; else { fail++; perClaim[c].f++; }
  say('  §CASHJ-CHECK ' + id + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (info !== undefined ? ' got=' + JSON.stringify(info) : '')); }
function incon(id, why) { inc++; say('  §CASHJ-INCONCLUSIVE ' + id + ' ' + why); }
function end() { var j = pass + fail, v = fail ? 'FAIL' : (j === 0 || inc ? 'INCONCLUSIVE' : 'PASS');
  say('§CASHJ-CLAIMS ' + Object.keys(perClaim).sort().map(function (c) { return c + '=' + (perClaim[c].f ? 'FAIL' : 'OK') + '(' + (perClaim[c].j - perClaim[c].f) + '/' + perClaim[c].j + ')'; }).join(' '));
  say('§CASHJ-VERDICT ' + v + ' judged=' + j + ' failed=' + fail + ' inconclusive=' + inc + (BREAK ? ' (G6N4_BREAK=' + BREAK + ')' : '')); process.exitCode = v === 'PASS' ? 0 : 1; }

(async function () {
  var K = require(path.join(ERP, 'ws_kernel.js')), k = await K.load(), ML = k.ML, INV = require(path.join(ERP, 'model_invoice.js'));
  var S = { clientId: 11, orgId: 11, userId: 100, roleId: 102, warehouseId: 103, actor: 'witness:cash-journal' };
  function q(sql, p) { return k.q(sql, p || []); }
  function one(sql, p) { return q(sql, p)[0] || null; }
  function commit(fn) {
    var trx = new ML.Trx(k.q, k.env(S)), r;
    try { r = fn(trx) || { ok: true }; } catch (ex) { r = { ok: false, error: 'threw: ' + (ex && ex.message) }; trx.say('§MODEL-ERR ' + (ex && ex.stack || ex)); }
    var ok = r.ok !== false, ops = ok ? trx.groupOps() : []; if (ok && ops.length) k.commit(S, ops, { ws: 'cash-journal' });
    return Object.assign({}, r, { ok: ok, log: trx.log || [] });
  }
  function mk(table, f) {
    var r = commit(function (trx) { var sv = ML.save(trx, table, null, ML.newPO(trx, table, f)); return { ok: sv.ok, error: sv.error }; });
    return r.ok ? { ok: true, id: one('SELECT MAX(' + table + '_id) AS m FROM ' + table).m } : { ok: false, error: r.error };
  }
  function act(table, id, action) { var out = {}; var c = commit(function (trx) { var r = ML.processIt(trx, table, id, action); out.r = r; return { ok: r.ok, error: r.msg }; }); return { ok: c.ok, msg: out.r ? out.r.msg : c.error, status: out.r && out.r.status, log: c.log }; }
  var DAY = String(k.env(S).date || '').slice(0, 10), D0 = DAY + ' 00:00:00', BOOK = 101, SCH = [101, 200000];
  var r2 = function (x) { return (Math.round(Number(x || 0) * 100) / 100).toFixed(2); };
  // ── the oracle: accounts from the raw rows ──
  var vcAcct = function (id) { var v = id == null ? null : one('SELECT account_id AS a FROM c_validcombination WHERE c_validcombination_id=?', [id]); return v ? Number(v.a) : null; };
  var bookAcct = function (col, sch) { var r = one('SELECT ' + col + ' AS a FROM c_cashbook_acct WHERE c_cashbook_id=? AND c_acctschema_id=?', [BOOK, sch]); return r ? vcAcct(r.a) : null; };
  var suspense = function (sch) { var r = one('SELECT usesuspensebalancing AS u, suspensebalancing_acct AS a FROM c_acctschema_gl WHERE c_acctschema_id=?', [sch]); return r && r.u === 'Y' ? vcAcct(r.a) : null; };
  var realizedLoss = function (sch) { var r = one('SELECT realizedloss_acct AS a FROM c_acctschema_default WHERE c_acctschema_id=?', [sch]); return r ? vcAcct(r.a) : null; };
  var receivable = function (bp, sch) { var r = one('SELECT c_receivable_acct AS a FROM c_bp_customer_acct WHERE c_bpartner_id=? AND c_acctschema_id=?', [bp, sch]); return r ? vcAcct(r.a) : null; };
  var schCur = function (sch) { return Number(one('SELECT c_currency_id AS c FROM c_acctschema WHERE c_acctschema_id=?', [sch]).c); };
  var rateTo = function (from, to) { if (Number(from) === Number(to)) return 1; var r = one("SELECT multiplyrate AS m FROM c_conversion_rate WHERE c_currency_id=? AND c_currency_id_to=? AND date(validfrom)<=date(?) AND date(validto)>=date(?) AND ad_client_id IN (0,11) AND isactive='Y' AND c_conversiontype_id=(SELECT c_conversiontype_id FROM c_conversiontype WHERE isdefault='Y' ORDER BY ad_client_id DESC LIMIT 1) ORDER BY ad_client_id DESC, ad_org_id DESC, validfrom DESC", [from, to, DAY, DAY]); return r ? Number(r.m) : null; };
  // the books of a document in one schema as a sorted list "account:srcDR/srcCR:acctDR/acctCR"
  var books = function (tid, id, sch) { return q('SELECT account_id AS a, amtsourcedr AS sd, amtsourcecr AS sc, amtacctdr AS ad, amtacctcr AS ac FROM fact_acct WHERE ad_table_id=? AND record_id=? AND c_acctschema_id=?', [tid, id, sch])
    .map(function (f) { return Number(f.a) + ':' + r2(f.sd) + '/' + r2(f.sc) + ':' + r2(f.ad) + '/' + r2(f.ac); }).sort(); };
  var want = function (rows, cur, sch) { var rt = rateTo(cur, schCur(sch)); return rows.map(function (x) { return x[0] + ':' + r2(x[1]) + '/' + r2(x[2]) + ':' + r2(Number(x[1]) * rt) + '/' + r2(Number(x[2]) * rt); }).sort(); };
  var same = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };

  // ── premise ──
  var cb = one('SELECT c_currency_id AS c, ad_org_id AS o FROM c_cashbook WHERE c_cashbook_id=?', [BOOK]), tpl = one('SELECT docstatus AS s, issotrx AS so, c_currency_id AS c, c_bpartner_id AS bp, c_doctype_id AS dt FROM c_invoice WHERE c_invoice_id=103');
  var ca = one("SELECT value AS v FROM ad_sysconfig WHERE name='CLIENT_ACCOUNTING' AND ad_client_id IN (0,11) ORDER BY ad_client_id DESC");
  var A = { asset: bookAcct('cb_asset_acct', 101), xfer: bookAcct('cb_cashtransfer_acct', 101), exp: bookAcct('cb_expense_acct', 101), rcpt: bookAcct('cb_receipt_acct', 101), diff: bookAcct('cb_differences_acct', 101) };
  say('§CASHJ-PREMISE day=' + DAY + ' cashbook=' + JSON.stringify(cb) + ' accounts(101)=' + JSON.stringify(A) + ' accounts(200000)=' + JSON.stringify({ asset: bookAcct('cb_asset_acct', 200000), xfer: bookAcct('cb_cashtransfer_acct', 200000) }) +
    ' suspense=' + JSON.stringify(SCH.map(suspense)) + ' realizedLoss(200000)=' + realizedLoss(200000) + ' CLIENT_ACCOUNTING=' + (ca && ca.v) + ' template103=' + JSON.stringify(tpl) + ' docAction=' + !!ML.docActionFor('c_cash') + ' break=' + (BREAK || 'none'));
  if (!(cb && A.asset && A.xfer && A.exp && A.rcpt && A.diff && ca && ca.v === 'I' && tpl && tpl.s === 'CO' && tpl.so === 'Y' && Number(tpl.c) === Number(cb.c) && suspense(101) && suspense(200000) && realizedLoss(200000))) { incon('premise', 'the seed rows differ from the measured ones'); return end(); }
  var CUR = Number(cb.c), TID_CASH = 407, TID_ALLOC = 735;

  // a fresh AR invoice (a copy of 103, dated today, payment rule On Credit so it stays open), completed or left drafted
  function invoice(complete) {
    var out = {}; var c = commit(function (trx) { var s = INV.MInvoice_copyFrom(trx, trx.get('c_invoice', 103), D0, D0, tpl.dt, true, false, false, null); var pr = ML.save(trx, 'c_invoice', trx.get('c_invoice', s.c_invoice_id), { paymentrule: 'P' }); if (!pr.ok) return { ok: false, error: pr.error };   /* On Credit: a Cash-rule invoice pays itself at Complete */ if (!complete) return { ok: true }; var r = ML.processIt(trx, 'c_invoice', s.c_invoice_id, 'CO'); out.r = r; return { ok: r.ok, error: r.msg }; });
    if (!c.ok) throw new Error('fixture invoice refused: ' + c.error);
    return one('SELECT c_invoice_id AS id, grandtotal AS gt, docstatus AS s, ispaid AS p, c_bpartner_id AS bp, ad_org_id AS o FROM c_invoice ORDER BY c_invoice_id DESC LIMIT 1');
  }
  var hdr = function (id) { return one('SELECT * FROM c_cash WHERE c_cash_id=?', [id]); }, lns = function (id) { return q('SELECT * FROM c_cashline WHERE c_cash_id=? ORDER BY line', [id]); };
  var allocOf = function (inv) { return q('SELECT h.c_allocationhdr_id AS id, h.docstatus AS s, h.isactive AS a, h.description AS d, h.dateacct AS da, h.c_currency_id AS c, h.ad_org_id AS o, al.amount AS amt, al.c_cashline_id AS cl, al.c_bpartner_id AS bp FROM c_allocationline al JOIN c_allocationhdr h ON h.c_allocationhdr_id=al.c_allocationhdr_id WHERE al.c_invoice_id=? ORDER BY al.c_allocationline_id', [inv]); };
  function cashHeader(tag) { return mk('c_cash', { c_cashbook_id: BOOK, name: 'CASHJ ' + tag + ' ' + process.pid, statementdate: D0, dateacct: D0, description: 'CASHJ ' + tag }); }

  // ── C1 + C2: header defaults, line rules ──
  var inv3 = invoice(true), h1 = cashHeader('C3');
  chk('C1.saves', 'a new Cash Journal saves (was: null value in column "docstatus")', h1.ok, h1.ok ? h1.id : h1.error);
  if (!h1.ok) return end();
  var c1 = hdr(h1.id);
  chk('C1.defaults', 'MCash.setInitialDefaults :169-186 - DR / CO, balances 0, IsApproved N, Posted N, Processed N', c1.docstatus === 'DR' && c1.docaction === 'CO' && Number(c1.beginningbalance) === 0 && Number(c1.endingbalance) === 0 && Number(c1.statementdifference) === 0 && c1.isapproved === 'N' && c1.posted === 'N' && c1.processed === 'N',
    { docstatus: c1.docstatus, docaction: c1.docaction, begin: c1.beginningbalance, end: c1.endingbalance, diff: c1.statementdifference, approved: c1.isapproved, posted: c1.posted, processed: c1.processed });
  chk('C1.org', 'MCash.beforeSave :323 - the org is the cash book\'s', Number(c1.ad_org_id) === Number(cb.o), c1.ad_org_id);
  var l1 = mk('c_cashline', { c_cash_id: h1.id, cashtype: 'I', c_invoice_id: inv3.id, amount: inv3.gt });
  var ln = l1.ok ? lns(h1.id)[0] : null;
  chk('C2.invoice-line', 'MCashLine.beforeSave :334-370 - currency = the invoice\'s, org = the cash book\'s, Line 10, no bank account', !!ln && Number(ln.c_currency_id) === Number(tpl.c) && Number(ln.ad_org_id) === Number(cb.o) && Number(ln.line) === 10 && ln.c_bankaccount_id == null && ln.cashtype === 'I', ln ? { cur: ln.c_currency_id, org: ln.ad_org_id, line: ln.line, type: ln.cashtype } : l1.error);
  c1 = hdr(h1.id);
  chk('C2.header-total', 'MCashLine.updateHeader :387-411 - StatementDifference = the lines\' sum, EndingBalance = Beginning + it', r2(c1.statementdifference) === r2(inv3.gt) && r2(c1.endingbalance) === r2(inv3.gt), { diff: c1.statementdifference, end: c1.endingbalance, want: inv3.gt });
  var hx = cashHeader('C2'), lx = mk('c_cashline', { c_cash_id: hx.id, cashtype: 'I', amount: -4 }), lxr = lx.ok ? lns(hx.id)[0] : null;
  chk('C2.type-fallback', 'MCashLine.beforeSave :327-328 - an Invoice line without an invoice is a General Expense in the book\'s currency', !!lxr && lxr.cashtype === 'E' && Number(lxr.c_currency_id) === CUR, lxr ? { type: lxr.cashtype, cur: lxr.c_currency_id } : lx.error);
  var lx2 = mk('c_cashline', { c_cash_id: hx.id, cashtype: 'R', amount: 10 }), hxr = hdr(hx.id), lxs = lns(hx.id);
  chk('C2.line-no', 'the second line is Line 20 and the header reads 6.00', lx2.ok && lxs.length === 2 && Number(lxs[1].line) === 20 && r2(hxr.statementdifference) === '6.00' && r2(hxr.endingbalance) === '6.00', { lines: lxs.map(function (x) { return x.line; }), diff: hxr.statementdifference });

  // ── C3: the window shape ──
  var a3 = act('c_cash', h1.id, 'CO'), c3 = hdr(h1.id), al3 = allocOf(inv3.id), i3 = one('SELECT ispaid AS p FROM c_invoice WHERE c_invoice_id=?', [inv3.id]), REC = receivable(inv3.bp, 101), REC2 = receivable(inv3.bp, 200000);
  say('§CASHJ-C3 cash=' + h1.id + ' ok=' + a3.ok + ' msg=' + JSON.stringify(a3.msg) + ' status=' + c3.docstatus + ' alloc=' + JSON.stringify(al3) + ' ispaid=' + (i3 && i3.p) + ' ' + a3.log.filter(function (l) { return /§MODEL-POST/.test(l); }).join(' | ').slice(0, 700));
  chk('C3.completed', 'MCash.completeIt :463-586 - CO, Processed Y (lines too), DocAction CL, approved, Posted Y', a3.ok && c3.docstatus === 'CO' && c3.processed === 'Y' && c3.docaction === 'CL' && c3.isapproved === 'Y' && c3.posted === 'Y' && lns(h1.id).every(function (l) { return l.processed === 'Y'; }), { status: c3.docstatus, processed: c3.processed, docaction: c3.docaction, posted: c3.posted });
  chk('C3.allocation', ':505-528 - ONE allocation, CO, the line amount on the invoice + the cash line, dated DateAcct, in the line currency, org of the journal, description "Cash Journal: <name> - Line No 10"',
    al3.length === 1 && al3[0].s === 'CO' && r2(al3[0].amt) === r2(inv3.gt) && Number(al3[0].cl) === Number(ln.c_cashline_id) && String(al3[0].da).slice(0, 10) === DAY && Number(al3[0].c) === CUR && Number(al3[0].o) === Number(c3.ad_org_id) && Number(al3[0].bp) === Number(inv3.bp)
    && al3[0].d === (one("SELECT name AS n FROM ad_element WHERE lower(columnname)='c_cash_id'").n + ': ' + c3.name + ' - ' + one("SELECT name AS n FROM ad_element WHERE lower(columnname)='line'").n + ' 10'), al3);
  chk('C3.invoice-paid', 'MAllocationLine.processIt -> the invoice is paid', !!i3 && i3.p === 'Y', i3 && i3.p);
  var gt = Number(inv3.gt), wCash1 = want([[A.xfer, 0, gt], [A.asset, gt, 0]], CUR, 101);
  var asset2 = bookAcct('cb_asset_acct', 200000), xfer2 = bookAcct('cb_cashtransfer_acct', 200000), wCash2 = want([[xfer2, 0, gt], [asset2 != null ? asset2 : suspense(200000), gt, 0]], CUR, 200000);
  chk('C3.books-cash', 'Doc_Cash.createFacts :207-242 - schema 101: CashTransfer CR / CashAsset DR', same(books(TID_CASH, h1.id, 101), wCash1), { got: books(TID_CASH, h1.id, 101), want: wCash1 });
  chk('C3.books-cash-2', 'schema 200000: CashTransfer CR / ' + (asset2 != null ? 'CashAsset' : 'Suspense Balancing (the book has no asset account there, Fact.balanceSource)') + ' DR', same(books(TID_CASH, h1.id, 200000), wCash2), { got: books(TID_CASH, h1.id, 200000), want: wCash2 });
  var wAl1 = want([[A.xfer, gt, 0], [REC, 0, gt]], CUR, 101), wAl2 = want([[xfer2, gt, 0], [REC2, 0, gt]], CUR, 200000), aid3 = al3[0] && al3[0].id;
  chk('C3.books-alloc', 'Doc_AllocationHdr :316-365 - the journal was committed first: CashTransfer DR / Receivable CR in both schemas', !!aid3 && same(books(TID_ALLOC, aid3, 101), wAl1) && same(books(TID_ALLOC, aid3, 200000), wAl2), { got: aid3 ? [books(TID_ALLOC, aid3, 101), books(TID_ALLOC, aid3, 200000)] : null, want: [wAl1, wAl2] });

  // ── C4: the one-transaction shape (the kernel's composite: created and completed before anything is committed) ──
  var inv4 = invoice(true), h4 = null, a4 = null;
  k.composite.begin();
  try { h4 = cashHeader('C4'); var l4 = h4.ok ? mk('c_cashline', { c_cash_id: h4.id, cashtype: 'I', c_invoice_id: inv4.id, amount: inv4.gt }) : null; a4 = l4 && l4.ok ? act('c_cash', h4.id, 'CO') : { ok: false, msg: (l4 && l4.error) || h4.error, log: [] };
    if (a4.ok) k.composite.commit(); else k.composite.rollback(); } finally { k.composite.end(); }
  var c4 = a4.ok ? hdr(h4.id) : null, al4 = a4.ok ? allocOf(inv4.id) : [], aid4 = al4[0] && al4[0].id, gt4 = Number(inv4.gt);
  say('§CASHJ-C4 cash=' + (h4 && h4.id) + ' ok=' + a4.ok + ' msg=' + JSON.stringify(a4.msg) + ' alloc=' + JSON.stringify(al4.map(function (x) { return x.id + ':' + x.s; })) + ' ' + a4.log.filter(function (l) { return /§MODEL-POST/.test(l); }).join(' | ').slice(0, 900));
  chk('C4.completed', 'the composite journal is CO with one CO allocation and the invoice paid', a4.ok && !!c4 && c4.docstatus === 'CO' && al4.length === 1 && al4[0].s === 'CO' && one('SELECT ispaid AS p FROM c_invoice WHERE c_invoice_id=?', [inv4.id]).p === 'Y', { status: c4 && c4.docstatus, alloc: al4.length });
  chk('C4.books-cash', 'the journal\'s own books do not depend on the shape (Doc.getAccount reads the cash book account, master data)', !!c4 && same(books(TID_CASH, h4.id, 101), want([[A.xfer, 0, gt4], [A.asset, gt4, 0]], CUR, 101)) && same(books(TID_CASH, h4.id, 200000), want([[xfer2, 0, gt4], [asset2 != null ? asset2 : suspense(200000), gt4, 0]], CUR, 200000)), c4 ? [books(TID_CASH, h4.id, 101), books(TID_CASH, h4.id, 200000)] : null);
  var rt2 = rateTo(CUR, schCur(200000)), wC4a = want([[REC, 0, gt4], [suspense(101), gt4, 0]], CUR, 101), wC4b = [REC2 + ':' + r2(0) + '/' + r2(gt4) + ':' + r2(0) + '/' + r2(gt4 * rt2), realizedLoss(200000) + ':' + r2(gt4 * rt2) + '/' + r2(0) + ':' + r2(gt4 * rt2) + '/' + r2(0)].sort();
  chk('C4.books-alloc', 'Doc_AllocationHdr.getCashAcct :791-804 reads OUTSIDE the transaction: no clearing leg - schema 101 Receivable CR / Suspense Balancing DR (Fact.balanceSource)', !!aid4 && same(books(TID_ALLOC, aid4, 101), wC4a), { got: aid4 ? books(TID_ALLOC, aid4, 101) : null, want: wC4a });
  chk('C4.books-alloc-2', 'schema 200000: Receivable CR / Realized Loss DR in the schema currency (Doc_AllocationHdr.balanceAccounting :1866-1890)', !!aid4 && same(books(TID_ALLOC, aid4, 200000), wC4b), { got: aid4 ? books(TID_ALLOC, aid4, 200000) : null, want: wC4b });

  // ── C5: the invoice is not completed ──
  var inv5 = invoice(false), h5 = cashHeader('C5'); mk('c_cashline', { c_cash_id: h5.id, cashtype: 'I', c_invoice_id: inv5.id, amount: inv5.gt });
  var a5 = act('c_cash', h5.id, 'CO'), c5 = hdr(h5.id);
  say('§CASHJ-C5 cash=' + h5.id + ' invoice=' + inv5.id + '(' + inv5.s + ') ok=' + a5.ok + ' msg=' + JSON.stringify(a5.msg) + ' status=' + c5.docstatus);
  chk('C5.refused', 'MCash.completeIt :492-501 - "@Line@ 10: @InvoiceCreateDocNotCompleted@", not CO, no allocation, nothing posted', inv5.s !== 'CO' && !a5.ok && /@Line@ 10: @InvoiceCreateDocNotCompleted@/.test(String(a5.msg)) && c5.docstatus !== 'CO' && c5.processed === 'N' && allocOf(inv5.id).length === 0 && books(TID_CASH, h5.id, 101).length === 0, { ok: a5.ok, msg: a5.msg, status: c5.docstatus, alloc: allocOf(inv5.id).length });

  // ── C6: every other cash type in one journal ──
  var chg = one("SELECT ca.c_charge_id AS id, ca.ch_expense_acct AS a FROM c_charge_acct ca JOIN c_charge c ON c.c_charge_id=ca.c_charge_id WHERE c.ad_client_id=11 AND c.isactive='Y' AND ca.c_acctschema_id=101 ORDER BY ca.c_charge_id"),
    bank = one("SELECT ba.c_bankaccount_id AS id, a.b_intransit_acct AS a FROM c_bankaccount ba JOIN c_bankaccount_acct a ON a.c_bankaccount_id=ba.c_bankaccount_id WHERE ba.ad_client_id=11 AND ba.isactive='Y' AND ba.c_currency_id=? AND a.c_acctschema_id=101 ORDER BY ba.c_bankaccount_id", [CUR]);
  if (!chg || !bank) incon('C6', 'the seed has no charge / bank account with accounts in schema 101');
  else {
    var h6 = cashHeader('C6');
    [{ cashtype: 'E', amount: -10 }, { cashtype: 'R', amount: 25 }, { cashtype: 'C', c_charge_id: chg.id, amount: -5 }, { cashtype: 'D', amount: 1 }, { cashtype: 'T', c_bankaccount_id: bank.id, amount: -50 }].forEach(function (f) { var r = mk('c_cashline', Object.assign({ c_cash_id: h6.id }, f)); if (!r.ok) say('  §CASHJ-C6 line refused: ' + r.error); });
    var a6 = act('c_cash', h6.id, 'CO'), c6 = hdr(h6.id), l6 = lns(h6.id), b6 = books(TID_CASH, h6.id, 101);
    // Doc_Cash.createFacts: E DR expense 10; R CR receipt 25; C DR charge 5; D (+1) CR difference 1; T (-50) DR in-transit 50; asset = -10 + 25 - 5 + 1 - 50 = -39 -> CR 39
    var w6 = want([[A.exp, 10, 0], [A.rcpt, 0, 25], [vcAcct(chg.a), 5, 0], [A.diff, 0, 1], [vcAcct(bank.a), 50, 0], [A.asset, 0, 39]], CUR, 101);
    say('§CASHJ-C6 cash=' + h6.id + ' ok=' + a6.ok + ' msg=' + JSON.stringify(a6.msg) + ' diff=' + c6.statementdifference + ' types=' + l6.map(function (l) { return l.cashtype + ':' + l.amount; }).join(',') + ' ' + a6.log.filter(function (l) { return /§MODEL-POST/.test(l); }).join(' | ').slice(0, 400));
    chk('C6.completed', 'five lines, StatementDifference -39 (prepareIt :400-422), CO', a6.ok && l6.length === 5 && r2(c6.statementdifference) === '-39.00' && c6.docstatus === 'CO', { ok: a6.ok, n: l6.length, diff: c6.statementdifference, status: c6.docstatus });
    chk('C6.books', 'Doc_Cash.createFacts :175-242 - Expense DR, Receipt CR, Charge DR, Difference CR, BankInTransit DR, ONE CashAsset CR 39', same(b6, w6), { got: b6, want: w6 });
    var t6 = l6.filter(function (l) { return l.cashtype === 'T'; })[0], p6 = t6 && t6.c_payment_id != null ? one('SELECT docstatus AS s, payamt AS a, tendertype AS t, trxtype AS x, isallocated AS al, processed AS p, posted AS po, c_bankaccount_id AS b, c_cashbook_id AS cb, documentno AS d FROM c_payment WHERE c_payment_id=?', [t6.c_payment_id]) : null;
    chk('C6.transfer-payment', ':537-571 - the transfer line carries a payment: Closed, +50 (the negated amount), tender X / trx X, allocated, processed, posted, the line\'s bank account, the journal\'s cash book, DocumentNo = the journal name',
      !!p6 && p6.s === 'CL' && r2(p6.a) === '50.00' && p6.t === 'X' && p6.x === 'X' && p6.al === 'Y' && p6.p === 'Y' && p6.po === 'Y' && Number(p6.b) === Number(bank.id) && Number(p6.cb) === BOOK && p6.d === c6.name, p6);
  }

  // ── C7: Void of the C3 journal ──
  var a7 = act('c_cash', h1.id, 'VO'), c7 = hdr(h1.id), l7 = lns(h1.id), al7 = aid3 ? one('SELECT docstatus AS s, isactive AS a FROM c_allocationhdr WHERE c_allocationhdr_id=?', [aid3]) : null, i7 = one('SELECT ispaid AS p FROM c_invoice WHERE c_invoice_id=?', [inv3.id]);
  var voided = one("SELECT msgtext AS t FROM ad_message WHERE value='Voided'"), VT = voided ? voided.t : '** Voided';
  say('§CASHJ-C7 cash=' + h1.id + ' ok=' + a7.ok + ' msg=' + JSON.stringify(a7.msg) + ' status=' + c7.docstatus + ' name=' + JSON.stringify(c7.name) + ' line=' + JSON.stringify(l7.map(function (l) { return { amount: l.amount, d: l.description }; })) + ' alloc=' + JSON.stringify(al7) + ' ispaid=' + (i7 && i7.p));
  chk('C7.voided', 'MCash.voidIt :594-614 / reverseIt :621-682 - VO, Name + "^", description "' + VT + '", Processed Y, Posted Y, DocAction --, StatementDifference 0', a7.ok && c7.docstatus === 'VO' && /\^$/.test(c7.name) && String(c7.description).indexOf(VT) >= 0 && c7.processed === 'Y' && c7.posted === 'Y' && c7.docaction === '--' && Number(c7.statementdifference) === 0, { ok: a7.ok, status: c7.docstatus, name: c7.name, d: c7.description, diff: c7.statementdifference });
  chk('C7.lines', ':645-668 - the line is zero and says "' + VT + ' (Amount=..., Discount=..., WriteOff=..., )"', l7.length === 1 && Number(l7[0].amount) === 0 && String(l7[0].description).indexOf(VT + ' (Amount=') === 0 && /, \)$/.test(String(l7[0].description)), l7.map(function (l) { return l.description; }));
  chk('C7.allocation-reversed', ':637-643 - the allocation is reversed (inactive, RE) and the invoice is open again', !!al7 && al7.a === 'N' && al7.s === 'RE' && !!i7 && i7.p === 'N', { alloc: al7, ispaid: i7 && i7.p });
  chk('C7.facts-deleted', ':679 MFactAcct.deleteEx - the journal has no Fact_Acct', books(TID_CASH, h1.id, 101).length === 0 && books(TID_CASH, h1.id, 200000).length === 0, books(TID_CASH, h1.id, 101));
  end();
})().catch(function (e) { say('§CASHJ-ERROR ' + (e && e.stack || e)); say('§CASHJ-VERDICT FAIL judged=' + (pass + fail) + ' failed=' + (fail + 1) + ' (threw)'); process.exitCode = 1; });
