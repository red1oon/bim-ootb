/**
 * BIM OOTB — Frictionless BIM. Two DBs. One browser. Zero install.
 * Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
 * SPDX-License-Identifier: MIT
 */
// rates.js — Rate template loader + fallback hardcoded CIDB 2024 data
// Implementing MEP_5D_QTO.md §1.1–1.2 — Witness: W-QTO_RATES
// Used by: boq_charts.html, variation_order.js, nlp.js
// Do NOT duplicate these constants — import this file instead.

// ============================================================================
// RATE TEMPLATE METADATA (populated after JSON load, null = hardcoded fallback)
// ============================================================================
var RATE_TEMPLATE_META = null;
var RATE_TEMPLATE_NAME = null;  // e.g. 'cidb2024_my'

// §SHIFT_HOURS (2026-08-13, bim-compiler prompts/4D_SCHEDULE_PERFECTION.md — user ruling: "24hr is
// our default, import and JSON setting can import as we align to standard model"). Productive hours
// one crew spends per calendar day in the generated 4D. #1323 §ARCH_START_TEMPO/M1 shipped 8 (the
// rate table's own crew-day length) as the ONLY value, which tripled every building's display span
// (Hospital ~2020d) — the user judged that too slow and wants the FAST 24h/day clock as the default,
// with 8h available as an explicit opt-in for a "standard model" rate-pack import. schedule_gate.js
// still defaults to 8 internally (so every witness/probe that doesn't pass shiftHours is unaffected —
// they test ORDER/floating, which is invariant to a uniform time rescale, not absolute day counts);
// this is the ONE value the real viewer generation path (time_machine.js injectGantt) reads and
// threads through as computeSchedule's 5th arg. A future rate-pack JSON can override this per import.
var SHIFT_HOURS = 24;

// ============================================================================
// CIDB 2024 MATERIAL RATES — hardcoded fallback (from boq_export.py)
// ============================================================================
var RATES = {
  IfcDuct:{rate:165,unit:'M',desc:'Galvanized Steel Ductwork (avg 400mm)'},
  IfcDuctSegment:{rate:165,unit:'M',desc:'Ductwork Segment'},
  IfcDuctFitting:{rate:380,unit:'EA',desc:'Duct Fittings (elbows, tees)'},
  IfcPipe:{rate:48.5,unit:'M',desc:'PVC/HDPE Pipe (avg 100mm)'},
  IfcPipeSegment:{rate:48.5,unit:'M',desc:'Pipe Segment'},
  IfcPipeFitting:{rate:95,unit:'EA',desc:'Pipe Fittings'},
  IfcCableCarrier:{rate:78,unit:'M',desc:'Cable Tray System (300mm)'},
  IfcCableCarrierSegment:{rate:78,unit:'M',desc:'Cable Tray Segment'},
  // bim-compiler prompts/datacentre_cabling.md §B6.3: a cable is billed by the metre (common/stated_length.js) and no pack states its price. rate null = NOT SET: the readers
  //   bill 0 and say "rate not set" (as civilPricing below). Never type a number here without its source; a person sets theirs in Settings > Edit Project JSON > 5D Rate Pack.
  IfcCableSegment:{rate:null,unit:'M',desc:'Cable'},
  IfcBeam:{rate:680,unit:'M',desc:'Structural Steel I-Beam'},
  IfcColumn:{rate:1250,unit:'M',desc:'Structural Steel Column'},
  IfcSlab:{rate:285,unit:'M2',desc:'RC Slab 250mm'},
  IfcWall:{rate:145,unit:'M2',desc:'Blockwork Wall 150mm'},
  IfcWallStandardCase:{rate:145,unit:'M2',desc:'Standard Wall'},
  IfcCurtainWall:{rate:750,unit:'M2',desc:'Curtain Wall'},
  IfcCovering:{rate:185,unit:'M2',desc:'Floor/Ceiling Finish'},
  IfcRoof:{rate:238,unit:'M2',desc:'Metal Roof'},
  IfcLightFixture:{rate:485,unit:'EA',desc:'LED Light Fixture'},
  IfcOutlet:{rate:125,unit:'EA',desc:'Power Outlet'},
  IfcDoor:{rate:2850,unit:'EA',desc:'Door Set'},
  IfcWindow:{rate:1580,unit:'EA',desc:'Window'},
  IfcBuildingElementProxy:{rate:850,unit:'EA',desc:'Misc Element'},
  IfcFlowTerminal:{rate:3500,unit:'EA',desc:'HVAC Terminal'},
  IfcFurnishingElement:{rate:1200,unit:'EA',desc:'Furniture'},
  IfcPlate:{rate:95,unit:'M2',desc:'Steel Plate'},
  IfcMember:{rate:320,unit:'M',desc:'Steel Member'},
  IfcRailing:{rate:280,unit:'M',desc:'Railing'},
  IfcStair:{rate:4500,unit:'EA',desc:'Staircase'},
  IfcStairFlight:{rate:2200,unit:'EA',desc:'Stair Flight'},
  // §FOOTING_M3 (2026-08-12) — EA→M3 is a UNIT correction, not a new commercial rate. A footing
  // priced per-EA charges a 0.26 m3 pad and a 602 m3 raft identically; measured across the 7 shipped
  // buildings IfcFooting is 821 real elements, 0.2595..602.0946 m3 — a 2320x spread billed flat.
  // The m3 rate is DERIVED from the EA rate this table already carried, never invented:
  //   rate_m3 = rate_EA / avgVolume  = 320 / 4.25074802767622 = 75.280868 → 75.28
  // avgVolume is the class-wide mean of _VOL_EXPR (t.bbox_x*t.bbox_y*t.bbox_z — the same volume
  // foldCost/_volumeWeighting already treat as canonical) over all 821 elements:
  //   SELECT COUNT(*), SUM(t.bbox_x*t.bbox_y*t.bbox_z) FROM elements_meta m
  //   JOIN element_transforms t ON m.guid=t.guid WHERE m.ifc_class='IfcFooting'
  //   AND t.bbox_x IS NOT NULL AND t.bbox_x>0 AND (t.bbox_x*t.bbox_y*t.bbox_z)>0
  //   -- over Terminal/Hospital/Duplex/HHS_Office_Federated/Clinic/LTU_AHouse/JKR
  //   -- => 821 | 3489.86413072218 | avg 4.25074802767622
  // So sum(rate_m3 * volume) over that population == rate_EA * 821 EXACTLY (262,720 either way,
  // this table's currency): the same class total, now distributed by real size. Per BUILDING it
  // shifts by that building's own avg/class avg (Hospital 5.14/4.25 = +21%, Clinic 1.69/4.25 = -60%)
  // — that shift IS the correction, and it is the only honest reading of a class-wide unit change.
  // Every rates/*.json template carries the same conversion against its own EA rate.
  // IfcPile stays EA: ZERO IfcPile elements exist in any shipped building, so there is no measured
  // avgVolume to divide by and any m3 rate would be invented. Reprice it when a model ships piles.
  IfcFooting:{rate:75.28,unit:'M3',desc:'Foundation Footing',volFactor:4.25074802767622},
  IfcPile:{rate:850,unit:'EA',desc:'Foundation Pile'},
  IfcReinforcingBar:{rate:45,unit:'KG',desc:'Reinforcing Steel'},
  IfcFlowSegment:{rate:120,unit:'M',desc:'Flow Segment'},
  IfcFlowFitting:{rate:200,unit:'EA',desc:'Flow Fitting'},
  IfcFlowController:{rate:450,unit:'EA',desc:'Flow Controller'},
  IfcEnergyConversionDevice:{rate:8500,unit:'EA',desc:'Energy Conversion Device'},
  IfcFlowTreatmentDevice:{rate:1200,unit:'EA',desc:'Flow Treatment Device'},
  IfcFlowMovingDevice:{rate:3500,unit:'EA',desc:'Flow Moving Device'},
  IfcFlowStorageDevice:{rate:5000,unit:'EA',desc:'Flow Storage Device'},
  IfcElectricAppliance:{rate:485,unit:'EA',desc:'Electric Appliance'},
  IfcFurniture:{rate:1500,unit:'EA',desc:'Furniture'},
  IfcOpeningElement:{rate:0,unit:'EA',desc:'Opening (void)'},
  IfcDistributionElement:{rate:500,unit:'EA',desc:'Distribution Element'},
  IfcFireSuppressionTerminal:{rate:450,unit:'EA',desc:'Fire Sprinkler Head'},
  IfcAirTerminal:{rate:380,unit:'EA',desc:'Air Diffuser/Grille'},
  IfcValve:{rate:280,unit:'EA',desc:'Pipe Valve'},
  IfcAlarm:{rate:350,unit:'EA',desc:'Fire Alarm Device'},
  IfcController:{rate:1200,unit:'EA',desc:'Building Controller'},
  IfcRamp:{rate:3200,unit:'EA',desc:'Ramp'},
  IfcRampFlight:{rate:3500,unit:'EA',desc:'Ramp Flight'},
  IfcBuildingElementPart:{rate:0,unit:'EA',desc:'Building Element Part'},
};
var RATES_DEFAULT = {rate:500,unit:'EA',desc:'Misc Element'};

// Helper: get rate value for an IFC class (0 when its rate is not set)
function getRate(ifcClass) {
  var r = RATES[ifcClass];
  return r ? (r.rate != null ? r.rate : 0) : RATES_DEFAULT.rate;
}

// Helper: get SMM section for an IFC class (populated from JSON template)
function getSMMSection(ifcClass) {
  var r = RATES[ifcClass];
  return r && r.smm_section ? r.smm_section : '';
}

