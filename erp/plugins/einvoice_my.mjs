// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — einvoice_my.mjs: the e-Invoice Malaysia plugin SHELL (bim-compiler prompts/EINVOICE_MY.md §6 E1 SPEC; §1-§3 the shape, §4 the slices).
//   Witness: W-EINV-SHELL (erp/tests/witness_einv_shell.js). READ THE LOG: §EINV-SHELL lines; the exit code is not the evidence.
// WHAT IT IS (E1 only): the plugin's own record of the e-invoices it prepares, legacy-shaped (EINVOICE_MY §3): two tables LHDN_EInvoice (one row per e-invoice) and
//   LHDN_EInvoiceSource (one row per source document in it, UNIQUE on AD_Table_ID + Record_ID: a sale is in at most one e-invoice), shown by the generic AD engine through
//   the window "e-Invoice (Malaysia)" (tab e-Invoice, tab Sources). Everything is DICTIONARY DATA (manifest.dictionary, staged by the host at Start, refcounted, removed on
//   Stop) - AD-LAYER LAW, no host code names these tables. LAZY (§2.1 L1): Start stages the dictionary only; the tables are made on the first open of the window (need).
// THE DATA STAYS on Stop and on Remove (E1 SPEC): the dictionary goes, the record of what was filed with LHDN does not.
// E2 (EINVOICE_MY §9, Witness W-EINV-MONTH): the after-Complete event handler (legacy DOC_AFTER_COMPLETE) files each completed sales invoice of an org in Malaysia, and the process "Prepare e-Invoices"
//   files a period's completed sales; both call erp/einvoice/my/lhdn_file.mjs (lazy-loaded at activation with the rules file). NOT HERE yet: the writers (E3a/E3b), the return (E4), the QR (E5).
// E2b (EINVOICE_MY §10, Witnesses W-EINV-MONTH M11 + W-EINV-SHELL-LIVE L5): the tab e-Invoice on the window Invoice (Customer), dictionary rows only.
// E3a (EINVOICE_MY §11, Witness W-EINV-WRITE; OWNER DECISION 2026-12-01 §11.1 "new plugin fields"): the facts LHDN needs and the books do not hold are the plugin's OWN fields on five legacy tabs
//   (Organization Info, Business Partner, its Location, Tax Rate, Product), the BIM Document pattern (bim_document.mjs ensureTaskDateColumns): dictionary rows staged at Start, the physical columns
//   made at activation (ALTER TABLE ADD COLUMN when absent); their four lists are LHDN's code tables, read from einvoice/my/lhdn_codes.json (data, generated from LHDN's template - never typed here).
// E3b (EINVOICE_MY §13, Witness W-EINV-BATCH): the process "Make e-Invoice batch file" - a period's Prepared e-invoices -> prepare() each (a missing fact refuses it by name) -> LHDN's batch Excel
//   (einvoice/my/lhdn_batch.mjs, pure) handed over by processUI.download -> each filed e-invoice Status Filed + BatchFile. Dictionary rows only; the writer loads at activation with the filing step.
// E4 (EINVOICE_MY §14, Witness W-EINV-RETURN): LHDN's ANSWER BACK - a DOOR CLAIM (ctx.door, the generic extension point §14.1 part 1): the portal's Documents export or Upload Result (.xlsx), or a
//   Get Document answer of OUR OWN e-invoice (.json), dropped on the ERP, updates the matching e-invoices (Status, UUID, LongId, link; the 72 h window from a Get Document answer; upload errors)
//   through the door's own write path. A file that is no LHDN answer, or a supplier's e-invoice, is NOT claimed (the door goes on: §48.3 drafts it). Reader + matcher: einvoice/my/lhdn_return.mjs (pure).
// E4b (EINVOICE_MY §15, Witness W-EINV-RECEIVE): RECEIVED e-invoices in the register - the door's `filed` notice: when it drafts a PURCHASE invoice from a MyInvois file (Get Document, or a PDF with a
//   MyInvois QR), the plugin records it (IsSOTrx N, SellerTIN, UUID, link, LHDN's status when the file says it) and E4's answers follow it by UUID (a supplier's cancellation reaches the books). The
//   register gains IsSOTrx + SellerTIN (appended: existing dictionary ids unchanged; physical columns added when absent); an e-Invoice tab on the purchase invoice window (183).
// E5 (EINVOICE_MY §17, Witness W-EINV-QR): the firm's OWN printed invoice carries LHDN's QR - a PRINT CONTRIBUTION (ctx.print, generic): the window's Print of a sales invoice whose own individual
//   e-invoice is Valid shows the UUID, the validation time and the QR of the validation link (drawn by the host); a cancelled one says so with no QR. The block: einvoice/my/lhdn_print.mjs (pure).
// Id band 9547001-9547999 (no seed row, no other bundle).
const NOW = '2026-11-30 00:00:00';
const STD = { ad_client_id: 0, ad_org_id: 0, isactive: 'Y', created: NOW, createdby: 100, updated: NOW, updatedby: 100, entitytype: 'U' };
const T_EINV = 9547001, T_SRC = 9547002, W_ID = 9547001, TAB_EINV = 9547001, TAB_SRC = 9547002, MENU_ID = 9547001, TREE = 10, MENU_PARENT = 166;   // 166 = Quote-to-Invoice (Sales)
const R_KIND = 9547001, R_STATUS = 9547002, LIST0 = 9547011, COL0 = 9547101, FLD0 = 9547301;
const R_TAXTYPE = 9547003, R_STATE = 9547004, R_IDTYPE = 9547005, R_CLASS = 9547006, XCOL0 = 9547151, XFLD0 = 9547451;   // E3a
const P_ID = 9547501, PARA0 = 9547511, MENU_P = 9547002;
const P_BATCH = 9547502, PARA_B0 = 9547521, MENU_B = 9547003;   // E3b
const INV_WIN = 167, TAB_INV = 9547003, FLD_INV0 = 9547401, T_C_INVOICE = 318;
const VEN_WIN = 183, TAB_VEN = 9547004, FLD_VEN0 = 9547601;   // E4b: the e-Invoice tab on the purchase invoice window   // E2b (EINVOICE_MY §10): the e-Invoice tab on Invoice (Customer); 318 = C_Invoice's AD_Table_ID
export const BATCH_CLASS = 'org.kernel.einvoice.my.MakeBatchFile';   // E3b
export const PROCESS_CLASS = 'org.kernel.einvoice.my.PrepareEInvoices', TOPIC = 'adempiere/doc/afterComplete';
export const TABLES = ['LHDN_EInvoice', 'LHDN_EInvoiceSource'];
// LHDN's code tables (data). Read when the bundle is loaded: the dictionary's four lists below are made from them.
const codesUrl = new URL('../einvoice/my/lhdn_codes.json', import.meta.url);
export const CODES = codesUrl.protocol === 'file:' ? JSON.parse((await import('fs')).readFileSync(codesUrl, 'utf8')) : await (await fetch(codesUrl)).json();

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
  ['LHDN_EInvoiceSource', 'GrandTotal', 'Grand Total', 12, null, 22, 'G'],
  // E4b (§15.1 part 2): APPENDED, so every earlier column / field id stays what it was
  ['LHDN_EInvoice', 'IsSOTrx', 'Sales Transaction', 20, null, 1, 'G'],     // Y issued by us, N received (legacy's own column name for the sales side); none = Y (rows filed before E4b)
  ['LHDN_EInvoice', 'SellerTIN', 'Seller TIN', 10, null, 20, 'G']
]);
const NUMERIC_REFS = { 11: 1, 12: 1, 13: 1, 18: 1, 19: 1, 22: 1, 29: 1, 30: 1 };
const lc = (s) => s.toLowerCase();
const tid = (t) => (t === 'LHDN_EInvoice' ? T_EINV : T_SRC), tab = (t) => (t === 'LHDN_EInvoice' ? TAB_EINV : TAB_SRC);
export const UNIQUE_SQL = 'CREATE UNIQUE INDEX IF NOT EXISTS lhdn_einvoicesource_record ON lhdn_einvoicesource (ad_table_id, record_id)';

