#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-EINV-RECEIVE (bim-compiler prompts/EINVOICE_MY.md §15 E4b SPEC). READ THE LOG: every verdict is a §EINV-RECEIVE-<case> line; the exit code is not the evidence. INCONCLUSIVE when
//   nothing judged.
// THE ISSUE it proves or disproves: a supplier's MyInvois e-invoice that the door DRAFTS as a purchase invoice is recorded in the plugin's e-Invoice register (direction N, the supplier's TIN, its UUID and
//   link, LHDN's status only when the file says it - never from a QR), never twice, never for a sales invoice or a file without a UUID; LHDN's later answers follow it by UUID (a supplier's
//   cancellation reaches the books); an earlier install's tables gain the new columns; the purchase window shows the tab; the door's `filed` notice is generic. V1..V7 = the spec's claims.
// The door's draft is stood in for by a purchase invoice made through the books' own saves (the door itself is proved live: W-EINV-SHELL-LIVE L9); the plugin is told exactly as the door tells it -
//   the claimer's `filed(file, record, api)` from the bundles' host registry (plugin_overlay.js PluginDoor), the door's write path = one transaction, one commit.
// Command: node erp/tests/witness_einv_receive.js        (EINV_MUTANTS=1 adds the mutant sweep)
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), url = require('url'), crypto = require('crypto');
if (!global.window) global.window = {};
if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
const ERP0 = path.join(__dirname, '..'), ROOT = path.join(ERP0, '..'), MIRROR = process.env.EINV_MIRROR || '', MUTANT = process.env.EINV_MUTANT || '';
const W = MIRROR || ERP0, ENG = (f) => (process.env.EINV_ENGINE_FILE && path.basename(process.env.EINV_ENGINE_FILE).indexOf(path.basename(f, '.js') + '.mutant-') === 0 ? process.env.EINV_ENGINE_FILE : path.join(ERP0, f));
const SQLJS = process.env.SQLJS_DIR || '/home/red1/bim-ootb/tests/node_modules/sql.js'; process.env.SQLJS = SQLJS;
const _log = console.log, SEEN = []; console.log = function () { const s = Array.prototype.join.call(arguments, ' '); SEEN.push(s); if (/§EINV-RECEIVE record=|§EINV-RETURN kind=|§EINV-SHELL upgrade/.test(s) && !MUTANT) _log('    ' + s); };
const say = (s) => _log(s), CASES = {}, ALL = { judged: 0, failed: 0 }, J = JSON.stringify;
function check(cs, key, rule, ok, info) { const c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0 }; c.judged++; ALL.judged++; if (!ok) { c.failed++; ALL.failed++; } say('  §EINV-RECEIVE-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + String(J(info)).slice(0, 900))); }
function verdict(cs) { const c = CASES[cs] || { judged: 0, failed: 0 }, v = !c.judged ? 'INCONCLUSIVE' : c.failed ? 'FAIL' : 'PASS'; say('§EINV-RECEIVE-' + cs + ' verdict=' + v + ' judged=' + c.judged + ' failed=' + c.failed + (MUTANT ? ' mutant=' + MUTANT : '')); return v; }
async function guard(cs, rule, fn) { try { await fn(); } catch (e) { check(cs, 'threw', rule, false, String(e && (e.stack || e.message)).slice(0, 600)); } }
const X = require(path.join(ERP0, 'xlsx.mini.min.js')), F = require(path.join(ERP0, 'tests/myinvois_fixture.js')), IX = require(path.join(ROOT, 'pdf/invoice_xml.js'));
const A0 = require(path.join(ERP0, 'ad_callout.js')); const CLOCK = Date.UTC(2026, 11, 1, 3, 4, 5);
A0.Env.setEdge({ nowMs: () => CLOCK, uuid: () => crypto.randomUUID(), perfMs: () => Number(process.hrtime.bigint() / 1000000n) });

(async function main() {
  const SQL = await require(SQLJS)({ locateFile: (f) => path.join(SQLJS, 'dist', f) });
  const seedDb = () => { const d = new SQL.Database(new Uint8Array(fs.readFileSync(path.join(ERP0, 'ad_seed.db')))); fs.readFileSync(path.join(ERP0, 'patches/ad_seed.db.sql'), 'utf8').split(/;\s*\n/).forEach((st) => { st = st.replace(/^\s*--[^\n]*\n?/gm, '').trim(); if (st) try { d.run(st); } catch (e) { /* as the page's loader */ } }); return d; };
  const K = require(path.join(ERP0, 'ws_kernel.js')), AP = require(path.join(ERP0, 'ad_process.js')), MV = require(path.join(ERP0, 'ad_modelval.js')), PR = require(path.join(ERP0, 'plugin_registry.js'));
  require(ENG('plugin_overlay.js')); const PD = global.window.PluginDoor;
  const ID = 'org.kernel.einvoice-my', plug = await import(url.pathToFileURL(path.join(W, 'plugins/einvoice_my.mjs')).href);
  const hostOf = (db, k) => ({ engineVersion: '1.0.0', db: { query: (s, p) => k.q(s, p || []), run: (s, p) => db.run(s, p || []) }, ops: { append: () => 1 }, process: AP, docAction: k.ML, modelval: MV, door: PD,
    import: (u) => import(/^file:/.test(u) ? u : url.pathToFileURL(path.resolve(W, 'plugins', u)).href) });
  const lc = (x) => x.toLowerCase();

  // V6 UPGRADE (its own fresh books): tables made in the E4 shape (no IsSOTrx / SellerTIN) gain the two columns at activation; their rows keep their values
  await guard('V6', 'the column upgrade', async () => {
    const db6 = seedDb(), k6 = K.build(db6), old = (t) => plug.COLS.filter((c) => c[0] === t && !/^(IsSOTrx|SellerTIN)$/.test(c[1]));
    plug.TABLES.forEach((t) => db6.run('CREATE TABLE ' + lc(t) + ' (' + old(t).map((c) => lc(c[1]) + ' TEXT').join(', ') + ')'));
    db6.run("INSERT INTO lhdn_einvoice (lhdn_einvoice_id, ad_client_id, ad_org_id, documentno, status) VALUES (777, 11, 11, 'OLD-1', 'VA')");
    const cols = () => (k6.q('PRAGMA table_info("lhdn_einvoice")') || []).map((r) => String(r.name).toLowerCase());
    const before = cols(), reg6 = PR.create(hostOf(db6, k6)); await reg6.installBundle('einvoice_my.mjs'); await reg6.startBundle(ID); await reg6.need({ table: 'c_invoice' });
    const after = cols(), kept = k6.q("SELECT documentno, status, issotrx FROM lhdn_einvoice WHERE lhdn_einvoice_id=777")[0];
    say('§EINV-RECEIVE-V6 before=' + before.length + ' after=' + after.length + ' kept=' + J(kept));
    check('V6', 'columns', 'an E4-shape lhdn_einvoice (' + before.length + ' columns, no issotrx / sellertin) gains both at activation (' + after.length + ')', before.indexOf('issotrx') < 0 && after.indexOf('issotrx') >= 0 && after.indexOf('sellertin') >= 0, { before, after });
    check('V6', 'rows', 'its row keeps its values (OLD-1, VA) and has no direction (= issued, by the rule)', kept && kept.documentno === 'OLD-1' && kept.status === 'VA' && kept.issotrx == null, kept);
    await reg6.stopBundle(ID);
  });

  const db = seedDb(), k = K.build(db), ML = k.ML, q = (s, p) => k.q(s, p || []), one = (s, p) => q(s, p)[0] || null;
  const S = { clientId: 11, orgId: 11, userId: 100, roleId: 102, warehouseId: 103, actor: 'witness:einv-receive' };
  const commit = (fn) => { const trx = new ML.Trx(k.q, Object.assign(k.env(S), { noPost: true })); let r; try { r = fn(trx) || { ok: true }; } catch (e) { r = { ok: false, error: 'threw: ' + e.message }; }
    const ok = r.ok !== false, ops = ok ? trx.groupOps() : []; let cerr = null; if (ok && ops.length) { try { k.commit(S, ops, { ws: 'einv-receive' }); } catch (e) { cerr = e.message; } } (trx.log || []).forEach((l) => console.log(l));
    return Object.assign({}, r, { ok: ok && !cerr, commitError: cerr }); };
  const api = { save: (fn) => { const trx = new ML.Trx(k.q, Object.assign(k.env(S), { noPost: true })); let out = null, err = null; try { out = fn(trx, ML); } catch (e) { err = e.message; }
    if (err) return Promise.resolve({ ok: false, err }); const ops = trx.groupOps(); (trx.log || []).forEach((l) => console.log(l)); if (!ops.length) return Promise.resolve({ ok: true, committed: false, out });
    try { k.commit(S, ops, { ws: 'einv-receive-door' }); return Promise.resolve({ ok: true, committed: true, out }); } catch (e) { return Promise.resolve({ ok: false, err: e.message, out }); } } };
  const reg = PR.create(hostOf(db, k)); await reg.installBundle('einvoice_my.mjs'); await reg.startBundle(ID); await reg.need({ table: 'c_invoice' });
  const RULES = JSON.parse(fs.readFileSync(path.join(W, 'einvoice/my/lhdn_rules.json'), 'utf8')), LABELS = JSON.parse(fs.readFileSync(path.join(W, 'einvoice/my/lhdn_portal_labels.json'), 'utf8'));
  const filer = (PD.filers('json').filter((x) => x.id === 'lhdn-answer')[0] || {}).filed, claimer = (PD.claimers('json').filter((x) => x.id === 'lhdn-answer')[0] || {}).claim;
  say('§EINV-RECEIVE-LOAD mutant=' + (MUTANT || 'none') + ' filer=' + !!filer + ' claimer=' + !!claimer);
  const tell = (file, id) => (filer ? filer(file, { table: 'c_invoice', id, documentno: 'x' }, api) : Promise.resolve('NO-FILER'));

  // ---- the books: our org's TIN; purchase invoices drafted through the books' own saves (what the door's Import Invoice leaves: a draft In Progress) ----
  commit((trx) => { ML.po(trx, 'ad_orginfo', one('SELECT * FROM ad_orginfo WHERE ad_org_id=11')).set('taxid', 'C99000000001').saveEx(); return { ok: true }; });
  const PH = one('SELECT * FROM c_invoice WHERE c_invoice_id=102'), PL0 = one('SELECT * FROM c_invoiceline WHERE c_invoice_id=102'), SH = one('SELECT * FROM c_invoice WHERE c_invoice_id=109'), SL0 = one('SELECT * FROM c_invoiceline WHERE c_invoice_id=109');
  const SKIPH = /^(c_invoice_id|c_invoice_uu|documentno|docstatus|docaction|processed|posted|processing|ispaid|totallines|grandtotal|created|updated|c_order_id|ref_invoice_id|reversal_id|isapproved|dateinvoiced|dateacct)$/, SKIPL = /^(c_invoiceline_id|c_invoiceline_uu|c_invoice_id|linenetamt|linetotalamt|taxamt|created|updated|c_orderline_id|m_inoutline_id|processed)$/;
  function draft(H, L, no) {
    commit((trx) => { const f = {}; Object.keys(H).forEach((c) => { if (!SKIPH.test(c) && H[c] != null) f[c] = H[c]; }); Object.assign(f, { documentno: no, docstatus: 'DR', docaction: 'CO', dateinvoiced: '2026-11-20 00:00:00', dateacct: '2026-11-20 00:00:00' });
      const inv = ML.newRecord(trx, 'c_invoice', f).saveEx(), lf = {}; Object.keys(L).forEach((c) => { if (!SKIPL.test(c) && L[c] != null) lf[c] = L[c]; }); lf.c_invoice_id = inv.id(); ML.newRecord(trx, 'c_invoiceline', lf).saveEx(); return { ok: true }; });
    return one('SELECT * FROM c_invoice WHERE documentno=? ORDER BY c_invoice_id DESC', [no]); }
  const p1 = draft(PH, PL0, 'W-REC-1'), p2 = draft(PH, PL0, 'W-REC-2'), p3 = draft(PH, PL0, 'W-REC-3'), p4 = draft(PH, PL0, 'W-REC-4'), s1 = draft(SH, SL0, 'W-REC-S1');
  say('§EINV-RECEIVE-BOOKS purchase=' + J([p1, p2, p3, p4].map((x) => x && [x.c_invoice_id, x.issotrx, x.grandtotal])) + ' sales=' + J(s1 && [s1.c_invoice_id, s1.issotrx]));

  // ---- the supplier's files (myinvois_fixture: a made MyInvois invoice; a test supplier's TIN, our TIN as the buyer) ----
  const SUP = Object.assign({}, F.CONTROL, { number: 'SUP-INV-1', seller: Object.assign({}, F.CONTROL.seller, { tin: 'C99000000777', name: 'Test Supplier' }), buyer: Object.assign({}, F.CONTROL.buyer, { tin: 'C99000000001' }) });
  const UA = 'RECEIVEDUUIDA0000000001', LA = 'RECEIVEDLONGA00000000000000000001';
  const getDoc = (inv, meta) => { const t = F.getDocument(inv, meta, 'json'); return { name: 'getdoc.json', kind: 'json', inv: IX.parse(t), codes: [] }; };
  const regRow = (u) => one('SELECT * FROM lhdn_einvoice WHERE uuid=?', [u]), count = () => q('SELECT count(*) AS n FROM lhdn_einvoice')[0].n;

  // V1 GET DOCUMENT
  await guard('V1', 'a supplier\'s Get Document', async () => {
    const said = await tell(getDoc(SUP, { uuid: UA, longId: LA, status: 'Valid', dateTimeValidated: '2026-11-20T02:00:00Z' }), p1.c_invoice_id), r = regRow(UA), src = r && one('SELECT * FROM lhdn_einvoicesource WHERE lhdn_einvoice_id=?', [r.lhdn_einvoice_id]);
    say('§EINV-RECEIVE-V1 said=' + J(said) + ' row=' + J(r && [r.documentno, r.issotrx, r.sellertin, r.buyertin, r.status, r.validationurl, r.datevalidated, r.canceluntil, r.grandtotal]) + ' source=' + J(src && [src.ad_table_id, src.record_id]));
    check('V1', 'row', 'ONE register row: SUP-INV-1, IsSOTrx N, SellerTIN C99000000777, BuyerTIN C99000000001, VA, the production link, DateValidated 2026-11-20 10:00:00 + CancelUntil 2026-11-23 10:00:00 (Malaysia time, +72 h)',
      !!r && r.documentno === 'SUP-INV-1' && r.issotrx === 'N' && r.sellertin === 'C99000000777' && r.buyertin === 'C99000000001' && r.status === 'VA' && r.validationurl === RULES.portalBaseUrl.value + UA + '/share/' + LA &&
      String(r.datevalidated).slice(0, 19) === '2026-11-20 10:00:00' && String(r.canceluntil).slice(0, 19) === '2026-11-23 10:00:00', r);
    check('V1', 'source', 'its source = the drafted purchase invoice (AD_Table 318, ' + p1.c_invoice_id + '); its totals = that C_Invoice by SQL (' + p1.grandtotal + ')', !!src && Number(src.ad_table_id) === 318 && Number(src.record_id) === Number(p1.c_invoice_id) && Number(r.grandtotal) === Number(p1.grandtotal), src);
    check('V1', 'words', 'the drop\'s words gain "Recorded in the e-Invoice register as a received e-invoice (LHDN status Valid)"', !!said && /Recorded in the e-Invoice register as a received e-invoice \(LHDN status Valid\)/.test(said.text), said);
  });
  // V2 QR on the sandbox host
  await guard('V2', 'a PDF\'s MyInvois QR', async () => {
    const file = { name: 'supplier.pdf', kind: 'pdf', inv: IX.parse(F.xml(Object.assign({}, SUP, { number: 'SUP-INV-2' }))), codes: [{ id: 'myinvois', ok: true, facts: { uuid: 'QRUUIDSANDBOX0000000002', longId: 'QRLONGSANDBOX00000000000000000002', host: 'preprod.myinvois.hasil.gov.my', portal: 'sandbox' } }] };
    const said = await tell(file, p2.c_invoice_id), r = regRow('QRUUIDSANDBOX0000000002');
    check('V2', 'sandbox', 'recorded with the QR\'s own SANDBOX link and NO status (a QR does not say valid)', !!r && r.validationurl === 'https://preprod.myinvois.hasil.gov.my/QRUUIDSANDBOX0000000002/share/QRLONGSANDBOX00000000000000000002' && r.status == null && r.issotrx === 'N' && /no LHDN status in this file/.test(said && said.text || ''), { r: r && [r.validationurl, r.status], said });
  });
  // V3 NOT RECORDED
  await guard('V3', 'not recorded', async () => {
    const n0 = count(), a = await tell(getDoc(Object.assign({}, SUP, { number: 'SUP-S' }), { uuid: 'SALESUUID0000000000003', longId: 'L3', status: 'Valid' }), s1.c_invoice_id);
    const b = await tell({ name: 'bare.xml', kind: 'xml', inv: IX.parse(F.xml(Object.assign({}, SUP, { number: 'SUP-BARE' }))), codes: [] }, p3.c_invoice_id);
    const plain = IX.parse(F.xml(Object.assign({}, SUP, { number: 'SUP-PLAIN' }))); plain.scheme = undefined;
    const c = await tell({ name: 'plain.xml', kind: 'xml', inv: plain, codes: [] }, p3.c_invoice_id), n1 = count();
    check('V3', 'sales', 'a SALES invoice told about a MyInvois file: nothing recorded, nothing said', a === null && !regRow('SALESUUID0000000000003'), a);
    check('V3', 'no-uuid', 'a bare MyInvois UBL without a UUID on a purchase invoice: not recorded, and the words say why ("the file carries no MyInvois UUID")', !!b && /Not recorded in the e-Invoice register: the file carries no MyInvois UUID/.test(b.text), b);
    check('V3', 'not-myinvois', 'an invoice that is not MyInvois: nothing recorded, nothing said; the register still has ' + n0 + ' rows', c === null && n1 === n0, { c, n0, n1 });
  });
  // V4 TWICE
  await guard('V4', 'the same UUID twice', async () => {
    const n0 = count(), said = await tell(getDoc(SUP, { uuid: UA, longId: LA, status: 'Valid', dateTimeValidated: '2026-11-20T02:00:00Z' }), p4.c_invoice_id), n1 = count();
    check('V4', 'once', 'the same UUID told again (another draft): no second row (' + n0 + ' -> ' + n1 + '), the words say it is already in the register', n1 === n0 && /already in the e-Invoice register \(SUP-INV-1\)/.test(said && said.text || ''), { n0, n1, said });
  });
  // V5 FOLLOWED
  await guard('V5', 'LHDN\'s answers follow a received e-invoice', async () => {
    const L = LABELS.langs.en, cancelled = Object.keys(L.status).filter((w) => L.status[w] === 'Cancelled')[0], link = 'https://myinvois.hasil.gov.my/' + UA + '/share/' + LA + '?lang=en';
    const ws = X.utils.json_to_sheet([{ documentUUId: UA, internalId: 'SUP-INV-1', status: cancelled, a: '', b: '', c: ' \n ', d: 'Invoice', e: '1.0', f: 'RM', g: '361.50', supplierName: 'Test Supplier', supplierTIN: 'C99000000777', buyerName: 'HQ', buyerTIN: 'C99000000001', h: 'S', i: 'Portal', j: null, k: null, publicLink: { v: L.view, l: { Target: link } } }]);
    L.headers.forEach((h, c) => { ws[X.utils.encode_cell({ c, r: 0 })] = { v: h }; }); const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, ws, 'Documents');
    const bytes = X.write(wb, { bookType: 'xlsx', type: 'array' }), r5 = await claimer({ name: 'export.xlsx', kind: 'xlsx', bytes, workbook: X.read(bytes, { type: 'array' }) }, api), row = regRow(UA);
    say('§EINV-RECEIVE-V5 words="' + String(r5 && r5.text).slice(0, 300) + '" status=' + (row && row.status));
    check('V5', 'cancelled', 'a Documents export whose supplier row (that UUID) says Cancelled -> the received row CA, and the words say "Cancelled by the supplier: SUP-INV-1"', !!r5 && row && row.status === 'CA' && /Cancelled by the supplier: SUP-INV-1/.test(r5.text), { r5, st: row && row.status });
    const n0 = q('SELECT count(*) AS n FROM c_invoice')[0].n, g = await claimer(getDoc(SUP, { uuid: UA, longId: LA, status: 'Cancelled', dateTimeValidated: '2026-11-20T02:00:00Z' }), api), n1 = q('SELECT count(*) AS n FROM c_invoice')[0].n;
    check('V5', 'getdoc', 'a Get Document of that RECORDED received e-invoice is CLAIMED (a status update, never a second purchase draft): state recorded, C_Invoice ' + n0 + ' -> ' + n1, !!g && g.state === 'recorded' && n1 === n0, g);
    const u = await claimer(getDoc(Object.assign({}, SUP, { number: 'SUP-INV-9' }), { uuid: 'UNRECORDEDUUID0000000009', longId: 'L9', status: 'Valid' }), api);
    check('V5', 'unrecorded', 'a supplier\'s Get Document NOT in the register is still not claimed (the door drafts it; E4 R6 unchanged)', u === null, u);
  });
  // V7 TAB + GENERIC
  await guard('V7', 'the tab and the generic notice', async () => {
    const t = one('SELECT ad_window_id AS w, seqno AS s, tablevel AS l, whereclause AS wc FROM ad_tab WHERE ad_tab_id=9547004'), nf = q('SELECT count(*) AS n FROM ad_field WHERE ad_tab_id=9547004')[0].n;
    check('V7', 'tab', 'the purchase invoice window (183) has the e-Invoice tab: SeqNo 95, TabLevel 1, the source WhereClause, ' + nf + ' fields incl. Sales Transaction + Seller TIN', !!t && Number(t.w) === 183 && Number(t.s) === 95 && Number(t.l) === 1 && /LHDN_EInvoiceSource s WHERE s\.AD_Table_ID=318 AND s\.Record_ID=@C_Invoice_ID@/.test(t.wc) &&
      q("SELECT count(*) AS n FROM ad_field f JOIN ad_column c ON c.ad_column_id=f.ad_column_id WHERE f.ad_tab_id=9547004 AND c.columnname IN ('IsSOTrx','SellerTIN')")[0].n === 2, { t, nf });
    check('V7', 'filers', 'the bundles\' host lists the plugin among the `filed` listeners for json, xml and pdf', ['json', 'xml', 'pdf'].every((kd) => PD.filers(kd).some((x) => x.id === 'lhdn-answer')), ['json', 'xml', 'pdf'].map((kd) => PD.filers(kd).map((x) => x.id)));
    const dd = fs.readFileSync(path.join(ERP0, 'overlay/door_drop.js'), 'utf8'), a = dd.indexOf("// the door's second notice"), b = dd.indexOf('// one file, from bytes to words'), block = a >= 0 && b > a ? dd.slice(a, b) : '';
    const named = (block.replace(/the e-invoice lane file/g, '').match(/lhdn|myinvois|einvoice|c_invoice|ad_org|LHDN_/gi) || []);
    check('V7', 'generic', 'the door\'s `filed` block (' + block.length + ' chars) names no table and no LHDN word', block.length > 300 && !named.length, named);
    await reg.stopBundle(ID); const gone = one('SELECT count(*) AS n FROM ad_tab WHERE ad_tab_id=9547004').n, fl = PD.filers('json').length;
    check('V7', 'stop', 'Stop removes the tab and the listener (tab rows ' + gone + ', filers ' + fl + ')', gone === 0 && fl === 0, { gone, fl });
  });

  const cs = ['V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'V7'].map(verdict), red = cs.some((v) => v === 'FAIL'), v = !ALL.judged ? 'INCONCLUSIVE' : red ? 'FAIL' : cs.some((v2) => v2 === 'INCONCLUSIVE') ? 'INCONCLUSIVE' : 'PASS';
  say('§EINV-RECEIVE verdict=' + v + ' judged=' + ALL.judged + ' failed=' + ALL.failed + (MUTANT ? ' mutant=' + MUTANT : ''));
  if (process.env.EINV_MUTANTS === '1' && !MUTANT) {
    const MUT = [['MV1-sales-recorded', 'V3', 'einvoice/my/lhdn_return.mjs', "if (!inv0 || String(inv0.issotrx) !== 'N') return { why: 'not a purchase invoice' };", "if (!inv0) return { why: 'not a purchase invoice' };"],
      ['MV2-qr-host-ignored', 'V2', 'einvoice/my/lhdn_return.mjs', "const base = qr && (!m || !m.uuid) ? 'https://' + qr.facts.host + '/' : rules.portalBaseUrl.value;", 'const base = rules.portalBaseUrl.value;'],
      ['MV3-twice-guard-off', 'V4', 'plugins/einvoice_my.mjs', 'if (have) return { twice: have.documentno };', ''],
      ['MV4-received-not-followed', 'V5', 'einvoice/my/lhdn_return.mjs', 'e = r.uuid && books.received ? books.received(r.uuid) : null; received = true;', 'e = null; received = true;'],
      ['MV5-upgrade-off', 'V6', 'plugins/einvoice_my.mjs', "COLS.filter((c) => c[0] === t && !have.has(lc(c[1]))).forEach(", '[].forEach('],
      ['MV6-filers-empty', 'V7', 'plugin_overlay.js', "return _claims[id].kinds[kind] && _claims[id].filed; })", 'return false; })']];
    let killed = 0;
    for (const [m, cs1, file, from, to] of MUT) {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'einvrc-'));
      fs.mkdirSync(path.join(dir, 'plugins'), { recursive: true }); fs.copyFileSync(path.join(ERP0, 'plugins/einvoice_my.mjs'), path.join(dir, 'plugins/einvoice_my.mjs')); fs.copyFileSync(path.join(ERP0, 'bigdecimal.js'), path.join(dir, 'bigdecimal.js'));
      fs.cpSync(path.join(ERP0, 'einvoice'), path.join(dir, 'einvoice'), { recursive: true });
      const engine = file === 'plugin_overlay.js', target = engine ? path.join(ERP0, 'plugin_overlay.mutant-' + process.pid + '.js') : path.join(dir, file);
      const src = fs.readFileSync(engine ? path.join(ERP0, file) : target, 'utf8'), n = src.split(from).length - 1;
      if (n !== 1) { say('§EINV-RECEIVE-MUTANT ' + m + ' NOT-APPLIED occurrences=' + n); fs.rmSync(dir, { recursive: true, force: true }); continue; }
      fs.writeFileSync(target, src.replace(from, to));
      let o = ''; try { o = cp.execFileSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { EINV_MUTANT: m, EINV_MIRROR: dir, EINV_MUTANTS: '', EINV_ENGINE_FILE: engine ? target : '' }), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 27 }); } catch (e) { o = String(e.stdout || ''); }
      finally { if (engine) fs.rmSync(target, { force: true }); }
      const line = (o.match(new RegExp('§EINV-RECEIVE-' + cs1 + ' verdict=\\S+.*')) || [''])[0], kd = /verdict=FAIL/.test(line); if (kd) killed++;
      say('§EINV-RECEIVE-MUTANT ' + m + ' target=' + cs1 + ' ' + (kd ? 'KILLED' : 'SURVIVED') + ' child="' + line + '"'); fs.rmSync(dir, { recursive: true, force: true }); }
    say('§EINV-RECEIVE-MUTANTS killed=' + killed + ' of=' + MUT.length + ' verdict=' + (killed === MUT.length ? 'PASS' : 'FAIL')); if (killed !== MUT.length) process.exitCode = 1; }
  if (v !== 'PASS') process.exitCode = 1;
})().catch((e) => { say('§EINV-RECEIVE verdict=FAIL crashed=' + (e && e.stack)); process.exitCode = 1; });
