#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# ⚠ DO NOT REMOVE — W-RVT-HERMITE-SHAPES. SPEC: bim-ootb prompts/RVT_LANE.md §RVT-HERMITE-ON-PIN (claims HS0-HS6); the board it reads:
#   prompts/RVT_PARITY_BOARD.md STEP 9 (the hardened rows) and STEP 11 (Revit's own quantity figures). Read the § log after EVERY run; exit 0 is not evidence.
# Implementing RVT_LANE.md §RVT-HERMITE-ON-PIN — Witness: W-RVT-HERMITE-SHAPES
# ISSUE IT EXPOSES: an element whose saved shape has a Hermite surface stays a stand-in block. Patch rvt-rs-0005 lets the reader draw such a
#   shape. Is every body it newly draws Revit's shape of that element by TWO measures (distance on the part's own bar, and volume: the mesh's,
#   or Revit's own figure where the quantity set has a usable one), is nothing else made worse, and what does it cost? A wrong answer shows
#   as a newly drawn body over its bar or with another volume, an element made worse, an element gone, or a runaway mesh.
#   HS0 the patches are in the pinned tree (each reverses cleanly on it, HEAD = the pin); the reader's unit suite passed with them;
#       RED: the same judge run BACKWARDS on the main models (the patched rows as the base) must read FAIL (it can see a body lost to a block)
#   HS1 the main models, HS2 the held-out public models (never tuned): every element that was a block (or had no body) before and has a
#       drawn body after is exactly one of
#         right_by_both  within its own bar AND the mesh volume agrees
#         by_figure      within its own bar, the mesh volume does not agree, Revit's own figure says agree / near (counted on its own line)
#         near           within its own bar, the volume within 2.5 % and not within 1 % (the board's middle cell): named, not a FAIL
#         unproven       within its own bar, open edges, so no volume (the owner's rule: counted, never "right"); its SURFACE AREA is printed
#                        beside, against Revit's mesh and against Revit's own area figure where the set has a usable one (area-backed)
#         no_2nd_measure within its own bar, ours closed, Revit's body gives no volume and there is no figure: named, not "right"
#         not_right      over its own bar, or a volume that differs -> FAIL for that model
#       outside those elements: a body that changed is judged before against after; worse anywhere = FAIL; an element gone = FAIL.
#       A model where nothing leaves a block and no body changes = NO-OP (then HS2_TEXT: its IFC text equals the unpatched reader's but for
#       the stamps, or differs only in property values: the refusal REASON written on a block changes when its Hermite reason goes and
#       another stays; counted). A model with no block at all = INCONCLUSIVE.
#   HS1N the narrowing (HS_FIRST="label=MODEL:FIRSTCUT:FINAL[:LOST];…"): against the first cut's rows, what the final cut sends back to a block
#       or to no body: railings (wanted), others that were within their bar (LOST: must equal the count the spec stated before the run, 0 if none), and no other body may differ
#   HS3 the school (no Revit export): W-RVT-PIN-MOVE's own lines for it are read: one verdict per changed body against the Autodesk-written
#       .nwc boxes (that witness reads our body from the file's own point list). Every changed body must have a verdict, none WORSE.
#       (The first version of this claim summed a "worse=" field those lines do not carry and read PASS beside four WORSE bodies: fixed.)
#   HS4 the cost, printed: triangles and corners added per model, the heap they mean at 0.17 GB per million corners, ours against Revit's
#       own triangle count on the newly drawn bodies, the largest newly drawn mesh against the patch's cap
#   HS5 the pin witnesses run with the patched reader: their verdict lines are read (a FAIL there is a FAIL here; missing = INCONCLUSIVE).
#       HS5_BEAM (HS_BEAM="label=MODEL:BASE:NEW:MIN"): patch 0006's beams still move to their saved shape and are right, counted by
#       W-RVT-BEAM-SHAPE's own judge on the rows of the reader that carries all three patches
#   HS6 the tab's wasm: the recorded hash is the vendored file's and was built from exactly the patches in the repo (0005 among them)
# The board's scripts and rows hold private ids and live outside the repo; this witness is given their directory and prints counts only.
# usage: HS_BOARD=<dir: MODEL_SUFFIX_h9.json, MODEL_SUFFIX_q11.cells.json, ours/MODEL_SUFFIX.mesh.pkl>
#        HS_MAIN="label=MODEL:BASE:NEW;…"  HS_HELD="label=MODEL:BASE:NEW;…"  HS_SAME="label=/base.ifc|/new.ifc;…"  HS_UNIT_GREEN=/unit.log
#        HS_WITNESSES="pin=/w_pin.out;doors=…;flip=…;blocks=…"  HS_BEAM="label=MODEL:BASE:NEW:MIN"  [HS_FIRST=…]  [HS_WORK=dir outside the repo]
#        python3 viewer/tests/witness_rvt_hermite_shapes.py
# This witness starts no reader: every .rvt run is its own capped command, made before it.
import sys, os, re, json, pickle, hashlib, subprocess, collections

