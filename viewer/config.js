// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// config.js — URL params, discipline colours, constants

// §S282b: Platform detection — set once, before any UI module reads it.
// pill_builder.js, scene.js, time_machine.js all read window._isMobile at init.
// Touch capability alone isn't enough — touchscreen laptops/2-in-1s/desktop monitors are
// touch-capable but not mobile. Require a narrow screen too, matching the width-gated
// _isMobile already used locally in effects.js/streaming.js. Without this, every keyboard
// shortcut (scene.js's keydown handler returns immediately when window._isMobile is true)
// silently stops firing on any touch-capable desktop.
// §CAPS (bim-compiler MOBILE_PERF §P1 SPEC 1): the ONE capability probe. Every viewer module reads
// window._caps (or its alias window._isMobile) — never re-derives it. Was 5 local copies that disagreed.
window._caps = (function() {
  var touch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  var narrow = window.screen.width < 1024;
  return { touch: touch, narrow: narrow, phone: touch && narrow, fsAccess: 'showSaveFilePicker' in window };
})();
window._isMobile = window._caps.phone;
if (window._caps.phone) document.documentElement.classList.add('is-phone');   // §P1 SPEC 5: phone chrome (viewer.html CSS)
console.log('§CAPS phone=' + window._caps.phone + ' touch=' + window._caps.touch + ' narrow=' + window._caps.narrow + ' fsAccess=' + window._caps.fsAccess);

