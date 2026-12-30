// baseline_fx.js — the "other document types post byte-identically" witnesses (post_allocation / post_gljournal / post_bankstatement / preview_is_posting) pin an older model_post. One legacy rule
// that baseline lacked is applied to it, so the identity is judged modulo EXACTLY that rule (the precedent is normASI): Doc_MatchInv.createMatchInvCostDetail :729-739 converts the invoice cost
// into the schema's currency. The seed's own legacy-written cost detail holds the converted amount (170 EUR for a 200 USD line); the old baseline rewrote it to 200. Found by W-P2P-UI (bim-compiler).
'use strict';
module.exports = function (src) {
  if (!src) return src;
  var at = '    if (!M.createInvoice(trx, as, mi.ad_org_id,', n = src.split(at).length - 1;
  if (n !== 1 || src.indexOf('AP Invoice not convertible') >= 0) { console.log('§BASELINE-FX not-applied marker=' + n); return src; }
  console.log('§BASELINE-FX applied: Doc_MatchInv :729-739 second-currency cost detail');
  return src.replace(at, "    if (String(as.c_currency_id) !== String(inv.c_currency_id)) { tAmt = T.convert(trx, tAmt, inv.c_currency_id, as.c_currency_id, inv.dateacct, inv.c_conversiontype_id, inv.ad_org_id); if (tAmt == null) { F.err = 'AP Invoice not convertible - ' + as.name; return false; } }\n" + at);
};
