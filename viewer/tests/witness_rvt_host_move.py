#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# ⚠ DO NOT REMOVE — W-RVT-HOST-MOVE. SPEC: bim-ootb prompts/RVT_LANE_LOG.md §RVT-W6-WALL-WITH-OPENINGS. Read the § log after EVERY run; exit 0 is not evidence.
# ISSUE IT EXPOSES: the instrument refused to move a wall that holds a door or a window; now the wall takes them with it as one write. Do the wall AND each of
#   its openings then read back changed exactly as in REVIT'S OWN file (original_resaved -> moved_big: Revit 2026.1, select-all, +6 ft X), and nothing else?
#   HM1 every wall asked for is applied and the answer names what moved with it = what the reader says the wall hosts
#   HM2 by field: every float field of each opening, and the wall's own line (m_wall_axis_*), change as Revit changed them (1e-6 ft). The other fields of
#       a wall (centre, box, trims, cutback, reach) are worked out by the reader from the wall AND its neighbours; Revit moved the neighbours too, so they are
#       counted apart, never judged (the rule of 2026-12-19: a wall's move is judged on its line)
#   HM3 by byte: the written file differs from the source only inside the records (body and checksum) of the elements asked for: no byte of any other element
#   HM4 by byte: every number we shifted, Revit shifted; every point of Revit's inside the wall's own box, and every one of an opening's, is shifted in
#       ours; what is left is off this wall (a neighbour's point), counted
#   RED-a the judge on "the wall moved, its openings left behind" must read FAIL; RED-b the instrument before the change must refuse (hosts_others)
# HM_PLAIN=1: walls that hold nothing. One wall per group (type, what it hosts, direction): the owner's rule for this lane; HM_ALL=1 takes every hosting wall.
# It starts no reader itself. usage (three capped commands, the paths by env):  witness_rvt_host_move.py plan  -> HM_WORK/delta.json
#   then  rvt-vault --prove-release --apply-file delta.json src.rvt out.rvt result.json …,  rvt-elements out.rvt > out.json,  rvt-dump of source, out and Revit's moved file
#   (HM_DUMP_ORIG, HM_DUMP_OUT, HM_DUMP_REVIT) ;  then  witness_rvt_host_move.py judge
import collections, glob, hashlib, json, os, re, struct, sys, zlib
import numpy as np
E = os.environ; W = E['HM_WORK']; D = 6.0; TOL = 1e-6; LINE = re.compile('^m_wall_axis_(start|end)_[xy]$')
def els(p):
    x = json.load(open(p)); x = x.get('elements', x) if isinstance(x, dict) else x; return {e['id']: e for e in x}
def flo(e): return {f['name']: f['value'] for f in e.get('fields', []) if f.get('kind') == 'float'}
def host(e): return (e.get('typed') or {}).get('host_id')
say = lambda *a: print(*a, flush=True)
O = els(E['HM_ORIG_JSON']); M = els(E['HM_REVIT_JSON'])
H = collections.defaultdict(set)
for i, e in O.items():
    if host(e) is not None: H[host(e)].add(i)
def closure(w):
    out, todo = set(), [w]
    while todo:
        for i in H.get(todo.pop(), ()):
            if i not in out and i != w: out.add(i); todo.append(i)
    return out
PLAIN = bool(E.get('HM_PLAIN'))   # the same judge on walls that hold nothing: their neighbours' points stay too
walls = sorted(w for w in (O if PLAIN else H) if w in O and w in M and O[w]['class_name'] == 'Wall' and (w in H) != PLAIN)
def group(w):
    f = {x['name']: x for x in O[w]['fields']}; v = flo(O[w])
    dx, dy = (abs(v.get('m_wall_axis_end_' + a, 0) - v.get('m_wall_axis_start_' + a, 0)) for a in 'xy')
    return ((f.get('m_type_id') or {}).get('id'), tuple(sorted(collections.Counter(O[i]['class_name'] for i in closure(w)).items())), 'x' if dy < 1e-6 else 'y' if dx < 1e-6 else 'slanted')
