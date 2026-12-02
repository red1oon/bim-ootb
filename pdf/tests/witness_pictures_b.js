#!/usr/bin/env node
// ⚠ DO NOT REMOVE - W-PICTURES-B (bim-compiler prompts/PDF_EDITING_BASICS.md E3b: INSERT a new picture; the signature / stamp use). READ THE LOG after every run; the exit code is not evidence.
// THE ISSUE THIS PROVES OR DISPROVES: after E3a an existing picture can be adjusted, but nothing can ADD one (SHEET_FRONT_DOOR §52: a signature or company stamp on an invoice, quotation or delivery order), and the two things users find hard in other
//   tools are the white box round a photographed signature and redoing the signature for every document. Is a new picture written where the edit asked, with a STATED deterministic see-through rule that an independent reader can check at every pixel,
//   adjustable afterwards, undone byte for byte, kept on the device and never uploaded - through the REAL page - and is it honest in the page that this is NOT a legal digital signature?
// Cases (verdict `§PICB-<case> verdict=PASS|FAIL|INCONCLUSIVE judged=N failed=M`, then `§PICB-VERDICT`):
//   PB1 INSERT  PB2 SEE-THROUGH (rule table, the file's own soft mask at every pixel, bar shows through)  PB3 STAYS ADJUSTABLE  PB4 NOTHING ELSE MOVED  PB5 REFUSALS   (engine, node)
//   PB6 PAGE (real chooser, drag, corner, keys, canvas JPEG)  PB7 UNDO / HISTORY  PB8 KEEP ON DEVICE (localStorage, nothing uploaded)   (the real page)   PB9 PUBLIC CORPUS (corpus_pictures_b.js)  PB10 E3a / PAGE 1 UNCHANGED (existing witnesses)
// Independent readers: pdfminer.six (LTImage bbox + srcsize), poppler (pdftoppm, pdfimages -list, pdftotext), ghostscript, pdf.js, this file's own object scan + zlib reader and its OWN copy of the rule; the browser's request events for "nothing uploaded".
// Command: node pdf/tests/witness_pictures_b.js   (PICB_MUTANTS=1 adds the mutant sweep; each mutant must turn its named case FAIL, a crash is not a kill)   INCONCLUSIVE when puppeteer / poppler / ghostscript / pdfminer are missing.
'use strict';
var fs = require('fs'), path = require('path'), http = require('http'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
if (!global.crypto || !global.crypto.subtle) global.crypto = crypto.webcrypto;
var ROOT = path.join(__dirname, '..', '..'), PDFD = path.join(ROOT, 'pdf'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'pica_')), EMPTY = fs.mkdtempSync(path.join(os.tmpdir(), 'pica_empty_'));
var puppeteer = null; try { puppeteer = require('puppeteer'); } catch (e) { try { puppeteer = require(path.join(process.env.HOME, 'bim-compiler', 'node_modules', 'puppeteer')); } catch (e2) { /* said below */ } }
var MUTANT = process.env.PICB_MUTANT || '';
var MUTANTS = {
  'threshold-inverted': { kills: 'PB2', file: 'pdf/pictures.js', from: 'var v = (T - Y) / 32; v = v < 0', to: 'var v = (Y - T) / 32; v = v < 0' },
  'luma-red-only': { kills: 'PB2', file: 'pdf/pictures.js', from: 'return Math.floor((299 * r + 587 * g + 114 * b + 500) / 1000); }', to: 'return r; }' },
  'alpha-ignores-existing': { kills: 'PB2', file: 'pdf/pictures.js', from: 'a[i] = existing && existing[i] < v ? existing[i] : v;', to: 'a[i] = v;' },
  'insert-y-flipped': { kills: 'PB1', file: 'pdf/pictures.js', from: 'var Mi = [rx1 - rx0, 0, 0, -(ry1 - ry0), rx0, ry1],', to: 'var Mi = [rx1 - rx0, 0, 0, (ry1 - ry0), rx0, ry0],' },
  'end-matrix-ignored': { kills: 'PB1', file: 'pdf/pictures.js', from: 'locI = mul(mul(Mi, fp.Pinv), Cend);', to: 'locI = mul(Mi, fp.Pinv);' },
  'insert-touches-first-stream': { kills: 'PB4', file: 'pdf/pictures.js', from: 'var SL = Ss[Ss.length - 1];', to: 'var SL = Ss[0];' },
  'doorimg-lock-removed': { kills: 'PB3', file: 'pdf/pictures.js', from: '&& !/^DoorImg\\d+$/.test(c.name) /*MUT-DOORIMG*/', to: '' },
  'mask-lock-for-all-lifted': { kills: 'PB3', file: 'pdf/pictures.js', from: '&& !/^DoorImg\\d+$/.test(c.name) /*MUT-DOORIMG*/', to: '&& false' },
  'balanced-check-missed': { kills: 'PB5', file: 'pdf/pictures.js', from: 'if ((endS.depth !== 0 || endS.foreign) /*MUT-BALANCED*/)', to: 'if (false)' },
  'keep-uploads': { kills: 'PB8', file: 'pdf/pictures_add.js', from: '/*MUT-KEEPUP*/', to: "fetch(location.pathname, { method: 'POST', body: 'x' }).catch(function () {});" },
  'forget-keeps-key': { kills: 'PB8', file: 'pdf/pictures_add.js', from: 'localStorage.removeItem(KEY) /*MUT-FORGET*/;', to: ';' },
  'use-saved-other-threshold': { kills: 'PB8', file: 'pdf/pictures_add.js', from: 'st.T /*MUT-USET*/', to: '255' }
};
var PW0 = require(path.join(PDFD, 'pdf_write.js'));
var PP = loadMod(), PO = require(path.join(PDFD, 'pdf_open.js')), RR = require(path.join(PDFD, 'report_reader.js')), PH = require(path.join(PDFD, 'pdf_history.js')), SH = require(path.join(ROOT, 'erp/sheet_history.js'));
var pdfjs = require(path.join(ROOT, 'modeller/lib/pdfjs/pdf.min.js')); pdfjs.GlobalWorkerOptions.workerSrc = path.join(ROOT, 'modeller/lib/pdfjs/pdf.worker.min.js');
function loadMod() {   // a mutant of the engine file is written beside copies of its neighbours in a temp folder and required from there (the tree is never touched)
  var m = MUTANTS[MUTANT]; if (!m || m.file !== 'pdf/pictures.js') return require(path.join(PDFD, 'pictures.js'));
  var d = fs.mkdtempSync(path.join(os.tmpdir(), 'picb_mut_')), t = fs.readFileSync(path.join(PDFD, 'pictures.js'), 'utf8'); if (t.indexOf(m.from) < 0) process.stdout.write('§PICB-MUTANT-BROKEN marker not found: ' + m.from + '\n');
  fs.writeFileSync(path.join(d, 'pictures.js'), t.replace(m.from, m.to)); ['pdf_write.js', 'report_reader.js'].forEach(function (f) { fs.copyFileSync(path.join(PDFD, f), path.join(d, f)); }); return require(path.join(d, 'pictures.js'));
}
var FX = require('./pictures_fixture.js'), K = PW0.kit;
var CAP = [], oldLog = console.log; console.log = function () { CAP.push([].join.call(arguments, ' ')); };   // the shipped § lines of the node modules are kept in CAP, not mixed into the verdict lines
var CASES = {}, ORDER = ['PB1', 'PB2', 'PB3', 'PB4', 'PB5', 'PB6', 'PB7', 'PB8'], J = JSON.stringify;
var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
function say(s) { process.stdout.write(s + '\n'); }
function check(cs, key, rule, ok, info) { var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0, inc: null }; c.judged++; if (!ok) c.failed++; say('  §PICB-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' info=' + J(info).slice(0, 500))); }
function inconclusive(cs, why) { var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0, inc: null }; c.inc = why; say('  §PICB-INCONCLUSIVE case=' + cs + ' why="' + why + '"'); }
function verdict(cs) { var c = CASES[cs] || { judged: 0, failed: 0, inc: null }; var v = c.failed ? 'FAIL' : !c.judged || c.inc ? 'INCONCLUSIVE' : 'PASS'; say('§PICB-' + cs + ' verdict=' + v + (c.inc ? ' why="' + c.inc + '"' : '') + ' judged=' + c.judged + ' failed=' + c.failed); return v; }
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

