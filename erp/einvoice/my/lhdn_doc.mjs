// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — lhdn_doc.mjs: PREPARE one e-invoice from a PLAIN facts object (L3, bim-compiler prompts/EINVOICE_MY.md §11.2 part 3, §11.5). The ONE document model: the UBL / JSON writer
//   (lhdn_ubl.mjs) and the portal's batch Excel (E3b) render the object made here. Witness: W-EINV-WRITE (erp/tests/witness_einv_write.js; W10 proves it runs with no ERP module loaded).
// PURE (§11.5, owner: "loosely coupled but tightly cohesive ... drop and forget kind of thing that can grow"): no SQL, no model layer, no window name, no clock. A source makes the facts - the books
//   (lhdn_facts_books.mjs) today, the PDF page later - and this file applies LHDN's rules: NA for no SST / TTX, state "Not Applicable" outside Malaysia, a unit only when LHDN lists it, receipts in
//   continuous chains, the consolidated buyer, the totals checked against what the source holds. A mandatory fact the source lacks is NEVER guessed: the document is refused and every missing fact named
//   as { fact (a stable key), label (plain words) } - each source adds where to type it.
// Money: erp/bigdecimal.js only (decimal strings in, decimal strings out); never a Number on an amount. Imports: ../einv_month.mjs and ../../bigdecimal.js only (W10 checks).
'use strict';
import { chains } from '../einv_month.mjs';

// BigDecimal: the page's own when loaded; in a browser import() runs the UMD file, which sets self.BigDecimal; in Node, require
const BD = globalThis.BigDecimal || (typeof self !== 'undefined' ? (await import('../../bigdecimal.js'), globalThis.BigDecimal) : (await import('module')).createRequire(import.meta.url)('../../bigdecimal.js'));
const HALF_UP = (BD.RoundingMode && BD.RoundingMode.HALF_UP) || 'HALF_UP';
const D = (v) => BD.of(v == null || String(v).trim() === '' ? '0' : String(v));
const money = (v) => D(v).setScale(2, HALF_UP).toString();
const num = (v) => D(v).toString();
const blank = (v) => v == null || String(v).trim() === '';
const str = (v) => (blank(v) ? null : String(v).trim());

