#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# ⚠ DO NOT REMOVE — W-RVT-LEVEL-SLOT. SPEC: bim-ootb prompts/RVT_LANE.md §RVT-PIN-CAF4E529 (piece P-E). Read the § log after EVERY run; exit 0 is not evidence.
# Implementing RVT_LANE.md §RVT-PIN-CAF4E529 P-E — Witness: W-RVT-LEVEL-SLOT
# ISSUE IT EXPOSES: a file with a Level that holds -3 in the last of the seven slots before its name read NO storeys at all, so no grid either
#   (rvt-rs at the pin, unpatched: 0 of the 14 storeys of a public Autodesk architecture sample). Patch rvt-rs-0009 reads such a Level. Are the
#   storeys then Revit's own, and does nothing move in a file without such a Level? A wrong answer shows as a storey Revit's export does not
#   have, a storey missing, a grid axis short, or another IFC text on a file that already had its storeys.
#   LS0 patch 0009 is in the repo's patch set; the patches, in order onto the pin, give the pinned tree; the tab's wasm was built from this set
#   LS1 the file with such Levels: as many storeys as stated, one to one with Revit's own export by name AND elevation (1 mm), none extra, none
#       missing; as many grids and grid axes as Revit's
#   LS2 files without such a Level: the IFC text equals the unpatched reader's but for the two stamps a reader writes at run time
#   RED (each must read FAIL through the same judge, else nothing here is evidence):
#       LS1 the unpatched reader's output; one storey renamed; one storey 10 mm off; one axis less        LS2 one digit changed in one entity line
# NO-OP, VACUOUS and WRONG are all sayable: a Revit export without storeys or with another count than stated, an output cut short, a pair with no
#   storey in it, or a pair that is one and the same run (equal stamps) = INCONCLUSIVE, never PASS.
# Private inputs by ENV path, never committed; names never reach the log (labels do); counts only.
# usage: LS_SLOT="label=/patched.ifc|/unpatched.ifc|/revit.ifc|STOREYS|AXES;…"  LS_SAME="label=/unpatched.ifc|/patched.ifc;…"
#        [LS_TREE=/patched reader source]  [LS_WORK=dir outside the repo]  python3 viewer/tests/witness_rvt_level_slot.py
# This witness starts no reader: every .rvt run is its own capped command, made before it.
import os, sys, re, hashlib, itertools, subprocess, tempfile

E = os.environ
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MM = 1e-3                                       # metres


class Log:
    """The § lines and the verdict. W-RVT-DEVICE-CATEGORIES uses it too."""
    def __init__(self, tag, short, work):
        os.makedirs(work, exist_ok=True)
        self.tag, self.short, self.out = tag, short, open(os.path.join(work, 'witness_rvt_%s.log' % tag.lower()), 'w')
        self.fails, self.partial, self.judged = [], [], []

    def line(self, s):
        print(s, flush=True); self.out.write(s + '\n'); self.out.flush()

    def claim(self, claim, lab, text, verdict):
        """verdict: PASS, FAIL or INCONCLUSIVE."""
        self.line('§W_RVT_%s_%s file=%s %s → %s' % (self.tag, claim, lab, text, verdict)); key = '%s_%s' % (claim, lab)
        if verdict == 'INCONCLUSIVE': self.partial.append(key); return
        self.judged.append(key)
        if verdict != 'PASS': self.fails.append(key)

    def red(self, claim, lab, what, text, verdict):
        ok = verdict == 'FAIL'; key = '%s_RED_%s' % (claim, lab)
        self.line('§W_RVT_%s_%s_RED file=%s %s: %s ; judge reads %s → %s' % (self.tag, claim, lab, what, text, verdict,
                  'RED AS EXPECTED' if ok else 'INCONCLUSIVE' if verdict == 'INCONCLUSIVE' else 'NO RED (the judge cannot fail here: nothing above is evidence)'))
        if verdict == 'INCONCLUSIVE': self.partial.append(key); return
        self.judged.append(key)
        if not ok: self.fails.append(key)

    def absent(self, claim, why):
        self.line('§W_RVT_%s_%s INCONCLUSIVE %s' % (self.tag, claim, why)); self.partial.append(claim)

    def end(self, core):
        """core: the claim names without which there is no verdict."""
        lacking = [c for c in core if not any(j.startswith(c + '_') and '_RED_' not in j for j in self.judged) or not any(j.startswith(c + '_RED_') for j in self.judged)]
        v = 'FAIL ' + ','.join(self.fails) if self.fails else 'INCONCLUSIVE (not judged, or no red: %s)' % ','.join(lacking) if lacking else \
            'PASS (partial; not judged: %s)' % ', '.join(self.partial) if self.partial else 'PASS'
        self.line('§W_RVT_%s verdict=%s judged=%s' % (self.tag, v, ','.join(self.judged)))
        return 1 if self.fails else 2 if lacking else 0


