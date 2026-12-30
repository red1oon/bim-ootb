#!/usr/bin/env node
/**
 * # ⚠ DO NOT REMOVE — W-PALETTE (bim-ootb prompts/SPEC_DESIGNER_PARITY.md §5, §5a REFINED 2026-12-13). Read the log after every run; exit code is not evidence.
 *
 * THE ISSUE THIS PROVES OR DISPROVES: "a user's own IFC gives us its elements but not its types, so nothing can be drawn or placed BY TYPE."
 * PART=extract (node, §5a — the extractor half):
 *   Q1a TYPES   — the browser open (ifc_open_db.js → ifc_extract_core.js, the Modeller's own route) of IFC/Duplex_ARC.ifc and IFC/SampleHouse_ARC.ifc writes
 *                 element_type_def rows = the file's distinct IfcRelDefinesByType RelatingType, per type entity (counted HERE with web-ifc, not by the code under test).
 *   Q1b LAYERS  — material_layers rows = the file's IfcMaterialLayer count (each set once by name); Duplex: every row = the resident's independently extracted
 *                 layer rows (IfcOpenShell, patches/Duplex_ARC.db.sql §LOD400-LAYERS-REAL) — set, sequence, material, thickness ≤1e-9 m.
 *   Q1c WALL TYPES — every IfcWallType of the file is a row with type_class IfcWallType; each one whose layer set the file states carries it, and Σ layers =
 *                 Σ LayerThickness × unit read HERE.
 *   Q1d OCCURRENCES — element_type.type_guid rows = the file's typed objects the opened DB keeps; every type_guid names an element_type_def row.
 *   Q1d-LS      — element_type.layer_set_name = the layer set each kept UNTYPED object's own IfcRelAssociatesMaterial names (Revit IFC2X3 writes no IfcWallType:
 *                 Duplex's walls are typed only by their layer set); every such set has its material_layers rows.
 *   Q1e GATE    — the opened DB carries NO rel_material_layer_set (it would arm arc_editable §LAYER-GATE and refuse the file's layered walls).
 *   Q1f RESIDENTS — each resident DB + its patches/<db>.sql (applied as the loader does, twice) holds the same element_type_def rows as the browser open of
 *                 its source, and element_type rows for the typed occurrences it holds. Idempotent: the second apply changes no count.
 *   Q1g ALL RESIDENTS — every patches/*_ARC.db.sql with the generated section applies with 0 failed statements, idempotent, rows consistent.
 *   RED on main: element_type_def / material_layers absent → Q1a–Q1d FAIL.
 * PART=page (headless browser, §5b — the palette; real Open, toolbar, panel and canvas clicks; numbers off app state):
 *   Q2 ENTRIES  — Duplex opened, Palette ▸ "Add this model's types": entries per class = what the building DB states, counted HERE by SQL (a type with an
 *                 occurrence in the model, or a named layer set its untyped walls / slabs / … use, for walls…; door / window types with an occurrence);
 *                 every layered wall entry's Σ = its material_layers rows; every placeable door / window entry carries a mesh with the source's vertex count
 *                 and an opening box (> 0). RED on main: no Palette button.
 *   Q4 DOOR FROM TYPE — Clear (a new empty model); the Wall tool draws a rectangle WITH a palette wall type (4 GEOM_WALL + 1 GEOM_TYPE, ONE gid, each
 *                 wall as thick as the source type's Σ layers, the type row naming the source model); the palette door into one wall = GEOM_INSERT {typeRef}
 *                 + GEOM_CUT + GEOM_LINK + GEOM_TYPE in ONE gid; a ray through the hole misses the wall; the placed door's mesh = the source mesh (vertex
 *                 count, triangle count, surface area, sorted box dims); its mesh is in the op-log's geom_assets; a second door of that type writes no type row.
 *                 Export: IfcWallType + IfcDoorType named as the palette types, each related to its instances.
 *   Q3 OFFLINE  — a FRESH browser on the same profile, the network cut (W-DXF-AIRGAP: origin, outside host, OCI blocked; checked): the palette is still
 *                 there; an empty model; a wall rectangle with the palette type = Σ layers thick; the palette door goes into a wall (its mesh from the store),
 *                 the hole open; no failed request for an app file.
 * PART=library (headless browser, SPEC_PALETTE_LIBRARY.md §2a; no building is ever opened; a visitor's first page):
 *   Q6a the Palette button lists the shipped library, doors open, wall types closed until their heading is clicked · Q6b a wall is drawn, a click on a library door's row and a click on the wall put it in, one gesture, the hole open ·
 *   Q6c OFFLINE, a new browser on the same profile: listed again, a door goes in · Q6d no failed request for an app file, no page error. RED on main: Q6a (an empty Palette).
 * Usage: node modeller/tests/witness_palette.js   (PART=extract (default) | page | library; CORE=<dir> loads ifc_extract_core.js + ifc_open_db.js from another tree: the RED run)
 */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), M = path.join(ROOT, 'modeller'), NM = path.join(os.homedir(), 'bim-compiler', 'node_modules');
const initSqlJs = require(path.join(NM, 'sql.js')), WebIFC = require(path.join(NM, 'web-ifc'));
const CORE = process.env.CORE || M;
const Core = require(path.join(CORE, 'dxf2bim', 'ifc_extract_core.js')), IOD = require(path.join(CORE, 'ifc_open_db.js'));
const PART = process.env.PART || 'extract';
let pass = 0, fail = 0, inconc = 0;
const say = s => console.log(s);
const check = (id, issue, ok, d) => { if (ok === null) { inconc++; say('INCONCLUSIVE ' + id + ' | ' + issue + ' | ' + d); return; } if (ok) pass++; else fail++; say((ok ? 'PASS ' : 'FAIL ') + id + ' | ' + issue + ' | ' + d); };
const rows = (db, sql) => { try { const r = db.exec(sql); return r.length ? r[0].values : []; } catch (e) { return null; } };
const has = (db, t) => (rows(db, "SELECT 1 FROM sqlite_master WHERE type='table' AND name='" + t + "'") || []).length > 0;
const CASES = [
  { key: 'Duplex', ifc: path.join(ROOT, 'IFC', 'Duplex_ARC.ifc'), res: 'Duplex_ARC.db' },
  { key: 'SampleHouse', ifc: path.join(ROOT, 'IFC', 'SampleHouse_ARC.ifc'), res: 'SampleHouse_ARC.db' },
];

