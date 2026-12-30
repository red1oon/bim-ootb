#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# ⚠ DO NOT REMOVE — W-RVT-BEAM-SHAPE. SPEC: bim-ootb prompts/RVT_LANE.md §RVT-BEAM-SHAPE (claims BS0-BS7); the measurement behind it:
#   prompts/RVT_PARITY_BOARD.md STEP 10. Read the § log after EVERY run; exit 0 is not evidence.
# Implementing RVT_LANE.md §RVT-BEAM-SHAPE — Witness: W-RVT-BEAM-SHAPE
# ISSUE IT EXPOSES: the reader drew a beam whose type gives it no section as a plain rectangle along its line, also where Revit saved the
#   real shape in the file (a round bar: 1.27 times Revit's volume). Patch rvt-rs-0006 draws such a beam from its saved shape when that shape
#   decodes whole, has a face that is not a plane, and the body drawn is a plain rectangle. Does the patched reader put those beams right by
#   BOTH measures (distance on the part's own bar AND volume), touch nothing else, and leave a beam that was already right alone? A wrong
#   answer shows as a moved beam over its bar or with another volume, an element made worse, a body changed outside those beams, a control
#   model that changed, or a tab reader that was not rebuilt from the same patches.
#   BS0 the patches are in the pinned tree (each reverses cleanly on it, HEAD = the pin); the reader's own unit suite passed with them;
#       RED: the rule WITHOUT its rectangle test, on the control model, must read FAIL through this same judge (the judge can fail)
#   BS1 the main model: at least the stated number of beams moved to their saved shape; every moved beam within its own bar; its volume
#       agrees, or it is UNPROVEN (within its bar, open edges, so no volume: counted on its own line, never added to "right by both");
#       0 worse anywhere; 0 bodies changed outside the beams drawn along their line; 0 elements gone
#   BS2 the control (its beams have a section of their own and are already right): NO-OP by the judge AND the IFC text equal to the
#       unpatched reader's but for the two write stamps
#   BS3 held-out public models: the same judge, counted, never tuned
#   BS4 every other model given: the IFC text equal to the unpatched reader's but for the two write stamps
#   BS5 the cost, printed: triangles and corners added per judged model and the heap they mean at 0.17 GB per million corners (the measured
#       rate of docs/BrowserScaleBenchmark.md in bim-compiler); and the tab's limit: a file the tab opens, read at 1,000,000 values per saved
#       graph, has 0 budget refusals with the patch, as at the default, and the same IFC
#   BS6 the four pin witnesses run with the patched reader: their verdict lines are read (a FAIL there is a FAIL here; a missing one =
#       INCONCLUSIVE, named)
#   BS7 the tab's wasm: the recorded hash is the vendored file's and was built from exactly the patches in the repo.
#       BS7_TAB: the vendored wasm run in Node with the page's own two calls (as W-RVT-PIN-MOVE PM5 does) on a file that HOLDS such beams
#       writes the same IFC as the patched native reader, AND that IFC differs from the unpatched reader's in at least one body (else the
#       file does not reach the new code: VACUOUS = INCONCLUSIVE). The browser legs (the tab DRAWING them) are not run here = INCONCLUSIVE,
#       said, never PASS by silence
# THE JUDGE reads the rows of the hardened parity board (prompts/RVT_PARITY_BOARD.md STEP 9: one row per ElementId of ours against Revit's
#   own IFC of the same save; `shape_h` = the cell on the part's own bar, `volcell` = the volume cell, open edges counted). The board's
#   scripts and rows hold private ids and live outside the repo; this witness is given their directory and prints counts only.
#   NO-OP, VACUOUS and WRONG are all sayable: a model with no beam drawn along its line = INCONCLUSIVE; one where nothing moved and nothing
#   changed = NO-OP (wanted on the control only; on the main model it is a FAIL of BS1's minimum).
# Private inputs by ENV path, never committed; file names never reach the log (labels do); counts only.
# usage: BS_BOARD=<dir of the board's rows: MODEL_SUFFIX_h9.json, ours/MODEL_SUFFIX.mesh.pkl>
#        BS_MAIN="label=MODEL:BASE:NEW:MIN_MOVED"  BS_CONTROL="label=MODEL:BASE:NEW"  BS_HELD="label=MODEL:BASE:NEW;…"  BS_RED="label=MODEL:BASE:WIDE"
#        BS_SAME_CONTROL="label=/base.ifc|/new.ifc"  BS_SAME="label=/base.ifc|/new.ifc;…"  BS_UNIT_GREEN=/unit.log
#        BS_TAB="label=/default.diag.json|/limit.diag.json|/default.ifc|/limit.ifc;…"  BS_WITNESSES="pin=/w_pin.out;doors=…;flip=…;blocks=…"
#        [BS_WASM="label=/file.rvt|/patched_native.ifc|/unpatched_native.ifc;…"]  [BS_WORK=dir outside the repo]  python3 viewer/tests/witness_rvt_beam_shape.py
# This witness starts no native reader: every such .rvt run is its own capped command, made before it (an uncapped reader on a 1 GB file killed
# the terminal twice). BS7_TAB runs the wasm in Node, each run in its own capped scope; give it files the tab can open only.
import sys, os, re, json, pickle, hashlib, subprocess, collections

