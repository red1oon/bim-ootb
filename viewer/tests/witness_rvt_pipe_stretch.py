#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# ⚠ DO NOT REMOVE — W-RVT-PIPE-STRETCH. SPEC: bim-ootb prompts/RVT_LANE_LOG.md §RVT-W8-STRETCH. Read the § log after EVERY run; exit 0 is not evidence.
# ISSUE IT EXPOSES: a pipe or a duct made longer or shorter in the Modeller could not be written back into the .rvt. Now it is written: does the file read back with THAT part's high end
#   moved along its own line, its low end where it was, and nothing else changed? And is a part that may not be written refused, by name?
#   ST1 every straight part asked for is written (the answer names what is joined to it and which of it was at the moved end), every other one is refused by the expected name
#   ST2 reopened by our reader: the high end by (factor - 1) x length (1e-6 ft), the low end where it was, the length, the box and the heights above the level to match; every other field
#       and parameter as before; every OTHER element of the file reads exactly as before
#   ST3 by byte: the written file differs from the source only inside the records of the parts written;  RED-c one of them not counted: bytes outside
#   ST4 stretched back by 1 / factor: every number of those records is the source's again (1e-9 ft)
#   RED-a the judge of ST2 given the low end moved instead: it must read FAIL on every part;  RED-b the instrument before the change refuses each
# One part a group: class, shape, axis, longer or shorter, parts joined. Refused ones asked: a slanted one, a tapped one, one not along the asked axis, a flexible one, and (PS_INSULATED_IFC =
# Revit's own IFC export of the file) insulated ones, which Revit marks on the part itself ('Insulation Type'): a truth the instrument does not use. Revit has not judged.
# It starts no reader itself. usage, paths by env:  PS_WORK PS_SRC PS_SRC_IFC PS_SRC_JSON [PS_INSULATED_IFC] [PS_EVERY=k]  witness_rvt_pipe_stretch.py plan -> PS_WORK/delta.json
#   rvt-vault --prove-release --apply-file delta.json src.rvt out.rvt result.json …;  witness_rvt_pipe_stretch.py back -> back.json;  the same onto out.rvt -> back.rvt back_result.json
#   rvt-elements out.rvt > out.json;  rvt-dump of the three (PS_DUMP_ORIG, PS_DUMP_OUT, PS_DUMP_BACK);  witness_rvt_pipe_stretch.py judge   (PS_OLD_RESULT = the answer of the instrument before)
import collections, glob, hashlib, json, os, re, struct, sys
E = os.environ; W = E['PS_WORK']; TOL = 1e-6; FT = 0.3048
say = lambda *a: print(*a, flush=True)
def els(p):
    x = json.load(open(p)); x = x.get('elements', x) if isinstance(x, dict) else x; return {e['id']: e for e in x}
val = lambda f: {k: v for k, v in f.items() if k not in ('name', 'size', 'signed', 'tag')}
fld = lambda e: {f['name']: val(f) for f in e['fields']}
PX = {'Pipe': 'm_pipe_axis_', 'Duct': 'm_duct_'}; OX = {'Pipe': 'm_pipe_offset_', 'Duct': 'm_duct_offset_'}
O = els(E['PS_SRC_JSON'])
def num(e, k): return next((f['value'] for f in e['fields'] if f['name'] == k), None)
def ends(e): return [[num(e, f'{PX[e["class_name"]]}{w}_{a}') for a in 'xyz'] for w in ('start', 'end')]
def length(e): a, b = ends(e); return sum((b[k] - a[k]) ** 2 for k in range(3)) ** .5
def axis_of(e):
    a, b = ends(e); off = [k for k in range(3) if abs(b[k] - a[k]) > TOL]; return off[0] if len(off) == 1 else None
links = collections.defaultdict(set)
for i, e in O.items():
    for f in e['fields']:
        if re.fullmatch(r'm_connector_\d+_element', f['name']): links[i].add(f['id']); links[f['id']].add(i)
def clashes(e, L):   # the spec's refusal: a length that is also one of the part's own sizes, a circle coordinate, 1, 2, pi/2 or pi
    import math
    ds = [num(e, k) for k in ('m_curve_width', 'm_pipe_record_outer_diameter', 'm_pipe_record_inner_diameter', 'm_pipe_inner_diameter')] + [2 * num(e, 'm_pipe_radius') if num(e, 'm_pipe_radius') else None]
    h = num(e, 'm_curve_height') or 0.0; c = [1.0, 2.0, h, h / 2, math.pi / 2, math.pi]
    for d in ds:
        if d: c += [d] + [abs(d / 2 * math.cos(k * math.pi / 12)) for k in range(7)]
    return any(abs(L - x) < 1e-6 for x in c)
