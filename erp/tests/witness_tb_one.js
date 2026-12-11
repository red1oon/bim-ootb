#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-TB1 (bim-compiler prompts/SQLiteIDEMPIERE.md §G4-SPEC). READ THE LOG after every run: every verdict is a §TB1 line; the exit code is not evidence.
//   INCONCLUSIVE (never PASS) when nothing was judged or the legacy DB is unreachable.
// THE ISSUE it proves/disproves (G4): the twin had TWO Trial Balances that disagreed (the Reports panel added both accounting schemas, ignored PostingType and
//   dates; the process form ignored PostingType and dates) and neither was legacy's. Is there now ONE (the panel's leaf opens AD_Process 310), and does 310
//   give legacy TrialBalance.java's rows — opening line per account + detail lines in the window, the zero-balance delete, summary-account expansion,
//   period / date / default-month windows, PostingType, the schema never added to the other, another tenant never counted?
// ORACLE = the legacy `idempiere` postgres (docker `postgres`), client 11 (the same 300 Fact_Acct rows the twin seeds): TrialBalance.java's own SQL
//   (prepare :160-213, createBalanceLine :400-418, createDetailLines :463-466, doIt :284-290) run there. Never the twin's JS. T6/T7 judge kernel fixtures
//   against independent SQL on the kernel. MUTANTS (must FAIL): TB1_BREAK=schema (schema term dropped -> T2), TB1_BREAK=delete (zero-balance delete skipped -> T3).
// Command: node erp/tests/witness_tb_one.js 2>&1 | tee /tmp/count_logs/tb_one.log
'use strict';
var path = require('path'), fs = require('fs'), cp = require('child_process'), vm = require('vm'), Module = require('module');
if (!global.window) global.window = {};
var ERP = path.join(__dirname, '..');
var _log = console.log, SHIPPED = []; console.log = function () { var l = Array.prototype.join.call(arguments, ' '); if (/^§(TB1 |MENU )/.test(l)) SHIPPED.push(l); };
function say(s) { _log(s); }
var CASES = {}, ALL = { judged: 0, failed: 0 };
function J(x) { return JSON.stringify(x); }
function check(cs, key, rule, ok, info) { var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0 }; c.judged++; ALL.judged++; if (!ok) { c.failed++; ALL.failed++; }
  say('  §TB1-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + String(J(info)).slice(0, 1500))); }
var DB = process.env.IDEMPIERE_ORACLE_DB || 'idempiere', CLIENT = 11, CONT = process.env.IDEMPIERE_PG_CONTAINER || 'postgres', BREAK = process.env.TB1_BREAK || '';
function pg(sql) {
  var env = Object.assign({}, process.env, { PGPASSWORD: process.env.IDEMPIERE_PGPASSWORD || process.env.PGPASSWORD || 'adempiere' });
  var out = cp.execFileSync('docker', ['exec', '-e', 'PGPASSWORD', CONT, 'psql', '-X', '-q', '-At', '-F', '|', '-U', 'adempiere', '-d', DB, '-c', 'SET search_path TO adempiere; ' + sql], { env: env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  return out.split('\n').filter(function (l) { return l && l !== 'SET'; }).map(function (l) { return l.split('|'); });
}
var cents = function (v) { return Math.round(Number(v || 0) * 100); };
function lit(s) { return "'" + String(s).replace(/'/g, "''") + "'"; }

// ── the legacy oracle: TrialBalance.java's SQL, run in the legacy DB ─────────────────────────────────────────
// o = { as, pt, from, to, acctWhere (already-expanded MReportTree clause or ''), firstInYear (day or null), period (id or 0) }
function oracle(o) {
  var where = 'AD_Client_ID=' + CLIENT + ' AND C_AcctSchema_ID=' + o.as + (o.acctWhere ? ' AND ' + o.acctWhere : '') + " AND PostingType='" + o.pt + "'";
  var open = pg('SELECT Account_ID, COALESCE(SUM(AmtAcctDr),0), COALESCE(SUM(AmtAcctCr),0), COALESCE(SUM(Qty),0) FROM Fact_Acct WHERE ' + where + ' AND DateAcct < ' + lit(o.from) +
    (o.firstInYear ? ' AND DateAcct >= ' + lit(o.firstInYear) : '') + ' GROUP BY Account_ID')
    .map(function (r) { return { levelno: 0, account_id: +r[0], fact_acct_id: 0, dr: cents(r[1]), cr: cents(r[2]), qty: Number(r[3]), day: o.from }; });
  var det = pg('SELECT Account_ID, Fact_Acct_ID, AmtAcctDr, AmtAcctCr, Qty, to_char(DateAcct,\'YYYY-MM-DD\'), AD_Org_ID FROM Fact_Acct WHERE ' + where + ' AND DateAcct >= ' + lit(o.from) + ' AND TRUNC(DateAcct) <= ' + lit(o.to))
    .map(function (r) { return { levelno: 10, account_id: +r[0], fact_acct_id: +r[1], dr: cents(r[2]), cr: cents(r[3]), qty: Number(r[4]), day: r[5] }; });
  var hasDet = {}; det.forEach(function (d) { hasDet[d.account_id] = 1; });
  var del = open.filter(function (r) { return r.dr - r.cr === 0 && !hasDet[r.account_id]; }).length;
  return { rows: open.filter(function (r) { return !(r.dr - r.cr === 0 && !hasDet[r.account_id]); }).concat(det), opening: open.length, detail: det.length, deleted: del };
}
function key(r) { return r.levelno + '|' + r.account_id + '|' + r.fact_acct_id; }
function norm(rows) { return rows.map(function (r) { return { levelno: Number(r.levelno), account_id: Number(r.account_id), fact_acct_id: Number(r.fact_acct_id), dr: cents(r.amtacctdr), cr: cents(r.amtacctcr), qty: Number(r.qty) || 0, day: String(r.dateacct || '').slice(0, 10) }; }); }
function cmp(twin, want) {
  var bad = [], t = {}, w = {}; twin.forEach(function (r) { t[key(r)] = r; }); want.forEach(function (r) { w[key(r)] = r; });
  Object.keys(Object.assign({}, t, w)).sort().forEach(function (k) { var a = t[k], b = w[k]; if (!a || !b) { bad.push(k + (a ? ' only in twin' : ' missing in twin')); return; }
    ['dr', 'cr', 'qty', 'day'].forEach(function (f) { if (String(a[f]) !== String(b[f])) bad.push(k + ' ' + f + ' twin ' + a[f] + ' legacy ' + b[f]); }); });
  return bad;
}
function sum(rows, f) { return rows.reduce(function (a, r) { return a + r[f]; }, 0); }

(async function main() {
  try { pg('SELECT 1'); } catch (e) { say('§TB1-SOURCE unreachable: ' + String(e.message).split('\n')[0]); say('§TB1-VERDICT INCONCLUSIVE judged=0 failed=0 (legacy postgres not reachable: docker ' + CONT + ', db ' + DB + ')'); process.exit(2); }
  var K = require(path.join(ERP, 'ws_kernel.js')), k = await K.load(), APF = path.join(ERP, 'ad_process.js'), AP;
  if (BREAK) {   // a mutant of the SHIPPED file, compiled in place of it
    var src = fs.readFileSync(APF, 'utf8'), before = src;
    if (BREAK === 'schema') src = src.replace("var w = ['c_acctschema_id=' + as];", "var w = ['1=1'];");
    if (BREAK === 'delete') src = src.replace('rows = rows.filter(function (r) { return !(zeroOpen[r.account_id] && !hasDet[r.account_id]); });', '');
    if (src === before) { say('§TB1-VERDICT INCONCLUSIVE judged=0 failed=0 (mutant ' + BREAK + ' did not apply)'); process.exit(2); }
    var m = new Module(APF, module); m.filename = APF; m.paths = Module._nodeModulePaths(ERP); m._compile(src, APF); AP = m.exports;
  } else AP = require(APF);
  AP.installDefaultHandlers(null);
  var today = '2026-12-11', ctx = { query: k.q, today: today, clientId: CLIENT };
  var H = AP.REGISTRY['org.compiere.report.TrialBalance'];
  function twin(params, c) { var r = H.fn(c || ctx, { params: params }); if (!r.ok) return { err: r.message, rows: [] }; return { rows: norm(r.result.view.rows), raw: r.result.view.rows, from: r.result.from, to: r.result.to }; }
  var lastTB1 = function () { return SHIPPED.filter(function (l) { return /^§TB1 /.test(l); }).slice(-1)[0] || ''; };
  say('§TB1-CONFIG oracle=docker:' + CONT + '/' + DB + ' client=' + CLIENT + ' today=' + today + ' mutant=' + (BREAK || 'none'));

  // ── T8 the seed patch: client 11's facts carry legacy's DateAcct (prerequisite of every date rule below) ──
  var legD = {}; pg("SELECT Fact_Acct_ID, to_char(DateAcct,'YYYY-MM-DD'), to_char(DateTrx,'YYYY-MM-DD') FROM Fact_Acct WHERE AD_Client_ID=11").forEach(function (r) { legD[r[0]] = r[1] + '/' + r[2]; });
  var tw = k.q('SELECT fact_acct_id, substr(dateacct,1,10) AS d, substr(datetrx,1,10) AS t FROM fact_acct WHERE ad_client_id=11'), badD = tw.filter(function (r) { return legD[r.fact_acct_id] !== r.d + '/' + r.t; });
  check('T8', 'dateacct', "every client-11 Fact_Acct DateAcct/DateTrx == legacy's (the seed patch's extraction), " + tw.length + ' rows', tw.length > 0 && badD.length === 0, { rows: tw.length, bad: badD.slice(0, 5) });

  // ── T1 one surface ──
  var RO = fs.readFileSync(path.join(ERP, 'report_overlay.js'), 'utf8');
  check('T1', 'no-second-fold', 'report_overlay.js holds no Trial Balance fold (foldTrialBalance / trialBalance() deleted)', !/foldTrialBalance|function trialBalance\s*\(/.test(RO), { fold: /foldTrialBalance/.test(RO), fn: /function trialBalance\s*\(/.test(RO) });
  var PAGE = fs.readFileSync(path.join(ERP, 'idempiere.html'), 'utf8');
  check('T1', 'no-page-fold', 'idempiere.html holds no fetchFacts / isTB Trial Balance branch', !/fetchFacts|isTB/.test(PAGE), {});
  (function panelLeaf() {   // the real report_overlay.js, vm-loaded over the kernel db; its leaf 502 must dispatch the page's ONE menu dispatch
    var opened = [], handlers = {};
    function el() { var e = { style: {}, className: '', innerHTML: '', textContent: '', children: [], dataset: {}, appendChild: function (c) { e.children.push(c); return c; }, addEventListener: function () {}, removeEventListener: function () {}, setAttribute: function () {}, getAttribute: function () { return null; },
      querySelectorAll: function (sel) { var mm = /^\[data-menu-leaf\]$/.test(sel), out = []; if (mm) { var re = /data-menu-leaf="(\d+)"/g, x; while ((x = re.exec(e.innerHTML))) (function (id) { out.push({ getAttribute: function () { return id; }, addEventListener: function (ev, fn) { handlers[id] = fn; } }); })(x[1]); } return out; },
      querySelector: function () { return { addEventListener: function () {} }; }, classList: { add: function () {}, remove: function () {}, toggle: function () {}, contains: function () { return false; } } }; return e; }
    var sctx = { console: { log: function () { SHIPPED.push(Array.prototype.join.call(arguments, ' ')); }, warn: function () {}, error: function () {} },
      document: { createElement: el, body: el(), head: el(), addEventListener: function () {}, getElementById: function () { return null; }, querySelectorAll: function () { return []; } },
      withBundle: function (cb) { cb(k.db); }, setTimeout: setTimeout, clearTimeout: clearTimeout };
    var BDm = require(path.join(ERP, 'bigdecimal.js')); sctx.BigDecimal = BDm.BigDecimal || BDm; sctx.window = sctx; sctx.addEventListener = function () {}; sctx.APP = { clientId: CLIENT };
    sctx.__idmpMenuOpen = function (node) { opened.push(node); return node.processId ? 'process' : null; };
    vm.createContext(sctx); vm.runInContext(RO, sctx, { filename: 'report_overlay.js' });
    sctx.__report.menu();
    var has = !!handlers['502']; if (has) handlers['502']();
    var o = opened[0] || {};
    check('T1', 'panel-leaf', 'the Reports panel leaf 502 (Trial Balance) opens through the page menu dispatch as action R, AD_Process 310 (page _menuOpen -> openProcess(310), idempiere.html _menuOpen)',
      has && opened.length === 1 && o.action === 'R' && Number(o.processId) === 310, { leaf: has, opened: opened, menuLog: SHIPPED.filter(function (l) { return /^§MENU/.test(l); }) });
  })();

  // ── T2 explicit date window, both schemas; schemas never added ──
  var schemas = pg('SELECT C_AcctSchema_ID FROM C_AcctSchema WHERE AD_Client_ID=11 ORDER BY 1').map(function (r) { return +r[0]; });
  var perSchema = {};
  schemas.forEach(function (as) {
    [['2002-01-01', '2003-12-31'], ['2003-06-01', '2003-06-30']].forEach(function (win) {
      var o = oracle({ as: as, pt: 'A', from: win[0], to: win[1] }), t = twin({ C_AcctSchema_ID: as, PostingType: 'A', DateAcct: { v: win[0], vTo: win[1] } }), bad = cmp(t.rows, o.rows);
      say('§TB1-T2 schema=' + as + ' window=' + win.join('..') + ' twinRows=' + t.rows.length + ' legacyRows=' + o.rows.length + ' opening=' + o.opening + ' detail=' + o.detail + ' deleted=' + o.deleted +
        ' twinDr=' + sum(t.rows, 'dr') + ' legacyDr=' + sum(o.rows, 'dr') + ' | ' + lastTB1().slice(0, 260));
      check('T2', 'rows-' + as + '-' + win[0], 'schema ' + as + ' DateAcct ' + win.join('..') + ': twin rows (opening + detail, Dr/Cr/Qty/DateAcct) == legacy SQL', !t.err && o.rows.length > 0 && bad.length === 0, { err: t.err, n: [t.rows.length, o.rows.length], bad: bad.slice(0, 8) });
      if (win[0] === '2002-01-01') perSchema[as] = sum(t.rows, 'dr');
    });
  });
  var allDr = cents(pg('SELECT SUM(AmtAcctDr) FROM Fact_Acct WHERE AD_Client_ID=11 AND DateAcct >= \'2002-01-01\' AND DateAcct < \'2004-01-01\'')[0][0]);
  check('T2', 'schemas-apart', 'each schema shows only its own facts: no schema total equals the two schemas added (' + allDr + 'c)', schemas.length > 1 && schemas.every(function (s) { return perSchema[s] < allDr; }), { perSchema: perSchema, both: allDr });

  // ── T3 default parameters = the current month of the session day; opening lines only; the zero-balance delete fires ──
  (function () {
    var as = schemas[0], from = today.slice(0, 8) + '01', to = '2026-12-31', o = oracle({ as: as, pt: 'A', from: from, to: to }), t = twin({ C_AcctSchema_ID: as }), bad = cmp(t.rows, o.rows);
    say('§TB1-T3 schema=' + as + ' default window twin=' + t.from + '..' + t.to + ' rows twin=' + t.rows.length + ' legacy=' + o.rows.length + ' deleted(legacy)=' + o.deleted + ' | ' + lastTB1().slice(0, 260));
    check('T3', 'window', 'no Period, no DateAcct -> the session month (setDateAcct :234-247)', t.from === from && t.to === to, { got: [t.from, t.to] });
    check('T3', 'rows', 'default run: rows == legacy SQL (opening lines only, accounts with a 0 opening and no detail deleted)', !t.err && o.rows.length > 0 && bad.length === 0, { err: t.err, bad: bad.slice(0, 8) });
    check('T3', 'delete-fires', 'the zero-balance delete is exercised (legacy deletes > 0 accounts here) and the twin keeps none of them', o.deleted > 0 && /deleted=(\d+)/.test(lastTB1()) && Number(/deleted=(\d+)/.exec(lastTB1())[1]) === o.deleted, { legacyDeleted: o.deleted, log: lastTB1().slice(0, 200) });
  })();

  // ── T4 a Period parameter = that period's window ──
  (function () {
    var as = schemas[0], pr = pg("SELECT f.C_Period_ID, to_char(p.StartDate,'YYYY-MM-DD'), to_char(p.EndDate,'YYYY-MM-DD'), COUNT(*) FROM Fact_Acct f JOIN C_Period p ON p.C_Period_ID=f.C_Period_ID WHERE f.AD_Client_ID=11 AND f.C_AcctSchema_ID=" + as + ' GROUP BY 1,2,3 ORDER BY 4 DESC LIMIT 1')[0];
    var o = oracle({ as: as, pt: 'A', from: pr[1], to: pr[2] }), t = twin({ C_AcctSchema_ID: as, C_Period_ID: +pr[0] }), bad = cmp(t.rows, o.rows);
    say('§TB1-T4 period=' + pr[0] + ' ' + pr[1] + '..' + pr[2] + ' facts=' + pr[3] + ' twinRows=' + t.rows.length + ' legacyRows=' + o.rows.length + ' detail=' + o.detail);
    check('T4', 'period', 'C_Period_ID ' + pr[0] + ': window = its Start/EndDate and rows == legacy SQL', t.from === pr[1] && t.to === pr[2] && o.detail > 0 && bad.length === 0, { win: [t.from, t.to], bad: bad.slice(0, 8) });
  })();

  // ── T5 Account = a summary node: exactly its leaves (legacy tree walked in postgres); income-statement account -> opening from the first period of the year ──
  (function () {
    var as = schemas[0], tree = pg("SELECT AD_Tree_ID FROM AD_Tree WHERE AD_Client_ID=11 AND TreeType='EV' AND IsActive='Y' AND IsAllNodes='Y' ORDER BY IsDefault DESC, AD_Tree_ID LIMIT 1")[0][0];
    var leafSql = function (id) { return 'WITH RECURSIVE t(n) AS (SELECT ' + id + '::numeric UNION ALL SELECT tn.Node_ID FROM AD_TreeNode tn JOIN t ON tn.Parent_ID=t.n WHERE tn.AD_Tree_ID=' + tree + ") SELECT ev.C_ElementValue_ID FROM t JOIN C_ElementValue ev ON ev.C_ElementValue_ID=t.n WHERE ev.IsSummary='N' ORDER BY 1"; };
    var cand = pg("SELECT ev.C_ElementValue_ID, ev.AccountType, ev.Value FROM C_ElementValue ev WHERE ev.AD_Client_ID=11 AND ev.IsSummary='Y' AND ev.AccountType IN ('E','R') ORDER BY ev.Value").map(function (r) { return { id: +r[0], type: r[1], value: r[2] }; });
    var pick = null; cand.some(function (c) { var lv = pg(leafSql(c.id)).map(function (r) { return +r[0]; }); if (lv.length > 1 && +pg('SELECT COUNT(*) FROM Fact_Acct WHERE AD_Client_ID=11 AND C_AcctSchema_ID=' + as + ' AND Account_ID IN (' + lv.join(',') + ')')[0][0] > 0) { pick = c; pick.leaves = lv; return true; } return false; });
    if (!pick) { check('T5', 'population', 'a summary E/R account with posted leaves exists', false, {}); return; }
    var from = '2003-02-01', to = '2003-12-31', fy = pg("SELECT to_char(MIN(p.StartDate),'YYYY-MM-DD') FROM C_Period p WHERE p.C_Year_ID IN (SELECT p2.C_Year_ID FROM C_Year y JOIN C_Period p2 ON y.C_Year_ID=p2.C_Year_ID WHERE y.C_Calendar_ID=(SELECT C_Calendar_ID FROM AD_ClientInfo WHERE AD_Client_ID=11) AND " + lit(from) + "::timestamp BETWEEN p2.StartDate AND p2.EndDate) AND p.IsActive='Y' AND p.PeriodType='S'")[0][0];
    var o = oracle({ as: as, pt: 'A', from: from, to: to, acctWhere: '(' + pick.leaves.map(function (l) { return 'Account_ID=' + l; }).join(' OR ') + ')', firstInYear: fy });
    var t = twin({ C_AcctSchema_ID: as, Account_ID: pick.id, DateAcct: { v: from, vTo: to } }), bad = cmp(t.rows, o.rows), log = lastTB1();
    var shownAccts = {}; t.rows.forEach(function (r) { shownAccts[r.account_id] = 1; });
    var unb = oracle({ as: as, pt: 'A', from: from, to: to, acctWhere: '(' + pick.leaves.map(function (l) { return 'Account_ID=' + l; }).join(' OR ') + ')' });
    check('T5', 'year-bound-bites', 'the income-statement year-start bound changes the legacy answer here (else T5 would not judge it)', cmp(o.rows, unb.rows).length > 0, { n: [o.rows.length, unb.rows.length] });
    say('§TB1-T5 summary=' + pick.value + '(' + pick.id + ',' + pick.type + ') leaves=' + pick.leaves.length + ' firstInYear=' + fy + ' twinRows=' + t.rows.length + ' legacyRows=' + o.rows.length + ' | ' + log.slice(0, 300));
    check('T5', 'leaves', 'Account = summary ' + pick.value + ': every row is one of its ' + pick.leaves.length + ' leaves (MReportTree) and rows == legacy SQL with the year-start bound (' + fy + ')',
      !t.err && t.rows.length > 0 && o.rows.length > 0 && Object.keys(shownAccts).every(function (a) { return pick.leaves.indexOf(+a) >= 0; }) && bad.length === 0 && /OR account_id=/.test(log), { err: t.err, bad: bad.slice(0, 8) });
  })();

  // ── T6 PostingType: a B (budget) fact is absent from A and present in B (kernel fixture, independent SQL) ──
  (function () {
    var as = schemas[0], f = k.q('SELECT * FROM fact_acct WHERE ad_client_id=11 AND c_acctschema_id=? ORDER BY fact_acct_id LIMIT 1', [as])[0], id = 9900001;
    k.db.run('INSERT INTO fact_acct (fact_acct_id,ad_client_id,ad_org_id,c_acctschema_id,account_id,c_period_id,ad_table_id,record_id,postingtype,amtacctdr,amtacctcr,qty,dateacct) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)',
      [id, 11, f.ad_org_id, as, f.account_id, f.c_period_id, f.ad_table_id, f.record_id, 'B', 777.77, 0, 0, '2003-01-15 00:00:00']);
    var a = twin({ C_AcctSchema_ID: as, PostingType: 'A', DateAcct: { v: '2003-01-01', vTo: '2003-01-31' } }), b = twin({ C_AcctSchema_ID: as, PostingType: 'B', DateAcct: { v: '2003-01-01', vTo: '2003-01-31' } });
    var inA = a.rows.some(function (r) { return r.fact_acct_id === id; }), inB = b.rows.filter(function (r) { return r.levelno === 10; }).map(function (r) { return r.fact_acct_id; });
    var expB = k.q("SELECT fact_acct_id FROM fact_acct WHERE ad_client_id=11 AND c_acctschema_id=? AND postingtype='B' AND substr(dateacct,1,10) BETWEEN '2003-01-01' AND '2003-01-31' ORDER BY 1", [as]).map(function (r) { return Number(r.fact_acct_id); });
    check('T6', 'postingtype', 'a PostingType B fact is not in the A run and the B run lists exactly the B facts of the window', a.rows.length > 0 && expB.length > 0 && !inA && J(inB.sort()) === J(expB), { inA: inA, inB: inB, expB: expB });
    k.db.run('DELETE FROM fact_acct WHERE fact_acct_id=?', [id]);
  })();

  // ── T7 another tenant's fact on the same account and day moves nothing ──
  (function () {
    var as = schemas[0], p = { C_AcctSchema_ID: as, PostingType: 'A', DateAcct: { v: '2003-01-01', vTo: '2003-01-31' } }, pre = twin(p), f = k.q('SELECT * FROM fact_acct WHERE ad_client_id=11 AND c_acctschema_id=? AND substr(dateacct,1,10) BETWEEN ? AND ? LIMIT 1', [as, '2003-01-01', '2003-01-31'])[0], id = 9900002;
    k.db.run('INSERT INTO fact_acct (fact_acct_id,ad_client_id,ad_org_id,c_acctschema_id,account_id,c_period_id,postingtype,amtacctdr,amtacctcr,qty,dateacct) VALUES (?,?,?,?,?,?,?,?,?,?,?)', [id, 13, 0, as, f.account_id, f.c_period_id, 'A', 987654.32, 0, 0, '2003-01-15 00:00:00']);
    var post = twin(p); k.db.run('DELETE FROM fact_acct WHERE fact_acct_id=?', [id]);
    check('T7', 'tenant', "client 13 posting 987654.32 on the same account and day leaves client 11's Trial Balance byte-equal", pre.rows.length > 0 && J(post.rows) === J(pre.rows), { pre: pre.rows.length, post: post.rows.length });
  })();

  Object.keys(CASES).sort().forEach(function (cs) { var c = CASES[cs]; say('§TB1-' + cs + ' verdict=' + (c.failed ? 'FAIL' : 'PASS') + ' judged=' + c.judged + ' failed=' + c.failed); });
  var v = !ALL.judged ? 'INCONCLUSIVE' : ALL.failed ? 'FAIL' : 'PASS';
  say('§TB1-VERDICT ' + v + ' judged=' + ALL.judged + ' failed=' + ALL.failed + ' mutant=' + (BREAK || 'none'));
  process.exit(v === 'PASS' ? 0 : 1);
})().catch(function (e) { say('§TB1-VERDICT INCONCLUSIVE judged=' + ALL.judged + ' failed=' + ALL.failed + ' (harness: ' + (e && e.stack || e) + ')'); process.exit(2); });
