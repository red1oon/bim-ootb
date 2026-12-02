// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — SQL DOCTOR Phase 0 (bim-compiler prompts/SQL_DOCTOR.md §D1). READ THE LOG after every run; the exit code is not the evidence.
// books.js - makes GardenWorld books THROUGH THE KERNEL'S OWN PUBLIC API (ws_kernel.js K.load / inTrx; ML.save / ML.processIt; AD processes by id), the way
//   erp/tests/witness_replay_clock.js and witness_import_invoice.js do. No raw INSERT into a business table, no invented value: every id is read from the books.
//   After EVERY committed op group the digest of the tables is taken (digestAll), so rewind.js can be judged against what the books really were at that step.
'use strict';
var fs = require('fs'), path = require('path'), crypto = require('crypto');
var ERP = path.join(__dirname, '..', '..', 'erp');
if (!process.env.SQLJS) process.env.SQLJS = process.env.SQLJS_DIR || '/home/red1/bim-ootb/tests/node_modules/sql.js';
if (!global.window) global.window = {};
if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;

// the tables whose state the doctor digests at every step: every table any op ever names + the business tables below (so an UNRECORDED write to them is seen)
var FIXED = ['c_order', 'c_orderline', 'c_invoice', 'c_invoiceline', 'c_invoicetax', 'c_ordertax', 'm_inout', 'm_inoutline', 'c_payment', 'c_allocationhdr', 'c_allocationline', 'fact_acct',
  'm_transaction', 'm_storageonhand', 'm_storage', 'm_cost', 'm_costdetail', 'm_costhistory', 'ad_sequence', 'm_movement', 'm_movementline', 'i_invoice', 'i_order', 'c_bpartner', 'm_product'];

function sha(s) { return crypto.createHash('sha256').update(s).digest('hex'); }
function rowsOf(db, sql, params) {
  var st = db.prepare(sql), out = [];
  try { if (params && params.length) st.bind(params); while (st.step()) out.push(st.getAsObject()); } finally { st.free(); }
  return out;
}
function hasTable(db, t) { return rowsOf(db, "SELECT 1 AS x FROM sqlite_master WHERE type='table' AND name=?", [t]).length > 0; }
// digestTable: sha256 over every row (all columns, name-sorted), rows sorted by their own text - independent of rowid / insertion order. { n, hash }
function digestTable(db, t, excl) {
  if (!hasTable(db, t)) return { n: 0, hash: '-' };
  var st = db.prepare('SELECT * FROM ' + t), lines = [];
  try { while (st.step()) { var o = st.getAsObject(); lines.push(JSON.stringify(Object.keys(o).sort().filter(function (c) { return !excl || excl.indexOf(c) < 0; }).map(function (c) { return [c, o[c]]; }))); } } finally { st.free(); }
  lines.sort(); return { n: lines.length, hash: sha(lines.join('\n')) };
}
function digestAll(db, tables, excl) { var o = {}; tables.forEach(function (t) { o[t] = digestTable(db, t, excl); }); return o; }
var STAMPS = ['updated', 'updatedby'];   // the two columns the kernel's applier stamps on every update WITHOUT a before-image (§D1): the 'business' digest leaves them out
function sameDigest(a, b, tables) { var bad = []; (tables || Object.keys(a)).forEach(function (t) { if (!a[t] || !b[t] || a[t].hash !== b[t].hash) bad.push(t); }); return bad; }

var SESSION = { clientId: 11, orgId: 11, userId: 100, roleId: 102, warehouseId: 103, actor: 'doctor:books' };
var DAY = '2026-11-10';

