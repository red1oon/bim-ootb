// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// callouts/views.js — ensureView: the iDempiere DB VIEWS the payment-family callouts and processes SELECT from, C_Payment_v (CalloutBankStatement.payment :126) and C_Invoice_v
// (CalloutPaySelection.invoice :114), are there. Their one owner is ad_views_overlay.js, which every start runs; a database that did not go through a start (the bare seed of a
// callout witness) gets the owner's text as a TEMP view.
// (prompts/ERP_IDEMPIERE_UX_PARITY.md §CP — Witness: W-CP-CALLOUT-ORACLE scenarios/cp/CalloutBankStatement.json, CalloutPaySelection.json)
(function (global) {
  'use strict';
  var A = (typeof module !== 'undefined' && module.exports) ? require('../ad_callout.js') : global.AdCallout;
  var R = A.RUNTIME, M = R.M;
  // ensureView(name) — create the TEMP view when the connection lacks it; true when it exists afterwards. A LIVE probe of main + temp schema, never a remembered flag:
  //   db.export() drops every TEMP view while the handle stays (§EXPORTSAFE-SPEC), so a "done" cache goes stale-true.
  M.ensureView = function (name) {
    name = String(name).toLowerCase();
    try { if (R.DB.query("SELECT name FROM sqlite_master WHERE type IN ('table','view') AND lower(name)=? UNION SELECT name FROM sqlite_temp_master WHERE type='view' AND lower(name)=?", [name, name]).length) return true; } catch (e) {}
    var OV = (typeof module !== 'undefined' && module.exports) ? require('../ad_views_overlay.js') : global.AdViewsOverlay, d = OV && OV.STATEMENTS[name]; if (!d) return false;
    try { R.DB.query(d.replace(/^CREATE VIEW/, 'CREATE TEMP VIEW')); R.DB.query('SELECT * FROM ' + name + ' LIMIT 1'); return true; }
    catch (e) { try { R.DB.query('DROP VIEW IF EXISTS temp.' + name); } catch (e2) { /* none */ } R.unportedDep('view ' + name, (e && e.message) || String(e)); return false; }
  };

  // currencyConvertInvoice(p_C_Invoice_ID, p_Currency_To_ID, p_Amt, p_ConversionDate) — the live adempiere.currencyconvertinvoice
  // (pg_get_functiondef, 2026-10-04), called by CalloutPaySelection.invoice :108-109. Built on sqlfn.js currencyRound/currencyConvert.
  M.currencyConvertInvoice = function (p_C_Invoice_ID, p_Currency_To_ID, p_Amt, p_ConversionDate) {
    var F = M.SqlFn || {}, D = function (v) { return v == null ? null : R.toBD(v); };
    var i = R.DB.query('SELECT AD_Client_ID AS cl, AD_Org_ID AS org, DateAcct AS da, C_Currency_ID AS cur, C_ConversionType_ID AS ct, CurrencyRate AS cr, ' +
      'GrandTotal AS gt, IsOverrideCurrencyRate AS ov FROM C_Invoice WHERE C_Invoice_ID=?', [p_C_Invoice_ID])[0] || {};
    var b = R.DB.query('SELECT sc.C_Currency_ID AS c FROM AD_ClientInfo ci JOIN C_AcctSchema sc ON ci.C_AcctSchema1_ID=sc.C_AcctSchema_ID WHERE ci.AD_Client_ID=?', [i.cl])[0];
    var v_BaseCurrency_ID = b ? Number(b.c) : null, amt = p_Amt != null ? D(p_Amt) : D(i.gt), rate = D(i.cr);
    if (v_BaseCurrency_ID === Number(p_Currency_To_ID) && rate != null && rate.signum() > 0 && Number(i.cur) !== Number(p_Currency_To_ID) && i.ov === 'Y')
      return F.currencyround(amt == null ? null : amt.multiply(rate), p_Currency_To_ID, null);
    return F.currencyconvert(amt, i.cur, p_Currency_To_ID, p_ConversionDate != null ? p_ConversionDate : i.da, i.ct, i.cl, i.org);
  };
  // register it alongside sqlfn.js's UDFs (that registrar is wrapped, not replaced)
  var baseReg = R.registerSqlFunctions;
  R.registerSqlFunctions = function (reg) {
    var names = typeof baseReg === 'function' ? baseReg(reg) : [];
    var cci = function (a, b, c, d) { var v = M.currencyConvertInvoice(a, b, c, d); return v == null ? null : (v instanceof R.BD ? v.toString() : (v && v.toString ? v.toString() : v)); };
    reg('currencyconvertinvoice', function (a, b) { return cci(a, b); });                              // the PL/pgSQL has DEFAULT NULL for p_amt and p_conversiondate: SQLite binds by arity,
    reg('currencyconvertinvoice', function (a, b, c) { return cci(a, b, c); });                          // so each legal call shape needs its own registration (W-DICT-SQL-EXEC: a status line calls the 3-arg form)
    reg('currencyconvertinvoice', function (a, b, c, d) { return cci(a, b, c, d); });
    return (names || []).concat(['currencyconvertinvoice']);
  };
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
