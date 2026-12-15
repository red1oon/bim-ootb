#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — W-RVTDELTA-MAKE. SCOPE: bim-compiler prompts/MODELLER_MASTER.md §RVT-ROUNDTRIP-B B6 (B5 first witness). Read the log after EVERY run; exit 0 is not evidence.
// ISSUE IT EXPOSES: a change file handed back to Revit could name the WRONG element (or a duplicate) when the Modeller cannot say which Revit
// element it edited: the ElementId was dropped at open (no Tag read), hosted riders would move twice, unmapped edits could be guessed.
// Chain: an IFC whose Tags are Revit ElementIds (default: the public Duplex_ARC.ifc, a Revit export; RVTDELTA_IFC=<a .rvt reader's IFC> for a
// private run, log kept OUTSIDE the repo) → the Modeller's own open (ifc_open_db.js over the shared extractor) → a scripted op-log → RvtDelta.build.
//   D1 KEPT     — element_source_id holds every element's Tag, equal to the file's own text (an independent STEP-text read), X of N.
//   D2 PAIR     — every ops[] target is an (ElementId, GlobalId) pair of the opened model.
//   D3 RIDER    — the door moved only as `induced:'hosted-by'` is NOT in ops (Revit moves it with its wall).
//   D4 SUM      — two moves of one wall are one op, value = the sum; expect = its bbox centre + the recorded offset.
//   D5 LISTED   — the door's GEOM_PARAM, an element with no Tag and a reader-only element are in not_applied_here with their reasons.
//   D6 SHAPE    — RvtDelta.validate(delta) = [] ; D7 BOX — a box body is refused (INCONCLUSIVE when the file carries no RvtElementRecordGeometry).
//   RED-A       — without element_source_id (the extractor before B6.1) ops = 0, all listed `no_element_id`.  RED-B — a forged GlobalId fails D2's check.
// Usage: node modeller/tests/witness_rvtdelta_make.js > log 2>&1
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), NM = path.join(process.env.HOME, 'bim-compiler', 'node_modules');
const RvtDelta = require(path.join(ROOT, 'modeller', 'rvt_delta.js'));
const FILE = process.env.RVTDELTA_IFC || path.join(ROOT, 'IFC', 'Duplex_ARC.ifc');
let fail = 0, inconclusive = 0;
const say = s => console.log(s);
const check = (id, issue, ok, d) => { if (ok === null) { inconclusive++; say('INCONCLUSIVE ' + id + ' | ' + issue + ' | ' + d); return; } if (!ok) fail++; say((ok ? 'PASS ' : 'FAIL ') + id + ' | ' + issue + ' | ' + d); };
const rows = (db, sql) => { try { const r = db.exec(sql); return r.length ? r[0].values : []; } catch (e) { return null; } };
function stepTags(buf) {   // GlobalId -> Tag straight from the STEP text: an IfcElement's Tag is its 8th argument (IFC2x3 and IFC4 alike)
  const out = new Map(), txt = buf.toString('latin1'), re = /^#\d+=\s*IFC([A-Z]+)\('([0-9A-Za-z_$]{22})',(.*)\);\s*$/gm;
  let m;
  while ((m = re.exec(txt))) {
    const a = []; let d = 0, q = false, cur = '';
    for (const c of m[3]) { if (q) { cur += c; if (c === "'") q = false; continue; } if (c === "'") { q = true; cur += c; } else if (c === '(') { d++; cur += c; } else if (c === ')') { d--; cur += c; } else if (c === ',' && d === 0) { a.push(cur); cur = ''; } else cur += c; }
    a.push(cur);
    if (a.length >= 7 && /^'.*'$/.test(a[6])) out.set(m[2], a[6].slice(1, -1));
  }
  return out;
}
(async () => {
  const SQL = await require(path.join(NM, 'sql.js'))();
  const WI = require(path.join(NM, 'web-ifc')), api = new WI.IfcAPI(); await api.Init();
  const Core = require(path.join(ROOT, 'modeller', 'dxf2bim', 'ifc_extract_core.js')), IOD = require(path.join(ROOT, 'modeller', 'ifc_open_db.js'));
  const bytes = fs.readFileSync(FILE), logs = [];
  const opened = await IOD.open({ WebIFC: WI, ifcApi: api, SQL, Core, bytes: new Uint8Array(bytes), name: path.basename(FILE, '.ifc'), log: s => logs.push(String(s)) });
  const db = opened.db;
  say('§W_RVTDELTA_INPUT file=' + (process.env.RVTDELTA_IFC ? '<private>' : path.basename(FILE)) + ' ' + opened.line.replace(/file=\S+ /, ''));
  say(logs.find(l => /§ELEMENT_SOURCE_ID/.test(l)) || '§ELEMENT_SOURCE_ID (no line)');

  // D1 KEPT
  const st = stepTags(bytes), kept = new Map((rows(db, 'SELECT guid, tag FROM element_source_id') || []).map(r => [r[0], r[1]]));
  const els = rows(db, 'SELECT guid, ifc_class FROM elements_meta').map(r => r[0]), withTag = els.filter(g => st.has(g));
  const same = withTag.filter(g => kept.get(g) === st.get(g)).length;
  check('D1 KEPT', 'the ElementId (IFC Tag) survives the Modeller open', withTag.length ? same === withTag.length : null, `${same} of ${withTag.length} elements with a Tag in the file (elements ${els.length})`);

  // the scripted session: fids are the seed bridge's shape (fid ↔ guid)
  const fid = new Map(), guidByFid = {}; els.forEach((g, i) => { fid.set(g, i + 1); guidByFid[i + 1] = g; });
  const fills = rows(db, "SELECT host_guid, filling_guid FROM rel_fills_host WHERE filling_guid IS NOT NULL") || [];
  const pair = fills.find(r => kept.has(r[0]) && kept.has(r[1]) && fid.has(r[0]) && fid.has(r[1]));
  if (!pair) { check('SESSION', 'a wall with a hosted door/window to script on', null, 'none in this file'); say(`§W_RVTDELTA_VERDICT INCONCLUSIVE fail=${fail}`); return; }
  const [W, D] = pair;
  const pool = els.filter(g => kept.has(g) && g !== W && g !== D && !fills.some(r => r[1] === g));
  const X = pool[0], NT = pool[1], RO = pool[2];   // X deleted · NT loses its Tag (an element the file gives no Tag) · RO = reader-only
  db.run('DELETE FROM element_source_id WHERE guid=?', [NT]);
  let n = 0;
  const ops = [
    { id: ++n, op_type: 'GEOM_MOVE', params: { parent: fid.get(W), dx: 1.0, dy: 0, dz: 0 } },
    { id: ++n, op_type: 'GEOM_MOVE', params: { parent: fid.get(D), dx: 1.0, dy: 0, dz: 0, induced: 'hosted-by' } },
    { id: ++n, op_type: 'GEOM_MOVE', params: { parent: fid.get(W), dx: 0.5, dy: 0.25, dz: 0 } },
    { id: ++n, op_type: 'GEOM_DELETE', params: { featureId: fid.get(X), featureIds: [fid.get(X)] } },
    { id: ++n, op_type: 'GEOM_PARAM', params: { parent: fid.get(D), path: 'w', value: 1.0 } },
    { id: ++n, op_type: 'GEOM_MOVE', params: { parent: fid.get(NT), dx: 0, dy: 1, dz: 0 } },
    { id: ++n, op_type: 'GEOM_MOVE', params: { parent: fid.get(RO), dx: 0, dy: 1, dz: 0 } },
  ];
  const res = RvtDelta.build({ db, ops, guidByFid, readerOnly: { [RO]: 'same_elementid_same_class' }, source: { kind: 'ifc', file: 'witness' }, made: { app: 'W-RVTDELTA-MAKE' } });
  say(res.line);
  const d = res.delta, pairs = new Set((rows(db, 'SELECT guid, tag FROM element_source_id') || []).map(r => r[1] + '|' + r[0]));
  const pairOk = dd => dd.ops.every(o => pairs.has(String(o.target.element_id) + '|' + o.target.global_id));
  check('D2 PAIR', 'every op names an (ElementId, GlobalId) pair of the opened model', d.ops.length ? pairOk(d) : null, `${d.ops.filter(o => pairs.has(String(o.target.element_id) + '|' + o.target.global_id)).length} of ${d.ops.length}`);
  check('D3 RIDER', 'the hosted door moved with its wall is not written', !d.ops.some(o => o.target.global_id === D) && res.stats.hosted_rider_skipped === 1, `ops on the door=${d.ops.filter(o => o.target.global_id === D).length} hosted_rider_skipped=${res.stats.hosted_rider_skipped}`);
  const mv = d.ops.filter(o => o.kind === 'move' && o.target.global_id === W);
  const b = rows(db, `SELECT minX,maxX,minY,maxY,minZ,maxZ FROM element_world_bbox WHERE guid='${W}'`)[0];
  const off = ['x', 'y', 'z'].map(k => Number((rows(db, `SELECT value FROM project_metadata WHERE key='georef_offset_${k}'`)[0] || [0])[0]));
  const c = [(b[0] + b[1]) / 2 + off[0], (b[2] + b[3]) / 2 + off[1], (b[4] + b[5]) / 2 + off[2]];
  const e = mv.length === 1 ? mv[0].expect.location_m : null;
  check('D4 SUM', 'two moves of one wall = one op with the summed vector, expect = centre + offset', mv.length === 1 && mv[0].value.dx === 1.5 && mv[0].value.dy === 0.25 && e && e.every((v, i) => Math.abs(v - c[i]) < 1e-5),
    `ops=${mv.length} value=${mv.length ? JSON.stringify(mv[0].value) : '-'} expect=${JSON.stringify(e)} centre+offset=${JSON.stringify(c.map(v => +v.toFixed(6)))} offset=${JSON.stringify(off)}`);
  const why = g => (d.not_applied_here.find(x => x.global_id === g) || {}).reason;
  const lst = [[D, 'v1_kind_not_mapped:GEOM_PARAM'], [NT, 'no_element_id'], [RO, 'reader_only:same_elementid_same_class']];
  check('D5 LISTED', 'unmapped / unkeyed / reader-only edits are listed with their reason, never in ops', lst.every(([g, r]) => why(g) === r && !d.ops.some(o => o.target.global_id === g)), lst.map(([g, r]) => `${r}:${why(g) === r ? 'yes' : 'got ' + why(g)}`).join(' '));
  const v = RvtDelta.validate(d);
  check('D6 SHAPE', 'the change file has the B1 shape', v.length === 0, v.length ? v.join(',') : `ops=${d.ops.length} not_applied_here=${d.not_applied_here.length} kinds=${JSON.stringify(res.stats)}`);
  const boxed = rows(db, "SELECT guid, value FROM element_pset_native WHERE pset='RvtElementRecordGeometry' AND name='BodySource' AND (value LIKE '%bbox' OR value LIKE '%box')") || [];
  if (!boxed.length) check('D7 BOX', 'a box body is never a target', null, 'no RvtElementRecordGeometry in this file (not a .rvt reader IFC)');
  else { const r = RvtDelta.target(db, boxed[0][0], null); check('D7 BOX', 'a box body is never a target', !r.target && /^box_body:/.test(r.reason), `${boxed.length} box bodies; first → ${r.reason || 'TARGETED'}`); }

  // RED-A: the extractor as it was (no element_source_id)
  const db2 = new SQL.Database(db.export()); db2.run('DROP TABLE element_source_id');
  const r2 = RvtDelta.build({ db: db2, ops, guidByFid });
  check('RED-A', 'without the kept ElementId nothing is targeted', r2.delta.ops.length === 0 && (r2.stats.not_applied.no_element_id || 0) >= 3, r2.line);
  // RED-B: a forged GlobalId must fail the pair check
  const forged = JSON.parse(JSON.stringify(d)); forged.ops[0].target.global_id = forged.ops[0].target.global_id.slice(0, 21) + (forged.ops[0].target.global_id.slice(21) === 'A' ? 'B' : 'A');
  check('RED-B', 'a forged GlobalId fails the pair check (D2 can say WRONG)', pairOk(forged) === false, 'pairOk(forged)=' + pairOk(forged));
  say(`§W_RVTDELTA_VERDICT ${fail ? 'FAIL' : (inconclusive ? 'PASS_WITH_INCONCLUSIVE' : 'PASS')} fail=${fail} inconclusive=${inconclusive}`);
  process.exitCode = fail ? 1 : 0;
})().catch(e => { say('§W_RVTDELTA_ERROR ' + (e && e.stack || e)); process.exitCode = 2; });