// the oracle: web-ifc read HERE, independent of readTypes
function oracle(api, bytes) {
  const mid = api.OpenModel(bytes, { COORDINATE_TO_ORIGIN: false });
  const ref = v => (v && typeof v === 'object' && 'value' in v) ? v.value : v;
  const ent = id => String(api.GetNameFromTypeCode(api.GetLineType(mid, id)) || '').toUpperCase();
  const types = new Set(), objs = new Map();
  const r = api.GetLineIDsWithType(mid, WebIFC.IFCRELDEFINESBYTYPE);
  for (let i = 0; i < r.size(); i++) { const l = api.GetLine(mid, r.get(i)); if (!l.RelatingType) continue; types.add(ref(l.RelatingType)); for (const o of l.RelatedObjects || []) objs.set(ref(o), ref(l.RelatingType)); }
  const byEnt = {}; types.forEach(t => { const e = ent(t); byEnt[e] = (byEnt[e] || 0) + 1; });
  const layersN = api.GetLineIDsWithType(mid, WebIFC.IFCMATERIALLAYER).size();
  // the unit, read here: IfcProject → IfcUnitAssignment → LENGTHUNIT (IfcSIUnit with an optional prefix)
  let unit = null; { const p = api.GetLine(mid, api.GetLineIDsWithType(mid, WebIFC.IFCPROJECT).get(0)), ua = api.GetLine(mid, ref(p.UnitsInContext));
    for (const uh of ua.Units) { const u = api.GetLine(mid, ref(uh)); if (u.UnitType && ref(u.UnitType) === 'LENGTHUNIT' && u.type === WebIFC.IFCSIUNIT) unit = ({ MILLI: 1e-3, CENTI: 1e-2, DECI: 1e-1 })[u.Prefix ? ref(u.Prefix) : ''] || (u.Prefix ? null : 1); } }
  // sets by name (first of a name), Σ thickness per set name
  const setSum = {}, setNames = [];
  const s = api.GetLineIDsWithType(mid, WebIFC.IFCMATERIALLAYERSET);
  for (let i = 0; i < s.size(); i++) { const l = api.GetLine(mid, s.get(i)); const nm = l.LayerSetName && l.LayerSetName.value ? l.LayerSetName.value : '#' + s.get(i); setNames.push(nm);
    if (nm in setSum) continue; setSum[nm] = (l.MaterialLayers || []).reduce((a, h) => a + Number(ref(api.GetLine(mid, ref(h)).LayerThickness)) * unit, 0); }
  // wall types: guid + the set its own IfcRelAssociatesMaterial names (or its occurrences', when they all name one)
  const assoc = new Map(); const am = api.GetLineIDsWithType(mid, WebIFC.IFCRELASSOCIATESMATERIAL);
  for (let i = 0; i < am.size(); i++) { const l = api.GetLine(mid, am.get(i)); let m = api.GetLine(mid, ref(l.RelatingMaterial)); if (m.type === WebIFC.IFCMATERIALLAYERSETUSAGE) m = api.GetLine(mid, ref(m.ForLayerSet)); else if (m.type !== WebIFC.IFCMATERIALLAYERSET) continue;
    const nm = m.LayerSetName && m.LayerSetName.value ? m.LayerSetName.value : '#' + m.expressID; for (const o of l.RelatedObjects || []) assoc.set(ref(o), nm); }
  const wallTypes = [];
  types.forEach(t => { if (ent(t) !== 'IFCWALLTYPE') return; const l = api.GetLine(mid, t); let set = assoc.get(t) || null;
    if (!set) { const os_ = [...objs].filter(([, tt]) => tt === t).map(([o]) => assoc.get(o)); if (os_.length && os_.every(x => x) && new Set(os_).size === 1) set = os_[0]; }
    wallTypes.push({ guid: l.GlobalId.value, name: l.Name ? l.Name.value : null, set, sum: set ? setSum[set] : null }); });
  const objGuid = new Map(); objs.forEach((t, o) => { try { objGuid.set(api.GetLine(mid, o).GlobalId.value, api.GetLine(mid, t).GlobalId.value); } catch (e) {} });
  const occSet = new Map(); assoc.forEach((nm, o) => { if (types.has(o)) return; try { occSet.set(api.GetLine(mid, o).GlobalId.value, nm); } catch (e) {} });
  api.CloseModel(mid);
  return { types: types.size, byEnt, layersN, unit, setNames, dupNames: setNames.length - new Set(setNames).size, wallTypes, objGuid, occSet };
}

function applyPatch(db, sqlText) {   // the loader's statement rule (str_walker_outliner.js _applyPendingPatch): whole statements, a duplicate column tolerated
  let st = '', ok = 0, dupCol = 0, other = 0;
  for (const line of sqlText.split('\n')) { if (!line.trim()) continue; st += line + '\n'; if (/;\s*$/.test(line)) { try { db.run(st); ok++; } catch (e) { if (/duplicate column name/i.test(e.message)) dupCol++; else other++; } st = ''; } }
  return { ok, dupCol, other };
}

async function partExtract() {
  const api = new WebIFC.IfcAPI(); await api.Init();
  const SQL = await initSqlJs();
  for (const C of CASES) {
    say(`\n== ${C.key}  ${path.relative(ROOT, C.ifc)}`);
    const bytes = new Uint8Array(fs.readFileSync(C.ifc));
    const O = oracle(api, bytes);
    say(`  oracle: types=${O.types} byEntity=${JSON.stringify(O.byEnt)} IfcMaterialLayer=${O.layersN} sets=${O.setNames.length} dupSetNames=${O.dupNames} unit=${O.unit} typedObjects=${O.objGuid.size} wallTypes=${O.wallTypes.length}`);
    const logs = [];
    const res = await IOD.open({ WebIFC, ifcApi: api, SQL, Core, bytes, name: C.key + '_ARC', log: s => logs.push(s) });
    const db = res.db;
    logs.filter(l => /§TYPE-DEF|§ELEMENT_TYPE|§IFC-OPEN-X/.test(l)).forEach(l => say('  ' + l));
    // Q1a
    const defs = has(db, 'element_type_def') ? rows(db, 'SELECT type_guid, type_class, name, layer_set_name FROM element_type_def') : [];
    const byCls = {}; defs.forEach(d => { const k = String(d[1]).toUpperCase(); byCls[k] = (byCls[k] || 0) + 1; });
    const clsEq = Object.keys(O.byEnt).every(k => byCls[k] === O.byEnt[k]) && Object.keys(byCls).every(k => O.byEnt[k] === byCls[k]);
    check(`Q1a ${C.key}`, 'element_type_def rows = the file\'s distinct IfcRelDefinesByType RelatingType, per type entity', O.types > 0 ? (defs.length === O.types && clsEq) : null,
      `db=${defs.length} file=${O.types} db byClass=${JSON.stringify(byCls)}`);
    // Q1b
    const ml = has(db, 'material_layers') ? rows(db, 'SELECT layer_set_name, sequence, material_name, thickness_m FROM material_layers ORDER BY layer_set_name, sequence') : [];
    const expectL = O.dupNames ? null : O.layersN;
    check(`Q1b ${C.key}`, 'material_layers rows = the file\'s IfcMaterialLayer count', O.layersN > 0 ? (expectL == null ? null : ml.length === expectL) : null, `db=${ml.length} file IfcMaterialLayer=${O.layersN} dupSetNames=${O.dupNames}`);
    if (C.key === 'Duplex') {   // independent extractor (IfcOpenShell, the resident's §LOD400-LAYERS-REAL section)
      const R = new SQL.Database(), pt = fs.readFileSync(path.join(M, 'patches', 'Duplex_ARC.db.sql'), 'utf8');
      const sec = pt.slice(pt.indexOf('CREATE TABLE IF NOT EXISTS material_layers'), pt.indexOf('CREATE TABLE IF NOT EXISTS surface_styles'));
      applyPatch(R, sec);
      const rl = rows(R, 'SELECT layer_set_name, sequence, material_name, thickness_m FROM material_layers ORDER BY layer_set_name, sequence') || [];
      const key = r => r[0] + '|' + r[1]; const mm = new Map(ml.map(r => [key(r), r])); let same = 0, dT = 0; const bad = [];
      rl.forEach(r => { const o = mm.get(key(r)); if (o && o[2] === r[2] && Math.abs(o[3] - r[3]) <= 1e-9) same++; else if (bad.length < 3) bad.push(key(r) + ' db=' + (o ? o.slice(2).join('/') : 'none') + ' ifcopenshell=' + r.slice(2).join('/')); if (o) dT = Math.max(dT, Math.abs(o[3] - r[3])); });
      check('Q1b Duplex IfcOpenShell', 'every layer row = the resident\'s IfcOpenShell-extracted row (set, sequence, material, thickness ≤1e-9 m)', rl.length ? (same === rl.length && ml.length === rl.length) : null,
        `same=${same}/${rl.length} db=${ml.length} max|Δt|=${dT.toExponential(2)} ${bad.join('; ')}`);
    }
    // Q1c
    const dOf = new Map(defs.map(d => [d[0], d])), sumOf = {}; ml.forEach(r => { sumOf[r[0]] = (sumOf[r[0]] || 0) + (r[3] || 0); });
    let wOk = 0, wSet = 0; const wBad = [];
    O.wallTypes.forEach(w => { const d = dOf.get(w.guid); if (!d || d[1] !== 'IfcWallType') { wBad.push(w.name + ' missing'); return; }
      if (!w.set) { if (d[3] == null) wOk++; else wBad.push(w.name + ' set=' + d[3] + ' (file states none)'); return; }
      wSet++; if (d[3] === w.set && Math.abs(sumOf[d[3]] - w.sum) <= 1e-9) wOk++; else wBad.push(w.name + ' set=' + d[3] + '/' + w.set + ' Σ=' + sumOf[d[3]] + '/' + w.sum); });
    check(`Q1c ${C.key}`, 'every IfcWallType is a row; its layer set and Σ layers = the file (Σ LayerThickness × unit read here)', O.wallTypes.length ? wOk === O.wallTypes.length : null,
      `${wOk}/${O.wallTypes.length} (with a stated layer set: ${wSet}) ${wBad.slice(0, 3).join('; ')}`);
    say('  wall types: ' + O.wallTypes.map(w => `${w.name} = ${w.sum == null ? 'no set' : w.sum.toFixed(4) + ' m'}`).join(' · '));
    // Q1d
    const kept = new Set(rows(db, 'SELECT guid FROM elements_meta').map(r => r[0]));
    const want = [...O.objGuid].filter(([g]) => kept.has(g));
    const et = has(db, 'element_type') ? rows(db, 'SELECT guid, type_guid FROM element_type WHERE type_guid IS NOT NULL') || [] : [];
    const etm = new Map(et.map(r => [r[0], r[1]]));
    const right = want.filter(([g, t]) => etm.get(g) === t).length, dangling = et.filter(r => !dOf.has(r[1])).length;
    check(`Q1d ${C.key}`, 'element_type.type_guid = the type the file relates each kept object to; every type_guid names an element_type_def row', want.length ? (right === want.length && et.length === want.length && !dangling) : null,
      `right=${right}/${want.length} rows=${et.length} dangling=${dangling}`);
    const wantLs = [...O.occSet].filter(([g]) => kept.has(g));
    const els = new Map((has(db, 'element_type') ? rows(db, 'SELECT guid, layer_set_name FROM element_type WHERE layer_set_name IS NOT NULL') || [] : []).map(r => [r[0], r[1]]));
    const lsRight = wantLs.filter(([g, n]) => els.get(g) === n).length, lsNoLayers = [...new Set(els.values())].filter(n => !ml.some(r => r[0] === n)).length;
    check(`Q1d-LS ${C.key}`, 'element_type.layer_set_name = the layer set each kept untyped object\'s own material association names; each set has its layer rows', wantLs.length ? (lsRight === wantLs.length && els.size === wantLs.length && !lsNoLayers) : null,
      `right=${lsRight}/${wantLs.length} rows=${els.size} setsWithoutLayers=${lsNoLayers}`);
    // Q1e
    check(`Q1e ${C.key}`, 'the opened DB carries no rel_material_layer_set (§LAYER-GATE stays disarmed: the file\'s layered walls are drawn, as before)', !has(db, 'rel_material_layer_set'), `rel_material_layer_set ${has(db, 'rel_material_layer_set') ? 'PRESENT' : 'absent'}`);
    // Q1f
    const pf = path.join(M, 'patches', C.res + '.sql');
    if (!fs.existsSync(pf)) { check(`Q1f ${C.key}`, 'resident patch', null, 'no patch file'); continue; }
    const R = new SQL.Database(fs.readFileSync(path.join(M, C.res))), txt = fs.readFileSync(pf, 'utf8');
    const a1 = applyPatch(R, txt);
    const cnt = () => [has(R, 'element_type_def') ? rows(R, 'SELECT count(*) FROM element_type_def')[0][0] : 0, has(R, 'element_type') ? rows(R, 'SELECT count(*) FROM element_type WHERE type_guid IS NOT NULL')[0][0] : 0, has(R, 'element_type') ? rows(R, 'SELECT count(*) FROM element_type WHERE layer_set_name IS NOT NULL')[0][0] : 0, has(R, 'material_layers') ? rows(R, 'SELECT count(*) FROM material_layers')[0][0] : 0];
    const c1 = cnt(), a2 = applyPatch(R, txt), c2 = cnt();
    const rg = new Set(rows(R, 'SELECT guid FROM elements_meta').map(r => r[0])), rWant = [...O.objGuid].filter(([g]) => rg.has(g));
    const rtm = new Map((has(R, 'element_type') ? rows(R, 'SELECT guid, type_guid FROM element_type WHERE type_guid IS NOT NULL') : []).map(r => [r[0], r[1]]));
    const rRight = rWant.filter(([g, t]) => rtm.get(g) === t).length;
    const rWantLs = [...O.occSet].filter(([g]) => rg.has(g)), rlm = new Map((has(R, 'element_type') ? rows(R, 'SELECT guid, layer_set_name FROM element_type WHERE layer_set_name IS NOT NULL') : []).map(r => [r[0], r[1]]));
    const rLsRight = rWantLs.filter(([g, n]) => rlm.get(g) === n).length;
    const sameDefs = has(R, 'element_type_def') ? rows(R, 'SELECT type_guid, type_class, name, layer_set_name FROM element_type_def').filter(r => { const d = dOf.get(r[0]); return d && d[1] === r[1] && d[2] === r[2] && d[3] === r[3]; }).length : 0;
    check(`Q1f ${C.key}`, 'resident + its patch: the same type rows as the browser open; element_type (type and layer set) for every occurrence it holds; a second apply changes nothing',
      O.types > 0 ? (c1[0] === O.types && sameDefs === O.types && rRight === rWant.length && c1[1] === rWant.length && rLsRight === rWantLs.length && c1[2] === rWantLs.length && c1.join() === c2.join() && !a1.other && !a2.other) : null,
      `defs=${c1[0]} (same as the open: ${sameDefs}) typed=${c1[1]} right=${rRight}/${rWant.length} layerSet=${c1[2]} right=${rLsRight}/${rWantLs.length} layers=${c1[3]} second apply=${c2.join('/')} stmts ok=${a1.ok} dupCol=${a1.dupCol} failed=${a1.other}/${a2.other}`);
  }
}

