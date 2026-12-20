#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-RATCHET (bim-compiler prompts/JASAD_ROADMAP.md C1). Read the log after every run: exit code is not evidence.
// Verdict line: §RATCHET_W ratchets= measured= not_measured= same= better= worse= planted= red= verdict=PASS|FAIL|INCONCLUSIVE.
// ISSUE THIS PROVES OR DISPROVES: "a number that may only fall rose and nothing said so", and its two quiet cousins: a ratchet whose command printed
//   nothing read as 0 (a pass that judged nothing), and --write locking a WORSE number in as the new baseline.
// PROVES: devtools/code-facts/ratchet.js C1, devtools/code-facts/ratchets.json, devtools/code-facts/code-facts.js ratchet
// POPULATION: every ratchet of THIS tree's devtools/code-facts/ratchets.json (N from the file); each `how` is run and must yield ONE number.
// Independent sides: each ratchet's number read again here from the command's own output with the ratchet's `read` (a plain regex pass, not ratchet.js);
//   the baseline file's bytes (sha256) before and after --write; the terminal verb spawned (exit code AND its § line).
// RED CONTROLS: a planted baseline one LOWER than now on a "down" ratchet is WORSE and the verb exits 1; a command that prints no number is FAIL, not 0;
//   --write on that WORSE value changes no byte; the contract's row sabotage.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..', '..', '..'), { Witness } = require(path.join(ROOT, 'witness_kit', 'contract')), RT = require(path.join(__dirname, '..', 'ratchet.js'));
const CLI = path.join(__dirname, '..', 'code-facts.js'), lines = [], say = l => { lines.push(l); console.log(l); };
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');

const res = RT.run({ root: ROOT }), st = res.stats;
for (const r of res.rows) say(`  §RATCHET_ROW ${r.Name} baseline=${r.Baseline} now=${r.Now} verdict=${r.Verdict}${r.Why ? ' (' + r.Why + ')' : ''}${r.Seconds ? ' seconds=' + r.Seconds : ''}`);
// the independent read: run each distinct command again and take the number with the ratchet's own regex, here
const doc = RT.load(), outs = new Map(), again = [];
for (const r of doc.ratchets) { if (/^manual:/.test(r.how)) continue;
  if (!outs.has(r.how)) { const p = cp.spawnSync('sh', ['-c', r.how], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28, env: Object.assign({}, process.env, { RATCHET_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'cfratchet-again-')) }) }); outs.set(r.how, String(p.stdout || '') + '\n' + String(p.stderr || '')); }
  const mm = [...outs.get(r.how).matchAll(new RegExp(r.read, 'gm'))], ms = mm.map(m => +m[1]), lastM = mm[mm.length - 1];
  again.push({ name: r.name, n: ms.length, v: r.ratio ? (lastM ? Math.round(10000 * +lastM[2] / +lastM[1]) / 100 : NaN) : r.sum ? ms.reduce((a, x) => a + x, 0) : ms[ms.length - 1] }); }
const pop = res.rows.filter(r => r.Verdict !== 'NOT MEASURED').map(r => { const a = again.find(x => x.name === r.Name) || {}; return { name: r.Name, now: r.Now, verdict: r.Verdict, again: a.v, prints: a.n || 0, baseline: r.Baseline }; });
for (const r of pop) if (r.verdict === 'FAIL' || typeof r.now !== 'number' || !r.prints || r.now !== r.again) say(`  §RATCHET_ODD ${r.name} now=${r.now} again=${r.again} prints=${r.prints} verdict=${r.verdict}`);
const Row = { type: 'object', required: ['name', 'verdict'], properties: { name: { type: 'string', minLength: 3 } } };
const w = Witness('RATCHET').population(() => pop).schema(Row)
  .invariant('every `how` ran and yielded a number (none FAIL, none read as 0 from nothing)', rs => rs.every(r => r.verdict !== 'FAIL' && typeof r.now === 'number' && r.prints > 0))
  .invariant('the number = the same command\'s output read again with the ratchet\'s regex here', rs => rs.every(r => r.now === r.again))
  .invariant('every measured ratchet has a baseline, and none is WORSE on this tree', rs => rs.every(r => r.baseline != null && r.verdict !== 'WORSE' && r.verdict !== 'NO BASELINE'))
  .redControl(rs => { rs[0].verdict = 'FAIL'; return rs; }).run(say);
