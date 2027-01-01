#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE: W-COURSE-VIEWS (prompts/SPEC_ERP_COURSE_FAULTS.md A). READ THE LOG: the §COURSE_VIEWS lines; the exit code is not the evidence.
// ISSUE: a view made under a legacy name by an engine with only the columns that engine needs hides the whole view from every later reader (the home page's goals made c_invoice_v without DocumentNo, and
//   Invoice Info then found no invoice by its number). Here the headless kernel starts, every maker of such a view runs, and each view is compared with legacy's own column list; then Invoice Info searches.
// PROVES: erp/ad_views_overlay.js ensure, erp/callouts/views.js ensureView, erp/goal_engine.js install
// Command: node erp/tests/witness_course_views.js      (ERP_DIR=<another erp folder> judges that code: the red run is the code before the mend)
'use strict';
const fs = require('fs'), path = require('path'), ERP = process.env.ERP_DIR || path.join(__dirname, '..'), need = (f) => require(path.join(ERP, f)), say = (s) => process.stdout.write(s + '\n');
process.env.SQLJS = process.env.SQLJS || path.join(ERP, 'sqljs', 'sql-wasm.js');
let judged = 0, failed = 0;
const check = (key, ok, info) => { judged++; if (!ok) failed++; say('  §COURSE_VIEWS-CHECK ' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' ' + JSON.stringify(info)); return ok; };
(async () => {
  global.window = global; global.document = {};
  const log = console.log; console.log = () => {};
  const wasm = fs.readFileSync(path.join(ERP, 'sqljs', 'sql-wasm.wasm')), K = need('ws_kernel.js'); K.shell && K.shell({ sqljs: () => need('sqljs/sql-wasm.js')({ wasmBinary: wasm }) });
  const k = await K.load(), db = k.db, rows = (s, p) => k.q(s, p || []);
  // legacy's definition of each view, from the generated texts: the overlay, the reports' views, the patch
  const text = Object.assign({}, need('ad_report_views.js').STATEMENTS, need('ad_views_overlay.js').STATEMENTS);
  fs.readFileSync(path.join(ERP, 'patches', 'ad_seed.db.sql'), 'utf8').split(/;\s*\n/).forEach((s) => { const m = /^\s*(?:--[^\n]*\n)*\s*(CREATE VIEW (?:IF NOT EXISTS )?(\w+) AS [\s\S]*)$/i.exec(s); if (m) text[m[2].toLowerCase()] = m[1]; });
  const colsOf = (n) => rows('PRAGMA table_info(' + n + ')').map((c) => c.name.toLowerCase());
  const legacy = (n) => { db.run(text[n].replace(/CREATE VIEW (IF NOT EXISTS )?\w+/i, 'CREATE TEMP VIEW zz_legacy')); const c = colsOf('zz_legacy'); db.run('DROP VIEW temp.zz_legacy'); return c; };
  // every maker of a TEMP view under a legacy name
  const GE = need('goal_engine.js'), A = need('ad_callout.js'), DS = need('overlay/dashboard_docstatus.js');
  GE.install(db); const ens = ['c_invoice_v', 'c_payment_v'].map((n) => A.RUNTIME.M.ensureView(n)); DS.install(db, k.q); console.log = log;
  const NAMES = ['c_invoice_v', 'c_payment_v', 'rv_c_invoice', 'rv_unprocessed'], short = (n) => { const have = colsOf(n); return legacy(n).filter((c) => have.indexOf(c) < 0); };
  const pop = [...new Set(NAMES.concat(rows("SELECT lower(name) AS n FROM sqlite_temp_master WHERE type='view'").map((r) => r.n)))].filter((n) => text[n]);
  const res = pop.map((n) => ({ view: n, where: rows("SELECT 1 AS x FROM sqlite_temp_master WHERE lower(name)=?", [n]).length ? 'TEMP' : 'main', columns: colsOf(n).length, missing: short(n) }));
  res.forEach((r) => say('§COURSE_VIEWS view=' + r.view + ' in=' + r.where + ' columns=' + r.columns + ' legacy=' + legacy(r.view).length + ' missing=' + (r.missing.join(',') || 'none')));
  check('V1 every view under a legacy name has every column of legacy\'s', res.length >= 4 && ens.every(Boolean) && res.every((r) => !r.missing.length), { right: res.filter((r) => !r.missing.length).length, of: res.length });
  // Invoice Info, as the lookup of a Payment asks it
  global.__idmpDb = db; global.AdCallout = A; need('ad_display.js'); need('ad_infowin.js'); const IW = global.AdInfoWindow, def = IW.definition('C_Invoice', 11);
  const bad = def.cols.filter((c) => c.selectclause && c.selectclause !== '0').filter((c) => { try { db.exec(A.convertSql('SELECT ' + c.selectclause.replace(/@[^@]+@/g, 'NULL') + ' FROM ' + def.iw.fromclause + ' LIMIT 1')); return false; } catch (e) { return true; } }).map((c) => c.selectclause);
  check('V2 every column of Invoice Info resolves', def.cols.length > 5 && !bad.length, { columns: def.cols.length, unresolved: bad });
  const inv = rows("SELECT documentno AS d, c_invoice_id AS i FROM c_invoice WHERE ad_client_id=11 AND documentno IS NOT NULL ORDER BY c_invoice_id LIMIT 1")[0], disp = def.cols.filter((x) => x.isdisplayed === 'Y'), c = disp.filter((x) => x.columnname === 'DocumentNo')[0], at = 'c' + disp.indexOf(c);
  let hit = null; try { const b = IW.buildInfoSql(def, { AD_Client_ID: 11 }, [{ def: c, value: inv.d }], IW.hook('C_Invoice'), 11, disp); hit = IW.query(b.sql, b.params); } catch (e) { hit = e.message; }
  check('V3 Invoice Info finds the invoice by its number', Array.isArray(hit) && hit.length >= 1 && hit.every((r) => String(r[at]) === String(inv.d)) && hit.some((r) => Number(r.k) === Number(inv.i)), { asked: inv, got: hit });
  // V4 red control: the short view of before, laid over legacy's, must be caught by V1's judge
  db.run('CREATE TEMP VIEW IF NOT EXISTS rv_c_invoice AS SELECT c_invoice_id, grandtotal FROM c_invoice'); const caught = short('rv_c_invoice').length; db.run('DROP VIEW temp.rv_c_invoice');
  check('V4 red control: a short view of a legacy name is caught', caught > 0, { missing: caught });
  say('§COURSE_VIEWS verdict=' + (!judged ? 'INCONCLUSIVE' : failed ? 'FAIL' : 'PASS') + ' judged=' + judged + ' failed=' + failed); process.exit(failed ? 1 : 0);
})().catch((e) => { say('§COURSE_VIEWS verdict=INCONCLUSIVE crash ' + (e.stack || e)); process.exit(2); });
