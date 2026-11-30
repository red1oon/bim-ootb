// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — einvoice_my.mjs: the e-Invoice Malaysia plugin SHELL (bim-compiler prompts/EINVOICE_MY.md §6 E1 SPEC; §1-§3 the shape, §4 the slices).
//   Witness: W-EINV-SHELL (erp/tests/witness_einv_shell.js). READ THE LOG: §EINV-SHELL lines; the exit code is not the evidence.
// WHAT IT IS (E1 only): the plugin's own record of the e-invoices it prepares, legacy-shaped (EINVOICE_MY §3): two tables LHDN_EInvoice (one row per e-invoice) and
//   LHDN_EInvoiceSource (one row per source document in it, UNIQUE on AD_Table_ID + Record_ID: a sale is in at most one e-invoice), shown by the generic AD engine through
//   the window "e-Invoice (Malaysia)" (tab e-Invoice, tab Sources). Everything is DICTIONARY DATA (manifest.dictionary, staged by the host at Start, refcounted, removed on
//   Stop) - AD-LAYER LAW, no host code names these tables. LAZY (§2.1 L1): Start stages the dictionary only; the tables are made on the first open of the window (need).
// THE DATA STAYS on Stop and on Remove (E1 SPEC): the dictionary goes, the record of what was filed with LHDN does not.
// NOT HERE (later slices, each lazy-loaded by this bundle when built): the month (E2), the writers (E3a/E3b), the return (E4), the QR (E5). No country decision in E1.
// Id band 9547001-9547999 (no seed row, no other bundle).
const NOW = '2026-11-30 00:00:00';
const STD = { ad_client_id: 0, ad_org_id: 0, isactive: 'Y', created: NOW, createdby: 100, updated: NOW, updatedby: 100, entitytype: 'U' };
const T_EINV = 9547001, T_SRC = 9547002, W_ID = 9547001, TAB_EINV = 9547001, TAB_SRC = 9547002, MENU_ID = 9547001, TREE = 10, MENU_PARENT = 166;   // 166 = Quote-to-Invoice (Sales)
const R_KIND = 9547001, R_STATUS = 9547002, LIST0 = 9547011, COL0 = 9547101, FLD0 = 9547301;
export const TABLES = ['LHDN_EInvoice', 'LHDN_EInvoiceSource'];

// the SDK's e-invoice types (sdk.myinvois.hasil.gov.my codes/e-invoice-types) and §3's states
export const DOC_KINDS = [['01', 'Invoice'], ['02', 'Credit Note'], ['03', 'Debit Note'], ['04', 'Refund Note'],
  ['11', 'Self-billed Invoice'], ['12', 'Self-billed Credit Note'], ['13', 'Self-billed Debit Note'], ['14', 'Self-billed Refund Note']];
export const STATUSES = [['PR', 'Prepared'], ['FI', 'Filed'], ['VA', 'Valid'], ['RJ', 'Rejected'], ['CA', 'Cancelled'], ['IV', 'Invalid']];

// ── the ONE column list: AD_Column rows AND the physical DDL come from it. [table, column, label, ref, refValue, length, flags]  flags: K key, P parent link, I identifier, G shown in the grid
const STDCOLS = (t) => [[t, t + '_ID', t === 'LHDN_EInvoice' ? 'e-Invoice' : 'e-Invoice Source', 13, null, 22, 'K'], [t, t + '_UU', 'Immutable Universally Unique Identifier', 10, null, 36, ''],
  [t, 'AD_Client_ID', 'Tenant', 19, null, 22, ''], [t, 'AD_Org_ID', 'Organization', 19, null, 22, 'G'], [t, 'IsActive', 'Active', 20, null, 1, ''],
  [t, 'Created', 'Created', 16, null, 7, ''], [t, 'CreatedBy', 'Created By', 18, 110, 22, ''], [t, 'Updated', 'Updated', 16, null, 7, ''], [t, 'UpdatedBy', 'Updated By', 18, 110, 22, '']];
