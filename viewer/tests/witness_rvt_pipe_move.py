#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# ⚠ DO NOT REMOVE — W-RVT-PIPE-MOVE. SPEC: bim-ootb prompts/RVT_LANE_LOG.md §RVT-W8-PIPE-DUCT step 2. Read the § log after EVERY run; exit 0 is not evidence.
# ISSUE IT EXPOSES: a pipe or a duct moved in the Modeller could not be written back into the .rvt: the instrument did not find its records, would have left a slanted
#   pipe's ends behind, and would have written over numbers that are no position. Now it is written: does the file read back with THAT part moved, whole, and nothing else changed?
#   PM1 every part asked for is written, and the answer names what it is joined to = the reader's connections
#   PM2 reopened by our reader: its place, its two ends (a pipe's as a pair) and its heights above the level change by the vector (1e-6 ft); every other field and parameter is as before;
#       every OTHER element of the file reads exactly as before
#   PM3 by byte: the written file differs from the source only inside the records (body and checksum) of the parts asked for
#   PM4 moved back by the opposite vector: every number of those records is the source's again (1e-9 ft)
#   RED-a one end left where it was: the judge of PM2 must read FAIL;  RED-b the instrument before the change refuses each part
# One part a group: class, shape, lie (x, y, slanted in plan, upright, sloped), tapped or not: the owner's rule for this lane. Revit has not judged: only it can say what it does with the open joints.
# It starts no reader itself. usage, the paths by env:  PM_WORK PM_SRC PM_SRC_IFC PM_SRC_JSON  witness_rvt_pipe_move.py plan -> PM_WORK/delta.json
#   rvt-vault --prove-release --apply-file delta.json src.rvt out.rvt result.json …;  witness_rvt_pipe_move.py back -> back.json;  the same onto out.rvt -> back.rvt back_result.json
#   rvt-elements out.rvt > out.json;  rvt-dump of the three (PM_DUMP_ORIG, PM_DUMP_OUT, PM_DUMP_BACK);  witness_rvt_pipe_move.py judge   (PM_OLD_RESULT = the answer of the instrument before; PM_SHARD=k/K a share of the groups, PM_ONLY='<group>' one of them)
import collections, glob, hashlib, json, os, re, struct, sys, zlib
import numpy as np
E = os.environ; W = E['PM_WORK']; D = (1.25, -0.75, 0.5); TOL = 1e-6
say = lambda *a: print(*a, flush=True)
def els(p):
    x = json.load(open(p)); x = x.get('elements', x) if isinstance(x, dict) else x; return {e['id']: e for e in x}
val = lambda f: {k: v for k, v in f.items() if k not in ('name', 'size', 'signed', 'tag')}
fld = lambda e: {f['name']: val(f) for f in e['fields']}
PX = {'Pipe': 'm_pipe_axis_', 'Duct': 'm_duct_'}; OX = {'Pipe': 'm_pipe_offset_', 'Duct': 'm_duct_offset_'}
def moves(cl):   # field -> the shift it must show
    m = {'m_location' + a.upper(): D[k] for k, a in enumerate('xyz')}
    for w in ('start', 'end'):
        m.update({f'{PX[cl]}{w}_{a}': D[k] for k, a in enumerate('xyz')}); m[OX[cl] + w] = D[2]
    return m
O = els(E['PM_SRC_JSON'])
def ends(e): f = fld(e); return [[f[f'{PX[e["class_name"]]}{w}_{a}']['value'] for a in 'xyz'] for w in ('start', 'end')]
def group(e):
    f = fld(e); a, b = ends(e); d = [abs(b[k] - a[k]) for k in range(3)]; z = lambda v: v < 1e-6
    lie = 'upright' if z(d[0]) and z(d[1]) else ('sloped ' if not z(d[2]) else '') + ('x' if z(d[1]) else 'y' if z(d[0]) else 'slanted')
    return (e['class_name'], (f.get('m_duct_shape') or {}).get('value', 'ROUND'), lie, 'tapped' if 'm_connector_2_element' in f else 'plain')
