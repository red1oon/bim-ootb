#!/usr/bin/env node
// ⚠ DO NOT REMOVE - corpus_xls_page.js: the /xls PAGE's own edit path run through the PUBLIC corpus (bim-compiler prompts/XLS_LOCAL_EDITOR.md §X6.3: "made fixtures passed while real files broke"). READ the §XLSC lines. COUNTS ONLY on stdout: no file name, path or content.
// Usage: node xls/tests/corpus_xls_page.js <corpus folder (corpus_xlsx_fetch.js; an EMPTY folder OUTSIDE the repo)>. Real headless Chromium on the page served from this tree; the file is handed to the page's own open path, edited through the page's own edit path
//   (a number in a new last row, an existing numeric cell +1 with its dependents, a text and a formula in the new row), then undone and redone. Oracles: python zipfile (raw entries) + openpyxl (cells, hidden history sheet), erp/sheet_history.js (the chain), the page's console (§ lines, page errors).
// NEVER pass a folder of your own files. Env: PUPPETEER, XLP_PYTHON, XLSC_LIMIT (files, default all).
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), http = require('http'), cp = require('child_process'), crypto = require('crypto');
var ROOT = path.join(__dirname, '..', '..'), H = require('./xls_harness.js'), SHX = require(path.join(ROOT, 'erp/sheet_history.js')), XP = require('../xlsx_patch.js');
var DIR = process.argv[2]; if (!DIR) { console.error('usage: corpus_xls_page.js <folder>'); process.exit(2); }
var PY = H.python(), PUP = null; try { PUP = require(process.env.PUPPETEER || path.join(os.homedir(), 'bim-compiler/node_modules/puppeteer')); } catch (e) { /* below */ }
if (!PUP || !PY) { console.log('§XLSC-VERDICT INCONCLUSIVE ' + (!PUP ? 'no puppeteer' : 'no python with openpyxl')); process.exit(2); }
function dbg(i, what, x) { if (process.env.XLSC_DEBUG) console.log('  §XLSC-DEBUG file=' + i + ' ' + what + ' ' + JSON.stringify(x).slice(0, 300)); }
var TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'xlsc_')), EMPTY = fs.mkdtempSync(path.join(os.tmpdir(), 'xlsc_e_'));
var MIME = { '.html': 'text/html', '.js': 'text/javascript' };
var srv = http.createServer(function (q, r) { var u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; fs.readFile(path.join(ROOT, u), function (e, b) { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(u)] || 'application/octet-stream' }); r.end(b); }); });
function sha(b) { return crypto.createHash('sha256').update(b).digest('hex'); }
var ALLOWED = ['[Content_Types].xml', 'xl/_rels/workbook.xml.rels', 'xl/workbook.xml', 'xl/calcChain.xml', 'xl/sharedStrings.xml'];
(async function () {
  var files = fs.readdirSync(DIR).filter(function (x) { return /\.(xlsx|xlsm|xlsb|xls)$/i.test(x); }).sort(function (a, b) { return parseInt(a) - parseInt(b); }), lim = Number(process.env.XLSC_LIMIT || files.length); files = files.slice(0, lim);
  await new Promise(function (r) { srv.listen(0, r); }); var base = 'http://localhost:' + srv.address().port + '/xls/', env = Object.assign({}, process.env); delete env.DBUS_SESSION_BUS_ADDRESS;
  var br = await PUP.launch({ headless: true, args: ['--no-sandbox', '--disable-gpu'], env: env }), pg = await br.newPage(), errs = 0, logs = [];
  await pg.setBypassServiceWorker(true); pg.on('console', function (m) { logs.push(m.text()); }); pg.on('pageerror', function (e) { errs++; logs.push('PAGEERROR ' + e.message); }); await pg.goto(base, { waitUntil: 'load' });
  var C = { files: files.length, opened: 0, refused: {}, editRefused: {}, edited: 0, partsOk: 0, partsViolations: 0, oraclesAgree: 0, oraclesDisagree: 0, oracleUnreadable: 0, undoOk: 0, undoBad: 0, histOk: 0, histBad: 0, cleanOk: 0, cleanBad: 0, crashes: 0, withDependents: 0, withStale: 0, newPartsOnly: 0, ms: [], msPerMB: [] };
  for (var i = 0; i < files.length; i++) {
    var bytes = fs.readFileSync(path.join(DIR, files[i])), sh0 = sha(bytes);
    try {
      logs.length = 0; var r = await pg.evaluate(async function (b64) { var bin = atob(b64), u = new Uint8Array(bin.length); for (var k = 0; k < bin.length; k++) u[k] = bin.charCodeAt(k); return JSON.stringify(await XLS.open(u, 'x.xlsx')); }, bytes.toString('base64')); r = JSON.parse(r);
      if (!r.ok) { C.refused[r.reason] = (C.refused[r.reason] || 0) + 1; continue; }
      C.opened++;
      // the plan: the page's own edit path on the first sheet it shows
      var plan = await pg.evaluate(function () { var v = XLS.state.view, b = v.bounds(), last = v.maxRow, num = null; v.each(1, 1, Math.min(v.maxRow, 2000), 200, function (x, r, c) { if (!num && x.f === null && x.t === 'n' && typeof x.v === 'number' && !XLS.state.book.isDate(x.s)) num = { r: r, c: c, v: x.v }; }); return { sheet: v.name, last: last, num: num, cols: b.cols, part: v.part }; });
      if (plan.last >= 1047000) { C.editRefused['no-room-new-row'] = (C.editRefused['no-room-new-row'] || 0) + 1; continue; }
      var R = plan.last + 1, want = {}, steps = [['A' + R, '123.5'], ['B' + R, 'xls page'], ['C' + R, '=A' + R + '*2']]; want[plan.sheet + '!A' + R] = 123.5; want[plan.sheet + '!B' + R] = 'xls page'; want[plan.sheet + '!C' + R] = 247;
      if (plan.num) { var col = ''; var n = plan.num.c; while (n > 0) { var m = (n - 1) % 26; col = String.fromCharCode(65 + m) + col; n = (n - m - 1) / 26; } steps.unshift([col + plan.num.r, String(plan.num.v + 1)]); want[plan.sheet + '!' + col + plan.num.r] = plan.num.v + 1; }
      var refusedEdit = null, t0 = Date.now(), dep = 0, stale = 0;
      for (var s = 0; s < steps.length && !refusedEdit; s++) { var er = await pg.evaluate(function (sheet, cell, text) { return XLS.edit(sheet, cell, text, 'corpus').then(function (x) { return JSON.stringify(x); }); }, plan.sheet, steps[s][0], steps[s][1]); er = JSON.parse(er); if (!er.ok) refusedEdit = er.reason || 'error'; else { dep += er.updates || 0; stale += er.stale || 0; } }
      if (refusedEdit) { C.editRefused[refusedEdit] = (C.editRefused[refusedEdit] || 0) + 1; continue; }
      var ms = Date.now() - t0; C.edited++; if (dep) C.withDependents++; if (stale) C.withStale++;
      var out = Buffer.from(await pg.evaluate(function () { var b = XLS.bytes(), s = ''; for (var k = 0; k < b.length; k += 8192) s += String.fromCharCode.apply(null, b.subarray(k, k + 8192)); return btoa(s); }), 'base64');
      var fo = path.join(TMP, 'o.xlsx'), fe = path.join(TMP, 'e.xlsx'), fw = path.join(TMP, 'w.json'); fs.writeFileSync(fo, bytes); fs.writeFileSync(fe, out); fs.writeFileSync(fw, JSON.stringify(want));
      var o = cp.spawnSync(PY, ['-I', path.join(__dirname, 'xlsx_page_oracle.py'), fo, fe, fw], { cwd: EMPTY, encoding: 'utf8', maxBuffer: 1 << 28, timeout: 120000 }); var res = null; try { res = JSON.parse(o.stdout); } catch (e) { /* below */ }
      if (!res) { C.crashes++; dbg(i, 'oracle-no-json', String(o.stderr).slice(-200)); continue; }
      var changed = res.modified.concat(res.added).concat(res.deleted), sheetPartOk = function (n) { return n === plan.part || (res.added.indexOf(n) >= 0 && /sheet/i.test(n)); }, bad = changed.filter(function (n) { return ALLOWED.indexOf(n) < 0 && !sheetPartOk(n); });
      var sheetsChanged = res.modified.filter(function (n) { return n === plan.part; });   // the edited sheet and its dependents' sheets only (the page edits no other sheet): at most the sheets of the workbook that mention the edited one - here one
      if (bad.length || res.testzip !== null || sheetsChanged.length > 1 || res.deleted.some(function (n) { return n !== 'xl/calcChain.xml'; })) { C.partsViolations++; dbg(i, 'parts', { bad: bad, tz: res.testzip, sheetsChanged: sheetsChanged, deleted: res.deleted }); } else C.partsOk++;
      if (!res.opened) { if (res.origOpened === false) C.oracleUnreadable++; else { C.oraclesDisagree++; dbg(i, 'openpyxl-cannot-read-edited-only', res.error); } } else { var agree = Object.keys(want).every(function (k) { var g = res.got[k]; return typeof want[k] === 'number' ? typeof g === 'number' && Math.abs(g - want[k]) < 1e-9 : g === want[k]; }); if (agree) C.oraclesAgree++; else { C.oraclesDisagree++; dbg(i, 'cells', { want: want, got: res.got }); } }
      var ok = res.hist.present && res.hist.state === 'veryHidden' && res.hist.lines.length >= steps.length && (await SHX.verify(res.hist.lines)).ok; if (ok) C.histOk++; else { C.histBad++; dbg(i, 'history', { present: res.hist.present, state: res.hist.state, n: res.hist.lines.length, steps: steps.length }); }
      // undo to the original (sha256), redo, clean copy
      var u = await pg.evaluate(async function (n) { for (var k = 0; k < n; k++) await XLS.undo(); var b = XLS.bytes(), d = await crypto.subtle.digest('SHA-256', b); return Array.prototype.map.call(new Uint8Array(d), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }, steps.length);
      if (u === sh0) C.undoOk++; else C.undoBad++;
      var cl = await pg.evaluate(async function (n) { for (var k = 0; k < n; k++) await XLS.redo(); var r = XLS.clean(); return { ok: r.ok, len: r.bytes ? r.bytes.length : 0, hist: r.notes && r.notes.indexOf('history-sheet-removed') >= 0 }; }, steps.length);
      if (cl.ok && cl.hist) C.cleanOk++; else C.cleanBad++;
      C.ms.push(ms); var mb = (plan.last ? (bytes.length / 1048576) : 0); if (mb > 0.05) C.msPerMB.push(ms / mb);
    } catch (e) { C.crashes++; logs.push('CRASH ' + String(e && e.message || e).slice(0, 120)); dbg(i, 'crash', String(e && e.stack || e).slice(0, 300)); }
  }
  var pe = errs + logs.filter(function (l) { return /§XLS-ERROR/.test(l); }).length; function q(a, p) { a = a.slice().sort(function (x, y) { return x - y; }); return a.length ? a[Math.min(a.length - 1, Math.floor(a.length * p))] : null; }
  console.log('§XLSC-COUNTS files=' + C.files + ' opened=' + C.opened + ' refusedAtOpen=' + JSON.stringify(C.refused) + ' editRefused=' + JSON.stringify(C.editRefused) + ' editedOK=' + C.edited);
  console.log('§XLSC-PARTS untouchedPartsByteIdenticalAndOnlyNamedPartsChanged=' + C.partsOk + ' violations=' + C.partsViolations);
  console.log('§XLSC-ORACLES openpyxlReadsTheEdits=' + C.oraclesAgree + ' disagree=' + C.oraclesDisagree + ' unreadableByOpenpyxl=' + C.oracleUnreadable + ' historyVerifiesAndVeryHidden=' + C.histOk + ' historyBad=' + C.histBad + ' undoSha256Equal=' + C.undoOk + ' undoBad=' + C.undoBad + ' cleanCopyHasNoHistory=' + C.cleanOk + ' cleanBad=' + C.cleanBad);
  console.log('§XLSC-RECALC editsThatRefreshedDependents=' + C.withDependents + ' editsThatMarkedStale=' + C.withStale + ' editMsP50=' + q(C.ms, 0.5) + ' editMsP95=' + q(C.ms, 0.95) + ' pageErrors=' + pe + ' crashes=' + C.crashes);
  var bad = C.partsViolations || C.oraclesDisagree || C.undoBad || C.histBad || C.cleanBad || C.crashes || pe;
  console.log('§XLSC-VERDICT ' + (!C.edited ? 'INCONCLUSIVE nothing edited' : bad ? 'FAIL' : 'PASS') + ' opened=' + C.opened + ' edited=' + C.edited + ' violations=' + (C.partsViolations + C.oraclesDisagree + C.undoBad + C.histBad + C.cleanBad) + ' pageErrors=' + pe + ' crashes=' + C.crashes);
  await br.close(); srv.close(); process.exit(!C.edited ? 2 : bad ? 1 : 0);
})().catch(function (e) { console.log('§XLSC-ERROR ' + (e && e.stack || e)); process.exit(1); });
