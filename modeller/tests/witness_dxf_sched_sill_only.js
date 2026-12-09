#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-L56 (prompts/DXF2BIM_MODELLER_LANE.md §L56; BIMCompiler PDF2BIM_VECTOR_PROBE.md §82.1 (b2)). Read the log after every run; exit code is not evidence.
// THE ISSUE THIS PROVES OR DISPROVES: a window whose sill the drawing prints but whose height nobody measured was drawn on the elevation at the registry's 1.20
// (a guess shown as a measured fact). With the box gone the importer blocked it (GAP:no_elevation_match). A schedule entry that states the sill and NO height
// must give that window window.height from the ONE resolver, YELLOW, and nothing else may get weaker (a window with no entry still blocks).
// Input: the PUBLIC sanitised DE-1 sheets (samples/german_house_scan): S6 judges them as shipped (3 sill-only windows, PDF2BIM §82.1 b2); S0-S5 remove an
// upper-floor north window's box from elev_N.dxf and add its tag + entry.
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), SMP = path.join(R, '..', 'samples', 'german_house_scan');
const I = require(path.join(R, 'dxf2bim_import.js')), P = require(path.join(R, 'dxf2prep.js')), DF = require(path.join(R, 'dxf2defaults.js'));
let fails = 0, judged = 0; const ok = (id, c, m) => { judged++; console.log((c ? '§PASS ' : '§FAIL ') + id + (m ? '  ' + m : '')); if (!c) fails++; };
const blocks = t => { const L = t.split(/\r?\n/), out = []; let cur = []; for (let k = 0; k + 1 < L.length; k += 2) { if (L[k].trim() === '0' && cur.length) { out.push(cur); cur = []; } cur.push(L[k], L[k + 1]); } if (cur.length) out.push(cur); return out; };
const join = B => B.flat().join('\n') + '\n';
const addMark = (t, m, x, y) => { const B = blocks(t), i = B.findIndex(b => b[1] && b[1].trim() === 'ENDSEC' && B.slice(0, B.indexOf(b)).some(q => q[1] && q[1].trim() === 'TEXT'));
  B.splice(i, 0, ['0', 'TEXT', '8', 'DXF2BIM-MARK', '10', String(x === undefined ? -3000 : x), '20', String(y === undefined ? -9000 : y), '30', '0', '40', '150', '1', m]); return join(B); };
const xy = b => { const xs = [], ys = []; for (let k = 0; k + 1 < b.length; k += 2) { if (b[k].trim() === '10') xs.push(+b[k + 1]); if (b[k].trim() === '20') ys.push(+b[k + 1]); } return [xs, ys]; };
const onLayer = (b, l) => b[1] && b[1].trim() === 'LWPOLYLINE' && b.some((v, k) => k % 2 === 1 && b[k - 1].trim() === '8' && v.trim() === l);
const dropBox = (t, x0, x1, z0, z1) => {   // the north elevation's A-GLAZ box at drawn x = face width - plan x, this z range (mm); exactly one must match
  const B = blocks(t), FW = Math.max(...B.filter(b => onLayer(b, 'A-WALL') && Math.abs(Math.min(...xy(b)[0])) <= 1).map(b => Math.max(...xy(b)[0])));   // the house band (0 .. face width); the garage band lies beyond it
  const hit = B.filter(b => onLayer(b, 'A-GLAZ') && (() => { const [xs, ys] = xy(b);
    return Math.abs(Math.min(...xs) - (FW - x1)) <= 2 && Math.abs(Math.max(...xs) - (FW - x0)) <= 2 && Math.abs(Math.min(...ys) - z0) <= 2 && Math.abs(Math.max(...ys) - z1) <= 2; })());
  return { text: join(B.filter(b => hit.indexOf(b) < 0)), n: hit.length }; };
