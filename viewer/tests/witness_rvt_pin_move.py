#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# ⚠ DO NOT REMOVE — W-RVT-PIN-MOVE. SPEC: bim-ootb prompts/RVT_LANE.md §RVT-PIN-AC16C88, §RVT-PIN-C696CD4, §RVT-PIN-10A3C6AE. Read the § log after EVERY run; exit 0 is not evidence.
# ISSUE IT EXPOSES: moving the pinned .rvt reader to a newer upstream commit brings every upstream change since the old pin, not only the
#   one we wanted. Does the NEW reader write the same model as the OLD one on our files, and is every body that changed a body that got
#   closer to AUTODESK'S OWN geometry of it (a number, never a look)? A wrong answer shows as an element that appears or vanishes, a changed
#   body that Revit's own IFC does not back, or a tab reader (wasm) that no longer matches the native one.
#   PM0 RED: a file against itself = 0 changed bodies; against a copy with ONE coordinate altered = at least 1 (the compare can see a change)
#   PM1 every file read by both readers (exit 0, an IFC written); a file that was not = INCONCLUSIVE, named
#   PM2 the same elements (compared by class + Revit ElementId, else GlobalId). One on one side only is judged, never waved through
#       (§RVT-PIN-C696CD4: an upstream commit may newly export a class, or stop writing a body Revit does not write): NEW side only = BETTER if
#       Revit's own IFC (or the Autodesk-written .nwc) has a body under that ElementId, FAIL if it has none; OLD side only = FAIL if Revit has a
#       body under that id, BETTER if it has none; no Autodesk reference for the file = counted, the verdict says PARTIAL
#       (§RVT-PIN-10A3C6AE, two cases the key class + ElementId cannot judge, each with its own rule:)
#       a CLASS CHANGE under one ElementId is ONE element, judged by the class Revit's file gives that ElementId: the NEW class = BETTER, the
#       OLD class = FAIL, neither or no Revit file = counted, PARTIAL; its body must be the same text, else it is counted (class_change_other_body).
#       An element with NO ElementId (a storey's grid: Revit makes its GlobalId up at export) is judged by its GlobalId where Revit's file has
#       it, else per class by COUNT: no more of that class on the new side than Revit's file holds = backed, more = FAIL; a class whose count
#       falls below Revit's = FAIL. The grids' axes are printed (ours, Revit's): a measurement.
#       An .nwc is of an EARLIER save and holds only what its view drew: an ElementId above its largest one is newer than the .nwc, which
#       cannot speak of it = counted, PARTIAL (found on the school: 143 new valves, every id above the .nwc's largest, and the .nwc holds none
#       of the 827 pipes and fittings the old reader already wrote). An id it could have held and does not have stays a FAIL.
#       PM2_RED: the same judge with the two sides swapped (the move undone) must report an element NOT backed, on the first file where an
#       element was backed (the judge can fail on these).
#   PM3 bodies: the IFCs with their write-time stamps blanked are identical, or the changed bodies are listed by class; each changed body
#       with a Revit IFC given is judged against Revit's own body: closer or equal = better; one further = FAIL;
#       a changed body with no Revit IFC to judge it = counted, the verdict says PARTIAL; an opening is judged against the one Revit's same door fills.
#       WHAT is compared (§RVT-PIN-C696CD4, two faults of the first judge, each with a RED line below): the NET body on every side = the body
#       with its own voids cut out (IfcRelVoidsElement): Revit writes a wall uncut and its cut as an opening, a reader may write the cut inside the
#       body; body against body would compare cut with uncut. And volume is summed about the body's own centre: a Revit IFC sits at map
#       coordinates (millions of metres), where a sum about the origin loses the millimetres. With the file's frame (PIN_FRAME, {R,t}: Revit =
#       R x + t; checked on unchanged bodies first, PM3_FRAME: printed for every file with a frame and a Revit IFC, also when no body
#       changed; unchanged walls where the file has walls, else unchanged bodies of any class) the measure is the worst distance between the
#       two net surfaces, both ways (mm);
#       without one, net volume. Nothing left of a body on our side before AND after = SAME. The uncut body further from Revit's while the net
#       one is not = counted on the PM3 line (uncut_body_further), never hidden.
#       Two stated rules, each printed on its line: (i) we write the same voids before and after, fewer than Revit, and the net body reads
#       further: the missing void is in both alike, so the uncut body judges (void_missing_before_and_after counts it); (ii) Revit's net body
#       came back uncut though one of its voids reaches into the wall: the kernel did not cut it, there is no reference body = UNJUDGED.
#       PIN_REVIT_OTHER_SAVE="label=/revit.ifc": a Revit IFC known to be ANOTHER save of that file is measured and counted, never a verdict.
#       A body judged against an .nwc box is read from the file's own point list, never through the geometry kernel (2026-12-23: the kernel gave
#       another size on each read of one dense open-seamed triangle set, and a wrong "24 to 54 m off" had stood for a day because of it); a block
#       (an extrusion) is read by the kernel twice and counted unreadable if the two reads differ. Triangle counts are compared on the ratio scale
#       (a 12-triangle block is not "nearer" to Autodesk's 6,221 than a 40,504-triangle shape of the right size).
#       PM3_RED: the same mesh moved to map coordinates must give the same volume (the centred sum does, the origin sum does not), and a
#       Revit body that has voids must be smaller net than uncut (the judge can see a void).
#       PM3_JUDGED not_measured (§RVT-BEAM-SHAPE): a changed body the judge could not measure (Revit's file has that ElementId under ANOTHER class, so
#       class + ElementId finds nothing) is counted on the file's own line. Until 2026-12-23 that line printed unjudged=0 beside 8 such bodies; the
#       verdict's "changed bodies unjudged" counted them all along.
#   PM4 measurement: saved-mesh refusal reasons that changed, seconds and peak memory per reader
#   PM5 the tab's reader: the vendored wasm (Node, the page's own two calls) writes the same IFC as the NEW native reader on a public sample
#   PM6 the tab's limit (§RVT-PIN-C696CD4): upstream reads 8,000,000 values of one saved graph on a 64-bit build and 1,000,000 on a 32-bit one
#       (the tab). For every file THE PRODUCT LETS THE TAB OPEN (its size is not over RVT_MAX_BYTES, read from viewer/rvt_open.js; the Modeller's
#       modeller/rvt_params.js must hold the same number, else FAIL), the NEW reader run once more with
#       --saved-mesh-graph-values 1000000 must report 0 'native field value budget exceeded' refusals, as its default run does. RED control:
#       PIN_BUDGET_RED=<diagnostics of a run that hit the limit> must show a count above 0. No file judged = INCONCLUSIVE, never PASS.
#       PM6_GATE (§RVT-PIN-10A3C6AE): a file OVER that size is read by the 64-bit instrument, never by the tab, so it is not a tab file and not
#       a PM6 verdict; it is still run at the tab's limit and its loss is PRINTED, because it is the proof that the size gate may not be raised
#       without raising the limit. (Until 2026-12-23 the population was "native peak under 4 GiB", wider than the product's own gate: it called a
#       FAIL on a file no tab can open. The spec's words were always "every file the tab can read".)
# Private inputs by ENV path, never committed; file names never reach the log (labels do); counts only.
# usage: PIN_OLD=<old rvt-ifc> PIN_NEW=<new rvt-ifc> PIN_FILES="label=/path/a.rvt;label2=/path/b.rvt" [PIN_REVIT="label=/path/revit.ifc;…"]
#        [PIN_NWC_BOXES="label=/path/boxes.json;…"  {ElementId: {box:[x0,y0,z0,x1,y1,z1], tris:n}} read from the Autodesk-written .nwc of the file:
#         used where no Revit IFC is given: the new body's world box within 5 cm of the .nwc's AND its triangle count no further from the .nwc's]
#        [PIN_WASM_SAMPLE=/path/public.rvt] [PIN_REVIT_OTHER_SAVE="label=/revit.ifc;…"] [PIN_FRAME="label=/frame.json;…"] [PIN_BUDGET_RED=/path/diag.json] [PIN_LOCK=/lock (files over 500 MB)] [PIN_WORK=dir outside the repo] [PIN_REUSE=1] python3 viewer/tests/witness_rvt_pin_move.py
# Every reader run is its own capped scope (an uncapped reader on a 1 GB file killed the terminal twice).
import math, sys, os, re, json, mmap, hashlib, subprocess, collections, time

