#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# ⚠ DO NOT REMOVE — W-RVT-PIN-MOVE. SPEC: bim-ootb prompts/RVT_LANE.md §RVT-PIN-AC16C88. Read the § log after EVERY run; exit 0 is not evidence.
# ISSUE IT EXPOSES: moving the pinned .rvt reader to a newer upstream commit brings every upstream change since the old pin, not only the
#   one we wanted. Does the NEW reader write the same model as the OLD one on our files, and is every body that changed a body that got
#   closer to AUTODESK'S OWN geometry of it (a number, never a look)? A wrong answer shows as an element that appears or vanishes, a changed
#   body that Revit's own IFC does not back, or a tab reader (wasm) that no longer matches the native one.
#   PM0 RED: a file against itself = 0 changed bodies; against a copy with ONE coordinate altered = at least 1 (the compare can see a change)
#   PM1 every file read by both readers (exit 0, an IFC written); a file that was not = INCONCLUSIVE, named
#   PM2 the same elements: none on one side only (compared by class + Revit ElementId, else GlobalId)
#   PM3 bodies: the IFCs with their write-time stamps blanked are identical, or the changed bodies are listed by class; each changed body
#       with a Revit IFC given is judged by volume and area against Revit's own body: closer or equal = better; one further = FAIL;
#       a changed body with no Revit IFC to judge it = counted, the verdict says PARTIAL; an opening is judged against the one Revit's same door fills
#   PM4 measurement: saved-mesh refusal reasons that changed, seconds and peak memory per reader
#   PM5 the tab's reader: the vendored wasm (Node, the page's own two calls) writes the same IFC as the NEW native reader on a public sample
# Private inputs by ENV path, never committed; file names never reach the log (labels do); counts only.
# usage: PIN_OLD=<old rvt-ifc> PIN_NEW=<new rvt-ifc> PIN_FILES="label=/path/a.rvt;label2=/path/b.rvt" [PIN_REVIT="label=/path/revit.ifc;…"]
#        [PIN_NWC_BOXES="label=/path/boxes.json;…"  {ElementId: {box:[x0,y0,z0,x1,y1,z1], tris:n}} read from the Autodesk-written .nwc of the file:
#         used where no Revit IFC is given: the new body's world box within 5 cm of the .nwc's AND its triangle count no further from the .nwc's]
#        [PIN_WASM_SAMPLE=/path/public.rvt] [PIN_WORK=dir outside the repo] [PIN_REUSE=1] python3 viewer/tests/witness_rvt_pin_move.py
# Every reader run is its own capped scope (an uncapped reader on a 1 GB file killed the terminal twice).
import sys, os, re, json, mmap, hashlib, subprocess, collections, time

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


def run(binary, rvt, stem):
    ifc, dj, lg = stem + '.ifc', stem + '.diag.json', stem + '.log'
    if not (E.get('PIN_REUSE') and os.path.exists(ifc) and os.path.exists(dj)):
        for f in (ifc, dj):
            if os.path.exists(f): os.remove(f)
        with open(lg, 'w') as o:
            subprocess.run(CAP + ['/usr/bin/time', '-v', binary, rvt, '--large-model', '-o', ifc, '--diagnostics', dj], stdout=o, stderr=subprocess.STDOUT)
    t = open(lg, errors='replace').read() if os.path.exists(lg) else ''
    g = lambda p: (re.search(p, t) or [None, '?'])[1]
    rss = g(r'Maximum resident set size \(kbytes\): (\d+)')
    ok = os.path.exists(ifc) and os.path.getsize(ifc) > 0 and os.path.exists(dj)
    reasons = {}
    if ok:
        r = (json.load(open(dj)).get('exported') or {}).get('saved_mesh_refusals') or {}
        reasons = dict(r) if not isinstance(r, dict) else r
    return dict(ok=ok, ifc=ifc, secs=g(r'Elapsed \(wall clock\) time \(h:mm:ss or m:ss\): (\S+)'), rss_mb=(int(rss) // 1024 if rss != '?' else '?'), reasons=reasons)


def extract(src, tag, cls, out):
    """One small IFC holding the product's reference closure + the project's (streamed: the source may be hundreds of MB)."""
    fh = open(src, 'rb'); mm = mmap.mmap(fh.fileno(), 0, access=mmap.ACCESS_READ)
    hdr = mm.find(b'DATA;') + 5; off = {}; proj = None; pos = hdr
    while True:
        nl = mm.find(b'\n', pos)
        if nl < 0: break
        if mm[pos:pos + 1] == b'#':
            eq = mm.find(b'=', pos, pos + 16); i = int(mm[pos + 1:eq]); off[i] = pos
            if proj is None and mm[eq + 1:eq + 12] == b'IFCPROJECT(': proj = i
        pos = nl + 1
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
    ids = sorted(closure(int(m.group(1))) | closure(proj))
    with open(out, 'wb') as o:
        o.write(mm[:hdr] + b'\n')
        for i in ids: o.write(line(i) + b'\n')
        o.write(b'ENDSEC;\nEND-ISO-10303-21;\n')
    return True


def measure(path, tag):
    import numpy as np, ifcopenshell, ifcopenshell.geom as G
    f = ifcopenshell.open(path); p = [e for e in f.by_type('IfcProduct') if e.Representation and str(getattr(e, 'Tag', '')) == tag]
    st = G.settings(); st.set('use-world-coords', True); s = G.create_shape(st, p[0])
    v = np.array(s.geometry.verts).reshape(-1, 3); t = np.array(s.geometry.faces).reshape(-1, 3)
    a = 0.5 * np.linalg.norm(np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]), axis=1).sum()
    vol = abs(float(np.einsum('ij,ij->i', v[t[:, 0]], np.cross(v[t[:, 1]], v[t[:, 2]])).sum()) / 6.0)
    return float(a), vol, len(t)


