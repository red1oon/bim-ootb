#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# ⚠ DO NOT REMOVE — W-RVT-EXTRUDED-PARITY. SPEC: bim-ootb prompts/RVT_EXTRUDED_PARITY.md §RVT-EXTRUDED-SHIP. Read the § log after EVERY run; exit 0 is not evidence.
# ISSUE IT EXPOSES: reader patches 0004-0006 redraw walls, slabs and door holes. Does the NEW reader write the same model as the OLD one except that
#   those bodies got nearer to AUTODESK'S OWN geometry (a number, never a look)? A wrong answer = an element that appears or vanishes, another
#   class that changes, or a body further from Revit than before that nobody named and measured.
#   EP0 RED: a file against itself 0 changed, one coordinate altered >= 1; a body against itself 0 mm, shifted 10 mm reads 10 +- 0.5 mm
#   EP1 every file read by both readers. EP2 the same elements
#   EP3 only IFCWALL, IFCSLAB, IFCOPENINGELEMENT bodies change; any other = FAIL unless on the named list
#   EP4 each changed body with an oracle: largest gap both ways (400 + 400 points, one frame) old and new; a door hole by its edges against Revit's hole of
#       the same door; the .nwc's world box where that is the oracle. Further by > 1 mm = FAIL unless on the named list. No oracle = counted, PARTIAL
#   EP5 an element whose body did not change keeps its properties and quantities; on changed ones the names that changed are counted
#       (the reader's own refusal text, SavedMeshRefusal, is a diagnostic: counted apart)
#   EP6 needless redraws: a changed wall or slab whose old body was already the same solid (every corner of each within 2 mm of the other, volume within 0.1 %): counted, over 2 % of the changed = FAIL
#   The named list (private: id -> code) is RE-MEASURED here, a code that does not hold = FAIL:
#       revit_overlap:<neighbour ids>      Revit's IFC fills one place twice, our new body does not
#       reference_opening_uncut            Revit's IFC does cut there, by openings the reference mesher (IfcOpenShell) did not subtract
#       other_save_base                    plan and top as Revit's, only the base differs
#       other_save_neighbour:<id>          our neighbour fills the cut, Revit's (another save) does not
#       mesh_newly_read                    another class, nearer to Revit
#       oracle_not_calibrated              the oracle disagrees with most UNCHANGED bodies of the class too (measured in EP4_CAL: under half within 5 mm), so it cannot
#                                          judge a millimetre there: the entry is counted NOT PROVEN, never as proof
#       other_save_unproven                never proven: counted as such in the verdict
#   A structure IFC made from ANOTHER SAVE is a weak oracle (label it in PAR_WEAK): the other_save_* codes are allowed there only.
# Private inputs by ENV path, never committed; ids and file names never reach the log; counts only.
# usage: PAR_OLD=<rvt-ifc> PAR_NEW=<rvt-ifc> PAR_FILES="label=/a.rvt;…" [PAR_REVIT="label=/revit.ifc;…"] [PAR_FRAME=/frame.json {R,t: Revit = R x + t}]
#        [PAR_NWC_BOXES="label=/boxes.json"] [PAR_NAMED=/named.json {label: {"IFCWALL:<id>": code}}] [PAR_WEAK=label,…] [PAR_LOCK=/lock (files over 500 MB)]
#        [PAR_WORK=dir outside the repo] [PIN_REUSE=1] systemd-run --user --scope -q -p MemoryMax=8G -p MemorySwapMax=0 python3 viewer/tests/witness_rvt_extruded_parity.py
import sys, os, re, json, collections, importlib.util, resource
E = os.environ
WORK = E.get('PAR_WORK') or os.path.expanduser('~/.cache/rvt_bridge/runs/extruded_parity_witness')
os.makedirs(WORK, exist_ok=True)
E['PIN_WORK'] = WORK                                       # the reader run, the body digests and the stamps are W-RVT-PIN-MOVE's own (one implementation)
spec = importlib.util.spec_from_file_location('pin_move', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'witness_rvt_pin_move.py'))
PM = importlib.util.module_from_spec(spec); spec.loader.exec_module(PM)
import numpy as np
import ifcopenshell, ifcopenshell.geom as G
LOG = open(os.path.join(WORK, 'witness_rvt_extruded_parity.log'), 'w')
fails, partial, judged = [], [], []
MAY = ('IFCWALL', 'IFCSLAB', 'IFCOPENINGELEMENT'); N = 400; WORSE = 0.001; NEAR = 0.05
W = '§W_RVT_EXTRUDED_PARITY'


