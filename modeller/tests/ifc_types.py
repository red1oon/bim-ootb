#!/usr/bin/env python3
# ⚠ DO NOT REMOVE — helper of W-TYPE-EDIT (prompts/SPEC_DESIGNER_PARITY.md §4 T4): an INDEPENDENT read of the exported file with IfcOpenShell.
# Prints ONE JSON line: the schema-level validation count, every wall type (name, its walls by Name, its layer set: materials + thicknesses,
# the usages' offsets on its walls) and the walls that carry no type. Read the log after every run.
# usage: python3 ifc_types.py <file.ifc>      (run it WITHOUT -I: ifcopenshell lives in the user site)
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
types = []
for t in f.by_type('IfcWallType'):
    walls = sorted(w.Name for w in UE.get_types(t))
    mat = UE.get_material(t)
    layers = [[l.Material.Name if l.Material else None, l.LayerThickness] for l in (mat.MaterialLayers if mat and mat.is_a('IfcMaterialLayerSet') else [])]
    usages = {}
    for w in UE.get_types(t):
        m = UE.get_material(w, should_inherit=False)
        usages[w.Name] = [m.is_a(), round(m.OffsetFromReferenceLine, 9), m.ForLayerSet.id() == (mat.id() if mat else None)] if m is not None and m.is_a('IfcMaterialLayerSetUsage') else None
    types.append({'name': t.Name, 'guid': t.GlobalId, 'walls': walls, 'layers': layers, 'usages': usages})
# §PALETTE (SPEC_DESIGNER_PARITY.md §5, W-PALETTE / W-DESIGNER-CHAIN PART=2): every door / window type, its occurrences by Name and GlobalId
dtypes = []
for t in f.by_type('IfcDoorType') + f.by_type('IfcWindowType'):
    occ = UE.get_types(t)
    dtypes.append({'cls': t.is_a(), 'name': t.Name, 'guid': t.GlobalId, 'n': len(occ), 'occurrences': sorted(str(o.Name) for o in occ), 'occClasses': sorted(set(o.is_a() for o in occ))})
# the statements on what §4 writes (types, their relations, layer sets / usages, the drawn walls 'Wall <id>') vs the rest of the file (an opened building's
# seeded products: Duplex's carry 105 statements already on main — seeded IfcWall / IfcSlab / … PredefinedType '*', W-EXPORT-ROUNDTRIP's gap — counted, not ours)
OURS = {'IfcWallType', 'IfcDoorType', 'IfcWindowType', 'IfcRelDefinesByType', 'IfcMaterial', 'IfcMaterialLayer', 'IfcMaterialLayerSet', 'IfcMaterialLayerSetUsage', 'IfcRelAssociatesMaterial'}
def ours(st):
    i = st.get('instance')
    try:
        return i.is_a() in OURS or (i.is_a('IfcWall') and str(i.Name or '').startswith('Wall '))
    except Exception:
        return False
mine = [s for s in log.statements if ours(s)]
untyped = sorted(w.Name for w in f.by_type('IfcWall') if UE.get_type(w) is None)
print(json.dumps({'schema': f.schema, 'express_rules': express, 'statements': len(log.statements), 'statementsOurs': len(mine), 'statementsOther': len(log.statements) - len(mine),
                  'first': [str(s.get('message'))[:160].replace('\n', ' ') + ' @ ' + str(s.get('instance'))[:80] for s in (mine or log.statements)[:3]],
                  'wallTypes': types, 'doorTypes': dtypes, 'walls': len(f.by_type('IfcWall')), 'untypedWalls': untyped, 'relDefinesByType': len(f.by_type('IfcRelDefinesByType'))}))
