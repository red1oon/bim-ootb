#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# ⚠ DO NOT REMOVE — W-RVT-ONE-WRITE. SPEC: bim-ootb prompts/RVT_LANE_LOG.md §RVT-ONE-WRITE. Read the § log after EVERY run; exit 0 is not evidence.
# ISSUE IT EXPOSES: the instrument opened, traced and rewrote the whole .rvt for EVERY moved part. It now writes the moves together. Is the file the one
#   that part by part gave, byte for byte, with the same answer on every line?
#   OW1 the written file = the one of the instrument BEFORE the change (part by part), byte for byte
#   OW2 every result line = that instrument's (status, reason, records written, what moved with it, what it is joined to)
#   OW3 the writes made: one for all the moves (OW_WRITES more say how many are expected when two moves share a record)
#   RED-a one part left out of the change file: the bytes must differ
#   RED-b a writer that refuses the one write of a group: its parts are done one by one, the same file and the same lines
# usage (paths by env): OW_VAULT OW_VAULT_BEFORE OW_SRC OW_DELTA OW_WORK [OW_WRITES=1] [OW_REDS=left_out,refused] [OW_TAG] [RVTIO_NONET RVTMOVE_BIN] witness_rvt_one_write.py
# The three files it writes into OW_WORK are removed once judged (OW_KEEP=1 leaves them).
import copy, hashlib, json, os, re, shutil, subprocess, sys
E = os.environ; HOME = E['HOME']; CACHE = HOME + '/.cache/rvt_bridge'
W = E.get('OW_WORK', ''); SRC = E.get('OW_SRC', ''); DELTA = E.get('OW_DELTA', ''); VAULT = E.get('OW_VAULT', ''); OLD = E.get('OW_VAULT_BEFORE', '')
NONET = E.get('RVTIO_NONET', CACHE + '/work/rvtio_nonet.sh'); MOVE = E.get('RVTMOVE_BIN', CACHE + '/rvtmove-bin4/rvtmove'); TAG = E.get('OW_TAG', '-'); WRITES = int(E.get('OW_WRITES', '1')); REDS = E.get('OW_REDS', 'left_out,refused').split(',')
say = lambda *a: print(*a, flush=True)
lost = [k for k, p in (('OW_SRC', SRC), ('OW_DELTA', DELTA), ('OW_VAULT', VAULT), ('OW_VAULT_BEFORE', OLD), ('RVTIO_NONET', NONET), ('RVTMOVE_BIN', MOVE)) if not (p and os.path.isfile(p))]
if lost or not W:
    say(f'§W_RVT_ONE_WRITE verdict=INCONCLUSIVE set={TAG} missing={lost} work={bool(W)}'); sys.exit(2)
sha = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest() if os.path.isfile(p) else None
fails = []
def check(n, ok, text):
    fails.extend([] if ok else [n]); say(f'§W_RVT_ONE_WRITE_{n} set={TAG} {text} → {"PASS" if ok else "FAIL"}')
def run(name, vault, delta, mover):
    d = f'{W}/{name}'; os.makedirs(d, exist_ok=True)
    for f in ('out.rvt', 'result.json'):
        if os.path.exists(f'{d}/{f}'): os.remove(f'{d}/{f}')
    json.dump(delta, open(f'{d}/delta.json', 'w'))
    if not os.path.exists(f'{d}/src.rvt'): os.symlink(os.path.abspath(SRC), f'{d}/src.rvt')
    p = subprocess.run([vault, '--prove-release', '--apply-file', 'delta.json', 'src.rvt', 'out.rvt', 'result.json', '--rvtio-nonet', NONET, '--rvtmove', mover], cwd=d, capture_output=True, text=True, errors='replace')
    log = p.stdout + p.stderr; open(f'{d}/run.log', 'w').write(log)
    res = json.load(open(f'{d}/result.json')) if os.path.isfile(f'{d}/result.json') else {'ops': []}
    secs = re.search(r'§VAULT_APPLY ops=.* secs=([\d.]+)', log)
    return {'sha': sha(f'{d}/out.rvt'), 'res': res, 'log': log, 'secs': float(secs[1]) if secs else None, 'dir': d}
delta = json.load(open(DELTA)); real = os.path.abspath(MOVE)
a = run('before', OLD, delta, real)
b = run('after', VAULT, delta, real)
done = [r for r in a['res']['ops'] if r['status'] == 'applied']; moved = [r for r in done if r['kind'] == 'move']
refused = {}
for r in a['res']['ops']:
    if r['status'] != 'applied':
        k = re.sub(r'\d+', '#', r.get('reason', ''))[:90]; refused[k] = refused.get(k, 0) + 1
