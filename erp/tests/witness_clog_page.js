#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-LOG-LEVELS-PAGE (bim-compiler prompts/SQL_DOCTOR.md §D12.1, U0 in the REAL page). READ THE LOG: every verdict is a §CLP line, the exit code is not the evidence.
// THE ISSUE: erp/tests/witness_clog.js proves the logger in node; a claim is not proven until driven in the page (SQL_DOCTOR.md trap 1). Claims:
//   P1 LOADED   the real idempiere.html has ONE window.CLog, starts at legacy's default WARNING on a fresh profile, page errors = 0
//   P2 PORTED   the 7 import processes are registered AND their class loggers live on the page's ONE CLog (org.compiere.process.Import*), so a ported log.warning reaches the user's log
//   P3 PERSIST  CLogMgt.saveLevel('INFO') writes localStorage idmp.ini.TraceLevel; after a RELOAD the page starts at INFO (AboutWindow.setTraceLevel -> Ini.saveProperties, read back at start)
//   P4 BUFFER   at INFO a warning on ImportInventory's logger is one Errors-tab row [DateTime, WARNING, ImportInventory.doIt, msg, '', null]; at WARNING the buffer keeps nothing (legacy's INFO gate)
//   MUTANT      the page served WITHOUT the clog.js tag must FAIL P1/P2 (the processes refuse to load without their logger: a missing script fails loudly, never silently)
// Command: node erp/tests/witness_clog_page.js 2>&1 | tee /tmp/doctor_logs/witness_clog_page.log
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ERP = path.join(__dirname, '..'), ROOT = path.join(ERP, '..'), say = (s) => process.stdout.write(s + '\n');
const T = { judged: 0, failed: 0 };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.db': 'application/octet-stream', '.css': 'text/css', '.wasm': 'application/wasm', '.sql': 'text/plain', '.png': 'image/png' };
const serve = (mutate) => new Promise((r) => { const s = http.createServer((req, res) => { const p = decodeURIComponent(req.url.split('?')[0]); fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { res.writeHead(404); res.end(); return; }
  if (mutate && p === '/erp/idempiere.html') b = Buffer.from(mutate(b.toString('utf8')));
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); res.end(b); }); }); s.listen(0, () => r(s)); });
const IMPORTS = ['ImportBankStatement', 'ImportGLJournal', 'ImportInventory', 'ImportInvoice', 'ImportOrder', 'ImportPayment', 'ImportProduct'].map((c) => 'org.compiere.process.' + c);
async function probe(PW, port, tag, withReload) {
  const br = await PW.chromium.launch({ headless: true }), ctx = await br.newContext(), pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(String(e.message).slice(0, 200)));
  await pg.goto('http://localhost:' + port + '/erp/idempiere.html?seed=ad_seed.db', { waitUntil: 'networkidle', timeout: 90000 });
  await pg.waitForSelector('#idmp-login-clients .idmp-login-user', { timeout: 60000 }).catch(() => {});
  const a = await pg.evaluate((IM) => { const C = window.CLog, P = window.AdProcess;
    return { has: !!(C && C.CLogMgt), level: C && C.CLogMgt.getLevel().getName(), stored: localStorage.getItem('idmp.ini.TraceLevel'),
      registered: IM.filter((c) => P && P.JAVA && P.JAVA[c]).length, loggers: C ? IM.filter((c) => C.CLogMgt.getLoggerNames().indexOf(c) >= 0).length : 0 }; }, IMPORTS);
  let b = null, c = null;
  if (withReload) {
    c = await pg.evaluate(() => { const C = window.CLog, lg = C.CLogger.getCLogger('org.compiere.process.ImportInventory');
      C.CLogErrorBuffer.resetBuffer(false); lg.logp(C.Level.WARNING, null, 'doIt', 'No Product=1'); const atWarning = C.CLogErrorBuffer.getRecords(false).length;
      C.CLogMgt.saveLevel('INFO'); lg.logp(C.Level.WARNING, null, 'doIt', 'No Product=1'); const rows = C.CLogErrorBuffer.getLogData(false);
      return { atWarning, rows, stored: localStorage.getItem('idmp.ini.TraceLevel') }; });
    await pg.reload({ waitUntil: 'networkidle', timeout: 90000 });
    await pg.waitForSelector('#idmp-login-clients .idmp-login-user', { timeout: 60000 }).catch(() => {});
    b = await pg.evaluate(() => ({ level: window.CLog && window.CLog.CLogMgt.getLevel().getName(), stored: localStorage.getItem('idmp.ini.TraceLevel') }));
  }
  await br.close();
  return { a, b, c, errs };
}
function check(key, rule, ok, info) { T.judged++; if (!ok) T.failed++; say('  §CLP-CHECK key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + ' got=' + JSON.stringify(info).slice(0, 400)); return ok; }
(async () => {
  let PW; try { PW = require(require('../../witness_kit/paths.js').nodeModule('playwright')); } catch (e) { say('§CLP verdict=INCONCLUSIVE judged=0 why=' + e.message); process.exit(2); }
  const real = await serve(null), r = await probe(PW, real.address().port, 'real', true); real.close();
  say('§CLP-RUN page=real ' + JSON.stringify({ a: r.a, b: r.b, errs: r.errs.length }));
  check('P1-loaded', 'one window.CLog, fresh profile at legacy default WARNING (nothing stored), page errors 0', r.a.has && r.a.level === 'WARNING' && r.a.stored === null && r.errs.length === 0, { a: r.a, errs: r.errs });
  check('P2-ported', 'the 7 import processes are registered and each has its class logger on the page\'s CLog', r.a.registered === 7 && r.a.loggers === 7, r.a);
  const row = (r.c && r.c.rows[0]) || [];
  check('P4-buffer', 'at WARNING the buffer keeps nothing; at INFO one row [time, WARNING, ImportInventory.doIt, No Product=1, \'\', null]', r.c && r.c.atWarning === 0 && r.c.rows.length === 1 && row[1] === 'WARNING' && row[2] === 'ImportInventory.doIt' && row[3] === 'No Product=1' && row[4] === '' && row[5] === null, r.c);
  check('P3-persist', 'saveLevel(INFO) wrote idmp.ini.TraceLevel=INFO and the RELOADED page starts at INFO', r.c && r.c.stored === 'INFO' && r.b && r.b.level === 'INFO' && r.b.stored === 'INFO', { c: r.c && r.c.stored, b: r.b });
  // MUTANT: the page without the clog.js tag
  const before = { j: T.judged, f: T.failed };
  const mut = await serve((h) => h.replace(/<script src="clog\.js\?v=[0-9a-f]+"><\/script>\n?/, '')), m = await probe(PW, mut.address().port, 'mutant', false); mut.close();
  const mutCaught = !(m.a.has && m.errs.length === 0) || m.a.registered !== 7;
  say('§CLP-MUTANT no-clog-tag caught=' + (mutCaught ? 'Y' : 'N') + ' ' + JSON.stringify({ a: m.a, errs: m.errs.slice(0, 3) }));
  T.judged = before.j; T.failed = before.f;
  const V = !T.judged ? 'INCONCLUSIVE' : (T.failed || !mutCaught) ? 'FAIL' : 'PASS';
  say('§CLP verdict=' + V + ' judged=' + T.judged + ' failed=' + T.failed + ' mutant=' + (mutCaught ? 1 : 0) + '/1');
  process.exit(V === 'PASS' ? 0 : 1);
})().catch((e) => { say('§CLP verdict=FAIL threw: ' + (e && (e.stack || e.message))); process.exit(1); });