const refRows = [[R_KIND, 'LHDN e-Invoice Type', 'The e-invoice types of the MyInvois SDK'], [R_STATUS, 'LHDN e-Invoice Status', 'Prepared, Filed (in a batch file), then LHDN\'s answer'],
  [R_TAXTYPE, 'LHDN Tax Type', 'LHDN\'s tax types (' + CODES.taxTypes.src + ')'], [R_STATE, 'LHDN State', 'LHDN\'s state codes (' + CODES.states.src + ')'],
  [R_IDTYPE, 'LHDN ID Type', 'LHDN\'s registration / identification types (' + CODES.idTypes.src.slice(0, 60) + ')'], [R_CLASS, 'LHDN Classification', 'LHDN\'s classification codes (' + CODES.classifications.src + ')']]
  .map((r) => Object.assign({ ad_reference_id: r[0], name: r[1], description: r[2], validationtype: 'L', isorderbyvalue: 'Y' }, STD));
const lists = []; let li = LIST0;
[[R_KIND, DOC_KINDS], [R_STATUS, STATUSES], [R_TAXTYPE, CODES.taxTypes.value], [R_STATE, CODES.states.value], [R_IDTYPE, CODES.idTypes.value.map((v) => [v, v])], [R_CLASS, CODES.classifications.value]].forEach(([rid, vs]) => vs.forEach(([v, n]) => lists.push(Object.assign({ ad_ref_list_id: li++, ad_reference_id: rid, value: v, name: n, description: null }, STD))));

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
// E2b (EINVOICE_MY §10.1 part 1): the e-Invoice tab on the window Invoice (Customer). LHDN_EInvoice has no column pointing at C_Invoice (the link is LHDN_EInvoiceSource AD_Table_ID + Record_ID), so the
//   tab links by a WhereClause on the parent row's context - the mechanism legacy itself ships for such a tab (Business Partner window, "Partner Invoices" AD_Tab 553: TabLevel 1, no AD_Column_ID,
//   C_Invoice.C_BPartner_ID=@C_BPartner_ID@; GridTab.query :671-734 + GridTable :415-440, our erp/ad_gridtab.js). Its fields = the register tab's LHDN_EInvoice fields, same flags.
export const INV_TAB_WHERE = 'LHDN_EInvoice.LHDN_EInvoice_ID IN (SELECT s.LHDN_EInvoice_ID FROM LHDN_EInvoiceSource s WHERE s.AD_Table_ID=' + T_C_INVOICE + ' AND s.Record_ID=@C_Invoice_ID@)';
const tabInv = Object.assign(tabRow(TAB_INV, 'LHDN_EInvoice', 'e-Invoice', 55, 1, 'DocumentNo'), { ad_window_id: INV_WIN, whereclause: INV_TAB_WHERE,
  description: 'The LHDN e-invoice this invoice is filed in: its own, or the month\'s consolidated one', ad_tab_uu: 'einv-my-tab-' + TAB_INV });