// prepare(facts, { rules, codes, now: 'YYYY-MM-DDThh:mm:ssZ' }) -> { ok: true, doc } | { ok: false, missing: [{ fact, label }] }
export function prepare(facts, ctx) {
  const { rules, codes } = ctx, missing = [], f = facts || {};
  const need = (v, fact, label) => { if (blank(v)) { missing.push({ fact, label }); return null; } return String(v).trim(); };
  const inList = (v, list, fact, label) => { if (v != null && list.indexOf(String(v)) < 0) missing.push({ fact, label: label + ': "' + v + '" is not in LHDN\'s list' }); return v; };
  const codesOf = (pairs) => pairs.map((p) => (Array.isArray(p) ? p[0] : p));
  if (str(f.currency) !== 'MYR') missing.push({ fact: 'currency', label: 'An exchange rate to MYR (this document is in ' + f.currency + '; not written yet)' });
  const address = (a, who, whose) => {
    a = a || {}; const lines = (a.lines || []).filter((x) => !blank(x)).map((x) => String(x).trim());
    if (!lines.length) missing.push({ fact: who + '.address.lines', label: whose + ' address' });
    const st = a.countryIso2 === 'MY' ? need(a.state, who + '.address.state', whose + ' state') : (a.countryIso2 ? rules.stateNotApplicable.value : null);
    inList(st, codesOf(codes.states.value), who + '.address.state', whose + ' state');
    return { lines, city: need(a.city, who + '.address.city', whose + ' city'), postal: str(a.postal), state: st, country: need(a.country, who + '.address.country', whose + ' country (three-letter code)') };
  };
  const party = (p, who, whose, isSeller) => {
    p = p || {};
    const out = { name: need(p.name, who + '.name', whose + ' name'), tin: need(p.tin, who + '.tin', whose + ' tax number (TIN)'),
      idType: inList(need(p.idType, who + '.idType', whose + ' registration type (BRN, NRIC ...)'), codes.idTypes.value, who + '.idType', whose + ' registration type'),
      idNo: need(p.idNo, who + '.idNo', whose + ' registration number'), sst: str(p.sst) || 'NA', ttx: isSeller ? (str(p.ttx) || 'NA') : null,
      phone: need(p.phone, who + '.phone', whose + ' contact number'), email: str(p.email), address: address(p.address, who, whose) };
    if (isSeller) {
      out.msic = inList(need(p.msic, who + '.msic', whose + ' business activity code (MSIC)'), codes.msic.value, who + '.msic', whose + ' business activity code (MSIC)');
      out.activity = need(p.activity, who + '.activity', whose + ' business activity, in words');
    }
    return out;
  };
  const taxOf = (t) => {   // one tax of the source -> LHDN's type, rate, exemption (named when missing)
    t = t || {}; const key = 'tax:' + (t.name || '?');
    const type = inList(need(t.type, key + '.type', 'The LHDN tax type of tax "' + (t.name || '?') + '"'), codesOf(codes.taxTypes.value), key + '.type', 'The LHDN tax type of tax "' + (t.name || '?') + '"');
    const exemption = type === 'E' ? need(t.exemption, key + '.exemption', 'The LHDN tax exemption details of tax "' + (t.name || '?') + '"') : null;
    return { type, rate: money(t.rate), exemption };
  };
  const supplier = party(f.seller, 'seller', 'Your', true);
  let buyer, lines = [];
  if (f.consolidated) {
    const cb = rules.consolidatedBuyer.value;
    buyer = { name: cb.name, tin: rules.generalPublicTin.value, idType: cb.idType, idNo: cb.idNo, sst: cb.sst, ttx: cb.ttx, phone: cb.phone, email: cb.email,
      address: { lines: [cb.addressLine], city: null, postal: null, state: null, country: null } };
    const rs = f.receipts || [], byNo = {}; rs.forEach((r) => { byNo[String(r.no)] = r; });
    if (!rs.length) missing.push({ fact: 'document.sales', label: 'A sale in this e-invoice' });
    chains(rs.map((r) => String(r.no))).forEach((ch, k) => {
      const ss = ch.nos.map((n) => byNo[n]), sub = ss.reduce((a, r) => a.add(D(r.subtotal)), D('0')), groups = {};
      ss.forEach((r) => (r.taxes || []).forEach((tx) => { const t = taxOf(tx), key = t.type + '|' + t.rate;
        const g = groups[key] = groups[key] || { type: t.type, rate: t.rate, exemption: t.exemption, taxable: D('0'), amount: D('0') };
        g.taxable = g.taxable.add(D(tx.taxable)); g.amount = g.amount.add(D(tx.amount)); }));
      const taxes = Object.keys(groups).map((key) => { const g = groups[key]; return { type: g.type, rate: g.rate, taxable: g.type === '06' ? money('0') : money(g.taxable), amount: g.type === '06' ? money('0') : money(g.amount), exemption: g.exemption }; });
      lines.push({ id: String(k + 1), classification: rules.consolidatedClassification.value, description: ch.n === 1 ? 'Receipt ' + ch.from : 'Receipt ' + ch.from + ' - ' + ch.to,
        qty: '1', unit: null, price: money(sub), subtotal: money(sub), taxes, taxAmount: money(taxes.reduce((a, t) => a.add(D(t.amount)), D('0'))), receipts: ch.nos.slice() });
    });
  } else {
    buyer = party(f.buyer, 'buyer', 'The buyer\'s', false);
    if ((f.sales || 0) > 1) missing.push({ fact: 'document.oneSale', label: 'ONE sale in an individual e-invoice (it has ' + f.sales + ')' });
    if (!(f.lines || []).length) missing.push({ fact: 'document.lines', label: 'A line on the invoice' });
    (f.lines || []).forEach((l) => {
      const what = str(l.description) || ('line ' + l.id), key = 'line:' + what;
      const cls = inList(need(l.classification, key + '.classification', 'The LHDN classification of "' + what + '"'), codesOf(codes.classifications.value), key + '.classification', 'The LHDN classification of "' + what + '"');
      const t = taxOf(l.tax), amt = t.type === '06' ? money('0') : money(l.tax && l.tax.amount), taxable = t.type === '06' ? money('0') : money(l.subtotal);
      lines.push({ id: String(l.id), classification: cls, description: need(l.description, key + '.description', 'A description of line ' + l.id), qty: num(l.qty),
        unit: !blank(l.unit) && codes.units.value.indexOf(String(l.unit)) >= 0 ? String(l.unit) : null,
        price: num(l.price), subtotal: money(l.subtotal), taxes: [{ type: t.type, rate: t.rate, taxable, amount: amt, exemption: t.exemption }], taxAmount: amt });
    });
  }
  // the header: tax by TYPE, the totals - checked against what the source already holds
  const byType = {};
  lines.forEach((l) => l.taxes.forEach((t) => { const g = byType[t.type] = byType[t.type] || { type: t.type, taxable: D('0'), amount: D('0'), exemption: t.exemption }; g.taxable = g.taxable.add(D(t.taxable)); g.amount = g.amount.add(D(t.amount)); }));
  const taxes = Object.keys(byType).sort().map((k) => ({ type: k, taxable: money(byType[k].taxable), amount: money(byType[k].amount), exemption: byType[k].exemption }));
  const excl = lines.reduce((a, l) => a.add(D(l.subtotal)), D('0')), tax = lines.reduce((a, l) => a.add(D(l.taxAmount)), D('0')), incl = excl.add(tax);
  if (lines.length && f.books && (excl.compareTo(D(f.books.excl)) !== 0 || incl.compareTo(D(f.books.incl)) !== 0))
    missing.push({ fact: 'document.totals', label: 'Totals that agree with the source: lines ' + money(excl) + ' + tax ' + money(tax) + ' = ' + money(incl) + ', the source says ' + money(f.books.excl) + ' / ' + money(f.books.incl) });
  if (missing.length) { const seen = {}; return { ok: false, missing: missing.filter((m) => (seen[m.fact] ? false : (seen[m.fact] = true))) }; }   // a fact named once, however many receipts lack it
  const now = String(ctx.now);
  return { ok: true, doc: { number: String(f.number), type: String(f.kind || '01'), version: rules.documentVersion.value, issueDate: now.slice(0, 10), issueTime: now.slice(11, 19) + 'Z', currency: str(f.currency),
    consolidated: !!f.consolidated, period: f.consolidated && f.period ? { from: String(f.period.from).slice(0, 10), to: String(f.period.to).slice(0, 10) } : null, supplier, buyer, lines, taxes,
    totals: { excl: money(excl), tax: money(tax), incl: money(incl), payable: money(incl) } } };
}
