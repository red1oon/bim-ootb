#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — W-RVT-CAPABILITY. SCOPE: bim-compiler prompts/RVT_LANE.md §RVT-PARITY §2 + §6 step 1. Read the log after EVERY run; exit 0 is not evidence.
// ISSUE IT EXPOSES: "write-back works" was claimed from one window's Mark while the Modeller logs ~39 kinds of edit. This witness judges the CONTROL TABLE
//   (modeller/rvt_write_capability.json) that every consumer will obey: is it well-formed, does it cover EVERY edit kind the Modeller can commit (the denominator),
//   does every claim above `untested` carry GREEN evidence that resolves to a real section, and does a change of Revit's verdict move ONLY a row (no code).
//   K1 SCHEMA · K2 REGISTRY (the denominator was really read) · K3 COVERAGE (a kind with no row = a hole) · K4 EVIDENCE · K5 DECIDE · K6 FEEDBACK-IS-DATA
//   R1-R5 RED controls: the same checks run on deliberately broken tables and MUST say WRONG (a witness that cannot fail is not a witness).
// Data level only. Every result line says revit=not_opened until a person's feedback record is in the table, then it counts those cells: nothing here proves Revit accepts a file (RVT_LANE §RVT-PARITY §3).
// usage: node modeller/tests/witness_rvt_capability.js > log 2>&1      (env BIMC_DIR = bim-compiler checkout, default ~/bim-compiler: resolves the evidence refs)
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const Cap = require(path.join(ROOT, 'modeller', 'rvt_capability.js'));
const LIVE = JSON.parse(fs.readFileSync(path.join(ROOT, 'modeller', 'rvt_write_capability.json'), 'utf8'));
// BASELINE (RVT_LANE §RVT-PARITY decision 9: Revit's answer is DATA, so adding a feedback record must never need a witness edit): the synthetic K5 / K6 / R cases below run on the table with
// every person-feedback verdict taken back out (feedback evidence dropped, revit_opened / revit_refused -> two_reader_proven). K1-K4 and the parity line judge the LIVE table as shipped.
const baseline = t => { const b = JSON.parse(JSON.stringify(t)); for (const c of b.cells) { const had = (c.evidence || []).some(e => e.feedback_id); if (!had) continue; c.evidence = c.evidence.filter(e => !e.feedback_id); if (c.status === 'revit_opened' || c.status === 'revit_refused') c.status = 'two_reader_proven'; } return b; };
const TABLE = baseline(LIVE);
const fbCells = LIVE.cells.filter(c => (c.evidence || []).some(e => e.feedback_id)), nOpened = LIVE.cells.filter(c => c.status === 'revit_opened').length, nRefused = LIVE.cells.filter(c => c.status === 'revit_refused').length;
const REVIT = nOpened + nRefused === 0 ? 'not_opened' : `person_verdicts opened_cells=${nOpened} refused_cells=${nRefused}`;
const BIMC = process.env.BIMC_DIR || path.join(process.env.HOME || '', 'bim-compiler');
let fail = 0, inconclusive = 0, judged = 0;
const say = s => console.log(s);
const clone = o => JSON.parse(JSON.stringify(o));
// check(id, issue, ok, detail): ok true = PASS, false = FAIL, null = INCONCLUSIVE (nothing was judged)
const check = (id, issue, ok, d) => { if (ok === null) { inconclusive++; say('INCONCLUSIVE ' + id + ' | ' + issue + ' | ' + d); return; } judged++; if (!ok) fail++; say((ok ? 'PASS ' : 'FAIL ') + id + ' | ' + issue + ' | ' + d); };