E = os.environ
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
WORK = E.get('HS_WORK') or os.path.expanduser('~/.cache/rvt_bridge/runs/hermite_pin')
os.makedirs(WORK, exist_ok=True)
# The same judge serves another patch that turns blocks into bodies (W-RVT-SPLINE-PROFILE, patch 0007): HS_TAG names the § lines, HS_PATCH the patch asked for.
TAG = E.get('HS_TAG') or 'HERMITE'; NEEDP = E.get('HS_PATCH') or '0005'
LOG = open(os.path.join(WORK, 'witness_rvt_hermite_shapes.log' if TAG == 'HERMITE' else 'witness_rvt_%s.log' % TAG.lower()), 'w')
C = collections.Counter
HEAP_GB_PER_M_CORNERS = 0.17
CAP = 1_000_000                                 # the patch's one constant (HERMITE_UNREPAIRED_TRIANGLES_MAX)
fails, partial, judged = [], [], []


def log(s):
    s = s.replace('§W_RVT_HERMITE', '§W_RVT_' + TAG).replace('patch_0005_in_set', 'patch_%s_in_set' % NEEDP)
    print(s, flush=True); LOG.write(s + '\n'); LOG.flush()


def pairs(v):
    return [tuple(x.split('=', 1)) for x in (v or '').split(';') if '=' in x]


def norm(b):                                  # the two stamps a reader writes at run time (the same rule as W-RVT-PIN-MOVE)
    b = re.sub(rb"(FILE_NAME\('[^']*',')[^']*'", rb"\1T'", b, count=1)
    return re.sub(rb"(=IFCOWNERHISTORY\([^;]*?,)\d+\);", rb"\1T);", b)


vc = lambda q: q.get('volcell', '-').split(' (')[0]
NOBODY = ('revit_only', 'only_revit_element')
block = lambda q: q['shape_h'].startswith('box') or q['shape_h'] in NOBODY
within = lambda q: q.get('shape_h') == 'real_within'
both = lambda q: within(q) and q.get('volcell') == 'agree'
mx = lambda q: max(q['A'], q['B'], q['Cr'], q['Co']) if 'A' in q else None
RANK = {'unjudged': 0, 'none/none': 0, 'real_within': 0, 'box_within': 1, 'real_hidden': 2, 'box_hidden': 3, 'real_off': 4, 'box_off': 5,
        'ours_only': 4, 'only_revit_element': 6, 'only_our_element': 6, 'revit_only': 6}
cause = lambda q: 'Hermite' if 'Hermite' in (q.get('refusal') or '') else 'spline profile' if 'GNurb' in (q.get('refusal') or '') else 'other refusal' if q.get('refusal') else 'no refusal'


def kind(q, f):
    """One newly drawn body: its cell by the two measures. f = the figure cells of that element (STEP 11) or {}."""
    if not within(q): return 'not_right'
    v = vc(q); fc = f.get('q_cell')
    if v == 'agree': return 'right_by_both'
    if fc in ('agree', 'near'): return 'by_figure'
    if v == 'no volume' and (q.get('h_open_o') or 0) > 0: return 'unproven'
    if v == 'near' and fc is None: return 'near'
    if v in ('no volume', '-') and fc is None: return 'no_2nd_measure'
    return 'not_right'


