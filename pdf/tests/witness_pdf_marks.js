#!/usr/bin/env node
// ⚠ DO NOT REMOVE - W-PDF-MARKS (bim-compiler prompts/SHEET_FRONT_DOOR.md §34.2, slice A). READ THE LOG after every run; every verdict is a §PDFMARKS line, the exit code is not evidence.
// Copyright (c) 2025-2026 Redhuan D. Oon  SPDX-License-Identifier: MIT
// THE ISSUE THIS PROVES OR DISPROVES: the PDF page can hand back a file that, dragged onto the ERP, opens as its document. That needs a person to say once which printed text is the partner, the date, the number and the
//   lines (presses on the page and in the grid), the marks to travel INSIDE the saved PDF and .xlsx, and the file to be judged ready ONLY when the figures add up by the engine's own checks. The end of the chain is
//   not "the panel shows" but "the .xlsx the page downloaded is read by the ERP's EXISTING workbook readers and files the same invoice as the hand-made oracle workbook". Real page, real clicks, real downloads, headless
//   Chromium, CPU only; every check is a number or a log line, never a picture.
//   M1 ROLES      the role list = the dictionary's (I_Invoice columns the engine stages, the two invoice document types by their dictionary names); a doctored copy makes the comparison FAIL (red control)  -> a role list that drifts from the engine
//   M2 PDF        marks made by presses on the sample invoice; verdict line; Download PDF -> the file on disk carries them (pdfdetach), reopened they are there, the history verifies and matches the page, pdftotext reads the page as
//                 before, ghostscript opens it; an edit that moves a figure re-judges (and Undo re-judges back)                                       -> marks that never reach the file, or a history that no longer matches
//   M3 XLSX       Download .xlsx -> the EXISTING readers (xlsx_host + host_shim's _door_tags) -> SheetDoor.check passes with the same checks as the hand-made oracle workbook (sample_invoice.js), and SheetDoor.file into two fresh
//                 books gives the SAME invoice fingerprint (header, lines, document type, date); the marks are the hidden sheet; the sheet names the Report sheet -> a workbook the ERP would read differently
//   M4 WRONG      the total pressed on a text, a date that does not fit its format, lines that do not add up -> each said in words, not called ready, and the file saved then says so (and the node re-judge of the SAVED marks agrees)
//   M5 LAZY       nothing of the panel (door_roles.js, door_marks.js, ../erp/sheet_door.js, door_marks_panel.js) is requested before first use; after it, exactly those, bytes in a §PDFMARKS-LOAD line
//   M6 UNMARKED   an unmarked Download PDF / .xlsx are byte-identical to the page BEFORE this change (git commit BASE), clock frozen, instrument proven repeatable first; opening the panel and pressing nothing changes nothing
//   MUTANTS       (PDFMARKS_MUTANTS=0 skips) a COPY is served / required with one line changed; a CHILD run must print FAIL for the named case; a crash is not a kill: marks not embedded -> M2; the verdict says ready on a wrong
//                 total -> M4; the date format ignored -> M3 + M4; the role list drifted -> M1
//   LIVE (§35, SHEET_FRONT_DOOR.md): PDFMARKS_URL=<site url, e.g. https://red1oon.github.io/bim-ootb/pdf/> judges THAT page (a real browser on the site, the same presses and downloads) with the same M1-M5 claims. What needs this
//                 machine's server or git cannot be judged on a site and is printed "not judged live": M6 (byte-identity to the commit BASE) and the mutants; the verdict is then PASS-PARTIAL, never PASS. The page's own
//                 request events cannot see what its service worker fetches, so live the request claims read the page's RESOURCE TIMING through an observer installed before any page script runs (a count it cannot take is
//                 INCONCLUSIVE). A URL that does not open the PDF page: "could not open the page", exit 2, no PASS. The node-side readers (M3's ERP engine) are this tree's, applied to the file the LIVE page handed back.
// INCONCLUSIVE (never PASS) when nothing was judged. Command: env -u DBUS_SESSION_BUS_ADDRESS node pdf/tests/witness_pdf_marks.js      (live: PDFMARKS_URL=<site url> node ...)
'use strict';
var fs = require('fs'), path = require('path'), http = require('http'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
if (!global.window) global.window = {};
if (!global.crypto || !global.crypto.subtle) global.crypto = crypto.webcrypto;
var ROOT = path.join(__dirname, '..', '..'), PDFD = path.join(ROOT, 'pdf'), ERP = path.join(ROOT, 'erp'), MUTANT = process.env.PDFMARKS_MUTANT || '', CASES = (process.env.PDFMARKS_CASES || 'M1,M2,M3,M4,M5,M6').split(',');
var LIVE = process.env.PDFMARKS_URL ? String(process.env.PDFMARKS_URL).replace(/#.*$/, '').replace(/\?.*$/, '').replace(/\/index\.html$/, '').replace(/\/+$/, '').replace(/\/pdf$/, '') : '', INCONC = [];   // LIVE: the site root the pdf/ page lives under; INCONC: claims no instrument could judge (they turn PASS into PASS-PARTIAL)
var BASE = process.env.PDFMARKS_BASE || '17933c2e437c';   // the commit this change started from: M6 serves the page as it was there
if (!process.env.SQLJS) process.env.SQLJS = path.join(ROOT, 'tests/node_modules/sql.js');
var puppeteer; try { puppeteer = require('puppeteer'); } catch (e) { try { puppeteer = require(path.join(process.env.HOME, 'bim-compiler', 'node_modules', 'puppeteer')); } catch (e2) { puppeteer = null; } }
var say = function (s) { process.stdout.write(s + '\n'); }, sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); }, J = JSON.stringify; console.log = function () {}; console.warn = function () {};
var TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'pdfmarks_')), RES = {}, ALL = { judged: 0, failed: 0 };
function check(cs, key, rule, ok, info) { var c = RES[cs] = RES[cs] || { judged: 0, failed: 0 }; c.judged++; ALL.judged++; if (!ok) { c.failed++; ALL.failed++; } say('  §PDFMARKS-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + J(info).slice(0, 600))); }
function note(s) { say('  §PDFMARKS-NOTE ' + s); }
function verdict(cs) { var c = RES[cs] || { judged: 0, failed: 0 }; var v = !c.judged ? 'INCONCLUSIVE' : c.failed ? 'FAIL' : INCONC.some(function (k) { return k.indexOf(cs + '.') === 0; }) ? 'PASS-PARTIAL' : 'PASS'; say('§PDFMARKS-' + cs + ' verdict=' + v + ' judged=' + c.judged + ' failed=' + c.failed + (MUTANT ? ' mutant=' + MUTANT : '')); return v; }
function canon(x) { return J(x, function (k, v) { return v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce(function (o, k2) { o[k2] = v[k2]; return o; }, {}) : v; }); }
function sha(b) { return crypto.createHash('sha256').update(b).digest('hex'); }
var have = function (c, a) { return !cp.spawnSync(c, a || ['-v'], { encoding: 'utf8' }).error; }, HAVE = { text: have('pdftotext'), detach: have('pdfdetach'), gs: have('gs', ['--version']), git: have('git', ['--version']) };

var pdfjs = require(path.join(ROOT, 'modeller/lib/pdfjs/pdf.min.js')); pdfjs.GlobalWorkerOptions.workerSrc = path.join(ROOT, 'modeller/lib/pdfjs/pdf.worker.min.js');
// the shipped engine, or (a mutant) one changed line of a copy of it
function mutated(rel, from, to) { var src = fs.readFileSync(path.join(ROOT, rel), 'utf8'); if (src.split(from).length !== 2) { say('§PDFMARKS-MUTANT-NOT-APPLIED ' + MUTANT + ' (' + rel + ' text not found exactly once)'); process.exit(4); } var out = path.join(TMP, 'mut', rel); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, src.replace(from, to)); if (rel === 'pdf/door_marks.js') ['door_roles.js', 'report_reader.js'].forEach(function (f) { fs.copyFileSync(path.join(PDFD, f), path.join(path.dirname(out), f)); }); return out; }
var MUT = {
  noembed: { rel: 'pdf/index.html', from: 'if (mk.ok) { out = mk.bytes; stat(', to: 'if (false) { out = mk.bytes; stat(' },
  readyonwrong: { rel: 'pdf/door_marks.js', from: 'var ready = !missing.length && !problems.length && !!chk && !!chk.ok,', to: 'var ready = !missing.length && !!chk,' },
  dateignored: { rel: 'erp/sheet_door.js', from: 'var isoDate = null, dfmt = tpl.formats && tpl.formats.date;', to: 'var isoDate = null, dfmt = null;' },
  rolesdrift: { rel: 'pdf/door_roles.js', from: '{"role":"qty","label":"Quantity"', to: '{"role":"qtx","label":"Quantity"' }
}, MUTP = MUTANT ? mutated(MUT[MUTANT].rel, MUT[MUTANT].from, MUT[MUTANT].to) : null, SERVED = {};
if (MUTANT) SERVED[MUT[MUTANT].rel] = MUTP;
var P = function (rel) { return SERVED[rel] || path.join(ROOT, rel); };
var PO = require(path.join(PDFD, 'pdf_open.js')), RR = require(path.join(PDFD, 'report_reader.js')), PW = require(path.join(PDFD, 'pdf_write.js')), PH = require(path.join(PDFD, 'pdf_history.js')), H = require(path.join(ERP, 'sheet_history.js')), K = require(path.join(ERP, 'ws_kernel.js')),
  XLSX = require(path.join(ERP, 'xlsx.mini.min.js')), SA = require(path.join(ERP, 'sheet_addin/host_shim.js')), SAX = require(path.join(ERP, 'sheet_addin/xlsx_host.js')), SAE = require(path.join(ERP, 'sheet_addin/excel_host.js')), SI = require(path.join(ERP, 'sheet_addin/sample_invoice.js')),
  SD = require(P('erp/sheet_door.js')), DM = require(path.join(PDFD, 'door_marks.js')), FX = require(path.join(PDFD, 'tests/marks_fixture.js')), MK = require(path.join(PDFD, 'corpus/make_sample_invoice.js'));
if (MUTANT === 'readyonwrong') { var DMm = require(P('pdf/door_marks.js')); DM = DMm; }   // the engine side of a mutant is required from its copy (the page is served from it)
var EXPECT_TPL = { kind: 'invoice', sheet: 'Report', fixed: { issotrx: 'Y', doctypename: 'AR Invoice' }, header: { partner: 'B3', date: 'B5', docno: 'B4', subtotal: 'E11', grandtotal: 'E12' }, lines: { from: 8, to: 9, cols: { product: 'A', description: 'B', qty: 'C', price: 'D', amount: 'E' } }, formats: { date: 'dd/MM/yyyy' } };
var AT = { sample: path.join(PDFD, 'corpus/sample_invoice.pdf'), tb: path.join(PDFD, 'corpus/trial_balance_th.pdf') };

// ── a server for the tree (a mutant's one changed file is served from its copy) ──
var MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.pdf': 'application/pdf', '.wasm': 'application/wasm', '.png': 'image/png' };
function serve(root, hits) {
  if (LIVE && root === ROOT) return Promise.resolve({ srv: { close: function () { /* a live site: nothing to stop */ } }, base: LIVE });   // §35: the page is the site's; there is no server log (hits stays empty - the timing instrument stands in)
  return new Promise(function (res) {
    var srv = http.createServer(function (q, s) {
      var rel = decodeURIComponent(q.url.split('?')[0]).replace(/^\//, ''), p = path.join(root, rel); if (root === ROOT && SERVED[rel]) p = SERVED[rel]; if (p.indexOf(root) !== 0 && p.indexOf(TMP) !== 0) { s.writeHead(403); return s.end(); }
      if (/\/$/.test(p)) p += 'index.html'; fs.readFile(p, function (e, b) { if (e) { s.writeHead(404); return s.end(); } if (hits) hits.push(rel); s.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(b); });
    });
    srv.listen(0, '127.0.0.1', function () { res({ srv: srv, base: 'http://127.0.0.1:' + srv.address().port }); });
  });
}
// ── one page in a browser, with the helpers every phase uses ──
async function openPage(br, base, o) {
  o = o || {}; var pg = await br.newPage(), T = { pg: pg, logs: [], errs: [], reqs: [] }; await pg.setViewport({ width: 1500, height: 950 });
  if (o.freeze) await pg.evaluateOnNewDocument(function () { var D = Date, fixed = 1764374400000; function F() { var a = arguments; if (!(this instanceof F)) return new D(fixed).toString(); return a.length ? new (Function.prototype.bind.apply(D, [null].concat([].slice.call(a))))() : new D(fixed); } F.prototype = D.prototype; F.now = function () { return fixed; }; F.parse = D.parse; F.UTC = D.UTC; window.Date = F; });
  // §35: the page's request events do not list what its service worker fetches, and its resource-timing buffer (250 entries) can fill: an observer installed before any page script runs keeps every entry
  await pg.evaluateOnNewDocument(function () { try { window.__rtAll = []; new PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { window.__rtAll.push(e.name); }); }).observe({ type: 'resource', buffered: true }); performance.setResourceTimingBufferSize(100000); } catch (e) { window.__rtErr = String(e); } });
  T.timing = function () { return pg.evaluate(function () { return (window.__rtAll || []).slice(); }); };
  pg.on('console', function (m) { T.logs.push(m.text()); }); pg.on('pageerror', function (e) { T.errs.push(String(e).slice(0, 240)); }); pg.on('request', function (r) { T.reqs.push(r.url().replace(base + '/', '')); });
  T.cdp = await pg.target().createCDPSession();
  T.dl = async function (name) { var d = path.join(TMP, name); fs.mkdirSync(d, { recursive: true }); await T.cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: d }).catch(function () {}); return d; };
  T.wait = async function (re, from, ms) { for (var t = 0; t < (ms || 20000); t += 100) { var l = T.logs.slice(from).filter(function (x) { return re.test(x); })[0]; if (l) return l; await sleep(100); } return null; };
  T.since = function (re, from) { return T.logs.slice(from).filter(function (x) { return re.test(x); }); };
  T.saved = async function (dir, name) { var f = path.join(dir, name); for (var w = 0; w < 100 && !fs.existsSync(f); w++) await sleep(100); await sleep(200); return fs.existsSync(f) ? f : null; };
  T.goto = async function () { var rs = await pg.goto(base + '/pdf/index.html', { waitUntil: 'load' }); T.status = rs && rs.status(); return T.wait(/^§PDFED-BOOT/, 0, LIVE ? 20000 : 10000); };
  T.pick = async function (file) { var n = T.logs.length, r = await Promise.all([pg.waitForFileChooser(), pg.click('#b-open')]); await r[0].accept([file]); await T.wait(/^§PDFED-OPEN ok=true/, n, 20000); await T.wait(/^§PDFHIST-STATE/, n, 8000); await sleep(300); return n; };
  T.ui = function () {
    return pg.evaluate(function () {
      var S = window.PdfPage.state, mk = document.getElementById('mk'), v = document.getElementById('mk-verdict'), vals = {}; Array.prototype.forEach.call(document.querySelectorAll('#mk .mk-v[data-role]'), function (x) { vals[x.dataset.role] = x.dataset.value || ''; });
      return { stat: document.getElementById('stat').textContent, panel: !!mk && !mk.hidden, vals: vals, say: v ? v.textContent : null, cls: v ? v.className : null, vkind: v ? v.dataset.verdict : null, note: document.getElementById('mk-note') ? document.getElementById('mk-note').textContent : null, dateread: document.getElementById('mk-dateread') ? document.getElementById('mk-dateread').textContent : null,
        entries: S.lines.length, lines: S.lines.slice(), marks: S.marks ? S.marks.tpl : null, pdfBtn: !document.getElementById('b-pdf').disabled, markBtn: !document.getElementById('b-mark').disabled, hist: document.getElementById('hist-say').textContent, mainClass: document.getElementById('main').className };
    });
  };
  T.b64 = function (prop) { return pg.evaluate(function (p) { var u = window.PdfPage.state[p]; if (!u) return null; var s = ''; for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); }, prop); };
  return T;
}
async function openFile(bytes) { var d = await PO.open(pdfjs, bytes); return d; }
function detach(file) { var l = cp.spawnSync('pdfdetach', ['-list', file], { encoding: 'utf8' }), names = (l.stdout || '').split('\n').map(function (x) { return (/^\s*\d+:\s+(.*)$/.exec(x) || [])[1]; }).filter(Boolean), texts = {}; names.forEach(function (n, i) { var o = file + '.' + i + '.att'; cp.spawnSync('pdfdetach', ['-save', String(i + 1), '-o', o, file]); texts[n] = fs.existsSync(o) ? fs.readFileSync(o, 'utf8') : null; }); return { names: names, texts: texts }; }
function ptext(file) { return cp.spawnSync('pdftotext', ['-raw', file, '-'], { encoding: 'utf8' }).stdout; }
function gsOk(file) { var r = cp.spawnSync('gs', ['-q', '-dNOPAUSE', '-dBATCH', '-sDEVICE=nullpage', file], { encoding: 'utf8' }); return { code: r.status, err: String(r.stderr || '').slice(0, 200) }; }
async function judgeFile(bytes) { var d = await openFile(bytes), raw = d.attachments[PO.MARKS], tpl = raw ? DM.parse(raw) : null, R = RR.read(d.items, { page: 1 }); return { d: d, tpl: tpl, R: R, J: tpl ? DM.judge(SD, tpl, R) : null, raw: raw ? new TextDecoder().decode(raw) : null }; }

