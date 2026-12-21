/**
 * BIM OOTB — Frictionless BIM. Two DBs. One browser. Zero install.
 * Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
 * SPDX-License-Identifier: MIT
 *
 * Calls web-ifc API (MPL-2.0, That Open Company) — loaded from CDN at runtime, not bundled here.
 * All code in this file is original work by the author:
 *   4x4 transform, Y→Z-up swap, centroid re-centre, discipline classification,
 *   storey mapping, material extraction, auto-scale heuristic, geometry dedup (FNV-1a).
 */
// import_worker.js — Web Worker: parse IFC via web-ifc, extract to sql.js DBs
// Runs off main thread to avoid UI freeze.
// Input:  postMessage({ arrayBuffer, filename, directMeshes? })   directMeshes: §RVT-HYBRID (bim-ootb prompts/RVT_LANE.md), a .rvt's own
//         triangles {Tag: {o, positions, indices}} + directTags (the Tags the slim IFC carries no saved mesh for); see the geometry loop
// Output: postMessage({ type: 'progress', pct, phase }) or { type: 'done', extracted, library, meta }

// §S284c: Local-first — load web-ifc from same-origin lib/ so the service worker
// can serve it offline (PWA imports IFC with no internet). CDN is fallback only.
console.log('[S220] §WORKER_START loading web-ifc (local-first)...');
try {
  importScripts('../common/lib/web-ifc-api-iife.js');
  console.log('[S220] §WORKER_SRC local ../common/lib/web-ifc-api-iife.js');
} catch (e) {
  console.warn('[S220] §WORKER_SRC_FALLBACK local failed (' + e.message + '), trying CDN');
  importScripts('https://unpkg.com/web-ifc@0.0.77/web-ifc-api-iife.js');
  console.log('[S220] §WORKER_SRC cdn unpkg');
}
console.log('[S220] §WORKER_LOADED web-ifc IIFE loaded, WebIFC=' + typeof WebIFC);
try { importScripts('ifc_declared_storeys.js'); } catch (eDS) { console.warn('§IFC_STOREYS_FAIL load ' + eDS.message); }   // §IFC_STOREYS (bim-compiler MODELLER_MASTER §G3 SPEC)
try { importScripts('../common/room_outline.js'); } catch (eRO) { console.warn('§IMPORT_SPACES room_outline.js failed to load ' + eRO.message + ' (rooms keep their box only)'); }   // §ROOM-OUTLINE
try { importScripts('../common/georef_frame.js'); } catch (eGF) { console.warn('§GEOREF unavailable route=import: georef_frame.js failed to load ' + eGF.message); }   // §ONE-FRAME: the rebase rule + site facts, shared with the Modeller open route (required: the import refuses to run without it rather than silently skip the rebase)
try { importScripts('../common/ifc_grid_read.js'); } catch (eGR) { console.warn('§IFC-GRID unavailable route=import: reader failed to load ' + eGR.message); }   // prompts/DISC_WALK_DRAWN_MAINS.md §4.2a
try { importScripts('ifc_surface_names.js'); } catch (eSN) { console.warn('§IFC_SURFACE_NAMES_FAIL load ' + eSN.message); }   // §IFC_SURFACE_NAMES

// Discipline classification (same as Python pipeline)
const DISC_MAP = {
  // ARC
  IfcWall: 'ARC', IfcWallStandardCase: 'ARC', IfcSlab: 'ARC', IfcDoor: 'ARC',
  IfcWindow: 'ARC', IfcRoof: 'ARC', IfcStair: 'ARC', IfcStairFlight: 'ARC',
  IfcRailing: 'ARC', IfcCovering: 'ARC', IfcCurtainWall: 'ARC', IfcPlate: 'ARC',
  IfcFurnishingElement: 'ARC', IfcBuildingElementProxy: 'ARC', IfcSpace: 'ARC',
  IfcFurniture: 'ARC', IfcSystemFurnitureElement: 'ARC', IfcBuildingElementPart: 'ARC',
  IfcRamp: 'ARC', IfcRampFlight: 'ARC', IfcTransportElement: 'ARC',
  // STR
  IfcBeam: 'STR', IfcColumn: 'STR', IfcFooting: 'STR', IfcPile: 'STR',
  IfcMember: 'STR', IfcReinforcingBar: 'STR', IfcReinforcingMesh: 'STR',
  IfcTendon: 'STR', IfcTendonAnchor: 'STR',
  // ELEC
  IfcCableSegment: 'ELEC', IfcCableCarrierSegment: 'ELEC', IfcCableCarrierFitting: 'ELEC',
  IfcElectricAppliance: 'ELEC', IfcLightFixture: 'ELEC', IfcOutlet: 'ELEC',
  IfcJunctionBox: 'ELEC', IfcSwitchingDevice: 'ELEC', IfcElectricDistributionBoard: 'ELEC',
  // PLB
  IfcPipeSegment: 'PLB', IfcPipeFitting: 'PLB', IfcSanitaryTerminal: 'PLB',
  IfcValve: 'PLB', IfcWasteTerminal: 'PLB', IfcStackTerminal: 'PLB',
  // ACMV
  IfcDuctSegment: 'ACMV', IfcDuctFitting: 'ACMV', IfcAirTerminal: 'ACMV',
  IfcAirTerminalBox: 'ACMV', IfcUnitaryEquipment: 'ACMV', IfcCoil: 'ACMV',
  IfcFan: 'ACMV', IfcCompressor: 'ACMV', IfcChiller: 'ACMV',
  // FP
  IfcFireSuppressionTerminal: 'FP', IfcAlarm: 'FP',
  // MEP generic
  IfcFlowSegment: 'MEP', IfcFlowTerminal: 'MEP', IfcFlowFitting: 'MEP',
  IfcFlowController: 'MEP', IfcFlowMovingDevice: 'MEP', IfcFlowStorageDevice: 'MEP',
  IfcFlowTreatmentDevice: 'MEP', IfcEnergyConversionDevice: 'MEP',
  IfcDistributionElement: 'MEP', IfcDistributionFlowElement: 'MEP',
  IfcDistributionControlElement: 'MEP',
};

// Reverse lookup: IFCWALLSTANDARDCASE → IfcWallStandardCase (from DISC_MAP keys)
const CLASS_NAME_MAP = {};
for (var k in DISC_MAP) { CLASS_NAME_MAP[k.toUpperCase()] = k; }
// Add extras not in DISC_MAP
CLASS_NAME_MAP['IFCOPENINGELEMENT'] = 'IfcOpeningElement';
CLASS_NAME_MAP['IFCSITE'] = 'IfcSite';
CLASS_NAME_MAP['IFCGEOGRAPHICELEMENT'] = 'IfcGeographicElement';

function properClassName(typeCode) {
  var upper = typeCode.toUpperCase();
  return CLASS_NAME_MAP[upper] || ('Ifc' + typeCode.substring(3).charAt(0).toUpperCase() + typeCode.substring(4).toLowerCase());
}

var VALID_DISCS = ['ARC','STR','MEP','PLB','ACMV','ELEC','FP','VENT','HEAT','SAN','COOL','VOID','AIR','DUCT','HVAC','MECH','FIRE','SPR','GAS','LIFT','CONV','CIV','LAND','EXT','INT','CEIL','ROOF','SITE','DEMO'];
// §CIVIL_DISC (bim-compiler prompts/CIVIL_HIGHWAY_JELAPANG.md §B.2a): civil discipline files name
// themselves by these words (JELAPANG_ROAD FURNITURE.ifc …) — verbatim from the file names. Only these
// are also matched inside space-separated words: matching ALL codes there turned "IFC4 Demo Library.ifc"
// into DEMO (demolition) — measured by the filename sweep, 464 names on disk.
var CIVIL_DISCS = ['ROAD','FURNITURE','LIGHTING','DRAINAGE','SIGNAGE','MARKING','EARTHWORK',
  'GEOTECH','GABION','CHAINAGE','ROW'];   // §PARTNER_DISCS (bim-compiler prompts/CIVIL_HIGHWAY_JELAPANG.md): the BIM partner's added files

function discFromFilename(fname) {
  // Extract discipline from filename: LTU_AHouse_HEAT.ifc → HEAT
  var stem = fname.replace(/\.ifc$/i, '');
  var parts = stem.split(/[_\-]/);
  for (var i = parts.length - 1; i >= 0; i--) {
    var up = parts[i].toUpperCase();
    if (VALID_DISCS.indexOf(up) >= 0 || CIVIL_DISCS.indexOf(up) >= 0) return up;
    // §CIVIL_DISC: civil exports use spaces inside a part ("ROAD FURNITURE") — civil words only.
    var words = up.split(/\s+/);
    for (var w = words.length - 1; w >= 0; w--) if (CIVIL_DISCS.indexOf(words[w]) >= 0) return words[w];
  }
  return null;
}

// §FLOWTERM-REFINE: IfcFlowTerminal is the abstract supertype generic/IFC2x3 exporters emit for
// sprinklers, lights, diffusers AND sanitary fixtures — the flat "IfcFlowTerminal → MEP" rule buries
// them all in MEP (sprinklers never show under FP in Find). Disambiguate the catch-all by element-name
// keyword. Filename discipline (e.g. LTU_AHouse_FP.ifc) still wins; deterministic; unmatched → MEP.
var FLOWTERM_NAME_DISC = [
  [['sprinkler','fire suppression','fire protection','firefight'], 'FP'],
  [['light','luminaire','lamp','downlight','spotlight'], 'ELEC'],
  [['receptacle','socket','outlet','switch','panelboard','panel board'], 'ELEC'],
  [['diffuser','grille','register','air terminal','supply air','return air','exhaust'], 'ACMV'],
  [['lavatory','water closet','urinal','sink','basin','shower','toilet','wc','sanitary','bidet','faucet','tap'], 'PLB'],
];
function classifyDisc(ifcClass, filenameDisc, name) {
  if (filenameDisc) return filenameDisc;
  if (ifcClass === 'IfcFlowTerminal' && name) {
    var low = String(name).toLowerCase();
    for (var fi = 0; fi < FLOWTERM_NAME_DISC.length; fi++) {
      var keys = FLOWTERM_NAME_DISC[fi][0];
      for (var ki = 0; ki < keys.length; ki++) if (low.indexOf(keys[ki]) >= 0) return FLOWTERM_NAME_DISC[fi][1];
    }
  }
  return DISC_MAP[ifcClass] || 'ARC';
}

