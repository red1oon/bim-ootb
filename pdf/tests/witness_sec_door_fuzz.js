// ⚠ DO NOT REMOVE — W-SEC-7 slice 1. Scope: hostile input to the e-invoice reader pdf/invoice_xml.js. READ THE LOG after every run (the §SEC7 lines), exit code is not evidence.
// Spec: bim-compiler prompts/ERPSecurity.md §14 (written before this file). Issue it proves or disproves: "a hostile or malformed dropped e-invoice file makes the reader THROW, HANG, or WRITE OUTSIDE
// ITSELF instead of being refused in words or read as data". Each corpus case runs in its OWN child process (a hang / stack overflow / OOM then fails ONE case, not the witness).
// Verdict: §SEC7-VERDICT PASS|FAIL|INCONCLUSIVE judged=N failed=M uncovered=U of T. Nothing here calls the network or a model; the corpus is generated, never a real person's file.
'use strict';
var fs = require('fs'), path = require('path'), cp = require('child_process');
var ROOT = path.join(__dirname, '..', '..'), BUDGET_MS = 2000;
var CII = require('./cii_fixture.js');

// ── the generated corpus: id -> function returning the text handed to InvoiceXml.parse ──
function clean() { return CII.ciiXml(CII.CONTROL); }
function nest(open, close, n) { return open.repeat(n) + 'x' + close.repeat(n); }
function gd(inner, depth) { var s = inner; for (var i = 0; i < depth; i++) s = JSON.stringify({ uuid: 'U' + i, document: s }); return s; }
var CASES = {
  'control-clean-cii': clean,
  'entity-cp-0x110000': function () { return clean().replace('Control Seller GmbH', 'A&#x110000;B'); },
  'entity-cp-99999999': function () { return clean().replace('Control Seller GmbH', 'A&#99999999;B'); },
  'entity-cp-surrogate': function () { return clean().replace('Control Seller GmbH', 'A&#xD800;B'); },
  'entity-cp-zero': function () { return clean().replace('Control Seller GmbH', 'A&#0;B'); },
  'entity-in-attribute': function () { return clean().replace('schemeID="VA"', 'schemeID="&#x110000;"'); },
  'xml-nest-1e3': function () { return nest('<a>', '</a>', 1e3); },
  'xml-nest-1e5': function () { return '<Invoice>' + nest('<a>', '</a>', 1e5) + '</Invoice>'; },
  'json-nest-1e3': function () { return '{"Invoice":[' + '{"a":['.repeat(1e3) + '{}' + ']}'.repeat(1e3) + ']}'; },
  'json-nest-1e5': function () { return '{"Invoice":[' + '{"a":['.repeat(1e5) + '{}' + ']}'.repeat(1e5) + ']}'; },
  // JSON escaping doubles every backslash per level, so a nested answer grows 2^depth: depth 10 and 18 are the largest a dropped file can carry (~1 MB at 18); deeper is a size attack, covered by siblings-5mb
  'getdoc-in-getdoc-10': function () { return gd(clean(), 10); },
  'getdoc-in-getdoc-18': function () { return gd(clean(), 18); },
  'getdoc-wrap-6': function () { return gd(clean(), 6); },   // wrapped deeper than the reader's cap (4): must be REFUSED in words, not read
  'siblings-5mb': function () { return '<Invoice>' + '<a/>'.repeat(1.3e6) + '</Invoice>'; },
  'unclosed-quote-many': function () { return '<Invoice>' + '<a b="'.repeat(2e5); },
  'unclosed-comment': function () { return '<Invoice><!-- ' + 'x'.repeat(1e6); },
  'unclosed-cdata': function () { return '<Invoice><![CDATA[' + 'x'.repeat(1e6); },
  'doctype-laughs': function () { return '<?xml version="1.0"?><!DOCTYPE lolz [<!ENTITY a "aaaaaaaaaa"><!ENTITY b "&a;&a;&a;&a;&a;&a;&a;&a;&a;&a;"><!ENTITY c "&b;&b;&b;&b;&b;&b;&b;&b;&b;&b;">]><Invoice><ID>&c;&c;&c;&c;</ID></Invoice>'; },
  'control-chars-in-id': function () { return clean().replace('INV-2026-0042', 'INV\u0000\u0007\u001b[31m-‮42'); },
  'script-in-name': function () { return clean().replace('Control Seller GmbH', '&lt;script&gt;alert(1)&lt;/script&gt;javascript:alert(1)'); },
  'empty': function () { return ''; },
  'bom-only': function () { return '﻿'; },
  'lone-lt': function () { return '<'; },
  'json-array-root': function () { return '[1,2,3]'; },
  'json-null': function () { return '{"Invoice":[null]}'; },
  'json-proto': function () { return '{"__proto__":{"polluted":"yes"},"Invoice":[{"_":"x"}]}'; }
};
for (var cut = 10; cut < 200; cut += 10) (function (c) { CASES['truncated-at-' + c + '%'] = function () { var s = clean(); return s.slice(0, Math.floor(s.length * c / 100)); }; })(cut / 2);
// wrong encoding labels go through decode(): bytes + a label that lies
var DECODE_CASES = {
  'decode-label-unknown': function () { return Buffer.from('<?xml version="1.0" encoding="nope-9"?>' + clean().replace(/^<\?xml[^>]*>/, ''), 'utf8'); },
  'decode-utf16-label-on-utf8': function () { return Buffer.from('<?xml version="1.0" encoding="utf-16"?>' + clean().replace(/^<\?xml[^>]*>/, ''), 'utf8'); },
  'decode-invalid-utf8': function () { return Buffer.from([0x3c, 0x61, 0x3e, 0xff, 0xfe, 0xc0, 0x80, 0x3c, 0x2f, 0x61, 0x3e]); }
};