def at_origin(e, L):
    q = ends(e); r = max(v for v in (num(e, 'm_curve_width'), num(e, 'm_curve_height'), num(e, 'm_pipe_record_outer_diameter'), 0) if v is not None) / 2; reach = max(1.0, L)
    return all(min(q[0][k], q[1][k]) - r <= reach and max(q[0][k], q[1][k]) + r >= -reach for k in range(3))
def insulated_by_revit():   # Revit's own export: the parts that carry the property 'Insulation Type'
    p = E.get('PS_INSULATED_IFC')
    if not p: return None
    props, sets, tags, rels = set(), {}, {}, []
    for line in open(p, encoding='utf-8', errors='replace'):
        m = re.match(r'#(\d+)= *IFC([A-Z]+)\((.*)\);\s*$', line)
        if not m: continue
        i, kind, a = int(m[1]), m[2], m[3]
        if kind == 'PROPERTYSINGLEVALUE' and a.startswith("'Insulation Type'"): props.add(i)
        elif kind == 'PROPERTYSET': sets[i] = {int(x) for x in re.findall(r'#(\d+)', a[a.rfind('('):])}
        elif kind == 'RELDEFINESBYPROPERTIES': r = [int(x) for x in re.findall(r'#(\d+)', a)]; rels.append((r[1:-1], r[-1]))
        elif kind in ('PIPESEGMENT', 'DUCTSEGMENT'):
            t = re.findall(r",'(\d+)',\.\w+\.", line)
            if t: tags[i] = int(t[-1])
    mine = {s for s, ps in sets.items() if ps & props}
    return {tags[o] for objs, s in rels if s in mine for o in objs if o in tags}
INS = insulated_by_revit()
if sys.argv[1:] == ['plan']:
    gid = {}
    for line in open(E['PS_SRC_IFC'], encoding='utf-8', errors='replace'):
        m = re.match(r"#\d+=IFC[A-Z]+\('([^']{22})'.*,'(\d+)'(?:,\.\w+\.|,\$)*\);", line)
        if m: gid.setdefault(int(m[2]), m[1])
    G = collections.OrderedDict(); ops = []; expect = {}
    def ask(i, ax, factor, why):
        e = O[i]; expect[i] = why
        ops.append({'kind': 'stretch', 'target': {'element_id': i, 'global_id': gid[i], 'class': 'IfcPipeSegment' if e['class_name'] == 'Pipe' else 'IfcDuctSegment'}, 'value': {'kind': 'axis_factor', 'axis': 'xyz'[ax], 'factor': factor},
                    'expect': {'length_m': length(e) * FT if e['class_name'] in PX else 1.0, 'tolerance_m': 0.005}, 'provenance': {'source': 'W-RVT-PIPE-STRETCH'}})
    R = collections.OrderedDict()   # one refused part a reason
    for i, e in sorted(O.items()):
        if i not in gid: continue
        if e['class_name'].startswith('Flex'): R.setdefault('flexible_not_measured', (i, 0, 1.5)); continue
        if e['class_name'] not in PX: continue
        ax, L = axis_of(e), length(e)
        if ax is None: R.setdefault('not_along_the_scaled_axis', (i, 0, 1.5)); continue
        if len(links[i]) > 2: R.setdefault('taps_along_it', (i, ax, 1.5)); continue
        if INS is not None and i in INS: continue
        R.setdefault('not_along_the_scaled_axis ', (i, (ax + 1) % 3, 1.5))   # a straight part asked on another axis
        for f in (1.5, 0.6):
            if L < 0.1 or L * f < 0.1 or clashes(e, L) or clashes(e, L * f) or at_origin(e, max(L, L * f)): continue
            G.setdefault((e['class_name'], str(num(e, 'm_duct_shape') or 'ROUND'), 'xyz'[ax], 'longer' if f > 1 else 'shorter', len(links[i])), (i, ax, f))
    used = set()
    every = int(E.get('PS_EVERY', '1'))   # a large file: every k-th group is written (one write a part); every refusal is still asked
    for g, (i, ax, f) in list(G.items())[::every]:
        if i in used:   # one element, one op in a save: the next part of the same group
            i = next((j for j, e in sorted(O.items()) if j not in used and j in gid and j != i and e['class_name'] == g[0] and axis_of(e) == ax and len(links[j]) == g[4] and str(num(e, 'm_duct_shape') or 'ROUND') == g[1]
                      and (INS is None or j not in INS) and length(e) >= 0.1 and length(e) * f >= 0.1 and not clashes(e, length(e)) and not clashes(e, length(e) * f) and not at_origin(e, max(length(e), length(e) * f))), None)
        if i is None: continue
        used.add(i); ask(i, ax, f, None)
    for why, (i, ax, f) in R.items():
        if i not in used: used.add(i); ask(i, ax, f, why.strip())
    for i in sorted(j for j in (INS or ()) if j in O and j in gid and O[j]['class_name'] in PX and axis_of(O[j]) is not None and len(links[j]) <= 2 and not clashes(O[j], length(O[j])) and not clashes(O[j], length(O[j]) * 1.5))[::40][:8]:
        ask(i, axis_of(O[i]), 1.5, 'insulated_or_lined')
    json.dump({'format': 'bimootb.rvtdelta', 'version': 2, 'source': {'sha256': hashlib.sha256(open(E['PS_SRC'], 'rb').read()).hexdigest()}, 'made': {'app': 'W-RVT-PIPE-STRETCH'}, 'frame': {'fit': 'median_shift', 'refs': []}, 'not_applied_here': [], 'ops': ops}, open(W + '/delta.json', 'w'))
    json.dump(expect, open(W + '/expect.json', 'w'))
    say(f'§W_RVT_PIPE_STRETCH plan groups={len(G)} every={every} asked={len(ops)} to_write={sum(v is None for v in expect.values())} to_refuse={dict(collections.Counter(v for v in expect.values() if v))} insulated_by_revit={"not given" if INS is None else len(INS)}')
    sys.exit(0)