const files = fs.existsSync(SMP) ? fs.readdirSync(SMP).filter(f => f.endsWith('.dxf')).sort() : [];
if (files.length !== 7) { console.log('§SKIP W-L56 the public DE-1 sample is absent (INCONCLUSIVE: nothing judged): ' + SMP); process.exit(2); }
const T0 = Object.fromEntries(files.map(f => [f, fs.readFileSync(path.join(SMP, f), 'utf8')]));
const run = T => { const names = Object.keys(T).sort(); return I.convert(I.readSheets(names.map(n => ({ name: n, text: T[n] })), { prep: P, prepChoices: {} }), {}); };
const wins = r => [].concat(...(r.ST || []).map(st => st.after.filter(o => o.op_type === 'DXF_OPENING' && o.params.kind === 'window').map(o => Object.assign({ sheet: st.sheet }, o.params))));
const gaps = r => [].concat(...(r.ST || []).map(st => st.after.filter(o => o.op_type === 'DXF_GAP').map(o => o.params)));
const codes = a => (a || []).reduce((o, x) => { o[x.code] = (o[x.code] || 0) + 1; return o; }, {});
const r6 = v => Math.round(v * 1e6) / 1e6;
const reg = DF.create(null, [{ desc: { defaults: [{ key: 'building.type', value: 'German Einfamilienhaus', by: 'w' }] } }], {}), WH = reg.num('window.height');

// ---- S6 the shipped sample: its sill-only windows convert with window.height yellow, none blocks ----
const A0 = run(T0), shipped = wins(A0).filter(w => w.sill_source === 'schedule');
ok('S6 the public sample as shipped: ' + shipped.length + ' sill-only window(s) take window.height ' + WH + ' yellow, none GAP:no_elevation_match, one heights_defaulted row',
  shipped.length >= 1 && A0.yellowWindows === shipped.length && shipped.every(w => w.height_source === 'default' && r6(w.height) === WH) && !gaps(A0).some(g => g.code === 'GAP:no_elevation_match') &&
  ((A0.verdict || {}).advisory || []).filter(x => x.code === 'GAP:heights_defaulted' && x.detail.setting === 'window.height').length === 1,
  shipped.map(w => w.sheet + ':' + w.label + ' sill ' + w.sill + ' h ' + w.height).join(', ') + ' yellowWindows=' + A0.yellowWindows);
// ---- S0 the target: an upper-floor window on the north face that the elevation shows (one box) ----
const LV = Object.fromEntries((A0.ST || []).map(st => [st.sheet, st.level]));
const tgt = wins(A0).find(w => w.sheet === 'plan_og.dxf' && w.face === 'maxY' && w.from_elevation && (w.elev_members || []).length === 1);
ok('S0 not vacuous: the set has elevations; an OG north window has a box on elev_N.dxf', !!tgt,
  tgt ? 'handle=' + tgt.handle + ' sill=' + tgt.sill + ' height=' + tgt.height + ' members=' + JSON.stringify(tgt.elev_members) : 'not found');
if (!tgt) { console.log('§RESULT judged=' + judged + ' fails=' + fails + ' INCONCLUSIVE'); process.exit(2); }
const PL = tgt.sheet, LVL = LV[PL] || 0;
const cx = r6((tgt.bbox[0] + tgt.bbox[2]) / 2 * 1000), cy = r6((tgt.bbox[1] + tgt.bbox[3]) / 2 * 1000), W = Math.round((tgt.bbox[2] - tgt.bbox[0]) * 1000);
let DROPPED = null;
const variant = o => { const T = Object.assign({}, T0);
  if (o.dropBox) { const d_ = dropBox(T0['elev_N.dxf'], tgt.bbox[0] * 1000, tgt.bbox[2] * 1000, Math.round((LVL + tgt.sill) * 1000), Math.round((LVL + tgt.sill + tgt.height) * 1000)); T['elev_N.dxf'] = d_.text; DROPPED = d_.n; }
  if (o.entry) { T[PL] = addMark(addMark(T[PL], '@TAG=window,W56_TEST', cx, cy), '@SCHEDULE=W56_TEST,window,' + W + ',,1020'); }
  (o.extra || []).forEach(m => { T[PL] = addMark(T[PL], m); }); return T; };
const same = r => wins(r).find(w => w.handle === tgt.handle && w.sheet === PL);
const base = A0.yellowWindows || 0;

