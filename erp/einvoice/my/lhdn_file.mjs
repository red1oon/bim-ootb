// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — lhdn_file.mjs: the MALAYSIA pack's filing step (L3, bim-compiler prompts/EINVOICE_MY.md §9.1 parts 3-5). Files ONE completed sales invoice into the plugin's own record
//   (LHDN_EInvoice + LHDN_EInvoiceSource, §3): its own e-invoice (a buyer with a tax number, or over the limit) or the org's consolidated e-invoice of that month. Called by the after-Complete event
//   handler AND by the "Prepare e-Invoices" process - ONE function for both (AD-LAYER LAW: one implementation per responsibility). Writes through the model layer in the CALLER'S transaction (the
//   Complete's own op group, as legacy's DOC_AFTER_COMPLETE handler writes in the document's trx). Witness: W-EINV-MONTH. READ THE LOG: §EINV-FILE lines.
// What it reads from the books (extract only): the invoice row, its document type's DocBaseType, the org's country (AD_OrgInfo -> C_Location -> C_Country), the partner's TaxID, the currency's ISO code,
//   AD_SysConfig LHDN_EINVOICE_RELAXATION (org level, legacy MSysConfig.getValue(name, default, client, org) - MSysConfig.java:595-640, the query doc_poster.js sysConfig documents; default N = strict).
'use strict';
import { classify, monthOf } from '../einv_month.mjs';

const T_INVOICE = 318;   // AD_Table_ID of C_Invoice
const one = (trx, sql, p) => (trx.q(sql, p || [])[0] || null);

// orgCountry(trx, orgId) -> 'MY' | 'US' | null
export function orgCountry(trx, orgId) {
  const r = one(trx, 'SELECT c.countrycode AS cc FROM ad_orginfo i JOIN c_location l ON l.c_location_id=i.c_location_id JOIN c_country c ON c.c_country_id=l.c_country_id WHERE i.ad_org_id=?', [orgId]);
  return r ? String(r.cc) : null;
}
export function relaxation(trx, client, org) {
  let r = null; try { r = one(trx, "SELECT value FROM ad_sysconfig WHERE name='LHDN_EINVOICE_RELAXATION' AND ad_client_id IN (0,?) AND COALESCE(ad_org_id,0) IN (0,?) AND COALESCE(isactive,'Y')='Y' ORDER BY ad_client_id DESC, COALESCE(ad_org_id,0) DESC", [client, org]); } catch (e) { r = null; }
  return !!r && /^y$/i.test(String(r.value));
}

