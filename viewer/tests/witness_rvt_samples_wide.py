#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# ⚠ DO NOT REMOVE — W-RVT-SAMPLES-WIDE. SPEC: bim-ootb prompts/RVT_LANE_LOG.md §RVT-SAMPLES-WIDE. Read the § log after EVERY run; exit 0 is not evidence.
# ISSUE IT EXPOSES: patch 0017 lets a shared edge agree at 0.3 mm where the strict test fails, and keeps the body only where its mesh closes.
#   On the PUBLIC samples no such body closes, so this witness can judge the ADMISSION only, never a drawn body:
#   SA1 every element that carried "shared edge surface samples disagree" alone before the patch now carries the admission's own reason
#       ("a mesh whose shared edge agrees only at the wide limit doesn't close") or another stop of the reader: none is silently drawn
#   SA2 no element of the file has another body than before (surface area and box extents, bar 1e-6 relative)
#   RED SA1 on the file before the patch (old against old) finds no element with the admission's reason; SA2 with one element's area
#       changed by 1 % must FAIL
# NO-OP, said as such: the drawn bodies (13 on a private model, each closed, Revit's surface and volume to 0.01 %) are not on public files.
# INCONCLUSIVE, never PASS: no element carried the stop before, or a side is absent.
# usage: SW_NEW=/ours.ifc SW_OLD=/before.ifc python3 viewer/tests/witness_rvt_samples_wide.py
#   default pair = the public sample "Snowdon Towers Sample Facades" read before and after the patch (each read is its own capped command).
import os, sys
import numpy as np
import ifcopenshell, ifcopenshell.geom, ifcopenshell.util.element as el

E = os.environ; NAME = 'W_RVT_SAMPLES_WIDE'; STOP = 'shared edge surface samples disagree'; ADMIT = "agrees only at the wide limit doesn't close"
fails, judged, open_ = [], 0, []


def say(claim, text, verdict):
    global judged
    judged += verdict not in ('INCONCLUSIVE', 'NO-OP')
    (fails if verdict == 'FAIL' else open_ if verdict == 'INCONCLUSIVE' else []).append(claim)
    print('§%s_%s %s → %s' % (NAME, claim, text, verdict), flush=True)


def refusal(e):
    return ' '.join(str(v) for p in el.get_psets(e).values() for k, v in p.items() if k == 'SavedMeshRefusal')


def bodies(f):
    out = {}; s = ifcopenshell.geom.settings()
    for e in f.by_type('IfcElement'):
        if not e.Tag or not e.Representation:
            continue
        try:
            g = ifcopenshell.geom.create_shape(s, e)
        except Exception:
            continue
        v = np.array(g.geometry.verts).reshape(-1, 3); t = np.array(g.geometry.faces).reshape(-1, 3)
        if not len(t):
            continue
        a = 0.5 * np.linalg.norm(np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]), axis=1).sum()
        out[e.Tag] = (a, tuple(sorted(v.max(0) - v.min(0))))
    return out


if not all(os.path.exists(E.get(k, '')) for k in ('SW_NEW', 'SW_OLD')):
    say('SA1', 'SW_NEW, SW_OLD not both given', 'INCONCLUSIVE')
else:
    new, old = ifcopenshell.open(E['SW_NEW']), ifcopenshell.open(E['SW_OLD'])
    rn = {e.Tag: refusal(e) for e in new.by_type('IfcElement') if e.Tag}; ro = {e.Tag: refusal(e) for e in old.by_type('IfcElement') if e.Tag}
    held = [t for t, r in ro.items() if r.strip().replace('partial: ', '') == STOP]
    admitted = [t for t in held if ADMIT in rn.get(t, '')]; other = [t for t in held if rn.get(t) and ADMIT not in rn[t]]; bare = [t for t in held if not rn.get(t)]
    say('SA1', 'held by the stop alone before=%d; now the admission\'s reason=%d, another stop=%d, no reason at all=%d' % (len(held), len(admitted), len(other), len(bare)),
        'INCONCLUSIVE' if not held else 'PASS' if admitted and not bare else 'FAIL')
    say('RED1', 'the file before the patch holds %d elements with the admission\'s reason' % sum(ADMIT in r for r in ro.values()),
        'PASS' if not any(ADMIT in r for r in ro.values()) else 'FAIL')
    bn, bo = bodies(new), bodies(old); both = sorted(set(bn) & set(bo))
    off = lambda a, b: max([abs(a[0] / b[0] - 1) if b[0] else 0] + [abs(x - y) / max(b[1]) for x, y in zip(a[1], b[1])])
    moved = [t for t in both if off(bn[t], bo[t]) > 1e-6]
    say('SA2', 'bodies on both sides=%d (only one side: %d) with another body than before=%d' % (len(both), len(set(bn) ^ set(bo)), len(moved)),
        'INCONCLUSIVE' if not both else 'PASS' if not moved and not (set(bn) ^ set(bo)) else 'FAIL')
    if both:
        t = both[0]; z = (bn[t][0] * 1.01, bn[t][1])
        say('RED2', 'one body\'s surface changed by 1 % is seen', 'PASS' if off(z, bo[t]) > 1e-6 else 'FAIL')
    say('DRAWN', 'no public element is drawn by this patch: the drawn bodies are judged on a private model (prompts/RVT_LANE_LOG.md, counts only)', 'NO-OP')
v = 'FAIL' if fails else 'INCONCLUSIVE' if not judged or open_ else 'PASS'
print('§%s verdict=%s (the admission only; drawn bodies NO-OP on public files) judged=%d fail=%d inconclusive=%d' % (NAME, v, judged, len(fails), len(open_)))
sys.exit({'PASS': 0, 'FAIL': 1}.get(v, 2))