E = os.environ
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
WORK = E.get('PIN_WORK') or os.path.expanduser('~/.cache/rvt_bridge/runs/pin_move_witness')
os.makedirs(WORK, exist_ok=True)
LOG = open(os.path.join(WORK, 'witness_rvt_pin_move.log'), 'w')
CAP = ['systemd-run', '--user', '--scope', '--quiet', '-p', 'MemoryMax=14G', '-p', 'MemorySwapMax=0', '--']
fails, partial, judged = [], [], []


def log(s):
    print(s, flush=True); LOG.write(s + '\n'); LOG.flush()


def pairs(v):
    return [tuple(x.split('=', 1)) for x in (v or '').split(';') if '=' in x]


def norm(b):                                  # the two stamps a reader writes at run time
    b = re.sub(rb"(FILE_NAME\('[^']*',')[^']*'", rb"\1T'", b, count=1)
    return re.sub(rb"(=IFCOWNERHISTORY\([^;]*?,)\d+\);", rb"\1T);", b)


def attrs(L):                                 # top-level attributes of one entity line
    body = L[L.index(b'(') + 1:L.rindex(b')')]; out = []; cur = bytearray(); depth = 0; q = False
    for c in body:
        if q:
            cur.append(c); q = c != 39; continue
        if c == 39: q = True
        elif c == 40: depth += 1
        elif c == 41: depth -= 1
        elif c == 44 and depth == 0: out.append(bytes(cur)); cur = bytearray(); continue
        cur.append(c)
    out.append(bytes(cur)); return out


def bodies(path):
    """class:id -> sorted digests of each part's body, entity numbers replaced by what they point at (numbers shift between runs)."""
    fh = open(path, 'rb'); mm = mmap.mmap(fh.fileno(), 0, access=mmap.ACCESS_READ)
    off = {}; prods = []; pos = mm.find(b'DATA;') + 5
    pat = re.compile(rb"^#(\d+)=(IFC[A-Z0-9]+)\('([0-9A-Za-z_$]{22})',#\d+,")
    while True:
        nl = mm.find(b'\n', pos)
        if nl < 0: break
        if mm[pos:pos + 1] == b'#':
            eq = mm.find(b'=', pos, pos + 16); i = int(mm[pos + 1:eq]); off[i] = (eq + 1, nl)
            if nl - pos < 4000:
                m = pat.match(mm[pos:nl + 1])
                if m and not m.group(2).startswith(b'IFCREL'):
                    A = attrs(mm[pos:nl].rstrip(b';\r '))
                    if len(A) >= 7 and A[6][:1] == b'#' and (A[5][:1] == b'#' or A[5] == b'$'):
                        tag = A[7].strip(b"'").decode() if len(A) > 7 and A[7][:1] == b"'" else ''
                        prods.append((tag if tag.isdigit() else m.group(3).decode(), m.group(2).decode(), int(A[6][1:])))
        pos = nl + 1
    ref = re.compile(rb'#(\d+)'); memo = {}
    sys.setrecursionlimit(100000)

    def digest(i):
        if i in memo: return memo[i]
        memo[i] = b'cycle'; p, e = off[i]
        memo[i] = hashlib.md5(ref.sub(lambda m: b'#' + digest(int(m.group(1))), mm[p:e])).hexdigest().encode()
        return memo[i]
    out = {}
    for tag, cls, rep in prods:
        out.setdefault(cls + ':' + tag, []).append(digest(rep).decode())
    return {k: sorted(v) for k, v in out.items()}


