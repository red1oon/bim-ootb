#!/usr/bin/env node
// PROVES: modeller/dagevu_engine.js only the touching pairs that moved are asked
/**
 * # ⚠ DO NOT REMOVE — W-GRID-STEP-PAIRS (prompts/SPEC_MOVE_GRID.md §7). Read the log after every run.
 * ISSUE: every step of a grid drag asked every touching pair of the building (Hospital: 28,784), moved or not. Asking fewer must not change one answer.
 * Node: Hospital's real elements and real pairs; the reference asks every pair, as the engine did. RED control: a moved pair left out of the index must be seen.
 */
'use strict';
const fs = require('fs'), path = require('path'), NP = require('./node_page.js'), GC = require('../grid_carry.js'), DE = require('../dagevu_engine.js'), casc = require('../sdg_cascade.js'), gate = require('../sdg_gate.js');
const T = '§GRID-STEP-PAIRS '; let pass = 0, fail = 0; const chk = (n, c, e) => { if (c) pass++; else fail++; console.log(T + (c ? 'PASS ' : 'FAIL ') + n + ' | ' + e); };
(async () => {
  const P = await NP.page({}), w = window, geo = await P.geoFile('Hospital'); if (!geo) { console.log(T + 'INCONCLUSIVE no geometry file of Hospital | verdict=INCONCLUSIVE'); process.exit(2); }
  const db = new w.SQL.Database(fs.readFileSync(path.join(P.MOD, 'Hospital_ARC.db'))), g = new w.SQL.Database(fs.readFileSync(geo)), cls = Object.fromEntries(db.exec('SELECT guid, ifc_class FROM elements_meta')[0].values);
  const guidByFid = {}, fidByGuid = {}, box = {}, E = []; w.CrossEdges.readBoxes(db, g).filter(b => b.real).forEach((b, i) => { const f = i + 1; guidByFid[f] = b.guid; fidByGuid[b.guid] = f; box[f] = Array.from(b.aabb); E.push({ guid: f, cls: cls[b.guid], box: box[f] }); });
  const X = w.CrossEdges.deriveAll(db), eng = new DE.DagevuEngine({ guidByFid, fidByGuid, fills: X.fills, abuts: X.abuts, cascade: casc, gate });
  const every = (c, o) => {   // the reference: the state after the move, then every pair of the building, in order
    const by = {}, after = Object.assign({}, box), moved = [], gone = new Set(o.riders.map(r => r.featureId).concat(o.held)); c.forEach(x => (by[x.featureId] = by[x.featureId] || []).push(x));
    Object.keys(by).forEach(f => { if (!gone.has(+f)) { after[f] = DE.RelationEdge.foldBox(box[f], by[f]); moved.push(+f); } });
    o.riders.forEach(r => { after[r.featureId] = DE.RelationEdge.foldBox(box[r.featureId], ['x', 'y', 'z'].map(a => ({ action: 'TRANSLATE', axis: a, delta: r['d' + a] }))); moved.push(r.featureId); });
    const isM = new Set(moved), out = []; eng.abuts.forEach(e => { const p = e.propagate({ before: box, after, moved: moved.length && (isM.has(+e.a) || isM.has(+e.b)) ? moved : [] }); if (p) out.push(p.dependentDeltas[0]); }); return out; };
  const at = E.filter(e => e.cls === 'IfcColumn').map(e => (e.box[0] + e.box[1]) / 2).sort((a, b) => a - b), xs = at.filter((x, i) => !i || x - at[i - 1] > 1), lines = xs.map((x, i) => ({ id: 'x' + i, axis: 'x', pos: x, lo: null, hi: null }));
  const pull = (l, d) => GC.plan(E, lines, l.id, d).commands.map(c => Object.assign({}, c, { featureId: c.guid })), J = JSON.stringify; let n = 0, same = 0, props = 0, ms = [], big = null;
  lines.filter((l, i) => i % Math.ceil(lines.length / 6) === 1).forEach(l => [0.5, -0.4].forEach(d => { const c = pull(l, d), a = performance.now(), o = eng.propagateCommands(c, box); ms.push(performance.now() - a); const r = every(c, o); n++; props += r.length; if (J(o.proposals) === J(r)) same++; if (r.length && (!big || r.length > big.r.length)) big = { c, r }; }));
  ms.sort((a, b) => a - b); chk('S1 every pull: the same proposals, in the same order, as asking every pair', n > 6 && props > 0 && same === n, 'pulls=' + n + ' same=' + same + ' proposals=' + props + ' pairs=' + eng.abuts.length + ' elements=' + E.length);
  chk('S2 a pull is answered in under 30 ms (asking every pair took 350)', ms[ms.length >> 1] < 30, 'median_ms=' + ms[ms.length >> 1].toFixed(1));
  const keep = eng.abutsOf, f = big.r[0].featureId; eng.abutsOf = Object.assign({}, keep); big.c.concat([{ featureId: f }]).forEach(x => { delete eng.abutsOf[x.featureId]; }); const less = eng.propagateCommands(big.c, box).proposals; eng.abutsOf = keep;
  chk('RED moved elements missing from the index are noticed', J(less) !== J(big.r), 'proposals ' + big.r.length + ' -> ' + less.length);
  console.log(T + 'pass=' + pass + ' fail=' + fail + ' verdict=' + (fail ? 'FAIL' : 'PASS')); process.exit(fail ? 1 : 0);
})().catch(e => { console.log(T + 'FAIL ERROR | ' + (e && e.stack || e) + ' verdict=FAIL'); process.exit(1); });