self.onmessage = async function(e) {
  const { arrayBuffer, filename } = e.data;
  // §S284d: main thread transfers the web-ifc WASM bytes here (offline-safe source of truth).
  // Stash them so locateFile mints the Blob URL in-worker — emscripten never fetches the wasm
  // itself, which is what aborted offline imports ("both async and sync fetching ... failed").
  if (e.data.wasmBytes) self._WEBIFC_WASM_BYTES = e.data.wasmBytes;
  try {
    // Phase 1: Initialize web-ifc (10%)
    post('progress', 5, 'Starting IFC parser...');
    const ifcApi = new WebIFC.IfcAPI();
    console.log('[S220] §WASM_INIT starting...');
    await ifcApi.Init(function(path) {
      // 0. §S284d: bytes transferred from the main thread (PWA + offline). Mint the Blob URL
      // IN-worker — emscripten never does its own fetch, so it can't abort offline.
      if (self._WEBIFC_WASM_BYTES) {
        var _b = new Uint8Array(self._WEBIFC_WASM_BYTES);
        var _u = URL.createObjectURL(new Blob([_b], { type: 'application/wasm' }));
        console.log('[S220] §WASM_LOCATE ' + path + ' → blob (from main-thread bytes, size=' + _b.length + ')');
        return _u;
      }
      // 1. Standalone HTML — decode embedded base64 wasm HERE (in-worker) so the Blob URL
      // is minted in the worker's own context. Main-thread blob URLs aren't fetchable from
      // a null-origin (file://) blob worker — that silently aborts the wasm fetch.
      if (self._WEBIFC_WASM_B64) {
        var _bin = atob(self._WEBIFC_WASM_B64);
        var _arr = new Uint8Array(_bin.length);
        for (var _i = 0; _i < _bin.length; _i++) _arr[_i] = _bin.charCodeAt(_i);
        var _url = URL.createObjectURL(new Blob([_arr], { type: 'application/wasm' }));
        console.log('[S220] §WASM_LOCATE ' + path + ' → blob (decoded in-worker, offline)');
        return _url;
      }
      // 2. PWA / online — same-origin lib/ so the service worker serves it offline
      var local = (path === 'web-ifc.wasm' ? '../common/lib/' : 'lib/') + path;
      console.log('[S220] §WASM_LOCATE ' + path + ' → ' + local + ' (local, SW-cached)');
      return local;
    }, true);
    console.log('[S220] §WASM_INIT done');
    post('progress', 10, 'Reading building structure...');

    // Phase 2: Parse IFC (10-30%)
    const data = new Uint8Array(arrayBuffer);
    console.log('[S220] §PARSE_START size=' + (data.byteLength / 1024 / 1024).toFixed(1) + 'MB');
    var modelID;
    try {
      modelID = ifcApi.OpenModel(data, {
        COORDINATE_TO_ORIGIN: false,
        USE_FAST_BOOLS: true,       // subtract IfcOpeningElement from walls
        OPTIMIZE_PROFILES: true,
      });
    } catch(parseErr) {
      var msg = String(parseErr.message || parseErr);
      console.log('[S220] §PARSE_FAIL ' + msg);
      if (msg.includes('Unsupported Schema')) {
        var schema = msg.match(/Schema[:\s]*([\w.]+)/);
        self.postMessage({ type: 'error', message: 'Unsupported IFC version' + (schema ? ' (' + schema[1] + ')' : '') + '. Supported: IFC2x3, IFC4, IFC4x3.' });
      } else {
        self.postMessage({ type: 'error', message: 'Failed to parse IFC: ' + msg });
      }
      return;
    }
    console.log('[S220] §PARSE_OK modelID=' + modelID);
    if (modelID < 0) {
      console.log('[S220] §PARSE_FAIL modelID=' + modelID + ' (unsupported schema?)');
      self.postMessage({ type: 'error', message: 'Failed to parse IFC. Check schema version — supported: IFC2x3, IFC4, IFC4x3.' });
      return;
    }
    // Units: web-ifc normalises geometry to metres itself (§UNITS v3 below) — no rescale step.

    // ── S252: Build expressID → {r,g,b,a} colour map ──────────────────────
    // web-ifc 0.0.77 returns white for IFC4 Revit files that use IFCINDEXEDCOLOURMAP.
    // Fix: walk IFCINDEXEDCOLOURMAP → face set → shape rep → product def → element.
    const _colorMap = {}; // element expressID → {x,y,z,w}
    try {
      if (WebIFC.IFCINDEXEDCOLOURMAP) {
        // Step 1: IFCINDEXEDCOLOURMAP → faceSetId → colour
        var faceSetColour = {};
        var icmIds = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCINDEXEDCOLOURMAP);
        for (var i = 0; i < icmIds.size(); i++) {
          try {
            var icm = ifcApi.GetLine(modelID, icmIds.get(i));
            var fsId = icm.MappedTo.value;
            var colId = icm.Colours.value;
            var opacity = 1.0;
            if (icm.Opacity && typeof icm.Opacity === 'object' && icm.Opacity.value !== undefined)
              opacity = icm.Opacity.value;
            else if (typeof icm.Opacity === 'number') opacity = icm.Opacity;
            var crl = ifcApi.GetLine(modelID, colId);
            if (crl && crl.ColourList && crl.ColourList.length > 0) {
              var rgb = crl.ColourList[0];
              var r = typeof rgb[0] === 'object' ? rgb[0]._representationValue : rgb[0];
              var g = typeof rgb[1] === 'object' ? rgb[1]._representationValue : rgb[1];
              var b = typeof rgb[2] === 'object' ? rgb[2]._representationValue : rgb[2];
              faceSetColour[fsId] = { x: r, y: g, z: b, w: opacity };
            }
          } catch(e) {}
        }
        console.log('[S252] §ICM faceSet_colours=' + Object.keys(faceSetColour).length);

        if (Object.keys(faceSetColour).length > 0) {
          // Step 2: IFCSHAPEREPRESENTATION → items contain face sets
          var shapeRepColour = {};
          var srIds = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCSHAPEREPRESENTATION);
          for (var si = 0; si < srIds.size(); si++) {
            try {
              var sr = ifcApi.GetLine(modelID, srIds.get(si));
              if (!sr.Items) continue;
              for (var ji = 0; ji < sr.Items.length; ji++) {
                var itemId = sr.Items[ji].value;
                if (faceSetColour[itemId]) {
                  shapeRepColour[sr.expressID] = faceSetColour[itemId];
                  break;
                }
              }
            } catch(e) {}
          }

          // Step 3: IFCPRODUCTDEFINITIONSHAPE → representations
          var prodDefColour = {};
          var pdsIds = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCPRODUCTDEFINITIONSHAPE);
          for (var pi = 0; pi < pdsIds.size(); pi++) {
            try {
              var pds = ifcApi.GetLine(modelID, pdsIds.get(pi));
              if (!pds.Representations) continue;
              for (var ri = 0; ri < pds.Representations.length; ri++) {
                var repId = pds.Representations[ri].value;
                if (shapeRepColour[repId]) {
                  prodDefColour[pds.expressID] = shapeRepColour[repId];
                  break;
                }
              }
            } catch(e) {}
          }

          // Step 4 deferred: element lookup happens in Phase 3 element loop below
          // Store prodDefColour for use there
          console.log('[S252] §CHAIN shapeReps=' + Object.keys(shapeRepColour).length +
            ' prodDefs=' + Object.keys(prodDefColour).length);
        }
      }
    } catch(colErr) {
      console.log('[S252] §ICM_ERR ' + (colErr.message || colErr));
    }
    // Make prodDefColour available to element loop
    var _prodDefColour = (typeof prodDefColour !== 'undefined') ? prodDefColour : {};

    post('progress', 30, 'Extracting building elements...');

    // Phase 3: Extract spatial structure + elements (30-70%)
    const lines = ifcApi.GetAllLines(modelID);
    const totalLines = lines.size();
    console.log('[S220] §EXTRACT_START totalLines=' + totalLines);

    // Get project info
    const projectLines = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCPROJECT);
    let projectName = filename.replace(/\.ifc$/i, '');
    if (projectLines.size() > 0) {
      try {
        const proj = ifcApi.GetLine(modelID, projectLines.get(0));
        if (proj.Name && proj.Name.value) projectName = proj.Name.value;
      } catch(e) { /* use filename */ }
    }

    // §STOREY_NORMALIZE: Revit exports reference PLANES (Ceiling, Top-of-Steel…) as IfcBuildingStorey,
    // so MEP/STR elements land on "Level 2 Ceiling"/"Level 2 TOS" — junk sibling storeys that pollute
    // the Find Storey/Room trees. Fold into the base level. Mirrors tools/extract.py normalize_storey.
    const REF_LEVEL_SUFFIXES = [' Ceiling', ' TOS', ' T.O.S.', ' Top of Steel', ' Soffit'];
    const normalizeStorey = (nm) => {
      if (!nm) return nm;
      const s = String(nm).trim(), low = s.toLowerCase();
      for (const suf of REF_LEVEL_SUFFIXES) { if (low.endsWith(suf.toLowerCase())) return s.slice(0, -suf.length).trim(); }
      return s;
    };
    // Get storeys
    const storeyMap = {}; // expressID → storey name (normalized)
    const storeyLines = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCBUILDINGSTOREY);
    for (let i = 0; i < storeyLines.size(); i++) {
      try {
        const s = ifcApi.GetLine(modelID, storeyLines.get(i));
        storeyMap[storeyLines.get(i)] = normalizeStorey(s.Name ? s.Name.value : 'Level ' + i);
      } catch(e) { /* skip */ }
    }

    // Get containment (element → storey)
    const elementToStorey = {};
    const relLines = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCRELCONTAINEDINSPATIALSTRUCTURE);
    for (let i = 0; i < relLines.size(); i++) {
      try {
        const rel = ifcApi.GetLine(modelID, relLines.get(i));
        const storeyId = rel.RelatingStructure ? rel.RelatingStructure.value : null;
        const storeyName = storeyMap[storeyId] || 'Unknown';
        if (rel.RelatedElements) {
          for (let j = 0; j < rel.RelatedElements.length; j++) {
            const elId = rel.RelatedElements[j].value;
            elementToStorey[elId] = storeyName;
          }
        }
      } catch(e) { /* skip */ }
    }

    // §S267: Extract IFC relationships for bom_tree (parent→child hierarchy)
    // Implementing S267_BOM_TREE_EXTRACTION.md §B — Witness: W-BOM-IFC-REL
    const bomTreeRels = [];
    const _idToGuid = {}; // expressID → guid, built later after elements collected

    // IfcRelVoidsElement: wall → opening
    try {
      var voidRels = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCRELVOIDSELEMENT);
      for (let vi = 0; vi < voidRels.size(); vi++) {
        try {
          var vr = ifcApi.GetLine(modelID, voidRels.get(vi));
          var parentId = vr.RelatingBuildingElement ? vr.RelatingBuildingElement.value : null;
          var childId = vr.RelatedOpeningElement ? vr.RelatedOpeningElement.value : null;
          if (parentId && childId) bomTreeRels.push({ parentId: parentId, childId: childId, relType: 'VOIDS' });
        } catch(e) { /* skip */ }
      }
    } catch(e) { /* IFCRELVOIDSELEMENT not in schema */ }

    // IfcRelFillsElement: opening → door/window
    try {
      var fillRels = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCRELFILLSELEMENT);
      for (let fi = 0; fi < fillRels.size(); fi++) {
        try {
          var fr = ifcApi.GetLine(modelID, fillRels.get(fi));
          var openingId = fr.RelatingOpeningElement ? fr.RelatingOpeningElement.value : null;
          var fillingId = fr.RelatedBuildingElement ? fr.RelatedBuildingElement.value : null;
          if (openingId && fillingId) bomTreeRels.push({ parentId: openingId, childId: fillingId, relType: 'FILLS' });
        } catch(e) { /* skip */ }
      }
    } catch(e) { /* IFCRELFILLSELEMENT not in schema */ }

    // IfcRelAggregates: assembly → parts
    try {
      var aggRels = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCRELAGGREGATES);
      for (let ai = 0; ai < aggRels.size(); ai++) {
        try {
          var ar = ifcApi.GetLine(modelID, aggRels.get(ai));
          var relObj = ar.RelatingObject ? ar.RelatingObject.value : null;
          if (relObj && ar.RelatedObjects) {
            for (let ri = 0; ri < ar.RelatedObjects.length; ri++) {
              var relChild = ar.RelatedObjects[ri].value;
              if (relChild) bomTreeRels.push({ parentId: relObj, childId: relChild, relType: 'AGGREGATES' });
            }
          }
        } catch(e) { /* skip */ }
      }
    } catch(e) { /* IFCRELAGGREGATES not in schema */ }

    console.log('[S267] §BOM_TREE_RELS voids=' +
      bomTreeRels.filter(r => r.relType === 'VOIDS').length +
      ' fills=' + bomTreeRels.filter(r => r.relType === 'FILLS').length +
      ' aggregates=' + bomTreeRels.filter(r => r.relType === 'AGGREGATES').length);

    // Collect product types to extract
    const PRODUCT_TYPES = [
      // ARC
      WebIFC.IFCWALL, WebIFC.IFCWALLSTANDARDCASE, WebIFC.IFCSLAB, WebIFC.IFCDOOR,
      WebIFC.IFCWINDOW, WebIFC.IFCROOF, WebIFC.IFCSTAIR, WebIFC.IFCSTAIRFLIGHT,
      WebIFC.IFCRAILING, WebIFC.IFCCOVERING, WebIFC.IFCCURTAINWALL, WebIFC.IFCPLATE,
      WebIFC.IFCFURNISHINGELEMENT, WebIFC.IFCBUILDINGELEMENTPROXY,
      WebIFC.IFCFURNITURE, WebIFC.IFCSYSTEMFURNITUREELEMENT,
      WebIFC.IFCBUILDINGELEMENTPART, WebIFC.IFCRAMP, WebIFC.IFCRAMPFLIGHT,
      WebIFC.IFCTRANSPORTELEMENT,
      // STR
      WebIFC.IFCBEAM, WebIFC.IFCCOLUMN, WebIFC.IFCFOOTING, WebIFC.IFCMEMBER,
      WebIFC.IFCPILE, WebIFC.IFCREINFORCINGBAR, WebIFC.IFCREINFORCINGMESH,
      WebIFC.IFCTENDON, WebIFC.IFCTENDONANCHOR,
      // MEP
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
      // INFRA (IFC4x3)
      WebIFC.IFCGEOGRAPHICELEMENT,
      // Note: IfcSpace + IfcSite excluded — render as solid boxes/terrain, obscure model
    ];

    // Filter out undefined types (some IFC versions don't have all)
    const validTypes = PRODUCT_TYPES.filter(t => t !== undefined);

    // Collect all elements
    const elements = [];
    const elementIds = new Set();
    // §RVT-HYBRID (bim-ootb prompts/RVT_LANE.md §RVT-HYBRID SPEC, W-RVT-HYBRID): a .rvt opened through the slim IFC hands its saved meshes here.
    var _hy = e.data.directMeshes ? { dm: e.data.directMeshes, tags: new Set(e.data.directTags || Object.keys(e.data.directMeshes)), tagOf: {}, used: 0, missing: 0, refused: [], webifc: 0, verts: 0, tris: 0, t0: Date.now(), usedTags: new Set(), noHardFail: !!e.data.hybridNoHardFail } : null;
    for (const typeId of validTypes) {
      const ids = ifcApi.GetLineIDsWithType(modelID, typeId);
      for (let i = 0; i < ids.size(); i++) {
        const id = ids.get(i);
        if (elementIds.has(id)) continue;
        elementIds.add(id);
        try {
          const el = ifcApi.GetLine(modelID, id);
          const typeName = ifcApi.GetNameFromTypeCode(typeId) || 'IFCBUILDINGELEMENT';
          const ifcClass = properClassName(typeName);
          // S252: Look up colour from IFCINDEXEDCOLOURMAP chain
          var _repId = el.Representation ? (el.Representation.value || el.Representation) : null;
          var _icmCol = _repId && _prodDefColour[_repId] ? _prodDefColour[_repId] : null;
          if (_icmCol) _colorMap[id] = _icmCol;
          if (_hy && el.Tag && el.Tag.value != null) _hy.tagOf[id] = String(el.Tag.value);   // §RVT-HYBRID: the reader's ElementId
          elements.push({
            expressID: id,
            guid: el.GlobalId ? el.GlobalId.value : 'GUID_' + id,
            ifcClass: ifcClass,
            name: el.Name ? el.Name.value : ifcClass + '_' + id,
            storey: elementToStorey[id] || 'Unknown',
            discipline: classifyDisc(ifcClass, discFromFilename(filename), el.Name ? el.Name.value : ''),  // §FLOWTERM-REFINE
            material: '',
          });
        } catch(e) { /* skip unreadable */ }
      }
    }

    // §S267: Resolve bomTreeRels expressIDs → GUIDs
    for (var ei = 0; ei < elements.length; ei++) {
      _idToGuid[elements[ei].expressID] = elements[ei].guid;
    }
    var bomTree = [];
    for (var bi = 0; bi < bomTreeRels.length; bi++) {
      var pGuid = _idToGuid[bomTreeRels[bi].parentId];
      var cGuid = _idToGuid[bomTreeRels[bi].childId];
      if (pGuid && cGuid) {
        bomTree.push({ parentGuid: pGuid, childGuid: cGuid, relType: bomTreeRels[bi].relType });
      }
    }
    console.log('[S267] §BOM_TREE_RESOLVED raw=' + bomTreeRels.length + ' resolved=' + bomTree.length);
    // §D69 (DXF2BIM_FOUNDATION_LANE.md, SEAM-8): rel_fills_host = VOIDS (host -> opening) joined with FILLS (opening -> filling) on the opening, exactly as the
    // shared extractor core (modeller/dxf2bim/ifc_extract_core.js) builds it. The opening is not a kept element, so its guid comes from its own line.
    var relFills = [];
    try {
      var _elById = {}; for (var ek = 0; ek < elements.length; ek++) _elById[elements[ek].expressID] = elements[ek];
      var _hostOf = new Map(), _fillOf = new Map();
      bomTreeRels.forEach(function (r) { if (r.relType === 'VOIDS') _hostOf.set(r.childId, r.parentId); else if (r.relType === 'FILLS') _fillOf.set(r.parentId, r.childId); });
      _hostOf.forEach(function (hostId, opId) {
        var h = _elById[hostId], og = null;
        try { var ol = ifcApi.GetLine(modelID, opId); og = ol && ol.GlobalId ? ol.GlobalId.value : null; } catch (eO) { og = null; }
        if (!h || !og) return;
        var f = _fillOf.has(opId) ? _elById[_fillOf.get(opId)] : null;
        relFills.push({ opening: og, host: h.guid, filling: f ? f.guid : null, hostClass: h.ifcClass, fillingClass: f ? f.ifcClass : null });
      });
    } catch (eRF) { console.warn('§REL_FILLS_HOST_FAIL ' + eRF.message); }
    console.log('§REL_FILLS_HOST rows=' + relFills.length + ' filled=' + relFills.filter(function (r) { return r.filling; }).length + ' void_only=' + relFills.filter(function (r) { return !r.filling; }).length + ' (D69)');

    console.log('[S220] §ELEMENTS_FOUND count=' + elements.length + ' storeys=' + Object.keys(storeyMap).length);
    console.log('[S252] §ELEM_COLORS icm_mapped=' + Object.keys(_colorMap).length + '/' + elements.length);
    post('progress', 45, 'Found ' + elements.length + ' elements across ' + Object.keys(storeyMap).length + ' storeys');
    post('progress', 50, 'Building 3D shapes — this may take a minute for large buildings...');

    // Phase 4: Tessellate geometry (50-90%)
    // Same pipeline as Java: apply 4x4 transform → compute centroid → re-center at origin
    // Viewer expects: library vertices centered at origin, center_x/y/z = world position
    const geometries = []; // { guid, geomHash, vertices: ArrayBuffer, indices: ArrayBuffer }
    const transforms = []; // { guid, cx, cy, cz, rx, ry, rz }
    let geomDone = 0;
    const geomTotal = elements.length;
    let matCount = 0;

    // §S274: Skip classes that never have renderable geometry — avoids 607 OOM-throw-catch cycles
    // on TerminalMerged.ifc (527 IfcFireSuppressionTerminal + 80 IfcAlarm = ~30s wasted).
    var _SKIP_GEOM = { IfcFireSuppressionTerminal: 1, IfcAlarm: 1, IfcSensor: 1, IfcActuator: 1,
      IfcController: 1, IfcFlowInstrument: 1, IfcProtectiveDeviceTrippingUnit: 1 };
    var _skipCount = 0;

    // §IFC_SURFACE_NAMES: authored finish names (IfcSurfaceStyle per part, IfcMaterial per element) — was dropped (material_name NULL)
    var _sn = null; try { if (self.IfcSurfaceNames) _sn = IfcSurfaceNames.build(ifcApi, WebIFC, modelID); } catch (eSN) { console.warn('§IFC_SURFACE_NAMES_FAIL build ' + eSN.message); }
    for (const el of elements) {
      if (_SKIP_GEOM[el.ifcClass]) { _skipCount++; geomDone++; continue; }
      try {
        // §RVT-HYBRID: an element whose Tag has a direct mesh takes ITS vertices instead of web-ifc's; the slim IFC's own body of it (a
        // stand-in) gives only what it gives today besides vertices: colour and surface-name parts. Everything after the vertices is unchanged.
        var _tag = _hy ? _hy.tagOf[el.expressID] : null, _dm = _tag != null ? _hy.dm[_tag] : null, _dmParts = _dm ? [] : null;
        // HARD FAIL (owner 2026-12-21): its saved mesh was taken out of the IFC and no direct mesh came: the slim body is a stand-in box with an
        // honest-looking label. It is REFUSED through the ONE rule (standin_box.js readerRefused: SavedMeshRefusal 'partial: hybrid_no_direct_mesh'):
        // kept in the DB, Find and counts, never drawn. hybridNoHardFail = the witness's test-only switch (W-RVT-HYBRID Z3) to show the defect it guards.
        if (_hy && !_dm && _tag != null && _hy.tags.has(_tag)) {
          if (_hy.noHardFail) _hy.missing++;
          else { _hy.refused.push(el.guid); console.error('§RVT_HYBRID_REFUSED tag=' + _tag + ' class=' + el.ifcClass + ' (no direct mesh for a saved mesh taken out of the IFC: not drawn)'); }
        }
        var flatMesh = null;
        try { flatMesh = ifcApi.GetFlatMesh(modelID, el.expressID); } catch (eFM) { if (!_dm) throw eFM; }
        // Try all geometries in flatMesh, merge vertices
        var allVerts = [], allIdx = [], vertOffset = 0;
        var bestColor = null;
        var geoCount = flatMesh ? flatMesh.geometries.size() : 0;
        for (let gi = 0; gi < geoCount; gi++) {
          var geo = flatMesh.geometries.get(gi);
          var meshData = ifcApi.GetGeometry(modelID, geo.geometryExpressID);
          var vSize = meshData.GetVertexDataSize();
          var iSize = meshData.GetIndexDataSize();
          if (vSize === 0 || iSize === 0) continue;
          var verts = ifcApi.GetVertexArray(meshData.GetVertexData(), vSize);
          var idx = ifcApi.GetIndexArray(meshData.GetIndexData(), iSize);
          // Extract IfcBoundingBox dimensions (8 verts + 36 indices) before skipping
          if (_dm) {   // §RVT-HYBRID: the stand-in's style only, never its vertices or its box
            if (verts.length / 6 === 8 && idx.length === 36 && geoCount > 1) continue;
            _dmParts.push(geo);
            if (!bestColor && geo.color && geo.color.x !== undefined) bestColor = geo.color;
            continue;
          }
          if (verts.length / 6 === 8 && idx.length === 36) {
            // Extract bbox extents from the 8 box vertices
            var bxs = [], bys = [], bzs = [];
            for (var bvi = 0; bvi < 8; bvi++) {
              bxs.push(verts[bvi * 6]); bys.push(verts[bvi * 6 + 1]); bzs.push(verts[bvi * 6 + 2]);
            }
            el._bboxX = Math.max.apply(null, bxs) - Math.min.apply(null, bxs);
            el._bboxY = Math.max.apply(null, bys) - Math.min.apply(null, bys);
            el._bboxZ = Math.max.apply(null, bzs) - Math.min.apply(null, bzs);
            if (geoCount > 1) continue; // skip box geometry, keep dimensions
          }
          if (_sn) IfcSurfaceNames.addPart(_sn, el.expressID, geo.geometryExpressID, geo.color, idx.length / 3);   // §IFC_SURFACE_NAMES
          var m = geo.flatTransformation;
          var vc = verts.length / 6;
          // Transform vertices: web-ifc Y-up → IFC Z-up
          for (var vi = 0; vi < vc; vi++) {
            var lx = verts[vi * 6], ly = verts[vi * 6 + 1], lz = verts[vi * 6 + 2];
            var wx = m[0]*lx + m[4]*ly + m[8]*lz  + m[12];
            var wy = m[1]*lx + m[5]*ly + m[9]*lz  + m[13];
            var wz = m[2]*lx + m[6]*ly + m[10]*lz + m[14];
            allVerts.push(wx, -wz, wy);
          }
          // Offset indices for merged geometry
          for (var ii = 0; ii < idx.length; ii++) {
            allIdx.push(idx[ii] + vertOffset);
          }
          vertOffset += vc;
          if (!bestColor && geo.color && geo.color.x !== undefined) bestColor = geo.color;
        }
        if (_dm) {
          var _dP = _dm.positions, _dF = _dm.indices, _o = _dm.o;
          for (var dv = 0; dv < _dP.length; dv += 3) allVerts.push(_o[0] + _dP[dv], _o[1] + _dP[dv + 1], _o[2] + _dP[dv + 2]);
          for (var df = 0; df < _dF.length; df++) allIdx.push(_dF[df]);
          if (_sn) _dmParts.forEach(function (g) { IfcSurfaceNames.addPart(_sn, el.expressID, g.geometryExpressID, g.color, _dmParts.length === 1 ? _dF.length / 3 : 0); });   // §IFC_SURFACE_NAMES: the triangles are the direct mesh's
          _hy.used++; _hy.usedTags.add(_tag); _hy.verts += _dP.length / 3; _hy.tris += _dF.length / 3;
        } else if (_hy) _hy.webifc++;
        // S252: If geo.color was white/missing, use material association colour map
        if ((!bestColor || (bestColor.x > 0.95 && bestColor.y > 0.95 && bestColor.z > 0.95)) && _colorMap[el.expressID]) {
          bestColor = _colorMap[el.expressID];
        }
        if (allVerts.length >= 9) {  // at least 3 vertices (1 triangle)
          var vertCount = allVerts.length / 3;
          // Compute centroid
          var sumX = 0, sumY = 0, sumZ = 0;
          for (var vi = 0; vi < vertCount; vi++) {
            sumX += allVerts[vi * 3];
            sumY += allVerts[vi * 3 + 1];
            sumZ += allVerts[vi * 3 + 2];
          }
          var cx = sumX / vertCount, cy = sumY / vertCount, cz = sumZ / vertCount;
          // Re-center at origin
          var positions = new Float32Array(allVerts.length);
          for (var vi = 0; vi < vertCount; vi++) {
            positions[vi * 3]     = allVerts[vi * 3]     - cx;
            positions[vi * 3 + 1] = allVerts[vi * 3 + 1] - cy;
            positions[vi * 3 + 2] = allVerts[vi * 3 + 2] - cz;
          }
          // Content-hash geometry for dedup: identical shapes share one BLOB
          var idxBuf = new Int32Array(allIdx).buffer;
          var hashSrc = new Uint8Array(positions.byteLength + idxBuf.byteLength);
          hashSrc.set(new Uint8Array(positions.buffer), 0);
          hashSrc.set(new Uint8Array(idxBuf), positions.byteLength);
          var h = 0x811c9dc5;
          for (var hi = 0; hi < hashSrc.length; hi++) {
            h ^= hashSrc[hi]; h = Math.imul(h, 0x01000193);
          }
          var h2 = 0x6c62272e;
          for (var hi = hashSrc.length - 1; hi >= 0; hi--) {
            h2 ^= hashSrc[hi]; h2 = Math.imul(h2, 0x01000193);
          }
          var geomHash = (h >>> 0).toString(16).padStart(8,'0') + (h2 >>> 0).toString(16).padStart(8,'0');
          // Compute vertex normals (area-weighted, same algorithm as Three.js)
          var normals = new Float32Array(positions.length);
          var idxArr = new Int32Array(idxBuf);
          for (var fi = 0; fi < idxArr.length; fi += 3) {
            var ia = idxArr[fi], ib = idxArr[fi+1], ic = idxArr[fi+2];
            if (ia >= vertCount || ib >= vertCount || ic >= vertCount) continue;
            var e1x = positions[ib*3] - positions[ia*3],     e1y = positions[ib*3+1] - positions[ia*3+1], e1z = positions[ib*3+2] - positions[ia*3+2];
            var e2x = positions[ic*3] - positions[ia*3],     e2y = positions[ic*3+1] - positions[ia*3+1], e2z = positions[ic*3+2] - positions[ia*3+2];
            var nx = e1y*e2z - e1z*e2y, ny = e1z*e2x - e1x*e2z, nz = e1x*e2y - e1y*e2x;
            for (var ni = 0; ni < 3; ni++) {
              var idx2 = idxArr[fi+ni];
              normals[idx2*3] += nx; normals[idx2*3+1] += ny; normals[idx2*3+2] += nz;
            }
          }
          for (var ni2 = 0; ni2 < vertCount; ni2++) {
            var nnx = normals[ni2*3], nny = normals[ni2*3+1], nnz = normals[ni2*3+2];
            var len = Math.sqrt(nnx*nnx + nny*nny + nnz*nnz);
            if (len > 0) { normals[ni2*3] /= len; normals[ni2*3+1] /= len; normals[ni2*3+2] /= len; }
          }
          geometries.push({
            guid: el.guid,
            geomHash: geomHash,
            vertices: positions.buffer,
            indices: idxBuf,
            normals: normals.buffer,
          });
          // If no IFC bbox was extracted, compute from vertices.
          // Implementing IFC_LARGE_PRIVATE_STRESS_TEST.md §NEXT_SESSION item 2 — Witness: W-BBOX-BIGMESH
          // §BBOX_SCALAR: was three vxs/vys/vzs arrays + Math.max.apply(null, arr). `apply` spreads the
          // whole array onto the call stack AS ARGUMENTS; measured limit 125,570 args (poc_apply_overflow.js),
          // and KUL070 meshes reach 248,782 verts — those threw "Maximum call stack size exceeded" and the
          // element was §GEOM_SKIPped. This is NOT a rare fallback: nothing in this pipeline reads
          // IfcBoundingBox (grep IFCBOUNDINGBOX = 0 in the KUL files; extractIFCtoDB.py and Bonsai's
          // federation_preprocessor both derive AABBs from the geometry pass), so this is the STANDARD
          // path for every import. Single scalar pass: no intermediate arrays, no stack growth, O(n).
          if (!el._bboxX) {
            var _mnx = Infinity, _mny = Infinity, _mnz = Infinity;
            var _mxx = -Infinity, _mxy = -Infinity, _mxz = -Infinity;
            for (var vi2 = 0; vi2 < vertCount; vi2++) {
              var _px = positions[vi2*3], _py = positions[vi2*3+1], _pz = positions[vi2*3+2];
              if (_px < _mnx) _mnx = _px; if (_px > _mxx) _mxx = _px;
              if (_py < _mny) _mny = _py; if (_py > _mxy) _mxy = _py;
              if (_pz < _mnz) _mnz = _pz; if (_pz > _mxz) _mxz = _pz;
            }
            el._bboxX = _mxx - _mnx;
            el._bboxY = _mxy - _mny;
            el._bboxZ = _mxz - _mnz;
            if (vertCount > 125570) {
              console.log('§BBOX_BIGMESH guid=' + el.guid + ' verts=' + vertCount +
                ' bbox=' + el._bboxX.toFixed(2) + 'x' + el._bboxY.toFixed(2) + 'x' + el._bboxZ.toFixed(2) +
                ' (over the 125,570 apply-limit that used to §GEOM_SKIP this element)');
            }
          }
          transforms.push({ guid: el.guid, cx: cx, cy: cy, cz: cz, rx: 0, ry: 0, rz: 0,
            bx: el._bboxX, by: el._bboxY, bz: el._bboxZ });
          if (bestColor) {
            // S252: Don't store pure white — it means web-ifc couldn't resolve the style
            var _isWhite = bestColor.x > 0.99 && bestColor.y > 0.99 && bestColor.z > 0.99;
            if (!_isWhite) {
              el.material = bestColor.x.toFixed(3) + ',' + bestColor.y.toFixed(3) + ',' + bestColor.z.toFixed(3) + ',' + bestColor.w.toFixed(3);
              matCount++;
            }
          }
        }
      } catch(e) {
        console.log('[S220] §GEOM_SKIP guid=' + el.guid + ' class=' + el.ifcClass + ' err=' + (e.message || e));
      }

      geomDone++;
      if (geomDone % 50 === 0 || geomDone === geomTotal) {
        const pct = 50 + Math.floor((geomDone / geomTotal) * 40);
        post('progress', pct, 'Building 3D shapes — ' + geomDone + ' of ' + geomTotal + ' done...');
      }
    }

    // Ghost admission: elements without geometry are BOM containers (IfcCurtainWall, IfcStair).
    // They have no spatial representation — don't write them to elements_meta.
    const geomGuids = new Set(geometries.map(g => g.guid));
    const ghosts = elements.filter(el => !geomGuids.has(el.guid));
    const renderableElements = elements.filter(el => geomGuids.has(el.guid));
    if (ghosts.length) {
      const ghostSummary = {};
      ghosts.forEach(g => { ghostSummary[g.ifcClass] = (ghostSummary[g.ifcClass] || 0) + 1; });
      console.log('[S220] §GHOST_ADMISSION skipped=' + ghosts.length +
        ' classes=' + JSON.stringify(ghostSummary) +
        ' (no geometry → not a spatial element)');
    }
    const skipped = elements.length - geometries.length;
    if (_sn) { try { for (const el of elements) { var _r = IfcSurfaceNames.resolve(_sn, el.expressID); el.matName = _r.matName; el.surfParts = _r.parts; } console.log(IfcSurfaceNames.statsLine(_sn, elements)); } catch (eSN) { console.warn('§IFC_SURFACE_NAMES_FAIL resolve ' + eSN.message); } }
    if (_skipCount) console.log('[S220] §GEOM_FAST_SKIP classes=' + Object.keys(_SKIP_GEOM).join(',') + ' count=' + _skipCount + ' (no GetFlatMesh call — saves OOM cycles)');
    if (_hy) {
      var _unclaimed = 0; for (var _k in _hy.dm) if (!_hy.usedTags.has(_k)) _unclaimed++;
      var _heap = (typeof performance !== 'undefined' && performance.memory) ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null;
      (_hy.refused.length || _hy.missing ? console.error : console.log)('§RVT_HYBRID leg=import direct_meshes=' + Object.keys(_hy.dm).length + ' stripped=' + _hy.tags.size + ' used=' + _hy.used + ' missing=' + _hy.missing + ' refused=' + _hy.refused.length + ' unclaimed=' + _unclaimed +
        ' web_ifc_elements=' + _hy.webifc + ' ifc_mb=' + (data.byteLength / 1048576).toFixed(1) + ' direct_verts=' + _hy.verts + ' direct_tris=' + _hy.tris +
        ' secs_geometry=' + ((Date.now() - _hy.t0) / 1000).toFixed(1) + ' heap_mb=' + _heap + ' verdict=' + (_hy.missing || _hy.refused.length ? 'FAIL' : (_hy.used ? 'PASS' : 'INCONCLUSIVE')) + (_hy.noHardFail ? ' hard_fail=OFF(test only)' : ''));
    }
    console.log('[S220] §GEOM_SUMMARY elements=' + elements.length + ' renderable=' + renderableElements.length + ' ghosts=' + ghosts.length + ' materials=' + matCount);

    post('progress', 92, 'Building database — almost done...');

    // Phase 5: Build sql.js databases (90-100%)
    // We send raw data back to main thread — it builds sql.js DBs there
    // (sql.js WASM can't run in all workers easily)
    const discCounts = {};
    const flowTermSplit = {}; // §FLOWTERM-NOTE: how the abstract IfcFlowTerminal catch-all was split
    for (const el of renderableElements) {
      discCounts[el.discipline] = (discCounts[el.discipline] || 0) + 1;
      if (el.ifcClass === 'IfcFlowTerminal') flowTermSplit[el.discipline] = (flowTermSplit[el.discipline] || 0) + 1;
    }
    // §IMPORT_DISC (user "harden Drop-IFC to note on discipline"): discipline is NOT carried in the
    // IFC — we INFER it from the IFC class (+ element name for the abstract IfcFlowTerminal). Note the
    // full tally so a dropped model's discipline split is auditable from the log.
    var _discStr = Object.keys(discCounts).sort(function (a, b) { return discCounts[b] - discCounts[a]; })
      .map(function (d) { return d + '=' + discCounts[d]; }).join(' ');
    console.log('[FLOWTERM] §IMPORT_DISC ' + _discStr);
    // §IMPORT_FLOWTERM_SPLIT: show how the ambiguous IfcFlowTerminal supertype was disambiguated by
    // name. MEP-kept = the name had no FP/ELEC/ACMV/PLB keyword → the residual catch-all to review (this
    // is the leak the refine narrows: sprinkler→FP, light→ELEC, diffuser→ACMV, sanitary→PLB).
    var _ftKeys = Object.keys(flowTermSplit);
    if (_ftKeys.length) {
      console.log('[FLOWTERM] §IMPORT_FLOWTERM_SPLIT IfcFlowTerminal→ ' +
        _ftKeys.sort().map(function (d) { return d + '=' + flowTermSplit[d]; }).join(' ') +
        (flowTermSplit.MEP ? '  (MEP=' + flowTermSplit.MEP + ' kept — name had no discipline keyword, review)' : ' (all name-resolved)'));
    }

    const storeys = [...new Set(renderableElements.map(e => e.storey))].sort();

    // §UNITS v3 (2026-10-04, CIVIL_HIGHWAY_JELAPANG.md §A): web-ifc (0.0.77) bakes the file's declared
    // length unit into flatTransformation, so every element arrives HERE in metres — measured: a MILLI
    // house 16.9 m, a MILLI hospital 101.5 m, a METRE highway 2050.4 m. The old v2 rule
    // ("span > 1500 ⇒ mm ⇒ ×0.001") therefore never fired on a building and only fired on a genuinely
    // >1.5 km metre model, crushing it 1000× (JELAPANG road: 2 km → 2 m). Removed — no rescale here.
    //   Still: any axis whose coordinates sit > 10 km from origin ⇒ georeferenced ⇒ REBASE that axis
    //   to a local origin (whole-metre offset, recorded in project_metadata as georef_offset_*).
    if (!self.GeorefFrame) throw new Error('§GEOREF unavailable: common/georef_frame.js did not load; refusing to import without the shared rebase rule');
    var autoScale = 1.0;
    var georefOffset = [0, 0, 0];
    if (transforms.length > 0) {
      // §ONE-FRAME: the per-axis >10 km test, the whole-metre offset, the federation pin and the >1 km disagreement fallback live in common/georef_frame.js (prompts/MODELLER_ONE_FRAME.md §2)
      var _cbg = {}; elements.forEach(function (x) { _cbg[x.guid] = x.ifcClass; });
      var _pinRows = self.GeorefFrame.pinInput(transforms, _cbg);   // §2a: the SAME rows the open route ranges over (common/georef_frame.js owns the set)
      console.log('§GEOREF_PIN_INPUT route=import rows=' + _pinRows.length + ' of ' + transforms.length);
      var _rg = self.GeorefFrame.range(_pinRows), _minC = _rg.min, _maxC = _rg.max, _span = _rg.span;
      var _pin = self.GeorefFrame.pin(_minC, _maxC, e.data.forceGeorefOffset);   // the ONE rebase rule (common/georef_frame.js; shared with the Modeller open route)
      georefOffset = _pin.offset;
      self.GeorefFrame.logLines('import', filename, _pin).forEach(function (l) { console.log(l); });
      self.GeorefFrame.rebase(transforms, georefOffset);
      console.log('[S220] §UNITS_V3 span=' + _span.toFixed(1) + 'm autoScale=1 (web-ifc normalised to metres; no span rescale)');
    } else {
      console.log('[S220] §UNITS_V3 span=n/a autoScale=1 (no transforms) INCONCLUSIVE');
    }

    // §SITE_IDENTITY (2026-07-12): read this file's own IfcSite GlobalId + raw placement, scaled
    // to metres. A federated drop's files each re-serialize the SAME real-world IfcSite (identical
    // GlobalId) — if one file's copy of that entity disagrees with its siblings' (e.g. a zeroed
    // placement where siblings carry the real map base, JKR's CW file), that's a source-file
    // authoring defect, not a guess: the orchestrator can detect it by GUID match across files in
    // the same drop and correct it using the sibling files' own (already-extracted, real) value —
    // general to any file/discipline, not specific to any one project.
    //
    // NOTE: raw ifcApi.GetLine() entity values (IfcCartesianPoint.Coordinates) are the DECLARED
    // unit as literally written in the STEP file — NOT auto-normalised the way GetFlatMesh()'s
    // flatTransformation is. So `autoScale` (derived from already-normalised element transforms)
    // is the WRONG factor here — verified live: using it left siteLocation ~1000x too large,
    // producing a >270,000,000m "correction". Read the file's own declared LENGTHUNIT directly.
    var _lengthUnitScale = 1;
    try {
      var _siUnits = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCSIUNIT);
      for (var _ui = 0; _ui < _siUnits.size(); _ui++) {
        var _u = ifcApi.GetLine(modelID, _siUnits.get(_ui));
        if (_u.UnitType && _u.UnitType.value === 'LENGTHUNIT') {
          var _prefix = _u.Prefix && _u.Prefix.value;
          var _prefixScale = { EXA:1e18, PETA:1e15, TERA:1e12, GIGA:1e9, MEGA:1e6, KILO:1e3, HECTO:1e2, DECA:10,
            DECI:0.1, CENTI:0.01, MILLI:0.001, MICRO:1e-6, NANO:1e-9, PICO:1e-12, FEMTO:1e-15, ATTO:1e-18 };
          _lengthUnitScale = _prefix && _prefixScale[_prefix] ? _prefixScale[_prefix] : 1;
          break;
        }
      }
    } catch (unitErr) { /* default to 1 (metres) */ }

    var siteGuid = null, siteLocation = null;
    try {
      var siteIds = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCSITE);
      if (siteIds.size() > 0) {
        var _site = ifcApi.GetLine(modelID, siteIds.get(0));
        siteGuid = _site.GlobalId && _site.GlobalId.value;
        if (_site.ObjectPlacement && _site.ObjectPlacement.value != null) {
          var _lp = ifcApi.GetLine(modelID, _site.ObjectPlacement.value);
          if (_lp && _lp.RelativePlacement && _lp.RelativePlacement.value != null) {
            var _rp = ifcApi.GetLine(modelID, _lp.RelativePlacement.value);
            if (_rp && _rp.Location && _rp.Location.value != null) {
              var _loc = ifcApi.GetLine(modelID, _rp.Location.value);
              if (_loc && _loc.Coordinates && _loc.Coordinates.length >= 3) {
                siteLocation = [
                  (_loc.Coordinates[0]._representationValue || 0) * _lengthUnitScale,
                  (_loc.Coordinates[1]._representationValue || 0) * _lengthUnitScale,
                  (_loc.Coordinates[2]._representationValue || 0) * _lengthUnitScale,
                ];
              }
            }
          }
        }
        console.log('[S220] §SITE_IDENTITY guid=' + siteGuid + ' lengthUnitScale=' + _lengthUnitScale +
          ' location=(' + (siteLocation ? siteLocation.join(',') : 'n/a') + ')');
      }
    } catch (siteErr) {
      console.log('[S220] §SITE_IDENTITY_ERROR ' + siteErr.message);
    }

    // ── §GEOREF (prompts/GEOREF_SUNPATH_COMPASS.md §2/§3.2) — Witness: W-GEOREF-ANGLE ─────────
    // Implementing GEOREF_SUNPATH_COMPASS.md §3.2. This path wrote NO georef at all: before this,
    // import_db_builder.js's project_metadata INSERT carried only project_name/import_date/
    // building_name/source_uri, so a browser-imported building had no `true_north_angle` row and
    // streaming.js's §TRUE_NORTH read fell through to its 0 default — the CLI path at least wrote
    // a (stubbed) key; this one did not exist.
    //
    // ⚠ NOT the same mechanism as §GEOREF_REBASE above. That one subtracts a large coordinate
    // magnitude to bring geometry back to a local origin and carries no lat/long at all. These
    // are the site's real map coordinates and the model's real rotation. Both can be present,
    // neither substitutes for the other.
    //
    // ⚠ SIGN — the one thing in here that a plausible-looking implementation gets backwards.
    // TrueNorth points at true north IN MODEL COORDINATES, so true north sits at model-bearing
    // atan2(tx, ty). The two consumers want the OPPOSITE angle: the bearing of MODEL north
    // measured from TRUE north, because sitecam.js:81 does `heading - trueNorthAngle` on a true
    // bearing and walk.js:275 rotates an east/north displacement into model X/Y. So the stored
    // value is atan2(-tx, ty) in DEGREES. Cross-checked against the Python extractor
    // (DAGCompiler/python/extractIFCtoDB.py `extract_georef`, same formula, same units) so the
    // two import paths can never disagree about which way a building faces.
    var georef = {
      trueNorthAngle: 0, trueNorthSource: 'default_zero',
      latitude: null, longitude: null, elevationM: null, latLongSource: 'unknown'
    };
    // §ONE-FRAME: the site facts are read by common/georef_frame.js (the same reader the Modeller open route calls); it also logs the §GEOREF line.
    var georef = self.GeorefFrame.readSite(ifcApi, modelID, WebIFC, _lengthUnitScale, function (l) { console.log(l); });
    console.log('[S220] §GEOM_DONE elements=' + elements.length + ' withGeometry=' + geometries.length + ' skipped=' + (elements.length - geometries.length) + ' withMaterial=' + matCount);
    post('progress', 95, 'Packaging results...');

    // ── 4D extraction (if present) ──────────────────────────────────────────
    // Implementing 4D_CAPTURE_AND_FALLBACK.md T1/T1b — Witness W-CAPTURE / W-VOCAB.
    // Dual-direction task↔element links (IfcRelAssignsToProduct is the Hospital/Bonsai fix).
    // Widened (§5.2): CPM dates, float, is_critical, WBS (wbs_parent+is_summary), calendar.
    // ifcApi + modelID are still valid here (S274: this worker never calls CloseModel).
    var schedules = [], tasks = [], taskSequences = [], taskElements = [], calendars = [];
    try {
      var schedIds = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCWORKSCHEDULE);
      for (var sci = 0; sci < schedIds.size(); sci++) {
        try {
          var sch = ifcApi.GetLine(modelID, schedIds.get(sci));
          schedules.push({
            id: sch.GlobalId ? sch.GlobalId.value : 'SCHED_' + sci,
            name: sch.Name ? sch.Name.value : 'Schedule ' + sci,
            status: sch.Status ? sch.Status.value : null,
            created: sch.CreationDate ? sch.CreationDate.value : null,
          });
        } catch(e) {}
      }
    } catch(e) {}

    // WBS hierarchy (§5.2): IfcRelNests parent→children. wbs_parent (parent GUID) +
    // is_summary (a task that HAS children — NOT reliable from PredefinedType, per W-VOCAB).
    var _childToParentEx = {}, _hasKids = {};
    try {
      var nestIds = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCRELNESTS);
      for (var ni = 0; ni < nestIds.size(); ni++) {
        try {
          var nst = ifcApi.GetLine(modelID, nestIds.get(ni));
          var parentEx = nst.RelatingObject ? nst.RelatingObject.value : null;
          if (parentEx == null || !nst.RelatedObjects) continue;
          _hasKids[parentEx] = true;
          for (var nj = 0; nj < nst.RelatedObjects.length; nj++) {
            var kidEx = nst.RelatedObjects[nj] ? nst.RelatedObjects[nj].value : null;
            if (kidEx != null) _childToParentEx[kidEx] = parentEx;
          }
        } catch(e) {}
      }
    } catch(e) {}

    var _exToGuid = {};
    try {
      var taskIds = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCTASK);
      for (var tki = 0; tki < taskIds.size(); tki++) {
        try {
          var _ex = taskIds.get(tki);
          var tsk = ifcApi.GetLine(modelID, _ex);
          var taskTime = tsk.TaskTime ? ifcApi.GetLine(modelID, tsk.TaskTime.value) : null;
          var _guid = tsk.GlobalId ? tsk.GlobalId.value : 'TASK_' + tki;
          _exToGuid[_ex] = _guid;
          tasks.push({
            _ex: _ex,
            id: _guid,
            name: tsk.Name ? tsk.Name.value : 'Task ' + tki,
            predefinedType: tsk.PredefinedType ? tsk.PredefinedType.value : null,
            // EXTRACT VERBATIM — ISO-8601 durations/floats ("P15D"/"P0D"); never re-derive (PRIME RULE).
            scheduleStart: taskTime && taskTime.ScheduleStart ? taskTime.ScheduleStart.value : null,
            scheduleFinish: taskTime && taskTime.ScheduleFinish ? taskTime.ScheduleFinish.value : null,
            scheduleDuration: taskTime && taskTime.ScheduleDuration ? taskTime.ScheduleDuration.value : null,
            earlyStart: taskTime && taskTime.EarlyStart ? taskTime.EarlyStart.value : null,
            earlyFinish: taskTime && taskTime.EarlyFinish ? taskTime.EarlyFinish.value : null,
            lateStart: taskTime && taskTime.LateStart ? taskTime.LateStart.value : null,
            lateFinish: taskTime && taskTime.LateFinish ? taskTime.LateFinish.value : null,
            freeFloat: taskTime && taskTime.FreeFloat ? taskTime.FreeFloat.value : null,
            totalFloat: taskTime && taskTime.TotalFloat ? taskTime.TotalFloat.value : null,
            isCritical: (taskTime && taskTime.IsCritical != null) ? (taskTime.IsCritical.value ? 1 : 0) : null,
            status: tsk.Status ? tsk.Status.value : null,
          });
        } catch(e) {}
      }
    } catch(e) {}
    for (var twi = 0; twi < tasks.length; twi++) {
      var _pex = _childToParentEx[tasks[twi]._ex];
      tasks[twi].wbsParent = (_pex != null && _exToGuid[_pex]) ? _exToGuid[_pex] : null;
      tasks[twi].isSummary = _hasKids[tasks[twi]._ex] ? 1 : 0;
    }

    try {
      var seqIds = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCRELSEQUENCE);
      for (var sqi = 0; sqi < seqIds.size(); sqi++) {
        try {
          var sq = ifcApi.GetLine(modelID, seqIds.get(sqi));
          var pred = sq.RelatingProcess ? ifcApi.GetLine(modelID, sq.RelatingProcess.value) : null;
          var succ = sq.RelatedProcess ? ifcApi.GetLine(modelID, sq.RelatedProcess.value) : null;
          if (pred && succ) {
            taskSequences.push({
              predId: pred.GlobalId ? pred.GlobalId.value : null,
              succId: succ.GlobalId ? succ.GlobalId.value : null,
              type: sq.SequenceType ? sq.SequenceType.value : 'FINISH_START',
              lag: sq.TimeLag ? (parseFloat(sq.TimeLag.value) || 0) : 0,
            });
          }
        } catch(e) {}
      }
    } catch(e) {}

    // Work calendar (§5.2): thin {name, recurrence_type, raw} carrier. Conversion DEFERRED
    // (round-the-clock for now) — capture the carrier so a later Settings option can use it.
    try {
      var calIds = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCWORKCALENDAR);
      for (var cIx = 0; cIx < calIds.size(); cIx++) {
        try {
          var cal = ifcApi.GetLine(modelID, calIds.get(cIx));
          var calName = cal.Name ? cal.Name.value : null;
          var wts = cal.WorkingTimes ? (Array.isArray(cal.WorkingTimes) ? cal.WorkingTimes : [cal.WorkingTimes]) : [];
          var wtName = null, recType = null;
          if (wts.length) {
            try {
              var wkt = ifcApi.GetLine(modelID, wts[0].value);
              wtName = wkt.Name ? wkt.Name.value : null;
              if (wkt.RecurrencePattern) {
                var rp = ifcApi.GetLine(modelID, wkt.RecurrencePattern.value);
                recType = (rp && rp.RecurrenceType) ? rp.RecurrenceType.value : null;
              }
            } catch(e) {}
          }
          calendars.push({
            name: wtName || calName,
            recurrenceType: recType,
            raw: JSON.stringify({ calendarName: calName, workingTimeName: wtName, recurrenceType: recType, workingTimes: wts.length }),
          });
        } catch(e) {}
      }
    } catch(e) {}

    // task→element links — read BOTH directions, dedupe on taskId|guid
    var _seenTE = {};
    var _pushTE = function(taskId, guid) {
      if (!taskId || !guid) return;
      var k = taskId + '|' + guid;
      if (_seenTE[k]) return;
      _seenTE[k] = 1;
      taskElements.push({ taskId: taskId, guid: guid });
    };
    // Direction 1 — IfcRelAssignsToProcess: RelatingProcess=task, RelatedObjects=elements
    try {
      var assignIds = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCRELASSIGNSTOPROCESS);
      for (var apx = 0; apx < assignIds.size(); apx++) {
        try {
          var asg = ifcApi.GetLine(modelID, assignIds.get(apx));
          var process = asg.RelatingProcess ? ifcApi.GetLine(modelID, asg.RelatingProcess.value) : null;
          if (process && process.GlobalId && asg.RelatedObjects) {
            var taskGuid = process.GlobalId.value;
            for (var aj = 0; aj < asg.RelatedObjects.length; aj++) {
              try {
                var obj = ifcApi.GetLine(modelID, asg.RelatedObjects[aj].value);
                if (obj && obj.GlobalId) _pushTE(taskGuid, obj.GlobalId.value);
              } catch(e) {}
            }
          }
        } catch(e) {}
      }
    } catch(e) {}
    // Direction 2 — IfcRelAssignsToProduct: RelatingProduct=element, RelatedObjects=tasks (Bonsai)
    try {
      var prodIds = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCRELASSIGNSTOPRODUCT);
      for (var pri = 0; pri < prodIds.size(); pri++) {
        try {
          var rpr = ifcApi.GetLine(modelID, prodIds.get(pri));
          var product = rpr.RelatingProduct ? ifcApi.GetLine(modelID, rpr.RelatingProduct.value) : null;
          if (product && product.GlobalId && rpr.RelatedObjects) {
            var elemGuid = product.GlobalId.value;
            for (var pj = 0; pj < rpr.RelatedObjects.length; pj++) {
              try {
                var tobj = ifcApi.GetLine(modelID, rpr.RelatedObjects[pj].value);
                if (tobj && tobj.GlobalId) _pushTE(tobj.GlobalId.value, elemGuid);
              } catch(e) {}
            }
          }
        } catch(e) {}
      }
    } catch(e) {}

    if (schedules.length || tasks.length) {
      console.log('§4D_FOUND schedules=' + schedules.length + ' tasks=' + tasks.length + ' sequences=' + taskSequences.length + ' taskElements=' + taskElements.length);
      // T1b W-VOCAB witness — widened fields populated at the §5.2 evidence rates.
      var _cnt4d = function(f) { var n = 0; for (var z = 0; z < tasks.length; z++) if (tasks[z][f] != null) n++; return n; };
      var _nSummary = 0; for (var z2 = 0; z2 < tasks.length; z2++) if (tasks[z2].isSummary) _nSummary++;
      console.log('§4D_WIDE earlyStart=' + _cnt4d('earlyStart') + ' totalFloat=' + _cnt4d('totalFloat') +
        ' isCritical=' + _cnt4d('isCritical') + ' wbsParent=' + _cnt4d('wbsParent') +
        ' summary=' + _nSummary + ' calendars=' + calendars.length);
    } else {
      console.log('§4D_NONE no scheduling data in this IFC');
    }

    // §IMPORT_SPACES (prompts/IMPORT_KEEPS_IFCSPACE.md): the file's real rooms as DATA, never as render elements
    // (still excluded from PRODUCT_TYPES above). Same frame as `transforms`, same table shape as the offline extractor.
    var spaces = [], spaceProps = [];
    (function () { try {   // own scope: this file reuses short var names across one long function
      var _spT0 = Date.now(), _spIds = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCSPACE), _spParent = {}, _spGuid = {}, _spBox = 0, _spOl = 0, _spOlRefused = 0;
      var _idOf = function (o) { return o && o.value != null ? o.value : o; };
      var _txt = function (o) { return o && o.value != null ? String(o.value) : null; };
      if (_spIds.size() > 0) {
        bomTreeRels.forEach(function (r) { if (r.relType === 'AGGREGATES' && storeyMap[r.parentId]) _spParent[r.childId] = storeyMap[r.parentId]; });
        for (var _si = 0; _si < _spIds.size(); _si++) {
          var _spId = _spIds.get(_si), _sp = ifcApi.GetLine(modelID, _spId), _guid = _txt(_sp.GlobalId);
          if (!_guid) continue;
          _spGuid[_spId] = _guid;
          var _row = { guid: _guid, name: _txt(_sp.Name) || _txt(_sp.LongName), longName: _txt(_sp.LongName), objectType: _txt(_sp.ObjectType),
            predefinedType: _txt(_sp.PredefinedType), storey: _spParent[_spId] || null, cx: null, cy: null, cz: null, sx: null, sy: null, sz: null };
          try {
            var _fm = ifcApi.GetFlatMesh(modelID, _spId), _mn = [Infinity, Infinity, Infinity], _mx = [-Infinity, -Infinity, -Infinity], _gn = _fm.geometries.size();
            var _olP = [], _olI = [];   // §ROOM-OUTLINE: the same world vertices (minus georefOffset) + the triangles, for the footprint
            for (var _gi = 0; _gi < _gn; _gi++) {
              var _ge = _fm.geometries.get(_gi), _md = ifcApi.GetGeometry(modelID, _ge.geometryExpressID), _vs = _md.GetVertexDataSize();
              if (_vs) {
                var _vv = ifcApi.GetVertexArray(_md.GetVertexData(), _vs), _tm = _ge.flatTransformation, _vb = _olP.length / 3;
                for (var _vi = 0; _vi + 5 < _vv.length; _vi += 6) {
                  var _lx = _vv[_vi], _ly = _vv[_vi + 1], _lz = _vv[_vi + 2];
                  var _w = [_tm[0]*_lx + _tm[4]*_ly + _tm[8]*_lz + _tm[12], -(_tm[2]*_lx + _tm[6]*_ly + _tm[10]*_lz + _tm[14]), _tm[1]*_lx + _tm[5]*_ly + _tm[9]*_lz + _tm[13]];
                  for (var _a = 0; _a < 3; _a++) { if (_w[_a] < _mn[_a]) _mn[_a] = _w[_a]; if (_w[_a] > _mx[_a]) _mx[_a] = _w[_a]; }
                  _olP.push(_w[0] - georefOffset[0], _w[1] - georefOffset[1], _w[2] - georefOffset[2]);
                }
                try { var _ix = ifcApi.GetIndexArray(_md.GetIndexData(), _md.GetIndexDataSize()); for (var _ii = 0; _ii < _ix.length; _ii++) _olI.push(_ix[_ii] + _vb); } catch (eIx) { /* no triangles: box only */ }
              }
              if (_md.delete) _md.delete();
            }
            if (_mn[0] !== Infinity) {
              _row.cx = (_mn[0] + _mx[0]) / 2 - georefOffset[0]; _row.cy = (_mn[1] + _mx[1]) / 2 - georefOffset[1]; _row.cz = (_mn[2] + _mx[2]) / 2 - georefOffset[2];
              _row.sx = _mx[0] - _mn[0]; _row.sy = _mx[1] - _mn[1]; _row.sz = _mx[2] - _mn[2]; _spBox++;
              // §ROOM-OUTLINE (prompts/IMPORT_KEEPS_IFCSPACE.md §ROOM-OUTLINE): the footprint the file states, from these same triangles
              if (self.RoomOutline) {
                var _ol = self.RoomOutline.fromTriangles(_olP, _olI);
                if (_ol && self.RoomOutline.matchesBox(_ol, _row.cx, _row.cy, _row.sx, _row.sy)) { _row.outline = JSON.stringify(_ol); _spOl++; }
                else _spOlRefused++;
              }
            }
          } catch (eSpMesh) { /* a space with no usable shape keeps a NULL box, as the extractor does */ }
          spaces.push(_row);
        }
        var _pr = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCRELDEFINESBYPROPERTIES), _pv = {};
        for (var _pi = 0; _pi < _pr.size(); _pi++) {
          try {
            var _rl = ifcApi.GetLine(modelID, _pr.get(_pi)), _ob = (_rl.RelatedObjects || []).map(function (o) { return _spGuid[_idOf(o)]; }).filter(Boolean);
            if (!_ob.length || !_rl.RelatingPropertyDefinition) continue;
            var _did = _idOf(_rl.RelatingPropertyDefinition);
            if (_pv[_did] === undefined) {
              _pv[_did] = [];
              var _set = ifcApi.GetLine(modelID, _did);
              if (_set && _txt(_set.Name) === 'Pset_SpaceCommon' && _set.HasProperties) {
                _set.HasProperties.forEach(function (h) {
                  var _one = ifcApi.GetLine(modelID, _idOf(h)), _val = _one && _one.NominalValue && _one.NominalValue.value;
                  if (_val != null && String(_val).trim() !== '') _pv[_did].push([_txt(_one.Name) || '', String(_val).trim()]);
                });
              }
            }
            _ob.forEach(function (g) { _pv[_did].forEach(function (nv) { spaceProps.push([g, 'Pset_SpaceCommon', nv[0], nv[1]]); }); });
          } catch (ePr) { /* skip */ }
        }
      }
      console.log('§IMPORT_SPACES file=' + filename + ' spaces=' + spaces.length + ' withBox=' + _spBox + ' outlines=' + _spOl + ' boxOnly=' + (spaces.length - _spOl) + (self.RoomOutline ? '' : ' (common/room_outline.js not loaded: no outlines)') + (_spOlRefused ? ' outlineRefused=' + _spOlRefused : '') + ' props=' + spaceProps.length + ' ms=' + (Date.now() - _spT0) + (spaces.length ? '' : ' VACUOUS — no IfcSpace in this file'));
    } catch (spErr) { console.warn('§IMPORT_SPACES_ERR ' + spErr.message); } })();

    // §CIVIL_PSETS (bim-compiler prompts/CIVIL_HIGHWAY_JELAPANG.md §S P-1 / §E.2): property labels for CIVIL
    // discipline files only — a civil set carries its identity in psets (JKR DAK: 01_Component_Name MAINLINE /
    // ROAD J2A…, 15_Name TRAFFIC SIGNAL, 16_Name + 17_Code sign codes, 02_Type + 03_Dimension drain sizes) while its
    // element Name is a generic 'IfcBuildingElementProxy_<id>'. Building files are NOT read here (Revit sets carry
    // dozens of props per element — that cost is a separate, measured decision) → building imports unchanged.
    // One pass over IfcRelDefinesByProperties; property lines cached per pset; only non-empty single values kept.
    var psets = [];
    var _psDisc = discFromFilename(filename);
    // §RVT-ROUNDTRIP-TOUR T-G7 (bim-compiler MODELLER_MASTER — W-RVT-REOPEN): a file converted from a .rvt names the pset RvtSavedParameters in its
    // header (viewer/rvt_saved_params.js): then this same pass runs and keeps ONLY that pset (the reader's Mark / Comments); any other file is unchanged.
    var _psRvt = /FILE_DESCRIPTION\([^;]*RvtSavedParameters/.test(new TextDecoder('latin1').decode(data.subarray(0, 4096)));
    if ((_psDisc && CIVIL_DISCS.indexOf(_psDisc) >= 0) || _psRvt) {
      var _psT0 = Date.now(), _psRels = 0, _psSets = 0, _guidOfId = {}, _psCache = {};
      renderableElements.forEach(function (e) { _guidOfId[e.expressID] = e.guid; });
      try {
        var _rels = ifcApi.GetLineIDsWithType(modelID, WebIFC.IFCRELDEFINESBYPROPERTIES);
        for (var _ri = 0; _ri < _rels.size(); _ri++) {
          var _rel = ifcApi.GetLine(modelID, _rels.get(_ri)); _psRels++;
          var _objs = (_rel.RelatedObjects || []).map(function (o) { return _guidOfId[o.value != null ? o.value : o]; }).filter(Boolean);
          if (!_objs.length || !_rel.RelatingPropertyDefinition) continue;
          var _pid = _rel.RelatingPropertyDefinition.value != null ? _rel.RelatingPropertyDefinition.value : _rel.RelatingPropertyDefinition;
          var _vals = _psCache[_pid];
          if (!_vals) {
            _vals = [];
            var _ps = ifcApi.GetLine(modelID, _pid);
            if (_ps && _ps.HasProperties) {
              _psSets++;
              var _psName = (_ps.Name && _ps.Name.value) || '';
              var _psSkip = _psRvt && !(_psDisc && CIVIL_DISCS.indexOf(_psDisc) >= 0) && _psName !== 'RvtSavedParameters' && _psName !== 'RvtElementRecordGeometry';   // a .rvt-converted file: those psets only
              var _psOnly = _psRvt && _psName === 'RvtElementRecordGeometry' ? ['BodySource', 'SavedMeshRefusal'] : null;   // §RVT-REFUSE-STANDIN: the reader's own body tags, two names only
              if (!_psSkip) _ps.HasProperties.forEach(function (h) {
                var _pr = ifcApi.GetLine(modelID, h.value != null ? h.value : h);
                if (_psOnly && _psOnly.indexOf((_pr && _pr.Name && _pr.Name.value) || '') < 0) return;
                var _v = _pr && _pr.NominalValue && _pr.NominalValue.value;
                if (_v == null) return;
                _v = String(_v).trim();
                if (!_v || _v === '-' || _v === '.') return;
                _vals.push([_psName, (_pr.Name && _pr.Name.value) || '', _v]);
              });
            }
            _psCache[_pid] = _vals;
          }
          for (var _oi = 0; _oi < _objs.length; _oi++) for (var _vi = 0; _vi < _vals.length; _vi++) psets.push([_objs[_oi], _vals[_vi][0], _vals[_vi][1], _vals[_vi][2]]);
        }
      } catch (psErr) { console.warn('§CIVIL_PSETS_ERR ' + psErr.message); }
      if (_psRvt) console.log('§RVT_PSETS file=' + filename + ' kept=' + psets.length + ' (pset RvtSavedParameters + RvtElementRecordGeometry BodySource/SavedMeshRefusal)');
      console.log('§CIVIL_PSETS file=' + filename + ' disc=' + _psDisc + ' rels=' + _psRels + ' psets=' + _psSets +
        ' values=' + psets.length + ' ms=' + (Date.now() - _psT0) + (psets.length ? '' : ' VACUOUS — no non-empty property values'));
    }

    // §RVT-HYBRID hard fail: a refused element's SavedMeshRefusal names why, so the ONE refusal rule (standin_box.js) refuses it in both apps
    if (_hy && _hy.refused.length) {
      var _rfSet = new Set(_hy.refused);
      psets = psets.filter(function (r) { return !(_rfSet.has(r[0]) && r[1] === 'RvtElementRecordGeometry' && r[2] === 'SavedMeshRefusal'); });
      _hy.refused.forEach(function (g) { psets.push([g, 'RvtElementRecordGeometry', 'SavedMeshRefusal', 'partial: hybrid_no_direct_mesh']); });
      console.error('§RVT_HYBRID_REFUSED summary refused=' + _hy.refused.length + ' (pset SavedMeshRefusal = partial: hybrid_no_direct_mesh; the §RVT-REFUSE-STANDIN rule refuses them, the red card counts them)');
    }
    // §IFC_STOREYS (bim-compiler MODELLER_MASTER §G3 SPEC): the file's own storey elevations, by its own unit, in the geometry frame.
    var _declaredStoreys = [];
    try {
      if (self.IfcDeclaredStoreys) {
        var _ds = self.IfcDeclaredStoreys.read(ifcApi, modelID, WebIFC, normalizeStorey, georefOffset[2]);
        _declaredStoreys = _ds.rows;
        console.log('§IFC_STOREYS file=' + filename + ' unitScale=' + _ds.scale + ' rows=' + _ds.rows.length + ' skipped=' + _ds.skipped + ' referencePlanes=' + _ds.refPlanes + (_ds.rows.length ? '' : ' VACUOUS — no storey declares an elevation'));
      }
    } catch (dsErr) { console.warn('§IFC_STOREYS_ERR ' + dsErr.message); }

    // §IFC-GRID (§4.2a): the file's stated grid, in this route's element_transforms frame (metres, minus the whole-metre rebase just applied to the centres)
    var _gridRows = [];
    try {
      if (self.IfcGridRead) {
        var _ul = self.IfcDeclaredStoreys ? self.IfcDeclaredStoreys.lengthUnitScale(ifcApi, modelID, WebIFC) : null;
        var _gr = self.IfcGridRead.read(ifcApi, modelID, WebIFC, { lengthScale: _ul, scaleOut: 1, offset: [georefOffset[0], georefOffset[1]], storeyName: function (sid) { return storeyMap[sid]; } });
        _gridRows = _gr.rows;
        console.log(self.IfcGridRead.line('import', _gr) + ' file=' + filename);
      } else console.log('§IFC-GRID unavailable route=import (reader not loaded)');
    } catch (grErr) { console.warn('§IFC-GRID_ERR ' + grErr.message); }

    const result = {
      type: 'done',
      meta: {
        name: projectName,
        filename: filename,
        elementCount: elements.length,
        geomCount: geometries.length,
        disciplines: discCounts,
        flowTermSplit: flowTermSplit, // §FLOWTERM-NOTE: how the abstract IfcFlowTerminal was split by name
        storeys: storeys,
        unitScale: autoScale,        // §UNITS_V3 — always 1 (web-ifc delivers metres); kept for old-DB schema compat
        georefOffset: georefOffset,  // §GEOREF_REBASE — whole-metre site offset subtracted from centers
        appliedGeorefOffset: georefOffset, // alias, explicit name for §SITE_IDENTITY correction math
        siteGuid: siteGuid,          // §SITE_IDENTITY — this file's own IfcSite GlobalId, if any
        siteLocation: siteLocation,  // §SITE_IDENTITY — that site's raw placement, scaled to metres
        georef: georef,              // §GEOREF — real lat/long/elevation + true-north rotation
        gridAxes: _gridRows,   // §IFC-GRID — ifc_grid_axis rows, this file's frame
        declaredStoreys: _declaredStoreys,   // §IFC_STOREYS — this file's IfcBuildingStorey.Elevation in metres, by its own IfcUnitAssignment
      },
      elements: renderableElements,
      geometries: geometries,
      bomTree: bomTree,  // §S267: parent→child IFC relationships for bom_tree table
      relFills: relFills,  // §D69: rel_fills_host rows (the extractor core's join)
      transforms: transforms,
      // 4D_CAPTURE_AND_FALLBACK.md T1/T1b — native IFC 4D schedule (W-CAPTURE / W-VOCAB)
      schedules: schedules,
      tasks: tasks,
      taskSequences: taskSequences,
      taskElements: taskElements,
      calendars: calendars,  // T1b §5.2 — thin work-calendar carrier
      psets: psets,          // §CIVIL_PSETS — [guid, pset, name, value]; empty for non-civil files
      spaces: spaces, spaceProps: spaceProps,   // §IMPORT_SPACES
    };

    // Transfer array buffers for zero-copy
    const transferables = [];
    for (const g of geometries) {
      transferables.push(g.vertices, g.indices);
      if (g.normals) transferables.push(g.normals);
    }

    post('progress', 100, 'Done');
    self.postMessage(result, transferables);

    // §S274: Do NOT call ifcApi.CloseModel() — on large buildings (>40K elements)
    // it hits the 4GB WASM memory ceiling and throws, which would send a spurious
    // error message after the result is already posted. Worker.terminate() from the
    // main thread reclaims all WASM + JS memory cleanly. No leak.
  } catch(err) {
    console.log('[S220] §IMPORT_FATAL ' + (err.message || String(err)));
    console.log('[S220] §IMPORT_STACK ' + (err.stack || 'no stack'));
    self.postMessage({ type: 'error', message: err.message || String(err) });
  }
};

function post(type, pct, phase) {
  self.postMessage({ type: type, pct: pct, phase: phase });
}