def run(binary, rvt, stem, extra=()):
    ifc, dj, lg = stem + '.ifc', stem + '.diag.json', stem + '.log'
    if not (E.get('PIN_REUSE') and os.path.exists(ifc) and os.path.exists(dj)):
        for f in (ifc, dj):
            if os.path.exists(f): os.remove(f)
        with open(lg, 'w') as o:
            subprocess.run(CAP + ['/usr/bin/time', '-v', binary, rvt, '--large-model', '-o', ifc, '--diagnostics', dj] + list(extra), stdout=o, stderr=subprocess.STDOUT)
    t = open(lg, errors='replace').read() if os.path.exists(lg) else ''
    g = lambda p: (re.search(p, t) or [None, '?'])[1]
    rss = g(r'Maximum resident set size \(kbytes\): (\d+)')
    ok = os.path.exists(ifc) and os.path.getsize(ifc) > 0 and os.path.exists(dj)
    reasons = {}
    if ok:
        r = (json.load(open(dj)).get('exported') or {}).get('saved_mesh_refusals') or {}
        reasons = dict(r) if not isinstance(r, dict) else r
    return dict(ok=ok, ifc=ifc, secs=g(r'Elapsed \(wall clock\) time \(h:mm:ss or m:ss\): (\S+)'), rss_mb=(int(rss) // 1024 if rss != '?' else '?'), reasons=reasons)


BUDGET = 'native field value budget exceeded'
budget = lambda reasons: sum(v for k, v in reasons.items() if BUDGET in k)


CLS = lambda c: c[:-12] if c.endswith('STANDARDCASE') else c          # IFC2x3 IfcWallStandardCase is IFC4's IfcWall


def reference(path):
    """Autodesk's own IFC of a file (streamed): tags = the Revit ElementIds (IFC Tag) that carry a body, whatever the class; cls = the classes
    under each; guids = the GlobalId of every product with a body; noid = per class, the bodies that carry no ElementId; axes = IfcGridAxis."""
    fh = open(path, 'rb'); mm = mmap.mmap(fh.fileno(), 0, access=mmap.ACCESS_READ); pos = mm.find(b'DATA;') + 5
    ref = dict(tags=set(), cls={}, guids=set(), noid=collections.Counter(), axes=0)
    pat = re.compile(rb"^#\d+=(IFC[A-Z0-9]+)\('([0-9A-Za-z_$]{22})',#\d+,")
    while True:
        nl = mm.find(b'\n', pos)
        if nl < 0: break
        if mm[pos:pos + 1] == b'#' and nl - pos < 4000:
            eq = mm.find(b'=', pos, pos + 16)
            if mm[eq + 1:eq + 13] == b'IFCGRIDAXIS(': ref['axes'] += 1
            m = pat.match(mm[pos:nl + 1])
            if m and not m.group(1).startswith(b'IFCREL'):
                A = attrs(mm[pos:nl].rstrip(b';\r '))
                if len(A) > 6 and A[6][:1] == b'#' and (A[5][:1] == b'#' or A[5] == b'$'):
                    c = CLS(m.group(1).decode()); ref['guids'].add(m.group(2).decode())
                    if len(A) > 7 and A[7][:1] == b"'" and A[7].strip(b"'").isdigit():
                        t = A[7].strip(b"'").decode(); ref['tags'].add(t); ref['cls'].setdefault(t, set()).add(c)
                    else: ref['noid'][c] += 1
        pos = nl + 1
    return ref


def one_sided(bo, bn, ref):
    """PM2's judge. bo, bn = bodies() of the old and the new side; ref = reference() of Autodesk's file, {'tags': set} from an .nwc, or None.
    A reference with 'newest' (an .nwc: its largest ElementId) cannot speak of a newer id: no reference.
    Returns (backed, not_backed, no_reference, counts): three Counters keyed 'side:CLASS' or 'class:OLD>NEW', and a dict of counts."""
    good, bad, noref = collections.Counter(), collections.Counter(), collections.Counter()
    new, old = set(bn) - set(bo), set(bo) - set(bn); sp = lambda k: k.split(':', 1)
    by = lambda keys: {t: sorted(c for c, t2 in map(sp, keys) if t2 == t) for t in {sp(k)[1] for k in keys if sp(k)[1].isdigit()}}
    tn, to = by(new), by(old); moved = set(tn) & set(to); other_body = 0
    for t in sorted(moved):                                                    # a class change under one ElementId = one element
        co, cn = '|'.join(to[t]), '|'.join(tn[t]); lab = 'class:%s>%s' % (co, cn); rc = (ref or {}).get('cls', {}).get(t)
        other_body += sorted(d for c in to[t] for d in bo[c + ':' + t]) != sorted(d for c in tn[t] for d in bn[c + ':' + t])
        if not rc: noref[lab] += 1
        elif {CLS(c) for c in tn[t]} <= rc: good[lab] += 1
        elif {CLS(c) for c in to[t]} & rc: bad[lab] += 1
        else: noref[lab] += 1
    for sd, keys in (('new', new), ('old', old)):
        for k in keys:
            c, t = sp(k)
            if not t.isdigit() or t in moved: continue
            if ref is None: noref[sd + ':' + c] += 1
            elif ref.get('newest') and int(t) > ref['newest']: noref[sd + ':' + c + '(id above the .nwc\'s largest)'] += 1
            elif (t in ref['tags']) == (sd == 'new'): good[sd + ':' + c] += 1  # new side only and Autodesk has a body, or old side only and Autodesk has none
            else: bad[sd + ':' + c] += 1
    cnt = lambda b, c: sum(1 for k in b if sp(k)[0] == c and not sp(k)[1].isdigit())
    for c in sorted({sp(k)[0] for k in new | old if not sp(k)[1].isdigit()}):    # no ElementId: by GlobalId where Autodesk's file has it, else by count
        nk = [sp(k)[1] for k in new if sp(k)[0] == c and not sp(k)[1].isdigit()]; ok = [sp(k)[1] for k in old if sp(k)[0] == c and not sp(k)[1].isdigit()]
        if ref is None or 'noid' not in ref:
            noref['new:' + c] += len(nk); noref['old:' + c] += len(ok); continue
        o, n, r = cnt(bo, c), cnt(bn, c), ref['noid'][CLS(c)]
        if nk: (good if all(g in ref['guids'] for g in nk) or n <= r else bad)['new:%s(no ElementId: ours %d, Autodesk %d)' % (c, n, r)] += len(nk)
        if ok: (bad if n < o and n < r else good)['old:%s(no ElementId: before %d, now %d, Autodesk %d)' % (c, o, n, r)] += len(ok)
    for d in (good, bad, noref):
        for k in [k for k in d if not d[k]]: del d[k]
    return good, bad, noref, dict(new=len(new), old=len(old), class_changed=len(moved), class_change_other_body=other_body)


_IDX = {}


def index(src):
    """Per file, once: entity offsets, the project, and host -> its IfcRelVoidsElement entities (streamed: the source may be hundreds of MB)."""
    if src in _IDX: return _IDX[src]
    fh = open(src, 'rb'); mm = mmap.mmap(fh.fileno(), 0, access=mmap.ACCESS_READ)
    hdr = mm.find(b'DATA;') + 5; off = {}; proj = None; voids = {}; pos = hdr; rv = re.compile(rb",#(\d+),#\d+\);\s*$")
    while True:
        nl = mm.find(b'\n', pos)
        if nl < 0: break
        if mm[pos:pos + 1] == b'#':
            eq = mm.find(b'=', pos, pos + 16); i = int(mm[pos + 1:eq]); off[i] = pos
            if proj is None and mm[eq + 1:eq + 12] == b'IFCPROJECT(': proj = i
            elif mm[eq + 1:eq + 20] == b'IFCRELVOIDSELEMENT(':
                m = rv.search(mm[pos:nl])
                if m: voids.setdefault(int(m.group(1)), []).append(i)
        pos = nl + 1
    _IDX[src] = (mm, hdr, off, proj, voids); return _IDX[src]


def direct_box(f, e):
    """World corners of a product whose body is triangle sets, read from the file's own numbers (no geometry kernel), and its triangle count.
    (None, 0, None) where an item of the body is anything else. Found 2026-12-23: the kernel returned another size on each read of ONE file for a
    40,504-triangle set with open seams (0.6 x 0.63 x 1.85 m, then 0.86 x 54.25 x 14.14 m); the point list in the file never changed."""
    import numpy as np, ifcopenshell.util.placement as PL
    items = [i for r in e.Representation.Representations for i in r.Items]
    if not items or any(not i.is_a('IfcTriangulatedFaceSet') for i in items): return None, 0, None
    Mx = PL.get_local_placement(e.ObjectPlacement); P = np.vstack([np.array(i.Coordinates.CoordList, dtype=float) for i in items])
    return P @ Mx[:3, :3].T + Mx[:3, 3], sum(len(i.CoordIndex) for i in items), 'direct'


def extract(src, tag, cls, out, voids=False):
    """One small IFC holding the product's reference closure + the project's.
    voids=True adds every IfcRelVoidsElement of the product with its opening: a geometry kernel then gives the NET body. Returns the count of
    voids + 1 (truthy), or False where the product is not in the file."""
    mm, hdr, off, proj, vd = index(src)
    line = lambda i: mm[off[i]:mm.find(b'\n', off[i])]
    ref = re.compile(rb'#(\d+)')

    def closure(root):
        seen = set(); st = [root]
        while st:
            i = st.pop()
            if i in seen or i not in off: continue
            seen.add(i); L = line(i); st.extend(int(m) for m in ref.findall(L[L.find(b'=') + 1:]))
        return seen
    m = re.search(rb"\n#(\d+)=" + cls.encode() + rb"(?:STANDARDCASE)?\([^\n]*'" + tag.encode() + rb"'(?:\);|,)", mm)
    if m and cls == 'IFCOPENINGELEMENT':            # several openings carry one door's id (Revit writes one more, 10 ft deep, in each wall beside its own): the one the door FILLS
        d = re.search(rb"\n#(\d+)=IFC(?:DOOR|WINDOW)\([^\n]*'" + tag.encode() + rb"'(?:\);|,)", mm)
        m = d and re.search(rb"\n#\d+=IFCRELFILLSELEMENT\([^\n]*,#(\d+),#" + d.group(1) + rb"\);", mm)
    if not m: return False
    ids = closure(int(m.group(1))) | closure(proj); nv = 0
    if voids and cls != 'IFCOPENINGELEMENT':
        for r in vd.get(int(m.group(1)), []): ids |= closure(r); nv += 1
    with open(out, 'wb') as o:
        o.write(mm[:hdr] + b'\n')
        for i in sorted(ids): o.write(line(i) + b'\n')
        o.write(b'ENDSEC;\nEND-ISO-10303-21;\n')
    return nv + 1


def sample(v, f, n, seed):
    import numpy as np
    a = 0.5 * np.linalg.norm(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), axis=1); r = np.random.default_rng(seed); k = r.choice(len(f), size=n, p=a / a.sum()); s, t = np.sqrt(r.random(n)), r.random(n)
    return (1 - s)[:, None] * v[f[k, 0]] + (s * (1 - t))[:, None] * v[f[k, 1]] + (s * t)[:, None] * v[f[k, 2]]


def dist(P, v, f):
    """Distance of each point to the nearest triangle: the plane foot where it falls inside, else the nearest of the three sides."""
    import numpy as np
    A, B, C = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]; n = np.cross(B - A, C - A); L = np.linalg.norm(n, axis=1); k = L > 1e-14; A, B, C, n = A[k], B[k], C[k], n[k] / L[k][:, None]
    out = np.empty(len(P)); step = max(1, int(1e6 // max(1, len(A))))

    def side(p, a, b):
        d = b - a; t = np.clip(((p - a) * d).sum(-1) / np.maximum((d * d).sum(-1), 1e-300), 0, 1); return np.linalg.norm(p - (a + t[..., None] * d), axis=-1)
    for s in range(0, len(P), step):
        p = P[s:s + step][:, None, :]; h = ((p - A) * n).sum(-1); q = p - h[..., None] * n; ins = np.ones(h.shape, bool)
        for a, b in ((A, B), (B, C), (C, A)): ins &= (np.cross(b - a, q - a) * n).sum(-1) >= 0
        out[s:s + step] = np.where(ins, np.abs(h), np.minimum(np.minimum(side(p, A, B), side(p, B, C)), side(p, C, A))).min(1)
    return out


def gap(ref, m):
    """Furthest corner or fixed point of either body from the other's surface; the reference's points are the same for every body judged against it."""
    import numpy as np
    o = ref[0].mean(0); a, b = ref[0] - o, m[0] - o; u = lambda v: np.unique(np.round(v, 5), axis=0)
    return float(max(dist(np.vstack([u(a), sample(a, ref[1], 400, 1)]), b, m[1]).max(), dist(np.vstack([u(b), sample(b, m[1], 400, 2)]), a, ref[1]).max()))


def volume(m, about_origin=False):
    """Volume of a closed mesh, summed about the body's own centre (about_origin=True is the faulty sum, kept for the RED line only)."""
    import numpy as np
    if m is None: return 0.0
    v = m[0] if about_origin else m[0] - m[0].mean(0); f = m[1]; return abs(float(np.einsum('ij,ij->i', v[f[:, 0]], np.cross(v[f[:, 1]], v[f[:, 2]])).sum())) / 6


def mesh_of(e, back=None):
    """(vertices, triangles) of one IFC product, its voids applied where its file holds them; None where nothing is left."""
    import numpy as np, ifcopenshell.geom as G
    st = G.settings(); st.set('use-world-coords', True)
    try: shp = G.create_shape(st, e); g = shp.geometry           # keep the shape: its geometry's buffers die with it
    except Exception: return None
    v = np.array(g.verts).reshape(-1, 3); t = np.array(g.faces, dtype=np.int64).reshape(-1, 3)
    if not len(t): return None
    return (back(v) if back else v), t


def mesh(path, tag, back=None):
    """The product with that Tag in a small IFC (mesh_of)."""
    import ifcopenshell
    f = ifcopenshell.open(path); p = [e for e in f.by_type('IfcProduct') if e.Representation and str(getattr(e, 'Tag', '')) == tag and not e.is_a('IfcOpeningElement')]
    return mesh_of(p[0], back) if p else None


def measure(path, tag):
    import numpy as np, ifcopenshell
    f = ifcopenshell.open(path); m = mesh_of([e for e in f.by_type('IfcProduct') if e.Representation and str(getattr(e, 'Tag', '')) == tag][0]); v, t = m
    a = 0.5 * np.linalg.norm(np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]), axis=1).sum()
    return float(a), volume(m), len(t)


