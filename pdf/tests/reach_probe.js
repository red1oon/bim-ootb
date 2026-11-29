// R-A reach probe (SHEET_FRONT_DOOR §36). NUMBERS ONLY on stdout; the per-file record is keyed by a content hash (no name, path or text).
// Run: node pdf/tests/reach_probe.js <bim-ootb tree> <a|b> <out.json> [folder of the public set]    a = PDFs under the home folder (deduped by content), b = the public set (pdf/tests/corpus_public_manifest.json)
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
if (!global.crypto || !global.crypto.subtle) global.crypto = crypto.webcrypto;
var ROOT = process.argv[2], SET = process.argv[3], OUT = process.argv[4]; if (!ROOT || !SET || !OUT) { console.error('usage'); process.exit(2); }
var pdfjs = require(path.join(ROOT, 'modeller/lib/pdfjs/pdf.min.js')); pdfjs.GlobalWorkerOptions.workerSrc = path.join(ROOT, 'modeller/lib/pdfjs/pdf.worker.min.js');
var PO = require(path.join(ROOT, 'pdf/pdf_open.js')), RR = require(path.join(ROOT, 'pdf/report_reader.js')), DM = require(path.join(ROOT, 'pdf/door_marks.js')), SD = require(path.join(ROOT, 'erp/sheet_door.js'));
var quiet = console.log; console.log = function () {};
var files;
if (SET === 'a') {
  var find = cp.spawnSync('find', [os.homedir(), '-xdev', '-type', 'f', '-iname', '*.pdf', '-size', '+0', '-not', '-path', '*/node_modules/*', '-not', '-path', '*/.git/*', '-not', '-path', '*/.cache/*', '-not', '-path', '*/.npm/*', '-not', '-path', '*/.claude/*', '-not', '-path', '/tmp/*'], { encoding: 'utf8', maxBuffer: 64 << 20 });
  files = find.stdout.split('\n').filter(Boolean).filter(function (f) { return !/\/(corpus|tests?|fixtures?)\//i.test(f) && f.indexOf('/tmp/') !== 0; });
} else {
  var base = process.argv[5] || '/tmp/wt-reader-ra/corpus_public', find2 = cp.spawnSync('find', [base, '-type', 'f', '-name', '*.pdf'], { encoding: 'utf8' }); files = find2.stdout.split('\n').filter(Boolean).sort();
}
var seen = {}, real = [];
files.forEach(function (f) { try { var st = fs.statSync(f); if (st.size > 80 * 1048576) return; var h = crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex'); if (!seen[h]) { seen[h] = 1; real.push([f, h]); } } catch (e) { /* unreadable */ } });
function withTimeout(p, ms) { return new Promise(function (res, rej) { var t = setTimeout(function () { rej(new Error('timeout')); }, ms); p.then(function (v) { clearTimeout(t); res(v); }, function (e) { clearTimeout(t); rej(e); }); }); }
var rec = {};
(async function () {
  for (var i = 0; i < real.length; i++) {
    var h = real[i][1], o = rec[h] = { opened: false }, bytes = new Uint8Array(fs.readFileSync(real[i][0])), r;
    try { r = await withTimeout(PO.open(pdfjs, bytes, { textLater: true, keep: true }), 45000); if (!r.ok) continue; await withTimeout(r.readPage(1), 45000); } catch (e) { continue; }
    if (r.doc) { try { await r.doc.destroy(); } catch (e) { /* gone */ } }
    o.opened = true; var items = r.items[0] || []; o.text = items.length > 0; if (!items.length) continue;
    var txt = items.map(function (it) { return it.s || ''; }).join(' '); o.doc = /\b(tax invoice|invoice|receipt|quotation|statement of account|purchase order|delivery order|credit note|debit note|bill to|amount due|grand total|sub ?total|rechnung)\b/i.test(txt);
    var R = RR.read(r.items, { page: 1 }), cells = Object.keys(R.sheet); o.style = R.style || 'dot'; o.table = cells.length > 0; if (!o.table) continue;   // style: the reader's per-document number style (R-A2); the pinned baseline has none = dot
    o.sheetHash = crypto.createHash('sha1').update(JSON.stringify([R.sheet, R.map, R.verdict, R.reason, R.checks])).digest('hex');
    o.cells = {}; cells.forEach(function (a) { var k = R.sheet[a]; o.cells[a] = [k.t, k.t === 'n' ? k.v : 0, k.cur || k.unit ? 1 : 0, R.style === 'comma' && RR.parseNum(k.text, 'comma') ? 1 : 0].join('|'); });   // type, value (numbers only), has mark: no text
    o.cur = cells.filter(function (a) { return R.sheet[a].cur; }).length; o.verdict = R.verdict;
    o.units = cells.filter(function (a) { return R.sheet[a].unit; }).length; o.mergedSplit = (R.stats && R.stats.mergedSplit) || 0; o.mergedKept = (R.stats && R.stats.mergedKept) || 0;   // R-B (SHEET_FRONT_DOOR 36.3): unit cells, split collisions, merged figures kept as text
    o.byBox = {}; cells.forEach(function (a) { var k = R.sheet[a], m = R.map[a]; if (m) o.byBox[m.box.map(function (v) { return Math.round(v); }).join(',')] = [k.t, k.t === 'n' ? k.v : 0].join('|'); });   // the same cells keyed by where they sit on the page (a split can shift the column letters right of it; the box does not move)
    var byCol = {}; cells.forEach(function (a) { var m = /^([A-Z]+)(\d+)$/.exec(a); if (R.sheet[a].t === 'n') byCol[m[1]] = (byCol[m[1]] || 0) + 1; });
    o.numCols = Object.keys(byCol).filter(function (c) { return byCol[c] >= 2; }).length; o.numCells = cells.filter(function (a) { return R.sheet[a].t === 'n'; }).length;
    o.sumsOk = R.checks.filter(function (c) { return c.kind === 'SUM' && c.ok; }).length;
    var s = null; try { s = DM.suggest(SD, R); } catch (e) { s = null; } o.suggest = !!s;
  }
  var hs = Object.keys(rec), T = { mixedRefused: 0, comma: 0, dot: 0, undecided: 0, N: hs.length, notOpened: 0, noText: 0, table: 0, tableNumCol: 0, tableNoNumbers: 0, addsUp: 0, doesNot: 0, inconclusive: 0, suggest: 0, reached: 0, docs: 0, docTable: 0, docNumCol: 0, docAddsUp: 0, docInconclusive: 0, docSuggest: 0 };
  hs.forEach(function (h) { var o = rec[h]; if (!o.opened) { T.notOpened++; return; } if (!o.text) { T.noText++; return; } if (o.doc) T.docs++; if (!o.table) return; T.table++; if (o.doc) T.docTable++; if (o.numCols >= 1) { T.tableNumCol++; if (o.doc) T.docNumCol++; } if (o.numCells === 0) T.tableNoNumbers++; if (o.verdict === 'ADDS_UP') { T.addsUp++; if (o.doc) T.docAddsUp++; } else if (o.verdict === 'DOES_NOT_ADD_UP') T.doesNot++; else { T.inconclusive++; if (o.doc) T.docInconclusive++; } if (o.suggest) { T.suggest++; if (o.doc) T.docSuggest++; } if (o.cur || o.style === 'comma') T.reached++; });
  hs.forEach(function (h) { var o = rec[h]; T.units = (T.units || 0) + (o.units || 0); T.mergedSplit = (T.mergedSplit || 0) + (o.mergedSplit || 0); T.mergedKept = (T.mergedKept || 0) + (o.mergedKept || 0); if (o.units || o.mergedSplit) T.reachedRB = (T.reachedRB || 0) + 1; if (o.style === 'mixed-refused') T.mixedRefused = (T.mixedRefused || 0) + 1; if (o.style === 'comma') T.comma = (T.comma || 0) + 1; if (o.style === 'dot') T.dot = (T.dot || 0) + 1; if (o.style === 'undecided') T.undecided = (T.undecided || 0) + 1; });
  fs.writeFileSync(OUT, JSON.stringify(rec));
  console.log = quiet; quiet('§RA set=' + SET + ' tree=' + path.basename(ROOT) + ' ' + Object.keys(T).map(function (k) { return k + '=' + T[k]; }).join(' '));
  process.exit(0);
})().catch(function (e) { console.log = quiet; quiet('§RA FAIL ' + (e && e.message)); process.exit(1); });