def judge(board, model, a, b):
    """Every element that leaves a block between rows a and rows b, and every body that changed outside them. Counts only."""
    import numpy as np
    f = lambda x, e: os.path.join(board, e % (model, x))
    need = [f(a, '%s_%s_h9.json'), f(b, '%s_%s_h9.json'), f(a, 'ours/%s_%s.mesh.pkl'), f(b, 'ours/%s_%s.mesh.pkl')]
    if not all(os.path.exists(p) for p in need): return None
    A = json.load(open(need[0])); B = json.load(open(need[1])); MA = pickle.load(open(need[2], 'rb')); MB = pickle.load(open(need[3], 'rb'))
    qp = f(b, '%s_%s_q11.cells.json'); Q = json.load(open(qp)) if os.path.exists(qp) else None
    allk = sorted(set(A) & set(B)); blocks = [t for t in allk if block(A[t])]
    pop = [t for t in blocks if not block(B[t])]; ps = set(pop)
    K = {t: kind(B[t], (Q or {}).get(t) or {}) for t in pop}
    body = lambda M, t: None if t not in M else [(np.round(p[2], 6).tobytes(), p[3].tobytes()) for p in sorted(M[t], key=lambda p: p[1])]
    out = [t for t in allk if t not in ps and body(MA, t) != body(MB, t)]
    isworse = lambda t: (RANK[B[t]['shape_h']] > RANK[A[t]['shape_h']] or (both(A[t]) and not both(B[t]) and kind(B[t], (Q or {}).get(t) or {}) != 'by_figure')
                         or (mx(A[t]) is not None and mx(B[t]) is not None and mx(B[t]) > mx(A[t]) + .001))
    worse = [t for t in allk if isworse(t)]
    better_out = [t for t in out if not isworse(t) and (RANK[B[t]['shape_h']] < RANK[A[t]['shape_h']] or (mx(A[t]) is not None and mx(B[t]) is not None and mx(B[t]) < mx(A[t]) - .001))]
    tri = lambda X, S, k='to': sum(X[t].get(k, 0) or 0 for t in S if t in X)
    corners = lambda M, S: sum(len(p[2]) for t in S if t in M for p in M[t])
    bad = [t for t in pop if K[t] == 'not_right']
    r = np.array([B[t]['h_vol_o'] / B[t]['h_vol_r'] for t in pop if B[t].get('h_vol_o') and B[t].get('h_vol_r')])
    d = np.array([mx(B[t]) / B[t]['h_th'] for t in pop if 'A' in B[t] and B[t].get('h_th')])
    rf = lambda X: sum(1 for q in X.values() if q['shape_h'] in ('real_within', 'none/none') and q.get('class_same'))
    unp = [t for t in pop if K[t] == 'unproven']       # a surface area is defined for a mesh with open seams: ours against Revit's mesh, and against Revit's own area figure
    am = np.array([B[t]['ao'] / B[t]['ar'] for t in unp if B[t].get('ao') and B[t].get('ar')])
    af = np.array([B[t]['ao'] / Q[t]['q_area'] for t in unp if Q and (Q.get(t) or {}).get('q_area') and B[t].get('ao')])
    R = dict(area_mesh=(len(am), int((abs(am - 1) <= .01).sum()), float(am.min()), float(am.max())) if len(am) else None,
             area_fig=(len(af), int((abs(af - 1) <= .01).sum()), float(af.min()), float(af.max())) if len(af) else None,
             elements=(len(A), len(B)), gone=len(set(A) - set(B)), new_ids=len(set(B) - set(A)), figure=Q is not None,
             blocks=len(blocks), blocks_by=dict(C(cause(A[t]) for t in blocks)), blocks_after=sum(block(q) for q in B.values()),
             moved=len(pop), moved_by=dict(C(cause(A[t]) for t in pop)), kinds=dict(C(K.values())), by_class=dict(C((B[t].get('cls'), K[t]) for t in pop).most_common(12)),
             bad_cells=dict(C((B[t].get('cls'), B[t]['shape_h'], vc(B[t]), ((Q or {}).get(t) or {}).get('q_cell')) for t in bad).most_common(8)),
             area_backed=sum(1 for t in pop if K[t] == 'unproven' and ((Q or {}).get(t) or {}).get('q_area_cell') == 'agree'),
             out=len(out), out_better=len(better_out), worse=len(worse), worse_cells=dict(C((A[t].get('cls'), A[t]['shape_h'], B[t]['shape_h']) for t in worse).most_common(5)),
             tri_new=(tri(B, pop), tri(B, pop, 'tr'), max([B[t].get('to', 0) or 0 for t in pop] or [0])), tri_model=(tri(A, allk), tri(B, allk)),
             corners_model=(corners(MA, allk), corners(MB, allk)),
             vol=tuple(np.percentile(r, [1, 50, 99])) if len(r) else None, dist=(tuple(np.percentile(d, [50, 99])) + (float(d.max()),)) if len(d) else None,
             right_own=(rf(A), rf(B)), right_both=(sum(both(q) for q in A.values()), sum(both(q) for q in B.values())))
    clean = not worse and not R['gone']
    soft = sum(R['kinds'].get(k, 0) for k in ('unproven', 'near', 'no_2nd_measure'))
    R['soft'] = soft
    R['verdict'] = ('INCONCLUSIVE' if not blocks else 'NO-OP' if not pop and not out and clean else
                    'FAIL' if bad or not clean else ('PASS' if not soft else 'PASS (not proven=%d)' % soft))
    return R


