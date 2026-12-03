// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — SQL DOCTOR Phase 0 (bim-compiler prompts/SQL_DOCTOR.md §D4). READ THE LOG after every run; the exit code is not the evidence.
// checks.js - the invariant catalogue. READ-ONLY: every check is a SELECT over `src.query(sql, params)` (in the ERP page that is withTipQuery's q; here the kernel's q). It writes nothing.
//   AD-LAYER LAW: NO table is named in a check. The tables come from the DICTIONARY (ad_table / ad_column, the same rows the windows are built from):
//     document tables = physical tables whose dictionary columns include DocStatus + DocAction; their lines/children = tables holding an IsParent='Y' column of the header's key;
//     a rule applies to every table that has the columns the rule is written over (a column-family), so a new document table is covered with no new code.
//   A finding = { id, target:{table,key,col}, detail }. A check with judged=0 is INCONCLUSIVE (nothing was looked at), never CLEAN.
'use strict';
var IDENT = /^[a-z_][a-z0-9_]*$/;
function id_(s) { s = String(s).toLowerCase(); if (!IDENT.test(s)) throw new Error('unsafe identifier from the dictionary: ' + s); return s; }
function lc(r) { var o = {}; Object.keys(r).forEach(function (k) { o[k.toLowerCase()] = r[k]; }); return o; }

function Dict(src) {   // dictionary readers (memoised per run)
  var m = { phys: {}, cols: {}, doc: null, key: null };
  var q = function (s, p) { return src.query(s, p || []).map(lc); };
  this.q = q;
  this.phys = function (t) { t = id_(t); if (!(t in m.phys)) m.phys[t] = q("SELECT 1 AS x FROM sqlite_master WHERE type='table' AND lower(name)=?", [t]).length > 0; return m.phys[t]; };
  this.cols = function (t) { t = id_(t); return m.cols[t] || (m.cols[t] = q('PRAGMA table_info(' + t + ')').map(function (c) { return String(c.name).toLowerCase(); })); };
  this.hasCols = function (t, cs) { var c = this.cols(t); return cs.every(function (x) { return c.indexOf(x) >= 0; }); };
  this.tableId = function (t) { var r = q('SELECT ad_table_id AS id FROM ad_table WHERE lower(tablename)=? ORDER BY isview, ad_table_id LIMIT 1', [t]); return r.length ? r[0].id : null; };
  this.keyOf = function (t) { if (!m.key) { m.key = {}; q("SELECT lower(t.tablename) AS t, lower(c.columnname) AS c FROM ad_column c JOIN ad_table t ON t.ad_table_id=c.ad_table_id WHERE c.iskey='Y' AND c.isactive='Y' AND t.isview='N'").forEach(function (r) { (m.key[r.t] = m.key[r.t] || []).push(r.c); }); } var k = m.key[t]; return k && k.length === 1 ? k[0] : null; };
  // the document tables: physical, not a view, dictionary says DocStatus + DocAction
  this.docTables = function () {
    if (m.doc) return m.doc; var self = this;
    m.doc = q("SELECT DISTINCT lower(t.tablename) AS t, t.ad_table_id AS id FROM ad_table t WHERE t.isactive='Y' AND t.isview='N' AND EXISTS (SELECT 1 FROM ad_column c WHERE c.ad_table_id=t.ad_table_id AND c.isactive='Y' AND lower(c.columnname)='docstatus') AND EXISTS (SELECT 1 FROM ad_column c WHERE c.ad_table_id=t.ad_table_id AND c.isactive='Y' AND lower(c.columnname)='docaction') ORDER BY 1")
      .filter(function (r) { return self.phys(r.t) && self.hasCols(r.t, ['docstatus']) && self.keyOf(r.t); }).map(function (r) { return { t: r.t, id: r.id, key: self.keyOf(r.t) }; });
    return m.doc;
  };
  // children of a header: physical tables with an IsParent='Y' column named like the header's key
  this.children = function (h) {
    var self = this; return q("SELECT DISTINCT lower(t.tablename) AS t FROM ad_column c JOIN ad_table t ON t.ad_table_id=c.ad_table_id WHERE c.isparent='Y' AND c.isactive='Y' AND lower(c.columnname)=? AND t.isview='N' AND lower(t.tablename)<>? ORDER BY 1", [h.key, h.t])
      .map(function (r) { return r.t; }).filter(function (t) { return self.phys(t) && self.hasCols(t, [h.key]); });
  };
  // the ledger family: physical non-temporary tables carrying AmtAcctDr/Cr + AD_Table_ID + Record_ID
  this.ledgers = function () {
    var self = this; return q("SELECT DISTINCT lower(t.tablename) AS t FROM ad_table t WHERE t.isview='N' AND t.isactive='Y' AND lower(t.tablename) NOT LIKE 't\\_%' ESCAPE '\\' AND EXISTS (SELECT 1 FROM ad_column c WHERE c.ad_table_id=t.ad_table_id AND lower(c.columnname)='amtacctdr') AND EXISTS (SELECT 1 FROM ad_column c WHERE c.ad_table_id=t.ad_table_id AND lower(c.columnname)='record_id') ORDER BY 1")
      .map(function (r) { return r.t; }).filter(function (t) { return self.phys(t) && self.hasCols(t, ['amtacctdr', 'amtacctcr', 'ad_table_id', 'record_id']); });
  };
}
function dict(src) { return src.__dict || (src.__dict = new Dict(src)); }
function count(D, t, where) { return D.q('SELECT COUNT(*) AS n FROM ' + id_(t) + (where ? ' WHERE ' + where : ''))[0].n; }
var CAP = 200;   // findings kept per check (the count is exact; the list is capped)
function F(list, f) { if (list.length < CAP) list.push(f); }
var DONE = "('CO','CL','RE','VO')";

