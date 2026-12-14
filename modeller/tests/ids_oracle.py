#!/usr/bin/env python3
# ⚠ DO NOT REMOVE — the oracle of W-IDS-APP (bim-ootb prompts/SPEC_COORDINATION.md §C3): ifctester (IfcOpenShell) checks an IFC against an IDS and prints ONE JSON line:
# per specification its applicable GlobalIds and status, per requirement its status and the GlobalIds it failed, plus the tool versions (the same IDS can give different results
# in different tools: record them).  usage: python ids_oracle.py <file.ids> <file.ifc>
import sys, json
try:
    import ifcopenshell, ifctester
    from ifctester import ids
except Exception as e:
    print(json.dumps({'error': 'ifctester missing: ' + str(e)})); sys.exit(3)
S = ids.open(sys.argv[1], validate=True)
f = ifcopenshell.open(sys.argv[2]); S.validate(f)
g = lambda e: getattr(e, 'GlobalId', None) or ('#' + str(e.id()))
specs = []
for s in S.specifications:
    reqs = [{'idx': i, 'facet': type(r).__name__, 'status': bool(r.status), 'failed': sorted({g(x['element']) for x in r.failures})} for i, r in enumerate(s.requirements)]
    specs.append({'name': s.name, 'status': bool(s.status), 'applicable': sorted({g(e) for e in s.applicable_entities}), 'requirements': reqs})
print(json.dumps({'tools': {'ifcopenshell': ifcopenshell.version, 'ifctester': getattr(ifctester, '__version__', '?')}, 'schema': f.schema, 'specs': specs}))
