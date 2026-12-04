#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-DOCTOR-VR52100 (bim-compiler prompts/SQL_DOCTOR.md §D12.4): the SQL Doctor used as THE tool on a real crash. READ THE LOG: every verdict is a §VR line, the exit code is not the evidence.
// THE ISSUE (owner 2026-12-05: "If can use the doctor as the tool" -> "Debug the 52100 crash"): every new Sales Order logged "§VALRULE col=c_cashplanline_id vr=52100 ... engine-error:Cannot read
//   properties of undefined (reading 'n')" and NOTHING reached the twin logger, so the doctor was blind to it. Legacy logs a failing lookup SEVERE (MLookup.MLoader.doRun -> logLookup, MLookup.java:1298-1330).
//   TWO MODES of the SAME page: BEFORE = the fix reverted (the shim without convertSql: the crash as it was) - the doctor must find it on its own (R1-R3);
//   AFTER = the fix (crud_overlay _mvB3 -> the ONE convertSql, as legacy DB.prepareStatement -> Convert) - the crash is gone (F1, F2).
//   R1 ROUTED   each lookup failure the page printed as a §VALRULE engine-error / where-failed line is ONE SEVERE record on org.compiere.model.MLookup, method logLookup, message
//               "<Table>.<Column>: Loader - <problem>, Column=<Column>, Table=<source table>" (legacy's shape), its error attached
//   R2 CHECKUP  the SQL Doctor checkup's RUNTIME lists the C_CashPlanLine_ID lookup failure with an Inspect follow-up
//   R3 INSPECT  Inspect on it (the lens on): FAILED 1 is a statement on c_cashplanline (or c_cashplan) with its error - the doctor names the cause, nobody reads code first
//   R4 § KEPT   the §VALRULE line is still printed for the same column
//   M  MEASURE  the denominator, read in the RUNNING page (seed + boot patch + overlays): the displayed lookup fields (AD_Reference 19 TableDir, active, displayed) whose target table does not exist
//               (X of N, the tables named) - the fix is decided on these numbers, not on the seed file
//   F1 GONE     AFTER: no MLookup SEVERE record and no §VALRULE engine-error for c_cashplanline_id on a new Sales Order
//   F2 APPLIED  AFTER: the §VALRULE line for c_cashplanline_id says verdict=applied (the rule runs, as legacy)
//   MUTANTS (VR_MUTANTS=1, on BEFORE): M1 the routing call removed from _valRuleFilter (R1 must FAIL); M2 Inspect's FAILED lines not listed (R3 must FAIL). The unmutated run is the control.
// Command: node erp/tests/witness_doctor_vr52100.js 2>&1 | tee /tmp/doctor_logs/witness_doctor_vr52100.log
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ERP = path.join(__dirname, '..'), ROOT = path.join(ERP, '..'), say = (s) => process.stdout.write(s + '\n');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.db': 'application/octet-stream', '.css': 'text/css', '.wasm': 'application/wasm', '.sql': 'text/plain', '.png': 'image/png' };
const T = { judged: 0, failed: 0, keys: [] };
function check(key, rule, ok, info) { T.judged++; if (!ok) { T.failed++; T.keys.push(key); } say('  §VR-CHECK key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '" got=' + JSON.stringify(info === undefined ? null : info).slice(0, 700)); return ok; }
const W = (ms) => new Promise((r) => setTimeout(r, ms));
const serve = (mut) => new Promise((r) => { const s = http.createServer((req, res) => { const p = decodeURIComponent(req.url.split('?')[0]); fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { res.writeHead(404); res.end(); return; }
  if (mut && mut[p]) b = Buffer.from(mut[p](b.toString('utf8')));
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); res.end(b); }); }); s.listen(0, () => r(s)); });
const rows = (pg) => pg.evaluate(() => [].map.call(document.querySelectorAll('.idmp-procresult .pl-row'), (r) => ({ t: r.textContent, follow: [].map.call(r.querySelectorAll('a.pl-follow'), (a) => a.textContent) })));
async function probe(PW, mut) {
  const srv = await serve(mut), port = srv.address().port, br = await PW.chromium.launch({ headless: true }), out = {};
  try {
    const ctx = await br.newContext({ viewport: { width: 1400, height: 950 } }), logs = [], errs = [];
    let pg = await ctx.newPage();
    await pg.goto('http://localhost:' + port + '/erp/idempiere.html?seed=ad_seed.db&login=System', { waitUntil: 'networkidle', timeout: 150000 });
    await pg.waitForFunction(() => window.PluginEngine && document.querySelector('#idmp-tree .idmp-row'), null, { timeout: 120000 });
    await pg.evaluate(async () => { await window.PluginEngine._reg().startBundle('org.kernel.doctor'); await window.PluginEngine.persist(); }); await pg.close();
    pg = await ctx.newPage(); pg.on('console', (m) => logs.push(m.text())); pg.on('pageerror', (e) => errs.push(String(e.message)));
    await pg.goto('http://localhost:' + port + '/erp/idempiere.html?seed=ad_seed.db&login=GardenAdmin&window=143', { waitUntil: 'networkidle', timeout: 150000 });
    await pg.waitForSelector('[data-ad-table]', { timeout: 120000 }); await W(1500);
    // the developer turns the lens on, then opens a NEW Sales Order (its lookups run)
    await pg.addScriptTag({ url: '/devtools/hover/erp_lens.js' }); await pg.waitForFunction(() => window.__ERP_LENS && window.SqlLens && window.SqlLens.isOn(), null, { timeout: 30000 });
    const n0 = logs.length; await pg.click('#idmp-toolbar [data-tb="new"]'); await pg.waitForSelector('#idmp-inline-mount .cfrow', { timeout: 15000 }); await W(2500);
    out.vrLines = logs.slice(n0).filter((l) => /^§VALRULE .*verdict=(engine-error|where-failed)/.test(l));
    out.cpApplied = logs.slice(n0).filter((l) => /^§VALRULE col=c_cashplanline_id vr=52100 .*verdict=applied/.test(l)).length;
    out.recs = await pg.evaluate(() => window.CLog.RuntimeCollector.getRecords().filter((r) => r.loggerName === 'org.compiere.model.MLookup').map((r) => ({ seq: r.seq, level: r.level.getName(), method: r.sourceMethodName, msg: r.message, thrown: !!r.thrown })));
    // the doctor: the menu, Run
    await pg.evaluate(() => { const f = document.getElementById('idmp-menu-filter'); f.value = 'SQL Doctor'; f.dispatchEvent(new Event('input', { bubbles: true })); }); await W(800);
    await pg.evaluate(() => { const r = [].find.call(document.querySelectorAll('#idmp-tree .idmp-row.leaf'), (e) => e.offsetParent && /^\W*SQL Doctor$/.test(e.textContent.trim())); if (r) r.click(); }); await W(1500);
    const n1 = logs.length; await pg.evaluate(() => { const b = [].find.call(document.querySelectorAll('.idmp-procpane button'), (x) => /^run$/i.test(x.textContent.trim())); if (b) b.click(); });
    for (let i = 0; i < 300 && !logs.slice(n1).some((l) => /§DOCTOR-CHECKUP/.test(l)); i++) await W(200); await W(1000);
    out.checkup = await rows(pg);
    // Inspect on the C_CashPlanLine_ID lookup line
    const n2 = logs.length;
    out.clicked = await pg.evaluate(() => { const r = [].find.call(document.querySelectorAll('.idmp-procresult .pl-row'), (x) => /^\[RUNTIME\].*MLookup\.logLookup: C_CashPlanLine\.C_CashPlanLine_ID: Loader/.test(x.textContent)); const a = r && r.querySelector('a.pl-follow'); if (a) { a.click(); return true; } return false; });
    await W(1200); await pg.evaluate(() => { const b = [].find.call(document.querySelectorAll('.idmp-procpane button'), (x) => /^run$/i.test(x.textContent.trim())); if (b) b.click(); });
    for (let i = 0; i < 200 && !logs.slice(n2).some((l) => /§DOCTOR-INSPECT/.test(l)); i++) await W(200); await W(800);
    out.inspect = logs.slice(n2).filter((l) => /§DOCTOR-INSPECT/.test(l)).pop() || ''; out.inspectRows = (await rows(pg)).map((r) => r.t);
    // MEASURE in the running page: displayed TableDir lookups whose target table is missing
    out.measure = await pg.evaluate(() => { const q = (s) => { const r = window.__idmpDb.exec(s); return r.length ? r[0].values : []; };
      const phys = {}; q("SELECT lower(name) FROM sqlite_master WHERE type IN ('table','view')").forEach((v) => { phys[v[0]] = 1; });
      const fk = q("SELECT DISTINCT lower(t.tablename), c.columnname FROM ad_field f JOIN ad_column c ON c.ad_column_id=f.ad_column_id JOIN ad_tab tb ON tb.ad_tab_id=f.ad_tab_id JOIN ad_table t ON t.ad_table_id=tb.ad_table_id WHERE f.isactive='Y' AND f.isdisplayed='Y' AND c.isactive='Y' AND c.ad_reference_id=19 AND c.columnname LIKE '%_ID'")
        .filter((v) => phys[v[0]]).map((v) => ({ src: v[0], col: v[1], tgt: String(v[1]).slice(0, -3).toLowerCase() }));
      const miss = fk.filter((x) => !phys[x.tgt]), by = {}; miss.forEach((x) => { by[x.tgt] = (by[x.tgt] || 0) + 1; });
      return { N: fk.length, X: miss.length, tables: Object.keys(by).length, top: Object.keys(by).sort((a, b) => by[b] - by[a]).slice(0, 25).map((k) => k + ':' + by[k]), cashplan: !!phys.c_cashplanline }; });
    out.errs = errs;
  } finally { await br.close(); srv.close(); }
  return out;
}
(async () => {
  let PW; try { PW = require(require('../../witness_kit/paths.js').nodeModule('playwright')); } catch (e) { say('§VR verdict=INCONCLUSIVE judged=0 why=' + e.message); process.exit(2); }
  const BEFORE = { '/erp/crud_overlay.js': (s) => s.replace("      if (A && typeof A.convertSql === 'function') sql = A.convertSql(sql);\n", '') };
  const o = await probe(PW, BEFORE), a = await probe(PW, null);
  say('§VR-AFTER ' + JSON.stringify({ vrLines: a.vrLines.length, recs: a.recs.length }));
  a.vrAll = a.vrAll || [];
  say('§VR-RUN ' + JSON.stringify({ vrLines: o.vrLines.length, recs: o.recs.length, clicked: o.clicked, inspect: o.inspect }).slice(0, 900));
  o.vrLines.forEach((l) => say('  §VR-LINE ' + l.slice(0, 260))); o.recs.forEach((r) => say('  §VR-RECORD ' + JSON.stringify(r).slice(0, 300)));
  o.inspectRows.filter((t) => /^\[INSPECT\]/.test(t)).forEach((t) => say('  §VR-INSPECT ' + t.slice(0, 300)));
  say('§VR-MEASURE running_page displayed_tabledir_lookups=' + o.measure.N + ' target_missing=' + o.measure.X + ' tables=' + o.measure.tables + ' c_cashplanline_present=' + o.measure.cashplan + ' top=' + JSON.stringify(o.measure.top));
  const cp = o.recs.filter((r) => /^C_CashPlanLine\.C_CashPlanLine_ID: Loader - .+, Column=C_CashPlanLine_ID, Table=C_Order$/.test(r.msg) && r.level === 'SEVERE' && r.method === 'logLookup' && r.thrown);
  const vrCols = o.vrLines.length, cpLines = o.vrLines.filter((l) => /col=c_cashplanline_id/.test(l)).length;
  check('R1-routed', 'BEFORE: every lookup failure of the New is an MLookup.logLookup SEVERE record in legacy\'s message shape with its error, at least one per §VALRULE engine-error line (a failing lookup can skip its § line: measured 5 records vs 4 lines)', vrCols > 0 && o.recs.length >= vrCols && cp.length === o.recs.length && cpLines > 0, { vrCols, recs: o.recs.length, cp: cp.length, cpLines });
  const rt = (o.checkup || []).filter((r) => /^\[RUNTIME\].*MLookup\.logLookup: C_CashPlanLine\.C_CashPlanLine_ID: Loader/.test(r.t) && r.follow.indexOf('Inspect') >= 0);
  check('R2-checkup', 'the checkup\'s RUNTIME lists the C_CashPlanLine_ID lookup failure with an Inspect follow-up', rt.length >= 1, { n: rt.length });
  const f1 = (o.inspectRows || []).find((t) => /^\[INSPECT\] FAILED 1:/.test(t)) || '';
  check('R3-inspect', 'Inspect (the lens on) names the cause first: FAILED 1 is a statement on c_cashplanline / c_cashplan with its error', o.clicked && /verdict=FAILED/.test(o.inspect) && /tables=[^ ]*c_cashplan/.test(o.inspect) && /c_cashplan/i.test(f1) && / -> .+/.test(f1), { inspect: o.inspect, first: f1.slice(0, 300) });
  check('R4-section-line', 'the §VALRULE line is still printed for c_cashplanline_id', cpLines > 0, { cpLines });
  check('M-measured', 'the denominator is measured in the running page (N > 0): X of N displayed lookups point at a missing table (measured, said in §VR-MEASURE; the node run\'s "no such table" was a node-only artefact)', o.measure.N > 0, o.measure);
  check('V-no-page-errors', 'no page error (before and after)', o.errs.length === 0 && a.errs.length === 0, o.errs.concat(a.errs).slice(0, 3));
  check('F1-gone', 'AFTER the fix: no MLookup SEVERE and no §VALRULE engine-error / where-failed line on a new Sales Order', a.recs.length === 0 && a.vrLines.length === 0, { recs: a.recs.length, vrLines: a.vrLines });
  check('F2-applied', 'AFTER the fix: the §VALRULE line for c_cashplanline_id says verdict=applied', a.cpApplied > 0, { cpApplied: a.cpApplied });
  let mut = '';
  if (process.env.VR_MUTANTS === '1') {
    const base = { j: T.judged, f: T.failed }, res = [];
    const m1 = await probe(PW, { '/erp/crud_overlay.js': (s) => BEFORE['/erp/crud_overlay.js'](s).replace("catch (e1) { _lookupSevere(f, e && e.key, e1); return { verdict: 'engine-error:'", "catch (e1) { return { verdict: 'engine-error:'") });
    const c1 = m1.recs.filter((r) => /^C_CashPlanLine\.C_CashPlanLine_ID/.test(r.msg)).length === 0; res.push(c1); say('§VR-MUTANT M1 routing-removed caught=' + (c1 ? 'Y' : 'N'));
    const m2 = await probe(PW, Object.assign({}, BEFORE, { '/erp/plugins/sql_doctor_process.mjs': (s) => s.replace("(v.failed || []).slice(0, 4).forEach(", "[].slice(0, 4).forEach(") }));
    const c2 = !(m2.inspectRows || []).some((t) => /^\[INSPECT\] FAILED 1:/.test(t)); res.push(c2); say('§VR-MUTANT M2 failed-not-listed caught=' + (c2 ? 'Y' : 'N'));
    T.judged = base.j; T.failed = base.f; mut = ' mutants=' + res.filter(Boolean).length + '/2'; if (res.some((x) => !x)) T.failed++;
  }
  const V = !T.judged ? 'INCONCLUSIVE' : T.failed ? 'FAIL' : 'PASS';
  say('§VR VERDICT ' + V + ' judged=' + T.judged + ' failed=' + T.failed + mut + (T.keys.length ? ' failing=' + T.keys.join(',') : ''));
  process.exit(V === 'PASS' ? 0 : 1);
})().catch((e) => { say('§VR VERDICT FAIL threw: ' + (e && (e.stack || e.message))); process.exit(1); });