const manual = res.rows.filter(r => r.Verdict === 'NOT MEASURED'), manualOk = manual.every(r => r.Now == null);   // J2: a NOT MEASURED line may keep an earlier baseline (the benchmark doc's), never a guessed Now
say(`  ${manualOk ? 'PASS' : 'FAIL'} ${manual.length} manual ratchet(s) reported NOT MEASURED with no Now value guessed: ${manual.map(r => r.Name).join(', ')}`);

// planted baselines: every case known
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cfratchet-')), pf = path.join(tmp, 'ratchets.json'), side = path.join(tmp, 'side.json');
fs.writeFileSync(side, JSON.stringify({ zz_bytes: 100, measured: '2026-01-01' }) + '\n');
const P = (name, how, value, direction, extra) => Object.assign({ name, what: 'planted', how, read: '^§ZZ .*?\\bn=(\\d+)', value, direction, tolerance: 0, measured_at: 'planted' }, extra || {});
const plantedDoc = [
  P('down_same', 'echo "§ZZ n=5"', 5, 'down'),
  P('down_better', 'echo "§ZZ n=5"', 6, 'down'),
  P('up_better', 'echo "§ZZ n=5"', 4, 'up'),
  P('pointed_better', 'echo "§ZZ n=90"', null, 'down', { baseline: side + '#zz_bytes', tolerance: '1%' }),
  P('pointed_within', 'echo "§ZZ n=100"', null, 'down', { baseline: side + '#zz_bytes', tolerance: '1%' }),
  P('manual_one', 'manual: a browser run', null, 'down'),
];
const writePlanted = extra => fs.writeFileSync(pf, RT.serialize({ note: 'planted', ratchets: plantedDoc.concat(extra || []) }));
const verb = args => cp.spawnSync(process.execPath, [CLI, 'ratchet', '--file', pf, ...args], { cwd: ROOT, encoding: 'utf8' });
// (pointed baselines are files relative to root: give them as absolute paths through a root of '/')
const runP = () => RT.run({ root: '/', file: pf });
writePlanted(); let r1 = runP(); const v = n => (r1.rows.find(x => x.Name === n) || {}).Verdict;
const checks = [['SAME / BETTER (down) / BETTER (up) / a pointed baseline BETTER and within 1% / manual', v('down_same') === 'SAME' && v('down_better') === 'BETTER' && v('up_better') === 'BETTER' && v('pointed_better') === 'BETTER' && v('pointed_within') === 'SAME' && v('manual_one') === 'NOT MEASURED']];
// --write moves the BETTER values in (its own value and the pointed file's key), and nothing else
const t0 = sha(pf); r1 = runP(); const moved = RT.write({ root: '/', file: pf }, r1), after = RT.load(pf).ratchets, sideAfter = JSON.parse(fs.readFileSync(side, 'utf8'));
checks.push(['--write moves exactly the BETTER values in (down_better 6->5, up_better 4->5, the pointed file 100->90), the SAME ones stay', moved.sort().join(',') === 'down_better,pointed_better,up_better' && after.find(x => x.name === 'down_better').value === 5 && after.find(x => x.name === 'up_better').value === 5 && sideAfter.zz_bytes === 90 && after.find(x => x.name === 'down_same').value === 5 && sha(pf) !== t0]);
// red 1: a baseline one LOWER than now on a down ratchet is WORSE, and the verb exits 1 with its line
fs.writeFileSync(pf, RT.serialize({ note: 'planted', ratchets: [plantedDoc[0], P('down_worse', 'echo "§ZZ n=5"', 4, 'down')] })); const vr = verb([]), red1 = vr.status === 1 && /\bdown_worse\b.*\bWORSE\b/.test(vr.stdout) && /^§RATCHET .*\bworse=1\b.*verdict=FAIL/m.test(vr.stdout);
say(`  ${red1 ? 'PASS' : 'FAIL'} red: a baseline one lower than now on a "down" ratchet is WORSE, exit ${vr.status}: ${(vr.stdout.split('\n').find(l => /^§RATCHET /.test(l)) || '-')}`);
// red 2: --write on that WORSE value changes no byte of the baseline (and of the pointed file)
const b0 = sha(pf), s0 = sha(side), vw = verb(['--write']), red2 = sha(pf) === b0 && sha(side) === s0 && vw.status === 1;
say(`  ${red2 ? 'PASS' : 'FAIL'} red: --write with a WORSE value changes no byte of the baseline (exit ${vw.status})`);
// red 3: a command that prints no number is FAIL, not 0
writePlanted([P('prints_nothing', 'echo "nothing here"', 0, 'down')]); const r3 = runP(), red3 = (r3.rows.find(x => x.Name === 'prints_nothing') || {}).Verdict === 'FAIL' && r3.stats.failed === 1 && /verdict=FAIL/.test(RT.line(r3.stats));
say(`  ${red3 ? 'PASS' : 'FAIL'} red: a command that prints no number is FAIL (not 0): ${RT.line(r3.stats)}`);
let pOk = 0; for (const [label, ok] of checks) { say((ok ? '  PASS ' : '  FAIL ') + 'planted: ' + label); if (ok) pOk++; }
try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { /* temp */ }