// ── child mode: run ONE case, print one JSON line ──
if (process.argv[2] === '--one') {
  var id = process.argv[3], reader = process.argv[4] === 'mutant' ? mutantReader() : process.argv[4] === 'prefix' ? prefixReader() : require(path.join(ROOT, 'pdf/invoice_xml.js'));
  var before = Object.keys(globalThis).concat(Object.getOwnPropertyNames(Object.prototype)), out = { id: id };
  var input = DECODE_CASES[id] ? new Uint8Array(DECODE_CASES[id]()) : CASES[id]();   // outside the try: if the CORPUS cannot be built the child dies (CRASH), it is never blamed on the reader
  try {
    var t0 = Date.now(), r;
    if (DECODE_CASES[id]) r = reader.parse(reader.decode(input));
    else r = reader.parse(input);
    out.ms = Date.now() - t0; out.type = typeof r; out.error = r && r.error ? String(r.error).slice(0, 120) : null; out.ok = !!(r && typeof r === 'object' && !r.error);
    if (id === 'script-in-name') out.nameIsData = r && r.seller ? String(r.seller.name || '').indexOf('<script>') === 0 : null;   // the string must come back verbatim as DATA
    if (id === 'control-chars-in-id') out.idKept = r && r.number != null ? String(r.number) : null;
  } catch (e) { out.threw = String(e && e.name) + ': ' + String(e && e.message).slice(0, 100); }
  var after = Object.keys(globalThis).concat(Object.getOwnPropertyNames(Object.prototype));
  out.globalsAdded = after.filter(function (k) { return before.indexOf(k) < 0; });
  out.polluted = ({}).polluted !== undefined;
  process.stdout.write(JSON.stringify(out) + '\n'); process.exit(0);
}
// the falsifier: a reader that writes outside itself BEFORE it validates (the planted flaw the witness must catch)
// the reader as it was BEFORE the fixes, rebuilt at run time by reverting each fix in the live source (no second copy of the reader in the repo: witness_myinvois N6 'ONE reader'). A revert that finds nothing to revert = INCONCLUSIVE, never a silent pass.
function prefixReader() {
  var src = fs.readFileSync(path.join(ROOT, 'pdf/invoice_xml.js'), 'utf8');
  [["? cpChar(", "? String.fromCodePoint("], ["if (st.length > MAX_DEPTH) return { n: '#toodeep', a: {}, c: [], t: '' };", ""], ["depth = depth || 0; if (depth > MAX_DEPTH) throw new Error('TOODEEP');", ""]].forEach(function (r) {
    if (src.indexOf(r[0]) < 0) { console.log('§SEC7-MUTANT-BROKEN revert target missing: ' + r[0].slice(0, 50)); process.exit(4); } src = src.replace(r[0], r[1]);
  });
  var f = path.join(require('os').tmpdir(), 'invoice_xml_prefix_' + process.pid + '.js'); fs.writeFileSync(f, src); return require(f);
}
function mutantReader() { var real = require(path.join(ROOT, 'pdf/invoice_xml.js')); return Object.assign({}, real, { parse: function (t) { globalThis.__lastDropped = String(t).slice(0, 50); return real.parse(t); } }); }

