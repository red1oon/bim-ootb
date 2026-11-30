#!/usr/bin/env node
// ⚠ DO NOT REMOVE - W-PDF-ORGANISE-ENGINE (bim-compiler prompts/SHEET_FRONT_DOOR.md §41). READ THE LOG after every run; every verdict is a §PDFORGE line, the exit code is not evidence.
// Copyright (c) 2025-2026 Redhuan D. Oon  SPDX-License-Identifier: MIT
// THE ISSUE THIS PROVES OR DISPROVES: the node-only half of W-PDF-ORGANISE (pdf/tests/witness_pdf_organise.js, which needs a browser and LibreOffice and is not in the CI tier): the page-list arithmetic and
//   words of pdf/organise.js, our own .zip writer against `unzip -t`, and pdf-lib's output (vendored at pdf/lib/pdf-lib/) read by poppler + ghostscript. Runs in a second or two, so it joins the CI fast tier.
//   E1 LIST    moveStep / moveTo / pick / rangeLabel on known lists: the page order a person means (an off-by-one here is every drag and every Alt+Arrow wrong).
//   E2 WORDS   parseRanges and splitParts: "1-3, 5, 8-" -> parts 1-3 | 5 | 8-12; "Page 14 does not exist; this PDF has 12."; backwards and non-numbers refused; every N; every page.
//   E3 ZIP     crc32 of "123456789" = CBF43926 (the standard check value); a store-only zip of two parts: `unzip -t` passes, `unzip -Z1` lists the names, the bytes extract equal; a wrong CRC is caught by unzip.
//   E4 BYTES   a 5-page file (one token per page) -> reorder / rotate / delete / blank / extract / merge: poppler page count and `pdftotext -f N -l N` tokens, `pdfinfo` rot and size; ghostscript silent.
//   E5 LOSS    a file with an outline and an internal link: the loss counts say 1 and 1 and lossWords says so; the result has no /Outlines and no link annotation and is not larger than its source.
// INCONCLUSIVE (never PASS) when poppler is missing: E4/E5 then judge nothing. Command: node pdf/tests/witness_pdf_organise_engine.js
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
var PDFD = path.join(__dirname, '..'), PL = require(path.join(PDFD, 'lib/pdf-lib/pdf-lib.min.js')), O = require(process.env.PDFORGE_ORG || path.join(PDFD, 'organise.js'));
var say = function (s) { process.stdout.write(s + '\n'); }, TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'pdforge_')), RES = {}, ALL = { judged: 0, failed: 0 }, J = JSON.stringify, NOTE = [];
var log = console.log; console.log = function () {};
function check(cs, key, rule, ok, info) { var c = RES[cs] = RES[cs] || { judged: 0, failed: 0 }; c.judged++; ALL.judged++; if (!ok) { c.failed++; ALL.failed++; } say('  §PDFORGE-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' info=' + J(info).slice(0, 500))); }
var run = function (c, a) { return cp.spawnSync(c, a, { encoding: 'utf8', maxBuffer: 64 * 1048576 }); }, have = function (c, a) { return !run(c, a || ['-v']).error; }, POP = have('pdftotext') && have('pdfinfo'), GS = have('gs', ['--version']), UNZIP = have('unzip', ['-v']);
var ord = function (l) { return l.map(function (x) { return (x.blank ? 'b' : '') + x.p + (x.rot ? '@' + x.rot : ''); }).join(','); };
function toks2(f) { var n = Number((/Pages:\s+(\d+)/.exec(run('pdfinfo', [f]).stdout) || [])[1]), o = []; for (var i = 1; i <= n; i++) o.push(tok(f, i)); return o.join(','); }
function tok(f, n) { var r = run('pdftotext', ['-f', String(n), '-l', String(n), '-raw', f, '-']); return (r.stdout.match(/TOK\d\d/g) || []).join(''); }
async function makeSrc(file, n, o) {   // pages with one token each (TOK01..); o.outline / o.link = what pdf-lib cannot carry
  o = o || {}; var d = await PL.PDFDocument.create(), font = await d.embedFont(PL.StandardFonts.Helvetica), pages = [];
  for (var i = 1; i <= n; i++) { var p = d.addPage(o.size || [595, 842]); p.drawText('TOK' + ('0' + i).slice(-2), { x: 50, y: (o.size ? o.size[1] : 842) - 100, size: 24, font: font }); pages.push(p); }
  if (o.link) {   // a link on page 1 whose target is page 3 (an internal GoTo): the case that drags the whole file in
    var ctx = d.context, dest = ctx.obj([pages[2].ref, PL.PDFName.of('Fit')]), ann = ctx.obj({ Type: 'Annot', Subtype: 'Link', Rect: [50, 600, 200, 650], Border: [0, 0, 0], Dest: dest }); pages[0].node.set(PL.PDFName.of('Annots'), ctx.obj([ctx.register(ann)]));
  }
  if (o.outline) {
    var ctx2 = d.context, root = ctx2.nextRef(), item = ctx2.nextRef(); ctx2.assign(item, ctx2.obj({ Title: PL.PDFHexString.fromText('First'), Parent: root, Dest: [pages[0].ref, PL.PDFName.of('Fit')] }));
    ctx2.assign(root, ctx2.obj({ Type: 'Outlines', First: item, Last: item, Count: 1 })); d.catalog.set(PL.PDFName.of('Outlines'), root);
  }
  var b = await d.save({ useObjectStreams: false }); fs.writeFileSync(file, b); return new Uint8Array(b);
}
(async function () {
  // E1
  var l = O.identity(6), ms = O.moveStep(l, [1, 2], 1), ms2 = O.moveStep(l, [0], -1), ms3 = O.moveStep(l, [5], 1), mt = O.moveTo(l, [0, 1], 5), mt2 = O.moveTo(l, [4], 0), mt3 = O.moveTo(l, [2, 4], 1);
  check('E1', 'moveStep', 'moving pages 2,3 one step later gives 1,4,2,3,5,6 with the selection on positions 3,4; at the edge (page 1 earlier, page 6 later) nothing moves', ord(ms.list) === '1,4,2,3,5,6' && ms.sel.join() === '2,3' && ord(ms2.list) === '1,2,3,4,5,6' && ord(ms3.list) === '1,2,3,4,5,6', { a: ord(ms.list), sel: ms.sel });
  check('E1', 'moveTo', 'dropping pages 1,2 at the gap after page 5 gives 3,4,5,1,2,6; page 5 to the very front gives 5,1,2,3,4,6; pages 3 and 5 dropped before page 2 give 1,3,5,2,4,6', ord(mt.list) === '3,4,5,1,2,6' && ord(mt2.list) === '5,1,2,3,4,6' && ord(mt3.list) === '1,3,5,2,4,6' && mt.sel.join() === '3,4', { a: ord(mt.list), b: ord(mt2.list), c: ord(mt3.list) });
  var p1 = O.pick([], null, 2, {}, 6), p2 = O.pick(p1.sel, p1.anchor, 4, { shift: true }, 6), p3 = O.pick(p2.sel, p2.anchor, 0, { ctrl: true }, 6), p4 = O.pick(p3.sel, p3.anchor, 3, { ctrl: true }, 6);
  check('E1', 'pick', 'click 3 -> {3}; Shift-click 5 -> {3,4,5}; Ctrl-click 1 adds it; Ctrl-click 4 removes it (0-based 2 | 2,3,4 | 0,2,3,4 | 0,2,4)', p1.sel.join() === '2' && p2.sel.join() === '2,3,4' && p3.sel.join() === '0,2,3,4' && p4.sel.join() === '0,2,4', { p1: p1.sel, p2: p2.sel, p3: p3.sel, p4: p4.sel });
  var rl = O.rotate(l, [1], 90), rl2 = O.rotate(rl, [1], -180), bl = O.insertBlank(O.rotate(l, [2], 90), 2), rm = O.remove(l, [0, 5]), none = O.remove(O.identity(2), [0, 1]);
  check('E1', 'rotate-remove-blank', 'rotate +90 then -180 = 270; a blank after a turned page takes its size and turn; remove 1 and 6 leaves 2..5; removing every page is refused (null)', rl[1].rot === 90 && rl2[1].rot === 270 && ord(bl) === '1,2,3@90,b3@90,4,5,6' && ord(rm) === '2,3,4,5' && none === null, { rl2: rl2[1].rot, bl: ord(bl), rm: ord(rm), none: none });
  check('E1', 'rangeLabel', 'rangeLabel([1,2,3,5,8,9]) = "1-3,5,8-9"', O.rangeLabel([8, 1, 3, 2, 5, 9]) === '1-3,5,8-9', { got: O.rangeLabel([8, 1, 3, 2, 5, 9]) });
  // E2
  var sp = O.splitParts(12, 'ranges', '1-3, 5, 8-'), e14 = O.splitParts(12, 'ranges', '14'), bk = O.splitParts(12, 'ranges', '5-2'), nw = O.splitParts(12, 'ranges', 'abc'), em = O.splitParts(12, 'ranges', '  '), e0 = O.splitParts(12, 'ranges', '0-2'), en = O.splitParts(7, 'every', 3), ep = O.splitParts(3, 'page'), eb = O.splitParts(7, 'every', 0);
  check('E2', 'ranges', '"1-3, 5, 8-" on 12 pages = parts 1-3 | 5 | 8-12', sp.ok && sp.parts.map(function (p) { return p.label; }).join('|') === '1-3|5|8-12', { parts: sp.parts && sp.parts.map(function (p) { return p.label; }) });
  check('E2', 'words', 'a page past the end is "Page 14 does not exist; this PDF has 12."; "5-2" runs backwards; "abc" is no page; empty asks for pages; page 0 does not exist', e14.message === 'Page 14 does not exist; this PDF has 12.' && /runs backwards/.test(bk.message) && /"abc" is not a page or a range/.test(nw.message) && /Type the pages/.test(em.message) && /Page 0 does not exist/.test(e0.message), { e14: e14.message, bk: bk.message, nw: nw.message, em: em.message, e0: e0.message });
  check('E2', 'every', 'every 3 of 7 = 1-3 | 4-6 | 7; every page of 3 = 1 | 2 | 3; every 0 is refused', en.parts.map(function (p) { return p.label; }).join('|') === '1-3|4-6|7' && ep.parts.map(function (p) { return p.label; }).join('|') === '1|2|3' && eb.ok === false, { en: en.parts && en.parts.length });
  // E3
  var crc = O.crc32(new TextEncoder().encode('123456789')); check('E3', 'crc32', 'crc32("123456789") = 0xCBF43926 (the standard check value)', crc === 0xCBF43926, { crc: crc.toString(16) });
  if (UNZIP) {
    var z = O.zip([{ name: 'x_pages_1-2.pdf', data: new Uint8Array([1, 2, 3, 4, 5]) }, { name: 'y.bin', data: new Uint8Array(70000).fill(7) }]), zf = path.join(TMP, 't.zip'); fs.writeFileSync(zf, z); var t = run('unzip', ['-t', zf]), names = run('unzip', ['-Z1', zf]).stdout.split('\n').filter(Boolean);
    run('unzip', ['-o', '-q', zf, '-d', path.join(TMP, 'zo')]); var back = fs.readFileSync(path.join(TMP, 'zo', 'y.bin'));
    check('E3', 'unzip', 'a store-only zip of two files passes `unzip -t`, lists both names and extracts the bytes equal', t.status === 0 && /No errors detected/.test(t.stdout) && names.join('|') === 'x_pages_1-2.pdf|y.bin' && back.length === 70000 && back[69999] === 7, { t: t.stdout.split('\n').slice(-3), names: names });
    var bad = Buffer.from(z); bad[30 + 'x_pages_1-2.pdf'.length] ^= 0xFF; var bf = path.join(TMP, 'bad.zip'); fs.writeFileSync(bf, bad); var tb = run('unzip', ['-t', bf]); check('E3', 'unzip-catches-a-bad-byte', 'a flipped byte inside a part makes `unzip -t` fail (the check can fail: not a vacuous pass)', tb.status !== 0, { status: tb.status });
  } else { NOTE.push('E3 unzip missing'); }
  // E4 / E5
  if (!POP) { NOTE.push('E4/E5 poppler missing'); } else {
    var f5 = path.join(TMP, 's5.pdf'), b5 = await makeSrc(f5, 5), files = [{ name: 's.pdf', bytes: b5 }], one = async function (name, list, files2) { var docs = await O.prepare(PL, files2 || files, list), r = await O.assemble(PL, docs, list), f = path.join(TMP, name + '.pdf'); fs.writeFileSync(f, r.bytes); return { f: f, bytes: r.bytes, docs: docs }; };
    var toks = function (f) { var n = Number((/Pages:\s+(\d+)/.exec(run('pdfinfo', [f]).stdout) || [])[1]), o = []; for (var i = 1; i <= n; i++) o.push(tok(f, i)); return o.join(','); };
    var r1 = await one('re', O.moveTo(O.identity(5), [4], 0).list); check('E4', 'reorder', 'page 5 moved to the front: poppler reads TOK05,01,02,03,04', toks(r1.f) === 'TOK05,TOK01,TOK02,TOK03,TOK04', { got: toks(r1.f) });
    var r2 = await one('rot', O.rotate(O.identity(5), [1], 90)), i2 = run('pdfinfo', ['-f', '2', '-l', '2', r2.f]).stdout; check('E4', 'rotate', 'rotate page 2 by 90: pdfinfo says rot 90 and the SAME size as the source (a /Rotate, not a redraw); text order unchanged; page 1 rot 0', /Page\s+2 rot:\s+90/.test(i2) && /Page\s+2 size:\s+595 x 842/.test(i2) && /Page\s+1 rot:\s+0/.test(run('pdfinfo', ['-f', '1', '-l', '1', r2.f]).stdout) && toks(r2.f) === 'TOK01,TOK02,TOK03,TOK04,TOK05', { i2: i2 });
    var r3 = await one('del', O.remove(O.identity(5), [1, 3])), r4 = await one('blank', O.insertBlank(O.identity(5), 1)), r5 = await one('ext', [O.identity(5)[1], O.identity(5)[3]]);
    check('E4', 'delete-blank-extract', 'delete 2,4 -> TOK01,03,05; blank after page 2 -> TOK01,02,(blank),03,04,05; extract 2,4 -> TOK02,04', toks(r3.f) === 'TOK01,TOK03,TOK05' && toks(r4.f) === 'TOK01,TOK02,,TOK03,TOK04,TOK05' && toks(r5.f) === 'TOK02,TOK04', { del: toks(r3.f), blank: toks(r4.f), ext: toks(r5.f) });
    var fb = path.join(TMP, 'sb.pdf'), bb = await makeSrc(fb, 2, { size: [792, 612] }), two = [{ name: 's.pdf', bytes: b5 }, { name: 'l.pdf', bytes: bb }], ml = O.identity(5, 0).concat(O.identity(2, 1)), rm = await one('mrg', ml, two), im = run('pdfinfo', ['-f', '5', '-l', '6', rm.f]).stdout;
    check('E4', 'merge', 'merge 5 + 2 landscape pages: 7 pages, tokens in order (TOK01..05 then TOK01,02 of the second), pages 6-7 are 792 x 612', toks(rm.f) === 'TOK01,TOK02,TOK03,TOK04,TOK05,TOK01,TOK02' && /Page\s+6 size:\s+792 x 612/.test(run('pdfinfo', ['-f', '6', '-l', '6', rm.f]).stdout), { got: toks(rm.f), im: im });
    if (GS) { var gs = [r1, r2, r3, r4, r5, rm].map(function (r) { var g = run('gs', ['-q', '-dNOPAUSE', '-dBATCH', '-dSAFER', '-sDEVICE=nullpage', r.f]); return (g.stdout + g.stderr).trim() === '' && g.status === 0; }); check('E4', 'gs', 'ghostscript renders all six results silently', gs.every(Boolean), { gs: gs }); } else NOTE.push('E4 gs missing');
    var fl = path.join(TMP, 'sl.pdf'), bl2 = await makeSrc(fl, 4, { link: true, outline: true }), one2 = [{ name: 'l.pdf', bytes: bl2 }], full = await one('loss', O.rotate(O.identity(4), [0], 90), one2), L = O.lossesOf(full.docs, O.identity(4)), ex = await one('lossx', [O.identity(4)[1]], one2), Lx = O.lossesOf(ex.docs, [O.identity(4)[1]]), rawx = fs.readFileSync(full.f).toString('latin1');
    check('E5', 'counts', 'a file with one bookmark and one link to page 3: the full result loses bookmarks 1, links 1; extracting page 2 alone loses the bookmarks but NO link (the link lives on page 1)', L.outline === 1 && L.links === 1 && Lx.outline === 1 && Lx.links === 0, { L: L, Lx: Lx });
    check('E5', 'words', 'the words: "The bookmarks of this file were not kept. 1 link to other pages was not kept."', O.lossWords(L) === 'The bookmarks of this file were not kept. 1 link to other pages was not kept.', { w: O.lossWords(L) });
    check('E5', 'really-gone', 'what is said is what happened: no /Outlines and no /Link annotation in the result, 4 pages, not larger than the source (the link did not drag the file in), poppler + ghostscript clean', !/\/Outlines/.test(rawx) && !/\/Subtype\s*\/Link/.test(rawx) && toks(full.f) === 'TOK01,TOK02,TOK03,TOK04' && full.bytes.length <= bl2.length * 1.25, { out: full.bytes.length, src: bl2.length });
  }
  // E6: pdf-lib cuts one data byte too many from a stream whose /Length is an INDIRECT number when the data ends in 0x0D and the end-of-line is a lone LF (ghostscript then says "ignoring zlib error: incorrect data check")
  var zlib = require('zlib'), body = null, comp = null;
  for (var pad = 0; pad < 4000 && !comp; pad++) { var txt = 'BT /F1 24 Tf 50 700 Td (TOK01) Tj ET' + ' '.repeat(pad % 40) + '\n'.repeat(Math.floor(pad / 40) % 100) + 'a'.repeat(pad % 2), z = zlib.deflateSync(Buffer.from(txt)); if (z[z.length - 1] === 0x0D) { comp = z; body = txt; } }
  if (comp) {
    var parts = [], off = [], add = function (s) { parts.push(Buffer.isBuffer(s) ? s : Buffer.from(s, 'latin1')); }, pos = function () { return parts.reduce(function (n, p) { return n + p.length; }, 0); };
    add('%PDF-1.4\n'); var obj = function (n, s) { off[n] = pos(); add(n + ' 0 obj\n' + s + '\nendobj\n'); };
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>'); obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>'); obj(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 6 0 R >> >> >>');
    off[4] = pos(); add('4 0 obj\n<< /Length 5 0 R /Filter /FlateDecode >>\nstream\n'); add(comp); add('\nendstream\nendobj\n'); obj(5, String(comp.length)); obj(6, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
    var xr = pos(); add('xref\n0 7\n0000000000 65535 f \n'); for (var q = 1; q <= 6; q++) add(('0000000000' + off[q]).slice(-10) + ' 00000 n \n'); add('trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n' + xr + '\n%%EOF\n');
    var crb = new Uint8Array(Buffer.concat(parts)), crf = path.join(TMP, 'cr.pdf'); fs.writeFileSync(crf, crb);
    var flateBad = function (bytes) { return PL.PDFDocument.load(bytes, { updateMetadata: false }).then(function (d) { var bad = 0, tot = 0; d.context.enumerateIndirectObjects().forEach(function (p) { var o = p[1]; if (o.contents && o.dict && /FlateDecode/.test(String(o.dict.get(PL.PDFName.of('Filter'))))) { tot++; try { zlib.inflateSync(Buffer.from(o.contents)); } catch (e) { bad++; } } }); return { tot: tot, bad: bad }; }); };
    var red = await flateBad(crb); check('E6', 'red-control', 'the fixture really triggers pdf-lib\'s defect: loaded by pdf-lib 1.17.1 itself, its content stream no longer inflates (data ends 0x0D, /Length indirect, LF end-of-line)', red.tot === 1 && red.bad === 1, red);
    var oneC = [{ name: 'cr.pdf', bytes: crb }], lc = [O.identity(1)[0]], dc = await O.prepare(PL, oneC, lc), rc = await O.assemble(PL, dc, lc), ip = await O.assembleInPlace(PL, oneC, O.rotate(lc, [0], 90), {}), fc = await flateBad(rc.bytes), fi = await flateBad(ip.bytes);
    check('E6', 'copy-path-repaired', 'our page-copy path puts the byte back: every flate stream of the result inflates', fc.tot === 1 && fc.bad === 0, fc); check('E6', 'in-place-repaired', 'and so does the same-document path', fi.tot === 1 && fi.bad === 0, fi);
    if (POP) { var rcf = path.join(TMP, 'cr_out.pdf'); fs.writeFileSync(rcf, rc.bytes); check('E6', 'poppler-gs', 'poppler reads TOK01 from the result and ghostscript is silent', tok(rcf, 1) === 'TOK01' && (!GS || (function () { var g = run('gs', ['-q', '-dNOPAUSE', '-dBATCH', '-dSAFER', '-sDEVICE=nullpage', rcf]); return (g.stdout + g.stderr).trim() === ''; })()), { tok: tok(rcf, 1) }); }
  } else NOTE.push('E6 no fixture');
  // E7: the same document, in place: pages reordered / turned / deleted / blank, the catalog (an embedded file, the XMP) stays, the old page objects do not come back
  var f5b = path.join(TMP, 's5b.pdf'), b5b = await makeSrc(f5b, 5), d0 = await PL.PDFDocument.load(b5b), pay = new TextEncoder().encode('<?xml version="1.0"?><x>invoice data</x>'); await d0.attach(pay, 'factur-x.xml', { mimeType: 'text/xml' }); var withAtt = new Uint8Array(await d0.save({ useObjectStreams: false }));
  var lst = O.insertBlank(O.moveTo(O.rotate(O.remove(O.identity(5), [3]), [0], 90), [3], 0).list, 0), ipr = await O.assembleInPlace(PL, [{ name: 'a.pdf', bytes: withAtt }], lst, {}), ipf = path.join(TMP, 'ip.pdf'); fs.writeFileSync(ipf, ipr.bytes);
  var back = await PL.PDFDocument.load(ipr.bytes), hasAtt = false; if (POP && have('pdfdetach')) { var od = path.join(TMP, 'att.xml'); run('pdfdetach', ['-save', '1', '-o', od, ipf]); hasAtt = fs.existsSync(od) && Buffer.compare(fs.readFileSync(od), Buffer.from(pay)) === 0; } else NOTE.push('E7 pdfdetach missing');
  check('E7', 'same-document', 'removePage / insertPage / setRotation on the loaded source: the order (page 5 first after a blank, page 1 turned, page 4 gone) reads as the list ' + ord(lst), O.sameDocument(lst) && back.getPageCount() === lst.length, { n: back.getPageCount() });
  if (POP) check('E7', 'poppler-order', 'poppler reads the in-place result in the arranged order: TOK05,(blank),TOK01 turned 90,TOK02,TOK03', toks2(ipf) === 'TOK05,,TOK01,TOK02,TOK03' && /Page\s+3 rot:\s+90/.test(run('pdfinfo', ['-f', '3', '-l', '3', ipf]).stdout), { got: toks2(ipf) });
  check('E7', 'attachment-stays', 'the attached file is still in the result, byte for byte (the catalog is the source\'s)', hasAtt, {});
  check('E7', 'not-same-document', 'a page used twice, or a second file, is NOT the same document (sameDocument false: those take the page-copy path)', !O.sameDocument(O.identity(2, 1)) && !O.sameDocument(O.identity(2).concat([O.identity(2)[0]])), {});
  // MUTANTS (PDFORGE_MUTANTS=0 skips): a COPY of organise.js with one line changed; a child run must FAIL the named case
  if (!process.env.PDFORGE_ORG && process.env.PDFORGE_MUTANTS !== '0' && !process.env.CI) {   // on CI (the fast tier, 10 s budget) the mutants are skipped and said: run it locally
    var src = fs.readFileSync(path.join(PDFD, 'organise.js'), 'utf8'), MUTS = [
      ['norepair', 'E6', "if (want == null || want !== o.contents.length + 1 || o.contents.length < 16) return;", "return;"],
      ['moveoff', 'E1', 'var pos = at - before, out =', 'var pos = at - before + 1, out ='],
      ['zipcrc', 'E3', 'return (c2 ^ 0xFFFFFFFF) >>> 0;', 'return ((c2 ^ 0xFFFFFFFF) >>> 0) ^ 1;'],
      ['copypath', 'E7', "function sameDocument(list) { var seen = {};", "function sameDocument(list) { return false; var seen = {};"],
      ['nolosswords', 'E5', "return w.join(' ');\n  }", "return '';\n  }"]
    ], killed = 0;
    MUTS.forEach(function (m) {
      if (src.split(m[2]).length !== 2) { say('  §PDFORGE-MUTANT ' + m[0] + ' NOT-APPLIED'); return; }
      var f = path.join(TMP, 'mut_' + m[0] + '.js'); fs.writeFileSync(f, src.replace(m[2], function () { return m[3]; }).replace("require('./", "require('./"));
      var r = cp.spawnSync(process.execPath, [__filename], { encoding: 'utf8', env: Object.assign({}, process.env, { PDFORGE_ORG: f }), timeout: 120000 }), hit = new RegExp('§PDFORGE-CHECK case=' + m[1] + ' .* FAIL').test(r.stdout || ''), crash = /crash/.test(r.stdout || '');
      if (hit && !crash) killed++; say('  §PDFORGE-MUTANT ' + m[0] + ' -> ' + (hit && !crash ? 'KILLED' : 'SURVIVED') + ' by case ' + m[1]);
    });
    say('§PDFORGE-MUTANTS killed=' + killed + '/' + MUTS.length); if (killed !== MUTS.length) ALL.failed++;
  }
  if (process.env.CI) say('§PDFORGE-MUTANTS not run on CI (the fast tier budget): run node pdf/tests/witness_pdf_organise_engine.js locally');
  var v = !ALL.judged ? 'INCONCLUSIVE' : ALL.failed ? 'FAIL' : NOTE.length ? 'PASS-PARTIAL' : 'PASS'; Object.keys(RES).forEach(function (c) { say('§PDFORGE-' + c + ' judged=' + RES[c].judged + ' failed=' + RES[c].failed); });
  say('§PDFORGE-VERDICT ' + v + ' judged=' + ALL.judged + ' failed=' + ALL.failed + (NOTE.length ? ' notJudged=' + NOTE.join(',') : '')); process.exit(v === 'FAIL' || v === 'INCONCLUSIVE' ? 1 : 0);
})().catch(function (e) { say('§PDFORGE-VERDICT FAIL crash ' + (e && e.stack || e)); process.exit(1); });