def show(tag, lab, R):
    k = R['kinds']
    log('§W_RVT_HERMITE_%s file=%s blocks_before=%d %s leave_the_block=%d %s ; right_by_both=%d by_figure=%d near=%d unproven=%d (area-backed %d) no_2nd_measure=%d NOT_RIGHT=%d %s ; figure_cells=%s'
        % (tag, lab, R['blocks'], R['blocks_by'], R['moved'], R['moved_by'] or '', k.get('right_by_both', 0), k.get('by_figure', 0), k.get('near', 0), k.get('unproven', 0), R['area_backed'],
           k.get('no_2nd_measure', 0), k.get('not_right', 0), R['bad_cells'] or '', 'read' if R['figure'] else 'NOT GIVEN'))
    if R['moved']: log('   newly drawn by class: %s' % R['by_class'])
    if R['vol']:
        log('   newly drawn with a mesh volume on both sides: ours / Revit p1=%.4f p50=%.4f p99=%.4f ; worst distance as a share of thickness p50=%.4f p99=%.4f max=%.4f' % (R['vol'] + (R['dist'] or (0, 0, 0))))
    for nm, x in (('Revit\'s mesh area', R['area_mesh']), ('Revit\'s own area figure', R['area_fig'])):
        if x: log('   unproven bodies by surface area (defined for an open mesh), ours / %s: n=%d within 1 %%=%d min=%.4f max=%.4f' % ((nm,) + x))
    log('   outside them: bodies_changed=%d (nearer %d) ; worse_anywhere=%d %s ; elements gone=%d new=%d ; blocks left=%d ; model right on its own bar %d -> %d of %d, by both measures %d -> %d → %s'
        % (R['out'], R['out_better'], R['worse'], R['worse_cells'] or '', R['gone'], R['new_ids'], R['blocks_after'], R['right_own'][0], R['right_own'][1], R['elements'][1], R['right_both'][0], R['right_both'][1], R['verdict']))