delta = json.load(open(W + '/delta.json')); expect = {int(k): v for k, v in json.load(open(W + '/expect.json')).items()}
asked = {o['target']['element_id']: o for o in delta['ops']}
if sys.argv[1:] == ['back']:
    done = {r['element_id']: r for r in json.load(open(W + '/result.json'))['ops'] if r['status'] == 'applied'}
    delta['source']['sha256'] = hashlib.sha256(open(W + '/out.rvt', 'rb').read()).hexdigest()
    delta['ops'] = [o for o in delta['ops'] if o['target']['element_id'] in done]
    for o in delta['ops']:
        f = o['value']['factor']; o['expect']['length_m'] *= f; o['value']['factor'] = 1.0 / f
    json.dump(delta, open(W + '/back.json', 'w')); sys.exit(0)
fails, thin = [], []
def check(n, ok, text):
    fails.extend([] if ok else [n]); say(f'§W_RVT_PIPE_STRETCH_{n} {text} → {"PASS" if ok else "FAIL"}')
RES = {r['element_id']: r for r in json.load(open(W + '/result.json'))['ops']}
done = [i for i in asked if (RES.get(i) or {}).get('status') == 'applied']; d = lambda i: RES[i].get('detail') or {}
want_w = [i for i in asked if expect[i] is None]; want_r = [i for i in asked if expect[i]]
right_r = [i for i in want_r if RES[i]['status'] != 'applied' and RES[i].get('reason', '').startswith(expect[i])]
named = [i for i in done if set(d(i).get('joined_to', [])) == links[i] - {i} and set(d(i).get('left_open_at_the_moved_end', [])) <= set(d(i).get('joined_to', []))]
odd = {i: (expect[i], RES[i].get('status'), RES[i].get('reason', '')[:90]) for i in asked if (i in want_w and i not in done) or (i in want_r and i not in right_r)}
check('ST1', bool(want_w) and set(done) == set(want_w) and len(right_r) == len(want_r) and len(named) == len(done), f'to_write={len(want_w)} written={len(done)} answer_names_the_joined={len(named)} to_refuse={len(want_r)} refused_by_the_expected_name={len(right_r)} by_name={dict(collections.Counter(expect[i] for i in right_r))} other={odd}')
N = els(W + '/out.json')
def wrong(i, e):   # the fields of a written part that do not read as they must
    s, op = O[i], asked[i]; cl = s['class_name']; ax = 'xyz'.index(op['value']['axis']); L = length(s); dl = (op['value']['factor'] - 1) * L; a, b = ends(s), ends(e)
    mov = 1 if a[1][ax] > a[0][ax] else 0
    moved = [list(q) for q in a]; moved[mov][ax] += dl
    near = lambda u, v: all(abs(u[w][k] - v[w][k]) <= TOL for w in (0, 1) for k in range(3))
    bad = []
    if not (near(b, moved) or near(b, moved[::-1])): bad.append(('ends', 'not the moved ones'))   # the reader may name start and end the other way (by connector order)
    turned = not near(b, moved) and near(b, moved[::-1])
    sa, sb = fld(s), fld(e); want = {}
    want['m_location' + 'XYZ'[ax]] = dl / 2 if ax < 2 else 0.0   # plan centre; in z the location is the bottom, and the low end stays
    want[('m_bboxWidth', 'm_bboxDepth', 'm_bboxHeight')[ax]] = dl
    skip = {f'{PX[cl]}{w}_{k}' for w in ('start', 'end') for k in 'xyz'} | {OX[cl] + 'start', OX[cl] + 'end'}
    for k in sorted(set(sa) | set(sb)):
        if k in skip: continue
        if k not in sa or k not in sb: bad.append((k, 'gone or new')); continue
        x, y = sa[k].get('value'), sb[k].get('value')
        if sa[k].get('kind') == 'float' == sb[k].get('kind'):
            w = want.get(k, 0.0)
            if k == 'm_duct_length': w = dl
            if k == 'm_pipe_run' and ax < 2: w = dl
            if k == 'm_pipe_rise' and ax == 2:
                if abs(abs(y) - (L + dl)) <= TOL: continue
            if abs((y - x) - w) > TOL: bad.append((k, 'by %.6f, wants %.6f' % (y - x, w)))
        elif sa[k] != sb[k]: bad.append((k, 'changed'))
    zs, ze = sorted([num(s, OX[cl] + 'start'), num(s, OX[cl] + 'end')]), sorted([num(e, OX[cl] + 'start'), num(e, OX[cl] + 'end')])
    if abs(ze[0] - zs[0]) > TOL or abs(ze[1] - zs[1] - (dl if ax == 2 else 0)) > TOL: bad.append(('heights above the level', '%s -> %s' % (zs, ze)))
    return bad
