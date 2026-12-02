// ⚠ DO NOT REMOVE - xls_harness.js: the small shared harness of the /xls witnesses (bim-compiler prompts/XLS_LOCAL_EDITOR.md §X6.3): verdict lines, INCONCLUSIVE when nothing was judged, mutants (a throw is CRASHED, not killed).
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
function Harness(tag) {
  var H = { tag: tag, cases: Object.create(null), order: [] };
  function C(cs) { if (!H.cases[cs]) { H.cases[cs] = { judged: 0, failed: 0, crash: 0, inc: null }; H.order.push(cs); } return H.cases[cs]; }
  H.say = function (s) { process.stdout.write(s + '\n'); };
  H.check = function (cs, key, rule, ok, info) { var c = C(cs); c.judged++; if (!ok) c.failed++; H.say('  §' + tag + '-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + JSON.stringify(info).slice(0, 600))); };
  H.inconclusive = function (cs, why) { C(cs).inc = why; H.say('  §' + tag + '-INCONCLUSIVE case=' + cs + ' why="' + why + '"'); };
  H.verdict = function (cs) { var c = C(cs), v = c.failed ? 'FAIL' : !c.judged || c.inc ? 'INCONCLUSIVE' : 'PASS'; H.say('§' + tag + '-' + cs + ' ' + v + (c.inc ? ' why="' + c.inc + '"' : '') + ' judged=' + c.judged + ' failed=' + c.failed + (c.crash ? ' crashed=' + c.crash : '') + (process.env.XLS_MUTANT ? ' mutant=' + process.env.XLS_MUTANT : '')); return v; };
  H.queue = [];
  H.guard = function (cs, fn) { H.queue.push(async function () { C(cs); try { await fn(); } catch (e) { var c = C(cs); c.crash++; H.check(cs, 'crash', 'the case runs', false, String(e && e.stack || e).slice(0, 500)); } }); };
  // run every queued case in order, then print the verdicts (and the mutant sweep when asked); returns the exit code
  H.main = async function (mutants, script) { for (var i = 0; i < H.queue.length; i++) await H.queue[i](); var code = H.final(); if (mutants && process.env.XLS_MUTANTS && !process.env.XLS_MUTANT && !process.env.XLS_NO_MUTANT_SWEEP) { if (!runMutants(tag, script, mutants)) code = code || 1; } return code; };
  H.final = function () { var vs = H.order.map(H.verdict), bad = vs.indexOf('FAIL') >= 0, inc = vs.indexOf('INCONCLUSIVE') >= 0; H.say('§' + tag + '-VERDICT ' + (bad ? 'FAIL' : inc ? 'INCONCLUSIVE' : 'PASS') + ' cases=' + vs.length + ' failed=' + vs.filter(function (v) { return v === 'FAIL'; }).length + ' inconclusive=' + vs.filter(function (v) { return v === 'INCONCLUSIVE'; }).length); return bad ? 1 : inc ? 2 : 0; };
  return H;
}
function sha(b) { return crypto.createHash('sha256').update(b).digest('hex'); }
// run the witness again as a child once per mutant: { name: { kills, file, from, to } }; a mutant is KILLED when the named case FAILs, CRASHED when it throws, SURVIVED otherwise
function runMutants(tag, script, MUTANTS) {
  var killed = [], survived = [], crashed = [];
  Object.keys(MUTANTS).forEach(function (n) {
    var o = cp.spawnSync(process.execPath, [script], { env: Object.assign({}, process.env, { XLS_MUTANT: n, XLS_NO_MUTANT_SWEEP: '1' }), encoding: 'utf8', timeout: 900000, maxBuffer: 1 << 27 }), out = String(o.stdout);
    if (/MUTANT-BROKEN/.test(out)) { crashed.push(n + '(marker)'); return; }
    var re = new RegExp('§' + tag + '-' + MUTANTS[n].kills + ' (\\w+)'), m = re.exec(out), crash = new RegExp('§' + tag + '-' + MUTANTS[n].kills + ' [^\\n]*crashed=').test(out);
    if (crash) crashed.push(n); else if (m && m[1] === 'FAIL') killed.push(n); else survived.push(n);
  });
  process.stdout.write('§' + tag + '-MUTANTS killed=' + killed.length + '/' + Object.keys(MUTANTS).length + ' survived=' + JSON.stringify(survived) + ' crashed=' + JSON.stringify(crashed) + '\n');
  return survived.length + crashed.length === 0;
}
// a mutant of one or more source files, copied into a temp tree (the repo is never touched): returns the temp dir
function mutantTree(srcDir, files, name, MUTANTS) {
  var m = MUTANTS[name], d = fs.mkdtempSync(path.join(os.tmpdir(), 'xls_mut_'));
  files.forEach(function (f) { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.copyFileSync(path.join(srcDir, f), path.join(d, f)); });
  var t = fs.readFileSync(path.join(d, m.file), 'utf8'); if (t.indexOf(m.from) < 0) { process.stdout.write('§MUTANT-BROKEN marker not found: ' + m.from + '\n'); process.exit(3); }
  fs.writeFileSync(path.join(d, m.file), t.replace(m.from, m.to)); return d;
}
// a python that can import openpyxl (the independent reader): XLP_PYTHON, /tmp/xls_venv, python3; else a venv is made at /tmp/xls_venv with pip (network) - null when none works
var PYBIN = null;
function python() {
  if (PYBIN) return PYBIN; var tries = [process.env.XLP_PYTHON, '/tmp/xls_venv/bin/python', 'python3'].filter(Boolean);
  function ok(b) { var o = cp.spawnSync(b, ['-I', '-c', 'import openpyxl'], { encoding: 'utf8' }); return o.status === 0; }
  for (var i = 0; i < tries.length; i++) if (ok(tries[i])) return (PYBIN = tries[i]);
  var m = cp.spawnSync('python3', ['-m', 'venv', '/tmp/xls_venv'], { encoding: 'utf8' }); if (m.status === 0) { cp.spawnSync('/tmp/xls_venv/bin/pip', ['install', '-q', 'openpyxl'], { encoding: 'utf8', timeout: 300000 }); if (ok('/tmp/xls_venv/bin/python')) return (PYBIN = '/tmp/xls_venv/bin/python'); }
  return null;
}
module.exports = { python: python, Harness: Harness, sha: sha, runMutants: runMutants, mutantTree: mutantTree };
