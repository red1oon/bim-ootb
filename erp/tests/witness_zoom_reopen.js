#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-ZOOM-REOPEN (bim-compiler prompts/SHEET_FRONT_DOOR.md §31: the ERP window host after a zoom - a stale Find panel and a dropped zoom filter).
//   READ THE LOG after every run: every verdict is a §ZOOMREOPEN line; the exit code is not the evidence. INCONCLUSIVE when nothing was judged (N = 0, or no browser).
//   A mutant that makes its case THROW is CRASHED, not a kill.
// WHAT IS JUDGED: headless Chromium on the REAL erp/idempiere.html served from this tree, GardenWorld / GardenAdmin / organisation HQ (the page's own login card).
//   N comes from the DICTIONARY at run time (AD_Window rows with a header tab, the table's first in-scope row, the menu's own rows): never a hand-picked route (AD-LAYER LAW 2).
//   Every claim is read from the page: the COUNT of #idmp-find-ov / #idmp-find-mask, the page's own §UDP4 / §UDP3 lines, the status line and the open record's id (window.__crud.formCtx()).
// LEGACY the claims lean on: the initial decision happens ONCE, when the window is built (AbstractADWindowContent.initPanel :379, called from ADWindow.java:146; initialQuery :899-991,
//   returning at once under a zoom query :902-906; with a result m_onlyCurrentRows = false :775-779); the Find window is embedded under ITS OWN window (:947-955) and dies with it;
//   each ADWindow keeps its query for its life (AEnv.zoom :537-550 opens a window carrying the query). A MENU open is the unchanged legacy path: high volume -> Find first (:918-955),
//   a transaction window -> only current rows (:418).
// SPEC (claims; each names the issue it exposes and can fail):
//   i   REACTIVATE  zoom a record, click the window's own tab: 0 Find panels, no initial-decision line (§UDP4-INITIAL / §UDP3-FIND open / §UDP4-AUTONEW / §UDP4-ONLY-CURRENT),
//                   the same status line and the same open record id    -> re-activating a zoomed window re-runs the window's first-open logic / re-queries unfiltered
//         (keys: find = panel count; initial = no first-open lines; record = status + record id unchanged)
//   ii  NO-OVERLAY  zoom A, zoom B, close B, close A, zoom A again: 0 Find panels at EVERY step, and A shows its record again    -> a Find panel left over another window
//         (keys: steps = 0 panels at every step; again = A shows its record again; owned = a MENU-opened Find is hidden under another window, back with its window, gone when it closes)
//   iii MENU-FIND   a high-volume window opened from the MENU raises its Find first, ONCE (1 panel, 1 §UDP4-INITIAL findFirst=true; after OK 0 panels and no second one on re-activation)
//                                                                       -> the fix swallowed legacy's own behaviour
//   iv  MENU-ONLY   a transaction window opened from the MENU starts only-current-rows (§UDP4-INITIAL onlyCurrentRows=true, once; §UDP4-ONLY-CURRENT after open and after re-activation)
//                                                                       -> the fix swallowed legacy's own behaviour
// MUTANTS (ZOOMREOPEN_MUTANTS=1; each rewrites the file the page is served, the text must match exactly once, else NOT-APPLIED; a child run must print FAIL for its case without a throw):
//   M1 the flag re-armed under a zoom (i, iv) · M2 the panel left on close (ii) · M3 the zoom filter cleared on activation (i-record) · M4 the menu-open Find suppressed (iii)
// RUN TIME: the full sweep (every window, claims i-iv) is long - see the §ZOOMREOPEN-TIME line. ZOOMREOPEN_ONLY=i,ii narrows the claims; ZOOMREOPEN_STRIDE=k judges every k-th window;
//   ZOOMREOPEN_OUT=file.jsonl records every case as it is judged and ZOOMREOPEN_RESUME=1 skips the cases already in that file (a time-boxed run can be continued).
// Command: env -u DBUS_SESSION_BUS_ADDRESS node erp/tests/witness_zoom_reopen.js
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), http = require('http');
var ERP = path.join(__dirname, '..'), ROOT = path.join(ERP, '..');
var E = process.env, ONLY = (E.ZOOMREOPEN_ONLY || '').split(',').filter(Boolean), STRIDE = Math.max(1, Number(E.ZOOMREOPEN_STRIDE) || 1), OUT = E.ZOOMREOPEN_OUT || '', RESUME = E.ZOOMREOPEN_RESUME === '1', MUTANT = E.ZOOMREOPEN_MUTANT || '';
var _log = console.log; console.log = function () { /* the page's lines are captured per page */ };
function say(s) { _log(s); }
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function on(c) { return !ONLY.length || ONLY.indexOf(c) >= 0; }
var PUP = null; try { PUP = require(E.ZOOMREOPEN_PUPPETEER || path.join(os.homedir(), 'bim-compiler/node_modules/puppeteer')); } catch (e) { PUP = null; }

