#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-EINV-WRITE (bim-compiler prompts/EINVOICE_MY.md §11 E3a SPEC). READ THE LOG: every verdict is a §EINV-WRITE line; the exit code is not the evidence. INCONCLUSIVE when nothing judged.
// §11.5 (E3a-2): prepare() is PURE over a facts object; the books are one adapter (lhdn_facts_books.mjs); W10 proves the PDF page can make the same bytes with no ERP module loaded.
// THE ISSUE it proves or disproves: a prepared e-invoice (an individual one, and a consolidated month) is written as LHDN's UBL 2.1 XML and LHDN's JSON form, and the ONE reader (pdf/invoice_xml.js)
//   reads back EVERY field equal to what was prepared from the books; a fact LHDN needs that the books do not hold is never guessed (the document is refused, each missing fact named with where to type
//   it); the shape stays inside LHDN's own 1.0 samples; many documents split by LHDN's limits. W1..W9 = the spec's claims, in its words.
// Real engines: ws_kernel (the model layer), ad_process, ad_modelval, plugin_registry; the bundle installed and woken as the page does. The books are prepared through their OWN save paths.
// LHDN data on disk, not committed (no licence stated): the batch template (~/Projects/einvoice/lhdn_batch_template.xlsx, EINV_TEMPLATE=) and the 44 SDK samples (MI_SDK=, default /tmp/myinvois_sdk,
//   erp/tests/myinvois_sdk_manifest.json); absent -> W1 / W7 INCONCLUSIVE, never PASS.
// Command: node erp/tests/witness_einv_write.js        (EINV_MUTANTS=1 adds the mutant sweep)
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), url = require('url'), crypto = require('crypto');
if (!global.window) global.window = {};
if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
const ERP0 = path.join(__dirname, '..'), ROOT = path.join(ERP0, '..'), MIRROR = process.env.EINV_MIRROR || '', MUTANT = process.env.EINV_MUTANT || '';
const W = MIRROR || ERP0;   // the writer files under test (a mutant child reads them from a mirror; the engines and the plugin stay the tree's)
const SQLJS = process.env.SQLJS_DIR || '/home/red1/bim-ootb/tests/node_modules/sql.js'; process.env.SQLJS = SQLJS;
const SDK = process.env.MI_SDK || '/tmp/myinvois_sdk', TEMPLATE = process.env.EINV_TEMPLATE || path.join(os.homedir(), 'Projects/einvoice/lhdn_batch_template.xlsx');
const _log = console.log, SEEN = []; console.log = function () { const s = Array.prototype.join.call(arguments, ' '); SEEN.push(s); if (/§EINV-(FIELDS|SHELL activate)/.test(s) && !MUTANT) _log('    ' + s); };
const say = (s) => _log(s), CASES = {}, ALL = { judged: 0, failed: 0 }, J = JSON.stringify;
function check(cs, key, rule, ok, info) { const c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0 }; c.judged++; ALL.judged++; if (!ok) { c.failed++; ALL.failed++; } say('  §EINV-WRITE-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + String(J(info)).slice(0, 900))); }
function inconclusive(cs, why) { CASES[cs] = CASES[cs] || { judged: 0, failed: 0 }; say('  §EINV-WRITE-CHECK case=' + cs + ' INCONCLUSIVE why="' + why + '"'); }
function verdict(cs) { const c = CASES[cs] || { judged: 0, failed: 0 }, v = !c.judged ? 'INCONCLUSIVE' : c.failed ? 'FAIL' : 'PASS'; say('§EINV-WRITE-' + cs + ' verdict=' + v + ' judged=' + c.judged + ' failed=' + c.failed + (MUTANT ? ' mutant=' + MUTANT : '')); return v; }
async function guard(cs, rule, fn) { try { await fn(); } catch (e) { check(cs, 'threw', rule, false, String(e && (e.stack || e.message)).slice(0, 500)); } }
const nul = (v) => (v == null || String(v).trim() === '' ? null : String(v).trim());
const decEq = (a, b) => { a = nul(a); b = nul(b); if (a === b) return true; const n = /^[+-]?\d+(\.\d+)?$/; if (!(a && b && n.test(a) && n.test(b))) return false; const BD = require(path.join(ERP0, 'bigdecimal.js')); return BD.of(a).compareTo(BD.of(b)) === 0; };
function flat(o, pre, acc) { acc = acc || {}; if (o == null || typeof o !== 'object') { acc[pre] = o; return acc; } if (Array.isArray(o) && !o.length) { acc[pre] = '[]'; return acc; } Object.keys(o).forEach((k) => flat(o[k], pre ? pre + '.' + k : k, acc)); return acc; }
function diff(want, got) { const a = flat(want), b = flat(got), out = []; Object.keys(a).concat(Object.keys(b).filter((k) => !(k in a))).forEach((k) => { if (!decEq(a[k], b[k])) out.push(k + ': want ' + J(a[k]) + ' got ' + J(b[k])); }); return out; }

(async function main() {
  const SQL = await require(SQLJS)({ locateFile: (f) => path.join(SQLJS, 'dist', f) }), db = new SQL.Database(new Uint8Array(fs.readFileSync(path.join(ERP0, 'ad_seed.db'))));
  fs.readFileSync(path.join(ERP0, 'patches/ad_seed.db.sql'), 'utf8').split(/;\s*\n/).forEach((st) => { st = st.replace(/^\s*--[^\n]*\n?/gm, '').trim(); if (st) try { db.run(st); } catch (e) { /* as the page's loader */ } });
  const K = require(path.join(ERP0, 'ws_kernel.js')), k = K.build(db), ML = k.ML, AP = require(path.join(ERP0, 'ad_process.js')), MV = require(path.join(ERP0, 'ad_modelval.js')), PR = require(path.join(ERP0, 'plugin_registry.js'));
  const IX = require(path.join(ROOT, 'pdf/invoice_xml.js'));
  const S = { clientId: 11, orgId: 11, userId: 100, roleId: 102, warehouseId: 103, actor: 'witness:einv-write' }, q = (s, p) => k.q(s, p || []), one = (s, p) => q(s, p)[0] || null;
  const commit = (fn) => { const trx = new ML.Trx(k.q, Object.assign(k.env(S), { noPost: true })); let r; try { r = fn(trx) || { ok: true }; } catch (e) { r = { ok: false, error: 'threw: ' + e.message }; }
    const ok = r.ok !== false, ops = ok ? trx.groupOps() : []; let cerr = null; if (ok && ops.length) { try { k.commit(S, ops, { ws: 'einv-write' }); } catch (e) { cerr = e.message; } } (trx.log || []).forEach((l) => console.log(l));
    return Object.assign({}, r, { ok: ok && !cerr, commitError: cerr, log: trx.log || [] }); };
  const host = { engineVersion: '1.0.0', db: { query: (s, p) => q(s, p), run: (s, p) => db.run(s, p || []) }, ops: { append: () => 1 }, process: AP, docAction: ML, modelval: MV,
    import: (u) => import(/^file:/.test(u) ? u : url.pathToFileURL(path.resolve(ERP0, 'plugins', u)).href) };
  const reg = PR.create(host), ID = 'org.kernel.einvoice-my';
  await reg.installBundle('einvoice_my.mjs'); await reg.startBundle(ID);
  const plug = await import(url.pathToFileURL(path.join(ERP0, 'plugins/einvoice_my.mjs')).href);
  // W2 (part 1): after Start, before any activity: the fields are dictionary rows on the five tabs
  const fieldRows = () => q('SELECT f.ad_tab_id AS tab, c.columnname AS col FROM ad_field f JOIN ad_column c ON c.ad_column_id=f.ad_column_id WHERE f.ad_field_id BETWEEN 9547451 AND 9547499');
  const physical = () => plug.XCOLS.filter((c) => q('PRAGMA table_info("' + c[0].toLowerCase() + '")').some((r) => String(r.name).toLowerCase() === c[3].toLowerCase())).length;
  const f0 = fieldRows(), p0 = physical();
  await reg.need({ table: 'c_invoice' });
  const p1 = physical();
  say('§EINV-WRITE-LOAD mutant=' + (MUTANT || 'none') + ' fields=' + f0.length + ' physicalBefore=' + p0 + ' physicalAfter=' + p1 + ' of ' + plug.XCOLS.length);
  const RULES = JSON.parse(fs.readFileSync(path.join(W, 'einvoice/my/lhdn_rules.json'), 'utf8')), CODES = JSON.parse(fs.readFileSync(path.join(W, 'einvoice/my/lhdn_codes.json'), 'utf8'));
  const FB = await import(url.pathToFileURL(path.join(W, 'einvoice/my/lhdn_facts_books.mjs')).href), UBL = await import(url.pathToFileURL(path.join(W, 'einvoice/my/lhdn_ubl.mjs')).href);
  const NOW = '2026-12-01T03:04:05Z', CTX = { rules: RULES, codes: CODES, now: NOW }, prep = (id) => FB.prepareFromBooks(q, id, CTX);   // the ERP path: books -> facts -> prepare (§11.5)

  // ---- the books, through their own save paths: a MYR price list, HQ in Malaysia, two taxes, two products ----
  const setup = commit((trx) => {
    ML.newRecord(trx, 'm_pricelist', { ad_org_id: 0, name: 'Sales MYR', c_currency_id: 301, issopricelist: 'Y', isdefault: 'N', priceprecision: 2, istaxincluded: 'N', enforcepricelimit: 'N' }).saveEx();
    ML.po(trx, 'c_location', 114).set('c_country_id', 238).saveEx();
    ML.po(trx, 'c_bpartner', 118).set('taxid', 'C99000000003').saveEx();
    [['W-EINV Service Tax 8%', '8'], ['W-EINV Exempt', '0']].forEach((t) => ML.newRecord(trx, 'c_tax', { ad_org_id: 0, name: t[0], rate: t[1], isdocumentlevel: 'N', c_taxcategory_id: 107, validfrom: '1990-01-01 00:00:00', sopotype: 'B', c_country_id: 100, to_country_id: 100 }).saveEx());
    return { ok: true }; });
  const PL = one("SELECT m_pricelist_id AS id FROM m_pricelist WHERE name='Sales MYR'"), TX8 = one("SELECT c_tax_id AS id FROM c_tax WHERE name='W-EINV Service Tax 8%'").id, TXE = one("SELECT c_tax_id AS id FROM c_tax WHERE name='W-EINV Exempt'").id;
  const H = one('SELECT * FROM c_invoice WHERE c_invoice_id=109'), LN = one('SELECT * FROM c_invoiceline WHERE c_invoice_id=109');
  say('§EINV-WRITE-SETUP ok=' + setup.ok + (setup.ok ? '' : ' err=' + (setup.error || setup.commitError)) + ' tax8=' + TX8 + ' taxE=' + TXE);
  const SKIPH = /^(c_invoice_id|c_invoice_uu|documentno|docstatus|docaction|processed|posted|processing|ispaid|totallines|grandtotal|created|updated|c_order_id|ref_invoice_id|reversal_id|isapproved)$/, SKIPL = /^(c_invoiceline_id|c_invoiceline_uu|c_invoice_id|linenetamt|linetotalamt|taxamt|created|updated|c_orderline_id|m_inoutline_id|processed|line)$/;
  function sale(o) {   // { org, bp, date, lines: [{ product, qty, price, tax }] } -> the completed invoice row
    const r = commit((trx) => { const f = {}; Object.keys(H).forEach((c) => { if (!SKIPH.test(c) && H[c] != null) f[c] = H[c]; });
      Object.assign(f, { ad_org_id: o.org || 11, c_bpartner_id: o.bp, c_bpartner_location_id: (one('SELECT c_bpartner_location_id AS l FROM c_bpartner_location WHERE c_bpartner_id=? ORDER BY 1', [o.bp]) || {}).l, m_pricelist_id: PL.id, c_currency_id: 301, dateinvoiced: o.date + ' 00:00:00', dateacct: o.date + ' 00:00:00', docstatus: 'DR', docaction: 'CO' });
      const inv = ML.newRecord(trx, 'c_invoice', f).saveEx();
      o.lines.forEach((x, i) => { const lf = {}; Object.keys(LN).forEach((c) => { if (!SKIPL.test(c) && LN[c] != null) lf[c] = LN[c]; });
        Object.assign(lf, { ad_org_id: o.org || 11, c_invoice_id: inv.id(), line: (i + 1) * 10, m_product_id: x.product, qtyentered: x.qty, qtyinvoiced: x.qty, priceentered: x.price, priceactual: x.price, pricelist: x.price, c_tax_id: x.tax }); ML.newRecord(trx, 'c_invoiceline', lf).saveEx(); });
      const p = ML.processIt(trx, 'c_invoice', inv.id(), 'CO'); return { ok: p.ok, error: p.msg }; });
    const row = one('SELECT * FROM c_invoice ORDER BY c_invoice_id DESC LIMIT 1'); return { row, ok: r.ok, error: r.error || r.commitError }; }
  const srcOf = (id) => one('SELECT * FROM lhdn_einvoicesource WHERE ad_table_id=318 AND record_id=?', [id]);
  // the individual sale (Joe Block, TaxID) and five November receipts with a break (a sale of the US org takes a number between them)
  const ind = sale({ bp: 118, date: '2026-11-04', lines: [{ product: 136, qty: '2', price: '150.00', tax: TX8 }, { product: 134, qty: '3', price: '12.50', tax: TXE }] });
  const c1 = [117, 121, 120].map((bp, i) => sale({ bp, date: '2026-11-0' + (5 + i), lines: [{ product: 136, qty: '1', price: String(100 + i * 10) + '.00', tax: TX8 }] }));
  const brk = sale({ org: 12, bp: 117, date: '2026-11-08', lines: [{ product: 136, qty: '1', price: '5.00', tax: TX8 }] });
  const c2 = [117, 121].map((bp, i) => sale({ bp, date: '2026-11-1' + i, lines: [{ product: 134, qty: '1', price: String(20 + i) + '.00', tax: TX8 }] }));
  const dec = sale({ bp: 118, date: '2026-11-20', lines: [{ product: 137, qty: '3', price: '0.10', tax: TX8 }, { product: 136, qty: '1', price: '1234.57', tax: TX8 }] });
  const indE = (srcOf(ind.row.c_invoice_id) || {}).lhdn_einvoice_id, conE = (srcOf(c1[0].row.c_invoice_id) || {}).lhdn_einvoice_id, decE = (srcOf(dec.row.c_invoice_id) || {}).lhdn_einvoice_id;
  say('§EINV-WRITE-SALES individual=' + ind.row.documentno + ' ok=' + ind.ok + ' consolidated=' + c1.concat(c2).map((x) => x.row.documentno + (x.ok ? '' : '!')).join(',') + ' break=' + brk.row.documentno + ' (org 12) einv=' + J({ indE, conE, decE }));

  // W1 CODES = LHDN's template
  await guard('W1', 'the codes file equals the template', async () => {
    if (!fs.existsSync(TEMPLATE)) { inconclusive('W1', 'LHDN\'s template not on disk (' + TEMPLATE + ')'); return; }
    const B = await import(url.pathToFileURL(path.join(ERP0, 'einvoice/my/build_lhdn_codes.mjs')).href); let fresh = null; try { fresh = B.read(TEMPLATE); } catch (e) { inconclusive('W1', e.message); return; }
    Object.keys(fresh).filter((kk) => fresh[kk] && fresh[kk].value).forEach((kk) => check('W1', kk, 'lhdn_codes.json ' + kk + ' = the template\'s ' + fresh[kk].src.slice(0, 50) + ' (' + fresh[kk].value.length + ' rows)', J(CODES[kk] && CODES[kk].value) === J(fresh[kk].value) && !!CODES[kk].src, { file: CODES[kk] && CODES[kk].value.length }));
  });
  // W2 FIELDS
  await guard('W2', 'the plugin\'s fields', async () => {
    const want = plug.XCOLS.map((c) => c[2] + ':' + c[3]).sort(), got = f0.map((r) => r.tab + ':' + r.col).sort();
    check('W2', 'rows', 'after Start, ' + want.length + ' field rows on tabs 170 / 220 / 222 / 174 / 180 (Organization Info, Business Partner, Location, Tax Rate, Product)', J(want) === J(got), { want, got });
    check('W2', 'physical', 'the physical columns: ' + p0 + ' before the first activity, ' + p1 + ' of ' + plug.XCOLS.length + ' after it (ALTER TABLE ADD COLUMN at activation)', p0 === 0 && p1 === plug.XCOLS.length, { p0, p1 });
  });
  // W3 MISSING: nothing typed yet
  const EXPECT_CONS = ['seller.idType', 'seller.idNo', 'seller.msic', 'seller.activity', 'seller.phone', 'seller.address.state', 'tax:W-EINV Service Tax 8%.type'];   // fact KEYS (§11.5 part 2)
  const EXPECT_IND = EXPECT_CONS.filter((f) => !/^tax:/.test(f)).concat(['buyer.idType', 'buyer.idNo', 'buyer.phone', 'line:Fertilizer #50.classification', 'tax:W-EINV Service Tax 8%.type', 'line:Patio Table.classification', 'tax:W-EINV Exempt.type']);
  await guard('W3', 'missing facts named', async () => {
    const n0 = q('SELECT count(*) AS n FROM lhdn_einvoice')[0].n, pc = prep(conE), pi = prep(indE), n1 = q('SELECT count(*) AS n FROM lhdn_einvoice')[0].n;
    say('§EINV-WRITE-MISSING consolidated=' + J((pc.missing || []).map((m) => m.fact)) + ' individual=' + J((pi.missing || []).map((m) => m.fact)));
    check('W3', 'consolidated', 'the month, nothing typed: refused, missing = exactly ' + EXPECT_CONS.length + ' facts the books do not hold', !pc.ok && J((pc.missing || []).map((m) => m.fact).sort()) === J(EXPECT_CONS.slice().sort()), pc.missing);
    check('W3', 'individual', 'the TaxID buyer\'s invoice, nothing typed: refused, missing = exactly ' + EXPECT_IND.length + ' facts (supplier, buyer, each product\'s class, each tax\'s type)', !pi.ok && J((pi.missing || []).map((m) => m.fact).sort()) === J(EXPECT_IND.slice().sort()), pi.missing);
    check('W3', 'where', 'every missing fact is { fact, label } in plain words, the books adapter adds its ERP window / tab / field, and nothing was written', (pc.missing || []).concat(pi.missing || []).every((m) => /\S/.test(m.label || '') && m.erp && /\S/.test(m.erp.window) && /\S/.test(m.erp.field)) && n0 === n1, { n0, n1, sample: (pi.missing || []).slice(0, 3) });
  });
  // ---- the facts, typed through the books' own saves (the user's step in the five windows) ----
  const typed = commit((trx) => {
    ML.po(trx, 'ad_orginfo', one('SELECT * FROM ad_orginfo WHERE ad_org_id=11')).set('taxid', 'C99000000001').set('phone', '+60312345678').set('email', 'hq@example.test').set('lhdn_idtype', 'BRN').set('lhdn_idno', '202601000001')
      .set('lhdn_msic', '46510').set('lhdn_businessactivity', 'Wholesale of garden supplies').set('lhdn_statecode', '14').set('lhdn_classification', '022').saveEx();
    ML.po(trx, 'c_bpartner', 118).set('lhdn_idtype', 'BRN').set('lhdn_idno', '202601000002').saveEx();
    ML.po(trx, 'c_bpartner_location', one('SELECT * FROM c_bpartner_location WHERE c_bpartner_id=118 ORDER BY 1')).set('phone', '+60387654321').saveEx();
    ML.po(trx, 'c_tax', TX8).set('lhdn_taxtype', '02').saveEx();
    ML.po(trx, 'c_tax', TXE).set('lhdn_taxtype', 'E').set('lhdn_taxexemption', 'Exempted under the Service Tax (Persons Exempted) Order').saveEx();
    ML.po(trx, 'm_product', 136).set('lhdn_classification', '022').saveEx();
    return { ok: true }; });
  say('§EINV-WRITE-TYPED ok=' + typed.ok + (typed.ok ? '' : ' err=' + (typed.error || typed.commitError)) + ' orginfo=' + J(one('SELECT lhdn_msic, lhdn_statecode, lhdn_idtype FROM ad_orginfo WHERE ad_org_id=11')));
  check('W2', 'typed', 'values typed through the books\' own saves read back (Organization Info MSIC 46510, State 14; Tax 02 / E; Product 022)', typed.ok && J(one('SELECT lhdn_msic AS m, lhdn_statecode AS s FROM ad_orginfo WHERE ad_org_id=11')) === J({ m: '46510', s: '14' }) && one('SELECT lhdn_taxtype AS t FROM c_tax WHERE c_tax_id=?', [TXE]).t === 'E' && one('SELECT lhdn_classification AS c FROM m_product WHERE m_product_id=136').c === '022', typed);

  // the reader's view of a prepared doc (what EVERY field must read back as)
  const party = (p, supplier) => ({ name: p.name, ids: [{ scheme: 'TIN', id: p.tin }, { scheme: p.idType, id: p.idNo }, { scheme: 'SST', id: p.sst }].concat(p.ttx != null ? [{ scheme: 'TTX', id: p.ttx }] : []),
    regionCode: p.address.state, city: p.address.city, postal: p.address.postal, country: p.address.country, addressLines: p.address.lines, phone: p.phone, email: p.email, industry: supplier ? { code: p.msic, name: p.activity } : null });
  const wantOf = (d) => ({ number: d.number, typeCode: d.type, versionId: d.version, date: d.issueDate, issueTime: d.issueTime, currency: d.currency, period: d.period ? { from: d.period.from, to: d.period.to, description: 'Monthly' } : null,
    seller: party(d.supplier, true), buyer: party(d.buyer, false), lineTotal: d.totals.excl, taxBasis: d.totals.excl, tax: d.totals.tax, grand: d.totals.incl, due: d.totals.payable,
    taxes: d.taxes.map((t) => ({ category: t.type, rate: null, basis: t.taxable, amount: t.amount, exemption: null })),   // the header carries no exemption reason (LHDN's samples: lines only)
    lines: d.lines.map((l) => ({ id: l.id, name: l.description, qty: l.qty, unit: l.unit, price: l.price, amount: l.subtotal, priceExtension: l.subtotal, classifications: [{ list: 'CLASS', code: l.classification }], taxAmount: l.taxAmount,
      taxes: l.taxes.map((t) => ({ category: t.type, rate: t.rate, basis: t.taxable, amount: t.amount, exemption: t.exemption })) })) });
  const gotOf = (r) => { const pk = (p, s) => ({ name: p.name, ids: p.ids, regionCode: p.regionCode, city: p.city, postal: p.postal, country: p.country, addressLines: p.addressLines, phone: p.phone, email: p.email, industry: s ? p.industry : null });
    return { number: r.number, typeCode: r.typeCode, versionId: r.versionId, date: r.date, issueTime: r.issueTime, currency: r.currency, period: r.period, seller: pk(r.seller, true), buyer: pk(r.buyer, false),
      lineTotal: r.lineTotal, taxBasis: r.taxBasis, tax: r.tax, grand: r.grand, due: r.due, taxes: r.taxes,
      lines: r.lines.map((l) => ({ id: l.id, name: l.name, qty: l.qty, unit: l.unit, price: l.price, amount: l.amount, priceExtension: l.priceExtension, classifications: l.classifications, taxAmount: l.taxAmount, taxes: l.taxes })) }; };
  const written = {};
  const roundTrip = (cs, key, e, label) => { const p = prep(e); if (!p.ok) { check(cs, key + '-prepared', label + ' is prepared', false, p.missing); return null; }
    const x = UBL.xml(p.doc), js = UBL.json(p.doc), rx = IX.parse(x), rj = IX.parse(js); written[key] = { x, js, doc: p.doc };
    const dx = rx.error ? ['xml: ' + rx.error] : diff(wantOf(p.doc), gotOf(rx)), dj = rj.error ? ['json: ' + rj.error] : diff(wantOf(p.doc), gotOf(rj));
    say('§EINV-WRITE-ROUNDTRIP ' + key + ' number=' + p.doc.number + ' lines=' + p.doc.lines.length + ' xmlBytes=' + UBL.utf8Bytes(x) + ' jsonBytes=' + UBL.utf8Bytes(js) + ' fields=' + Object.keys(flat(wantOf(p.doc))).length + ' xmlDiffs=' + dx.length + ' jsonDiffs=' + dj.length);
    check(cs, key + '-xml', label + ': the XML read back by the ONE reader equals the prepared document on every one of ' + Object.keys(flat(wantOf(p.doc))).length + ' fields', !dx.length, dx.slice(0, 8));
    check(cs, key + '-json', label + ': the JSON read back equals it on every field', !dj.length, dj.slice(0, 8));
    return p.doc; };
  // W4 INDIVIDUAL
  await guard('W4', 'the individual e-invoice', async () => {
    const d = roundTrip('W4', 'individual', indE, 'Joe Block\'s invoice ' + ind.row.documentno + ' (2 lines: 8 % service tax, exempt)'); if (!d) return;
    const inv = one('SELECT totallines, grandtotal FROM c_invoice WHERE c_invoice_id=?', [ind.row.c_invoice_id]), it = q('SELECT it.taxbaseamt AS b, it.taxamt AS a, t.lhdn_taxtype AS ty FROM c_invoicetax it JOIN c_tax t ON t.c_tax_id=it.c_tax_id WHERE it.c_invoice_id=? ORDER BY ty', [ind.row.c_invoice_id]);
    check('W4', 'books', 'its totals = the books by an independent SQL: TotalLines ' + inv.totallines + ', GrandTotal ' + inv.grandtotal + ', C_InvoiceTax by type ' + J(it), decEq(d.totals.excl, inv.totallines) && decEq(d.totals.incl, inv.grandtotal) && J(d.taxes.map((t) => t.type)) === J(it.map((r) => r.ty)) && d.taxes.every((t, i) => decEq(t.taxable, it[i].b) && decEq(t.amount, it[i].a)), { totals: d.totals, taxes: d.taxes, books: { inv, it } });
    check('W4', 'facts', 'the typed facts are in it: supplier MSIC 46510 / BRN / state 14 / SST NA, buyer TIN C99000000003 / BRN, buyer outside Malaysia -> state 17, exemption text on the E line', d.supplier.msic === '46510' && d.supplier.idType === 'BRN' && d.supplier.address.state === '14' && d.supplier.sst === 'NA' && d.buyer.tin === 'C99000000003' && d.buyer.address.state === RULES.stateNotApplicable.value && /Exempted/.test(d.lines[1].taxes[0].exemption || ''), { s: d.supplier, b: d.buyer.address });
  });
  // W5 CONSOLIDATED
  await guard('W5', 'the consolidated month', async () => {
    const d = roundTrip('W5', 'consolidated', conE, 'the November consolidated e-invoice'); if (!d) return;
    const nos = c1.map((x) => x.row.documentno), nos2 = c2.map((x) => x.row.documentno), e = one('SELECT * FROM lhdn_einvoice WHERE lhdn_einvoice_id=?', [conE]);
    const wantLines = ['Receipt ' + nos[0] + ' - ' + nos[2], 'Receipt ' + nos2[0] + ' - ' + nos2[1]];
    say('§EINV-WRITE-CHAINS receipts=' + J(nos.concat(nos2)) + ' break=' + brk.row.documentno + ' lines=' + J(d.lines.map((l) => l.description + ' ' + l.subtotal + '+' + l.taxAmount)));
    check('W5', 'chains', 'five receipts with one break -> 2 lines ' + J(wantLines) + ', quantity 1, class ' + RULES.consolidatedClassification.value, J(d.lines.map((l) => l.description)) === J(wantLines) && d.lines.every((l) => l.qty === '1' && l.classification === RULES.consolidatedClassification.value), d.lines.map((l) => [l.description, l.qty, l.classification]));
    check('W5', 'buyer', 'buyer = ' + RULES.consolidatedBuyer.value.name + ' / ' + RULES.generalPublicTin.value + ' / NA (rules: ' + RULES.consolidatedBuyer.src.slice(0, 40) + '...)', d.buyer.name === RULES.consolidatedBuyer.value.name && d.buyer.tin === RULES.generalPublicTin.value && d.buyer.idNo === 'NA' && J(d.buyer.address.lines) === J(['NA']), d.buyer);
    const sum = (rows, kk) => rows.reduce((a, x) => a + Math.round(Number(x.row[kk]) * 100), 0) / 100;   // the oracle: an independent sum over C_Invoice (cents, display only)
    check('W5', 'totals', 'totals = Σ of the five sales\' C_Invoice (' + sum(c1.concat(c2), 'totallines') + ' / ' + sum(c1.concat(c2), 'grandtotal') + ') = the e-invoice row (' + e.totallines + ' / ' + e.grandtotal + ')', decEq(d.totals.excl, String(sum(c1.concat(c2), 'totallines'))) && decEq(d.totals.incl, String(sum(c1.concat(c2), 'grandtotal'))) && decEq(d.totals.incl, e.grandtotal), d.totals);
    check('W5', 'period', 'the month is its InvoicePeriod (2026-11-01 .. 2026-11-30, Monthly)', d.period && d.period.from === '2026-11-01' && d.period.to === '2026-11-30', d.period);
  });
  // W6 XML == JSON
  await guard('W6', 'one reader, two forms', async () => {
    Object.keys(written).forEach((kk) => { const a = IX.parse(written[kk].x), b = IX.parse(written[kk].js), dd = diff(gotOf(a), gotOf(b));
      check('W6', kk, kk + ': the reader gives the same invoice for the XML and the JSON form', !a.error && !b.error && !dd.length, dd.slice(0, 6)); });
    if (!Object.keys(written).length) inconclusive('W6', 'nothing was written');
  });
  // W7 SHAPE inside LHDN's 1.0 samples
  await guard('W7', 'the shape', async () => {
    const man = JSON.parse(fs.readFileSync(path.join(__dirname, 'myinvois_sdk_manifest.json'), 'utf8')).files.filter((f) => /^1\.0-.*\.xml$/.test(f.name));
    const have = man.filter((f) => fs.existsSync(path.join(SDK, f.name)) && crypto.createHash('sha256').update(fs.readFileSync(path.join(SDK, f.name))).digest('hex') === f.sha256);
    if (!have.length || !Object.keys(written).length) { inconclusive('W7', have.length ? 'nothing written' : 'LHDN\'s 1.0 SDK samples not on disk (' + SDK + ')'); return; }
    const paths = (text) => { const st = [], out = new Set(), re = /<(\/?)([A-Za-z0-9_:.-]+)[^>]*?(\/?)>/g; let m; while ((m = re.exec(text))) { if (/^\?/.test(m[2])) continue; const nm = m[2].replace(/^\w+:/, '');
      if (m[1]) st.pop(); else { st.push(nm); out.add(st.join('/')); if (m[3]) st.pop(); } } return out; };
    const lhdn = new Set(); have.forEach((f) => paths(fs.readFileSync(path.join(SDK, f.name), 'utf8')).forEach((p) => lhdn.add(p)));
    Object.keys(written).forEach((kk) => { const ours = [...paths(written[kk].x)], outside = ours.filter((p) => !lhdn.has(p));
      check('W7', kk, kk + ': every one of ' + ours.length + ' element paths written occurs in LHDN\'s ' + have.length + ' 1.0 samples (' + lhdn.size + ' paths); no UBLExtensions / Signature', !outside.length && !/UBLExtensions|Signature/.test(written[kk].x), outside); });
  });
  // W8 SPLIT by LHDN's limits
  await guard('W8', 'the split', async () => {
    const small = Array.from({ length: 101 }, (_, i) => ({ number: 'S' + i, bytes: 4000 })), r1 = UBL.split(small, RULES);
    check('W8', 'count', '101 documents -> groups of ' + RULES.maxDocsPerSubmission.value + ' + 1', J(r1.groups.map((g) => g.length)) === J([100, 1]) && !r1.refused.length, r1.groups.map((g) => g.length));
    const big = [{ number: 'BIG', bytes: RULES.maxEinvoiceKB.value * 1024 + 1 }, { number: 'OK', bytes: 10 }], r2 = UBL.split(big, RULES);
    check('W8', 'too-big', 'a document of ' + (RULES.maxEinvoiceKB.value * 1024 + 1) + ' bytes is refused by name, the other kept', r2.refused.length === 1 && r2.refused[0].number === 'BIG' && r2.groups.length === 1 && r2.groups[0][0].number === 'OK', r2);
    const mb = Array.from({ length: 20 }, (_, i) => ({ number: 'M' + i, bytes: 300 * 1024 })), r3 = UBL.split(mb, RULES), lim = RULES.maxSubmissionMB.value * 1024 * 1024;
    check('W8', 'bytes', '20 documents of 300 KB (6,000 KB) -> cut so no group passes ' + RULES.maxSubmissionMB.value + ' MB: ' + J(r3.groups.map((g) => g.length)), r3.groups.length === 2 && r3.groups.every((g) => g.reduce((a, x) => a + x.bytes, 0) <= lim) && r3.groups.reduce((a, g) => a + g.length, 0) === 20, r3.groups.map((g) => g.length));
    const docs = Object.keys(written).map((kk) => ({ number: written[kk].doc.number, bytes: UBL.utf8Bytes(written[kk].js) })), r4 = UBL.split(docs, RULES);
    say('§EINV-COST docs=' + docs.length + ' files=' + r4.groups.length + ' bytes=' + docs.reduce((a, x) => a + x.bytes, 0) + ' heapMB=' + Math.round(process.memoryUsage().heapUsed / 1048576));
  });
  // W9 DECIMALS: the books' own rounding, no float artefact
  await guard('W9', 'decimals', async () => {
    const p = prep(decE); if (!p.ok) { check('W9', 'prepared', 'the decimal invoice is prepared', false, p.missing); return; }
    const bl = q('SELECT line, linenetamt, taxamt FROM c_invoiceline WHERE c_invoice_id=? ORDER BY line', [dec.row.c_invoice_id]);
    check('W9', 'line-tax', 'each line\'s tax = the books\' C_InvoiceLine.TaxAmt (' + J(bl.map((r) => r.taxamt)) + '): ' + J(p.doc.lines.map((l) => l.taxAmount)), bl.length === p.doc.lines.length && p.doc.lines.every((l, i) => decEq(l.taxAmount, bl[i].taxamt) && decEq(l.subtotal, bl[i].linenetamt)), { doc: p.doc.lines.map((l) => [l.subtotal, l.taxAmount]), books: bl });
    const x = UBL.xml(p.doc), vals = []; let m; const re = /<cbc:(\w+) currencyID="MYR">([^<]*)</g; while ((m = re.exec(x))) if (m[1] !== 'PriceAmount') vals.push(m[1] + '=' + m[2]);
    const odd = vals.filter((v2) => !/=-?\d+\.\d{2}$/.test(v2));
    check('W9', 'no-float', 'every one of ' + vals.length + ' money values written has exactly 2 decimals (none like 0.30000000000000004)', vals.length > 0 && !odd.length, odd);
  });
  // W10 PURE (§11.5 part 5): prepare() + the writers need NO ERP - a hand-built facts object (what a PDF page would make) writes the SAME bytes as the books path
  await guard('W10', 'pure', async () => {
    const HAND = { number: ind.row.documentno, kind: '01', consolidated: false, period: { from: '2026-11-04 00:00:00', to: '2026-11-04 00:00:00' }, currency: 'MYR', sales: 1, books: { excl: '337.50', incl: '361.50' },
      seller: { name: 'HQ', tin: 'C99000000001', idType: 'BRN', idNo: '202601000001', sst: null, ttx: null, msic: '46510', activity: 'Wholesale of garden supplies', phone: '+60312345678', email: 'hq@example.test',
        address: { lines: ['2828 SW Corbett Ave', 'Suite 130'], city: 'Portland', postal: '97201', countryIso2: 'MY', country: 'MYS', state: '14' } },
      buyer: { name: 'Joe Block', tin: 'C99000000003', idType: 'BRN', idNo: '202601000002', sst: null, ttx: null, phone: '+60387654321', email: null,
        address: { lines: ['123 Oak St'], city: 'Hartford', postal: '04460', countryIso2: 'US', country: 'USA', state: null } },
      lines: [{ id: '10', description: 'Fertilizer #50', qty: '2', price: '150', subtotal: '300', unit: 'EA', classification: '022', tax: { name: 'W-EINV Service Tax 8%', type: '02', rate: '8', exemption: null, amount: '24' } },
        { id: '20', description: 'Patio Table', qty: '3', price: '12.5', subtotal: '37.5', unit: 'EA', classification: '022', tax: { name: 'W-EINV Exempt', type: 'E', rate: '0', exemption: 'Exempted under the Service Tax (Persons Exempted) Order', amount: '0' } }] };
    const books = FB.factsFromBooks(q, indE), dd = diff(HAND, books);
    check('W10', 'facts', 'the books adapter\'s facts for Joe Block\'s invoice = the hand-built facts literal, field for field (' + Object.keys(flat(HAND)).length + ' fields)', !dd.length, dd.slice(0, 8));
    const erp = written.individual; if (!erp) { check('W10', 'erp-path', 'the ERP path wrote the individual document (W4)', false, null); return; }
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'einv-pure-')), inF = path.join(tmp, 'in.json');
    fs.writeFileSync(inF, JSON.stringify({ facts: HAND, ctx: CTX }));
    const child = "const fs=require('fs'),url=require('url'),path=require('path');(async()=>{const a=JSON.parse(fs.readFileSync(process.argv[1],'utf8')),W=process.argv[2];" +
      "const D=await import(url.pathToFileURL(path.join(W,'einvoice/my/lhdn_doc.mjs')).href),U=await import(url.pathToFileURL(path.join(W,'einvoice/my/lhdn_ubl.mjs')).href);" +
      "const r=D.prepare(a.facts,a.ctx);const mods=Object.keys(require.cache).map((m)=>path.basename(m));" +
      "process.stdout.write(JSON.stringify({ok:r.ok,missing:r.missing,xml:r.ok?U.xml(r.doc):null,json:r.ok?U.json(r.doc):null,mods}));})().catch((e)=>process.stdout.write(JSON.stringify({crash:String(e&&e.message)})));";
    let out = {}; try { out = JSON.parse(cp.execFileSync(process.execPath, ['-e', child, inF, W], { cwd: tmp, encoding: 'utf8', maxBuffer: 1 << 26 })); } catch (e) { out = { crash: String(e.stdout || e.message).slice(0, 300) }; }
    fs.rmSync(tmp, { recursive: true, force: true });
    const ENG = /^(model_layer|ws_kernel|crud_.*|plugin_registry|ad_.*|ledger_core|idmp_.*)\.js$/, eng = (out.mods || []).filter((m) => ENG.test(m));
    say('§EINV-WRITE-PURE child ok=' + out.ok + ' modules=' + J(out.mods) + ' xmlSame=' + (out.xml === erp.x) + ' jsonSame=' + (out.json === erp.js) + (out.crash ? ' crash=' + out.crash : ''));
    check('W10', 'bytes', 'a bare Node child importing ONLY lhdn_doc + lhdn_ubl prepares the hand-built facts and writes XML (' + UBL.utf8Bytes(erp.x) + ' B) and JSON (' + UBL.utf8Bytes(erp.js) + ' B) byte-identical to the ERP path', out.ok === true && out.xml === erp.x && out.json === erp.js, { ok: out.ok, crash: out.crash, missing: out.missing });
    check('W10', 'no-erp', 'the child loaded no ERP engine (model_layer, ws_kernel, crud_*, plugin_registry, ad_*): ' + J(out.mods), Array.isArray(out.mods) && !eng.length, eng);
    const ALLOW = ['../einv_month.mjs', '../../bigdecimal.js', 'module'], spec = (f) => { const t = fs.readFileSync(path.join(W, f), 'utf8'), out2 = []; let m; const re = /(?:^|\n)\s*import\s[^'"]*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g; while ((m = re.exec(t))) out2.push(m[1] || m[2]); return out2; };
    const specs = ['einvoice/my/lhdn_doc.mjs', 'einvoice/my/lhdn_ubl.mjs', 'einvoice/einv_month.mjs'].map((f) => [f, spec(f)]), bad = specs.filter(([, xs]) => xs.some((x) => ALLOW.indexOf(x) < 0));
    // (e) a BROWSER page that loads nothing of the ERP (a blank page of this tree) imports the two modules and writes the same XML (the PDF page's case; spec part 4)
    let pw = null; try { pw = require('playwright'); } catch (e) { try { pw = require(path.join(os.homedir(), 'bim-ootb/tests/node_modules/playwright')); } catch (e2) { pw = null; } }
    if (!pw || MUTANT) { if (!MUTANT) inconclusive('W10', 'no playwright here: the browser arm was not run'); }
    else {
      const http = require('http'), srv = http.createServer((req, res) => { const pth = decodeURIComponent(new URL(req.url, 'http://x').pathname), f = path.join(ROOT, pth);
        if (pth === '/blank.html') { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end('<!doctype html><title>blank</title>'); return; }
        if (f.indexOf(ROOT) !== 0 || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
        res.writeHead(200, { 'Content-Type': /\.m?js$/.test(f) ? 'text/javascript' : /\.json$/.test(f) ? 'application/json' : 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
      await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const br = await pw.chromium.launch({ args: ['--disable-gpu'] });
      try { const pg = await br.newPage(), perr = []; pg.on('pageerror', (e) => perr.push(e.message)); await pg.goto('http://127.0.0.1:' + srv.address().port + '/blank.html');
        const res = await pg.evaluate(async (a) => { const D = await import('/erp/einvoice/my/lhdn_doc.mjs'), U = await import('/erp/einvoice/my/lhdn_ubl.mjs'), r = D.prepare(a.facts, a.ctx);
          return { ok: r.ok, xml: r.ok ? U.xml(r.doc) : null, json: r.ok ? U.json(r.doc) : null, erpGlobals: ['ModelLayer', '__crud', 'ADData', 'PluginEngine'].filter((g) => !!window[g]) }; }, { facts: HAND, ctx: CTX });
        say('§EINV-WRITE-PURE browser ok=' + res.ok + ' xmlSame=' + (res.xml === erp.x) + ' jsonSame=' + (res.json === erp.js) + ' erpGlobals=' + J(res.erpGlobals) + ' pageErrors=' + perr.length);
        check('W10', 'browser', 'a blank browser page (no ERP loaded: ' + J(res.erpGlobals) + ') imports lhdn_doc + lhdn_ubl and writes XML and JSON byte-identical to the ERP path, 0 page errors', res.ok && res.xml === erp.x && res.json === erp.js && !res.erpGlobals.length && !perr.length, { ok: res.ok, perr }); }
      finally { await br.close(); srv.close(); }
    }
    check('W10', 'imports', 'the import specifiers of lhdn_doc / lhdn_ubl / einv_month stay inside ' + J(ALLOW) + ': ' + J(specs), !bad.length, bad);
  });
  // W2 (part 3): Stop removes the fields, the typed values stay
  await guard('W2', 'stop', async () => { await reg.stopBundle(ID); const f2 = fieldRows(), kept = one('SELECT lhdn_msic AS m FROM ad_orginfo WHERE ad_org_id=11');
    check('W2', 'stop', 'after Stop the ' + f0.length + ' field rows are gone (' + f2.length + ' left) and the typed values stay (MSIC ' + (kept && kept.m) + ')', f2.length === 0 && kept && kept.m === '46510', { f2: f2.length, kept }); });

  const cs = ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8', 'W9', 'W10'].map(verdict), red = cs.some((v) => v === 'FAIL'), v = !ALL.judged ? 'INCONCLUSIVE' : red ? 'FAIL' : cs.some((v2) => v2 === 'INCONCLUSIVE') ? 'INCONCLUSIVE' : 'PASS';
  say('§EINV-WRITE verdict=' + v + ' judged=' + ALL.judged + ' failed=' + ALL.failed + (MUTANT ? ' mutant=' + MUTANT : ''));
  if (process.env.EINV_MUTANTS === '1' && !MUTANT) {
    const MUT = [['MW1-line-dropped', 'W4', 'einvoice/my/lhdn_ubl.mjs', 'doc.lines.map((l) => E(\'InvoiceLine\'', 'doc.lines.slice(1).map((l) => E(\'InvoiceLine\''],
      ['MW2-tax-type-not-written', 'W4', 'einvoice/my/lhdn_ubl.mjs', "E('TaxCategory', [E('ID', t.type)]", "E('TaxCategory', [E('ID', '')]"],
      ['MW3-tin-not-written', 'W4', 'einvoice/my/lhdn_ubl.mjs', "E('ID', p.tin, { schemeID: 'TIN' })", "E('ID', '', { schemeID: 'TIN' })"],
      ['MW4-chain-break-ignored', 'W5', 'einvoice/my/lhdn_doc.mjs', 'chains(rs.map((r) => String(r.no)))', '[{ from: String(rs[0].no), to: String(rs[rs.length - 1].no), n: rs.length, nos: rs.map((r) => String(r.no)) }]'],
      ['MW5-missing-bypassed', 'W3', 'einvoice/my/lhdn_doc.mjs', '  if (missing.length) {', '  if (false) {'],
      ['MW7-erp-import-planted', 'W10', 'einvoice/my/lhdn_doc.mjs', "import { chains } from '../einv_month.mjs';", "import { chains } from '../einv_month.mjs';\nimport '../../ws_kernel.js';"],
      ['MW6-signature-emitted', 'W7', 'einvoice/my/lhdn_ubl.mjs', "[E('ID', doc.number), E('IssueDate'", "[E('Signature', [E('ID', 'urn:oasis:names:specification:ubl:signature:Invoice')]), E('ID', doc.number), E('IssueDate'"]];
    let killed = 0;
    for (const [m, cs1, file, from, to] of MUT) {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'einvw-'));
      ['einvoice/einv_month.mjs', 'einvoice/my/lhdn_doc.mjs', 'einvoice/my/lhdn_facts_books.mjs', 'einvoice/my/lhdn_ubl.mjs', 'einvoice/my/lhdn_rules.json', 'einvoice/my/lhdn_codes.json', 'bigdecimal.js', 'ws_kernel.js'].forEach((f) => { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.copyFileSync(path.join(ERP0, f), path.join(dir, f)); });
      const src = fs.readFileSync(path.join(dir, file), 'utf8'), n = src.split(from).length - 1;
      if (n !== 1) { say('§EINV-WRITE-MUTANT ' + m + ' NOT-APPLIED occurrences=' + n); fs.rmSync(dir, { recursive: true, force: true }); continue; }
      fs.writeFileSync(path.join(dir, file), src.replace(from, to));
      let o = ''; try { o = cp.execFileSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { EINV_MUTANT: m, EINV_MIRROR: dir, EINV_MUTANTS: '' }), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26 }); } catch (e) { o = String(e.stdout || ''); }
      const line = (o.match(new RegExp('§EINV-WRITE-' + cs1 + ' verdict=\\S+.*')) || [''])[0], kd = /verdict=FAIL/.test(line); if (kd) killed++;
      say('§EINV-WRITE-MUTANT ' + m + ' target=' + cs1 + ' ' + (kd ? 'KILLED' : 'SURVIVED') + ' child="' + line + '"'); fs.rmSync(dir, { recursive: true, force: true }); }
    say('§EINV-WRITE-MUTANTS killed=' + killed + ' of=' + MUT.length + ' verdict=' + (killed === MUT.length ? 'PASS' : 'FAIL')); if (killed !== MUT.length) process.exitCode = 1; }
  if (v !== 'PASS') process.exitCode = 1;
})().catch((e) => { say('§EINV-WRITE verdict=FAIL crashed=' + (e && e.stack)); process.exitCode = 1; });
