#!/usr/bin/env node
// ⚠ DO NOT REMOVE - W-FORM-FILL (bim-compiler prompts/PDF_EDITING_BASICS.md E4: fill in form fields). READ THE LOG after every run; the exit code is not evidence.
// THE ISSUE THIS PROVES OR DISPROVES: nothing in pdf/ knew an AcroForm (E4.1). Does a value typed into each kind of field (text, check box, radio, combo, list) through the REAL page end up in the file as /V (+ /AS) AND as an
//   appearance poppler and ghostscript draw (not /NeedAppearances), read back by independent readers, with every other object byte-identical, an unfilled field still unfilled byte for byte, undo restoring the earlier file
//   EXACTLY, the history inside the file, and every locked / unfillable form refused in words with the file unchanged?
// Cases (each names its issue; verdict line `§FF-<case> verdict=PASS|FAIL|INCONCLUSIVE judged=N failed=M`, then `§FF-VERDICT`):
//   FF0 CORE         PdfWrite.kit (with loadFont) exists, PdfForms.list reads a made form                                                   -> "the one writer has no way to replace a field's objects"
//   FF1 DETECT       kinds / names / pages / rects = pdf.js getAnnotations = pdfminer; locks carry a reason; a turned page   -> "fields not found / controls misaligned"
//   FF2 ROUND TRIP   one value per kind (also on an object-stream file): pdfminer, pdf.js, pdf-lib read back /V /AS; poppler + ghostscript show it (text, pixels) -> "value written but not shown"
//   FF3 NOTHING MOVED object by object: only the filled fields' dictionaries + new appearance objects differ; raster outside the rects 0 pixels  -> "a fill disturbs the rest of the file"
//   FF4 UNFILLED     an unfilled field's dictionary and appearance bytes equal the original's; [] / same value = the input bytes     -> "an unfilled field changes"
//   FF5 FONTS        é written and read; ж / Thai refused naming the character and the font; MaxLen; multiline wraps; comb puts one char per cell; password; an embedded subset font -> "a missing glyph garbles / is swapped"
//   FF6 REFUSALS     read-only / signature / button locked; signed, XFA, encrypted, no-form refused whole; bad values named; all-or-nothing -> "a locked / unfillable form is silently edited"
//   FF7 HISTORY      a fill adds one `_door_form` entry (name, value as a string), the chain verifies, the file carries it           -> "the fill is not recorded / recorded wrongly"
//   FF8 PAGE         real page: one control per widget at the engine's rect; real typing/clicks; one undo step each; Download read by 3 readers; undo = original sha256, redo = filled sha256; locked says why
//   FF9 ANY PAGE     a field on page 2 filled through the page; undo from page 1's view goes back to page 2                         -> "forms only work on page 1"
// Independent readers: pdfminer.six (python3, cwd an empty folder), pdf.js (getAnnotations), pdf-lib (its own parser), poppler (pdftotext, pdftoppm), ghostscript (txtwrite, pgmraw), this file's own object scan.
// Command: node pdf/tests/witness_form_fill.js   (FF_MUTANTS=1 adds the mutant sweep: each mutant must turn its named case FAIL; a crash is not a kill)   INCONCLUSIVE when puppeteer / poppler / ghostscript are missing.
'use strict';
var fs = require('fs'), path = require('path'), http = require('http'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
if (!global.crypto || !global.crypto.subtle) global.crypto = crypto.webcrypto;
var ROOT = path.join(__dirname, '..', '..'), PDFD = path.join(ROOT, 'pdf'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'ff_')), EMPTY = fs.mkdtempSync(path.join(os.tmpdir(), 'ff_empty_'));
var puppeteer = null; try { puppeteer = require('puppeteer'); } catch (e) { try { puppeteer = require(path.join(process.env.HOME, 'bim-compiler', 'node_modules', 'puppeteer')); } catch (e2) { /* said below */ } }
var pdfjs = require(path.join(ROOT, 'modeller/lib/pdfjs/pdf.min.js')); pdfjs.GlobalWorkerOptions.workerSrc = path.join(ROOT, 'modeller/lib/pdfjs/pdf.worker.min.js');
var PL = require(path.join(PDFD, 'lib/pdf-lib/pdf-lib.min.js'));
var MUTANT = process.env.FF_MUTANT || '';
var MUTANTS = {
  'no-appearance': { kills: 'FF2', file: 'pdf/forms.js', edits: [['for (var wi = 0; wi < rec.widgets.length; wi++) { var w = rec.widgets[wi];', 'for (var wi = 0; wi < 0; wi++) { var w = rec.widgets[wi];'], ["if (!r || !sameValue(r, c.after === undefined ? '' : c.after)) throw", 'if (false) throw']] },
  'checkbox-as-not-set': { kills: 'FF2', file: 'pdf/forms.js', edits: [["rec.widgets.forEach(function (x) { dictOf(x.ref, F.obj(x.ref)).val.dict.AS = { name: v ? x.on : 'Off' }; });", ''], ["if (!r || !sameValue(r, c.after === undefined ? '' : c.after)) throw", 'if (false) throw']] },
  'radio-siblings-stay-on': { kills: 'FF2', file: 'pdf/forms.js', edits: [["AS = { name: x.on === v ? v : 'Off' }", "AS = { name: x.on === v ? v : (x.d.AS && x.d.AS.name) || 'Off' }"], ["if (!r || !sameValue(r, c.after === undefined ? '' : c.after)) throw", 'if (false) throw']] },
  'glyph-garbled': { kills: 'FF5', file: 'pdf/forms.js', edits: [["if (fu.f.code[ch] == null || !(gw(fu, ch) > 0 || ch === ' ')) {", 'if (false) {'], ['/*MUT-GARBLE*/', "if (c == null) c = fu.f.code['?'] || 63;"]] },
  'readonly-not-locked': { kills: 'FF6', file: 'pdf/forms.js', edits: [['else if (ff & FF.RO) lock(', 'else if (false && ff & FF.RO) lock(']] },
  'signed-not-refused': { kills: 'FF6', file: 'pdf/forms.js', edits: [["if (seenSig) throw fail('signed'", "if (false && seenSig) throw fail('signed'"]] },
  'xfa-not-refused': { kills: 'FF6', file: 'pdf/forms.js', edits: [["if (af.dict.XFA != null) throw fail('xfa'", "if (false && af.dict.XFA != null) throw fail('xfa'"]] },
  'unknown-option-unchecked': { kills: 'FF6', file: 'pdf/forms.js', edits: [["if (badOpt !== undefined && !(isCombo && rec.flags & FF.EDIT)) {", 'if (false) {']] },
  'appearance-in-place': { kills: 'FF3', file: 'pdf/forms.js', edits: [['var an = size++, ap = textAP(M, rec, w, rec.font, da, v, an);', 'var an = (F.res(w.d.AP) && F.res(w.d.AP).dict && F.res(w.d.AP).dict.N && F.res(w.d.AP).dict.N.ref) || size++, ap = textAP(M, rec, w, rec.font, da, v, an);']] },
  'comb-ignored': { kills: 'FF5', file: 'pdf/forms.js', edits: [["comb = rec.kind === 'text' && (rec.flags & FF.COMB) && rec.maxLen > 0", 'comb = false']] },
  'multiline-not-wrapped': { kills: 'FF5', file: 'pdf/forms.js', edits: [['var ls = wrap(fu, text, sz, avail)', "var ls = [text.replace(/\\n/g, ' ')]"]] },
  'rect-not-flipped': { kills: 'FF1', file: 'pdf/forms.js', edits: [[': [x - x0, y1 - y]; };', ': [x - x0, y - y0]; };']] },
  'history-not-recorded': { kills: 'FF7', file: 'pdf/pdf_history.js', edits: [['/*MUT-NOFORMREC*/', 'changes = [];']] },
  'undo-does-not-restore': { kills: 'FF8', file: 'pdf/index.html', edits: [["r = await swapTo(dir === 'undo' ? u.before : u.after, u.page);", 'r = await swapTo(u.after, u.page);']] }
};
var ENGINE_CASES = ['FF0', 'FF1', 'FF2', 'FF3', 'FF4', 'FF5', 'FF6', 'FF7'], PAGE_CASES = ['FF8', 'FF9'], ORDER = ENGINE_CASES.concat(PAGE_CASES);
function mutOf(n) { return n && MUTANTS[n] || null; }
function mutated(file, text) { var m = mutOf(MUTANT); if (!m || m.file !== file) return text; m.edits.forEach(function (e) { if (text.indexOf(e[0]) < 0) say('§FF-MUTANT-BROKEN marker not found: ' + e[0].slice(0, 80)); text = text.replace(e[0], function () { return e[1]; }); }); return text; }
function loadNode() {   // a mutant of a node-side file is written beside copies of its siblings in a temp folder and required from there (the tree is never touched)
  var m = mutOf(MUTANT), dir = PDFD;
  if (m && /^pdf\/(forms|pdf_history)\.js$/.test(m.file)) { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ff_mut_')); ['pdf_write.js', 'report_reader.js', 'forms.js', 'pdf_history.js', 'pdf_open.js'].forEach(function (f) { var t = fs.readFileSync(path.join(PDFD, f), 'utf8'); fs.writeFileSync(path.join(dir, f), mutated('pdf/' + f, t)); }); }
  return { PW: require(path.join(dir, 'pdf_write.js')), PF: require(path.join(dir, 'forms.js')), PH: require(path.join(dir, 'pdf_history.js')), PO: require(path.join(dir, 'pdf_open.js')), RR: require(path.join(dir, 'report_reader.js')) };
}
var SAY = function (s) { process.stdout.write(s + '\n'); }; function say(s) { SAY(s); }
var NODE = loadNode(), PW = NODE.PW, PF = NODE.PF, PH = NODE.PH, PO = NODE.PO, RR = NODE.RR, SH = require(path.join(ROOT, 'erp/sheet_history.js')), FX = require('./forms_fixture.js');
var CAP = []; console.log = function (s) { CAP.push(String(s)); };   // the shipped § lines of the node modules are kept in CAP (and counted at the end), not mixed into the verdict lines
var CASES = {}, J = JSON.stringify, sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
function check(cs, key, rule, ok, info) { var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0, inc: null }; c.judged++; if (!ok) c.failed++; say('  §FF-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok || info === undefined ? '' : ' got=' + J(info).slice(0, 400))); }
function inconclusive(cs, why) { var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0, inc: null }; c.inc = why; say('  §FF-INCONCLUSIVE case=' + cs + ' why="' + why + '"'); }
function verdict(cs) { var c = CASES[cs] || { judged: 0, failed: 0, inc: null }, v = c.failed ? 'FAIL' : !c.judged || c.inc ? 'INCONCLUSIVE' : 'PASS'; say('§FF-' + cs + ' verdict=' + v + (c.inc ? ' why="' + c.inc + '"' : '') + ' judged=' + c.judged + ' failed=' + c.failed); return v; }
async function guard(cs, fn) { try { await fn(); } catch (e) { check(cs, 'crash', 'the case runs', false, String(e && e.stack || e).slice(0, 500)); } }
function sha(b) { return crypto.createHash('sha256').update(Buffer.from(b.buffer, b.byteOffset, b.length)).digest('hex'); }
function same(a, b) { return !!a && !!b && a.length === b.length && Buffer.from(a.buffer, a.byteOffset, a.length).equals(Buffer.from(b.buffer, b.byteOffset, b.length)); }
var seq = 0; function tmpFile(bytes) { var f = path.join(TMP, 'f' + (++seq) + '.pdf'); fs.writeFileSync(f, bytes); return f; }
var HAVE = { poppler: cp.spawnSync('pdftotext', ['-v']).status !== null, gs: cp.spawnSync('gs', ['--version']).status === 0, miner: cp.spawnSync('python3', ['-c', 'import pdfminer'], { cwd: EMPTY }).status === 0 };

// ── independent readers ──
function toks(t) { return String(t).split(/\s+/).filter(Boolean); }
function popplerText(f, p) { var o = cp.spawnSync('pdftotext', ['-raw', '-f', String(p || 1), '-l', String(p || 1), f, '-'], { encoding: 'utf8', maxBuffer: 1 << 26 }); return o.stdout || ''; }
function gsText(f, p) { var o = cp.spawnSync('gs', ['-q', '-dNOPAUSE', '-dBATCH', '-sDEVICE=txtwrite', '-dFirstPage=' + (p || 1), '-dLastPage=' + (p || 1), '-sOutputFile=-', f], { encoding: 'utf8', maxBuffer: 1 << 26 }); return o.stdout || ''; }
function popplerWords(f, p) { var o = cp.spawnSync('pdftotext', ['-bbox', '-f', String(p || 1), '-l', String(p || 1), f, '-'], { encoding: 'utf8', maxBuffer: 1 << 26 }), out = [], re = /<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)<\/word>/g, m; while ((m = re.exec(o.stdout || ''))) out.push({ x0: +m[1], y0: +m[2], x1: +m[3], y1: +m[4], s: m[5].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"') }); return out; }
var MINER = 'import sys, json\nfrom pdfminer.pdfparser import PDFParser\nfrom pdfminer.pdfdocument import PDFDocument\nfrom pdfminer.pdftypes import resolve1\nfrom pdfminer.psparser import PSLiteral\nfrom pdfminer.utils import decode_text\n' +
  'def val(x):\n x = resolve1(x)\n if isinstance(x, PSLiteral): return "/" + str(x.name)\n if isinstance(x, bytes): return decode_text(x)\n if isinstance(x, list): return [val(i) for i in x]\n if x is None or isinstance(x, (int, float, str, bool)): return x\n return "?"\n' +
  'out = {}\ndef walk(f, prefix):\n f = resolve1(f)\n t = f.get("T")\n name = (prefix + "." if prefix else "") + decode_text(resolve1(t)) if t is not None else prefix\n kids = resolve1(f.get("Kids"))\n if kids and any("T" in resolve1(k) for k in kids):\n  for k in kids: walk(k, name)\n  return\n' +
  ' ws = kids if kids else [f]\n out[name] = {"V": val(f.get("V")) if "V" in f else None, "AS": [val(resolve1(w).get("AS")) if "AS" in resolve1(w) else None for w in ws], "FT": val(f.get("FT")) if "FT" in f else None}\n' +
  'doc = PDFDocument(PDFParser(open(sys.argv[1], "rb")))\nfor f in resolve1(doc.catalog["AcroForm"])["Fields"]: walk(f, "")\nprint(json.dumps(out))';
function minerForm(f) { var o = cp.spawnSync('python3', ['-c', MINER, f], { encoding: 'utf8', maxBuffer: 1 << 26, cwd: EMPTY }); try { return JSON.parse(o.stdout); } catch (e) { return { __error: (o.stderr || '').slice(-300) }; } }
async function pdfjsWidgets(bytes) {   // every widget as pdf.js reads it, its rect already in the page's view (y down), by pdf.js's own viewport
  var d = await pdfjs.getDocument({ data: new Uint8Array(bytes), verbosity: 0 }).promise, out = [];
  for (var p = 1; p <= d.numPages; p++) { var pg = await d.getPage(p), vp = pg.getViewport({ scale: 1 }), an = await pg.getAnnotations(); an.filter(function (a) { return a.subtype === 'Widget'; }).forEach(function (a) { var r = vp.convertToViewportRectangle(a.rect); out.push({ page: p, name: a.fieldName, type: a.fieldType, value: a.fieldValue, checkBox: !!a.checkBox, radioButton: !!a.radioButton, buttonValue: a.buttonValue, exportValue: a.exportValue, readOnly: !!a.readOnly, multi: !!a.multiSelect, rect: [Math.min(r[0], r[2]), Math.min(r[1], r[3]), Math.max(r[0], r[2]), Math.max(r[1], r[3])] }); }); }
  await d.destroy(); return out;
}
async function libForm(bytes) {   // pdf-lib's own parser: what its form API reads
  var d = await PL.PDFDocument.load(bytes), f = d.getForm(), out = {};
  f.getFields().forEach(function (x) { var n = x.getName(); out[n] = x instanceof PL.PDFTextField ? x.getText() || '' : x instanceof PL.PDFCheckBox ? x.isChecked() : x instanceof PL.PDFRadioGroup ? x.getSelected() || '' : x instanceof PL.PDFDropdown || x instanceof PL.PDFOptionList ? x.getSelected() : '(other)'; });
  return out;
}
function objScan(bytes) { var s = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.length).toString('latin1'), re = /(?:^|[\r\n])(\d+) (\d+) obj\b([\s\S]*?)\bendobj/g, m, out = {}; while ((m = re.exec(s))) out[m[1]] = m[3]; return out; }
function pgm(f) { var b = fs.readFileSync(f), m = /^P5\s+(?:#[^\n]*\n\s*)?(\d+)\s+(\d+)\s+255\s/.exec(b.toString('latin1', 0, 80)); return { w: +m[1], h: +m[2], px: b.subarray(m[0].length) }; }
function raster(f, p, tool, dpi) {
  dpi = dpi || 100; var base = path.join(TMP, 'r' + (++seq));
  if (tool === 'gs') { var out = base + '.pgm'; cp.spawnSync('gs', ['-q', '-dNOPAUSE', '-dBATCH', '-sDEVICE=pgmraw', '-r' + dpi, '-dFirstPage=' + p, '-dLastPage=' + p, '-sOutputFile=' + out, f]); return pgm(out); }
  cp.spawnSync('pdftoppm', ['-gray', '-r', String(dpi), '-f', String(p), '-l', String(p), f, base]); var fn = fs.readdirSync(TMP).filter(function (x) { return x.indexOf(path.basename(base) + '-') === 0; })[0]; return pgm(path.join(TMP, fn));
}
function pixDiff(a, b, rects, dpi) {   // pixels that differ inside the rects (page points, y down) and outside them
  var k = (dpi || 100) / 72, pad = 3, inside = 0, outside = 0; if (a.w !== b.w || a.h !== b.h) return { inside: -1, outside: -1, size: [a.w, a.h, b.w, b.h] };
  var inR = function (x, y) { for (var i = 0; i < rects.length; i++) { var r = rects[i]; if (x >= r[0] * k - pad && x <= r[2] * k + pad && y >= r[1] * k - pad && y <= r[3] * k + pad) return true; } return false; };
  for (var y = 0; y < a.h; y++) for (var x = 0; x < a.w; x++) if (a.px[y * a.w + x] !== b.px[y * b.w + x]) { if (inR(x, y)) inside++; else outside++; }
  return { inside: inside, outside: outside };
}
function inkClusters(r, rect, dpi, gap) {   // the dark runs along x inside a field's rect (its border inset by 3 pt): [centre in points]
  var k = dpi / 72, x0 = Math.round((rect[0] + 3) * k), x1 = Math.round((rect[2] - 3) * k), y0 = Math.round((rect[1] + 3) * k), y1 = Math.round((rect[3] - 3) * k), cols = [];
  for (var x = x0; x < x1; x++) { var dark = false; for (var y = y0; y < y1 && !dark; y++) if (r.px[y * r.w + x] < 140) dark = true; cols.push(dark); }
  var out = [], s = -1, last = -1; cols.forEach(function (d, i) { if (d) { if (s < 0) s = i; else if (i - last > gap) { out.push([s, last]); s = i; } last = i; } }); if (s >= 0) out.push([s, last]);
  return out.map(function (c) { return (x0 + (c[0] + c[1]) / 2) / k; });
}
var rectOf = function (L, name, wi) { var f = L.fields.filter(function (x) { return x.name === name; })[0]; return f.widgets[wi || 0].rect; };
var byName = function (L) { var o = {}; L.fields.forEach(function (f) { o[f.name] = f; }); return o; };
var fillOk = async function (bytes, fills) { var r = await PF.fill(bytes, fills); return r; };

// ── the engine half ──
async function engineHalf(F) {
  var base = F.base, L = await PF.list(base), N = byName(L), f0 = tmpFile(base), filled = null, W = null;
  var fills = [{ name: 'name', value: 'Ada Lovelace' }, { name: 'agree', value: true }, { name: 'size', value: 'large' }, { name: 'country', value: 'Norway' }, { name: 'extras', value: ['alpha', 'charlie'] }, { name: 'city', value: 'Kuala Lumpur' }];
  // FF0
  await guard('FF0', async function () {
    check('FF0', 'core', 'PdfWrite.kit (the engine\'s own pieces, E3a) exports the file reader/writer primitives forms.js needs, loadFont included (PdfFile, ser, loadFont, stdFont, ...)', !!PW.kit && typeof PW.kit.PdfFile === 'function' && typeof PW.kit.loadFont === 'function' && typeof PW.kit.ser === 'function' && typeof PW.kit.stdFont === 'function', Object.keys(PW.kit || {}));
    check('FF0', 'list', 'PdfForms.list reads the made form: ok, 12 fields (11 on page 1 and 1 on page 2)', L.ok && L.fields.length === 12, { ok: L.ok, n: L.fields.length, file: L.file });
  });
  // FF1
  await guard('FF1', async function () {
    var want = { name: 'text', zip: 'text', notes: 'text', secret: 'text', agree: 'checkbox', size: 'radio', country: 'choice', extras: 'choice', ref: 'text', sig1: 'signature', go: 'pushbutton', city: 'text' };
    check('FF1', 'names-kinds', 'the 12 fields have the names and kinds the fixture was made with', J(L.fields.map(function (f) { return [f.name, f.kind]; }).sort()) === J(Object.keys(want).map(function (k) { return [k, want[k]]; }).sort()), L.fields.map(function (f) { return f.name + ':' + f.kind; }));
    check('FF1', 'pages', 'city is on page 2, every other field on page 1', L.fields.every(function (f) { return f.page === (f.name === 'city' ? 2 : 1); }), L.fields.map(function (f) { return f.name + ':' + f.page; }));
    check('FF1', 'locks', 'ref is locked "read-only", sig1 "signature", go "button", each with a reason; no other field is locked', N.ref.lock === 'read-only' && N.sig1.lock === 'signature' && N.go.lock === 'button' && L.fields.every(function (f) { return f.lock ? !!f.why : !f.lock || ['ref', 'sig1', 'go'].indexOf(f.name) >= 0; }) && L.fields.filter(function (f) { return f.lock; }).length === 3, L.fields.filter(function (f) { return f.lock; }).map(function (f) { return f.name + ':' + f.lock; }));
    check('FF1', 'radio-labels', 'the radio group offers its two choices by their /Opt names (small, large) over the states the file calls them', J(N.size.labels) === J(['small', 'large']) && N.size.states.length === 2, [N.size.labels, N.size.states]);
    var jw = await pdfjsWidgets(base), mine = []; L.fields.forEach(function (f) { f.widgets.forEach(function (w) { mine.push({ name: f.name, kind: f.kind, rect: w.rect, page: w.page }); }); });
    check('FF1', 'pdfjs-count', 'pdf.js finds the same number of widgets (' + mine.length + ')', jw.length === mine.length && mine.length === 13, [jw.length, mine.length]);
    var tmap = { text: 'Tx', checkbox: 'Btn', radio: 'Btn', choice: 'Ch', signature: 'Sig', pushbutton: 'Btn' }, worst = 0, bad = [];
    mine.forEach(function (m) {
      var j = jw.filter(function (x) { return x.name === m.name && x.page === m.page && Math.abs(x.rect[0] - m.rect[0]) < 0.6 && Math.abs(x.rect[1] - m.rect[1]) < 0.6; })[0];
      if (!j) { bad.push(m.name + ': no pdf.js widget at ' + J(m.rect)); return; } worst = Math.max(worst, Math.abs(j.rect[2] - m.rect[2]), Math.abs(j.rect[3] - m.rect[3]), Math.abs(j.rect[0] - m.rect[0]), Math.abs(j.rect[1] - m.rect[1]));
      if (j.type !== tmap[m.kind]) bad.push(m.name + ': pdf.js type ' + j.type + ' for ' + m.kind); if ((m.kind === 'checkbox') !== j.checkBox || (m.kind === 'radio') !== j.radioButton) bad.push(m.name + ': check/radio flags');
    });
    check('FF1', 'pdfjs-rects', 'every widget\'s rect = pdf.js\'s own viewport rect within 0.6 pt (worst ' + worst.toFixed(3) + ' pt), and its type / check / radio reading agrees', !bad.length && worst < 0.6, bad.slice(0, 5));
    if (HAVE.miner) { var mf = minerForm(f0); check('FF1', 'pdfminer-names', 'pdfminer walks the same 12 full field names', J(Object.keys(mf).sort()) === J(Object.keys(want).sort()), mf.__error || Object.keys(mf)); } else say('  §FF-NOTE pdfminer is not installed: pdf.js, pdf-lib judged');
    // a turned page: the widget of page 2 after /Rotate 90
    var T = await FX.base({ turned2: true }), LT = await PF.list(T), jt = await pdfjsWidgets(T), ct = LT.fields.filter(function (f) { return f.name === 'city'; })[0].widgets[0], jc = jt.filter(function (x) { return x.name === 'city'; })[0];
    check('FF1', 'turned-page', 'page 2 turned 90 degrees: the city widget rect equals pdf.js\'s within 0.6 pt (the page is rotated, the rect follows)', !!jc && [0, 1, 2, 3].every(function (i) { return Math.abs(jc.rect[i] - ct.rect[i]) < 0.6; }) && jc.rect[2] - jc.rect[0] < jc.rect[3] - jc.rect[1] /* turned: the 181 x 23 box stands up */, { mine: ct.rect, pdfjs: jc && jc.rect });
    var O = await FX.base({ objStm: true }), LO = await PF.list(O);
    check('FF1', 'object-streams', 'a file whose objects live in object streams (pdf-lib useObjectStreams) is read: the same 12 fields', LO.ok && LO.fields.length === 12, { ok: LO.ok, n: LO.fields.length, file: LO.file });
  });
  // FF2
  await guard('FF2', async function () {
    if (!HAVE.poppler || !HAVE.gs) return inconclusive('FF2', 'poppler or ghostscript missing: no independent renderer');
    W = await fillOk(base, fills); check('FF2', 'fill-ok', 'ONE fill call with a text, a check box, a radio, a combo, a multi-select list and a page-2 text succeeds (6 changes)', W.ok && W.changes.length === 6, { ok: W.ok, refused: W.refused });
    if (!W.ok) return; filled = W.bytes; var f1 = tmpFile(filled), on = N.agree.widgets[0].on, st = N.size.states;
    if (HAVE.miner) { var m = minerForm(f1); check('FF2', 'pdfminer', 'pdfminer reads /V and /AS back: name, city, country, extras; agree on (' + on + ' / AS ' + on + '); size = ' + st[1] + ' with AS [Off, ' + st[1] + ']', m.name.V === 'Ada Lovelace' && m.city.V === 'Kuala Lumpur' && m.country.V === 'Norway' && J(m.extras.V) === J(['alpha', 'charlie']) && m.agree.V === '/' + on && m.agree.AS[0] === '/' + on && m.size.V === '/' + st[1] && J(m.size.AS) === J(['/Off', '/' + st[1]]), m); }
    var jw = await pdfjsWidgets(filled), jv = function (n, i) { return jw.filter(function (x) { return x.name === n; })[i || 0]; };
    check('FF2', 'pdfjs', 'pdf.js reads the same values (fieldValue): name, city, country, extras, agree, size', jv('name').value === 'Ada Lovelace' && jv('city').value === 'Kuala Lumpur' && J(jv('country').value) === J(['Norway']) && J(jv('extras').value) === J(['alpha', 'charlie']) && jv('agree').value === on && jv('size').value === st[1], jw.filter(function (x) { return fills.some(function (f) { return f.name === x.name; }); }).map(function (x) { return [x.name, x.value]; }));
    var lib = await libForm(filled); check('FF2', 'pdf-lib', 'pdf-lib\'s own parser reads them back: getText, isChecked, getSelected', lib.name === 'Ada Lovelace' && lib.city === 'Kuala Lumpur' && lib.agree === true && lib.size === 'large' && J(lib.country) === J(['Norway']) && J(lib.extras) === J(['alpha', 'charlie']), lib);
    var p1 = toks(popplerText(f1, 1)), g1 = toks(gsText(f1, 1)), p2 = toks(popplerText(f1, 2)), g2 = toks(gsText(f1, 2)), q1 = toks(popplerText(f0, 1));
    ['Ada', 'Lovelace', 'Norway'].forEach(function (w) { check('FF2', 'text-' + w, 'poppler AND ghostscript show "' + w + '" on page 1 (the appearance stream, not NeedAppearances); the unfilled file does not', p1.indexOf(w) >= 0 && g1.indexOf(w) >= 0 && q1.indexOf(w) < 0, { poppler: p1.indexOf(w) >= 0, gs: g1.indexOf(w) >= 0, before: q1.indexOf(w) >= 0 }); });
    check('FF2', 'text-page2', 'poppler AND ghostscript show "Kuala Lumpur" on page 2', p2.indexOf('Kuala') >= 0 && p2.indexOf('Lumpur') >= 0 && g2.indexOf('Kuala') >= 0 && g2.indexOf('Lumpur') >= 0, [p2.slice(0, 8), g2.slice(0, 8)]);
    // pixels: the check box, the radio and the list differ inside their rects, in both renderers
    var rects = ['agree', 'size', 'extras', 'name', 'country'].map(function (n) { return rectOf(L, n); }).concat([rectOf(L, 'size', 1)]);
    ['poppler', 'gs'].forEach(function (tool) {
      var a = raster(f0, 1, tool), b = raster(f1, 1, tool);
      [['agree', rectOf(L, 'agree')], ['size small', rectOf(L, 'size', 0)], ['size large', rectOf(L, 'size', 1)], ['extras', rectOf(L, 'extras')]].forEach(function (rr) { var d = pixDiff(a, b, [rr[1]]); var ins = rr[0] === 'size small' ? 0 : 1; check('FF2', 'pixels-' + tool + '-' + rr[0].replace(' ', '-'), tool + ': the ' + rr[0] + ' widget ' + (ins ? 'differs from the unfilled render (> 0 pixels inside its rect)' : 'is not drawn on') + ' - the state is DRAWN, not only in /V', ins ? d.inside > 0 : d.inside === 0, d); });
    });
    // a second fill on the filled file: radio small -> large -> small: exactly one on (siblings go Off)
    var W2 = await fillOk(filled, [{ name: 'size', value: 'small' }]); check('FF2', 'radio-switch', 'switching the radio from large to small: ok', W2.ok && W2.changes.length === 1, W2.refused);
    if (W2.ok && HAVE.miner) { var m2 = minerForm(tmpFile(W2.bytes)); check('FF2', 'radio-one-on', 'after the switch pdfminer finds exactly ONE widget on: size = ' + st[0] + ' with AS [' + st[0] + ', Off]', m2.size.V === '/' + st[0] && J(m2.size.AS) === J(['/' + st[0], '/Off']), m2.size); }
    if (W2.ok) { var lib2 = await libForm(W2.bytes); check('FF2', 'radio-lib', 'pdf-lib agrees: small', lib2.size === 'small', lib2.size); }
    // unchecking, clearing a text and a list
    var W3 = await fillOk(filled, [{ name: 'agree', value: false }, { name: 'name', value: '' }, { name: 'extras', value: [] }]); var lib3 = W3.ok ? await libForm(W3.bytes) : null;
    check('FF2', 'clear', 'unchecking, emptying a text and clearing the list: pdf-lib reads false, "", [] and poppler no longer shows "Ada"', W3.ok && lib3.agree === false && lib3.name === '' && lib3.extras.length === 0 && toks(popplerText(tmpFile(W3.bytes), 1)).indexOf('Ada') < 0, W3.ok ? lib3 : W3.refused);
    // object streams: the same fill on a file whose objects sit in object streams
    var O = await FX.base({ objStm: true }), WO = await fillOk(O, fills);
    check('FF2', 'object-streams', 'the same six values on a file with object streams: ok; pdf-lib and poppler read them', WO.ok && (await libForm(WO.bytes)).name === 'Ada Lovelace' && toks(popplerText(tmpFile(WO.bytes), 1)).indexOf('Lovelace') >= 0, WO.refused);
    // an embedded composite font (PDFKit, Liberation subset): a name made of the page's own letters
    var K = F.kit, WK = await fillOk(K, [{ name: 'kname', value: 'Ada Hopper' }]), kt = WK.ok ? toks(popplerText(tmpFile(WK.bytes), 1)) : [];
    check('FF2', 'embedded-font', 'PDFKit form with an embedded Liberation subset (composite font): "Ada Hopper" written; poppler reads it and so does ghostscript', WK.ok && kt.indexOf('Hopper') >= 0 && toks(gsText(tmpFile(WK.bytes), 1)).indexOf('Hopper') >= 0, WK.refused);
  });
  // FF3
  await guard('FF3', async function () {
    if (!W || !W.ok) return inconclusive('FF3', 'FF2 made no filled file: nothing judged');
    var a = objScan(base), b = objScan(filled), touched = {}, f1 = tmpFile(filled);
    fills.forEach(function (fl) { var f = N[fl.name]; touched[f.obj] = 1; f.widgets.forEach(function (w) { touched[w.ref] = 1; }); });
    var changed = Object.keys(b).filter(function (n) { return n in a && a[n] !== b[n]; }), fresh = Object.keys(b).filter(function (n) { return !(n in a); }), gone = Object.keys(a).filter(function (n) { return !(n in b); }), stray = changed.filter(function (n) { return !touched[n]; });
    say('§FF-OBJECTS before=' + Object.keys(a).length + ' after=' + Object.keys(b).length + ' changed=' + changed.join(',') + ' new=' + fresh.join(',') + ' gone=' + gone.length + ' filledFieldObjects=' + Object.keys(touched).join(','));
    check('FF3', 'objects', 'only the filled fields\' dictionaries / widgets changed (changed = ' + changed.join(',') + '); no object is gone; nothing else differs byte for byte', changed.length > 0 && !stray.length && !gone.length, { stray: stray, gone: gone });
    check('FF3', 'new-appearances', 'the new objects are appearance streams (name, country, extras, city: 4 form XObjects) and nothing else', fresh.length === 4 && fresh.every(function (n) { return /\/Subtype\s*\/Form/.test(b[n]) && /\/BBox/.test(b[n]); }), fresh.map(function (n) { return n + ':' + b[n].slice(0, 60); }));
    var pages = Object.keys(a).filter(function (n) { return /\/Type\s*\/Page\b/.test(a[n]); }), conts = [];
    pages.forEach(function (n) { var m = /\/Contents\s*\[?\s*(\d+)\s+0\s+R/.exec(a[n]); if (m) conts.push(m[1]); }); check('FF3', 'contents', 'every page content stream (' + conts.length + ') is byte-identical', conts.length === 2 && conts.every(function (n) { return a[n] === b[n]; }), conts);
    var rects = fills.map(function (fl) { return N[fl.name].widgets.map(function (w) { return w.rect; }); }).reduce(function (x, y) { return x.concat(y); }, []);
    ['poppler', 'gs'].forEach(function (tool) { var d = pixDiff(raster(f0, 1, tool), raster(f1, 1, tool), rects); check('FF3', 'raster-' + tool, tool + ': page 1 differs from the original inside the filled fields\' rects (' + d.inside + ' px) and 0 pixels outside them', d.inside > 0 && d.outside === 0, d); });
    var d2 = pixDiff(raster(f0, 2, 'poppler'), raster(f1, 2, 'poppler'), [rectOf(L, 'city')]); check('FF3', 'raster-page2', 'poppler: page 2 differs inside the city rect only', d2.inside > 0 && d2.outside === 0, d2);
  });
  // FF4
  await guard('FF4', async function () {
    if (!W || !W.ok) return inconclusive('FF4', 'FF2 made no filled file: nothing judged');
    var a = objScan(base), b = objScan(filled), keep = ['zip', 'notes', 'secret', 'ref', 'sig1', 'go'], bad = [];
    keep.forEach(function (n) { var f = N[n], ids = [f.obj].concat(f.widgets.map(function (w) { return w.ref; })); (a[f.obj].match(/\/AP\s*<<\s*\/N\s+(\d+)\s+0\s+R/) || []).slice(1).forEach(function (r) { ids.push(r); }); ids.forEach(function (id) { if (a[id] === undefined || a[id] !== b[id]) bad.push(n + ' obj ' + id); }); });
    check('FF4', 'unfilled-bytes', 'the dictionary and appearance of zip, notes, secret, ref, sig1, go are byte-identical after the fill', !bad.length, bad);
    var e = await fillOk(base, []); check('FF4', 'empty-list', 'fill([]) refuses by name (no-fills) and returns the input bytes', !e.ok && e.refused[0].reason === 'no-fills' && same(e.bytes, base), e.refused);
    var s1 = await fillOk(base, [{ name: 'name', value: '' }, { name: 'agree', value: false }, { name: 'size', value: '' }, { name: 'extras', value: [] }]); check('FF4', 'same-empty', 'an empty value on empty fields writes nothing: ok, no changes, the input bytes exactly', s1.ok && s1.same && !s1.changes.length && same(s1.bytes, base), { ok: s1.ok, n: s1.changes.length, refused: s1.refused });
    var s2 = await fillOk(filled, [{ name: 'name', value: 'Ada Lovelace' }, { name: 'agree', value: true }]); check('FF4', 'same-value', 'the same values again: ok, no changes, the filled file\'s bytes exactly', s2.ok && s2.same && same(s2.bytes, filled), { ok: s2.ok, n: s2.changes.length, refused: s2.refused });
  });
  // FF5
  await guard('FF5', async function () {
    if (!HAVE.poppler) return inconclusive('FF5', 'poppler is missing');
    var e = await fillOk(base, [{ name: 'name', value: 'José Müller' }]), et = e.ok ? toks(popplerText(tmpFile(e.bytes), 1)) : [], lb = e.ok ? await libForm(e.bytes) : {};
    check('FF5', 'latin1', 'José Müller (WinAnsi letters the standard font has): written, poppler reads José and Müller, pdf-lib reads the value', e.ok && et.indexOf('José') >= 0 && et.indexOf('Müller') >= 0 && lb.name === 'José Müller', e.refused);
    if (HAVE.miner && e.ok) check('FF5', 'latin1-miner', 'pdfminer reads /V = "José Müller" (UTF-16 string)', minerForm(tmpFile(e.bytes)).name.V === 'José Müller', minerForm(tmpFile(e.bytes)).name);
    var z = await fillOk(base, [{ name: 'name', value: 'Ж Zhuk' }]);
    check('FF5', 'cyrillic-refused', 'Ж in a Helvetica field is REFUSED (glyph-missing); the message names the character, its code point and the font; the bytes are the input', !z.ok && z.refused[0].reason === 'glyph-missing' && /Ж/.test(z.refused[0].message) && /U\+0416/.test(z.refused[0].message) && /Helvetica/.test(z.refused[0].message) && same(z.bytes, base), z.refused);
    var th = await fillOk(base, [{ name: 'name', value: 'สวัสดี' }]); check('FF5', 'thai-refused', 'Thai is refused by name (shaping a form font cannot do); bytes unchanged', !th.ok && th.refused[0].reason === 'glyph-missing' && /Thai/.test(th.refused[0].message) && same(th.bytes, base), th.refused);
    var tl = await fillOk(base, [{ name: 'zip', value: '123456' }]); check('FF5', 'maxlen', 'six characters in a 5-character field: refused (too-long), the message says 5 and 6', !tl.ok && tl.refused[0].reason === 'too-long' && /5/.test(tl.refused[0].message) && /6/.test(tl.refused[0].message) && same(tl.bytes, base), tl.refused);
    var zc = await fillOk(base, [{ name: 'zip', value: '12345' }]);
    if (zc.ok) {
      var fz = tmpFile(zc.bytes), rz = rectOf(L, 'zip'), cl = inkClusters(raster(fz, 1, 'poppler', 200), rz, 200, 6), cw = (rz[2] - rz[0] - 2) / 5, cells = [0, 1, 2, 3, 4].map(function (i) { return rz[0] + 1 + i * cw + cw / 2; });
      check('FF5', 'comb', 'comb field: "12345" is drawn as FIVE separate glyphs, each centred in its cell within 2 pt (poppler raster, ink runs at ' + cl.map(function (x) { return x.toFixed(1); }).join(',') + ')', cl.length === 5 && cl.every(function (c, i) { return Math.abs(c - cells[i]) < 2; }), { clusters: cl, cells: cells });
      check('FF5', 'comb-ghostscript', 'ghostscript reads the digits 1 2 3 4 5', gsText(fz, 1).replace(/\s+/g, '').indexOf('12345') >= 0, gsText(fz, 1));
    } else check('FF5', 'comb', 'the comb value is written', false, zc.refused);
    var txt = 'alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu', ml = await fillOk(base, [{ name: 'notes', value: txt }]);
    if (ml.ok) { var rn = rectOf(L, 'notes'), wm = popplerWords(tmpFile(ml.bytes), 1).filter(function (w) { return w.x0 >= rn[0] - 1 && w.x1 <= rn[2] + 1 && w.y0 >= rn[1] - 1 && w.y1 <= rn[3] + 1; }), lines = {}; wm.forEach(function (w) { lines[Math.round(w.y0)] = 1; });
      check('FF5', 'multiline', 'multiline: poppler reads every one of the 12 words inside the box and they sit on 3 or more lines (it wrapped; the box is 160 pt wide)', J(wm.map(function (w) { return w.s; }).sort()) === J(txt.split(' ').sort()) && Object.keys(lines).length >= 3, { words: wm.length, lines: Object.keys(lines).length }); }
    else check('FF5', 'multiline', 'the multiline value is written', false, ml.refused);
    var pw = await fillOk(base, [{ name: 'secret', value: 'hunter2' }]);
    if (pw.ok) { var pt = popplerText(tmpFile(pw.bytes), 1), mv = HAVE.miner ? minerForm(tmpFile(pw.bytes)).secret.V : 'hunter2'; check('FF5', 'password', 'password field: /V holds the text, the appearance shows 7 asterisks and no "hunter2" (poppler)', mv === 'hunter2' && pt.indexOf('hunter2') < 0 && pt.indexOf('*******') >= 0, { v: mv, shows: pt.slice(0, 120) }); }
    else check('FF5', 'password', 'the password value is written', false, pw.refused);
    var K = F.kit, kx = await fillOk(K, [{ name: 'kname', value: 'Xavier' }]);
    check('FF5', 'subset-refused', 'embedded subset font (Liberation, only the letters the page printed): "Xavier" has glyphs the subset lacks -> REFUSED naming the first missing character and the font; bytes unchanged', !kx.ok && kx.refused[0].reason === 'glyph-missing' && /"X"/.test(kx.refused[0].message) && /Liberation/.test(kx.refused[0].message) && same(kx.bytes, K), kx.refused);
    var LK = await PF.list(K), rk = rectOf(LK, 'kauto'), long = 'Ada Lovelace Grace Hopper Ada Lovelace Grace Hopper', ka = await fillOk(K, [{ name: 'kauto', value: long }]), kw = ka.ok ? popplerWords(tmpFile(ka.bytes), 1).filter(function (w) { return w.y0 >= rk[1] - 1 && w.y1 <= rk[3] + 1; }) : [];
    check('FF5', 'auto-size', 'auto font size (0): a value that is ~300 pt wide at 12 pt is shrunk to fit the 200 pt box (poppler finds all 8 words inside the rect)', ka.ok && kw.length === 8 && kw.every(function (w) { return w.x0 >= rk[0] && w.x1 <= rk[2]; }), { ok: ka.ok, words: kw.length, rect: rk, last: kw.length && kw[kw.length - 1].x1, refused: ka.refused });
  });
  // FF6
  await guard('FF6', async function () {
    var refuseCase = async function (key, rule, bytes, fills, reason, msgRe) { var r = await fillOk(bytes, fills); check('FF6', key, rule, !r.ok && r.refused.length >= 1 && r.refused[0].reason === reason && (!msgRe || msgRe.test(r.refused[0].message)) && same(r.bytes, bytes) && !r.changes.length, r.refused); return r; };
    await refuseCase('read-only', 'a read-only field: a value is refused (read-only), the message says it is read only, the bytes are the input', base, [{ name: 'ref', value: 'x' }], 'read-only', /read only/);
    await refuseCase('signature-field', 'a signature field: refused (signature), the message says any edit breaks a digital signature', base, [{ name: 'sig1', value: 'x' }], 'signature', /any edit breaks a digital signature/);
    await refuseCase('button', 'a push button: refused (button)', base, [{ name: 'go', value: 'x' }], 'button', /nothing to fill/);
    var S = await FX.signed(base), LS = await PF.list(S); check('FF6', 'signed-list', 'a signed file: list says file.reason = signed and "any edit breaks a digital signature"; no fields are offered', !LS.ok && LS.file.reason === 'signed' && /any edit breaks a digital signature/.test(LS.file.message) && !LS.fields.length, LS.file);
    await refuseCase('signed-fill', 'a signed file: any fill is refused whole (signed), bytes unchanged', S, [{ name: 'name', value: 'x' }], 'signed', /digital signature/);
    await refuseCase('xfa', 'an XFA form: refused whole (xfa), in words', await FX.xfa(base), [{ name: 'name', value: 'x' }], 'xfa', /XFA/);
    var E = FX.encrypted(base); if (E) await refuseCase('encrypted', 'a really encrypted file (ghostscript, user + owner password): refused whole (encrypted)', E, [{ name: 'name', value: 'x' }], 'encrypted', /encrypted/); else inconclusive('FF6', 'ghostscript could not make an encrypted copy');
    await refuseCase('no-form', 'a PDF without an AcroForm: refused (no-form)', await FX.noform(), [{ name: 'name', value: 'x' }], 'no-form', /no form fields/);
    await refuseCase('radio-state', 'a radio choice the group does not have: refused (unknown-state), the message lists small, large', base, [{ name: 'size', value: 'medium' }], 'unknown-state', /small, large/);
    await refuseCase('combo-option', 'a combo value that is not one of its options: refused (unknown-option), the message lists them', base, [{ name: 'country', value: 'Atlantis' }], 'unknown-option', /Malaysia, Norway, Peru/);
    await refuseCase('wrong-type', 'text given to a check box: refused (bad-value)', base, [{ name: 'agree', value: 'yes' }], 'bad-value', /true or false/);
    await refuseCase('no-such-field', 'a field the form does not have: refused (no-such-field)', base, [{ name: 'nope', value: 'x' }], 'no-such-field', /nope/);
    await refuseCase('all-or-nothing', 'one good fill and one refused in the same call: NOTHING is written (the good one is not applied), bytes unchanged', base, [{ name: 'name', value: 'Fine' }, { name: 'ref', value: 'x' }], 'read-only', null);
    await refuseCase('oneline-newline', 'a line break in a one-line field: refused (bad-value)', base, [{ name: 'name', value: 'a\nb' }], 'bad-value', /one-line/);
  });
  // FF7
  await guard('FF7', async function () {
    var W7 = await fillOk(base, [{ name: 'zip', value: '00123' }]); check('FF7', 'fill', 'a leading-zero value "00123" is written', W7.ok, W7.refused); if (!W7.ok) return;
    var ch = W7.changes[0], hist = [], snap = null, lines = [];
    var e1 = await PH.formEntry(SH, hist, snap, [{ n: ch.n, name: ch.name, value: ch.after }], 'you'); check('FF7', 'entry', 'PdfHistory.formEntry makes ONE S9 entry for the fill (verdict ' + e1.verdict + ')', !!e1.entry && !!e1.line, e1.verdict); if (!e1.entry) return;
    hist.push(e1.entry); lines.push(e1.line); snap = e1.snapshot;
    var e2 = await PH.formEntry(SH, hist, snap, [{ n: ch.n, name: ch.name, value: '' }], 'you (undo)'); hist.push(e2.entry); lines.push(e2.line);
    var v = await SH.verify(lines); check('FF7', 'chain', 'the two entries (the fill and its undo) verify as a chain', v.ok && lines.length === 2, v);
    var ops = e1.entry.payload.ops.map(function (o) { return { sheet: o.sheet, cell: o.cell, after: o.after && o.after.v }; });
    check('FF7', 'cells', 'the entry holds A' + ch.n + ' = "zip" and B' + ch.n + ' = "00123" on the sheet _door_form, the value a STRING with its zeros (not 123)', ops.some(function (o) { return o.sheet === '_door_form' && o.cell === 'A' + ch.n && o.after === 'zip'; }) && ops.some(function (o) { return o.sheet === '_door_form' && o.cell === 'B' + ch.n && o.after === '00123'; }), ops);
    var asof = SH.asOf(hist, 1); check('FF7', 'asof', 'replaying the history to entry 1 gives B' + ch.n + ' = "00123"; to entry 2 (the undo) the value is gone', asof._door_form['B' + ch.n].v === '00123' && (!SH.asOf(hist, 2)._door_form['B' + ch.n] || SH.asOf(hist, 2)._door_form['B' + ch.n].v === ''), asof._door_form);
    var sv = await PH.save(PW, W7.bytes, lines), rd = await PO.open(pdfjs, sv.bytes), ck = await PH.check(SH, RR, rd.history || [], rd.items), vv = (rd.history || []).length ? await SH.verify(rd.history) : { ok: false };
    check('FF7', 'in-file', 'the PDF carries the history inside (embedded file): 2 entries read back by the page\'s opener, the kernel verifies the chain, and the history still matches the page (state ok: _door_ sheets are not judged against the print)', sv.ok && (rd.history || []).length === 2 && vv.ok && ck.state === 'ok', { n: (rd.history || []).length, v: vv, state: ck.state });
    var m = HAVE.miner ? minerForm(tmpFile(sv.bytes)) : null; if (m) check('FF7', 'in-file-value', 'the form value survives saving the history into the file (pdfminer: zip = "00123")', m.zip.V === '00123', m.zip);
  });
}

// ── the page half (headless Chromium on the real pdf/index.html) ──
function serve() {
  var MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.pdf': 'application/pdf', '.css': 'text/css', '.md': 'text/plain' }, mut = mutOf(MUTANT);
  var srv = http.createServer(function (q, s) {
    var u = decodeURIComponent(q.url.split('?')[0]), p = path.join(ROOT, u); if (p.indexOf(ROOT) !== 0) { s.writeHead(403); return s.end(); } if (/\/$/.test(p)) p += 'index.html';
    fs.readFile(p, function (e, b) {
      if (e) { s.writeHead(404); return s.end(); }
      if (mut && path.relative(ROOT, p) === mut.file) b = Buffer.from(mutated(mut.file, b.toString('utf8')), 'utf8');
      s.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); s.end(b);
    });
  });
  return new Promise(function (r) { srv.listen(0, '127.0.0.1', function () { r(srv); }); });
}
async function pageHalf(F) {
  if (!puppeteer) { PAGE_CASES.forEach(function (c) { inconclusive(c, 'puppeteer is not installed: the page was not driven'); }); return; }
  if (!HAVE.poppler || !HAVE.gs) { PAGE_CASES.forEach(function (c) { inconclusive(c, 'poppler or ghostscript missing'); }); return; }
  var srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port + '/pdf/index.html', original = F.base, L = await PF.list(original), N = byName(L);
  var br = await puppeteer.launch({ headless: 'new', userDataDir: path.join(TMP, 'profile'), args: ['--no-sandbox', '--disable-gpu'] });
  var pg = await br.newPage(), logs = [], errs = []; await pg.setViewport({ width: 1500, height: 950 });
  pg.on('console', function (m) { logs.push(m.text()); }); pg.on('pageerror', function (e) { errs.push(String(e).slice(0, 200)); });
  var cdp = await pg.target().createCDPSession(); await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: path.join(TMP, 'dl') }).catch(function () {});
  var waitLog = async function (re, from, ms) { for (var t = 0; t < (ms || 20000); t += 50) { var l = logs.slice(from).filter(function (x) { return re.test(x); })[0]; if (l) return l; await sleep(50); } return null; };
  var waitFor = async function (fn, ms, arg) { for (var t = 0; t < (ms || 8000); t += 50) { var v = await pg.evaluate(fn, arg).catch(function () { return null; }); if (v) return v; await sleep(50); } return null; };
  var open = async function (bytes) { var f = tmpFile(bytes), n = logs.length, r = await Promise.all([pg.waitForFileChooser(), pg.click('#b-open')]); await r[0].accept([f]); var l = await waitLog(/^§PDFED-OPEN ok=true/, n, 30000); await waitLog(/^§FORM-LAYER page=1/, n, 30000); await sleep(300); return l; };
  var bytesOf = async function (prop) { var s = await pg.evaluate(function (pp) { var u = window.PdfPage.state[pp]; if (!u) return null; var s = ''; for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }, prop); return s ? new Uint8Array(Buffer.from(s, 'base64')) : null; };
  var scrollTo = function (p) { return pg.evaluate(function (n) { document.querySelector('.pg[data-p="' + n + '"]').scrollIntoView({ block: 'start' }); }, p); };
  var ctl = function (name, extra) { return '.ff-layer .ff-c[data-field="' + name + '"]' + (extra || ''); };
  var controls = function () { return pg.evaluate(function () { return Array.prototype.map.call(document.querySelectorAll('.ff-layer .ff-c'), function (e) { var r = e.getBoundingClientRect(), pr = e.closest('.pg').getBoundingClientRect(); return { field: e.dataset.field, kind: e.dataset.kind, page: Number(e.dataset.page), w: Number(e.dataset.w), lock: e.dataset.lock || null, tag: e.tagName, state: e.dataset.state || null, x0: r.left - pr.left, y0: r.top - pr.top, x1: r.right - pr.left, y1: r.bottom - pr.top, pw: pr.width, ph: pr.height }; }); }); };
  var status = function () { return pg.$eval('#stat', function (e) { return e.textContent; }); };
  var state = function () { return pg.evaluate(function () { var S = window.PdfPage.state; return { undo: S.undo.length, redo: S.redo.length, busy: S.busy, layer: S.layer ? S.layer.page : 0, entries: S.history.length }; }); };
  var commit = async function (field, how) {   // a real commit through the page; resolves to the §FORM-FILL-PAGE line
    var n = logs.length; await pg.$eval(ctl(field, how.extra), function (e) { e.scrollIntoView({ block: 'center' }); }); await sleep(120);
    if (how.type) { await pg.$eval(ctl(field, how.extra), function (e) { e.focus(); e.select(); }); await pg.keyboard.type(how.type); if (how.blur) await pg.$eval(ctl(field, how.extra), function (e) { e.blur(); }); else await pg.keyboard.press('Enter'); }
    else if (how.click) { var c = await pg.$eval(ctl(field, how.extra), function (e) { var b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }); await pg.mouse.click(c.x, c.y); }
    else if (how.select) await pg.select(ctl(field, how.extra), ...how.select);
    var l = await waitLog(new RegExp('^§FORM-FILL-PAGE field="' + field + '"'), n, 15000); await waitLog(/^§FORM-LAYER page=/, n, 15000); await sleep(250); return l;
  };
  var download = async function () { var n = logs.length; await pg.click('#b-pdf'); var l = await waitLog(/^§PDFWR-DOWNLOAD/, n, 20000); return { line: l, bytes: await bytesOf('lastPdf') }; };
  var ctrlZ = async function (shift) { var n = logs.length; await pg.keyboard.down('Control'); if (shift) await pg.keyboard.down('Shift'); await pg.keyboard.press('KeyZ'); if (shift) await pg.keyboard.up('Shift'); await pg.keyboard.up('Control'); var l = await waitLog(shift ? /^§FORM-REDO / : /^§FORM-UNDO /, n, 15000); await waitLog(/^§FORM-LAYER page=/, n, 15000); await sleep(250); return l; };
  var steps = [['name', { type: 'Grace Hopper' }, 'Grace Hopper'], ['agree', { click: true }, true], ['size', { click: true, extra: '[data-state="' + (N.size.states[1]) + '"]' }, 'large'], ['country', { select: ['Norway'] }, 'Norway'], ['extras', { select: ['bravo', 'charlie'] }, ['bravo', 'charlie']]];
  var afterAll = null, shaOriginal = sha(original), shaFilled = null;
  try {
    await pg.goto(base, { waitUntil: 'load' }); await waitLog(/^§PDFED-BOOT/, 0, 10000);
    await guard('FF8', async function () {
      var o = await open(original); check('FF8', 'open', 'the made form opens in the real page', !!o && /pages=2 /.test(o), o);
      var st0 = await bytesOf('bytes'); check('FF8', 'bytes-as-given', 'the page holds the file exactly as it came (sha256 of S.bytes = the original)', !!st0 && sha(st0) === shaOriginal, st0 && sha(st0).slice(0, 12));
      var cs = await controls(), say1 = await pg.$eval('#ff-say', function (e) { return { hidden: e.hidden, text: e.textContent }; });
      check('FF8', 'one-per-widget', 'page 1 shows exactly one control per widget of the page (11: pushbutton none, the radio two) with data-field / data-kind, ' + cs.length + ' found', cs.length === 11 && cs.every(function (c) { return c.page === 1 && c.field && c.kind; }) && cs.filter(function (c) { return c.field === 'size'; }).length === 2, cs.map(function (c) { return c.field + ':' + c.kind; }));
      var worst = 0, wl = []; cs.forEach(function (c) { var f = N[c.field], w = f && f.widgets[c.w]; if (!w) { wl.push(c.field); return; } var k = c.pw / 595; worst = Math.max(worst, Math.abs(c.x0 / k - w.rect[0]), Math.abs(c.y0 / k - w.rect[1]), Math.abs(c.x1 / k - w.rect[2]), Math.abs(c.y1 / k - w.rect[3])); });
      check('FF8', 'aligned', 'every control sits on its field\'s rectangle (the engine\'s, which pdf.js\'s agrees with in FF1): worst offset ' + worst.toFixed(2) + ' pt', !wl.length && worst < 1, wl);
      check('FF8', 'locked-boxes', 'the read-only field and the signature field are locked boxes (data-lock read-only / signature), the others are inputs', cs.filter(function (c) { return c.lock; }).map(function (c) { return c.field + ':' + c.lock; }).sort().join() === 'ref:read-only,sig1:signature' && cs.filter(function (c) { return !c.lock; }).every(function (c) { return /INPUT|TEXTAREA|SELECT/.test(c.tag); }), cs.filter(function (c) { return c.lock; }));
      check('FF8', 'side-line', 'the side panel says what it found (11 fields... locked) in words', !say1.hidden && /12 form fields/.test(say1.text) && /3 locked/.test(say1.text), say1);
      // locked: a tap says why, nothing changes
      var n = logs.length, b0 = await bytesOf('bytes'); await pg.$eval(ctl('ref'), function (e) { e.scrollIntoView({ block: 'center' }); }); await sleep(100); await pg.click(ctl('ref')); var lk = await waitLog(/^§FORM-LOCKED field="ref"/, n, 5000), s1 = await status(), b1 = await bytesOf('bytes');
      check('FF8', 'locked-says-why', 'a tap on the read-only field: §FORM-LOCKED logged, the status line says it is read only, the file is unchanged', !!lk && /read only/.test(s1) && same(b0, b1), { lk: lk, status: s1 });
      // each kind: a real commit, one undo step each
      for (var i = 0; i < steps.length; i++) {
        var s = steps[i], l = await commit(s[0], s[1]), stt = await state();
        check('FF8', 'commit-' + s[0], s[0] + ': a real ' + (s[1].type ? 'typing + Enter' : s[1].click ? 'click' : 'pick') + ' -> §FORM-FILL-PAGE ok=true, ONE more undo step (' + (i + 1) + ')', !!l && /ok=true/.test(l) && stt.undo === i + 1 && !stt.busy, { line: l, state: stt });
      }
      shaFilled = sha(await bytesOf('bytes'));
      // the value the page shows again after the rebuild = the file's
      var cs2 = await controls(), vals = await pg.evaluate(function () { return { name: document.querySelector('.ff-c[data-field="name"]').value, agree: document.querySelector('.ff-c[data-field="agree"]').checked, size: Array.prototype.map.call(document.querySelectorAll('.ff-c[data-field="size"]'), function (e) { return e.checked; }), country: document.querySelector('.ff-c[data-field="country"]').value, extras: Array.prototype.filter.call(document.querySelectorAll('.ff-c[data-field="extras"] option'), function (o) { return o.selected; }).map(function (o) { return o.value; }) }; });
      check('FF8', 'controls-show-file', 'after the commits the controls show the file\'s values again (rebuilt from the new bytes)', vals.name === 'Grace Hopper' && vals.agree === true && J(vals.size) === J([false, true]) && vals.country === 'Norway' && J(vals.extras) === J(['bravo', 'charlie']), vals);
      // a refused commit: a character the font lacks, typed for real into notes
      n = logs.length; var bB = await bytesOf('bytes'), nb = await state(); await pg.$eval(ctl('notes'), function (e) { e.scrollIntoView({ block: 'center' }); e.focus(); }); await pg.keyboard.sendCharacter('Ж'); await pg.$eval(ctl('notes'), function (e) { e.blur(); });
      var rf = await waitLog(/^§FORM-FILL-PAGE field="notes" ok=false/, n, 10000); await waitLog(/^§FORM-LAYER page=/, n, 10000); await sleep(250); var sR = await status(), bA = await bytesOf('bytes'), na = await state(), nv = await pg.$eval(ctl('notes'), function (e) { return e.value; });
      check('FF8', 'refusal-in-words', 'typing Ж (no glyph in Helvetica) into notes: refused with reason glyph-missing in the log and in words in the status line (names Ж and Helvetica); the file is unchanged, no undo step, the control shows the file\'s empty value again', !!rf && /reason=glyph-missing/.test(rf) && /Ж/.test(sR) && /Helvetica/.test(sR) && same(bB, bA) && nb.undo === na.undo && nv === '', { rf: rf, status: sR, value: nv });
      // Download PDF: read by three independent readers
      var dl = await download(); check('FF8', 'download', 'Download PDF hands over the file with the history inside (§PDFWR-DOWNLOAD historyInFile=true)', !!dl.line && /historyInFile=true/.test(dl.line) && !!dl.bytes, dl.line); if (!dl.bytes) return;
      var fd = tmpFile(dl.bytes), on = N.agree.widgets[0].on, ss = N.size.states, jw = await pdfjsWidgets(dl.bytes), jv = function (n) { return jw.filter(function (x) { return x.name === n; })[0]; }, lib = await libForm(dl.bytes);
      if (HAVE.miner) { var m = minerForm(fd); check('FF8', 'download-pdfminer', 'pdfminer reads the DOWNLOADED file: name, agree on, size = ' + ss[1] + ', country, extras; untouched fields still empty (zip, notes, secret, city)', m.name.V === 'Grace Hopper' && m.agree.V === '/' + on && m.size.V === '/' + ss[1] && m.country.V === 'Norway' && J(m.extras.V) === J(['bravo', 'charlie']) && !m.zip.V && !m.notes.V && !m.secret.V && !m.city.V && m.ref.V === 'R-001', m); }
      check('FF8', 'download-pdfjs', 'pdf.js reads the same values from the downloaded file', jv('name').value === 'Grace Hopper' && jv('agree').value === on && jv('size').value === ss[1] && J(jv('country').value) === J(['Norway']) && J(jv('extras').value) === J(['bravo', 'charlie']) && !jv('notes').value, jw.map(function (x) { return [x.name, x.value]; }));
      check('FF8', 'download-pdflib', 'pdf-lib reads the same values', lib.name === 'Grace Hopper' && lib.agree === true && lib.size === 'large' && J(lib.country) === J(['Norway']) && J(lib.extras) === J(['bravo', 'charlie']) && lib.notes === '', lib);
      var pt = toks(popplerText(fd, 1)), gt = toks(gsText(fd, 1)); check('FF8', 'download-render', 'poppler AND ghostscript show "Grace Hopper" and "Norway" in the downloaded file', ['Grace', 'Hopper', 'Norway'].every(function (w) { return pt.indexOf(w) >= 0 && gt.indexOf(w) >= 0; }), [pt.slice(0, 10), gt.slice(0, 10)]);
      var d1 = await PO.open(pdfjs, dl.bytes), lines = d1.history || [], v = lines.length ? await SH.verify(lines) : { ok: false }, ck = await PH.check(SH, RR, lines, d1.items), sheets = {}, cellsA = {};
      (ck.history || []).forEach(function (e) { e.payload.ops.forEach(function (o) { sheets[o.sheet] = (sheets[o.sheet] || 0) + 1; if (o.sheet === '_door_form' && o.after) cellsA[o.cell] = o.after.v; }); });
      check('FF8', 'history-in-file', 'the downloaded file carries its history: the kernel verifies the chain and it matches the pages; the 5 fills are on _door_form (names and values as strings)', lines.length >= 5 && v.ok && ck.state === 'ok' && sheets._door_form >= 10 && Object.keys(cellsA).some(function (k) { return cellsA[k] === 'Grace Hopper'; }) && Object.keys(cellsA).some(function (k) { return cellsA[k] === 'bravo; charlie'; }), { n: lines.length, v: v, state: ck.state, sheets: sheets, cells: cellsA });
      say('§FF-DOWNLOAD bytes=' + dl.bytes.length + ' historyEntries=' + lines.length + ' sheets=' + J(sheets));
      // undo x5 -> the original EXACTLY; redo x5 -> the filled file EXACTLY
      var ok = true, trail = [];
      for (var u = 0; u < steps.length; u++) { var ul = await ctrlZ(false); trail.push(!!ul); ok = ok && !!ul; }
      var aU = await bytesOf('bytes'), sU = await state(); check('FF8', 'undo-exact', 'five Ctrl+Z (each §FORM-UNDO): the page\'s file is the ORIGINAL, sha256 ' + shaOriginal.slice(0, 12) + ' = ' + (aU ? sha(aU).slice(0, 12) : '?'), ok && !!aU && sha(aU) === shaOriginal && sU.undo === 0 && sU.redo === 5, { trail: trail, state: sU });
      var csU = await pg.evaluate(function () { return document.querySelector('.ff-c[data-field="name"]').value; }); check('FF8', 'undo-controls', 'after the undo the controls show the empty form again', csU === '', csU);
      var okR = true; for (var r = 0; r < steps.length; r++) { var rl = await ctrlZ(true); okR = okR && !!rl; }
      var aR = await bytesOf('bytes'); check('FF8', 'redo-exact', 'five Ctrl+Shift+Z: the file is the filled one EXACTLY (sha256 ' + shaFilled.slice(0, 12) + ' = ' + (aR ? sha(aR).slice(0, 12) : '?') + ')', okR && !!aR && sha(aR) === shaFilled, { okR: okR });
      var hs = await pg.evaluate(function () { return window.PdfPage.state.lines.length; }), dl2 = await download(), d2 = await PO.open(pdfjs, dl2.bytes), v2 = await SH.verify(d2.history || []), actors = ((await PH.check(SH, RR, d2.history || [], d2.items)).history || []).map(function (e) { return e.payload.actor || e.actor; });
      check('FF8', 'history-after-undo', 'after 5 undo + 5 redo the history has ' + hs + ' entries (5 fills, 5 undo, 5 redo) and still verifies in the downloaded file', hs >= 15 && v2.ok && actors.filter(function (a) { return /undo/.test(String(a)); }).length === 5 && actors.filter(function (a) { return /redo/.test(String(a)); }).length === 5, { hs: hs, v: v2, actors: actors.slice(5).join('|') });
    });
    await guard('FF8', async function () {   // the refused files, through the page: said in the side panel, no control offered, nothing to type into
      var cases = [['signed', await F.signedFile, /digital signature/], ['xfa', await F.xfaFile, /XFA/]];
      for (var i = 0; i < cases.length; i++) {
        var c = cases[i], n = logs.length, f = tmpFile(c[1]), r = await Promise.all([pg.waitForFileChooser(), pg.click('#b-open')]); await r[0].accept([f]);
        var o = await waitLog(/^§PDFED-OPEN ok=true/, n, 30000); await waitLog(/^§FORM-SAY /, n, 15000); await sleep(400);
        var say2 = await pg.$eval('#ff-say', function (e) { return { hidden: e.hidden, text: e.textContent, cls: e.className }; }), cnt = await pg.evaluate(function () { return document.querySelectorAll('.ff-c').length; });
        check('FF8', 'refused-file-' + c[0], 'a ' + c[0] + ' file opened in the page: the side panel says why in words (' + c[2] + '), the line is the "bad" style, and NO control is offered (0 found)', !!o && !say2.hidden && c[2].test(say2.text) && say2.cls === 'bad' && cnt === 0, { say: say2, controls: cnt });
      }
    });
    await guard('FF9', async function () {
      // start from the original again so page 2 is the only change
      var o = await open(original); check('FF9', 'reopen', 'the form opens again', !!o, o);
      await scrollTo(2); var l2 = await waitLog(/^§FORM-LAYER page=2 controls=1/, 0, 10000); await sleep(300);
      var cs = await controls(); check('FF9', 'page2-controls', 'scrolled to page 2: the form layer is on page 2 with its ONE control (city); none left on page 1', !!l2 && cs.length === 1 && cs[0].field === 'city' && cs[0].page === 2, { l2: l2, cs: cs.map(function (c) { return c.field; }) });
      var l = await commit('city', { type: 'Oslo' }), b2 = await bytesOf('bytes'), stt = await state(); check('FF9', 'fill-page2', 'typing Oslo into city on page 2: §FORM-FILL-PAGE ok=true page=2, one undo step', !!l && /ok=true page=2/.test(l) && stt.undo === 1, l);
      var f2 = tmpFile(b2); check('FF9', 'readers-page2', 'pdfminer / pdf-lib / poppler read "Oslo" on page 2 of the page\'s file; page 1 shows no new text', (HAVE.miner ? minerForm(f2).city.V === 'Oslo' : true) && (await libForm(b2)).city === 'Oslo' && toks(popplerText(f2, 2)).indexOf('Oslo') >= 0 && J(toks(popplerText(f2, 1))) === J(toks(popplerText(tmpFile(original), 1))), null);
      await scrollTo(1); await waitFor(function () { var S = window.PdfPage.state; return S.layer && S.layer.page === 1; }, 8000); await sleep(300);
      var ul = await ctrlZ(false), aU = await bytesOf('bytes'), sU = await state(); check('FF9', 'undo-from-page-1', 'with page 1 in view, Ctrl+Z brings page 2 into view (layer on page 2) and the file is the original again (sha256)', !!ul && sU.layer === 2 && !!aU && sha(aU) === shaOriginal, { ul: ul, layer: sU.layer });
    });
  } finally { await br.close().catch(function () {}); srv.close(); }
  var perr = errs.filter(function (e) { return !/serviceWorker|ERR_/.test(e); }); say('§FF-PAGE-ERRORS count=' + perr.length + (perr.length ? ' first=' + J(perr[0]) : ''));
  var tags = {}; logs.forEach(function (l) { var t = (/^(§[A-Z0-9_]+(?:-[A-Z0-9_]+)*)/.exec(l) || [])[1]; if (t && /^§(FORM|PDFWR|PDFHIST)/.test(t)) tags[t] = (tags[t] || 0) + 1; }); say('§FF-SHIPPED-LOG page-side tags=' + J(tags));
}

(async function main() {
  say('§FF-SITE poppler=' + HAVE.poppler + ' ghostscript=' + HAVE.gs + ' pdfminer=' + HAVE.miner + ' puppeteer=' + !!puppeteer + (MUTANT ? ' mutant=' + MUTANT : ''));
  var F = { base: await FX.base(), kit: await FX.kit() }; F.signedFile = FX.signed(F.base); F.xfaFile = FX.xfa(F.base); say('§FF-FIXTURES base=' + F.base.length + ' kit=' + F.kit.length + ' sha=' + sha(F.base).slice(0, 12) + ',' + sha(F.kit).slice(0, 12) + ' writers=pdf-lib,PDFKit,ghostscript(encrypted)');
  var m = mutOf(MUTANT), cases = m ? (PAGE_CASES.indexOf(m.kills) >= 0 ? PAGE_CASES : ENGINE_CASES) : ORDER;
  if (cases === ENGINE_CASES || cases === ORDER) await engineHalf(F);
  if (cases === PAGE_CASES || cases === ORDER) await pageHalf(F);
  var judged = 0, failed = 0, inc = [];
  ORDER.forEach(function (cs) { if (!CASES[cs] && MUTANT) return; var v = verdict(cs); judged += (CASES[cs] || { judged: 0 }).judged; if (v === 'FAIL') failed++; if (v === 'INCONCLUSIVE') inc.push(cs); });
  var tags = {}; CAP.forEach(function (l) { var t = (/^(§[A-Z0-9_]+(?:-[A-Z0-9_]+)*)/.exec(l) || [])[1]; if (t) tags[t] = (tags[t] || 0) + 1; }); say('§FF-SHIPPED-LOG node-side tags=' + J(tags)); CAP.filter(function (l) { return /^§FORM_FILL-REFUSED/.test(l); }).slice(0, 6).forEach(function (l) { say('  ' + l); });
  var killed = 0, total = 0;
  if (process.env.FF_MUTANTS === '1' && !MUTANT) {
    for (var name of Object.keys(MUTANTS)) {
      total++; var mm = MUTANTS[name], ch = cp.spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { FF_MUTANT: name, FF_MUTANTS: '' }), encoding: 'utf8', maxBuffer: 1 << 26, timeout: 900000 });
      var out = ch.stdout || '', line = out.split('\n').filter(function (l) { return l.indexOf('§FF-' + mm.kills + ' ') === 0; })[0] || '', cl = out.split('\n').filter(function (l) { return l.indexOf('case=' + mm.kills + ' ') >= 0 && / FAIL /.test(l); }), crash = cl.length > 0 && cl.every(function (l) { return /key=crash/.test(l); }), broken = /§FF-MUTANT-BROKEN/.test(out);
      var k = / verdict=FAIL/.test(line) && !crash && !broken; if (k) killed++;
      say('§FF-MUTANT name=' + name + ' kills=' + mm.kills + ' ' + (k ? 'KILLED' : 'SURVIVED' + (crash ? ' (crash only)' : '') + (broken ? ' (marker missing)' : '')) + ' failedChecks=' + cl.map(function (l) { return (/key=(\S+)/.exec(l) || [])[1]; }).join(',') + ' child="' + line.trim().slice(0, 120) + '"');
    }
    say('§FF-MUTANTS killed=' + killed + '/' + total);
  }
  var v = !judged || inc.length ? (failed ? 'FAIL' : 'INCONCLUSIVE') : failed || (total && killed < total) ? 'FAIL' : 'PASS';
  say('§FF-VERDICT ' + v + ' judged=' + judged + ' failed=' + failed + (inc.length ? ' inconclusive=' + inc.join(',') : '') + (total ? ' mutants=' + killed + '/' + total : '') + (MUTANT ? ' mutant=' + MUTANT : ''));
  try { fs.rmSync(TMP, { recursive: true, force: true }); fs.rmSync(EMPTY, { recursive: true, force: true }); } catch (e) { /* tmp */ }
  process.exit(v === 'PASS' ? 0 : 1);
})().catch(function (e) { say('§FF-VERDICT FAIL crash ' + String(e && e.stack || e).slice(0, 600)); process.exit(1); });
