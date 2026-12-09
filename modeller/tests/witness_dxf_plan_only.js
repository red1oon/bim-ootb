#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-L55 (prompts/DXF2BIM_MODELLER_LANE.md §L55; BIMCompiler PDF2BIM_VECTOR_PROBE.md §82.1). Read the log after every run; exit code is not evidence.
// THE ISSUE THIS PROVES OR DISPROVES: a plan-only set (a catalogue plan: plan + roof outline + printed pitch, nothing vertical) was refused, so the writer invented
// elevations and stated registry heights as the drawing's facts (no yellow). The importer must convert it with every height a YELLOW default from dxf2defaults.
// Input: the PUBLIC sanitised DE-1 sheets (samples/german_house_scan) with the 4 elevations removed and the roof sheet's @LEVEL / @ROOF and ridge height stripped.
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), SMP = path.join(R, '..', 'samples', 'german_house_scan');
const I = require(path.join(R, 'dxf2bim_import.js')), P = require(path.join(R, 'dxf2prep.js')), DF = require(path.join(R, 'dxf2defaults.js'));
let fails = 0, judged = 0; const ok = (id, c, m) => { judged++; console.log((c ? '§PASS ' : '§FAIL ') + id + (m ? '  ' + m : '')); if (!c) fails++; };
// DXF text -> entity blocks (group code / value pairs) and back
const blocks = t => { const L = t.split(/\r?\n/), out = []; let cur = []; for (let k = 0; k + 1 < L.length; k += 2) { if (L[k].trim() === '0' && cur.length) { out.push(cur); cur = []; } cur.push(L[k], L[k + 1]); } if (cur.length) out.push(cur); return out; };
const join = B => B.flat().join('\n') + '\n';
const val = (b, c) => { for (let k = 0; k < b.length; k += 2) if (b[k].trim() === c) return b[k + 1]; return null; };
const dropMarks = (t, re) => join(blocks(t).filter(b => !(b[1] && b[1].trim() === 'TEXT' && re.test((val(b, '1') || '').trim()))));
const addMark = (t, m) => { const B = blocks(t), i = B.findIndex(b => b[1] && b[1].trim() === 'ENDSEC' && B.slice(0, B.indexOf(b)).some(q => q[1] && q[1].trim() === 'TEXT'));
  B.splice(i, 0, ['0', 'TEXT', '8', 'DXF2BIM-MARK', '10', '-3000.0', '20', '-9000.0', '30', '0', '40', '150', '1', m]); return join(B); };
const ridgeZ = (t, z) => join(blocks(t).map(b => b[1] && b[1].trim() === 'LINE' && (val(b, '8') || '').trim() === 'A-ROOF-RIDGE' ? b.map((v, k) => (k % 2 === 1 && (b[k - 1].trim() === '30' || b[k - 1].trim() === '31')) ? String(z) : v) : b));
const files = fs.existsSync(SMP) ? fs.readdirSync(SMP).filter(f => f.endsWith('.dxf')).sort() : [];
if (files.length !== 7) { console.log('§SKIP W-L55 the public DE-1 sample is absent (INCONCLUSIVE: nothing judged): ' + SMP); process.exit(0); }
const T0 = Object.fromEntries(files.map(f => [f, fs.readFileSync(path.join(SMP, f), 'utf8')]));
function planOnly(o) {   // o: { ridge: z | undefined, extra: { sheet: [marks] }, keepElev: [names] }
  const T = {}; o = o || {};
  files.forEach(f => { if (/^elev_/.test(f) && (o.keepElev || []).indexOf(f) < 0) return; T[f] = T0[f]; });
  T['roof.dxf'] = ridgeZ(dropMarks(T['roof.dxf'], /^@(LEVEL|ROOF)=/), o.ridge === undefined ? 0 : o.ridge);
  Object.keys(o.extra || {}).forEach(f => o.extra[f].forEach(m => { T[f] = addMark(T[f], m); }));
  return T;
}
const run = T => { const names = Object.keys(T).sort(); return I.convert(I.readSheets(names.map(n => ({ name: n, text: T[n] })), { prep: P, prepChoices: {} }), {}); };
const codes = a => (a || []).reduce((o, x) => { o[x.code] = (o[x.code] || 0) + 1; return o; }, {});
const box = e => { const z = e.vertices.map(v => v[2]); return [Math.min(...z), Math.max(...z)]; };
const r6 = v => Math.round(v * 1e6) / 1e6;
const reg = DF.create(null, [{ desc: { defaults: [{ key: 'building.type', value: 'German Einfamilienhaus', by: 'w' }] } }], {});
const WH = reg.num('wall.height'), PITCH = 22;