def log(s):
    print(s, flush=True); LOG.write(s + '\n'); LOG.flush()


def fail(k):
    if k not in fails: fails.append(k)


# ---- measure: exact point-to-triangle distance, area-weighted points, fixed seeds -------------------------------------------------------------
def area(v, f):
    return 0.5 * np.linalg.norm(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), axis=1)


def sample(v, f, n, seed):
    a = area(v, f); r = np.random.default_rng(seed); k = r.choice(len(f), size=n, p=a / a.sum()); s, t = np.sqrt(r.random(n)), r.random(n)
    return (1 - s)[:, None] * v[f[k, 0]] + (s * (1 - t))[:, None] * v[f[k, 1]] + (s * t)[:, None] * v[f[k, 2]]


def dist(P, v, f):
    """Distance of each point to the nearest triangle: the plane foot where it falls inside, else the nearest of the three sides."""
    A, B, C = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]; n = np.cross(B - A, C - A); L = np.linalg.norm(n, axis=1); k = L > 1e-14; A, B, C, n = A[k], B[k], C[k], n[k] / L[k][:, None]
    out = np.empty(len(P)); step = max(1, int(1e6 // max(1, len(A))))

    def side(p, a, b):
        d = b - a; t = np.clip(((p - a) * d).sum(-1) / np.maximum((d * d).sum(-1), 1e-300), 0, 1); return np.linalg.norm(p - (a + t[..., None] * d), axis=-1)
    for s in range(0, len(P), step):
        p = P[s:s + step][:, None, :]; h = ((p - A) * n).sum(-1); q = p - h[..., None] * n
        ins = np.ones(h.shape, bool)
        for a, b in ((A, B), (B, C), (C, A)): ins &= (np.cross(b - a, q - a) * n).sum(-1) >= 0
        out[s:s + step] = np.where(ins, np.abs(h), np.minimum(np.minimum(side(p, A, B), side(p, B, C)), side(p, C, A))).min(1)
    return out


def gap(a, b):
    o = a[0].mean(0); va, vb = a[0] - o, b[0] - o
    return float(max(dist(sample(va, a[1], N, 1), vb, b[1]).max(), dist(sample(vb, b[1], N, 2), va, a[1]).max()))


def corners_off(a, b):
    """The furthest corner of either body from the other's surface."""
    o = a[0].mean(0); u = lambda v: np.unique(np.round(v - o, 5), axis=0)
    return float(max(dist(u(a[0]), b[0] - o, b[1]).max(), dist(u(b[0]), a[0] - o, a[1]).max()))


def volume(m):
    v, f = m; v = v - v.mean(0); return abs(float(np.einsum('ij,ij->i', v[f[:, 0]], np.cross(v[f[:, 1]], v[f[:, 2]])).sum())) / 6


def inside(p, m):
    v, f = m; d = np.array([.3713, .2917, .8814]); a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]; e1, e2 = b - a, c - a; h = np.cross(d, e2); det = (e1 * h).sum(1)
    ok = np.abs(det) > 1e-12; i = np.where(ok, 1 / np.where(ok, det, 1), 0); s = p - a; u = i * (s * h).sum(1); q = np.cross(s, e1); w = i * (q @ d); t = i * (e2 * q).sum(1)
    return bool((ok & (u >= 0) & (w >= 0) & (u + w <= 1) & (t > 0)).sum() % 2)


# ---- bodies of chosen ids, all products of an id together, world metres ----------------------------------------------------------------------
def load(path, ids, frame=None):
    f = ifcopenshell.open(path); st = G.settings(); st.set('use-world-coords', True); parts = collections.defaultdict(list); holes = {}
    ents = [e for e in f.by_type('IfcElement') if e.Representation and not e.is_a('IfcOpeningElement') and str(e.Tag) in ids]
    back = (lambda v: (v - frame[1]) @ frame[0]) if frame else (lambda v: v)
    if ents:
        it = G.iterator(st, f, 3, include=ents)
        if it.initialize():
            while True:
                s = it.get(); v = np.array(s.geometry.verts).reshape(-1, 3); fc = np.array(s.geometry.faces, dtype=np.int64).reshape(-1, 3)
                parts[str(f.by_id(s.id).Tag)].append((s.guid, back(v), fc))
                if not it.next(): break
    for r in f.by_type('IfcRelFillsElement'):               # the hole a door fills, keyed by the door's id
        d = str(r.RelatedBuildingElement.Tag)
        if d in ids:
            s = G.create_shape(st, r.RelatingOpeningElement); v = np.array(s.geometry.verts).reshape(-1, 3); holes[d] = np.r_[back(v).min(0), back(v).max(0)]
    out = {}
    for t, ps in parts.items():
        ps = sorted((p for p in ps if len(p[2])), key=lambda p: p[0]); n = 0; F = []
        for _, v, fc in ps: F.append(fc + n); n += len(v)
        if ps: out[t] = (np.vstack([p[1] for p in ps]), np.vstack(F))
    return out, holes


def props(path):
    """class:id -> {set.name: value} of every element (properties and quantities), for EP5."""
    f = ifcopenshell.open(path); out = {}
    for r in f.by_type('IfcRelDefinesByProperties'):
        d = r.RelatingPropertyDefinition; kv = {}
        for x in getattr(d, 'HasProperties', None) or []: kv[d.Name + '.' + x.Name] = str(getattr(x, 'NominalValue', None))
        for x in getattr(d, 'Quantities', None) or []: kv[d.Name + '.' + x.Name] = str(x[3])
        for e in r.RelatedObjects:
            tag = str(getattr(e, 'Tag', '') or ''); out.setdefault(e.is_a().upper() + ':' + (tag if tag.isdigit() else e.GlobalId), {}).update(kv)
    return out


def missing(V, Nw, tag):
    """Points inside Revit's body and outside our new one."""
    lo, hi = V[tag][0].min(0), V[tag][0].max(0); P = lo + (hi - lo) * np.random.default_rng(4).random((4000, 3))
    return [p for p in P if inside(p, V[tag]) and not inside(p, Nw[tag])]


def openings_of(path, tag, frame):
    f = ifcopenshell.open(path); st = G.settings(); st.set('use-world-coords', True); out = []
    for r in f.by_type('IfcRelVoidsElement'):
        if str(r.RelatingBuildingElement.Tag) == tag:
            s = G.create_shape(st, r.RelatedOpeningElement); v = np.array(s.geometry.verts).reshape(-1, 3); out.append(((v - frame[1]) @ frame[0] if frame else v, np.array(s.geometry.faces, dtype=np.int64).reshape(-1, 3)))
    return out


def recheck(code, tag, O, Nw, V, weak, path, frame, cal):
    """The named reason, measured again: (holds, proven)."""
    kind, _, arg = code.partition(':')
    if kind == 'other_save_unproven': return weak, False
    if kind == 'oracle_not_calibrated': return cal is not None and cal < .5, False
    if tag not in Nw or tag not in V: return False, False
    if kind == 'other_save_base':
        e = lambda m: np.r_[m[0].min(0)[:2], m[0].max(0)]
        return weak and np.abs(e(Nw[tag]) - e(V[tag])).max() < .005 and abs(Nw[tag][0][:, 2].min() - V[tag][0][:, 2].min()) > NEAR, True
    if kind == 'reference_opening_uncut':
        P = missing(V, Nw, tag); H = openings_of(path, tag, frame) if path else []; return len(P) >= 20 and sum(any(inside(p, h) for h in H) for p in P) >= .95 * len(P), True
    if kind == 'other_save_neighbour':
        P = missing(V, Nw, tag); ok = weak and arg in Nw and arg in V and len(P) >= 20; return ok and sum(inside(p, Nw[arg]) and not inside(p, V[arg]) for p in P) >= .9 * len(P), True
    if kind == 'mesh_newly_read': return tag in O and gap(V[tag], Nw[tag]) < gap(V[tag], O[tag]) - WORSE, True
    if kind == 'revit_overlap':
        rng = np.random.default_rng(3); ok = True
        for n in arg.split(','):
            if n not in V: return False, False
            lo, hi = np.maximum(V[tag][0].min(0), V[n][0].min(0)), np.minimum(V[tag][0].max(0), V[n][0].max(0)); P = lo + (hi - lo) * rng.random((300, 3))
            ok &= bool((hi > lo).all()) and any(inside(p, V[tag]) and inside(p, V[n]) and not inside(p, Nw[tag]) for p in P)
        return ok, True
    return False, False


def main():
    OLD, NEW, files = E.get('PAR_OLD'), E.get('PAR_NEW'), PM.pairs(E.get('PAR_FILES'))
    if not OLD or not NEW or not files or not all(os.path.exists(x) for x in [OLD, NEW] + [f for _, f in files]):
        log(W + ' verdict=INCONCLUSIVE reason=missing input (PAR_OLD, PAR_NEW, PAR_FILES): nothing was judged'); return 2
    revit = dict(PM.pairs(E.get('PAR_REVIT'))); nwc = {l: json.load(open(f)) for l, f in PM.pairs(E.get('PAR_NWC_BOXES'))}; weak = set((E.get('PAR_WEAK') or '').split(','))
    named = json.load(open(E['PAR_NAMED'])) if E.get('PAR_NAMED') else {}
    fr = json.load(open(E['PAR_FRAME'])) if E.get('PAR_FRAME') else None; frame = (np.array(fr['R']), np.array(fr['t'])) if fr else None
    sha = lambda p: PM.hashlib.sha256(open(p, 'rb').read()).hexdigest()[:12]
    log(W + '_INPUT old_reader=%s new_reader=%s files=%d revit_ifcs=%d nwc_boxes=%d weak_oracles=%d named=%d' % (sha(OLD), sha(NEW), len(files), len(revit), len(nwc), len(weak - {''}), sum(map(len, named.values()))))
    runs = {}
    for lab, rvt in files:
        big = os.path.getsize(rvt) > 500e6
        PM.CAP = (['flock', E['PAR_LOCK']] if big and E.get('PAR_LOCK') else []) + ['systemd-run', '--user', '--scope', '--quiet', '-p', 'MemoryMax=%s' % ('14G' if big else '8G'), '-p', 'MemorySwapMax=0', '--']
        o, n = PM.run(OLD, rvt, os.path.join(WORK, lab + '_old')), PM.run(NEW, rvt, os.path.join(WORK, lab + '_new'))
        log(W + '_EP1 file=%s mb=%d old ok=%s secs=%s rss_mb=%s | new ok=%s secs=%s rss_mb=%s | ifc_mb old=%.1f new=%.1f' % (lab, os.path.getsize(rvt) >> 20, o['ok'], o['secs'], o['rss_mb'], n['ok'], n['secs'], n['rss_mb'],
            os.path.getsize(o['ifc']) / 1e6 if o['ok'] else 0, os.path.getsize(n['ifc']) / 1e6 if n['ok'] else 0))
        if o['ok'] and n['ok']: runs[lab] = (o, n)
        else: partial.append('EP1_' + lab)
    if not runs: log(W + ' verdict=INCONCLUSIVE reason=no file was read by both readers'); return 2
    # EP0 the compare and the measure can both see a change
    a0 = next(iter(runs.values()))[1]['ifc']; raw = open(a0, 'rb').read(); m = re.search(rb'=IFCCARTESIANPOINTLIST3D\(\(\((-?\d+\.\d*)', raw) or re.search(rb'=IFCCARTESIANPOINT\(\((-?\d+\.\d*)', raw)
    doc = os.path.join(WORK, 'ep0_doctored.ifc'); open(doc, 'wb').write(raw[:m.start(1)] + b'987654.321' + raw[m.end(1):]); b0, b1, bd = PM.bodies(a0), PM.bodies(a0), PM.bodies(doc)
    same, red = sum(b0[k] != b1[k] for k in b0), sum(b0[k] != bd.get(k) for k in b0)
    box = np.array([[x, y, z] for x in (0, 6.) for y in (0, .2) for z in (0, 3.)]); tri = np.array([[0, 1, 3], [0, 3, 2], [4, 6, 7], [4, 7, 5], [0, 4, 5], [0, 5, 1], [2, 3, 7], [2, 7, 6], [0, 2, 6], [0, 6, 4], [1, 5, 7], [1, 7, 3]])
    g0, g10 = gap((box, tri), (box, tri)), gap((box, tri), (box + [0, .01, 0], tri)); ok = same == 0 and red >= 1 and g0 < 1e-9 and abs(g10 - .01) < .0005; judged.append('EP0')
    log(W + '_EP0_RED products=%d self_differs=%d one_coordinate_altered_differs=%d body_vs_itself_mm=%.4f shifted_10mm_reads_mm=%.3f → %s' % (len(b0), same, red, 1e3 * g0, 1e3 * g10, 'PASS' if ok else 'FAIL (the control does not work)'))
    if not ok: fail('EP0')
    tot = collections.Counter(); exc = collections.Counter(); used = set()
    for lab, (o, n) in runs.items():
        bo, bn = PM.bodies(o['ifc']), PM.bodies(n['ifc']); only = set(bo) ^ set(bn); ch = sorted(k for k in bo if k in bn and bo[k] != bn[k]); nl = named.get(lab, {}); judged.append('EP2_' + lab)
        log(W + '_EP2 file=%s elements old=%d new=%d on_one_side_only=%d → %s' % (lab, len(bo), len(bn), len(only), 'PASS' if bo and not only else 'FAIL'))
        if only or not bo: fail('EP2_' + lab)
        other = [k for k in ch if k.split(':')[0] not in MAY]; un = [k for k in other if k not in nl]; judged.append('EP3_' + lab); tot['changed'] += len(ch)
        log(W + '_EP3 file=%s bodies=%d changed=%d by_class=%s other_classes=%d of_those_named=%d → %s' % (lab, len(bo), len(ch), dict(collections.Counter(k.split(':')[0] for k in ch)), len(other), len(other) - len(un), 'PASS' if not un else 'FAIL'))
        if un: fail('EP3_' + lab)
        po, pn = props(o['ifc']), props(n['ifc']); cs = set(ch); quiet = [k for k in po if k not in cs and po[k] != pn.get(k)]
        diag = lambda d: {x: y for x, y in (d or {}).items() if not x.endswith('.SavedMeshRefusal')}; said = [k for k in quiet if diag(po[k]) == diag(pn.get(k))]; quiet = [k for k in quiet if k not in set(said)]; names = collections.Counter(x.split('.')[-1] for k in po if k in cs for x in set(po[k]) | set(pn.get(k, {})) if po[k].get(x) != pn.get(k, {}).get(x))
        # a wall whose door hole changed may restate itself: its opening is a changed body of the same reader change
        judged.append('EP5_' + lab)
        log(W + '_EP5 file=%s elements_with_properties=%d unchanged_bodies_with_changed_properties=%d by_class=%s other_refusal_text_only=%d names_changed_on_changed_bodies=%s → %s' % (lab, len(po), len(quiet), dict(collections.Counter(k.split(':')[0] for k in quiet)), len(said), dict(names.most_common(12)), 'PASS' if po and not quiet else 'FAIL'))
        if quiet: fail('EP5_' + lab)
        if not ch: continue
        ids = set(k.split(':')[1] for k in ch); extra = set(x for c in nl.values() if ':' in c for x in c.split(':')[1].split(','))
        (O, ho), (Nw, hn) = load(o['ifc'], ids), load(n['ifc'], ids | extra); ws = [k for k in ch if k.split(':')[0] in ('IFCWALL', 'IFCSLAB')]; judged.append('EP6_' + lab)
        same = sum(1 for k in ws for t in [k.split(':')[1]] if t in O and t in Nw and abs(volume(O[t]) - volume(Nw[t])) <= .001 * volume(Nw[t]) and corners_off(O[t], Nw[t]) < .002)
        log(W + '_EP6 file=%s changed_walls_and_slabs=%d already_the_same_solid=%d → %s' % (lab, len(ws), same, 'PASS' if same <= .02 * len(ws) else 'FAIL'))
        if same > .02 * len(ws): fail('EP6_' + lab)
        if lab not in revit and lab not in nwc:
            tot['no_oracle'] += len(ch); partial.append('%s %d changed bodies without an oracle' % (lab, len(ch))); log(W + '_EP4 file=%s INCONCLUSIVE changed=%d no Autodesk geometry given' % (lab, len(ch))); continue
        c = collections.defaultdict(collections.Counter); g = collections.defaultdict(list); worse = []
        V, hv = load(revit[lab], ids | extra, frame) if lab in revit else ({}, {}); B = nwc.get(lab, {})
        # EP4_CAL: how the oracle agrees with bodies of the class that did NOT change (150 at most, fixed seed), by world box
        cal = {}
        for cls in ('IFCWALL', 'IFCSLAB'):
            q = sorted(k.split(':')[1] for k in bo if k.startswith(cls + ':') and k not in cs); q = [q[i] for i in np.random.default_rng(6).permutation(len(q))[:150]]
            if not q: continue
            u, _ = load(n['ifc'], set(q)); r = load(revit[lab], set(q), frame)[0] if lab in revit else {}; bx = lambda m: np.r_[m[0].min(0), m[0].max(0)]
            d = np.array([np.abs(bx(u[t]) - (bx(r[t]) if lab in revit else np.array(B[t]['box']))).max() for t in q if t in u and (t in r or (lab not in revit and t in B))])
            if len(d): cal[cls] = float((d <= .005).mean()); log(W + '_EP4_CAL file=%s class=%s unchanged_sampled=%d within_5mm=%d over_50mm=%d median_mm=%.1f' % (lab, cls, len(d), (d <= .005).sum(), (d > NEAR).sum(), 1e3 * np.median(d)))
        for k in ch:
            cls, t = k.split(':')
            if cls == 'IFCOPENINGELEMENT' and lab not in revit: c[cls]['no_twin'] += 1; continue
            if cls == 'IFCOPENINGELEMENT':
                if not (t in ho and t in hn and t in hv): c[cls]['no_twin'] += 1; continue
                a, b = np.abs(ho[t] - hv[t]).max(), np.abs(hn[t] - hv[t]).max()
            elif lab in revit:
                if t not in V or t not in Nw: c[cls]['no_twin'] += 1; continue
                b = gap(V[t], Nw[t]); a = gap(V[t], O[t]) if t in O else np.inf          # a wall its own hole ate has no old body
            else:
                if t not in B or t not in Nw: c[cls]['no_twin'] += 1; continue
                e = lambda m: np.abs(np.r_[m[0].min(0), m[0].max(0)] - np.array(B[t]['box'])).max(); a, b = e(O[t]) if t in O else np.inf, e(Nw[t])
            c[cls]['judged'] += 1; tot['judged'] += 1; g[cls].append((a, b)); c[cls]['near_before'] += a <= NEAR; c[cls]['near_after'] += b <= NEAR
            if b > a + WORSE: c[cls]['further'] += 1; worse.append(k)
            elif b < a - WORSE: c[cls]['nearer'] += 1
            else: c[cls]['same'] += 1
        for cls, x in c.items():
            y = np.array([(min(p, 99), q) for p, q in g[cls]]) if g[cls] else np.zeros((1, 2)); tot['no_oracle'] += x['no_twin']
            log(W + '_EP4 file=%s oracle=%s class=%s judged=%d no_twin=%d nearer=%d same=%d further=%d within_50mm old=%d new=%d median_mm old=%.1f new=%.1f max_mm new=%.1f' % (lab, ('revit_ifc' + ('_WEAK_another_save' if lab in weak else '')) if lab in revit else 'nwc_box', cls,
                x['judged'], x['no_twin'], x['nearer'], x['same'], x['further'], x['near_before'], x['near_after'], 1e3 * np.median(y[:, 0]), 1e3 * np.median(y[:, 1]), 1e3 * y[:, 1].max()))
        judged.append('EP4_' + lab); bad = 0
        json.dump(sorted(worse), open(os.path.join(WORK, 'further_%s.json' % lab), 'w'))          # private: ids, in the work folder only
        for k in sorted(set(worse) | set(x for x in other if x in nl)):
            code = nl.get(k); used.add((lab, k)); holds, proven = recheck(code, k.split(':')[1], O, Nw, V, lab in weak, revit.get(lab), frame, cal.get(k.split(':')[0])) if code else (False, False); kind = (code or 'not_named').split(':')[0]
            if holds: exc[(lab, kind + ('' if proven else '_NOT_PROVEN'))] += 1
            else: bad += 1
            log('   §EP4_NAMED file=%s class=%s code=%s holds=%s proven=%s' % (lab, k.split(':')[0], kind, holds, proven))
        log(W + '_EP4_FURTHER file=%s further=%d named_and_holding=%d not_accounted=%d → %s' % (lab, len(worse), sum(v for (l, _), v in exc.items() if l == lab), bad, 'PASS' if not bad else 'FAIL'))
        if bad: fail('EP4_' + lab)
        if sum(x['no_twin'] for x in c.values()): partial.append('%s %d changed bodies without a twin' % (lab, sum(x['no_twin'] for x in c.values())))
    stale = [(l, k) for l in named for k in named[l] if l in runs and (l, k) not in used]
    if stale: fail('NAMED_LIST_STALE'); log(W + '_NAMED stale_entries=%d (named but not worse and not of another class) → FAIL' % len(stale))
    ex = ' '.join('%s:%s=%d' % (l, k, v) for (l, k), v in sorted(exc.items())) or 'none'
    v = 'FAIL ' + ','.join(fails) if fails else 'INCONCLUSIVE (no changed body was judged)' if not tot['judged'] else 'PASS' + (' (partial; ' + '; '.join(partial) + ')' if partial else '')
    log(W + ' verdict=%s files=%d changed_bodies=%d judged_bodies=%d no_oracle=%d named_exceptions=[%s] judged=%s peak_rss_mb=%d' % (v, len(runs), tot['changed'], tot['judged'], tot['no_oracle'], ex, ','.join(judged), resource.getrusage(resource.RUSAGE_SELF).ru_maxrss // 1024))
    return 1 if fails else 0 if tot['judged'] else 2


if __name__ == '__main__':
    sys.exit(main())