async function open(opts) {
  opts = opts || {};
  var quiet = console.log, SEEN = []; console.log = function () { SEEN.push(Array.prototype.join.call(arguments, ' ')); };   // the kernel's own § lines are captured, not printed
  var K = require(path.join(ERP, 'ws_kernel.js')), k = await K.load(), AP = require(path.join(ERP, 'ad_process.js'));
  require(path.join(ERP, 'ad_callout.js')).bind(function (sql, p) { return k.q(sql, p); });
  try { require(path.join(ERP, 'model_movement.js')); } catch (e) { SEEN.push('model_movement not loadable: ' + e.message); }   // the page loads it after model_layer (idempiere.html script list); ws_kernel's own list omits it
  var B = { K: K, k: k, AP: AP, ML: k.ML, S: Object.assign({}, SESSION, opts.session || {}), tables: FIXED.slice(), steps: [], digests: [], seen: SEEN, quiet: quiet, base: null };
  B.baseDigest = digestAll(k.db, B.tables); B.baseB = digestAll(k.db, B.tables, STAMPS);
  B.seedBytes = Buffer.from(k.db.export());   // the books before any op group (the doctor's REWIND is judged against it too)
  // commit(name, fn): fn(trx, ML) runs in ONE Trx (k.inTrx); records the step with the digest of the books after it
  B.commit = function (name, fn, meta) {
    var j0 = k.journal.length;
    var r = k.inTrx(B.S, Object.assign({ ws: 'doctor:' + name }, meta || {}), fn);
    var why = r.ok ? null : String((r.log || []).filter(function (l) { return /MODEL-ERR/.test(l); })[0] || r.error || '').split('\n').slice(0, 4).join(' | ').slice(0, 500);
    var touched = {}; (r.ops || []).forEach(function (o) { touched[String(o.table).toLowerCase()] = 1; });
    Object.keys(touched).forEach(function (t) { if (B.tables.indexOf(t) < 0) B.tables.push(t); });
    var dg = digestAll(k.db, B.tables);
    B.steps.push({ name: name, ok: !!r.ok, error: why, groups: k.journal.length - j0, ops: (r.ops || []).length, journalLen: k.journal.length });
    B.digests.push({ after: k.journal.length, name: name, digest: dg, bdigest: digestAll(k.db, B.tables, STAMPS) });
    return Object.assign({}, r, { why: why });
  };
  // raw(name, ops): an op group the doctor's witnesses PLANT (a mistake as a user's raw edit would leave it): applied + journaled by the kernel's own k.commit, with the digest of the books after it
  B.raw = function (name, ops, meta) {
    var j0 = k.journal.length; k.commit(B.S, ops, Object.assign({ ws: 'planted:' + name }, meta || {}));
    ops.forEach(function (o) { var t = String(o.table).toLowerCase(); if (B.tables.indexOf(t) < 0) B.tables.push(t); });
    B.steps.push({ name: 'planted:' + name, ok: true, groups: k.journal.length - j0, ops: ops.length, journalLen: k.journal.length });
    B.digests.push({ after: k.journal.length, name: 'planted:' + name, digest: digestAll(k.db, B.tables), bdigest: digestAll(k.db, B.tables, STAMPS) });
  };
  B.up = function (table, id, changes, idCol) {
    idCol = idCol || table + '_id'; var row = k.q('SELECT * FROM ' + table + ' WHERE ' + idCol + '=?', [id])[0]; if (!row) throw new Error('plant: no ' + table + ' ' + id);
    var ch = {}; Object.keys(changes).forEach(function (c) { ch[c] = { old: row[c] == null ? null : row[c], new: changes[c] }; });
    return Object.assign({ op_type: 'CRUD_UPDATE', key: table, table: table, verb: 'update', id: id, changes: ch }, idCol === table + '_id' ? {} : { idCol: idCol });
  };
  B.cr = function (table, fields) { return { op_type: 'CRUD_CREATE', key: table, table: table, verb: 'create', id: null, fields: fields }; };
  B.dl = function (table, id) { return { op_type: 'CRUD_DELETE', key: table, table: table, verb: 'delete', id: id, tombstone: true, reversible: true }; };
  // finish(): a table first named by an op group was not digested at the steps before it; until then it is the seed's own table - fill those digests from the seed bytes (no blind spot in the per-step comparison)
  B.finish = async function () {
    var SQL = await Promise.resolve(require(process.env.SQLJS)()), seed = new SQL.Database(new Uint8Array(B.seedBytes));
    var fill = function (d, bd) { B.tables.forEach(function (t) { if (!d[t]) d[t] = digestTable(seed, t); if (!bd[t]) bd[t] = digestTable(seed, t, STAMPS); }); };
    fill(B.baseDigest, B.baseB); B.digests.forEach(function (x) { fill(x.digest, x.bdigest); }); seed.close(); B.SQL = SQL; return B;
  };
  B.q = function (s, p) { return k.q(s, p || []); };
  B.close = function () { console.log = quiet; };
  // dispose(): ws_kernel's own dispose() takes back the validators THIS build registered (they close over this kernel's db); a second kernel opened in the same process needs it first
  B.dispose = function () { return k.dispose(); };
  return B;
}

