#!/usr/bin/env node
// ⚠ DO NOT REMOVE - W-XLS-PAGE (bim-compiler prompts/XLS_LOCAL_EDITOR.md §X6.3). READ THE LOG after every run; the exit code is not evidence. NO screenshot is evidence: every claim is a value read from the page's DOM, its § log, or the downloaded bytes.
// THE ISSUE THIS PROVES OR DISPROVES: Phase 0 proved the engine on files; is the PAGE built on it light (a virtual grid with a stated heap/ms budget), correct under REAL key and pointer events (open, select, edit, Enter/Tab/Esc/arrows, undo/redo, download), faithful
//   (only the named parts change; every other zip entry raw-byte identical, read by python's own zip reader), honest (a refusal is one sentence + hand-off with the file unchanged; stale formulas are marked), and does its history work
//   (the FIRST edit adds the hidden `_door_history` sheet and changes exactly FOUR parts; entries verify by erp/sheet_history.js; a forged entry is refused; rewind is a NEW entry; checkpoint squashes; the clean copy has no history and no leftover old text)?
// Real headless Chromium, the real page served from this tree. Verdicts `§XLS-<case> PASS|FAIL|INCONCLUSIVE judged=N failed=M`; INCONCLUSIVE when nothing was judged or an oracle is missing. Mutants: XLS_MUTANTS=1.
// Env: PUPPETEER (path to puppeteer; default ~/bim-compiler/node_modules/puppeteer) - XLP_PYTHON - XLP_LO_RUN.   Command: env -u DBUS_SESSION_BUS_ADDRESS node xls/tests/witness_xls_page.js
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), http = require('http'), cp = require('child_process');
var ROOT = path.join(__dirname, '..', '..'), H = require('./xls_harness.js'), W = H.Harness('XLS'), FX = require('./xlsx_fixture.js'), LO = require('./lo_oracle.js'), XP = require('../xlsx_patch.js'), SHX = require('../../erp/sheet_history.js');
XP.log = function () {};
var MUT = process.env.XLS_MUTANT || '';
var MUTANTS = {
  'touches-other-cell': { kills: 'XP3', file: 'xls/xlsx_patch.js', from: 'texts[sheet.part] = out;', to: "texts[sheet.part] = out.replace('<c r=\"B5\"><v>40</v>', '<c r=\"B5\"><v>41</v>');" },
  'drops-a-part': { kills: 'XP6', file: 'xls/xlsx_patch.js', from: '/*MUT-DROP*/', to: "changes['xl/charts/chart1.xml'] = null;" },
  'history-not-recorded': { kills: 'XP8', file: 'xls/app.js', from: "if (rec.verdict === 'RECORDED') {", to: "if (false) {" },
  'forged-accepted': { kills: 'XP8', file: 'erp/sheet_history.js', from: "if (!e.payload || await sha256(JSON.stringify(e.payload.ops)) !== e.opsDigest) return", to: "if (!e.payload) return" },
  'clean-copy-keeps-history': { kills: 'XP9', file: 'xls/xlsx_patch.js', from: '      if (idx >= 0) {\n        var sh = P.sheets[idx]', to: '      if (false) {\n        var sh = P.sheets[idx]' },
  'rewind-truncates': { kills: 'XP8', file: 'xls/app.js', from: 'var hist2 = S.hist.history.concat([entry]), lines2 = S.hist.lines.concat([rec.line]);', to: "var hist2 = /^rewind/.test(source || '') ? [entry] : S.hist.history.concat([entry]), lines2 = /^rewind/.test(source || '') ? [rec.line] : S.hist.lines.concat([rec.line]);" },
  'prefix-unbound': { kills: 'XP12', file: 'xls/xlsx_patch.js', from: "exec(rootTag) || [])[1]", to: "exec(wb) || [])[1]" },
  'dependents-not-refreshed': { kills: 'XP4', file: 'xls/recalc.js', from: 'recalculated++; if (!same(v, it.cached) || typeof v !== typeof it.cached) updates.push(', to: 'recalculated++; if (false) updates.push(' }
};
if (MUT && !MUTANTS[MUT]) { console.log('§MUTANT-BROKEN unknown ' + MUT); process.exit(3); }
var PY = H.python(), EMPTY = fs.mkdtempSync(path.join(os.tmpdir(), 'xlsp_e_')), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'xlsp_')), DL = path.join(TMP, 'dl'); fs.mkdirSync(DL);
function py(args) { var o = cp.spawnSync(PY, ['-I', path.join(__dirname, 'xlsx_oracle.py')].concat(args), { cwd: EMPTY, encoding: 'utf8', maxBuffer: 1 << 28, timeout: 180000 }); if (o.status !== 0) throw new Error('oracle ' + args[0] + ': ' + String(o.stderr).slice(-300)); return JSON.parse(o.stdout); }
var seq = 0; function tmp(bytes, ext) { var f = path.join(TMP, 'f' + (++seq) + (ext || '.xlsx')); fs.writeFileSync(f, bytes); return f; }
function J(x) { return JSON.stringify(x); }
function pyRaw(args) { var o = cp.spawnSync(PY, ['-I', path.join(__dirname, 'xlsx_oracle.py')].concat(args), { cwd: EMPTY, encoding: 'utf8', maxBuffer: 1 << 28, timeout: 180000 }); if (o.status !== 0) throw new Error('oracle ' + args[0] + ': ' + String(o.stderr).slice(-300)); return o.stdout; }

