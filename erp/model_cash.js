// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — model_cash.js: the DocAction class of C_Cash (MCash, the Cash Journal) + the MCash / MCashLine model hooks, ported and REGISTERED into model_layer.js.
//   Spec: bim-compiler prompts/SQLiteIDEMPIERE.md §G6-n.4 (TWIN CARDINAL RULE). Witness: erp/tests/witness_cash_journal.js (W-CASH-JOURNAL, READ THE LOG: §CASHJ lines) + the bridge's CASH arm (§SCN CASH1 / CASH1c / CASH1b / CASH-REJ).
//   Why it exists (MEASURED 2026-12-22 by the bridge on the shipped kernel): a Cash Journal could not be saved - `null value in column "docstatus" of relation "c_cash"` (no ctor defaults: the generator of
//   model_initial_defaults.js reads `setInitialDefaults()` and MCash's takes a parameter, MCash.java:169) - and ML.docActionFor('c_cash') answered none: no Prepare, no Complete, no books.
//   Ported from org.adempiere.base/src/org/compiere/model/MCash.java (setInitialDefaults :169-186, beforeSave :321-332, prepareIt :380-432, approveIt :439 / rejectIt :451, completeIt :463-586, voidIt :594-614,
//   reverseIt :621-682, addDescription :688-697, closeIt :705-720, reverseCorrectIt :727-746, reverseAccrualIt :753-767, reActivateIt :774-791, setProcessed :798-807, getSummary :830-844, getDoc_User_ID :861,
//   getApprovalAmt :871, getC_Currency_ID :881) and MCashLine.java (setInitialDefaults :76-81 = the generated c_cashline entry, beforeDelete :284-298, afterDelete :301-306, beforeSave :309-372, afterSave :375-380,
//   updateHeader :387-411). Posting = DOC.c_cash (Doc_Cash) in model_post.js, fired by ML.processIt after a CO as for every other document; the allocation of an Invoice line is completed (and posted) INSIDE
//   completeIt through the ONE allocation class (model_invoice.js MAllocationHdr), as legacy's hdr.processIt(Complete) does.
//   NOT PORTED (named): unlockIt :357 / invalidateIt :369 (the twin engine has no UnLock / Invalidate entry), createPDF :295-318 (Java answers null), MCash.get :69-136 (get-or-create a journal of the day: its callers,
//   MCashLine.createReversal :212-251 and the POS / payment cash-book path MPayment :2085, are not ported), MCashLine.setInvoice :143-161 / setOrder :168-199 (same callers). The Bank Account Transfer branch of
//   reverseIt :658-666 needs MPayment.reverseCorrectIt, which the twin's payment class does not have: a journal with such a line refuses Void / Reverse / ReActivate with that reason (nothing half-reversed).
//   Twin decisions: Msg texts = AD_Message of the seed first, the legacy text (idempiere, client 0) as the fallback; the ctor's Name default (`<date> <org value>`, :180-182) is filled at the first save of a new
//   journal that carries no name (the ctor has no hook for a computed default), the date printed as DisplayType.getDateFormat(Date) of en_US; the header's engine-side save (PO.save after processIt) is not run by
//   ML.processIt, so prepareIt / reverseIt set EndingBalance themselves (what beforeSave :330 would); DocStatus after Void / Close / Reverse / ReActivate is written here (DocumentEngine sets it in legacy).
'use strict';
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory(require('./model_layer'), require('./model_trade'));
  else root.ModelCash = factory(root.ModelLayer, root.ModelTrade);
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function (ML, T) {
  var D = T.D, Y = T.Y, nz = T.nz, Z = T.Z, N = T.N;
  var TBL = 'c_cash', LTBL = 'c_cashline', CMC = 'CMC';
  var BREAK = (typeof process !== 'undefined' && process.env && process.env.G6N4_BREAK) || '';   // W-CASH-JOURNAL falsifier: 'noalloc' = completeIt skips the allocation of an Invoice line
  var fire = function (trx, timing, table, row) { return ML.fire(trx, timing, table, row); };
  var LEGACY_MSG = { Voided: '** Voided', CannotDeleteCashGenInvoice: 'Cannot delete line with generated Invoice', CannotChangeCashGenInvoice: 'Cannot change line with generated Invoice' };
  function getMsg(trx, key) { var t = T.msgText(trx, key); return (t === key && LEGACY_MSG[key] != null) ? LEGACY_MSG[key] : t; }                       // Msg.getMsg(ctx, key)
  function translate(trx, col) { var r = trx.q('SELECT name FROM ad_element WHERE lower(columnname)=?', [col.toLowerCase()])[0]; return r && r.name != null ? r.name : col; }   // Msg.translate(ctx, "C_Cash_ID")
  function usDate(d) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d)); return m ? m[2] + '/' + m[3] + '/' + m[1] : String(d); }                    // DisplayType.getDateFormat(Date) en_US
  var num = function (v) { return D(v == null ? 0 : v); };
  var cur = function (trx, id) { return trx.get(TBL, id); };
  function upd(trx, id, ch) { trx.update(TBL, cur(trx, id), ch); }
  function cashBook(trx, c) { return nz(c.c_cashbook_id) ? trx.get('c_cashbook', c.c_cashbook_id) : null; }                                              // getCashBook :262-267
  function bookCurrency(trx, c) { var cb = cashBook(trx, c); return cb ? cb.c_currency_id : null; }                                                      // getC_Currency_ID :881-884
  var lines = function (trx, c) { return trx.find(LTBL, { c_cash_id: c.c_cash_id }, ['line', 'c_cashline_id']).filter(function (l) { return l.isactive !== 'N'; }); };   // getLines :240-256 (only active, ORDER BY Line, C_CashLine_ID)
  function setProcessed(trx, c, flag) {                                                                                                                  // setProcessed :798-807 (+ the lines, raw UPDATE of ALL of them)
    var ch = { processed: flag }; if (flag === 'Y' && !Number(c.processedon) && trx.env.nowMillis != null) ch.processedon = trx.env.nowMillis;
    trx.update(TBL, cur(trx, c.c_cash_id), ch);
    trx.find(LTBL, { c_cash_id: c.c_cash_id }).forEach(function (l) { trx.update(LTBL, l, { processed: flag }); });
  }
  function addDescription(trx, table, row, text) { trx.update(table, row, { description: row.description == null ? text : row.description + ' | ' + text }); }   // MCash :688-697 / MCashLine :123-130
  function matchMod() { return (typeof module !== 'undefined' && module.exports) ? require('./model_match') : (typeof window !== 'undefined' ? window : globalThis).ModelMatch; }   // MFactAcct.deleteEx (one copy)
  function docClass(table) { return ML.docActionFor(table); }

  // MCashLine.updateHeader :387-411 - StatementDifference = the active lines' amounts in the cash book's currency (the SQL function currencyConvert: no rate = NULL, which SUM skips), EndingBalance = Beginning + it
  function updateHeader(trx, cashId) {
    var c = cur(trx, cashId); if (!c) return null;
    var to = bookCurrency(trx, c), sum = Z;
    lines(trx, c).forEach(function (l) { var a = T.convert(trx, num(l.amount), l.c_currency_id, to, c.dateacct, 0, c.ad_org_id); if (a != null) sum = sum.add(a); });
    trx.update(TBL, c, { statementdifference: N(sum), endingbalance: N(num(c.beginningbalance).add(sum)) });
    return null;
  }

  // ══ model hooks ═══════════════════════════════════════════════════════════════════════════════════════════
  ML.registerModel(TBL, {
    initialDefaults: { beginningbalance: 0, endingbalance: 0, statementdifference: 0, docaction: 'CO', docstatus: 'DR', isapproved: 'N', posted: 'N', processed: 'N' },   // setInitialDefaults :169-186
    initialClock: ['statementdate', 'dateacct'],                                                                                                          // :176-178 today
    beforeSave: function (trx, c, isNew) {   // MCash.beforeSave :321-332
      if (isNew && (c.name == null || c.name === '')) {                                                                                                   // the ctor's Name :180-182 (the org of the context)
        var o = nz(c.ad_org_id) ? trx.get('ad_org', c.ad_org_id) : null; c.name = usDate(c.statementdate || trx.env.date) + ' ' + (o && o.value != null ? o.value : '');
      }
      var cb = cashBook(trx, c);
      if (cb) { c.ad_org_id = cb.ad_org_id; if (!nz(c.ad_org_id)) return translate(trx, 'AD_Org_ID'); }                                                    // :323-328 saveError("Error", "@AD_Org_ID@")
      c.endingbalance = N(num(c.beginningbalance).add(num(c.statementdifference)));                                                                       // :330
      return null;
    }
  });
  ML.registerModel(LTBL, {
    beforeDelete: function (trx, l) {   // MCashLine.beforeDelete :284-298 - a generated Invoice line cannot be deleted
      if (Y(l.isgenerated) && l.c_invoice_id != null) return getMsg(trx, 'CannotDeleteCashGenInvoice');
      return null;
    },
    afterDelete: function (trx, l) { return updateHeader(trx, l.c_cash_id); },                                                                            // :301-306
    beforeSave: function (trx, l, isNew, old) {   // MCashLine.beforeSave :309-372
      var changed = function (c) { return !isNew && old && String(old[c] == null ? '' : old[c]) !== String(l[c] == null ? '' : l[c]); };
      var parent = cur(trx, l.c_cash_id);
      if (isNew && parent && Y(parent.processed)) return 'ParentComplete';                                                                                // :311-314
      if (changed('c_invoice_id') && Y(old.isgenerated)) return getMsg(trx, 'CannotChangeCashGenInvoice');                                                // :316-324
      if (l.cashtype === 'I' && !nz(l.c_invoice_id)) l.cashtype = 'E';                                                                                    // :327-332 set CashType
      if (l.cashtype === 'T' && !nz(l.c_bankaccount_id)) l.cashtype = 'E';
      if (l.cashtype === 'C' && !nz(l.c_charge_id)) l.cashtype = 'E';
      if (isNew || changed('cashtype') || changed('c_invoice_id') || changed('c_bankaccount_id')) {                                                       // :334-358 verify
        var cb = parent ? cashBook(trx, parent) : null, ba = l.cashtype === 'T' ? trx.get('c_bankaccount', l.c_bankaccount_id) : null, inv = l.cashtype === 'I' ? trx.get('c_invoice', l.c_invoice_id) : null;
        if (l.cashtype === 'T') { if (ba) l.c_currency_id = ba.c_currency_id; }                                                                           // :341-346 currency
        else if (l.cashtype === 'I') { if (inv) l.c_currency_id = inv.c_currency_id; }
        else if (cb) l.c_currency_id = cb.c_currency_id;
        if (l.cashtype === 'T') { if (ba) l.ad_org_id = ba.ad_org_id; }                                                                                   // :349-354 organization (a charge keeps its own)
        else if (l.cashtype === 'I') { if (cb) l.ad_org_id = cb.ad_org_id; }
        if (!nz(l.ad_org_id) && parent) l.ad_org_id = parent.ad_org_id;                                                                                   // :356-357 enforce org
      }
      if (l.cashtype !== 'T') l.c_bankaccount_id = null;                                                                                                  // :361-362 setC_BankAccount_ID(0) stores null
      if (!nz(l.line)) {                                                                                                                                  // :365-370 Line = MAX + 10
        var mx = 0; trx.find(LTBL, { c_cash_id: l.c_cash_id }).forEach(function (x) { if (Number(x.line) > mx) mx = Number(x.line); }); l.line = mx + 10;
      }
      return null;
    },
    afterSave: function (trx, l) { return updateHeader(trx, l.c_cash_id); }                                                                               // :375-380
  });

  // ══ DocAction ═════════════════════════════════════════════════════════════════════════════════════════
  // reverseIt :621-682 (Void, Reverse-Correct and ReActivate all run it)
  function reverseIt(trx, c) {
    if (/^(CL|RE|VO)$/.test(c.docstatus || '')) { T.msg(trx, 'Document Closed: ' + c.docstatus); upd(trx, c.c_cash_id, { docaction: '--' }); return false; }   // :623-630
    if (!T.periodOpen(trx, c.dateacct, CMC, c.ad_org_id)) throw new Error('@PeriodClosed@');                                                               // :633-634 IllegalStateException
    var ls = lines(trx, c), payCls = docClass('c_payment');
    if (ls.some(function (l) { return l.cashtype === 'T'; }) && !(payCls && typeof payCls.reverseCorrectIt === 'function')) {
      T.msg(trx, 'a Cash Journal with a Bank Account Transfer line: MPayment.reverseCorrectIt (MCash.java:663-665) not ported — named'); return false; }
    var allocCls = docClass('c_allocationhdr'), seen = {};                                                                                                // :637-643 MAllocationHdr.getOfCash :143-156 (active headers with a line on a line of this journal)
    trx.find(LTBL, { c_cash_id: c.c_cash_id }).forEach(function (cl) {
      trx.find('c_allocationline', { c_cashline_id: cl.c_cashline_id }).forEach(function (al) {
        if (seen[al.c_allocationhdr_id]) return; seen[al.c_allocationhdr_id] = 1;
        var h = trx.get('c_allocationhdr', al.c_allocationhdr_id); if (!h || h.isactive === 'N') return;
        allocCls.reverseCorrectIt(trx, h);                                                                                                                // allocation.reverseCorrectIt() (its answer is not read) + save
      });
    });
    ls.forEach(function (l) {                                                                                                                             // :645-668
      var d = getMsg(trx, 'Voided') + ' (Amount=' + l.amount + ', Discount=' + l.discountamt + ', WriteOff=' + l.writeoffamt + ', )';                      // :654-656
      if (l.cashtype === 'T') {                                                                                                                           // :658-666
        if (!nz(l.c_payment_id)) throw new Error('Cannot reverse payment');
        payCls.reverseCorrectIt(trx, trx.get('c_payment', l.c_payment_id));
      }
      var r = ML.save(trx, LTBL, l, { amount: 0, discountamt: 0, writeoffamt: 0, description: l.description == null ? d : l.description + ' | ' + d });      // :651-657, :667 cashline.saveEx -> beforeSave + afterSave (updateHeader)
      if (!r.ok) throw new Error('SaveError ' + LTBL + ': ' + r.error);
    });
    var h2 = cur(trx, c.c_cash_id);
    trx.update(TBL, h2, { name: h2.name + '^' });                                                                                                         // :670
    addDescription(trx, TBL, cur(trx, c.c_cash_id), getMsg(trx, 'Voided'));                                                                               // :671
    upd(trx, c.c_cash_id, { docstatus: 'RE' });                                                                                                           // :672 for direct calls
    setProcessed(trx, cur(trx, c.c_cash_id), 'Y');                                                                                                        // :673
    h2 = cur(trx, c.c_cash_id);
    upd(trx, c.c_cash_id, { posted: 'Y', docaction: '--', endingbalance: N(num(h2.beginningbalance).add(num(h2.statementdifference))) });                 // :674-676 (+ beforeSave :330 on the saveEx)
    matchMod().factDeleteEx(trx, ML.tableIdOf(trx, TBL), c.c_cash_id);                                                                                    // :679 MFactAcct.deleteEx
    return true;
  }

  var MCash = {
    prepareIt: function (trx, c) {   // :380-432
      var m = fire(trx, 'BEFORE_PREPARE', TBL, c); if (m) { T.msg(trx, m); return 'IN'; }
      if (!T.periodOpen(trx, c.dateacct, CMC, c.ad_org_id)) { T.msg(trx, '@PeriodClosed@'); return 'IN'; }                                                // :388-392 Std Period open?
      var ls = lines(trx, c); if (!ls.length) { T.msg(trx, '@NoLines@'); return 'IN'; }                                                                   // :393-398
      var difference = Z, to = bookCurrency(trx, c);                                                                                                      // :400-421 add up amounts
      for (var i = 0; i < ls.length; i++) {
        var line = ls[i];
        if (String(to) === String(line.c_currency_id)) difference = difference.add(num(line.amount));
        else {
          var amt = T.convert(trx, num(line.amount), line.c_currency_id, to, c.dateacct, 0, c.ad_org_id);
          if (amt == null) { T.msg(trx, 'No Conversion Rate found - @C_CashLine_ID@= ' + line.line); return 'IN'; }                                       // :414-418
          difference = difference.add(amt);
        }
      }
      upd(trx, c.c_cash_id, { statementdifference: N(difference), endingbalance: N(num(c.beginningbalance).add(difference)) });                           // :422 (+ beforeSave :330 on the engine-side save)
      m = fire(trx, 'AFTER_PREPARE', TBL, cur(trx, c.c_cash_id)); if (m) { T.msg(trx, m); return 'IN'; }                                                   // :424-426
      trx._justPrepared = TBL + ':' + c.c_cash_id;                                                                                                        // m_justPrepared
      if (cur(trx, c.c_cash_id).docaction !== 'CO') upd(trx, c.c_cash_id, { docaction: 'CO' });                                                           // :429-430
      return 'IP';
    },
    approveIt: function (trx, c) { upd(trx, c.c_cash_id, { isapproved: 'Y' }); return true; },                                                            // :439-444
    rejectIt: function (trx, c) { upd(trx, c.c_cash_id, { isapproved: 'N' }); return true; },                                                             // :451-456
    completeIt: function (trx, c) {   // :463-586
      if (trx._justPrepared !== TBL + ':' + c.c_cash_id) { var st = MCash.prepareIt(trx, c); trx._justPrepared = null; if (st !== 'IP') return st; }      // :466-472 re-check
      trx._justPrepared = null; c = cur(trx, c.c_cash_id);
      var m = fire(trx, 'BEFORE_COMPLETE', TBL, c); if (m) { T.msg(trx, m); return 'IN'; }                                                                 // :474-476
      if (!Y(c.isapproved)) MCash.approveIt(trx, c);                                                                                                      // :480-481 implicit approval
      var ls = lines(trx, c);
      for (var i = 0; i < ls.length; i++) {
        var line = ls[i];
        if (line.cashtype === 'I') {                                                                                                                      // :489-533
          var invoice = trx.get('c_invoice', line.c_invoice_id);
          if (!invoice || !/^(CO|CL|RE|VO)$/.test(invoice.docstatus || '')) { T.msg(trx, '@Line@ ' + line.line + ': @InvoiceCreateDocNotCompleted@'); return 'IN'; }   // :492-501 (teo_sarca BF 1894524)
          if (BREAK === 'noalloc') continue;
          var name = translate(trx, 'C_Cash_ID') + ': ' + c.name + ' - ' + translate(trx, 'Line') + ' ' + line.line;                                       // :503-504
          var cma = trx.q("SELECT c_doctype_id AS d FROM c_doctype WHERE ad_client_id=? AND docbasetype='CMA' AND isactive='Y' ORDER BY isdefault DESC, c_doctype_id", [nz(c.ad_client_id) ? c.ad_client_id : trx.env.client])[0];   // MAllocationHdr.setInitialDefaults :189-202
          var hr = ML.save(trx, 'c_allocationhdr', null, ML.newPO(trx, 'c_allocationhdr', { ad_client_id: c.ad_client_id, ad_org_id: c.ad_org_id, ismanual: 'N', datetrx: c.dateacct, dateacct: c.dateacct,   // :505-508 new MAllocationHdr(ctx, false, DateAcct, line currency, name); setAD_Org_ID
            c_currency_id: line.c_currency_id, description: name, docstatus: 'DR', docaction: 'CO', approvalamt: 0, isapproved: 'N', c_doctype_id: cma ? cma.d : 0 }));
          if (!hr.ok) { T.msg(trx, 'Could not create Allocation Hdr' + (hr.error ? ': ' + hr.error : '')); return 'IN'; }                                  // :509-513
          var ar = ML.save(trx, 'c_allocationline', null, ML.newPO(trx, 'c_allocationline', { ad_client_id: hr.row.ad_client_id, ad_org_id: hr.row.ad_org_id, c_allocationhdr_id: hr.row.c_allocationhdr_id,   // :515-518 MAllocationLine(hdr, Amount, Discount, WriteOff, 0)
            amount: N(num(line.amount)), discountamt: N(num(line.discountamt)), writeoffamt: N(num(line.writeoffamt)), overunderamt: 0, c_invoice_id: line.c_invoice_id, c_cashline_id: line.c_cashline_id }));
          if (!ar.ok) { T.msg(trx, 'Could not create Allocation Line' + (ar.error ? ': ' + ar.error : '')); return 'IN'; }                                 // :519-523
          var jp = trx._justPrepared, pr = ML.processIt(trx, 'c_allocationhdr', hr.row.c_allocationhdr_id, 'CO'); trx._justPrepared = jp;                 // :525 hdr.processIt(Complete) - its own engine: Complete, then the books when CLIENT_ACCOUNTING = I
          if (!pr.ok) { T.msg(trx, 'Could not process Allocation' + (pr.msg ? ': ' + pr.msg : '')); return 'IN'; }                                         // :525-528
        } else if (line.cashtype === 'T') {                                                                                                               // :534-572 Bank Account Transfer: a payment as intermediate info
          var arr = trx.q("SELECT c_doctype_id AS d FROM c_doctype WHERE isactive='Y' AND ad_client_id=? AND docbasetype='ARR' ORDER BY isdefault DESC", [c.ad_client_id])[0];   // pay.setC_DocType_ID(true) MPayment :1632-1650
          var py = ML.save(trx, 'c_payment', null, ML.newPO(trx, 'c_payment', { ad_client_id: c.ad_client_id, ad_org_id: c.ad_org_id, documentno: c.name, r_pnref: c.name, trxtype: 'X', tendertype: 'X',
            c_cashbook_id: c.c_cashbook_id, c_bankaccount_id: line.c_bankaccount_id, c_doctype_id: arr ? arr.d : 0, isreceipt: 'Y', datetrx: c.statementdate, dateacct: c.dateacct, c_currency_id: line.c_currency_id,
            payamt: N(num(line.amount).negate()), description: line.description, docstatus: 'CL', docaction: '--', posted: 'Y', isallocated: 'Y', processed: 'Y' }));
          if (!py.ok) { T.msg(trx, 'Could not create Payment' + (py.error ? ': ' + py.error : '')); return 'IN'; }                                         // :560-564
          var lr = ML.save(trx, LTBL, line, { c_payment_id: py.row.c_payment_id }); if (!lr.ok) { T.msg(trx, 'Could not update Cash Line'); return 'IN'; }   // :566-571
        }
      }
      m = fire(trx, 'AFTER_COMPLETE', TBL, cur(trx, c.c_cash_id)); if (m) { T.msg(trx, m); return 'IN'; }                                                  // :576-581
      setProcessed(trx, cur(trx, c.c_cash_id), 'Y'); upd(trx, c.c_cash_id, { docaction: 'CL' });                                                           // :583-584
      return 'CO';                                                                                                                                         // :585
    },
    voidIt: function (trx, c) {   // :594-614
      var m = fire(trx, 'BEFORE_VOID', TBL, c); if (m) { T.msg(trx, m); return false; }
      if (!reverseIt(trx, c)) return false;                                                                                                               // :603 (FR 1866214)
      m = fire(trx, 'AFTER_VOID', TBL, cur(trx, c.c_cash_id)); if (m) { T.msg(trx, m); return false; }
      upd(trx, c.c_cash_id, { docaction: '--', docstatus: 'VO' });                                                                                        // :610 + DocumentEngine.voidIt
      return true;
    },
    closeIt: function (trx, c) {   // :705-720
      var m = fire(trx, 'BEFORE_CLOSE', TBL, c); if (m) { T.msg(trx, m); return false; }
      upd(trx, c.c_cash_id, { docaction: '--' });                                                                                                         // :713
      m = fire(trx, 'AFTER_CLOSE', TBL, cur(trx, c.c_cash_id)); if (m) { T.msg(trx, m); return false; }
      upd(trx, c.c_cash_id, { docstatus: 'CL' });                                                                                                         // DocumentEngine.closeIt
      return true;
    },
    reverseCorrectIt: function (trx, c) {   // :727-746
      var m = fire(trx, 'BEFORE_REVERSECORRECT', TBL, c); if (m) { T.msg(trx, m); return false; }
      if (!reverseIt(trx, c)) return false;                                                                                                               // :736 (the journal is left Reversed, :672)
      m = fire(trx, 'AFTER_REVERSECORRECT', TBL, cur(trx, c.c_cash_id)); if (m) { T.msg(trx, m); return false; }
      return true;
    },
    reverseAccrualIt: function (trx, c) {   // :753-767 - fires the validators and ANSWERS FALSE
      var m = fire(trx, 'BEFORE_REVERSEACCRUAL', TBL, c); if (m) { T.msg(trx, m); return false; }
      m = fire(trx, 'AFTER_REVERSEACCRUAL', TBL, c); if (m) { T.msg(trx, m); return false; }
      return false;
    },
    reActivateIt: function (trx, c) {   // :774-791 - setProcessed(false), then reverseCorrectIt: true answers at once (the AFTER validator is never reached, :783-784)
      var m = fire(trx, 'BEFORE_REACTIVATE', TBL, c); if (m) { T.msg(trx, m); return false; }
      setProcessed(trx, c, 'N');                                                                                                                          // :782
      if (MCash.reverseCorrectIt(trx, cur(trx, c.c_cash_id))) { upd(trx, c.c_cash_id, { docstatus: 'IP' }); return true; }                                 // :783-784 + DocumentEngine.reActivateIt
      m = fire(trx, 'AFTER_REACTIVATE', TBL, cur(trx, c.c_cash_id)); if (m) { T.msg(trx, m); return false; }                                               // :787-789
      return false;
    },
    getSummary: function (trx, c) {   // :830-844
      var o = c.name + ': ' + translate(trx, 'BeginningBalance') + '=' + (c.beginningbalance == null ? 0 : c.beginningbalance) + ',' + translate(trx, 'EndingBalance') + '=' + (c.endingbalance == null ? 0 : c.endingbalance) + ' (#' + lines(trx, c).length + ')';
      return c.description ? o + ' - ' + c.description : o;
    },
    getDoc_User_ID: function (trx, c) { return c.createdby; },                                                                                            // :861
    getApprovalAmt: function (trx, c) { return num(c.statementdifference); },                                                                             // :871
    getC_Currency_ID: function (trx, c) { return bookCurrency(trx, c); }                                                                                  // :881
  };

  ML.registerDocAction(TBL, MCash);
  return { MCash: MCash, updateHeader: updateHeader };
});
