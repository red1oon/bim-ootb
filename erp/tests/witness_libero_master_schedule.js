#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: GPL-2.0-only
// ⚠ DO NOT REMOVE — W-LIBERO-MS (spec prompts/mfg/LIBERO_MRP_SPEC.md §MASTER-SCHEDULE). READ THE LOG after every run: verdict = §LMS-W-VERDICT.
// THE ISSUE it proves/disproves: after the material plan, does the plan reach the BIM viewer's schedule tables AS IT IS - one dated task per works order and per planned purchase of the
//   plant, the dates the ERP documents' own, nothing recomputed, no model element and no dependency invented - and do the viewer's OWN readers (ScheduleAuthor.activeSchedule,
//   ScheduleRead4D.readTasks) read it back? Fixture = the GWR legacy case's rows (as W-LIBERO-MRP-PLAN); the plan is written by the ported Calculate Material Plan, not by this file.
//   M0 the population is real (the run wrote planned purchases), else INCONCLUSIVE.   M1 one task per document.   M2 every date copied.   M3 the viewer's readers see the same tasks.
//   M4 task_elements stays empty; every link is a recipe line fed by a supply that is there when the order starts.   M6 a purchase task's cost = its requisition line, read back by the
//   viewer reader.   M5 the rate pack's materials = the planned purchases' items at their current vendor's price.
// Breaks (MUST exit 1): LMS_BREAK=drop (one task withheld before the viewer's writer stores it) · LMS_BREAK=off (the bundle not started: nothing planned).
'use strict';
const fs = require('fs'), path = require('path');
if (!global.window) global.window = {}; if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
const ERP = path.join(__dirname, '..'), BREAK = process.env.LMS_BREAK || '';
const _log = console.log, KLOG = []; console.log = function () { KLOG.push(Array.prototype.join.call(arguments, ' ')); };
let judged = 0, fails = 0;
function check(n, ok, info) { judged++; if (!ok) fails++; _log('  §LMS-W ' + n + ' ' + (ok ? 'PASS' : 'FAIL') + ' ' + JSON.stringify(info)); }
const day = (base, n) => new Date(Date.parse(base.slice(0, 10) + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
function FIXTURE(db, TODAY) {   // labelled fixture = the GWR request's fixtureSql (same statements as the legacy case), promise day D = run day + 30
  const D = day(TODAY, 30);
  const mrp = (id, ot, tm, ds, prod, qty, d) => db.run("INSERT INTO pp_mrp (pp_mrp_id, ad_client_id, ad_org_id, isactive, created, createdby, updated, updatedby, value, name, ordertype, typemrp, docstatus, m_product_id, m_warehouse_id, qty, dateordered, datepromised, datestartschedule, datefinishschedule, datesimulation, isavailable) VALUES (?, 11, 50001, 'Y', ?, 100, ?, 100, 'MRP', 'MRP', ?, ?, ?, ?, 50002, ?, ?, ?, ?, ?, ?, 'Y')", [id, TODAY, TODAY, ot, tm, ds, prod, qty, TODAY, d + ' 00:00:00', d + ' 00:00:00', d + ' 00:00:00', TODAY]);
  db.run("UPDATE pp_product_planning SET order_policy='LFL' WHERE pp_product_planning_id=50080"); mrp(9900011, 'SOO', 'D', 'IP', 50005, 30, day(D, 10));
  mrp(9900021, 'SOO', 'D', 'IP', 50012, 300, day(D, 10)); mrp(9900022, 'SOO', 'D', 'IP', 50012, 400, day(D, 12)); mrp(9900023, 'SOO', 'D', 'IP', 50012, 500, day(D, 14)); mrp(9900024, 'SOO', 'D', 'IP', 50012, 250, day(D, 20));
  mrp(9900031, 'SOO', 'D', 'IP', 50015, 10, day(TODAY, -3));
  db.run("UPDATE pp_product_planning SET isactive='N' WHERE m_product_id=138 AND ad_client_id=11"); mrp(9900032, 'SOO', 'D', 'IP', 138, 5, day(D, 10));
  db.run('UPDATE pp_product_planning SET timefence=100 WHERE pp_product_planning_id=50082'); mrp(9900033, 'SOO', 'D', 'IP', 50016, 12, day(D, 10));
  mrp(9900034, 'POO', 'S', 'CO', 50003, 50, day(D, 5)); mrp(9900035, 'SOO', 'D', 'IP', 50003, 40, day(D, 10));
  db.run("UPDATE pp_product_planning SET order_policy='FOQ', order_qty=500 WHERE pp_product_planning_id=50093"); mrp(9900041, 'SOO', 'D', 'IP', 50009, 700, day(D, 10));
}
(async function main() {
  const CANDS = [process.env.SQLJS_DIR, path.join(ERP, '..', 'tests', 'node_modules', 'sql.js'), path.join(ERP, '..', 'node_modules', 'sql.js'), path.join(process.env.HOME || '', 'bim-ootb', 'tests', 'node_modules', 'sql.js'), path.join(process.env.HOME || '', 'bim-ootb', 'node_modules', 'sql.js')].filter(Boolean);
  const SQLJS = CANDS.find((c) => fs.existsSync(c)) || 'sql.js', SQL = await require(SQLJS)();
  const db = new SQL.Database(new Uint8Array(fs.readFileSync(path.join(ERP, 'ad_seed.db'))));
  ['ad_seed.db.sql', 'mfg.sql'].forEach((pf) => fs.readFileSync(path.join(ERP, 'patches', pf), 'utf8').split(/;\s*\n/).forEach((st) => { st = st.replace(/^\s*--[^\n]*\n?/gm, '').trim(); if (st) try { db.run(st); } catch (e) { /* as the builder */ } }));
  const TODAY = '2026-12-19 00:00:00', NOW = '2026-12-19 09:00:00', D = '2027-01-18 00:00:00';
  // labelled fixture = GW1's ONE demand row (as the C_OrderLine hook writes an SOO row) + the 2Pack's two class names (a headless host applies no Pack In; = what Pack In writes on legacy)
  FIXTURE(db, TODAY);
  db.run("UPDATE ad_process SET classname='org.libero.process.MRP' WHERE ad_process_id=53016"); db.run("UPDATE ad_process SET classname='org.libero.process.CRP' WHERE ad_process_id=53020");
  const K = require(path.join(ERP, 'ws_kernel.js')), k = K.build(db), ML = k.ML, AP = require(path.join(ERP, 'ad_process.js')), AC = require(path.join(ERP, 'ad_callout.js'));
  ['support', 'support_stock', 'views', 'currency', 'uom', 'pricing', 'tax', 'sqlfn'].forEach((m) => require(path.join(ERP, 'callouts', m + '.js')));
  AC.RUNTIME.registerSqlFunctions((n, fn) => db.create_function(n, fn));
  const PR = require(path.join(ERP, 'plugin_registry.js')), MV = require(path.join(ERP, 'ad_modelval.js')), DP = require(path.join(ERP, 'doc_poster.js')), FSM = require(path.join(ERP, 'ad_docfsm.js'));
  globalThis.ModelLayer = ML; ['ModelTrade:model_trade', 'ModelCost:model_cost', 'ModelAsi:model_asi', 'ModelMaster:model_master'].forEach((x) => { const [g, m] = x.split(':'); globalThis[g] = require(path.join(ERP, m + '.js')); });
  const host = { engineVersion: '1.0.0', db: { query: k.q, run: (sql, p) => db.run(sql, p || []) }, ops: { append: () => 0 }, modelval: MV, callout: AC, process: AP, postTokens: {}, docAction: ML, docClass: DP, docFsm: FSM, import: (u) => import(u) };
  const reg = PR.create(host); await reg.installBundle('file://' + path.join(ERP, 'plugins', 'libero_manufacturing.mjs'));
  if (BREAK !== 'off') { await reg.startBundle('org.idempiere.mfg'); await reg.need({ table: 'pp_order' }); }
  _log('§LMS-W-LOAD seed + patches + bundle ' + (BREAK === 'off' ? 'NOT started' : 'started') + ', break=' + (BREAK || 'none'));
  const S = { clientId: 11, orgId: 50001, userId: 100, roleId: 102, warehouseId: 50002, actor: 'witness:libero-master-schedule' };
  function run(proc, params) {
    const e = k.env(S); e.date = TODAY; e.now = NOW; const trx = new ML.Trx(k.q, e); let r;
    try { r = AP.runInTrx(trx, proc, { tableId: 0, recordId: 0, params }); } catch (ex) { r = { ok: false, summary: ex && ex.message }; }
    const ops = r && r.ok ? trx.groupOps() : []; if (ops.length) k.commit(S, ops, { ws: 'libero-master-schedule' });
    (trx.log || []).filter((l) => /§LMRP-RUN|§LMRP-NOTE/.test(l)).forEach((l) => _log('    ' + String(l).slice(0, 200)));
    _log('§LMS-W-PROCESS ' + proc + ' ' + JSON.stringify(params) + ' ok=' + !!(r && r.ok) + ' ops=' + ops.length + ' summary=' + JSON.stringify(r && (r.summary || r.error)).slice(0, 200));
    return { ok: !!(r && r.ok), summary: r && (r.summary || r.error), ops: ops.length };
  }
  const reqs = () => k.q('SELECT l.m_product_id AS p, l.qty, l.priceactual AS price, r.daterequired AS d, r.docstatus AS s FROM m_requisition r JOIN m_requisitionline l ON l.m_requisition_id=r.m_requisition_id WHERE r.ad_client_id=11 AND r.ad_org_id=50001')
    .map((r) => [Number(r.p), Number(r.qty), String(r.d).slice(0, 10), Number(r.price), r.s].join(' ')).sort();
  const notes = () => k.q("SELECT m.value AS code, n.record_id AS rec, n.ad_user_id AS u, n.reference AS ref FROM ad_note n JOIN ad_message m ON m.ad_message_id=n.ad_message_id WHERE n.ad_table_id=(SELECT ad_table_id FROM ad_table WHERE tablename='PP_MRP') AND n.ad_client_id=11 AND n.ad_org_id=50001")
    .map((n) => n.code + ' ' + (Number(n.rec) || 0) + ' ' + String(n.ref).split(' ')[0] + (n.u == null ? ' nouser' : '')).sort();
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y), P = { DeleteMRP: 'Y', AD_Org_ID: 50001, S_Resource_ID: 50000, M_Warehouse_ID: 50002 };
  const r1 = run(53016, P), nBuy = Number(k.one("SELECT count(*) AS n FROM pp_mrp WHERE ad_client_id=11 AND s_resource_id=50000 AND ordertype='POR' AND typemrp='S' AND m_requisition_id IS NOT NULL").n);
  if (!r1.ok || nBuy === 0) { _log('  §LMS-W M0 population FAIL ' + JSON.stringify({ ok: r1.ok, summary: r1.summary, plannedPurchases: nBuy })); _log('§LMS-W-VERDICT ' + (BREAK === 'off' ? 'FAIL' : 'INCONCLUSIVE') + ' judged=0 nothing was planned, break=' + (BREAK || 'none')); process.exit(1); }
  check('M0 population: the material plan wrote planned purchases', true, { plannedPurchases: nBuy, summary: String(r1.summary).replace(/<br>/g, ' | ') });
  const MRPc = (await import('file://' + path.join(ERP, 'plugins', 'libero_mrp.mjs'))).create({ docAction: ML, libero: { mto: (await import('file://' + path.join(ERP, 'plugins', 'libero_mto.mjs'))).create({ docAction: ML }) }, callout: AC });
  const e = k.env(S), trx = new ML.Trx(k.q, e), MS = MRPc.masterSchedule(trx, 50000), RP = MRPc.ratesPack(trx, 50000);
  (trx.log || []).filter((l) => /§LMS/.test(l)).forEach((l) => _log('    ' + String(l).slice(0, 220)));
  const d10 = (v) => (v == null ? null : String(v).slice(0, 10)), want = {};
  const sDay = (v) => { if (v == null) return null; const t = Date.parse(String(v).slice(0, 19).replace(' ', 'T') + 'Z'), nx = Math.ceil(t / 86400000) * 86400000; return nx !== t && nx - t <= 60000 ? new Date(nx).toISOString().slice(0, 10) : d10(v); };   // a start in the last minute of a day = the next day (spec)
  k.q("SELECT documentno AS no, datestartschedule AS ds, datefinishschedule AS df FROM pp_order WHERE ad_client_id=11 AND s_resource_id=50000 AND docstatus NOT IN ('VO','CL')").forEach((o) => { want['MO:' + o.no] = [sDay(o.ds), d10(o.df)]; });
  k.q("SELECT r.documentno AS no, m.datestartschedule AS ds, m.datefinishschedule AS df FROM pp_mrp m JOIN m_requisition r ON r.m_requisition_id=m.m_requisition_id WHERE m.ad_client_id=11 AND m.s_resource_id=50000 AND m.ordertype='POR' AND m.typemrp='S'").forEach((b) => { want['PR:' + b.no] = [sDay(b.ds), d10(b.df)]; });
  const ids = Object.keys(want), leaves = MS.tasks.filter((t) => !t.isSummary), dated = ids.filter((id) => want[id][0] && want[id][1]);
  const VW = path.join(ERP, '..', 'viewer'), FS4 = require(path.join(VW, 'foreign_schedule.js')), SA4 = require(path.join(VW, 'schedule_author.js')), RD4 = require(path.join(VW, 'schedule_read_4d.js'));
  if (BREAK === 'drop') MS.tasks.splice(MS.tasks.findIndex((t) => !t.isSummary && t.scheduleStart), 1);
  const db4 = new SQL.Database(); FS4.adoptIntoDb(db4, MS);
  const active = SA4.activeSchedule(db4), read = RD4.readTasks(db4, { scheduleAuthor: SA4, rules: {}, laborRates: {}, equipmentAllocation: {}, equipmentRates: {}, hierarchy: {} }) || [];
  const cnt = (t) => Number(db4.exec('SELECT count(*) FROM ' + t)[0].values[0][0]), got = {}; read.forEach((t) => { got[t.taskId] = [t.startDate, t.finishDate]; });
  check('M1 one task per works order and per planned purchase of the plant', leaves.length === ids.length && ids.length >= nBuy && leaves.every((t) => t.id in want), { documents: ids.length, tasks: leaves.length, purchases: nBuy });
  const off = leaves.filter((t) => !want[t.id] || t.scheduleStart !== want[t.id][0] || t.scheduleFinish !== want[t.id][1]);
  check('M2 every date is the ERP document own date', off.length === 0, { copied: leaves.length - off.length, of: leaves.length, firstOff: off[0] ? [off[0].id, off[0].scheduleStart, want[off[0].id]] : null });
  const badRead = dated.filter((id) => !got[id] || got[id][0] !== want[id][0] || got[id][1] !== want[id][1]);
  check('M3 the viewer readers see the same dated tasks', !!active && active.id === MS.schedules[0].id && read.length === dated.length && badRead.length === 0, { active: active && [active.id, active.taskCount], read: read.length, dated: dated.length, missing: badRead.slice(0, 2) });
  const bomPairs = new Set(k.q("SELECT o.documentno AS no, b.m_product_id AS c FROM pp_order_bomline b JOIN pp_order o ON o.pp_order_id=b.pp_order_id WHERE o.ad_client_id=11").map((x) => 'MO:' + x.no + '|' + x.c));
  const prodOfTask = {}; k.q("SELECT documentno AS no, m_product_id AS p FROM pp_order WHERE ad_client_id=11").forEach((o) => { prodOfTask['MO:' + o.no] = o.p; });
  k.q("SELECT r.documentno AS no, m.m_product_id AS p FROM pp_mrp m JOIN m_requisition r ON r.m_requisition_id=m.m_requisition_id WHERE m.ad_client_id=11 AND m.ordertype='POR'").forEach((b) => { prodOfTask['PR:' + b.no] = b.p; });
  const badLink = MS.taskSequences.filter((q) => !bomPairs.has(q.succId + '|' + prodOfTask[q.predId]) || q.type !== 'FS');
  check('M4 no model element; every link is a recipe line of the order it feeds', cnt('task_elements') === 0 && cnt('task_sequences') === MS.taskSequences.length && badLink.length === 0, { elements: cnt('task_elements'), links: MS.taskSequences.length, notARecipeLine: badLink.length, unfedLines: MS._meta.unfedLines });
  const lineCost = {}; k.q("SELECT r.documentno AS no, l.qty AS q, l.priceactual AS pr FROM m_requisition r JOIN m_requisitionline l ON l.m_requisition_id=r.m_requisition_id WHERE r.ad_client_id=11 AND r.ad_org_id=50001").forEach((x) => { lineCost['PR:' + x.no] = Math.round(Number(x.q) * Number(x.pr) * 100) / 100; });
  const buyC = MS.taskCosts.filter((c) => c.source === 'purchase'), readC = {}; read.forEach((t) => { readC[t.taskId] = t.planCost; });
  check('M6 a purchase task cost = its requisition line, and the viewer reader returns it', buyC.length === nBuy && buyC.every((c) => Math.abs(c.cost - lineCost[c.taskId]) < 0.006 && (BREAK === 'drop' || Math.abs(readC[c.taskId] - c.cost) < 0.006)), { purchases: buyC.map((c) => [c.taskId, c.qty, c.uom, c.cost, c.currency]) });
  const po = k.q("SELECT p.value AS v, po.pricepo AS pr FROM m_product p JOIN m_product_po po ON po.m_product_id=p.m_product_id AND po.iscurrentvendor='Y' AND po.isactive='Y' WHERE p.m_product_id IN (SELECT m_product_id FROM pp_mrp WHERE ad_client_id=11 AND s_resource_id=50000 AND ordertype='POR' AND typemrp='S')");
  const mk = Object.keys(RP.materials).sort();
  check('M5 rate pack materials = the planned purchases items at the current vendor price', mk.length > 0 && same(mk, [...new Set(po.map((x) => x.v))].sort()) && po.every((x) => RP.materials[x.v] && Number(RP.materials[x.v].rate) === Number(x.pr)), { materials: mk.map((v) => [v, RP.materials[v].rate]), currency: RP.meta.currency });
  const verdict = judged === 0 ? 'INCONCLUSIVE' : (fails ? 'FAIL' : 'PASS');
  _log('§LMS-W-VERDICT ' + verdict + ' judged=' + judged + ' fails=' + fails + ' break=' + (BREAK || 'none'));
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch((e) => { _log('§LMS-W-VERDICT INCONCLUSIVE error ' + (e && e.stack || e)); process.exit(2); });
