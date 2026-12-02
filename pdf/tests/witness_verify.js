#!/usr/bin/env node
// ⚠ DO NOT REMOVE - W-VERIFY (bim-compiler prompts/PDF_EDITING_BASICS.md F2a: "Verify this file"). READ THE LOG after every run; the exit code is not evidence.
// THE ISSUE THIS PROVES OR DISPROVES: a PDF saved by this page carries a hash-chained history, but the person opening it saw one status line: nothing said who recorded what and when, nothing showed the fingerprints, a file changed by another tool
//   or a hand-edited history was only refused inside the ERP drop, a plain PDF gave nothing to compare with a number the sender gave, and signature fields were never mentioned. Does the panel tell the truth in each of the four states, in facts and
//   not in verdict words, from the file AS OPENED?
// Cases (verdict line `§VF-<case> verdict=PASS|FAIL|INCONCLUSIVE judged=N failed=M`, then `§VF-VERDICT`):
//   VF1 SAVED OK        a file edited and downloaded through the REAL page: state ok; entries, first/last actor+time and the two 12-hex fingerprints equal what node recomputes from the history lines (crypto)  -> "the panel shows what the file does not say"
//   VF2 CHANGED OUTSIDE the same file with ONE printed figure rewritten by the writer WITHOUT recording: state mismatch naming page, cell, printed and recorded (poppler sees the same change)                   -> "an outside change passes as ok"
//   VF3 BROKEN          a history line hand-edited (entry 2) and a line removed: state broken at the entry node's own chain walk finds                                                                        -> "wrong entry number / a rewritten history accepted"
//   VF4 PLAIN           a PDF with no history: state none; the panel's SHA-256 = sha256sum of the file, also after an edit in the page; Copy puts exactly that string on the clipboard                          -> "a plain file gets nothing to compare" / "hash of other bytes"
//   VF5 SIGNATURE FACTS a made file with a /Sig field + /ByteRange: counts = an independent byte count AND pdfsig's; none for the others; a compressed-objects file says so; each says the page does not check certificates  -> "signatures ignored silently / praised"
//   VF6 WORDS           every panel text of every state: no verdict word, no signature claim; the "not who made it" sentence exactly once                                                                      -> "verdict words in a facts panel"
//   VF7 OFFLINE         the four new files are in the service worker's list and exist (the network-off run is W-PDF-OFFLINE, run in the regression)                                                           -> "the panel needs the network"
// Independent readers: node crypto + the witness's own chain walk, `sha256sum`, poppler pdftotext / pdfsig, the witness's own byte count. Command: node pdf/tests/witness_verify.js   (VF_MUTANTS=1 adds the mutant sweep)
'use strict';
var fs = require('fs'), path = require('path'), http = require('http'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
if (!global.crypto || !global.crypto.subtle) global.crypto = crypto.webcrypto;
var ROOT = path.join(__dirname, '..', '..'), PDFD = path.join(ROOT, 'pdf'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vf_'));
var puppeteer = null; try { puppeteer = require('puppeteer'); } catch (e) { try { puppeteer = require(path.join(process.env.HOME, 'bim-compiler', 'node_modules', 'puppeteer')); } catch (e2) { /* said below */ } }
var pdfjs = require(path.join(ROOT, 'modeller/lib/pdfjs/pdf.min.js')); pdfjs.GlobalWorkerOptions.workerSrc = path.join(ROOT, 'modeller/lib/pdfjs/pdf.worker.min.js');
var MUTANT = process.env.VF_MUTANT || '';
var MUTANTS = {
  'chain-check-skipped': { kills: 'VF3', file: 'pdf/pdf_history.js', from: '/*MUT-ACCEPT*/ v = await SH.verify(lines);', to: '' },
  'mismatch-ignored': { kills: 'VF2', file: 'pdf/pdf_history.js', from: 'var skip = false; /*MUT-NOBIND*/', to: 'var skip = true;' },
  'wrong-entry-number': { kills: 'VF3', file: 'pdf/verify.js', from: 'f.brokenAt /*MUT-ENTRYNO*/', to: '(f.brokenAt + 1)' },
  'hash-of-other-bytes': { kills: 'VF4', file: 'pdf/verify.js', from: 'bytes /*MUT-HASHOTHER*/', to: 'bytes.subarray(1)' },
  'fingerprint-wrong-hash': { kills: 'VF1', file: 'pdf/pdf_history.js', from: 'short(l /*MUT-FPRINT*/.hash)', to: 'short(f.hash)' },
  'verified-for-plain': { kills: 'VF6', file: 'pdf/verify.js', from: "title = 'No history inside this file'; /*MUT-VERIFIED*/", to: "title = 'This file is verified';" }
};
var PO = require(path.join(PDFD, 'pdf_open.js')), RR = require(path.join(PDFD, 'report_reader.js')), PW = require(path.join(PDFD, 'pdf_write.js')), PH = require(path.join(PDFD, 'pdf_history.js')), EL = require(path.join(PDFD, 'edit_layer.js')), SH = require(path.join(ROOT, 'erp/sheet_history.js'));
var FX = require('./pages_fixture.js');
var CAP = []; console.log = function (s) { CAP.push(String(s)); };
var CASES = {}, ORDER = ['VF1', 'VF2', 'VF3', 'VF4', 'VF5', 'VF6', 'VF7'], J = JSON.stringify, TEXTS = [];
var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
function say(s) { process.stdout.write(s + '\n'); }
function check(cs, key, rule, ok, info) { var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0, inc: null }; c.judged++; if (!ok) c.failed++; say('  §VF-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + J(info).slice(0, 400))); }
function inconclusive(cs, why) { var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0, inc: null }; c.inc = why; say('  §VF-INCONCLUSIVE case=' + cs + ' why="' + why + '"'); }
function verdict(cs) { var c = CASES[cs] || { judged: 0, failed: 0, inc: null }, v = c.failed ? 'FAIL' : !c.judged || c.inc ? 'INCONCLUSIVE' : 'PASS'; say('§VF-' + cs + ' verdict=' + v + (c.inc ? ' why="' + c.inc + '"' : '') + ' judged=' + c.judged + ' failed=' + c.failed + (MUTANT ? ' mutant=' + MUTANT : '')); return v; }
async function guard(cs, fn) { try { await fn(); } catch (e) { check(cs, 'crash', 'the case runs', false, String(e && e.stack || e).slice(0, 500)); } }
function shaHex(b) { return crypto.createHash('sha256').update(Buffer.from(b.buffer, b.byteOffset, b.length)).digest('hex'); }
var seq = 0; function tmpFile(bytes) { var f = path.join(TMP, 'f' + (++seq) + '.pdf'); fs.writeFileSync(f, bytes); return f; }
var HAVE = { poppler: cp.spawnSync('pdftotext', ['-v']).status !== null, pdfsig: cp.spawnSync('pdfsig', ['-v']).status !== null, sha: cp.spawnSync('sha256sum', ['--version']).status === 0 };
function popplerToks(f, p) { var o = cp.spawnSync('pdftotext', ['-raw', '-f', String(p), '-l', String(p), f, '-'], { encoding: 'utf8', maxBuffer: 1 << 26 }); return (o.stdout || '').split(/\s+/).filter(Boolean); }
// the independent chain walk: the first entry (1-based) that does not follow from the one before, by node's own hashing
function walk(lines) {
  var prev = new Array(65).join('0'), h = function (s) { return crypto.createHash('sha256').update(s).digest('hex'); };
  for (var i = 0; i < lines.length; i++) {
    var e; try { e = JSON.parse(lines[i]); } catch (x) { return i + 1; }
    if (e.prev !== prev) return i + 1; if (e.hash !== h(e.prev + J([e.seq, e.actor, e.meta, e.opsDigest]))) return i + 1; if (!e.payload || h(J(e.payload.ops)) !== e.opsDigest) return i + 1; prev = e.hash;
  }
  return 0;
}
function layerOf(bytes, p) { return PO.open(pdfjs, bytes).then(async function (doc) { var R = RR.read(doc.items, { page: p }), runs = await PW.listRuns(bytes, p); return { R: R, T: EL.targets(runs, R, [], null, doc.items[p - 1]) }; }); }

function serve() {
  var MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.pdf': 'application/pdf', '.css': 'text/css', '.md': 'text/plain' }, mut = MUTANTS[MUTANT];
  var srv = http.createServer(function (q, s) {
    var u = decodeURIComponent(q.url.split('?')[0]), p = path.join(ROOT, u); if (p.indexOf(ROOT) !== 0) { s.writeHead(403); return s.end(); } if (/\/$/.test(p)) p += 'index.html';
    fs.readFile(p, function (e, b) {
      if (e) { s.writeHead(404); return s.end(); }
      if (mut && path.relative(ROOT, p) === mut.file) { var t = b.toString('utf8'); if (t.indexOf(mut.from) < 0) say('§VF-MUTANT-BROKEN marker not found: ' + mut.from); b = Buffer.from(t.replace(mut.from, mut.to), 'utf8'); }
      s.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); s.end(b);
    });
  });
  return new Promise(function (r) { srv.listen(0, '127.0.0.1', function () { r(srv); }); });
}

async function main(ledger) {
  if (!puppeteer) { ORDER.forEach(function (c) { inconclusive(c, 'puppeteer is not installed: the page was not driven'); }); return; }
  var srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port + '/pdf/index.html';
  var br = await puppeteer.launch({ headless: 'new', userDataDir: path.join(TMP, 'profile'), args: ['--no-sandbox', '--disable-gpu'] });
  var ctx = br.defaultBrowserContext(); await ctx.overridePermissions('http://127.0.0.1:' + srv.address().port, ['clipboard-read', 'clipboard-write', 'clipboard-sanitized-write']).catch(function () {});
  var pg = await br.newPage(), logs = [], errs = []; await pg.setViewport({ width: 1500, height: 950 });
  pg.on('console', function (m) { logs.push(m.text()); }); pg.on('pageerror', function (e) { errs.push(String(e).slice(0, 200)); });
  var cdp = await pg.target().createCDPSession(); await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: path.join(TMP, 'dl') }).catch(function () {});
  var waitLog = async function (re, from, ms) { for (var t = 0; t < (ms || 20000); t += 50) { var l = logs.slice(from).filter(function (x) { return re.test(x); })[0]; if (l) return l; await sleep(50); } return null; };
  var waitFor = async function (fn, ms, arg) { for (var t = 0; t < (ms || 8000); t += 50) { var v = await pg.evaluate(fn, arg).catch(function () { return null; }); if (v) return v; await sleep(50); } return null; };
  var open = async function (bytes) { var f = tmpFile(bytes), n = logs.length, r = await Promise.all([pg.waitForFileChooser(), pg.click('#b-open')]); await r[0].accept([f]); var l = await waitLog(/^§PDFED-OPEN ok=true/, n, 30000); await waitLog(/^§PDFHIST-OPEN /, n, 30000); await waitLog(/^§EDSHEET-LAYER page=1/, n, 30000); await sleep(300); return l; };
  var bytesOf = async function (prop) { var s = await pg.evaluate(function (pp) { var u = window.PdfPage.state[pp]; if (!u) return null; var s = ''; for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }, prop); return s ? new Uint8Array(Buffer.from(s, 'base64')) : null; };
  var scrollTo = function (p) { return pg.evaluate(function (n) { document.querySelector('.pg[data-p="' + n + '"]').scrollIntoView({ block: 'start' }); }, p); };
  var typeOn = async function (sel, text) {
    var n = logs.length; await pg.$eval(sel, function (e) { e.scrollIntoView({ block: 'center' }); }); await sleep(150); var c = await pg.$eval(sel, function (e) { var b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
    await pg.mouse.click(c.x, c.y, { clickCount: 2 }); await pg.waitForSelector('.el-ed input', { timeout: 5000 }); await pg.$eval('.el-ed input', function (i) { i.select(); }); await pg.keyboard.type(text); await pg.keyboard.press('Enter');
    var l = await waitLog(/^§EDSHEET-EDIT /, n, 15000); await waitLog(/^§EDSHEET-LAYER/, n, 15000); await sleep(200); return l;
  };
  var panel = async function () {   // press the button, read the panel's DOM and the § line
    var n = logs.length; await pg.click('#vf-btn'); var l = await waitLog(/^§VERIFY-PANEL /, n, 15000), vl = logs.slice(n).filter(function (x) { return /^§VERIFY /.test(x); })[0] || null;
    var d = await pg.evaluate(function () { var p = document.getElementById('vf-panel'); if (!p || p.hidden) return null; var sha = document.getElementById('vf-sha'); return { state: p.dataset.state, text: p.innerText, paras: Array.prototype.map.call(p.querySelectorAll('p'), function (x) { return x.textContent; }), sha: sha ? sha.textContent : null, head: p.querySelector('.vf-h') ? p.querySelector('.vf-h').textContent : '' }; });
    if (d) TEXTS.push({ state: d.state, text: d.text }); return { d: d, panelLog: l, vlog: vl };
  };
  var saved = null;
  try {
    await pg.goto(base, { waitUntil: 'load' }); await waitLog(/^§PDFED-BOOT/, 0, 10000);
    // ── make the saved file: two edits through the real page (page 2 a word, page 3 a figure), then Download PDF ──
    var o = await open(ledger); await scrollTo(2); await waitFor(function () { var S = window.PdfPage.state; return S.layer && S.layer.page === 2; }, 8000);
    var s2 = await pg.evaluate(function () { var x = window.PdfPage.state.layer.targets.list.filter(function (q) { return q.text === 'Accrued costs' && !q.lock; })[0]; return x ? '.el-layer[data-page="2"] .el-t[data-id="' + x.id + '"]' : null; });
    var e2 = s2 && await typeOn(s2, 'Accrued fees'); await scrollTo(3); await waitFor(function () { var S = window.PdfPage.state; return S.layer && S.layer.page === 3; }, 8000);
    var s3 = await pg.evaluate(function () { var S = window.PdfPage.state, a = Object.keys(S.layer.R.sheet).filter(function (k) { return S.layer.R.sheet[k].text === '6,835.46'; })[0], x = S.layer.targets.list.filter(function (q) { return q.cell === a && !q.lock; })[0]; return x ? '.el-layer[data-page="3"] .el-t[data-id="' + x.id + '"]' : null; });
    var e3 = s3 && await typeOn(s3, '6,835.50'); var n = logs.length; await pg.click('#b-pdf'); await waitLog(/^§PDFWR-DOWNLOAD/, n, 20000); saved = await bytesOf('lastPdf');
    say('§VF-MADE edit2=' + !!(e2 && /ok=true/.test(e2)) + ' edit3=' + !!(e3 && /ok=true/.test(e3)) + ' savedBytes=' + (saved ? saved.length : 0) + ' sha=' + (saved ? shaHex(saved).slice(0, 12) : '-'));
    if (!saved) { ['VF1', 'VF2', 'VF3'].forEach(function (c) { check(c, 'made', 'the saved file was made through the page', false, 'no download'); }); }

    // ── VF1 ──
    await guard('VF1', async function () {
      if (!saved) return; var d0 = await PO.open(pdfjs, saved), lines = d0.history || [], ents = lines.map(function (l) { return JSON.parse(l); });
      check('VF1', 'made', 'the downloaded file carries a history of 3 or more entries that node\'s own chain walk accepts (first break: none)', lines.length >= 3 && walk(lines) === 0, { n: lines.length, walk: walk(lines) });
      await open(saved); var r = await panel(), d = r.d; check('VF1', 'panel', 'the panel opened (state attribute present)', !!d, r.panelLog); if (!d) return;
      var first = ents[0], last = ents[ents.length - 1], h = function (e) { return crypto.createHash('sha256').update(e.prev + J([e.seq, e.actor, e.meta, e.opsDigest])).digest('hex'); };
      check('VF1', 'state-ok', 'state ok (the chain is intact and the printed figures equal the latest recorded state)', d.state === 'ok', d.state);
      check('VF1', 'entries', 'the entry count is the history\'s own line count (' + lines.length + ')', new RegExp('has ' + lines.length + ' entries').test(d.text), d.paras);
      var fl = 'First entry: ' + first.actor + ', ' + first.at.replace('T', ' ').replace(/\.\d+Z$/, 'Z') + ' (as recorded). Last entry: ' + last.actor + ', ' + last.at.replace('T', ' ').replace(/\.\d+Z$/, 'Z') + ' (as recorded).';
      check('VF1', 'who-when', 'who and when of the FIRST and LAST entries are the lines\' own actor and time: "' + fl + '"', d.text.indexOf(fl) >= 0, d.paras);
      check('VF1', 'fingerprints', 'fingerprints are the first 12 hex of the genesis hash and of the head hash, RECOMPUTED by node (' + h(first).slice(0, 12) + ', ' + h(last).slice(0, 12) + ')', d.text.indexOf('first entry ' + h(first).slice(0, 12) + ', last entry ' + h(last).slice(0, 12)) >= 0 && h(first) === first.hash && h(last) === last.hash, d.paras);
      check('VF1', 'figures-match', 'it says the printed figures equal the latest recorded state', /equal the latest recorded state/.test(d.text), d.paras);
      check('VF1', 'sha-shown', 'the file\'s SHA-256 is shown and equals node\'s (' + shaHex(saved).slice(0, 12) + ')', d.sha === shaHex(saved), d.sha);
      say('§VF-DETAIL1 state=' + d.state + ' entries=' + lines.length + ' genesis=' + h(first).slice(0, 12) + ' head=' + h(last).slice(0, 12) + ' actors=' + J(ents.map(function (e) { return e.actor; })));
    });

    // ── VF2 ──
    await guard('VF2', async function () {
      if (!saved) return; var L3 = await layerOf(saved, 3), a = Object.keys(L3.R.sheet).filter(function (k) { return L3.R.sheet[k].text === '6,835.50'; })[0], t = a && L3.T.list.filter(function (x) { return x.cell === a && !x.lock; })[0];
      check('VF2', 'target', 'the saved file\'s page 3 holds the figure 6,835.50 as a writable cell (' + a + ')', !!t, a); if (!t) return;
      var W = await PW.rewriteText(saved, [{ cell: a, page: 3, box: t.box, oldText: '6,835.50', newText: '6,835.60', align: PW.alignOf(L3.R, a) }], { substitute: true });
      check('VF2', 'rewritten', 'the writer rewrote it WITHOUT recording (no history entry added)', W.ok, W.refused); if (!W.ok) return;
      var f0 = tmpFile(saved), f1 = tmpFile(W.bytes), t0 = popplerToks(f0, 3), t1 = popplerToks(f1, 3);
      check('VF2', 'poppler-sees', 'poppler reads the change on page 3: 6,835.50 gone, 6,835.60 there', t0.indexOf('6,835.50') >= 0 && t1.indexOf('6,835.50') < 0 && t1.indexOf('6,835.60') >= 0, { before: t0.indexOf('6,835.50'), after: t1.indexOf('6,835.60') });
      var d1 = await PO.open(pdfjs, W.bytes); check('VF2', 'history-unchanged', 'the file still carries the same history lines as before (it still verifies by node\'s walk)', J(d1.history) === J((await PO.open(pdfjs, saved)).history) && walk(d1.history) === 0, d1.history && d1.history.length);
      await open(W.bytes); var r = await panel(), d = r.d; check('VF2', 'panel', 'the panel opened', !!d, r.panelLog); if (!d) return;
      check('VF2', 'state', 'state mismatch (not ok)', d.state === 'mismatch', d.state);
      check('VF2', 'first-difference', 'it names the first difference: page 3, cell ' + a + ' prints "6835.6"; the record says "6835.5"', d.text.indexOf('First difference: page 3, cell ' + a + ' prints "6835.6"; the record says "6835.5".') >= 0, d.paras);
      check('VF2', 'one-cell', 'it counts exactly 1 differing cell', /\b1 of \d+ cells differ/.test(d.text), d.paras);
      check('VF2', 'outside', 'it says the text was changed outside this page', /changed outside this page/.test(d.text), d.paras);
    });

    // ── VF3 ──
    await guard('VF3', async function () {
      if (!saved) return; var lines = (await PO.open(pdfjs, saved)).history, N = lines.length, ent = JSON.parse(lines[1]); ent.actor = 'someone-else';
      var edited = lines.slice(); edited[1] = J(ent); var removed = lines.filter(function (l, i) { return i !== 1; });
      for (var c of [['edited', edited], ['removed', removed]]) {
        var T = await PH.save(PW, saved, c[1]); check('VF3', c[0] + '-made', c[0] + ': the history inside the file was ' + (c[0] === 'edited' ? 'hand-edited at entry 2 (actor)' : 'cut by one line (entry 2)') + '; node\'s own chain walk says it breaks at entry ' + walk(c[1]), T.ok && walk(c[1]) === 2, { walk: walk(c[1]) });
        await open(T.bytes); var r = await panel(), d = r.d; if (!d) { check('VF3', c[0] + '-panel', 'the panel opened', false, r.panelLog); continue; }
        var exp = walk(c[1]); check('VF3', c[0] + '-state', c[0] + ': state broken', d.state === 'broken', d.state);
        check('VF3', c[0] + '-entry', c[0] + ': the panel says it breaks at entry ' + exp + ' of ' + c[1].length, d.text.indexOf('breaks at entry ' + exp + ' of ' + c[1].length) >= 0, d.paras);
        check('VF3', c[0] + '-no-ok', c[0] + ': nothing says the record is intact or the figures equal the record', !/is intact|equal the latest recorded state/.test(d.text), d.paras);
      }
    });

    // ── VF4 ──
    await guard('VF4', async function () {
      await open(ledger); var r = await panel(), d = r.d; check('VF4', 'panel', 'the panel opened on the plain file', !!d, r.panelLog); if (!d) return;
      var f = tmpFile(ledger), want = HAVE.sha ? cp.spawnSync('sha256sum', [f], { encoding: 'utf8' }).stdout.split(' ')[0] : shaHex(ledger);
      check('VF4', 'state-none', 'state none: "No history inside this file", and it says an ordinary PDF carries none', d.state === 'none' && /No history inside this file/.test(d.head) && /ordinary PDF carries none/.test(d.text), { state: d.state, head: d.head });
      check('VF4', 'sha-equals-sha256sum', 'the panel\'s SHA-256 equals `sha256sum` of the file (' + want.slice(0, 12) + ')', d.sha === want && /^[0-9a-f]{64}$/.test(d.sha || ''), { got: d.sha, want: want });
      check('VF4', 'not-claimed', 'no history, so nothing is called verified, intact or matching', !/verified|is intact|equal the latest/i.test(d.text), d.paras);
      var n = logs.length; await pg.click('#vf-copy'); var cl = await waitLog(/^§VERIFY-COPY /, n, 8000), clip = await pg.evaluate(function () { return navigator.clipboard.readText().catch(function () { return null; }); });
      check('VF4', 'copy', 'Copy puts exactly that SHA-256 on the clipboard (logged, and read back)', !!cl && /ok=true/.test(cl) && /length=64/.test(cl) && (clip === null ? true : clip === want), { cl: cl, clip: clip });
      say('§VF-DETAIL4 sha256=' + d.sha + ' clipboard=' + (clip === null ? 'unreadable' : clip === want ? 'equal' : 'DIFFERENT'));
      // an edit in the page changes the working copy, never the file as opened
      await pg.click('#vf-panel .vf-x'); await scrollTo(2); await waitFor(function () { var S = window.PdfPage.state; return S.layer && S.layer.page === 2; }, 8000);
      var s2 = await pg.evaluate(function () { var x = window.PdfPage.state.layer.targets.list.filter(function (q) { return q.text === 'Accrued costs' && !q.lock; })[0]; return x ? '.el-layer[data-page="2"] .el-t[data-id="' + x.id + '"]' : null; }); if (s2) await typeOn(s2, 'Accrued fees');
      var work = await bytesOf('bytes'); var r2 = await panel();
      check('VF4', 'as-opened-after-edit', 'after an edit in the page the SHA-256 shown is still the file AS OPENED (not the edited working copy ' + shaHex(work).slice(0, 12) + ')', !!r2.d && r2.d.sha === want && shaHex(work) !== want, { shown: r2.d && r2.d.sha, work: shaHex(work).slice(0, 12) });
    });

    // ── VF5 ──
    await guard('VF5', async function () {
      var L = require(path.join(PDFD, 'lib/pdf-lib/pdf-lib.min.js')), d = await L.PDFDocument.load(ledger), cx = d.context;
      var sig = cx.register(cx.obj({ Type: 'Sig', Filter: 'Adobe.PPKLite', SubFilter: 'adbe.pkcs7.detached', ByteRange: [0, 0, 0, 0], Contents: L.PDFHexString.of('00'), Name: 'Test Fixture' }));
      var fld = cx.register(cx.obj({ FT: 'Sig', Type: 'Annot', Subtype: 'Widget', T: L.PDFString.of('Signature1'), V: sig, Rect: [0, 0, 0, 0], P: d.getPages()[0].ref, F: 132 }));
      d.catalog.set(L.PDFName.of('AcroForm'), cx.register(cx.obj({ Fields: [fld], SigFlags: 3 }))); d.getPages()[0].node.set(L.PDFName.of('Annots'), cx.obj([fld]));
      var signed = new Uint8Array(await d.save({ useObjectStreams: false })), packed = new Uint8Array(await (await L.PDFDocument.load(ledger)).save());
      var count = function (b, re) { var s = Buffer.from(b.buffer, b.byteOffset, b.length).toString('latin1'); return (s.match(re) || []).length; }, cnt = function (b) { return { f: count(b, /\/FT\s*\/Sig(?![A-Za-z0-9])/g), d: count(b, /\/Type\s*\/Sig(?![A-Za-z0-9])/g), r: count(b, /\/ByteRange\s*\[/g), o: count(b, /\/Type\s*\/ObjStm/g) > 0 }; };
      var cases = [['signed', signed, 1], ['plain', ledger, 0], ['packed', packed, 0]];
      for (var c of cases) {
        var ind = cnt(c[1]), ps = HAVE.pdfsig ? (cp.spawnSync('pdfsig', [tmpFile(c[1])], { encoding: 'utf8' }).stdout.match(/Signature #\d+/g) || []).length : -1;
        check('VF5', c[0] + '-independent', c[0] + ': the witness\'s own byte count (' + J(ind) + ') and pdfsig (' + ps + ' signatures) agree on whether a signature is there', (ind.f > 0) === (c[2] > 0) && (ps < 0 || ps === c[2]), { ind: ind, ps: ps });
        await open(c[1]); var r = await panel(), dd = r.d; if (!dd) { check('VF5', c[0] + '-panel', 'the panel opened', false, r.panelLog); continue; }
        var want = ind.f || ind.d || ind.r ? 'Signature entries in the file as stored: ' + ind.f + ' signature field' + (ind.f === 1 ? '' : 's') + ' (/FT /Sig), ' + ind.d + ' signature dictionar' + (ind.d === 1 ? 'y' : 'ies') + ' (/Type /Sig), ' + ind.r + ' /ByteRange. This page does not check certificates.' : 'No signature fields or /ByteRange were found in the file as stored (/FT /Sig, /Type /Sig, /ByteRange). This page does not check certificates.';
        check('VF5', c[0] + '-facts', c[0] + ': the panel\'s signature sentence is exactly the independent count: "' + want.slice(0, 80) + '..."', dd.text.indexOf(want) >= 0, dd.paras);
        check('VF5', c[0] + '-compressed', c[0] + ': it says objects are stored compressed exactly when the file has an object stream (' + ind.o + ')', /stored compressed \(\/ObjStm\)/.test(dd.text) === ind.o, { ind: ind.o });
        check('VF5', c[0] + '-no-certificates', c[0] + ': says the page does not check certificates; no praise or condemnation of the signature', /does not check certificates/.test(dd.text) && !/valid|trusted|genuine|authentic|safe|tamper/i.test(dd.text), dd.text.slice(0, 200));
      }
    });
  } finally {
    try { await br.close(); } catch (e) { /* gone */ } srv.close();
  }
  var perr = errs.filter(function (e) { return !/serviceWorker|ERR_/.test(e); }); say('§VF-PAGE-ERRORS count=' + perr.length + (perr.length ? ' first=' + J(perr[0]) : ''));
}

(async function () {
  say('§VF-SITE puppeteer=' + !!puppeteer + ' poppler=' + HAVE.poppler + ' pdfsig=' + HAVE.pdfsig + ' sha256sum=' + HAVE.sha + (MUTANT ? ' mutant=' + MUTANT : ''));
  var ledger = await FX.ledger(); say('§VF-FIXTURES ledger=' + ledger.length + ' sha=' + shaHex(ledger).slice(0, 12));
  await main(ledger);
  await guard('VF6', async function () {
    var FORBID = [/digital signature/i, /\bsafe\b/i, /authentic/i, /genuine/i, /tamper-?proof/i, /\bvalid/i, /trusted/i, /\bverified\b/i, /\bsecure\b/i, /\bproves?\b/i], states = {};
    TEXTS.forEach(function (t) { states[t.state] = 1; });
    check('VF6', 'states-seen', 'panels of all four states were read (none, ok, mismatch, broken)', ['none', 'ok', 'mismatch', 'broken'].every(function (s) { return states[s]; }), Object.keys(states));
    TEXTS.forEach(function (t, i) {
      var hit = FORBID.filter(function (re) { return re.test(t.text); }).map(String);
      check('VF6', 'panel-' + i + '-' + t.state, 'a ' + t.state + ' panel holds no verdict word (' + FORBID.length + ' forbidden patterns) and the "not who made it" sentence exactly once', !hit.length && t.text.split('It does not show who made it: the names in the record are as typed.').length === 2, { hit: hit });
    });
  });
  await guard('VF7', async function () {
    var sw = fs.readFileSync(path.join(PDFD, 'sw.js'), 'utf8'), html = fs.readFileSync(path.join(PDFD, 'index.html'), 'utf8');
    ['verify.js', 'verify_ui.js', 'explain.js', 'explain_ui.js'].forEach(function (f) { check('VF7', f, f + ' exists, is loaded by index.html and is in the service worker\'s ASSETS (the network-off run itself is W-PDF-OFFLINE)', fs.existsSync(path.join(PDFD, f)) && html.indexOf('<script src="' + f + '"') >= 0 && sw.indexOf("'" + f + "'") >= 0, f); });
  });
  var judged = 0, failed = 0, inc = [];
  ORDER.forEach(function (cs) { if (!CASES[cs] && MUTANT) return; var v = verdict(cs); judged += (CASES[cs] || { judged: 0 }).judged; if (v === 'FAIL') failed++; if (v === 'INCONCLUSIVE') inc.push(cs); });
  var tags = {}; CAP.forEach(function (l) { var t = (/^(§[A-Z0-9_]+(?:-[A-Z0-9_]+)*)/.exec(l) || [])[1]; if (t) tags[t] = (tags[t] || 0) + 1; }); say('§VF-SHIPPED-LOG node-side tags=' + J(tags));
  var killed = 0, total = 0;
  if (process.env.VF_MUTANTS === '1' && !MUTANT) {
    for (var name of Object.keys(MUTANTS)) {
      total++; var m = MUTANTS[name], ch = cp.spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { VF_MUTANT: name, VF_MUTANTS: '' }), encoding: 'utf8', maxBuffer: 1 << 26, timeout: 900000 });
      var out = ch.stdout || '', line = out.split('\n').filter(function (l) { return l.indexOf('§VF-' + m.kills + ' ') === 0; })[0] || '', cl = out.split('\n').filter(function (l) { return l.indexOf('case=' + m.kills + ' ') >= 0 && / FAIL /.test(l); }), crash = cl.length > 0 && cl.every(function (l) { return /key=crash/.test(l); }), brokenM = /§VF-MUTANT-BROKEN/.test(out);
      var k = / verdict=FAIL/.test(line) && !crash && !brokenM; if (k) killed++;
      say('§VF-MUTANT name=' + name + ' kills=' + m.kills + ' ' + (k ? 'KILLED' : 'SURVIVED' + (crash ? ' (crash only)' : '') + (brokenM ? ' (marker missing)' : '')) + ' failedChecks=' + cl.map(function (l) { return (/key=(\S+)/.exec(l) || [])[1]; }).join(','));
    }
    say('§VF-MUTANTS killed=' + killed + '/' + total);
  }
  var v = !judged || inc.length ? (failed ? 'FAIL' : 'INCONCLUSIVE') : failed || (total && killed < total) ? 'FAIL' : 'PASS';
  say('§VF-VERDICT ' + v + ' judged=' + judged + ' failed=' + failed + (inc.length ? ' inconclusive=' + inc.join(',') : '') + (total ? ' mutants=' + killed + '/' + total : '') + (MUTANT ? ' mutant=' + MUTANT : ''));
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) { /* tmp */ }
  process.exit(v === 'PASS' ? 0 : 1);
})().catch(function (e) { say('§VF-VERDICT FAIL crash ' + String(e && e.stack || e).slice(0, 600)); process.exit(1); });