def near(e):   # so near the project's zero that the spec has it refused (near_origin): its box reaches numbers of its own length
    q = np.array(ends(e)); L = max(1.0, float(np.linalg.norm(q[1] - q[0]))); r = max(v['value'] for k, v in fld(e).items() if k in ('m_curve_width', 'm_curve_height', 'm_pipe_record_outer_diameter')) / 2
    return bool((q.min(0) - r <= L).all() and (q.max(0) + r >= -L).all())
joined = lambda e: {v['id'] for k, v in fld(e).items() if re.fullmatch(r'm_connector_\d+_element', k)}
if sys.argv[1:] == ['plan']:
    gid = {}
    for line in open(E['PM_SRC_IFC'], encoding='utf-8', errors='replace'):
        m = re.match(r"#\d+=IFC[A-Z]+\('([^']{22})'.*,'(\d+)'(?:,\.\w+\.|,\$)*\);", line)
        if m: gid.setdefault(int(m[2]), m[1])
    G = collections.OrderedDict(); n = 0
    for i, e in sorted(O.items()):
        if e['class_name'] in PX:
            n += 1
            if i in gid and (group(e) not in G or near(O[G[group(e)]]) and not near(e)): G[group(e)] = i
    if E.get('PM_ONLY'): G = {g: i for g, i in G.items() if ' '.join(g) == E['PM_ONLY']}
    k, K = map(int, E.get('PM_SHARD', '0/1').split('/')); pop = sorted(G.values())[k::K]   # a share of the groups: shares run side by side
    json.dump({'format': 'bimootb.rvtdelta', 'version': 2, 'source': {'sha256': hashlib.sha256(open(E['PM_SRC'], 'rb').read()).hexdigest()}, 'made': {'app': 'W-RVT-PIPE-MOVE'}, 'frame': {'fit': 'median_shift', 'refs': []}, 'not_applied_here': [],
               'ops': [{'kind': 'move', 'target': {'element_id': i, 'global_id': gid[i], 'class': 'IfcPipeSegment' if O[i]['class_name'] == 'Pipe' else 'IfcDuctSegment'}, 'value': dict(zip(('kind', 'dx', 'dy', 'dz'), ('vector_ft',) + D)), 'expect': {},
                        'provenance': {'source': 'W-RVT-PIPE-MOVE'}} for i in pop]}, open(W + '/delta.json', 'w'))
    say(f'§W_RVT_PIPE_MOVE plan parts={n} groups={len(G)} asked={len(pop)}')
    for g, i in G.items(): say('   ', i, *g)
    sys.exit(0)
delta = json.load(open(W + '/delta.json')); pop = [o['target']['element_id'] for o in delta['ops']]
if sys.argv[1:] == ['back']:
    delta['source']['sha256'] = hashlib.sha256(open(W + '/out.rvt', 'rb').read()).hexdigest()
    for o in delta['ops']: o['value'].update(dx=-D[0], dy=-D[1], dz=-D[2])
    json.dump(delta, open(W + '/back.json', 'w')); sys.exit(0)
fails, thin = [], []
def check(n, ok, text):
    fails.extend([] if ok else [n]); say(f'§W_RVT_PIPE_MOVE_{n} {text} → {"PASS" if ok else "FAIL"}')
