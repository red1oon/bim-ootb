#!/usr/bin/env node
// ⚠ DO NOT REMOVE - W-PICTURES-A (bim-compiler prompts/PDF_EDITING_BASICS.md E3a: adjust an EXISTING picture). READ THE LOG after every run; the exit code is not evidence.
// THE ISSUE THIS PROVES OR DISPROVES: pictures are LOCKED today (SHEET_FRONT_DOOR §52 item 3: edit_layer.js lists every picture as locked; pdf_write.js only counts a `Do`). Can a picture's placement (the six numbers of the `cm` before its `Do`) be
//   rewritten IN PLACE so that INDEPENDENT readers see the picture exactly where / how big / how turned the edit asked, nothing else changed, undo byte-identical, every picture that cannot be adjusted refused WITH its reason, and does it work through the REAL page?
// Cases (each names its issue; verdict `§PICA-<case> verdict=PASS|FAIL|INCONCLUSIVE judged=N failed=M`, then `§PICA-VERDICT`):
//   PA1 REACH     list() on every made file = the expected pictures with the expected lock reasons; poppler's pdfimages count agrees          -> a picture invisible / a locked kind offered
//   PA2 MOVE      pdfminer LTImage bbox + poppler and ghostscript pixels at the new place                                                   -> the placement lands elsewhere / only our reader sees it
//   PA3 RESIZE    proportions kept by default, free only when asked, anchors, bad numbers refused                                           -> squashing
//   PA4 ROTATE/FLIP  the four quadrant colours land at the expected corners (poppler + ghostscript)                                        -> wrong direction / not about the centre
//   PA5 CROP      the cut part shows the page, the pixels stay in the file (pdfimages + object bytes), recrop = one clip, uncrop = original -> a crop that destroys pixels / leaves a stale clip
//   PA6 DELETE    page colour where it stood, no image on the page, the object still in the file, the other page untouched                   -> delete leaves it / removes more
//   PA7 REPLACE   PNG and JPEG fitted (not squashed) in the old place, an interlaced PNG refused, the old object still there                  -> squashed / old still drawn / a bad image written
//   PA8 NOTHING ELSE MOVED  object by object, other page's pixels, the edited page outside old U new box, the page text                      -> an edit disturbs the rest
//   PA9 REFUSALS  every locked fixture refused by its reason, bytes unchanged; all or nothing; duplicate; bad numbers; scaled / flipped pages land where asked -> silent write / unnamed refusal / scaled page lands elsewhere
//   PA10 UNDO HISTORY (page)   PA11 PAGE (page, real pointer and keys)   PA12 PUBLIC CORPUS (corpus_pictures.js)   PA13 PAGE 1 UNCHANGED (the existing witnesses, run before / after)
// Independent readers: pdfminer.six (LTImage bbox, python3 in an empty folder), poppler (pdftoppm pixels, pdfimages -list, pdftotext), ghostscript (ppmraw pixels), pdf.js (the page's own operator list), this file's own object scan.
// Command: node pdf/tests/witness_pictures_a.js   (PICA_MUTANTS=1 adds the mutant sweep; each mutant must turn its named case FAIL, a crash is not a kill)   INCONCLUSIVE when puppeteer / poppler / ghostscript / pdfminer are missing.
'use strict';
var fs = require('fs'), path = require('path'), http = require('http'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
if (!global.crypto || !global.crypto.subtle) global.crypto = crypto.webcrypto;
var ROOT = path.join(__dirname, '..', '..'), PDFD = path.join(ROOT, 'pdf'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'pica_')), EMPTY = fs.mkdtempSync(path.join(os.tmpdir(), 'pica_empty_'));
var puppeteer = null; try { puppeteer = require('puppeteer'); } catch (e) { try { puppeteer = require(path.join(process.env.HOME, 'bim-compiler', 'node_modules', 'puppeteer')); } catch (e2) { /* said below */ } }
var MUTANT = process.env.PICA_MUTANT || '';
var MUTANTS = {
  'move-ignored': { kills: 'PA2', file: 'pdf/pictures.js', from: 'M2 = mul(M, T(e.dx, e.dy));', to: 'M2 = mul(M, T(0, 0));' },
  'resize-free': { kills: 'PA3', file: 'pdf/pictures.js', from: 'sy = e.sy == null ? e.sx : e.sy; /*MUT-RESIZEFREE*/', to: 'sy = e.sy == null ? 1 : e.sy;' },
  'rotate-reversed': { kills: 'PA4', file: 'pdf/pictures.js', from: '[cs, sn, -sn, cs, 0, 0]); }', to: '[cs, -sn, sn, cs, 0, 0]); }' },
  'crop-no-clip': { kills: 'PA5', file: 'pdf/pictures.js', from: 'else sp.push({ s: cm.s, e: cm.s, text: cropText });', to: "else sp.push({ s: cm.s, e: cm.s, text: '' });", also: [['var chk = true; /*MUT-NOVERIFY*/', 'var chk = false;']] },
  'delete-keeps-do': { kills: 'PA6', file: 'pdf/pictures.js', from: "if (op === 'delete') sp.push({ s: cm.s, e: c.doE, text: '' });", to: "if (op === 'delete') sp.push({ s: cm.s, e: cm.e, text: '' });", also: [['var chk = true; /*MUT-NOVERIFY*/', 'var chk = false;']] },
  'replace-squashes': { kills: 'PA7', file: 'pdf/pictures.js', from: 'if (rn > ro) { sh = ro / rn; oy = (1 - sh) / 2; } else { sw = rn / ro; ox = (1 - sw) / 2; }', to: ';' },
  'used-twice-missed': { kills: 'PA9', file: 'pdf/pictures.js', from: 'if (byRef[c.ref] > 1) lk(', to: 'if (false) lk(' },
  'mask-missed': { kills: 'PA9', file: 'pdf/pictures.js', from: 'if ((d.SMask != null || d.Mask != null || F.res(d.ImageMask) === true) && !/^DoorImg', to: 'if (false && !/^DoorImg' },
  'clip-missed': { kills: 'PA9', file: 'pdf/pictures.js', from: 'if (!lock && c.foreign) lk(', to: 'if (false) lk(' },
  'shared-block-missed': { kills: 'PA9', file: 'pdf/pictures.js', from: 'if (!lock && c.paints !== 1) lk(', to: 'if (false) lk(' },
  'incoming-matrix-ignored': { kills: 'PA9', file: 'pdf/pictures.js', from: 'loc = mul(up2, Cin);', to: 'loc = up2;', also: [['var chk = true; /*MUT-NOVERIFY*/', 'var chk = false;']] },
  'history-cell-by-index': { kills: 'PA10', file: 'pdf/pictures.js', from: "cell: 'A' + pic.id,", to: "cell: 'A1'," },
  'undo-keeps-new': { kills: 'PA10', file: 'pdf/index.html', from: 'r = await swapTo(dir === \'undo\' ? u.before : u.after, u.page)', to: 'r = await swapTo(u.after, u.page)' },
  'page-lists-locked-as-adjustable': { kills: 'PA11', file: 'pdf/edit_layer.js', from: '/*MUT-PICLOCK*/', to: 'p.lock = null;' }
};
var PW0 = require(path.join(PDFD, 'pdf_write.js'));
var PP = loadMod(), PO = require(path.join(PDFD, 'pdf_open.js')), RR = require(path.join(PDFD, 'report_reader.js')), PH = require(path.join(PDFD, 'pdf_history.js')), SH = require(path.join(ROOT, 'erp/sheet_history.js'));
var pdfjs = require(path.join(ROOT, 'modeller/lib/pdfjs/pdf.min.js')); pdfjs.GlobalWorkerOptions.workerSrc = path.join(ROOT, 'modeller/lib/pdfjs/pdf.worker.min.js');
function loadMod() {   // a mutant of the engine file is written beside copies of its neighbours in a temp folder and required from there (the tree is never touched)
  var m = MUTANTS[MUTANT]; if (!m || m.file !== 'pdf/pictures.js') return require(path.join(PDFD, 'pictures.js'));
  var d = fs.mkdtempSync(path.join(os.tmpdir(), 'pica_mut_')), t = fs.readFileSync(path.join(PDFD, 'pictures.js'), 'utf8'); if (t.indexOf(m.from) < 0) process.stdout.write('§PICA-MUTANT-BROKEN marker not found: ' + m.from + '\n');
  (m.also || []).forEach(function (a) { if (t.indexOf(a[0]) < 0) process.stdout.write('§PICA-MUTANT-BROKEN marker not found: ' + a[0] + '\n'); t = t.replace(a[0], a[1]); }); fs.writeFileSync(path.join(d, 'pictures.js'), t.replace(m.from, m.to)); ['pdf_write.js', 'report_reader.js'].forEach(function (f) { fs.copyFileSync(path.join(PDFD, f), path.join(d, f)); }); return require(path.join(d, 'pictures.js'));
}
var FX = require('./pictures_fixture.js'), K = PW0.kit;
var CAP = [], oldLog = console.log; console.log = function () { CAP.push([].join.call(arguments, ' ')); };   // the shipped § lines of the node modules are kept in CAP, not mixed into the verdict lines
var CASES = {}, ORDER = ['PA1', 'PA2', 'PA3', 'PA4', 'PA5', 'PA6', 'PA7', 'PA8', 'PA9', 'PA10', 'PA11'], J = JSON.stringify;
var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
function say(s) { process.stdout.write(s + '\n'); }
function check(cs, key, rule, ok, info) { var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0, inc: null }; c.judged++; if (!ok) c.failed++; say('  §PICA-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' info=' + J(info).slice(0, 500))); }
function inconclusive(cs, why) { var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0, inc: null }; c.inc = why; say('  §PICA-INCONCLUSIVE case=' + cs + ' why="' + why + '"'); }
function verdict(cs) { var c = CASES[cs] || { judged: 0, failed: 0, inc: null }; var v = c.failed ? 'FAIL' : !c.judged || c.inc ? 'INCONCLUSIVE' : 'PASS'; say('§PICA-' + cs + ' verdict=' + v + (c.inc ? ' why="' + c.inc + '"' : '') + ' judged=' + c.judged + ' failed=' + c.failed); return v; }
async function guard(cs, fn) { try { await fn(); } catch (e) { check(cs, 'crash', 'the case runs', false, String(e && e.stack || e).slice(0, 500)); } }
function sha(b) { return crypto.createHash('sha256').update(Buffer.from(b.buffer, b.byteOffset, b.length)).digest('hex'); }
function same(a, b) { return a.length === b.length && Buffer.from(a.buffer, a.byteOffset, a.length).equals(Buffer.from(b.buffer, b.byteOffset, b.length)); }
var seq = 0; function tmpFile(bytes) { var f = path.join(TMP, 'f' + (++seq) + '.pdf'); fs.writeFileSync(f, bytes); return f; }
var HAVE = { poppler: cp.spawnSync('pdftoppm', ['-v']).status !== null && cp.spawnSync('pdfimages', ['-v']).status !== null, gs: cp.spawnSync('gs', ['--version']).status === 0, miner: cp.spawnSync('python3', ['-c', 'import pdfminer'], { cwd: EMPTY }).status === 0 };
function near(a, b, t) { return Math.abs(a - b) <= (t == null ? 0.02 : t); }
function boxNear(a, b, t) { return !!a && !!b && a.length === 4 && b.length === 4 && a.every(function (v, i) { return near(v, b[i], t); }); }
var PAGEH = 842, UPB = function (b) { return [b[0], PAGEH - b[3], b[2], PAGEH - b[1]]; };   // page points y down -> pdfminer's y up

