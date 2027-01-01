// ⚠ DO NOT REMOVE — IFC -> model DB extraction core (Node schema). Spec: bim-ootb prompts/DXF2BIM_MODELLER_LANE.md §L5.6 S5.
// Moved out of scripts/extractIFC2DB.js (now a thin CLI over this) so the Modeller can run the SAME extractor in the browser (web-ifc-api-iife +
// sql.js). One schema, one extractor. Regression: tests/dxf2bim/witness_extract_core.js (every table row-for-row vs the pre-move script).
/**
 * BIM OOTB — Frictionless BIM. Two DBs. One browser. Zero install.
 * Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
 * SPDX-License-Identifier: MIT
 */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.IfcExtractCore = factory(); })(this, function () {
'use strict';
// ── Discipline map (same as import_worker.js) ──
const DISC_MAP = {
  IfcWall:'ARC', IfcWallStandardCase:'ARC', IfcSlab:'ARC', IfcDoor:'ARC',
  IfcWindow:'ARC', IfcRoof:'ARC', IfcStair:'ARC', IfcStairFlight:'ARC',
  IfcRailing:'ARC', IfcCovering:'ARC', IfcCurtainWall:'ARC', IfcPlate:'ARC',
  IfcFurnishingElement:'ARC', IfcBuildingElementProxy:'ARC', IfcSpace:'ARC',
  IfcFurniture:'ARC', IfcSystemFurnitureElement:'ARC', IfcBuildingElementPart:'ARC',
  IfcRamp:'ARC', IfcRampFlight:'ARC', IfcTransportElement:'ARC',
  IfcBeam:'STR', IfcColumn:'STR', IfcFooting:'STR', IfcPile:'STR',
  IfcMember:'STR', IfcReinforcingBar:'STR', IfcReinforcingMesh:'STR',
  IfcTendon:'STR', IfcTendonAnchor:'STR',
  IfcCableSegment:'ELEC', IfcCableCarrierSegment:'ELEC', IfcCableCarrierFitting:'ELEC',
  IfcElectricAppliance:'ELEC', IfcLightFixture:'ELEC', IfcOutlet:'ELEC',
  IfcJunctionBox:'ELEC', IfcSwitchingDevice:'ELEC', IfcElectricDistributionBoard:'ELEC',
  IfcPipeSegment:'PLB', IfcPipeFitting:'PLB', IfcSanitaryTerminal:'PLB',
  IfcValve:'PLB', IfcWasteTerminal:'PLB', IfcStackTerminal:'PLB',
  IfcDuctSegment:'ACMV', IfcDuctFitting:'ACMV', IfcAirTerminal:'ACMV',
  IfcAirTerminalBox:'ACMV', IfcUnitaryEquipment:'ACMV', IfcCoil:'ACMV',
  IfcFan:'ACMV', IfcCompressor:'ACMV', IfcChiller:'ACMV',
  IfcFireSuppressionTerminal:'FP', IfcAlarm:'FP',
  IfcFlowSegment:'MEP', IfcFlowTerminal:'MEP', IfcFlowFitting:'MEP',
  IfcFlowController:'MEP', IfcFlowMovingDevice:'MEP', IfcFlowStorageDevice:'MEP',
  IfcFlowTreatmentDevice:'MEP', IfcEnergyConversionDevice:'MEP',
  IfcDistributionElement:'MEP', IfcDistributionFlowElement:'MEP',
  IfcDistributionControlElement:'MEP',
};

const CLASS_NAME_MAP = {};
for (const k of Object.keys(DISC_MAP)) CLASS_NAME_MAP[k.toUpperCase()] = k;
CLASS_NAME_MAP['IFCOPENINGELEMENT'] = 'IfcOpeningElement';
CLASS_NAME_MAP['IFCSITE'] = 'IfcSite';
CLASS_NAME_MAP['IFCGEOGRAPHICELEMENT'] = 'IfcGeographicElement';

function properClassName(typeCode) {
  const upper = typeCode.toUpperCase();
  return CLASS_NAME_MAP[upper] || ('Ifc' + typeCode.substring(3).charAt(0).toUpperCase() + typeCode.substring(4).toLowerCase());
}

// §FLOWTERM-REFINE: IfcFlowTerminal is the abstract supertype generic/IFC2x3 exporters emit for
// sprinklers, lights, diffusers AND sanitary fixtures — the flat "IfcFlowTerminal → MEP" rule buries
// them all in MEP (sprinklers never show under FP). Disambiguate the catch-all by element-name
// keyword to the discipline the specific subtype would carry. Deterministic; unmatched → MEP.
const FLOWTERM_NAME_DISC = [
  [['sprinkler','fire suppression','fire protection','firefight'], 'FP'],
  [['light','luminaire','lamp','downlight','spotlight'], 'ELEC'],
  [['receptacle','socket','outlet','switch','panelboard','panel board'], 'ELEC'],
  [['diffuser','grille','register','air terminal','supply air','return air','exhaust'], 'ACMV'],
  [['lavatory','water closet','urinal','sink','basin','shower','toilet','wc','sanitary','bidet','faucet','tap'], 'PLB'],
];
// §RVT-CLASS-RENAMED (prompts/RVT_LANE_LOG.md — Witness: W-RVT-PLUMBING-DISC; the same rule as viewer/import_worker.js): our .rvt reader writes this class for one Revit category only, Plumbing Fixtures,
// and says in the file's header that it wrote it: no word to guess from. Any other file: by its words, as before.
const RVT_READER_HEAD = /FILE_DESCRIPTION\([^;]*RvtSavedParameters|FILE_NAME\([^;]*'rvt-rs [^']*'/;
function classifyDisc(ifcClass, name, readerMade) {
  if (readerMade && ifcClass === 'IfcFlowTerminal') return 'PLB';
  if (ifcClass === 'IfcFlowTerminal' && name) {
    const low = String(name).toLowerCase();
    for (const [keys, disc] of FLOWTERM_NAME_DISC) if (keys.some(k => low.includes(k))) return disc;
  }
  return DISC_MAP[ifcClass] || 'ARC';
}

// ── FNV-1a hash (same as import_worker.js) ──
function fnvHash(buf) {
  let h = 0x811c9dc5;
  for (let i = 0; i < buf.length; i++) { h ^= buf[i]; h = Math.imul(h, 0x01000193); }
  let h2 = 0x6c62272e;
  for (let i = buf.length - 1; i >= 0; i--) { h2 ^= buf[i]; h2 = Math.imul(h2, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8,'0') + (h2 >>> 0).toString(16).padStart(8,'0');
}

// ── Resolve material color from IFC material reference ──
function resolveMaterialColor(ifcApi, modelID, matExpressID) {
  try {
    const mat = ifcApi.GetLine(modelID, matExpressID);
    if (!mat) return null;

    // Direct IfcMaterial → check HasRepresentation
    if (mat.HasRepresentation) {
      for (let i = 0; i < mat.HasRepresentation.length; i++) {
        const c = extractColorFromRepresentation(ifcApi, modelID, mat.HasRepresentation[i].value);
        if (c) return c;
      }
    }

    // IfcMaterialLayerSetUsage → IfcMaterialLayerSet → layers
    if (mat.ForLayerSet) {
      return resolveMaterialColor(ifcApi, modelID, mat.ForLayerSet.value);
    }
    if (mat.MaterialLayers) {
      for (let i = 0; i < mat.MaterialLayers.length; i++) {
        try {
          const layer = ifcApi.GetLine(modelID, mat.MaterialLayers[i].value);
          if (layer.Material) {
            const c = resolveMaterialColor(ifcApi, modelID, layer.Material.value);
            if (c) return c;
          }
        } catch(e) {}
      }
    }

    // IfcMaterialConstituentSet → constituents
    if (mat.MaterialConstituents) {
      for (let i = 0; i < mat.MaterialConstituents.length; i++) {
        try {
          const constituent = ifcApi.GetLine(modelID, mat.MaterialConstituents[i].value);
          if (constituent.Material) {
            const c = resolveMaterialColor(ifcApi, modelID, constituent.Material.value);
            if (c) return c;
          }
        } catch(e) {}
      }
    }

    // IfcMaterialList → Materials
    if (mat.Materials) {
      for (let i = 0; i < mat.Materials.length; i++) {
        const c = resolveMaterialColor(ifcApi, modelID, mat.Materials[i].value);
        if (c) return c;
      }
    }
  } catch(e) {}
  return null;
}

function extractColorFromRepresentation(ifcApi, modelID, repExpressID) {
  try {
    const rep = ifcApi.GetLine(modelID, repExpressID);
    if (!rep || !rep.Representations) return null;
    for (let i = 0; i < rep.Representations.length; i++) {
      const styledRep = ifcApi.GetLine(modelID, rep.Representations[i].value);
      if (!styledRep || !styledRep.Items) continue;
      for (let j = 0; j < styledRep.Items.length; j++) {
        const styledItem = ifcApi.GetLine(modelID, styledRep.Items[j].value);
        if (!styledItem || !styledItem.Styles) continue;
        for (let k = 0; k < styledItem.Styles.length; k++) {
          const style = ifcApi.GetLine(modelID, styledItem.Styles[k].value);
          if (!style || !style.Styles) continue;
          for (let l = 0; l < style.Styles.length; l++) {
            const rendering = ifcApi.GetLine(modelID, style.Styles[l].value);
            if (rendering && rendering.SurfaceColour) {
              const rgb = ifcApi.GetLine(modelID, rendering.SurfaceColour.value);
              if (rgb && rgb.Red !== undefined) {
                const r = rgb.Red.value !== undefined ? rgb.Red.value : rgb.Red;
                const g = rgb.Green.value !== undefined ? rgb.Green.value : rgb.Green;
                const b = rgb.Blue.value !== undefined ? rgb.Blue.value : rgb.Blue;
                // Skip near-white (>0.95 all channels)
                if (r > 0.95 && g > 0.95 && b > 0.95) return null;
                return `${r.toFixed(3)},${g.toFixed(3)},${b.toFixed(3)},1.000`;
              }
            }
          }
        }
      }
    }
  } catch(e) {}
  return null;
}

// ── Main ──

// ctx: { WebIFC, ifcApi (initialised), ifcData (Uint8Array), buildingName, sourceName, discOverride, db, Buf, log, progress }
// Buf: { from(arrayBuffer) -> bytes, concat([bytes...]) -> bytes } (Node: Buffer; browser: Uint8Array shim)
// the file's length unit -> metres, as its IfcProject's IfcUnitAssignment states it (null = not resolvable: never assumed). Moved verbatim out of extractToDb (§TYPE-DEF).
function fileLengthScale(ifcApi, modelID, WebIFC) {
  const ref = v => (v && typeof v === 'object' && 'value' in v) ? v.value : v;
  const num = v => (v && typeof v === 'object') ? Number(v.value) : Number(v);
  const SI_PREFIX = { EXA: 1e18, PETA: 1e15, TERA: 1e12, GIGA: 1e9, MEGA: 1e6, KILO: 1e3, HECTO: 1e2, DECA: 1e1,
    DECI: 1e-1, CENTI: 1e-2, MILLI: 1e-3, MICRO: 1e-6, NANO: 1e-9, PICO: 1e-12, FEMTO: 1e-15, ATTO: 1e-18 };
  // length unit -> metres (null = not resolvable; origin then written null, never assumed)
  const siScale = u => (u.Name && ref(u.Name) === 'METRE') ? (u.Prefix ? (SI_PREFIX[ref(u.Prefix)] || null) : 1) : null;
  let lengthScale = null;
  const pids = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCPROJECT);
  if (pids.size() > 0) {
    const pr = ifcApi.GetLine(modelID, pids.get(0));
    const ua = pr.UnitsInContext ? ifcApi.GetLine(modelID, ref(pr.UnitsInContext)) : null;
    for (const uh of (ua && ua.Units) || []) {
      const u = ifcApi.GetLine(modelID, ref(uh));
      if (!u || !u.UnitType || ref(u.UnitType) !== 'LENGTHUNIT') continue;
      if (u.type === WebIFC.IFCSIUNIT) lengthScale = siScale(u);
      else if (u.type === WebIFC.IFCCONVERSIONBASEDUNIT && u.ConversionFactor) {
        const mwu = ifcApi.GetLine(modelID, ref(u.ConversionFactor));
        const base = mwu.UnitComponent ? ifcApi.GetLine(modelID, ref(mwu.UnitComponent)) : null;
        const bs = base && base.type === WebIFC.IFCSIUNIT ? siScale(base) : null;
        lengthScale = (bs != null && mwu.ValueComponent) ? num(mwu.ValueComponent) * bs : null;
      }
      break;
    }
  }
  return lengthScale;
}

// An object's placement chain resolved to world: placementReader(api, model, WebIFC)(id, 0) -> {o, x, y, z} in file units, or null.
function placementReader(ifcApi, modelID, WebIFC) {
  const ref = v => (v && typeof v === 'object' && 'value' in v) ? v.value : v;
  const num = v => (v && typeof v === 'object') ? Number(v.value) : Number(v);
  const norm = a => { const l = Math.hypot(a[0], a[1], a[2]); return l > 0 ? [a[0] / l, a[1] / l, a[2] / l] : null; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const dirOf = h => { const d = ifcApi.GetLine(modelID, ref(h)); const r = d.DirectionRatios.map(num); while (r.length < 3) r.push(0); return r; };
  // IfcAxis2Placement3D/2D -> {o, x, y, z} in file units
  const axis2 = id => {
    const p = ifcApi.GetLine(modelID, id);
    const loc = ifcApi.GetLine(modelID, ref(p.Location)).Coordinates.map(num);
    while (loc.length < 3) loc.push(0);
    let z = [0, 0, 1], xr = [1, 0, 0];
    if (p.type === WebIFC.IFCAXIS2PLACEMENT3D) {
      if (p.Axis) z = norm(dirOf(p.Axis));
      if (p.RefDirection) xr = dirOf(p.RefDirection);
    } else if (p.type === WebIFC.IFCAXIS2PLACEMENT2D) {
      if (p.RefDirection) xr = dirOf(p.RefDirection);
    } else return null;
    const k = dot(xr, z);
    const x = norm([xr[0] - k * z[0], xr[1] - k * z[1], xr[2] - k * z[2]]);
    if (!z || !x) return null;
    return { o: loc, x, y: cross(z, x), z };
  };
  const compose = (P, L) => ({   // world = P.o + P.[x y z] * L
    o: [0, 1, 2].map(i => P.o[i] + P.x[i] * L.o[0] + P.y[i] * L.o[1] + P.z[i] * L.o[2]),
    x: [0, 1, 2].map(i => P.x[i] * L.x[0] + P.y[i] * L.x[1] + P.z[i] * L.x[2]),
    y: [0, 1, 2].map(i => P.x[i] * L.y[0] + P.y[i] * L.y[1] + P.z[i] * L.y[2]),
    z: [0, 1, 2].map(i => P.x[i] * L.z[0] + P.y[i] * L.z[1] + P.z[i] * L.z[2]) });
  const placement = (id, depth) => {
    if (depth > 64) return null;
    const lp = ifcApi.GetLine(modelID, id);
    if (!lp || lp.type !== WebIFC.IFCLOCALPLACEMENT) return null;
    const L = axis2(ref(lp.RelativePlacement));
    if (!L) return null;
    if (!lp.PlacementRelTo) return L;
    const P = placement(ref(lp.PlacementRelTo), depth + 1);
    return P ? compose(P, L) : null;
  };
  return placement;
}
// The file's doors and how they open (the rules: §DOOR_OP in extractToDb). ONE reader: extractToDb and modeller/tools/harvest_library.js both call it. elements = [{guid, expressID, ifcClass}]; S = file length unit -> metres (null: not resolved);
// offset = the map offset taken off (metres). -> { rows: [{guid, op, source, x, y, z, o, w, h}] (axes as JSON text), count }
function readDoorOps(ifcApi, modelID, WebIFC, elements, placement, S, offset, log) {
  const ref = v => (v && typeof v === 'object' && 'value' in v) ? v.value : v;
  const num = v => (v && typeof v === 'object') ? Number(v.value) : Number(v);
  const doorOps = [], doorOpCount = { style: 0, type: 0, occurrence: 0, none: 0, noPlacement: 0 };
  // door -> type object (IfcRelDefinesByType; IFC2X3 and IFC4)
  const doorType = {};
  const dbt = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCRELDEFINESBYTYPE);
  for (let i = 0; i < dbt.size(); i++) {
    const rel = ifcApi.GetLine(modelID, dbt.get(i));
    if (!rel.RelatingType || !rel.RelatedObjects) continue;
    for (const o of rel.RelatedObjects) doorType[ref(o)] = ref(rel.RelatingType);
  }
  for (const el of elements) {
    if (el.ifcClass !== 'IfcDoor') continue;
    const d = ifcApi.GetLine(modelID, el.expressID);
    let op = null, source = null;
    const tid = doorType[el.expressID];
    if (tid != null) {
      const t = ifcApi.GetLine(modelID, tid);
      if (t && t.OperationType && ref(t.OperationType)) {
        if (t.type === WebIFC.IFCDOORSTYLE) { op = ref(t.OperationType); source = 'style'; }
        else if (t.type === WebIFC.IFCDOORTYPE) { op = ref(t.OperationType); source = 'type'; }
      }
    }
    if (!op && d.OperationType && ref(d.OperationType)) { op = ref(d.OperationType); source = 'occurrence'; }
    if (!op) { doorOpCount.none++; continue; }
    doorOpCount[source]++;
    const pl = d.ObjectPlacement ? placement(ref(d.ObjectPlacement), 0) : null;
    if (!pl) doorOpCount.noPlacement++;
    const v3 = a => a ? JSON.stringify(a) : null;
    const row = { guid: el.guid, op, source,
      x: pl ? v3(pl.x) : null, y: pl ? v3(pl.y) : null, z: pl ? v3(pl.z) : null,
      o: (pl && S != null) ? v3(pl.o.map((c, i) => c * S - offset[i])) : null,
      w: (d.OverallWidth != null && S != null) ? num(d.OverallWidth) * S : null,
      h: (d.OverallHeight != null && S != null) ? num(d.OverallHeight) * S : null };
    doorOps.push(row);
    log(`§DOOR_OP guid=${row.guid} op=${op} source=${source} x=${row.x} y=${row.y} origin=${row.o}`);
  }
  return { rows: doorOps, count: doorOpCount };
}

// §TYPE-DEF (bim-ootb prompts/SPEC_DESIGNER_PARITY.md §5a REFINED 2026-12-13): the model's TYPES, read from the file only. Every IfcRelDefinesByType ->
// one type per distinct RelatingType + each related object's type; every IfcMaterialLayerSet -> its layers (thickness x the file's length unit, null
// when that unit is unresolved). A type's layer set = the one its own IfcRelAssociatesMaterial names, else the ONE set all its occurrences' usages
// name, else none. Nothing inferred. ONE reader: extractToDb and modeller/tools/gen_type_patch.js (residents) both call it.
// -> { defs: [{ id, type_guid, type_class, occurrence_class, name, predefined_type, layer_set_name, layerFrom }], occ: Map(objectId -> typeId), setOf: Map(objectId -> layer set name),
//      layers: [{ layer_set_name, sequence, material_name, thickness_m, is_ventilated }], stats }
function readTypes(ifcApi, modelID, WebIFC, scale, log) {
  log = log || function () {};
  const ref = v => (v && typeof v === 'object' && 'value' in v) ? v.value : v;
  const clsOf = (id, l) => { try { l = l || ifcApi.GetLine(modelID, id); return (l && l.constructor && /^Ifc[A-Z]/.test(l.constructor.name)) ? l.constructor.name : properClassName(ifcApi.GetNameFromTypeCode(l.type) || ''); } catch (e) { return null; } };
  const typeOcc = new Map(), occ = new Map();   // typeId -> Set(object ids); object id -> typeId
  const rels = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCRELDEFINESBYTYPE);
  for (let i = 0; i < rels.size(); i++) {
    const r = ifcApi.GetLine(modelID, rels.get(i));
    if (!r || !r.RelatingType || !r.RelatedObjects) continue;
    const tid = ref(r.RelatingType);
    if (!typeOcc.has(tid)) typeOcc.set(tid, new Set());
    for (const o of r.RelatedObjects) { const oid = ref(o); typeOcc.get(tid).add(oid); occ.set(oid, tid); }
  }
  // layer sets: every IfcMaterialLayerSet in the file, keyed by its name (an unnamed set by '#<expressID>', an identifier, never merged into a namesake)
  const setName = new Map(), layers = [], seenName = new Set();
  let unnamed = 0, dupNames = 0;
  const sets = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCMATERIALLAYERSET);
  for (let i = 0; i < sets.size(); i++) {
    const sid = sets.get(i), s = ifcApi.GetLine(modelID, sid);
    let nm = s && s.LayerSetName && s.LayerSetName.value != null && String(s.LayerSetName.value) !== '' ? String(s.LayerSetName.value) : null;
    if (nm == null) { nm = '#' + sid; unnamed++; }
    setName.set(sid, nm);
    if (seenName.has(nm)) { dupNames++; continue; }   // the first set of a name keeps the key (PK layer_set_name, sequence); counted, logged
    seenName.add(nm);
    ((s && s.MaterialLayers) || []).forEach((lh, k) => {
      let L = null; try { L = ifcApi.GetLine(modelID, ref(lh)); } catch (e) {}
      if (!L) return;
      let mat = null; try { const m = L.Material ? ifcApi.GetLine(modelID, ref(L.Material)) : null; mat = m && m.Name ? m.Name.value : null; } catch (e) {}
      const th = L.LayerThickness != null ? Number(ref(L.LayerThickness)) : NaN;
      const v = ref(L.IsVentilated);
      layers.push({ layer_set_name: nm, sequence: k, material_name: mat, thickness_m: (isFinite(th) && scale != null) ? th * scale : null, is_ventilated: (v === true || v === 'T' || v === '.T.' || v === 'TRUE') ? 1 : 0 });
    });
  }
  // which set each type / occurrence names (IfcRelAssociatesMaterial: a layer set, or a usage -> its ForLayerSet)
  const setOfObj = new Map();
  const am = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCRELASSOCIATESMATERIAL);
  for (let i = 0; i < am.size(); i++) {
    try {
      const r = ifcApi.GetLine(modelID, am.get(i)); if (!r || !r.RelatingMaterial || !r.RelatedObjects) continue;
      let mid = ref(r.RelatingMaterial); const m = ifcApi.GetLine(modelID, mid);
      if (m && m.type === WebIFC.IFCMATERIALLAYERSETUSAGE && m.ForLayerSet) mid = ref(m.ForLayerSet);
      else if (!m || m.type !== WebIFC.IFCMATERIALLAYERSET) continue;
      if (!setName.has(mid)) continue;
      for (const o of r.RelatedObjects) setOfObj.set(ref(o), setName.get(mid));
    } catch (e) {}
  }
  const defs = [], byClass = {}, layerFrom = { type: 0, occurrences: 0, none: 0 };
  for (const [tid, objs] of typeOcc) {
    let t = null; try { t = ifcApi.GetLine(modelID, tid); } catch (e) {}
    if (!t || !t.GlobalId) continue;
    const oc = new Set(); objs.forEach(oid => { let c = null; try { c = properClassName(ifcApi.GetNameFromTypeCode(ifcApi.GetLineType(modelID, oid)) || ''); } catch (e) {} if (c) oc.add(c); });
    let lsn = setOfObj.get(tid) || null, from = lsn ? 'type' : 'none';
    if (!lsn) { const s = new Set(); let all = objs.size > 0; objs.forEach(oid => { const n = setOfObj.get(oid); if (n) s.add(n); else all = false; }); if (all && s.size === 1) { lsn = [...s][0]; from = 'occurrences'; } }
    layerFrom[from]++;
    const pdt = t.PredefinedType ? ref(t.PredefinedType) : null;
    const d = { id: tid, type_guid: t.GlobalId.value, type_class: clsOf(tid, t), occurrence_class: [...oc].sort().join(',') || null, name: t.Name && t.Name.value != null ? String(t.Name.value) : null,
      predefined_type: pdt != null ? String(pdt) : null, layer_set_name: lsn, layerFrom: from };
    defs.push(d); byClass[d.type_class] = (byClass[d.type_class] || 0) + 1;
  }
  const stats = { types: defs.length, byClass, typed: occ.size, layerSets: seenName.size, layers: layers.length, layerFrom, unnamedSets: unnamed, dupSetNames: dupNames };
  log(`§TYPE-DEF types=${stats.types} byClass=${JSON.stringify(byClass)} typed=${stats.typed} layerSets=${stats.layerSets} layers=${stats.layers} layerSetOf=${JSON.stringify(layerFrom)} unnamedSets=${unnamed} dupSetNames=${dupNames} scale=${scale}`);
  const setOf = new Map(); setOfObj.forEach((nm, oid) => { if (!typeOcc.has(oid)) setOf.set(oid, nm); });   // an OCCURRENCE's own layer set (its usage -> ForLayerSet)
  stats.occLayerSet = setOf.size;
  return { defs, occ, setOf, layers, stats };
}

