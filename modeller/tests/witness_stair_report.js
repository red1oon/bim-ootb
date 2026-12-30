#!/usr/bin/env node
// PROVES: modeller/stair_geom.js a placed stair's flags as rows of words
// PROVES: modeller/edit_report.js the record of an element placed and flagged
// PROVES: modeller/designer_wall.js a wall and a floor said by name
/**
 * # ⚠ DO NOT REMOVE — W-STAIR-REPORT (prompts/SPEC_STAIRS.md §3b). Read the log after every run.
 * ISSUE: a stair placed through a wall said so in a status line that passes, and named the wall by a number nobody knows. Its flags must reach the "What this edit did" record, a wall
 * and a floor by name, with the list of what was NOT checked; and a stair that fits must open no report.
 * Node, no browser: the real tool, op-log and fold through node_page.js. Stood in: the tool's fields and clicks, and the page's glue `window.__placedReport` (here: the real
 * EditReport.placed, its calls counted). The panel on the page, the opened file's own names and the undo that hides it: witness_stair_page.js P7 to P10.
 * RED control: MODELLER_SRC=<main>/modeller must FAIL.
 */
'use strict';
const path = require('path'), SRC = process.env.MODELLER_SRC, T = '§STAIR-REPORT-W ';
let pass = 0, fail = 0;
const chk = (n, c, e) => { if (c) pass++; else fail++; console.log(T + (c ? 'PASS ' : 'FAIL ') + n + ' | ' + e); return !!c; };
const J = JSON.stringify;
async function main() {
  const P = await require('./node_page.js').page({ src: SRC }), w = window, O = P.O, B = w.Bonsai;
  await O.setModelKey('stair_report_w'); await B.paramLib();
  const W = await P.tool(), SG = w.StairGeom, ER = require(path.join(P.MOD, 'edit_report.js')), u = {};
  if (!chk('R0 the flags, the record and the name are there', !!(SG.flags && SG.NOT_CHECKED && ER.placed && W._elName), 'flags=' + !!SG.flags + ' NOT_CHECKED=' + !!SG.NOT_CHECKED + ' placed=' + !!ER.placed + ' _elName=' + !!W._elName)) return;
  const field = () => { const e = { value: '', style: {}, options: [], querySelector: () => ({ textContent: '' }) }; let h = '';
    Object.defineProperty(e, 'innerHTML', { get: () => h, set: v => { h = v; e.options = [...v.matchAll(/<option value="([^"]*)"/g)].map(m => ({ value: m[1] })); if (!e.options.some(o => o.value === e.value)) e.value = ''; } }); return e; };
  ['mode', 'kind', 't', 'h', 'st', 'so', 'rt', 'rp', 'ro', 'rz', 'cs', 'len', 'ang', 'ty', 'tname', 'tlay', 'lv', 'lname', 'lz', 'lset', 'top'].forEach(k => { u[k] = field(); });
  W._ui = u; W._stRef = SG.defaultsOf(require(path.join(P.MOD, 'element_defaults.json')));
  W.toggle(true, { btns: {} }, 'stair'); await new Promise(z => setTimeout(z, 50)); W._fillTypes();
  const calls = []; w.__placedReport = async (inp) => { calls.push(inp); return ER.placed(inp); };
  const draw = async (a, b) => { await W.addStair(a[0], a[1]); return W.addStair(b[0], b[1]); };

  // R1 the words, by themselves: fit()'s findings as rows; a name where one is given, the number where none is
  const F1 = { through: [7, 9], footOff: true, topOff: true, covered: true, over: [{ fid: 4, cuttable: false }], walls: 3, floorsBelow: 1, floorsAbove: 0 }, nm = f => (f === 7 ? '"Brick" ' : '') + '#' + f;
  const r1 = SG.flags(F1, nm), r1n = SG.flags(F1), none = SG.flags({ through: [], footOff: false, topOff: false, covered: false, over: [], walls: 2, floorsBelow: 1, floorsAbove: 1 }, nm);
  chk('R1 four findings are four rows, each with its id; a wall with a name is said by it, one without by its number', J(r1.map(q => q.id)) === J(['through-wall', 'foot-off-floor', 'top-off-floor', 'floor-over-it']) && r1[0].label === 'it passes through walls "Brick" #7, #9' && J(r1[0].fids) === '[7,9]' && r1n[0].label === 'it passes through walls #7, #9' && /^floor #4 above lies over it and cannot be cut here/.test(r1[3].label), J(r1.map(q => q.label)));
  chk('R1 nothing found: no row', none.length === 0, 'rows=' + none.length);

  // R2 the record: the owner's words carried whole; refused without the list of what was not checked
  const rec = ER.placed({ kind: 'stair', fid: 5, what: 'Stair #5 placed', flags: r1, done: [{ id: 'opening', fid: 4, label: 'Opening cut in floor #4' }], judged: 'Judged against 3 walls', notChecked: SG.NOT_CHECKED });
  let refused = ''; try { ER.placed({ kind: 'stair', fid: 5, what: 'x', flags: r1, done: [], notChecked: [] }); } catch (e) { refused = e.message; }
  chk('R2 the record carries the flags, what was done, what was judged and what was NOT checked', rec.tag === 'PLACED_REPORT' && rec.change.fid === 5 && rec.change.element === 'stair' && rec.flags.length === 4 && rec.flags[0].label === r1[0].label && rec.done.length === 1 && rec.done[0].fid === 4 && rec.judged === 'Judged against 3 walls' && J(rec.notChecked) === J(SG.NOT_CHECKED) && rec.notChecked.length >= 1, J(rec).slice(0, 400));
  chk('R2 no NOT-checked list: refused, no record', /no NOT-checked list/.test(refused), 'thrown=' + J(refused));

  // R3 the tool. Two levels, a floor at each; a wall of a NAMED type and a wall with no type across one stair
  const lv = (await O.commitGesture([{ op_type: 'GEOM_LEVEL', params: { name: 'G', z: 0, elevation: 0, source: { typed: true } } }, { op_type: 'GEOM_LEVEL', params: { name: 'L1', z: 3, elevation: 3, source: { typed: true } } }])).ids;
  W._fillLevels(); u.lv.value = String(lv[0]); u.cs.value = '0.2x0.25x0.914';   // 15 risers, a run of 3.5
  const slab = (pts, z) => ({ op_type: 'GEOM_SLAB', params: { boundary: { points: pts }, thickness: 0.2, base: { z: z - 0.2 }, kind: 'floor', ifc_class: 'IfcSlab', predefined_type: 'FLOOR' } });
  await O.commitGesture([slab([[-2, -2], [10, -2], [10, 2], [-2, 2]], 0), slab([[3.5, -2], [10, -2], [10, 2], [3.5, 2]], 3), slab([[-2, 8], [10, 8], [10, 12], [-2, 12]], 0), slab([[3.5, 8], [10, 8], [10, 12], [3.5, 12]], 3)]);
  const ty = (await O.commitGesture([{ op_type: 'GEOM_TYPE', params: { cls: 'IfcWallType', kind: 'drawn', name: 'Brick 200', params: { thickness: 0.2 }, source: { typed: true } } }])).ids[0];
  const wl = (await O.commitGesture([{ op_type: 'GEOM_WALL', params: { axis: { line: [[2, -3], [2, 3]] }, typeRef: ty, height: 2.5, base: { z: 0 }, ifc_class: 'IfcWall' } }, { op_type: 'GEOM_WALL', params: { axis: { line: [[2.8, -3], [2.8, 3]] }, thickness: 0.1, height: 2.5, base: { z: 0 }, ifc_class: 'IfcWall' } }])).ids;
  chk('R3 an element in words: the type\'s name then the number; no name anywhere, the number alone', W._elName(wl[0]) === '"Brick 200" #' + wl[0] && W._elName(wl[1]) === '#' + wl[1], J([W._elName(wl[0]), W._elName(wl[1])]));
  const c0 = calls.length, thr = await draw([0, 0], [1, 0]), rp = thr.ok ? await thr.report : null, want = 'it passes through walls "Brick 200" #' + wl[0] + ', #' + wl[1];
  chk('R3 a stair through both walls is placed, and its flag names the typed wall by its type', thr.ok && thr.fit && J(thr.fit.through.slice().sort()) === J(wl.slice().sort()) && thr.fit.flags.length === 1 && thr.fit.flags[0].id === 'through-wall' && thr.fit.flags[0].label === want && thr.fit.said[0] === want, 'through=' + J(thr.fit && thr.fit.through) + ' label=' + J(thr.fit && thr.fit.flags.map(q => q.label)));
  chk('R3 that stair hands ONE record to the page: its flag, what was judged, what was not checked', calls.length === c0 + 1 && rp && rp.change.fid === thr.ids[0] && /^Stair #\d+ placed: 15 risers of 200 mm, run 3\.50 m, G to L1$/.test(rp.change.what) && rp.flags.length === 1 && rp.flags[0].label === want && rp.done.length === 0 && /^Judged against 2 walls, 2 floors of its level and 2 of the level above/.test(rp.judged) && rp.notChecked.length === SG.NOT_CHECKED.length, J(rp).slice(0, 500));
  // R4 a stair that fits and cuts nothing: no record (a report for nothing teaches the person to close it unread)
  const c1 = calls.length, fine = await draw([0, 10], [1, 10]);
  chk('R4 a stair that fits and cuts nothing hands no record', fine.ok && fine.fit && fine.fit.flags.length === 0 && fine.holes.length === 0 && fine.report === undefined && calls.length === c1, 'flags=' + J(fine.fit && fine.fit.flags) + ' holes=' + J(fine.holes) + ' calls=' + (calls.length - c1));
  // R5 a stair under a floor of the level above: the opening is cut, nothing is flagged, and the record says what was done, the floor by its number (a drawn floor has no name)
  const lid = (await O.commitGesture([slab([[-2, 18], [10, 18], [10, 22], [-2, 22]], 0), slab([[-2, 18], [10, 18], [10, 22], [-2, 22]], 3)])).ids, c2 = calls.length, cut = await draw([0, 20], [1, 20]), rc = cut.ok ? await cut.report : null;
  chk('R5 an opening cut for the stair is in the record as done, with no flag', cut.ok && J(cut.holes) === J([lid[1]]) && calls.length === c2 + 1 && rc && rc.flags.length === 0 && rc.done.length === 1 && rc.done[0].fid === lid[1] && rc.done[0].label === 'Opening cut in floor #' + lid[1], J(rc && { flags: rc.flags, done: rc.done }));
}
main().catch(e => { console.log(T + 'FAIL ERROR | ' + String(e && e.stack || e).slice(0, 900).replace(/\n/g, ' ')); fail++; }).then(() => { console.log(T + 'RESULT pass=' + pass + ' fail=' + fail + ' verdict=' + (fail ? 'FAIL' : pass ? 'PASS' : 'INCONCLUSIVE')); process.exit(fail ? 1 : 0); });
