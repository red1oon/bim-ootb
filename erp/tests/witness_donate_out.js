#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-DONATE-OUT (bim-compiler prompts/SHEET_FRONT_DOOR.md §32; owner 2026-11-29: "Remove donate page from our Kernel ERP" / "Kernel ERP will not carry any request for donation advert").
//   READ THE LOG after every run: the §DONATE lines are the evidence, the exit code is not.
// THE ISSUE it proves/disproves: the seed's "Donate" Home gadget (PA_DashboardContent 200005, an HTML row framing https://www.idempiere.org/short-donate/) is gone from the ERP Home BY DATA
//   (IsActive='N', row kept, erp/ad_dashboard_overlay.js), on a FRESH profile AND on a profile whose STORED books (IndexedDB erp_cache/blobs, key ERP_SEED_KEY) already hold the row as active.
// CLAIMS (each an arm; an arm that judged nothing prints INCONCLUSIVE, never PASS):
//   DO0 PRECONDITION (node, no browser): the stock seed + patches/ad_seed.db.sql DOES hold row 200005 active with the idempiere.org iframe (so "gone" is not vacuous) and the Team BASE hash is unchanged (the fix is not a patch line).
//   DO1 FRESH profile, GardenAdmin (role 102) Home: gadgets named Donate = 0, frames to idempiere.org = 0; the other gadgets and their order = the legacy oracle's list minus Donate; §DASH_OVERLAY off=1.
//   DO2 OLD BOOKS: the stored books are first PROVEN to hold 200005 active (read back from IndexedDB, opened in node); a reload from them shows the same as DO1; §AD src idb_cache.
//   DO3 NETWORK: over the whole run (both profiles, Home drawn) 0 requests to a host other than 127.0.0.1, 0 to idempiere.org.
//   DO4 DATA NOT CODE: in the live handle the row still exists, IsActive='N', its html still there (not deleted, not blanked); every other pa_dashboardcontent row keeps its isactive.
// MUTANTS (in-memory copies of the real file, anchor must match exactly once or the run CRASHes, which is NOT a kill): M1 the overlay does nothing (= "patch not applied") -> the gadget is back, DO1/DO2/DO3 fail ·
//   M2 the overlay DELETES the row instead of switching it off -> DO4 fails. Baseline must be all PASS and each mutant must go red, or the witness itself is reported FAIL.
// Run: env -u DBUS_SESSION_BUS_ADDRESS node erp/tests/witness_donate_out.js 2>&1 | tee logs/witness_donate_out.log        (DONATE_NO_MUT=1 skips the mutants)
'use strict';
var path = require('path'), http = require('http'), fs = require('fs'), crypto = require('crypto');
var ROOT = path.join(__dirname, '..', '..'), ERP = path.join(ROOT, 'erp');
var MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.css': 'text/css' };
function reqPw() { try { return require('playwright'); } catch (e) { return require('/home/red1/bim-ootb/tests/node_modules/playwright'); } }
var J = JSON.stringify, sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
var BASE_PIN = '39b429646e85119ea4da899c329fd0c72378445ffa19fd6112327e88167de30a';   // the Team BASE of origin/main 7cbfcccd (same pin as W-MF-LENS / W-BUS-ROW): this change must NOT move it
var DONATE_ID = 200005, STOCK = {};   // STOCK: id -> isactive of the stock seed + patch (filled by DO0)
function sha256(b) { return crypto.createHash('sha256').update(b).digest('hex'); }
function baseOracle() {   // team_sync.js hashBase, rebuilt in node: seed sha256 + size, then the two self-heal patches by position
  var buf = fs.readFileSync(path.join(ERP, 'ad_seed.db')), man = 'seed ' + sha256(buf) + ' ' + buf.length + '\n';
  ['ad_seed.db.sql', 'mfg.sql'].forEach(function (nm, i) { var f = path.join(ERP, 'patches', nm); man += '--patch ' + i + (fs.existsSync(f) ? '\n' + fs.readFileSync(f, 'utf8') : ' MISSING') + '\n'; });
  return sha256(Buffer.from(man, 'utf8'));
}
var ORA = JSON.parse(fs.readFileSync(process.env.DS_ORACLE || '/home/red1/bim-compiler/scripts/bridge/out/dashboard_select_legacy.json', 'utf8'));
var C102 = ORA.cases.filter(function (x) { return x.name.indexOf('GardenAdmin') === 0; })[0];
var LEGACY102 = C102.main.map(function (id) { return C102.detail.filter(function (d) { return d.id === id; })[0].name; });
var WANT = LEGACY102.filter(function (n) { return n !== 'Donate'; });   // owner 2026-11-29: the legacy list minus the one gadget he removed

