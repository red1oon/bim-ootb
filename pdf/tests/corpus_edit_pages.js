#!/usr/bin/env node
// ⚠ DO NOT REMOVE - the PUBLIC-CORPUS measure of E1 (bim-compiler prompts/PDF_EDITING_BASICS.md E1.4, case EP12). READ THE OUTPUT after every run. COUNTS ONLY on stdout: no file name, path or text is ever printed or kept
//   (the per-file record, keyed by a content hash, goes to the JSON file named on the command line). The files are NOT committed and NOT edited: the set is fetched from pdf/tests/corpus_public_manifest.json
//   (sha256-checked) into an empty folder outside any code dir; this script only reads it.
// THE ISSUE IT PROVES OR DISPROVES: made fixtures pass while real files break (SHEET_FRONT_DOOR §26.2, §26.3). On real multi-page PDFs, how many pages 2+ become editable, does page 1 behave exactly as before, and does one word
//   edited through the REAL page on such a page read back in poppler AND ghostscript as exactly that one word (the other pages unchanged)?
// Usage: node pdf/tests/corpus_edit_pages.js <old tree> <new tree> <folder of the public set> <out.json> [max pages examined per file = 6]
//   old tree = bim-ootb pinned to a COMMIT (git archive; never origin/main: the repo's bot auto-merges), new tree = the branch. Each is served and its pdf/index.html driven by headless Chromium.
'use strict';
var fs = require('fs'), path = require('path'), http = require('http'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
var OLD = process.argv[2], NEW = process.argv[3], DIR = process.argv[4], OUT = process.argv[5], CAP = Number(process.argv[6] || 6);
if (!OLD || !NEW || !DIR || !OUT) { console.error('usage: corpus_edit_pages.js <old tree> <new tree> <folder> <out.json> [max pages]'); process.exit(2); }
var puppeteer; try { puppeteer = require('puppeteer'); } catch (e) { puppeteer = require(path.join(process.env.HOME, 'bim-compiler', 'node_modules', 'puppeteer')); }
var TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'epgc_')), EMPTY = fs.mkdtempSync(path.join(os.tmpdir(), 'epgc_empty_')), sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); }, J = JSON.stringify;
var MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.pdf': 'application/pdf', '.css': 'text/css', '.md': 'text/plain' };
function serve(root) { return new Promise(function (res) { var srv = http.createServer(function (q, s) { var p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.indexOf(root) !== 0) { s.writeHead(403); return s.end(); } if (/\/$/.test(p)) p += 'index.html'; fs.readFile(p, function (e, b) { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); s.end(b); }); }); srv.listen(0, '127.0.0.1', function () { res(srv); }); }); }
function toks(t) { return String(t).split(/\s+/).filter(Boolean); }
function multiset(a) { var m = {}; a.forEach(function (t) { m[t] = (m[t] || 0) + 1; }); return m; }
function diffToks(before, after) { var b = multiset(before), a = multiset(after), removed = [], added = []; Object.keys(b).forEach(function (k) { for (var i = 0; i < b[k] - (a[k] || 0); i++) removed.push(k); }); Object.keys(a).forEach(function (k) { for (var i = 0; i < a[k] - (b[k] || 0); i++) added.push(k); }); return { removed: removed.sort(), added: added.sort() }; }
var seq = 0; function tmpFile(bytes) { var f = path.join(TMP, 'f' + (++seq) + '.pdf'); fs.writeFileSync(f, bytes); return f; }
function popplerText(f, p) { var o = cp.spawnSync('pdftotext', ['-raw', '-f', String(p), '-l', String(p), f, '-'], { encoding: 'utf8', maxBuffer: 1 << 27, timeout: 60000 }); return o.status === 0 ? o.stdout : null; }
function gsText(f, p) { var o = cp.spawnSync('gs', ['-q', '-dNOPAUSE', '-dBATCH', '-sDEVICE=txtwrite', '-dFirstPage=' + p, '-dLastPage=' + p, '-sOutputFile=-', f], { encoding: 'utf8', maxBuffer: 1 << 27, timeout: 90000 }); return o.status === 0 ? o.stdout : null; }
function pagesOf(f) { var o = cp.spawnSync('pdfinfo', [f], { encoding: 'utf8', timeout: 30000 }); return Number((/Pages:\s+(\d+)/.exec(o.stdout || '') || [])[1]) || 0; }
function norm(l) { return String(l || '').replace(/ ms=\d+/, '').replace(/ heapMB=-?\d+/, ''); }
function layerStats(l) { var g = function (k) { var m = new RegExp(' ' + k + '=(\\S+)').exec(l || ''); return m ? m[1] : null; }; return l ? { writable: Number(g('writableRuns')), locked: Number(g('locked')), cellTargets: Number(g('cellTargets')), runTargets: Number(g('runTargets')), file: g('file') } : null; }

