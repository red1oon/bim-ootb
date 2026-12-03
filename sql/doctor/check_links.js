// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — SQL DOCTOR §D10 S1 (bim-compiler prompts/SQL_DOCTOR.md §D10.4). READ THE LOG after every run; the exit code is not the evidence.
// check_links.js - where each check's rule comes from, as DATA the editor can jump to. READ-ONLY, no I/O except resolve(), which only READS the legacy source tree.
//   A legacy JAVA source is {file, symbol}: the symbol is the anchor, the line is FOUND by searching the file (a hand-kept line number rots; §D10.7 measured two wrong ones).
//   Anything that is not Java source (a psql index, a dictionary column, a wiki page, a tracker issue) is a NOTE and is never turned into a link.
//   fix = the ERP's own process/window the repair goes through (spec only; the doctor never writes).
//   Kept OUT of checks.js so that file stays free of require() for the in-page loader (§D10.4 S2 measures that); attach(CHECKS) joins them by id.
'use strict';
var M = 'org.adempiere.base/src/org/compiere/model/', A = 'org.adempiere.base/src/org/compiere/acct/', PR = 'org.adempiere.base.process/src/org/compiere/process/', EP = 'org.adempiere.base/src/org/compiere/process/';
var LINKS = {
  'DOC-TOTALS': { legacy: [{ file: M + 'MOrderLine.java', symbol: 'public boolean updateHeaderTax' }, { file: M + 'MInvoiceLine.java', symbol: 'public boolean updateHeaderTax' }], notes: [], fix: { how: 're-save a line in its window; Void and re-enter if Completed' } },
  'DOC-GRAND': { legacy: [{ file: M + 'MInvoiceLine.java', symbol: 'public boolean updateHeaderTax' }], notes: [], fix: { how: 're-save a line in its window; Void and re-enter if Completed' } },
  'LINE-ORPHAN': { legacy: [], notes: ['dictionary AD_Column.IsParent; legacy enforces it with a foreign key (psql pg_constraint)'], fix: { how: 'delete the orphan in its own window or restore the parent' } },
  'FACT-BALANCE': { legacy: [{ file: A + 'Fact.java', symbol: 'public boolean isAcctBalanced' }, { file: A + 'Doc.java', symbol: 'fact.isAcctBalanced()' }], notes: [], fix: { process: 'Reset Accounting', id: 176 } },
  'POSTED-VS-FACT': { legacy: [{ file: PR + 'FactAcctReset.java', symbol: 'public class FactAcctReset' }, { file: A + 'Doc.java', symbol: 'private final String postLogic' }], notes: [], fix: { process: 'Reset Accounting', id: 176 } },
  'DOC-STATUS-PROCESSED': { legacy: [{ file: EP + 'DocumentEngine.java', symbol: 'public boolean processIt (String processAction, String docAction)' }], notes: [], fix: { how: 'run the document action again from its window' } },
  'DOC-STUCK': { legacy: [], notes: ['DocStatus IP (DocAction list of the document type); legacy window Unprocessed Documents (RV_Unprocessed)'], fix: { how: 'Complete or Void from its window' } },
  'SEQ-DOCNO': { legacy: [{ file: M + 'MSequence.java', symbol: 'public String validateTableIDValue' }], notes: ['psql unique index c_invoice_documentno_target (the DocumentNo twin)'], fix: { process: 'Sequence Check', id: 258 } },
  'DUP-DOCNO': { legacy: [], notes: ['psql unique index c_invoice_documentno_target (AD_Client_ID, C_DocType_ID, DocumentNo)'], fix: { how: 'renumber in the window or Void the duplicate' } },
  'PERIOD-CLOSED-UNPOSTED': { legacy: [{ file: M + 'MPeriod.java', symbol: 'public boolean isOpen (String DocBaseType, Timestamp dateAcct)' }], notes: ['iDempiere wiki NF11, IDEMPIERE-5576', 'Openbravo issues 11460 and 5979 (not 28952, SQL_DOCTOR.md §D0b)'], fix: { process: 'Open/Close Period', id: 167 } },
  'DUP-TAXID': { legacy: [], notes: ['legacy has no unique rule on TaxID (psql c_bpartner is unique on client + value only): an owner-listed common mistake'], fix: { how: 'merge or deactivate in the Business Partner window' } },
  'IMPORT-ERROR': { legacy: [{ file: PR + 'ImportInvoice.java', symbol: "SET I_IsImported='E', I_ErrorMsg" }], notes: ['every I_* importer sets I_IsImported + I_ErrorMsg'], fix: { process: 'Import Invoice', id: 207 } },
  'STORAGE-VS-MOVEMENTS': { legacy: [{ file: M + 'MStorageOnHand.java', symbol: 'public class MStorageOnHand' }, { file: M + 'MTransaction.java', symbol: 'public class MTransaction' }], notes: [], fix: { how: 'a Physical Inventory document' } },
  'PAID-VS-ALLOC': { legacy: [{ file: M + 'MInvoice.java', symbol: 'public boolean testAllocation()' }, { file: M + 'MInvoice.java', symbol: 'public BigDecimal getOpenAmt ()' }], notes: [], fix: { process: 'Reset Allocation', id: 303 } },
  'DOC-NO-LINES': { legacy: [{ file: M + 'MOrder.java', symbol: '@NoLines@' }], notes: [], fix: { how: 'Void in its window' } }
};
// resolve(link, root) -> { ok, line, why }: the 1-based line of the first line containing the symbol, or the reason it cannot be found. Reads only.
function resolve(link, root) {
  var fs = require('fs'), p = require('path').join(root, link.file), txt;
  try { txt = fs.readFileSync(p, 'utf8'); } catch (e) { return { ok: false, why: 'file-missing' }; }
  var ls = txt.split('\n');
  for (var i = 0; i < ls.length; i++) if (ls[i].indexOf(link.symbol) >= 0) return { ok: true, line: i + 1 };
  return { ok: false, why: 'symbol-not-found' };
}
// attach(CHECKS[, links]): each check gains .links (the same object, not a copy); returns the ids that have none (a gap is said, never filled).
function attach(CHECKS, links) { links = links || LINKS; var miss = []; CHECKS.forEach(function (c) { if (links[c.id]) c.links = links[c.id]; else miss.push(c.id); }); return miss; }
// ownerSites(index, table, col) -> [{ kind, name, at }]: the ERP code that owns a TABLE (J2, SQL_DOCTOR.md §D10.13). THE hover lane's relation (devtools/hover/erp_hover.js sitesOf): a table's model / docaction /
//   validator registrations are the index entries of that kind whose key is the lower-case table name; a column's callouts are column-callout entries keyed '<table>|<column>'. Pure; reads only the index
//   (erp_index.json, written by node scripts/dev.js). [] means none registered (said by the caller, never guessed).
function ownerSites(index, table, col) {
  var t = String(table).toLowerCase(), c = col ? t + '|' + String(col).toLowerCase() : null, out = [];
  ((index && index.entries) || []).forEach(function (e) {
    if ((e.kind === 'model' || e.kind === 'docaction' || e.kind === 'validator') && e.key === t) out.push({ kind: e.kind, name: e.name, at: e.file + ':' + e.line });
    else if (c && e.kind === 'column-callout' && e.key === c) out.push({ kind: e.kind, name: e.name, at: e.file + ':' + e.line });
  });
  return out;
}
module.exports = { LINKS: LINKS, resolve: resolve, attach: attach, ownerSites: ownerSites };
