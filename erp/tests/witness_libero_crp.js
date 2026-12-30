#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: GPL-2.0-only
// ⚠ DO NOT REMOVE — W-LIBERO-CRP (spec prompts/mfg/LIBERO_MRP_SPEC.md §CRP + §CRP legacy case GWC). READ THE LOG after every run: verdict = §LCRP-VERDICT; the exit code alone is not evidence.
// THE ISSUES it proves/disproves (one claim each). Every expected value below was MEASURED on legacy iDempiere 13 + Libero (pilot, 2026-12-19, bim-compiler
//   scripts/film_cw/sequel/legacy/mrp_gwc_legacy.json: GW1's demand -> Calculate Material Plan -> Calculate Capacity Plan Backward -> Forward), not derived from a reading of the Java:
//   C0 the population is real: MRP planned 2 MOs on plant 50000 beside the 2 seed orders of 2008 (else INCONCLUSIVE - a CRP judged on no order proves nothing).
//   C1 Backward (53020, ScheduleType B): every routing node gets its start/finish walking back from the order's finish over the resource type's available days; the order's start = the
//      first node's start. Exposes: no capacity-plan process in the twin at all (LG15).
//   C1b the walk continues from the node date AS STORED (to the second): Fertilizer node 10 starts 16:29:58 - with the in-memory millisecond kept it would be :59.
//   C1c one resource assignment per node, named "MRP:<row> MO:<doc>", Qty = node minutes in the resource type's UOM (hours): 0 / 1200 / 3607.5; the 2 seed orders (node qty null) get 0.
//   C1d the order's Draft MOP rows in PP_MRP (supply + BOM-line demand) take the order's new dates.
//   C2 Forward (ScheduleType F) on the state Backward left: finish dates as legacy; the SAME 5 assignments are re-used (found by resource + name), not doubled.
//   C2b the forward assignment Qty = the node's hours, the same as Backward (0 / 1200 / 3607.5). Legacy writes 6,000,000 / 4.32e12 / 1.2987e13 here (CRP.java:226 `nodeMillis * 1000 * 60`
//      where backward divides) = Libero gap LG23: the kernel does the correct thing (gap register rule). LCRP_BREAK=fwd turns the upstream value on and MUST go red.
//   C3 the result text = legacy's "Total Orders: 4 Processed: 4 Skip: 0".
//   C4 an unknown ScheduleType fails the run and writes nothing.
//   D1 Resource Load data (CRPDatasetFactory; hand values from the source - a form dataset, no legacy process to run): per day capacity = DailyCapacity x utilisation (8.00) on an
//      available day, load = the wall time of EVERY node of the resource running that day, in the resource type's UOM. After Backward: Packing Line on Sat 2008-08-16 carries both
//      seed orders all day = 48.00 h against 8.00 (overload seen, not prevented: CRP is infinite-capacity); Sunday = 0 / 0; Mixed Area 2026-05-28 = 7.50 h (from 16:29:58), next day 24.00.
//      Exposes: the load is node wall time summed over orders. LCRP_BREAK=load (one node a day) MUST go red.
// Breaks (MUST exit 1): LCRP_BREAK=fwd (the upstream forward value, above) · LCRP_BREAK=load · LCRP_BREAK=off (the bundle not started: no process -> every claim red or INCONCLUSIVE).
'use strict';
const fs = require('fs'), path = require('path');
if (!global.window) global.window = {}; if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
const ERP = path.join(__dirname, '..'), BREAK = process.env.LCRP_BREAK || '';
const _log = console.log, KLOG = []; console.log = function () { KLOG.push(Array.prototype.join.call(arguments, ' ')); };
let judged = 0, fails = 0;
function check(n, ok, info) { judged++; if (!ok) fails++; _log('  §LCRP ' + n + ' ' + (ok ? 'PASS' : 'FAIL') + ' ' + JSON.stringify(info)); }
(async function main() {
  const CANDS = [process.env.SQLJS_DIR, path.join(ERP, '..', 'tests', 'node_modules', 'sql.js'), path.join(ERP, '..', 'node_modules', 'sql.js'), path.join(process.env.HOME || '', 'bim-ootb', 'tests', 'node_modules', 'sql.js'), path.join(process.env.HOME || '', 'bim-ootb', 'node_modules', 'sql.js')].filter(Boolean);
  const SQLJS = CANDS.find((c) => fs.existsSync(c)) || 'sql.js', SQL = await require(SQLJS)();
  const db = new SQL.Database(new Uint8Array(fs.readFileSync(path.join(ERP, 'ad_seed.db'))));
  ['ad_seed.db.sql', 'mfg.sql'].forEach((pf) => fs.readFileSync(path.join(ERP, 'patches', pf), 'utf8').split(/;\s*\n/).forEach((st) => { st = st.replace(/^\s*--[^\n]*\n?/gm, '').trim(); if (st) try { db.run(st); } catch (e) { /* as the builder */ } }));
  require(path.join(ERP, 'ad_mfg_routing_overlay.js')).ensure(db);   // the boot overlay the page applies after the patches: GardenWorld's routings 50015, 50016, 50018 (outside the hashed base)
  const TODAY = '2026-12-19 00:00:00', NOW = '2026-12-19 09:00:00', D = '2027-01-18 00:00:00';
  // labelled fixture = GW1's ONE demand row (as the C_OrderLine hook writes an SOO row) + the 2Pack's two class names (a headless host applies no Pack In; = what Pack In writes on legacy)
  db.run("INSERT INTO pp_mrp (pp_mrp_id, ad_client_id, ad_org_id, isactive, created, createdby, updated, updatedby, value, name, ordertype, typemrp, docstatus, m_product_id, m_warehouse_id, qty, dateordered, datepromised, datestartschedule, datefinishschedule, datesimulation, isavailable) VALUES (9900001, 11, 50001, 'Y', ?, 100, ?, 100, 'MRP', 'MRP', 'SOO', 'D', 'IP', 50007, 50002, 10, ?, ?, ?, ?, ?, 'Y')", [TODAY, TODAY, TODAY, D, D, D, TODAY]);
  db.run("UPDATE ad_process SET classname='org.libero.process.MRP' WHERE ad_process_id=53016"); db.run("UPDATE ad_process SET classname='org.libero.process.CRP' WHERE ad_process_id=53020");
  const K = require(path.join(ERP, 'ws_kernel.js')), k = K.build(db), ML = k.ML, AP = require(path.join(ERP, 'ad_process.js')), AC = require(path.join(ERP, 'ad_callout.js'));
  ['support', 'support_stock', 'views', 'currency', 'uom', 'pricing', 'tax', 'sqlfn'].forEach((m) => require(path.join(ERP, 'callouts', m + '.js')));
  AC.RUNTIME.registerSqlFunctions((n, fn) => db.create_function(n, fn));
  const PR = require(path.join(ERP, 'plugin_registry.js')), MV = require(path.join(ERP, 'ad_modelval.js')), DP = require(path.join(ERP, 'doc_poster.js')), FSM = require(path.join(ERP, 'ad_docfsm.js'));
  globalThis.ModelLayer = ML; ['ModelTrade:model_trade', 'ModelCost:model_cost', 'ModelAsi:model_asi', 'ModelMaster:model_master'].forEach((x) => { const [g, m] = x.split(':'); globalThis[g] = require(path.join(ERP, m + '.js')); });
  const host = { engineVersion: '1.0.0', db: { query: k.q, run: (sql, p) => db.run(sql, p || []) }, ops: { append: () => 0 }, modelval: MV, callout: AC, process: AP, postTokens: {}, docAction: ML, docClass: DP, docFsm: FSM, import: (u) => import(u) };
  const reg = PR.create(host); await reg.installBundle('file://' + path.join(ERP, 'plugins', 'libero_manufacturing.mjs'));
  if (BREAK !== 'off') { await reg.startBundle('org.idempiere.mfg'); await reg.need({ table: 'pp_order' }); }
  (await import('file://' + path.join(ERP, 'plugins', 'libero_mrp.mjs'))).SOURCE.lg25 = false;   // the orders CRP is judged on are LEGACY's material plan (start = finish = due): every expected value below was measured on that; the kernel's own dating (LG25) has its witness, witness_libero_mrp_leadtime.js
  if (BREAK === 'load') (await import('file://' + path.join(ERP, 'plugins', 'libero_mrp.mjs'))).SOURCE.loadSum = false;
  if (BREAK === 'fwd') (await import('file://' + path.join(ERP, 'plugins', 'libero_mrp.mjs'))).SOURCE.crpForwardUpstream = true;
  _log('§LCRP-LOAD seed + patches + bundle ' + (BREAK === 'off' ? 'NOT started' : 'started') + ', break=' + (BREAK || 'none'));
  const S = { clientId: 11, orgId: 50001, userId: 100, roleId: 102, warehouseId: 50002, actor: 'witness:libero-crp' };
  function run(proc, params) {
    const e = k.env(S); e.date = TODAY; e.now = NOW; const trx = new ML.Trx(k.q, e); let r;
    try { r = AP.runInTrx(trx, proc, { tableId: 0, recordId: 0, params }); } catch (ex) { r = { ok: false, summary: ex && ex.message }; }
    const ops = r && r.ok ? trx.groupOps() : []; if (ops.length) k.commit(S, ops, { ws: 'libero-crp' });
    (trx.log || []).filter((l) => /§LCRP|§LMRP-RUN/.test(l)).forEach((l) => _log('    ' + String(l).slice(0, 200)));
    _log('§LCRP-PROCESS ' + proc + ' ' + JSON.stringify(params) + ' ok=' + !!(r && r.ok) + ' ops=' + ops.length + ' summary=' + JSON.stringify(r && (r.summary || r.error)).slice(0, 200));
    return { ok: !!(r && r.ok), summary: r && (r.summary || r.error), ops: ops.length };
  }
  const W = 'o.ad_client_id=11 AND o.s_resource_id=50000', s19 = (v) => (v == null ? null : String(v).replace('T', ' ').slice(0, 19));
  const snap = () => {
    const o = {}, n = {}, a = {}, m = {};
    k.q('SELECT o.* FROM pp_order o WHERE ' + W).forEach((r) => { o[r.documentno] = [s19(r.datestartschedule), s19(r.datefinishschedule)]; });
    k.q('SELECT n.*, o.documentno AS doc FROM pp_order_node n JOIN pp_order o ON o.pp_order_id=n.pp_order_id WHERE ' + W).forEach((r) => { n[r.doc + '/' + r.value] = [s19(r.datestartschedule), s19(r.datefinishschedule)]; });
    k.q("SELECT * FROM s_resourceassignment WHERE name LIKE 'MRP:%'").forEach((r) => { a[r.s_resource_id + '/' + String(r.name).replace(/^MRP:\d+ /, '')] = [s19(r.assigndatefrom), s19(r.assigndateto), Number(r.qty)]; });
    k.q("SELECT m.*, o.documentno AS doc FROM pp_mrp m JOIN pp_order o ON o.pp_order_id=m.pp_order_id WHERE m.ordertype='MOP' AND m.docstatus IN ('DR','IP') AND " + W).forEach((r) => { (m[r.doc] = m[r.doc] || []).push([s19(r.datestartschedule), s19(r.datefinishschedule)].join(' .. ')); });
    return { o, n, a, m, nAssign: Object.keys(a).length };
  };
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  const mrp = run(53016, { DeleteMRP: 'Y', AD_Org_ID: 50001, S_Resource_ID: 50000, M_Warehouse_ID: 50002 });
  const s0 = snap(), docs = Object.keys(s0.o).sort();
  _log('§LCRP-FIXTURE orders on plant 50000 = ' + JSON.stringify(docs) + ' nodes=' + Object.keys(s0.n).length + ' assignments=' + s0.nAssign);
  const populated = mrp.ok && same(docs, ['8000', '80000', '80001', '8001']) && Object.keys(s0.n).length === 5;
  if (!populated) { _log('  §LCRP C0 population FAIL ' + JSON.stringify({ mrp: mrp.summary, docs })); _log('§LCRP-VERDICT ' + (BREAK === 'off' ? 'FAIL' : 'INCONCLUSIVE') + ' judged=0 the MRP run did not plan the 2 orders CRP is judged on, break=' + (BREAK || 'none')); process.exit(1); }
  check('C0 population: 4 orders, 5 nodes, no assignment yet', s0.nAssign === 0, { docs, assignments: s0.nAssign });
  // ── Backward ──
  const rb = run(53020, { S_Resource_ID: 50000, ScheduleType: 'B' }), b = snap();
  const LB = { o: { 8000: ['2008-08-16 00:00:00', '2008-08-17 00:00:00'], 8001: ['2008-08-16 00:00:00', '2008-08-17 00:00:00'], 80000: ['2027-01-16 23:59:53', '2027-01-18 00:00:00'], 80001: ['2026-05-28 16:29:58', '2027-01-18 00:00:00'] },
    n: { '8000/10': ['2008-08-16 00:00:00', '2008-08-17 00:00:00'], '8001/10': ['2008-08-16 00:00:00', '2008-08-17 00:00:00'], '80000/10': ['2027-01-16 23:59:53', '2027-01-18 00:00:00'], '80001/10': ['2026-05-28 16:29:58', '2026-11-19 23:59:59'], '80001/20': ['2026-11-19 23:59:59', '2027-01-18 00:00:00'] },
    a: { '50006/MO:8000': ['2008-08-16 00:00:00', '2008-08-17 00:00:00', 0], '50006/MO:8001': ['2008-08-16 00:00:00', '2008-08-17 00:00:00', 0], '50006/MO:80000': ['2027-01-16 23:59:53', '2027-01-18 00:00:00', 0], '50009/MO:80001': ['2026-11-19 23:59:59', '2027-01-18 00:00:00', 1200], '50007/MO:80001': ['2026-05-28 16:29:58', '2026-11-19 23:59:59', 3607.5] } };
  const sortK = (x) => { const r = {}; Object.keys(x).sort().forEach((kk) => { r[kk] = x[kk]; }); return r; };
  check('C1 Backward: order + node dates = legacy', rb.ok && same(sortK(b.o), sortK(LB.o)) && same(sortK(b.n), sortK(LB.n)), { orders: b.o, nodes: b.n });
  check('C1b the walk continues from the stored second (node 10 of 80001 starts 16:29:58)', (b.n['80001/10'] || [])[0] === '2026-05-28 16:29:58', { start: (b.n['80001/10'] || [])[0] });
  check('C1c Backward: 5 assignments, dates + hours = legacy', same(sortK(b.a), sortK(LB.a)), { assignments: b.a });
  const mrpFollow = (s) => Object.keys(s.o).every((d) => (s.m[d] || []).length > 0 && (s.m[d] || []).every((x) => x === s.o[d].join(' .. ')));
  check('C1d the orders\' Draft MOP rows carry the order dates', mrpFollow(b), { rows: Object.keys(b.m).map((d) => d + ':' + b.m[d].length), sample: (b.m['80001'] || [])[0] });
  check('C3 result text (Backward)', rb.summary === 'Total Orders: 4 Processed: 4 Skip: 0', { summary: rb.summary });
  // ── D1 load data, on the state Backward left ──
  // the data function is read-only: built here from the two chunk modules over the same model layer (the form that will show it is a later slice)
  const MTOc = (await import('file://' + path.join(ERP, 'plugins', 'libero_mto.mjs'))).create({ docAction: ML }), MRPc = (await import('file://' + path.join(ERP, 'plugins', 'libero_mrp.mjs'))).create({ docAction: ML, libero: { mto: MTOc }, callout: AC });
  const loadOf = (res, a, z) => { const e = k.env(S); e.date = TODAY; e.now = NOW; const trx = new ML.Trx(k.q, e); let rows = null; try { rows = MRPc.resourceLoad(trx, res, a, z); } catch (ex) { _log('    §LCRP-LOAD error ' + (ex && ex.message)); } (trx.log || []).filter((l) => /§LCRP-LOAD/.test(l)).forEach((l) => _log('    ' + l)); return rows; };
  const pk = loadOf(50006, '2008-08-15 00:00:00', '2008-08-18 00:00:00'), mx = loadOf(50007, '2026-05-27 00:00:00', '2026-06-01 00:00:00');
  if (!pk || !mx) check('D1 load data function reachable', false, { reason: 'resourceLoad threw - see §LCRP-LOAD error' });
  else {
    const row = (rows, d) => rows.filter((x) => x.date === d).map((x) => [x.available, Number(x.capacity), Number(x.load), x.nodes])[0];
    check('D1 two orders on one line the same day: load = sum of node wall time, overload seen', same(row(pk, '2008-08-16'), [true, 8, 48, 2]) && same(row(pk, '2008-08-15'), [true, 8, 0, 0]) && pk.length === 3, { rows: pk });
    check('D1b a day the resource type does not work: capacity 0, load 0', same(row(pk, '2008-08-17'), [false, 0, 0, 0]) && same(row(mx, '2026-05-31'), [false, 0, 0, 0]), { sun2008: row(pk, '2008-08-17'), sun2026: row(mx, '2026-05-31') });
    check('D1c a node starting mid-day loads only its part; a full day = 24.00 h against 8.00', same(row(mx, '2026-05-27'), [true, 8, 0, 0]) && same(row(mx, '2026-05-28'), [true, 8, 7.5, 1]) && same(row(mx, '2026-05-29'), [true, 8, 24, 1]) && mx.length === 5, { rows: mx });
  }
  // ── Forward, on the state Backward left ──
  const rf = run(53020, { S_Resource_ID: 50000, ScheduleType: 'F' }), f = snap();
  const LF = { o: { 8000: ['2008-08-16 00:00:00', '2008-08-16 00:00:00'], 8001: ['2008-08-16 00:00:00', '2008-08-16 00:00:00'], 80000: ['2027-01-16 23:59:53', '2027-01-16 23:59:59'], 80001: ['2026-05-28 16:29:58', '2027-01-16 23:59:58'] },
    n: { '8000/10': ['2008-08-16 00:00:00', '2008-08-16 00:00:00'], '8001/10': ['2008-08-16 00:00:00', '2008-08-16 00:00:00'], '80000/10': ['2027-01-16 23:59:53', '2027-01-16 23:59:59'], '80001/10': ['2026-05-28 16:29:58', '2026-11-19 23:59:58'], '80001/20': ['2026-11-19 23:59:58', '2027-01-16 23:59:58'] },
    q: { '50006/MO:8000': 0, '50006/MO:8001': 0, '50006/MO:80000': 0, '50009/MO:80001': 1200, '50007/MO:80001': 3607.5 },
    legacyQ: { '50006/MO:80000': 6000000, '50009/MO:80001': 4320000000000, '50007/MO:80001': 12987000000000 } };
  check('C2 Forward: order + node dates = legacy', rf.ok && same(sortK(f.o), sortK(LF.o)) && same(sortK(f.n), sortK(LF.n)) && mrpFollow(f), { orders: f.o, nodes: f.n });
  check('C2a the 5 assignments are re-used, not doubled', f.nAssign === 5 && Object.keys(LF.n).length === 5 && Object.keys(f.a).every((kk) => same(f.a[kk].slice(0, 2), f.n[kk.replace(/^\d+\/MO:/, '') + '/' + ({ 50009: '20' }[kk.split('/')[0]] || '10')])), { n: f.nAssign });
  const fq = {}; Object.keys(f.a).forEach((kk) => { fq[kk] = f.a[kk][2]; });
  check('C2b Forward assignment hours = the node hours (legacy x1000x60 = LG23, not copied)', same(sortK(fq), sortK(LF.q)), { qty: fq, legacyLG23: LF.legacyQ });
  // ── an unknown type ──
  const before = JSON.stringify(snap()), rx = run(53020, { S_Resource_ID: 50000, ScheduleType: 'X' });
  check('C4 unknown ScheduleType fails, nothing written', !rx.ok && /Unknown scheduling method/.test(String(rx.summary)) && JSON.stringify(snap()) === before, { ok: rx.ok, summary: rx.summary });
  const verdict = judged === 0 ? 'INCONCLUSIVE' : (fails ? 'FAIL' : 'PASS');
  _log('§LCRP-VERDICT ' + verdict + ' judged=' + judged + ' fails=' + fails + ' break=' + (BREAK || 'none'));
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch((e) => { _log('§LCRP-VERDICT INCONCLUSIVE error ' + (e && e.stack || e)); process.exit(2); });
