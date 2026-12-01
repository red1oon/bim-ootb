#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-EINV-RETURN (bim-compiler prompts/EINVOICE_MY.md §14 E4 SPEC). READ THE LOG: every verdict is a §EINV-RETURN-<case> line; the exit code is not the evidence. INCONCLUSIVE when
//   nothing judged.
// THE ISSUE it proves or disproves: LHDN's answer - the files a MyInvois Portal user brings back (the Documents export in English or Malay, the batch Upload Result) and the SDK's Get Document answer -
//   dropped on the ERP updates the plugin's OWN e-invoices (status, UUID, long id, validation link; the 72 h window only from a Get Document answer; upload errors), names what it could not match, leaves
//   a RECEIVED e-invoice and a non-LHDN file to the door (never claimed), never moves an e-invoice backward, and changes nothing the second time; and the door's extension point is GENERIC (a plugin
//   declares `triggers.door`, is woken by the kind of file dropped, and its claim goes on Stop). R1..R8 = the spec's claims, in its words.
// THE FILES are built with SheetJS exactly as LHDN's portal code builds them (main.937d25bf.js: json_to_sheet of the row objects, then row 1 overwritten by the translated labels; the link cell
//   { v: "View", l: { Target } }; the Upload Result's sheet "DataEntry" and its four headers) - from lhdn_portal_labels.json, itself checked against LHDN's own locale files (R1).
// Real engines: ws_kernel (the model layer), ad_process, plugin_registry; the claim called as the door calls it (a file object + the door's write path: one transaction, one commit).
// LHDN data on disk, not committed: ~/Projects/einvoice/portal/ (EINV_PORTAL=); absent -> R1 INCONCLUSIVE, never PASS.
// Command: node erp/tests/witness_einv_return.js        (EINV_MUTANTS=1 adds the mutant sweep)
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), url = require('url'), crypto = require('crypto');
if (!global.window) global.window = {};
if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
const ERP0 = path.join(__dirname, '..'), ROOT = path.join(ERP0, '..'), MIRROR = process.env.EINV_MIRROR || '', MUTANT = process.env.EINV_MUTANT || '';
const W = MIRROR || ERP0, ENG = (f) => (process.env.EINV_ENGINE_FILE && path.basename(f, '.js') === 'plugin_registry' ? process.env.EINV_ENGINE_FILE : path.join(ERP0, f));   // a mutant of an ENGINE file sits beside the original (its relative requires resolve), named by EINV_ENGINE_FILE
const SQLJS = process.env.SQLJS_DIR || '/home/red1/bim-ootb/tests/node_modules/sql.js'; process.env.SQLJS = SQLJS;
const PORTAL = process.env.EINV_PORTAL || path.join(os.homedir(), 'Projects/einvoice/portal');
const _log = console.log, SEEN = []; console.log = function () { const s = Array.prototype.join.call(arguments, ' '); SEEN.push(s); if (/§EINV-RETURN kind=|§EINV-BATCH org=|§DOOR-CLAIM-REG/.test(s) && !MUTANT) _log('    ' + s); };
const say = (s) => _log(s), CASES = {}, ALL = { judged: 0, failed: 0 }, J = JSON.stringify;
function check(cs, key, rule, ok, info) { const c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0 }; c.judged++; ALL.judged++; if (!ok) { c.failed++; ALL.failed++; } say('  §EINV-RETURN-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + String(J(info)).slice(0, 900))); }
function inconclusive(cs, why) { CASES[cs] = CASES[cs] || { judged: 0, failed: 0 }; CASES[cs].inc = 1; say('  §EINV-RETURN-CHECK case=' + cs + ' INCONCLUSIVE why="' + why + '"'); }
function verdict(cs) { const c = CASES[cs] || { judged: 0, failed: 0 }, v = !c.judged ? 'INCONCLUSIVE' : c.failed ? 'FAIL' : 'PASS'; say('§EINV-RETURN-' + cs + ' verdict=' + v + ' judged=' + c.judged + ' failed=' + c.failed + (MUTANT ? ' mutant=' + MUTANT : '')); return v; }
async function guard(cs, rule, fn) { try { await fn(); } catch (e) { check(cs, 'threw', rule, false, String(e && (e.stack || e.message)).slice(0, 600)); } }
const X = require(path.join(ERP0, 'xlsx.mini.min.js'));
const A0 = require(path.join(ERP0, 'ad_callout.js')); let CLOCK = Date.UTC(2026, 11, 1, 3, 4, 5);
A0.Env.setEdge({ nowMs: () => CLOCK, uuid: () => crypto.randomUUID(), perfMs: () => Number(process.hrtime.bigint() / 1000000n) });

(async function main() {
  const SQL = await require(SQLJS)({ locateFile: (f) => path.join(SQLJS, 'dist', f) });
  const seedDb = () => { const d = new SQL.Database(new Uint8Array(fs.readFileSync(path.join(ERP0, 'ad_seed.db')))); fs.readFileSync(path.join(ERP0, 'patches/ad_seed.db.sql'), 'utf8').split(/;\s*\n/).forEach((st) => { st = st.replace(/^\s*--[^\n]*\n?/gm, '').trim(); if (st) try { d.run(st); } catch (e) { /* as the page's loader */ } }); return d; };
  const db = seedDb(), K = require(path.join(ERP0, 'ws_kernel.js')), k = K.build(db), ML = k.ML, AP = require(path.join(ERP0, 'ad_process.js')), MV = require(path.join(ERP0, 'ad_modelval.js')), PR = require(ENG('plugin_registry.js'));
  const IX = require(path.join(ROOT, 'pdf/invoice_xml.js'));
  const S = { clientId: 11, orgId: 11, userId: 100, roleId: 102, warehouseId: 103, actor: 'witness:einv-return' }, q = (s, p) => k.q(s, p || []), one = (s, p) => q(s, p)[0] || null;
  const commit = (fn) => { const trx = new ML.Trx(k.q, Object.assign(k.env(S), { noPost: true })); let r; try { r = fn(trx) || { ok: true }; } catch (e) { r = { ok: false, error: 'threw: ' + e.message }; }
    const ok = r.ok !== false, ops = ok ? trx.groupOps() : []; let cerr = null; if (ok && ops.length) { try { k.commit(S, ops, { ws: 'einv-return' }); } catch (e) { cerr = e.message; } } (trx.log || []).forEach((l) => console.log(l));
    return Object.assign({}, r, { ok: ok && !cerr, commitError: cerr, log: trx.log || [] }); };
  // the door's write path, as door_drop.js claimApi gives it: ONE transaction, ONE commit
  const api = { save: (fn) => { const trx = new ML.Trx(k.q, Object.assign(k.env(S), { noPost: true })); let out = null, err = null; try { out = fn(trx, ML); } catch (e) { err = e.message; }
    if (err) return Promise.resolve({ ok: false, err }); const ops = trx.groupOps(); (trx.log || []).forEach((l) => console.log(l)); if (!ops.length) return Promise.resolve({ ok: true, committed: false, out });
    try { k.commit(S, ops, { ws: 'einv-return-door' }); return Promise.resolve({ ok: true, committed: true, out }); } catch (e) { return Promise.resolve({ ok: false, err: e.message, out }); } } };
  // the door's claim registry: the bundles' host's (plugin_overlay.js PluginDoor), loaded as the page loads it
  require(path.join(ERP0, 'plugin_overlay.js')); const PD = global.window.PluginDoor;
  const hostOf = (d) => ({ engineVersion: '1.0.0', db: { query: (s, p) => d.k.q(s, p || []), run: (s, p) => d.db.run(s, p || []) }, ops: { append: () => 1 }, process: AP, docAction: ML, modelval: MV, door: PD,
    import: (u) => import(/^file:/.test(u) ? u : url.pathToFileURL(path.resolve(W, 'plugins', u)).href) });
  const ID = 'org.kernel.einvoice-my';

  // R8 GENERIC DOOR, first (its own fresh books): a STARTING bundle that declares triggers.door is woken by need({ door }), registers its claim, and Stop removes it
  await guard('R8', 'the generic door', async () => {
    const db8 = seedDb(), k8 = K.build(db8), reg8 = PR.create(hostOf({ db: db8, k: k8 }));
    await reg8.installBundle('einvoice_my.mjs'); await reg8.startBundle(ID);
    const st0 = reg8.list().filter((b) => b.id === ID)[0].state, pend = reg8.hasPending({ door: 'xlsx' }), pendPdf = reg8.hasPending({ door: 'csv' }), c0 = PD.claimers('xlsx').length, any0 = PD.claimers('xlsx').length > 0 || pend;
    const woke = await reg8.need({ door: 'xlsx' }), st1 = reg8.list().filter((b) => b.id === ID)[0].state, c1 = PD.claimers('xlsx').map((x) => x.id), cj = PD.claimers('json').map((x) => x.id);
    await reg8.stopBundle(ID); const c2 = PD.claimers('xlsx').length;
    say('§EINV-RETURN-R8 states=' + J([st0, st1]) + ' pendingXlsx=' + pend + ' pendingUndeclared=' + pendPdf + ' claimers=' + J([c0, c1, c2]) + ' woke=' + J(woke));
    check('R8', 'wake', 'a STARTING bundle declaring triggers.door [xlsx, json, xml, pdf] is pending for a dropped xlsx (not for an undeclared kind, csv), has no claim before; need({ door: "xlsx" }) activates it and its claim "lhdn-answer" answers xlsx and json', st0 === 'STARTING' && pend && !pendPdf && c0 === 0 && any0 && st1 === 'ACTIVE' && J(c1) === J(['lhdn-answer']) && J(cj) === J(['lhdn-answer']), { st0, st1, pend, pendPdf, c0, c1, cj });
    check('R8', 'stop', 'Stop removes the claim (0 claimers left)', c2 === 0, { c2 });
    const dd = fs.readFileSync(path.join(ERP0, 'overlay/door_drop.js'), 'utf8'), a = dd.indexOf('// ── THE DOOR CLAIMS'), b = dd.indexOf('// one file, from bytes to words'), block = a >= 0 && b > a ? dd.slice(a, b) : '';
    const named = (block.replace(/bim-compiler prompts\/EINVOICE_MY\.md/g, '').match(/lhdn|myinvois|einvoice|c_invoice|ad_org|LHDN_/gi) || []);
    check('R8', 'generic', 'the door\'s claim block (' + block.length + ' chars) names no table and no LHDN word (the spec\'s citation aside): ' + J(named), block.length > 500 && !named.length, named);
  });

  const reg = PR.create(hostOf({ db, k }));
  await reg.installBundle('einvoice_my.mjs'); await reg.startBundle(ID); await reg.need({ table: 'c_invoice' });
  const plug = await import(url.pathToFileURL(path.join(W, 'plugins/einvoice_my.mjs')).href);
  const RULES = JSON.parse(fs.readFileSync(path.join(W, 'einvoice/my/lhdn_rules.json'), 'utf8')), CODES = JSON.parse(fs.readFileSync(path.join(W, 'einvoice/my/lhdn_codes.json'), 'utf8'));
  const LABELS = JSON.parse(fs.readFileSync(path.join(W, 'einvoice/my/lhdn_portal_labels.json'), 'utf8'));
  const RET = await import(url.pathToFileURL(path.join(W, 'einvoice/my/lhdn_return.mjs')).href), FB = await import(url.pathToFileURL(path.join(W, 'einvoice/my/lhdn_facts_books.mjs')).href), UBL = await import(url.pathToFileURL(path.join(W, 'einvoice/my/lhdn_ubl.mjs')).href);
  const claimOf = PD.claimers('json').filter((x) => x.id === 'lhdn-answer')[0];
  say('§EINV-RETURN-LOAD mutant=' + (MUTANT || 'none') + ' claim=' + !!claimOf + ' langs=' + Object.keys(LABELS.langs).join(','));
  const claim = (file) => (claimOf ? claimOf.claim(file, api) : Promise.resolve('NO-CLAIM'));

  // ---- the books (the W-EINV-BATCH books): HQ in Malaysia with its LHDN facts, Joe Block a buyer with a tax number; five of Joe Block's invoices and a November month, all FILED by the process ----
  const setup = commit((trx) => {
    ML.newRecord(trx, 'm_pricelist', { ad_org_id: 0, name: 'Sales MYR', c_currency_id: 301, issopricelist: 'Y', isdefault: 'N', priceprecision: 2, istaxincluded: 'N', enforcepricelimit: 'N' }).saveEx();
    ML.po(trx, 'c_location', 114).set('c_country_id', 238).saveEx();
    ML.po(trx, 'c_bpartner', 118).set('taxid', 'C99000000003').saveEx();
    ML.newRecord(trx, 'c_tax', { ad_org_id: 0, name: 'W-EINV Service Tax 8%', rate: '8', isdocumentlevel: 'N', c_taxcategory_id: 107, validfrom: '1990-01-01 00:00:00', sopotype: 'B', c_country_id: 100, to_country_id: 100 }).saveEx();
    return { ok: true }; });
  const PL = one("SELECT m_pricelist_id AS id FROM m_pricelist WHERE name='Sales MYR'"), TX8 = one("SELECT c_tax_id AS id FROM c_tax WHERE name='W-EINV Service Tax 8%'").id;
  const typed = commit((trx) => {
    ML.po(trx, 'ad_orginfo', one('SELECT * FROM ad_orginfo WHERE ad_org_id=11')).set('taxid', 'C99000000001').set('phone', '+60312345678').set('lhdn_idtype', 'BRN').set('lhdn_idno', '202601000001')
      .set('lhdn_msic', '46510').set('lhdn_businessactivity', 'Wholesale of garden supplies').set('lhdn_statecode', '14').set('lhdn_classification', '022').saveEx();
    ML.po(trx, 'c_bpartner', 118).set('lhdn_idtype', 'BRN').set('lhdn_idno', '202601000002').saveEx();
    ML.po(trx, 'c_bpartner_location', one('SELECT * FROM c_bpartner_location WHERE c_bpartner_id=118 ORDER BY 1')).set('phone', '+60387654321').saveEx();
    ML.po(trx, 'c_tax', TX8).set('lhdn_taxtype', '02').saveEx();
    return { ok: true }; });
  const H = one('SELECT * FROM c_invoice WHERE c_invoice_id=109'), LN = one('SELECT * FROM c_invoiceline WHERE c_invoice_id=109');
  const SKIPH = /^(c_invoice_id|c_invoice_uu|documentno|docstatus|docaction|processed|posted|processing|ispaid|totallines|grandtotal|created|updated|c_order_id|ref_invoice_id|reversal_id|isapproved)$/, SKIPL = /^(c_invoiceline_id|c_invoiceline_uu|c_invoice_id|linenetamt|linetotalamt|taxamt|created|updated|c_orderline_id|m_inoutline_id|processed|line)$/;
  function sale(o) {
    const r = commit((trx) => { const f = {}; Object.keys(H).forEach((c) => { if (!SKIPH.test(c) && H[c] != null) f[c] = H[c]; });
      Object.assign(f, { ad_org_id: 11, c_bpartner_id: o.bp, c_bpartner_location_id: (one('SELECT c_bpartner_location_id AS l FROM c_bpartner_location WHERE c_bpartner_id=? ORDER BY 1', [o.bp]) || {}).l, m_pricelist_id: PL.id, c_currency_id: 301, dateinvoiced: o.date + ' 00:00:00', dateacct: o.date + ' 00:00:00', docstatus: 'DR', docaction: 'CO' });
      const inv = ML.newRecord(trx, 'c_invoice', f).saveEx(), lf = {}; Object.keys(LN).forEach((c) => { if (!SKIPL.test(c) && LN[c] != null) lf[c] = LN[c]; });
      Object.assign(lf, { ad_org_id: 11, c_invoice_id: inv.id(), line: 10, m_product_id: 136, qtyentered: 1, qtyinvoiced: 1, priceentered: o.price, priceactual: o.price, pricelist: o.price, c_tax_id: TX8 }); ML.newRecord(trx, 'c_invoiceline', lf).saveEx();
      const p = ML.processIt(trx, 'c_invoice', inv.id(), 'CO'); return { ok: p.ok, error: p.msg }; });
    return { row: one('SELECT * FROM c_invoice ORDER BY c_invoice_id DESC LIMIT 1'), ok: r.ok }; }
  const inds = [0, 1, 2, 3, 4].map((i) => sale({ bp: 118, date: '2026-11-0' + (3 + i), price: String(100 + i) + '.00' }));
  const cons = [117, 120].map((bp, i) => sale({ bp, date: '2026-11-1' + i, price: String(30 + i) + '.00' }));
  const srcE = (id) => (one('SELECT lhdn_einvoice_id AS e FROM lhdn_einvoicesource WHERE ad_table_id=318 AND record_id=?', [id]) || {}).e, einv = (id) => one('SELECT * FROM lhdn_einvoice WHERE lhdn_einvoice_id=?', [id]);
  const E = inds.map((x) => srcE(x.row.c_invoice_id)), EC = srcE(cons[0].row.c_invoice_id), NO = E.map((e) => einv(e).documentno), NOC = einv(EC).documentno;
  const makeFile = () => commit((trx) => { const x = AP.runInTrx(trx, 9547502, { params: { AD_Org_ID: 11, DateFrom: '2026-11-01 00:00:00', DateTo: '2026-11-30 00:00:00' } }); return { ok: x.ok, error: x.summary }; });
  const f1 = makeFile();
  say('§EINV-RETURN-BOOKS setup=' + setup.ok + ' typed=' + typed.ok + ' sales=' + inds.concat(cons).map((x) => x.row.documentno + (x.ok ? '' : '!')).join(',') + ' einv=' + J(NO.concat([NOC])) + ' filed=' + f1.ok + ' status=' + J(E.concat([EC]).map((e) => einv(e).status)));

  // ---- the portal's files, built as main.js builds them ----
  const UUID = (i) => 'W' + String(i).padStart(3, '0') + 'EINVRETURNUUID' + 'X'.repeat(8), LONG = (i) => 'LONG' + String(i).padStart(4, '0') + 'Z'.repeat(20);
  const link = (i, lang) => 'https://myinvois.hasil.gov.my/' + UUID(i) + '/share/' + LONG(i) + '?lang=' + lang;
  function exportFile(lang, rows) {   // rows: [{ i, number, status (English API word: Valid/Invalid/Cancelled/Submitted/Rejected), rejectDate, supplierTin }]
    const L = LABELS.langs[lang], word = (s) => { const w = Object.keys(L.status).filter((x) => L.status[x] === s)[0]; return w == null ? '' : w; };   // main.js `it`: any other status -> ""
    const objs = rows.map((r) => ({ documentUUId: UUID(r.i), internalId: r.number, status: word(r.status), submittedDateTime: '1/12/2026 \n 11:04 AM', issuedDateTime: '1/12/2026 \n 11:04 AM',
      rejectedDateTime: r.rejectDate || ' \n ', typeName: 'Invoice', typeVersionName: '1.1', currency: 'RM', totalSales: '108.00', supplierName: 'HQ', supplierTIN: r.supplierTin || 'C99000000001',
      buyerName: 'Joe Block', buyerTIN: 'C99000000003', submissionUID: 'SUB' + r.i, submissionChannelInfo: 'Portal', intermediaryName: null, intermediaryTIN: null,
      publicLink: { v: L.view, l: { Target: link(r.i, lang), Tooltip: link(r.i, lang) + ' - Click once to follow.' }, s: { font: { underline: true } } } }));
    const wb = X.utils.book_new(), ws = X.utils.json_to_sheet(objs, { cellStyles: true, cellDates: true });
    L.headers.forEach((h, c) => { ws[X.utils.encode_cell({ c, r: 0 })] = { v: h }; });
    X.utils.book_append_sheet(wb, ws, 'Documents'); return X.write(wb, { bookType: 'xlsx', type: 'array' });
  }
  function uploadFile(rows) {   // main.js: one row per error of each document (errors.split(";")), sheet DataEntry
    const out = []; rows.forEach((r) => String(r.errors || '').split(';').forEach((e) => out.push({ InvoiceInternalID: r.number, BatchSubmissionStatus: r.status, BatchSubmissionGuid: 'GUID-W', Error: e })));
    const wb = X.utils.book_new(), ws = X.utils.json_to_sheet(out, { cellStyles: true, cellDates: true }); X.utils.book_append_sheet(wb, ws, LABELS.upload.sheet); return X.write(wb, { bookType: 'xlsx', type: 'array' });
  }
  const xfile = (bytes, name) => ({ name, kind: 'xlsx', bytes, workbook: X.read(bytes, { type: 'array' }) });
  const docOf = (e) => { const p = FB.prepareFromBooks(q, e, { rules: RULES, codes: CODES, now: '2026-12-01T03:04:05Z' }); return p.ok ? p.doc : null; };
  const getDoc = (doc, o) => { const text = JSON.stringify({ uuid: o.uuid, longId: o.longId, status: o.status, dateTimeValidated: o.validated, typeName: 'Invoice', document: UBL.json(doc) });
    return { name: 'getdoc.json', kind: 'json', bytes: Buffer.from(text), inv: IX.parse(text) }; };
  const st = (e) => einv(e).status;

  // R1 LABELS = LHDN's locale files and code
  await guard('R1', 'the portal\'s words', async () => {
    if (!fs.existsSync(path.join(PORTAL, 'en_documents.json'))) { inconclusive('R1', 'LHDN\'s portal files not on disk (' + PORTAL + ')'); return; }
    const BL = await import(url.pathToFileURL(path.join(ERP0, 'einvoice/my/build_lhdn_portal_labels.mjs')).href); let fresh; try { fresh = BL.read(PORTAL); } catch (e) { inconclusive('R1', e.message); return; }
    check('R1', 'langs', 'lhdn_portal_labels.json = LHDN\'s en + ms locale files (19 export labels, 4 status words, "View" each) and the main.js literals (the key order, DataEntry, the 4 upload headers, status 5 red)', J(fresh.langs) === J(LABELS.langs) && J(fresh.exportKeys) === J(LABELS.exportKeys) && J(fresh.upload) === J(LABELS.upload), { en: LABELS.langs.en && LABELS.langs.en.headers.length });
  });
  // R2 EXPORT (en)
  const EXP = [{ i: 1, number: NO[0], status: 'Valid' }, { i: 2, number: NO[1], status: 'Cancelled' }, { i: 3, number: NO[2], status: 'Submitted' }, { i: 4, number: NO[3], status: 'Invalid' },
    { i: 5, number: NO[4], status: 'Valid', rejectDate: '2/12/2026 \n 9:15 AM' }, { i: 6, number: NOC, status: 'Valid' }, { i: 7, number: '999999', status: 'Valid' }, { i: 8, number: 'SUP-1', status: 'Valid', supplierTin: 'C99000000777' }];
  const enBytes = exportFile('en', EXP);
  let r2 = null;
  await guard('R2', 'the Documents export, English', async () => {
    r2 = await claim(xfile(enBytes, 'Documents_en.xlsx'));
    const got = E.concat([EC]).map((e) => { const x = einv(e); return [x.status, x.uuid, x.longid, x.validationurl]; });
    say('§EINV-RETURN-R2 answer=' + J(r2 && r2.state) + ' words="' + String(r2 && r2.text).slice(0, 500) + '" rows=' + J(got.map((g) => g[0])));
    check('R2', 'claimed', 'the dropped export is CLAIMED (state recorded) and its words name what was done', !!r2 && r2.state === 'recorded' && /6 e-invoice\(s\) updated/.test(r2.text), r2);
    check('R2', 'status', 'Valid / Cancelled / Submitted / Invalid / Valid + rejection date / Valid -> VA / CA / FI / IV / RJ / VA', J(got.map((g) => g[0])) === J(['VA', 'CA', 'FI', 'IV', 'RJ', 'VA']), got.map((g) => g[0]));
    check('R2', 'ids', 'each row\'s UUID, the long id from the Validation Link\'s hyperlink, and the link rebuilt on ' + RULES.portalBaseUrl.value + ' (Submitted keeps FI and records the UUID)', got.every((g, i) => g[1] === UUID(i + 1) && g[2] === LONG(i + 1) && g[3] === RULES.portalBaseUrl.value + UUID(i + 1) + '/share/' + LONG(i + 1)), got);
    check('R2', 'unknown', 'a number we do not hold (999999) is named "not in your e-invoices", and another supplier\'s row (SUP-1, TIN C99000000777) is named "received", neither written', /not in your e-invoices: 999999/.test(r2.text) && /received \(not yours[^:]*: SUP-1/.test(r2.text) && !one("SELECT 1 AS x FROM lhdn_einvoice WHERE documentno IN ('999999','SUP-1')"), r2.text);
  });
  // R3 EXPORT (ms)
  await guard('R3', 'the Documents export, Malay', async () => {
    const msF = xfile(exportFile('ms', EXP), 'Dokumen_ms.xlsx'), a = RET.readAnswer(msF, LABELS), b = RET.readAnswer(xfile(enBytes, 'x'), LABELS), strip = (x) => x && x.rows.map((r) => Object.assign({}, r, { row: 0 }));
    check('R3', 'read', 'the Malay export (labels "Kod / Nombor e-Invois", "Pautan Awam", words Sah / Dibatalkan / Dihantar / Tidak Sah) reads to the SAME rows as the English one', !!a && a.lang === 'ms' && J(strip(a)) === J(strip(b)), { a: a && a.lang, rows: a && a.rows.length });
    const r3 = await claim(msF);
    check('R3', 'same', 'dropped after the English one, it changes nothing: all six "already recorded"', !!r3 && /nothing new/.test(r3.text) && new RegExp('already recorded: ' + NO[0]).test(r3.text), r3);
  });
  // R7 IDEMPOTENT + NO BACKWARD
  await guard('R7', 'twice, and an older answer', async () => {
    const n0 = SEEN.length, r7 = await claim(xfile(enBytes, 'Documents_en_again.xlsx')), line = SEEN.slice(n0).filter((l) => /§EINV-RETURN kind=export/.test(l))[0] || '';
    check('R7', 'twice', 'the same English export again -> changed=0 (§EINV-RETURN ' + line.replace(/^.*?rows=/, 'rows=') + ')', /changed=0 /.test(line) && /committed=false/.test(line), line);
    const old = exportFile('en', [{ i: 1, number: NO[0], status: 'Submitted' }]), r7b = await claim(xfile(old, 'older.xlsx'));
    check('R7', 'backward', 'an older export saying Submitted for ' + NO[0] + ' (already Valid) is refused by name and VA stays', /LHDN answered later/.test(r7b && r7b.text || '') && st(E[0]) === 'VA', { r7b, st: st(E[0]) });
  });
  // R4 UPLOAD RESULT + re-filing
  await guard('R4', 'the Upload Result', async () => {
    const up = uploadFile([{ number: NO[2], status: 5, errors: 'Buyer TIN is invalid;Supplier MSIC is not active' }, { number: NO[0], status: 2, errors: '' }]);
    const r4 = await claim(xfile(up, 'UploadResults_BatchSubmissionReports.xlsx')), e3 = einv(E[2]);
    say('§EINV-RETURN-R4 words="' + String(r4 && r4.text).slice(0, 300) + '" e3=' + J([e3.status, e3.errormsg]) + ' e1=' + st(E[0]));
    check('R4', 'errors', NO[2] + ' with two errors -> Invalid with both errors in LHDN Error; ' + NO[0] + ' (accepted, no error) unchanged', e3.status === 'IV' && e3.errormsg === 'Buyer TIN is invalid; Supplier MSIC is not active' && st(E[0]) === 'VA', { e3: [e3.status, e3.errormsg], e1: st(E[0]) });
    const n0 = SEEN.length, re = makeFile(), after = einv(E[2]), after4 = einv(E[3]), line = SEEN.slice(n0).filter((l) => /§EINV-BATCH org=/.test(l))[0] || '';
    check('R4', 'refile', '"Make e-Invoice batch file" files the two Invalid ones again (' + NO[2] + ', ' + NO[3] + '): Filed, LHDN Error cleared (' + line.replace(/^.*?prepared=/, 'prepared=') + ')', re.ok && after.status === 'FI' && after.errormsg == null && after4.status === 'FI' && /docs=2 /.test(line), { after: [after.status, after.errormsg], after4: after4.status, line });
  });
  // R5 GET DOCUMENT of ours
  await guard('R5', 'a Get Document answer of ours', async () => {
    const d = docOf(E[2]); if (!d) { check('R5', 'doc', 'the e-invoice prepares', false, null); return; }
    const before = q('SELECT count(*) AS n FROM c_invoice')[0].n;
    const r5 = await claim(getDoc(d, { uuid: UUID(3), longId: LONG(3), status: 'Valid', validated: '2026-12-01T05:00:00Z' })), e = einv(E[2]), after = q('SELECT count(*) AS n FROM c_invoice')[0].n;
    say('§EINV-RETURN-R5 answer=' + J(r5 && r5.state) + ' row=' + J([e.status, e.datevalidated, e.canceluntil]) + ' invoices=' + before + '->' + after);
    check('R5', 'valid', 'LHDN\'s Get Document of ' + NO[2] + ' (Valid, validated 2026-12-01T05:00:00Z) is CLAIMED -> VA, DateValidated 2026-12-01 13:00:00 (Malaysia time, FAQ Q29), CancelUntil 2026-12-04 13:00:00 (+' + RULES.cancelHours.value + ' h, G §2.3.6)', !!r5 && r5.state === 'recorded' && e.status === 'VA' && String(e.datevalidated).slice(0, 19) === '2026-12-01 13:00:00' && String(e.canceluntil).slice(0, 19) === '2026-12-04 13:00:00', { r5, e: [e.status, e.datevalidated, e.canceluntil] });
    check('R5', 'no-draft', 'no customer invoice was drafted from it (C_Invoice ' + before + ' -> ' + after + ')', after === before, { before, after });
    await claim(getDoc(d, { uuid: UUID(3), longId: LONG(3), status: 'Cancelled', validated: '2026-12-01T05:00:00Z' }));
    check('R5', 'cancelled', 'a later Get Document saying Cancelled -> CA', st(E[2]) === 'CA', st(E[2]));
  });
  // R6 NOT OURS
  await guard('R6', 'not ours', async () => {
    const d = docOf(E[1]); if (!d) { check('R6', 'doc', 'the e-invoice prepares', false, null); return; }
    const sup = Object.assign({}, d, { number: 'SUP-77', supplier: Object.assign({}, d.supplier, { tin: 'C99000000777', name: 'A Supplier' }), buyer: Object.assign({}, d.buyer, { tin: 'C99000000001' }) });
    const a = await claim(getDoc(sup, { uuid: UUID(9), longId: LONG(9), status: 'Valid', validated: '2026-12-01T05:00:00Z' }));
    const oursUnknown = Object.assign({}, d, { number: 'OURS-NOT-FILED' }), b = await claim(getDoc(oursUnknown, { uuid: UUID(10), longId: LONG(10), status: 'Valid', validated: '2026-12-01T05:00:00Z' }));
    const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([['Name', 'Qty'], ['Apple', 3]]), 'Sheet1'); const c = await claim(xfile(X.write(wb, { bookType: 'xlsx', type: 'array' }), 'plain.xlsx'));
    check('R6', 'supplier', 'a supplier\'s Get Document answer (seller TIN C99000000777) is NOT claimed (null: the door drafts it as §48.3 does)', a === null, a);
    check('R6', 'unfiled', 'a Get Document of our TIN but a number not in our e-invoices is NOT claimed (the door goes on)', b === null, b);
    check('R6', 'plain', 'a workbook that is no LHDN file is NOT claimed', c === null, c);
  });

  const cs = ['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8'].map(verdict), red = cs.some((v) => v === 'FAIL'), v = !ALL.judged ? 'INCONCLUSIVE' : red ? 'FAIL' : (cs.some((v2) => v2 === 'INCONCLUSIVE') || Object.keys(CASES).some((c) => CASES[c].inc)) ? 'INCONCLUSIVE' : 'PASS';
  say('§EINV-RETURN verdict=' + v + ' judged=' + ALL.judged + ' failed=' + ALL.failed + (MUTANT ? ' mutant=' + MUTANT : ''));
  if (process.env.EINV_MUTANTS === '1' && !MUTANT) {
    const MUT = [['MR1-rejection-ignored', 'R2', 'einvoice/my/lhdn_return.mjs', "if (rejected && status !== 'CA') status = 'RJ';", "if (false) status = 'RJ';"],
      ['MR2-malay-not-read', 'R3', 'einvoice/my/lhdn_return.mjs', 'const lang = Object.keys(labels.langs).find(', "const lang = ['en'].find("],
      ['MR3-upload-errors-dropped', 'R4', 'einvoice/my/lhdn_return.mjs', 'if (e) by[number].errors.push(e);', ''],
      ['MR4-cancel-not-72h', 'R5', 'einvoice/my/lhdn_return.mjs', 'cu = toLocal(r.validated, rules.localUtcOffsetHours.value, rules.cancelHours.value);', 'cu = toLocal(r.validated, rules.localUtcOffsetHours.value, 0);'],   // anchored on match() (E4b's receivedRow computes the same)
      ['MR5-supplier-claimed', 'R6', 'plugins/einvoice_my.mjs', "if (ans.kind === 'document' && !ours.length) return { m, claimed: false };", ''],
      ['MR6-status-backward', 'R7', 'einvoice/my/lhdn_return.mjs', 'if ((RANK[st] || 0) < (RANK[e.status] || 0) && RANK[e.status] >= 2)', 'if (false)'],
      ['MR7-door-not-matched', 'R8', 'plugin_registry.js', ' || (trig.door && p.door && p.door[String(trig.door).toLowerCase()])', '']];
    let killed = 0;
    for (const [m, cs1, file, from, to] of MUT) {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'einvr-'));
      fs.mkdirSync(path.join(dir, 'plugins'), { recursive: true }); fs.copyFileSync(path.join(ERP0, 'plugins/einvoice_my.mjs'), path.join(dir, 'plugins/einvoice_my.mjs')); fs.copyFileSync(path.join(ERP0, 'bigdecimal.js'), path.join(dir, 'bigdecimal.js'));
      fs.cpSync(path.join(ERP0, 'einvoice'), path.join(dir, 'einvoice'), { recursive: true });
      const engine = file === 'plugin_registry.js', target = engine ? path.join(ERP0, 'plugin_registry.mutant-' + process.pid + '.js') : path.join(dir, file);
      const src = fs.readFileSync(engine ? path.join(ERP0, file) : target, 'utf8'), n = src.split(from).length - 1;
      if (n !== 1) { say('§EINV-RETURN-MUTANT ' + m + ' NOT-APPLIED occurrences=' + n); fs.rmSync(dir, { recursive: true, force: true }); continue; }
      fs.writeFileSync(target, src.replace(from, to));
      let o = ''; try { o = cp.execFileSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { EINV_MUTANT: m, EINV_MIRROR: dir, EINV_MUTANTS: '', EINV_ENGINE_FILE: engine ? target : '' }), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 27 }); } catch (e) { o = String(e.stdout || ''); }
      finally { if (engine) fs.rmSync(target, { force: true }); }
      const line = (o.match(new RegExp('§EINV-RETURN-' + cs1 + ' verdict=\\S+.*')) || [''])[0], kd = /verdict=FAIL/.test(line); if (kd) killed++;
      say('§EINV-RETURN-MUTANT ' + m + ' target=' + cs1 + ' ' + (kd ? 'KILLED' : 'SURVIVED') + ' child="' + line + '"'); fs.rmSync(dir, { recursive: true, force: true }); }
    say('§EINV-RETURN-MUTANTS killed=' + killed + ' of=' + MUT.length + ' verdict=' + (killed === MUT.length ? 'PASS' : 'FAIL')); if (killed !== MUT.length) process.exitCode = 1; }
  if (v !== 'PASS') process.exitCode = 1;
})().catch((e) => { say('§EINV-RETURN verdict=FAIL crashed=' + (e && e.stack)); process.exitCode = 1; });