const fieldsInv = fields.filter((f) => f.ad_tab_id === TAB_EINV).map((f) => Object.assign({}, f, { ad_field_id: FLD_INV0 + (f.ad_field_id - FLD0), ad_tab_id: TAB_INV, ad_field_uu: 'einv-my-fld-' + (FLD_INV0 + (f.ad_field_id - FLD0)) }));
// E4b (§15.1 part 5): the same tab on the purchase invoice window - a received e-invoice is linked to the drafted purchase invoice by the same source row
const tabVen = Object.assign(tabRow(TAB_VEN, 'LHDN_EInvoice', 'e-Invoice', 95, 1, 'DocumentNo'), { ad_window_id: VEN_WIN, whereclause: INV_TAB_WHERE,
  description: 'The supplier\'s LHDN e-invoice this purchase invoice was drafted from, and LHDN\'s answer to it', ad_tab_uu: 'einv-my-tab-' + TAB_VEN });
const fieldsVen = fields.filter((f) => f.ad_tab_id === TAB_EINV).map((f) => Object.assign({}, f, { ad_field_id: FLD_VEN0 + (f.ad_field_id - FLD0), ad_tab_id: TAB_VEN, ad_field_uu: 'einv-my-fld-' + (FLD_VEN0 + (f.ad_field_id - FLD0)) }));
// E3a (§11.2 part 1): the plugin's fields on legacy tabs. [table, AD_Table_ID, AD_Tab_ID, column, label, reference, list, length, help]
export const XCOLS = [
  ['AD_OrgInfo', 228, 170, 'LHDN_IDType', 'LHDN ID Type', 17, R_IDTYPE, 8, 'The registration the e-invoice names beside the TIN (BRN for a company)'],
  ['AD_OrgInfo', 228, 170, 'LHDN_IDNo', 'LHDN ID No.', 10, null, 20, 'The number of that registration'],
  ['AD_OrgInfo', 228, 170, 'LHDN_MSIC', 'LHDN MSIC Code', 10, null, 5, 'The 5-digit MSIC code of the business activity'],
  ['AD_OrgInfo', 228, 170, 'LHDN_BusinessActivity', 'LHDN Business Activity', 10, null, 300, 'The business activity, in words'],
  ['AD_OrgInfo', 228, 170, 'LHDN_SSTNo', 'SST Registration No.', 10, null, 35, 'Empty when not SST-registered (the e-invoice then says NA)'],
  ['AD_OrgInfo', 228, 170, 'LHDN_TTXNo', 'Tourism Tax Registration No.', 10, null, 17, 'Empty when not TTX-registered (the e-invoice then says NA)'],
  ['AD_OrgInfo', 228, 170, 'LHDN_StateCode', 'LHDN State', 17, R_STATE, 2, 'The state of the organization\'s address, in LHDN\'s codes'],
  ['AD_OrgInfo', 228, 170, 'LHDN_Classification', 'LHDN Default Classification', 17, R_CLASS, 3, 'For a line whose product has no LHDN classification, or a charge'],
  ['C_BPartner', 291, 220, 'LHDN_IDType', 'LHDN ID Type', 17, R_IDTYPE, 8, 'The buyer\'s registration beside the TIN (BRN, NRIC, PASSPORT, ARMY)'],
  ['C_BPartner', 291, 220, 'LHDN_IDNo', 'LHDN ID No.', 10, null, 20, 'The number of that registration'],
  ['C_BPartner', 291, 220, 'LHDN_SSTNo', 'SST Registration No.', 10, null, 35, 'Empty when not SST-registered (the e-invoice then says NA)'],
  ['C_BPartner_Location', 293, 222, 'LHDN_StateCode', 'LHDN State', 17, R_STATE, 2, 'The state of this address, in LHDN\'s codes (outside Malaysia: Not Applicable)'],
  ['C_Tax', 261, 174, 'LHDN_TaxType', 'LHDN Tax Type', 17, R_TAXTYPE, 2, 'What LHDN calls this tax'],
  ['C_Tax', 261, 174, 'LHDN_TaxExemption', 'LHDN Tax Exemption Details', 10, null, 300, 'Required by LHDN when the type is Exemption'],
  ['M_Product', 208, 180, 'LHDN_Classification', 'LHDN Classification', 17, R_CLASS, 3, 'The LHDN classification of this product']
];
export const XTABLES = XCOLS.map((c) => c[0]).filter((t, i, a) => a.indexOf(t) === i);
const xcolumns = XCOLS.map((c, i) => Object.assign({ ad_column_id: XCOL0 + i, ad_table_id: c[1], columnname: c[3], name: c[4], description: c[8], help: c[8], ad_reference_id: c[5], ad_reference_value_id: c[6],
  fieldlength: c[7], defaultvalue: null, iskey: 'N', isparent: 'N', ismandatory: 'N', isupdateable: 'Y', isidentifier: 'N', seqno: 0, istranslated: 'N', isencrypted: 'N', isselectioncolumn: 'N',
  issyncdatabase: 'Y', isalwaysupdateable: 'N', isallowlogging: 'Y', isallowcopy: 'Y', columnsql: null, ad_column_uu: 'einv-my-xcol-' + (XCOL0 + i), version: 0 }, STD));
const xfields = XCOLS.map((c, i) => Object.assign({ ad_field_id: XFLD0 + i, ad_tab_id: c[2], ad_column_id: XCOL0 + i, name: c[4], description: c[8], iscentrallymaintained: 'Y', isdisplayed: 'Y',
  isreadonly: 'N', seqno: 5000 + i * 10, issameline: 'N', isheading: 'N', isfieldonly: 'N', isencrypted: 'N', isdisplayedgrid: 'N', seqnogrid: 0, displaylength: Math.min(c[7], 60),
  ad_field_uu: 'einv-my-xfld-' + (XFLD0 + i) }, STD));
