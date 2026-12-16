#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — W-RVT-FEEDBACK. SCOPE: bim-compiler prompts/RVT_LANE.md §RVT-PARITY §4 + §6 step 3. Read the log after EVERY run; exit 0 is not evidence.
// ISSUE IT EXPOSES: a Revit user's answer ("it opened", "it asked to repair", "Mark is not what you wrote") must move ONLY the table rows that cite the file they opened, with the
//   answer kept in the row's evidence, and must be unable to move anything on a record that is contradictory, incomplete, about a file we never wrote, or already applied.
//   F1 CLEAN → revit_opened, ONE cell, every other cell byte-equal, the consumer (decide) now applies at min=revit_opened   F2 WARNING/REPAIR → revit_refused (applies at no threshold)
//   F3 VALUE-MISMATCH (opened, Mark not as written) → revit_refused   F4 UPGRADE-ONLY prompt on a newer Revit is still clean   F5 IDEMPOTENT (same record twice → refused)
//   F6 CLI (dry run writes nothing; --write writes; the result still passes validate + evidenceGaps)
//   R1 unknown file · R2 contradictory (opened_ok + error) · R3 contradictory (dialog_kind none + text) · R4 incomplete (no mark_seen) · R5 cell not proven · R6 malformed sha · R7 a name-less reporter
//   Each R must be REFUSED and leave the table byte-equal: a witness that cannot refuse is not a witness. Every line says revit=not_opened for OUR checks: the records here are SYNTHETIC test answers.
// usage: node modeller/tests/witness_rvt_feedback.js > log 2>&1
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const Cap = require(path.join(ROOT, 'modeller', 'rvt_capability.js'));
const LIVE = JSON.parse(fs.readFileSync(path.join(ROOT, 'modeller', 'rvt_write_capability.json'), 'utf8'));
// BASELINE (decision 9: a feedback record is data, applying one must not break this witness): every case below starts from the table with the person-feedback verdicts taken back out.
const baseline = t => { const b = JSON.parse(JSON.stringify(t)); for (const c of b.cells) { if (!(c.evidence || []).some(e => e.feedback_id)) continue; c.evidence = c.evidence.filter(e => !e.feedback_id); if (c.status === 'revit_opened' || c.status === 'revit_refused') c.status = 'two_reader_proven'; } return b; };
const TABLE = baseline(LIVE);
const SHA = '67c806a19af3dd2e9453bce8f0024b7192b5683ecdd4dac7987f094c0c567557';
let fail = 0, inconclusive = 0, judged = 0;
const say = s => console.log(s), J = o => JSON.stringify(o), clone = o => JSON.parse(J(o));
const check = (id, issue, ok, d) => { if (ok === null) { inconclusive++; say('INCONCLUSIVE ' + id + ' | ' + issue + ' | ' + d); return; } judged++; if (!ok) fail++; say((ok ? 'PASS ' : 'FAIL ') + id + ' | ' + issue + ' | ' + d); };
const rec = over => Object.assign({ format: 'bimootb.rvtfeedback', version: 1, file_sha256: SHA, reporter: 'bim_colleague', date: '2026-12-17', revit_release: '2024', opened_ok: true, dialog_kind: 'none', dialog_text: '', mark_seen: 'W-01', audit_messages: '', saveas_ok: true, notes: '' }, over || {});
const q = { op_kind: 'GEOM_PARAM', element_class: 'IfcWindow', param: 'ALL_MODEL_MARK', revit_release: '2024', engine: 'rvtio' };
const atMin = (t, m) => Cap.decide(Object.assign({}, t, { min_status_to_apply: m }), q);
const ID = c => c.repeat(64).slice(0, 64);
// which cells differ between two tables (by index): the witness's "moved ONLY the cited rows" ruler
const diffCells = (a, b) => a.cells.map((c, i) => J(c) === J(b.cells[i]) ? null : i).filter(i => i !== null);