function runOne(id, which) {
  var t0 = Date.now(), r = cp.spawnSync(process.execPath, [__filename, '--one', id, which || 'real'], { encoding: 'utf8', timeout: BUDGET_MS * 3, maxBuffer: 1 << 24 });
  var wall = Date.now() - t0, line = (r.stdout || '').trim().split('\n').pop();
  if (r.error && r.error.code === 'ETIMEDOUT') return { id: id, hung: true, wall: wall };
  var o; try { o = JSON.parse(line); } catch (e) { return { id: id, crashed: 'child exit=' + r.status + ' signal=' + r.signal + ' ' + String(r.stderr || '').split('\n')[0].slice(0, 100), wall: wall }; }
  o.wall = wall; return o;
}
function judge(o) {   // -> list of reasons it FAILS the §14 rule; empty = holds
  var w = [];
  if (o.hung) w.push('HANG over ' + BUDGET_MS * 3 + ' ms'); else if (o.crashed) w.push('CRASH ' + o.crashed);
  else {
    if (o.threw) w.push('THREW ' + o.threw);
    if (o.ms > BUDGET_MS) w.push('SLOW ' + o.ms + ' ms');
    if (!o.threw && o.type !== 'object') w.push('returned ' + o.type);
    if (o.globalsAdded && o.globalsAdded.length) w.push('WROTE globals ' + o.globalsAdded.join(','));
    if (o.polluted) w.push('PROTOTYPE POLLUTED');
    if (o.nameIsData === false) w.push('hostile text did not come back as data');
  }
  return w;
}

// ── coverage line: which text->structure sinks exist under pdf/ and erp/ and which this witness exercises (anti scope-blind) ──
function sinkFiles() {
  var out = [];
  function walk(d) { fs.readdirSync(d, { withFileTypes: true }).forEach(function (e) {
    var p = path.join(d, e.name); if (e.isDirectory()) { if (!/^(tests|node_modules|corpus|lib|vendor|\.git)$/.test(e.name)) walk(p); return; }
    if (!/\.(js|mjs)$/.test(e.name)) return; var s = fs.readFileSync(p, 'utf8');
    if (/JSON\.parse\(|DOMParser|xmlTree\(/.test(s)) out.push(path.relative(ROOT, p));
  }); }
  ['pdf', 'erp'].forEach(function (d) { walk(path.join(ROOT, d)); });
  return out.sort();
}
var COVERED = ['pdf/invoice_xml.js'];

function main() {
  var ids = Object.keys(CASES).concat(Object.keys(DECODE_CASES)), res = ids.map(function (id) { return runOne(id); }), failed = 0, judged = 0;
  res.forEach(function (o) {
    var w = judge(o); judged++; if (w.length) failed++;
    console.log('§SEC7-CASE ' + o.id + ' ' + (w.length ? 'FAIL ' + w.join('; ') : 'ok') + ' ms=' + (o.ms != null ? o.ms : o.wall) + (o.error ? ' refused="' + o.error + '"' : o.ok ? ' read' : ''));
  });
  var ctl = res.filter(function (o) { return o.id === 'control-clean-cii'; })[0], controlOk = !!(ctl && ctl.ok);
  console.log('§SEC7-CONTROL clean sample parses=' + controlOk);
  // falsifier: the planted writer must be caught (judge must flag it), else this witness cannot fail on what it claims to
  var mu = runOne('control-clean-cii', 'mutant'), muw = judge(mu), killed = muw.some(function (x) { return /WROTE globals/.test(x); });
  console.log('§SEC7-MUTANT writes-before-validate caught=' + killed + ' (' + muw.join('; ') + ')');
  // falsifier 2: the reader as it was BEFORE the fixes (committed copy) must fail the four known cases, else the fixes are not what this witness proves
  var KNOWN = ['entity-cp-0x110000', 'entity-cp-99999999', 'xml-nest-1e5', 'json-nest-1e5'], pre = KNOWN.map(function (id) { return runOne(id, 'prefix'); }), preKilled = pre.filter(function (o) { return judge(o).length > 0; }).length;
  console.log('§SEC7-MUTANT pre-fix reader fails ' + preKilled + ' of ' + KNOWN.length + ' known defects (must be ' + KNOWN.length + ')');
  var all = sinkFiles(), unc = all.filter(function (f) { return COVERED.indexOf(f) < 0; });
  console.log('§SEC7-COVERAGE sinks=' + all.length + ' exercised=' + (all.length - unc.length) + ' uncovered=' + unc.length + ' of ' + all.length + ': ' + unc.join(' '));
  var verdict = !judged || !controlOk || !killed || preKilled !== KNOWN.length ? 'INCONCLUSIVE' : failed ? 'FAIL' : 'PASS';
  console.log('§SEC7-VERDICT ' + verdict + ' judged=' + judged + ' failed=' + failed + ' uncovered=' + unc.length + ' of ' + all.length + (verdict === 'INCONCLUSIVE' ? ' (control parsed=' + controlOk + ' mutant caught=' + killed + ' prefix killed=' + preKilled + '/' + KNOWN.length + ')' : ''));
  process.exit(verdict === 'PASS' ? 0 : 3);
}
main();