var CHECKS = [];
function def(c) { CHECKS.push(c); return c; }

// ── 1 DOC-TOTALS: header TotalLines = sum of its lines' LineNetAmt (MOrderLine/MInvoiceLine.updateHeaderTax) ──
def({ id: 'DOC-TOTALS', severity: 'error', statement: "A document's TotalLines equals the sum of its lines' LineNetAmt.", fix: 'Open the document and re-save a line (the model recomputes the header), or Void and re-enter if it is Completed. Never edit the total.',
  legacy: 'org.adempiere.base/src/org/compiere/model/MOrderLine.java updateHeaderTax -> TaxCalculator.updateHeaderTax (TotalLines = SUM(LineNetAmt))',
  run: function (src) {
    var D = dict(src), judged = 0, fs = [];
    D.docTables().forEach(function (h) {
      if (!D.hasCols(h.t, ['totallines'])) return;
      D.children(h).forEach(function (c) { if (!D.hasCols(c, ['linenetamt'])) return;
        judged += count(D, h.t);
        D.q('SELECT h.' + h.key + ' AS id, h.totallines AS hdr, COALESCE((SELECT SUM(l.linenetamt) FROM ' + c + ' l WHERE l.' + h.key + '=h.' + h.key + '),0) AS lines FROM ' + h.t + ' h WHERE ABS(COALESCE(h.totallines,0) - COALESCE((SELECT SUM(l.linenetamt) FROM ' + c + ' l WHERE l.' + h.key + '=h.' + h.key + '),0)) > 0.005')
          .forEach(function (r) { F(fs, { target: { table: h.t, key: r.id, col: 'totallines' }, detail: 'TotalLines ' + r.hdr + ' but its ' + c + ' lines sum to ' + r.lines }); fs.n = (fs.n || 0) + 1; });
      }); });
    return { judged: judged, findings: fs };
  } });

// ── 2 DOC-GRAND: GrandTotal = TotalLines + sum of its tax rows (not tax-included) ──
def({ id: 'DOC-GRAND', severity: 'error', statement: "A document's GrandTotal equals TotalLines plus its tax rows (documents with IsTaxIncluded=Y are not judged).", fix: 'Re-save a line to recompute the header tax rows; for a Completed document Void and re-enter.',
  legacy: 'org.adempiere.base/src/org/compiere/model/MInvoiceLine.java:1053 updateHeaderTax -> calculator.updateHeaderTax',
  run: function (src) {
    var D = dict(src), judged = 0, fs = [];
    D.docTables().forEach(function (h) {
      if (!D.hasCols(h.t, ['totallines', 'grandtotal'])) return;
      var inc = D.hasCols(h.t, ['istaxincluded']) ? " AND COALESCE(h.istaxincluded,'N')<>'Y'" : '';
      D.children(h).forEach(function (c) { if (!D.hasCols(c, ['taxamt', 'taxbaseamt'])) return;   // the tax rows (C_InvoiceTax/C_OrderTax shape), not a line that also has a TaxAmt
        judged += count(D, h.t, "1=1" + inc.replace(/h\./g, ''));
        D.q('SELECT h.' + h.key + ' AS id, h.grandtotal AS g, h.totallines AS tl, COALESCE((SELECT SUM(x.taxamt) FROM ' + c + ' x WHERE x.' + h.key + '=h.' + h.key + '),0) AS tx FROM ' + h.t + ' h WHERE 1=1' + inc + ' AND ABS(COALESCE(h.grandtotal,0) - COALESCE(h.totallines,0) - COALESCE((SELECT SUM(x.taxamt) FROM ' + c + ' x WHERE x.' + h.key + '=h.' + h.key + '),0)) > 0.005')
          .forEach(function (r) { F(fs, { target: { table: h.t, key: r.id, col: 'grandtotal' }, detail: 'GrandTotal ' + r.g + ' <> TotalLines ' + r.tl + ' + tax ' + r.tx }); fs.n = (fs.n || 0) + 1; });
      }); });
    return { judged: judged, findings: fs };
  } });