par = lambda e: {(p.get('parameter_id'), p.get('level')): p.get('value') for p in e.get('parameters') or []}
DROP = -1140205   # the pipe's pressure drop (friction x length): it MUST change in proportion to the length, the one parameter that may
B, P = collections.Counter(), collections.Counter(); first = {}
for i in done:
    if i not in N: B['absent'] += 1; continue
    w_ = wrong(i, N[i]); B.update(k for k, _ in w_)
    for k, t in w_: first.setdefault(k, (i, t))
    a, b = par(O[i]), par(N[i]); dl = (asked[i]['value']['factor'] - 1) * length(O[i])
    for k in set(a) | set(b):
        x, y = a.get(k), b.get(k)
        drop = k[0] == DROP and isinstance(x, float) and x != 0
        if drop and isinstance(y, float) and abs(y - x * asked[i]['value']['factor']) <= 1e-9 * abs(y): P['pressure drop in proportion'] += 1; continue
        if drop: P[f'parameter {k[0]} not in proportion'] += 1; continue
        if x == y: continue
        f = all(isinstance(v, float) for v in (x, y)); P['moved by the change of length' if f and abs(abs(y - x) - abs(dl)) < TOL else 'same to 1e-6' if f and abs(y - x) < TOL else f'parameter {k[0]} changed'] += 1
badp = {k: v for k, v in P.items() if k.startswith('parameter')}
strip = lambda e: json.dumps({k: v for k, v in e.items() if k != 'byte_range'}, sort_keys=True)
others = [i for i in set(O) | set(N) if i not in set(done) and (i not in O or i not in N or strip(O[i]) != strip(N[i]))]
check('ST2', bool(done) and not B and not badp and not others, f'judged={len(done)} fields_wrong={dict(B)} first={first} parameters={dict(P)} other_elements_that_read_otherwise={len(others)} of {len(O) - len(done)} {others[:6]}')
def part(k):
    return {os.path.basename(p): open(p, 'rb').read() for p in glob.glob(E.get(k, '/nonexistent') + '/**/Partitions_*.decomp', recursive=True)}
def records(b, want):   # owner -> [(kind, body start, size)], as tools/rvt-vault geom.rs frames() reads them
    out = collections.defaultdict(list)
    for w in want:
        key = struct.pack('<Q', w); q = b.find(key)
        while q >= 0:
            for kind, off, low in ((102, 12, 8), (101, 8, 0x70)):
                if q + off + 4 <= len(b):
                    z = struct.unpack_from('<I', b, q + off)[0]; st = q + off + 4
                    if low < z < 4_000_000 and st + z + 4 <= len(b) and struct.unpack_from('<I', b, st + z)[0] == z: out[w].append((kind, st, z))
            q = b.find(key, q + 1)
    return out