G = collections.OrderedDict()
for w in walls: G.setdefault(group(w), w)
pop = walls if E.get('HM_ALL') else sorted(G.values())
if sys.argv[1:] == ['plan']:
    sha = hashlib.sha256(open(E['HM_SRC'], 'rb').read()).hexdigest()
    gid = {}
    for line in open(E['HM_SRC_IFC'], encoding='utf-8', errors='replace'):
        m = re.match(r"#\d+=IFC(WALL|WALLSTANDARDCASE)\('([^']{22})'.*,'(\d+)'(?:,\.\w+\.|,\$)?\);", line)
        if m: gid[int(m[3])] = m[2]
    json.dump({'format': 'bimootb.rvtdelta', 'version': 2, 'source': {'sha256': sha}, 'made': {'app': 'W-RVT-HOST-MOVE'}, 'frame': {'fit': 'median_shift', 'refs': []}, 'not_applied_here': [],
               'ops': [{'kind': 'move', 'target': {'element_id': w, 'global_id': gid.get(w), 'class': 'IfcWall'}, 'value': {'kind': 'vector_ft', 'dx': D, 'dy': 0.0, 'dz': 0.0}, 'expect': {},
                        'provenance': {'source': 'W-RVT-HOST-MOVE'}} for w in pop]}, open(W + '/delta.json', 'w'))
    say(f'§W_RVT_HOST_MOVE plan hosting_walls={len(walls)} groups={len(G)} asked={len(pop)} with_global_id={sum(w in gid for w in pop)} hosted={sum(len(closure(w)) for w in pop)}'); sys.exit(0)
N = els(W + '/out.json'); R = {r['element_id']: r for r in json.load(open(W + '/result.json'))['ops']}
fails, judged = [], 0
def check(n, ok, text):
    fails.extend([] if ok else [n]); say(f'§W_RVT_HOST_MOVE_{n} {text} → {"PASS" if ok else "FAIL"}')
done = [w for w in pop if (R.get(w) or {}).get('status') == 'applied']
named = [w for w in done if set((R[w].get('detail') or R[w]).get('moved_with') or []) == closure(w)]
why = collections.Counter(re.sub(r'\d+', '#', R[w].get('reason', ''))[:90] for w in pop if w in R and w not in done)
check('HM1', len(done) == len(pop) and len(named) == len(pop), f'asked={len(pop)} applied={len(done)} answer_names_the_hosted={len(named)} refused={dict(why)}')
def off(i, new):   # fields that did not change as Revit changed them
    o, m, n = flo(O[i]), flo(M[i]), flo(new[i]); return [k for k in o if abs((m.get(k, o[k]) - o[k]) - (n.get(k, float('nan')) - o[k])) > TOL or k not in n]
def verdict(new):
    c = collections.Counter(); bad = collections.Counter(); join = collections.Counter()
    for w in done:
        for i in {w} | closure(w):
            if i not in new or i not in M: c['absent'] += 1; continue
            t = O[i]['class_name']; c[t] += 1
            for k in off(i, new): (bad if t != 'Wall' or LINE.match(k) else join)[(t, k)] += 1
    return c, bad, join
c, bad, join = verdict(N); judged = sum(v for k, v in c.items() if k != 'absent')
check('HM2', judged > 0 and not bad and not c['absent'], f'judged={dict(c)} fields_not_as_Revit={dict(bad)} | worked out with the neighbours, which stayed, not judged: {dict(join)}')
def part(d):
    f = glob.glob(d + '/**/Partitions_*.decomp', recursive=True); return open(f[0], 'rb').read() if len(f) == 1 else None