async function drive(root, files, withEdit) {
  var srv = await serve(root), base = 'http://127.0.0.1:' + srv.address().port + '/pdf/index.html', rec = {};
  var br = await puppeteer.launch({ headless: 'new', userDataDir: path.join(TMP, 'prof' + (withEdit ? 'n' : 'o')), args: ['--no-sandbox', '--disable-gpu'] });
  for (var fi = 0; fi < files.length; fi++) {
    var f = files[fi], h = crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 12), o = rec[h] = { opened: false, crash: false, pages: 0, layers: {}, edit: null }, pg = null;
    try {
      pg = await br.newPage(); var logs = [], errs = []; await pg.setViewport({ width: 1400, height: 900 }); pg.on('console', function (m) { logs.push(m.text()); }); pg.on('pageerror', function (e) { errs.push(String(e).slice(0, 160)); });
      var cdp = await pg.target().createCDPSession(); await cdp.send('Browser.setDownloadBehavior', { behavior: 'deny' }).catch(function () {});
      var waitLog = async function (re, from, ms) { for (var t = 0; t < ms; t += 50) { var l = logs.slice(from).filter(function (x) { return re.test(x); })[0]; if (l) return l; await sleep(50); } return null; };
      await pg.goto(base, { waitUntil: 'load' }); await waitLog(/^§PDFED-BOOT/, 0, 10000);
      var r = await Promise.all([pg.waitForFileChooser(), pg.click('#b-open')]); await r[0].accept([f]);
      var op = await waitLog(/^§PDFED-OPEN /, 0, 60000); if (!op || !/ok=true/.test(op)) { o.openLine = op ? (/named=(\S+)/.exec(op) || [])[1] || 'refused' : 'timeout'; await pg.close(); continue; }
      o.opened = true; o.pages = Number((/ pages=(\d+)/.exec(op) || [])[1]); await waitLog(/^§EDSHEET-LAYER page=1/, 0, 30000); o.layers[1] = norm(logs.filter(function (x) { return /^§EDSHEET-LAYER page=1 /.test(x); })[0] || null);
      for (var p = 2; p <= Math.min(o.pages, CAP); p++) {
        var n = logs.length; await pg.evaluate(function (q) { var d = document.querySelector('.pg[data-p="' + q + '"]'); if (d) d.scrollIntoView({ block: 'start' }); }, p);
        var l = await waitLog(new RegExp('^§EDSHEET-LAYER page=' + p + ' '), n, withEdit ? 8000 : 900); o.layers[p] = l ? norm(l) : null; if (l) { var mm = / ms=(\d+)/.exec(l); if (mm) { o.ms = o.ms || []; o.ms.push(Number(mm[1])); } }
        var dom = await pg.evaluate(function (q) { return !!document.querySelector('.el-layer[data-page="' + q + '"]'); }, p); if ((!!l) !== dom) o.layers[p + 'domDisagree'] = true;
      }
      if (withEdit) {   // one word, through the page, on the first page 2+ whose layer offers a writable text target with a plain word
        var cand = null;
        for (var q = 2; q <= Math.min(o.pages, CAP) && !cand; q++) {
          var st = layerStats(o.layers[q]); if (!st || !(st.writable > 0) || st.file !== 'writable') continue;
          await pg.evaluate(function (z) { document.querySelector('.pg[data-p="' + z + '"]').scrollIntoView({ block: 'start' }); }, q); await sleep(900);
          cand = await pg.evaluate(function (z) {
            var S = window.PdfPage.state; if (!S.layer || S.layer.page !== z) return null;
            var list = S.layer.targets.list.filter(function (t) { return !t.lock && t.kind !== 'image' && !t.num && t.text; });
            for (var i = 0; i < list.length; i++) { var ws = list[i].text.split(/\s+/); for (var k = 0; k < ws.length; k++) if (/^[A-Za-z]{3,}$/.test(ws[k]) && list[i].text.split(/\s+/).filter(function (x) { return x === ws[k]; }).length === 1) return { page: z, id: list[i].id, text: list[i].text, word: ws[k] }; }
            return null;
          }, q);
          if (!cand) { o.edit = { page: q, outcome: 'no-plain-word-target' }; }
        }
        if (cand) {
          var orig = await pg.evaluate(function () { var u = window.PdfPage.state.bytes, s = ''; for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }), origBytes = Buffer.from(orig, 'base64'), fo = tmpFile(origBytes);
          var sel = '.el-layer[data-page="' + cand.page + '"] .el-t[data-id="' + cand.id + '"]', n2 = logs.length, newText = cand.text.replace(cand.word, 'Edited');
          await pg.$eval(sel, function (e) { e.scrollIntoView({ block: 'center' }); }); await sleep(200); var c = await pg.$eval(sel, function (e) { var b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
          await pg.mouse.click(c.x, c.y, { clickCount: 2 }); var opened = await pg.waitForSelector('.el-ed input', { timeout: 4000 }).then(function () { return true; }, function () { return false; });
          if (!opened) o.edit = { page: cand.page, outcome: 'editor-not-opened' };
          else {
            await pg.$eval('.el-ed input', function (i) { i.select(); }); await pg.keyboard.type(newText); await pg.keyboard.press('Enter');
            var el = await waitLog(/^§EDSHEET-EDIT /, n2, 30000);
            if (!el) o.edit = { page: cand.page, outcome: 'no-answer' };
            else if (!/ ok=true/.test(el)) o.edit = { page: cand.page, outcome: 'refused', reason: (/reason=(\S+)/.exec(el) || [])[1] };
            else {
              var got = await pg.evaluate(function () { var u = window.PdfPage.state.bytes, s = ''; for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }), f1 = tmpFile(Buffer.from(got, 'base64')), np = pagesOf(fo), res = { page: cand.page, outcome: 'written', sub: / sub=\S+>/.test(el) && !/ sub=none/.test(el), readers: {} };
              [['poppler', popplerText], ['gs', gsText]].forEach(function (rd) {
                var ok = true, wrongPages = 0, expected = null, a = rd[1](fo, cand.page), b = rd[1](f1, cand.page);
                if (a == null || b == null) { res.readers[rd[0]] = 'unreadable'; return; }
                expected = J(diffToks(toks(a), toks(b))) === J({ removed: [cand.word], added: ['Edited'] });
                for (var pp = 1; pp <= Math.min(np, 12); pp++) { if (pp === cand.page) continue; var x = rd[1](fo, pp), y = rd[1](f1, pp); if (x == null || y == null) continue; if (x !== y) wrongPages++; }
                res.readers[rd[0]] = expected && !wrongPages ? 'agree' : 'DISAGREE'; if (!(expected && !wrongPages)) { res.why = res.why || {}; res.why[rd[0]] = { expected: expected, wrongPages: wrongPages }; }
              });
              o.edit = res;
            }
          }
        }
      }
      o.errors = errs.filter(function (e) { return !/serviceWorker|ERR_/.test(e); }).length; if (o.errors) o.crash = true;
      await pg.close();
    } catch (e) { o.crash = true; o.crashWhy = String(e && e.message || e).slice(0, 100); try { if (pg) await pg.close(); } catch (e2) { /* gone */ } }
  }
  await br.close(); srv.close(); return rec;
}

(async function () {
  var files = fs.readdirSync(DIR).filter(function (x) { return /\.pdf$/i.test(x); }).sort().map(function (x) { return path.join(DIR, x); });
  console.log('§EPGC-START files=' + files.length + ' cap=' + CAP);
  var old = await drive(OLD, files, false), nw = await drive(NEW, files, true);
  fs.writeFileSync(OUT, J({ old: old, nw: nw }));
  var hs = Object.keys(nw), c = { files: hs.length, opened: 0, openedOld: 0, multi: 0, pages2plus: 0, editableOld: 0, editableNew: 0, filesNewlyEditable: 0, page1Differs: 0, page1Same: 0, crashesOld: 0, crashesNew: 0, domDisagree: 0, refusedReasons: {}, notOpened: {} };
  var e = { tried: 0, written: 0, agreeBoth: 0, disagree: 0, unreadable: 0, refusedByName: {}, noTarget: 0, editorNotOpened: 0, noAnswer: 0, sub: 0 };
  hs.forEach(function (h) {
    var a = old[h], b = nw[h]; if (a.crash) c.crashesOld++; if (b.crash) c.crashesNew++; if (a.opened) c.openedOld++;
    if (!b.opened) { c.notOpened[b.openLine || '?'] = (c.notOpened[b.openLine || '?'] || 0) + 1; return; } c.opened++;
    if (a.layers[1] !== b.layers[1]) c.page1Differs++; else c.page1Same++;
    if (b.pages >= 2) c.multi++; var newly = false;
    for (var p = 2; p <= Math.min(b.pages, CAP); p++) {
      c.pages2plus++; var so = layerStats(a.layers[p]), sn = layerStats(b.layers[p]); if (b.layers[p + 'domDisagree']) c.domDisagree++;
      if (so && so.writable > 0 && so.file === 'writable') c.editableOld++;
      if (sn && sn.writable > 0 && sn.file === 'writable') { c.editableNew++; if (!(so && so.writable > 0)) newly = true; } else if (sn && sn.file && sn.file !== 'writable') c.refusedReasons[sn.file] = (c.refusedReasons[sn.file] || 0) + 1;
    }
    if (newly) c.filesNewlyEditable++;
    var ed = b.edit; if (!ed) return; e.tried++;
    if (ed.outcome === 'written') { e.written++; if (ed.sub) e.sub++; var r = Object.values(ed.readers); if (r.every(function (x) { return x === 'agree'; })) e.agreeBoth++; else if (r.some(function (x) { return x === 'DISAGREE'; })) e.disagree++; else e.unreadable++; }
    else if (ed.outcome === 'refused') e.refusedByName[ed.reason || '?'] = (e.refusedByName[ed.reason || '?'] || 0) + 1; else if (ed.outcome === 'no-plain-word-target') e.noTarget++; else if (ed.outcome === 'editor-not-opened') e.editorNotOpened++; else e.noAnswer++;
  });
  var allMs = []; hs.forEach(function (h) { (nw[h].ms || []).forEach(function (v) { allMs.push(v); }); }); allMs.sort(function (x, y) { return x - y; }); c.layerMs = { n: allMs.length, p50: allMs[Math.floor(allMs.length / 2)] || 0, p95: allMs[Math.floor(allMs.length * 0.95)] || 0, max: allMs[allMs.length - 1] || 0 };
  console.log('§EPGC-COUNTS ' + J(c)); console.log('§EPGC-EDIT ' + J(e));
  var bad = c.crashesNew + e.disagree + c.page1Differs + c.domDisagree + e.noAnswer;
  console.log('§EPGC-VERDICT ' + (!c.opened ? 'INCONCLUSIVE nothing was opened' : bad ? 'FAIL' : 'PASS') + ' files=' + c.files + ' newlyEditableFiles=' + c.filesNewlyEditable + ' crashes=' + c.crashesNew + ' disagree=' + e.disagree + ' page1Differs=' + c.page1Differs);
  try { fs.rmSync(TMP, { recursive: true, force: true }); fs.rmSync(EMPTY, { recursive: true, force: true }); } catch (x) { /* tmp */ }
  process.exit(bad || !c.opened ? 1 : 0);
})().catch(function (e) { console.log('§EPGC-VERDICT FAIL crash ' + String(e && e.stack || e).slice(0, 400)); process.exit(1); });
