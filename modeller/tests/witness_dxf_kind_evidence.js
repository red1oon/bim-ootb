#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-L60 (prompts/DXF2BIM_MODELLER_LANE.md §L60; §L58 REVIEW gap 3; BIMCompiler PDF2BIM_VECTOR_PROBE.md START HERE item 0). Read the log after every run; exit code is not evidence.
// THE ISSUE THIS PROVES OR DISPROVES (§L58 REVIEW gap 3): a kind switch (@KIND) dropped the evidence the drawing measured for the opening as it was read:
// the DE-1 garage door (schedule: 2.275 from the floor) switched to a window took the registry's 0.9 / 1.2, the garage window (elevation box 1.312 .. 2.322)
// switched to a door took door.height 2.1, both yellow, and nothing said the drawing measured otherwise. §L60: the switched opening keeps the measured extent.
// Input: the PUBLIC sanitised DE-1 sheets (samples/german_house_scan).
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), SMP = path.join(R, '..', 'samples', 'german_house_scan');
const I = require(path.join(R, 'dxf2bim_import.js')), P = require(path.join(R, 'dxf2prep.js'));
let fails = 0, judged = 0; const ok = (id, c, m) => { judged++; console.log((c ? '§PASS ' : '§FAIL ') + id + (m ? '  ' + m : '')); if (!c) fails++; };
const files = fs.existsSync(SMP) ? fs.readdirSync(SMP).filter(f => f.endsWith('.dxf')).sort() : [];
if (files.length !== 7) { console.log('§SKIP W-L60 the public DE-1 sample is absent (INCONCLUSIVE: nothing judged): ' + SMP); process.exit(2); }
const T0 = Object.fromEntries(files.map(f => [f, fs.readFileSync(path.join(SMP, f), 'utf8')]));
const txt = (m, x, y) => ['0', 'TEXT', '8', 'DXF2BIM-MARK', '10', String(x), '20', String(y), '30', '0', '40', '150', '1', m];
const addAt = (t, m, x, y) => { const L = t.split('\n'); const i = L.lastIndexOf('ENDSEC'); L.splice(i - 1, 0, ...txt(m, x, y)); return L.join('\n'); };
const KIND_RE = /\n0\nTEXT\n8\nDXF2BIM-MARK\n10\n([-\d.]+)\n20\n([-\d.]+)\n30\n0\n40\n150\n1\n@KIND=door,inferred\n/;
const SCHED_RE = /\n0\nTEXT\n8\nDXF2BIM-MARK\n10\n[-\d.]+\n20\n[-\d.]+\n30\n0\n40\n150\n1\n@SCHEDULE=DEWP_D1010d240_1010x2275,door,1010,2275 @BY=user\n/;
const km = KIND_RE.exec(T0['plan_eg.dxf']);
const run = (edit, env) => { const T = Object.assign({}, T0); T['plan_eg.dxf'] = edit ? edit(T['plan_eg.dxf']) : T['plan_eg.dxf'];
  const old = {}; Object.keys(env || {}).forEach(k => { old[k] = process.env[k]; process.env[k] = env[k]; });
  const lg = console.log, lines = []; console.log = (...a) => lines.push(a.join(' '));
  try { const names = Object.keys(T).sort(); const r = I.convert(I.readSheets(names.map(n => ({ name: n, text: T[n] })), { prep: P, prepChoices: {} }), {}); r._log = lines; return r; }
  finally { console.log = lg; Object.keys(env || {}).forEach(k => { if (old[k] === undefined) delete process.env[k]; else process.env[k] = old[k]; }); } };
const after = r => { const st = (r.ST || []).find(s => s.sheet === 'plan_eg.dxf'); return st ? st.after.filter(o => o.op_type === 'DXF_OPENING') : []; };
const byH = (r, h) => after(r).filter(o => String(o.params.handle) === String(h));
const adv = (r, c) => ((r.verdict || {}).advisory || []).filter(x => x.code === c);
const blk = r => JSON.stringify(((r.verdict || {}).blocking || []).reduce((o, x) => { o[x.code] = (o[x.code] || 0) + 1; return o; }, {}));
const r6 = v => Math.round(v * 1e6) / 1e6, hd = r => adv(r, 'GAP:heights_defaulted').map(x => x.detail.setting).sort();
const show = o => o ? o.params.kind + ' sill=' + o.params.sill + ' h=' + o.params.height + ' src=' + o.params.height_source + (o.params.kind_evidence ? ' ev=' + JSON.stringify(o.params.kind_evidence) : '') : 'missing';

// E0 not vacuous: the evidence the switches would override exists
// the two openings are found by the EVIDENCE they carry, not by a fixed handle: regenerating the sample (bim-ootb #3916) renumbered the garage door 70 -> 72 (nightly 2026-12-12, same class as #3963)
const A = run();
const KX = km ? Number(km[1]) : NaN, KY = km ? Number(km[2]) : NaN;   // the @KIND=door,inferred marking sits at the garage door
const dist = o => { const h = o.params.hinge || [1e9, 1e9]; return Math.hypot(h[0] * 1000 - KX, h[1] * 1000 - KY); };
const gd = after(A).filter(o => o.params.kind === 'door' && r6(o.params.height) === 2.275 && o.params.height_source === 'schedule').sort((a, b) => dist(a) - dist(b))[0], gw = after(A).find(o => o.params.kind === 'window' && r6(o.params.sill) === 1.312 && o.params.from_elevation === true);
const HD = gd ? String(gd.params.handle) : '?', HW = gw ? String(gw.params.handle) : '?', d70 = byH(A, HD), w69 = byH(A, HW);
ok('E0 not vacuous: the garage door = 2.275 schedule, the garage window = sill 1.312 / height 1.01 elevation, the inferred marking present', !!km && d70.length === 1 && r6(d70[0].params.height) === 2.275 && d70[0].params.height_source === 'schedule' &&
  w69.length === 1 && r6(w69[0].params.sill) === 1.312 && r6(w69[0].params.height) === 1.01 && w69[0].params.from_elevation === true, 'door ' + HD + ': ' + show(d70[0]) + ' | window ' + HW + ': ' + show(w69[0]));
