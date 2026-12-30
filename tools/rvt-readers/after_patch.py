#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# ⚠ DO NOT REMOVE — W-RVT-AFTER-PATCH. SPEC: prompts/RVT_LANE.md §RVT-AFTER-PATCH (claims AP0-AP7). Read the § log after EVERY run; exit 0 is not evidence.
# ISSUE IT EXPOSES: after every reader patch the lane finds again by hand (a) what is left and why, (b) whose error each wrong body is, (c) which USE of the model broke,
#   (d) what is not a shape gap at all. This prints the four from KEPT files. It starts no reader run, no mesh job, no browser.
# PRIVACY: counts, labels and Revit's own category words only. Digits in a refusal text are masked. No path is written here: all come by argument or environment.
# usage: after_patch.py --rows DIR --set A_x,S_x,... [options]        (each option also as an environment variable: AP_ROWS, AP_SET, AP_BASE, ...)
#   --rows DIR       the parity board's rows <M>_<suffix>_h9.json, and <M>_<suffix>_q11.cells.json (Revit's stated figures) beside them
#   --set / --base   the rows to read / the rows BEFORE the patch: with --base the difference is printed (newly right, worse, newly present, lost)
#   --facts DIR      <M>.facts.pkl, the board's reading of Revit's export: Revit's category of what we do not read (absent: the IFC class is printed)
#   --diag PATTERN   the reader's diagnostics, e.g. DIR/{M}_f8.diag.json: checks that the refusal reasons counted are the reader's present ones
#   --ifc PATTERN    the reader's IFC, e.g. DIR/{M}_f8.ifc, read as text: the present refusal reason per element (rows may be older than the reader)
#   --uses FILE      JSON {"use name": {"log": "path or glob", "covers": "models"}}: the kept witness logs of table (c)
#   --second DIR     the second measure, <M>_<suffix>.second.json = {"<element tag>": "ours_wrong"|"revit_cruder"|"same"|"cannot_tell"}
#                    (THE PLACE for the Design Transfer View's exact faces: it settles "cannot tell" rows of table (b); a contradiction is counted, never hidden)
#                    also read as that measure writes it: DIR/<M>.json = {"<tag>": {"verdict": "OURS_WRONG"|"REVIT_FACETS"|"BOTH_ON"|"BETWEEN"|"CANNOT_TELL", "vol_verdict": ...}}
#   --lists FILE     default: after_patch_lists.json beside this file        --private-out DIR   one JSON per model: tag -> verdict, basis, reason (ids: never into a repo)
#   --selftest       the controls that must fail, on copies of the rows given
#   --db PATTERN     also write one SQLite file per output, e.g. DIR/{M}.db (never inside a repo: it holds ids); tables and claims: facts_db.py
#   --index IFC      with --db FILE: a database of an output nobody has scored (hashes, storeys, reasons; no verdicts)
#   --changed A.db B.db   what differs between two outputs, by the hashes alone; reads no IFC but for its SHA-256
#   --selftest-db    the controls of the databases (--db-pair A.db B.db: two cuts with board rows; --db-same A.db B.db: two reads by one binary)
import argparse, facts_db, collections, copy, glob, json, os, pickle, re, shutil, subprocess, sys, tempfile, time

C = collections.Counter
EXACT, MESH_SAME, NEAR, AGREE, CHORD = .001, .001, .025, .01, 3.0   # 1 mm; volumes equal; the board's own two volume limits; largest / smallest distance of a chord
RECORD_BOX, BEAM = 'partition_element_record_bbox', ('partition_beam_axis', 'partition_beam_box_along_axis')
VERDICTS = ('ours_wrong', 'revit_cruder', 'same_outside', 'cannot_tell', 'not_in_file', 'annotation')
SECOND = {'ours_wrong': 'ours_wrong', 'revit_cruder': 'revit_cruder', 'same': 'same_outside', 'cannot_tell': 'cannot_tell'}


def second_word(w):
    """one entry of the second measure -> a verdict of table (b), or None for a word not known. Its volume verdict may convict, never acquit."""
    if isinstance(w, str): return SECOND.get(w)
    v, vol = w.get('verdict'), w.get('vol_verdict')
    if v not in ('OURS_WRONG', 'REVIT_FACETS', 'BOTH_ON', 'BETWEEN', 'CANNOT_TELL'): return None
    if v == 'CANNOT_TELL': return 'cannot_tell'
    if 'OURS_WRONG' in (v, vol): return 'ours_wrong'
    if v == 'BETWEEN' or vol == 'OURS_NEAR': return 'cannot_tell'
    return 'revit_cruder' if 'REVIT_FACETS' in (v, vol) else 'same_outside'


USES = collections.OrderedDict([      # every use of a model the Viewer has, and the witness that fills its row
    ('find-panel layers', 'W-RVT-FIND-LAYERS (viewer/tests/witness_rvt_find_layers.js)'),
    ('save and reopen (Viewer)', 'W-RVT-MERGE-SAVEDB-REOPEN (viewer/tests/witness_rvt_merge_savedb_reopen.js)'),
    ('save and reopen (Modeller)', 'W-RVT-SAVEDB-REOPEN (modeller/tests/witness_rvt_savedb_reopen_ui.js)'),
    ('2D plans', 'W-2D-ROSETTA (viewer/tests/witness_2d_rosetta.js) on the .rvt route, counted against Revit\'s model'),
    ('walk', 'W-RVT-WALK-SAVEBACK (modeller/tests/witness_rvt_walk_saveback_ui.js); no witness yet compares the walk on our route with Revit\'s IFC'),
    ('4D', 'none built: the same schedule run (scripts/cache_4d_run.js) on the .rvt route and on Revit\'s IFC of the same model')])

