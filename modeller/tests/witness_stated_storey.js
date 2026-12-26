#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-STATED-STOREY (prompts/SPEC_LEVELS_JOINS.md §1.10). Read the log after every run.
 * ISSUE: a model that states its storeys' heights but holds no measured position loses EVERY storey on export ('Unknown'), so the Viewer has no floor plan.
 * Node, no browser: the REAL page scripts, op-log, worker and IFC writer through node_page.js on the REAL Duplex; the file is read back by web-ifc.
 * RED control: MODELLER_SRC=<main checkout>/modeller must say FAIL. Claims S1 … S9: SPEC §1.10.
 * PROVES: modeller/level_geom.js
 */
'use strict';
const fs = require('fs'), path = require('path'), NP = require('./node_page.js'), ROOT = path.join(__dirname, '..', '..'), SRC = process.env.MODELLER_SRC;
let pass = 0, fail = 0, inc = 0; const T = '§STATED-STOREY ';
const chk = (n, c, e) => { if (c) pass++; else fail++; console.log(T + (c ? 'PASS ' : 'FAIL ') + n + (e ? ' | ' + e : '')); };
const na = (n, why) => { inc++; console.log(T + 'INCONCLUSIVE ' + n + ' | ' + why); };
const done = () => { const v = fail ? 'FAIL' : pass && !inc ? 'PASS' : 'INCONCLUSIVE'; console.log(T + 'pass=' + pass + ' fail=' + fail + ' inconclusive=' + inc + ' src=' + (SRC || 'this checkout') + ' verdict=' + v); process.exit(fail ? 1 : v === 'PASS' ? 0 : 2); };