// ============================================================================
// LABOR RATES — hardcoded fallback (from boq_export.py)
// ============================================================================
// max_crews: §CREW-CAP (2026-07-18) — how many independent crews of this trade work the site
// SIMULTANEOUSLY project-wide (not per-floor/per-band — schedule_gate.js caps against this total,
// shared across every level). Matches the same class of estimating assumption as rate_per_day/
// crew_size already here (CIDB 2024-derived, not extracted from IFC) — editable via the Settings
// JSON editor / rates/sequence_rules.json the same way. Modest defaults for a large commercial
// project; bump for a genuinely huge/fast-tracked site, lower for a small one.
// ⚠ §RULES_TABLE_SOURCE (2026-08-13, bim-compiler prompts/4D_SCHEDULE_PERFECTION.md) — THIS TABLE,
// NOT THE JSON, IS WHAT THE VIEWER RUNS. Same fact as the note at SEQUENCE_NAME_OVERRIDES below:
// viewer.html never calls loadSequenceRules(), so rates/sequence_rules.json is a MIRROR (plus the
// Settings-editor override surface) and this literal is the executed table. That is easy to forget
// and it drifted: ELECTRICIAN.productivity here carried 15 class keys while the JSON carried 8
// (IfcSwitchingDevice, IfcSensor, IfcActuator, IfcFlowInstrument, IfcDistributionControlElement,
// IfcProtectiveDeviceTrippingUnit, IfcUnitaryControlElement were absent there). Because every Node
// probe and every viewer/tests/witness_*.js reads the JSON, they were all measuring a labour table
// the browser never used — Hospital programme 1889.4d measured vs 1926.4d shipped, and MEP Final
// occupancy 14.1% vs 21.0%. Re-synced 2026-08-13. EDIT BOTH FILES IN THE SAME COMMIT.
// (Fixed 2026-10-27: loadRateTemplate() used to REPLACE a whole trade (LABOR_RATES[k] = tpl.labor[k]); no pack carries max_crews, so
// picking a pack dropped every crew cap to schedule_gate.js's MAX_CREWS_DEFAULT. A pack now merges field by field: W-JSON-4D5D J4.)
var LABOR_RATES = {
  HVAC_TECH: {
    rate_per_day: 185, crew_size: 2, max_crews: 2, trade: 'HVAC Technician (Skilled)',
    productivity: {IfcDuct:18,IfcDuctSegment:18,IfcDuctFitting:12,IfcFlowSegment:18,IfcFlowFitting:12,IfcFlowTreatmentDevice:4,IfcFlowMovingDevice:4,IfcEnergyConversionDevice:3,IfcFlowTerminal:12,IfcAirTerminal:20}
    // IfcFlowSegment / IfcFlowFitting: §Q.29 — COPIED from this crew's own IfcDuctSegment / IfcDuctFitting (a generic flow segment carrying
    // air IS a duct). IfcFlowTreatmentDevice: 4 COPIED from PLUMBER's row for the same class (LTU's ACMV ones are duct silencers:
    // Lindab CADENZA / MORENDO / SLCU). Reached only through SEQUENCE_DISCIPLINE_TRADE.ACMV; the class rule still sends them to PLUMBER.
  },
  PLUMBER: {
    rate_per_day: 165, crew_size: 2, max_crews: 2, trade: 'Pipefitter (Skilled)',
    productivity: {IfcPipe:25,IfcPipeSegment:25,IfcPipeFitting:15,IfcFlowSegment:20,IfcFlowFitting:15,IfcFlowStorageDevice:4,IfcFlowTreatmentDevice:4,IfcDistributionElement:8,IfcValve:20,IfcFireSuppressionTerminal:25}
  },
  // §PIPE_TRADES (bim-compiler prompts/4D_MODEL_INTEGRITY.md §Q.28): fire protection and mechanical piping are their own crews on site
  // (sprinkler fitters, pipefitters), working beside the plumbers. Rate, crew size, crew cap and productivity COPIED from PLUMBER
  // (the §S65 copy-from-sibling method) — only the crew identity is new, no number is.
  SPRINKLER_FITTER: {
    rate_per_day: 165, crew_size: 2, max_crews: 2, trade: 'Sprinkler Fitter (Skilled)',
    productivity: {IfcPipe:25,IfcPipeSegment:25,IfcPipeFitting:15,IfcFlowSegment:20,IfcFlowFitting:15,IfcFlowStorageDevice:4,IfcFlowTreatmentDevice:4,IfcDistributionElement:8,IfcValve:20,IfcFireSuppressionTerminal:25}
  },
  PIPEFITTER: {
    rate_per_day: 165, crew_size: 2, max_crews: 2, trade: 'Pipefitter (Skilled)',
    productivity: {IfcPipe:25,IfcPipeSegment:25,IfcPipeFitting:15,IfcFlowSegment:20,IfcFlowFitting:15,IfcFlowStorageDevice:4,IfcFlowTreatmentDevice:4,IfcDistributionElement:8,IfcValve:20,IfcFireSuppressionTerminal:25}
  },
  ELECTRICIAN: {
    rate_per_day: 175, crew_size: 2, max_crews: 2, trade: 'Electrician (Skilled)',
    productivity: {IfcCableCarrier:30,IfcCableCarrierSegment:30,IfcLightFixture:20,IfcOutlet:25,IfcElectricAppliance:15,IfcFlowController:10,IfcSwitchingDevice:10,IfcAlarm:25,IfcController:10,IfcDistributionControlElement:10,IfcActuator:10,IfcSensor:10,IfcFlowInstrument:10,IfcProtectiveDeviceTrippingUnit:10,IfcUnitaryControlElement:10}
  },
  STEEL_ERECTOR: {
    rate_per_day: 195, crew_size: 4, max_crews: 3, trade: 'Steel Erector (Skilled)',
    productivity: {IfcBeam:8,IfcColumn:6,IfcPlate:12,IfcMember:10}
  },
  CONCRETE_GANG: {
    // ⚠ §FOOTING_M3 OPEN ITEM (2026-08-12) — IfcFooting:6 is NOT converted, deliberately, and this
    // note exists so the consequence is not lost. `productivity` is read with TWO different
    // quantity semantics by two live paths off the same window.LABOR_RATES object:
    //   4D  schedule_author._installSecs: 28800/prod seconds PER ELEMENT (then x a mean-1 ratio)
    //   5D  boq_charts/mep_report/mep_qto_populate calcLabor(cls, qty): days = qty / prod, where
    //       qty is whatever RATES[cls].unit selects — count for EA, m2 for M2, now m3 for M3.
    // So repricing IfcFooting EA→M3 silently re-reads "6" from 6 footings/day to 6 m3/day, and the
    // 5D LABOUR column for footings rises exactly avgVolume-fold: measured 119,045 → 506,031 over
    // the 821 shipped footings (4.25x; Hospital 80,185→411,897, LTU_AHouse 23,925→68,145, Clinic
    // 13,920→23,592, Duplex 1,015→2,397; equipment unaffected, IfcFooting has no EQUIPMENT_ALLOCATION).
    // The MATERIAL column is unaffected and provably neutral — see the §FOOTING_M3 note on RATES.
    // The neutral conversion would be 6 x 4.25074802767622 = 25.50 m3/day, but that same key drives
    // the 4D path, where it would shrink every footing task 4.25x and move the programme. Which of
    // the two readings is intended is an estimating decision, so it is NOT guessed here.
    // NOTE this ambiguity is pre-existing, not created by §FOOTING_M3: every M/M2-priced class
    // (IfcSlab:35, IfcWall, IfcCovering…) already runs the same split today. Footing just joined them.
    rate_per_day: 145, crew_size: 6, max_crews: 3, trade: 'Concrete Gang (Mixed)',
    // §TPL_ZERO_MINUTE guard (2026-08-27): foundation_wall_substructure below reassigns
    // IfcWall/IfcWallStandardCase to CONCRETE_GANG, which carried neither — same silent 120s-floor
    // loss §S65 defect 5 hit. Values COPIED VERBATIM from MASON, those classes' own canonical
    // trade (IfcWall:12, IfcWallStandardCase:12) — extracted, not invented.
    // IfcBeam:9.4 — cast-in-place concrete beams (routed here by concrete_beam_concrete_gang below). Derived, not typed in:
    // Spon's section E, reinforced in situ ready-mixed concrete, "Beams; isolated" 3.70 labour hours/m3; this gang
    // (6 x 8 h = 48 h/day) -> 12.97 m3/day; / the median concrete beam of the fleet, 1.378 m3 (n=578). Placing only.
    // Source status and the hand-mix alternative (IS 7272): bim-compiler prompts/4D_MODEL_INTEGRITY.md §Q.18.
    productivity: {IfcSlab:35,IfcFooting:6,IfcPile:4,IfcReinforcingBar:50,IfcRamp:3,IfcRampFlight:3,IfcWall:12,IfcWallStandardCase:12,IfcBeam:9.4}
  },
  MASON: {
    rate_per_day: 155, crew_size: 3, max_crews: 2, trade: 'Mason (Skilled) + Laborers',
    // §TPL_ZERO_MINUTE (2026-08-25, bim-compiler prompts/4D_SCHEDULE_PERFECTION.md §S65, user ruling):
    // IfcBuildingElementProxy carried resource:null and therefore _installSecs' silent 120s floor —
    // a zero-width Gantt bar, stacked with every other floored element. Value COPIED from its own
    // sibling IfcBuildingElementPart (15), same generic-Architecture/seq-5 rule, already shipped and
    // measured here — not a new invented figure. default_productivity serves SEQUENCE_DEFAULT: the
    // class-key lookup below is a SUBSTRING match, so an unmatched class can never resolve any key
    // and would floor no matter which resource it named.
    default_productivity: 15,
    productivity: {IfcWall:12,IfcWallStandardCase:12,IfcOpeningElement:20,IfcBuildingElementPart:15,IfcBuildingElementProxy:15}
  },
  CARPENTER: {
    rate_per_day: 165, crew_size: 2, max_crews: 2, trade: 'Carpenter (Skilled)',
    // §TPL_ZERO_MINUTE (§S65 defect 4): the glazed_curtainwall_facade NAME_OVERRIDE reassigns
    // IfcPlate/IfcMember to CARPENTER, which carried no productivity for either — so the override
    // fixed those elements' PHASE and silently destroyed their DURATION (Hospital 2211 IfcPlate +
    // 7122 IfcMember, HHS 438 IfcPlate, all 120s). Values COPIED verbatim from STEEL_ERECTOR, the
    // class's own canonical trade above (IfcPlate:12, IfcMember:10) — extracted, not invented.
    // §TPL_ZERO_MINUTE guard (2026-09-02, AGENT_QUEUE.md A-15): stair_member_architecture below was
    // widened to IfcSlab, and CARPENTER carried no IfcSlab — MEASURED on HHS, the four stair treads
    // immediately started reporting `§TPL_ZERO_MINUTE cls=IfcSlab resource=CARPENTER
    // reason=no-productivity-key — 120s floor, this class draws a zero-width bar`. Value COPIED
    // VERBATIM from CONCRETE_GANG, IfcSlab's own canonical trade (35) — exactly what FINISHER below
    // did for the same reason when finish_floor_finishes reassigned a named IfcSlab subset. This is
    // the table's own documented rule ("copy the class's canonical trade"), not a number typed in.
    productivity: {IfcDoor:6,IfcWindow:6,IfcStair:2,IfcStairFlight:3,IfcRailing:15,IfcCurtainWall:8,IfcPlate:12,IfcMember:10,IfcSlab:35}
  },
  ROOFER: {
    rate_per_day: 175, crew_size: 3, max_crews: 1, trade: 'Roofer (Skilled)',
    productivity: {IfcRoof:25}
  },
  FINISHER: {
    rate_per_day: 135, crew_size: 2, max_crews: 2, trade: 'Finisher (Skilled)',
    // §TPL_ZERO_MINUTE (§S65 defect 5): furniture_generic_bucket reassigns IfcBuildingElementProxy/
    // IfcBuildingElementPart to FINISHER, which carried neither — same silent duration loss as the
    // curtain-wall override above. Values COPIED from MASON, those classes' own canonical trade (15).
    // §TPL_ZERO_MINUTE guard (2026-08-27): finish_floor_finishes below reassigns a NAMED subset of
    // IfcSlab to FINISHER, which carried no IfcSlab. Value COPIED VERBATIM from CONCRETE_GANG,
    // IfcSlab's own canonical trade (35) — the same "copy the class's canonical trade" rule this
    // table's existing entries were built by, not a new number typed in for a finish.
    productivity: {IfcCovering:20,IfcFurniture:8,IfcFurnishingElement:8,IfcBuildingElementPart:15,IfcBuildingElementProxy:15,IfcSlab:35}
  },
  LABORER: {
    rate_per_day: 95, crew_size: 1, max_crews: 1, trade: 'General Laborer',
    productivity: {}
  },
  // §FUTURE-5A (bim-compiler prompts/4D_GANTT_TM_REFACTOR.md, applied 2026-09-02, queue item B-3).
  // THIS is the object window.LABOR_RATES actually resolves to on every real viewer.html load
  // (rates/sequence_rules.json's own header: "viewer.html never calls loadSequenceRules()... this
  // file is their MIRROR plus the Settings-JSON-editor override surface") — so these three keys
  // MUST be kept here, byte-identical to their sequence_rules.json mirror, or the JSON edit a
  // Settings-JSON-editor user makes is invisible on the default (non-overridden) path. See
  // sequence_rules.json LABOR_RATES for the full provenance comment on each.
  // §CIVIL_TRADES (bim-compiler prompts/CIVIL_HIGHWAY_JELAPANG.md §Q.2): one trade per civil discipline so civil
  // phases stop sharing ONE crew (MASON) — finishing trades were serialized by capacity levelling. Params COPIED
  // from MASON (rate_per_day 155, crew 3, max_crews 2, IfcBuildingElementProxy 15 — the values the proxy class
  // gets today), so per-element durations are unchanged. NOT civil-calibrated: replace with JKR SoR 2023 /
  // CIDB labour output when obtained. Listed AFTER every building trade and carrying only the proxy key, so
  // getProductivity/calcLabor first-match for building classes is unchanged (NON-IMPACT rule).
  CIVIL_EARTHWORKS: { rate_per_day: 155, crew_size: 3, max_crews: 2, trade: 'Earthworks Crew (civil — copied from MASON, uncalibrated)', productivity: {IfcBuildingElementProxy:15} },
  CIVIL_DRAINAGE: { rate_per_day: 155, crew_size: 3, max_crews: 2, trade: 'Drainage Crew (civil — copied from MASON, uncalibrated)', productivity: {IfcBuildingElementProxy:15} },
  CIVIL_PAVING: { rate_per_day: 155, crew_size: 3, max_crews: 2, trade: 'Paving Crew (civil — copied from MASON, uncalibrated)', productivity: {IfcBuildingElementProxy:15} },
  CIVIL_FURNITURE: { rate_per_day: 155, crew_size: 3, max_crews: 2, trade: 'Road Furniture Crew (civil — copied from MASON, uncalibrated)', productivity: {IfcBuildingElementProxy:15} },
  CIVIL_SIGNAGE: { rate_per_day: 155, crew_size: 3, max_crews: 2, trade: 'Signage Crew (civil — copied from MASON, uncalibrated)', productivity: {IfcBuildingElementProxy:15} },
  CIVIL_LIGHTING: { rate_per_day: 155, crew_size: 3, max_crews: 2, trade: 'Road Lighting Crew (civil — copied from MASON, uncalibrated)', productivity: {IfcBuildingElementProxy:15} },
  CIVIL_MARKING: { rate_per_day: 155, crew_size: 3, max_crews: 2, trade: 'Road Marking Crew (civil — copied from MASON, uncalibrated)', productivity: {IfcBuildingElementProxy:15} },
  // §PARTNER_DISCS (CIVIL_HIGHWAY_JELAPANG.md): the partner's added disciplines — same uncalibrated MASON copy as above
  CIVIL_SURVEY: { rate_per_day: 155, crew_size: 3, max_crews: 2, trade: 'Setting-out / Survey Crew (civil — copied from MASON, uncalibrated)', productivity: {IfcBuildingElementProxy:15} },
  CIVIL_GEOTECH: { rate_per_day: 155, crew_size: 3, max_crews: 2, trade: 'Ground Treatment Crew (civil — copied from MASON, uncalibrated)', productivity: {IfcBuildingElementProxy:15} },
  CIVIL_GABION: { rate_per_day: 155, crew_size: 3, max_crews: 2, trade: 'Gabion / Slope Protection Crew (civil — copied from MASON, uncalibrated)', productivity: {IfcBuildingElementProxy:15} },
  _productivity_basis_secs: 28800,     // A1 — the 8h crew-day the productivity figures are quoted against
  _zero_minute_floor_secs: 120,        // B3 — the §TPL_ZERO_MINUTE no-data floor
  _default_max_crews_author: 1,        // B4 — pricing-side crew-cap fallback (schedule_gate.js keeps its own, different, 3)
};