say(f'§W_RVT_ONE_WRITE set={TAG} asked={len(delta["ops"])} applied={len(done)} moves={len(moved)} refused={refused}')
check('OW1', a['sha'] is not None and a['sha'] == b['sha'], f'part_by_part={str(a["sha"])[:16]} one_write={str(b["sha"])[:16]}')
def lines(x): return [{k: v for k, v in r.items()} for r in x['res']['ops']]
def differ(x, y):
    top = [k for k in set(x['res']) | set(y['res']) if k != 'ops' and x['res'].get(k) != y['res'].get(k)]
    p, q = lines(x), lines(y)
    return top, [i for i in range(max(len(p), len(q))) if i >= len(p) or i >= len(q) or p[i] != q[i]]
top, rows = differ(a, b)
check('OW2', bool(lines(a)) and not top and not rows, f'lines={len(lines(b))} lines_that_differ={len(rows)} {rows[:6]} head_fields_that_differ={top}')
tries = lambda x: len(re.findall(r'^§VAULT_GEOM_TRY op=\S+ kind=move ', x['log'], re.M))
ones = re.findall(r'^§VAULT_ONE_WRITE parts=(\d+) records=(\d+) ok=(\w+)', b['log'], re.M)
check('OW3', len(ones) == WRITES and all(o[2] == 'true' for o in ones) and tries(b) == WRITES and tries(a) == len(moved), f'writes: part_by_part={tries(a)} one_write={tries(b)} expected={WRITES} parts_a_write={[int(o[0]) for o in ones]} records={sum(int(o[1]) for o in ones)}')
say(f'§W_RVT_ONE_WRITE_TIME set={TAG} part_by_part={a["secs"]}s one_write={b["secs"]}s')
# RED-a: the last move that was written, left out
if 'left_out' not in REDS:
    say(f'§W_RVT_ONE_WRITE_RED_a set={TAG} not run (OW_REDS)')
elif len(moved) < 2:
    say(f'§W_RVT_ONE_WRITE_RED_a set={TAG} moves_written={len(moved)}: nothing to leave one out of → INCONCLUSIVE')
else:
    last = moved[-1]['i']; less = copy.deepcopy(delta); del less['ops'][last]
    c = run('red_left_out', VAULT, less, real)
    check('RED_a', c['sha'] is not None and c['sha'] != a['sha'], f'element of line {last} left out: file={str(c["sha"])[:16]} differs={c["sha"] != a["sha"]}')
# RED-b: the one write refused
asked = sorted({o['target']['element_id'] for o in delta['ops'] if o['kind'] == 'move'})
shim = f'{W}/refuse_many.py'
open(shim, 'w').write(f'''#!/usr/bin/env python3
# written by witness_rvt_one_write.py: refuses the ONE write of a group (its spec is opm<n>.json) when it holds more than one element asked for;
# the writes of one part (op<n>.json) pass, a wall with what it holds too
import json, os, sys
own = {{e['owner'] for e in json.load(open(sys.argv[3]))['edits']}}
if os.path.basename(sys.argv[3]).startswith('opm') and len(own & {set(asked)!r}) > 1: print('§RVTMOVE refused Test: the one write of a group'); sys.exit(5)
os.execv({real!r}, [{real!r}] + sys.argv[1:])
''')
os.chmod(shim, 0o755)
if 'refused' not in REDS:
    say(f'§W_RVT_ONE_WRITE_RED_b set={TAG} not run (OW_REDS)')
elif len(moved) < 2:
    say(f'§W_RVT_ONE_WRITE_RED_b set={TAG} moves_written={len(moved)}: no write of several elements to refuse → INCONCLUSIVE')
else:
    d = run('red_refused', VAULT, delta, shim); top, rows = differ(a, d)
    failed = len(re.findall(r'^§VAULT_ONE_WRITE .* ok=false', d['log'], re.M))
    check('RED_b', failed >= 1 and d['sha'] == a['sha'] and not top and not rows, f'one_writes_refused={failed} then_parts_written_alone={len(re.findall(r'^§VAULT_GEOM_TRY op=\d+ kind=move ', d['log'], re.M))} file={str(d["sha"])[:16]} lines_that_differ={len(rows)} secs={d["secs"]}')
if not E.get('OW_KEEP'):
    for n in ('before', 'after', 'red_left_out', 'red_refused'):
        for f in ('out.rvt',):
            if os.path.exists(f'{W}/{n}/{f}'): os.remove(f'{W}/{n}/{f}')
vac = len(moved) < 2
say(f'§W_RVT_ONE_WRITE verdict={"FAIL " + ",".join(fails) if fails else "INCONCLUSIVE" if vac else "PASS"} set={TAG} parts={len(moved)} revit=not_opened')
sys.exit(1 if fails else 2 if vac else 0)