def judge_net(lab, k, srcs, d, back):
    """One changed body against Revit's, NET (own voids cut out). srcs = {'old','new','revit': ifc path}; back = Revit's coordinates -> ours, or None.
    Returns (verdict, text): verdict BETTER / SAME / WORSE."""
    c, tag = k.split(':'); h = hashlib.md5(k.encode()).hexdigest()[:8]; M = {}; U = {}; nv = {}
    for side, src in srcs.items():
        pn, pu = os.path.join(d, '%s_%s_%s_net.ifc' % (lab, side, h)), os.path.join(d, '%s_%s_%s.ifc' % (lab, side, h))
        n = extract(src, tag, c, pn, voids=True)
        if not n or not extract(src, tag, c, pu): raise RuntimeError('element not found in ' + side)
        bk = back if side == 'revit' else None; nv[side] = n - 1; M[side] = mesh(pn, tag, bk); U[side] = mesh(pu, tag, bk)
    vol = {x: volume(M[x]) for x in M}; R = vol['revit']
    ev = lambda x: abs(vol[x] / R - 1) if R > 1e-9 else abs(vol[x])
    gp = lambda P, x: (1000 * gap(P['revit'], P[x]) if back and P['revit'] is not None and P[x] is not None else None)
    g = {x: gp(M, x) for x in ('old', 'new')}; gu = {x: gp(U, x) for x in ('old', 'new')}; f = lambda x: '-' if x is None else '%.1f' % x
    how = 'gap' if g['old'] is not None and g['new'] is not None else 'net_volume'
    if M['old'] is None and M['new'] is None: v = 'SAME'; how = 'nothing_left'            # nothing of it is left on our side, before and after
    elif how == 'gap': v = 'BETTER' if g['new'] <= g['old'] + 0.05 else 'WORSE'            # 0.05 mm: the sampling's own noise
    else: v = 'BETTER' if ev('new') <= ev('old') + 1e-9 else 'WORSE'
    unc = gu['old'] is not None and gu['new'] is not None and gu['new'] > gu['old'] + 0.05
    if v == 'WORSE' and nv['revit'] > 0 and M['revit'] is not None and U['revit'] is not None and len(M['revit'][1]) == len(U['revit'][1]) and abs(R - volume(U['revit'])) <= 1e-9 * max(R, 1e-9):
        # Revit's net body came back UNCUT though it has voids. If a void reaches into the wall's box, the kernel failed to cut it: no reference body, no verdict.
        import numpy as np, ifcopenshell
        fo = ifcopenshell.open(os.path.join(d, '%s_revit_%s_net.ifc' % (lab, h))); lo, hi = U['revit'][0].min(0) + 0.001, U['revit'][0].max(0) - 0.001; reach = 0
        for op in fo.by_type('IfcOpeningElement'):
            mo = mesh_of(op, back)
            if mo is not None and np.any(np.all((mo[0] >= lo) & (mo[0] <= hi), axis=1)): reach += 1
        if reach: v = 'UNJUDGED'; how = 'revit_voids_left_uncut_by_the_kernel(%d reach into the wall)' % reach
    if v == 'WORSE' and nv['old'] == nv['new'] < nv['revit'] and gu['old'] is not None and gu['new'] is not None and gu['new'] <= gu['old'] + 0.05:
        # We write the same voids before and after, fewer than Revit: the missing void is in both net bodies alike. What the move changed is the
        # uncut body, and that one is no further from Revit's: BETTER, and the missing void is counted (void_missing_before_and_after).
        v = 'BETTER'; how = 'uncut_body(a void Revit has is missing before and after)'
    txt = 'net_volume_m3 old=%.3f new=%.3f revit=%.3f voids old=%d new=%d revit=%d triangles old=%d new=%d revit=%d worst_gap_mm net old=%s new=%s uncut old=%s new=%s judged_by=%s' % (
        vol['old'], vol['new'], R, nv['old'], nv['new'], nv['revit'], *[0 if M[x] is None else len(M[x][1]) for x in ('old', 'new', 'revit')], f(g['old']), f(g['new']), f(gu['old']), f(gu['new']),
        how)
    return v, txt, unc, (M, U, nv)


