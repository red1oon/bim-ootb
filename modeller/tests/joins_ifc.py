#!/usr/bin/env python3
# ⚠ DO NOT REMOVE — joins_ifc.py: W-WALL-JOINS' independent reader (prompts/SPEC_LEVELS_JOINS.md §2, J6). Read its JSON line after every run.
# SPDX-License-Identifier: MIT
# usage: joins_ifc.py <file.ifc> <wall name> …  → {"schema", "statements", "statementsOurs", "walls": {name: volume (IfcOpenShell world geometry)}}
import sys, json
import ifcopenshell, ifcopenshell.geom, ifcopenshell.validate, ifcopenshell.util.shape as US
f = ifcopenshell.open(sys.argv[1]); names = set(sys.argv[2:])
log = ifcopenshell.validate.json_logger(); ifcopenshell.validate.validate(f, log, express_rules=False)
ours = set(e.id() for e in f.by_type('IfcWall') if e.Name in names)
def mentions(st):
    s = json.dumps(st, default=str)
    return any(('#%d=' % i) in s or ('#%d ' % i) in s for i in ours)
st = log.statements
s = ifcopenshell.geom.settings(); s.set('use-world-coords', True)
vol = {}
for e in f.by_type('IfcWall'):
    if e.Name in names:
        try: vol[e.Name] = US.get_volume(ifcopenshell.geom.create_shape(s, e).geometry)
        except Exception as ex: vol[e.Name] = str(ex)[:80]
print(json.dumps({'schema': f.schema, 'statements': len(st), 'statementsOurs': sum(1 for x in st if mentions(x)), 'first': [str(x)[:200] for x in st[:2]], 'walls': vol}))
