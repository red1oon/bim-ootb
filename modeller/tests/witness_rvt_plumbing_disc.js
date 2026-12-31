#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — W-RVT-PLUMBING-DISC. SPEC: prompts/RVT_LANE_LOG.md §RVT-CLASS-RENAMED. Read the log after EVERY run; exit 0 is not evidence.
// PROVES: viewer/import_worker.js modeller/dxf2bim/ifc_extract_core.js
// ISSUE: a plumbing fixture of a .rvt stood under "MEP", not "Plumbing", when its name held none of our words (405 of 788 on the models in hand, live 2026-12-26 to 12-31): the reader's class had become
//   IfcFlowTerminal and our import guessed the discipline from the name. The reader writes that class for plumbing fixtures only, so its own mark in the file's header settles it; a file of any other maker is judged as before.
// Both copies of the rule are run as they stand in the shipped files, header test included. The end of the chain (the element in the page, walked and saved back) is W-RVT-WALK-SAVEBACK U4.
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..'), { Witness } = require(path.join(ROOT, 'witness_kit', 'contract.js'));
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
// the page's worker is no module: its rule, its table and its two header tests are cut out of the shipped text and run
const W = rd('viewer/import_worker.js'), cut = (a, b) => { const i = W.indexOf(a); return W.slice(i, W.indexOf(b, i) + b.length); };
const DM = /(?:var|const|let) DISC_MAP = \{[\s\S]*?\n\};/.exec(W)[0] + '\n';
const viewer = new Function(DM + cut('var FLOWTERM_NAME_DISC', '];') + '\n' + cut('function classifyDisc(', '\n}') + '\nreturn function (_headTxt, cls, name) {' + cut('var _psRvt =', '(_headTxt);') + cut('var _rvtMade =', '(_headTxt);') + ' return classifyDisc(cls, null, name, _rvtMade); };')();
const C = rd('modeller/dxf2bim/ifc_extract_core.js'), core = require(path.join(ROOT, 'modeller', 'dxf2bim', 'ifc_extract_core.js')), RX = new Function((/const RVT_READER_HEAD = .*;/.exec(C) || ['const RVT_READER_HEAD = /(?!)/;'])[0] + ' return RVT_READER_HEAD;')();
const modeller = (head, cls, name) => core.classifyDisc(cls, name, RX.test(head));
const HEAD = {   // header lines as the makers write them: ours of today, ours of old, ours as the page passes it on, Revit's, another's
  reader: "FILE_NAME('a.ifc','2026-12-30T15:19:36',('rvt-rs'),('DrunkOnJava/rvt-rs'),'rvt-rs 0.31.0','Revit 2023, read by rvt-rs','');", reader_old: "FILE_NAME('a.ifc','2026-12-01T00:00:00',(''),(''),'','rvt-rs STEP writer','');",
  page: "FILE_DESCRIPTION(('ViewDefinition [DesignTransferView_V1.0]','RvtSavedParameters'),'2;1');", revit: "FILE_NAME('a.ifc','2026-12-22T10:00:00',(''),(''),'ODA SDAI 25.12','26.1.0.0 - Exporter 26.1.0.0','');", other: "FILE_NAME('about rvt-rs.ifc','2026-01-01T00:00:00',(''),(''),'IfcOpenShell 0.8','Bonsai','');" };
const NAMES = [['Floor Trap', 'MEP'], ['Drain Trap_82mm', 'MEP'], ['Badewanne', 'MEP'], ['ABLUTION SPRAY', 'MEP'], ['Sink - Round', 'PLB'], ['Lavatory with light', 'ELEC'], ['Sprinkler head', 'FP'], ['', 'MEP']];   // what the words alone say
const rows = [];
[['viewer', viewer], ['modeller', modeller]].forEach(([app, f]) => Object.keys(HEAD).forEach(h => NAMES.forEach(([n, words]) => { const mine = /^(reader|reader_old|page)$/.test(h);
  rows.push({ app, head: h, cls: 'IfcFlowTerminal', name: n, got: f(HEAD[h], 'IfcFlowTerminal', n), want: mine ? 'PLB' : words }); if (n === 'Floor Trap') rows.push({ app, head: h, cls: 'IfcFireSuppressionTerminal', name: n, got: f(HEAD[h], 'IfcFireSuppressionTerminal', n), want: f(HEAD.revit, 'IfcFireSuppressionTerminal', n) }); })));
const bad = rs => rs.filter(r => r.got !== r.want), by = (rs, t) => bad(rs.filter(t)).length === 0;
const out = Witness('RVT_PLUMBING_DISC').population(() => rows)
  .schema({ type: 'object', required: ['app', 'head', 'name', 'got', 'want'], properties: { app: { enum: ['viewer', 'modeller'] }, got: { type: 'string', minLength: 2 }, want: { type: 'string', minLength: 2 } } })
  .invariant('a file our reader wrote: its IfcFlowTerminal is plumbing, whatever its name', rs => by(rs, r => r.want === 'PLB' && r.head !== 'revit' && r.head !== 'other'))
  .invariant('a file of any other maker: by its words, as before', rs => by(rs, r => r.head === 'revit' || r.head === 'other'))
  .invariant('no other class is touched, and both apps answer alike', rs => by(rs, r => r.cls !== 'IfcFlowTerminal') && rs.filter(r => r.app === 'viewer').every(v => rs.some(m => m.app === 'modeller' && m.head === v.head && m.cls === v.cls && m.name === v.name && m.got === v.got)))
  .redControl(rs => rs.map(r => r.want === 'PLB' && r.name === 'Floor Trap' ? Object.assign({}, r, { got: 'MEP' }) : r))   // the rule as it stood until 2026-12-31
  .run();
console.log('§W_RVT_PLUMBING_DISC_VERDICT rows=' + out.ran + ' pass=' + out.pass + ' fail=' + out.fail + ' verdict=' + (!out.ran ? 'INCONCLUSIVE' : out.fail ? 'FAIL' : 'PASS'));