// ============================================================================
// EQUIPMENT RATES & ALLOCATION — hardcoded fallback (from boq_export.py)
// ============================================================================
var EQUIPMENT_RATES = {
  MOBILE_CRANE_20T: {rate_per_day:1850, desc:'Mobile Crane 20 Tonne'},
  TOWER_CRANE: {rate_per_day:2200, desc:'Tower Crane'},
  CONCRETE_PUMP: {rate_per_day:950, desc:'Concrete Pump Truck'},
  SCISSOR_LIFT_8M: {rate_per_day:285, desc:'Scissor Lift 8m'},
  WELDING_MACHINE: {rate_per_day:65, desc:'Welding Machine 300A'},
  GENERATOR_5KVA: {rate_per_day:95, desc:'Generator 5KVA'},
};
var EQUIPMENT_ALLOCATION = {
  IfcBeam: {equipment:'MOBILE_CRANE_20T', duration_factor:0.5},
  IfcColumn: {equipment:'MOBILE_CRANE_20T', duration_factor:0.5},
  IfcSlab: {equipment:'CONCRETE_PUMP', duration_factor:0.3},
  IfcDuct: {equipment:'SCISSOR_LIFT_8M', duration_factor:0.4},
  IfcCableCarrier: {equipment:'SCISSOR_LIFT_8M', duration_factor:0.3},
};

