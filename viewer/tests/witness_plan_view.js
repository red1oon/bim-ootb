#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-PLAN-VIEW (spec prompts/mfg/LIBERO_MRP_SPEC.md §PLAN-VIEW). READ THE LOG after every run: verdict = §PLANVIEW-VERDICT.
// THE ISSUE it proves/disproves: viewer/plan_view.js draws a plan that has no model. Does its PURE part (build) keep the plan's own numbers and apply only the two display rules it
//   states? A hand-made plan of 4 tasks (every expected value below is worked by hand, in the comment beside it), stored by the viewer's one writer, read by the viewer's readers.
//   V1 counts, span, total, links are the plan's.   V2 a start on a non-working day moves to the next working day (calendar Mon-Sat: Sunday 2027-02-14 -> Monday 2027-02-15); the stored
//      date is kept beside it.   V3 cost over time: a purchase falls on its arrival day, other work is spread over its WORKING days; the weekly curve is the hand table and sums to the total.
//   V4 with no calendar stated nothing moves and every day counts.   V5 a schedule with no dated task builds nothing (null), never an empty picture.
// Break (MUST exit 1): PLANVIEW_BREAK=nocal (the calendar withheld: V2 and V3's hand values must fail).
'use strict';
const fs = require('fs'), path = require('path');
const VW = path.join(__dirname, '..'), BREAK = process.env.PLANVIEW_BREAK || '';
const _log = console.log, KLOG = []; console.log = function () { KLOG.push(Array.prototype.join.call(arguments, ' ')); };
let judged = 0, fails = 0;
function check(n, ok, info) { judged++; if (!ok) fails++; _log('  §PLANVIEW ' + n + ' ' + (ok ? 'PASS' : 'FAIL') + ' ' + JSON.stringify(info)); }
(async function main() {
  const CANDS = [process.env.SQLJS_DIR, path.join(VW, '..', 'tests', 'node_modules', 'sql.js'), path.join(VW, '..', 'node_modules', 'sql.js'), path.join(process.env.HOME || '', 'bim-ootb', 'tests', 'node_modules', 'sql.js')].filter(Boolean);
  const SQL = await require(CANDS.find((c) => fs.existsSync(c)) || 'sql.js')();
  const FS4 = require(path.join(VW, 'foreign_schedule.js')), SA = require(path.join(VW, 'schedule_author.js')), RD = require(path.join(VW, 'schedule_read_4d.js')), PV = require(path.join(VW, 'plan_view.js'));
  const T = (id, parent, name, s, f) => ({ id, scheduleId: 'P1', wbsParent: parent, name, bindSelector: null, predefinedType: null, isSummary: 0, scheduleStart: s, scheduleFinish: f, scheduleDuration: null, earlyStart: null, earlyFinish: null, lateStart: null, lateFinish: null, freeFloat: null, totalFloat: null, isCritical: null, status: 'DR' });
  const S = (id, name) => Object.assign(T(id, null, name, null, null), { isSummary: 1 });
  // 2027-02-08 is a Monday. Buy rod: ordered Mon 02-08, arrives Fri 02-12, 1,000. Cut: Sun 02-14 (stored) .. Wed 02-17, 600 -> working days Mon 15, Tue 16, Wed 17 = 200 a day.
  //   Cast: Thu 02-18 .. Sat 02-20, 300 -> 100 a day. Drive: Sun 02-21 .. Mon 02-22, 50 -> the only working day is Mon 22 = 50.
  const plan = (cal) => ({ schedules: [{ id: 'P1', name: 'Hand plan', status: 'Planned', created: null }],
    tasks: [S('W:BUY', 'Buy: rod'), S('W:MAKE', 'Make'), T('PR:1', 'W:BUY', 'Rod 10 t', '2027-02-08', '2027-02-12'), T('MO:1', 'W:MAKE', 'Cut', '2027-02-14', '2027-02-17'), T('MO:2', 'W:MAKE', 'Cast', '2027-02-18', '2027-02-20'), T('MO:3', 'W:MAKE', 'Drive', '2027-02-21', '2027-02-22')],
    taskSequences: [{ predId: 'PR:1', succId: 'MO:1', type: 'FS', lag: 0 }, { predId: 'MO:1', succId: 'MO:2', type: 'FS', lag: 0 }, { predId: 'MO:2', succId: 'MO:3', type: 'FS', lag: 0 }],
    taskCosts: [{ taskId: 'PR:1', qty: 10, uom: 't', cost: 1000, currency: 'BDT', source: 'purchase' }, { taskId: 'MO:1', qty: 10, uom: 't', cost: 600, currency: 'BDT', source: 'routing' }, { taskId: 'MO:2', qty: 4, uom: 'Ea', cost: 300, currency: 'BDT', source: 'routing' }, { taskId: 'MO:3', qty: 4, uom: 'Ea', cost: 50, currency: 'BDT', source: 'routing' }],
    taskElements: [], calendars: cal ? [{ name: 'Crew', recurrenceType: null, raw: JSON.stringify({ onmonday: 'Y', ontuesday: 'Y', onwednesday: 'Y', onthursday: 'Y', onfriday: 'Y', onsaturday: 'Y', onsunday: 'N' }) }] : [], _meta: { summaryCount: 2, leafCount: 4 } });
  const mk = (cal) => { const db = new SQL.Database(); FS4.adoptIntoDb(db, plan(cal)); return PV.build(db, { scheduleAuthor: SA, scheduleRead: RD }); };
  const m = mk(BREAK !== 'nocal'), by = (id) => m.tasks.find((t) => t.id === id);
  KLOG.filter((l) => /§PLAN_VIEW/.test(l)).forEach((l) => _log('    ' + l.slice(0, 300)));
  check('V1 the plan own numbers: 4 tasks, 2 groups, 3 links, total 1,950, span 02-08..02-22', !!m && m.taskCount === 4 && m.groups.length === 2 && m.linkCount === 3 && m.total === 1950 && m.start === '2027-02-08' && m.finish === '2027-02-22' && m.currency === 'BDT',
    m && { tasks: m.taskCount, groups: m.groups.map((g) => [g.name, g.tasks, g.cost, g.qty, g.uom]), links: m.linkCount, total: m.total, span: [m.start, m.finish] });
  check('V2 a Sunday start moves to Monday, the stored date is kept; a working-day start does not move', by('MO:1').start === '2027-02-15' && by('MO:1').storedStart === '2027-02-14' && by('MO:3').start === '2027-02-22' && by('MO:2').start === '2027-02-18' && by('PR:1').start === '2027-02-08' && m.shiftedStarts === 2,
    { cut: [by('MO:1').storedStart, by('MO:1').start], drive: [by('MO:3').storedStart, by('MO:3').start], moved: m.shiftedStarts });
  // by hand, weeks from Monday: 02-08 = 1,000 (rod arrives Fri 12); 02-15 = 600 (cut) + 300 (cast) = 900; 02-22 = 50 (drive). Cumulative 1,000 / 1,900 / 1,950.
  check('V3 cost over time = the hand table, and sums to the total', JSON.stringify(m.curve) === JSON.stringify([{ week: '2027-02-08', cost: 1000, cum: 1000 }, { week: '2027-02-15', cost: 900, cum: 1900 }, { week: '2027-02-22', cost: 50, cum: 1950 }]), m.curve);
  const n = mk(false), bn = (id) => n.tasks.find((t) => t.id === id);
  // no calendar: Cut keeps Sun 02-14 and spreads 600 over 4 days (150 on Sunday the 14th = week 02-08): 1,150 / 750 + ... by hand: week 02-08 = 1,000 + 150 = 1,150; week 02-15 = 450 + 300 + 25 (Drive's Sunday 21) = 775; week 02-22 = 25
  check('V4 no calendar stated: nothing moves, every day counts', n.shiftedStarts === 0 && bn('MO:1').start === '2027-02-14' && n.workingDays === null && JSON.stringify(n.curve.map((c) => c.cost)) === JSON.stringify([1150, 775, 25]), { moved: n.shiftedStarts, curve: n.curve.map((c) => c.cost) });
  const db0 = new SQL.Database(); const p0 = plan(true); p0.tasks.forEach((t) => { t.scheduleStart = null; t.scheduleFinish = null; }); FS4.adoptIntoDb(db0, p0);
  check('V5 no dated task: nothing is built', PV.build(db0, { scheduleAuthor: SA, scheduleRead: RD }) === null, {});
  const verdict = judged === 0 ? 'INCONCLUSIVE' : (fails ? 'FAIL' : 'PASS');
  _log('§PLANVIEW-VERDICT ' + verdict + ' judged=' + judged + ' fails=' + fails + ' break=' + (BREAK || 'none'));
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch((e) => { _log('§PLANVIEW-VERDICT INCONCLUSIVE error ' + (e && e.stack || e)); process.exit(2); });