function setupConfig(A) {
  A.caps = window._caps;
  // WO-49: the ONE switch of the clash -> Request showcase (WO-50: the open-trigger of a clash link landing, viewer/main.js -> viewer/clash_open_request.js; the Reply of viewer/clash_reply.js). Default OFF; there is NO UI for it yet -
  // the owner will design the proper qualifying flag later. On only when this device's storage holds bim_clash_request=1, or the page's QUERY (not the hash: a shared link cannot switch it on) has clashrequest=1.
  function _clashRequestSource() {
    try { if (localStorage.getItem('bim_clash_request') === '1') return 'storage'; } catch(e) {}
    try { if (new URLSearchParams(location.search).get('clashrequest') === '1') return 'query'; } catch(e) {}
    return 'default';
  }
  A.clashRequestOn = function() { return _clashRequestSource() !== 'default'; };
  console.log('§CLASH_REQUEST_FLAG on=' + (A.clashRequestOn() ? 1 : 0) + ' source=' + _clashRequestSource());
  const _params = new URLSearchParams(location.search);
  // Auto-resolve: if hosted on OCI Object Storage, use same bucket base for DB URLs
  const _ociMatch = location.href.match(/(https:\/\/objectstorage\.[^/]+\/n\/[^/]+\/b\/[^/]+\/o\/)/);
  const _base = _ociMatch ? _ociMatch[1] : '';
  // OCI prod base for building DBs (matches index.html _prodBase). cachedFetch retries a failing
  // relative buildings/<file> against this base so a stale relative db url self-heals (W-DB-404-OCI-RETRY).
  A.PROD_BASE = 'https://objectstorage.ap-kulai-2.oraclecloud.com/n/ax3cp6tzwuy2/b/bim-ootb/o/';
  // Implementing prompts/Viewer/BLANK_VIEWER_LANDING_CARD.md §1 (bim-ootb port) — Witness: manual, see §STATUS
  A.BLANK_MODE = _params.get('blank') === '1';
  // §S283: If no ?db= param, try last building from localStorage (PWA resume), then default.
  // Blank mode skips BOTH — a truly empty scene, not a PWA-resumed or sample building.
  var _lastDb = null;
  try { _lastDb = localStorage.getItem('pwa_last_db'); } catch(e) {}
  A.DB_URL = A.BLANK_MODE ? '' : (_params.get('db') || _lastDb || (_base ? _base + 'Duplex_extracted.db' : 'buildings/Duplex_extracted.db'));
  if (_lastDb && !_params.get('db') && !A.BLANK_MODE) console.log('§PWA_RESUME db=' + _lastDb);
  A.CITY_URL = _params.get('city') || null;
  A.BLD_BASE = _params.get('bldbase') || '';

  // iDempiere BIM Tab: embedded mode + project record ID
  A.EMBEDDED = _params.get('embedded') === 'true';
  A.RECORD_ID = _params.get('record') || null;
  A.HOME_URL = _params.get('home') || null;
  // §2026-07-04c — the ERP→BIM reverse Zoom-Across's finer scope (erp/idempiere.html _zoomScope()'s `find`,
  // carried by ZoomAcross's 'viewer' destination launch(): ?find=<guid|employee-code>). Consumed on boot by
  // hba_lens.js's own readiness poll (flyToZone / attendance-log zone resolution) — see that file's header.
  A.FIND_GUID = _params.get('find') || null;
  // §8.6 SPEC P5 (bim-compiler prompts/BIM_OOTB_LEGACY_IDEMPIERE_INTEGRATION.md): where Find > ERP also pushes the folded Project Order — a real iDempiere.
  // Rule (viewer/erp_push_plan.js legacyTarget): served under /bimootb/ -> its own origin; else ?erp=<base> (https, or http on localhost); none -> null = local fold only.
  // The login CONTEXT (never the password) comes from the BIM tab's URL; find_erp_push.js asks for the password and keeps it in a closure variable only.
  A.LEGACY_ERP = window.ErpPushPlan ? window.ErpPushPlan.legacyTarget(location) : null;
  A.LEGACY_ERP_CTX = { user: _params.get('erpUser'), clientId: _params.get('erpClient'), roleId: _params.get('erpRole'), orgId: _params.get('erpOrg'), warehouseId: _params.get('erpWarehouse') };

  // Discipline colours (same as Blender addon)
  A.DISC_COLORS = {
    ARC:  0x4488ff, STR:  0x44cccc, MEP:  0x44cc44,
    ELEC: 0xcccc44, FP:   0xcc8844, ACMV: 0xcc4444,
    PLB:  0x8844cc, HEAT: 0xff6644, HVAC: 0x44aacc,
    SAN:  0xaa44aa, VENT: 0x88ccaa, VOID: 0x666666,
    CABLE: 0xff5fa2,   // cabling (bim-compiler prompts/datacentre_cabling.md §B6.3)
  };
  A.DEFAULT_COLOR = 0x888888;

  // 4D/5D cost tables
  A.MATERIAL_COSTS = {
    IfcDuct:{rate:165,unit:'M',desc:'GI Ductwork 400mm'},IfcDuctSegment:{rate:165,unit:'M',desc:'Duct Segment'},
    IfcDuctFitting:{rate:380,unit:'EA',desc:'Duct Fittings'},IfcPipe:{rate:48.5,unit:'M',desc:'PVC Pipe 100mm'},
    IfcPipeSegment:{rate:48.5,unit:'M',desc:'Pipe Segment'},IfcPipeFitting:{rate:95,unit:'EA',desc:'Pipe Fittings'},
    IfcCableCarrier:{rate:78,unit:'M',desc:'Cable Tray 300mm'},IfcCableCarrierSegment:{rate:78,unit:'M',desc:'Cable Tray'},
    IfcBeam:{rate:680,unit:'M',desc:'Steel I-Beam'},IfcColumn:{rate:1250,unit:'M',desc:'Steel Column'},
    IfcSlab:{rate:285,unit:'M2',desc:'RC Slab 250mm'},IfcWall:{rate:145,unit:'M2',desc:'Blockwork Wall 150mm'},
    IfcWallStandardCase:{rate:145,unit:'M2',desc:'Standard Wall'},IfcCurtainWall:{rate:750,unit:'M2',desc:'Curtain Wall'},
    IfcCovering:{rate:185,unit:'M2',desc:'Floor/Ceiling Finish'},IfcRoof:{rate:238,unit:'M2',desc:'Metal Roof'},
    IfcLightFixture:{rate:485,unit:'EA',desc:'LED Light'},IfcOutlet:{rate:125,unit:'EA',desc:'Power Outlet'},
    IfcDoor:{rate:2850,unit:'EA',desc:'Door Set'},IfcWindow:{rate:1580,unit:'EA',desc:'Window'},
    IfcBuildingElementProxy:{rate:850,unit:'EA',desc:'Misc Element'},IfcFlowTerminal:{rate:3500,unit:'EA',desc:'HVAC Terminal'},
    IfcFurnishingElement:{rate:1200,unit:'EA',desc:'Furniture'},IfcPlate:{rate:95,unit:'M2',desc:'Steel Plate'},
    IfcMember:{rate:320,unit:'M',desc:'Steel Member'},IfcRailing:{rate:280,unit:'M',desc:'Railing'},
    IfcStair:{rate:4500,unit:'EA',desc:'Staircase'},IfcStairFlight:{rate:2200,unit:'EA',desc:'Stair Flight'},
  };
  A.LABOR_PROD = {
    IfcDuct:18,IfcDuctSegment:18,IfcDuctFitting:12,IfcPipe:25,IfcPipeSegment:25,IfcPipeFitting:15,
    IfcCableCarrier:30,IfcCableCarrierSegment:30,IfcLightFixture:20,IfcOutlet:25,
    IfcBeam:8,IfcColumn:6,IfcSlab:35,IfcWall:12,IfcWallStandardCase:12,
    IfcDoor:4,IfcWindow:5,IfcCurtainWall:8,IfcCovering:40,IfcRoof:25,
  };
  A.PHASE_MAP = {
    STR:{phase:'1-Structure',seq:1},ARC:{phase:'2-Architecture',seq:2},
    MEP:{phase:'3-MEP',seq:3},ELEC:{phase:'3-Electrical',seq:3},PLB:{phase:'3-Plumbing',seq:3},
    ACMV:{phase:'3-ACMV',seq:3},FP:{phase:'3-Fire Protection',seq:3},HVAC:{phase:'3-HVAC',seq:3},
  };

  // Walk constants
  A.WALK_EYE_HEIGHT = 1.6;
  A.WALK_SPEED = 1.2;
  A.PAN_SPEED = 90;
  A.WALK_STEP_THRESHOLD = 4.0;
  A.WALK_STEP_DISTANCE = 0.6;
  A.WALK_STEP_COOLDOWN_MS = 300;

  // S250 §8: Contributed IFC Upload — OCI PAR URL for contributed/ prefix
  A.CONTRIBUTE_PAR = '';
}