def main():
    OLD, NEW = E.get('PIN_OLD'), E.get('PIN_NEW'); files = pairs(E.get('PIN_FILES')); revit = dict(pairs(E.get('PIN_REVIT')))
    nwc = {l: json.load(open(f)) for l, f in pairs(E.get('PIN_NWC_BOXES')) if os.path.exists(f)}
    if not OLD or not NEW or not files or not all(os.path.exists(x) for x in [OLD, NEW] + [f for _, f in files]):
        log('§W_RVT_PIN_MOVE verdict=INCONCLUSIVE reason=missing input (PIN_OLD, PIN_NEW, PIN_FILES) — nothing was judged'); return 2
    sha = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()[:12]
    log('§W_RVT_PIN_MOVE_INPUT old_reader=%s new_reader=%s files=%d revit_ifcs=%d' % (sha(OLD), sha(NEW), len(files), len(revit)))
    results = {}
    for lab, rvt in files:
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
    total_changed = 0; unjudged = 0
    for lab in done:
        o, n = results[lab]; A, B = norm(open(o['ifc'], 'rb').read()), norm(open(n['ifc'], 'rb').read()); ident = A == B; del A, B
        bo, bn = bodies(o['ifc']), bodies(n['ifc']); only = sorted(set(bo) ^ set(bn)); ch = sorted(k for k in bo if k in bn and bo[k] != bn[k])
        judged.append('PM2_' + lab)
        log('§W_RVT_PIN_MOVE_PM2 file=%s elements old=%d new=%d on_one_side_only=%d → %s' % (lab, len(bo), len(bn), len(only), 'PASS' if not only and bo else 'FAIL'))
        if only or not bo: fails.append('PM2_' + lab)
        cls = collections.Counter(k.split(':')[0] for k in ch); total_changed += len(ch); judged.append('PM3_' + lab)
        log('§W_RVT_PIN_MOVE_PM3 file=%s identical_but_for_write_stamps=%s bodies_compared=%d changed=%d by_class=%s' % (lab, ident, len(bo), len(ch), dict(cls)))
        if ident and ch: fails.append('PM3_' + lab + '_self_contradiction')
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
                        st = G.settings(); st.set('use-world-coords', True); g = G.create_shape(st, e).geometry
                        V = np.array(g.verts).reshape(-1, 3); M[side] = (float(np.abs(np.r_[V.min(0), V.max(0)] - np.array(nb['box'])).max()), len(g.faces) // 3, measure(p, tag)[1])
                    better = M['new'][0] <= 0.05 and abs(M['new'][1] - nb['tris']) <= abs(M['old'][1] - nb['tris'])
                    log('   §PM3_BODY file=%s class=%s judged_by=nwc box_gap_m old=%.3f new=%.3f triangles old=%d new=%d nwc=%d volume_m3 old=%.3f new=%.3f → %s' % (
                        lab, c, M['old'][0], M['new'][0], M['old'][1], M['new'][1], nb['tris'], M['old'][2], M['new'][2], 'BETTER' if better else 'WORSE'))
                    if not better: fails.append('PM3_' + lab + '_worse')
                except Exception as ex:
                    unjudged += 1; log('   §PM3_BODY file=%s class=%s UNJUDGED %s' % (lab, c, repr(ex)[:140]))
                continue
            if not r or not tag.isdigit():
                unjudged += 1; log('   §PM3_BODY file=%s class=%s UNJUDGED (no Revit IFC given for this file)' % (lab, c)); continue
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
    core = 'PM0' in judged and any(j.startswith('PM3_') for j in judged)
    v = 'FAIL ' + ','.join(fails) if fails else ('INCONCLUSIVE (nothing compared)' if not core else ('PASS (partial; ' + '; '.join(partial) + ')' if partial else 'PASS'))
    log('§W_RVT_PIN_MOVE verdict=%s files=%d changed_bodies=%d judged=%s' % (v, len(done), total_changed, ','.join(judged)))
    return 1 if fails else (0 if core else 2)


if __name__ == '__main__':
    sys.exit(main())