R = {r['element_id']: r for r in json.load(open(W + '/result.json'))['ops']}
done = [i for i in pop if (R.get(i) or {}).get('status') == 'applied']; d = lambda r: r.get('detail') or {}
named = [i for i in done if set(d(R[i]).get('joined_to', [])) == joined(O[i])]
why = collections.Counter(re.sub(r'\d+', '#', R[i].get('reason', ''))[:110] for i in pop if i in R and i not in done)
must = [i for i in pop if near(O[i])]; right = [i for i in must if R[i].get('reason', '').startswith('near_origin')]
check('PM1', bool(pop) and len(must) == len(right) and len(done) == len(pop) - len(must) == len(named), f'asked={len(pop)} written={len(done)} answer_names_the_joined={len(named)} at_the_projects_zero_refused_by_name={len(right)} of {len(must)} all_refusals={dict(why)}')
N = els(W + '/out.json')
def wrong(i, e):   # (field, what it is) of a moved part that does not read as it must
    a, b, m = fld(O[i]), fld(e), moves(O[i]['class_name']); bad = []
    if O[i]['class_name'] == 'Pipe':   # the reader names a pipe's ends by the order it meets connection points in, a neighbour's included (rvt-rs partition_pipe_axes.rs same_ends: either order is one pipe)
        p, q = ends(O[i]), ends(e); off = lambda u, v: max(abs(v[w][k] - u[w][k] - D[k]) for w in (0, 1) for k in range(3))
        if off(p, q) > TOL and off(p, q[::-1]) <= TOL:
            TURN.add(i); b = dict(b)
            for k in 'xyz': S, T = f'm_pipe_axis_start_{k}', f'm_pipe_axis_end_{k}'; b[S], b[T] = b[T], b[S]
    for k in sorted(set(a) | set(b)):
        if k not in a or k not in b: bad.append((k, 'gone or new')); continue
        x, y = a[k].get('value'), b[k].get('value')
        if a[k].get('kind') == 'float' == b[k].get('kind'):
            if not abs((y - x) - m.get(k, 0.0)) <= TOL: bad.append((k, 'did not move' if k in m and abs(y - x) < TOL else 'by %.6f' % (y - x)))
        elif a[k] != b[k]: bad.append((k, 'changed'))
    return bad
par = lambda e: {(p.get('parameter_id'), p.get('level')): p.get('value') for p in e.get('parameters') or []}
B, P, TURN = collections.Counter(), collections.Counter(), set()
for i in done:
    if i not in N: B['absent'] += 1; continue
    B.update(wrong(i, N[i])); a, b = par(O[i]), par(N[i])
    for k in set(a) | set(b):
        x, y = a.get(k), b.get(k)
        if x == y: continue
        f = all(isinstance(v, float) for v in (x, y)); P['height: moved by the vector\'s z' if f and abs(y - x - D[2]) < TOL else 'same to 1e-6' if f and abs(y - x) < TOL else f'parameter {k[0]} changed'] += 1
badp = {k: v for k, v in P.items() if k.startswith('parameter')}
strip = lambda e: json.dumps({k: v for k, v in e.items() if k != 'byte_range'}, sort_keys=True)
others = [i for i in set(O) | set(N) if i not in set(done) and (i not in O or i not in N or strip(O[i]) != strip(N[i]))]
oc = collections.Counter((O.get(i) or N.get(i))['class_name'] for i in others)
check('PM2', bool(done) and not B and not badp and not others, f'judged={len(done)} fields_wrong={dict(B)} ends_the_reader_names_the_other_way={len(TURN)} parameters={dict(P)} other_elements_that_read_otherwise={len(others)} of {len(O) - len(done)} {dict(oc)} {others[:6]}')
def part(k, stem=None):
    f = {os.path.basename(p): p for p in glob.glob(E.get(k, '/nonexistent') + '/**/Partitions_*.decomp', recursive=True)}; return {n: open(p, 'rb').read() for n, p in f.items()}