// ---- the denominator: every edit kind the Modeller can commit, read from the three places that name them (never a hand list)
function registry() {
  const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const h = rd('modeller/modeller_history.js'), k = rd('modeller/bonsai_kernel.js');
  const A = [...((/var OP_TYPES = \{([\s\S]*?)\};/.exec(h) || [])[1] || '').matchAll(/'([A-Z0-9_]+)'\s*:/g)].map(m => m[1]);
  const W = [...((/_WORKER_OPS:\s*new Set\(\[([\s\S]*?)\]\)/.exec(k) || [])[1] || '').matchAll(/'([A-Z0-9_]+)'/g)].map(m => m[1]);
  const C = [...k.matchAll(/^\s*case '([A-Z0-9_]+)':/gm)].map(m => m[1]);
  const ok = s => /^(GEOM|STR|MEP|DISC)_[A-Z0-9_]+$/.test(s);
  const nonEdit = new Set(LIVE.non_edit_kinds || []);
  const named = new Set([...A, ...W, ...C]), extra = new Set();
  fs.readdirSync(path.join(ROOT, 'modeller')).filter(f => /\.js$/.test(f)).forEach(f => {
    for (const m of rd('modeller/' + f).matchAll(/'((?:GEOM|STR|MEP|DISC)_[A-Z0-9_]+)'/g)) if (!named.has(m[1]) && !nonEdit.has(m[1])) extra.add(m[1]);
  });
  // the denominator = the three registries PLUS every kind-like literal found in modeller/*.js (a kind that is committed somewhere but listed nowhere is still an edit kind)
  const kinds = [...new Set([...A, ...W, ...C, ...extra].filter(ok))].filter(s => !nonEdit.has(s));
  return { kinds, sources: { history: A.length, worker: W.length, fold_cases: C.length }, extra: [...extra].sort() };
}
// ---- evidence refs 'prompts/<FILE>.md §SECTION' must resolve in bim-ootb's own prompts/ or the bim-compiler checkout (or its origin/master); null = could not check
const _txt = {};
function resolve(file, sec) {
  if (!(file in _txt)) {
    let t = null;
    // the RVT lane's MASTER copy moved to bim-ootb prompts/ (RVT_LANE.md, 2026-12-18): a ref is looked up here first, then in bim-compiler
    try { const own = fs.readFileSync(path.join(__dirname, '..', '..', file), 'utf8'); if (own.indexOf(sec) >= 0) t = own; } catch (e) { }
    if (t == null) try { t = fs.readFileSync(path.join(BIMC, file), 'utf8'); } catch (e) { }
    if (t == null || t.indexOf(sec) < 0) { try { const g = cp.execFileSync('git', ['-C', BIMC, 'show', 'origin/master:' + file], { encoding: 'utf8', maxBuffer: 1 << 28 }); if (g) t = g; } catch (e) { } }
    _txt[file] = t;
  }
  return _txt[file] == null ? null : _txt[file].indexOf(sec) >= 0;
}

const R = registry();
say(`§RVT_CAP_REGISTRY edit_kinds=${R.kinds.length} history=${R.sources.history} worker=${R.sources.worker} fold_cases=${R.sources.fold_cases} cells=${LIVE.cells.length} min_status_to_apply=${LIVE.min_status_to_apply} feedback_cells=${fbCells.length} revit=${REVIT}`);
say(`§RVT_CAP_SCAN found_by_literal_scan_only=${R.extra.length} ${R.extra.join(',')}   (in the denominator; named by none of the three registries: a registry gap to close)`);

// K1
const verr = Cap.validate(LIVE);
check('K1', 'the table is well-formed (header, ladder, statuses, a note on every row)', verr.length === 0, verr.length ? verr.slice(0, 3).join(' ; ') : 'errors=0');
// K2
check('K2', 'the denominator was really read (a moved registry must not turn K3 into a vacuous 0 holes)', R.kinds.length >= 25 ? true : null,
  `edit_kinds=${R.kinds.length} (need >= 25; below that the sources moved: fix registry(), do not trust K3)`);
// K3
const cov = Cap.coverage(LIVE, R.kinds);
check('K3', 'every edit kind the Modeller can commit has a row (a kind without one is a hole, never a pass)', R.kinds.length >= 25 ? cov.holes.length === 0 : null,
  `covered=${cov.covered}/${cov.total} holes=${cov.holes.join(',') || 'none'}`);
// K4
const gaps = Cap.evidenceGaps(LIVE, resolve);
const gapsReal = gaps.slice();
check('K4', 'every claim above `untested` carries GREEN evidence whose § resolves in prompts/', gapsReal.length === 0 ? (gaps.unresolved > 0 ? null : true) : false,
  `gaps=${gapsReal.length}${gapsReal.length ? ' : ' + gapsReal.slice(0, 2).join(' ; ') : ''} unresolved_refs=${gaps.unresolved} BIMC=${BIMC}`);