// ---- PO0 / PO1 ----
const A = run(planOnly()), V = A.verdict || {};
const roofSheet = I.readSheets([{ name: 'roof.dxf', text: planOnly()['roof.dxf'] }], { prep: P, prepChoices: {} })[0];
ok('PO0 not vacuous: plans + a roof sheet with @PITCH and no @LEVEL / @ROOF, 0 elevations; the set converts', !A.refused && roofSheet.role === 'roof' && !Object.keys(planOnly()).some(f => /^elev_/.test(f)) && (A.els || []).length > 0,
  'refused=' + JSON.stringify(A.refused || null).slice(0, 300) + ' roof role=' + roofSheet.role + ' why=' + roofSheet.why + ' elements=' + (A.els || []).length);
const hd = (V.advisory || []).filter(x => x.code === 'GAP:heights_defaulted');
ok('PO1 no QF:face_no_elev, no GAP:no_elevation_for_face; one GAP:heights_defaulted per key used, each naming value + source', !codes(V.blocking)['QF:face_no_elev'] && !codes(V.blocking)['GAP:no_elevation_for_face'] && !codes(V.advisory)['GAP:no_elevation_for_face'] && hd.length >= 1 && hd.every(x => x.detail && x.detail.setting && /\d/.test(x.message || '')),
  'blocking=' + JSON.stringify(codes(V.blocking)) + ' heights_defaulted=' + hd.map(x => x.detail.setting).join(','));
console.log('§PLAN_ONLY verdict=' + V.verdict + ' blocking=' + JSON.stringify(codes(V.blocking)) + ' advisory=' + JSON.stringify(codes(V.advisory)));
hd.forEach(x => console.log('§PLAN_ONLY yellow ' + x.detail.setting + ' = ' + x.detail.value + ' (' + x.detail.source + ')'));

// ---- PO2 wall tops: the top storey (OG @LEVEL 2.855) rises wall.height; @DEFAULT=wall.height,2.75 moves it ----
const ogTop = r => { const st = (r.ST || []).slice(-1)[0]; return st ? r6(st.top) : null; };
const B = run(planOnly({ extra: { 'plan_eg.dxf': ['@DEFAULT=wall.height,2.75'] } }));
ok('PO2 the top storey runs to its @LEVEL + wall.height (German type ' + WH + ', source type); @DEFAULT=wall.height,2.75 -> + 2.75', ogTop(A) === r6(2.855 + WH) && ogTop(B) === r6(2.855 + 2.75), 'top=' + ogTop(A) + ' with 2.75: ' + ogTop(B));

// ---- PO3 openings: unscheduled windows take window.sill / window.height, scheduled ones keep theirs ----
const ops = r => [].concat(...(r.ST || []).map(st => st.after.filter(o => o.op_type === 'DXF_OPENING').map(o => Object.assign({ storey: st.name }, o.params))));
const op = ops(A), wins = op.filter(o => o.kind === 'window'), wd = wins.filter(o => o.height_source === 'default'), ws = wins.filter(o => o.height_source === 'schedule');
const S0 = reg.num('window.sill'), H0 = reg.num('window.height');
ok('PO3 every window has a height: unscheduled ones window.sill ' + S0 + ' / window.height ' + H0 + ' (default; §L56 a sill-only entry keeps its stated sill 1.02), scheduled ones their schedule', wins.length > 0 && wins.every(o => !o.pending_elevation) && wd.every(o => r6(o.sill) === (o.sill_source === 'schedule' ? 1.02 : S0) && r6(o.height) === H0) && wd.length + ws.length + wins.filter(o => o.height_source === 'elevation').length === wins.length,
  'windows=' + wins.length + ' default=' + wd.length + ' schedule=' + ws.length + ' sources=' + JSON.stringify(wins.reduce((o, w) => { o[w.height_source] = (o[w.height_source] || 0) + 1; return o; }, {})));

