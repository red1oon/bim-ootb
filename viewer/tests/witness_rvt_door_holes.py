#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# ⚠ DO NOT REMOVE — W-RVT-DOOR-HOLES. SPEC: bim-ootb prompts/RVT_DOOR_HOLES.md. Read the § log after EVERY run; exit 0 is not evidence.
# ISSUE IT EXPOSES: the .rvt reader cut a wall as wide as a door's box (the leaf drawn open) instead of the outline the door's symbol cuts. With patch
#   0004 alone, do the door holes get nearer to AUTODESK'S OWN (a number, never a look), and does nothing else in any file change or get worse?
#   DH0 RED: a file against itself 0 changed, one coordinate altered >= 1; a body against itself 0 mm, shifted 10 mm reads 10 +- 0.5 mm
#   DH1 every file read by both readers, the same elements in both
#   DHa only holes filled by a door change, each in a wall; anything else = FAIL
#   DHb each changed hole against Revit's hole for the same door (largest edge difference, one frame): not nearer = FAIL; no Revit IFC = counted, PARTIAL
#   DHc each wall that hosts a changed hole, finished body against Revit's: every corner and 400 fixed points of each to the other's surface; over 1 mm
#       further than before = FAIL (no body on a side: by volume). No exception list. A file with .nwc boxes instead: the world box, same rule
#   DHd the unit test passes with the patch and fails without it (two cargo logs)
#   DHe a file with no hole filled by a door is byte-identical but for the write stamps
# Private inputs by ENV path, never committed; ids and file names never reach the log; counts only.
# usage: DH_OLD=<rvt-ifc> DH_NEW=<rvt-ifc> DH_FILES="label=/a.rvt;…" DH_REVIT="label=/revit.ifc;…" DH_FRAME=/frame.json {R,t: Revit = R x + t}
#        [DH_NWC_BOXES="label=/boxes.json"] DH_UNIT_GREEN=/log DH_UNIT_RED=/log [DH_LOCK=/lock (files over 500 MB)] [DH_WORK=dir outside the repo] [PIN_REUSE=1]
#        systemd-run --user --scope -q -p MemoryMax=8G -p MemorySwapMax=0 python3 viewer/tests/witness_rvt_door_holes.py
import sys, os, re, json, collections, importlib.util, resource
E = os.environ
WORK = E.get('DH_WORK') or os.path.expanduser('~/.cache/rvt_bridge/runs/door_holes_witness')
os.makedirs(WORK, exist_ok=True)
E['PIN_WORK'] = WORK                                       # the reader run, the body digests and the stamps are W-RVT-PIN-MOVE's own (one implementation)
spec = importlib.util.spec_from_file_location('pin_move', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'witness_rvt_pin_move.py'))
PM = importlib.util.module_from_spec(spec); spec.loader.exec_module(PM)
import numpy as np
import ifcopenshell, ifcopenshell.geom as G
LOG = open(os.path.join(WORK, 'witness_rvt_door_holes.log'), 'w')
fails, partial, judged = [], [], []
W = '§W_RVT_DOOR_HOLES'; TOL = 0.001


def log(s):
    print(s, flush=True); LOG.write(s + '\n'); LOG.flush()


def claim(name, ok):
    judged.append(name)
    if not ok and name not in fails: fails.append(name)
    return 'PASS' if ok else 'FAIL'


def sample(v, f, n, seed):
    a = 0.5 * np.linalg.norm(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), axis=1); r = np.random.default_rng(seed); k = r.choice(len(f), size=n, p=a / a.sum()); s, t = np.sqrt(r.random(n)), r.random(n)
    return (1 - s)[:, None] * v[f[k, 0]] + (s * (1 - t))[:, None] * v[f[k, 1]] + (s * t)[:, None] * v[f[k, 2]]


def dist(P, v, f):
    """Distance of each point to the nearest triangle: the plane foot where it falls inside, else the nearest of the three sides."""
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
    o = ref[0].mean(0); a, b = ref[0] - o, m[0] - o; u = lambda v: np.unique(np.round(v, 5), axis=0)
    return float(max(dist(np.vstack([u(a), sample(a, ref[1], 400, 1)]), b, m[1]).max(), dist(np.vstack([u(b), sample(b, m[1], 400, 2)]), a, ref[1]).max()))


def volume(m):
    if m is None: return 0.0
    v = m[0] - m[0].mean(0); f = m[1]; return abs(float(np.einsum('ij,ij->i', v[f[:, 0]], np.cross(v[f[:, 1]], v[f[:, 2]])).sum())) / 6