export const COLS = STDCOLS('LHDN_EInvoice').concat([
  ['LHDN_EInvoice', 'DocumentNo', 'e-Invoice No', 10, null, 30, 'IG'],                  // the batch template's eInvoiceNumber (§0.6)
  ['LHDN_EInvoice', 'DocKind', 'e-Invoice Type', 17, R_KIND, 2, 'G'],
  ['LHDN_EInvoice', 'IsConsolidated', 'Consolidated', 20, null, 1, 'G'],
  ['LHDN_EInvoice', 'DateFrom', 'Date From', 15, null, 7, 'G'],
  ['LHDN_EInvoice', 'DateTo', 'Date To', 15, null, 7, 'G'],
  ['LHDN_EInvoice', 'BuyerTIN', 'Buyer TIN', 10, null, 20, 'G'],
  ['LHDN_EInvoice', 'C_Currency_ID', 'Currency', 19, null, 22, ''],
  ['LHDN_EInvoice', 'TotalLines', 'Total Lines', 12, null, 22, 'G'],
  ['LHDN_EInvoice', 'TaxTotal', 'Tax Total', 12, null, 22, 'G'],
  ['LHDN_EInvoice', 'GrandTotal', 'Grand Total', 12, null, 22, 'G'],
  ['LHDN_EInvoice', 'Status', 'Status', 17, R_STATUS, 2, 'G'],
  ['LHDN_EInvoice', 'BatchFile', 'Batch File', 10, null, 255, ''],
  ['LHDN_EInvoice', 'UUID', 'LHDN UUID', 10, null, 60, 'G'],
  ['LHDN_EInvoice', 'LongId', 'LHDN Long Id', 10, null, 120, ''],
  ['LHDN_EInvoice', 'DateValidated', 'Date Validated', 16, null, 7, 'G'],
  ['LHDN_EInvoice', 'CancelUntil', 'Cancel / Reject Until', 16, null, 7, ''],
  ['LHDN_EInvoice', 'ValidationURL', 'Validation Link', 40, null, 255, ''],
  ['LHDN_EInvoice', 'ErrorMsg', 'LHDN Error', 14, null, 2000, '']
]).concat(STDCOLS('LHDN_EInvoiceSource'), [
  ['LHDN_EInvoiceSource', 'LHDN_EInvoice_ID', 'e-Invoice', 19, null, 22, 'P'],
  ['LHDN_EInvoiceSource', 'AD_Table_ID', 'Table', 19, null, 22, 'G'],
  ['LHDN_EInvoiceSource', 'Record_ID', 'Record ID', 13, null, 22, 'G'],
  ['LHDN_EInvoiceSource', 'ReceiptNo', 'Receipt No', 10, null, 30, 'IG'],
  ['LHDN_EInvoiceSource', 'TotalLines', 'Total Lines', 12, null, 22, 'G'],
  ['LHDN_EInvoiceSource', 'TaxAmt', 'Tax Amount', 12, null, 22, 'G'],
  ['LHDN_EInvoiceSource', 'GrandTotal', 'Grand Total', 12, null, 22, 'G']
]);
const NUMERIC_REFS = { 11: 1, 12: 1, 13: 1, 18: 1, 19: 1, 22: 1, 29: 1, 30: 1 };
const lc = (s) => s.toLowerCase();
const tid = (t) => (t === 'LHDN_EInvoice' ? T_EINV : T_SRC), tab = (t) => (t === 'LHDN_EInvoice' ? TAB_EINV : TAB_SRC);
export const UNIQUE_SQL = 'CREATE UNIQUE INDEX IF NOT EXISTS lhdn_einvoicesource_record ON lhdn_einvoicesource (ad_table_id, record_id)';