right = lambda q: q['shape_h'] in ('real_within', 'none/none') and bool(q.get('class_same'))
mask = lambda s: re.sub(r'\d+', '#', s).replace('##', '#')
ratio = lambda a, b: a / b if a and b else None
off = lambda r, lim: r is not None and abs(r - 1) > lim


def reasons(q):
    """The reader's refusal as a set of single causes, digits masked. 'partial: a; b' -> (a, b)."""
    t = q.get('refusal')
    if not t: return ()
    if t.startswith('partial: current symbol graphics'): return ('current symbol graphics not decoded',)
    return tuple(sorted({re.sub(r'#+', '#', mask(x.strip())) for x in re.sub(r'^partial: ', '', t).split(';')}))


def fallback(q):
    """The kind of fallback block a not-right element is, or None when it is another part of the shape gap."""
    s = q['shape_h']
    if s == 'only_revit_element': return 'not_read' if q['rbody'] else None
    if s.startswith('box_'): return 'standin'
    if s == 'only_our_element' and q.get('refusal') == 'no_saved_mesh': return 'only_ours_box'
    if s == 'real_within': return None                       # the shape is right, the class is not
    if q.get('src') == RECORD_BOX: return 'record_off_bar'
    return 'beam' if q.get('src') in BEAM else None


def whose(q, fig):
    """(verdict, basis) for one not-right element, from what the kept rows say. The rules and their order: §RVT-AFTER-PATCH AP2."""
    s = q['shape_h']
    if s == 'only_revit_element': return ('ours_wrong', 'not read at all') if q['rbody'] else ('annotation', 'no body in Revit\'s export either')
    if s == 'only_our_element':
        if q.get('refusal') == 'no_saved_mesh': return 'ours_wrong', 'drawn though the file holds no shape and Revit exports no such element'
        return 'cannot_tell', 'an element Revit does not export -> why Revit leaves it out'
    if s == 'ours_only': return 'ours_wrong', 'a body where Revit gives the element none (its parts carry it)'
    if s == 'revit_only': return 'ours_wrong', 'read, but drawn without a body'
    if s.startswith('box_'): return 'ours_wrong', 'a stand-in box'
    if s == 'real_within': return 'ours_wrong', 'the shape is right, the class is another'
    if 'A' not in q: return 'cannot_tell', 'a body not meshed -> the exact faces'
    A, B, Cr, Co, bar = q['A'], q['B'], q['Cr'], q['Co'], q['bar']; ex = min(EXACT, bar); fig = fig or {}
    vo, vr = q.get('h_vol_o'), q.get('h_vol_r'); v = ratio(vo, vr)
    for name, ours, revit, stated in (('volume', vo, vr, fig.get('q_vol')), ('area', q.get('ao'), q.get('ar'), fig.get('q_area'))):
        o, r = ratio(ours, stated), ratio(revit, stated)
        if off(o, NEAR): return 'ours_wrong', 'over 2.5 %% from the %s Revit states' % name
        if o is not None and not off(o, AGREE) and off(r, AGREE) and abs(r - 1) > abs(o - 1) and A <= bar: return 'revit_cruder', 'ours agrees with the %s Revit states, its own mesh does not' % name
    if A > bar: return 'ours_wrong', 'a corner of Revit\'s is off our surface'
    inside = max(A, B, Co) <= ex < Cr and (q.get('h_multi_r') or 0) > 0
    if inside and v is not None and abs(v - 1) <= MESH_SAME: return 'same_outside', 'Revit\'s mesh also has faces inside the body, as between material layers'
    d = (B, Cr, Co)
    if A <= ex and q['to'] > q['tr'] and v is not None and not off(v, NEAR) and max(d) <= CHORD * min(d): return 'revit_cruder', 'Revit\'s corners on our surface, its chords across the rounds'
    if q['to'] <= q['tr'] and off(v, NEAR): return 'ours_wrong', 'no finer than Revit\'s mesh and another volume'
    if q['to'] <= q['tr'] and max(B, Co) > bar: return 'ours_wrong', 'no finer than Revit\'s mesh and our surface where Revit has none'
    if inside: return 'cannot_tell', 'looks like inner layer faces, but our mesh has open edges -> our mesh closed'
    if q['to'] <= q['tr']: return 'cannot_tell', 'only Revit\'s surface is off ours -> a cut through both bodies'
    if (q.get('h_open_r') or 0) or (q.get('h_open_o') or 0): return 'cannot_tell', 'ours is finer, a mesh is open, no volume to compare -> the exact faces'
    return 'cannot_tell', 'ours is finer, not explained by chords -> the exact faces'


def read_refusals(path):
    """tag -> refusal text the reader writes now (None: no refusal), by a text read of its IFC: value -> property set -> element -> Tag."""
    S = rb"(?:'(?:[^']|'')*'|\$)"; tag, val, sets, out = {}, {}, {}, {}
    el = re.compile(rb"^#(\d+)=IFC\w+\('[^']*',#\d+," + S + b"," + S + b"," + S + rb",(?:#\d+|\$),(?:#\d+|\$),'(\d+)'")
    pv = re.compile(rb"^#(\d+)=IFCPROPERTYSINGLEVALUE\('SavedMeshRefusal',\$,IFC\w+\('((?:[^']|'')*)'\)")
    ps = re.compile(rb"^#(\d+)=IFCPROPERTYSET\('[^']*',#\d+,'RvtElementRecordGeometry',\$,\(([#0-9,]*)\)\)")
    rd = re.compile(rb"^#\d+=IFCRELDEFINESBYPROPERTIES\('[^']*',#\d+,(?:\$|'[^']*'),(?:\$|'[^']*'),\(([#0-9,]*)\),#(\d+)\)")
    with open(path, 'rb') as f:
        for line in f:
            if b"'SavedMeshRefusal'" in line:
                m = pv.match(line); val[int(m[1])] = m[2].decode().replace("''", "'")
            elif b"'RvtElementRecordGeometry'" in line:
                m = ps.match(line); r = [val[int(x[1:])] for x in m[2].split(b',') if int(x[1:]) in val]
                if r: sets[int(m[1])] = r[0]
            elif b'=IFCRELDEFINESBYPROPERTIES(' in line:
                m = rd.match(line)
                if m and int(m[2]) in sets: out.update({tag[int(x[1:])]: sets[int(m[2])] for x in m[1].split(b',') if int(x[1:]) in tag})
            elif b"=IFC" in line and b"('" in line[:60]:
                m = el.match(line)
                if m: tag[int(m[1])] = m[2].decode()
    return {**dict.fromkeys(tag.values()), **out}


