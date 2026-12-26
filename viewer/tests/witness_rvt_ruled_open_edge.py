#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# ⚠ DO NOT REMOVE — W-RVT-RULED-OPEN-EDGE. SPEC: bim-ootb prompts/RVT_LANE.md §RVT-RULED-OPEN-EDGE. Read the § log after EVERY run; exit 0 is not evidence.
# ISSUE IT EXPOSES: a body with a ruled face whose edge names one face only was dropped whole, and the element drawn as a box or as an uncut wall.
#   RO1 each stated element's volume in our IFC equals the NetVolume Revit states for it in its own export (bar 0.5 %)
#   RO3 an element that is still not equal is closer to that figure than before the patch; it is NOT claimed right
#   RO2 files without such a body: the IFC text equals the reader's before the patch but for the two stamps written at run time
#   RED RO1 on the output of the reader before the patch must FAIL for every element; RO2 with one digit changed must FAIL
# INCONCLUSIVE, never PASS: no element judged, no NetVolume in Revit's file, or a pair that is one and the same run.
# usage: RO_NEW=/ours.ifc RO_OLD=/before.ifc RO_REVIT=/revit.ifc [RO_IDS="id,id"] [RO_CLOSER="id"] [RO_SAME="label=/before.ifc|/ours.ifc;…"] python3 viewer/tests/witness_rvt_ruled_open_edge.py
# It starts no reader: every .rvt run is its own capped command, made before it. Default ids = Autodesk's public Snowdon Towers Architectural.
import os, re, sys, zlib
import ifcopenshell, ifcopenshell.geom, ifcopenshell.util.element as el, ifcopenshell.util.shape as sh, ifcopenshell.util.unit as un

E = os.environ
IDS = E.get('RO_IDS', '1054763,1054757,1054768,1055888').split(',')
CLOSER = [t for t in E.get('RO_CLOSER', '1055451').split(',') if t]
BAR = 0.5   # percent
fails, judged, open_ = [], 0, []


def say(claim, text, verdict):
    global judged
    judged += verdict != 'INCONCLUSIVE'
    (fails if verdict == 'FAIL' else open_ if verdict == 'INCONCLUSIVE' else []).append(claim)
    print('§W_RVT_RULED_OPEN_EDGE_%s %s → %s' % (claim, text, verdict), flush=True)


def by_tag(f):
    return {e.Tag: e for e in f.by_type('IfcElement') if e.Tag}


def volume(e, kernel=ifcopenshell.geom.settings()):
    s = ifcopenshell.geom.create_shape(kernel, e)
    return sh.get_volume(s.geometry)


def stated(f, e):
    q = [v.get('NetVolume') for v in el.get_psets(e, qtos_only=True).values() if v.get('NetVolume')]
    return q[0] * un.calculate_unit_scale(f, 'VOLUMEUNIT') if q else None


def text(p):
    c = {}
    for line in open(p, errors='replace'):
        if line.startswith('FILE_NAME(') or '=IFCOWNERHISTORY(' in line:
            continue
        k = zlib.crc32(line.encode()); c[k] = c.get(k, 0) + 1
    return c


stamp = lambda p: next((l for l in open(p, errors='replace') if l.startswith('FILE_NAME(')), '')
if all(os.path.exists(E.get(k, '')) for k in ('RO_NEW', 'RO_OLD', 'RO_REVIT')):
    new, old, rev = (ifcopenshell.open(E[k]) for k in ('RO_NEW', 'RO_OLD', 'RO_REVIT'))
    tn, to, tr = by_tag(new), by_tag(old), by_tag(rev); red = 0
    for tag in IDS + CLOSER:
        want = stated(rev, tr[tag]) if tag in tr else None
        if not want or tag not in tn or tag not in to:
            say('RO1', 'id=%s has no NetVolume or no body to judge' % tag, 'INCONCLUSIVE'); continue
        a, b = volume(tn[tag]), volume(to[tag]); off = lambda v: 100 * abs(v / want - 1); red += off(b) > BAR
        line = 'id=%s Revit=%.4f ours=%.4f before=%.4f m3 off=%.2f%% (before %.2f%%)' % (tag, want, a, b, off(a), off(b))
        if tag in IDS:
            say('RO1', line + ' bar=%.1f%%' % BAR, 'PASS' if off(a) <= BAR else 'FAIL')
        else:
            say('RO3', line + ' closer, not right', 'PASS' if off(a) < off(b) else 'FAIL')
    say('RED1', 'the reader before the patch fails %d of %d' % (red, len(IDS + CLOSER)), 'PASS' if red == len(IDS + CLOSER) else 'FAIL')
else:
    say('RO1', 'RO_NEW, RO_OLD, RO_REVIT not all given', 'INCONCLUSIVE')
for n, item in enumerate(filter(None, E.get('RO_SAME', '').split(';'))):
    lab, pair = item.split('=', 1); a, b = pair.split('|')
    if stamp(a) == stamp(b):
        say('RO2', 'file=%s both are one run' % lab, 'INCONCLUSIVE'); continue
    x, y = text(a), text(b); d = sum(abs(x.get(k, 0) - y.get(k, 0)) for k in set(x) | set(y))
    say('RO2', 'file=%s lines=%d different=%d' % (lab, sum(x.values()), d), 'PASS' if not d and x else 'FAIL')
    if n == 0:
        k = next(iter(x)); z = dict(x); z[k] -= 1; z[k ^ 1] = z.get(k ^ 1, 0) + 1
        say('RED2', 'one line changed is seen', 'PASS' if z != y else 'FAIL')
v = 'FAIL' if fails else 'INCONCLUSIVE' if not judged or 'RO1' in open_ else 'PASS'
print('§W_RVT_RULED_OPEN_EDGE verdict=%s judged=%d fail=%d inconclusive=%d' % (v, judged, len(fails), len(open_)))
sys.exit({'PASS': 0, 'FAIL': 1}.get(v, 2))
