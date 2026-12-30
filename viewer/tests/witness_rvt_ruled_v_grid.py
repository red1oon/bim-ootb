#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# ⚠ DO NOT REMOVE — W-RVT-RULED-V-GRID. SPEC: bim-ootb prompts/RVT_LANE_LOG.md §RVT-RULED-V-GRID. Read the § log after EVERY run; exit 0 is not evidence.
# ISSUE IT EXPOSES: a ruled face is a straight line across its rail, yet the reader cut that direction into as many steps as the profile's own
#   curve asks along it; patch 0018 cuts across only as the twist asks. The witness judges that the SHAPE is the same and the triangles fewer:
#   VG1 every element with a body on both sides: its surface area and box extents are those of before (bar 0.1 %)
#   VG2 the triangles of the file's tessellated bodies fall (the counts printed), and no element has more than before
#   VG3 the same elements carry a refusal before and after (property SavedMeshRefusal): no body is traded for a box
#   RED VG1 with one element's area changed by 1 % must FAIL; VG2 on the file before the patch against itself must not report a fall
# INCONCLUSIVE, never PASS: no element judged, or no element of the file changes its triangles (the patch is a NO-OP on that file).
# usage: VG_NEW=/ours.ifc VG_OLD=/before.ifc python3 viewer/tests/witness_rvt_ruled_v_grid.py
#   default pair = a public Autodesk sample read before and after the patch (each read is its own capped command).
import os, re, sys
import numpy as np
import ifcopenshell, ifcopenshell.geom, ifcopenshell.util.element as el

E = os.environ; NAME = E.get('VG_NAME', 'W_RVT_RULED_V_GRID'); BAR = 0.1   # VG_NAME: the same judge under another patch's name (W-RVT-CYL-V-ROWS)
fails, judged, open_ = [], 0, []


def say(claim, text, verdict):
    global judged
    judged += verdict != 'INCONCLUSIVE'
    (fails if verdict == 'FAIL' else open_ if verdict == 'INCONCLUSIVE' else []).append(claim)
    print('§%s_%s %s → %s' % (NAME, claim, text, verdict), flush=True)


def bodies(f):
    out = {}; tag = {e.id(): e.Tag for e in f.by_type('IfcElement') if e.Tag and e.Representation}
    if not tag:
        return out
    # the same shapes as one at a time, on several cores
    for g in ifcopenshell.geom.iterate(ifcopenshell.geom.settings(), f, int(E.get('VG_CORES', '6')), include=[f.by_id(i) for i in tag]):
        v = np.array(g.geometry.verts).reshape(-1, 3); t = np.array(g.geometry.faces).reshape(-1, 3)
        if len(t):
            a = 0.5 * np.linalg.norm(np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]), axis=1).sum()
            out[tag[g.id]] = (a, tuple(sorted(v.max(0) - v.min(0))), len(t))
    return out


def facesets(path):
    """triangles written in the file's tessellated face sets (each shape once, as the file holds it)"""
    n = 0
    for line in open(path, errors='replace'):
        if '=IFCTRIANGULATEDFACESET(' in line:
            n += len(re.findall(r'\(\d+,\d+,\d+\)', line[line.index('(('):]))
    return n


def refused(f):
    return {e.Tag for e in f.by_type('IfcElement') if e.Tag and any(k == 'SavedMeshRefusal' and v for p in el.get_psets(e).values() for k, v in p.items())}


if not all(os.path.exists(E.get(k, '')) for k in ('VG_NEW', 'VG_OLD')):
    say('VG1', 'VG_NEW, VG_OLD not both given', 'INCONCLUSIVE')
else:
    new, old = ifcopenshell.open(E['VG_NEW']), ifcopenshell.open(E['VG_OLD'])
    bn, bo = bodies(new), bodies(old); both = sorted(set(bn) & set(bo))
    off = lambda a, b: 100 * max([abs(a[0] / b[0] - 1) if b[0] else 0] + [abs(x - y) / max(b[1]) for x, y in zip(a[1], b[1])])
    moved = [t for t in both if off(bn[t], bo[t]) > BAR]; fewer = [t for t in both if bn[t][2] < bo[t][2]]; more = [t for t in both if bn[t][2] > bo[t][2]]
    worst = max((off(bn[t], bo[t]) for t in fewer), default=0)
    say('VG1', 'bodies on both sides=%d (only one side: %d); with fewer triangles=%d, their largest change of surface or extent=%.5f%%; over the bar anywhere=%d bar=%.1f%%'
        % (len(both), len(set(bn) ^ set(bo)), len(fewer), worst, len(moved), BAR),
        'INCONCLUSIVE' if not fewer else 'PASS' if not moved and not (set(bn) ^ set(bo)) else 'FAIL')
    if both:
        t = both[0]; z = (bn[t][0] * 1.01, bn[t][1], bn[t][2])
        say('RED1', 'one body\'s surface changed by 1 % is seen', 'PASS' if off(z, bo[t]) > BAR else 'FAIL')
    fo, fn = facesets(E['VG_OLD']), facesets(E['VG_NEW'])
    say('VG2', 'triangles in the file\'s face sets %d -> %d (%.1f %% fewer); elements with more triangles than before=%d' % (fo, fn, 100 * (fo - fn) / max(fo, 1), len(more)),
        'INCONCLUSIVE' if not fewer else 'PASS' if fn < fo and not more else 'FAIL')
    say('RED2', 'the file before the patch against itself reports no fall', 'PASS' if not facesets(E['VG_OLD']) < fo else 'FAIL')
    ro, rn = refused(old), refused(new)
    say('VG3', 'elements with a refusal before=%d now=%d; newly refused=%d' % (len(ro), len(rn), len(rn - ro)), 'PASS' if not (rn - ro) else 'FAIL')
v = 'FAIL' if fails else 'INCONCLUSIVE' if not judged or open_ else 'PASS'
print('§%s verdict=%s judged=%d fail=%d inconclusive=%d' % (NAME, v, judged, len(fails), len(open_)))
sys.exit({'PASS': 0, 'FAIL': 1}.get(v, 2))