// ── 3 LINE-ORPHAN: a row whose IsParent column points at a parent row that is not there ──
def({ id: 'LINE-ORPHAN', severity: 'error', statement: 'Every child row (a column the dictionary marks IsParent) points at a parent row that exists.', fix: 'Delete the orphan through its own window (a recorded delete op) or restore the parent through the ERP; never a raw DELETE.',
  legacy: 'dictionary: AD_Column.IsParent (the parent link of a tab); legacy enforces it with a foreign key (psql: pg_constraint on the table)',
  run: function (src) {
    var D = dict(src), judged = 0, fs = [], pairs = D.q("SELECT DISTINCT lower(t.tablename) AS t, lower(c.columnname) AS c FROM ad_column c JOIN ad_table t ON t.ad_table_id=c.ad_table_id WHERE c.isparent='Y' AND c.isactive='Y' AND t.isview='N' AND t.isactive='Y' AND t.accesslevel IN ('1','2','3','7') AND lower(t.tablename) NOT LIKE 'ad\\_%' ESCAPE '\\' ORDER BY 1,2");   // business data (Client/Org access levels); the dictionary's own tables (System-only) are not 'books'
    pairs.forEach(function (p) {
      if (!D.phys(p.t) || !D.hasCols(p.t, [p.c])) return;
      var parent = D.q("SELECT DISTINCT lower(t.tablename) AS t FROM ad_column c JOIN ad_table t ON t.ad_table_id=c.ad_table_id WHERE c.iskey='Y' AND lower(c.columnname)=? AND t.isview='N' AND lower(t.tablename)<>?", [p.c, p.t]).map(function (r) { return r.t; }).filter(function (t) { return D.phys(t) && D.hasCols(t, [p.c]); });
      if (parent.length !== 1) return;   // the parent is not unambiguous (or not a physical table): not judged
      var pk = D.keyOf(p.t), sel = pk && D.hasCols(p.t, [pk]) ? 'c.' + pk : 'c.rowid';
      judged += count(D, p.t);
      D.q('SELECT ' + sel + ' AS id, c.' + p.c + ' AS fk FROM ' + p.t + ' c WHERE c.' + p.c + ' IS NOT NULL AND c.' + p.c + '<>0 AND NOT EXISTS (SELECT 1 FROM ' + parent[0] + ' x WHERE x.' + p.c + '=c.' + p.c + ')')
        .forEach(function (r) { F(fs, { target: { table: p.t, key: r.id, col: p.c }, detail: p.t + ' row ' + r.id + ' points at ' + parent[0] + ' ' + r.fk + ', which is not there' }); fs.n = (fs.n || 0) + 1; });
    });
    return { judged: judged, findings: fs };
  } });

// ── 4 FACT-BALANCE: per document, schema and posting type, accounted Dr = accounted Cr ──
def({ id: 'FACT-BALANCE', severity: 'error', statement: 'For every posted document (per accounting schema and posting type) accounted debits equal accounted credits.', fix: 'Reset Accounting (AD_Process 176 Fact_Acct_Reset) for that document, then post it again through the accounting processor.',
  legacy: 'org.adempiere.base/src/org/compiere/acct/Fact.java:506 isAcctBalanced (per Fact: one document, one schema, one posting type); Doc.java:868',
  run: function (src) {
    var D = dict(src), judged = 0, fs = [];
    D.ledgers().forEach(function (t) {
      var cs = D.hasCols(t, ['c_acctschema_id', 'postingtype']);
      var grp = 'ad_table_id, record_id' + (cs ? ', c_acctschema_id, postingtype' : '');
      judged += D.q('SELECT COUNT(*) AS n FROM (SELECT 1 FROM ' + t + ' GROUP BY ' + grp + ')')[0].n;
      D.q('SELECT ad_table_id AS tid, record_id AS rid, SUM(amtacctdr) AS dr, SUM(amtacctcr) AS cr FROM ' + t + ' GROUP BY ' + grp + ' HAVING ABS(SUM(amtacctdr)-SUM(amtacctcr)) > 0.005')
        .forEach(function (r) { var tn = D.q('SELECT tablename AS n FROM ad_table WHERE ad_table_id=?', [r.tid])[0]; F(fs, { target: { table: tn ? String(tn.n).toLowerCase() : 'ad_table#' + r.tid, key: r.rid, col: null }, detail: 'accounted Dr ' + r.dr + ' <> Cr ' + r.cr }); fs.n = (fs.n || 0) + 1; });
    });
    return { judged: judged, findings: fs };
  } });