// ============================================================================
// SEQUENCE RULES — hardcoded fallback (from schedule_generator.py — for 4D)
// ============================================================================
var SEQUENCE_RULES = {
  // Substructure
  IfcFooting:{phase:'Substructure',sequence:1,resource:'CONCRETE_GANG'},
  // §GAP_A_CLOSE (2026-08-11, bim-compiler prompts/4D_SCHEDULE_PERFECTION.md — Witness:
  // witness_big_element_support_coverage.js): IfcPile had a COST entry (RATES above) but no
  // sequence rule, so a correctly-classed pile would fall to the DEFAULT (Architecture/seq 6) —
  // structurally wrong for a foundation element. Latent today (no shipped building models IfcPile
  // as its own class — Terminal's real piles are authored as IfcSlab and reclassed by the
  // name-override below; verified again 2026-08-11, zero count change on all 5 buildings), but a
  // future building that labels its piles correctly would have hit this silently. Mirrors
  // IfcFooting exactly — a pile is Substructure, seq-1 (1c ground-bearing exempt).
  IfcPile:{phase:'Substructure',sequence:1,resource:'CONCRETE_GANG'},
  IfcReinforcingBar:{phase:'Substructure',sequence:1,resource:'CONCRETE_GANG'},
  // Superstructure
  IfcColumn:{phase:'Superstructure',sequence:2,resource:'STEEL_ERECTOR'},
  IfcBeam:{phase:'Superstructure',sequence:3,resource:'STEEL_ERECTOR'},
  IfcSlab:{phase:'Superstructure',sequence:4,resource:'CONCRETE_GANG'},
  IfcPlate:{phase:'Superstructure',sequence:4,resource:'STEEL_ERECTOR'},
  IfcMember:{phase:'Superstructure',sequence:3,resource:'STEEL_ERECTOR'},
  // MEP Rough-in
  IfcDuct:{phase:'MEP Rough-in',sequence:7,resource:'HVAC_TECH'},
  IfcDuctSegment:{phase:'MEP Rough-in',sequence:7,resource:'HVAC_TECH'},
  IfcDuctFitting:{phase:'MEP Rough-in',sequence:7,resource:'HVAC_TECH'},
  IfcPipe:{phase:'MEP Rough-in',sequence:7,resource:'PLUMBER'},
  IfcPipeSegment:{phase:'MEP Rough-in',sequence:7,resource:'PLUMBER'},
  IfcPipeFitting:{phase:'MEP Rough-in',sequence:7,resource:'PLUMBER'},
  IfcCableCarrier:{phase:'MEP Rough-in',sequence:7,resource:'ELECTRICIAN'},
  IfcCableCarrierSegment:{phase:'MEP Rough-in',sequence:7,resource:'ELECTRICIAN'},
  IfcFlowSegment:{phase:'MEP Rough-in',sequence:7,resource:'PLUMBER'},
  IfcFlowFitting:{phase:'MEP Rough-in',sequence:7,resource:'PLUMBER'},
  IfcFlowController:{phase:'MEP Rough-in',sequence:7,resource:'ELECTRICIAN'},
  IfcSwitchingDevice:{phase:'MEP Rough-in',sequence:7,resource:'ELECTRICIAN'},
  IfcFlowMovingDevice:{phase:'MEP Rough-in',sequence:7,resource:'HVAC_TECH'},
  IfcFlowStorageDevice:{phase:'MEP Rough-in',sequence:7,resource:'PLUMBER'},
  IfcFlowTreatmentDevice:{phase:'MEP Rough-in',sequence:7,resource:'PLUMBER'},
  IfcEnergyConversionDevice:{phase:'MEP Rough-in',sequence:7,resource:'HVAC_TECH'},
  IfcDistributionElement:{phase:'MEP Rough-in',sequence:7,resource:'PLUMBER'},
  IfcValve:{phase:'MEP Rough-in',sequence:7,resource:'PLUMBER'},
  // MEP Final
  IfcFireSuppressionTerminal:{phase:'MEP Final',sequence:9,resource:'PLUMBER'},
  IfcAirTerminal:{phase:'MEP Final',sequence:9,resource:'HVAC_TECH'},
  IfcAlarm:{phase:'MEP Final',sequence:9,resource:'ELECTRICIAN'},
  IfcController:{phase:'MEP Final',sequence:9,resource:'ELECTRICIAN'},
  IfcDistributionControlElement:{phase:'MEP Final',sequence:9,resource:'ELECTRICIAN'},
  IfcActuator:{phase:'MEP Final',sequence:9,resource:'ELECTRICIAN'},
  IfcSensor:{phase:'MEP Final',sequence:9,resource:'ELECTRICIAN'},
  IfcFlowInstrument:{phase:'MEP Final',sequence:9,resource:'ELECTRICIAN'},
  IfcProtectiveDeviceTrippingUnit:{phase:'MEP Final',sequence:9,resource:'ELECTRICIAN'},
  IfcUnitaryControlElement:{phase:'MEP Final',sequence:9,resource:'ELECTRICIAN'},
  // Architecture
  IfcWall:{phase:'Architecture Envelope',sequence:5,resource:'MASON'},
  IfcWallStandardCase:{phase:'Architecture Envelope',sequence:5,resource:'MASON'},
  IfcOpeningElement:{phase:'Architecture Envelope',sequence:5,resource:'MASON'},
  IfcSpace:{phase:'Architecture Envelope',sequence:5,resource:null},
  IfcBuildingElementPart:{phase:'Architecture Envelope',sequence:5,resource:'MASON'},
  IfcDoor:{phase:'Architecture Closeup',sequence:8,resource:'CARPENTER'},
  IfcWindow:{phase:'Architecture Envelope',sequence:6,resource:'CARPENTER'},
  IfcStair:{phase:'Superstructure',sequence:4,resource:'CARPENTER'},
  IfcStairFlight:{phase:'Superstructure',sequence:4,resource:'CARPENTER'},
  IfcRailing:{phase:'Architecture Envelope',sequence:6,resource:'CARPENTER'},
  IfcRamp:{phase:'Architecture Envelope',sequence:6,resource:'CONCRETE_GANG'},
  IfcRampFlight:{phase:'Architecture Envelope',sequence:6,resource:'CONCRETE_GANG'},
  IfcRoof:{phase:'Architecture Envelope',sequence:6,resource:'ROOFER'},   // §S65 defect 7 (user ruling): was 8, which sequenced the roof AFTER all MEP Rough-in (seq 7) — MEP installed before the roof existed, and it made the Architecture band [5-8] overlap MEP Rough-in [7]. Weather-tight first.
  IfcBuildingElementProxy:{phase:'Architecture Envelope',sequence:5,resource:'MASON'},   // §S65: was resource:null -> 120s floor
  IfcCurtainWall:{phase:'Architecture Envelope',sequence:6,resource:'CARPENTER'},
  // MEP Final
  IfcLightFixture:{phase:'MEP Final',sequence:9,resource:'ELECTRICIAN'},
  IfcOutlet:{phase:'MEP Final',sequence:9,resource:'ELECTRICIAN'},
  IfcElectricAppliance:{phase:'MEP Final',sequence:9,resource:'ELECTRICIAN'},
  IfcFlowTerminal:{phase:'MEP Final',sequence:9,resource:'HVAC_TECH'},
  // Finishes
  IfcCovering:{phase:'Finishes',sequence:10,resource:'FINISHER'},
  IfcFurniture:{phase:'Finishes',sequence:11,resource:'FINISHER'},
  IfcFurnishingElement:{phase:'Finishes',sequence:11,resource:'FINISHER'},
};
var SEQUENCE_DEFAULT = {phase:'Architecture Envelope',sequence:6,resource:'MASON'};   // §S65: was resource:null -> every unmatched class floored at 120s
// §4D_FACADE_ORDER: name-based reclass ahead of the class lookup above — ifc_class alone cannot
// tell curtain-wall glazing/framing (IfcPlate/IfcMember) from genuinely structural plates/members
// (e.g. Terminal's 33,324 Metal Deck IfcPlate, JKR/LTU_AHouse structural steel/timber, which must
// stay at their structural seq). This is the IN-FILE SYNC DEFAULT: every page that prices (viewer.html since RATES_SOURCE_OF_TRUTH
// §6.5, mep_report.html, boq_charts.html, the Modeller's §S8) then loads rates/sequence_rules.json over it, and the Time Machine
// waits for that. Keep it identical to the JSON's NAME_OVERRIDES (same convention as SEQUENCE_RULES above; witness_sequence_template_lock.js).
// §PIPE_TRADES (bim-compiler prompts/4D_MODEL_INTEGRITY.md §Q.28): the crew for PIPE work by the element's own discipline
// (elements_meta.discipline). Applied ONLY where the class rule already says PLUMBER — phase and sequence never change, only which
// crew lays the pipe. Measured cause: one PLUMBER crew carried fire protection + heating + cooling + mechanical piping, and was the
// whole duration of every DCMA check-8 task (Hospital L3 63 of 64 crew-days, LTU Plan_1 173 of 174). PLB / SAN stay with PLUMBER.
// The generic 'MEP' tag is NOT mapped: in a single-model building (Duplex, HHS) it covers ALL services incl. domestic plumbing, so it
// cannot name a crew; only the specific system tags do.
var SEQUENCE_DISCIPLINE_TRADE = { FP: 'SPRINKLER_FITTER', HEAT: 'PIPEFITTER', COOL: 'PIPEFITTER', ACMV: 'HVAC_TECH' };   // ACMV: §Q.29 (generic IfcFlow* ductwork)
// §CIVIL_PHASE (bim-compiler prompts/CIVIL_HIGHWAY_JELAPANG.md §Q) — phase by DISCIPLINE for civil models,
// consulted before the class rule ONLY when an element's discipline is one of these civil codes (import_worker.js
// CIVIL_DISCS, from file names). Building disciplines never match → building schedules unchanged (NON-IMPACT rule).
// Phase names = rates/4D_template_civil.json phases. Order: secondary source (JKR road-works method statements).
// resource = one §CIVIL_TRADES crew per discipline (params copied from MASON) → durations per element unchanged, NOT civil-calibrated.
var SEQUENCE_CIVIL = {
  // §MIXED_PROGRAMME (CIVIL_HIGHWAY_JELAPANG.md): the partner's ground treatment + gabions. Phase ORDER is declared in
  // rates/4D_template_civil.json (ground_treatment → earthworks; slope_protection with drainage), not by these numbers;
  // sequence 1 = rests on soil (schedule_gate ground exemption, seq === 1) like earthworks; existing ranks unchanged.
  GEOTECH:{phase:'Ground Treatment',sequence:1,resource:'CIVIL_GEOTECH'},
  EARTHWORK:{phase:'Earthworks',sequence:1,resource:'CIVIL_EARTHWORKS'},
  DRAINAGE:{phase:'Drainage',sequence:2,resource:'CIVIL_DRAINAGE'},
  GABION:{phase:'Slope Protection',sequence:2,resource:'CIVIL_GABION'},
  ROAD:{phase:'Pavement',sequence:3,resource:'CIVIL_PAVING'},
  FURNITURE:{phase:'Road Furniture',sequence:4,resource:'CIVIL_FURNITURE'},
  SIGNAGE:{phase:'Signage',sequence:5,resource:'CIVIL_SIGNAGE'},
  LIGHTING:{phase:'Road Lighting',sequence:6,resource:'CIVIL_LIGHTING'},
  MARKING:{phase:'Road Marking',sequence:7,resource:'CIVIL_MARKING'},
};
// §CIVIL_RATES (bim-compiler prompts/CIVIL_HIGHWAY_JELAPANG.md §R.2) — 5D line items for civil disciplines.
// Rate source DECIDED: JKR "Jadual Kadar Kerja Kejuruteraan Awam dan Bangunan" 2023 (the schedule JKR projects
// are estimated from; JELAPANG's own psets are JKR DAK templates). It is a purchased document (RM 20, Ministry of
// Works procurement unit) — until a copy is in hand every `rate` is null and the line shows UNPRICED. Never type a
// number in here without its SoR item no. `measure` = the unit the SoR prices in; quantities that need a true
// mesh measure (curved road area, marking/drain length) are counted (EA) until that measure exists — a bbox
// area of a curved 1.9 km slab is mostly empty space and is NOT used.
// Consulted only for civil disciplines (boq_charts.html) → building 5D unchanged (NON-IMPACT rule).
var CIVIL_RATES = {
  _source: { doc: 'JKR Jadual Kadar Kerja Kejuruteraan Awam dan Bangunan 2023', status: 'pending', note: 'rates null until a copy of the SoR is obtained' },
  EARTHWORK: { measure: 'M3', qtyBasis: 'EA', rate: null, sor_item: null, desc: 'Earthworks (cut / fill)', trade: 'CIVIL_EARTHWORKS' },
  DRAINAGE:  { measure: 'M',  qtyBasis: 'EA', rate: null, sor_item: null, desc: 'Drains, culverts & structures', trade: 'CIVIL_DRAINAGE' },
  ROAD:      { measure: 'M2', qtyBasis: 'EA', rate: null, sor_item: null, desc: 'Road pavement', trade: 'CIVIL_PAVING' },
  FURNITURE: { measure: 'EA', qtyBasis: 'EA', rate: null, sor_item: null, desc: 'Road furniture', trade: 'CIVIL_FURNITURE' },
  // §CW_SIGNAGE_RATE (2026-10-07, user: "use the std in the market"; source bim-compiler prompts/CIVIL_HIGHWAY_JELAPANG.md §R.3) —
  //   label regional-official (Selangor, NOT JKR national; JELAPANG is Perak). RM 800.00/Nos = the LOWEST sign line (items C–L,
  //   prohibitory signs) of 800–870; includes face, post, concrete base and labour ("papanmuka, tiang, tapak konkrit … dan upah").
  //   Model pieces carry no sign type and one piece may not be one whole sign — the line says so.
  SIGNAGE:   { measure: 'EA', qtyBasis: 'EA', rate: 800, currency: 'RM', label: 'regional-official',
               sor_item: 'Selangor tender "JKH Perabot Jalan" 2023-09, Papantanda item C (RM 800–870/Nos range)',
               desc: 'Road signs', trade: 'CIVIL_SIGNAGE' },
  // §CW_LIGHTING_RATE (2026-10-07, user: "use all the standard prices … editable") — RM 485/EA = the market pack already shipped,
  //   rates/cidb2024_my.json materials.IfcLightFixture "LED Light Fixture" (CIDB N3C 2024). A BUILDING fixture standing in for a road
  //   lantern (no free road-lighting source, §R) — label says so; edit in the 4D/5D rates panel.
  LIGHTING:  { measure: 'EA', qtyBasis: 'EA', rate: 485, currency: 'RM', label: 'market-pack-proxy',
               sor_item: 'rates/cidb2024_my.json IfcLightFixture (CIDB 2024, LED light fixture — building item used as proxy)',
               desc: 'Road lighting & signals', trade: 'CIVIL_LIGHTING' },
  MARKING:   { measure: 'M',  qtyBasis: 'EA', rate: null, sor_item: null, desc: 'Road marking', trade: 'CIVIL_MARKING' },
  // §PARTNER_DISCS: GEOTECH = piles / soil nails / horizontal drains / RC walls (EA until a true measure exists); GABION = mattress (M2)
  GEOTECH:   { measure: 'EA', qtyBasis: 'EA', rate: null, sor_item: null, desc: 'Ground treatment (piles, soil nails, horizontal drains, RC walls)', trade: 'CIVIL_GEOTECH' },
  GABION:    { measure: 'M2', qtyBasis: 'EA', rate: null, sor_item: null, desc: 'Gabion mattress (slope / scour protection)', trade: 'CIVIL_GABION' },
  // setting-out references are never priced — listed so they cannot fall back to a building class rate ('Misc Element')
  CHAINAGE:  { measure: 'NONE', qtyBasis: 'EA', rate: null, sor_item: null, desc: 'Chainage labels (setting-out reference, not priced)', trade: 'CIVIL_SURVEY' },
  ROW:       { measure: 'NONE', qtyBasis: 'EA', rate: null, sor_item: null, desc: 'Right-of-way boundary (reference, not priced)', trade: 'CIVIL_SURVEY' },
};
// civilLabor(disc, count) — labour for a civil line from its §CIVIL_TRADES crew, COUNT-based (same basis the 4D
// civil phases use), so 5D labour and the 4D bars agree. null for non-civil disciplines.
function civilLabor(disc, count) {
  var cr = CIVIL_RATES[disc]; if (!cr || disc.charAt(0) === '_') return null;
  var lr = LABOR_RATES[cr.trade]; if (!lr) return null;
  var prod = (lr.productivity && lr.productivity.IfcBuildingElementProxy) || 0; if (!prod) return null;
  var days = count / prod;
  return { cost: Math.round(days * lr.crew_size * lr.rate_per_day), days: days, crew: lr.crew_size, trade: lr.trade, tradeKey: cr.trade, prod: prod };
}

