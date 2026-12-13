#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# family_ifc_census.py — SPEC_PARAMETRIC_FAMILY.md §2.a IFC rung: what the public residents' source IFCs actually carry for a door / window
# family's sizes. Read the log after every run. Per resident and class: occurrences; OverallWidth / OverallHeight stated (non-null, > 0);
# Pset_DoorCommon / Pset_WindowCommon present and the properties it states with a value; lining / panel property entities (IfcDoorLiningProperties,
# IfcDoorPanelProperties, IfcWindowLiningProperties, IfcWindowPanelProperties) reached through the occurrence's type (HasPropertySets) and how many
# of their numeric attributes hold a value. Prints §FAMILY-IFC-CENSUS lines; judges nothing (a measurement for the spec).
# --json <file>: also writes, per resident, every door / window occurrence's stated facts in METRES (the file's length unit applied):
#   {resident: {guid: {cls, overall_width, overall_height, lining_thickness, lining_depth, threshold_thickness}}} — read by W-FAMILY-YELLOW Y4.
# usage: python3 modeller/tools/family_ifc_census.py [--json <file>] > log 2>&1
import os, sys
import json
import ifcopenshell, ifcopenshell.util.element as UE, ifcopenshell.util.unit as UU
H = os.path.expanduser('~'); U = os.path.join(H, 'bim-compiler', 'internal')
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
RES = {   # the public residents' source IFCs (modeller/tools/gen_type_patch.js RESIDENTS, Terminal left out: its source is not public)
  'Duplex': os.path.join(ROOT, 'IFC', 'Duplex_ARC.ifc'), 'SampleHouse': os.path.join(ROOT, 'IFC', 'SampleHouse_ARC.ifc'),
  'HHS': os.path.join(U, 'UNMERGED', 'opensourceBIM_HHS_Office_architect.ifc'), 'Clinic': os.path.join(U, 'UNMERGED', 'Clinic_Architectural_IFC2x3.ifc'),
  'HospitalGarage': os.path.join(H, 'Projects', 'bim-compiler', 'DAGCompiler', 'lib', 'input', 'IFC', 'HospitalGarage_IFC4.ifc'),
  'SampleCastle': os.path.join(U, 'sources', 'Ifc2x3_SampleCastle.ifc'), 'Hospital': os.path.join(U, 'UNMERGED', 'Hospital_IFC4_ARC.ifc'),
}
if not os.path.exists(RES['Duplex']): RES['Duplex'] = os.path.join(H, 'bim-ootb', 'IFC', 'Duplex_ARC.ifc')
if not os.path.exists(RES['SampleHouse']): RES['SampleHouse'] = os.path.join(H, 'bim-ootb', 'IFC', 'SampleHouse_ARC.ifc')
LINING = ['IfcDoorLiningProperties', 'IfcDoorPanelProperties', 'IfcWindowLiningProperties', 'IfcWindowPanelProperties']
def numeric_attrs(e):
  out = []
  for i in range(len(e)):
    a = e.attribute_name(i)
    if a in ('GlobalId', 'OwnerHistory', 'Name', 'Description', 'ShapeAspectStyle', 'PanelPosition', 'PanelOperation', 'OperationType'): continue
    out.append((a, e[i]))
  return out
OUT = {}
JS = sys.argv[sys.argv.index('--json') + 1] if '--json' in sys.argv else None
for res, f in RES.items():
  if not os.path.exists(f): print('§FAMILY-IFC-CENSUS resident=' + res + ' MISSING ' + f); continue
  m = ifcopenshell.open(f); schema = m.schema; S = UU.calculate_unit_scale(m); OUT[res] = {}
  for cls, pset in (('IfcDoor', 'Pset_DoorCommon'), ('IfcWindow', 'Pset_WindowCommon')):
    occ = m.by_type(cls); n = len(occ)
    if not n: print('§FAMILY-IFC-CENSUS resident=%s schema=%s class=%s n=0' % (res, schema, cls)); continue
    ow = sum(1 for o in occ if getattr(o, 'OverallWidth', None) not in (None, 0)); oh = sum(1 for o in occ if getattr(o, 'OverallHeight', None) not in (None, 0))
    ps_n = 0; props = {}
    for o in occ:
      P = UE.get_psets(o).get(pset)
      if P is None: continue
      ps_n += 1
      for k, v in P.items():
        if k == 'id' or v in (None, ''): continue
        props[k] = props.get(k, 0) + 1
    for o in occ:
      t = UE.get_type(o); lin = {}
      for ps in (getattr(t, 'HasPropertySets', None) or []) if t else []:
        if ps.is_a() in ('IfcDoorLiningProperties', 'IfcWindowLiningProperties'):
          for a in ('LiningThickness', 'LiningDepth', 'ThresholdThickness'):
            v = getattr(ps, a, None)
            if v is not None: lin[a] = v * S
      sc = lambda v: v * S if v not in (None, 0) else None
      OUT[res][o.GlobalId] = {'cls': cls, 'overall_width': sc(getattr(o, 'OverallWidth', None)), 'overall_height': sc(getattr(o, 'OverallHeight', None)),
        'lining_thickness': lin.get('LiningThickness'), 'lining_depth': lin.get('LiningDepth'), 'threshold_thickness': lin.get('ThresholdThickness')}
    ents = {}; filled = {}; seen = set()
    for o in occ:
      t = UE.get_type(o)
      for ps in (getattr(t, 'HasPropertySets', None) or []) if t else []:
        if ps.is_a() in LINING and ps.id() not in seen:
          seen.add(ps.id()); ents[ps.is_a()] = ents.get(ps.is_a(), 0) + 1
          na = numeric_attrs(ps); vals = sum(1 for a, v in na if v is not None)
          filled[ps.is_a()] = filled.get(ps.is_a(), 0) + (1 if vals else 0)
    ents_all = {c: len(m.by_type(c)) for c in LINING if c.startswith(cls)} if schema else {}
    print('§FAMILY-IFC-CENSUS resident=%s schema=%s class=%s n=%d OverallWidth=%d OverallHeight=%d %s=%d props=%s lining_via_type=%s with_any_value=%s lining_in_file=%s' % (
      res, schema, cls, n, ow, oh, pset, ps_n, dict(sorted(props.items())), ents, filled, ents_all))
if JS:
  json.dump(OUT, open(JS, 'w')); print('§FAMILY-IFC-CENSUS json=' + JS + ' residents=' + str(len(OUT)) + ' occurrences=' + str(sum(len(v) for v in OUT.values())))