const refRows = [[R_KIND, 'LHDN e-Invoice Type', 'The e-invoice types of the MyInvois SDK'], [R_STATUS, 'LHDN e-Invoice Status', 'Prepared, Filed (in a batch file), then LHDN\'s answer']]
  .map((r) => Object.assign({ ad_reference_id: r[0], name: r[1], description: r[2], validationtype: 'L', isorderbyvalue: 'Y' }, STD));
const lists = []; let li = LIST0;
[[R_KIND, DOC_KINDS], [R_STATUS, STATUSES]].forEach(([rid, vs]) => vs.forEach(([v, n]) => lists.push(Object.assign({ ad_ref_list_id: li++, ad_reference_id: rid, value: v, name: n, description: null }, STD))));

const tables = [[T_EINV, 'LHDN_EInvoice', 'LHDN e-Invoice', 'One e-invoice prepared for LHDN: a consolidated month or one buyer\'s invoice, and LHDN\'s answer'],
  [T_SRC, 'LHDN_EInvoiceSource', 'LHDN e-Invoice Source', 'One source document (a sale) inside an e-invoice; a sale is in at most one']]
  .map((r) => Object.assign({ ad_table_id: r[0], tablename: r[1], name: r[2], description: r[3], isview: 'N', accesslevel: '3', ad_window_id: W_ID, isdeleteable: 'N', ishighvolume: 'N',
    ischangelog: 'N', replicationtype: 'L', iscentrallymaintained: 'Y', issecurityenabled: 'N', ad_table_uu: 'einv-my-table-' + r[0] }, STD));
const columns = COLS.map((c, i) => Object.assign({ ad_column_id: COL0 + i, ad_table_id: tid(c[0]), columnname: c[1], name: c[2], description: c[2], ad_reference_id: c[3], ad_reference_value_id: c[4],
  fieldlength: c[5], iskey: c[6].includes('K') ? 'Y' : 'N', isparent: c[6].includes('P') ? 'Y' : 'N', ismandatory: c[6].includes('K') || c[6].includes('P') ? 'Y' : 'N', isupdateable: 'N',
  isidentifier: c[6].includes('I') ? 'Y' : 'N', seqno: c[6].includes('I') ? 1 : 0, istranslated: 'N', isencrypted: 'N', isselectioncolumn: c[6].includes('I') ? 'Y' : 'N', issyncdatabase: 'N',
  isalwaysupdateable: 'N', isallowlogging: 'Y', isallowcopy: 'N', ad_column_uu: 'einv-my-col-' + (COL0 + i), version: 0 }, STD));
const window_ = Object.assign({ ad_window_id: W_ID, name: 'e-Invoice (Malaysia)', description: 'The e-invoices prepared for LHDN MyInvois and LHDN\'s answer to each', windowtype: 'M', issotrx: 'Y',
  isdefault: 'N', isbetafunctionality: 'N', ad_window_uu: 'einv-my-window-' + W_ID }, STD);
const tabRow = (id, t, name, seq, level, order) => Object.assign({ ad_tab_id: id, ad_window_id: W_ID, name, description: name, ad_table_id: tid(t), seqno: seq, tablevel: level, issinglerow: 'N', isinfotab: 'N',
  istranslationtab: 'N', isreadonly: 'Y', hastree: 'N', issorttab: 'N', isinsertrecord: 'N', isadvancedtab: 'N', orderbyclause: order, ad_tab_uu: 'einv-my-tab-' + id }, STD);
