#!/usr/bin/env node
// ⚠ DO NOT REMOVE - the PUBLIC-CORPUS measure of E4 (bim-compiler prompts/PDF_EDITING_BASICS.md E4.4a, case FF11). READ THE OUTPUT after every run. COUNTS ONLY on stdout: no file name, path or text is ever printed
//   (the per-file record, keyed by a content hash, goes to the JSON file named on the command line). The files are NOT committed and NOT edited: they are fetched with pdf/tests/corpus_forms_fetch.js from
//   pdf/tests/corpus_public_manifest.json and pdf/tests/corpus_forms_manifest.json (sha256-checked) into empty folders outside any code dir; this script only reads them.
// THE ISSUE IT PROVES OR DISPROVES: made forms pass while real forms break (SHEET_FRONT_DOOR §26.2, §26.3). On real PDFs: how many carry a form, of which kinds, how many are fill-able vs refused (which reason), and does ONE field filled
//   with a value of its kind read back by TWO independent readers (pdfminer /V /AS, pdf.js fieldValue) and DRAW in poppler (the widget's rect differs, nothing outside it does)?
// Usage: node pdf/tests/corpus_forms.js <folder> [<folder> ...] <out.json>
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
if (!global.crypto || !global.crypto.subtle) global.crypto = crypto.webcrypto;
var args = process.argv.slice(2), OUT = args.pop(), DIRS = args; if (!OUT || !DIRS.length) { console.error('usage: corpus_forms.js <folder> [<folder> ...] <out.json>'); process.exit(2); }
var ROOT = path.join(__dirname, '..', '..'), PF = require(path.join(ROOT, 'pdf/forms.js')), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'ffc_')), EMPTY = fs.mkdtempSync(path.join(os.tmpdir(), 'ffc_empty_'));
var pdfjs = require(path.join(ROOT, 'modeller/lib/pdfjs/pdf.min.js')); pdfjs.GlobalWorkerOptions.workerSrc = path.join(ROOT, 'modeller/lib/pdfjs/pdf.worker.min.js');
var PAGE = process.env.FFC_PAGE === '1', http = require('http');
var REAL = console.log.bind(console), CAP = []; console.log = function (s) { CAP.push(String(s)); };   // the shipped § lines are kept, counted at the end
var J = JSON.stringify;
var MINER = 'import sys, json\nfrom pdfminer.pdfparser import PDFParser\nfrom pdfminer.pdfdocument import PDFDocument\nfrom pdfminer.pdftypes import resolve1\nfrom pdfminer.psparser import PSLiteral\nfrom pdfminer.utils import decode_text\n' +
  'def val(x):\n x = resolve1(x)\n if isinstance(x, PSLiteral): return "/" + str(x.name)\n if isinstance(x, bytes): return decode_text(x)\n if isinstance(x, list): return [val(i) for i in x]\n if x is None or isinstance(x, (int, float, str, bool)): return x\n return "?"\n' +
  'out = {}\ndup = {}\ndef walk(f, prefix, depth):\n f = resolve1(f)\n if not isinstance(f, dict) or depth > 32: return\n t = f.get("T")\n name = (prefix + "." if prefix else "") + decode_text(resolve1(t)) if t is not None else prefix\n kids = resolve1(f.get("Kids"))\n if kids and any(isinstance(resolve1(k), dict) and "T" in resolve1(k) for k in kids):\n  for k in kids: walk(k, name, depth + 1)\n  return\n' +
  ' ws = kids if kids else [f]\n if name in out: dup[name] = 1\n out[name] = {"V": val(f.get("V")) if "V" in f else None, "AS": [val(resolve1(w).get("AS")) if isinstance(resolve1(w), dict) and "AS" in resolve1(w) else None for w in ws]}\n' +
  'doc = PDFDocument(PDFParser(open(sys.argv[1], "rb")))\nfor f in resolve1(doc.catalog["AcroForm"])["Fields"]: walk(f, "", 0)\nprint(json.dumps({"f": out, "dup": list(dup)}))';