// ── 5 POSTED-VS-FACT: Posted='Y' iff the ledger holds rows for the document ──
def({ id: 'POSTED-VS-FACT', severity: 'error', statement: "A completed document is marked Posted exactly when the ledger holds accounting rows for it.", fix: 'Reset Accounting (AD_Process 176) for the document clears the flag and the rows together; post again through the accounting processor.',
  legacy: 'org.compiere.process.FactAcctReset (AD_Process 176): deletes Fact_Acct and sets Posted=N; Doc.post sets Posted=Y with the facts (Doc.java postLogic)',
  run: function (src) {
    var D = dict(src), judged = 0, fs = [], L = D.ledgers()[0]; if (!L) return { unavailable: 'no ledger table in the dictionary' };
    D.docTables().forEach(function (h) {
      if (!D.hasCols(h.t, ['posted'])) return;
      judged += count(D, h.t, 'posted IS NOT NULL');
      var posts = D.q('SELECT 1 AS x FROM ' + L + ' WHERE ad_table_id=? LIMIT 1', [h.id]).length > 0;   // a table whose documents never reach the ledger (legacy: orders post no Fact_Acct yet carry Posted=Y - psql: 313 c_order rows) is not judged for 'Posted but no rows'
      if (posts) D.q("SELECT h." + h.key + " AS id FROM " + h.t + " h WHERE h.posted='Y' AND h.docstatus IN ('CO','CL') AND NOT EXISTS (SELECT 1 FROM " + L + " f WHERE f.ad_table_id=? AND f.record_id=h." + h.key + ")", [h.id])   // a REVERSED allocation keeps Posted=Y with its rows deleted (MAllocationHdr.java:915-922), so only completed/closed documents are judged for 'Posted but no rows'
        .forEach(function (r) { F(fs, { target: { table: h.t, key: r.id, col: 'posted' }, detail: 'Posted=Y but the ledger holds no rows for it' }); fs.n = (fs.n || 0) + 1; });
      D.q("SELECT h." + h.key + " AS id FROM " + h.t + " h WHERE COALESCE(h.posted,'N')<>'Y' AND EXISTS (SELECT 1 FROM " + L + " f WHERE f.ad_table_id=? AND f.record_id=h." + h.key + ")", [h.id])
        .forEach(function (r) { F(fs, { target: { table: h.t, key: r.id, col: 'posted' }, detail: 'the ledger holds rows for it but Posted is not Y' }); fs.n = (fs.n || 0) + 1; });
    });
    return { judged: judged, findings: fs };
  } });

// ── 6 DOC-STATUS-PROCESSED: a finished status is Processed, an open one is not ──
def({ id: 'DOC-STATUS-PROCESSED', severity: 'error', statement: 'A document in status CO/CL/RE/VO is Processed=Y; a Drafted/In-Progress one is Processed=N.', fix: 'Run the document action again from its window (Complete / Re-Activate); never set the flag by hand.',
  legacy: 'org.compiere.process.DocumentEngine.java processIt (the status change and setProcessed travel together)',
  run: function (src) {
    var D = dict(src), judged = 0, fs = [];
    D.docTables().forEach(function (h) {
      if (!D.hasCols(h.t, ['processed'])) return; judged += count(D, h.t);
      D.q("SELECT " + h.key + " AS id, docstatus AS s, processed AS p FROM " + h.t + " WHERE (docstatus IN " + DONE + " AND COALESCE(processed,'N')<>'Y') OR (docstatus IN ('DR','IP') AND processed='Y')")
        .forEach(function (r) { F(fs, { target: { table: h.t, key: r.id, col: 'processed' }, detail: 'DocStatus ' + r.s + ' with Processed=' + r.p }); fs.n = (fs.n || 0) + 1; });
    });
    return { judged: judged, findings: fs };
  } });

// ── 7 DOC-STUCK: In Progress for longer than N days (as of a date the caller gives) ──
def({ id: 'DOC-STUCK', severity: 'warning', statement: 'No document stays In Progress (IP) longer than N days; the page says if all its lines are already done.', fix: 'Complete or Void it from its window (the document action), as the owner decides.',
  legacy: 'DocStatus IP = In Progress (DocAction list of the document type); legacy window Unprocessed Documents (RV_Unprocessed, Home "Unprocessed Documents")',
  run: function (src, opts) {
    if (!opts || !opts.asOf) return { unavailable: 'no as-of date given (the doctor never reads the wall clock)' };
    var D = dict(src), judged = 0, fs = [], N = (opts.stuckDays || 30);
    D.docTables().forEach(function (h) {
      if (!D.hasCols(h.t, ['updated'])) return; judged += count(D, h.t, "docstatus='IP'");
      D.q("SELECT " + h.key + " AS id, updated AS u FROM " + h.t + " WHERE docstatus='IP' AND date(substr(updated,1,10)) < date(?, ?)", [opts.asOf, '-' + N + ' days'])
        .forEach(function (r) { var done = ''; D.children(h).forEach(function (c) { if (D.hasCols(c, ['qtyordered', 'qtydelivered', 'qtyinvoiced'])) { var open = D.q('SELECT COUNT(*) AS n FROM ' + c + ' WHERE ' + h.key + '=? AND (COALESCE(qtydelivered,0)<qtyordered OR COALESCE(qtyinvoiced,0)<qtyordered)', [r.id])[0].n; done = open === 0 ? ' - all its lines are delivered and invoiced' : ' - ' + open + ' line(s) still open'; } });
          F(fs, { target: { table: h.t, key: r.id, col: 'docstatus' }, detail: 'In Progress since ' + r.u + done }); fs.n = (fs.n || 0) + 1; });
    });
    return { judged: judged, findings: fs };
  } });