(async () => {
  const P = await NP.page({ src: SRC }), w = window, opened = await P.openResident('Duplex'); if (!opened) { na('OPEN', 'no geometry of Duplex'); return done(); }
  const W = await P.tool(), LG = w.LevelGeom, buf0 = w.__dwBuf;
  const alter = (sql) => { const d = new w.SQL.Database(new Uint8Array(buf0)); d.run(sql); const b = d.export(); d.close(); return b; };
  // the storeys of an exported file, by web-ifc: GlobalId → {name, elev, z (its own placement), els: element GlobalIds in it}
  const storeysOf = async () => { const out = await w.Bonsai.ifc.build(), api = await w.Bonsai.ifc._init(), I = w.WebIFC, id = api.OpenModel(out.bytes), S = {}, ids = api.GetLineIDsWithType(id, I.IFCBUILDINGSTOREY), at = {};
    for (let i = 0; i < ids.size(); i++) { const s = api.GetLine(id, ids.get(i), true), c = s.ObjectPlacement.RelativePlacement.Location.Coordinates; S[s.GlobalId.value] = at[ids.get(i)] = { name: s.Name.value, elev: +s.Elevation.value, z: +c[2].value, els: [] }; }
    const rs = api.GetLineIDsWithType(id, I.IFCRELCONTAINEDINSPATIALSTRUCTURE); let elsewhere = 0;
    for (let i = 0; i < rs.size(); i++) { const r = api.GetLine(id, rs.get(i)), st = at[r.RelatingStructure.value]; r.RelatedElements.forEach(e => { if (st) st.els.push(api.GetLine(id, e.value).GlobalId.value); else elsewhere++; }); }
    Object.values(S).forEach(s => s.els.sort()); api.CloseModel(id); return { S, elsewhere, say: out.storeySay, bytes: out.bytes }; };
  // the Viewer's database of that file, by the shared extractor (what Export ▸ Viewer database runs): storey name → elements
  const viewerOf = async bytes => { ['georef_frame.js', 'ifc_storey_of.js', 'ifc_grid_read.js'].forEach(f => { require(path.join(ROOT, 'common', f)); }); const Core = require(path.join(ROOT, 'modeller', 'dxf2bim', 'ifc_extract_core.js')), d = new w.SQL.Database();
    await Core.extractToDb({ WebIFC: w.WebIFC, ifcApi: await w.Bonsai.ifc._init(), ifcData: bytes, db: Core.sqljsDb(d), Buf: Core.browserBuf, buildingName: 'DUPLEX', sourceName: 'Duplex.ifc', log() { }, progress() { } });
    const r = d.exec("SELECT COALESCE(storey, 'Unknown'), COUNT(*) FROM elements_meta GROUP BY 1 ORDER BY 1"); d.close(); return r.length ? r[0].values : []; };
  const n = S => Object.values(S).reduce((a, s) => a + s.els.length, 0);

  const A = await storeysOf(); if (!Object.keys(A.S).length || !n(A.S)) { na('S0', 'the measured export has no storeys to compare with'); return done(); }
  w.__dwBuf = alter('UPDATE storey_elevation SET placement_z_m = NULL');
  const B = await storeysOf();
  chk('S1 EXPORT without positions = with them: same storeys (GlobalId, name, height, place) and the same elements in each', JSON.stringify(A.S) === JSON.stringify(B.S) && A.elsewhere === B.elsewhere,
    'storeys ' + Object.keys(A.S).length + ' vs ' + Object.keys(B.S).length + ' · in a storey ' + n(A.S) + ' vs ' + n(B.S) + ' · in the building only ' + A.elsewhere + ' vs ' + B.elsewhere);
  const vA = await viewerOf(A.bytes), vB = await viewerOf(B.bytes), named = v => v.filter(r => r[0] !== 'Unknown').reduce((a, r) => a + r[1], 0);
  if (!named(vA)) na('S9', 'the measured export names no storey in the Viewer database: ' + JSON.stringify(vA));
  else chk('S9 VIEWER DATABASE: every element in the same storey as with the positions', JSON.stringify(vA) === JSON.stringify(vB), JSON.stringify(vA) + ' vs ' + JSON.stringify(vB));
  const M = W._model(); chk('S2 LIST: every storey offered, basis stated, each marked', M.basis === 'stated' && M.list.length === Object.keys(A.S).length && M.list.every(m => m.stated === true), 'basis=' + M.basis + ' n=' + M.list.length);
  if (M.list.length) { const r = await W.setLevel('m:' + M.list[M.list.length - 1].guid, 'name=Top'), row = P.O._geomOps().filter(o => o.op_type === 'GEOM_LEVEL').pop(), s = row && row.parameters.source;
    chk('S3 ROW: a level made from a stated storey records no measured position', !!(r && r.ok) && !!s && s.placement_z_m === null && s.elevation_attr_m === M.list[M.list.length - 1].elevation, JSON.stringify(s) + ' reason=' + (r && r.reason)); }
  else chk('S3 ROW', false, 'no storey offered');
  w.__dwBuf = buf0;

  // the reader alone, over every resident whose patch states storeys, against the owner of the frame test
  const SA = require(path.join(ROOT, 'viewer', 'schedule_author.js')), dir = path.join(ROOT, 'modeller'), judged = [], wrong = [];
  for (const f of fs.readdirSync(path.join(dir, 'patches')).filter(f => /_ARC\.db\.sql$/.test(f))) {
    const sql = fs.readFileSync(path.join(dir, 'patches', f), 'utf8'), file = path.join(dir, f.replace(/\.sql$/, '')); if (!/INTO storey_elevation/.test(sql) || !fs.existsSync(file) || fs.statSync(file).size < 5000) continue;
    const d = new w.SQL.Database(fs.readFileSync(file)); NP.applyPatch(d, sql); d.run('UPDATE storey_elevation SET placement_z_m = NULL');
    const bases = d.exec('SELECT center_z - bbox_z / 2 FROM element_transforms WHERE center_z IS NOT NULL AND bbox_z IS NOT NULL')[0].values.map(v => v[0]);
    const own = SA._chooseStoreyDatum(SA._storeyDatumCandidates(d).filter(c => c.source === 'storey_elevation'), bases).mode === 'DECLARED', m = LG.modelStoreys(d), key = f.replace('_ARC.db.sql', '');
    judged.push(key + ':' + (own ? 'in' : 'out') + '/' + (m.basis || m.reason)); if (own !== (m.basis === 'stated')) wrong.push(key);
    if (key === 'Hospital') chk('S4 HOSPITAL: heights from 0, geometry from 165.8 m: refused, no storey', m.reason === 'out-of-frame' && !m.list.length, 'reason=' + m.reason + ' n=' + m.list.length);
    d.close();
  }
  const outs = judged.filter(j => /:out/.test(j)).length;
  if (!outs || outs === judged.length) na('S6', 'the residents do not cover both answers: ' + judged.join(' ')); else chk('S6 OWNER: same verdict as ScheduleAuthor._chooseStoreyDatum on every resident', !wrong.length, judged.join(' ') + ' wrong=' + wrong);

  const read = sql => { const d = new w.SQL.Database(alter(sql)), m = LG.modelStoreys(d); d.close(); return m; };
  const one = read("UPDATE storey_elevation SET placement_z_m = NULL WHERE name <> 'Level 2'"); chk('S5 ONE POSITION: only the measured storey is used', one.basis === 'measured' && one.list.length === 1 && one.list[0].name === 'Level 2' && !one.list[0].stated, 'basis=' + one.basis + ' n=' + one.list.length);
  const flat = read("UPDATE storey_elevation SET placement_z_m = NULL, elevation_attr_m = 0"); chk('S7 ONE HEIGHT: refused', flat.reason === 'too-few-heights' && !flat.list.length, 'reason=' + flat.reason);
  w.__dwBuf = alter('UPDATE storey_elevation SET placement_z_m = NULL, elevation_attr_m = elevation_attr_m + 500'); const C = await storeysOf(); w.__dwBuf = buf0;
  chk('S8 SAID: nothing when measured, "stated" when stated, the reason when left out', A.say === '' && /stated heights/.test(B.say || '') && /left out/.test(C.say || '') && !n(C.S), JSON.stringify([A.say, B.say, C.say]) + ' storeys left=' + Object.keys(C.S).length);
  done();
})().catch(e => { console.log(T + 'THREW ' + (e && e.stack || e)); process.exit(1); });
