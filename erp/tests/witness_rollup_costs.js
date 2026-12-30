#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-CP-ROLLUP (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §CP-ROLLUP; TWIN CARDINAL RULE: the Kernel does what legacy iDempiere does).
//   READ THE LOG after every run: every verdict is a §ROLLUPW line, the exit code is not the evidence. INCONCLUSIVE when nothing was judged.
//   Breaks that must turn it RED: ROLLUP_BREAK=noRecurse (children not rolled first) · ROLLUP_BREAK=directCost (M_Cost current written without the document) · ROLLUP_BREAK=unported (port removed).
// THE ISSUE: AD_Process 53230 "Rollup BOM Cost" (org.compiere.process.RollUpCosts) had no port, so a recipe (BOM) could not give its product a unit cost - the
//   Civil Works sequel's step "recipe -> unit cost" (bim-compiler prompts/FILM_CIVILWORKS_ERP_LIBERO.md §12.3 step 4) had no owner.
// Every expected value is computed BY HAND below from RollUpCosts.java and the fixture costs, never from the port's output.
// Fixture (GardenWorld seed, product mode M_Product_ID=133 Patio Chair, M_CostElement_ID=100 Material/Standard, schema 101): leaf M_Cost rows set to declared test values.
//   Patio Chair 133 BOM 50000 = Seat 50004 x1 + Back Support 50005 x1 + Assembly Back Leg 50000 x1 + Assembly Front Leg 50001 x1
//   Assembly Back Leg 50000 BOM 50001 = Back Leg 50016 x2 + Screw 50002 x8 + Glue 50003 x500 · Assembly Front Leg 50001 BOM 50003 = Glue x650 + Screw x8 + Front Leg 50015 x2
// Command: node erp/tests/witness_rollup_costs.js        (ROLLUP_ERP=<erp dir> runs against another tree)
'use strict';
var fs = require('fs'), path = require('path');
if (!global.window) global.window = {};
if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
var ERP = process.env.ROLLUP_ERP || path.join(__dirname, '..'), BREAK = process.env.ROLLUP_BREAK || '';
var SQLJS_DIR = process.env.SQLJS_DIR || '/home/red1/bim-ootb/tests/node_modules/sql.js';
if (!process.env.SQLJS) process.env.SQLJS = SQLJS_DIR;
var initSqlJs = require(SQLJS_DIR);
var _log = console.log, SEEN = [];
console.log = function () { var s = Array.prototype.join.call(arguments, ' '); SEEN.push(s); };
function say(s) { _log(s); }
var CASES = {}, ALL = { judged: 0, failed: 0 };
function check(cs, key, rule, ok, info) {
  var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0 };
  c.judged++; ALL.judged++; if (!ok) { c.failed++; ALL.failed++; }
  say('  §ROLLUPW-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + JSON.stringify(info)));
}
function verdict(cs) { var c = CASES[cs] || { judged: 0, failed: 0 }; say('§ROLLUPW-' + cs + ' verdict=' + (!c.judged ? 'INCONCLUSIVE' : c.failed ? 'FAIL' : 'PASS') + ' judged=' + c.judged + ' failed=' + c.failed); }
function guard(cs, key, rule, fn) { try { fn(); } catch (e) { check(cs, key, rule, false, 'threw: ' + (e && (e.message || e.stack) || String(e))); } }
function near(a, b) { return Math.abs(Number(a) - Number(b)) < 1e-9; }

var LEAF = { 50004: [12, 13], 50005: [9, 10], 50016: [3, 4], 50002: [0.1, 0.2], 50003: [0.002, 0.003], 50015: [2.5, 3] };   // product: [current, future] (test values)
// by hand (RollUpCosts.java :271-289): current sums read the children's CURRENT as it stands (it moves only when the CA document completes, at the end);
//   future sums read the children's FUTURE this run already saved (same trx).
var BACK = { cur: 2 * 3 + 8 * 0.1 + 500 * 0.002, fut: 2 * 4 + 8 * 0.2 + 500 * 0.003 };          // 7.8 / 11.1
var FRONT = { cur: 650 * 0.002 + 8 * 0.1 + 2 * 2.5, fut: 650 * 0.003 + 8 * 0.2 + 2 * 3 };       // 7.1 / 9.55
var CHAIR1 = { cur: 12 + 9 + 0 + 0, fut: 13 + 10 + BACK.fut + FRONT.fut };                       // run 1: 21 / 43.65 (the assemblies' current is still 0)
var CHAIR2 = { cur: 12 + 9 + BACK.cur + FRONT.cur };                                              // run 2: 35.9

