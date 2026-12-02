// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// redact_kit.js - the witness side of F1 (bim-compiler prompts/PDF_EDITING_BASICS.md F1): INDEPENDENT readers and the RAW BYTE SCAN. It shares no code with pdf/redact.js or pdf/audit.js.
//   rawFinds(bytes, needle) -> [place...]   every place the string is in the file: the raw bytes, a string written as UTF-16 or as hex, and (after inflating EVERY stream with node zlib) inside a stream,
//                                            as text and as the text a content stream draws (the strings of its Tj / TJ operators, joined). [] = nowhere.
//   popplerText / gsText / minerText / pdfdetach / pdfinfo / xmpOf: the other readers. A needle written through an Identity-H font subset is a glyph number, not letters: only the TEXT readers can find that.
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), zlib = require('zlib'), crypto = require('crypto');
var EMPTY = fs.mkdtempSync(path.join(os.tmpdir(), 'f1_empty_')), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'f1_kit_')), seq = 0;
function tmpFile(bytes) { var f = path.join(TMP, 'k' + (++seq) + '.pdf'); fs.writeFileSync(f, bytes); return f; }
function sha(b) { return crypto.createHash('sha256').update(Buffer.from(b.buffer, b.byteOffset, b.length)).digest('hex'); }
function same(a, b) { return a.length === b.length && Buffer.from(a.buffer, a.byteOffset, a.length).equals(Buffer.from(b.buffer, b.byteOffset, b.length)); }
function variants(needle) {
  var l1 = Buffer.from(needle, 'latin1'), u16 = Buffer.from(needle, 'utf16le').swap16(), out = [['latin1', l1], ['utf16be', u16], ['utf8', Buffer.from(needle, 'utf8')], ['utf16le', Buffer.from(needle, 'utf16le')]];
  out.push(['hex', Buffer.from(l1.toString('hex'), 'latin1')], ['hex-utf16', Buffer.from(u16.toString('hex'), 'latin1')], ['HEX', Buffer.from(l1.toString('hex').toUpperCase(), 'latin1')], ['HEX-utf16', Buffer.from(u16.toString('hex').toUpperCase(), 'latin1')]);
  return out;
}
function has(buf, v) { return buf.indexOf(v) >= 0; }
// the text a content stream DRAWS: every Tj / TJ's strings (literal or hex), joined, one line per operator
function drawn(text) {
  var out = [], re = /\[((?:[^\]\\]|\\.)*)\]\s*TJ|(\((?:[^()\\]|\\.)*\)|<[0-9A-Fa-f\s]*>)\s*(?:Tj|'|")/g, m;
  function strs(s) { var r = '', q = /\(((?:[^()\\]|\\.)*)\)|<([0-9A-Fa-f\s]*)>/g, k; while ((k = q.exec(s))) { if (k[1] !== undefined) r += k[1].replace(/\\([()\\])/g, '$1').replace(/\\(\d{1,3})/g, function (_, o) { return String.fromCharCode(parseInt(o, 8)); }); else { var h = k[2].replace(/\s+/g, ''); if (h.length % 2) h += '0'; for (var i = 0; i < h.length; i += 2) r += String.fromCharCode(parseInt(h.substr(i, 2), 16)); } } return r; }
  while ((m = re.exec(text))) out.push(m[1] !== undefined ? strs(m[1]) : strs(m[2]));
  return out.join('\n');
}
function streams(bytes) {   // every stream's raw bytes with the object number, from a scan of the raw file (not the cross-reference: dead objects are streams too)
  var s = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.length).toString('latin1'), re = /(?:^|[\r\n])(\d+) (\d+) obj\b/g, m, out = [], all = [];
  while ((m = re.exec(s))) all.push({ n: Number(m[1]), at: m.index + (m[0][0] === '\r' || m[0][0] === '\n' ? 1 : 0) });
  all.forEach(function (o, i) { var end = i + 1 < all.length ? all[i + 1].at : s.length, body = s.slice(o.at, end), a = body.search(/stream\r?\n/); if (a < 0) return; var from = a + (body[a + 6] === '\r' ? 8 : 7), b = body.lastIndexOf('endstream'); if (b < from) b = body.length; out.push({ n: o.n, raw: Buffer.from(body.slice(from, b), 'latin1'), head: body.slice(0, a) }); });
  return out;
}
function inflated(raw) { try { return zlib.inflateSync(raw); } catch (e) { try { return zlib.inflateSync(raw, { finishFlush: zlib.constants.Z_SYNC_FLUSH }); } catch (e2) { return null; } } }
function rawFinds(bytes, needle) {
  var buf = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.length), V = variants(needle), where = [], seen = {};
  function note(w) { if (!seen[w]) { seen[w] = 1; where.push(w); } }
  V.forEach(function (v) { if (has(buf, v[1])) note('file:' + v[0]); });
  streams(bytes).forEach(function (st) {
    var z = inflated(st.raw); if (!z) return; var txt = z.toString('latin1');
    V.forEach(function (v) { if (has(z, v[1])) note('stream ' + st.n + ' (inflated):' + v[0]); });
    var d = drawn(txt); if (d && d.replace(/\s+/g, '').indexOf(needle.replace(/\s+/g, '')) >= 0) note('stream ' + st.n + ' (drawn text)');
    var nested = z.toString('latin1'); if (/^%PDF-/.test(nested)) rawFinds(new Uint8Array(z), needle).forEach(function (w) { note('stream ' + st.n + ' > ' + w); });
  });
  var d0 = drawn(buf.toString('latin1')); if (d0 && d0.replace(/\s+/g, '').indexOf(needle.replace(/\s+/g, '')) >= 0) note('file (drawn text, uncompressed)');
  return where;
}
function popplerText(f, p) { var a = ['-raw']; if (p) a.push('-f', String(p), '-l', String(p)); var o = cp.spawnSync('pdftotext', a.concat([f, '-']), { encoding: 'utf8', maxBuffer: 1 << 26 }); return o.stdout || ''; }
function gsText(f, p) { var a = ['-q', '-dNOPAUSE', '-dBATCH', '-sDEVICE=txtwrite']; if (p) a.push('-dFirstPage=' + p, '-dLastPage=' + p); var o = cp.spawnSync('gs', a.concat(['-sOutputFile=-', f]), { encoding: 'utf8', maxBuffer: 1 << 26 }); return o.stdout || ''; }
function minerText(f, p) { var o = cp.spawnSync('python3', ['-c', 'import sys\nfrom pdfminer.high_level import extract_text\nsys.stdout.write(extract_text(sys.argv[1], page_numbers=([int(sys.argv[2]) - 1] if sys.argv[2] != "0" else None)))', f, String(p || 0)], { encoding: 'utf8', maxBuffer: 1 << 26, cwd: EMPTY }); return o.stdout || ''; }
function pdfinfo(f) { var o = cp.spawnSync('pdfinfo', ['-meta', f], { encoding: 'utf8', maxBuffer: 1 << 26 }); return o.stdout || ''; }
function pdfdetachList(f) { var o = cp.spawnSync('pdfdetach', ['-list', f], { encoding: 'utf8' }); return o.stdout || ''; }
function pdfdetachAll(f) { var d = fs.mkdtempSync(path.join(TMP, 'det_')); cp.spawnSync('pdfdetach', ['-saveall', '-o', d + '/', f], { encoding: 'utf8' }); return fs.readdirSync(d).map(function (n) { return { name: n, bytes: fs.readFileSync(path.join(d, n)) }; }); }
function squash(s) { return String(s).replace(/\s+/g, ''); }
function readersFind(bytes, needle) {   // which of the text readers (poppler, ghostscript, pdfminer) see the string anywhere in the file
  var f = tmpFile(bytes), out = [], n = squash(needle);
  if (squash(popplerText(f)).indexOf(n) >= 0) out.push('poppler'); if (squash(gsText(f)).indexOf(n) >= 0) out.push('ghostscript'); if (squash(minerText(f)).indexOf(n) >= 0) out.push('pdfminer');
  var det = pdfdetachAll(f); det.forEach(function (d) { if (d.bytes.indexOf(Buffer.from(needle, 'latin1')) >= 0) out.push('pdfdetach:' + d.name); });
  if (pdfinfo(f).indexOf(needle) >= 0) out.push('pdfinfo');
  return out;
}
function everywhere(bytes, needle) { return { raw: rawFinds(bytes, needle), readers: readersFind(bytes, needle) }; }
function toks(t) { return String(t).split(/\s+/).filter(Boolean); }
function multiset(a) { var m = {}; a.forEach(function (t) { m[t] = (m[t] || 0) + 1; }); return m; }
function diffToks(before, after) { var b = multiset(before), a = multiset(after), removed = [], added = []; Object.keys(b).forEach(function (k) { for (var i = 0; i < b[k] - (a[k] || 0); i++) removed.push(k); }); Object.keys(a).forEach(function (k) { for (var i = 0; i < a[k] - (b[k] || 0); i++) added.push(k); }); return { removed: removed.sort(), added: added.sort() }; }
function objScan(bytes) { var s = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.length).toString('latin1'), re = /(?:^|[\r\n])(\d+) (\d+) obj\b([\s\S]*?)\bendobj/g, m, out = {}; while ((m = re.exec(s))) out[m[1]] = m[3]; return out; }
function raster(f, p, r) { var base = path.join(TMP, 'r' + (++seq)); cp.spawnSync('pdftoppm', ['-gray', '-r', String(r || 60), '-f', String(p), '-l', String(p), f, base]); var fn = fs.readdirSync(TMP).filter(function (x) { return x.indexOf(path.basename(base)) === 0; })[0]; return fn ? fs.readFileSync(path.join(TMP, fn)) : null; }
// ── the witness harness: verdict lines, mutants by text replacement, a local server and a real headless Chromium on pdf/index.html ──
var http = require('http');
var ROOT = path.join(__dirname, '..', '..'), PDFD = path.join(ROOT, 'pdf');
function harness(prefix, order, mutants) {
  var H = { CASES: {}, MUTANT: process.env[prefix + '_MUTANT'] || '', say: function (s) { process.stdout.write(s + '\n'); }, J: JSON.stringify };
  var MUT = H.MUTANT ? mutants[H.MUTANT] : null; H.mut = MUT;
  H.check = function (cs, key, rule, ok, info) { var c = H.CASES[cs] = H.CASES[cs] || { judged: 0, failed: 0, inc: null }; c.judged++; if (!ok) c.failed++; H.say('  §' + prefix + '-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + H.J(info).slice(0, 600))); };
  H.inconclusive = function (cs, why) { var c = H.CASES[cs] = H.CASES[cs] || { judged: 0, failed: 0, inc: null }; c.inc = why; H.say('  §' + prefix + '-INCONCLUSIVE case=' + cs + ' why="' + why + '"'); };
  H.verdict = function (cs) { var c = H.CASES[cs] || { judged: 0, failed: 0, inc: null }, v = c.failed ? 'FAIL' : !c.judged || c.inc ? 'INCONCLUSIVE' : 'PASS'; H.say('§' + prefix + '-' + cs + ' verdict=' + v + (c.inc ? ' why="' + c.inc + '"' : '') + ' judged=' + c.judged + ' failed=' + c.failed + (H.MUTANT ? ' mutant=' + H.MUTANT : '')); return v; };
  H.guard = async function (cs, fn) { try { await fn(); } catch (e) { H.check(cs, 'crash', 'the case runs', false, String(e && e.stack || e).slice(0, 500)); } };
  H.finish = function () { var vs = order.map(H.verdict), failed = vs.filter(function (v) { return v === 'FAIL'; }).length, inc = vs.filter(function (v) { return v === 'INCONCLUSIVE'; }).length, judged = order.reduce(function (n, c) { return n + (H.CASES[c] ? H.CASES[c].judged : 0); }, 0), fl = order.reduce(function (n, c) { return n + (H.CASES[c] ? H.CASES[c].failed : 0); }, 0);
    H.say('§' + prefix + '-VERDICT ' + (failed ? 'FAIL' : inc ? 'INCONCLUSIVE' : 'PASS') + ' judged=' + judged + ' failed=' + fl + ' cases=' + order.length + ' inconclusive=' + inc + (H.MUTANT ? ' mutant=' + H.MUTANT : '')); return failed ? 1 : 0; };
  // a copy of the pdf/ files with the mutant's text replacement applied (the tree is never touched); returns the folder
  H.mutantDir = function () {
    if (!MUT) return PDFD; var d = fs.mkdtempSync(path.join(os.tmpdir(), prefix.toLowerCase() + '_mut_'));
    fs.readdirSync(PDFD).filter(function (f) { return /\.(js|html)$/.test(f); }).forEach(function (f) { fs.copyFileSync(path.join(PDFD, f), path.join(d, f)); });
    (MUT.edits || [MUT]).forEach(function (e) { var f = path.join(d, e.file), t = fs.readFileSync(f, 'utf8'); if (t.indexOf(e.from) < 0) H.say('§' + prefix + '-MUTANT-BROKEN marker not found: ' + e.from); fs.writeFileSync(f, t.replace(e.from, e.to)); });
    return d;
  };
  return H;
}
function serve(rootDir) {   // pdf/ may be a mutated copy: /pdf/* is served from rootDir, everything else from the repo
  var MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.pdf': 'application/pdf', '.css': 'text/css', '.md': 'text/plain' };
  var srv = http.createServer(function (q, s) {
    var u = decodeURIComponent(q.url.split('?')[0]), p = u.indexOf('/pdf/') === 0 && rootDir !== PDFD ? path.join(rootDir, u.slice(5)) : path.join(ROOT, u); if (/\/$/.test(p)) p += 'index.html';
    fs.readFile(p, function (e, b) { if (e && rootDir !== PDFD && u.indexOf('/pdf/') === 0) return fs.readFile(path.join(ROOT, u), function (e2, b2) { if (e2) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': MIME[path.extname(u)] || 'application/octet-stream' }); s.end(b2); }); if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); s.end(b); });
  });
  return new Promise(function (r) { srv.listen(0, '127.0.0.1', function () { r(srv); }); });
}
var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
async function launch(rootDir) {
  var puppeteer = null; try { puppeteer = require('puppeteer'); } catch (e) { try { puppeteer = require(path.join(process.env.HOME, 'bim-compiler', 'node_modules', 'puppeteer')); } catch (e2) { return null; } }
  var srv = await serve(rootDir), base = 'http://127.0.0.1:' + srv.address().port + '/pdf/index.html';
  var br = await puppeteer.launch({ headless: 'new', userDataDir: path.join(TMP, 'profile' + (++seq)), args: ['--no-sandbox', '--disable-gpu'] }), pg = await br.newPage(), logs = [], errs = []; await pg.setViewport({ width: 1500, height: 950 });
  pg.on('console', function (m) { logs.push(m.text()); }); pg.on('pageerror', function (e) { errs.push(String(e).slice(0, 200)); });
  var cdp = await pg.target().createCDPSession(); await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: path.join(TMP, 'dl') }).catch(function () {});
  await pg.goto(base);
  var P = { pg: pg, logs: logs, errs: errs, br: br, srv: srv, sleep: sleep };
  P.waitLog = async function (re, from, ms) { for (var t = 0; t < (ms || 20000); t += 50) { var l = logs.slice(from).filter(function (x) { return re.test(x); })[0]; if (l) return l; await sleep(50); } return null; };
  P.waitFor = async function (fn, ms, arg) { for (var t = 0; t < (ms || 8000); t += 50) { var v = await pg.evaluate(fn, arg).catch(function () { return null; }); if (v) return v; await sleep(50); } return null; };
  P.open = async function (bytes) { var f = tmpFile(bytes), n = logs.length, r = await Promise.all([pg.waitForFileChooser(), pg.click('#b-open')]); await r[0].accept([f]); var l = await P.waitLog(/^§PDFED-OPEN ok=true/, n, 30000); await P.waitLog(/^§EDSHEET-LAYER page=1/, n, 30000); await sleep(400); return l; };
  P.bytesOf = async function (prop) { var s = await pg.evaluate(function (pp) { var u = window.PdfPage.state[pp]; if (!u) return null; var s = ''; for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }, prop); return s ? new Uint8Array(Buffer.from(s, 'base64')) : null; };
  P.targetSel = function (p, text) { return pg.evaluate(function (n, t) { var S = window.PdfPage.state; if (!S.layer || S.layer.page !== n) return null; var x = S.layer.targets.list.filter(function (q) { return q.text === t && !q.lock; })[0]; return x ? '.el-layer[data-page="' + n + '"] .el-t[data-id="' + x.id + '"]' : null; }, p, text); };
  P.typeOn = async function (sel, text) {
    var n = logs.length; await pg.$eval(sel, function (e) { e.scrollIntoView({ block: 'center' }); }); await sleep(150); var c = await pg.$eval(sel, function (e) { var b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
    await pg.mouse.click(c.x, c.y, { clickCount: 2 }); await pg.waitForSelector('.el-ed input', { timeout: 5000 }); await pg.$eval('.el-ed input', function (i) { i.select(); }); if (text) await pg.keyboard.type(text); else await pg.keyboard.press('Delete'); await pg.keyboard.press('Enter');
    var l = await P.waitLog(/^§EDSHEET-EDIT /, n, 15000); await P.waitLog(/^§EDSHEET-LAYER/, n, 8000); await sleep(250); return l;
  };
  P.download = async function () { var n = logs.length; await pg.click('#b-pdf'); var l = await P.waitLog(/^§PDFWR-DOWNLOAD/, n, 20000); return { line: l, bytes: await P.bytesOf('lastPdf') }; };
  P.close = async function () { try { await br.close(); } catch (e) { /* gone */ } srv.close(); };
  return P;
}
module.exports = { harness: harness, launch: launch, sleep: sleep, ROOT: ROOT, PDFD: PDFD, rawFinds: rawFinds, everywhere: everywhere, readersFind: readersFind, popplerText: popplerText, gsText: gsText, minerText: minerText, pdfinfo: pdfinfo, pdfdetachList: pdfdetachList, pdfdetachAll: pdfdetachAll, tmpFile: tmpFile, sha: sha, same: same, toks: toks, diffToks: diffToks, objScan: objScan, raster: raster, streams: streams, inflated: inflated, squash: squash, TMP: TMP, EMPTY: EMPTY };