// civilPricing(disc) — the ONE price rule for a civil discipline (§CIVIL_RATES owner): unit = its qtyBasis, rate = its rate (0 + unpriced when the SoR rate is null).
// null for a non-civil discipline (it prices by IFC class). Find's bar/push (nf_highlight_cost.js) and proj_order_state.js call this, as boq_charts.html does inline.
function civilPricing(disc) {
  var cr = (disc && disc.charAt(0) !== '_') ? CIVIL_RATES[disc] : null; if (!cr) return null;
  return { unit: cr.qtyBasis || 'EA', rate: cr.rate != null ? cr.rate : 0, unpriced: cr.rate == null };
}

var SEQUENCE_NAME_OVERRIDES = [
  {
    id: 'glazed_curtainwall_facade',
    classes: ['IfcPlate', 'IfcMember'],
    pattern: 'glaz|glass|verglas|vitrage|vidrio|curtain|mullion',
    flags: 'i',
    phase: 'Architecture Envelope',
    // §S65 defect 7 (2026-08-25): was 7, which tied this override with MEP Rough-in (seq 7) and kept
    // the Architecture band [5-7] overlapping it. 6 is IfcCurtainWall's OWN class rule (line ~265) —
    // these are the glazing panels and mullions OF that same curtain-wall system, so 7 was also
    // internally inconsistent with the class it belongs to. Aligned, not invented; and it applies the
    // user's own IfcRoof ruling (weather-tight envelope before MEP rough-in) to the other envelope.
    sequence: 6,
    resource: 'CARPENTER'
  },
  // §PILE_SLAB_RECLASS (2026-08-11, bim-compiler prompts/4D_SCHEDULE_PERFECTION.md big-element
  // follow-up — Witness: witness_big_element_support_coverage.js): Terminal's 236 §SUPPORT_UNCHECKED
  // IfcSlab are 'jkrST_str-fo_pc_rcp:300 x 300mm' — 300×300mm × 30.15m precast RC foundation PILES
  // ('str-fo' = JKR structural-foundation code) misclassified as IfcSlab by the authoring tool.
  // They sit at the building's absolute lowest z (base −16.04..−15.94 vs model min −16.04) with
  // NOTHING modeled beneath them — genuinely ground-bearing Substructure, the exact population the
  // seq===1 exemption (schedule_gate.js 1c) exists for, unreachable by class lookup alone (this is
  // the archived 'Gap A: IfcPile has no SEQUENCE_RULES entry' arriving disguised as IfcSlab).
  // Pattern MEASURED against every shipped buildings/*.db (2026-08-11): with the IfcSlab class gate
  // it matches exactly those 236 (Terminal family, incl. Terminal_meta/rooms/TermRooms copies) and
  // nothing else; \bpile\b (not bare 'pile') keeps 'stockpile'-style names out, and Hospital's
  // 'M_Pile Cap-6 Pile' footings are already IfcFooting (out of class scope, same target phase).
  {
    id: 'foundation_pile_misclassified_slab',
    classes: ['IfcSlab'],
    pattern: 'str-fo|\\bpile\\b',
    flags: 'i',
    phase: 'Substructure',
    sequence: 1,
    resource: 'CONCRETE_GANG'
  },
  // §SLAB_ON_GRADE_RECLASS (2026-08-11, bim-compiler prompts/4D_SCHEDULE_PERFECTION.md 250-followup
  // — Witness: witness_big_element_support_coverage.js): slab-on-grade was NAMED in the original 1c
  // spec ("IfcFooting/IfcPile/slab-on-grade rests on unmodeled soil") but only the class-level
  // seq-1 rules ever implemented it — a slab-on-grade authored as plain IfcSlab lands at seq 4 and,
  // being genuinely ground-bearing (fill between it and the footing tops), shows up as a
  // §SUPPORT_UNCHECKED finding forever. Pattern MEASURED against every shipped buildings/*.db
  // (2026-08-11, _logs discipline as the pile override above): under the IfcSlab class gate it
  // matches exactly Duplex 4 ('127mm Slab on Grade' ×2 base −0.13, '150mm Exterior Slab on Grade'
  // ×2 base −0.14) + Clinic 4 ('150mm Slab on Grade' ×3, '150mm Exterior…' ×1, bases −1.37..−0.15)
  // and NOTHING else — every hit at true grade level over its building's footings, zero hits in
  // Terminal/Hospital/HHS/JKR/LTU. (A 'Floor:150mm Slab on Grade' IfcOpeningElement exists in
  // Clinic — excluded by the class gate.) Closes 4 of Duplex's 6 findings as correctly-exempt
  // Substructure work, not by suppressing them but by naming what they are.
  {
    id: 'slab_on_grade_substructure',
    classes: ['IfcSlab'],
    pattern: 'slab[ _-]?on[ _-]?grade',
    flags: 'i',
    phase: 'Substructure',
    sequence: 1,
    resource: 'CONCRETE_GANG'
  },
  // §FURNITURE_TIER1_SAFEGUARD (2026-08-11, bim-compiler prompts/4D_SCHEDULE_PERFECTION.md §SPEC
  // 2026-08-11 evening — Witness: witness_tier_serial_display.js W-TS-4): §TIER_SERIAL makes
  // Substructure→Superstructure→Architecture a STRICT serial backbone (time_machine.js
  // _twoTierRemap), so furniture-like content exported under a generic catch-all class
  // (IfcBuildingElementProxy/IfcBuildingElementPart resolve to Architecture/seq 5 — Tier 1) would
  // gate real structural phase completion on a chair or desk. Genuinely-tagged furniture
  // (IfcFurniture/IfcFurnishingElement) already resolves to Finishes/seq 11 — safe, untouched.
  // MEASURED before writing (repo rule: extract, never guess a regex — furniture_measure.log,
  // 2026-08-11): a naive unscoped substring pattern gave 327 false positives ('table' ⊂
  // 'adjus-TABLE' shower head; 'cabinet' = a fire-extinguisher cabinet already correctly in
  // MEP Final/Tier 2) — hence word boundaries + the class gate. Scoped run (word-boundary,
  // generic buckets only): ZERO live hits across all 5 shipped buildings — this safeguard is
  // PROACTIVE (the pile-misclassification precedent above proves the generic-catch-all bug class
  // is real on real-world IFCs), not a fix for a live defect. Known, deliberate NON-target:
  // Terminal's 'Floor:Table Top:904745' (IfcSlab, 3.96×22.43m ×150mm built-in counter, Aras
  // Tanah) stays Superstructure — IfcSlab is an unambiguous class ("don't touch classes that are
  // already unambiguous", spec), and as a seq≤4 support-pool member reclassifying it would
  // perturb the locked floating/§SUPPORT_UNCHECKED baselines; the witness NAMES it as a
  // reported (not gated) case instead of silently absorbing it.
  {
    id: 'furniture_generic_bucket',
    classes: ['IfcBuildingElementProxy', 'IfcBuildingElementPart'],
    pattern: '\\b(chair|desk|table|sofa|couch|settee|cabinet|wardrobe|shelf|shelving|bookcase|credenza|armchair|furniture|dresser|nightstand|stool|bench)\\b',
    flags: 'i',
    phase: 'Finishes',
    sequence: 11,
    resource: 'FINISHER'
  },
  // §FOUNDATION_WALL_SUBSTRUCTURE (2026-08-27, bim-compiler prompts/4D_MODEL_INTEGRITY.md §W_D0 C2
  // — Witness: viewer/tests/witness_day0_integrity.js). A wall NAMED "Foundation" is substructure,
  // but ifc_class alone cannot say so: IfcWall/IfcWallStandardCase resolve to Architecture Envelope
  // seq 5, so Duplex's 2 'Basic Wall:Foundation - Concrete (417mm)' at base -1.25 were scheduled
  // into DAY 0 as ENVELOPE work, five phases ahead of themselves, and showed up as C2 intruders.
  // MEASURED across every shipped building before writing this pattern (the same discipline
  // furniture_generic_bucket's header records): under the IfcWall class gate it matches exactly
  // Duplex 7 ('Foundation - Concrete (417mm)' x4, '(435mm)' x3) and Hospital 28 ('Foundation -
  // 300mm Concrete - Retaining' x18, '375mm w_step' x8, '200mm Retaining' x2), and NOTHING in
  // HHS/Terminal. The class gate is load-bearing, not decoration: Terminal has 20 IfcBeam matching
  // /foundation/ (foundation beams, already structural at seq 3) and Duplex/Hospital 25 IfcFooting
  // already at seq 1 — all correctly untouched, per the standing rule "don't touch classes that are
  // already unambiguous". Target COPIED from slab_on_grade_substructure / the pile override above,
  // the two existing seq-1 name rules.
  {
    id: 'foundation_wall_substructure',
    classes: ['IfcWall', 'IfcWallStandardCase'],
    pattern: '\\bfoundation\\b',
    flags: 'i',
    phase: 'Substructure',
    sequence: 1,
    resource: 'CONCRETE_GANG'
  },
  // §FINISH_FLOOR_FINISHES (2026-08-27, same witness/claim). A slab NAMED "Finish Floor" is a floor
  // FINISH, not structure — IfcSlab resolves to Superstructure seq 4, so Duplex's 6 'Floor:Finish
  // Floor - Wood' / '- Ceramic Tile' were scheduled on DAY 0 alongside the foundations, and each
  // sits at base z~0.00 on a slab that is itself still being poured. MEASURED fleet-wide: under the
  // IfcSlab class gate this matches exactly Duplex 14 (Wood x8, Ceramic Tile x6) and NOTHING in
  // HHS/Hospital/Terminal. Target COPIED from furniture_generic_bucket above (Finishes / 11 /
  // FINISHER), the existing rule for content that is finish rather than fabric.
  // NOTE the interaction, deliberate: 1 of the 14 is currently reclassified by §GROUNDWORK_SLAB to
  // phase Substructure at seq 4. Name overrides run AHEAD of the class lookup and groundworkSlabs
  // only mutates phase in place, so this rule wins for a slab that is a named finish — which is
  // correct: a wood finish floor is not slab-on-grade groundworks.
  // ⚠ 2026-11-18 STAIRS GO UP WITH THE FRAME (bim-compiler prompts/4D_MODEL_INTEGRITY.md §Q.24.1): IfcStair / IfcStairFlight moved from
  // Architecture Envelope seq 6 to Superstructure seq 4 — permanent stairs are the site access stairs, set floor by floor with the frame
  // (OSHA 1926.1052(b)(3) regulates walking on pan stairs before their treads are filled). This rule still copies the flight's class
  // rule, so the stair parts below go with it; the "Architecture Envelope seq 6" target named in the notes below is the OLD flight rule.
  // Railings are NOT moved: they go on after the flight.
  // §STAIR_MEMBER_ARCHITECTURE (2026-08-27, same witness/claim as the two rules above). A stair
  // component authored as IfcMember: the class rule sends IfcMember to Superstructure seq 3
  // (STEEL_ERECTOR, structural framing), so Duplex's stair stringer — spanning base -0.095 to top
  // 3.005, a full storey — was scheduled on DAY 0 as frame steel, three phases ahead of the
  // IfcStairFlight it is part of, and hung there with nothing under it. Its own siblings in the
  // SAME building already resolve correctly: IfcStairFlight x2 and IfcRailing x4 at Architecture
  // Envelope seq 6. Target COPIED VERBATIM from IfcStairFlight's own class rule (line ~267),
  // the family this element belongs to — extracted, not chosen.
  // MEASURED fleet-wide before writing, under the IfcMember class gate: Duplex 4 (all 4 of its
  // IfcMember are named 'Stair:...'), HHS 0 of 1450, Hospital 0 of 7127, Terminal 0 of 442 —
  // 9,019 IfcMember across the rest of the fleet, zero false positives. Anchored ^stair\b so a
  // 'Handrail for Stair' or a stair-adjacent brace is not swept in by a bare substring.
  // NOTE the deliberate consequence: schedule_gate supportPool is seq<=4 u IfcSlab u
  // IfcStairFlight u IfcWall*, so moving these from seq 3 to seq 6 REMOVES them from the support
  // pool. That is correct — a stair stringer carries the stair, not the building.
  //
  // ── WIDENED TO IfcSlab, 2026-09-02 (bim-compiler prompts/AGENT_QUEUE.md A-15, spec
  //    4D_MODEL_INTEGRITY.md §J.6.4 item 2) ─────────────────────────────────────────────────────
  // The SAME defect, a different export class: a stair TREAD authored as IfcSlab resolves through
  // the IfcSlab class rule to Superstructure seq 4 and is scheduled on day 0, ahead of the
  // IfcStairFlight it is part of — and hangs on it. §W_D0 C3 HHS_Office_Federated, on the played
  // layer: `hanging{IfcSlab:3} waitingOn{IfcSlab<-IfcStairFlight|seq6|Architecture Envelope:3}`.
  // MEASURED under this rule's own `^\s*stair\b` pattern, over the persisted cache of all four
  // buildings (119,568 elements, origin/main @ 85fd0732): IfcSlab whose name starts "Stair" =
  //   HHS 4 of 83  (all four "Stair:Massiv - Stufen Naturstein:*", all at seq 4)
  //   Duplex 0/21 · Hospital 0/35 · Terminal 0/705.
  // Four elements fleet-wide, zero false positives — the same anchored pattern that already keeps
  // a "Handrail for Stair" out. Target unchanged: it is IfcStairFlight's own class rule, which is
  // exactly the family a tread belongs to.
  //
  // ⚠ CORRECTION TO THE NOTE ABOVE, and to §J.6.4's own wording, MEASURED not assumed. Widening
  // this rule to IfcSlab does NOT take those elements out of the support pool: supportPool
  // (schedule_gate.js:1348) is `e.seq <= 4 || (e.cls === 'IfcSlab' && e.seq > 4) ||
  // e.cls === 'IfcStairFlight'` — the SECOND clause catches an IfcSlab at any sequence, so all four
  // stay in the pool across the move (verified before/after on the cache: 4 in, 4 in). The
  // "moves IfcSlab out of supportPool" premise that held this change back was wrong; the removal
  // consequence is real for IfcMember (seq 3 -> 6 crosses the `<= 4` clause) and only for IfcMember.
  // A beam NAMED concrete is cast by the concrete gang, not erected by the steel crew (owner 2026-11-18, §Q.18).
  // Phase and sequence are the class's own (Superstructure / 3); only the crew changes. Fleet reach is measured in §Q.18.
  {
    id: 'concrete_beam_concrete_gang',
    classes: ['IfcBeam'],
    pattern: '(^|[^a-z])concrete([^a-z]|$)',   // not \\b: Revit family names read "M_Concrete-…" and _ is a word character
    flags: 'i',
    phase: 'Superstructure',
    sequence: 3,
    resource: 'CONCRETE_GANG'
  },
  {
    id: 'stair_member_architecture',
    classes: ['IfcMember', 'IfcSlab'],
    pattern: '^\\s*stair\\b',
    flags: 'i',
    phase: 'Superstructure',
    sequence: 4,
    resource: 'CARPENTER'
  },
  {
    id: 'finish_floor_finishes',
    classes: ['IfcSlab'],
    pattern: '\\bfinish(ed)?[ _-]?floor\\b',
    flags: 'i',
    phase: 'Finishes',
    sequence: 11,
    resource: 'FINISHER'
  }
];