// ── independent readers ──
function minerImages(f) {   // pdfminer: every LTImage with its bbox (y up) and source size, per page
  var code = 'import sys, json\nfrom pdfminer.high_level import extract_pages\nfrom pdfminer.layout import LTImage\nout=[]\ndef walk(o,pg):\n for c in o:\n  if isinstance(c,LTImage): out.append([pg,[c.x0,c.y0,c.x1,c.y1],list(c.srcsize)])\n  elif hasattr(c,"__iter__"): walk(c,pg)\nfor i,p in enumerate(extract_pages(sys.argv[1])): walk(p,i+1)\nprint(json.dumps(out))';
  var o = cp.spawnSync('python3', ['-c', code, f], { encoding: 'utf8', maxBuffer: 1 << 26, cwd: EMPTY }); try { return JSON.parse(o.stdout).map(function (x) { return { page: x[0], bbox: x[1], src: x[2] }; }); } catch (e) { return null; }
}
function ppm(buf) { var m = /^P6\s+(?:#[^\n]*\n\s*)*(\d+)\s+(\d+)\s+255\s/.exec(buf.toString('latin1', 0, 120)); if (!m) return null; var hdr = m[0].length; return { w: +m[1], h: +m[2], d: buf.subarray(hdr) }; }
function popplerRaster(f, p) { var base = path.join(TMP, 'pr' + (++seq)); cp.spawnSync('pdftoppm', ['-r', '72', '-f', String(p), '-l', String(p), '-singlefile', f, base]); try { return ppm(fs.readFileSync(base + '.ppm')); } catch (e) { return null; } }
function gsRaster(f, p) { var out = path.join(TMP, 'gr' + (++seq) + '.ppm'); cp.spawnSync('gs', ['-q', '-dNOPAUSE', '-dBATCH', '-sDEVICE=ppmraw', '-r72', '-dTextAlphaBits=1', '-dGraphicsAlphaBits=1', '-dFirstPage=' + p, '-dLastPage=' + p, '-sOutputFile=' + out, f], { maxBuffer: 1 << 26 }); try { return ppm(fs.readFileSync(out)); } catch (e) { return null; } }
function px(img, x, y) { x = Math.max(0, Math.min(img.w - 1, Math.round(x))); y = Math.max(0, Math.min(img.h - 1, Math.round(y))); var i = (y * img.w + x) * 3; return [img.d[i], img.d[i + 1], img.d[i + 2]]; }
var PAL = { R: [255, 0, 0], G: [0, 200, 0], B: [0, 0, 255], Y: [255, 255, 0], W: [255, 255, 255], M: [255, 0, 255], C: [0, 255, 255] };
function lab(c) { var best = null, bd = 1e9; Object.keys(PAL).forEach(function (k) { var d = Math.abs(c[0] - PAL[k][0]) + Math.abs(c[1] - PAL[k][1]) + Math.abs(c[2] - PAL[k][2]); if (d < bd) { bd = d; best = k; } }); return bd < 90 ? best : '?'; }
function quad(img, b) { var w = b[2] - b[0], h = b[3] - b[1]; return [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]].map(function (q) { return lab(px(img, b[0] + q[0] * w, b[1] + q[1] * h)); }).join(''); }   // TL TR BL BR, y-down box
function labAt(img, x, y) { return lab(px(img, x, y)); }
function diffOutside(a, b, regions, margin) {   // pixels that differ between two rasters outside every region (page points y down, +margin)
  if (!a || !b || a.w !== b.w || a.h !== b.h) return -1; var n = 0, m = margin == null ? 1.5 : margin;
  for (var y = 0; y < a.h; y++) for (var x = 0; x < a.w; x++) { var i = (y * a.w + x) * 3; if (a.d[i] === b.d[i] && a.d[i + 1] === b.d[i + 1] && a.d[i + 2] === b.d[i + 2]) continue; var inside = regions.some(function (r) { return x >= r[0] - m && x <= r[2] + m && y >= r[1] - m && y <= r[3] + m; }); if (!inside) n++; }
  return n;
}
function pdfimagesList(f) { var o = cp.spawnSync('pdfimages', ['-list', f], { encoding: 'utf8' }), rows = (o.stdout || '').split('\n').slice(2).filter(Boolean).map(function (l) { var t = l.trim().split(/\s+/); return { page: +t[0], num: +t[1], type: t[2], w: +t[3], h: +t[4] }; }); return rows.filter(function (r) { return r.type !== 'smask'; }); }   // a soft mask is listed as its own row: it is part of its picture, not another picture
function popplerText(f, p) { return cp.spawnSync('pdftotext', ['-raw', '-f', String(p), '-l', String(p), f, '-'], { encoding: 'utf8', maxBuffer: 1 << 26 }).stdout || ''; }
// this file's own object scan (classic files: pdf-lib without object streams, hand-written, and the engine's own output)
function objScan(bytes) { var s = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.length).toString('latin1'), re = /(?:^|[\r\n])(\d+) (\d+) obj\b([\s\S]*?)\bendobj/g, m, out = {}; while ((m = re.exec(s))) out[m[1]] = m[3]; return out; }
async function pdfjsImageBoxes(bytes, p) {   // the fourth reader: pdf.js's own operator list through the repo's reader (the boxes the page's layer starts from), y down
  var Rd = require(path.join(ROOT, 'modeller/pdf2dxf/pdf_reader.js'));
  var doc = await pdfjs.getDocument({ data: new Uint8Array(bytes), useSystemFonts: false }).promise, pg = await doc.getPage(p), ops = await pg.getOperatorList(), r = Rd.pagePaths(ops, pdfjs.OPS, pg.getViewport({ scale: 1 }).transform); return r.imageBoxes;
}
async function pageInfo(bytes, p) { var F = await new K.PdfFile(bytes).load(), pages = F.pages(), pg = pages[p - 1]; return { contents: F.contents(pg).map(String), content: String(F.contents(pg)[0]), holder: pg.inh.ResFrom != null ? pg.inh.ResFrom : pg.num }; }

