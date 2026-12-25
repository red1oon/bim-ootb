#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-SQL-DOCTOR-PLUGIN (bim-compiler prompts/SQL_DOCTOR.md §D10.4 S2 + §D10.5). READ THE LOG after every run: every verdict is a §DOCP line, the exit code is not the evidence.
//   INCONCLUSIVE when nothing was judged.
// THE ISSUE it proves/disproves: the doctor must reach the System Administrator as an ordinary AD process (plugin, zero host code) that (a) reads and never writes, (b) gives the SAME answer as the
//   node library the other witnesses judge (one implementation, two front ends), (c) turns a planted fault into a log line whose AD_Table_ID + Record_ID opens the record, (d) says what it did not
//   judge (INCONCLUSIVE / SKIPPED) instead of calling it clean, (e) is installed stopped and visible to role 0 only.
// Cases: PLUG (bundle starts, class registered, 3 of 3 parameters read, menu + role-0 access, wiring) · CLEAN (same counts as the library; ops=0; no row changed) · PLANT (a planted wrong header total is one more
//   DOC-TOTALS finding, its zoom pair equals an independent SELECT) · SKIP (DOC-STUCK skipped without an As-Of date, runs with one) · REFUSE (an unknown check id is refused, nothing written).
// Command: node erp/tests/witness_sql_doctor_plugin.js 2>&1 | tee /tmp/doctor_logs/plugin.log
'use strict';
var fs = require('fs'), path = require('path'), url = require('url'), crypto = require('crypto');
if (!global.window) global.window = {};
if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
var ERP = path.join(__dirname, '..'), _log = console.log, SEEN = [];
console.log = function () { SEEN.push(Array.prototype.join.call(arguments, ' ')); };
function say(s) { _log(s); }
var CASES = {}, ALL = { judged: 0, failed: 0 };
function J(x) { return JSON.stringify(x); }
function check(cs, key, rule, ok, info) {
  var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0 }; c.judged++; ALL.judged++; if (!ok) { c.failed++; ALL.failed++; }
  say('  §DOCP-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + J(info)));
}
function verdict(cs) { var c = CASES[cs] || { judged: 0, failed: 0 }, v = !c.judged ? 'INCONCLUSIVE' : c.failed ? 'FAIL' : 'PASS'; say('§DOCP-' + cs + ' verdict=' + v + ' judged=' + c.judged + ' failed=' + c.failed); return v; }

