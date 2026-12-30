#!/usr/bin/env python3
# ⚠ DO NOT REMOVE — helper of W-ROOM-AREA (prompts/SPEC_DESIGNER_PARITY.md §9b R3): an INDEPENDENT read of the exported file with IfcOpenShell.
# Prints ONE JSON line: the schema-level validation count on what §9b writes (IfcSpace, its quantities and relations) vs the rest, and every IfcSpace
# (Name, PredefinedType, the object it decomposes, whether it is (wrongly) contained, its Qto_SpaceBaseQuantities). Read the log after every run.
# usage: python3 ifc_spaces.py <file.ifc>      (run it WITHOUT -I: ifcopenshell lives in the user site / the dev venv)
import sys, json
try:
    import ifcopenshell, ifcopenshell.validate, ifcopenshell.util.element as UE
except Exception as e:
    print(json.dumps({'error': 'ifcopenshell missing: ' + str(e)})); sys.exit(3)
f = ifcopenshell.open(sys.argv[1])
express = False
try:
    import _pytest  # the EXPRESS WHERE rules need pytest
    express = True
except Exception:
    pass
log = ifcopenshell.validate.json_logger(); ifcopenshell.validate.validate(f, log, express_rules=express)
OURS = {'IfcSpace', 'IfcElementQuantity', 'IfcQuantityArea', 'IfcQuantityLength', 'IfcRelDefinesByProperties', 'IfcRelAggregates'}
def ours(st):
    i = st.get('instance')
    try:
        return i.is_a() in OURS
    except Exception:
        return False
mine = [s for s in log.statements if ours(s)]
spaces = []
for s in f.by_type('IfcSpace'):
    agg = [r.RelatingObject.is_a() for r in (s.Decomposes or [])]
    contained = len(getattr(s, 'ContainedInStructure', None) or [])
    q = UE.get_psets(s, qtos_only=True)
    spaces.append({'name': s.Name, 'guid': s.GlobalId, 'predefined': s.PredefinedType, 'composition': s.CompositionType, 'decomposes': agg, 'contained': contained, 'qto': q.get('Qto_SpaceBaseQuantities')})
print(json.dumps({'schema': f.schema, 'express_rules': express, 'statements': len(log.statements), 'statementsOurs': len(mine), 'statementsOther': len(log.statements) - len(mine),
                  'first': [str(s.get('message'))[:160].replace('\n', ' ') + ' @ ' + str(s.get('instance'))[:80] for s in (mine or log.statements)[:3]], 'spaces': spaces}, default=str))