// K5
const D = (q, t) => Cap.decide(t || TABLE, q);
const win = { op_kind: 'GEOM_PARAM', element_class: 'IfcWindow', param: 'ALL_MODEL_MARK', revit_release: '2024', engine: 'rvtio' };
const cases = [
  ['window Mark, release 2024, rvtio → apply', D(win).apply === true && D(win).status === 'two_reader_proven'],
  ['same, release 2025 (never proven for Mark there) → not applied', D(Object.assign({}, win, { revit_release: '2025' })).apply === false],
  ['door Mark → applied on 2024, 2025 and 2026, not on 2023 (§RVT-DOOR-MARK)', ['2023', '2024', '2025', '2026'].every(r => D({ op_kind: 'GEOM_PARAM', element_class: 'IfcDoor', param: 'ALL_MODEL_MARK', revit_release: r, engine: 'rvtio' }).apply === (r !== '2023'))],
  ['door Comments and wall Mark → applied on 2024 and 2026, not on 2025', ['2024', '2025', '2026'].every(r => [['IfcDoor', 'ALL_MODEL_INSTANCE_COMMENTS'], ['IfcWallStandardCase', 'ALL_MODEL_MARK']].every(q => D({ op_kind: 'GEOM_PARAM', element_class: q[0], param: q[1], revit_release: r, engine: 'rvtio' }).apply === (r !== '2025')))],
  ['wall height → engine_refuses', (d => d.apply === false && d.status === 'engine_refuses')(D({ op_kind: 'GEOM_PARAM', element_class: 'IfcWallStandardCase', param: 'WALL_USER_HEIGHT_PARAM', engine: 'rvtio' }))],
  ['move through rvtio → engine_refuses (rvtio_unsupported)', (d => d.apply === false && d.reason === 'capability:engine_refuses')(D({ op_kind: 'GEOM_MOVE', engine: 'rvtio' }))],
  ['move through another engine → untested, not applied', (d => d.apply === false && d.status === 'untested')(D({ op_kind: 'GEOM_MOVE', engine: 'record_writer' }))],
  ['a walked plumbing fixture, under both names a reader gives it → applied on 2025, not on 2024 (§RVT-CLASS-RENAMED)', ['IfcSanitaryTerminal', 'IfcFlowTerminal'].every(c => D({ op_kind: 'GEOM_INSERT', element_class: c, revit_release: '2025', engine: 'rvt-vault' }).apply === true && D({ op_kind: 'GEOM_INSERT', element_class: c, revit_release: '2024', engine: 'rvt-vault' }).apply === false)],
  ['a kind the table never heard of → hole, not applied', (d => d.apply === false && d.hole === true)(D({ op_kind: 'GEOM_NEVER_HEARD_OF' }))],
  ['release not yet read → the answer says so, the row still answers', (d => d.unknown_keys === true)(D(Object.assign({}, win, { revit_release: null })))],
];
check('K5', 'decide() answers the measured cells, the refusals and the holes as recorded', cases.every(c => c[1]), cases.map(c => (c[1] ? 'ok' : 'WRONG:' + c[0])).join(' | '));
// K6 feedback is data: the SAME module, a different table, a different answer
const t1 = clone(TABLE); t1.cells.find(c => c.element_class === 'IfcWindow' && c.param === 'ALL_MODEL_MARK').status = 'revit_refused';
const t2 = clone(TABLE); t2.min_status_to_apply = 'revit_opened';
const t3 = clone(t2); t3.cells.find(c => c.element_class === 'IfcWindow' && c.param === 'ALL_MODEL_MARK').status = 'revit_opened';
const f6 = [D(win, t1).apply === false && D(win, t1).reason === 'capability:revit_refused', D(win, t2).apply === false, D(win, t3).apply === true];
check('K6', 'Revit\'s verdict moves ONE row / ONE header value and nothing else (refused → blocked; threshold raised → blocked; opened + raised → applies)', f6.every(Boolean),
  `revit_refused_blocks=${f6[0]} threshold_raised_blocks=${f6[1]} opened_row_applies=${f6[2]}`);
// parity line: the X of N this lane reports (engine rvtio; best cell per kind)
const P = Cap.parity(LIVE, R.kinds, { engine: 'rvtio' });
say(`§RVT_PARITY engine=rvtio kinds_with_an_applicable_cell=${P.apply}/${P.total} by_status=${JSON.stringify(P.by_status)} revit=${REVIT}`);
// §RVT-ONE-APPLY (bim-ootb prompts/RVT_LANE.md): the instrument's one apply path = set_param by RvtIO + move / retype / delete by rvt-vault: a kind counts when either engine's best cell applies
{ const PV = Cap.parity(LIVE, R.kinds, { engine: 'rvt-vault' }), one = R.kinds.filter(k => ['two_reader_proven', 'revit_opened'].indexOf(P.kinds[k]) >= 0 || ['two_reader_proven', 'revit_opened'].indexOf(PV.kinds[k]) >= 0);
  say(`§RVT_PARITY engine=rvt-vault+rvtio kinds_with_an_applicable_cell=${one.length}/${R.kinds.length} kinds=${one.join(',')} revit=${REVIT}`); }