const TYPE_DEF_DDL = 'CREATE TABLE IF NOT EXISTS element_type_def (type_guid TEXT PRIMARY KEY, type_class TEXT, occurrence_class TEXT, name TEXT, predefined_type TEXT, layer_set_name TEXT, source TEXT)';
const MATERIAL_LAYERS_DDL = 'CREATE TABLE IF NOT EXISTS material_layers (layer_set_name TEXT NOT NULL, sequence INTEGER NOT NULL, material_name TEXT, thickness_m REAL, is_ventilated INTEGER DEFAULT 0, PRIMARY KEY (layer_set_name, sequence))';

async function extractToDb(ctx) {
  const WebIFC = ctx.WebIFC, Buf = ctx.Buf, log = ctx.log || function () {}, progress = ctx.progress || function () {};
  const ifcPath = ctx.sourceName;
  // §ONE-FRAME (prompts/MODELLER_ONE_FRAME.md §2): the rebase rule + site facts are common/georef_frame.js, the module the Viewer import also calls. Passed in, or the global, or (node) required.
  const GF = ctx.GeorefFrame || (typeof GeorefFrame !== 'undefined' ? GeorefFrame : null) || (typeof require === 'function' ? (() => { try { return require('../../common/georef_frame.js'); } catch (e) { return null; } })() : null);
  // §DICT_SAVE (JASAD G2b B3b, bim-ootb #4293): the one save engine (common/dict_save.js), taken at CALL time: the Modeller page tags it at boot, the IFC-open worker imports it, node requires it.
  const DictSave = (typeof globalThis !== 'undefined' && globalThis.DictSave) || (typeof require === 'function' ? (() => { try { return require('../../common/dict_save.js'); } catch (e) { return null; } })() : null);
  if (!DictSave) throw new Error('ifc_extract_core: the save engine is not loaded (common/dict_save.js)');
  log(`§EXTRACT_START ifc=${ifcPath}`);
  const ifcData = ctx.ifcData, readerMade = RVT_READER_HEAD.test(new TextDecoder('latin1').decode(ifcData.subarray(0, 4096)));
  log(`§IFC_SIZE ${(ifcData.byteLength / 1024 / 1024).toFixed(1)}MB`);

  const ifcApi = ctx.ifcApi;   // initialised by the caller (Node: require('web-ifc'); browser: web-ifc-api-iife + wasm)
  log('§WASM_READY');

  const modelID = ifcApi.OpenModel(ifcData, {
    COORDINATE_TO_ORIGIN: false,
    USE_FAST_BOOLS: true,
    OPTIMIZE_PROFILES: true,
  });
  if (modelID < 0) { throw new Error('§PARSE_FAIL'); }
  log(`§PARSE_OK modelID=${modelID}`);

  // ── Project name ──
  const buildingName = ctx.buildingName;
  let projectName = buildingName;
  const projIds = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCPROJECT);
  if (projIds.size() > 0) {
    try {
      const proj = ifcApi.GetLine(modelID, projIds.get(0));
      if (proj.Name && proj.Name.value) projectName = proj.Name.value;
      // bim-ootb prompts/SPEC_SHEETS.md §4: the title block's model facts, handed to an optional caller hook (no table changes): IfcProject Name / LongName / Phase,
      // IfcOwnerHistory.OwningUser -> IfcPersonAndOrganization -> IfcPerson (given + family name) and IfcOrganization.Name. Empty strings are not stated (null).
      if (typeof ctx.projectInfo === 'function') {
        const sv = v => { const x = v && typeof v === 'object' && 'value' in v ? v.value : v; return typeof x === 'string' && x.trim() ? x.trim() : null; };
        const line = r => { const id = r && typeof r === 'object' && 'value' in r ? r.value : r; try { return typeof id === 'number' ? ifcApi.GetLine(modelID, id) : null; } catch (e) { return null; } };
        const oh = line(proj.OwnerHistory), pao = oh && line(oh.OwningUser), per = pao && line(pao.ThePerson), org = pao && line(pao.TheOrganization);
        const person = per ? [sv(per.GivenName), sv(per.FamilyName)].filter(Boolean).join(' ') || null : null;
        ctx.projectInfo({ name: sv(proj.Name), longName: sv(proj.LongName), phase: sv(proj.Phase), person, organization: org ? sv(org.Name) : null });
      }
    } catch(e) {}
  }

  // ── Storeys ──
  // §S18 (2026-08-17, prompts/4D_GANTT_TM_REFACTOR.md): storeyGuid/storeyElevation added alongside
  // the existing name map — both are plain IfcBuildingStorey attributes (GlobalId, Elevation),
  // EXTRACTED not inferred. Elevation was never read anywhere in this extractor before; without it
  // spatial_structure had no real per-storey height signal at all (only elements_meta.storey names).
  const storeyMap = {};
  const storeyGuid = {};
  const storeyElevation = {};
  const storeyElevationRaw = {};
  const storeyIds = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCBUILDINGSTOREY);
  for (let i = 0; i < storeyIds.size(); i++) {
    try {
      const s = ifcApi.GetLine(modelID, storeyIds.get(i));
      storeyMap[storeyIds.get(i)] = s.Name ? s.Name.value : 'Level ' + i;
      storeyGuid[storeyIds.get(i)] = s.GlobalId ? s.GlobalId.value : null;
      storeyElevation[storeyIds.get(i)] = (s.Elevation && s.Elevation.value != null) ? s.Elevation.value : null;
      storeyElevationRaw[storeyIds.get(i)] = storeyElevation[storeyIds.get(i)];   // §L1.6: unscaled copy (file units)
    } catch(e) {}
  }

  // ── Buildings ──
  // §S18: IfcBuilding rows, read the same way storeys are — GlobalId + Name off the plain IFC
  // entity. Used below to resolve each storey's REAL parent building via IfcRelAggregates (not a
  // guess, not "buildings[0]" — see §PATHS NOT TO TAKE #7 in the spec: no z-proximity inference).
  const buildingMap = {};
  const buildingIds = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCBUILDING);
  for (let i = 0; i < buildingIds.size(); i++) {
    try {
      const b = ifcApi.GetLine(modelID, buildingIds.get(i));
      buildingMap[buildingIds.get(i)] = {
        guid: b.GlobalId ? b.GlobalId.value : null,
        name: b.Name ? b.Name.value : null
      };
    } catch(e) {}
  }

  // T13.5: Pset_BuildingCommon.OccupancyType on the IfcBuilding -> project_metadata building_type (absent = not stated, no row)
  let buildingType = null;
  try {
    const ref = v => (v && typeof v === 'object' && 'value' in v) ? v.value : v;
    const dIds = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCRELDEFINESBYPROPERTIES);
    for (let i = 0; i < dIds.size() && !buildingType; i++) {
      const r = ifcApi.GetLine(modelID, dIds.get(i));
      if (!r.RelatingPropertyDefinition || !r.RelatedObjects || !r.RelatedObjects.some(h => (ref(h) in buildingMap))) continue;
      const ps = ifcApi.GetLine(modelID, ref(r.RelatingPropertyDefinition));
      if (!ps || ps.type !== WebIFC.IFCPROPERTYSET || !ps.Name || ps.Name.value !== 'Pset_BuildingCommon') continue;
      for (const ph of ps.HasProperties || []) {
        const p = ifcApi.GetLine(modelID, ref(ph));
        if (p && p.Name && p.Name.value === 'OccupancyType' && p.NominalValue && String(p.NominalValue.value).trim()) { buildingType = String(p.NominalValue.value).trim(); break; }
      }
    }
  } catch (e) { log(`§BUILDING_TYPE_FAIL ${e.message}`); }
  log(`§BUILDING_TYPE ${buildingType == null ? 'not stated' : buildingType}`);

  // ── element → storey: contained, in a room, part of an assembly, or an opening's host (common/ifc_storey_of.js, the one owner; W-IMPORT-STOREY) ──
  const SO = ctx.StoreyOf || (typeof IfcStoreyOf !== 'undefined' ? IfcStoreyOf : typeof require === 'function' ? require('../../common/ifc_storey_of.js') : null);
  if (!SO) throw new Error('common/ifc_storey_of.js is not loaded: no element can be given its storey');
  const storeyOf = SO.read(ifcApi, modelID, WebIFC);
  // §S18: each storey's REAL parent IfcBuilding, from the same IfcRelAggregates pairs
  const storeyParentBuildingGuid = {};
  for (const [parentId, relId] of storeyOf.aggregates) if (parentId in buildingMap && relId in storeyGuid) storeyParentBuildingGuid[relId] = buildingMap[parentId].guid;

  // ── Collect elements ──
  const PRODUCT_TYPES = [
    WebIFC.IFCWALL, WebIFC.IFCWALLSTANDARDCASE, WebIFC.IFCSLAB, WebIFC.IFCDOOR,
    WebIFC.IFCWINDOW, WebIFC.IFCROOF, WebIFC.IFCSTAIR, WebIFC.IFCSTAIRFLIGHT,
    WebIFC.IFCRAILING, WebIFC.IFCCOVERING, WebIFC.IFCCURTAINWALL, WebIFC.IFCPLATE,
    WebIFC.IFCFURNISHINGELEMENT, WebIFC.IFCBUILDINGELEMENTPROXY,
    WebIFC.IFCFURNITURE, WebIFC.IFCSYSTEMFURNITUREELEMENT,
    WebIFC.IFCBUILDINGELEMENTPART, WebIFC.IFCRAMP, WebIFC.IFCRAMPFLIGHT,
    WebIFC.IFCTRANSPORTELEMENT,
    WebIFC.IFCBEAM, WebIFC.IFCCOLUMN, WebIFC.IFCFOOTING, WebIFC.IFCMEMBER,
    WebIFC.IFCPILE, WebIFC.IFCREINFORCINGBAR, WebIFC.IFCREINFORCINGMESH,
    WebIFC.IFCTENDON, WebIFC.IFCTENDONANCHOR,
    WebIFC.IFCFLOWSEGMENT, WebIFC.IFCFLOWTERMINAL, WebIFC.IFCFLOWFITTING,
    WebIFC.IFCFLOWCONTROLLER, WebIFC.IFCFLOWMOVINGDEVICE, WebIFC.IFCFLOWSTORAGEDEVICE,
    WebIFC.IFCFLOWTREATMENTDEVICE, WebIFC.IFCENERGYCONVERSIONDEVICE,
    WebIFC.IFCPIPESEGMENT, WebIFC.IFCPIPEFITTING,
    WebIFC.IFCDUCTSEGMENT, WebIFC.IFCDUCTFITTING,
    WebIFC.IFCCABLESEGMENT, WebIFC.IFCCABLECARRIERSEGMENT, WebIFC.IFCCABLECARRIERFITTING,
    WebIFC.IFCLIGHTFIXTURE, WebIFC.IFCOUTLET, WebIFC.IFCJUNCTIONBOX,
    WebIFC.IFCSWITCHINGDEVICE, WebIFC.IFCELECTRICDISTRIBUTIONBOARD,
    WebIFC.IFCELECTRICAPPLIANCE, WebIFC.IFCCONTROLLER,
    WebIFC.IFCSANITARYTERMINAL, WebIFC.IFCUNITARYEQUIPMENT,
    WebIFC.IFCVALVE, WebIFC.IFCWASTETERMINAL, WebIFC.IFCSTACKTERMINAL,
    WebIFC.IFCAIRTERMINAL, WebIFC.IFCAIRTERMINALBOX,
    WebIFC.IFCCOIL, WebIFC.IFCFAN, WebIFC.IFCCOMPRESSOR, WebIFC.IFCCHILLER,
    WebIFC.IFCFIRESUPPRESSIONTERMINAL, WebIFC.IFCALARM,
    WebIFC.IFCDISTRIBUTIONFLOWELEMENT, WebIFC.IFCDISTRIBUTIONCONTROLELEMENT,
    WebIFC.IFCDISTRIBUTIONELEMENT,
    WebIFC.IFCGEOGRAPHICELEMENT,
    WebIFC.IFCSPACE,   // §SPACE-SCOPED (2026-07-10): DISC_MAP already carries IfcSpace:'ARC' (line 50) but
                        // this type was never queried — dead intent, not a working-then-broken path. Adding
                        // it here reuses the SAME per-element try/catch (line ~339-434), the SAME allVerts.length
                        // gate (skips transform row on no/empty representation, honest absence not a crash),
                        // and the SAME vertex-derived bbox fallback (lines ~406-416) every other class already
                        // gets — no new code path, no invented geometry. Verified: 0 regression across all 6
                        // buildings this script builds (SampleHouse/Duplex/HHS/Clinic/Garage/Hospital), a
                        // synthetic no-representation IfcSpace skips cleanly (meta row, no transform row, no
                        // crash) — see RESUME_DISC_WALKER_ENVELOPE_BOUND.md's 2026-07-10 entry for the full proof.
    WebIFC.IFCOPENINGELEMENT,  // §OPENINGS-BACKFILL (2026-08-02): CLASS_NAME_MAP['IFCOPENINGELEMENT'] (line 74)
                        // already existed but the type was never queried — dead intent, the EXACT §SPACE-SCOPED
                        // pattern above. Missing openings are why voidMode/pierce were inert outside LTU
                        // (fleet DBs had 0 IfcOpeningElement rows vs LTU's 3,368). Reuses the SAME per-element
                        // try/catch, the SAME allVerts.length no-representation skip, and the SAME bbox fallback
                        // as every other class — no new code path. Viewer render queries already EXCLUDE
                        // IfcOpeningElement (city.js:739, streaming.js:80) so backfilled rows never render as
                        // solids. See RESUME_FLEET_OPENINGS_BACKFILL.md §0 for the full evidence chain.
  ].filter(t => t !== undefined);

  const elements = [];
  const elementIds = new Set();
  for (const typeId of PRODUCT_TYPES) {
    const ids = ifcApi.GetLineIDsWithType(modelID, typeId);
    for (let i = 0; i < ids.size(); i++) {
      const id = ids.get(i);
      if (elementIds.has(id)) continue;
      elementIds.add(id);
      try {
        const el = ifcApi.GetLine(modelID, id);
        const typeName = ifcApi.GetNameFromTypeCode(typeId) || 'IFCBUILDINGELEMENT';
        const ifcClass = properClassName(typeName);
        elements.push({
          expressID: id,
          guid: el.GlobalId ? el.GlobalId.value : 'GUID_' + id,
          ifcClass,
          // §SPACE-SCOPED blind-spot-2 (2026-07-10): IfcSpace's `Name` is the terse room CODE
          // (e.g. '1AC1'); the human-readable name (e.g. 'CENTRAL WAITING') is `LongName` — verified
          // directly against Clinic_Architectural_IFC2x3.ifc. Prefer LongName for IfcSpace only,
          // falling back to Name if LongName is empty. Every other class keeps reading Name unchanged.
          name: (ifcClass === 'IfcSpace' && el.LongName && el.LongName.value)
            ? el.LongName.value
            : (el.Name ? el.Name.value : ifcClass + '_' + id),
          storey: storeyMap[storeyOf.of(id).storey] || 'Unknown',
          discipline: ctx.discOverride || classifyDisc(ifcClass, el.Name ? el.Name.value : '', readerMade),  // §FLOWTERM-REFINE
          material: '',
          _bboxX: null, _bboxY: null, _bboxZ: null,
          // §IMPORT_SPACES part 2 (prompts/IMPORT_KEEPS_IFCSPACE.md): what `name` above merges, kept apart for the room record.
          // §L66 (prompts/DXF2BIM_MODELLER_LANE.md): the occurrence's own PredefinedType when it states one (not NOTDEFINED / USERDEFINED) -> element_predefined_type, an extracted fact.
          // §RVT-ROUNDTRIP-B B6.1 (bim-compiler prompts/MODELLER_MASTER.md): the occurrence's Tag (a Revit export / the .rvt reader put the ElementId there) -> element_source_id
          _tag: (el.Tag && el.Tag.value != null && String(el.Tag.value) !== '') ? String(el.Tag.value) : null,
          _pdt: (el.PredefinedType && el.PredefinedType.value && !/^(NOTDEFINED|USERDEFINED)$/.test(String(el.PredefinedType.value))) ? String(el.PredefinedType.value) : null,
          _room: ifcClass === 'IfcSpace' ? { name: el.Name ? el.Name.value : null, longName: el.LongName ? el.LongName.value : null, objectType: el.ObjectType ? el.ObjectType.value : null, predefinedType: el.PredefinedType ? el.PredefinedType.value : null } : null,
        });
      } catch(e) {}
    }
  }
  log(`§ELEMENTS count=${elements.length} storeys=${Object.keys(storeyMap).length}`);
  log(SO.line('open', ctx.sourceName || buildingName, elements.map(e => storeyOf.of(e.expressID).route)));

  // ── Resolve real material colors from IFC (override white defaults) ──
  // Chain: IfcRelAssociatesMaterial → IfcMaterial(LayerSet|ConstituentSet) →
  //        IfcMaterialDefinitionRepresentation → IfcStyledItem → IfcSurfaceStyle →
  //        IfcSurfaceStyleRendering → SurfaceColour
  const elementMaterialColor = {}; // expressID → "r,g,b,a"
  try {
    const relMatIds = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCRELASSOCIATESMATERIAL);
    for (let i = 0; i < relMatIds.size(); i++) {
      try {
        const rel = ifcApi.GetLine(modelID, relMatIds.get(i));
        if (!rel.RelatedObjects || !rel.RelatingMaterial) continue;
        const matRef = rel.RelatingMaterial.value;
        const color = resolveMaterialColor(ifcApi, modelID, matRef);
        if (!color) continue;
        for (let j = 0; j < rel.RelatedObjects.length; j++) {
          elementMaterialColor[rel.RelatedObjects[j].value] = color;
        }
      } catch(e) {}
    }
  } catch(e) {}
  log(`§MATERIALS resolved=${Object.keys(elementMaterialColor).length} elements with IFC material color`);

  // ── §L26 (bim-ootb DXF2BIM lane): the metadata the DXF2BIM product writes per mesh. Gated on the file carrying the evidence set `Dxf2Bim_Evidence` (renamed 2026-10-19 from `Pset_Dxf2Bim`: the `Pset_` prefix is reserved for buildingSMART-defined sets; the old name is still read so existing IFCs extract unchanged), so every other IFC extracts exactly as before.
  const DXF2BIM_PSETS = ['Dxf2Bim_Evidence', 'Pset_Dxf2Bim'];
  const dxf2bimRows = [], elementMaterialName = {};   // dxf2bimRows: { expressID, name, value }
  try {
    const dIds0 = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCRELDEFINESBYPROPERTIES);
    for (let i = 0; i < dIds0.size(); i++) {
      try {
        const r = ifcApi.GetLine(modelID, dIds0.get(i));
        if (!r.RelatingPropertyDefinition || !r.RelatedObjects) continue;
        const ps = ifcApi.GetLine(modelID, r.RelatingPropertyDefinition.value);
        if (!ps || !ps.Name || DXF2BIM_PSETS.indexOf(ps.Name.value) < 0) continue;
        const props = [];
        for (const ph of ps.HasProperties || []) { const p = ifcApi.GetLine(modelID, ph.value); if (p && p.Name && p.NominalValue) props.push([p.Name.value, String(p.NominalValue.value)]); }
        for (const oh of r.RelatedObjects) for (const [n, v] of props) dxf2bimRows.push({ expressID: oh.value, name: n, value: v });
      } catch (e) {}
    }
    if (dxf2bimRows.length) {
      const relMatIds2 = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCRELASSOCIATESMATERIAL);
      for (let i = 0; i < relMatIds2.size(); i++) {
        try {
          const rel = ifcApi.GetLine(modelID, relMatIds2.get(i));
          if (!rel.RelatedObjects || !rel.RelatingMaterial) continue;
          const mat = ifcApi.GetLine(modelID, rel.RelatingMaterial.value), nm = mat && mat.Name ? mat.Name.value : null;
          if (nm) for (const oh of rel.RelatedObjects) elementMaterialName[oh.value] = nm;
        } catch (e) {}
      }
    }
  } catch (e) {}
  log(`§DXF2BIM_PSET rows=${dxf2bimRows.length} materialNames=${Object.keys(elementMaterialName).length}`);

  // ── Tessellate geometry (same logic as import_worker.js) ──
  const geometries = []; // { guid, geomHash, vertices: Buffer, indices: Buffer }
  const transforms = []; // { guid, cx, cy, cz, rx, ry, rz, bx, by, bz }
  const worldBbox = [];
  const geomEmpty = {};  // §L1.6: ifcClass -> elements web-ifc tessellated to no triangles (no transform/bbox/mesh row)  // §L1.6 P0: { guid, b: [minX,maxX,minY,maxY,minZ,maxZ] } (world, metres after autoScale)
  let matCount = 0;

  for (let ei = 0; ei < elements.length; ei++) {
    const el = elements[ei];
    try {
      const flatMesh = ifcApi.GetFlatMesh(modelID, el.expressID);
      const allVerts = [], allIdx = [];
      let vertOffset = 0, bestColor = null;
      const geoCount = flatMesh.geometries.size();

      for (let gi = 0; gi < geoCount; gi++) {
        const geo = flatMesh.geometries.get(gi);
        const meshData = ifcApi.GetGeometry(modelID, geo.geometryExpressID);
        const vSize = meshData.GetVertexDataSize();
        const iSize = meshData.GetIndexDataSize();
        if (vSize === 0 || iSize === 0) continue;
        const verts = ifcApi.GetVertexArray(meshData.GetVertexData(), vSize);
        const idx = ifcApi.GetIndexArray(meshData.GetIndexData(), iSize);

        // Detect IfcBoundingBox (8 verts, 36 indices) — extract dims, skip from body
        if (verts.length / 6 === 8 && idx.length === 36) {
          const bxs = [], bys = [], bzs = [];
          for (let bvi = 0; bvi < 8; bvi++) {
            bxs.push(verts[bvi * 6]); bys.push(verts[bvi * 6 + 1]); bzs.push(verts[bvi * 6 + 2]);
          }
          el._bboxX = Math.max(...bxs) - Math.min(...bxs);
          el._bboxY = Math.max(...bys) - Math.min(...bys);
          el._bboxZ = Math.max(...bzs) - Math.min(...bzs);
          if (geoCount > 1) continue; // skip box, keep body
        }

        // Apply 4x4 transform, Y-up → Z-up
        const m = geo.flatTransformation;
        const vc = verts.length / 6;
        for (let vi = 0; vi < vc; vi++) {
          const lx = verts[vi*6], ly = verts[vi*6+1], lz = verts[vi*6+2];
          const wx = m[0]*lx + m[4]*ly + m[8]*lz + m[12];
          const wy = m[1]*lx + m[5]*ly + m[9]*lz + m[13];
          const wz = m[2]*lx + m[6]*ly + m[10]*lz + m[14];
          allVerts.push(wx, -wz, wy);
        }
        for (let ii = 0; ii < idx.length; ii++) allIdx.push(idx[ii] + vertOffset);
        vertOffset += vc;
        if (!bestColor && geo.color && geo.color.x !== undefined) bestColor = geo.color;
      }

      if (allVerts.length < 9) geomEmpty[el.ifcClass] = (geomEmpty[el.ifcClass] || 0) + 1;   // §L1.6: counted, not hidden
      if (allVerts.length >= 9) {
        const vertCount = allVerts.length / 3;
        let sumX = 0, sumY = 0, sumZ = 0;
        for (let vi = 0; vi < vertCount; vi++) {
          sumX += allVerts[vi*3]; sumY += allVerts[vi*3+1]; sumZ += allVerts[vi*3+2];
        }
        const cx = sumX / vertCount, cy = sumY / vertCount, cz = sumZ / vertCount;

        // Re-center at origin
        const positions = new Float32Array(allVerts.length);
        for (let vi = 0; vi < vertCount; vi++) {
          positions[vi*3]   = allVerts[vi*3]   - cx;
          positions[vi*3+1] = allVerts[vi*3+1] - cy;
          positions[vi*3+2] = allVerts[vi*3+2] - cz;
        }

        // FNV-1a content hash (same as browser)
        const idxBuf = Buf.from(new Int32Array(allIdx).buffer);
        const hashSrc = Buf.concat([Buf.from(positions.buffer), idxBuf]);
        const geomHash = fnvHash(hashSrc);

        // §OPENINGS-GHOST (2026-08-03 user directive, RESUME_FLEET_OPENINGS_BACKFILL.md §5): openings
        // are GHOSTS — elements_meta + element_transforms ONLY. No element_instances row, no geometry
        // hash, no blob: opening GUIDs in element_instances corrupted the mesh-library pipeline in the
        // S185 Duplex investigation (prompts/done/S185_duplex_investigation.md). The tessellation above
        // still runs so centroid/bbox (the transform row) stay measured, not invented; skipping the
        // push keeps instances AND component_geometries opening-free (both are written from this list
        // alone), while a non-opening element sharing the same hash still writes its own blob.
        if (el.ifcClass !== 'IfcOpeningElement') {
          geometries.push({ guid: el.guid, geomHash, vertices: Buf.from(positions.buffer), indices: idxBuf });
        }

        // Bbox fallback: compute from vertices if no IFC bbox
        if (!el._bboxX) {
          let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,minZ=Infinity,maxZ=-Infinity;
          for (let vi = 0; vi < vertCount; vi++) {
            const x=positions[vi*3],y=positions[vi*3+1],z=positions[vi*3+2];
            if(x<minX)minX=x;if(x>maxX)maxX=x;
            if(y<minY)minY=y;if(y>maxY)maxY=y;
            if(z<minZ)minZ=z;if(z>maxZ)maxZ=z;
          }
          el._bboxX = maxX-minX; el._bboxY = maxY-minY; el._bboxZ = maxZ-minZ;
        }

        transforms.push({ guid: el.guid, cx, cy, cz, rx:0, ry:0, rz:0,
          bx: el._bboxX, by: el._bboxY, bz: el._bboxZ });

        // §WORLD_BBOX (bim-ootb DXF2BIM lane §L1.6 P0): world AABB of the same world vertices (before re-centring)
        let wx0=Infinity,wx1=-Infinity,wy0=Infinity,wy1=-Infinity,wz0=Infinity,wz1=-Infinity;
        for (let vi = 0; vi < vertCount; vi++) {
          const x=allVerts[vi*3],y=allVerts[vi*3+1],z=allVerts[vi*3+2];
          if(x<wx0)wx0=x;if(x>wx1)wx1=x;if(y<wy0)wy0=y;if(y>wy1)wy1=y;if(z<wz0)wz0=z;if(z>wz1)wz1=z;
        }
        worldBbox.push({ guid: el.guid, b: [wx0, wx1, wy0, wy1, wz0, wz1] });

        // Material: prefer IFC-resolved color, fall back to geometry color
        if (elementMaterialColor[el.expressID]) {
          el.material = elementMaterialColor[el.expressID];
          matCount++;
        } else if (bestColor) {
          let r = bestColor.x, g = bestColor.y, b = bestColor.z;
          if (r > 0.95 && g > 0.95 && b > 0.95) { r = 0.92; g = 0.90; b = 0.85; }
          el.material = `${r.toFixed(3)},${g.toFixed(3)},${b.toFixed(3)},${bestColor.w.toFixed(3)}`;
          matCount++;
        }
      }
    } catch(e) {
      // skip
    }
    if ((ei+1) % 50 === 0 || ei + 1 === elements.length) progress(`tessellating ${ei+1}/${elements.length}`);   // every 50 (was 1000: a model under 1000 elements said nothing); a caller that shows it limits its own rate
  }
  log(`\n§GEOM_EMPTY ${JSON.stringify(geomEmpty)}`);
  log(`§GEOM_DONE elements=${elements.length} geometries=${geometries.length} uniqueHashes=${new Set(geometries.map(g=>g.geomHash)).size} materials=${matCount}`);

  // ── Auto-scale heuristic (mm → m if coords > 500) ──
  let autoScale = 1.0;
  if (transforms.length > 0) {
    // Auto-scale heuristic: if element SPREAD > 500m, assume mm → /1000
    // (Don't use absolute coords — buildings can be at large grid offsets in metres)
    // The bulk of the elements decides, not the farthest one (§RVT-FILE-SERVICES, W-FILE-SERVICES FS7): one smoke detector left 750 m up in a real model of 1,581 parts shrank the whole
    // building a thousandfold. The outermost 1 % on each side has no say; under 100 elements every one counts, as before.
    const spreadOf = k => { const v = transforms.map(t => t[k]).sort((a, b) => a - b), cut = Math.floor(v.length / 100); return [v[v.length - 1 - cut] - v[cut], v[v.length - 1] - v[0]]; };
    const axes = ['cx', 'cy', 'cz'].map(spreadOf), spread = Math.max(...axes.map(a => a[0])), whole = Math.max(...axes.map(a => a[1]));
    if (whole > 500 && spread <= 500) log(`§UNITS stray elements: the whole spreads ${whole.toFixed(1)}, all but the outermost 1 % ${spread.toFixed(1)}: read as metres, as the bulk says`);
    if (spread > 500) {
      autoScale = 0.001;
      for (const t of transforms) {
        t.cx *= 0.001; t.cy *= 0.001; t.cz *= 0.001;
        if (t.bx) { t.bx *= 0.001; t.by *= 0.001; t.bz *= 0.001; }
      }
      for (const g of geometries) {
        const vBuf = new Float32Array(g.vertices.buffer, g.vertices.byteOffset, g.vertices.byteLength / 4);
        for (let i = 0; i < vBuf.length; i++) vBuf[i] *= 0.001;
      }
      for (const w of worldBbox) w.b = w.b.map(v => v * 0.001);
    }
  }
  log(`§UNITS autoScale=${autoScale}`);
  // §S18: IfcBuildingStorey.Elevation is read straight off the IFC attribute (no conversion applied
  // at read time), so it is in whatever length unit that FILE declared — same raw-units situation
  // element_transforms was in before the autoScale heuristic above. Measured need: Clinic's federated
  // discipline files mix units (Structural's file reads Elevation in mm — 4570/9250/-1000 — while
  // Architectural/Electrical/HVAC read the same physical floors in m — 4.57/9.25/-1). Applying the
  // SAME per-file autoScale factor already derived from this file's own element spread keeps Elevation
  // comparable across files without a second, separately-tuned heuristic.
  if (autoScale !== 1.0) {
    for (const sid in storeyElevation) {
      if (storeyElevation[sid] != null) storeyElevation[sid] *= autoScale;
    }
  }

  // ── §ONE-FRAME: the local frame. A georeferenced file (an axis whose centres sit > 10 km out) lands at a local origin plus a recorded whole-metre offset, exactly as the Viewer
  // import does (same module, same rule, same federation pin). Every world-coordinate column below is written already shifted: centres, world boxes, door origins, space boxes
  // (from the world boxes), grid ends, storey elevations (z). Element-local geometry blobs are centred on the element and do not move.
  let georefOffset = [0, 0, 0], georefPin = null;
  if (!GF) log('§GEOREF unavailable route=open (georef_frame.js not loaded): NO rebase, NO site facts, INCONCLUSIVE');
  else if (transforms.length > 0) {
    const classByGuid = {}; for (const el of elements) classByGuid[el.guid] = el.ifcClass;
    const pinRows = GF.pinInput(transforms, classByGuid);   // §2a: the SAME rows the import ranges over (common/georef_frame.js owns the set)
    log(`§GEOREF_PIN_INPUT route=open rows=${pinRows.length} of ${transforms.length} (dropped ${transforms.length - pinRows.length}: not built elements)`);
    const rg = pinRows.length ? GF.range(pinRows) : null;   // no built element => no pin (the import, whose list holds none of the excluded classes, has no transforms then and does not rebase)
    georefPin = rg ? GF.pin(rg.min, rg.max, ctx.forceGeorefOffset) : GF.pin([0, 0, 0], [0, 0, 0], null);
    georefOffset = georefPin.offset;
    GF.logLines('open', ctx.sourceName, georefPin).forEach(log);
    if (GF.isShifted(georefOffset)) {
      GF.rebase(transforms, georefOffset);
      for (const w of worldBbox) { w.b[0] -= georefOffset[0]; w.b[1] -= georefOffset[0]; w.b[2] -= georefOffset[1]; w.b[3] -= georefOffset[1]; w.b[4] -= georefOffset[2]; w.b[5] -= georefOffset[2]; }
      for (const sid in storeyElevation) { if (storeyElevation[sid] != null) storeyElevation[sid] -= georefOffset[2]; }
      log(`§GEOREF_APPLIED route=open offset=(${georefOffset.join(',')}) centres=${transforms.length} worldBoxes=${worldBbox.length}`);
    }
  }
  let georef = null;   // the site facts the file states (read in the door/grid block, where the file's length unit is known)

  // ── 4D extraction (if present) ──
  const schedules = [], tasks = [], taskSequences = [], taskElements = [];
  try {
    const schedIds = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCWORKSCHEDULE);
    for (let i = 0; i < schedIds.size(); i++) {
      const s = ifcApi.GetLine(modelID, schedIds.get(i));
      schedules.push({
        id: s.GlobalId ? s.GlobalId.value : 'SCHED_' + i,
        name: s.Name ? s.Name.value : 'Schedule ' + i,
        status: s.Status ? s.Status.value : null,
        created: s.CreationDate ? s.CreationDate.value : null,
      });
    }
  } catch(e) {}

  try {
    const taskIds = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCTASK);
    for (let i = 0; i < taskIds.size(); i++) {
      try {
        const t = ifcApi.GetLine(modelID, taskIds.get(i));
        const taskTime = t.TaskTime ? ifcApi.GetLine(modelID, t.TaskTime.value) : null;
        tasks.push({
          id: t.GlobalId ? t.GlobalId.value : 'TASK_' + i,
          name: t.Name ? t.Name.value : 'Task ' + i,
          start: taskTime && taskTime.ScheduleStart ? taskTime.ScheduleStart.value : null,
          finish: taskTime && taskTime.ScheduleFinish ? taskTime.ScheduleFinish.value : null,
          duration: taskTime && taskTime.ScheduleDuration ? parseFloat(taskTime.ScheduleDuration.value) || null : null,
          status: t.Status ? t.Status.value : null,
        });
      } catch(e) {}
    }
  } catch(e) {}

  try {
    const seqIds = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCRELSEQUENCE);
    for (let i = 0; i < seqIds.size(); i++) {
      try {
        const s = ifcApi.GetLine(modelID, seqIds.get(i));
        const pred = s.RelatingProcess ? ifcApi.GetLine(modelID, s.RelatingProcess.value) : null;
        const succ = s.RelatedProcess ? ifcApi.GetLine(modelID, s.RelatedProcess.value) : null;
        if (pred && succ) {
          taskSequences.push({
            predId: pred.GlobalId ? pred.GlobalId.value : null,
            succId: succ.GlobalId ? succ.GlobalId.value : null,
            type: s.SequenceType ? s.SequenceType.value : 'FINISH_START',
            lag: s.TimeLag ? parseFloat(s.TimeLag.value) || 0 : 0,
          });
        }
      } catch(e) {}
    }
  } catch(e) {}

  try {
    const assignIds = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCRELASSIGNSTOPROCESS);
    for (let i = 0; i < assignIds.size(); i++) {
      try {
        const a = ifcApi.GetLine(modelID, assignIds.get(i));
        const process = a.RelatingProcess ? ifcApi.GetLine(modelID, a.RelatingProcess.value) : null;
        if (process && process.GlobalId && a.RelatedObjects) {
          const taskId = process.GlobalId.value;
          for (let j = 0; j < a.RelatedObjects.length; j++) {
            try {
              const obj = ifcApi.GetLine(modelID, a.RelatedObjects[j].value);
              if (obj.GlobalId) taskElements.push({ taskId, guid: obj.GlobalId.value });
            } catch(e) {}
          }
        }
      } catch(e) {}
    }
  } catch(e) {}

  if (schedules.length || tasks.length) {
    log(`§4D_FOUND schedules=${schedules.length} tasks=${tasks.length} sequences=${taskSequences.length} taskElements=${taskElements.length}`);
  } else {
    log(`§4D_NONE no scheduling data in this IFC`);
  }

  // ── §DOOR_OP (2026-10-16, bim-ootb prompts/DXF2BIM_MODELLER_LANE.md §L1.2 D1): door handing ──
  // EXTRACTED, not inferred: OperationType from the door's type object (IFC2X3 IfcDoorStyle /
  // IFC4 IfcDoorType, via IfcRelDefinesByType) or, only when no type value exists, the IFC4
  // occurrence IfcDoor.OperationType (IFC4 IfcDoor: "OperationType shall only be used if no type
  // object IfcDoorType is assigned"). Axes/origin = the door's ObjectPlacement chain resolved to
  // world (IFC Z-up = DB frame). Origin in metres via IfcProject.UnitsInContext. New table only.
  const doorOps = [];
  const storeyElevRows = [];   // §L1.6: { guid, name, attr, z } metres
  let curveRes = null;   // §IFC-CURVES (prompts/RVT_LANE_LOG.md §RVT-SITE-LINES-MODELLER): a site drawing's lines, read by common/ifc_curve_read.js
  let gridRes = null;   // §IFC-GRID (prompts/DISC_WALK_DRAWN_MAINS.md §4.2a): the file's stated grid, read by common/ifc_grid_read.js
  let typeScale = null;   // §TYPE-DEF: the storeys' length rule (uScale below), for layer thicknesses
  try {
    const ref = v => (v && typeof v === 'object' && 'value' in v) ? v.value : v;
    const lengthScale = fileLengthScale(ifcApi, modelID, WebIFC);   // §TYPE-DEF: moved verbatim into one function (gen_type_patch.js reads the same rule)
    if (GF) georef = GF.readSite(ifcApi, modelID, WebIFC, lengthScale, log);   // §ONE-FRAME: IfcSite lat/long, TrueNorth, IfcMapConversion — read, never invented
    const placement = placementReader(ifcApi, modelID, WebIFC), DO = readDoorOps(ifcApi, modelID, WebIFC, elements, placement, lengthScale, georefOffset, log), doorOpCount = DO.count;
    doorOps.push(...DO.rows);
    // §STOREY_ELEVATION (§L1.6 R1'): each storey's ObjectPlacement origin z resolved to world (the frame the geometry is
    // in), and its Elevation attribute, both in metres (file length unit; never assumed: null when the unit is unresolved)
    // §9 item 4 (DISC_WALK_DRAWN_INTEGRATION.md): the geometry frame is metres. A file that declares metres but whose coordinates the span heuristic had to divide by 1000 (autoScale != 1) is a millimetre file with an undeclared unit:
    // its storeys take the same factor as its geometry, so storey_elevation never holds raw millimetres. A declared unit (lengthScale != 1) is used as stated.
    const uScale = (lengthScale === 1 && autoScale !== 1) ? autoScale : lengthScale;
    typeScale = uScale;
    if (uScale !== lengthScale) log(`§STOREY_ELEVATION_UNITS declared=${lengthScale} geometryAutoScale=${autoScale} used=${uScale} (undeclared millimetre file)`);
    for (const sid in storeyGuid) {
      if (!storeyGuid[sid]) continue;
      const st = ifcApi.GetLine(modelID, Number(sid));
      const pl = st && st.ObjectPlacement ? placement(ref(st.ObjectPlacement), 0) : null;
      const raw = storeyElevationRaw[sid];
      storeyElevRows.push({ guid: storeyGuid[sid], name: storeyMap[sid],
        attr: (raw != null && uScale != null) ? raw * uScale - georefOffset[2] : null,
        z: (pl && uScale != null) ? pl.o[2] * uScale - georefOffset[2] : null });
    }
    // §IFC-GRID: the grid axes in THIS route's element_transforms frame (metres, the map offset kept, times the same span factor the centres got)
    const GR = ctx.GridRead || (typeof IfcGridRead !== 'undefined' ? IfcGridRead : null);
    if (GR) gridRes = GR.read(ifcApi, modelID, WebIFC, { lengthScale, scaleOut: autoScale, offset: [georefOffset[0], georefOffset[1]], storeyName: sid => storeyMap[sid] });
    else log('§IFC-GRID unavailable route=open (reader not loaded)');
    // §IFC-CURVES: the same frame as the element_transforms centres (all three axes), like the grid above; a fault in the lines never stops the open
    const CR = ctx.CurveRead || (typeof IfcCurveRead !== 'undefined' ? IfcCurveRead : null);
    if (CR) { try { curveRes = CR.read(ifcApi, modelID, WebIFC, { lengthScale: lengthScale == null ? null : lengthScale * autoScale, offset: georefOffset }); log(CR.line('open', curveRes)); } catch (eC) { log(`§IFC-CURVES FAIL ${eC.message}`); } }
    log(`§DOOR_OPERATION rows=${doorOps.length} style=${doorOpCount.style} type=${doorOpCount.type} occurrence=${doorOpCount.occurrence} none=${doorOpCount.none} noPlacement=${doorOpCount.noPlacement} lengthScale=${lengthScale}`);
    // §EXPORT-SHAPE (bim-ootb prompts/MODELLER_EXPORT_ROUNDTRIP.md "C10 BUILD SPEC"): the Modeller's open route (ifc_open_db.js) passes ctx.onModel to keep each element's SOURCE Body for export.
    // It is handed this block's own placement() and length rule (the storeys' uScale) + the frame offset, so nothing is re-derived. No other caller passes it: their DBs are unchanged.
    if (ctx.onModel) { try { ctx.onModel({ api: ifcApi, modelID, WebIFC, elements, placement, uScale: (lengthScale === 1 && autoScale !== 1) ? autoScale : lengthScale, georefOffset, log }); } catch (eS) { log(`§SRC-SHAPE FAIL ${eS.message}`); } }
  } catch (e) {
    log(`§DOOR_OP_FAIL ${e.message}`);
  }

  // ── §REL_FILLS_HOST + §PSET_COMMON (bim-ootb DXF2BIM lane §L1.6 P0): authored relations, copied, nothing derived ──
  // §L5.6 S5: element type name of every door/window, for the door schedule + tags in the markings: the IfcRelDefinesByType type's Name
  // (IFC2X3 style or IFC4 type), else the occurrence's ObjectType attribute. Stated by the model, never inferred. Additive table `element_type`.
  const typeRows = [];
  // §TYPE-DEF (SPEC_DESIGNER_PARITY §5a): the same relation, read ONCE by readTypes, now for every typed occurrence; doors / windows keep the
  // type-name-else-ObjectType rule; another class gets a row only when typed. type_guid = the type's own GlobalId (element_type_def).
  let types = null;
  try {
    types = readTypes(ifcApi, modelID, WebIFC, typeScale, log);
    const defOf = new Map(types.defs.map(d => [d.id, d]));
    for (const el of elements) {
      const dw = el.ifcClass === 'IfcDoor' || el.ifcClass === 'IfcWindow', tid = types.occ.get(el.expressID), d = tid != null ? defOf.get(tid) : null, ls = types.setOf.get(el.expressID) || null;
      if (!dw && !d && !ls) continue;
      let name = null, source = null;
      if (d && d.name) { name = d.name; source = 'type'; }
      if (!name && dw) { const o = ifcApi.GetLine(modelID, el.expressID); if (o && o.ObjectType && o.ObjectType.value) { name = o.ObjectType.value; source = 'occurrence'; } }
      if (!name && !d && !ls) continue;
      typeRows.push({ guid: el.guid, name, source: source || (d ? 'type' : 'layer_set'), type_guid: d ? d.type_guid : null, layer_set_name: ls });
    }
  } catch (e) { log(`§ELEMENT_TYPE_FAIL ${e.message}`); }
  log(`§ELEMENT_TYPE rows=${typeRows.length} typed=${typeRows.filter(r => r.type_guid).length} layerSet=${typeRows.filter(r => r.layer_set_name).length}`);
  const partRows = [];   // §L1.14 { parent, child, parentClass, childClass }: the decomposition (IfcRelAggregates) of every IfcCurtainWall: its panels (IfcPlate), mullions (IfcMember), doors
  const aggRows = [];    // P-X2 { parent, child, parentClass }: element-level IfcRelAggregates (both ends extracted elements)
  const relFills = [];   // { opening, host, filling, hostClass, fillingClass }
  const psetRows = [];   // { guid, pset, name, value, source }
  const nativeRows = [];   // §12b element_pset_native
  {
    const ref = v => (v && typeof v === 'object' && 'value' in v) ? v.value : v;
    const info = {};     // expressID -> { guid, cls }
    const infoOf = id => {
      if (id == null) return null;
      if (!(id in info)) {
        try {
          const l = ifcApi.GetLine(modelID, id);
          info[id] = { guid: l && l.GlobalId ? l.GlobalId.value : null,   // entity name as the schema spells it (web-ifc class name), else upper-case fallback
            cls: (l && l.constructor && /^Ifc[A-Z]/.test(l.constructor.name)) ? l.constructor.name : properClassName(ifcApi.GetNameFromTypeCode(l.type) || '') };
        } catch (e) { info[id] = null; }
      }
      return info[id];
    };
    try {
      const hostOf = new Map(), fillOf = new Map();   // opening expressID -> host / filling expressID
      const vIds = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCRELVOIDSELEMENT);
      for (let i = 0; i < vIds.size(); i++) {
        const r = ifcApi.GetLine(modelID, vIds.get(i));
        if (r.RelatedOpeningElement && r.RelatingBuildingElement) hostOf.set(ref(r.RelatedOpeningElement), ref(r.RelatingBuildingElement));
      }
      const fIds = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCRELFILLSELEMENT);
      for (let i = 0; i < fIds.size(); i++) {
        const r = ifcApi.GetLine(modelID, fIds.get(i));
        if (r.RelatingOpeningElement && r.RelatedBuildingElement) fillOf.set(ref(r.RelatingOpeningElement), ref(r.RelatedBuildingElement));
      }
      for (const [op, host] of hostOf) {
        const o = infoOf(op), h = infoOf(host), f = fillOf.has(op) ? infoOf(fillOf.get(op)) : null;
        if (!o || !o.guid || !h || !h.guid) continue;
        relFills.push({ opening: o.guid, host: h.guid, filling: f ? f.guid : null, hostClass: h.cls, fillingClass: f ? f.cls : null });
      }
    } catch (e) { log(`§REL_FILLS_HOST_FAIL ${e.message}`); }
    try {   // ONE IfcRelAggregates pass. §L1.14: a curtain wall carries no geometry of its own; its parts do (additive table element_parts, parent class IfcCurtainWall only).
            // P-X2: every aggregate whose parent AND child are both extracted elements -> rel_aggregates, verbatim (no class list, no geometry filter).
      const elGuid = new Set(elements.map(e => e.guid));
      const aIds = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCRELAGGREGATES);
      for (let i = 0; i < aIds.size(); i++) {
        const r = ifcApi.GetLine(modelID, aIds.get(i));
        if (!r.RelatingObject || !r.RelatedObjects) continue;
        const p = infoOf(ref(r.RelatingObject));
        if (!p || !p.guid) continue;
        const isCW = p.cls === 'IfcCurtainWall', isEl = elGuid.has(p.guid);
        if (!isCW && !isEl) continue;
        for (const oh of r.RelatedObjects) {
          const c = infoOf(ref(oh)); if (!c || !c.guid) continue;
          if (isCW) partRows.push({ parent: p.guid, child: c.guid, parentClass: p.cls, childClass: c.cls });
          if (isEl && elGuid.has(c.guid)) aggRows.push({ parent: p.guid, child: c.guid, parentClass: p.cls });
        }
      }
    } catch (e) { log(`§ELEMENT_PARTS_FAIL ${e.message}`); }
    try {
      const want = new Set(['IsExternal', 'LoadBearing']);
      // §11 (bim-ootb prompts/DISC_WALK_BAND_NO_HOST.md rule 5): the Modeller's walk label travels into an extracted DB, in this same table. Only that one named set, only its three properties.
      const WALK_SET = 'BIMOOTB_Walk', walkWant = new Set(['Provisional', 'Provenance', 'HostState', 'HeightBasis']);
      const extracted = new Set(elements.map(e => e.expressID));
      const readPset = (psetId, guid, source, into) => {
        const ps = ifcApi.GetLine(modelID, psetId);
        const isWalk = !!(ps && ps.Name && ps.Name.value === WALK_SET);
        if (ps && ps.type === WebIFC.IFCPROPERTYSET && ps.Name && natWanted(ps.Name.value)) { readNative(ps, guid, source, into); return; }
        if (!ps || ps.type !== WebIFC.IFCPROPERTYSET || !ps.Name || !(isWalk || /^Pset_.*Common$/.test(ps.Name.value))) return;
        for (const ph of ps.HasProperties || []) {
          const p = ifcApi.GetLine(modelID, ref(ph));
          if (!p || p.type !== WebIFC.IFCPROPERTYSINGLEVALUE || !p.Name || !(isWalk ? walkWant : want).has(p.Name.value) || !p.NominalValue) continue;
          let v = p.NominalValue.value;
          if (v === true || v === 'T' || v === '.T.') v = 'TRUE'; else if (v === false || v === 'F' || v === '.F.') v = 'FALSE'; else if (v === 'U' || v === '.U.') v = 'UNKNOWN';
          into.set(ps.Name.value + '|' + p.Name.value, { guid, pset: ps.Name.value, name: p.Name.value, value: String(v), source });
        }
      };
      // §12b (prompts/DISC_WALK_DRAWN_INTEGRATION.md): every other property set (the authoring tool's own + standard non-Common ones), kept in element_pset_native.
      //   value_si/unit only from evidence: a typed measure through the file's IfcUnitAssignment, an untyped number through a ctx.nativeMaps.unit_map data row; else NULL.
      const natWanted = n => !ctx.noNativePsets && !/^Pset_.*Common$/.test(n) && !/^(BIMOOTB_|Dxf2Bim_)/.test(n) && n !== 'Pset_Dxf2Bim';
      const N_PREFIX = { EXA: 1e18, PETA: 1e15, TERA: 1e12, GIGA: 1e9, MEGA: 1e6, KILO: 1e3, HECTO: 1e2, DECA: 1e1, DECI: 1e-1, CENTI: 1e-2, MILLI: 1e-3, MICRO: 1e-6, NANO: 1e-9, PICO: 1e-12, FEMTO: 1e-15, ATTO: 1e-18 };
      const MEASURE_UNIT = { IFCLENGTHMEASURE: 'LENGTHUNIT', IFCPOSITIVELENGTHMEASURE: 'LENGTHUNIT', IFCAREAMEASURE: 'AREAUNIT', IFCVOLUMEMEASURE: 'VOLUMEUNIT', IFCPLANEANGLEMEASURE: 'PLANEANGLEUNIT', IFCPOSITIVEPLANEANGLEMEASURE: 'PLANEANGLEUNIT',
        IFCTIMEMEASURE: 'TIMEUNIT', IFCMASSMEASURE: 'MASSUNIT', IFCTHERMODYNAMICTEMPERATUREMEASURE: 'THERMODYNAMICTEMPERATUREUNIT', IFCELECTRICCURRENTMEASURE: 'ELECTRICCURRENTUNIT', IFCELECTRICVOLTAGEMEASURE: 'ELECTRICVOLTAGEUNIT',
        IFCPOWERMEASURE: 'POWERUNIT', IFCFREQUENCYMEASURE: 'FREQUENCYUNIT', IFCPRESSUREMEASURE: 'PRESSUREUNIT', IFCFORCEMEASURE: 'FORCEUNIT', IFCILLUMINANCEMEASURE: 'ILLUMINANCEUNIT', IFCLUMINOUSFLUXMEASURE: 'LUMINOUSFLUXUNIT', IFCENERGYMEASURE: 'ENERGYUNIT' };   // IFC schema: measure type -> the unit type that states its unit
      const fileUnit = {};   // unit type -> { scale, unit } as the file's own IfcUnitAssignment states it
      try {
        const rv = v => (v && typeof v === 'object' && 'value' in v) ? v.value : v;
        const siOf = u => { const nm = rv(u.Name); if (!nm) return null; const pf = u.Prefix ? N_PREFIX[rv(u.Prefix)] : 1; if (pf == null) return null; const pw = /^SQUARE_/.test(nm) ? 2 : /^CUBIC_/.test(nm) ? 3 : 1; return { scale: Math.pow(pf, pw), unit: String(nm) }; };
        const pj = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCPROJECT), prj = pj.size() ? ifcApi.GetLine(modelID, pj.get(0)) : null, ua = prj && prj.UnitsInContext ? ifcApi.GetLine(modelID, ref(prj.UnitsInContext)) : null;
        for (const uh of (ua && ua.Units) || []) {
          const u = ifcApi.GetLine(modelID, ref(uh)); if (!u || !u.UnitType) continue; const ut = rv(u.UnitType);
          if (u.type === WebIFC.IFCSIUNIT) { const x = siOf(u); if (x) fileUnit[ut] = x; }
          else if (u.type === WebIFC.IFCCONVERSIONBASEDUNIT && u.ConversionFactor) { const mwu = ifcApi.GetLine(modelID, ref(u.ConversionFactor)), base = mwu && mwu.UnitComponent ? ifcApi.GetLine(modelID, ref(mwu.UnitComponent)) : null;
            const bx = base && base.type === WebIFC.IFCSIUNIT ? siOf(base) : null, f = mwu && mwu.ValueComponent ? Number(rv(mwu.ValueComponent)) : NaN; if (bx && isFinite(f)) fileUnit[ut] = { scale: f * bx.scale, unit: bx.unit }; }
        }
      } catch (e) { log(`§PSET_NATIVE_UNITS_FAIL ${e.message}`); }
      const likeRe = pat => new RegExp('^' + String(pat).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*') + '$', 'i');
      const unitMap = ((ctx.nativeMaps && ctx.nativeMaps.unit_map) || []).map(r => ({ pset: likeRe(r.pset), name: likeRe(r.name), factor: Number(r.factor), unit: r.unit }));
      const readNative = (ps, guid, source, into) => {
        for (const ph of ps.HasProperties || []) {
          const p = ifcApi.GetLine(modelID, ref(ph));
          if (!p || p.type !== WebIFC.IFCPROPERTYSINGLEVALUE || !p.Name || !p.NominalValue) continue;
          const nv = p.NominalValue, mt = nv.name ? String(nv.name).toUpperCase() : null; let v = nv.value;
          if (v === undefined || v === null) continue;
          if (v === true || v === 'T' || v === '.T.') v = 'TRUE'; else if (v === false || v === 'F' || v === '.F.') v = 'FALSE'; else if (v === 'U' || v === '.U.') v = 'UNKNOWN';
          let si = null, unit = null; const numeric = typeof v === 'number' && isFinite(v);
          if (numeric && mt && MEASURE_UNIT[mt]) { const fu = fileUnit[MEASURE_UNIT[mt]]; if (fu) { si = v * fu.scale; unit = fu.unit; } }
          else if (numeric && (mt === 'IFCREAL' || mt === 'IFCINTEGER' || mt === 'IFCNUMERICMEASURE')) { const m = unitMap.find(r => r.pset.test(ps.Name.value) && r.name.test(p.Name.value)); if (m && isFinite(m.factor)) { si = v * m.factor; unit = m.unit; } }
          into.set('N|' + ps.Name.value + '|' + p.Name.value, { native: true, guid, pset: ps.Name.value, name: p.Name.value, value: String(v), value_si: si, unit, source, numeric });
        }
      };
      const occ = new Map(), typ = new Map();   // expressID -> Map(key -> row)
      const dIds = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCRELDEFINESBYPROPERTIES);
      for (let i = 0; i < dIds.size(); i++) {
        const r = ifcApi.GetLine(modelID, dIds.get(i));
        if (!r.RelatingPropertyDefinition || !r.RelatedObjects) continue;
        for (const oh of r.RelatedObjects) {
          const id = ref(oh);
          if (!extracted.has(id)) continue;
          if (!occ.has(id)) occ.set(id, new Map());
          readPset(ref(r.RelatingPropertyDefinition), infoOf(id).guid, 'occurrence', occ.get(id));
        }
      }
      const tIds = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCRELDEFINESBYTYPE);
      for (let i = 0; i < tIds.size(); i++) {
        const r = ifcApi.GetLine(modelID, tIds.get(i));
        if (!r.RelatingType || !r.RelatedObjects) continue;
        const t = ifcApi.GetLine(modelID, ref(r.RelatingType));
        const hps = (t && t.HasPropertySets) || [];
        if (!hps.length) continue;
        for (const oh of r.RelatedObjects) {
          const id = ref(oh);
          if (!extracted.has(id)) continue;
          if (!typ.has(id)) typ.set(id, new Map());
          for (const h of hps) readPset(ref(h), infoOf(id).guid, 'type', typ.get(id));
        }
      }
      for (const el of elements) {
        const o = occ.get(el.expressID) || new Map(), t = typ.get(el.expressID) || new Map();
        for (const [k, row] of t) if (!o.has(k)) (row.native ? nativeRows : psetRows).push(row);   // occurrence overrides type
        for (const row of o.values()) (row.native ? nativeRows : psetRows).push(row);
      }
    } catch (e) { log(`§PSET_COMMON_FAIL ${e.message}`); }
  }
  log(`§ELEMENT_PARTS rows=${partRows.length}`);
  log(`§REL_FILLS_HOST rows=${relFills.length} filled=${relFills.filter(r => r.filling).length} void_only=${relFills.filter(r => !r.filling).length}`);
  log(`§PSET_COMMON rows=${psetRows.length} occurrence=${psetRows.filter(r => r.source === 'occurrence').length} type=${psetRows.filter(r => r.source === 'type').length}`);

  ifcApi.CloseModel(modelID);

  // ── Write SQLite DB ──
  const db = ctx.db;   // better-sqlite3 or a sql.js adapter: exec(sql), prepare(sql).run(...args)
  db.exec('BEGIN');   // ONE transaction for the whole write phase: every row used to be its own disk commit (a 448-element model took 5-44 s, almost all of it fsync); same rows, same order

  db.exec(`CREATE TABLE project_metadata (key TEXT PRIMARY KEY, value TEXT)`);
  db.exec(`CREATE TABLE elements_meta (guid TEXT PRIMARY KEY, ifc_class TEXT, element_name TEXT, storey TEXT, discipline TEXT, material_name TEXT, material_rgba TEXT, building TEXT)`);
  db.exec(`CREATE TABLE element_transforms (guid TEXT PRIMARY KEY, center_x REAL, center_y REAL, center_z REAL, rotation_x REAL, rotation_y REAL, rotation_z REAL, bbox_x REAL, bbox_y REAL, bbox_z REAL)`);
  db.exec(`CREATE TABLE element_instances (guid TEXT PRIMARY KEY, geometry_hash TEXT)`);
  db.exec(`CREATE TABLE component_geometries (geometry_hash TEXT PRIMARY KEY, vertices BLOB, faces BLOB, building TEXT)`);

  // §S18 (2026-08-17, prompts/4D_GANTT_TM_REFACTOR.md §S18 Part B): real IfcBuilding + IfcBuildingStorey
  // rows, EXTRACTED not compiled — this extractor never wrote spatial_structure at all before (the only
  // source was scripts/compile_rooms.py's synthetic STC_/RM_ fallback, injected downstream with no
  // Elevation and no real parentage). Schema matches LTU_AHouse's reference shape (guid/type/name/
  // parent_guid/object_type/predefined_type) plus one new column, `elevation`, since no shipped schema
  // carried it anywhere in the fleet. compile_rooms.py ALTER-TABLE-ADD-COLUMNs its own bbox columns on
  // top of whatever exists (idempotent on name, see its own `_addcol` guard) — this table coexisting
  // with its later STC_*/RM_* rows is by design, not a collision (disjoint guid namespaces).
  db.exec(`CREATE TABLE spatial_structure (guid TEXT PRIMARY KEY, type TEXT NOT NULL, name TEXT, parent_guid TEXT, object_type TEXT, predefined_type TEXT, elevation REAL)`);
  db.exec(`CREATE TABLE rel_aggregates (parent_guid TEXT NOT NULL, child_guid TEXT NOT NULL, PRIMARY KEY (parent_guid, child_guid))`);

  // 4D tables (empty if no scheduling data)
  db.exec(`CREATE TABLE schedules (schedule_id TEXT PRIMARY KEY, name TEXT, status TEXT, created_date TEXT)`);
  db.exec(`CREATE TABLE tasks (task_id TEXT PRIMARY KEY, schedule_id TEXT, name TEXT, start_date TEXT, finish_date TEXT, duration_days REAL, status TEXT)`);
  db.exec(`CREATE TABLE task_sequences (predecessor_id TEXT, successor_id TEXT, sequence_type TEXT, lag_days REAL DEFAULT 0, PRIMARY KEY (predecessor_id, successor_id))`);
  db.exec(`CREATE TABLE task_elements (task_id TEXT, guid TEXT, PRIMARY KEY (task_id, guid))`);

  // §DOOR_OP (§L1.2 D1): new table; written after every pre-existing table so their outputs are unchanged
  db.exec(`CREATE TABLE door_operation (guid TEXT PRIMARY KEY, operation_type TEXT, source TEXT, x_axis TEXT, y_axis TEXT, z_axis TEXT, origin TEXT, overall_width REAL, overall_height REAL)`);

  // Insert metadata
  const metaStmt = DictSave.prepare(db, 'insert', 'project_metadata', ['key', 'value']);
  metaStmt.run('project_name', projectName);
  metaStmt.run('import_date', new Date().toISOString());
  metaStmt.run('building_name', buildingName);
  metaStmt.run('source_file', ctx.sourceName);
  if (buildingType) metaStmt.run('building_type', buildingType);
  if (GF) for (const [k, v] of GF.metadataRows(georefOffset, georef, autoScale)) metaStmt.run(k, v);   // §ONE-FRAME: georef_offset_* (only when shifted, as the import) + the site facts (always; '' when the file states none)

  // Insert elements
  const elStmt = DictSave.prepare(db, 'insertIgnore', 'elements_meta', ['guid', 'ifc_class', 'element_name', 'storey', 'discipline', 'material_name', 'material_rgba', 'building']);
  for (const el of elements) {
    elStmt.run(el.guid, el.ifcClass, el.name, el.storey, el.discipline, elementMaterialName[el.expressID] || null, el.material || null, buildingName);
  }

  // Insert spatial structure — §S18: real IfcBuilding + IfcBuildingStorey rows with EXTRACTED
  // Elevation + real IfcRelAggregates-derived building parentage (storeyParentBuildingGuid, built
  // above; null when the source IFC genuinely has no such relationship — never a guess/fallback).
  const ssStmt = DictSave.prepare(db, 'insertIgnore', 'spatial_structure', ['guid', 'type', 'name', 'parent_guid', 'object_type', 'predefined_type', 'elevation']);
  for (const bid in buildingMap) {
    const b = buildingMap[bid];
    if (b.guid) ssStmt.run(b.guid, 'IfcBuilding', b.name, null, null, null, null);
  }
  for (const sid in storeyMap) {
    const g = storeyGuid[sid];
    if (!g) continue;
    ssStmt.run(g, 'IfcBuildingStorey', storeyMap[sid], storeyParentBuildingGuid[sid] || null, null, null, storeyElevation[sid]);
  }
  const raStmt = DictSave.prepare(db, 'insertIgnore', 'rel_aggregates', ['parent_guid', 'child_guid']);
  let raSpatial = 0;
  for (const sid in storeyParentBuildingGuid) {
    const g = storeyGuid[sid];
    if (g) { raStmt.run(storeyParentBuildingGuid[sid], g); raSpatial++; }
  }
  for (const r of aggRows) raStmt.run(r.parent, r.child);
  { const pc = {}; for (const r of aggRows) pc[r.parentClass] = (pc[r.parentClass] || 0) + 1;
    const uniq = new Set(aggRows.map(r => r.parent + '|' + r.child)).size;   // INSERT OR IGNORE dedups a repeated pair
    log(`§REL_AGGREGATES rows=${uniq + raSpatial} elementLevel=${aggRows.length} spatial=${raSpatial} parentClasses=${JSON.stringify(pc)}`); }

  // Insert transforms
  const trStmt = DictSave.prepare(db, 'insertIgnore', 'element_transforms', ['guid', 'center_x', 'center_y', 'center_z', 'rotation_x', 'rotation_y', 'rotation_z', 'bbox_x', 'bbox_y', 'bbox_z']);
  for (const t of transforms) {
    trStmt.run(t.guid, t.cx, t.cy, t.cz, t.rx, t.ry, t.rz, t.bx, t.by, t.bz);
  }

  // Insert instances + geometry BLOBs (deduped)
  const instStmt = DictSave.prepare(db, 'insertIgnore', 'element_instances', ['guid', 'geometry_hash']);
  const geoStmt = DictSave.prepare(db, 'insertIgnore', 'component_geometries', ['geometry_hash', 'vertices', 'faces', 'building']);
  const seenHashes = new Set();
  for (const g of geometries) {
    instStmt.run(g.guid, g.geomHash);
    if (!seenHashes.has(g.geomHash)) {
      geoStmt.run(g.geomHash, g.vertices, g.indices, buildingName);
      seenHashes.add(g.geomHash);
    }
  }

  // Insert 4D data
  const schedStmt = DictSave.prepare(db, 'insertIgnore', 'schedules', ['schedule_id', 'name', 'status', 'created_date']);
  for (const s of schedules) schedStmt.run(s.id, s.name, s.status, s.created);

  const taskStmt = DictSave.prepare(db, 'insertIgnore', 'tasks', ['task_id', 'schedule_id', 'name', 'start_date', 'finish_date', 'duration_days', 'status']);
  for (const t of tasks) taskStmt.run(t.id, schedules[0]?.id || null, t.name, t.start, t.finish, t.duration, t.status);

  const seqStmt = DictSave.prepare(db, 'insertIgnore', 'task_sequences', ['predecessor_id', 'successor_id', 'sequence_type', 'lag_days']);
  for (const s of taskSequences) seqStmt.run(s.predId, s.succId, s.type, s.lag);

  const teStmt = DictSave.prepare(db, 'insertIgnore', 'task_elements', ['task_id', 'guid']);
  for (const te of taskElements) teStmt.run(te.taskId, te.guid);

  const doStmt = DictSave.prepare(db, 'insertIgnore', 'door_operation', ['guid', 'operation_type', 'source', 'x_axis', 'y_axis', 'z_axis', 'origin', 'overall_width', 'overall_height']);
  for (const r of doorOps) doStmt.run(r.guid, r.op, r.source, r.x, r.y, r.z, r.o, r.w, r.h);

  // §L1.6 P0: new tables, written after every pre-existing table so their outputs are unchanged
  db.exec(`CREATE TABLE element_world_bbox (guid TEXT PRIMARY KEY, minX REAL, maxX REAL, minY REAL, maxY REAL, minZ REAL, maxZ REAL)`);
  db.exec(`CREATE TABLE rel_fills_host (opening_guid TEXT PRIMARY KEY, host_guid TEXT, filling_guid TEXT, host_class TEXT, filling_class TEXT, provenance TEXT DEFAULT 'ifc:recovered')`);
  db.exec(`CREATE TABLE storey_elevation (guid TEXT PRIMARY KEY, name TEXT, elevation_attr_m REAL, placement_z_m REAL)`);
  const seStmt = DictSave.prepare(db, 'insertIgnore', 'storey_elevation', ['guid', 'name', 'elevation_attr_m', 'placement_z_m']);
  for (const r of storeyElevRows) seStmt.run(r.guid, r.name, r.attr, r.z);
  log(`§STOREY_ELEVATION ` + storeyElevRows.map(r => `${JSON.stringify(r.name)}:attr=${r.attr == null ? null : r.attr.toFixed(4)},z=${r.z == null ? null : r.z.toFixed(4)}`).join(' '));
  if (gridRes) {   // no IfcGrid in the file = no table (an empty table would change a file that states no grid)
    log(ctx.GridRead ? ctx.GridRead.line('open', gridRes) : IfcGridRead.line('open', gridRes));
    if (gridRes.rows.length) {
      db.exec(ctx.GridRead ? ctx.GridRead.DDL : IfcGridRead.DDL);
      const gaStmt = db.prepare('INSERT INTO ifc_grid_axis VALUES (?,?,?,?,?,?,?,?,?,?)');
      for (const r of gridRes.rows) gaStmt.run(r.grid_guid, r.grid_name, r.storey, r.axis_guid, r.tag, r.x0, r.y0, r.x1, r.y1, r.axis_set);
    }
  }
  if (curveRes && curveRes.rows.length) {   // no such lines in the file = no table
    db.exec((ctx.CurveRead || IfcCurveRead).DDL);
    const ecStmt = DictSave.prepare(db, 'insert', 'element_curves', ['guid', 'rgb', 'lines', 'xyz']);
    for (const r of curveRes.rows) ecStmt.run(r.guid, r.rgb, r.lines, Buf.from(r.xyz.buffer));
  }
  db.exec(`CREATE TABLE element_pset_common (guid TEXT, pset TEXT, name TEXT, value TEXT, source TEXT, PRIMARY KEY (guid, pset, name))`);
  const wbStmt = db.prepare('INSERT OR IGNORE INTO element_world_bbox VALUES (?,?,?,?,?,?,?)');
  for (const w of worldBbox) wbStmt.run(w.guid, ...w.b);
  const rfStmt = db.prepare("INSERT OR IGNORE INTO rel_fills_host VALUES (?,?,?,?,?,'ifc:recovered')");
  for (const r of relFills) rfStmt.run(r.opening, r.host, r.filling, r.hostClass, r.fillingClass);
  db.exec(`CREATE TABLE element_parts (parent_guid TEXT, child_guid TEXT, parent_class TEXT, child_class TEXT, PRIMARY KEY (parent_guid, child_guid))`);
  const epStmt = DictSave.prepare(db, 'insertIgnore', 'element_parts', ['parent_guid', 'child_guid', 'parent_class', 'child_class']);
  for (const r of partRows) epStmt.run(r.parent, r.child, r.parentClass, r.childClass);
  db.exec(`CREATE TABLE element_type (guid TEXT PRIMARY KEY, type_name TEXT, source TEXT, type_guid TEXT, layer_set_name TEXT)`);
  const etStmt = DictSave.prepare(db, 'insertIgnore', 'element_type', ['guid', 'type_name', 'source', 'type_guid', 'layer_set_name']);
  for (const r of typeRows) etStmt.run(r.guid, r.name, r.source, r.type_guid, r.layer_set_name);
  if (types && types.defs.length) {   // §TYPE-DEF: additive, only when the file states types (other DBs unchanged but for element_type.type_guid)
    db.exec(TYPE_DEF_DDL);
    const tdStmt = DictSave.prepare(db, 'insertIgnore', 'element_type_def', ['type_guid', 'type_class', 'occurrence_class', 'name', 'predefined_type', 'layer_set_name', 'source']);
    for (const d of types.defs) tdStmt.run(d.type_guid, d.type_class, d.occurrence_class, d.name, d.predefined_type, d.layer_set_name, 'ifc:IfcRelDefinesByType');
  }
  if (types && types.layers.length) {   // §TYPE-DEF: the residents' patch schema (patches/*_ARC.db.sql), so every reader reads ONE shape
    db.exec(MATERIAL_LAYERS_DDL);
    const mlStmt = DictSave.prepare(db, 'insertIgnore', 'material_layers', ['layer_set_name', 'sequence', 'material_name', 'thickness_m', 'is_ventilated']);
    for (const r of types.layers) mlStmt.run(r.layer_set_name, r.sequence, r.material_name, r.thickness_m, r.is_ventilated);
  }
  const pdtEls = elements.filter(e => e._pdt);   // §L66: the table viewer/shim_bonds.js + tools/ifc_predefined_type_patch.py already read; only when the file states some
  if (pdtEls.length) {
    db.exec(`CREATE TABLE IF NOT EXISTS element_predefined_type (guid TEXT PRIMARY KEY, predefined_type TEXT NOT NULL)`);
    const pdStmt = DictSave.prepare(db, 'replace', 'element_predefined_type', ['guid', 'predefined_type']), byT = {};
    for (const e of pdtEls) { pdStmt.run(e.guid, e._pdt); const k = e.ifcClass + ':' + e._pdt; byT[k] = (byT[k] || 0) + 1; }
    log(`§ELEMENT_PREDEFINED rows=${pdtEls.length} byType=${JSON.stringify(byT)}`);
  } else log('§ELEMENT_PREDEFINED rows=0 (no occurrence states a PredefinedType; no table)');
  const tagEls = elements.filter(e => e._tag);   // §RVT-ROUNDTRIP-B B6.1: only when the file states some Tag (no table otherwise: other DBs are unchanged)
  if (tagEls.length) {
    db.exec(`CREATE TABLE IF NOT EXISTS element_source_id (guid TEXT PRIMARY KEY, tag TEXT NOT NULL)`);
    const tgStmt = DictSave.prepare(db, 'replace', 'element_source_id', ['guid', 'tag']);
    for (const e of tagEls) tgStmt.run(e.guid, e._tag);
    log(`§ELEMENT_SOURCE_ID rows=${tagEls.length} of ${elements.length}`);
  } else log(`§ELEMENT_SOURCE_ID rows=0 of ${elements.length} (no occurrence states a Tag; no table)`);
  if (dxf2bimRows.length) {   // §L26: only for files that carry the evidence set (Dxf2Bim_Evidence, or the older Pset_Dxf2Bim) (the table does not exist otherwise: other DBs are unchanged)
    db.exec(`CREATE TABLE element_dxf2bim (guid TEXT, name TEXT, value TEXT, PRIMARY KEY (guid, name))`);
    const dxStmt = DictSave.prepare(db, 'insertIgnore', 'element_dxf2bim', ['guid', 'name', 'value']), gOf = new Map(elements.map(e => [e.expressID, e.guid]));
    for (const r of dxf2bimRows) if (gOf.has(r.expressID)) dxStmt.run(gOf.get(r.expressID), r.name, r.value);
  }
  const psStmt = DictSave.prepare(db, 'insertIgnore', 'element_pset_common', ['guid', 'pset', 'name', 'value', 'source']);
  for (const r of psetRows) psStmt.run(r.guid, r.pset, r.name, r.value, r.source);
  log(`§WORLD_BBOX rows=${worldBbox.length}`);
  // §IMPORT_SPACES part 2 (prompts/IMPORT_KEEPS_IFCSPACE.md): the rooms the file states, the same record the browser import writes. Additive, after every existing
  // table; only when the file has rooms. residentRule does not list this table, so it survives the drop of the rooms' element rows.
  const roomEls = elements.filter(e => e._room);
  if (roomEls.length) {
    db.exec(`CREATE TABLE ifc_spaces (guid TEXT PRIMARY KEY, name TEXT, long_name TEXT, storey TEXT, object_type TEXT, predefined_type TEXT, center_x REAL, center_y REAL, center_z REAL, size_x REAL, size_y REAL, size_z REAL)`);
    const roomStmt = DictSave.prepare(db, 'insertIgnore', 'ifc_spaces', ['guid', 'name', 'long_name', 'storey', 'object_type', 'predefined_type']);
    for (const e of roomEls) roomStmt.run(e.guid, e._room.name, e._room.longName, e.storey, e._room.objectType, e._room.predefinedType);
    // The box is the room's true world bounds (§WORLD_BBOX). element_transforms carries a placement origin here, not a box centre (measured on Duplex: up to 3.1 m off).
    const roomBox = DictSave.prepare(db, 'update', 'ifc_spaces', ['center_x', 'center_y', 'center_z', 'size_x', 'size_y', 'size_z'], ['guid']);
    const roomGuid = new Set(roomEls.map(e => e.guid));
    for (const w of worldBbox) if (roomGuid.has(w.guid)) roomBox.run((w.b[0] + w.b[1]) / 2, (w.b[2] + w.b[3]) / 2, (w.b[4] + w.b[5]) / 2, w.b[1] - w.b[0], w.b[3] - w.b[2], w.b[5] - w.b[4], w.guid);
    log(`§OPEN_SPACES rows=${roomEls.length}`);
  }
  if (nativeRows.length) {   // §12b: only when the file carries such sets (other DBs are unchanged); additive, after every existing table
    db.exec(`CREATE TABLE element_pset_native (guid TEXT, pset TEXT, name TEXT, value TEXT, value_si REAL, unit TEXT, source TEXT, PRIMARY KEY (guid, pset, name))`);
    const nvStmt = DictSave.prepare(db, 'insertIgnore', 'element_pset_native', ['guid', 'pset', 'name', 'value', 'value_si', 'unit', 'source']);
    let bytes = 0, si = 0, unk = 0; const sets = new Set(), els = new Set();
    for (const r of nativeRows) { nvStmt.run(r.guid, r.pset, r.name, r.value, r.value_si, r.unit, r.source); bytes += r.guid.length + r.pset.length + r.name.length + r.value.length + 8; sets.add(r.pset); els.add(r.guid); if (r.value_si != null) si++; else if (r.numeric) unk++; }
    log(`§PSET_NATIVE rows=${nativeRows.length} psets=${sets.size} elements=${els.size} si=${si} unitUnknown=${unk} bytes=${bytes} unitMapRows=${((ctx.nativeMaps && ctx.nativeMaps.unit_map) || []).length}`);
  }

  db.exec('COMMIT');
  log(`§SUMMARY elements=${elements.length} geometries=${geometries.length} uniqueHashes=${seenHashes.size} 4D_tasks=${tasks.length}`);
  log(`§S18_SPATIAL_STRUCTURE buildings=${Object.keys(buildingMap).length} storeys=${Object.keys(storeyMap).length} storeysWithElevation=${Object.values(storeyElevation).filter(v => v != null).length} storeysWithRealParent=${Object.keys(storeyParentBuildingGuid).length} relAggregates=${Object.keys(storeyParentBuildingGuid).length}`);
  return { georefOffset, georef, pin: georefPin };   // §ONE-FRAME: a federation caller pins the next file with georefOffset (ctx.forceGeorefOffset)
}