function miner(f) { var o = cp.spawnSync('python3', ['-c', MINER, f], { encoding: 'utf8', maxBuffer: 1 << 28, cwd: EMPTY, timeout: 60000 }); try { return JSON.parse(o.stdout); } catch (e) { return null; } }
async function pdfjsOf(bytes, name) {
  var d = await pdfjs.getDocument({ data: new Uint8Array(bytes), verbosity: 0 }).promise, out = [];
  try { for (var p = 1; p <= d.numPages; p++) { var an = await (await d.getPage(p)).getAnnotations(); an.forEach(function (a) { if (a.subtype === 'Widget' && a.fieldName === name) out.push({ value: a.fieldValue, buttonValue: a.buttonValue, exportValue: a.exportValue }); }); } } finally { await d.destroy(); }
  return out;
}
function pgm(f) { var b = fs.readFileSync(f), m = /^P5\s+(?:#[^\n]*\n\s*)?(\d+)\s+(\d+)\s+255\s/.exec(b.toString('latin1', 0, 80)); return m ? { w: +m[1], h: +m[2], px: b.subarray(m[0].length) } : null; }
function gsRaster(f, p) { var out = path.join(TMP, 'g' + (++seq) + '.pgm'); var o = cp.spawnSync('gs', ['-q', '-dNOPAUSE', '-dBATCH', '-sDEVICE=pgmraw', '-r72', '-dFirstPage=' + p, '-dLastPage=' + p, '-sOutputFile=' + out, f], { timeout: 90000 }); if (o.status !== 0 || !fs.existsSync(out)) return null; var r = pgm(out); fs.unlinkSync(out); return r; }
function gsDiff(fo, ff, p, rects) { return pixDiff(gsRaster(fo, p), gsRaster(ff, p), rects); }
var seq = 0; function raster(f, p) { var base = path.join(TMP, 'r' + (++seq)); var o = cp.spawnSync('pdftoppm', ['-gray', '-r', '72', '-f', String(p), '-l', String(p), f, base], { timeout: 60000 }); if (o.status !== 0) return null; var fn = fs.readdirSync(TMP).filter(function (x) { return x.indexOf(path.basename(base) + '-') === 0; })[0]; if (!fn) return null; var r = pgm(path.join(TMP, fn)); fs.unlinkSync(path.join(TMP, fn)); return r; }
function pixDiff(a, b, rects) { var pad = 3, inside = 0, outside = 0; if (!a || !b || a.w !== b.w || a.h !== b.h) return null; for (var y = 0; y < a.h; y++) for (var x = 0; x < a.w; x++) if (a.px[y * a.w + x] !== b.px[y * b.w + x]) { if (rects.some(function (r) { return x >= r[0] - pad && x <= r[2] + pad && y >= r[1] - pad && y <= r[3] + pad; })) inside++; else outside++; } return { inside: inside, outside: outside }; }   // the rects: every widget of the filled field on that page (a field may be drawn in several places)
function candidate(L, kind) {   // (a blank option draws nothing: it is never the value to prove with)   // one field of this kind to fill and a value of its kind: the first fillable field of the kind
  var order = [kind];
  for (var k = 0; k < order.length; k++) {
    var f = L.fields.filter(function (x) { return x.kind === order[k] && !x.lock && x.widgets.some(function (w) { return w.rect && !w.hidden && w.rect[2] - w.rect[0] > 4 && w.rect[3] - w.rect[1] > 4; }); })[0]; if (!f) continue;
    var v; if (f.kind === 'text') v = 'Edited'.slice(0, f.maxLen > 0 ? f.maxLen : 6); else if (f.kind === 'checkbox') v = !f.value; else if (f.kind === 'radio') v = f.states.filter(function (s) { return s !== f.value; })[0]; else { var o = f.options.filter(function (x) { return x.display.trim() && x.value.trim() && (f.multi ? (f.value || []).indexOf(x.value) < 0 : x.value !== f.value); })[0]; v = o ? (f.multi ? [o.value] : o.value) : null; }
    if (v === null || v === undefined || v === '') continue; return { f: f, v: v };
  }
  return null;
}

// ── the page pass (FFC_PAGE=1): the same fills through the REAL pdf/index.html (headless Chromium): a real typing / click on the control, then the page's own bytes read by pdfminer ──
function serve() {
  var MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.pdf': 'application/pdf', '.css': 'text/css', '.md': 'text/plain' };
  var srv = http.createServer(function (q, s) { var u = decodeURIComponent(q.url.split('?')[0]), p = path.join(ROOT, u); if (p.indexOf(ROOT) !== 0) { s.writeHead(403); return s.end(); } if (/\/$/.test(p)) p += 'index.html'; fs.readFile(p, function (e, b) { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); s.end(b); }); });
  return new Promise(function (r) { srv.listen(0, '127.0.0.1', function () { r(srv); }); });
}
async function pagePass(items, rec) {
  var puppeteer; try { puppeteer = require('puppeteer'); } catch (e) { try { puppeteer = require(path.join(process.env.HOME, 'bim-compiler', 'node_modules', 'puppeteer')); } catch (e2) { return { skipped: 'no puppeteer' }; } }
  var P = { tried: 0, opened: 0, controlFound: 0, committed: 0, agree: 0, disagree: 0, refusedInPage: {}, noControl: 0, dupName: 0, openRefused: 0, timeout: 0, crashes: 0, byKind: {}, ms: { n: 0, p50: 0, p95: 0, max: 0 } }, ms = [];
  var srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port + '/pdf/index.html', sleep = function (m) { return new Promise(function (r) { setTimeout(r, m); }); };
  var br = await puppeteer.launch({ headless: 'new', userDataDir: path.join(TMP, 'prof'), args: ['--no-sandbox', '--disable-gpu'] });
  for (var i = 0; i < items.length; i++) {
    var it = items[i], pg = null, q = rec[it.h].page = rec[it.h].page || {};
    if (it.dupName) { P.dupName++; continue; }
    P.tried++; var t0 = Date.now();
    try {
      pg = await br.newPage(); var logs = []; await pg.setViewport({ width: 1400, height: 900 }); pg.on('console', function (m) { logs.push(m.text()); });
      var waitLog = async function (re, from, ms2) { for (var t = 0; t < ms2; t += 50) { var l = logs.slice(from).filter(function (x) { return re.test(x); })[0]; if (l) return l; await sleep(50); } return null; };
      await pg.goto(base, { waitUntil: 'load' }); await waitLog(/^§PDFED-BOOT/, 0, 10000);
      var fp = path.join(TMP, 'p' + i + '.pdf'); fs.writeFileSync(fp, it.bytes); var r = await Promise.all([pg.waitForFileChooser(), pg.click('#b-open')]); await r[0].accept([fp]);
      var op = await waitLog(/^§PDFED-OPEN /, 0, 90000); if (!op || !/ok=true/.test(op)) { P.openRefused++; q[it.kind] = 'open-refused'; await pg.close(); continue; } P.opened++;
      await waitLog(/^§FORM-LAYER page=1/, 0, 60000);
      var n = logs.length; await pg.evaluate(function (p) { window.PdfPage.go(p); }, it.page); for (var tw = 0; tw < 60000; tw += 100) { var ready = await pg.evaluate(function (p) { var l = document.querySelector('.ff-layer'); return !!l && Number(l.dataset.page) === p; }, it.page); if (ready) break; await sleep(100); } await sleep(200);   // the form layer of that page is in the DOM (page 1 needs no wait: it is already there)
      var has = await pg.evaluate(function (name, kind, p) { var e = Array.prototype.filter.call(document.querySelectorAll('.ff-layer .ff-c'), function (x) { return x.dataset.field === name && Number(x.dataset.page) === p && !x.dataset.lock; })[0]; if (!e) return null; e.scrollIntoView({ block: 'center' }); e.setAttribute('data-ffc', '1'); return e.tagName; }, it.name, it.kind, it.page);
      if (!has) { P.noControl++; q[it.kind] = 'no-control'; await pg.close(); continue; } P.controlFound++; await sleep(150);
      n = logs.length;
      if (it.kind === 'text') { await pg.evaluate(function () { var e = document.querySelector('[data-ffc]'); e.focus(); e.select(); }); await pg.keyboard.type(String(it.value)); if (has === 'TEXTAREA') await pg.evaluate(function () { document.querySelector('[data-ffc]').blur(); }); else await pg.keyboard.press('Enter'); }
      else { var c = await pg.evaluate(function () { var b = document.querySelector('[data-ffc]').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }); await pg.mouse.click(c.x, c.y); }
      var fl = await waitLog(/^§FORM-FILL-PAGE field=/, n, 30000);
      if (!fl) { P.timeout++; q[it.kind] = 'timeout'; await pg.close(); continue; }
      if (!/ok=true/.test(fl)) { var rs = (/reason=(\S+)/.exec(fl) || [])[1] || '?'; P.refusedInPage[rs] = (P.refusedInPage[rs] || 0) + 1; q[it.kind] = 'refused:' + rs; await pg.close(); continue; }
      P.committed++; P.byKind[it.kind] = (P.byKind[it.kind] || 0) + 1;
      var b64 = await pg.evaluate(function () { var u = window.PdfPage.state.bytes, s = ''; for (var k = 0; k < u.length; k += 8192) s += String.fromCharCode.apply(null, u.subarray(k, k + 8192)); return btoa(s); }), out = path.join(TMP, 'pn' + i + '.pdf'); fs.writeFileSync(out, Buffer.from(b64, 'base64'));
      var m = miner(out), mr = m && m.f[it.name], want = it.kind === 'checkbox' ? '/' + (it.value ? it.on : 'Off') : it.value, got = mr ? mr.V : undefined, okv = got === want;
      if (okv) { P.agree++; q[it.kind] = 'agree'; } else { P.disagree++; q[it.kind] = 'disagree'; }
      ms.push(Date.now() - t0); fs.unlinkSync(out); await pg.close();
    } catch (e) { P.crashes++; q[it.kind] = 'crash:' + String(e && e.message || e).slice(0, 80); try { if (pg) await pg.close(); } catch (e2) { /* gone */ } }
  }
  await br.close().catch(function () {}); srv.close(); ms.sort(function (a, b) { return a - b; }); P.ms = { n: ms.length, p50: ms[Math.floor(ms.length / 2)] || 0, p95: ms[Math.floor(ms.length * 0.95)] || 0, max: ms[ms.length - 1] || 0 };
  return P;
}
(async function () {
  var files = [], seen = {}, dup = 0, items = [];
  DIRS.forEach(function (d) { fs.readdirSync(d).filter(function (x) { return /\.pdf$/i.test(x); }).sort().forEach(function (x) { var b = fs.readFileSync(path.join(d, x)), h = crypto.createHash('sha1').update(b).digest('hex'); if (seen[h]) { dup++; return; } seen[h] = 1; files.push({ f: path.join(d, x), h: h.slice(0, 12), b: new Uint8Array(b) }); }); });
  var C = { files: files.length, duplicatesSkipped: dup, withForm: 0, refusedWhole: {}, fieldsByKind: {}, fieldsTotal: 0, locked: {}, multiPage: 0, crashes: 0, listMs: { n: 0, p50: 0, p95: 0, max: 0 } }, F = { tried: 0, filled: 0, filesWithAFill: 0, byKind: {}, refusedByName: {}, noCandidate: {}, agreeBoth: 0, disagree: 0, unreadable: 0, dupName: 0, renderDraws: 0, renderNoDiff: 0, renderDrawsGsOnly: 0, renderOutside: 0, renderUnknown: 0 }, rec = {}, ms = [];
  for (var i = 0; i < files.length; i++) {
    var fi = files[i], o = rec[fi.h] = {};
    try {
      var t0 = Date.now(), L = await PF.list(fi.b); ms.push(Date.now() - t0);
      if (!L.ok) { var rr = L.file.reason; C.refusedWhole[rr] = (C.refusedWhole[rr] || 0) + 1; o.refused = rr; continue; }
      C.withForm++; C.fieldsTotal += L.fields.length; if (L.pages > 1) C.multiPage++;
      L.fields.forEach(function (x) { C.fieldsByKind[x.kind] = (C.fieldsByKind[x.kind] || 0) + 1; if (x.lock) C.locked[x.lock] = (C.locked[x.lock] || 0) + 1; });
      o.fills = {}; var kinds = ['text', 'checkbox', 'radio', 'choice'], any = false;
      for (var ki = 0; ki < kinds.length; ki++) {
        var kind = kinds[ki], c = candidate(L, kind), q = o.fills[kind] = {}; if (!c) { if (L.fields.some(function (x) { return x.kind === kind; })) { F.noCandidate[kind] = (F.noCandidate[kind] || 0) + 1; q.fill = 'noCandidate'; } continue; }
        any = true; F.tried++; if (PAGE && (kind === 'text' || kind === 'checkbox')) { var wp = c.f.widgets.filter(function (w) { return w.rect && !w.hidden; })[0]; items.push({ h: fi.h, kind: kind, name: c.f.name, value: c.v, page: wp.page, on: (c.f.widgets.filter(function (w) { return w.on; })[0] || {}).on, dupName: L.fields.filter(function (x) { return x.name === c.f.name; }).length > 1, bytes: fi.b }); }
        var W = await PF.fill(fi.b, [{ name: c.f.name, value: c.v }]);
        if (!W.ok) { var rf = W.refused[0].reason; if (rf === 'glyph-missing' && kind === 'text') { var W2 = await PF.fill(fi.b, [{ name: c.f.name, value: '1' }]); if (W2.ok) { W = W2; c.v = '1'; q.retry = 'digit'; } } if (!W.ok) { F.refusedByName[rf] = (F.refusedByName[rf] || 0) + 1; q.fill = 'refused:' + rf; continue; } }
        F.filled++; F.byKind[kind] = (F.byKind[kind] || 0) + 1;
        var ff = path.join(TMP, 'f' + i + kind + '.pdf'); fs.writeFileSync(ff, W.bytes);
        var dupn = L.fields.filter(function (x) { return x.name === c.f.name; }).length > 1; if (dupn) { F.dupName++; q.fill = 'dupName'; continue; }
        var m = miner(ff), jv = await pdfjsOf(W.bytes, c.f.name), mr = m && m.f[c.f.name], on = (c.f.widgets.filter(function (w) { return w.on; })[0] || {}).on;
        if (!mr || !jv.length) { F.unreadable++; q.read = 'unreadable'; continue; }
        var want = kind === 'checkbox' ? (c.v ? on : 'Off') : c.v, mv = mr.V, okM, okJ;
        if (kind === 'checkbox') { okM = mv === '/' + want; okJ = jv.every(function (x) { return x.value === want; }); }
        else if (kind === 'radio') { okM = mv === '/' + want; var merged = c.f.widgets.every(function (w) { return w.ref === c.f.obj; }); okJ = jv.every(function (x) { return merged ? x.buttonValue === want : x.value === want; }); if (merged) F.radioMerged = (F.radioMerged || 0) + 1; }   // pdf.js reads a radio's value from its PARENT only: a merged field/widget radio has none, so its buttonValue (the state the widget draws) is compared
        else if (kind === 'choice') { var wl = Array.isArray(want) ? want : [want]; okM = J(Array.isArray(mv) ? mv : [mv]) === J(wl); okJ = jv.every(function (x) { return J(Array.isArray(x.value) ? x.value : [x.value]) === J(wl); }); }
        else { okM = mv === want; okJ = jv.every(function (x) { return x.value === want; }); }
        if (okM && okJ) { F.agreeBoth++; q.read = 'agree'; } else { F.disagree++; q.read = 'disagree:' + (okM ? '' : 'miner') + (okJ ? '' : 'pdfjs'); }
        var w0 = c.f.widgets.filter(function (w) { return w.rect && !w.hidden; })[0], fo = path.join(TMP, 'o' + i + kind + '.pdf'); fs.writeFileSync(fo, fi.b);
        var d = pixDiff(raster(fo, w0.page), raster(ff, w0.page), c.f.widgets.filter(function (w) { return w.rect && w.page === w0.page; }).map(function (w) { return w.rect; }));
        if (!d) { F.renderUnknown++; q.render = 'unknown'; } else if (d.outside > 0) { F.renderOutside++; q.render = 'outside:' + d.outside + ' inside:' + d.inside; } else if (d.inside > 0) { F.renderDraws++; q.render = 'draws'; } else { var gd = gsDiff(fo, ff, w0.page, c.f.widgets.filter(function (w) { return w.rect && w.page === w0.page; }).map(function (w) { return w.rect; })); if (gd && gd.inside > 0 && gd.outside === 0) { F.renderDrawsGsOnly++; q.render = 'draws-in-gs-only'; } else { F.renderNoDiff++; q.render = 'noDiff'; } }
        fs.unlinkSync(ff); fs.unlinkSync(fo);
      }
      if (!any) o.fill = 'noCandidate'; else F.filesWithAFill++;
    } catch (e) { C.crashes++; o.crash = String(e && e.message || e).slice(0, 120); }
  }
  ms.sort(function (a, b) { return a - b; }); C.listMs = { n: ms.length, p50: ms[Math.floor(ms.length / 2)] || 0, p95: ms[Math.floor(ms.length * 0.95)] || 0, max: ms[ms.length - 1] || 0 };
  var P = PAGE ? await pagePass(items, rec) : null;
  fs.writeFileSync(OUT, J(rec, null, 1));
  var tags = {}; CAP.forEach(function (l) { var t = (/^(§[A-Z0-9_]+(?:-[A-Z0-9_]+)*)/.exec(l) || [])[1]; if (t) tags[t] = (tags[t] || 0) + 1; });
  REAL('§FFC-COUNTS ' + J(C)); REAL('§FFC-FILL ' + J(F)); if (P) REAL('§FFC-PAGE ' + J(P)); REAL('§FFC-SHIPPED-LOG tags=' + J(tags));
  var v = !C.files || !C.withForm ? 'INCONCLUSIVE' : C.crashes || F.disagree || F.renderOutside || (P && (P.disagree || P.crashes)) ? 'FAIL' : 'PASS';
  REAL('§FFC-VERDICT ' + v + ' files=' + C.files + ' withForm=' + C.withForm + ' filled=' + F.filled + ' agreeBoth=' + F.agreeBoth + ' crashes=' + C.crashes + ' disagree=' + F.disagree + ' renderDraws=' + F.renderDraws + ' renderNoDiff=' + F.renderNoDiff + ' renderOutside=' + F.renderOutside);
  try { fs.rmSync(TMP, { recursive: true, force: true }); fs.rmSync(EMPTY, { recursive: true, force: true }); } catch (e) { /* tmp */ }
  process.exit(v === 'FAIL' ? 1 : 0);
})().catch(function (e) { REAL('§FFC-VERDICT FAIL crash ' + String(e && e.stack || e).slice(0, 300)); process.exit(1); });
