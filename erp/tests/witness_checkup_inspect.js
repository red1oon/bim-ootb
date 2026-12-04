#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-CHECKUP + W-INSPECT-NOROW (bim-compiler prompts/SQL_DOCTOR.md §D12.3 P2-P4), the journey-2 path driven like a user in the REAL page. READ THE LOG: every verdict is a §CHK line.
// THE ISSUE (owner 2026-12-04: "the doctor is more for runtime ... show [the fault] on the panel, click on Doctor, it shows the usual standard console logging ... and the panel similar to browser
//   inspector but specific to the kernel"): something fails at runtime -> the Checkup names it (even at the default level, where legacy's Errors tab is empty) -> Inspect shows what the code READ
//   before it failed, the read that found NO row first -> the missing row is added -> the retry saves. The case is REAL missing data (Lawn Fertilizer, M_Product 50008, has no price on the
//   Standard list, version 104); nothing is planted. The plugin is started once as System and persisted, as an administrator would; the user is GardenWorld Admin.
//   C1 KERNEL-LOG  the line says intact with N signed operations, N == count(kernel_ops) of the live sidecar; the live kernel_ops rows are identical before and after; an EDITED copy fails
//                  the same verifier at the edited op (the check can fail: not vacuous)
//   C2 RECENT      the transaction numbers shown == the last 10 of an independent walk of kernel_ops (gid groups of CRUD ops, undone=0, no branch), newest first
//   C3 RUNTIME     at the default WARNING (Errors tab: 0 records) the Checkup lists the two refusals' MOrderLine.save + GridTable.fireDataStatusEEvent lines, "(c_orderline, not saved)",
//                  each with an Inspect follow-up
//   I1 NOROW       Inspect on the refusal made with the lens ON: the first-ranked no-row read is the m_productprice SELECT carrying product 50008, with a code line; the lens panel shows it first
//   I3 LENS-OFF    Inspect on the refusal made with the lens OFF says INCONCLUSIVE (nothing recorded), never an empty answer
//   I2 FIXED       after the missing Product Price row is added, the same line saves (a c_orderline row for 50008, no error on the status line)
//   MUTANTS (CHK_MUTANTS=1): M1 the RuntimeCollector removed from the logger's handlers (C3 must FAIL); M2 the message-text reads NOT set aside (I1 must FAIL: an AD_Message lookup made while
//          writing the failure comes first); M3 the ranking by SHARED-FRAME COUNT (the first rule, measured wrong: a shallow read near the save's entry comes first; I1 must FAIL).
//          The unmutated run is the control.
// Command: node erp/tests/witness_checkup_inspect.js 2>&1 | tee /tmp/doctor_logs/witness_checkup_inspect.log
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), cp = require('child_process');
const ERP = path.join(__dirname, '..'), ROOT = path.join(ERP, '..'), say = (s) => process.stdout.write(s + '\n');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.db': 'application/octet-stream', '.css': 'text/css', '.wasm': 'application/wasm', '.sql': 'text/plain', '.png': 'image/png' };
const T = { judged: 0, failed: 0, keys: [] };
function check(key, rule, ok, info) { T.judged++; if (!ok) { T.failed++; T.keys.push(key); } say('  §CHK-CHECK key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '" got=' + JSON.stringify(info === undefined ? null : info).slice(0, 700)); return ok; }
const W = (ms) => new Promise((r) => setTimeout(r, ms));
const PRODUCT = 50008, BP = '114';
const serve = (mut) => new Promise((r) => { const s = http.createServer((req, res) => { const p = decodeURIComponent(req.url.split('?')[0]); fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { res.writeHead(404); res.end(); return; }
  if (mut && mut[p]) b = Buffer.from(mut[p](b.toString('utf8')));
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); res.end(b); }); }); s.listen(0, () => r(s)); });
async function newRow(pg) { await pg.click('#idmp-toolbar [data-tb="new"]'); await pg.waitForSelector('#idmp-inline-mount .cfrow', { timeout: 15000 }); await pg.waitForTimeout(1200); }
async function lineForm(pg) {
  await pg.click('#idmp-tabstrip >> text=Order Line', { timeout: 10000 }); await pg.waitForTimeout(1500); await newRow(pg);
  await pg.selectOption('#idmp-inline-mount [data-col="m_product_id"]', String(PRODUCT)); await pg.waitForTimeout(1500);
  const q = await pg.$('#idmp-inline-mount [data-col="qtyentered"]'); if (q) { await q.fill('1'); await q.evaluate((e) => e.dispatchEvent(new Event('change', { bubbles: true }))); }
  await pg.waitForTimeout(800);
}
async function save(pg) { await pg.click('#idmp-toolbar [data-tb="save"]'); await pg.waitForTimeout(3000); return pg.evaluate(() => { const s = document.getElementById('idmp-status-main'); return { text: s ? s.textContent : null, err: s ? s.getAttribute('data-error') : null }; }); }
const resultRows = (pg) => pg.evaluate(() => [].map.call(document.querySelectorAll('.idmp-procresult .pl-row'), (r) => ({ t: r.textContent, follow: [].map.call(r.querySelectorAll('a.pl-follow'), (a) => a.textContent) })));
async function runDoctor(pg) {
  await pg.evaluate(() => { const f = document.getElementById('idmp-menu-filter'); f.value = 'SQL Doctor'; f.dispatchEvent(new Event('input', { bubbles: true })); }); await W(800);
  await pg.evaluate(() => { const r = [].find.call(document.querySelectorAll('#idmp-tree .idmp-row.leaf'), (e) => e.offsetParent && /^\W*SQL Doctor$/.test(e.textContent.trim())); if (r) r.click(); }); await W(1500);
  await pg.evaluate(() => { const b = [].find.call(document.querySelectorAll('.idmp-procpane button'), (x) => /^run$/i.test(x.textContent.trim())); if (b) b.click(); });
  await pg.waitForSelector('.idmp-procresult .pl-row', { timeout: 120000 }).catch(() => {}); await W(1500);
  return resultRows(pg);
}
async function inspect(pg, logs, match) {
  const n0 = logs.length;
  const ok = await pg.evaluate((m) => { const rows = [].filter.call(document.querySelectorAll('.idmp-procresult .pl-row'), (r) => r.textContent.indexOf(m.text) >= 0 && /\[RUNTIME\]/.test(r.textContent)); const r = rows[m.nth || 0]; const a = r && r.querySelector('a.pl-follow'); if (a) { a.click(); return true; } return false; }, match);
  if (!ok) return { clicked: false };
  // the follow-up opens Inspect's dialog with the record filled in: Run it as a user does
  await W(1200); await pg.evaluate(() => { const b = [].find.call(document.querySelectorAll('.idmp-procpane button'), (x) => /^run$/i.test(x.textContent.trim())); if (b) b.click(); });
  for (let i = 0; i < 60 && !logs.slice(n0).some((l) => /§DOCTOR-INSPECT/.test(l)); i++) await W(250);
  await W(800);
  return { clicked: true, line: logs.slice(n0).filter((l) => /§DOCTOR-INSPECT/.test(l)).pop() || '', rows: await resultRows(pg),
    panel: await pg.evaluate(() => { const p = document.getElementById('erp-lens-panel'); if (!p) return null; const f = p.querySelector('.erp-lens-norow'); return { mode: p.getAttribute('data-mode'), norow: p.getAttribute('data-norow'), first: f ? { rank: f.getAttribute('data-rank'), text: f.textContent.slice(0, 1500) } : null }; }) };
}

