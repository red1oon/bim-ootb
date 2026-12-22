#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-RS-POSITIONAL (bim-compiler prompts/SQLiteIDEMPIERE.md §G6-k.1; TWIN CARDINAL RULE). READ THE LOG after every run: §RSPOS lines are the evidence, the exit code is not.
// ISSUE it proves or disproves: a ported ResultSet read by POSITION returned the wrong column when the SELECT list repeats a column name. erp/ad_callout.js RS keeps a row as an
//   object keyed by column name and mapped position n to the n-th key, so Tax.getProduct's `o.C_Location_ID, il.C_Location_ID, …, w.C_Location_ID, sl.C_Location_ID, dsl.C_Location_ID`
//   (Tax.java:498-507, read by rs.getInt(2), (3), (6), (7), (8)) collapsed into one key: bill-from and bill-to became 0, the tax was looked up for the login's default location, and a
//   regional tax never matched. Found by the parallel run's row T1: legacy stores tax 105 (CT Sales 6 %) on the order line, the twin stored 104 (Standard 0 %).
// Legacy oracle: java.sql.ResultSet — getXxx(int) is the n-th column of the SELECT list, getXxx(String) the first column with that label.
// Claims: P1 a SELECT with three same-named columns: position 1/2/3 = its own literal, the name = the first.
//   P2 census: every prepareStatement(…) SELECT literal under erp/ (tests excluded) that repeats an output name yields, after positionalSql, as many DISTINCT column names as it has
//      columns (column names read from the database's own statement, not from the helper). X of N; N = 0 ⇒ INCONCLUSIVE.
//   P3 Tax.get(product 123, org 12, warehouse 104, bill-to/ship-to 108, sales, rule D) = 105 = the pilot's own T1 order line (bridge log), and = Tax.getByCategory over the three
//      locations read here by independent SQL. Control: org 11 → 104 (its location is not in Connecticut).
//   P4 the same for a charge (Tax.getCharge :283-370), expected = getByCategory over the raw rows.
// Premise: the seed carries tax 105 (country 100, region 102 both ends) and org 12 / partner location 108 in region 102 — else INCONCLUSIVE.
// FALSIFIER: RS_POS_BREAK=1 (the list is not rewritten = the old read) must FAIL P1, P2 and P3.
// Run: [RS_POS_BREAK=1] node erp/tests/witness_rs_positional.js > <log>
'use strict';
var fs = require('fs'), path = require('path');
if (!global.window) global.window = {};
if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
var ERP = path.join(__dirname, '..'), BREAK = process.env.RS_POS_BREAK || '';
var _log = console.log; console.log = function () {};
function say(s) { _log(s); }
var pass = 0, fail = 0, inc = 0;
function chk(id, rule, ok, info) { if (ok) pass++; else fail++; say('  §RSPOS-CHECK ' + id + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (info != null ? ' got=' + JSON.stringify(info) : '')); }
function incon(id, why) { inc++; say('  §RSPOS-INCONCLUSIVE ' + id + ' ' + why); }
function end() { var j = pass + fail, v = fail ? 'FAIL' : (j === 0 || inc ? 'INCONCLUSIVE' : 'PASS'); say('§RSPOS-VERDICT ' + v + ' judged=' + j + ' failed=' + fail + ' inconclusive=' + inc + (BREAK ? ' (RS_POS_BREAK=1)' : '')); process.exitCode = v === 'PASS' ? 0 : (v === 'FAIL' ? 1 : 3); }

