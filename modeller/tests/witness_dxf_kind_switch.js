#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-L59 (prompts/DXF2BIM_MODELLER_LANE.md §L59, superseding §L58's handle form; K1 / K2 heights under §L60's falsifier; BIMCompiler PDF2BIM_VECTOR_PROBE.md §82.2 (b)/(c)). Read the log after every run; exit code is not evidence.
// THE ISSUES THIS PROVES OR DISPROVES (§L58 REVIEW): (1) A-DOOR-DFLT meant both "kind inferred" (a scan) and "operation not stated" (a std2d export, the IFC states the kind),
// so an IFC door was offered "Make it a window"; (2) the switch keyed on an entity number a re-emitted sheet renumbers. Now the kind is a POSITIONAL marking at the
// opening, @KIND=door|window[,inferred]: only an inferred one is a yellow row, a stated one wins, and it survives renumbering.
// Input: the PUBLIC sanitised DE-1 sheets (samples/german_house_scan); its garage door carries @KIND=door,inferred (the writer's, PDF2BIM §82.2 c).
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), SMP = path.join(R, '..', 'samples', 'german_house_scan');
const I = require(path.join(R, 'dxf2bim_import.js')), P = require(path.join(R, 'dxf2prep.js')), DF = require(path.join(R, 'dxf2defaults.js'));
let fails = 0, judged = 0; const ok = (id, c, m) => { judged++; console.log((c ? '§PASS ' : '§FAIL ') + id + (m ? '  ' + m : '')); if (!c) fails++; };
const files = fs.existsSync(SMP) ? fs.readdirSync(SMP).filter(f => f.endsWith('.dxf')).sort() : [];
if (files.length !== 7) { console.log('§SKIP W-L59 the public DE-1 sample is absent (INCONCLUSIVE: nothing judged): ' + SMP); process.exit(2); }
const T0 = Object.fromEntries(files.map(f => [f, fs.readFileSync(path.join(SMP, f), 'utf8')]));
const txt = (m, x, y) => ['0', 'TEXT', '8', 'DXF2BIM-MARK', '10', String(x), '20', String(y), '30', '0', '40', '150', '1', m];
const addAt = (t, m, x, y) => { const L = t.split('\n'); const i = L.lastIndexOf('ENDSEC'); L.splice(i - 1, 0, ...txt(m, x, y)); return L.join('\n'); };
const prepend = (t, ents) => { const L = t.split('\n'); const i = L.indexOf('ENTITIES'); L.splice(i + 1, 0, ...ents); return L.join('\n'); };
const KIND_RE = /\n0\nTEXT\n8\nDXF2BIM-MARK\n10\n([-\d.]+)\n20\n([-\d.]+)\n30\n0\n40\n150\n1\n@KIND=door,inferred\n/;
const km = KIND_RE.exec(T0['plan_eg.dxf']);
const run = (edit, env) => { const T = Object.assign({}, T0); T['plan_eg.dxf'] = edit ? edit(T['plan_eg.dxf']) : T['plan_eg.dxf'];
  const old = {}; Object.keys(env || {}).forEach(k => { old[k] = process.env[k]; process.env[k] = env[k]; });
  try { const names = Object.keys(T).sort(); return I.convert(I.readSheets(names.map(n => ({ name: n, text: T[n] })), { prep: P, prepChoices: {} }), {}); }
  finally { Object.keys(env || {}).forEach(k => { if (old[k] === undefined) delete process.env[k]; else process.env[k] = old[k]; }); } };
const ops = (r, which) => { const st = (r.ST || []).find(s => s.sheet === 'plan_eg.dxf'); return st ? (st[which] || []).filter(o => o.op_type === 'DXF_OPENING') : []; };
const near = (o, x) => { const p = o.params; const a = p.hinge ? p.hinge[0] : p.bbox[0]; return Math.abs(a - x) < 0.01; };
const adv = (r, c) => ((r.verdict || {}).advisory || []).filter(x => x.code === c);
const blk = r => JSON.stringify(((r.verdict || {}).blocking || []).reduce((o, x) => { o[x.code] = (o[x.code] || 0) + 1; return o; }, {}));
const r6 = v => Math.round(v * 1e6) / 1e6;
const doorIt = r => ((adv(r, 'GAP:kind_inferred')[0] || { detail: {} }).detail.items || []).filter(i => i.read_as === 'door');   // §L61: the row also lists the inferred WINDOWS; these claims are about the garage door's item
const reg = DF.create(null, [{ desc: { defaults: [{ key: 'building.type', value: 'German Einfamilienhaus', by: 'w' }] } }], {});
const WS = reg.num('window.sill'), WH = reg.num('window.height'), DH = reg.num('door.height');
const GX = -2.0015, KX = km ? Number(km[1]) : NaN, KY = km ? Number(km[2]) : NaN;

const A = run(), dA = ops(A, 'after').find(o => near(o, GX)), rowA = adv(A, 'GAP:kind_inferred');
ok('K0 not vacuous: the sample garage door carries @KIND=door,inferred inside its swing box -> a door, one kind_inferred row naming it', !!km && !!dA && dA.params.kind === 'door' && dA.params.kind_source === 'inferred' && rowA.length === 1 && doorIt(A).length === 1 && doorIt(A)[0].x === KX,
  'mark=' + (km ? km[1] + ',' + km[2] : 'none') + ' door=' + (dA ? dA.params.handle + ' ' + dA.params.kind + ' ' + dA.params.kind_source : 'none') + ' rows=' + rowA.length + ' items=' + JSON.stringify(rowA[0] && rowA[0].detail.items));