const HIDDEN = { Created: 1, CreatedBy: 1, Updated: 1, UpdatedBy: 1 };   // legacy shows these in Record Info, not as fields
const tabs = [tabRow(TAB_EINV, 'LHDN_EInvoice', 'e-Invoice', 10, 0, 'DocumentNo'), tabRow(TAB_SRC, 'LHDN_EInvoiceSource', 'Sources', 20, 1, 'ReceiptNo')];
const fields = COLS.map((c, i) => ({ c, i })).map(({ c, i }) => Object.assign({ ad_field_id: FLD0 + i, ad_tab_id: tab(c[0]), ad_column_id: COL0 + i, name: c[2], description: c[2], iscentrallymaintained: 'Y',
  isdisplayed: c[6].includes('K') || c[1].endsWith('_UU') || HIDDEN[c[1]] ? 'N' : 'Y', isreadonly: 'Y', seqno: (i + 1) * 10, issameline: 'N', isheading: 'N', isfieldonly: 'N', isencrypted: 'N',
  isdisplayedgrid: c[6].includes('G') || c[6].includes('I') ? 'Y' : 'N', seqnogrid: c[6].includes('G') || c[6].includes('I') ? (i + 1) * 10 : 0, displaylength: Math.min(c[5], 60), ad_field_uu: 'einv-my-fld-' + (FLD0 + i) }, STD));
const menu = Object.assign({ ad_menu_id: MENU_ID, name: 'e-Invoice (Malaysia)', description: 'The e-invoices prepared for LHDN MyInvois', issummary: 'N', issotrx: 'Y', isreadonly: 'N', action: 'W',
  ad_window_id: W_ID, iscentrallymaintained: 'Y', ad_menu_uu: 'einv-my-menu-' + MENU_ID }, STD);
const node = { ad_tree_id: TREE, node_id: MENU_ID, parent_id: MENU_PARENT, seqno: 90, ad_client_id: 0, ad_org_id: 0, isactive: 'Y', created: NOW, createdby: 100, updated: NOW, updatedby: 100 };

export const manifest = {
  id: 'org.kernel.einvoice-my',
  name: 'e-Invoice Malaysia',
  version: '0.1.0',
  engineVersion: '>=0.9.0',
  requires: {},
  activation: 'lazy',
  triggers: { windows: [W_ID], tables: TABLES },
  dictionary: [
    { table: 'ad_reference', idCol: 'ad_reference_id', rows: refRows },
    { table: 'ad_ref_list', idCol: 'ad_ref_list_id', rows: lists },
    { table: 'ad_table', idCol: 'ad_table_id', rows: tables },
    { table: 'ad_column', idCol: 'ad_column_id', rows: columns },
    { table: 'ad_window', idCol: 'ad_window_id', rows: [window_] },
    { table: 'ad_tab', idCol: 'ad_tab_id', rows: tabs },
    { table: 'ad_field', idCol: 'ad_field_id', rows: fields },
    { table: 'ad_menu', idCol: 'ad_menu_id', rows: [menu] },
    { table: 'ad_treenodemm', idCol: 'node_id', rows: [node] }
  ]
};

// the physical tables, from the SAME column list (one list, two uses); made IF NOT EXISTS, so a re-Start finds the rows an earlier Start left
export function ddl(t) {
  const cs = COLS.filter((c) => c[0] === t);
  return 'CREATE TABLE IF NOT EXISTS ' + lc(t) + ' (' + cs.map((c) => lc(c[1]) + ' ' + (NUMERIC_REFS[c[3]] ? 'NUMERIC' : 'TEXT')).join(', ') + ', PRIMARY KEY (' + lc(t) + '_id))';
}
export async function activate(ctx) {
  const db = ctx.db;
  if (!db || typeof db.run !== 'function') throw new Error('einvoice-my: the host injected no writable db (the tables cannot be made)');
  const has = (t) => (db.query("SELECT name FROM sqlite_master WHERE type='table' AND name=?", [lc(t)]) || []).length > 0;
  let created = 0, kept = 0;
  TABLES.forEach((t) => { if (has(t)) kept++; else { db.run(ddl(t)); created++; } });
  db.run(UNIQUE_SQL);
  console.log('§EINV-SHELL activate tables=' + TABLES.length + ' created=' + created + ' kept=' + kept + ' unique=(ad_table_id,record_id)');
}
export async function deactivate() {
  console.log('§EINV-SHELL stop dictionary removed by the host; tables ' + TABLES.join(',') + ' and their rows kept');
}
