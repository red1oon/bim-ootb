// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — einv_month.mjs: the COUNTRY-NEUTRAL core of the e-invoice plugin (L2, bim-compiler prompts/EINVOICE_MY.md §2.1, §9.1 part 2). Pure: no database, no clock, no country
//   constant - the country's rules come in as data (erp/einvoice/my/lhdn_rules.json). Witness: W-EINV-MONTH (erp/tests/witness_einv_month.js) M5, M9.
'use strict';
const cents = (v) => Math.round(Number(v == null ? 0 : v) * 100);

// classify(sale, org, rules): sale = { buyerTaxId, grandTotal, currency (ISO), date 'YYYY-MM-DD...' }; org = { relaxation: bool }; rules = the country file.
//   -> { kind: 'individual' | 'consolidated', why, flags[] }. The order of the rules is S §3.6 / §3.7 / §16 (EINVOICE_MY §0.2): a buyer with a tax number gets its own; a sale above the
//   per-transaction limit gets its own unless the relaxation lets it be consolidated; everything else is consolidated. A limit in one currency is judged only on a sale in that currency (flagged otherwise).
export function classify(sale, org, rules) {
  const flags = [], lim = rules.perTransactionLimit, d = String(sale.date || '').slice(0, 10);
  const relaxed = !!(org && org.relaxation) && d !== '' && d <= rules.relaxationUntil.value;
  if (org && org.relaxation && !relaxed) flags.push('relaxation-ended');
  if (sale.buyerTaxId != null && String(sale.buyerTaxId).trim() !== '') return { kind: 'individual', why: 'buyer-tax-id', flags };
  let over = false;
  if (sale.currency === lim.currency) { over = d >= lim.from && cents(sale.grandTotal) > cents(lim.value); }
  else flags.push('not-' + lim.currency.toLowerCase() + ': the ' + lim.currency + ' ' + lim.value + ' limit is not judged');
  if (over && !relaxed) return { kind: 'individual', why: 'over-limit', flags };
  if (over && relaxed) flags.push('over-limit-relaxed');
  return { kind: 'consolidated', why: 'no-buyer-tax-id', flags };
}

// monthOf('2026-11-05 00:00:00') -> { from: '2026-11-01 00:00:00', to: '2026-11-30 00:00:00', key: '2026-11' } (calendar arithmetic only)
export function monthOf(date) {
  const y = Number(String(date).slice(0, 4)), m = Number(String(date).slice(5, 7)), last = new Date(Date.UTC(y, m, 0)).getUTCDate(), mm = String(m).padStart(2, '0');
  return { from: y + '-' + mm + '-01 00:00:00', to: y + '-' + mm + '-' + String(last).padStart(2, '0') + ' 00:00:00', key: y + '-' + mm };
}

// chains(receiptNos) -> the CONTINUOUS runs (S §3.6.3(b): "one line per continuous chain of receipt numbers; a break starts a new line"): same prefix, consecutive integer tail, in number order.
//   A number with no integer tail is a chain of its own. -> [{ prefix, from, to, n, nos[] }]
export function chains(receiptNos) {
  const parse = (s) => { const m = /^(.*?)(\d+)$/.exec(String(s)); return m ? { s: String(s), p: m[1], n: Number(m[2]), w: m[2].length } : { s: String(s), p: String(s), n: null }; };
  const xs = receiptNos.map(parse).sort((a, b) => a.p < b.p ? -1 : a.p > b.p ? 1 : (a.n == null ? 0 : a.n) - (b.n == null ? 0 : b.n)), out = [];
  xs.forEach((x) => { const c = out[out.length - 1]; if (c && x.n != null && c.prefix === x.p && c.last != null && x.n === c.last + 1) { c.to = x.s; c.last = x.n; c.n++; c.nos.push(x.s); } else out.push({ prefix: x.p, from: x.s, to: x.s, last: x.n, n: 1, nos: [x.s] }); });
  return out.map((c) => ({ prefix: c.prefix, from: c.from, to: c.to, n: c.n, nos: c.nos }));
}