const base = blk(A);
// K1 the user states window at the same point
// §L60: K1 / K2 judge the §L58 DEFAULT path, so they run with DXF_NO_KIND_EVIDENCE=1 (W-L60 judges the evidence path)
const NOEV = { DXF_NO_KIND_EVIDENCE: '1' };
const B = run(t => addAt(t, '@KIND=window', KX, KY), NOEV), wB = ops(B, 'after').find(o => near(o, GX));
const hdB = adv(B, 'GAP:heights_defaulted').map(x => x.detail.setting);
ok('K1 @KIND=window (stated) at the inferred point: a window in the same gap (x ' + GX + '..' + r6(GX + 1.01) + '), sill ' + WS + ' / height ' + WH + ' default, the door left the kind_inferred row, blocking as before',
  !!wB && wB.params.kind === 'window' && wB.params.kind_source === 'stated' && r6(wB.params.bbox[2]) === r6(GX + 1.01) && r6(wB.params.sill) === WS && r6(wB.params.height) === WH && !doorIt(B).length && hdB.includes('window.sill') && hdB.includes('window.height') && blk(B) === base,
  wB ? 'kind=' + wB.params.kind + '/' + wB.params.kind_source + ' bbox=' + wB.params.bbox + ' sill=' + wB.params.sill + ' h=' + wB.params.height + ' rows=' + hdB + ' blocking=' + blk(B) : 'missing');
const F = run(t => addAt(t, '@KIND=window', KX, KY), { DXF_NO_KIND: '1' });
ok('K1-F DXF_NO_KIND=1: @KIND is MARK:malformed', /MARK:malformed/.test(JSON.stringify(F.refused || [])), JSON.stringify(F.refused || null).slice(0, 140));
// K2 window -> door at a garage window's centre
const win = ops(A, 'before').find(o => o.params.kind === 'window' && o.params.bbox && o.params.bbox[2] < -4 && o.params.bbox[1] < -11.5), Wb = win.params.bbox;
const C = run(t => addAt(t, '@KIND=door', r6((Wb[0] + Wb[2]) / 2 * 1000), r6((Wb[1] + Wb[3]) / 2 * 1000)), NOEV), dC = ops(C, 'after').find(o => o.params.handle === win.params.handle);
ok('K2 @KIND=door at the garage window: a door ' + win.params.width + ' wide, hinge at the gap start on the inside face, door.height ' + DH + ' default',
  !!dC && dC.params.kind === 'door' && r6(dC.params.hinge[0]) === r6(Wb[0]) && r6(dC.params.hinge[1]) === r6(Wb[3]) && r6(dC.params.height) === DH && dC.params.height_source === 'default',
  dC ? 'hinge=' + dC.params.hinge + ' swing=' + dC.params.swing_start_deg + '..' + dC.params.swing_end_deg + ' h=' + dC.params.height : 'missing');
// K3 gap 1: no inferred marking = a std2d-export-like default door (operation not stated, kind stated) -> door_defaulted row, NO kind_inferred row (no switch offered)
const D = run(t => t.replace(KIND_RE, '\n'));
ok('K3 (gap 1) without the inferred marking the A-DOOR-DFLT door is listed for its SWING only: door_defaulted 1, no kind_inferred item for the door', adv(D, 'GAP:door_defaulted').length === 1 && !doorIt(D).length && /operation is not stated/.test(adv(D, 'GAP:door_defaulted')[0].detail.reason),
  'door_defaulted=' + adv(D, 'GAP:door_defaulted').length + ' door items=' + doorIt(D).length + ' "' + (adv(D, 'GAP:door_defaulted')[0] || { detail: {} }).detail.reason + '"');
// K4 gap 2: 5 entities before the door renumber every handle; the positional @KIND still switches the same opening
const E = run(t => addAt(prepend(t, [].concat(...[1, 2, 3, 4, 5].map(() => txt('@UNITS=mm', -9000, -9000)))), '@KIND=window', KX, KY)), wE = ops(E, 'after').find(o => near(o, GX));
ok('K4 (gap 2) every handle shifted by 5 entities: @KIND=window at the point still makes the SAME gap a window', !!wE && wE.params.kind === 'window' && String(wE.params.handle) !== String(dA.params.handle),
  wE ? 'handle ' + dA.params.handle + ' -> ' + wE.params.handle + ' kind=' + wE.params.kind : 'missing');
// K5 a point on no opening / a wrong kind
const G = run(t => addAt(t, '@KIND=window', 30000, 30000)), H = run(t => addAt(t, '@KIND=roof', KX, KY));
ok('K5 a point on no opening -> GAP:kind_unmatched (advisory), blocking unchanged; @KIND=roof -> MARK:malformed', adv(G, 'GAP:kind_unmatched').length === 1 && blk(G) === base && /MARK:malformed/.test(JSON.stringify(H.refused || [])),
  'unmatched=' + adv(G, 'GAP:kind_unmatched').length + ' roof=' + JSON.stringify(H.refused || null).slice(0, 100));
// K6 stated door + inferred door at one point -> stated, no row
const K = run(t => addAt(t, '@KIND=door', KX, KY)), dK = ops(K, 'after').find(o => near(o, GX));
ok('K6 a stated @KIND=door beside the inferred one: the door is stated (kept), no kind_inferred item for it', !!dK && dK.params.kind === 'door' && dK.params.kind_source === 'stated' && !doorIt(K).length, dK ? dK.params.kind_source : 'missing');
console.log('§RESULT judged=' + judged + ' fails=' + fails + ' ' + (fails ? 'FAIL' : 'PASS'));
process.exit(fails ? 1 : 0);