const base = blk(A);

// E1 door -> window keeps the door's extent
const B = run(t => addAt(t, '@KIND=window', KX, KY)), w70 = byH(B, HD)[0], rowB = adv(B, 'GAP:kind_evidence');
const itB = rowB[0] && (rowB[0].detail.items || []).find(i => String(i.handle) === HD);
ok('E1 @KIND=window at door 70: window sill 0 / height 2.275 kind_evidence (from door, schedule); one kind_evidence row naming it; heights_defaulted rows = the unswitched sample\'s (the §L56 sill-only window.height row only: no row for this opening); blocking as unswitched',
  !!w70 && w70.params.kind === 'window' && r6(w70.params.sill) === 0 && r6(w70.params.height) === 2.275 && w70.params.height_source === 'kind_evidence' && w70.params.kind_evidence && w70.params.kind_evidence.from === 'door' && w70.params.kind_evidence.source === 'schedule' &&
  rowB.length === 1 && !!itB && JSON.stringify(hd(B)) === JSON.stringify(hd(A)) && blk(B) === base,
  show(w70) + ' rows=' + rowB.length + ' item=' + JSON.stringify(itB) + ' hd=' + hd(B) + ' (unswitched ' + hd(A) + ') blocking=' + blk(B) + ' (base ' + base + ')');
const BF = run(t => addAt(t, '@KIND=window', KX, KY), { DXF_NO_KIND_EVIDENCE: '1' }), w70f = byH(BF, HD)[0];
ok('E1-F DXF_NO_KIND_EVIDENCE=1: the §L59 defaults (0.9 / 1.2 default, both heights_defaulted rows), no kind_evidence row',
  !!w70f && r6(w70f.params.sill) === 0.9 && r6(w70f.params.height) === 1.2 && w70f.params.height_source === 'default' && hd(BF).includes('window.sill') && hd(BF).includes('window.height') && !adv(BF, 'GAP:kind_evidence').length,
  show(w70f) + ' hd=' + hd(BF) + ' rows=' + adv(BF, 'GAP:kind_evidence').length);

// E2 window -> door keeps the window's head
const Wb = w69[0] ? w69[0].params.bbox : [0, 0, 0, 0], cx = r6((Wb[0] + Wb[2]) / 2 * 1000), cy = r6((Wb[1] + Wb[3]) / 2 * 1000);
const C = run(t => addAt(t, '@KIND=door', cx, cy)), d69 = byH(C, HW)[0], itC = (adv(C, 'GAP:kind_evidence')[0] || { detail: {} }).detail.items || [];
ok('E2 @KIND=door at window 69: a door of height 2.322 (= 1.312 + 1.01) kind_evidence (from window, elevation); the row lists it; heights_defaulted rows = the unswitched sample\'s (no door.height)',
  !!d69 && d69.params.kind === 'door' && r6(d69.params.height) === 2.322 && d69.params.height_source === 'kind_evidence' && d69.params.kind_evidence && d69.params.kind_evidence.from === 'window' && d69.params.kind_evidence.source === 'elevation' &&
  itC.some(i => String(i.handle) === HW) && JSON.stringify(hd(C)) === JSON.stringify(hd(A)), show(d69) + ' items=' + JSON.stringify(itC) + ' hd=' + hd(C));
const CF = run(t => addAt(t, '@KIND=door', cx, cy), { DXF_NO_KIND_EVIDENCE: '1' }), d69f = byH(CF, HW)[0];
ok('E2-F DXF_NO_KIND_EVIDENCE=1: door.height 2.1 default', !!d69f && r6(d69f.params.height) === 2.1 && d69f.params.height_source === 'default', show(d69f));

// E3 no evidence -> defaults: the garage door's schedule entry removed, then switched to a window
const D = run(t => addAt(t.replace(SCHED_RE, '\n'), '@KIND=window', KX, KY)), w70d = byH(D, HD)[0];
ok('E3 the door\'s @SCHEDULE entry removed (no measured extent) + @KIND=window: 0.9 / 1.2 default, no kind_evidence row', SCHED_RE.test(T0['plan_eg.dxf']) && !!w70d && r6(w70d.params.sill) === 0.9 && r6(w70d.params.height) === 1.2 && w70d.params.height_source === 'default' && !adv(D, 'GAP:kind_evidence').length,
  show(w70d) + ' rows=' + adv(D, 'GAP:kind_evidence').length);

// E4 the sample as is: the inferred kind agrees with the geometry -> nothing switched, no evidence row, no evidence pass logged
ok('E4 unswitched sample: no kind_evidence row, no §DXF-KIND-EVIDENCE line, door 70 unchanged (2.275 schedule)', !adv(A, 'GAP:kind_evidence').length && !A._log.some(l => /^§DXF-KIND-EVIDENCE/.test(l)) && d70[0].params.height_source === 'schedule',
  'rows=' + adv(A, 'GAP:kind_evidence').length + ' lines=' + A._log.filter(l => /^§DXF-KIND-EVIDENCE/.test(l)).length);
console.log('§LOG ' + (B._log.filter(l => /^§DXF-KIND/.test(l)).join(' | ') || 'no §DXF-KIND line'));
console.log('§RESULT judged=' + judged + ' fails=' + fails + ' ' + (fails ? 'FAIL' : 'PASS'));
process.exit(fails ? 1 : 0);