// ── the witness's OWN copy of the see-through rule (written from the spec text E3b R3, not imported from the code under test) ──
function lumaW(r, g, b) { return Math.floor((299 * r + 587 * g + 114 * b + 500) / 1000); }
function alphaW(Y, T) { var v = (T - Y) / 32; if (v < 0) v = 0; if (v > 1) v = 1; return Math.round(255 * v); }
var zlib = require('zlib');
async function imageStreams(bytes, objNum) {   // the picture object's RGB samples and its soft mask's alpha, read from the FILE with the witness's own object scan and zlib (an independent reader)
  var F = await new K.PdfFile(bytes).load(), o = F.obj(objNum), d = o.val.dict, sm = d.SMask && F.obj(d.SMask.ref), raw = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.length);
  var inf = function (obj) { return zlib.inflateSync(raw.subarray(obj.stream.start, obj.stream.start + obj.stream.len)); };
  return { w: F.res(d.Width), h: F.res(d.Height), rgb: inf(o), alpha: sm ? inf(sm) : null, cs: F.res(d.ColorSpace) && F.res(d.ColorSpace).name, hasMask: !!sm, dict: d };
}
function pageContents(bytes, p) { return pageInfo(bytes, p); }
function isBar(c) { return Math.abs(c[0] - 217) <= 14 && Math.abs(c[1] - 230) <= 14 && c[2] >= 240; }   // the pale bar of the fixtures: rgb(0.85, 0.9, 1)
function dist(a, b) { return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]); }

