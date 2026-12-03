#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-DOCTOR-LINKS (bim-compiler prompts/SQL_DOCTOR.md §D10.5, claim V1 + S1 structure). READ THE LOG: every line is a §DOC-LINKS line; the exit code is not the evidence.
// ISSUE: a rule cites the legacy source it comes from; a cited file or symbol that does not hold the rule sends the developer to the wrong place (measured 2026-12-03: DOC-GRAND cited MInvoice.java, the method is in MInvoiceLine.java; SEQ-DOCNO cited a method that does not exist).
// JUDGES: L1 every one of the 15 checks carries links; L2 every legacy link resolves in the legacy source tree (the resolved line is printed); L3 a note is never a link; L4 mutants: a wrong file, a renamed symbol and a dropped link are each CAUGHT by the same judge.
// INCONCLUSIVE (never PASS) when the legacy tree is absent: nothing was judged.   Command: node sql/doctor/tests/witness_doctor_links.js 2>&1 | tee /tmp/doctor_logs/links.log   (LEGACY_ROOT=<dir> to point at the iDempiere checkout)
'use strict';
var path = require('path'), os = require('os'), fs = require('fs');
var L = require('../check_links.js'), C = require('../checks.js');
var ROOT = process.env.LEGACY_ROOT || path.join(os.homedir(), 'idempiere-dev-setup', 'idempiere');
var fail = 0, judged = 0;
function ok(name, cond, extra) { judged++; if (!cond) fail++; console.log('§DOC-LINKS case=' + name + ' ' + (cond ? 'PASS' : 'FAIL') + (extra ? ' ' + extra : '')); }
function judge(links, checks) {   // returns the list of problems; the SAME function judges the real data and every mutant
  var bad = [], missing = L.attach(checks, links);
  missing.forEach(function (id) { bad.push('no-links:' + id); });
  checks.forEach(function (c) {
    var k = links[c.id]; if (!k) return;
    k.legacy.forEach(function (l) { var r = L.resolve(l, ROOT); if (!r.ok) bad.push(c.id + ':' + path.basename(l.file) + ':' + r.why); });
    k.notes.forEach(function (n) { if (typeof n !== 'string') bad.push(c.id + ':note-not-text'); });
  });
  return bad;
}
if (!fs.existsSync(path.join(ROOT, 'org.adempiere.base'))) { console.log('§DOC-LINKS verdict=INCONCLUSIVE judged=0 why=legacy-tree-absent root=' + ROOT); process.exit(2); }
var total = C.CHECKS.length, legacyN = 0, noteN = 0;
Object.keys(L.LINKS).forEach(function (id) { legacyN += L.LINKS[id].legacy.length; noteN += L.LINKS[id].notes.length; });
ok('L1-all-checks-linked', L.attach(C.CHECKS).length === 0 && C.CHECKS.every(function (c) { return c.links === L.LINKS[c.id]; }), 'checks=' + total + ' legacyLinks=' + legacyN + ' notes=' + noteN);
var bad = judge(L.LINKS, C.CHECKS);
C.CHECKS.forEach(function (c) { c.links.legacy.forEach(function (l) { var r = L.resolve(l, ROOT); console.log('§DOC-LINK check=' + c.id + ' file=' + l.file + ' line=' + (r.ok ? r.line : 'NONE') + ' symbol=' + JSON.stringify(l.symbol)); }); });
ok('L2-every-legacy-link-resolves', bad.length === 0 && legacyN > 0, 'problems=' + JSON.stringify(bad));
ok('L3-notes-are-text-only-never-linked', C.CHECKS.every(function (c) { return c.links.notes.every(function (n) { return typeof n === 'string'; }) && c.links.legacy.every(function (l) { return l.file && l.symbol && !('url' in l); }); }), 'notes=' + noteN);
// L4 mutants: a deep copy of the data with ONE fault; the judge must name it
function mut(name, f, expect) {
  var copy = JSON.parse(JSON.stringify(L.LINKS)), cs = C.CHECKS.map(function (c) { return { id: c.id }; }); f(copy, cs);
  var b = judge(copy, cs), hit = b.some(function (x) { return x.indexOf(expect) === 0; });
  ok('L4-mutant-' + name + '-caught', hit, 'expected=' + expect + ' got=' + JSON.stringify(b));
}
mut('wrong-file', function (m) { m['DOC-GRAND'].legacy[0].file = m['DOC-GRAND'].legacy[0].file.replace('MInvoiceLine', 'MInvoice'); }, 'DOC-GRAND:MInvoice.java:symbol-not-found');
mut('renamed-symbol', function (m) { m['SEQ-DOCNO'].legacy[0].symbol = 'public String checkTableID'; }, 'SEQ-DOCNO:MSequence.java:symbol-not-found');
mut('missing-file', function (m) { m['FACT-BALANCE'].legacy[0].file += '.gone'; }, 'FACT-BALANCE:Fact.java.gone:file-missing');
mut('dropped-links', function (m) { delete m['PAID-VS-ALLOC']; }, 'no-links:PAID-VS-ALLOC');
console.log('§DOC-LINKS verdict=' + (fail ? 'FAIL' : 'PASS') + ' judged=' + judged + ' failed=' + fail + ' legacyRoot=' + ROOT);
process.exit(fail ? 1 : 0);
