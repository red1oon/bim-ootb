#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-L58 (prompts/DXF2BIM_MODELLER_LANE.md §L58; BIMCompiler PDF2BIM_VECTOR_PROBE.md §82.2 (b)). Read the log after every run; exit code is not evidence.
// THE ISSUE THIS PROVES OR DISPROVES: an opening's kind inferred from evidence + convention arrives yellow (A-DOOR-DFLT), but the user had no way to say "it is the
// other kind" without redrawing the sheet. @KIND=handle:<h>,<door|window> must rebuild the opening as the other kind in the SAME gap of the SAME wall, its heights the
// resolver's yellow defaults, and change nothing else.
// Input: the PUBLIC sanitised DE-1 sheets (samples/german_house_scan) with @KIND markings added in the test.
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), SMP = path.join(R, '..', 'samples', 'german_house_scan');
const I = require(path.join(R, 'dxf2bim_import.js')), P = require(path.join(R, 'dxf2prep.js')), DF = require(path.join(R, 'dxf2defaults.js'));
let fails = 0, judged = 0; const ok = (id, c, m) => { judged++; console.log((c ? '§PASS ' : '§FAIL ') + id + (m ? '  ' + m : '')); if (!c) fails++; };
const files = fs.existsSync(SMP) ? fs.readdirSync(SMP).filter(f => f.endsWith('.dxf')).sort() : [];
if (files.length !== 7) { console.log('§SKIP W-L58 the public DE-1 sample is absent (INCONCLUSIVE: nothing judged): ' + SMP); process.exit(2); }
const T0 = Object.fromEntries(files.map(f => [f, fs.readFileSync(path.join(SMP, f), 'utf8')]));
const addMark = (t, m) => { const L = t.split('\n'); const i = L.lastIndexOf('ENDSEC'); L.splice(i - 1, 0, '0', 'TEXT', '8', 'DXF2BIM-MARK', '10', '-3000.0', '20', '-12000.0', '30', '0', '40', '150', '1', m); return L.join('\n'); };
const run = (marks, env) => { const T = Object.assign({}, T0); (marks || []).forEach(m => { T['plan_eg.dxf'] = addMark(T['plan_eg.dxf'], m); });
  const old = {}; Object.keys(env || {}).forEach(k => { old[k] = process.env[k]; process.env[k] = env[k]; });
  try { const names = Object.keys(T).sort(); return I.convert(I.readSheets(names.map(n => ({ name: n, text: T[n] })), { prep: P, prepChoices: {} }), {}); }
  finally { Object.keys(env || {}).forEach(k => { if (old[k] === undefined) delete process.env[k]; else process.env[k] = old[k]; }); } };
const after = (r, h) => { const st = (r.ST || []).find(s => s.sheet === 'plan_eg.dxf'); return st ? (st.after || []).find(o => o.op_type === 'DXF_OPENING' && String(o.params.handle) === String(h)) : null; };
const before = (r, f) => { const st = (r.ST || []).find(s => s.sheet === 'plan_eg.dxf'); return st ? (st.before || []).filter(o => o.op_type === 'DXF_OPENING').find(f) : null; };
const codes = a => (a || []).reduce((o, x) => { o[x.code] = (o[x.code] || 0) + 1; return o; }, {});
const adv = (r, c) => ((r.verdict || {}).advisory || []).filter(x => x.code === c);
const r6 = v => Math.round(v * 1e6) / 1e6;
const reg = DF.create(null, [{ desc: { defaults: [{ key: 'building.type', value: 'German Einfamilienhaus', by: 'w' }] } }], {});
const WS = reg.num('window.sill'), WH = reg.num('window.height'), DH = reg.num('door.height');

const A = run([]), door = before(A, o => o.params.layer === 'A-DOOR-DFLT' && o.params.kind === 'door'), win = before(A, o => o.params.kind === 'window' && o.params.bbox && o.params.bbox[0] < -4 && o.params.bbox[2] < -4 && o.params.bbox[1] < -11.5);
ok('K0 not vacuous: the garage back door (A-DOOR-DFLT) is a door; a garage S window exists', !!door && !!win, 'door=' + (door ? door.params.handle + ' hinge ' + door.params.hinge + ' w ' + door.params.width : 'none') + ' window=' + (win ? win.params.handle + ' bbox ' + win.params.bbox : 'none'));
if (!door || !win) { console.log('§RESULT judged=' + judged + ' fails=' + fails + ' INCONCLUSIVE'); process.exit(2); }
const baseBlk = JSON.stringify(codes((A.verdict || {}).blocking));

