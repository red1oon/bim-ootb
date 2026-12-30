#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# ⚠ DO NOT REMOVE — W-RVT-PLANE-EDGE-LIMIT. SPEC: bim-ootb prompts/RVT_LANE.md §RVT-PLANE-EDGE-LIMIT. Read the § log after EVERY run; exit 0 is not evidence.
# ISSUE IT EXPOSES: a body was dropped whole ("shared curved edge leaves adjacent plane") because a saved edge sample of a curved face lay
#   a few thousandths of a millimetre off the neighbour plane, and the element was drawn as a stand-in box.
#   PE1 each stated element: the surface area and the box extents of our body equal those of the body Revit's own export gives it (bar 1 %)
#   PE2 each stated element no longer carries the refusal in our IFC (property SavedMeshRefusal)
#   PE3 files the patch must not move: the IFC text equals the reader's before the patch but for the stamps written at run time
#   RED PE1 on the output of the reader before the patch must FAIL for every element; PE3 with one line changed must FAIL
# INCONCLUSIVE, never PASS: no element judged, an id absent on a side, or a pair that is one and the same run.
#   PE_MEASURE=covers: PE1 asks only that every corner of Revit's body lie on ours within PE_COVER_MM (1); what ours has beyond is printed, NOT claimed.
# usage: PE_NEW=/ours.ifc PE_OLD=/before.ifc PE_REVIT=/revit.ifc [PE_IDS="id,id"] [PE_SAME="label=/before.ifc|/ours.ifc;…"] python3 viewer/tests/witness_rvt_plane_edge_limit.py
# It starts no reader: every .rvt run is its own capped command, made before it. Default ids = three sanitary fixtures of the public
# sample "BIM_Projekt_Golden_Nugget-Gebaeudetechnik" (Autodesk's Revit 2026 sample set).
import os, sys, zlib
import numpy as np
import ifcopenshell, ifcopenshell.geom, ifcopenshell.util.element as el

E = os.environ
IDS = [t for t in E.get('PE_IDS', '1963137,1963141,1965161').split(',') if t]
BAR = 1.0   # percent
STOP = E.get('PE_STOP', 'shared curved edge leaves adjacent plane')   # the refusal the element carried before
NAME = E.get('PE_NAME', 'W_RVT_PLANE_EDGE_LIMIT')
COVERS = E.get('PE_MEASURE') == 'covers'   # PE1 asks only that every corner of Revit's body lie on our body (bar PE_COVER_MM); what ours has beyond it is printed, not claimed
fails, judged, open_ = [], 0, []
KERNEL = ifcopenshell.geom.settings()


def say(claim, text, verdict):
    global judged
    judged += verdict != 'INCONCLUSIVE'
    (fails if verdict == 'FAIL' else open_ if verdict == 'INCONCLUSIVE' else []).append(claim)
    print('§%s_%s %s → %s' % (NAME, claim, text, verdict), flush=True)


def by_tag(f):
    return {e.Tag: e for e in f.by_type('IfcElement') if e.Tag}


def measure(e):
    """surface area (m2) and sorted box extents (m) of the element's body, in its own frame"""
    s = ifcopenshell.geom.create_shape(KERNEL, e)   # kept: its geometry is freed with it
    v = np.array(s.geometry.verts).reshape(-1, 3); f = np.array(s.geometry.faces).reshape(-1, 3)
    area = 0.5 * np.linalg.norm(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), axis=1).sum()
    return area, sorted(v.max(0) - v.min(0))


def world(e):
    w = ifcopenshell.geom.settings(); w.set('use-world-coords', True)
    s = ifcopenshell.geom.create_shape(w, e)
    return np.array(s.geometry.verts).reshape(-1, 3), np.array(s.geometry.faces).reshape(-1, 3)


def farthest(points, v, f):
    """the largest distance (m) from any of the points to the triangle mesh (v, f)"""
    a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]; ab, ac = b - a, c - a; worst = 0.
    for p in points:
        ap = p - a; d1, d2 = (ab * ap).sum(1), (ac * ap).sum(1); d00, d01, d11 = (ab * ab).sum(1), (ab * ac).sum(1), (ac * ac).sum(1)
        den = np.where(d00 * d11 - d01 * d01 == 0, 1, d00 * d11 - d01 * d01)
        s, t = (d11 * d1 - d01 * d2) / den, (d00 * d2 - d01 * d1) / den
        inside = (s >= 0) & (t >= 0) & (s + t <= 1); q = a + ab * s[:, None] + ac * t[:, None]
        best = np.linalg.norm(p - q, axis=1)[inside].min() if inside.any() else np.inf
        for x, y in ((a, b), (b, c), (c, a)):   # the nearest point may be on an edge
            e = y - x; u = np.clip(((p - x) * e).sum(1) / np.where((e * e).sum(1) == 0, 1, (e * e).sum(1)), 0, 1)
            best = min(best, np.linalg.norm(p - (x + e * u[:, None]), axis=1).min())
        worst = max(worst, best)
    return worst


