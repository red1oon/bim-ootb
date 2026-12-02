#!/usr/bin/env node
// # ⚠ DO NOT REMOVE — W-S12-PURE (bim-compiler prompts/TM_4D5D_VARIANCE_LANE.md §S12-WITNESS). Read the §S12_PURE log after every run.
// SPEC: ChangeLedger.productivity(rows, walks, editedFids) counts what a Walk generated from the op-log's `_dw` rows, flags from the session's walks, and attributes edits to generated parts.
//   P1 RECOUNT        generated / fixtures / runs equal an INDEPENDENT recount of the scripted rows.        (counting ARC parts, or double counting, fails)
//   P2 UNDONE         an undone `_dw` row is excluded.                                                      (a count that survives undoing a Walk fails)
//   P3 NOT-DW         rows without `_dw` (the building's own ARC ops, edits) are never counted.
//   P4 FLAGGED        null when `walks` is empty or absent (shown "—"); the exact clash sum when present.  (flagged 0 where it is unknown fails)
//   P5 ON-GENERATED   onGenerated counts only edited ids that are ACTIVE `_dw` rows.                        (an edit on an ARC wall counted as "generated" fails)
//   P6 LINE           the text names generated / flagged / edited, carries no ratio, percent or "faster".
//   P7 ZERO-EDITS     generated > 0 with no edits still yields a line ("you edited 0"); nothing generated and nothing edited yields ''.
'use strict';
const path = require('path');
const V = path.join(__dirname, '..');
const out = []; const G = (n, s, d) => { out.push(s); console.log('§S12_PURE ' + n + ' ' + s + ' ' + d); };
let CL; try { CL = require(path.join(V, 'change_ledger.js')); } catch (e) { G('P0 MODULE', 'FAIL', 'change_ledger.js ' + e.message); process.exit(1); }
if (typeof CL.productivity !== 'function') { G('P0 API', 'FAIL', 'ChangeLedger.productivity absent — RED on today\'s main'); process.exit(1); }
const dw = (disc, fit) => ({ disc: disc, fit: fit || undefined });
const rows = [
  { id: 1, op_type: 'GEOM_INSERT', undone: false, dw: null },            // an ARC part
  { id: 2, op_type: 'GEOM_INSERT', undone: false, dw: dw('ELEC') },      // fixture
  { id: 3, op_type: 'GEOM_INSERT', undone: false, dw: dw('ELEC') },      // fixture
  { id: 4, op_type: 'GEOM_INSERT', undone: false, dw: dw('PLB') },       // fixture
  { id: 5, op_type: 'GEOM_SWEEP', undone: false, dw: dw('PLB') },        // run
  { id: 6, op_type: 'GEOM_SWEEP', undone: false, dw: dw('PLB') },        // run
  { id: 7, op_type: 'GEOM_INSERT', undone: false, dw: dw('PLB', true) }, // bend fitting
  { id: 8, op_type: 'GEOM_INSERT', undone: true, dw: dw('ELEC') },       // undone fixture
  { id: 9, op_type: 'GEOM_SCALE', undone: false, dw: null }              // an edit
];
const walks = { ELEC: [{ clash: true }, { clash: false }], PLB: [{ clash: true }, { clash: true }] };
const P = CL.productivity(rows, walks, [2, 1]);
// independent recount, written differently (a loop over ids, not the owner's filters)
let g = 0, f = 0, r = 0; for (const x of rows) { if (x.undone || !x.dw) continue; g++; if (x.op_type === 'GEOM_SWEEP' || x.dw.fit) r++; else f++; }
G('P1 RECOUNT', P.generated === g && P.fixtures === f && P.runs === r && g === 6 ? 'PASS' : 'FAIL', 'owner=' + JSON.stringify([P.generated, P.fixtures, P.runs]) + ' independent=' + JSON.stringify([g, f, r]));
G('P2 UNDONE', CL.productivity(rows, walks, []).generated === 6 && CL.productivity(rows.map(x => x.id === 5 ? Object.assign({}, x, { undone: true }) : x), walks, []).generated === 5 ? 'PASS' : 'FAIL', 'undoing run #5 -> ' + CL.productivity(rows.map(x => x.id === 5 ? Object.assign({}, x, { undone: true }) : x), walks, []).generated);
G('P3 NOT-DW', CL.productivity([rows[0], rows[8]], walks, []).generated === 0 ? 'PASS' : 'FAIL', 'arcAndEditOnly=' + CL.productivity([rows[0], rows[8]], walks, []).generated);
const pe = CL.productivity(rows, {}, []), pn = CL.productivity(rows, null, []);
G('P4 FLAGGED', P.flagged === 3 && pe.flagged === null && pn.flagged === null ? 'PASS' : 'FAIL', 'withWalks=' + P.flagged + ' emptyWalks=' + pe.flagged + ' noWalks=' + pn.flagged);
G('P5 ON-GENERATED', P.onGenerated === 1 && CL.productivity(rows, walks, [8, 9, 1]).onGenerated === 0 ? 'PASS' : 'FAIL', 'edited [2 gen,1 arc]=' + P.onGenerated + ' edited [8 undone,9 edit,1 arc]=' + CL.productivity(rows, walks, [8, 9, 1]).onGenerated);
const txt = CL.productivityLine(P, 2);
G('P6 LINE', /Walk generated 6 \(3 fixtures · 3 runs and fittings\)/.test(txt) && /flagged 3 for review/.test(txt) && /you edited 2 \(1 of the generated\)/.test(txt) && !/%|×|\bx faster|faster|times/.test(txt) ? 'PASS' : 'FAIL', 'text="' + txt + '"');
const t0 = CL.productivityLine(CL.productivity(rows, walks, []), 0), tn = CL.productivityLine(CL.productivity([rows[0]], walks, []), 0);
G('P7 ZERO-EDITS', /you edited 0/.test(t0) && tn === '' ? 'PASS' : 'FAIL', 'zeroEdits="' + t0 + '" nothingAtAll=' + JSON.stringify(tn));
const v = out.every(s => s === 'PASS') ? 'PASS' : (out.includes('FAIL') ? 'FAIL' : 'INCONCLUSIVE');
console.log('§S12_PURE VERDICT ' + v + ' ' + out.join(','));
process.exit(v === 'FAIL' ? 1 : 0);
