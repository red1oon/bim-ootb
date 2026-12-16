#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/RVT_LANE.md §RVT-PARITY §4 + §6 step 3 (Witness: W-RVT-FEEDBACK). Read the § log after every run.
// ISSUE: a person opens a file we wrote in real Revit and answers the checklist. That answer must change ONE DATA TABLE (modeller/rvt_write_capability.json), never code
//        (owner 2026-12-16: "feedback only impact a control/config pattern"). The record is validated, matched to the rows that cite the written file's sha256, and
//        only those rows move (revit_opened / revit_refused), with the answer kept in their evidence. All decisions live in modeller/rvt_capability.js applyFeedback().
// USAGE: node scripts/rvt_feedback_apply.js <feedback.json> [--table modeller/rvt_write_capability.json] [--write]     (default: dry run, writes nothing)
// EXIT:  0 applied (or dry-run would apply) · 1 refused (reason on the § line) · 2 usage / unreadable
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const Cap = require(path.join(__dirname, '..', 'modeller', 'rvt_capability.js'));
const args = process.argv.slice(2), write = args.includes('--write');
const ti = args.indexOf('--table'), tablePath = path.resolve(ti >= 0 ? args[ti + 1] : path.join(__dirname, '..', 'modeller', 'rvt_write_capability.json'));
const fbPath = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--table');
if (!fbPath) { console.log('§RVT_FEEDBACK usage: rvt_feedback_apply.js <feedback.json> [--table T] [--write]'); process.exit(2); }
let raw, table, rec;
try { raw = fs.readFileSync(fbPath); rec = JSON.parse(raw.toString('utf8')); table = JSON.parse(fs.readFileSync(tablePath, 'utf8')); } catch (e) { console.log('§RVT_FEEDBACK unreadable ' + e.message); process.exit(2); }
const id = crypto.createHash('sha256').update(raw).digest('hex');
const r = Cap.applyFeedback(table, rec, { id });
if (!r.ok) { console.log(`§RVT_FEEDBACK id=${id.slice(0, 12)} verdict=REFUSED reason=${r.reason} revit=${rec && rec.opened_ok === true ? 'reported_opened' : 'reported_other'} errors=${JSON.stringify(r.errors)} table_written=false`); process.exit(1); }
const bad = Cap.validate(r.table);
if (bad.length) { console.log(`§RVT_FEEDBACK id=${id.slice(0, 12)} verdict=REFUSED reason=result_table_invalid errors=${JSON.stringify(bad.slice(0, 3))} table_written=false`); process.exit(1); }
r.changes.forEach(c => console.log(`§RVT_FEEDBACK_CELL cell=${c.cell} ${c.op_kind}/${c.element_class}/${c.param} ${c.from} -> ${c.to} (${c.why})`));
if (write) fs.writeFileSync(tablePath, JSON.stringify(r.table, null, 1) + '\n');
console.log(`§RVT_FEEDBACK id=${id.slice(0, 12)} file=${rec.file_sha256.slice(0, 12)} reporter=${rec.reporter} revit=${rec.revit_release} cells_moved=${r.changes.length} verdict=${write ? 'APPLIED' : 'DRY_RUN_OK'} table_written=${write}`);