const winIdx = TABLE.cells.findIndex(c => (c.evidence || []).some(x => x.file_sha256 === SHA));
say(`§RVT_FEEDBACK_INPUT cells=${TABLE.cells.length} cell_citing_the_written_file=${winIdx} revit=synthetic_answers_on_a_baseline_table (live table feedback_cells=${LIVE.cells.filter(c => (c.evidence || []).some(e => e.feedback_id)).length})`);
check('F0 SETUP', 'exactly one cell cites the written test file (sha256), so a record about it can move one row', TABLE.cells.filter(c => (c.evidence || []).some(x => x.file_sha256 === SHA)).length === 1, `cell=${winIdx}`);

// F1
const o1 = Cap.applyFeedback(TABLE, rec(), { id: ID('a') });
check('F1 CLEAN', 'a clean open moves the one cited cell to revit_opened, nothing else, keeps the answer in evidence, and the consumer then applies at min=revit_opened',
  o1.ok && J(diffCells(TABLE, o1.table)) === J([winIdx]) && o1.table.cells[winIdx].status === 'revit_opened' && /OPENED/.test(o1.table.cells[winIdx].evidence.slice(-1)[0].verdict) && atMin(o1.table, 'revit_opened').apply === true && atMin(TABLE, 'revit_opened').apply === false,
  `ok=${o1.ok} moved=${J(diffCells(TABLE, o1.table))} status=${o1.table.cells[winIdx].status} applies_at_revit_opened=${atMin(o1.table, 'revit_opened').apply} before=${atMin(TABLE, 'revit_opened').apply}`);
check('F1b SOURCE-UNTOUCHED', 'applyFeedback never mutates the table it was given', J(TABLE) === J(baseline(JSON.parse(fs.readFileSync(path.join(ROOT, 'modeller', 'rvt_write_capability.json'), 'utf8')))), 'input table equals the file');
// F2
for (const k of ['warning', 'repair']) {
  const o = Cap.applyFeedback(TABLE, rec({ dialog_kind: k, dialog_text: 'Revit found problems and offered to ' + k }), { id: ID(k === 'warning' ? 'b' : 'c') });
  const d = Cap.decide(Object.assign({}, o.table, { min_status_to_apply: 'untested' }), q);
  check('F2 ' + k.toUpperCase(), 'opened with a ' + k + ' → revit_refused: applies at NO threshold, reason capability:revit_refused', o.ok && o.table.cells[winIdx].status === 'revit_refused' && d.apply === false && d.reason === 'capability:revit_refused' && J(diffCells(TABLE, o.table)) === J([winIdx]), `status=${o.ok && o.table.cells[winIdx].status} apply_even_at_untested=${d.apply} reason=${d.reason}`);
}
const oAud = Cap.applyFeedback(TABLE, rec({ audit_messages: '3 elements repaired' }), { id: ID('d') });
check('F2 AUDIT', 'a clean open but audit messages → revit_refused', oAud.ok && oAud.table.cells[winIdx].status === 'revit_refused', `status=${oAud.ok && oAud.table.cells[winIdx].status} why=${oAud.ok && oAud.changes[0].why}`);
const oSave = Cap.applyFeedback(TABLE, rec({ saveas_ok: false }), { id: ID('e') });
check('F2 SAVEAS', 'a clean open but Save As fails → revit_refused', oSave.ok && oSave.table.cells[winIdx].status === 'revit_refused', `status=${oSave.ok && oSave.table.cells[winIdx].status}`);
// F3
const o3 = Cap.applyFeedback(TABLE, rec({ mark_seen: '93' }), { id: ID('f') });
check('F3 VALUE-MISMATCH', 'it opened but Mark is still the old value → revit_refused (the write did not take), the reason names both values', o3.ok && o3.table.cells[winIdx].status === 'revit_refused' && /93/.test(o3.changes[0].why) && /W-01/.test(o3.changes[0].why), `status=${o3.ok && o3.table.cells[winIdx].status} why=${o3.ok && o3.changes[0].why}`);
// F4
const o4 = Cap.applyFeedback(TABLE, rec({ revit_release: '2026', dialog_kind: 'upgrade', dialog_text: 'Upgrade model to Revit 2026' }), { id: ID('1') });
check('F4 UPGRADE-ONLY', 'a newer Revit\'s upgrade prompt is not a warning: still revit_opened, and the evidence says which Revit', o4.ok && o4.table.cells[winIdx].status === 'revit_opened' && o4.table.cells[winIdx].evidence.slice(-1)[0].opened_in === '2026', `status=${o4.ok && o4.table.cells[winIdx].status} opened_in=${o4.ok && o4.table.cells[winIdx].evidence.slice(-1)[0].opened_in}`);
// F5
const o5 = Cap.applyFeedback(o1.table, rec(), { id: ID('a') });
check('F5 IDEMPOTENT', 'the same record applied twice is refused the second time and changes nothing', !o5.ok && o5.reason === 'already_applied' && J(o5.table) === J(o1.table), `ok=${o5.ok} reason=${o5.reason}`);

