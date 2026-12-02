#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-SQL-DOCTOR mutants (bim-compiler prompts/SQL_DOCTOR.md §D5). READ THE LOG: every line is a §DOC-MUTANT line; the exit code is not the evidence.
// Each mutant = a mirror copy of sql/doctor with ONE text rewrite (it must match exactly once, else NOT-APPLIED), then witness_doctor.js is run on the mirror as a child.
//   KILLED = the named case prints FAIL and the child did not crash; CRASHED (a throw / no verdict) is NOT a kill; SURVIVED = the case still passes (the witness cannot see this fault).
// Command: node sql/doctor/tests/mutants.js 2>&1 | tee /tmp/doctor_logs/mutants.log        (MUT_ONLY=M1,M3 to pick)
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
var HERE = path.join(__dirname, '..'), ROOT = path.join(HERE, '..', '..');
var MUT = [
  { id: 'M1-rewind-off-by-one', file: 'rewind.js', from: 'while (this.pos > n) {', to: 'while (this.pos > n + 1) {', kills: 'R' },
  { id: 'M2-rewind-create-not-undone', file: 'rewind.js', from: 'if (r.kind === \'CREATE\') self.delCreated(r);', to: 'if (r.kind === \'CREATE\') void r;', kills: 'R' },
  { id: 'M3-bisect-returns-the-wrong-transaction', file: 'bisect.js', from: 'var en = rw.entries[hi - 1];', to: 'var en = rw.entries[Math.max(0, hi - 2)];', kills: 'B' },
  { id: 'M4-check-skips-a-table', file: 'checks.js', from: "self.hasCols(r.t, ['docstatus']) && self.keyOf(r.t); })", to: "self.hasCols(r.t, ['docstatus']) && self.keyOf(r.t) && r.t !== 'c_invoice'; })", kills: 'C' },
  { id: 'M5-inspect-misses-a-delete', file: 'oplog.js', from: "byRow.get(k).push({ e: e, i: r.i, kind: r.kind });   // MUT-INDEX", to: "if (r.kind !== 'DELETE') byRow.get(k).push({ e: e, i: r.i, kind: r.kind });", kills: 'I' },
  { id: 'M6-chain-not-verified', file: 'inspect.js', from: 'if (!v.ok) return { ok: false, entries: v.entries, brokenAt: v.brokenAt, why: v.why };   // MUT-CHAIN', to: '', kills: 'I' },
  { id: 'M7-false-positive-introduced', file: 'checks.js', from: 'HAVING ABS(SUM(amtacctdr)-SUM(amtacctcr)) > 0.005', to: 'HAVING ABS(SUM(amtacctdr)-SUM(amtacctcr)) > -1', kills: 'C' },
  { id: 'M8-card-label-not-derived', file: 'inspect.js', from: "if (r.kind === 'UPDATE' && r.changes.docstatus) docs.push(", to: "if (false && r.kind === 'UPDATE' && r.changes.docstatus) docs.push(", kills: 'T' }
];
var ONLY = (process.env.MUT_ONLY || '').split(',').filter(Boolean), out = { killed: 0, survived: 0, crashed: 0, notApplied: 0 };
MUT.filter(function (m) { return !ONLY.length || ONLY.indexOf(m.id.split('-')[0]) >= 0; }).forEach(function (m) {
  var tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'doc-mut-')); fs.mkdirSync(path.join(tmp, 'sql'));
  cp.execFileSync('cp', ['-r', HERE, path.join(tmp, 'sql', 'doctor')]); fs.symlinkSync(path.join(ROOT, 'erp'), path.join(tmp, 'erp')); fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(tmp, 'node_modules'));
  var f = path.join(tmp, 'sql', 'doctor', m.file), txt = fs.readFileSync(f, 'utf8'), n = txt.split(m.from).length - 1;
  if (n !== 1) { console.log('§DOC-MUTANT ' + m.id + ' NOT-APPLIED (matched ' + n + ' times)'); out.notApplied++; return; }
  fs.writeFileSync(f, txt.replace(m.from, function () { return m.to; }));
  var r = cp.spawnSync(process.execPath, [path.join(tmp, 'sql', 'doctor', 'tests', 'witness_doctor.js')], { encoding: 'utf8', maxBuffer: 1 << 26, timeout: 900000, env: Object.assign({}, process.env, { DOCTOR_DIR: path.join(tmp, 'sql', 'doctor'), DOCTOR_MUTANT: m.id, DOCTOR_LEGACY: '0' }) });
  var o = r.stdout || '', all = /§DOC-WITNESS-ALL/.test(o), line = (o.split('\n').filter(function (l) { return new RegExp('^§DOC-' + m.kills + ' ').test(l); })[0] || '').slice(0, 90);
  var chk = o.split('\n').filter(function (l) { return l.indexOf('§DOC-CHECK case=' + m.kills + ' ') >= 0 && / FAIL rule=/.test(l); });
  var real = chk.filter(function (l) { return l.indexOf('got="threw:') < 0; }), threw = chk.length > real.length;   // a FAIL that is only a throw is CRASHED, not a kill
  var crashed = !all || /CRASHED/.test(o), failed = real.length > 0;
  var v = crashed && !failed ? 'CRASHED' : failed ? 'KILLED' : 'SURVIVED'; out[v === 'KILLED' ? 'killed' : v === 'SURVIVED' ? 'survived' : 'crashed']++;
  console.log('§DOC-MUTANT ' + m.id + ' ' + v + ' case=' + m.kills + ' verdictLine="' + line + '" ' + (threw ? '(the case threw as well as failing)' : ''));
  cp.execFileSync('rm', ['-rf', tmp]);
});
console.log('§DOC-MUTANTS killed=' + out.killed + ' survived=' + out.survived + ' crashed=' + out.crashed + ' notApplied=' + out.notApplied);