// ── 8 SEQ-DOCNO: the document-number sequence is ahead of the highest number used ──
def({ id: 'SEQ-DOCNO', severity: 'error', statement: "A document type's number sequence is ahead of the highest DocumentNo already used with its prefix/suffix.", fix: 'Sequence Check (AD_Process 258) for ID sequences; for document numbers set the sequence Next Number in the Document Sequence window (a recorded update op).',
  legacy: 'org.compiere.model.MSequence.java validateTableIDValue (CurrentNext vs MAX(<table>_ID); the SELECT MAX is at 1049 and 1066); the DocumentNo twin of that rule; unique index c_invoice_documentno_target in psql',
  run: function (src) {
    var D = dict(src), judged = 0, fs = [];
    if (!D.phys('ad_sequence')) return { unavailable: 'no ad_sequence table' };
    D.docTables().forEach(function (h) {
      if (!D.hasCols(h.t, ['documentno'])) return;
      var dtc = D.hasCols(h.t, ['c_doctypetarget_id']) ? 'c_doctypetarget_id' : (D.hasCols(h.t, ['c_doctype_id']) ? 'c_doctype_id' : null), tn = D.q('SELECT tablename AS n FROM ad_table WHERE ad_table_id=?', [h.id])[0].n;
      var rows = D.q('SELECT documentno AS d, ' + (dtc ? dtc : 'NULL') + ' AS dt, ' + h.key + ' AS id FROM ' + h.t + ' WHERE documentno IS NOT NULL');
      var seqOf = {}, best = {};
      rows.forEach(function (r) {
        var sk = 'dt' + r.dt; if (!(sk in seqOf)) { var s = null;
          if (r.dt != null) { s = D.q("SELECT s.ad_sequence_id AS id, s.prefix AS p, s.suffix AS x, s.currentnext AS n, s.name AS nm FROM c_doctype d JOIN ad_sequence s ON s.ad_sequence_id=d.docnosequence_id WHERE d.c_doctype_id=? AND d.isdocnocontrolled='Y' AND s.isactive='Y'", [r.dt])[0] || null; }
          if (!s) s = D.q("SELECT s.ad_sequence_id AS id, s.prefix AS p, s.suffix AS x, s.currentnext AS n, s.name AS nm FROM ad_sequence s WHERE s.isactive='Y' AND s.istableid='N' AND s.name=? ORDER BY s.ad_client_id DESC LIMIT 1", ['DocumentNo_' + tn])[0] || null;
          seqOf[sk] = s; }
        var s2 = seqOf[sk]; if (!s2) return;
        var d = String(r.d), p = s2.p || '', x = s2.x || '';
        if (p && d.indexOf(p) !== 0) return; if (x && d.slice(-x.length) !== x) return;
        var mid = d.slice(p.length, x ? d.length - x.length : d.length); if (!/^\d+$/.test(mid)) return;
        var n = Number(mid); judged++; var b = best[s2.id]; if (!b || n > b.n) best[s2.id] = { n: n, id: r.id, s: s2, table: h.t };
      });
      Object.keys(best).forEach(function (k) { var b = best[k]; if (Number(b.s.n) <= b.n) { F(fs, { target: { table: h.t, key: b.id, col: 'documentno' }, detail: 'sequence "' + b.s.nm + '" Next=' + b.s.n + ' but ' + h.t + ' already uses number ' + b.n + ' (the next document would collide)' }); fs.n = (fs.n || 0) + 1; } });
    });
    return { judged: judged, findings: fs };
  } });

// ── 9 DUP-DOCNO: one document number twice for the same client and document type ──
def({ id: 'DUP-DOCNO', severity: 'error', statement: 'No two documents of the same client and document type carry the same DocumentNo.', fix: 'Renumber through the document window (a recorded update) or Void the duplicate; never a raw UPDATE.',
  legacy: 'psql: unique index c_invoice_documentno_target (AD_Client_ID, C_DocType_ID, DocumentNo, ...) on the document tables',
  run: function (src) {
    var D = dict(src), judged = 0, fs = [];
    D.docTables().forEach(function (h) {
      if (!D.hasCols(h.t, ['documentno', 'ad_client_id'])) return; var dtc = D.hasCols(h.t, ['c_doctypetarget_id']) ? 'c_doctypetarget_id' : (D.hasCols(h.t, ['c_doctype_id']) ? 'c_doctype_id' : null); if (!dtc) return;
      judged += count(D, h.t, 'documentno IS NOT NULL');
      D.q('SELECT ad_client_id AS c, ' + dtc + ' AS dt, documentno AS d, COUNT(*) AS n, MIN(' + h.key + ') AS id FROM ' + h.t + ' WHERE documentno IS NOT NULL GROUP BY 1,2,3 HAVING COUNT(*)>1')
        .forEach(function (r) { F(fs, { target: { table: h.t, key: r.id, col: 'documentno' }, detail: 'DocumentNo ' + r.d + ' used ' + r.n + ' times (client ' + r.c + ', type ' + r.dt + ')' }); fs.n = (fs.n || 0) + 1; });
    });
    return { judged: judged, findings: fs };
  } });