async function probe(PW, mut) {
  const srv = await serve(mut), port = srv.address().port, br = await PW.chromium.launch({ headless: true }), out = {};
  try {
    const ctx = await br.newContext({ viewport: { width: 1400, height: 950 } }), logs = [], errs = [];
    let pg = await ctx.newPage();
    await pg.goto('http://localhost:' + port + '/erp/idempiere.html?seed=ad_seed.db&login=System', { waitUntil: 'networkidle', timeout: 150000 });
    await pg.waitForFunction(() => window.PluginEngine && document.querySelector('#idmp-tree .idmp-row'), null, { timeout: 90000 });
    await pg.evaluate(async () => { await window.PluginEngine._reg().startBundle('org.kernel.doctor'); await window.PluginEngine.persist(); }); await pg.close();
    pg = await ctx.newPage(); pg.on('console', (m) => logs.push(m.text())); pg.on('pageerror', (e) => errs.push(String(e.message)));
    await pg.goto('http://localhost:' + port + '/erp/idempiere.html?seed=ad_seed.db&login=GardenAdmin&window=143', { waitUntil: 'networkidle', timeout: 150000 });
    await pg.waitForSelector('[data-ad-table]', { timeout: 90000 }); await W(1500);
    // the order, then the line: refusal A with the lens OFF
    await newRow(pg); await pg.selectOption('#idmp-inline-mount [data-col="c_bpartner_id"]', BP); await W(1500); out.header = await save(pg);
    out.orderKey = await pg.evaluate(() => { const f = [].find.call(document.querySelectorAll('#idmp-form[data-ad-table][data-ad-record]'), (e) => String(e.getAttribute('data-ad-table')).toLowerCase() === 'c_order'); return f ? f.getAttribute('data-ad-record') : null; });
    await lineForm(pg); out.refusalA = await save(pg);
    // the developer turns the SQL lens on (the overlay, as its bookmarklet does), and saves again: refusal B
    await pg.addScriptTag({ url: '/devtools/hover/erp_lens.js' }); await pg.waitForFunction(() => window.__ERP_LENS && window.SqlLens && window.SqlLens.isOn(), null, { timeout: 30000 });
    out.refusalB = await save(pg);
    out.level = await pg.evaluate(() => ({ root: window.CLog.CLogMgt.getLevel().getName(), errorsTab: window.CLog.CLogErrorBuffer.getLogData(true).length, runtime: window.CLog.RuntimeCollector ? window.CLog.RuntimeCollector.getRecords().length : null }));
    // C1's independent facts, BEFORE the Checkup
    const kfacts = () => pg.evaluate(() => { const k = window.__crud.kernelDb(), r = k.exec('SELECT id, op_hash, parameters FROM kernel_ops ORDER BY id'); const rows = r.length ? r[0].values : []; let h = 0; const s = JSON.stringify(rows); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return { n: rows.length, h: h }; });
    out.kBefore = await kfacts();
    out.checkup = await runDoctor(pg);
    out.kAfter = await kfacts();   // the run's own AD_PInstance (legacy's process record) is committed before the sections read the log: the sections are compared with THIS state
    // C2's independent walk: gid groups of CRUD ops, undone=0, no branch, in first-row order
    out.walk = await pg.evaluate(() => { const k = window.__crud.kernelDb(), r = k.exec("SELECT id, gid, op_type, undone, branch_id, parameters FROM kernel_ops ORDER BY id"); const seen = {}, order = [];
      (r.length ? r[0].values : []).forEach((v) => { if (Number(v[3]) === 1 || (v[4] != null && v[4] !== '')) return; if (!/^CRUD_(CREATE|UPDATE|DELETE)$/.test(String(v[2]))) return; let p = null; try { p = JSON.parse(v[5]); } catch (e) { return; } if (!p || !p.table) return; const g = v[1] == null ? 'row' + v[0] : v[1]; if (!(g in seen)) { seen[g] = order.length + 1; order.push(g); } });
      return { N: order.length, last10: order.map((g, i) => i + 1).slice(-10).reverse() }; });
    out.kAfter2 = await kfacts();
    out.kEdited = await pg.evaluate(async () => { const FR = null; const k = window.__crud.kernelDb(), c = new window.SQL.Database(k.export ? (function () { const ddl = k.exec("SELECT sql FROM sqlite_master WHERE type='table' AND name='kernel_ops'"); const d = new window.SQL.Database(); d.run(ddl[0].values[0][0]); const r = k.exec('SELECT * FROM kernel_ops ORDER BY id'); if (r.length) { const cols = r[0].columns, st = d.prepare('INSERT INTO kernel_ops (' + cols.map((x) => '"' + x + '"').join(',') + ') VALUES (' + cols.map(() => '?').join(',') + ')'); r[0].values.forEach((v) => st.run(v)); st.free(); } const b = d.export(); d.close(); return b; })() : null);
      const mid = c.exec('SELECT id FROM kernel_ops ORDER BY id LIMIT 1 OFFSET 1'); const id = mid.length ? mid[0].values[0][0] : null; c.run("UPDATE kernel_ops SET parameters = replace(parameters, '\"', '\"') || ' ' WHERE id = ?", [id]); const v = await window.KernelOps.verifyChain(c); c.close(); return { edited: id, ok: v.ok, brokeAt: v.brokeAt, why: v.why }; });
    // Inspect: B (lens on) = the newest MOrderLine.save line; A (lens off) = the older one
    out.inspB = await inspect(pg, logs, { text: 'MOrderLine.save', nth: 0 });
    out.checkup2 = await runDoctor(pg);
    out.inspA = await inspect(pg, logs, { text: 'MOrderLine.save', nth: 1 });
    // the fix: the missing Product Price row (the film enters it in its window); then the same line again
    out.fix = await pg.evaluate(async (pid) => { window.__crud.applyOp({ op_type: 'CRUD_CREATE', key: 'm_productprice', table: 'm_productprice', verb: 'create', fields: { m_pricelist_version_id: 104, m_product_id: pid, pricelist: 12, pricestd: 12, pricelimit: 10, ad_client_id: 11, ad_org_id: 0, isactive: 'Y' } }); await new Promise((r) => setTimeout(r, 2500));
      const r = window.__crud.withModelTrx((q) => q('SELECT count(*) AS n FROM m_productprice WHERE m_pricelist_version_id=104 AND m_product_id=' + pid)); return r && r[0] ? Number(r[0].n) : null; }, PRODUCT);
    await pg.evaluate((k) => window.IdmpHost.zoom(143, 'C_Order_ID', k), out.orderKey); await W(2500);
    await lineForm(pg); out.retry = await save(pg);
    out.saved = await pg.evaluate((pid) => { const r = window.__crud.withModelTrx((q) => q('SELECT count(*) AS n FROM c_orderline WHERE m_product_id=' + pid)); return r && r[0] ? Number(r[0].n) : null; }, PRODUCT);
    out.tags = logs.filter((l) => /§DOCTOR-(KERNEL-LOG|RECENT|RUNTIME|CHECKUP|INSPECT)|§ERP_LENS inspect/.test(l));
    out.errs = errs;
  } finally { await br.close(); srv.close(); }
  return out;
}