// Helper: get phase for an IFC class
// §EXACT_LOOKUP_BLINDSPOT P3 — was a raw SEQUENCE_RULES[ifcClass] exact-key lookup (missed tier 1
// substring matches like IfcDoorType, and tier 2 schema-hierarchy inheritance like IfcTank). Routes
// through the real classify() when it's loaded (schedule_author.js); the raw lookup stays as a
// fallback for the rare page that never loads schedule_author.js at all, same 3-tier-never-fires
// degrade-safe convention the rest of this lane already uses.
function getPhase(ifcClass) {
  if (typeof window !== 'undefined' && window.ScheduleAuthor) {
    return window.ScheduleAuthor.classify(ifcClass, window.IFC_SCHEMA_HIERARCHY).phase;
  }
  var r = SEQUENCE_RULES[ifcClass];
  return r ? r.phase : SEQUENCE_DEFAULT.phase;
}

// Helper: get productivity (elements/day) for an IFC class
function getProductivity(ifcClass) {
  // Derive from LABOR_RATES productivity maps
  for (var key in LABOR_RATES) {
    var lr = LABOR_RATES[key];
    if (lr.productivity && lr.productivity[ifcClass] !== undefined) {
      return lr.productivity[ifcClass];
    }
  }
  return 10; // default
}

// ============================================================================
// WORK PACKAGES — construction phase grouping, for export_5d.js's Work Package sheets
// §EXACT_LOOKUP_BLINDSPOT P3 §PROPOSED FIX: this used to carry its own hand-maintained
// `classes: [...]` membership array per package — a 4th, fully separate hardcoded classification,
// not even keyed off SEQUENCE_RULES, matched by .includes() (so e.g. IfcDoorType, IfcFooting's own
// Type variant, or any of the ~950 real IFC classes never named here, all silently fell to
// "PACKAGE 6: OTHER" regardless of what SEQUENCE_RULES actually says about them). `phase` below is
// SEQUENCE_RULES' own field — the SAME 6 values every real entry uses (confirmed exhaustively:
// Substructure/Superstructure/MEP Rough-in/Architecture/Finishes/MEP Final, nothing else) — so
// export_5d.js derives membership from the real classify() tier 1->2->3 result instead of a 5th
// place that could drift from it.
// ============================================================================
var WORK_PACKAGES = [
  { id: 'PACKAGE 1', name: 'SUBSTRUCTURE', color: '8E44AD', phase: 'Substructure' },
  { id: 'PACKAGE 2', name: 'SUPERSTRUCTURE', color: '2980B9', phase: 'Superstructure' },
  { id: 'PACKAGE 3', name: 'MEP ROUGH-IN', color: 'D35400', phase: 'MEP Rough-in' },
  { id: 'PACKAGE 4', name: 'ARCHITECTURE', color: 'ED7D31', phase: 'Architecture' },
  { id: 'PACKAGE 5', name: 'FINISHES', color: '27AE60', phase: 'Finishes' },
  { id: 'PACKAGE 6', name: 'MEP FINAL FIX', color: 'C0392B', phase: 'MEP Final' },
];

// ============================================================================
// DISCIPLINE + PHASE COLORS
// ============================================================================
var DISC_COLORS = {
  ARC:'#4488ff',STR:'#44cccc',MEP:'#44cc44',ELEC:'#cccc44',FP:'#cc8844',
  ACMV:'#cc4444',PLB:'#8844cc',HVAC:'#44aacc',SAN:'#aa44aa',VENT:'#88ccaa',
  // §CIVIL_DISC (#1844) — civil discipline codes from file names; presentation colours only
  ROAD:'#777777',FURNITURE:'#d9a441',LIGHTING:'#f2e85c',DRAINAGE:'#3d8fd1',SIGNAGE:'#e0503c',MARKING:'#f5f5f5',EARTHWORK:'#8b6b3e',
  GEOTECH:'#a0522d',GABION:'#8f8f6e',CHAINAGE:'#ffd27a',ROW:'#d04fd0',   // §PARTNER_DISCS
  CABLE:'#ff5fa2',   // cabling, as viewer/config.js
};
var PHASE_COLORS = {
  'Substructure':'#A5A5A5','Superstructure':'#4472C4','MEP Rough-in':'#70AD47',
  'Architecture Envelope':'#ED7D31','Architecture Closeup':'#F4B183',
  'Architecture':'#ED7D31',   // legacy key — ops/DBs written before the 2026-08-26 split still carry it
  'MEP Final':'#5B9BD5','Finishes':'#FFC000',
  'Commissioning':'#C55A11','Unknown':'#888888',
};

// ============================================================================
// COST CALCULATION FUNCTIONS
// ============================================================================
function calcLabor(ifcClass, qty) {
  for (var key in LABOR_RATES) {
    var lr = LABOR_RATES[key];
    if (lr.productivity && lr.productivity[ifcClass] !== undefined) {
      var prod = lr.productivity[ifcClass];
      // §FOOTING_M3 OPEN ITEM resolved (2026-08-12): productivity is stored per-element (4D's own
      // reading, e.g. "6 footings/day") but qty here is real m3 for an M3-priced class — scale prod
      // by the SAME volFactor (avg real volume) the rate itself was divided by, so days stays
      // correct WITHOUT touching the shared LABOR_RATES.productivity value 4D also reads.
      var re = (typeof RATES !== 'undefined') ? RATES[ifcClass] : null;
      if (re && re.unit === 'M3' && re.volFactor) prod = prod * re.volFactor;
      var days = qty / prod;
      var cost = days * lr.crew_size * lr.rate_per_day;
      return {cost: Math.round(cost), days: days, crew: lr.crew_size, trade: lr.trade, tradeKey: key, prod: prod};
    }
  }
  return {cost: 0, days: 0, crew: 0, trade: '', tradeKey: null, prod: 10};
}

function calcEquipment(ifcClass, laborDays) {
  var alloc = EQUIPMENT_ALLOCATION[ifcClass];
  if (!alloc) return {cost: 0, desc: '', days: 0};
  var er = EQUIPMENT_RATES[alloc.equipment];
  var days = laborDays * alloc.duration_factor;
  return {cost: Math.round(days * er.rate_per_day), desc: er.desc, days: days};
}

// ============================================================================
// §1.2 JSON RATE TEMPLATE LOADER
// URL param: ?rates=cidb2024_my → fetches rates/cidb2024_my.json
// Default: cidb2024_my if no param
// Backward compatible: if JSON fetch fails, hardcoded objects above remain
// ============================================================================

/**
 * Load a rate template from JSON. Overwrites global RATES, LABOR_RATES, etc.
 * @param {string} templateName - e.g. 'cidb2024_my'
 * @returns {Promise<boolean>} true if loaded, false if fell back to hardcoded
 */
// A user's own copy of a pack (Settings ▸ Edit Project JSON ▸ 5D Rate Pack, saved per pack under json_rates_<name>) is merged over the
// shipped pack: objects key by key, a value or a list replaced whole. A copy that cannot be read is reported and the shipped pack kept.
function _mergeRateOverride(base, over) {
  if (!over || typeof over !== 'object' || Array.isArray(over) || !base || typeof base !== 'object' || Array.isArray(base)) return over;
  var out = {}; Object.keys(base).forEach(function(k) { out[k] = base[k]; });
  Object.keys(over).forEach(function(k) { out[k] = (k in base) ? _mergeRateOverride(base[k], over[k]) : over[k]; });
  return out;
}
// rates/… is resolved from this script's own URL (the Modeller loads it from ../viewer/); in Node (witnesses) it stays relative
var _RATES_BASE = (function () { try { var s = document.currentScript && document.currentScript.src; return s ? s.replace(/[^/]*$/, '') + 'rates/' : 'rates/'; } catch (e) { return 'rates/'; } })();