def records(b, want):   # owner -> [(kind, body start, size)], as tools/rvt-vault geom.rs frames() reads them
    keys = np.array(sorted(want), '<u8'); out = collections.defaultdict(list)
    for ph in range(8):
        v = np.frombuffer(b, '<u8', max(0, (len(b) - ph) // 8), ph) if len(b) > 8 else np.zeros(0, '<u8')
        for i in np.flatnonzero(np.isin(v, keys)):
            q = int(ph + 8 * i)
            for kind, off, low in ((102, 12, 8), (101, 8, 0x70)):
                if q + off + 4 > len(b): continue
                z = struct.unpack_from('<I', b, q + off)[0]; st = q + off + 4
                if low < z < 4_000_000 and st + z + 4 <= len(b) and struct.unpack_from('<I', b, st + z)[0] == z: out[int(v[i])].append((kind, st, z))
    return out
B0, BN, BB = part('PM_DUMP_ORIG'), part('PM_DUMP_OUT'), part('PM_DUMP_BACK'); same = lambda x, y: x and set(x) == set(y) and all(len(x[k]) == len(y[k]) for k in x)
if not same(B0, BN): say('§W_RVT_PIPE_MOVE_PM3 no unpacked source and output of one size → INCONCLUSIVE'); thin.append('PM3')
else:
    rec = {k: records(b, done) for k, b in B0.items()}
    def outside(who):
        n = o = 0
        for k in B0:
            c = np.flatnonzero(np.frombuffer(B0[k], 'u1') != np.frombuffer(BN[k], 'u1')); m = np.ones(len(c), bool)
            for w in who:
                for kd, st, z in rec[k].get(w, ()): m &= ~((c >= st - (8 if kd == 102 else 0)) & (c < st + z) & ~((c >= st - 4) & (c < st)))
            n += len(c); o += int(m.sum())
        return n, o
    n, o = outside(done); check('PM3', n > 0 and o == 0, f'bytes changed={n}, outside the records of the {len(done)} parts asked for={o}')
    n, o = outside(done[1:]); check('RED_c', o > 0, f'one of them not asked for: bytes outside={o}')
    if not same(B0, BB): say('§W_RVT_PIPE_MOVE_PM4 no unpacked file of the move back → INCONCLUSIVE'); thin.append('PM4')
    else:
        c = collections.Counter(); back = {r['element_id'] for r in json.load(open(W + '/back_result.json'))['ops'] if r['status'] == 'applied'}
        for k in B0:
            for w in done:
                for kd, st, z in rec[k].get(w, ()):
                    x, y = B0[k][st:st + z], BB[k][st:st + z]; c['records'] += 1; i = 0
                    while i < z:   # a byte that differs belongs to a number that is the same but for its last digits, else it is a fault
                        if x[i] == y[i]: i += 1; continue
                        hit = next((s for s in range(max(0, i - 7), min(i, z - 8) + 1) if abs(struct.unpack_from('<d', x, s)[0] - struct.unpack_from('<d', y, s)[0]) < 1e-9 and abs(struct.unpack_from('<d', x, s)[0]) > 1e-3), None)
                        if hit is None: c['bytes_not_back'] += 1; i += 1
                        else: c['numbers_equal_to_1e-9'] += 1; i = hit + 8
        check('PM4', c['records'] > 0 and not c['bytes_not_back'] and back == set(done), f'moved back {len(back)} of {len(done)}: {dict(c)}')
red = 0
for i in done:
    e = json.loads(json.dumps(N[i])); f0 = fld(O[i])
    for f in e['fields']:
        if re.fullmatch(PX[O[i]['class_name']] + 'end_[xyz]', f['name']): f['value'] = f0[f['name']]['value']
    red += bool(wrong(i, e))
check('RED_a', done and red == len(done), f'one end left where it was: {red} of {len(done)} read wrong')
if E.get('PM_OLD_RESULT'):
    q = json.load(open(E['PM_OLD_RESULT']))['ops']; k = sum(r['status'] != 'applied' for r in q)
    check('RED_b', k == len(q) > 0, f'the instrument before the change refuses {k} of {len(q)}: {dict(collections.Counter(re.sub(chr(92) + "d+", "#", r.get("reason", ""))[:60] for r in q))}')
say(f'§W_RVT_PIPE_MOVE verdict={"INCONCLUSIVE" if not done or thin else "FAIL " + ",".join(fails) if fails else "PASS"} parts={len(done)} groups={dict(collections.Counter(" ".join(group(O[i])) for i in done))}')
sys.exit(2 if not done or thin else 1 if fails else 0)