// K1 door -> window
const B = run(['@KIND=handle:' + door.params.handle + ',window']), bw = after(B, door.params.handle), D = door.params;
const x0 = Math.min(D.hinge[0], D.hinge[0] + D.width), x1 = Math.max(D.hinge[0], D.hinge[0] + D.width);
const hdB = adv(B, 'GAP:heights_defaulted').map(x => x.detail.setting).sort();
ok('K1 @KIND=handle:' + D.handle + ',window: a window in the same gap (x ' + r6(x0) + '..' + r6(x1) + ', the wall band), sill ' + WS + ' / height ' + WH + ' default, no door_defaulted row, heights_defaulted window.sill + window.height, blocking as before',
  !!bw && bw.params.kind === 'window' && r6(bw.params.bbox[0]) === r6(x0) && r6(bw.params.bbox[2]) === r6(x1) && r6(bw.params.sill) === WS && r6(bw.params.height) === WH && bw.params.height_source === 'default' &&
  !adv(B, 'GAP:door_defaulted').length && hdB.includes('window.sill') && hdB.includes('window.height') && JSON.stringify(codes((B.verdict || {}).blocking)) === baseBlk,
  bw ? 'kind=' + bw.params.kind + ' bbox=' + bw.params.bbox + ' sill=' + bw.params.sill + ' h=' + bw.params.height + ' src=' + bw.params.height_source + ' rows=' + hdB + ' door_defaulted=' + adv(B, 'GAP:door_defaulted').length + ' blocking=' + JSON.stringify(codes((B.verdict || {}).blocking)) : 'missing');
const F = run(['@KIND=handle:' + door.params.handle + ',window'], { DXF_NO_KIND: '1' });
ok('K1-F DXF_NO_KIND=1: @KIND is MARK:malformed and the door stays a door', /MARK:malformed/.test(JSON.stringify(F.refused || []) + JSON.stringify((F.verdict || {}).blocking || [])) || (after(F, door.params.handle) || {}).params && after(F, door.params.handle).params.kind === 'door',
  'refused=' + JSON.stringify(F.refused || null).slice(0, 160));

// K2 window -> door
const C = run(['@KIND=handle:' + win.params.handle + ',door']), cd = after(C, win.params.handle), Wb = win.params.bbox;
ok('K2 @KIND=handle:' + win.params.handle + ',door: a door of the window\'s width, hinge at the gap start on the inside face, door.height ' + DH + ' default',
  !!cd && cd.params.kind === 'door' && r6(cd.params.width) === r6(win.params.width) && r6(cd.params.hinge[0]) === r6(Wb[0]) && r6(cd.params.hinge[1]) === r6(Wb[3]) && r6(cd.params.height) === DH && cd.params.height_source === 'default' && adv(C, 'GAP:heights_defaulted').some(x => x.detail.setting === 'door.height'),
  cd ? 'kind=' + cd.params.kind + ' w=' + cd.params.width + ' hinge=' + cd.params.hinge + ' swing=' + cd.params.swing_start_deg + '..' + cd.params.swing_end_deg + ' h=' + cd.params.height + ' src=' + cd.params.height_source : 'missing');

// K3 no opening / malformed
const E = run(['@KIND=handle:FFFF,window']);
ok('K3a @KIND on a handle with no opening -> GAP:kind_unmatched advisory, nothing else changes', adv(E, 'GAP:kind_unmatched').length === 1 && JSON.stringify(codes((E.verdict || {}).blocking)) === baseBlk && (after(E, door.params.handle) || {}).params.kind === 'door',
  'unmatched=' + adv(E, 'GAP:kind_unmatched').length);
const G = run(['@KIND=handle:' + door.params.handle + ',roof']);
ok('K3b @KIND=handle:<door>,roof -> MARK:malformed', /MARK:malformed/.test(JSON.stringify(G.refused || []) + JSON.stringify((G.verdict || {}).blocking || [])), JSON.stringify(G.refused || null).slice(0, 160));
console.log('§RESULT judged=' + judged + ' fails=' + fails + ' ' + (fails ? 'FAIL' : 'PASS'));
process.exit(fails ? 1 : 0);
