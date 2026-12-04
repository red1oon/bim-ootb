#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-SQL-LENS step 1, the REAL PAGE half (bim-compiler prompts/SQL_DOCTOR.md §D11.2/§D11.3). READ THE LOG: every verdict is a §LENS-P line; INCONCLUSIVE when nothing was judged.
// The node witness judged the recorder on the doctor's books with the node build of sql.js. HERE the real ERP page (headless Chromium, software GL, the FTS5 sql.js build the page ships) runs a real user action with the lens loaded BEFORE the page boots.
// CLAIMS (each names the defect it would expose):
//   P1 calibration: how THIS build nests run-with-args / each / iterateStatements (the page's build calls the public prepare inside run-with-args and each; measured, not assumed)
//   P2 the lens hooked the FACTORY: >= 1 instance made by the page's own boot is attached (classes, instances printed)                               -> "the lens never saw the page's sql.js"
//   P3 the action (open Sales Order, open its first record, open the Order Line tab): recorded == the INDEPENDENT count (a counting wrapper installed BEFORE the lens)        -> "the lens drops or double-counts a call"
//   P4 the tables the AD says the OPENED tabs read (ad_tab -> ad_table) are named by captured statements                                           -> "the lens misses what the screen read"
//   P5 read-only: the page database's bytes are unchanged by a lens-ON read action; the whole action runs OFFLINE (the browser context is offline, zero network requests after load)  -> "the lens writes / the loop needs the network"
//   P6 the call site of sampled entries names a file of erp/ and a line that exists                                                                  -> "the call-site link is empty or wrong"
// MUTANT (LENS_MUTANT=noskip|dropexec): a copy of sql_lens.js with ONE rewrite (must match once, else NOT-APPLIED); P3 must then FAIL (the witness can report its own failure).
//   P3b the nested block (run-with-args, each with a nested lookup in its callback) is recorded exactly once each, no inner prepare, the nested lookup captured   -> "the dedupe double-counts or hides a nested lookup on the real build"
// Command: node erp/tests/witness_sql_lens_page.js 2>&1 | tee /tmp/lens_logs/page.log      (LENS_MUTANTS=1 also runs both mutants as children)
'use strict';
var fs = require('fs'), path = require('path'), http = require('http'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
var ROOT = path.join(__dirname, '..', '..'), J = JSON.stringify, MUT = process.env.LENS_MUTANT || '';
var PW; try { PW = require(require(path.join(ROOT, 'witness_kit', 'paths.js')).nodeModule('playwright')); } catch (e) { console.log('§LENS_PAGE_WITNESS INCONCLUSIVE playwright not found: ' + e.message); process.exit(2); }
var MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.db': 'application/octet-stream', '.css': 'text/css', '.wasm': 'application/wasm', '.sql': 'text/plain' };
var ALL = { judged: 0, failed: 0 }, say = function (m) { console.log('§LENS-P ' + m); };
function check(key, rule, ok, info) { ALL.judged++; if (!ok) ALL.failed++; say(key + ' ' + rule + ' -> ' + (ok ? 'PASS' : 'FAIL') + (info !== undefined ? ' ' + J(info) : '')); }
function lensSource() {
  var src = fs.readFileSync(path.join(ROOT, 'erp', 'sql_lens.js'), 'utf8'); if (!MUT) return { file: path.join(ROOT, 'erp', 'sql_lens.js'), applied: true };
  var rw = { noskip: ["if (m === 'prepare' && L.skip === this) { L.skip = null; return orig.apply(this, arguments); }", ''], dropexec: ["var METHODS = ['exec', 'run', 'prepare', 'each', 'iterateStatements'];", "var METHODS = ['run', 'prepare', 'each', 'iterateStatements'];"] }[MUT];
  var n = rw ? src.split(rw[0]).length - 1 : 0; if (n !== 1) { say('MUTANT ' + MUT + ' NOT-APPLIED (matches ' + n + ')'); process.exit(4); }
  var f = path.join(os.tmpdir(), 'sql_lens_mutant_' + MUT + '.js'); fs.writeFileSync(f, src.replace(rw[0], rw[1])); return { file: f, applied: true };
}
var INIT = function () {   // runs in the page BEFORE any script: the counting layer goes under the lens (the lens's factory wrapper attaches AFTER the counting wrapper has run)
  var C = window.__LC = { exec: 0, run: 0, runArgs: 0, prepare: 0, each: 0, iterate: 0 }, M = ['exec', 'run', 'prepare', 'each', 'iterateStatements'], seen = new WeakSet(); window.__instances = 0;
  function counting(SQL) { window.__instances++; var P = SQL.Database.prototype; if (seen.has(P)) return; seen.add(P); var o = {}; M.forEach(function (m) { o[m] = P[m]; });
    P.exec = function () { C.exec++; return o.exec.apply(this, arguments); }; P.run = function (s, a) { C.run++; if (a) C.runArgs++; return o.run.apply(this, arguments); }; P.prepare = function () { C.prepare++; return o.prepare.apply(this, arguments); };
    P.each = function () { C.each++; return o.each.apply(this, arguments); }; P.iterateStatements = function () { C.iterate++; return o.iterateStatements.apply(this, arguments); }; }
  var cur; Object.defineProperty(window, 'initSqlJs', { configurable: true, enumerable: true, get: function () { return cur; }, set: function (v) {
    var real = v, w = function () { return real.apply(this, arguments).then(function (SQL) { counting(SQL); return SQL; }); }; Object.keys(real).forEach(function (k) { w[k] = real[k]; });
    Object.defineProperty(window, 'initSqlJs', { value: w, writable: true, configurable: true, enumerable: true }); window.SqlLens.hookFactory(window); window.SqlLens.on({ cap: 500000 }); } });
};
(async function () {
  var ls = lensSource();
  var srv = await new Promise(function (r) { var s = http.createServer(function (req, res) { var p = decodeURIComponent(req.url.split('?')[0]); fs.readFile(path.join(ROOT, p), function (e, b) { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); res.end(b); }); }); s.listen(0, function () { r(s); }); }), port = srv.address().port;
  var base = 'http://localhost:' + port + '/erp/idempiere.html?seed=ad_seed.db&login=GardenAdmin';
  var br = await PW.chromium.launch({ headless: true, args: ['--disable-gpu'] }), ctx = await br.newContext({ viewport: { width: 1280, height: 900 } }), pg = await ctx.newPage(), errs = [], reqAfter = [], offline = false;
  pg.on('pageerror', function (e) { errs.push(e.message); }); pg.on('request', function (r) { if (offline && !/^(data|blob):/.test(r.url())) reqAfter.push(r.url()); });
  await pg.addInitScript({ path: ls.file }); await pg.addInitScript(INIT);
  await pg.goto(base, { waitUntil: 'networkidle', timeout: 90000 });
  await pg.waitForFunction(function () { return window.__idmpFieldHelp && window.__idmpFieldHelp.menu().windows.length > 0 && document.querySelector('#idmp-tree .idmp-row'); }, null, { timeout: 60000 });
  // P1 calibration on a scratch database (counted by the counting layer, then removed from both the counters and the lens)
  var NEST = await pg.evaluate(function () { var C = window.__LC, snap = JSON.parse(JSON.stringify(C)), db = new window.SQL.Database(); db.run('CREATE TABLE cal(x)'); db.run('INSERT INTO cal VALUES (1)');
    var p0 = C.prepare; db.run('INSERT INTO cal VALUES (?)', [2]); var r = C.prepare - p0; p0 = C.prepare; db.each('SELECT x FROM cal', function () {}, function () {}); var e = C.prepare - p0;
    p0 = C.prepare; var it = db.iterateStatements('SELECT 1; SELECT 2'), n = 0; try { var q = it.next(); while (q && !q.done) { q.value.step(); q.value.free(); q = it.next(); } n = C.prepare - p0; } catch (x) { n = -1; } db.close(); Object.keys(snap).forEach(function (k) { C[k] = snap[k]; }); return { run: r, each: e, iterate: n < 0 ? 0 : n }; });
  say('P1 calibration nested_prepare_per_call run_with_args=' + NEST.run + ' each=' + NEST.each + ' iterateStatements=' + NEST.iterate);
  var boot = await pg.evaluate(function () { return { instances: window.__instances, classes: window.SqlLens.stats().classes, on: window.SqlLens.isOn(), recordedAtBoot: window.SqlLens.count() }; });
  check('P2', 'the page\'s own boot made instances the lens attached (lens loaded first, factory hooked)', boot.on && boot.instances >= 1 && boot.classes >= 1 && boot.recordedAtBoot > 0, boot);
  // the action, OFFLINE, on a lens-ON page; the db bytes are hashed before and after
  var h0 = await pg.evaluate(function () { var b = window.__idmpDb.export(); var s = 0; for (var i = 0; i < b.length; i += 997) s = (s * 31 + b[i]) | 0; return { len: b.length, sum: s }; });
  await ctx.setOffline(true); offline = true;
  await pg.evaluate(function () { window.SqlLens.clear(); var C = window.__LC; Object.keys(C).forEach(function (k) { C[k] = 0; }); });
  var did = await pg.evaluate(function () { var f = document.getElementById('idmp-menu-filter'); f.value = 'Sales Order'; f.dispatchEvent(new Event('input', { bubbles: true })); return new Promise(function (res) { setTimeout(function () { var r = [].find.call(document.querySelectorAll('#idmp-tree .idmp-row.leaf'), function (e) { return e.offsetParent && /^\W*Sales Order\W*$/.test(e.textContent.trim()); }); if (r) r.click(); res(!!r); }, 600); }); });
  await pg.waitForSelector('#idmp-content tr[data-ad-record]', { timeout: 30000 }).catch(function () {}); await pg.waitForTimeout(1500);
  await pg.evaluate(function () { var r = document.querySelector('#idmp-content tr[data-ad-record]'); if (r) { window.__openedId = r.getAttribute('data-ad-record'); r.click(); } }); await pg.waitForTimeout(2500);
  await pg.evaluate(function () { var f = document.querySelector('#idmp-form, .idmp-form'); window.__openedId = f ? f.getAttribute('data-ad-record') : (window.__openedId || null); window.__openedTable = f ? String(f.getAttribute('data-ad-table') || '').toLowerCase() : null; });
  await pg.evaluate(function () { var t = [].find.call(document.querySelectorAll('#idmp-tabstrip .idmp-adtab'), function (e) { return /^Order Line$/.test(e.textContent.trim()); }); if (t) t.click(); }); await pg.waitForTimeout(2500);
  var nestedBlock = await pg.evaluate(function () { var db = new window.SQL.Database(); db.run('CREATE TABLE n1(x)'); db.run('CREATE TABLE n2(y)'); for (var i = 0; i < 5; i++) db.run('INSERT INTO n1 VALUES (?)', [i]); db.run('INSERT INTO n2 VALUES (7)'); var inner = 0;
    db.each('SELECT x FROM n1 WHERE x < ?', [3], function () { db.exec('SELECT y FROM n2'); inner++; }, function () {}); db.each('SELECT x FROM n1', function () {}, function () {}); db.close(); return { inner: inner }; });
  say('DEBUG after clicks: ' + J(await pg.evaluate(function () { var f = document.querySelector('#idmp-form, .idmp-form'); return { openedId: window.__openedId || null, rows: document.querySelectorAll('#idmp-content tr[data-ad-record]').length, formRecord: f ? f.getAttribute('data-ad-record') : null, formTable: f ? f.getAttribute('data-ad-table') : null, status: (document.getElementById('idmp-status-main') || {}).textContent }; })));
  var res = await pg.evaluate(function (nest) { var C = window.__LC, L = window.SqlLens, st = L.stats(), ents = L.entries(), exp = C.exec + C.run + C.each + C.iterate + (C.prepare - (nest.run ? C.runArgs : 0) - (nest.each ? C.each : 0) - (nest.iterate ? C.iterate : 0));
    var tb = {}; ents.forEach(function (e) { e.tables.forEach(function (t) { tb[t] = 1; }); });
    var win = (function () { var r = window.__idmpDb.exec("SELECT DISTINCT lower(t.tablename) FROM ad_tab tb JOIN ad_table t ON t.ad_table_id=tb.ad_table_id WHERE tb.ad_window_id=143 AND tb.name IN ('Order','Order Line')"); return r.length ? r[0].values.map(function (v) { return v[0]; }) : []; })();
    var sample = ents.filter(function (e) { return e.site && e.site.length; }).filter(function (e, i) { return i % Math.max(1, Math.floor(ents.length / 20)) === 0; }).slice(0, 20).map(function (e) { return e.site[0]; });
    var b = window.__idmpDb.export(), s = 0; for (var i = 0; i < b.length; i += 997) s = (s * 31 + b[i]) | 0;
    var oid = window.__openedId, otab = window.__openedTable || 'c_order', strongHits = oid ? L.touching(otab, oid, { strong: true }) : [], cand = ents.filter(function (e) { return e.site && e.site.length >= 2; }), pick2 = cand.filter(function (e, i) { return i % Math.max(1, Math.floor(cand.length / 20)) === 0; }).slice(0, 20), H = L.helpers(3);
    var rec = { openedId: oid, table: otab, strong: strongHits.length, strongReads: strongHits.filter(function (h) { return /^\s*(select|with)\b/i.test(h.entry.sql); }).length, strongRules: strongHits.slice(0, 3).map(function (h) { return h.rules.join(''); }) };
    var callers = pick2.map(function (e) { var c = L.caller(e, 3, H); return { frame: c.frame, index: c.index, all: c.all_helpers, prev: c.index > 0 ? (e.site[c.index - 1].fn || '') : '', tables: e.tables }; }), ctl = pick2.map(function (e) { return { frame: L.caller(e, 1e9).frame }; }), helperFrames = Object.keys(H).length;
    return { rec: rec, callers: callers, ctl: ctl, helperFrames: helperFrames, recorded: st.statements, expected: exp, count: JSON.parse(JSON.stringify(C)), dropped: st.dropped, bytes: st.bytes, ms_in_db: st.ms_in_db, tables: Object.keys(tb).length, adTables: win, missing: win.filter(function (t) { return !tb[t]; }), sample: sample, db: { len: b.length, sum: s },
      nested: { runArgsRec: ents.filter(function (e) { return e.kind === 'run' && /^INSERT INTO n1/.test(e.sql) && e.params; }).length, eachRec: ents.filter(function (e) { return e.kind === 'each'; }).length, innerExecRec: ents.filter(function (e) { return e.kind === 'exec' && /FROM n2/.test(e.sql); }).length, innerPrepareRec: ents.filter(function (e) { return e.kind === 'prepare' && /FROM n1/.test(e.sql); }).length },
      byKind: ents.reduce(function (o, e) { o[e.kind] = (o[e.kind] || 0) + 1; return o; }, {}), statusTabs: [].map.call(document.querySelectorAll('#idmp-tabstrip .idmp-adtab'), function (e) { return e.textContent.trim(); }).join(',') }; }, NEST);
  say('ACTION did_click_menu=' + did + ' recorded=' + res.recorded + ' bytes=' + res.bytes + ' ms_in_db=' + res.ms_in_db + ' tabs=' + res.statusTabs + ' requests_while_offline=' + reqAfter.length);
  if (!res.recorded || !did) { say('P3 INCONCLUSIVE nothing was judged: ' + J({ recorded: res.recorded, clicked: did })); ALL.failed++; }
  else {
    check('P3', 'recorded == the independent count (nesting measured in P1)', res.recorded === res.expected && res.dropped === 0, { recorded: res.recorded, expected: res.expected, count: res.count, byKind: res.byKind, mutant: MUT || null });
    check('P4', 'the tables the AD says the opened tabs (Order, Order Line) read are named by captured statements', res.adTables.length >= 2 && res.missing.length === 0, { adTables: res.adTables, missing: res.missing, tables: res.tables });
    var ext = reqAfter.filter(function (u) { return u.indexOf('http://localhost:' + port + '/') !== 0; }), lensReq = reqAfter.filter(function (u) { return /lens/i.test(u); });
    check('P5', 'read-only: the page database is unchanged by the lens-ON action; the lens made no request and nothing crossed to another origin (the page lazily loads its OWN same-origin files, ' + (reqAfter.length - ext.length) + ' here, with or without the lens)', res.db.len === h0.len && res.db.sum === h0.sum && ext.length === 0 && lensReq.length === 0, { before: h0, after: res.db, cross_origin: ext.slice(0, 3), lens_requests: lensReq.length, same_origin: reqAfter.length - ext.length });
    check('P3b', 'the scripted nested block (5 run-with-args, 2 each, ' + nestedBlock.inner + ' nested exec) is recorded exactly: 5 runs with args + 2 each + the nested exec, no inner prepare', res.nested && res.nested.runArgsRec === 5 && res.nested.eachRec === 2 && res.nested.innerExecRec === nestedBlock.inner && res.nested.innerPrepareRec === 0, res.nested);
    // P7 the record view on the real page: the strong statements of the record the user opened include a read
    check('P7', 'touching(<the opened record\'s table>, <its id>, strong) returns statements, including a read, on the real page', !!res.rec.openedId && res.rec.strong >= 1 && res.rec.strongReads >= 1, res.rec);
    // P8 the caller (first non-helper frame) sits on a call expression at its own line:column, is not itself a raw sql.js call; the control without the helper skip fails; the link resolves
    var OR = require('./lens_site_oracle.js'), judge = function (items) { var fails = []; items.forEach(function (c) { var j = OR.judge(ROOT, c); if (!j.ok) fails.push({ file: c.frame.file, line: c.frame.line, why: j.why, text: j.text }); }); return fails; };
    var f1 = judge(res.callers), f2 = judge(res.ctl.map(function (x) { return { frame: x.frame, all: false, prev: '', tables: [] }; })), bad = res.callers.filter(function (c) { var w = OR.read(ROOT, c.frame); return !w || c.frame.line < 1 || c.frame.line > w.ls.length; }).length;
    check('P8', 'the caller of ' + res.callers.length + ' sampled statements is a real call site (helper frames skipped by fan-in/fan-out: ' + res.helperFrames + ')', res.callers.length > 0 && f1.length === 0, { fails: f1.slice(0, 3), helperFrames: res.helperFrames });
    check('P8b', 'control: without the helper skip a quarter or more of the same sample fails', f2.length >= Math.ceil(res.ctl.length / 4) && f2.length > f1.length, { failsWithoutSkip: f2.length, of: res.ctl.length });
    check('P8c', 'every sampled caller\'s file exists under the root at a line that exists (the vscode:// link target)', bad === 0 && res.callers.length > 0, { bad: bad });
    var okSite = res.sample.length > 0 && res.sample.every(function (s) { return /^erp\//.test(s.file) && s.line > 0; }); check('P6', 'sampled call sites name a file of erp/ and a line', okSite, res.sample.slice(0, 3));
  }
  say('page errors=' + errs.length + (errs.length ? ' ' + errs.slice(0, 2).join(' | ') : '')); await br.close(); srv.close();
  console.log('§LENS_PAGE_WITNESS mutant=' + (MUT || 'none') + ' judged=' + ALL.judged + ' failed=' + ALL.failed + ' VERDICT ' + (ALL.judged === 0 ? 'INCONCLUSIVE' : (ALL.failed ? 'FAIL' : 'PASS')));
  if (!MUT && process.env.LENS_MUTANTS === '1' && ALL.failed === 0) { var bad = 0; ['noskip', 'dropexec'].forEach(function (m) { var r = cp.spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { LENS_MUTANT: m }), encoding: 'utf8', timeout: 240000 }), p3 = /§LENS-P P3 .* -> FAIL/.test(r.stdout || ''); console.log('§LENS_MUTANT ' + m + ' exit=' + r.status + ' P3_failed=' + p3 + ' verdict=' + (r.status === 1 && p3 ? 'CAUGHT' : 'MISSED')); if (!(r.status === 1 && p3)) bad++; }); console.log('§LENS_MUTANTS_DONE missed=' + bad); if (bad) process.exit(1); }
  process.exit(ALL.judged === 0 ? 2 : (ALL.failed ? 1 : 0));
})().catch(function (e) { process.stderr.write('§LENS_PAGE_WITNESS CRASH ' + (e && e.stack || e) + '\n'); process.exit(3); });
