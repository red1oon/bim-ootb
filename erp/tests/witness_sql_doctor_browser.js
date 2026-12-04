#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-SQL-DOCTOR-BROWSER (bim-compiler prompts/SQL_DOCTOR.md §D10.4 S2, risk (d) of §D9.2). READ THE LOG: §DOCB lines; the exit code is not the evidence. INCONCLUSIVE when nothing was judged.
// THE ISSUE: the node witness loads the doctor library with createRequire; the PAGE has no require: it fetches sql/doctor/*.js and wraps it in a function, and has performance.now but no process.hrtime.
//   If that path breaks, the process works in every witness and fails for the one user who matters. This runs the SAME plugin chunk in a real headless Chromium against the real seed
//   (erp/ad_seed.db through sql.js in the page) and asserts the SAME answer the node witness got: ran/skipped/found counts equal the node library's, and no write path is touched.
// Headless, one page, served from this tree on an own port, closed at the end (no GPU, no bake). Command: node erp/tests/witness_sql_doctor_browser.js 2>&1 | tee /tmp/doctor_logs/browser.log
'use strict';
var path = require('path'), cp = require('child_process'), http = require('http');
var P = require('../../witness_kit/paths.js'), ROOT = path.join(__dirname, '..', '..'), PORT = Number(process.env.DOCB_PORT || 8001);
function say(s) { console.log(s); }
var judged = 0, failed = 0;
function check(key, rule, ok, info) { judged++; if (!ok) failed++; say('  §DOCB-CHECK key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + JSON.stringify(info))); }
(async function () {
  var pw; try { pw = require(P.nodeModule('playwright')); } catch (e) { say('§DOCB verdict=INCONCLUSIVE judged=0 why=' + e.message); process.exit(2); }
  // the node side's answer for the same books: the node witness's library run, computed here from the same files
  var C = require('../../sql/doctor/checks.js'), fs = require('fs'), initSqlJs = require('../sqljs/sql-wasm.js');
  var SQLn = await initSqlJs({ wasmBinary: fs.readFileSync(path.join(ROOT, 'erp', 'sqljs', 'sql-wasm.wasm')) }), dbn = new SQLn.Database(fs.readFileSync(path.join(ROOT, 'erp', 'ad_seed.db')));   // the SAME bytes the page fetches (the kernel's K.load adds boot overlays: different books)
  function qn(sql, p) { var st = dbn.prepare(sql), rows = []; try { st.bind(p || []); while (st.step()) rows.push(st.getAsObject()); } finally { st.free(); } return rows; }
  var lib = C.run({ query: qn, __dict: null }, { asOf: '2026-12-03', stuckDays: 30 }), want = {};
  lib.ran.forEach(function (r) { want[r.id] = r.verdict + ':' + r.judged + ':' + r.found; });
  var srv = cp.spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
  await new Promise(function (res) { var t = 0; (function ping() { http.get({ host: '127.0.0.1', port: PORT, path: '/erp/plugins/builtins.json' }, function (r) { r.resume(); res(); }).on('error', function () { if (++t > 50) res(); else setTimeout(ping, 100); }); })(); });
  var br = await pw.chromium.launch({ headless: true }), out = null, logs = [];
  try {
    var pg = await br.newPage(); pg.on('console', function (m) { logs.push(m.text()); }); pg.on('pageerror', function (e) { logs.push('PAGEERROR ' + e.message); });
    await pg.goto('http://127.0.0.1:' + PORT + '/erp/plugins/builtins.json');   // any same-origin document: the page under test is the module graph, not a UI
    out = await pg.evaluate(async function () {
      var r = { notNode: typeof process === 'undefined' || !process.versions || !process.versions.node, hasRequire: typeof require !== 'undefined' };
      var S = await import('/erp/sqljs/sql-wasm.js').catch(function () { return null; });
      await new Promise(function (res, rej) { var s = document.createElement('script'); s.src = '/erp/sqljs/sql-wasm.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
      var SQL = await window.initSqlJs({ locateFile: function (f) { return '/erp/sqljs/' + f; } });
      var buf = new Uint8Array(await (await fetch('/erp/ad_seed.db')).arrayBuffer()), db = new SQL.Database(buf);
      function q(sql, p) { var st = db.prepare(sql), rows = []; try { st.bind(p || []); while (st.step()) rows.push(st.getAsObject()); } finally { st.free(); } return rows; }
      var M = await import('/erp/plugins/sql_doctor_process.mjs'), Cls = null, writes = 0;
      await M.activate({ process: { defineProcess: function (name, factory) { function Svr() { this.logs = []; } Svr.prototype.addLog = function (a, b, c, msg, t, i) { if (arguments.length === 1) { msg = a; t = 0; i = 0; } this.logs.push({ msg: msg, tableId: t || 0, recordId: i || 0 }); };
        Svr.prototype.getParameter = function () { return this.params; }; Svr.prototype.get_TrxName = function () { return this.trx; }; Svr.prototype.getProcessInfo = function () { return this.pi || (this.pi = {}); };
        var C0 = factory(Svr); if (name === 'org.kernel.doctor.SQLDoctor') Cls = C0; } } });   // the bundle defines TWO classes since §D11.18 (the doctor + Blame): this witness judges the doctor's
      var o = new Cls(); o.params = [{ getParameterName: function () { return 'AsOfDate'; }, getParameter: function () { return '2026-12-03'; } }];
      o.trx = { q: q, insert: function () { writes++; }, update: function () { writes++; }, del: function () { writes++; } };
      o.prepare(); var summary = o.doIt(), map = {};
      o.logs.forEach(function (l) { var m = /^\[([A-Z-]+)\] (CLEAN|FOUND|INCONCLUSIVE|CRASHED) judged=(\d+) found=(\d+)/.exec(l.msg || ''); if (m) map[m[1]] = m[2] + ':' + m[3] + ':' + m[4]; });
      r.summary = summary; r.map = map; r.lines = o.logs.length; r.writes = writes; r.zoom = o.logs.filter(function (l) { return l.tableId && l.recordId; }).length; r.skipped = o.logs.filter(function (l) { return /SKIPPED/.test(l.msg); }).map(function (l) { return l.msg; }); return r;
    });
  } catch (e) { say('§DOCB-CRASH ' + (e.stack || e.message)); failed++; judged++; }
  await br.close(); srv.kill();
  logs.filter(function (l) { return /§DOCTOR|PAGEERROR/.test(l); }).forEach(function (l) { say('§DOCB-PAGE ' + l.slice(0, 200)); });
  if (out) {
    say('§DOCB-RUN notNode=' + out.notNode + ' hasRequire=' + out.hasRequire + ' lines=' + out.lines + ' zoomLines=' + out.zoom + ' writes=' + out.writes + ' summary=' + out.summary);
    check('page-is-not-node', 'the module ran in a page with no process/require (the path a user takes)', out.notNode && !out.hasRequire, out);
    check('same-answer', 'per check, verdict:judged:found in the page equal the node library on the same seed (X of N = ' + Object.keys(want).length + ')', JSON.stringify(out.map) === JSON.stringify(want) && Object.keys(want).length > 0, { page: out.map, node: want });
    check('no-write', 'no insert/update/delete was called on the transaction', out.writes === 0, { writes: out.writes });
    check('zoom', 'findings carry a table + record to open (zoom pairs present)', out.zoom > 0, { zoom: out.zoom });
    check('skipped-said', 'the check that cannot run says so in the page too', out.skipped.length >= 1, out.skipped);
  }
  say('§DOCB verdict=' + (!judged ? 'INCONCLUSIVE' : failed ? 'FAIL' : 'PASS') + ' judged=' + judged + ' failed=' + failed);
  process.exit(failed || !judged ? 1 : 0);
})();