def holes(f):
    """Every hole something fills: filler's id -> (filler's class, host's class, host's id, the opening)."""
    out = {}
    for r in f.by_type('IfcRelVoidsElement'):
        o, h = r.RelatedOpeningElement, r.RelatingBuildingElement
        for x in o.HasFillings: out[str(x.RelatedBuildingElement.Tag)] = (x.RelatedBuildingElement.is_a(), h.is_a(), str(h.Tag), o)
    return out


def box(st, e, back):
    s = G.create_shape(st, e); v = back(np.array(s.geometry.verts).reshape(-1, 3)); return np.r_[v.min(0), v.max(0)]


def walls(f, ids, back):
    st = G.settings(); st.set('use-world-coords', True); ents = [e for e in f.by_type('IfcWall') if e.Representation and str(e.Tag) in ids]; P = collections.defaultdict(list)
    if ents:
        it = G.iterator(st, f, 3, include=ents)
        if it.initialize():
            while True:
                s = it.get(); v = np.array(s.geometry.verts).reshape(-1, 3); t = np.array(s.geometry.faces, dtype=np.int64).reshape(-1, 3)
                if len(t): P[str(f.by_id(s.id).Tag)].append((s.guid, back(v), t))
                if not it.next(): break
    out = {}
    for k, ps in P.items():
        ps.sort(key=lambda p: p[0]); n = 0; F = []
        for _, v, t in ps: F.append(t + n); n += len(v)
        out[k] = (np.vstack([p[1] for p in ps]), np.vstack(F))
    return out