B0, BN, BB = part('PS_DUMP_ORIG'), part('PS_DUMP_OUT'), part('PS_DUMP_BACK'); same = lambda x, y: x and set(x) == set(y) and all(len(x[k]) == len(y[k]) for k in x)
def differing(x, y, step=1 << 16):   # positions where two equally long byte strings differ
    for s in range(0, len(x), step):
        if x[s:s + step] != y[s:s + step]:
            for k in range(s, min(len(x), s + step)):
                if x[k] != y[k]: yield k
if not same(B0, BN): say('§W_RVT_PIPE_STRETCH_ST3 no unpacked source and output of one size → INCONCLUSIVE'); thin.append('ST3')
else:
    rec = {k: records(b, done) for k, b in B0.items()}; changed = {k: list(differing(b, BN[k])) for k, b in B0.items()}
    def outside(who):
        n = o = 0
        for k, c in changed.items():
            spans = [(st - (8 if kd == 102 else 0), st - 4, st, st + z) for w in who for kd, st, z in rec[k].get(w, ())]
            for q in c:
                n += 1; o += not any(lo <= q < hi and not (mid <= q < st) for lo, mid, st, hi in spans)
        return n, o
    n, o = outside(done); check('ST3', n > 0 and o == 0, f'bytes changed={n}, outside the records of the {len(done)} parts written={o}')
    n, o = outside(done[1:]); check('RED_c', o > 0, f'one of them not counted: bytes outside={o}')
    if not same(B0, BB): say('§W_RVT_PIPE_STRETCH_ST4 no unpacked file of the stretch back → INCONCLUSIVE'); thin.append('ST4')
    else:
        c = collections.Counter(); back = {r['element_id'] for r in json.load(open(W + '/back_result.json'))['ops'] if r['status'] == 'applied'}
        for k in B0:
            for w in done:
                for kd, st, z in rec[k].get(w, ()):
                    x, y = B0[k][st:st + z], BB[k][st:st + z]; c['records'] += 1; i = 0
                    while i < z:   # a byte that differs belongs to a number that is the same but for its last digits, else it is a fault
                        if x[i] == y[i]: i += 1; continue
                        hit = next((s for s in range(max(0, i - 7), min(i, z - 8) + 1) if abs(struct.unpack_from('<d', x, s)[0] - struct.unpack_from('<d', y, s)[0]) < 1e-9 * max(1.0, abs(struct.unpack_from('<d', x, s)[0])) and (abs(struct.unpack_from('<d', x, s)[0]) > 1e-6 or struct.unpack_from('<d', x, s)[0] == 0.0)), None)   # a 0 that comes back as a rounding residue is the source's 0
                        if hit is None: c['bytes_not_back'] += 1; i += 1
                        else: c['numbers_equal_to_1e-9'] += 1; i = hit + 8
        check('ST4', c['records'] > 0 and not c['bytes_not_back'] and back == set(done), f'stretched back {len(back)} of {len(done)}: {dict(c)}')
red = 0
for i in done:   # the low end moved instead of the high one
    e = json.loads(json.dumps(N[i])); cl = O[i]['class_name']; ax = 'xyz'.index(asked[i]['value']['axis']); a = ends(O[i]); dl = (asked[i]['value']['factor'] - 1) * length(O[i])
    low = 0 if a[1][ax] > a[0][ax] else 1
    for f in e['fields']:
        m = re.fullmatch(PX[cl] + r'(start|end)_([xyz])', f['name'])
        if m: w = ('start', 'end').index(m[1]); k = 'xyz'.index(m[2]); f['value'] = a[w][k] - (dl if w == low and k == ax else 0.0)
    red += bool(wrong(i, e))
check('RED_a', bool(done) and red == len(done), f'the low end moved instead: {red} of {len(done)} read wrong')
if E.get('PS_OLD_RESULT'):
    q = json.load(open(E['PS_OLD_RESULT']))['ops']; k = sum(r['status'] != 'applied' for r in q)
    check('RED_b', k == len(q) > 0, f'the instrument before the change refuses {k} of {len(q)}: {dict(collections.Counter(r.get("reason", "")[:40] for r in q))}')
say(f'§W_RVT_PIPE_STRETCH verdict={"INCONCLUSIVE" if not done or thin else "FAIL " + ",".join(fails) if fails else "PASS"} parts={len(done)} refusals_judged={len(want_r)} revit=not_opened')
sys.exit(2 if not done or thin else 1 if fails else 0)