// fileSale(trx, ML, inv, rules, say) -> { filed: bool, skip?: reason, kind?, why?, flags?, einv? }. Never throws for a business reason; a fault throws to the caller (the handler catches it).
export function fileSale(trx, ML, inv, rules, say) {
  say = say || (() => {});
  if (String(inv.issotrx) !== 'Y') return { filed: false, skip: 'not a sale' };
  // no DocStatus test here: legacy fires DOC_AFTER_COMPLETE inside completeIt, BEFORE DocumentEngine sets CO (the handler's caller IS the completion); the period process selects CO/CL itself
  const dt = one(trx, 'SELECT docbasetype FROM c_doctype WHERE c_doctype_id=?', [inv.c_doctype_id || inv.c_doctypetarget_id]);
  if (!dt || dt.docbasetype !== 'ARI') return { filed: false, skip: 'document type ' + (dt && dt.docbasetype) + ' (E2 files ARI invoices only)' };
  const cc = orgCountry(trx, inv.ad_org_id); if (cc !== 'MY') return { filed: false, skip: 'org ' + inv.ad_org_id + ' is not in Malaysia (' + cc + ')' };
  // the plugin's own rows are read with trx.find (the base overlaid with THIS transaction's pending writes): a period run files many sales in ONE transaction, so a plain query would miss the month's
  //   e-invoice made a moment ago and make a second one (model_layer.js Trx.find)
  const have = trx.find('lhdn_einvoicesource', { ad_table_id: T_INVOICE, record_id: inv.c_invoice_id })[0];
  if (have) return { filed: false, skip: 'already filed', einv: have.lhdn_einvoice_id };
  const bp = one(trx, 'SELECT taxid FROM c_bpartner WHERE c_bpartner_id=?', [inv.c_bpartner_id]) || {}, cur = one(trx, 'SELECT iso_code FROM c_currency WHERE c_currency_id=?', [inv.c_currency_id]) || {};
  const relax = relaxation(trx, inv.ad_client_id, inv.ad_org_id);
  const c = classify({ buyerTaxId: bp.taxid, grandTotal: inv.grandtotal, currency: cur.iso_code, date: inv.dateinvoiced }, { relaxation: relax }, rules);
  const tl = Number(inv.totallines || 0), gt = Number(inv.grandtotal || 0), tax = Math.round((gt - tl) * 100) / 100, env = { ad_client_id: inv.ad_client_id, ad_org_id: inv.ad_org_id };
  let einvId;
  if (c.kind === 'individual') {
    const e = ML.newRecord(trx, 'lhdn_einvoice', Object.assign({ documentno: inv.documentno, dockind: '01', issotrx: 'Y', isconsolidated: 'N', datefrom: inv.dateinvoiced, dateto: inv.dateinvoiced,
      buyertin: c.why === 'buyer-tax-id' ? String(bp.taxid).trim() : null, c_currency_id: inv.c_currency_id, totallines: tl, taxtotal: tax, grandtotal: gt, status: 'PR' }, env)).saveEx();
    einvId = e.id();
  } else {
    const m = monthOf(inv.dateinvoiced), open = trx.find('lhdn_einvoice', { ad_client_id: inv.ad_client_id, ad_org_id: inv.ad_org_id, isconsolidated: 'Y', datefrom: m.from, c_currency_id: inv.c_currency_id, status: 'PR' })[0];
    // E3b (EINVOICE_MY §13.1 part 5): a month whose consolidated e-invoice was already filed gets a SECOND one for a late sale - numbered -2, -3 ... (eInvoiceNumber must be unique in a batch file)
    const before = open ? 0 : trx.find('lhdn_einvoice', { ad_client_id: inv.ad_client_id, ad_org_id: inv.ad_org_id, isconsolidated: 'Y', datefrom: m.from, c_currency_id: inv.c_currency_id }).length;
    if (open) einvId = open.lhdn_einvoice_id;
    else einvId = ML.newRecord(trx, 'lhdn_einvoice', Object.assign({ documentno: 'CONS-' + m.key + '-' + inv.ad_org_id + (before ? '-' + (before + 1) : ''), dockind: '01', issotrx: 'Y', isconsolidated: 'Y', datefrom: m.from, dateto: m.to,   // the supplier's own number for the month's consolidated e-invoice (§9.1: its form is ours, LHDN only asks it to be unique)
      buyertin: rules.generalPublicTin.value, c_currency_id: inv.c_currency_id, totallines: 0, taxtotal: 0, grandtotal: 0, status: 'PR' }, env)).saveEx().id();
  }
  ML.newRecord(trx, 'lhdn_einvoicesource', Object.assign({ lhdn_einvoice_id: einvId, ad_table_id: T_INVOICE, record_id: inv.c_invoice_id, receiptno: inv.documentno, totallines: tl, taxamt: tax, grandtotal: gt }, env)).saveEx();
  if (c.kind === 'consolidated') {   // the month's totals = the sum of its sources (re-read, the trx's own view includes the row just written)
    const src = trx.find('lhdn_einvoicesource', { lhdn_einvoice_id: einvId }), sum = (k) => src.reduce((a, r) => a + Math.round(Number(r[k] || 0) * 100), 0) / 100;
    ML.po(trx, 'lhdn_einvoice', einvId).set('totallines', sum('totallines')).set('taxtotal', sum('taxamt')).set('grandtotal', sum('grandtotal')).saveEx();
  }
  say('§EINV-FILE invoice=' + inv.documentno + ' kind=' + c.kind + ' why=' + c.why + ' einv=' + einvId + (c.flags.length ? ' flags=' + c.flags.join(';') : '') + ' relaxation=' + (relax ? 'Y' : 'N'));
  return { filed: true, kind: c.kind, why: c.why, flags: c.flags, einv: einvId };
}
