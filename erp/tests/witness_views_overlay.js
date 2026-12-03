#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-VIEWS-OVERLAY (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §NOTABLE-VIEWS SPEC, claims VW2 VW3 VW4 VW5; VW1 is W-VIEWS-PARITY, which now also judges this overlay's views against the pilot).
//   READ THE LOG: every verdict is a §VWO line, the exit code is not the evidence. INCONCLUSIVE, never PASS, when the pilot (docker postgres) or a browser is unavailable for the claim that needs it.
// THE ISSUE: the last menu window that said "not in this seed" (UnPosted Documents, view RV_UnPosted) must open on a generated overlay view that is created once (VW2), never leaves a broken view behind
//   (VW3), opens in a real page (VW4), and comes from a generator that does not drift (VW5).
// Command: node erp/tests/witness_views_overlay.js 2>&1 | tee /tmp/doctor_logs/views_overlay.log
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), cp = require('child_process');
const ERP = path.join(__dirname, '..'), ROOT = path.join(ERP, '..'), say = (s) => process.stdout.write(s + '\n');
let judged = 0, failed = 0, incon = 0;
const check = (key, rule, ok, info) => { judged++; if (!ok) failed++; say('  §VWO-CHECK key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + JSON.stringify(info).slice(0, 400))); };
(async () => {
  const SQL = await require(path.join(ERP, 'sqljs', 'sql-wasm.js'))({ wasmBinary: fs.readFileSync(path.join(ERP, 'sqljs', 'sql-wasm.wasm')) });
  const rows = (db, s) => { const r = db.exec(s); return r.length ? r[0].values : []; };
  const T = require(path.join(ERP, 'ad_tables_overlay.js')), V = require(path.join(ERP, 'ad_views_overlay.js')), _l = console.log;
  const boot = () => { const db = new SQL.Database(fs.readFileSync(path.join(ERP, 'ad_seed.db'))); fs.readFileSync(path.join(ERP, 'patches', 'ad_seed.db.sql'), 'utf8').split(/;\s*\n/).forEach((x) => { x = x.replace(/^\s*--[^\n]*\n?/gm, '').trim(); if (x) { try { db.run(x); } catch (e) { /* the loader tolerates the same */ } } }); console.log = () => {}; T.ensure(db); console.log = _l; return db; };
  // ── VW2 ──
  const db = boot(), snap0 = JSON.stringify(rows(db, 'SELECT type, name, sql FROM sqlite_master ORDER BY type, name')); console.log = () => {};
  const r1 = V.ensure(db); console.log = _l; const snap1 = rows(db, 'SELECT type, name, sql FROM sqlite_master ORDER BY type, name'), added = snap1.filter((x) => !JSON.parse(snap0).some((y) => y[0] === x[0] && y[1] === x[1] && y[2] === x[2]));
  check('VW2-created', 'ensure creates exactly the generated view(s) (' + Object.keys(V.STATEMENTS).join(',') + '), skips none, and it selects', r1.created === Object.keys(V.STATEMENTS).length && r1.skipped.length === 0 && added.length === r1.created && rows(db, 'SELECT count(*) FROM rv_unposted')[0][0] >= 0, { r1, added: added.map((x) => x[1]) });
  console.log = () => {}; const r2 = V.ensure(db); console.log = _l;
  check('VW2-idempotent', 'a second ensure creates 0, finds it present, and changes no sqlite_master row', r2.created === 0 && r2.present === r1.created && JSON.stringify(rows(db, 'SELECT type, name, sql FROM sqlite_master ORDER BY type, name')) === JSON.stringify(snap1), { r2 });
  check('VW2-untouched', 'every object that existed before is byte-identical after (' + JSON.parse(snap0).length + ' objects)', JSON.parse(snap0).every((y) => snap1.some((x) => x[0] === y[0] && x[1] === y[1] && x[2] === y[2])), {});
  // ── VW3: an unresolvable definition is dropped and named, and does not poison RENAME / DROP ──
  //   judged on a database WITHOUT the base patch's views: several of them call UDFs the page registers and a bare sql.js lacks (measured: 'error in view rv_c_invoiceline: no such function: charat'), which would fail the RENAME for a reason that is not ours
  const bootBare = () => { const d = new SQL.Database(fs.readFileSync(path.join(ERP, 'ad_seed.db'))); console.log = () => {}; T.ensure(d); console.log = _l; return d; };

  const dbb = bootBare(); V.STATEMENTS.zz_bad_view = 'CREATE VIEW zz_bad_view AS SELECT * FROM table_that_is_not_there'; console.log = () => {}; const r3 = V.ensure(dbb); console.log = _l; delete V.STATEMENTS.zz_bad_view;
  let alterOk = true, alterErr = null; try { dbb.run('CREATE TABLE zz_vw3_probe (a)'); dbb.run('ALTER TABLE zz_vw3_probe RENAME TO zz_vw3_probe2'); } catch (e) { alterOk = false; alterErr = e.message; }
  check('VW3-broken-view-dropped-and-named', 'a view over a missing table is NOT left behind, is named in skipped, and a RENAME of an unrelated table still works (SQLite re-validates every view on RENAME / DROP)', r3.skipped.some((x) => /^zz_bad_view:/.test(x)) && rows(dbb, "SELECT 1 FROM sqlite_master WHERE name='zz_bad_view'").length === 0 && r3.created === Object.keys(V.STATEMENTS).length && alterOk, { r3, alterErr });
  // red control: the same ALTER DOES fail when a broken view is left (so the judge can fail)
  const dbc = bootBare(); dbc.run('CREATE VIEW zz_left AS SELECT * FROM table_that_is_not_there'); let leftFails = false; try { dbc.run('CREATE TABLE zz_probe (a)'); dbc.run('ALTER TABLE zz_probe RENAME TO zz_probe2'); } catch (e) { leftFails = true; }
  check('VW3-red-control', 'with a broken view LEFT in place the same RENAME fails (so VW3 can fail)', leftFails, {});
  // ── VW5: the generator is deterministic and the committed file is what it writes ──
  const pgUp = cp.spawnSync('docker', ['exec', '-i', 'postgres', 'psql', '-U', 'postgres', '-d', 'idempiere_pilot', '-tA', '-c', 'select 1'], { encoding: 'utf8' }).status === 0;
  if (!pgUp) { incon++; say('§VWO-VW5 INCONCLUSIVE why=pilot (docker postgres idempiere_pilot) not reachable'); }
  else { const o1 = path.join(os.tmpdir(), 'vwo-a.js'), o2 = path.join(os.tmpdir(), 'vwo-b.js'); [o1, o2].forEach((o) => cp.spawnSync('python3', [path.join(ERP, 'patches', 'build_views_overlay.py'), o], { encoding: 'utf8' }));
    const a = fs.readFileSync(o1, 'utf8'), b = fs.readFileSync(o2, 'utf8'), committed = fs.readFileSync(path.join(ERP, 'ad_views_overlay.js'), 'utf8');
    check('VW5-deterministic-and-no-drift', 'two generator runs write identical bytes and they equal the committed erp/ad_views_overlay.js', a === b && a === committed && a.length > 1000, { same: a === b, equalsCommitted: a === committed }); [o1, o2].forEach((o) => fs.rmSync(o, { force: true })); }
  // ── VW4: a real page ──
  let PW; try { PW = require(require('../../witness_kit/paths.js').nodeModule('playwright')); } catch (e) { incon++; say('§VWO-VW4 INCONCLUSIVE why=' + e.message); }
  if (PW) {
    const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.db': 'application/octet-stream', '.css': 'text/css', '.wasm': 'application/wasm', '.sql': 'text/plain' };
    const srv = await new Promise((r) => { const s = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); res.end(b); }); }); s.listen(0, () => r(s)); });
    const br = await PW.chromium.launch({ headless: true }), pg = await br.newPage({ viewport: { width: 1280, height: 800 } }), errs = [], lg = [], init = {}; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { const t = m.text(); if (/§AD_VIEWS /.test(t)) lg.push(t); const q = /§UDP4-INITIAL window=(\d+) .* findFirst=(true|false)/.exec(t); if (q) init[q[1]] = q[2] === 'true'; });
    try {
      await pg.goto('http://localhost:' + srv.address().port + '/erp/idempiere.html?seed=ad_seed.db&login=GardenAdmin', { waitUntil: 'networkidle', timeout: 90000 });
      const ready = () => pg.waitForFunction(() => window.__idmpFieldHelp && window.__idmpFieldHelp.menu().windows.length > 0 && document.querySelector('#idmp-tree .idmp-row'), null, { timeout: 40000 });
      await ready().catch(async () => { const u = await pg.$('#idmp-login-users .idmp-login-user:not(.disabled)'); if (u) { await u.click(); const o = await pg.$('#idmp-login-ok'); if (o) await o.click(); } await ready(); });
      say('§VWO-PAGE ' + (lg[0] || 'NO §AD_VIEWS LINE').slice(0, 170));
      await pg.evaluate(() => { const f = document.getElementById('idmp-menu-filter'); f.value = 'UnPosted Documents'; f.dispatchEvent(new Event('input', { bubbles: true })); }); await new Promise((r) => setTimeout(r, 250));
      const clicked = await pg.evaluate(() => { const r = [].find.call(document.querySelectorAll('#idmp-tree .idmp-row.leaf'), (e) => e.offsetParent && e.querySelector('.nm') && e.querySelector('.nm').textContent === 'UnPosted Documents'); if (r) { r.click(); return true; } return false; }); await new Promise((r) => setTimeout(r, 1500));
      const s = await pg.evaluate(() => { const v = (e) => !!e && !!e.offsetParent && getComputedStyle(e).display !== 'none'; return { msg: v(document.getElementById('idmp-notable')), home: v(document.getElementById('idmp-home')), grid: !!document.querySelector('#idmp-content .idmp-grid, #idmp-content table, #idmp-content .idmp-form'), rows: document.querySelectorAll('#idmp-content .idmp-grid tbody tr[data-ad-record]').length, status: (document.getElementById('idmp-status-main') || {}).textContent || '' }; });
      say('§VWO-VW4 clicked=' + clicked + ' ' + JSON.stringify(s) + ' page_errors=' + errs.length);
      check('VW4-last-window-opens', 'UnPosted Documents opens on its view: no "not in this seed" message, no Home, 0 page errors, and it shows its grid / form (or the Find dialog first by the legacy rule)', clicked && !s.msg && !s.home && errs.length === 0 && (s.grid || Object.values(init).some(Boolean)), { clicked, s, errs: errs.slice(0, 2) });
    } catch (e) { check('VW4-no-crash', 'the page run completed', false, String(e && e.stack || e).slice(0, 300)); }
    await br.close(); srv.close();
  }
  say('§VWO verdict=' + (!judged ? 'INCONCLUSIVE' : failed ? 'FAIL' : incon ? 'PASS-WITH-INCONCLUSIVE' : 'PASS') + ' judged=' + judged + ' failed=' + failed + ' inconclusive=' + incon);
  process.exit(failed ? 1 : 0);
})().catch((e) => { say('§VWO-CRASH ' + (e && e.stack || e)); process.exit(1); });
