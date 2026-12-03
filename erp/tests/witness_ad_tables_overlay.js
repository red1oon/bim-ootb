#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-AD-TABLES (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §NOTABLE-DDL SPEC, claims TB1-TB8). READ THE LOG: every verdict is a §ADT line, the exit code is not the evidence.
//   INCONCLUSIVE, never PASS, when the seed is a stub, or when no browser is available for TB5 (said, the node claims still judged).
// THE ISSUE: 468 dictionary tables had no physical table, so 90 menu windows could only say "not in this seed" where legacy shows an empty grid. The generic overlay must create exactly what the dictionary
//   names (TB1), only once (TB2), without touching a table that exists (TB3), in a shape the 377 EXISTING tables confirm (TB4), and the windows must then open (TB5) and take a record (TB6).
// FALSIFIER: AT_BREAK=notypes makes the generator type nothing; TB4 must FAIL.   Command: node erp/tests/witness_ad_tables_overlay.js 2>&1 | tee /tmp/doctor_logs/adtables.log   (~3 min: 90 windows in Chromium)
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const ERP = path.join(__dirname, '..'), ROOT = path.join(ERP, '..'), SEED = path.join(ERP, 'ad_seed.db'), BREAK = process.env.AT_BREAK || '';
const say = (s) => process.stdout.write(s + '\n'); let judged = 0, failed = 0, incon = 0;
const check = (key, rule, ok, info) => { judged++; if (!ok) failed++; say('  §ADT-CHECK key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + JSON.stringify(info).slice(0, 500))); };
const norm = (a) => { a = String(a || '').toUpperCase(); return a === 'TEXT' ? 'T' : a === 'BLOB' ? 'B' : a === '' ? '' : 'N'; };
(async () => {
  if (!fs.existsSync(SEED) || fs.statSync(SEED).size < 1e6) { say('§ADT verdict=INCONCLUSIVE judged=0 why=no usable seed'); process.exit(2); }
  const SQL = await require(path.join(ERP, 'sqljs', 'sql-wasm.js'))({ wasmBinary: fs.readFileSync(path.join(ERP, 'sqljs', 'sql-wasm.wasm')) });
  const rows = (db, s) => { const r = db.exec(s); return r.length ? r[0].values : []; };
  const O = require(path.join(ERP, 'ad_tables_overlay.js'));
  if (BREAK === 'notypes') Object.keys(O.AFFINITY).forEach((k) => { delete O.AFFINITY[k]; });
  const db = new SQL.Database(fs.readFileSync(SEED)), logs = []; const _l = console.log; console.log = (...a) => logs.push(a.join(' '));
  const before = {}; rows(db, "SELECT name, sql FROM sqlite_master WHERE type='table'").forEach((r) => { before[r[0].toLowerCase()] = r[1]; });
  const need = rows(db, "SELECT lower(tablename) FROM ad_table WHERE isactive='Y' AND isview='N'").map((r) => r[0]), expectMissing = need.filter((t) => !before[t]);
  const t0 = Date.now(), n1 = O.ensure(db), ms = Date.now() - t0; console.log = _l;
  // TB1
  const after = {}; rows(db, "SELECT name, sql FROM sqlite_master WHERE type='table'").forEach((r) => { after[r[0].toLowerCase()] = r[1]; });
  const stillMissing = need.filter((t) => !after[t]);
  say('§ADT-RUN dictionary_tables=' + need.length + ' physical_before=' + (need.length - expectMissing.length) + ' created=' + n1 + ' still_missing=' + stillMissing.length + ' ms=' + ms + ' ' + (logs.find((l) => /§AD_TABLES/.test(l)) || '').slice(0, 120));
  check('TB1-every-dictionary-table-exists', 'after ensure every active non-view AD_Table has a physical table (' + (need.length - stillMissing.length) + ' of ' + need.length + '; created ' + n1 + ' = the ' + expectMissing.length + ' that were missing)', stillMissing.length === 0 && n1 === expectMissing.length, { stillMissing: stillMissing.slice(0, 5), n1, expect: expectMissing.length });
  // TB2
  const snap = JSON.stringify(rows(db, "SELECT name, sql FROM sqlite_master ORDER BY name")); const n2 = O.ensure(db);
  check('TB2-idempotent', 'a second ensure creates 0 and changes no sqlite_master row', n2 === 0 && JSON.stringify(rows(db, "SELECT name, sql FROM sqlite_master ORDER BY name")) === snap, { n2 });
  // TB3
  const touched = Object.keys(before).filter((t) => before[t] !== after[t]);
  check('TB3-existing-untouched', 'the DDL of every one of the ' + Object.keys(before).length + ' pre-existing tables is byte-identical after', touched.length === 0, touched.slice(0, 5));
  // TB4: the oracle = the tables that exist. Generate for each into a scratch db and compare with the real physical table.
  let tabs = 0, setEq = 0, subset = 0, colsJudged = 0, typeOk = 0; const resid = {};
  const phys = new SQL.Database(fs.readFileSync(SEED)), gen = {};
  // generated shape of an existing table = the same rule on the same dictionary rows (plan() skips existing tables, so the rule is re-applied here through a renamed copy)
  rows(phys, "SELECT ad_table_id, lower(tablename) FROM ad_table WHERE isactive='Y' AND isview='N'").forEach((t) => {
    const pc = rows(phys, 'SELECT name, type FROM pragma_table_info("' + t[1].replace(/"/g, '') + '")'); if (!pc.length) return; tabs++;
    const pm = {}; pc.forEach((c) => { pm[c[0].toLowerCase()] = norm(c[1]); });
    const dc = rows(phys, "SELECT lower(columnname), ad_reference_id FROM ad_column WHERE ad_table_id=" + t[0] + " AND isactive='Y' AND columnsql IS NULL ORDER BY ad_column_id");
    const dn = dc.map((c) => c[0]); const eq = dn.length === Object.keys(pm).length && dn.every((n) => n in pm), sub = dn.every((n) => n in pm);
    if (eq) setEq++; else if (sub) subset++;
    dc.forEach((c) => { if (!(c[0] in pm)) return; const g = O.AFFINITY[String(c[1])] || ''; colsJudged++; if (g === pm[c[0]]) typeOk++; else { resid[c[1]] = (resid[c[1]] || 0) + 1; } });
  });
  say('§ADT-TB4 existing_tables=' + tabs + ' column_set_equal=' + setEq + ' dictionary_subset_of_physical=' + subset + ' other=' + (tabs - setEq - subset) + ' columns_judged=' + colsJudged + ' affinity_equal=' + typeOk + ' residual_by_reference=' + JSON.stringify(resid));
  check('TB4-generator-oracle', 'on the existing tables the rule reproduces the physical column set for >= 374 of ' + tabs + ' (336 equal + 38 subset measured) and the affinity of >= 98% of ' + colsJudged + ' columns (residual printed per reference)', setEq + subset >= 374 && typeOk / colsJudged >= 0.98, { setEq, subset, typeOk, colsJudged });
  // TB8 boot cost
  const heap0 = process.memoryUsage().heapUsed; const db3 = new SQL.Database(fs.readFileSync(SEED)); const h1 = process.memoryUsage().heapUsed; console.log = () => {}; const tt = Date.now(); O.ensure(db3); const ms3 = Date.now() - tt; console.log = _l; const h2 = process.memoryUsage().heapUsed;
  say('§ADT-TB8 ensure_ms=' + ms3 + ' heap_delta_kb=' + Math.round((h2 - h1) / 1024) + ' db_export_bytes_delta=' + (db3.export().length - fs.statSync(SEED).size));
  check('TB8-cost', 'ensure takes under 2 s on the real seed (cold node) and adds no rows', ms3 < 2000 && rows(db3, "SELECT count(*) FROM c_costcenter")[0][0] === 0, { ms3 });
  // TB6 (node): a created table takes a record through the model layer's own save
  const K = require(path.join(ERP, 'ws_kernel.js')), k = await K.load(), ML = k.ML, S = { clientId: 11, orgId: 11, userId: 100, roleId: 102, actor: 'witness:ad-tables' };
  const kq = (s, p) => k.q(s, p || []), LN = require(path.join(ERP, 'ad_ddl_notnull.js')), STD = { ad_client_id: 1, ad_org_id: 1, createdby: 1, updatedby: 1, name: 1, value: 1 };
  // a table is sampled only when its legacy NOT NULL columns (those without a default, '*') are standard columns, name / value, or its own key: a row with just a name and a value is then a legal row in legacy too
  const created = O.plan(new SQL.Database(fs.readFileSync(SEED))).map((x) => x.table).sort(), easy = created.filter((t) => String(LN[t] || '').split(',').filter((c) => c && !/\*$/.test(c)).every((c) => STD[c] || c === t + '_id'));
  const sample = easy.filter((t) => kq("SELECT 1 AS x FROM sqlite_master WHERE name=?", [t]).length && kq('PRAGMA table_info(' + t + ')').some((c) => c.name === 'name')).slice(0, 5), saved = [];
  say('§ADT-TB6-POP created_tables=' + created.length + ' needing_only_name_value=' + easy.length + ' sampled=' + sample.join(','));
  sample.forEach((t) => { try { const n0 = kq('SELECT count(*) AS n FROM ' + t)[0].n; const r = k.inTrx(S, { ws: 'witness:tb6' }, (trx) => { const cols = kq('PRAGMA table_info(' + t + ')').map((c) => c.name), f = { ad_org_id: 11 }; if (cols.indexOf('name') >= 0) f.name = 'TB6 ' + t; if (cols.indexOf('value') >= 0) f.value = 'TB6'; const po = ML.newPO(trx, t, f); const sv = ML.save(trx, t, null, po); return sv.ok ? { ok: true } : { ok: false, error: sv.error }; });
    const n = kq('SELECT count(*) AS n FROM ' + t)[0].n; saved.push(t + ':' + (r && r.ok !== false ? 'saved' : 'refused:' + String(r && r.error).slice(0, 60)) + ':rows=' + n0 + '->' + n); } catch (e) { saved.push(t + ':threw:' + String(e.message).slice(0, 60)); } });
  say('§ADT-TB6 ' + saved.join(' | '));
  check('TB6-created-table-takes-a-record', 'a record saved through the model layer lands in each of the ' + sample.length + ' sampled created tables (row count +1)', sample.length > 0 && saved.every((s) => /:saved:rows=(\d+)->(\d+)$/.test(s) && Number(RegExp.$2) === Number(RegExp.$1) + 1), saved);
  // TB5 browser: the windows
  let viewsN = 'n/a';
  let PW; try { PW = require(require('../../witness_kit/paths.js').nodeModule('playwright')); } catch (e) { incon++; say('§ADT-TB5 INCONCLUSIVE why=' + e.message); }
  if (PW) {
    const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.db': 'application/octet-stream', '.css': 'text/css', '.wasm': 'application/wasm', '.sql': 'text/plain' };
    const srv = await new Promise((r) => { const s = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/erp/idempiere.html'; fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); res.end(b); }); }); s.listen(0, () => r(s)); });
    const br = await PW.chromium.launch({ headless: true }), pg = await br.newPage({ viewport: { width: 1280, height: 800 } }); const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); const lg = [], init = {}; pg.on('console', (m) => { const t = m.text(); if (/§AD_TABLES |§IDEMPIERE_NOTABLE/.test(t)) lg.push(t); const q = /§UDP4-INITIAL window=(\d+) .* findFirst=(true|false)/.exec(t); if (q) init[q[1]] = q[2] === 'true'; });
    try {
      await pg.goto('http://localhost:' + srv.address().port + '/erp/idempiere.html?seed=ad_seed.db&login=GardenAdmin', { waitUntil: 'networkidle', timeout: 90000 });
      const ready = () => pg.waitForFunction(() => window.__idmpFieldHelp && window.__idmpFieldHelp.menu().windows.length > 0 && document.querySelector('#idmp-tree .idmp-row'), null, { timeout: 40000 });
      await ready().catch(async () => { const u = await pg.$('#idmp-login-users .idmp-login-user:not(.disabled)'); if (u) { await u.click(); const o = await pg.$('#idmp-login-ok'); if (o) await o.click(); } await ready(); });
      const boot = lg.find((l) => /§AD_TABLES ensure/.test(l)) || 'NO §AD_TABLES LINE'; say('§ADT-PAGE ' + boot.slice(0, 160));
      const wins = await pg.evaluate(() => { const H = window.__idmpFieldHelp, db = window.__idmpDb, out = [];
        H.menu().windows.forEach((wid) => { let w; try { w = H.windowModel(wid); } catch (e) { return; } const t = w && w.tabs && w.tabs[0]; if (!t || !t.tableName) return; const nm = db.exec('SELECT name FROM ad_menu WHERE ad_window_id=' + Number(wid) + " AND isactive='Y' LIMIT 1");
          const iv = db.exec("SELECT isview FROM ad_table WHERE lower(tablename)='" + String(t.tableName).toLowerCase().replace(/'/g, "''") + "' AND isactive='Y' ORDER BY isview LIMIT 1"); if (!nm.length) return; const ex = db.exec("SELECT 1 FROM sqlite_master WHERE type IN ('table','view') AND lower(name)='" + String(t.tableName).toLowerCase().replace(/'/g, "''") + "'").length > 0; out.push({ wid, name: nm[0].values[0][0], table: t.tableName, view: iv.length && iv[0].values[0][0] === 'Y', exists: ex }); }); return out; });
      const lacked = wins.filter((w) => !before[String(w.table).toLowerCase()]), views = lacked.filter((w) => w.view), seedLacked = lacked.filter((w) => !w.view);
      viewsN = views.filter((v) => !v.exists).length; say('§ADT-TB5 menu_windows=' + wins.length + ' first_tab_table_not_in_raw_seed=' + lacked.length + ' of_which_views=' + views.length + ' of_which_views_with_no_SQLite_view=' + views.filter((v) => !v.exists).length + ' (' + views.slice(0, 4).map((v) => v.name).join(', ') + ') non_view=' + seedLacked.length);
      let opened = 0, grid = 0, msg = 0, home = 0, findFirst = 0; const bad = [];
      for (const x of seedLacked) {
        await pg.evaluate((n) => { const f = document.getElementById('idmp-menu-filter'); f.value = n; f.dispatchEvent(new Event('input', { bubbles: true })); }, x.name); await new Promise((r) => setTimeout(r, 120));
        const c = await pg.evaluate((n) => { const r = [].find.call(document.querySelectorAll('#idmp-tree .idmp-row.leaf'), (e) => e.offsetParent && e.querySelector('.nm') && e.querySelector('.nm').textContent === n); if (r) { r.click(); return true; } return false; }, x.name);
        if (!c) { if (bad.length < 4) bad.push(x.name + ' (no menu leaf)'); continue; }
        await new Promise((r) => setTimeout(r, 550));
        const s = await pg.evaluate(() => { const v = (e) => !!e && !!e.offsetParent && getComputedStyle(e).display !== 'none'; const ct = document.getElementById('idmp-content'); return { kids: ct ? [].slice.call(ct.children).map((e) => e.id || e.className).slice(0, 4).join('|') : '', txt: ct ? ct.textContent.replace(/\s+/g, ' ').slice(0, 70) : '', msg: v(document.getElementById('idmp-notable')), home: v(document.getElementById('idmp-home')), grid: !!document.querySelector('#idmp-content .idmp-grid, #idmp-content table, #idmp-content .idmp-form'), tb: !!document.getElementById('idmp-toolbar') && document.getElementById('idmp-toolbar').style.display !== 'none' }; });
        opened++; const ff = init[String(x.wid)] === true && !s.msg && !s.home; if (s.grid && !s.msg && !s.home) grid++; else if (ff) findFirst++; if (s.msg) msg++; if (s.home) home++; if (!(s.grid && !s.msg && !s.home) && !ff && bad.length < 4) bad.push(x.name + ' ' + JSON.stringify(s));
      }
      say('§ADT-TB5 opened=' + opened + ' grid_shown=' + grid + ' find_first_by_legacy_rule=' + findFirst + ' still_message=' + msg + ' home=' + home + ' page_errors=' + errs.length + (errs.length ? ' first=' + errs[0].slice(0, 100) : ''));
      check('TB5-windows-open-on-created-tables', 'every one of the ' + seedLacked.length + ' windows whose NON-VIEW table the seed lacked opens and shows its grid or form, or - for a HIGH-VOLUME window, §UDP4-INITIAL findFirst=true, legacy GridTab.initialQuery - the Find dialog first (no "not in seed" message, no Home): grid ' + grid + ' + find-first ' + findFirst + ' of ' + seedLacked.length, seedLacked.length > 0 && grid + findFirst === seedLacked.length, bad);
    } catch (e) { check('TB5-no-crash', 'the page run completed', false, String(e && e.stack || e).slice(0, 400)); }
    await br.close(); srv.close();
  }
  say('§ADT-GAP views_still_missing=' + viewsN + ' (windows whose dictionary table is a VIEW the page does not define; they keep the honest message; the next step, not hidden)');
  say('§ADT verdict=' + (!judged ? 'INCONCLUSIVE' : failed ? 'FAIL' : incon ? 'PASS-WITH-INCONCLUSIVE' : 'PASS') + ' judged=' + judged + ' failed=' + failed + ' inconclusive=' + incon + ' break=' + (BREAK || 'none'));
  process.exit(failed ? 1 : 0);
})().catch((e) => { say('§ADT-CRASH ' + (e && e.stack || e)); process.exit(1); });