// ── mutants (rewrites of the served file; the text must match exactly once) ──
var MUT = [
  { name: 'M1-flag-rearmed-under-zoom', kills: 'i', file: 'erp/idempiere.html', edits: [['if (level === 0 && _ow) _ow.initialQuery = false;', 'if (level === 0 && _ow && !_ow.zoom) _ow.initialQuery = false;'], ['&& _ow.initialQuery && !_ow.zoom &&', '&& _ow.initialQuery &&']] },
  { name: 'M2-panel-left-on-close', kills: 'ii', file: 'erp/idempiere.html', edits: [['function _dropWindow(windowId) { _dropFind(_openWins[windowId]); delete _openWins[windowId]; }', 'function _dropWindow(windowId) { delete _openWins[windowId]; }']] },
  { name: 'M3-zoom-cleared-on-activation', kills: 'i', file: 'erp/idempiere.html', edits: [['    _hostFind(windowId);\n', '    _hostFind(windowId); if (!zoom) _openWins[windowId].zoom = null;\n']] },
  { name: 'M4-menu-open-find-suppressed', kills: 'iii', file: 'erp/idempiere.html', edits: [['if (_dec.findFirst) {', 'if (false && _dec.findFirst) {']] }
];
var ACTIVE = MUT.filter(function (m) { return m.name === MUTANT; })[0] || null, APPLIED = null;
var TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.wasm': 'application/wasm', '.db': 'application/octet-stream', '.sql': 'text/plain; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.ico': 'image/x-icon' };
function serve() {
  return new Promise(function (res) {
    var srv = http.createServer(function (req, rsp) {
      var rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''), f = path.join(ROOT, rel);
      if (req.method !== 'GET' || f.indexOf(ROOT) !== 0 || !fs.existsSync(f) || !fs.statSync(f).isFile()) { rsp.writeHead(404); rsp.end(); return; }
      var body = fs.readFileSync(E.ZOOMREOPEN_PAGE && rel === 'erp/idempiere.html' ? E.ZOOMREOPEN_PAGE : f);   // ZOOMREOPEN_PAGE=<file>: serve that file as erp/idempiere.html (the FAILS-BEFORE run: git show origin/main:erp/idempiere.html)
      if (ACTIVE && rel === ACTIVE.file) {
        var txt = body.toString('utf8'), ok = ACTIVE.edits.every(function (e) { return txt.split(e[0]).length - 1 === 1; });
        APPLIED = ok ? 1 : 0; if (ok) { ACTIVE.edits.forEach(function (e) { txt = txt.replace(e[0], function () { return e[1]; }); }); body = Buffer.from(txt); }
      }
      rsp.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Content-Length': body.length, 'Cache-Control': 'no-cache' }); rsp.end(body);
    });
    srv.listen(0, '127.0.0.1', function () { res({ srv: srv, base: 'http://127.0.0.1:' + srv.address().port + '/' }); });
  });
}