// the physical columns: ALTER TABLE ADD COLUMN when absent (legacy's column sync for IsSyncDatabase=Y); returns what was added
export function ensureFields(db) {
  const added = [];
  XTABLES.forEach((t) => {
    const have = new Set((db.query('PRAGMA table_info("' + lc(t) + '")') || []).map((r) => String(r.name).toLowerCase())); if (!have.size) return;
    XCOLS.filter((c) => c[0] === t && !have.has(lc(c[3]))).forEach((c) => { db.run('ALTER TABLE "' + lc(t) + '" ADD COLUMN "' + lc(c[3]) + '" TEXT'); added.push(t + '.' + c[3]); });
  });
  return added;
}
const menu = Object.assign({ ad_menu_id: MENU_ID, name: 'e-Invoice (Malaysia)', description: 'The e-invoices prepared for LHDN MyInvois', issummary: 'N', issotrx: 'Y', isreadonly: 'N', action: 'W',
  ad_window_id: W_ID, iscentrallymaintained: 'Y', ad_menu_uu: 'einv-my-menu-' + MENU_ID }, STD);
const node = { ad_tree_id: TREE, node_id: MENU_ID, parent_id: MENU_PARENT, seqno: 90, ad_client_id: 0, ad_org_id: 0, isactive: 'Y', created: NOW, createdby: 100, updated: NOW, updatedby: 100 };

// E2: the process "Prepare e-Invoices" (params: the org, the period) and its menu leaf beside the window
const proc = Object.assign({ ad_process_id: P_ID, value: 'LHDN_PrepareEInvoices', name: 'Prepare e-Invoices', description: 'File a period\'s completed sales invoices for LHDN: each its own e-invoice, or the month\'s consolidated one',
  help: 'For an organization in Malaysia: every completed sales invoice of the period that is in no e-invoice yet is filed the same way Complete files it. A buyer with a tax number, or a sale above the per-transaction limit, gets its own e-invoice; the rest go into the consolidated e-invoice of their month. Running it again adds nothing.',
  accesslevel: '3', isreport: 'N', isdirectprint: 'N', classname: PROCESS_CLASS, statistic_count: 0, statistic_seconds: 0, isbetafunctionality: 'N', isserverprocess: 'N', showhelp: 'Y', allowmultipleexecution: 'N', ad_process_uu: 'einv-my-process-' + P_ID }, STD);
const PARA = [[PARA0, 'Organization', 'AD_Org_ID', 10, 19, 130, 'Y', 22], [PARA0 + 1, 'Date From', 'DateFrom', 20, 15, null, 'Y', 7], [PARA0 + 2, 'Date To', 'DateTo', 30, 15, null, 'Y', 7]]
  .map((r) => Object.assign({ ad_process_para_id: r[0], ad_process_id: P_ID, name: r[1], columnname: r[2], seqno: r[3], ad_reference_id: r[4], ad_val_rule_id: r[5], ismandatory: r[6], fieldlength: r[7], iscentrallymaintained: 'Y', isrange: 'N', ad_process_para_uu: 'einv-my-para-' + r[0] }, STD));
const menuP = Object.assign({ ad_menu_id: MENU_P, name: 'Prepare e-Invoices', description: 'File a period\'s completed sales invoices for LHDN', issummary: 'N', issotrx: 'Y', isreadonly: 'N', action: 'P', ad_process_id: P_ID, iscentrallymaintained: 'Y', ad_menu_uu: 'einv-my-menu-' + MENU_P }, STD);
const nodeP = { ad_tree_id: TREE, node_id: MENU_P, parent_id: MENU_PARENT, seqno: 91, ad_client_id: 0, ad_org_id: 0, isactive: 'Y', created: NOW, createdby: 100, updated: NOW, updatedby: 100 };
// E3b (§13.1 part 4): the process "Make e-Invoice batch file" (params: the org, the period) and its menu leaf
const procB = Object.assign({ ad_process_id: P_BATCH, value: 'LHDN_MakeBatchFile', name: 'Make e-Invoice batch file', description: 'Write a period\'s prepared e-invoices as the MyInvois Portal\'s batch upload Excel file',
  help: 'For an organization in Malaysia: every Prepared e-invoice of the period is checked (a missing fact is named, with where to type it, and that e-invoice is left out) and written into LHDN\'s batch upload Excel (at most 100 per file). Upload the file on the MyInvois Portal with your own login (Drafts > Batch Upload); LHDN validates it, not this file. A consolidated e-invoice of a month that is not over yet is held back. The e-invoices written become Filed; running it again finds nothing new.',
  accesslevel: '3', isreport: 'N', isdirectprint: 'N', classname: BATCH_CLASS, statistic_count: 0, statistic_seconds: 0, isbetafunctionality: 'N', isserverprocess: 'N', showhelp: 'Y', allowmultipleexecution: 'N', ad_process_uu: 'einv-my-process-' + P_BATCH }, STD);
const PARA_B = [[PARA_B0, 'Organization', 'AD_Org_ID', 10, 19, 130, 'Y', 22], [PARA_B0 + 1, 'Date From', 'DateFrom', 20, 15, null, 'Y', 7], [PARA_B0 + 2, 'Date To', 'DateTo', 30, 15, null, 'Y', 7]]
  .map((r) => Object.assign({ ad_process_para_id: r[0], ad_process_id: P_BATCH, name: r[1], columnname: r[2], seqno: r[3], ad_reference_id: r[4], ad_val_rule_id: r[5], ismandatory: r[6], fieldlength: r[7], iscentrallymaintained: 'Y', isrange: 'N', ad_process_para_uu: 'einv-my-para-' + r[0] }, STD));