// ---- the cycles. Every id is READ from the books (never typed): same lookups as witness_replay_clock.js ----
function pick(B) {
  var q = B.q, p = {};
  p.prod = q("SELECT p.* FROM m_product p JOIN m_storageonhand s ON s.m_product_id=p.m_product_id WHERE p.ad_client_id=11 AND p.isactive='Y' AND p.issold='Y' AND s.qtyonhand>=10 ORDER BY p.m_product_id")[0];
  p.wh = q('SELECT l.m_warehouse_id AS id, l.m_locator_id AS loc FROM m_locator l JOIN m_storageonhand s ON s.m_locator_id=l.m_locator_id WHERE s.m_product_id=? AND s.qtyonhand>=10 ORDER BY l.m_locator_id', [p.prod.m_product_id])[0];
  p.pl = q("SELECT m_pricelist_id AS id FROM m_pricelist WHERE ad_client_id=11 AND issopricelist='Y' AND isactive='Y' ORDER BY isdefault DESC, m_pricelist_id")[0].id;
  p.plp = q("SELECT m_pricelist_id AS id FROM m_pricelist WHERE ad_client_id=11 AND issopricelist='N' AND isactive='Y' ORDER BY isdefault DESC, m_pricelist_id")[0];
  p.bp = q("SELECT b.c_bpartner_id AS id, (SELECT c_bpartner_location_id FROM c_bpartner_location l WHERE l.c_bpartner_id=b.c_bpartner_id AND l.isactive='Y' ORDER BY 1 LIMIT 1) AS loc FROM c_bpartner b WHERE b.ad_client_id=11 AND b.iscustomer='Y' AND b.isactive='Y' ORDER BY b.c_bpartner_id")[0];
  p.vend = q("SELECT b.c_bpartner_id AS id, (SELECT c_bpartner_location_id FROM c_bpartner_location l WHERE l.c_bpartner_id=b.c_bpartner_id AND l.isactive='Y' ORDER BY 1 LIMIT 1) AS loc FROM c_bpartner b WHERE b.ad_client_id=11 AND b.isvendor='Y' AND b.isactive='Y' ORDER BY b.c_bpartner_id")[0];
  p.pt = q("SELECT c_paymentterm_id AS id FROM c_paymentterm WHERE ad_client_id=11 AND isactive='Y' ORDER BY isdefault DESC, c_paymentterm_id")[0].id;
  p.so = q("SELECT c_doctype_id AS id, name FROM c_doctype WHERE ad_client_id=11 AND docbasetype='SOO' AND docsubtypeso='SO' AND isactive='Y' ORDER BY c_doctype_id")[0];
  p.po = q("SELECT c_doctype_id AS id FROM c_doctype WHERE ad_client_id=11 AND docbasetype='POO' AND isactive='Y' ORDER BY c_doctype_id")[0];
  p.api = q("SELECT c_doctype_id AS id FROM c_doctype WHERE ad_client_id=11 AND docbasetype='API' AND isactive='Y' ORDER BY c_doctype_id")[0];
  p.rec = q("SELECT c_doctype_id AS id FROM c_doctype WHERE ad_client_id=11 AND docbasetype='ARR' AND isactive='Y' ORDER BY c_doctype_id")[0];
  p.mmm = q("SELECT c_doctype_id AS id FROM c_doctype WHERE ad_client_id=11 AND docbasetype='MMM' AND isactive='Y' ORDER BY c_doctype_id")[0];
  p.bankacct = q("SELECT c_bankaccount_id AS id FROM c_bankaccount WHERE ad_client_id=11 AND isactive='Y' ORDER BY c_bankaccount_id")[0];
  p.loc2 = q('SELECT m_locator_id AS id FROM m_locator WHERE ad_client_id=11 AND m_locator_id<>? ORDER BY m_locator_id', [p.wh.loc])[0];
  p.bpValue = q('SELECT value FROM c_bpartner WHERE c_bpartner_id=?', [p.bp.id])[0].value;
  return p;
}
function salesCycle(B, P, tag) {
  var ML = B.ML, AP = B.AP, out = {};
  var O = B.commit(tag + ':order', function (trx) {
    var o = ML.newPO(trx, 'c_order', { ad_org_id: 11, c_doctypetarget_id: P.so.id, c_doctype_id: P.so.id, c_bpartner_id: P.bp.id, c_bpartner_location_id: P.bp.loc, bill_bpartner_id: P.bp.id, bill_location_id: P.bp.loc, m_pricelist_id: P.pl, c_paymentterm_id: P.pt, c_currency_id: 100, m_warehouse_id: P.wh.id, issotrx: 'Y', docstatus: 'DR', docaction: 'CO', dateordered: DAY, dateacct: DAY, datepromised: DAY });
    var sv = ML.save(trx, 'c_order', null, o); if (!sv.ok) return { ok: false, error: 'save c_order: ' + sv.error };
    out.orderRow = sv.row;
    var l = ML.newPO(trx, 'c_orderline', { c_order_id: sv.row.c_order_id, ad_org_id: 11, line: 10, m_product_id: P.prod.m_product_id, c_uom_id: P.prod.c_uom_id, qtyentered: 3, qtyordered: 3, m_warehouse_id: P.wh.id, c_currency_id: 100 });
    var sl = ML.save(trx, 'c_orderline', null, l); if (!sl.ok) return { ok: false, error: 'save c_orderline: ' + sl.error };
    var r = ML.processIt(trx, 'c_order', sv.row.c_order_id, 'CO'); return { ok: !!r.ok, error: r.ok ? null : (r.msg || r.status) };
  });
  out.orderId = idOf(O, 'c_order');
  B.commit(tag + ':ship', function (trx) { var r = AP.runInTrx(trx, 118, { params: { AD_Client_ID: 11, AD_Org_ID: 11, M_Warehouse_ID: P.wh.id, DocAction: 'CO', ConsolidateDocument: 'Y' } }); return { ok: !!(r && r.ok), error: r && r.ok ? null : (r && (r.msg || r.error)) }; });
  B.commit(tag + ':invoice', function (trx) { var r = AP.runInTrx(trx, 119, { params: { AD_Client_ID: 11, AD_Org_ID: 11, DocAction: 'CO', ConsolidateDocument: 'Y' } }); return { ok: !!(r && r.ok), error: r && r.ok ? null : (r && (r.msg || r.error)) }; });
  var inv = B.q('SELECT * FROM c_invoice WHERE c_order_id=? ORDER BY c_invoice_id DESC', [out.orderId])[0];
  out.invoiceId = inv && inv.c_invoice_id;
  if (inv) var PY = B.commit(tag + ':payment', function (trx) {
    var f = { ad_org_id: 11, c_doctype_id: P.rec.id, c_bpartner_id: P.bp.id, c_bankaccount_id: P.bankacct.id, c_currency_id: 100, payamt: Number(inv.grandtotal), isreceipt: 'Y', tendertype: 'K', trxtype: 'S', datetrx: DAY, dateacct: DAY, c_invoice_id: inv.c_invoice_id, docstatus: 'DR', docaction: 'CO' };
    var sv = ML.save(trx, 'c_payment', null, ML.newPO(trx, 'c_payment', f)); if (!sv.ok) return { ok: false, error: 'save c_payment: ' + sv.error };
    var r = ML.processIt(trx, 'c_payment', sv.row.c_payment_id, 'CO'); return { ok: !!r.ok, error: r.ok ? null : r.msg };
  });
  if (PY) out.paymentId = idOf(PY, 'c_payment');
  return out;
}