// bim-compiler prompts/RATES_SOURCE_OF_TRUTH.md §6.2: numbers + currency = the pack, words = the display language. The language
// (locale_loader.js applyRateOverrides) hands its words to setRateWords; a pack load re-applies them. Neither touches the other's
// fields, so the result does not depend on which loads first. A word the language lacks shows the pack's (else the built-in table's).
var _LANG_WORDS = null, _PACK_WORDS = null, _PACK_META = null;
function _tableWords() {
  var w = { rates: {}, labor: {}, equip: {}, rdef: RATES_DEFAULT ? RATES_DEFAULT.desc : null };
  Object.keys(RATES).forEach(function (k) { if (RATES[k] && RATES[k].desc != null) w.rates[k] = RATES[k].desc; });
  Object.keys(LABOR_RATES).forEach(function (k) { if (LABOR_RATES[k] && LABOR_RATES[k].trade != null) w.labor[k] = LABOR_RATES[k].trade; });
  Object.keys(EQUIPMENT_RATES).forEach(function (k) { if (EQUIPMENT_RATES[k] && EQUIPMENT_RATES[k].desc != null) w.equip[k] = EQUIPMENT_RATES[k].desc; });
  return w;
}
function _applyRateWords() {
  if (!_PACK_WORDS) _PACK_WORDS = _tableWords();
  var L = _LANG_WORDS || {}, P = _PACK_WORDS;
  function put(tbl, lw, pw, field) {
    Object.keys(tbl).forEach(function (k) { var o = tbl[k]; if (!o || typeof o !== 'object') return; var w = (lw && lw[k] != null) ? lw[k] : pw[k]; if (w != null) o[field] = w; });
  }
  put(RATES, L.rates, P.rates, 'desc'); put(LABOR_RATES, L.labor, P.labor, 'trade'); put(EQUIPMENT_RATES, L.equip, P.equip, 'desc');
  var dw = L.rdef != null ? L.rdef : P.rdef; if (RATES_DEFAULT && dw != null) RATES_DEFAULT.desc = dw;
  // the currency is the pack's: re-asserted here because the language's own `cur` is merged into _TRL after a pack may have loaded
  if (_PACK_META && typeof _TRL !== 'undefined') {
    if (_PACK_META.currency) _TRL.cur = _PACK_META.currency;
    if (_PACK_META.currency2) _TRL.cur2 = _PACK_META.currency2;
    if (_PACK_META.exchange_rate) _TRL.cur_rate = _PACK_META.exchange_rate;
  }
}
/** The display language's words for the rate tables: { rates:{cls:desc}, labor:{trade:name}, equip:{key:desc}, rdef:desc }. */
function setRateWords(words) {
  if (!_PACK_WORDS) _PACK_WORDS = _tableWords();   // first call: the built-in words, before the language's replace them
  _LANG_WORDS = words || null; _applyRateWords();
}
function loadRateTemplate(templateName) {
  var url = _RATES_BASE + templateName + '.json';
  return fetch(url).then(function(resp) {
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    return resp.json();
  }).then(function(tpl) {
    try {
      var ov = localStorage.getItem('json_rates_' + templateName);
      if (ov) { tpl = _mergeRateOverride(tpl, JSON.parse(ov)); console.log('§RATE_OVERRIDE pack=' + templateName + ' applied=1 keys=' + Object.keys(JSON.parse(ov)).join(',')); }
    } catch (e) { console.warn('§RATE_OVERRIDE pack=' + templateName + ' applied=0 unreadable (' + e.message + '): the shipped pack is used'); }
    if (!_PACK_WORDS) _PACK_WORDS = _tableWords();
    // Apply materials → RATES (merge: JSON wins, keep hardcoded keys not in JSON)
    if (tpl.materials && Object.keys(tpl.materials).length > 0) {
      for (var cls in tpl.materials) {
        RATES[cls] = tpl.materials[cls];
      }
    }
    // Apply labor → LABOR_RATES
    if (tpl.labor && Object.keys(tpl.labor).length > 0) {
      for (var lk in tpl.labor) {   // field by field: a pack states wages, not crew limits (measured 2026-10-27: no pack carries max_crews), so what it omits keeps the base
        LABOR_RATES[lk] = (LABOR_RATES[lk] && typeof LABOR_RATES[lk] === 'object') ? _mergeRateOverride(LABOR_RATES[lk], tpl.labor[lk]) : tpl.labor[lk];
      }
    }
    // Apply equipment → EQUIPMENT_RATES
    if (tpl.equipment && Object.keys(tpl.equipment).length > 0) {
      for (var ek in tpl.equipment) {
        EQUIPMENT_RATES[ek] = tpl.equipment[ek];
      }
    }
    // Apply equipment_allocation → EQUIPMENT_ALLOCATION
    if (tpl.equipment_allocation && Object.keys(tpl.equipment_allocation).length > 0) {
      for (var ak in tpl.equipment_allocation) {
        EQUIPMENT_ALLOCATION[ak] = tpl.equipment_allocation[ak];
      }
    }
    // Apply sequence → SEQUENCE_RULES (only if non-empty — UK placeholder has empty)
    // a pack's own `sequence` is a stale copy of the trade order (measured 2026-10-27: 14 classes in 15 packs carry pre-template phase names,
    // e.g. IfcDoor 'Architecture' seq 6 vs the rules' 'Architecture Closeup' seq 8): rates/sequence_rules.json is the one source, the copy is reported, not applied
    if (tpl.sequence && Object.keys(tpl.sequence).length > 0) {
      var _seqDiff = Object.keys(tpl.sequence).filter(function (k) { return JSON.stringify(tpl.sequence[k]) !== JSON.stringify(SEQUENCE_RULES[k]); }).length;
      console.log('§RATE_PACK_SEQUENCE_IGNORED pack=' + templateName + ' rows=' + Object.keys(tpl.sequence).length + ' differing=' + _seqDiff + ' (rates/sequence_rules.json is the trade order)');
    }
    // Apply work_packages → WORK_PACKAGES (only if non-empty)
    if (tpl.work_packages && tpl.work_packages.length > 0) {
      WORK_PACKAGES = tpl.work_packages;
    }
    // Store metadata + provisions
    RATE_TEMPLATE_META = tpl.meta || null;
    if (RATE_TEMPLATE_META && tpl.provisions) {
      RATE_TEMPLATE_META.provisions = tpl.provisions;
    }
    if (RATE_TEMPLATE_META && tpl.smm_sections) {
      RATE_TEMPLATE_META.smm_sections = tpl.smm_sections;
    }
    // the misc-element price (§6.4b: moved from the locale files into each pack)
    if (tpl.rates_default && tpl.rates_default.rate != null) {
      RATES_DEFAULT = { rate: tpl.rates_default.rate, unit: tpl.rates_default.unit || 'EA', desc: tpl.rates_default.desc || RATES_DEFAULT.desc };
      if (typeof window !== 'undefined') window.RATES_DEFAULT = RATES_DEFAULT;
    }
    RATE_TEMPLATE_NAME = templateName;
    // the pack's own words become the fallback words; the language's, when set, stay on top; the pack's currency is set (§6.2)
    ['materials', 'labor', 'equipment'].forEach(function (sec, i) {
      var to = [_PACK_WORDS.rates, _PACK_WORDS.labor, _PACK_WORDS.equip][i], f = sec === 'labor' ? 'trade' : 'desc';
      Object.keys(tpl[sec] || {}).forEach(function (k) { if (tpl[sec][k] && tpl[sec][k][f] != null) to[k] = tpl[sec][k][f]; });
    });
    if (tpl.rates_default && tpl.rates_default.desc != null) _PACK_WORDS.rdef = tpl.rates_default.desc;
    _PACK_META = tpl.meta || null;
    _applyRateWords();

    var classCount = Object.keys(RATES).length;
    console.log('§QTO_RATES_LOADED template=' + templateName + ' classes=' + classCount
      + ' cur=' + (tpl.meta ? tpl.meta.currency : '?')
      + ' misc=' + RATES_DEFAULT.rate + '/' + RATES_DEFAULT.unit + ' words=' + (_LANG_WORDS ? 'language' : 'pack')
      + ' source=' + (tpl.meta ? tpl.meta.source : 'unknown'));
    return true;
  }).catch(function(err) {
    console.warn('§QTO_RATES_FALLBACK template=' + templateName + ' error=' + err.message
      + ' — using hardcoded CIDB 2024 rates');
    RATE_TEMPLATE_NAME = 'hardcoded_cidb2024';
    return false;
  });
}

// ============================================================================
// §CLASS_UNMATCHED_INHERITED — IFC schema ancestor hierarchy (tier-2 matchRule fallback)
// Implementing BUILDINGSMART_IFC_SCHEMA_CLASSIFICATION.md §P1/§P2 — Witness:
// witness_schema_exhaustive_fallback.js. `viewer/rates/ifc_schema_hierarchy.json` is generated by
// tools/dump_ifc_schema_hierarchy.py from ifcopenshell's compiled IFC2X3/IFC4/IFC4X3 schema (a real
// buildingSMART schema fact, never guessed — see that script's own header for the merge strategy).
// Same "hardcoded/JSON-optional" convention as SEQUENCE_RULES above: matchRule's tier 2 simply does
// not fire until this loads (starts as {}, degrades to tier 1 + tier 3 only — IDENTICAL to
// pre-§P2 behavior, never a regression, never a hard dependency).
// ============================================================================
var IFC_SCHEMA_HIERARCHY = {};

/**
 * Load the IFC schema ancestor-chain map from rates/ifc_schema_hierarchy.json. Populates the global
 * IFC_SCHEMA_HIERARCHY IN PLACE (same object identity, so matchRule closures that captured
 * `window.IFC_SCHEMA_HIERARCHY` at their own load time keep seeing updates — mirrors loadSequenceRules()'s
 * SEQUENCE_RULES in-place merge). On any failure the empty {} default is left as-is: tier 2 simply
 * never fires for this session, tier 1/tier 3 are entirely unaffected.
 * @returns {Promise<boolean>} true if loaded, false on fallback.
 */
function loadIfcSchemaHierarchy() {
  return fetch(_RATES_BASE + 'ifc_schema_hierarchy.json').then(function(resp) {
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    return resp.json();
  }).then(function(json) {
    var count = 0;
    for (var cls in json) {
      if (cls === '_meta') continue;
      IFC_SCHEMA_HIERARCHY[cls] = json[cls];
      count++;
    }
    if (typeof window !== 'undefined') window.IFC_SCHEMA_HIERARCHY = IFC_SCHEMA_HIERARCHY;
    console.log('§SCHEMA_HIERARCHY_LOADED classes=' + count);
    return true;
  }).catch(function(err) {
    console.warn('§SCHEMA_HIERARCHY_FALLBACK error=' + err.message
      + ' — tier-2 §CLASS_UNMATCHED_INHERITED unavailable this session, tier-1/tier-3 unaffected');
    return false;
  });
}