E = os.environ
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
WORK = E.get('BS_WORK') or os.path.expanduser('~/.cache/rvt_bridge/runs/beam_shape_witness')
os.makedirs(WORK, exist_ok=True)
LOG = open(os.path.join(WORK, 'witness_rvt_beam_shape.log'), 'w')
C = collections.Counter
BAR = 0.2178                                    # the board's own bar: the share of a part's thickness (STEP 9)
HEAP_GB_PER_M_CORNERS = 0.17
fails, partial, judged = [], [], []


def log(s):
    print(s, flush=True); LOG.write(s + '\n'); LOG.flush()


def pairs(v):
    return [tuple(x.split('=', 1)) for x in (v or '').split(';') if '=' in x]


def norm(b):                                  # the two stamps a reader writes at run time (the same rule as W-RVT-PIN-MOVE)
    b = re.sub(rb"(FILE_NAME\('[^']*',')[^']*'", rb"\1T'", b, count=1)
    return re.sub(rb"(=IFCOWNERHISTORY\([^;]*?,)\d+\);", rb"\1T);", b)


def same_text(a, b):
    return norm(open(a, 'rb').read()) == norm(open(b, 'rb').read())


vc = lambda q: q.get('volcell', '-').split(' (')[0]
both = lambda q: q is not None and q.get('shape_h') == 'real_within' and q.get('volcell') == 'agree'       # the SHAPE by both measures
unproven = lambda q: q.get('shape_h') == 'real_within' and vc(q) == 'no volume' and (q.get('h_open_o') or 0) > 0
mx = lambda q: max(q['A'], q['B'], q['Cr'], q['Co']) if 'A' in q else None
RANK = {'unjudged': 0, 'none/none': 0, 'real_within': 0, 'box_within': 1, 'real_hidden': 2, 'box_hidden': 3, 'real_off': 4, 'box_off': 5,
        'ours_only': 4, 'only_revit_element': 6, 'only_our_element': 6, 'revit_only': 6}
LINE = 'partition_beam_axis'                    # the reader's own name for "a beam drawn along its line"


