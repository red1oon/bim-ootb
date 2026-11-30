#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-REFRESOLVE-OWN (bim-compiler prompts/EINVOICE_MY.md §10.1 part 2 + §10.2). READ THE LOG: every verdict is a §REFOWN line; the exit code is not the evidence.
// THE ISSUE it proves or disproves: a grid cell's label was looked up by COLUMN NAME across every AD_Column of that name (erp/idempiere.html fmt -> erp/ad_data.js resolveFK -> _colRefMeta), so a
//   column whose name another table also uses (LHDN_EInvoice.Status vs AD_MigrationScript.Status / MP_OT_Task.Status) showed its raw code ("PR") or ANOTHER table's label. Legacy resolves each cell
//   through ITS OWN GridField's lookup (GridFieldVO AD_Reference_ID / AD_Reference_Value_ID, the AD_Field override winning; MLookupFactory.getLookup_List). resolveFK(db, col, value, own) now does.
// DENOMINATOR (AD-LAYER LAW 2): every active, grid-displayed List field (effective AD_Reference_ID 17 with a value reference) of an active tab in ad_seed.db (+ its patch), plus the e-Invoice
//   plugin's own fields (its dictionary rows inserted as the host stages them). For each: its own list's first value must resolve to the OWN list's name.
// Claims: R1 X of N resolve by the own list · R2 the defect is named: by-name (no `own`) gives a different label or none on k > 0 of the same fields (else VACUOUS - this seed would not show the defect)
//   · R3 LHDN_EInvoice.Status 'PR' -> "Prepared" with own; not "Prepared" by name · R4 never another table's label: Status 'CO' (in AD_MigrationScript's list, not in ours) -> null with own, while
//   by-name says "Completed" · R5 no own -> the by-name result is unchanged (the callers that pass no field).
// Command: node erp/tests/witness_refresolve_own.js
'use strict';
const fs = require('fs'), path = require('path'), url = require('url');
const ERP = path.join(__dirname, '..'), SQLJS = process.env.SQLJS_DIR || '/home/red1/bim-ootb/tests/node_modules/sql.js';
const _log = console.log; console.log = function () {};   // ad_data's own §AD_DATA lines are per-cell noise here; the verdict lines below are the evidence
const say = (s) => _log(s), C = {}, J = JSON.stringify;
function check(cs, ok, rule, info) { const c = C[cs] = C[cs] || { j: 0, f: 0 }; c.j++; if (!ok) c.f++; say('  §REFOWN-CHECK ' + cs + ' ' + (ok ? 'OK' : 'FAIL') + ' ' + rule + (ok ? '' : ' got=' + String(J(info)).slice(0, 600))); }

