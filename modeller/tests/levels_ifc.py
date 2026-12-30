#!/usr/bin/env python3
# ⚠ DO NOT REMOVE — levels_ifc.py: W-LEVELS' independent reader (prompts/SPEC_LEVELS_JOINS.md §1.7 L1 / L8). Read its JSON line after every run.
# SPDX-License-Identifier: MIT
#   levels_ifc.py storeys <file.ifc>          → {"storeys": [{guid, name, elevation, z}]}  (IfcBuildingStorey: Elevation x unit, ObjectPlacement world z)
#   levels_ifc.py export <file.ifc> [names…]  → the storeys + what each contains (IfcRelContainedInSpatialStructure), the building's own products,
#                                                and for each named product its world z-range (IfcOpenShell geometry, world coordinates)
# Nothing here reads the Modeller's code: it is the check the witness compares the app against.
import sys, json, ifcopenshell, ifcopenshell.geom, ifcopenshell.util.placement as UP, ifcopenshell.util.unit as UU

def storeys(f):
    s = UU.calculate_unit_scale(f); out = []
    for st in f.by_type('IfcBuildingStorey'):
        z = UP.get_local_placement(st.ObjectPlacement)[2][3] * s if st.ObjectPlacement else None
        out.append({'guid': st.GlobalId, 'name': st.Name, 'elevation': None if st.Elevation is None else st.Elevation * s, 'z': z})
    return sorted(out, key=lambda r: (r['z'] is None, r['z'] or 0))

def main():
    mode, path = sys.argv[1], sys.argv[2]
    f = ifcopenshell.open(path)
    if mode == 'storeys':
        print(json.dumps({'storeys': storeys(f)})); return
    names = set(sys.argv[3:])
    res = {'schema': f.schema, 'storeys': storeys(f), 'contains': {}, 'building': [], 'z': {}}
    for rel in f.by_type('IfcRelContainedInSpatialStructure'):
        st = rel.RelatingStructure
        key = st.Name if st.is_a('IfcBuildingStorey') else ('§building' if st.is_a('IfcBuilding') else st.is_a())
        lst = [e.Name for e in rel.RelatedElements]
        if key == '§building': res['building'] += [n for n in lst if n in names]
        else: res['contains'].setdefault(key, []).extend(lst)
    s = ifcopenshell.geom.settings(); s.set('use-world-coords', True)
    for e in f.by_type('IfcProduct'):
        if e.Name in names and e.Representation is not None:
            try:
                sh = ifcopenshell.geom.create_shape(s, e); zs = sh.geometry.verts[2::3]
                res['z'][e.Name] = [min(zs), max(zs)]
            except Exception as ex:
                res['z'][e.Name] = str(ex)[:80]
    print(json.dumps(res))

if __name__ == '__main__':
    main()
