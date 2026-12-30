#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-SEED-EQUAL (spec bim-compiler prompts/SQLiteIDEMPIERE.md §LF-WINDOWS-OFF). READ THE LOG: verdict = §SEED_EQUAL_VERDICT; the exit code alone is not evidence.
// THE ISSUE it proves/disproves: legacy holds three windows switched off (Subscription 316, Payroll Concept Catalog 53036, Payroll Movement 53042); the shipped seed holds them active, so the twin
//   would open three windows legacy refuses to open. After the boot overlay the three read 'N', the window loader gives nothing for them (what a user gets) and still gives the control window,
//   no other window changes, a 2nd boot sets nothing, and the hashed patch is not edited.
// Breaks (MUST exit 1): SEED_EQUAL_BREAK=1 (the overlay skips its statements).
'use strict';
var path = require('path'), C = require('./dd_common.js');
var judged = 0, fails = 0, log = console.log, OFF = [316, 53036, 53042], CONTROL = 143;
function check(n, ok, info) { judged++; if (!ok) fails++; log('  §SEED_EQUAL ' + n + ' ' + (ok ? 'PASS' : 'FAIL') + (info ? ' ' + JSON.stringify(info) : '')); }
(async function () {
  var H = await C.boot(), OV = require(path.join(C.ERP, 'ad_seed_equal_overlay.js')), P = require(path.join(C.ERP, 'ad_parser.js'));
  var one = function (sql) { return H.one(sql); }, BRK = !!process.env.SEED_EQUAL_BREAK;
  var state = function () { return H.q('SELECT ad_window_id AS id, isactive AS a FROM ad_window WHERE ad_window_id IN (' + OFF.join(',') + ') ORDER BY 1').map(function (r) { return r.id + ':' + r.a; }).join(' '); };
  // T0 = the wiring: the SHIPPED kernel boot (erp/ws_kernel.js, what the web-service side and the bridge gate run) applies the overlay by itself. Its own database, read once.
  if (!global.window) global.window = {};
  if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
  var _l0 = console.log, bootLine = ''; console.log = function (m) { if (/^§SEED_EQUAL_OVERLAY/.test(String(m))) bootLine = String(m); };
  var k; try { k = await require(path.join(C.ERP, 'ws_kernel.js')).load(); } finally { console.log = _l0; }
  var bootState = k.q('SELECT ad_window_id AS id, isactive AS a FROM ad_window WHERE ad_window_id IN (' + OFF.join(',') + ') ORDER BY 1', []).map(function (r) { return r.id + ':' + r.a; }).join(' ');
  var others0 = Number(one("SELECT COUNT(*) AS c FROM ad_window WHERE isactive='Y' AND ad_window_id NOT IN (" + OFF.join(',') + ')').c), rows = Number(one('SELECT COUNT(*) AS c FROM ad_window WHERE ad_window_id IN (' + OFF.join(',') + ')').c);
  log('§SEED_EQUAL_FIXTURE rows_present=' + rows + ' of=' + OFF.length + ' seed_state=[' + state() + '] after_kernel_boot=[' + bootState + '] other_active_windows=' + others0);
  if (rows !== OFF.length) { log('§SEED_EQUAL_VERDICT INCONCLUSIVE judged=0 reason=the seed does not hold the three windows (nothing to judge)'); process.exit(1); }
  if (state().indexOf(':N') >= 0) { log('§SEED_EQUAL_VERDICT INCONCLUSIVE judged=0 reason=the test boot already holds one of the three as N (the seed changed: nothing to repair here)'); process.exit(1); }
  check('T0 the shipped kernel boot applies the overlay (ws_kernel.js)', (BRK || /set=3 /.test(bootLine)) && OFF.every(function (id) { return bootState.indexOf(id + ':N') >= 0; }), { after_kernel_boot: bootState, boot_line: bootLine.slice(0, 60) });
  var win = function (id) { var _l = console.log; console.log = function () {}; try { return P.getWindow(H.db, id); } finally { console.log = _l; } };
  var openBefore = OFF.filter(function (id) { return !!win(id); }).length;
  var r1 = OV.ensure(H.db, { breakIt: BRK });
  check('T1 the three windows read N', OFF.every(function (id) { return state().indexOf(id + ':N') >= 0; }), { state: state(), set: r1.set });
  var openAfter = OFF.filter(function (id) { return !!win(id); });
  check('T2 the loader gives nothing for them (a user cannot open them), and they opened before', openBefore === OFF.length && openAfter.length === 0, { opened_before: openBefore, still_open: openAfter });
  var ctl = win(CONTROL);
  check('T3 the control window still opens', !!(ctl && ctl.tabs && ctl.tabs.length), { window: CONTROL, tabs: ctl && ctl.tabs ? ctl.tabs.length : 0 });
  var others1 = Number(one("SELECT COUNT(*) AS c FROM ad_window WHERE isactive='Y' AND ad_window_id NOT IN (" + OFF.join(',') + ')').c);
  check('T4 no other window changed', others1 === others0, { before: others0, after: others1 });
  var r2 = OV.ensure(H.db);
  check('T5 idempotent (2nd run sets 0)', r2.set === 0 || BRK, { set2: r2.set });
  var main = require('child_process').execSync('git -C ' + JSON.stringify(path.join(C.ERP, '..')) + ' diff --quiet origin/main -- erp/patches/ad_seed.db.sql && echo same || echo changed').toString().trim();
  check('T6 hashed patch untouched (team base hash)', main === 'same', { patch: main });
  log('§SEED_EQUAL_VERDICT ' + (fails ? 'FAIL' : 'PASS') + ' judged=' + judged + ' failed=' + fails + (BRK ? ' (SEED_EQUAL_BREAK=1: FAIL expected)' : ''));
  process.exit(fails ? 1 : 0);
})().catch(function (e) { log('§SEED_EQUAL_VERDICT FAIL harness ' + (e && e.stack || e)); process.exit(1); });