(async function () {
  const SQL = await require(SQLJS)({ locateFile: (f) => path.join(SQLJS, 'dist', f) }), db = new SQL.Database(new Uint8Array(fs.readFileSync(path.join(ERP, 'ad_seed.db'))));
  fs.readFileSync(path.join(ERP, 'patches/ad_seed.db.sql'), 'utf8').split(/;\s*\n/).forEach((st) => { st = st.replace(/^\s*--[^\n]*\n?/gm, '').trim(); if (st) try { db.run(st); } catch (e) { /* as the page's loader */ } });
  // the plugin's dictionary rows, inserted column-by-column where the seed table has that column (what the registry's staging writes)
  const mf = (await import(url.pathToFileURL(path.join(ERP, 'plugins/einvoice_my.mjs')).href)).manifest;
  const colsOf = (t) => { const r = db.exec('PRAGMA table_info(' + t + ')'); return r.length ? r[0].values.map((v) => String(v[1]).toLowerCase()) : []; };
  let staged = 0;
  mf.dictionary.filter((d) => ['ad_reference', 'ad_ref_list', 'ad_table', 'ad_column', 'ad_window', 'ad_tab', 'ad_field'].indexOf(d.table) >= 0).forEach((d) => {
    const have = colsOf(d.table); d.rows.forEach((row) => { const ks = Object.keys(row).filter((k) => have.indexOf(k) >= 0);
      db.run('INSERT OR REPLACE INTO ' + d.table + ' (' + ks.join(',') + ') VALUES (' + ks.map(() => '?').join(',') + ')', ks.map((k) => row[k] == null ? null : row[k])); staged++; }); });
  const AD = require(path.join(ERP, 'ad_data.js'));
  const rows = (sql) => { const r = db.exec(sql); if (!r.length) return []; return r[0].values.map((v) => { const o = {}; r[0].columns.forEach((c, i) => { o[c.toLowerCase()] = v[i]; }); return o; }); };
  const F = rows("SELECT fl.ad_field_id AS fid, c.columnname AS col, tb.tablename AS tbl, COALESCE(NULLIF(fl.ad_reference_id,''), c.ad_reference_id) AS ref, " +
    "COALESCE(NULLIF(fl.ad_reference_value_id,''), c.ad_reference_value_id) AS val FROM ad_field fl JOIN ad_column c ON c.ad_column_id=fl.ad_column_id JOIN ad_tab t ON t.ad_tab_id=fl.ad_tab_id " +
    "JOIN ad_table tb ON tb.ad_table_id=c.ad_table_id WHERE fl.isactive='Y' AND t.isactive='Y' AND fl.isdisplayedgrid='Y'")
    .filter((f) => Number(f.ref) === 17 && f.val != null);
  let n = 0, x = 0, k = 0, misses = [], defects = [];
  F.forEach((f) => {
    const first = rows("SELECT value, name FROM ad_ref_list WHERE ad_reference_id=" + Number(f.val) + " ORDER BY value LIMIT 1")[0]; if (!first) return;
    n++; const own = AD.resolveFK(db, f.col, first.value, { refId: 17, valId: f.val }), byName = AD.resolveFK(db, f.col, first.value);
    if (own === first.name) x++; else misses.push(f.tbl + '.' + f.col + '=' + first.value + ' -> ' + own + ' (want ' + first.name + ')');
    if (byName !== first.name) { k++; if (defects.length < 8) defects.push(f.tbl + '.' + f.col + '=' + first.value + ' by-name=' + byName + ' own=' + first.name); }
  });
  say('§REFOWN-SWEEP staged=' + staged + ' listFields=' + n + ' ownResolved=' + x + ' byNameWrong=' + k + ' sample=' + J(defects));
  check('R1', n > 0 && x === n, x + ' of ' + n + ' grid List fields resolve their value by their OWN list', misses.slice(0, 8));
  check('R2', k > 0, 'the defect is named on this seed: by-name gives a different label or none on ' + k + ' of the same ' + n + ' fields (0 = VACUOUS)', { k });
  const pr = AD.resolveFK(db, 'Status', 'PR', { refId: 17, valId: 9547002 }), prName = AD.resolveFK(db, 'Status', 'PR');
  say('§REFOWN-STATUS own=' + J(pr) + ' byName=' + J(prName));
  check('R3', pr === 'Prepared' && prName !== 'Prepared', 'LHDN_EInvoice.Status PR -> "' + pr + '" by its own list; by name -> ' + J(prName), { pr, prName });
  const co = AD.resolveFK(db, 'Status', 'CO', { refId: 17, valId: 9547002 }), coName = AD.resolveFK(db, 'Status', 'CO');
  check('R4', co === null && coName === 'Completed', 'Status CO (not in the e-invoice list) -> ' + J(co) + ' by its own list (the raw value shows); by name it borrowed ' + J(coName) + ' from another table', { co, coName });
  AD.clearFKCache();
  const a1 = AD.resolveFK(db, 'PaymentRule', 'B'), a2 = AD.resolveFK(db, 'DocStatus', 'CO'), a3 = AD.resolveFK(db, 'C_BPartner_ID', 117);
  check('R5', !!a1 && a2 === 'Completed' && !!a3, 'no own reference -> the by-name lookup is unchanged: PaymentRule B=' + J(a1) + ', DocStatus CO=' + J(a2) + ', C_BPartner_ID 117=' + J(a3), { a1, a2, a3 });
  const cs = ['R1', 'R2', 'R3', 'R4', 'R5'], bad = cs.filter((c) => !C[c] || C[c].f), judged = cs.reduce((s, c) => s + (C[c] ? C[c].j : 0), 0);
  cs.forEach((c) => say('§REFOWN-' + c + ' verdict=' + (!C[c] ? 'INCONCLUSIVE' : C[c].f ? 'FAIL' : 'PASS')));
  say('§REFOWN verdict=' + (!judged ? 'INCONCLUSIVE' : bad.length ? 'FAIL' : 'PASS') + ' judged=' + judged + ' failed=' + bad.length + ' denominator=' + n + ' ownResolved=' + x + ' byNameWrong=' + k);
  if (bad.length || !judged) process.exitCode = 1;
})().catch((e) => { say('§REFOWN verdict=FAIL crashed=' + (e && e.stack)); process.exitCode = 1; });