// F6 CLI on temp copies
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rvtfb-')), tp = path.join(tmp, 'table.json'), fp = path.join(tmp, 'fb.json');
fs.writeFileSync(tp, JSON.stringify(TABLE, null, 1) + '\n'); fs.writeFileSync(fp, JSON.stringify(rec()));
const run = extra => cp.spawnSync('node', [path.join(ROOT, 'scripts', 'rvt_feedback_apply.js'), fp, '--table', tp].concat(extra || []), { encoding: 'utf8' });
const before = fs.readFileSync(tp, 'utf8'), dry = run(), afterDry = fs.readFileSync(tp, 'utf8'), wr = run(['--write']), afterWr = JSON.parse(fs.readFileSync(tp, 'utf8')), again = run(['--write']);
say('  cli dry : ' + dry.stdout.trim().split('\n').pop()); say('  cli write: ' + wr.stdout.trim().split('\n').pop()); say('  cli again: ' + again.stdout.trim().split('\n').pop());
const gaps = Cap.evidenceGaps(afterWr, () => true);   // refs not re-resolved here (W-RVT-CAPABILITY does that); structure + verdicts are
check('F6 CLI', 'dry run writes nothing, --write moves the one row, a second --write is refused (exit 1), and the written table still passes validate + evidence',
  dry.status === 0 && before === afterDry && wr.status === 0 && afterWr.cells[winIdx].status === 'revit_opened' && again.status === 1 && /already_applied/.test(again.stdout) && Cap.validate(afterWr).length === 0 && gaps.length === 0,
  `dry_exit=${dry.status} unchanged=${before === afterDry} write_exit=${wr.status} status=${afterWr.cells[winIdx].status} again_exit=${again.status} validate=${Cap.validate(afterWr).length} evidence_gaps=${gaps.length}`);

// RED controls: each must be REFUSED with the named reason AND leave the table byte-equal
const red = (id, issue, over, reason, tbl) => { const T = tbl || TABLE, o = Cap.applyFeedback(T, rec(over), { id: ID('9') }); check(id, 'RED: ' + issue, !o.ok && o.reason === reason && J(o.table) === J(T), `ok=${o.ok} reason=${o.reason} (want ${reason}) table_unchanged=${J(o.table) === J(T)}`); };
red('R1', 'a file the table never cited → unknown_file', { file_sha256: 'f'.repeat(64) }, 'unknown_file');
red('R2', 'opened_ok=true with a Revit error dialog → contradictory', { dialog_kind: 'error', dialog_text: 'cannot open' }, 'contradictory');
red('R3', 'dialog_kind=none yet dialog text present → contradictory', { dialog_kind: 'none', dialog_text: 'some warning appeared' }, 'contradictory');
red('R4', 'opened_ok=true with no mark_seen → incomplete', { mark_seen: null }, 'incomplete');
red('R5', 'a cell the two readers never proved cannot be lifted by a person → cell_not_proven', {}, 'cell_not_proven', (t => { t.cells[winIdx].status = 'untested'; return t; })(clone(TABLE)));
red('R6', 'a malformed sha256 → schema', { file_sha256: 'xyz' }, 'schema');
red('R7', 'no reporter role → schema', { reporter: '' }, 'schema');

fs.rmSync(tmp, { recursive: true, force: true });
const verdict = fail > 0 ? 'FAIL' : (inconclusive > 0 ? 'INCONCLUSIVE' : 'PASS');
say(`§W_RVT_FEEDBACK_VERDICT judged=${judged} fail=${fail} inconclusive=${inconclusive} revit=synthetic_answers_on_a_baseline_table verdict=${verdict}`);
process.exitCode = fail > 0 ? 1 : (inconclusive > 0 ? 2 : 0);