// purchase cycle: a Purchase Order (Complete) and a vendor invoice (AP Invoice, Complete = posted)
function purchaseCycle(B, P, tag) {
  var ML = B.ML, out = {};
  var O = B.commit(tag + ':po', function (trx) {
    var o = ML.newPO(trx, 'c_order', { ad_org_id: 11, c_doctypetarget_id: P.po.id, c_doctype_id: P.po.id, c_bpartner_id: P.vend.id, c_bpartner_location_id: P.vend.loc, bill_bpartner_id: P.vend.id, bill_location_id: P.vend.loc, m_pricelist_id: P.plp.id, c_paymentterm_id: P.pt, c_currency_id: 100, m_warehouse_id: P.wh.id, issotrx: 'N', docstatus: 'DR', docaction: 'CO', dateordered: DAY, dateacct: DAY, datepromised: DAY });
    var sv = ML.save(trx, 'c_order', null, o); if (!sv.ok) return { ok: false, error: 'save po: ' + sv.error };
    var l = ML.newPO(trx, 'c_orderline', { c_order_id: sv.row.c_order_id, ad_org_id: 11, line: 10, m_product_id: P.prod.m_product_id, c_uom_id: P.prod.c_uom_id, qtyentered: 5, qtyordered: 5, priceentered: 7, priceactual: 7, pricelist: 7, m_warehouse_id: P.wh.id, c_currency_id: 100 });
    var sl = ML.save(trx, 'c_orderline', null, l); if (!sl.ok) return { ok: false, error: 'save po line: ' + sl.error };
    var r = ML.processIt(trx, 'c_order', sv.row.c_order_id, 'CO'); return { ok: !!r.ok, error: r.ok ? null : (r.msg || r.status) };
  });
  out.poId = idOf(O, 'c_order');
  var I = B.commit(tag + ':apinvoice', function (trx) {
    var h = ML.newPO(trx, 'c_invoice', { ad_org_id: 11, c_doctypetarget_id: P.api.id, c_doctype_id: P.api.id, c_bpartner_id: P.vend.id, c_bpartner_location_id: P.vend.loc, m_pricelist_id: P.plp.id, c_paymentterm_id: P.pt, c_currency_id: 100, issotrx: 'N', docstatus: 'DR', docaction: 'CO', dateinvoiced: DAY, dateacct: DAY, c_order_id: out.poId });
    var sv = ML.save(trx, 'c_invoice', null, h); if (!sv.ok) return { ok: false, error: 'save c_invoice: ' + sv.error };
    var l = ML.newPO(trx, 'c_invoiceline', { c_invoice_id: sv.row.c_invoice_id, ad_org_id: 11, line: 10, m_product_id: P.prod.m_product_id, c_uom_id: P.prod.c_uom_id, qtyentered: 5, qtyinvoiced: 5, priceentered: 7, priceactual: 7, pricelist: 7 });
    var sl = ML.save(trx, 'c_invoiceline', null, l); if (!sl.ok) return { ok: false, error: 'save c_invoiceline: ' + sl.error };
    var r = ML.processIt(trx, 'c_invoice', sv.row.c_invoice_id, 'CO'); return { ok: !!r.ok, error: r.ok ? null : (r.msg || r.status) };
  });
  out.apInvoiceId = idOf(I, 'c_invoice');
  return out;
}
// inventory movement: a Material Movement (Complete) of 2 units from the product's locator to another locator of the client
function movement(B, P, tag) {
  var ML = B.ML, out = {};
  var R = B.commit(tag + ':movement', function (trx) {
    var h = ML.newPO(trx, 'm_movement', { ad_org_id: 11, c_doctype_id: P.mmm.id, movementdate: DAY, docstatus: 'DR', docaction: 'CO', isintransit: 'N' });
    var sv = ML.save(trx, 'm_movement', null, h); if (!sv.ok) return { ok: false, error: 'save m_movement: ' + sv.error };
    var l = ML.newPO(trx, 'm_movementline', { m_movement_id: sv.row.m_movement_id, ad_org_id: 11, line: 10, m_product_id: P.prod.m_product_id, c_uom_id: P.prod.c_uom_id, movementqty: 2, qtyentered: 2, m_locator_id: P.wh.loc, m_locatorto_id: P.loc2.id });
    var sl = ML.save(trx, 'm_movementline', null, l); if (!sl.ok) return { ok: false, error: 'save m_movementline: ' + sl.error };
    var r = ML.processIt(trx, 'm_movement', sv.row.m_movement_id, 'CO'); return { ok: !!r.ok, error: r.ok ? null : (r.msg || r.status) };
  });
  out.movementId = idOf(R, 'm_movement');
  return out;
}
// import: stage one I_Invoice row, run AD_Process 207 (Import Invoice) with DocAction CO - the user's own "load a file of invoices" path
function importInvoice(B, P, tag, docno, extra) {
  var ML = B.ML, AP = B.AP;
  var R = B.commit(tag + ':import', function (trx) {
    var f = Object.assign({ i_isimported: 'N', documentno: docno, dateinvoiced: DAY + ' 00:00:00', dateacct: DAY + ' 00:00:00', qtyordered: 2, bpartnervalue: P.bpValue, issotrx: 'Y', doctypename: 'AR Invoice', iso_code: 'USD', productvalue: P.prod.value, priceactual: 12 }, extra || {});
    var sv = ML.save(trx, 'i_invoice', null, ML.newPO(trx, 'i_invoice', f)); if (!sv.ok) return { ok: false, error: 'save i_invoice: ' + sv.error };
    var r = AP.runInTrx(trx, 207, { params: { AD_Client_ID: 11, AD_Org_ID: 11, DocAction: 'CO' } });
    return { ok: !!(r && r.ok), error: r && r.ok ? null : (r && (r.summary || r.msg || r.error)), summary: r && r.summary };
  });
  return { summary: R.summary, ok: R.ok };
}
// void: the document's own DocAction VO (legacy writes the reversal document + reversed facts)
function voidDoc(B, table, id, tag) {
  return B.commit(tag + ':void', function (trx) { var r = B.ML.processIt(trx, table, id, 'VO'); return { ok: !!r.ok, error: r.ok ? null : (r.msg || r.status) }; });
}
// the real key of the first row a commit created in `table` (r.ids is parallel to r.ops; a '#new:i' is only the placeholder inside the Trx)
function idOf(r, table) { var i = -1; (r.ops || []).forEach(function (o, n) { if (i < 0 && o.table === table && o.op_type === 'CRUD_CREATE') i = n; }); return i < 0 ? null : r.ids[i]; }
// standardBooks: the five cycles of the brief, in order. Returns the ids the witness plants faults against.
function standardBooks(B) {
  var P = pick(B), s = salesCycle(B, P, 's1'), p = purchaseCycle(B, P, 'p1'), m = movement(B, P, 'm1'), im = importInvoice(B, P, 'i1', 'DOC-IMP-1'), v = voidDoc(B, 'c_invoice', s.invoiceId, 'v1');
  return { P: P, sales: s, purchase: p, move: m, imp: im, voided: v.ok, steps: B.steps.slice() };
}
module.exports = { standardBooks: standardBooks, STAMPS: STAMPS, purchaseCycle: purchaseCycle, movement: movement, importInvoice: importInvoice, voidDoc: voidDoc, idOf: idOf, open: open, pick: pick, salesCycle: salesCycle, digestAll: digestAll, digestTable: digestTable, sameDigest: sameDigest, rowsOf: rowsOf, hasTable: hasTable, sha: sha, FIXED: FIXED, DAY: DAY, SESSION: SESSION };
