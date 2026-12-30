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
//   D8 UNDONE   — an undone move (the row stays, `undone`=1) is not written.   D9 SEEDS — the open's seed GEOM_INSERT rows are counted, never listed.
//   D10 SHAPES  — raw kernel_ops rows (parameters = JSON string), _geomOps rows (parameters = object) and pre-commit ops (params) give the SAME ops.
//   D11 FRAME   — frame.refs: >= 3, none edited, none reader-only, none a box body.   (B6 CORRECTNESS REVIEW: the v1 witness fed only the pre-commit shape.)
//   §RVT-ROUNDTRIP-TOUR T-G4 (set_param, the RvtIO hand-back): D12 SETPARAM — two Mark rows on one element = ONE set_param, the latest text, expect kept,
//   param id = RvtIO's built-in id;  D13 ENGINE — with a control table (§RVT-PARITY step 2) the move / delete land in not_applied_here `capability:engine_refuses`, set_param stays;
//   D16 FEEDBACK-IS-DATA — the SAME code + ops, one table row set to revit_refused → the set_param is listed `capability:revit_refused`;  D17 NO-GATE — no table, no gate (the writer on its own);
//   D14 UNSUPPORTED — rvt.FOO is listed `param_not_supported`;  D15 NOOP — a Mark set back to its expect writes nothing;
//   RED-C — validate() rejects a set_param without param.id (D6 can say WRONG for the new kind).
//   §RVT-ONE-APPLY (bim-ootb prompts/RVT_LANE.md): D18 RETYPE — rvt.ELEM_TYPE_PARAM rows → ONE retype op (latest type id, reader's expect), a type set back writes nothing;
//   D19 ENGINE-PER-KIND — engine 'rvt-vault' asks the table rvtio for set_param, rvt-vault for move / delete / retype;  RED-D — validate() rejects a retype without value.type_id;
//   D20 SEED-DELETE — the Modeller's soft Delete (the opened element's seed row undone) = one delete op.
//   §RVT-CREATE-INSERT (bim-ootb prompts/RVT_LANE.md): D21 WALKED-INSERT — a walked device (_dw + placement) = one insert op with candidate templates;  D22 INSERT-GATED — the table decides;  RED-E — validate() rejects an insert without candidates.
//   §RVT-WALK-UNFINISHED: D24 UNFINISHED — a walk of a held discipline keeps only placements whose room holds no element of their kind (with its RED).
//   RED-A       — without element_source_id (the extractor before B6.1) ops = 0, all listed `no_element_id`.  RED-B — a forged GlobalId fails D2's check.
// Usage: node modeller/tests/witness_rvtdelta_make.js > log 2>&1
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), NM = path.join(process.env.HOME, 'bim-compiler', 'node_modules');
const RvtDelta = require(path.join(ROOT, 'modeller', 'rvt_delta.js')), Cap = require(path.join(ROOT, 'modeller', 'rvt_capability.js'));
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
  const X = pool[0], NT = pool[1], RO = pool[2], Y = pool[3], Z = pool[4];   // Y: two Mark edits + an unsupported path · Z: Mark set back to what Revit has   // X deleted · NT loses its Tag (an element the file gives no Tag) · RO = reader-only
  db.run('DELETE FROM element_source_id WHERE guid=?', [NT]);
  let n = els.length;   // the seed rows take ids 1..N (the bridge), as the open writes them
  const edits = [
    { id: ++n, op_type: 'GEOM_MOVE', params: { parent: fid.get(W), dx: 1.0, dy: 0, dz: 0 } },
    { id: ++n, op_type: 'GEOM_MOVE', params: { parent: fid.get(D), dx: 1.0, dy: 0, dz: 0, induced: 'hosted-by' } },
    { id: ++n, op_type: 'GEOM_MOVE', params: { parent: fid.get(W), dx: 0.5, dy: 0.25, dz: 0 } },
    { id: ++n, op_type: 'GEOM_DELETE', params: { featureId: fid.get(X), featureIds: [fid.get(X)] } },
    { id: ++n, op_type: 'GEOM_PARAM', params: { parent: fid.get(D), path: 'w', value: 1.0 } },
    { id: ++n, op_type: 'GEOM_MOVE', params: { parent: fid.get(NT), dx: 0, dy: 1, dz: 0 } },
    { id: ++n, op_type: 'GEOM_MOVE', params: { parent: fid.get(RO), dx: 0, dy: 1, dz: 0 } },
    { id: ++n, op_type: 'GEOM_MOVE', params: { parent: fid.get(W), dx: 9, dy: 9, dz: 9 }, undone: 1 },   // undone: must not count
    { id: ++n, op_type: 'GEOM_PARAM', params: { parent: fid.get(Y), path: 'rvt.ALL_MODEL_MARK', value: 'A-1', expect: 'E0' } },
    { id: ++n, op_type: 'GEOM_PARAM', params: { parent: fid.get(Y), path: 'rvt.ALL_MODEL_MARK', value: 'W-01', expect: 'E0' } },
    { id: ++n, op_type: 'GEOM_PARAM', params: { parent: fid.get(Y), path: 'rvt.FOO', value: 'x' } },
    { id: ++n, op_type: 'GEOM_PARAM', params: { parent: fid.get(Z), path: 'rvt.ALL_MODEL_MARK', value: 'Z9', expect: 'Z9' } },
  ];
  const seeds = els.map(g => ({ id: fid.get(g), op_type: 'GEOM_INSERT', params: { outputGuid: g } }));
  const raw = seeds.concat(edits).map(o => ({ id: o.id, op_type: o.op_type, parameters: JSON.stringify(o.params), undone: o.undone ? 1 : 0 }));   // kernel_ops rows
  const live = raw.filter(o => !o.undone).map(o => ({ id: o.id, op_type: o.op_type, parameters: JSON.parse(o.parameters), parent: JSON.parse(o.parameters).parent }));   // _geomOps()
  const ops = raw;
  const RO_MAP = { [RO]: 'same_elementid_same_class' }, SRC = { kind: 'ifc', file: 'witness', document_guid: '00000000-0000-0000-0000-000000000000', document_increments: 0 };
  const res = RvtDelta.build({ db, ops, guidByFid, readerOnly: RO_MAP, source: SRC, made: { app: 'W-RVTDELTA-MAKE' } });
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

  check('D8 UNDONE', 'an undone move is not written', res.stats.undone_skipped === 1 && mv.length === 1 && mv[0].value.dx === 1.5, `undone_skipped=${res.stats.undone_skipped} wall dx=${mv.length ? mv[0].value.dx : '-'}`);
  check('D9 SEEDS', "the open's seed rows are the model, not edits", res.stats.seed_rows === els.length && !d.not_applied_here.some(x => x.op === 'GEOM_INSERT'), `seed_rows=${res.stats.seed_rows} of ${els.length} listed_inserts=${d.not_applied_here.filter(x => x.op === 'GEOM_INSERT').length}`);
  // D9b (W-RVT-HANDBACK-UI H1 found it on the live Modeller: 294 open-time inserts outside the bridge were listed as edits): an insert whose outputGuid is an
  // element of the opened model is the model (anchor or seed), counted; an insert with a NEW outputGuid (a user's placed part) is still listed
  const anc = { id: 900001, op_type: 'GEOM_INSERT', parameters: JSON.stringify({ outputGuid: X, anchorOnly: true }), undone: 0 }, usr = { id: 900002, op_type: 'GEOM_INSERT', parameters: JSON.stringify({ outputGuid: 'user-new-guid' }), undone: 0 };
  const der = { id: 900003, op_type: 'GEOM_INSERT', parameters: JSON.stringify({ ifc_class: 'IfcColumn', provenance: 'derived:grid', bbox: [0, 1, 0, 1, 0, 1] }), undone: 0 };   // the Modeller's derived grid column (294 of them on the public .rvt)
  const r9 = RvtDelta.build({ db, ops: raw.concat([anc, usr, der]), guidByFid, readerOnly: RO_MAP, source: SRC });
  check('D9b SEEDS-BY-GUID', 'an open-time insert outside the bridge (anchor, derived grid column) is not an edit; a new part is still listed', r9.stats.seed_rows_by_guid === 1 && r9.stats.anchor_rows === 1 && r9.stats.derived_rows === 1 && r9.delta.not_applied_here.filter(x => x.op === 'GEOM_INSERT').length === 1,
    `seed_rows_by_guid=${r9.stats.seed_rows_by_guid} anchor_rows=${r9.stats.anchor_rows} derived_rows=${r9.stats.derived_rows} listed_inserts=${r9.delta.not_applied_here.filter(x => x.op === 'GEOM_INSERT').length}`);
  const key = dd => JSON.stringify(dd.ops) + JSON.stringify(dd.not_applied_here.map(x => [x.global_id, x.reason]));
  const rLive = RvtDelta.build({ db, ops: live, guidByFid, readerOnly: RO_MAP, source: SRC }), rPre = RvtDelta.build({ db, ops: seeds.concat(edits.filter(o => !o.undone)), guidByFid, readerOnly: RO_MAP, source: SRC });
  check('D10 SHAPES', 'raw rows, _geomOps rows and pre-commit ops give the same file', key(rLive.delta) === key(d) && key(rPre.delta) === key(d), `live=${key(rLive.delta) === key(d)} precommit=${key(rPre.delta) === key(d)}`);
  const refs = d.frame.refs, editedG = new Set([W, X, NT, RO, D]);
  const badRef = refs.filter(r => editedG.has(r.global_id) || !RvtDelta.target(db, r.global_id, RO_MAP).target);
  check('D11 FRAME', 'frame refs: >= 3, none edited / reader-only / boxed', refs.length >= 3 && badRef.length === 0, `refs=${refs.length} bad=${badRef.length}`);
  // §RVT-ROUNDTRIP-TOUR T-G4
  const spY = d.ops.filter(o => o.kind === 'set_param' && o.target.global_id === Y);
  check('D12 SETPARAM', 'two Mark rows on one element = one set_param with the latest text and the reader\'s expect', spY.length === 1 && spY[0].value.text === 'W-01' && spY[0].expect.text === 'E0' && spY[0].param.id === -1001203 && spY[0].param.name === 'ALL_MODEL_MARK' && spY[0].provenance.op_ids.length === 2 && pairs.has(String(spY[0].target.element_id) + '|' + Y),
    `ops=${spY.length} ${spY.length ? JSON.stringify({ param: spY[0].param, value: spY[0].value, expect: spY[0].expect, op_ids: spY[0].provenance.op_ids }) : '-'}`);
  // §RVT-PARITY step 2: a purpose-built policy table (this witness judges how the builder OBEYS a table, not what the shipped table says: that is W-RVT-CAPABILITY)
  const row = (op, st, extra) => Object.assign({ op_kind: op, engine: 'rvtio', status: st, evidence: [{ ref: 'test', verdict: st === 'two_reader_proven' ? 'GREEN' : 'REFUSED' }], note: 'test row ' + op + ' ' + st }, extra || {});
  const TBL = (markStatus) => ({ schema_version: 1, min_status_to_apply: 'two_reader_proven', status_ladder: ['untested', 'engine_refuses', 'two_reader_proven', 'revit_opened'], side_statuses: ['revit_refused'],
    engine_pins: {}, registry_sources: [], non_edit_kinds: [], cells: [row('GEOM_PARAM', markStatus, { param: 'ALL_MODEL_MARK' }), row('GEOM_MOVE', 'engine_refuses'), row('GEOM_DELETE', 'engine_refuses')] });
  const gate = t => q => Cap.decide(t, q);
  const rI = RvtDelta.build({ db, ops, guidByFid, readerOnly: RO_MAP, source: SRC, engine: 'rvtio', capability: gate(TBL('two_reader_proven')) }); say(rI.line);
  const unsup = rI.delta.not_applied_here.filter(x => x.reason === 'capability:engine_refuses');
  check('D13 ENGINE', 'with the table, move / delete are listed capability:engine_refuses (with the row\'s note), set_param stays', rI.delta.ops.length === 1 && rI.delta.ops[0].kind === 'set_param' && unsup.length === 2 && unsup.some(x => x.op === 'move' && x.global_id === W && /test row GEOM_MOVE/.test(x.note)) && unsup.some(x => x.op === 'delete' && x.global_id === X),
    `ops=${JSON.stringify(rI.delta.ops.map(o => o.kind))} capability:engine_refuses=${JSON.stringify(unsup.map(x => x.op))}`);
  const rF = RvtDelta.build({ db, ops, guidByFid, readerOnly: RO_MAP, source: SRC, engine: 'rvtio', capability: gate(TBL('revit_refused')) });
  const refd = rF.delta.not_applied_here.filter(x => x.reason === 'capability:revit_refused');
  check('D16 FEEDBACK-IS-DATA', 'the same builder and ops, ONE table row moved to revit_refused → the set_param is no longer written, and says why', rF.delta.ops.length === 0 && refd.length === 1 && refd[0].op === 'set_param',
    `ops=${rF.delta.ops.length} revit_refused=${JSON.stringify(refd.map(x => x.op))}`);
  const rN = RvtDelta.build({ db, ops, guidByFid, readerOnly: RO_MAP, source: SRC, engine: 'rvtio' });
  check('D17 NO-GATE', 'no table, no gate: the change-file writer on its own keeps move / delete / set_param (the add-in route\'s witnesses stay valid)', rN.delta.ops.length === rI.delta.ops.length + 2 && !rN.delta.not_applied_here.some(x => /^capability:/.test(x.reason)), `ops=${rN.delta.ops.length} gated_ops=${rI.delta.ops.length}`);
  check('D14 UNSUPPORTED', 'a parameter RvtIO is not asked to write is listed, never sent', why(Y) !== undefined && d.not_applied_here.some(x => x.global_id === Y && x.reason === 'param_not_supported:FOO'), d.not_applied_here.filter(x => x.global_id === Y).map(x => x.reason).join(','));
  check('D15 NOOP', 'a Mark set back to the value Revit has writes nothing', !d.ops.some(o => o.target.global_id === Z) && res.stats.set_param_noop === 1, `ops_on_Z=${d.ops.filter(o => o.target.global_id === Z).length} set_param_noop=${res.stats.set_param_noop}`);
  const badSp = JSON.parse(JSON.stringify(d)), iSp = badSp.ops.findIndex(o => o.kind === 'set_param'); if (iSp >= 0) delete badSp.ops[iSp].param.id;
  const vBad = RvtDelta.validate(badSp);
  check('RED-C', 'validate() rejects a set_param without its parameter id', iSp >= 0 && vBad.indexOf('ops[' + iSp + '].param') >= 0, 'errors=' + vBad.join(','));
  // §RVT-ONE-APPLY (bim-ootb prompts/RVT_LANE.md): retype in the vocabulary (v2) + the engine asked per kind
  const T1 = pool[5], T2 = pool[6];
  const rtRows = [
    { id: ++n, op_type: 'GEOM_PARAM', params: { parent: fid.get(T1), path: 'rvt.ELEM_TYPE_PARAM', value: '501', expect: '500', name: 'Fam:B', expectName: 'Fam:A' } },
    { id: ++n, op_type: 'GEOM_PARAM', params: { parent: fid.get(T1), path: 'rvt.ELEM_TYPE_PARAM', value: '502', expect: '500', name: 'Fam:C', expectName: 'Fam:A' } },
    { id: ++n, op_type: 'GEOM_PARAM', params: { parent: fid.get(T2), path: 'rvt.ELEM_TYPE_PARAM', value: '700', expect: '700', name: 'Fam:Z', expectName: 'Fam:Z' } },
  ];
  const opsR = raw.concat(rtRows.map(o => ({ id: o.id, op_type: o.op_type, parameters: JSON.stringify(o.params), undone: 0 })));
  const rR = RvtDelta.build({ db, ops: opsR, guidByFid, readerOnly: RO_MAP, source: SRC }); say(rR.line);
  const rt1 = rR.delta.ops.filter(o => o.kind === 'retype' && o.target.global_id === T1), rt2 = rR.delta.ops.filter(o => o.kind === 'retype' && o.target.global_id === T2);
  check('D18 RETYPE', 'two type rows on one element = ONE retype op (the latest type id, expect = the reader\'s type); a type set back to the reader\'s writes nothing; validate = [] on v2',
    T1 && T2 && rt1.length === 1 && rt1[0].value.kind === 'type_id' && rt1[0].value.type_id === 502 && rt1[0].value.name === 'Fam:C' && rt1[0].expect.type_id === 500 && rt1[0].provenance.op_ids.length === 2 && pairs.has(String(rt1[0].target.element_id) + '|' + T1) &&
    rt2.length === 0 && rR.stats.retype_noop === 1 && rR.delta.version === 2 && RvtDelta.validate(rR.delta).length === 0,
    `retype ops=${rt1.length} ${rt1.length ? JSON.stringify({ value: rt1[0].value, expect: rt1[0].expect, op_ids: rt1[0].provenance.op_ids }) : '-'} noop=${rR.stats.retype_noop} version=${rR.delta.version} validate=${JSON.stringify(RvtDelta.validate(rR.delta))}`);
  const asked = [];
  const rE = RvtDelta.build({ db, ops: opsR, guidByFid, readerOnly: RO_MAP, source: SRC, engine: 'rvt-vault', capability: q => { asked.push(q.op_kind + ':' + q.engine); return { apply: true, reason: '' }; } });
  const byKind = k => [...new Set(asked.filter(a => a.startsWith(k + ':')))];
  check('D19 ENGINE-PER-KIND', 'with engine rvt-vault the table is asked rvtio for set_param and rvt-vault for move / delete / retype (who writes each kind)',
    JSON.stringify(byKind('GEOM_PARAM')) === '["GEOM_PARAM:rvtio"]' && JSON.stringify(byKind('GEOM_MOVE')) === '["GEOM_MOVE:rvt-vault"]' && JSON.stringify(byKind('GEOM_DELETE')) === '["GEOM_DELETE:rvt-vault"]' && JSON.stringify(byKind('GEOM_RETYPE')) === '["GEOM_RETYPE:rvt-vault"]' && rE.stats.retype === 1,
    `asked=${JSON.stringify([...new Set(asked)])} retype=${rE.stats.retype}`);
  const badRt = JSON.parse(JSON.stringify(rR.delta)), iRt = badRt.ops.findIndex(o => o.kind === 'retype'); if (iRt >= 0) delete badRt.ops[iRt].value.type_id;
  const vRt = RvtDelta.validate(badRt), v1Rt = RvtDelta.validate(Object.assign({}, rR.delta, { version: 1 }));
  check('RED-D', 'validate() rejects a retype without value.type_id, and a retype inside a v1 file (D18 can say WRONG)', iRt >= 0 && vRt.indexOf('ops[' + iRt + '].value') >= 0 && v1Rt.indexOf('ops[' + iRt + '].kind') >= 0, 'errors=' + vRt.join(',') + ' v1=' + v1Rt.join(','));
  // D20 SEED-DELETE (§RVT-ONE-APPLY, measured on the live Modeller): the Modeller's Delete is soft — the opened element's seed row is undone, no GEOM_DELETE row
  const SD = pool[7], rawSD = raw.map(o => o.id === fid.get(SD) ? Object.assign({}, o, { undone: 1 }) : o);
  const rS = RvtDelta.build({ db, ops: rawSD, guidByFid, readerOnly: RO_MAP, source: SRC }), dS = rS.delta.ops.filter(o => o.kind === 'delete' && o.target.global_id === SD);
  const rS0 = RvtDelta.build({ db, ops: raw.map(o => o.id === fid.get(RO) ? Object.assign({}, o, { undone: 1 }) : o), guidByFid, readerOnly: RO_MAP, source: SRC });
  check('D20 SEED-DELETE', 'an undone seed row of the opened model = ONE delete op of that element (target pair, expect exists); a reader-only element deleted this way is listed, not written',
    !!SD && dS.length === 1 && rS.stats.delete_by_seed === 1 && pairs.has(String(dS[0].target.element_id) + '|' + SD) && rS0.stats.delete_by_seed === 0 && rS0.delta.not_applied_here.some(x => x.global_id === RO && /^reader_only:/.test(x.reason)),
    `delete ops on it=${dS.length} delete_by_seed=${rS.stats.delete_by_seed} reader_only_listed=${rS0.delta.not_applied_here.some(x => x.global_id === RO && /^reader_only:/.test(x.reason))}`);
  // §RVT-CREATE-INSERT (bim-ootb prompts/RVT_LANE.md): D21 WALKED-INSERT — a walked device (a non-seed GEOM_INSERT carrying _dw + placement) = ONE insert op:
  // candidates are (ElementId, GlobalId) pairs of the SAME class, on the point's storey, nearest first, each with the vector from its own box centre.
  const wcls = rows(db, "SELECT m.ifc_class, COUNT(*) FROM elements_meta m JOIN element_source_id s ON s.guid=m.guid JOIN element_world_bbox b ON b.guid=m.guid GROUP BY 1 HAVING COUNT(*) >= 3 ORDER BY 2 DESC, 1")[0];
  const wEl = wcls ? rows(db, "SELECT m.guid, (b.minX+b.maxX)/2, (b.minY+b.maxY)/2, (b.minZ+b.maxZ)/2 FROM elements_meta m JOIN element_source_id s ON s.guid=m.guid JOIN element_world_bbox b ON b.guid=m.guid WHERE m.ifc_class='" + wcls[0] + "' ORDER BY m.guid") : [];
  if (!wcls) check('D21 WALKED-INSERT', 'a class with >= 3 tagged elements to walk beside', null, 'none in this file');
  else {
    const c0 = wEl[0], PT = { x: c0[1] + 0.7, y: c0[2] - 0.4, cz: c0[3] };
    const wk = (id, cls, pt, extra) => ({ id, op_type: 'GEOM_INSERT', parameters: JSON.stringify(Object.assign({ bbox: [-0.1, 0.1, -0.1, 0.1, -0.1, 0.1], placement: { x: pt.x, y: pt.y, z: pt.cz - 0.1, rot: 0 }, _dw: { disc: 'PLB', ifc: cls, name: 'witness device', cz: pt.cz } }, extra || {})), undone: 0 });
    const W = [wk(900001, wcls[0], PT), wk(900002, 'IfcNoSuchClassHere', PT), wk(900003, wcls[0], { x: PT.x, y: PT.y, cz: PT.cz + 50 }), Object.assign(wk(900004, wcls[0], PT), { undone: 1 })];
    const rW = RvtDelta.build({ db, ops: raw.concat(W), guidByFid, readerOnly: RO_MAP, source: SRC }), iw = rW.delta.ops.filter(o => o.kind === 'insert'), w0 = iw[0] || { candidates: [] };
    const cen = new Map(wEl.map(r => [r[0], [r[1], r[2], r[3]]])), d2 = c => c.dx * c.dx + c.dy * c.dy;
    const vecOk = w0.candidates.every(c => { const q = cen.get(c.global_id); return q && Math.abs(PT.x - q[0] - c.dx) < 1e-5 && Math.abs(PT.y - q[1] - c.dy) < 1e-5 && Math.abs(PT.cz - q[2] - c.dz) < 1e-5 && Math.abs(c.dz) <= 1.5 && pairs.has(String(c.element_id) + '|' + c.global_id); });
    const sorted = w0.candidates.every((c, i) => i === 0 || d2(w0.candidates[i - 1]) <= d2(c) + 1e-9);
    const naW = rW.delta.not_applied_here.filter(x => /^insert_/.test(x.reason)).map(x => x.reason).sort();
    check('D21 WALKED-INSERT', 'a walked device = ONE insert op: candidates are pairs of the opened model of the walked class, on the storey, nearest first, vector = point - the candidate\'s box centre; a class the file does not hold and a point on another storey are listed, an undone walk row is not written',
      iw.length === 1 && w0.candidates.length >= 1 && w0.candidates.length <= 24 && vecOk && sorted && w0.target.global_id === w0.candidates[0].global_id && w0.provenance.op_ids[0] === 900001 && naW.length === 2 && naW[0] === 'insert_no_template:IfcNoSuchClassHere' && naW[1] === 'insert_no_template_on_storey:' + wcls[0] && RvtDelta.validate(rW.delta).length === 0,
      `class=${wcls[0]} inserts=${iw.length} candidates=${w0.candidates.length} vectors_ok=${vecOk} nearest_first=${sorted} listed=${JSON.stringify(naW)} validate=${RvtDelta.validate(rW.delta).length} | ${rW.line.split(' engine=')[0].split('delete_by_seed=')[1]}`);
    // D22 INSERT-GATED: with the control table the insert is asked as GEOM_INSERT / rvt-vault and listed with the table's own status (no row lets it through = it is not written)
    const askedW = [], rG = RvtDelta.build({ db, ops: raw.concat(W), guidByFid, readerOnly: RO_MAP, source: SRC, engine: 'rvt-vault', capability: q => { askedW.push(q.op_kind + ':' + q.engine + ':' + q.element_class); return q.op_kind === 'GEOM_INSERT' ? { apply: false, reason: 'capability:untested', note: 'n' } : { apply: true }; } });
    check('D22 INSERT-GATED', 'the table is asked GEOM_INSERT / rvt-vault / the class; a status below the bar lists the insert, never writes it',
      askedW.indexOf('GEOM_INSERT:rvt-vault:' + wcls[0]) >= 0 && rG.delta.ops.every(o => o.kind !== 'insert') && rG.delta.not_applied_here.some(x => x.op === 'insert' && x.reason === 'capability:untested'), `asked=${askedW.filter(a => /^GEOM_INSERT/.test(a)).length} insert_ops=${rG.delta.ops.filter(o => o.kind === 'insert').length}`);
    // D23 TERMINAL + FAMILY: a walk hands a terminal over as the generic IfcFlowTerminal → the file's *Terminal classes of the walk's stored discipline; with family
    // names in the model the device's own word must be in the family name (a SINK is never written as some other fixture)
    const db3 = new SQL.Database(db.export()), tg = wEl.slice(0, 6).map(r => r[0]);
    try { db3.run('ALTER TABLE elements_meta ADD COLUMN discipline TEXT'); } catch (e) { /* the column is already there */ }
    db3.run('CREATE TABLE IF NOT EXISTS element_pset_native (guid TEXT, pset TEXT, name TEXT, value TEXT)');
    tg.forEach((gq, i) => { db3.run("UPDATE elements_meta SET ifc_class='IfcSanitaryTerminal', discipline='PLB' WHERE guid=?", [gq]); db3.run("INSERT INTO element_pset_native (guid,pset,name,value) VALUES (?,?,?,?)", [gq, 'Other', 'Family', i < 3 ? 'Kitchen Sink Type A' : 'Wall Urinal']); });
    const wk2 = (id, disc, dev) => ({ id, op_type: 'GEOM_INSERT', undone: 0, parameters: JSON.stringify({ placement: { x: PT.x, y: PT.y, z: PT.cz - 0.1, rot: 0 }, _dw: { disc, ifc: 'IfcFlowTerminal', name: dev, device: dev, cz: PT.cz } }) });
    const rT = RvtDelta.build({ db: db3, ops: raw.concat([wk2(900011, 'PLB', 'SINK'), wk2(900012, 'PLB', 'FLOOR_TRAP'), wk2(900013, 'ELEC', 'SINK')]), guidByFid, readerOnly: RO_MAP, source: SRC });
    const iT = rT.delta.ops.filter(o => o.kind === 'insert'), sinks = new Set(tg.slice(0, 3)), naT = rT.delta.not_applied_here.filter(x => /^insert_/.test(x.reason)).map(x => x.reason).sort();
    check('D23 TERMINAL+FAMILY', 'a walked generic terminal finds the file\'s *Terminal elements of ITS discipline only; with family names known the device word must be in the family name: SINK → the sink family only, FLOOR_TRAP (no such family) and another discipline are listed',
      iT.length === 1 && iT[0].provenance.op_ids[0] === 900011 && iT[0].candidates.length >= 1 && iT[0].candidates.every(c => sinks.has(c.global_id)) && iT[0].provenance.name_matched === true && naT.length === 2 && naT[0] === 'insert_no_family_like:FLOOR_TRAP' && naT[1] === 'insert_no_template:IfcFlowTerminal',
      `inserts=${iT.length} candidates=${iT[0] ? iT[0].candidates.length : 0} all_sink_family=${iT[0] ? iT[0].candidates.every(c => sinks.has(c.global_id)) : false} listed=${JSON.stringify(naT)}`);
    // D24 UNFINISHED (§RVT-WALK-UNFINISHED, owner decision 15): a placement is dropped when its ROOM already holds an element of its kind; kept in an empty room,
    // in a room with no box, and when the file holds no element of that kind. RED: the same element moved out of the room → the placement is kept.
    const sinkAt = rows(db3, "SELECT (minX+maxX)/2, (minY+maxY)/2, (minZ+maxZ)/2 FROM element_world_bbox WHERE guid='" + tg[0] + "'")[0];
    db3.run("INSERT INTO element_world_bbox (guid,minX,maxX,minY,maxY,minZ,maxZ) VALUES ('ROOM_FITTED',?,?,?,?,?,?)", [sinkAt[0] - 1, sinkAt[0] + 1, sinkAt[1] - 1, sinkAt[1] + 1, sinkAt[2] - 1, sinkAt[2] + 2]);
    db3.run("INSERT INTO element_world_bbox (guid,minX,maxX,minY,maxY,minZ,maxZ) VALUES ('ROOM_EMPTY',?,?,?,?,?,?)", [sinkAt[0] + 5000, sinkAt[0] + 5002, sinkAt[1], sinkAt[1] + 2, sinkAt[2] - 1, sinkAt[2] + 2]);
    const pl = (room, dev, disc) => ({ x: 0, y: 0, z: 0, spaceGuid: room, ifc_class: 'IfcFlowTerminal', disc: disc || 'PLB', device: dev, element_name: dev });
    const PLS = [pl('ROOM_FITTED', 'SINK'), pl('ROOM_FITTED', 'FLOOR_TRAP'), pl('ROOM_EMPTY', 'SINK'), pl('ROOM_NO_BOX', 'SINK'), pl('ROOM_FITTED', 'SINK', 'ELEC')];
    const uf = RvtDelta.unfinished(db3, PLS), dbR = new SQL.Database(db3.export());
    dbR.run("UPDATE element_world_bbox SET minX=minX+9000, maxX=maxX+9000 WHERE guid='ROOM_FITTED'");
    const ufR = RvtDelta.unfinished(dbR, PLS);
    check('D24 UNFINISHED', 'a walk of a held discipline keeps only placements whose room holds no element of their kind: the SINK in the room with a sink-family element is dropped; an empty room, a room with no box and a kind the file does not hold are kept and counted; RED: the room moved off the element keeps the SINK',
      uf.keep.length === 4 && uf.keep.indexOf(PLS[0]) < 0 && uf.stats.dropped_fitted_room === 1 && uf.stats.unknown_room === 1 && uf.stats.no_such_kind === 2 && uf.stats.rooms_fitted === 1 && ufR.keep.length === 5 && ufR.stats.dropped_fitted_room === 0,
      uf.stats.line + ' | RED ' + ufR.stats.line.split('placements=')[1]);
    const badI = JSON.parse(JSON.stringify(rW.delta)), bi = badI.ops.findIndex(o => o.kind === 'insert'); delete badI.ops[bi].candidates;
    check('RED-E', 'validate() rejects an insert without candidates (D21 can say WRONG)', RvtDelta.validate(badI).indexOf('ops[' + bi + '].candidates') >= 0, 'errors=' + RvtDelta.validate(badI).join(','));
  }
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
