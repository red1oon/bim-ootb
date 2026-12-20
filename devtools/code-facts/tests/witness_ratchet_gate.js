#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-RATCHET-GATE (bim-compiler prompts/JASAD_ROADMAP.md C2). Read the log after every run: exit code is not evidence.
// Verdict line: §RATCHET_GATE_W gated= measured= worse_caught= where_rows= accepted_with_why= accept_without_why_refused= planted= red= verdict=PASS|FAIL|INCONCLUSIVE.
// ISSUE THIS PROVES OR DISPROVES: "code written in a shape the dictionary cannot read merges green" (owner 2026-12-20: JASAD and vibe coding may drift
//   apart). A PR that adds SQL built at run time, or a new database handle name, must fail the gate with the new rows named; an acceptance must carry
//   its reason; an unchanged tree must pass.
// PROVES: devtools/code-facts/ratchet.js C2, devtools/code-facts/ratchets.json, devtools/code-facts/code-facts.js ratchet
// POPULATION: the gated ratchets of THIS tree's ratchets.json, measured by `code-facts ratchet --gate` (the CI step's own command); R1-R4 in a temp git
//   repo with its own baseline file (a viewer file, its commit = the base).
// Independent sides: git itself (the planted lines are the diff), the planted source read as plain text for the line numbers, the baseline file's bytes.
// RED CONTROL: a gate that compares totals but has no handle ratchet lets R2 (a new handle name) through: the same tree passes it.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..', '..'), CLI = path.join(__dirname, '..', 'code-facts.js'), RT = require(path.join(__dirname, '..', 'ratchet.js'));
const lines = [], say = l => { lines.push(l); console.log(l); };
(async () => {
  // the real tree: the CI step's command
  const t0 = Date.now(), real = cp.spawnSync(process.execPath, [CLI, 'ratchet', '--gate'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 }), gl = (real.stdout.split('\n').find(l => /^§RATCHET_GATE /.test(l)) || '');
  const gated = RT.load().ratchets.filter(r => r.gate).length, measured = +((/measured=(\d+)/.exec(gl) || [])[1] || 0), realOk = real.status === 0 && /verdict=PASS/.test(gl);
  say(`  ${realOk ? 'PASS' : 'FAIL'} this tree: code-facts ratchet --gate (${Math.round((Date.now() - t0) / 1000)} s): ${gl}`);
  // the planted repo
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cfgate-')), tree = path.join(tmp, 'tree'), pf = path.join(tmp, 'ratchets.json'); fs.mkdirSync(path.join(tree, 'viewer'), { recursive: true });
  const A0 = 'function readIt(db) {\n  return db.exec("SELECT x FROM zz_t");\n}\nfunction writeIt(db) {\n  db.run("INSERT INTO zz_t (x) VALUES (1)");\n}\n';
  fs.writeFileSync(path.join(tree, 'viewer', 'a.js'), A0);
  const git = (...a) => cp.execFileSync('git', ['-C', tree, '-c', 'user.name=witness', '-c', 'user.email=witness@localhost', ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  git('init', '-q'); git('add', '-A'); git('commit', '-q', '-m', 'base'); const base = git('rev-parse', 'HEAD');
  const D = 'node ' + JSON.stringify(path.join(ROOT, 'scripts', 'gen_code_dict.js')) + ' --root ' + JSON.stringify(tree) + ' --app viewer --out "$RATCHET_DIR/code_facts.db"';
  const R = (name, read, where) => ({ name, what: 'planted', how: D, read, value: null, direction: 'down', tolerance: 0, gate: true, where, measured_at: 'planted' });
  const DYN = R('code_dict_dynamic', '^§CODE_DICT app=viewer .*?\\bdynamic=(\\d+)', 'dynamic'), HND = R('code_dict_handles', '^§CODE_DICT app=viewer .*?\\bhandles=(\\d+)', 'handles');
  const writeDoc = rs => fs.writeFileSync(pf, RT.serialize({ note: 'planted', ratchets: rs }));
  writeDoc([DYN, HND]); RT.write({ root: tree, file: pf }, RT.run({ root: tree, file: pf }));   // the baseline = the base commit's numbers
  const gate = (file) => { const p = cp.spawnSync(process.execPath, [CLI, 'ratchet', '--gate', '--file', file || pf, '--base', base, '--root', tree], { encoding: 'utf8', maxBuffer: 1 << 26 }); return { status: p.status, out: String(p.stdout || ''), err: String(p.stderr || '') }; };
  const glOf = g => (g.out.split('\n').find(l => /^§RATCHET_GATE /.test(l)) || g.err.trim().slice(0, 160));
  // R4 an unchanged tree is SAME, exit 0
  const r4 = gate(), R4 = r4.status === 0 && /same=2 better=0 worse=0/.test(r4.out); say(`  ${R4 ? 'PASS' : 'FAIL'} R4 an unchanged tree: exit ${r4.status} ${glOf(r4)}`);
  // R1 a run-time-built statement: WORSE, exit 1, WHERE names the file and its line
  const A1 = A0 + 'function byName(db, t) {\n  return db.exec("SELECT * FROM " + t);\n}\n'; fs.writeFileSync(path.join(tree, 'viewer', 'a.js'), A1);
  const l1 = A1.split('\n').findIndex(l => /"SELECT \* FROM " \+ t/.test(l)) + 1, r1 = gate();
  const R1 = r1.status === 1 && /code_dict_dynamic got WORSE/.test(r1.out) && new RegExp('viewer/a\\.js\\s+' + l1 + '\\s+byName\\s+a table name built at run time').test(r1.out);
  say(`  ${R1 ? 'PASS' : 'FAIL'} R1 a planted run-time-built statement (viewer/a.js:${l1}): exit ${r1.status}, WHERE row named=${new RegExp('viewer/a\\.js\\s+' + l1).test(r1.out)} · ${glOf(r1)}`);
  // R2 a new handle name: caught and named
  const A2 = A0 + 'function viaConn(conn) {\n  return conn.query("SELECT x FROM zz_t");\n}\n'; fs.writeFileSync(path.join(tree, 'viewer', 'a.js'), A2);
  const r2 = gate(), R2 = r2.status === 1 && /code_dict_handles got WORSE/.test(r2.out) && /a new database handle name: conn\.query/.test(r2.out);
  say(`  ${R2 ? 'PASS' : 'FAIL'} R2 a planted new handle name (conn.query): exit ${r2.status} · ${glOf(r2)}`);
  // red: a gate with no handle ratchet (totals only) lets R2 through
  const pf2 = path.join(tmp, 'totals_only.json'); fs.writeFileSync(pf2, RT.serialize({ note: 'no handle ratchet', ratchets: RT.load(pf).ratchets.filter(r => r.name !== 'code_dict_handles') })); const rr = gate(pf2), red = rr.status === 0 && R2 ? 1 : 0;
  say(`  ${red ? 'PASS' : 'FAIL'} red: a gate that skips the handle count passes the same tree (exit ${rr.status}): the handle ratchet is what caught R2`);
  // R3 --accept without --why refuses; with it the gate passes and the line keeps the reason
  const acc = args => cp.spawnSync(process.execPath, [CLI, 'ratchet', '--accept', 'code_dict_handles', ...args, '--file', pf, '--root', tree], { encoding: 'utf8' });
  const b0 = fs.readFileSync(pf, 'utf8'), n1 = acc([]), refused = n1.status === 1 && /refused: an acceptance needs its reason/.test(n1.stderr) && fs.readFileSync(pf, 'utf8') === b0;
  const n2 = acc(['--why', 'planted: a second driver on purpose']), line = RT.load(pf).ratchets.find(r => r.name === 'code_dict_handles'), r3 = gate();
  const R3 = refused && n2.status === 0 && line.why === 'planted: a second driver on purpose' && !!line.accepted_at && r3.status === 0;
  say(`  ${R3 ? 'PASS' : 'FAIL'} R3 --accept without --why refuses (bytes unchanged=${refused}); with it: ${(n2.stdout || n2.stderr).trim().slice(0, 140)}; the line holds why=${JSON.stringify(line.why)}; the gate then: exit ${r3.status}`);
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { /* temp */ }
  const planted = [R1, R2, R3, R4].filter(Boolean).length, whereRows = (R1 ? 1 : 0) + (R2 ? 1 : 0);
  const verdict = !measured ? 'INCONCLUSIVE' : (realOk && planted === 4 && red === 1) ? 'PASS' : 'FAIL';
  say(`§RATCHET_GATE_W gated=${gated} measured=${measured} worse_caught=${(R1 ? 1 : 0) + (R2 ? 1 : 0)}/2 where_rows=${whereRows} accepted_with_why=${R3 ? 'Y' : 'N'} accept_without_why_refused=${refused ? 'Y' : 'N'} planted=${planted}/4 red=${red}/1 verdict=${verdict}`);
  const li = process.argv.indexOf('--log'); if (li > 0) fs.writeFileSync(process.argv[li + 1], lines.join('\n') + '\n');
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