def main():
    OLD, NEW, files = E.get('DH_OLD'), E.get('DH_NEW'), PM.pairs(E.get('DH_FILES'))
    if not OLD or not NEW or not files or not all(os.path.exists(x) for x in [OLD, NEW] + [f for _, f in files]):
        log(W + ' verdict=INCONCLUSIVE reason=missing input (DH_OLD, DH_NEW, DH_FILES): nothing was judged'); return 2
    revit = dict(PM.pairs(E.get('DH_REVIT'))); nwc = {l: json.load(open(f)) for l, f in PM.pairs(E.get('DH_NWC_BOXES'))}
    fr = json.load(open(E['DH_FRAME'])) if E.get('DH_FRAME') else None; same = lambda v: v; tor = (lambda v: (v - np.array(fr['t'])) @ np.array(fr['R'])) if fr else same
    sha = lambda p: PM.hashlib.sha256(open(p, 'rb').read()).hexdigest()[:12]; log(W + '_INPUT old_reader=%s new_reader=%s files=%d revit_ifcs=%d nwc_boxes=%d' % (sha(OLD), sha(NEW), len(files), len(revit), len(nwc)))
    runs = {}
    for lab, rvt in files:
        big = os.path.getsize(rvt) > 500e6
        PM.CAP = (['flock', E['DH_LOCK']] if big and E.get('DH_LOCK') else []) + ['systemd-run', '--user', '--scope', '--quiet', '-p', 'MemoryMax=%s' % ('14G' if big else '8G'), '-p', 'MemorySwapMax=0', '--']
        o, n = PM.run(OLD, rvt, os.path.join(WORK, lab + '_old')), PM.run(NEW, rvt, os.path.join(WORK, lab + '_new'))
        if not (o['ok'] and n['ok']): log(W + '_DH1 file=%s → %s old_ok=%s new_ok=%s' % (lab, claim('DH1_' + lab, False), o['ok'], n['ok'])); continue
        runs[lab] = (o, n); log(W + '_DH1_READ file=%s mb=%d old secs=%s rss_mb=%s | new secs=%s rss_mb=%s' % (lab, os.path.getsize(rvt) >> 20, o['secs'], o['rss_mb'], n['secs'], n['rss_mb']))
    if not runs: log(W + ' verdict=INCONCLUSIVE reason=no file was read by both readers'); return 2
    # DH0 RED
    a0 = next(iter(runs.values()))[1]['ifc']; raw = open(a0, 'rb').read(); m = re.search(rb'=IFCCARTESIANPOINTLIST3D\(\(\((-?\d+\.\d*)', raw) or re.search(rb'=IFCCARTESIANPOINT\(\((-?\d+\.\d*)', raw)
    doc = os.path.join(WORK, 'dh0_doctored.ifc'); open(doc, 'wb').write(raw[:m.start(1)] + b'987654.321' + raw[m.end(1):]); b0, b1, bd = PM.bodies(a0), PM.bodies(a0), PM.bodies(doc)
    s0, s1 = sum(b0[k] != b1[k] for k in b0), sum(b0[k] != bd.get(k) for k in b0); bx = np.array([[x, y, z] for x in (0, 6.) for y in (0, .2) for z in (0, 3.)])
    tri = np.array([[0, 1, 3], [0, 3, 2], [4, 6, 7], [4, 7, 5], [0, 4, 5], [0, 5, 1], [2, 3, 7], [2, 7, 6], [0, 2, 6], [0, 6, 4], [1, 5, 7], [1, 7, 3]]); g0, g1 = gap((bx, tri), (bx, tri)), gap((bx, tri), (bx + [0, .01, 0], tri))
    log(W + '_DH0_RED products=%d self_differs=%d one_coordinate_altered_differs=%d body_vs_itself_mm=%.4f shifted_10mm_reads_mm=%.3f → %s' % (len(b0), s0, s1, 1e3 * g0, 1e3 * g1, claim('DH0', s0 == 0 and s1 >= 1 and g0 < 1e-9 and abs(g1 - .01) < .0005)))
    # DHd
    g, r = [open(E[k], errors='replace').read() if E.get(k) and os.path.exists(E[k]) else '' for k in ('DH_UNIT_GREEN', 'DH_UNIT_RED')]; T = 'filler_type_cut_tests::symbol_outline_is_kept_where_the_box_holds_the_open_leaf ... '
    if not g or not r: partial.append('DHd logs missing'); log(W + '_DHd INCONCLUSIVE no unit test logs given')
    else: log(W + '_DHd with_patch ok=%s suite="%s" | limit_put_back failed=%s → %s' % (T + 'ok' in g, (re.search(r'test result: [^;]*; \d+ failed', g) or [''])[0], T + 'FAILED' in r, claim('DHd', T + 'ok' in g and ' 0 failed' in g and T + 'FAILED' in r)))
    tot = collections.Counter()
    for lab, (o, n) in runs.items():
        bo, bn = PM.bodies(o['ifc']), PM.bodies(n['ifc']); only = set(bo) ^ set(bn); ch = sorted(k for k in bo if k in bn and bo[k] != bn[k]); fo, fn = ifcopenshell.open(o['ifc']), ifcopenshell.open(n['ifc']); ho, hn = holes(fo), holes(fn)
        log(W + '_DH1 file=%s elements old=%d new=%d on_one_side_only=%d → %s' % (lab, len(bo), len(bn), len(only), claim('DH1_' + lab, bool(bo) and not only)))
        doors = sum(h[0] == 'IfcDoor' for h in ho.values()); fill = collections.Counter(); hosts = set(); bad = 0; ids = []
        for k in ch:
            c, t = k.split(':'); h = hn.get(t) if c == 'IFCOPENINGELEMENT' else None; fill[(h[0] + ' in ' + h[1]) if h else c] += 1
            if h and h[0] == 'IfcDoor' and h[1] in ('IfcWall', 'IfcWallStandardCase'): hosts.add(h[2]); ids.append(t)
            else: bad += 1
        # a second opening of the same door (in a wall beside its own) carries the door's id too: count the opening products apart
        no, nn = len(fo.by_type('IfcOpeningElement')), len(fn.by_type('IfcOpeningElement')); extra = [r for r in fn.by_type('IfcRelVoidsElement') if not r.RelatedOpeningElement.HasFillings]
        tot['holes'] += len(ids); tot['walls'] += len(hosts)
        log(W + '_DHa file=%s bodies=%d filled_by_doors=%d changed=%d by_what=%s host_walls=%d not_a_door_hole=%d opening_products old=%d new=%d → %s' % (lab, len(bo), doors, len(ch), dict(fill), len(hosts), bad, no, nn, claim('DHa_' + lab, bad == 0)))
        if doors == 0:
            ident = PM.norm(open(o['ifc'], 'rb').read()) == PM.norm(open(n['ifc'], 'rb').read()); log(W + '_DHe file=%s no_door_holes identical_but_for_write_stamps=%s → %s' % (lab, ident, claim('DHe_' + lab, ident)))
        if not ids: continue
        # walls cut by a hole that is new on the new side are judged too
        key = lambda f: collections.Counter(str(r.RelatingBuildingElement.Tag) for r in f.by_type('IfcRelVoidsElement')); ko, kn = key(fo), key(fn); more = [w for w in set(ko) | set(kn) if ko[w] != kn[w]]; hosts |= set(more)
        st = G.settings(); st.set('use-world-coords', True); wo, wn = walls(fo, hosts, same), walls(fn, hosts, same)
        if lab in revit:
            fv = ifcopenshell.open(revit[lab]); hv = holes(fv); eo, en, nt = [], [], 0
            for t in ids:
                if t not in hv: nt += 1; continue
                v = box(st, hv[t][3], tor); eo.append(np.abs(box(st, ho[t][3], same) - v).max()); en.append(np.abs(box(st, hn[t][3], same) - v).max())
            eo, en = np.array(eo), np.array(en); tot['holes_judged'] += len(en); notn = int((en >= eo).sum())
            log(W + '_DHb file=%s changed_holes=%d judged=%d no_revit_twin=%d nearer=%d not_nearer=%d worst_edge_mm old median=%.1f new median=%.2f max=%.2f within_1.1mm=%d within_10mm=%d → %s' % (lab, len(ids), len(en), nt, len(en) - notn, notn, 1e3 * np.median(eo) if len(eo) else -1,
                1e3 * np.median(en) if len(en) else -1, 1e3 * en.max() if len(en) else -1, (en <= .0011).sum(), (en <= .010).sum(), claim('DHb_' + lab, notn == 0) if len(en) else 'INCONCLUSIVE'))
            if nt: partial.append('%s %d changed holes without a Revit twin' % (lab, nt))
            wv = walls(fv, hosts, tor); c = collections.Counter(); rows = []
            for w in sorted(hosts):
                if w not in wv: c['no_twin'] += 1; continue
                if w in wo and w in wn: a, b = gap(wv[w], wo[w]), gap(wv[w], wn[w]); how = 'surface'; worse = b > a + TOL; near = b < a - TOL
                else: a, b = [abs(volume(x.get(w)) - volume(wv[w])) for x in (wo, wn)]; how = 'volume'; worse = b > a + 1e-6; near = b < a - 1e-6
                c['judged'] += 1; c['by_' + how] += 1; c['further' if worse else 'nearer' if near else 'same'] += 1; c['off_50mm_old'] += how == 'surface' and a > .05 or how == 'volume' and w not in wo; c['off_50mm_new'] += how == 'surface' and b > .05 or how == 'volume' and w not in wn; rows.append((w, how, a, b))
            oracle = 'revit_ifc'
        elif lab in nwc:
            tot['holes_no_oracle'] += len(ids); partial.append('%s %d changed holes without a Revit IFC' % (lab, len(ids))); log(W + '_DHb file=%s changed_holes=%d INCONCLUSIVE no Revit IFC' % (lab, len(ids))); c = collections.Counter(); rows = []; B = nwc[lab]; oracle = 'nwc_box'
            for w in sorted(hosts):
                if w not in B or w not in wn or w not in wo: c['no_twin'] += 1; continue
                a, b = [np.abs(np.r_[x[w][0].min(0), x[w][0].max(0)] - np.array(B[w]['box'])).max() for x in (wo, wn)]; c['judged'] += 1; c['further' if b > a + TOL else 'nearer' if b < a - TOL else 'same'] += 1; rows.append((w, 'box', a, b))
        else:
            tot['holes_no_oracle'] += len(ids); partial.append('%s %d changed holes without Autodesk geometry' % (lab, len(ids))); log(W + '_DHb file=%s changed_holes=%d INCONCLUSIVE no Autodesk geometry given' % (lab, len(ids))); continue
        json.dump([(w, h, float(a), float(b)) for w, h, a, b in rows], open(os.path.join(WORK, 'walls_%s.json' % lab), 'w'))     # private: ids, in the work folder only
        log(W + '_DHc file=%s oracle=%s walls=%d with_one_hole_more_or_less=%d %s → %s' % (lab, oracle, len(hosts), len(more), ' '.join('%s=%d' % kv for kv in sorted(c.items())), claim('DHc_' + lab, c['further'] == 0) if c['judged'] else 'INCONCLUSIVE'))
        if c['no_twin']: partial.append('%s %d walls without a twin' % (lab, c['no_twin']))
    core = tot['holes_judged'] > 0 and 'DHd' in judged
    v = 'FAIL ' + ','.join(fails) if fails else 'INCONCLUSIVE (no changed hole was judged against Revit, or no unit test logs)' if not core else 'PASS' + (' (partial; ' + '; '.join(partial) + ')' if partial else '')
    log(W + ' verdict=%s files=%d changed_door_holes=%d in_walls=%d judged_against_revit=%d without_oracle=%d judged=%s peak_rss_mb=%d' % (v, len(runs), tot['holes'], tot['walls'], tot['holes_judged'], tot['holes_no_oracle'], ','.join(judged), resource.getrusage(resource.RUSAGE_SELF).ru_maxrss // 1024))
    return 1 if fails else 0 if core else 2


if __name__ == '__main__':
    sys.exit(main())
