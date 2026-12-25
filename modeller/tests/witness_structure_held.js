#!/usr/bin/env node
// PROVES: modeller/arc_editable.js the file's own structure as an editable group
/**
 * # ⚠ DO NOT REMOVE — W-STRUCTURE-HELD (prompts/SPEC_MOVE_GRID.md §1). Read the log after every run.
 * ISSUE: the Modeller held the architecture only: a file's own columns and beams could not be edited, and a grid line left them behind.
 * Node, no browser: the real seed, op-log, fold and row reader through node_page.js. The kept-log rule and the missing skeleton are judged in a real page (witness_structure_held_page.js).
 * RED control: MODELLER_SRC=<main>/modeller must FAIL.
 */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), SRC = process.env.MODELLER_SRC, T = '§STRUCTURE-W ', key = process.argv[2];
let pass = 0, fail = 0, inc = 0; const chk = (n, c, e) => { if (c) pass++; else fail++; console.log(T + (c ? 'PASS ' : 'FAIL ') + key + ' ' + n + ' | ' + e); return !!c; }, J = JSON.stringify;
const DBF = { HospitalGarage: 'Garage', Duplex: 'Duplex', Hospital: 'Hospital' }, OVER = { Hospital: 1 };
async function one() {
  const P = await require('./node_page.js').page({ src: SRC }), w = window, O = P.O, A = w.ArcEditable, geo = await P.geoFile(key); if (!geo) { inc++; console.log(T + 'INCONCLUSIVE ' + key + ' | no geometry file'); return; }
  const db = new w.SQL.Database(fs.readFileSync(path.join(P.MOD, DBF[key] + '_ARC.db'))), g = new w.SQL.Database(fs.readFileSync(geo)), pf = path.join(P.MOD, 'patches', DBF[key] + '_ARC.db.sql'); if (fs.existsSync(pf)) P.applyPatch(db, fs.readFileSync(pf, 'utf8'));
  const q = s => { const r = db.exec(s); return r.length ? r[0].values : []; }, str = q("SELECT guid FROM elements_meta WHERE discipline='STR'").map(r => r[0]), all = q('SELECT guid FROM elements_meta').length;
  const rows = () => O.db.exec('SELECT id, op_type, parameters, output_guid, gid FROM kernel_ops ORDER BY id')[0].values, group = x => O.db.exec("SELECT COUNT(*) FROM kernel_ops WHERE gid='" + x + "'")[0].values[0][0] > 0;
  const seed = async structure => A.seedArc(db, { structure, hasGroup: group, geoDb: g, building: key, registerGeometry: x => w.Bonsai.library.registerRealGeometry(x), commitGroup: (ops, gid) => O.commitSeedGroup(ops, gid, { verify: false }) });
  await O.setModelKey('sh0_' + key); await seed(false); const arc = rows();
  await O.setModelKey('sh1_' + key); const r = await seed(true), now = rows(), H = r.structure || { held: 0 }, fid = w.__arcFidByGuid;
  chk('S2 the architecture is what it was: same rows, same ids', J(now.slice(0, arc.length)) === J(arc), 'arc rows=' + arc.length + ' all rows=' + now.length);
  if (OVER[key]) { chk('S6 over the limit: nothing held, and said', H.held === 0 && H.reason === 'too-many-to-draw' && now.length === arc.length, J(H)); return; }
  chk('S1 every structural row of the file is held or refused by name', str.length > 0 && H.held + H.refused === str.length && str.filter(x => fid[x] != null).length === H.held, 'file=' + str.length + ' held=' + H.held + ' refused=' + H.refused + ' ' + J(H.byClass || {})); if (!H.held) return;
  // where the file puts it: the box the Modeller drew against the box of the file's own mesh and placement, computed by the reader the walker uses
  const own = {}, strSet = new Set(str); w.CrossEdges.readBoxes(db, g).forEach(b => { if (b.real && strSet.has(b.guid)) own[b.guid] = b.aabb; }); let worst = 0, n = 0; str.forEach(x => { const a = own[x], b = fid[x] != null && P.box(fid[x]); if (!a || !b) return; n++; a.forEach((v, i) => { worst = Math.max(worst, Math.abs(v - b[i])); }); });
  chk('S3 each stands where the file puts it', n === H.held && worst < 2e-3, 'judged=' + n + ' worst corner ' + worst.toExponential(2) + ' m');
  const cls = Object.fromEntries(q("SELECT guid, ifc_class FROM elements_meta WHERE discipline='STR'")), beam = fid[str.find(x => cls[x] === 'IfcBeam' && fid[x] != null)], b0 = P.box(beam);
  await O.commit({ op_type: 'GEOM_MOVE', parameters: { parent: beam, dx: 1, dy: 0, dz: 0 } }); const b1 = P.box(beam); await O.undo(); const b2 = P.box(beam); await O.redo(); const v = await P.reopen(), b3 = P.box(beam), near = (a, b, d) => a.every((x, i) => Math.abs(x + (i < 2 ? d : 0) - b[i]) < 1e-3);
  const len = O.length, again = await seed(true); chk('S4 a beam of the file moved, undone, redone, saved, reopened; the open after it adds nothing', near(b0, b1, 1) && near(b0, b2, 0) && near(b0, b3, 1) && v.ok && again.structure.held === H.held && O.length === len, 'x ' + [b0, b1, b2, b3].map(b => b[0].toFixed(3)) + ' chain ok=' + v.ok + ' rows=' + len);
  const rest = A.buildSeedOps(db, g, { rest: true, building: key, except: w.__arcFidByGuid }), carried = rest.ops.map(o => o.outputGuid), both = carried.filter(x => w.__arcFidByGuid[x] != null).length, before = A.buildSeedOps(db, g, { rest: true, building: key }).ops.length;
  chk('S7 the export: what is held and what is carried never overlap, and are the file', both === 0 && before - carried.length === H.held, 'held=' + Object.keys(w.__arcFidByGuid).length + ' carried=' + carried.length + ' (was ' + before + ') twice=' + both + ' elements in the file=' + all);
}
if (key) one().catch(e => { console.log(T + 'FAIL ' + key + ' ERROR | ' + String(e && e.stack || e).slice(0, 700).replace(/\n/g, ' ')); fail++; }).then(() => process.stdout.write('\n@@' + pass + ',' + fail + ',' + inc + '\n', () => process.exit(0)));
else Promise.all(Object.keys(DBF).map(k => new Promise(r => cp.execFile(process.execPath, ['--max-old-space-size=6000', __filename, k], { maxBuffer: 1 << 28, timeout: 300000 }, (e, o, x) => { console.log(o.split('\n').filter(l => l.startsWith(T)).join('\n')); const m = /\n@@(\d+),(\d+),(\d+)/.exec(o); if (m) { pass += +m[1]; fail += +m[2]; inc += +m[3]; } else { fail++; console.log(T + 'FAIL ' + k + ' RUN | ' + String(x).slice(-500)); } r(); })))).then(() => { const v = fail ? 'FAIL' : pass && !inc ? 'PASS' : 'INCONCLUSIVE'; console.log(T + 'pass=' + pass + ' fail=' + fail + ' inconclusive=' + inc + ' src=' + (SRC || 'this checkout') + ' verdict=' + v); process.exit(fail ? 1 : v === 'PASS' ? 0 : 2); });