async function fresh(mutate) {
  var SQL = await initSqlJs({ locateFile: function (f) { return path.join(SQLJS_DIR, 'dist', f); } });
  var db = new SQL.Database(new Uint8Array(fs.readFileSync(path.join(ERP, 'ad_seed.db'))));
  fs.readFileSync(path.join(ERP, 'patches/ad_seed.db.sql'), 'utf8').split(/;\s*\n/).forEach(function (st) { st = st.replace(/^\s*--[^\n]*\n?/gm, '').trim(); if (!st) return; try { db.run(st); } catch (e) {} });
  Object.keys(LEAF).forEach(function (p) {
    db.run('UPDATE m_cost SET currentcostprice=?, futurecostprice=? WHERE m_product_id=? AND m_costelement_id=100 AND c_acctschema_id=101', [LEAF[p][0], LEAF[p][1], Number(p)]);
  });
  if (mutate) mutate(db);
  var K = require(path.join(ERP, 'ws_kernel.js')), k = K.build(db), ML = k.ML, AP = require(path.join(ERP, 'ad_process.js'));
  require(path.join(ERP, 'model_cost.js')); require(path.join(ERP, 'model_inventory.js'));   // the page loads both by script tag; ws_kernel does not (MInventory CA completion moves M_Cost)
  require(path.join(ERP, 'processes/RollUpCosts.js'));
  if (BREAK === 'unported') delete AP.JAVA['org.compiere.process.RollUpCosts'];
  var S = { clientId: 11, orgId: 11, userId: 100, roleId: 102, warehouseId: 103, actor: 'witness:rollup-costs' };
  function run(params) {
    var trx = new ML.Trx(k.q, k.env(S)), tx = null, r;
    try { tx = AP.runInTrx(trx, 53230, { tableId: 0, recordId: 0, params: params }); r = { ok: tx.ok }; } catch (e) { r = { ok: false, err: String(e && e.message) }; }
    var ops = r.ok ? trx.groupOps() : []; if (r.ok && ops.length) k.commit(S, ops, { ws: 'rollup_costs' });
    trx.log.forEach(function (l) { say('    ' + l); });
    return { ok: r.ok, err: r.err, summary: tx && tx.summary, logs: (tx && tx.logs) || [], log: trx.log };
  }
  function one(sql, p) { return k.q(sql, p || [])[0] || null; }
  function cost(p) { return one('SELECT currentcostprice AS c, futurecostprice AS f FROM m_cost WHERE m_product_id=? AND m_costelement_id=100 AND c_acctschema_id=101', [p]); }
  function caDocs() { return k.q("SELECT i.* FROM m_inventory i JOIN c_doctype d ON d.c_doctype_id=i.c_doctype_id WHERE d.docsubtypeinv='CA' AND i.description LIKE 'Created due to rollup BOM cost%' ORDER BY i.m_inventory_id"); }
  function caLines(inv) { return k.q('SELECT * FROM m_inventoryline WHERE m_inventory_id=? ORDER BY m_product_id', [inv]); }
  return { run: run, cost: cost, caDocs: caDocs, caLines: caLines, one: one, k: k };
}