const menuB = Object.assign({ ad_menu_id: MENU_B, name: 'Make e-Invoice batch file', description: 'The MyInvois Portal\'s batch upload Excel of a period\'s prepared e-invoices', issummary: 'N', issotrx: 'Y', isreadonly: 'N', action: 'P', ad_process_id: P_BATCH, iscentrallymaintained: 'Y', ad_menu_uu: 'einv-my-menu-' + MENU_B }, STD);
const nodeB = { ad_tree_id: TREE, node_id: MENU_B, parent_id: MENU_PARENT, seqno: 92, ad_client_id: 0, ad_org_id: 0, isactive: 'Y', created: NOW, createdby: 100, updated: NOW, updatedby: 100 };

export const manifest = {
  id: 'org.kernel.einvoice-my',
  name: 'e-Invoice Malaysia',
  version: '0.1.0',
  engineVersion: '>=0.9.0',
  requires: {},
  activation: 'lazy',
  triggers: { windows: [W_ID], tables: TABLES.concat(['C_Invoice'], XTABLES), processes: [PROCESS_CLASS, BATCH_CLASS], door: ['xlsx', 'json', 'xml', 'pdf'] },   // door (E4): a dropped workbook / JSON wakes it to be asked whether it is LHDN's answer   // XTABLES (E3a): the windows that carry the plugin's fields wake it first, so the columns exist before they read   // C_Invoice: the first invoice activity wakes the bundle BEFORE the save runs (crud_overlay _needThen), so its Complete is filed
  dictionary: [
    { table: 'ad_reference', idCol: 'ad_reference_id', rows: refRows },
    { table: 'ad_ref_list', idCol: 'ad_ref_list_id', rows: lists },
    { table: 'ad_table', idCol: 'ad_table_id', rows: tables },
    { table: 'ad_column', idCol: 'ad_column_id', rows: columns.concat(xcolumns) },
    { table: 'ad_window', idCol: 'ad_window_id', rows: [window_] },
    { table: 'ad_tab', idCol: 'ad_tab_id', rows: tabs.concat([tabInv, tabVen]) },
    { table: 'ad_field', idCol: 'ad_field_id', rows: fields.concat(fieldsInv, fieldsVen, xfields) },
    { table: 'ad_process', idCol: 'ad_process_id', rows: [proc, procB] },
    { table: 'ad_process_para', idCol: 'ad_process_para_id', rows: PARA.concat(PARA_B) },
    { table: 'ad_menu', idCol: 'ad_menu_id', rows: [menu, menuP, menuB] },
    { table: 'ad_treenodemm', idCol: 'node_id', rows: [node, nodeP, nodeB] }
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
  // E4b (§15.1 part 2): an earlier install's tables gain the columns added since (ALTER TABLE ADD COLUMN when absent; the rows keep their values)
  const upg = []; TABLES.forEach((t) => { const have = new Set((db.query('PRAGMA table_info("' + lc(t) + '")') || []).map((r) => String(r.name).toLowerCase()));
    COLS.filter((c) => c[0] === t && !have.has(lc(c[1]))).forEach((c) => { db.run('ALTER TABLE ' + lc(t) + ' ADD COLUMN ' + lc(c[1]) + ' ' + (NUMERIC_REFS[c[3]] ? 'NUMERIC' : 'TEXT')); upg.push(t + '.' + c[1]); }); });
  if (upg.length) console.log('§EINV-SHELL upgrade added=' + upg.join(','));
  console.log('§EINV-SHELL activate tables=' + TABLES.length + ' created=' + created + ' kept=' + kept + ' unique=(ad_table_id,record_id)');
  const xa = ensureFields(db); console.log('§EINV-FIELDS columns=' + XCOLS.length + ' added=' + xa.length + (xa.length ? ' [' + xa.join(',') + ']' : '') + ' (E3a: the plugin\'s fields on ' + XTABLES.join(', ') + ')');
  // ---- E2: the rules (data) and the filing step (L3), loaded now - this bundle is lazy, so this runs on the first invoice activity or the first open of the window ----
  const base = import.meta.url, rulesUrl = new URL('../einvoice/my/lhdn_rules.json', base);
  const RULES = rulesUrl.protocol === 'file:' ? JSON.parse((await import('fs')).readFileSync(new URL(rulesUrl), 'utf8')) : await (await fetch(rulesUrl)).json();
  const F = await import(new URL('../einvoice/my/lhdn_file.mjs', base).href), M = await import(new URL('../einvoice/einv_month.mjs', base).href), ML = ctx.docAction;
  // E3b: the books adapter, the batch writer and its column facts (data) - pure modules, loaded with the filing step (this bundle is lazy)
  const colsUrl = new URL('../einvoice/my/lhdn_batch_columns.json', base);
  const BCOLS = colsUrl.protocol === 'file:' ? JSON.parse((await import('fs')).readFileSync(colsUrl, 'utf8')) : await (await fetch(colsUrl)).json();
  const FB = await import(new URL('../einvoice/my/lhdn_facts_books.mjs', base).href), BATCH = await import(new URL('../einvoice/my/lhdn_batch.mjs', base).href);
  // E4: LHDN's answer back - the reader / matcher (pure) and the portal's words (data, from LHDN's own locale files)
  const labelsUrl = new URL('../einvoice/my/lhdn_portal_labels.json', base);
  const LABELS = labelsUrl.protocol === 'file:' ? JSON.parse((await import('fs')).readFileSync(labelsUrl, 'utf8')) : await (await fetch(labelsUrl)).json();
  const RET = await import(new URL('../einvoice/my/lhdn_return.mjs', base).href), PRT = await import(new URL('../einvoice/my/lhdn_print.mjs', base).href);
  // E5: the printed sales invoice's LHDN block - the register row linked to the invoice by its source row, read through the host's tip reader
  if (ctx.print) ctx.print.register('lhdn-qr', { tables: ['c_invoice'], block: (record, q) => PRT.block(q("SELECT e.* FROM lhdn_einvoice e JOIN lhdn_einvoicesource s ON s.lhdn_einvoice_id=e.lhdn_einvoice_id WHERE s.ad_table_id=" + T_C_INVOICE + " AND s.record_id=?", [record.id])[0] || null, RULES) });
  else console.log('§EINV-QR NOT-WIRED this host prints no plugin blocks');
  if (ctx.door) ctx.door.register('lhdn-answer', { kinds: ['xlsx', 'json', 'xml', 'pdf'], claim: (file, api) => claimAnswer(file, api, { RET, LABELS, RULES }),
    filed: (file, record, api) => recordReceived(file, record, api, { RET, RULES }) });   // E4b: told what the door drafted, it records a RECEIVED e-invoice
  else console.log('§EINV-RETURN NOT-WIRED this host has no door (a dropped LHDN answer is not read here)');
  // the event handler: legacy's DOC_AFTER_COMPLETE (an AbstractEventHandler on C_Invoice), a GATE topic so it writes in the Complete's own op group. It NEVER returns an error: an error from a
  //   handler would block the Complete (ModelValidationEngine.fireDocValidate :581-671) - every fault is caught, logged, and the Complete goes on.
  if (!ctx.events || !ctx.process || !ML) { console.log('§EINV-E2 NOT-WIRED events=' + !!ctx.events + ' process=' + !!ctx.process + ' modelLayer=' + !!ML + ' (this host has no event bus / process engine / model layer: a Complete is NOT filed here)'); return; }
  ctx.events.subscribe(TOPIC, 'c_invoice', 'EInvoiceMY.fileOnComplete', function (hctx, info) {
    const trx = hctx && hctx.trx, say = (l) => { if (trx && typeof trx.say === 'function') trx.say(l); else console.log(l); };   // the host prints the save's §-lines (trx.log)
    const sp = trx && typeof trx.setSavepoint === 'function' ? trx.setSavepoint() : null;   // a fault half-way undoes THIS handler's rows only (Trx.rollbackTo), never the Complete's own writes
    try { if (trx) { const r = F.fileSale(trx, ML, info.record, RULES, say); if (!r.filed) say('§EINV-FILE invoice=' + (info.record && info.record.documentno) + ' skipped: ' + r.skip); } }
    catch (e) { if (sp) trx.rollbackTo(sp); say('§EINV-FILE-ERR invoice=' + (info.record && info.record.documentno) + ' ' + (e && e.message) + ' (the Complete goes on; run Prepare e-Invoices for the period after the cause is fixed)'); }
    return null;
  });
  // the two processes' parameters (the org, the period) - one reader
  function PrepareEInvoicesPrepare() { const pa = this.getParameter();
    for (let i = 0; i < pa.length; i++) { const n = pa[i].getParameterName(), v = pa[i].getParameter(); if (n === 'AD_Org_ID') this.p_org = v == null ? null : pa[i].getParameterAsInt(); else if (n === 'DateFrom') this.p_from = v; else if (n === 'DateTo') this.p_to = v; } }
  // the period process: the same fileSale over every completed sales invoice of the org and period that is in no e-invoice yet
  ctx.process.defineProcess(PROCESS_CLASS, function (SvrProcess, X) {
    function PrepareEInvoices() { SvrProcess.call(this); this.p_org = null; this.p_from = null; this.p_to = null; }
    PrepareEInvoices.prototype = Object.create(SvrProcess.prototype);
    PrepareEInvoices.prototype.prepare = PrepareEInvoicesPrepare;
    PrepareEInvoices.prototype.doIt = function () {
      const trx = this.get_TrxName(), C = this.getAD_Client_ID(), say = (l) => trx.say(l), d10 = (v) => String(v).slice(0, 10);
      if (this.p_org == null || !this.p_from || !this.p_to) throw new Error('@FillMandatory@ @AD_Org_ID@, @DateFrom@, @DateTo@');
      const cc = F.orgCountry(trx, this.p_org); if (cc !== 'MY') { say('§EINV-PREPARE org=' + this.p_org + ' country=' + cc + ' filed=0'); return 'This organization is not in Malaysia (' + (cc || 'no country') + '): nothing to file.'; }
      const rows = trx.q("SELECT * FROM c_invoice WHERE ad_client_id=? AND ad_org_id=? AND issotrx='Y' AND docstatus IN ('CO','CL') AND substr(dateinvoiced,1,10) BETWEEN ? AND ? ORDER BY dateinvoiced, documentno", [C, this.p_org, d10(this.p_from), d10(this.p_to)]);
      let ind = 0, con = 0, already = 0, other = 0; const months = {}, flagged = [];
      rows.forEach((inv) => { const r = F.fileSale(trx, ML, inv, RULES, say);
        if (r.filed) { if (r.kind === 'individual') ind++; else { con++; months[r.einv] = 1; } if (r.flags.length) flagged.push(inv.documentno + ' ' + r.flags.join(';')); }
        else if (r.skip === 'already filed') already++; else other++; });
      let nChains = 0; Object.keys(months).forEach((e) => { nChains += M.chains(trx.find('lhdn_einvoicesource', { lhdn_einvoice_id: isNaN(Number(e)) ? e : Number(e) }).map((s) => s.receiptno)).length; });
      const msg = 'filed=' + (ind + con) + ' individual=' + ind + ' consolidated=' + con + ' into ' + Object.keys(months).length + ' monthly e-invoice(s) · chains=' + nChains + ' · flagged: ' + (flagged.join(', ') || 'none') + ' · already filed: ' + already + (other ? ' · not filed (other document types): ' + other : '') + ' · not judged: Table 3.6 activities';
      say('§EINV-PREPARE org=' + this.p_org + ' from=' + d10(this.p_from) + ' to=' + d10(this.p_to) + ' sales=' + rows.length + ' ' + msg); return msg; };
    return PrepareEInvoices;
  });
  // E3b: "Make e-Invoice batch file" (§13.1 part 4)
  ctx.process.defineProcess(BATCH_CLASS, function (SvrProcess, X) {
    function MakeBatchFile() { SvrProcess.call(this); this.p_org = null; this.p_from = null; this.p_to = null; }
    MakeBatchFile.prototype = Object.create(SvrProcess.prototype);
    MakeBatchFile.prototype.prepare = PrepareEInvoicesPrepare;
    MakeBatchFile.prototype.doIt = function () {
      const trx = this.get_TrxName(), C = this.getAD_Client_ID(), say = (l) => trx.say(l), d10 = (v) => String(v).slice(0, 10), t0 = X.A.Env.perfMs();   // A-4: the one timing seam
      if (this.p_org == null || !this.p_from || !this.p_to) throw new Error('@FillMandatory@ @AD_Org_ID@, @DateFrom@, @DateTo@');
      const cc = F.orgCountry(trx, this.p_org); if (cc !== 'MY') { say('§EINV-BATCH org=' + this.p_org + ' country=' + cc + ' files=0'); return 'This organization is not in Malaysia (' + (cc || 'no country') + '): nothing to file.'; }
      // the clock: the ONE edge the page installs (A-5; core never reads a wall clock) - today for "is the month over", the moment of making for IssuanceDateTime (UTC, FAQ Q29)
      const ms = X.A.Env.edge().nowMs(), nowUtc = new Date(ms).toISOString().slice(0, 19) + 'Z', today = (X.A.Env.stamp ? String(X.A.Env.stamp(ms).now) : nowUtc).slice(0, 10);
      const rows = trx.q("SELECT * FROM lhdn_einvoice WHERE ad_client_id=? AND ad_org_id=? AND status IN ('PR','IV') AND substr(datefrom,1,10) BETWEEN ? AND ? ORDER BY datefrom, documentno", [C, this.p_org, d10(this.p_from), d10(this.p_to)]);
      const q = (sql, p) => trx.q(sql, p || []), ctxD = { rules: RULES, codes: CODES, now: nowUtc }, docs = [], refused = [], held = [];
      rows.forEach((e) => {
        if (e.isconsolidated === 'Y' && d10(e.dateto) >= today) { held.push(e.documentno + ' (its month ends ' + d10(e.dateto) + ')'); return; }   // S §3.6.2: the month is submitted after it ends
        const p = FB.prepareFromBooks(q, e.lhdn_einvoice_id, ctxD);
        if (!p.ok) { refused.push(e.documentno + ': ' + p.missing.map((m) => m.label + (m.erp ? ' (' + [m.erp.window, m.erp.tab, m.erp.field].filter(Boolean).join(' > ') + ')' : '')).join('; ')); return; }
        docs.push({ doc: p.doc, id: e.lhdn_einvoice_id });
      });
      const org = (trx.q('SELECT value FROM ad_org WHERE ad_org_id=?', [this.p_org])[0] || {}).value || String(this.p_org), stem = 'LHDN-eInvoice-' + String(org).replace(/[^A-Za-z0-9_-]+/g, '_') + '-' + d10(this.p_from) + '-' + d10(this.p_to);
      const out = BATCH.files(docs.map((x) => x.doc), { rules: RULES, cols: BCOLS, name: (k, n) => stem + '-' + k + 'of' + n + '.xlsx' }), idOf = {};
      docs.forEach((x) => { idOf[x.doc.number] = x.id; });
      out.refused.forEach((r) => refused.push(r.number + ': ' + r.why));
      let bytes = 0;
      out.files.forEach((f) => {
        f.numbers.forEach((n) => ML.po(trx, 'lhdn_einvoice', idOf[n]).set('status', 'FI').set('batchfile', f.name).set('errormsg', null).saveEx());   // E4: an Invalid one filed again loses its old error
        this.processUI.download(f.name, f.bytes, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        bytes += f.bytes.length; say('§EINV-BATCH-FILE name=' + f.name + ' docs=' + f.numbers.length + ' bytes=' + f.bytes.length + ' sheets=' + BCOLS.sheets.length);
      });
      const nDocs = out.files.reduce((a, f) => a + f.numbers.length, 0);
      say('§EINV-BATCH org=' + this.p_org + ' from=' + d10(this.p_from) + ' to=' + d10(this.p_to) + ' prepared=' + rows.length + ' refused=' + refused.length + ' heldBack=' + held.length + ' files=' + out.files.length + ' docs=' + nDocs + ' bytes=' + bytes);
      say('§EINV-COST docs=' + nDocs + ' files=' + out.files.length + ' bytes=' + bytes + ' ms=' + X.A.Env.msText(t0));
      if (!rows.length) return 'Nothing to file: no Prepared e-invoice in this period.';
      return (out.files.length ? 'Filed ' + nDocs + ' e-invoice(s) in ' + out.files.map((f) => f.name).join(', ') + '. Upload on the MyInvois Portal (Drafts > Batch Upload) with your own login.' : 'No file made.') +
        (refused.length ? ' · Left out (fill and run again): ' + refused.join(' | ') : '') + (held.length ? ' · Held back, month not over: ' + held.join(', ') : '');
    };
    return MakeBatchFile;
  });
  console.log('§EINV-E2 ready rules=' + Object.keys(RULES).length + ' handler=' + TOPIC + ' process=' + PROCESS_CLASS);
}
// E4 (§14.1 part 4): the door claim. readAnswer -> null = not LHDN's answer (null: the door goes on). The matching and the writes run in ONE transaction of the door's write path (api.save): the books
//   are read where the writes go. A Get Document answer is claimed only when it IS one of ours (else the door drafts it, §48.3); an LHDN workbook is always claimed (the door has nothing else for it).
export async function claimAnswer(file, api, deps) {
  const { RET, LABELS, RULES } = deps, ans = RET.readAnswer(file, LABELS);
  if (!ans) return null;
  const sv = await api.save((trx, ML) => {
    const client = trx.env && trx.env.client;
    const tins = trx.q("SELECT i.taxid AS t FROM ad_orginfo i JOIN ad_org o ON o.ad_org_id=i.ad_org_id WHERE o.ad_client_id=? AND i.taxid IS NOT NULL AND trim(i.taxid) <> ''", [client]).map((r) => String(r.t).trim());
    const einv = (n) => trx.q("SELECT * FROM lhdn_einvoice WHERE ad_client_id=? AND documentno=? AND COALESCE(issotrx,'Y')='Y'", [client, n])[0] || null;
    const received = (u) => trx.q("SELECT * FROM lhdn_einvoice WHERE ad_client_id=? AND uuid=? AND issotrx='N'", [client, u])[0] || null;   // E4b: a received one is followed by its UUID
    const m = RET.match(ans, { orgTins: tins, einv, received }, RULES), ours = m.results.filter((x) => x.einvId != null);
    if (ans.kind === 'document' && !ours.length) return { m, claimed: false };
    m.results.filter((x) => x.kind === 'change').forEach((x) => { const po = ML.po(trx, 'lhdn_einvoice', x.einvId); Object.keys(x.changes).forEach((k) => po.set(k, x.changes[k])); po.saveEx(); });
    return { m, claimed: true };
  });
  const out = sv && sv.out;
  if (!sv || !sv.ok || !out) { console.log('§EINV-RETURN kind=' + ans.kind + ' error=' + (sv && sv.err)); return { state: 'refused', text: 'LHDN\'s answer was read but could not be recorded (' + ((sv && sv.err) || 'no transaction') + ').' }; }
  const cnt = (k) => out.m.results.filter((x) => x.kind === k).length;
  console.log('§EINV-RETURN kind=' + ans.kind + ' lang=' + (ans.lang || '-') + ' rows=' + ans.rows.length + ' changed=' + cnt('change') + ' same=' + cnt('same') + ' unknown=' + cnt('unknown') + ' received=' + cnt('received') + ' backward=' + cnt('backward') + ' skipped=' + cnt('skipped') + ' claimed=' + out.claimed + ' committed=' + !!sv.committed);
  if (!out.claimed) return null;
  return { state: 'recorded', text: RET.words(ans, out.m) };
}
// E4b (§15.1 part 3): the door drafted a record from a file - when it is a PURCHASE invoice drafted from a MyInvois e-invoice with a known UUID, record it in the register (one transaction).
export async function recordReceived(file, record, api, deps) {
  const { RET, RULES } = deps;
  if (!record || String(record.table).toLowerCase() !== 'c_invoice' || record.id == null) return null;
  const sv = await api.save((trx, ML) => {
    const inv0 = trx.q('SELECT * FROM c_invoice WHERE c_invoice_id=?', [record.id])[0] || null, r = RET.receivedRow(file, inv0, { rules: RULES });
    if (!r.row) return { why: r.why, mine: !!(file && file.inv && file.inv.scheme === 'MyInvois') && inv0 && String(inv0.issotrx) === 'N' };
    const have = trx.q("SELECT lhdn_einvoice_id AS id, documentno FROM lhdn_einvoice WHERE ad_client_id=? AND uuid=?", [inv0.ad_client_id, r.row.uuid])[0];
    if (have) return { twice: have.documentno };
    const tl = Number(inv0.totallines || 0), gt = Number(inv0.grandtotal || 0), env = { ad_client_id: inv0.ad_client_id, ad_org_id: inv0.ad_org_id };   // the tax total as E2 files it (lhdn_file.mjs)
    const e = ML.newRecord(trx, 'lhdn_einvoice', Object.assign({}, r.row, { taxtotal: Math.round((gt - tl) * 100) / 100 }, env)).saveEx();
    ML.newRecord(trx, 'lhdn_einvoicesource', Object.assign({ lhdn_einvoice_id: e.id(), ad_table_id: T_C_INVOICE, record_id: inv0.c_invoice_id, receiptno: r.row.documentno, totallines: tl, taxamt: Math.round((gt - tl) * 100) / 100, grandtotal: gt }, env)).saveEx();
    return { recorded: r.row.documentno, status: r.row.status, uuid: r.row.uuid };
  });
  const o = sv && sv.out;
  console.log('§EINV-RECEIVE record=' + record.id + ' ' + (o && o.recorded ? 'recorded=' + o.recorded + ' uuid=' + o.uuid + ' status=' + (o.status || '-') : o && o.twice ? 'twice=' + o.twice : 'not-recorded why="' + (o && o.why || (sv && sv.err) || '?') + '"') + ' committed=' + !!(sv && sv.committed));
  if (!sv || !sv.ok) return { text: 'Not recorded in the e-Invoice register (' + ((sv && sv.err) || 'no transaction') + ').' };
  if (o.recorded) return { text: 'Recorded in the e-Invoice register as a received e-invoice' + (o.status ? ' (LHDN status ' + RET.STATUS_WORDS[o.status] + ')' : ' (no LHDN status in this file: use the validation link)') + '.' };
  if (o.twice) return { text: 'Its MyInvois UUID is already in the e-Invoice register (' + o.twice + ').' };
  if (o.mine) return { text: 'Not recorded in the e-Invoice register: ' + o.why + '.' };   // a MyInvois purchase invoice we could not record: said; anything else stays silent
  return null;
}
export async function deactivate() {
  console.log('§EINV-SHELL stop dictionary removed by the host; tables ' + TABLES.join(',') + ' and their rows kept');
}
