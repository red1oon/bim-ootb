#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# ⚠ DO NOT REMOVE — W-BETA-SECOND-READER (bim-compiler docs/BetaCheckSheet.md, independent check 1: "what we show matches the file"). Read the log after every run.
# ISSUE it proves or disproves: every other check of the import is judged by our own code. Here IfcOpenShell, a reader we did not write, reads the SAME file, and the two are laid side by side, element by element.
#   The page's side must come from the BROWSER's own import (witness_beta_v7_own_ifc.js with V7_DUMP), never from a building file we ship: those were made with IfcOpenShell itself.
# Judged: the set of elements, and for each its class, name, storey and the size of its box in metres (0.02). A shape neither side can build is counted, not hidden. Red control: one class changed must be caught.
# usage: python3 -P beta_second_reader.py <dump.json>
import json, multiprocessing, sys
import ifcopenshell, ifcopenshell.geom, ifcopenshell.util.element as ue
D = json.load(open(sys.argv[1])); f = ifcopenshell.open(D['file']); ours = {r[0]: r for r in D['rows']}
print(f'§BETA_READER file={D["file"].split("/")[-1]} schema={f.schema} ours={len(ours)} reader=IfcOpenShell-{ifcopenshell.version}')
theirs = {e.GlobalId: e for e in f.by_type('IfcElement') if not e.is_a('IfcFeatureElement')}
s = ifcopenshell.geom.settings(); s.set('use-world-coords', True); box = {}
it = ifcopenshell.geom.iterator(s, f, 4, include=list(theirs.values()))
if it.initialize():
    while True:
        g = it.get(); v = g.geometry.verts
        if v: box[g.guid] = tuple(max(v[i::3]) - min(v[i::3]) for i in range(3))
        if not it.next(): break
def storey(e):
    c = ue.get_container(e)
    while c is not None and not c.is_a('IfcBuildingStorey'): c = ue.get_aggregate(c)
    return c.Name if c is not None else None
def compare(o):
    bad = {k: [] for k in ('class', 'name', 'storey', 'size')}; same = [g for g in o if g in theirs]; sized = 0
    for g in same:
        e, r = theirs[g], o[g]
        if e.is_a() != r[1]: bad['class'].append((g, e.is_a(), r[1]))
        if (e.Name or '') != (r[2] or ''): bad['name'].append((g, e.Name, r[2]))
        if storey(e) != r[3]: bad['storey'].append((g, storey(e), r[3]))
        if g in box and r[7] is not None:
            sized += 1; a, b = box[g], (r[7], r[8], r[9])
            if max(abs(x - y) for x, y in zip(a, b)) > 0.02: bad['size'].append((g, e.is_a(), [round(x, 3) for x in a], [round(x, 3) for x in b]))
    return same, sized, bad
same, sized, bad = compare(ours); extra = [r for g, r in ours.items() if g not in theirs]; miss = [e for g, e in theirs.items() if g not in ours]; miss_shape = [e for e in miss if e.GlobalId in box]
for k in bad:
    for x in bad[k][:6]: print(f'  §BETA_READER_DIFF {k} {x}')
for r in extra[:6]: print(f'  §BETA_READER_DIFF only_ours {r[:4]}')
for e in miss[:12]: print(f'  §BETA_READER_DIFF only_theirs {e.GlobalId} {e.is_a()} {e.Name} shape={"Y" if e.GlobalId in box else "N"}')
g0 = same[0] if same else None; red = compare({**ours, g0: [ours[g0][0], 'IfcNothing'] + ours[g0][2:]})[2]['class'] if g0 else []
n = sum(len(v) for v in bad.values()); v = 'INCONCLUSIVE' if not same or not sized or len(red) != len(bad['class']) + 1 else 'PASS' if not n and not extra and not miss_shape else 'FAIL'
print(f'§BETA_READER verdict={v} elements_in_both={len(same)} only_ours={len(extra)} only_theirs={len(miss)} (with a shape {len(miss_shape)}) sizes_compared={sized} wrong class={len(bad["class"])} name={len(bad["name"])} storey={len(bad["storey"])} size={len(bad["size"])} red={"caught" if len(red) == len(bad["class"]) + 1 else "MISSED"}')
sys.exit(0 if v == 'PASS' else 1 if v == 'FAIL' else 2)