// ═══ M1 ROLES ═══
async function phaseM1() {
  var G = require(path.join(ROOT, 'scripts/gen_door_roles.js')), gen = await G.generate(), shipped = fs.readFileSync(P('pdf/door_roles.js'), 'utf8'), text = G.render(gen);
  check('M1', 'generated-equals-shipped', 'pdf/door_roles.js is exactly what scripts/gen_door_roles.js writes from erp/ad_seed.db and the engine (drift -> FAIL)', text === shipped, { genBytes: text.length, shippedBytes: shipped.length });
  var R = require(P('pdf/door_roles.js')), eng = SD.STAGED, cols = function (a) { return a.map(function (x) { return x.column.toLowerCase(); }).sort(); }, want = function (o) { return Object.keys(o).map(function (k) { return o[k]; }).sort(); };
  check('M1', 'header-columns', 'the header roles are exactly the I_Invoice columns the engine stages (partner, date, number and the ten for a new partner): ' + want(eng.header).length, J(cols(R.header)) === J(want(eng.header)), { roles: cols(R.header), engine: want(eng.header) });
  check('M1', 'line-columns', 'the line roles are exactly the I_Invoice columns the engine stages for a line (' + want(eng.lines).join(', ') + ')', J(cols(R.lines)) === J(want(eng.lines)), { roles: cols(R.lines), engine: want(eng.lines) });
  check('M1', 'checked-cells', 'the cells the engine only CHECKS (subtotal, grand total, amount) are roles too, as the engine names them', J(R.checks.map(function (c) { return c.role; }).sort()) === J(eng.checked.header.concat(eng.checked.lines).sort()), { roles: R.checks.map(function (c) { return c.role; }) });
  // an independent look at the dictionary (the witness's own query, not the generator's)
  var SQL = await require(path.join(ROOT, 'modeller/lib/sql-wasm.js'))({ wasmBinary: fs.readFileSync(path.join(ROOT, 'modeller/lib/sql-wasm.wasm')) }), db = new SQL.Database(new Uint8Array(fs.readFileSync(path.join(ERP, 'ad_seed.db'))));
  var q = function (sql) { var st = db.prepare(sql), o = []; while (st.step()) o.push(st.getAsObject()); st.free(); return o; };
  var iinv = q("SELECT lower(c.ColumnName) AS c, c.Name AS n FROM AD_Column c JOIN AD_Table t ON t.AD_Table_ID=c.AD_Table_ID WHERE lower(t.TableName)='i_invoice'"), have = {}; iinv.forEach(function (r) { have[r.c] = r.n; });
  var allRoles = R.header.concat(R.lines), missing = allRoles.filter(function (r) { return have[r.column.toLowerCase()] !== r.dict; });
  check('M1', 'dictionary-names', 'every role\'s I_Invoice column exists in the dictionary (erp/ad_seed.db) under the very name the list carries (' + allRoles.length + ' roles; I_Invoice has ' + iinv.length + ' columns)', iinv.length > 50 && !missing.length, missing.map(function (r) { return r.column; }));
  var dt = q("SELECT d.Name AS n, d.DocBaseType AS b, d.IsSOTrx AS s FROM C_DocType d WHERE d.IsActive='Y' AND d.DocBaseType IN ('ARI','API')"), rl = q("SELECT r.Value AS v, r.Name AS n FROM AD_Ref_List r WHERE r.AD_Reference_ID=183 AND r.Value IN ('ARI','API')");
  var okKinds = R.kinds.length === 2 && R.kinds.every(function (k) { return rl.some(function (x) { return x.v === k.docbasetype && x.n === k.fixed.doctypename; }) && dt.filter(function (d) { return d.b === k.docbasetype && d.n === k.fixed.doctypename && d.s === k.fixed.issotrx; }).length === 1; });
  check('M1', 'document-types', 'the two invoice document types are the dictionary\'s own: ARI "' + (rl.filter(function (x) { return x.v === 'ARI'; })[0] || {}).n + '" (IsSOTrx Y) and API "' + (rl.filter(function (x) { return x.v === 'API'; })[0] || {}).n + '" (N), each one C_DocType row', okKinds, { kinds: R.kinds, dt: dt });
  check('M1', 'one-name', 'the embedded file name is one name for the page and the reader: DoorMarks.NAME === PdfOpen.MARKS === "_door_tags.json"; the hidden sheet is the host shim\'s own TAGS name', DM.NAME === PO.MARKS && PO.MARKS === '_door_tags.json' && DM.SHEET === '_door_tags', { name: DM.NAME, marks: PO.MARKS });
  // red control: a role list with one engine column missing must FAIL the same comparison (the witness can say NO)
  var doctored = { header: R.header, lines: R.lines.filter(function (r) { return r.role !== 'qty'; }) };
  check('M1', 'red-control', 'a doctored role list (Quantity removed) FAILS the line-columns comparison: the witness can say no', J(cols(doctored.lines)) !== J(want(eng.lines)), {});
  if (LIVE) {   // the role list this check judged is THIS TREE's; the site must serve the same bytes, else the claims above say nothing about the live page
    var liveRoles = await fetch(LIVE + '/pdf/door_roles.js').then(function (r) { return r.ok ? r.text() : null; }).catch(function () { return null; });
    check('M1', 'live-copy-equals-tree', 'the site\'s own ' + LIVE + '/pdf/door_roles.js is byte-for-byte this tree\'s (' + shipped.length + ' bytes), so the role claims above hold for the live page', liveRoles === shipped, { live: liveRoles == null ? 'not fetched' : liveRoles.length, tree: shipped.length });
  }
  check('M1', 'fresh-check-script', 'node scripts/gen_door_roles.js --check agrees (the staleness test a maintainer runs)', MUTANT === 'rolesdrift' || cp.spawnSync(process.execPath, [path.join(ROOT, 'scripts/gen_door_roles.js'), '--check'], { encoding: 'utf8' }).status === 0, {});
}