class Run:
    def __init__(self, a, quiet=False): self.a, self.quiet, self.bad, self.unsure, self.res = a, quiet, [], [], {}
    def say(self, s):
        if not self.quiet: print(s, flush=True)
    def label(self, m): return self.L['models'].get(m, {}).get('label', m)

    def load(self, names):
        """rows per model; a missing or short file is said, never summed over"""
        D, ok = collections.OrderedDict(), True
        for n in names:
            m = n.split('_')[0]; p = os.path.join(self.a.rows, n + '_h9.json')
            if not os.path.exists(p): self.say('§AP_ROWS model=%s set=%s -> INCONCLUSIVE no rows kept' % (self.label(m), n)); self.unsure.append('no rows: ' + self.label(m)); ok = False; continue
            X = json.load(open(p)); revit = sum(q['rcls'] is not None for q in X.values()); want = self.L['models'].get(m, {}).get('revit_elements')
            good = 'not in the data file' if want is None else 'PASS' if want == revit else 'FAIL'
            if want is None: self.unsure.append('no kept element count: ' + self.label(m))
            if good == 'FAIL': self.bad.append('AP0 rows of ' + self.label(m)); ok = False
            self.say('§AP_ROWS model=%s set=%s elements=%d revit=%d of %s -> %s' % (self.label(m), n, len(X), revit, want, good)); D[n] = X
        have = {n.split('_')[0] for n in names}; gone = [m for m in self.L['models'] if m not in have]
        if gone and have & set(self.L['models']): self.unsure.append('models not given: ' + ', '.join(map(self.label, gone))); ok = False; self.say('§AP_ROWS not given: %s -> INCONCLUSIVE' % ', '.join(map(self.label, gone)))
        return D, ok

    def present_reasons(self, n, X):
        """the refusal reasons as the reader writes them now, and whether they are"""
        m = n.split('_')[0]; src = 'rows'; moved = 0
        p = self.a.ifc.format(M=m) if self.a.ifc else None
        if p and os.path.exists(p):
            now = read_refusals(p); src = 'IFC'
            for t, q in X.items():
                if t in now and now[t] != q.get('refusal'): moved += 1; q['refusal'] = now[t]
        p = self.a.diag.format(M=m) if self.a.diag else None
        if not p or not os.path.exists(p): verdict = 'INCONCLUSIVE no diagnostics to check against'; self.unsure.append('refusal reasons unchecked: ' + self.label(m))
        else:
            d = C(json.load(open(p))['exported']['saved_mesh_refusals']); r = C(q['refusal'] for q in X.values() if q.get('refusal')); n_off = sum(((d - r) + (r - d)).values())
            verdict = 'PASS' if not n_off else 'STALE (%d reasons differ from the reader\'s diagnostics)' % n_off
            if n_off: self.unsure.append('stale reasons: ' + self.label(m))
        self.say('§AP_REASONS model=%s read_from=%s changed_since_the_rows=%d against the reader\'s diagnostics -> %s' % (self.label(m), src, moved, verdict))
        return moved

    def categories(self, m):
        p = os.path.join(self.a.facts, m + '.facts.pkl') if self.a.facts else None
        if not p or not os.path.exists(p): return None
        return {x['tag']: (x.get('props') or {}).get('Other.Category') for x in pickle.load(open(p, 'rb')) if x.get('tag')}

    def tables(self, D):
        a, R = self.a, self.res; rows = []; moved = 0; second = C(); given = 0
        for n, X in D.items():
            m = n.split('_')[0]; moved += self.present_reasons(n, X); cat = self.categories(m)
            p = os.path.join(a.rows, n + '_q11.cells.json'); fig = json.load(open(p)) if os.path.exists(p) else {}
            if not fig: self.say('§AP_FIGURES model=%s Revit\'s stated figures: none kept (rule 1 of table (b) cannot speak)' % self.label(m)); self.unsure.append('no stated figures: ' + self.label(m))
            sec = None
            if a.second:
                p = next((p for p in (os.path.join(a.second, n + '.second.json'), os.path.join(a.second, m + '.json')) if os.path.exists(p)), '')
                if os.path.exists(p):
                    sec = json.load(open(p)); given += 1; sec = {t: second_word(w) for t, w in sec.items()}; odd = None in sec.values(); second['tags not in the rows'] += sum(t not in X for t in sec)
                    if odd: self.bad.append('AP3 unknown verdict word in the second measure of ' + self.label(m)); sec = None
            for t, q in X.items():
                if right(q): continue
                v, b = whose(q, fig.get(t)); k = fallback(q)
                if sec and t in sec:
                    w = sec[t]
                    if v == 'cannot_tell' and w != v: second['settled'] += 1; v, b = w, 'the second measure'
                    elif w not in (v, 'cannot_tell'): second['contradicts'] += 1
                rows.append(dict(m=m, t=t, q=q, v=v, b=b, k=k, cat=(cat or {}).get(t) or (q['rcls'] if cat is None else 'no category stated (%s)' % q['rcls']), type=(m, q.get('rtype') or q.get('otype'))))
        # the "not in the file" list: by group, only when exactly that many are missing today
        nif = 0
        for e in self.L['not_in_file']:
            if e['model'] not in {n.split('_')[0] for n in D}: self.say('§AP_D not in the file | %s | %s | listed=%d -> INCONCLUSIVE no rows of that model, nothing subtracted' % (self.label(e['model']), e['group'], e['count'])); continue
            hit = [r for r in rows if r['m'] == e['model'] and r['k'] == 'not_read' and r['q']['rcls'] in e['classes']]; good = len(hit) == e['count'] and bool(e.get('proof'))
            self.say('§AP_D not in the file | %s | %s | listed=%d missing today=%d | proof: %s -> %s' % (self.label(e['model']), e['group'], e['count'], len(hit), e.get('proof') or 'NONE', 'subtracted' if good else 'FAIL the list no longer fits, nothing subtracted'))
            if not good: self.bad.append('AP5 the not-in-the-file list'); continue
            nif += len(hit)
            for r in hit: r['v'], r['b'] = 'not_in_file', e['group']
        n_el = sum(map(len, D.values())); ann = sum(r['v'] == 'annotation' for r in rows); K = C(r['k'] for r in rows if r['k'])
        R.update(elements=n_el, not_right=len(rows), annotations=ann, shape_gap=len(rows) - ann, fallback=sum(K.values()), not_in_file=nif, b=C(r['v'] for r in rows), changed_reasons=moved, **{k: K[k] for k in ('standin', 'only_ours_box', 'not_read', 'record_off_bar', 'beam')})
        self.say('§AP_D annotations: text notes and lines (and empty containers: no body in Revit\'s export, none in ours) | %d | counted apart from the shape gap | %s' % (ann, self.per(r for r in rows if r['v'] == 'annotation')))
        self.table_a(rows); self.table_b(rows, second, given); self.rows = rows
        if a.db: self.write_db(D, rows)
        if a.private_out:
            for n in D:
                m = n.split('_')[0]; json.dump({r['t']: dict(verdict=r['v'], basis=r['b'], kind=r['k'], reason=list(reasons(r['q']))) for r in rows if r['m'] == m}, open(os.path.join(a.private_out, n + '.whose.json'), 'w'))

    def write_db(self, D, rows):
        a = self.a
        for n, X in D.items():
            m = n.split('_')[0]; ifc = a.ifc.format(M=m) if a.ifc else ''; j = lambda p: json.load(open(p)) if p and os.path.exists(p) else None
            if not os.path.exists(ifc): self.say('§AP_DB model=%s -> INCONCLUSIVE no IFC of this output' % self.label(m)); self.unsure.append('no database: ' + self.label(m)); continue
            p = os.path.join(a.facts, m + '.facts.pkl') if a.facts else ''; F = {x['tag']: dict(category=(x.get('props') or {}).get('Other.Category'), level=x.get('level')) for x in pickle.load(open(p, 'rb')) if x.get('tag')} if os.path.exists(p) else {}
            sec = next((j(os.path.join(a.second, f)) for f in (n + '.second.json', m + '.json') if os.path.exists(os.path.join(a.second, f))), None) if a.second else None
            r = facts_db.write(a.db.format(M=m), m, os.path.basename(ifc)[:-4], ifc, X, {x['t']: (x['v'], x['b'], x['k']) for x in rows if x['m'] == m}, n, os.path.join(a.rows, n + '_h9.json'), j(os.path.join(a.rows, n + '_q11.cells.json')), F, a.diag.format(M=m) if a.diag else None, sec, a.reader, right, reasons)
            self.say('§AP_DB model=%s products=%d rows=%d judged=%d of %d on_a_storey=%d (the reader counts %s) no_storey=%d with_a_pointer=%d secs=%.1f mb=%.1f -> %s' % (self.label(m), r['products'], r['rows'], r['judged'], len(X), r['on_storey'], r['reader_says'], r['no_storey'], r['pointers'], r['secs'], r['mb'], 'PASS' if r['judged'] == len(X) else 'FAIL'))
            if r['judged'] != len(X): self.bad.append('the database of %s lost rows' % self.label(m))

    def per(self, rs): return ' '.join('%s=%d' % (self.label(m), n) for m, n in C(r['m'] for r in rs).most_common())

    def table_a(self, rows):
        G = collections.defaultdict(list)
        kind = {'standin': 'stand-in box', 'only_ours_box': 'box Revit does not have', 'record_off_bar': 'record box off its bar', 'beam': 'beam box'}
        for r in rows:
            if r['k'] and r['k'] != 'not_read': G[(kind[r['k']], ' + '.join(reasons(r['q'])) or 'no refusal written (%s)' % r['q']['cls'])].append(r)
        def line(tag, key, v): t = C(r['type'] for r in v); self.say('§AP_A%s n=%d types=%d largest_type=%d | %s | %s' % (tag, len(v), len(t), max(t.values()), ' | '.join(key), self.per(v)))
        for key, v in sorted(G.items(), key=lambda kv: -len(kv[1])): line('', key, v)
        single, among = C(), C(); boxes = [r for r in rows if r['k'] == 'standin']
        for r in boxes:
            w = reasons(r['q'])
            for x in w: among[x] += 1; single[x] += len(w) == 1
        for x, n in among.most_common(): self.say('§AP_A_CAUSE stand-in boxes naming it=%d, naming nothing else=%d | %s' % (n, single[x], x))
        N = collections.defaultdict(list); O = collections.defaultdict(list)
        for r in rows:
            if r['k'] == 'not_read': N[(r['cat'],)].append(r)
            elif not r['k'] and r['v'] != 'annotation': O[(r['q']['shape_h'] if r['q']['shape_h'] != 'real_within' else 'another class', r['q']['cls'], r['q'].get('src') or 'no body')].append(r)
        for key, v in sorted(N.items(), key=lambda kv: -len(kv[1])): line('_NOT_READ', key, v)
        for key, v in sorted(O.items(), key=lambda kv: -len(kv[1])): line('_REST', key, v)
        g, n, o = (sum(map(len, z.values())) for z in (G, N, O)); gap = self.res['shape_gap']; good = g + n + o == gap and g + n == self.res['fallback']
        types = len({r['type'] for r in boxes}); self.res['types'] = types
        if not good: self.bad.append('AP1 table (a) does not add up')
        self.say('§AP_A_SUM blocks by reason=%d + not read=%d = fallback %d ; + the rest of the shape gap=%d = %d of %d ; the %d stand-in boxes come from %d family types ; on %d of them Revit\'s own mesh has open edges -> %s' % (g, n, g + n, o, g + n + o, gap, len(boxes), types, sum((r['q'].get('h_open_r') or 0) > 0 for r in boxes), 'PASS' if good else 'FAIL'))

    def table_b(self, rows, second, given):
        G = collections.defaultdict(list)
        for r in rows: G[(r['v'], r['b'])].append(r)
        for (v, b), rs in sorted(G.items(), key=lambda kv: (VERDICTS.index(kv[0][0]), -len(kv[1]))): self.say('§AP_B %s n=%d | %s | %s | %s' % (v, len(rs), b, self.per(rs), ' '.join('%s=%d' % x for x in C(r['q']['cls'] for r in rs).most_common(4))))
        if self.a.second: self.say('§AP_B_SECOND files=%d settled=%d contradicts a verdict of this table=%d tags not in the rows=%d -> %s' % (given, second['settled'], second['contradicts'], second['tags not in the rows'], 'READ' if given else 'INCONCLUSIVE no file'))
        else: self.say('§AP_B_SECOND no second measure given (--second): the "cannot tell" rows stay open')
        meas = [r for r in rows if r['q']['shape_h'] in ('real_off', 'real_hidden')]; c = self.res['b']; mc = C(r['v'] for r in meas); self.res['measured'] = mc
        self.say('§AP_B_SUM %s = %d of %d not right ; of the %d real bodies over their bar: %s ; exact=%.0f mm chord=%.0f times' % (' + '.join('%s %d' % (v, c[v]) for v in VERDICTS), sum(c.values()), len(rows), len(meas), ', '.join('%s %d' % (v, mc[v]) for v in VERDICTS if mc[v]) or 'none', 1e3 * EXACT, CHORD))

    def uses(self, newest):
        """(c) one row per use. No log, or a PASS older than the output it should judge = INCONCLUSIVE"""
        U = json.load(open(self.a.uses)) if self.a.uses else {}; out = {}
        for u, w in USES.items():
            e = U.get(u) or {}; f = sorted(glob.glob(os.path.expanduser(e['log'])), key=os.path.getmtime) if e.get('log') else []
            if not f: out[u] = 'INCONCLUSIVE'; self.say('§AP_C %s | INCONCLUSIVE no kept log | would be filled by: %s' % (u, w)); continue
            t = open(f[-1], errors='replace').read(); L = [l for l in t.splitlines() if re.search(r'verdict[ =]', l, re.I)]; m = re.search(r'verdict[ =]"?(PASS|FAIL|INCONCLUSIVE)', L[-1], re.I) if L else None
            v = m[1].upper() if m else 'INCONCLUSIVE'; at = os.path.getmtime(f[-1]); stale = newest and at < newest; n = ' '.join('%s=%s' % x for x in re.findall(r'\b(gaps|fail|judged|inconclusive|files|models)=(\d+)', L[-1])) if L else ''
            out[u] = 'INCONCLUSIVE' if stale and v == 'PASS' else v
            self.say('§AP_C %s | %s%s | %s | covers: %s | log of %s | %s' % (u, out[u], ' (its PASS is older than the reader output judged here)' if out[u] != v else ' (older than the reader output judged here)' if stale else '' if m else ' (the log holds no verdict)', n, e.get('covers', 'not stated'), time.strftime('%Y-%m-%d %H:%M', time.localtime(at)), w.split(' ')[0]))
        self.res['uses'] = out; self.say('§AP_C_SUM %s' % ' '.join('%s=%d' % x for x in C(out.values()).items()))

    def diff(self, D, base):
        """(d2) two reader outputs, element by element"""
        B, _ = self.load_quiet(base); T = C(); by = {m.split('_')[0]: m for m in B}; judged = 0; fell = C(); rose = C()
        for n, X in D.items():
            m = n.split('_')[0]
            if m not in by: continue
            if by[m] == n: self.say('§AP_DIFF model=%s same rows on both sides, nothing to compare' % self.label(m)); continue
            Y = B[by[m]]; c = C(); judged += 1
            if {t for t, q in X.items() if q['rcls']} != {t for t, q in Y.items() if q['rcls']}: self.unsure.append('the two sides were judged against another export: ' + self.label(m)); self.say('§AP_DIFF model=%s -> INCONCLUSIVE Revit\'s elements differ between the two sets' % self.label(m)); continue
            far = lambda q: max(q[k] for k in ('A', 'B', 'Cr', 'Co')) if 'A' in q else None
            for t in set(X) | set(Y):
                x, y = X.get(t), Y.get(t); ox, oy = bool(x and x['ocls']), bool(y and y['ocls'])
                if ox and not oy: c['newly_present'] += 1; c['new_that_Revit_lacks'] += x['rcls'] is None
                if oy and not ox: c['lost'] += y['rcls'] is not None; c['gone_that_Revit_lacks'] += y['rcls'] is None
                if not x or not y: continue
                a, b = right(x), right(y); fx, fy = far(x), far(y)
                if a and not b: c['newly_right'] += 1; rose[y['shape_h'], y.get('src')] += 1
                elif b and not a: c['worse'] += 1; fell[x['shape_h'], x.get('src')] += 1
                elif not a and fx is not None and fy is not None and fx > fy + EXACT: c['farther_still_not_right'] += 1
                elif ox and oy and (x['shape_h'] != y['shape_h'] or x['ocls'] != y['ocls'] or (fx is None) != (fy is None) or (fx is not None and abs(fx - fy) > 1e-5) or x.get('to') != y.get('to')): c['changed_otherwise'] += 1
                elif ox and oy: c['unchanged'] += 1
            T.update(c); self.say('§AP_DIFF model=%s %s -> %s | right %d -> %d | %s' % (self.label(m), by[m], n, sum(map(right, Y.values())), sum(map(right, X.values())), self.dl(c)))
        for k, n in rose.most_common(8): self.say('§AP_DIFF_RIGHT n=%d was %s, %s' % (n, *k))
        for k, n in fell.most_common(8): self.say('§AP_DIFF_WORSE n=%d is now %s, %s' % (n, *k))
        bad = T['worse'] + T['lost'] + T['new_that_Revit_lacks'] + T['farther_still_not_right']; moved = sum(T.values()) - T['unchanged']
        v = 'INCONCLUSIVE nothing compared' if not judged or not sum(T.values()) else 'FAIL' if bad else 'NO-OP' if not moved else 'PASS'
        self.res['diff'] = T; self.res['diff_verdict'] = v.split(' ')[0]; self.say('§AP_DIFF_SUM models compared=%d | %s | verdict=%s' % (judged, self.dl(T), v))
        if v == 'FAIL': self.bad.append('AP7 the patch makes something worse')
        if v.startswith('INC'): self.unsure.append('no difference judged')
    dl = staticmethod(lambda c: ' '.join('%s=%d' % (k, c[k]) for k in ('newly_right', 'worse', 'farther_still_not_right', 'newly_present', 'lost', 'new_that_Revit_lacks', 'gone_that_Revit_lacks', 'changed_otherwise', 'unchanged')))
    def load_quiet(self, names):
        out = {}
        for n in names:
            p = os.path.join(self.a.rows, n + '_h9.json')
            if os.path.exists(p): out[n] = json.load(open(p))
            else: self.unsure.append('no rows for the base ' + n)
        return out, True

    def go(self):
        a = self.a; self.L = json.load(open(a.lists)); names = a.set.split(','); D, whole = self.load(names)
        if not D: self.say('§AP verdict=INCONCLUSIVE no rows'); return 2
        self.tables(D)
        f = [p for n in D for p in [a.ifc.format(M=n.split('_')[0]) if a.ifc else os.path.join(a.rows, n + '_h9.json')] if os.path.exists(p)]; self.uses(max(map(os.path.getmtime, f)) if f else None)
        if a.base: self.diff(D, a.base.split(','))
        R = self.res
        if not whole: self.say('§AP_TOTAL verdict=%s no total is given: the set of models is not whole (%s)' % ('FAIL' if self.bad else 'INCONCLUSIVE', '; '.join(self.bad + self.unsure))); R['total'] = None
        else:
            R['total'] = R['not_right']; self.say('§AP_TOTAL models=%d elements=%d right=%d not_right=%d = annotations %d + shape gap %d (of it not in the file %d, left to the reader %d) ; fallback blocks=%d = stand-in boxes %d + boxes Revit does not have %d + not read %d + record boxes off their bar %d + beams %d' % (
                len(D), R['elements'], R['elements'] - R['not_right'], R['not_right'], R['annotations'], R['shape_gap'], R['not_in_file'], R['shape_gap'] - R['not_in_file'], R['fallback'], R['standin'], R['only_ours_box'], R['not_read'], R['record_off_bar'], R['beam']))
            kept = [k for k in self.L.get('kept_figures', ()) if sorted(k['set']) == sorted(names)]
            if not kept: self.say('§AP_KEPT no figures are kept for this set of rows: the total is not compared with an earlier one')
            for k in kept:
                d = {x: (R[x], y) for x, y in k['figures'].items() if R[x] != y}; self.say('§AP_KEPT figures of %s for the same rows: %s' % (k['date'], 'all %d reproduced -> PASS' % len(k['figures']) if not d else 'DIFFER (now, kept) %s -> FAIL' % d)); R['kept'] = not d
                if d: self.bad.append('AP6 the kept figures')
        v = 'FAIL' if self.bad else 'INCONCLUSIVE' if self.unsure else 'MEASURED'; R['verdict'] = v
        self.say('§AP verdict=%s (is the reading sound) ; parity=%s%s' % (v, 'NOT GIVEN' if R['total'] is None else 'PASS' if R['shape_gap'] == R['not_in_file'] and set(R['uses'].values()) == {'PASS'} else 'FAIL', ' | ' + '; '.join(self.bad + self.unsure) if self.bad or self.unsure else ''))
        return {'MEASURED': 0, 'FAIL': 1, 'INCONCLUSIVE': 2}[v]