def main():
    OLD, NEW = E.get('PIN_OLD'), E.get('PIN_NEW'); files = pairs(E.get('PIN_FILES')); revit = dict(pairs(E.get('PIN_REVIT')))
    nwc = {l: json.load(open(f)) for l, f in pairs(E.get('PIN_NWC_BOXES')) if os.path.exists(f)}
    frames = {l: json.load(open(f)) for l, f in pairs(E.get('PIN_FRAME')) if os.path.exists(f)}
    other = dict(pairs(E.get('PIN_REVIT_OTHER_SAVE'))); revit.update(other)    # a Revit IFC known to be ANOTHER save of the file: measured and counted, never a verdict
    if not OLD or not NEW or not files or not all(os.path.exists(x) for x in [OLD, NEW] + [f for _, f in files]):
        log('§W_RVT_PIN_MOVE verdict=INCONCLUSIVE reason=missing input (PIN_OLD, PIN_NEW, PIN_FILES) — nothing was judged'); return 2
    sha = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()[:12]
    log('§W_RVT_PIN_MOVE_INPUT old_reader=%s new_reader=%s files=%d revit_ifcs=%d' % (sha(OLD), sha(NEW), len(files), len(revit)))
    results = {}
    global CAP
    cap = lambda rvt: (['flock', E['PIN_LOCK']] if os.path.getsize(rvt) > 500 << 20 and E.get('PIN_LOCK') else []) + ['systemd-run', '--user', '--scope', '--quiet', '-p',
                       'MemoryMax=%s' % ('14G' if os.path.getsize(rvt) > 500 << 20 else '8G'), '-p', 'MemorySwapMax=0', '--']   # one big-file run at a time on this machine
    for lab, rvt in files:
        CAP = cap(rvt)
        o = run(OLD, rvt, os.path.join(WORK, lab + '_old')); n = run(NEW, rvt, os.path.join(WORK, lab + '_new')); results[lab] = (o, n)
        if not (o['ok'] and n['ok']):
            log('§W_RVT_PIN_MOVE_PM1 file=%s INCONCLUSIVE old_ok=%s new_ok=%s' % (lab, o['ok'], n['ok'])); partial.append('PM1_' + lab); continue
        log('§W_RVT_PIN_MOVE_PM1 file=%s mb=%d old secs=%s rss_mb=%s | new secs=%s rss_mb=%s' % (lab, os.path.getsize(rvt) >> 20, o['secs'], o['rss_mb'], n['secs'], n['rss_mb']))
    done = [l for l, _ in files if results[l][0]['ok'] and results[l][1]['ok']]
    if not done:
        log('§W_RVT_PIN_MOVE verdict=INCONCLUSIVE reason=no file was read by both readers'); return 2
    # PM0 RED on the first file: itself, then one coordinate altered
    a0 = results[done[0]][1]['ifc']; raw = open(a0, 'rb').read(); m = re.search(rb'=IFCCARTESIANPOINTLIST3D\(\(\((-?\d+\.\d*)', raw) or re.search(rb'=IFCCARTESIANPOINT\(\((-?\d+\.\d*)', raw)
    doctored = os.path.join(WORK, 'pm0_doctored.ifc'); open(doctored, 'wb').write(raw[:m.start(1)] + b'987654.321' + raw[m.end(1):])
    b0 = bodies(a0); same = sum(1 for k in b0 if b0[k] != bodies(a0)[k]); bd = bodies(doctored); red = sum(1 for k in b0 if b0[k] != bd.get(k))
    pm0 = same == 0 and red >= 1 and len(b0) > 0; judged.append('PM0')
    log('§W_RVT_PIN_MOVE_PM0_RED products=%d self_differs=%d one_coordinate_altered_differs=%d → %s' % (len(b0), same, red, 'PASS' if pm0 else 'FAIL (the compare cannot see a change)'))
    if not pm0: fails.append('PM0')
    total_changed = 0; unjudged = 0; red_done = set()
    for lab in done:
        o, n = results[lab]; A, B = norm(open(o['ifc'], 'rb').read()), norm(open(n['ifc'], 'rb').read()); ident = A == B; del A, B
        bo, bn = bodies(o['ifc']), bodies(n['ifc']); only = sorted(set(bo) ^ set(bn)); ch = sorted(k for k in bo if k in bn and bo[k] != bn[k])
        judged.append('PM2_' + lab)
        ref = reference(revit[lab]) if lab in revit else ({'tags': set(nwc[lab]), 'newest': max(int(t) for t in nwc[lab])} if lab in nwc else None); by = 'revit' if lab in revit else ('nwc' if lab in nwc else 'none')
        good, bad, noref, n2 = one_sided(bo, bn, ref)
        pm2 = bool(bo) and not bad
        log('§W_RVT_PIN_MOVE_PM2 file=%s elements old=%d new=%d new_side_only=%d old_side_only=%d of_them_class_changed=%d (another body: %d) judged_by=%s backed=%s not_backed=%s no_reference=%s → %s' % (
            lab, len(bo), len(bn), n2['new'], n2['old'], n2['class_changed'], n2['class_change_other_body'], by, dict(good), dict(bad), dict(noref), 'PASS' if pm2 else 'FAIL'))
        if not pm2: fails.append('PM2_' + lab)
        if noref: partial.append('PM2 %s: %d on one side only with no Autodesk reference' % (lab, sum(noref.values())))
        if n2['class_change_other_body']: partial.append('PM2 %s: %d class changes with another body, not judged' % (lab, n2['class_change_other_body']))
        if any('IFCGRID' in k for k in list(good) + list(bad) + list(noref)):
            log('   §PM2_GRID_AXES file=%s ours old=%d new=%d revit=%s (a measurement)' % (lab, open(o['ifc'], 'rb').read().count(b'=IFCGRIDAXIS('), open(n['ifc'], 'rb').read().count(b'=IFCGRIDAXIS('), ref['axes'] if ref and 'axes' in ref else '-'))
        if 'PM2_RED' not in judged and good and ref is not None:                    # RED: the move undone must be refused by the same judge
            rb = one_sided(bn, bo, ref)[1]; okr = sum(rb.values()) > 0; judged.append('PM2_RED')
            log('§W_RVT_PIN_MOVE_PM2_RED file=%s the two sides swapped (the move undone): not_backed=%s → %s' % (lab, dict(rb), 'RED AS EXPECTED (the judge refuses the reverse)' if okr else 'FAIL (the judge cannot refuse)'))
            if not okr: fails.append('PM2_RED')
        cls = collections.Counter(k.split(':')[0] for k in ch); total_changed += len(ch); judged.append('PM3_' + lab)
        log('§W_RVT_PIN_MOVE_PM3 file=%s identical_but_for_write_stamps=%s bodies_compared=%d changed=%d by_class=%s' % (lab, ident, len(bo), len(ch), dict(cls)))
        if ident and ch: fails.append('PM3_' + lab + '_self_contradiction')
        tally = collections.Counter(); backs = {}
        if lab in frames and lab in revit:                                                  # PM3_FRAME: is the frame right? Unchanged bodies must already sit on Revit's
            import numpy as np
            Rm, tv = np.array(frames[lab]['R']), np.array(frames[lab]['t']); bk = lambda v: (v - tv) @ Rm; d = os.path.join(WORK, 'pm3'); os.makedirs(d, exist_ok=True); gs = []
            unch = sorted(x for x in bo if x in bn and bo[x] == bn[x] and x.split(':')[1].isdigit() and not x.startswith('IFCOPENINGELEMENT:')); wl = [x for x in unch if x.startswith('IFCWALL:')]
            for k in (wl[::7][:40] if wl else unch[::max(1, len(unch) // 40)][:40]):
                try:
                    v, txt, unc, (M, U, nv) = judge_net(lab, k, {'old': o['ifc'], 'new': n['ifc'], 'revit': revit[lab]}, d, bk)
                    if U['revit'] is not None and U['new'] is not None: gs.append(1000 * gap(U['revit'], U['new']))
                except Exception: pass
            med = float(np.median(gs)) if gs else None; okf = med is not None and med <= 50.0
            log('§W_RVT_PIN_MOVE_PM3_FRAME file=%s unchanged_%s_measured=%d median_gap_mm=%s within_5mm=%d → %s' % (
                lab, 'walls' if wl else 'bodies_of_any_class', len(gs), '-' if med is None else '%.1f' % med, sum(1 for x in gs if x <= 5.0), 'frame holds: distances judged' if okf else 'NO FRAME (net volume judges instead)'))
            if okf: backs[lab] = bk
        for k in ch:
            c, tag = k.split(':'); r = revit.get(lab)
            if not r and tag in nwc.get(lab, {}) and c != 'IFCOPENINGELEMENT':      # an .nwc holds no openings: the box under a door's id is the door's
                try:
                    import numpy as np, ifcopenshell, ifcopenshell.geom as G
                    d = os.path.join(WORK, 'pm3'); os.makedirs(d, exist_ok=True); nb = nwc[lab][tag]; M = {}
                    for side, src in (('old', o['ifc']), ('new', n['ifc'])):
                        p = os.path.join(d, '%s_%s_%s.ifc' % (lab, side, hashlib.md5(k.encode()).hexdigest()[:8]))
                        if not extract(src, tag, c, p): raise RuntimeError('element not found in ' + side)
                        f = ifcopenshell.open(p); e = [x for x in f.by_type('IfcProduct') if x.Representation and str(getattr(x, 'Tag', '')) == tag][0]
                        V, nt, how = direct_box(f, e)
                        if V is None:                                   # not a triangle set (a block's extrusion): the kernel, read twice
                            R2 = []
                            for _ in range(2):
                                st = G.settings(); st.set('use-world-coords', True); g = G.create_shape(st, e).geometry; R2.append((np.array(g.verts).reshape(-1, 3), len(g.faces) // 3))
                            V, nt = R2[0]; ext = [np.r_[x.min(0), x.max(0)] for x, _ in R2]
                            how = 'kernel' if np.isfinite(ext[0]).all() and np.abs(ext[0] - ext[1]).max() < 1e-6 and np.abs(ext[0]).max() < 1e6 else 'kernel_unreadable'
                        M[side] = (float(np.abs(np.r_[V.min(0), V.max(0)] - np.array(nb['box'])).max()), nt, how)
                    rt = lambda n: abs(math.log(max(n, 1) / max(nb['tris'], 1)))      # a count is compared on the ratio scale
                    old_ok = M['old'][2] != 'kernel_unreadable'
                    better = M['new'][2] == 'direct' and M['new'][0] <= 0.05 and (not old_ok or rt(M['new'][1]) <= rt(M['old'][1]))
                    log('   §PM3_BODY file=%s class=%s judged_by=nwc read old=%s new=%s box_gap_m old=%s new=%.3f triangles old=%d new=%d nwc=%d (new / nwc = %.1f) → %s' % (
                        lab, c, M['old'][2], M['new'][2], '%.3f' % M['old'][0] if old_ok else 'n/a', M['new'][0], M['old'][1], M['new'][1], nb['tris'], M['new'][1] / max(nb['tris'], 1), 'BETTER' if better else 'WORSE'))
                    if not better: fails.append('PM3_' + lab + '_worse')
                except Exception as ex:
                    unjudged += 1; log('   §PM3_BODY file=%s class=%s UNJUDGED %s' % (lab, c, repr(ex)[:140]))
                continue
            if not r or not tag.isdigit():
                unjudged += 1; log('   §PM3_BODY file=%s class=%s UNJUDGED (no Revit IFC given for this file)' % (lab, c)); continue
            if c != 'IFCOPENINGELEMENT':
                try:
                    import numpy as np
                    d = os.path.join(WORK, 'pm3'); os.makedirs(d, exist_ok=True); back = backs.get(lab)
                    v, txt, unc, (M, U, nv) = judge_net(lab, k, {'old': o['ifc'], 'new': n['ifc'], 'revit': r}, d, back)
                    tally[v] += 1; tally['uncut_further'] += bool(unc); tally['void_missing'] += 'a void Revit has is missing' in txt
                    log('   §PM3_BODY file=%s class=%s %s → %s%s' % (lab, c, txt, v, ' (counted: the reference is another save)' if lab in other else ''))
                    if v == 'WORSE' and lab not in other: fails.append('PM3_' + lab + '_worse')
                    if v == 'UNJUDGED': unjudged += 1
                    if 'precision' not in red_done and U['revit'] is not None:           # RED 1: the same mesh at map coordinates
                        far = (U['revit'][0] + np.array([465000.0, 2766000.0, 0.0]), U['revit'][1]); a0, c0 = volume(U['revit'], True), volume(U['revit'])
                        # the bar: the centred sum keeps the volume to a billionth of it, or to a cubic millimetre on a body smaller than a cubic metre (a 13 cm3 sign part met a bar of 1e-14 m3: float noise)
                        da, dc = abs(volume(far, True) - a0), abs(volume(far) - c0); okp = dc <= max(1e-9 * c0, 1e-9) and da > dc; red_done.add('precision'); judged.append('PM3_RED_PRECISION')
                        log('§W_RVT_PIN_MOVE_PM3_RED_PRECISION one body moved to map coordinates: volume_m3=%.6f sum_about_origin_differs_m3=%.6f sum_about_own_centre_differs_m3=%.3e → %s' % (
                            c0, da, dc, 'PASS (the origin sum loses it, the centred sum does not)' if okp else 'FAIL'))
                        if not okp: fails.append('PM3_RED_PRECISION')
                    if 'voids' not in red_done and nv['revit'] > 0 and U['revit'] is not None:   # RED 2: a void must make the body smaller
                        vu, vn = volume(U['revit']), volume(M['revit']); okv = vn < vu - 1e-9; red_done.add('voids'); judged.append('PM3_RED_VOIDS')
                        log('§W_RVT_PIN_MOVE_PM3_RED_VOIDS a Revit body with %d void(s): uncut_m3=%.3f net_m3=%.3f → %s' % (nv['revit'], vu, vn, 'PASS (the judge sees the void)' if okv else 'FAIL'))
                        if not okv: fails.append('PM3_RED_VOIDS')
                except Exception as ex:
                    unjudged += 1; tally['NOT_MEASURED'] += 1; log('   §PM3_BODY file=%s class=%s UNJUDGED %s' % (lab, c, repr(ex)[:140]))
                continue
            try:
                d = os.path.join(WORK, 'pm3'); os.makedirs(d, exist_ok=True); M = {}
                for side, src in (('old', o['ifc']), ('new', n['ifc']), ('revit', r)):
                    p = os.path.join(d, '%s_%s_%s.ifc' % (lab, side, hashlib.md5(k.encode()).hexdigest()[:8]))
                    if not extract(src, tag, c, p): raise RuntimeError('element not found in ' + side)
                    M[side] = measure(p, tag)
                err = lambda s: abs(M[s][1] / M['revit'][1] - 1) if M['revit'][1] > 0 else abs(M[s][0] / M['revit'][0] - 1)
                better = err('new') <= err('old') + 1e-9
                log('   §PM3_BODY file=%s class=%s volume_m3 old=%.3f new=%.3f revit=%.3f area_m2 old=%.2f new=%.2f revit=%.2f triangles old=%d new=%d revit=%d off_revit old=%.1f%% new=%.1f%% → %s' % (
                    lab, c, M['old'][1], M['new'][1], M['revit'][1], M['old'][0], M['new'][0], M['revit'][0], M['old'][2], M['new'][2], M['revit'][2], 100 * err('old'), 100 * err('new'), 'BETTER' if better else 'WORSE'))
                if not better: fails.append('PM3_' + lab + '_worse')
            except Exception as ex:
                unjudged += 1; log('   §PM3_BODY file=%s class=%s UNJUDGED %s' % (lab, c, repr(ex)[:140]))
        if tally:
            log('§W_RVT_PIN_MOVE_PM3_JUDGED file=%s reference=%s better=%d same=%d worse=%d unjudged=%d not_measured=%d void_missing_before_and_after=%d uncut_body_further=%d' % (
                lab, 'another_save(counted, no verdict)' if lab in other else 'revit', tally['BETTER'], tally['SAME'], tally['WORSE'], tally['UNJUDGED'], tally['NOT_MEASURED'], tally['void_missing'], tally['uncut_further']))
            if lab in other: partial.append('PM3 %s: its Revit IFC is another save (%d nearer, %d further, counted)' % (lab, tally['BETTER'], tally['WORSE']))
        ro, rn = o['reasons'], n['reasons']; d = {k: (ro.get(k, 0), rn.get(k, 0)) for k in set(ro) | set(rn) if ro.get(k, 0) != rn.get(k, 0)}
        log('§W_RVT_PIN_MOVE_PM4 file=%s refusals old=%d new=%d changed_reasons=%s' % (lab, sum(ro.values()), sum(rn.values()), d))
    if unjudged: partial.append('PM3 %d changed bodies unjudged' % unjudged)
    # PM5 the vendored wasm in Node against the NEW native reader
    samp = E.get('PIN_WASM_SAMPLE')
    if samp and os.path.exists(samp):
        nat = run(NEW, samp, os.path.join(WORK, 'wasm_sample_new')); glue = os.path.join(WORK, 'rvt_glue.mjs'); mjs = os.path.join(WORK, 'pm5.mjs')
        open(glue, 'wb').write(open(os.path.join(ROOT, 'viewer/lib/rvt-0.29.0/rvt.js'), 'rb').read())
        open(mjs, 'w').write("import fs from 'node:fs'; import * as m from './rvt_glue.mjs';\n"
                             "m.initSync({ module: fs.readFileSync(process.argv[2]) });\n"
                             "const r = m.openRvtBytesWithDiagnosticsModeAndOpenLimits(new Uint8Array(fs.readFileSync(process.argv[3])), 'scaffold', null, null);\n"
                             "fs.writeFileSync(process.argv[4], m.modelToIfcStep(r.model));\n")
        out = os.path.join(WORK, 'wasm_sample_tab.ifc')
        r = subprocess.run(CAP + ['node', mjs, os.path.join(ROOT, 'viewer/lib/rvt-0.29.0/rvt_bg.wasm'), samp, out], cwd=WORK, capture_output=True, text=True)
        if not os.path.exists(out) or not nat['ok']:
            log('§W_RVT_PIN_MOVE_PM5 INCONCLUSIVE tab reader wrote no IFC: %s' % (r.stderr or r.stdout)[-200:].replace('\n', ' ')); partial.append('PM5')
        else:
            bt, bn = bodies(out), bodies(nat['ifc']); diff = [k for k in set(bt) | set(bn) if bt.get(k) != bn.get(k)]
            eq = norm(open(out, 'rb').read()) == norm(open(nat['ifc'], 'rb').read()); pm5 = not diff and len(bt) > 0; judged.append('PM5')
            log('§W_RVT_PIN_MOVE_PM5 vendored_wasm=%s products tab=%d native=%d bodies_differing=%d whole_text_equal_but_for_stamps=%s → %s' % (
                sha(os.path.join(ROOT, 'viewer/lib/rvt-0.29.0/rvt_bg.wasm')), len(bt), len(bn), len(diff), eq, 'PASS' if pm5 else 'FAIL'))
            if not pm5: fails.append('PM5')
    else:
        log('§W_RVT_PIN_MOVE_PM5 INCONCLUSIVE no PIN_WASM_SAMPLE'); partial.append('PM5')
    # PM6 the tab's 32-bit limit of 1,000,000 values per saved graph
    red = E.get('PIN_BUDGET_RED'); redn = None
    if red and os.path.exists(red):
        rr = (json.load(open(red)).get('exported') or {}).get('saved_mesh_refusals') or {}; redn = budget(dict(rr))
    log('§W_RVT_PIN_MOVE_PM6_RED limit_refusals_in_a_run_that_hit_the_limit=%s → %s' % (redn, 'RED AS EXPECTED (the count can be above 0)' if redn else 'NO CONTROL (PM6 cannot be judged)'))
    p6 = []; gate_guard = []; gate = int((re.search(r'RVT_MAX_BYTES = (\d+);', open(os.path.join(ROOT, 'viewer/rvt_open.js'), encoding='utf-8').read()) or [0, 0])[1])
    for lab, rvt in files:
        if lab not in done: continue
        n = results[lab][1]; sz = ' file_bytes=%d viewers_gate_bytes=%d (%s)' % (os.path.getsize(rvt), gate, 'over the gate: the Viewer hands it to the instrument today' if os.path.getsize(rvt) > gate else 'the tab opens it')
        if n['rss_mb'] == '?' or n['rss_mb'] > 4096:
            log('§W_RVT_PIN_MOVE_PM6 file=%s SKIPPED native_peak_mb=%s (over the 4 GiB a tab holds: read by the 64-bit instrument, limit 8,000,000)' % (lab, n['rss_mb'])); continue
        over = os.path.getsize(rvt) > gate
        CAP = cap(rvt); t = run(NEW, rvt, os.path.join(WORK, lab + '_new_tab_limit'), ['--saved-mesh-graph-values', '1000000'])
        if not t['ok']:
            log('§W_RVT_PIN_MOVE_PM6 file=%s INCONCLUSIVE the limited run wrote no IFC' % lab); partial.append('PM6_' + lab); continue
        d, l = budget(n['reasons']), budget(t['reasons']); same = norm(open(t['ifc'], 'rb').read()) == norm(open(n['ifc'], 'rb').read()); ok6 = d == 0 and l == 0 and same
        if over:                                                # not a tab file: the product's gate hands it to the 64-bit instrument. Measured, printed, never a PM6 verdict
            log('§W_RVT_PIN_MOVE_PM6_GATE file=%s native_peak_mb=%s limit_refusals default=%d at_1000000=%d ifc_equal_but_for_stamps=%s%s → %s' % (lab, n['rss_mb'], d, l, same, sz,
                'SAME at the tab limit' if l == d and same else 'GUARD: at the tab limit this file loses %d saved mesh(es); the size gate must not rise without the limit' % (l - d))); gate_guard.append(l - d); continue
        p6.append(ok6)
        log('§W_RVT_PIN_MOVE_PM6 file=%s native_peak_mb=%s limit_refusals default=%d at_1000000=%d ifc_equal_but_for_stamps=%s%s → %s' % (lab, n['rss_mb'], d, l, same, sz, 'PASS' if ok6 else 'FAIL'))
    mgate = int((re.search(r'RVT_MAX_BYTES = (\d+);', open(os.path.join(ROOT, 'modeller/rvt_params.js'), encoding='utf-8').read()) or [0, 0])[1])
    log('§W_RVT_PIN_MOVE_PM6_GATES viewer=%d modeller=%d files_over_the_gate=%d of_them_losing_meshes_at_the_tab_limit=%d → %s' % (gate, mgate, len(gate_guard), sum(g > 0 for g in gate_guard), 'PASS' if gate and gate == mgate else 'FAIL (the two apps must gate the tab at one size)'))
    if not gate or gate != mgate: fails.append('PM6_GATES')
    if not redn or not p6: partial.append('PM6 not judged')
    else:
        judged.append('PM6')
        if not all(p6): fails.append('PM6')
    core = 'PM0' in judged and any(j.startswith('PM3_') for j in judged)
    v = 'FAIL ' + ','.join(fails) if fails else ('INCONCLUSIVE (nothing compared)' if not core else ('PASS (partial; ' + '; '.join(partial) + ')' if partial else 'PASS'))
    log('§W_RVT_PIN_MOVE verdict=%s files=%d changed_bodies=%d judged=%s' % (v, len(done), total_changed, ','.join(judged)))
    return 1 if fails else (0 if core else 2)


if __name__ == '__main__':
    sys.exit(main())
