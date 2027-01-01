# Reads the ends, the stated joints and the straight parts' boxes of an IFC into the JSON common/joint_walk.js takes.
# usage: python3 gen_joint_walk_ends.py <model.ifc> <out.json[.gz]>      Spec: bim-compiler prompts/datacentre_cabling.md §B2
# Numbers only: parts are 0..n-1, no name, tag or guid leaves the model.
import sys, json, gzip, collections, numpy as np, ifcopenshell, ifcopenshell.util.placement as pl, ifcopenshell.util.unit as uu
f = ifcopenshell.open(sys.argv[1]); SC = uu.calculate_unit_scale(f)
owner = {r.RelatingPort.id(): r.RelatedElement for r in f.by_type('IfcRelConnectsPortToElement') if r.RelatedElement}
if f.schema != 'IFC2X3':
    for r in f.by_type('IfcRelNests'):
        for o in r.RelatedObjects:
            if o.is_a('IfcDistributionPort'): owner[o.id()] = r.RelatingObject
P, Z, skipped = {}, {}, 0
for p in f.by_type('IfcDistributionPort'):
    if p.id() in owner and p.ObjectPlacement: m = pl.get_local_placement(p.ObjectPlacement); P[p.id()] = m[:3, 3] * SC; Z[p.id()] = m[:3, 2]
    else: skipped += 1
by = collections.defaultdict(list)
for p in P: by[owner[p].id()].append(p)
# does the end's own axis point out of its part? judged on the parts with two ends; one answer for the whole file
out = [(P[p] - (P[a] + P[b]) / 2) @ Z[p] > 0 for a, b in (v for v in by.values() if len(v) == 2) for p in (a, b)]
share = float(np.mean(out)); S = 1 if share > .5 else -1
pid = {e: i for i, e in enumerate(sorted(by))}; eid = {p: i for i, p in enumerate(sorted(P))}
r5 = lambda v: [round(float(x), 5) for x in v]; r6 = lambda v: [round(float(x), 7) for x in v]
ends = [dict(id=eid[p], part=pid[owner[p].id()], p=r5(P[p]), o=r6(S * Z[p])) for p in sorted(P)]
joints = [[eid[r.RelatingPort.id()], eid[r.RelatedPort.id()]] for r in f.by_type('IfcRelConnectsPorts') if r.RelatingPort.id() in P and r.RelatedPort.id() in P]
sides, nobox = [], 0
for e, ps in by.items():
    if len(ps) != 2 or not np.allclose(abs(Z[ps[0]] @ Z[ps[1]]), 1, atol=1e-3): continue
    el = f.by_id(e); it = [i for r in (el.Representation.Representations if el.Representation else []) if r.RepresentationIdentifier == 'Body' for i in r.Items]
    if len(it) == 1 and it[0].is_a('IfcMappedItem') and not it[0].MappingTarget.Scale: it = [i for i in it[0].MappingSource.MappedRepresentation.Items]
    pr = it[0].SweptArea if len(it) == 1 and it[0].is_a('IfcExtrudedAreaSolid') else None
    if pr is None or not (pr.is_a('IfcRectangleProfileDef') or pr.is_a('IfcCircleProfileDef')): nobox += 1; continue
    M = pl.get_local_placement(el.ObjectPlacement) @ pl.get_axis2placement(it[0].Position)
    z = P[ps[1]] - P[ps[0]]; L = float(np.linalg.norm(z)); x = M[:3, 0]
    if pr.Position and pr.Position.is_a('IfcAxis2Placement2D') and pr.Position.RefDirection: c, s = pr.Position.RefDirection.DirectionRatios[:2]; n = (c * c + s * s) ** .5; x = (M[:3, 0] * c + M[:3, 1] * s) / n
    hx, hy = (pr.XDim / 2, pr.YDim / 2) if pr.is_a('IfcRectangleProfileDef') else (pr.Radius, pr.Radius)
    # the body's own three axes and half sizes; the run is the one the ends lie along (a tray is swept along its run or up its height, both occur)
    A = [(x, hx * SC), (np.cross(M[:3, 2], x), hy * SC), (M[:3, 2], it[0].Depth * SC / 2)]
    run = [i for i in range(3) if L > 1e-6 and abs(A[i][0] @ z) > .999 * L and abs(A[i][1] * 2 - L) < .01 + .001 * L]
    if len(run) != 1: nobox += 1; continue
    u, v = [A[i] for i in range(3) if i != run[0]]
    sides.append(dict(part=pid[e], c=r5((P[ps[0]] + P[ps[1]]) / 2), ax=[r6(u[0]), r6(v[0]), r6(z / L)], h=[round(float(u[1]), 5), round(float(v[1]), 5), round(L / 2, 5)]))
d = dict(ends=ends, joints=joints, sides=sides)
(gzip.open if sys.argv[2].endswith('.gz') else open)(sys.argv[2], 'wt').write(json.dumps(d, separators=(',', ':')))
print('§JW_ENDS parts=%d ends=%d skipped=%d joints=%d straight_with_box=%d without=%d axis_out=%.1f%%' % (len(pid), len(ends), skipped, len(joints), len(sides), nobox, 100 * max(share, 1 - share)))