// ═══ the marking session (M5, M2, M3 input, M4) ═══
var ST = {};   // what one phase hands the next: files, texts
async function phasePage(br) {
  var hits = [], S = await serve(ROOT, hits), T = await openPage(br, S.base), B = S.base;
  try {
    var boot = await T.goto(); check('M5', 'boot', 'the page boots (§PDFED-BOOT)', !!boot, boot);
    var pre = T.reqs.slice(), preT = (await T.timing()).length, markRe = /(^|\/)(door_roles|door_marks|door_marks_panel|sheet_door)\.js$/, markT = function (l) { return l.map(function (u) { return u.replace(/[?#].*$/, ''); }).filter(function (u) { return markRe.test(u); }); };
    // the sample invoice: the page's button, the committed file, the file the repo's own writer makes again
    var n0 = T.logs.length; await T.pg.click('#b-sample-inv'); await T.wait(/^§PDFED-OPEN ok=true/, n0, 20000); await T.wait(/^§PDFHIST-STATE/, n0, 8000); await sleep(300);
    var made = await MK.make(), shipped = new Uint8Array(fs.readFileSync(AT.sample)), pageBytes = Buffer.from(await T.b64('bytes') || '', 'base64'), made2 = await MK.make();
    var u0 = await T.ui();
    check('M2', 'sample-invoice', 'Try a sample invoice opens pdf/corpus/sample_invoice.pdf; that file is byte-for-byte what pdf/corpus/make_sample_invoice.js (the repo\'s own writer) makes, twice (' + shipped.length + ' bytes)', Buffer.compare(pageBytes, Buffer.from(shipped)) === 0 && Buffer.compare(Buffer.from(made), Buffer.from(shipped)) === 0 && Buffer.compare(Buffer.from(made2), Buffer.from(made)) === 0 && u0.markBtn, { page: pageBytes.length, shipped: shipped.length, made: made.length, markBtn: u0.markBtn });
    var tBefore = markT(await T.timing());
    check('M5', 'nothing-before-use', 'before the first use the page has requested none of door_roles.js, door_marks.js, ../erp/sheet_door.js, door_marks_panel.js (page requests so far: ' + T.reqs.length + ', ' + (LIVE ? 'resource timing' : 'server hits') + ': ' + (LIVE ? tBefore.length + ' of them these files' : hits.length) + ')', !T.reqs.some(function (u) { return markRe.test(u); }) && !hits.some(function (u) { return markRe.test(u); }) && !tBefore.length && !T.logs.some(function (l) { return /^§PDFMARKS-LOAD/.test(l); }) && !u0.panel, { reqs: T.reqs.filter(function (u) { return markRe.test(u); }) });
    var n1 = T.logs.length; await T.pg.click('#b-mark'); var ld = await T.wait(/^§PDFMARKS-LOAD/, n1, 15000), sh = await T.wait(/^§PDFMARKS-SHOW/, n1, 8000), sg = T.since(/^§PDFMARKS-SUGGEST/, n1)[0]; await sleep(300);
    var files = ['pdf/door_roles.js', 'pdf/door_marks.js', 'erp/sheet_door.js', 'pdf/door_marks_panel.js'], base4 = function (u) { return u.replace(/.*\//, ''); };
    // disk: the four files' bytes - this tree's, or (live) the very files the site serves
    var disk = 0; for (var fi = 0; fi < files.length; fi++) disk += LIVE ? Buffer.byteLength(await (await fetch(LIVE + '/' + files[fi])).text()) : Buffer.byteLength(fs.readFileSync(P(files[fi]), 'utf8'));
    var tAfter = markT((await T.timing()).slice(preT)).map(base4).sort(), after = LIVE ? tAfter : T.reqs.slice(pre.length).filter(function (u) { return markRe.test(u); }).map(base4).sort();
    say('  ' + ld); say('  ' + sg);
    var blindT = LIVE && !tAfter.length && !!ld && /files=4/.test(ld);   // the page says it loaded four files and resource timing lists none: the count is not a measurement
    if (blindT) { INCONC.push('M5.nothing-before-use'); INCONC.push('M5.loaded-on-first-use'); say('  §PDFMARKS-CHECK case=M5 key=loaded-on-first-use INCONCLUSIVE why="the page says ' + ld.slice(0, 80) + ' but resource timing lists none of the four files, so the request count cannot be taken"'); }
    else check('M5', 'loaded-on-first-use', 'the first press of Mark for the ERP requests exactly those four files, once, and says the bytes: §PDFMARKS-LOAD files=4 bytes=' + disk + ' (the four files on disk)', !!ld && new RegExp('files=4 bytes=' + disk + ' ').test(ld) && J(after) === J(['door_marks.js', 'door_marks_panel.js', 'door_roles.js', 'sheet_door.js']), { ld: ld, after: after, disk: disk });
    var u1 = await T.ui();
    check('M2', 'prefill-proved-only', 'the panel opens with ONLY what the page\'s arithmetic proved: columns C and D multiply to E on rows 8 to 9 and E11 adds them (§PDFMARKS-SUGGEST proved=true subtotal=E11 amount=E pair=C+D rows=8-9); Subtotal E11 and Amount (column E) are filled and said so; Partner, Date, Number, Item, Quantity, Price are NOT', !!sg && /proved=true subtotal=E11 amount=E pair=C\+D rows=8-9/.test(sg) && /^E11: 153\.50$/.test(u1.vals.subtotal) && /^column E: 123\.50, 30\.00$/.test(u1.vals.amount) && ['partner', 'date', 'docno', 'grandtotal', 'product', 'description', 'qty', 'price'].every(function (r) { return u1.vals[r] === '' || u1.vals[r] === undefined; }) && /multiply to column E/.test(u1.note || ''), { vals: u1.vals, note: u1.note });
    check('M2', 'prefill-not-recorded', 'the pre-fill is not a change: no history entry yet, nothing marked in the file (S.marks is null) and Download PDF is still off', u1.entries === 0 && u1.marks === null && !u1.pdfBtn, { entries: u1.entries, marks: u1.marks, pdf: u1.pdfBtn });
    var curRow = await T.pg.evaluate(function () { var b = document.querySelector('#mk .mk-r[data-where="header"][data-role="currency"]'); return b ? { text: b.textContent.trim(), inMore: !!b.closest('details') } : null; });
    check('M2', 'currency-role-offered', 'Currency (the printed ISO code, SHEET_FRONT_DOOR §34.3) is a role the panel offers under "More" - a role of the generated list, so a printed code can be marked; unmarked it changes nothing (the checks above are unchanged)', !!curRow && /Currency/.test(curRow.text) && curRow.inMore === true, curRow);
    check('M2', 'panel-not-covering', 'the panel is a column of the page layout (main.marking), so it never covers the page it marks; the page was laid out again for the width left', /marking/.test(u1.mainClass) && !!T.since(/^§PDFED-RELAYOUT/, n1)[0], { main: u1.mainClass, relayout: T.since(/^§PDFED-RELAYOUT/, n1).length });

    // the presses (a person's, in the order of the panel): the document, then each role and the text it is
    var press = async function (where, role, cell, viaGrid) {
      var n = T.logs.length; await T.pg.click('#mk .mk-r[data-where="' + where + '"][data-role="' + role + '"]'); var act = await T.wait(new RegExp('^§PDFMARKS-ACTIVE role=' + role), n, 5000); if (!act) throw new Error('the role button ' + role + ' did not answer a press');
      var sel = viaGrid ? '#grid td[data-a="' + cell + '"]' : '.mk-c[data-a="' + cell + '"]'; await T.pg.waitForSelector(sel, { timeout: 5000 }).catch(async function () { var dbg = await T.pg.evaluate(function () { var o = document.querySelector('.mk-over'); return { over: o ? o.className + ' kids=' + o.children.length : null, cands: document.querySelectorAll('.mk-c').length, active: window.DoorMarksPanel && DoorMarksPanel.active(), verdict: (document.getElementById('mk-verdict') || {}).textContent }; }); throw new Error('no ' + sel + ' ' + J(dbg)); });
      await T.pg.click(sel); var v = await T.wait(/^§PDFMARKS-VERDICT/, n, 8000); await sleep(150); return v;
    };
    var nK = T.logs.length; await T.pg.click('#mk input[name="mk-kind"][value="customer"]'); await T.wait(/^§PDFMARKS-VERDICT why=kind/, nK, 5000);
    await press('header', 'partner', 'B3'); await press('header', 'docno', 'B4'); await press('header', 'date', 'B5');
    var nD = T.logs.length; await T.pg.click('#mk-datefmt', { clickCount: 3 }); await T.pg.keyboard.type('dd/MM/yyyy'); var uTyped = await T.ui(); await T.pg.keyboard.press('Tab'); await T.wait(/^§PDFMARKS-VERDICT why=date-format/, nD, 5000); await sleep(150);
    check('M2', 'date-read-live', 'typing the date format shows how the printed date reads before it is saved: "20/11/2026" with dd/MM/yyyy reads as 2026-11-20', /reads as 2026-11-20/.test(uTyped.dateread || ''), uTyped.dateread);
    await press('header', 'grandtotal', 'E12'); await press('lines', 'product', 'A8'); await T.pg.click('#b-sheet'); await T.wait(/^§PDFED-READ/, nD, 8000); await sleep(300);
    await press('lines', 'description', 'B8', true);   // this one through the GRID: a press on a cell of the sheet beside the page
    await press('lines', 'qty', 'C8'); var vLast = await press('lines', 'price', 'D8'); await T.wait(/^§PDFMARKS-RECORDED/, nK, 5000); await sleep(600);
    var u2 = await T.ui(), logsSet = T.since(/^§PDFMARKS-SET/, n1);
    say('  ' + vLast);
    check('M2', 'presses-on-page-and-grid', 'each press shows the printed value in its role (Partner B3: C&W, Number B4, Date B5, Total E12: 153.50, Item column A, Description column B pressed IN THE GRID, Quantity column C, Price column D); ' + logsSet.length + ' §PDFMARKS-SET lines', u2.vals.partner === 'B3: C&W' && u2.vals.docno === 'B4: INV-2026-0042' && u2.vals.date === 'B5: 20/11/2026' && u2.vals.grandtotal === 'E12: 153.50' && /^column A: Oak, Elm$/.test(u2.vals.product) && /^column B: Oak tree, 2m, Elm tree$/.test(u2.vals.description) && /^column C: 2, 3$/.test(u2.vals.qty) && /^column D: 61\.75, 10\.00$/.test(u2.vals.price) && logsSet.some(function (l) { return /role=description where=lines cell=B8/.test(l); }), { vals: u2.vals, sets: logsSet.length });
    check('M2', 'verdict-ready', 'the last line of the panel is the verdict in plain words: "Ready for the ERP: drag the saved file onto it." (green), naming what was checked (quantity x price on each row, the lines against the subtotal)', /^Ready for the ERP: drag the saved file onto it\. The page checked quantity x price on each row and the lines against the subtotal\./.test(u2.say || '') && u2.cls === 'good' && u2.vkind === 'READY', { say: u2.say, cls: u2.cls });
    check('M2', 'marks-are-the-expected-template', 'the marks the page holds are exactly the engine\'s template for this invoice (sheet Report, AR Invoice, partner B3, date B5 + dd/MM/yyyy, number B4, subtotal E11, total E12, lines 8 to 9 in columns A B C D E)', canon(u2.marks) === canon(EXPECT_TPL), { got: u2.marks });
    var F = await FX.make();
    check('M2', 'recorded-in-history', 'marking is a recorded change: the history holds the page as first read, then one entry per marking change (' + u2.entries + ' entries), the last carrying the marks as the text of _door_tags!A1; it verifies', u2.entries >= 3 && /verified/.test(u2.hist) && (function () { var last = JSON.parse(u2.lines[u2.lines.length - 1]), op = last.payload.ops.filter(function (o) { return o.sheet === '_door_tags' && o.cell === 'A1'; })[0]; return !!op && op.after.v === J(u2.marks); })(), { entries: u2.entries, hist: u2.hist });
    check('M2', 'fixture-is-the-pages-file', 'the node-made marked sample (pdf/tests/marks_fixture.js, for the next slice) carries the SAME marks text as the page, its history has the same two kinds of entry, verifies, and two makes are byte-identical', F.text === J(u2.marks) && (await H.verify(F.history)).ok === true && Buffer.compare(Buffer.from((await FX.make()).pdf), Buffer.from(F.pdf)) === 0 && Buffer.compare(Buffer.from((await FX.make()).xlsx), Buffer.from(F.xlsx)) === 0, { fixtureText: F.text.slice(0, 80) });
    ST.fixture = F;

    // the file leaves the page: Download PDF and Download .xlsx
    var d1 = await T.dl('dl_marked'), nP = T.logs.length; await T.pg.click('#b-pdf'); var dn = await T.wait(/^§PDFWR-DOWNLOAD/, nP, 15000), mkd = T.since(/^§PDFMARKS-DOWNLOAD/, nP)[0], f1 = await T.saved(d1, 'sample_invoice_edited.pdf'), uP = await T.ui(); say('  ' + mkd);
    var nX = T.logs.length; await T.pg.click('#b-xlsx'); await T.wait(/^§PDFED-XLSX/, nX, 15000); var mkx = T.since(/^§PDFMARKS-XLSX/, nX)[0], f1x = await T.saved(d1, 'sample_invoice_page1.xlsx'); say('  ' + mkx);
    ST.pdf = f1; ST.xlsx = f1x; ST.ui = u2;
    var bytes1 = f1 ? new Uint8Array(fs.readFileSync(f1)) : null, jf = bytes1 ? await judgeFile(bytes1) : null;
    check('M2', 'download-carries-marks', 'Download PDF: §PDFMARKS-DOWNLOAD ok=true ready=true; the file on disk (read by pdf.js in node) carries _door_tags.json equal to the page\'s marks, beside _door_history.jsonl, and says so in words', !!mkd && /ok=true .*ready=true/.test(mkd) && !!jf && jf.raw === J(u2.marks) && J(Object.keys(jf.d.attachments).sort()) === J(['_door_history.jsonl', '_door_tags.json']) && /Saved with its marks\. Ready for the ERP/.test(uP.stat), { mkd: mkd, att: jf && Object.keys(jf.d.attachments), stat: uP.stat });
    if (HAVE.detach && f1) { var at = detach(f1); check('M2', 'poppler-attachments', 'the file on disk, read by poppler (pdfdetach): two attachments, _door_history.jsonl and _door_tags.json, and the marks text extracted is the page\'s', J(at.names.slice().sort()) === J(['_door_history.jsonl', '_door_tags.json']) && at.texts['_door_tags.json'] === J(u2.marks), at.names); } else note('pdfdetach is not installed: the saved file was not read by an independent tool');
    var chk = jf ? await PH.check(H, RR, jf.d.history, jf.d.items) : { state: 'none' };
    check('M2', 'history-verifies-and-matches', 'the history inside the saved PDF verifies (erp/sheet_history) and the kernel\'s verifyJournal accepts it, and it MATCHES the page it came in (state=ok, differ=0)', !!jf && (await H.verify(jf.d.history)).ok === true && K.verifyJournal(jf.d.history.join('\n')).ok === true && chk.state === 'ok' && chk.differ === 0 && chk.entries === u2.entries, { state: chk.state, entries: chk.entries, differ: chk.differ });
    if (HAVE.text && f1) { var tOrig = ptext(AT.sample), tNew = ptext(f1), g = gsOk(f1); check('M2', 'poppler-ghostscript', 'pdftotext reads the page of the saved file exactly as it read the sample (' + tOrig.length + ' characters, identical), and ghostscript opens and draws it (exit 0)', tOrig.length > 100 && tOrig === tNew && g.code === 0, { same: tOrig === tNew, gs: g }); } else note('pdftotext is not installed: the page text was not compared');
    var Ro = RR.read((await openFile(new Uint8Array(shipped))).items, { page: 1 }), cellsOf = function (R) { return Object.keys(R.sheet).map(function (a) { return a + '=' + R.sheet[a].text; }); };
    check('M2', 'page-unchanged', 'the page itself is untouched: the saved file\'s text runs read back as the same sheet as the sample (' + Object.keys(Ro.sheet).length + ' cells), cell for cell', !!jf && Object.keys(Ro.sheet).length === 26 && J(cellsOf(jf.R)) === J(cellsOf(Ro)), {});

    // a second session: the same file from disk through the real file chooser
    if (f1) {
      var nR = await T.pick(f1), op = T.since(/^§PDFMARKS-OPEN/, nR)[0], sh2 = T.since(/^§PDFMARKS-SHOW/, nR)[0], hist2 = T.since(/^§PDFHIST-OPEN/, nR)[0], u3 = await T.ui(); say('  ' + op); say('  ' + sh2); say('  ' + hist2);
      check('M2', 'reopen-shows-marks', 'the saved PDF opened again shows its marks again (§PDFMARKS-OPEN found=true valid=true; the panel opens by itself with every value and the verdict "Ready"), and its history is taken up (state=ok)', !!op && /found=true valid=true/.test(op) && u3.panel && J(u3.vals) === J(u2.vals) && u3.vkind === 'READY' && u3.cls === 'good' && canon(u3.marks) === canon(EXPECT_TPL) && !!hist2 && /state=ok/.test(hist2), { op: op, vals: u3.vals, vkind: u3.vkind });
      // an edit that moves a figure re-judges the marks, and Undo re-judges them back. The figure typed over is the AMOUNT (E8): since SHEET_FRONT_DOOR §36.5 R-D the page PROVES amount = quantity x price on this sample, so a PRICE edit now follows the amount (totals follow, like Excel) and the marks stay ready; only a typed-over amount breaks the row
      var nE = T.logs.length; await T.pg.click('.el-t[data-cell="E8"]', { clickCount: 2 }); await T.pg.waitForSelector('.el-ed input', { timeout: 5000 }); await T.pg.keyboard.down('Control'); await T.pg.keyboard.press('KeyA'); await T.pg.keyboard.up('Control'); await T.pg.keyboard.type('123.51'); await T.pg.keyboard.press('Enter');
      var rj = await T.wait(/^§PDFMARKS-REJUDGE.*to=NOT-READY/, nE, 15000), uE = await T.ui(); say('  ' + rj);
      check('M2', 'edit-rejudges', 'an edit that moves a figure (the amount typed over in E8: 123.50 -> 123.51) judges the marks AGAIN and says so: §PDFMARKS-REJUDGE from=READY to=NOT-READY, the panel (red) names row 8 and both figures', !!rj && /from=READY to=NOT-READY/.test(rj) && /Row 8: quantity x price is 123\.50, but the page prints 123\.51/.test(uE.say || '') && uE.cls === 'bad' && uE.vkind === 'NOT-READY', { rj: rj, say: uE.say, cls: uE.cls });
      var nU = T.logs.length; await T.pg.keyboard.down('Control'); await T.pg.keyboard.press('KeyZ'); await T.pg.keyboard.up('Control'); var rj2 = await T.wait(/^§PDFMARKS-REJUDGE.*to=READY/, nU, 15000), uU = await T.ui(); say('  ' + rj2);
      check('M2', 'undo-rejudges-back', 'Ctrl+Z puts the amount back and the marks are judged ready again (§PDFMARKS-REJUDGE from=NOT-READY to=READY, green)', !!rj2 && /from=NOT-READY to=READY/.test(rj2) && uU.vkind === 'READY' && uU.cls === 'good', { rj2: rj2, vkind: uU.vkind });

      // ═══ M4: wrong marks, said in words, never called ready; the file saved then says so ═══
      var wrong = async function (key, rule, act, wordRe, fixAct) {
        await act(); await sleep(400); var u = await T.ui(), nW = T.logs.length, dir = await T.dl('dl_wrong_' + key); await T.pg.click('#b-pdf'); await T.wait(/^§PDFMARKS-DOWNLOAD/, nW, 15000); var f = await T.saved(dir, 'sample_invoice_edited.pdf'), u2w = await T.ui(), dl = T.since(/^§PDFMARKS-DOWNLOAD/, nW)[0];
        var jw = f ? await judgeFile(new Uint8Array(fs.readFileSync(f))) : null;
        check('M4', key, rule, wordRe.test(u.say || '') && u.cls === 'bad' && u.vkind === 'NOT-READY' && !/^Ready/.test(u.say || '') && !!dl && /ready=false/.test(dl) && /NOT ready for the ERP yet/.test(u2w.stat) && !!jw && jw.J && jw.J.ready === false && wordRe.test(jw.J.words), { say: u.say, cls: u.cls, dl: dl, stat: u2w.stat, savedJudge: jw && jw.J && jw.J.words });
        if (fixAct) { await fixAct(); await sleep(400); }
      };
      await wrong('total-on-a-text', 'the Total pressed on a text (A8, "Oak"): "Total prints "Oak", which is not a number this page reads", red, NOT ready; Download PDF says "NOT ready for the ERP yet"; judging the SAVED file\'s own marks in node agrees', async function () { await press('header', 'grandtotal', 'A8'); }, /Total prints "Oak", which is not a number this page reads/, async function () { await press('header', 'grandtotal', 'E12'); });
      await wrong('date-does-not-fit', 'a date format the printed date does not fit (MM/dd/yyyy on 20/11/2026): the words say the date is not a day that exists, NOT ready, saved file says so', async function () { await T.pg.click('#mk-datefmt', { clickCount: 3 }); await T.pg.keyboard.type('MM/dd/yyyy'); var nn = T.logs.length; await T.pg.keyboard.press('Tab'); await T.wait(/^§PDFMARKS-VERDICT why=date-format/, nn, 5000); }, /the date "20\/11\/2026" is not a day that exists \(MM\/dd\/yyyy\)/i, async function () { var nn = T.logs.length; await T.pg.click('#mk-datefmt', { clickCount: 3 }); await T.pg.keyboard.type('dd/MM/yyyy'); await T.pg.keyboard.press('Tab'); await T.wait(/^§PDFMARKS-VERDICT why=date-format/, nn, 5000); });
      await wrong('lines-do-not-add-up', 'lines that do not add up (the Price column pressed as the Amount): "Row 8: quantity x price is 123.50, but the page prints 61.75", NOT ready, saved file says so', async function () { await press('lines', 'amount', 'D8'); }, /Row 8: quantity x price is 123\.50, but the page prints 61\.75/, async function () { await press('lines', 'amount', 'E8'); });
      var uBack = await T.ui(); check('M4', 'fixed-is-ready-again', 'after each wrong mark is put right the verdict is "Ready for the ERP" again (the words follow the marks, not a stuck message)', uBack.vkind === 'READY' && uBack.cls === 'good' && canon(uBack.marks) === canon(EXPECT_TPL), { vkind: uBack.vkind, say: uBack.say });
      var nC = T.logs.length; await T.pg.click('#mk .mk-x[data-clear="partner"]'); await T.wait(/^§PDFMARKS-CLEAR role=partner/, nC, 5000); var uC = await T.ui();
      check('M4', 'missing-is-said', 'clearing the Partner is said, not defaulted: "Press the text that names the partner." and the file is not called ready', /Press the text that names the partner\./.test(uC.say || '') && uC.vkind === 'INCOMPLETE' && uC.cls === 'warn', { say: uC.say });
    }
    // a turned page cannot carry marks: the panel says so and offers no role (the writer cannot write such a page back, and the reader reads no table on it)
    var raw = Buffer.from(shipped).toString('latin1'), turned = raw.replace('/Type /Page\n', '/Rotate 90 \n')   /* same length: the cross-reference offsets stay true */, fT = path.join(TMP, 'turned_invoice.pdf'); fs.writeFileSync(fT, Buffer.from(turned, 'latin1'));
    var nT = await T.pick(fT), nB = T.logs.length; await T.pg.click('#b-mark'); await T.wait(/^§PDFMARKS-SHOW/, nB, 8000); await sleep(300);
    var uT = await T.pg.evaluate(function () { return { text: document.getElementById('mk').innerText, roles: document.querySelectorAll('#mk .mk-r').length, marks: window.PdfPage.state.marks, entries: window.PdfPage.state.lines.length }; }), shT = T.since(/^§PDFMARKS-SHOW/, nB)[0];
    say('  ' + shT);
    check('M2', 'turned-page-no-marks', 'a turned page (/Rotate 90 in its page dictionary, every offset still true) cannot be marked: the panel says why in words (' + J(uT.text.slice(0, 120)) + '), offers 0 roles, holds no marks and records nothing', turned !== raw && uT.roles === 0 && /cannot carry marks|no table of figures/.test(uT.text) && /turned|rotat|no table of figures/i.test(uT.text) && uT.marks === null && uT.entries === 0, uT);
    // M3 needs the file as the page handed it (before the wrong marks): the .xlsx saved earlier
    check('M5', 'no-page-errors', 'no uncaught page error in the marking session', T.errs.length === 0, T.errs.slice(0, 3));
  } finally { await T.pg.close(); S.srv.close(); }
}

// ═══ M3: the .xlsx through the ERP's EXISTING readers ═══
async function readWb(wb) {
  var host = SAX.create(XLSX, wb, { engineValue: SAE.engineValue }), rows = await host.getHidden(SA.TAGS || '_door_tags'), lines = rows.map(function (r) { return r.join(''); }).filter(Boolean), tpl = JSON.parse(lines[0]), sheet = tpl.sheet || await host.activeSheet();
  return { host: host, tpl: tpl, sheet: sheet, cells: await host.readCells(sheet, SD.tagCells(tpl)), nsr: await host.noSavedResult(sheet, SD.tagCells(tpl)) };
}
function SH_asOf(lines) { var hist = lines.map(function (l) { return JSON.parse(l); }); return H.asOf(hist, hist.length); }
async function phaseM3() {
  if (!ST.xlsx) { check('M3', 'have-the-xlsx', 'the page produced a .xlsx to judge', false, 'no file was downloaded'); return; }
  var buf = fs.readFileSync(ST.xlsx), wb = XLSX.read(buf, Object.assign({ type: 'buffer' }, SAX.READ)), A = await readWb(wb);
  var oracle = SI.build(XLSX, { docno: 'INV-2026-0042', date: '2026-11-20' }), B = await readWb(oracle);
  var ra = SD.check(A.tpl, A.cells, { noSavedResult: A.nsr }), rb = SD.check(B.tpl, B.cells, { noSavedResult: B.nsr });
  var fp = function (R, t, c) { var iso = t.formats && t.formats.date ? SD.isoDay(c[t.header.date], t.formats.date).iso : String(c[t.header.date]).slice(0, 10); return canon({ partner: c[t.header.partner], docno: c[t.header.docno], date: iso, fixed: { issotrx: t.fixed.issotrx, doctypename: t.fixed.doctypename }, lines: SD.readLines(t, c).map(function (l) { return l.f; }), checks: R.checks, ran: R.ran, subtotal: c[t.header.subtotal], total: c[t.header.grandtotal] }); };
  check('M3', 'tags-sheet-is-hidden-and-names-report', 'the .xlsx holds the very hidden sheet _door_tags whose first line is the marks, and its "sheet" names the Report sheet (the visible one): the existing workbook drop reads THAT sheet', wb.SheetNames.indexOf('_door_tags') >= 0 && wb.Workbook.Sheets[wb.SheetNames.indexOf('_door_tags')].Hidden === 2 && A.tpl.sheet === 'Report' && wb.SheetNames[0] === 'Report' && wb.Workbook.Sheets[0].Hidden === 0 && canon(A.tpl) === canon(EXPECT_TPL), { names: wb.SheetNames, tpl: A.tpl });
  check('M3', 'one-sheet-more-only', 'the workbook holds the visible Report, the source map, the history and the marks - and no sheet the history alone would have added (Sheet history stays consistent)', J(wb.SheetNames.slice().sort()) === J(['Report', '_door_source', '_door_history', '_door_tags'].sort()), wb.SheetNames);
  check('M3', 'existing-readers-pass', 'SheetDoor.check on the cells the EXISTING readers (xlsx_host.js + excel_host.js engineValue, host_shim\'s hidden sheet) take from the workbook passes: ok, 2 lines read, line + subtotal checks ran, no cell without a saved result', ra.ok === true && ra.verdict === 'CHECKED' && ra.lines === 2 && ra.ran.line === 'ran' && ra.ran.subtotal === 'ran' && A.nsr.length === 0, { ra: { ok: ra.ok, reason: ra.reason, ran: ra.ran, lines: ra.lines }, nsr: A.nsr });
  check('M3', 'same-as-the-oracle', 'the marked workbook and the hand-made oracle workbook (erp/sheet_addin/sample_invoice.js, no date format) give the SAME fingerprint: partner, number, ISO date 2026-11-20, document type, the staged line fields, every check and its figures', fp(ra, A.tpl, A.cells) === fp(rb, B.tpl, B.cells), { marked: fp(ra, A.tpl, A.cells).slice(0, 300), oracle: fp(rb, B.tpl, B.cells).slice(0, 300) });
  // the end of the chain: the ERP's engine files both into fresh books; the invoices are the same
  var boots = [], fingerprint = async function (tpl, cells) {
    var S = { clientId: 11, orgId: 11, userId: 100, roleId: 102, warehouseId: 103, actor: 'witness:pdf-marks' }, k = await K.load(), ML = k.ML, AP = require(path.join(ERP, 'ad_process.js')), trx = new ML.Trx(k.q, k.env(S)), r, ok = true;
    try { r = SD.file(trx, { AP: AP, ML: ML }, tpl, cells, { AD_Client_ID: 11, AD_Org_ID: 11 }); ok = r.ok; } catch (ex) { return { ok: false, reason: 'threw ' + ex.message }; }
    if (ok) k.commit(S, trx.groupOps(), { ws: 'pdf_marks' });
    var inv = k.q('SELECT * FROM c_invoice WHERE documentno=?', [cells[tpl.header.docno]]);
    return { ok: ok, verdict: r.verdict, reason: r.reason, fp: canon(inv.map(function (i) { return { h: [i.c_bpartner_id, i.c_doctype_id, i.issotrx, i.documentno, String(i.dateinvoiced).slice(0, 10), i.docstatus, i.totallines, i.grandtotal, i.c_currency_id, i.posted], l: k.q('SELECT line, m_product_id, qtyinvoiced, priceactual, linenetamt, c_tax_id FROM c_invoiceline WHERE c_invoice_id=? ORDER BY line', [i.c_invoice_id]) }; })), n: inv.length };
  };
  var fa = await fingerprint(A.tpl, A.cells), fb = await fingerprint(B.tpl, B.cells);
  check('M3', 'filed-same-invoice', 'SheetDoor.file of the marked .xlsx and of the oracle, each into its own fresh GardenWorld books, FILE the same invoice: one invoice each, In Progress, document type AR Invoice, dated 2026-11-20, the same lines and totals (153.50): identical fingerprint', fa.ok === true && fb.ok === true && fa.n === 1 && fb.n === 1 && fa.fp === fb.fp && /"2026-11-20"/.test(fa.fp) && /"IP"/.test(fa.fp), { a: fa, b: fb });
  // the history the workbook carries: the existing host_shim reader says it is whole
  var shim = SA.create(A.host, { SheetHistory: H }), ck = await shim.checkHistory();
  check('M3', 'history-in-workbook', 'the .xlsx\'s own history is read by the Excel menu\'s reader (host_shim checkHistory): OK with the same number of entries as the page\'s history (' + ST.ui.entries + ')', ck.verdict === 'OK' && ck.history && ck.history.entries === ST.ui.entries, { ck: { verdict: ck.verdict, text: ck.text } });
  var hs = SH_asOf(ST.ui.lines), hv = hs && hs['_door_tags'] && hs['_door_tags'].A1 && hs['_door_tags'].A1.v, sheetA1 = wb.Sheets['_door_tags'] && wb.Sheets['_door_tags'].A1 && wb.Sheets['_door_tags'].A1.v;
  check('M3', 'history-and-workbook-hold-the-same-marks', 'the workbook and its history hold the SAME sheet _door_tags: the history\'s _door_tags!A1 (replayed from its entries) is the hidden sheet\'s A1 text, so Sheet history lists nothing nobody did', !!hv && hv === sheetA1 && canon(JSON.parse(hv)) === canon(EXPECT_TPL), { hv: hv && hv.slice(0, 60), sheet: sheetA1 && sheetA1.slice(0, 60) });
  // the fixture's workbook goes the same way (it is what the next slice will drop)
  var wbF = XLSX.read(Buffer.from(ST.fixture.xlsx), Object.assign({ type: 'buffer' }, SAX.READ)), FA = await readWb(wbF), rf = SD.check(FA.tpl, FA.cells, { noSavedResult: FA.nsr });
  check('M3', 'fixture-xlsx-same', 'the node-made marked sample .xlsx (marks_fixture.js, for the next slice) is judged by the same readers to the same fingerprint as the page\'s', rf.ok === true && fp(rf, FA.tpl, FA.cells) === fp(ra, A.tpl, A.cells), {});
}

// ═══ M6: unmarked downloads are byte-identical to the page before this change ═══
async function phaseM6(br) {
  if (!HAVE.git) { note('git is not installed: M6 not judged'); return; }
  var baseDir = path.join(TMP, 'base'); fs.mkdirSync(baseDir, { recursive: true });
  var ar = cp.spawnSync('sh', ['-c', 'git -C ' + J(ROOT) + ' archive ' + J(BASE) + ' pdf modeller/lib/pdfjs modeller/pdf2dxf erp/xlsx.mini.min.js erp/sheet_history.js erp/sheet_addin | tar -x -C ' + J(baseDir)], { encoding: 'utf8' });
  if (ar.status !== 0 || !fs.existsSync(path.join(baseDir, 'pdf/index.html'))) { note('commit ' + BASE + ' is not in this clone (' + String(ar.stderr).slice(0, 120) + '): M6 not judged'); return; }
  var baseHasMarks = /b-mark/.test(fs.readFileSync(path.join(baseDir, 'pdf/index.html'), 'utf8'));
  if (baseHasMarks) { note('commit ' + BASE + ' already has the marks button: M6 would compare the page with itself, not judged'); return; }
  var run = async function (root, tag, open) {
    var S = await serve(root, null), T = await openPage(br, S.base, { freeze: true });
    try {
      await T.goto(); var n0 = T.logs.length; await T.pg.click('#b-sample'); await T.wait(/^§PDFED-OPEN ok=true/, n0, 20000); await T.wait(/^§PDFHIST-STATE/, n0, 8000); await sleep(300);
      if (open) { await T.pg.click('#b-mark'); await T.wait(/^§PDFMARKS-SHOW/, n0, 15000); await sleep(300); await T.pg.click('#mk-close'); await sleep(300); }
      var n1 = T.logs.length; await T.pg.click('#b-sheet'); await T.wait(/^§PDFWR-HISTORY entries=1/, n1, 15000); await T.wait(/^§PDFHIST-STATE entries=1/, n1, 8000);
      var n2 = T.logs.length; await T.pg.click('#grid td[data-a="D10"]', { clickCount: 2 }); await T.pg.waitForSelector('#grid td[data-a="D10"] input', { timeout: 5000 }); await T.pg.keyboard.type('499.09'); await T.pg.keyboard.press('Enter'); await T.wait(/^§PDFHIST-STATE entries=2/, n2, 15000); await sleep(400);
      var dir = await T.dl('m6_' + tag), nP = T.logs.length; await T.pg.click('#b-pdf'); await T.wait(/^§PDFWR-DOWNLOAD/, nP, 15000); var fp = await T.saved(dir, 'sample_trial_balance_edited.pdf');
      var nX = T.logs.length; await T.pg.click('#b-xlsx'); await T.wait(/^§PDFED-XLSX/, nX, 15000); var fx = await T.saved(dir, 'sample_trial_balance_page1.xlsx'), marksLogs = T.logs.filter(function (l) { return /^§PDFMARKS-(DOWNLOAD|XLSX|RECORDED|HISTORY)/.test(l); });
      return { pdf: fp ? fs.readFileSync(fp) : null, xlsx: fx ? fs.readFileSync(fx) : null, marksLogs: marksLogs, errs: T.errs };
    } finally { await T.pg.close(); S.srv.close(); }
  };
  var b1 = await run(baseDir, 'base1'), b2 = await run(baseDir, 'base2'), n1 = await run(ROOT, 'new'), n2 = await run(ROOT, 'new_panel', true);
  var ok = function (r) { return !!r && !!r.pdf && !!r.xlsx && r.pdf.length > 1000 && r.xlsx.length > 1000; };
  say('  §PDFMARKS-M6 base1.pdf=' + (b1.pdf && b1.pdf.length) + ' sha=' + (b1.pdf && sha(b1.pdf).slice(0, 12)) + ' base1.xlsx=' + (b1.xlsx && b1.xlsx.length) + ' sha=' + (b1.xlsx && sha(b1.xlsx).slice(0, 12)) + ' | new.pdf=' + (n1.pdf && n1.pdf.length) + ' sha=' + (n1.pdf && sha(n1.pdf).slice(0, 12)) + ' new.xlsx=' + (n1.xlsx && n1.xlsx.length) + ' sha=' + (n1.xlsx && sha(n1.xlsx).slice(0, 12)));
  check('M6', 'instrument-repeatable', 'the instrument can say yes: the page as it was at ' + BASE + ', run twice with the clock frozen, hands back the same .pdf and the same .xlsx byte for byte (else the comparison below means nothing)', ok(b1) && ok(b2) && Buffer.compare(b1.pdf, b2.pdf) === 0 && Buffer.compare(b1.xlsx, b2.xlsx) === 0, { pdf: [b1.pdf && sha(b1.pdf), b2.pdf && sha(b2.pdf)], xlsx: [b1.xlsx && sha(b1.xlsx), b2.xlsx && sha(b2.xlsx)] });
  check('M6', 'unmarked-pdf-identical', 'an unmarked Download PDF (open, Read as sheet, one edit) of THIS page is byte-identical to the page before the change (' + (n1.pdf && n1.pdf.length) + ' bytes)', ok(n1) && ok(b1) && Buffer.compare(n1.pdf, b1.pdf) === 0, { new: n1.pdf && sha(n1.pdf), base: b1.pdf && sha(b1.pdf) });
  check('M6', 'unmarked-xlsx-identical', 'an unmarked Download .xlsx of THIS page is byte-identical to the page before the change (' + (n1.xlsx && n1.xlsx.length) + ' bytes); no marks log line, no _door_tags sheet', ok(n1) && ok(b1) && Buffer.compare(n1.xlsx, b1.xlsx) === 0 && !n1.marksLogs.length, { new: n1.xlsx && sha(n1.xlsx), base: b1.xlsx && sha(b1.xlsx), marksLogs: n1.marksLogs });
  check('M6', 'panel-opened-nothing-pressed', 'opening the panel and pressing nothing changes nothing: the same two files again, byte-identical to the page before the change, and no marks were recorded', ok(n2) && ok(b1) && Buffer.compare(n2.pdf, b1.pdf) === 0 && Buffer.compare(n2.xlsx, b1.xlsx) === 0 && !n2.marksLogs.length, { pdf: n2.pdf && sha(n2.pdf), xlsx: n2.xlsx && sha(n2.xlsx), marksLogs: n2.marksLogs });
  check('M6', 'no-page-errors', 'no uncaught page error in the four runs', !b1.errs.length && !b2.errs.length && !n1.errs.length && !n2.errs.length, [b1.errs, n1.errs, n2.errs]);
}

// ═══ mutants: a child run per mutant; it must print FAIL for the named case; a crash is not a kill ═══
function mutants() {
  var plan = [['noembed', 'M2', 'M2'], ['readyonwrong', 'M4', 'M4'], ['dateignored', 'M3,M4', 'M3,M4'], ['rolesdrift', 'M1', 'M1']];
  plan.forEach(function (p) {
    var r = cp.spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { PDFMARKS_MUTANT: p[0], PDFMARKS_CASES: p[1], PDFMARKS_MUTANTS: '0' }), encoding: 'utf8', timeout: 20 * 60 * 1000, maxBuffer: 1 << 26 }), out = String(r.stdout || '');
    var named = p[2].split(','), failedCases = (/§PDFMARKS-FAILED cases=(\S*)/.exec(out) || [])[1] || '', ran = /§PDFMARKS-VERDICT FAIL/.test(out), crashed = /§PDFMARKS-VERDICT (CRASH|INCONCLUSIVE)/.test(out) || /§PDFMARKS-CHECK case=CRASH/.test(out) || r.status === null || r.status === 3 || r.status === 4 || !/§PDFMARKS-VERDICT/.test(out);
    var killed = ran && !crashed && named.some(function (c) { return failedCases.split(',').indexOf(c) >= 0; });
    check('MUT', p[0], 'mutant "' + p[0] + '" (' + MUT[p[0]].rel + ': one line changed in a copy) is KILLED: the child run prints FAIL for ' + p[2] + ' (and did not crash); child failed cases = [' + failedCases + ']', killed, { exit: r.status, ran: ran, crashed: crashed, failed: failedCases, tail: out.slice(-300) });
    say('  §PDFMARKS-MUTANT name=' + p[0] + ' killed=' + killed + ' failedCases=' + failedCases + ' exit=' + r.status);
  });
}

(async function () {
  var br = null;
  try {
    if (LIVE) CASES = CASES.filter(function (c) { return c !== 'M6'; });   // M6 needs git and a local server: printed "not judged live" below
    var needBrowser = CASES.some(function (c) { return /M[2456]/.test(c); });
    if (needBrowser && !puppeteer) { say('§PDFMARKS-VERDICT INCONCLUSIVE puppeteer is not installed: the page cases were not judged'); process.exit(2); }
    if (needBrowser) br = await puppeteer.launch({ headless: 'new', userDataDir: path.join(TMP, 'profile'), args: ['--no-sandbox', '--disable-gpu'], env: (function () { var e = Object.assign({}, process.env); delete e.DBUS_SESSION_BUS_ADDRESS; return e; })() });
    if (LIVE) {   // the first claim of a live run: the URL opens the PDF page. A wrong URL says so and judges nothing - there is no PASS to give.
      var pg0 = await br.newPage(), logs0 = [], st0 = null, err0 = '';
      pg0.on('console', function (m) { logs0.push(m.text()); });
      try { var r0 = await pg0.goto(LIVE + '/pdf/index.html', { waitUntil: 'load', timeout: 60000 }); st0 = r0 && r0.status(); } catch (e) { err0 = String(e && e.message || e).slice(0, 160); }
      for (var w0 = 0; w0 < 200 && !logs0.some(function (l) { return /^§PDFED-BOOT/.test(l); }); w0++) await sleep(100);
      var boot0 = logs0.some(function (l) { return /^§PDFED-BOOT/.test(l); }); await pg0.close();
      say('§PDFMARKS-LIVE url=' + LIVE + '/pdf/index.html status=' + st0 + ' boot=' + boot0 + (err0 ? ' error="' + err0 + '"' : ''));
      if (!boot0) { say('§PDFMARKS-VERDICT INCONCLUSIVE could not open the page ' + LIVE + '/pdf/index.html (status ' + st0 + (err0 ? ', ' + err0 : '') + '): nothing was judged'); await br.close().catch(function () {}); try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) { /* kept */ } process.exit(2); }
    }
    if (CASES.indexOf('M1') >= 0) await phaseM1();
    if (CASES.some(function (c) { return /M[2345]/.test(c); })) await phasePage(br);
    if (CASES.indexOf('M3') >= 0) await phaseM3();
    if (CASES.indexOf('M6') >= 0 && !MUTANT) await phaseM6(br);
    if (LIVE) { say('§PDFMARKS-NOT-JUDGED-LIVE M6 (an unmarked download byte-identical to the page at commit ' + BASE + ': needs git and a local server of both trees) - not judged live'); say('§PDFMARKS-NOT-JUDGED-LIVE MUT (the four mutants rewrite a served copy of the page: a live site cannot be rewritten) - not judged live'); }
    else if (!MUTANT && process.env.PDFMARKS_MUTANTS !== '0') mutants();
  } catch (e) { check('CRASH', 'run-completes', 'the witness runs to its end', false, String(e && e.stack || e).slice(0, 500)); }
  if (br) await br.close().catch(function () {});
  ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'MUT'].forEach(function (c) { if (RES[c] || (CASES.indexOf(c) >= 0 && !MUTANT)) verdict(c); });
  var crashed = !!RES.CRASH, bad = Object.keys(RES).filter(function (c) { return RES[c].failed; });
  say('§PDFMARKS-FAILED cases=' + bad.join(','));
  if (LIVE || INCONC.length) say('§PDFMARKS-NOT-JUDGED ' + (LIVE ? 'M6, MUT (local-only claims); ' : '') + INCONC.length + ' claim(s) the instrument could not judge ' + J(INCONC) + ': none of them is counted as passed');
  say('§PDFMARKS-VERDICT ' + (crashed ? 'FAIL' : !ALL.judged ? 'INCONCLUSIVE' : ALL.failed ? 'FAIL' : LIVE || INCONC.length ? 'PASS-PARTIAL' : 'PASS') + ' judged=' + ALL.judged + ' failed=' + ALL.failed + (MUTANT ? ' mutant=' + MUTANT : ''));
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) { /* kept */ }
  process.exit(ALL.failed ? 1 : ALL.judged ? 0 : 2);
})().catch(function (e) { say('§PDFMARKS-VERDICT CRASH ' + (e && e.stack || e)); process.exit(3); });