def judge(board, model, a, b):
    """The beams drawn along their line in the BASE rows, before and after. Counts only. None = the rows are not there."""
    import numpy as np
    f = lambda x, e: os.path.join(board, e % (model, x))
    need = [f(a, '%s_%s_h9.json'), f(b, '%s_%s_h9.json'), f(a, 'ours/%s_%s.mesh.pkl'), f(b, 'ours/%s_%s.mesh.pkl')]
    if not all(os.path.exists(p) for p in need): return None
    A = json.load(open(need[0])); B = json.load(open(need[1])); MA = pickle.load(open(need[2], 'rb')); MB = pickle.load(open(need[3], 'rb'))
    G = [t for t, q in A.items() if q.get('src') == LINE and 'A' in q]; g = [t for t in G if t in B]; gs = set(G); allk = sorted(set(A) & set(B))
    moved = [t for t in g if B[t].get('src') != LINE]
    unp = [t for t in moved if unproven(B[t])]; bad = [t for t in moved if not both(B[t]) and not unproven(B[t])]
    left = [t for t in g if B[t].get('src') == LINE and not both(B[t])]
    body = lambda M, t: None if t not in M else [(np.round(p[2], 6).tobytes(), p[3].tobytes()) for p in sorted(M[t], key=lambda p: p[1])]
    out = [t for t in allk if t not in gs and body(MA, t) != body(MB, t)]
    cell = lambda q: (q.get('shape_h'), vc(q), q.get('class_same'), q.get('ocls'))
    cellch = [t for t in allk if t not in gs and cell(A[t]) != cell(B[t])]
    worse = [t for t in allk if RANK[B[t]['shape_h']] > RANK[A[t]['shape_h']] or (both(A[t]) and not both(B[t]))
             or (mx(A[t]) is not None and mx(B[t]) is not None and mx(B[t]) > mx(A[t]) + .001)]
    tri = lambda X, S: sum(X[t].get('to', 0) for t in S if t in X)
    corners = lambda M, S: sum(len(p[2]) for t in S if t in M for p in M[t])
    r = np.array([B[t]['h_vol_o'] / B[t]['h_vol_r'] for t in moved if B[t].get('h_vol_o') and B[t].get('h_vol_r')])
    d = np.array([mx(B[t]) / B[t]['h_th'] for t in moved if 'A' in B[t] and B[t].get('h_th')])
    rf = lambda X: sum(1 for q in X.values() if q['shape_h'] in ('real_within', 'none/none') and q.get('class_same'))
    R = dict(elements=(len(A), len(B)), gone=len(set(A) - set(B)), new_ids=len(set(B) - set(A)), line=len(G), line_not_right=sum(not both(A[t]) for t in G),
             moved=len(moved), moved_right=sum(both(B[t]) for t in moved), unproven=len(unp), bad=dict(C((B[t]['shape_h'], vc(B[t])) for t in bad)), nbad=len(bad),
             over_bar=sum(B[t].get('shape_h') != 'real_within' for t in moved), left=len(left), left_cells=dict(C((B[t]['shape_h'], vc(B[t])) for t in left)),
             out=len(out), cellch=len(cellch), worse=len(worse), worse_cells=dict(C((A[t]['cls'], A[t]['shape_h'], B[t]['shape_h']) for t in worse).most_common(4)),
             class_differs=sum(not B[t].get('class_same') for t in moved), open_after=sum((B[t].get('h_open_o') or 0) > 0 for t in moved),
             tri_beams=(tri(A, g), tri(B, g), sum(A[t].get('tr', 0) for t in g)), tri_model=(tri(A, allk), tri(B, allk)),
             corners_model=(corners(MA, allk), corners(MB, allk)),
             vol=tuple(np.percentile(r, [1, 50, 99])) if len(r) else None, dist=(tuple(np.percentile(d, [50, 99])) + (float(d.max()),)) if len(d) else None,
             right_own=(rf(A), rf(B)), right_both=(sum(both(q) for q in A.values()), sum(both(q) for q in B.values())))
    clean = not R['worse'] and not R['out'] and not R['gone']
    R['verdict'] = ('INCONCLUSIVE' if not G else 'NO-OP' if not moved and clean and not cellch else
                    ('PASS' if not unp else 'PASS (unproven=%d)' % len(unp)) if moved and not bad and clean else 'FAIL')
    return R


def show(tag, lab, R):
    log('§W_RVT_BEAM_SHAPE_%s file=%s beams_along_their_line=%d (not right by both measures before: %d) moved_to_saved_shape=%d right_by_both=%d unproven=%d over_bar_or_other_volume=%d %s ; '
        'left_on_the_line_not_right=%d %s' % (tag, lab, R['line'], R['line_not_right'], R['moved'], R['moved_right'], R['unproven'], R['nbad'], R['bad'] or '', R['left'], R['left_cells'] or ''))
    if R['vol']:
        log('   moved beams: volume ours / Revit p1=%.4f p50=%.4f p99=%.4f ; worst distance as a share of thickness p50=%.4f p99=%.4f max=%.4f (bar %.4f) ; with open edges=%d ; class differs from Revit\'s=%d (before and after: the patch changes no class)'
            % (R['vol'] + R['dist'] + (BAR, R['open_after'], R['class_differs'])))
    log('   outside those beams: bodies_changed=%d cells_changed=%d ; worse_anywhere=%d %s ; elements gone=%d new=%d ; model right on its own bar %d -> %d of %d, right by both measures %d -> %d → %s'
        % (R['out'], R['cellch'], R['worse'], R['worse_cells'] or '', R['gone'], R['new_ids'], R['right_own'][0], R['right_own'][1], R['elements'][1], R['right_both'][0], R['right_both'][1], R['verdict']))