// ── the tally: one line per claim key, X of N ──
var T = {}, DONE = {};
function tally(c, key, name, ok, info) {
  var k = c + ':' + key, t = T[k] = T[k] || { c: c, key: key, n: 0, bad: [] }; t.n++;
  if (!ok) { t.bad.push(name + (info !== undefined ? ' ' + JSON.stringify(info).slice(0, 200) : '')); say('  §ZOOMREOPEN-FAIL case=' + c + ' key=' + key + ' window=' + name + (info !== undefined ? ' got=' + JSON.stringify(info).slice(0, 400) : '')); }
}
function record(c, name, rec) { if (OUT) fs.appendFileSync(OUT, JSON.stringify({ c: c, w: name, rec: rec }) + '\n'); }
function verdict(c, title, N, keys) {
  var line = [], failed = 0, judged = 0;
  keys.forEach(function (key) { var t = T[c + ':' + key] || { n: 0, bad: [] }; judged += t.n; failed += t.bad.length; line.push(key + '=' + (t.n - t.bad.length) + '/' + t.n); });
  var v = (!N || !judged) ? 'INCONCLUSIVE' : failed ? 'FAIL' : 'PASS';
  say('§ZOOMREOPEN-' + c + ' verdict=' + v + ' N=' + N + ' ' + line.join(' ') + ' (' + title + ')' + (failed ? ' failing=' + keys.map(function (k) { return (T[c + ':' + k] || { bad: [] }).bad.length; }).join('/') : ''));
  return v;
}

// ── page helpers ──
async function newPage(ctx, base) {
  var page = await ctx.newPage(); await page.setViewport({ width: 1440, height: 810 }); page.__log = []; page.__errs = [];
  page.on('console', function (m) { var t = m.text(); if (/^§/.test(t)) page.__log.push(t); });
  page.on('pageerror', function (e) { page.__errs.push(String(e && e.message).slice(0, 200)); });
  await page.setRequestInterception(true);
  page.on('request', function (rq) { var u = rq.url(); if (u.indexOf(base) !== 0 && !/^(data|blob):/.test(u)) return rq.abort(); rq.continue(); });
  await page.goto(base + 'erp/idempiere.html', { waitUntil: 'load', timeout: 120000 }); return page;
}
async function waitLog(page, re, from, ms) { var t0 = Date.now(); while (Date.now() - t0 < (ms || 120000)) { if (page.__log.slice(from || 0).some(function (l) { return re.test(l); })) return true; await sleep(100); } throw new Error('no page line ' + re); }
async function login(page) {
  var pick = function (l, n) { return page.evaluate(function (l, n) { var e = Array.prototype.filter.call(document.querySelectorAll(l + ' .idmp-login-user'), function (x) { var m = x.querySelector('.nm'); return m && m.textContent.trim() === n; })[0]; if (e) { e.click(); return true; } return false; }, l, n); };
  await page.waitForFunction(function () { return document.getElementById('idmp-login').style.display === 'flex'; }, { timeout: 60000 });
  if (await pick('#idmp-login-clients', 'GardenWorld')) await sleep(300);
  await page.waitForFunction(function () { return document.querySelectorAll('#idmp-login-users .idmp-login-user').length > 0; }, { timeout: 30000 });
  if (!(await pick('#idmp-login-users', 'GardenAdmin'))) throw new Error('GardenAdmin is not on the login card');
  await page.waitForFunction(function () { var e = document.getElementById('idmp-login-step2'); return e && e.style.display !== 'none'; }, { timeout: 30000 });
  await page.evaluate(function (o) { var s = document.getElementById('idmp-login-org'); s.value = String(o); s.dispatchEvent(new Event('change')); }, 11);   // organisation HQ
  await page.click('#idmp-login-ok');
  await page.waitForFunction(function () { var t = document.getElementById('idmp-tree'); return t && t.children.length > 0; }, { timeout: 60000 });
  await page.evaluate(function () { return new Promise(function (r) { window.__crud.withSidecar(function () { r(1); }); }); }); await sleep(1500);
}
// act: run fn, then wait until the page's § log has been quiet for 300 ms (the host's async opens finish), capped
async function act(page, fn) {
  var n0 = page.__log.length; await fn(); var last = page.__log.length, t0 = Date.now(), quiet = Date.now();
  while (Date.now() - t0 < 12000) { await sleep(60); if (page.__log.length !== last) { last = page.__log.length; quiet = Date.now(); } else if (Date.now() - quiet >= 300) break; }
  return page.__log.slice(n0);
}
function state(page) {
  return page.evaluate(function () {
    var c = null; try { c = window.__crud && window.__crud.formCtx ? window.__crud.formCtx() : null; } catch (e) { c = null; }
    var f = document.querySelector('#idmp-inline-mount input[data-col]');
    var formShown = !!(f && f.offsetParent !== null);
    // the record id is read only from what is on screen NOW: the form's id when the inline form is shown (formCtx() is stale for a window with no form), else the selected grid row's data-ad-record
    var sr = document.querySelector('.idmp-grid tbody tr.sel[data-ad-record]') || document.querySelector('.idmp-grid tbody tr[data-ad-record]');
    var recId = formShown && c && c.id != null ? String(c.id) : (sr ? String(sr.getAttribute('data-ad-record')) : null);
    return { find: document.querySelectorAll('#idmp-find-ov').length, mask: document.querySelectorAll('#idmp-find-mask').length, placement: (document.getElementById('idmp-find-ov') || { getAttribute: function () { return null; } }).getAttribute('data-find-placement'),
      status: (document.getElementById('idmp-status-main') || { textContent: '' }).textContent, rec: recId, formShown: formShown,
      wins: document.querySelectorAll('#idmp-wintabs .idmp-wintab').length };
  });
}
async function closeAll(page) {
  for (var i = 0; i < 12; i++) { var n = await page.evaluate(function () { return document.querySelectorAll('#idmp-wintabs .idmp-wintab').length; }); if (!n) break;
    await act(page, function () { return page.evaluate(function () { var x = document.querySelector('#idmp-wintabs .idmp-wintab.active .x') || document.querySelector('#idmp-wintabs .idmp-wintab .x'); if (x) x.click(); }); }); }
}
// a throw-away reset between cases: windows closed, and any panel still on screen removed so the NEXT case starts clean (what was left is judged by claim ii, before this runs)
async function reset(page) { await closeAll(page); await page.evaluate(function () { ['idmp-find-ov', 'idmp-find-mask'].forEach(function (i) { var e = document.getElementById(i); if (e) e.remove(); }); }); }
function closeActive(page) { return act(page, function () { return page.evaluate(function () { var x = document.querySelector('#idmp-wintabs .idmp-wintab.active .x'); if (x) x.click(); }); }); }
function zoom(page, w, id) { return act(page, function () { return page.evaluate(function (w, id) { return window.IdmpHost.zoom(w, null, id); }, w, id); }); }
function clickOwnTab(page) { return act(page, function () { return page.evaluate(function () { var t = document.querySelector('#idmp-wintabs .idmp-wintab.active'); if (t) t.click(); }); }); }
var FIRST_OPEN = /^§UDP4-INITIAL|^§UDP3-FIND open|^§UDP4-AUTONEW|^§UDP4-ONLY-CURRENT/;

