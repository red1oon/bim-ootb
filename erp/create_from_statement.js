// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: GPL-2.0-only
// create_from_statement.js - "Create lines from" of the bank statement: WCreateFromStatementUI.java (parameters), CreateFromStatement.java and CreateFromBatch.java (org.adempiere.ui, org.compiere.grid: rows, info, save),
//   registered on the hook of create_from.js. bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §AD-ALIGN A3; Witness: W-BUTTON-ROUTES B4.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./create_from.js'), require('./model_trade.js'), require('./ad_display.js'));
  else factory(root.CreateFrom, root.ModelTrade, root.AdDisplay);
})(typeof self !== 'undefined' ? self : this, function (CF, T, AD) {
  'use strict';
  var D = function (v) { return T.D(v); }, el = function (c) { return function (env) { return env.element(c); }; }, msg = function (v, en) { return function (env) { return env.msg(v, en); }; };
  // C_Payment_v's sign: a payment out counts negative
  var SIGNED = "CASE WHEN p.IsReceipt='Y' THEN p.PayAmt ELSE -p.PayAmt END", CONV = 'currencyConvert(' + SIGNED + ',p.C_Currency_ID,ba.C_Currency_ID,p.DateAcct,p.C_ConversionType_ID,p.AD_Client_ID,p.AD_Org_ID)';
  // CreateFromStatement.getBankAccountData: free payments, and deposit batches (one row per batch, currency, document type and Processed of its payments)
  var SQL = 'WITH Payments AS (SELECT p.DateTrx, p.C_Payment_ID, NULL AS C_DepositBatch_ID, p.DocumentNo, p.C_Currency_ID, c.ISO_Code, ' + SIGNED + ' AS PayAmt, ' + CONV + ' AS ConvAmount, bp.Name, p.Processed, p.C_BankAccount_ID, p.C_DocType_ID, p.TenderType, p.R_AuthCode, p.C_BPartner_ID ' +
    'FROM C_BankAccount ba INNER JOIN C_Payment p ON (p.C_BankAccount_ID=ba.C_BankAccount_ID) INNER JOIN C_Currency c ON (p.C_Currency_ID=c.C_Currency_ID) LEFT OUTER JOIN C_BPartner bp ON (p.C_BPartner_ID=bp.C_BPartner_ID) ' +
    "WHERE (p.C_DepositBatch_ID = 0 OR p.C_DepositBatch_ID IS NULL) AND p.IsReconciled = 'N' AND p.DocStatus IN ('CO','CL') AND p.PayAmt<>0 AND NOT EXISTS (SELECT 1 FROM C_BankStatementLine l WHERE p.C_Payment_ID=l.C_Payment_ID AND l.StmtAmt <> 0) " +
    'UNION ALL SELECT db.DateDeposit, NULL, db.C_DepositBatch_ID, db.DocumentNo, p.C_Currency_ID, c.ISO_Code, ' + SIGNED + ', ' + CONV + ', NULL, p.Processed, p.C_BankAccount_ID, p.C_DocType_ID, NULL, NULL, NULL ' +
    'FROM C_BankAccount ba INNER JOIN C_DepositBatch db ON (db.C_BankAccount_ID=ba.C_BankAccount_ID) INNER JOIN C_DepositBatchLine dbl ON (dbl.C_DepositBatch_ID = db.C_DepositBatch_ID) INNER JOIN C_Payment p ON (p.C_Payment_ID=dbl.C_Payment_ID) INNER JOIN C_Currency c ON (p.C_Currency_ID=c.C_Currency_ID) ' +
    "WHERE db.DocStatus IN ('CO','CL') AND db.DepositAmt<>0 AND NOT EXISTS (SELECT 1 FROM C_BankStatementLine l WHERE p.C_Payment_ID=l.C_Payment_ID AND l.StmtAmt <> 0) AND NOT EXISTS (SELECT 1 FROM C_BankStatementLine l WHERE db.C_DepositBatch_ID=l.C_DepositBatch_ID AND l.StmtAmt <> 0)) " +
    "SELECT DateTrx, C_Payment_ID, C_DepositBatch_ID, DocumentNo, C_Currency_ID, ISO_Code, PayAmt, ConvAmount, Name, C_DocType_ID FROM Payments p WHERE p.Processed='Y' AND p.C_BankAccount_ID = ?";
  var like = function (t) { t = t.toUpperCase(); return /%$/.test(t) ? t : t + '%'; }, lc = function (r) { var o = {}; Object.keys(r).forEach(function (k) { o[k.toLowerCase()] = r[k]; }); return o; };
  function rows(env, v) {
    var sql = SQL, args = [Number(v.C_BankAccount_ID != null ? v.C_BankAccount_ID : env.get('C_BankAccount_ID'))], and = function (t, x) { sql += ' AND ' + t; args.push(x); };   // CreateFromBatch.getSQLWhere / setParameters
    if (v.C_DocType_ID != null) and('p.C_DocType_ID=?', Number(v.C_DocType_ID)); if (v.TenderType != null) and('p.TenderType=?', v.TenderType); if (v.C_BPartner_ID != null) and('p.C_BPartner_ID=?', Number(v.C_BPartner_ID));
    if (v.DocumentNo) and('UPPER(p.DocumentNo) LIKE ?', like(v.DocumentNo)); if (v.authorization) and('UPPER(p.R_AuthCode) LIKE ?', like(v.authorization));
    if (v.DateFrom != null) and('substr(p.DateTrx,1,10) >= ?', v.DateFrom); if (v.DateTo != null) and('substr(p.DateTrx,1,10) <= ?', v.DateTo);
    var out = [], batch = {}, from = v.AmtFrom == null ? null : D(v.AmtFrom), to = v.AmtTo == null ? null : D(v.AmtTo);
    env.query(sql + ' ORDER BY DateTrx', args).map(lc).forEach(function (r) {   // the batch's sums are made here, exact, not by the database's floating SUM
      var pay = D(r.payamt), conv = r.convamount == null ? null : D(r.convamount), k = r.c_depositbatch_id ? [r.c_depositbatch_id, r.c_currency_id, r.c_doctype_id].join('|') : null, b = k && batch[k];
      if (b) { b[4] = b[4].add(pay); b[5] = b[5] == null ? conv : conv == null ? b[5] : b[5].add(conv); return; }
      var row = [r.datetrx, r.c_payment_id ? { id: r.c_payment_id, name: r.documentno } : null, r.c_depositbatch_id ? { id: r.c_depositbatch_id, name: r.documentno } : null, { id: r.c_currency_id, name: r.iso_code }, pay, conv, r.name]; out.push(row); if (k) batch[k] = row; });
    return out.filter(function (r) { return (!from || r[4].compareTo(from) >= 0) && (!to || r[4].compareTo(to) <= 0); });
  }
  function save(trx, env, picked) {   // CreateFromStatement.save: a line that cannot be saved is logged, the others stand
    var stmt = trx.get('c_bankstatement', env.get('C_BankStatement_ID')), ba = trx.get('c_bankaccount', stmt.c_bankaccount_id);
    picked.forEach(function (r) { var day = String(r[0]).length > 10 ? r[0] : r[0] + ' 00:00:00', line = T.MBankStatementLine_new(trx, stmt), sp = trx.setSavepoint();
      line.set('statementlinedate', day).set('valutadate', day).set('dateacct', day);   // MBankStatementLine.setStatementLineDate
      if (r[1]) T.MBankStatementLine_setPayment(line, trx.get('c_payment', r[1].id)); if (r[2]) line.set('c_depositbatch_id', r[2].id);
      line.set('trxamt', r[5]).set('stmtamt', r[5]).set('c_currency_id', ba.c_currency_id);
      try { T.MBankStatementLine_saveEx(trx, T._loginCtx(trx) || {}, line); } catch (e) { trx.rollbackTo(sp); trx.say('§MODEL-SEVERE CreateFromStatement.save Line not created ' + (r[1] || r[2] || {}).name + ': ' + (e && e.message)); } });
  }
  CF.register('C_BankStatement', {
    title: function (env) { return env.element('C_BankStatement_ID') + ' .. ' + env.element('CreateFrom'); },
    params: [
      [{ name: 'C_BankAccount_ID', label: el('C_BankAccount_ID'), list: ['c_bankstatement', 'C_BankAccount_ID'], mandatory: true, value: function (env) { return env.get('C_BankAccount_ID'); } }, { name: 'DocumentNo', label: el('DocumentNo') }],
      [{ name: 'C_DocType_ID', label: el('C_DocType_ID'), list: ['c_payment', 'C_DocType_ID'] }, { name: 'authorization', label: el('R_AuthCode') }],
      [{ name: 'TenderType', label: el('TenderType'), list: ['c_payment', 'TenderType'] }, { name: 'AmtFrom', type: 'amount', label: el('PayAmt'), tip: msg('AmtFrom', 'From Amount'), to: { name: 'AmtTo', type: 'amount', tip: msg('AmtTo', 'Amount To') } }],
      [{ name: 'C_BPartner_ID', label: msg('BPartner', 'Business Partner'), list: ['c_invoice', 'C_BPartner_ID'] }, { name: 'DateFrom', type: 'date', label: el('DateTrx'), tip: msg('DateFrom', 'Date from'), to: { name: 'DateTo', type: 'date', tip: msg('DateTo', 'Date to'), value: function (env) { return env.get('StatementDate'); } } }]],
    columns: [{ type: 'date', editable: true, label: msg('Date', 'Date') }, { type: 'text', label: el('C_Payment_ID') }, { type: 'text', label: el('C_DepositBatch_ID') }, { type: 'text', label: el('C_Currency_ID') }, { type: 'amount', label: msg('Amount', 'Amount') }, { type: 'amount', label: msg('ConvertedAmount', 'Converted') }, { type: 'text', label: el('C_BPartner_ID') }],
    rows: rows, save: save,
    info: function (env, picked) { return env.msg('Sum', 'Sum') + '  ' + AD.number(12, picked.reduce(function (s, r) { return s.add(r[4]); }, D(0))); }
  });
});