// ── PA1 .. PA9: the engine half (node) ──
var EXPECT = {   // kind -> pages -> [[lock|null], ...]  (the made hand-written files)
  ok1: [[null]], twice: [['used-twice', 'used-twice']], shared2: [['shared-across-pages'], ['shared-across-pages']], alpha: [['masked-image']], nested: [[]], inline: [[]], fullpage: [['full-page-scan']], composite: [[null]],
  two: [[null, null]], sharedblock: [['shared-block']], clipafter: [['clipped-image']], clippath: [['clipped-image']], croppedByOther: [[null]], scaledpage: [[null]], flippedpage: [[null]], noq: [['unplaced']], mixed: [[null, 'masked-image']], rotatedpic: [[null]]
};
async function engineHalf(base) {
  var OLD = [100, 146, 228, 242];
  await guard('PA1', async function () {
    var bl = [await PP.list(base, 1), await PP.list(base, 2)];
    check('PA1', 'base-pages', 'the pdf-lib 2-page file: one adjustable picture on each page, at the placed boxes (pdf-lib writes THREE cm in one block: collapsed, not refused)', bl.every(function (l, i) { return l.length === 1 && !l[0].lock && boxNear(l[0].box, FX.BASE_BOX[i], 0.02); }), bl.map(function (l) { return l.map(function (x) { return [x.box, x.lock]; }); }));
    for (var k of Object.keys(EXPECT)) {
      var bytes = FX.raw(k), f = tmpFile(bytes), pl = pdfimagesList(f), exp = EXPECT[k];
      for (var p = 1; p <= exp.length; p++) {
        var l = await PP.list(bytes, p), got = l.map(function (x) { return x.lock; });
        check('PA1', k + '-p' + p, k + ' page ' + p + ': locks ' + J(exp[p - 1]), J(got) === J(exp[p - 1]) && !l.pageLock, { got: got, pageLock: l.pageLock && l.pageLock.reason });
        if (HAVE.poppler) { var n = pl.filter(function (r) { return r.page === p; }).length, mine = l.length + l.inline; check('PA1', k + '-p' + p + '-poppler', k + ' page ' + p + ': poppler\'s pdfimages finds ' + n + ' picture(s): the editor lists ' + l.length + ' + ' + l.inline + ' inline' + (l.forms ? ' + those inside ' + l.forms + ' form(s)' : ''), l.forms ? n >= mine : n === mine, { poppler: n, mine: mine, forms: l.forms }); }
        if (k === 'nested') check('PA1', 'nested-forms', 'nested: no direct picture, 1 form counted (the layer will lock pdf.js\'s box as form-xobject)', l.length === 0 && l.forms === 1, { forms: l.forms });
        if (k === 'inline') check('PA1', 'inline-counted', 'inline: no listed picture, 1 inline image counted with a box', l.length === 0 && l.inline === 1 && l.inlineBoxes.length === 1, { inline: l.inline });
      }
    }
    for (var kk of ['turned', 'sharedcontent']) { var lp = await PP.list(FX.raw(kk), 1); check('PA1', kk, kk + ': the page-level refusal of E1 applies (every picture of the page locked with the page reason)', !!lp.pageLock && lp.pageLock.reason === (kk === 'turned' ? 'rotated-page' : 'shared-content'), lp.pageLock); }
    if (HAVE.poppler) { var pb = await pdfjsImageBoxes(FX.raw('ok1'), 1); check('PA1', 'pdfjs-agrees', 'pdf.js (the page\'s own reader) puts its picture box where the editor lists the picture', pb.length === 1 && [pb[0][0], pb[0][1], pb[0][2], pb[0][3]].every(function (v, i) { return near(v, OLD[i], 0.5); }), pb); }
  });
  var rd = function (bytes, p) { return { f: tmpFile(bytes), pop: HAVE.poppler ? popplerRaster : null }; };
  // PA2 MOVE
  var moved = null;
  await guard('PA2', async function () {
    if (!HAVE.poppler || !HAVE.gs || !HAVE.miner) return inconclusive('PA2', 'poppler, ghostscript or pdfminer missing: no independent reader');
    var l1 = await PP.list(base, 1), l2 = await PP.list(base, 2), W = await PP.rewrite(base, [{ page: 1, pic: l1[0].id, op: 'move', dx: 80, dy: -30 }, { page: 2, pic: l2[0].id, op: 'move', dx: -40, dy: 25 }]);
    check('PA2', 'written', 'two moves, on page 1 and on page 2, in ONE write: ok', W.ok && W.changes.length === 2, W.refused); if (!W.ok) return; moved = W.bytes;
    var f0 = tmpFile(base), f1 = tmpFile(W.bytes), m0 = minerImages(f0), m1 = minerImages(f1), want = [[FX.BASE_BOX[0], 80, -30], [FX.BASE_BOX[1], -40, 25]];
    check('PA2', 'miner-found', 'pdfminer finds the two pictures before and after', !!m0 && !!m1 && m0.length === 2 && m1.length === 2, { m0: m0, m1: m1 });
    want.forEach(function (w, i) { var nb = [w[0][0] + w[1], w[0][1] + w[2], w[0][2] + w[1], w[0][3] + w[2]], got = m1 && m1.filter(function (x) { return x.page === i + 1; })[0]; check('PA2', 'miner-p' + (i + 1), 'pdfminer (a different parser) reads the page ' + (i + 1) + ' picture at the box moved by (' + w[1] + ', ' + w[2] + ') within 0.02 pt', !!got && boxNear(got.bbox, UPB(nb), 0.02) && got.src[0] === 64, { got: got && got.bbox, want: UPB(nb) }); });
    var pbx = await pdfjsImageBoxes(W.bytes, 1); check('PA2', 'pdfjs-p1', 'pdf.js reads the page 1 picture at the moved box', pbx.length === 1 && boxNear([pbx[0][0], pbx[0][1], pbx[0][2], pbx[0][3]], [180, 116, 308, 212], 0.5), pbx);
    [['poppler', popplerRaster], ['gs', gsRaster]].forEach(function (rr) {
      var a0 = rr[1](f0, 1), a1 = rr[1](f1, 1), nb = [180, 116, 308, 212], oldOnly = [101, 200];   // a point of the old box the new box does not cover
      check('PA2', rr[0] + '-new', rr[0] + ' sees the four colours R G B Y at the NEW box of page 1', !!a1 && quad(a1, nb) === 'RGBY', a1 && quad(a1, nb));
      check('PA2', rr[0] + '-old', rr[0] + ' sees the page colour where only the OLD box was', !!a0 && !!a1 && labAt(a0, 110, 230) === 'B' && labAt(a1, 110, 230) === 'W', { was: a0 && labAt(a0, 110, 230), now: a1 && labAt(a1, 110, 230) });
      var b0 = rr[1](f0, 2), b1 = rr[1](f1, 2), nb2 = [260, 547, 420, 667]; check('PA2', rr[0] + '-p2', rr[0] + ' sees RGBY at the moved box of page 2', !!b1 && quad(b1, nb2) === 'RGBY', b1 && quad(b1, nb2));
    });
  });
  // PA3 RESIZE
  await guard('PA3', async function () {
    if (!HAVE.miner) return inconclusive('PA3', 'pdfminer missing');
    var l = await PP.list(base, 1), id = l[0].id, b = l[0].box, w = b[2] - b[0], h = b[3] - b[1], one = async function (o) { var W = await PP.rewrite(base, [Object.assign({ page: 1, pic: id, op: 'resize' }, o)]); return W.ok ? { W: W, m: minerImages(tmpFile(W.bytes)).filter(function (x) { return x.page === 1; })[0] } : { W: W }; };
    var a = await one({ sx: 0.5 }); check('PA3', 'half', 'sx 0.5 (proportions kept by default): pdfminer reads width/2, height/2, top-left fixed', !!a.m && boxNear(a.m.bbox, UPB([b[0], b[1], b[0] + w / 2, b[1] + h / 2]), 0.02), a.m && a.m.bbox);
    check('PA3', 'aspect', 'the aspect ratio is unchanged to 1e-6 (no squashing)', !!a.m && Math.abs((a.m.bbox[2] - a.m.bbox[0]) / (a.m.bbox[3] - a.m.bbox[1]) - w / h) < 1e-6, a.m && a.m.bbox);
    var f = await one({ sx: 2, sy: 1 }); check('PA3', 'free', 'sx 2, sy 1 (free, asked for): only the width doubles', !!f.m && boxNear(f.m.bbox, UPB([b[0], b[1], b[0] + 2 * w, b[1] + h]), 0.02), f.m && f.m.bbox);
    var c = await one({ sx: 0.5, anchor: 'center' }); var cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2; check('PA3', 'center', 'anchor centre keeps the centre', !!c.m && boxNear(c.m.bbox, UPB([cx - w / 4, cy - h / 4, cx + w / 4, cy + h / 4]), 0.02), c.m && c.m.bbox);
    var z = await one({ sx: 0 }), y = await one({ sx: 1000 }); check('PA3', 'bad-numbers', 'sx 0 and sx 1000 are refused bad-edit, bytes unchanged', !z.W.ok && !y.W.ok && z.W.refused[0].reason === 'bad-edit' && y.W.refused[0].reason === 'bad-edit' && same(z.W.bytes, base) && same(y.W.bytes, base), [z.W.refused, y.W.refused]);
  });
  // PA4 ROTATE FLIP
  await guard('PA4', async function () {
    if (!HAVE.poppler || !HAVE.gs) return inconclusive('PA4', 'poppler or ghostscript missing');
    var l = await PP.list(base, 1), id = l[0].id, cases = [[{ op: 'rotate', deg: 90 }, 'BRYG'.replace('BRYG', 'BRYG')], [{ op: 'rotate', deg: 180 }, 'YBGR'], [{ op: 'rotate', deg: 270 }, 'GYRB'], [{ op: 'flip', axis: 'h' }, 'GRYB'], [{ op: 'flip', axis: 'v' }, 'BYRG']];
    // quadrant order read as TL TR BL BR.  Source: TL=R TR=G BL=B BR=Y.  rotate 90 clockwise: TL=B TR=R BL=Y BR=G
    cases[0][1] = 'BRYG';
    for (var cs of cases) {
      var W = await PP.rewrite(base, [Object.assign({ page: 1, pic: id }, cs[0])]); if (!W.ok) { check('PA4', cs[0].op + (cs[0].deg || cs[0].axis), 'the edit is written', false, W.refused); continue; }
      var f = tmpFile(W.bytes), nb = W.changes[0].after.box, name = cs[0].op + ' ' + (cs[0].deg || cs[0].axis);
      [['poppler', popplerRaster], ['gs', gsRaster]].forEach(function (rr) { var im = rr[1](f, 1); check('PA4', name + '-' + rr[0], name + ': ' + rr[0] + ' sees the quadrant colours TL TR BL BR = ' + cs[1] + ' at the new box', !!im && quad(im, nb) === cs[1], im && quad(im, nb)); });
      if (cs[0].deg === 90) { var m = HAVE.miner ? minerImages(f).filter(function (x) { return x.page === 1; })[0] : null; check('PA4', 'rot90-box', 'rotate 90: pdfminer reads the turned box (96 wide, 128 high, same centre)', !!m && boxNear(m.bbox, UPB([116, 130, 212, 258]), 0.02), m && m.bbox); }
    }
    var cur = base; for (var i = 0; i < 4; i++) { var li = await PP.list(cur, 1), Wi = await PP.rewrite(cur, [{ page: 1, pic: li[0].id, op: 'rotate', deg: 90 }]); if (!Wi.ok) break; cur = Wi.bytes; }
    var r0 = popplerRaster(tmpFile(base), 1), r4 = popplerRaster(tmpFile(cur), 1); check('PA4', 'four-turns', 'four 90-degree turns give back the original raster (poppler, every pixel)', !!r0 && !!r4 && diffOutside(r0, r4, [], 0) === 0, r0 && r4 && diffOutside(r0, r4, [], 0));
  });
  // PA5 CROP
  await guard('PA5', async function () {
    if (!HAVE.poppler || !HAVE.gs) return inconclusive('PA5', 'poppler or ghostscript missing');
    var l = await PP.list(base, 1), id = l[0].id, b = l[0].box, f0 = tmpFile(base), W = await PP.rewrite(base, [{ page: 1, pic: id, op: 'crop', rect: [b[0], b[1], (b[0] + b[2]) / 2, b[3]] }]);
    check('PA5', 'written', 'crop to the left half: ok', W.ok, W.refused); if (!W.ok) return; var f1 = tmpFile(W.bytes), l1 = await PP.list(W.bytes, 1);
    check('PA5', 'listed', 'the picture is listed again with its crop = the left half and its full box unchanged', boxNear(l1[0].crop, [b[0], b[1], (b[0] + b[2]) / 2, b[3]], 0.02) && boxNear(l1[0].box, b, 0.02) && !l1[0].lock, l1[0]);
    [['poppler', popplerRaster], ['gs', gsRaster]].forEach(function (rr) { var im = rr[1](f1, 1); check('PA5', rr[0], rr[0] + ': the left half still shows R (top) and B (bottom), the cut right half shows the page colour', !!im && labAt(im, b[0] + 16, b[1] + 24) === 'R' && labAt(im, b[0] + 16, b[3] - 24) === 'B' && labAt(im, b[2] - 16, b[1] + 24) === 'W' && labAt(im, b[2] - 16, b[3] - 24) === 'W', im && [labAt(im, b[0] + 16, b[1] + 24), labAt(im, b[2] - 16, b[1] + 24)]); });
    var il0 = pdfimagesList(f0).filter(function (r) { return r.page === 1; }), il1 = pdfimagesList(f1).filter(function (r) { return r.page === 1; }), o0 = objScan(base), o1 = objScan(W.bytes);
    check('PA5', 'pixels-kept', 'the pixels stay in the file: pdfimages still lists the same 64x48 picture on page 1 and the image object is byte-identical', il1.length === 1 && il1[0].w === 64 && il1[0].h === 48 && il0[0].num === il1[0].num && o0[il0[0].num] === o1[il0[0].num], { il0: il0, il1: il1 });
    var c2 = await PP.rewrite(W.bytes, [{ page: 1, pic: id, op: 'crop', rect: [(b[0] + b[2]) / 2, b[1], b[2], (b[1] + b[3]) / 2] }]); check('PA5', 'recrop', 'a second crop (top-right quarter) is written', c2.ok, c2.refused);
    if (c2.ok) { var pi = await pageInfo(c2.bytes, 1), txt = (await Promise.all(pi.contents.map(function (n) { return contentOf(c2.bytes, Number(n)); }))).map(function (u) { return Buffer.from(u).toString('latin1'); }).join('\n'), im2 = gsRaster(tmpFile(c2.bytes), 1); check('PA5', 'one-clip', 'the recrop REPLACED the clip: exactly one "re W n" in the page content', (txt.match(/re W n/g) || []).length === 1, (txt.match(/re W n/g) || []).length); check('PA5', 'recrop-raster', 'ghostscript: only the top-right quarter (G) shows', !!im2 && labAt(im2, b[2] - 16, b[1] + 12) === 'G' && labAt(im2, b[0] + 16, b[1] + 12) === 'W' && labAt(im2, b[2] - 16, b[3] - 12) === 'W', im2 && [labAt(im2, b[2] - 16, b[1] + 12), labAt(im2, b[0] + 16, b[1] + 12), labAt(im2, b[2] - 16, b[3] - 12)]); }
    var un = await PP.rewrite(c2.ok ? c2.bytes : W.bytes, [{ page: 1, pic: id, op: 'uncrop' }]); check('PA5', 'uncrop', 'uncrop is written and the raster equals the original (poppler, every pixel)', un.ok && diffOutside(popplerRaster(f0, 1), popplerRaster(tmpFile(un.bytes), 1), [], 0) === 0, un.refused);
    var moved2 = await PP.rewrite(W.bytes, [{ page: 1, pic: id, op: 'move', dx: 60, dy: 40 }]), l3 = moved2.ok ? await PP.list(moved2.bytes, 1) : null;
    check('PA5', 'crop-follows-move', 'a cropped picture moved by (60, 40): its crop moves with it (listed crop = the old crop + (60, 40)) and ghostscript shows R at the moved left half', moved2.ok && boxNear(l3[0].crop, [b[0] + 60, b[1] + 40, (b[0] + b[2]) / 2 + 60, b[3] + 40], 0.02) && labAt(gsRaster(tmpFile(moved2.bytes), 1), b[0] + 60 + 16, b[1] + 40 + 24) === 'R', moved2.refused);
    var rot = await PP.rewrite(W.bytes, [{ page: 1, pic: id, op: 'rotate', deg: 30 }]); check('PA5', 'crop-blocks-rotation', 'a cropped picture turned by 30 degrees is refused crop-blocks-rotation, bytes unchanged', !rot.ok && rot.refused[0].reason === 'crop-blocks-rotation' && same(rot.bytes, W.bytes), rot.refused);
    var rotok = await PP.rewrite(W.bytes, [{ page: 1, pic: id, op: 'rotate', deg: 90 }]); check('PA5', 'crop-follows-90', 'a cropped picture turned by 90 degrees keeps a rectangular crop (listed)', rotok.ok, rotok.refused);
  });
  // PA6 DELETE
  await guard('PA6', async function () {
    if (!HAVE.poppler || !HAVE.gs || !HAVE.miner) return inconclusive('PA6', 'a reader is missing');
    var l = await PP.list(base, 1), id = l[0].id, f0 = tmpFile(base), W = await PP.rewrite(base, [{ page: 1, pic: id, op: 'delete' }]); check('PA6', 'written', 'delete: ok', W.ok, W.refused); if (!W.ok) return; var f1 = tmpFile(W.bytes);
    [['poppler', popplerRaster], ['gs', gsRaster]].forEach(function (rr) { var im = rr[1](f1, 1), n = 0; [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]].forEach(function (q) { if (labAt(im, 100 + q[0] * 128, 146 + q[1] * 96) === 'W') n++; }); check('PA6', rr[0], rr[0] + ' sees the page colour at all four quadrants where the picture stood', !!im && n === 4, n); });
    check('PA6', 'none-listed', 'poppler lists no picture on page 1 after the delete, one on page 2', pdfimagesList(f1).filter(function (r) { return r.page === 1; }).length === 0 && pdfimagesList(f1).filter(function (r) { return r.page === 2; }).length === 1, pdfimagesList(f1));
    var o0 = objScan(base), o1 = objScan(W.bytes); check('PA6', 'object-kept', 'the image object is STILL in the file, byte-identical (the file says so: it may stay unused)', !!o1[String(id)] && o0[String(id)] === o1[String(id)], !!o1[String(id)]);
    var m1 = minerImages(f1); check('PA6', 'other-page', 'pdfminer: page 2\'s picture is where it was and page 1 has none', m1.length === 1 && m1[0].page === 2 && boxNear(m1[0].bbox, UPB(FX.BASE_BOX[1]), 0.02), m1);
    var notes = CAP.filter(function (x) { return /^§PIC-NOTE op=delete/.test(x); }); check('PA6', 'said', 'the engine logs §PIC-NOTE op=delete saying the old picture may stay unused inside the file', notes.length > 0, notes);
  });
  // PA7 REPLACE
  await guard('PA7', async function () {
    if (!HAVE.poppler || !HAVE.gs || !HAVE.miner) return inconclusive('PA7', 'a reader is missing');
    var l = await PP.list(base, 1), id = l[0].id, b = l[0].box, jpg = FX.quadJpeg(), f0 = tmpFile(base);
    var W = await PP.rewrite(base, [{ page: 1, pic: id, op: 'replace', image: FX.widePng() }]); check('PA7', 'png-written', 'replace with a 90x30 PNG: ok', W.ok, W.refused); if (!W.ok) return; var f1 = tmpFile(W.bytes), m = minerImages(f1).filter(function (x) { return x.page === 1; })[0], nb = W.changes[0].after.box;
    var cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
    check('PA7', 'miner', 'pdfminer: the picture on page 1 is now 90x30 pixels, its box inside the old one, centred on it, aspect 3 to 1e-6 (not squashed to 4:3)', !!m && m.src[0] === 90 && m.src[1] === 30 && m.bbox[0] >= 100 - 0.02 && m.bbox[2] <= 228 + 0.02 && Math.abs((m.bbox[0] + m.bbox[2]) / 2 - cx) < 0.02 && Math.abs((PAGEH - (m.bbox[1] + m.bbox[3]) / 2) - cy) < 0.02 && Math.abs((m.bbox[2] - m.bbox[0]) / (m.bbox[3] - m.bbox[1]) - 3) < 1e-6, m);
    [['poppler', popplerRaster], ['gs', gsRaster]].forEach(function (rr) { var im = rr[1](f1, 1); check('PA7', 'png-' + rr[0], rr[0] + ': MAGENTA at the left third and CYAN at the rest of the new box, the page colour above and below it', !!im && labAt(im, nb[0] + 8, cy) === 'M' && labAt(im, nb[2] - 20, cy) === 'C' && labAt(im, cx, b[1] + 3) === 'W' && labAt(im, cx, b[3] - 3) === 'W', im && [labAt(im, nb[0] + 8, cy), labAt(im, nb[2] - 20, cy)]); });
    var o0 = objScan(base), o1 = objScan(W.bytes); check('PA7', 'old-kept', 'the old image object is still in the file, byte-identical', o0[String(id)] === o1[String(id)] && !!o1[String(id)], null);
    var il = pdfimagesList(f1).filter(function (r) { return r.page === 1; }); check('PA7', 'poppler-list', 'pdfimages lists exactly ONE picture on page 1, 90x30 (the old one is no longer drawn)', il.length === 1 && il[0].w === 90 && il[0].h === 30, il);
    if (!jpg) inconclusive('PA7', 'PIL is missing: the JPEG replacement was not judged'); else {
      var J2 = await PP.rewrite(base, [{ page: 1, pic: id, op: 'replace', image: jpg }]); check('PA7', 'jpeg-written', 'replace with an 80x60 JPEG (DCTDecode, written as is): ok', J2.ok, J2.refused);
      if (J2.ok) { var fj = tmpFile(J2.bytes), mj = minerImages(fj).filter(function (x) { return x.page === 1; })[0], nj = J2.changes[0].after.box; check('PA7', 'jpeg-miner', 'pdfminer: 80x60, aspect 4:3, in the old box', !!mj && mj.src[0] === 80 && mj.src[1] === 60 && boxNear(mj.bbox, UPB(b), 0.02), mj); [['poppler', popplerRaster], ['gs', gsRaster]].forEach(function (rr) { var im = rr[1](fj, 1); check('PA7', 'jpeg-' + rr[0], rr[0] + ' sees RGBY in the replaced JPEG', !!im && quad(im, nj) === 'RGBY', im && quad(im, nj)); }); }
    }
    var al = await PP.rewrite(base, [{ page: 1, pic: id, op: 'replace', image: FX.alphaPng() }]); check('PA7', 'alpha-png', 'a PNG with an alpha channel is written with a soft mask (a second new object)', al.ok && Object.keys(objScan(al.bytes)).length - Object.keys(objScan(base)).length === 2, al.refused);
    var il2 = await PP.rewrite(base, [{ page: 1, pic: id, op: 'replace', image: FX.quadPng(8, 8, { interlace: true }) }]); check('PA7', 'interlaced', 'an interlaced PNG is refused image-not-supported with a reason in words, bytes unchanged', !il2.ok && il2.refused[0].reason === 'image-not-supported' && /interlaced/.test(il2.refused[0].message) && same(il2.bytes, base), il2.refused);
    var junk = await PP.rewrite(base, [{ page: 1, pic: id, op: 'replace', image: new Uint8Array([1, 2, 3, 4]) }]); check('PA7', 'not-an-image', 'bytes that are neither PNG nor JPEG are refused image-not-supported', !junk.ok && junk.refused[0].reason === 'image-not-supported' && same(junk.bytes, base), junk.refused);
  });
  // PA8 NOTHING ELSE MOVED
  await guard('PA8', async function () {
    if (!HAVE.poppler) return inconclusive('PA8', 'poppler missing');
    var l = await PP.list(base, 1), id = l[0].id, f0 = tmpFile(base), o0 = objScan(base), pi = await pageInfo(base, 1), p2 = await pageInfo(base, 2);
    var ed = [[{ op: 'move', dx: 80, dy: -30 }, false], [{ op: 'resize', sx: 0.5 }, false], [{ op: 'rotate', deg: 90 }, false], [{ op: 'crop', rect: [100, 146, 164, 242] }, false], [{ op: 'delete' }, false], [{ op: 'replace', image: FX.widePng() }, true]];
    for (var e of ed) {
      var W = await PP.rewrite(base, [Object.assign({ page: 1, pic: id }, e[0])]); if (!W.ok) { check('PA8', e[0].op, 'the edit is written', false, W.refused); continue; }
      var o1 = objScan(W.bytes), changed = Object.keys(o0).filter(function (n) { return o1[n] !== o0[n]; }), added = Object.keys(o1).filter(function (n) { return !(n in o0); }), gone = Object.keys(o0).filter(function (n) { return !(n in o1); });
      var nCh = 1 + (e[1] ? 1 : 0), inContents = changed.filter(function (n) { return pi.contents.indexOf(n) >= 0; }), inHolder = changed.filter(function (n) { return n === String(pi.holder); });
      check('PA8', e[0].op + '-objects', e[0].op + ': the changed objects are exactly ONE of the page\'s content streams' + (e[1] ? ' + the page\'s resource holder (' + pi.holder + ') and ' + added.length + ' new image object(s)' : ', none added') + ', none gone', changed.length === nCh && inContents.length === 1 && (e[1] ? inHolder.length === 1 && added.length >= 1 : added.length === 0) && gone.length === 0, { changed: changed, added: added, gone: gone, contents: pi.contents, holder: pi.holder });
      var f1 = tmpFile(W.bytes), r0 = popplerRaster(f0, 1), r1 = popplerRaster(f1, 1), nb = W.changes[0].after.box || l[0].box, reg = [l[0].box, nb];
      check('PA8', e[0].op + '-outside', e[0].op + ': page 1 pixels outside (old box U new box) are identical (poppler, 0 different)', diffOutside(r0, r1, reg, 1.5) === 0, diffOutside(r0, r1, reg, 1.5));
      check('PA8', e[0].op + '-page2', e[0].op + ': page 2 is pixel-identical and its text too', diffOutside(popplerRaster(f0, 2), popplerRaster(f1, 2), [], 0) === 0 && popplerText(f0, 2) === popplerText(f1, 2) && popplerText(f0, 1) === popplerText(f1, 1), null);
    }
  });
  // PA9 REFUSALS
  await guard('PA9', async function () {
    var table = { twice: 'used-twice', shared2: 'shared-across-pages', alpha: 'masked-image', fullpage: 'full-page-scan', sharedblock: 'shared-block', clipafter: 'clipped-image', clippath: 'clipped-image', noq: 'unplaced', turned: 'rotated-page', sharedcontent: 'shared-content' };
    for (var k of Object.keys(table)) {
      var bytes = FX.raw(k), L = await PP.list(bytes, 1), id = L.length ? L[0].id : 100, W = await PP.rewrite(bytes, [{ page: 1, pic: id, op: 'move', dx: 10, dy: 10 }]);
      check('PA9', k, k + ': a move is refused by "' + table[k] + '" and the bytes are the input (sha256)', !W.ok && W.refused.length === 1 && W.refused[0].reason === table[k] && !!W.refused[0].message && sha(W.bytes) === sha(bytes), W.refused);
    }
    var mixed = FX.raw('mixed'), ML = await PP.list(mixed, 1), good = ML.filter(function (x) { return !x.lock; })[0], bad = ML.filter(function (x) { return x.lock; })[0], Wm = await PP.rewrite(mixed, [{ page: 1, pic: good.id, op: 'move', dx: 5, dy: 5 }, { page: 1, pic: bad.id, op: 'move', dx: 5, dy: 5 }]);
    check('PA9', 'all-or-nothing', 'one good and one locked edit in one call: refused whole (masked-image), the good one NOT written, bytes unchanged', !Wm.ok && Wm.refused.length === 1 && Wm.refused[0].reason === 'masked-image' && sha(Wm.bytes) === sha(mixed), Wm.refused);
    var Wg = await PP.rewrite(mixed, [{ page: 1, pic: good.id, op: 'move', dx: 5, dy: 5 }]); check('PA9', 'good-alone', 'the good edit alone is written', Wg.ok, Wg.refused);
    var ok1 = FX.raw('ok1'), dup = await PP.rewrite(ok1, [{ page: 1, pic: 100, op: 'move', dx: 1, dy: 1 }, { page: 1, pic: 100, op: 'resize', sx: 0.5 }]); check('PA9', 'duplicate', 'two edits on one picture: duplicate-edit, bytes unchanged', !dup.ok && dup.refused[0].reason === 'duplicate-edit' && sha(dup.bytes) === sha(ok1), dup.refused);
    var nsp = await PP.rewrite(ok1, [{ page: 1, pic: 999, op: 'move', dx: 1, dy: 1 }]), nsg = await PP.rewrite(ok1, [{ page: 5, pic: 100, op: 'move', dx: 1, dy: 1 }]), bop = await PP.rewrite(ok1, [{ page: 1, pic: 100, op: 'wobble' }]), bcr = await PP.rewrite(ok1, [{ page: 1, pic: 100, op: 'crop', rect: [100, 146, 100.2, 242] }]);
    check('PA9', 'named', 'no-such-picture, no-such-page, an unknown op and a 0.2 pt crop are each refused with their name', nsp.refused[0].reason === 'no-such-picture' && nsg.refused[0].reason === 'no-such-page' && bop.refused[0].reason === 'bad-edit' && bcr.refused[0].reason === 'bad-edit', [nsp.refused, nsg.refused, bop.refused, bcr.refused].map(function (r) { return r[0].reason; }));
    if (!HAVE.miner) return inconclusive('PA9', 'pdfminer missing: the scaled / flipped pages were not read');
    for (var kk of ['scaledpage', 'flippedpage', 'rotatedpic', 'composite']) {
      var by = FX.raw(kk), LL = await PP.list(by, 1), W2 = await PP.rewrite(by, [{ page: 1, pic: 100, op: 'move', dx: 40, dy: 25 }]);
      var m = W2.ok ? minerImages(tmpFile(W2.bytes))[0] : null, want = UPB([140, 171, 268, 267]); check('PA9', kk, kk + ': a move by (40, 25) lands where asked (the page\'s own scaling / flip is undone): pdfminer reads the box moved by exactly that', W2.ok && !!m && boxNear(m.bbox, want, 0.02), { refused: W2.refused, got: m && m.bbox, want: want, listed: LL[0] && LL[0].box });
    }
    var cb = await PP.list(FX.raw('croppedByOther'), 1); check('PA9', 'crop-by-other', 'a crop written by ANOTHER producer (a clip rect before the cm) is recognised as the picture\'s crop, listed, not locked', !cb[0].lock && boxNear(cb[0].crop, [100, 146, 164, 242], 0.02), cb[0]);
  });
}
async function contentOf(bytes, num) { var F = await new K.PdfFile(bytes).load(), o = F.obj(num), d = await F.data(o); return d.bytes; }