// Q1g every resident whose patch carries the generated section: applies with 0 failed statements, twice to the same counts; element_type rows name only
// elements the resident holds and types its element_type_def holds.
async function residentsAll() {
  const SQL = await initSqlJs();
  const files = fs.readdirSync(path.join(M, 'patches')).filter(f => /_ARC\.db\.sql$/.test(f));
  for (const f of files) {
    const txt = fs.readFileSync(path.join(M, 'patches', f), 'utf8'), res = f.replace(/\.sql$/, '');
    if (txt.indexOf('-- §PALETTE-TYPES BEGIN') < 0) { say(`  ${res}: no §PALETTE-TYPES section`); continue; }
    if (!fs.existsSync(path.join(M, res))) { check(`Q1g ${res}`, 'resident patch applies', null, 'resident DB not in this tree'); continue; }
    const R = new SQL.Database(fs.readFileSync(path.join(M, res)));
    const t0 = Date.now(), a1 = applyPatch(R, txt), ms = Date.now() - t0;
    const c = () => ['element_type_def', 'element_type', 'material_layers'].map(t => has(R, t) ? rows(R, 'SELECT count(*) FROM ' + t)[0][0] : 0);
    const c1 = c(), a2 = applyPatch(R, txt), c2 = c();
    const strayEl = rows(R, 'SELECT count(*) FROM element_type WHERE guid NOT IN (SELECT guid FROM elements_meta)')[0][0];
    const strayT = rows(R, 'SELECT count(*) FROM element_type WHERE type_guid IS NOT NULL AND type_guid NOT IN (SELECT type_guid FROM element_type_def)')[0][0];
    const noLayers = rows(R, 'SELECT count(DISTINCT layer_set_name) FROM element_type WHERE layer_set_name IS NOT NULL AND layer_set_name NOT IN (SELECT layer_set_name FROM material_layers)')[0][0];
    check(`Q1g ${res}`, 'the generated section applies with 0 failed statements, twice to the same counts; its rows name held elements, stated types and layer sets with layers',
      c1[0] > 0 ? (!a1.other && !a2.other && c1.join() === c2.join() && !strayEl && !strayT && !noLayers) : null,
      `defs/occurrences/layers=${c1.join('/')} again=${c2.join('/')} failed=${a1.other}/${a2.other} strayElements=${strayEl} strayTypes=${strayT} setsWithoutLayers=${noLayers} applyMs=${ms} bytes=${txt.length}`);
  }
}