async function main() {
  var t00 = Date.now();
  say('§ZOOMREOPEN-LOAD tree=' + ROOT + ' mutant=' + (MUTANT || 'none') + ' only=' + (ONLY.join(',') || 'all') + ' stride=' + STRIDE + ' puppeteer=' + (PUP ? 'yes' : 'NO (the page judges nothing)'));
  if (!PUP) { ['i', 'ii', 'iii', 'iv'].forEach(function (c) { say('§ZOOMREOPEN-' + c + ' verdict=INCONCLUSIVE N=0 (no browser)'); }); return; }
  var done = {}; if (RESUME && OUT && fs.existsSync(OUT)) fs.readFileSync(OUT, 'utf8').split('\n').filter(Boolean).forEach(function (l) { var o = JSON.parse(l); done[o.c + ':' + o.w] = o.rec; });
  var srv = await serve(), browser = await PUP.launch({ headless: true, args: ['--no-sandbox', '--disable-gpu'], env: (function () { var e = Object.assign({}, E); delete e.DBUS_SESSION_BUS_ADDRESS; return e; })() });
  try {
    var ctx = await browser.createBrowserContext(), page = await newPage(ctx, srv.base);
    await waitLog(page, /^§IDEMPIERE boot db=/, 0, 180000); await login(page);
    // ── the denominators, from the dictionary (AD_Window header tab -> table -> first row; AD_Menu rows the role sees) ──
    var D = await page.evaluate(function () {
      var db = window.__idmpDb, out = { wins: [], menu: [] };
      function rows(sql) { var r = db.exec(sql); if (!r.length) return []; return r[0].values.map(function (v) { var o = {}; r[0].columns.forEach(function (c, i) { o[c.toLowerCase()] = v[i]; }); return o; }); }
      rows("SELECT w.AD_Window_ID AS w, w.Name AS name, w.WindowType AS wt, t.AD_Tab_ID AS tab, tb.TableName AS tn, COALESCE(t.IsHighVolume, tb.IsHighVolume) AS hv FROM AD_Window w JOIN AD_Tab t ON t.AD_Window_ID=w.AD_Window_ID AND t.TabLevel=0 AND t.SeqNo=(SELECT MIN(SeqNo) FROM AD_Tab t2 WHERE t2.AD_Window_ID=w.AD_Window_ID AND t2.TabLevel=0) JOIN AD_Table tb ON tb.AD_Table_ID=t.AD_Table_ID WHERE w.IsActive='Y' ORDER BY w.AD_Window_ID").forEach(function (x) {
        var cols; try { cols = rows('PRAGMA table_info(' + x.tn + ')').map(function (c) { return String(c.name).toLowerCase(); }); } catch (e) { cols = []; }
        if (!cols.length) { out.wins.push({ w: x.w, name: x.name, wt: x.wt, hv: x.hv, tn: x.tn, why: 'no-table' }); return; }
        var key = x.tn.toLowerCase() + '_id', r = null;
        try { r = rows('SELECT ' + key + ' AS k FROM ' + x.tn + (cols.indexOf('ad_client_id') >= 0 ? ' WHERE ad_client_id IN (0,11)' : '') + ' ORDER BY ' + key + ' LIMIT 1')[0]; } catch (e) { r = null; }
        out.wins.push({ w: x.w, name: x.name, wt: x.wt, hv: x.hv, tn: x.tn, rid: r ? r.k : null, why: r ? '' : 'no-row', procupd: cols.indexOf('processed') >= 0 && cols.indexOf('updated') >= 0 });
      });
      try { out.menu = rows("SELECT AD_Menu_ID AS m, AD_Window_ID AS w FROM AD_Menu WHERE Action='W' AND AD_Window_ID IS NOT NULL AND IsActive='Y'"); } catch (e) { out.menu = []; }
      return out;
    });
    var menuRow = {}; var menuIds = await page.evaluate(function () { return Array.prototype.map.call(document.querySelectorAll('#idmp-tree .idmp-row.leaf[data-menu-id]'), function (e) { return e.getAttribute('data-menu-id'); }); });
    var seen = {}; menuIds.forEach(function (m) { seen[m] = 1; }); D.menu.forEach(function (x) { if (seen[String(x.m)] && menuRow[x.w] == null) menuRow[x.w] = x.m; });
    // zoomable population: the role's zoom is accepted and lands on the row
    var Z = [], notRow = 0, refused = 0, noTbl = 0;
    D.wins.forEach(function (x) { if (x.why === 'no-table') noTbl++; else if (x.why === 'no-row') notRow++; });
    var cand = D.wins.filter(function (x) { return !x.why; }), DEN = E.ZOOMREOPEN_DENOM || '';   // ZOOMREOPEN_DENOM=file.json caches the zoomable list (the probe of every window is the slow part): delete it when the dictionary changes
    if (DEN && fs.existsSync(DEN)) { var cache = JSON.parse(fs.readFileSync(DEN, 'utf8')); Z = cache.Z; refused = cache.refused; cand = []; }
    for (var i = 0; i < cand.length; i++) {
      var x = cand[i]; await reset(page);
      var ls = await zoom(page, x.w, x.rid), okAcc = ls.some(function (l) { return /^§ZOOM window=\d+ .* landed=true/.test(l); });
      if (ls.some(function (l) { return /^§ZOOM refused/.test(l); })) refused++; else if (okAcc) Z.push(x);
    }
    await reset(page);
    if (DEN && !fs.existsSync(DEN)) fs.writeFileSync(DEN, JSON.stringify({ Z: Z, refused: refused }));
    say('§ZOOMREOPEN-DENOM dictionary-windows-with-a-header-tab=' + D.wins.length + ' no-table=' + noTbl + ' no-row=' + notRow + ' refused-by-role=' + refused + ' zoomable(landed on a row)=' + Z.length + ' menu-reachable-windows=' + Object.keys(menuRow).length + ' (' + Math.round((Date.now() - t00) / 1000) + ' s)');
    var ZS = Z.filter(function (_, k) { return k % STRIDE === 0; });
    // ═════ i  REACTIVATE ═════
    if (on('i')) {
      for (var a = 0; a < ZS.length; a++) {
        var w = ZS[a], nm = w.w + ':' + w.name, key = 'i:' + nm;
        if (done[key]) { var d = done[key]; tally('i', 'find', nm, d.find); tally('i', 'initial', nm, d.initial); tally('i', 'record', nm, d.record, d.info); continue; }
        try {
          await reset(page); await zoom(page, w.w, w.rid); var s0 = await state(page);
          var ls2 = await clickOwnTab(page), s1 = await state(page), first = ls2.filter(function (l) { return FIRST_OPEN.test(l); });
          var rec = { find: s1.find === 0 && s1.mask === 0, initial: first.length === 0, record: s1.status === s0.status && s1.rec === s0.rec, info: { before: [s0.status, s0.rec], after: [s1.status, s1.rec], find: s1.find, lines: first.slice(0, 2) } };
          tally('i', 'find', nm, rec.find, rec.info); tally('i', 'initial', nm, rec.initial, rec.info.lines); tally('i', 'record', nm, rec.record, rec.info); record('i', nm, rec);
        } catch (e) { tally('i', 'find', nm, false, 'threw: ' + e.message); say('  §ZOOMREOPEN-CRASH case=i window=' + nm + ' ' + e.message); }
      }
    }
    // ═════ ii  NO-OVERLAY ═════
    if (on('ii') && Z.length > 1) {
      for (var b = 0; b < Z.length; b += STRIDE) {
        var A = Z[b], B = Z[(b + 1) % Z.length], nm2 = A.w + ':' + A.name + '->' + B.w, key2 = 'ii:' + nm2;
        if (done[key2]) { var d2 = done[key2]; tally('ii', 'steps', nm2, d2.steps, d2.info); tally('ii', 'again', nm2, d2.again, d2.info); continue; }
        try {
          await reset(page); await zoom(page, A.w, A.rid); var sA = await state(page), cnt = [];
          await zoom(page, B.w, B.rid); cnt.push((await state(page)).find);
          await closeActive(page); cnt.push((await state(page)).find);   // B closed: the host falls back to A
          await closeActive(page); var sH = await state(page); cnt.push(sH.find + sH.mask);   // A closed: Home
          await zoom(page, A.w, A.rid); var sR = await state(page); cnt.push(sR.find + sR.mask);
          var rec2 = { steps: cnt.every(function (n) { return n === 0; }), again: sR.status === sA.status && sR.rec === sA.rec && sR.wins === 1, info: { panels: cnt, a: [sA.status, sA.rec], again: [sR.status, sR.rec, sR.wins] } };
          tally('ii', 'steps', nm2, rec2.steps, rec2.info); tally('ii', 'again', nm2, rec2.again, rec2.info); record('ii', nm2, rec2);
        } catch (e) { tally('ii', 'steps', nm2, false, 'threw: ' + e.message); say('  §ZOOMREOPEN-CRASH case=ii window=' + nm2 + ' ' + e.message); }
      }
    }
    // ═════ iii / iv  the MENU open ═════
    var H = [], TR = [];
    Object.keys(menuRow).forEach(function (wid) { var x = D.wins.filter(function (y) { return String(y.w) === wid; })[0]; if (!x || x.why === 'no-table') return; if (x.hv === 'Y') H.push(x); else if (x.wt === 'T') TR.push(x); });
    var openMenu = function (wid) { return act(page, function () { return page.evaluate(function (m) { var r = document.querySelector('#idmp-tree .idmp-row.leaf[data-menu-id="' + m + '"]'); if (r) r.click(); }, String(menuRow[wid])); }); };
    var iniLines = function (ls) { return ls.filter(function (l) { return /^§UDP4-INITIAL window=/.test(l); }); };
    // ═════ ii (owned)  a Find panel belongs to ITS window: hidden while another window is in front, back with its window, gone when it closes (AbstractADWindowContent :947-955) ═════
    if (on('ii') && Z.length) {
      for (var o = 0; o < H.length; o += STRIDE) {
        var wo = H[o], Bz = Z.filter(function (z) { return z.w !== wo.w; })[o % Math.max(1, Z.length - 1)], nm6 = wo.w + ':' + wo.name + '->' + (Bz ? Bz.w : '-'), key6 = 'ii:owned:' + nm6;
        if (!Bz) continue;
        if (done[key6.slice(3)]) { tally('ii', 'owned', nm6, done[key6.slice(3)].owned, done[key6.slice(3)].info); continue; }
        try {
          await reset(page); await openMenu(wo.w); var p0 = await state(page);   // the menu open raises its Find first (claim iii)
          await zoom(page, Bz.w, Bz.rid); var p1 = await state(page);              // another window in front: not over it
          await closeActive(page); var p2 = await state(page);                     // back to the first: its panel returns with it
          await closeActive(page); var p3 = await state(page);                     // closed: nothing left
          var rec6 = { owned: p0.find === 1 && p1.find + p1.mask === 0 && p2.find === 1 && p3.find + p3.mask === 0 && p3.wins === 0, info: { menuOpen: p0.find, otherInFront: p1.find + p1.mask, backWithWindow: p2.find, afterClose: p3.find + p3.mask, wins: p3.wins } };
          tally('ii', 'owned', nm6, rec6.owned, rec6.info); record('ii', key6.slice(3), rec6);
        } catch (e) { tally('ii', 'owned', nm6, false, 'threw: ' + e.message); say('  §ZOOMREOPEN-CRASH case=ii-owned window=' + nm6 + ' ' + e.message); }
      }
    }
    if (on('iii')) {
      for (var h = 0; h < H.length; h += STRIDE) {
        var wh = H[h], nm3 = wh.w + ':' + wh.name, key3 = 'iii:' + nm3;
        if (done[key3]) { var d3 = done[key3]; tally('iii', 'find-first', nm3, d3.first, d3.info); tally('iii', 'once', nm3, d3.once, d3.info); continue; }
        try {
          await reset(page); var lo = await openMenu(wh.w), so = await state(page), ini = iniLines(lo);
          var first3 = so.find === 1 && so.placement === 'initial' && ini.length === 1 && /findFirst=true/.test(ini[0] || '');
          var lok = await act(page, function () { return page.evaluate(function () { var b = document.querySelector('#idmp-find-ov [data-find-ok]'); if (b) b.click(); }); }), sk = await state(page);
          var lt = await clickOwnTab(page), st = await state(page), all = iniLines(lo.concat(lok, lt));
          var rec3 = { first: first3, once: sk.find === 0 && st.find === 0 && all.length === 1, info: { open: [so.find, so.placement, ini.length], afterOk: sk.find, afterTab: st.find, initialLines: all.length } };
          tally('iii', 'find-first', nm3, rec3.first, rec3.info); tally('iii', 'once', nm3, rec3.once, rec3.info); record('iii', nm3, rec3);
        } catch (e) { tally('iii', 'find-first', nm3, false, 'threw: ' + e.message); say('  §ZOOMREOPEN-CRASH case=iii window=' + nm3 + ' ' + e.message); }
      }
    }
    if (on('iv')) {
      for (var q = 0; q < TR.length; q += STRIDE) {
        var wt = TR[q], nm4 = wt.w + ':' + wt.name, key4 = 'iv:' + nm4;
        if (done[key4]) { var d4 = done[key4]; tally('iv', 'only-current', nm4, d4.only, d4.info); tally('iv', 'again', nm4, d4.again, d4.info); continue; }
        try {
          await reset(page); var lo4 = await openMenu(wt.w), s4 = await state(page), ini4 = iniLines(lo4), oc4 = lo4.filter(function (l) { return /^§UDP4-ONLY-CURRENT table=\S+ clause=/.test(l); });
          var lt4 = await clickOwnTab(page), oc5 = lt4.filter(function (l) { return /^§UDP4-ONLY-CURRENT table=\S+ clause=/.test(l); }), ini5 = iniLines(lt4);
          var rec4 = { only: ini4.length === 1 && /onlyCurrentRows=true/.test(ini4[0] || '') && s4.find === 0 && (!wt.procupd || oc4.length >= 1), again: ini5.length === 0 && (!wt.procupd || oc5.length >= 1),
            info: { initial: ini4.slice(0, 1), find: s4.find, onlyCurrentOpen: oc4.length, onlyCurrentTab: oc5.length, initialAgain: ini5.length } };
          tally('iv', 'only-current', nm4, rec4.only, rec4.info); tally('iv', 'again', nm4, rec4.again, rec4.info); record('iv', nm4, rec4);
        } catch (e) { tally('iv', 'only-current', nm4, false, 'threw: ' + e.message); say('  §ZOOMREOPEN-CRASH case=iv window=' + nm4 + ' ' + e.message); }
      }
    }
    var NS = ZS.length;
    var vs = {};
    if (on('i')) vs.i = verdict('i', 'zoom, click the window\'s own tab: no Find, no first-open lines, same record', NS, ['find', 'initial', 'record']);
    if (on('ii')) vs.ii = verdict('ii', 'zoom A, zoom B, close B, close A, zoom A: no Find panel at any step', Z.length > 1 ? Math.ceil(Z.length / STRIDE) : 0, ['steps', 'again', 'owned']);
    if (on('iii')) vs.iii = verdict('iii', 'MENU open of a high-volume window: Find first, once', Math.ceil(H.length / STRIDE), ['find-first', 'once']);
    if (on('iv')) vs.iv = verdict('iv', 'MENU open of a transaction window: only current rows, once', Math.ceil(TR.length / STRIDE), ['only-current', 'again']);
    say('§ZOOMREOPEN-TIME seconds=' + Math.round((Date.now() - t00) / 1000) + ' windows(i,ii)=' + NS + ' menu-high-volume=' + H.length + ' menu-transaction=' + TR.length + (page.__errs.length ? ' pageerrors=' + page.__errs.length : ''));
    if (ACTIVE) say('§ZOOMREOPEN-MUTANT ' + MUTANT + ' applied=' + (APPLIED === 1 ? 'yes' : 'NOT-APPLIED') + ' kills=' + ACTIVE.kills);
  } finally { await browser.close(); srv.srv.close(); }
}

