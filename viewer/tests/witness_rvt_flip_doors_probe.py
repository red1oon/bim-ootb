# SPDX-License-Identifier: MIT
# ⚠ DO NOT REMOVE — probe of W-RVT-FLIP-DOORS (viewer/tests/witness_rvt_flip_doors.js; spec prompts/RVT_LANE.md §RVT-FLIP-SHIP). Counts only.
# (plain python3, not -I: ifcopenshell lives in the user site, like the lane's other numpy probes)
# usage: python3 witness_rvt_flip_doors_probe.py doors REVIT.ifc OURS1.ifc [OURS2.ifc ...]   (Revit's own IFC opened ONCE)
#        python3 witness_rvt_flip_doors_probe.py hist OURS.ifc
# doors: per door matched to Revit's by ElementId (IfcDoor Tag, else the trailing :id of its Name), the SORTED local extents (m) of its
#        body; "within" = all three differ by <= 0.05 m. Lifted from the scratch probe door_dims.py that measured 7/80 -> 76/80.
# hist:  how many products each reader BodySource tag produced, and the whole entity histogram (so "no regression" is a number).
#        python3 witness_rvt_flip_doors_probe.py ids A.ifc B.ifc
# ids:   the Revit ElementIds that carry a body (openings apart) in A and in B: how many of B's A does not have (lost) and how many only A has
#        (added). §RVT-PIN-10A3C6AE: a newer reader exports categories an older one did not, so "the same count" is no longer the claim.
import sys, re, collections
if sys.argv[1] == 'hist':
    bs = collections.Counter(); ent = collections.Counter()
    for line in open(sys.argv[2], encoding='utf-8', errors='replace'):
        m = re.match(r"#\d+\s*=\s*(IFC[A-Z0-9]+)\(", line)
        if m: ent[m.group(1)] += 1
        if "'BodySource'" in line:
            t = re.search(r"IFCTEXT\('([^']*)'\)", line); bs[t.group(1) if t else '?'] += 1
    print('§FLIP_HIST file_entities=%d products=%d bodysource=%s' % (sum(ent.values()),
          sum(v for k, v in ent.items() if k in ('IFCDOOR','IFCWINDOW','IFCWALL','IFCWALLSTANDARDCASE','IFCSLAB','IFCCOLUMN','IFCBEAM','IFCFURNISHINGELEMENT','IFCBUILDINGELEMENTPROXY','IFCSANITARYTERMINAL','IFCLIGHTFIXTURE','IFCMEMBER','IFCPLATE','IFCROOF','IFCSTAIR','IFCRAILING','IFCCOVERING','IFCOPENINGELEMENT')),
          sorted(bs.items())))
    print('§FLIP_ENT ' + repr(sorted(ent.items())))
    sys.exit(0)
import ifcopenshell, ifcopenshell.geom as g, numpy as np
st = g.settings(); st.set('use-world-coords', False)
def eid(e):
    t = getattr(e, 'Tag', None)
    if t and str(t).isdigit(): return str(t)
    m = re.search(r':(\d{3,9})$', e.Name or ''); return m.group(1) if m else None
if sys.argv[1] == 'ids':
    S = []
    for path in sys.argv[2:4]:
        f = ifcopenshell.open(path); S.append({eid(e) for e in f.by_type('IfcElement') if e.Representation and not e.is_a('IfcOpeningElement')} - {None}); del f
    a, b = S; ctl = a - set(sorted(a & b)[:1])                           # RED: A with one of B's ids taken out must read one more lost
    print('§FLIP_IDS a=%d b=%d lost=%d added=%d red_one_id_removed_lost=%d' % (len(a), len(b), len(b - a), len(a - b), len(b - ctl) - len(b - a)))
    sys.exit(0)
def dims(e):
    try: s = g.create_shape(st, e)
    except Exception: return None
    v = np.array(s.geometry.verts).reshape(-1, 3)
    if not len(v): return None
    return np.sort(v.max(0) - v.min(0)), len(s.geometry.faces) // 3
rev = ifcopenshell.open(sys.argv[2]); Id = {eid(e): e for e in rev.by_type('IfcDoor')}; RD = {k: dims(e) for k, e in Id.items()}
print('§FLIP_REVIT_DOORS n=%d with_body=%d' % (len(Id), sum(1 for v in RD.values() if v)))
for path in sys.argv[3:]:
    A = ifcopenshell.open(path); n = ok = 0; worst = []; tri = []
    for d in A.by_type('IfcDoor'):
        b = RD.get(eid(d)); a = dims(d)
        if not b or not a: continue
        n += 1; diff = np.abs(a[0] - b[0]).max(); ok += int(diff <= 0.05); worst.append(diff); tri.append((a[1], b[1]))
    w = np.array(worst) if worst else np.array([0.0]); t = np.array(tri) if tri else np.zeros((1, 2))
    print('§FLIP_DOORS file=%s judged=%d within_0.05m=%d median_diff_m=%.3f p90=%.3f max=%.3f ours_tris_median=%d revit_tris_median=%d' %
          (path.rsplit('/', 1)[-1], n, ok, np.median(w), np.percentile(w, 90), w.max(), int(np.median(t[:, 0])), int(np.median(t[:, 1]))))