def spec(v):
    lab, rest = v; p = rest.split(':'); return lab, p[0], p[1], p[2], (int(p[3]) if len(p) > 3 else None)


def main():
    board = E.get('BS_BOARD') or ''
    # BS0 — the patches in the pinned tree, the unit suite, the RED
    D = os.path.join(ROOT, 'tools/rvt-readers/src/rvt-rs-patched'); P = os.path.join(ROOT, 'tools/rvt-readers/patches')
    patches = sorted(f for f in os.listdir(P) if re.match(r'rvt-rs-\d+.*\.patch$', f))
    pin = (re.search(r'PIN=([0-9a-f]{40})', open(os.path.join(ROOT, 'tools/rvt-readers/patch_rvt_rs.sh')).read()) or [0, ''])[1]
    has6 = any(f.startswith('rvt-rs-0006-') for f in patches)
    if os.path.isdir(os.path.join(D, '.git')):
        git = lambda *a: subprocess.run(['git', '-C', D] + list(a), capture_output=True, text=True)
        head = git('rev-parse', 'HEAD').stdout.strip(); rev = [git('apply', '--reverse', '--check', os.path.join(P, f)).returncode == 0 for f in patches]
        touched = sorted(git('diff', '--name-only').stdout.split()); named = sorted({m for f in patches for m in re.findall(r'^\+\+\+ b/(\S+)', open(os.path.join(P, f)).read(), re.M)})
        ok0 = head == pin and all(rev) and touched == named and has6
        log('§W_RVT_BEAM_SHAPE_BS0 pinned_tree head=%s pin=%s patches=%d (%s) each_reverses_cleanly=%s files_changed_in_tree=%d = files_the_patches_name=%d → %s'
            % (head[:12], pin[:12], len(patches), ','.join(f[7:11] for f in patches), all(rev), len(touched), len(named), 'PASS' if ok0 else 'FAIL'))
        judged.append('BS0_tree')
        if not ok0: fails.append('BS0_tree')
    else:
        log('§W_RVT_BEAM_SHAPE_BS0 pinned_tree INCONCLUSIVE (tools/rvt-readers/src/rvt-rs-patched is not there: run tools/rvt-readers/patch_rvt_rs.sh)'); partial.append('BS0 tree not there')
    u = E.get('BS_UNIT_GREEN')
    if u and os.path.exists(u):
        t = open(u, errors='replace').read(); m = re.search(r'test result: (\w+)\. (\d+) passed; (\d+) failed', t)
        oku = bool(m) and m.group(1) == 'ok' and int(m.group(2)) > 0 and int(m.group(3)) == 0
        log('§W_RVT_BEAM_SHAPE_BS0 unit_suite "%s" → %s' % (m.group(0) if m else 'no result line', 'PASS' if oku else 'FAIL')); judged.append('BS0_unit')
        if not oku: fails.append('BS0_unit')
    else:
        log('§W_RVT_BEAM_SHAPE_BS0 unit_suite INCONCLUSIVE no BS_UNIT_GREEN'); partial.append('BS0 unit suite not given')
    red = [spec(v) for v in pairs(E.get('BS_RED'))]
    for lab, m, a, b, _ in red:
        R = judge(board, m, a, b)
        if R is None: log('§W_RVT_BEAM_SHAPE_BS0_RED file=%s INCONCLUSIVE rows not found' % lab); partial.append('BS0 RED rows'); continue
        okr = R['verdict'] == 'FAIL'
        log('§W_RVT_BEAM_SHAPE_BS0_RED file=%s the rule WITHOUT its rectangle test: moved=%d of them right_by_both=%d worse=%d → judge reads %s → %s'
            % (lab, R['moved'], R['moved_right'], R['worse'], R['verdict'], 'RED AS EXPECTED (the judge refuses the wide rule on the control)' if okr else 'NO RED (the judge cannot fail here: nothing below is evidence)'))
        judged.append('BS0_RED')
        if not okr: fails.append('BS0_RED')
    if not red: log('§W_RVT_BEAM_SHAPE_BS0_RED INCONCLUSIVE no BS_RED'); partial.append('BS0 RED not given')
    # BS1 main, BS2 control, BS3 held-out
    cost = []
    for tag, env, want in (('BS1', 'BS_MAIN', 'PASS'), ('BS2', 'BS_CONTROL', 'NO-OP'), ('BS3', 'BS_HELD', 'PASS')):
        got = [spec(v) for v in pairs(E.get(env))]
        if not got: log('§W_RVT_BEAM_SHAPE_%s INCONCLUSIVE no %s' % (tag, env)); partial.append(tag + ' not given'); continue
        for lab, m, a, b, least in got:
            R = judge(board, m, a, b)
            if R is None: log('§W_RVT_BEAM_SHAPE_%s file=%s INCONCLUSIVE rows not found' % (tag, lab)); partial.append(tag + '_' + lab + ' rows'); continue
            show(tag, lab, R); cost.append((lab, R)); v = R['verdict']
            if v == 'INCONCLUSIVE': partial.append('%s_%s no beam drawn along its line' % (tag, lab)); continue
            ok = v.startswith(want) and (least is None or R['moved'] >= least)
            if least is not None: log('   moved=%d against the stated minimum %d → %s' % (R['moved'], least, 'PASS' if R['moved'] >= least else 'FAIL'))
            if R['unproven']: partial.append('%s_%s unproven=%d (within the bar, open edges, no volume)' % (tag, lab, R['unproven']))
            judged.append(tag + '_' + lab)
            if not ok: fails.append(tag + '_' + lab)
    # BS2 / BS4 — the text of the IFC, but for its stamps
    for tag, env in (('BS2', 'BS_SAME_CONTROL'), ('BS4', 'BS_SAME')):
        got = pairs(E.get(env))
        if not got: log('§W_RVT_BEAM_SHAPE_%s_TEXT INCONCLUSIVE no %s' % (tag, env)); partial.append(tag + ' text not given'); continue
        for lab, v in got:
            a, b = v.split('|')
            if not (os.path.exists(a) and os.path.exists(b)): log('§W_RVT_BEAM_SHAPE_%s_TEXT file=%s INCONCLUSIVE an output is missing' % (tag, lab)); partial.append(tag + '_' + lab + ' text'); continue
            eq = same_text(a, b); raw = open(a, 'rb').read() == open(b, 'rb').read()
            log('§W_RVT_BEAM_SHAPE_%s_TEXT file=%s bytes base=%d new=%d equal_but_for_the_two_write_stamps=%s (byte for byte: %s) → %s' % (tag, lab, os.path.getsize(a), os.path.getsize(b), eq, raw, 'PASS' if eq else 'FAIL'))
            judged.append('%s_TEXT_%s' % (tag, lab))
            if not eq: fails.append('%s_TEXT_%s' % (tag, lab))
    # BS5 — the cost, and the tab's limit
    for lab, R in cost:
        t0, t1 = R['tri_model']; c0, c1 = R['corners_model']
        log('§W_RVT_BEAM_SHAPE_BS5 file=%s triangles model %d -> %d (+%d) ; on those beams %d -> %d (Revit\'s own %d) ; corners as written %d -> %d (+%d) ; heap_at_0.17_GB_per_million_corners %.3f -> %.3f GB (+%.3f)'
            % (lab, t0, t1, t1 - t0, R['tri_beams'][0], R['tri_beams'][1], R['tri_beams'][2], c0, c1, c1 - c0, c0 * HEAP_GB_PER_M_CORNERS / 1e6, c1 * HEAP_GB_PER_M_CORNERS / 1e6, (c1 - c0) * HEAP_GB_PER_M_CORNERS / 1e6))
    BUDGET = 'native field value budget exceeded'
    refused = lambda p: sum(v for k, v in dict((json.load(open(p)).get('exported') or {}).get('saved_mesh_refusals') or {}).items() if BUDGET in k)
    tab = pairs(E.get('BS_TAB'))
    if not tab: log('§W_RVT_BEAM_SHAPE_BS5_TAB INCONCLUSIVE no BS_TAB'); partial.append('BS5 tab limit not given')
    for lab, v in tab:
        p = v.split('|')
        if len(p) != 4 or not all(os.path.exists(x) for x in p): log('§W_RVT_BEAM_SHAPE_BS5_TAB file=%s INCONCLUSIVE an output is missing' % lab); partial.append('BS5_TAB_' + lab); continue
        d, l, eq = refused(p[0]), refused(p[1]), same_text(p[2], p[3]); ok = d == 0 and l == 0 and eq
        log('§W_RVT_BEAM_SHAPE_BS5_TAB file=%s limit_refusals default=%d at_1000000=%d ifc_equal_but_for_stamps=%s → %s' % (lab, d, l, eq, 'PASS' if ok else 'FAIL'))
        judged.append('BS5_TAB_' + lab)
        if not ok: fails.append('BS5_TAB_' + lab)
    # BS6 — the four pin witnesses, run with the patched reader
    names = {'pin': '§W_RVT_PIN_MOVE verdict=', 'doors': '§W_RVT_DOOR_HOLES verdict=', 'flip': '§W_RVT_FLIP_DOORS verdict=', 'blocks': '§W_RVT_BLOCKS verdict='}
    given = dict(pairs(E.get('BS_WITNESSES')))
    for k, key in names.items():
        p = given.get(k)
        line = next((ln for ln in (open(p, errors='replace').read().splitlines() if p and os.path.exists(p) else []) if ln.startswith(key)), None)
        if line is None: log('§W_RVT_BEAM_SHAPE_BS6 %s INCONCLUSIVE no verdict line given' % k); partial.append('BS6_%s not run' % k); continue
        v = line[len(key):]; ok = v.startswith('PASS')
        log('§W_RVT_BEAM_SHAPE_BS6 %s verdict=%s → %s' % (k, v[:150], 'PASS' if ok else 'FAIL')); judged.append('BS6_' + k)
        if not ok: fails.append('BS6_' + k)
        elif v.startswith('PASS (partial'): partial.append('BS6_%s partial' % k)
    # BS7 — the tab's wasm is the one built from the patches in the repo
    sha = lambda b: hashlib.sha256(b).hexdigest()
    rec = open(os.path.join(P, 'rvt_bg.wasm.sha256')).read().split(); wasm = sha(open(os.path.join(ROOT, 'viewer/lib/rvt-0.29.0/rvt_bg.wasm'), 'rb').read())
    pset = sha(b''.join(open(os.path.join(P, f), 'rb').read() for f in patches))[:16]; recp = next((x[8:] for x in rec if x.startswith('patches=')), '')
    ok7 = rec[0] == wasm and recp == pset and has6
    log('§W_RVT_BEAM_SHAPE_BS7 vendored_wasm=%s recorded=%s patch_set now=%s recorded=%s patch_0006_in_set=%s → %s' % (wasm[:12], rec[0][:12], pset, recp, has6, 'PASS' if ok7 else 'FAIL (the tab reads with another reader than the patches in the repo: rebuild with tools/rvt-readers/build_wasm.sh)'))
    judged.append('BS7')
    if not ok7: fails.append('BS7')
    tabs = pairs(E.get('BS_WASM'))
    if not tabs: log('§W_RVT_BEAM_SHAPE_BS7_TAB INCONCLUSIVE no BS_WASM (the tab\'s reader was not run on a file that holds such beams)'); partial.append('BS7 tab reader not run on such a file')
    if tabs:
        import importlib.util
        E['PIN_WORK'] = WORK                                   # the body digests are W-RVT-PIN-MOVE's own (one implementation)
        sp = importlib.util.spec_from_file_location('pin_move', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'witness_rvt_pin_move.py')); PM = importlib.util.module_from_spec(sp); sp.loader.exec_module(PM)
        open(os.path.join(WORK, 'rvt_glue.mjs'), 'wb').write(open(os.path.join(ROOT, 'viewer/lib/rvt-0.29.0/rvt.js'), 'rb').read()); mjs = os.path.join(WORK, 'bs7.mjs')
        open(mjs, 'w').write("import fs from 'node:fs'; import * as m from './rvt_glue.mjs';\n"
                             "m.initSync({ module: fs.readFileSync(process.argv[2]) });\n"
                             "const r = m.openRvtBytesWithDiagnosticsModeAndOpenLimits(new Uint8Array(fs.readFileSync(process.argv[3])), 'scaffold', null, null);\n"
                             "fs.writeFileSync(process.argv[4], m.modelToIfcStep(r.model));\n")
        for lab, v in tabs:
            q = v.split('|'); out = os.path.join(WORK, 'bs7_%s_tab.ifc' % lab)
            if len(q) != 3 or not all(os.path.exists(x) for x in q): log('§W_RVT_BEAM_SHAPE_BS7_TAB file=%s INCONCLUSIVE an input is missing' % lab); partial.append('BS7_TAB_' + lab); continue
            if os.path.exists(out): os.remove(out)
            r = subprocess.run(['systemd-run', '--user', '--scope', '--quiet', '-p', 'MemoryMax=14G', '-p', 'MemorySwapMax=0', '--', '/usr/bin/time', '-v', 'node', mjs, os.path.join(ROOT, 'viewer/lib/rvt-0.29.0/rvt_bg.wasm'), q[0], out], cwd=WORK, capture_output=True, text=True)
            if not os.path.exists(out): log('§W_RVT_BEAM_SHAPE_BS7_TAB file=%s INCONCLUSIVE the tab reader wrote no IFC: %s' % (lab, (r.stderr or r.stdout)[-160:].replace('\n', ' '))); partial.append('BS7_TAB_' + lab); continue
            bt, bn, bo = PM.bodies(out), PM.bodies(q[1]), PM.bodies(q[2]); diff = [k for k in set(bt) | set(bn) if bt.get(k) != bn.get(k)]; new = [k for k in set(bt) | set(bo) if bt.get(k) != bo.get(k)]
            eq = same_text(out, q[1]); rss = (re.search(r'Maximum resident set size \(kbytes\): (\d+)', r.stderr) or [0, '0'])[1]
            v7 = 'INCONCLUSIVE (VACUOUS: no body differs from the unpatched reader\'s, the file does not reach the new code)' if not new else ('PASS' if not diff and bt else 'FAIL')
            log('§W_RVT_BEAM_SHAPE_BS7_TAB file=%s tab_reader(wasm, Node) products=%d bodies_differing_from_the_patched_native=%d whole_text_equal_but_for_stamps=%s bodies_differing_from_the_UNPATCHED_native=%d node_peak_mb=%d → %s'
                % (lab, len(bt), len(diff), eq, len(new), int(rss) // 1024, v7))
            if not new: partial.append('BS7_TAB_%s vacuous' % lab)
            else:
                judged.append('BS7_TAB_' + lab)
                if diff or not bt: fails.append('BS7_TAB_' + lab)
    log('§W_RVT_BEAM_SHAPE_BS7_BROWSER INCONCLUSIVE (no browser leg is run by this witness: the tab drawing the new bodies is not shown here)'); partial.append('BS7 browser legs not run')
    core = any(j.startswith('BS1_') for j in judged) and 'BS0_RED' in judged
    v = 'FAIL ' + ','.join(fails) if fails else ('INCONCLUSIVE (the main model was not judged, or no RED)' if not core else ('PASS (partial; ' + '; '.join(partial) + ')' if partial else 'PASS'))
    log('§W_RVT_BEAM_SHAPE verdict=%s judged=%s' % (v, ','.join(judged)))
    return 1 if fails else (0 if core else 2)


if __name__ == '__main__':
    sys.exit(main())