// §L5.8: a second IFC (e.g. the structural model of a federated set) contributes ONLY the listed classes (default IfcColumn) to the main DB: the column axes are
// the building grid evidence the architect model does not state. Rows are copied as stored (same schema, same frame: both extracted with COORDINATE_TO_ORIGIN false),
// guids already in the main DB are never overwritten. q = (sql) -> [row objects] over the extra DB; main = exec/prepare surface. Returns the number of elements merged.
function mergeElements(main, qMain, qExtra, classes, log) {
  log = log || function () {}; classes = classes || ['IfcColumn'];
  const all = classes === '*';   // §1a federation (prompts/DISC_WALK_DRAWN_INTEGRATION.md): every element of the second file, not a class list
  const inList = all ? '' : classes.map(c => "'" + c + "'").join(',');
  const have = new Set(qMain('SELECT guid FROM elements_meta').map(r => r.guid));
  const rows = qExtra(`SELECT guid FROM elements_meta ${all ? '' : `WHERE ifc_class IN (${inList})`} ORDER BY guid`).map(r => r.guid).filter(g => !have.has(g));
  if (!rows.length) { log('§MERGE classes=' + (all ? '*' : classes.join(',')) + ' merged=0'); return 0; }
  const guidSet = rows.map(g => "'" + g.replace(/'/g, "''") + "'").join(',');
  const copy = (table, sql) => {
    const data = qExtra(sql); if (!data.length) return 0;
    const cols = Object.keys(data[0]), st = main.prepare(`INSERT OR IGNORE INTO ${table} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`);
    data.forEach(r => st.run(...cols.map(c => r[c]))); return data.length;
  };
  const n = {};
  n.meta = copy('elements_meta', `SELECT * FROM elements_meta WHERE guid IN (${guidSet})`);
  n.transforms = copy('element_transforms', `SELECT * FROM element_transforms WHERE guid IN (${guidSet})`);
  n.instances = copy('element_instances', `SELECT * FROM element_instances WHERE guid IN (${guidSet})`);
  n.geometries = copy('component_geometries', `SELECT * FROM component_geometries WHERE geometry_hash IN (SELECT geometry_hash FROM element_instances WHERE guid IN (${guidSet}))`);
  n.bbox = copy('element_world_bbox', `SELECT * FROM element_world_bbox WHERE guid IN (${guidSet})`);
  n.psets = copy('element_pset_common', `SELECT * FROM element_pset_common WHERE guid IN (${guidSet})`);
  if (all) {   // the type, part and fill relations of the merged elements
    n.types = copy('element_type', `SELECT * FROM element_type WHERE guid IN (${guidSet})`);
    n.parts = copy('element_parts', `SELECT * FROM element_parts WHERE child_guid IN (${guidSet})`);
    n.fills = copy('rel_fills_host', `SELECT * FROM rel_fills_host WHERE opening_guid IN (${guidSet})`);
    // §TYPE-DEF: the merged elements' types and their layer sets (absent tables in the extra DB = nothing to copy)
    const hasX = t => qExtra(`SELECT 1 x FROM sqlite_master WHERE type='table' AND name='${t}'`).length > 0;
    if (hasX('element_type_def')) { main.exec(TYPE_DEF_DDL); n.typeDefs = copy('element_type_def', `SELECT * FROM element_type_def WHERE type_guid IN (SELECT type_guid FROM element_type WHERE guid IN (${guidSet}))`); }
    if (hasX('material_layers')) { main.exec(MATERIAL_LAYERS_DDL); n.layers = copy('material_layers', `SELECT * FROM material_layers WHERE layer_set_name IN (SELECT layer_set_name FROM element_type WHERE guid IN (${guidSet})${hasX('element_type_def') ? ` UNION SELECT layer_set_name FROM element_type_def WHERE type_guid IN (SELECT type_guid FROM element_type WHERE guid IN (${guidSet}))` : ''})`); }
  }
  log('§MERGE classes=' + (all ? '*' : classes.join(',')) + ' merged=' + rows.length + ' ' + JSON.stringify(n));
  return rows.length;
}

// Browser helpers: Uint8Array stand-in for Node's Buffer (from/concat only), and a sql.js Database wrapped to the exec/prepare().run() surface the core writes through.
const browserBuf = {
  from: ab => new Uint8Array(ab.slice ? ab.slice(0) : ab),
  concat: parts => { const n = parts.reduce((a, p) => a + p.length, 0), o = new Uint8Array(n); let k = 0; parts.forEach(p => { o.set(p, k); k += p.length; }); return o; }
};
function sqljsDb(sqlDb) {
  return { exec: sql => { sqlDb.run(sql); }, prepare: sql => { const st = sqlDb.prepare(sql); return { run: (...a) => { st.run(a); } }; }, close: () => {} };
}
return { extractToDb, readTypes, fileLengthScale, placementReader, readDoorOps, TYPE_DEF_DDL, MATERIAL_LAYERS_DDL, mergeElements, classifyDisc, DISC_MAP, browserBuf, sqljsDb };
});