// ---- S5 first (the guard): box removed, NO entry -> blocked as today ----
const E = run(variant({ dropBox: true })), e = same(E);
ok('S5 box removed and no entry: GAP:no_elevation_match as today (the narrow rule does not weaken the gate)', DROPPED === 1 && !e && gaps(E).some(g => g.code === 'GAP:no_elevation_match' && g.handle === tgt.handle),
  'boxes removed=' + DROPPED + ' window=' + (e ? e.height_source : 'none') + ' gaps=' + JSON.stringify(codes(gaps(E))));

// ---- S1 / S2 the rule ----
const B = run(variant({ dropBox: true, entry: true })), b = same(B), V = B.verdict || {};
ok('S1 box removed + @SCHEDULE=..,window,' + W + ',,1020: sill 1.02 (the entry) and height window.height ' + WH + ' (default), no GAP:no_elevation_match',
  !!b && r6(b.sill) === 1.02 && r6(b.height) === WH && b.height_source === 'default' && b.sill_source === 'schedule' && !gaps(B).some(g => g.code === 'GAP:no_elevation_match' && g.handle === tgt.handle) && B.yellowWindows === base + 1,
  b ? 'sill=' + b.sill + ' height=' + b.height + ' src=' + b.height_source + '/' + b.sill_source + ' label=' + b.label + ' yellowWindows=' + B.yellowWindows : 'window missing; gaps=' + JSON.stringify(codes(gaps(B))));
const hd = (V.advisory || []).filter(x => x.code === 'GAP:heights_defaulted'), hb = (V.blocking || []).filter(x => x.code === 'GAP:heights_defaulted');
ok('S2 one GAP:heights_defaulted row for window.height (all sill-only windows together), advisory (not blocking), naming value + source', hd.length === 1 && hd[0].detail.count === base + 1 && !hb.length && hd[0].detail.setting === 'window.height' && hd[0].detail.value === WH && !!hd[0].detail.source,
  hd.map(x => x.detail.setting + '=' + x.detail.value + ' (' + x.detail.source + ') ' + x.detail.reason).join(' | ') + ' blocking-rows=' + hb.length);
console.log('§DXF-L56 base blocking=' + JSON.stringify(codes((A0.verdict || {}).blocking)) + ' | rule blocking=' + JSON.stringify(codes(V.blocking)));
ok('S2b the set blocks on nothing more than the unedited public set does', JSON.stringify(codes(V.blocking)) === JSON.stringify(codes((A0.verdict || {}).blocking)), '');

// ---- S3 the drawing's @DEFAULT wins ----
const C = run(variant({ dropBox: true, entry: true, extra: ['@DEFAULT=window.height,1.35'] })), c = same(C);
ok('S3 @DEFAULT=window.height,1.35 -> the window 1.35 (stated)', !!c && r6(c.height) === 1.35 && c.height_source === 'default', c ? 'height=' + c.height : 'missing');

// ---- S4 the elevation wins over the entry ----
const D = run(variant({ entry: true })), d = same(D);
ok('S4 box kept + the sill-only entry: the elevation\'s box wins (height ' + tgt.height + ')', !!d && d.from_elevation && r6(d.height) === r6(tgt.height) && D.yellowWindows === base,
  d ? 'height=' + d.height + ' from_elevation=' + !!d.from_elevation + ' yellowWindows=' + D.yellowWindows : 'missing');

// ---- S1 falsifier ----
process.env.DXF_NO_SCHED_SILL_ONLY = '1';
const F = run(variant({ dropBox: true, entry: true })); delete process.env.DXF_NO_SCHED_SILL_ONLY;
const fj = JSON.stringify(F.refused || []) + JSON.stringify((F.verdict || {}).blocking || []) + JSON.stringify(gaps(F));
ok('S1-F DXF_NO_SCHED_SILL_ONLY=1: the entry is MARK:malformed (today\'s behaviour)', /MARK:malformed/.test(fj) && !(same(F) && same(F).height_source === 'default'), 'malformed=' + /MARK:malformed/.test(fj));
console.log('§RESULT judged=' + judged + ' fails=' + fails + ' ' + (fails ? 'FAIL' : 'PASS'));
process.exit(fails ? 1 : 0);