def selftest(a):
    """W-RVT-AFTER-PATCH: what must fail, fails. On copies of the rows in a temp folder; nothing kept is touched."""
    ok = []; tmp = tempfile.mkdtemp(prefix='after_patch_'); names = a.set.split(',')
    def check(n, g, s): ok.append(bool(g)); print('§AP_RED %s | %s -> %s' % (n, s, 'PASS' if g else 'FAIL'), flush=True)
    def run(**kw):
        b = copy.copy(a); b.private_out = b.base = b.db = None; [setattr(b, k, v) for k, v in kw.items()]; r = Run(b, True); r.code = r.go(); return r
    def folder(tag, edit=None, drop=None):
        d = os.path.join(tmp, tag); os.mkdir(d)
        for n in set(names) - {drop}:
            for e in ('_h9.json', '_q11.cells.json'):
                if os.path.exists(os.path.join(a.rows, n + e)): os.symlink(os.path.abspath(os.path.join(a.rows, n + e)), os.path.join(d, n + e))
        if edit:
            n, f = edit; p = os.path.join(d, n + '_h9.json'); X = json.load(open(p)); f(X); os.unlink(p); json.dump(X, open(p, 'w'))
        return d
    try:
        r0 = run(); n0 = names[0]; X0 = json.load(open(os.path.join(a.rows, n0 + '_h9.json')))
        check('base', r0.res.get('total') and not r0.bad, 'the rows as kept: not right=%s, table (b) %s' % (r0.res.get('total'), dict(r0.res['b'])))
        r = run(rows=folder('withheld', drop=n0)); check('a model withheld', r.res['total'] is None and r.code == 2, 'total=%s verdict=%s' % (r.res['total'], r.res['verdict']))
        r = run(set=','.join(names[1:])); check('a model not named at all', r.res['total'] is None and r.code == 2, 'total=%s verdict=%s' % (r.res['total'], r.res['verdict']))
        cut = lambda X: [X.pop(t) for t in [t for t, q in X.items() if q['rcls']][:5]]
        r = run(rows=folder('short', (n0, cut))); check('rows cut short by 5', r.res['total'] is None and r.code == 1, 'total=%s verdict=%s' % (r.res['total'], r.res['verdict']))
        good = next(t for t, q in X0.items() if right(q) and 'A' in q); wrong = next(t for t, q in X0.items() if q['shape_h'] == 'real_off')
        def flip(X): X[good].update(shape_h='real_off', A=9 * X[good]['bar'])
        fr = folder('flip', (n0, flip)); r = run(rows=fr); b, b0 = r.res['b'], r0.res['b']
        check('a right body flipped to off', sum(b.values()) == sum(b0.values()) + 1 and b['ours_wrong'] == b0['ours_wrong'] + 1, 'table (b) %d -> %d, ours wrong %d -> %d' % (sum(b0.values()), sum(b.values()), b0['ours_wrong'], b['ours_wrong']))
        def heal(X): X[wrong].update(shape_h='real_within', class_same=True)
        r = run(rows=folder('heal', (n0, heal))); b = r.res['b']; check('a wrong body flipped to right', sum(b.values()) == sum(b0.values()) - 1, 'table (b) %d -> %d' % (sum(b0.values()), sum(b.values())))
        # the rules, on bodies built from numbers (metres)
        q = lambda **k: dict(dict(shape_h='real_hidden', rbody=True, class_same=True, A=0., B=0., Cr=0., Co=0., bar=.01, tr=12, to=12, h_vol_o=1., h_vol_r=1., h_multi_r=0, h_open_r=0, h_open_o=0, ao=1., ar=1.), **k)
        for n, z, fig, want in (('a hole filled', q(Cr=.4, Co=.45, tr=32, h_vol_o=1.2), None, 'ours_wrong'), ('a small hole filled, ours finer elsewhere', q(Cr=.4, Co=.45, to=50, h_vol_o=1.01), None, 'cannot_tell'),
                                ('a round drawn by chords', q(B=.015, Cr=.014, Co=.015, to=48, h_vol_o=1.005), None, 'revit_cruder'), ('inner layer faces', q(Cr=.05, tr=36, h_multi_r=8), None, 'same_outside'),
                                ('inner faces, another volume', q(Cr=.05, tr=36, h_multi_r=8, h_vol_o=1.002), None, 'cannot_tell'), ('a blob of ours', q(B=.3, Cr=.05, Co=.3, to=48, h_vol_o=1.02), None, 'cannot_tell'),
                                ('another volume than Revit states', q(B=.015, Cr=.014, Co=.015, to=48, h_vol_o=1.005), dict(q_vol=1.1), 'ours_wrong'), ('Revit\'s mesh off its own figure', q(B=.015, Cr=.014, to=48, h_vol_r=.95), dict(q_vol=1.), 'revit_cruder')):
            v = whose(z, fig); check('rule: ' + n, v[0] == want, '%s (%s)' % v)
        sw = {'A': 'B', 'B': 'A', 'Cr': 'Co', 'Co': 'Cr', 'tr': 'to', 'to': 'tr', 'h_vol_o': 'h_vol_r', 'h_vol_r': 'h_vol_o', 'h_open_o': 'h_open_r', 'h_open_r': 'h_open_o', 'ao': 'ar', 'ar': 'ao'}
        cr = [r for r in r0.rows if r['v'] == 'revit_cruder' and 'A' in r['q']]; back = C(whose({**r['q'], **{k: r['q'].get(z) for k, z in sw.items()}}, None)[0] for r in cr)
        check('the two sides exchanged', cr and set(back) == {'ours_wrong'}, 'INCONCLUSIVE (vacuous: no such row)' if not cr else '%d rows "Revit cruder" -> %s' % (len(cr), dict(back)))
        L = json.load(open(a.lists)); L['not_in_file'][0]['count'] += 1; p = os.path.join(tmp, 'l.json'); json.dump(L, open(p, 'w')); r = run(lists=p)
        check('a not-in-the-file count that does not fit', r.code == 1 and r.res['not_in_file'] == 0, 'subtracted=%d verdict=%s' % (r.res['not_in_file'], r.res['verdict']))
        old = os.path.join(tmp, 'old.log'); open(old, 'w').write('x\n§W verdict=PASS fail=0\n'); os.utime(old, (1, 1)); p = os.path.join(tmp, 'u.json'); json.dump({'walk': {'log': old}}, open(p, 'w')); r = run(uses=p)
        check('a use with no log, and a PASS older than the output', set(r.res['uses'].values()) == {'INCONCLUSIVE'}, str(dict(C(r.res['uses'].values()))))
        os.utime(old); r = run(uses=p); check('the same log, fresh', r.res['uses']['walk'] == 'PASS', r.res['uses']['walk'])
        d = os.path.join(tmp, 'second'); os.mkdir(d); t = next((r for r in r0.rows if r['v'] == 'cannot_tell' and r['m'] == n0.split('_')[0]), None); w = next(r for r in r0.rows if r['v'] == 'ours_wrong' and r['m'] == n0.split('_')[0])
        if t:
            json.dump({t['t']: 'revit_cruder', w['t']: 'same'}, open(os.path.join(d, n0 + '.second.json'), 'w')); r = run(second=d); b = r.res['b']
            check('the second measure', b['cannot_tell'] == b0['cannot_tell'] - 1 and b['ours_wrong'] == b0['ours_wrong'], 'cannot tell %d -> %d, a contradicting word leaves ours wrong at %d' % (b0['cannot_tell'], b['cannot_tell'], b['ours_wrong']))
            json.dump({t['t']: 'maybe'}, open(os.path.join(d, n0 + '.second.json'), 'w')); r = run(second=d); check('an unknown word in it', any('AP3' in x for x in r.bad), 'verdict %s' % r.res['verdict'])
            os.unlink(os.path.join(d, n0 + '.second.json')); json.dump({t['t']: dict(verdict='BOTH_ON', vol_verdict='OURS_WRONG')}, open(os.path.join(d, n0.split('_')[0] + '.json'), 'w')); b = run(second=d).res['b']
            check('its own file form: on the faces but another volume', b['ours_wrong'] == b0['ours_wrong'] + 1, 'ours wrong %d -> %d' % (b0['ours_wrong'], b['ours_wrong']))
        else: check('the second measure', False, 'INCONCLUSIVE (vacuous: no "cannot tell" row in the first model)')
        def d2(new, old):
            r = Run(argparse.Namespace(**{**vars(a), 'rows': tmp}), True); r.L = json.load(open(a.lists)); r.diff({n0: new}, [n0.split('_')[0] + '_base']); return r.res
        base = os.path.join(tmp, n0.split('_')[0] + '_base_h9.json'); json.dump(X0, open(base, 'w')); X1 = json.load(open(base))
        r = d2(X1, X0); check('a set against itself', r['diff_verdict'] == 'NO-OP', r['diff_verdict'])
        flip(X1); r = d2(X1, X0); check('one body made worse', r['diff_verdict'] == 'FAIL' and r['diff']['worse'] == 1, '%s worse=%d' % (r['diff_verdict'], r['diff']['worse']))
        X2 = json.load(open(base)); X2['new'] = dict(X2[good], rcls=None, shape_h='only_our_element'); X2[good] = dict(X2[good], ocls=None, shape_h='only_revit_element', class_same=None); r = d2(X2, X0)
        check('one element lost, one that Revit lacks', r['diff_verdict'] == 'FAIL' and r['diff']['lost'] == 1 and r['diff']['new_that_Revit_lacks'] == 1, r['diff_verdict'] + ' ' + Run.dl(r['diff']))
    finally: shutil.rmtree(tmp)
    print('§W_RVT_AFTER_PATCH verdict=%s checks=%d failed=%d' % ('PASS' if all(ok) else 'FAIL', len(ok), len(ok) - sum(ok))); return 0 if all(ok) else 1