// ── made files ──
var HDR = FX.HDR, NS = FX.NS, T = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
function pkg(sheet1, extra, opt) {   // a small workbook: sheet1 = the XML of sheet 1 (string); extra = more zip entries
  opt = opt || {}; var E = [{ name: '[Content_Types].xml', data: HDR + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/></Types>' },
    { name: '_rels/.rels', data: HDR + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + T + 'officeDocument" Target="xl/workbook.xml"/></Relationships>' },
    { name: 'xl/workbook.xml', data: opt.wbXml || HDR + '<workbook ' + NS + ' xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="' + (opt.sheetName || 'S') + '" sheetId="1" r:id="rId1"/></sheets></workbook>' },
    { name: 'xl/_rels/workbook.xml.rels', data: HDR + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + T + (opt.chartsheet ? 'chartsheet' : 'worksheet') + '" Target="' + (opt.chartsheet ? 'chartsheets/sheet1.xml' : 'worksheets/sheet1.xml') + '"/><Relationship Id="rId2" Type="' + T + 'sharedStrings" Target="sharedStrings.xml"/></Relationships>' },
    { name: opt.chartsheet ? 'xl/chartsheets/sheet1.xml' : 'xl/worksheets/sheet1.xml', data: sheet1 }, { name: 'xl/sharedStrings.xml', data: HDR + '<sst ' + NS + ' count="2" uniqueCount="2"><si><t>SECRET-OLD-VALUE</t></si><si><t>keep me</t></si></sst>' }];
  return FX.zip(E.concat(extra || []));
}
function sheetXml(rows) { return HDR + '<worksheet ' + NS + '><sheetData>' + rows + '</sheetData></worksheet>'; }
function sstBook() { return pkg(sheetXml('<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1"><v>3</v></c><c r="D1"><f>C1*2</f><v>6</v></c></row>')); }
function bigSheet(rows) { var out = [HDR + '<worksheet ' + NS + '><sheetData>']; for (var r = 1; r <= rows; r++) { var cs = ''; for (var c = 0; c < 8; c++) cs += '<c r="' + String.fromCharCode(65 + c) + r + '"><v>' + (r * 10 + c + 0.5) + '</v></c>'; out.push('<row r="' + r + '">' + cs + '</row>'); } out.push('</sheetData></worksheet>'); return pkg(out.join('')); }

// ── static server (a mutant is applied to the served text) ──
var MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' }, reqLog = [];
var srv = http.createServer(function (q, r) {
  var u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; var f = path.join(ROOT, u);
  fs.readFile(f, function (e, b) {
    if (e) { r.writeHead(404); r.end(); return; }
    if (MUT && u.replace(/^\//, '') === MUTANTS[MUT].file) { var t = b.toString('utf8'); if (t.indexOf(MUTANTS[MUT].from) < 0) { process.stdout.write('§MUTANT-BROKEN marker not found: ' + MUTANTS[MUT].from + '\n'); process.exit(3); } b = Buffer.from(t.replace(MUTANTS[MUT].from, MUTANTS[MUT].to)); }
    r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b);
  });
});
var PUP = null; try { PUP = require(process.env.PUPPETEER || path.join(os.homedir(), 'bim-compiler/node_modules/puppeteer')); } catch (e) { /* INCONCLUSIVE below */ }
var br, pg, base, logs = [], origin;
async function fresh() {
  if (pg) await pg.close(); pg = await br.newPage(); await pg.setBypassServiceWorker(true); logs.length = 0; reqLog.length = 0;
  pg.on('console', function (m) { logs.push(m.text()); }); pg.on('pageerror', function (e) { logs.push('PAGEERROR ' + e.message); }); pg.on('request', function (q) { reqLog.push({ m: q.method(), u: q.url() }); });
  var cdp = await pg.createCDPSession(); await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DL });
  await pg.setViewport({ width: 1280, height: 800 }); await pg.goto(base, { waitUntil: 'load' });
}
var CNT = 0;
async function openFile(bytes, name) { var f = path.join(TMP, name || ('in' + (++CNT) + '.xlsx')); fs.writeFileSync(f, bytes); var input = await pg.$('#pick'); await input.uploadFile(f); await pg.waitForFunction(function () { return window.XLS && (document.getElementById('app').classList.contains('open') || !document.getElementById('refusal').hidden); }, { timeout: 30000 }); await pg.waitForFunction(function () { return !!XLS.info().sheet || !document.getElementById('refusal').hidden; }, { timeout: 30000 }); return f; }
function info() { return pg.evaluate(function () { return XLS.info(); }); }
async function dom(r, c) { return pg.evaluate(function (r, c) { var n = document.querySelector('.g-c[data-r="' + r + '"][data-c="' + c + '"]'); return n ? n.textContent : null; }, r, c); }
async function clickCell(r, c) { await pg.evaluate(function (r, c) { var g = document.querySelector('.g-scroll'); g.scrollTop = Math.max(0, (r - 6) * 22); }, r, c); await new Promise(function (s) { setTimeout(s, 120); }); var pos = await pg.evaluate(function (r, c) { var n = document.querySelector('.g-c[data-r="' + r + '"][data-c="' + c + '"]'); if (!n) return null; var b = n.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, r, c); if (!pos) throw new Error('cell not in view ' + r + ',' + c); await pg.mouse.click(pos.x, pos.y); }
async function waitDepth(n) { await pg.waitForFunction(function (n) { return XLS.info().depth === n && !XLS.info().editing; }, { timeout: 20000 }, n); await new Promise(function (s) { setTimeout(s, 80); }); }
async function download(sel) {
  fs.readdirSync(DL).forEach(function (f) { fs.unlinkSync(path.join(DL, f)); }); await pg.click(sel || '#dl');
  for (var i = 0; i < 100; i++) { var fs2 = fs.readdirSync(DL).filter(function (f) { return /\.xlsx$/.test(f); }); if (fs2.length) { await new Promise(function (s) { setTimeout(s, 150); }); return fs.readFileSync(path.join(DL, fs2[0])); } await new Promise(function (s) { setTimeout(s, 100); }); }
  throw new Error('no download');
}
function changedKeys(a, b) { var out = []; Object.keys(b).forEach(function (sh) { if (sh.indexOf('__') === 0 || sh === '_door_history') return; Object.keys(b[sh]).concat(Object.keys(a[sh] || {})).forEach(function (k) { if (J((a[sh] || {})[k]) !== J(b[sh][k]) && out.indexOf(sh + '!' + k) < 0) out.push(sh + '!' + k); }); }); return out.sort(); }
function rawDiff(a, b) { var ra = py(['raw', tmp(a)]), rb = py(['raw', tmp(b)]), mod = [], add = [], del = [], same = 0; Object.keys(rb).forEach(function (k) { if (k === '__testzip__') return; if (!ra[k]) add.push(k); else if (ra[k].raw !== rb[k].raw) mod.push(k); else same++; }); Object.keys(ra).forEach(function (k) { if (k !== '__testzip__' && !rb[k]) del.push(k); }); return { modified: mod.sort(), added: add.sort(), deleted: del.sort(), identical: same, testzip: rb.__testzip__ }; }
async function setWho(n) { await pg.$eval('#who', function (e) { e.value = ''; }); await pg.type('#who', n); }
var FXB = FX.big();

async function main() {
  if (!PUP) { ['XP1', 'XP1b', 'XP2', 'XP3', 'XP4', 'XP5', 'XP6', 'XP7', 'XP8', 'XP9', 'XP10', 'XP11', 'XP12'].forEach(function (c) { W.inconclusive(c, 'no puppeteer (PUPPETEER=)'); }); return W.final(); }
  if (!PY) { ['XP1', 'XP1b', 'XP2', 'XP3', 'XP4', 'XP5', 'XP6', 'XP7', 'XP8', 'XP9', 'XP10', 'XP11', 'XP12'].forEach(function (c) { W.inconclusive(c, 'no python with openpyxl (XLP_PYTHON)'); }); return W.final(); }
  await new Promise(function (r) { srv.listen(0, r); }); origin = 'http://localhost:' + srv.address().port; base = origin + '/xls/';
  var env = Object.assign({}, process.env); delete env.DBUS_SESSION_BUS_ADDRESS;
  br = await PUP.launch({ headless: true, args: ['--no-sandbox', '--disable-gpu', '--enable-precise-memory-info'], env: env });
  var orig = py(['cells', tmp(FXB)]);

  W.guard('XP1', async function () {   // XP1: open + a VIRTUAL grid with a stated budget
    await fresh(); await openFile(FXB, 'fx.xlsx'); var i = await info();
    W.check('XP1', 'opened', 'the workbook opens and names its first sheet', i.sheet === 'Data' && /No changes yet/.test(i.notice), i);
    var bad = []; for (var r = 1; r <= 6; r++) for (var c = 1; c <= 4; c++) { var o = orig.Data[String.fromCharCode(64 + c) + r], t = await dom(r, c); var want = o === undefined ? '' : (typeof o.v === 'number' ? String(o.v) : o.v === null ? '' : String(o.v)); if (t !== want) bad.push([r, c, t, want]); }
    W.check('XP1', 'cells-vs-openpyxl', 'the values on screen (A1:D6) equal what openpyxl reads in the same file', !bad.length, bad.slice(0, 4));
    W.check('XP1', 'kept-as-is', 'the "kept as is" line names the chart, the pivot and the table the page will not edit', /1 chart/.test(i.kept) && /1 pivot table/.test(i.kept) && /1 table/.test(i.kept), i.kept);
    var ROWS = 60000; await fresh(); await openFile(bigSheet(ROWS), 'big.xlsx'); i = await info();
    var open = logs.filter(function (l) { return /§XLS-OPEN/.test(l); })[0] || '', ms = /msPerSheetMB=([\d.]+)/.exec(open), sb = /sheetBytes=(\d+)/.exec(open), heap = /heapMB=([\d.]+)/.exec(open), rows = /rows=(\d+)/.exec(open);
    var nodes = await pg.evaluate(function () { return document.querySelectorAll('.g-c').length; });
    W.say('§XLS-BUDGET-OPEN rows=' + (rows && rows[1]) + ' sheetMB=' + (sb ? (sb[1] / 1048576).toFixed(1) : '?') + ' msPerSheetMB=' + (ms && ms[1]) + ' heapMB=' + (heap && heap[1]) + ' heapMBperSheetMB=' + (sb && heap ? (heap[1] / (sb[1] / 1048576)).toFixed(2) : '?') + ' domCellNodes=' + nodes);
    W.check('XP1', 'virtual', 'a ' + ROWS + '-row sheet holds a screenful of cell nodes, not one per cell (<= 1200, ' + (ROWS * 8) + ' cells)', nodes > 0 && nodes <= 1200, nodes);
    W.check('XP1', 'budget-ms', 'opening costs <= 250 ms per MB of sheet (the stated budget)', ms && sb && Number(ms[1]) <= 250, open.slice(0, 200));
    W.check('XP1', 'budget-heap', 'the page holds <= 10 MB of JS heap per MB of sheet (the stated budget)', sb && heap && heap[1] / (sb[1] / 1048576) <= 10, open.slice(0, 200));
    await pg.evaluate(function () { var g = document.querySelector('.g-scroll'); g.scrollTop = g.scrollHeight; }); await new Promise(function (s) { setTimeout(s, 400); });
    var last = await pg.evaluate(function () { var n = Array.prototype.slice.call(document.querySelectorAll('.g-c')).filter(function (x) { return x.dataset.c === '1'; }); return n.length ? { r: Number(n[n.length - 1].dataset.r), t: n[n.length - 1].textContent } : null; });
    W.check('XP1', 'scroll-end', 'scrolling to the end renders the last rows (a cell of row ' + ROWS + ' reads ' + (ROWS * 10 + 0.5) + ')', last && last.r >= ROWS - 1 && (last.r !== ROWS || last.t === String(ROWS * 10 + 0.5)), last);
  });

  W.guard('XP1b', async function () {   // XP1b: the EDIT budget on the big sheet (inflate + patch + deflate + history + re-open, all in the page's own JS)
    await fresh(); await openFile(bigSheet(60000), 'big2.xlsx'); await clickCell(2, 2); await pg.keyboard.type('5'); await pg.keyboard.press('Enter'); await waitDepth(1);
    var ed = logs.filter(function (l) { return /§XLS-EDIT/.test(l); })[0] || '', ms = /ms=([\d.]+) msPerSheetMB=([\d.]+) heapMB=([\d.]+)/.exec(ed), open = logs.filter(function (l) { return /§XLS-OPEN/.test(l); })[0] || '', sb = /sheetBytes=(\d+)/.exec(open), zb = /zipBytes=(\d+)/.exec(ed);
    W.say('§XLS-BUDGET-EDIT sheetMB=' + (sb ? (sb[1] / 1048576).toFixed(1) : '?') + ' editMs=' + (ms && ms[1]) + ' msPerSheetMB=' + (ms && ms[2]) + ' heapMB=' + (ms && ms[3]) + ' heapMBperSheetMB=' + (ms && sb ? (ms[3] / (sb[1] / 1048576)).toFixed(2) : '?') + ' zipBytesAfter=' + (zb && zb[1]));
    W.check('XP1b', 'budget-edit-ms', 'one edit on the 16 MB sheet costs <= 250 ms per MB of sheet (the stated budget; Phase 0 node engine alone: ~60)', ms && Number(ms[2]) <= 250, ed.slice(0, 220));
    W.check('XP1b', 'budget-edit-heap', 'and the page still holds <= 10 MB of JS heap per MB of sheet after the edit (undo state kept)', ms && sb && ms[3] / (sb[1] / 1048576) <= 10, ed.slice(0, 220));
  });

  W.guard('XP2', async function () {   // XP2: click a cell, see its formula and value
    await fresh(); await openFile(FXB, 'fx.xlsx'); await clickCell(2, 4);
    var s = await pg.evaluate(function () { return { a: document.getElementById('addr').textContent, f: document.getElementById('fx-formula').textContent, v: document.getElementById('fx-value').textContent }; });
    W.check('XP2', 'formula', 'a click on D2 shows D2, its formula =B2*C2 and its value 5 (openpyxl: ' + orig.Data.D2.f + ' = ' + orig.Data.D2.v + ')', s.a === 'D2' && s.f === orig.Data.D2.f && s.v === String(orig.Data.D2.v), s);
    await clickCell(3, 2); s = await pg.evaluate(function () { return { a: document.getElementById('addr').textContent, f: document.getElementById('fx-formula').textContent, v: document.getElementById('fx-value').textContent }; });
    W.check('XP2', 'value', 'a click on B3 shows B3, no formula, value 20', s.a === 'B3' && s.f === '' && s.v === '20', s);
  });

  W.guard('XP3', async function () {   // XP3: real keys edit; nothing else moves
    await fresh(); await openFile(FXB, 'fx.xlsx'); var addr = function () { return pg.evaluate(function () { return document.getElementById('addr').textContent; }); };
    await clickCell(3, 2); await pg.keyboard.type('99'); await pg.keyboard.press('Enter'); await waitDepth(1);
    W.check('XP3', 'enter', 'typing 99 in B3 then Enter shows 99 in B3 and moves the cursor down to B4', (await dom(3, 2)) === '99' && (await addr()) === 'B4', { b3: await dom(3, 2), at: await addr() });
    await clickCell(4, 3); await pg.keyboard.type('5'); await pg.keyboard.press('Tab'); await waitDepth(2);
    W.check('XP3', 'tab', 'typing 5 in C4 then Tab shows 5 and moves right to D4', (await dom(4, 3)) === '5' && (await addr()) === 'D4', { c4: await dom(4, 3), at: await addr() });
    var d0 = (await info()).depth; await clickCell(2, 1); await pg.keyboard.type('zzz'); await pg.keyboard.press('Escape'); await new Promise(function (s) { setTimeout(s, 150); });
    W.check('XP3', 'esc', 'typing then Esc leaves A2 as it was and makes no change (depth unchanged)', (await dom(2, 1)) === 'Nut' && (await info()).depth === d0, { a2: await dom(2, 1), depth: (await info()).depth });
    await clickCell(5, 1); await pg.keyboard.press('ArrowRight'); var a1 = await addr(); await pg.keyboard.press('ArrowDown'); var a2 = await addr(); await pg.keyboard.press('ArrowLeft'); var a3 = await addr(); await pg.keyboard.press('ArrowUp'); var a4 = await addr();
    W.check('XP3', 'arrows', 'the arrow keys move A5 -> B5 -> B6 -> A6 -> A5', a1 === 'B5' && a2 === 'B6' && a3 === 'A6' && a4 === 'A5', [a1, a2, a3, a4]);
    await clickCell(5, 1); await pg.keyboard.type('Hello & <b>'); await pg.keyboard.press('Enter'); await waitDepth(3);
    await clickCell(2, 8); await pg.keyboard.type('true'); await pg.keyboard.press('Enter'); await waitDepth(4);
    await clickCell(3, 8); await pg.keyboard.type("'007"); await pg.keyboard.press('Enter'); await waitDepth(5);
    await clickCell(9, 8); await pg.keyboard.type('=B3+B2'); await pg.keyboard.press('Enter'); await waitDepth(6);
    await clickCell(4, 2); await pg.keyboard.press('Delete'); await waitDepth(7);
    var bytes = await download(); var after = py(['cells', tmp(bytes)]), chg = changedKeys(orig, after);
    W.check('XP3', 'oracle-values', 'openpyxl reads in the DOWNLOADED file: B3=99, C4=5, A5="Hello & <b>", H2=true, H3="007" (text), H9 =B3+B2, B4 empty', after.Data.B3.v === 99 && after.Data.C4.v === 5 && after.Data.A5.v === 'Hello & <b>' && after.Data.H2.v === true && after.Data.H3.v === '007' && after.Data.H3.t === 's' && /B3\+B2/.test(after.Data.H9.f) && !(after.Data.B4 && after.Data.B4.v !== null), { b3: after.Data.B3, c4: after.Data.C4, a5: after.Data.A5, h2: after.Data.H2, h3: after.Data.H3, h9: after.Data.H9, b4: after.Data.B4 });
    var allowed = ['Data!B3', 'Data!C4', 'Data!A5', 'Data!H2', 'Data!H3', 'Data!H9', 'Data!B4', 'Data!D3', 'Data!D4', 'Data!D6', 'Data!E6', 'Data!J1'];
    W.check('XP3', 'no-other-cell', 'every OTHER cell of all 3 sheets (value, formula, style) is unchanged: the changed cells are the 6 typed ones + B4 cleared + the formulas that depend on them', chg.every(function (k) { return allowed.indexOf(k) >= 0; }) && ['Data!B3', 'Data!C4', 'Data!A5', 'Data!H2', 'Data!H3', 'Data!H9', 'Data!B4'].every(function (k) { return chg.indexOf(k) >= 0; }), chg);
  });

  W.guard('XP4', async function () {   // XP4: dependents get fresh values, the rest are marked stale
    await fresh(); await openFile(FXB, 'fx.xlsx'); await clickCell(2, 2); await pg.keyboard.type('20'); await pg.keyboard.press('Enter'); await waitDepth(1);
    var d2 = await dom(2, 4), d6 = await dom(6, 4), st = await pg.evaluate(function () { return Array.prototype.slice.call(document.querySelectorAll('.g-c.stale')).map(function (n) { return XLS.state.view.name + '!' + String.fromCharCode(64 + Number(n.dataset.c)) + n.dataset.r; }); }), i = await info();
    W.check('XP4', 'dependents-on-screen', 'B2 10 -> 20 refreshes D2 (=B2*C2) to 10 and D6 (=SUM(D2:D5)) to 175 on screen', d2 === '10' && d6 === '175', { d2: d2, d6: d6 });
    W.check('XP4', 'stale-marked', 'the array formula J1 (outside the subset) is marked stale on screen and in the message, with its old value kept', st.indexOf('Data!J1') >= 0 && /stale/.test(i.status) && (await dom(1, 10)) === '30', { st: st, status: i.status });
    var bytes = await download(), after = py(['cells', tmp(bytes)]);
    W.check('XP4', 'bytes-have-cached-values', 'the downloaded file stores D2=10 and D6=175 as cached values (openpyxl, data_only) and keeps the formulas', after.Data.D2.v === 10 && after.Data.D6.v === 175 && after.Data.D2.f === '=B2*C2' && after.Data.D6.f === '=SUM(D2:D5)', { d2: after.Data.D2, d6: after.Data.D6 });
    var f = tmp(bytes), sf = tmp('', '.xlsx'), s = py(['strip', f, sf]), lo = LO.convert([sf]);
    if (!lo || !lo[0]) W.inconclusive('XP4', 'no LibreOffice Calc'); else { var grid = LO.csvGrid(lo[0]); W.check('XP4', 'libreoffice-recalc', 'LibreOffice, recalculating the downloaded file with its cached values stripped, gets D2=10 and D6=175', grid[1][3] === '10' && grid[5][3] === '175', { d2: grid[1][3], d6: grid[5][3] }); }
  });

  W.guard('XP5', async function () {   // XP5: undo / redo restore exact bytes
    await fresh(); await openFile(FXB, 'fx.xlsx'); var sha = function () { return pg.evaluate(function () { var b = XLS.bytes(), h = 0; return crypto.subtle.digest('SHA-256', b).then(function (d) { return Array.prototype.map.call(new Uint8Array(d), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }); }); };
    var s0 = await sha(); await clickCell(3, 2); await pg.keyboard.type('11'); await pg.keyboard.press('Enter'); await waitDepth(1); var s1 = await sha(); await pg.keyboard.type('22'); await pg.keyboard.press('Enter'); await waitDepth(2); var s2 = await sha();
    await pg.keyboard.down('Control'); await pg.keyboard.press('z'); await pg.keyboard.up('Control'); await waitDepth(1); var u1 = await sha();
    await pg.keyboard.down('Control'); await pg.keyboard.press('z'); await pg.keyboard.up('Control'); await waitDepth(0); var u0 = await sha();
    await pg.keyboard.down('Control'); await pg.keyboard.press('y'); await pg.keyboard.up('Control'); await waitDepth(1); var r1 = await sha();
    W.check('XP5', 'undo-bytes', 'Ctrl+Z twice returns the file to the sha256 of the original; once returns the state after the first edit', u1 === s1 && u0 === s0 && s0 !== s1 && s1 !== s2, { s0: s0.slice(0, 8), s1: s1.slice(0, 8), u1: u1.slice(0, 8), u0: u0.slice(0, 8) });
    W.check('XP5', 'redo-bytes', 'Ctrl+Y brings back exactly the first edit\'s bytes', r1 === s1, { r1: r1.slice(0, 8), s1: s1.slice(0, 8) });
    var orig0 = Buffer.from(await pg.evaluate(function () { return Array.from(XLS.original()); })); W.check('XP5', 'original-held', 'the original bytes held by the page equal the file that was opened (sha256 of the upload)', H.sha(orig0) === H.sha(FXB), {});
  });

  W.guard('XP6', async function () {   // XP6: the changed set, by python's own zip reader
    await fresh(); await openFile(FXB, 'fx.xlsx'); await clickCell(3, 2); await pg.keyboard.type('77'); await pg.keyboard.press('Enter'); await waitDepth(1);
    var bytes = await download(), d = rawDiff(FXB, bytes), i = await info();
    W.say('§XLS-CHANGED-SET python-modified=' + d.modified.join(',') + ' added=' + d.added.join(',') + ' identical=' + d.identical + ' testzip=' + d.testzip);
    var parts = ['xl/worksheets/sheet1.xml', 'xl/workbook.xml', '[Content_Types].xml', 'xl/_rels/workbook.xml.rels'].sort();
    W.check('XP6', 'exact-set', 'after ONE edit python\'s reader finds exactly these entries different: the edited sheet, workbook.xml (recalc flag + history sheet), [Content_Types].xml, workbook.xml.rels, and the NEW history sheet; every other entry raw-byte identical (charts, pivot, table, styles, drawing, strings...)', J(d.modified) === J(parts) && J(d.added) === J(['xl/worksheets/sheet4.xml']) && d.deleted.length === 0 && d.identical >= 14 && d.testzip === null, d);
    var m = /^Changed in your file: (.*)\. Everything else \((\d+) of (\d+) parts\) is byte-for-byte yours\.$/.exec(i.notice);
    W.check('XP6', 'notice-equals-python', 'the page\'s "Changed in your file" line names sheet1.xml (3 cells: the edit + the 2 formulas it feeds) and the same count of identical parts (' + d.identical + ') as python', m && /sheet1\.xml \(3 cells\)/.test(m[1]) && Number(m[2]) === d.identical && Number(m[3]) === d.identical + d.modified.length + d.added.length, i.notice);
  });

  W.guard('XP7', async function () {   // XP7: refusals are designed outcomes
    var chart = pkg('<?xml version="1.0"?><chartsheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"/>', [], { chartsheet: true });
    var tooBig = pkg(sheetXml('<row r="1048001"><c r="A1048001"><v>1</v></c></row>'));
    var cases = [['macro-enabled', FX.withParts(FXB, [{ name: 'xl/vbaProject.bin', data: Buffer.from('x') }])], ['legacy-xls-binary', FX.ole2(false)], ['password-encrypted', FX.ole2(true)], ['not-a-zip', Buffer.from('this is not a zip file at all, just text '.repeat(20))], ['not-a-worksheet', chart], ['sheet-full', tooBig]];
    for (var k = 0; k < cases.length; k++) {
      await fresh(); await openFile(cases[k][1], 'r' + k + '.xlsx'); var txt = await pg.evaluate(function () { return { t: document.getElementById('refusal').textContent, h: document.getElementById('refusal').hidden, open: document.getElementById('app').classList.contains('open') }; });
      var lg = logs.filter(function (l) { return /§XLS-REFUSED/.test(l); }).join('|');
      W.check('XP7', cases[k][0], cases[k][0] + ': refused with one plain sentence, a hand-off and "Your file has not been changed", and the grid is not shown', !txt.h && !txt.open && new RegExp('reason=' + cases[k][0]).test(lg) && /Not opened here\. .{20,}\. .* Your file has not been changed\./.test(txt.t) && txt.t.split('. ').length <= 6, { reason: lg.slice(0, 120), t: txt.t.slice(0, 200) });
    }
    await fresh(); var big = new Uint8Array(33 * 1048576); await pg.evaluate(function (n) { var dt = new DataTransfer(); dt.items.add(new File([new Uint8Array(n)], 'huge.xlsx')); var inp = document.getElementById('pick'); inp.files = dt.files; inp.dispatchEvent(new Event('change')); }, big.length); await new Promise(function (s) { setTimeout(s, 500); });
    var tb = await pg.evaluate(function () { return document.getElementById('refusal').textContent; });
    W.check('XP7', 'too-large', 'a 33 MiB file is refused too-large before it is read, with the hand-off', /beyond the light tier size bound/.test(tb) && /full spreadsheet app/.test(tb), tb.slice(0, 200));
    await fresh(); await openFile(FXB, 'fx.xlsx'); await pg.evaluate(function () { var t = Array.prototype.slice.call(document.querySelectorAll('.tab')).filter(function (b) { return b.textContent === 'Locked'; })[0]; t.click(); }); await new Promise(function (s) { setTimeout(s, 300); });
    var before = H.sha(Buffer.from(await pg.evaluate(function () { return Array.from(XLS.bytes()); }))); await clickCell(1, 1); await pg.keyboard.type('5'); await pg.keyboard.press('Enter'); await new Promise(function (s) { setTimeout(s, 500); });
    var after = H.sha(Buffer.from(await pg.evaluate(function () { return Array.from(XLS.bytes()); }))), rf = await pg.evaluate(function () { return { t: document.getElementById('refusal').textContent, d: XLS.info().depth }; });
    W.check('XP7', 'sheet-protected', 'typing in a protected sheet is refused ("this sheet is protected" + hand-off), nothing changes (same bytes, depth 0)', /protected/.test(rf.t) && /full spreadsheet app|unprotect/.test(rf.t) && before === after && rf.d === 0, { t: rf.t.slice(0, 160), d: rf.d });
  });

  W.guard('XP8', async function () {   // XP8: history
    await fresh(); await openFile(FXB, 'fx.xlsx'); await setWho('Tester'); var t0 = Date.now();
    await clickCell(3, 2); await pg.keyboard.type('99'); await pg.keyboard.press('Enter'); await waitDepth(1); var b1 = await download();
    await clickCell(4, 3); await pg.keyboard.type('7'); await pg.keyboard.press('Enter'); await waitDepth(2); var b2 = await download();
    await clickCell(5, 1); await pg.keyboard.type('Zed'); await pg.keyboard.press('Enter'); await waitDepth(3); var b3 = await download(); var t1 = Date.now();
    var d1 = rawDiff(FXB, b1), d12 = rawDiff(b1, b2);
    W.check('XP8', 'first-edit-four-parts', 'the FIRST edit creates the hidden history sheet and changes exactly FOUR parts for it: xl/workbook.xml (the <sheet>), xl/_rels/workbook.xml.rels, [Content_Types].xml and the NEW xl/worksheets/sheet4.xml (plus the edited sheet1.xml)', J(d1.added) === J(['xl/worksheets/sheet4.xml']) && ['xl/workbook.xml', 'xl/_rels/workbook.xml.rels', '[Content_Types].xml'].every(function (p) { return d1.modified.indexOf(p) >= 0; }), d1);
    W.say('§XLS-HISTORY-FOUR-PARTS added=' + d1.added.join(',') + ' modified=' + d1.modified.join(','));
    W.check('XP8', 'later-edit-two-parts', 'the SECOND edit changes only the edited sheet part and the history sheet part (python\'s reader), nothing else', J(d12.modified) === J(['xl/worksheets/sheet1.xml', 'xl/worksheets/sheet4.xml']) && !d12.added.length && !d12.deleted.length, d12);
    var hl = py(['histlines', tmp(b3)]), lines = hl.lines, ver = await SHX.verify(lines), ents = lines.map(function (l) { try { return JSON.parse(l); } catch (e) { return { payload: { ops: [{}] }, meta: {} }; } });
    W.check('XP8', 'sheet-hidden', 'openpyxl finds the history sheet very hidden, one entry per row', hl.present && hl.state === 'veryHidden' && lines.length === 3, { present: hl.present, state: hl.state, lines: lines.length });
    W.check('XP8', 'chain-verifies', 'the 3 entries read by openpyxl verify under erp/sheet_history.js (hash chain + payload digests)', ver.ok && ver.entries === 3, ver);
    var at = ents.map(function (e) { return Date.parse(e.at); });
    W.check('XP8', 'who-and-when', 'each entry names the typed name "Tester" and a time inside this run (recorded by the device clock)', ents.every(function (e) { return e.actor === 'Tester'; }) && at.every(function (t) { return t >= t0 - 2000 && t <= t1 + 2000; }), ents.map(function (e) { return [e.actor, e.at]; }));
    W.check('XP8', 'three-entries', 'three edits left three history lines in the downloaded file', lines.length === 3, lines.length); if (lines.length !== 3) return;
    var o1 = ents[0].payload.ops[0], o3 = ents[2].payload.ops[0];
    W.check('XP8', 'before-after', 'entry #1 records Data!B3 20 -> 99, entry #3 Data!A5 "Washer" -> "Zed" (before/after per cell, exactly)', o1.sheet === 'Data' && o1.cell === 'B3' && o1.before.v === 20 && o1.after.v === 99 && o3.cell === 'A5' && o3.before.v === 'Washer' && o3.after.v === 'Zed' && ents[0].payload.ops.length === 1, { o1: o1, o3: o3 });
    // the in-page panel: list + cell story
    await pg.click('#hist-open'); await new Promise(function (s) { setTimeout(s, 200); }); await clickCell(3, 2);
    var panel = await pg.evaluate(function () { return { n: document.querySelectorAll('#hist-list li').length, head: document.getElementById('hist-head').textContent, size: document.getElementById('hist-size').textContent, story: document.getElementById('hist-story').textContent }; });
    W.check('XP8', 'panel', 'the History panel lists 3 entries, says verified, shows the size line in KiB against the limits, and the story of B3 (#1 Tester: 20 -> 99)', panel.n === 3 && /verified/.test(panel.head) && /KiB of 512 KiB, 3 of 1000/.test(panel.size) && /#1 .*Tester: 20 .* 99/.test(panel.story), panel);
    // forged: a recorded value edited inside the history sheet of the downloaded file
    var PJ = function (l) { try { return JSON.parse(l); } catch (e) { return { meta: {}, payload: { ops: [] } }; } }; var forgedLines = lines.slice(); var e1 = PJ(forgedLines[0]); e1.payload.ops[0].after.v = 98; forgedLines[0] = J(e1);
    var SA = require('../../erp/sheet_addin/host_shim.js'), forgedBytes = XP.setHiddenSheet(b3, '_door_history', forgedLines.map(function (l) { return SA.splitLine(SA.escapeAstral(l), SA.CELL_LIMIT); })).bytes;
    await fresh(); await openFile(Buffer.from(forgedBytes), 'forged.xlsx'); var fi = await info(); await pg.click('#hist-open'); var fh = await pg.evaluate(function () { return document.getElementById('hist-head').textContent; });
    await clickCell(2, 2); await pg.keyboard.type('55'); await pg.keyboard.press('Enter'); await waitDepth(1); var fi2 = await info();
    W.check('XP8', 'forged-refused', 'a history whose recorded value was edited is NOT accepted: the panel says it does not verify, and the next edit is not recorded in it', fi.history.state === 'broken' && /does not verify/.test(fh) && fi2.history.entries === 3, { state: fi.history.state, head: fh.slice(0, 120), entries: fi2.history.entries });
    // rewind + checkpoint on the genuine file
    await fresh(); await openFile(Buffer.from(b3), 'three.xlsx'); await setWho('Tester2'); await pg.click('#hist-open'); await new Promise(function (s) { setTimeout(s, 200); });
    var li = await pg.$$('#hist-list li'); W.check('XP8', 'carried-history', 'a file saved with history opens with its 3 entries verified and continues the chain', (await info()).history.state === 'ok' && li.length === 3, await info());
    await pg.evaluate(function () { document.querySelector('#hist-list li[data-seq="1"]').click(); }); await pg.click('#hist-rewind'); await waitDepth(1);
    var i4 = await info(), l4 = (await pg.evaluate(function () { return XLS.historyLines(); })), l3 = lines;
    W.check('XP8', 'rewind-is-forward', 'Rewind to #1 makes a NEW entry #4 (4 lines); the first 3 lines are byte-identical to before; nothing is deleted', i4.history.lines === 4 && l4.slice(0, 3).every(function (l, k) { return l === l3[k]; }) && PJ(l4[3]).seq === 4, { lines: i4.history.lines });
    W.check('XP8', 'rewind-cells', 'after the rewind C4 and A5 are back to their values at #1 (C4 2, A5 Washer) and B3 stays 99 - read from the page', (await dom(4, 3)) === '2' && (await dom(5, 1)) === 'Washer' && (await dom(3, 2)) === '99', { c4: await dom(4, 3), a5: await dom(5, 1), b3: await dom(3, 2) });
    if (i4.history.lines !== 4) return;   // the rewind failed: the checkpoint steps below would act on a different history
    await pg.evaluate(function () { document.querySelector('#hist-list li[data-seq="3"]').click(); }); await pg.click('#hist-cp'); await new Promise(function (s) { setTimeout(s, 600); });
    var i5 = await info(), cpl = await pg.evaluate(function () { return XLS.historyLines(); }), vc = await SHX.verify(cpl), cp0 = PJ(cpl[0]);
    W.check('XP8', 'checkpoint', 'Checkpoint up to #3 squashes entries 1-3 into ONE first line carrying the head hash of #3 (meta.checkpoint) and the net change; #4 is kept and re-chained; the history verifies; 2 lines remain', cpl.length === 2 && vc.ok && cp0.meta && cp0.meta.checkpoint && cp0.meta.checkpoint.upTo === 3 && cp0.meta.checkpoint.headHash === ents[2].hash && cp0.meta.checkpoint.entries === 3 && PJ(cpl[1]).seq === 4 && PJ(cpl[1]).prev === cp0.hash, { lines: cpl.length, verify: vc, cp: cp0.meta.checkpoint });
    var rp = await pg.evaluate(function () { return Array.prototype.slice.call(document.querySelectorAll('#hist-list li')).map(function (x) { return x.dataset.seq; }); });
    var over = await pg.evaluate(function () { var a = XlsHistory.size(new Array(1001).fill('{}'), []), b = XlsHistory.size(['x'.repeat(600 * 1024)], []), c = XlsHistory.size(new Array(1000).fill('{}'), []); return { lines: a.over, bytes: b.over, edge: c.over }; });
    W.check('XP8', 'size-limit', 'the size rule flags a history over 1,000 lines or over 512 KiB (and not 1,000 lines exactly), so the page offers the checkpoint', over.lines === true && over.bytes === true && over.edge === false, over);
    W.check('XP8', 'size-line', 'the size line is shown against the budget (512 KiB / 1000 lines) and no entry of the squashed range is listed any more', rp.length === 2 && rp.indexOf('1') < 0 && rp.indexOf('2') < 0, rp);
  });

  W.guard('XP9', async function () {   // XP9: clean copy
    await fresh(); await openFile(sstBook(), 'sst.xlsx'); await setWho('Tester'); await clickCell(1, 1); await pg.keyboard.type('Brand new text'); await pg.keyboard.press('Enter'); await waitDepth(1); await clickCell(1, 3); await pg.keyboard.type('4'); await pg.keyboard.press('Enter'); await waitDepth(2);
    var withHist = await download(), clean = await download('#clean'), CL = tmp(clean), WH = tmp(withHist);
    var g1 = py(['grep', WH, 'SECRET-OLD-VALUE']), g2 = py(['grep', CL, 'SECRET-OLD-VALUE']), wbx = pyRaw(['part', CL, 'xl/workbook.xml']), cells = py(['cells', CL]), hl = py(['histlines', CL]);
    W.say('§XLS-CLEAN-COPY withHistory-grep=' + J(g1) + ' clean-grep=' + J(g2) + ' cleanLen=' + clean.length + ' withLen=' + withHist.length);
    W.check('XP9', 'control-leak-exists', 'CONTROL: the edited file WITH history still holds the overwritten text "SECRET-OLD-VALUE" (in sharedStrings.xml and in the history), so the clean copy has something to remove', g1.indexOf('xl/sharedStrings.xml') >= 0 && g1.length >= 2, g1);
    W.check('XP9', 'no-history-no-leftover', 'the clean copy has no _door_history sheet and the old text "SECRET-OLD-VALUE" is in NO part of it', !hl.present && g2.length === 0 && !/_door_history/.test(wbx), { present: hl.present, grep: g2 });
    W.check('XP9', 'clean-copy-content', 'the clean copy still has the edited content (A1 "Brand new text", B1 "keep me", C1 4, D1 =C1*2 cached 8) and opens in openpyxl', cells.S.A1.v === 'Brand new text' && cells.S.B1.v === 'keep me' && cells.S.C1.v === 4 && cells.S.D1.f === '=C1*2' && cells.S.D1.v === 8, cells.S);
    var lo = LO.convert([CL]); if (!lo || !lo[0]) W.inconclusive('XP9', 'no LibreOffice Calc'); else W.check('XP9', 'libreoffice-opens', 'LibreOffice Calc opens the clean copy and reads the same first row', /Brand new text,keep me,4,8/.test(lo[0]), lo[0].slice(0, 80));
    var rd = rawDiff(withHist, clean); W.check('XP9', 'other-parts-identical', 'against the edited file the clean copy differs only in the history sheet\'s registrations and part, the string table and (nothing else): ' + J(rd.modified) + ' deleted ' + J(rd.deleted), rd.modified.every(function (p) { return ['xl/workbook.xml', 'xl/_rels/workbook.xml.rels', '[Content_Types].xml', 'xl/sharedStrings.xml'].indexOf(p) >= 0; }) && rd.deleted.length === 1 && rd.testzip === null, rd);
  });

  W.guard('XP11', async function () {   // XP11: non-ASCII sheet name and text (found by the real corpus: a Cyrillic sheet name was double-encoded in the history)
    var NAME = '\u0422\u0430\u0431\u043b\u0438\u0446\u0430 & \u00e9', TXT = 'Za\u017c\u00f3\u0142\u0107 \u6c49\u5b57 \ud83d\ude00';
    await fresh(); await openFile(pkg(sheetXml('<row r="1"><c r="A1" t="s"><v>1</v></c><c r="B1"><v>2</v></c></row>'), [], { sheetName: NAME.replace(/&/g, '&amp;') }), 'uni.xlsx'); await setWho('M\u00fcller');
    var tab = await pg.evaluate(function () { return Array.prototype.map.call(document.querySelectorAll('.tab'), function (b) { return b.textContent; }); });
    await clickCell(1, 2); await pg.keyboard.type(TXT); await pg.keyboard.press('Enter'); await waitDepth(1); var bytes = await download();
    var hl = py(['histlines', tmp(bytes)]), v = await SHX.verify(hl.lines), e = hl.lines.length ? JSON.parse(hl.lines[0]) : { actor: '', payload: { ops: [{}] } }, cells = py(['cells', tmp(bytes)]);
    W.check('XP11', 'tab-name', 'the tab shows the non-ASCII sheet name exactly', tab.length === 1 && tab[0] === NAME, tab);
    W.check('XP11', 'history-verifies', 'the history of an edit on that sheet verifies (read back by openpyxl) and holds the sheet name, the typed name and the text exactly', v.ok && e.payload.ops[0].sheet === NAME && e.actor === 'M\u00fcller' && e.payload.ops[0].after.v === TXT, { v: v, sheet: e.payload.ops[0].sheet, actor: e.actor });
    W.check('XP11', 'cell-oracle', 'openpyxl reads B1 = the text, in the downloaded file', cells[NAME] && cells[NAME].B1.v === TXT, cells[NAME] && cells[NAME].B1);
  });

  W.guard('XP12', async function () {   // XP12: a workbook whose namespace is a PREFIX and whose relationship prefix is declared on a sheet element only (found by the real corpus: the new <sheet> had an unbound prefix)
    var wbx = '\ufeff<?xml version="1.0" encoding="utf-8"?><x:workbook xmlns:x="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><x:bookViews><x:workbookView /></x:bookViews><x:sheets><x:sheet name="S" sheetId="1" r:id="rId1" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" /></x:sheets></x:workbook>';
    await fresh(); await openFile(pkg(sheetXml('<row r="1"><c r="A1"><v>1</v></c></row>'), [], { wbXml: wbx }), 'pref.xlsx'); await clickCell(1, 1); await pg.keyboard.type('2'); await pg.keyboard.press('Enter'); await waitDepth(1); var bytes = await download();
    var wbo = pyRaw(['part', tmp(bytes), 'xl/workbook.xml']), hl = { present: false, lines: [] }, ver = { ok: false }; try { hl = py(['histlines', tmp(bytes)]); ver = hl.lines.length ? await SHX.verify(hl.lines) : { ok: false }; } catch (e) { /* a reader that cannot follow workbook.xml: the check below fails */ }
    var wellFormed = (function () { var o = cp.spawnSync(PY, ['-I', '-c', 'import sys,xml.etree.ElementTree as ET; ET.fromstring(sys.stdin.buffer.read())'], { input: Buffer.from(wbo, 'utf8'), encoding: 'utf8' }); return o.status === 0; })();
    W.check('XP12', 'workbook-well-formed', 'the edited workbook.xml is well-formed XML with every prefix bound (python ElementTree parses it) and still has its byte-order mark', wellFormed && /^\ufeff/.test(wbo), wbo.slice(0, 160));
    W.check('XP12', 'history-readable', 'the history sheet of that workbook is found by a reader that follows workbook.xml and its rels (python zipfile), very hidden, and verifies', hl.present && hl.state === 'veryHidden' && ver.ok, { hl: hl.present, state: hl.state, ver: ver });
  });

  W.guard('XP10', async function () {   // XP10: nothing leaves the page
    await fresh(); await openFile(FXB, 'fx.xlsx'); await clickCell(3, 2); await pg.keyboard.type('5'); await pg.keyboard.press('Enter'); await waitDepth(1); await download(); await download('#clean');
    var bad = reqLog.filter(function (q) { return q.m !== 'GET' || q.u.indexOf(origin) !== 0; }), uniq = Array.from(new Set(reqLog.map(function (q) { return q.u.replace(origin, ''); })));
    W.say('§XLS-REQUESTS count=' + reqLog.length + ' distinct=' + uniq.length + ' nonGetOrOtherOrigin=' + bad.length + ' files=' + uniq.filter(function (u) { return !/^blob:|^data:/.test(u); }).join(','));
    W.check('XP10', 'own-origin-get-only', 'every request the page made (open, edit, download, clean copy) was a GET to its own origin; none to any other host; none a POST/PUT', reqLog.length >= 8 && bad.length === 0, bad.slice(0, 3));
    var errs = logs.filter(function (l) { return /PAGEERROR|§XLS-ERROR/.test(l); }); W.check('XP10', 'no-page-errors', 'no page error or §XLS-ERROR during the whole run', errs.length === 0, errs.slice(0, 3));
    var swsrc = fs.readFileSync(path.join(ROOT, 'xls/sw.js'), 'utf8'), appsrc = fs.readFileSync(path.join(ROOT, 'xls/app.js'), 'utf8');
    W.check('XP10', 'no-send-code', 'the page\'s own code contains no network send: no XMLHttpRequest, sendBeacon, WebSocket or fetch( in app.js; sw.js fetches only e.request', !/XMLHttpRequest|sendBeacon|WebSocket|\bfetch\(/.test(appsrc) && (swsrc.match(/fetch\(/g) || []).length === 1 && /fetch\(e\.request\)/.test(swsrc), {});
  });
  var code = await W.main(null).catch(function (e) { W.say('§XLS-ERROR ' + (e && e.stack || e)); return 1; });
  await br.close(); srv.close();
  return code;
}
main().then(function (c) { if (!MUT && process.env.XLS_MUTANTS && !process.env.XLS_NO_MUTANT_SWEEP) { if (!H.runMutants('XLS', __filename, MUTANTS)) c = c || 1; } process.exit(c); }).catch(function (e) { console.log('§XLS-ERROR ' + (e && e.stack || e)); process.exit(1); });