const doors = op.filter(o => o.kind === 'door'), dsrc = doors.reduce((o, d) => { o[d.height_source] = (o[d.height_source] || 0) + 1; return o; }, {});
console.log('§PLAN_ONLY doors=' + doors.length + ' sources=' + JSON.stringify(dsrc) + (dsrc.default ? '' : ' (every DE-1 door is scheduled: the door.height default is not exercised here; the catalogue set exercises it)'));
// ---- PO4 ridge derived ----
const roofTop = r => { const rf = (r.els || []).filter(e => e.class === 'IfcRoof'); return rf.length ? r6(Math.max(...rf.map(e => box(e)[1]))) : null; };
const C = run(planOnly({ ridge: 9000 }));
const rA = roofTop(A), rB = roofTop(B), planes = (A.els || []).filter(e => e.class === 'IfcRoof').length;
ok('PO4 the ridge is derived from the wall top + tan(pitch) x the half span: 2 roof planes, it rises by 0.12 with wall.height 2.75 (+0.12)', planes >= 2 && rA !== null && Math.abs((rB - rA) - (2.75 - WH)) < 1e-3, 'planes=' + planes + ' ridge=' + rA + ' with 2.75: ' + rB + ' ridge line z stated 9.0 -> ' + roofTop(C));
ok('PO4b a ridge line that STATES its height keeps it (9.0 m)', roofTop(C) !== null && Math.abs(roofTop(C) - 9.0) < 0.1, 'stated 9.0 -> roof top ' + roofTop(C));

// ---- PO5 the slab between storeys: the lower storey's walls stop synth.slab.thickness under the upper @LEVEL ----
const T5 = reg.num('synth.slab.thickness'), eg = (A.ST || [])[0], egH = eg ? [...new Set(eg.after.filter(o => o.op_type === 'DXF_WALL' && o.params.height_source === 'default').map(o => r6(o.params.base + o.params.height)))] : [];
const sz2 = A.slabZ && A.slabZ['Level 2'];
ok('PO5 the lower storey\'s default walls run to 2.855 - synth.slab.thickness ' + T5 + ' (the slab above sits on them); the upper slab has an underside', egH.length >= 1 && egH.includes(r6(2.855 - T5)) && sz2 && Math.abs(sz2.bottom - r6(2.855 - T5)) < 1e-6,
  'EG default wall tops=' + JSON.stringify(egH) + ' Level 2 slab ' + JSON.stringify(sz2 && { top: sz2.top, bottom: sz2.bottom, gaps: (sz2.gaps || []).map(g => g.code) }));

// ---- PO6 one elevation: not plan-only, today's rules ----
const D = run(planOnly({ keepElev: ['elev_S.dxf'] }));
ok('PO6 a set with ONE elevation is not plan-only: refused or blocked as on main (no default heights)', !!(D.refused || codes((D.verdict || {}).blocking)['QF:face_no_elev']) && !((D.verdict || {}).advisory || []).some(x => x.code === 'GAP:heights_defaulted'),
  'refused=' + JSON.stringify(D.refused || null).slice(0, 200) + ' blocking=' + JSON.stringify(codes((D.verdict || {}).blocking)));

// ---- F1 the switch: today's refusals exactly ----
process.env.DXF_NO_PLANONLY = '1'; const F = run(planOnly()); delete process.env.DXF_NO_PLANONLY;
ok('F1 DXF_NO_PLANONLY=1: refused "no elevation" as on main', !!F.refused && F.refused.some(x => /no elevation/.test(x.reason)), JSON.stringify(F.refused || null).slice(0, 200));

console.log('§RESULT judged=' + judged + ' fails=' + fails + ' ' + (fails ? 'FAIL' : judged ? 'PASS' : 'VACUOUS')); process.exit(fails ? 1 : 0);