// ═════ PART=page ═════
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function pageHelpers(pg) {
  await pg.evaluate(() => {
    window.__wp = {
      plan(cx, cy, h) { const cam = window.A.camera, ctl = window.A.controls; cam.up.set(0, 1, 0); cam.position.set(cx, cy, h); ctl.target.set(cx, cy, 0); ctl.update(); cam.updateMatrixWorld(true); if (window.A.requestRender) window.A.requestRender(); },
      px(x, y, z) { const v = new window.THREE.Vector3(x, y, z || 0).project(window.A.camera), r = window.A.renderer.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
      len() { return window.Bonsai.oplog._allGeom().length; },   // readable right after Clear (SPEC_DESIGNER_PARITY §6b D1)
      rows(n) { const O = window.Bonsai.oplog; return O._allGeom().slice(n).map(o => ({ id: o.id, op_type: o.op_type, gid: o.gid, undone: !!o.undone, p: o.p || o.parameters })); },
      mesh(f) { return window.Bonsai.group().children.find(o => o.isMesh && o.userData.featureId === f) || null; },
      box(f) { const m = this.mesh(f); if (!m) return null; const b = new window.THREE.Box3().setFromObject(m); return [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z]; },
      thin(f) { const b = this.box(f); return b ? Math.min(b[3] - b[0], b[4] - b[1]) : null; },
      solidAt(f, x, y, z) { const m = this.mesh(f); if (!m) return null; const b = new window.THREE.Box3().setFromObject(m), thinX = (b.max.x - b.min.x) < (b.max.y - b.min.y);
        const o = new window.THREE.Vector3(thinX ? b.min.x - 1 : x, thinX ? y : b.min.y - 1, z), d = new window.THREE.Vector3(thinX ? 1 : 0, thinX ? 0 : 1, 0);
        return new window.THREE.Raycaster(o, d, 0, (thinX ? b.max.x - b.min.x : b.max.y - b.min.y) + 2).intersectObject(m, false).length > 0; },
      // a mesh signature that does not depend on where or how (yaw) it is placed: vertices, triangles, surface area, sorted box dims
      sig(f) { const m = this.mesh(f); if (!m) return null; const g = m.geometry, P = g.attributes.position, I = g.index; let area = 0; const v = (k, o) => o.set(P.getX(k), P.getY(k), P.getZ(k));
        const a = new window.THREE.Vector3(), b = new window.THREE.Vector3(), c = new window.THREE.Vector3(), n = I ? I.count : P.count;
        for (let i = 0; i + 2 < n; i += 3) { v(I ? I.getX(i) : i, a); v(I ? I.getX(i + 1) : i + 1, b); v(I ? I.getX(i + 2) : i + 2, c); area += b.clone().sub(a).cross(c.clone().sub(a)).length() / 2; }
        g.computeBoundingBox(); const s = g.boundingBox.getSize(new window.THREE.Vector3()); return { verts: P.count, tris: n / 3, area: +area.toFixed(6), dims: [s.x, s.y, s.z].map(x => +x.toFixed(4)).sort((p, q) => p - q) }; },
    };
  });
}
async function pageClick(pg, x, y, z) { const p = await pg.evaluate((a, b, d) => window.__wp.px(a, b, d), x, y, z || 0); await pg.mouse.move(p[0], p[1]); await sleep(50); await pg.mouse.down(); await sleep(30); await pg.mouse.up(); await sleep(250); }
async function waitLine(slog, re, mark, ms) { const t0 = Date.now(); while (Date.now() - t0 < (ms || 30000)) { const l = slog.slice(mark).find(x => re.test(x)); if (l) return l; await sleep(150); } return null; }
async function settle(pg, slog, mark, ms) { const t0 = Date.now(); while (Date.now() - t0 < (ms || 90000)) { if (slog.slice(mark).some(l => /^§BONSAI chain ops=/.test(l)) && await pg.evaluate(() => !!(window.Bonsai && !window.Bonsai._pending))) return true; await sleep(200); } return false; }
// the expected entries, counted HERE from the open building DB by SQL (independent of designer_palette.js)
async function expectedFromDb(pg) {
  return pg.evaluate(async () => {
    const db = await window.OpenBuildingDb.get(), q = s => { try { const r = db.exec(s); return r.length ? r[0].values : []; } catch (e) { return []; } };
    const WALL = ['IfcWall', 'IfcWallStandardCase', 'IfcWallElementedCase'], drawnOf = c => WALL.includes(c) ? 'IfcWallType' : ({ IfcSlab: 'IfcSlabType', IfcCovering: 'IfcCoveringType', IfcRoof: 'IfcRoofType' })[c] || null;
    const TT = { IfcWallType: 'IfcWallType', IfcSlabType: 'IfcSlabType', IfcCoveringType: 'IfcCoveringType', IfcRoofType: 'IfcRoofType', IfcDoorType: 'IfcDoorType', IfcDoorStyle: 'IfcDoorType', IfcWindowType: 'IfcWindowType', IfcWindowStyle: 'IfcWindowType' };
    const by = {}, add = c => { by[c] = (by[c] || 0) + 1; };
    q('SELECT d.type_class, count(e.guid) FROM element_type_def d JOIN element_type e ON e.type_guid = d.type_guid GROUP BY d.type_guid').forEach(r => { if (TT[r[0]]) add(TT[r[0]]); });
    const sets = {}; q('SELECT e.layer_set_name, m.ifc_class FROM element_type e JOIN elements_meta m ON m.guid = e.guid WHERE e.type_guid IS NULL AND e.layer_set_name IS NOT NULL').forEach(r => { (sets[r[0]] = sets[r[0]] || new Set()).add(drawnOf(r[1]) || '?'); });
    Object.keys(sets).forEach(k => { const c = [...sets[k]]; if (c.length === 1 && c[0] !== '?' && !/^#\d+$/.test(k)) add(c[0]); });
    const sums = {}; q('SELECT layer_set_name, sum(thickness_m), count(*) FROM material_layers GROUP BY layer_set_name').forEach(r => { sums[r[0]] = { sum: r[1], n: r[2] }; });
    return { byClass: by, sums, model: window.__dwName };
  });
}
async function partPage() {
  const { runE2E } = require('./e2e_harness');
  const http = require('http'), puppeteer = require(path.join(os.homedir(), 'bim-compiler', 'node_modules', 'puppeteer'));
  const keep = {};
  // ── Q2 + Q4, online, the harness page ──
  const r = await runE2E('W-PALETTE-PAGE', async (t) => {
    const pg = t.pg, A = (n, ok, x) => { t.assert(n, ok, x); if (ok) pass++; else fail++; };
    const btn = await pg.$('#b-palette');
    if (!btn) { A('Q2 the Palette button exists (RED on main: there is none)', false, 'no #b-palette'); return; }
    await t.open('Duplex');
    { const t1 = Date.now(); let last = -1, same = 0; while (Date.now() - t1 < 180000) { const n = await pg.evaluate(() => window.Bonsai.group().children.filter(o => o.isMesh).length); if (n > 50 && n === last) { if (++same >= 3) break; } else same = 0; last = n; await sleep(1000); } }
    { const t1 = Date.now(); while (Date.now() - t1 < 60000 && !t.slog.some(l => /§SLIDE-SEED building=Duplex /.test(l))) await sleep(300); }
    await t.foldSettled(0, 120000);
    await pageHelpers(pg);
    let m = t.slog.length;
    await pg.click('#b-palette'); await waitLine(t.slog, /^§PALETTE panel open/, m, 60000);
    m = t.slog.length; await pg.click('#pal-add');
    const addLine = await waitLine(t.slog, /^§PALETTE-ADD |^§PALETTE-REFUSE/, m, 60000);
    console.log('  ' + (addLine || '(no §PALETTE-ADD line)'));
    const E = await expectedFromDb(pg);
    const got = await pg.evaluate(() => window.DesignerPalette.cached().map(e => ({ key: e.key, cls: e.cls, name: e.name, greyed: e.greyed || null, src: e.source, t: e.params && e.params.thickness, layers: e.params && e.params.layers, h: e.params && e.params.height, hf: e.heightFrom,
      verts: e.mesh ? e.mesh.v.length / 3 : 0, hash: e.mesh && e.mesh.hash, opening: e.params && e.params.opening, rec: !!e.record, fid: null })));
    const mine = got.filter(e => e.src && e.src.model === E.model), byc = {}; mine.filter(e => ['IfcRoofType', 'IfcWallType', 'IfcSlabType', 'IfcCoveringType', 'IfcDoorType', 'IfcWindowType'].includes(e.cls)).forEach(e => { byc[e.cls] = (byc[e.cls] || 0) + 1; });
    const clsOk = Object.keys(E.byClass).every(k => byc[k] === E.byClass[k]) && Object.keys(byc).every(k => byc[k] === E.byClass[k]);
    A('Q2a entries per class = what the model\'s DB states (counted here by SQL)', Object.keys(E.byClass).length > 0 && clsOk, 'palette=' + JSON.stringify(byc) + ' db=' + JSON.stringify(E.byClass));
    const walls = mine.filter(e => e.cls === 'IfcWallType'), wl = walls.filter(e => e.layers);
    const sumBad = wl.filter(e => { const set = e.src.layer_set || e.name, S = E.sums[set]; return !S || Math.abs(S.sum - e.t) > 1e-9 || S.n !== e.layers.length; });
    A('Q2b every layered wall entry: Σ layers = its material_layers rows (≤1e-9), the layer count equal', wl.length > 0 ? sumBad.length === 0 : null, wl.length + ' layered of ' + walls.length + ' wall entries; bad=' + sumBad.map(e => e.name).join('|'));
    console.log('  wall entries: ' + walls.map(e => e.name + ' t=' + e.t + ' h=' + e.h + (e.hf ? '(from ' + e.hf + ')' : '') + (e.greyed ? ' [' + e.greyed + ']' : '')).join(' · '));
    const comp = mine.filter(e => e.cls === 'IfcDoorType' || e.cls === 'IfcWindowType'), place = comp.filter(e => !e.greyed);
    const srcVerts = await pg.evaluate(hs => hs.map(h => { const g = window.Bonsai.library.realGeometryEntry(h); return g ? g.v.length / 3 : 0; }), place.map(e => e.hash));
    const meshOk = place.filter((e, i) => e.verts > 0 && e.verts === srcVerts[i] && e.opening && e.opening[0] > 0 && e.opening[1] > 0 && e.rec);
    A('Q2c every placeable door / window entry: a registered mesh with the source\'s vertex count and an opening box', place.length > 0 ? meshOk.length === place.length : null, meshOk.length + '/' + place.length + ' (greyed: ' + comp.filter(e => e.greyed).map(e => e.name + ':' + e.greyed).join('|') + ')');
    console.log('  door/window entries: ' + comp.map(e => e.cls.replace('Ifc', '').replace('Type', '') + ' ' + e.name + ' ' + (e.opening ? e.opening.join('×') : '-') + ' v=' + e.verts + (e.greyed ? ' [' + e.greyed + ']' : '')).join(' · '));
    // the wall type and the door type the next steps use: the layered wall entry with a default height and the most layers; a placeable door
    const W = wl.filter(e => e.h > 0).sort((a, b) => b.layers.length - a.layers.length || (a.name < b.name ? -1 : 1))[0] || wl[0], D = place.filter(e => e.cls === 'IfcDoorType').sort((a, b) => (a.name < b.name ? -1 : 1))[0];
    keep.W = W; keep.D = D;
    if (!W || !D) { A('Q4 INCONCLUSIVE (no layered wall entry / no placeable door entry)', false, 'W=' + !!W + ' D=' + !!D); return; }
    // the source door's own signature (the scene instance the entry was taken from)
    const srcFid = await pg.evaluate(k => { const e = window.DesignerPalette.get(k); const fbg = window.__arcFidByGuid || {}; return e && e.record && e.record.params ? (Object.keys(window.Bonsai.oplog._geomOps().reduce((a, o) => { if (o.op_type === 'GEOM_INSERT' && o.parameters.realGeomHash === e.mesh.hash) a[o.id] = 1; return a; }, {}))[0]) : null; }, D.key);
    const srcSig = srcFid ? await pg.evaluate(f => window.__wp.sig(+f), srcFid) : null;
    // ── Q4: a new empty model ──
    await pg.click('#b-palette'); await sleep(300);   // panel closed
    m = t.slog.length; await pg.click('#b-clear'); await sleep(1500);
    const n0c = await pg.evaluate(() => window.Bonsai.group().children.filter(o => o.isMesh).length);
    await pg.click('#b-wall'); await waitLine(t.slog, /§WALL tool on/, m, 60000);
    await pg.waitForFunction(k => { const e = document.getElementById('dim-wall-type'); return e && Array.from(e.options).some(o => o.value === 'pal:' + k); }, { timeout: 60000 }, W.key).catch(() => {});
    for (let i = 0; i < 6 && (await pg.evaluate(() => window.DesignerWall.mode)) !== 'rect'; i++) { await pg.click('#b-wallmode'); await sleep(150); }
    await pg.select('#dim-wall-type', 'pal:' + W.key); await sleep(150);
    const X0 = 0, Y0 = 0, X1 = 8, Y1 = 6; await pg.evaluate(() => window.__wp.plan(4, 3, 22));
    let n0 = await pg.evaluate(() => window.__wp.len()); m = t.slog.length;
    await pageClick(pg, X0, Y0); await pageClick(pg, X1, Y1);
    const wcl = await waitLine(t.slog, /^§WALL commit |^§WALL-REFUSE /, m, 30000); if (wcl && / commit /.test(wcl)) await settle(pg, t.slog, m);
    const useLine = t.slog.slice(m).find(l => /^§PALETTE-USE /.test(l));
    await pg.click('#b-wall'); await sleep(200);
    let rows = await pg.evaluate(n => window.__wp.rows(n), n0);
    const wr = rows.filter(x => x.op_type === 'GEOM_WALL'), ty = rows.find(x => x.op_type === 'GEOM_TYPE');
    const th = await pg.evaluate(ids => ids.map(f => window.__wp.thin(f)), wr.map(x => x.id));
    console.log('  Q4 walls: meshes after Clear=' + n0c + ' ' + (wcl || '(no line)').slice(0, 160) + ' | ' + (useLine || '(no §PALETTE-USE)') + ' thin=' + JSON.stringify(th.map(v => v && +v.toFixed(6))) + ' want Σ=' + W.t);
    A('Q4a the Wall tool with a palette wall type: 4 GEOM_WALL + 1 GEOM_TYPE in ONE gid; each wall as thick as the source type\'s Σ layers (≤1e-5); the type row names the source model and the palette entry',
      wr.length === 4 && !!ty && new Set(rows.map(x => x.gid)).size === 1 && th.every(v => Math.abs(v - W.t) <= 1e-5) && ty.p.source && ty.p.source.model === E.model && ty.p.source.palette === W.key && wr.every(x => String(x.p.typeRef) === String(ty.id)),
      'rows=' + rows.length + ' type=' + (ty && JSON.stringify(ty.p.source)));
    if (wr.length !== 4) return;
    const south = wr.find(w => w.p.axis.line.every(q => Math.abs(q[1] - Y0) < 0.5)) || wr[0];
    // the palette door into the south wall: Palette ▸ the door entry ▸ a click on the wall
    const mArm = t.slog.length; await pg.click('#b-palette'); await waitLine(t.slog, /^§PALETTE panel (open|closed)/, mArm, 30000);
    m = t.slog.length; await pg.evaluate(k => document.querySelector('#palette-panel .pal-row[data-key="' + k + '"]').scrollIntoView({ block: 'center' }), D.key); await sleep(150); await pg.click('#palette-panel .pal-row[data-key="' + D.key + '"]'); await waitLine(t.slog, /^§PALETTE placing armed/, m, 10000);
    await pg.evaluate(() => window.__wp.plan(4, 0, 14));
    n0 = await pg.evaluate(() => window.__wp.len()); m = t.slog.length;
    await pageClick(pg, 4, Y0, 1.2);
    const dl = await waitLine(t.slog, /^§PALETTE-DOOR commit |^§PALETTE-REFUSE /, m, 30000); if (dl && / commit /.test(dl)) await settle(pg, t.slog, m);
    rows = await pg.evaluate(n => window.__wp.rows(n), n0);
    const ins = rows.find(x => x.op_type === 'GEOM_INSERT'), cut = rows.find(x => x.op_type === 'GEOM_CUT'), dty = rows.find(x => x.op_type === 'GEOM_TYPE');
    const hole = cut ? [(cut.p.void.c1[0] + cut.p.void.c2[0]) / 2, (cut.p.void.c1[1] + cut.p.void.c2[1]) / 2, (cut.p.void.c1[2] + cut.p.void.c2[2]) / 2] : null;
    const solid = hole ? await pg.evaluate((f, h) => window.__wp.solidAt(f, h[0], h[1], h[2]), south.id, hole) : null;
    const dSig = ins ? await pg.evaluate(f => window.__wp.sig(f), ins.id) : null;
    const assets = await pg.evaluate(h => { try { const r = window.Bonsai.oplog.db.exec("SELECT count(*) FROM geom_assets WHERE hash='" + h + "'"); return r[0].values[0][0]; } catch (e) { return 'no table'; } }, D.hash);
    if (!dl) console.log('  Q4 door DIAG lines=' + JSON.stringify(t.slog.slice(mArm).filter(l => /PALETTE|REFUSE|WALL tool/.test(l)).map(l => l.slice(0, 140))) + ' panel=' + await pg.evaluate(() => JSON.stringify({ open: window.DesignerPalette && window.DesignerPalette.open, placing: window.DesignerPalette && window.DesignerPalette.placing, wall: window.DesignerWall && window.DesignerWall.active })));
    console.log('  Q4 door: ' + (dl || '(no line)').slice(0, 220) + ' rows=' + JSON.stringify(rows.map(x => x.op_type)) + ' holeSolid=' + solid + ' placed=' + JSON.stringify(dSig) + ' source=' + JSON.stringify(srcSig) + ' geom_assets=' + assets);
    A('Q4b the palette door into a drawn wall = GEOM_INSERT {typeRef} + GEOM_CUT + GEOM_LINK + GEOM_TYPE in ONE gid; a ray through the hole misses the wall',
      JSON.stringify(rows.map(x => x.op_type).sort()) === JSON.stringify(['GEOM_CUT', 'GEOM_INSERT', 'GEOM_LINK', 'GEOM_TYPE']) && new Set(rows.map(x => x.gid)).size === 1 && !!ins && String(ins.p.typeRef) === String(dty && dty.id) && solid === false,
      'rows=' + rows.length + ' holeSolid=' + solid);
    A('Q4c the placed door\'s mesh = the source door\'s mesh (vertices, triangles, area ≤1e-4 rel, sorted box dims ≤1e-3), and the op-log carries it (geom_assets)',
      !!dSig && !!srcSig && dSig.verts === srcSig.verts && dSig.tris === srcSig.tris && Math.abs(dSig.area - srcSig.area) <= 1e-4 * srcSig.area && dSig.dims.every((v, i) => Math.abs(v - srcSig.dims[i]) <= 1e-3) && assets === 1,
      'placed=' + JSON.stringify(dSig) + ' source=' + JSON.stringify(srcSig) + ' assets=' + assets);
    // a second door of the same type (east wall): no second type row
    const east = wr.find(w => w.p.axis.line.every(q => Math.abs(q[0] - X1) < 0.5));
    m = t.slog.length; await pg.evaluate(k => document.querySelector('#palette-panel .pal-row[data-key="' + k + '"]').scrollIntoView({ block: 'center' }), D.key); await sleep(150); await pg.click('#palette-panel .pal-row[data-key="' + D.key + '"]'); await waitLine(t.slog, /^§PALETTE placing armed/, m, 10000);
    await pg.evaluate(() => window.__wp.plan(8, 3, 14));
    n0 = await pg.evaluate(() => window.__wp.len()); m = t.slog.length; await pageClick(pg, X1, 3, 1.2);
    const dl2 = await waitLine(t.slog, /^§PALETTE-DOOR commit |^§PALETTE-REFUSE /, m, 30000); if (dl2 && / commit /.test(dl2)) await settle(pg, t.slog, m);
    rows = await pg.evaluate(n => window.__wp.rows(n), n0);
    const ins2 = rows.find(x => x.op_type === 'GEOM_INSERT');
    A('Q4d a second door of the same type: INSERT + CUT + LINK, no second type row, the same typeRef', !!east && JSON.stringify(rows.map(x => x.op_type).sort()) === JSON.stringify(['GEOM_CUT', 'GEOM_INSERT', 'GEOM_LINK']) && !!ins2 && String(ins2.p.typeRef) === String(dty && dty.id), (dl2 || '').slice(0, 120));
    // the file: both types named, each related to its instances
    const ex = await pg.evaluate(async () => { const r = await window.Bonsai.ifc.exportModel({ download: false }); return new TextDecoder().decode(r.bytes); });
    const nm = s => s.replace(/\\/g, '\\\\').replace(/'/g, "''");
    const wt = new RegExp("IFCWALLTYPE\\('[^']+',[^,]*,'" + nm(W.name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + "'").test(ex), dt = new RegExp("IFCDOORTYPE\\('[^']+',[^,]*,'" + nm(D.name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + "'").test(ex);
    const rels = (ex.match(/IFCRELDEFINESBYTYPE\(/g) || []).length, doors = (ex.match(/=IFCDOOR\(/g) || []).length;
    console.log('  Q4 export bytes=' + ex.length + ' IfcWallType "' + W.name + '"=' + wt + ' IfcDoorType "' + D.name + '"=' + dt + ' IfcRelDefinesByType=' + rels + ' IfcDoor=' + doors);
    A('Q4e the export carries IfcWallType + IfcDoorType named as the palette types, each related by an IfcRelDefinesByType; 2 IfcDoor', wt && dt && rels >= 2 && doors === 2, 'wallType=' + wt + ' doorType=' + dt + ' rels=' + rels + ' doors=' + doors);
    // Q5 (SPEC_PALETTE_LIBRARY.md §6b): a furniture entry is armed by a click on its row, R turns it, a click on empty ground places it; Esc stops
    const F = await pg.evaluate(() => { const e = window.DesignerPalette.cached().find(x => x.free && !x.greyed); return e ? { key: e.key, name: e.name } : null; });
    if (!F) { A('Q5 a furniture entry', false, 'none'); return; }
    await pg.evaluate(k => document.querySelector('#pal-list .pal-row[data-key="' + k + '"]').scrollIntoView(), F.key); await sleep(200); await pg.click('#pal-list .pal-row[data-key="' + F.key + '"]');
    await pg.evaluate(() => { document.activeElement && document.activeElement.blur && document.activeElement.blur(); window.__wp.plan(2, -12, 18); }); await sleep(200); await pg.keyboard.press('r'); m = t.slog.length; const n5 = await pg.evaluate(() => window.__wp.len());
    await pageClick(pg, 2, -12, 0); const l5 = await waitLine(t.slog, /^§PALETTE-PART commit |^§PALETTE-REFUSE/, m, 30000); await settle(pg, t.slog, m, 30000);
    const r5 = await pg.evaluate(n => { const R = window.__wp.rows(n), i = R.find(r => r.op_type === 'GEOM_INSERT'); return { ops: R.map(r => r.op_type), gids: new Set(R.map(r => r.gid)).size, box: i ? window.__wp.box(i.id) : null }; }, n5);
    await pg.keyboard.press('Escape'); const idle = await pg.evaluate(() => !window.DesignerPalette.placing);
    A('Q5 furniture: its row, R, a click on empty ground = one gesture, turned 90, standing on the ground at the click; Esc stops', / rot=90 /.test(l5 || '') && r5.ops.join() === 'GEOM_INSERT,GEOM_TYPE' && r5.gids === 1 && r5.box && Math.abs(r5.box[2]) < 1e-4 && Math.abs((r5.box[0] + r5.box[3]) / 2 - 2) < 0.05 && Math.abs((r5.box[1] + r5.box[4]) / 2 + 12) < 0.05 && idle, (l5 || '(no line)').slice(0, 230) + ' rows=' + r5.ops + ' box=' + JSON.stringify(r5.box && r5.box.map(v => +v.toFixed(3))));
  }, { protocolTimeout: 1800000, noExit: true });
  if (process.env.Q3 === '0') { say('Q3 skipped (Q3=0)'); return; }
  if (!keep.W || !keep.D) { say('Q3 INCONCLUSIVE (no palette types from the online run)'); inconc++; return; }
  // ── Q3 offline: own server, one online visit (Open Duplex, Add types), then a fresh browser on the same profile with the network cut ──
  const ROOT2 = ROOT, MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.db': 'application/octet-stream', '.sql': 'text/plain' };
  const srv = http.createServer((q, s2) => { const p = decodeURIComponent(q.url.split('?')[0]); fs.readFile(path.join(ROOT2, p), (e, b) => { if (e) { s2.writeHead(404); s2.end(); return; } s2.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); s2.end(b); }); });
  const socks = new Set(); srv.on('connection', k => { socks.add(k); k.on('close', () => socks.delete(k)); });
  const port = 19000 + Math.floor(Math.random() * 3000); await new Promise(z => srv.listen(port, '127.0.0.1', z));
  const U = 'http://127.0.0.1:' + port + '/modeller/modeller.html', UDD = fs.mkdtempSync(path.join(os.tmpdir(), 'wpal-'));
  const GL = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  const launch = extra => puppeteer.launch({ headless: 'new', userDataDir: UDD, protocolTimeout: 1200000, args: GL.concat(extra || []) });
  let br = await launch(), pg = await br.newPage(); await pg.setViewport({ width: 1280, height: 860 });
  let slog = []; pg.on('console', mm => { const x = mm.text(); if (/^§/.test(x)) slog.push(x); });
  await pg.goto(U, { waitUntil: 'load', timeout: 120000 }); await pg.waitForFunction('window.__sceneReady===true && !!window.Bonsai', { timeout: 120000 });
  await pg.evaluate(async () => { await navigator.serviceWorker.ready; for (let i = 0; i < 240 && !navigator.serviceWorker.controller; i++) await new Promise(z => setTimeout(z, 500)); });
  await pg.click('#b-open'); await sleep(300); await pg.click('#m-open-panel .mo-row[data-key="Duplex"]');
  await pg.waitForFunction(() => !!window.__dwBuf, { timeout: 120000 }).catch(() => {});
  { const t1 = Date.now(); while (Date.now() - t1 < 120000 && !slog.some(l => /§SLIDE-SEED building=Duplex /.test(l))) await sleep(300); }
  await sleep(4000);
  await pg.click('#b-palette'); await waitLine(slog, /^§PALETTE panel open/, 0, 60000);
  let m = slog.length; await pg.click('#pal-add'); const al = await waitLine(slog, /^§PALETTE-ADD /, m, 60000);
  const cached = await pg.evaluate(async () => { let n = 0; for (const k of await caches.keys()) n += (await (await caches.open(k)).keys()).length; return n; });
  say('  Q3 online visit: ' + (al || '(no add line)').slice(0, 160) + ' cached entries=' + cached);
  await br.close(); await new Promise(z => { srv.close(z); socks.forEach(k => k.destroy()); });
  br = await launch(['--proxy-server=http://127.0.0.1:9', '--proxy-bypass-list=<-loopback>']); pg = await br.newPage(); await pg.setViewport({ width: 1280, height: 860 });
  slog = []; const bad = [], errs = []; pg.on('console', mm => { const x = mm.text(); if (/^§/.test(x)) slog.push(x); });
  pg.on('requestfailed', r2 => { const u = r2.url(); if (!/\/__none|example\.com|oraclecloud\.com/.test(u)) bad.push(u.replace(/^http:\/\/127\.0\.0\.1:\d+/, '').split('?')[0] + ' ' + ((r2.failure() || {}).errorText || '')); });
  pg.on('pageerror', e => errs.push(String(e).slice(0, 160)));
  await pg.goto(U, { waitUntil: 'load', timeout: 120000 }); await pg.waitForFunction('window.__sceneReady===true && !!window.Bonsai', { timeout: 120000 });
  const net = await pg.evaluate(async () => { const t = async u => { try { await fetch(u, { mode: 'no-cors', cache: 'no-store' }); return 'reached'; } catch (e) { return 'blocked'; } }; return [await t('https://objectstorage.ap-kulai-2.oraclecloud.com/n/x/b/y/o/z'), await t('https://example.com/'), await t(location.origin + '/__none_' + Date.now())]; });
  say('  Q3 cut ' + JSON.stringify(net));
  const chk = (n, ok, x) => { if (ok === null) { inconc++; say('INCONCLUSIVE ' + n + ' | ' + x); return; } if (ok) pass++; else fail++; say((ok ? 'PASS ' : 'FAIL ') + n + ' | ' + x); };
  if (net.some(x => x !== 'blocked')) chk('Q3 OFFLINE', null, 'the network was not really cut');
  else {
    await pageHelpers(pg);
    m = slog.length; await pg.click('#b-wall'); await waitLine(slog, /§WALL tool on/, m, 60000);
    await pg.waitForFunction(k => { const e = document.getElementById('dim-wall-type'); return e && Array.from(e.options).some(o => o.value === 'pal:' + k); }, { timeout: 60000 }, keep.W.key).catch(() => {});
    const offered = await pg.evaluate(k => Array.from(document.getElementById('dim-wall-type').options).some(o => o.value === 'pal:' + k), keep.W.key);
    for (let i = 0; i < 6 && (await pg.evaluate(() => window.DesignerWall.mode)) !== 'rect'; i++) { await pg.click('#b-wallmode'); await sleep(150); }
    if (offered) await pg.select('#dim-wall-type', 'pal:' + keep.W.key); await sleep(150);
    await pg.evaluate(() => window.__wp.plan(4, 3, 22));
    let n0 = await pg.evaluate(() => window.__wp.len()); m = slog.length;
    await pageClick(pg, 0, 0); await pageClick(pg, 8, 6);
    const wcl = await waitLine(slog, /^§WALL commit |^§WALL-REFUSE /, m, 30000); if (wcl && / commit /.test(wcl)) await settle(pg, slog, m);
    await pg.click('#b-wall'); await sleep(200);
    let rows = await pg.evaluate(n => window.__wp.rows(n), n0);
    const wr = rows.filter(x => x.op_type === 'GEOM_WALL'), th = await pg.evaluate(ids => ids.map(f => window.__wp.thin(f)), wr.map(x => x.id));
    say('  Q3 walls offered=' + offered + ' ' + (wcl || '(no line)').slice(0, 140) + ' thin=' + JSON.stringify(th.map(v => v && +v.toFixed(6))));
    chk('Q3a OFFLINE a new page, the network cut: the palette wall type is offered and draws 4 walls Σ layers thick (≤1e-5) + its type row, one gid', offered && wr.length === 4 && th.every(v => Math.abs(v - keep.W.t) <= 1e-5) && rows.some(x => x.op_type === 'GEOM_TYPE') && new Set(rows.map(x => x.gid)).size === 1, 'walls=' + wr.length + ' t=' + keep.W.t);
    if (wr.length === 4) {
      const south = wr.find(w => w.p.axis.line.every(q => Math.abs(q[1]) < 0.5)) || wr[0];
      await pg.click('#b-palette'); await waitLine(slog, /^§PALETTE panel open/, 0, 30000);
      m = slog.length; await pg.evaluate(k => document.querySelector('#palette-panel .pal-row[data-key="' + k + '"]').scrollIntoView({ block: 'center' }), keep.D.key); await sleep(150); await pg.click('#palette-panel .pal-row[data-key="' + keep.D.key + '"]'); await waitLine(slog, /^§PALETTE placing armed/, m, 10000);
      await pg.evaluate(() => window.__wp.plan(4, 0, 14));
      n0 = await pg.evaluate(() => window.__wp.len()); m = slog.length; await pageClick(pg, 4, 0, 1.2);
      const dl = await waitLine(slog, /^§PALETTE-DOOR commit |^§PALETTE-REFUSE /, m, 30000); if (dl && / commit /.test(dl)) await settle(pg, slog, m);
      rows = await pg.evaluate(n => window.__wp.rows(n), n0);
      const cut = rows.find(x => x.op_type === 'GEOM_CUT'), ins = rows.find(x => x.op_type === 'GEOM_INSERT');
      const hole = cut ? [(cut.p.void.c1[0] + cut.p.void.c2[0]) / 2, (cut.p.void.c1[1] + cut.p.void.c2[1]) / 2, (cut.p.void.c1[2] + cut.p.void.c2[2]) / 2] : null;
      const solid = hole ? await pg.evaluate((f, h) => window.__wp.solidAt(f, h[0], h[1], h[2]), south.id, hole) : null, dmesh = ins ? await pg.evaluate(f => !!window.__wp.mesh(f), ins.id) : false;
      say('  Q3 door ' + (dl || '(no line)').slice(0, 200) + ' rows=' + JSON.stringify(rows.map(x => x.op_type)) + ' holeSolid=' + solid + ' doorMesh=' + dmesh);
      chk('Q3b OFFLINE the palette door goes into the wall with its mesh from the store (TYPE + INSERT + CUT + LINK, one gid); the hole is open', rows.length === 4 && new Set(rows.map(x => x.gid)).size === 1 && solid === false && dmesh && /registered from the palette/.test(dl || ''), (dl || '').slice(0, 120));
    }
    chk('Q3c OFFLINE no failed request for an app file, no page error', bad.length === 0 && errs.length === 0, JSON.stringify(bad.slice(0, 3)) + ' ' + JSON.stringify(errs.slice(0, 2)));
  }
  await br.close(); fs.rmSync(UDD, { recursive: true, force: true });
  if (r) say('  online part: ' + r.pass + ' PASS / ' + r.fail + ' FAIL');
}

async function partLibrary() {
  const http = require('http'), puppeteer = require(path.join(os.homedir(), 'bim-compiler', 'node_modules', 'puppeteer')), SITE = process.env.SITE ? path.resolve(process.env.SITE) : ROOT;
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.db': 'application/octet-stream', '.sql': 'text/plain' };
  const srv = http.createServer((q, s2) => { fs.readFile(path.join(SITE, decodeURIComponent(q.url.split('?')[0])), (e, b) => { if (e) { s2.writeHead(404); s2.end(); return; } s2.writeHead(200, { 'Content-Type': MIME[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); s2.end(b); }); });
  const socks = new Set(); srv.on('connection', k => { socks.add(k); k.on('close', () => socks.delete(k)); }); await new Promise(z => srv.listen(0, '127.0.0.1', z));
  const U = 'http://127.0.0.1:' + srv.address().port + '/modeller/modeller.html', UDD = fs.mkdtempSync(path.join(os.tmpdir(), 'wpal-'));
  let slog, errs, bad; const visit = async extra => {
    const br = await puppeteer.launch({ headless: 'new', userDataDir: UDD, protocolTimeout: 240000, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'].concat(extra || []) }), pg = await br.newPage(); await pg.setViewport({ width: 1280, height: 860 }); slog = []; errs = []; bad = [];
    pg.on('console', m => { const x = m.text(); if (/^§/.test(x)) slog.push(x); }); pg.on('pageerror', e => errs.push(String(e).slice(0, 160))); pg.on('requestfailed', q => { const u = q.url(); if (u.startsWith(U.slice(0, U.indexOf('/modeller')))) bad.push(u.split('?')[0].slice(-60)); });
    await pg.goto(U, { waitUntil: 'load', timeout: 120000 }); await pg.waitForFunction('window.__sceneReady===true && !!window.Bonsai', { timeout: 120000 }); await pageHelpers(pg); return { br, pg };
  };
  const doorInWall = async (pg, y) => {   // a wall 8 m along x drawn by the kernel's own row, then the row of a Hospital door, then the wall: real clicks
    await pg.evaluate(async y => { await window.Bonsai.wallGeom(); await window.Bonsai.oplog.commitGesture([{ op_type: 'GEOM_WALL', params: { axis: { line: [[0, y], [8, y]] }, thickness: 0.2, height: 3, base: { z: 0 }, ifc_class: 'IfcWall' } }]); window.__wp.plan(4, y, 14); }, y); await settle(pg, slog, 0, 30000);
    const D = await pg.evaluate(() => { const e = window.DesignerPalette.library('IfcDoorType').find(x => x.source.model === 'Hospital' && /0915 x 2134mm_Wood/.test(x.name)); return e && { key: e.key, name: e.name, op: e.params.opening }; }); if (!D) return { ok: false, why: 'no Hospital door listed' };
    const sel = '#palette-panel .pal-row[data-key="' + D.key + '"]'; await pg.evaluate(q => document.querySelector(q).scrollIntoView({ block: 'center' }), sel); await sleep(150); let m = slog.length; await pg.click(sel); await waitLine(slog, /^§PALETTE placing armed/, m, 10000);
    const n0 = await pg.evaluate(() => window.__wp.len()); m = slog.length; await pageClick(pg, 4, y, 1.2); const dl = await waitLine(slog, /^§PALETTE-DOOR commit |^§PALETTE-REFUSE /, m, 30000); if (dl && / commit /.test(dl)) await settle(pg, slog, m);
    const rows = await pg.evaluate(n => window.__wp.rows(n), n0), cut = rows.find(x => x.op_type === 'GEOM_CUT'), ins = rows.find(x => x.op_type === 'GEOM_INSERT'), h = cut && [0, 1, 2].map(i => (cut.p.void.c1[i] + cut.p.void.c2[i]) / 2), solid = h ? await pg.evaluate((f, q) => window.__wp.solidAt(f, q[0], q[1], q[2]), cut.p.parent, h) : null, drawn = ins ? await pg.evaluate(f => !!window.__wp.mesh(f), ins.id) : false;
    return { ok: rows.length === (y ? 3 : 4) /* the second of a type writes no type row */ && new Set(rows.map(x => x.gid)).size === 1 && solid === false && drawn && Math.abs(cut.p.void.c1[2]) < 2e-3, why: '"' + D.name + '" ' + (dl || '(no line)').slice(0, 130) + ' rows=' + rows.map(x => x.op_type) + ' holeSolid=' + solid + ' drawn=' + drawn };
  };
  const panel = async pg => { const m = slog.length; await pg.click('#b-palette'); await waitLine(slog, /^§PALETTE panel open/, m, 60000); return pg.evaluate(() => { const v = s => [...document.querySelectorAll(s)].filter(r => r.checkVisibility ? r.checkVisibility() : r.offsetParent).length; return { shown: v('#pal-list .pal-row[data-cls="IfcDoorType"]'), walls: v('#pal-list .pal-row[data-cls="IfcWallType"]'), all: document.querySelectorAll('#pal-list .pal-row').length, notice: !!document.querySelector('#pal-list .pal-notice'), opened: window.__dwName || null }; }); };
  let { br, pg } = await visit(); await pg.evaluate(async () => { await navigator.serviceWorker.ready; for (let i = 0; i < 240 && !navigator.serviceWorker.controller; i++) await new Promise(z => setTimeout(z, 500)); });
  const a = await panel(pg); let w = 0; if (a.all) { await pg.evaluate(() => [...document.querySelectorAll('#pal-list summary')].find(s => /^Wall types/.test(s.textContent)).scrollIntoView({ block: 'center' })); const S = await pg.evaluateHandle(() => [...document.querySelectorAll('#pal-list summary')].find(s => /^Wall types/.test(s.textContent))); await S.asElement().click(); await sleep(200); w = await pg.evaluate(() => [...document.querySelectorAll('#pal-list .pal-row[data-cls="IfcWallType"]')].filter(r => r.checkVisibility()).length); }
  const want = fs.existsSync(path.join(SITE, 'modeller', 'library', 'palette_library.json')) ? JSON.parse(fs.readFileSync(path.join(SITE, 'modeller', 'library', 'palette_library.json'), 'utf8')).entries : [], nD = want.filter(e => e.cls === 'IfcDoorType').length, nW = want.filter(e => e.cls === 'IfcWallType').length;
  check('Q6a', 'a new page, nothing opened: the Palette lists the shipped library, doors in sight, wall types at a click on their heading', nD > 0 && a.shown === nD && a.walls === 0 && w === nW && a.all === want.length && a.notice && !a.opened, JSON.stringify(a) + ' wall types after the click=' + w + ' file: doors=' + nD + ' walls=' + nW + ' all=' + want.length);
  if (a.all) {
    const d = await doorInWall(pg, 0); check('Q6b', 'a library door by its row and a click on a wall: one gesture, the hole open, its foot on the floor', d.ok, d.why); check('Q6d', 'online: no failed request for an app file, no page error', !bad.length && !errs.length, JSON.stringify(bad.slice(0, 3)) + JSON.stringify(errs.slice(0, 2)));
    await br.close(); await new Promise(z => { srv.close(z); socks.forEach(k => k.destroy()); });
    ({ br, pg } = await visit(['--proxy-server=http://127.0.0.1:9', '--proxy-bypass-list=<-loopback>'])); const cut = await pg.evaluate(async () => { try { await fetch(location.origin + '/__none_' + Date.now(), { cache: 'no-store' }); return false; } catch (e) { return true; } }); 
    const o = await panel(pg); check('Q6c', 'OFFLINE, a new browser: the library is listed again', cut ? o.shown === nD && o.all === want.length : null, JSON.stringify(o) + ' network cut=' + cut); if (o.all) { const d2 = await doorInWall(pg, 20); /* the first visit's wall is still in the browser's own log */ check('Q6c2', 'OFFLINE: a library door goes into a second wall', d2.ok, d2.why); }
    check('Q6d2', 'OFFLINE: no page error', !errs.length, JSON.stringify(errs.slice(0, 2)));
  }
  await br.close(); srv.close(); socks.forEach(k => k.destroy()); fs.rmSync(UDD, { recursive: true, force: true });
}

(async () => {
  say(`§W-PALETTE PART=${PART} core=${path.relative(ROOT, CORE) || '.'}`);
  if (PART === 'extract') { await partExtract(); say('\n== residents'); await residentsAll(); }
  else if (PART === 'page') await partPage();
  else if (PART === 'library') await partLibrary();
  else { say('unknown PART'); process.exit(2); }
  say(`\n§W-PALETTE PART=${PART} PASS=${pass} FAIL=${fail} INCONCLUSIVE=${inconc} ${fail ? 'FAIL' : inconc && !pass ? 'INCONCLUSIVE' : 'PASS'}`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('§W-PALETTE CRASH ' + (e && e.stack)); process.exit(3); });
