#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-BOOT-ONE-LIST (bim-compiler prompts/SQLiteIDEMPIERE.md §G16; CARDINAL RULE: a witness on the headless kernel judges the user's own tables). READ THE LOG after every run.
// THE ISSUE it proves or disproves: the page, the headless kernel and the command line each spelled out their own list of boot overlays, and the lists differed (7 tables with other columns, 24 with other rows;
//   the command line lacked 390 tables). Now one list, erp/boot_overlays.js, is read by all.
//   B1 no start-up path names an overlay module itself; B2 every overlay file of erp/ is in the list; B3 the column set of every table and view, B4 the row count of every table, is the same after a REAL
//   headless page's boot (read just before its plugins start) and after each headless start. FALSIFIERS: one overlay left out of one path (context help: columns; the shell rows: row counts).
// PROVES: erp/boot_overlays.js run, erp/ws_kernel.js load, common/door/erp_cli.js boot
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), ERP = path.join(__dirname, '..'), ROOT = path.join(ERP, '..'), say = (s) => process.stdout.write(s + '\n');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm' };
const LISTSQL = "SELECT lower(name), type FROM sqlite_master WHERE type IN ('table','view') AND name NOT LIKE 'sqlite_%'";
// the shape of a database: {name: {c: its columns, k: its row count (tables)}}; the same text runs in the page
const SHAPE = function (db, listSql) {
  const ex = (s) => { const r = db.exec(s); return r.length ? r[0].values : []; }, o = {};
  ex(listSql).forEach((x) => { let c, k = null; try { c = ex('PRAGMA table_info("' + x[0] + '")').map((r) => String(r[1]).toLowerCase()).sort().join(); } catch (e) { c = 'unreadable: ' + e.message; } if (x[1] === 'table') k = ex('SELECT COUNT(*) FROM "' + x[0] + '"')[0][0]; o[x[0]] = { c: c, k: k }; });
  return o;
};
let failed = 0, incon = 0; const verdict = (id, ok, text) => { if (!ok) failed++; say('§BOOTLIST ' + id + ' ' + (ok ? 'PASS' : 'FAIL') + ' ' + text); };
const quiet = async (fn) => { const l = console.log; console.log = () => {}; try { return await fn(); } finally { console.log = l; } };
function compare(a, b) {
  const N = [...new Set(Object.keys(a).concat(Object.keys(b)))], cols = N.filter((n) => !a[n] || !b[n] || a[n].c !== b[n].c), rows = N.filter((n) => a[n] && b[n] && a[n].k !== b[n].k);
  return { n: N.length, cols, rows };
}
async function pageShape() {
  let PW; try { PW = require(require('../../witness_kit/paths.js').nodeModule('playwright')); } catch (e) { return null; }
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
  await new Promise((r) => srv.listen(0, r)); let br;
  try {
    br = await PW.chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-gpu'] }); const pg = await br.newPage(); pg.on('console', (m) => { if (/§BOOT_OVERLAYS/.test(m.text())) say('  ' + m.text()); });
    await pg.addInitScript(({ shape, sql }) => { let v; Object.defineProperty(window, 'PluginEngine', { configurable: true, get() { return v; }, set(x) { v = x; const boot = x.boot; x.boot = function (o) { window.__shape0 = (0, eval)('(' + shape + ')')(o.db, sql); return boot.apply(this, arguments); }; } }); }, { shape: SHAPE.toString(), sql: LISTSQL });
    await pg.goto('http://localhost:' + srv.address().port + '/erp/idempiere.html?seed=ad_seed.db', { timeout: 90000 }); await pg.waitForFunction(() => window.__shape0, null, { timeout: 90000 });
    return await pg.evaluate(() => window.__shape0);
  } finally { if (br) await br.close(); srv.close(); }
}
(async function main() {
  if (!process.env.SQLJS) { try { process.env.SQLJS = require.resolve('sql.js'); } catch (e) { process.env.SQLJS = path.join(ERP, 'sqljs', 'sql-wasm.js'); } }
  const BO = require(path.join(ERP, 'boot_overlays.js')), files = BO.LIST.map((e) => e.file);
  // B1
  const PATHS = ['erp/idempiere.html', 'erp/ws_kernel.js', 'erp/ws_server.js', 'common/door/erp_cli.js'];
  const named = []; PATHS.forEach((p) => { const t = fs.readFileSync(path.join(ROOT, p), 'utf8'); BO.LIST.forEach((e) => { const g = (/global\.(\w+)/.exec(String(e.of)) || [])[1], b = e.file.replace(/\./g, '\\.'); if (new RegExp("require\\([^)\\n]*" + b + "'\\)\\)?\\.ensure|\\b" + g + '\\.(?:ensure|apply)\\(').test(t)) named.push(p + ':' + e.file); }); });
  verdict('B1', !named.length, 'start-up paths that run an overlay by name=' + named.length + ' of ' + PATHS.length + ' paths x ' + files.length + ' overlays' + (named.length ? ' ' + named.join(' ') : ''));
  // B2: every module that calls itself a boot overlay and has ensure(db)
  const own = fs.readdirSync(ERP).filter((f) => /^ad_\w+_overlay\.js$/.test(f)), missing = own.filter((f) => !files.includes(f));
  verdict('B2', own.length > 0 && !missing.length, 'overlay files in the list=' + (own.length - missing.length) + ' of ' + own.length + (missing.length ? ' missing=' + missing.join() : '') + ' page_only=' + BO.LIST.filter((e) => e.page).map((e) => e.file + ' (' + e.page + ')').join('; '));
  // B3 + B4
  const KN = require(path.join(ERP, 'ws_kernel.js')), WS = require(path.join(ERP, 'ws_server.js'));
  const page = await pageShape();
  const kernel = async (skip) => quiet(async () => { KN.shell({ skipOverlays: skip || null }); const k = await KN.load(); return SHAPE(k.db, LISTSQL); });
  const arms = { ws_kernel: await kernel(), ws_server: await quiet(async () => { const s = await WS.start(0, [], {}); const r = SHAPE(s.kernel.db, LISTSQL); s.close(); return r; }) };
  arms.command_line = await quiet(async () => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bootlist-')); Object.assign(process.env, { ERP_SNAPSHOT: 'off', DOOR_PLUGINS: 'off' }); const O = await require(path.join(ROOT, 'common/door/erp_cli.js')).boot({ oplog: path.join(dir, 'none.oplog') }); const r = SHAPE(O.db, LISTSQL); fs.rmSync(dir, { recursive: true, force: true }); return r; });
  if (!page) { incon++; say('§BOOTLIST B3 INCONCLUSIVE no browser: the page was not started, nothing to compare with'); }
  else {
    Object.keys(arms).forEach((a) => { const d = compare(page, arms[a]);
      verdict('B3', d.n > 0 && !d.cols.length, 'page = ' + a + ': same columns ' + (d.n - d.cols.length) + ' of ' + d.n + ' tables and views' + (d.cols.length ? ' differ=' + d.cols.slice(0, 12).join() : ''));
      verdict('B4', d.n > 0 && !d.rows.length, 'page = ' + a + ': same row count ' + (d.n - d.rows.length) + ' of ' + d.n + (d.rows.length ? ' differ=' + d.rows.slice(0, 12).join() : '')); });
    const f1 = compare(page, await kernel({ 'ad_ctxhelp_overlay.js': 1 })), f2 = compare(page, await kernel({ 'ad_shell_overlay.js': 1 })); KN.shell({ skipOverlays: null });
    say('§BOOTLIST falsifier="context help left out of the headless kernel" other_columns=' + f1.cols.join() + ' ' + (f1.cols.length ? 'RED' : 'NOT RED')); say('§BOOTLIST falsifier="the shell rows left out of the headless kernel" other_rows=' + f2.rows.join() + ' ' + (f2.rows.length ? 'RED' : 'NOT RED'));
    if (!f1.cols.length || !f2.rows.length) failed++;
  }
  say('§BOOTLIST_VERDICT ' + (failed ? 'FAIL' : incon ? 'INCONCLUSIVE' : 'PASS') + ' W-BOOT-ONE-LIST overlays=' + files.length + ' start_up_paths=4 failed=' + failed); process.exit(failed ? 1 : incon ? 3 : 0);
})().catch((e) => { say('§BOOTLIST_VERDICT FAIL crash ' + (e.stack || e)); process.exit(2); });