// ── 10 PERIOD-CLOSED-UNPOSTED: finished, not posted, in a period closed for its document base type ──
def({ id: 'PERIOD-CLOSED-UNPOSTED', severity: 'error', statement: 'No completed document sits unposted in an accounting period that is closed for its document base type.', fix: 'Open the period (Open/Close Period, AD_Process 167) only if the owner decides, post the document, close again; or Reset Accounting and re-post. Never an update to the period or the flag.',
  legacy: 'org.compiere.model.MPeriod.java:704-760 isOpen (C_PeriodControl status per DocBaseType); iDempiere wiki NF11 "Disallow when unposted docs exist"; Openbravo issues 11460 / 5979',
  run: function (src) {
    var D = dict(src), judged = 0, fs = []; if (!D.phys('c_period') || !D.phys('c_periodcontrol') || !D.phys('c_doctype')) return { unavailable: 'no period tables' };
    D.docTables().forEach(function (h) {
      if (!D.hasCols(h.t, ['dateacct', 'posted', 'ad_client_id'])) return; var dtc = D.hasCols(h.t, ['c_doctypetarget_id']) ? 'c_doctypetarget_id' : (D.hasCols(h.t, ['c_doctype_id']) ? 'c_doctype_id' : null); if (!dtc) return;
      judged += count(D, h.t, "docstatus IN " + DONE);
      D.q("SELECT h." + h.key + " AS id, h.dateacct AS d, p.name AS pn, pc.periodstatus AS ps FROM " + h.t + " h JOIN c_doctype dt ON dt.c_doctype_id=h." + dtc + " JOIN c_period p ON p.ad_client_id=h.ad_client_id AND date(substr(h.dateacct,1,10)) BETWEEN date(substr(p.startdate,1,10)) AND date(substr(p.enddate,1,10)) AND p.isactive='Y' AND p.periodtype='S' JOIN c_periodcontrol pc ON pc.c_period_id=p.c_period_id AND pc.docbasetype=dt.docbasetype WHERE h.docstatus IN " + DONE + " AND COALESCE(h.posted,'N')<>'Y' AND pc.periodstatus IN ('C','P')")
        .forEach(function (r) { F(fs, { target: { table: h.t, key: r.id, col: 'posted' }, detail: 'completed, not posted, DateAcct ' + String(r.d).slice(0, 10) + ' falls in period "' + r.pn + '" (status ' + r.ps + ')' }); fs.n = (fs.n || 0) + 1; });
    });
    return { judged: judged, findings: fs };
  } });

// ── 11 DUP-TAXID: two partners of one client with the same tax id ──
def({ id: 'DUP-TAXID', severity: 'warning', statement: 'No two records of one client share a (non-empty) TaxID.', fix: 'Merge them with the ERP\'s own Business Partner merge / deactivate the duplicate in its window (recorded ops); never a raw DELETE.',
  legacy: 'legacy has no unique rule on TaxID (psql: pg_indexes c_bpartner holds (AD_Client_ID, Value)); this is the owner-listed common mistake',
  run: function (src) {
    var D = dict(src), judged = 0, fs = [];
    D.q("SELECT DISTINCT lower(t.tablename) AS t FROM ad_table t JOIN ad_column c ON c.ad_table_id=t.ad_table_id WHERE t.isview='N' AND t.isactive='Y' AND lower(c.columnname)='taxid' ORDER BY 1").map(function (r) { return r.t; })
      .filter(function (t) { return D.phys(t) && D.hasCols(t, ['taxid', 'ad_client_id']) && D.keyOf(t); }).forEach(function (t) {
        judged += count(D, t, "taxid IS NOT NULL AND TRIM(taxid)<>''"); var k = D.keyOf(t);
        D.q('SELECT ad_client_id AS c, LOWER(TRIM(taxid)) AS tx, COUNT(*) AS n, MIN(' + k + ') AS id FROM ' + t + " WHERE taxid IS NOT NULL AND TRIM(taxid)<>'' AND isactive='Y' GROUP BY 1,2 HAVING COUNT(*)>1")
          .forEach(function (r) { F(fs, { target: { table: t, key: r.id, col: 'taxid' }, detail: 'TaxID ' + r.tx + ' on ' + r.n + ' active records (client ' + r.c + ')' }); fs.n = (fs.n || 0) + 1; });
      });
    return { judged: judged, findings: fs };
  } });