check('K7', 'the parity count is arithmetic-consistent (every kind lands in exactly one status bucket)', Object.values(P.by_status).reduce((a, b) => a + b, 0) === P.total, `buckets_sum=${Object.values(P.by_status).reduce((a, b) => a + b, 0)} total=${P.total}`);

// K8 (§RVT-CLASS-RENAMED): the table addresses an element by the class the READER gives it. When a new pin renames a class, the row still reads "proven" and the page answers "untested"
//    for every element (11 walked fixtures, live 2026-12-26 to 2026-12-31). So each proven row must name at least one class the pinned reader writes. env RVT_RS_SRC = the reader's source tree;
//    A class only a family's own "Export to IFC As" can bring (revit_class "Ifc…") does not count.
//    without it nothing is judged and the line says so (CI holds no reader source). Run it at every pin move.
const deadRows = (t, written) => t.cells.filter(c => c.element_class && ['two_reader_proven', 'revit_opened'].indexOf(c.status) >= 0 && !c.element_class.split('|').some(k => written.has(k.toUpperCase().replace('STANDARDCASE', '')))).map(c => `${c.op_kind}/${c.element_class}`);
{ const f = process.env.RVT_RS_SRC && path.join(process.env.RVT_RS_SRC, 'src', 'ifc', 'category_map.rs');
  if (!f || !fs.existsSync(f)) say('§RVT_CAP_READER_CLASSES not judged: RVT_RS_SRC names no reader source');
  else { const written = new Set([...fs.readFileSync(f, 'utf8').matchAll(/revit_class:\s*"(?!Ifc)[^"]+",\s*ifc_type:\s*"(IFC[A-Z0-9]+)"/g)].map(m => m[1])), dead = deadRows(LIVE, written);
    check('K8', 'every proven row names a class the pinned reader writes', written.size < 20 ? null : dead.length === 0, `classes_in_the_reader_map=${written.size} dead_rows=${dead.join(',') || 'none'}`);
    const b = clone(LIVE); b.cells.find(c => c.op_kind === 'GEOM_INSERT' && c.status === 'two_reader_proven').element_class = 'IfcSanitaryTerminal';
    check('R6', 'RED: the row as it stood on 2026-12-31 → K8 must name it', deadRows(b, written).length === 1, `dead_rows=${deadRows(b, written).join(',')}`); } }

// ---- RED controls: each broken table must be caught by the check it targets
const red = (id, issue, caught) => check(id, 'RED: ' + issue, caught === null ? null : caught, caught === null ? 'could not run' : (caught ? 'the check said WRONG as it must' : 'the check said CLEAN on a broken table: the witness cannot fail'));
{ const b = clone(TABLE); b.cells = b.cells.filter(c => c.op_kind !== 'GEOM_ROTATE'); red('R1', 'a registry kind loses its row → K3 must report a hole', Cap.coverage(b, R.kinds).holes.indexOf('GEOM_ROTATE') >= 0); }
{ const b = clone(TABLE); b.cells.find(c => c.status === 'two_reader_proven').evidence = []; red('R2', 'a proven row with no evidence → K4 must flag it', Cap.evidenceGaps(b, resolve).length >= 1); }
{ const b = clone(TABLE); b.cells.find(c => c.status === 'two_reader_proven').status = 'two_reader_provn'; red('R3', 'a mistyped status → K1 must flag it', Cap.validate(b).length >= 1); }
{ const b = clone(TABLE); b.cells.find(c => c.status === 'two_reader_proven').evidence[0].verdict = 'REFUSED'; red('R4', 'a proven row citing a REFUSED verdict → K4 must flag it', Cap.evidenceGaps(b, resolve).length >= 1); }
{ const b = clone(TABLE); b.cells.find(c => c.status === 'two_reader_proven').evidence[0].ref = 'prompts/MODELLER_MASTER.md §NO-SUCH-SECTION-EVER';
  const g = Cap.evidenceGaps(b, resolve); red('R5', 'a proven row whose § does not exist → K4 must flag it', resolve('prompts/MODELLER_MASTER.md', '§RVT-WRITE-NUMERIC') === null ? null : g.length >= 1); }

const verdict = fail > 0 ? 'FAIL' : (inconclusive > 0 ? 'INCONCLUSIVE' : 'PASS');
say(`§W_RVT_CAPABILITY_VERDICT judged=${judged} fail=${fail} inconclusive=${inconclusive} edit_kinds=${R.kinds.length} revit=${REVIT} verdict=${verdict}`);
process.exitCode = fail > 0 ? 1 : (inconclusive > 0 ? 2 : 0);