(async function main() {
  var K = require(path.join(ERP, 'ws_kernel.js')), k = await K.load(), db = k.db, ML = k.ML, AP = require(path.join(ERP, 'ad_process.js')), PR = require(path.join(ERP, 'plugin_registry.js'));
  function q(sql, p) { return k.q(sql, p || []); }
  function one(sql, p) { return q(sql, p)[0] || null; }
  var hostDb = { query: function (sql, p) { return q(sql, p); }, run: function (sql, p) { db.run(sql, p || []); } };
  var host = { engineVersion: '1.0.0', db: hostDb, ops: { append: function () { return 1; } }, process: AP, docAction: ML,
    import: function (u) { return import(url.pathToFileURL(path.resolve(path.join(ERP, 'plugins'), u)).href); } };
  var reg = PR.create(host), mod, started = null, err = null;
  try { mod = await import(url.pathToFileURL(path.join(ERP, 'plugins', 'sql_doctor.mjs')).href); await reg.installBundle(mod); started = await reg.startBundle('org.kernel.doctor'); } catch (e) { err = e && (e.stack || e.message); }
  var libLine = SEEN.filter(function (l) { return l.indexOf('§DOCTOR-LIB') === 0; });
  say('§DOCP-LIB ' + J(libLine));

  // ═══ PLUG ═══
  check('PLUG', 'starts', 'the bundle loads and starts ACTIVE through the generic extension points', !!started && started.state === 'ACTIVE', { started: started, err: err });
  var P = one('SELECT classname AS c, name AS n FROM ad_process WHERE ad_process_id=9550001');
  check('PLUG', 'class', 'AD_Process 9550001 names org.kernel.doctor.SQLDoctor and that class is registered', !!P && P.c === 'org.kernel.doctor.SQLDoctor' && !!AP.JAVA[P.c], { P: P });
  var paras = q("SELECT columnname AS c FROM ad_process_para WHERE ad_process_id=9550001 AND isactive='Y' ORDER BY seqno").map(function (r) { return r.c; });
  var srcAll = fs.readFileSync(path.join(ERP, 'plugins', 'sql_doctor_process.mjs'), 'utf8'), cut = srcAll.indexOf("AP.defineProcess('org.kernel.doctor.SQLDoctorBlame'"), src = cut > 0 ? srcAll.slice(0, cut) : srcAll, cutV = srcAll.indexOf("AP.defineProcess('org.kernel.doctor.SQLDoctorProve'"), bsrc = cut > 0 ? srcAll.slice(cut, cutV > cut ? cutV : undefined) : '';   // each class's prepare() judged on its own text
  var namesIn = function (t) { return (t.match(/name === '([A-Za-z_]+)'/g) || []).map(function (s) { return /'([^']+)'/.exec(s)[1]; }); }, used = namesIn(src);
  var X = paras.filter(function (n) { return used.indexOf(n) >= 0; }).length;
  check('PLUG', 'paras', 'the AD_Process_Para are exactly what prepare() reads (X of N = ' + X + ' of ' + paras.length + ')', paras.length === 3 && X === 3 && used.length === 3, { paras: paras, used: used });
  var acc = q('SELECT ad_role_id AS r FROM ad_process_access WHERE ad_process_id=9550001').map(function (r) { return r.r; });
  var mn = one('SELECT m.name AS n, t.parent_id AS p FROM ad_menu m JOIN ad_treenodemm t ON t.node_id=m.ad_menu_id AND t.ad_tree_id=10 WHERE m.ad_menu_id=9550001');
  var seqChk = one("SELECT t.parent_id AS p FROM ad_menu m JOIN ad_treenodemm t ON t.node_id=m.ad_menu_id AND t.ad_tree_id=10 WHERE m.name='Sequence Check'");
  // A1 (bim-compiler prompts/SQL_DOCTOR.md §D10.17, owner 2026-12-03): ONLY SuperUser/System (roles 0 and 1000000) and the GardenWorld Admin (102): parity debugging, never a client born later
  var allRoles = q("SELECT ad_role_id AS r FROM ad_role WHERE isactive='Y'").map(function (r) { return r.r; }), others = acc.filter(function (r) { return [0, 1000000, 102].indexOf(r) < 0; });
  say('§DOCP-ACCESS roles_with_access=' + J(acc.slice().sort(function (a, b) { return a - b; })) + ' of ' + allRoles.length + ' active roles');
  var mn = one('SELECT t.parent_id AS p FROM ad_menu m JOIN ad_treenodemm t ON t.node_id=m.ad_menu_id AND t.ad_tree_id=10 WHERE m.ad_menu_id=9550001'), sc = one("SELECT t.parent_id AS p FROM ad_menu m JOIN ad_treenodemm t ON t.node_id=m.ad_menu_id AND t.ad_tree_id=10 WHERE m.name='Sequence Check'");
  check('PLUG', 'menu', 'one menu leaf in the same folder as Sequence Check', !!mn && !!sc && mn.p === sc.p, { mn: mn, sc: sc });
  check('PLUG', 'access', 'A1: the doctor has access rows for exactly the roles 0, 1000000 and 102 (' + acc.length + ' of ' + allRoles.length + ' active roles) and for no other role', J(acc.slice().sort(function (a, b) { return a - b; })) === '[0,102,1000000]' && others.length === 0, { acc: acc, others: others });
  var rd = function (f) { try { return fs.readFileSync(path.join(ERP, f), 'utf8'); } catch (e) { return ''; } };
  check('PLUG', 'wiring', 'installed STOPPED (builtins.json installOnly) and both files in the precache list (sw.js) - file names only',
    (JSON.parse(rd('plugins/builtins.json') || '{}').installOnly || []).indexOf('plugins/sql_doctor.mjs') >= 0 && /'plugins\/sql_doctor\.mjs'/.test(rd('sw.js')) && /'plugins\/sql_doctor_process\.mjs'/.test(rd('sw.js')), {});
  check('PLUG', 'lib', 'the library (checks.js + check_links.js) loaded in activate: 15 checks, 15 links', /checks=15 links=15/.test(libLine.join(' ')), libLine);
  verdict('PLUG');

  // ═══ ACCESS (A2 + A3): a client born AFTER the plugin started must not get the doctor, nor any System-level process ═══
  var G = require(path.join(ERP, 'genesis.js'));
  var shim = { prepare: function (sql) { return { all: function () { return q(sql); }, run: function (row) { var b = {}; Object.keys(row || {}).forEach(function (x) { b['@' + x] = row[x] == null ? null : row[x]; }); var st = db.prepare(sql); try { st.bind(b); st.step(); } finally { st.free(); } } }; } };
  var born = G.birthTenant({ clientName: 'Access Probe', currencyId: 100, currencyIso: 'USD', currencyPrecision: 2, adminUser: 'accAdmin', dateAcct: '2026-12-03', countryId: 100 });
  var rb = G.rebandGenesis({ groups: born.groups, refs: born.refs, input: born.input, tip: born.tip }, { clientId: G.nextClientId(shim) });
  G.mergeGenesisInto(rb.groups, shim); var R = rb.refs; require(path.join(ERP, 'ad_role_access_overlay.js')).rolesCreated(db, R.clientId, R.orgId);
  var role = R.roleAdminId, lvl = one('SELECT userlevel AS u FROM ad_role WHERE ad_role_id=?', [role]), AL = lvl && lvl.u === 'S  ' ? ['4', '7', '6'] : lvl && lvl.u === ' C ' ? ['7', '6', '3', '2'] : [ '7', '6', '3', '2', '1'];
  var grantedDoc = one('SELECT 1 AS x FROM ad_process_access WHERE ad_role_id=? AND ad_process_id=9550001', [role]), grantedSeq = one('SELECT 1 AS x FROM ad_process_access WHERE ad_role_id=? AND ad_process_id=258', [role]);
  var judgeA2 = function (r) { return !one('SELECT 1 AS x FROM ad_process_access WHERE ad_role_id=? AND ad_process_id=9550001', [r]); };
  check('ACCESS', 'A2-new-client-no-doctor', 'the admin role of a client born after the plugin started (role ' + role + ', UserLevel ' + J(lvl && lvl.u) + ') has NO access row for the doctor', !grantedDoc && judgeA2(role), { role: role, grantedDoc: !!grantedDoc });
  var want = q("SELECT ad_process_id AS id FROM ad_process WHERE isactive='Y' AND accesslevel IN ('" + AL.join("','") + "')").map(function (r) { return r.id; }), have = q('SELECT ad_process_id AS id FROM ad_process_access WHERE ad_role_id=?', [role]).map(function (r) { return r.id; });
  var lacking = want.filter(function (id) { return have.indexOf(id) < 0; }), extra = have.filter(function (id) { return want.indexOf(id) < 0; });
  say('§DOCP-ACCESS born_role=' + role + ' level=' + J(lvl && lvl.u) + ' processes_allowed_by_level=' + want.length + ' granted=' + have.length + ' lacking=' + lacking.length + ' extra=' + extra.length);
  check('ACCESS', 'A3-level-rule-both-ways', 'the born role gets exactly the processes its UserLevel allows (' + (want.length - lacking.length) + ' of ' + want.length + ' granted, none of AccessLevel 4: Sequence Check granted=' + !!grantedSeq + ', ' + extra.length + ' extra)', want.length > 0 && lacking.length === 0 && extra.length === 0 && !grantedSeq, { lacking: lacking.slice(0, 5), extra: extra.slice(0, 5) });
  // RED CONTROL: the OLD rule (every active process, no level) gives the born role the doctor; the same judge A2 must flag it
  var ctl = 9999991; db.run("INSERT INTO ad_process_access (ad_client_id, ad_org_id, ad_role_id, ad_process_id, isactive, isreadwrite) SELECT 11, 0, " + ctl + ", ad_process_id, 'Y', 'Y' FROM ad_process WHERE isactive='Y'");
  check('ACCESS', 'A2-red-control', 'with the OLD rule (every active process granted) the same judge sees the doctor reachable, so A2 can fail', judgeA2(ctl) === false, {});
  db.run('DELETE FROM ad_process_access WHERE ad_role_id=' + ctl);
  verdict('ACCESS');

  // ═══ the run helper: ONE Trx like the host, read the process log and the ops it would commit ═══
  var S = { clientId: 11, orgId: 11, userId: 100, roleId: 102, actor: 'witness:sql-doctor' };
  async function run(params) {   // the host's contract: a process's async rest (pi.then) is awaited before its log is read (idempiere.html §PROC-ASYNC; the Checkup sections, SQL_DOCTOR.md §D12.3 P3)
    SEEN.length = 0;
    var trx = new ML.Trx(k.q, k.env(S)), r = AP.runInTrx(trx, 9550001, { params: params || {} }), t = r.ok && typeof r.then === 'function' ? await r.then() : null;
    return { ok: !!r.ok && (!t || t.ok !== false), summary: t ? t.summary : r.summary, logs: r.logs || [], ops: r.ok ? trx.groupOps().length : -1, say: SEEN.slice() };
  }
  function digest() { var h = crypto.createHash('sha256'); ['c_invoice', 'c_order', 'fact_acct', 'c_invoiceline', 'c_orderline'].forEach(function (t) { h.update(J(q('SELECT * FROM ' + t + ' ORDER BY 1')) ); }); return h.digest('hex'); }
  function parse(logs) { var o = {}; logs.forEach(function (l) { var m = /^\[([A-Z-]+)\] (CLEAN|FOUND|INCONCLUSIVE|CRASHED) judged=(\d+) found=(\d+)/.exec(l.msg || ''); if (m) o[m[1]] = { v: m[2], judged: +m[3], found: +m[4] }; }); return o; }

  // ═══ CLEAN: the same answer as the library, and no write ═══
  var C = require(path.join(ERP, '..', 'sql', 'doctor', 'checks.js')), d0 = digest();
  var lib = C.run({ query: function (s, p) { return q(s, p); }, __dict: null }, { asOf: '2026-12-03', stuckDays: 30 }), libMap = {};
  lib.ran.forEach(function (r) { libMap[r.id] = { v: r.verdict, judged: r.judged, found: r.found }; });
  var r1 = await run({ AsOfDate: '2026-12-03' }), got = parse(r1.logs);
  say('§DOCP-RUN ok=' + r1.ok + ' ops=' + r1.ops + ' lines=' + r1.logs.length + ' summary=' + r1.summary);
  check('CLEAN', 'ok', 'the process answers ok with a summary that says nothing was changed', r1.ok && /Nothing was changed/.test(String(r1.summary)), { ok: r1.ok, summary: r1.summary });
  check('CLEAN', 'same-as-library', 'per check, verdict + judged + found equal the node library on the same books (X of N checks = ' + Object.keys(libMap).length + ')', J(got) === J(libMap) && Object.keys(libMap).length > 0, { got: got, lib: libMap });
  check('CLEAN', 'no-write', 'no op committed and the touched tables hash the same after the run (the doctor never writes)', r1.ops === 0 && digest() === d0, { ops: r1.ops });
  check('CLEAN', 'inconclusive-said', 'a check whose population is empty is reported INCONCLUSIVE in the log, not clean', Object.keys(got).every(function (id) { return got[id].judged > 0 || got[id].v === 'INCONCLUSIVE'; }), got);
  verdict('CLEAN');

  // ═══ PLANT: one wrong header total = one more DOC-TOTALS finding, with a working zoom pair ═══
  var inv = one('SELECT h.c_invoice_id AS id FROM c_invoice h WHERE EXISTS (SELECT 1 FROM c_invoiceline l WHERE l.c_invoice_id=h.c_invoice_id) AND ABS(COALESCE(h.totallines,0) - COALESCE((SELECT SUM(linenetamt) FROM c_invoiceline l WHERE l.c_invoice_id=h.c_invoice_id),0)) < 0.005 ORDER BY 1 LIMIT 1');
  check('PLANT', 'target', 'a consistent invoice with lines exists to plant on (population not empty)', !!inv, {});
  if (inv) {
    db.run('UPDATE c_invoice SET totallines = COALESCE(totallines,0) + 7 WHERE c_invoice_id=?', [inv.id]);
    var r2 = await run({ Check: 'DOC-TOTALS' }), g2 = parse(r2.logs), tid = one("SELECT ad_table_id AS i FROM ad_table WHERE lower(tablename)='c_invoice' ORDER BY isview, 1 LIMIT 1").i;
    var line = r2.logs.filter(function (l) { return /^\[DOC-TOTALS\] TotalLines/.test(l.msg || '') && l.recordId === inv.id; })[0];
    say('§DOCP-PLANT invoice=' + inv.id + ' before=' + J(libMap['DOC-TOTALS']) + ' after=' + J(g2['DOC-TOTALS']) + ' zoom=' + J(line && { tableId: line.tableId, recordId: line.recordId }));
    check('PLANT', 'one-more', 'DOC-TOTALS found rose by exactly 1 (' + libMap['DOC-TOTALS'].found + ' -> ' + (g2['DOC-TOTALS'] && g2['DOC-TOTALS'].found) + ') and no other check was run', !!g2['DOC-TOTALS'] && g2['DOC-TOTALS'].found === libMap['DOC-TOTALS'].found + 1 && Object.keys(g2).length === 1, { g2: g2 });
    check('PLANT', 'zoom', 'the finding line carries AD_Table_ID (c_invoice) + Record_ID = the planted invoice (an independent SELECT names it)', !!line && line.tableId === tid && line.recordId === inv.id, { line: line, tid: tid });
    check('PLANT', 'links', 'the log says where the rule comes from (legacy file + symbol) and which process repairs it, and that the doctor changes nothing',
      r2.logs.some(function (l) { return /^\[DOC-TOTALS\] rule from: .*MInvoiceLine\.java public boolean updateHeaderTax/.test(l.msg || ''); }) && r2.logs.some(function (l) { return /^\[DOC-TOTALS\] repair through: .*changes nothing/.test(l.msg || ''); }), r2.logs.map(function (l) { return l.msg; }).slice(-4));
    db.run('UPDATE c_invoice SET totallines = totallines - 7 WHERE c_invoice_id=?', [inv.id]);   // put the witness's own plant back
    var r2b = await run({ Check: 'DOC-TOTALS' }), g2b = parse(r2b.logs);
    check('PLANT', 'undone', 'with the plant removed the count returns to ' + libMap['DOC-TOTALS'].found + ' (the finding was the plant, not noise)', g2b['DOC-TOTALS'] && g2b['DOC-TOTALS'].found === libMap['DOC-TOTALS'].found, g2b);
  }
  verdict('PLANT');

  // ═══ SKIP: the doctor never reads the clock ═══
  var r3 = await run({ Check: 'DOC-STUCK' }), skipped = r3.logs.some(function (l) { return /^\[DOC-STUCK\] SKIPPED: no as-of date/.test(l.msg || ''); });
  var r4 = await run({ Check: 'DOC-STUCK', AsOfDate: '2026-12-03' }), g4 = parse(r4.logs);
  check('SKIP', 'no-date', 'without an As-Of date DOC-STUCK is SKIPPED with its reason and judges nothing', skipped && !parse(r3.logs)['DOC-STUCK'], r3.logs.map(function (l) { return l.msg; }));
  check('SKIP', 'with-date', 'with an As-Of date it runs (verdict printed, judged > 0 or INCONCLUSIVE)', !!g4['DOC-STUCK'], g4);
  verdict('SKIP');

  // ═══ REFUSE ═══
  var d1 = digest(), r5 = await run({ Check: 'NOT-A-CHECK' });
  check('REFUSE', 'unknown-id', 'an unknown check id fails the process naming it, nothing written', !r5.ok && /unknown check id: NOT-A-CHECK/.test(String(r5.summary)) && digest() === d1, { ok: r5.ok, summary: r5.summary });
  verdict('REFUSE');

  // ═══ BLAME (bim-compiler prompts/SQL_DOCTOR.md §D11.18 2-3, W-BLAME-PROCESS): the follow-up on a finding line names THAT finding; running it names the planted transaction; it writes nothing ═══
  var bparas = q("SELECT columnname AS c FROM ad_process_para WHERE ad_process_id=9550002 AND isactive='Y' ORDER BY seqno").map(function (r) { return r.c; }), bused = namesIn(bsrc);
  var bX = bparas.filter(function (n) { return bused.indexOf(n) >= 0; }).length;
  check('BLAME', 'paras', 'AD_Process 9550002 (SQL Doctor Blame) has exactly the parameters its prepare() reads (X of N = ' + bX + ' of ' + bparas.length + ')', bparas.length === 5 && bX === 5 && bused.length === 5 && !!AP.JAVA['org.kernel.doctor.SQLDoctorBlame'], { bparas: bparas, bused: bused });
  var bacc = q('SELECT ad_role_id AS r FROM ad_process_access WHERE ad_process_id=9550002').map(function (r) { return r.r; }).sort(function (a, b) { return a - b; });
  check('BLAME', 'access', 'Blame has access rows for exactly the roles 0, 102, 1000000 (the doctor\'s own, §D10.17)', J(bacc) === '[0,102,1000000]', bacc);
  // the page's shape on node: the BASE = the books now (a copy), the SIDECAR = the REAL KernelOps.commitGroup over the groups committed from here on; the process reads the same three globals as in the page
  var invB = one('SELECT h.c_invoice_id AS id, h.totallines AS t FROM c_invoice h WHERE EXISTS (SELECT 1 FROM c_invoiceline l WHERE l.c_invoice_id=h.c_invoice_id) AND ABS(COALESCE(h.totallines,0) - COALESCE((SELECT SUM(linenetamt) FROM c_invoiceline l WHERE l.c_invoice_id=h.c_invoice_id),0)) < 0.005 ORDER BY 1 LIMIT 1');
  var others = q("SELECT c_invoice_id AS id, description AS d FROM c_invoice WHERE c_invoice_id<>? ORDER BY 1 LIMIT 6", [invB.id]), SQLf = { Database: db.constructor }, base = new SQLf.Database(db.export()), j0 = k.journal.length;
  var upd = function (t, id, ch) { var row = one('SELECT * FROM ' + t + ' WHERE ' + t + '_id=?', [id]), c = {}; Object.keys(ch).forEach(function (x) { c[x] = { old: row[x], new: ch[x] }; }); return { op_type: 'CRUD_UPDATE', key: t, table: t, verb: 'update', id: id, changes: c }; };
  others.slice(0, 3).forEach(function (o, i) { k.commit(S, [upd('c_invoice', o.id, { description: 'blame witness honest edit ' + i })], { ws: 'witness:honest' }); });
  k.commit(S, [upd('c_invoice', invB.id, { totallines: Number(invB.t) + 7 })], { ws: 'witness:planted' }); var plantedSeq = k.journal.length - j0;
  others.slice(3, 6).forEach(function (o, i) { k.commit(S, [upd('c_invoice', o.id, { description: 'blame witness honest edit ' + (3 + i) })], { ws: 'witness:honest' }); });
  require(path.join(ERP, 'kernel_ops.js')); var KO = global.window.KernelOps, sdb = new SQLf.Database(), hist = k.journal.slice(j0);
  for (var hi = 0; hi < hist.length; hi++) await KO.commitGroup(sdb, hist[hi].payload.ops.map(function (o) { return { op_type: o.op_type, params: o }; }), { gid: 'g' + (hi + 1) });
  global.window.SQL = SQLf; global.window.__idmpDb = base; global.window.__crud = { kernelDb: function () { return sdb; } };
  var rd2 = await run({ Check: 'DOC-TOTALS' }), fl = SEEN.length, follow = null;
  // the follow-ups are on the ProcessInfo's serializable object: re-run through runInTrx to read it
  var trxF = new ML.Trx(k.q, k.env(S)), rF = AP.runInTrx(trxF, 9550001, { params: { Check: 'DOC-TOTALS' } }); follow = (rF.object && rF.object.followUps) || [];
  var findLines = (rF.logs || []).map(function (l, i) { return { l: l, i: i }; }).filter(function (x) { return /^\[DOC-TOTALS\] TotalLines/.test(x.l.msg || ''); });
  var fuOf = follow.filter(function (f) { var l = rF.logs[f.line]; return l && l.recordId === invB.id; })[0];
  say('§DOCP-BLAME history=' + hist.length + ' planted=#' + plantedSeq + ' findingLines=' + findLines.length + ' followUps=' + follow.length + ' planted_followUp=' + J(fuOf || null));
  check('BLAME', 'followups', 'one follow-up per finding line, each on THAT line and naming its check + target (' + follow.length + ' of ' + findLines.length + ')', findLines.length > 0 && follow.length === findLines.length && follow.every(function (f) { var l = rF.logs[f.line]; return l && /^\[DOC-TOTALS\] /.test(l.msg) && f.ad_process_id === 9550002 && f.params.Check === 'DOC-TOTALS' && l.msg.indexOf('(' + f.params.TableName + ' ' + f.params.RecordKey + ')') >= 0; }), { follow: follow.slice(0, 2), lines: findLines.slice(0, 2) });
  var d2 = digest(), sb0 = crypto.createHash('sha256').update(Buffer.from(sdb.export())).digest('hex');
  var trxB = new ML.Trx(k.q, k.env(S)), rB = AP.runInTrx(trxB, 9550002, { params: (fuOf || {}).params || {} }), bOps = rB.ok ? trxB.groupOps().length : -1;
  var tr = rB.then ? await rB.then() : null, blog = (rB.logs || []).map(function (l) { return l.msg; }), bline = SEEN.filter(function (l) { return l.indexOf('§DOCTOR-BLAME') === 0; }).pop() || '';
  say('§DOCP-BLAME-RUN ok=' + rB.ok + ' ops=' + bOps + ' then=' + J(tr) + ' ' + bline); blog.forEach(function (m) { say('  §DOCP-BLAME-LOG ' + m); });
  var made = blog.filter(function (m) { return /^\[DOC-TOTALS\] made by transaction (\d+) of (\d+)/.test(m); })[0] || '', mm = /transaction (\d+) of (\d+)/.exec(made) || [];
  check('BLAME', 'culprit', 'run from the follow-up, Blame names the planted transaction (' + plantedSeq + ' of ' + hist.length + ')', !!fuOf && Number(mm[1]) === plantedSeq && Number(mm[2]) === hist.length && /verdict=FOUND/.test(bline), { made: made, bline: bline });
  var zl = (rB.logs || []).filter(function (l) { return /changed by it: c_invoice /.test(l.msg || ''); })[0];
  check('BLAME', 'zoom', 'the record the culprit changed is a zoom line (AD_Table_ID of c_invoice + the planted invoice)', !!zl && zl.recordId === invB.id && zl.tableId === one("SELECT ad_table_id AS i FROM ad_table WHERE lower(tablename)='c_invoice' ORDER BY isview, 1 LIMIT 1").i, zl);
  check('BLAME', 'no-write', 'Blame commits no op, the books and the sidecar hash the same, and says nothing was changed', bOps === 0 && digest() === d2 && crypto.createHash('sha256').update(Buffer.from(sdb.export())).digest('hex') === sb0 && blog.some(function (m) { return /Nothing was changed/.test(m); }) && /ops=0/.test(bline), { ops: bOps });
  var rN = AP.runInTrx(new ML.Trx(k.q, k.env(S)), 9550002, { params: { Check: 'DOC-TOTALS', TableName: 'c_invoice', RecordKey: String(others[0].id) } }), tN = rN.then ? await rN.then() : null, nline = SEEN.filter(function (l) { return l.indexOf('§DOCTOR-BLAME') === 0; }).pop() || '';
  check('BLAME', 'not-seen', 'a record with NO finding: Blame says the books do not show it and names no transaction (INCONCLUSIVE)', /seen=N verdict=INCONCLUSIVE culprit=-/.test(nline) && (rN.logs || []).some(function (l) { return /do not show this finding now/.test(l.msg || ''); }), { nline: nline });
  delete global.window.__crud; var rH = AP.runInTrx(new ML.Trx(k.q, k.env(S)), 9550002, { params: (fuOf || {}).params || {} }), tH = rH.then ? await rH.then() : null;
  check('BLAME', 'no-history', 'with no sidecar on the host, Blame judges nothing and says why (INCONCLUSIVE, no transaction named)', (rH.logs || []).some(function (l) { return /Blame INCONCLUSIVE: no transaction history/.test(l.msg || ''); }) && !(rH.logs || []).some(function (l) { return /made by transaction/.test(l.msg || ''); }), (rH.logs || []).map(function (l) { return l.msg; }));
  verdict('BLAME');

  say('§DOCP-ALL judged=' + ALL.judged + ' failed=' + ALL.failed + ' verdict=' + (!ALL.judged ? 'INCONCLUSIVE' : ALL.failed ? 'FAIL' : 'PASS'));
  process.exit(ALL.failed || !ALL.judged ? 1 : 0);
})().catch(function (e) { _log('§DOCP-CRASH ' + (e && (e.stack || e.message))); process.exit(1); });