// J3 the scorecard: one row per line of the baseline file, every NOT MEASURED shown as such. RED: a scorecard that prints 0 for a never-measured number.
const card = RT.scorecard(res, doc), cardOk = card.length === doc.ratchets.length && card.filter(r => r.Verdict === 'NOT MEASURED').every(r => r.Now === 'NOT MEASURED') && card.every(r => r.Kind === 'Scalable' || r.Kind === 'Sustainable');
const zeroCard = card.map(r => r.Verdict === 'NOT MEASURED' ? Object.assign({}, r, { Now: 0 }) : r), red4 = !(zeroCard.filter(r => r.Verdict === 'NOT MEASURED').every(r => r.Now === 'NOT MEASURED'));
say(`  ${cardOk ? 'PASS' : 'FAIL'} J3 scorecard: rows=${card.length} ratchets=${doc.ratchets.length} not_measured shown as such=${card.filter(r => r.Now === 'NOT MEASURED').length} (scalable=${card.filter(r => r.Kind === 'Scalable').length} sustainable=${card.filter(r => r.Kind === 'Sustainable').length})`);
say(`  ${red4 ? 'PASS' : 'FAIL'} J3 red: a scorecard printing 0 for a never-measured number is refused`);
const red = (w.lines.some(l => /PASS redControl-detected/.test(l)) ? 1 : 0) + (red1 ? 1 : 0) + (red2 ? 1 : 0) + (red3 ? 1 : 0) + (red4 ? 1 : 0);
const verdict = !st.measured ? 'INCONCLUSIVE' : (w.fail === 0 && manualOk && cardOk && pOk === checks.length && red === 5) ? 'PASS' : 'FAIL';
say(RT.line(st));
say(`§RATCHET_W ratchets=${st.ratchets} measured=${st.measured} not_measured=${st.not_measured} same=${st.same} better=${st.better} worse=${st.worse} planted=${pOk}/${checks.length} scorecard_rows=${card.length} red=${red}/5 verdict=${verdict}`);
const li = process.argv.indexOf('--log'); if (li > 0) fs.writeFileSync(process.argv[li + 1], lines.join('\n') + '\n');
process.exit(verdict === 'PASS' ? 0 : 1);