// ── PA10 + PA11: the page half (real headless Chromium, real pointer events and keys; every claim read from the DOM, the § log and the files) ──
function serve() {
  var MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.pdf': 'application/pdf', '.css': 'text/css', '.md': 'text/plain' }, mut = MUTANTS[MUTANT];
  var srv = http.createServer(function (q, s) {
    var u = decodeURIComponent(q.url.split('?')[0]), p = path.join(ROOT, u); if (p.indexOf(ROOT) !== 0) { s.writeHead(403); return s.end(); } if (/\/$/.test(p)) p += 'index.html';
    fs.readFile(p, function (e, b) {
      if (e) { s.writeHead(404); return s.end(); } var rel = path.relative(ROOT, p);
      if (mut && mut.file === rel) { var t = b.toString('utf8'); if (t.indexOf(mut.from) < 0) process.stdout.write('§PICA-MUTANT-BROKEN marker not found: ' + mut.from + '\n'); b = Buffer.from(t.replace(mut.from, mut.to)); }
      s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(b);
    });
  });
  return new Promise(function (res) { srv.listen(0, '127.0.0.1', function () { res(srv); }); });
}
async function pageHalf(base) {
  if (!puppeteer) { ['PA10', 'PA11'].forEach(function (c) { inconclusive(c, 'puppeteer is not installed: the page was not driven'); }); return; }
  if (!HAVE.miner || !HAVE.poppler) { ['PA10', 'PA11'].forEach(function (c) { inconclusive(c, 'pdfminer or poppler missing: no independent reader'); }); return; }
  var srv = await serve(), url = 'http://127.0.0.1:' + srv.address().port + '/pdf/index.html';
  var br = await puppeteer.launch({ headless: 'new', userDataDir: path.join(TMP, 'profile'), args: ['--no-sandbox', '--disable-gpu'] });
  var pg = await br.newPage(), logs = [], errs = []; await pg.setViewport({ width: 1500, height: 950 });
  pg.on('console', function (m) { logs.push(m.text()); }); pg.on('pageerror', function (e) { errs.push(String(e).slice(0, 200)); });
  var cdp = await pg.target().createCDPSession(); await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: path.join(TMP, 'dl') }).catch(function () {});
  var waitLog = async function (re, from, ms) { for (var t = 0; t < (ms || 20000); t += 50) { var l = logs.slice(from).filter(function (x) { return re.test(x); })[0]; if (l) return l; await sleep(50); } return null; };
  var waitFor = async function (fn, ms, arg) { for (var t = 0; t < (ms || 8000); t += 50) { var v = await pg.evaluate(fn, arg).catch(function () { return null; }); if (v) return v; await sleep(50); } return null; };
  var open = async function (bytes) { var f = tmpFile(bytes), n = logs.length, r = await Promise.all([pg.waitForFileChooser(), pg.click('#b-open')]); await r[0].accept([f]); var l = await waitLog(/^§PDFED-OPEN ok=true/, n, 30000); await waitLog(/^§EDSHEET-LAYER page=1/, n, 30000); await sleep(400); return l; };
  var bytesNow = async function (prop) { var s = await pg.evaluate(function (pp) { var u = window.PdfPage.state[pp]; if (!u) return null; var s = ''; for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }, prop || 'bytes'); return s ? new Uint8Array(Buffer.from(s, 'base64')) : null; };
  var scrollTo = function (p) { return pg.evaluate(function (n) { document.querySelector('.pg[data-p="' + n + '"]').scrollIntoView({ block: 'start' }); }, p); };
  var toLayer = async function (p) { await scrollTo(p); await waitFor(function (n) { var S = window.PdfPage.state; return S.layer && S.layer.page === n; }, 10000, p); await sleep(350); };
  var rectOf = function (sel) { return pg.$eval(sel, function (e) { e.scrollIntoView({ block: 'center' }); var b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; }); };
  var rectNo = function (sel) { return pg.$eval(sel, function (e) { var b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; }); };
  var pageRect = function (p) { return pg.$eval('.pg[data-p="' + p + '"]', function (e) { var b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; }); };
  var layerInfo = function (p) { return pg.evaluate(function (n) { var S = window.PdfPage.state, L = document.querySelector('.el-layer[data-page="' + n + '"]'); if (!L) return null; return { imgs: Array.prototype.map.call(L.querySelectorAll('.el-t.img'), function (e) { return { id: e.dataset.id, lock: e.dataset.lock || null, adj: e.classList.contains('adj') }; }), sel: Array.prototype.map.call(document.querySelectorAll('.pic-sel'), function (e) { return { page: e.dataset.page, pic: e.dataset.pic }; }), stat: document.getElementById('stat').textContent, panel: !document.getElementById('pic-panel').hidden }; }, p); };
  var statNow = function () { return pg.$eval('#stat', function (e) { return e.textContent; }); };
  var noteNow = function () { return pg.$eval('#pic-note', function (e) { return e.textContent; }).catch(function () { return ''; }); };
  var editLog = async function (n, op, ms) { return waitLog(new RegExp('^§PIC-EDIT .* op=' + op + ' ok='), n, ms || 20000); };
  var afterEdit = async function (n) { await waitLog(/^§EDSHEET-LAYER/, n, 15000); await sleep(350); };
  var miner1 = function (bytes, p) { var m = minerImages(tmpFile(bytes)).filter(function (x) { return x.page === p; }); return m[0] || null; };
  var drag = async function (from, dx, dy, opt) {
    await pg.mouse.move(from.x, from.y); if (opt && opt.shift) await pg.keyboard.down('Shift'); await pg.mouse.down(); for (var i = 1; i <= 6; i++) await pg.mouse.move(from.x + dx * i / 6, from.y + dy * i / 6); await pg.mouse.up(); if (opt && opt.shift) await pg.keyboard.up('Shift');
  };
  var d = function (sel, p) { return '.pg[data-p="' + p + '"] ' + sel; };
  try {
    await pg.goto(url, { waitUntil: 'load' }); await waitLog(/^§PDFED-BOOT/, 0, 10000);
    // ── PA11 locked kinds shown as locked, with their reason ──
    await guard('PA11', async function () {
      var cases = [['mixed', 'masked-image', 1, 2], ['nested', 'form-xobject', 0, 1], ['inline', 'inline-image', 0, 1], ['turned', 'rotated-page', 0, 0], ['twice', 'used-twice', 0, 2]];
      for (var c of cases) {
        await open(FX.raw(c[0])); var li = await layerInfo(1), locked = li ? li.imgs.filter(function (x) { return x.lock; }) : [], adj = li ? li.imgs.filter(function (x) { return x.adj; }) : [];
        var plog = logs.filter(function (x) { return /^§PIC-LAYER page=1 /.test(x); }).pop();
        check('PA11', c[0] + '-layer', c[0] + ': the page shows ' + c[2] + ' adjustable and the locked picture with data-lock="' + c[1] + '"', !!li && adj.length === c[2] && (c[3] - c[2] === 0 || locked.some(function (x) { return x.lock === c[1]; })) && (c[0] !== 'turned' || !!plog), { li: li, plog: plog });
        if (locked.length) { var sel = d('.el-t.img[data-lock="' + (locked[0].lock) + '"]', 1), r = await rectOf(sel), n = logs.length; await pg.mouse.click(r.x + r.w / 2, r.y + r.h / 2); var ll = await waitLog(/^§EDSHEET-LOCKED .*kind=image/, n, 5000), st = await statNow(); check('PA11', c[0] + '-locked-click', c[0] + ': a click on the locked picture says its reason in words (§EDSHEET-LOCKED lock=' + c[1] + ')', !!ll && new RegExp('lock=' + c[1] + ' ').test(ll) && /^Locked: /.test(st) && st.length > 30, { ll: ll, st: st }); }
      }
    });
    // ── PA11 + PA10 on the 2-page file: select, drag, resize, nudge, buttons, replace, delete, undo, redo, download ──
    var shas = [sha(base)], states = [];
    await guard('PA11', async function () {
      var o = await open(base); check('PA11', 'open', 'the 2-page picture file opens in the real page', !!o && /pages=2 /.test(o), o);
      await toLayer(2); var li = await layerInfo(2); check('PA11', 'adjustable', 'page 2\'s layer shows its one picture ADJUSTABLE (class adj, no data-lock), and page 1\'s layer is gone', !!li && li.imgs.length === 1 && li.imgs[0].adj && !li.imgs[0].lock, li);
      var id2 = await pg.evaluate(function () { return window.PdfPage.state.layer.targets.list.filter(function (t) { return t.kind === 'image'; })[0].pic.id; });
      var sel = d('.el-t.img.adj', 2), r = await rectOf(sel), n = logs.length; await pg.mouse.click(r.x + r.w / 2, r.y + r.h / 2); var sl = await waitLog(/^§PIC-SELECT page=2/, n, 5000); await sleep(200); var li2 = await layerInfo(2);
      check('PA11', 'select', 'a real click selects it: §PIC-SELECT page=2, one .pic-sel box on page 2, the Picture panel shown', !!sl && li2.sel.length === 1 && li2.sel[0].page === '2' && li2.panel, { sl: sl, li2: li2 });
      var cur0 = await miner1(base, 2), PR = await pageRect(2), kx = 595 / PR.w, ky = 842 / PR.h;
      // MOVE: a real drag of (60, 40) screen pixels
      var ov = await rectOf('.pic-sel'); n = logs.length; await drag({ x: ov.x + ov.w / 2, y: ov.y + ov.h / 2 }, 60, 40); var ml = await editLog(n, 'move'); await afterEdit(n);
      var dxp = 60 * kx, dyp = 40 * ky, b1 = await bytesNow('bytes'), m1 = miner1(b1, 2); shas.push(sha(b1)); states.push(b1);
      check('PA11', 'drag-move', 'a real drag of (60, 40) px = (' + dxp.toFixed(3) + ', ' + dyp.toFixed(3) + ') pt: §PIC-EDIT op=move ok=true, and pdfminer reads the picture in the page\'s bytes moved by exactly that within 0.05 pt', !!ml && / ok=true/.test(ml) && !!m1 && boxNear(m1.bbox, UPB([FX.BASE_BOX[1][0] + dxp, FX.BASE_BOX[1][1] + dyp, FX.BASE_BOX[1][2] + dxp, FX.BASE_BOX[1][3] + dyp]), 0.05), { ml: ml, got: m1 && m1.bbox });
      var li3 = await layerInfo(2); check('PA11', 'still-selected', 'after the write the box follows the picture (one .pic-sel, the layer rebuilt)', li3.sel.length === 1, li3);
      // RESIZE: the bottom-right corner dragged by (40, 10) px: proportions kept by default
      var cur = await pg.evaluate(function () { return window.PdfPage.state.layer.targets.list.filter(function (t) { return t.kind === 'image'; })[0].pic.box; }), ov2 = await rectOf('.pic-sel'), hr = await rectNo('.pic-h[data-h="br"]');
      n = logs.length; await drag({ x: hr.x + hr.w / 2, y: hr.y + hr.h / 2 }, 40, 10); var rl = await editLog(n, 'resize'); await afterEdit(n);
      var w0 = cur[2] - cur[0], h0 = cur[3] - cur[1], sx = (ov2.w + 40) / ov2.w, sy = (ov2.h + 10) / ov2.h, s1 = Math.max(sx, sy), b2 = await bytesNow('bytes'), m2 = miner1(b2, 2); shas.push(sha(b2)); states.push(b2);
      check('PA11', 'drag-resize', 'a real drag of the bottom-right corner by (40, 10) px resizes about the top-left KEEPING proportions (factor ' + s1.toFixed(4) + '): pdfminer reads the new size within 0.1 pt and the aspect unchanged to 1e-6', !!rl && / ok=true/.test(rl) && !!m2 && boxNear(m2.bbox, UPB([cur[0], cur[1], cur[0] + w0 * s1, cur[1] + h0 * s1]), 0.1) && Math.abs((m2.bbox[2] - m2.bbox[0]) / (m2.bbox[3] - m2.bbox[1]) - w0 / h0) < 1e-6, { rl: rl, got: m2 && m2.bbox });
      // NUDGE
      var before = (await pg.evaluate(function () { return window.PdfPage.state.layer.targets.list.filter(function (t) { return t.kind === 'image'; })[0].pic.box; })); n = logs.length; await pg.keyboard.press('ArrowRight'); var nl = await editLog(n, 'move'); await afterEdit(n);
      var b3 = await bytesNow('bytes'), m3 = miner1(b3, 2); shas.push(sha(b3)); states.push(b3);
      check('PA11', 'nudge', 'ArrowRight nudges by exactly 1 pt (pdfminer, 0.02): the file\'s picture is 1 pt to the right', !!nl && !!m3 && boxNear(m3.bbox, UPB([before[0] + 1, before[1], before[2] + 1, before[3]]), 0.02), { got: m3 && m3.bbox, before: before });
      n = logs.length; await pg.keyboard.down('Shift'); await pg.keyboard.press('ArrowDown'); await pg.keyboard.up('Shift'); var nl2 = await editLog(n, 'move'); await afterEdit(n);
      var b3b = await bytesNow('bytes'), m3b = miner1(b3b, 2); shas.push(sha(b3b)); states.push(b3b);
      check('PA11', 'nudge-shift', 'Shift+ArrowDown nudges by 10 pt', !!nl2 && !!m3b && boxNear(m3b.bbox, UPB([before[0] + 1, before[1] + 10, before[2] + 1, before[3] + 10]), 0.02), m3b && m3b.bbox);
      // TURN / FLIP buttons
      n = logs.length; await pg.click('#pic-turn-r'); var tl = await editLog(n, 'rotate'); await afterEdit(n); var b4 = await bytesNow('bytes'); shas.push(sha(b4)); states.push(b4);
      var pa = await pg.evaluate(function () { return window.PdfPage.state.layer.targets.list.filter(function (t) { return t.kind === 'image'; })[0].pic.box; }), r4 = gsRaster(tmpFile(b4), 2);
      check('PA11', 'turn-right', 'the Turn right button: ghostscript reads the turned picture\'s colours TL TR BL BR = BRYG (turned 90 degrees clockwise)', !!tl && !!r4 && quad(r4, pa) === 'BRYG', { box: pa, q: r4 && quad(r4, pa) });
      n = logs.length; await pg.click('#pic-flip-h'); var fl = await editLog(n, 'flip'); await afterEdit(n); var b5 = await bytesNow('bytes'); shas.push(sha(b5)); states.push(b5);
      var r5 = gsRaster(tmpFile(b5), 2); check('PA11', 'flip', 'the Flip across button: ghostscript reads RBGY (the left-right mirror of BRYG)', !!fl && !!r5 && quad(r5, pa) === 'RBGY', r5 && quad(r5, pa));
      // CROP: the right edge dragged 30 px to the left, Apply
      n = logs.length; await pg.click('#pic-crop'); await sleep(250); await rectOf('.pic-sel'); var er = await rectNo('.pic-e[data-e="r"]'); await drag({ x: er.x + er.w / 2, y: er.y + er.h / 2 }, -30, 0); await sleep(150);
      var nb = await noteNow(), stBefore = await statNow(); await pg.click('#pic-crop-apply'); var cl = await editLog(n, 'crop'); await afterEdit(n); var b6 = await bytesNow('bytes'); shas.push(sha(b6)); states.push(b6);
      var crop = await pg.evaluate(function () { return window.PdfPage.state.layer.targets.list.filter(function (t) { return t.kind === 'image'; })[0].pic.crop; });
      check('PA11', 'crop', 'the crop is written (§PIC-EDIT op=crop ok=true), the listed crop is narrower than the picture by the dragged 30 px = ' + (30 * kx).toFixed(2) + ' pt on the right', !!cl && / ok=true/.test(cl) && !!crop && Math.abs((pa[2] - crop[2]) - 30 * kx) < 0.1 && Math.abs(crop[0] - pa[0]) < 0.02, { cl: cl, crop: crop, pa: pa });
      var st6 = await statNow(), nt6 = await noteNow(); check('PA11', 'crop-said', 'the page SAYS the part outside is still inside the file (status line and the panel note)', /still inside the file/.test(st6) && /still inside the file/.test(nt6), { st: st6, nt: nt6 });
      var r6 = gsRaster(tmpFile(b6), 2), il6 = pdfimagesList(tmpFile(b6)).filter(function (x) { return x.page === 2; }); check('PA11', 'crop-pixels', 'ghostscript: the cut part shows the page colour; pdfimages still lists the whole 64x48 picture', !!r6 && labAt(r6, crop[2] + 4, (crop[1] + crop[3]) / 2) === 'W' && il6.length === 1 && il6[0].w === 64, { il6: il6 });
      n = logs.length; await pg.click('#pic-uncrop'); await editLog(n, 'uncrop'); await afterEdit(n); var b7 = await bytesNow('bytes'); shas.push(sha(b7)); states.push(b7);
      // REPLACE through the file chooser
      var wide = tmpFile(FX.widePng()).replace(/\.pdf$/, '.png'); fs.writeFileSync(wide, Buffer.from(FX.widePng()));
      n = logs.length; var fc = await Promise.all([pg.waitForFileChooser(), pg.click('#pic-replace')]); await fc[0].accept([wide]); var rpl = await editLog(n, 'replace'); await afterEdit(n); var b8 = await bytesNow('bytes'); shas.push(sha(b8)); states.push(b8);
      var m8 = miner1(b8, 2), st8 = await statNow(); check('PA11', 'replace', 'Replace through the real file chooser: pdfminer reads a 90x30 picture on page 2, and the page SAYS the old one may stay unused inside the file', !!rpl && / ok=true/.test(rpl) && !!m8 && m8.src[0] === 90 && m8.src[1] === 30 && /may stay unused inside the file/.test(st8), { rpl: rpl, m8: m8, st8: st8 });
      // DELETE key
      n = logs.length; await pg.keyboard.press('Delete'); var dl = await editLog(n, 'delete'); await afterEdit(n); var b9 = await bytesNow('bytes'); shas.push(sha(b9)); states.push(b9);
      var li9 = await layerInfo(2); check('PA11', 'delete', 'the Delete key removes it: no picture on page 2 in pdfminer, no picture target, no box left; page 1\'s picture untouched', !!dl && minerImages(tmpFile(b9)).filter(function (x) { return x.page === 2; }).length === 0 && !!miner1(b9, 1) && boxNear(miner1(b9, 1).bbox, UPB(FX.BASE_BOX[0]), 0.02) && li9.imgs.length === 0 && li9.sel.length === 0, { li9: li9 });
      var perr = errs.filter(function (e) { return !/serviceWorker|ERR_/.test(e); }); check('PA11', 'no-page-errors', 'no uncaught error in the page during all of this', perr.length === 0, perr);
    });
    // ── PA10: undo every step (each returns the previous bytes EXACTLY), redo them, history of the downloaded file ──
    await guard('PA10', async function () {
      if (shas.length < 5) return inconclusive('PA10', 'the page edits of PA11 did not run: nothing to undo');
      var okAll = true, why = []; await scrollTo(1); await sleep(300); var steps = shas.length - 1;
      for (var i = steps; i >= 1; i--) { var n = logs.length; await pg.keyboard.down('Control'); await pg.keyboard.press('z'); await pg.keyboard.up('Control'); await waitLog(/^§EDSHEET-UNDO /, n, 15000); await afterEdit(n); var b = await bytesNow('bytes'), h = b ? sha(b) : null; if (h !== shas[i - 1]) { okAll = false; why.push('step ' + i + ' undo gave ' + String(h).slice(0, 10) + ' want ' + shas[i - 1].slice(0, 10)); } }
      check('PA10', 'undo-all', 'Ctrl+Z ' + steps + ' times: after EACH one the page\'s bytes have the sha256 of the file before that edit; at the end = the original', okAll && sha(await bytesNow('bytes')) === shas[0], why);
      var hist = await pg.evaluate(function () { var S = window.PdfPage.state, out = []; S.history.forEach(function (e) { e.payload.ops.forEach(function (o) { out.push(o.sheet + '!' + o.cell + ' ' + e.actor); }); }); return { ops: out, lines: S.lines }; }), v = await SH.verify(hist.lines);
      check('PA10', 'history-verifies', 'the history (' + hist.lines.length + ' entries, edits and undos) verifies with the kernel; the picture edits are on the sheet "_door_pic p2" and the undos are entries of actor "you (undo)"', v.ok && hist.ops.some(function (x) { return /^_door_pic p2!A\d+ you$/.test(x); }) && hist.ops.some(function (x) { return /you \(undo\)$/.test(x); }), { v: v, ops: hist.ops.slice(0, 6) });
      var redoOk = true; for (var j = 1; j <= steps; j++) { var n2 = logs.length; await pg.keyboard.down('Control'); await pg.keyboard.down('Shift'); await pg.keyboard.press('z'); await pg.keyboard.up('Shift'); await pg.keyboard.up('Control'); await waitLog(/^§EDSHEET-REDO /, n2, 15000); await afterEdit(n2); var bb = await bytesNow('bytes'); if (sha(bb) !== shas[j]) redoOk = false; }
      check('PA10', 'redo-all', 'Ctrl+Shift+Z ' + steps + ' times re-applies every step exactly (sha256 equal at each)', redoOk, null);
      var n3 = logs.length; await pg.click('#b-pdf'); var dll = await waitLog(/^§PDFWR-DOWNLOAD/, n3, 20000), fin = await bytesNow('lastPdf');
      check('PA10', 'download', 'Download PDF hands back the edited file with its history inside (§PDFWR-DOWNLOAD historyInFile=true)', !!dll && /historyInFile=true/.test(dll) && !!fin, dll);
      if (fin) {
        var d1 = await PO.open(pdfjs, fin), lines = d1.history || [], v2 = lines.length ? await SH.verify(lines) : { ok: false }, ck = await PH.check(SH, RR, lines, d1.items), sheets = {}; (ck.history || []).forEach(function (e) { e.payload.ops.forEach(function (o) { sheets[o.sheet + '!' + o.cell] = (sheets[o.sheet + '!' + o.cell] || 0) + 1; }); });
        check('PA10', 'history-in-file', 'the downloaded file carries the history: the kernel verifies it, it matches the pages (_door_ sheets are not pages)', lines.length >= steps && v2.ok && ck.state === 'ok', { n: lines.length, v: v2, state: ck.state });
        var m1 = minerImages(tmpFile(fin)); check('PA10', 'downloaded-final', 'pdfminer reads the downloaded file: page 1\'s picture at its place, page 2 has none (the deleted state)', m1.length === 1 && m1[0].page === 1 && boxNear(m1[0].bbox, UPB(FX.BASE_BOX[0]), 0.02), m1);
      }
      // two pictures on one page: two different history cells, and a delete of the first does not shift the second's cell
      var two = FX.raw('two'); await open(two); await toLayer(1); var ids = await pg.evaluate(function () { return window.PdfPage.state.layer.targets.list.filter(function (t) { return t.kind === 'image'; }).map(function (t) { return t.pic.id; }); });
      for (var k = 0; k < 2; k++) { var sel = d('.el-t.img.adj', 1), r = await rectOf(sel), nn = logs.length; await pg.mouse.click(r.x + r.w / 2, r.y + r.h / 2); await waitLog(/^§PIC-SELECT page=1/, nn, 5000); await sleep(200); nn = logs.length; await pg.keyboard.press(k ? 'ArrowRight' : 'Delete'); await editLog(nn, k ? 'move' : 'delete'); await afterEdit(nn); }
      var h2 = await pg.evaluate(function () { var S = window.PdfPage.state, out = []; S.history.forEach(function (e) { e.payload.ops.forEach(function (o) { out.push(o.sheet + '!' + o.cell); }); }); return out; });
      check('PA10', 'two-cells', 'two pictures on one page (objects ' + ids.join(', ') + '): the delete of the first and the nudge of the second are two DIFFERENT history cells _door_pic!A' + ids[0] + ' and _door_pic!A' + ids[1], ids.length === 2 && h2.indexOf('_door_pic!A' + ids[0]) >= 0 && h2.indexOf('_door_pic!A' + ids[1]) >= 0 && new Set(h2).size === h2.length, h2);
    });
  } finally { try { await br.close(); } catch (e) { /* gone */ } srv.close(); }
  var perr2 = errs.filter(function (e) { return !/serviceWorker|ERR_/.test(e); }); say('§PICA-PAGE-ERRORS count=' + perr2.length + (perr2.length ? ' first=' + J(perr2[0]) : ''));
}

