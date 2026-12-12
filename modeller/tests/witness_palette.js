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
 * Usage: node modeller/tests/witness_palette.js   (PART=extract default for now; CORE=<dir> loads ifc_extract_core.js + ifc_open_db.js from another tree: the RED run)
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

(async () => {
  say(`§W-PALETTE PART=${PART} core=${path.relative(ROOT, CORE) || '.'}`);
  if (PART === 'extract') { await partExtract(); say('\n== residents'); await residentsAll(); }
  else { say('unknown PART'); process.exit(2); }
  say(`\n§W-PALETTE PART=${PART} PASS=${pass} FAIL=${fail} INCONCLUSIVE=${inconc} ${fail ? 'FAIL' : inconc && !pass ? 'INCONCLUSIVE' : 'PASS'}`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('§W-PALETTE CRASH ' + (e && e.stack)); process.exit(3); });