(async function main() {
  say('§ROLLUPW-LOAD erp=' + ERP + ' break=' + (BREAK || 'none') + ' expect back=' + BACK.cur + '/' + BACK.fut + ' front=' + FRONT.cur + '/' + FRONT.fut + ' chair1=' + CHAIR1.cur + '/' + CHAIR1.fut + ' chair2=' + CHAIR2.cur);
  var P = { M_Product_ID: 133, M_CostElement_ID: 100 };

  // ── R1: first run - children first; current moves only through ONE completed Cost Adjustment document ──
  var E = await fresh();
  var r1 = E.run(P);
  guard('R1', 'ran', 'the process runs and answers "<n> Product Cost Updated." (product mode: n=1)', function () { check('R1', 'ran', 'summary', r1.ok && /^1 Product Cost Updated\.$/.test(String(r1.summary)), r1); });
  guard('R1', 'docs', 'one CA document per org, completed (docstatus CO)', function () {
    var d = E.caDocs(); check('R1', 'docs', 'exactly 1 CA document, CO', d.length === 1 && d[0].docstatus === 'CO', d.map(function (x) { return [x.m_inventory_id, x.docstatus, x.ad_org_id]; }));
  });
  guard('R1', 'lines', 'one line per product whose current changes: 50000 0->7.8, 50001 0->7.1, 133 0->21 (chair reads the assemblies at 0: current moves at completion only)', function () {
    var d = E.caDocs(), ls = d.length ? E.caLines(d[0].m_inventory_id) : [], m = {}; ls.forEach(function (l) { m[l.m_product_id] = [Number(l.currentcostprice), Number(l.newcostprice)]; });
    check('R1', 'lines', '3 lines with hand values', ls.length === 3 && m[50000] && near(m[50000][1], BACK.cur) && near(m[50000][0], 0) && m[50001] && near(m[50001][1], FRONT.cur) && m[133] && near(m[133][1], CHAIR1.cur), m);
  });
  guard('R1', 'current', 'after completion M_Cost.current = the line NewCostPrice (50000 7.8, 50001 7.1, 133 21)', function () {
    var a = E.cost(50000), b = E.cost(50001), c = E.cost(133);
    check('R1', 'current', 'current costs', near(a.c, BACK.cur) && near(b.c, FRONT.cur) && near(c.c, CHAIR1.cur), [a, b, c]);
  });
  guard('R1', 'future', 'future cost written directly and seen by the parent in the same run (50000 11.1, 50001 9.55, 133 43.65)', function () {
    var a = E.cost(50000), b = E.cost(50001), c = E.cost(133);
    check('R1', 'future', 'future costs', near(a.f, BACK.fut) && near(b.f, FRONT.fut) && near(c.f, CHAIR1.fut), [a, b, c]);
  });
  // ── O: values MEASURED on legacy (pilot iDempiere 13 + the same fixture, AD_PInstance 1011645, M_Inventory 1010306, 2026-12-18) ──
  guard('O', 'lineno', 'legacy numbers the CA lines 10/20/30 in creation order (50000, 50001, 133)', function () {
    var d = E.caDocs(), ls = d.length ? E.caLines(d[0].m_inventory_id) : [], m = {}; ls.forEach(function (l) { m[l.m_product_id] = Number(l.line); });
    check('O', 'lineno', 'line numbers', m[50000] === 10 && m[50001] === 20 && m[133] === 30, m);
  });
  guard('O', 'costdetail', 'legacy cost details: schema 101 amt 21/7.8/7.1 qty 0 · schema 200000 (EUR) amt 17.85/6.63/6.035 qty 0', function () {
    var d = E.caDocs(), rows = d.length ? E.k.q('SELECT cd.c_acctschema_id AS s, cd.m_product_id AS p, cd.amt AS a, cd.qty AS q FROM m_costdetail cd WHERE cd.m_inventoryline_id IN (SELECT m_inventoryline_id FROM m_inventoryline WHERE m_inventory_id=?) ORDER BY 1,2', [d[0].m_inventory_id]) : [];
    var want = [[101, 133, 21], [101, 50000, 7.8], [101, 50001, 7.1], [200000, 133, 17.85], [200000, 50000, 6.63], [200000, 50001, 6.035]];
    var ok = rows.length === want.length && want.every(function (w, i) { return Number(rows[i].s) === w[0] && Number(rows[i].p) === w[1] && near(rows[i].a, w[2]) && near(rows[i].q, 0); });
    check('O', 'costdetail', 'cost details as legacy', ok, rows);
  });
  guard('O', 'facts', 'legacy: posted, 0 Fact_Acct rows for the CA document (the cost moves; no money moves at CurrentQty 0)', function () {
    var d = E.caDocs(), n = d.length ? Number(E.one('SELECT count(*) AS n FROM fact_acct WHERE ad_table_id=321 AND record_id=?', [d[0].m_inventory_id]).n) : -1;
    check('O', 'facts', 'posted Y, 0 facts', d.length && d[0].posted === 'Y' && n === 0, { posted: d[0] && d[0].posted, n: n });
  });
  // ── R2: second run - the chair now reads the assemblies' completed current ──
  var r2 = E.run(P);
  guard('R2', 'lines', 'second run: one new CA document with ONE line, 133 21 -> 35.9; assemblies unchanged (no line)', function () {
    var d = E.caDocs(), last = d[d.length - 1], ls = d.length === 2 ? E.caLines(last.m_inventory_id) : [];
    check('R2', 'lines', '2 documents total, last has 1 line for 133 with 21 -> 35.9', r2.ok && d.length === 2 && ls.length === 1 && Number(ls[0].m_product_id) === 133 && near(ls[0].currentcostprice, CHAIR1.cur) && near(ls[0].newcostprice, CHAIR2.cur), { d: d.length, ls: ls });
  });
  guard('R2', 'current', 'Patio Chair current = 12 + 9 + 7.8 + 7.1 = 35.9', function () { var c = E.cost(133); check('R2', 'current', 'chair current', near(c.c, CHAIR2.cur), c); });
  // ── S: skip - a cost element with no M_Cost row for the products: counted, but no document, no line ──
  var E2 = await fresh(), r3 = E2.run({ M_Product_ID: 133, M_CostElement_ID: 50000 });
  guard('S', 'skip', 'element 50000 (Burden): no M_Cost rows -> 0 documents, summary still "1 Product Cost Updated."', function () {
    check('S', 'skip', 'no doc', r3.ok && E2.caDocs().length === 0 && /^1 Product Cost Updated\.$/.test(String(r3.summary)), { r: r3.summary, docs: E2.caDocs().length });
  });
  // ── X: no Cost Adjustment doc type -> the legacy exception text ──
  var E3 = await fresh(function (db) { db.run("UPDATE c_doctype SET isactive='N' WHERE ad_client_id=11 AND docbasetype='MMI' AND docsubtypeinv='CA'"); });
  var r4 = E3.run(P);
  guard('X', 'nodoctype', 'no active CA doc type -> "Failed to find cost adjustment document type", nothing written', function () {
    var txt = JSON.stringify(r4);
    check('X', 'nodoctype', 'exception text', /Failed to find cost adjustment document type/.test(txt) && E3.caDocs().length === 0 && near(E3.cost(50000).f, 0), txt.slice(0, 300));
  });
  // ── P: precision - MEASURED on legacy (pilot iDempiere 13, AD_PInstance 1011653, M_Inventory 1010315, 2026-12-18; bim-compiler prompts/FILM_CIVILWORKS_ERP_LIBERO.md §12.5 (c)).
  //   Leaves at 7 decimals, Assembly Back Leg 50000 at 7.8/11.1: legacy sums in SQL (RollUpCosts.java:279 SUM(QtyBOM*CurrentCostPrice)) and keeps the FULL scale in the
  //   primary schema - M_Cost.CurrentCostPrice 7.851817, not rounded to the costing precision 4. Cost detail = the delta: schema 101 0.051817, schema 200000 (EUR) 0.044.
  //   A port that rounds the new cost to the costing precision turns this red.
  var E4 = await fresh(function (db) {
    [[50016, '3.1234567', 4], [50002, '0.1234567', 0.2], [50003, '0.0012345', 0.003], [50000, 7.8, 11.1]].forEach(function (v) {
      db.run('UPDATE m_cost SET currentcostprice=?, futurecostprice=? WHERE m_product_id=? AND m_costelement_id=100 AND c_acctschema_id=101', [v[1], v[2], v[0]]);
    });
  });
  var r5 = E4.run({ M_Product_ID: 50000, M_CostElement_ID: 100 });
  guard('P', 'current', 'legacy: current 7.8 -> 7.851817 at full scale (2x3.1234567 + 8x0.1234567 + 500x0.0012345), line 10 current 7.8 new 7.851817', function () {
    var d = E4.caDocs(), ls = d.length ? E4.caLines(d[0].m_inventory_id) : [], c = E4.cost(50000);
    check('P', 'current', 'full-scale current', r5.ok && d.length === 1 && d[0].docstatus === 'CO' && ls.length === 1 && Number(ls[0].line) === 10 && near(ls[0].currentcostprice, 7.8) && near(ls[0].newcostprice, 7.851817) && near(c.c, 7.851817), { c: c, ls: ls });
  });
  guard('P', 'costdetail', 'legacy cost details = the delta: schema 101 amt 0.051817 · schema 200000 amt 0.044, qty 0', function () {
    var d = E4.caDocs(), rows = d.length ? E4.k.q('SELECT c_acctschema_id AS s, amt AS a, qty AS q FROM m_costdetail WHERE m_inventoryline_id IN (SELECT m_inventoryline_id FROM m_inventoryline WHERE m_inventory_id=?) ORDER BY c_acctschema_id', [d[0].m_inventory_id]) : [];
    check('P', 'costdetail', 'deltas as legacy', rows.length === 2 && Number(rows[0].s) === 101 && near(rows[0].a, 0.051817) && Number(rows[1].s) === 200000 && near(rows[1].a, 0.044) && near(rows[0].q, 0) && near(rows[1].q, 0), rows);
  });
  ['R1', 'O', 'R2', 'S', 'X', 'P'].forEach(verdict);
  var v = !ALL.judged ? 'INCONCLUSIVE' : ALL.failed ? 'FAIL' : 'PASS';
  say('§ROLLUPW-VERDICT ' + v + ' judged=' + ALL.judged + ' failed=' + ALL.failed + ' break=' + (BREAK || 'none'));
  process.exit(v === 'PASS' ? 0 : 1);
})().catch(function (e) { say('§ROLLUPW-VERDICT FAIL harness: ' + (e && e.stack || e)); process.exit(2); });