// ── 12 IMPORT-ERROR: an import staging row that failed ──
def({ id: 'IMPORT-ERROR', severity: 'warning', statement: 'No import staging row (I_*) is left not-imported with an error message.', fix: 'Correct the row in its Import window and run its import process again (e.g. Import Invoice, AD_Process 207), or delete it with the process\'s own Delete Old Imported option.',
  legacy: 'ImportInvoice.java (and every I_* importer): I_IsImported=N + I_ErrorMsg',
  run: function (src) {
    var D = dict(src), judged = 0, fs = [];
    D.q("SELECT DISTINCT lower(t.tablename) AS t FROM ad_table t WHERE t.isview='N' AND t.isactive='Y' AND EXISTS (SELECT 1 FROM ad_column c WHERE c.ad_table_id=t.ad_table_id AND lower(c.columnname)='i_isimported') AND EXISTS (SELECT 1 FROM ad_column c WHERE c.ad_table_id=t.ad_table_id AND lower(c.columnname)='i_errormsg') ORDER BY 1").map(function (r) { return r.t; })
      .filter(function (t) { return D.phys(t) && D.hasCols(t, ['i_isimported', 'i_errormsg']) && D.keyOf(t); }).forEach(function (t) {
        var k = D.keyOf(t); judged += count(D, t, "i_isimported<>'Y'");
        D.q('SELECT ' + k + " AS id, i_errormsg AS m FROM " + t + " WHERE i_isimported<>'Y' AND i_errormsg IS NOT NULL AND TRIM(i_errormsg)<>''")
          .forEach(function (r) { F(fs, { target: { table: t, key: r.id, col: 'i_errormsg' }, detail: String(r.m).slice(0, 120) }); fs.n = (fs.n || 0) + 1; });
      });
    return { judged: judged, findings: fs };
  } });

// ── 13 STORAGE-VS-MOVEMENTS: since the op-log began, stock moved only by recorded movements ──
def({ id: 'STORAGE-VS-MOVEMENTS', severity: 'error', statement: 'Since the log began, every change of on-hand quantity per product/locator equals the sum of its recorded stock movements.', fix: 'A stock difference is corrected by a Physical Inventory document (its own doc action), never an update to the storage row.',
  legacy: 'org.compiere.model.MStorageOnHand / MTransaction: every storage change writes an M_Transaction (MInOut/MMovement/MInventory completeIt)',
  run: function (src) {
    if (!src.origin) return { unavailable: 'needs the op-log (the books as they stood before it)' };
    var now = src, o = src.origin, fs = [], judged = 0;
    var qty = function (s) { var m = {}; s.query('SELECT m_product_id AS p, m_locator_id AS l, COALESCE(m_attributesetinstance_id,0) AS a, SUM(qtyonhand) AS q FROM m_storageonhand GROUP BY 1,2,3').forEach(function (r) { m[r.p + '|' + r.l + '|' + r.a] = Number(r.q); }); return m; };
    var tr = {}; now.query('SELECT m_product_id AS p, m_locator_id AS l, COALESCE(m_attributesetinstance_id,0) AS a, SUM(movementqty) AS q FROM m_transaction GROUP BY 1,2,3').forEach(function (r) { tr[r.p + '|' + r.l + '|' + r.a] = Number(r.q); });
    var tr0 = {}; o.query('SELECT m_product_id AS p, m_locator_id AS l, COALESCE(m_attributesetinstance_id,0) AS a, SUM(movementqty) AS q FROM m_transaction GROUP BY 1,2,3').forEach(function (r) { tr0[r.p + '|' + r.l + '|' + r.a] = Number(r.q); });
    var a1 = qty(now), a0 = qty(o), keys = {}; [a1, a0, tr, tr0].forEach(function (m) { Object.keys(m).forEach(function (k) { keys[k] = 1; }); });
    Object.keys(keys).forEach(function (k) { var dq = (a1[k] || 0) - (a0[k] || 0), dm = (tr[k] || 0) - (tr0[k] || 0); if (dq === 0 && dm === 0) return; judged++;
      if (Math.abs(dq - dm) > 0.0001) { var p = k.split('|'); F(fs, { target: { table: 'm_storageonhand', key: k, col: 'qtyonhand' }, detail: 'on-hand changed by ' + dq + ' but its movements sum to ' + dm + ' (product ' + p[0] + ', locator ' + p[1] + ')' }); fs.n = (fs.n || 0) + 1; } });
    return { judged: judged, findings: fs };
  } });