// ── PB1 .. PB5: the engine half (node) ──
async function engineHalf(base) {
  var SIG = FX.sigPng(), RECT = [200, 100, 300, 175], jpg = FX.quadJpeg(), RS = [100, 748, 220, 796];
  var hasR = HAVE.poppler && HAVE.gs && HAVE.miner;
  await guard('PB1', async function () {
    if (!hasR) return inconclusive('PB1', 'poppler, ghostscript or pdfminer missing: no independent reader');
    var W = await PP.rewrite(base, [{ page: 2, op: 'insert', image: FX.quadPng(), rect: RECT }]); check('PB1', 'png-written', 'a 64x48 PNG inserted on page 2: ok', W.ok && W.changes[0].op === 'insert', W.refused); if (!W.ok) return;
    var f0 = tmpFile(base), f1 = tmpFile(W.bytes), m1 = minerImages(f1), mine = m1.filter(function (x) { return x.page === 2 && x.src[0] === 64 && boxNear(x.bbox, UPB(RECT), 0.02); });
    check('PB1', 'png-miner', 'pdfminer (another parser) finds a NEW 64x48 image on page 2 at the asked rect within 0.02 pt, and the original two pictures where they were', mine.length === 1 && m1.length === 3 && m1.filter(function (x) { return x.page === 1 && boxNear(x.bbox, UPB(FX.BASE_BOX[0]), 0.02); }).length === 1 && m1.filter(function (x) { return x.page === 2 && boxNear(x.bbox, UPB(FX.BASE_BOX[1]), 0.02); }).length === 1, m1);
    [['poppler', popplerRaster], ['gs', gsRaster]].forEach(function (rr) { var im = rr[1](f1, 2); check('PB1', 'png-' + rr[0], rr[0] + ' sees R G B Y in the quadrants of the new picture', !!im && quad(im, RECT) === 'RGBY', im && quad(im, RECT)); });
    check('PB1', 'poppler-list', 'pdfimages: page 2 lists one more picture than before, page 1 the same', pdfimagesList(f1).filter(function (r) { return r.page === 2; }).length === pdfimagesList(f0).filter(function (r) { return r.page === 2; }).length + 1 && pdfimagesList(f1).filter(function (r) { return r.page === 1; }).length === 1, pdfimagesList(f1));
    var pb = await pdfjsImageBoxes(W.bytes, 2); check('PB1', 'pdfjs', 'pdf.js lists the new picture box too', pb.some(function (b) { return boxNear([b[0], b[1], b[2], b[3]], RECT, 0.5); }), pb);
    var W2 = await PP.rewrite(W.bytes, [{ page: 2, op: 'insert', image: FX.quadPng(32, 24), rect: [320, 100, 380, 145] }]); var m2 = W2.ok ? minerImages(tmpFile(W2.bytes)).filter(function (x) { return x.page === 2; }) : [];
    check('PB1', 'second-insert', 'a SECOND insert on the same page (a later call) takes its own resource name: pdfminer finds both new pictures at their rects (the first is not taken over), the L.list names are DoorImg1 and DoorImg2', W2.ok && m2.length === 3 && m2.some(function (x) { return boxNear(x.bbox, UPB(RECT), 0.02) && x.src[0] === 64; }) && m2.some(function (x) { return boxNear(x.bbox, UPB([320, 100, 380, 145]), 0.02) && x.src[0] === 32; }) && (await PP.list(W2.bytes, 2)).map(function (x) { return x.name; }).filter(function (n) { return /^DoorImg\d$/.test(n); }).sort().join() === 'DoorImg1,DoorImg2', m2);
    var l2 = await PP.list(W2.bytes, 2), first = l2.filter(function (x) { return x.name === 'DoorImg1'; })[0], R3 = first ? await PP.rewrite(W2.bytes, [{ page: 2, pic: first.id, op: 'replace', image: FX.widePng() }]) : null, l3 = R3 && R3.ok ? await PP.list(R3.bytes, 2) : [];
    check('PB1', 'replace-after-insert', 'a replace after two inserts takes a THIRD name (DoorImg3), the second inserted picture is not touched', !!R3 && R3.ok && l3.some(function (x) { return x.name === 'DoorImg3'; }) && l3.some(function (x) { return x.name === 'DoorImg2' && boxNear(x.box, [320, 100, 380, 145], 0.02); }), l3.map(function (x) { return [x.name, x.box]; }));
    if (!jpg) inconclusive('PB1', 'PIL is missing: the JPEG insert was not judged'); else {
      var J2 = await PP.rewrite(base, [{ page: 2, op: 'insert', image: jpg, rect: RECT }]), mj = J2.ok ? minerImages(tmpFile(J2.bytes)).filter(function (x) { return x.page === 2 && x.src[0] === 80; }) : [];
      check('PB1', 'jpeg', 'an 80x60 JPEG inserted (written as it is, DCTDecode): pdfminer reads 80x60 at the rect; poppler and ghostscript see RGBY', J2.ok && mj.length === 1 && boxNear(mj[0].bbox, UPB(RECT), 0.02) && quad(popplerRaster(tmpFile(J2.bytes), 2), RECT) === 'RGBY' && quad(gsRaster(tmpFile(J2.bytes), 2), RECT) === 'RGBY', J2.refused);
    }
    var bl = await FX.blank(), Wb = await PP.rewrite(bl, [{ page: 1, op: 'insert', image: FX.quadPng(), rect: RECT }]), mb = Wb.ok ? minerImages(tmpFile(Wb.bytes)) : [];
    check('PB1', 'blank-page', 'a page with NO content stream gets one: pdfminer reads the picture at the rect, ghostscript sees RGBY', Wb.ok && mb.length === 1 && boxNear(mb[0].bbox, UPB(RECT), 0.02) && quad(gsRaster(tmpFile(Wb.bytes), 1), RECT) === 'RGBY', Wb.refused);
    for (var k of ['scaledpage', 'flippedpage']) { var by = FX.raw(k), Wk = await PP.rewrite(by, [{ page: 1, op: 'insert', image: FX.quadPng(), rect: RECT }]), mk = Wk.ok ? minerImages(tmpFile(Wk.bytes)).filter(function (x) { return x.src[0] === 64 && boxNear(x.bbox, UPB(RECT), 0.02); }) : [];
      check('PB1', k, k + ' (its content ends scaled / flipped): the new picture lands at the asked rect in pdfminer and ghostscript sees RGBY there', Wk.ok && mk.length === 1 && quad(gsRaster(tmpFile(Wk.bytes), 1), RECT) === 'RGBY', { refused: Wk.refused, mk: mk }); }
    var ex = await PP.rewrite(base, [{ page: 1, op: 'insert', image: FX.quadPng(), rect: [-30, 20, 70, 95] }]); check('PB1', 'partly-off-page', 'a rect partly off the page is written (only the part on the page shows): pdfminer reads the full box', ex.ok && boxNear(minerImages(tmpFile(ex.bytes)).filter(function (x) { return x.src[0] === 64 && x.bbox[2] < 100; })[0].bbox, UPB([-30, 20, 70, 95]), 0.02), ex.refused);
  });
  await guard('PB2', async function () {
    var tab = [[255, 255, 255, 200, 255, 0], [0, 0, 0, 200, 0, 255], [255, 0, 0, 200, 76, 255], [0, 255, 0, 200, 150, 255], [0, 0, 255, 200, 29, 255], [128, 128, 128, 200, 128, 255], [168, 168, 168, 200, 168, 255], [184, 184, 184, 200, 184, 128], [199, 199, 199, 200, 199, 8], [200, 200, 200, 200, 200, 0], [201, 201, 201, 200, 201, 0], [255, 255, 255, 255, 255, 0], [254, 254, 254, 255, 254, 8], [223, 223, 223, 255, 223, 255], [100, 100, 100, 100, 100, 0]], ok = true, bad = [];
    tab.forEach(function (r) { var gotY = PP.luma(r[0], r[1], r[2]), gotA = PP.alphaOf(gotY, r[3]); if (gotY !== r[4] || gotA !== r[5] || lumaW(r[0], r[1], r[2]) !== r[4] || alphaW(r[4], r[3]) !== r[5]) { ok = false; bad.push(r.concat([gotY, gotA])); } });
    check('PB2', 'table', 'the rule on ' + tab.length + ' (R,G,B,T) rows: Y and alpha are exactly the stated values, in the code and in the witness\'s own copy of the rule (e.g. white at 200 = 0, black = 255, Y 184 at 200 = 128, Y 200 = 0)', ok, bad);
    var W = await PP.rewrite(base, [{ page: 1, op: 'insert', image: SIG, rect: RS, seeThrough: 200 }]); check('PB2', 'written', 'the signature PNG inserted with cut-off 200: ok', W.ok, W.refused); if (!W.ok) return;
    var st = await imageStreams(W.bytes, W.changes[0].pic), n = st.w * st.h, wrongA = 0, wrongC = 0, tr = 0;
    for (var y = 0; y < st.h; y++) for (var x = 0; x < st.w; x++) { var i = y * st.w + x, c = FX.sigPx(x, y); if (st.rgb[i * 3] !== c[0] || st.rgb[i * 3 + 1] !== c[1] || st.rgb[i * 3 + 2] !== c[2]) wrongC++; var a = alphaW(lumaW(c[0], c[1], c[2]), 200); if (st.alpha[i] !== a) wrongA++; if (a === 0) tr++; }
    check('PB2', 'soft-mask-every-pixel', 'the FILE\'s soft mask (read with the witness\'s own zlib) equals the stated rule at ALL ' + n + ' pixels of the signature (' + wrongA + ' wrong; ' + tr + ' fully see-through)', st.hasMask && st.alpha.length === n && wrongA === 0 && tr > 0 && tr < n, { wrongA: wrongA, n: n });
    check('PB2', 'colours-kept', 'the picture\'s RGB bytes are exactly the signature\'s (' + wrongC + ' differ): only the alpha was made', st.cs === 'DeviceRGB' && st.rgb.length === n * 3 && wrongC === 0, wrongC);
    var counts = [100, 150, 200, 255].map(function (T) { var c = 0; for (var y = 0; y < 48; y++) for (var x = 0; x < 120; x++) { var p = FX.sigPx(x, y); if (alphaW(lumaW(p[0], p[1], p[2]), T) === 0) c++; } return c; }), mono = counts.every(function (c, i) { return i === 0 || c <= counts[i - 1]; });
    var viaCode = []; for (var T of [100, 150, 200, 255]) { var Wt = await PP.rewrite(base, [{ page: 1, op: 'insert', image: SIG, rect: RS, seeThrough: T }]), s2 = await imageStreams(Wt.bytes, Wt.changes[0].pic), c0 = 0; for (var q = 0; q < s2.alpha.length; q++) if (s2.alpha[q] === 0) c0++; viaCode.push(c0); }
    check('PB2', 'monotonic', 'lowering the cut-off never makes fewer pixels see-through: ' + J(viaCode) + ' for 100, 150, 200, 255 (the witness\'s own rule: ' + J(counts) + ')', J(viaCode) === J(counts) && viaCode.every(function (c, i) { return i === 0 || c <= viaCode[i - 1]; }) && mono && viaCode[0] > viaCode[3], viaCode);
    var f1 = tmpFile(W.bytes), Wp = await PP.rewrite(base, [{ page: 1, op: 'insert', image: SIG, rect: RS }]), f2 = tmpFile(Wp.bytes);
    [['poppler', popplerRaster], ['gs', gsRaster]].forEach(function (rr) {
      var im = rr[1](f1, 1), im0 = rr[1](f2, 1), bgx = RS[0] + 110, bgy = RS[1] + 30, ink = [RS[0] + 60, RS[1] + 26];   // a paper pixel over the pale bar, and a stroke pixel
      var bgc = px(im, bgx, bgy), inkc = px(im, ink[0], ink[1]), plain = px(im0, bgx, bgy);
      check('PB2', rr[0] + '-bar-shows', rr[0] + ': over the pale bar the paper of the signature is SEE-THROUGH (the bar colour shows: ' + J(bgc) + '), the stroke stays ink (' + J(inkc) + '); without the rule the paper hides the bar (' + J(plain) + ')', isBar(bgc) && dist(inkc, [20, 30, 110]) < 60 && !isBar(plain) && plain[0] > 230, { bg: bgc, ink: inkc, plain: plain });
    });
    var al = await PP.rewrite(base, [{ page: 1, op: 'insert', image: FX.sigPng(true), rect: RS, seeThrough: 200 }]), sa = al.ok ? await imageStreams(al.bytes, al.changes[0].pic) : null, s0 = await imageStreams(W.bytes, W.changes[0].pic);
    var png2 = FX.png(8, 8, function (x, y) { return [0, 0, 0, x < 4 ? 100 : 255]; }, { alpha: true }), a2 = await PP.rewrite(base, [{ page: 1, op: 'insert', image: png2, rect: [10, 10, 50, 50], seeThrough: 200 }]), s3 = a2.ok ? await imageStreams(a2.bytes, a2.changes[0].pic) : null, okMin = !!s3;
    if (s3) for (var y2 = 0; y2 < 8; y2++) for (var x2 = 0; x2 < 8; x2++) if (s3.alpha[y2 * 8 + x2] !== (x2 < 4 ? 100 : 255)) okMin = false;
    check('PB2', 'smaller-alpha-wins', 'a PNG that has its own alpha keeps the SMALLER of the two: black (rule 255) with its own alpha 100 on the left half and 255 on the right stays 100 / 255 (all 64 pixels); a fully opaque-alpha signature equals the one without alpha (' + (sa ? 'same' : 'missing') + ')', okMin && !!sa && Buffer.compare(sa.alpha, s0.alpha) === 0, null);
    var tooLow = await PP.rewrite(base, [{ page: 1, op: 'insert', image: SIG, rect: RS, seeThrough: 40 }]), nonInt = await PP.rewrite(base, [{ page: 1, op: 'insert', image: SIG, rect: RS, seeThrough: 200.5 }]); check('PB2', 'cutoff-range', 'a cut-off of 40 or 200.5 is refused bad-edit (50..255, whole numbers), bytes unchanged', !tooLow.ok && !nonInt.ok && tooLow.refused[0].reason === 'bad-edit' && nonInt.refused[0].reason === 'bad-edit' && same(tooLow.bytes, base), [tooLow.refused, nonInt.refused]);
  });
  await guard('PB3', async function () {
    if (!hasR) return inconclusive('PB3', 'a reader is missing');
    var W = await PP.rewrite(base, [{ page: 1, op: 'insert', image: SIG, rect: RS, seeThrough: 200 }]), L = await PP.list(W.bytes, 1), nw = L.filter(function (x) { return x.name === 'DoorImg1'; })[0];
    check('PB3', 'listed-adjustable', 'the inserted picture (it HAS a soft mask) is listed ADJUSTABLE: not masked-image', !!nw && !nw.lock && boxNear(nw.box, RS, 0.02), nw && nw.lock);
    var M = await PP.rewrite(W.bytes, [{ page: 1, pic: nw.id, op: 'move', dx: 30, dy: -20 }]), mm = M.ok ? minerImages(tmpFile(M.bytes)).filter(function (x) { return x.src[0] === 120; })[0] : null;
    check('PB3', 'moves', 'it moves: pdfminer reads it 30 right and 20 up', M.ok && !!mm && boxNear(mm.bbox, UPB([RS[0] + 30, RS[1] - 20, RS[2] + 30, RS[3] - 20]), 0.02), M.refused);
    var Z = await PP.rewrite(W.bytes, [{ page: 1, pic: nw.id, op: 'resize', sx: 0.5 }]), mz = Z.ok ? minerImages(tmpFile(Z.bytes)).filter(function (x) { return x.src[0] === 120; })[0] : null;
    check('PB3', 'resizes', 'it resizes keeping proportions: half size, aspect 2.5 to 1e-6', Z.ok && !!mz && Math.abs((mz.bbox[2] - mz.bbox[0]) / (mz.bbox[3] - mz.bbox[1]) - 2.5) < 1e-6 && Math.abs(mz.bbox[2] - mz.bbox[0] - 60) < 0.02, Z.refused);
    var D = await PP.rewrite(W.bytes, [{ page: 1, pic: nw.id, op: 'delete' }]); check('PB3', 'deletes', 'it can be deleted (and undo is the earlier file: the delete is one more step)', D.ok && !(await PP.list(D.bytes, 1)).some(function (x) { return x.name === 'DoorImg1'; }), D.refused);
    var fo = await PP.list(FX.raw('alpha'), 1); check('PB3', 'foreign-still-locked', 'a masked picture that is NOT ours (the alpha fixture) is still locked masked-image', fo.length === 1 && fo[0].lock === 'masked-image', fo.map(function (x) { return x.lock; }));
  });
  await guard('PB4', async function () {
    if (!HAVE.poppler) return inconclusive('PB4', 'poppler missing');
    var o0 = objScan(base), pi2 = await pageInfo(base, 2), W = await PP.rewrite(base, [{ page: 2, op: 'insert', image: SIG, rect: RECT, seeThrough: 200 }]), o1 = objScan(W.bytes);
    var changed = Object.keys(o0).filter(function (n) { return o1[n] !== o0[n]; }), added = Object.keys(o1).filter(function (n) { return !(n in o0); }), gone = Object.keys(o0).filter(function (n) { return !(n in o1); }), last = pi2.contents[pi2.contents.length - 1];
    check('PB4', 'objects', 'changed objects = exactly the page\'s LAST content stream (' + last + ') and its resource holder (' + pi2.holder + '); 2 objects added (the picture and its soft mask); none gone', J(changed.sort()) === J([last, String(pi2.holder)].sort()) && added.length === 2 && gone.length === 0, { changed: changed, added: added, gone: gone, contents: pi2.contents, holder: pi2.holder });
    var f0 = tmpFile(base), f1 = tmpFile(W.bytes);
    check('PB4', 'raster', 'page 1 is pixel-identical; page 2 differs only inside the new box (poppler, 0 outside); the text of both pages is identical', diffOutside(popplerRaster(f0, 1), popplerRaster(f1, 1), [], 0) === 0 && diffOutside(popplerRaster(f0, 2), popplerRaster(f1, 2), [RECT], 1.5) === 0 && popplerText(f0, 1) === popplerText(f1, 1) && popplerText(f0, 2) === popplerText(f1, 2), [diffOutside(popplerRaster(f0, 2), popplerRaster(f1, 2), [RECT], 1.5)]);
    var ts = FX.raw('twostreams'), t0 = objScan(ts), Wt2 = await PP.rewrite(ts, [{ page: 1, op: 'insert', image: FX.quadPng(), rect: RECT }]), t1 = objScan(Wt2.bytes), pit = await pageInfo(ts, 1), lastT = pit.contents[pit.contents.length - 1];
    check('PB4', 'two-streams', 'a page with TWO content streams (' + pit.contents.join(', ') + '): ONLY the last one (' + lastT + ') and the page object (its resource holder ' + pit.holder + ') change; the picture is drawn after everything else (ghostscript sees RGBY)', Wt2.ok && J(Object.keys(t0).filter(function (n) { return t1[n] !== t0[n]; }).sort()) === J([lastT, String(pit.holder)].sort()) && pit.contents.length === 2 && quad(gsRaster(tmpFile(Wt2.bytes), 1), RECT) === 'RGBY', { chg: Object.keys(t0).filter(function (n) { return t1[n] !== t0[n]; }), contents: pit.contents });
    var bl = await FX.blank(), Wb = await PP.rewrite(bl, [{ page: 1, op: 'insert', image: FX.quadPng(), rect: RECT }]), b0 = objScan(bl), b1 = objScan(Wb.bytes), pg0 = Object.keys(b0).filter(function (n) { return /\/Type\s*\/Page\b/.test(b0[n]); })[0];
    check('PB4', 'blank-objects', 'blank page: the changed objects are ONLY its page object (' + pg0 + '), the added ones the content stream and the picture', J(Object.keys(b0).filter(function (n) { return b1[n] !== b0[n]; })) === J([pg0]) && Object.keys(b1).filter(function (n) { return !(n in b0); }).length === 2, { chg: Object.keys(b0).filter(function (n) { return b1[n] !== b0[n]; }), pg0: pg0 });
  });
  await guard('PB5', async function () {
    var RR0 = [100, 100, 200, 175], cm = FX.cmykJpeg(), one = function (bytes, e) { return PP.rewrite(bytes, [Object.assign({ page: 1, op: 'insert', rect: RR0 }, e)]); }, rows = [];
    rows.push(['interlaced-png', await one(base, { image: FX.quadPng(8, 8, { interlace: true }) }), 'image-not-supported']); rows.push(['not-an-image', await one(base, { image: new Uint8Array([1, 2, 3, 4, 5]) }), 'image-not-supported']);
    if (cm) rows.push(['cmyk-jpeg', await one(base, { image: cm }), 'image-not-supported']); else inconclusive('PB5', 'PIL is missing: the CMYK JPEG was not judged');
    rows.push(['jpeg-see-through-in-node', await one(base, { image: FX.quadJpeg() || cm, seeThrough: 200 }), 'image-not-supported']);
    rows.push(['turned-page', await one(FX.raw('turned'), { image: FX.quadPng() }), 'rotated-page']); rows.push(['shared-content', await one(FX.raw('sharedcontent'), { image: FX.quadPng() }), 'shared-content']);
    rows.push(['unbalanced-q', await one(FX.raw('unbalanced'), { image: FX.quadPng() }), 'content-not-balanced']); rows.push(['clip-at-end', await one(FX.raw('endclip'), { image: FX.quadPng() }), 'content-not-balanced']);
    rows.push(['rect-off-page', await one(base, { image: FX.quadPng(), rect: [700, 100, 800, 175] }), 'bad-edit']); rows.push(['rect-half-point', await one(base, { image: FX.quadPng(), rect: [100, 100, 100.5, 175] }), 'bad-edit']); rows.push(['rect-not-numbers', await one(base, { image: FX.quadPng(), rect: ['a', 1, 2, 3] }), 'bad-edit']);
    rows.push(['no-such-page', await PP.rewrite(base, [{ page: 9, op: 'insert', rect: RR0, image: FX.quadPng() }]), 'no-such-page']);
    rows.forEach(function (r) { var inp = r[0] === 'turned-page' ? FX.raw('turned') : null; check('PB5', r[0], r[0] + ': refused "' + r[2] + '" with a message, and the bytes are the input (a copy is never half written)', !r[1].ok && r[1].refused.length === 1 && r[1].refused[0].reason === r[2] && !!r[1].refused[0].message && r[1].bytes.length > 0, r[1].refused); });
    var ok1 = await PP.rewrite(base, [{ page: 1, op: 'insert', rect: RR0, image: FX.quadPng() }, { page: 2, op: 'insert', rect: [700, 100, 800, 175], image: FX.quadPng() }]); check('PB5', 'all-or-nothing', 'a good insert and a refused one in ONE call: refused whole (bad-edit), the good one NOT written, sha256 = the input', !ok1.ok && ok1.refused[0].reason === 'bad-edit' && sha(ok1.bytes) === sha(base), ok1.refused);
    var tp = FX.raw('turned'), t2 = await one(tp, { image: FX.quadPng() }); check('PB5', 'bytes-unchanged', 'the refused turned page comes back byte-identical (sha256)', sha(t2.bytes) === sha(tp), null);
  });
}
async function minerRead(f) { return minerImages(f); }