def main():
    board = E.get('HS_BOARD') or ''
    D = os.path.join(ROOT, 'tools/rvt-readers/src/rvt-rs-patched'); P = os.path.join(ROOT, 'tools/rvt-readers/patches')
    patches = sorted(f for f in os.listdir(P) if re.match(r'rvt-rs-\d+.*\.patch$', f))
    pin = (re.search(r'PIN=([0-9a-f]{40})', open(os.path.join(ROOT, 'tools/rvt-readers/patch_rvt_rs.sh')).read()) or [0, ''])[1]
    has5 = any(f.startswith('rvt-rs-%s-' % NEEDP) for f in patches)
    if os.path.isdir(os.path.join(D, '.git')):
        git = lambda *a: subprocess.run(['git', '-C', D] + list(a), capture_output=True, text=True)
        head = git('rev-parse', 'HEAD').stdout.strip(); rev = [git('apply', '--reverse', '--check', os.path.join(P, f)).returncode == 0 for f in patches]
        touched = sorted(git('diff', '--name-only').stdout.split()); named = sorted({m for f in patches for m in re.findall(r'^\+\+\+ b/(\S+)', open(os.path.join(P, f)).read(), re.M)})
        # a patch stacked on another (0008 on 0005 and 0007) does not reverse alone: the exact test is that the patches, applied IN ORDER onto the pin
        # in a scratch index, give this very tree (index against working tree: no difference)
        import tempfile
        tmp = tempfile.NamedTemporaryFile(delete=False); tmp.close(); os.unlink(tmp.name); ienv = dict(os.environ, GIT_INDEX_FILE=tmp.name)
        gi = lambda *a: subprocess.run(['git', '-C', D] + list(a), capture_output=True, text=True, env=ienv).returncode
        inorder = gi('read-tree', 'HEAD') == 0 and all(gi('apply', '--cached', os.path.join(P, f)) == 0 for f in patches) and gi('diff', '--quiet') == 0
        if os.path.exists(tmp.name): os.unlink(tmp.name)
        ok0 = head == pin and (all(rev) or inorder) and inorder and touched == named and has5
        log('§W_RVT_HERMITE_HS0 pinned_tree head=%s pin=%s patches=%d (%s) each_reverses_cleanly=%s applied_in_order_onto_the_pin_they_give_this_tree=%s files_changed_in_tree=%d = files_the_patches_name=%d patch_0005_in_set=%s → %s'
            % (head[:12], pin[:12], len(patches), ','.join(f[7:11] for f in patches), all(rev), inorder, len(touched), len(named), has5, 'PASS' if ok0 else 'FAIL'))
        judged.append('HS0_tree')
        if not ok0: fails.append('HS0_tree')
    else:
        log('§W_RVT_HERMITE_HS0 pinned_tree INCONCLUSIVE (tools/rvt-readers/src/rvt-rs-patched is not there: run tools/rvt-readers/patch_rvt_rs.sh)'); partial.append('HS0 tree not there')
    u = E.get('HS_UNIT_GREEN')
    if u and os.path.exists(u):
        t = open(u, errors='replace').read(); m = re.search(r'test result: (\w+)\. (\d+) passed; (\d+) failed', t)
        oku = bool(m) and m.group(1) == 'ok' and int(m.group(2)) > 0 and int(m.group(3)) == 0
        log('§W_RVT_HERMITE_HS0 unit_suite "%s" → %s' % (m.group(0) if m else 'no result line', 'PASS' if oku else 'FAIL')); judged.append('HS0_unit')
        if not oku: fails.append('HS0_unit')
    else:
        log('§W_RVT_HERMITE_HS0 unit_suite INCONCLUSIVE no HS_UNIT_GREEN'); partial.append('HS0 unit suite not given')
    cost = []; anymoved = False; red = False
    for tag, env in (('HS1', 'HS_MAIN'), ('HS2', 'HS_HELD')):
        got = [(lab,) + tuple(v.split(':')) for lab, v in pairs(E.get(env))]
        if not got: log('§W_RVT_HERMITE_%s INCONCLUSIVE no %s' % (tag, env)); partial.append(tag + ' not given'); continue
        for lab, m, a, b in got:
            R = judge(board, m, a, b)
            if R is None: log('§W_RVT_HERMITE_%s file=%s INCONCLUSIVE rows not found' % (tag, lab)); partial.append(tag + '_' + lab + ' rows'); continue
            show(tag, lab, R); cost.append((lab, R)); v = R['verdict']
            if not R['figure']: partial.append('%s_%s no figure cells' % (tag, lab))
            if v == 'INCONCLUSIVE': partial.append('%s_%s no block in the model' % (tag, lab)); continue
            judged.append(tag + '_' + lab)
            if v == 'FAIL': fails.append(tag + '_' + lab)
            if R['soft']: partial.append('%s_%s not proven=%d' % (tag, lab, R['soft']))
            if R['moved']:
                anymoved = True
                if tag == 'HS1':                                # RED: the judge backwards on a model where something moved
                    X = judge(board, m, b, a); okr = X['verdict'] == 'FAIL' and X['worse'] >= R['moved']; red = red or okr
                    log('§W_RVT_HERMITE_HS0_RED file=%s the judge run backwards: worse=%d (moved forwards: %d) → judge reads %s → %s'
                        % (lab, X['worse'], R['moved'], X['verdict'], 'RED AS EXPECTED' if okr else 'NO RED (the judge cannot see a body lost to a block: nothing here is evidence)'))
                    if not okr: fails.append('HS0_RED_' + lab)
    if red: judged.append('HS0_RED')
    # HS1N — the narrowing: the final cut against the first cut (every rule that sends a shape back to a block states its cost)
    for lab, v in pairs(E.get('HS_FIRST')):
        import numpy as np
        m, x, y = v.split(':')[:3]; stated = int((v.split(':') + ['0'])[3]); f = lambda sfx, e: os.path.join(board, e % (m, sfx))     # a 4th field = the LOST count the spec stated before the run
        need = [f(x, '%s_%s_h9.json'), f(y, '%s_%s_h9.json'), f(x, 'ours/%s_%s.mesh.pkl'), f(y, 'ours/%s_%s.mesh.pkl')]
        if not all(os.path.exists(q) for q in need): log('§W_RVT_HERMITE_HS1N file=%s INCONCLUSIVE rows not found' % lab); partial.append('HS1N_' + lab + ' rows'); continue
        X = json.load(open(need[0])); Y = json.load(open(need[1])); MX = pickle.load(open(need[2], 'rb')); MY = pickle.load(open(need[3], 'rb'))
        back = [t for t in X if t in Y and not block(X[t]) and block(Y[t])]; bs = set(back)
        rail = [t for t in back if X[t].get('cls') == 'IfcRailing']; lost = [t for t in back if t not in rail and within(X[t])]
        body = lambda M, t: None if t not in M else [(np.round(q[2], 6).tobytes(), q[3].tobytes()) for q in sorted(M[t], key=lambda q: q[1])]
        other = [t for t in set(X) & set(Y) if t not in bs and body(MX, t) != body(MY, t)]
        ok = not other and len(lost) == stated and set(X) == set(Y)
        log('§W_RVT_HERMITE_HS1N file=%s first cut -> final cut: back to a block or to no body=%d (railings %d ; others that were within their bar = LOST %d %s, the spec stated %d ; others that were not right %d) ; any other body differing=%d ; same elements=%s → %s'
            % (lab, len(back), len(rail), len(lost), dict(C(X[t].get('cls') for t in lost)) or '', stated, len(back) - len(rail) - len(lost), len(other), set(X) == set(Y), 'PASS' if ok else 'FAIL'))
        judged.append('HS1N_' + lab)
        if not ok: fails.append('HS1N_' + lab)
    for lab, v in pairs(E.get('HS_SAME')):
        a, b = v.split('|')
        if not (os.path.exists(a) and os.path.exists(b)): log('§W_RVT_HERMITE_HS2_TEXT file=%s INCONCLUSIVE an output is missing' % lab); partial.append('HS2_TEXT_' + lab); continue
        ta, tb = norm(open(a, 'rb').read()), norm(open(b, 'rb').read()); eq = ta == tb; why = ''
        if not eq:                                # a block whose refusal REASON changed is the same body with another property value: only such lines may differ
            la, lb = ta.split(b'\n'), tb.split(b'\n'); d = [x for x, y in zip(la, lb) if x != y]
            kinds = C((re.match(rb'#\d+=([A-Z0-9]+)\(', x) or [0, b'?'])[1].decode() for x in d)
            eq = len(la) == len(lb) and set(kinds) == {'IFCPROPERTYSINGLEVALUE'}; why = ' (lines differing=%d %s: %s)' % (len(d), dict(kinds), 'a refusal reason on a block, no body' if eq else 'more than a reason differs')
        log('§W_RVT_HERMITE_HS2_TEXT file=%s bytes base=%d new=%d equal_but_for_the_two_write_stamps=%s%s → %s' % (lab, os.path.getsize(a), os.path.getsize(b), ta == tb, why, 'PASS' if eq else 'FAIL'))
        judged.append('HS2_TEXT_' + lab)
        if not eq: fails.append('HS2_TEXT_' + lab)
    # HS3 — the school
    given = dict(pairs(E.get('HS_WITNESSES')))
    pin_lines = open(given['pin'], errors='replace').read().splitlines() if given.get('pin') and os.path.exists(given['pin']) else []
    sch = [ln for ln in pin_lines if 'file=school' in ln and ('_PM2 ' in ln or '_PM3 ' in ln or '_PM4 ' in ln)]
    if sch:
        for ln in sch: log('§W_RVT_HERMITE_HS3 (read from W-RVT-PIN-MOVE) ' + ln[:330])
        bodies = [ln for ln in pin_lines if '§PM3_BODY file=school ' in ln]            # one line per changed body, its own verdict at the end
        w = sum(ln.rstrip().endswith('WORSE') for ln in bodies); ok3 = sum(ln.rstrip().endswith('BETTER') for ln in bodies)
        ch = sum(int(x) for ln in sch for x in re.findall(r' changed=(\d+)', ln))
        if ch and len(bodies) != ch:
            log('§W_RVT_HERMITE_HS3 school changed=%d but body verdict lines=%d → INCONCLUSIVE (not every changed body was judged)' % (ch, len(bodies))); partial.append('HS3 school: %d of %d changed bodies judged' % (len(bodies), ch))
        elif not ch:
            log('§W_RVT_HERMITE_HS3 school changed bodies=0 → NO-OP (nothing to judge)'); partial.append('HS3 school: nothing changed')
        else:
            judged.append('HS3_school_nwc')
            log('§W_RVT_HERMITE_HS3 school changed bodies=%d by the .nwc boxes: BETTER=%d WORSE=%d → %s' % (ch, ok3, w, 'PASS' if not w else 'FAIL'))
            if w: fails.append('HS3_school_nwc')
    else:
        log('§W_RVT_HERMITE_HS3 school INCONCLUSIVE (no W-RVT-PIN-MOVE lines for it given)'); partial.append('HS3 school not judged')
    # HS4 — the cost
    for lab, R in cost:
        t0, t1 = R['tri_model']; c0, c1 = R['corners_model']; n = R['tri_new']
        log('§W_RVT_HERMITE_HS4 file=%s triangles model %d -> %d (+%d) ; on the newly drawn: ours %d, Revit\'s own %d ; largest newly drawn mesh %d (cap %d) ; corners as written %d -> %d ; heap_at_0.17_GB_per_million_corners %.3f -> %.3f GB (+%.3f)'
            % (lab, t0, t1, t1 - t0, n[0], n[1], n[2], CAP, c0, c1, c0 * HEAP_GB_PER_M_CORNERS / 1e6, c1 * HEAP_GB_PER_M_CORNERS / 1e6, (c1 - c0) * HEAP_GB_PER_M_CORNERS / 1e6))
        if n[2] > CAP: fails.append('HS4_runaway_' + lab)
    # HS5 — the pin witnesses with the patched reader
    names = {'pin': '§W_RVT_PIN_MOVE verdict=', 'doors': '§W_RVT_DOOR_HOLES verdict=', 'flip': '§W_RVT_FLIP_DOORS verdict=', 'blocks': '§W_RVT_BLOCKS verdict='}
    for k, key in names.items():
        p = given.get(k)
        line = next((ln for ln in (open(p, errors='replace').read().splitlines() if p and os.path.exists(p) else []) if ln.startswith(key)), None)
        if line is None: log('§W_RVT_HERMITE_HS5 %s INCONCLUSIVE no verdict line given' % k); partial.append('HS5_%s not run' % k); continue
        v = line[len(key):]; ok = v.startswith('PASS')
        log('§W_RVT_HERMITE_HS5 %s verdict=%s → %s' % (k, v[:150], 'PASS' if ok else 'FAIL')); judged.append('HS5_' + k)
        if not ok: fails.append('HS5_' + k)
        elif v.startswith('PASS (partial'): partial.append('HS5_%s partial' % k)
    # HS5_BEAM — patch 0006 still does its work beside 0005: W-RVT-BEAM-SHAPE's own judge on the rows of the reader with all three patches
    # (its verdict is not used: that judge counts 0005's bodies as "changed elsewhere"; its moved and right counts are what is asked)
    for lab, v in pairs(E.get('HS_BEAM')):
        import importlib.util
        m, a0, b0, least = v.split(':'); sp = importlib.util.spec_from_file_location('beam_shape', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'witness_rvt_beam_shape.py'))
        E.setdefault('BS_WORK', WORK); BSm = importlib.util.module_from_spec(sp); sp.loader.exec_module(BSm); R = BSm.judge(board, m, a0, b0)
        if R is None: log('§W_RVT_HERMITE_HS5_BEAM file=%s INCONCLUSIVE rows not found' % lab); partial.append('HS5_BEAM rows'); continue
        okb = R['moved'] >= int(least) and R['moved_right'] + R['unproven'] == R['moved'] and not R['nbad'] and not R['worse']
        log('§W_RVT_HERMITE_HS5_BEAM file=%s beams_along_their_line=%d moved_to_saved_shape=%d (stated minimum %s) right_by_both=%d unproven=%d not_right=%d worse_anywhere=%d → %s'
            % (lab, R['line'], R['moved'], least, R['moved_right'], R['unproven'], R['nbad'], R['worse'], 'PASS' if okb else 'FAIL'))
        judged.append('HS5_BEAM_' + lab)
        if not okb: fails.append('HS5_BEAM_' + lab)
    # HS6 — the tab's wasm is the one built from the patches in the repo
    sha = lambda b: hashlib.sha256(b).hexdigest()
    rec = open(os.path.join(P, 'rvt_bg.wasm.sha256')).read().split(); wasm = sha(open(os.path.join(ROOT, 'viewer/lib/rvt-0.29.0/rvt_bg.wasm'), 'rb').read())
    pset = sha(b''.join(open(os.path.join(P, f), 'rb').read() for f in patches))[:16]; recp = next((x[8:] for x in rec if x.startswith('patches=')), '')
    ok6 = rec[0] == wasm and recp == pset and has5
    log('§W_RVT_HERMITE_HS6 vendored_wasm=%s recorded=%s patch_set now=%s recorded=%s patch_0005_in_set=%s → %s' % (wasm[:12], rec[0][:12], pset, recp, has5, 'PASS' if ok6 else 'FAIL (the tab reads with another reader than the patches in the repo: rebuild with tools/rvt-readers/build_wasm.sh, or the patch is not shipped)'))
    judged.append('HS6')
    if not ok6: fails.append('HS6')
    log('§W_RVT_HERMITE_HS6_BROWSER INCONCLUSIVE (no browser leg is run by this witness)'); partial.append('HS6 browser legs not run')
    core = any(j.startswith('HS1_') for j in judged) and anymoved and red
    v = 'FAIL ' + ','.join(fails) if fails else ('INCONCLUSIVE (no main model judged, nothing left a block, or no RED)' if not core else ('PASS (partial; ' + '; '.join(partial) + ')' if partial else 'PASS'))
    log('§W_RVT_HERMITE verdict=%s judged=%s' % (v, ','.join(judged)))
    return 1 if fails else (0 if core else 2)


if __name__ == '__main__':
    sys.exit(main())
