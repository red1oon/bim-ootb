#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: GPL-2.0-only
// ⚠ DO NOT REMOVE — W-PLAN-4D5D (spec prompts/mfg/LIBERO_MRP_SPEC.md §PLAN-VIEW). READ THE LOG after every run: verdict = §P4D-VERDICT.
// THE ISSUE it proves/disproves: from the ERP's Home, does ONE process hand the plant's plan to the Viewer's 4D/5D page so that the page shows the SAME plan - same tasks, dates, links
//   and cost total - with no model and nothing typed? The whole chain in one run: Calculate Material Plan (the ported process) -> "Master Schedule 4D/5D" (AD_Process of the BIM plugin,
//   run through the generic process engine) -> the stored hand-over -> the page's own loader path (ForeignSchedule.adoptIntoDb + PlanView.build).
//   P0 the population is real (the plan has purchases), else INCONCLUSIVE.   P1 the dictionary rows: process + Plant parameter + menu leaf + a Home gadget the Home selects as kind "process".
//   P2 the process stores schedule + rates + template under erp_plan:<id> and opens viewer/boq_charts.html?plan=<id>.   P3 what the page builds = what the ERP holds (count, cost total, links).
//   P4 a plant with no plan is refused in plain words, nothing stored, nothing opened.   P5 the tab is opened before the plan is stored; a blocked tab is said, with the address.
// Breaks (MUST exit 1): P4D_BREAK=nostore (the hand-over is withheld: the page finds no plan) · P4D_BREAK=off (the Manufacturing bundle not started: nothing planned).
'use strict';
const fs = require('fs'), path = require('path');
if (!global.window) global.window = {}; if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
const ERP = path.join(__dirname, '..'), BREAK = process.env.P4D_BREAK || '';
const _log = console.log, KLOG = []; console.log = function () { KLOG.push(Array.prototype.join.call(arguments, ' ')); };
let judged = 0, fails = 0;
function check(n, ok, info) { judged++; if (!ok) fails++; _log('  §P4D ' + n + ' ' + (ok ? 'PASS' : 'FAIL') + ' ' + JSON.stringify(info)); }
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
  await reg.installBundle('file://' + path.join(ERP, 'plugins', 'bim_document.mjs')); await reg.startBundle('org.kernel.bim-document');
  _log('§P4D-LOAD seed + patches + bundle ' + (BREAK === 'off' ? 'NOT started' : 'started') + ', break=' + (BREAK || 'none'));
  const S = { clientId: 11, orgId: 50001, userId: 100, roleId: 102, warehouseId: 50002, actor: 'witness:plan-4d5d' };
  function run(proc, params) {
    const e = k.env(S); e.date = TODAY; e.now = NOW; const trx = new ML.Trx(k.q, e); let r;
    try { r = AP.runInTrx(trx, proc, { tableId: 0, recordId: 0, params }); } catch (ex) { r = { ok: false, summary: ex && ex.message }; }
    const ops = r && r.ok ? trx.groupOps() : []; if (ops.length) k.commit(S, ops, { ws: 'plan-4d5d' });
    (trx.log || []).filter((l) => /§LMRP-RUN|§LMRP-NOTE/.test(l)).forEach((l) => _log('    ' + String(l).slice(0, 200)));
    _log('§P4D-PROCESS ' + proc + ' ' + JSON.stringify(params) + ' ok=' + !!(r && r.ok) + ' ops=' + ops.length + ' summary=' + JSON.stringify(r && (r.summary || r.error)).slice(0, 200));
    return { ok: !!(r && r.ok), summary: r && (r.summary || r.error), ops: ops.length };
  }
  const reqs = () => k.q('SELECT l.m_product_id AS p, l.qty, l.priceactual AS price, r.daterequired AS d, r.docstatus AS s FROM m_requisition r JOIN m_requisitionline l ON l.m_requisition_id=r.m_requisition_id WHERE r.ad_client_id=11 AND r.ad_org_id=50001')
    .map((r) => [Number(r.p), Number(r.qty), String(r.d).slice(0, 10), Number(r.price), r.s].join(' ')).sort();
  const notes = () => k.q("SELECT m.value AS code, n.record_id AS rec, n.ad_user_id AS u, n.reference AS ref FROM ad_note n JOIN ad_message m ON m.ad_message_id=n.ad_message_id WHERE n.ad_table_id=(SELECT ad_table_id FROM ad_table WHERE tablename='PP_MRP') AND n.ad_client_id=11 AND n.ad_org_id=50001")
    .map((n) => n.code + ' ' + (Number(n.rec) || 0) + ' ' + String(n.ref).split(' ')[0] + (n.u == null ? ' nouser' : '')).sort();
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y), P = { DeleteMRP: 'Y', AD_Org_ID: 50001, S_Resource_ID: 50000, M_Warehouse_ID: 50002 };
  const r1 = run(53016, P), nBuy = Number(k.one("SELECT count(*) AS n FROM pp_mrp WHERE ad_client_id=11 AND s_resource_id=50000 AND ordertype='POR' AND typemrp='S' AND m_requisition_id IS NOT NULL").n);
  if (!r1.ok || nBuy === 0) { _log('  §P4D P0 population FAIL ' + JSON.stringify({ ok: r1.ok, summary: r1.summary, plannedPurchases: nBuy })); _log('§P4D-VERDICT ' + (BREAK === 'off' ? 'FAIL' : 'INCONCLUSIVE') + ' judged=0 nothing was planned, break=' + (BREAK || 'none')); process.exit(1); }
  check('P0 population: the material plan wrote planned purchases', true, { plannedPurchases: nBuy });
  const BD = await import('file://' + path.join(ERP, 'plugins', 'bim_document.mjs')), PID = BD.PLAN_PROCESS;
  const proc = k.one('SELECT name, classname FROM ad_process WHERE ad_process_id=?', [PID]), para = k.q('SELECT columnname AS c, ad_reference_id AS r, ismandatory AS m FROM ad_process_para WHERE ad_process_id=?', [PID]);
  const menu = k.one("SELECT ad_menu_id AS id, action AS a FROM ad_menu WHERE ad_process_id=? AND isactive='Y'", [PID]), gad = k.one("SELECT pa_dashboardcontent_id AS id, name FROM pa_dashboardcontent WHERE ad_process_id=? AND isactive='Y'", [PID]);
  const sel = require(path.join(ERP, 'overlay', 'dashboard_home.js')), home = (sel.select || (global.window.DashboardHome && global.window.DashboardHome.select) || (() => null))(k.q, { client: 11, role: 102, user: 100 });
  const mine = home ? [].concat(home.main || [], home.side || []).filter((g) => gad && Number(g.id) === Number(gad.id)) : [];
  check('P1 dictionary: process + Plant parameter + menu leaf + Home gadget of kind process', !!proc && proc.classname === BD.PLAN_CLASS && para.length === 1 && para[0].c === 'S_Resource_ID' && para[0].m === 'Y' && !!menu && menu.a === 'P' && !!gad && mine.length === 1 && mine[0].kind === 'process',
    { process: proc && proc.name, para, menu, gadget: gad, homeSelects: mine.map((g) => [g.id, g.kind, g.name]) });
  // the browser things the process touches, as plain stand-ins: a key/value store, the page address, the opener
  const store = new Map(), opened = []; const events = []; let blockTab = false;
  globalThis.localStorage = { setItem: (a, b) => { events.push('store'); if (BREAK !== 'nostore') store.set(a, b); }, getItem: (a) => (store.has(a) ? store.get(a) : null), removeItem: (a) => { store.delete(a); } };
  globalThis.location = { href: 'http://localhost/erp/idempiere.html' }; globalThis.document = { querySelector: (q) => (q === '#idmp-logo img' ? { src: 'http://localhost/erp/theme/default/images/header-logo.png' } : null) }; globalThis.open = (u) => { events.push('open'); if (blockTab) return null; opened.push(u); return {}; };
  const r2 = run(PID, { S_Resource_ID: 50000 });
  const key = [...store.keys()][0] || null, pay = key ? JSON.parse(store.get(key)) : null, id = pay ? pay.schedule.schedules[0].id : 'ERP_PLAN_Fertilizer Plant';
  check('P2 the process stores schedule + rates + template and opens the 4D/5D page on it', r2.ok && (BREAK === 'nostore' || (!!pay && key === 'erp_plan:' + id && !!pay.rates && !!pay.template && pay.schedule._meta.leafCount > 0 && pay.logo === 'http://localhost/erp/theme/default/images/header-logo.png')) && opened.length === 1 && opened[0] === 'http://localhost/viewer/boq_charts.html?plan=' + encodeURIComponent(id),
    { summary: r2.summary, key, opened, leaf: pay && pay.schedule._meta.leafCount, logo: pay && pay.logo, bytes: key ? store.get(key).length : 0 });
  // the page's own path (viewer/plan_view.js boot = load -> adoptIntoDb -> build), run here on the stored text
  const VW = path.join(ERP, '..', 'viewer'), FS4 = require(path.join(VW, 'foreign_schedule.js')), SA4 = require(path.join(VW, 'schedule_author.js')), RD4 = require(path.join(VW, 'schedule_read_4d.js')), PV = require(path.join(VW, 'plan_view.js'));
  const hit = await PV.load(id); let model = null;
  if (hit && hit.payload) { const db4 = new SQL.Database(); FS4.adoptIntoDb(db4, hit.payload.schedule); model = PV.build(db4, { scheduleAuthor: SA4, scheduleRead: RD4 }); }
  const docs = Number(k.one("SELECT count(*) AS n FROM pp_order WHERE ad_client_id=11 AND s_resource_id=50000 AND docstatus NOT IN ('VO','CL') AND datestartschedule IS NOT NULL AND datefinishschedule IS NOT NULL").n) + nBuy;
  const erpCost = Math.round(k.q("SELECT l.qty AS q, l.priceactual AS p FROM m_requisition r JOIN m_requisitionline l ON l.m_requisition_id=r.m_requisition_id WHERE r.ad_client_id=11 AND r.ad_org_id=50001").reduce((a, x) => a + Math.round(Number(x.q) * Number(x.p) * 100) / 100, 0) * 100) / 100;
  const buyCost = model ? Math.round(model.tasks.filter((t) => t.source === 'purchase').reduce((a, t) => a + (t.cost || 0), 0) * 100) / 100 : null;
  check('P3 the page builds the same plan: tasks = the ERP documents, purchase cost = the requisition lines, curve sums to the total', !!model && model.taskCount === docs && buyCost === erpCost && model.curve.length > 0 && Math.abs(model.curve[model.curve.length - 1].cum - model.total) < 0.02 && model.linkCount === pay.schedule._meta.links,
    model ? { tasks: [model.taskCount, docs], purchaseCost: [buyCost, erpCost], total: model.total, curveEnd: model.curve[model.curve.length - 1].cum, links: model.linkCount, span: [model.start, model.finish] } : { model: null, found: !!hit });
  // P5 (THE ISSUE: measured while recording - the plan of a 368-task job took longer to work out than a browser lets a click open a tab, and the page never opened, silently):
  //   the tab is asked for BEFORE the plan is stored, and a browser that refuses it is told to the user in the result, with the address.
  blockTab = true; const nOpen = opened.length, r5 = run(PID, { S_Resource_ID: 50000 }); blockTab = false;
  check('P5 the tab is opened before the plan is stored; a blocked tab is said in plain words with the address', events.indexOf('open') >= 0 && events.indexOf('open') < events.indexOf('store') && r5.ok && opened.length === nOpen && /did not let the 4D\/5D page open/.test(String(r5.summary)) && String(r5.summary).indexOf('viewer/boq_charts.html?plan=') > 0 && store.has(key),
    { order: events.slice(0, 2), blockedSummary: String(r5.summary).slice(0, 150) });
  const before = store.size, r3 = run(PID, { S_Resource_ID: 50005 });   // another plant (Furniture Plant): no works order, no planned purchase
  check('P4 a resource with no plan is refused in plain words; nothing stored, nothing opened', !r3.ok && /no works order and no planned purchase/.test(String(r3.summary)) && store.size === before && opened.length === 1, { summary: r3.summary });   // 1 = P2's tab only: P5's was blocked, P4 opens none
  const verdict = judged === 0 ? 'INCONCLUSIVE' : (fails ? 'FAIL' : 'PASS');
  _log('§P4D-VERDICT ' + verdict + ' judged=' + judged + ' fails=' + fails + ' break=' + (BREAK || 'none'));
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch((e) => { _log('§P4D-VERDICT INCONCLUSIVE error ' + (e && e.stack || e)); process.exit(2); });
