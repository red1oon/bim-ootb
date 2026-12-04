#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-ERP-LENS (bim-compiler prompts/SQL_DOCTOR.md §D11.12, §D11.13). READ THE LOG: every verdict is a §ERP_LENS_W line; INCONCLUSIVE when nothing was judged.
// THE ISSUE it proves/disproves: "which statements touched the record I have open, and which line asked?" -- answered by ONE generic developer panel of the overlay, loaded LATE (after the boot) by a bookmarklet's own code.
// ONE headless-Chromium session (CPU, no GPU): GardenWorld Admin, the Sales Order window, the overlay loaded by its bookmarklet, then a business partner. The page is first booted with an INDEPENDENT counting layer
// (a wrapper under the recorder, no recorder yet): the lens is not there until the overlay loads it.
// CLAIMS (each names the defect it would expose):
//   OFF1 before the overlay: `SqlLens` undefined, no request for sql_lens.js / erp_lens.js                                                         -> "the lens is in the product"
//   LATE L1 the overlay loaded after the boot records, from that moment on, exactly what an independent count saw (nesting calibrated on this build)   -> "a late patch drops or double-counts a call"
//   PANEL L2 the panel of the open order lists exactly the statements touching() returns; every one is in an INDEPENDENT scan of the recording for the id; >= 1 is strong; every caller link resolves under the root
//         L2b the panel follows the record: after the form changes record the panel's record changes                                                     -> "a stale panel"
//   EDIT (step 3, §D11.15) E1 the editor of a statement of the open order run unchanged says "no difference" and the page database's bytes are unchanged; E2 with the argument changed the DIFF equals an independent in-page copy's rows; E3 an UPDATE typed in is REFUSED,
//         the page database AND the copy are byte-unchanged; E4 a LIKE edit shows its dialect warning while typing; E5 OFF closes the copy                                                                                        -> "an editor that writes / shows the wrong rows / leaks a copy"
//   GENERIC L3 a record of ANOTHER table (a business partner) opens in the same panel with >= 1 statement; erp_lens.js holds no table name             -> "a per-table branch"
//   OFF2 the OFF button removes the panel and restores the original sql.js methods (===); statements after OFF are not recorded                      -> "the lens cannot be switched off"
// MUTANT (LENS_OVERLAY_MUTANT=panelwrong|tablename|nodiff): the overlay served with ONE rewrite (must match once, else NOT-APPLIED); the named claim must FAIL (the witness reporting its own failure).
// Command: nice -n 19 node devtools/hover/tests/witness_erp_lens.js < /dev/null > /tmp/lens_logs/overlay.log   (LENS_MUTANTS=1 also runs both mutants as children)
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os'), cp = require('child_process');
const ROOT = path.join(__dirname, '..', '..', '..'), HV = path.join(ROOT, 'devtools', 'hover'), J = JSON.stringify, MUT = process.env.LENS_OVERLAY_MUTANT || '';
let PW; try { PW = require(require(path.join(ROOT, 'witness_kit', 'paths.js')).nodeModule('playwright')); } catch (e) { console.log('§ERP_LENS_WITNESS INCONCLUSIVE playwright not found: ' + e.message); process.exit(2); }
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.db': 'application/octet-stream', '.css': 'text/css', '.wasm': 'application/wasm', '.sql': 'text/plain', '.svg': 'image/svg+xml', '.png': 'image/png' };
const ALL = { judged: 0, failed: 0 }, say = m => console.log('§ERP_LENS_W ' + m);
const check = (key, rule, ok, info) => { ALL.judged++; if (!ok) ALL.failed++; say(key + ' ' + rule + ' -> ' + (ok ? 'PASS' : 'FAIL') + (info !== undefined ? ' ' + J(info) : '')); };
function overlayFile() {
  const src = fs.readFileSync(path.join(HV, 'erp_lens.js'), 'utf8'); if (!MUT) return path.join(HV, 'erp_lens.js');
  const rw = { panelwrong: ["var rows = rec ? rowsFor(Lens, rec.table, rec.id, { strong: state.strong, root: state.root }) : [];", "var rows = rec ? rowsFor(Lens, rec.table, rec.id, { strong: state.strong, root: state.root }).slice(1) : [];"],
    nodiff: ["var added = out.diff.added, removed = out.diff.removed;", "var added = [], removed = [];"],
    tablename: ["return f ? { table: String(f.getAttribute('data-ad-table')).toLowerCase(), id: f.getAttribute('data-ad-record') } : null;", "return f ? { table: f.getAttribute('data-ad-table') === 'C_Order' ? 'c_order' : String(f.getAttribute('data-ad-table')).toLowerCase(), id: f.getAttribute('data-ad-record') } : null;"] }[MUT];
  const n = rw ? src.split(rw[0]).length - 1 : 0; if (n !== 1) { say('MUTANT ' + MUT + ' NOT-APPLIED (matches ' + n + ')'); process.exit(4); }
  const f = path.join(os.tmpdir(), 'erp_lens_mutant_' + MUT + '.js'); fs.writeFileSync(f, src.replace(rw[0], rw[1])); return f;
}
const INIT = function () {   // before ANY script: an independent counting layer under where the recorder will later sit; no recorder here
  const C = window.__LC = { exec: 0, run: 0, runArgs: 0, prepare: 0, each: 0, iterate: 0 }, M = ['exec', 'run', 'prepare', 'each', 'iterateStatements'], seen = new WeakSet();
  function counting(SQL) { const P = SQL.Database.prototype; if (seen.has(P)) return; seen.add(P); const o = {}; M.forEach(m => { o[m] = P[m]; });
    P.exec = function () { C.exec++; return o.exec.apply(this, arguments); }; P.run = function (s, a) { C.run++; if (a) C.runArgs++; return o.run.apply(this, arguments); }; P.prepare = function () { C.prepare++; return o.prepare.apply(this, arguments); };
    P.each = function () { C.each++; return o.each.apply(this, arguments); }; P.iterateStatements = function () { C.iterate++; return o.iterateStatements.apply(this, arguments); }; }
  let cur; Object.defineProperty(window, 'initSqlJs', { configurable: true, enumerable: true, get() { return cur; }, set(v) { const real = v, w = function () { return real.apply(this, arguments).then(SQL => { counting(SQL); return SQL; }); }; Object.keys(real).forEach(k => { w[k] = real[k]; });
    Object.defineProperty(window, 'initSqlJs', { value: w, writable: true, configurable: true, enumerable: true }); } });
};
const BOOKMARKLET = function () { const s = document.createElement('script'); s.src = '/devtools/hover/erp_lens.js?' + Date.now(); document.head.appendChild(s); };
(async () => {
  const gen = cp.spawnSync('node', [path.join(HV, 'gen_erp_index.js'), '--root', ROOT], { encoding: 'utf8' }); say('index ' + gen.stdout.trim().slice(0, 140));
  const ovl = overlayFile(), IX = JSON.parse(fs.readFileSync(path.join(HV, 'erp_index.json'), 'utf8')), reqs = [];
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); let fp = path.join(ROOT, p); if (p === '/devtools/hover/erp_lens.js') fp = ovl;
    fs.stat(fp, (e, st) => { if (e || st.isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' }); fs.createReadStream(fp).pipe(r); }); });
  await new Promise(z => srv.listen(0, z)); const port = srv.address().port;
  const br = await PW.chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-gpu'] }), cx = await br.newContext({ viewport: { width: 1600, height: 1000 }, serviceWorkers: 'block' }), pg = await cx.newPage(), errs = [];
  pg.on('pageerror', e => errs.push(e.message)); pg.on('request', r => reqs.push(r.url()));
  await pg.addInitScript(INIT);
  await pg.goto('http://localhost:' + port + '/erp/idempiere.html?seed=ad_seed.db&login=GardenAdmin', { waitUntil: 'networkidle', timeout: 180000 });
  await pg.waitForFunction(() => window.__idmpFieldHelp && window.__idmpFieldHelp.menu().windows.length > 0 && document.querySelector('#idmp-tree .idmp-row'), null, { timeout: 120000 }); await pg.waitForTimeout(1500);
  // OFF1
  const pre = await pg.evaluate(() => ({ lens: typeof window.SqlLens, ctor: typeof window.__ERP_LENS }));
  check('OFF1', 'before the overlay: SqlLens undefined, no overlay object, and no request for sql_lens.js / erp_lens.js', pre.lens === 'undefined' && pre.ctor === 'undefined' && !reqs.some(u => /sql_lens|erp_lens/.test(u)), { pre, lensRequests: reqs.filter(u => /sql_lens|erp_lens/.test(u)).length });
  // the originals as they are NOW (the counting layer's wrappers): what OFF must restore
  await pg.evaluate(() => { const P = window.SQL.Database.prototype; window.__orig = { exec: P.exec, run: P.run, prepare: P.prepare, each: P.each, iterateStatements: P.iterateStatements }; });
  // calibrate how this build nests run-with-args / each (counting layer alone)
  const NEST = await pg.evaluate(() => { const C = window.__LC, snap = JSON.parse(JSON.stringify(C)), db = new window.SQL.Database(); db.run('CREATE TABLE cal(x)'); db.run('INSERT INTO cal VALUES (1)'); let p0 = C.prepare; db.run('INSERT INTO cal VALUES (?)', [2]); const r = C.prepare - p0; p0 = C.prepare; db.each('SELECT x FROM cal', function () {}, function () {}); const e = C.prepare - p0; db.close(); Object.keys(snap).forEach(k => { C[k] = snap[k]; }); return { run: r, each: e }; });
  say('calibration nested_prepare_per_call run_with_args=' + NEST.run + ' each=' + NEST.each);
  // load the overlay with the bookmarklet's own code, then count from this moment
  await pg.evaluate(BOOKMARKLET); await pg.waitForFunction(() => window.__ERP_LENS && window.__ERP_LENS.ready && window.SqlLens && window.SqlLens.isOn(), null, { timeout: 30000 }); await pg.evaluate(() => window.__ERP_LENS.ready); await pg.waitForTimeout(800);
  await pg.evaluate(() => { window.SqlLens.clear(); const C = window.__LC; Object.keys(C).forEach(k => { C[k] = 0; }); window.__ERP_LENS.refresh(); });
  const openWindow = async (name) => { await pg.evaluate(n => { const f = document.getElementById('idmp-menu-filter'); f.value = n; f.dispatchEvent(new Event('input', { bubbles: true })); return new Promise(res => setTimeout(() => { const r = [].find.call(document.querySelectorAll('#idmp-tree .idmp-row.leaf'), e => e.offsetParent && new RegExp('^\\W*' + n + '\\W*$').test(e.textContent.trim())); if (r) r.click(); res(!!r); }, 600)); }, name); await pg.waitForTimeout(3500); };
  await openWindow('Sales Order');
  if (!(await pg.$('#idmp-form[data-ad-table][data-ad-record]'))) { const tr = await pg.$('tr[data-ad-table][data-ad-record]'); if (tr) { await tr.dblclick(); await pg.waitForTimeout(2500); } }
  await pg.waitForTimeout(1500);
  const snap1 = await pg.evaluate((nest) => { const C = window.__LC, L = window.SqlLens, st = L.stats(), exp = C.exec + C.run + C.each + C.iterate + (C.prepare - (nest.run ? C.runArgs : 0) - (nest.each ? C.each : 0));
    window.__ERP_LENS.refresh(); const P = document.getElementById('erp-lens-panel'), rec = window.__ERP_LENS.recordOf(document); return { recorded: st.statements, expected: exp, count: JSON.parse(JSON.stringify(C)), dropped: st.dropped, rec, panelRecord: P ? P.getAttribute('data-record') : null }; }, NEST);
  check('LATE', 'L1 recorded (overlay loaded after the boot) == the independent count since the load', snap1.recorded > 0 && snap1.recorded === snap1.expected && snap1.dropped === 0, { recorded: snap1.recorded, expected: snap1.expected, count: snap1.count });
  // PANEL
  const P1 = await pg.evaluate(() => { const P = document.getElementById('erp-lens-panel'), L = window.SqlLens, rec = window.__ERP_LENS.recordOf(document); if (!P || !rec) return { err: 'no panel or no record', rec };
    const seqs = [].map.call(P.querySelectorAll('.erp-lens-row'), r => Number(r.getAttribute('data-seq'))), hits = L.touching(rec.table, rec.id), ents = L.entries(), id = String(rec.id).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), re = new RegExp('(^|[^0-9.])' + id + '([^0-9.]|$)');
    const oracle = ents.filter(e => e.tables.indexOf(rec.table) >= 0 && re.test(JSON.stringify(e.params) + ' ' + e.sql + ' ' + JSON.stringify(e.rows && e.rows.values))).map(e => e.seq);
    return { rec, panelSeqs: seqs, touching: hits.map(h => h.entry.seq), strong: hits.filter(h => h.strong).length, oracle, links: [].map.call(P.querySelectorAll('a.erp-lens-link'), a => a.getAttribute('href')), recAttr: P.getAttribute('data-record') }; });
  if (P1.err) { say('L2 INCONCLUSIVE ' + J(P1)); ALL.failed++; }
  else {
    const same = J(P1.panelSeqs) === J(P1.touching), inOracle = P1.panelSeqs.every(s => P1.oracle.indexOf(s) >= 0), root = IX.root, linkBad = P1.links.filter(h => { const m = /^vscode:\/\/file(.+):(\d+)$/.exec(h || ''); return !m || !fs.existsSync(m[1]) || Number(m[2]) < 1; });
    check('PANEL', 'L2 the panel of the open record (' + P1.recAttr + ') lists exactly the statements touching() returns, each is in an independent scan of the recording for the id, >= 1 strong, every caller link resolves under the root', P1.panelSeqs.length > 0 && same && inOracle && P1.strong >= 1 && P1.links.length > 0 && linkBad.length === 0 && String(P1.links[0]).indexOf(root) >= 0, { record: P1.recAttr, panel: P1.panelSeqs.length, touching: P1.touching.length, oracle: P1.oracle.length, strong: P1.strong, links: P1.links.length, badLinks: linkBad.slice(0, 2), mutant: MUT || null });
  }
  // ── EDIT (step 3) on the open order ──
  const hash = () => pg.evaluate(() => { const b = window.__idmpDb.export(); let h = 5381; for (let i = 0; i < b.length; i += 211) h = ((h << 5) + h + b[i]) | 0; return b.length + ':' + h; });
  const h0 = await hash();
  const target = await pg.evaluate(() => { const P = document.getElementById('erp-lens-panel'), L = window.SqlLens, rec = window.__ERP_LENS.recordOf(document); const rows = [].slice.call(P.querySelectorAll('.erp-lens-row'));
    const pick = rows.find(r => { const seq = Number(r.getAttribute('data-seq')), e = L.entries().filter(x => x.seq === seq)[0]; return e && /^\s*select\s+\*\s+from\s+c_order\s+where\s+c_order_id\s*=\s*\d+/i.test(e.sql) && /rules \w*c/.test(r.textContent); });
    if (!pick) return { none: true, rows: rows.map(r => { const seq = Number(r.getAttribute('data-seq')), e = L.entries().filter(x => x.seq === seq)[0]; return { seq: seq, kind: e.kind, sql: e.sql.slice(0, 110), params: e.params, rules: r.textContent.match(/rules \w+/)[0] }; }) }; const other = L.quiet(() => window.__idmpDb.exec('SELECT c_order_id FROM c_order WHERE c_order_id <> ' + Number(rec.id) + ' ORDER BY c_order_id LIMIT 1')); return { seq: Number(pick.getAttribute('data-seq')), id: rec.id, sql: L.entries().filter(x => x.seq === Number(pick.getAttribute('data-seq')))[0].sql, other: other.length ? other[0].values[0][0] : null }; });
  if (!target || target.other == null) { say('EDIT INCONCLUSIVE no SELECT of the open order by its id (rules b+c) in the panel: ' + J(target)); ALL.failed++; }
  else {
    const rowSel = '.erp-lens-row[data-seq="' + target.seq + '"]';
    await pg.click(rowSel + ' .erp-lens-edit'); await pg.waitForSelector(rowSel + ' .erp-lens-editor', { timeout: 5000 });
    await pg.click(rowSel + ' .erp-lens-run'); await pg.waitForSelector(rowSel + ' .erp-lens-result[data-state]', { timeout: 60000 });
    const e1 = await pg.evaluate(s => { const r = document.querySelector(s + ' .erp-lens-result'); return { state: r.getAttribute('data-state'), text: r.textContent.slice(0, 160), copy: !!(window.__ERP_LENS.state.copy) }; }, rowSel), h1 = await hash();
    check('EDIT', 'E1 the editor of a statement of order ' + target.id + ' run unchanged says "no difference" (on a muted copy) and the page database is byte-unchanged', e1.state === 'same' && /no difference/.test(e1.text) && e1.copy && h1 === h0, { state: e1.state, text: e1.text, copyTaken: e1.copy, pageUnchanged: h1 === h0 });
    await pg.fill(rowSel + ' .erp-lens-sql', target.sql.replace(String(target.id), String(target.other))); await pg.click(rowSel + ' .erp-lens-run'); await pg.waitForFunction(s => { const r = document.querySelector(s + ' .erp-lens-result'); return r && r.getAttribute('data-state') === 'diff'; }, rowSel, { timeout: 30000 }).catch(() => {});
    const e2 = await pg.evaluate(([s, other, sql]) => { const r = document.querySelector(s + ' .erp-lens-result'), P = window.SQL, ind = new P.Database(window.__idmpDb.export()); const direct = ind.exec(sql); ind.close();
      const dv = direct.length ? direct[0].values : [], strip = t => t.replace(/^[+\u2212] /, ''); return { state: r.getAttribute('data-state'), added: [].map.call(r.querySelectorAll('.erp-lens-added'), x => strip(x.textContent)), direct: dv.map(x => JSON.stringify(x)) }; }, [rowSel, target.other, await pg.evaluate(s => document.querySelector(s + ' .erp-lens-sql').value, rowSel)]);
    check('EDIT', 'E2 with the id in the SQL text changed the DIFF\'s added rows equal an independent in-page copy\'s rows for the edited statement', e2.state === 'diff' && e2.direct.length > 0 && J(e2.added) === J(e2.direct), { state: e2.state, added: e2.added.length, direct: e2.direct.length, mutant: MUT || null });
    await pg.fill(rowSel + ' .erp-lens-sql', 'UPDATE c_order SET grandtotal = 1'); await pg.click(rowSel + ' .erp-lens-run'); await pg.waitForFunction(s => { const r = document.querySelector(s + ' .erp-lens-result'); return r && r.getAttribute('data-state') === 'refused'; }, rowSel, { timeout: 30000 }).catch(() => {});
    const e3 = await pg.evaluate(s => { const r = document.querySelector(s + ' .erp-lens-result'), c = window.__ERP_LENS.state.copy; const b = c.db.export(); let h = 5381; for (let i = 0; i < b.length; i += 211) h = ((h << 5) + h + b[i]) | 0; return { state: r.getAttribute('data-state'), text: r.textContent.slice(0, 120), copyHash: b.length + ':' + h }; }, rowSel), h3 = await hash();
    await pg.fill(rowSel + ' .erp-lens-sql', 'SELECT 1'); await pg.click(rowSel + ' .erp-lens-run'); await pg.waitForTimeout(800);
    const e3b = await pg.evaluate(() => { const b = window.__ERP_LENS.state.copy.db.export(); let h = 5381; for (let i = 0; i < b.length; i += 211) h = ((h << 5) + h + b[i]) | 0; return b.length + ':' + h; });
    check('EDIT', 'E3 an UPDATE typed into the editor is refused (not run anywhere): the page database and the copy are byte-unchanged', e3.state === 'refused' && /refused/.test(e3.text) && h3 === h0 && e3.copyHash === e3b, { state: e3.state, text: e3.text, pageUnchanged: h3 === h0, copyUnchanged: e3.copyHash === e3b });
    await pg.fill(rowSel + ' .erp-lens-sql', "SELECT * FROM c_order WHERE documentno LIKE 'So%'");
    const e4 = await pg.evaluate(s => [].map.call(document.querySelectorAll(s + ' .erp-lens-flag'), x => x.getAttribute('data-flag')), rowSel);
    check('EDIT', 'E4 a LIKE edit shows its dialect warning while typing', e4.indexOf('like-case') >= 0, { flags: e4 });
    await pg.evaluate(() => { window.__lensRef = window.__ERP_LENS; });
  }
  // L2b follows the record: another record of the same window (the grid's next row / the form's next record) or, failing that, the second window below
  // GENERIC: another table
  let usedWin = null; for (const nm of ['Tax Category', 'Currency', 'Unit of Measure', 'Product Category', 'Business Partner']) {
    await openWindow(nm); if (!(await pg.$('#idmp-form[data-ad-table][data-ad-record]'))) { const tr = await pg.$('tr[data-ad-table][data-ad-record]'); if (tr) { await tr.dblclick(); await pg.waitForTimeout(2500); } }
    const ok = await pg.waitForFunction(() => { const f = document.querySelector('#idmp-form[data-ad-table][data-ad-record]'); return f && String(f.getAttribute('data-ad-table')).toLowerCase() !== 'c_order'; }, null, { timeout: 12000 }).then(() => true).catch(() => false);
    say('second window "' + nm + '": opened a form record = ' + ok); if (ok) { usedWin = nm; break; } }
  await pg.waitForTimeout(1500); await pg.evaluate(() => window.__ERP_LENS.refresh());
  const P2 = await pg.evaluate(() => { const P = document.getElementById('erp-lens-panel'), rec = window.__ERP_LENS.recordOf(document); return { rec, attr: P ? P.getAttribute('data-record') : null, rows: P ? P.querySelectorAll('.erp-lens-row').length : 0 }; });
  check('PANEL', 'L2b the panel follows the record: after opening ' + usedWin + ' the panel\'s record changed to it', !!P2.rec && P2.attr === P2.rec.table + '#' + P2.rec.id && P2.attr !== P1.recAttr, { before: P1.recAttr, after: P2.attr, window: usedWin });
  const src = fs.readFileSync(path.join(HV, 'erp_lens.js'), 'utf8').split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n'), names = src.match(/\b(?:c|m|ad|fact|i|r)_[a-z]{3,}\b/gi) || [], srcServed = fs.readFileSync(ovl, 'utf8').split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n'), namesServed = srcServed.match(/\b(?:c|m|ad|fact|i|r)_[a-z]{3,}\b/gi) || [], litServed = /'C_Order'|'c_order'|"c_order"/.test(srcServed);
  check('GENERIC', 'L3 a record of another table (' + usedWin + ') opens in the same panel with >= 1 statement, and the overlay holds no table name or per-table branch (static scan of what was SERVED)', !!P2.rec && P2.rec.table !== 'c_order' && P2.rows >= 1 && namesServed.length === 0 && !litServed, { table: P2.rec && P2.rec.table, rows: P2.rows, tableNamesInFile: namesServed.slice(0, 3), repoFileNames: names.length });
  // OFF2
  const before = await pg.evaluate(() => window.SqlLens.count());
  await pg.evaluate(() => document.getElementById('erp-lens-off').click()); await pg.waitForTimeout(500);
  const off = await pg.evaluate(() => { const P = window.SQL.Database.prototype, o = window.__orig; const same = ['exec', 'run', 'prepare', 'each', 'iterateStatements'].every(m => P[m] === o[m]); const c0 = window.SqlLens.count(); window.__idmpDb.exec('SELECT 1'); return { same, panel: !!document.getElementById('erp-lens-panel'), on: window.SqlLens.isOn(), recordedAfter: window.SqlLens.count() - c0, overlay: typeof window.__ERP_LENS }; });
  const e5 = await pg.evaluate(() => ({ ref: !!window.__lensRef, copyNull: window.__lensRef ? window.__lensRef.state.copy === null : null }));
  check('EDIT', 'E5 OFF closed the copy', e5.ref && e5.copyNull === true, e5);
  check('OFF2', 'the OFF button removes the panel and restores the original sql.js methods (===); a statement after OFF is not recorded', off.same && !off.panel && !off.on && off.recordedAfter === 0 && off.overlay === 'undefined', { off, recordedBeforeOff: before });
  say('page errors=' + errs.length + (errs.length ? ' ' + errs.slice(0, 2).join(' | ') : '')); await br.close(); srv.close();
  console.log('§ERP_LENS_WITNESS mutant=' + (MUT || 'none') + ' judged=' + ALL.judged + ' failed=' + ALL.failed + ' VERDICT ' + (ALL.judged === 0 ? 'INCONCLUSIVE' : (ALL.failed ? 'FAIL' : 'PASS')));
  if (!MUT && process.env.LENS_MUTANTS === '1' && ALL.failed === 0) { let bad = 0; [['panelwrong', 'PANEL'], ['tablename', 'GENERIC'], ['nodiff', 'EDIT']].forEach(([m, cs]) => { const r = cp.spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { LENS_OVERLAY_MUTANT: m }), encoding: 'utf8', timeout: 400000, maxBuffer: 1 << 26 }), hit = new RegExp('§ERP_LENS_W ' + cs + ' .* -> FAIL').test(r.stdout || ''); console.log('§ERP_LENS_MUTANT ' + m + ' exit=' + r.status + ' ' + cs + '_failed=' + hit + ' verdict=' + (r.status === 1 && hit ? 'CAUGHT' : 'MISSED')); if (!(r.status === 1 && hit)) bad++; }); console.log('§ERP_LENS_MUTANTS_DONE missed=' + bad); if (bad) process.exit(1); }
  process.exit(ALL.judged === 0 ? 2 : (ALL.failed ? 1 : 0));
})().catch(e => { process.stderr.write('§ERP_LENS_WITNESS CRASH ' + (e && e.stack || e) + '\n'); process.exit(3); });
