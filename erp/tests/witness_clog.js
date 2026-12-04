#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-LOG-LEVELS (bim-compiler prompts/SQL_DOCTOR.md §D12.1, U0 the twin logger; TWIN CARDINAL RULE: same levels, default and buffer rules as legacy).
// READ THE LOG after every run: every verdict is a §CLOG line, the exit code is not evidence.
// The oracle is the legacy SOURCE, read by this file at run time (never numbers copied by hand): CLogMgt.java LEVELS, Ini.java DEFAULT_TRACELEVEL, CLogErrorBuffer.java LOG_SIZE /
// ERROR_SIZE / getColumnNames, ImportInventory.java's "No Product=" warning. Claims (each names the issue it proves or disproves):
//   L1 LEVELS   names, order and java.util.logging values == CLogMgt.LEVELS          (issue: a level invented, missing or out of order)
//   L2 DEFAULT  no stored level -> root == Ini DEFAULT_TRACELEVEL                     (issue: the twin starts at another level than legacy)
//   L3 FILTER   SEVERE drops a warning; WARNING prints it, buffer EMPTY; INFO buffers it (all, not errors-only); a severe in both (issue: no filter, or legacy's INFO gate ignored)
//   L4 CLAMP    buffer setLevel FINEST -> FINE, OFF -> SEVERE                         (issue: the handler clamp is not legacy's)
//   L5 SIZES    last LOG_SIZE records, last ERROR_SIZE severe                          (issue: unbounded, or the wrong end dropped)
//   L6 COLUMNS  getColumnNames == the source's six; Class.Method is short class + method (issue: another table than legacy's Errors tab)
//   L7 LAST     saveError / peekError / retrieveError / saveError(..,false)            (issue: the last error is not legacy's one-shot slot)
//   L8 PERSIST  saveLevel writes idmp.ini.TraceLevel, a fresh system reads it; an unknown name is ignored (issue: the setting is lost, or garbage accepted)
//   L9 PORTED   X of N (log.warning) lines carry a logger call; the REAL ImportInventory (AD_Process 219) logs "No Product=1" from org.compiere.process.ImportInventory (issue: a ported warning only reaches a § line)
//   MUTANTS (CLOG_MUTANTS=1): nogate -> L3 FAILS, invert -> L3 FAILS, noclamp -> L4 FAILS; the unmutated run is the control. INCONCLUSIVE when nothing was judged.
// Command: node erp/tests/witness_clog.js 2>&1 | tee /tmp/doctor_logs/witness_clog.log   (CLOG_MUTANTS=1 adds the mutants; IDEMPIERE_SRC overrides the legacy tree)
'use strict';
var fs = require('fs'), path = require('path');
if (!global.window) global.window = {};
if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
var ERP = path.join(__dirname, '..'), SRC = process.env.IDEMPIERE_SRC || path.join(process.env.HOME || '', 'idempiere-dev-setup/idempiere');
var SQLJS_DIR = process.env.SQLJS_DIR || '/home/red1/bim-ootb/tests/node_modules/sql.js';
if (!process.env.SQLJS) process.env.SQLJS = SQLJS_DIR;
var _log = console.log, SEEN = [];
function say(s) { _log(s); }
var CASES = {}, ALL = { judged: 0, failed: 0 };
function check(cs, key, rule, ok, info) { var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0, keys: [] }; c.judged++; ALL.judged++; if (!ok) { c.failed++; ALL.failed++; c.keys.push(key); } say('  §CLOG-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'ok' : 'FAIL') + ' :: ' + rule + (info !== undefined ? ' :: ' + JSON.stringify(info) : '')); return ok; }
function verdict(cs) { var c = CASES[cs] || { judged: 0, failed: 0 }; say('§CLOG-' + cs + ' verdict=' + (!c.judged ? 'INCONCLUSIVE' : c.failed ? 'FAIL' : 'PASS') + ' judged=' + c.judged + ' failed=' + c.failed); return c; }
function guard(cs, key, rule, fn) { try { fn(); } catch (e) { check(cs, key, rule, false, 'threw: ' + (e && (e.stack || e.message) || String(e))); } }
function readSrc(rel) { var f = path.join(SRC, rel); if (!fs.existsSync(f)) throw new Error('legacy source not found: ' + f + ' (set IDEMPIERE_SRC)'); return fs.readFileSync(f, 'utf8'); }
var JUL = { OFF: 2147483647, SEVERE: 1000, WARNING: 900, INFO: 800, CONFIG: 700, FINE: 500, FINER: 400, FINEST: 300, ALL: -2147483648 };   // java.util.logging.Level values (JDK constants, not iDempiere's)
var CL = require(path.join(ERP, 'clog.js'));
function memStore() { var m = {}; return { m: m, getItem: function (k) { return k in m ? m[k] : null; }, setItem: function (k, v) { m[k] = String(v); } }; }
function fresh(mutant, store) { var out = []; var sys = CL.create({ storage: store || memStore(), now: function () { return 1733300000000; }, out: function (s) { out.push(s); }, mutant: mutant }); sys.out = out; return sys; }

// ── the claims that do not need a database (run once per mutant) ──
function pureClaims(tag, mutant) {
  var lv = readSrc('org.adempiere.base/src/org/compiere/util/CLogMgt.java'), ini = readSrc('org.adempiere.base/src/org/compiere/util/Ini.java'), eb = readSrc('org.adempiere.base/src/org/compiere/util/CLogErrorBuffer.java');
  var m = /LEVELS\s*=\s*new Level\[\]\s*\{([^}]*)\}/.exec(lv), want = m ? m[1].match(/Level\.(\w+)/g).map(function (x) { return x.slice(6); }) : [];
  var sys = fresh(mutant);
  guard(tag, 'L1', 'LEVELS == CLogMgt.java', function () {
    var got = sys.CLogMgt.LEVELS.map(function (l) { return l.getName(); }), vals = sys.CLogMgt.LEVELS.every(function (l) { return JUL[l.getName()] === l.intValue(); });
    check(tag, 'L1', 'the twin\'s levels in order == CLogMgt.LEVELS parsed from the source, each with its java.util.logging value', want.length === 9 && JSON.stringify(got) === JSON.stringify(want) && vals, { source: want, twin: got, values: vals });
  });
  guard(tag, 'L2', 'default level', function () {
    var d = (/DEFAULT_TRACELEVEL\s*=\s*"(\w+)"/.exec(ini) || [])[1];
    check(tag, 'L2', 'with no stored level the root level is Ini.java DEFAULT_TRACELEVEL', !!d && sys.CLogMgt.getLevel().getName() === d, { source: d, twin: sys.CLogMgt.getLevel().getName() });
  });
  guard(tag, 'L3', 'filter + INFO gate', function () {
    var s = fresh(mutant), lg = s.CLogger.getCLogger('org.compiere.process.Probe');
    s.CLogMgt.setLevel('SEVERE'); lg.warning('w-at-severe');
    var a = { out: s.out.filter(function (x) { return /w-at-severe/.test(x); }).length, buf: s.CLogErrorBuffer.getRecords(false).length };
    s.CLogMgt.setLevel('WARNING'); lg.warning('w-at-warning');
    var b = { out: s.out.filter(function (x) { return /-----------> Probe\.\w*:? ?w-at-warning|w-at-warning/.test(x); }).length, buf: s.CLogErrorBuffer.getRecords(false).length };
    s.CLogMgt.setLevel('INFO'); lg.warning('w-at-info'); lg.severe('s-at-info'); lg.fine('f-at-info');
    var all = s.CLogErrorBuffer.getRecords(false).map(function (r) { return r.message; }), err = s.CLogErrorBuffer.getRecords(true).map(function (r) { return r.message; });
    check(tag, 'L3a', 'at SEVERE a warning is neither printed nor buffered', a.out === 0 && a.buf === 0, a);
    check(tag, 'L3b', 'at WARNING (legacy default) a warning is printed by the console handler AND the buffer stays EMPTY (isAddLogRecordToContext: root must be INFO or finer)', b.out === 1 && b.buf === 0, b);
    check(tag, 'L3c', 'at INFO the warning and the severe are buffered (all), only the severe is errors-only, a fine is not logged', JSON.stringify(all) === JSON.stringify(['w-at-info', 's-at-info']) && JSON.stringify(err) === JSON.stringify(['s-at-info']), { all: all, errorsOnly: err });
  });
  guard(tag, 'L4', 'clamp', function () {
    var s = fresh(mutant); s.CLogErrorBuffer.setLevel('FINEST'); var f = s.CLogErrorBuffer.getLevel().getName(); s.CLogErrorBuffer.setLevel('OFF'); var o = s.CLogErrorBuffer.getLevel().getName();
    s.CLogErrorBuffer.setLevel('ALL'); var al = s.CLogErrorBuffer.getLevel().getName(); s.CLogErrorBuffer.setLevel('CONFIG'); var c = s.CLogErrorBuffer.getLevel().getName();
    check(tag, 'L4', 'buffer setLevel: FINEST->FINE, OFF->SEVERE, ALL->FINE, CONFIG stays CONFIG (CLogErrorBuffer.setLevel)', f === 'FINE' && o === 'SEVERE' && al === 'FINE' && c === 'CONFIG', { FINEST: f, OFF: o, ALL: al, CONFIG: c });
  });
  if (mutant) return;
  guard(tag, 'L5', 'sizes', function () {
    var LS = Number((/LOG_SIZE\s*=\s*(\d+)/.exec(eb) || [])[1]), ES = Number((/ERROR_SIZE\s*=\s*(\d+)/.exec(eb) || [])[1]);
    var s = fresh(null), lg = s.CLogger.getCLogger('X'); s.CLogMgt.setLevel('INFO');
    for (var i = 1; i <= LS + 30; i++) lg.info('i' + i);
    var logs = s.CLogErrorBuffer.getRecords(false);
    for (var j = 1; j <= ES + 5; j++) lg.severe('s' + j);
    var errs = s.CLogErrorBuffer.getRecords(true);
    check(tag, 'L5a', 'after LOG_SIZE+30 records the buffer keeps the LAST LOG_SIZE (LOG_SIZE read from CLogErrorBuffer.java)', LS > 0 && logs.length === LS && logs[0].message === 'i31' && logs[LS - 1].message === 'i' + (LS + 30), { LOG_SIZE: LS, n: logs.length, first: logs[0] && logs[0].message });
    check(tag, 'L5b', 'after ERROR_SIZE+5 severe the errors keep the LAST ERROR_SIZE', ES > 0 && errs.length === ES && errs[0].message === 's6', { ERROR_SIZE: ES, n: errs.length, first: errs[0] && errs[0].message });
    var h = s.CLogErrorBuffer.getHistory(); check(tag, 'L5c', 'each severe has a history ending with itself (CLogErrorBuffer.publish history)', h.length === ES && h[h.length - 1][h[h.length - 1].length - 1].message === 's' + (ES + 5), { n: h.length });
  });
  guard(tag, 'L6', 'columns', function () {
    var body = (/getColumnNames\s*\(Properties ctx\)\s*\{([\s\S]*?)return cn;/.exec(eb) || [])[1] || '', want6 = (body.match(/Msg\.getMsg\(ctx, "([^"]+)"\)/g) || []).map(function (x) { return /"([^"]+)"/.exec(x)[1]; });
    var s = fresh(null); s.CLogMgt.setLevel('INFO'); s.CLogger.getCLogger('org.compiere.process.ImportInventory').logp(s.Level.WARNING, null, 'doIt', 'No Product=1');
    var row = s.CLogErrorBuffer.getLogData(false)[0] || [];
    check(tag, 'L6a', 'getColumnNames == the six Msg keys of CLogErrorBuffer.getColumnNames', JSON.stringify(s.CLogErrorBuffer.getColumnNames()) === JSON.stringify(want6) && want6.length === 6, { source: want6 });
    check(tag, 'L6b', 'a row is [DateTime, Level, Class.Method, Message, Parameter, Trace] with Class.Method = short class + method', row.length === 6 && row[1] === 'WARNING' && row[2] === 'ImportInventory.doIt' && row[3] === 'No Product=1' && row[4] === '' && row[5] === null, row);
    check(tag, 'L6c', 'the console line is CLogFormatter\'s: hh:mm:ss.SSS-----------> Class.method: message', /^\d\d:\d\d:\d\d\.\d{3}-----------> ImportInventory\.doIt: No Product=1$/.test(s.out[0] || ''), s.out[0]);
  });
  guard(tag, 'L7', 'last error', function () {
    var s = fresh(null), lg = s.CLogger.getCLogger('org.compiere.model.MTax'); s.CLogMgt.setLevel('INFO');
    lg.saveError('TaxNotFound', 'no tax for the line');
    var rec = s.CLogErrorBuffer.getRecords(true), p1 = s.CLogger.peekError(), p2 = s.CLogger.peekError(), r1 = s.CLogger.retrieveError(), r2 = s.CLogger.retrieveError();
    lg.saveError('Quiet', 'not logged', false); var rec2 = s.CLogErrorBuffer.getRecords(true).length, r3 = s.CLogger.retrieveErrorString('dflt'), r4 = s.CLogger.retrieveErrorString('dflt');
    check(tag, 'L7', 'saveError logs ONE SEVERE "AD - msg"; peek twice = twice; retrieve once then null; saveError(..,false) logs nothing but keeps the slot', rec.length === 1 && rec[0].message === 'TaxNotFound - no tax for the line' && p1 && p2 && p1.getValue() === 'TaxNotFound' && r1 && r1.getName() === 'no tax for the line' && r2 === null && rec2 === 1 && r3 === 'not logged' && r4 === 'dflt',
      { severe: rec.length, r2: r2, rec2: rec2, r3: r3, r4: r4 });
  });
  guard(tag, 'L8', 'persist', function () {
    var st = memStore(), a = fresh(null, st); a.CLogMgt.saveLevel('INFO');
    var b = fresh(null, st), kept = b.CLogMgt.getLevel().getName(); b.CLogMgt.setLevel('NOT_A_LEVEL'); var after = b.CLogMgt.getLevel().getName();
    check(tag, 'L8', 'saveLevel writes idmp.ini.TraceLevel=INFO; a fresh system over the same storage starts at INFO; an unknown name leaves it unchanged', st.m['idmp.ini.TraceLevel'] === 'INFO' && kept === 'INFO' && after === 'INFO', { stored: st.m, kept: kept, after: after });
  });
}

(async function main() {
  say('§CLOG-LOAD erp=' + ERP + ' legacy=' + SRC);
  pureClaims('PURE', null);
  // ── L9 the ported code reaches the logger ──
  guard('PORTED', 'static', 'X of N', function () {
    var dir = path.join(ERP, 'processes'), lines = [];
    fs.readdirSync(dir).filter(function (f) { return /\.js$/.test(f); }).forEach(function (f) { fs.readFileSync(path.join(dir, f), 'utf8').split('\n').forEach(function (l, i) { if (l.indexOf('(log.warning)') >= 0 && /trx\.say\(/.test(l)) lines.push({ f: f, n: i + 1, ok: /log\.logp\(CL\.Level\.WARNING/.test(l) }); }); });
    var bad = lines.filter(function (x) { return !x.ok; });
    check('PORTED', 'L9a', 'every (log.warning) twin line in erp/processes also calls the class logger at WARNING: ' + (lines.length - bad.length) + ' of ' + lines.length, lines.length > 0 && bad.length === 0, { N: lines.length, missing: bad.map(function (x) { return x.f + ':' + x.n; }) });
  });
  var leg = readSrc('org.adempiere.base.process/src/org/compiere/process/ImportInventory.java'), legMsg = /log\.warning\s*\("(No Product=)"\s*\+\s*no\)/.exec(leg);
  var initSqlJs = require(SQLJS_DIR), SQL = await initSqlJs({ locateFile: function (f) { return path.join(SQLJS_DIR, 'dist', f); } });
  var db = new SQL.Database(new Uint8Array(fs.readFileSync(path.join(ERP, 'ad_seed.db'))));
  fs.readFileSync(path.join(ERP, 'patches/ad_seed.db.sql'), 'utf8').split(/;\s*\n/).forEach(function (st) { st = st.replace(/^\s*--[^\n]*\n?/gm, '').trim(); if (!st) return; try { db.run(st); } catch (e) { /* patch already applied in the seed */ } });
  var AIT = require(path.join(ERP, 'ad_import_tables.js')), AR = require(path.join(ERP, 'ad_rule.js')); AIT.ensure(db); AR.ensure(db);
  var K = require(path.join(ERP, 'ws_kernel.js')), k = K.build(db), ML = k.ML; require(path.join(ERP, 'model_inventory.js')); var AP = require(path.join(ERP, 'ad_process.js'));
  require(path.join(ERP, 'processes/ImportInventory.js'));
  var S = { clientId: 11, orgId: 11, userId: 100, roleId: 102, warehouseId: 103, actor: 'witness:clog' };
  function commit(fn, meta) { var trx = new ML.Trx(k.q, k.env(S)), r; try { r = fn(trx, ML) || { ok: true }; } catch (ex) { r = { ok: false, error: 'model threw: ' + (ex && ex.message) }; } var ok = r.ok !== false, ops = ok ? trx.groupOps() : []; if (ok && ops.length) k.commit(S, ops, meta); return Object.assign({}, r, { ok: ok, log: trx.log }); }
  function declare(tag) { return commit(function (trx) { return ML.save(trx, 'i_inventory', null, ML.newPO(trx, 'i_inventory', { i_isimported: 'N', ad_org_id: 11, doctypename: 'Material Physical Inventory', locatorvalue: 'Default HQ Locator', movementdate: '2026-11-05 00:00:00', description: tag, value: 'NO-SUCH-PRODUCT-' + tag, qtycount: 1 })); }); }
  function run(tag) { console.log = function () { SEEN.push(Array.prototype.join.call(arguments, ' ')); }; try { return commit(function (trx) { var r0 = AP.runInTrx(trx, 219, { params: { AD_Client_ID: 11, AD_Org_ID: 11, DocAction: 'CO' } }); return { ok: r0.ok, r: r0 }; }, { ws: 'clog', tag: tag }); } finally { console.log = _log; } }
  guard('PORTED', 'run', 'real ImportInventory', function () {
    var CLm = CL;   // the module's own system: the one the processes log through
    CLm.CLogMgt.setLevel('INFO'); CLm.CLogErrorBuffer.resetBuffer(false); declare('CLOG-A'); var r = run('A');
    var hit = CLm.CLogErrorBuffer.getRecords(false).filter(function (x) { return x.loggerName === 'org.compiere.process.ImportInventory'; });
    var shipped = (r.log || []).filter(function (l) { return /^§IMPORT_INVENTORY_WARN No Product=1/.test(l); }).length;
    check('PORTED', 'L9b', 'at INFO the run leaves a WARNING from org.compiere.process.ImportInventory "No Product=1" (legacy text ' + (legMsg ? legMsg[1] : '?') + ' + no, ImportInventory.java), and the § line is still there', !!legMsg && hit.length === 1 && hit[0].level.getName() === 'WARNING' && hit[0].message === legMsg[1] + '1' && CLm.CLogFormatter.getClassMethod(hit[0]) === 'ImportInventory.doIt' && shipped === 1,
      { hits: hit.map(function (x) { return x.level.getName() + ' ' + x.message; }), shipped: shipped, ok: r.ok });
    SEEN.length = 0; CLm.CLogMgt.setLevel('WARNING'); CLm.CLogErrorBuffer.resetBuffer(false); declare('CLOG-B'); var rB = run('B');
    var nB = ((rB.log || []).map(function (l) { return /^§IMPORT_INVENTORY_WARN No Product=(\d+)/.exec(l); }).filter(Boolean)[0] || [])[1];   // run A's row ends N and is read again (legacy's reset), so the count comes from the run's own § line
    var printed = SEEN.filter(function (l) { return l === undefined ? false : new RegExp('^\\d\\d:\\d\\d:\\d\\d\\.\\d{3}-----------> ImportInventory\\.doIt: No Product=' + nB + '$').test(l); }).length, buffered = CLm.CLogErrorBuffer.getRecords(false).length;
    check('PORTED', 'L9c', 'at the default WARNING the same run prints the legacy console line once, with the count of its own § line, and the Errors buffer stays empty (legacy\'s own behaviour)', !!nB && printed === 1 && buffered === 0, { shippedCount: nB, printed: printed, buffered: buffered });
    CLm.CLogMgt.setLevel('SEVERE'); SEEN.length = 0; declare('CLOG-C'); var rC = run('C');
    var quiet = SEEN.filter(function (l) { return /ImportInventory\.doIt/.test(l); }).length, warned = (rC.log || []).filter(function (l) { return /^§IMPORT_INVENTORY_WARN No Product=/.test(l); }).length;
    check('PORTED', 'L9d', 'at SEVERE the run still warns (its § line is there, so the check is not vacuous) and the warning is not printed', warned === 1 && quiet === 0, { shipped: warned, printed: quiet });
  });
  var vs = [verdict('PURE'), verdict('PORTED')];
  var mut = { run: 0, caught: 0 };
  if (process.env.CLOG_MUTANTS === '1') {
    [['nogate', 'L3'], ['invert', 'L3'], ['noclamp', 'L4']].forEach(function (mm) {
      var before = { j: ALL.judged, f: ALL.failed }, cs = 'MUT-' + mm[0];
      pureClaims(cs, mm[0]);                                                     // the mutant's failures are EXPECTED: they are counted in their own case, then taken out of the totals
      var c = CASES[cs] || { judged: 0, failed: 0, keys: [] }, caughtHere = c.keys.some(function (x) { return x.indexOf(mm[1]) === 0; });
      ALL.judged = before.j; ALL.failed = before.f; mut.run++; if (caughtHere) mut.caught++;
      say('§CLOG-MUTANT ' + mm[0] + ' expect=' + mm[1] + ' caught=' + (caughtHere ? 'Y' : 'N') + ' failed=' + JSON.stringify(c.keys) + ' of ' + c.judged);
    });
  }
  var V = !ALL.judged ? 'INCONCLUSIVE' : ALL.failed ? 'FAIL' : (mut.run && mut.caught !== mut.run) ? 'FAIL' : 'PASS';
  say('§CLOG VERDICT ' + V + ' judged=' + ALL.judged + ' failed=' + ALL.failed + ' mutants=' + mut.caught + '/' + mut.run + ' (control = the unmutated run)');
  process.exit(V === 'PASS' ? 0 : 1);
})().catch(function (e) { say('§CLOG VERDICT FAIL threw: ' + (e && (e.stack || e.message))); process.exit(1); });