def records(b, want):   # owner -> [(kind, body start, size)]: the framed records of these elements, as tools/rvt-vault geom.rs frames() reads them
    keys = np.array(sorted(want), '<u8'); out = collections.defaultdict(list)
    for ph in range(8):
        v = np.frombuffer(b, '<u8', (len(b) - ph) // 8, ph); at = np.searchsorted(keys, v); at[at == len(keys)] = 0
        for i in np.flatnonzero(keys[at] == v):
            q = int(ph + 8 * i)
            for kind, off, low in ((102, 12, 8), (101, 8, 0x70)):
                if q + off + 4 > len(b): continue
                z = struct.unpack_from('<I', b, q + off)[0]; st = q + off + 4
                if low < z < 4_000_000 and st + z + 4 <= len(b) and struct.unpack_from('<I', b, st + z)[0] == z: out[int(v[i])].append((kind, st, z))
    return {k: sorted(v, key=lambda t: t[1]) for k, v in out.items()}
def shifted(x, y):
    o = set()
    with np.errstate(all='ignore'):
        for ph in range(8):
            n = (len(x) - ph) // 8; u, v = np.frombuffer(x, '<f8', n, ph), np.frombuffer(y, '<f8', n, ph)
            o |= {int(ph + 8 * i) for i in np.flatnonzero((np.abs(v - u - D) < 1e-9) & (np.abs(u) < 1e6) & (np.abs(u) > 1e-6))}
    return o
mine = {i for w in done for i in {w} | closure(w)}
B0, BN, BR = (part(E[k]) if E.get(k) else None for k in ('HM_DUMP_ORIG', 'HM_DUMP_OUT', 'HM_DUMP_REVIT'))
def outside(b, rec):   # bytes that differ from the source outside these records
    d = np.flatnonzero(np.frombuffer(b, 'u1') != np.frombuffer(B0, 'u1')); m = np.ones(len(d), bool)
    for v in rec.values():
        for k, st, z in v: m &= ~((d >= st - (8 if k == 102 else 0)) & (d < st + z) & ~((d >= st - 4) & (d < st)))   # the body, and the checksum four bytes before its size
    return len(d), int(m.sum())
if B0 is None or BN is None or len(B0) != len(BN):
    say(f'§W_RVT_HOST_MOVE_HM3 no unpacked source and output of one size → INCONCLUSIVE'); judged = 0
else:
    R0 = records(B0, mine); n, out_ = outside(BN, R0); ck = [struct.unpack_from('<I', b, st - 8)[0] == zlib.adler32(b[st:st + z]) for b in (B0, BN) for v in R0.values() for k, st, z in v if k == 102]
    check('HM3', n > 0 and out_ == 0 and ck and all(ck), f'bytes changed={n}, outside the records of the {len(mine)} elements asked for={out_}; record checksums right (Adler-32, before and after)={sum(ck)} of {len(ck)}')
    one = min(mine); n, out_ = outside(BN, {k: v for k, v in R0.items() if k != one}); check('RED_c', out_ > 0, f'one of them not asked for: bytes outside={out_}')
if B0 is None or BN is None or BR is None:
    say('§W_RVT_HOST_MOVE_HM4 no unpacked file of Revit\'s own move → INCONCLUSIVE'); judged = 0
else:
    RN, RR = records(BN, mine), records(BR, mine); C = collections.Counter(); own = []
    big = lambda q: [t for t in q if t[0] == 102 and t[2] > 200]
    for i in sorted(mine):
        f = flo(O[i]); hd = [t for t in R0[i] if t[0] == 101]; box = struct.unpack_from('<6d', B0, hd[-1][1] + 0x58 - 12)
        for _, st, z in big(R0[i]):
            x = B0[st:st + z]; best = lambda b, L: max((shifted(x, b[t:t + z]) for _, t, q in big(L) if q == z), key=len, default=None)
            us, rv = best(BN, RN[i]), best(BR, RR.get(i, []))
            if us is None or rv is None: C['records_Revit_wrote_at_another_size_not_judged'] += 1; continue
            C['Revit_shifted'] += len(rv); C['we_shifted'] += len(us); C['we_alone'] += len(us - rv)
            for o in rv - us:
                q = struct.unpack_from('<3d', x, o) if o + 24 <= z else (1e9,) * 3
                k = 'left_though_its_own' if i not in done or all(box[a] - 1e-6 <= q[a] <= box[a + 3] + 1e-6 for a in range(3)) else 'left_off_this_wall'; C[k] += 1
    check('HM4', C['we_shifted'] > 0 and not (C['we_alone'] or C['left_though_its_own']), str(dict(C))); partial = C['records_Revit_wrote_at_another_size_not_judged']
left = dict(N); left.update({w: O[w] for w in done if PLAIN}); left.update({i: O[i] for w in done for i in closure(w)})
_, b2, _ = verdict(left); red = len(b2) > 0
check('RED_a', red, f'{"the walls themselves" if PLAIN else "openings"} left behind: fields_not_as_Revit={sum(b2.values())}')
if E.get('HM_OLD_RESULT'):
    q = json.load(open(E['HM_OLD_RESULT']))['ops']; k = sum(r['status'] != 'applied' and 'hosts_others' in r.get('reason', '') for r in q)
    check('RED_b', k == len(q) > 0, f'the instrument before the change refuses {k} of {len(q)}')
say(f'§W_RVT_HOST_MOVE verdict={"INCONCLUSIVE" if not judged else "FAIL " + ",".join(fails) if fails else "PASS" + (f" (partial: {partial} record not judged by number)" if partial else "")} walls={len(done)} elements={judged}')
sys.exit(2 if not judged else 1 if fails else 0)
