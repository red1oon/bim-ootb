#!/usr/bin/env python3
# ⚠ DO NOT REMOVE — mirror_ifc.py: W-MIRROR's independent reader (prompts/SPEC_LEVELS_JOINS.md §3b.1, M7). Read its JSON line after every run.
# SPDX-License-Identifier: MIT
# usage: mirror_ifc.py <file.ifc> <product name> …  → {"schema", "statements", "statementsOurs", "products": {name: {"volume", "box": [x0,y0,z0,x1,y1,z1]}}}
import sys, json
import ifcopenshell, ifcopenshell.geom, ifcopenshell.validate, ifcopenshell.util.shape as US
f = ifcopenshell.open(sys.argv[1]); names = set(sys.argv[2:])
log = ifcopenshell.validate.json_logger(); ifcopenshell.validate.validate(f, log, express_rules=False)
prods = [e for e in f.by_type('IfcProduct') if e.Name in names]
ours = set(e.id() for e in prods)
def mentions(st):
    s = json.dumps(st, default=str)
    return any(('#%d=' % i) in s or ('#%d ' % i) in s for i in ours)
st = log.statements
s = ifcopenshell.geom.settings(); s.set('use-world-coords', True)
out = {}
for e in prods:
    try:
        g = ifcopenshell.geom.create_shape(s, e).geometry
        v = g.verts; xs, ys, zs = v[0::3], v[1::3], v[2::3]
        out[e.Name] = {'volume': US.get_volume(g), 'box': [min(xs), min(ys), min(zs), max(xs), max(ys), max(zs)]}
    except Exception as ex:
        out[e.Name] = str(ex)[:80]
print(json.dumps({'schema': f.schema, 'statements': len(st), 'statementsOurs': sum(1 for x in st if mentions(x)), 'first': [str(x)[:200] for x in st[:2]], 'products': out}))
