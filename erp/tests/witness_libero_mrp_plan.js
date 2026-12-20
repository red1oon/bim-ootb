#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: GPL-2.0-only
// ⚠ DO NOT REMOVE — W-LIBERO-MRP-PLAN (spec prompts/mfg/LIBERO_MRP_SPEC.md §MRP legacy case GWR; claims R1 R2 R4 R5 + FOQ). READ THE LOG after every run: verdict = §LMRPP-VERDICT.
// THE ISSUES it proves/disproves. Every expected value was MEASURED on legacy iDempiere 13 + Libero (pilot 2026-12-19, bim-compiler scripts/film_cw/sequel/legacy/mrp_gwr_legacy.json):
//   R0 the population is real: 11 demand/supply fixture rows in scope before the run, and the run wrote requisitions (else INCONCLUSIVE).
//   R1 Lot-for-Lot: BackSupport demand 30, vendor lead 20 days, Order_Min 60 -> ONE requisition of 60 required on demand - 20 days, note MRP-080. Exposes netting + lead time + minimum.
//   R2 Period Order Quantity (5 days): Potassium demands 300 + 400 + 500 inside one period -> ONE requisition 1200 (pack 100); a fourth, six days later, 250 -> a second of 1000 (minimum).
//      Exposes the period window. LMRP_BREAK=lfl (POQ planned demand by demand) MUST go red.
//   R4 notices: a demand dated 3 days ago -> MRP-150 and its requisition still made; planning switched off -> MRP-120 (record 0, no user) and nothing planned; inside the time fence ->
//      MRP-100 and the requisition still made; a released purchase order due before the demand -> MRP-030 on the supply row and NO requisition.
//   FOQ Fixed Order Quantity (Nitrogen, Order_Qty 500, demand 700): legacy plans NOTHING and says nothing (runMRP never accumulates an FOQ demand - Libero gap LG24). The kernel equals
//      legacy here today (no silent invention of an accumulation rule); the claim pins the measured behaviour so a change is seen.
//   R5 the run again with DeleteMRP=Y -> the same 5 requisitions and 6 notes, not doubled; again with DeleteMRP=N -> 11 requisitions: every plan repeated (supply was consumed, IsAvailable
//      stays N) AND UltraGlue now gets a requisition of 40 at price 0 (its purchase order was consumed by the earlier run). Legacy behaviour, asserted as measured.
// Breaks (MUST exit 1): LMRP_BREAK=lfl · LMRP_BREAK=off (the bundle not started) · LMRP_BREAK=nodefault (LG27: the parameter default withheld, as legacy's menu run).
'use strict';
const fs = require('fs'), path = require('path');
if (!global.window) global.window = {}; if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
const ERP = path.join(__dirname, '..'), BREAK = process.env.LMRP_BREAK || '';
const _log = console.log, KLOG = []; console.log = function () { KLOG.push(Array.prototype.join.call(arguments, ' ')); };
let judged = 0, fails = 0;
function check(n, ok, info) { judged++; if (!ok) fails++; _log('  §LMRPP ' + n + ' ' + (ok ? 'PASS' : 'FAIL') + ' ' + JSON.stringify(info)); }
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
  if (BREAK === 'lfl') (await import('file://' + path.join(ERP, 'plugins', 'libero_mrp.mjs'))).SOURCE.poq = false;
  _log('§LMRPP-LOAD seed + patches + bundle ' + (BREAK === 'off' ? 'NOT started' : 'started') + ', break=' + (BREAK || 'none'));
  const S = { clientId: 11, orgId: 50001, userId: 100, roleId: 102, warehouseId: 50002, actor: 'witness:libero-mrp-plan' };
  function run(proc, params) {
    const e = k.env(S); e.date = TODAY; e.now = NOW; const trx = new ML.Trx(k.q, e); let r;
    try { r = AP.runInTrx(trx, proc, { tableId: 0, recordId: 0, params }); } catch (ex) { r = { ok: false, summary: ex && ex.message }; }
    const ops = r && r.ok ? trx.groupOps() : []; if (ops.length) k.commit(S, ops, { ws: 'libero-mrp-plan' });
    (trx.log || []).filter((l) => /§LMRP-RUN|§LMRP-NOTE/.test(l)).forEach((l) => _log('    ' + String(l).slice(0, 200)));
    _log('§LMRPP-PROCESS ' + proc + ' ' + JSON.stringify(params) + ' ok=' + !!(r && r.ok) + ' ops=' + ops.length + ' summary=' + JSON.stringify(r && (r.summary || r.error)).slice(0, 200));
    return { ok: !!(r && r.ok), summary: r && (r.summary || r.error), ops: ops.length };
  }
  const reqs = () => k.q('SELECT l.m_product_id AS p, l.qty, l.priceactual AS price, r.daterequired AS d, r.docstatus AS s FROM m_requisition r JOIN m_requisitionline l ON l.m_requisition_id=r.m_requisition_id WHERE r.ad_client_id=11 AND r.ad_org_id=50001')
    .map((r) => [Number(r.p), Number(r.qty), String(r.d).slice(0, 10), Number(r.price), r.s].join(' ')).sort();
  const notes = () => k.q("SELECT m.value AS code, n.record_id AS rec, n.ad_user_id AS u, n.reference AS ref FROM ad_note n JOIN ad_message m ON m.ad_message_id=n.ad_message_id WHERE n.ad_table_id=(SELECT ad_table_id FROM ad_table WHERE tablename='PP_MRP') AND n.ad_client_id=11 AND n.ad_org_id=50001")
    .map((n) => n.code + ' ' + (Number(n.rec) || 0) + ' ' + String(n.ref).split(' ')[0] + (n.u == null ? ' nouser' : '')).sort();
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y), P = { DeleteMRP: 'Y', AD_Org_ID: 50001, S_Resource_ID: 50000, M_Warehouse_ID: 50002 };
  const nFix = Number(k.one('SELECT count(*) AS n FROM pp_mrp WHERE pp_mrp_id BETWEEN 9900011 AND 9900041').n);
  const r1 = run(53016, P), q1 = reqs(), n1 = notes();
  if (nFix !== 11 || !r1.ok || q1.length === 0) { _log('  §LMRPP R0 population FAIL ' + JSON.stringify({ fixtureRows: nFix, ok: r1.ok, summary: r1.summary, requisitions: q1.length })); _log('§LMRPP-VERDICT ' + (BREAK === 'off' ? 'FAIL' : 'INCONCLUSIVE') + ' judged=0 the run planned nothing, break=' + (BREAK || 'none')); process.exit(1); }
  check('R0 population: 11 fixture rows, a run that wrote requisitions', true, { fixtureRows: nFix, requisitions: q1.length, summary: String(r1.summary).replace(/<br>/g, ' | ') });
  const of = (rows, p) => rows.filter((x) => x.indexOf(p + ' ') === 0), has = (rows, x) => rows.indexOf(x) >= 0;
  check('R1 LFL: one requisition 60 required demand - 20 days, MRP-080', same(of(q1, 50005), ['50005 60 2027-01-08 1.8 DR']) && has(n1, 'MRP-080 9900011 BackSupport'), { reqs: of(q1, 50005) });
  check('R2 POQ 5 days: 300+400+500 -> ONE of 1200; the fourth -> a second of 1000 (minimum), MRP-080', same(of(q1, 50012), ['50012 1000 2027-01-08 1.2 DR', '50012 1200 2026-12-29 1.2 DR']) && has(n1, 'MRP-080 9900024 Potassium'), { reqs: of(q1, 50012) });
  check('R4a past-due demand: MRP-150, requisition still made (required 15 days before the past demand)', has(n1, 'MRP-150 9900031 FrontLeg') && same(of(q1, 50015), ['50015 10 2026-12-01 0.64 DR']), { reqs: of(q1, 50015) });
  check('R4b no planning data: MRP-120 on record 0 with no user, nothing planned', has(n1, 'MRP-120 0 Hoe nouser') && of(q1, 138).length === 0, { notes: n1.filter((x) => /Hoe/.test(x)) });
  check('R4c inside the time fence: MRP-100, requisition still made', has(n1, 'MRP-100 9900033 BackLeg') && same(of(q1, 50016), ['50016 12 2027-01-08 0.9 DR']), { reqs: of(q1, 50016) });
  check('R4d a released PO due before the demand: MRP-030 on the supply row, no requisition', has(n1, 'MRP-030 9900034 UltraGlue') && of(q1, 50003).length === 0, { reqs: of(q1, 50003) });
  check('FOQ (LG24): legacy plans nothing and writes no note for a Fixed Order Quantity demand - kernel = legacy today', of(q1, 50009).length === 0 && !n1.some((x) => /Nitrogen/.test(x)), { reqs: of(q1, 50009), notes: n1.filter((x) => /Nitrogen/.test(x)) });
  check('R-all the whole first plan = legacy: 5 requisitions, 6 notes, result text', q1.length === 5 && n1.length === 6 && /Created MO=0, DO=0, MR=5, Notice=6 for Plant Fertilizer Plant/.test(String(r1.summary)), { reqs: q1.length, notes: n1 });
  const r2 = run(53016, P), q2 = reqs(), n2 = notes();
  check('R5a DeleteMRP=Y again: the same documents and notes, not doubled', r2.ok && same(q2, q1) && same(n2.map((x) => x.replace(/ \d+ /, ' ')), n1.map((x) => x.replace(/ \d+ /, ' '))), { reqs: q2.length, notes: n2.length });
  const r3 = run(53016, Object.assign({}, P, { DeleteMRP: 'N' })), q3 = reqs(), n3 = notes();
  check('R5b DeleteMRP=N again: every plan repeated + UltraGlue 40 at price 0 (its PO was consumed): 11 requisitions, 11 notes', r3.ok && q3.length === 11 && n3.length === 11 && same(of(q3, 50003), ['50003 40 2027-01-28 0 DR']) && of(q3, 50012).length === 4 && /MR=6, Notice=5/.test(String(r3.summary)), { reqs: q3.length, notes: n3.length, ultraGlue: of(q3, 50003), summary: String(r3.summary).split('<br>')[1] });
  // LG27 (kernel-is-pristine; THE ISSUE: from the MENU legacy cannot set DeleteMRP - its dictionary has no such parameter - so released supply is never netted, R5b above). The kernel's
  //   dictionary carries the parameter, default Yes; a run with ONLY what the parameter panel sends by default (the dictionary defaults) nets the released purchase order (R4d) again
  //   and returns the first plan, not a doubled one. LMRP_BREAK=nodefault (the default withheld) MUST leave the plan doubled.
  const lg = k.q("SELECT columnname AS c, defaultvalue AS d, ad_reference_id AS r, ismandatory AS m FROM ad_process_para WHERE ad_process_id=53016 AND isactive='Y' AND columnname='DeleteMRP'");
  const dflt = {}; k.q("SELECT columnname AS c, defaultvalue AS d FROM ad_process_para WHERE ad_process_id=53016 AND isactive='Y' AND defaultvalue IS NOT NULL").forEach((x) => { if (BREAK !== 'nodefault') dflt[x.c] = x.d; });
  const r4 = run(53016, Object.assign({}, dflt, { AD_Org_ID: 50001, S_Resource_ID: 50000, M_Warehouse_ID: 50002 })), q4 = reqs();
  check('LG27 the menu run: DeleteMRP is a dictionary parameter (default Y), and a run on the defaults returns the first plan (released PO netted, nothing doubled)', lg.length === 1 && lg[0].d === 'Y' && Number(lg[0].r) === 20 && r4.ok && same(q4, q1) && of(q4, 50003).length === 0, { para: lg, sent: dflt, reqs: q4.length, first: q1.length });
  const verdict = judged === 0 ? 'INCONCLUSIVE' : (fails ? 'FAIL' : 'PASS');
  _log('§LMRPP-VERDICT ' + verdict + ' judged=' + judged + ' fails=' + fails + ' break=' + (BREAK || 'none'));
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch((e) => { _log('§LMRPP-VERDICT INCONCLUSIVE error ' + (e && e.stack || e)); process.exit(2); });