if (E.ZOOMREOPEN_MUTANTS === '1' && !MUTANT) {
  // parent: the sweep (unless ZOOMREOPEN_SKIP_MAIN=1), then every mutant in a child run on a sample of windows
  (async function () {
    if (E.ZOOMREOPEN_SKIP_MAIN !== '1') { var r0 = cp.spawnSync(process.execPath, [__filename], { env: Object.assign({}, E, { ZOOMREOPEN_MUTANTS: '' }), encoding: 'utf8', maxBuffer: 1 << 28 }); process.stdout.write(r0.stdout || ''); }
    var killed = 0;
    for (var m = 0; m < MUT.length; m++) {
      var r = cp.spawnSync(process.execPath, [__filename], { env: Object.assign({}, E, { ZOOMREOPEN_MUTANT: MUT[m].name, ZOOMREOPEN_MUTANTS: '', ZOOMREOPEN_STRIDE: E.ZOOMREOPEN_MUT_STRIDE || '12', ZOOMREOPEN_ONLY: MUT[m].kills }), encoding: 'utf8', maxBuffer: 1 << 28 }), out = r.stdout || '';
      var lines = out.split('\n').filter(function (l) { return /^§ZOOMREOPEN-(i|ii|iii|iv) verdict=|^§ZOOMREOPEN-MUTANT/.test(l); });
      var crash = /§ZOOMREOPEN-CRASH/.test(out), applied = /applied=yes/.test(out), kills = MUT[m].kills.split(','), failed = kills.some(function (k) { return new RegExp('^§ZOOMREOPEN-' + k + ' verdict=FAIL', 'm').test(out); });
      var ok = applied && failed && !crash; if (ok) killed++;
      say('§ZOOMREOPEN-MUTANT-RESULT ' + MUT[m].name + ' ' + (!applied ? 'NOT-APPLIED' : crash ? 'CRASHED (not a kill)' : failed ? 'KILLED' : 'SURVIVED') + ' | ' + lines.join(' | ').slice(0, 600));
    }
    say('§ZOOMREOPEN-MUTANTS killed=' + killed + '/' + MUT.length);
  })();
} else {
  main().then(function () { process.exit(0); }, function (e) { say('§ZOOMREOPEN-CRASH ' + (e && e.stack || e)); process.exit(1); });
}