function newArms() { var A = {}; return { A: A, v: function (arm, ok, label, detail) { A[arm] = A[arm] || { judged: 0, failed: 0 }; A[arm].judged++; if (!ok) A[arm].failed++; console.log('   ' + (ok ? 'OK  ' : 'FAIL') + ' ' + arm + ' ' + label + (!ok && detail ? ' :: ' + detail : '')); } }; }

// one full scenario: own server + browser + contexts. over = { '/erp/x.js': text } served in place of the file.
async function scenario(tag, over) {
  var R = newArms(), hosts = [], idmpHits = [], errors = [];
  var server = http.createServer(function (req, res) {
    var u = new URL(req.url, 'http://x'), p = decodeURIComponent(u.pathname);
    if (over[p] != null) { res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); res.end(over[p]); return; }
    var f = path.join(ROOT, p === '/' ? '/erp/idempiere.html' : p);
    if (f.indexOf(ROOT) !== 0 || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise(function (r) { server.listen(0, '127.0.0.1', r); });
  var base = 'http://127.0.0.1:' + server.address().port;
  var browser = await reqPw().chromium.launch({ args: ['--disable-gpu'] });
  var SQLJS = require(path.join(ERP, 'sqljs', 'sql-wasm.js')), SQL = await SQLJS({ wasmBinary: fs.readFileSync(path.join(ERP, 'sqljs', 'sql-wasm.wasm')) });

  async function openHome(ctx, label) {   // a page on the ERP, logged in as GardenAdmin 102, Home drawn
    var pg = await ctx.newPage(), logs = [];
    pg.on('console', function (m) { logs.push(m.text()); }); pg.on('pageerror', function (e) { errors.push(label + ': ' + e.message); });
    await pg.goto(base + '/erp/idempiere.html?lang=en_US', { waitUntil: 'load' });
    await pg.waitForFunction(function () { return !!window.__idmpDb && document.querySelector('#idmp-login-clients') && document.querySelector('#idmp-login-clients').children.length > 0; }, null, { timeout: 120000 });
    await sleep(2000);
    await pg.click("#idmp-login-clients .idmp-login-user:has(.nm:text-is('GardenWorld'))"); await pg.waitForSelector('#idmp-login-step1:visible');
    await pg.click("#idmp-login-users .idmp-login-user:has(.nm:text-is('GardenAdmin'))"); await pg.waitForSelector('#idmp-login-step2:visible');
    await pg.selectOption('#idmp-login-role', '102'); await pg.click('#idmp-login-ok');
    await pg.waitForFunction(function () { return document.querySelector('#idmp-tree') && document.querySelector('#idmp-tree').children.length > 0; }, null, { timeout: 60000 });
    await pg.waitForSelector('#idmp-home .idmp-gadget', { timeout: 30000 }).catch(function () {}); await sleep(2500);
    return { pg: pg, logs: logs };
  }
  var home = function (pg) { return pg.evaluate(function () {
    var main = [].map.call(document.querySelectorAll('#idmp-home .idmp-hcol:not(.idmp-hside) .idmp-gadget'), function (g) { return g.getAttribute('data-gadget-name'); });
    var all = [].map.call(document.querySelectorAll('#idmp-home .idmp-gadget'), function (g) { return g.getAttribute('data-gadget-name') + '#' + g.getAttribute('data-gadget-id'); });
    return { role: window.APP && window.APP.roleId, main: main, all: all,
      donate: document.querySelectorAll('#idmp-home .idmp-gadget[data-gadget-name="Donate"], #idmp-home .idmp-gadget[data-gadget-id="200005"]').length,
      frames: [].filter.call(document.querySelectorAll('iframe'), function (f) { return /idempiere\.org/.test(f.getAttribute('src') || ''); }).length }; }); };
  var dbRows = function (pg) { return pg.evaluate(function () { var r = window.__idmpDb.exec("SELECT pa_dashboardcontent_id, isactive, length(html) FROM pa_dashboardcontent ORDER BY 1"); return r.length ? r[0].values : []; }); };
  var armHome = function (arm, H, ov, label) {
    R.v(arm, H.role === 102 && H.donate === 0 && H.frames === 0 && J(H.main) === J(WANT) && ov.off === 1,
      label + ': role ' + H.role + ', Donate gadgets ' + H.donate + ', idempiere.org frames ' + H.frames + ', Home order [' + H.main.join(' | ') + '] vs oracle-minus-Donate [' + WANT.join(' | ') + '], §DASH_OVERLAY off=' + ov.off,
      J({ main: H.main, all: H.all }));
  };
  var ovLine = function (logs) { var l = logs.filter(function (x) { return x.indexOf('§DASH_OVERLAY off=') === 0; })[0]; var m = l && /off=(\d+) already=(\d+) absent=(\d+) skipped=(\d+)/.exec(l); console.log('   ' + (l || '(no §DASH_OVERLAY line)')); return m ? { off: +m[1], already: +m[2], absent: +m[3], skipped: +m[4] } : { off: -1 }; };

  var ctx = await browser.newContext({ viewport: { width: 1500, height: 950 } });
  ctx.on('request', function (r) { var u = new URL(r.url()); if (/^https?:$/.test(u.protocol) && u.hostname !== '127.0.0.1') hosts.push(u.hostname); if (/idempiere\.org/.test(u.hostname)) idmpHits.push(r.url()); });
  await ctx.route(/\/\/[^/]*idempiere\.org\//, function (r) { return r.abort('internetdisconnected'); });

  // ── DO1 FRESH profile ──
  console.log('§DONATE [' + tag + '] DO1 fresh profile');
  var F = await openHome(ctx, 'fresh'), fH = await home(F.pg), fOv = ovLine(F.logs), fRows = await dbRows(F.pg);
  armHome('DO1', fH, fOv, 'fresh profile');
  var donRow = fRows.filter(function (r) { return r[0] === DONATE_ID; })[0];
  var others = function (rows) { return rows.filter(function (r) { return r[0] !== DONATE_ID; }).filter(function (r) { return STOCK[r[0]] !== r[1]; }).map(function (r) { return r[0]; }); };
  R.v('DO4', !!donRow && donRow[1] === 'N' && donRow[2] > 10 && others(fRows).length === 0 && fRows.length === Object.keys(STOCK).length, 'the row still exists in pa_dashboardcontent, IsActive N, html kept (' + J(donRow) + '); other rows whose isactive differs from the stock seed: ' + others(fRows).length + '; ' + fRows.length + ' rows (stock ' + Object.keys(STOCK).length + ')', J(fRows));
  // ── DO2 OLD BOOKS ──: store, in the stored-books slot, the books as an old device holds them = the live handle with the row ACTIVE (as it is right after the seed patch, before any overlay)
  console.log('§DONATE [' + tag + '] DO2 profile with old stored books');
  var stored = await F.pg.evaluate(async function () {
    var db = window.__idmpDb, rr = db.exec("SELECT isactive FROM pa_dashboardcontent WHERE pa_dashboardcontent_id=200005"), row = rr.length ? rr[0].values[0][0] : null;   // null = the row is gone (a mutant)
    db.run("UPDATE pa_dashboardcontent SET isactive='Y' WHERE pa_dashboardcontent_id=200005");   // the old books: row active (what a device that saved before this change holds)
    var bytes = db.export(); if (row) db.run("UPDATE pa_dashboardcontent SET isactive='" + row + "' WHERE pa_dashboardcontent_id=200005");
    await new Promise(function (res) { var rq = indexedDB.open('erp_cache', 1); rq.onupgradeneeded = function () { rq.result.createObjectStore('blobs'); }; rq.onsuccess = function () { var tx = rq.result.transaction('blobs', 'readwrite'); tx.objectStore('blobs').put(bytes.buffer, window.ERP_SEED_KEY); tx.oncomplete = res; }; });
    return { key: window.ERP_SEED_KEY, n: bytes.length };
  });
  await F.pg.close();
  var back = await (async function () { var p = await ctx.newPage(); await p.goto(base + '/erp/seed_key.js', { waitUntil: 'load' }); return p; })();   // same origin: read the slot back from IndexedDB as a separate step
  var raw = await back.evaluate(async function (key) { return await new Promise(function (res) { var rq = indexedDB.open('erp_cache', 1); rq.onsuccess = function () { var g = rq.result.transaction('blobs', 'readonly').objectStore('blobs').get(key); g.onsuccess = function () { res(g.result ? Array.from(new Uint8Array(g.result)) : null); }; }; rq.onerror = function () { res(null); }; }); }, stored.key);
  await back.close();
  var oldDb = raw ? new SQL.Database(new Uint8Array(raw)) : null, oldAct = oldDb ? (function (r) { return r.length ? r[0].values[0][0] : null; })(oldDb.exec("SELECT isactive FROM pa_dashboardcontent WHERE pa_dashboardcontent_id=" + DONATE_ID)) : null;
  R.v('DO2', !!raw && raw.length === stored.n && oldAct === 'Y', 'PRECONDITION the stored books (' + (raw && raw.length) + ' bytes at ' + stored.key + ') hold row ' + DONATE_ID + ' ACTIVE (isactive=' + oldAct + ') - the slot a real old device has', J({ raw: raw && raw.length, oldAct: oldAct }));
  var O = await openHome(ctx, 'oldbooks'), oH = await home(O.pg), oOv = ovLine(O.logs), oRows = await dbRows(O.pg);
  var fromStore = O.logs.some(function (l) { return l.indexOf('§IDEMPIERE boot db=idb_cache') === 0; });
  R.v('DO2', fromStore, 'the second boot read its books from the stored copy (§IDEMPIERE boot db=idb_cache)', J(O.logs.filter(function (l) { return l.indexOf('§IDEMPIERE boot') === 0; })));
  armHome('DO2', oH, oOv, 'profile holding the old books (loaded from the stored copy)');
  var oDon = oRows.filter(function (r) { return r[0] === DONATE_ID; })[0];
  R.v('DO4', !!oDon && oDon[1] === 'N' && oDon[2] > 10 && others(oRows).length === 0, 'old books: row still exists, IsActive N, html kept (' + J(oDon) + '); other rows differing from stock: ' + others(oRows).length, J(oRows));
  await O.pg.close();
  // ── DO3 NETWORK ──
  R.v('DO3', hosts.length === 0 && idmpHits.length === 0, 'both profiles, Home drawn: requests to a host other than 127.0.0.1 = ' + hosts.length + ' (' + J(hosts.slice(0, 3)) + '), to idempiere.org = ' + idmpHits.length, J({ hosts: hosts.slice(0, 5), idmpHits: idmpHits.slice(0, 3) }));
  R.v('DO5', errors.length === 0, 'page errors: ' + errors.length, J(errors.slice(0, 3)));
  await browser.close(); server.close();
  var red = Object.keys(R.A).filter(function (k) { return R.A[k].failed; });
  console.log('§DONATE-RUN [' + tag + '] red=' + (red.length ? red.join(',') : 'none') + ' judged=' + J(Object.keys(R.A).map(function (k) { return k + ':' + R.A[k].judged; })));
  return { red: red, judged: Object.keys(R.A).reduce(function (n, k) { return n + R.A[k].judged; }, 0), A: R.A };
}

function mutate(file, from, to) {
  var orig = fs.readFileSync(path.join(ROOT, file), 'utf8'); if (orig.split(from).length !== 2) { console.log('§DONATE_CRASH MUTATION DID NOT APPLY (anchor not exactly once) ' + file + ' :: ' + from.slice(0, 60)); process.exit(2); }
  var o = {}; o['/' + file] = orig.replace(from, function () { return to; }); return o;
}

(async function () {
  console.log('═══ W-DONATE-OUT - the Donate gadget leaves the Kernel ERP Home by data (SHEET_FRONT_DOOR §32) ═══');
  // DO0 precondition, node only
  var SQLJS = require(path.join(ERP, 'sqljs', 'sql-wasm.js')), SQL = await SQLJS({ wasmBinary: fs.readFileSync(path.join(ERP, 'sqljs', 'sql-wasm.wasm')) });
  var db = new SQL.Database(fs.readFileSync(path.join(ERP, 'ad_seed.db')));
  fs.readFileSync(path.join(ERP, 'patches', 'ad_seed.db.sql'), 'utf8').split(/;\s*\n/).forEach(function (st) { st = st.replace(/^\s*--[^\n]*\n?/gm, '').trim(); if (st) try { db.run(st); } catch (e) {} });
  var r0 = db.exec("SELECT isactive, html FROM pa_dashboardcontent WHERE pa_dashboardcontent_id=" + DONATE_ID), act0 = r0.length ? r0[0].values[0][0] : null, html0 = r0.length ? r0[0].values[0][1] : '';
  db.exec('SELECT pa_dashboardcontent_id, isactive FROM pa_dashboardcontent')[0].values.forEach(function (r) { STOCK[r[0]] = r[1]; });
  var pre = act0 === 'Y' && /https:\/\/www\.idempiere\.org\/short-donate\//.test(html0) && baseOracle() === BASE_PIN && WANT.length === LEGACY102.length - 1 && LEGACY102.indexOf('Donate') >= 0;
  console.log('   ' + (pre ? 'OK  ' : 'FAIL') + ' DO0 PRECONDITION stock seed + patch: row ' + DONATE_ID + ' isactive=' + act0 + ' with the idempiere.org iframe (' + /short-donate/.test(html0) + '); Team BASE == pin (' + (baseOracle() === BASE_PIN) + '); oracle Home ' + LEGACY102.length + ' gadgets incl. Donate, expected ' + WANT.length);
  if (!pre) { console.log('§DONATE-VERDICT INCONCLUSIVE precondition false: "gone" would be vacuous or the base moved'); process.exit(3); }

  var base = await scenario('BASELINE', {});
  var kills = {};
  if (!process.env.DONATE_NO_MUT) {
    var M1 = mutate('erp/ad_dashboard_overlay.js', "function ensure(db) {", "function ensure(db) { log('§DASH_OVERLAY off=0 already=0 absent=0 skipped=0 (MUTANT M1: patch not applied)'); return { off: 0 }; }\n  function ensureReal(db) {");
    var m1 = await scenario('M1 overlay does nothing (patch not applied)', M1); kills.M1 = m1.red.length > 0 && (m1.red.indexOf('DO1') >= 0 || m1.red.indexOf('DO3') >= 0);
    console.log('§DONATE-MUTANT M1 patch-not-applied ' + (kills.M1 ? 'KILLED' : 'SURVIVED') + ' red=' + m1.red.join(','));
    var M2 = mutate('erp/ad_dashboard_overlay.js', "UPDATE pa_dashboardcontent SET isactive = 'N' WHERE", "DELETE FROM pa_dashboardcontent WHERE");
    var m2 = await scenario('M2 overlay deletes the row', M2); kills.M2 = m2.red.indexOf('DO4') >= 0;
    console.log('§DONATE-MUTANT M2 row-deleted ' + (kills.M2 ? 'KILLED' : 'SURVIVED') + ' red=' + m2.red.join(','));
  }
  var judged = base.judged + 1, ok = base.red.length === 0 && (process.env.DONATE_NO_MUT || (kills.M1 && kills.M2));
  var v = !judged ? 'INCONCLUSIVE' : ok ? (process.env.DONATE_NO_MUT ? 'PASS-PARTIAL' : 'PASS') : 'FAIL';
  console.log('§DONATE-VERDICT ' + v + ' judged=' + judged + ' baseline_red=' + (base.red.join(',') || 'none') + ' mutants=' + J(kills) + ' (' + (process.env.DONATE_NO_MUT ? 'mutants not run' : 'both killed required') + ')');
  process.exit(v === 'PASS' ? 0 : v === 'PASS-PARTIAL' ? 0 : 1);
})().catch(function (e) { console.log('§DONATE-VERDICT CRASH ' + (e.stack || e)); process.exit(2); });