def specs(v, n):
    """'label=a|b|c;…' -> [(label, [a, b, c])], each with n parts."""
    out = []
    for x in (v or '').split(';'):
        if not x.strip(): continue
        lab, _, rest = x.strip().partition('='); p = rest.split('|')
        if len(p) != n: sys.exit('bad entry for %s: %d parts, %d wanted' % (lab, len(p), n))
        out.append((lab, p))
    return out


def missing(*paths): return sum(not os.path.exists(p) for p in paths)


def whole(path):
    """An IFC file that was written to its end."""
    with open(path, 'rb') as f:
        f.seek(max(0, os.path.getsize(path) - 200)); return b'END-ISO-10303-21' in f.read()


def patch_set(L, claim, number, tree):
    """The patch is in the repo's set, the set gives the pinned tree, and the tab's wasm was built from the set."""
    P = os.path.join(ROOT, 'tools/rvt-readers/patches'); names = sorted(f for f in os.listdir(P) if re.match(r'rvt-rs-\d+.*\.patch$', f)); files = [os.path.join(P, f) for f in names]
    pin = (re.search(r'PIN=([0-9a-f]{40})', open(os.path.join(ROOT, 'tools/rvt-readers/patch_rvt_rs.sh')).read()) or [0, ''])[1]
    has = any(f.startswith('rvt-rs-%s-' % number) for f in names); sha = lambda b: hashlib.sha256(b).hexdigest()
    rec = open(os.path.join(P, 'rvt_bg.wasm.sha256')).read().split(); wasm = sha(open(os.path.join(ROOT, 'viewer/lib/rvt-0.29.0/rvt_bg.wasm'), 'rb').read())
    now = sha(b''.join(open(f, 'rb').read() for f in files))[:16]; was = next((x[8:] for x in rec if x.startswith('patches=')), '')
    L.claim(claim, 'patch_set', 'patches=%s patch_%s_in_set=%s ; tab wasm=%s recorded=%s ; set now=%s when built=%s' % (','.join(f[7:11] for f in names), number, has, wasm[:12], rec[0][:12], now, was),
            'PASS' if has and rec[0] == wasm and now == was else 'FAIL')
    tree = tree or os.path.join(ROOT, 'tools/rvt-readers/src/rvt-rs-patched')
    if not os.path.exists(os.path.join(tree, '.git')): return L.absent(claim + '_tree', 'no patched tree (run tools/rvt-readers/patch_rvt_rs.sh, or name one)')
    with tempfile.TemporaryDirectory() as t:                       # a scratch index: the tree itself is only read
        g = lambda *a: subprocess.run(['git', '-C', tree] + list(a), capture_output=True, text=True, env=dict(os.environ, GIT_INDEX_FILE=os.path.join(t, 'index'), GIT_OBJECT_DIRECTORY=t,
                                      GIT_ALTERNATE_OBJECT_DIRECTORIES=objects))
        objects = subprocess.run(['git', '-C', tree, 'rev-parse', '--path-format=absolute', '--git-path', 'objects'], capture_output=True, text=True).stdout.strip()
        head = g('rev-parse', 'HEAD').stdout.strip()
        same = g('read-tree', 'HEAD').returncode == 0 and all(g('apply', '--cached', f).returncode == 0 for f in files) and g('diff', '--quiet').returncode == 0
    L.claim(claim, 'tree', 'head=%s pin=%s the_patches_in_order_onto_the_pin_give_this_tree=%s' % (head[:12], pin[:12], same), 'PASS' if head == pin and same else 'FAIL')


def read(path):
    import ifcopenshell, ifcopenshell.util.unit as U
    f = ifcopenshell.open(path); k = U.calculate_unit_scale(f)
    return dict(storeys=[(s.Name or '', (s.Elevation or 0.0) * k) for s in f.by_type('IfcBuildingStorey')], axes=len(f.by_type('IfcGridAxis')), grids=len(f.by_type('IfcGrid')))