def main():
    p = argparse.ArgumentParser(description='what is left after a reader patch, from kept files')
    for n in ('rows', 'set', 'base', 'facts', 'diag', 'ifc', 'uses', 'second', 'private-out', 'db', 'index', 'reader'): p.add_argument('--' + n, default=os.environ.get('AP_' + n.upper().replace('-', '_')))
    p.add_argument('--lists', default=os.environ.get('AP_LISTS') or os.path.join(os.path.dirname(os.path.abspath(__file__)), 'after_patch_lists.json')); p.add_argument('--selftest', action='store_true'); p.add_argument('--selftest-db', action='store_true')
    for n in ('changed', 'db-pair', 'db-same'): p.add_argument('--' + n, nargs=2, metavar=('OLD.db', 'NEW.db'))
    a = p.parse_args()
    if a.changed: r = facts_db.changed(*a.changed, print); return 2 if r is None else 0
    if a.index:
        if not a.db: p.error('--index needs --db FILE')
        name = os.path.basename(a.index)[:-4]; d = a.index[:-4] + '.diag.json'; m = name.split('_')[0]; r = facts_db.write(a.db.format(M=m), m, name, a.index, diag=d, reader=a.reader, right=right, causes=reasons); print('§AP_DB index of %s: %s' % (name, ' '.join('%s=%s' % (k, round(v, 1) if isinstance(v, float) else v) for k, v in r.items()))); return 0
    if not a.rows or not a.set: p.error('--rows and --set are needed')
    if a.private_out and subprocess.run(['git', '-C', a.private_out, 'rev-parse', '--show-toplevel'], capture_output=True).stdout.strip(): p.error('--private-out is inside a git repository: element ids never go there')
    if a.selftest_db:
        db, a.db = a.db, None; r = Run(a, True); r.go(); a.db = db; kept = next((k['figures'] for k in r.L['kept_figures'] if sorted(k['set']) == sorted(a.set.split(','))), {})
        return facts_db.selftest(a, kept, dict(models=[n.split('_')[0] for n in a.set.split(',')], res=r.res))
    return selftest(a) if a.selftest else Run(a).go()


if __name__ == '__main__': sys.exit(main())