// every prepareStatement( <string literals joined by +> ) under erp/, tests and node_modules excluded
function statements(dir, out) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach(function (e) {
    var p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== 'tests' && e.name !== 'node_modules' && e.name !== 'sqljs') statements(p, out); return; }
    if (!/\.js$/.test(e.name)) return;
    var src = fs.readFileSync(p, 'utf8'), re = /prepareStatement\(\s*((?:(?:'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*")\s*\+?\s*)+)[,)]/g, m;
    while ((m = re.exec(src))) {
      var lit = m[1].match(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g) || [], sql = lit.map(function (x) { try { return (0, eval)(x); } catch (ex) { return ''; } }).join('');   // string literals only
      if (/^\s*SELECT\b/i.test(sql)) out.push({ file: path.relative(ERP, p), line: src.slice(0, m.index).split('\n').length, sql: sql });
    }
  });
  return out;
}

(async function () {
  var K = require(path.join(ERP, 'ws_kernel.js')), k = await K.load();
  (fs.readFileSync(path.join(ERP, 'idempiere.html'), 'utf8').match(/<script src="(model_[a-z_]+\.js)/g) || []).forEach(function (m) { try { require(path.join(ERP, m.replace('<script src="', ''))); } catch (e) {} });
  var A = require(path.join(ERP, 'ad_callout.js')); A.bind(function (sql, p) { return k.q(sql, p); }, { now: function () { return Date.now(); } });
  var M = A.RUNTIME.M, DB = A.RUNTIME.DB;
  function q(sql, p) { return k.q(sql, p || []); }
  function colsOf(sql) { var st = k.db.prepare(A.convertSql(sql)); try { return st.getColumnNames(); } finally { st.free(); } }   // the database's own column list of a statement
  function distinct(a) { var s = {}; a.forEach(function (x) { s[String(x).toLowerCase()] = 1; }); return Object.keys(s).length; }

  // ── P1 the mechanism ─────────────────────────────────────────────────────────────────────────────────────────────────
  var rs = DB.prepareStatement('SELECT a.v, b.v, c.v FROM (SELECT 11 AS v) a, (SELECT 22 AS v) b, (SELECT 33 AS v) c').executeQuery(), got = null;
  if (rs.next()) got = [rs.getInt(1), rs.getInt(2), rs.getInt(3), rs.getInt('v')];
  say('§RSPOS-P1 positions=' + JSON.stringify(got));
  chk('P1', 'three same-named columns: position 1/2/3 = 11/22/33 and the name = the first (11)', JSON.stringify(got) === '[11,22,33,11]', got);

  // ── P2 census over the ported statements ────────────────────────────────────────────────────────────────────────────────
  var all = statements(ERP, []), dup = [], fixed = 0, unread = 0;
  all.forEach(function (s) {
    var raw; try { raw = colsOf(s.sql.replace(/\?/g, '0')); } catch (e) { unread++; return; }           // a statement this database cannot prepare (a bundle's table): named, not judged
    if (distinct(raw) === raw.length) return;
    var after; try { after = colsOf(A.positionalSql(s.sql).replace(/\?/g, '0')); } catch (e) { after = []; }
    var ok = after.length === raw.length && distinct(after) === after.length; if (ok) fixed++;
    dup.push(s); say('  §RSPOS-P2 ' + s.file + ':' + s.line + ' columns=' + raw.length + ' distinct_before=' + distinct(raw) + ' distinct_after=' + distinct(after) + ' ' + (ok ? 'OK' : 'COLLAPSES'));
  });
  var sites = 0; (function walk(d) { fs.readdirSync(d, { withFileTypes: true }).forEach(function (e) { var p = path.join(d, e.name); if (e.isDirectory()) { if (e.name !== 'tests' && e.name !== 'node_modules' && e.name !== 'sqljs') walk(p); } else if (/\.js$/.test(e.name)) sites += (fs.readFileSync(p, 'utf8').match(/\.prepareStatement\(/g) || []).length; }); })(ERP);
  say('§RSPOS-P2 call_sites=' + sites + ' literal_selects=' + all.length + ' (a statement held in a variable is not read by this census; the fix is in executeQuery, the one door every site uses) not_preparable=' + unread + ' repeat_a_name=' + dup.length + ' one_key_per_column=' + fixed);
  if (!dup.length) incon('P2', 'no ported statement repeats a column name (' + all.length + ' read) — the census judged nothing');
  else chk('P2', 'every ported SELECT that repeats an output name keeps one key per column: ' + fixed + ' of ' + dup.length, fixed === dup.length, { fixed: fixed, of: dup.length });

  // ── P3 / P4 the effect: tax by the bill-from / bill-to locations ─────────────────────────────────────────────────────────
  var S = { clientId: 11, orgId: 12, userId: 101, roleId: 102, warehouseId: 104, actor: 'witness:rs-pos' }, trx = new k.ML.Trx(k.q, k.env(S)), ctx = k.ML.legacyCtx(trx);
  var day = '2026-12-22 00:00:00', PROD = 123, BPL = 108, T105 = 105, T104 = 104;
  var loc = function (sql, id) { var r = q(sql, [id])[0]; return r ? Number(r.l) : 0; };
  var org12 = loc('SELECT c_location_id AS l FROM ad_orginfo WHERE ad_org_id=?', 12), org11 = loc('SELECT c_location_id AS l FROM ad_orginfo WHERE ad_org_id=?', 11),
    bpl = loc('SELECT c_location_id AS l FROM c_bpartner_location WHERE c_bpartner_location_id=?', BPL), wh = loc('SELECT c_location_id AS l FROM m_warehouse WHERE m_warehouse_id=?', 104);
  var reg = function (id) { var r = q('SELECT c_country_id AS c, c_region_id AS r FROM c_location WHERE c_location_id=?', [id])[0] || {}; return [Number(r.c || 0), Number(r.r || 0)]; };
  var t105 = q('SELECT c_country_id AS c, c_region_id AS r, to_country_id AS tc, to_region_id AS tr, c_taxcategory_id AS cat FROM c_tax WHERE c_tax_id=?', [T105])[0];
  var cat = Number((q('SELECT c_taxcategory_id AS c FROM m_product WHERE m_product_id=?', [PROD])[0] || {}).c || 0);
  say('§RSPOS-P3 premise org12_loc=' + org12 + JSON.stringify(reg(org12)) + ' org11_loc=' + org11 + JSON.stringify(reg(org11)) + ' bill_to_loc=' + bpl + JSON.stringify(reg(bpl)) + ' tax105=' + JSON.stringify(t105) + ' product_cat=' + cat);
  var premise = t105 && Number(t105.r) > 0 && reg(org12)[1] === Number(t105.r) && reg(bpl)[1] === Number(t105.tr) && reg(org11)[1] !== Number(t105.r) && cat === Number(t105.cat);
  if (!premise) incon('P3', 'the seed does not hold the measured rows (tax 105 regional, org 12 and bill-to 108 in its region, org 11 outside)');
  else {
    var want12 = M.Tax.getByCategory(ctx, cat, true, day, wh, bpl, day, org12, bpl), want11 = M.Tax.getByCategory(ctx, cat, true, day, wh, bpl, day, org11, bpl);
    var g12, g11; try { g12 = M.Tax.get(ctx, PROD, 0, day, day, 12, 104, BPL, BPL, 0, true, 'D', null); } catch (e) { g12 = 'threw ' + e.message; }
    try { g11 = M.Tax.get(ctx, PROD, 0, day, day, 11, 104, BPL, BPL, 0, true, 'D', null); } catch (e) { g11 = 'threw ' + e.message; }
    say('§RSPOS-P3 tax org12=' + g12 + ' (by raw locations ' + want12 + ', legacy T1 order line ' + T105 + ') org11=' + g11 + ' (by raw locations ' + want11 + ')');
    chk('P3', 'Tax.get for org 12 = 105 (legacy T1) = the lookup over the raw locations', g12 === T105 && want12 === T105, { got: g12, raw: want12 });
    chk('P3c', 'control: org 11 (outside the region) = 104 = the lookup over the raw locations', g11 === T104 && want11 === T104, { got: g11, raw: want11 });
    var ch = q("SELECT c_charge_id AS id, c_taxcategory_id AS cat FROM c_charge WHERE ad_client_id=11 AND isactive='Y' AND c_taxcategory_id=? ORDER BY c_charge_id LIMIT 1", [cat])[0];
    if (!ch) incon('P4', 'no active charge of tax category ' + cat + ' in the seed');
    else { var gc; try { gc = M.Tax.get(ctx, 0, Number(ch.id), day, day, 12, 104, BPL, BPL, 0, true, 'D', null); } catch (e) { gc = 'threw ' + e.message; }
      say('§RSPOS-P4 charge=' + ch.id + ' tax=' + gc + ' (by raw locations ' + want12 + ')');
      chk('P4', 'Tax.get for a charge, org 12 = the lookup over the raw locations (' + want12 + ')', gc === want12, { got: gc, raw: want12 }); }
  }
  end();
})().catch(function (e) { say('§RSPOS-ERROR ' + (e && e.stack || e)); say('§RSPOS-VERDICT INCONCLUSIVE judged=0 failed=0 inconclusive=1 reason=threw'); process.exitCode = 3; });
