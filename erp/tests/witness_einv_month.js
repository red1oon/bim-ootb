#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-EINV-MONTH (bim-compiler prompts/EINVOICE_MY.md §9 E2 SPEC, from §8 AGREED: "the e-invoice flows from the invoice's Complete"). READ THE LOG: every verdict is a §EINV-MONTH line;
//   the exit code is not the evidence. INCONCLUSIVE when a case judged nothing. A mutant that CRASHES is not a kill: its child must print the named case FAIL.
// THE ISSUE it proves or disproves: completing a sales invoice of an org in Malaysia files it for LHDN in the SAME save - its own e-invoice (a buyer with a tax number, or a sale over the RM limit
//   without the relaxation) or the month's consolidated e-invoice - through the plugin's after-Complete event handler (legacy DOC_AFTER_COMPLETE), never blocking the Complete; a period process
//   files what the handler did not see; nothing is filed twice; nothing is filed for an org outside Malaysia or while the plugin is stopped. M1..M10 = the spec's claims, in its words.
//   M11 (§10 E2b): the e-Invoice tab on the Invoice window shows exactly the e-invoice the invoice is in (the real ad_parser + ad_gridtab over the staged dictionary).
// Real engines: ws_kernel (the model layer, processIt), ad_modelval (the event bus), ad_process, plugin_registry; the bundle is installed and woken exactly as the page does (need({table:'c_invoice'})).
// The demo books are prepared through their OWN save paths: a MYR sales price list, HQ's location in Malaysia (C_Location.C_Country_ID 238), one partner's TaxID; invoices are made from demo
//   invoice 109's header and line (MYR, the 0 % 'Standard' tax so the RM 10,000.00 / 10,000.01 boundary is exact) and completed by ML.processIt (posting off: no MYR rate in the demo books).
// Command: node erp/tests/witness_einv_month.js        (EINV_MUTANTS=1 adds the mutant sweep)
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), url = require('url');
if (!global.window) global.window = {};
if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
const ERP0 = path.join(__dirname, '..'), MIRROR = process.env.EINV_MIRROR || '';   // a mutant child reads the bundle + einvoice/ from a mirror (the engines stay the tree's)
const PLUG = MIRROR ? path.join(MIRROR, 'plugins') : path.join(ERP0, 'plugins'), MUTANT = process.env.EINV_MUTANT || '';
const SQLJS = process.env.SQLJS_DIR || '/home/red1/bim-ootb/tests/node_modules/sql.js'; process.env.SQLJS = SQLJS;
const _log = console.log, SEEN = []; console.log = function () { const s = Array.prototype.join.call(arguments, ' '); SEEN.push(s); if (/§EINV/.test(s) && !MUTANT) _log('    ' + s); };
const say = (s) => _log(s), CASES = {}, ALL = { judged: 0, failed: 0 }, J = JSON.stringify;
function check(cs, key, rule, ok, info) { const c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0 }; c.judged++; ALL.judged++; if (!ok) { c.failed++; ALL.failed++; } say('  §EINV-MONTH-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + String(J(info)).slice(0, 600))); }
function verdict(cs) { const c = CASES[cs] || { judged: 0, failed: 0 }, v = !c.judged ? 'INCONCLUSIVE' : c.failed ? 'FAIL' : 'PASS'; say('§EINV-MONTH-' + cs + ' verdict=' + v + ' judged=' + c.judged + ' failed=' + c.failed + (MUTANT ? ' mutant=' + MUTANT : '')); return v; }
async function guard(cs, rule, fn) { try { await fn(); } catch (e) { check(cs, 'threw', rule, false, String(e && (e.stack || e.message)).slice(0, 400)); } }

(async function main() {
  const SQL = await require(SQLJS)({ locateFile: (f) => path.join(SQLJS, 'dist', f) }), db = new SQL.Database(new Uint8Array(fs.readFileSync(path.join(ERP0, 'ad_seed.db'))));
  fs.readFileSync(path.join(ERP0, 'patches/ad_seed.db.sql'), 'utf8').split(/;\s*\n/).forEach((st) => { st = st.replace(/^\s*--[^\n]*\n?/gm, '').trim(); if (st) try { db.run(st); } catch (e) { /* as the page's loader */ } });
  const K = require(path.join(ERP0, 'ws_kernel.js')), k = K.build(db), ML = k.ML, AP = require(path.join(ERP0, 'ad_process.js')), MV = require(path.join(ERP0, 'ad_modelval.js')), PR = require(path.join(ERP0, 'plugin_registry.js'));
  const S = { clientId: 11, orgId: 11, userId: 100, roleId: 102, warehouseId: 103, actor: 'witness:einv-month' }, q = (s, p) => k.q(s, p || []), one = (s, p) => q(s, p)[0] || null;
  const commit = (fn, envx) => { const trx = new ML.Trx(k.q, Object.assign(k.env(S), { noPost: true }, envx || {})); let r; try { r = fn(trx) || { ok: true }; } catch (e) { r = { ok: false, error: 'threw: ' + e.message }; }
    const ok = r.ok !== false, ops = ok ? trx.groupOps() : []; let cerr = null; if (ok && ops.length) { try { k.commit(S, ops, { ws: 'einv-month' }); } catch (e) { cerr = e.message; } } (trx.log || []).forEach((l) => console.log(l));
    return Object.assign({}, r, { ok: ok && !cerr, commitError: cerr, log: trx.log || [] }); };
  // ---- the plugin, installed and woken as the page does ----
  const host = { engineVersion: '1.0.0', db: { query: (s, p) => q(s, p), run: (s, p) => db.run(s, p || []) }, ops: { append: () => 1 }, process: AP, docAction: ML, modelval: MV,
    import: (u) => import(/^file:/.test(u) ? u : url.pathToFileURL(path.resolve(PLUG, u)).href) };
  const reg = PR.create(host), ID = 'org.kernel.einvoice-my';
  await reg.installBundle('einvoice_my.mjs'); await reg.startBundle(ID); await reg.need({ table: 'c_invoice' });
  say('§EINV-MONTH-LOAD mutant=' + (MUTANT || 'none') + ' bundle=' + (reg.get ? (reg.list().find((x) => x.id === ID) || {}).state : '?') + ' wired=' + SEEN.some((l) => /§EINV-E2 ready/.test(l)));
  // ---- the books, through their own save paths ----
  const setup = commit((trx) => {
    ML.newRecord(trx, 'm_pricelist', { ad_org_id: 0, name: 'Sales MYR', c_currency_id: 301, issopricelist: 'Y', isdefault: 'N', priceprecision: 2, istaxincluded: 'N', enforcepricelimit: 'N' }).saveEx();
    ML.po(trx, 'c_location', 114).set('c_country_id', 238).saveEx();          // HQ (org 11) in Malaysia; Store Central (org 12) stays in the US
    ML.po(trx, 'c_bpartner', 118).set('taxid', 'C99000000003').saveEx();     // Joe Block: a buyer with a tax number
    return { ok: true }; });
  const PL = one("SELECT m_pricelist_id AS id FROM m_pricelist WHERE name='Sales MYR'"), H = one('SELECT * FROM c_invoice WHERE c_invoice_id=109'), LN = one('SELECT * FROM c_invoiceline WHERE c_invoice_id=109');
  say('§EINV-MONTH-SETUP ok=' + setup.ok + ' pricelist=' + (PL && PL.id) + ' hqCountry=' + (one('SELECT c.countrycode AS c FROM ad_orginfo i JOIN c_location l ON l.c_location_id=i.c_location_id JOIN c_country c ON c.c_country_id=l.c_country_id WHERE i.ad_org_id=11') || {}).c);
  const SKIPH = /^(c_invoice_id|c_invoice_uu|documentno|docstatus|docaction|processed|posted|processing|ispaid|totallines|grandtotal|created|updated|c_order_id|ref_invoice_id|reversal_id|isapproved)$/, SKIPL = /^(c_invoiceline_id|c_invoiceline_uu|c_invoice_id|linenetamt|linetotalamt|taxamt|created|updated|c_orderline_id|m_inoutline_id|processed)$/;
  function sale(o) {   // { org, bp, date, amount } -> the completed invoice row + the save's log
    const r = commit((trx) => { const f = {}; Object.keys(H).forEach((c) => { if (!SKIPH.test(c) && H[c] != null) f[c] = H[c]; });
      Object.assign(f, { ad_org_id: o.org || 11, c_bpartner_id: o.bp, c_bpartner_location_id: (one('SELECT c_bpartner_location_id AS l FROM c_bpartner_location WHERE c_bpartner_id=? ORDER BY 1', [o.bp]) || {}).l, m_pricelist_id: PL.id, c_currency_id: 301, dateinvoiced: o.date + ' 00:00:00', dateacct: o.date + ' 00:00:00', docstatus: 'DR', docaction: 'CO' });
      const inv = ML.newRecord(trx, 'c_invoice', f).saveEx(), lf = {}; Object.keys(LN).forEach((c) => { if (!SKIPL.test(c) && LN[c] != null) lf[c] = LN[c]; });
      Object.assign(lf, { ad_org_id: o.org || 11, c_invoice_id: inv.id(), qtyentered: 1, qtyinvoiced: 1, priceentered: o.amount, priceactual: o.amount, pricelist: o.amount, c_tax_id: 104 }); ML.newRecord(trx, 'c_invoiceline', lf).saveEx();
      const p = ML.processIt(trx, 'c_invoice', inv.id(), 'CO'); return { ok: p.ok, error: p.msg }; });
    const row = one('SELECT * FROM c_invoice ORDER BY c_invoice_id DESC LIMIT 1'); return Object.assign({ row, ok: r.ok, error: r.error || r.commitError, log: r.log }); }
  const srcOf = (id) => one('SELECT * FROM lhdn_einvoicesource WHERE ad_table_id=318 AND record_id=?', [id]), einv = (id) => one('SELECT * FROM lhdn_einvoice WHERE lhdn_einvoice_id=?', [id]);
  const nRows = () => ({ e: one('SELECT count(*) AS n FROM lhdn_einvoice').n, s: one('SELECT count(*) AS n FROM lhdn_einvoicesource').n });
  const prepare = (from, to) => { let out = null; const r = commit((trx) => { const x = AP.runInTrx(trx, 9547501, { params: { AD_Org_ID: 11, DateFrom: from + ' 00:00:00', DateTo: to + ' 00:00:00' } }); out = x; return { ok: x.ok, error: x.summary }; });
    return { ok: r.ok, summary: out && out.summary, line: r.log.filter((l) => /^§EINV-PREPARE/.test(l))[0] || '' }; };

  // M1 RULES = LHDN's text in EINVOICE_MY §0
  await guard('M1', 'the rules file equals §0', async () => {
    const RU = JSON.parse(fs.readFileSync(path.join(MIRROR || ERP0, 'einvoice/my/lhdn_rules.json'), 'utf8'));
    let lane = ''; try { lane = cp.execFileSync('git', ['-C', process.env.BC || '/home/red1/bim-compiler', 'show', 'origin/master:prompts/EINVOICE_MY.md'], { encoding: 'utf8', maxBuffer: 1 << 26 }); } catch (e) { lane = ''; }
    if (!lane) { say('  §EINV-MONTH-CHECK case=M1 INCONCLUSIVE why="EINVOICE_MY.md not readable (BC=<bim-compiler checkout>)"'); return; }
    const want = [['exemptBelow', /below RM([\d,]+)\*\*/, (m) => Number(m[1].replace(/,/g, ''))], ['relaxationUntil', /until 31 December (\d{4})\*\*/, (m) => m[1] + '-12-31'], ['perTransactionLimit', /single transaction above RM([\d,]+)/, (m) => Number(m[1].replace(/,/g, ''))],
      ['consolidationDays', /within (\d+) calendar days after month end/, (m) => Number(m[1])], ['generalPublicTin', /General Public TIN \*\*(EI\d+)\*\*/, (m) => m[1]], ['consolidatedClassification', /classification code \*\*(\d+) "Consolidated/i, (m) => m[1]], ['cancelHours', /within \*\*(\d+) hours\*\*/, (m) => Number(m[1])]];
    want.forEach(([k, re, f]) => { const m = re.exec(lane), lhdn = m ? f(m) : undefined; check('M1', k, 'lhdn_rules.json ' + k + ' = §0 (' + J(lhdn) + ') and has a source', m && RU[k] && J(RU[k].value) === J(lhdn) && !!RU[k].src, { file: RU[k], lane: lhdn }); });
  });
  // M2 GATE: an org outside Malaysia
  let m2 = null, m4 = null;
  await guard('M2', 'not MY -> nothing filed', async () => { const n0 = nRows(), s = m2 = sale({ org: 12, bp: 117, date: '2026-11-03', amount: 50 }); const n1 = nRows();
    check('M2', 'complete', 'Store Central (US): the Complete succeeds', s.ok && s.row.docstatus === 'CO', { ok: s.ok, err: s.error, st: s.row.docstatus });
    check('M2', 'none', 'no e-invoice row and no source row for it', J(n0) === J(n1) && !srcOf(s.row.c_invoice_id), { n0, n1 }); });
  // M3 INDIVIDUAL
  let m3 = null;
  await guard('M3', 'buyer with TaxID -> its own e-invoice', async () => { m3 = sale({ bp: 118, date: '2026-11-04', amount: 120 }); const s = srcOf(m3.row.c_invoice_id), e = s && einv(s.lhdn_einvoice_id);
    check('M3', 'complete', 'the Complete succeeds', m3.ok && m3.row.docstatus === 'CO', { ok: m3.ok, err: m3.error });
    check('M3', 'row', 'one individual e-invoice: IsConsolidated N, BuyerTIN = the TaxID, GrandTotal = the invoice\'s, Status PR, DocumentNo = the invoice\'s', !!e && e.isconsolidated === 'N' && e.buyertin === 'C99000000003' && Number(e.grandtotal) === Number(m3.row.grandtotal) && e.status === 'PR' && e.documentno === m3.row.documentno, e);
    check('M3', 'same-save', 'filed in the SAME save as the Complete (its §EINV-FILE line is in that save\'s log)', m3.log.some((l) => /^§EINV-FILE invoice=\S+ kind=individual why=buyer-tax-id/.test(l)), m3.log.filter((l) => /EINV/.test(l))); });
  // M4 CONSOLIDATED by month
  await guard('M4', 'no TaxID -> the month\'s consolidated e-invoice', async () => {
    const a = [sale({ bp: 117, date: '2026-11-06', amount: 100 }), sale({ bp: 121, date: '2026-11-07', amount: 200.5 }), sale({ bp: 120, date: '2026-11-20', amount: 30.25 })], dec = sale({ bp: 117, date: '2026-12-02', amount: 40 });
    m4 = a; const ids = a.map((x) => (srcOf(x.row.c_invoice_id) || {}).lhdn_einvoice_id), e = einv(ids[0]), oracle = one('SELECT SUM(grandtotal) AS g FROM c_invoice WHERE c_invoice_id IN (' + a.map((x) => x.row.c_invoice_id).join(',') + ')').g;
    check('M4', 'one', 'three November sales without TaxID -> ONE e-invoice', ids[0] != null && ids.every((x) => x === ids[0]), ids);
    check('M4', 'header', 'it is consolidated, BuyerTIN EI00000000010, DateFrom 2026-11-01, DateTo 2026-11-30', !!e && e.isconsolidated === 'Y' && e.buyertin === 'EI00000000010' && String(e.datefrom).slice(0, 10) === '2026-11-01' && String(e.dateto).slice(0, 10) === '2026-11-30', e);
    check('M4', 'sum', 'its GrandTotal = the three invoices\' sum (independent SQL) and it has 3 source rows', !!e && Math.round(Number(e.grandtotal) * 100) === Math.round(Number(oracle) * 100) && one('SELECT count(*) AS n FROM lhdn_einvoicesource WHERE lhdn_einvoice_id=?', [ids[0]]).n === 3, { e: e && e.grandtotal, oracle });
    const de = einv((srcOf(dec.row.c_invoice_id) || {}).lhdn_einvoice_id);
    check('M4', 'next-month', 'a December sale -> a SECOND consolidated e-invoice (DateFrom 2026-12-01)', !!de && de.lhdn_einvoice_id !== ids[0] && String(de.datefrom).slice(0, 10) === '2026-12-01', de); });
  // M11 TAB (EINVOICE_MY §10.1 part 1): the e-Invoice tab on Invoice (Customer), read through the REAL parser (ad_parser getTabs) and GridTab port (ad_gridtab open + query) over the staged dictionary
  await guard('M11', 'the e-Invoice tab on the Invoice window', async () => {
    global.window = global.window || {}; const AP2 = require(path.join(ERP0, 'ad_parser.js')), GT = require(path.join(ERP0, 'ad_gridtab.js'));
    const tabs = AP2.getTabs(db, 167), ix = tabs.findIndex((t) => Number(t.id) === 9547003), tab = tabs[ix], raw = one('SELECT * FROM ad_tab WHERE ad_tab_id=9547003');
    check('M11', 'row', 'tab 9547003 is on window 167 (Invoice (Customer)), level 1, read-only, no insert, after Allocation', !!tab && !!raw && Number(raw.ad_window_id) === 167 && Number(raw.tablevel) === 1 && raw.isreadonly === 'Y' && raw.isinsertrecord === 'N' && ix === tabs.length - 1 && /^lhdn_einvoice$/i.test(tab.tableName), { raw, names: tabs.map((t) => t.name) });
    if (!tab) return;
    const tm = GT.open(db, tabs, ix), rowsFor = (inv) => { const g = GT.query(tm, (n) => (/^c_invoice_id$/i.test(n) ? inv : null), []); return { where: g.where, ids: g.where ? q('SELECT lhdn_einvoice_id AS id FROM lhdn_einvoice WHERE ' + g.where).map((r) => r.id) : [] }; };
    const want = (inv) => { const s1 = srcOf(inv); return s1 ? [s1.lhdn_einvoice_id] : []; };
    const r3 = rowsFor(m3.row.c_invoice_id), r4 = rowsFor(m4[1].row.c_invoice_id), r2 = rowsFor(m2.row.c_invoice_id), r0 = rowsFor(null);
    say('§EINV-MONTH-M11 link=' + tm.linkSource + ' detail=' + tm.isDetail + ' where="' + r3.where + '" individual=' + J(r3.ids) + ' consolidated=' + J(r4.ids) + ' unfiled=' + J(r2.ids) + ' noParent=' + J(r0.ids));
    check('M11', 'individual', 'M3\'s invoice -> exactly its individual e-invoice', J(r3.ids) === J(want(m3.row.c_invoice_id)) && r3.ids.length === 1 && einv(r3.ids[0]).isconsolidated === 'N', r3);
    check('M11', 'consolidated', 'an M4 invoice -> exactly the month\'s consolidated e-invoice it is in', J(r4.ids) === J(want(m4[1].row.c_invoice_id)) && r4.ids.length === 1 && einv(r4.ids[0]).isconsolidated === 'Y', r4);
    check('M11', 'unfiled', 'M2\'s invoice (not filed: org outside MY) -> 0 rows', r2.ids.length === 0 && q('SELECT count(*) AS n FROM lhdn_einvoice')[0].n > 0, r2);
    check('M11', 'no-parent', 'no parent value -> 1 = 2, 0 rows (GridTable :415-440)', r0.ids.length === 0 && /1 = 2/.test(String(r0.where)), r0); });
  // M5 the RM 10,000 limit, with and without the relaxation
  await guard('M5', 'the per-transaction limit', async () => {
    const over = sale({ bp: 117, date: '2026-11-08', amount: 10000.01 }), at = sale({ bp: 121, date: '2026-11-09', amount: 10000.00 }), eo = einv((srcOf(over.row.c_invoice_id) || {}).lhdn_einvoice_id), ea = einv((srcOf(at.row.c_invoice_id) || {}).lhdn_einvoice_id);
    check('M5', 'over', 'RM 10,000.01 without TaxID, relaxation N -> its own e-invoice (why=over-limit), BuyerTIN empty', !!eo && eo.isconsolidated === 'N' && over.log.some((l) => /kind=individual why=over-limit/.test(l)) && eo.buyertin == null, { eo, log: over.log.filter((l) => /EINV/.test(l)) });
    check('M5', 'at', 'RM 10,000.00 -> consolidated', !!ea && ea.isconsolidated === 'Y', ea);
    const sc = commit((trx) => { ML.newRecord(trx, 'ad_sysconfig', { ad_org_id: 11, name: 'LHDN_EINVOICE_RELAXATION', value: 'Y', configurationlevel: 'O', description: 'W-EINV-MONTH: org 11 is in the LHDN relaxation' }).saveEx(); return { ok: true }; });
    const rel = sale({ bp: 117, date: '2026-11-10', amount: 10000.01 }), er = einv((srcOf(rel.row.c_invoice_id) || {}).lhdn_einvoice_id);
    check('M5', 'relaxed', 'with LHDN_EINVOICE_RELAXATION=Y (org level): RM 10,000.01 -> consolidated, flag over-limit-relaxed', sc.ok && !!er && er.isconsolidated === 'Y' && rel.log.some((l) => /kind=consolidated .*flags=.*over-limit-relaxed/.test(l)), { sc: sc.ok, er, log: rel.log.filter((l) => /EINV/.test(l)) });
    commit((trx) => { const r = one("SELECT ad_sysconfig_id AS id FROM ad_sysconfig WHERE name='LHDN_EINVOICE_RELAXATION'"); ML.po(trx, 'ad_sysconfig', r.id).set('value', 'N').saveEx(); return { ok: true }; }); });
  // M6 NEVER BLOCKS: a planted fault inside the filing (a validator refusing the source row) -> the Complete still succeeds, nothing of the handler is left
  let m6 = null;
  await guard('M6', 'a fault never blocks', async () => { MV.registerValidator('lhdn_einvoicesource', 'BEFORE_NEW', 'W-EINV-MONTH planted fault', () => 'planted fault');
    const n0 = nRows(), s = m6 = sale({ bp: 118, date: '2026-11-11', amount: 77 }); const n1 = nRows(); MV.unregisterValidator('lhdn_einvoicesource', 'BEFORE_NEW', 'W-EINV-MONTH planted fault');
    check('M6', 'complete', 'the Complete still succeeds (DocStatus CO)', s.ok && s.row.docstatus === 'CO', { ok: s.ok, err: s.error, st: s.row.docstatus });
    check('M6', 'logged', '§EINV-FILE-ERR names the invoice', s.log.some((l) => new RegExp('^§EINV-FILE-ERR invoice=' + s.row.documentno + ' ').test(l)), s.log.filter((l) => /EINV/.test(l)));
    check('M6', 'rolled-back', 'nothing of the handler is left (its e-invoice row rolled back with the source row)', J(n0) === J(n1) && !srcOf(s.row.c_invoice_id), { n0, n1 }); });
  // M7 + M8 + M10: stop, sell, restart, the period process; then again
  await guard('M8', 'the period process', async () => { await reg.stopBundle(ID);
    const a = sale({ bp: 117, date: '2026-11-15', amount: 15 }), b = sale({ bp: 118, date: '2026-11-16', amount: 16 });
    check('M10', 'stopped', 'while the plugin is STOPPED a Complete files nothing (the subscription went with the bundle)', a.ok && b.ok && !srcOf(a.row.c_invoice_id) && !srcOf(b.row.c_invoice_id) && !a.log.concat(b.log).some((l) => /§EINV-FILE/.test(l)), { a: a.ok, b: b.ok });
    check('M10', 'kept', 'the rows filed before the Stop are still there', !!srcOf(m3.row.c_invoice_id), null);
    await reg.startBundle(ID); await reg.need({ table: 'c_invoice' });
    const p = prepare('2026-11-01', '2026-11-30'), sa = srcOf(a.row.c_invoice_id), sb = srcOf(b.row.c_invoice_id);
    check('M8', 'filed', 'Prepare e-Invoices for November files exactly what the handler did not file: the 2 sales made while STOPPED + the 1 whose filing faulted in M6 (the recovery the §EINV-FILE-ERR line names): filed=3', p.ok && /filed=3 individual=2 consolidated=1 /.test(p.summary || '') && !!sa && !!sb && !!(m6 && srcOf(m6.row.c_invoice_id)), { p, m6filed: !!(m6 && srcOf(m6.row.c_invoice_id)) });
    check('M8', 'classes', 'the same classes as Complete: the TaxID buyer individual, the other into November\'s consolidated e-invoice', !!sa && !!sb && einv(sb.lhdn_einvoice_id).isconsolidated === 'N' && einv(sa.lhdn_einvoice_id).isconsolidated === 'Y' && String(einv(sa.lhdn_einvoice_id).datefrom).slice(0, 10) === '2026-11-01', { sa, sb });
    const n0 = nRows(), p2 = prepare('2026-11-01', '2026-11-30'), n1 = nRows();
    check('M7', 'again', 'run again: filed=0, already filed = every filed November sale, no new row', p2.ok && /^filed=0 /.test(p2.summary || '') && / already filed: [1-9]\d*/.test(p2.summary || '') && J(n0) === J(n1), { p2, n0, n1 });
    const sb2 = commit((trx) => { const r = ML.processIt(trx, 'c_invoice', b.row.c_invoice_id, 'CO'); return { ok: true, r }; }), n2 = nRows();
    check('M7', 'recomplete', 'completing an already filed invoice again adds nothing', J(n1) === J(n2), { n1, n2 }); });
  // M9 CHAINS (pure)
  await guard('M9', 'receipt chains', async () => { const Mm = await import(url.pathToFileURL(path.join(MIRROR || ERP0, 'einvoice/einv_month.mjs')).href), c = Mm.chains(['101', '102', '103', '105', '106', 'A7', 'A8', 'B9']);
    check('M9', 'chains', '101,102,103,105,106,A7,A8,B9 -> [101-103] [105-106] [A7-A8] [B9]', J(c.map((x) => x.from + '-' + x.to)) === J(['A7-A8', 'B9-B9', '101-103', '105-106']) || J(c.map((x) => x.from + '-' + x.to).sort()) === J(['101-103', '105-106', 'A7-A8', 'B9-B9']), c); });

  const cs = ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9', 'M10', 'M11'].map(verdict), v = !ALL.judged ? 'INCONCLUSIVE' : ALL.failed ? 'FAIL' : 'PASS';
  say('§EINV-MONTH verdict=' + v + ' judged=' + ALL.judged + ' failed=' + ALL.failed + (MUTANT ? ' mutant=' + MUTANT : ''));
  if (process.env.EINV_MUTANTS === '1' && !MUTANT) {
    const MUT = [['MM1-my-gate-off', 'M2', 'einvoice/my/lhdn_file.mjs', "if (cc !== 'MY') return", "if (false) return"],
      ['MM2-taxid-ignored', 'M3', 'einvoice/einv_month.mjs', "if (sale.buyerTaxId != null && String(sale.buyerTaxId).trim() !== '')", "if (false)"],
      ['MM3-limit-ignored', 'M5', 'einvoice/einv_month.mjs', "over = d >= lim.from && cents(sale.grandTotal) > cents(lim.value);", "over = false;"],
      ['MM4-handler-blocks', 'M6', 'plugins/einvoice_my.mjs', "    return null;\n  });", "    return 'planted veto';\n  });"],
      ['MM5-filed-twice', 'M7', 'einvoice/my/lhdn_file.mjs', "if (have) return { filed: false, skip: 'already filed', einv: have.lhdn_einvoice_id };", ""],
      ['MM6-tab-where-dropped', 'M11', 'plugins/einvoice_my.mjs', "ad_window_id: INV_WIN, whereclause: INV_TAB_WHERE,", "ad_window_id: INV_WIN, whereclause: null,"]];   // anchored on the SALES window's tab (E4b added the same WhereClause on the purchase window's)
    let killed = 0;
    for (const [m, cs1, file, from, to] of MUT) {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'einvm-')); fs.mkdirSync(path.join(dir, 'plugins'), { recursive: true }); fs.copyFileSync(path.join(ERP0, 'plugins/einvoice_my.mjs'), path.join(dir, 'plugins/einvoice_my.mjs')); fs.copyFileSync(path.join(ERP0, 'bigdecimal.js'), path.join(dir, 'bigdecimal.js'));
        fs.cpSync(path.join(ERP0, 'einvoice'), path.join(dir, 'einvoice'), { recursive: true });   // EVERYTHING the bundle loads at activation (E3b added the books adapter, the batch writer and its column facts - a fixed list went stale twice, §11.4 (e))
      const src = fs.readFileSync(path.join(dir, file), 'utf8'), n = src.split(from).length - 1;
      if (n !== 1) { say('§EINV-MONTH-MUTANT ' + m + ' NOT-APPLIED occurrences=' + n); fs.rmSync(dir, { recursive: true, force: true }); continue; }
      fs.writeFileSync(path.join(dir, file), src.replace(from, to));
      let o = ''; try { o = cp.execFileSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { EINV_MUTANT: m, EINV_MIRROR: dir, EINV_MUTANTS: '' }), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26 }); } catch (e) { o = String(e.stdout || ''); }
      const line = (o.match(new RegExp('§EINV-MONTH-' + cs1 + ' verdict=\\S+.*')) || [''])[0], kd = /verdict=FAIL/.test(line); if (kd) killed++;
      say('§EINV-MONTH-MUTANT ' + m + ' target=' + cs1 + ' ' + (kd ? 'KILLED' : 'SURVIVED') + ' child="' + line + '"'); fs.rmSync(dir, { recursive: true, force: true }); }
    say('§EINV-MONTH-MUTANTS killed=' + killed + ' of=' + MUT.length + ' verdict=' + (killed === MUT.length ? 'PASS' : 'FAIL')); if (killed !== MUT.length) process.exitCode = 1; }
  if (v !== 'PASS') process.exitCode = 1;
})().catch((e) => { say('§EINV-MONTH verdict=FAIL crashed=' + (e && e.stack)); process.exitCode = 1; });
