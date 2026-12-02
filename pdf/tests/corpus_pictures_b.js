#!/usr/bin/env node
// ⚠ DO NOT REMOVE - the PUBLIC-CORPUS measure of E3b (bim-compiler prompts/PDF_EDITING_BASICS.md E3b.4, case PB9). READ THE OUTPUT after every run. COUNTS ONLY on stdout: no file name, path or text is ever printed or kept
//   (the per-file record, keyed by a content hash, goes to the JSON file named on the command line). The files are NOT committed and NOT edited: the set is the one pdf/tests/corpus_public_manifest.json names (sha256-checked here), fetched into a
//   folder outside any code dir; this script only reads it. NEVER an owner file.
// THE ISSUE IT PROVES OR DISPROVES: made fixtures pass while real files break (SHEET_FRONT_DOOR §26.2, §26.3). On EVERY public PDF, is a made signature (PNG, 120x48, see-through rule at 200) inserted on page 1 - by the engine AND through the REAL page (real file chooser)
//   - read back by pdfminer (ONE more image of the signature's size at the box, every other image's box unchanged), poppler AND ghostscript (rasters differ only inside the box, margin 2 px) and with the page text identical? Refusals are counted BY NAME, never skipped.
// Usage: node pdf/tests/corpus_pictures_b.js <tree (bim-ootb checkout)> <folder of the public set> <out.json>
'use strict';
var fs = require('fs'), path = require('path'), http = require('http'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
var TREE = process.argv[2], DIR = process.argv[3], OUT = process.argv[4];
if (!TREE || !DIR || !OUT) { console.error('usage: corpus_pictures_b.js <tree> <folder> <out.json>'); process.exit(2); }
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
// the read-back helpers

var FX = require(path.join(TREE, 'pdf/tests/pictures_fixture.js')), SIG = FX.sigPng(), sigf = path.join(TMP, 'signature.png'); fs.writeFileSync(sigf, Buffer.from(SIG));
function sizeOf(f, p) { var o = cp.spawnSync('pdfinfo', ['-f', String(p), '-l', String(p), f], { encoding: 'utf8', timeout: 30000 }).stdout || '', m = /Page\s+\d+ size:\s+([\d.]+) x ([\d.]+)/.exec(o); return m ? [Number(m[1]), Number(m[2])] : null; }
function defaultRect(w, h, W, H) { var pw = w * 0.75, ph = h * 0.75, s = Math.min(1, 0.4 * W / pw, 0.4 * H / ph), rw = pw * s, rh = ph * s; return [W / 2 - rw / 2, H / 2 - rh / 2, W / 2 + rw / 2, H / 2 + rh / 2].map(function (v) { return Math.round(v * 100) / 100; }); }
// the read-back: ONE more 120x48 image at the box, every other image's box unchanged, rasters differ only inside the box, the page text identical
function readback(orig, edited, p, box, H) {
  var f0 = tmpFile(orig), f1 = tmpFile(edited), m0 = minerImages(f0), m1 = minerImages(f1); if (!m0 || !m1) return null;
  var up = [box[0], H - box[3], box[2], H - box[1]], key = function (x) { return x.page + ':' + x.bbox.map(function (v) { return Math.round(v * 20); }).join(',') + ':' + x.src.join('x'); };
  var mine = m1.filter(function (x) { return x.page === p && x.src[0] === 120 && x.src[1] === 48 && x.bbox.every(function (v, i) { return near(v, up[i], 0.06); }); }), rest1 = m1.filter(function (x) { return mine.indexOf(x) !== 0 || true; }).map(key);
  var k1 = m1.map(key).sort(), k0 = m0.map(key).sort(), mk = mine.length ? key(mine[0]) : null, k1n = k1.slice(); if (mk) k1n.splice(k1n.indexOf(mk), 1);
  var r = { found: mine.length >= 1, countPlusOne: m1.length === m0.length + 1, restSame: J(k0) === J(k1n) };
  r.poppler = diffOutside(popplerRaster(f0, p), popplerRaster(f1, p), [box], 2); r.gs = diffOutside(gsRaster(f0, p), gsRaster(f1, p), [box], 2); r.text = popplerText(f0, p) === popplerText(f1, p); r.ok = r.found && r.countPlusOne && r.restSame && r.poppler === 0 && r.gs === 0 && r.text; return r;
}
async function main() {
  var mf = JSON.parse(fs.readFileSync(path.join(TREE, 'pdf/tests/corpus_public_manifest.json'), 'utf8')), want = {}; mf.files.forEach(function (f) { want[f.sha256] = 1; });
  var files = cp.spawnSync('find', [DIR, '-type', 'f', '-name', '*.pdf'], { encoding: 'utf8' }).stdout.split('\n').filter(Boolean).sort(), byHash = {}, matched = 0;
  files.forEach(function (f) { var h = crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'); if (want[h]) { matched++; byHash[h] = f; } });
  var uniq = Object.keys(byHash).sort().map(function (h) { return byHash[h]; }), E = { files: uniq.length, manifestEntries: mf.files.length, shaMatched: matched, tried: 0, written: 0, ok: 0, disagree: 0, unreadable: 0, refusedByName: {}, crashes: 0, withImagesBefore: 0 }, rec = {};
  var P = { tried: 0, opened: 0, inserted: 0, ok: 0, disagree: 0, notOpened: 0, refused: {}, pageErrors: 0, noAnswer: 0, selected: 0 };
  var cand = [];
  for (var f of uniq) {
    var bytes = new Uint8Array(fs.readFileSync(f)), h = crypto.createHash('sha1').update(bytes).digest('hex').slice(0, 12), o = rec[h] = {}, sz = sizeOf(f, 1); E.tried++;
    try {
      if (!sz) { E.unreadable++; continue; } var box = defaultRect(120, 48, sz[0], sz[1]), nb = (minerImages(f) || []).length; if (nb) E.withImagesBefore++;
      var W = await PP.rewrite(bytes, [{ page: 1, op: 'insert', image: SIG, rect: box, seeThrough: 200 }]);
      if (!W.ok) { var rs = W.refused[0].reason; E.refusedByName[rs] = (E.refusedByName[rs] || 0) + 1; o.refused = rs; continue; } E.written++;
      var rb = readback(bytes, W.bytes, 1, box, sz[1]); if (!rb) { E.unreadable++; continue; } if (rb.ok) E.ok++; else { E.disagree++; o.engineDisagree = rb; }
      cand.push({ f: f, bytes: bytes, h: h, sz: sz });
    } catch (e) { E.crashes++; o.engineCrash = String(e && e.message || e).slice(0, 120); }
  }
  say('§PICCB-ENGINE ' + J(E));
  var srv = await serve(TREE), base = 'http://127.0.0.1:' + srv.address().port + '/pdf/index.html', br = await puppeteer.launch({ headless: 'new', userDataDir: path.join(TMP, 'prof'), args: ['--no-sandbox', '--disable-gpu'] });
  try {
    for (var c of uniq) {
      P.tried++; var pg = await br.newPage(), logs = [], errs = [], reqs = []; await pg.setViewport({ width: 1400, height: 900 }); pg.on('console', function (m) { logs.push(m.text()); }); pg.on('pageerror', function (e) { errs.push(String(e).slice(0, 120)); }); pg.on('request', function (r) { reqs.push(r.method()); });
      var cdp = await pg.target().createCDPSession(); await cdp.send('Browser.setDownloadBehavior', { behavior: 'deny' }).catch(function () {});
      var waitLog = async function (re, from, ms) { for (var t = 0; t < ms; t += 50) { var l = logs.slice(from).filter(function (x) { return re.test(x); })[0]; if (l) return l; await sleep(50); } return null; }, h2 = crypto.createHash('sha1').update(fs.readFileSync(c)).digest('hex').slice(0, 12);
      try {
        await pg.goto(base, { waitUntil: 'load' }); await waitLog(/^§PDFED-BOOT/, 0, 10000); var r0 = await Promise.all([pg.waitForFileChooser(), pg.click('#b-open')]); await r0[0].accept([c]);
        var op = await waitLog(/^§PDFED-OPEN /, 0, 60000); if (!op || !/ok=true/.test(op)) { P.notOpened++; await pg.close(); continue; } P.opened++; await waitLog(/^§EDSHEET-LAYER page=1/, 0, 30000); await sleep(300);
        var n1 = logs.length, fc = await Promise.all([pg.waitForFileChooser(), pg.click('#pa-sig')]); await fc[0].accept([sigf]);
        var il = await waitLog(/^§PIC-EDIT .* op=insert ok=/, n1, 30000); if (!il) { P.noAnswer++; await pg.close(); continue; }
        if (!/ok=true/.test(il)) { var rs2 = (/reason=(\S+)/.exec(il) || [, 'unknown'])[1]; P.refused[rs2] = (P.refused[rs2] || 0) + 1; await pg.close(); continue; } P.inserted++; await sleep(500);
        var sel = await pg.evaluate(function () { return document.querySelectorAll('.pic-sel').length; }); if (sel === 1) P.selected++;
        var m = /after=(\S+)/.exec(il), box2 = m[1].split(',').map(Number), s64 = await pg.evaluate(function () { var u = window.PdfPage.state.bytes, s = ''; for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }), edited = new Uint8Array(Buffer.from(s64, 'base64')), sz2 = sizeOf(c, 1);
        var rb2 = readback(new Uint8Array(fs.readFileSync(c)), edited, 1, box2, sz2[1]); if (!rb2) { P.disagree++; continue; } if (rb2.ok) P.ok++; else { P.disagree++; rec[h2] = rec[h2] || {}; rec[h2].pageDisagree = rb2; }
        P.pageErrors += errs.filter(function (e) { return !/serviceWorker|ERR_/.test(e); }).length; if (reqs.some(function (x) { return x !== 'GET'; })) P.pageErrors += 1000;
      } catch (e) { E.crashes++; rec[h2] = rec[h2] || {}; rec[h2].pageCrash = String(e && e.message || e).slice(0, 120); }
      try { await pg.close(); } catch (e) { /* gone */ }
    }
  } finally { try { await br.close(); } catch (e) { /* gone */ } srv.close(); }
  say('§PICCB-PAGE ' + J(P)); fs.writeFileSync(OUT, J(rec, null, 1));
  var ok = E.crashes === 0 && E.disagree === 0 && P.disagree === 0 && P.pageErrors === 0 && E.written > 0 && P.inserted > 0;
  say('§PICCB-VERDICT ' + (E.written === 0 ? 'INCONCLUSIVE nothing written' : ok ? 'PASS' : 'FAIL') + ' files=' + E.files + ' engineWritten=' + E.written + '/' + E.tried + ' engineAgree=' + E.ok + ' pageInserted=' + P.inserted + '/' + P.tried + ' pageAgree=' + P.ok + ' refusedByName=' + J(E.refusedByName) + ' crashes=' + E.crashes + ' disagree=' + (E.disagree + P.disagree));
  try { fs.rmSync(TMP, { recursive: true, force: true }); fs.rmSync(EMPTY, { recursive: true, force: true }); } catch (e) { /* tmp */ }
  process.exit(0);
}
main().catch(function (e) { say('§PICCB-VERDICT FAIL crash ' + String(e && e.stack || e).slice(0, 400)); process.exit(1); });
