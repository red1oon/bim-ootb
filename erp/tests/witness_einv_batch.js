#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-EINV-BATCH (bim-compiler prompts/EINVOICE_MY.md §13 E3b SPEC). READ THE LOG: every verdict is a §EINV-BATCH-<case> line; the exit code is not the evidence. INCONCLUSIVE when
//   nothing judged.
// THE ISSUE it proves or disproves: the MyInvois Portal's batch upload Excel written from the prepared e-invoices (the ONE document model) has LHDN's template's structure (sheets, column names at row
//   4, data from row 6, each cell of its column's type: money a number, IssuanceDateTime a date, TaxRate a FRACTION) and carries EVERY value of the documents, read back by SheetJS - a reader the
//   writer does not use; the process files a period: a document with a missing fact is left out and named, a month not yet over is held back, the filed e-invoices become Filed with their file's name,
//   a second run makes nothing; a sale completed after its month was filed gets a NEW consolidated number (the E2 defect this slice found). B1..B9 = the spec's claims, in its words.
// Real engines: ws_kernel (the model layer), ad_process (the process engine + processUI.download), plugin_registry; the bundle installed and woken as the page does. The books through their OWN saves.
// The clock: a fixed edge installed BEFORE the kernel (ws_kernel keeps a caller's edge, A3-CLOCK-2) - 2026-11-25 for the first run (November not over), then 2026-12-01.
// LHDN data on disk, not committed: the batch template (~/Projects/einvoice/lhdn_batch_template.xlsx, EINV_TEMPLATE=); absent -> B1 and B2's row-4 arm INCONCLUSIVE, never PASS.
// Command: node erp/tests/witness_einv_batch.js        (EINV_MUTANTS=1 adds the mutant sweep)
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), url = require('url'), crypto = require('crypto');
if (!global.window) global.window = {};
if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
const ERP0 = path.join(__dirname, '..'), ROOT = path.join(ERP0, '..'), MIRROR = process.env.EINV_MIRROR || '', MUTANT = process.env.EINV_MUTANT || '';
const W = MIRROR || ERP0;   // the e-invoice files + the plugin under test (a mutant child reads them from a mirror; the engines stay the tree's)
const SQLJS = process.env.SQLJS_DIR || '/home/red1/bim-ootb/tests/node_modules/sql.js'; process.env.SQLJS = SQLJS;
const TEMPLATE = process.env.EINV_TEMPLATE || path.join(os.homedir(), 'Projects/einvoice/lhdn_batch_template.xlsx');
const _log = console.log, SEEN = []; console.log = function () { const s = Array.prototype.join.call(arguments, ' '); SEEN.push(s); if (/§EINV-BATCH(-FILE)? |§PROC-DOWNLOAD|§EINV-COST/.test(s) && !MUTANT) _log('    ' + s); };
const say = (s) => _log(s), CASES = {}, ALL = { judged: 0, failed: 0 }, J = JSON.stringify;
function check(cs, key, rule, ok, info) { const c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0 }; c.judged++; ALL.judged++; if (!ok) { c.failed++; ALL.failed++; } say('  §EINV-BATCH-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + String(J(info)).slice(0, 900))); }
function inconclusive(cs, why) { CASES[cs] = CASES[cs] || { judged: 0, failed: 0 }; CASES[cs].inc = 1; say('  §EINV-BATCH-CHECK case=' + cs + ' INCONCLUSIVE why="' + why + '"'); }
function verdict(cs) { const c = CASES[cs] || { judged: 0, failed: 0 }, v = !c.judged ? 'INCONCLUSIVE' : c.failed ? 'FAIL' : 'PASS'; say('§EINV-BATCH-' + cs + ' verdict=' + v + ' judged=' + c.judged + ' failed=' + c.failed + (MUTANT ? ' mutant=' + MUTANT : '')); return v; }
async function guard(cs, rule, fn) { try { await fn(); } catch (e) { check(cs, 'threw', rule, false, String(e && (e.stack || e.message)).slice(0, 500)); } }
const nul = (v) => (v == null || String(v).trim() === '' ? null : String(v).trim());
const BD = require(path.join(ERP0, 'bigdecimal.js'));
const decEq = (a, b) => { a = nul(a); b = nul(b); if (a === b) return true; const n = /^[+-]?\d+(\.\d+)?$/; if (!(a && b && n.test(a) && n.test(b))) return false; return BD.of(a).compareTo(BD.of(b)) === 0; };
const X = require(path.join(ERP0, 'xlsx.mini.min.js'));   // the READER: SheetJS, which the writer does not use

// the fixed clock (A-5: core reads only the installed edge)
const A0 = require(path.join(ERP0, 'ad_callout.js')); let CLOCK = Date.UTC(2026, 10, 25, 2, 0, 0);
A0.Env.setEdge({ nowMs: () => CLOCK, uuid: () => crypto.randomUUID(), perfMs: () => Number(process.hrtime.bigint() / 1000000n) });
const utcOf = (ms) => new Date(ms).toISOString().slice(0, 19) + 'Z';

(async function main() {
  const SQL = await require(SQLJS)({ locateFile: (f) => path.join(SQLJS, 'dist', f) }), db = new SQL.Database(new Uint8Array(fs.readFileSync(path.join(ERP0, 'ad_seed.db'))));
  fs.readFileSync(path.join(ERP0, 'patches/ad_seed.db.sql'), 'utf8').split(/;\s*\n/).forEach((st) => { st = st.replace(/^\s*--[^\n]*\n?/gm, '').trim(); if (st) try { db.run(st); } catch (e) { /* as the page's loader */ } });
  const K = require(path.join(ERP0, 'ws_kernel.js')), k = K.build(db), ML = k.ML, AP = require(path.join(ERP0, 'ad_process.js')), MV = require(path.join(ERP0, 'ad_modelval.js')), PR = require(path.join(ERP0, 'plugin_registry.js'));
  const S = { clientId: 11, orgId: 11, userId: 100, roleId: 102, warehouseId: 103, actor: 'witness:einv-batch' }, q = (s, p) => k.q(s, p || []), one = (s, p) => q(s, p)[0] || null;
  const commit = (fn) => { const trx = new ML.Trx(k.q, Object.assign(k.env(S), { noPost: true })); let r; try { r = fn(trx) || { ok: true }; } catch (e) { r = { ok: false, error: 'threw: ' + e.message }; }
    const ok = r.ok !== false, ops = ok ? trx.groupOps() : []; let cerr = null; if (ok && ops.length) { try { k.commit(S, ops, { ws: 'einv-batch' }); } catch (e) { cerr = e.message; } } (trx.log || []).forEach((l) => console.log(l));
    return Object.assign({}, r, { ok: ok && !cerr, commitError: cerr, log: trx.log || [] }); };
  const host = { engineVersion: '1.0.0', db: { query: (s, p) => q(s, p), run: (s, p) => db.run(s, p || []) }, ops: { append: () => 1 }, process: AP, docAction: ML, modelval: MV,
    import: (u) => import(/^file:/.test(u) ? u : url.pathToFileURL(path.resolve(W, 'plugins', u)).href) };
  const reg = PR.create(host), ID = 'org.kernel.einvoice-my';
  await reg.installBundle('einvoice_my.mjs'); await reg.startBundle(ID); await reg.need({ table: 'c_invoice' });
  const RULES = JSON.parse(fs.readFileSync(path.join(W, 'einvoice/my/lhdn_rules.json'), 'utf8')), CODES = JSON.parse(fs.readFileSync(path.join(W, 'einvoice/my/lhdn_codes.json'), 'utf8'));
  const COLS = JSON.parse(fs.readFileSync(path.join(W, 'einvoice/my/lhdn_batch_columns.json'), 'utf8'));
  const FB = await import(url.pathToFileURL(path.join(W, 'einvoice/my/lhdn_facts_books.mjs')).href), BATCH = await import(url.pathToFileURL(path.join(W, 'einvoice/my/lhdn_batch.mjs')).href);
  say('§EINV-BATCH-LOAD mutant=' + (MUTANT || 'none') + ' sheets=' + COLS.sheets.length + ' clock=' + utcOf(CLOCK));

  // ---- the books, through their own save paths (the W-EINV-WRITE books: a MYR price list, HQ in Malaysia, an 8 % service tax and an exempt one) ----
  const setup = commit((trx) => {
    ML.newRecord(trx, 'm_pricelist', { ad_org_id: 0, name: 'Sales MYR', c_currency_id: 301, issopricelist: 'Y', isdefault: 'N', priceprecision: 2, istaxincluded: 'N', enforcepricelimit: 'N' }).saveEx();
    ML.po(trx, 'c_location', 114).set('c_country_id', 238).saveEx();
    ML.po(trx, 'c_bpartner', 118).set('taxid', 'C99000000003').saveEx();
    [['W-EINV Service Tax 8%', '8'], ['W-EINV Exempt', '0']].forEach((t) => ML.newRecord(trx, 'c_tax', { ad_org_id: 0, name: t[0], rate: t[1], isdocumentlevel: 'N', c_taxcategory_id: 107, validfrom: '1990-01-01 00:00:00', sopotype: 'B', c_country_id: 100, to_country_id: 100 }).saveEx());
    return { ok: true }; });
  const PL = one("SELECT m_pricelist_id AS id FROM m_pricelist WHERE name='Sales MYR'"), TX8 = one("SELECT c_tax_id AS id FROM c_tax WHERE name='W-EINV Service Tax 8%'").id, TXE = one("SELECT c_tax_id AS id FROM c_tax WHERE name='W-EINV Exempt'").id;
  const H = one('SELECT * FROM c_invoice WHERE c_invoice_id=109'), LN = one('SELECT * FROM c_invoiceline WHERE c_invoice_id=109');
  const SKIPH = /^(c_invoice_id|c_invoice_uu|documentno|docstatus|docaction|processed|posted|processing|ispaid|totallines|grandtotal|created|updated|c_order_id|ref_invoice_id|reversal_id|isapproved)$/, SKIPL = /^(c_invoiceline_id|c_invoiceline_uu|c_invoice_id|linenetamt|linetotalamt|taxamt|created|updated|c_orderline_id|m_inoutline_id|processed|line)$/;
  function sale(o) {
    const r = commit((trx) => { const f = {}; Object.keys(H).forEach((c) => { if (!SKIPH.test(c) && H[c] != null) f[c] = H[c]; });
      Object.assign(f, { ad_org_id: o.org || 11, c_bpartner_id: o.bp, c_bpartner_location_id: (one('SELECT c_bpartner_location_id AS l FROM c_bpartner_location WHERE c_bpartner_id=? ORDER BY 1', [o.bp]) || {}).l, m_pricelist_id: PL.id, c_currency_id: 301, dateinvoiced: o.date + ' 00:00:00', dateacct: o.date + ' 00:00:00', docstatus: 'DR', docaction: 'CO' });
      const inv = ML.newRecord(trx, 'c_invoice', f).saveEx();
      o.lines.forEach((x, i) => { const lf = {}; Object.keys(LN).forEach((c) => { if (!SKIPL.test(c) && LN[c] != null) lf[c] = LN[c]; });
        Object.assign(lf, { ad_org_id: o.org || 11, c_invoice_id: inv.id(), line: (i + 1) * 10, m_product_id: x.product, qtyentered: x.qty, qtyinvoiced: x.qty, priceentered: x.price, priceactual: x.price, pricelist: x.price, c_tax_id: x.tax }); ML.newRecord(trx, 'c_invoiceline', lf).saveEx(); });
      const p = ML.processIt(trx, 'c_invoice', inv.id(), 'CO'); return { ok: p.ok, error: p.msg }; });
    const row = one('SELECT * FROM c_invoice ORDER BY c_invoice_id DESC LIMIT 1'); return { row, ok: r.ok, error: r.error || r.commitError }; }
  const srcOf = (id) => one('SELECT * FROM lhdn_einvoicesource WHERE ad_table_id=318 AND record_id=?', [id]), einv = (id) => one('SELECT * FROM lhdn_einvoice WHERE lhdn_einvoice_id=?', [id]);
  const ind = sale({ bp: 118, date: '2026-11-04', lines: [{ product: 136, qty: '2', price: '150.00', tax: TX8 }, { product: 134, qty: '3', price: '12.50', tax: TXE }] });
  const c1 = [117, 121, 120].map((bp, i) => sale({ bp, date: '2026-11-0' + (5 + i), lines: [{ product: 136, qty: '1', price: String(100 + i * 10) + '.00', tax: TX8 }] }));
  const brk = sale({ org: 12, bp: 117, date: '2026-11-08', lines: [{ product: 136, qty: '1', price: '5.00', tax: TX8 }] });
  const c2 = [117, 121].map((bp, i) => sale({ bp, date: '2026-11-1' + i, lines: [{ product: 134, qty: '1', price: String(20 + i) + '.00', tax: TX8 }] }));
  // the facts, typed through the books' own saves (as W-EINV-WRITE)
  const typed = commit((trx) => {
    ML.po(trx, 'ad_orginfo', one('SELECT * FROM ad_orginfo WHERE ad_org_id=11')).set('taxid', 'C99000000001').set('phone', '+60312345678').set('email', 'hq@example.test').set('lhdn_idtype', 'BRN').set('lhdn_idno', '202601000001')
      .set('lhdn_msic', '46510').set('lhdn_businessactivity', 'Wholesale of garden supplies').set('lhdn_statecode', '14').set('lhdn_classification', '022').saveEx();
    ML.po(trx, 'c_bpartner', 118).set('lhdn_idtype', 'BRN').set('lhdn_idno', '202601000002').saveEx();
    ML.po(trx, 'c_bpartner_location', one('SELECT * FROM c_bpartner_location WHERE c_bpartner_id=118 ORDER BY 1')).set('phone', '+60387654321').saveEx();
    ML.po(trx, 'c_tax', TX8).set('lhdn_taxtype', '02').saveEx();
    ML.po(trx, 'c_tax', TXE).set('lhdn_taxtype', 'E').set('lhdn_taxexemption', 'Exempted under the Service Tax (Persons Exempted) Order').saveEx();
    ML.po(trx, 'm_product', 136).set('lhdn_classification', '022').saveEx();
    ML.po(trx, 'c_bpartner', 121).set('taxid', 'C99000000005').saveEx();   // a buyer with a tax number but NO LHDN facts: its own e-invoice is refused (B8)
    return { ok: true }; });
  const lack = sale({ bp: 121, date: '2026-11-21', lines: [{ product: 136, qty: '1', price: '40.00', tax: TX8 }] });
  const indE = (srcOf(ind.row.c_invoice_id) || {}).lhdn_einvoice_id, conE = (srcOf(c1[0].row.c_invoice_id) || {}).lhdn_einvoice_id, lackE = (srcOf(lack.row.c_invoice_id) || {}).lhdn_einvoice_id;
  say('§EINV-BATCH-SALES setup=' + setup.ok + ' typed=' + typed.ok + ' individual=' + ind.row.documentno + ' consolidated=' + c1.concat(c2).map((x) => x.row.documentno + (x.ok ? '' : '!')).join(',') + ' break=' + brk.row.documentno +
    ' lacking=' + lack.row.documentno + ' einv=' + J({ indE, conE, lackE }));

  // ---- the process, as the menu runs it ----
  const runs = [];
  async function makeFile(label) {
    const n0 = SEEN.filter((l) => /§PROC-DOWNLOAD/.test(l)).length, before = AP.lastDownload(); let out = null;
    const r = commit((trx) => { const x = AP.runInTrx(trx, 9547502, { params: { AD_Org_ID: 11, DateFrom: '2026-11-01 00:00:00', DateTo: '2026-11-30 00:00:00' } }); out = x; return { ok: x.ok, error: x.summary }; });
    const last = AP.lastDownload(), dl = last && last !== before ? await last : null; await new Promise((res) => setTimeout(res, 20));
    const run = { label, ok: r.ok, summary: out && out.summary, downloads: SEEN.filter((l) => /§PROC-DOWNLOAD/.test(l)).length - n0, file: dl, now: utcOf(CLOCK) };
    say('§EINV-BATCH-RUN ' + label + ' ok=' + r.ok + ' downloads=' + run.downloads + ' file=' + (dl ? dl.file + ' ' + dl.bytes.length + 'B' : '-') + ' summary="' + String(run.summary).slice(0, 400) + '"');
    runs.push(run); return run;
  }
  const r1 = await makeFile('nov25');                     // November not over: the consolidated month is held back
  const st1 = { ind: einv(indE), con: einv(conE), lack: einv(lackE) };
  CLOCK = Date.UTC(2026, 11, 1, 3, 4, 5);
  const r2 = await makeFile('dec01');                     // November is over: its consolidated e-invoice goes
  const st2 = { con: einv(conE), lack: einv(lackE) };
  const late = sale({ bp: 117, date: '2026-11-28', lines: [{ product: 136, qty: '1', price: '7.00', tax: TX8 }] });   // completed after November was filed
  const lateE = (srcOf(late.row.c_invoice_id) || {}).lhdn_einvoice_id, lateRow = einv(lateE), conAfter = einv(conE);
  const r3 = await makeFile('dec01-late');
  const r4 = await makeFile('dec01-again');

  const wb = (bytes) => X.read(bytes, { cellNF: true });
  const kindsOf = BATCH.kinds(COLS);
  // read one sheet's data rows (from row 6) by the column names in row 4: { name: { v, t, z, w } }
  const dataRows = (ws) => { const rng = X.utils.decode_range(ws['!ref']), names = []; for (let c = 1; c <= rng.e.c; c++) { const h = ws[X.utils.encode_cell({ r: 3, c })]; names[c] = h ? String(h.v) : null; }
    const out = []; for (let r = COLS.firstDataRow - 1; r <= rng.e.r; r++) { const o = {}; for (let c = 1; c <= rng.e.c; c++) { const cell = ws[X.utils.encode_cell({ r, c })]; if (names[c] && cell) o[names[c]] = cell; } out.push(o); } return out; };
  const valOf = (cell) => (cell == null ? null : cell.t === 'n' && /y/.test(cell.z || '') ? cell.w : String(cell.v));
  // THE EXPECTED VALUES, written here from the spec's mapping (§13.1 part 3), independently of the writer
  const expect = (d) => {
    const party = (p, pre, s) => { const o = {}; o[pre + '.TIN'] = p.tin; o[pre + '.Name'] = p.name; o[pre + '.IDType'] = p.idType; o[pre + '.IDNo'] = p.idNo; o[pre + '.SST.No'] = p.sst; o[pre + '.Email'] = p.email;
      if (s) { o[pre + '.TTX.No'] = p.ttx; o[pre + '.MSIC.Code'] = p.msic; o[pre + '.BusinessActivityDescription'] = p.activity; }
      ['AddressLine0', 'AddressLine1', 'AddressLine2'].forEach((a, i) => { o[pre + '.Address.' + a] = p.address.lines[i] == null ? null : p.address.lines[i]; });
      o[pre + '.Address.PostalZone'] = p.address.postal; o[pre + '.Address.CityName'] = p.address.city; o[pre + '.Address.State'] = p.address.state; o[pre + '.Address.CountryCode'] = p.address.country; o[pre + '.ContactNumber'] = p.phone; return o; };
    return { Documents: [Object.assign({ eInvoiceNumber: d.number, eInvoiceTypeCode: d.type, eInvoiceVersion: '1.1', IssuanceDateTime: d.issueDate + 'T' + d.issueTime, CurrencyCode: d.currency },
      party(d.supplier, 'Supplier', true), party(d.buyer, 'Buyer', false), { TotalExcludingTax: d.totals.excl, TotalIncludingTax: d.totals.incl, TotalPayableAmount: d.totals.payable, TotalNetAmount: d.totals.excl, TotalTaxAmount: d.totals.tax },
      d.period ? { FrequencyBilling: 'Monthly', 'BillingPeriod.StartDate': d.period.from, 'BillingPeriod.EndDate': d.period.to } : {})],
    DocumentLineItems: d.lines.map((l) => ({ eInvoiceNumber: d.number, ID: l.id, Classification: l.classification, DescriptionProductService: l.description, UnitPrice: l.price, Quantity: l.qty, UnitOfMeasurement: l.unit, Subtotal: l.subtotal, TotalTaxAmount: l.taxAmount, TotalExcludingTax: l.subtotal })),
    LineItemsTaxes: [].concat(...d.lines.map((l) => l.taxes.map((t) => ({ eInvoiceNumber: d.number, 'LineItem.ID': l.id, TaxType: t.type, TaxRate: t.type === 'E' ? null : BD.of(t.rate).divide(BD.of('100'), 12, BD.RoundingMode.HALF_UP).toString(), TaxAmount: t.amount, DetailsTaxExemption: t.type === 'E' ? t.exemption : null, TaxableAmount: t.taxable })))),
    DocumentTotalTax: d.taxes.map((t) => ({ eInvoiceNumber: d.number, TaxType: t.type, TotalTaxableAmount: t.taxable, TotalTaxAmount: t.amount, DetailsTaxExemption: t.type === 'E' ? t.exemption : null })) };
  };
  const compare = (book, d) => { const want = expect(d), diffs = []; let fields = 0;
    Object.keys(want).forEach((sn) => { const got = dataRows(book.Sheets[sn]);
      if (got.length !== want[sn].length) diffs.push(sn + ': rows want ' + want[sn].length + ' got ' + got.length);
      want[sn].forEach((w, i) => Object.keys(w).forEach((kk) => { fields++; const g = valOf(got[i] && got[i][kk]); if (!(nul(w[kk]) === nul(g) || decEq(w[kk], g))) diffs.push(sn + '[' + i + '].' + kk + ': want ' + J(w[kk]) + ' got ' + J(g)); })); });
    return { diffs, fields }; };
  const docAt = (id, now) => { const p = FB.prepareFromBooks(q, id, { rules: RULES, codes: CODES, now }); return p.ok ? p.doc : null; };

  // B1 COLUMNS = the template
  await guard('B1', 'the column facts = LHDN\'s template', async () => {
    if (!fs.existsSync(TEMPLATE)) { inconclusive('B1', 'LHDN\'s template not on disk (' + TEMPLATE + ')'); return; }
    const BL = await import(url.pathToFileURL(path.join(ERP0, 'einvoice/my/build_lhdn_codes.mjs')).href); let fresh; try { fresh = BL.readColumns(TEMPLATE); } catch (e) { inconclusive('B1', e.message); return; }
    check('B1', 'sheets', 'the 11 visible sheets in the template\'s order: ' + fresh.sheets.map((s) => s.name).join(','), J(COLS.sheets.map((s) => s.name)) === J(fresh.sheets.map((s) => s.name)) && fresh.sheets.length === 11, COLS.sheets.map((s) => s.name));
    fresh.sheets.forEach((s, i) => check('B1', s.name, s.name + ': ' + s.columns.length + ' columns, each name / need / length / sample type / format = the template', J(COLS.sheets[i] && COLS.sheets[i].columns) === J(s.columns), { file: COLS.sheets[i] && COLS.sheets[i].columns.length }));
    check('B1', 'labels', 'column A\'s row labels = the template\'s ' + J(fresh.labels), J(COLS.labels) === J(fresh.labels), COLS.labels);
  });
  const f1 = r1.file && wb(r1.file.bytes), f2 = r2.file && wb(r2.file.bytes);
  // B2 STRUCTURE
  await guard('B2', 'the file\'s structure', async () => {
    if (!f1) { check('B2', 'file', 'the first run downloaded a file', false, r1); return; }
    check('B2', 'sheets', 'the written file has the 11 sheets in the template\'s order and no other', J(f1.SheetNames) === J(COLS.sheets.map((s) => s.name)), f1.SheetNames);
    let tpl = null; if (fs.existsSync(TEMPLATE)) tpl = X.read(fs.readFileSync(TEMPLATE)); else inconclusive('B2', 'template not on disk: row 4 compared with the column facts only');
    const bad = []; COLS.sheets.forEach((s) => { const ws = f1.Sheets[s.name], ts = tpl && tpl.Sheets[s.name], rng = X.utils.decode_range((ts || ws)['!ref']);
      for (let c = 1; c <= rng.e.c; c++) { const a = ws[X.utils.encode_cell({ r: 3, c })], b = ts ? ts[X.utils.encode_cell({ r: 3, c })] : { v: (s.columns[c - 1] || {}).name };
        if (nul(a && a.v) !== nul(b && b.v)) bad.push(s.name + '!' + X.utils.encode_cell({ r: 3, c }) + ' ' + J(a && a.v) + ' vs ' + J(b && b.v)); }
      const a5 = ws.A5, row5 = Object.keys(ws).filter((kk) => /^[A-Z]+5$/.test(kk));
      if (!a5 || a5.v !== COLS.labels[4] || row5.length !== 1) bad.push(s.name + ' row 5 = ' + J(row5)); });
    check('B2', 'row4', 'row 4 of every sheet = the template\'s row 4 cell for cell' + (tpl ? '' : ' (facts)') + '; row 5 holds only A5 "' + COLS.labels[4] + '"', !bad.length, bad.slice(0, 6));
    const d = f1.Sheets.Documents, lr = X.utils.decode_range(d['!ref']).e.r + 1, li = f1.Sheets.DocumentLineItems;
    check('B2', 'rows', 'data from row 6, no row after the last data row (FAQ Q28): Documents ends at row ' + lr + ' (1 document), DocumentLineItems at ' + (X.utils.decode_range(li['!ref']).e.r + 1) + ' (2 lines)', !!d.B6 && lr === 6 && X.utils.decode_range(li['!ref']).e.r + 1 === 7 && !d.B7, { lr });
  });
  // B3 INDIVIDUAL
  await guard('B3', 'the individual e-invoice', async () => {
    const d = docAt(indE, r1.now); if (!f1 || !d) { check('B3', 'prepared', 'the file and Joe Block\'s prepared document exist', false, { f1: !!f1, d: !!d }); return; }
    const c = compare(f1, d); say('§EINV-BATCH-VALUES individual number=' + d.number + ' fields=' + c.fields + ' diffs=' + c.diffs.length);
    check('B3', 'values', 'Joe Block\'s invoice ' + d.number + ' read back column by column = the document on every one of ' + c.fields + ' fields (Documents 1, DocumentLineItems 2, LineItemsTaxes 2, DocumentTotalTax 2)', !c.diffs.length && c.fields > 60, c.diffs.slice(0, 8));
    const t = dataRows(f1.Sheets.LineItemsTaxes), e = t.find((r) => r.TaxType && r.TaxType.v === 'E'), s8 = t.find((r) => r.TaxType && r.TaxType.v === '02');
    check('B3', 'rate', 'the 8 % tax\'s rate is the FRACTION 0.08 (shown ' + (s8 && s8.TaxRate && s8.TaxRate.w) + '); the exempt line has NO rate and its exemption text', s8 && s8.TaxRate && s8.TaxRate.v === 0.08 && e && !e.TaxRate && /Exempted/.test(e.DetailsTaxExemption && e.DetailsTaxExemption.v), { s8: s8 && s8.TaxRate, e: e && Object.keys(e) });
    const inv = one('SELECT totallines, grandtotal FROM c_invoice WHERE c_invoice_id=?', [ind.row.c_invoice_id]), D0 = dataRows(f1.Sheets.Documents)[0];
    check('B3', 'books', 'TotalExcludingTax / TotalIncludingTax = the books by SQL (' + inv.totallines + ' / ' + inv.grandtotal + ')', decEq(D0.TotalExcludingTax && D0.TotalExcludingTax.v, inv.totallines) && decEq(D0.TotalIncludingTax && D0.TotalIncludingTax.v, inv.grandtotal), { D0: D0.TotalExcludingTax, inv });
  });
  // B4 CONSOLIDATED
  await guard('B4', 'the consolidated month', async () => {
    const d = docAt(conE, r2.now); if (!f2 || !d) { check('B4', 'prepared', 'the second run\'s file and the November document exist', false, { f2: !!f2, d: !!d }); return; }
    const c = compare(f2, d), L = dataRows(f2.Sheets.DocumentLineItems), D0 = dataRows(f2.Sheets.Documents)[0] || {}, nos = c1.map((x) => x.row.documentno), nos2 = c2.map((x) => x.row.documentno);
    say('§EINV-BATCH-VALUES consolidated number=' + d.number + ' fields=' + c.fields + ' diffs=' + c.diffs.length + ' lines=' + J(L.map((l) => l.DescriptionProductService && l.DescriptionProductService.v)));
    check('B4', 'values', 'the November consolidated e-invoice read back = the document on every one of ' + c.fields + ' fields', !c.diffs.length, c.diffs.slice(0, 8));
    check('B4', 'chains', 'two lines "Receipt ' + nos[0] + ' - ' + nos[2] + '", "Receipt ' + nos2[0] + ' - ' + nos2[1] + '", class ' + RULES.consolidatedClassification.value, J(L.map((l) => l.DescriptionProductService.v)) === J(['Receipt ' + nos[0] + ' - ' + nos[2], 'Receipt ' + nos2[0] + ' - ' + nos2[1]]) && L.every((l) => l.Classification.v === '004'), L.map((l) => [l.DescriptionProductService && l.DescriptionProductService.v, l.Classification && l.Classification.v]));
    check('B4', 'buyer', 'buyer General Public / EI00000000010 / NA; FrequencyBilling Monthly; BillingPeriod 2026-11-01 .. 2026-11-30', valOf(D0['Buyer.Name']) === 'General Public' && valOf(D0['Buyer.TIN']) === RULES.generalPublicTin.value && valOf(D0['Buyer.IDNo']) === 'NA' &&
      valOf(D0.FrequencyBilling) === 'Monthly' && valOf(D0['BillingPeriod.StartDate']) === '2026-11-01' && valOf(D0['BillingPeriod.EndDate']) === '2026-11-30', { n: valOf(D0['Buyer.Name']), f: valOf(D0.FrequencyBilling), s: valOf(D0['BillingPeriod.StartDate']), e: valOf(D0['BillingPeriod.EndDate']) });
  });
  // B5 TYPES
  await guard('B5', 'cell types', async () => {
    if (!f1 || !f2) { inconclusive('B5', 'no file'); return; }
    const bad = []; let n = 0;
    [f1, f2].forEach((book) => COLS.sheets.forEach((s) => { const ks = kindsOf[s.name]; dataRows(book.Sheets[s.name]).forEach((r) => s.columns.forEach((c, i) => { const cell = r[c.name]; if (!cell) return; n++;
      const want = ks[i].kind === 's' ? 's' : 'n'; if (cell.t !== want) bad.push(s.name + '.' + c.name + ' type ' + cell.t + ' want ' + want);
      if (c.z && (cell.z || 'General') !== c.z) bad.push(s.name + '.' + c.name + ' format ' + J(cell.z) + ' want ' + J(c.z)); })); }));
    check('B5', 'types', 'each of ' + n + ' cells written has its column\'s type (LHDN\'s sample cell: text codes stay text, "01" not 1) and number format', !bad.length && n > 100, bad.slice(0, 8));
    const D0 = dataRows(f1.Sheets.Documents)[0], it = D0.IssuanceDateTime;
    check('B5', 'date', 'IssuanceDateTime is a DATE cell reading back as the moment the file was made, UTC: ' + r1.now + ' (got ' + (it && it.w) + ', serial ' + (it && it.v) + ')', it && it.t === 'n' && it.w === r1.now, it);
    const money = []; [f1, f2].forEach((book) => ['Documents', 'DocumentLineItems', 'LineItemsTaxes', 'DocumentTotalTax'].forEach((sn) => dataRows(book.Sheets[sn]).forEach((r) => Object.keys(r).forEach((kk) => { if (/Amount|Total|Subtotal|UnitPrice/.test(kk) && r[kk].t === 'n') money.push(String(r[kk].v)); }))));
    const odd = money.filter((v) => !/^-?\d+(\.\d{1,2})?$/.test(v));
    check('B5', 'no-float', 'every one of ' + money.length + ' money cells reads back with at most 2 decimals (no float artefact)', money.length > 10 && !odd.length, odd);
    check('B5', 'version', 'eInvoiceVersion = ' + RULES.portalDocumentVersion.value + ' (' + RULES.portalDocumentVersion.src.slice(0, 60) + '...)', valOf(D0.eInvoiceVersion) === '1.1', valOf(D0.eInvoiceVersion));
  });
  // B6 SPLIT
  await guard('B6', 'the split', async () => {
    const d = docAt(indE, r1.now); if (!d) { inconclusive('B6', 'no document'); return; }
    const many = Array.from({ length: 101 }, (_, i) => Object.assign({}, d, { number: 'S' + String(i).padStart(3, '0') })), r = BATCH.files(many, { rules: RULES, cols: COLS });
    const per = r.files.map((f) => { const b = wb(f.bytes), nos = dataRows(b.Sheets.Documents).map((x) => x.eInvoiceNumber.v); return { n: nos.length, uniq: new Set(nos).size, bytes: f.bytes.length }; });
    check('B6', 'count', '101 documents -> ' + RULES.batchMaxDocs.value + ' + 1 in two files, eInvoiceNumber unique in each, each file under ' + RULES.batchMaxMB.value + ' MB (FAQ Q25): ' + J(per), J(per.map((p) => p.n)) === J([100, 1]) && per.every((p) => p.uniq === p.n && p.bytes <= RULES.batchMaxMB.value * 1048576) && !r.refused.length, per);
    const huge = Object.assign({}, d, { number: 'HUGE', lines: [Object.assign({}, d.lines[0], { description: 'x'.repeat(RULES.batchMaxMB.value * 1048576 + 10) })].concat(d.lines.slice(1)) }), r2b = BATCH.files([huge, Object.assign({}, d, { number: 'OK1' })], { rules: RULES, cols: COLS });
    check('B6', 'too-big', 'a document alone over ' + RULES.batchMaxMB.value + ' MB is refused by name, the other kept in one file', r2b.refused.length === 1 && r2b.refused[0].number === 'HUGE' && r2b.files.length === 1 && J(r2b.files[0].numbers) === J(['OK1']), { refused: r2b.refused.map((x) => x.number), files: r2b.files.map((f) => f.numbers) });
    const r3 = BATCH.files([d, Object.assign({}, d)], { rules: RULES, cols: COLS });
    check('B6', 'duplicate', 'the same eInvoiceNumber twice -> the second refused by name (unique in the file)', r3.refused.length === 1 && r3.files.length === 1 && r3.files[0].numbers.length === 1, r3.refused);
  });
  // B7 PURE: a hand-built facts object (what the PDF doorway makes) -> the same bytes with no ERP module
  await guard('B7', 'pure', async () => {
    const CTX = { rules: RULES, codes: CODES, now: r1.now }, NAME = 'pure.xlsx';
    const HAND = { number: ind.row.documentno, kind: '01', consolidated: false, period: { from: '2026-11-04 00:00:00', to: '2026-11-04 00:00:00' }, currency: 'MYR', sales: 1, books: { excl: '337.50', incl: '361.50' },
      seller: { name: 'HQ', tin: 'C99000000001', idType: 'BRN', idNo: '202601000001', sst: null, ttx: null, msic: '46510', activity: 'Wholesale of garden supplies', phone: '+60312345678', email: 'hq@example.test',
        address: { lines: ['2828 SW Corbett Ave', 'Suite 130'], city: 'Portland', postal: '97201', countryIso2: 'MY', country: 'MYS', state: '14' } },
      buyer: { name: 'Joe Block', tin: 'C99000000003', idType: 'BRN', idNo: '202601000002', sst: null, ttx: null, phone: '+60387654321', email: null,
        address: { lines: ['123 Oak St'], city: 'Hartford', postal: '04460', countryIso2: 'US', country: 'USA', state: null } },
      lines: [{ id: '10', description: 'Fertilizer #50', qty: '2', price: '150', subtotal: '300', unit: 'EA', classification: '022', tax: { name: 'W-EINV Service Tax 8%', type: '02', rate: '8', exemption: null, amount: '24' } },
        { id: '20', description: 'Patio Table', qty: '3', price: '12.5', subtotal: '37.5', unit: 'EA', classification: '022', tax: { name: 'W-EINV Exempt', type: 'E', rate: '0', exemption: 'Exempted under the Service Tax (Persons Exempted) Order', amount: '0' } }] };
    const books = FB.prepareFromBooks(q, indE, CTX); if (!books.ok) { check('B7', 'erp', 'the ERP path prepares Joe Block\'s invoice', false, books.missing); return; }
    const erpBytes = BATCH.files([books.doc], { rules: RULES, cols: COLS, name: () => NAME }).files[0].bytes;
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'einvb-pure-')), inF = path.join(tmp, 'in.json'); fs.writeFileSync(inF, JSON.stringify({ facts: HAND, ctx: CTX, cols: COLS }));
    const child = "const fs=require('fs'),url=require('url'),path=require('path');(async()=>{const a=JSON.parse(fs.readFileSync(process.argv[1],'utf8')),W=process.argv[2];" +
      "const D=await import(url.pathToFileURL(path.join(W,'einvoice/my/lhdn_doc.mjs')).href),B=await import(url.pathToFileURL(path.join(W,'einvoice/my/lhdn_batch.mjs')).href);" +
      "const r=D.prepare(a.facts,a.ctx);const f=r.ok?B.files([r.doc],{rules:a.ctx.rules,cols:a.cols,name:()=>'pure.xlsx'}).files[0]:null;const mods=Object.keys(require.cache).map((m)=>path.basename(m));" +
      "process.stdout.write(JSON.stringify({ok:r.ok,missing:r.missing,hex:f?Buffer.from(f.bytes).toString('hex'):null,mods}));})().catch((e)=>process.stdout.write(JSON.stringify({crash:String(e&&e.message)})));";
    let out = {}; try { out = JSON.parse(cp.execFileSync(process.execPath, ['-e', child, inF, W], { cwd: tmp, encoding: 'utf8', maxBuffer: 1 << 27 })); } catch (e) { out = { crash: String(e.stdout || e.message).slice(0, 300) }; }
    fs.rmSync(tmp, { recursive: true, force: true });
    const same = out.hex === Buffer.from(erpBytes).toString('hex'), eng = (out.mods || []).filter((m) => /^(model_layer|ws_kernel|crud_.*|plugin_registry|ad_.*|ledger_core|idmp_.*|xlsx.*)\.js$/.test(m));
    say('§EINV-BATCH-PURE child ok=' + out.ok + ' modules=' + J(out.mods) + ' bytesSame=' + same + ' bytes=' + erpBytes.length + (out.crash ? ' crash=' + out.crash : ''));
    check('B7', 'bytes', 'a bare Node child importing ONLY lhdn_doc + lhdn_batch writes the hand-built facts\' file byte-identical to the ERP path (' + erpBytes.length + ' B)', out.ok === true && same, { ok: out.ok, crash: out.crash, missing: out.missing });
    check('B7', 'no-erp', 'the child loaded no ERP engine and no SheetJS: ' + J(out.mods), Array.isArray(out.mods) && !eng.length, eng);
    const src = fs.readFileSync(path.join(W, 'einvoice/my/lhdn_batch.mjs'), 'utf8'), imps = []; let m; const re = /(?:^|\n)\s*import\s[^'"]*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)|require\(\s*['"]([^'"]+)['"]\s*\)/g; while ((m = re.exec(src))) imps.push(m[1] || m[2] || m[3]);
    check('B7', 'imports', 'lhdn_batch.mjs imports nothing: ' + J(imps), !imps.length, imps);
  });
  // B8 PROCESS
  await guard('B8', 'the process', async () => {
    check('B8', 'run1', 'run 1 (clock ' + r1.now + '): ONE file downloaded holding only Joe Block\'s ' + ind.row.documentno + '; Joe Block\'s e-invoice Filed in it', r1.ok && r1.downloads === 1 && r1.file && f1 && J(dataRows(f1.Sheets.Documents).map((x) => x.eInvoiceNumber.v)) === J([st1.ind.documentno]) && st1.ind.status === 'FI' && st1.ind.batchfile === r1.file.file, { r1: { ok: r1.ok, d: r1.downloads, f: r1.file && r1.file.file }, ind: st1.ind && [st1.ind.status, st1.ind.batchfile] });
    check('B8', 'refused', 'the TaxID buyer with no LHDN facts (' + lack.row.documentno + ') is NOT in the file, still Prepared, and named with what is missing and where to type it', st1.lack && st1.lack.status === 'PR' && new RegExp(st1.lack.documentno + ':[^|]*registration').test(r1.summary || '') && /Business Partner/.test(r1.summary || ''), { st: st1.lack && st1.lack.status, summary: r1.summary });
    check('B8', 'held', 'the November consolidated e-invoice is held back while November is not over (clock ' + r1.now + '), still Prepared, and named', st1.con && st1.con.status === 'PR' && new RegExp('Held back[^|]*' + st1.con.documentno).test(r1.summary || ''), { st: st1.con && st1.con.status, summary: r1.summary });
    check('B8', 'run2', 'run 2 (clock ' + r2.now + '): ONE file holding the November consolidated e-invoice ' + (st2.con && st2.con.documentno) + ', now Filed with BatchFile = that file', r2.downloads === 1 && f2 && J(dataRows(f2.Sheets.Documents).map((x) => x.eInvoiceNumber.v)) === J([st2.con.documentno]) && st2.con.status === 'FI' && st2.con.batchfile === r2.file.file && st2.lack.status === 'PR', { d: r2.downloads, con: st2.con && [st2.con.status, st2.con.batchfile], file: r2.file && r2.file.file });
    check('B8', 'again', 'run 4 (nothing new Prepared but the refused one): no file, no download; the refused one still named', r4.ok && r4.downloads === 0 && !(r4.file) && new RegExp(lack.row.documentno).test(r4.summary || ''), { d: r4.downloads, summary: r4.summary });
    check('B8', 'log', 'each run printed its §EINV-BATCH line (prepared / refused / heldBack / files / docs / bytes) and §EINV-COST', SEEN.filter((l) => /§EINV-BATCH org=11 .*files=/.test(l)).length === 4 && SEEN.filter((l) => /§EINV-COST docs=/.test(l)).length >= 4, SEEN.filter((l) => /§EINV-BATCH org=/.test(l)));
  });
  // B9 LATE SALE
  await guard('B9', 'a sale after its month was filed', async () => {
    const want = st2.con.documentno + '-2';
    check('B9', 'number', 'a November sale completed after November was filed (' + late.row.documentno + ') goes into a NEW consolidated e-invoice numbered ' + want + ' (got ' + (lateRow && lateRow.documentno) + ')', late.ok && lateRow && lateE !== conE && lateRow.documentno === want && lateRow.status === 'PR', { lateE, conE, row: lateRow && [lateRow.documentno, lateRow.status] });
    check('B9', 'untouched', 'the filed one is untouched (status FI, totals ' + st2.con.totallines + ' / ' + st2.con.grandtotal + ')', conAfter.status === 'FI' && decEq(conAfter.grandtotal, st2.con.grandtotal) && conAfter.batchfile === st2.con.batchfile, conAfter);
    const f3 = r3.file && wb(r3.file.bytes), nos = f3 ? dataRows(f3.Sheets.Documents).map((x) => x.eInvoiceNumber.v) : null;
    check('B9', 'filed', 'run 3 files it alone, in its own file: ' + J(nos), r3.downloads === 1 && J(nos) === J([want]) && einv(lateE).status === 'FI', { d: r3.downloads, nos });
  });

  const cs = ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8', 'B9'].map(verdict), red = cs.some((v) => v === 'FAIL'), v = !ALL.judged ? 'INCONCLUSIVE' : red ? 'FAIL' : (cs.some((v2) => v2 === 'INCONCLUSIVE') || Object.keys(CASES).some((c) => CASES[c].inc)) ? 'INCONCLUSIVE' : 'PASS';
  say('§EINV-BATCH verdict=' + v + ' judged=' + ALL.judged + ' failed=' + ALL.failed + (MUTANT ? ' mutant=' + MUTANT : ''));
  if (process.env.EINV_MUTANTS === '1' && !MUTANT) {
    const MUT = [['MB1-columns-swapped', 'B3', 'einvoice/my/lhdn_batch.mjs', "o[pre + '.TIN'] = p.tin; o[pre + '.Name'] = p.name;", "o[pre + '.TIN'] = p.name; o[pre + '.Name'] = p.tin;"],
      ['MB2-rate-as-percent', 'B3', 'einvoice/my/lhdn_batch.mjs', "TaxRate: t.type === 'E' ? null : percentToFraction(t.rate)", "TaxRate: t.type === 'E' ? null : t.rate"],
      ['MB3-date-as-text', 'B5', 'einvoice/my/lhdn_batch.mjs', "return { kind: /y/.test(c.z || '') ? 'date' : 'n', z: c.z };", "return { kind: /y/.test(c.z || '') ? 's' : 'n', z: c.z };"],
      ['MB4-101-in-one-file', 'B6', 'einvoice/my/lhdn_batch.mjs', 'const maxN = ctx.rules.batchMaxDocs.value,', 'const maxN = ctx.rules.batchMaxDocs.value + 1,'],
      ['MB5-import-planted', 'B7', 'einvoice/my/lhdn_batch.mjs', "'use strict';\n", "'use strict';\nimport '../../bigdecimal.js';\n"],
      ['MB6-status-not-set', 'B8', 'plugins/einvoice_my.mjs', ".set('status', 'FI').set('batchfile', f.name)", ".set('batchfile', f.name)"],
      ['MB7-late-sale-reuses-number', 'B9', 'einvoice/my/lhdn_file.mjs', "(before ? '-' + (before + 1) : '')", "''"]];
    let killed = 0;
    for (const [m, cs1, file, from, to] of MUT) {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'einvb-'));
      ['einvoice/einv_month.mjs', 'einvoice/my/lhdn_doc.mjs', 'einvoice/my/lhdn_facts_books.mjs', 'einvoice/my/lhdn_ubl.mjs', 'einvoice/my/lhdn_file.mjs', 'einvoice/my/lhdn_batch.mjs', 'einvoice/my/lhdn_rules.json', 'einvoice/my/lhdn_codes.json',
        'einvoice/my/lhdn_batch_columns.json', 'plugins/einvoice_my.mjs', 'bigdecimal.js'].forEach((f) => { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.copyFileSync(path.join(ERP0, f), path.join(dir, f)); });
      const src = fs.readFileSync(path.join(dir, file), 'utf8'), n = src.split(from).length - 1;
      if (n !== 1) { say('§EINV-BATCH-MUTANT ' + m + ' NOT-APPLIED occurrences=' + n); fs.rmSync(dir, { recursive: true, force: true }); continue; }
      fs.writeFileSync(path.join(dir, file), src.replace(from, to));
      let o = ''; try { o = cp.execFileSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { EINV_MUTANT: m, EINV_MIRROR: dir, EINV_MUTANTS: '' }), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 27 }); } catch (e) { o = String(e.stdout || ''); }
      const line = (o.match(new RegExp('§EINV-BATCH-' + cs1 + ' verdict=\\S+.*')) || [''])[0], kd = /verdict=FAIL/.test(line); if (kd) killed++;
      say('§EINV-BATCH-MUTANT ' + m + ' target=' + cs1 + ' ' + (kd ? 'KILLED' : 'SURVIVED') + ' child="' + line + '"'); fs.rmSync(dir, { recursive: true, force: true }); }
    say('§EINV-BATCH-MUTANTS killed=' + killed + ' of=' + MUT.length + ' verdict=' + (killed === MUT.length ? 'PASS' : 'FAIL')); if (killed !== MUT.length) process.exitCode = 1; }
  if (v !== 'PASS') process.exitCode = 1;
})().catch((e) => { say('§EINV-BATCH verdict=FAIL crashed=' + (e && e.stack)); process.exitCode = 1; });