def judge_storeys(o, r, storeys, axes):
    left = list(r['storeys']); extra = 0
    for s in o['storeys']:                                         # one to one, by name and elevation
        t = next((t for t in left if t[0] == s[0] and abs(t[1] - s[1]) <= MM), None)
        if t is None: extra += 1
        else: left.remove(t)
    text = 'storeys ours=%d Revit=%d stated=%d same_name_and_elevation=%d ours_not_Revit=%d Revit_not_ours=%d ; grid_axes ours=%d Revit=%d stated=%d ; grids ours=%d Revit=%d' % (
        len(o['storeys']), len(r['storeys']), storeys, len(o['storeys']) - extra, extra, len(left), o['axes'], r['axes'], axes, o['grids'], r['grids'])
    if not r['storeys'] or len(r['storeys']) != storeys or r['axes'] != axes: return text, 'INCONCLUSIVE'
    return text, 'PASS' if o['storeys'] and not extra and not left and o['axes'] == r['axes'] and o['grids'] == r['grids'] else 'FAIL'


def norm(b):                                    # the two stamps a reader writes at run time (the same rule as W-RVT-PIN-MOVE), on one line
    b = re.sub(rb"(FILE_NAME\('[^']*',')[^']*'", rb"\1T'", b, count=1)
    return re.sub(rb"(=IFCOWNERHISTORY\([^;]*?,)\d+\);", rb"\1T);", b)


def judge_text(a, b, change=False):
    """Line by line. change = the red: one digit of the first storey line of b is another one."""
    n = diff = stamps = storeys = 0
    with open(a, 'rb') as A, open(b, 'rb') as B:
        for x, y in itertools.zip_longest(A, B, fillvalue=b''):
            n += 1; st = b'=IFCBUILDINGSTOREY(' in y; storeys += st
            if change and st: y = re.sub(rb'(\d)(\D*)$', lambda m: b'%d' % ((int(m[1]) + 1) % 10) + m[2], y); change = False
            if x != y:
                if norm(x) == norm(y): stamps += 1
                else: diff += 1
    text = 'lines=%d differing=%d stamp_lines=%d storeys=%d' % (n, diff, stamps, storeys)
    return text, 'FAIL' if diff else 'PASS' if storeys and stamps and whole(a) and whole(b) else 'INCONCLUSIVE'


def main():
    L = Log('LEVEL_SLOT', 'LS', E.get('LS_WORK') or os.path.expanduser('~/.cache/rvt_bridge/runs/level_slot_witness'))
    patch_set(L, 'LS0', '0009', E.get('LS_TREE'))
    got = specs(E.get('LS_SLOT'), 5)
    if not got: L.absent('LS1', 'no LS_SLOT')
    for lab, (new, old, rev, ns, na) in got:
        if missing(new, old, rev) or not whole(new) or not whole(old): L.absent('LS1_' + lab, 'an input is missing or cut short'); continue
        o, p, r = read(new), read(old), read(rev); ns, na = int(ns), int(na)
        L.claim('LS1', lab, *judge_storeys(o, r, ns, na))
        L.red('LS1', lab, 'the unpatched reader', *judge_storeys(p, r, ns, na))
        if not o['storeys']: continue
        (n0, e0), rest = o['storeys'][0], o['storeys'][1:]
        L.red('LS1', lab, 'one storey renamed', *judge_storeys(dict(o, storeys=[(n0 + 'X', e0)] + rest), r, ns, na))
        L.red('LS1', lab, 'one storey 10 mm off', *judge_storeys(dict(o, storeys=[(n0, e0 + .01)] + rest), r, ns, na))
        L.red('LS1', lab, 'one axis less', *judge_storeys(dict(o, axes=o['axes'] - 1), r, ns, na))
    got = specs(E.get('LS_SAME'), 2); red = False
    if not got: L.absent('LS2', 'no LS_SAME')
    for lab, (old, new) in got:
        if missing(old, new): L.absent('LS2_' + lab, 'an output is missing'); continue
        text, v = judge_text(old, new); L.claim('LS2', lab, text, v)
        if v == 'PASS' and not red: red = True; L.red('LS2', lab, 'one digit of one storey line changed', *judge_text(old, new, True))
    return L.end(['LS1', 'LS2'])


if __name__ == '__main__':
    sys.exit(main())