(async () => {
  let PW; try { PW = require(require('../../witness_kit/paths.js').nodeModule('playwright')); } catch (e) { say('§CHK verdict=INCONCLUSIVE judged=0 why=' + e.message); process.exit(2); }
  const unpriced = cp.execFileSync('sqlite3', [path.join(ERP, 'ad_seed.db'), 'SELECT count(*) FROM m_productprice WHERE m_pricelist_version_id=104 AND m_product_id=' + PRODUCT], { encoding: 'utf8' }).trim();
  say('§CHK-CASE product=' + PRODUCT + ' rows_on_version_104=' + unpriced + ' (real missing data, nothing planted)');
  const o = await probe(PW, null);
  say('§CHK-RUN ' + JSON.stringify({ header: o.header, orderKey: o.orderKey, A: o.refusalA, B: o.refusalB, level: o.level, kBefore: o.kBefore, kAfter: o.kAfter, kEdited: o.kEdited, walk: o.walk, fix: o.fix, retry: o.retry, saved: o.saved }).slice(0, 1500));
  (o.checkup || []).forEach((r) => say('  §CHK-ROW ' + r.t.slice(0, 220) + (r.follow.length ? '  [' + r.follow.join(',') + ']' : '')));
  o.tags.forEach((l) => say('  §CHK-TAG ' + l.slice(0, 400)));
  const rows = o.checkup || [], kl = rows.find((r) => /^\[KERNEL-LOG\]/.test(r.t)) || { t: '' };
  check('C0-case', 'the refusal happened twice, at the default level (WARNING) with an EMPTY Errors tab, and the twin logger\'s runtime list holds it', unpriced === '0' && o.refusalA.err === '1' && o.refusalB.err === '1' && o.level.root === 'WARNING' && o.level.errorsTab === 0 && o.level.runtime >= 4, { A: o.refusalA, B: o.refusalB, level: o.level });
  const mN = /intact: (\d+) signed operations/.exec(kl.t);
  check('C1-kernel-log', 'KERNEL-LOG says intact with N == count(kernel_ops) of the live sidecar when it ran (the run\'s own AD_PInstance = 2 ops, as legacy records a process); the sections changed no row; an edited copy fails the verifier at the edited op', !!mN && Number(mN[1]) === o.kAfter.n && o.kAfter.h === o.kAfter2.h && o.kAfter.n - o.kBefore.n === 2 && o.kEdited.ok === false && o.kEdited.brokeAt != null, { line: kl.t, kBefore: o.kBefore, kAfter: o.kAfter, kAfter2: o.kAfter2, edited: o.kEdited });
  const rec = rows.filter((r) => /^\[RECENT\]/.test(r.t)).map((r) => { const m = /transaction (\d+) of (\d+)/.exec(r.t); return m ? [+m[1], +m[2]] : null; }).filter(Boolean);
  check('C2-recent', 'RECENT shows the last 10 transactions newest first == the independent walk of kernel_ops (and the same total N)', rec.length > 0 && JSON.stringify(rec.map((x) => x[0])) === JSON.stringify(o.walk.last10) && rec.every((x) => x[1] === o.walk.N), { shown: rec, walk: o.walk });
  const rt = rows.filter((r) => /^\[RUNTIME\]/.test(r.t)), mo = rt.filter((r) => /MOrderLine\.save: beforeSave - MOrderLine\[/.test(r.t) && /\(c_orderline, not saved\)/i.test(r.t) && r.follow.indexOf('Inspect') >= 0), gt = rt.filter((r) => /GridTable\.fireDataStatusEEvent: Error - Product is not on Price List/.test(r.t) && r.follow.indexOf('Inspect') >= 0);
  check('C3-runtime', 'RUNTIME lists both refusals (MOrderLine.save + GridTable.fireDataStatusEEvent, "(c_orderline, not saved)") each with an Inspect follow-up, at the default level', mo.length === 2 && gt.length === 2, { runtime: rt.map((r) => r.t.slice(0, 160)) });
  const iB = o.inspB || {}, mB = /verdict=NOROW .*first=#\d+ tables=([^ ]+) join=([^ ]+) caller=([^ ]+) panel=(Y|N)/.exec(iB.line || ''), firstRow = (iB.rows || []).find((r) => /^\[INSPECT\] NO ROW 1:/.test(r.t)) || { t: '' };
  check('I1-norow', 'Inspect on the refusal made with the lens ON: the first-ranked no-row read is the price lookup (its tables include m_productprice) carrying ' + PRODUCT + ', joining the failing path at olBeforeSavePricing, with its code line; the lens panel shows it first (inspect mode); message-text reads set aside',
    !!mB && mB[1].split(',').indexOf('m_productprice') >= 0 && /^\d+:olBeforeSavePricing$/.test(mB[2]) && firstRow.t.indexOf('args [' + PRODUCT + ',') >= 0 && / at [^ ]+\.js:\d+/.test(firstRow.t) && mB[4] === 'Y' && iB.panel && iB.panel.mode === 'inspect' && iB.panel.first && iB.panel.first.rank === '1' && iB.panel.first.text.indexOf('[' + PRODUCT + ',') >= 0,
    { line: iB.line, first: firstRow.t.slice(0, 300), panel: iB.panel });
  check('I3-lens-off', 'Inspect on the refusal made with the lens OFF says INCONCLUSIVE (nothing recorded)', o.inspA && /verdict=INCONCLUSIVE why=lens-off/.test(o.inspA.line || '') && (o.inspA.rows || []).some((r) => /INCONCLUSIVE: the SQL lens was off/.test(r.t)), { line: o.inspA && o.inspA.line });
  check('I2-fixed', 'after the missing Product Price row is added, the same line saves (a c_orderline row for the product, no error on the status line)', o.fix === 1 && o.retry.err !== '1' && o.saved >= 1, { fix: o.fix, retry: o.retry, saved: o.saved });
  check('C-no-page-errors', 'no page error', o.errs.length === 0, o.errs.slice(0, 3));
  let mut = '';
  if (process.env.CHK_MUTANTS === '1') {
    const base = { j: T.judged, f: T.failed }, res = [];
    const m1 = await probe(PW, { '/erp/clog.js': (s) => s.replace('var HANDLERS = [CLogConsole, CLogErrorBuffer, RuntimeCollector];', 'var HANDLERS = [CLogConsole, CLogErrorBuffer];') });
    const m1rt = (m1.checkup || []).filter((r) => /^\[RUNTIME\].*MOrderLine\.save/.test(r.t)).length; res.push(m1rt !== 2); say('§CHK-MUTANT M1 collector-removed caught=' + (m1rt !== 2 ? 'Y' : 'N') + ' runtime_lines=' + m1rt);
    const first = (o2) => { const m = /tables=([^ ]+)/.exec((o2.inspB && o2.inspB.line) || ''); return m ? m[1] : '-'; }, isPrice = (t) => t.split(',').indexOf('m_productprice') >= 0;
    const m2 = await probe(PW, { '/erp/plugins/sql_doctor_process.mjs': (s) => s.replace("{ aside: [{ file: /(^|\\/)erp\\/ad_callout\\.js$/, fn: /^_dbText$/ }] }", '{ aside: [] }') });
    res.push(!isPrice(first(m2))); say('§CHK-MUTANT M2 message-reads-not-set-aside caught=' + (!isPrice(first(m2)) ? 'Y' : 'N') + ' first=' + first(m2));
    const m3 = await probe(PW, { '/erp/sql_lens.js': (s) => s.replace('.sort(function (a, b) { return ((a.join == null ? INF : a.join) - (b.join == null ? INF : b.join)) || (b.seq - a.seq); })',
      '.sort(function (a, b) { var sh = function (r) { var n = 0; (r.entry.site || []).forEach(function (f) { if (at[key(f)]) n++; }); return n; }; return (sh(b) - sh(a)) || (b.seq - a.seq); })') });
    res.push(!isPrice(first(m3))); say('§CHK-MUTANT M3 rank-by-shared-count caught=' + (!isPrice(first(m3)) ? 'Y' : 'N') + ' first=' + first(m3));
    T.judged = base.j; T.failed = base.f; mut = ' mutants=' + res.filter(Boolean).length + '/3'; if (res.some((x) => !x)) T.failed++;
  }
  const V = !T.judged ? 'INCONCLUSIVE' : T.failed ? 'FAIL' : 'PASS';
  say('§CHK VERDICT ' + V + ' judged=' + T.judged + ' failed=' + T.failed + mut + (T.keys.length ? ' failing=' + T.keys.join(',') : ''));
  process.exit(V === 'PASS' ? 0 : 1);
})().catch((e) => { say('§CHK VERDICT FAIL threw: ' + (e && (e.stack || e.message))); process.exit(1); });
