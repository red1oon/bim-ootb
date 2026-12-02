#!/usr/bin/env node
// ⚠ DO NOT REMOVE - the PUBLIC-CORPUS measure of E3a (bim-compiler prompts/PDF_EDITING_BASICS.md E3a.4, case PA12). READ THE OUTPUT after every run. COUNTS ONLY on stdout: no file name, path or text is ever printed or kept
//   (the per-file record, keyed by a content hash, goes to the JSON file named on the command line). The files are NOT committed and NOT edited: the set is the one pdf/tests/corpus_public_manifest.json names (sha256-checked here),
//   fetched into a folder outside any code dir; this script only reads it. NEVER an owner file.
// THE ISSUE IT PROVES OR DISPROVES: made fixtures pass while real files break (SHEET_FRONT_DOOR §26.2, §26.3). On real PDFs: how many pictures can be adjusted and how many are locked (and for which named reason); and for EVERY file that
//   holds an adjustable picture, does ONE picture moved - by the engine (PdfPictures.rewrite) AND through the REAL page (a real click and a real drag in headless Chromium) - read back with pdfminer (that image's box moved by exactly the delta,
//   every other image's box unchanged), poppler AND ghostscript (the rasters differ ONLY inside the union of the old and the new box), with the page's text identical?
// Usage: node pdf/tests/corpus_pictures.js <tree (bim-ootb checkout)> <folder of the public set> <out.json> [max pages examined per file = 30]
'use strict';
var fs = require('fs'), path = require('path'), http = require('http'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
var TREE = process.argv[2], DIR = process.argv[3], OUT = process.argv[4], CAP = Number(process.argv[5] || 30);
if (!TREE || !DIR || !OUT) { console.error('usage: corpus_pictures.js <tree> <folder> <out.json> [max pages]'); process.exit(2); }
if (!global.crypto || !global.crypto.subtle) global.crypto = crypto.webcrypto;
var puppeteer; try { puppeteer = require('puppeteer'); } catch (e) { puppeteer = require(path.join(process.env.HOME, 'bim-compiler', 'node_modules', 'puppeteer')); }
var TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'picc_')), EMPTY = fs.mkdtempSync(path.join(os.tmpdir(), 'picc_empty_')), sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); }, J = JSON.stringify;
var PP = require(path.join(TREE, 'pdf/pictures.js')), K = require(path.join(TREE, 'pdf/pdf_write.js')).kit;
var MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.pdf': 'application/pdf', '.css': 'text/css', '.md': 'text/plain' };
var oldLog = console.log; console.log = function () { /* the engine's own § lines are not the measure */ };
function say(s) { process.stdout.write(s + '\n'); }
function serve(root) { return new Promise(function (res) { var srv = http.createServer(function (q, s) { var p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.indexOf(root) !== 0) { s.writeHead(403); return s.end(); } if (/\/$/.test(p)) p += 'index.html'; fs.readFile(p, function (e, b) { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(b); }); }); srv.listen(0, '127.0.0.1', function () { res(srv); }); }); }
var seq = 0; function tmpFile(bytes) { var f = path.join(TMP, 'f' + (++seq) + '.pdf'); fs.writeFileSync(f, bytes); return f; }
function minerImages(f) { var code = 'import sys, json\nfrom pdfminer.high_level import extract_pages\nfrom pdfminer.layout import LTImage\nout=[]\ndef walk(o,pg):\n for c in o:\n  if isinstance(c,LTImage): out.append([pg,[c.x0,c.y0,c.x1,c.y1],list(c.srcsize)])\n  elif hasattr(c,"__iter__"): walk(c,pg)\nfor i,p in enumerate(extract_pages(sys.argv[1])): walk(p,i+1)\nprint(json.dumps(out))'; var o = cp.spawnSync('python3', ['-c', code, f], { encoding: 'utf8', maxBuffer: 1 << 27, cwd: EMPTY, timeout: 120000 }); try { return JSON.parse(o.stdout).map(function (x) { return { page: x[0], bbox: x[1], src: x[2] }; }); } catch (e) { return null; } }
function ppm(buf) { var m = /^P6\s+(?:#[^\n]*\n\s*)*(\d+)\s+(\d+)\s+255\s/.exec(buf.toString('latin1', 0, 120)); if (!m) return null; return { w: +m[1], h: +m[2], d: buf.subarray(m[0].length) }; }
function popplerRaster(f, p) { var base = path.join(TMP, 'pr' + (++seq)); cp.spawnSync('pdftoppm', ['-r', '72', '-f', String(p), '-l', String(p), '-singlefile', f, base], { timeout: 90000 }); try { return ppm(fs.readFileSync(base + '.ppm')); } catch (e) { return null; } }
function gsRaster(f, p) { var out = path.join(TMP, 'gr' + (++seq) + '.ppm'); cp.spawnSync('gs', ['-q', '-dNOPAUSE', '-dBATCH', '-sDEVICE=ppmraw', '-r72', '-dTextAlphaBits=1', '-dGraphicsAlphaBits=1', '-dFirstPage=' + p, '-dLastPage=' + p, '-sOutputFile=' + out, f], { maxBuffer: 1 << 27, timeout: 90000 }); try { return ppm(fs.readFileSync(out)); } catch (e) { return null; } }
function diffOutside(a, b, regions, m) { if (!a || !b || a.w !== b.w || a.h !== b.h) return -1; var n = 0; for (var y = 0; y < a.h; y++) for (var x = 0; x < a.w; x++) { var i = (y * a.w + x) * 3; if (a.d[i] === b.d[i] && a.d[i + 1] === b.d[i + 1] && a.d[i + 2] === b.d[i + 2]) continue; if (!regions.some(function (r) { return x >= r[0] - m && x <= r[2] + m && y >= r[1] - m && y <= r[3] + m; })) n++; } return n; }
function popplerText(f, p) { return cp.spawnSync('pdftotext', ['-raw', '-f', String(p), '-l', String(p), f, '-'], { encoding: 'utf8', maxBuffer: 1 << 27, timeout: 60000 }).stdout || ''; }
function pdfimagesCount(f) { var o = cp.spawnSync('pdfimages', ['-list', f], { encoding: 'utf8', maxBuffer: 1 << 26, timeout: 60000 }), per = {}; (o.stdout || '').split('\n').slice(2).filter(Boolean).forEach(function (l) { var t = l.trim().split(/\s+/); if (t[2] === 'smask') return; per[t[0]] = (per[t[0]] || 0) + 1; }); return per; }
function pagesOf(f) { var o = cp.spawnSync('pdfinfo', [f], { encoding: 'utf8', timeout: 30000 }); return Number((/Pages:\s+(\d+)/.exec(o.stdout || '') || [])[1]) || 0; }
function near(a, b, t) { return Math.abs(a - b) <= t; }
// the read-back: the edited file against the original, by three independent readers (page points y down; pdfminer is y up)
function readback(orig, edited, p, oldBox, nb, H) {
  var f0 = tmpFile(orig), f1 = tmpFile(edited), r = { miner: null, raster: null, text: null }, m0 = minerImages(f0), m1 = minerImages(f1);
  if (m0 && m1) {
    var up = function (b) { return [b[0], H - b[3], b[2], H - b[1]]; }, want = up(nb), old = up(oldBox);
    var hit = m1.filter(function (x) { return x.page === p && x.bbox.every(function (v, i) { return near(v, want[i], 0.06); }); }).length, was = m0.filter(function (x) { return x.page === p && x.bbox.every(function (v, i) { return near(v, old[i], 0.06); }); }).length;
    var rest0 = m0.filter(function (x) { return !(x.page === p && x.bbox.every(function (v, i) { return near(v, old[i], 0.06); })); }).map(function (x) { return x.page + ':' + x.bbox.map(function (v) { return Math.round(v * 20); }).join(','); }).sort(), restN = m1.filter(function (x) { return !(x.page === p && x.bbox.every(function (v, i) { return near(v, want[i], 0.06); })); }).map(function (x) { return x.page + ':' + x.bbox.map(function (v) { return Math.round(v * 20); }).join(','); }).sort();
    r.miner = { found: hit >= 1 && was >= 1, restSame: J(rest0) === J(restN) };
  }
  var reg = [oldBox, nb], pop = diffOutside(popplerRaster(f0, p), popplerRaster(f1, p), reg, 2), gs = diffOutside(gsRaster(f0, p), gsRaster(f1, p), reg, 2);
  r.raster = { poppler: pop, gs: gs, changedInside: true }; r.text = popplerText(f0, p) === popplerText(f1, p);
  return r;
}
async function main() {
  var mf = JSON.parse(fs.readFileSync(path.join(TREE, 'pdf/tests/corpus_public_manifest.json'), 'utf8')), want = {}; mf.files.forEach(function (f) { want[f.sha256] = 1; });
  var files = cp.spawnSync('find', [DIR, '-type', 'f', '-name', '*.pdf'], { encoding: 'utf8' }).stdout.split('\n').filter(Boolean).sort(), checked = 0, bad = 0, byHash = {};
  files.forEach(function (f) { var h = crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'); if (want[h]) { checked++; byHash[h] = f; } else bad++; });
  var uniq = Object.keys(byHash).sort().map(function (h) { return byHash[h]; });
  var C = { files: uniq.length, manifestEntries: mf.files.length, shaMatched: checked, shaNotInManifest: bad, opened: 0, pagesExamined: 0, popplerPictures: 0, listed: 0, adjustable: 0, locked: 0, lockedReasons: {}, inline: 0, formsDrawn: 0, pageLocks: {}, filesWithPictures: 0, filesWithAdjustable: 0, crashes: 0, errors: {} };
  var E = { tried: 0, written: 0, minerOk: 0, minerRestOk: 0, popplerOk: 0, gsOk: 0, textOk: 0, refusedByName: {}, disagree: 0, unreadable: 0 };
  var rec = {}, cand = [];
  for (var f of uniq) {
    var bytes = new Uint8Array(fs.readFileSync(f)), h = crypto.createHash('sha1').update(bytes).digest('hex').slice(0, 12), o = rec[h] = { pages: 0, listed: 0, adjustable: 0, first: null }, np = pagesOf(f);
    try {
      var pc = pdfimagesCount(f), anyPic = false; o.pages = np; C.opened++;
      for (var p = 1; p <= Math.min(np, CAP); p++) {
        C.pagesExamined++; var l = await PP.list(bytes, p); C.popplerPictures += pc[String(p)] || 0; C.inline += l.inline; C.formsDrawn += l.forms;
        if (l.pageLock) C.pageLocks[l.pageLock.reason] = (C.pageLocks[l.pageLock.reason] || 0) + 1;
        l.forEach(function (x) { C.listed++; o.listed++; anyPic = true; if (x.lock) { C.locked++; C.lockedReasons[x.lock] = (C.lockedReasons[x.lock] || 0) + 1; } else { C.adjustable++; o.adjustable++; if (!o.first) o.first = { page: p, id: x.id, box: x.box }; } });
        if ((pc[String(p)] || 0) > 0 || l.length) anyPic = true;
      }
      if (anyPic) C.filesWithPictures++; if (o.adjustable) { C.filesWithAdjustable++; cand.push({ f: f, bytes: bytes, h: h, first: o.first }); }
    } catch (e) { var k = (e && e.named) || 'exception'; C.errors[k] = (C.errors[k] || 0) + 1; if (!e || !e.named) C.crashes++; }
  }
  // ── the engine move: ONE picture per file with an adjustable one ──
  var pageH = function (b, p) { return cp.spawnSync('pdfinfo', ['-f', String(p), '-l', String(p), b], { encoding: 'utf8' }); };
  for (var c of cand) {
    E.tried++; try {
      var hh = Number((/Page\s+\d+ size:\s+[\d.]+ x ([\d.]+)/.exec(pageH(c.f, c.first.page).stdout || '') || [])[1]) || 0, ww = Number((/Page\s+\d+ size:\s+([\d.]+) x/.exec(pageH(c.f, c.first.page).stdout || '') || [])[1]) || 0, b = c.first.box;
      var dx = b[2] + 12 < ww ? 12 : -12, dy = b[3] + 8 < hh ? 8 : -8, W = await PP.rewrite(c.bytes, [{ page: c.first.page, pic: c.first.id, op: 'move', dx: dx, dy: dy }]);
      if (!W.ok) { var rs = W.refused[0].reason; E.refusedByName[rs] = (E.refusedByName[rs] || 0) + 1; continue; } E.written++;
      var nb = [b[0] + dx, b[1] + dy, b[2] + dx, b[3] + dy], rb = readback(c.bytes, W.bytes, c.first.page, b, nb, hh);
      if (!rb.miner) { E.unreadable++; continue; } if (rb.miner.found) E.minerOk++; if (rb.miner.restSame) E.minerRestOk++; if (rb.raster.poppler === 0) E.popplerOk++; if (rb.raster.gs === 0) E.gsOk++; if (rb.text) E.textOk++;
      if (!(rb.miner.found && rb.miner.restSame && rb.raster.poppler === 0 && rb.raster.gs === 0 && rb.text)) { E.disagree++; rec[c.h].engineDisagree = rb; }
    } catch (e) { C.crashes++; rec[c.h].engineCrash = String(e && e.message || e).slice(0, 120); }
  }
  say('§PICC-COUNTS ' + J(C)); say('§PICC-ENGINE-MOVE ' + J(E));
  // ── the same move through the REAL page: a real click on the picture and a real drag ──
  var P = { tried: 0, selected: 0, edited: 0, minerOk: 0, minerRestOk: 0, popplerOk: 0, gsOk: 0, textOk: 0, noTarget: 0, notOpened: 0, tooSmall: 0, disagree: 0, pageErrors: 0, refused: {} };
  var srv = await serve(TREE), base = 'http://127.0.0.1:' + srv.address().port + '/pdf/index.html', br = await puppeteer.launch({ headless: 'new', userDataDir: path.join(TMP, 'prof'), args: ['--no-sandbox', '--disable-gpu'] });
  try {
    for (var c2 of cand) {
      P.tried++; var pg = await br.newPage(), logs = [], errs = []; await pg.setViewport({ width: 1400, height: 900 }); pg.on('console', function (m) { logs.push(m.text()); }); pg.on('pageerror', function (e) { errs.push(String(e).slice(0, 120)); });
      var cdp = await pg.target().createCDPSession(); await cdp.send('Browser.setDownloadBehavior', { behavior: 'deny' }).catch(function () {});
      var waitLog = async function (re, from, ms) { for (var t = 0; t < ms; t += 50) { var l = logs.slice(from).filter(function (x) { return re.test(x); })[0]; if (l) return l; await sleep(50); } return null; };
      try {
        await pg.goto(base, { waitUntil: 'load' }); await waitLog(/^§PDFED-BOOT/, 0, 10000); var r0 = await Promise.all([pg.waitForFileChooser(), pg.click('#b-open')]); await r0[0].accept([c2.f]);
        var op = await waitLog(/^§PDFED-OPEN /, 0, 60000); if (!op || !/ok=true/.test(op)) { P.notOpened++; await pg.close(); continue; }
        var p = c2.first.page; await waitLog(/^§EDSHEET-LAYER page=1/, 0, 30000);
        var n0 = logs.length; await pg.evaluate(function (q) { document.querySelector('.pg[data-p="' + q + '"]').scrollIntoView({ block: 'start' }); }, p); await waitLog(new RegExp('^§EDSHEET-LAYER page=' + p + ' '), n0, 15000); await sleep(400);
        var tg = await pg.evaluate(function (q) { var L = document.querySelector('.el-layer[data-page="' + q + '"]'); var e = L && L.querySelector('.el-t.img.adj'); if (!e) return null; e.scrollIntoView({ block: 'center' }); var b = e.getBoundingClientRect(), pr = L.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, pw: pr.width, ph: pr.height, id: e.dataset.id }; }, p);
        if (!tg) { P.noTarget++; await pg.close(); continue; } if (tg.w < 6 || tg.h < 6) { P.tooSmall++; await pg.close(); continue; }
        var cx = tg.x + tg.w / 2, cy = tg.y + tg.h / 2, n1 = logs.length; await pg.mouse.click(cx, cy); var sl = await waitLog(/^§PIC-SELECT page=\d+ pic=/, n1, 5000); if (!sl) { P.noTarget++; await pg.close(); continue; } P.selected++; await sleep(200);
        var geo = await pg.evaluate(function (q) { var S = window.PdfPage.state, t = S.layer.targets.list.filter(function (x) { return x.kind === 'image' && !x.lock; })[0], d = S.info.sizes[q - 1], ov = document.querySelector('.pic-sel').getBoundingClientRect(); return { box: t.pic.box, W: d[0], H: d[1], ox: ov.left, oy: ov.top, ow: ov.width, oh: ov.height }; }, p);
        var kx = geo.W / tg.pw, ky = geo.H / tg.ph, sx = geo.ox + geo.ow / 2 > 700 ? -20 : 20, sy = 14, n2 = logs.length;
        await pg.mouse.move(geo.ox + geo.ow / 2, geo.oy + geo.oh / 2); await pg.mouse.down(); for (var i = 1; i <= 5; i++) await pg.mouse.move(geo.ox + geo.ow / 2 + sx * i / 5, geo.oy + geo.oh / 2 + sy * i / 5); await pg.mouse.up();
        var el = await waitLog(/^§PIC-EDIT .* op=move ok=/, n2, 20000); if (!el || !/ok=true/.test(el)) { var rs2 = (/reason=(\S+)/.exec(el || '') || [, 'no-answer'])[1]; P.refused[rs2] = (P.refused[rs2] || 0) + 1; await pg.close(); continue; } P.edited++;
        var s64 = await pg.evaluate(function () { var u = window.PdfPage.state.bytes, s = ''; for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }), edited = new Uint8Array(Buffer.from(s64, 'base64'));
        var dxp = sx * kx, dyp = sy * ky, b = geo.box, nb2 = [b[0] + dxp, b[1] + dyp, b[2] + dxp, b[3] + dyp], rb2 = readback(c2.bytes, edited, p, b, nb2, geo.H);
        if (!rb2.miner) { P.disagree++; await pg.close(); continue; } if (rb2.miner.found) P.minerOk++; if (rb2.miner.restSame) P.minerRestOk++; if (rb2.raster.poppler === 0) P.popplerOk++; if (rb2.raster.gs === 0) P.gsOk++; if (rb2.text) P.textOk++;
        if (!(rb2.miner.found && rb2.miner.restSame && rb2.raster.poppler === 0 && rb2.raster.gs === 0 && rb2.text)) { P.disagree++; rec[c2.h].pageDisagree = rb2; }
        P.pageErrors += errs.filter(function (e) { return !/serviceWorker|ERR_/.test(e); }).length;
      } catch (e) { C.crashes++; rec[c2.h].pageCrash = String(e && e.message || e).slice(0, 120); }
      try { await pg.close(); } catch (e) { /* gone */ }
    }
  } finally { try { await br.close(); } catch (e) { /* gone */ } srv.close(); }
  say('§PICC-PAGE-MOVE ' + J(P)); fs.writeFileSync(OUT, J(rec, null, 1));
  var okAll = C.crashes === 0 && E.disagree === 0 && P.disagree === 0 && P.pageErrors === 0 && C.filesWithAdjustable > 0 && E.written > 0 && P.edited > 0;
  say('§PICC-VERDICT ' + (C.filesWithAdjustable === 0 ? 'INCONCLUSIVE no adjustable picture in the set' : okAll ? 'PASS' : 'FAIL') + ' files=' + C.files + ' filesWithAdjustable=' + C.filesWithAdjustable + ' engineMoved=' + E.written + '/' + E.tried + ' pageMoved=' + P.edited + '/' + P.tried + ' crashes=' + C.crashes + ' engineDisagree=' + E.disagree + ' pageDisagree=' + P.disagree);
  try { fs.rmSync(TMP, { recursive: true, force: true }); fs.rmSync(EMPTY, { recursive: true, force: true }); } catch (e) { /* tmp */ }
  process.exit(0);
}
main().catch(function (e) { say('§PICC-VERDICT FAIL crash ' + String(e && e.stack || e).slice(0, 400)); process.exit(1); });