(async function main() {
  say('§PICA-SITE poppler=' + HAVE.poppler + ' ghostscript=' + HAVE.gs + ' pdfminer=' + HAVE.miner + ' puppeteer=' + !!puppeteer + (MUTANT ? ' mutant=' + MUTANT : ''));
  var base = await FX.base(); say('§PICA-FIXTURES base=' + base.length + ' sha=' + sha(base).slice(0, 12) + ' kinds=' + Object.keys(FX.KINDS).length);
  if (MUTANT && MUTANTS[MUTANT].file !== 'pdf/pictures.js') { /* a page-side mutant: the engine half still runs unmutated */ }
  var kill = MUTANT ? MUTANTS[MUTANT].kills : ''; if (!MUTANT || !/^PA1[01]$/.test(kill)) await engineHalf(base);
  if (!MUTANT || /^PA1[01]$/.test(kill)) await pageHalf(base);
  var judged = 0, failed = 0, inc = [];
  ORDER.forEach(function (cs) { if (!CASES[cs] && MUTANT) return; var v = verdict(cs); judged += (CASES[cs] || { judged: 0 }).judged; if (v === 'FAIL') failed++; if (v === 'INCONCLUSIVE') inc.push(cs); });
  var tags = {}; CAP.forEach(function (l) { var t = (/^(§[A-Z0-9_]+(?:-[A-Z0-9_]+)*)/.exec(l) || [])[1]; if (t) tags[t] = (tags[t] || 0) + 1; }); say('§PICA-SHIPPED-LOG node-side tags=' + J(tags));
  var killed = 0, total = 0;
  if (process.env.PICA_MUTANTS === '1' && !MUTANT) {
    for (var name of Object.keys(MUTANTS)) {
      total++; var m = MUTANTS[name], ch = cp.spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { PICA_MUTANT: name, PICA_MUTANTS: '' }), encoding: 'utf8', maxBuffer: 1 << 26, timeout: 900000 });
      var out = ch.stdout || '', line = out.split('\n').filter(function (l) { return l.indexOf('§PICA-' + m.kills + ' ') === 0; })[0] || '', cl = out.split('\n').filter(function (l) { return l.indexOf('case=' + m.kills + ' ') >= 0 && / FAIL /.test(l); });
      var crash = cl.length > 0 && cl.every(function (l) { return /key=crash/.test(l); }), broken = /§PICA-MUTANT-BROKEN/.test(out), k = / verdict=FAIL/.test(line) && !crash && !broken; if (k) killed++;
      say('§PICA-MUTANT name=' + name + ' kills=' + m.kills + ' ' + (k ? 'KILLED' : 'SURVIVED' + (crash ? ' (crash only)' : '') + (broken ? ' (marker missing)' : '')) + ' failedChecks=' + cl.map(function (l) { return (/key=(\S+)/.exec(l) || [])[1]; }).join(',') + ' child="' + line.trim().slice(0, 100) + '"');
    }
    say('§PICA-MUTANTS killed=' + killed + '/' + total);
  }
  var v = !judged || inc.length ? (failed ? 'FAIL' : 'INCONCLUSIVE') : failed || (total && killed < total) ? 'FAIL' : 'PASS';
  say('§PICA-VERDICT ' + v + ' judged=' + judged + ' failed=' + failed + (inc.length ? ' inconclusive=' + inc.join(',') : '') + (total ? ' mutants=' + killed + '/' + total : '') + (MUTANT ? ' mutant=' + MUTANT : ''));
  try { fs.rmSync(TMP, { recursive: true, force: true }); fs.rmSync(EMPTY, { recursive: true, force: true }); } catch (e) { /* tmp */ }
  process.exit(v === 'PASS' ? 0 : 1);
})().catch(function (e) { say('§PICA-VERDICT FAIL crash ' + String(e && e.stack || e).slice(0, 600)); process.exit(1); });
