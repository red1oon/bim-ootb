#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: GPL-2.0-only
// ⚠ DO NOT REMOVE — W-LIBERO-MRP-LT (spec prompts/mfg/LIBERO_MRP_SPEC.md §LG25). READ THE LOG after every run: verdict = §LMRPL-VERDICT.
// THE ISSUE it proves/disproves: does the material plan time-phase a multi-level product the way MRP is meant to - a planned order STARTS its lead time before it is due, and its
//   components are required on that start day - where upstream Libero leaves both undone (planned order start = finish = due; components due on the parent's promise day; measured on
//   legacy, bim-compiler prompts/FILM_CIVILWORKS_ERP_LIBERO.md §12.8 LG25)? Hand values (GW1's demand: 10 Fertilizer#70 due Monday 2027-01-18, run day 2026-12-19):
//   T1 typed lead time: Fertilizer#70 (planned 100) has DeliveryTime_Promised 1 day -> its order is due 2027-01-18 and STARTS 2027-01-17.
//   T2 components follow the START, and an item with no typed lead time takes its ROUTING's: Fertilizer (7,070.71 -> 7,200 by minimum and pack) is due 2027-01-17. Its routing for 7,200:
//      mixing (15 setup + 15 waiting) x 15 batches of 500 + 30 x 7,200 = 216,450 min, inspection 10 x 7,200 = 72,000 min = 288,450 min = 200 days 7 h 30 on work centres that run
//      24 h Monday-Saturday. The due moment is Sunday the 17th 00:00; the scheduler (CRP.scheduleBackward, the one Capacity Plan uses - measured on legacy, case GWC) moves a
//      non-working due day to the working day before AT THE SAME CLOCK TIME, so Saturday the 16th 00:00 gives nothing and the work runs back from Friday the 15th: 200 working days
//      and 7 h 30 reach Wednesday 2026-05-27 16:30 = 234.3 days of wall time, whole days up = 235 -> start 2026-05-27. (The same rule made legacy's Capacity Plan lose no day from
//      Monday the 18th 00:00: there the walk reaches Sunday at 23:59:59, hence Saturday in full, start 2026-05-28 16:29:58.) The plan and the capacity plan agree on the start day.
//   T3 the level below: Nitrogen / Phosphorus / Potassium are required 2026-05-27 minus the vendor's 30 / 20 / 30 days = 2026-04-27 / 2026-05-07 / 2026-04-27.
//   T4 the stored PP_MRP rows of an order's BOM lines keep the dates legacy writes (promise = the order's promise): only the PLAN reads the start.
//   T5 quantities are untouched by the dating: orders 100 and 7,200, requisitions 10,000 / 10,000 / 1,300.
//   T6 the plan now SAYS the promise cannot be met: the materials were needed 7 months before the run day -> a Past Due notice (MRP-150) on each of the 4 component demands of the
//      Fertilizer order. Upstream's dating shows none (everything "due" on the promise day).
// Breaks (MUST exit 1): LMRP_BREAK=lg25 (upstream's dating: every date = 2027-01-18 and its offsets) · LMRP_BREAK=off (the bundle not started).
'use strict';
const fs = require('fs'), path = require('path');
if (!global.window) global.window = {}; if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
const ERP = path.join(__dirname, '..'), BREAK = process.env.LMRP_BREAK || '';
const _log = console.log, KLOG = []; console.log = function () { KLOG.push(Array.prototype.join.call(arguments, ' ')); };
let judged = 0, fails = 0;
function check(n, ok, info) { judged++; if (!ok) fails++; _log('  §LMRPL ' + n + ' ' + (ok ? 'PASS' : 'FAIL') + ' ' + JSON.stringify(info)); }
(async function main() {
  const CANDS = [process.env.SQLJS_DIR, path.join(ERP, '..', 'tests', 'node_modules', 'sql.js'), path.join(ERP, '..', 'node_modules', 'sql.js'), path.join(process.env.HOME || '', 'bim-ootb', 'tests', 'node_modules', 'sql.js'), path.join(process.env.HOME || '', 'bim-ootb', 'node_modules', 'sql.js')].filter(Boolean);
  const SQLJS = CANDS.find((c) => fs.existsSync(c)) || 'sql.js', SQL = await require(SQLJS)();
  const db = new SQL.Database(new Uint8Array(fs.readFileSync(path.join(ERP, 'ad_seed.db'))));
  ['ad_seed.db.sql', 'mfg.sql'].forEach((pf) => fs.readFileSync(path.join(ERP, 'patches', pf), 'utf8').split(/;\s*\n/).forEach((st) => { st = st.replace(/^\s*--[^\n]*\n?/gm, '').trim(); if (st) try { db.run(st); } catch (e) { /* as the builder */ } }));
  require(path.join(ERP, 'ad_mfg_routing_overlay.js')).ensure(db);   // the boot overlay the page applies after the patches: GardenWorld's routings 50015, 50016, 50018 (outside the hashed base)
  const TODAY = '2026-12-19 00:00:00', NOW = '2026-12-19 09:00:00', D = '2027-01-18 00:00:00';
  // labelled fixture = GW1's ONE demand row (as the C_OrderLine hook writes an SOO row) + the 2Pack's two class names (a headless host applies no Pack In; = what Pack In writes on legacy)
  db.run("INSERT INTO pp_mrp (pp_mrp_id, ad_client_id, ad_org_id, isactive, created, createdby, updated, updatedby, value, name, ordertype, typemrp, docstatus, m_product_id, m_warehouse_id, qty, dateordered, datepromised, datestartschedule, datefinishschedule, datesimulation, isavailable) VALUES (9900001, 11, 50001, 'Y', ?, 100, ?, 100, 'MRP', 'MRP', 'SOO', 'D', 'IP', 50007, 50002, 10, ?, ?, ?, ?, ?, 'Y')", [TODAY, TODAY, TODAY, D, D, D, TODAY]);
  db.run('UPDATE pp_product_planning SET deliverytime_promised=0 WHERE pp_product_planning_id=50091');   // labelled: Fertilizer planned by its ROUTING's duration (no lead time typed); Fertilizer#70 keeps its typed 1 day
  db.run("UPDATE ad_process SET classname='org.libero.process.MRP' WHERE ad_process_id=53016"); db.run("UPDATE ad_process SET classname='org.libero.process.CRP' WHERE ad_process_id=53020");
  const K = require(path.join(ERP, 'ws_kernel.js')), k = K.build(db), ML = k.ML, AP = require(path.join(ERP, 'ad_process.js')), AC = require(path.join(ERP, 'ad_callout.js'));
  ['support', 'support_stock', 'views', 'currency', 'uom', 'pricing', 'tax', 'sqlfn'].forEach((m) => require(path.join(ERP, 'callouts', m + '.js')));
  AC.RUNTIME.registerSqlFunctions((n, fn) => db.create_function(n, fn));
  const PR = require(path.join(ERP, 'plugin_registry.js')), MV = require(path.join(ERP, 'ad_modelval.js')), DP = require(path.join(ERP, 'doc_poster.js')), FSM = require(path.join(ERP, 'ad_docfsm.js'));
  globalThis.ModelLayer = ML; ['ModelTrade:model_trade', 'ModelCost:model_cost', 'ModelAsi:model_asi', 'ModelMaster:model_master'].forEach((x) => { const [g, m] = x.split(':'); globalThis[g] = require(path.join(ERP, m + '.js')); });
  const host = { engineVersion: '1.0.0', db: { query: k.q, run: (sql, p) => db.run(sql, p || []) }, ops: { append: () => 0 }, modelval: MV, callout: AC, process: AP, postTokens: {}, docAction: ML, docClass: DP, docFsm: FSM, import: (u) => import(u) };
  const reg = PR.create(host); await reg.installBundle('file://' + path.join(ERP, 'plugins', 'libero_manufacturing.mjs'));
  if (BREAK !== 'off') { await reg.startBundle('org.idempiere.mfg'); await reg.need({ table: 'pp_order' }); }
  if (BREAK === 'lg25') (await import('file://' + path.join(ERP, 'plugins', 'libero_mrp.mjs'))).SOURCE.lg25 = false;
  _log('§LMRPL-LOAD seed + patches + bundle ' + (BREAK === 'off' ? 'NOT started' : 'started') + ', break=' + (BREAK || 'none'));
  const S = { clientId: 11, orgId: 50001, userId: 100, roleId: 102, warehouseId: 50002, actor: 'witness:libero-mrp-leadtime' };
  function run(proc, params) {
    const e = k.env(S); e.date = TODAY; e.now = NOW; const trx = new ML.Trx(k.q, e); let r;
    try { r = AP.runInTrx(trx, proc, { tableId: 0, recordId: 0, params }); } catch (ex) { r = { ok: false, summary: ex && ex.message }; }
    const ops = r && r.ok ? trx.groupOps() : []; if (ops.length) k.commit(S, ops, { ws: 'libero-mrp-lt' });
    (trx.log || []).filter((l) => /§LMRP-RUN|§LMRP-LEAD/.test(l)).forEach((l) => _log('    ' + String(l).slice(0, 200)));
    _log('§LMRPL-PROCESS ' + proc + ' ' + JSON.stringify(params) + ' ok=' + !!(r && r.ok) + ' ops=' + ops.length + ' summary=' + JSON.stringify(r && (r.summary || r.error)).slice(0, 200));
    return { ok: !!(r && r.ok), summary: r && (r.summary || r.error), ops: ops.length };
  }
  const d10 = (v) => (v == null ? null : String(v).slice(0, 10)), same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  const r = run(53016, { DeleteMRP: 'Y', AD_Org_ID: 50001, S_Resource_ID: 50000, M_Warehouse_ID: 50002 });
  const mo = {}; k.q('SELECT * FROM pp_order WHERE ad_client_id=11 AND ad_org_id=50001').forEach((o) => { mo[o.m_product_id] = { id: o.pp_order_id, qty: Number(o.qtyordered), due: d10(o.datepromised), start: d10(o.datestartschedule), finish: d10(o.datefinishschedule), st: o.docstatus }; });
  const rq = {}; k.q('SELECT l.m_product_id AS p, l.qty, r.daterequired AS d FROM m_requisition r JOIN m_requisitionline l ON l.m_requisition_id=r.m_requisition_id WHERE r.ad_client_id=11 AND r.ad_org_id=50001').forEach((x) => { rq[x.p] = [Number(x.qty), d10(x.d)]; });
  if (!r.ok || !mo[50007] || !mo[50008]) { _log('  §LMRPL T0 population FAIL ' + JSON.stringify({ ok: r.ok, summary: r.summary, orders: Object.keys(mo) })); _log('§LMRPL-VERDICT ' + (BREAK === 'off' ? 'FAIL' : 'INCONCLUSIVE') + ' judged=0 the plan made no order to judge, break=' + (BREAK || 'none')); process.exit(1); }
  check('T1 a planned order starts its typed lead time (1 day) before it is due', same([mo[50007].due, mo[50007].start, mo[50007].finish], ['2027-01-18', '2027-01-17', '2027-01-18']), mo[50007]);
  check('T2 the component is due the day its parent STARTS; with no typed lead time it starts its routing duration earlier, over the working week (235 days)', same([mo[50008].due, mo[50008].start, mo[50008].finish], ['2027-01-17', '2026-05-27', '2027-01-17']), mo[50008]);
  check('T3 purchased components are required on the made order\'s start minus the vendor lead time', same([rq[50009], rq[50010], rq[50012]].map((x) => x && x[1]), ['2026-04-27', '2026-05-07', '2026-04-27']), rq);
  const lines = k.q('SELECT m.m_product_id AS p, m.datepromised AS dp, m.datestartschedule AS ds FROM pp_mrp m WHERE m.pp_order_id=? AND m.pp_order_bomline_id IS NOT NULL', [mo[50007].id]).map((m) => [d10(m.dp), d10(m.ds)]);
  check('T4 the stored BOM-line MRP rows keep legacy\'s dates (promise = the order\'s promise, start = the order\'s start)', lines.length === 2 && lines.every((x) => same(x, ['2027-01-18', '2027-01-17'])), lines);
  check('T5 quantities do not move with the dates', mo[50007].qty === 100 && mo[50008].qty === 7200 && same([rq[50009], rq[50010], rq[50012]].map((x) => x && x[0]), [10000, 10000, 1300]), { orders: [mo[50007].qty, mo[50008].qty], reqs: rq });
  const pd = k.q("SELECT n.reference AS ref FROM ad_note n JOIN ad_message m ON m.ad_message_id=n.ad_message_id WHERE m.value='MRP-150' AND n.ad_client_id=11 AND n.ad_org_id=50001").map((n) => String(n.ref).split(' ')[0]).sort();
  check('T6 Past Due (MRP-150) on the 4 component demands that were needed before the run day', same(pd, ['Nitrogen', 'Phosphorus', 'Potassium', 'Water']), pd);
  const verdict = judged === 0 ? 'INCONCLUSIVE' : (fails ? 'FAIL' : 'PASS');
  _log('§LMRPL-VERDICT ' + verdict + ' judged=' + judged + ' fails=' + fails + ' break=' + (BREAK || 'none'));
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch((e) => { _log('§LMRPL-VERDICT INCONCLUSIVE error ' + (e && e.stack || e)); process.exit(2); });
