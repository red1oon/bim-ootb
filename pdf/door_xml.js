// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// door_xml.js - a PDF that carries its own invoice data (Factur-X / ZUGFeRD / UBL, pdf/invoice_xml.js) is drafted from THAT data: judge it, decide which side we are, build what the ERP's sheet door takes. PURE (node + browser, UMD).
// Implementing bim-compiler prompts/SHEET_FRONT_DOOR.md §40 rules (2)-(6), §48.3 rules (3) + (6) (MyInvois types and tax types) and §42 (a supplier invoice keeps the tax printed on it: taxFor) - Witness: W-XML-DROP (erp/tests/witness_xml_drop.js).
// The engine's logic is NOT touched (§42 only lets its template name two more of legacy's own I_Invoice columns, C_Tax_ID and TaxAmt): the data becomes exactly what a marked page becomes (an erp/sheet_door.js template + its cells), so the draft goes through the same Import Invoice, the same dialog, the same checks (SHEET_FRONT_DOOR.md §29, §34.3).
// EXTRACT ONLY: every value is the data's own; nothing is defaulted. What the ERP cannot hold is REFUSED in words, never approximated (a line allowance, a document allowance, a price base quantity that is no exact unit price).
// THE DATA'S OWN ARITHMETIC (rule 3) is EN 16931-1 (CEN, 2017), the business rules BR-CO-* and the semantic definition of BT-131 - cited at each check below. Exact decimals (erp/sheet_door.js dec*), never floats.
// API: judge(SD, inv) -> { ok, words, rule, ran } ; side(inv, ours) -> { ok, side, words } ; taxFor(SD, inv, books) -> { ok, words, rule, lines:[{ taxId, taxAmt, cents }] } (SHEET_FRONT_DOOR.md §42, a supplier invoice only) ; plan(SD, inv, sideKey, tax?) -> { tpl, cells, partner } ; marksAgree(SD, tpl, R, inv, sideKey) -> { ok, words, role }
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./door_roles.js'), require('./door_marks.js'), require('./invoice_xml.js')); else root.DoorXml = factory(root.DoorRoles, root.DoorMarks, root.InvoiceXml); })(typeof self !== 'undefined' ? self : this, function (ROLES, DM, IX) {
  'use strict';
  var STATUS = 'Z0';

  // ── exact decimals on the engine's { n: BigInt, s: scale } (erp/sheet_door.js dec / decAdd / decMul / decRound2 / decEq / decStr) ──
  function strict(v) { return v != null && /^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(String(v).trim()); }   // a figure in XML is plain digits: SheetDoor.dec would read "1,5" as 15, so the data is checked first
  function neg(d) { return { n: -d.n, s: d.s }; }
  function ten(k) { return BigInt(10) ** BigInt(k); }
  function divExact(a, b) {   // a / b as an exact decimal (up to 8 more places), null when it does not divide
    if (b.n === BigInt(0)) return null;
    for (var k = 0; k <= 8; k++) { var num = a.n * ten(b.s + k), den = b.n * ten(a.s); if (num % den === BigInt(0)) return { n: num / den, s: k }; }
    return null;
  }
  function say(SD, d) { return SD.decStr(d); }
  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().toLowerCase(); }
  function normTax(s) { var t = String(s == null ? '' : s).replace(/[^A-Za-z0-9]/g, '').toUpperCase(); return t.length >= 4 ? t : ''; }   // a VAT id without spaces, dots or dashes; the demo books' "?" is no id
  function itemOf(l, i) { return 'line ' + (l.id || (i + 1)); }

  // ── rule (2) + (3): refuse the data that has no lines, then the data that does not add up by its own arithmetic. The FIRST failing rule is named. ──
  function judge(SD, inv) {
    var ran = {}, out = function (rule, words) { return { ok: false, rule: rule, words: words, ran: ran }; }, L = inv.lines || [], i, l;
    if (inv.scheme === 'MyInvois' && ['01', '11'].indexOf(String(inv.typeCode)) < 0) return out('myinvois-type', 'This is a MyInvois ' + IX.MYINVOIS_TYPES[inv.typeCode] + ' (type ' + inv.typeCode + '); the ERP drafts invoices from data, not credit notes, debit notes or refund notes.');   // §48.3 rule 3: LHDN's own list
    if (inv.myinvois && inv.myinvois.status && String(inv.myinvois.status).toLowerCase() !== 'valid') return out('myinvois-status', 'LHDN\'s status of this e-invoice is ' + inv.myinvois.status + '; only a Valid e-invoice is drafted.');   // §48.3 rule 4
    if (IX.CREDIT.indexOf(String(inv.typeCode)) >= 0) return out('type', 'This invoice\'s data is a credit note (document type ' + inv.typeCode + '); the ERP drafts invoices from data, not credit notes. Mark it on the PDF page.');
    if (!L.length) return out('no-lines', 'This invoice\'s data has no lines; mark it on the PDF page.');   // rule (2), in the spec's own words (MINIMUM / BASIC WL carry no line items)
    // what EN 16931 makes mandatory and the draft needs: BR-02 number, BR-03 date, BR-05 currency, BR-06 seller name, BR-07 buyer name; per line BR-22 quantity, BR-24 net amount, BR-25 item name, BR-26 net price
    var head = [['number', 'BR-02', 'invoice number'], ['date', 'BR-03', 'issue date'], ['currency', 'BR-05', 'currency']];
    for (i = 0; i < head.length; i++) if (!inv[head[i][0]]) return out(head[i][1], 'The invoice data has no ' + head[i][2] + ' (' + head[i][1] + '); mark it on the PDF page.');
    if (!inv.seller || !inv.seller.name) return out('BR-06', 'The invoice data has no seller name (BR-06); mark it on the PDF page.');
    if (!inv.buyer || !inv.buyer.name) return out('BR-07', 'The invoice data has no buyer name (BR-07); mark it on the PDF page.');
    var q = [], p = [], a = [], bases = [];
    for (i = 0; i < L.length; i++) {
      l = L[i];
      var need = [['qty', 'BR-22', 'quantity'], ['amount', 'BR-24', 'net amount'], ['price', 'BR-26', 'net price']];
      for (var k = 0; k < need.length; k++) if (!strict(l[need[k][0]])) return out(need[k][1], 'The invoice data has no ' + need[k][2] + ' for ' + itemOf(l, i) + ' (' + need[k][1] + '); mark it on the PDF page.');
      if (!l.name && !l.sellerCode && !l.buyerCode && !l.standardCode) return out('BR-25', 'The invoice data has no item name for ' + itemOf(l, i) + ' (BR-25); mark it on the PDF page.');
      var base = l.baseQty == null ? { n: BigInt(1), s: 0 } : (strict(l.baseQty) ? SD.dec(l.baseQty) : undefined), freePrice = SD.dec(l.price).n === BigInt(0);   // a price of nothing is nothing per any base (an Odoo section line carries 0.00 / 0.00)
      if (!freePrice && (base === undefined || base.n <= BigInt(0))) return out('BT-149', 'The invoice data gives an item price base quantity for ' + itemOf(l, i) + ' that is not a positive number (BT-149); mark it on the PDF page.');
      q.push(SD.dec(l.qty)); a.push(SD.dec(l.amount)); p.push(freePrice ? SD.dec(l.price) : null); bases.push(freePrice ? { n: BigInt(1), s: 0 } : base);
    }
    // BT-131: the Invoice line net amount = quantity x (net price / price base quantity) + line charges - line allowances, rounded to two decimals (EN 16931-1 semantic model, BT-131). Exact: a rational, rounded once.
    ran.line = 'ran';
    for (i = 0; i < L.length; i++) {
      var P0 = SD.dec(L[i].price), B = bases[i], num = q[i].n * P0.n * ten(B.s), den = B.n * ten(q[i].s + P0.s);   // quantity x price / base, as num / den
      (L[i].allowanceCharges || []).forEach(function (x) { if (strict(x.amount)) { var ac = SD.dec(x.amount); num = num * ten(ac.s) + (x.charge ? ac.n : -ac.n) * den; den = den * ten(ac.s); } });
      var x100 = num * BigInt(100), qq = x100 / den, rr = x100 % den; if (rr < 0) rr = -rr; if (rr * BigInt(2) >= (den < 0 ? -den : den)) qq += x100 < 0 ? BigInt(-1) : BigInt(1);
      var calc = { n: qq, s: 2 };
      if (!SD.decEq(calc, a[i])) return out('BT-131', 'The invoice data does not add up: ' + itemOf(L[i], i) + ' has a net amount of ' + say(SD, a[i]) + ' (BT-131), but its quantity x price' + (L[i].baseQty != null && !(strict(L[i].baseQty) && SD.decEq(SD.dec(L[i].baseQty), { n: BigInt(1), s: 0 })) ? ' / price base quantity ' + L[i].baseQty : '') + ' gives ' + say(SD, calc) + '.');
      if (!p[i]) { p[i] = divExact(P0, B); if (!p[i]) return out('BT-149', 'The price of ' + itemOf(L[i], i) + ' is per ' + L[i].baseQty + ' units, which does not make an exact price for one (BT-146 / BT-149); mark it on the PDF page.'); }
    }
    var sum = a.reduce(function (s, x) { return SD.decAdd(s, x); }, { n: BigInt(0), s: 0 });
    var zero = { n: BigInt(0), s: 0 }, d = function (v) { return strict(v) ? SD.dec(v) : null; }, has = function (v) { return v != null; };
    var bad = function (v) { return has(v) && !strict(v); };
    var amts = ['lineTotal', 'allowanceTotal', 'chargeTotal', 'taxBasis', 'tax', 'grand', 'prepaid', 'rounding', 'due'];
    for (i = 0; i < amts.length; i++) if (bad(inv[amts[i]])) return out('amount', 'The invoice data holds "' + inv[amts[i]] + '" where an amount belongs (' + amts[i] + '); mark it on the PDF page.');
    // BR-CO-10: Sum of Invoice line net amount (BT-106) = sum of Invoice line net amount (BT-131)
    if (!has(inv.lineTotal)) return out('BR-CO-10', 'The invoice data does not say the sum of its line net amounts (BT-106), so BR-CO-10 cannot be checked; mark it on the PDF page.');
    ran['BR-CO-10'] = 'ran'; var lt = d(inv.lineTotal);
    if (!SD.decEq(sum, lt)) return out('BR-CO-10', 'The invoice data does not add up: BR-CO-10 - its lines add up to ' + say(SD, sum) + ', but it says the sum of line net amounts is ' + say(SD, lt) + '.');
    // BR-CO-11 / BR-CO-12: the document-level allowance (BT-107) / charge (BT-108) totals = the sum of the document-level allowances (BT-92) / charges (BT-99)
    var sumAC = function (charge) { return (inv.docAllowanceCharges || []).filter(function (x) { return !!x.charge === charge && strict(x.amount); }).reduce(function (s, x) { return SD.decAdd(s, SD.dec(x.amount)); }, zero); };
    var allow = sumAC(false), chg = sumAC(true), nAllow = (inv.docAllowanceCharges || []).filter(function (x) { return !x.charge; }).length, nChg = (inv.docAllowanceCharges || []).filter(function (x) { return !!x.charge; }).length;
    if (nAllow || has(inv.allowanceTotal)) { ran['BR-CO-11'] = 'ran'; var at = has(inv.allowanceTotal) ? d(inv.allowanceTotal) : zero; if (!SD.decEq(allow, at)) return out('BR-CO-11', 'The invoice data does not add up: BR-CO-11 - its document-level allowances add up to ' + say(SD, allow) + ', but it says ' + say(SD, at) + ' (BT-107).'); }
    if (nChg || has(inv.chargeTotal)) { ran['BR-CO-12'] = 'ran'; var ct = has(inv.chargeTotal) ? d(inv.chargeTotal) : zero; if (!SD.decEq(chg, ct)) return out('BR-CO-12', 'The invoice data does not add up: BR-CO-12 - its document-level charges add up to ' + say(SD, chg) + ', but it says ' + say(SD, ct) + ' (BT-108).'); }
    // BR-CO-13: Invoice total amount without VAT (BT-109) = sum of line net amounts (BT-106) - document-level allowances (BT-107) + document-level charges (BT-108)
    var a107 = has(inv.allowanceTotal) ? d(inv.allowanceTotal) : zero, c108 = has(inv.chargeTotal) ? d(inv.chargeTotal) : zero;
    if (!has(inv.taxBasis)) return out('BR-CO-13', 'The invoice data does not say its total without VAT (BT-109), so BR-CO-13 cannot be checked; mark it on the PDF page.');
    ran['BR-CO-13'] = 'ran'; var net = SD.decAdd(SD.decAdd(lt, neg(a107)), c108), tb = d(inv.taxBasis);
    if (!SD.decEq(net, tb)) return out('BR-CO-13', 'The invoice data does not add up: BR-CO-13 - its lines less allowances plus charges give ' + say(SD, net) + ', but it says the total without VAT is ' + say(SD, tb) + ' (BT-109).');
    // BR-CO-14: Invoice total VAT amount (BT-110) = sum of VAT category tax amounts (BT-117)
    var taxes = inv.taxes || [];
    if (has(inv.tax) && taxes.length && taxes.every(function (t) { return strict(t.amount); })) {
      ran['BR-CO-14'] = 'ran'; var st = taxes.reduce(function (s, t) { return SD.decAdd(s, SD.dec(t.amount)); }, zero), t110 = d(inv.tax);
      if (!SD.decEq(st, t110)) return out('BR-CO-14', 'The invoice data does not add up: BR-CO-14 - its VAT breakdown adds up to ' + say(SD, st) + ', but it says the total VAT is ' + say(SD, t110) + ' (BT-110).');
    }
    // BR-CO-15: Invoice total amount with VAT (BT-112) = total without VAT (BT-109) + total VAT amount (BT-110)
    if (!has(inv.grand)) return out('BR-CO-15', 'The invoice data does not say its total with VAT (BT-112), so BR-CO-15 cannot be checked; mark it on the PDF page.');
    ran['BR-CO-15'] = 'ran'; var gr = SD.decAdd(tb, has(inv.tax) ? d(inv.tax) : zero), g112 = d(inv.grand);
    if (!SD.decEq(gr, g112)) return out('BR-CO-15', 'The invoice data does not add up: BR-CO-15 - the total without VAT plus the VAT gives ' + say(SD, gr) + ', but it says the total with VAT is ' + say(SD, g112) + ' (BT-112).');
    // BR-CO-16: Amount due for payment (BT-115) = total with VAT (BT-112) - paid amount (BT-113) + rounding amount (BT-114)
    if (has(inv.due)) {
      ran['BR-CO-16'] = 'ran'; var du = SD.decAdd(SD.decAdd(g112, has(inv.prepaid) ? neg(d(inv.prepaid)) : zero), has(inv.rounding) ? d(inv.rounding) : zero), d115 = d(inv.due);
      if (!SD.decEq(du, d115)) return out('BR-CO-16', 'The invoice data does not add up: BR-CO-16 - the total with VAT less what was paid plus rounding gives ' + say(SD, du) + ', but it says the amount due is ' + say(SD, d115) + ' (BT-115).');
    }
    // BR-CO-17: VAT category tax amount (BT-117) = VAT category taxable amount (BT-116) x (VAT category rate (BT-119) / 100), rounded to two decimals
    var n17 = 0;
    for (i = 0; i < taxes.length; i++) {
      var t = taxes[i]; if (!strict(t.basis) || !strict(t.amount) || !strict(t.rate)) continue; n17++;
      var prod = SD.decMul(SD.dec(t.basis), SD.dec(t.rate)), cat = SD.decRound2({ n: prod.n, s: prod.s + 2 });
      if (!SD.decEq(cat, SD.dec(t.amount))) return out('BR-CO-17', 'The invoice data does not add up: BR-CO-17 - ' + say(SD, SD.dec(t.basis)) + ' at ' + say(SD, SD.dec(t.rate)) + ' % is ' + say(SD, cat) + ' VAT, but it says ' + say(SD, SD.dec(t.amount)) + ' (BT-117).');
    }
    if (n17) ran['BR-CO-17'] = 'ran';
    // a total below zero is a credit in all but its type code (a corrected invoice 384 that refunds): Import Invoice leaves such a document Drafted with no document type (measured: DR, "** New **"), not In Progress - so it is refused, never drafted as an invoice
    var tot = [['lineTotal', lt], ['taxBasis', tb], ['grand', g112]].filter(function (x) { return x[1].n < BigInt(0); })[0];
    if (tot) return out('negative', 'This invoice\'s data totals a negative amount (' + say(SD, tot[1]) + '): that is a credit in all but its type code, and the ERP drafts invoices, not credits; mark it on the PDF page.');
    // what the ERP draft cannot hold is refused by name, never approximated: its line is quantity x price (Import Invoice), and it has no document-level allowance
    for (i = 0; i < L.length; i++) if ((L[i].allowanceCharges || []).some(function (x) { return strict(x.amount) && SD.dec(x.amount).n !== BigInt(0); })) return out('line-allowance', 'The invoice data gives ' + itemOf(L[i], i) + ' an allowance or charge of its own (BG-27 / BG-28), which the ERP draft has no field for; mark it on the PDF page.');
    var docAC = (inv.docAllowanceCharges || []).filter(function (x) { return strict(x.amount) && SD.dec(x.amount).n !== BigInt(0); })[0];
    if (docAC) return out('doc-allowance', 'The invoice data carries a document-level ' + (docAC.charge ? 'charge' : 'allowance') + ' of ' + say(SD, SD.dec(docAC.amount)) + ' (BG-' + (docAC.charge ? '21' : '20') + '), which the ERP draft has no line for; mark it on the PDF page.');
    return { ok: true, rule: null, words: null, ran: ran, unit: p, sum: sum };
  }


  // ── §42: a SUPPLIER invoice keeps the tax printed on it. Each line names its VAT category and rate (EN 16931 BT-151 / BT-152); the books' own C_Tax with that rate is chosen; each line's TaxAmt = net x rate rounded to the currency; the cents that the data's per-rate VAT total
  //   (BG-23: BT-116 basis, BT-117 amount) differs from the sum of its lines go on that rate's LAST line, so the draft's tax per rate equals BT-117 and its grand total equals BT-112. The staged columns are legacy's own: C_Tax_ID (ImportInvoice.java:763-764) and TaxAmt, which overrides the
  //   computed line tax (:771-772; a purchase line's non-zero TaxAmt is kept by MInvoiceLine.beforeSave :943-946 and summed by MInvoiceTax.calculateTaxFromLines :298-361). books = { taxes:[{ id, name, rate, exempt:'Y'|'N', summary:'Y'|'N', active:'Y'|'N' }] (the client's C_Tax rows), precision (the currency's StdPrecision) }. ──
  function roundP(d, p) {   // HALF_UP to p places on { n, s } (java.math.RoundingMode.HALF_UP, as MTax.calculateTax rounds the line tax)
    if (d.s <= p) return { n: d.n * ten(p - d.s), s: p };
    var f = ten(d.s - p), q = d.n / f, r = d.n % f; if (r < 0) r = -r;
    if (r * BigInt(2) >= f) q += d.n < 0 ? BigInt(-1) : BigInt(1);
    return { n: q, s: p };
  }
  function pct(SD, rate) { var t = SD.decStr(SD.dec(rate)); return t.indexOf('.') < 0 ? t : t.replace(/0+$/, '').replace(/\.$/, ''); }   // 19.00 -> "19", 7.5 -> "7.5"
  var EXEMPT = ['E', 'G', 'K', 'O', '06'];   // + LHDN MyInvois tax type 06 "Not Applicable" (sdk.myinvois.hasil.gov.my/codes/tax-types/; its E is the same letter as UNTDID's; no MyInvois code collides with UNTDID 5305) - §48.3 rule 6   // UNTDID 5305 categories that are exempt / not charged / outside scope: where the books mark a tax IsTaxExempt, such a category prefers it; S, Z, AE, L, M prefer the taxes that are not
  function taxFor(SD, inv, books) {
    var L = inv.lines || [], bd = inv.taxes || [], no = function (rule, words) { return { ok: false, rule: rule, words: words }; }, zero = { n: BigInt(0), s: 0 }, i, groups = [], by = {};
    var prec = books && books.precision != null ? Number(books.precision) : 2;
    for (i = 0; i < L.length; i++) {
      var l = L[i];
      if (!l.vatCat || !strict(l.vatRate)) return no('BT-152', 'The invoice data gives no VAT category and rate for ' + itemOf(l, i) + ' (BT-151 / BT-152), so its tax cannot be kept; mark it on the PDF page.');
      var key = String(l.vatCat).toUpperCase() + '|' + SD.decStr(SD.dec(l.vatRate)), g = by[key];
      if (!g) { g = by[key] = { cat: String(l.vatCat).toUpperCase(), rate: SD.dec(l.vatRate), idx: [], net: zero }; groups.push(g); }
      g.idx.push(i); g.net = SD.decAdd(g.net, SD.dec(l.amount));
    }
    var used = {}, rows = [];   // rows: the breakdown rows in use, each with the groups it covers
    for (var gi = 0; gi < groups.length; gi++) {   // the data's own breakdown line for this category and rate (BG-23); MyInvois groups its breakdown by tax TYPE only, no rate (§48.3 rule 6b): then the ONE row of that category with no rate covers every line of it
      var G = groups[gi], hits = bd.filter(function (t) { return String(t.category || '').toUpperCase() === G.cat && strict(t.rate) && SD.decEq(SD.dec(t.rate), G.rate); });
      if (!hits.length) { var byCat = bd.filter(function (t) { return String(t.category || '').toUpperCase() === G.cat && (t.rate == null || String(t.rate).trim() === ''); }); if (byCat.length === 1) hits = byCat; }
      if (hits.length !== 1) return no('BG-23', 'The invoice data has ' + (hits.length ? 'more than one' : 'no') + ' VAT breakdown for category ' + G.cat + ' at ' + pct(SD, SD.decStr(G.rate)) + ' % (BG-23), so its tax cannot be kept; mark it on the PDF page.');
      var h = hits[0], hi = bd.indexOf(h); G.bd = h;
      if (!used[hi]) { used[hi] = { bd: h, groups: [], net: zero, rated: strict(h.rate) }; rows.push(used[hi]); }
      used[hi].groups.push(G); used[hi].net = SD.decAdd(used[hi].net, G.net);
    }
    for (var ri = 0; ri < rows.length; ri++) {
      var RW = rows[ri], h0 = RW.bd, what = RW.rated ? 'at ' + pct(SD, SD.decStr(SD.dec(h0.rate))) + ' %' : 'for category ' + h0.category;
      if (!strict(h0.basis) || !strict(h0.amount)) return no('BT-117', 'The invoice data\'s VAT breakdown ' + what + ' holds no readable taxable amount or tax amount (BT-116 / BT-117); mark it on the PDF page.');
      if (!SD.decEq(SD.dec(h0.basis), RW.net)) return no('BT-116', 'The invoice data does not add up: its lines ' + what + ' add up to ' + SD.decStr(RW.net) + ', but its VAT breakdown says the taxable amount is ' + SD.decStr(SD.dec(h0.basis)) + ' (BT-116).');
    }
    for (i = 0; i < bd.length; i++) if (!used[i] && ((strict(bd[i].basis) && SD.dec(bd[i].basis).n !== BigInt(0)) || (strict(bd[i].amount) && SD.dec(bd[i].amount).n !== BigInt(0)))) return no('BG-23', 'The invoice data\'s VAT breakdown names category ' + bd[i].category + (strict(bd[i].rate) ? ' at ' + pct(SD, bd[i].rate) + ' %' : '') + ', which no line carries (BG-23); mark it on the PDF page.');
    // the books' tax for each rate: exactly one
    var taxes = (books && books.taxes || []).filter(function (t) { return String(t.active == null ? 'Y' : t.active) !== 'N' && String(t.summary || 'N') !== 'Y' && strict(t.rate); }), out = L.map(function () { return null; });
    for (gi = 0; gi < groups.length; gi++) {
      var Gx = groups[gi], at = taxes.filter(function (t) { return SD.decEq(SD.dec(t.rate), Gx.rate); }), want = EXEMPT.indexOf(Gx.cat) >= 0 ? 'Y' : 'N', pick = at.filter(function (t) { return String(t.exempt || 'N') === want; });
      if (at.length > 1 && pick.length >= 1) at = pick;   // narrowed by the category only where the books mark it
      var rt = pct(SD, SD.decStr(Gx.rate));
      if (!at.length) return no('tax-none', 'Your books have no tax at ' + rt + ' %: add it in the Tax window, then drop the file again.');
      if (at.length > 1) return no('tax-many', 'Your books have more than one tax at ' + rt + ' % (' + at.map(function (t) { return t.name; }).join(', ') + '): the ERP cannot tell which one this invoice means. Keep one of them active in the Tax window, then drop the file again.');
      Gx.idx.forEach(function (ix) {
        var m = SD.decMul(SD.dec(L[ix].amount), Gx.rate), ta = roundP({ n: m.n, s: m.s + 2 }, prec);   // net x rate / 100, rounded once to the currency's precision
        out[ix] = { taxId: at[0].id, taxAmt: ta };
      });
    }
    rows.forEach(function (RW) {   // the cents the breakdown row differs from the sum of the lines it covers: on the LAST of those lines
      var ix = [].concat.apply([], RW.groups.map(function (g) { return g.idx; })), last = Math.max.apply(null, ix), sum = ix.reduce(function (s, k) { return SD.decAdd(s, out[k].taxAmt); }, zero);
      var diff = SD.decAdd(SD.dec(RW.bd.amount), neg(sum)); out[last].taxAmt = SD.decAdd(out[last].taxAmt, diff); out[last].cents = diff;
    });
    return { ok: true, lines: out.map(function (x) { return { taxId: x.taxId, taxAmt: SD.decStr(x.taxAmt), cents: x.cents && x.cents.n !== BigInt(0) ? SD.decStr(x.cents) : '0' }; }) };
  }

  // ── rule (4): which side are we? ours = { client, org, taxIds:[...] } from the books (AD_Client.Name, AD_Org.Name, AD_OrgInfo.TaxID). The BUYER is ours -> a supplier (purchase) invoice; the SELLER is ours -> a customer (sales) invoice. ──
  function isOurs(party, ours) {
    var names = [ours.client, ours.org].map(norm).filter(Boolean), mine = (ours.taxIds || []).map(normTax).filter(Boolean);
    var byName = !!norm(party.name) && names.indexOf(norm(party.name)) >= 0;
    var byVat = (party.taxIds || []).some(function (t) { var x = normTax(t.id); return !!x && mine.indexOf(x) >= 0; });
    return { ours: byName || byVat, by: byName ? 'name' : (byVat ? 'tax id' : null) };
  }
  function weAre(ours) { var n = [ours.client, ours.org].filter(function (x) { return x && String(x).trim(); }); return n.length === 2 && norm(n[0]) !== norm(n[1]) ? n[0] + ' (' + n[1] + ')' : (n[0] || 'our organisation'); }
  function side(inv, ours) {
    var s = isOurs(inv.seller, ours), b = isOurs(inv.buyer, ours);
    if (b.ours && !s.ours) return { ok: true, side: 'supplier', by: b.by, words: null };
    if (s.ours && !b.ours) return { ok: true, side: 'customer', by: s.by, words: null };
    if (s.ours && b.ours) return { ok: false, side: null, words: 'This invoice is from ' + inv.seller.name + ' to ' + inv.buyer.name + ', and both are ' + weAre(ours) + '; the ERP cannot tell which side to draft.' };
    return { ok: false, side: null, words: 'This invoice is between ' + inv.seller.name + ' and ' + inv.buyer.name + '; neither is ' + weAre(ours) + '.' };
  }

  // ── rule (5): the data becomes what a marked page becomes - a template of the sheet door and its cells. ──
  function partnerOf(inv, sideKey) { return sideKey === 'supplier' ? inv.seller : inv.buyer; }   // the counterparty: a supplier invoice is from the seller, a customer invoice to the buyer
  function partnerKey(p) { var vat = (p.taxIds || []).filter(function (t) { return /^VA$/i.test(String(t.scheme || '')) || /vat/i.test(String(t.scheme || '')); })[0] || (p.taxIds || [])[0]; return vat ? vat.id : p.name; }
  function itemKey(l, sideKey) { var c = sideKey === 'supplier' ? [l.buyerCode, l.sellerCode, l.standardCode, l.name] : [l.sellerCode, l.buyerCode, l.standardCode, l.name]; return c.filter(function (x) { return x && String(x).trim(); })[0]; }
  function plan(SD, inv, sideKey, tax) {
    var K = ROLES.kinds.filter(function (k) { return k.key === sideKey; })[0], P = partnerOf(inv, sideKey), v = judge(SD, inv), L = inv.lines, cells = {}, header = {}, put = function (role, addr, val) { if (val != null && String(val).trim() !== '') { header[role] = addr; cells[addr] = String(val).trim(); } };
    put('partner', 'H1', partnerKey(P)); put('partnername', 'H2', P.name); put('date', 'H3', inv.date); put('docno', 'H4', inv.number); put('currency', 'H5', inv.currency); put('countrycode', 'H6', P.country);
    put('address1', 'H7', P.address1); put('address2', 'H8', P.address2); put('city', 'H9', P.city); put('postal', 'H10', P.postal); put('regionname', 'H12', P.region);   // legacy refuses a NEW partner in a country that has regions (HasRegion = Y: DE, AT, ES, US ...) without one (ImportInvoice.java:394-403); the data's own BT-39 / BT-54 is the only region this can name
    put('subtotal', 'H11', SD.decStr(SD.dec(inv.lineTotal)));   // BT-106; the lines were proved to add up to it (BR-CO-10), the engine checks it once more
    if (tax) put('grandtotal', 'H13', SD.decStr(SD.dec(inv.grand)));   // §42: a supplier invoice keeps the data's tax, so the books' grand total must BE BT-112 - the engine's own check (D4) refuses a draft that is not
    header.status = STATUS;
    L.forEach(function (l, i) {
      var r = i + 1, key = itemKey(l, sideKey);
      if (tax) { cells['F' + r] = String(tax.lines[i].taxId); cells['G' + r] = tax.lines[i].taxAmt; }   // C_Tax_ID and TaxAmt: legacy's own import columns
      cells['A' + r] = String(key).trim(); cells['B' + r] = String(l.name || key).trim(); cells['C' + r] = SD.decStr(SD.dec(l.qty)); cells['D' + r] = SD.decStr(v.unit[i]); cells['E' + r] = SD.decStr(SD.dec(l.amount));
    });
    var tpl = { kind: 'invoice', sheet: 'Invoice data', fixed: { issotrx: K.fixed.issotrx, doctypename: K.fixed.doctypename }, header: header, lines: { from: 1, to: L.length, cols: Object.assign({ product: 'A', description: 'B', qty: 'C', price: 'D', amount: 'E' }, tax ? { taxid: 'F', taxamt: 'G' } : {}) }, formats: { date: 'yyyy-MM-dd' } };
    return { tpl: tpl, cells: cells, partner: { key: partnerKey(P), name: P.name, country: P.country } };
  }

  // ── rule (6): a file with marks AND data: the data wins; a marked field that disagrees with it is refused by name. tpl = the marks (door_marks.js parse), R = the printed page read again (report_reader.js read of the marked page). ──
  function marksAgree(SD, tpl, R, inv, sideKey) {
    var H = tpl.header || {}, sheet = R.sheet || {}, P = partnerOf(inv, sideKey), cellsOf = DM.cells(tpl, R), no = function (role, words) { return { ok: false, role: role, words: words }; };
    var txt = function (a) { return sheet[a] ? String(sheet[a].text).trim() : null; };
    var kindMark = ROLES.kinds.filter(function (k) { return tpl.fixed && k.fixed.doctypename === tpl.fixed.doctypename && k.fixed.issotrx === tpl.fixed.issotrx; })[0];
    if (kindMark && kindMark.key !== sideKey) return no('kind', 'The marks say this is ' + (kindMark.key === 'supplier' ? 'a supplier invoice' : 'a customer invoice') + ', but the invoice data makes it ' + (sideKey === 'supplier' ? 'a supplier invoice' : 'a customer invoice') + '. The data wins: open it on the PDF page and mark it again.');
    if (H.partner) { var pm = norm(txt(H.partner)); if (pm !== norm(P.name) && pm !== norm(partnerKey(P))) return no('partner', 'The mark on Partner reads "' + txt(H.partner) + '", but the invoice data names ' + P.name + '.'); }
    if (H.date) {
      var fmt = tpl.formats && tpl.formats.date, dr = fmt ? SD.isoDay(txt(H.date), fmt) : { ok: true, iso: String(txt(H.date)).slice(0, 10) };
      if (!dr.ok || dr.iso !== inv.date) return no('date', 'The mark on Date reads "' + txt(H.date) + '", but the invoice data says ' + inv.date + '.');
    }
    if (H.docno && txt(H.docno) !== inv.number) return no('docno', 'The mark on Number reads "' + txt(H.docno) + '", but the invoice data says ' + inv.number + '.');
    if (H.currency && String(txt(H.currency)).toUpperCase() !== String(inv.currency).toUpperCase()) return no('currency', 'The mark on Currency reads "' + txt(H.currency) + '", but the invoice data says ' + inv.currency + '.');
    var eqAny = function (printed, list) { var p = SD.dec(printed); return p && list.some(function (x) { var y = strict(x) ? SD.dec(x) : null; return y && SD.decEq(p, y); }); };
    if (H.subtotal && !eqAny(cellsOf[H.subtotal], [inv.lineTotal, inv.taxBasis])) return no('subtotal', 'The mark on Subtotal reads ' + cellsOf[H.subtotal] + ', but the invoice data says ' + inv.lineTotal + '.');
    if (H.grandtotal && !eqAny(cellsOf[H.grandtotal], [inv.grand, inv.due])) return no('grandtotal', 'The mark on Total reads ' + cellsOf[H.grandtotal] + ', but the invoice data says ' + inv.grand + '.');
    var rows = SD.readLines(tpl, cellsOf);
    if (rows.length && rows.length !== inv.lines.length) return no('lines', 'The marks find ' + rows.length + ' lines, but the invoice data has ' + inv.lines.length + '.');
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i], l = inv.lines[i], unit = strict(l.price) && strict(l.baseQty == null ? '1' : l.baseQty) ? divExact(SD.dec(l.price), SD.dec(l.baseQty == null ? '1' : l.baseQty)) : null;
      if (r.qty && !(strict(l.qty) && SD.decEq(r.qty, SD.dec(l.qty)))) return no('qty', 'The mark on Quantity (line ' + (i + 1) + ') reads ' + SD.decStr(r.qty) + ', but the invoice data says ' + l.qty + '.');
      if (r.price && !(unit && SD.decEq(r.price, unit)) && !(strict(l.price) && SD.decEq(r.price, SD.dec(l.price)))) return no('price', 'The mark on Price (line ' + (i + 1) + ') reads ' + SD.decStr(r.price) + ', but the invoice data says ' + l.price + '.');
      if (r.amount && !(strict(l.amount) && SD.decEq(r.amount, SD.dec(l.amount)))) return no('amount', 'The mark on Amount (line ' + (i + 1) + ') reads ' + SD.decStr(r.amount) + ', but the invoice data says ' + l.amount + '.');
    }
    return { ok: true, role: null, words: null };
  }

  return { judge: judge, side: side, taxFor: taxFor, plan: plan, marksAgree: marksAgree, STATUS: STATUS, normTax: normTax, norm: norm, partnerKey: partnerKey, itemKey: itemKey, strict: strict };
});