def off(a, b):
    """largest relative difference, percent, of area and of each extent"""
    return 100 * max([abs(a[0] / b[0] - 1)] + [abs(x - y) / max(b[1]) for x, y in zip(a[1], b[1])])


def refusal(e):
    return ' '.join(str(v) for p in el.get_psets(e).values() for k, v in p.items() if k == 'SavedMeshRefusal')


def text(p):
    c = {}
    for line in open(p, errors='replace'):
        if line.startswith('FILE_NAME(') or '=IFCOWNERHISTORY(' in line:
            continue
        k = zlib.crc32(line.encode()); c[k] = c.get(k, 0) + 1
    return c


stamp = lambda p: next((l for l in open(p, errors='replace') if l.startswith('FILE_NAME(')), '')
if all(os.path.exists(E.get(k, '')) for k in ('PE_NEW', 'PE_OLD', 'PE_REVIT')):
    new, old, rev = (ifcopenshell.open(E[k]) for k in ('PE_NEW', 'PE_OLD', 'PE_REVIT'))
    tn, to, tr = by_tag(new), by_tag(old), by_tag(rev); red = seen = 0
    for tag in IDS:
        if tag not in tn or tag not in to or tag not in tr:
            say('PE1', 'id=%s is not on all three sides' % tag, 'INCONCLUSIVE'); continue
        if COVERS:
            bar = float(E.get('PE_COVER_MM', '1')); rv = world(tr[tag])[0]; now_, was_ = (1000 * farthest(rv, *world(x[tag])) for x in (tn, to))
            area = measure(tn[tag])[0] / measure(tr[tag])[0]; red += was_ > bar; seen += 1
            say('PE1', 'id=%s corners of Revit\'s body=%d farthest from our body mm=%.3f (before %.1f) bar=%.1f; our surface / Revit\'s=%.3f NOT CLAIMED' % (tag, len(rv), now_, was_, bar, area),
                'PASS' if now_ <= bar else 'FAIL')
            was, now = refusal(to[tag]), refusal(tn[tag])
            say('PE2', 'id=%s refusal before="%s" now="%s"' % (tag, was[:70], now[:70]), 'INCONCLUSIVE' if STOP not in was else 'FAIL' if now else 'PASS')
            continue
        try:
            r, a, b = measure(tr[tag]), measure(tn[tag]), measure(to[tag])
        except Exception as x:
            say('PE1', 'id=%s has a body that does not mesh (%s)' % (tag, str(x)[:60]), 'INCONCLUSIVE'); continue
        red += off(b, r) > BAR; seen += 1
        say('PE1', 'id=%s area m2 Revit=%.4f ours=%.4f before=%.4f off=%.2f%% (before %.2f%%) bar=%.1f%%' % (tag, r[0], a[0], b[0], off(a, r), off(b, r), BAR),
            'PASS' if off(a, r) <= BAR else 'FAIL')
        was, now = refusal(to[tag]), refusal(tn[tag])
        say('PE2', 'id=%s refusal before="%s" now="%s"' % (tag, was[:70], now[:70]), 'INCONCLUSIVE' if STOP not in was else 'FAIL' if now else 'PASS')
    say('RED1', 'the reader before the patch fails %d of %d judged' % (red, seen), 'INCONCLUSIVE' if not seen else 'PASS' if red == seen else 'FAIL')
else:
    say('PE1', 'PE_NEW, PE_OLD, PE_REVIT not all given', 'INCONCLUSIVE')
for n, item in enumerate(filter(None, E.get('PE_SAME', '').split(';'))):
    lab, pair = item.split('=', 1); a, b = pair.split('|')
    if stamp(a) == stamp(b):
        say('PE3', 'file=%s both are one run' % lab, 'INCONCLUSIVE'); continue
    x, y = text(a), text(b); d = sum(abs(x.get(k, 0) - y.get(k, 0)) for k in set(x) | set(y))
    say('PE3', 'file=%s lines=%d different=%d' % (lab, sum(x.values()), d), 'PASS' if not d and x else 'FAIL')
    if n == 0:
        k = next(iter(x)); z = dict(x); z[k] -= 1; z[k ^ 1] = z.get(k ^ 1, 0) + 1
        say('RED3', 'one line changed is seen', 'PASS' if z != y else 'FAIL')
v = 'FAIL' if fails else 'INCONCLUSIVE' if not judged or 'PE1' in open_ else 'PASS'
print('§%s verdict=%s judged=%d fail=%d inconclusive=%d' % (NAME, v, judged, len(fails), len(open_)))
sys.exit({'PASS': 0, 'FAIL': 1}.get(v, 2))