// ── 14 PAID-VS-ALLOC: IsPaid = (open amount is zero) by allocations ──
def({ id: 'PAID-VS-ALLOC', severity: 'error', statement: "An invoice is marked paid exactly when its allocations cover its GrandTotal.", fix: 'Reset Allocation (AD_Process 303) and allocate again through the Payment Allocation window; never edit IsPaid.',
  legacy: 'org.adempiere.base/src/org/compiere/model/MInvoice.java testAllocation / getOpenAmt (IsPaid = open == 0)',
  run: function (src) {
    var D = dict(src), judged = 0, fs = [];
    D.docTables().forEach(function (h) {
      if (!D.hasCols(h.t, ['ispaid', 'grandtotal'])) return;
      var al = D.q("SELECT DISTINCT lower(t.tablename) AS t FROM ad_table t JOIN ad_column c ON c.ad_table_id=t.ad_table_id WHERE t.isview='N' AND lower(c.columnname)=? AND EXISTS (SELECT 1 FROM ad_column d WHERE d.ad_table_id=t.ad_table_id AND lower(d.columnname)='writeoffamt') ORDER BY 1", [h.key]).map(function (r) { return r.t; }).filter(function (t) { return D.phys(t) && D.hasCols(t, [h.key, 'amount', 'discountamt', 'writeoffamt']); })[0];
      if (!al) return;
      var hdr = D.q("SELECT DISTINCT lower(t.tablename) AS t, lower(c.columnname) AS k FROM ad_column c JOIN ad_table t ON t.ad_table_id=c.ad_table_id WHERE c.isparent='Y' AND lower(t.tablename)=? ", [al]).map(function (r) { return r; });   // the allocation line's own parent (header with a DocStatus)
      var hk = hdr.map(function (r) { return r.k; }).filter(function (k) { return D.docTables().some(function (d) { return d.key === k && d.t !== h.t; }); })[0];
      var ah = hk && D.docTables().filter(function (d) { return d.key === hk; })[0]; if (!ah) return;
      var sql = "FROM " + h.t + " h WHERE h.docstatus IN ('CO','CL') AND COALESCE(h.isactive,'Y')='Y'", open = "(h.grandtotal - COALESCE((SELECT SUM(l.amount+l.discountamt+l.writeoffamt) FROM " + al + " l JOIN " + ah.t + " a ON a." + hk + "=l." + hk + " WHERE l." + h.key + "=h." + h.key + " AND a.docstatus IN ('CO','CL')),0))";
      judged += D.q('SELECT COUNT(*) AS n ' + sql)[0].n;
      D.q("SELECT h." + h.key + " AS id, h.ispaid AS p, " + open + " AS o " + sql + " AND ((h.ispaid='Y' AND ABS" + open + ">0.005) OR (COALESCE(h.ispaid,'N')<>'Y' AND ABS" + open + "<=0.005 AND h.grandtotal<>0))")
        .forEach(function (r) { F(fs, { target: { table: h.t, key: r.id, col: 'ispaid' }, detail: 'IsPaid=' + r.p + ' but the open amount by allocations is ' + r.o }); fs.n = (fs.n || 0) + 1; });
    });
    return { judged: judged, findings: fs };
  } });

// ── 15 DOC-NO-LINES: a completed document with a line table and no lines ──
def({ id: 'DOC-NO-LINES', severity: 'warning', statement: 'A completed document whose type has lines has at least one line.', fix: 'Void it from its window (document action).',
  legacy: 'MOrder.java:1567 / MInvoice prepareIt: "@NoLines@" refuses Complete when there are no lines',
  run: function (src) {
    var D = dict(src), judged = 0, fs = [];
    D.docTables().forEach(function (h) {
      var ch = D.children(h).filter(function (c) { return D.hasCols(c, ['line']) || D.hasCols(c, ['linenetamt']); }); if (!ch.length) return;
      judged += count(D, h.t, "docstatus IN ('CO','CL')");
      D.q("SELECT h." + h.key + " AS id FROM " + h.t + " h WHERE h.docstatus IN ('CO','CL') AND " + ch.map(function (c) { return 'NOT EXISTS (SELECT 1 FROM ' + c + ' l WHERE l.' + h.key + '=h.' + h.key + ')'; }).join(' AND '))
        .forEach(function (r) { F(fs, { target: { table: h.t, key: r.id, col: 'docstatus' }, detail: 'Completed with no lines' }); fs.n = (fs.n || 0) + 1; });
    });
    return { judged: judged, findings: fs };
  } });

// the clock is used ONLY to time a run (ms in the answer); node has process.hrtime, the page has performance.now (measured 2026-12-03: the only node-only call in this file, §D10.4 S2)
var NOW = (typeof performance !== 'undefined' && performance.now) ? function () { return performance.now(); } : function () { return Number(process.hrtime.bigint()) / 1e6; };
// the runner: { id, verdict, judged, found (exact count), findings (capped) } per check; `unavailable` checks are listed as skipped with the reason
function run(src, opts) {
  opts = opts || {}; var out = { ran: [], skipped: [], ms: 0 }, t0 = NOW(); src.__dict = null;
  CHECKS.forEach(function (c) {
    if (opts.only && opts.only.indexOf(c.id) < 0) return;
    if (opts.skip && opts.skip.indexOf(c.id) >= 0) { out.skipped.push({ id: c.id, why: 'skipped by the caller' }); return; }
    var t1 = NOW(), r; try { r = c.run(src, opts); } catch (e) { r = { crashed: e.message, judged: 0, findings: [] }; }
    if (r.unavailable) { out.skipped.push({ id: c.id, why: r.unavailable }); return; }
    var found = r.findings.n || r.findings.length;
    out.ran.push({ id: c.id, statement: c.statement, severity: c.severity, fix: c.fix, legacy: c.legacy, verdict: r.crashed ? 'CRASHED' : !r.judged ? 'INCONCLUSIVE' : found ? 'FOUND' : 'CLEAN', judged: r.judged, found: found, findings: r.findings, crashed: r.crashed || null, ms: (NOW() - t1) });
  });
  out.ms = (NOW() - t0); return out;
}
module.exports = { run: run, CHECKS: CHECKS, Dict: Dict };