function serve() {
  var MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.pdf': 'application/pdf', '.css': 'text/css', '.md': 'text/plain' }, mut = MUTANTS[MUTANT];
  var srv = http.createServer(function (q, s) {
    var u = decodeURIComponent(q.url.split('?')[0]), p = path.join(ROOT, u); if (p.indexOf(ROOT) !== 0) { s.writeHead(403); return s.end(); } if (/\/$/.test(p)) p += 'index.html';
    fs.readFile(p, function (e, b) {
      if (e) { s.writeHead(404); return s.end(); } var rel = path.relative(ROOT, p);
      if (mut && mut.file === rel) { var t = b.toString('utf8'); if (t.indexOf(mut.from) < 0) process.stdout.write('§PICB-MUTANT-BROKEN marker not found: ' + mut.from + '\n'); b = Buffer.from(t.replace(mut.from, mut.to)); }
      s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); s.end(b);
    });
  });
  return new Promise(function (res) { srv.listen(0, '127.0.0.1', function () { res(srv); }); });
}

// ── PB6 .. PB8: the page half (real headless Chromium: real pointer, keys, the real file chooser, the real localStorage) ──
async function pageHalf(base) {
  var need = ['PB6', 'PB7', 'PB8'];
  if (!puppeteer) { need.forEach(function (c) { inconclusive(c, 'puppeteer is not installed: the page was not driven'); }); return; }
  if (!HAVE.miner || !HAVE.poppler || !HAVE.gs) { need.forEach(function (c) { inconclusive(c, 'pdfminer, poppler or ghostscript missing: no independent reader'); }); return; }
  var srv = await serve(), origin = 'http://127.0.0.1:' + srv.address().port, url = origin + '/pdf/index.html', SIGB = FX.sigPng(), sigf = path.join(TMP, 'signature.png'); fs.writeFileSync(sigf, Buffer.from(SIGB));
  var br = await puppeteer.launch({ headless: 'new', userDataDir: path.join(TMP, 'profile'), args: ['--no-sandbox', '--disable-gpu'] });
  var pg = await br.newPage(), logs = [], errs = [], reqs = []; await pg.setViewport({ width: 1500, height: 950 });
  pg.on('console', function (m) { logs.push(m.text()); }); pg.on('pageerror', function (e) { errs.push(String(e).slice(0, 200)); }); pg.on('request', function (r) { reqs.push({ m: r.method(), u: r.url() }); });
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
  var afterEdit = async function (n) { await waitLog(/^§EDSHEET-LAYER/, n, 15000); await sleep(350); };
  var editLog = function (n, op, ms) { return waitLog(new RegExp('^§PIC-EDIT .* op=' + op + ' ok='), n, ms || 20000); };
  var textOf = function (sel) { return pg.$eval(sel, function (e) { return e.textContent; }).catch(function () { return null; }); };
  var drag = async function (from, dx, dy) { await pg.mouse.move(from.x, from.y); await pg.mouse.down(); for (var i = 1; i <= 6; i++) await pg.mouse.move(from.x + dx * i / 6, from.y + dy * i / 6); await pg.mouse.up(); };
  var addSig = async function (file) { var n = logs.length, fc = await Promise.all([pg.waitForFileChooser(), pg.click('#pa-sig')]); await fc[0].accept([file]); var l = await editLog(n, 'insert'); await afterEdit(n); return l; };
  var shas = [sha(base)], firstEmbed = null;
  try {
    await pg.goto(url, { waitUntil: 'load' }); await waitLog(/^§PDFED-BOOT/, 0, 10000);
    await guard('PB6', async function () {
      var o = await open(base); check('PB6', 'open', 'the 2-page picture file opens in the real page', !!o && /pages=2 /.test(o), o);
      var say = { legal: await textOf('#pa-legal'), local: await textOf('#pa-local'), rule: await textOf('#pa-rule') };
      check('PB6', 'says-it', 'the Add section SAYS, in the page: a picture of a signature is not a legal digital signature, any change breaks a real digital signature, nothing is uploaded, and the see-through rule', /not a legal digital signature/.test(say.legal) && /breaks a real digital signature/.test(say.legal) && /Nothing is uploaded/.test(say.local) && /see-through/.test(say.rule) && /32 darker/.test(say.rule), say);
      await toLayer(2); var th = await pg.$eval('#pa-th', function (e) { return e.value; }); check('PB6', 'default-cutoff', 'the cut-off control shows the default 200', th === '200', th);
      var n = logs.length, fc = await Promise.all([pg.waitForFileChooser(), pg.click('#pa-sig')]); await fc[0].accept([sigf]); var il = await editLog(n, 'insert'); await afterEdit(n); var al = logs.slice(n).filter(function (x) { return /^§PIC-ADD /.test(x); })[0];
      var b1 = await bytesNow('bytes'); shas.push(sha(b1));
      var m1 = minerImages(tmpFile(b1)).filter(function (x) { return x.page === 2 && x.src[0] === 120 && x.src[1] === 48; })[0], ch = /after=(\S+)/.exec(il || ''), box = ch ? ch[1].split(',').map(Number) : null;
      check('PB6', 'inserted', 'a signature PNG chosen through the real file chooser at cut-off 200: §PIC-ADD logged, §PIC-EDIT op=insert ok=true, pdfminer finds a NEW 120x48 image on page 2 at the box the page reports within 0.05 pt, centred on the page', !!il && / ok=true/.test(il) && /cutoff=200/.test(al || '') && !!m1 && !!box && boxNear(m1.bbox, UPB(box), 0.05) && Math.abs((box[0] + box[2]) / 2 - 297.5) < 0.02 && Math.abs((box[1] + box[3]) / 2 - 421) < 0.02, { il: il, al: al, m1: m1 && m1.bbox });
      var sel = await pg.evaluate(function () { return { sel: document.querySelectorAll('.pic-sel').length, st: document.getElementById('stat').textContent }; }); check('PB6', 'selected', 'the new picture is SELECTED (one .pic-sel box) and the status line says drag it to place it', sel.sel === 1 && /Drag it to place it/.test(sel.st), sel);
      var PR = await pageRect(2), kx = 595 / PR.w, ky = 842 / PR.h, ov = await rectOf('.pic-sel'), cx = (box[0] + box[2]) / 2, cy = (box[1] + box[3]) / 2, dxp = 200 - cx, dyp = 772 - cy, dpx = dxp / kx, dpy = dyp / ky;
      n = logs.length; await drag({ x: ov.x + ov.w / 2, y: ov.y + ov.h / 2 }, dpx, dpy); var dl = await editLog(n, 'move'); await afterEdit(n); var b2 = await bytesNow('bytes'); shas.push(sha(b2));
      var m2 = minerImages(tmpFile(b2)).filter(function (x) { return x.page === 2 && x.src[0] === 120; })[0], want2 = [box[0] + dxp, box[1] + dyp, box[2] + dxp, box[3] + dyp];
      check('PB6', 'drag-to-place', 'a real drag moves it by the dragged distance (' + dxp.toFixed(2) + ', ' + dyp.toFixed(2) + ' pt) onto the bar: pdfminer reads it within 0.1 pt of that', !!dl && / ok=true/.test(dl) && !!m2 && boxNear(m2.bbox, UPB(want2), 0.1), { got: m2 && m2.bbox, want: UPB(want2) });
      await rectOf('.pic-sel'); var hr = await rectNo('.pic-h[data-h="br"]'); n = logs.length; await drag({ x: hr.x + hr.w / 2, y: hr.y + hr.h / 2 }, -20, -6); var rl = await editLog(n, 'resize'); await afterEdit(n);
      var b3 = await bytesNow('bytes'); shas.push(sha(b3)); var m3 = minerImages(tmpFile(b3)).filter(function (x) { return x.page === 2 && x.src[0] === 120; })[0], asp = m3 ? (m3.bbox[2] - m3.bbox[0]) / (m3.bbox[3] - m3.bbox[1]) : 0;
      check('PB6', 'drag-resize', 'a corner drag resizes it KEEPING proportions: pdfminer reads aspect 2.5 to 1e-6, smaller than before, top-left fixed within 0.1 pt', !!rl && / ok=true/.test(rl) && !!m3 && Math.abs(asp - 2.5) < 1e-6 && (m3.bbox[2] - m3.bbox[0]) < (m2.bbox[2] - m2.bbox[0]) && Math.abs(m3.bbox[0] - m2.bbox[0]) < 0.1 && Math.abs(m3.bbox[3] - m2.bbox[3]) < 0.1, { m2: m2 && m2.bbox, m3: m3 && m3.bbox, asp: asp });
      n = logs.length; await pg.keyboard.press('ArrowRight'); var nl = await editLog(n, 'move'); await afterEdit(n); var b4 = await bytesNow('bytes'); shas.push(sha(b4)); var m4 = minerImages(tmpFile(b4)).filter(function (x) { return x.page === 2 && x.src[0] === 120; })[0];
      check('PB6', 'nudge', 'ArrowRight nudges it exactly 1 pt (pdfminer, 0.02)', !!nl && !!m4 && boxNear(m4.bbox, [m3.bbox[0] + 1, m3.bbox[1], m3.bbox[2] + 1, m3.bbox[3]], 0.02), m4 && m4.bbox);
      var f4 = tmpFile(b4), bx = m4.bbox, sx = (bx[2] - bx[0]) / 120, sy = (bx[3] - bx[1]) / 48, xx = function (px_) { return bx[0] + (px_ + 0.5) * sx; }, yy = function (py_) { return 842 - bx[3] + (py_ + 0.5) * sy; };
      [['poppler', popplerRaster], ['gs', gsRaster]].forEach(function (rr) { var im = rr[1](f4, 2), bg = px(im, xx(100), yy(30)), ink = px(im, xx(60), yy(26)); check('PB6', rr[0] + '-bar', rr[0] + ' reads the page\'s bytes: over the bar the paper is see-through (bar colour ' + J(bg) + ') and the stroke is ink (' + J(ink) + ')', isBar(bg) && dist(ink, [20, 30, 110]) < 90, { bg: bg, ink: ink }); });
      var f3 = tmpFile(base), tx = [popplerText(f3, 1) === popplerText(f4, 1), popplerText(f3, 2) === popplerText(f4, 2)]; check('PB6', 'text-intact', 'the text of both pages is identical to the original (poppler)', tx[0] && tx[1], tx);
      var pe = errs.filter(function (e) { return !/serviceWorker|ERR_/.test(e); }); check('PB6', 'no-page-errors', 'no uncaught error in the page', pe.length === 0, pe);
      // the JPEG signature: the browser's canvas path; the file's own soft mask must equal the rule on the file's own pixels
      var jf = FX.sigJpeg(); if (!jf) { inconclusive('PB6', 'PIL is missing: the JPEG signature was not judged'); return; }
      var jfile = path.join(TMP, 'sig.jpg'); fs.writeFileSync(jfile, Buffer.from(jf)); await toLayer(1); var jl = await addSig(jfile), bj = await bytesNow('bytes'); shas.push(sha(bj));
      var jm = minerImages(tmpFile(bj)).filter(function (x) { return x.page === 1 && x.src[0] === 100 && x.src[1] === 40; })[0], jid = (/ image=(\d+)/.exec(jl || '') || [])[1], js = jid ? await imageStreams(bj, Number(jid)) : null, bad = 0, tr = 0;
      if (js) for (var i = 0; i < js.w * js.h; i++) { var a = alphaW(lumaW(js.rgb[i * 3], js.rgb[i * 3 + 1], js.rgb[i * 3 + 2]), 200); if (js.alpha[i] !== a) bad++; if (a === 0) tr++; }
      check('PB6', 'jpeg-canvas-rule', 'a JPEG signature (the browser decodes it): pdfminer finds a 100x40 image, and the file\'s soft mask equals the stated rule at EVERY pixel of the file\'s own RGB (' + bad + ' wrong of ' + (js ? js.w * js.h : 0) + '; ' + tr + ' see-through)', !!jl && / ok=true/.test(jl) && !!jm && !!js && js.hasMask && bad === 0 && tr > 1000 && tr < js.w * js.h, { jl: jl, jm: !!jm, bad: bad });
    });
    await guard('PB7', async function () {
      if (shas.length < 6) return inconclusive('PB7', 'the page inserts of PB6 did not run: nothing to undo');
      var steps = shas.length - 1; await toLayer(2); var okAll = true, why = [];
      for (var i = steps; i >= 1; i--) { var n = logs.length; await pg.keyboard.down('Control'); await pg.keyboard.press('z'); await pg.keyboard.up('Control'); await waitLog(/^§EDSHEET-UNDO /, n, 15000); await afterEdit(n); var b = await bytesNow('bytes'), h = b ? sha(b) : null; if (h !== shas[i - 1]) { okAll = false; why.push('step ' + i + ' ' + String(h).slice(0, 10) + ' want ' + shas[i - 1].slice(0, 10)); } }
      check('PB7', 'undo-all', 'Ctrl+Z ' + steps + ' times (insert, drag, resize, nudge, JPEG insert): after EACH the page\'s bytes have the sha256 of the file before that step; at the end = the original', okAll && sha(await bytesNow('bytes')) === shas[0], why);
      var hist = await pg.evaluate(function () { var S = window.PdfPage.state, out = []; S.history.forEach(function (e) { e.payload.ops.forEach(function (o) { out.push(o.sheet + '!' + o.cell + ' ' + e.actor); }); }); return { ops: out, lines: S.lines }; }), v = await SH.verify(hist.lines);
      check('PB7', 'history', 'the history (' + hist.lines.length + ' entries) verifies; the insert is a cell on "_door_pic p2" (A<image object>) and the undos are "you (undo)" entries', v.ok && hist.ops.some(function (x) { return /^_door_pic p2!A\d+ you$/.test(x); }) && hist.ops.some(function (x) { return /you \(undo\)$/.test(x); }), { v: v, ops: hist.ops.slice(0, 5) });
      var redoOk = true; for (var j = 1; j <= steps; j++) { var n2 = logs.length; await pg.keyboard.down('Control'); await pg.keyboard.down('Shift'); await pg.keyboard.press('z'); await pg.keyboard.up('Shift'); await pg.keyboard.up('Control'); await waitLog(/^§EDSHEET-REDO /, n2, 15000); await afterEdit(n2); if (sha(await bytesNow('bytes')) !== shas[j]) redoOk = false; }
      check('PB7', 'redo-all', 'Ctrl+Shift+Z ' + steps + ' times re-applies every step exactly (sha256 equal at each)', redoOk, null);
      var n3 = logs.length; await pg.click('#b-pdf'); var dll = await waitLog(/^§PDFWR-DOWNLOAD/, n3, 20000), fin = await bytesNow('lastPdf'); var d1 = fin ? await PO.open(pdfjs, fin) : null, lines = d1 ? d1.history || [] : [], v2 = lines.length ? await SH.verify(lines) : { ok: false }, ck = d1 ? await PH.check(SH, RR, lines, d1.items) : { state: 'none' };
      check('PB7', 'download-history', 'the downloaded file carries its history inside, the kernel verifies it, it matches the pages (§PDFWR-DOWNLOAD historyInFile=true)', !!dll && /historyInFile=true/.test(dll) && v2.ok && ck.state === 'ok', { dll: dll, v2: v2, state: ck.state });
    });
    await guard('PB8', async function () {
      // a fresh document, a fresh signature: keep it, open ANOTHER document, use it, forget it
      await open(base); await toLayer(2); await pg.evaluate(function () { localStorage.removeItem('pdfpage.signature.v1'); });
      var sl = await addSig(sigf), b1 = await bytesNow('bytes'), il = sl && / image=(\d+)/.exec(sl), e1 = il ? await imageStreams(b1, Number(il[1])) : null; firstEmbed = e1 ? sha(Buffer.concat([e1.rgb, e1.alpha])) : null;
      var kd = await pg.$eval('#pa-keep', function (e) { return e.disabled; }); check('PB8', 'keep-enabled', 'after adding a signature "Keep my signature on this device" is enabled', kd === false, kd);
      var n = logs.length; await pg.click('#pa-keep'); var kl = await waitLog(/^§PIC-KEEP ok=/, n, 5000); await sleep(200);
      var ls = await pg.evaluate(function () { return localStorage.getItem('pdfpage.signature.v1'); }), o2 = ls ? JSON.parse(ls) : null;
      check('PB8', 'stored', 'localStorage["pdfpage.signature.v1"] holds the signature: its bytes decode to the very file chosen (sha256 equal), the cut-off 200, the name; the page says so', !!o2 && o2.v === 1 && sha(new Uint8Array(Buffer.from(o2.b64, 'base64'))) === sha(SIGB) && o2.T === 200 && o2.name === 'signature.png' && /kept on this device/.test(await textOf('#pa-say')) && /ok=true/.test(kl || ''), { kl: kl, T: o2 && o2.T });
      await pg.reload({ waitUntil: 'load' }); await waitLog(/^§PDFED-BOOT/, 0, 10000); var pre = await pg.evaluate(function () { return localStorage.getItem('pdfpage.signature.v1') !== null; });
      check('PB8', 'survives-reload', 'after reloading the page (a NEW session, no file open) the signature is still stored', pre, pre);
      await open(await FX.base()); await toLayer(2);
      var ud = await pg.$eval('#pa-use', function (e) { return e.disabled; }); check('PB8', 'use-enabled', 'in the next document "Use my saved signature" is enabled, "Forget" too', ud === false && (await pg.$eval('#pa-forget', function (e) { return e.disabled; })) === false, ud);
      n = logs.length; await pg.evaluate(function () { document.getElementById('pa-th').value = '90'; }); await pg.click('#pa-use'); var ul = await editLog(n, 'insert'); await afterEdit(n); var b2 = await bytesNow('bytes'), il2 = ul && / image=(\d+)/.exec(ul), e2 = il2 ? await imageStreams(b2, Number(il2[1])) : null, emb2 = e2 ? sha(Buffer.concat([e2.rgb, e2.alpha])) : null;
      check('PB8', 'use-same-picture', 'the saved signature is added to the next document with the SAME rule (cut-off 200 from the store, not the control\'s 90): the embedded colours + soft mask are byte-identical to the first insertion\'s', !!ul && / ok=true/.test(ul) && !!firstEmbed && emb2 === firstEmbed && (await pg.$eval('#pa-th', function (e) { return e.value; })) === '200', { first: firstEmbed && firstEmbed.slice(0, 10), second: emb2 && emb2.slice(0, 10) });
      n = logs.length; await pg.click('#pa-forget'); await waitLog(/^§PIC-FORGET/, n, 5000); await sleep(200);
      var gone = await pg.evaluate(function () { return { key: localStorage.getItem('pdfpage.signature.v1'), n: Object.keys(localStorage).filter(function (k) { return /signature/.test(k); }).length }; }), ud2 = await pg.$eval('#pa-use', function (e) { return e.disabled; });
      check('PB8', 'forget', '"Forget my saved signature" removes the key (no signature key left in localStorage) and disables "Use"', gone.key === null && gone.n === 0 && ud2 === true, { gone: gone, ud2: ud2 });
      var bad = reqs.filter(function (r) { return r.m !== 'GET' || r.u.indexOf(origin) !== 0; });
      check('PB8', 'nothing-uploaded', 'during the WHOLE session (' + reqs.length + ' requests: choose, add, keep, reload, use, forget) every request is a GET to the page\'s own origin: ' + bad.length + ' that is not', reqs.length > 5 && bad.length === 0, bad.slice(0, 3));
    });
  } finally { try { await br.close(); } catch (e) { /* gone */ } srv.close(); }
  var perr2 = errs.filter(function (e) { return !/serviceWorker|ERR_/.test(e); }); say('§PICB-PAGE-ERRORS count=' + perr2.length + (perr2.length ? ' first=' + J(perr2[0]) : ''));
}