// Locale → rate template mapping (locale code → JSON file name without .json)
var LOCALE_RATE_MAP = {
  'en_MY': 'cidb2024_my', 'ms_MY': 'cidb2024_my',
  'en_GB': 'bcis2024_uk', 'en_US': 'rsmeans2024_us', 'en_AU': 'rawlinsons2024_au',
  'de_DE': 'bki2024_de', 'fr_FR': 'untec2024_fr', 'es_ES': 'cype2024_es',
  'zh_CN': 'gb50500_cn', 'th_TH': 'dpt2024_th', 'ja_JP': 'jbci2024_jp',
  'ko_KR': 'kict2024_kr', 'ar_SA': 'aramco2024_sa', 'pt_BR': 'sinapi2024_br',
  'id_ID': 'sni2024_id', 'af_ZA': 'asaqs2024_za', 'bn_BD': 'pwd2024_bd',
  'bl_BD': 'pwd2024_bd'
};

// ============================================================================
// SETTINGS_JSON_EDITOR.md §BACKLOG — sequence_rules.json (single shared source)
// The hardcoded SEQUENCE_RULES / LABOR_RATES / SEQUENCE_DEFAULT objects ABOVE
// remain the in-file SYNC default so window.* globals are populated immediately
// at script load (time_machine.js / boq_charts read them synchronously).
// This OPTIONALLY overrides them once rates/sequence_rules.json (+ any user
// localStorage override under json_sequence_rules) is fetched. Globals are
// NEVER left undefined: a failed fetch keeps the hardcoded defaults.
// id = sequence_rules · file = rates/sequence_rules.json · key = json_sequence_rules
// Baker + 4D consumers read the SAME JSON — drone flight (cinematic) reads the
// same sequence ORDER live; schedule DATA is baked. One source, two readers.
// ============================================================================

/**
 * Load sequence + labour rules from rates/sequence_rules.json, deep-merged with
 * any user override in localStorage[json_sequence_rules]. Overrides the global
 * SEQUENCE_RULES / SEQUENCE_DEFAULT / LABOR_RATES objects IN PLACE (keeps the
 * same object identity so existing references stay valid). On any failure the
 * hardcoded fallback already in place is retained.
 * @returns {Promise<boolean>} true if the JSON was applied, false on fallback.
 */
function loadSequenceRules() {
  return fetch(_RATES_BASE + 'sequence_rules.json').then(function(resp) {
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    return resp.json();
  }).then(function(json) {
    var src = 'json';
    try {
      var ov = localStorage.getItem('json_sequence_rules');
      if (ov) {
        var ovj = JSON.parse(ov);
        ['SEQUENCE_RULES', 'SEQUENCE_DEFAULT', 'LABOR_RATES'].forEach(function(k) {
          if (ovj && ovj[k] && typeof ovj[k] === 'object') {
            json[k] = (k === 'SEQUENCE_DEFAULT') ? ovj[k]
                    : Object.assign({}, json[k], ovj[k]);
          }
        });
        src = 'json+override';
      }
    } catch (e) { /* ignore bad override, keep shipped JSON */ }

    // Apply IN PLACE so existing window.SEQUENCE_RULES references stay valid.
    if (json.SEQUENCE_RULES && typeof json.SEQUENCE_RULES === 'object') {
      for (var sk in json.SEQUENCE_RULES) SEQUENCE_RULES[sk] = json.SEQUENCE_RULES[sk];
    }
    if (json.LABOR_RATES && typeof json.LABOR_RATES === 'object') {
      if (!_PACK_WORDS) _PACK_WORDS = _tableWords();
      for (var lk in json.LABOR_RATES) LABOR_RATES[lk] = json.LABOR_RATES[lk];
      if (_LANG_WORDS) _applyRateWords();   // a trade replaced whole keeps the language's name
    }
    if (json.SEQUENCE_DEFAULT && typeof json.SEQUENCE_DEFAULT === 'object') {
      SEQUENCE_DEFAULT = json.SEQUENCE_DEFAULT;
      if (typeof window !== 'undefined') window.SEQUENCE_DEFAULT = SEQUENCE_DEFAULT;
    }
    if (Array.isArray(json.NAME_OVERRIDES)) {
      SEQUENCE_NAME_OVERRIDES = json.NAME_OVERRIDES;
      if (typeof window !== 'undefined') window.SEQUENCE_NAME_OVERRIDES = SEQUENCE_NAME_OVERRIDES;
    }
    console.log('§RATES_JSON loaded=' + src + ' rules=' + Object.keys(SEQUENCE_RULES).length
      + ' labor=' + Object.keys(LABOR_RATES).length + ' nameOverrides=' + SEQUENCE_NAME_OVERRIDES.length);
    return true;
  }).catch(function(err) {
    console.warn('§RATES_JSON loaded=fallback rules=' + Object.keys(SEQUENCE_RULES).length
      + ' error=' + err.message + ' — using hardcoded sequence/labour rules');
    return false;
  });
}

/**
 * Auto-load rate template from URL param or active locale.
 * Priority: ?rates= param > locale-based mapping > cidb2024_my fallback
 * @returns {Promise<boolean>}
 */
var _rateInitP = null;   // one load per page: a second call (two awaiting scripts on one page) gets the same promise
function initRateTemplate() {
  if (_rateInitP) return _rateInitP;
  _rateInitP = _initRateTemplateOnce(); return _rateInitP;
}
// §6.3: a pack named by ?rates= or picked in Settings (BIM→Project TASK A) is PINNED: the language does not change it
function _pinnedRatePack() {
  var name = null;
  try { name = new URLSearchParams(window.location.search).get('rates'); } catch (e) {}
  if (!name) { try { name = localStorage.getItem('bim_5d_pack') || null; } catch (e) {} }
  return name;
}
// the page's language, detected ONCE by locale_loader.js when the page has it (?lang= exact or mapped, saved, browser, en_MY)
function _rateLocale() {
  if (typeof window !== 'undefined' && window._TRL_LOADER && typeof window._TRL_LOADER.detectLocale === 'function') return window._TRL_LOADER.detectLocale();
  var locale = null;
  try { locale = new URLSearchParams(window.location.search).get('lang'); } catch (e) {}
  if (!locale) { try { var cfg = JSON.parse(localStorage.getItem('bim_ootb_config')); if (cfg && cfg.locale) locale = cfg.locale; } catch (e) {} }
  return locale;
}
function _initRateTemplateOnce() {
  var name = _pinnedRatePack(), locale = null;
  if (!name) { locale = _rateLocale(); name = (locale && LOCALE_RATE_MAP[locale]) || 'cidb2024_my'; }
  console.log('§RATE_LOCALE_MAP locale=' + (locale || 'pinned') + ' template=' + name);
  // the sequence/labour rules FIRST, then the pack: loadSequenceRules replaces each LABOR_RATES trade whole, so answering second it
  // erased the pack's labour (§6.1). The schema hierarchy (tier-2 fallback) loads beside them.
  var hier = loadIfcSchemaHierarchy();
  return loadSequenceRules().then(function () { return loadRateTemplate(name); }).then(function (r) { return hier.then(function () { return r; }); });
}
/** §6.3: the language was switched in place — load its pack unless one is pinned. */
function ratesFollowLocale(code) {
  if (_pinnedRatePack()) { _applyRateWords(); return Promise.resolve(false); }
  var name = LOCALE_RATE_MAP[code] || 'cidb2024_my';
  if (name === RATE_TEMPLATE_NAME) { _applyRateWords(); return Promise.resolve(false); }
  console.log('§RATE_LOCALE_MAP locale=' + code + ' template=' + name + ' (language switched)');
  return loadRateTemplate(name);
}

// ── The cost line's second currency follows the chosen language (prompts/CAPEX_DASHBOARD.md 2026-11-24 SPEC; W-COST-LOCAL-CURRENCY) ──
// Display only: the priced amount and its pack are untouched. The language's own pack (LOCALE_RATE_MAP) states its currency and its
// units per the cost's currency (meta.currency2 / meta.exchange_rate, e.g. pwd2024_bd: BDT, 120 per USD); no number lives here.
var _LOCALE_CUR = null, _LOCALE_CUR_P = null;   // { locale, pack, meta } of the page language's pack
/** Pure rule. costCur = the cost's currency, P = the loaded pack's meta, L = the language pack's meta, trl = { cur2, cur_rate } (the pack's pair as shown today).
 *  -> { cur, factor, op:'mul'|'div', src:'locale-pack'|'pack' } */
function localSecond(costCur, P, L, trl) {
  P = P || {}; trl = trl || {};
  if (L && L.currency && L.currency !== costCur && L.currency !== P.currency2 && L.currency2 === costCur && Number(L.exchange_rate) > 0)
    return { cur: L.currency, factor: Number(L.exchange_rate), op: 'mul', src: 'locale-pack' };
  return { cur: trl.cur2 || P.currency2 || 'USD', factor: Number(trl.cur_rate || P.exchange_rate || 1), op: 'div', src: 'pack' };
}
/** Read the language's pack meta (its JSON; the loaded pack's own meta when it is that pack). One read per language. */
function loadLocaleCurrency(code) {
  if (!code || typeof fetch === 'undefined') return Promise.resolve(null);
  if (_LOCALE_CUR && _LOCALE_CUR.locale === code) return Promise.resolve(_LOCALE_CUR);
  var name = LOCALE_RATE_MAP[code] || 'cidb2024_my';
  _LOCALE_CUR_P = fetch(_RATES_BASE + name + '.json').then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (j) {
    var m = j.meta || {}; _LOCALE_CUR = { locale: code, pack: name, meta: m };
    console.log('§COST_LOCAL_CUR locale=' + code + ' pack=' + name + ' cur=' + m.currency + ' cur2=' + m.currency2 + ' per_cur2=' + m.exchange_rate);
    return _LOCALE_CUR;
  }).catch(function (e) { console.warn('§COST_LOCAL_CUR locale=' + code + ' pack=' + name + ' unreadable (' + e.message + '): the pack\'s own second currency is shown'); _LOCALE_CUR = null; return null; });
  return _LOCALE_CUR_P;
}
/** The second currency for a cost in costCur, once the language's pack meta is read. -> Promise<localSecond result + locale> */
function costSecondCurrency(costCur) {
  var loc = null; try { loc = _rateLocale(); } catch (e) { loc = null; }
  var trl = typeof _TRL !== 'undefined' ? _TRL : {};
  return loadLocaleCurrency(loc).then(function (L) {
    var s = localSecond(costCur, _PACK_META, L ? L.meta : null, trl); s.locale = loc || '-'; s.localePack = L ? L.pack : '-'; return s;
  });
}
if (typeof window !== 'undefined') {
  window.localSecond = localSecond; window.costSecondCurrency = costSecondCurrency;
  // a language switched in place: read the new language's pack meta (pinned pack or not)
  window.addEventListener && window.addEventListener('trl-ready', function (e) { var c = e && e.detail && e.detail.locale; if (c) loadLocaleCurrency(c); });
}

// §CLASS_UNMATCHED_INHERITED — eager, fire-and-forget load, for a page that loads rates.js but never calls initRateTemplate()
// (the pricing pages do since RATES_SOURCE_OF_TRUTH §6.5, and load it again there).
// No-op in Node (no `fetch`/`window`) — the require()'d witnesses/tests pass `hierarchy` explicitly
// instead, so this line has zero effect there.
if (typeof window !== 'undefined' && typeof fetch !== 'undefined') {
  loadIfcSchemaHierarchy();
}
