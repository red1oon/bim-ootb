#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-L61 (prompts/DXF2BIM_MODELLER_LANE.md §L61 B; §L58 REVIEW gap 4; BIMCompiler PDF2BIM_VECTOR_PROBE.md §82.2 (d)). Read the log after every run; exit code is not evidence.
// THE ISSUE THIS PROVES OR DISPROVES (§L58 REVIEW gap 4): only the garage door's kind was stated as an inference, so the four EG openings the writer models as
// windows by the same §82.2 rule (Fenstertür convention / box to its floor with no arc / side-light default) came in as drawing facts: no Keep / Make-it-a-door.
// Input: the PUBLIC sanitised DE-1 sheets (samples/german_house_scan), whose plan_eg.dxf carries the writer's @KIND=window,inferred markings (§82.2 d).
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), SMP = path.join(R, '..', 'samples', 'german_house_scan');
const I = require(path.join(R, 'dxf2bim_import.js')), P = require(path.join(R, 'dxf2prep.js'));
let fails = 0, judged = 0; const ok = (id, c, m) => { judged++; console.log((c ? '§PASS ' : '§FAIL ') + id + (m ? '  ' + m : '')); if (!c) fails++; };
const files = fs.existsSync(SMP) ? fs.readdirSync(SMP).filter(f => f.endsWith('.dxf')).sort() : [];
if (files.length !== 7) { console.log('§SKIP W-L61 the public DE-1 sample is absent (INCONCLUSIVE: nothing judged): ' + SMP); process.exit(2); }
const T0 = Object.fromEntries(files.map(f => [f, fs.readFileSync(path.join(SMP, f), 'utf8')]));
const txt = (m, x, y) => ['0', 'TEXT', '8', 'DXF2BIM-MARK', '10', String(x), '20', String(y), '30', '0', '40', '150', '1', m];
const addAt = (t, m, x, y) => { const L = t.split('\n'); const i = L.lastIndexOf('ENDSEC'); L.splice(i - 1, 0, ...txt(m, x, y)); return L.join('\n'); };
const WIN_RE = /\n0\nTEXT\n8\nDXF2BIM-MARK\n10\n[-\d.]+\n20\n[-\d.]+\n30\n0\n40\n150\n1\n@KIND=window,inferred(?=\n)/g;
const run = edit => { const T = Object.assign({}, T0); T['plan_eg.dxf'] = edit ? edit(T['plan_eg.dxf']) : T['plan_eg.dxf'];
  const lg = console.log; console.log = () => {};
  try { const names = Object.keys(T).sort(); return I.convert(I.readSheets(names.map(n => ({ name: n, text: T[n] })), { prep: P, prepChoices: {} }), {}); } finally { console.log = lg; } };
const after = r => { const st = (r.ST || []).find(s => s.sheet === 'plan_eg.dxf'); return st ? st.after.filter(o => o.op_type === 'DXF_OPENING') : []; };
const byH = (r, h) => after(r).find(o => String(o.params.handle) === String(h));
const adv = (r, c) => ((r.verdict || {}).advisory || []).filter(x => x.code === c);
const items = r => ((adv(r, 'GAP:kind_inferred')[0] || { detail: {} }).detail.items || []);
const blk = r => JSON.stringify(((r.verdict || {}).blocking || []).reduce((o, x) => { o[x.code] = (o[x.code] || 0) + 1; return o; }, {}));
const r6 = v => Math.round(v * 1e6) / 1e6;

const A = run(), it = items(A), wins = it.filter(i => i.kind === 'window').map(i => i.handle).sort((a, b) => a - b), base = blk(A);
// the garage door is the ONE door in the row, not a fixed handle (bim-ootb #3916 renumbered it 70 -> 72; nightly 2026-12-12, same class as #3963)
const gdi = it.filter(i => i.kind === 'door'), GD = gdi.length === 1 ? gdi[0].handle : null;
ok('W0 not vacuous: one kind_inferred row = the one garage door +  the four inferred EG windows 32 / 33 / 36 / 56, each read as a window; 0 ambiguous / unmatched',
  adv(A, 'GAP:kind_inferred').length === 1 && GD !== null && JSON.stringify(wins) === '[32,33,36,56]' && it.filter(i => i.kind === 'window').every(i => i.read_as === 'window') &&
  !adv(A, 'GAP:kind_ambiguous').length && !adv(A, 'GAP:kind_unmatched').length, 'items=' + JSON.stringify(it.map(i => i.handle + ':' + i.kind + '/' + i.read_as)));
const k36 = it.find(i => i.handle === 36), w36 = byH(A, 36), k56c = it.find(i => i.handle === 56);
if (!k36 || !k56c) { console.log('§INCONCLUSIVE W1 / W2: the sample states no inferred kind at window 36 / 56 (W0), nothing to switch'); console.log('§RESULT judged=' + judged + ' fails=' + fails + ' FAIL'); process.exit(1); }
const B = run(t => addAt(t, '@KIND=door', k36.x, k36.y)), d36 = byH(B, 36);
ok('W1 @KIND=door (stated) at window 36\'s point: a door 1.51 wide, height 2.275 kind_evidence (its elevation box, sill 0); the row keeps the other 4 items; blocking as before',
  !!d36 && d36.params.kind === 'door' && r6(d36.params.width) === 1.51 && r6(d36.params.height) === 2.275 && d36.params.height_source === 'kind_evidence' && items(B).length === 4 && !items(B).some(i => i.handle === 36) && blk(B) === base,
  (d36 ? d36.params.kind + ' w=' + d36.params.width + ' h=' + d36.params.height + ' ' + d36.params.height_source : 'missing') + ' items=' + items(B).length + ' (window 36 before: sill ' + (w36 && w36.params.sill) + ' h ' + (w36 && w36.params.height) + ')');
const k56 = it.find(i => i.handle === 56), C = run(t => addAt(t, '@KIND=window', k56.x, k56.y)), w56 = byH(C, 56);
ok('W2 @KIND=window (stated) at the side light 56: kept a window, nothing rebuilt, the row keeps 4 items', !!w56 && w56.params.kind === 'window' && !w56.params.kind_rebuilt && w56.params.kind_source === 'stated' && items(C).length === 4,
  w56 ? w56.params.kind + ' source=' + w56.params.kind_source + ' rebuilt=' + !!w56.params.kind_rebuilt + ' items=' + items(C).length : 'missing');
const nW = (T0['plan_eg.dxf'].match(WIN_RE) || []).length, D = run(t => t.replace(WIN_RE, '\n'));
ok('W3 falsifier: the sheet without the writer\'s ' + nW + ' window markings (the §82.2 (c) sheet) -> the row holds the garage door only', nW === 4 && items(D).length === 1 && items(D)[0].handle === GD, 'markings=' + nW + ' items=' + items(D).length);
console.log('§RESULT judged=' + judged + ' fails=' + fails + ' ' + (fails ? 'FAIL' : 'PASS'));
process.exit(fails ? 1 : 0);