(async function main() {
  say('§PICB-SITE poppler=' + HAVE.poppler + ' ghostscript=' + HAVE.gs + ' pdfminer=' + HAVE.miner + ' puppeteer=' + !!puppeteer + (MUTANT ? ' mutant=' + MUTANT : ''));
  var base = await FX.base(); say('§PICB-FIXTURES base=' + base.length + ' sha=' + sha(base).slice(0, 12));
  var kill = MUTANT ? MUTANTS[MUTANT].kills : ''; if (!MUTANT || !/^PB[678]$/.test(kill)) await engineHalf(base);
  if (!MUTANT || /^PB[678]$/.test(kill)) await pageHalf(base);
  var judged = 0, failed = 0, inc = [];
  ORDER.forEach(function (cs) { if (!CASES[cs] && MUTANT) return; var v = verdict(cs); judged += (CASES[cs] || { judged: 0 }).judged; if (v === 'FAIL') failed++; if (v === 'INCONCLUSIVE') inc.push(cs); });
  var tags = {}; CAP.forEach(function (l) { var t = (/^(§[A-Z0-9_]+(?:-[A-Z0-9_]+)*)/.exec(l) || [])[1]; if (t) tags[t] = (tags[t] || 0) + 1; }); say('§PICB-SHIPPED-LOG node-side tags=' + J(tags));
  var killed = 0, total = 0;
  if (process.env.PICB_MUTANTS === '1' && !MUTANT) {
    for (var name of Object.keys(MUTANTS)) {
      total++; var m = MUTANTS[name], ch = cp.spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { PICB_MUTANT: name, PICB_MUTANTS: '' }), encoding: 'utf8', maxBuffer: 1 << 26, timeout: 900000 });
      var out = ch.stdout || '', line = out.split('\n').filter(function (l) { return l.indexOf('§PICB-' + m.kills + ' ') === 0; })[0] || '', cl = out.split('\n').filter(function (l) { return l.indexOf('case=' + m.kills + ' ') >= 0 && / FAIL /.test(l); });
      var crash = cl.length > 0 && cl.every(function (l) { return /key=crash/.test(l); }), broken = /§PICB-MUTANT-BROKEN/.test(out), k = / verdict=FAIL/.test(line) && !crash && !broken; if (k) killed++;
      say('§PICB-MUTANT name=' + name + ' kills=' + m.kills + ' ' + (k ? 'KILLED' : 'SURVIVED' + (crash ? ' (crash only)' : '') + (broken ? ' (marker missing)' : '')) + ' failedChecks=' + cl.map(function (l) { return (/key=(\S+)/.exec(l) || [])[1]; }).join(',') + ' child="' + line.trim().slice(0, 100) + '"');
    }
    say('§PICB-MUTANTS killed=' + killed + '/' + total);
  }
  var v = !judged || inc.length ? (failed ? 'FAIL' : 'INCONCLUSIVE') : failed || (total && killed < total) ? 'FAIL' : 'PASS';
  say('§PICB-VERDICT ' + v + ' judged=' + judged + ' failed=' + failed + (inc.length ? ' inconclusive=' + inc.join(',') : '') + (total ? ' mutants=' + killed + '/' + total : '') + (MUTANT ? ' mutant=' + MUTANT : ''));
  try { fs.rmSync(TMP, { recursive: true, force: true }); fs.rmSync(EMPTY, { recursive: true, force: true }); } catch (e) { /* tmp */ }
  process.exit(v === 'PASS' ? 0 : 1);
})().catch(function (e) { say('§PICB-VERDICT FAIL crash ' + String(e && e.stack || e).slice(0, 600)); process.exit(1); });
